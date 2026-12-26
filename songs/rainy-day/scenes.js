// Riêng cho bài ngày mưa: phòng bên cửa sổ, sân mưa, hiên nhà, ao có ếch và ốc sên, trời hửng nắng, đồi cầu vồng.
// L.mua = độ to của mưa (0..1); L.ban = 1 giậm / 2 nhảy cho nước bắn; L.mau = số dải cầu vồng đã hiện;
// L.doc_mau = [a, b] hiện lần lượt dải a..b trong câu; L.dem_mau = từng dải nảy theo phách; L.ech, L.oc = ếch, ốc sên; L.nang = mặt trời lên.
import { PROP, ACT, SET, THREE, mat, mesh, ball, cyl, pill, rbox, tube, arc, star, grp, tex, rnd, lerp, blob } from '/world.js';
const { sin, cos, abs, max, min, PI } = Math, TAU = PI * 2, bn = b => abs(sin(b * PI)), seq = n => [...Array(n).keys()];
const at = (o, x, y, z, s = 1) => { o.position.set(x, y, z); o.scale.setScalar(s); return o; };
const soft = o => { o.traverse(q => { q.castShadow = q.receiveShadow = false; }); return o; };
const INK = mat('#2a2140', .18), WHITE = mat('#ffffff', .3), DEPTH = .86;
const eye = (x, y, z, r) => grp(ball(INK, [x, y, z], [r, r * 1.15, r * .6]), ball(WHITE, [x + r * .3, y + r * .4, z + r * .55], r * .33));

// ---------- đồ mặc và ô ----------
const bk = k => { const P = new THREE.SplineCurve(k.body.map(p => new THREE.Vector2(...p))).getPoints(120); return y => { for (let i = 1; i < P.length; i++) if (P[i].y >= y) return lerp(P[i - 1].x, P[i].x, (y - P[i - 1].y) / (P[i].y - P[i - 1].y || 1)); return P[P.length - 1].x; }; };
const boots = col => (k, c) => c.legs.map(leg => { const m = mat(col, .25), g = grp(cyl(m, [0, .2, 0], [.2, .3, .2]), ball(m, [0, .1, .09], [.21, .12, .25]), mesh(new THREE.TorusGeometry(.198, .035, 10, 28), mat('#ffffff', .5), [0, .35, 0], 1, [PI / 2, 0, 0]), rbox(mat(new THREE.Color(col).multiplyScalar(.7).getStyle(), .6), [0, .022, .07], [.32, .045, .4], .02)); leg.add(g); return g; });
const coat = (col, trim) => (k, c) => {
  const R = bk(k), m = mat(col, .32), t = mat(trim, .35), off = .115, g = new THREE.Group();
  const pts = seq(12).map(i => { const y = lerp(.36, 1.27, i / 11); return new THREE.Vector2(R(y) + off + .05 * max(0, 1 - (y - .36) / .25), y); });
  const body = mesh(new THREE.LatheGeometry(pts, 56), m, [0, 0, 0], [1, 1, DEPTH]); body.material.side = THREE.DoubleSide;
  const zf = y => (R(y) + off + .012) * DEPTH;
  g.add(body, tube(t, seq(6).map(i => { const y = lerp(.4, 1.22, i / 5); return [0, y, zf(y)]; }), .022), mesh(new THREE.TorusGeometry(R(1.27) + off, .05, 12, 48), t, [0, 1.27, 0], [1, DEPTH, 1], [PI / 2, 0, 0]),
    mesh(new THREE.TorusGeometry(R(.36) + off + .05, .03, 10, 56), t, [0, .37, 0], [1, DEPTH, 1], [PI / 2, 0, 0]), ...[-1, 1].map(q => rbox(t, [q * .26, .68, zf(.68) * .93], [.2, .05, .05], .02, [0, q * .45, 0])), ball(mat('#ffd23f', .25), [0, 1.18, zf(1.18) + .02], .045));
  c.torso.add(g);
  const sleeves = v => c.arms.forEach(a => { a.da ||= [a.tube.material, a.sh.material]; a.tube.material = v ? m : a.da[0]; a.sh.material = v ? m : a.da[1]; });
  return [g, sleeves];
};
const hat = (col, trim) => (k, c) => {
  const m = mat(col, .3), t = mat(trim, .35), ry = k.head[1], g = new THREE.Group();
  const dome = mesh(new THREE.SphereGeometry(1, 40, 20, 0, TAU, 0, PI / 2), m, [0, 0, 0], [.55, .44, .52]);
  g.add(dome, mesh(new THREE.CylinderGeometry(.56, .8, .09, 48, 1), m, [0, -.02, 0]), mesh(new THREE.TorusGeometry(.8, .035, 10, 64), t, [0, -.065, 0], 1, [PI / 2, 0, 0]), mesh(new THREE.TorusGeometry(.545, .045, 10, 56), t, [0, .05, 0], [1, .95, 1], [PI / 2, 0, 0]), ball(t, [0, .45, 0], .07));
  g.position.set(0, .55 + ry * .83, -.04); g.rotation.x = -.14; c.head.add(g);
  return [g, v => { c.tuft.visible = !v; }];
};
PROP.ung_vang = boots('#ffcf1f'); PROP.ung_do = boots('#ff5566');
PROP.ao_vang = coat('#ffd93a', '#ff8a3d'); PROP.ao_do = coat('#ff6170', '#ffd23f');
PROP.mu_vang = hat('#ffd93a', '#ff8a3d'); PROP.mu_do = hat('#ff6170', '#ffffff');
PROP.du = () => {
  const g = new THREE.Group(), cols = ['#ff6170', '#ffd23f', '#4fc3f7', '#8ed66a'];
  seq(8).forEach(i => { const m = mat(cols[i % 4], .35); m.side = THREE.DoubleSide; g.add(mesh(new THREE.SphereGeometry(1, 10, 14, i * TAU / 8, TAU / 8, 0, PI / 2), m, [0, 1.5, 0], [1.2, .48, 1.0])); });
  g.add(cyl(mat('#7a5a8f', .4), [0, .75, 0], [.035, 1.68, .035]), arc(mat('#ff6170', .35), .11, .04, PI, [.11, -.08, 0], PI), ball(mat('#ffd23f', .3), [0, 2.0, 0], .07));
  return soft(g);
};

