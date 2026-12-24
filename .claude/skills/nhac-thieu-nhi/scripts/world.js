// Thế giới 3D: vật liệu, nhân vật, đạo cụ, bối cảnh. Đơn vị: Bé Nghé cao khoảng 2,7. Nhân vật nhìn về +z (phía máy quay).
import * as THREE from 'three';
export { THREE };
const { sin, cos, abs, max, min, PI, floor } = Math, TAU = PI * 2;
export const rnd = n => { const x = sin(n * 127.1 + 11.7) * 43758.5453; return x - floor(x); };
export const ease = u => { u = max(0, min(1, u)); return u * u * (3 - 2 * u); };
export const lerp = (a, b, u) => a + (b - a) * u;

// ---------- khối cơ bản ----------
const mats = new Map();
export const mat = (color, rough = .62, extra = {}) => {
  const k = color + rough + JSON.stringify(extra);
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra }));
  return mats.get(k);
};
const BALL = new THREE.SphereGeometry(1, 36, 26), CYL = new THREE.CylinderGeometry(1, 1, 1, 24);
export const mesh = (geo, m, p = [0, 0, 0], s = 1, r = [0, 0, 0]) => {
  const o = new THREE.Mesh(geo, typeof m === 'string' ? mat(m) : m);
  o.position.set(...p); Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); o.rotation.set(...r);
  o.castShadow = o.receiveShadow = true; return o;
};
export const ball = (m, p, s, r) => mesh(BALL, m, p, s, r);                       // cầu / elip
export const cyl = (m, p, s, r) => mesh(CYL, m, p, s, r);                         // trụ: s = [bán kính, cao, bán kính]
export const pill = (m, p, rad, len, r) => mesh(new THREE.CapsuleGeometry(rad, len, 8, 18), m, p, 1, r);
export const rbox = (m, p, [w, h, d], rad = .08, r) => {                          // hộp bo góc
  const q = min(rad, w / 2.01, h / 2.01), s = new THREE.Shape(), x = -w / 2 + q, y = -h / 2 + q, W = w - 2 * q, H = h - 2 * q;
  s.absarc(x + W, y + H, q * .5, 0, PI / 2); s.absarc(x, y + H, q * .5, PI / 2, PI); s.absarc(x, y, q * .5, PI, PI * 1.5); s.absarc(x + W, y, q * .5, PI * 1.5, TAU);
  const b = min(q * .5, d / 2.01), g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: q * .5, bevelThickness: b, bevelSegments: 5, curveSegments: 8 });
  g.translate(0, 0, -d / 2 + b); return mesh(g, m, p, 1, r);
};
export const tube = (m, pts, rad, p, r) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), 40, rad, 14), m, p, 1, r);
export const arc = (m, R, t, len, p, rz = 0) => mesh(new THREE.TorusGeometry(R, t, 10, 24, len), m, p, 1, [0, 0, rz]);
export const grp = (...c) => { const g = new THREE.Group(); c.flat().forEach(o => o && g.add(o)); return g; };
export const tex = (w, h, draw, rep) => { const c = new OffscreenCanvas(w, h); draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
const starShape = (R, d) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const q = i % 2 ? R * .52 : R, a = PI / 2 + i * PI / 5; s[i ? 'lineTo' : 'moveTo'](cos(a) * q, sin(a) * q); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d, bevelSize: R * .12, bevelThickness: R * .12, bevelSegments: 4 }); };
export const star = (m, p, R, r) => mesh(starShape(R, R * .15), m, p, 1, r);
// bong bóng xà phòng: viền sáng, trong ruột
const bubbleMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
  fragmentShader: `varying vec3 n,v;void main(){float f=1.-max(dot(normalize(n),normalize(v)),0.);vec3 c=mix(vec3(.75,.95,1.),.6+.4*cos(6.28*(f*1.3+vec3(0.,.33,.67))),.55);
    float h=smoothstep(.93,.97,dot(normalize(n),normalize(vec3(-.45,.6,.66))));gl_FragColor=vec4(mix(c,vec3(1.),h),clamp(.1+pow(f,2.2)*.85+h,0.,1.));}` });
export const bubble = (p, r) => { const o = mesh(BALL, bubbleMat, p, r); o.castShadow = o.receiveShadow = false; return o; };

// ---------- nhân vật ----------
export const CAST = {
  nghe: { skin: '#7d9bff', dark: '#5d7cf0', light: '#e6ecff', cloth: '#ffc93c', horn: .55, s: 1, kid: 1 },
  me: { skin: '#ff9dbd', dark: '#f27ea5', light: '#ffeaf1', cloth: '#fff1a8', horn: .7, s: 1.24, lash: 1, acc: 'no' },
  bo: { skin: '#48c4b0', dark: '#2fa895', light: '#ddf8f2', cloth: '#ff8a5c', horn: 1.05, s: 1.34, acc: 'khan' },
  ba: { skin: '#c4a0f5', dark: '#a983e2', light: '#f3e9ff', cloth: '#7fd8c4', horn: .75, s: 1.18, lash: 1, acc: 'non' },
  ong: { skin: '#f7b267', dark: '#e2964a', light: '#fff0da', cloth: '#6fb1f2', horn: 1, s: 1.24, acc: 'kinh' },
};
const INK = mat('#2a2140', .18), HOOF = mat('#7a5a48', .5), MUD = mat('#8a5a34', .35), FOAM = mat('#ffffff', .35, { emissive: '#dfeaf5', emissiveIntensity: .25 });

