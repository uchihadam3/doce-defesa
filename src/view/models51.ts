/**
 * Modelos do Mundo Secreto II (Caverna de Rapadura): Rapadura, Bala de Coco, Pamonha e
 * Quebra-Queixo; o Morcego de Caramelo, o Besouro-Rinoceronte, a Minhoca Cavoucadora e a Dona
 * Toupeira. O tiro: a balinha torcida. As pedras de rapadura do desmoronamento.
 */
import * as THREE from 'three';
import type { AntKind, SweetId } from '../data/defs';
import { add, cached, face, glossy, group, MAT, SPH, sprite, std, TEX } from './kit';
import { RoundedBox, type AntModel, type SweetModel } from './models';
import { antennae, legsOn } from './models4';

const once = <T>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
let seed = 5151;
const rr = (a: number, b: number) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };

export const M51 = {
  rapadura: once(() => std(0xa8642a, 0.75, { bumpMap: TEX.noise, bumpScale: 4 })),
  rapaduraDark: once(() => std(0x7a4418, 0.8, { bumpMap: TEX.noise, bumpScale: 4 })),
  candyWhite: once(() => glossy(0xfffaf4, 0.35, 0.6)),
  paper: once(() => std(0xffffff, 0.7, { side: THREE.DoubleSide })),
  paperPink: once(() => std(0xff9ac8, 0.7, { side: THREE.DoubleSide })),
  husk: once(() => std(0xd8d08a, 0.8, { side: THREE.DoubleSide, bumpMap: TEX.noise, bumpScale: 1.5 })),
  corn: once(() => glossy(0xffd860, 0.4, 0.5)),
  string: once(() => std(0xc8a070, 0.8)),
  taffy: once(() => glossy(0xfff0f4, 0.4, 0.55)),
  taffyPink: once(() => glossy(0xffb8d0, 0.4, 0.55)),
  // bichos
  batC: once(() => glossy(0xb8682a, 0.3, 1)), batDark: once(() => glossy(0x5a2a10, 0.35, 0.9)),
  batWing: once(() => new THREE.MeshStandardMaterial({ color: 0xd8904a, roughness: 0.4, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })),
  rhino: once(() => glossy(0x3a5a2a, 0.25, 1)), rhinoDark: once(() => glossy(0x1a2a10, 0.3, 0.9)),
  horn: once(() => glossy(0xe8d8b0, 0.3, 0.8)),
  worm: once(() => glossy(0xff9ab0, 0.35, 0.8)), wormDark: once(() => glossy(0xc85a7a, 0.4, 0.7)),
  mole: once(() => glossy(0x6a5a6a, 0.75, 0.2, { bumpMap: TEX.noise, bumpScale: 2 })), moleNose: once(() => glossy(0xff8ab0, 0.3, 0.8)),
  helmet: once(() => glossy(0xffc820, 0.25, 0.9)),
  glass: once(() => glossy(0xc8e8ff, 0.05, 1, { transparent: true, opacity: 0.55 })),
  frame: once(() => glossy(0x3a2a1a, 0.3, 0.8)),
  wood: once(() => std(0xa87a4a, 0.8)), iron: once(() => glossy(0x8a8a90, 0.3, 0.9, { metalness: 0.6 })),
};

function shineDot(parent: THREE.Object3D, p: [number, number, number], s: [number, number, number]) {
  return add(parent, SPH(1, 12, 8), MAT.shine, p, { s, cast: false, recv: false });
}

