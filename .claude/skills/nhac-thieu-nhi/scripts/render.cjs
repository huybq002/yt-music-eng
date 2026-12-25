// node render.cjs <song.json>            -> out/<tên>.mp4
// node render.cjs <song.json> --stills   -> out/<tên>_stills_N.jpg  (1 khung mỗi câu)
// node render.cjs <song.json> --thumb    -> out/<tên>_thumb.jpg     (1280x720), thêm _thumb_2, _3 từ thumbnail_more
const fs = require('fs'), path = require('path'), os = require('os');
const { spawn, execFileSync } = require('child_process');
const { createRequire } = require('module');
let pw; for (const r of [require, createRequire(path.join(process.cwd(), 'x.js'))]) { try { pw = pw || r('playwright'); } catch (e) {} }
if (!pw) { console.error('LỖI: thiếu Playwright. Chạy: npm install playwright && npx playwright install chromium'); process.exit(1); }
const Q = process.env.HD === '1' || ['--stills', '--at', '--thumb', '--logo', '--short', '--short-stills'].some(f => process.argv.includes(f)) && process.env.HD !== '0' ? 1 : 4 / 3;   // video mặc định 2K (2560x1440); HD=1 thì 1080p
const FPS = 30, file = process.argv.slice(2).find(a => a.endsWith('.json')), has = f => process.argv.includes(f);
if (!file) { console.error('Dùng: node render.cjs <song.json> [--stills|--thumb]'); process.exit(1); }
(async () => {
  const dir = path.dirname(path.resolve(file)), name = path.basename(file, '.json'), build = path.join(dir, 'build', name), out = path.join(dir, 'out');
  const T = JSON.parse(fs.readFileSync(path.join(build, 'timeline.json'), 'utf8'));
  const song = JSON.parse(fs.readFileSync(file, 'utf8'));
  T.thumbnail = song.thumbnail;
  fs.mkdirSync(out, { recursive: true });
  const all = [], launch = async () => { const b = await pw.chromium.launch({ ...(process.env.CHROME_PATH && { executablePath: process.env.CHROME_PATH }), args: process.env.GPU ? [] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); all.push(b); return b; };   // mỗi luồng một trình duyệt: các trang chung trình duyệt phải xếp hàng chờ nhau
  const A = path.join(__dirname, '..', 'assets'), extra = path.join(dir, 'scenes.js'), hasExtra = fs.existsSync(extra);
  const files = { '/three.js': path.join(A, 'three.module.min.js'), '/base.js': path.join(__dirname, 'base.js'), '/cast.js': path.join(__dirname, 'cast.js'), '/world.js': path.join(__dirname, 'world.js'), '/stage.js': path.join(__dirname, 'stage.js'), '/logo.js': path.join(__dirname, 'logo.js'), '/logo.png': path.join(A, 'logo.png'), '/scenes.js': extra };
  for (const s of ['vietnamese', 'latin-ext', 'latin']) files[`/${s}.woff2`] = path.join(A, `baloo-2-${s}-800-normal.woff2`);
  const RANGE = { vietnamese: 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB', 'latin-ext': 'U+0100-0101,U+0104-010F,U+0112-0127,U+012A-0167', latin: 'U+0000-00FF,U+2000-206F' };
  const html = `<meta charset="utf-8"><style>${Object.entries(RANGE).map(([s, r]) => `@font-face{font-family:Baloo;font-weight:800;src:url(/${s}.woff2);unicode-range:${r}}`).join('')}</style><canvas></canvas>
    <script type="importmap">{"imports":{"three":"/three.js"}}</script><script type="module">${hasExtra ? "import '/scenes.js';" : ''}import '/stage.js';await document.fonts.load('800 40px Baloo','aăđếợưũ');window.ok=1</script>`;
  const page = async (doc) => {
    const p = await (await launch()).newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route('**/*', r => { const u = new URL(r.request().url()).pathname; if (u === '/') return r.fulfill({ contentType: 'text/html', body: html }); return files[u] && fs.existsSync(files[u]) ? r.fulfill({ path: files[u], contentType: u.endsWith('.js') ? 'text/javascript' : u.endsWith('.png') ? 'image/png' : 'font/woff2' }) : r.fulfill({ status: 404 }); });
    await p.goto(`http://nghe.localhost/?q=${Q}&scale=${process.env.SCALE3D || (Q > 1 ? Q : .8)}${doc === 1 ? '&doc=1' : ''}`);
    for (let i = 0; !(await p.evaluate(() => window.ok)); i++) { if (errs.length || i > 300) throw new Error('mã vẽ lỗi: ' + (errs.join('; ') || 'quá 30 giây')); await new Promise(r => setTimeout(r, 100)); }
    await p.evaluate(x => { window.T = x; }, T); return p;
  };
  const buf = u => Buffer.from(u.split(',')[1], 'base64');
  const shot = async (p, t) => buf(await p.evaluate(x => frame(T, x), t));
  if (has('--logo')) {
    fs.writeFileSync(path.join(A, 'logo.png'), buf(await (await page()).evaluate(() => window.logo()))); console.log('XONG:', path.join(A, 'logo.png'));
  } else if (has('--thumb')) {
    const p = await page();
    for (const [i, t] of [song.thumbnail, ...(song.thumbnail_more || [])].entries()) {
      const f = path.join(out, `${name}_thumb${i ? '_' + (i + 1) : ''}.jpg`);
      execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', '-', '-vf', 'scale=1280:720', '-q:v', '2', f], { input: buf(await p.evaluate(t => thumb({ ...T, thumbnail: t }), t)) });
      console.log('XONG:', f);
    }
  } else if (has('--at')) {   // --at 12.5,13,13.5: chụp các giây này để soi chuyển động -> build/at/
    const ts = process.argv[process.argv.indexOf('--at') + 1].split(',').map(Number), tmp = path.join(build, 'at'); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
    const ps = await Promise.all([...Array(Math.min(3, os.cpus().length, ts.length)).keys()].map(() => page())); let ke = 0;
    await Promise.all(ps.map(async p => { for (let i; (i = ke++) < ts.length;) fs.writeFileSync(path.join(tmp, String(i).padStart(4, '0') + '.jpg'), await shot(p, ts[i])); })); console.log('XONG:', tmp);
  } else if (has('--short') || has('--short-stills')) {   // Shorts dọc 1080x1920 từ "shorts_video" trong json: mỗi mục {tu, den} là chỉ số câu đầu, cuối
    const chi = +process.argv[process.argv.indexOf(has('--short') ? '--short' : '--short-stills') + 1] || 0;   // không ghi số thì dựng hết
    const n = Math.min(4, os.cpus().length), ps = await Promise.all([...Array(n).keys()].map(() => page(1))), tmp = path.join(build, 'short'); fs.mkdirSync(tmp, { recursive: true });
    for (const [i, s] of (song.shorts_video || []).entries()) {
      if (chi && chi !== i + 1) continue;
      const a = T.lines[s.tu].start, z = T.lines[s.den].end, dur = z - a, lines = T.lines.map((l, k) => s.doc?.[k] ? { ...l, doc: s.doc[k] } : l);
      for (const p of ps) await p.evaluate(x => { window.T = x; }, { ...T, lines, short: { a, z, hook: s.hook, full: s.full } });
      if (has('--short-stills')) {
        const ts = [...T.lines.slice(s.tu, s.den + 1).map(l => l.start + (l.end - l.start) * .6), z - 1];
        for (const f of fs.readdirSync(tmp)) if (f.startsWith(`s${i}_`)) fs.rmSync(path.join(tmp, f));
        for (const [k, t] of ts.entries()) fs.writeFileSync(path.join(tmp, `s${i}_${String(k).padStart(2, '0')}.jpg`), await shot(ps[0], t));
        execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', path.join(tmp, `s${i}_%02d.jpg`), '-vf', `scale=360:640,tile=${ts.length}x1`, '-frames:v', '1', '-update', '1', path.join(tmp, `sheet_${i + 1}.jpg`)]);
        console.log('XONG:', path.join(tmp, `sheet_${i + 1}.jpg`)); continue;
      }
      const N = Math.round(dur * FPS), parts = [];
      await Promise.all(ps.map(async (p, k) => {
        const seg = path.join(tmp, `seg${k}.mp4`); parts[k] = seg;
        const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=in_range=pc:out_range=tv', '-c:v', 'libx264', '-crf', '21', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', seg], { stdio: ['pipe', 'inherit', 'inherit'] });
        const closed = new Promise(r => ff.on('close', r));
        for (let j = Math.floor(N * k / n); j < Math.floor(N * (k + 1) / n); j++) if (!ff.stdin.write(await shot(p, a + j / FPS))) await new Promise(r => ff.stdin.once('drain', r));
        ff.stdin.end(); if (await closed) throw new Error('ffmpeg lỗi ở phần ' + k);
      }));
      const lst = path.join(tmp, 'segs.txt'), f = path.join(out, `${name}_short_${i + 1}.mp4`); fs.writeFileSync(lst, parts.map(x => `file '${path.basename(x)}'\n`).join(''));
      execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-ss', a.toFixed(3), '-t', dur.toFixed(3), '-i', path.join(out, name + '.mp4'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', `afade=t=in:d=0.08,afade=t=out:st=${(dur - .25).toFixed(3)}:d=0.25`, '-c:a', 'aac', '-b:a', '192k', '-t', dur.toFixed(3), '-movflags', '+faststart', f]);
      console.log(`XONG: ${f} (${dur.toFixed(1)} giây)`);
    }
  } else if (has('--stills')) {
    const ps = await Promise.all([...Array(Math.min(3, os.cpus().length, T.lines.length)).keys()].map(() => page())), tmp = path.join(build, 'stills'); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
    for (const f of fs.readdirSync(out)) if (f.startsWith(name + '_stills_')) fs.rmSync(path.join(out, f));
    let ke = 0; await Promise.all(ps.map(async p => { for (let i; (i = ke++) < T.lines.length;) { const L = T.lines[i]; fs.writeFileSync(path.join(tmp, String(i).padStart(4, '0') + '.jpg'), await shot(p, L.start + (L.end - L.start) * .6)); } }));
    for (let k = 0; k * 18 < T.lines.length; k++) {
      const f = path.join(out, `${name}_stills_${k + 1}.jpg`);
      execFileSync('ffmpeg', ['-y', '-v', 'error', '-start_number', String(k * 18), '-i', path.join(tmp, '%04d.jpg'), '-vf', 'scale=640:360,tile=3x6', '-frames:v', '1', '-update', '1', f]);
      console.log('XONG:', f);
    }
  } else {
    const N = Math.round(T.dur * FPS), n = Math.min(4, os.cpus().length), parts = [];
    await Promise.all([...Array(n).keys()].map(async k => {
      const a = Math.floor(N * k / n), z = Math.floor(N * (k + 1) / n), seg = path.join(build, `seg${k}.mp4`); parts[k] = seg;
      const p = await page(); 
      const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=in_range=pc:out_range=tv', '-c:v', 'libx264', '-crf', '19', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', seg], { stdio: ['pipe', 'inherit', 'inherit'] });
      const closed = new Promise(r => ff.on('close', r));
      for (let i = a; i < z; i++) if (!ff.stdin.write(await shot(p, i / FPS))) await new Promise(r => ff.stdin.once('drain', r));
      ff.stdin.end(); if (await closed) throw new Error('ffmpeg lỗi ở phần ' + k);
    }));
    const lst = path.join(build, 'segs.txt'), f = path.join(out, name + '.mp4'); fs.writeFileSync(lst, parts.map(p => `file '${path.basename(p)}'\n`).join(''));
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-i', path.join(build, 'mix.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', String(T.dur), '-movflags', '+faststart', f]);
    parts.forEach(p => fs.rmSync(p)); console.log(`XONG: ${f} (${T.dur.toFixed(1)} giây)`);
  }
  await Promise.all(all.map(b => b.close()));
})().catch(e => { console.error('LỖI:', e.message.split('\n')[0]); process.exit(1); });
