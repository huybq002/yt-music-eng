// Nhân vật: hình dáng, quần áo, nét mặt và động tác. Bé Nghé cao khoảng 2,7 và nhìn về +z (phía máy quay).
import { THREE, rnd, ease, lerp, mat, mesh, ball, orb, cyl, pill, rbox, tube, taper, lathe, arc, grp, tex, star, furry, cloth, blob } from '/base.js';
const { sin, cos, abs, max, min, PI, floor, sqrt, exp } = Math, TAU = PI * 2;
// body: đường biên thân [bán kính, cao]; head: [ngang, cao, sâu, má phính]; muz: mõm [ngang, cao, sâu]; eye: cỡ mắt; sh: nửa bề ngang vai
// st: cách nhún riêng {amp: độ nảy, sway: lắc hông, ph: lệch phách, tilt: nghiêng đầu}
export const CAST = {
  nghe: { skin: '#7d9bff', dark: '#4f6de0', light: '#eef2ff', horn: .55, s: 1, kid: 1, iris: '#7a4a2c', sh: .4, head: [.9, .77, .74, .13], muz: [.48, .35, .37], eye: .175, st: { amp: 1.2, sway: .035, ph: 0, tilt: .05 },
    body: [[.02, .32], [.38, .36], [.55, .58], [.56, .8], [.45, 1.08], [.3, 1.32], [.02, 1.42]] },
  me: { skin: '#ff9dbd', dark: '#e0648f', light: '#fff0f5', horn: .62, s: 1.24, lash: 1, iris: '#7b4a9c', sh: .37, head: [.8, .74, .69, .08], muz: [.42, .31, .34], eye: .158, st: { amp: .85, sway: .075, ph: .25, tilt: .06 },
    body: [[.02, .4], [.4, .46], [.45, .62], [.33, .86], [.38, 1.06], [.31, 1.27], [.02, 1.4]] },
  bo: { skin: '#48c4b0', dark: '#1f8f7e', light: '#e6fbf6', horn: 1.05, s: 1.34, iris: '#35506e', sh: .52, head: [.84, .76, .71, .06], muz: [.54, .36, .37], eye: .142, st: { amp: .8, sway: .02, ph: -.1, tilt: .025 },
    body: [[.02, .3], [.36, .34], [.5, .5], [.55, .72], [.57, .9], [.61, 1.08], [.46, 1.3], [.02, 1.42]] },
  ba: { skin: '#c4a0f5', dark: '#8f68cf', light: '#f7f0ff', horn: .5, s: 1.14, lash: 1, iris: '#5a4a86', sh: .37, stoop: .1, head: [.8, .7, .68, .12], muz: [.44, .32, .34], eye: .14, st: { amp: .55, sway: .045, ph: .5, tilt: .055 },
    body: [[.02, .36], [.42, .42], [.51, .62], [.46, .88], [.4, 1.06], [.31, 1.28], [.02, 1.4]] },
  ong: { skin: '#f7b267', dark: '#cf7f34', light: '#fff4e2', horn: .95, s: 1.24, iris: '#5c4030', sh: .46, push: .13, head: [.86, .74, .71, .17], muz: [.5, .33, .35], eye: .138, st: { amp: .6, sway: .03, ph: .15, tilt: .04 },
    body: [[.02, .3], [.5, .35], [.72, .6], [.73, .84], [.54, 1.12], [.35, 1.33], [.02, 1.42]] },
};
export const INK = mat('#2a2140', .18), MUD = mat('#8a5a34', .35), FOAM = mat('#ffffff', .22, { emissive: '#dfeaf5', emissiveIntensity: .22 });
const SOAP = mat('#a9dcff', .15, { emissive: '#5fb4ee', emissiveIntensity: .18 });   // bọt trên tay xanh nhạt để tách khỏi bàn tay trắng
const HOOF = mat('#6b4a3a', .45), GOLD = mat('#ffc93c', .22, { metalness: .35 }), DEPTH = .86;

// ---------- bàn tay ----------
const BUB = new THREE.SphereGeometry(1, 12, 9);
// Cả lòng bàn tay và ngón là MỘT mặt liền: cộng mềm các khối (trường khoảng cách) rồi bọc lưới (surface nets).
// Vệt giữa hai ngón và đệm hồng tô thẳng lên đỉnh. Mỗi dáng tay chỉ đúc một lần rồi nhớ lại.
const handCache = new Map(), PINK = new THREE.Color('#ff9db0');
function handGeo(k, curl, spread, point, thumbUp) {
  const key = [k.light, k.skin, curl, spread, point, thumbUp].join('|'); if (handCache.has(key)) return handCache.get(key);
  const seg = (pos, rot, a, z, rad) => { const E = new THREE.Euler(...rot), P = new THREE.Vector3(...pos), A = new THREE.Vector3(0, a, 0).applyEuler(E).add(P), B = new THREE.Vector3(0, z, 0).applyEuler(E).add(P), pad = new THREE.Vector3(0, z - .004, .033).applyEuler(E).add(P); return { a: [A.x, A.y, A.z], d: [B.x - A.x, B.y - A.y, B.z - A.z], rad, pad: [pad.x, pad.y, pad.z] }; };
  const cap = [-.102, -.034, .034, .102].map((x, i) => { const L = [.08, .11, .105, .07][i]; return seg([x, .095 - abs(x) * .18, 0], [point && i === 2 ? 0 : 1.9 * curl + (curl ? 0 : .12), 0, [-1, -.35, .35, 1][i] * (spread ? -.24 : -.15)], .075 - L / 2 - .02, .075 + L / 2, .037); });
  cap.push(seg([.105, -.01, .02], [thumbUp ? 0 : curl * .8, 0, thumbUp ? -.25 : -.95], .0, .095, .043));
  const dist = (c, x, y, z) => { const px = x - c.a[0], py = y - c.a[1], pz = z - c.a[2], [dx, dy, dz] = c.d, t = max(0, min(1, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz))); return sqrt((px - dx * t) ** 2 + (py - dy * t) ** 2 + (pz - dz * t) ** 2) - c.rad; };
  const f = (x, y, z) => { const a = sqrt((x / .14) ** 2 + (y / .15) ** 2 + (z / .088) ** 2), b = sqrt((x / .0196) ** 2 + (y / .0225) ** 2 + (z / .007744) ** 2), palm = a * (a - 1) / (b || 1); let d = 9; for (const c of cap) d = min(d, dist(c, x, y, z)); const K = .03, h = max(0, K - abs(palm - d)) / K; return min(palm, d) - h * h * K * .25; };
  const H = .0072, lo = [-.245, -.19, -.135], N = [70, 76, 50], [nx, ny, nz] = N, V = new Float32Array(nx * ny * nz), id = (i, j, l) => i + nx * (j + ny * l);
  for (let l = 0; l < nz; l++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[id(i, j, l)] = f(lo[0] + i * H, lo[1] + j * H, lo[2] + l * H);
  const pos = [], nor = [], col = [], tri = [], at = new Int32Array(nx * ny * nz).fill(-1), base = new THREE.Color(k.light), line = base.clone().lerp(new THREE.Color(k.dark), .55), da = new THREE.Color(k.do === 'ong' ? k.light : k.skin), E = .002;
  for (let l = 0; l < nz - 1; l++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = [...Array(8).keys()].map(n => V[id(i + (n & 1), j + (n >> 1 & 1), l + (n >> 2))]); if (c.every(v => v < 0) || c.every(v => v >= 0)) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (let u = 0; u < 8; u++) for (const bit of [1, 2, 4]) { if (u & bit) continue; const w = u | bit; if ((c[u] < 0) === (c[w] < 0)) continue; const t = c[u] / (c[u] - c[w]); sx += (u & 1) + ((w & 1) - (u & 1)) * t; sy += (u >> 1 & 1) + ((w >> 1 & 1) - (u >> 1 & 1)) * t; sz += (u >> 2) + ((w >> 2) - (u >> 2)) * t; n++; }
    const x = lo[0] + (i + sx / n) * H, y = lo[1] + (j + sy / n) * H, z = lo[2] + (l + sz / n) * H;
    let gx = f(x + E, y, z) - f(x - E, y, z), gy = f(x, y + E, z) - f(x, y - E, z), gz = f(x, y, z + E) - f(x, y, z - E); const m = sqrt(gx * gx + gy * gy + gz * gz) || 1; gx /= m; gy /= m; gz /= m;
    const q = cap.map(c => dist(c, x, y, z)).sort((a, b) => a - b), seam = q[0] < .009 ? ease(1 - (q[1] - q[0]) / .016) * ease(1 - (q[1] - .004) / .012) : 0;   // chỗ hai ngón chạm nhau
    let pink = ease((1.12 - sqrt((x / .07) ** 2 + ((y + .037) / .06) ** 2)) / .24) * ease((gz - .35) / .3);
    for (const c of cap) pink = max(pink, ease((.031 - sqrt((x - c.pad[0]) ** 2 + (y - c.pad[1]) ** 2 + (z - c.pad[2]) ** 2)) / .009));
    const C = base.clone().lerp(line, seam).lerp(PINK, pink).lerp(da, ease((-.088 - y) / .035));
    at[id(i, j, l)] = pos.length / 3; pos.push(x, y, z); nor.push(gx, gy, gz); col.push(C.r, C.g, C.b);
  }
  for (let l = 1; l < nz - 1; l++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = V[id(i, j, l)] < 0;
    [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]].forEach(([e, u, v]) => {
      if (a === (V[id(i + e[0], j + e[1], l + e[2])] < 0)) return;
      const [p, q, r, t] = [[1, 1], [0, 1], [0, 0], [1, 0]].map(([m, n]) => at[id(i - u[0] * m - v[0] * n, j - u[1] * m - v[1] * n, l - u[2] * m - v[2] * n)]);
      if (a) tri.push(p, q, r, p, r, t); else tri.push(p, r, q, p, t, r);
    });
  }
  const make = off => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(off ? pos.map((v, i) => v + nor[i] * off * (1 - 1.6 * ease((-.06 - pos[i - i % 3 + 1]) / .04))) : pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(tri); return g; };
  const out = [make(0), make(.0065)]; handCache.set(key, out); return out;
}
const SKIN = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62 });
function makeHand(k) {   // ngón chỉ +y, lòng bàn tay quay về +z, ngón cái về +x; viền chỉ chạy quanh ngoài
  const ink = new THREE.MeshBasicMaterial({ color: new THREE.Color(k.light).lerp(new THREE.Color(k.dark), .8), side: THREE.BackSide }), [a, z] = handGeo(k, 0, false, false, false);
  const skin = mesh(a, SKIN), edge = mesh(z, ink); edge.castShadow = edge.receiveShadow = false; skin.frustumCulled = edge.frustumCulled = false;
  const g = grp(skin, edge); g.shape = (...o) => { [skin.geometry, edge.geometry] = handGeo(k, ...o); };
  const red = mat('#ee7388', .6), tape = mat('#ffa53a', .55), pad = mat('#ffe3b8', .7);
  g.scrape = grp([[-.035, .035], [.005, .005], [.045, -.025]].map(([x, y]) => pill(red, [x * .7, y * .7, .091], .007, .038, [0, 0, -.7])));
  g.bandage = grp(rbox(tape, [0, 0, 0], [.32, .095, .2], .045), rbox(pad, [0, 0, .092], [.12, .08, .03], .012), ...[-.11, .11].map(x => ball('#fff3da', [x, 0, .102], [.012, .012, .006])));
  g.scrape.visible = g.bandage.visible = false; g.add(g.scrape, g.bandage);
  g.dirt = grp([[.005, .078, .08, .05], [.072, .05, .074, .036], [-.07, .042, .076, .038], [-.034, .17, .036, .034], [.036, .19, .034, .03], [.02, .03, -.066, .07], [-.07, .07, -.05, .045], [.16, .05, .03, .03]].map(([x, y, z, r]) => ball(MUD, [x, y, z], [r * 1.1, r * .9, r * (z > .07 ? .55 : .3)])));   // ba cục đầu: một mảng bùn nổi trên lòng bàn tay, tránh đệm hồng
  const N = 90, f = g.foam = new THREE.InstancedMesh(BUB, SOAP, N), M = new THREE.Matrix4(); f.castShadow = f.receiveShadow = true; f.frustumCulled = false; g.foamN = N;
  for (let i = 0; i < N; i++) { const y = 1 - 2 * rnd(i + 3), a = i * 2.4, q = sqrt(1 - y * y), R = .9 + .3 * rnd(i + 50), r = .016 + .045 * rnd(i + 9) ** 2.2; M.makeScale(r, r, r).setPosition(cos(a) * q * .15 * R, .06 + y * .19 * R, sin(a) * q * .105 * R); f.setMatrixAt(i, M); }
  g.add(g.dirt, f); return g;
}

