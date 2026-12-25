// Riêng cho bài đoàn tàu dã ngoại: tàu đồ chơi, ba ga (trại, sông, vườn), dốc cao, hầm, đỉnh đồi; vịt trắng, lợn hồng.
// L.chay = tốc độ cảnh trôi (đơn vị mỗi phách, 0 = tàu đỗ); L.san = x của sân ga có bạn đang đợi.
// L.gio / L.binh = giỏ dâu / bình nước chanh đã lên toa; L.vit = vịt đậu trên toa; L.vit_doi / L.heo = vịt, lợn đứng ở ga (x).
import { PROP, ACT, SET, THREE, mat, mesh, ball, cyl, pill, rbox, tube, arc, star, grp, tex, rnd, lerp, blob } from '/world.js';
const { sin, cos, abs, max, min, atan, PI } = Math, TAU = PI * 2, bn = b => abs(sin(b * PI)), seq = n => [...Array(n).keys()];
const at = (o, x, y, z, s = 1) => { o.position.set(x, y, z); o.scale.setScalar(s); return o; };
const soft = o => { o.traverse(q => { q.castShadow = q.receiveShadow = false; }); return o; };
const INK = mat('#2a2140', .18), WHITE = mat('#ffffff', .3), DARK = mat('#4a3f63', .5), GOLD = mat('#ffd23f', .3);
export const O = { ong: 2.8, nghe: .6, lulu: -1.6, bo: -3.9 };   // chỗ ngồi trên tàu

// ---------- đạo cụ ----------
const eye = (x, y, z, r) => grp(ball(INK, [x, y, z], [r, r * 1.2, r * .6]), ball(WHITE, [x + r * .3, y + r * .45, z + r * .55], r * .33));
PROP.vit_trang = () => { const w = mat('#fdfcf6', .6), o = mat('#ff9a2e', .45); return grp(ball(w, [0, .3, 0], [.3, .24, .26]), ball(w, [-.28, .4, 0], [.14, .08, .12], [0, 0, .7]), ball(w, [.1, .62, .04], .19),
  ...[-1, 1].map(q => ball(mat('#eef0f7', .7), [-.04, .32, q * .23], [.19, .12, .07], [0, 0, .25])), ball(o, [.14, .57, .22], [.11, .045, .1]), eye(.04, .68, .2, .033), eye(.2, .68, .18, .033), ...[-1, 1].map(q => ball(o, [q * .11, .04, .1], [.09, .035, .13]))); };
PROP.heo = () => { const p = mat('#ffaec2', .6), d = mat('#ff86a6', .55); return grp(ball(p, [0, .45, 0], [.42, .4, .36]), ball(p, [0, .95, .1], .34), cyl(d, [0, .88, .44], [.14, .1, .14], [PI / 2, 0, 0]),
  ...[-1, 1].map(q => grp(ball(INK, [q * .05, .88, .5], [.022, .032, .012]), mesh(new THREE.ConeGeometry(.11, .22, 12), d, [q * .22, 1.27, .08], 1, [0, 0, -q * .45]), eye(q * .13, 1.04, .41, .042), ball(d, [q * .24, .07, .14], [.11, .1, .12]), ball(p, [q * .4, .5, .18], [.1, .2, .11], [0, 0, q * .5]))),
  arc(INK, .07, .012, PI * .7, [0, .79, .43], PI * 1.15)); };
PROP.gio_dau = () => { const n = mat('#c98a4b', .85), r = mat('#f4424f', .3); return grp(cyl(n, [0, .14, 0], [.27, .26, .27]), arc(n, .25, .028, PI, [0, .26, 0]), ...seq(9).map(i => ball(r, [-.17 + .085 * (i % 5) + .04 * (i > 4), .31 + .07 * (i > 4), .08 - .09 * (i > 4)], [.07, .08, .07])), ...seq(4).map(i => ball(mat('#4fae45', .7), [-.13 + .09 * i, .41, .02], [.05, .015, .03]))); };
PROP.binh_chanh = () => { const y = mat('#ffe14d', .12, { transparent: true, opacity: .88 }), w = mat('#e8f8ff', .1, { transparent: true, opacity: .55 }); return grp(cyl(y, [0, .27, 0], [.21, .48, .21]), cyl(w, [0, .58, 0], [.22, .14, .22]), arc(w, .15, .032, PI, [.22, .33, 0], -PI / 2), cyl(mat('#ffd23f', .4), [0, .4, .215], [.09, .02, .09], [PI / 2, 0, 0]), cyl(WHITE, [0, .4, .228], [.05, .012, .05], [PI / 2, 0, 0]), pill(mat('#ff6f7d', .4), [-.06, .7, 0], .025, .26, [0, 0, .3])); };