// ───────────────────────── doces ─────────────────────────
/** Rapadura: tijolão de açúcar mascavo, com marcas de faca */
function rapadura(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const rp = group(body, [0, 0, 0]);
  add(rp, cached('rpBody', () => new RoundedBox(1, 0.12)), M51.rapadura(), [0, 0.2, 0], { s: [0.56, 0.4, 0.42] });
  for (let i = 0; i < 3; i++) add(rp, cached('rpCut', () => new THREE.BoxGeometry(0.012, 0.02, 0.4)), M51.rapaduraDark(), [-0.16 + i * 0.16, 0.405, 0], { cast: false });
  for (let i = 0; i < 8; i++) add(rp, SPH(0.02, 6, 4), M51.rapaduraDark(), [rr(-0.25, 0.25), rr(0.05, 0.38), 0.212], { s: [1, 1, 0.4], cast: false });
  const f = face(rp, { y: 0.2, z: 0.215, gap: 0.1, r: 0.055, smile: 0.03, brows: true, browMat: MAT.chocDark });
  return { root, body, p: { rp }, face: f };
}
/** Bala de Coco: a balinha torcida, branca, no papel franjado colorido */
function balaDeCoco(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const bc = group(body, [0, 0.22, 0]);
  add(bc, cached('bcBody', () => { const g = new THREE.CylinderGeometry(0.15, 0.15, 0.3, 6, 6); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i), a = y * 4.5; const x = q.getX(i), z = q.getZ(i); q.setX(i, x * Math.cos(a) - z * Math.sin(a)); q.setZ(i, x * Math.sin(a) + z * Math.cos(a)); } g.computeVertexNormals(); return g; }), M51.candyWhite(), [0, 0, 0], { r: [0, 0, Math.PI / 2] });
  for (const sd of [-1, 1]) {
    const fr = group(bc, [sd * 0.2, 0, 0]);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; add(fr, cached('bcFringe', () => new THREE.PlaneGeometry(0.14, 0.035)), i % 2 ? M51.paper() : M51.paperPink(), [sd * 0.06, Math.cos(a) * 0.05, Math.sin(a) * 0.05], { r: [a, 0, sd * 0.4], cast: false }); }
  }
  const f = face(bc, { y: 0.0, z: 0.13, gap: 0.065, r: 0.045, smile: 0.026, brows: false });
  shineDot(bc, [-0.06, 0.08, 0.1], [0.04, 0.012, 0.01]);
  return { root, body, p: { bc }, face: f };
}
/** Pamonha: amarradinha na palha do milho */
function pamonha(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const pm = group(body, [0, 0.18, 0]);
  add(pm, cached('pmBody', () => new THREE.CapsuleGeometry(0.16, 0.22, 8, 16)), M51.husk(), [0, 0, 0], { r: [0, 0, Math.PI / 2], s: [1, 1, 0.85] });
  for (let i = 0; i < 4; i++) add(pm, cached('pmLeaf', () => new THREE.PlaneGeometry(0.42, 0.05)), M51.husk(), [0, 0.12 - i * 0.02, -0.08 + i * 0.05], { r: [0.2 + i * 0.3, 0, rr(-0.1, 0.1)], cast: false });
  for (const x of [-0.13, 0.13]) add(pm, cached('pmTie', () => new THREE.TorusGeometry(0.15, 0.012, 6, 18)), M51.string(), [x, 0, 0], { r: [0, Math.PI / 2, 0], s: [1, 1, 0.85], cast: false });
  add(pm, cached('pmBow', () => new THREE.TorusGeometry(0.035, 0.01, 6, 12)), M51.string(), [0.13, 0.15, 0.05], { cast: false });
  const peek = add(pm, SPH(0.08, 12, 8), M51.corn(), [0, 0.1, 0.1], { s: [1.4, 0.5, 0.7], cast: false });
  const f = face(pm, { y: 0.0, z: 0.14, gap: 0.075, r: 0.048, smile: 0.028, brows: false });
  return { root, body, p: { pm, peek }, face: f };
}
/** Quebra-Queixo: um bloco grudento de cocada puxa-puxa, branco e rosa */
function quebraQueixo(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const qq = group(body, [0, 0, 0]);
  add(qq, cached('qqBody', () => new RoundedBox(1, 0.25)), M51.taffy(), [0, 0.18, 0], { s: [0.44, 0.34, 0.4] });
  add(qq, cached('qqStripe', () => new RoundedBox(1, 0.25)), M51.taffyPink(), [0, 0.18, 0], { s: [0.46, 0.1, 0.42] });
  for (let i = 0; i < 14; i++) add(qq, cached('qqFlake', () => new THREE.BoxGeometry(0.035, 0.008, 0.016)), MAT.coco, [rr(-0.2, 0.2), 0.36, rr(-0.18, 0.18)], { r: [0, rr(0, 3), 0], cast: false });
  // um fio puxa-puxa saindo de cima
  const pull = add(qq, cached('qqPull', () => new THREE.CapsuleGeometry(0.02, 0.18, 4, 8)), M51.taffy(), [0.1, 0.42, 0], { r: [0, 0, -0.4], cast: false });
  const f = face(qq, { y: 0.17, z: 0.205, gap: 0.085, r: 0.052, smile: 0.03, brows: true, browMat: MAT.chocDark });
  return { root, body, p: { qq, pull }, face: f };
}