// ---------- thứ trong cảnh ----------
const cloudM = c => mat(c, .9, { emissive: c, emissiveIntensity: .18 });
const cloud = (c, s) => { const m = cloudM(c); return soft(at(grp(ball(m, [0, 0, 0], [1, .62, .6]), ball(m, [-.85, -.12, 0], [.62, .42, .45]), ball(m, [.9, -.1, 0], [.7, .46, .5])), 0, 0, 0, s)); };
const ground = (a, b) => { const g = soft(mesh(new THREE.PlaneGeometry(60, 34), mat('#ffffff', .95, { map: tex(512, 512, (c, w, h) => { c.fillStyle = a; c.fillRect(0, 0, w, h); for (let i = 0; i < 600; i++) { c.fillStyle = b; c.beginPath(); c.ellipse(rnd(i) * w, rnd(i + 900) * h, 4 + 9 * rnd(i + 3), 3 + 5 * rnd(i + 5), 0, 0, TAU); c.fill(); } }) }), [0, -.01, -6], 1, [-PI / 2, 0, 0])); const f = g.clone(); f.position.z += 34; return grp(g, f); };
const bush = (cols, x, z, s, seed) => { const g = grp(...seq(9).map(i => { const a = i * 2.4 + seed; return ball(mat(cols[i % cols.length], .85), [cos(a) * .55 * rnd(i + seed), .35 + .3 * rnd(i + seed + 4), sin(a) * .3], .3 + .18 * rnd(i + seed + 8)); })); return at(g, x, 0, z, s); };
const bloom = (x, z, c) => grp(cyl(mat('#4fa24a', .9), [x, .12, z], [.015, .24, .015]), ...seq(5).map(i => ball(mat(c, .5), [x + .07 * cos(i * TAU / 5), .26 + .07 * sin(i * TAU / 5), z], [.055, .055, .03])), ball(mat('#ffd23f', .4), [x, .26, z + .03], .035));
const flowers = (n, seed) => grp(...seq(n).map(i => { const x = (i % 2 ? 1 : -1) * (3.2 + 5 * rnd(i + seed)); return bloom(x, -2.8 + 4.4 * rnd(i + seed + 40), ['#ff8fb3', '#ffffff', '#c79bff', '#ffb056'][i % 4]); }));
const tree = (x, z, s, seed) => at(grp(cyl(mat('#9a6644', .9), [0, .8, 0], [.19, 1.6, .19]), ...seq(13).map(i => { const a = i * 2.4 + seed, h = rnd(i + seed) * 2 - 1, q = Math.sqrt(1 - h * h); return ball(mat(['#3f9c63', '#52ae6a', '#6ac070'][i % 3], .85), [cos(a) * q * .85, 2.2 + h * .6, sin(a) * q * .6], .5 + .2 * rnd(i + seed + 3)); })), x, 0, z, s);
const house = (x, z) => at(grp(rbox(mat('#ffe3b8', .8), [0, 1.2, 0], [3.2, 2.4, 1.6], .08), mesh(new THREE.ConeGeometry(2.55, 1.4, 4), mat('#e0645c', .7), [0, 3.1, 0], 1, [0, PI / 4, 0]), rbox(mat('#7cc6e8', .3), [-.8, 1.35, .82], [.75, .75, .05], .05), rbox(WHITE, [-.8, 1.35, .85], [.06, .75, .02], .01), rbox(WHITE, [-.8, 1.35, .85], [.75, .06, .02], .01), rbox(mat('#b4724a', .8), [.8, .75, .82], [.7, 1.5, .05], .04), ball(mat('#ffd23f', .3), [1.0, .75, .87], .06)), x, 0, z);

