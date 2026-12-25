// Riêng cho bài trốn tìm: rừng, ao, rừng tối; thỏ, ếch, cú; dấu hỏi; động tác che mắt, suỵt, đi tìm, rón rén.
// L.con = ['tho'|'ech'|'cu'] hiện con vật; L.hoi = [x, y, z] dấu hỏi trên chỗ đang đoán.
import { PROP, ACT, SET, THREE, mat, mesh, ball, cyl, pill, rbox, tube, arc, star, grp, tex, rnd, lerp, blob } from '/world.js';
const { sin, cos, abs, max, PI } = Math, TAU = PI * 2, bn = b => abs(sin(b * PI)), seq = n => [...Array(n).keys()];
const at = (o, x, y, z, s = 1) => { o.position.set(x, y, z); o.scale.setScalar(s); return o; };
const soft = o => { o.traverse(q => { q.castShadow = q.receiveShadow = false; }); return o; };
const INK = mat('#2a2140', .18), WHITE = mat('#ffffff', .3);

// ---------- cây cối, đá, nấm ----------
const leafBall = (cols, x, y, z, r, n, seed) => grp(...seq(n).map(i => { const a = i * 2.4 + seed, h = rnd(i + seed) * 2 - 1, q = Math.sqrt(1 - h * h); return ball(mat(cols[i % cols.length], .85), [x + cos(a) * q * r * .75, y + h * r * .55, z + sin(a) * q * r * .6], r * (.42 + .22 * rnd(i + 3 + seed))); }), ball(mat(cols[0], .85), [x, y, z], r * .72));
const pine = (x, z, s, c) => at(grp(cyl(mat('#8a5a3c', .9), [0, .4, 0], [.14, .8, .14]), ...[[1.1, 1.0, 1.2], [.9, 1.65, 1.05], [.68, 2.25, .95]].map(([r, y, h], i) => mesh(new THREE.ConeGeometry(r, h, 18), mat(c[i % c.length], .85), [0, y, 0]))), x, 0, z, s);
const trunk = (x, z, r, cols, bark = '#9a6644') => grp(cyl(mat(bark, .9), [x, 1.6, z], [r, 3.2, r]), ball(mat(bark, .9), [x, .08, z], [r * 1.5, .16, r * 1.4]),
  ...[-1, 1].map(q => cyl(mat('#7d5136', .9), [x + q * r * .72, 1.3, z + r * .68], [.04, 2.4, .04])), ball(mat('#5e3b28', .9), [x + .08, 1.15, z + r * .96], [.16, .24, .06]), leafBall(cols, x, 3.75, z, 1.5, 22, 3), blob(x, z, r * 2.2, r * 1.6));
const bush = (x, z, cols, berry) => grp(leafBall(cols, x, .62, z, 1.05, 20, 11), leafBall(cols, x - .7, .34, z + .15, .6, 9, 5), leafBall(cols, x + .72, .34, z + .15, .6, 9, 8),
  ...seq(12).map(i => ball(mat(berry, .25), [x - .8 + 1.6 * rnd(i + 2), .3 + .75 * rnd(i + 30), z + 1.0 - .1 * rnd(i)], .07)), blob(x, z, 1.5, .8));
const rock = (x, z, s, c = '#b9b4c9') => at(grp(ball(mat(c, .9), [0, .42, 0], [.95, .66, .62]), ball(mat(c, .9), [.62, .26, .2], [.55, .42, .42]), ball(mat('#a9a3bd', .9), [-.65, .2, .25], [.45, .32, .34]), ball(mat('#c9c5d8', .9), [-.2, .78, .08], [.5, .42, .4]), blob(0, .1, 1.3, .8)), x, 0, z, s);
const shroom = (x, z, s, c) => at(grp(cyl(mat('#fff1da', .8), [0, .36, 0], [.17, .72, .17]), mesh(new THREE.SphereGeometry(1, 28, 14, 0, TAU, 0, PI / 2), mat(c, .45), [0, .66, 0], [.62, .5, .62]), cyl(mat('#f3d9b8', .8), [0, .66, 0], [.6, .03, .6]),
  ...[[0, 1.15, .05], [-.33, .93, .36], [.34, .9, .38], [.12, .76, .57], [-.45, .77, .2]].map(p => ball(WHITE, p, [.09, .06, .09])), blob(0, 0, .6, .45)), x, 0, z, s);
