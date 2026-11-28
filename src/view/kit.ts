/**
 * Kit visual: texturas geradas, materiais de confeitaria, geometrias e o rosto dos personagens.
 */
import * as THREE from 'three';

export const V3 = THREE.Vector3;
export const R = (a: number, b: number) => a + Math.random() * (b - a);
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const damp = (a: number, b: number, k: number, dt: number) => lerp(a, b, 1 - Math.exp(-k * dt));
export const outBack = (t: number) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
export const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/** mola amortecida para squash & stretch e balanços */
export class Spring {
  x: number; v = 0; t: number;
  constructor(v = 1, public k = 220, public d = 13) { this.x = v; this.t = v; }
  step(dt: number) { const h = Math.min(dt, 1 / 30); const a = (this.t - this.x) * this.k - this.v * this.d; this.v += a * h; this.x += this.v * h; return this.x; }
  kick(v: number) { this.v += v; }
}

// ───────────────────────── texturas ─────────────────────────
export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
let rs = 7;
const rnd = () => ((rs = (rs * 16807) % 2147483647) / 2147483647);
export const TEX = {
  noise: canvasTex(256, 256, (g, w, h) => { const d = g.createImageData(w, h); for (let i = 0; i < d.data.length; i += 4) { const v = 110 + rnd() * 145; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }, false),
  star: canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.moveTo(32, 2); g.quadraticCurveTo(34, 30, 62, 32); g.quadraticCurveTo(34, 34, 32, 62); g.quadraticCurveTo(30, 34, 2, 32); g.quadraticCurveTo(30, 30, 32, 2); g.fill(); }),
  glow: canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }),
  heart: canvasTex(64, 64, (g) => { g.fillStyle = '#ff6f9a'; g.beginPath(); g.moveTo(32, 56); g.bezierCurveTo(6, 38, 4, 18, 18, 12); g.bezierCurveTo(26, 8, 32, 14, 32, 20); g.bezierCurveTo(32, 14, 38, 8, 46, 12); g.bezierCurveTo(60, 18, 58, 38, 32, 56); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(20, 20, 5, 3, -0.6, 0, 7); g.fill(); }),
  zzz: canvasTex(64, 64, (g) => { g.font = '700 46px Fredoka, sans-serif'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#4a2a5a'; g.strokeText('z', 32, 46); g.fillStyle = '#e8dcff'; g.fillText('z', 32, 46); }),
  sweat: canvasTex(32, 48, (g) => { g.fillStyle = '#9fd8ff'; g.beginPath(); g.moveTo(16, 2); g.quadraticCurveTo(30, 30, 16, 44); g.quadraticCurveTo(2, 30, 16, 2); g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.ellipse(12, 30, 3, 5, 0, 0, 7); g.fill(); }),
  dizzy: canvasTex(64, 64, (g) => { g.fillStyle = '#ffe36b'; g.strokeStyle = '#8a5a12'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 12 : 28; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); }),
  alert: canvasTex(64, 64, (g) => { g.fillStyle = '#ff4f6a'; g.beginPath(); g.arc(32, 32, 26, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '900 40px Fredoka, sans-serif'; g.textAlign = 'center'; g.fillText('!', 32, 46); }),
  marble: canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#ead6ce'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 18; k++) { g.strokeStyle = `rgba(${200 + rnd() * 30},${165 + rnd() * 30},${165 + rnd() * 30},${0.08 + rnd() * 0.2})`; g.lineWidth = 0.6 + rnd() * 2.5; g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let i = 0; i < 40; i++) { x += -30 + rnd() * 80; y += -30 + rnd() * 70; g.lineTo(x, y); } g.stroke(); }
  }),
  tiles: canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#e8f1ea'; g.fillRect(0, 0, w, h); const tw = 128, th = 64; for (let y = 0; y < h; y += th) for (let x = (y / th) % 2 ? -tw / 2 : 0; x < w; x += tw) { g.fillStyle = `hsl(${148 + rnd() * 12 - 6},${32 + rnd() * 12 - 6}%,${78 + rnd() * 8 - 4}%)`; g.fillRect(x + 3, y + 3, tw - 6, th - 6); } }),
  wasp: canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#ffcf3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a1a12'; for (let i = 0; i < 4; i++) g.fillRect(0, 40 + i * 55, w, 24); }),
};
TEX.noise.wrapS = TEX.noise.wrapT = THREE.RepeatWrapping;
TEX.marble.wrapS = TEX.marble.wrapT = THREE.RepeatWrapping; TEX.marble.repeat.set(2, 2);
TEX.tiles.wrapS = TEX.tiles.wrapT = THREE.RepeatWrapping; TEX.tiles.repeat.set(6, 3);
export const stripe = (a: string, b: string, n = 10) => canvasTex(256, 64, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let i = 0; i < n; i++) g.fillRect((i * w) / n, 0, w / n / 2, h); });

