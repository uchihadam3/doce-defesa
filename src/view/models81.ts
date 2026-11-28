/**
 * Modelos do Mundo Secreto III (O Banquete Proibido): Trufa de Chocolate, Manjar de Coco, Sonho de
 * Padaria e Pavê; a Formiga-Garçom, a Mosca Varejeira, a Barata Cozinheira e o Rei Escaravelho.
 * O tiro: o bombom de trufa. A onda geladinha do manjar.
 */
import * as THREE from 'three';
import type { AntKind, SweetId } from '../data/defs';
import { add, cached, face, glossy, group, MAT, SPH, sprite, std, TEX } from './kit';
import { RoundedBox, type AntModel, type SweetModel } from './models';
import { antennae, legsOn } from './models4';

const once = <T>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
let seed = 8181;
const rr = (a: number, b: number) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };

export const M81 = {
  truffle: once(() => glossy(0x4a2414, 0.35, 0.6, { bumpMap: TEX.noise, bumpScale: 1.5 })),
  cocoa: once(() => std(0x5a3020, 0.9, { bumpMap: TEX.noise, bumpScale: 3 })),
  foil: once(() => glossy(0xffd040, 0.2, 1, { metalness: 0.7 })),
  blanc: once(() => glossy(0xfffaf0, 0.25, 0.7)),
  plum: once(() => glossy(0x6a1a3a, 0.1, 1)),
  dough: once(() => std(0xe8b060, 0.8, { bumpMap: TEX.noise, bumpScale: 2 })),
  cream: once(() => glossy(0xfff4d8, 0.4, 0.5)),
  sugarDust: once(() => std(0xffffff, 0.9)),
  glassDish: once(() => new THREE.MeshPhysicalMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.35, roughness: 0.05, clearcoat: 1, depthWrite: false })),
  layerChoc: once(() => glossy(0x5a2a14, 0.35, 0.6)), layerCream: once(() => glossy(0xfff0c8, 0.4, 0.5)), layerBisc: once(() => std(0xe8b870, 0.8)),
  // bichos
  waiter: once(() => glossy(0x2a2a3a, 0.3, 1)), waiterDark: once(() => glossy(0x101018, 0.35, 0.9)),
  silver: once(() => glossy(0xd8d8e0, 0.2, 1, { metalness: 0.7 })),
  fly: once(() => glossy(0x2a6a5a, 0.2, 1, { metalness: 0.4 })), flyDark: once(() => glossy(0x1a2a24, 0.3, 0.9)),
  flyWing: once(() => new THREE.MeshStandardMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.5, side: THREE.DoubleSide, roughness: 0.2 })),
  eyeRed: once(() => glossy(0xc82a2a, 0.15, 1)),
  roach: once(() => glossy(0x7a3a1a, 0.25, 1)), roachDark: once(() => glossy(0x3a1a08, 0.3, 0.9)),
  chefHat: once(() => std(0xffffff, 0.8)),
  scarab: once(() => glossy(0xe8b020, 0.15, 1, { metalness: 0.75 })), scarabDark: once(() => glossy(0x6a4a08, 0.25, 1, { metalness: 0.5 })),
  cape: once(() => std(0x6a1aa8, 0.8, { side: THREE.DoubleSide })),
  ruby: once(() => glossy(0xe8203a, 0.1, 1, { emissive: new THREE.Color(0x6a0a10), emissiveIntensity: 0.4 })),
  emerald: once(() => glossy(0x20c86a, 0.1, 1, { emissive: new THREE.Color(0x0a4a20), emissiveIntensity: 0.4 })),
};

function shineDot(parent: THREE.Object3D, p: [number, number, number], s: [number, number, number]) {
  return add(parent, SPH(1, 12, 8), MAT.shine, p, { s, cast: false, recv: false });
}
function cup(parent: THREE.Object3D, mat: THREE.Material, r = 0.2) {
  const g = group(parent);
  add(g, cached(`c81${r}`, () => new THREE.CylinderGeometry(r, r * 0.8, 0.1, 18, 1, true)), mat, [0, 0.05, 0]);
  add(g, cached(`c81b${r}`, () => new THREE.CircleGeometry(r * 0.8, 18)), mat, [0, 0.003, 0], { r: [-Math.PI / 2, 0, 0] });
  return g;
}

