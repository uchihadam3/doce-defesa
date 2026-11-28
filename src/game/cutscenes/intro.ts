/**
 * Abertura — Mundo 1: "Confeitaria da Vovó", meia-noite.
 *
 * Sem palavras: um raio de lua acorda os docinhos, os noivinhos do bolo se apaixonam e valsam
 * sob a Cereja de Ouro… até a Rainha Formigona mandar as formigas levarem a cereja — e a Canela junto.
 * O Cravo pega o buquê que ela deixou cair, pula do bolo pela primeira vez e os docinhos vão com ele.
 *
 * Tudo aqui é uma função do tempo (pose(t)); só as partículas têm estado. Isso deixa o `seek` exato.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { audio } from '../../audio';
import type { SweetId } from '../../data/defs';
import type { Stage } from '../../view/stage';
import { Fx } from '../../view/fx';
import { add, cached, canvasTex, clamp, glossy, group, lerp, MAT, R, SPH, sprite, std, TEX, V3, type Face } from '../../view/kit';
import { buildAnt, buildCake, buildSweet, zSprite, type AntModel, type Figure, type SweetModel } from '../../view/models';
import { buildQueen, setQueenSpell, waveCape, type QueenModel } from '../../view/queen';
import { bump, Director, E, env, prog, pw, pwV, snapshotStage, wob, type Cue, type Shot, type V3L } from '../cutscene';

// ───────────────────────── som ─────────────────────────
type SfxId = Parameters<typeof audio.sfx>[0];
type MusicId = Parameters<typeof audio.music>[0];
const snd = (silent: boolean, id: SfxId, o?: { vol?: number; pan?: number; pitch?: number }) => { if (!silent) try { audio.sfx(id, o); } catch { /* sem áudio */ } };
const mus = (silent: boolean, id: MusicId, fade = 1.5) => { if (!silent) try { audio.music(id, { fade }); } catch { /* sem áudio */ } };

// ───────────────────────── geografia ─────────────────────────
const TOP = 2.0; // superfície do andar de cima do bolo
const FLOOR = -7;
const WIN = { x0: -4.4, x1: 2.8, y0: 3.7, y1: 7.1, z: -5.4 };
const MOON_D = new V3(0.08, -0.62, 0.75).normalize(); // direção da luz da lua (entra pela janela)
const DOOR = { x: 15, z0: 2.7, z1: 7.3, top: 4, gap: 0.46, open: 0.62 };
const CAKE_Y = 0.36;
const NIGHT = { env: 0.06, hemi: 0.9 };
const CHERRY0: V3L = [0, 2.08, -0.32];
const C0: V3L = [-0.15, TOP, 0.1], N0: V3L = [0.15, TOP, 0.02];
const LAND: V3L = [1.0, 0, 2.05], CRAVO_F: V3L = [1.75, 0, 1.95];
const BRIG_A = new V3(4.6, 0, 1.95);

const v3 = (a: V3L) => new V3(a[0], a[1], a[2]);
const yawTo = (from: THREE.Vector3, to: THREE.Vector3) => Math.atan2(to.x - from.x, to.z - from.z);
const T0 = new V3(), T1 = new V3(), T2 = new V3(), Q0 = new THREE.Quaternion();

// ───────────────────────── rostos ─────────────────────────
interface FP { flat?: number; open?: number; lx?: number; ly?: number; scared?: number; angry?: number; happy?: number; yawn?: number; seed?: number; blink?: boolean }
function poseFace(f: Face, t: number, p: FP) {
  const open = clamp(p.open ?? 1, 0, 1), seed = p.seed ?? 0;
  let b = 0;
  if (p.blink !== false && open > 0.6) { const P = 3.2 + ((seed * 0.731) % 1) * 2.1; const ph = (t + seed * 1.37) % P; if (ph < 0.16) b = Math.sin((ph / 0.16) * Math.PI); }
  const closed = clamp(Math.max(1 - open, b), 0, 1);
  if (f.lids.length) { for (const l of f.lids) { l.visible = closed > 0.04; l.scale.y = 1.15 * Math.max(0.05, closed); } f.eyes.scale.y = 1 - Math.max(0, closed - 0.5) * 1.6; }
  else f.eyes.scale.y = 1 - closed * 0.92;
  const sc = p.scared ?? 0, hp = p.happy ?? 0, an = p.angry ?? 0;
  for (const q of f.pupils) { q.position.x = (p.lx ?? 0) * f.r * 0.28; q.position.y = (p.ly ?? 0) * f.r * 0.22; q.scale.setScalar(1 - sc * 0.38 + hp * 0.08); }
  if (f.mouth && f.mouthO) {
    const o = Math.max(p.yawn ?? 0, sc >= 0.5 ? 0.45 + (sc - 0.5) * 0.8 : 0);
    f.mouth.visible = o < 0.06; f.mouthO.visible = o >= 0.06;
    f.mouthO.scale.set(0.7 + o * 0.45, (0.55 + o * 1.1) * 1.2, 0.5);
    f.mouth.scale.set(1 + hp * 0.25, (1 - an * 1.8) * (1 + hp * 0.25) * (1 - (p.flat ?? 0) * 0.85), 1);
  }
  for (let i = 0; i < f.brows.length; i++) { const s = i ? 1 : -1; f.brows[i].rotation.z = Math.PI / 2 + s * (0.3 - an * 0.75 + sc * 0.5); f.brows[i].position.y = f.r * (1.5 + sc * 0.35); }
}

interface AntP { walk: number; ph: number; rear?: number; arms?: number; scared?: number; angry?: number; ly?: number; lx?: number; seed?: number; wiggle?: number }
function poseAnt(a: AntModel, t: number, o: AntP) {
  const rear = o.rear ?? 0, arms = o.arms ?? 0, wig = o.wiggle ?? 0, seed = o.seed ?? 0;
  for (const L of a.legs) {
    const p = o.ph + L.ph;
    L.hip.rotation.y = Math.sin(p) * 0.45 * o.walk + (L.i === 0 ? Math.sin(t * 20 + L.s) * 0.15 * arms : 0);
    L.hip.rotation.x = Math.max(0, Math.cos(p)) * 0.28 * L.s * o.walk;
    L.hip.rotation.z = L.i === 0 ? arms * 1.1 : 0;
  }
  a.body.position.y = 0.24 + Math.abs(Math.sin(o.ph)) * 0.025 * o.walk + rear * 0.07;
  a.body.rotation.z = rear * 0.55;
  a.head.rotation.z = Math.sin(t * 2.3 + seed) * 0.08 - rear * 0.25;
  for (const [i, g] of a.antennae.entries()) { g.rotation.z = Math.sin(t * (5 + wig * 9) + i + seed) * (0.25 + wig * 0.2); g.rotation.x = Math.sin(t * 3.7 + i * 2 + seed) * 0.2; }
  poseFace(a.face, t, { ly: o.ly ?? 0.3, lx: o.lx ?? 0, scared: o.scared, angry: o.angry, seed });
}

// ───────────────────────── caminhos (formigas andando no chão, paredes e no bolo) ─────────────────────────
class Path {
  pts: THREE.Vector3[]; ups: THREE.Vector3[]; dirs: THREE.Vector3[] = []; cum: number[] = [0]; total = 0;
  private up = new V3(); private fw = new V3(); private z = new V3(); private m = new THREE.Matrix4();
  constructor(pts: V3L[], ups: V3L[]) {
    this.pts = pts.map(v3); this.ups = ups.map((u) => v3(u).normalize());
    for (let i = 0; i < this.pts.length - 1; i++) { const d = new V3().subVectors(this.pts[i + 1], this.pts[i]); this.total += d.length(); this.cum.push(this.total); this.dirs.push(d.normalize()); }
  }
  at(s: number, pos: THREE.Vector3, q: THREE.Quaternion) {
    s = clamp(s, 0, this.total);
    let i = 0; while (i < this.dirs.length - 1 && s > this.cum[i + 1]) i++;
    const len = this.cum[i + 1] - this.cum[i];
    pos.lerpVectors(this.pts[i], this.pts[i + 1], len > 0 ? (s - this.cum[i]) / len : 0);
    const r = 0.1, d0 = s - this.cum[i], d1 = this.cum[i + 1] - s;
    this.up.copy(this.ups[i]); this.fw.copy(this.dirs[i]);
    if (d0 < r && i > 0) { const w = 0.5 - (0.5 * d0) / r; this.up.lerp(this.ups[i - 1], w); this.fw.lerp(this.dirs[i - 1], w); }
    else if (d1 < r && i < this.dirs.length - 1) { const w = 0.5 - (0.5 * d1) / r; this.up.lerp(this.ups[i + 1], w); this.fw.lerp(this.dirs[i + 1], w); }
    this.fw.normalize();
    this.up.addScaledVector(this.fw, -this.up.dot(this.fw)).normalize();
    this.z.crossVectors(this.fw, this.up);
    this.m.makeBasis(this.fw, this.up, this.z);
    q.setFromRotationMatrix(this.m);
    return pos;
  }
}
/** caminho subindo o bolo pelo ângulo th (x = r·cos, z = r·sen) */
function cakePath(th: number, from = 1.85) {
  const c = Math.cos(th), s = Math.sin(th);
  const P = (r: number, y: number): V3L => [r * c, y, r * s];
  const out: V3L = [c, 0, s], up: V3L = [0, 1, 0];
  const e = 0.012;
  return new Path(
    [P(from, e), P(1.47, e), P(1.47, 0.37 + e), P(1.18, 0.37 + e), P(1.18, 1.02 + e), P(0.88, 1.02 + e), P(0.88, 1.54 + e), P(0.585, 1.54 + e), P(0.585, TOP + e), P(0.4, TOP + e)],
    [up, out, up, out, up, out, up, out, up],
  );
}

// ───────────────────────── formiguinhas "baratas" (instanciadas, para a multidão) ─────────────────────────
function liteAntGeo(pose: number) {
  const parts: THREE.BufferGeometry[] = [];
  const sph = new THREE.SphereGeometry(1, 10, 8), cyl = new THREE.CylinderGeometry(1, 1, 1, 5, 1);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  const put = (g: THREE.BufferGeometry, color: number, p: THREE.Vector3, s: V3L, rq?: THREE.Quaternion) => {
    const k = g.clone(); k.deleteAttribute('uv');
    m.compose(p, rq ?? q.identity(), new V3(s[0], s[1], s[2])); k.applyMatrix4(m);
    c.setHex(color); const n = k.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    k.setAttribute('color', new THREE.BufferAttribute(arr, 3)); parts.push(k);
  };
  const seg = (a: THREE.Vector3, b: THREE.Vector3, r: number, color: number) => {
    const d = new V3().subVectors(b, a), len = d.length();
    put(cyl, color, a.clone().addScaledVector(d, 0.5), [r, len, r], new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()));
  };
  const B = 0x9a3a1e, D = 0x4a180c, W = 0xfff8f0, K = 0x1a0c08, s = 1.05, oy = 0.24;
  const P = (x: number, y: number, z: number) => new V3(x * s, y * s + oy, z * s);
  put(sph, B, P(-0.32, 0.04, 0), [0.208 * s, 0.168 * s, 0.173 * s]);
  put(sph, B, P(-0.14, 0.01, 0), [0.05 * s, 0.05 * s, 0.05 * s]);
  put(sph, B, P(-0.03, 0.02, 0), [0.123 * s, 0.085 * s, 0.085 * s]);
  put(sph, B, P(0.17, 0.08, 0), [0.155 * s, 0.147 * s, 0.163 * s]);
  for (const z of [-1, 1]) {
    put(sph, W, P(0.27, 0.16, z * 0.062), [0.05, 0.062, 0.05]);
    put(sph, K, P(0.31, 0.155, z * 0.062), [0.03, 0.035, 0.03]);
    const a0 = P(0.17, 0.19, z * 0.06), a1 = P(0.2, 0.29, z * 0.09), a2 = P(0.29, 0.36, z * 0.13);
    seg(a0, a1, 0.01, D); seg(a1, a2, 0.009, D); put(sph, B, a2, [0.026, 0.026, 0.026]);
  }
  [0.04, -0.03, -0.1].forEach((x, i) => {
    for (const z of [-1, 1]) {
      const a = (((i % 2 === 0) === (z > 0)) ? 1 : -1) * (pose ? 0.4 : -0.4);
      const hip = P(x, -0.01, z * 0.06);
      const rot = (v: THREE.Vector3) => v.applyAxisAngle(new V3(0, 1, 0), a);
      const knee = hip.clone().add(rot(new V3((i - 1) * -0.05, 0.08, z * 0.15).multiplyScalar(s)));
      const foot = hip.clone().add(rot(new V3((i - 1) * -0.12, -0.21, z * 0.25).multiplyScalar(s)));
      seg(hip, knee, 0.016, D); seg(knee, foot, 0.013, D);
    }
  });
  const g = mergeGeometries(parts, false)!;
  for (const p of parts) p.dispose();
  return g;
}
class Swarm {
  a: THREE.InstancedMesh; b: THREE.InstancedMesh; n = 0;
  private m = new THREE.Matrix4(); private z = new THREE.Matrix4().makeScale(0, 0, 0); private s = new V3();
  constructor(parent: THREE.Object3D, public cap: number) {
    const mat = glossy(0xffffff, 0.34, 0.9, { vertexColors: true });
    this.a = new THREE.InstancedMesh(liteAntGeo(0), mat, cap); this.b = new THREE.InstancedMesh(liteAntGeo(1), mat, cap);
    for (const im of [this.a, this.b]) { im.frustumCulled = false; im.castShadow = true; im.receiveShadow = true; im.count = 0; parent.add(im); }
  }
  begin() { this.n = 0; }
  put(pos: THREE.Vector3, q: THREE.Quaternion, scale: number, phase: number) {
    if (this.n >= this.cap) return;
    this.m.compose(pos, q, this.s.setScalar(scale));
    const A = Math.floor(phase / Math.PI) % 2 === 0;
    this.a.setMatrixAt(this.n, A ? this.m : this.z); this.b.setMatrixAt(this.n, A ? this.z : this.m);
    this.n++;
  }
  end() { this.a.count = this.b.count = this.n; this.a.instanceMatrix.needsUpdate = this.b.instanceMatrix.needsUpdate = true; }
}

// ───────────────────────── texturas da noite ─────────────────────────
function skyTex() {
  return canvasTex(1024, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#060a22'); gr.addColorStop(0.55, '#14205a'); gr.addColorStop(0.85, '#2c3478'); gr.addColorStop(1, '#3a3a80');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 420; i++) { const x = rnd() * w, y = rnd() * h * 0.8, r = rnd() < 0.08 ? 1.6 : 0.4 + rnd() * 0.8; g.fillStyle = `rgba(255,${235 + rnd() * 20},${220 + rnd() * 35},${0.4 + rnd() * 0.6})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    // telhadinhos da vila, com janelas acesas
    g.fillStyle = '#0a0d26';
    let x = 0;
    while (x < w) { const bw = 50 + rnd() * 90, bh = 40 + rnd() * 70; g.fillRect(x, h - bh, bw, bh); g.beginPath(); g.moveTo(x - 6, h - bh); g.lineTo(x + bw / 2, h - bh - 30 - rnd() * 20); g.lineTo(x + bw + 6, h - bh); g.fill(); if (rnd() < 0.6) { g.fillStyle = '#ffcf7a'; g.fillRect(x + bw * 0.3, h - bh + 14, 9, 11); if (rnd() < 0.5) g.fillRect(x + bw * 0.62, h - bh + 14, 9, 11); g.fillStyle = '#0a0d26'; } x += bw + 4; }
  });
}
function moonTex() {
  return canvasTex(256, 256, (g, w, h) => {
    const gr = g.createRadialGradient(110, 100, 10, 128, 128, 128); gr.addColorStop(0, '#fffdf2'); gr.addColorStop(1, '#f1e6c8');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (const [x, y, r] of [[90, 80, 22], [170, 120, 30], [120, 180, 18], [70, 150, 12], [180, 70, 10]]) { g.fillStyle = 'rgba(205,190,160,.45)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  });
}
function planksTex() {
  return canvasTex(512, 512, (g, w, h) => {
    let s = 5; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let y = 0; y < h; y += 64) {
      let x = -rnd() * 200;
      while (x < w) { const L = 180 + rnd() * 200; g.fillStyle = `hsl(${24 + rnd() * 8},${38 + rnd() * 10}%,${30 + rnd() * 10}%)`; g.fillRect(x, y, L, 62); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + L - 2, y, 2, 62); for (let k = 0; k < 6; k++) { g.strokeStyle = 'rgba(40,20,10,.18)'; g.beginPath(); g.moveTo(x, y + 8 + rnd() * 46); g.bezierCurveTo(x + L * 0.3, y + rnd() * 62, x + L * 0.6, y + rnd() * 62, x + L, y + 8 + rnd() * 46); g.stroke(); } x += L; }
      g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, y + 62, w, 2);
    }
  });
}
function clockTex() {
  return canvasTex(256, 256, (g, w) => {
    const c = w / 2;
    const gr = g.createRadialGradient(c, c, 10, c, c, c); gr.addColorStop(0, '#fffaf0'); gr.addColorStop(1, '#f2dcc0');
    g.fillStyle = gr; g.beginPath(); g.arc(c, c, c, 0, 7); g.fill();
    g.strokeStyle = '#6a3a26'; g.lineCap = 'round';
    for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2, big = i % 5 === 0; g.lineWidth = big ? 7 : 2.5; const r0 = big ? 92 : 104, r1 = 114; g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); g.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1); g.stroke(); }
    g.fillStyle = '#ff8fb0'; g.beginPath(); const hx = c, hy = 60; g.moveTo(hx, hy + 12); g.bezierCurveTo(hx - 16, hy, hx - 10, hy - 12, hx, hy - 4); g.bezierCurveTo(hx + 10, hy - 12, hx + 16, hy, hx, hy + 12); g.fill();
  });
}