// ---------- đầu ----------
const headGeo = ch => { const g = new THREE.SphereGeometry(1, 80, 60), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const e = exp(-(((P.getY(i) + .34) / .36) ** 2)); P.setX(i, P.getX(i) * (1 + ch * e)); P.setZ(i, P.getZ(i) * (1 + ch * .4 * e)); } g.computeVertexNormals(); return g; };
const surf = ([rx, ry, rz, ch = 0]) => (x, y) => { const v = y / ry, e = exp(-(((v + .34) / .36) ** 2)); return rz * (1 + ch * .4 * e) * sqrt(max(.03, 1 - v * v - (x / (rx * (1 + ch * e))) ** 2)); };   // độ nhô của mặt tại (x, y)
const patch = (z, x0, y0, w, h, off, m) => { // miếng dán ôm theo mặt cong
  const g = new THREE.PlaneGeometry(w, h, 20, 14), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) + x0, y = P.getY(i) + y0; P.setXYZ(i, x, y, z(x, y) + off); } g.computeVertexNormals();
  const o = mesh(g, m); o.castShadow = false; return o;
};
const blushT = tex(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,95,130,.85)'); g.addColorStop(.5, 'rgba(255,105,140,.5)'); g.addColorStop(1, 'rgba(255,120,150,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
blushT.generateMipmaps = false; blushT.minFilter = THREE.LinearFilter;   // mipmap làm mép miếng má hồng hiện vệt mờ
const BLUSH = new THREE.MeshStandardMaterial({ map: blushT, transparent: true, depthWrite: false, roughness: 1, alphaTest: .015 });
const EYE = (() => { const g = new THREE.SphereGeometry(1, 32, 24), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, .5 + P.getX(i) / 2, .5 + P.getY(i) / 2); return g; })();
const eyeTex = col => tex(256, 256, c => {   // tròng trắng, mống mắt to, sáng dần về phía dưới
  c.fillStyle = '#fffdfb'; c.fillRect(0, 0, 256, 256); c.save(); c.translate(128, 130); c.scale(1, 1.08);
  c.beginPath(); c.arc(0, 0, 94, 0, TAU); c.fillStyle = '#241833'; c.fill();
  const g = c.createLinearGradient(0, -80, 0, 84); g.addColorStop(0, '#2b1c38'); g.addColorStop(.45, col); g.addColorStop(1, '#ffd9a0'); c.beginPath(); c.arc(0, 0, 82, 0, TAU); c.fillStyle = g; c.fill();
  c.globalAlpha = .22; c.strokeStyle = '#fff'; c.lineWidth = 3; for (let i = 0; i < 26; i++) { const a = i * TAU / 26; c.beginPath(); c.moveTo(cos(a) * 52, sin(a) * 52); c.lineTo(cos(a) * 76, sin(a) * 76); c.stroke(); } c.globalAlpha = 1;
  c.beginPath(); c.arc(0, -4, 52, 0, TAU); c.fillStyle = '#150d22'; c.fill(); c.restore();
});
const LID = new THREE.SphereGeometry(1, 28, 10, 0, TAU, 0, PI / 2), RIM = new THREE.TorusGeometry(1.0, .05, 8, 28, PI), HI = new THREE.MeshBasicMaterial({ color: '#fff' });

// miệng vẽ trên vải rồi dán lên mõm: w rộng, o mở, cv cong (+ cười, - mếu), rd tròn (chữ o, u)
function drawMouth(c, W, H, { w, o, cv, rd, teeth }) {
  if (teeth) {   // cười nhe cả hai hàm răng, lúc đánh răng và khoe răng
    c.clearRect(0, 0, W, H); const x = W / 2, hw = W * .36, y = H * .22, h = H * .5, p = new Path2D(); c.lineCap = c.lineJoin = 'round';
    p.moveTo(x - hw, y); p.quadraticCurveTo(x, y + H * .09, x + hw, y); p.bezierCurveTo(x + hw * .95, y + h * .8, x + hw * .55, y + h * 1.15, x, y + h * 1.15); p.bezierCurveTo(x - hw * .55, y + h * 1.15, x - hw * .95, y + h * .8, x - hw, y); p.closePath();
    c.fillStyle = '#fffdf8'; c.fill(p); c.save(); c.clip(p); c.strokeStyle = '#d3c6dc'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(x - hw, y + h * .5); c.quadraticCurveTo(x, y + h * .78, x + hw, y + h * .5); c.stroke();
    [-.66, -.33, 0, .33, .66].forEach(q => { c.beginPath(); c.moveTo(x + q * hw, y); c.lineTo(x + q * hw * .9, y + h * 1.15); c.stroke(); }); c.restore();
    c.strokeStyle = '#5b2440'; c.lineWidth = 8; c.stroke(p); return;
  }
  c.clearRect(0, 0, W, H); const x = W / 2, hw = W * lerp(.2 + .2 * w, .12 + .05 * o, rd), y = H * .3, up = cv * H * .16; c.lineCap = c.lineJoin = 'round';
  if (o < .07) { c.strokeStyle = '#5b2440'; c.lineWidth = 9; c.beginPath(); c.moveTo(x - hw, y - up); c.quadraticCurveTo(x, y + up * 1.7, x + hw, y - up); c.stroke(); if (cv > 0) [-1, 1].forEach(q => { c.beginPath(); c.arc(x + q * (hw + 2), y - up + 1, 9, q > 0 ? -1.9 : 1.9 + PI / 2, q > 0 ? .5 : 1.9 + PI / 2 + 1.5); c.lineWidth = 6; c.stroke(); }); return; }
  const h = H * (.1 + .54 * o), p = new Path2D(), ty = y - up * (1 - rd);
  if (rd > .5) p.ellipse(x, y + h * .42, hw, h * .56, 0, 0, TAU);
  else { p.moveTo(x - hw, ty); p.quadraticCurveTo(x, ty + up * 1.5 - H * .02, x + hw, ty); p.bezierCurveTo(x + hw * .96, y + h * .72, x + hw * .5, y + h, x, y + h); p.bezierCurveTo(x - hw * .5, y + h, x - hw * .96, y + h * .72, x - hw, ty); p.closePath(); }
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#4a1030'); g.addColorStop(1, '#96304f'); c.fillStyle = g; c.fill(p); c.save(); c.clip(p);
  c.fillStyle = '#ff7f98'; c.beginPath(); c.ellipse(x, y + h * 1.02, hw * .66, h * .42, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,190,205,.75)'; c.beginPath(); c.ellipse(x - hw * .12, y + h * .8, hw * .28, h * .09, -.1, 0, TAU); c.fill();
  if (rd < .5) { c.fillStyle = '#fffdf8'; c.beginPath(); const th = min(H * .11, h * .3); c.moveTo(x - hw * .84, ty - 6); c.quadraticCurveTo(x, ty + up * 1.5 - 6, x + hw * .84, ty - 6); c.lineTo(x + hw * .74, ty + th * .75 + up * .5); c.quadraticCurveTo(x, ty + up * 1.5 + th * 1.25, x - hw * .74, ty + th * .75 + up * .5); c.fill(); }
  c.restore(); c.strokeStyle = '#5b2440'; c.lineWidth = 6; c.stroke(p);
}
// khẩu hình theo nguyên âm của chữ đang hát; q: 0..1 trong chữ
const VOW = [[/[aàáảãạăằắẳẵặâầấẩẫậ]/, [.75, 1, 0]], [/[oòóỏõọôồốổỗộơờớởỡợ]/, [.4, .85, 1]], [/[uùúủũụưừứửữự]/, [.2, .5, 1]], [/[eèéẻẽẹêềếểễệ]/, [1, .62, 0]], [/[iìíỉĩịyỳýỷỹỵ]/, [1, .42, 0]]];
export const viseme = (word, q) => {
  const gs = word.toLowerCase().replace(/e\b(?=[^a-z]*$)/, m => word.length > 3 ? '' : m).match(/[aeiouyà-ỹăâêôơư]+/g) || ['a'], n = gs.length, i = min(n - 1, floor(q * n)), v = VOW.find(v => v[0].test(gs[i]))?.[1] || [.7, .6, 0];
  return { w: v[0], o: v[1] * (.3 + .7 * abs(sin((q * n - i) * PI)) ** .6), rd: v[2] };
};

