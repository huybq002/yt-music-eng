// Đạo diễn: đọc timeline, đặt nhân vật, máy quay, ánh sáng, chữ. window.frame(T, t) trả ảnh JPEG của giây t.
import { THREE, SET, PROP, ACT, CAST, FACE, makeChar, poseChar, makeGerm, viseme, bubble, ball, cyl, star, mat, grp, tex, rnd, ease, lerp } from '/world.js';
import { logo } from '/logo.js';
const { sin, cos, abs, max, min, sqrt, PI } = Math, TAU = PI * 2;
const QS = new URLSearchParams(location.search), Q = +(QS.get('q') || 1), DOC = QS.get('doc') === '1', W = DOC ? 1080 : 1920, H = DOC ? 1920 : 1080;   // doc=1: khung dọc cho Shorts      // cỡ khung xuất: 1 = 1080p, 4/3 = 2K; mọi toạ độ vẽ vẫn tính theo 1920x1080
const R3 = +(QS.get('scale') || .8);      // cỡ hình 3D so với 1920x1080; chữ luôn nét đủ
const gl = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
gl.setSize(W * R3, H * R3); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, W / H, .5, 60);
{ // ánh sáng: vòm trời mềm + nắng ấm có bóng + viền sáng sau lưng
  const s = new THREE.Scene(), m = new THREE.MeshBasicMaterial({ side: THREE.BackSide, map: tex(8, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffffff'); g.addColorStop(.45, '#dbeaff'); g.addColorStop(.55, '#ffe9d6'); g.addColorStop(1, '#d8b9a8'); c.fillStyle = g; c.fillRect(0, 0, w, h); }) });
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), m)); const box = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5, 5), side: THREE.DoubleSide })); box.position.set(-6, 9, 9); box.lookAt(0, 0, 0); s.add(box);
  scene.environment = new THREE.PMREMGenerator(gl).fromScene(s, .02).texture; scene.environmentIntensity = .62;
}
const sun = new THREE.DirectionalLight('#fff0d8', 2.1); sun.position.set(4.5, 9, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .035; sun.shadow.radius = 3.2;
Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -5, near: 1, far: 26 }); scene.add(sun, sun.target);
const rim = new THREE.DirectionalLight('#cfe4ff', 1.1); rim.position.set(-5, 6, -6); scene.add(rim);

// ---------- hậu kỳ: bóng khe (AO), tối góc. Nền để nét, không làm mờ hậu cảnh ----------
const RW = Math.round(W * R3), RH = Math.round(H * R3), RT = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, ...o });
const main = RT(RW, RH, { samples: 4, depthTexture: new THREE.DepthTexture(RW, RH, THREE.UnsignedIntType) }), ao2 = RT(RW >> 1, RH >> 1), quadS = new THREE.Scene(), quadC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; quadS.add(quad);
const U = { tC: { value: main.texture }, tD: { value: main.depthTexture }, tA: { value: ao2.texture }, nf: { value: new THREE.Vector2(.5, 60) }, px: { value: new THREE.Vector2() }, ps: { value: new THREE.Vector2() } };
const HEAD = 'varying vec2 v;uniform sampler2D tC,tD,tA;uniform vec2 nf,px,ps;float lin(vec2 p){float z=texture2D(tD,p).x*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}\n';
const pass = f => new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: HEAD + f });
// AO: dựng lại điểm và pháp tuyến từ độ sâu, dò 10 điểm quanh theo hình xoắn
const P_AO = pass(`vec3 pos(vec2 p){float z=lin(p);return vec3((p*2.-1.)*ps*z,-z);}
  void main(){vec3 P=pos(v);if(-P.z>22.){gl_FragColor=vec4(1.);return;}vec3 r=pos(v+vec2(px.x,0.))-P,l=P-pos(v-vec2(px.x,0.)),t=pos(v+vec2(0.,px.y))-P,b=P-pos(v-vec2(0.,px.y));
  vec3 N=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));vec2 c=floor(gl_FragCoord.xy);float a=mod(c.x,4.)*1.571+mod(c.y,4.)*.393,o=0.,R=.5;
  for(int i=0;i<10;i++){float k=(float(i)+.5)/10.;a+=2.4;vec2 q=v+vec2(cos(a),sin(a))*k*R/(ps*2.*-P.z);vec3 d=pos(q)-P;float D=length(d);o+=max(0.,dot(N,d/(D+.001))-.12)*smoothstep(R*1.6,R*.4,D);}
  gl_FragColor=vec4(vec3(clamp(1.-o*.155,0.,1.)),1.);}`);
const P_OUT = pass(`vec3 neutral(vec3 c){float s=.76,d=.15;float x=min(c.r,min(c.g,c.b));float o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<s)return c;float e=1.-s;float n=1.-e*e/(p+e-s);c*=n/p;float g=1.-1./(d*(p-n)+1.);return mix(c,vec3(n),g);}
  void main(){vec3 c=texture2D(tC,v).rgb;float a=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++)a+=texture2D(tA,v+(vec2(i,j)-1.5)*px).r;a/=16.;c*=mix(vec3(.62,.4,.5),vec3(1.),a);
  vec2 e=(v-.5)*vec2(1.1,1.);c*=1.03-.3*dot(e,e);c=neutral(c*1.05);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.09);gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);}`);
const go = (m, t) => { quad.material = m; gl.setRenderTarget(t); gl.render(quadS, quadC); };
function draw() {
  U.nf.value.set(cam.near, cam.far); const h = Math.tan(cam.fov * PI / 360); U.ps.value.set(h * cam.aspect, h);
  gl.setRenderTarget(main); gl.render(scene, cam); U.px.value.set(2 / RW, 2 / RH); go(P_AO, ao2); U.px.value.set(1 / RW, 1 / RH); go(P_OUT, null);
}