function makeHand(k) {   // ngón chỉ +y, lòng bàn tay quay về +z, ngón cái về +x
  const g = grp(ball(k.light, [0, 0, 0], [.135, .145, .08])), c = mat(k.light);
  g.fingers = [-.093, -.032, .032, .093].map((x, i) => { const f = grp(pill(c, [0, .075, 0], .038, [.085, .115, .11, .075][i])); f.position.set(x, .095 - abs(x) * .18, 0); f.rotation.z = -x * 1.6; g.add(f); return f; });
  g.thumb = grp(pill(c, [0, .06, 0], .042, .07)); g.thumb.position.set(.1, -.01, .02); g.thumb.rotation.z = -.95; g.add(g.thumb);
  g.dirt = grp([[0, .03, .06, .085], [.07, -.05, .055, .06], [-.075, -.03, .05, .065], [-.03, .16, .025, .034], [.035, .2, .02, .03], [.02, .03, -.06, .07], [-.07, .07, -.045, .045], [.16, .05, .03, .03]].map(([x, y, z, r]) => ball(MUD, [x, y, z], [r, r * .9, r * .5])));
  g.foam = grp([...Array(16).keys()].map(i => { const a = i * 2.4, q = .05 + .13 * rnd(i); return ball(FOAM, [cos(a) * q, .05 + sin(a) * q * 1.2, (i % 2 ? 1 : -1) * (.05 + .03 * rnd(i + 5))], .035 + .045 * rnd(i + 9)); }));
  g.add(g.dirt, g.foam); return g;
}
export function makeChar(who) {
  const k = CAST[who], root = new THREE.Group(), sk = mat(k.skin), dk = mat(k.dark), lt = mat(k.light), cl = mat(k.cloth, .8);
  const c = { who, k, root }; root.scale.setScalar(k.s);
  c.legs = [-1, 1].map(q => { const g = grp(pill(dk, [0, .2, 0], .15, .2), ball(HOOF, [0, .07, .05], [.19, .1, .24])); g.position.x = q * .25; root.add(g); return g; });
  const T = c.torso = new THREE.Group(); root.add(T);
  T.add(ball(sk, [0, .85, 0], [.53, .58, .46]));
  if (k.kid) T.add(mesh(new THREE.SphereGeometry(1, 36, 20, 0, TAU, PI * .5, PI * .5), cl, [0, .87, 0], [.555, .6, .485]), rbox(cl, [0, .98, .4], [.52, .42, .12], .14, [-.18, 0, 0]), star(mat('#ff6f7d'), [0, .98, .47], .1, [-.18, 0, 0]),
    ...[-1, 1].map(q => tube(cl, [[q * .22, 1.12, .4], [q * .33, 1.38, .16], [q * .28, 1.3, -.28]], .05)), ...[-1, 1].map(q => ball(mat('#ffffff', .3), [q * .21, 1.13, .47], [.045, .045, .03])));
  else T.add(mesh(new THREE.CylinderGeometry(.4, .7, .8, 36, 1), cl, [0, .72, 0], [1, 1, .74]), ball(cl, [0, 1.08, 0], [.45, .26, .4]), ...[-.2, 0, .2].map((y, i) => ball(mat('#ffffff', .4), [0, .8 + y, .47 - y * .3], .035)));
  c.tail = grp(tube(dk, [[0, 0, 0], [.1, .05, -.2], [.28, .22, -.3]], .045), ball(HOOF, [.32, .3, -.31], [.07, .11, .07])); c.tail.position.set(.18, .6, -.38); T.add(c.tail);
  // tay hai khúc, khuỷu tính bằng IK
  c.arms = [-1, 1].map(q => { const a = { q, up: cyl(sk, [0, 0, 0], [.115, 1, .115]), lo: cyl(sk, [0, 0, 0], [.105, 1, .105]), el: ball(sk, [0, 0, 0], .115), sh: ball(sk, [q * .42, 1.16, .06], .15), wr: ball(sk, [0, 0, 0], .11), hand: makeHand(k) }; if (q < 0) a.flip = 1; T.add(a.up, a.lo, a.el, a.sh, a.wr, a.hand); return a; });
  // đầu
  const H = c.head = new THREE.Group(); H.position.y = 1.42; T.add(H); const F = grp(); F.position.y = .55; H.add(F);
  F.add(ball(sk, [0, 0, 0], [.86, .75, .7]), ball(lt, [0, -.27, .42], [.47, .33, .36]));
  [-1, 1].forEach(q => F.add(ball(mat(k.dark), [q * .15, -.13, .745], [.04, .05, .03]), ball(mat('#ff8fa8', .9), [q * .56, -.17, .44], [.15, .1, .1], [0, q * .75, 0])));
  c.ears = [-1, 1].map(q => { const g = grp(ball(sk, [q * .24, 0, 0], [.3, .17, .1]), ball(mat('#ffc4d4'), [q * .25, -.01, .055], [.2, .1, .07])); g.position.set(q * .74, .12, -.02); F.add(g); return g; });
  [-1, 1].forEach(q => { for (let i = 0; i < 16; i++) { const u = i / 15, a = u * 1.35, R = .42 * k.horn; F.add(ball(mat('#fff3d2', .4), [q * (.44 + R * sin(a) * .75), .56 + R * (1 - cos(a)) + u * .1 * k.horn, -.02], (.115 - .085 * u) * (.7 + .3 * k.horn))); } });
  if (k.kid) c.tuft = grp(ball(dk, [-.1, .12, 0], [.07, .2, .08], [0, 0, .5]), ball(dk, [0, .17, .02], [.08, .24, .09]), ball(dk, [.11, .12, 0], [.07, .19, .08], [0, 0, -.5])); if (c.tuft) { c.tuft.position.set(0, .66, .12); F.add(c.tuft); }
  c.eyes = [-1, 1].map(q => {
    const g = grp(), o = c['e' + q] = grp(ball(INK, [0, 0, 0], [.145, .185, .075]), ball(mat('#8a5b3c', .25), [0, -.06, .045], [.09, .085, .04]));
    const hi = new THREE.MeshBasicMaterial({ color: '#fff' }); o.add(...[[-.045, .075, .066, .05], [.05, -.05, .078, .024]].map(([x, y, z, r]) => { const h = ball(hi, [x, y, z], [r, r * 1.1, r * .5]); h.castShadow = false; return h; }));
    if (k.lash) o.add(...[.35, .75, 1.15].map(a => pill(INK, [q * cos(a) * .16, sin(a) * .2, 0], .013, .07, [0, 0, -q * (PI / 2 - a)])));
    const joy = arc(INK, .115, .026, PI, [0, -.04, .05]), nap = arc(INK, .115, .026, PI, [0, .04, .05], PI); g.add(o, joy, nap); g.open = o; g.joy = joy; g.nap = nap;
    g.position.set(q * .33, .08, .6); g.rotation.set(-.08, q * .42, 0); F.add(g); return g;
  });
  c.brows = [-1, 1].map(q => { const g = grp(pill(dk, [0, 0, 0], .028, .14, [0, 0, PI / 2])); g.position.set(q * .33, .38, .56); F.add(g); return g; });
  c.tears = [-1, 1].map(q => { const o = ball(mat('#7fd4ff', .1), [0, 0, 0], [.05, .07, .05]); F.add(o); o.q = q; return o; });
  const M = c.mouth = grp(ball(mat('#8c2f4b', .5), [0, 0, 0], [1, 1, .5]), ball(mat('#ff7f96', .5), [0, -.5, .28], [.62, .42, .36])); M.position.set(0, -.36, .73); M.rotation.x = .28; F.add(M);
  c.smile = arc(INK, .12, .02, PI * .8, [0, -.27, .765], PI * 1.1); c.sad = arc(INK, .09, .02, PI * .8, [0, -.4, .775], PI * .1); F.add(c.smile, c.sad);
  c.cheekMud = grp(ball(MUD, [-.44, -.02, .56], [.08, .06, .03], [0, -.6, 0]), ball(MUD, [.5, .28, .46], [.06, .07, .03], [0, .7, 0]), ball(MUD, [-.36, -.1, .62], [.035, .03, .02])); F.add(c.cheekMud);
  if (k.acc === 'no') F.add(grp(ball('#ff5f7e', [.32, .66, .3], [.19, .13, .08], [0, .3, .35]), ball('#ff5f7e', [.64, .54, .22], [.19, .13, .08], [0, .3, -.75]), ball('#ffd23f', [.48, .62, .3], .075)));
  if (k.acc === 'khan') T.add(mesh(new THREE.TorusGeometry(.34, .1, 12, 32), mat('#ffd23f', .8), [0, 1.3, .02], [1, .95, 1], [PI / 2, 0, 0]), rbox(mat('#ffd23f', .8), [.18, 1.05, .43], [.18, .4, .07], .04, [-.1, 0, .12]));
  if (k.acc === 'non') { F.add(mesh(new THREE.ConeGeometry(1.12, .72, 48, 1, true), mat('#f3d58a', .85, { side: THREE.DoubleSide }), [0, .82, -.04]), ...[.3, .58, .86].map(u => mesh(new THREE.TorusGeometry(1.12 * u, .012, 6, 48), mat('#d9b25f'), [0, 1.18 - .72 * u, -.04], 1, [PI / 2, 0, 0]))); }
  if (k.acc === 'kinh') F.add(...[-1, 1].map(q => mesh(new THREE.TorusGeometry(.225, .026, 10, 32), mat('#7a4a2a', .3), [q * .33, .07, .7], 1, [-.08, q * .3, 0])), pill(mat('#7a4a2a', .3), [0, .09, .76], .022, .1, [0, 0, PI / 2]), ...[-1, 1].map(q => ball('#ffffff', [q * .15, -.24, .78], [.17, .075, .07], [0, 0, q * -.28])));
  return c;
}

