/**
 * Modelos do Mundo 5 (Picos de Sorvete): o Chocolate Quente, o Picolé, a Casquinha, o Napolitano e
 * os casamentos (Chocolate com Marshmallow, Picolé de Coco, Casquinha Trufada); a Formiga-Patinadora,
 * a Pulga-da-Neve, a Formiga-Iéti e o Barão Gélido; o Sol de Verão e o bloco de gelo dos congelados.
 * Mesmo estilo: redondinho, brilho de confeitaria, rostos grandes. Sem `sheen`/`transmission`.
 */
import * as THREE from 'three';
import type { AntKind, SweetId } from '../data/defs';
import { add, cached, canvasTex, face, glossy, group, MAT, SPH, sprite, std, TEX } from './kit';
import { RoundedBox, type AntModel, type SweetModel } from './models';
import { antennae, legsOn } from './models4';

const once = <T>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
let seed = 55;
const rr = (a: number, b: number) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };

export const ICE_MAT = once(() => new THREE.MeshPhysicalMaterial({ color: 0xc8ecff, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, emissive: new THREE.Color(0x4aa8e8), emissiveIntensity: 0.35, transparent: true, opacity: 0.88, envMapIntensity: 1.4 }));
export const M5 = {
  mug: once(() => glossy(0xff6f9a, 0.25, 1, { map: canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#ff7aa2'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(i * 16 + (k % 2) * 8, 12 + k * 20, 3.2, 0, 7); g.fill(); } }) })),
  cocoa: once(() => glossy(0x5a2c16, 0.15, 1, { emissive: new THREE.Color(0x2a1008), emissiveIntensity: 0.2 })),
  marsh: once(() => std(0xfff8f4, 0.75, { bumpMap: TEX.noise, bumpScale: 1 })),
  marshPink: once(() => std(0xffd0e0, 0.75, { bumpMap: TEX.noise, bumpScale: 1 })),
  stick: once(() => std(0xe8c890, 0.8, { bumpMap: TEX.noise, bumpScale: 2 })),
  straw: once(() => glossy(0xff5a8a, 0.4, 0.6)),
  coconut: once(() => std(0xfffcf4, 0.85, { bumpMap: TEX.noise, bumpScale: 2 })),
  cone: once(() => std(0xdca05a, 0.7, { map: canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#dca05a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a8703a'; g.lineWidth = 3; for (let i = -4; i < 8; i++) { g.beginPath(); g.moveTo(i * 12, 0); g.lineTo(i * 12 + h, h); g.stroke(); g.beginPath(); g.moveTo(i * 12 + h, 0); g.lineTo(i * 12, h); g.stroke(); } }), bumpMap: TEX.noise, bumpScale: 1.5 })),
  scoops: once(() => [0xffb8d0, 0xfff0d8, 0x9a5a3a, 0xb8f0d0].map((c) => glossy(c, 0.55, 0.4, { bumpMap: TEX.noise, bumpScale: 1.4 }))),
  truffle: once(() => glossy(0x3a1a0e, 0.3, 0.9, { bumpMap: TEX.noise, bumpScale: 1 })),
  napo: once(() => [0xffb0c8, 0xfff2dc, 0x8a5434].map((c) => glossy(c, 0.5, 0.5, { bumpMap: TEX.noise, bumpScale: 1.4 }))),
  wafer: once(() => std(0xf0c888, 0.75, { map: canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#f0c888'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8985a'; g.lineWidth = 2; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 8, 0); g.lineTo(i * 8, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 8); g.lineTo(w, i * 8); g.stroke(); } }) })),
  steam: once(() => canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); })),
  // bichos
  skater: once(() => glossy(0xc84a3a, 0.3, 1)), skaterDark: once(() => glossy(0x6a2018, 0.35, 0.9)),
  scarf: once(() => std(0x4ab8ff, 0.85, { map: canvasTex(64, 16, (g, w, h) => { g.fillStyle = '#4ab8ff'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; for (let i = 0; i < 8; i++) g.fillRect(i * 8, 0, 4, h); }) })),
  blade: once(() => glossy(0xe8f4ff, 0.1, 1, { metalness: 0.8 })),
  boot: once(() => glossy(0xffffff, 0.4, 0.6)),
  flea: once(() => glossy(0x7a6aa8, 0.3, 1)), fleaDark: once(() => glossy(0x3a2a6a, 0.35, 0.9)),
  muff: once(() => std(0xff8ac0, 0.95, { bumpMap: TEX.noise, bumpScale: 3 })),
  fur: once(() => glossy(0xf4f8ff, 0.95, 0, { bumpMap: TEX.noise, bumpScale: 4 })), furDark: once(() => glossy(0x6a8ab8, 0.5, 0.4)),
  yetiFace: once(() => glossy(0x8ab0e0, 0.4, 0.6)),
  mantis: once(() => glossy(0x7ac8d8, 0.25, 1)), mantisDark: once(() => glossy(0x2a6a88, 0.3, 1)),
  hat: once(() => glossy(0x1a1a2e, 0.3, 0.9)), hatBand: once(() => glossy(0x8ad8ff, 0.2, 1, { emissive: new THREE.Color(0x2a88c8), emissiveIntensity: 0.4 })),
  monocle: once(() => glossy(0xe8c84a, 0.2, 1, { metalness: 0.7 })),
  sun: once(() => new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (g, w, h) => {
    const gr = g.createRadialGradient(w * 0.45, h * 0.42, 10, w / 2, h / 2, w / 2);
    gr.addColorStop(0, '#fffbe0'); gr.addColorStop(0.6, '#ffd84a'); gr.addColorStop(1, '#ffa82a');
    g.fillStyle = gr; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 2, 0, 7); g.fill();
    // óculos escuros e sorrisão
    g.fillStyle = '#2a1a3a'; g.beginPath(); g.ellipse(96, 112, 26, 18, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(160, 112, 26, 18, 0, 0, 7); g.fill();
    g.fillRect(118, 106, 20, 6);
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(86, 104, 8, 4, -0.4, 0, 7); g.fill(); g.beginPath(); g.ellipse(150, 104, 8, 4, -0.4, 0, 7); g.fill();
    g.strokeStyle = '#8a3a10'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(128, 150, 32, 0.3, Math.PI - 0.3); g.stroke();
    g.fillStyle = 'rgba(255,110,120,0.55)'; g.beginPath(); g.ellipse(70, 152, 16, 9, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(186, 152, 16, 9, 0, 0, 7); g.fill();
  }), transparent: true, depthWrite: false })),
  ray: once(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.3, 0.4), transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide })),
};

function shineDot(parent: THREE.Object3D, p: [number, number, number], s: [number, number, number]) {
  return add(parent, SPH(1, 12, 8), MAT.shine, p, { s, cast: false, recv: false });
}
function steamPuffs(parent: THREE.Object3D, y: number, n = 3) {
  const g = group(parent, [0, y, 0]);
  for (let i = 0; i < n; i++) { const s = sprite(M5.steam(), new THREE.Color(1.1, 1.1, 1.15), 0.18, 0.6, false); s.userData.k = i / n; g.add(s); }
  return g;
}

// ───────────────────────── doces ─────────────────────────
/** canequinha de chocolate quente com marshmallow, bafejando vapor */
function mugBody(body: THREE.Object3D, wed: boolean) {
  const mug = group(body);
  add(mug, cached('mugB', () => new THREE.CylinderGeometry(0.24, 0.21, 0.4, 32, 1, true)), M5.mug(), [0, 0.2, 0]);
  add(mug, cached('mugBot', () => new THREE.CylinderGeometry(0.21, 0.21, 0.03, 32)), M5.mug(), [0, 0.015, 0]);
  add(mug, cached('mugIn', () => new THREE.CylinderGeometry(0.225, 0.2, 0.38, 32, 1, true)), MAT.cupWhite, [0, 0.21, 0]);
  add(mug, cached('mugRim', () => new THREE.TorusGeometry(0.235, 0.022, 10, 36)), MAT.cupWhite, [0, 0.4, 0], { r: [Math.PI / 2, 0, 0] });
  add(mug, cached('mugCoc', () => new THREE.CircleGeometry(0.225, 32)), M5.cocoa(), [0, 0.37, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  add(mug, cached('mugH', () => new THREE.TorusGeometry(0.1, 0.03, 10, 20, Math.PI * 1.2)), M5.mug(), [0, 0.22, -0.24], { r: [0, Math.PI / 2, -Math.PI * 0.6 + Math.PI / 2] });
  const marsh = group(mug, [0, 0.39, 0]);
  const n = wed ? 7 : 3;
  for (let i = 0; i < n; i++) { const a = i * 2.3, r = wed ? (i ? 0.13 : 0) : 0.08; const m = add(marsh, cached('marshC', () => new RoundedBox(0.09, 0.025)), i % 2 && wed ? M5.marshPink() : M5.marsh(), [Math.cos(a) * r, wed && !i ? 0.07 : 0.02, Math.sin(a) * r], { r: [rr(-0.4, 0.4), rr(0, 3), rr(-0.4, 0.4)] }); m.scale.set(1, 0.8, 1); }
  const f = face(mug, { y: 0.19, z: 0.24, gap: 0.075, r: 0.05, smile: 0.028, brows: false });
  shineDot(mug, [-0.15, 0.27, 0.17], [0.02, 0.08, 0.01]);
  const steam = steamPuffs(mug, 0.45, wed ? 4 : 3);
  return { mug, marsh, f, steam };
}
function chocolateQuente(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const m = mugBody(body, false);
  return { root, body, p: { mug: m.mug, marsh: m.marsh, steam: m.steam }, face: m.f };
}
function chocMarsh(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const m = mugBody(body, true);
  add(m.mug, SPH(0.27, 20, 10, Math.PI * 1.05, Math.PI * 0.9, 0.15, 1.35), MAT.veil, [0, 0.3, -0.03], { s: [1.1, 1.1, 1.1], cast: false });
  return { root, body, p: { mug: m.mug, marsh: m.marsh, steam: m.steam }, face: m.f };
}

/** picolé de morango (ou de coco) fincado num montinho de neve */
function popsicle(body: THREE.Object3D, coco: boolean) {
  add(body, SPH(0.2, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(0xffffff, 0.9, { bumpMap: TEX.noise, bumpScale: 2 }), [0, 0, 0], { s: [1, 0.4, 1] });
  add(body, cached('popStick', () => new RoundedBox(1, 0.2)), M5.stick(), [0, 0.12, 0], { s: [0.07, 0.3, 0.025] });
  const pop = group(body, [0, 0.46, 0]);
  const mat = coco ? M5.coconut() : glossy(0xff6f9a, 0.3, 0.8, { bumpMap: TEX.noise, bumpScale: 0.8 });
  add(pop, cached('popB', () => new RoundedBox(1, 0.32)), mat, [0, 0, 0], { s: [0.34, 0.5, 0.13] });
  if (coco) for (let i = 0; i < 14; i++) add(pop, cached('cocoF', () => new THREE.BoxGeometry(0.035, 0.008, 0.016)), MAT.coco, [rr(-0.15, 0.15), rr(-0.2, 0.22), 0.068], { r: [0, 0, rr(0, 3)], cast: false });
  else {
    // pedacinhos de fruta e uma mordidinha no canto
    for (let i = 0; i < 6; i++) add(pop, SPH(0.014, 8, 6), glossy(0xc8103a, 0.2, 1), [rr(-0.13, 0.13), rr(-0.2, 0.2), 0.066], { cast: false });
    add(pop, cached('popDrip', () => new THREE.CapsuleGeometry(0.02, 0.05, 4, 8)), mat, [0.1, -0.27, 0.03], { cast: false });
  }
  const frost = sprite(TEX.glow, new THREE.Color(0.8, 1.1, 1.4), 0.6, 0.25); pop.add(frost);
  const f = face(pop, { y: 0.0, z: 0.068, gap: 0.07, r: 0.047, smile: 0.026, brows: false });
  shineDot(pop, [-0.12, 0.17, 0.066], [0.018, 0.06, 0.01]);
  return { pop, f, frost };
}
function picole(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const m = popsicle(body, false);
  return { root, body, p: { pop: m.pop, frost: m.frost }, face: m.f };
}
function picoleCoco(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const m = popsicle(body, true);
  add(m.pop, SPH(0.24, 20, 10, Math.PI * 1.05, Math.PI * 0.9, 0.15, 1.35), MAT.veil, [0, 0.12, -0.02], { s: [1.1, 1.1, 0.7], cast: false });
  return { root, body, p: { pop: m.pop, frost: m.frost }, face: m.f };
}

/** casquinha: casquinha de biscoito com até quatro bolas empilhadas (as bolas caem na cabeça dos ladrões) */
function cone(body: THREE.Object3D, trufada: boolean) {
  const c = group(body);
  add(c, cached('coneG', () => { const g = new THREE.ConeGeometry(0.17, 0.46, 24, 1, true); g.rotateX(Math.PI); return g; }), M5.cone(), [0, 0.25, 0]);
  add(c, cached('coneRim', () => new THREE.TorusGeometry(0.165, 0.025, 8, 28)), M5.cone(), [0, 0.48, 0], { r: [Math.PI / 2, 0, 0] });
  const scoops: THREE.Group[] = [];
  const mats = M5.scoops();
  for (let i = 0; i < 4; i++) {
    const g = group(c, [0, 0.55 + i * 0.2, 0]);
    add(g, SPH(0.17 - i * 0.012, 22, 16), trufada ? (i % 2 ? M5.truffle() : mats[2]) : mats[i % 4], [0, 0, 0], { s: [1, 0.88, 1] });
    // a "saia" que escorre
    add(g, cached(`scSk${i}`, () => new THREE.TorusGeometry(0.15 - i * 0.012, 0.035, 8, 22)), trufada ? M5.truffle() : mats[i % 4], [0, -0.08, 0], { r: [Math.PI / 2, 0, 0] });
    if (trufada) for (let k = 0; k < 4; k++) add(g, SPH(0.025, 8, 6), MAT.cupGold, [Math.cos(k * 1.6) * 0.13, 0.06, Math.sin(k * 1.6) * 0.13], { cast: false });
    else for (let k = 0; k < 5; k++) add(g, cached('scSpr', () => new THREE.CapsuleGeometry(0.008, 0.03, 2, 4)), glossy([0xff4f8a, 0x4fc8ff, 0xffd84d, 0x8fe388, 0xb48cff][k], 0.3, 0.8), [Math.cos(k * 1.3 + i) * 0.12, 0.07 + (k % 2) * 0.03, Math.sin(k * 1.3 + i) * 0.12], { r: [rr(0, 3), rr(0, 3), 0], cast: false });
    scoops.push(g);
  }
  const cherry = add(c, SPH(0.045, 12, 10), MAT.cherry, [0, 0.72, 0]);
  const f = face(c, { y: 0.34, z: 0.13, gap: 0.06, r: 0.042, smile: 0.024, brows: false });
  return { c, scoops, cherry, f };
}
function casquinha(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const m = cone(body, false);
  const p: Record<string, THREE.Object3D> = { c: m.c, cherry: m.cherry };
  m.scoops.forEach((g, i) => (p['scoop' + i] = g));
  return { root, body, p, face: m.f };
}
function casquinhaTrufada(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const m = cone(body, true);
  add(m.c, SPH(0.22, 20, 10, Math.PI * 1.05, Math.PI * 0.9, 0.15, 1.35), MAT.veil, [0, 0.56, -0.03], { s: [1.1, 1.3, 1.1], cast: false });
  const p: Record<string, THREE.Object3D> = { c: m.c, cherry: m.cherry };
  m.scoops.forEach((g, i) => (p['scoop' + i] = g));
  return { root, body, p, face: m.f };
}

/** napolitano: tijolinho de sorvete de três sabores, com uma colher de wafer espetada */
function napolitano(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const brick = group(body);
  const mats = M5.napo();
  mats.forEach((m, i) => add(brick, cached('napoL', () => new RoundedBox(1, 0.06)), m, [0, 0.07 + i * 0.13, 0], { s: [0.5, 0.135, 0.34] }));
  // derretendo um pouquinho por cima
  for (let i = 0; i < 4; i++) add(brick, cached('napoD', () => new THREE.CapsuleGeometry(0.022, 0.06, 4, 8)), mats[2], [-0.18 + i * 0.12, 0.3, 0.17], { cast: false });
  const wafer = group(brick, [0.12, 0.42, -0.04]);
  add(wafer, cached('napoW', () => new RoundedBox(1, 0.1)), M5.wafer(), [0, 0, 0], { s: [0.08, 0.2, 0.025] });
  wafer.rotation.z = -0.3;
  const f = face(brick, { y: 0.2, z: 0.172, gap: 0.08, r: 0.048, smile: 0.028, brows: false });
  shineDot(brick, [-0.18, 0.31, 0.15], [0.05, 0.012, 0.01]);
  return { root, body, p: { brick, wafer }, face: f };
}

const SWEET5: Partial<Record<SweetId, () => SweetModel>> = { chocolateQuente, chocMarsh, picole, picoleCoco, casquinha, casquinhaTrufada, napolitano };
export function buildSweet5(id: SweetId): SweetModel | null { return SWEET5[id]?.() ?? null; }

/** cubinho de gelo do Picolé */
export function buildIceShot() {
  const g = new THREE.Group();
  add(g, cached('iceCube', () => new RoundedBox(0.11, 0.02)), ICE_MAT(), [0, 0, 0], { cast: false });
  const glow = sprite(TEX.glow, new THREE.Color(0.7, 1.1, 1.5), 0.4, 0.6); g.add(glow);
  return g;
}
/** bloco de gelo em volta de um doce congelado */
export function buildIceBlock() {
  const g = new THREE.Group();
  const m = add(g, cached('iceBlk', () => new RoundedBox(1, 0.08)), new THREE.MeshPhysicalMaterial({ color: 0xd8f2ff, roughness: 0.06, clearcoat: 1, emissive: new THREE.Color(0x4a98d8), emissiveIntensity: 0.3, transparent: true, opacity: 0.55, depthWrite: false, envMapIntensity: 1.6 }), [0, 0.38, 0], { s: [0.62, 0.78, 0.62], cast: false });
  for (let i = 0; i < 5; i++) add(g, cached('iceSpk', () => new THREE.ConeGeometry(0.04, 0.14, 6)), ICE_MAT(), [rr(-0.25, 0.25), 0.8, rr(-0.25, 0.25)], { r: [rr(-0.4, 0.4), 0, rr(-0.4, 0.4)], cast: false });
  const glint = sprite(TEX.glow, new THREE.Color(1.2, 1.4, 1.7), 0.5, 0.5); glint.position.set(-0.2, 0.7, 0.3); g.add(glint);
  return { root: g, block: m, glint };
}
/** a bola de sorvete que cai na cabeça (Casquinha) */
export function buildScoopBall(i = 0) {
  const g = new THREE.Group();
  add(g, SPH(0.15, 18, 12), M5.scoops()[i % 4], [0, 0, 0], { s: [1, 0.88, 1] });
  return g;
}
/** o Sol de Verão (o poder do Mundo 5) */
export function buildSolPower() {
  const g = new THREE.Group();
  const rays = group(g);
  for (let i = 0; i < 12; i++) { const r = add(rays, cached('solRay', () => { const sh = new THREE.Shape(); sh.moveTo(-0.35, 0); sh.lineTo(0, 1.4); sh.lineTo(0.35, 0); return new THREE.ShapeGeometry(sh); }), M5.ray(), [0, 0, -0.01], { cast: false, recv: false }); r.rotation.z = (i / 12) * Math.PI * 2; r.position.set(-Math.sin(r.rotation.z) * 2.3, Math.cos(r.rotation.z) * 2.3, -0.01); }
  const disc = add(g, cached('solD', () => new THREE.CircleGeometry(2.4, 48)), M5.sun(), [0, 0, 0], { cast: false, recv: false });
  const glow = sprite(TEX.glow, new THREE.Color(1.8, 1.4, 0.6), 12, 0.85); g.add(glow);
  return { root: g, disc, rays, glow };
}

// ───────────────────────── bichos ─────────────────────────
function skates(legs: { hip: THREE.Group }[], blade: THREE.Material, boot: THREE.Material) {
  // patins em cada pata de trás e do meio (presos no "pé" de cada perna)
  for (const L of legs) {
    const foot = L.hip.children[1] as THREE.Mesh | undefined;
    if (!foot) continue;
    const g = new THREE.Group();
    g.position.set(0, 0.5, 0);
    add(g, SPH(0.03, 10, 8), boot, [0, 0, 0], { s: [1.3, 0.8, 1] });
    add(g, cached('blade', () => new THREE.BoxGeometry(0.11, 0.012, 0.006)), blade, [0, -0.035, 0], { cast: false });
    foot.add(g);
    g.scale.set(1 / foot.scale.x, 1 / foot.scale.y, 1 / foot.scale.z);
  }
}
function patinadora(): AntModel {
  const root = new THREE.Group(), body = group(root, [0, 0.26, 0]);
  const M = M5.skater().clone(), D = M5.skaterDark().clone();
  add(body, SPH(0.15, 18, 14), M, [-0.3, 0.04, 0], { s: [1.3, 1, 1.05] });
  add(body, SPH(0.05, 10, 8), M, [-0.14, 0.01, 0]);
  add(body, SPH(0.085, 14, 12), M, [-0.03, 0.02, 0], { s: [1.4, 1, 1] });
  const head = group(body, [0.17, 0.08, 0]);
  add(head, SPH(0.155, 20, 16), M, [0, 0, 0], { s: [1, 0.95, 1.05] });
  // gorro com pompom e cachecol esvoaçante
  const cap = group(head, [-0.07, 0.1, 0]);
  cap.rotation.z = 0.75;
  add(cap, SPH(0.13, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M5.scarf(), [0, 0, 0], { s: [1, 0.9, 1.05] });
  add(cap, cached('capBand', () => new THREE.TorusGeometry(0.125, 0.025, 8, 24)), MAT.white, [0, 0.01, 0], { r: [Math.PI / 2, 0, 0], s: [1, 1.05, 1] });
  add(cap, SPH(0.05, 12, 10), MAT.white, [0, 0.14, 0]);
  const scarf = group(body, [0.07, 0.02, 0]);
  add(scarf, cached('scarfR', () => new THREE.TorusGeometry(0.085, 0.03, 8, 20)), M5.scarf(), [0, 0, 0], { r: [0, Math.PI / 2, 0] });
  const tail = group(scarf, [-0.02, 0, 0.06]);
  add(tail, cached('scarfT', () => new RoundedBox(1, 0.2)), M5.scarf(), [-0.12, 0, 0], { s: [0.22, 0.03, 0.06] });
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.75, Math.PI / 2, 0);
  const f = face(fh, { y: 0.05, z: 0.115, gap: 0.062, r: 0.056, smile: 0.028, brows: false });
  const an = antennae(head, D, M, 1);
  const legs = legsOn(body, D, 3, { L: 1, r: 1 });
  skates(legs, M5.blade(), M5.boot());
  return { root, body, head, face: f, legs, antennae: an, cap: null, p: { fh, scarf, tail, hat: cap }, mats: [M, D] };
}
function pulga(): AntModel {
  const root = new THREE.Group(), body = group(root, [0, 0.2, 0]);
  const M = M5.flea().clone(), D = M5.fleaDark().clone();
  add(body, SPH(0.15, 20, 16), M, [-0.06, 0.04, 0], { s: [1.2, 1.1, 0.95] });
  const head = group(body, [0.12, 0.08, 0]);
  add(head, SPH(0.1, 18, 14), M, [0, 0, 0]);
  // protetores de orelha felpudos (rosa) e o arco
  for (const s of [-1, 1]) add(head, SPH(0.05, 12, 10), M5.muff(), [-0.01, 0.02, s * 0.09]);
  add(head, cached('muffArc', () => new THREE.TorusGeometry(0.095, 0.012, 6, 18, Math.PI)), MAT.white, [-0.01, 0.02, 0], { r: [0, Math.PI / 2, 0] });
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.5, Math.PI / 2, 0);
  const f = face(fh, { y: 0.03, z: 0.08, gap: 0.045, r: 0.042, smile: 0.02, brows: false });
  const an = antennae(head, D, M5.muff(), 0.7);
  const legs = legsOn(body, D, 2, { L: 0.8, r: 0.8 });
  // pernões de trás (o pulo!)
  const hind: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const h = group(body, [-0.12, 0.0, s * 0.1]);
    add(h, cached('fleaThigh', () => new THREE.CapsuleGeometry(0.035, 0.16, 4, 8)), D, [-0.02, 0.07, 0], { r: [0, 0, 0.9] });
    add(h, cached('fleaShin', () => new THREE.CapsuleGeometry(0.02, 0.16, 4, 8)), D, [-0.1, -0.06, 0], { r: [0, 0, -0.5] });
    hind.push(h);
  }
  return { root, body, head, face: f, legs, antennae: an, cap: null, p: { fh, hind0: hind[0], hind1: hind[1] }, mats: [M, D] };
}
function ieti(): AntModel {
  const root = new THREE.Group(), body = group(root, [0, 0.34, 0]);
  const M = M5.fur().clone(), D = M5.furDark().clone();
  const F = M5.yetiFace().clone();
  body.scale.setScalar(1.6);
  // corpo peludão (tufos)
  const tufts = (cx: number, cy: number, r: number, n: number) => { for (let i = 0; i < n; i++) { const a = rr(0, Math.PI * 2), b = rr(-1.2, 1.2); add(body, SPH(r * 0.42, 10, 8), M, [cx + Math.cos(a) * Math.cos(b) * r * 0.75, cy + Math.sin(b) * r * 0.75, Math.sin(a) * Math.cos(b) * r * 0.75], { cast: false }); } };
  add(body, SPH(0.17, 18, 14), M, [-0.3, 0.05, 0], { s: [1.3, 1.1, 1.1] }); tufts(-0.3, 0.05, 0.19, 12);
  add(body, SPH(0.11, 14, 12), M, [-0.04, 0.03, 0], { s: [1.3, 1.05, 1.05] }); tufts(-0.04, 0.03, 0.12, 7);
  const head = group(body, [0.17, 0.1, 0]);
  add(head, SPH(0.16, 20, 16), M, [0, 0, 0]);
  for (let i = 0; i < 9; i++) { const a = rr(-2.6, 0.6), b = rr(-0.8, 1.2); add(head, SPH(0.06, 10, 8), M, [Math.cos(a) * Math.cos(b) * 0.13, Math.sin(b) * 0.13, Math.sin(a) * Math.cos(b) * 0.14], { cast: false }); }
  // carinha azulada e chifrinhos
  add(head, SPH(0.11, 16, 12), F, [0.08, -0.01, 0], { s: [0.6, 0.9, 1] });
  for (const s of [-1, 1]) add(head, cached('ietiHorn', () => new THREE.ConeGeometry(0.025, 0.09, 8)), MAT.cocoWhite, [0.0, 0.16, s * 0.08], { r: [s * 0.4, 0, -0.2] });
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.45, Math.PI / 2, 0);
  const f = face(fh, { y: 0.03, z: 0.13, gap: 0.06, r: 0.05, smile: 0.03, brows: true, browMat: D });
  const legs = legsOn(body, M, 3, { L: 0.62, r: 2.6, y: -0.04 });
  // bracinhos fortes
  const arms: THREE.Group[] = [];
  for (const s of [-1, 1]) { const a = group(body, [0.08, 0.02, s * 0.12]); add(a, SPH(0.06, 12, 10), M, [0.06, -0.06, s * 0.03], { s: [1.4, 1, 1] }); arms.push(a); }
  return { root, body, head, face: f, legs, antennae: [], arms, cap: null, p: { fh }, mats: [M, D, F] };
}
/** Barão Gélido: louva-a-deus de cartola, monóculo e patins, com lâminas de gelo nos braços */
function barao(): AntModel {
  const root = new THREE.Group(), body = group(root, [0, 0.62, 0]);
  const M = M5.mantis().clone(), D = M5.mantisDark().clone();
  body.scale.setScalar(2.1);
  add(body, SPH(0.12, 18, 14), M, [-0.3, 0.02, 0], { s: [2.0, 0.8, 0.9] });
  // asinhas como fraque
  for (const s of [-1, 1]) add(body, cached('coatTail', () => new THREE.ConeGeometry(0.06, 0.32, 10)), M5.hat(), [-0.34, 0.06, s * 0.05], { r: [s * 0.1, 0, Math.PI / 2 + 0.25] });
  add(body, cached('thorax', () => new THREE.CapsuleGeometry(0.05, 0.22, 6, 12)), M, [0.0, 0.12, 0], { r: [0, 0, -0.9] });
  const head = group(body, [0.13, 0.28, 0]);
  add(head, cached('mHead', () => { const g = new THREE.SphereGeometry(0.11, 20, 16); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i); if (y < 0) { q.setX(i, q.getX(i) * (1 + y * 3)); q.setZ(i, q.getZ(i) * (1 + y * 1.5)); } } g.computeVertexNormals(); return g; }), M, [0, 0, 0], { s: [1, 1, 1.3] });
  // olhos grandes de louva-a-deus nas laterais (os da carinha ficam na frente)
  for (const s of [-1, 1]) add(head, SPH(0.045, 12, 10), D, [0.0, 0.04, s * 0.12], { cast: false });
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.3, Math.PI / 2, 0);
  const f = face(fh, { y: 0.0, z: 0.08, gap: 0.05, r: 0.04, smile: 0.024, brows: true, browMat: D, lidColor: 0x5aa8c0 });
  // monóculo e bigodinho
  const mono = add(fh, cached('mono', () => new THREE.TorusGeometry(0.03, 0.005, 6, 18)), M5.monocle(), [0.05, 0.0, 0.11], { cast: false });
  add(fh, cached('stache', () => new THREE.TorusGeometry(0.03, 0.009, 6, 14, Math.PI)), D, [0, -0.04, 0.1], { cast: false });
  // cartola
  const hat = group(head, [-0.01, 0.1, 0]);
  add(hat, cached('hatBrim', () => new THREE.CylinderGeometry(0.12, 0.12, 0.012, 24)), M5.hat(), [0, 0, 0]);
  add(hat, cached('hatTop', () => new THREE.CylinderGeometry(0.075, 0.08, 0.16, 24)), M5.hat(), [0, 0.085, 0]);
  add(hat, cached('hatBand', () => new THREE.CylinderGeometry(0.082, 0.082, 0.03, 24)), M5.hatBand(), [0, 0.03, 0]);
  add(hat, SPH(0.02, 8, 6), MAT.white, [0.07, 0.05, 0.03], { cast: false });
  hat.rotation.z = -0.15;
  const an = antennae(head, D, M5.hatBand(), 0.9);
  for (const g of an) g.position.y = 0.05;
  // braços-lâmina de gelo
  const arms: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const a = group(body, [0.08, 0.17, s * 0.06]);
    add(a, cached('mArm1', () => new THREE.CapsuleGeometry(0.02, 0.16, 4, 8)), M, [0.06, -0.06, 0], { r: [0, 0, 0.9] });
    const fore = group(a, [0.13, -0.12, 0]);
    add(fore, cached('mArm2', () => new THREE.CapsuleGeometry(0.016, 0.12, 4, 8)), M, [0.02, 0.06, 0], { r: [0, 0, -0.3] });
    add(fore, cached('iceBlade', () => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.05, 0.12, 0.0, 0.22); sh.lineTo(-0.02, 0.0); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.01, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.004, bevelSegments: 1 }); g.translate(0, 0, -0.005); return g; }), ICE_MAT(), [0.04, 0.1, 0], { cast: false });
    arms.push(a);
  }
  const legs = legsOn(body, D, 2, { L: 1.4, r: 0.8, y: -0.02 });
  skates(legs, M5.blade(), M5.hat());
  const stars = group(head, [0, 0.35, 0]); stars.visible = false;
  for (let i = 0; i < 4; i++) { const s = sprite(TEX.dizzy, 0xffffff, 0.1, 1, false); s.position.set(Math.cos(i * 1.57) * 0.16, 0, Math.sin(i * 1.57) * 0.16); stars.add(s); }
  const breath = sprite(TEX.glow, new THREE.Color(0.7, 1.1, 1.6), 0.4, 0); breath.position.set(0.25, 0.25, 0); body.add(breath);
  return { root, body, head, face: f, legs, antennae: an, arms, cap: null, p: { fh, hat, mono, stars, breath }, mats: [M, D] };
}

const ANT5: Partial<Record<AntKind, () => AntModel>> = { patinadora, pulga, ieti, barao };
export function buildAnt5(kind: AntKind): AntModel | null { return ANT5[kind]?.() ?? null; }