const sets = {}, chars = {}, held = {}, skies = {};
const getSet = n => { if (!SET[n]) throw new Error(`không có bg: ${n}`); if (!sets[n]) { sets[n] = SET[n](); scene.add(sets[n].g); } return sets[n]; };
const getChar = n => { if (!CAST[n]) throw new Error(`không có nhân vật: ${n}`); if (!chars[n]) { chars[n] = makeChar(n); scene.add(chars[n].root); } return chars[n]; };
// đồ mặc thêm: L.mac = {ai: ['ung_vang', ...]}. PROP[tên](nhân vật, c) gắn vào c.head / c.torso / c.legs, trả danh sách vật (hoặc hàm bật/tắt)
function wear(c, list = []) {
  c.gear ||= {};
  const tat = o => typeof o === 'function' ? o(false) : o.visible = false, bat = o => typeof o === 'function' ? o(true) : o.visible = true;
  for (const n in c.gear) if (!list.includes(n)) c.gear[n].forEach(tat);
  for (const n of list) { if (!PROP[n]) throw new Error(`không có đồ mặc: ${n}`); (c.gear[n] ||= PROP[n](c.k, c)).forEach(bat); }
}
const sky = (n, c) => skies[n] = skies[n] || tex(4, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h * .7); q.addColorStop(0, c[0]); q.addColorStop(1, c[1]); g.fillStyle = q; g.fillRect(0, 0, w, h); });
const germs = [...Array(6).keys()].map(i => { const g = makeGerm(i); g.visible = false; scene.add(g); return g; });
const bubs = [...Array(26).keys()].map(i => { const o = bubble([0, 0, 0], .07 + .16 * rnd(i) ** 2); scene.add(o); return o; });
const conf = [...Array(46).keys()].map(i => { const c = mat(['#ffd23f', '#ff6f8d', '#5cc4ff', '#7fdc7a', '#c58bf2'][i % 5], .45), o = i % 3 ? ball(c, [0, 0, 0], [.07, .1, .02]) : star(c, [0, 0, 0], .11); o.castShadow = false; scene.add(o); return o; });