function makeHead(k, c, H, T) {
  const [rx, ry, rz, ch] = k.head, sk = mat(k.skin, .8), dk = mat(k.dark, .8), z = surf(k.head), F = grp(), [mx, my, mz] = k.muz; F.position.y = .55; H.add(F);
  F.add(furry(mesh(headGeo(ch), sk, [0, 0, 0], [rx, ry, rz])));
  // mõm và hàm: miệng mở thì hàm hạ xuống
  const J = c.jaw = grp(), cy = -.28, cz = rz * .6; J.position.y = -.1; F.add(J); const zm = surf(k.muz), zM = (x, y) => cz + zm(x, y - cy + -.0);
  J.add(orb(mat(k.light, .75), [0, cy + .1, cz], [mx * 1.03, my * 1.03, mz * 1.03]), ...[-1, 1].map(q => { const o = ball(dk, [q * mx * .34, cy + .1 + my * .42, cz + zm(mx * .34, my * .42) + .008], [.052, .04, .03], [-.5, q * .3, q * .35]); return o; }));
  const cw = 384, chh = 250, cv = new OffscreenCanvas(cw, chh), ctx = cv.getContext('2d'), t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const mm = patch((x, y) => zM(x, y - .1), 0, cy + .1 - my * (k.push ? .42 : .3), mx * 1.32, mx * .86, .022, new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .45 })); mm.renderOrder = 2; J.add(mm);
  c.setMouth = p => { const key = [p.w, p.o, p.cv, p.rd, p.teeth || 0].map(v => v.toFixed(2)).join(); if (key !== c.mk) { c.mk = key; drawMouth(ctx, cw, chh, p); t.needsUpdate = true; } };
  const my0 = cy + .1 - my * (k.push ? .42 : .3), mp = c.mouthPt = new THREE.Object3D(); mp.position.set(0, my0 - mx * .08, zM(0, my0 - .1) + .02); J.add(mp);
  const NF = 70, mf = c.mfoam = new THREE.InstancedMesh(BUB, FOAM, NF), M4 = new THREE.Matrix4(); mf.frustumCulled = false; mf.foamN = NF; mf.count = 0; J.add(mf);   // bọt kem quanh miệng
  for (let i = 0; i < NF; i++) { const a = rnd(i + 2) * TAU, x = cos(a) * mx * (.36 + .2 * rnd(i + 5)), y = my0 - mx * .09 + sin(a) * mx * (.16 + .14 * rnd(i + 8)) - .02, r = .012 + .035 * rnd(i + 11) ** 2; M4.makeScale(r, r, r).setPosition(x, y, zM(x, y - .1) + .025 + r * .3); mf.setMatrixAt(i, M4); }
  [-1, 1].forEach(q => { const o = patch(z, q * rx * .66, -.2, .34, .26, .016, BLUSH); o.renderOrder = 1; F.add(o); });
  // tai, sừng, tóc
  c.ears = [-1, 1].map(q => { const g = grp(furry(orb(sk, [q * .25, 0, 0], [.33, .185, .1])), orb(mat('#ffb9cc', .9), [q * .26, -.015, .085], [.21, .11, .065])); g.position.set(q * rx * .86, .14, -.04); F.add(g); return g; });
  const hr = k.horn, hc = mat('#fff0cc', .38);
  [-1, 1].forEach(q => F.add(taper(hc, [[q * rx * .46, ry * .72, -.02], [q * (rx * .5 + .2 * hr), ry * .8 + .1 * hr, -.02], [q * (rx * .5 + .36 * hr), ry * .84 + .34 * hr, 0], [q * (rx * .5 + .33 * hr), ry * .86 + .62 * hr, .04]], .075 + .05 * hr, .018), furry(ball(sk, [q * rx * .46, ry * .76, -.02], [.13 + .05 * hr, .085, .13 + .05 * hr], [0, 0, q * -.5]))));
  const lock = (m, x, zz, a, l, r) => taper(m, [[x, -.05, zz], [x + sin(a) * l * .5, l * .55, zz + .05], [x + sin(a) * l * 1.15, l * .85, zz + .16]], r, .012);
  c.tuft = grp(k.kid ? [[-.14, 0, -.7, .3, .08], [-.05, .03, -.25, .4, .09], [.06, .02, .3, .38, .09], [.15, 0, .8, .28, .075], [.01, .08, .1, .26, .08]].map(v => lock(dk, ...v))
    : k.lash ? [[-.18, .08, -1.1, .3, .1], [0, .1, -.6, .3, .11], [.14, .08, .7, .3, .1]].map(v => lock(dk, ...v))
      : [[-.1, .04, -.5, .24, .08], [.02, .06, .1, .27, .085], [.12, .04, .6, .22, .075]].map(v => lock(k.push ? mat('#fffaf0', .9) : dk, ...v))); c.tuft.position.set(0, ry * .9 - (k.kid ? .05 : .005), .07); F.add(c.tuft);
  // mắt có mí: cầu mắt, mí trên, mí dưới; mắt cười và mắt ngủ là nét cong
  const e = k.eye, ex = rx * .37, ey = .075, ink = mat('#33233f', .5);
  c.eyes = [-1, 1].map(q => {
    const g = grp(), o = grp(), tx = eyeTex(k.iris); tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping;
    o.add(mesh(EYE, new THREE.MeshStandardMaterial({ map: tx, roughness: .1 }))); o.scale.set(e, e * 1.24, e * .55); o.children[0].castShadow = false;
    [[-.3, .42, .86, .2], [.34, -.32, .9, .1]].forEach(([x, y, zz, r]) => { const h = ball(HI, [x, y, zz], [r, r * .85, .1]); h.castShadow = false; o.add(h); (g.hi = g.hi || []).push(h); });
    const lid = grp(mesh(LID, mat(k.skin, .8, { side: THREE.DoubleSide }), [0, 0, 0], 1.07), mesh(RIM, ink, [0, 0, 0], 1.07, [PI / 2, 0, 0])), low = mesh(LID, mat(k.skin, .8, { side: THREE.DoubleSide }), [0, 0, 0], 1.05);
    if (k.lash) [.35, .62, .9].forEach((a, i) => lid.add(taper(ink, [[q * cos(a) * 1.05, 0, sin(a) * 1.05], [q * cos(a) * 1.28, .06, sin(a) * 1.25], [q * cos(a) * 1.42, .26, sin(a) * 1.38]], .075, .01)));
    o.add(lid, low); const joy = arc(ink, e * .82, .027, PI, [0, -.05, .05]), nap = arc(ink, e * .82, .027, PI, [0, .03, .05], PI); g.add(o, joy, nap); Object.assign(g, { open: o, joy, nap, lid, low, tx });
    if (k.lash) [.25, .7].forEach(a => { nap.add(pill(ink, [(q > 0 ? -1 : 1) * cos(a) * e * .95, sin(a) * e * .95, 0], .014, .05, [0, 0, (q > 0 ? 1 : -1) * (PI / 2 - a)])); });
    g.position.set(q * ex, ey, z(ex, ey) - .012); g.rotation.set(-.06, q * .36, 0); F.add(g); return g;
  });
  c.brows = [-1, 1].map(q => { const m = k.push ? mat('#fffaf0', .9) : dk, w = k.lash ? .11 : .13, h = grp(taper(m, [[-q * w, -.012, 0], [0, .04, .02], [q * w, -.03, -.03]], k.push ? .05 : .036, .016), ball(m, [-q * w, -.012, 0], k.push ? .05 : .036)); h.position.set(q * ex, .36, z(ex, .36) + .035); F.add(h); return h; });
  c.browY = ey + e * 1.24 + .075;
  c.tears = [-1, 1].map(q => { const o = ball(mat('#7fd4ff', .1), [0, 0, 0], [.05, .07, .05]); F.add(o); o.q = q; return o; });
  c.cheekMud = grp([[-rx * .8, .03, .07], [rx * .12, .5, .055], [-rx * .72, .17, .035]].map(([x, y, r]) => ball(MUD, [x, y, z(x, y)], [r, r * .8, .026], [0, x * 1.1, 0]))); F.add(c.cheekMud);
  c.tearZ = z(ex, -.1) + .05; c.ex = ex;
  if (k === CAST.me || k.bow) F.add(grp(...[-1, 1].map(q => ball(cloth('cham', k.bow?.[0] || '#ff5f7e', k.bow?.[1] || '#ffffff', [3, 2]), [q * .17, 0, 0], [.19, .135, .08], [0, 0, q * .35])), ball(mat('#ffd23f', .3), [0, 0, .04], .075), ...[-1, 1].map(q => ball('#e8486a', [q * .1, -.17, -.01], [.055, .13, .03], [0, 0, q * .45])))); if (k === CAST.me || k.bow) { const b = F.children.at(-1); b.position.set(.42, k.bow ? .7 : .66, .26); b.rotation.set(-.15, .3, -.42); }
  if (k === CAST.ba) { const st = tex(16, 256, (g, w, h) => { for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? '#f6dc98' : '#e9c573'; g.fillRect(0, i * 10, w, 10); } }), hat = lathe(mat('#ffffff', .9, { map: st, side: THREE.DoubleSide }), [[1.12, -.06], [.8, .16], [.42, .43], [.02, .7]], 1); hat.position.set(0, .56, -.03); hat.rotation.x = -.13; F.add(hat, ...[-1, 1].map(q => tube(mat('#ff8fb3', .8), [[q * .74, .52, .1], [q * .8, .0, .18], [q * .5, -.55, .3], [0, -.7, .36]], .018))); }
  if (k === CAST.ong) {
    const m = mat('#6b4028', .25); F.add(...[-1, 1].map(q => mesh(new THREE.TorusGeometry(.215, .027, 12, 40), m, [q * ex, .07, z(ex, .07) + .115], 1, [-.05, q * .22, 0])), pill(m, [0, .1, z(0, .1) + .1], .024, .1, [0, 0, PI / 2]), ...[-1, 1].map(q => tube(m, [[q * (ex + .21), .1, z(ex, .07) + .06], [q * rx * .93, .12, .28], [q * rx * .98, .12, 0]], .02)));
    J.add(...[-1, 1].flatMap(q => [[.1, .115, .1, .13, .075, -.3], [.23, .075, .06, .11, .055, -.55]].map(([x, y, dz, a, b2, t]) => ball(mat('#fffaf0', .95), [q * x, cy + .1 + y - .06, zM(x, cy + y) + .0 + dz * .35], [a, b2, .06], [0, q * .4, q * t]))));
  }
}