// ---------- động tác ----------
// b: phách, u: 0..1 trong câu. Trả {R: tay phải màn hình, L: tay trái, ...}; tay = [x,y,z, rx,ry,rz, nắm(0-1)], L để trống thì đối xứng R.
const bn = b => abs(sin(b * PI)), REST = [.62, .62, .16, PI - .2, 0, .25];
const mix = (a, z, u) => a.map((v, i) => lerp(v, z[i] ?? v, u));
export const ACT = {
  dung: b => ({ R: REST, y: .02 * bn(b / 2), face: 'vui' }),
  nhay: b => { const s = sin(b * PI / 1); return { R: [1.02, 1.3 + .3 * s, .42, 0, 0, -.35], L: [-1.02, 1.3 - .3 * s, .42, 0, 0, .35], y: .14 * bn(b), roll: .09 * s, legs: s, face: 'cuoi' }; },
  vay: b => ({ R: [1.04, 1.5, .45, 0, 0, -.25 + .4 * sin(b * PI)], L: [-.62, .62, .16, PI - .2, 0, -.25], y: .04 * bn(b), roll: .04 * sin(b * PI / 2), face: 'vui' }),
  vo_tay: b => { const o = .1 + .26 * bn(b); return { R: [o, 1.12, .66, -.35, -PI / 2, 0], y: .05 * bn(b), roll: .04 * sin(b * PI / 2), face: 'cuoi' }; },
  nhay_cao: b => ({ R: [1.08, 1.62, .42, 0, 0, -.35], y: .5 * bn(b / 2), legs: .3 * sin(b * PI), face: 'cuoi' }),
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
};
// nét mặt: [mắt, độ mở mắt, lông mày cao, lông mày nghiêng, miệng khép]
export const FACE = { vui: ['open', 1, 0, 0, 'smile'], cuoi: ['joy', 1, .05, 0, 'open'], hien: ['open', .95, .03, .15, 'smile'], ngac_nhien: ['open', 1.16, .1, .1, 'o'], lo: ['open', 1.05, .05, .4, 'sad'], buon: ['open', .85, 0, .5, 'sad'], ngu: ['nap', 1, .02, 0, 'smile'] };