const SWEET51: Partial<Record<SweetId, () => SweetModel>> = { rapadura, balaDeCoco, pamonha, quebraQueixo };
export function buildSweet51(id: SweetId): SweetModel | null { return SWEET51[id]?.() ?? null; }

// ───────────────────────── tiros e pedras ─────────────────────────
export function buildTwistShot() {
  const g = new THREE.Group();
  add(g, cached('twS', () => new THREE.CapsuleGeometry(0.04, 0.07, 4, 8)), M51.candyWhite(), [0, 0, 0], { r: [0, 0, Math.PI / 2], cast: false });
  for (const sd of [-1, 1]) add(g, cached('twF', () => new THREE.ConeGeometry(0.04, 0.06, 8)), M51.paperPink(), [sd * 0.09, 0, 0], { r: [0, 0, sd * Math.PI / 2], cast: false });
  return g;
}
/** a pedra de rapadura que cai do teto */
export function buildRock() {
  const g = new THREE.Group();
  add(g, cached('rkA', () => new THREE.DodecahedronGeometry(0.26, 0)), M51.rapadura(), [0, 0, 0], { s: [1.2, 0.8, 1] });
  add(g, cached('rkB', () => new THREE.DodecahedronGeometry(0.14, 0)), M51.rapaduraDark(), [0.18, 0.12, 0.05]);
  return g;
}
/** o montinho de pedras em cima do doce soterrado */
export function buildRubble() {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) add(g, cached('rbl', () => new THREE.DodecahedronGeometry(0.12, 0)), i % 2 ? M51.rapadura() : M51.rapaduraDark(), [rr(-0.18, 0.18), rr(0, 0.12), rr(-0.15, 0.15)], { r: [rr(0, 3), rr(0, 3), 0] });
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
/** Morcego de Caramelo: corpinho redondo, orelhonas e asas de caramelo */
function morcego(): AntModel {
  const M = M51.batC().clone(), D = M51.batDark().clone();
  const root = new THREE.Group(), body = group(root, [0, 0.3, 0]);
  add(body, SPH(0.16, 18, 14), M, [0, 0, 0], { s: [1.1, 1, 1] });
  const head = group(body, [0.12, 0.08, 0]);
  add(head, SPH(0.13, 18, 14), M, [0, 0, 0]);
  for (const sd of [-1, 1]) add(head, cached('batEar', () => new THREE.ConeGeometry(0.05, 0.14, 8)), M, [-0.02, 0.13, sd * 0.07], { r: [sd * 0.3, 0, 0] });
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.45, Math.PI / 2, 0);
  const f = face(fh, { y: 0.03, z: 0.1, gap: 0.06, r: 0.05, smile: 0.02, brows: true, browMat: D });
  for (const sd of [-1, 1]) add(fh, cached('batFang', () => new THREE.ConeGeometry(0.01, 0.025, 6)), MAT.white, [sd * 0.015, -0.035, 0.11], { r: [Math.PI, 0, 0], cast: false });
  const wings: THREE.Group[] = [];
  for (const sd of [-1, 1]) {
    const w = group(body, [0, 0.04, sd * 0.12]);
    add(w, cached('batWing', () => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.12, 0.34); sh.quadraticCurveTo(0.02, 0.26, -0.04, 0.32); sh.quadraticCurveTo(-0.08, 0.2, -0.16, 0.26); sh.quadraticCurveTo(-0.14, 0.1, -0.2, 0.08); sh.lineTo(0, 0); const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); return g; }), M51.batWing(), [0, 0, 0], { s: [1, 1, sd], cast: false });
    wings.push(w);
  }
  const legs = legsOn(body, D, 1, { L: 0.5, r: 0.6 });
  return { root, body, head, face: f, legs, antennae: [], cap: null, p: { fh, wingL: wings[0], wingR: wings[1] }, mats: [M, D] };
}
/** Besouro-Rinoceronte: carapaça verde-escura e um chifrão (o chifre é a "tampa" que quebra) */
function rinoceronte(): AntModel {
  const M = M51.rhino().clone(), D = M51.rhinoDark().clone();
  const root = new THREE.Group(), body = group(root, [0, 0.26, 0]);
  add(body, SPH(0.24, 22, 16), M, [-0.12, 0.04, 0], { s: [1.4, 0.9, 1.1] });
  add(body, cached('rhSeam', () => new THREE.BoxGeometry(0.6, 0.012, 0.012)), D, [-0.12, 0.25, 0], { cast: false });
  const head = group(body, [0.2, 0.04, 0]);
  add(head, SPH(0.13, 18, 14), M, [0, 0, 0], { s: [1.1, 0.9, 1.05] });
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.55, Math.PI / 2, 0);
  const f = face(fh, { y: 0.02, z: 0.1, gap: 0.058, r: 0.05, smile: 0.02, brows: true, browMat: D });
  const horn = group(head, [0.1, 0.06, 0]);
  add(horn, cached('rhHorn', () => new THREE.ConeGeometry(0.05, 0.26, 10)), M51.horn(), [0.06, 0.1, 0], { r: [0, 0, -0.6] });
  add(horn, cached('rhHorn2', () => new THREE.ConeGeometry(0.025, 0.08, 8)), M51.horn(), [0.15, 0.22, 0], { r: [0, 0, 0.4] });
  const legs = legsOn(body, D, 3, { L: 1.05, r: 1.1 });
  const shine = shineDot(body, [-0.2, 0.22, 0.12], [0.06, 0.02, 0.03]);
  return { root, body, head, face: f, legs, antennae: [], cap: horn, p: { fh, shine }, mats: [M, D] };
}
/** Minhoca Cavoucadora: rosinha, em gomos, com capacete de mineiro */
function minhoca(): AntModel {
  const M = M51.worm().clone(), D = M51.wormDark().clone();
  const root = new THREE.Group(), body = group(root, [0, 0.12, 0]);
  const segs: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) segs.push(add(body, SPH(0.1 - i * 0.006, 14, 10), i % 2 ? M : D, [-0.13 * i, 0, 0], { s: [1.1, 1, 1] }));
  const head = group(body, [0.1, 0.06, 0]);
  add(head, SPH(0.12, 18, 14), M, [0, 0, 0]);
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.35, Math.PI / 2, 0);
  const f = face(fh, { y: 0.02, z: 0.1, gap: 0.055, r: 0.045, smile: 0.024, brows: false });
  const helm = group(head, [-0.01, 0.08, 0]);
  add(helm, SPH(0.12, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M51.helmet(), [0, 0, 0], { s: [1.05, 0.75, 1.05] });
  add(helm, SPH(0.03, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 1.8, 1.2) }), [0.11, 0.03, 0], { cast: false });
  return { root, body, head, face: f, legs: [], antennae: [], cap: null, p: { fh, helm, s0: segs[0], s1: segs[1], s2: segs[2], s3: segs[3], s4: segs[4], s5: segs[5] }, mats: [M, D] };
}
/** Dona Toupeira: gorducha, de óculos fundo de garrafa, capacete com lanterna e picareta */
function toupeira(): AntModel {
  const root = new THREE.Group(), body = group(root, [0, 0.36, 0]);
  const M = M51.mole().clone(), D = M51.batDark().clone();
  body.scale.setScalar(2.0);
  add(body, SPH(0.24, 22, 16), M, [-0.08, 0.02, 0], { s: [1.25, 1.0, 1.05] });
  add(body, SPH(0.15, 16, 12), std(0xa898a8, 0.85), [0.0, -0.02, 0], { s: [1.1, 0.9, 1.15] });
  const head = group(body, [0.2, 0.08, 0]);
  add(head, SPH(0.15, 20, 16), M, [0, 0, 0], { s: [1.1, 0.95, 1.05] });
  add(head, SPH(0.04, 12, 8), M51.moleNose(), [0.16, -0.02, 0]);
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.35, Math.PI / 2, 0);
  const f = face(fh, { y: 0.03, z: 0.11, gap: 0.06, r: 0.05, smile: 0.024, brows: true, browMat: D });
  for (const sd of [-1, 1]) {
    add(fh, cached('tpLens', () => new THREE.TorusGeometry(0.04, 0.009, 8, 18)), M51.frame(), [sd * 0.06, 0.03, 0.12], { cast: false });
    add(fh, cached('tpGlass', () => new THREE.CircleGeometry(0.038, 18)), M51.glass(), [sd * 0.06, 0.03, 0.125], { cast: false });
  }
  const helm = group(head, [-0.02, 0.1, 0]);
  add(helm, SPH(0.15, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M51.helmet(), [0, 0, 0], { s: [1.05, 0.75, 1.05] });
  add(helm, SPH(0.035, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 1.8, 1.2) }), [0.14, 0.03, 0], { cast: false });
  const lamp = sprite(TEX.glow, new THREE.Color(1.2, 1.0, 0.7), 0.22, 0.35); lamp.position.set(0.17, 0.03, 0); helm.add(lamp);
  // patonas de cavar
  const legs = legsOn(body, D, 2, { L: 0.9, r: 1 });
  const arms: THREE.Group[] = [];
  const arm = group(body, [0.12, 0.0, 0.17]);
  add(arm, SPH(0.06, 12, 8), M, [0.04, -0.06, 0], { s: [1.3, 0.8, 1] });
  for (let i = 0; i < 4; i++) add(arm, cached('tpClaw', () => new THREE.ConeGeometry(0.012, 0.05, 6)), MAT.white, [0.09, -0.08, -0.03 + i * 0.02], { r: [0, 0, -Math.PI / 2], cast: false });
  const pick = group(arm, [0.06, -0.04, 0.02]);
  add(pick, cached('tpPickH', () => new THREE.CylinderGeometry(0.01, 0.01, 0.3, 6)), M51.wood(), [0, 0.1, 0]);
  add(pick, cached('tpPickB', () => new THREE.CapsuleGeometry(0.012, 0.18, 4, 6)), M51.iron(), [0, 0.25, 0], { r: [0, 0, Math.PI / 2] });
  arms.push(arm);
  const stars = group(head, [0, 0.32, 0]); stars.visible = false;
  for (let i = 0; i < 4; i++) { const s = sprite(TEX.dizzy, 0xffffff, 0.08, 1, false); s.position.set(Math.cos(i * 1.57) * 0.15, 0, Math.sin(i * 1.57) * 0.15); stars.add(s); }
  return { root, body, head, face: f, legs, antennae: [], arms, cap: null, p: { fh, helm, pick, stars }, mats: [M, D] };
}

const ANT51: Partial<Record<AntKind, () => AntModel>> = { morcego, rinoceronte, minhoca, toupeira };
export function buildAnt51(kind: AntKind): AntModel | null { return ANT51[kind]?.() ?? null; }
void antennae;
