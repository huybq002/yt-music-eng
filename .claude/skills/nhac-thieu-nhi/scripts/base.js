// Vật liệu và khối cơ bản dùng chung cho nhân vật (cast.js) và bối cảnh (world.js).
import * as THREE from 'three';
export { THREE };
const { sin, cos, abs, max, min, PI, floor } = Math, TAU = PI * 2;
export const rnd = n => { const x = sin(n * 127.1 + 11.7) * 43758.5453; return x - floor(x); };
export const ease = u => { u = max(0, min(1, u)); return u * u * (3 - 2 * u); };
export const lerp = (a, b, u) => a + (b - a) * u;

// ---------- khối cơ bản ----------
const mats = new Map();
export const mat = (color, rough = .62, extra = {}) => {
  const k = color + rough + JSON.stringify(Object.entries(extra).map(([n, v]) => [n, v?.isTexture ? v.uuid : v]));
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra }));   // extra.map: mỗi hoạ tiết có uuid riêng nên không lẫn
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


// ống thuôn (sừng, tóc, đuôi): bán kính r0 ở gốc, r1 ở ngọn
export const taper = (m, pts, r0, r1, p, r) => {
  const cv = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), n = 18, k = 12, g = new THREE.TubeGeometry(cv, n, 1, k), P = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { cv.getPointAt(i / n, c); const q = lerp(r0, r1, i / n) * (i > n - 3 ? Math.sqrt(max(.02, 1 - ((i - n + 3) / 3) ** 2)) : 1); for (let j = 0; j <= k; j++) { const o = i * (k + 1) + j; v.fromBufferAttribute(P, o).sub(c).multiplyScalar(q).add(c); P.setXYZ(o, v.x, v.y, v.z); } }
  return mesh(g, m, p, 1, r);
};
// khối tiện tròn theo đường biên [[bán kính, cao], ...]; phi: [giữa, nửa góc] để lấy một mảnh (yếm, vạt áo). Càng gần cổ càng tối nhẹ.
export const lathe = (m, pts, depth = .88, off = 0, phi) => {
  const cv = new THREE.SplineCurve(pts.map(q => new THREE.Vector2(q[0] + off, q[1]))), g = new THREE.LatheGeometry(cv.getPoints(28), phi ? 24 : 48, phi ? phi[0] - phi[1] : 0, phi ? phi[1] * 2 : TAU);
  return mesh(g, m, [0, 0, 0], [1, 1, depth]);
};
// lông tơ ngắn: 7 lớp vỏ mỏng, mỗi lớp giữ lại các chấm nhỏ dần. o: mesh gốc -> thêm lớp lông làm con của nó
const furMats = new Map(), SHELL = 7;
const furMat = (color, len, dens) => {
  const k = color + len + dens; if (furMats.has(k)) return furMats.get(k);
  const m = new THREE.MeshStandardMaterial({ color, roughness: 1 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vF;varying float vH;')
      .replace('#include <begin_vertex>', `vH=(float(gl_InstanceID)+1.)/${SHELL}.;vec3 sc=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));
        vF=position*sc;vec3 fn=normalize(normal/sc);vec3 transformed=position+(fn+vec3(0.,-.3*vH,0.))*${len.toFixed(3)}*vH/sc;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vF;varying float vH;float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}`)
      .replace('#include <clipping_planes_fragment>', `vec3 q=vF*${dens.toFixed(1)};vec3 c=floor(q);float r=h31(c);vec3 d=fract(q)-.5;if(vH>.3+.7*r||dot(d,d)>.34*(1.15-vH*.8))discard;`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.84+.3*vH;');
  };
  m.customProgramCacheKey = () => 'long' + k; furMats.set(k, m); return m;      // không có khoá này thì mọi loại lông dùng chung một shader
};
const ID = new THREE.Matrix4();
export const furry = (o, len = .035, dens = 34) => {
  const f = new THREE.InstancedMesh(o.geometry, furMat('#' + o.material.color.getHexString(), len, dens), SHELL); for (let i = 0; i < SHELL; i++) f.setMatrixAt(i, ID);
  f.receiveShadow = true; f.frustumCulled = false; o.add(f); return o;
};
// vải: kẻ ca-rô, bò, hoa, chấm bi; có thớ dệt nhẹ
const weave = tex(64, 64, c => { c.fillStyle = '#808080'; c.fillRect(0, 0, 64, 64); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { c.fillStyle = (x + y) % 2 ? '#a8a8a8' : '#5c5c5c'; c.fillRect(x * 4, y * 4, 3, 3); } }, [26, 14]); weave.colorSpace = THREE.NoColorSpace;
const cloths = new Map();
export const cloth = (kind, a, z = '#ffffff', rep = [6, 3]) => {
  const k = kind + a + z + rep; if (cloths.has(k)) return cloths.get(k);
  const t = kind === 'tron' ? null : tex(256, 256, c => {
    c.fillStyle = a; c.fillRect(0, 0, 256, 256); c.fillStyle = z;
    if (kind === 'caro') { c.globalAlpha = .55; c.fillRect(0, 0, 96, 256); c.fillRect(0, 0, 256, 96); c.globalAlpha = .8; c.fillRect(170, 0, 10, 256); c.fillRect(0, 170, 256, 10); }
    if (kind === 'cham') [[64, 64], [192, 192]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 30, 0, TAU); c.fill(); });
    if (kind === 'soc') { c.fillRect(0, 0, 90, 256); }
    if (kind === 'hoa') [[64, 70, 1], [190, 190, .8], [200, 50, .55], [50, 200, .55]].forEach(([x, y, s]) => { for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(x + cos(i * TAU / 5) * 24 * s, y + sin(i * TAU / 5) * 24 * s, 17 * s, 0, TAU); c.fill(); } c.save(); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(x, y, 13 * s, 0, TAU); c.fill(); c.restore(); c.fillStyle = z; });
    if (kind === 'bo') { c.globalAlpha = .13; for (let i = -64; i < 64; i++) { c.fillRect(0, i * 8, 256, 2); } }
  }, rep);
  const m = new THREE.MeshStandardMaterial({ color: t ? '#ffffff' : a, map: t, roughness: .92, bumpMap: weave, bumpScale: 1.1, side: THREE.DoubleSide }); cloths.set(k, m); return m;
};
// bóng tối nhẹ ở chỗ vật chạm sàn
const blobT = tex(128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(60,35,60,.55)'); g.addColorStop(.55, 'rgba(60,35,60,.26)'); g.addColorStop(1, 'rgba(60,35,60,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
const blobM = new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
export const blob = (x, z, rx, rz, y = .012) => { const o = mesh(new THREE.PlaneGeometry(2, 2), blobM, [x, y, z], [rx, rz, 1], [-PI / 2, 0, 0]); o.castShadow = o.receiveShadow = false; return o; };