// mưa rơi: những giọt mảnh, số giọt theo L.mua
function rainFall(n = 420, W = 18, z0 = -6, z1 = 2.5) {
  const m = new THREE.MeshBasicMaterial({ color: '#e6f6ff', transparent: true, opacity: .62, depthWrite: false }), geo = new THREE.CylinderGeometry(.011, .011, .3, 5);
  const im = new THREE.InstancedMesh(geo, m, n), M = new THREE.Matrix4(); im.frustumCulled = false;
  return { g: im, tick(b, v) { im.visible = v > 0; im.count = Math.round(n * min(1, v)); for (let i = 0; i < n; i++) { const y = ((rnd(i + 7) * 7 - b * (2.3 + .9 * rnd(i + 8))) % 7 + 7) % 7; M.makeRotationZ(.09); M.setPosition((rnd(i) - .5) * W + .09 * y, y, lerp(z0, z1, rnd(i + 5))); im.setMatrixAt(i, M); } im.instanceMatrix.needsUpdate = true; } };
}
// vũng nước dưới chân; L.ban = 1 bắn khi giậm (mỗi phách), 2 bắn khi nhảy chạm đất (mỗi 2 phách)
function puddles(spots) {
  const g = new THREE.Group(), water = mat('#86d2f2', .06, { emissive: '#3a9fce', emissiveIntensity: .18 }), edge = mat('#d6f4ff', .2), dropM = mat('#aee4ff', .08, { emissive: '#4fb8e8', emissiveIntensity: .25 });
  const P = spots.map(([x, z, r], k) => { const d = grp(soft(mesh(new THREE.CircleGeometry(1, 40), water, [0, .012, 0], [r, r * .62, 1], [-PI / 2, 0, 0])), soft(mesh(new THREE.TorusGeometry(1, .014, 6, 48), edge, [0, .015, 0], [r, r * .62, 1], [-PI / 2, 0, 0]))); d.position.set(x, 0, z); g.add(d);
    const ring = soft(mesh(new THREE.TorusGeometry(1, .012, 6, 40), edge, [x, .02, z], 1, [-PI / 2, 0, 0])); g.add(ring);
    const drops = seq(14).map(i => { const o = soft(ball(dropM, [0, 0, 0], [.045, .075, .045])); g.add(o); return o; });
    return { x, z, r, ring, drops }; });
  return { g, tick(b, L) { const ban = L.ban || 0, T = ban === 2 ? 2 : 1, v = ban ? (b / T) % 1 : (b / 4) % 1;
    P.forEach((p, k) => { const s = (ban ? .35 + .9 * v : .2 + .7 * ((v + k * .31) % 1)) * p.r; p.ring.scale.set(s, s * .62, 1);
      p.drops.forEach((o, i) => { const q = v / .55, a = i * TAU / 14 + k; o.visible = !!ban && q < 1; if (!o.visible) return; const rr = p.r * (.45 + (.5 + .35 * rnd(i)) * q), h = (ban === 2 ? .85 : .45) * (.6 + .5 * rnd(i + 3)) * 4 * q * (1 - q); o.position.set(p.x + rr * cos(a), h + .03, p.z + rr * .62 * sin(a) + .15); o.scale.set(.045 * (1 - .5 * q), .08 * (1 - .5 * q), .045 * (1 - .5 * q)); }); }); } };
}
function outdoor({ sky, grass, speck, clouds, far }) {
  const g = new THREE.Group(), R = rainFall(), sets = { 2: puddles([[-1.15, .12, .95], [1.15, .12, .95], [-4.2, -.6, .7], [4.4, .2, .8]]), 3: puddles([[-2.1, .12, .85], [-.1, -.35, .85], [2.1, .12, .85], [-4.6, .2, .6], [4.8, -.4, .6]]) };
  g.add(ground(grass, speck), soft(ball(mat(far, .95), [-10, -.4, -17], [10, 4.4, 3])), soft(ball(mat(far, .95), [9, -.4, -18], [12, 5, 3])), R.g, sets[2].g, sets[3].g, flowers(46, 3),
    ...[[-7.6, -5.2, 1.15, 1], [7.8, -5.6, 1.05, 5]].map(([x, z, s, k]) => tree(x, z, s, k)), ...[[-5.2, -3.4, 1.1], [-2.3, -4.2, .8], [3.1, -4, 1], [5.9, -3, .9]].map(([x, z, s], i) => bush(['#4db564', '#6cc96d', '#8fd879'], x, z, s, i * 5)),
    ...seq(26).map(i => rbox(mat('#fff1d6', .9), [-9 + i * .72, .42, -5.1], [.16, .84, .08], .05)), rbox(mat('#f3ddb4', .9), [0, .55, -5.15], [19, .09, .06], .02));
  const cl = clouds.map(([c, x, y, s]) => { const q = cloud(c, s); q.position.set(x, y, -13); g.add(q); return q; });
  return { g, sky, y: 0, rain: R, pud: sets, cl, tick(b, L) { R.tick(b, L.mua || 0); const n = L.cast?.length === 3 ? 3 : 2; sets[2].g.visible = n === 2; sets[3].g.visible = n === 3; sets[n].tick(b, L); cl.forEach((q, i) => { q.position.x = clouds[i][1] + .35 * sin(b / 8 + i * 2); }); } };
}
SET.san_mua = () => { const o = outdoor({ sky: ['#7aa4cf', '#cfe3f2'], grass: '#84cc6c', speck: 'rgba(80,150,80,.45)', far: '#86bf9c', clouds: [['#c3d2e8', -7, 6.2, 1.7], ['#d3dff0', -1, 6.8, 1.4], ['#b9c9e2', 5, 6.1, 1.9], ['#d3dff0', 10, 6.7, 1.3]] }); o.g.add(house(6.4, -7.4)); return o; };