const V = (...a) => new THREE.Vector3(...a), UP = V(0, 1, 0), tmp = V(), tmp2 = V();
const between = (o, a, z) => { o.position.copy(a).add(z).multiplyScalar(.5); tmp.copy(z).sub(a); o.scale.y = tmp.length(); o.quaternion.setFromUnitVectors(UP, tmp.normalize()); };
export function poseChar(c, act, b, u, o = {}) {   // o: {mouth, dirt, foam, face, turn, cry}
  if (!ACT[act]) throw new Error('không có động tác: ' + act);
  const p = ACT[act](b, u), sq = .035 * cos(b * TAU) * (p.y > .03 ? 1 : .4), T = c.torso;
  T.position.y = (p.y || 0); T.scale.set(1 - sq * .5, 1 + sq, 1 - sq * .5); T.rotation.set(p.lean || 0, 0, -(p.roll || 0));
  c.root.rotation.y = (o.turn ?? 0) + (p.turn || 0) * (o.turn < 0 ? -1 : 1) * .6;
  c.legs.forEach((g, i) => { const s = (i ? 1 : -1) * (p.legs || 0); g.position.y = max(0, (p.y || 0) - .02) + .12 * max(0, s); g.rotation.x = -.4 * max(0, s); g.scale.y = p.crouch ? .62 : 1; g.position.x = (i ? 1 : -1) * (p.crouch ? .36 : .25); });
  c.head.rotation.set((p.nod || 0) + .02 * sin(b * PI), (o.look || 0), (p.roll || 0) * .5 + .035 * sin(b * PI / 2));
  c.ears.forEach((g, i) => { const q = i ? 1 : -1; g.rotation.z = q * (-.18 + .13 * sin(b * PI - .6)); });
  if (c.tuft) c.tuft.rotation.set(.1 * sin(b * PI - .8), 0, .16 * sin(b * PI - .8));
  c.tail.rotation.z = .35 * sin(b * PI);
  const Rh = p.R, Lh = p.L || [-p.R[0], p.R[1], p.R[2], p.R[3], -p.R[4], -p.R[5], p.R[6]];
  c.arms.forEach(a => {
    const h = a.q > 0 ? Rh : Lh, S = V(a.q * .42, 1.16, .06), E = V(h[0], h[1], h[2]), d = tmp2.copy(E).sub(S), len = min(d.length(), .92), l = .47;
    d.normalize(); E.copy(S).addScaledVector(d, len);
    a.hand.position.copy(E); a.hand.rotation.set(h[3], h[4], h[5], 'YXZ'); a.hand.scale.set(a.flip ? 1.12 : -1.12, 1.12, 1.12);
    const wr = V(0, -.13, 0).applyEuler(a.hand.rotation).multiplyScalar(1.12).add(E), dv = wr.clone().sub(S), L = min(dv.length(), l * 1.99); dv.normalize();
    const pole = V(a.q * .8, -.75, -.35); pole.addScaledVector(dv, -pole.dot(dv)).normalize();
    const el = S.clone().addScaledVector(dv, L / 2).addScaledVector(pole, Math.sqrt(max(0, l * l - L * L / 4)));
    between(a.up, S, el); between(a.lo, el, wr); a.el.position.copy(el); a.wr.position.copy(wr);
    const curl = h[6] || 0; a.hand.fingers.forEach((f, i) => { f.rotation.x = p.point && a.q > 0 && i === 2 ? 0 : 1.9 * curl; f.rotation.z = [-1, -.35, .35, 1][i] * (p.spread ? -.24 : -.13); });
    a.hand.thumb.rotation.z = p.thumbUp && a.q < 0 ? -.25 : -.95; a.hand.thumb.rotation.x = p.thumbUp && a.q < 0 ? 0 : curl * .8;
    a.hand.dirt.visible = o.dirt > .02; a.hand.dirt.scale.set(1, 1, max(.01, o.dirt || 0)); a.hand.dirt.children.forEach((m, i) => m.visible = i / 8 < (o.dirt || 0));
    a.hand.foam.visible = o.foam > .02; a.hand.foam.children.forEach((m, i) => { m.visible = i / 16 < (o.foam || 0); });
  });
  c.cheekMud.visible = o.dirt > .5;
  const f = FACE[o.face || p.face], blink = ((b * .55 + c.k.s * 7) % 5) < .09; if (!f) throw new Error('không có nét mặt: ' + o.face);
  c.eyes.forEach(g => { g.open.visible = f[0] === 'open'; g.joy.visible = f[0] === 'joy'; g.nap.visible = f[0] === 'nap'; g.open.scale.set(f[1], f[1] * (blink ? .12 : 1), f[1]); });
  c.brows.forEach((g, i) => { g.position.y = .4 + f[2]; g.rotation.z = (i ? -1 : 1) * f[3]; });
  let m = o.mouth || 0; if (p.chew) m = .25 + .25 * bn(b * 2); else if (f[4] === 'open') m = max(m, .5); else if (f[4] === 'o') m = max(m, .38);
  const open = m > .12; c.mouth.visible = open; c.smile.visible = !open && f[4] !== 'sad'; c.sad.visible = !open && f[4] === 'sad';
  c.mouth.scale.set(f[4] === 'o' ? .1 : .13 + .05 * m, .03 + .14 * m, .13);
  c.tears.forEach(t => { t.visible = !!o.cry; const v = (b * .5 + (t.q > 0 ? .5 : 0)) % 1; t.position.set(t.q * (.4 + .06 * v), -.05 - .35 * v, .62); });
}

