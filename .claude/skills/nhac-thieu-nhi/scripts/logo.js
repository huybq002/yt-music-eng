// Logo kênh: đầu Boo Boo 3D (lấy từ chính nhân vật) + chữ bo tròn. window.logo(kiểu) trả PNG nền trong. Vẽ lại: node render.cjs <bài>.json --logo
const NAVY = '#33246b', { PI, sin, cos } = Math;
const img = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; return [c, g]; };
// viền quanh một hình bất kỳ: đóng dấu bóng của hình theo vòng tròn
function vien(src, r, color) {
  const [c, g] = canvas(src.width, src.height); for (let i = 0; i < 72; i++) g.drawImage(src, r * cos(i * PI / 36), r * sin(i * PI / 36)); g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); return c;
}
// chữ: từng chữ cái một màu, nảy lệch nhau
function chu(g, s, x, y, size, mau, gap, lech = []) {
  g.font = `800 ${size}px Baloo`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; let k = 0;
  for (const ch of s) { if (ch === ' ') { x += size * .2; continue; } const w = g.measureText(ch).width, [dy, r] = lech[k % (lech.length || 1)] || [0, 0]; g.save(); g.translate(x + w / 2, y + dy); g.rotate(r); g.fillStyle = mau[k % mau.length]; g.fillText(ch, -w / 2, 0); g.restore(); x += w + gap; k++; }
  return x;
}
export async function logo(cutout) {
  const W = 2100, H = 1300, X = W / 2, dau = await img(cutout), [c, g] = canvas(W, H), [ch, gc] = canvas(W, H), [bang, gb] = canvas(W, H), [d, gd] = canvas(W, H);
  const dw = 1140, dh = dw * dau.height / dau.width; gd.imageSmoothingQuality = 'high'; gd.drawImage(dau, X - dw / 2, 50, dw, dh);
  // "Boo Boo": đo trước để đặt giữa
  const M = ['#ffc21f', '#ff6f9c', '#35c3ff', '#ffc21f', '#5fd35f', '#ff6f9c'], N = [[-6, -.06], [16, .05], [2, -.04], [-2, .05], [16, -.05], [0, .06]], S = 480;
  const w = chu(canvas(8, 8)[1], 'Boo Boo', 0, 0, S, M, 2, N), y0 = 990; chu(gc, 'Boo Boo', X - w / 2, y0, S, M, 2, N);
  // dải băng "& Friends"
  const y = 1128, bw = 1010, bh = 214; gb.fillStyle = '#ff4f7e'; gb.beginPath(); gb.roundRect(X - bw / 2, y - bh / 2, bw, bh, bh / 2); gb.fill();
  // ghép: viền trắng rồi viền tím ngoài cùng, chung cho cả cụm
  const vc = vien(ch, 24, NAVY), [all, ga] = canvas(W, H); ga.drawImage(d, 0, 0); ga.drawImage(bang, 0, 0); ga.drawImage(vc, 0, 0); ga.fillRect(X - 170, 760, 300, 340); ga.fillRect(X - 400, 985, 800, 60);   // lấp khe giữa hai chữ
  const trang = vien(all, 20, '#fff'); g.drawImage(vien(trang, 14, NAVY), 0, 0); g.drawImage(trang, 0, 0);
  g.drawImage(vien(d, 10, NAVY), 0, 0); g.drawImage(d, 0, 0);
  g.drawImage(vien(bang, 14, '#fff'), 0, 0); g.drawImage(bang, 0, 0); g.fillStyle = '#fff'; g.font = '800 196px Baloo'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText('& Friends', X, y + 66);
  g.drawImage(vc, 0, 0); g.drawImage(ch, 0, 0);
  // vệt sáng nửa trên chữ
  const [b, gl] = canvas(W, H); gl.drawImage(ch, 0, 0); gl.globalCompositeOperation = 'source-in'; const s = gl.createLinearGradient(0, y0 - 320, 0, y0 + 10); s.addColorStop(0, 'rgba(255,255,255,.55)'); s.addColorStop(.45, 'rgba(255,255,255,.12)'); s.addColorStop(.5, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(60,20,90,.16)'); gl.fillStyle = s; gl.fillRect(0, 0, W, H); g.drawImage(b, 0, 0);
  // cắt sát mép
  const p = g.getImageData(0, 0, W, H).data; let l = W, t = H, r = 0, o = 0; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (p[(j * W + i) * 4 + 3] > 8) { if (i < l) l = i; if (i > r) r = i; if (j < t) t = j; if (j > o) o = j; }
  const [f, gf] = canvas(r - l + 9, o - t + 9); gf.drawImage(c, 4 - l, 4 - t); return f.toDataURL('image/png');
}