const tuft = (n, c, x0, x1, z0, z1) => { const geo = new THREE.ConeGeometry(.045, .26, 5), m = mat(c, .95); return grp(...seq(n).map(i => soft(mesh(geo, m, [lerp(x0, x1, rnd(i)), .1, lerp(z0, z1, rnd(i + 500))], 1 + rnd(i + 9) * .6, [0, 0, (rnd(i + 4) - .5) * .7])))); };
const bloom = (x, z, c) => grp(cyl(mat('#4fa24a', .9), [x, .12, z], [.015, .24, .015]), ...seq(5).map(i => ball(mat(c, .5), [x + .07 * cos(i * TAU / 5), .26 + .07 * sin(i * TAU / 5), z], [.055, .055, .03])), ball(mat('#ffd23f', .4), [x, .26, z + .03], .035));
const ground = (a, b) => soft(mesh(new THREE.PlaneGeometry(40, 30), mat('#ffffff', .95, { map: tex(512, 512, (c, w, h) => { c.fillStyle = a; c.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { c.fillStyle = b; c.beginPath(); c.ellipse(rnd(i) * w, rnd(i + 900) * h, 4 + 9 * rnd(i + 3), 3 + 5 * rnd(i + 5), 0, 0, TAU); c.fill(); } }) }), [0, 0, -5], 1, [-PI / 2, 0, 0]));

// ---------- con vật ----------
const eye = (x, y, z, r) => grp(ball(INK, [x, y, z], [r, r * 1.2, r * .6]), ball(WHITE, [x + r * .3, y + r * .45, z + r * .55], r * .33));
PROP.tho = () => { const w = mat('#fbf7ff', .7), p = mat('#ff9fbe', .6); return grp(ball(w, [0, .3, 0], [.32, .3, .3]), ball(w, [0, .72, .08], .27),
  ...[-1, 1].map(q => grp(pill(w, [q * .13, 1.14, .04], .075, .4, [0, 0, -q * .18]), pill(p, [q * .13, 1.14, .1], .035, .32, [0, 0, -q * .18]))), eye(-.1, .77, .32, .045), eye(.1, .77, .32, .045),
  ball(p, [0, .67, .36], [.045, .032, .03]), ...[-1, 1].map(q => ball(mat('#ffc2d4', .8), [q * .17, .66, .27], [.07, .045, .03])), ...[-1, 1].map(q => ball(w, [q * .17, .06, .2], [.14, .08, .18])), ball(w, [0, .3, -.3], .12)); };
PROP.ech = () => { const g = mat('#63cf52', .35), l = mat('#cdf39a', .5); return grp(ball(g, [0, .26, 0], [.42, .28, .34]), ball(l, [0, .2, .14], [.3, .2, .24]),
  ...[-1, 1].map(q => grp(ball(g, [q * .2, .53, .08], .15), ball(WHITE, [q * .2, .55, .19], .1), eye(q * .2, .55, .27, .055), ball(g, [q * .38, .1, .05], [.16, .1, .24]), ball(g, [q * .2, .05, .33], [.1, .05, .12]), ball(mat('#ff9fae', .7), [q * .27, .3, .29], [.06, .035, .02]))),
  arc(INK, .15, .016, PI * .8, [0, .36, .34], PI * 1.1)); };