// ---------- tàu ----------
function wheel(x, z, r = .3) { const g = grp(cyl(DARK, [0, 0, 0], [r, .14, r], [PI / 2, 0, 0]), cyl(mat('#ff6f7d', .4), [0, 0, .08], [r * .55, .03, r * .55], [PI / 2, 0, 0]), ...[0, 1, 2].map(i => rbox(WHITE, [0, 0, .1], [r * 1.05, .05, .02], .008, [0, 0, i * PI / 3])), ball(GOLD, [0, 0, .12], .06)); g.position.set(x, r, z); return g; }
function makeTrain() {
  const train = new THREE.Group(), wheels = [];
  const add = (x, r, z = .78) => { const w = wheel(x, z, r); wheels.push(w); train.add(w); };
  const car = (x, c, trim) => { const m = mat(c, .45);
    train.add(rbox(mat('#6b4f8a', .6), [x, .52, 0], [2.06, .16, 1.55], .05), rbox(m, [x, .86, .72], [2.02, .6, .14], .07), rbox(m, [x, .86, -.72], [2.02, .6, .14], .07), ...[-.95, .95].map(dx => rbox(m, [x + dx, .86, 0], [.14, .6, 1.4], .06)),
      rbox(mat(trim, .4), [x, 1.17, .73], [2.1, .09, .2], .04), star(mat(trim, .35), [x, .84, .81], .17), rbox(DARK, [x - 1.12, .5, .2], [.26, .09, .09], .03));
    add(x - .6, .3); add(x + .6, .3); };
  car(O.bo, '#5ec96a', '#ffffff'); car(O.lulu, '#c58bf2', '#ffe27a'); car(O.nghe, '#ffc531', '#ff6f7d');
  const E = O.ong, red = mat('#f2544f', .38);
  train.add(rbox(mat('#6b4f8a', .6), [E + .45, .52, 0], [3.0, .18, 1.55], .06), rbox(red, [E - .02, .86, .72], [1.95, .6, .16], .07), rbox(red, [E - .02, .86, -.72], [1.95, .6, .16], .07), rbox(red, [E - .95, .86, 0], [.14, .6, 1.4], .06),
    cyl(red, [E + 1.45, 1.02, 0], [.52, .95, .52], [0, 0, PI / 2]), ...[1.08, 1.62].map(dx => cyl(GOLD, [E + dx, 1.02, 0], [.545, .08, .545], [0, 0, PI / 2])), cyl(mat('#5cc4ff', .35), [E + 1.94, 1.02, 0], [.45, .07, .45], [0, 0, PI / 2]),
    ball(mat('#fff6c2', .2, { emissive: '#ffd84a', emissiveIntensity: .8 }), [E + 2.02, 1.1, 0], .16), cyl(DARK, [E + 1.6, 1.72, 0], [.14, .5, .14]), cyl(GOLD, [E + 1.6, 2.0, 0], [.22, .12, .22]), ball(GOLD, [E + 1.15, 1.55, 0], [.17, .14, .17]),
    mesh(new THREE.ConeGeometry(.5, .5, 4), DARK, [E + 1.95, .32, .1], 1, [0, PI / 4, -PI / 2]), rbox(GOLD, [E - .02, 1.17, .73], [2.05, .09, .2], .04));
  add(E - .55, .36); add(E + .55, .3); add(E + 1.45, .3);
  const vit = PROP.vit_trang(), gio = PROP.gio_dau(), binh = PROP.binh_chanh(); at(vit, O.nghe - .72, 1.18, .72, .95); at(gio, O.lulu + .66, 1.18, .74, .85); at(binh, O.bo + .72, 1.18, .74, .85); train.add(vit, gio, binh);
  const smoke = seq(7).map(() => { const o = soft(ball(mat('#ffffff', .95, { emissive: '#eaf3ff', emissiveIntensity: .45 }), [0, 0, -.5], .2)); train.add(o); return o; });
  return { train, tick(b, L) {
    const v = L.chay || 0; wheels.forEach(w => { w.rotation.z = -v * b / .3; });
    vit.visible = !!L.vit; gio.visible = !!L.gio; binh.visible = !!L.binh; vit.rotation.z = .12 * sin(b * PI);
    smoke.forEach((o, i) => { const k = (b * (v ? .42 : .2) + i / 7) % 1; o.position.set(E + 1.6 - k * k * (v ? 2.2 : .5), 2.25 + k * 2.3, -.6); o.scale.setScalar(.1 + .26 * k * (1 - max(0, k - .7) / .3) + .001); });
    train.position.y = v ? .025 * bn(b * 2) : 0;
  } };
}
const rails = () => { const g = new THREE.Group(), iron = mat('#8d8aa3', .35), wood = mat('#a9764c', .9);
  g.add(...[-.78, .78].map(z => rbox(iron, [2, .035, z], [44, .07, .1], .02))); const ties = seq(50).map(i => { const o = soft(rbox(wood, [0, .01, 0], [.22, .04, 2.05], .01)); g.add(o); return o; });
  return { g, tick(off) { ties.forEach((o, i) => { o.position.x = wrap(i * .8 - off, 40); }); } }; };