// raio de luz volumétrico (aditivo, bem suave)
const shaftMat = () => new THREE.ShaderMaterial({
  uniforms: { uI: { value: 0.07 }, uC: { value: new THREE.Color(0.65, 0.78, 1.0) }, uT: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform float uI, uT; uniform vec3 uC; varying vec2 vUv;
  void main(){ float e = sin(vUv.x*3.14159); float a = uI * e*e * pow(1.0-vUv.y, 0.8) * smoothstep(0.0,0.06,vUv.y) * (0.78+0.22*sin(uT*0.6+vUv.x*11.0+vUv.y*3.0)); gl_FragColor=vec4(uC*a,1.0); }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
});
// brilho de borda do vidro (fresnel)
const rimMat = () => new THREE.ShaderMaterial({
  uniforms: { uI: { value: 0.5 }, uC: { value: new THREE.Color(0.7, 0.85, 1.25) } },
  vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
  fragmentShader: 'uniform float uI; uniform vec3 uC; varying vec3 vN; varying vec3 vV; void main(){ float f=pow(1.0-abs(dot(normalize(vN),normalize(vV))),3.0); gl_FragColor=vec4(uC*f*uI,1.0); }',
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});
// mancha de luz no chão (porta)
const spillMat = (c: THREE.Color, i: number) => new THREE.ShaderMaterial({
  uniforms: { uI: { value: i }, uC: { value: c } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: 'uniform float uI; uniform vec3 uC; varying vec2 vUv; void main(){ float a = uI * pow(1.0-vUv.y, 1.6) * smoothstep(0.0,0.25,vUv.x)*smoothstep(1.0,0.75,vUv.x); gl_FragColor=vec4(uC*a,1.0); }',
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});

// ───────────────────────── a confeitaria à noite ─────────────────────────
function buildSet(root: THREE.Group) {
  const g = group(root);
  // chão de tábuas
  const pt = planksTex(); pt.wrapS = pt.wrapT = THREE.RepeatWrapping; pt.repeat.set(6, 5);
  add(g, new THREE.PlaneGeometry(50, 40), std(0xffffff, 0.75, { map: pt }), [3, FLOOR, 6], { r: [-Math.PI / 2, 0, 0], cast: false });
  // balcão: armário de madeira + tampo de mármore
  const wood = std(0x8a5a3a, 0.62, { bumpMap: TEX.noise, bumpScale: 1 }), woodL = std(0xa8744c, 0.55, { bumpMap: TEX.noise, bumpScale: 0.8 });
  add(g, new THREE.BoxGeometry(18, 6.75, 7.8), wood, [-1, FLOOR + 6.75 / 2, -1.5], { cast: false });
  for (let i = 0; i < 6; i++) {
    const x = -8.6 + i * 2.95;
    add(g, new THREE.BoxGeometry(2.5, 2.6, 0.08), woodL, [x, -3.0, 2.44], { cast: false });
    add(g, new THREE.BoxGeometry(2.5, 2.4, 0.08), woodL, [x, -5.7, 2.44], { cast: false });
    add(g, SPH(0.1, 12, 8), MAT.brass, [x, -1.4, 2.5], { cast: false });
  }
  add(g, new THREE.BoxGeometry(0.08, 6.4, 7.6), woodL, [8.02, -3.75, -1.5], { cast: false });
  const mt = TEX.marble.clone(); mt.repeat.set(4, 2); mt.needsUpdate = true;
  add(g, new THREE.BoxGeometry(18.4, 0.25, 8.15), std(0xffffff, 0.5, { map: mt }), [-1.2, -0.125, -1.33], { cast: false });
  // parede do fundo com o buraco da janela (projeta a sombra: a luz só entra pela janela)
  const tt = TEX.tiles.clone(); tt.repeat.set(0.25, 0.25); tt.wrapS = tt.wrapT = THREE.RepeatWrapping; tt.needsUpdate = true;
  const wallMat = std(0xffffff, 0.6, { map: tt });
  const sh = new THREE.Shape(); sh.moveTo(-16, FLOOR); sh.lineTo(15, FLOOR); sh.lineTo(15, 16); sh.lineTo(-16, 16); sh.lineTo(-16, FLOOR);
  const hole = new THREE.Path(); hole.moveTo(WIN.x0, WIN.y0); hole.lineTo(WIN.x0, WIN.y1); hole.lineTo(WIN.x1, WIN.y1); hole.lineTo(WIN.x1, WIN.y0); hole.lineTo(WIN.x0, WIN.y0); sh.holes.push(hole);
  const wall = add(g, new THREE.ShapeGeometry(sh), wallMat, [0, 0, WIN.z], { cast: true });
  wall.material = wallMat;
  // vão da janela, moldura, travessas (a sombra em cruz no balcão) e peitoril
  const frame = std(0xfff4ea, 0.45);
  const wx = (WIN.x0 + WIN.x1) / 2, wy = (WIN.y0 + WIN.y1) / 2, ww = WIN.x1 - WIN.x0, wh = WIN.y1 - WIN.y0;
  for (const [w, h, x, y] of [[ww + 0.5, 0.25, wx, WIN.y1 + 0.12], [ww + 0.5, 0.25, wx, WIN.y0 - 0.12], [0.25, wh, WIN.x0 - 0.12, wy], [0.25, wh, WIN.x1 + 0.12, wy]] as const) add(g, new THREE.BoxGeometry(w, h, 0.5), frame, [x, y, WIN.z - 0.1]);
  for (const x of [wx - ww / 6, wx + ww / 6]) add(g, new THREE.BoxGeometry(0.1, wh, 0.12), frame, [x, wy, WIN.z - 0.05]);
  add(g, new THREE.BoxGeometry(ww, 0.09, 0.12), frame, [wx, wy + 0.2, WIN.z - 0.05]);
  add(g, new THREE.BoxGeometry(ww + 1.0, 0.16, 0.7), frame, [wx, WIN.y0 - 0.3, WIN.z + 0.25]);
  // cortininhas
  const curtain = std(0xf4a2bc, 0.8, { side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const cg = new THREE.PlaneGeometry(1.5, wh + 0.9, 14, 6); const p = cg.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const tie = 1 - Math.exp(-Math.pow((y + 0.6) / 0.5, 2)) * 0.55; p.setX(i, x * tie + s * (1 - tie) * 0.3); p.setZ(i, Math.sin(x * 9) * 0.08 * tie); }
    cg.computeVertexNormals();
    add(g, cg, curtain, [s < 0 ? WIN.x0 + 0.35 : WIN.x1 - 0.35, wy + 0.25, WIN.z + 0.32]);
  }
  add(g, new THREE.CylinderGeometry(0.05, 0.05, ww + 1.6, 10), MAT.brass, [wx, WIN.y1 + 0.5, WIN.z + 0.35], { r: [0, 0, Math.PI / 2] });
  // céu, vila, lua e nuvens
  add(g, new THREE.PlaneGeometry(90, 45), new THREE.MeshBasicMaterial({ map: skyTex(), fog: false }), [-2, 9, -26], { cast: false, recv: false });
  const moonMat = new THREE.MeshBasicMaterial({ map: moonTex(), color: new THREE.Color(2.2, 2.1, 1.85), fog: false });
  const moon = add(g, SPH(1.05, 32, 20), moonMat, [-4.6, 9.0, -22], { cast: false, recv: false });
  const moonGlow = sprite(TEX.glow, new THREE.Color(0.55, 0.65, 1.0), 7.5, 0.55); moonGlow.position.copy(moon.position); (moonGlow.material as THREE.SpriteMaterial).fog = false; g.add(moonGlow);
  const moonTw = sprite(TEX.star, new THREE.Color(3, 3, 3.6), 1.6, 0); moonTw.position.copy(moon.position).add(new V3(0.6, 0.5, 1)); (moonTw.material as THREE.SpriteMaterial).fog = false; g.add(moonTw);
  const clouds: THREE.Sprite[] = [];
  for (let i = 0; i < 4; i++) { const c = sprite(TEX.glow, new THREE.Color(0.06, 0.07, 0.15), 6 + i, 0.95, false); (c.material as THREE.SpriteMaterial).fog = false; c.scale.set(7 + i * 1.5, 2.4 + i * 0.3, 1); c.position.set(-20, 9.2 + (i % 2) * 0.6, -21.6 + i * 0.05); g.add(c); clouds.push(c); }
  // relógio de parede com pêndulo
  const clock = group(g, [-7.0, 5.6, WIN.z + 0.12]);
  add(clock, new THREE.CylinderGeometry(1.0, 1.0, 0.18, 48), std(0x7a4a2e, 0.5), [0, 0, 0], { r: [Math.PI / 2, 0, 0] });
  add(clock, new THREE.TorusGeometry(0.98, 0.07, 10, 48), MAT.brass, [0, 0, 0.1]);
  add(clock, new THREE.CircleGeometry(0.9, 48), std(0xffffff, 0.5, { map: clockTex() }), [0, 0, 0.11], { cast: false });
  const hand = (len: number, w: number, z: number) => { const h = group(clock, [0, 0, z]); add(h, new THREE.BoxGeometry(w, len, 0.025), std(0x3a1e14, 0.4), [0, len / 2 - 0.08, 0], { cast: false }); return h; };
  const hourH = hand(0.5, 0.07, 0.14), minH = hand(0.75, 0.045, 0.165);
  add(clock, SPH(0.06, 12, 8), MAT.brass, [0, 0, 0.18], { cast: false });
  const pend = group(clock, [0, -0.9, 0.05]);
  add(pend, new THREE.BoxGeometry(0.04, 1.3, 0.02), MAT.brass, [0, -0.65, 0], { cast: false });
  add(pend, new THREE.CylinderGeometry(0.2, 0.2, 0.04, 28), MAT.brass, [0, -1.35, 0], { r: [Math.PI / 2, 0, 0], cast: false });
  add(clock, new THREE.BoxGeometry(0.7, 1.9, 0.12), std(0x6a3a22, 0.55), [0, -1.75, -0.08], { cast: false });
  const chime = sprite(TEX.glow, new THREE.Color(1.2, 1.0, 0.65), 2.2, 0); chime.position.set(0, 0, 0.4); clock.add(chime);
  // prateleira com potes
  const shelf = group(g, [5.4, 3.1, WIN.z + 0.4]);
  add(shelf, new THREE.BoxGeometry(4.2, 0.12, 0.8), woodL, [0, 0, 0]);
  const jarCols = [0xff6f9a, 0x8fe3b0, 0xffd36b];
  for (let i = 0; i < 3; i++) {
    const jar = group(shelf, [-1.3 + i * 1.3, 0.06, 0]);
    add(jar, new THREE.CylinderGeometry(0.42, 0.42, 1.0 + i * 0.15, 28, 1, true), MAT.glass, [0, 0.5 + i * 0.07, 0], { cast: false });
    add(jar, new THREE.CylinderGeometry(0.45, 0.45, 0.14, 28), glossy(jarCols[i], 0.35), [0, 1.05 + i * 0.15, 0]);
    for (let k = 0; k < 9; k++) add(jar, SPH(0.12, 10, 8), glossy(jarCols[(i + k) % 3], 0.25, 1), [R(-0.25, 0.25), 0.12 + k * 0.07, R(-0.25, 0.25)], { cast: false });
  }
  // pote de balas e pratinhos no balcão (fundo)
  const bigJar = group(g, [-6.4, 0, -3.6]);
  add(bigJar, new THREE.CylinderGeometry(0.8, 0.8, 1.7, 36, 1, true), MAT.glass, [0, 0.85, 0], { cast: false });
  add(bigJar, new THREE.CylinderGeometry(0.85, 0.85, 0.22, 36), glossy(0xff9ab8, 0.3), [0, 1.8, 0]);
  for (let i = 0; i < 22; i++) add(bigJar, SPH(0.16, 12, 8), glossy([0xff4f8a, 0x4fc8ff, 0xffd84d, 0x8fe388, 0xb48cff][i % 5], 0.2, 1), [R(-0.5, 0.5), R(0.2, 1.1), R(-0.5, 0.5)], { cast: false });
  const plates = group(g, [5.8, 0, -3.8]);
  for (let i = 0; i < 6; i++) add(plates, new THREE.CylinderGeometry(0.9, 0.75, 0.08, 32), glossy(0xfff4ee, 0.2, 1), [0, 0.05 + i * 0.09, 0]);
  // varal de luzinhas (calor + bloom)
  const bulbs: THREE.MeshBasicMaterial[] = [];
  const bulbCols = [new THREE.Color(2.6, 1.7, 0.7), new THREE.Color(2.6, 1.2, 1.4), new THREE.Color(2.4, 2.0, 1.2)];
  for (const [x0, x1, y, sag] of [[-10.5, -4.8, 8.9, 0.8], [-4.8, 3.2, 8.9, 1.0], [3.2, 9.5, 8.9, 0.8]] as const) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(new V3(lerp(x0, x1, u), y - Math.sin(u * Math.PI) * sag, WIN.z + 0.25)); }
    add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.015, 4), MAT.chocDark, [0, 0, 0], { cast: false });
    for (let i = 1; i < 9; i++) { const u = i / 9; const m = new THREE.MeshBasicMaterial({ color: bulbCols[(((i + Math.round(x0)) % 3) + 3) % 3].clone() }); bulbs.push(m); add(g, SPH(0.08, 10, 8), m, [lerp(x0, x1, u), y - Math.sin(u * Math.PI) * sag - 0.12, WIN.z + 0.28], { cast: false }); }
  }
  // parede da direita com a porta da loja
  const sw = new THREE.Shape();
  sw.moveTo(-5.4, FLOOR); sw.lineTo(DOOR.z0, FLOOR); sw.lineTo(DOOR.z0, DOOR.top); sw.lineTo(DOOR.z1, DOOR.top); sw.lineTo(DOOR.z1, FLOOR); sw.lineTo(18, FLOOR); sw.lineTo(18, 16); sw.lineTo(-5.4, 16); sw.lineTo(-5.4, FLOOR);
  const rw = add(g, new THREE.ShapeGeometry(sw), std(0xffffff, 0.6, { map: tt }), [DOOR.x, 0, 0], { r: [0, -Math.PI / 2, 0], cast: false });
  void rw;
  const casing = std(0xfff0e2, 0.5);
  add(g, new THREE.BoxGeometry(0.3, 0.4, DOOR.z1 - DOOR.z0 + 0.8), casing, [DOOR.x - 0.1, DOOR.top + 0.2, (DOOR.z0 + DOOR.z1) / 2], { cast: false });
  for (const z of [DOOR.z0 - 0.2, DOOR.z1 + 0.2]) add(g, new THREE.BoxGeometry(0.3, DOOR.top - FLOOR, 0.4), casing, [DOOR.x - 0.1, (DOOR.top + FLOOR) / 2, z], { cast: false });
  // folha da porta (dobradiça em z1), com janelinha acesa por fora
  const door = group(g, [DOOR.x - 0.12, FLOOR + DOOR.gap, DOOR.z1]);
  const dW = DOOR.z1 - DOOR.z0 - 0.04, dH = DOOR.top - FLOOR - DOOR.gap - 0.03;
  const doorWood = std(0x9a5e3c, 0.55, { bumpMap: TEX.noise, bumpScale: 0.8 });
  add(door, new THREE.BoxGeometry(0.2, dH, dW), doorWood, [0, dH / 2, -dW / 2], { cast: false });
  for (const [y, h] of [[2.4, 3.6], [6.6, 2.4]] as const) add(door, new THREE.BoxGeometry(0.06, h, dW - 0.9), std(0xb07450, 0.5), [-0.12, y, -dW / 2], { cast: false });
  const pane = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.05, 0.55) });
  add(door, new THREE.PlaneGeometry(dW - 1.4, 1.6), pane, [-0.155, dH - 1.5, -dW / 2], { r: [0, -Math.PI / 2, 0], cast: false });
  add(door, new THREE.BoxGeometry(0.05, 1.6, 0.08), casing, [-0.17, dH - 1.5, -dW / 2], { cast: false });
  add(door, new THREE.BoxGeometry(0.05, 0.08, dW - 1.4), casing, [-0.17, dH - 1.5, -dW / 2], { cast: false });
  add(door, SPH(0.16, 14, 10), MAT.brass, [-0.22, 4.5, -dW + 0.45], { cast: false });
  // lá fora: luz do poste (quente) — aparece pela fresta e quando a porta abre
  const outside = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95, 0.64, 0.34), fog: false });
  add(g, new THREE.PlaneGeometry(16, 18), outside, [DOOR.x + 4.5, 0, 5], { r: [0, -Math.PI / 2, 0], cast: false, recv: false });
  // fresta embaixo da porta + mancha de luz no chão
  const gapSpill = new THREE.Mesh(new THREE.PlaneGeometry(1.6, DOOR.z1 - DOOR.z0), spillMat(new THREE.Color(1.0, 0.7, 0.4), 0.55));
  gapSpill.geometry.rotateX(-Math.PI / 2); gapSpill.geometry.rotateY(-Math.PI / 2);
  const gp = gapSpill.geometry.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < gp.count; i++) gp.setXY(i, gp.getY(i), gp.getX(i));
  gapSpill.position.set(DOOR.x - 0.8, FLOOR + 0.012, (DOOR.z0 + DOOR.z1) / 2); g.add(gapSpill);
  const spillGeo = new THREE.BufferGeometry();
  spillGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
  spillGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2));
  spillGeo.setIndex([0, 2, 1, 1, 2, 3]);
  const spill = new THREE.Mesh(spillGeo, spillMat(new THREE.Color(1.0, 0.68, 0.36), 0.0)); spill.frustumCulled = false; g.add(spill);
  // raio de lua: de cada canto da janela até o balcão
  const corners = [new V3(WIN.x0, WIN.y0, WIN.z), new V3(WIN.x1, WIN.y0, WIN.z), new V3(WIN.x1, WIN.y1, WIN.z), new V3(WIN.x0, WIN.y1, WIN.z)];
  const land = (p: THREE.Vector3) => p.clone().addScaledVector(MOON_D, -p.y / MOON_D.y);
  const sp: number[] = [], su: number[] = [];
  for (let i = 0; i < 4; i++) { const a = corners[i], b = corners[(i + 1) % 4], A = land(a), B = land(b); sp.push(a.x, a.y, a.z, b.x, b.y, b.z, A.x, A.y, A.z, b.x, b.y, b.z, B.x, B.y, B.z, A.x, A.y, A.z); su.push(0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1); }
  const shaftG = new THREE.BufferGeometry(); shaftG.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); shaftG.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2));
  const shaft = shaftMat(); const shaftM = new THREE.Mesh(shaftG, shaft); shaftM.frustumCulled = false; shaftM.renderOrder = 5; g.add(shaftM);
  // poeirinha brilhando no raio
  const N = 170, dustPos = new Float32Array(N * 3), seeds = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { seeds[i * 4] = Math.random(); seeds[i * 4 + 1] = Math.random(); seeds[i * 4 + 2] = Math.random(); seeds[i * 4 + 3] = Math.random() * 10; }
  const dustG = new THREE.BufferGeometry(); dustG.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({ map: TEX.glow, color: new THREE.Color(1.3, 1.4, 1.8), size: 0.09, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 });
  const dust = new THREE.Points(dustG, dustMat); dust.frustumCulled = false; g.add(dust);
  const moveDust = (t: number) => {
    for (let i = 0; i < N; i++) {
      const a = seeds[i * 4], b = seeds[i * 4 + 1], c = seeds[i * 4 + 2], ph = seeds[i * 4 + 3];
      const wp = T0.set(lerp(WIN.x0, WIN.x1, a), lerp(WIN.y0, WIN.y1, b), WIN.z);
      const len = (-wp.y / MOON_D.y) * (0.12 + c * 0.86);
      wp.addScaledVector(MOON_D, len);
      wp.x += Math.sin(t * 0.21 + ph) * 0.25; wp.y += Math.sin(t * 0.17 + ph * 1.7) * 0.2 + ((t * 0.04 + ph) % 1) * 0.2; wp.z += Math.cos(t * 0.19 + ph) * 0.2;
      dustPos[i * 3] = wp.x; dustPos[i * 3 + 1] = wp.y; dustPos[i * 3 + 2] = wp.z;
    }
    (dustG.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  };
  return { g, moonMat, moonGlow, moonTw, clouds, hourH, minH, pend, chime, bulbs, door, outside, pane, gapSpill, spill, shaft, dust, dustMat, moveDust };
}