// ---------- vi trùng (tinh nghịch, không đáng sợ) ----------
export function makeGerm(i) {
  const c = ['#9ddc4f', '#c58bf2', '#ffb056'][i % 3], m = mat(c), g = grp(ball(m, [0, 0, 0], .2)), dirs = [...Array(13).keys()];
  dirs.forEach(k => { const y = 1 - 2 * (k + .5) / 13, r = Math.sqrt(1 - y * y), a = k * 2.4; if (r * cos(a) > .55) return; const v = [r * sin(a), y, r * cos(a)]; g.add(ball(m, v.map(x => x * .215), .05), ball(m, v.map(x => x * .26), .036)); });
  [-1, 1].forEach(q => { const w = ball(mat('#ffffff', .2), [q * .075, .04, .165], [.06, .07, .035]); const e = ball(INK, [q * .068, .035, .196], [.03, .038, .014]); g.add(w, e); });
  g.add(arc(INK, .05, .011, PI, [0, -.04, .2], PI)); return g;
}

// ---------- đạo cụ ----------
export const PROP = {
  chuoi: () => grp(tube(mat('#ffd84a', .5), [[-.3, .12, 0], [-.16, -.06, 0], [.06, -.12, 0], [.28, -.02, 0]], .085), ball(mat('#ffd84a', .5), [-.3, .12, 0], .083), ball(mat('#8a6a2c'), [-.335, .165, 0], [.03, .05, .03], [0, 0, .7]), ball(mat('#ffd84a', .5), [.28, -.02, 0], .083), ball(mat('#8a6a2c'), [.355, .025, 0], .028)),
  chuoi_boc: () => grp(pill(mat('#fff3c9', .6), [0, .24, 0], .065, .2), pill(mat('#ffd84a', .5), [0, 0, 0], .078, .22), ...[0, 1, 2, 3].map(i => { const a = i * PI / 2 + .5; return tube(mat('#ffd84a', .5), [[cos(a) * .06, .12, sin(a) * .06], [cos(a) * .14, .16, sin(a) * .14], [cos(a) * .19, .04, sin(a) * .19]], .032); })),
  tao: () => grp(ball(mat('#ff5a63', .3), [0, 0, 0], [.21, .19, .21]), pill(mat('#7a4a2a'), [0, .2, 0], .015, .08), ball('#62c462', [.07, .24, 0], [.08, .03, .045], [0, 0, .4])),
  xa_phong: () => grp(rbox(mat('#ff9fcf', .3), [0, 0, 0], [.44, .26, .2], .1), rbox(mat('#ffc6e3', .3), [0, 0, .1], [.28, .13, .03], .05)),
  binh_xa_phong: () => grp(cyl(mat('#ff9fcf', .25), [0, .16, 0], [.13, .32, .13]), ball(mat('#ff9fcf', .25), [0, .32, 0], [.13, .06, .13]), cyl('#ffffff', [0, .42, 0], [.035, .14, .035]), rbox('#ffffff', [.05, .5, 0], [.2, .06, .08], .03), star(mat('#ffffff'), [0, .16, .125], .06)),
  khan: b => { const g = grp(rbox(mat('#ffe27a', .95), [0, 0, 0], [.62, .46, .09], .05), rbox(mat('#ffffff', .95), [0, -.13, .01], [.63, .05, .092], .02)); return g; },
  vit: () => grp(ball(mat('#ffd23f', .35), [0, .13, 0], [.2, .15, .16]), ball(mat('#ffd23f', .35), [.1, .32, 0], .12), ball(mat('#ff8b3d', .4), [.22, .3, 0], [.07, .03, .06]), ball(INK, [.17, .36, .08], .02), ball(INK, [.17, .36, -.08], .02)),
  bong: () => grp(ball(mat('#ff6f7d', .4), [0, 0, 0], .25), mesh(new THREE.TorusGeometry(.24, .035, 10, 32), mat('#ffffff', .4), [0, 0, 0], 1.02, [.5, .4, 0])),
  ban_chai: () => grp(rbox(mat('#5cc4ff', .3), [0, 0, 0], [.6, .07, .07], .03), rbox('#ffffff', [-.2, .07, 0], [.18, .08, .07], .02)),
};