const wrap = (x, W = 32) => ((x % W) + W * 1.5) % W - W / 2;

// ---------- cảnh vật ----------
const leaves = (cols, x, y, z, r, n, seed) => grp(...seq(n).map(i => { const a = i * 2.4 + seed, h = rnd(i + seed) * 2 - 1, q = Math.sqrt(1 - h * h); return ball(mat(cols[i % cols.length], .85), [x + cos(a) * q * r * .75, y + h * r * .55, z + sin(a) * q * r * .6], r * (.42 + .22 * rnd(i + 3 + seed))); }), ball(mat(cols[0], .85), [x, y, z], r * .72));
const tree = (cols, s = 1, fruit, seed = 1) => { const g = grp(cyl(mat('#9a6644', .9), [0, .8, 0], [.19, 1.6, .19]), leaves(cols, 0, 2.15, 0, 1.15, 14, seed), blob(0, 0, 1, .6));
  if (fruit) g.add(...seq(10).map(i => ball(mat(fruit, .3), [cos(i * 2.1) * .85, 1.75 + .85 * rnd(i + 2), .55 + .35 * rnd(i + 7)], .11))); g.scale.setScalar(s); return g; };
const bush = (cols, s, seed) => at(grp(leaves(cols, 0, .4, 0, .65, 8, seed), leaves(cols, .5, .24, .15, .38, 5, seed + 3)), 0, 0, 0, s);
const cloud = s => { const m = mat('#ffffff', .9, { emissive: '#dff1ff', emissiveIntensity: .35 }); return soft(at(grp(ball(m, [0, 0, 0], [1, .62, .6]), ball(m, [-.85, -.12, 0], [.62, .42, .45]), ball(m, [.9, -.1, 0], [.7, .46, .5])), 0, 0, 0, s)); };
const bloom = (x, z, c) => grp(cyl(mat('#4fa24a', .9), [x, .12, z], [.015, .24, .015]), ...seq(5).map(i => ball(mat(c, .5), [x + .07 * cos(i * TAU / 5), .26 + .07 * sin(i * TAU / 5), z], [.055, .055, .03])), ball(GOLD, [x, .26, z + .03], .035));
const tuft = (n, c, x0, x1, z0, z1) => { const geo = new THREE.ConeGeometry(.045, .24, 5), m = mat(c, .95); return grp(...seq(n).map(i => soft(mesh(geo, m, [lerp(x0, x1, rnd(i)), .09, lerp(z0, z1, rnd(i + 500))], 1 + rnd(i + 9) * .6, [0, 0, (rnd(i + 4) - .5) * .7])))); };
const ground = (a, b) => { const g = soft(mesh(new THREE.PlaneGeometry(60, 34), mat('#ffffff', .95, { map: tex(512, 512, (c, w, h) => { c.fillStyle = a; c.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { c.fillStyle = b; c.beginPath(); c.ellipse(rnd(i) * w, rnd(i + 900) * h, 4 + 9 * rnd(i + 3), 3 + 5 * rnd(i + 5), 0, 0, TAU); c.fill(); } }) }), [0, -.01, -6], 1, [-PI / 2, 0, 0])); const f = g.clone(); f.position.z += 34; return grp(g, f); };
const hills = cols => grp(...[[-13, -17, 9, 4.6], [-2, -19, 11, 5.6], [11, -17, 9, 4.2], [20, -18, 8, 5]].map(([x, z, r, h], i) => soft(ball(mat(cols[i % cols.length], .95), [x, -.4, z], [r, h, 3]))));
const deck = () => { const w = mat('#d9a066', .85); return grp(rbox(w, [0, .8, 0], [2.5, .2, 1.3], .06), ...[-1.05, 0, 1.05].map(x => cyl(mat('#a8754a', .9), [x, .36, .45], [.09, .72, .09])), rbox(mat('#ffe27a', .6), [0, .9, .66], [2.5, .06, .08], .02)); };