// ---------- cánh tay ----------  ống cong liền, nửa trên theo tay áo, nửa dưới theo cẳng tay
const RING = 24, ALONG = 32;
function makeArm(mUp, mLo, r0, r1) {
  const g = new THREE.BufferGeometry(), n = (ALONG + 2) * (RING + 1), uv = [], tri = [];
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const half = ALONG / 2, rows = [...Array(ALONG + 2).keys()].map(i => i <= half ? { t: i / ALONG, v: i / half } : { t: (i - 1) / ALONG, v: (i - 1 - half) / half });   // hàng giữa lặp lại để đổi chất liệu
  rows.forEach(o => { for (let j = 0; j <= RING; j++) uv.push(j / RING, o.v); });
  for (let i = 0; i <= ALONG; i++) { if (i === half) continue; for (let j = 0; j < RING; j++) { const a = i * (RING + 1) + j, b = a + RING + 1; tri.push(a, a + 1, b, a + 1, b + 1, b); } }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(tri); const cut = half * RING * 6; g.addGroup(0, cut, 0); g.addGroup(cut, tri.length - cut, 1);
  const o = mesh(g, [mUp, mLo]); o.frustumCulled = false;
  o.shape = (S, C, W, Z, rz) => {
    const curve = new THREE.CubicBezierCurve3(S, C, W, Z), P = g.attributes.position, N = g.attributes.normal, side = new THREE.Vector3(0, 0, 1), up = new THREE.Vector3(), d = new THREE.Vector3();
    rows.forEach((row, i) => { const p = curve.getPoint(row.t), T = curve.getTangent(row.t); side.addScaledVector(T, -side.dot(T)).normalize(); up.crossVectors(T, side); const cap = max(0, (row.t - .9) / .1), rad = lerp(lerp(r0, r1, ease(row.t * 1.3 - .15)), rz, ease((row.t - .5) / .38)) * sqrt(max(0, 1 - cap * cap));   // bịt tròn đầu ống
      for (let j = 0; j <= RING; j++) { const a = j / RING * TAU; d.copy(side).multiplyScalar(cos(a)).addScaledVector(up, sin(a)); const v = i * (RING + 1) + j; P.setXYZ(v, p.x + d.x * rad, p.y + d.y * rad, p.z + d.z * rad); N.setXYZ(v, d.x, d.y, d.z); } });
    P.needsUpdate = N.needsUpdate = true; return curve;
  };
  return o;
}