/** a redoma de vidro em volta do bolo; gira pela borda de trás (pivô) */
function buildDome(root: THREE.Group) {
  const pivot = group(root, [0, 0, -1.62]);
  const prof = [[1.62, 0], [1.66, 0.04], [1.62, 0.1], [1.6, 1.25], [1.52, 1.95], [1.32, 2.5], [0.98, 2.88], [0.52, 3.1], [0.001, 3.17]].map(([x, y]) => new THREE.Vector2(x, y));
  const geo = new THREE.LatheGeometry(prof, 56);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xe8f0ff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.13, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2.2, depthWrite: false, specularIntensity: 1 });
  const dome = new THREE.Mesh(geo, glass); dome.position.z = 1.62; dome.renderOrder = 4; pivot.add(dome);
  const rim = rimMat(); const rimM = new THREE.Mesh(geo, rim); rimM.position.z = 1.62; rimM.renderOrder = 6; pivot.add(rimM);
  const knob = add(pivot, SPH(0.15, 16, 12), glossy(0xffffff, 0.08, 1, { transparent: true, opacity: 0.6 }), [0, 3.25, 1.62], { cast: false });
  add(pivot, new THREE.TorusGeometry(1.64, 0.035, 8, 56), glossy(0xf0f4ff, 0.1, 1, { transparent: true, opacity: 0.5 }), [0, 0.03, 1.62], { r: [Math.PI / 2, 0, 0], cast: false });
  void knob;
  return { pivot, glass, rim };
}

interface Sw { id: SweetId; m: SweetModel; A: THREE.Vector3; G: THREE.Vector3; S: THREE.Vector3; F: THREE.Vector3; yaw0: number; seed: number }