// ---------- khung chung: cảnh có tàu ----------
function world(sky, build, extra = {}) {
  const g = new THREE.Group(), T = makeTrain(), R = rails(), roll = [], plat = deck(), pig = PROP.heo(), duck = PROP.vit_trang();
  g.add(T.train, R.g, plat, pig, duck);
  const scroll = (o, base, z, par = 1, W = 32) => { o.position.set(base, o.position.y, z); roll.push({ o, base, par, W }); g.add(o); return o; };
  const tick2 = build(g, scroll);
  return { g, sky, y: .5, tick(b, L) {
    const off = (L.chay || 0) * b; R.tick(off); roll.forEach(({ o, base, par, W }) => { o.position.x = wrap(base - off * par, W); });
    T.tick(b, L);
    plat.visible = L.san != null; if (plat.visible) plat.position.set(L.san, 0, -1.75);
    pig.visible = L.heo != null; if (pig.visible) { at(pig, L.heo, .9 + .12 * bn(b / 2), -1.6, .95); pig.rotation.y = -.2; }
    duck.visible = L.vit_doi != null; if (duck.visible) { at(duck, L.vit_doi, .9 + .1 * bn(b), -1.45, 1.6); duck.rotation.set(0, -1.1, .1 * sin(b * PI * 2)); }
    tick2?.(b, L);
  }, ...extra };
}
const meadow = (g, scroll, a = '#8edb68', b = 'rgba(105,190,80,.45)') => {
  g.add(ground(a, b), hills(['#9fd9b4', '#8fd0a8', '#a9dfa0']));
  [-15, -10.5, -6.5, -2.5, 2, 6, 10.5, 14].forEach((x, i) => scroll(tree(i % 2 ? ['#4fb75a', '#66c862', '#86d66a'] : ['#3b9a5c', '#4bae68', '#5fc276'], .9 + .35 * rnd(i), null, i * 5), x, -6.5 - 2 * (i % 3), .7));
  seq(10).forEach(i => scroll(bush(['#56bd63', '#78cf6c', '#9bdc78'], .7 + .4 * rnd(i + 2), i * 7), -16 + i * 3.3, -3.1 - .8 * rnd(i), 1));
  seq(34).forEach(i => scroll(grp(bloom(0, 0, ['#ff8fb3', '#ffffff', '#c79bff', '#ffb056'][i % 4])), -16 + i * .94, 1.6 + 2.2 * rnd(i + 40), 1));
  seq(8).forEach(i => scroll(grp(tuft(34, '#6fbf4f', -2, 2, -1.3, 1.3)), -16 + i * 4, 2.4, 1));
  seq(4).forEach(i => { const c = cloud(.8 + .5 * rnd(i)); c.position.y = 5.6 + 1.2 * rnd(i + 3); scroll(c, -12 + i * 8, -14, .12); });
};

SET.ray = () => world(['#86d3ff', '#e8fbff'], (g, scroll) => { meadow(g, scroll); g.add(soft(ball(new THREE.MeshBasicMaterial({ color: '#ffe066' }), [6, 6.8, -15], 1.0))); });