// ---------- thân và quần áo ----------
// bạn của Nghé: bé gái lông vàng, yếm hồng, cài nơ
CAST.lulu = { ...CAST.nghe, skin: '#ffc94d', dark: '#e59a1f', light: '#fff8e1', horn: .4, s: .95, lash: 1, iris: '#6a4a2c', bow: ['#ff5f9e', '#ffffff'], st: { amp: 1.15, sway: .05, ph: .3, tilt: .06 } };
for (const n in CAST) CAST[n].do = n;   // bộ đồ: nhân vật mới chép từ ai thì mặc như người đó, đổi bằng `do: 'me'`
export function makeChar(who) {
  const k = CAST[who], root = new THREE.Group(), sk = mat(k.skin, .8), dk = mat(k.dark, .8), c = { who, k, root }; root.scale.setScalar(k.s);
  const T = c.torso = new THREE.Group(); root.add(T);
  const bs = new THREE.SplineCurve(k.body.map(p => new THREE.Vector2(...p))).getPoints(120), R = y => { let r = .3; for (let i = 1; i < bs.length; i++) if (bs[i].y >= y) { const u = (y - bs[i - 1].y) / (bs[i].y - bs[i - 1].y || 1); r = lerp(bs[i - 1].x, bs[i].x, u); break; } return r; };
  const at = (phi, y, off = 0) => [(R(y) + off) * sin(phi), y, (R(y) + off) * cos(phi) * DEPTH], cut = (a, z, n = 7) => [...Array(n).keys()].map(i => { const y = lerp(a, z, i / (n - 1)); return [R(y), y]; });
  const wrap = (m, a, z, off, phi) => lathe(m, cut(a, z), DEPTH, off, phi), ring = (m, y, r, off) => mesh(new THREE.TorusGeometry(R(y) + off, r, 10, 48), m, [0, y, 0], [1, DEPTH, 1], [PI / 2, 0, 0]);
  const strap = (m, a, y0, r = .05) => [-1, 1].map(q => tube(m, [at(q * a, y0, .04), at(q * (a + .08), y0 + .14, .045), [q * .27, 1.36, .05], [q * .27, 1.36, -.08], at(q * (PI - .5), 1.16, .045), at(q * (PI - .4), .84, .04)], r));
  const btn = (m, phi, y, r = .04, off = .07) => { const p = at(phi, y, off); return ball(m, p, [r, r, r * .6], [0, phi, 0]); };
  const stitch = (pts, col = '#fff6d6') => { const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n = max(4, floor(cv.getLength() / .05)), im = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.0065, .022, 3, 6), mat(col, .8), n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S1 = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0); for (let i = 0; i < n; i++) { const u = (i + .5) / n; M.compose(cv.getPointAt(u), Q.setFromUnitVectors(Y, cv.getTangentAt(u)), S1); im.setMatrixAt(i, M); } return im; };
  let pant, sleeve = sk, fore = sk, cuff;
  if (k.do === 'nghe' || k.do === 'lulu') {
    const girl = k.do === 'lulu', cl = pant = cloth('bo', girl ? '#ff6fa5' : '#ffc22e', '#ffffff', [2, 2]); T.add(lathe(sk, k.body, DEPTH), furry(wrap(sk, 1.07, 1.33, .004))); const A = c.ao = new THREE.Group(); T.add(A); A.add(wrap(cl, .33, .84, .03), wrap(cl, .78, 1.05, .045, [0, .62]), ring(cl, .84, .022, .03), ...strap(cl, .47, 1.0), ...[-1, 1].map(q => btn(GOLD, q * .47, 1.0, .05, .09)));
    const pk = rbox(cl, at(0, .87, .06), [.3, .22, .05], .07, [-.12, 0, 0]); A.add(pk, star(mat(girl ? '#ffd23f' : '#ff5f7d', .5), at(0, .885, .088), .075, [-.12, 0, 0]), stitch([at(-.56, .8, .055), at(-.56, 1.02, .055), at(-.3, 1.035, .055), at(0, 1.04, .055), at(.3, 1.035, .055), at(.56, 1.02, .055), at(.56, .8, .055)]));
    if (!girl) { const bell = c.bell = grp(ball(GOLD, [0, -.08, 0], [.085, .08, .085]), mesh(new THREE.TorusGeometry(.082, .014, 8, 24), GOLD, [0, -.095, 0], 1, [PI / 2, 0, 0]), ball(INK, [0, -.135, .03], [.028, .02, .028])); bell.position.set(...at(0, 1.2, .07)); A.add(ring(mat('#ff5f7d', .6), 1.23, .034, .03), bell); }
    else A.add(ring(mat('#7fd3f7', .6), 1.23, .034, .03), btn(mat('#ffffff', .4), 0, 1.17, .045, .06));
    const kh = cloth('tron', '#ffd86b'), vien = mat('#ffffff', .9); c.khan = grp(wrap(kh, .34, 1.2, .08), ring(vien, 1.2, .05, .085), ring(vien, .52, .03, .085), ring(vien, .44, .03, .085), rbox(kh, at(.5, 1.06, .11), [.15, .28, .07], .03, [0, .5, -.25])); c.khan.visible = false; T.add(c.khan);
  }
  if (k.do === 'me') {
    const d = cloth('hoa', '#fff0a6', '#ff8fb3', [7, 3]), w = cloth('tron', '#ffffff'); T.add(lathe(sk, k.body, DEPTH), wrap(d, .5, 1.3, .025), lathe(w, [[.2, 1.36], [.36, 1.27], [.46, 1.17]], DEPTH), btn(mat('#ff5f7e', .4), 0, 1.13, .045, .08));
    c.skirt = grp(lathe(d, [[.35, 0], [.44, -.12], [.6, -.32], [.76, -.5]], .9), mesh(new THREE.TorusGeometry(.757, .024, 8, 56), w, [0, -.5, 0], [1, .9, 1], [PI / 2, 0, 0]), mesh(new THREE.TorusGeometry(.355, .05, 10, 40), cloth('tron', '#ff7f9f'), [0, .0, 0], [1, .88, 1], [PI / 2, 0, 0])); c.skirt.position.y = .86; T.add(c.skirt); sleeve = 'puff'; c.puff = d; pant = dk;
  }
  if (k.do === 'bo') {
    const s = cloth('caro', '#ff8a5c', '#fff1e0', [6, 4]), j = pant = cloth('bo', '#4a78c8', '#ffffff', [3, 3]); const A = c.ao = new THREE.Group(); T.add(A, c.da = lathe(sk, k.body.map(([x, y]) => [x * .985, y]), DEPTH)); A.add(lathe(s, k.body, DEPTH), wrap(j, .305, .94, .03), wrap(j, .88, 1.15, .045, [0, .55]), ring(j, .94, .024, .03), ...strap(j, .42, 1.1), ...[-1, 1].map(q => btn(GOLD, q * .42, 1.1, .05, .09)), rbox(j, at(0, .96, .06), [.34, .2, .05], .05, [.02, 0, 0]), stitch([at(-.5, .92, .055), at(-.5, 1.12, .055), at(0, 1.135, .055), at(.5, 1.12, .055), at(.5, .92, .055)], '#ffd98a'),
      ring(cloth('tron', '#ffd23f'), 1.29, .07, .03), taper(cloth('tron', '#ffd23f'), [at(.3, 1.27, .06), at(.36, 1.12, .1), at(.42, .96, .1)], .075, .05)); sleeve = s; cuff = s;
  }
  if (k.do === 'ong') {
    const s = cloth('soc', '#ffffff', '#d5e8ff', [16, 1]), v = cloth('caro', '#9a6a45', '#b98a60', [5, 4]); pant = cloth('tron', '#5d7fb0'); T.add(lathe(s, k.body, DEPTH), wrap(v, .5, 1.27, .035, [PI, PI - .27]), wrap(pant, .3, .56, .03), ring(mat('#5a3a28', .5), .56, .034, .03), btn(GOLD, 0, .56, .06, .07), ...[.74, .9, 1.05].map(y => btn(mat('#fff2d0', .4), 0, y, .03, .02)),
      ...[-1, 1].map(q => ball(cloth('cham', '#e8486a', '#ffffff', [3, 2]), [at(0, 1.21, .1)[0] + q * .11, 1.2, at(0, 1.2, .09)[2]], [.12, .085, .05], [0, 0, q * .2])), ball('#c93557', at(0, 1.2, .12), .042)); sleeve = fore = s;
  }
  if (k.do === 'ba') {
    const s = cloth('hoa', '#8fdcc8', '#ffffff', [6, 3]), n = cloth('caro', '#ffffff', '#8a5fc0', [14, 2]); pant = cloth('tron', '#5b4a8a'); T.add(lathe(s, k.body, DEPTH), lathe(s, [[R(.6) + .03, .62], [R(.5) + .1, .5], [R(.42) + .16, .4]], DEPTH), ring(n, 1.26, .075, .04), taper(n, [at(-.3, 1.24, .08), at(-.36, 1.06, .1), at(-.4, .82, .08)], .085, .07), taper(n, [at(.26, 1.24, .08), at(.32, 1.1, .1), at(.36, .92, .08)], .08, .065), ...[.98, .82].map(y => btn(mat('#ffffff', .3), 0, y, .032, .015))); sleeve = s; cuff = s;
  }
  c.legs = [-1, 1].map(q => { const g = grp(pill(pant, [0, .24, 0], pant === dk ? .13 : .175, .2), pant === dk ? null : mesh(new THREE.TorusGeometry(.17, .03, 8, 24), pant, [0, .15, 0], 1, [PI / 2, 0, 0]), ball(HOOF, [-.075, .075, .07], [.105, .085, .19], [0, .08, 0]), ball(HOOF, [.075, .075, .07], [.105, .085, .19], [0, -.08, 0])); g.position.x = q * .25; root.add(g); return g; });
  c.tail = grp(taper(dk, [[0, 0, 0], [.14, .05, -.18], [.3, .22, -.26], [.34, .4, -.24]], .05, .03), ball(HOOF, [.34, .45, -.24], [.065, .12, .065])); c.tail.position.set(.18, .6, -.38); T.add(c.tail);
  c.shadow = blob(0, 0, .85, .62); root.add(c.shadow);
  // tay liền: khuỷu tính bằng IK rồi uốn ống cong đi qua khuỷu
  const puff = sleeve === 'puff', up = puff ? sk : sleeve, fur = (o, m) => m === sk ? furry(o) : o;
  c.arms = [-1, 1].map(q => { const m = x => x === sk ? furry({ material: sk }).material : x, r0 = up === sk ? .125 : .14, r1 = fore === sk ? .105 : .122;
    const a = { q, tube: makeArm(m(up), m(fore), r0, r1), sh: fur(orb(puff ? c.puff : up, [q * k.sh, 1.16, .05], puff ? .2 : r0 * 1.04), puff ? 0 : up), hand: makeHand(k) }; if (q < 0) a.flip = 1; if (cuff) { a.cuff = mesh(new THREE.TorusGeometry(.128, .032, 8, 24), cuff); T.add(a.cuff); } T.add(a.tube, a.sh, a.hand); return a; });
  if (c.da) c.arms.forEach(a => { a.mac = a.tube.material; a.vai = a.sh.material; a.tran = [sk, sk]; });
  const H = c.head = new THREE.Group(); H.position.set(0, 1.42, k.stoop ? .07 : 0); T.add(H); makeHead(k, c, H, T);
  if (c.ao) {
    const [rx, ry, rz] = k.head, z = surf(k.head), vet = (p, r, ay = 0) => grp(...[[0, 0, 1], [.75, .35, .6], [-.55, -.6, .55]].map(([dx, dy, q]) => ball(MUD, [dx * r, dy * r, 0], [r * q, r * q * .8, .022]))).translateX(p[0]).translateY(p[1]).translateZ(p[2]).rotateY(ay);
    const mu = c.mu = grp(mesh(new THREE.SphereGeometry(1, 48, 24, 0, PI * 2, 0, 1.12), mat('#ffd86b', .95, { side: THREE.DoubleSide }), [0, 0, 0], [rx * 1.07, ry * 1.09, rz * 1.09]), mesh(new THREE.TorusGeometry(Math.sin(1.12), .055, 10, 64), mat('#ffffff', .9), [0, Math.cos(1.12) * ry * 1.09, 0], [rx * 1.07, rz * 1.09, 1], [PI / 2, 0, 0])); mu.rotation.x = -.42; mu.visible = false; H.children[0].add(mu);
    const mat1 = (x, y, r) => vet([x, y, z(x, y) + .004], r, x * .9), nguc = (phi, y, r) => vet(at(phi, y, .03), r, phi);
    const dau = [mat1(rx * .1, .48, .11), mat1(-rx * .48, .4, .09), mat1(rx * .8, .2, .08), mat1(-rx * .82, .12, .085)], mui = vet([.16, -.2, rz * .6 + k.muz[2] - .04], .07), ma = [mat1(rx * .72, -.16, .09), mat1(-rx * .7, -.28, .075)];
    const F = H.children[0]; F.add(...dau, mui, ...ma); const th = [nguc(.45, 1.14, .1), nguc(-.5, 1.02, .085)]; T.add(...th); c.lam = [...dau, mui, ...ma, ...th];
    // bọt gội đầu: chùm bọt trên đỉnh đầu
    const N = 130, im = c.botDau = new THREE.InstancedMesh(BUB, FOAM, N), M = new THREE.Matrix4(); im.frustumCulled = false; im.foamN = N; im.count = 0;
    for (let i = 0; i < N; i++) { const a = i * 2.4, q = sqrt(rnd(i + 21)), top = i % 3 === 0, x = cos(a) * q * (top ? .24 : .6), zz = sin(a) * q * (top ? .2 : .5), y = ry * sqrt(max(.04, 1 - (x / rx) ** 2 - (zz / rz) ** 2)) + (top ? .06 + .3 * rnd(i + 31) * (1 - q) : .015), r = .05 + .075 * rnd(i + 41) ** 1.6; M.makeScale(r, r, r).setPosition(x, y, zz); im.setMatrixAt(i, M); }
    F.add(im);
    const NR = 110, rau = c.rau = new THREE.InstancedMesh(BUB, FOAM, NR), [mx, my, mz] = k.muz; rau.frustumCulled = false; rau.foamN = NR; rau.count = 0;
    for (let i = 0; i < NR; i++) { const a = -PI * (.06 + .88 * rnd(i + 61)), q = .92 + .5 * rnd(i + 62) * -sin(a), x = cos(a) * mx * q, y = -.18 + sin(a) * my * q, r = .045 + .06 * rnd(i + 63) ** 1.5; M.makeScale(r, r, r).setPosition(x, y, rz * .6 + mz * (.35 + .5 * rnd(i + 64)) * (.5 + .5 * -sin(a))); rau.setMatrixAt(i, M); }
    c.jaw.add(rau);
  }
  return c;
}