PROP.cu = () => { const n = mat('#a9744c', .75), k = mat('#e9c79a', .8); return grp(ball(n, [0, .45, 0], [.4, .5, .34]), ball(k, [0, .34, .14], [.28, .34, .24]),
  ...[-1, 1].map(q => grp(ball(WHITE, [q * .16, .66, .28], [.15, .15, .08]), eye(q * .16, .66, .36, .07), mesh(new THREE.ConeGeometry(.09, .2, 10), n, [q * .27, .97, .02], 1, [0, 0, -q * .35]), ball(mat('#8a5c3a', .8), [q * .38, .4, .02], [.11, .32, .24], [0, 0, q * .18]), ball(mat('#ffb03a', .4), [q * .13, -.02, .16], [.08, .05, .1]))),
  mesh(new THREE.ConeGeometry(.06, .14, 10), mat('#ffb03a', .4), [0, .54, .38], 1, [PI * .82, 0, 0])); };
PROP.kinh = () => grp(...[-1, 1].map(q => arc(mat('#6b4326', .3), .17, .032, TAU, [q * .2, 0, 0])), pill(mat('#6b4326', .3), [0, .03, 0], .025, .08, [0, 0, PI / 2]));
const hoi = () => { const y = mat('#ffd23f', .3, { emissive: '#ffb400', emissiveIntensity: .35 }), e = mat('#5b3fa8', .5), q = (m, r, z) => grp(tube(m, [[-.2, .48, z], [-.12, .66, z], [.08, .7, z], [.22, .56, z], [.17, .38, z], [.02, .28, z], [0, .12, z]], r), ball(m, [0, -.13, z], r * 1.5));
  return soft(grp(q(e, .11, -.05), q(y, .075, .06))); };

// ---------- khung chung của một cảnh ngoài trời ----------
function world(g, sky, extra, tick) {
  const marks = hoi(), cr = { tho: PROP.tho(), ech: PROP.ech(), cu: PROP.cu() }; g.add(marks, ...Object.values(cr)); extra.cr = cr;
  return { g, sky, tick(b, L) {
    marks.visible = !!L.hoi; if (L.hoi) { marks.position.set(L.hoi[0], L.hoi[1] + .12 * bn(b / 2), L.hoi[2]); marks.rotation.y = .35 * sin(b * PI / 4); marks.scale.setScalar(1.15 + .1 * bn(b)); }
    const on = L.con || []; for (const k in cr) { cr[k].visible = on.includes(k); }
    tick(b, L, cr);
  } };
}

SET.rung = () => {
  const g = new THREE.Group(), cols = ['#4fb75a', '#66c862', '#86d66a'];
  const bui = bush(-2.5, -.35, cols, '#ff5d73'); g.add(bui);
  g.add(ground('#86d463', 'rgba(105,190,80,.45)'), ...[[-11, -13, 2.2], [-8, -11, 1.7], [-5.4, -12, 2.4], [-2.2, -13, 1.9], [1.2, -11.5, 2.2], [4.4, -12.5, 1.8], [7.4, -11, 2.3], [10.5, -13, 2]].map(([x, z, s], i) => pine(x, z, s, i % 2 ? ['#2f8f68', '#3aa374', '#48b581'] : ['#3b9a5c', '#4bae68', '#5fc276'])),
    trunk(-5.6, -3.6, .45, cols), trunk(5.8, -4.4, .5, ['#62c25a', '#7dd168', '#9ade74']), trunk(1.6, -7.5, .4, cols),
    rock(2.5, -.4, 1), shroom(5.0, -.1, 1.0, '#ff6f7d'), shroom(-4.6, .3, .7, '#b48cf2'), tuft(360, '#6fbf4f', -8, 8, -3.5, 2.6),
    ...seq(22).map(i => { const q = i % 2 ? 1 : -1; return bloom(q * (.9 + 5 * rnd(i)), -1.6 + 3.2 * rnd(i + 40), ['#ff8fb3', '#ffffff', '#c79bff', '#ffb056'][i % 4]); }));
  const nam = shroom(0, 0, .9, '#ff6f7d'); g.add(nam);   // cây nấm tí hon cho Bố trốn (L.nam = vị trí x)
  return world(g, ['#8ed8ff', '#e9fbe4'], {}, (b, L, cr) => { nam.visible = L.nam != null; bui.visible = !nam.visible; if (nam.visible) nam.position.set(L.nam, 0, .05); at(cr.tho, 2.45, .02 + .42 * bn(b), .55, 1.2); cr.tho.rotation.y = -.2; });
};