SET.ga_trai = () => world(['#9fdcff', '#fff6dc'], (g, scroll) => {
  meadow(g, scroll, '#a6dc68', 'rgba(150,190,70,.45)');
  const red = mat('#e4574f', .75), roof = mat('#7a4a5e', .7);
  g.add(at(grp(rbox(red, [0, 1.3, 0], [3.4, 2.6, 2], .08), mesh(new THREE.ConeGeometry(2.6, 1.6, 4), roof, [0, 3.35, 0], 1, [0, PI / 4, 0]), rbox(WHITE, [0, .85, 1.03], [1.3, 1.7, .06], .03), rbox(red, [0, .83, 1.07], [1.1, 1.55, .05], .02), ...[-1, 1].map(q => rbox(WHITE, [0, .83, 1.1], [.09, 1.85, .03], .01, [0, 0, q * .62]))), 5.2, 0, -6),
    ...seq(14).flatMap(i => [rbox(mat('#f6d7a0', .9), [-7.4 + i * .55, .5, -3.4], [.14, 1.0, .1], .05)]), ...[.4, .75].map(y => rbox(mat('#efca8c', .9), [-3.8, y, -3.45], [7.6, .09, .07], .03)),
    ...[[-6.6, -2.4], [6.9, -3.2]].map(([x, z]) => at(grp(cyl(mat('#f2c65a', .95), [0, .45, 0], [.6, .9, .6], [PI / 2, 0, 0]), arc(mat('#d7a63c', .9), .36, .03, TAU, [0, .45, .47])), x, 0, z)));
});

SET.ga_song = () => world(['#a5e1ff', '#effcff'], (g, scroll) => {
  meadow(g, scroll, '#8fd97e', 'rgba(90,180,110,.45)');
  const water = mat('#55c3ea', .08, { emissive: '#2a9fc8', emissiveIntensity: .2 }), stone = mat('#d8cdbd', .9);
  g.add(rbox(water, [0, .03, -5], [46, .06, 3.6], .02), ...[-1, 1].map(q => rbox(mat('#e6cf98', .95), [0, .04, -5 + q * 1.95], [46, .08, .3], .03)));
  const bridge = grp(arc(stone, 1.9, .22, PI, [0, -.2, 0]), rbox(mat('#c98a55', .85), [0, 1.85, 0], [2.6, .14, 1], .05), ...[-1.2, -.6, 0, .6, 1.2].map(x => cyl(mat('#a8754a', .9), [x, 2.2, .4], [.05, .7, .05])), rbox(mat('#a8754a', .9), [0, 2.55, .4], [2.6, .09, .09], .03)); g.add(at(bridge, -6.4, 0, -5));
  g.add(...seq(22).map(i => { const x = (i < 11 ? 3.4 : -3.2) + 3.4 * rnd(i) * (i < 11 ? 1 : -1), h = .7 + .7 * rnd(i + 3); return grp(cyl(mat('#5a9e44', .9), [x, h / 2, -3.25], [.025, h, .025]), pill(mat('#9a6238', .9), [x, h, -3.25], .06, .2)); }));
  const rings = seq(5).map(i => { const o = soft(mesh(new THREE.TorusGeometry(1, .014, 8, 40), mat('#e3fbff', .2), [-4 + 2.6 * i, .09, -4.4 - .7 * rnd(i)], 1, [-PI / 2, 0, 0])); g.add(o); return o; });
  return b => rings.forEach((o, i) => { const v = (b / 4 + i / 5) % 1; o.scale.set(.15 + 1.1 * v, (.15 + 1.1 * v) * .55, 1); o.visible = v < .85; });
});

SET.ga_vuon = () => world(['#ffd9a8', '#fff8e3'], (g, scroll) => {
  meadow(g, scroll, '#b4da62', 'rgba(170,185,60,.4)');
  g.add(...[[-7.2, -3.6, 1.35, '#ffb02e'], [-3.4, -4.8, 1.2, '#ff5a63'], [3.6, -4.6, 1.3, '#ffb02e'], [7.0, -3.4, 1.4, '#ff5a63']].map(([x, z, s, f], i) => { const t = tree(['#4aa84f', '#63bd58', '#7fce62'], s, f, i * 9); t.position.set(x, 0, z); return t; }),
    ...[[5.6, -2.0], [-6.2, -1.9]].map(([x, z]) => at(grp(rbox(mat('#c98a4b', .85), [0, .3, 0], [1.1, .55, .8], .06), ...seq(7).map(i => ball(mat('#ffe14d', .35), [-.36 + .12 * i, .66 + .08 * (i % 2), .1], [.17, .13, .13]))), x, 0, z)));
});