// ───────────────────────── materiais ─────────────────────────
export const ENV = 0.42;
export const std = (color: number, rough = 0.55, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: rough, metalness: 0, envMapIntensity: ENV }, o));
export const glossy = (color: number, rough = 0.35, cc = 0.9, o: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial(Object.assign({ color, roughness: rough, metalness: 0, clearcoat: cc, clearcoatRoughness: 0.12, envMapIntensity: ENV * 1.4 }, o));
const N = TEX.noise;
export const MAT = {
  eyeWhite: glossy(0xffffff, 0.25, 1), iris: glossy(0x24140e, 0.2, 1), shine: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.5, 1.5) }),
  lid: std(0x000000, 0.6), cheek: new THREE.MeshBasicMaterial({ color: 0xff7c98, transparent: true, opacity: 0.45, depthWrite: false }),
  mouth: std(0x4a1a18, 0.6), tongue: std(0xff6f8a, 0.5),
  choc: glossy(0x4a2414, 0.32, 0.9, { bumpMap: N, bumpScale: 0.6 }), chocDark: glossy(0x2a130b, 0.45, 0.6), chocMilk: glossy(0x7a4a2a, 0.35, 0.8),
  icing: glossy(0xfffaf3, 0.42, 0.6), pinkIcing: glossy(0xffc2d4, 0.45, 0.5), cherry: glossy(0xd8102c, 0.15, 1), stem: std(0x5a7a2a, 0.6),
  cocoWhite: std(0xfffbf2, 0.85, { bumpMap: N, bumpScale: 1.2 }), coco: std(0xffffff, 0.7), clove: std(0x4a2a1a, 0.7),
  cotton: new THREE.MeshPhysicalMaterial({ color: 0xffa8c8, roughness: 1, sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color(0xffe0ee), envMapIntensity: ENV }),
  paperCone: std(0xffffff, 0.7, { map: stripe('#fff6f0', '#ff9cbc', 8) }),
  wrapPink: std(0xffffff, 0.6, { map: stripe('#ff9cbc', '#ffc7d8', 16), side: THREE.DoubleSide }),
  cupGold: glossy(0xd9a441, 0.35, 0.6, { metalness: 0.5, side: THREE.DoubleSide }), cupPink: std(0xffb3c8, 0.6, { side: THREE.DoubleSide }), cupWhite: std(0xfff4ec, 0.6, { side: THREE.DoubleSide }),
  waffle: std(0xc07a34, 0.62, { bumpMap: N, bumpScale: 1.5 }), waffleRidge: std(0xd99a4a, 0.55, { bumpMap: N, bumpScale: 1.2 }), honey: glossy(0xf0a020, 0.1, 1, { transparent: true, opacity: 0.85 }),
  marble: std(0xffffff, 0.35, { map: TEX.marble }), wall: std(0xffffff, 0.6, { map: TEX.tiles }),
  fondant: std(0xfffaf4, 0.55), ribbon: glossy(0xff9ab8, 0.3, 0.8), pearl: glossy(0xfff4e8, 0.15, 1, { metalness: 0.2 }), sponge: std(0xf3d9a0, 0.9, { bumpMap: N, bumpScale: 2 }), filling: glossy(0xe8406a, 0.3, 0.8),
  ant: glossy(0x9a3a1e, 0.32, 1, { sheen: 0.3, sheenColor: new THREE.Color(0xff9060) }), antDark: glossy(0x5a1e10, 0.4, 0.8), antMine: glossy(0x7a4a2a, 0.35, 1), antSoldier: glossy(0x6a1e14, 0.3, 1),
  capRed: glossy(0xd8283a, 0.25, 1, { metalness: 0.35 }), capWhite: std(0xffffff, 0.5), helmet: glossy(0xffc43a, 0.3, 1), army: glossy(0x5a6a3a, 0.45, 0.6), brass: glossy(0xe8b84a, 0.2, 1, { metalness: 0.8 }), spoon: glossy(0xd8dce4, 0.12, 1, { metalness: 0.95 }),
  sugar: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.32, clearcoat: 1, sheen: 0.5, sheenColor: new THREE.Color(0xffd6e6), bumpMap: N, bumpScale: 3, envMapIntensity: 1.2 }),
  gold: new THREE.MeshPhysicalMaterial({ color: 0xffcf4a, roughness: 0.25, clearcoat: 1, metalness: 0.6, bumpMap: N, bumpScale: 2, envMapIntensity: 1.4 }),
  suit: glossy(0x2a2638, 0.4, 0.5), skin: std(0xffd6bd, 0.6), dress: std(0xfffdf8, 0.5), hairB: glossy(0x5a2e1a, 0.4, 0.6), hairD: glossy(0x1e1612, 0.4, 0.6),
  veil: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.6, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }),
  wood: std(0xc08a5a, 0.6, { bumpMap: N, bumpScale: 1 }), paper: std(0xe8d2b0, 0.85, { bumpMap: N, bumpScale: 2 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.25, clearcoat: 1, envMapIntensity: 1.5, depthWrite: false }),
  dirt: std(0x8a5a3a, 0.95, { bumpMap: N, bumpScale: 2 }), rose: glossy(0xff7aa0, 0.45, 0.4), leaf: std(0x5a9a5a, 0.6), red: glossy(0xe8213f, 0.3, 0.8), white: std(0xffffff, 0.5),
};
export const SPRINKLE_COLORS = [0xff4f8a, 0x4fc8ff, 0xffd84d, 0x8fe388, 0xb48cff, 0xffffff];
const sprMats = new Map<number, THREE.MeshPhysicalMaterial>();
export const sprMat = (c: number) => { if (!sprMats.has(c)) sprMats.set(c, glossy(c, 0.3, 0.8)); return sprMats.get(c)!; };