SET.tanh = () => {
  const o = outdoor({ sky: ['#8ecbf5', '#fff2cf'], grass: '#92d870', speck: 'rgba(95,170,80,.45)', far: '#97cf9f', clouds: [['#ffffff', -6, 6.0, 1.3], ['#ffffff', 1, 6.6, 1.0], ['#ffffff', 7, 6.2, 1.4]] });
  const gold = mat('#ffd83a', .4, { emissive: '#ffb300', emissiveIntensity: .45 }), sun = grp(ball(gold, [0, 0, 0], [1, 1, .35]), ...seq(12).map(i => { const a = i * TAU / 12; return pill(gold, [1.35 * cos(a), 1.35 * sin(a), 0], .09, .34, [0, 0, a - PI / 2]); }), eye(-.3, .18, .36, .12), eye(.3, .18, .36, .12), arc(INK, .38, .05, PI * .7, [0, -.08, .37], PI * 1.15), ...[-.6, .6].map(x => ball(mat('#ff9a7a', .5), [x, -.12, .31], [.18, .11, .06])));
  soft(sun); o.g.add(sun); const tick = o.tick;
  o.tick = (b, L) => { tick(b, L); const up = L.nang ? min(1, max(0, b - (L.b0 || 0)) / 3) : 0; sun.position.set(5.9, lerp(.8, 4.9, up), -9); sun.visible = L.nang !== 0; sun.rotation.z = .12 * sin(b * PI / 2); sun.scale.setScalar(1.2 + .05 * bn(b)); if (L.nang == null) sun.position.y = 4.9; };
  return o;
};

SET.cau_vong = () => {
  const o = outdoor({ sky: ['#8fd0ff', '#eef9ff'], grass: '#8fd96e', speck: 'rgba(90,165,80,.45)', far: '#9ad6a8', clouds: [['#ffffff', -6.3, 1.1, 1.25], ['#ffffff', 6.3, 1.1, 1.25], ['#ffffff', 9, 6.4, 1]] });
  o.cl.forEach((q, i) => { if (i < 2) q.position.z = -8.6; });
  const cols = ['#ff4d5e', '#ff9a2e', '#ffdd2e', '#5ecb52', '#3fa9f5', '#9a6be0'];
  const bands = cols.map((c, i) => { const m = new THREE.MeshBasicMaterial({ color: c }), r = 5.75 - .4 * i; const q = soft(mesh(new THREE.TorusGeometry(r, .21, 10, 120, PI), m, [0, .1, -9], 1)); o.g.add(q); return q; });
  const sparkle = seq(10).map(i => { const q = soft(star(mat('#ffffff', .2, { emissive: '#fff2a8', emissiveIntensity: .8 }), [0, 0, -7], .16)); o.g.add(q); return q; });
  const tick = o.tick;
  o.tick = (b, L) => {
    tick(b, L); o.cl[0].position.set(-6.0, .9, -8.6); o.cl[1].position.set(6.0, .9, -8.6);
    const v = max(0, min(1, (b - (L.b0 || 0)) / (L.beats || 8))); let n = L.mau || 0, hot = -1;
    if (L.doc_mau) { const [a, z] = L.doc_mau, k = min(z - a - 1, Math.floor(v * 1.15 * (z - a))); n = a + k + 1; hot = a + k; }
    if (L.dem_mau) hot = Math.floor(b) % 6;
    bands.forEach((q, i) => { q.visible = i < n; q.scale.set(1, 1, 1); q.position.z = -9; if (i === hot) { q.scale.setScalar(1 + .025 * bn(b * 2)); q.scale.z = 2.2; q.position.z = -8.8; } });
    sparkle.forEach((q, i) => { q.visible = n >= 6; const a = .25 + i * (PI - .5) / 9, r = 6.3 + .25 * sin(b * PI / 2 + i); q.position.set(r * cos(a), .1 + r * sin(a) * .93, -8.5); q.scale.setScalar(.12 + .1 * bn(b / 2 + i * .37)); q.rotation.z = b / 3 + i; });
  };
  return o;
};