// dốc: cả đường ray và tàu nghiêng quanh điểm x = -6; nhân vật được nâng theo trong json (ha)
SET.doc = () => {
  const g = new THREE.Group(), tilt = new THREE.Group(), T = makeTrain(), R = rails(), X0 = -6, K = .1;
  const inner = grp(T.train, R.g); inner.position.x = -X0; tilt.add(inner);
  const soil = mat('#7cc95c', .95); const slab = soft(rbox(soil, [13, -3.04, -.2], [34, 6, 3.6], .05)); tilt.add(slab, at(grp(tuft(260, '#6fbf4f', 0, 24, 1.0, 1.55)), 0, 0, 0));
  tilt.add(...seq(26).map(i => bloom(1 + i * .9 + .4 * rnd(i), 1.2 + .4 * rnd(i + 4), ['#ffffff', '#ffd23f', '#ff8fb3'][i % 3]))); tilt.position.x = X0; tilt.rotation.z = atan(K); g.add(tilt);
  g.add(ground('#7ccd5e', 'rgba(70,150,60,.45)'), hills(['#8fcf9a', '#7fc394', '#9bd68e']), soft(ball(mat('#8ad06a', .95), [12, -1, -11], [10, 7.5, 3.4])), soft(ball(mat('#77c060', .95), [-12, -1, -12], [8, 3.6, 3])),
    ...[[-9, -6, 1.2], [-4.5, -7.5, 1], [2, -8, 1.1]].map(([x, z, s], i) => { const t = tree(['#3b9a5c', '#4bae68', '#5fc276'], s, null, i * 4); t.position.set(x, 0, z); return t; }));
  const cl = [cloud(1.1), cloud(.8), cloud(1)]; cl.forEach((c, i) => { c.position.set(-9 + i * 8, 6.4 - .5 * (i % 2), -14); g.add(c); });
  const sweat = seq(5).map(() => { const o = soft(ball(mat('#8fd8ff', .1), [0, 0, .9], [.07, .11, .07])); g.add(o); return o; });
  return { g, sky: ['#7fc8ff', '#dff4ff'], y: .5, tick(b, L) { R.tick(0); T.tick(b, L); sweat.forEach((o, i) => { o.visible = !!L.met; const v = (b / 2 + i / 5) % 1; o.position.set(O.ong + 1.6 - 1.2 * v, 3.0 + .9 * sin(v * PI) - .6 * v + (O.ong + 6) * K, .2); }); } };
};

SET.ham = () => {
  const g0 = world(['#141a44', '#2b3170'], (g, scroll) => {
    const brick = tex(512, 512, (c, w, h) => { c.fillStyle = '#39356b'; c.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) for (let k = -1; k < 8; k++) { c.fillStyle = ['#48427f', '#514a8c', '#423c75'][(r + k + 9) % 3]; c.fillRect(k * 72 + (r % 2) * 36 + 3, r * 32 + 3, 66, 26); } }, [7, 2]);
    g.add(ground('#4a4468', 'rgba(30,26,60,.5)'), soft(mesh(new THREE.PlaneGeometry(60, 15), mat('#ffffff', .95, { map: brick }), [0, 6, -3.6])));
    seq(6).forEach(i => scroll(soft(grp(arc(mat('#8b82c4', .8), 3.3, .3, PI, [0, 2.2, 0]), ...[-3.3, 3.3].map(x => rbox(mat('#8b82c4', .8), [x, 1.1, 0], [.6, 2.3, .4], .1)))), -18 + i * 6.4, -3.2, 1, 38.4));
    seq(6).forEach(i => scroll(soft(grp(ball(mat('#ffe27a', .2, { emissive: '#ffc21f', emissiveIntensity: 1.2 }), [0, 4.4, 0], .25), cyl(DARK, [0, 4.75, 0], [.2, .12, .2]))), -15 + i * 6.4, -3.0, 1, 38.4));
  });
  const rings = seq(6).map(i => { const o = soft(mesh(new THREE.TorusGeometry(1, .035, 8, 48), new THREE.MeshBasicMaterial({ color: ['#ffd23f', '#ff8fb3', '#8ad4ff'][i % 3] }), [0, 0, -1.2])); g0.g.add(o); return o; });
  const tick = g0.tick;
  g0.tick = (b, L) => { tick(b, L); rings.forEach((o, i) => { o.visible = !!L.vong; const v = (b / 4 + i / 6) % 1; o.position.set(O.ong + 1.6 - 3 * v, 2.6 + v, -1.2); o.scale.setScalar(.2 + 2.6 * v); o.visible &&= v < .8; }); };
  return g0;
};