const vun = grp(...[...Array(16).keys()].map(i => ball(mat(i % 3 ? '#e9ab5c' : '#6b3f27', .7), [0, 0, 0], .04))); vun.visible = false; scene.add(vun); const vunMau = {};
const bunv = grp(...[...Array(18).keys()].map(i => ball(mat('#8a5a34', .35), [0, 0, 0], .06))); bunv.visible = false; scene.add(bunv);
const wt = mat('#8fdcff', .05, { transparent: true, opacity: .6 }), tia = grp(ball(wt, [0, .4, 0], [.035, .42, .035]), ...[...Array(14).keys()].map(() => ball(mat('#cdf0ff', .05), [0, 0, 0], .022))); tia.visible = false; scene.add(tia);
const sen = grp(cyl(mat('#d7dee8', .2, { metalness: .5 }), [0, .34, 0], [.05, .6, .05]), cyl(mat('#ff8fb8', .25), [0, 0, 0], [.3, .12, .3]), cyl(mat('#ffffff', .3), [0, -.07, 0], [.27, .03, .27])); sen.visible = false; scene.add(sen);
const giot = [...Array(70).keys()].map(() => { const o = ball(mat('#8fd6ff', .05, { emissive: '#3a9fd6', emissiveIntensity: .25 }), [0, 0, 0], [.022, .06, .022]); o.castShadow = false; o.visible = false; scene.add(o); return o; });
const khanT = PROP.khan(); khanT.visible = false; scene.add(khanT);
const heart = (() => { const h = new THREE.Shape(); h.moveTo(0, -1); h.bezierCurveTo(-1.6, .1, -.9, 1.3, 0, .45); h.bezierCurveTo(.9, 1.3, 1.6, .1, 0, -1); return new THREE.ExtrudeGeometry(h, { depth: .25, bevelEnabled: true, bevelSize: .15, bevelThickness: .15 }); })();
const tims = [...Array(9).keys()].map(i => { const o = new THREE.Mesh(heart, mat(i % 2 ? '#ff5f86' : '#ff8fb8', .35)); o.visible = false; scene.add(o); return o; });
const saos = [...Array(4).keys()].map(i => { const o = star(mat(i % 2 ? '#ffd23f' : '#ffec80', .4), [0, 0, 0], .17); o.visible = false; scene.add(o); return o; });
for (const o of saos) o.traverse(m => m.castShadow = false);   // sao bay quanh đầu không in bóng lên mặt
// đồ chơi đi theo tay: vat: [{do, o}] cầm hai tay (tay: 0|1 thì một tay), {do, tu, den, at: [u0, u1], cao} chuyền cho bạn, {do, o, nay: true} nảy xuống đất
const toys = {}, tower = [...Array(8).keys()].map(i => { const o = PROP.khoi(i); o.visible = false; scene.add(o); return o; });
for (const o of tower) o.traverse(m => m.castShadow = false);   // khối đang rơi không in bóng lên mặt
function handAt(who, tay, co) {
  const c = chars[who]; if (!c) throw new Error(`vat: '${who}' không có trong cast`);
  const a = c.arms[0].hand.getWorldPosition(new THREE.Vector3()), z = c.arms[1].hand.getWorldPosition(new THREE.Vector3());
  if (tay === 0 || tay === 1) return (tay ? z : a).add(new THREE.Vector3(0, .17 * c.k.s * co, .08));
  return a.add(z).multiplyScalar(.5).add(new THREE.Vector3(0, .03, .08));
}
function playthings(L, t, b) {
  for (const k in toys) toys[k].visible = false;
  const u = (t - L.start) / (L.end - L.start);
  (L.vat || []).forEach((v, i) => {
    if (!PROP[v.do]) throw new Error(`không có đồ chơi: ${v.do}`);
    const co = v.co ?? (v.do === 'bong' ? 1.15 : 1.1), k = v.do + i, o = toys[k] = toys[k] || (scene.add(PROP[v.do]()), scene.children.at(-1)); o.visible = true; o.scale.setScalar(co); o.rotation.set(0, 0, 0);
    if (v.tu) {
      const [p, q] = v.at || [.2, .75], e = ease((u - p) / (q - p)), A = handAt(v.tu, v.tay, co), B = handAt(v.den, v.tay_den ?? v.tay, co);
      o.position.lerpVectors(A, B, e); o.position.y += sin(e * PI) * (v.cao ?? .7); o.position.z += sin(e * PI) * .25; o.rotation.z = -e * TAU * (B.x > A.x ? 1 : -1);
    } else if (v.nay) { const h = handAt(v.o, v.tay, co), r = .26 * co; o.position.set(h.x, lerp(r, h.y - .02, abs(Math.cos(b * PI))), h.z + .12); o.rotation.z = b * 1.6; }
    else o.position.copy(handAt(v.o, v.tay, co));
    o.position.y += v.dy || 0;
    if (v.len) { const e = min(1, max(0, b - L.b0) / 1.4), q = ease(e); o.position.y += .3 * sin(e * PI); o.position.z += .16; o.scale.setScalar(co * (.05 + .95 * q)); o.rotation.y = (1 - q) * TAU + .3 * sin(b * PI / 2); o.rotation.z = .12 * sin(b * PI); if (v.tung) o.position.y += .26 * abs(sin(b * PI / 2)) * q; }   // đồ chơi vọt lên từ bọt
  });
  // tháp khối: thap: n hoặc [đầu, cuối]; khối mới rơi từ trên xuống
  const n = L.thap == null ? 0 : Array.isArray(L.thap) ? lerp(L.thap[0], L.thap[1], max(0, min(1, u * 1.25))) : L.thap;
  tower.forEach((o, i) => { o.visible = i < Math.ceil(n - 1e-6); if (!o.visible) return; const e = i + 1 > n ? ease(n - i) : 1; o.position.set((L.thap_x ?? 0) + (i % 2 ? .025 : -.02), .2 + i * .37 + (1 - e) * 1.1, L.thap_z ?? 1.15); o.rotation.set(0, (i % 3 - 1) * .14, 0); });
}
const val = (v, who, u, d = 0) => { if (v && typeof v === 'object' && !Array.isArray(v)) v = v[who]; if (v == null) return d; return Array.isArray(v) ? lerp(v[0], v[1], ease(u)) : v; };   // số | [đầu, cuối] | {nhân vật: ...}
function layout(L) {
  const n = L.cast.length, gap = n > 3 ? 1.95 : n === 3 ? 2.15 : 2.3;
  if (L.x) return L.x;
  if (L.bg === 'phong_tam' && L.bon !== false) return L.cast.map((_, i) => i ? (i % 2 ? 1 : -1) * 2.15 * Math.ceil(i / 2) : 0);  // người đầu tiên đứng ở chậu rửa
  return L.cast.map((_, i) => (i - (n - 1) / 2) * gap);
}
function pose3d(L, t, b) {
  const set = getSet(L.bg), u = (t - L.start) / (L.end - L.start), b0 = b - L.b0, xs = layout(L);
  for (const k in sets) sets[k].g.visible = sets[k] === set;
  for (const k in chars) chars[k].root.visible = false;
  for (const k in held) held[k].visible = false;
  set.tick(b, L); scene.background = sky(L.bg, set.sky);
  const w = L.words.find(w => t >= w[1] - .03 && t < w[2]), sing = w ? viseme(w[0], max(0, min(.999, (t - w[1]) / max(.12, w[2] - w[1])))) : null, singers = L.hat || (L.kind === 'dk' || L.kind === 'outro' ? L.cast : [L.cast[0]]);
  L.cast.forEach((who, i) => {
    const c = getChar(who), acts = L.seq ? [L.seq[Math.floor(max(0, b0) / 2) % L.seq.length]] : L.act; c.root.visible = true; let x = xs[i], act = acts[i % acts.length], y = set.y || 0, turn = L.turn?.[who] ?? (L.cast.length === 2 && !(L.bg === 'phong_tam' && L.bon !== false && !i) ? -Math.sign(x || -xs[1]) * .3 : -x * .05);
    if (L.vao === who) { const e = min(1, b0 / 3); if (e < 1) { x += (x >= 0 ? 1 : -1) * 4.2 * (1 - ease(e)); y += .16 * abs(sin(b0 * PI * 1.5)); turn = (x >= 0 ? -1 : 1) * .9 * (1 - e * .6); act = 'vay'; } }
    if (L.di?.[who]) { const d = L.di[who], p = max(0, min(.999, u)) * (d.length - 1), n = Math.floor(p), v = d[n + 1] - d[n]; x = lerp(d[n], d[n + 1], ease(p - n)); turn = Math.sign(v) * .7 * min(1, 4 * min(p - n, 1 - p + n)); }   // chạy qua các điểm
    const no = L.troi && !i ? min(1, max(0, b0) / 1.5) : 1, phong = .28 + .72 * ease(no) + .1 * sin(no * PI) * no; if (no < 1) y += .5 * (1 - ease(no)); c.root.scale.setScalar(c.k.s * phong);   // bật lên từ trong bọt, to dần
    c.root.position.set(x, y + (L.ha?.[who] ?? 0), L.z?.[who] ?? (L.cast.length > 3 && i % 2 ? -.5 : !i && c.k.s > 1 && L.bg === 'phong_tam' && L.bon !== false ? -.16 : 0));
    poseChar(c, act, b, u, { mouth: singers.includes(who) ? sing : null, alt: L.cast.length > 2 ? i % 2 : 0, dirt: val(L.dirt, who, u), foam: val(L.foam, who, u), bot: val(L.bot, who, u), lam: val(L.lam, who, u), goi: val(L.goi, who, u), rau: val(L.rau, who, u), tran: !!L.tam && L.tam !== 'trong' && !i, khan: !!L.khan_quan && !i, face: typeof L.face === 'string' ? L.face : L.face?.[who], turn, cry: L.khoc === who, hands: L.tay_to, scrape: val(L.dau, who, u), bang: val(L.bang, who, u), gaze: L.your_turn ? [0, 0] : undefined });
    if (c.gear || L.mac?.[who]) wear(c, L.mac?.[who]);
    const hp = typeof L.hold === 'string' ? (i ? null : L.hold) : L.hold?.[who];
    if (hp) {
      if (!PROP[hp]) throw new Error(`không có đạo cụ: ${hp}`);
      const k = who + hp, o = held[k] = held[k] || scene.add(PROP[hp](CAST[who])) && scene.children.at(-1), h = c.arms[1].hand; o.visible = true; c.root.updateMatrixWorld(true);
      if (hp === 'sach') { const a = c.arms[0].hand.getWorldPosition(new THREE.Vector3()); h.getWorldPosition(o.position).add(a).multiplyScalar(.5); o.position.y += .1; o.position.z += .08; o.scale.setScalar(.95 * c.k.s); o.rotation.set(-.25, 0, .02 * sin(b * PI / 2)); }
      else if (hp === 'ban_chai') {
        const hand = h.getWorldPosition(new THREE.Vector3()); o.scale.setScalar(c.k.s * 1.2);
        if (c.brush) { c.mouthPt.getWorldPosition(o.position).add(new THREE.Vector3(c.brush[0] * c.k.s, c.brush[1] * c.k.s, .1 * c.k.s)); o.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), hand.sub(o.position).normalize()); }
        else { o.position.copy(hand).add(new THREE.Vector3(0, .5 * c.k.s, .12)); o.rotation.set(0, 0, -PI / 2); }
      } else if (hp === 'khan') { const a = c.arms[0].hand.getWorldPosition(new THREE.Vector3()); h.getWorldPosition(o.position).add(a).multiplyScalar(.5); o.position.y -= .02; o.position.z += .1; o.scale.setScalar(.95 * c.k.s); o.rotation.set(-.15, .15 * sin(b * TAU), .12 * sin(b * TAU)); }
      else if (hp === 'du') { h.getWorldPosition(o.position); o.scale.setScalar(c.k.s); o.rotation.set(0, 0, -.2 + .06 * sin(b * PI / 2)); }   // ô cầm thẳng đứng
      else if (hp === 'mut') { o.position.copy(h.localToWorld(new THREE.Vector3(0, .03, .13))); h.getWorldQuaternion(o.quaternion); o.scale.setScalar(.95 * c.k.s); }   // áp sát lòng bàn tay
      else { if (hp === 'chuoi_boc') h.getWorldPosition(o.position).add(new THREE.Vector3(0, .13 * c.k.s, .1)); else o.position.copy(h.localToWorld(new THREE.Vector3(0, .13, .12))); if (hp === 'banh') o.position.z += .06; o.scale.setScalar(.95 * c.k.s * (/^(ca_rot|ca_chua|bong_cai|bap)$/.test(hp) ? 1.3 : 1)); o.rotation.set(hp === 'chuoi_boc' ? -.25 : 0, 0, hp === 'chuoi_boc' ? 0 : .5 + .1 * sin(b * PI)); }
      if (hp === 'ca_rot') { o.position.copy(h.localToWorld(new THREE.Vector3(0, .03, .13))); o.rotation.set(0, 0, PI - .45); }   // cắn đầu nhọn, lá quay xuống
    }
  });
  if (L.vat || L.thap != null) for (const who of L.cast) chars[who].root.updateMatrixWorld(true);
  playthings(L, t, b);
  // vi trùng bám quanh tay nhân vật đầu, hoặc trôi đi theo nước
  const n = L.trung || 0, c0 = chars[L.cast[0]]; c0.root.updateMatrixWorld(true);
  const atMouth = L.trung_o === 'mieng', mo = atMouth ? c0.mouthPt.getWorldPosition(new THREE.Vector3()) : null;   // vi trùng đường quanh miệng
  germs.forEach((g, i) => {
    g.visible = i < n; if (!g.visible) return; g.panic(!!L.trung_troi);
    const h = atMouth ? mo.clone().add(new THREE.Vector3((i % 2 ? .46 : -.46) * c0.k.s, (-.02 + .22 * (i >> 1)) * c0.k.s, 0)) : c0.arms[i % 2].hand.getWorldPosition(new THREE.Vector3()), a = i * 2.3 + b * .4, hop = .1 * abs(sin(b * PI + i));
    if (L.trung_troi) { const v = max(0, u * 1.7 - i * .1); g.position.set(h.x + (i % 2 ? 1 : -1) * (.3 + v * 1.8), h.y + .1 + v * 1.1 - v * v * 1.7, h.z + .1 + .1 * i % .3); g.scale.setScalar(max(.01, 1 - max(0, v - .7) * 1.6) * .85); g.rotation.z = v * 5 * (i % 2 ? -1 : 1); g.visible = v < 1.3; }
    else { g.position.set(h.x + (i % 2 ? 1 : -1) * (.24 + .13 * (i >> 1)) * c0.k.s, h.y + .22 * sin(a) + hop, h.z + .22 + .05 * cos(a)); g.scale.setScalar(.75 * ease(b0 * 1.5 - i * .3) + .001); g.rotation.set(0, 0, .25 * sin(b * PI + i)); }
  });
  const fx = L.fx || [];
  // vòi sen xối nước lên đầu nhân vật đầu (câu có "sen": true)
  { const x = c0.root.position.x, top = 3.02 * c0.k.s; sen.visible = !!L.sen; sen.position.set(x + .06 * sin(b * PI / 2), top, .55); sen.rotation.z = .08 * sin(b * PI / 2);
    const te = fx.includes('te'), lac = fx.includes('lac'), S0 = c0.k.s;
    giot.forEach((o, i) => { o.visible = !!L.sen || te || lac; o.scale.set(.022, .06, .022); const v = (b * (L.sen ? 1.1 : te ? .5 : 1) + rnd(i + 90) * (te ? .12 : 1)) % 1, a = rnd(i + 91) * TAU, r = sqrt(rnd(i + 92)), q = i % 2 ? 1 : -1;
      if (L.sen) o.position.set(x + cos(a) * r * (.25 + .7 * v), top - .12 - 2.3 * v * v - .2 * v, .55 + sin(a) * r * (.25 + .5 * v));
      else if (te) { o.position.set(x + q * (.75 + (.2 + 1.3 * r) * v) * S0, 1 + (3 + 2.6 * rnd(i + 93)) * v - 5.2 * v * v, .5 + .9 * sin(a) * v); o.scale.setScalar(.03 + .035 * rnd(i + 94)); }   // té nước theo nhịp
      else { o.position.set(x + cos(a) * (.8 + 2.4 * v) * S0, (2 + sin(a) * (.5 + 1.3 * v)) * S0 - 1.2 * v * v, .5 + 2.2 * r * v); o.scale.setScalar(.03 + .035 * rnd(i + 94)); } }); }
  if (fx.includes('vun_banh')) { c0.mouthPt.getWorldPosition(vun.position); vun.visible = true; vun.children.forEach((o, i) => { o.material = vunMau[L.vun_mau || (i % 3 ? '#e9ab5c' : '#6b3f27')] ||= mat(L.vun_mau || (i % 3 ? '#e9ab5c' : '#6b3f27'), .7); const v = (b / 2 + rnd(i) * .15) % 1, a = rnd(i + 5) * TAU; o.position.set(cos(a) * (.2 + .9 * v), sin(a) * .5 * v - 1.1 * v * v, .12 + .2 * rnd(i + 9)); o.scale.setScalar((.03 + .03 * rnd(i + 2)) * max(.05, 1 - v)); }); } else vun.visible = false;   // vụn bánh bắn ra
  if (fx.includes('vun_bun')) { bunv.visible = true; c0.arms[0].hand.getWorldPosition(bunv.position); bunv.position.x = c0.root.position.x; bunv.children.forEach((o, i) => { const v = (b / 2 + rnd(i) * .12) % 1, s = i % 2 ? 1 : -1; o.position.set(s * (.35 + 1.4 * v * (.4 + rnd(i + 5))), 1.5 * v * (.3 + rnd(i + 8)) - 1.5 * v * v, .2 + .3 * rnd(i + 9)); o.scale.setScalar(.035 * (.6 + rnd(i + 2)) * max(.05, 1 - v)); }); } else bunv.visible = false;   // bùn bắn ra
  const tayP = () => c0.arms[1].hand.getWorldPosition(new THREE.Vector3());   // bàn tay phải của người đầu
  tia.visible = !!L.nuoc_tay; if (tia.visible) { tia.position.copy(tayP()).add(new THREE.Vector3(0, .12, .12)); tia.children[0].scale.x = tia.children[0].scale.z = .035 * (1 + .2 * sin(b * 40)); tia.children.slice(1).forEach((o, i) => { const v = (b * 1.5 + rnd(i)) % 1, q = i % 2 ? 1 : -1; o.position.set(q * v * (.12 + .3 * rnd(i + 4)), .1 + .35 * v - .8 * v * v, .05 * rnd(i + 8)); }); }
  khanT.visible = !!L.khan_tham; if (khanT.visible) { khanT.position.copy(tayP()).add(new THREE.Vector3(-.06, .2 + .24 * abs(sin(b * PI)), .14)); khanT.scale.setScalar(.6 * c0.k.s); khanT.rotation.set(-.3, 0, .2 * sin(b * PI)); }
  tims.forEach((o, i) => { o.visible = fx.includes('tim'); if (!o.visible) return; const v = (b * .22 + rnd(i + 70)) % 1, p = tayP(); o.position.set(c0.root.position.x + (i % 2 ? 1 : -1) * (.75 + .6 * rnd(i + 71)) * c0.k.s, p.y + .1 + 1.3 * v, p.z); o.scale.setScalar(.085 * ease(v * 4) * (1 - ease((v - .7) / .3)) + .001); o.rotation.set(0, .5 * sin(b + i), .2 * sin(b * PI + i)); });
  saos.forEach((o, i) => { const u = (t - L.start) / (L.end - L.start); o.visible = fx.includes('sao') && u > .32; if (!o.visible) return; const a = b * PI + i * TAU / 4, h = c0.mouthPt.getWorldPosition(new THREE.Vector3()); o.position.set(h.x + .85 * c0.k.s * cos(a), h.y + .95 * c0.k.s + .12 * sin(a), h.z + .35 * sin(a)); o.rotation.set(0, 0, b + i); });   // sao quay quanh đầu khi ngã
  bubs.forEach((o, i) => { o.visible = fx.includes('bong_bong'); const v = (b * (.045 + .04 * rnd(i + 40)) + rnd(i)) % 1; o.position.set(-4.6 + 9.2 * rnd(i + 7) + .25 * sin(b * .7 + i), .3 + 5 * v, -1.2 + 2.6 * rnd(i + 19)); });
  conf.forEach((o, i) => { o.visible = fx.includes('phao_giay'); const v = (b * (.05 + .035 * rnd(i + 3)) + rnd(i + 60)) % 1; o.position.set(-5.6 + 11.2 * rnd(i + 11) + .3 * sin(b + i), 6 - 6.2 * v, -2 + 3.6 * rnd(i + 29)); o.rotation.set(b * (.6 + rnd(i)), b * .8 + i, i); });
  // máy quay
  const fi = L.focus ? L.cast.indexOf(L.focus) : -1; if (L.focus && fi < 0) throw new Error(`focus '${L.focus}' không có trong cast`);
  const one = fi >= 0 || L.cast.length === 1, k = one ? CAST[L.cast[max(0, fi)]] : { s: max(...L.cast.map(c => CAST[c].s)) }, cx = one ? xs[max(0, fi)] : (min(...xs) + max(...xs)) / 2, span = max(...xs) - min(...xs);
  const C = { toan: [max(9.6, (span + 3.5) / .93), 1.42 * k.s, 1.0], trung: [max(7.1 * k.s, one ? 0 : (span + 2.7) / .93), 1.42 * k.s, .6], can: [5.6 * k.s, 1.62 * k.s, .3], tay: [4.6 * k.s, 1.4 * k.s, .8 * k.s], mat: [4 * k.s, 1.72 * k.s, .1], tren: [6.6 * k.s, 1.25 * k.s, 3.7], thap: [5.6 * k.s, 1.7 * k.s, -.75], cheo: [5.7 * k.s, 1.6 * k.s, .7], cheo2: [6.2 * k.s, 1.5 * k.s, .5] }[L.cam];
  if (!C) throw new Error(`không có cam: ${L.cam}`);
  // năm kiểu máy thay phiên nhau: tiến vào, lùi ra, lượn trái, lượn phải, hạ từ trên cao; cộng nhịp thở rất nhẹ
  const [d0, ly0, up] = C, e = ease(u), kind = L.i % 5, close = L.cam === 'tay' || L.cam === 'mat' ? .5 : 1, ly = ly0 + (L.card && !L.card_low ? (L.card_mau ? .3 : .95) : 0) + ((L.xa || 1) - 1) * d0 * .268, y0 = set.y || 0, q = (e - .5) * close;
  const goc = { cheo: .5, cheo2: -.5 }[L.cam] || 0, d = d0 * (1 + [-.09, .08, -.03, -.03, -.05][kind] * q) * (L.xa || 1), ang = goc + [.015, -.015, .17, -.17, .03][kind] * q + .006 * sin(b * PI / 8), h = up + [0, .1, 0, 0, -.7][kind] * q + .02 * sin(b * PI / 4);
  if (DOC) {   // khung dọc hẹp ngang: chọn khoảng cách theo bề ngang cần thấy (đè bằng L.doc = {cx, rong})
    const S = max(...L.cast.map(c => CAST[c].s)), gan = ['can', 'mat', 'tay'].includes(L.cam), rong = L.doc?.rong ?? (one ? (gan ? 2.5 : 3.0) * S : span + (gan ? 2.2 : 2.6) * S);
    const x = L.doc?.cx ?? cx, D = rong / (2 * Math.tan(cam.fov * PI / 360) * W / H) * (d / d0), giua = 1.45 * S;
    cam.position.set(x + sin(ang) * D, giua + D * h / d0 + y0, cos(ang) * D); cam.lookAt(x, giua + y0, 0);
  } else { cam.position.set(cx + sin(ang) * d, ly + h + y0, cos(ang) * d); cam.lookAt(cx, ly - .045 * d0 + y0, 0); } cam.rotateZ(.004 * sin(b * PI / 4));
  sun.target.position.set(cx, 1, 0); sun.position.set(cx + 4.5, 9, 7);
}