// ---------- bối cảnh ----------  mỗi bối cảnh: {g: nhóm, sky: màu nền trời, tick(b)}
const cloud = (x, y, z, s) => { const m = mat('#ffffff', .9, { emissive: '#dff1ff', emissiveIntensity: .35 }), g = grp(ball(m, [0, 0, 0], [1, .62, .6]), ball(m, [-.85, -.12, 0], [.62, .42, .45]), ball(m, [.9, -.1, 0], [.7, .46, .5]), ball(m, [.3, .35, 0], [.62, .5, .5])); g.position.set(x, y, z); g.scale.setScalar(s); g.traverse(o => { o.castShadow = o.receiveShadow = false; }); return g; };
const tree = (x, z, s, c = '#5cc66a') => { const g = grp(cyl(mat('#a8754a', .9), [0, .6, 0], [.16, 1.2, .16]), ball(mat(c, .9), [0, 1.7, 0], [.85, .8, .8]), ball(mat(c, .9), [-.5, 1.4, .15], .52), ball(mat(c, .9), [.52, 1.45, .1], .55)); g.position.set(x, 0, z); g.scale.setScalar(s); return g; };
const flower = (x, z, c) => { const g = grp(pill('#5cb85c', [0, .12, 0], .018, .2), ball('#ffd23f', [0, .28, .03], .05), ...[0, 1, 2, 3, 4].map(i => ball(c, [cos(i * TAU / 5) * .075, .28 + sin(i * TAU / 5) * .075, 0], [.05, .05, .025]))); g.position.set(x, 0, z); return g; };
const wall = (m, z = -2.6) => { const o = mesh(new THREE.PlaneGeometry(26, 12), m, [0, 5.5, z]); o.castShadow = false; return o; };
const floor3 = m => { const o = mesh(new THREE.PlaneGeometry(40, 30), m, [0, 0, 5], 1, [-PI / 2, 0, 0]); o.castShadow = false; return o; };
const planks = (a, z) => tex(512, 512, (g) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? a : z; g.fillRect(0, i * 128, 512, 128); g.fillStyle = 'rgba(120,60,20,.22)'; g.fillRect(0, i * 128, 512, 4); g.fillRect((i * 190) % 512, i * 128, 4, 128); } }, [6, 5]);
const windowFrame = (x, y, w, h) => { const g = grp(rbox('#ffffff', [0, 0, 0], [w + .3, h + .3, .14], .1), rbox(mat('#a9e4ff', .4, { emissive: '#a9e4ff', emissiveIntensity: .55 }), [0, 0, .05], [w, h, .06], .05), rbox('#ffffff', [0, 0, .1], [.09, h, .05], .02), rbox('#ffffff', [0, 0, .1], [w, .09, .05], .02), rbox('#ffffff', [0, -h / 2 - .2, .12], [w + .5, .12, .3], .05), ball(mat('#8fdc7a', .9), [-w * .25, -h * .36, .085], [w * .22, h * .14, .02]), ball(mat('#8fdc7a', .9), [w * .28, -h * .38, .085], [w * .2, h * .1, .02])); g.position.set(x, y, -2.5); return g; };
export const SET = {
  dong_que() {
    const g = new THREE.Group(), gr = mat('#8fdc6a', .95); g.add(floor3(gr));
    [[-7, -9, 5, 2.2, '#7ccf60'], [3, -11, 7, 2.8, '#6fc65c'], [10, -8, 5, 2, '#83d566']].forEach(([x, z, r, h, c]) => g.add(ball(mat(c, .95), [x, -.3, z], [r, h, 3])));
    const rows = [...Array(6).keys()].map(r => { const n = 60, im = new THREE.InstancedMesh(new THREE.ConeGeometry(.05, .75, 5), mat(['#6cc04f', '#86cf55', '#a3d957'][r % 3], .9), n), hd = new THREE.InstancedMesh(new THREE.SphereGeometry(.055, 8, 6), mat('#ffdc62', .8), n), M = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const x = -10 + i * .34 + rnd(i + r * 70) * .2, h = .8 + rnd(i * 3 + r) * .35; M.makeScale(1, h, 1).setPosition(x, .36 * h, 0); im.setMatrixAt(i, M); M.makeScale(1, 2, 1).setPosition(x, .76 * h, 0); hd.setMatrixAt(i, M); } im.castShadow = hd.castShadow = false; im.receiveShadow = true; const q = grp(im, hd); q.position.z = -2.4 - r * .5; g.add(q); return q; });
    // nhà mái lá
    const house = grp(rbox(mat('#ffe9c4', .9), [0, .8, 0], [2.4, 1.6, 1.6], .08), rbox('#c98a55', [0, .6, .8], [.6, 1.2, .1], .06), rbox(mat('#9be0ff', .3), [-.75, .95, .8], [.45, .45, .1], .05), rbox(mat('#9be0ff', .3), [.75, .95, .8], [.45, .45, .1], .05), mesh(new THREE.ConeGeometry(2.15, 1.3, 4), mat('#e0a95a', .95), [0, 2.2, 0], [1, 1, .8], [0, PI / 4, 0])); house.position.set(-5.2, 0, -5.6); g.add(house);
    g.add(tree(5.4, -5.6, 1.5), tree(7.6, -6.6, 1.9, '#4fb865'), tree(-8.2, -6, 1.7), tree(3.6, -7.5, 1.3, '#74d07a'));
    for (let i = 0; i < 16; i++) { const x = (i % 2 ? 1 : -1) * (2.1 + rnd(i) * 3.4), z = -1.4 + rnd(i + 30) * 3; g.add(flower(x, z, ['#ff8fb3', '#ffffff', '#c79bff', '#ffb056'][i % 4])); }
    [-1, 1].forEach(q => { for (let i = 0; i < 5; i++) g.add(rbox(mat('#f6d7a0', .9), [q * (3 + i * .62), .4, -1.9], [.16, .85, .1], .06)); g.add(rbox(mat('#f6d7a0', .9), [q * 4.25, .5, -1.86], [3, .1, .07], .04)); });
    const cl = [cloud(-6, 6.4, -14, 1.3), cloud(1.5, 7.2, -15, 1), cloud(8, 6.2, -14, 1.5)]; g.add(...cl);
    const sun = ball(new THREE.MeshBasicMaterial({ color: '#ffe066' }), [5.2, 6.8, -15], 1.05); sun.castShadow = false; g.add(sun);
    // vũng bùn
    const mud = grp(ball(MUD, [0, 0, 0], [1.25, .05, .72]), ball(MUD, [.95, 0, .25], [.5, .045, .36]), ball(MUD, [-1, 0, -.1], [.45, .045, .32]), ball(mat('#a26d42', .2), [-.2, .02, .1], [.75, .045, .4])); mud.position.set(0, .01, .75); g.add(mud);
    const drops = [...Array(14).keys()].map(i => { const o = ball(MUD, [0, 0, 0], .03 + .035 * rnd(i)); g.add(o); return o; });
    return { g, sky: ['#6ecbff', '#dff6ff'], splash: 0, tick(b, L) { rows.forEach((q, r) => { q.rotation.x = .04 * sin(b * PI / 2 + r * .6); q.position.x = .05 * sin(b * PI / 2 + r); }); cl.forEach((c, i) => c.position.x += 0 * i); mud.visible = !!L.bun; drops.forEach((o, i) => { o.visible = !!L.bun; const v = (b + rnd(i + 3) * .25 + (i % 2)) % 2 / .9, a = rnd(i + 20) * TAU, q = (i % 2 ? .3 : -.3); o.visible = o.visible && v < 1; o.position.set(q + cos(a) * .7 * v, .08 + 2.3 * v * (1 - v), .85 + sin(a) * .45 * v); }); } };
  },
  phong_tam() {
    const g = new THREE.Group(), tiles = tex(512, 512, c => { c.fillStyle = '#e9fbff'; c.fillRect(0, 0, 512, 512); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.fillStyle = ['#a8ecf0', '#b9f2f3', '#9fe6ec'][(x * 3 + y * 5) % 3]; c.beginPath(); c.roundRect(x * 128 + 5, y * 128 + 5, 118, 118, 16); c.fill(); } }, [6.5, 3]);
    g.add(wall(mat('#ffffff', .35, { map: tiles })), floor3(mat('#ffffff', .7, { map: planks('#ffd3a1', '#ffc88f') })), rbox('#ffffff', [0, .15, -2.52], [26, .3, .12], .05));
    g.add(windowFrame(-3.5, 3.1, 1.5, 1.6));
    const mir = grp(mesh(new THREE.TorusGeometry(.95, .13, 16, 48), mat('#ffc93c', .4), [0, 0, 0]), mesh(new THREE.CircleGeometry(.95, 48), mat('#dff6ff', .12, { emissive: '#c4ecfb', emissiveIntensity: .35 }), [0, 0, .0])); mir.position.set(2.9, 3.05, -2.45); g.add(mir);
    // bồn tắm, vịt
    const tub = grp(rbox(mat('#ffffff', .25), [0, .62, 0], [3, 1.1, 1.4], .4), ...[...Array(16).keys()].map(i => ball(FOAM, [-1.25 + rnd(i) * 2.5, 1.16, -.45 + rnd(i + 8) * .9], .16 + .14 * rnd(i + 3)))), duck = PROP.vit(); duck.scale.setScalar(1.5); duck.position.set(.5, 1.25, .1); tub.add(duck); tub.position.set(4.1, 0, -1.5); g.add(tub);
    const tw = PROP.khan(); tw.scale.setScalar(1.7); tw.position.set(-2.05, 1.75, -2.35); g.add(tw, cyl(mat('#d7dee8', .2, { metalness: .5 }), [-2.05, 2.16, -2.32], [.03, 1.4, .03], [0, 0, PI / 2]));
    g.add(ball(mat('#ff9fb8', .95), [0, .03, .5], [2.1, .05, 1.1]), ball(mat('#ffc2d2', .95), [0, .05, .5], [1.7, .05, .85]));
    // chậu rửa đứng trước nhân vật
    const wh = mat('#ffffff', .18), mt = mat('#e8eef5', .15, { metalness: .55 }), pts = [[.02, 0], [.42, .03], [.68, .2], [.78, .42], [.84, .44], [.84, .38], [.72, .14], [.44, -.08], [.02, -.1]].map(p => new THREE.Vector2(...p));
    const sink = grp(mesh(new THREE.LatheGeometry(pts, 48), mat('#ffffff', .18, { side: THREE.DoubleSide }), [0, .4, 0], [1, 1, .72]), mesh(new THREE.CylinderGeometry(.2, .3, .45, 28), wh, [0, .2, 0]), mesh(new THREE.CircleGeometry(.7, 40), mat('#bfeefb', .08), [0, .64, 0], [1, .7, 1], [-PI / 2, 0, 0]),
      tube(mt, [[-.74, .78, -.02], [-.74, 1.12, -.02], [-.62, 1.32, 0], [-.34, 1.37, 0], [-.1, 1.33, 0], [0, 1.24, 0]], .06), cyl(mt, [-.74, .84, -.02], [.11, .08, .11]), ball(mat('#5cc4ff', .3), [-.74, 1.02, .1], .085));
    const soap = PROP.binh_xa_phong(); soap.position.set(.76, .82, 0); soap.scale.setScalar(.8); sink.add(soap); sink.position.set(0, 0, .95); const st = grp(sink); g.add(st);   // cả cụm chậu phóng theo người đứng rửa
    const water = cyl(mat('#a8e8ff', .05, { transparent: true, opacity: .72 }), [0, .94, .95], [.05, .6, .05]); water.castShadow = false; st.add(water);
    const drops = [...Array(16).keys()].map(i => { const o = ball(mat('#c9f3ff', .05), [0, 0, 0], .025 + .02 * rnd(i)); o.castShadow = false; st.add(o); return o; });
    return { g, sky: ['#bff0f5', '#eafcff'], tick(b, L) {
      sink.visible = L.bon !== false; st.scale.setScalar(CAST[L.cast[0]].s); const on = !!L.nuoc && sink.visible; water.visible = on; water.scale.x = water.scale.z = .05 + .008 * sin(b * 40); duck.rotation.z = .12 * sin(b * PI / 2); duck.position.y = 1.25 + .04 * sin(b * PI / 2);
      drops.forEach((o, i) => { o.visible = !!on; const v = (b * 1.6 + rnd(i)) % 1, a = rnd(i + 9) * TAU; o.position.set(cos(a) * .42 * v, 1.02 + 1.1 * v * (.75 - v), .97 + sin(a) * .3 * v); }); } };
  },
  phong_bep() {
    const g = new THREE.Group(), pat = tex(256, 256, c => { c.fillStyle = '#ffe9b8'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#ffdf9a'; [[64, 64], [192, 192]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 26, 0, TAU); c.fill(); }); }, [13, 6]);
    g.add(wall(mat('#ffffff', .9, { map: pat })), floor3(mat('#ffffff', .75, { map: planks('#e9b27c', '#e2a76e') })), rbox('#ffffff', [0, .18, -2.52], [26, .36, .12], .05), windowFrame(3.1, 3.1, 2.1, 1.7));
    [-1, 1].forEach(q => g.add(rbox(mat('#ff9f8a', .95), [3.1 + q * 1.35, 3.1, -2.32], [.6, 2.2, .14], .14)));
    g.add(rbox('#d99a60', [-3, 3, -2.3], [2.6, .13, .5], .05), ...['#ff8a7a', '#6fc7f2', '#8fd97f'].map((c, i) => grp(cyl(mat(c, .3), [-3.8 + i * .8, 3.32, -2.3], [.24, .5, .24]), ball('#ffffff', [-3.8 + i * .8, 3.6, -2.3], [.2, .08, .2]))));
    const pot = grp(cyl(mat('#ff9f6b', .8), [0, .25, 0], [.3, .5, .3]), ...[...Array(7).keys()].map(i => ball(mat('#58bd6b', .8), [cos(i * .9) * .25, .85 + .25 * rnd(i), sin(i * .9) * .2], [.16, .42, .1], [sin(i * .9) * .5, 0, -cos(i * .9) * .5]))); pot.scale.setScalar(1.35); pot.position.set(-5, 0, -1.7); g.add(pot);
    // bàn thấp phía trước, đĩa trái cây
    const table = grp(rbox(mat('#ffffff', .4), [0, .62, 0], [4.6, .14, 1], .06), ...[-2, 2].map(x => cyl('#ffd08a', [x, .28, 0], [.09, .56, .09])), cyl(mat('#7fd3f7', .25), [1.05, .73, 0], [.55, .06, .4]), ball(mat('#7fd3f7', .25), [1.05, .74, 0], [.58, .05, .43]));
    const fruit = grp(); [[.98, .93, .02, 0], [1.02, .99, -.12, .25], [.98, .9, .16, -.2]].forEach(([x, y, z, r]) => { const o = PROP.chuoi(); o.position.set(x, y, z); o.rotation.z = r; o.scale.setScalar(1.15); fruit.add(o); });
    const ap = PROP.tao(); ap.position.set(1.42, .94, .1); fruit.add(ap); table.add(fruit); table.position.set(0, 0, 1.15); g.add(table);
    return { g, sky: ['#ffe9b8', '#fff6dd'], tick(b, L) { table.visible = L.ban !== false; } };
  },
  san_khau() {
    const g = new THREE.Group(), bg = tex(16, 512, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#8fd6ff'); q.addColorStop(.55, '#d6c8ff'); q.addColorStop(1, '#ffd3e6'); c.fillStyle = q; c.fillRect(0, 0, w, h); });
    const back = mesh(new THREE.PlaneGeometry(40, 18), new THREE.MeshBasicMaterial({ map: bg }), [0, 6, -9]); back.castShadow = back.receiveShadow = false; g.add(back, floor3(mat('#c9efff', .6)));
    ['#ff8f9e', '#ffc06b', '#ffe678', '#9be28a', '#8ccbff', '#c4a3ff'].forEach((c, i) => { const o = mesh(new THREE.TorusGeometry(5.4 - i * .42, .22, 14, 64, PI), mat(c, .7), [0, .2, -6.5]); g.add(o); });
    g.add(cyl(mat('#ffffff', .5), [0, .06, 0], [4.6, .12, 2.4]), mesh(new THREE.TorusGeometry(1, .035, 12, 64), mat('#ff9fcf', .4), [0, .1, 0], [4.6, 2.4, 2], [PI / 2, 0, 0]), cloud(-5.6, .6, -6, 1.2), cloud(5.6, .6, -6, 1.2), cloud(-7.4, 5, -8, 1), cloud(7.2, 5.6, -8, 1.1));
    const st = [...Array(7).keys()].map(i => { const o = star(mat(['#ffd84a', '#ffffff', '#ff9fcf'][i % 3], .4), [-5.4 + i * 1.8, 5 + (i % 2) * .8, -5.4], .24); g.add(o); return o; });
    return { g, y: .12, sky: ['#8fd6ff', '#ffd3e6'], tick(b) { st.forEach((o, i) => { o.rotation.z = .25 * sin(b * PI / 2 + i); o.scale.setScalar(1 + .12 * bn(b / 2 + i * .3)); }); } };
  },
};