SET.dinh = () => {
  const g = new THREE.Group(), T = makeTrain(); T.train.position.set(0, 0, 0);
  const back = grp(T.train, rails().g); at(back, -.3, -.05, -5.6, .78); g.add(back);
  const check = tex(256, 256, c => { for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) { c.fillStyle = (i + k) % 2 ? '#ff7d89' : '#fff3ee'; c.fillRect(i * 32, k * 32, 32, 32); } });
  g.add(ground('#9bd964', 'rgba(130,190,70,.45)'), hills(['#c9a6d8', '#b59ad6', '#d9aecb']), soft(mesh(new THREE.PlaneGeometry(7.6, 3.4), mat('#ffffff', .95, { map: check }), [0, .015, .3], 1, [-PI / 2, 0, 0])),
    soft(ball(new THREE.MeshBasicMaterial({ color: '#fff0a8' }), [-5.5, 4.6, -15], 1.5)), ...[[-7.6, -3.2, 1.35, '#ff5a63'], [7.8, -3.6, 1.45, '#ffb02e']].map(([x, z, s, f]) => { const t = tree(['#56b85a', '#72c862', '#8fd56c'], s, f, 4); t.position.set(x, 0, z); return t; }),
    tuft(380, '#7fc454', -9, 9, -3.6, -1.6), ...seq(30).map(i => bloom((i % 2 ? 1 : -1) * (4 + 4 * rnd(i)), -2.4 + 4 * rnd(i + 40), ['#ff8fb3', '#ffffff', '#ffd23f', '#c79bff'][i % 4])));
  const food = [[PROP.gio_dau(), -1.55, 1.25, 1.25], [PROP.binh_chanh(), 1.55, 1.2, 1.15], [PROP.vit_trang(), 3.5, .8, 1.3]].map(([o, x, z, s]) => { at(o, x, .03, z, s); g.add(o); return o; });
  g.add(...[-.55, .2, .95].map((x, i) => grp(cyl(mat('#ffffff', .2, { transparent: true, opacity: .7 }), [x, .18, 1.5 + .12 * (i % 2)], [.12, .32, .12]), cyl(mat('#ffe14d', .2), [x, .15, 1.5 + .12 * (i % 2)], [.105, .24, .105]))));
  const cl = [cloud(1.2), cloud(.9)]; cl.forEach((c, i) => { c.position.set(-2 + i * 8, 6.2, -14); g.add(c); });
  return { g, sky: ['#ffb48f', '#fff0c9'], y: 0, tick(b, L) { T.tick(b, { vit: false }); food[2].position.y = .03 + .2 * bn(b); food[2].rotation.y = -1.2; } };
};

// ---------- động tác ----------
ACT.nghe_ngong = b => ({ R: [.78, 1.92, .42, 0, 0, .35, 0], y: .015 * bn(b), roll: .12 + .03 * sin(b * PI / 2), face: 'vui' });
ACT.chugga = b => { const s = sin(b * PI); return { R: [.55, 1.15 + .14 * s, .55 + .3 * s, .2, 0, -.2, .9], L: [-.55, 1.15 - .14 * s, .55 - .3 * s, .2, 0, .2, .9], y: .06 * bn(b), roll: .05 * s, face: 'cuoi' }; };
ACT.coi = b => { const k = abs(sin(b * PI / 2)); return { R: [.55, 2.0 + .28 * k, .5, 0, 0, -.2, 1], y: .02 * bn(b), roll: .04 * sin(b * PI / 2), face: 'cuoi' }; };
ACT.day = b => { const s = sin(b * PI); return { R: [.3, 1.22, .86, 0, 0, 0, 0], L: [-.3, 1.22, .86, 0, 0, 0, 0], legs: .8 * s, y: .05 * bn(b), nod: .14 + .04 * s, face: 'cuoi' }; };