// ---------- chữ ----------
const cv = document.querySelector('canvas'), g = cv.getContext('2d'); cv.width = Math.round(W * Q); cv.height = Math.round(H * Q); g.scale(Q, Q);
const F = s => `800 ${s}px Baloo`;
const text = (s, x, y, size, fill, stroke, w = size * .22) => { g.font = F(size); g.lineJoin = 'round'; if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y); };
const PAL = { doan: '#ffd23f', dk: '#ff8fc0', outro: '#8be8ff', intro: '#ffd23f' };
function subtitle(L, t) {
  if (!L.words.length || t < L.start) return;
  let size = 88; g.font = F(size); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  let sp = size * .27, ws = L.words.map(w => g.measureText(w[0]).width), tot = ws.reduce((a, c) => a + c, 0) + sp * (ws.length - 1);
  if (tot > 1640) { const q = 1640 / tot; size *= q; sp *= q; tot = 1640; ws = ws.map(w => w * q); }
  const y = 994, x0 = (W - tot) / 2;
  const each = fn => { let x = x0; L.words.forEach((w, i) => { fn(w, i, x); x += ws[i] + sp; }); };
  const draw = (w, i, x, pass) => { const on = t >= w[1], hot = on && t < w[2] + .08, p = hot ? sin(min(1, (t - w[1]) / max(.15, w[2] - w[1])) * PI) : 0; g.save(); g.translate(x + ws[i] / 2, y - 16 * p); g.scale(1 + .12 * p, 1 + .12 * p); g.font = F(size); g.textAlign = 'center'; g.lineJoin = 'round'; if (pass) { g.fillStyle = on ? PAL[L.kind] || '#ffd23f' : '#fff'; g.fillText(w[0], 0, 0); } else { g.lineWidth = size * .3; g.strokeStyle = '#3b2a6b'; g.strokeText(w[0], 0, 0); } g.restore(); };
  each((w, i, x) => draw(w, i, x, 0)); each((w, i, x) => draw(w, i, x, 1));
}
const LOGO = new Image(); LOGO.src = '/logo.png'; await LOGO.decode().catch(() => {});
function overlay(T, L, t, b) {
  const co = LOGO.width && T.logo === 'Boo Boo & Friends';
  if (co) { const w = 285; g.imageSmoothingQuality = 'high'; g.drawImage(LOGO, 26, 18, w, w * LOGO.height / LOGO.width); }   // logo hình ở góc trái
  else if (T.logo) { g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.globalAlpha = .92; text(T.logo, W - 48, 84, 44, '#fff', '#3b2a6b', 12); g.globalAlpha = 1; }
  if (L.buoc) { // số bước to để bé đếm theo
    const p = min(1, (t - L.start) / .35), s = p < 1 ? 1 + .35 * sin(p * PI) : 1 + .03 * sin(b * PI); g.save(); g.translate(co ? W - 150 : 150, 150); g.scale(s * ease(p * 2), s * ease(p * 2));
    g.beginPath(); g.arc(0, 0, 88, 0, TAU); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(0, 0, 74, 0, TAU); g.fillStyle = ['#ff6f8d', '#ff9f43', '#3dbb6c', '#3aa0f2', '#9b6bf0', '#ff6f8d'][(L.buoc - 1) % 6]; g.fill();
    g.textAlign = 'center'; text(String(L.buoc), 0, 38, 112, '#fff'); g.restore();
  }
  if (L.card) { const e = t - L.start, a = ease(e / .5) * ease((L.end - t) / .35), ws = L.card.split('\n'); ws.forEach((s, k) => { g.save(); g.translate(W / 2, (L.card_low ? 850 : 205) + k * (L.card_low ? 130 : 150) - 30 * (1 - a) + 6 * sin(b * PI / 2 + k)); g.scale(.6 + .4 * a, .6 + .4 * a); g.globalAlpha = a; g.textAlign = 'center'; g.shadowColor = 'rgba(59,42,107,.35)'; g.shadowOffsetY = 10; text(s, 0, 0, k ? 118 : 150, '#fff', '#fff', 62); g.shadowColor = 'transparent'; text(s, 0, 0, k ? 118 : 150, L.card_mau || (k ? '#ff6f8d' : '#ffb400'), L.card_mau ? '#3b2a6b' : k ? '#8a1f4d' : '#8a3d00', 26); g.fillStyle = L.card_mau || (k ? '#ff7f9d' : '#ffc929'); g.fillText(s, 0, 0); g.restore(); }); }
  if (L.your_turn) { // tới lượt bé: chữ to nảy theo nhịp, hàng chấm đếm phách
    const e = ease((t - L.start) / .3), s = e * (1 + .05 * sin(b * PI)), N = L.beats || 8, k = Math.floor(max(0, (t - L.start) / (L.end - L.start)) * N);
    g.save(); g.translate(W / 2, 150); g.scale(s + .001, s + .001); g.textAlign = 'center'; g.font = F(150); text(L.your_turn, 0, 40, min(150, 150 * 1150 / g.measureText(L.your_turn).width), '#ffd23f', '#3b2a6b', 34); g.restore();
    for (let i = 0; i < N; i++) { g.beginPath(); g.arc(W / 2 + (i - (N - 1) / 2) * 90, 990, i <= k ? 30 : 22, 0, TAU); g.fillStyle = i <= k ? '#ff6f8d' : '#ffffff'; g.fill(); g.lineWidth = 8; g.strokeStyle = '#3b2a6b'; g.stroke(); }
  }
  if (L.dem) { // đếm số: số to nảy ra đúng lúc hát tới chữ số đó
    const so = w => ({ one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 })[w[0].toLowerCase().replace(/[^a-z]/g, '')];
    const w = L.words.findLast(w => so(w) && t >= w[1] - .04);
    if (w) { const p = min(1, (t - w[1] + .04) / .22), s = 1 + .4 * sin(p * PI); g.save(); g.translate(W - 190, 180); g.scale(s, s);
      g.beginPath(); g.arc(0, 0, 122, 0, TAU); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(0, 0, 104, 0, TAU); g.fillStyle = ['#ff6f8d', '#ff9f43', '#3dbb6c', '#3aa0f2', '#9b6bf0'][(so(w) - 1) % 5]; g.fill();
      g.textAlign = 'center'; g.textBaseline = 'alphabetic'; text(String(so(w)), 0, 56, 160, '#fff'); g.restore(); }
  }
  subtitle(L, t);
}
// ---------- chữ khung dọc (Shorts): chữ mở đầu trên cùng, phụ đề nằm trên vùng nút của YouTube ----------
function wrap(words, size, maxW) {   // chia chữ thành các dòng không rộng quá maxW
  g.font = F(size); const sp = size * .27, rows = [[]]; let w = 0;
  words.forEach((t, i) => { const m = g.measureText(t).width; if (w + m > maxW && rows.at(-1).length) { rows.push([]); w = 0; } rows.at(-1).push({ t, i, w: m }); w += m + sp; });
  return { rows, sp };
}
const big = (s, y, size, fill, pop = 1, maxW = 960) => { g.save(); g.translate(W / 2, y); g.scale(pop, pop); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = F(size); const z = min(size, size * maxW / g.measureText(s).width); text(s, 0, 0, z, fill, '#3b2a6b', z * .26); text(s, 0, 0, z, fill, '#fff', z * .09); g.restore(); };
function overlayDoc(T, L, t, b) {
  if (LOGO.width) { const w = 250; g.drawImage(LOGO, (W - w) / 2, 36, w, w * LOGO.height / LOGO.width); }
  const e = t - T.short.a, cuoi = T.short.z - t < 3;
  const lines = (cuoi ? T.short.full : T.short.hook).split('\n'), pop = ease((cuoi ? 3 - (T.short.z - t) : e) / .35);
  lines.forEach((s, k) => big(s, 290 + k * 112, cuoi && !k ? 70 : 104, k ? '#ff6f8d' : '#ffd23f', .2 + .8 * pop));
  if (cuoi) { g.save(); g.translate(150, 1760 + 12 * sin(b * PI)); g.beginPath(); g.moveTo(0, 46); g.lineTo(-52, -20); g.lineTo(-20, -20); g.lineTo(-20, -70); g.lineTo(20, -70); g.lineTo(20, -20); g.lineTo(52, -20); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = '#3b2a6b'; g.stroke(); g.fillStyle = '#ffd23f'; g.fill(); g.restore(); }   // mũi tên chỉ chỗ "video liên quan"
  const y2 = 290 + lines.length * 112 + 70;
  if (L.card && !L.card_low) big(L.card.replace('\n', ' '), y2, 110, L.card_mau || '#ffd23f');
  if (L.your_turn) { big(L.your_turn, y2, 100, '#ffd23f', 1 + .05 * sin(b * PI)); const N = L.beats || 8, k = Math.floor(max(0, (t - L.start) / (L.end - L.start)) * N);
    for (let i = 0; i < N; i++) { g.beginPath(); g.arc(W / 2 + (i - (N - 1) / 2) * 88, 1520, i <= k ? 30 : 22, 0, TAU); g.fillStyle = i <= k ? '#ff6f8d' : '#ffffff'; g.fill(); g.lineWidth = 8; g.strokeStyle = '#3b2a6b'; g.stroke(); } }
  if (L.dem) { const so = w => ({ one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 })[w[0].toLowerCase().replace(/[^a-z]/g, '')]; const w = L.words.findLast(w => so(w) && t >= w[1] - .04);
    if (w) { const s = 1 + .4 * sin(min(1, (t - w[1] + .04) / .22) * PI); g.save(); g.translate(W / 2, y2 + 20); g.scale(s, s); g.beginPath(); g.arc(0, 0, 100, 0, TAU); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(0, 0, 84, 0, TAU); g.fillStyle = ['#ff6f8d', '#ff9f43', '#3dbb6c', '#3aa0f2', '#9b6bf0'][(so(w) - 1) % 5]; g.fill(); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; text(String(so(w)), 0, 46, 130, '#fff'); g.restore(); } }
  if (!L.words.length || t < L.start) return;
  const size = 90, { rows, sp } = wrap(L.words.map(w => w[0]), size, 900); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  rows.forEach((row, r) => { let x = (W - row.reduce((a, c) => a + c.w, 0) - sp * (row.length - 1)) / 2; const y = 1470 - (rows.length - 1) * 55 + r * 112;
    for (const it of row) { const w = L.words[it.i], on = t >= w[1], hot = on && t < w[2] + .08, p = hot ? sin(min(1, (t - w[1]) / max(.15, w[2] - w[1])) * PI) : 0; g.save(); g.translate(x + it.w / 2, y - 14 * p); g.scale(1 + .1 * p, 1 + .1 * p); g.textAlign = 'center'; text(it.t, 0, 0, size, on ? PAL[L.kind] || '#ffd23f' : '#ffffff', '#3b2a6b', 24); g.restore(); x += it.w + sp; } });
}
function iris(q, c) { // chuyển cảnh: vòng tròn khép/mở; q = 0 kín, 1 mở hết
  if (q >= 1) return; const r = 1150 * ease(q); g.fillStyle = c; g.beginPath(); g.rect(0, 0, W, H); g.arc(W / 2, H * .46, r, 0, TAU, true); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 22; g.beginPath(); g.arc(W / 2, H * .46, r, 0, TAU); g.stroke();
}
let ready;
const nhip = (T, t) => { // số phách tại giây t; bài hát thật thì bám từng phách đo được, không tính đều theo bpm
  const B = T.beats; if (!B) return (t - T.offset) * T.bpm / 60;
  let a = 0, z = B.length - 1; while (z - a > 1) { const m = (a + z) >> 1; if (B[m] <= t) a = m; else z = m; }
  return a + (t - B[a]) / (B[z] - B[a]);
};
function prep(T) { if (ready === T) return; ready = T; T.lines.forEach((L, i) => { L.i = i; L.b0 = nhip(T, L.start); }); }
window.frame = (T, t, q = .93) => {
  prep(T); const i = max(0, T.lines.findLastIndex(L => t >= L.start)), L = T.lines[i], next = T.lines[i + 1], b = nhip(T, t);
  try { pose3d(L, t, b); } catch (e) { throw new Error(`đoạn '${L.section}', câu '${L.text}': ${e.message}`); }
  draw(); g.imageSmoothingQuality = 'high'; g.drawImage(gl.domElement, 0, 0, W, H); (DOC ? overlayDoc : overlay)(T, L, t, b);
  const D = .3, o = L.wipe && t - L.start < D ? (t - L.start) / D : 1, z = next?.wipe && L.end - t < D ? (L.end - t) / D : 1;
  iris(min(o, z), PAL[(z < 1 ? next : L).kind] || '#ffd23f'); return cv.toDataURL('image/jpeg', q);
};
window.thumb = T => { // nhân vật to bên phải, chữ to bên trái
  const c = { bg: 'phong_tam', cast: ['nghe'], act: ['nhin_tay'], cam: 'can', text: '', ...T.thumbnail }; c.act = [c.act].flat();
  const L = { words: [], kind: 'doan', start: 0, end: 4, i: 0, b0: 0, section: 'thumbnail', ...c }; pose3d(L, 2, c.beat ?? 2.3);
  cam.setViewOffset(W, H, c.dx ?? -330, c.dy ?? -70, W, H); draw(); cam.clearViewOffset(); g.drawImage(gl.domElement, 0, 0, W, H);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const ws = c.text.split('\n'); ws.forEach((s, k) => { let z = 300; g.font = F(z); z = min(z, z * 900 / g.measureText(s).width); const y = H / 2 + 100 + (k - (ws.length - 1) / 2) * 300; text(s, 80, y, z, '#fff', '#fff', z * .42); text(s, 80, y, z, k % 2 ? '#ff5f86' : '#ffc929', '#3b2a6b', z * .2); });
  return cv.toDataURL('image/jpeg', .95);
};
// đầu nhân vật tách nền: chụp trên nền đen rồi nền trắng, chỗ khác nhau là chỗ trong suốt
window.logo = (who = 'nghe', act = 'vay') => {
  pose3d({ words: [], kind: 'doan', start: 0, end: 4, i: 0, b0: 0, section: 'logo', bg: 'san_khau', cast: [who], act: [act], cam: 'mat', text: '', face: 'cuoi' }, 2, 2);
  const an = scene.children.filter(o => o.visible && !o.isLight && o !== chars[who].root), nen = scene.background, c = chars[who]; an.forEach(o => o.visible = false);
  c.root.position.set(0, 0, 0); c.root.rotation.set(0, .12, 0); poseChar(c, 'dung', 2, .5, { face: 'vui', mouth: null, gaze: [0, 0], turn: .1 });
  const an2 = []; let p = c.head; while (p !== c.root) { p.parent.children.forEach(o => { if (o !== p && o.visible) { o.visible = false; an2.push(o); } }); p = p.parent; }
  const k = c.k.s; cam.position.set(0, 1.95 * k, 5.4 * k); cam.lookAt(0, 1.95 * k, 0);
  const chup = m => { scene.background = new THREE.Color(m); draw(); const o = document.createElement('canvas'); o.width = gl.domElement.width; o.height = gl.domElement.height; const q = o.getContext('2d', { willReadFrequently: true }); q.drawImage(gl.domElement, 0, 0); return [o, q, q.getImageData(0, 0, o.width, o.height)]; };
  const [o, q, D] = chup('#000000'), T = chup('#ffffff')[2], w = o.width, h = o.height, bk = D.data, wh = T.data, nd = bk[1], nw = wh[1]; let l = w, t = h, r = 0, z = 0;
  for (let i = 0; i < bk.length; i += 4) { const a = 1 - Math.max(0, Math.min(1, (wh[i + 1] - bk[i + 1]) / 215)); if (a > .02) for (let j = 0; j < 3; j++) bk[i + j] = Math.min(255, bk[i + j] / a); bk[i + 3] = a < .04 ? 0 : a * 255; if (a > .1) { const x = (i / 4) % w, y = i / 4 / w | 0; l = min(l, x); r = max(r, x); t = min(t, y); z = max(z, y); } }
  q.putImageData(D, 0, 0); const f = document.createElement('canvas'); f.width = r - l + 1; f.height = z - t + 1; f.getContext('2d').drawImage(o, -l, -t);
  an.concat(an2).forEach(o => o.visible = true); scene.background = nen; return logo(f.toDataURL('image/png'));
};
window.names = () => ({ act: Object.keys(ACT), face: Object.keys(FACE), prop: Object.keys(PROP), bg: Object.keys(SET), cast: Object.keys(CAST) });