SET.ao = () => {
  const g = new THREE.Group(), cols = ['#56bd63', '#78cf6c', '#9bdc78'];
  const water = mat('#59c9e8', .08, { emissive: '#2a9fc8', emissiveIntensity: .18 }), rim = mat('#d9c08c', .95);
  g.add(ground('#a3dd72', 'rgba(130,200,90,.45)'), ball(rim, [2.5, -.015, .0], [2.55, .06, 1.9]), ball(water, [2.5, .02, .0], [2.3, .06, 1.66]));
  const rings = seq(3).map(i => { const o = soft(mesh(new THREE.TorusGeometry(1, .012, 8, 48), mat('#d9f7ff', .2), [2.5, .09, 0], 1, [-PI / 2, 0, 0])); g.add(o); return o; });
  const pad = (x, z, s) => at(grp(mesh(new THREE.CircleGeometry(.5, 28, .5, TAU - .6), mat('#3fae5a', .6, { side: THREE.DoubleSide }), [0, 0, 0], 1, [-PI / 2, 0, 0]), ball(mat('#ff9fc4', .4), [.22, .08, -.2], [.12, .09, .12])), x, .1, z, s);
  g.add(pad(2.1, .7, 1.1), pad(3.5, -.3, .8), pad(1.3, -.5, .7), ...seq(14).map(i => { const x = 3.4 + 1.8 * rnd(i), z = -1.9 + .7 * rnd(i + 9), h = .8 + .7 * rnd(i + 3); return grp(cyl(mat('#5a9e44', .9), [x, h / 2, z], [.025, h, .025]), pill(mat('#9a6238', .9), [x, h, z], .06, .22)); }),
    trunk(-2.6, -.35, .5, cols, '#a8724c'), bush(-5.2, -1.6, cols, '#ffd23f'), rock(.2, -2.4, .7), rock(5.3, .7, .5),
    ...[[-10, -12, 6, 2.6, '#8fd39a'], [0, -15, 10, 4.2, '#7fc9a6'], [10, -12, 7, 3, '#92d48e']].map(([x, z, r, h, c]) => ball(mat(c, .95), [x, -.3, z], [r, h, 3])),
    ...[[-7, -8, 1.5], [6.6, -7.5, 1.7], [-3.8, -9, 1.2], [3, -9.5, 1.3]].map(([x, z, s]) => pine(x, z, s, ['#3f9d6c', '#52b37a', '#68c688'])), tuft(300, '#7fc454', -8, -.2, -3, 2.6),
    ...seq(16).map(i => bloom(-.4 - 5 * rnd(i), -1.4 + 3 * rnd(i + 40), ['#ffd23f', '#ffffff', '#ff8fb3'][i % 3])));
  return world(g, ['#a8e4ff', '#fff3d6'], {}, (b, L, cr) => {
    rings.forEach((o, i) => { const v = (b / 4 + i / 3) % 1; o.scale.set(.25 + 1.9 * v, (.25 + 1.9 * v) * .7, 1); o.visible = v < .85; });
    at(cr.ech, 2.1, .1 + .55 * bn(b), .7, 1.35); cr.ech.rotation.y = -.25;
  });
};