// ───────────────────────── a abertura ─────────────────────────
export async function playIntro(stage: Stage, root: HTMLElement): Promise<void> {
  const restore = snapshotStage(stage);
  const scene = stage.scene;
  const G = new THREE.Group(); G.name = 'intro';
  scene.add(G);
  const fx = new Fx(G);
  const set = buildSet(G);
  const dome = buildDome(G);

  // bolo e noivinhos (os noivinhos e a cereja passam a ser filhos da cena, para andarem livres)
  const cake = buildCake();
  cake.root.position.set(0, CAKE_Y, 0);
  G.add(cake.root);
  const cravo = cake.cravo, canela = cake.canela, cherry = cake.cherry;
  for (const o of [cravo.root, canela.root, cherry]) { o.removeFromParent(); G.add(o); }
  cravo.root.rotation.set(0, 0, 0); canela.root.rotation.set(0, 0, 0);
  // bochechas próprias (para corar) e sobrancelhas do Cravo (para a decisão)
  const blushC = MAT.cheek.clone(), blushN = MAT.cheek.clone();
  cravo.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.material === MAT.cheek) m.material = blushC; });
  canela.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.material === MAT.cheek) m.material = blushN; });
  const brows: THREE.Mesh[] = [];
  for (const s of [-1, 1]) brows.push(add(cravo.face.g, cached('cvbrow', () => new THREE.CapsuleGeometry(0.0055, 0.024, 3, 6)), MAT.hairD, [s * 0.04, 0.044, 0.01], { cast: false }));
  const veil = canela.head.children.find((o) => (o as THREE.Mesh).material === MAT.veil) as THREE.Mesh | undefined;
  if (veil) { const vm = (veil.material as THREE.MeshPhysicalMaterial).clone(); vm.opacity = 0.32; veil.material = vm; }
  // o buquê: sai da mão e vira um objeto solto (cai em câmera lenta, o Cravo pega)
  const bouquet = canela.arms[0].children.find((c) => (c as THREE.Group).isGroup && c.children.length > 3) as THREE.Group;
  bouquet.removeFromParent(); G.add(bouquet);
  for (let k = 0; k < 3; k++) add(bouquet, SPH(0.022, 8, 6), MAT.leaf, [Math.cos(k * 2.1 + 0.5) * 0.04, -0.03, Math.sin(k * 2.1 + 0.5) * 0.02], { s: [1, 0.5, 1.6] });
  add(bouquet, cached('bqst', () => new THREE.CylinderGeometry(0.012, 0.008, 0.07, 6)), MAT.stem, [0, -0.05, 0]);
  add(bouquet, SPH(0.025, 8, 6), MAT.ribbon, [0, -0.03, 0.01], { cast: false });
  const cherryGlow = cherry.children.find((c) => (c as THREE.Sprite).isSprite) as THREE.Sprite;
  const cherryStar = sprite(TEX.star, new THREE.Color(3, 2.4, 1.2), 0.2, 0); cherryStar.position.set(0.05, 0.06, 0.08); cherry.add(cherryStar);
  // a "marquinha" onde a cereja ficava
  const dent = add(G, new THREE.CircleGeometry(0.09, 20), std(0xe8d8c8, 0.7), [CHERRY0[0], TOP + 0.003, CHERRY0[2]], { r: [-Math.PI / 2, 0, 0], cast: false });
  dent.visible = false;

  // docinhos
  const mk = (id: SweetId, A: V3L, Gp: V3L, S: V3L, F: V3L, yaw0: number, seed: number): Sw => { const m = buildSweet(id); G.add(m.root); return { id, m, A: v3(A), G: v3(Gp), S: v3(S), F: v3(F), yaw0, seed }; };
  const cup = mk('cupcake', [-3.3, 0, 1.3], [-1.75, 0, 1.4], [-2.9, 0, 1.25], [1.05, 0, 1.35], 0.35, 1);
  const alg = mk('algodao', [-2.2, 0, 2.0], [-0.95, 0, 2.05], [-2.1, 0, 2.2], [0.35, 0, 1.55], 0.2, 2);
  const pao = mk('paoDeMel', [2.2, 0, 1.9], [0.95, 0, 2.05], [-1.25, 0, 2.35], [0.45, 0, 2.5], -0.2, 3);
  const bei = mk('beijinho', [3.3, 0, 1.25], [1.75, 0, 1.4], [-3.1, 0, 2.1], [1.15, 0, 2.45], -0.35, 4);
  const bri = mk('brigadeiro', [BRIG_A.x, 0, BRIG_A.z], [BRIG_A.x, 0, BRIG_A.z], [BRIG_A.x, 0, BRIG_A.z], [1.78, 0, 1.45], 0.1, 5);
  const sweets = [cup, alg, pao, bei, bri];
  // a forminha do brigadeiro fica para trás quando ele sai rolando
  const briCup = bri.m.p.cup; briCup.removeFromParent(); briCup.scale.setScalar(1.38); briCup.position.copy(BRIG_A); briCup.rotation.y = bri.yaw0; G.add(briCup);

  // formigas: 8 "atrizes" detalhadas + uma multidão instanciada
  const heroes: AntModel[] = [];
  for (let i = 0; i < 8; i++) { const a = buildAnt('operaria'); G.add(a.root); heroes.push(a); }
  const swarm = new Swarm(G, 110);
  const queen: QueenModel = buildQueen(); G.add(queen.root); queen.root.scale.setScalar(2.4);

  // o raio de lua (orbe mágico)
  const orb = new THREE.Group(); G.add(orb);
  const orbGlow = sprite(TEX.glow, new THREE.Color(1.1, 1.4, 2.3), 0.55, 0.8); orb.add(orbGlow);
  const orbCore = sprite(TEX.star, new THREE.Color(2.6, 2.8, 3.5), 0.32, 1); orb.add(orbCore);
  const orbHalo = sprite(TEX.glow, new THREE.Color(0.4, 0.55, 1.1), 1.3, 0.25); orb.add(orbHalo);
  // coração grande (o "plim" do amor)
  const bigHeart = sprite(TEX.heart, new THREE.Color(2.4, 1.0, 1.4), 0.3, 1, false); bigHeart.visible = false; G.add(bigHeart);
  const glint = sprite(TEX.star, new THREE.Color(3, 3.2, 4), 0.6, 0); G.add(glint);
  const passRing = sprite(TEX.glow, new THREE.Color(0.8, 1.0, 1.8), 0.5, 0); G.add(passRing);

  // luz mágica (a 4ª luz): segue o orbe, depois vira o brilho dourado da cereja
  const magic = new THREE.PointLight(0xffffff, 0, 5, 2); G.add(magic);
  const rim = scene.children.find((o) => (o as THREE.DirectionalLight).isDirectionalLight && o !== stage.sun) as THREE.DirectionalLight | undefined;

  // caminhos das formigas
  const floorPath = new Path(
    [[15.5, FLOOR, 4.75], [13.2, FLOOR, 4.1], [11.0, FLOOR, 2.9], [8.7, FLOOR, 1.35], [8.07, FLOOR, 1.05], [8.07, -0.02, 1.05], [7.85, 0.01, 1.05], [5.4, 0.01, 1.05], [3.2, 0.01, 0.95], [1.78, 0.01, 0.5]],
    [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0], [1, 0, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]],
  );
  const exitPath = new Path([[9.2, FLOOR, 1.6], [11.8, FLOOR, 2.55], [14.0, FLOOR, 2.85], [16.6, FLOOR, 2.95]], [[0, 1, 0], [0, 1, 0], [0, 1, 0]]);
  const cakePaths = [-0.15, 0.35, -0.75, -1.35, -1.95, 0.85].map((th) => cakePath(th));
  const STREAM = { t0: 63.46, v: 1.24, gap: 0.7, n: 44 };

  // ── luzes da noite ──
  const sun = stage.sun, hemi = stage.hemi;
  const SUN_T = new V3(1.5, -2.5, 3.0);
  const setNight = () => {
    scene.background = new THREE.Color(0x070a1c);
    scene.fog = new THREE.Fog(0x0a0e24, 26, 75);
    scene.environmentIntensity = NIGHT.env;
    stage.renderer.toneMappingExposure = 1.05;
    stage.world.visible = false; stage.set.visible = false;
    stage.camMode = 'free';
    sun.color.set(0x9ab4ff);
    sun.target.position.copy(SUN_T); sun.target.updateMatrixWorld();
    sun.position.copy(SUN_T).addScaledVector(MOON_D, -34);
    Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 16, bottom: -16, near: 4, far: 70 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = 0.03; sun.shadow.bias = -0.0006;
    hemi.color.set(0x4a5aa8); hemi.groundColor.set(0x22141e);
    if (rim) { rim.color.set(0xffb070); rim.position.set(20, 5, 6); rim.intensity = 0; }
    stage.bloom.strength = 0.62; stage.bloom.radius = 0.6; stage.bloom.threshold = 0.82;
    stage.grade.uniforms.sat.value = 1.05;
  };
  setNight();

  // ── sondagem: onde a mão da Canela estará quando o buquê escorregar ──
  const DROP_T = 95.0;
  const dropPos = new V3();

  // ═════════════════════════ POSES (função pura do tempo) ═════════════════════════
  const fig = (f: Figure, o: { pos: THREE.Vector3; yaw: number; lean?: number; tilt?: number; sy?: number; hy?: number; hx?: number; hz?: number; aL?: [number, number]; aR?: [number, number]; step?: number; stepAmp?: number; vis?: boolean }) => {
    f.root.visible = o.vis !== false;
    f.root.position.copy(o.pos);
    f.root.rotation.set(0, o.yaw, 0);
    const sy = o.sy ?? 1;
    f.body.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
    f.body.rotation.set(o.lean ?? 0, 0, o.tilt ?? 0);
    f.head.rotation.set(o.hx ?? 0, o.hy ?? 0, o.hz ?? 0);
    const aL = o.aL ?? [0, 0], aR = o.aR ?? [0, 0];
    f.arms[0].rotation.set(aL[0], 0, aL[1]); f.arms[1].rotation.set(aR[0], 0, aR[1]);
    const ph = o.step ?? 0, amp = o.stepAmp ?? 0;
    f.feet.forEach((ft, i) => { const s = Math.sin(ph + i * Math.PI); ft.position.z = 0.02 + s * 0.05 * amp; ft.position.y = 0.02 + Math.max(0, -Math.cos(ph + i * Math.PI)) * 0.035 * amp; });
    if (amp > 0) { f.body.position.y = Math.abs(Math.sin(ph)) * 0.02 * amp; f.body.rotation.z += Math.sin(ph) * 0.06 * amp; } else f.body.position.y = 0;
  };

  // ângulo da valsa: 3 voltas com início e fim suaves
  const WALTZ = [46.6, 56.4] as const;
  const waltzTh = (t: number) => prog(t, WALTZ[0], WALTZ[1], E.inOut) * Math.PI * 2 * 3;
  const WC = new V3(0, TOP, 0.06);

  // cereja: onde está
  const cherryAt = (t: number, out: THREE.Vector3) => {
    if (t < 99.4) {
      pwV(t, [[88.6, CHERRY0], [89.2, [0, 2.38, -0.32]], [90.3, [0, 2.38, -0.32]], [90.5, [0, 2.31, -0.3]], [91.1, [0, 2.5, -0.32]], [91.6, [0, 2.5, -0.33]], [94.0, [0.03, 2.5, -0.47]], [96.4, [0.05, 2.5, -0.56]], [98.4, [0.06, 2.0, -0.76]]], out, E.inOut);
      out.y += Math.sin(t * 9) * 0.012 * env(t, 89.2, 89.6, 97.5, 98.4);
      return out;
    }
    const s = (t - 99.4) * 3.0;
    exitPath.at(s, out, Q0); out.y += 0.48 + Math.abs(Math.sin(t * 8)) * 0.02;
    return out;
  };
  const WALL_BASIS = new THREE.Matrix4().makeBasis(new V3(0, 1, 0), new V3(0, 0, -1), new V3(-1, 0, 0)); // subindo a parede de trás
  const crewSlots: V3L[] = [[-0.17, 0, -0.02], [0.17, 0, -0.02], [-0.1, 0, -0.16], [0.11, 0, -0.17]];

  const pose = (t: number) => {
    // ── relógio ──
    const mins = t < 4.3 ? -0.105 : -0.105 * Math.max(0, 1 - (t - 4.3) / 0.12) + wob(t, 4.42, 0.05, 6, 9);
    set.minH.rotation.z = -mins; set.hourH.rotation.z = 0.01;
    set.pend.rotation.z = Math.sin(t * Math.PI) * 0.22;
    (set.chime.material as THREE.SpriteMaterial).opacity = env(t, 4.3, 4.45, 4.6, 6.2) * 0.3 + env(t, 5.6, 5.7, 5.8, 7.0) * 0.15;
    // ── céu ──
    for (let i = 0; i < set.clouds.length; i++) {
      const c = set.clouds[i];
      const x = t < 103 ? -22 - i * 3 : lerp(-22 - i * 3, 14 + i * 2, prog(t, 103, 112 + i * 0.6, E.linear));
      c.position.x = x + Math.sin(t * 0.1 + i) * 0.3;
    }
    const cloudCover = env(t, 103.6, 105.2, 110.6, 112.4);
    (set.moonGlow.material as THREE.SpriteMaterial).opacity = 0.55 * (1 - cloudCover * 0.8);
    set.moonMat.color.setRGB(2.2, 2.1, 1.85).multiplyScalar(1 - cloudCover * 0.75);
    (set.moonTw.material as THREE.SpriteMaterial).opacity = env(t, 12.0, 12.3, 12.6, 13.4) + env(t, 125.4, 125.8, 126.4, 127.6) * 0.8;
    set.moonTw.material.rotation = t * 0.6;
    // ── porta ──
    const open = pw(t, [[72.0, 0], [73.5, DOOR.open], [101.6, DOOR.open], [102.6, 0]], E.inOut) + wob(t, 102.6, 0.03, 4, 6);
    set.door.rotation.y = -Math.max(0, open); // abre para fora
    const op = clamp(open / DOOR.open, 0, 1);
    (set.gapSpill.material as THREE.ShaderMaterial).uniforms.uI.value = 0.6 * (1 - op * 0.6) * (1 - prog(t, 102.4, 103.0) * 0.3);
    {
      const L = DOOR.z1 - DOOR.z0, th = Math.max(0, open);
      const free = T0.set(DOOR.x, FLOOR + 0.015, DOOR.z1 - L * (1 - Math.cos(th)) * 2.2); void L;
      const fr = T1.set(DOOR.x, FLOOR + 0.015, DOOR.z0);
      const dirv = T2.set(-7.5, 0, -1.6);
      const pa = set.spill.geometry.attributes.position as THREE.BufferAttribute;
      pa.setXYZ(0, fr.x, fr.y, fr.z); pa.setXYZ(1, free.x, free.y, free.z);
      pa.setXYZ(2, fr.x + dirv.x, fr.y, fr.z + dirv.z * 1.3); pa.setXYZ(3, free.x + dirv.x * 0.8, free.y, free.z + dirv.z);
      pa.needsUpdate = true;
      (set.spill.material as THREE.ShaderMaterial).uniforms.uI.value = op * 0.45;
    }
    // ── redoma ──
    const domeA = t < 82 ? 0 : t < 82.6 ? -0.1 * prog(t, 82, 82.6, E.out) + Math.sin(t * 40) * 0.006 : t < 83.8 ? lerp(-0.1, -Math.PI / 2, prog(t, 82.6, 83.8, E.in3)) : -Math.PI / 2 + Math.abs(wob(t, 83.8, 0.12, 3, 6));
    dome.pivot.rotation.x = domeA;
    dome.rim.uniforms.uI.value = 0.42 + env(t, 20.4, 20.8, 21.0, 21.6) * 1.2 + env(t, 31.9, 32.1, 32.3, 32.9) * 1.0 + env(t, 81.4, 82.0, 84.0, 86.0) * 0.15;

    // ── orbe (raio de lua) ──
    const orbOn = env(t, 12.2, 12.8, 35.4, 36.2);
    orb.visible = orbOn > 0.01;
    if (orb.visible) {
      const keys: [number, V3L][] = [
        [12.2, [-1.0, 6.0, -5.25]], [13.4, [-2.0, 3.8, -2.4]], [14.8, [-3.3, 1.45, 1.3]], [17.3, [-3.25, 1.5, 1.35]], [17.9, [-2.2, 1.85, 2.0]],
        [20.0, [-2.15, 1.9, 2.05]], [20.8, [-0.6, 1.45, 2.25]], [21.6, [2.2, 1.25, 1.9]], [23.8, [2.2, 1.3, 1.9]], [24.3, [3.3, 1.15, 1.25]],
        [26.0, [3.3, 1.2, 1.3]], [26.5, [4.6, 1.15, 1.95]], [30.6, [4.6, 1.25, 1.95]], [31.4, [2.6, 2.1, 1.7]], [32.1, [1.25, 1.35, 1.0]],
        [32.6, [0.95, 1.15, 0.45]], [33.0, [0.25, 1.3, 1.0]], [33.4, [-0.75, 1.5, 0.5]], [33.8, [-0.6, 1.75, -0.6]], [34.2, [0.4, 1.95, -0.55]], [34.6, [0.55, 2.25, 0.3]], [35.0, [0.0, 2.75, 0.06]], [36.2, [0.0, 2.95, 0.06]],
      ];
      pwV(t, keys, orb.position, E.sine);
      orb.position.y += Math.sin(t * 2.2) * 0.04;
      const pulse = 1 + bump(t, 27.4, 0.5) * 0.6 + bump(t, 14.9, 0.6) * 0.2;
      orb.scale.setScalar(orbOn * pulse);
      orbCore.material.rotation = t * 1.2;
      (orbHalo.material as THREE.SpriteMaterial).opacity = 0.12 + Math.sin(t * 3) * 0.03;
    }
    // vidro brilha quando o orbe passa
    (glint.material as THREE.SpriteMaterial).opacity = env(t, 20.5, 20.8, 21.0, 21.5);
    glint.position.set(-0.4, 1.5, 1.62); glint.material.rotation = t;
    (passRing.material as THREE.SpriteMaterial).opacity = env(t, 31.95, 32.1, 32.2, 32.8) * 0.8;
    passRing.position.set(1.22, 1.33, 1.02); passRing.scale.setScalar(0.4 + prog(t, 31.95, 32.8, E.out) * 1.4);

    // ── docinhos ──
    poseSweets(t);
    // ── noivinhos ──
    poseCravo(t);
    poseCanela(t);
    // ── cereja ──
    cherryAt(t, cherry.position);
    cherry.visible = t < 98.6 || (t >= 99.4 && t < 101.85);
    cherry.rotation.set(0, t * 0.3, Math.sin(t * 6) * 0.15 * env(t, 89, 89.5, 101, 102));
    const precious = env(t, 46.0, 48.0, 59.5, 61.0) * (0.6 + 0.4 * Math.sin(t * 2.4)) + env(t, 53.6, 54.6, 56.6, 57.4) * 0.6;
    cherryGlow.scale.setScalar(0.45 + precious * 0.18);
    (cherryGlow.material as THREE.SpriteMaterial).opacity = 0.4 + precious * 0.2;
    (cherryStar.material as THREE.SpriteMaterial).opacity = Math.min(0.8, Math.max(0, Math.sin(t * 1.7)) ** 6 * (0.3 + precious * 0.5) + env(t, 55.0, 55.2, 55.4, 56.0) * 0.7);
    cherryStar.material.rotation = t * 0.8;
    dent.visible = t >= 89.2;
    // ── buquê ──
    poseBouquet(t);
    // ── formigas e rainha ──
    poseAnts(t);
    poseQueen(t);
    // ── coração grande ──
    const hu = (t - 43.8) / 1.9;
    bigHeart.visible = hu > 0 && hu < 1;
    if (bigHeart.visible) {
      bigHeart.position.set(0, 2.62 + hu * 0.35, 0.12);
      const s = 0.26 * (hu < 0.25 ? E.outElastic(hu / 0.25) : 1) * (1 + Math.sin(hu * 18) * 0.05);
      bigHeart.scale.setScalar(s);
      (bigHeart.material as THREE.SpriteMaterial).opacity = 1 - prog(hu, 0.6, 1, E.linear);
    }
  };

  // ───────── docinhos ─────────
  const moveHop = (t: number, a: number, b: number, from: THREE.Vector3, to: THREE.Vector3, out: THREE.Vector3, hops: number, h: number) => {
    const u = prog(t, a, b, E.inOut);
    out.lerpVectors(from, to, u);
    if (t > a && t < b) out.y += Math.abs(Math.sin(((t - a) / (b - a)) * Math.PI * hops)) * h;
    return u;
  };
  const sweetPos = (s: Sw, t: number, out: THREE.Vector3, gather: [number, number], flee: [number, number], join: [number, number]) => {
    if (t < gather[0]) return out.copy(s.A);
    if (t < flee[0]) { moveHop(t, gather[0], gather[1], s.A, s.G, out, 4, 0.08); return out; }
    if (t < join[0]) { moveHop(t, flee[0], flee[1], s.G, s.S, out, 5, 0.14); return out; }
    moveHop(t, join[0], join[1], s.S, s.F, out, 4, 0.1);
    return out;
  };
  const CAKE_C = new V3(0, 1.0, 0), TOPPER = new V3(0, 2.4, 0.06);
  const poseSweets = (t: number) => {
    for (const s of sweets) {
      const m = s.m, o = m.root;
      const P = T0;
      const gather: [number, number] = s === cup ? [46.8, 48.6] : s === alg ? [47.3, 49.2] : s === pao ? [48.2, 50.2] : [47.0, 48.8];
      const flee: [number, number] = s === cup ? [82.9, 84.6] : s === alg ? [83.0, 85.0] : s === pao ? [83.2, 85.4] : [82.8, 85.0];
      const join: [number, number] = s === cup ? [115.9, 116.8] : s === alg ? [116.4, 117.5] : s === pao ? [116.9, 118.0] : [117.4, 118.2];
      if (s !== bri) sweetPos(s, t, P, gather, flee, join); else P.copy(s.A);
      // para onde olhar
      let yaw = s.yaw0, lx = 0, ly = 0, open = 0, scared = 0, angry = 0, happy = 0, yawn = 0, sx = 1, sy = 1, rx = 0, rz = 0;
      const breathe = Math.sin(t * 1.6 + s.seed) * 0.022;
      // dormindo (antes do raio)
      const wakeT = s === cup ? 15.5 : s === alg ? 19.4 : s === pao ? 22.3 : s === bei ? 24.6 : 118.6;
      const asleep = t < wakeT;
      if (asleep) { open = 0; sy = 1 + breathe; sx = 1 - breathe * 0.5; rx = 0.1; }
      else open = 1;
      // olham para o brigadeiro dormindo (o momento cômico) e depois para cima, acompanhando o raio
      const lookBri = env(t, 28.4 + s.seed * 0.12, 28.9 + s.seed * 0.12, 30.7, 31.2);
      const lookUp = env(t, 30.9, 31.6, 35.6, 37.0);
      if (s !== bri) {
        yaw = lerp(yaw, yawTo(P, BRIG_A), lookBri);
        ly = lerp(ly, 0.9, lookUp); rx = lerp(rx, -0.16, lookUp);
        yaw = lerp(yaw, yawTo(P, CAKE_C) * 0.45, lookUp);
      }
      // valsa: assistem embaixo, de três quartos, balançando
      const watch = env(t, 47.0, 49.0, 59.4, 60.2);
      if (s !== bri && watch > 0) {
        const w = Math.sin(((t - 46.6) / 1.8) * Math.PI * 2 + s.seed * 0.7);
        yaw = lerp(yaw, yawTo(P, TOPPER) * 0.55, watch);
        ly = lerp(ly, 0.8, watch); rz += w * 0.1 * watch; rx = lerp(rx, -0.12, watch); happy = Math.max(happy, watch);
      }
      // perigo: congelam, assustados, olhando para a direita (de onde vem o barulho)
      const fear = env(t, 68.5, 68.8, 104.0, 106.0);
      if (s !== bri && fear > 0) {
        yaw = lerp(yaw, 1.1, env(t, 68.5, 68.9, 82.8, 83.2)); scared = Math.max(scared, fear * 0.9); lx = lerp(lx, 0.6, fear);
        sy *= 1 - fear * 0.08 + Math.sin(t * 38 + s.seed) * 0.012 * fear;
        if (t > 82.8 && t < 85.4) yaw = yawTo(s.G, s.S); // fugindo
      }
      // depois do roubo: tristes, olhando o Cravo lá em cima
      const sad = env(t, 103.4, 104.4, 115.6, 116.4);
      if (s !== bri && sad > 0) { yaw = lerp(yaw, yawTo(P, TOPPER) * 0.6, sad); ly = lerp(ly, 0.7, sad); rx = lerp(rx, -0.1, sad); scared = lerp(scared, 0, sad); happy = 0; }
      // juntando-se ao Cravo: decididos
      const resolve = prog(t, join[0], join[0] + 0.4);
      if (s !== bri && t >= join[0]) { yaw = t < join[1] ? yawTo(s.S, s.F) : lerp(yawTo(s.S, s.F), Math.PI / 2, prog(t, join[1], join[1] + 0.4)); angry = 0.55 * resolve; ly = 0; rx = 0; }
      // olhando o brigadeiro de novo (agora acorda!)
      const lookBri2 = env(t, 118.0, 118.3, 119.4, 120.0);
      if (s !== bri && lookBri2 > 0) { yaw = lerp(yaw, yawTo(P, bri.m.root.position), lookBri2 * 0.8); angry *= 1 - lookBri2; }
      const turnDoor = prog(t, 121.8, 122.4);
      if (s !== bri && turnDoor > 0) yaw = lerp(yaw, Math.PI / 2, turnDoor);

      // ── personalidade de cada um ──
      if (s === cup) {
        // acorda esticando: antecipação (agacha), estica alto, assenta com mola; pisca e olha em volta
        open = pw(t, [[15.5, 0], [15.6, 0.6], [15.7, 0.1], [15.85, 1]], E.linear);
        const sq = t < 15.9 ? 1 : t < 16.15 ? lerp(1, 0.78, prog(t, 15.9, 16.15, E.out)) : t < 16.45 ? lerp(0.78, 1.3, prog(t, 16.15, 16.45, E.outBack)) : 1 + 0.3 * Math.exp(-(t - 16.45) * 5) * Math.cos((t - 16.45) * 18);
        if (!asleep) { sy *= sq; sx /= Math.sqrt(sq); }
        lx += pw(t, [[16.9, 0], [17.15, -1], [17.45, 1], [17.7, 0]], E.inOut) * (1 - lookBri);
        happy = Math.max(happy, env(t, 16.4, 16.6, 28.0, 28.4));
        m.p.swirl.rotation.y = t * 0.3 + prog(t, 16.15, 16.8) * 3;
        m.p.cherry.rotation.z = Math.sin(t * 3.1) * 0.12 + wob(t, 16.45, 0.4, 3, 4);
        // piscadinha dupla vendo o brigadeiro roncar
        if (t > 29.8 && t < 30.4) open = 1 - bump(t, 29.8, 0.15) - bump(t, 30.05, 0.15);
      } else if (s === alg) {
        // boceja enorme, a nuvem incha; solta um "puf"; depois sorri, sonolento e feliz
        yawn = env(t, 18.4, 18.9, 19.15, 19.45);
        open = t < 19.4 ? 0 : pw(t, [[19.4, 0], [19.55, 0.55], [19.9, 0.55], [20.05, 1]], E.linear);
        m.p.cloud.position.y = 0.66 + Math.sin(t * 1.6) * 0.03 + yawn * 0.05;
        for (let i = 0; i < 8; i++) { const q = m.p['puff' + i]; if (q) q.scale.setScalar(1 + Math.sin(t * 2.2 + i * 1.7) * 0.05 + yawn * 0.18 + bump(t, 19.2, 0.4) * 0.22); }
        sy *= 1 + yawn * 0.12; rx -= yawn * 0.15;
        happy = Math.max(happy, env(t, 19.8, 20.0, 28.0, 28.4));
        rz += Math.sin(t * 30) * 0.05 * env(t, 19.8, 19.9, 20.2, 20.4) + Math.sin(t * 28) * 0.06 * env(t, 30.0, 30.1, 30.5, 30.7); // risadinha
        m.p.cloud.rotation.y = Math.sin(t * 0.7) * 0.2;
      } else if (s === pao) {
        // acorda emburrado: sobrancelhas, meio olho, tremidinha, vira de costas… e espia
        open = t < 22.3 ? 0 : pw(t, [[22.3, 0], [22.5, 0.45], [23.9, 0.45], [24.1, 0.8]], E.linear);
        angry = Math.max(angry, t >= 22.3 ? pw(t, [[22.3, 0], [22.5, 1], [28, 1], [29, 0.4], [46, 0.4], [47, 0]]) : 0);
        rz += Math.sin(t * 40) * 0.03 * env(t, 22.6, 22.7, 23.1, 23.25);
        yaw += pw(t, [[23.3, 0], [23.7, -1.1], [24.0, -1.1], [24.3, -0.55], [28.2, -0.55], [28.6, 0]], E.inOut) * (1 - lookBri * 0.6);
        lx += pw(t, [[24.0, 0], [24.3, 1], [28, 1], [28.4, 0]]);
        if (t > 29.8 && t < 30.8) ly += bump(t, 29.8, 1.0) * 1.0; // revira os olhos
        happy = Math.max(happy, watch * 0.6);
        const sweat = m.p.sweat as THREE.Sprite; sweat.visible = fear > 0.3;
        if (sweat.visible) { sweat.position.y = 0.42 - ((t * 0.8) % 1) * 0.15; (sweat.material as THREE.SpriteMaterial).opacity = 1 - ((t * 0.8) % 1); }
      } else if (s === bei) {
        // abre os olhos de uma vez, feliz, e dá três pulinhos (um com pirueta)
        open = t < 24.6 ? 0 : pw(t, [[24.6, 0], [24.7, 1]], E.linear);
        happy = Math.max(happy, t > 24.6 && t < 28.2 ? 1 : 0);
        let hop = 0;
        for (const [a, h] of [[24.9, 0.22], [25.4, 0.32], [25.95, 0.18]] as const) hop += bump(t, a, 0.42) * h;
        P.y += hop;
        yaw += prog(t, 25.4, 25.82, E.inOut) * Math.PI * 2;
        const land = wob(t, 25.32, 0.18, 4, 7) + wob(t, 25.82, 0.22, 4, 7) + wob(t, 26.37, 0.15, 4, 7);
        sy *= 1 - land; sx *= 1 + land * 0.5;
        m.p.ball.rotation.z = -lookBri * 0.3; // inclina a cabeça
        m.p.clove.rotation.z = Math.sin(t * 3.2 + 0.6) * 0.25 + wob(t, 25.82, 0.5, 3, 4);
        if (watch > 0) P.y += Math.abs(Math.sin(((t - 46.6) / 0.6) * Math.PI)) * 0.06 * watch;
      } else if (s === bri) {
        // dorme: ronca; nem o raio de lua acorda! …até o fim, quando acorda de susto e vem rolando
        const p = m.p;
        const awake = t >= 118.6;
        if (!awake) {
          const snore = bump(t, 29.5, 0.9);
          p.ball.position.set(0, 0.25 + Math.sin(t * 1.5) * 0.012, 0);
          p.ball.rotation.set(0, 0, Math.sin(t * 0.9) * 0.08);
          sy = 1 + Math.sin(t * 1.5) * 0.025 + snore * 0.12; sx = 1 - Math.sin(t * 1.5) * 0.015 + snore * 0.08;
          poseFace(m.face, t, { open: 0, seed: s.seed });
          o.position.copy(s.A); o.rotation.set(0, s.yaw0, 0); o.scale.set(sx, sy, sx);
        } else {
          // pulo de susto
          const jolt = bump(t, 118.6, 0.5);
          const from = s.A, to = s.F;
          const u = prog(t, 119.3, 120.2, E.inOut3);
          P.lerpVectors(from, to, u);
          P.y = jolt * 0.45;
          const dist = from.distanceTo(to), r = 0.22 * 1.38;
          const turns = Math.round(dist / (2 * Math.PI * r));
          p.ball.rotation.set(0, 0, u * turns * Math.PI * 2);
          p.ball.position.set(0, 0.25, 0);
          // trombada no Cravo e pose orgulhosa
          const bumpS = wob(t, 120.2, 0.25, 3.5, 6);
          o.position.copy(P);
          o.rotation.set(0, t < 120.2 ? lerp(s.yaw0, 0, prog(t, 118.9, 119.3)) : lerp(0, Math.PI / 2, prog(t, 120.4, 120.8)), 0);
          const sq = 1 - bumpS;
          o.scale.set(1 / Math.sqrt(sq), sq * (1 + jolt * 0.15), 1 / Math.sqrt(sq));
          const look = pw(t, [[118.9, 0], [119.0, -1], [119.1, 1], [119.2, -1], [119.3, 0]], E.linear);
          poseFace(m.face, t, { open: 1, scared: pw(t, [[118.6, 1], [119.0, 1], [119.25, 0]]), angry: t > 119.2 ? 0.8 : 0, lx: look, happy: t > 120.8 ? 0.6 : 0, seed: s.seed });
        }
        continue;
      }
      o.position.copy(P);
      o.rotation.set(rx, yaw, rz);
      o.scale.set(sx, sy, sx);
      poseFace(m.face, t, { open, lx: clamp(lx, -1, 1), ly: clamp(ly, -1, 1), scared, angry, happy, yawn, seed: s.seed });
    }
  };

  // ───────── Cravo ─────────
  const CP = new V3(), NP = new V3();
  const poseCravo = (t: number) => {
    let yaw = 0, lean = 0, tilt = 0, sy = 1, hy = 0, hx = 0, aL: [number, number] = [0, 0.06], aR: [number, number] = [0, -0.06], step = 0, stepAmp = 0;
    let open = 0, lx = 0, ly = 0, scared = 0, angry = 0, happy = 0, blush = 0;
    if (t < WALTZ[0]) {
      CP.set(C0[0], C0[1], C0[2]);
      open = t < 36.1 ? 0 : pw(t, [[36.1, 0], [36.2, 0.7], [36.3, 0.15], [36.5, 1]], E.linear);
      lx = pw(t, [[36.8, 0], [37.0, -1], [37.4, -1], [37.6, 1], [38.0, 1], [38.4, 0.4]]);
      hy = pw(t, [[38.1, 0], [38.6, 0.75], [41.5, 0.75], [41.8, -0.25], [42.6, -0.25], [42.9, 0.55], [44.5, 0.55], [44.9, 0.1]]);
      ly = pw(t, [[41.5, 0], [41.8, -0.8], [42.6, -0.8], [42.9, 0]]);
      happy = prog(t, 42.9, 43.3);
      blush = env(t, 41.6, 42.4, 60, 61);
      yaw = pw(t, [[44.5, 0], [44.9, 0.6]]);
      lean = bump(t, 44.5, 0.6) * 0.28;
      aR = [pw(t, [[44.6, 0], [45.1, -0.55]]), pw(t, [[44.6, -0.06], [45.1, 0.95]])];
      tilt = Math.sin(t * 1.2) * 0.02 * prog(t, 36.5, 37);
    } else if (t < 59.5) {
      const th = waltzTh(t);
      CP.set(WC.x - Math.cos(th) * 0.14, TOP, WC.z + Math.sin(th) * 0.14);
      NP.set(WC.x + Math.cos(th) * 0.14, TOP, WC.z - Math.sin(th) * 0.14);
      yaw = yawTo(CP, NP);
      const bar = (t - WALTZ[0]) / 1.8, beat = (t - WALTZ[0]) / 0.6;
      const dancing = env(t, WALTZ[0], WALTZ[0] + 0.6, WALTZ[1] - 0.4, WALTZ[1]);
      CP.y += Math.abs(Math.sin(beat * Math.PI)) * 0.018 * dancing + Math.max(0, Math.sin(bar * Math.PI * 2)) * 0.02 * dancing;
      tilt = Math.sin(bar * Math.PI * 2) * 0.08 * dancing;
      aR = [-0.5, 0.95]; aL = [-0.9, -0.2];
      step = beat * Math.PI; stepAmp = dancing * 0.6;
      open = 1; happy = 1; blush = 0.6; lx = 0; ly = 0.15;
      // fim da dança: inclinam um para o outro
      lean = env(t, 57.2, 57.8, 58.8, 59.4) * 0.2;
      if (t > 56.4) { aL = [lerp(-0.9, -0.4, prog(t, 56.4, 57)), -0.1]; }
      hy = pw(t, [[59.2, 0], [59.5, 0.4]]);
    } else if (t < 87.6) {
      // ouviu algo… alarme; abraça a Canela, olhando para a porta
      const th = waltzTh(WALTZ[1]);
      const endP = T0.set(WC.x - Math.cos(th) * 0.14, TOP, WC.z + Math.sin(th) * 0.14);
      const hold = new V3(-0.1, TOP, 0.12);
      const u = prog(t, 70.2, 70.9);
      CP.lerpVectors(endP, hold, u);
      yaw = lerp(Math.PI / 2, 1.0, prog(t, 59.6, 60.2));
      hy = pw(t, [[59.5, 0.4], [59.7, 0.75], [60.2, 0.2], [70.2, 0.2], [70.8, 0.1]]);
      lx = pw(t, [[59.5, 0], [59.7, 1], [70, 1], [70.6, 0.6]]);
      ly = -0.3;
      open = 1; scared = pw(t, [[59.5, 0], [59.9, 0.4], [68.5, 0.4], [68.8, 0.75]]); happy = 1 - prog(t, 59.5, 60);
      aR = [lerp(-0.5, -0.3, u), lerp(0.95, 0.5, u)]; aL = [0, 0.06];
      sy = 1 - scared * 0.04;
      if (t > 87.2) yaw = lerp(1.0, 2.95, prog(t, 87.2, 87.8));
    } else if (t < 99.4) {
      // o roubo
      const p0 = new V3(-0.1, TOP, 0.12), p1 = new V3(-0.12, TOP, 0.2);
      CP.lerpVectors(p0, p1, prog(t, 88.0, 88.5));
      yaw = 2.95;
      open = 1; scared = pw(t, [[87.6, 0.6], [88.8, 0.6], [89.0, 1]]);
      // segura a mão dela até ela soltar
      aR = [pw(t, [[87.6, -0.3], [89.5, -0.3], [89.7, -1.2], [91.8, -0.9], [92.1, -1.45]]), pw(t, [[87.6, 0.5], [89.5, 0.5], [89.7, 0.3], [92.1, 0.15]])];
      aL = [pw(t, [[90.6, 0], [90.9, -0.6], [92.0, -0.2]]), 0.1];
      lean = bump(t, 90.3, 0.6) * 0.15;
      // corre atrás (fica lento na câmera lenta) e chega na beira
      const E2 = new V3(-0.05, TOP, -0.46);
      const fromRun = T0.set(-0.12, TOP, 0.2);
      const k1 = prog(t, 92.2, 94.0, E.in) * 0.42, k2 = prog(t, 94.0, 98.6, E.out) * 0.58;
      if (t > 92.2) { CP.lerpVectors(fromRun, E2, k1 + k2); yaw = yawTo(fromRun, E2); step = (t < 94 ? (t - 92.2) * 16 : 1.8 * 16 + (t - 94) * 5.5); stepAmp = env(t, 92.2, 92.4, 98.4, 98.7); lean = 0.12 * stepAmp; }
      if (t > 98.4) { lean = lerp(0.12, 0.42, prog(t, 98.4, 99.0)); aR = [-1.7, 0.2]; aL = [-1.2, -0.2]; sy = 1 - prog(t, 98.5, 99.2) * 0.12; }
      ly = t > 98.4 ? -0.9 : 0;
      hy = t > 92.2 ? 0 : pw(t, [[89.5, 0], [89.8, 0.5]]);
      if (t < 87.8) yaw = lerp(1.0, 2.95, prog(t, 87.2, 87.8));
    } else if (t < 106.8) {
      // sozinho na beira; se vira devagar e vê o buquê
      const E2 = new V3(-0.05, TOP, -0.46), Bp = new V3(0.03, TOP, -0.29);
      CP.copy(E2);
      const turn = prog(t, 104.6, 105.5);
      yaw = lerp(Math.PI * 0.95, 2 * Math.PI, turn);
      lean = lerp(0.42, 0.1, prog(t, 99.4, 101.0)) + turn * 0.05;
      sy = lerp(0.88, 0.96, prog(t, 99.4, 101));
      aR = [lerp(-1.7, 0, prog(t, 99.6, 100.6)), lerp(0.2, 0.06, prog(t, 99.6, 100.6))]; aL = [lerp(-1.2, 0, prog(t, 99.6, 100.6)), -0.06];
      ly = pw(t, [[104.6, -0.9], [105.4, -0.3], [105.6, -1]]); open = pw(t, [[100.6, 1], [100.9, 0.55], [104.4, 0.55], [104.8, 1]]);
      hx = 0.18; scared = 0.2;
      if (t > 105.9) { CP.lerpVectors(E2, Bp, prog(t, 105.9, 106.6)); step = (t - 105.9) * 10; stepAmp = env(t, 105.9, 106.0, 106.5, 106.7) * 0.5; }
      happy = 0;
    } else if (t < 112.2) {
      // pega o buquê, aperta no peito… olha para a porta, decidido
      CP.set(0.03, TOP, -0.29);
      const crouch = env(t, 107.2, 107.6, 108.1, 108.5);
      sy = 1 - crouch * 0.2; lean = crouch * 0.5 + 0.06;
      aR = [pw(t, [[107.4, 0], [107.8, -0.6], [108.1, -0.6], [108.5, -1.35], [112.2, -1.35]]), pw(t, [[107.4, 0.06], [107.8, 0.3], [108.5, -0.25]])];
      aL = [pw(t, [[108.4, 0], [108.7, -1.2]]), pw(t, [[108.4, -0.06], [108.7, 0.3]])];
      const squeeze = env(t, 108.6, 108.8, 109.2, 109.5);
      sy *= 1 - squeeze * 0.04; tilt = Math.sin(t * 30) * 0.015 * squeeze;
      ly = pw(t, [[107.0, -1], [108.6, -1], [108.9, -0.6], [109.8, -0.6], [110.0, 0]]);
      open = pw(t, [[108.7, 1], [108.9, 0.5], [109.6, 0.5], [109.8, 1]]);
      hy = pw(t, [[109.9, 0], [110.3, 0.95], [110.6, 0.95], [111.0, 0.3]]);
      yaw = pw(t, [[110.4, 0], [111.0, 0.75]]);
      lx = pw(t, [[109.9, 0], [110.2, 1], [111, 0.5]]);
      angry = pw(t, [[110.5, 0], [110.8, 0.9]]);
      hx = pw(t, [[107, 0.2], [109.6, 0.2], [110.0, -0.05]]);
    } else if (t < 115.6) {
      // corre até a beira e pula do bolo pela primeira vez
      const B = new V3(0.03, TOP, -0.29), Ed = new V3(0.36, TOP, 0.43), L = v3(LAND), F = v3(CRAVO_F);
      angry = 0.9; open = 1;
      aR = [-1.35, -0.25]; aL = [-0.4, 0.1];
      if (t < 113.2) { CP.lerpVectors(B, Ed, prog(t, 112.3, 113.05, E.inOut)); yaw = yawTo(B, Ed); step = (t - 112.3) * 18; stepAmp = env(t, 112.3, 112.4, 112.95, 113.05); const crouch = bump(t, 112.95, 0.3); sy = 1 - crouch * 0.22; lean = crouch * 0.3; }
      else if (t < 114.2) {
        const u = (t - 113.2) / 1.0;
        CP.lerpVectors(Ed, L, u); CP.y = lerp(TOP, 0, u) + 4 * 0.7 * u * (1 - u) * 1;
        yaw = yawTo(Ed, L); sy = 1 + bump(t, 113.2, 0.5) * 0.18; lean = -0.15 + u * 0.3;
        aR = [-1.35, -0.6]; aL = [-2.4 + u, -0.4];
      } else {
        const land = wob(t, 114.2, 0.3, 2.5, 5);
        sy = 1 - Math.max(0, land) * 1.0 - bump(t, 114.2, 0.25) * 0.25;
        CP.copy(L);
        if (t > 114.8) { CP.lerpVectors(L, F, prog(t, 114.8, 115.5)); step = (t - 114.8) * 12; stepAmp = env(t, 114.8, 114.9, 115.4, 115.5) * 0.7; }
        yaw = lerp(yawTo(Ed, L), Math.PI / 2, prog(t, 114.5, 115.0));
        lean = bump(t, 114.2, 0.4) * 0.35;
      }
    } else {
      // na frente da turma
      CP.copy(v3(CRAVO_F));
      yaw = Math.PI / 2 + pw(t, [[116.0, 0], [116.3, -1.9], [118.2, -1.9], [118.5, -0.6], [119.6, -0.6], [120.0, 0]]); // olha os amigos chegando
      const bumpB = wob(t, 120.2, 0.12, 3, 6);
      tilt = bumpB; CP.z += Math.max(0, bumpB) * 0.1;
      open = 1; angry = t < 116 ? 0.9 : pw(t, [[116, 0.9], [116.3, 0.2], [121.6, 0.2], [122.0, 0.9]]); happy = env(t, 116.4, 116.8, 121.4, 121.8);
      aR = [-1.35, -0.25]; aL = [0, 0.06];
      if (t > 122.4) { aR = [pw(t, [[126.2, -1.35], [126.8, -2.3]]), pw(t, [[126.2, -0.25], [126.8, -0.35]])]; } // ergue o buquê, valente
      lx = t > 118.0 && t < 120.0 ? 1 : 0;
    }
    fig(cravo, { pos: CP, yaw, lean, tilt, sy, hy, hx, aL, aR, step, stepAmp });
    poseFace(cravo.face, t, { open, lx, ly, scared, angry, happy, seed: 7, flat: env(t, 89.0, 89.3, 110.4, 110.8) });
    // sobrancelhas (decisão)
    for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; brows[i].rotation.z = Math.PI / 2 + s * (0.15 - angry * 0.5 + scared * 0.35); brows[i].position.y = 0.044 + scared * 0.008 - angry * 0.004; brows[i].visible = open > 0.3; }
    blushC.opacity = 0.42 + blush * 0.45;
  };

  // ───────── Canela ─────────
  const poseCanela = (t: number) => {
    let yaw = 0, lean = 0, tilt = 0, sy = 1, hy = 0, hx = 0, aL: [number, number] = [0, -0.06], aR: [number, number] = [0, 0.06], step = 0, stepAmp = 0;
    let open = 0, lx = 0, ly = 0, scared = 0, happy = 0, blush = 0, vis = true;
    if (t < WALTZ[0]) {
      NP.set(N0[0], N0[1], N0[2]);
      open = t < 40.3 ? 0 : pw(t, [[40.3, 0], [40.45, 0.6], [40.6, 0.2], [40.8, 1]], E.linear);
      hy = pw(t, [[41.0, 0], [41.4, -0.75], [41.5, -0.75], [41.8, 0.3], [42.6, 0.3], [42.9, -0.55], [45.3, -0.55], [45.7, -0.1]]);
      lx = pw(t, [[40.9, 0], [41.1, -0.6], [41.5, -0.6], [41.8, 0]]);
      ly = pw(t, [[41.5, 0], [41.8, -0.8], [42.6, -0.8], [42.9, 0]]);
      happy = prog(t, 42.9, 43.3);
      blush = env(t, 41.7, 42.5, 60, 61);
      yaw = pw(t, [[45.3, 0], [45.7, -0.6]]);
      aL = [pw(t, [[45.4, 0], [45.9, -0.55]]), pw(t, [[45.4, -0.06], [45.9, -0.95]])];
      aR = [-0.5, 0.25];
      hx = -0.08 * blush; tilt = 0.06 * blush;
    } else if (t < 59.5) {
      const th = waltzTh(t);
      NP.set(WC.x + Math.cos(th) * 0.14, TOP, WC.z - Math.sin(th) * 0.14);
      CP.set(WC.x - Math.cos(th) * 0.14, TOP, WC.z + Math.sin(th) * 0.14);
      yaw = yawTo(NP, CP);
      const bar = (t - WALTZ[0]) / 1.8, beat = (t - WALTZ[0]) / 0.6;
      const dancing = env(t, WALTZ[0], WALTZ[0] + 0.6, WALTZ[1] - 0.4, WALTZ[1]);
      NP.y += Math.abs(Math.sin(beat * Math.PI)) * 0.018 * dancing + Math.max(0, Math.sin(bar * Math.PI * 2)) * 0.02 * dancing;
      tilt = -Math.sin(bar * Math.PI * 2) * 0.08 * dancing;
      aL = [-0.5, -0.95]; aR = [-0.3, 0.9 + Math.sin(bar * Math.PI * 2) * 0.15];
      open = 1; happy = 1; blush = 0.6; ly = 0.15;
      hx = -0.1; hy = Math.sin(bar * Math.PI * 2) * 0.2 * dancing;
      lean = env(t, 57.2, 57.8, 58.8, 59.4) * 0.2;
      step = beat * Math.PI; stepAmp = dancing * 0.6;
      if (t > 59.2) hy = pw(t, [[59.2, 0], [59.5, -0.5]]);
    } else if (t < 87.6) {
      const th = waltzTh(WALTZ[1]);
      const endP = T0.set(WC.x + Math.cos(th) * 0.14, TOP, WC.z - Math.sin(th) * 0.14);
      const hold = new V3(0.0, TOP, -0.03);
      const u = prog(t, 70.2, 70.9);
      NP.lerpVectors(endP, hold, u);
      yaw = lerp(-Math.PI / 2, -2 * Math.PI + 1.0, prog(t, 59.8, 60.4));
      yaw = lerp(yaw, 1.0, u);
      hy = pw(t, [[59.5, -0.5], [59.9, -0.9], [60.4, 0.1]]);
      open = 1; scared = pw(t, [[59.8, 0], [60.2, 0.5], [68.5, 0.5], [68.8, 0.85]]); happy = 1 - prog(t, 59.6, 60);
      aL = [lerp(-0.5, -0.9, u), lerp(-0.95, -0.7, u)]; aR = [lerp(-0.3, -0.8, u), lerp(0.9, 0.2, u)];
      lx = 0.5; ly = -0.2;
      lean = -u * 0.05;
      if (t > 87.2) yaw = lerp(1.0, 2.95, prog(t, 87.2, 87.8));
    } else if (t < 99.4) {
      const hold = new V3(0.0, TOP, -0.03), back = new V3(0.04, TOP, 0.1);
      NP.lerpVectors(hold, back, prog(t, 88.0, 88.5));
      yaw = t < 87.8 ? lerp(1.0, 2.95, prog(t, 87.2, 87.8)) : 2.95;
      open = 1; scared = pw(t, [[87.6, 0.7], [88.8, 0.7], [89.0, 1]]);
      aL = [-0.5, -0.7]; aR = [-0.4, 0.2];
      // solta a mão, corre e agarra a cereja
      if (t > 89.5) { aL = [pw(t, [[89.5, -0.5], [89.8, 0]]), pw(t, [[89.5, -0.7], [89.8, -0.1]])]; }
      if (t > 89.7) {
        const grab = new V3(0.0, TOP, -0.17);
        NP.lerpVectors(back, grab, prog(t, 89.7, 90.25, E.inOut));
        yaw = yawTo(back, grab);
        step = (t - 89.7) * 16; stepAmp = env(t, 89.7, 89.8, 90.15, 90.25);
        lean = 0.15 * stepAmp;
        scared = 0.3; // determinada
      }
      if (t > 90.25) {
        // abraçada na cereja; erguida com ela
        cherryAt(t, T1);
        NP.set(T1.x, Math.max(TOP, T1.y - 0.4), T1.z + 0.14);
        yaw = Math.PI;
        aL = [-1.5, -0.35]; aR = [-1.5, 0.35];
        lean = 0.1;
        scared = pw(t, [[90.6, 0.3], [90.8, 1]]);
        // olha para trás, para ele, e estende a mão do buquê
        hy = pw(t, [[94.3, 0], [94.8, 1.25]]); lx = pw(t, [[94.3, 0], [94.8, 1]]);
        if (t > 94.6) { aR = [pw(t, [[94.6, -1.5], [95.0, 0.9], [96.4, 0.9], [97.2, -1.4]]), pw(t, [[94.6, 0.35], [95.0, 0.6]])]; }
        tilt = Math.sin(t * 7) * 0.05;
        // na beira: escorrega e fica pendurada
        if (t > 96.4) { NP.set(T1.x, T1.y - 0.6, T1.z + 0.05); aL = [-3.0, -0.2]; aR = [pw(t, [[96.4, 0.9], [97.2, -3.0]]), 0.2]; lean = 0; hx = -0.3; }
      }
      vis = t < 98.6;
    } else if (t < 102.2) {
      // levada pela porta, sentadinha agarrada na cereja, olhando para trás
      cherryAt(t, T1);
      NP.set(T1.x - 0.04, T1.y - 0.4, T1.z + 0.06);
      exitPath.at((t - 99.4) * 3.0, T2, Q0);
      const fw = new V3(1, 0, 0).applyQuaternion(Q0);
      yaw = Math.atan2(fw.x, fw.z) + Math.PI / 2;
      aL = [-1.5, -0.35]; aR = [-1.5, 0.35]; hy = 1.3; lx = 1; open = 1; scared = 0.6;
      vis = t < 101.85;
    } else vis = false;
    fig(canela, { pos: NP, yaw, lean, tilt, sy, hy, hx, aL, aR, step, stepAmp, vis });
    poseFace(canela.face, t, { open, lx, ly, scared, happy, seed: 9, flat: env(t, 59.6, 60.0, 103, 104) });
    blushN.opacity = 0.42 + blush * 0.45;
    if (veil) { const v = veil; const spin = t > WALTZ[0] && t < WALTZ[1] ? env(t, WALTZ[0], WALTZ[0] + 1, WALTZ[1] - 1, WALTZ[1]) : 0; v.rotation.set(-0.3 - 0.2 * spin + Math.sin(t * 2.1) * 0.03, 0, Math.sin(t * 3.4) * 0.05 + spin * 0.18); }
  };

  // ───────── buquê ─────────
  const poseBouquet = (t: number) => {
    bouquet.visible = true;
    bouquet.scale.setScalar(1);
    if (t < DROP_T) {
      canela.root.updateMatrixWorld(true);
      canela.arms[1].localToWorld(bouquet.position.set(0.04, -0.17, 0.06));
      bouquet.rotation.set(0, canela.root.rotation.y, 0);
      bouquet.visible = canela.root.visible;
      return;
    }
    const Lb = T1.set(0.07, TOP + 0.03, -0.12);
    if (t < 107.9) {
      // queda em câmera lenta, girando
      const u = prog(t, DROP_T, 98.0, E.inOut);
      bouquet.position.lerpVectors(dropPos, Lb, u);
      bouquet.position.y = lerp(dropPos.y, Lb.y, prog(t, DROP_T, 98.0, E.in)) + bump(t, DROP_T, 0.8) * 0.05;
      bouquet.position.y += wob(t, 98.0, 0.02, 3, 6);
      bouquet.rotation.set(lerp(0, Math.PI * 1.5, u), u * 2, lerp(0, Math.PI / 2, u));
      if (t >= 98.0) bouquet.rotation.set(Math.PI / 2, 2, Math.PI / 2);
      return;
    }
    // na mão do Cravo
    cravo.root.updateMatrixWorld(true);
    cravo.arms[1].localToWorld(T2.set(0.035, -0.2, 0.04));
    const u = prog(t, 107.9, 108.2);
    bouquet.position.lerpVectors(Lb, T2, u);
    bouquet.rotation.set(lerp(Math.PI / 2, 0, u), lerp(2, cravo.root.rotation.y, u), lerp(Math.PI / 2, 0, u));
    bouquet.scale.setScalar(1 - env(t, 108.6, 108.8, 109.2, 109.5) * 0.12);
  };

  // ───────── formigas ─────────
  const poseAnts = (t: number) => {
    for (const a of heroes) a.root.visible = false;
    swarm.begin();
    const show = (a: AntModel, scale = 1) => { a.root.visible = true; a.root.scale.setScalar(scale); };
    // 1) espiando pela fresta
    if (t >= 60.4 && t < 64.4) {
      const a0 = heroes[0], a1 = heroes[1];
      if (t < 63.9) show(a0); a0.root.position.set(lerp(15.55, 14.95, prog(t, 61.0, 62.3, E.inOut)) - bump(t, 62.0, 0.4) * 0.05, FLOOR, 4.75); a0.root.rotation.set(0, Math.PI, 0);
      poseAnt(a0, t, { walk: env(t, 61.6, 61.7, 62.2, 62.3), ph: t * 15, wiggle: 1, lx: pw(t, [[62.4, 0], [62.6, -1], [62.9, -1], [63.1, 1], [63.4, 1], [63.6, 0]]), ly: 0.2, seed: 1 });
      a0.head.rotation.y = pw(t, [[62.4, 0], [62.6, 0.4], [62.9, 0.4], [63.1, -0.4], [63.4, -0.4], [63.6, 0]]);
      if (t > 63.2) { show(a1); a1.root.position.set(lerp(15.6, 15.15, prog(t, 63.3, 64.0)), FLOOR, 5.35); a1.root.rotation.set(0, Math.PI + 0.2, 0); poseAnt(a1, t, { walk: 0.4, ph: t * 15, wiggle: 1, seed: 2 }); }
    }
    // 2) a fila: as 8 primeiras são as "atrizes", o resto é multidão; vão até a redoma
    if (t >= 63.9 && t < 81.4) {
      for (let i = 0; i < STREAM.n; i++) {
        const s = (t - STREAM.t0) * STREAM.v - i * STREAM.gap;
        if (s < 0 || s > floorPath.total) continue;
        if (i === 1 && t < 64.4) continue;
        if (i < 8) { const a = heroes[i]; show(a); floorPath.at(s, a.root.position, a.root.quaternion); poseAnt(a, t, { walk: 1, ph: t * 15.5 + i, seed: i, angry: 0.3 }); }
        else { floorPath.at(s, T0, Q0); swarm.put(T0, Q0, 1, t * 15.5 + i * 1.3); }
      }
    }
    if (t >= 81.4 && t < 93.8) {
      // a multidão continua chegando até a redoma cair
      for (let i = 8; i < STREAM.n; i++) { const s = (t - STREAM.t0) * STREAM.v - i * STREAM.gap; if (s < 0 || s > floorPath.total) continue; floorPath.at(s, T0, Q0); swarm.put(T0, Q0, 1, t * 15.5 + i * 1.3); }
      // 3) levantam a redoma (empurram, ela tomba para trás)
      if (t < 85.0) for (let i = 0; i < 6; i++) {
        const a = heroes[i]; show(a);
        const th = -0.35 + i * 0.36, r = 1.86 - prog(t, 81.4, 81.9) * 0.18;
        a.root.position.set(Math.cos(th) * r, 0, Math.sin(th) * r);
        a.root.rotation.set(0, Math.PI - th, 0);
        const push = env(t, 81.8, 82.0, 82.7, 83.0);
        poseAnt(a, t, { walk: env(t, 81.4, 81.5, 81.85, 81.95), ph: t * 15 + i, rear: push * 0.9, arms: push, angry: 0.8 * push, scared: prog(t, 83.6, 83.8) * env(t, 83.6, 83.8, 84.4, 84.8), seed: i });
        if (t > 83.8) { a.root.position.y = bump(t, 83.8 + i * 0.03, 0.35) * 0.18; }
      }
      // 4) sobem o bolo
      if (t >= 83.9 && t < 87.8) for (let k = 0; k < cakePaths.length; k++) for (let i = 0; i < 7; i++) {
        const s = (t - 83.9 - k * 0.15) * 1.05 - i * 0.38;
        const p = cakePaths[k];
        if (s < 0 || s > p.total) continue;
        p.at(s, T0, Q0); swarm.put(T0, Q0, 0.85, t * 16 + i + k);
      }
    }
    // 5) a turma da cereja no alto do bolo
    if (t >= 87.6 && t < 98.6) {
      const c = cherryAt(t, T1);
      for (let i = 0; i < 4; i++) {
        const a = heroes[i]; show(a, 0.62);
        const sl = crewSlots[i];
        const slot = T2.set(c.x + sl[0], TOP, c.z + sl[2] + (t < 89.2 ? 0 : 0));
        const climb = prog(t, 87.6 + i * 0.1, 88.3 + i * 0.1, E.out);
        if (climb < 1) {
          // subindo pela parede de trás e chegando ao topo
          const wallP = T0.set(slot.x, TOP - 0.35, -0.6);
          if (climb < 0.5) { a.root.position.lerpVectors(wallP, T0.set(slot.x, TOP, -0.6), climb * 2); a.root.quaternion.setFromRotationMatrix(WALL_BASIS); }
          else { a.root.position.lerpVectors(T0.set(slot.x, TOP, -0.58), slot, (climb - 0.5) * 2); a.root.rotation.set(0, Math.atan2(-(c.z - slot.z), c.x - slot.x + 1e-4), 0); }
        } else {
          a.root.position.copy(slot);
          a.root.rotation.set(0, Math.atan2(-(c.z - slot.z), c.x - slot.x + 1e-4), 0);
        }
        const lift = t > 88.6 ? 1 : 0;
        const walking = env(t, 91.6, 91.8, 98.4, 98.6);
        poseAnt(a, t, { walk: climb < 1 ? 1 : walking, ph: t * (t > 94 ? 6 : 15) + i, rear: lift * 0.7, arms: lift, angry: 0.6, seed: i });
        if (t > 96.4) { const d = prog(t, 96.4, 98.4); a.root.position.y -= d * 0.45; a.root.rotation.z -= d * 1.2 * (i < 2 ? 1 : 0.6); }
      }
    }
    // 6) saindo pela porta com a cereja (e a Canela)
    if (t >= 99.4 && t < 103.0) {
      const sc = (t - 99.4) * 3.0;
      for (let i = 0; i < 4; i++) {
        const a = heroes[i]; show(a, 0.95);
        const off = [0.25, 0.25, -0.25, -0.25][i], side = [0.22, -0.22, 0.22, -0.22][i];
        exitPath.at(sc + off, a.root.position, a.root.quaternion);
        a.root.position.add(T0.set(0, 0, 1).applyQuaternion(a.root.quaternion).multiplyScalar(side));
        poseAnt(a, t, { walk: 1, ph: t * 17 + i, rear: 0.35, arms: 1, seed: i });
      }
      for (let i = 0; i < 9; i++) { const s = sc - 0.7 - i * 0.4; if (s < 0 || s > exitPath.total) continue; exitPath.at(s, T0, Q0); swarm.put(T0, Q0, 1, t * 16 + i); }
    }
    swarm.end();
  };

  // ───────── rainha ─────────
  const poseQueen = (t: number) => {
    const on = t >= 72.0 && t < 102.4;
    queen.root.visible = on;
    if (!on) return;
    const Qo = T0.set(17.2, FLOOR, 4.0), Qi = T1.set(13.6, FLOOR, 4.6);
    const walkIn = prog(t, 73.2, 74.8, E.inOut);
    const exit = prog(t, 101.0, 101.9, E.in);
    queen.root.position.lerpVectors(Qo, Qi, walkIn).lerp(Qo, exit);
    const turn = prog(t, 100.3, 100.9, E.inOut);
    queen.root.rotation.set(0, Math.PI - turn * Math.PI, 0);
    const walking = env(t, 73.2, 73.4, 74.6, 74.8) + env(t, 101.0, 101.1, 101.8, 101.9);
    const ph = t * 6;
    for (const L of queen.legs) { L.hip.rotation.y = Math.sin(ph + L.ph) * 0.3 * walking; L.hip.rotation.x = Math.max(0, Math.cos(ph + L.ph)) * 0.25 * L.s * walking; }
    queen.body.position.y = Math.abs(Math.sin(ph)) * 0.02 * walking;
    queen.body.scale.set(1, 1 + Math.sin(t * 1.4) * 0.012, 1);
    // queixo erguido (vaidosa), olha para o balcão; aponta
    queen.head.rotation.set(0, pw(t, [[75.2, 0], [75.6, -0.15]]), pw(t, [[74.6, -0.05], [75.4, -0.05], [75.8, 0.16], [76.5, 0.16], [76.8, 0.06]]));
    const point = env(t, 76.5, 76.95, 79.0, 79.6, E.outBack);
    const A = queen.arms[1];
    A.shoulder.rotation.set(-0.15 * (1 - point), -0.33 * point, lerp(0.1, 2.1, point) + wob(t, 76.95, 0.08, 3, 5));
    A.elbow.rotation.z = lerp(0.5, -1.12, point);
    const B = queen.arms[0];
    B.shoulder.rotation.set(0.15, 0, 0.1 + Math.sin(t * 1.3) * 0.04 + env(t, 75.2, 75.5, 75.9, 76.2) * 0.3);
    B.elbow.rotation.z = 0.5;
    queen.thorax.rotation.z = -0.22 + point * 0.06;
    for (const [i, g] of queen.antennae.entries()) { g.rotation.z = Math.sin(t * 2.4 + i) * 0.15; g.rotation.x = Math.sin(t * 1.9 + i * 2) * 0.12; }
    const crownBob = Math.sin(t * 1.4) * 0.03;
    queen.crown.rotation.z = -0.16 + crownBob;
    setQueenSpell(queen, pw(t, [[74.8, 0.08], [75.1, 0.7], [75.9, 0.22]]));
    const swish = env(t, 100.3, 100.6, 100.9, 101.6) * (t < 100.9 ? 1 : 1);
    waveCape(queen, t, 0.35 + walking * 0.5, swish * 0.9);
    poseFace(queen.face, t, { open: pw(t, [[74.9, 0.75], [75.1, 1], [75.5, 1], [75.7, 0.7]]), ly: pw(t, [[75.6, 0], [76.0, -0.4]]), lx: 0, angry: 0.45, happy: 0.4, seed: 3 });
  };

  // ═════════════════════════ PARTÍCULAS ═════════════════════════
  const acc: Record<string, number> = {};
  const every = (id: string, rate: number, dt: number, fn: () => void) => { acc[id] = (acc[id] ?? 0) + rate * dt; while (acc[id] >= 1) { acc[id] -= 1; fn(); } };
  const SPARK = new THREE.Color(1.5, 1.7, 2.3), GOLD = new THREE.Color(2.1, 1.6, 0.8);
  const fall = (pos: THREE.Vector3, n: number, spread = 0.2, color = SPARK, size = 1) => {
    for (let i = 0; i < n; i++) {
      const s = sprite(TEX.star, color, R(0.06, 0.13) * size); s.position.copy(pos).add(new V3(R(-spread, spread), R(-0.08, 0.08), R(-spread, spread)));
      fx.root.add(s); fx.list.push({ obj: s, kind: 'sprite', v: new V3(R(-0.06, 0.06), R(-0.55, -0.28), R(-0.06, 0.06)), life: R(0.8, 1.3), t: 0, twinkle: true } as never);
    }
  };
  const zzz = (pos: THREE.Vector3, size = 1) => { const z = zSprite(); z.scale.setScalar(0.2 * size); z.position.copy(pos); fx.root.add(z); fx.list.push({ obj: z, kind: 'sprite', v: new V3(0.12, 0.3, 0.05), life: 1.4, t: 0, sway: R(0, 6), baseOp: 1, grow: 0.25 } as never); };
  const petal = (pos: THREE.Vector3) => { const s = sprite(TEX.heart, new THREE.Color(1.6, 0.7, 0.9), R(0.04, 0.07), 1, false); s.position.copy(pos); fx.root.add(s); fx.list.push({ obj: s, kind: 'sprite', v: new V3(R(-0.05, 0.05), R(-0.12, -0.05), R(0.02, 0.08)), life: R(2, 3), t: 0, sway: R(0, 6), baseOp: 0.95 } as never); };
  const timeScale = (t: number) => 1 - env(t, 94.0, 94.4, 98.6, 99.2) * 0.65;
  const emit = (t: number, dt: number) => {
    if (orb.visible) {
      every('trail', 26, dt, () => fall(orb.position, 1, 0.12));
      const dusting = env(t, 14.8, 15.0, 15.6, 15.8) + env(t, 17.9, 18.0, 18.5, 18.7) + env(t, 21.6, 21.8, 22.2, 22.4) + env(t, 24.3, 24.4, 24.7, 24.9) + env(t, 26.5, 26.6, 27.0, 27.2) + env(t, 27.4, 27.5, 27.9, 28.1) * 2;
      if (dusting > 0) every('dust', 34 * dusting, dt, () => fall(orb.position, 1, 0.3));
      if (t > 32.5 && t < 35.2) every('spiral', 30, dt, () => fall(orb.position, 1, 0.1));
    }
    // poeira de lua no raio e luzinhas
    if (t < 13 && t > 4.5) every('wonder', 4, dt, () => fall(new V3(R(-3.5, 3.5), R(1.8, 3.6), R(-0.8, 2.4)), 1, 0.05, SPARK, 0.8));
    // roncos do brigadeiro
    if (t < 118.6) every('z', t > 29.4 && t < 30.4 ? 2.5 : 0.75, dt, () => zzz(new V3(BRIG_A.x + 0.2, 0.75, BRIG_A.z), t > 29.4 && t < 30.4 ? 1.6 : 1));
    // amor: corações e brilhos durante a valsa
    if (t > 46.8 && t < 59.0) {
      every('love', 1.3, dt, () => fx.hearts(T0.set(WC.x, TOP + 0.55, WC.z), 1, 0.55));
      every('lovesp', 3, dt, () => fx.sparkle(T0.set(WC.x + R(-0.4, 0.4), TOP + R(0.1, 0.7), WC.z + R(-0.4, 0.4)), GOLD, 1, 0.05));
    }
    if (t > 53.6 && t < 56.8) every('cherrysp', 2.5, dt, () => fx.sparkle(T0.copy(cherry.position).add(new V3(0, 0.05, 0)), GOLD, 1, 0.12));
    // pétalas do buquê caindo devagar
    if (t > DROP_T && t < 98) every('petal', 3, dt, () => petal(bouquet.position));
  };

  // ═════════════════════════ LUZ E COR (por cena) ═════════════════════════
  const grade = stage.grade.uniforms;
  const tintNight = new THREE.Color(0.9, 0.96, 1.12), tintLove = new THREE.Color(1.07, 0.97, 1.0), tintDanger = new THREE.Color(0.86, 0.96, 1.1), tintSad = new THREE.Color(0.9, 0.93, 1.08), tintHope = new THREE.Color(1.06, 1.0, 0.95);
  const tc = new THREE.Color();
  const light = (t: number) => {
    const sad = env(t, 103.4, 105.2, 110.8, 112.2);
    sun.intensity = 1.7 * (1 - sad * 0.7) * (1 + env(t, 121.6, 123, 140, 141) * 0.15) * (1 - env(t, 60.4, 60.6, 68.4, 68.6) * 0.25);
    hemi.intensity = NIGHT.hemi * (1 - sad * 0.4) + env(t, 35.4, 38, 59, 61) * 0.1;
    set.shaft.uniforms.uI.value = 0.075 * (1 - sad * 0.85) + env(t, 12.0, 12.4, 13.0, 14.0) * 0.05;
    set.shaft.uniforms.uT.value = t;
    set.dustMat.opacity = 0.85 * (1 - sad * 0.8);
    set.moveDust(t);
    // porta: luz quente de fora
    const op = clamp(-set.door.rotation.y / DOOR.open, 0, 1);
    if (rim) rim.intensity = t > 60 && t < 104 ? 0.18 + op * 1.6 : 0.06;
    // luz mágica
    if (t > 71.8 && t < 79.0) { magic.position.set(11.4, -4.6, 4.0); magic.color.setRGB(0.6, 0.7, 1.0); magic.intensity = 3.5; magic.distance = 7; }
    else if (orb.visible) { magic.position.copy(orb.position); magic.color.setRGB(0.7, 0.85, 1.0); magic.intensity = 0.9 * orb.scale.x; magic.distance = 3.0; }
    else if (t < 98.6 || (t > 99.4 && t < 102.2)) {
      if (t < 88) magic.position.set(0.3, 3.7, 1.5); else magic.position.copy(cherry.position).add(T0.set(0, 0.55, 0.3));
      magic.color.setRGB(1.0, 0.72, 0.36);
      const pr = env(t, 36.0, 38.0, 60, 62) * 0.6 + env(t, 46.0, 48.0, 59.5, 61.0) * (1.4 + 0.5 * Math.sin(t * 2.4)) + env(t, 53.6, 54.6, 56.6, 57.4);
      magic.intensity = (t < 88 ? 1.4 + pr * 2.4 : 0.6 + pr * 0.9) * (t > 99.4 ? 2.5 : 1); magic.distance = t > 99 ? 5 : t < 88 ? 5 : 3;
    } else magic.intensity = 0;
    // varal de luzinhas cintila
    set.bulbs.forEach((m, i) => { const k = 0.85 + 0.15 * Math.sin(t * 1.3 + i * 1.7); m.color.setRGB(2.4 * k, (i % 3 === 1 ? 1.2 : 1.7) * k, (i % 3 === 1 ? 1.4 : 0.8) * k).multiplyScalar(1 - sad * 0.3); });
    // cor
    const love = env(t, 36.5, 39, 59.4, 60.6), danger = env(t, 60.2, 61.0, 99.0, 100.5), sadK = env(t, 93.8, 95.5, 110.4, 112.4), hope = prog(t, 110.6, 113);
    tc.copy(tintNight).lerp(tintLove, love).lerp(tintDanger, danger * (1 - sadK)).lerp(tintSad, sadK).lerp(tintHope, hope);
    (grade.tint.value as THREE.Color).copy(tc);
    grade.sat.value = 1.05 - sadK * 0.38 + love * 0.05;
    grade.vig.value = 1.05 + danger * 0.45 + sadK * 0.3 - hope * 0.15;
    grade.fade.value = 0;
  };

  // ═════════════════════════ PLANOS ═════════════════════════
  const headW = (f: Figure) => () => f.head.getWorldPosition(T2);
  const between = () => { cravo.head.getWorldPosition(T0); canela.head.getWorldPosition(T1); return T2.addVectors(T0, T1).multiplyScalar(0.5); };
  const orbP = () => orb.position;
  const follow = (fn: () => THREE.Vector3, k: number) => (_u: number, _t: number, c: { look: THREE.Vector3 }) => { c.look.lerp(fn(), k); };
  const S = (at: number, end: number, pos: V3L[], look: V3L[], o: Partial<Shot> = {}): Shot => ({ at, end, pos, look, ...o });
  const shots: Shot[] = [
    S(0, 6.8, [[-7.0, 5.45, -1.55], [-7.0, 5.55, -2.25]], [[-7.0, 5.5, -5.3]], { fov: 30, focus: [-7.0, 5.6, -5.2], band: 0.3, blur: 1.6, sway: 0.006 }),
    S(6.8, 12.2, [[-7.0, 5.55, -2.25], [-4.6, 5.9, -0.6], [-1.6, 4.9, 4.2], [1.6, 3.35, 10.6]], [[-7.0, 5.5, -5.3], [-3.6, 6.6, -9], [-0.8, 2.8, -2.2], [0, 1.15, 0.2]], { fov: [30, 32], ease: E.inOut, band: 0.32, blur: 1.4, focus: () => null }),
    S(12.2, 14.9, [[-1.6, 4.2, 5.8], [-3.6, 2.1, 5.6]], [[-1.4, 4.6, -3.2], [-3.2, 1.2, 1.1]], { fov: 32, cam: follow(orbP, 0.55), focus: orbP, band: 0.22, blur: 2 }),
    S(14.9, 17.8, [[-2.2, 0.98, 4.6], [-2.38, 0.88, 4.15]], [[-3.3, 0.74, 1.3]], { fov: 30, focus: () => cup.m.root.getWorldPosition(T2).add(T0.set(0, 0.45, 0)), band: 0.1, blur: 3 }),
    S(17.8, 20.4, [[-1.2, 1.25, 5.0], [-1.4, 1.12, 4.6]], [[-2.3, 0.92, 1.95]], { fov: 30, focus: () => alg.m.p.cloud.getWorldPosition(T2), band: 0.1, blur: 3 }),
    S(20.4, 22.0, [[-1.3, 1.45, 5.6], [1.5, 1.3, 5.5]], [[-0.8, 1.2, 1.8], [1.6, 1.1, 1.8]], { fov: 32, ease: E.sine, cam: follow(orbP, 0.4), focus: orbP, band: 0.18, blur: 2.4 }),
    S(22.0, 24.2, [[3.1, 0.82, 4.6], [2.95, 0.74, 4.25]], [[2.2, 0.48, 1.9]], { fov: 30, focus: [2.2, 0.38, 1.9], band: 0.1, blur: 3 }),
    S(24.2, 26.4, [[3.95, 0.8, 4.1], [3.95, 0.72, 3.8]], [[3.3, 0.55, 1.25]], { fov: 31, focus: () => bei.m.root.getWorldPosition(T2).add(T0.set(0, 0.35, 0)), band: 0.11, blur: 3 }),
    S(26.4, 28.2, [[5.15, 0.72, 4.5], [5.05, 0.64, 4.2]], [[4.6, 0.45, 1.95]], { fov: 30, focus: [4.6, 0.35, 1.95], band: 0.1, blur: 3.2 }),
    S(28.2, 31.8, [[2.4, 1.3, 7.1], [2.5, 1.4, 6.85]], [[1.4, 0.55, 1.6], [1.5, 0.95, 1.4]], { fov: 42, focus: [1.0, 0.5, 1.7], band: 0.32, blur: 1.4 }),
    S(31.8, 35.4, [[2.7, 0.95, 4.7], [2.1, 1.9, 4.0], [1.25, 2.75, 3.25]], [[1.6, 1.4, 1.2], [0.4, 1.8, 0.4], [0, 2.4, 0.06]], { fov: 30, cam: follow(orbP, 0.5), focus: orbP, band: 0.16, blur: 2.4 }),
    S(35.4, 39.4, [[-0.5, 2.62, 1.75], [-0.42, 2.6, 1.45]], [[-0.08, 2.46, 0.06]], { fov: 24, focus: headW(cravo), band: 0.08, blur: 3.6, sway: 0.004 }),
    S(39.4, 43.6, [[-0.95, 2.85, 1.15], [-0.86, 2.82, 1.02]], [[0.1, 2.46, 0.0]], { fov: 24, focus: () => { const k = prog(tNow, 39.9, 40.6); cravo.head.getWorldPosition(T0); canela.head.getWorldPosition(T1); return T2.lerpVectors(T0, T1, k); }, band: 0.06, blur: 4, sway: 0.004 }),
    S(43.6, 47.0, [[0.02, 2.6, 1.95], [0.02, 2.56, 1.7]], [[0, 2.44, 0.05]], { fov: 26, focus: between, band: 0.1, blur: 3.4, sway: 0.004 }),
    S(47.0, 51.2, [[0, 0, 0]], [[0, 2.36, 0.06]], { fov: 30, cam: (u, _t, c) => { const a = lerp(0.35, 1.9, E.inOut(u)); c.pos.set(Math.sin(a) * 1.95, 2.72 + Math.sin(u * Math.PI) * 0.1, 0.06 + Math.cos(a) * 1.95); }, focus: () => WC.clone().setY(2.45), band: 0.12, blur: 3, sway: 0.004 }),
    S(51.2, 53.6, [[0.6, 0.38, 5.6], [-0.1, 0.5, 5.25]], [[0, 1.2, 0.9], [0, 1.35, 0.7]], { fov: 34, focus: () => alg.m.root.position, band: 0.22, blur: 2 }),
    S(53.6, 56.8, [[-0.75, 3.25, 1.25], [-0.5, 3.05, 0.95]], [[0.02, 2.25, -0.1], [0, 2.12, -0.3]], { fov: 26, focus: () => (tNow < 54.6 ? between() : cherry.position), band: 0.08, blur: 3.6, sway: 0.004 }),
    S(56.8, 60.4, [[1.25, 2.52, 1.45], [1.05, 2.5, 1.25]], [[0, 2.42, 0.05]], { fov: 26, focus: between, band: 0.1, blur: 3.4, sway: 0.004 }),
    S(60.4, 64.4, [[11.7, -6.7, 4.4], [12.2, -6.74, 4.6]], [[15.0, -6.75, 4.85]], { fov: 30, focus: [15.0, -6.8, 4.8], band: 0.12, blur: 3, sway: 0.003 }),
    S(64.4, 68.4, [[9.4, -6.78, 1.4], [9.9, -6.8, 1.75]], [[14.2, -6.55, 4.3], [12.4, -6.65, 3.4]], { fov: 32, focus: () => heroes[2].root.position, band: 0.14, blur: 2.6 }),
    S(68.4, 70.4, [[3.7, 1.05, 5.7], [3.45, 0.98, 5.35]], [[0.2, 0.7, 1.5]], { fov: 34, focus: () => pao.m.root.position, band: 0.26, blur: 1.8, sway: 0.02 }),
    S(70.4, 71.8, [[1.4, 2.64, 1.15], [1.28, 2.62, 1.05]], [[-0.05, 2.44, 0.05]], { fov: 26, focus: between, band: 0.1, blur: 3.4, sway: 0.006 }),
    S(71.8, 76.2, [[10.0, -6.6, 3.4], [10.4, -6.65, 3.6]], [[14.8, -5.0, 4.6], [13.6, -4.85, 4.6]], { fov: 36, focus: () => queen.head.getWorldPosition(T2), band: 0.18, blur: 2.4 }),
    S(76.2, 77.7, [[11.2, -6.2, 7.2], [11.4, -6.15, 7.0]], [[13.0, -4.8, 4.4]], { fov: 36, focus: () => queen.head.getWorldPosition(T2), band: 0.2, blur: 2.2 }),
    S(77.7, 79.0, [[11.8, -5.6, 4.0], [11.3, -5.4, 3.8]], [[0.6, 1.4, 0.4]], { fov: 34, focus: [0.5, 1.4, 0.4], band: 0.25, blur: 2.0 }),
    S(79.0, 81.4, [[9.85, 0.95, 2.85], [9.55, 0.75, 2.55]], [[8.0, -2.6, 1.05], [7.6, -1.2, 1.05]], { fov: 34, focus: [8.0, -1.8, 1.05], band: 0.2, blur: 2.2 }),
    S(81.4, 85.0, [[4.75, 1.3, 4.7], [4.35, 1.45, 4.45]], [[0.6, 1.1, 0.2], [0.3, 1.3, -0.3]], { fov: 34, focus: [1.3, 0.3, 0.8], band: 0.22, blur: 2.2, sway: 0.02 }),
    S(85.0, 87.6, [[3.1, 1.05, 4.5], [2.4, 1.6, 3.9]], [[0, 1.2, 0], [0, 1.5, 0]], { fov: 32, focus: [0.6, 1.2, 0.8], band: 0.24, blur: 2.0, sway: 0.02 }),
    S(87.6, 91.6, [[1.5, 2.72, 1.4], [1.3, 2.64, 1.2]], [[0, 2.3, -0.2]], { fov: 28, focus: () => cherry.position, band: 0.12, blur: 3, sway: 0.01 }),
    S(91.6, 94.0, [[-1.55, 2.8, 1.1], [-1.4, 2.75, 0.95]], [[0.05, 2.3, -0.3]], { fov: 28, focus: () => cravo.head.getWorldPosition(T2), band: 0.14, blur: 2.8, sway: 0.01 }),
    S(94.0, 99.4, [[1.6, 2.95, 1.0], [1.4, 2.85, 0.85]], [[0.02, 2.3, -0.5], [0.02, 2.2, -0.45]], { fov: 26, focus: () => (tNow < 96.5 ? canela.head.getWorldPosition(T2) : tNow < 98.2 ? bouquet.position : cravo.head.getWorldPosition(T2)), band: 0.1, blur: 3.4, sway: 0.004 }),
    S(99.4, 103.0, [[8.0, -5.2, -1.2], [9.0, -5.4, -0.8]], [[13.0, -6.3, 3.0]], { fov: 32, cam: follow(() => cherry.position, 0.7), focus: () => cherry.position, band: 0.2, blur: 2.2 }),
    S(103.0, 106.8, [[2.0, 4.5, 4.4], [1.7, 4.85, 3.9]], [[0, 2.05, -0.2]], { fov: 30, focus: () => cravo.root.position, band: 0.2, blur: 2.2, sway: 0.006 }),
    S(106.8, 112.2, [[0.14, 2.45, 1.2], [0.11, 2.45, 0.98]], [[0.03, 2.3, -0.29], [0.03, 2.4, -0.29]], { fov: 24, focus: () => cravo.head.getWorldPosition(T2), band: 0.08, blur: 3.6, sway: 0.003 }),
    S(112.2, 115.6, [[2.6, 1.7, 3.6], [2.9, 0.9, 4.3]], [[0.3, 1.8, 0.3], [1.2, 0.4, 1.9]], { fov: 32, cam: follow(() => cravo.root.position, 0.55), focus: () => cravo.root.position, band: 0.18, blur: 2.4 }),
    S(115.6, 121.6, [[3.3, 0.78, 5.0], [3.0, 0.8, 4.75]], [[1.4, 0.4, 1.9], [1.3, 0.42, 1.9]], { fov: 34, focus: () => cravo.root.position, band: 0.24, blur: 2 }),
    S(121.6, 124.6, [[3.75, 0.16, 2.55], [3.6, 0.14, 2.35]], [[1.3, 0.5, 1.95]], { fov: 34, focus: () => cravo.head.getWorldPosition(T2), band: 0.22, blur: 2 }),
    S(124.6, 131.6, [[-1.9, 1.4, 2.0], [-2.6, 1.8, 2.0]], [[12, 0.0, 3.6], [12, 0.4, 3.8]], { fov: [36, 34], focus: () => cravo.root.position, band: 0.34, blur: 1.4, sway: 0.01 }),
  ];
  let tNow = 0;

  // ═════════════════════════ DEIXAS (som e efeitos pontuais) ═════════════════════════
  const C = (at: number, run: (s: boolean) => void): Cue => ({ at, run });
  const cues: Cue[] = [
    C(3.3, (s) => mus(s, 'cine_wonder', 2.5)),
    C(4.32, (s) => snd(s, 'moon_chime')),
    C(5.6, (s) => snd(s, 'moon_chime', { vol: 0.5, pitch: 0.99 })),
    C(12.35, (s) => { snd(s, 'magic', { vol: 0.8 }); fx.flash(new V3(-1.0, 6.0, -5.2), new THREE.Color(1.5, 1.8, 2.6), 2.5); }),
    C(15.0, (s) => snd(s, 'sparkle', { pan: -0.4 })),
    C(16.2, (s) => { snd(s, 'sweet_happy', { pan: -0.4, pitch: 1.1 }); fx.sparkle(new V3(-3.3, 1.0, 1.3), undefined, 6, 0.3); }),
    C(18.0, (s) => snd(s, 'sparkle', { pan: -0.3, pitch: 0.95 })),
    C(19.2, (s) => { snd(s, 'algodao_puff', { pan: -0.3 }); fx.puff(new V3(-2.2, 1.1, 2.1), 0xffd0e4, 6, 0.4); }),
    C(20.7, (s) => snd(s, 'whoosh', { vol: 0.35, pitch: 1.4 })),
    C(21.8, (s) => snd(s, 'sparkle', { pan: 0.25, pitch: 0.9 })),
    C(22.7, (s) => snd(s, 'paodemel_grunt', { pan: 0.25 })),
    C(24.4, (s) => snd(s, 'sparkle', { pan: 0.4, pitch: 1.1 })),
    C(24.65, (s) => snd(s, 'sweet_happy', { pan: 0.4, pitch: 1.3 })),
    C(25.82, (s) => { snd(s, 'sweet_land', { pan: 0.4, vol: 0.5, pitch: 1.4 }); fx.sparkle(new V3(3.3, 0.5, 1.3), undefined, 5, 0.3); }),
    C(26.6, (s) => snd(s, 'sparkle', { pan: 0.6 })),
    C(27.45, (s) => snd(s, 'magic', { pan: 0.6, vol: 0.5, pitch: 1.3 })),
    C(29.5, (s) => snd(s, 'brigadeiro_wake', { pan: 0.6, vol: 0.35, pitch: 0.55 })),
    C(32.1, (s) => snd(s, 'sparkle', { pitch: 0.85 })),
    C(35.0, (s) => { snd(s, 'magic'); fx.flash(new V3(0, 2.6, 0.06), new THREE.Color(1.8, 1.9, 2.6), 1.6); fx.sparkle(new V3(0, 2.4, 0.06), undefined, 14, 0.4); }),
    C(35.2, (s) => mus(s, 'cine_love', 2.2)),
    C(36.15, (s) => snd(s, 'sparkle', { vol: 0.5, pitch: 1.2 })),
    C(40.35, (s) => snd(s, 'sparkle', { vol: 0.5, pitch: 1.35 })),
    C(43.8, (s) => { snd(s, 'heart_pop'); fx.hearts(new V3(0, 2.6, 0.1), 4, 0.6); }),
    C(45.9, (s) => { snd(s, 'sparkle', { pitch: 1.2 }); fx.sparkle(new V3(0, 2.32, 0.15), GOLD, 8, 0.08); }),
    C(57.8, (s) => { snd(s, 'heart_pop', { pitch: 1.15, vol: 0.8 }); fx.hearts(new V3(0, 2.62, 0.06), 6, 0.6); }),
    C(59.2, (s) => snd(s, 'tiny_steps', { vol: 0.45, pan: 0.6 })),
    C(60.1, (s) => mus(s, 'cine_danger', 0.8)),
    C(60.6, (s) => snd(s, 'tiny_steps', { vol: 0.7 })),
    C(61.9, (s) => snd(s, 'tiny_steps', { vol: 0.8, pitch: 1.05 })),
    C(63.6, (s) => snd(s, 'ant_squeak', { vol: 0.6 })),
    C(64.5, (s) => snd(s, 'tiny_steps', { vol: 0.9 })),
    C(66.3, (s) => snd(s, 'tiny_steps', { vol: 1, pitch: 0.95 })),
    C(68.55, (s) => { snd(s, 'sweet_scared'); snd(s, 'gasp', { vol: 0.5, pitch: 1.3 }); }),
    C(72.0, (s) => snd(s, 'door_creak')),
    C(75.0, (s) => snd(s, 'magic', { vol: 0.55, pitch: 0.55 })),
    C(76.7, (s) => snd(s, 'whoosh', { vol: 0.7, pitch: 0.8 })),
    C(79.1, (s) => snd(s, 'tiny_steps', { vol: 0.9, pan: 0.5 })),
    C(82.0, (s) => snd(s, 'ant_lift')),
    C(83.8, (s) => { snd(s, 'thud', { pitch: 0.65 }); snd(s, 'sweet_scared', { vol: 0.8 }); stage.kick(0.35); fx.puff(new V3(0, 1.6, -2.6), 0xc8d8ff, 8, 0.8); }),
    C(85.1, (s) => snd(s, 'tiny_steps', { vol: 1 })),
    C(88.6, (s) => snd(s, 'ant_lift', { pitch: 1.1 })),
    C(89.0, (s) => snd(s, 'gasp')),
    C(90.7, (s) => snd(s, 'gasp', { pitch: 1.25 })),
    C(93.8, (s) => mus(s, 'cine_sad', 1.0)),
    C(98.0, (s) => snd(s, 'sparkle', { vol: 0.35, pitch: 0.7 })),
    C(100.4, (s) => snd(s, 'whoosh', { vol: 0.6, pitch: 0.7 })),
    C(101.6, (s) => snd(s, 'door_creak', { pitch: 0.8 })),
    C(102.6, (s) => snd(s, 'thud', { vol: 0.5, pitch: 0.5 })),
    C(109.0, () => { const s = sprite(TEX.sweat, 0xffffff, 0.035, 1, false); cravo.head.getWorldPosition(s.position).add(new V3(0.035, -0.01, 0.09)); fx.root.add(s); fx.list.push({ obj: s, kind: 'sprite', v: new V3(0, -0.12, 0.02), life: 1.4, t: 0, baseOp: 1 } as never); }),
    C(110.4, (s) => mus(s, 'cine_hope', 1.6)),
    C(113.2, (s) => snd(s, 'whoosh', { vol: 0.5, pitch: 1.3 })),
    C(114.2, (s) => { snd(s, 'thud'); stage.kick(0.3); fx.puff(v3(LAND).add(new V3(0, 0.05, 0)), 0xffffff, 6, 0.35); fx.sprinkles(v3(LAND), 6); }),
    C(116.1, (s) => snd(s, 'sweet_land', { pan: -0.2 })),
    C(116.6, (s) => { snd(s, 'algodao_puff', { vol: 0.6, pitch: 1.1 }); }),
    C(117.1, (s) => snd(s, 'paodemel_grunt', { pitch: 1.05 })),
    C(117.6, (s) => snd(s, 'sweet_happy', { pitch: 1.3 })),
    C(118.6, (s) => { snd(s, 'brigadeiro_wake'); fx.sparkle(new V3(BRIG_A.x, 0.9, BRIG_A.z), undefined, 5, 0.3); }),
    C(119.3, (s) => snd(s, 'brigadeiro_roll')),
    C(120.2, (s) => { snd(s, 'bowling_hit', { vol: 0.45, pitch: 1.5 }); fx.sparkle(new V3(1.65, 0.5, 1.7), undefined, 5, 0.2); }),
    C(126.4, (s) => { snd(s, 'sparkle', { pitch: 1.1 }); snd(s, 'title_reveal', { vol: 0.55 }); }),
    C(129.2, (s) => mus(s, null, 2.8)),
  ];

  // ═════════════════════════ MONTAGEM ═════════════════════════
  // sonda a posição do buquê na hora em que escorrega (para a queda sair da mão certinha)
  pose(DROP_T - 1e-3);
  canela.root.updateMatrixWorld(true);
  canela.arms[1].localToWorld(dropPos.set(0.04, -0.17, 0.06));
  // compila os materiais com tudo visível (escondido pelo preto)
  pose(0);
  const hidden: THREE.Object3D[] = [];
  G.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
  try { await stage.renderer.compileAsync(scene, stage.camera); } catch { /* ok */ }
  for (const o of hidden) o.visible = false;

  const director = new Director(stage, root, {
    duration: 131.6,
    shots, cues,
    cards: [
      { at: 0.5, end: 3.7, title: 'Confeitaria da Vovó', sub: 'Meia-noite' },
      { at: 125.6, end: 130.4, kicker: 'Capítulo 1', title: 'Confeitaria da Vovó' },
    ],
    black: [[0, 1], [3.3, 1], [4.5, 0], [106.2, 0], [106.75, 0.92], [106.85, 0.92], [107.4, 0], [129.4, 0], [131.0, 1]],
    bars: [[0, 0], [3.0, 0], [4.2, 1]],
    update: (t, dt) => {
      tNow = t;
      pose(t);
      light(t);
      if (dt > 0) { emit(t, dt); fx.update(dt * timeScale(t)); }
    },
    reset: () => { fx.clear(); for (const k of Object.keys(acc)) acc[k] = 0; },
    onSkipStart: () => { try { audio.music(null, { fade: 0.6 }); } catch { /* sem áudio */ } },
    finish: () => {
      fx.clear();
      G.removeFromParent();
      // libera a GPU (geometrias compartilhadas com o jogo são reenviadas sozinhas se usadas de novo)
      const tex = new Set<THREE.Texture>();
      G.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : []; for (const x of mats) { const map = (x as THREE.MeshStandardMaterial).map; if (map && !(Object.values(TEX) as THREE.Texture[]).includes(map)) tex.add(map); } });
      for (const x of tex) x.dispose();
      restore();
    },
  });
  if (import.meta.env.DEV) (window as unknown as { __cine?: unknown }).__cine = { seek: (t: number) => director.seek(t), pause: (p = true) => { director.paused = p; }, get t() { return director.t; }, skip: () => director.skip(), shots: shots.map((s) => [s.at, s.end]) };
  await director.run();
  if (import.meta.env.DEV) delete (window as unknown as { __cine?: unknown }).__cine;
}