// ---------- động tác ----------
// b: phách, u: 0..1 trong câu. Trả {R: tay phải màn hình, L: tay trái, ...}; tay = [x,y,z, rx,ry,rz, nắm(0-1)], L để trống thì đối xứng R.
const bn = b => abs(sin(b * PI)), REST = [.62, .62, .16, PI - .2, 0, .25];
const LREST = [-.62, .62, .16, PI - .2, 0, -.25], TEETH = { w: 1, o: .5, cv: 1, rd: 0, teeth: 1 };
// đánh răng: dx, dy là chỗ đầu bàn chải so với miệng; tay đi theo, stage.js chĩa cán từ miệng về tay
const brush = (dx, dy) => ({ R: [.56 + dx * .7, 1.27 + dy * .7, .9, 0, PI, .9, .9], L: LREST, brush: [dx, dy], mouth: TEETH, y: .012, nod: .02, face: 'vui' });
const mix = (a, z, u) => a.map((v, i) => lerp(v, z[i] ?? v, u));
export const ACT = {
  dung: b => ({ R: REST, y: .02 * bn(b / 2), face: 'vui' }),
  nhay: b => { const s = sin(b * PI / 1); return { R: [1.02, 1.3 + .3 * s, .42, 0, 0, -.35], L: [-1.02, 1.3 - .3 * s, .42, 0, 0, .35], y: .14 * bn(b), roll: .09 * s, legs: s, face: 'cuoi' }; },
  vay: b => ({ R: [1.04, 1.5, .45, 0, 0, -.25 + .4 * sin(b * PI)], L: [-.62, .62, .16, PI - .2, 0, -.25], y: .04 * bn(b), roll: .04 * sin(b * PI / 2), face: 'vui' }),
  vo_tay: b => { const o = .1 + .26 * bn(b); return { R: [o, 1.12, .66, -.35, -PI / 2, 0], y: .05 * bn(b), roll: .04 * sin(b * PI / 2), face: 'cuoi' }; },
  lon: (b, u) => { const k = ease(u * 1.6); return { R: mix([.42, .78, .66, .5, 0, -.2], [1.12, 1.84, .4, 0, 0, -.32], k), y: -.2 * (1 - k) + .12 * k * bn(b), crouch: k < .3 ? 1 : 0, face: 'cuoi' }; },
  nhay_cao: b => ({ R: [1.08, 1.62, .42, 0, 0, -.35], y: .5 * bn(b / 2), legs: .3 * sin(b * PI), face: 'cuoi' }),
  goi_dau: b => { const s = sin(b * TAU); return { R: [.76 + .04 * s, 1.88 + .09 * s, .56, 0, -PI / 2, .35, .35], L: [-.76 + .04 * s, 1.88 - .09 * s, .56, 0, PI / 2, -.35, .35], spread: 1, y: .02 * bn(b), roll: .05 * sin(b * PI / 2), nod: .08, face: 'cuoi' }; },
  rua_tai: b => { const s = .08 * sin(b * TAU); return { R: [.86, 1.9 + s, .5, 0, -PI / 2, .3, .4], L: [-.86, 1.9 - s, .5, 0, PI / 2, -.3, .4], roll: .12 * sin(b * PI / 2), y: .02 * bn(b), face: 'cuoi' }; },
  chay: b => { const s = sin(b * TAU); return { R: [.62, 1.0 + .22 * s, .3 + .35 * s, .5, 0, -.2, .6], L: [-.62, 1.0 - .22 * s, .3 - .35 * s, .5, 0, .2, .6], y: .16 * bn(b * 2), legs: 1.6 * s, lean: .12, roll: .07 * s, face: 'cuoi' }; },
  lac: b => { const s = sin(b * TAU * 2); return { R: [.78, 1.05 + .12 * s, .55, .3, 0, -.5], L: [-.78, 1.05 - .12 * s, .55, .3, 0, .5], spread: 1, no: .42 * s, roll: .13 * s, y: .03, face: 'cuoi' }; },
  rua_mui: b => ({ R: [.42 + .05 * sin(b * TAU), 1.72 + .05 * cos(b * TAU), .88, 0, -.5, .9, .7], point: 1, L: LREST, y: .02 * bn(b), face: 'hien' }),
  ky_tay: b => { const s = sin(b * TAU / 2); return { R: [-.2 + .22 * s, 1.14 + .04 * s, .82, PI / 2, -1.2, .4, .5], L: [-.66, 1.06, .72, PI / 2, .3, 0], y: .02 * bn(b), nod: .1, face: 'vui' }; },
  te_nuoc: b => ({ R: [.72, .98 + .34 * bn(b), .78, PI / 2 - .6, 0, -.3], spread: 1, y: .05 * bn(b), roll: .05 * sin(b * PI / 2), face: 'cuoi' }),
  nghich_bun: b => { const s = sin(b * PI); return { R: [.3, .55 + .28 * max(0, s), .72, 1.9, 0, 0], L: [-.3, .55 + .28 * max(0, -s), .72, 1.9, 0, 0], y: -.17, crouch: 1, lean: .16, roll: .05 * s, face: 'cuoi' }; },
  nhin_tay: b => ({ R: [.24, 1.12 + .02 * sin(b * PI), .74, -.1, -.25 + .3 * sin(b * PI / 2), -.12], y: .02 * bn(b), nod: .16, face: 'ngac_nhien' }),
  doi: b => ({ R: [.2, .84 + .02 * sin(b * TAU), .52, .1, PI - .3, 1.2], nod: .12 + .05 * sin(b * PI), roll: .05 * sin(b * PI / 2), y: 0, face: 'lo' }),
  voi: (b, u) => ({ R: mix(REST, [.66, 1.05, .62, .95, 0, -.3], ease(u * 2.2)), L: [-.6, .7, .2, PI - .3, 0, -.3], lean: .1 * ease(u * 2.2), roll: -.07 * ease(u * 2.2), turn: .3, y: .02 * bn(b), face: 'cuoi' }),
  khoan: b => ({ R: [.52, 1.32, .66, .1, PI, .2 * sin(b * PI)], L: [-.6, .66, .2, PI - .2, 0, -.25], y: .03 * bn(b), nod: .08, face: 'hien' }),
  chi: b => ({ R: [.68, 1.12, .55 + .03 * sin(b * PI), 1.1, 0, -.4, .9], point: 1, L: [-.6, .66, .2, PI - .2, 0, -.25], y: .03 * bn(b), turn: .2, face: 'vui' }),
  xoa_long: b => { const s = .09 * sin(b * TAU); return { R: [.075, 1.02 + s, .8, -.5, -PI / 2, 0], L: [-.075, 1.02 - s, .8, -.5, PI / 2, 0], y: .025 * bn(b), nod: .1, face: 'cuoi' }; },
  xoa_mu: b => { const s = .09 * sin(b * TAU); return { R: [.1 + s, 1.09, .82, PI / 2 + .25, 0, 1.25], L: [-.06, .98, .8, PI / 2 + .25, 0, -1.25], y: .025 * bn(b), nod: .12, face: 'vui' }; },
  xoa_ke: b => { const s = .055 * sin(b * TAU); return { R: [.07, .98 + s, .8, -.4, -PI / 2 + .5, -.45], L: [-.07, .98 - s, .8, -.4, PI / 2 - .5, .45], spread: 1, y: .025 * bn(b), nod: .1, face: 'cuoi' }; },
  xoa_cai: b => ({ L: [-.12, .96, .78, .1, PI / 2 - .5, .5, .8], thumbUp: 1, R: [.015, 1.13, .83, 1.2, -1.0 + .7 * sin(b * TAU), 1.0, .75], y: .025 * bn(b), nod: .1, face: 'vui' }),
  hung_nuoc: b => ({ R: [.12, 1.0 + .03 * sin(b * TAU), .86, 1.05, -.35, .2], L: [-.12, 1.0 - .03 * sin(b * TAU), .86, 1.05, .35, -.2], y: .02 * bn(b), nod: .14, face: 'cuoi' }),
  lau_khan: b => { const s = .1 * sin(b * TAU); return { R: [.1 + s * .5, 1.05, .82, .9, -1.2, .5], L: [-.1 + s * .5, 1.0, .8, .9, 1.2, -.5], y: .03 * bn(b), nod: .08, face: 'vui' }; },
  khoe_tay: b => ({ R: [.62, 1.2, .72, 0, .1, -.15 + .12 * sin(b * PI)], y: .07 * bn(b), roll: .06 * sin(b * PI), face: 'cuoi' }),
  ngui_tay: b => ({ R: [.13, 1.42 + .02 * sin(b * PI), .98, -.4, -1.3, 0], nod: -.03 + .05 * sin(b * PI / 2), y: .03 * bn(b), face: 'ngu' }),
  an: b => ({ R: [.1, 1.2 + .03 * sin(b * TAU), .9, .1, PI, .25, .8], L: [-.5, .8, .4, 1.2, 0, -.2], y: .03 * bn(b), chew: 1, face: 'cuoi' }),
  om: b => ({ R: [.6, 1.0, .5, .8, -.7, .4], roll: .06 * sin(b * PI / 2), y: .03 * bn(b), face: 'ngu' }),
  buon: b => ({ R: [.3, .8, .5, PI - .5, 0, .6], nod: .25, roll: .03 * sin(b * PI / 2), y: -.02, face: 'buon' }),
  ngu: b => ({ R: REST, nod: .2, roll: .1, y: .015 * sin(b * PI / 4), face: 'ngu' }),
  te: (b, u) => { const k = ease((u - .2) / .1); return { R: mix([1.0, 1.35, .45, 0, 0, -.3], [.62, .72, .72, .9, 0, -.5], k), y: (1 - k) * .28 * bn(b) - .26 * k, crouch: k > .5 ? 1 : 0, lean: .12 * k, roll: .09 * k * sin(b * PI / 2), face: 'ngac_nhien' }; },
  om_tay: b => ({ R: [.12, 1.04, .84, -.3, -.3, .45, .25], L: [-.04, .9, .84, -1.1, .6, -.9, .3], nod: .14, roll: .05 * sin(b * PI / 2), y: -.02, face: 'buon' }),
  // chăm vết xước: tay phải chìa ra cho thấy lòng bàn tay, tay trái làm việc
  xem_tay: b => ({ R: [.17, .96 + .015 * sin(b * PI), .97, 0, 0, .12], L: LREST, y: .01 * bn(b), nod: .1, face: 'vui' }),
  rua_dau: b => ({ R: [.14 + .025 * sin(b * PI), .92, .99, 0, 0, .35], L: [-.14, .76, .92, -1.2, .5, -1.0, .3], y: .01 * bn(b), nod: .14, face: 'vui' }),
  tham: b => ({ R: [.17, .9, .97, -.35, 0, .2], L: [-.18, 1.02 + .15 * bn(b), 1.0, .5, .5, -1.4, .6], y: .01 * bn(b), nod: .14, face: 'vui' }),
  dan: b => ({ R: [.17, .93, .97, 0, 0, .15], L: [-.34 + .13 * bn(b), .92, 1.04, .2, .5, -1.5, .7], point: 1, y: .01 * bn(b), nod: .14, face: 'vui' }),
  thom: b => ({ R: [.1, 1.2 + .06 * bn(b), 1.0, -.2, 0, .5], L: LREST, nod: .12 + .08 * bn(b), mouth: { w: .2, o: .28, cv: 0, rd: 1 }, face: 'hien' }),
  chai_tren: b => brush(.13 * sin(b * TAU), .035),
  chai_duoi: b => brush(.13 * sin(b * TAU), -.075),
  chai_tron: b => brush(.11 * cos(b * PI * 2), -.02 + .075 * sin(b * PI * 2)),
  chai_sau: b => ({ ...brush(.17 + .06 * sin(b * TAU), -.01), turn: .28, roll: .05 }),
  nho: b => ({ R: [.62, .9, .55, 0, PI, .5, .9], L: LREST, lean: .22 + .04 * bn(b), nod: .28, mouth: { w: .2, o: .3, cv: 0, rd: 1 }, face: 'hien' }),
  khoe_rang: b => ({ R: [.66, 1.3 + .03 * sin(b * TAU), .66, 0, .1, -.3], y: .06 * bn(b), roll: .06 * sin(b * PI), mouth: TEETH, face: 'vui' }),
  ngap: b => ({ R: [.17, 1.22, .95, -.2, PI, .9], L: [-.95, 1.62, .3, 0, 0, .5], nod: -.1, roll: .07 * sin(b * PI / 4), mouth: { w: .45, o: .75 + .2 * bn(b / 2), cv: 0, rd: 1 }, face: 'ngu' }),
  lo_lang: b => ({ R: [.78, .98 + .02 * sin(b * PI), .55, -.2, -.3, -.55], y: .02 * bn(b / 2), roll: .05 * sin(b * PI / 2), nod: .06, face: 'lo' }),
  // đồ chơi: ôm khư khư, cầm hai tay, đưa cho bạn, xin, nảy bóng, xếp khối
  om_do: b => ({ R: [.3, .98, .66, -.3, -PI / 2 - .25, 0, .35], roll: .07 * sin(b * PI), no: .38 * sin(b * PI * 1.5), y: .02 * bn(b), turn: -.25, face: 'chau' }),
  cam_do: b => ({ R: [.37, .96 + .02 * sin(b * PI), .84, -.25, -PI / 2, 0, .2], y: .04 * bn(b), roll: .04 * sin(b * PI / 2), gaze: [0, 0], face: 'vui' }),
  dua: b => ({ R: [.37, .98, 1.0 + .03 * sin(b * PI), -.1, -PI / 2, 0, .15], lean: .08, y: .03 * bn(b), gaze: [0, 0], face: 'cuoi' }),
  xin: b => ({ R: [.34, .98 + .025 * sin(b * PI), .88, -1.2, PI, .2], nod: .04 * sin(b * PI), roll: .04 * sin(b * PI / 2), y: .03 * bn(b), gaze: [0, 0], face: 'hien' }),
  nay_bong: b => ({ R: [.38, .9 + .18 * abs(cos(b * PI)), .92, 1.25, 0, -.2], y: .04 * bn(b), gaze: [0, -.5], face: 'cuoi' }),
  xep: b => ({ R: [.34, .8 + .3 * bn(b / 2), .92, .8, -.9, 0, .5], L: LREST, lean: .1, y: .02 * bn(b), nod: .1, gaze: [0, -.4], face: 'vui' }),
  doc_sach: b => ({ R: [.34, .98, .82, -.4, -PI / 2, 0, .4], y: .02 * bn(b), roll: .03 * sin(b * PI / 2), nod: .1, face: 'cuoi' }),
};
// nét mặt: [mắt, cỡ mắt, lông mày cao, lông mày nghiêng, miệng khép, mí sụp]
export const FACE = { vui: ['open', 1, .02, .13, 'smile'], cuoi: ['joy', 1, .05, .12, 'open'], hien: ['open', .97, .02, .12, 'smile', .2], ngac_nhien: ['open', 1.12, .08, .1, 'o', -.15], lo: ['open', 1.04, .03, .4, 'sad'], buon: ['open', .92, 0, .5, 'sad', .35], chau: ['open', .96, -.02, -.32, 'sad', .22], ngu: ['nap', 1, .02, 0, 'smile'] };