export function sprite(tex: THREE.Texture, color: THREE.ColorRepresentation, size: number, opacity = 1, additive = true) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
  s.scale.setScalar(size);
  return s;
}

// ───────────────────────── geometria ─────────────────────────
const GC = new Map<string, THREE.BufferGeometry>();
export function SPH(r: number, w = 28, h = 20, ...rest: number[]) {
  const k = `s${r}_${w}_${h}_${rest.join('_')}`;
  if (!GC.has(k)) GC.set(k, new THREE.SphereGeometry(r, w, h, ...rest));
  return GC.get(k)!;
}
export function cached<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  if (!GC.has(key)) GC.set(key, make());
  return GC.get(key) as T;
}
export interface AddOpts { r?: [number, number, number]; s?: [number, number, number]; cast?: boolean; recv?: boolean; name?: string }
export function add(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, p: [number, number, number] = [0, 0, 0], o: AddOpts = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(p[0], p[1], p[2]);
  if (o.r) m.rotation.set(o.r[0], o.r[1], o.r[2]);
  if (o.s) m.scale.set(o.s[0], o.s[1], o.s[2]);
  m.castShadow = o.cast !== false;
  m.receiveShadow = o.recv !== false;
  if (o.name) m.name = o.name;
  parent.add(m);
  return m;
}
export function group(parent: THREE.Object3D, p: [number, number, number] = [0, 0, 0]) { const g = new THREE.Group(); g.position.set(p[0], p[1], p[2]); parent.add(g); return g; }
export function fluted(rt: number, rb: number, h: number, n = 18, amp = 0.012, seg = 72) {
  return cached(`fl${rt}_${rb}_${h}_${n}_${amp}`, () => {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg, 4, true);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z) || 1, a = Math.atan2(z, x); const k = (r + amp * Math.cos(a * n)) / r; p.setX(i, x * k); p.setZ(i, z * k); }
    g.computeVertexNormals();
    return g;
  });
}
export function segment(parent: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material) {
  const d = new V3().subVectors(b, a);
  const len = d.length();
  const m = new THREE.Mesh(cached(`cap${r.toFixed(3)}_${len.toFixed(3)}`, () => new THREE.CapsuleGeometry(r, len, 4, 8)), mat);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize());
  m.castShadow = true;
  parent.add(m);
  return m;
}
export function taperTube(points: THREE.Vector3[], segs: number, rad: number, rFn: (t: number) => number, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points, closed);
  const geo = new THREE.TubeGeometry(curve, segs, 1, rad, closed);
  const pos = geo.attributes.position;
  const P = new V3(), v = new V3();
  for (let i = 0; i <= segs; i++) {
    curve.getPointAt(i / segs, P);
    const r = rFn(i / segs);
    for (let j = 0; j <= rad; j++) { const idx = i * (rad + 1) + j; v.set(pos.getX(idx), pos.getY(idx), pos.getZ(idx)).sub(P).multiplyScalar(r).add(P); pos.setXYZ(idx, v.x, v.y, v.z); }
  }
  geo.computeVertexNormals();
  return geo;
}
export function sprinkleSphere(parent: THREE.Object3D, r: number, n: number, colors: number[], size: [number, number] = [0.011, 0.034], y0 = -0.2) {
  const geo = cached(`spr${size}`, () => new THREE.CapsuleGeometry(size[0], size[1], 2, 6));
  const per = Math.ceil(n / colors.length);
  const dummy = new THREE.Object3D();
  for (const c of colors) {
    const im = new THREE.InstancedMesh(geo, sprMat(c), per);
    im.castShadow = false;
    for (let i = 0; i < per; i++) {
      let u; do { u = R(-1, 1); } while (u < y0);
      const th = R(0, Math.PI * 2), s = Math.sqrt(1 - u * u);
      const nrm = new V3(s * Math.cos(th), u, s * Math.sin(th));
      dummy.position.copy(nrm).multiplyScalar(r * 1.005);
      const tan = new V3().crossVectors(nrm, new V3(R(-1, 1), R(-1, 1), R(-1, 1)).normalize()).normalize();
      dummy.quaternion.setFromUnitVectors(new V3(0, 1, 0), tan);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    }
    parent.add(im);
  }
}

