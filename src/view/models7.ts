/**
 * Modelos do Mundo 7 (Vila dos Biscoitos): o Boneco de Gengibre, o Wafer Recheado, o Biscoito da
 * Sorte, o Macaron e os casamentos (Gengibre Glaçado, Macaron de Coco, Wafer Trufado); a Joaninha,
 * o Caracol, a Formiga-Pedreira e a Madame Centopeia; o disco de biscoito, o muro de biscoito
 * e o Trem de Biscoito. Mesmo estilo: redondinho, brilho de confeitaria, rostos grandes.
 */
import * as THREE from 'three';
import type { AntKind, SweetId } from '../data/defs';
import { add, cached, canvasTex, face, glossy, group, MAT, SPH, sprite, std, TEX, V3 } from './kit';
import { RoundedBox, type AntModel, type SweetModel } from './models';
import { antennae, legsOn } from './models4';

const once = <T>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
let seed = 77;
const rr = (a: number, b: number) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
const CANDY = [0xff4f8a, 0x4fc8ff, 0xffd84d, 0x8fe388, 0xb48cff];

export const M7 = {
  ginger: once(() => std(0xc8803a, 0.7, { bumpMap: TEX.noise, bumpScale: 1.6 })),
  wafer: once(() => std(0xf0c890, 0.75, { map: canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#f0c890'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8985a'; g.lineWidth = 3; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 8 + 4, 0); g.lineTo(i * 8 + 4, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 8 + 4); g.lineTo(w, i * 8 + 4); g.stroke(); } }), bumpMap: TEX.noise, bumpScale: 1 })),
  creme: once(() => std(0xffd8e8, 0.6)),
  fortune: once(() => std(0xf0c070, 0.6, { bumpMap: TEX.noise, bumpScale: 1 })),
  paper: once(() => std(0xffffff, 0.7, { side: THREE.DoubleSide, map: canvasTex(64, 16, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8406a'; for (let i = 0; i < 5; i++) g.fillRect(6 + i * 11, 6, 6, 3); }) })),
  macaronPink: once(() => glossy(0xffa8c8, 0.5, 0.4, { bumpMap: TEX.noise, bumpScale: 0.8 })),
  macaronGreen: once(() => glossy(0xb8e8a0, 0.5, 0.4, { bumpMap: TEX.noise, bumpScale: 0.8 })),
  macaronWhite: once(() => glossy(0xfff8f0, 0.5, 0.4, { bumpMap: TEX.noise, bumpScale: 1.2 })),
  ganache: once(() => glossy(0x6a3418, 0.3, 0.7)),
  // bichos
  lady: once(() => glossy(0xe8202a, 0.18, 1)), ladyDark: once(() => glossy(0x1a1014, 0.3, 0.8)),
  snailBody: once(() => glossy(0xc8e8a8, 0.3, 0.6)), shell: once(() => glossy(0xe8a860, 0.3, 0.8, { map: canvasTex(128, 32, (g, w, h) => { g.fillStyle = '#e8a860'; g.fillRect(0, 0, w, h); g.fillStyle = '#c86a3a'; for (let i = 0; i < 8; i++) g.fillRect(i * 16, 0, 6, h); }) })),
  mason: once(() => glossy(0x8a5a3a, 0.32, 1)), masonDark: once(() => glossy(0x4a2a1a, 0.4, 0.8)),
  helmet: once(() => glossy(0xffc81a, 0.25, 0.9)), trowel: once(() => glossy(0xb8c0c8, 0.2, 1, { metalness: 0.6 })),
  centi: once(() => glossy(0x7ad06a, 0.28, 1)), centiDark: once(() => glossy(0x3a8a3a, 0.35, 0.8)),
  sneaker: once(() => glossy(0xffffff, 0.35, 0.6)), sneakerSole: once(() => glossy(0xff5c8a, 0.4, 0.5)),
};

function shineDot(parent: THREE.Object3D, p: [number, number, number], s: [number, number, number]) {
  return add(parent, SPH(1, 12, 8), MAT.shine, p, { s, cast: false, recv: false });
}
function veil(parent: THREE.Object3D, p: [number, number, number], s: [number, number, number] = [1.1, 1.1, 1.1]) {
  add(parent, SPH(0.24, 20, 10, Math.PI * 1.05, Math.PI * 0.9, 0.15, 1.35), MAT.veil, p, { s, cast: false });
}

// ───────────────────────── doces ─────────────────────────
/** Boneco de Gengibre: biscoitinho com botões de bala e contorno de glacê; joga o disco */
function gengibre(glace = false): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const man = group(body, [0, 0.05, 0]);
  const M = M7.ginger();
  const flat = (geo: THREE.BufferGeometry, p: [number, number, number], s: [number, number, number] = [1, 1, 1]) => add(man, geo, M, p, { s });
  flat(cached('gmBody', () => new RoundedBox(1, 0.2)), [0, 0.3, 0], [0.32, 0.36, 0.12]);
  const head = group(man, [0, 0.6, 0]);
  add(head, cached('gmHead', () => new THREE.CylinderGeometry(0.17, 0.17, 0.12, 24)), M, [0, 0, 0], { r: [Math.PI / 2, 0, 0] });
  const legs = [-1, 1].map((sd) => add(man, cached('gmLeg', () => new THREE.CapsuleGeometry(0.06, 0.12, 4, 8)), M, [sd * 0.09, 0.08, 0], { s: [1, 1, 0.9] }));
  const armL = group(man, [-0.17, 0.4, 0]), armR = group(man, [0.17, 0.4, 0]);
  add(armL, cached('gmArm', () => { const g = new THREE.CapsuleGeometry(0.055, 0.14, 4, 8); g.rotateZ(Math.PI / 2); g.translate(0.08, 0, 0); return g; }), M, [0, 0, 0], { r: [0, Math.PI, 0] });
  add(armR, cached('gmArm', () => { const g = new THREE.CapsuleGeometry(0.055, 0.14, 4, 8); g.rotateZ(Math.PI / 2); g.translate(0.08, 0, 0); return g; }), M, [0, 0, 0]);
  // glacê: zigue-zague nos braços e pernas, botões de bala
  const icing = glace ? MAT.pinkIcing : MAT.icing;
  for (const [x, y] of [[-0.24, 0.4], [0.24, 0.4], [-0.09, 0.06], [0.09, 0.06]] as const) add(man, cached('gmZig', () => new THREE.TorusGeometry(0.04, 0.012, 6, 10, Math.PI)), icing, [x, y, 0.065], { cast: false });
  for (let i = 0; i < 3; i++) add(man, SPH(0.03, 10, 8), glossy(CANDY[i], 0.2, 1), [0, 0.42 - i * 0.1, 0.065], { cast: false });
  const f = face(head, { y: 0.0, z: 0.065, gap: 0.075, r: 0.045, smile: 0.03, brows: false });
  if (glace) { add(head, SPH(0.18, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.4), MAT.pinkIcing, [0, 0.03, 0], { s: [1, 0.6, 0.45], cast: false }); veil(head, [0, 0.02, -0.05], [1, 1, 0.7]); }
  // o disco na mão (some quando joga)
  const disc = group(armR, [0.24, 0, 0.05]);
  add(disc, cached('gmDisc', () => new THREE.CylinderGeometry(0.1, 0.1, 0.03, 20)), M, [0, 0, 0], { r: [Math.PI / 2, 0, 0] });
  add(disc, cached('gmDiscI', () => new THREE.TorusGeometry(0.07, 0.01, 6, 18)), icing, [0, 0, 0.018], { cast: false });
  return { root, body, p: { man, head, armL, armR, disc, legL: legs[0], legR: legs[1] }, face: f };
}
/** Wafer Recheado: tijolinho de wafer com recheio de morango, sério */
function wafer(choc = false): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const blk = group(body);
  for (let i = 0; i < 3; i++) {
    add(blk, cached('wfL', () => new RoundedBox(1, 0.05)), M7.wafer(), [0, 0.06 + i * 0.13, 0], { s: [0.58, 0.07, 0.4] });
    if (i < 2) add(blk, cached('wfF', () => new RoundedBox(1, 0.05)), M7.creme(), [0, 0.125 + i * 0.13, 0], { s: [0.55, 0.06, 0.38] });
  }
  if (choc) {
    add(blk, cached('wfChoc', () => new RoundedBox(1, 0.06)), MAT.choc, [0, 0.36, 0], { s: [0.6, 0.06, 0.42] });
    for (let i = 0; i < 5; i++) add(blk, cached('wfDrip', () => new THREE.CapsuleGeometry(0.022, 0.08, 4, 8)), MAT.choc, [-0.24 + i * 0.12, 0.3, 0.21], { cast: false });
    veil(blk, [0, 0.36, -0.05], [1.3, 1, 1]);
  }
  const f = face(blk, { y: 0.19, z: 0.205, gap: 0.09, r: 0.05, smile: 0.024, brows: true, browMat: MAT.chocDark });
  shineDot(blk, [-0.2, 0.33, 0.18], [0.04, 0.012, 0.01]);
  return { root, body, p: { blk }, face: f };
}
/** Biscoito da Sorte: dobradinho, com o papelzinho da sorte aparecendo */
function biscoitoSorte(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const ck = group(body, [0, 0.2, 0]);
  const half = (sd: number) => { const g = group(ck, [sd * 0.04, 0, 0]); add(g, cached('fcHalf', () => new THREE.SphereGeometry(0.2, 22, 14, 0, Math.PI)), M7.fortune(), [0, 0, 0], { s: [0.9, 1, 0.6], r: [0, sd > 0 ? 0 : Math.PI, sd * 0.4] }); return g; };
  const L = half(-1), R = half(1);
  const paper = add(ck, cached('fcPaper', () => new THREE.PlaneGeometry(0.34, 0.08)), M7.paper(), [0, 0.02, 0.0], { r: [0, 0.3, 0.05], cast: false });
  const f = face(ck, { y: -0.02, z: 0.12, gap: 0.07, r: 0.045, smile: 0.026, brows: false });
  add(body, SPH(0.13, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), MAT.cupGold, [0, 0, 0], { s: [1, 0.3, 1] });
  const glow = sprite(TEX.glow, new THREE.Color(1.4, 1.2, 0.6), 0.8, 0); glow.position.y = 0.3; ck.add(glow);
  return { root, body, p: { ck, L, R, paper, glow }, face: f };
}
/** Macaron: duas cascas e o recheio — a boca é o recheio! */
function macaron(coco = false): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const mac = group(body, [0, 0.16, 0]);
  const shellM = coco ? M7.macaronWhite() : M7.macaronPink();
  const shellGeo = cached('macShell', () => { const g = new THREE.SphereGeometry(0.24, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, 0.42, 1); return g; });
  const foot = cached('macFoot', () => new THREE.TorusGeometry(0.22, 0.025, 6, 28));
  const bottom = group(mac);
  add(bottom, shellGeo, shellM, [0, 0, 0], { r: [Math.PI, 0, 0] });
  add(bottom, foot, shellM, [0, 0.0, 0], { r: [Math.PI / 2, 0, 0], cast: false });
  const top = group(mac, [0, 0.07, 0]);
  add(top, shellGeo, shellM, [0, 0, 0]);
  add(top, foot, shellM, [0, 0.0, 0], { r: [Math.PI / 2, 0, 0], cast: false });
  add(mac, cached('macFill', () => new THREE.CylinderGeometry(0.2, 0.2, 0.07, 24)), coco ? MAT.coco : M7.ganache(), [0, 0.035, 0]);
  if (coco) { for (let i = 0; i < 10; i++) add(top, cached('macFlake', () => new THREE.BoxGeometry(0.04, 0.008, 0.016)), MAT.coco, [rr(-0.14, 0.14), 0.1, rr(-0.14, 0.14)], { r: [0, rr(0, 3), 0], cast: false }); veil(top, [0, 0.06, -0.04]); }
  const f = face(top, { y: 0.05, z: 0.18, gap: 0.08, r: 0.045, smile: 0.0, brows: true, browMat: MAT.chocDark });
  shineDot(top, [-0.1, 0.08, 0.13], [0.04, 0.012, 0.01]);
  return { root, body, p: { mac, top, bottom }, face: f };
}

const SWEET7: Partial<Record<SweetId, () => SweetModel>> = { gengibre: () => gengibre(false), gengibreGlace: () => gengibre(true), wafer: () => wafer(false), waferChoc: () => wafer(true), biscoitoSorte, macaron: () => macaron(false), macaronCoco: () => macaron(true) };
export function buildSweet7(id: SweetId): SweetModel | null { return SWEET7[id]?.() ?? null; }

/** o disco de biscoito do Boneco de Gengibre */
export function buildDiscShot() {
  const g = new THREE.Group();
  const spin = group(g);
  add(spin, cached('discC', () => new THREE.CylinderGeometry(0.13, 0.13, 0.04, 20)), M7.ginger(), [0, 0, 0], { cast: false });
  add(spin, cached('discI', () => new THREE.TorusGeometry(0.09, 0.012, 6, 20)), MAT.icing, [0, 0.022, 0], { r: [Math.PI / 2, 0, 0], cast: false });
  for (let i = 0; i < 4; i++) add(spin, SPH(0.018, 8, 6), glossy(CANDY[i], 0.2, 1), [Math.cos(i * 1.57) * 0.05, 0.025, Math.sin(i * 1.57) * 0.05], { cast: false });
  g.userData.spin = spin;
  return g;
}
/** muro de biscoito da Formiga-Pedreira */
export function buildCookieWall() {
  const g = new THREE.Group();
  const bricks = group(g);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 3 - (row === 2 ? 1 : 0); i++) {
    add(bricks, cached('cwBrick', () => new RoundedBox(1, 0.12)), row % 2 ? std(0x8a5230, 0.7) : M7.ginger(), [0, 0.1 + row * 0.19, -0.3 + i * 0.3 + (row % 2) * 0.15 - (row === 2 ? 0 : 0)], { s: [0.18, 0.17, 0.27] });
  }
  for (let i = 0; i < 4; i++) add(bricks, SPH(0.04, 8, 6), MAT.icing, [0.1, 0.2 + rr(0, 0.3), rr(-0.35, 0.35)], { cast: false });
  return { root: g, web: bricks };
}
/** o Trem de Biscoito (poder do Mundo 7) */
export function buildTrain() {
  const g = new THREE.Group();
  const M = M7.ginger(), C = std(0x8a5230, 0.7);
  const car = (x: number, loco: boolean) => {
    const c = group(g, [x, 0, 0]);
    add(c, cached('trBody', () => new RoundedBox(1, 0.12)), loco ? M : C, [0, 0.42, 0], { s: [0.9, 0.5, 0.6] });
    for (const sx of [-0.28, 0.28]) for (const sz of [-0.32, 0.32]) add(c, cached('trWheel', () => new THREE.CylinderGeometry(0.15, 0.15, 0.06, 18)), MAT.choc, [sx, 0.15, sz], { r: [Math.PI / 2, 0, 0] });
    add(c, cached('trRoof', () => new RoundedBox(1, 0.12)), glossy(loco ? 0xff5c8a : 0x4fc8ff, 0.3, 0.8), [0, 0.74, 0], { s: [0.96, 0.1, 0.66] });
    for (let i = 0; i < 4; i++) add(c, SPH(0.035, 8, 6), glossy(CANDY[i], 0.2, 1), [-0.3 + i * 0.2, 0.3, 0.31], { cast: false });
    if (loco) {
      add(c, cached('trChim', () => new THREE.CylinderGeometry(0.08, 0.12, 0.3, 14)), C, [0.3, 0.9, 0]);
      const f = face(c, { y: 0.45, z: 0.31, gap: 0.12, r: 0.07, smile: 0.04, brows: false });
      c.userData.face = f;
    }
    return c;
  };
  const loco = car(0, true); car(-1.0, false); car(-2.0, false);
  const smoke = sprite(TEX.glow, new THREE.Color(1.2, 1.2, 1.2), 0.8, 0.5, false); smoke.position.set(0.3, 1.1, 0); loco.add(smoke);
  return { root: g, loco, face: loco.userData.face as ReturnType<typeof face> };
}

// ───────────────────────── bichos ─────────────────────────
function joaninha(): AntModel {
  const root = new THREE.Group(), body = group(root, [0, 0.2, 0]);
  const M = M7.lady().clone(), D = M7.ladyDark().clone();
  // casco vermelho de bolinhas pretas (as duas metades abrem para voar)
  const covers: THREE.Group[] = [];
  for (const sd of [-1, 1]) {
    const c = group(body, [-0.08, 0.02, 0]);
    add(c, cached('ladyCov', () => new THREE.SphereGeometry(0.2, 22, 14, 0, Math.PI, 0, Math.PI / 2)), M, [0, 0, 0], { s: [1.2, 0.85, 1], r: [0, sd > 0 ? 0 : Math.PI, 0] });
    for (let i = 0; i < 3; i++) add(c, SPH(0.035, 10, 8), D, [-0.12 + i * 0.09, 0.12 - Math.abs(i - 1) * 0.03, sd * (0.1 + (i % 2) * 0.03)], { s: [1, 0.5, 1], cast: false });
    covers.push(c);
  }
  add(body, SPH(0.17, 16, 12), D, [-0.08, -0.02, 0], { s: [1.15, 0.6, 1] });
  const wings = [-1, 1].map((sd) => { const w = add(body, cached('ladyWing', () => { const g = new THREE.CircleGeometry(0.2, 16); g.translate(-0.1, 0, 0); g.rotateX(-Math.PI / 2); return g; }), new THREE.MeshStandardMaterial({ color: 0xe8f0ff, transparent: true, opacity: 0.5, side: THREE.DoubleSide }), [-0.04, 0.12, sd * 0.06], { cast: false }); w.visible = false; return w; });
  const head = group(body, [0.16, 0.02, 0]);
  add(head, SPH(0.1, 16, 12), D, [0, 0, 0]);
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.3, Math.PI / 2, 0);
  const f = face(fh, { y: 0.02, z: 0.085, gap: 0.05, r: 0.04, smile: 0.022, brows: false });
  const an = antennae(head, D, D, 0.7);
  const legs = legsOn(body, D, 3, { L: 0.7, r: 0.8, y: -0.05 });
  return { root, body, head, face: f, legs, antennae: an, cap: null, p: { fh, coverL: covers[0], coverR: covers[1], wingL: wings[0], wingR: wings[1] }, mats: [M, D] };
}
function caracol(): AntModel {
  const root = new THREE.Group(), body = group(root, [0, 0.12, 0]);
  const M = M7.snailBody().clone(), S = M7.shell().clone();
  const foot = add(body, cached('snFoot', () => new THREE.CapsuleGeometry(0.1, 0.42, 6, 12)), M, [0, -0.04, 0], { r: [0, 0, Math.PI / 2], s: [1, 1, 0.9] });
  const shell = group(body, [-0.08, 0.2, 0]);
  for (let i = 0; i < 4; i++) add(shell, cached(`snRing${i}`, () => new THREE.TorusGeometry(0.17 - i * 0.04, 0.07 - i * 0.012, 10, 24)), S, [i * 0.012, i * 0.025, 0], { r: [0, 0, 0] });
  add(shell, SPH(0.05, 10, 8), S, [0.05, 0.08, 0], { cast: false });
  const head = group(body, [0.24, 0.06, 0]);
  add(head, SPH(0.1, 16, 12), M, [0, 0, 0]);
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.2, Math.PI / 2, 0);
  const f = face(fh, { y: 0.0, z: 0.085, gap: 0.05, r: 0.04, smile: 0.022, brows: false });
  const stalks: THREE.Group[] = [];
  for (const sd of [-1, 1]) { const st = group(head, [0.02, 0.07, sd * 0.04]); add(st, cached('snStalk', () => new THREE.CapsuleGeometry(0.014, 0.12, 4, 8)), M, [0, 0.07, 0], { r: [sd * 0.2, 0, 0.2] }); add(st, SPH(0.03, 10, 8), MAT.eyeWhite, [0.02, 0.15, sd * 0.02], { cast: false }); stalks.push(st); }
  return { root, body, head, face: f, legs: [], antennae: stalks, cap: null, p: { fh, shell, foot }, mats: [M, S] };
}
function pedreira(): AntModel {
  const root = new THREE.Group(), body = group(root, [0, 0.24, 0]);
  const M = M7.mason().clone(), D = M7.masonDark().clone();
  add(body, SPH(0.15, 18, 14), M, [-0.3, 0.04, 0], { s: [1.3, 1, 1.05] });
  add(body, SPH(0.05, 10, 8), M, [-0.14, 0.01, 0]);
  add(body, SPH(0.085, 14, 12), M, [-0.03, 0.02, 0], { s: [1.4, 1, 1] });
  const head = group(body, [0.17, 0.08, 0]);
  add(head, SPH(0.155, 20, 16), M, [0, 0, 0], { s: [1, 0.95, 1.05] });
  const hat = group(head, [-0.03, 0.1, 0]);
  add(hat, SPH(0.15, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M7.helmet(), [0, 0, 0], { s: [1.05, 0.8, 1.05] });
  add(hat, cached('mhBrim', () => new THREE.CylinderGeometry(0.19, 0.19, 0.015, 24)), M7.helmet(), [0.03, 0, 0]);
  add(hat, cached('mhRidge', () => new THREE.TorusGeometry(0.1, 0.012, 6, 18, Math.PI)), M7.helmet(), [0, 0.04, 0], { r: [0, Math.PI / 2, 0] });
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.75, Math.PI / 2, 0);
  const f = face(fh, { y: 0.05, z: 0.115, gap: 0.062, r: 0.056, smile: 0.028, brows: true, browMat: D });
  const an = antennae(head, D, M, 1);
  for (const g of an) g.position.y = 0.04;
  const legs = legsOn(body, D, 3, { L: 1, r: 1 });
  const tool = group(body, [0.15, -0.02, 0.12]);
  add(tool, cached('trowelH', () => new THREE.CylinderGeometry(0.012, 0.012, 0.12, 6)), std(0x8a5a2a, 0.7), [0, 0.06, 0]);
  add(tool, cached('trowelB', () => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.06, 0.1); sh.lineTo(-0.06, 0.1); sh.closePath(); return new THREE.ShapeGeometry(sh); }), M7.trowel(), [0, -0.1, 0], { r: [0, 0, Math.PI], cast: false });
  return { root, body, head, face: f, legs, antennae: an, cap: null, p: { fh, hat, tool }, mats: [M, D] };
}
/** Madame Centopeia: corpo em gomos verdes, cem tênis e chapéu de flores */
function centopeia(): AntModel {
  const root = new THREE.Group(), body = group(root, [0, 0.36, 0]);
  const M = M7.centi().clone(), D = M7.centiDark().clone();
  body.scale.setScalar(1.8);
  const head = group(body, [0.18, 0.06, 0]);
  add(head, SPH(0.14, 20, 16), M, [0, 0, 0]);
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.3, Math.PI / 2, 0);
  const f = face(fh, { y: 0.02, z: 0.11, gap: 0.06, r: 0.05, smile: 0.028, brows: true, browMat: D, lidColor: 0x5aa84a });
  // batom e cílios
  add(fh, cached('cpLips', () => new THREE.TorusGeometry(0.022, 0.01, 6, 14)), glossy(0xff3a6a, 0.2, 1), [0, -0.055, 0.115], { s: [1.3, 0.7, 1], cast: false });
  const hat = group(head, [-0.02, 0.12, 0]);
  add(hat, cached('cpHatB', () => new THREE.CylinderGeometry(0.2, 0.2, 0.015, 24)), glossy(0xffe08a, 0.5, 0.3), [0, 0, 0]);
  add(hat, cached('cpHatT', () => new THREE.CylinderGeometry(0.1, 0.11, 0.08, 20)), glossy(0xffe08a, 0.5, 0.3), [0, 0.045, 0]);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; add(hat, SPH(0.028, 8, 6), glossy(CANDY[i % 5], 0.3, 0.6), [Math.cos(a) * 0.12, 0.06, Math.sin(a) * 0.12], { cast: false }); }
  const an = antennae(head, D, glossy(0xff8ab8, 0.3, 0.6), 0.9);
  for (const g of an) g.position.y = 0.06;
  // gomos (cada um com dois tênis)
  const segs: THREE.Group[] = [];
  const legs: { hip: THREE.Group; s: number; i: number; ph: number }[] = [];
  for (let i = 0; i < 7; i++) {
    const sg = group(body, [0.02 - i * 0.17, 0, 0]);
    add(sg, SPH(0.12 - i * 0.004, 16, 12), i % 2 ? D : M, [0, 0, 0], { s: [0.9, 0.85, 1] });
    for (const sd of [-1, 1]) {
      const hip = group(sg, [0, -0.04, sd * 0.09]);
      add(hip, cached('cpLeg', () => new THREE.CapsuleGeometry(0.014, 0.12, 4, 8)), D, [0, -0.06, sd * 0.03], { r: [sd * 0.4, 0, 0] });
      const shoe = group(hip, [0.02, -0.13, sd * 0.06]);
      add(shoe, cached('cpShoe', () => new THREE.CapsuleGeometry(0.025, 0.04, 4, 8)), M7.sneaker(), [0, 0, 0], { r: [0, 0, Math.PI / 2] });
      add(shoe, cached('cpSole', () => new RoundedBox(1, 0.2)), M7.sneakerSole(), [0, -0.022, 0], { s: [0.1, 0.012, 0.05], cast: false });
      legs.push({ hip, s: sd, i, ph: (i % 2 === 0) === (sd > 0) ? 0 : Math.PI });
    }
    segs.push(sg);
  }
  const stars = group(head, [0, 0.35, 0]); stars.visible = false;
  for (let i = 0; i < 4; i++) { const s = sprite(TEX.dizzy, 0xffffff, 0.09, 1, false); s.position.set(Math.cos(i * 1.57) * 0.15, 0, Math.sin(i * 1.57) * 0.15); stars.add(s); }
  const p: Record<string, THREE.Object3D> = { fh, hat, stars };
  segs.forEach((g, i) => (p['seg' + i] = g));
  return { root, body, head, face: f, legs, antennae: an, cap: null, p, mats: [M, D] };
}

const ANT7: Partial<Record<AntKind, () => AntModel>> = { joaninha, caracol, pedreira, centopeia };
export function buildAnt7(kind: AntKind): AntModel | null { return ANT7[kind]?.() ?? null; }
void V3;