const BUSY = /^(lac|goi|rua_|ky_|te_nuoc|xoa|hung|lau|ngui|an$|chuoi|chai|nho|doc|rua|tham|dan$|thom|xem|om_tay|om_do|cam_|dua|xin|nay_bong|xep)/;      // hai tay đang làm việc: thân lắc ít để tay không lệch khỏi vòi nước, đạo cụ
const V = (...a) => new THREE.Vector3(...a), tmp2 = V();
// o: {mouth: khẩu hình | null, dirt, foam, face, turn, cry, gaze: [x, y] -1..1, alt: 1 thì đổi bên động tác}
export function poseChar(c, act, b, u, o = {}) {
  if (!ACT[act]) throw new Error('không có động tác: ' + act);
  const k = c.k, st = k.st, busy = BUSY.test(act), B = b + (o.alt || 0), p = ACT[act](B, u), late = ACT[act](B - .16, u), amp = busy ? 1 : st.amp, y = (p.y || 0) * (p.y > 0 ? amp : 1), y2 = (late.y || 0) * (late.y > 0 ? amp : 1), vy = y - y2;
  const sway = (busy ? .3 : 1) * st.sway * sin((b + st.ph) * PI), roll = (p.roll || 0) + sway, sq = .04 * cos(b * TAU) * (p.y > .03 ? 1 : .45) - min(.05, max(-.05, vy * .28)), T = c.torso;
  T.position.set(sway * .7, y, 0); T.scale.set(1 + sq * .5, 1 - sq, 1 + sq * .5); T.rotation.set((p.lean || 0) + (k.stoop || 0), 0, -roll);
  c.root.rotation.y = (o.turn ?? 0) + (p.turn || 0) * (o.turn < 0 ? -1 : 1) * .6 + (busy ? 0 : .05 * sin((b / 2 + st.ph) * PI));
  c.legs.forEach((g, i) => { const s = (i ? 1 : -1) * (p.legs || 0), step = busy || p.legs || p.crouch ? 0 : .05 * max(0, (i ? 1 : -1) * sin((b + st.ph) * PI)) * amp; g.position.y = max(0, y - .02) + .12 * max(0, s) + step; g.rotation.x = -.4 * max(0, s) - step * 2; g.scale.y = p.crouch ? .62 : 1; g.position.x = (i ? 1 : -1) * (p.crouch ? .36 : .25); });
  c.shadow.scale.set(.85 - .25 * min(1, y * 2), .62 - .2 * min(1, y * 2), 1);
  // đầu, tai, tóc, chuông, váy đi sau thân một nhịp ngắn
  const lr = (late.roll || 0) + (busy ? .3 : 1) * st.sway * sin((b + st.ph - .2) * PI);
  c.head.rotation.set(lerp(p.nod || 0, late.nod || 0, .6) - (k.stoop || 0) + .025 * sin(b * PI) + vy * .3, (o.look || 0) + (p.no || 0), lr * .6 + st.tilt * sin((b / 2 + st.ph) * PI - .3));
  c.ears.forEach((g, i) => { const q = i ? 1 : -1; g.rotation.z = q * (-.16 + .12 * sin(b * PI - .6 + i * .3) - vy * 2.2); g.rotation.y = q * -.12; });
  c.tuft.rotation.set(-.9 * vy + .1 * sin(b * PI - .9), 0, .2 * sin(b * PI - .9) - lr * .8);
  if (c.bell) c.bell.rotation.set(-vy * 1.5, 0, .35 * sin(b * PI - .8) - lr);
  if (c.skirt) { c.skirt.rotation.set(-vy * .4, 0, lr * 1.1 - roll * .5); const w = 1 + max(-.08, min(.16, -vy * .9)); c.skirt.scale.set(w, 2 - w, w); }
  c.tail.visible = !o.tran; c.tail.rotation.set(0, 0, .3 * sin(b * PI) + .15 * sin(b * TAU - 1));
  const Rh = p.R, Lh = p.L || [-p.R[0], p.R[1], p.R[2], p.R[3], -p.R[4], -p.R[5], p.R[6]];
  c.arms.forEach(a => {
    const h = a.q > 0 ? Rh : Lh, S = V(a.q * k.sh, 1.16, .05), low = h[1] < 1.05 ? 1 : max(0, 1 - (h[1] - 1.05) / .25), E = V(h[0] + (abs(h[0]) > .55 ? a.q * (k.sh - .4) * .8 : 0), h[1], h[2] + (k.push || 0) * low), d = tmp2.copy(E).sub(S), l = .475, len = min(d.length(), l * 1.96);
    d.normalize(); E.copy(S).addScaledVector(d, len);
    a.hand.position.copy(E); a.hand.rotation.set(h[3], h[4], h[5], 'YXZ'); const hs = 1.14 * (o.hands || 1); a.hand.scale.set(a.flip ? hs : -hs, hs, hs);
    const wr = V(0, -.13, 0).applyEuler(a.hand.rotation).multiplyScalar(hs).add(E), dv = wr.clone().sub(S), L = min(dv.length(), l * 1.99); dv.normalize();
    const pole = V(a.q * .8, -.75, -.35); pole.addScaledVector(dv, -pole.dot(dv)).normalize();
    const el = S.clone().addScaledVector(dv, L / 2).addScaledVector(pole, sqrt(max(0, l * l - L * L / 4)));
    const mid = S.clone().add(wr).multiplyScalar(.5), bend = el.clone().sub(mid).multiplyScalar(1.7).add(mid), axis = V(0, 1, 0).applyEuler(a.hand.rotation), end = E.clone().addScaledVector(axis, -.015 * hs), c1 = S.clone().lerp(bend, .62), c2 = E.clone().addScaledVector(axis, -.3 * hs).lerp(bend, .22), curve = a.tube.shape(S, c1, c2, end, .078 * hs); if (a.cuff) { a.cuff.position.copy(curve.getPoint(.52)); a.cuff.quaternion.setFromUnitVectors(V(0, 0, 1), curve.getTangent(.52)); }
    a.hand.shape(Math.round((h[6] || 0) * 5) / 5, !!p.spread, !!(p.point && a.q > 0), !!(p.thumbUp && a.q < 0));
    a.hand.dirt.visible = o.dirt > .02; a.hand.dirt.scale.set(1, 1, max(.01, o.dirt || 0)); a.hand.dirt.children.forEach((m, i) => m.visible = i / 8 < (o.dirt || 0));
    a.hand.scrape.visible = a.q > 0 && !!o.scrape && !o.bang; a.hand.bandage.visible = a.q > 0 && !!o.bang;
    a.hand.foam.visible = o.foam > .02; a.hand.foam.count = max(1, floor(a.hand.foamN * min(1, o.foam || 0)));
  });
  c.cheekMud.visible = o.dirt > .5 && !c.lam;
  if (c.ao) {
    c.ao.visible = !o.tran && !o.khan; if (c.khan) c.khan.visible = !!o.khan; c.mu.visible = !!o.khan; if (c.da) c.arms.forEach(a => { a.tube.material = o.tran ? a.tran : a.mac; a.sh.material = o.tran ? a.tran[0] : a.vai; a.cuff.visible = !o.tran; }); c.tuft.visible = !o.khan; c.legs.forEach(g => g.visible = !o.tran);
    const n = Math.round(c.lam.length * Math.max(0, Math.min(1, o.lam || 0))); c.lam.forEach((m, i) => m.visible = i >= c.lam.length - n);
    c.botDau.count = Math.round(c.botDau.foamN * Math.max(0, Math.min(1, o.goi || 0)));
    c.rau.count = Math.round(c.rau.foamN * Math.max(0, Math.min(1, o.rau || 0)));
  }
  // nét mặt
  const f = FACE[o.face || p.face]; if (!f) throw new Error('không có nét mặt: ' + o.face);
  const eye = f[0] === 'joy' && floor((b + st.ph * 4) / 4) % 2 === 0 ? 'hi' : f[0], bl = ((b * .55 + k.s * 7) % 4.6), blink = bl < .2 ? sin(bl / .2 * PI) : 0, open = eye === 'open' || eye === 'hi';
  const sc = floor(b / 3 + k.s * 5), gz = o.gaze || p.gaze || (busy || act === 'nhin_tay' || act === 'nghich_bun' ? [0, -.75] : [(rnd(sc) - .5) * .5, (rnd(sc + 9) - .5) * .3]), gx = gz[0], gy = gz[1];
  c.eyes.forEach(g => {
    g.open.visible = open; g.joy.visible = eye === 'joy'; g.nap.visible = eye === 'nap'; const e = k.eye * f[1]; g.open.scale.set(e, e * 1.24, k.eye * .55);
    g.lid.rotation.x = lerp(-1.08 + (f[5] || 0) - gy * .22, 1.25, blink); g.low.rotation.x = PI + 1.15 - (eye === 'hi' ? .5 : 0) - blink * .5; g.tx.offset.set(-gx * .1 + (g.position.x > 0 ? .022 : -.022), -gy * .12); g.hi.forEach(h => { h.visible = blink < .35; });
  });
  c.brows.forEach((g, i) => { g.position.y = c.browY + f[2] * 1.1 + (eye === 'hi' ? .03 : 0) + .012 * sin(b * PI); g.rotation.z = (i ? -1 : 1) * f[3]; });
  let m = { w: .6, o: 0, cv: f[4] === 'sad' ? -.8 : .85, rd: 0 };
  if (o.mouth) m = { ...o.mouth, cv: f[4] === 'sad' ? -.75 : f[4] === 'o' ? -.1 : .7 }; else if (p.chew) m = { w: .25, o: .1 + .22 * bn(b * 2), cv: .3, rd: 0 }; else if (f[4] === 'open') m = { w: .85, o: .5, cv: .9, rd: 0 }; else if (f[4] === 'o') m = { w: .3, o: .45, cv: 0, rd: 1 };
  if (p.mouth) m = p.mouth; c.brush = p.brush || null; c.mfoam.count = Math.round(c.mfoam.foamN * Math.max(0, Math.min(1, o.bot || 0)));
  c.setMouth(m); c.jaw.scale.y = 1 + .13 * m.o;
  c.tears.forEach(t => { t.visible = !!o.cry; const v = (b * .5 + (t.q > 0 ? .5 : 0)) % 1; t.position.set(t.q * (c.ex + .07 + .06 * v), -.05 - .35 * v, c.tearZ); });
}