// ───────────────────────── doces ─────────────────────────
/** Trufa de Chocolate: bolinha de cacau num papel dourado, de monóculo */
function trufa(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  cup(body, MAT.cupGold, 0.21);
  const tf = group(body, [0, 0.22, 0]);
  add(tf, SPH(0.19, 22, 16), M81.cocoa(), [0, 0, 0], { s: [1, 0.95, 1] });
  for (let i = 0; i < 4; i++) add(tf, cached('tfDrizzle', () => new THREE.TorusGeometry(0.17, 0.008, 6, 22, Math.PI)), M81.foil(), [0, 0.06 - i * 0.03, 0], { r: [Math.PI / 2 + 0.3, 0, i * 0.8], cast: false });
  const mono = group(tf, [0.06, 0.03, 0.17]);
  add(mono, cached('tfMono', () => new THREE.TorusGeometry(0.04, 0.008, 6, 16)), M81.foil(), [0, 0, 0], { cast: false });
  add(mono, cached('tfChain', () => new THREE.CylinderGeometry(0.003, 0.003, 0.12, 4)), M81.foil(), [0.03, -0.07, 0], { r: [0, 0, 0.4], cast: false });
  const f = face(tf, { y: 0.02, z: 0.17, gap: 0.07, r: 0.045, smile: 0.024, brows: true, browMat: MAT.chocDark });
  shineDot(tf, [-0.08, 0.1, 0.12], [0.03, 0.02, 0.01]);
  return { root, body, p: { tf, mono }, face: f };
}
/** Manjar de Coco: pudinzão branco em forma de coroa, com calda de ameixa */
function manjar(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  add(body, cached('mjPlate', () => new THREE.CylinderGeometry(0.3, 0.26, 0.03, 28)), glossy(0xffffff, 0.25, 0.5), [0, 0.015, 0]);
  const mj = group(body, [0, 0.03, 0]);
  add(mj, cached('mjBody', () => { const g = new THREE.CylinderGeometry(0.17, 0.24, 0.3, 24, 1); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)); const k = 1 + Math.cos(a * 8) * 0.06; q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); } g.computeVertexNormals(); return g; }), M81.blanc(), [0, 0.15, 0]);
  add(mj, cached('mjSauce', () => new THREE.CylinderGeometry(0.17, 0.17, 0.025, 24)), M81.plum(), [0, 0.31, 0]);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; add(mj, cached('mjDrip', () => new THREE.CapsuleGeometry(0.018, 0.06, 3, 6)), M81.plum(), [Math.cos(a) * 0.17, 0.27, Math.sin(a) * 0.17], { cast: false }); }
  add(mj, SPH(0.04, 10, 8), M81.plum(), [0, 0.345, 0]);
  const f = face(mj, { y: 0.14, z: 0.22, gap: 0.08, r: 0.05, smile: 0.028, brows: false });
  shineDot(mj, [-0.1, 0.2, 0.15], [0.02, 0.05, 0.01]);
  return { root, body, p: { mj }, face: f };
}
/** Sonho de Padaria: bolinho frito polvilhado de açúcar, com creme saindo */
function sonho(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const sn = group(body, [0, 0.18, 0]);
  add(sn, SPH(0.22, 22, 16), M81.dough(), [0, 0, 0], { s: [1.1, 0.8, 1] });
  add(sn, cached('snCream', () => new THREE.TorusGeometry(0.2, 0.05, 10, 28)), M81.cream(), [0, 0.0, 0], { r: [Math.PI / 2, 0, 0], s: [1.1, 1, 1.4] });
  for (let i = 0; i < 26; i++) { const a = rr(0, Math.PI * 2), y = rr(0.06, 0.17); add(sn, SPH(0.012, 5, 4), M81.sugarDust(), [Math.cos(a) * (0.23 - y * 0.6), y, Math.sin(a) * (0.23 - y * 0.6)], { cast: false }); }
  const f = face(sn, { y: 0.07, z: 0.2, gap: 0.08, r: 0.05, smile: 0.028, brows: false });
  return { root, body, p: { sn }, face: f };
}
/** Pavê: travessa de vidro com camadas de biscoito, creme e chocolate */
function pave(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const pv = group(body, [0, 0, 0]);
  const layers: [THREE.Material, number][] = [[M81.layerBisc(), 0.06], [M81.layerCream(), 0.08], [M81.layerChoc(), 0.06], [M81.layerBisc(), 0.06], [M81.layerCream(), 0.08], [M81.layerChoc(), 0.05]];
  let y = 0.02;
  for (const [m, h] of layers) { add(pv, cached(`pvL${h}`, () => new RoundedBox(1, 0.12)), m, [0, y + h / 2, 0], { s: [0.54, h, 0.46] }); y += h; }
  add(pv, cached('pvDish', () => new RoundedBox(1, 0.1)), M81.glassDish(), [0, y / 2 + 0.01, 0], { s: [0.6, y + 0.04, 0.52], cast: false });
  for (let i = 0; i < 6; i++) add(pv, SPH(0.025, 8, 6), MAT.cherry ?? M81.plum(), [rr(-0.2, 0.2), y + 0.02, rr(-0.15, 0.15)], { cast: false });
  const f = face(pv, { y: 0.2, z: 0.265, gap: 0.1, r: 0.055, smile: 0.03, brows: true, browMat: MAT.chocDark });
  return { root, body, p: { pv }, face: f };
}