// ---------- phòng bên cửa sổ ----------
SET.cua_so = () => {
  const g = new THREE.Group(), wall = mat('#ffdcae', .95), wood = mat('#c98a5a', .85), frame = mat('#ffffff', .5);
  const floor = soft(mesh(new THREE.PlaneGeometry(40, 30), mat('#ffffff', .8, { map: tex(512, 512, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#d9a066' : '#e2ad75'; c.fillRect(0, i * 64, w, 64); c.fillStyle = 'rgba(120,70,40,.35)'; c.fillRect(0, i * 64, w, 3); c.fillRect((i * 173) % w, i * 64, 3, 64); } }, [4, 3]) }), [0, -.01, 6], 1, [-PI / 2, 0, 0]));
  // tường khoét cửa sổ rộng ở giữa
  const Wz = -2.6, H = [1.05, 4.0], X = 3.1;
  g.add(floor, rbox(wall, [-X - 7, 4, Wz], [14, 8.4, .3], .02), rbox(wall, [X + 7, 4, Wz], [14, 8.4, .3], .02), rbox(wall, [0, H[0] / 2, Wz], [X * 2, H[0], .3], .02), rbox(wall, [0, (H[1] + 8.2) / 2, Wz], [X * 2, 8.2 - H[1], .3], .02));
  const cy = (H[0] + H[1]) / 2, hh = H[1] - H[0];
  g.add(rbox(frame, [0, H[0], Wz + .2], [X * 2 + .5, .2, .55], .07), rbox(frame, [0, H[1], Wz + .14], [X * 2 + .3, .18, .25], .06), ...[-X, 0, X].map(x => rbox(frame, [x, cy, Wz + .1], [x ? .18 : .1, hh, .2], .04)), rbox(frame, [0, cy + .35, Wz + .08], [X * 2, .08, .12], .03));
  // bên ngoài cửa sổ
  g.add(soft(mesh(new THREE.PlaneGeometry(14, 7), new THREE.MeshBasicMaterial({ map: tex(256, 256, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#6e93bf'); q.addColorStop(1, '#c4dcee'); c.fillStyle = q; c.fillRect(0, 0, w, h); }) }), [0, 3, -6])),
    soft(ball(mat('#76b98a', .95), [-2.6, .2, -5.4], [3.2, 1.7, .5])), soft(ball(mat('#69ab80', .95), [2.8, 0, -5.2], [3.4, 1.6, .5])), ...[[-2.2, 3.7, 1], [1.9, 3.9, 1.15]].map(([x, y, s]) => { const q = cloud('#c5d4ea', s * .8); q.position.set(x, y, -4.8); return q; }));
  const R = rainFall(230, 7.5, -4.4, -3.0); g.add(R.g);
  const beads = seq(26).map(i => { const o = soft(ball(mat('#eaf8ff', .05, { transparent: true, opacity: .8, emissive: '#9fd8ff', emissiveIntensity: .25 }), [0, 0, 0], [.04, .065, .02])); g.add(o); return o; });
  // rèm, chậu cây, đồ chơi
  const curtain = mat('#ff8f9e', .9); g.add(...[-1, 1].flatMap(q => seq(4).map(i => pill(curtain, [q * (X + .28 + .2 * i), cy + .05, Wz + .38 - .04 * (i % 2)], .15, hh - .1))), cyl(wood, [0, H[1] + .32, Wz + .45], [.05, X * 2 + 2, .05], [0, 0, PI / 2]));
  g.add(grp(cyl(mat('#e0645c', .7), [-4.8, .35, -1.8], [.38, .7, .38]), ...seq(9).map(i => ball(mat(i % 2 ? '#4fae5c' : '#6cc46a', .8), [-4.8 + .42 * cos(i * 2.4), 1.0 + .5 * rnd(i), -1.8 + .2 * sin(i * 2.4)], [.24, .3, .16]))),
    rbox(wood, [5.0, .55, -2.1], [1.7, 1.1, .7], .06), ...['#4fc3f7', '#ffd23f', '#ff6170'].map((c, i) => rbox(mat(c, .4), [4.6 + .4 * i, 1.3, -2.0], [.34, .34, .34], .05, [0, .3 * i, 0])), ball(mat('#8ed66a', .4), [5.55, 1.33, -2.0], .22),
    cyl(mat('#7fc7e8', .9), [0, .008, .4], [3.4, .016, 1.6]), cyl(mat('#fff1c8', .9), [0, .012, .4], [2.6, .02, 1.2]));
  return { g, sky: ['#ffdcae', '#ffdcae'], y: 0, tick(b, L) { R.tick(b, L.mua ?? 1); beads.forEach((o, i) => { const v = (b * (.05 + .05 * rnd(i)) + rnd(i + 2)) % 1; o.position.set((rnd(i + 4) - .5) * X * 1.9, H[1] - .1 - v * (hh - .2), Wz + .16); }); } };
};

// ---------- hiên nhà ----------
SET.hien = () => {
  const g = new THREE.Group(), wall = mat('#aee0d2', .95), deck = mat('#d9a066', .85), white = mat('#ffffff', .6);
  g.add(ground('#84cc6c', 'rgba(80,150,80,.45)'), rbox(deck, [0, -.06, -.2], [9.4, .14, 4.2], .04), ...seq(11).map(i => rbox(mat('#c48d57', .9), [-4.4 + i * .88, .012, -.2], [.03, .01, 4.1], .004)));
  g.add(rbox(wall, [0, 2.5, -2.4], [7.2, 5, .3], .05), ...seq(9).map(i => rbox(mat('#9fd3c4', .95), [0, .45 + i * .52, -2.23], [7.1, .03, .02], .008)),
    grp(rbox(white, [0, 1.55, -2.22], [1.75, 3.15, .08], .05), rbox(mat('#ff6170', .45), [0, 1.5, -2.17], [1.5, 2.95, .08], .06), mesh(new THREE.CircleGeometry(.34, 32), mat('#bfeaff', .1), [0, 2.35, -2.12]), mesh(new THREE.TorusGeometry(.35, .05, 10, 40), white, [0, 2.35, -2.12]), ball(mat('#ffd23f', .25), [.52, 1.45, -2.1], .09)),
    rbox(mat('#e0645c', .75), [0, 4.55, -1.4], [8.4, .26, 2.6], .08), ...seq(14).map(i => ball(mat(i % 2 ? '#ffffff' : '#e0645c', .7), [-3.9 + i * .6, 4.4, -.12], [.3, .2, .08])),
    ...[-4.0, 4.0].map(x => rbox(white, [x, 2.2, -.2], [.2, 4.5, .2], .06)));
  // móc treo và ghế để ủng
  g.add(rbox(deck, [-2.45, 2.55, -2.18], [1.7, .18, .08], .04), ...[-3.0, -2.45, -1.9].map(x => ball(mat('#ffd23f', .3), [x, 2.52, -2.1], .07)), rbox(deck, [2.5, .45, -1.85], [1.8, .14, .6], .05), ...[-.75, .75].map(x => rbox(deck, [2.5 + x, .2, -1.85], [.12, .42, .5], .04)),
    at(grp(cyl(mat('#7fc7e8', .5), [0, .35, 0], [.26, .7, .26]), ...[0, 1].map(i => cyl(mat(['#ffd23f', '#8ed66a'][i], .4), [-.08 + .16 * i, .95, 0], [.05, .9, .05], [0, 0, .18 - .36 * i]))), 3.55, 0, -1.7));
  const hang = [['#ffd93a', -3.0], ['#ff6170', -2.45]].map(([c, x]) => { const m = mat(c, .35), q = grp(cyl(m, [0, -.35, 0], [.24, .7, .1]), ball(m, [0, -.68, 0], [.32, .12, .12]), ...[-1, 1].map(s => pill(m, [s * .24, -.3, 0], .08, .38, [0, 0, s * .35]))); q.position.set(x, 2.45, -2.02); g.add(q); return q; });
  const bench = ['#ffcf1f', '#ff5566'].map((c, i) => { const m = mat(c, .3), q = grp(...[-.16, .16].map(x => grp(cyl(m, [x, .2, 0], [.11, .36, .11]), ball(m, [x, .06, .09], [.13, .08, .19])))); q.position.set(2.05 + .9 * i, .52, -1.8); g.add(q); return q; });
  const R = rainFall(380, 20, -6, 1.5); g.add(R.g, ...[[-6.4, -2.2, 1.2], [6.6, -2.4, 1.1], [-7.6, .2, .8], [7.8, .4, .8]].map(([x, z, s], i) => bush(['#4db564', '#6cc96d', '#8fd879'], x, z, s, i * 3)), tree(-8.6, -5, 1.2, 2), tree(8.8, -5.4, 1.1, 8));
  return { g, sky: ['#7aa4cf', '#cfe3f2'], y: 0, tick(b, L) { R.tick(b, L.mua || 0); bench.forEach(q => { q.visible = !(L.do >= 1); }); hang.forEach(q => { q.visible = !(L.do >= 2); q.rotation.z = .05 * sin(b * PI / 2); }); } };
};

// ---------- ao: ếch và ốc sên ----------
const frog = () => { const gr = mat('#5ecb52', .4), lt = mat('#d9f7a8', .5), g = new THREE.Group();
  const body = grp(ball(gr, [0, .42, 0], [.52, .42, .42]), ball(lt, [0, .34, .22], [.36, .28, .24]), ...[-1, 1].map(q => grp(ball(gr, [q * .25, .82, .12], .19), ball(WHITE, [q * .25, .85, .26], .12), ball(INK, [q * .25, .85, .37], [.06, .07, .03]), ball(mat('#ff9fb0', .6), [q * .34, .52, .37], [.09, .06, .03]), ball(gr, [q * .46, .14, .1], [.24, .13, .3], [0, q * .4, 0]), pill(gr, [q * .24, .2, .34], .075, .22, [.25, 0, q * .25]))), arc(INK, .17, .022, PI * .75, [0, .6, .4], PI * 1.12));
  const sac = ball(mat('#f3ffd0', .2), [0, .4, .46], .14); g.add(body, sac);
  return { g, tick(b, v) { const hop = v === 2 ? .3 * max(0, sin(b * PI / 2)) : .04 * bn(b); body.position.y = hop; sac.position.y = .4 + hop; sac.visible = v === 2; sac.scale.setScalar(.08 + .13 * bn(b)); } }; };
const snail = () => { const sk = mat('#ffd9a0', .5), sh = mat('#ff8fb3', .35), g = grp(pill(sk, [0, .11, 0], .11, .62, [0, 0, PI / 2]), ball(sk, [.38, .24, 0], [.15, .19, .14]), ...[-.07, .07].map(z => grp(cyl(sk, [.42, .46, z], [.022, .24, .022], [0, 0, -.25]), eye(.46, .6, z + .02, .045))), arc(INK, .06, .012, PI * .7, [.46, .24, .13], PI * 1.15),
  ball(sh, [-.1, .42, 0], [.32, .32, .17]), mesh(new THREE.TorusGeometry(.2, .035, 10, 40), mat('#ffe27a', .4), [-.1, .42, .16]), mesh(new THREE.TorusGeometry(.09, .03, 10, 30), mat('#ffe27a', .4), [-.07, .44, .17])); return g; };
SET.ao_ech = () => {
  const g = new THREE.Group(), R = rainFall(), water = mat('#5cbfe8', .06, { emissive: '#2a8fbe', emissiveIntensity: .2 }), bark = mat('#a8714a', .9), F = frog(), S = snail();
  g.add(ground('#84cc6c', 'rgba(80,150,80,.45)'), soft(mesh(new THREE.CircleGeometry(1, 64), water, [0, .012, -1.3], [5.6, 2.5, 1], [-PI / 2, 0, 0])), soft(mesh(new THREE.TorusGeometry(1, .03, 8, 80), mat('#e6cf98', .9), [0, .03, -1.3], [5.6, 2.5, 1], [-PI / 2, 0, 0])), R.g,
    soft(ball(mat('#86bf9c', .95), [-10, -.4, -17], [10, 4.4, 3])), soft(ball(mat('#86bf9c', .95), [9, -.4, -18], [12, 5, 3])), tree(-7.4, -5.4, 1.15, 3), tree(7.6, -5.8, 1.1, 9), flowers(36, 11),
    cyl(bark, [0, .34, -.45], [.36, 2.6, .36], [0, 0, PI / 2]), ...[-1.3, 1.3].map(x => cyl(mat('#e8c08a', .9), [x, .34, -.45], [.33, .03, .33], [0, 0, PI / 2])), ...[-1.3, 1.3].map(x => mesh(new THREE.TorusGeometry(.19, .018, 8, 36), mat('#c89460', .9), [x * 1.014, .34, -.45], 1, [0, PI / 2, 0])),
    ...[[-3.6, -.4, .55], [3.5, -.9, .65], [-2.7, -2.5, .45], [2.4, -2.7, .5], [.3, -3.1, .4]].map(([x, z, r], i) => grp(soft(mesh(new THREE.CircleGeometry(1, 32, .3, TAU - .6), mat(i % 2 ? '#4fae5c' : '#63c06a', .6), [x, .03, z], r, [-PI / 2, 0, i])), i % 2 ? bloom(x, z + .05, '#ff8fb3') : new THREE.Group())),
    ...seq(16).map(i => { const x = (i % 2 ? 1 : -1) * (4.2 + 1.6 * rnd(i)), z = -3.2 + 1.2 * rnd(i + 3), h = .8 + .8 * rnd(i + 6); return grp(cyl(mat('#5a9e44', .9), [x, h / 2, z], [.025, h, .025]), pill(mat('#9a6238', .9), [x, h, z], .06, .22)); }),
    ...[['#c3d2e8', -6, 6.2, 1.6], ['#d3dff0', 1, 6.8, 1.3], ['#b9c9e2', 7, 6.2, 1.7]].map(([c, x, y, s]) => { const q = cloud(c, s); q.position.set(x, y, -13); return q; }));
  F.g.position.set(-.45, .68, -.4); F.g.scale.setScalar(1.25); g.add(F.g, S);
  const trail = seq(22).map(i => { const o = soft(ball(mat('#eef6ff', .05, { metalness: .5, emissive: '#cfe6ff', emissiveIntensity: .45 }), [0, .7, -.2], [.075, .022, .22])); g.add(o); return o; });
  const twinkle = seq(4).map(i => { const o = soft(star(mat('#ffffff', .2, { emissive: '#e8f4ff', emissiveIntensity: 1 }), [0, 0, .02], .1)); g.add(o); return o; });
  const rings = seq(5).map(i => { const o = soft(mesh(new THREE.TorusGeometry(1, .012, 6, 40), mat('#e3fbff', .2), [-4 + 2 * i, .03, -1.3 - 1.2 * rnd(i)], 1, [-PI / 2, 0, 0])); g.add(o); return o; });
  return { g, sky: ['#7aa4cf', '#d8ecf2'], y: 0, tick(b, L) {
    R.tick(b, L.mua || 0); rings.forEach((o, i) => { const v = (b / 3 + i / 5) % 1; o.scale.set(.1 + .7 * v, (.1 + .7 * v) * .5, 1); o.visible = v < .85; });
    F.g.visible = !!L.ech; F.tick(b, L.ech); S.visible = !!L.oc; const v = max(0, min(1, (b - (L.b0 || 0)) / (L.beats || 8))), x = L.oc === 2 ? .7 + .35 * v : .35 + .35 * v;
    F.g.position.x = L.oc ? -.75 : 0;
    S.position.set(x, .68, -.28); S.scale.setScalar(1.15);
    trail.forEach((o, i) => { o.position.x = .02 + i * .05; o.visible = !!L.oc && o.position.x < x - .34; });
    twinkle.forEach((o, i) => { o.visible = L.oc === 2; o.position.set(.05 + i * .2, .82 + .04 * (i % 2), -.02); o.scale.setScalar(.04 + .07 * bn(b / 2 + i * .27)); o.rotation.z = b / 2 + i; });
  } };
};

// ---------- động tác ----------
ACT.nghe_ngong = b => ({ R: [.78, 1.92, .42, 0, 0, .35, 0], L: [-.62, .62, .16, PI - .2, 0, -.25], y: .015 * bn(b), roll: .12 + .03 * sin(b * PI / 2), face: 'vui' });
ACT.go_nhip = b => { const s = sin(b * TAU); return { R: [.42, .74 + .16 * max(0, s), .66, PI / 2, 0, 0, 0], L: [-.42, .74 + .16 * max(0, -s), .66, PI / 2, 0, 0, 0], y: .035 * bn(b), roll: .05 * sin(b * PI / 2), face: 'cuoi' }; };
ACT.so_mu = b => { const s = sin(b * PI); return { R: [.82, 1.94 + .05 * s, .42, 0, -PI / 2, .35, .2], y: .05 * bn(b), roll: .1 * sin(b * PI / 2), face: 'cuoi' }; };
ACT.giam = b => { const s = sin(b * PI); return { R: [.85, 1.15 + .2 * s, .45, 0, 0, -.3, 1], L: [-.85, 1.15 - .2 * s, .45, 0, 0, .3, 1], legs: 1.7 * s, y: .08 * bn(b), roll: .07 * s, face: 'cuoi' }; };
ACT.xem_chan = b => ({ R: [.86, .92 + .05 * sin(b * PI), .5, .3, 0, -.4, 0], y: .02 * bn(b), nod: .3, roll: .07 * sin(b * PI / 2), face: 'cuoi' });
ACT.keo_khoa = b => { const k = abs(sin(b * PI / 2)); return { R: [.06, .72 + .5 * k, .84, -.3, -PI / 2, 0, .8], L: [-.3, .72, .74, -.3, PI / 2, 0, .8], y: .03 * bn(b), nod: .22 - .2 * k, face: 'cuoi' }; };
ACT.ech = b => ({ R: [.82, .72, .6, 0, 0, -.5, 0], crouch: 1, y: -.14 + .42 * bn(b / 2), face: 'cuoi' });
ACT.suyt = b => ({ R: [.12, 1.56, .86, 0, 0, .15, .2], L: [-.62, .62, .16, PI - .2, 0, -.25], y: .02 * bn(b / 2), roll: .08 * sin(b * PI / 2), point: true, face: 'vui' });
ACT.nhin_xa = b => ({ R: [.34, 2.02, .66, PI / 2, 0, 1.3, 0], L: [-.62, .62, .16, PI - .2, 0, -.25], y: .02 * bn(b), nod: -.14, roll: .06 * sin(b * PI / 4), face: 'ngac_nhien' });
ACT.che_du = b => ({ R: [.62, 1.28, .52, 0, 0, 0, 1], L: [-.62, .62, .16, PI - .2, 0, -.25], y: .03 * bn(b), roll: .03 * sin(b * PI / 2), face: 'cuoi' });
ACT.dem_ngon = b => { const s = sin(b * PI / 2); return { R: [.66 + .2 * s, 1.62, .55, 0, 0, -.2 * s, .2], L: [-.62, .62, .16, PI - .2, 0, -.25], point: true, y: .04 * bn(b), roll: .06 * s, face: 'cuoi' }; };