// ───────────────────────── rosto ─────────────────────────
export interface Face {
  g: THREE.Group; eyes: THREE.Group; pupils: THREE.Group[]; lids: THREE.Mesh[]; brows: THREE.Mesh[]; mouth: THREE.Mesh | null; mouthO: THREE.Mesh | null;
  blink: number; next: number; lx: number; ly: number; sleep: number; r: number;
}
export function face(parent: THREE.Object3D, o: { y: number; z: number; gap: number; r?: number; smile?: number; cheeks?: boolean; brows?: boolean; lidColor?: number; browMat?: THREE.Material }): Face {
  const r = o.r ?? 0.07;
  const g = group(parent, [0, o.y, o.z]);
  const eyes = group(g);
  const pupils: THREE.Group[] = [], lids: THREE.Mesh[] = [], brows: THREE.Mesh[] = [];
  const lidMat = o.lidColor != null ? std(o.lidColor, 0.6) : null;
  for (const s of [-1, 1]) {
    const e = group(eyes, [s * o.gap, 0, 0]);
    add(e, SPH(r, 20, 16), MAT.eyeWhite, [0, 0, 0], { s: [1, 1.15, 0.7], cast: false });
    const p = group(e, [0, 0, r * 0.45]);
    add(p, SPH(r * 0.68, 18, 14), MAT.iris, [0, -r * 0.05, 0], { s: [1, 1.08, 0.6], cast: false });
    add(p, SPH(r * 0.24, 10, 8), MAT.shine, [r * 0.22, r * 0.26, r * 0.32], { cast: false });
    add(p, SPH(r * 0.11, 8, 6), MAT.shine, [-r * 0.2, -r * 0.22, r * 0.34], { cast: false });
    pupils.push(p);
    if (lidMat) { const l = add(e, SPH(r * 1.08, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), lidMat, [0, 0, 0], { s: [1, 1.15, 0.75], cast: false }); l.rotation.x = -Math.PI; l.visible = false; lids.push(l); }
    if (o.brows) brows.push(add(e, cached(`brow${r}`, () => new THREE.CapsuleGeometry(r * 0.16, r * 0.9, 4, 8)), o.browMat ?? MAT.chocDark, [0, r * 1.5, 0.02], { r: [0, 0, Math.PI / 2 + s * 0.3], cast: false }));
  }
  let mouth: THREE.Mesh | null = null, mouthO: THREE.Mesh | null = null;
  if (o.smile) {
    mouth = add(g, cached(`sm${o.smile}`, () => new THREE.TorusGeometry(o.smile!, o.smile! * 0.26, 8, 16, Math.PI)), MAT.mouth, [0, -r * 1.35, r * 0.2], { r: [0, 0, Math.PI], cast: false });
    mouthO = add(g, SPH(o.smile * 0.7, 12, 10), MAT.mouth, [0, -r * 1.45, r * 0.15], { s: [1, 1.2, 0.5], cast: false });
    mouthO.visible = false;
  }
  if (o.cheeks !== false) for (const s of [-1, 1]) add(g, SPH(r * 0.6, 12, 8), MAT.cheek, [s * (o.gap + r * 0.9), -r * 1.05, -r * 0.1], { s: [1.4, 0.75, 0.4], cast: false });
  return { g, eyes, pupils, lids, brows, mouth, mouthO, blink: 0, next: R(1.5, 4), lx: 0, ly: 0, sleep: 0, r };
}
export interface Mood { lookX?: number; lookY?: number; scared?: number; sleep?: number; angry?: number; happy?: number }
export function faceTick(f: Face | null | undefined, dt: number, m: Mood = {}) {
  if (!f) return;
  f.next -= dt;
  if (f.next <= 0) { f.blink = 0.14; f.next = R(2, 5.5); }
  if (f.blink > 0) f.blink -= dt;
  const b = f.blink > 0 ? Math.abs(Math.sin((f.blink / 0.14) * Math.PI)) : 0;
  f.sleep = damp(f.sleep, m.sleep ?? 0, 8, dt);
  const closed = Math.max(b, f.sleep);
  if (f.lids.length) { for (const l of f.lids) { l.visible = closed > 0.05; l.scale.y = 1.15 * Math.max(0.05, closed); } f.eyes.scale.y = 1; }
  else f.eyes.scale.y = 1 - closed * 0.92;
  f.lx = damp(f.lx, m.lookX ?? 0, 7, dt);
  f.ly = damp(f.ly, m.lookY ?? 0, 7, dt);
  const sc = m.scared ?? 0;
  for (const p of f.pupils) { p.position.x = f.lx * f.r * 0.28; p.position.y = f.ly * f.r * 0.22; p.scale.setScalar(1 - sc * 0.38 + (m.happy ?? 0) * 0.08); }
  if (f.mouth && f.mouthO) { f.mouth.visible = sc < 0.5; f.mouthO.visible = sc >= 0.5; f.mouth.scale.y = 1 - (m.angry ?? 0) * 1.8; }
  for (let i = 0; i < f.brows.length; i++) { const s = i ? 1 : -1; f.brows[i].rotation.z = Math.PI / 2 + s * (0.3 - (m.angry ?? 0) * 0.75 + sc * 0.5); f.brows[i].position.y = f.r * (1.5 + sc * 0.35); }
}