const SWEET81: Partial<Record<SweetId, () => SweetModel>> = { trufa, manjar, sonho, pave };
export function buildSweet81(id: SweetId): SweetModel | null { return SWEET81[id]?.() ?? null; }

// ───────────────────────── tiros ─────────────────────────
export function buildTruffleShot() {
  const g = new THREE.Group();
  add(g, SPH(0.08, 14, 10), M81.cocoa(), [0, 0, 0], { cast: false });
  add(g, cached('trS', () => new THREE.TorusGeometry(0.07, 0.008, 6, 16)), M81.foil(), [0, 0, 0], { r: [Math.PI / 2, 0, 0], cast: false });
  return g;
}

// ───────────────────────── bichos ─────────────────────────
function antBody(M: THREE.MeshPhysicalMaterial, y = 0.24) {
  const root = new THREE.Group(), body = group(root, [0, y, 0]);
  add(body, SPH(0.15, 18, 14), M, [-0.3, 0.04, 0], { s: [1.3, 1, 1.05] });
  add(body, SPH(0.05, 10, 8), M, [-0.14, 0.01, 0]);
  add(body, SPH(0.085, 14, 12), M, [-0.03, 0.02, 0], { s: [1.4, 1, 1] });
  const head = group(body, [0.17, 0.08, 0]);
  add(head, SPH(0.155, 20, 16), M, [0, 0, 0], { s: [1, 0.95, 1.05] });
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.75, Math.PI / 2, 0);
  return { root, body, head, fh };
}
/** Formiga-Garçom: preta, de gravatinha borboleta e bandeja de prata na mão */
function garcom(): AntModel {
  const M = M81.waiter().clone(), D = M81.waiterDark().clone();
  const b = antBody(M);
  const f = face(b.fh, { y: 0.05, z: 0.115, gap: 0.062, r: 0.056, smile: 0.028, brows: true, browMat: D });
  const an = antennae(b.head, D, M, 1);
  const legs = legsOn(b.body, D, 3, { L: 1, r: 1 });
  const bow = group(b.body, [0.06, 0.0, 0]);
  for (const sd of [-1, 1]) add(bow, cached('gcBow', () => new THREE.ConeGeometry(0.035, 0.06, 10)), glossy(0xe8203a, 0.3, 0.8), [0.05, -0.04, sd * 0.035], { r: [sd * Math.PI / 2, 0, 0], cast: false });
  add(bow, SPH(0.016, 8, 6), glossy(0xe8203a, 0.3, 0.8), [0.05, -0.04, 0], { cast: false });
  const tray = group(b.body, [0.0, 0.32, 0.0]);
  add(tray, cached('gcTray', () => new THREE.CylinderGeometry(0.2, 0.2, 0.015, 24)), M81.silver(), [0, 0, 0]);
  add(tray, cached('gcTrayR', () => new THREE.TorusGeometry(0.2, 0.012, 6, 24)), M81.silver(), [0, 0.008, 0], { r: [Math.PI / 2, 0, 0], cast: false });
  add(tray, cached('gcStick', () => new THREE.CylinderGeometry(0.01, 0.01, 0.22, 6)), D, [0, -0.11, 0], { cast: false });
  return { root: b.root, body: b.body, head: b.head, face: f, legs, antennae: an, cap: null, p: { fh: b.fh, tray, bow }, mats: [M, D] };
}
/** Mosca Varejeira: verde metálica, olhões vermelhos, asinhas */
function mosca(): AntModel {
  const M = M81.fly().clone(), D = M81.flyDark().clone();
  const root = new THREE.Group(), body = group(root, [0, 0.3, 0]);
  add(body, SPH(0.14, 18, 14), M, [-0.1, 0, 0], { s: [1.4, 0.9, 1] });
  const head = group(body, [0.12, 0.03, 0]);
  add(head, SPH(0.1, 16, 12), D, [0, 0, 0]);
  for (const sd of [-1, 1]) add(head, SPH(0.07, 14, 10), M81.eyeRed(), [0.03, 0.03, sd * 0.07], { s: [1, 1.1, 0.8] });
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.3, Math.PI / 2, 0);
  const f = face(fh, { y: -0.02, z: 0.09, gap: 0.04, r: 0.03, smile: 0.018, brows: false });
  const wings: THREE.Group[] = [];
  for (const sd of [-1, 1]) {
    const w = group(body, [-0.08, 0.1, sd * 0.06]);
    add(w, cached('flyWing', () => { const g = new THREE.CircleGeometry(0.18, 16); g.scale(1.6, 0.6, 1); g.translate(-0.18, 0, 0); g.rotateX(-Math.PI / 2); return g; }), M81.flyWing(), [0, 0, 0], { cast: false });
    wings.push(w);
  }
  const legs = legsOn(body, D, 2, { L: 0.6, r: 0.7 });
  return { root, body, head, face: f, legs, antennae: [], cap: null, p: { fh, wingL: wings[0], wingR: wings[1] }, mats: [M, D] };
}
/** Barata Cozinheira: casca marrom brilhante (a "tampa"), touca de chef e colherzinha */
function barata(): AntModel {
  const M = M81.roach().clone(), D = M81.roachDark().clone();
  const root = new THREE.Group(), body = group(root, [0, 0.2, 0]);
  add(body, SPH(0.12, 16, 12), M, [-0.02, 0, 0], { s: [1.6, 0.6, 1.1] });
  const shell = group(body, [-0.06, 0.05, 0]);
  add(shell, SPH(0.2, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M, [0, 0, 0], { s: [1.5, 0.55, 1.0] });
  add(shell, cached('brSeam', () => new THREE.BoxGeometry(0.55, 0.01, 0.01)), D, [0, 0.11, 0], { cast: false });
  const head = group(body, [0.24, 0.04, 0]);
  add(head, SPH(0.1, 16, 12), M, [0, 0, 0]);
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.45, Math.PI / 2, 0);
  const f = face(fh, { y: 0.02, z: 0.085, gap: 0.05, r: 0.04, smile: 0.022, brows: true, browMat: D });
  const an = antennae(head, D, M, 1.4);
  const hat = group(head, [-0.02, 0.09, 0]);
  add(hat, cached('brHatB', () => new THREE.CylinderGeometry(0.08, 0.08, 0.06, 14)), M81.chefHat(), [0, 0, 0]);
  for (let i = 0; i < 5; i++) add(hat, SPH(0.05, 10, 8), M81.chefHat(), [Math.cos(i * 1.25) * 0.05, 0.07, Math.sin(i * 1.25) * 0.05]);
  const legs = legsOn(body, D, 3, { L: 1.0, r: 1.0 });
  return { root, body, head, face: f, legs, antennae: an, cap: shell, p: { fh, hat }, mats: [M, D] };
}
/** Rei Escaravelho: dourado, coroa de pedras, capa roxa e cetro de garfo de sobremesa */
function escaravelho(): AntModel {
  const root = new THREE.Group(), body = group(root, [0, 0.34, 0]);
  const M = M81.scarab().clone(), D = M81.scarabDark().clone();
  body.scale.setScalar(2.1);
  add(body, SPH(0.25, 24, 16), M, [-0.08, 0.02, 0], { s: [1.35, 0.85, 1.15] });
  add(body, cached('esSeam', () => new THREE.BoxGeometry(0.6, 0.01, 0.012)), D, [-0.08, 0.235, 0], { cast: false });
  for (const sd of [-1, 1]) add(body, SPH(0.03, 10, 8), sd > 0 ? M81.ruby() : M81.emerald(), [-0.12, 0.18, sd * 0.12], { cast: false });
  const cape = group(body, [-0.1, 0.12, 0]);
  add(cape, cached('esCape', () => new THREE.SphereGeometry(0.26, 20, 12, Math.PI * 0.55, Math.PI * 0.9, 0, Math.PI * 0.55)), M81.cape(), [0, 0, 0], { s: [1.0, 0.75, 1.0] });
  const head = group(body, [0.22, 0.05, 0]);
  add(head, SPH(0.13, 20, 14), M, [0, 0, 0], { s: [1.1, 0.85, 1.1] });
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.5, Math.PI / 2, 0);
  const f = face(fh, { y: 0.02, z: 0.1, gap: 0.06, r: 0.05, smile: 0.026, brows: true, browMat: D, lidColor: 0xa87810 });
  const crown = group(head, [-0.01, 0.1, 0]);
  add(crown, cached('esCrownB', () => new THREE.CylinderGeometry(0.085, 0.095, 0.06, 16, 1, true)), M81.foil(), [0, 0, 0]);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; add(crown, cached('esCrownP', () => new THREE.ConeGeometry(0.02, 0.07, 6)), M81.foil(), [Math.cos(a) * 0.085, 0.06, Math.sin(a) * 0.085]); add(crown, SPH(0.012, 6, 4), i % 2 ? M81.ruby() : M81.emerald(), [Math.cos(a) * 0.085, 0.1, Math.sin(a) * 0.085], { cast: false }); }
  const legs = legsOn(body, D, 3, { L: 1.05, r: 1 });
  const arms: THREE.Group[] = [];
  const arm = group(body, [0.12, 0.06, 0.15]);
  add(arm, cached('esArm', () => new THREE.CapsuleGeometry(0.016, 0.12, 4, 8)), D, [0.04, -0.05, 0], { r: [0, 0, 0.8] });
  const fork = group(arm, [0.1, -0.08, 0]);
  add(fork, cached('esFork', () => new THREE.CylinderGeometry(0.008, 0.008, 0.3, 6)), M81.foil(), [0, 0.12, 0]);
  for (const dz of [-0.025, 0, 0.025]) add(fork, cached('esTine', () => new THREE.CylinderGeometry(0.005, 0.005, 0.08, 4)), M81.foil(), [0, 0.3, dz], { cast: false });
  arms.push(arm);
  const stars = group(head, [0, 0.32, 0]); stars.visible = false;
  for (let i = 0; i < 4; i++) { const s = sprite(TEX.dizzy, 0xffffff, 0.08, 1, false); s.position.set(Math.cos(i * 1.57) * 0.15, 0, Math.sin(i * 1.57) * 0.15); stars.add(s); }
  return { root, body, head, face: f, legs, antennae: [], arms, cap: null, p: { fh, cape, crown, fork, stars }, mats: [M, D] };
}

const ANT81: Partial<Record<AntKind, () => AntModel>> = { garcom, mosca, barata, escaravelho };
export function buildAnt81(kind: AntKind): AntModel | null { return ANT81[kind]?.() ?? null; }