SET.rung_dom = () => {
  const g = new THREE.Group(), cols = ['#2f7f72', '#3c9280', '#4ea58c'], wood = mat('#a2704a', .9);
  g.add(ground('#4f9a72', 'rgba(60,130,100,.5)'), ...[[-11, -12, 2.3], [-7, -13, 1.8], [-3, -11, 2.1], [1, -13, 2.4], [5, -11.5, 1.9], [9, -12.5, 2.2]].map(([x, z, s]) => pine(x, z, s, ['#1f4f6b', '#265f78', '#2f6f84'])),
    trunk(-3.4, -.9, .48, cols, '#7d5540'), tube(mat('#7d5540', .9), [[-3.1, 2.05, -.7], [-2.5, 2.2, -.25], [-1.7, 2.18, .05]], .11), trunk(5.6, -3.8, .45, cols, '#7d5540'));
  // khúc gỗ rỗng
  const log = grp(cyl(wood, [0, .52, 0], [.58, 2.3, .58], [0, 0, PI / 2]), ...[-1.16, 1.16].flatMap(x => [mesh(new THREE.CircleGeometry(.5, 30), mat('#e6bd8a', .9), [x, .52, 0], 1, [0, Math.sign(x) * PI / 2, 0]), arc(mat('#b98a5e', .9), .3, .02, TAU, [0, 0, 0])]),
    ...seq(5).map(i => ball(mat('#7fbf63', .95), [-.9 + i * .45, 1.06, .1 - .1 * (i % 2)], [.2, .07, .16])), blob(0, 0, 1.6, .7));
  log.children.filter(o => o.geometry.type === 'TorusGeometry').forEach((o, i) => { o.position.set(i ? 1.17 : -1.17, .52, 0); o.rotation.y = PI / 2; });
  g.add(at(log, 2.4, 0, -.25), bush(-6, -1.4, cols, '#ffd23f'), shroom(4.6, .25, .85, '#c58bf2'), shroom(5.3, -.4, .6, '#ff8fb3'), shroom(-5.0, .5, .65, '#6fc7f2'), rock(.3, -3, .8, '#8f8aac'), tuft(320, '#3f8a5c', -8, 8, -3.5, 2.6));
  g.add(soft(ball(new THREE.MeshBasicMaterial({ color: '#fff2b0' }), [6.2, 7.2, -15], 1.0)), ...seq(40).map(i => soft(star(new THREE.MeshBasicMaterial({ color: '#ffffff' }), [-13 + 26 * rnd(i + 2), 4.2 + 5 * rnd(i + 60), -15.5], .09 + .08 * rnd(i)))));
  const fly = seq(26).map(i => { const o = soft(ball(new THREE.MeshBasicMaterial({ color: '#fff27a' }), [0, 0, 0], .035 + .02 * rnd(i))); g.add(o); return o; });
  return world(g, ['#35468f', '#8d7fc4'], {}, (b, L, cr) => {
    fly.forEach((o, i) => { o.position.set(-6 + 12 * rnd(i) + .4 * sin(b * .5 + i), .5 + 2.8 * rnd(i + 33) + .25 * sin(b * .8 + i * 2), -1.8 + 3 * rnd(i + 71)); o.scale.setScalar((.035 + .02 * rnd(i)) * (.55 + .65 * bn(b / 2 + rnd(i + 5)))); });
    at(cr.cu, -1.8, 2.27, .06, 1.0); cr.cu.rotation.set(0, .15, .16 * sin(b * PI / 2));
  });
};

// ---------- động tác ----------
const REST_L = [-.62, .62, .16, PI - .2, 0, -.25];
ACT.che_mat = b => ({ R: [.24, 1.76, .99, 0, PI, .12, 0], y: .015 * bn(b), nod: .1, roll: .04 * sin(b * PI / 2), face: 'ngu' });
ACT.suyt = b => ({ R: [.07, 1.3, 1.0, 0, -.3, .1, .9], point: 1, L: REST_L, y: .015 * bn(b), roll: .06 * sin(b * PI / 2), face: 'vui' });
ACT.tim = b => ({ R: [.5, 2.0, .82, PI / 2 - .3, 0, .5, 0], L: REST_L, y: .03 * bn(b), no: .42 * sin(b * PI / 2), face: 'ngac_nhien' });
ACT.ron = b => { const s = sin(b * PI); return { R: [.8, 1.0 + .08 * s, .45, .4, 0, -.5], L: [-.8, 1.0 - .08 * s, .45, .4, 0, .5], y: .05 * bn(b), legs: .9 * s, roll: .07 * s, face: 'cuoi' }; };
