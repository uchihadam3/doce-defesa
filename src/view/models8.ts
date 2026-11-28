/**
 * Modelos do Mundo 8 (Formigueiro Real): os doces da festa de casamento — Cajuzinho, Olho de Sogra,
 * Camafeu, Pão de Ló e os casamentos (Cajuzinho de Coco, Camafeu Glaçado, Bolo dos Noivos); a guarda
 * real (Formiga-Guarda, Formiga-Cavadora, Formiga Alada) e a Rainha Formiga; a noz do Camafeu e a
 * Chuva de Arroz. Mesmo estilo: redondinho, brilho de confeitaria, rostos grandes.
 */
import * as THREE from 'three';
import type { AntKind, SweetId } from '../data/defs';
import { add, cached, canvasTex, face, glossy, group, MAT, SPH, sprite, std, TEX, V3 } from './kit';
import { RoundedBox, type AntModel, type SweetModel } from './models';
import { antennae, legsOn } from './models4';

const once = <T>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
let seed = 88;
const rr = (a: number, b: number) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };

export const M8 = {
  peanut: once(() => std(0xc8884a, 0.8, { bumpMap: TEX.noise, bumpScale: 2.5 })),
  cashew: once(() => glossy(0xf0d8a8, 0.4, 0.6)),
  prune: once(() => glossy(0x3a1428, 0.25, 0.9, { bumpMap: TEX.noise, bumpScale: 1.2 })),
  coco: once(() => std(0xfffcf4, 0.85, { bumpMap: TEX.noise, bumpScale: 2 })),
  fondant: once(() => glossy(0xfff8f0, 0.35, 0.6)),
  fondantPink: once(() => glossy(0xffc8dc, 0.35, 0.6)),
  walnut: once(() => std(0x9a6030, 0.7, { bumpMap: TEX.noise, bumpScale: 4 })),
  sponge: once(() => std(0xf0c060, 0.85, { bumpMap: TEX.noise, bumpScale: 3 })),
  sugarDust: once(() => std(0xffffff, 0.9, { bumpMap: TEX.noise, bumpScale: 2 })),
  // bichos
  royal: once(() => glossy(0xb83a2a, 0.3, 1)), royalDark: once(() => glossy(0x5a1a10, 0.35, 0.8)),
  shell: once(() => std(0xa8703a, 0.7, { bumpMap: TEX.noise, bumpScale: 4 })),
  digger: once(() => glossy(0x8a5a3a, 0.32, 1)), diggerDark: once(() => glossy(0x4a2a1a, 0.4, 0.8)),
  helmet: once(() => glossy(0xc8c8d0, 0.25, 0.9, { metalness: 0.5 })),
  wing: once(() => new THREE.MeshStandardMaterial({ color: 0xf0f4ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, roughness: 0.2, emissive: new THREE.Color(0x8a9ac8), emissiveIntensity: 0.2 })),
  queen: once(() => glossy(0xc84a3a, 0.25, 1)), queenDark: once(() => glossy(0x6a1a14, 0.3, 0.9)),
  velvet: once(() => std(0x8a1a4a, 0.85, { side: THREE.DoubleSide, bumpMap: TEX.noise, bumpScale: 1 })),
  ermine: once(() => std(0xffffff, 0.9, { map: canvasTex(64, 16, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1a1a'; for (let i = 0; i < 6; i++) g.fillRect(4 + i * 11, 5, 3, 6); }) })),
  gold: once(() => glossy(0xffd040, 0.2, 1, { metalness: 0.6 })),
  ruby: once(() => glossy(0xe8203a, 0.1, 1, { emissive: new THREE.Color(0x6a0a10), emissiveIntensity: 0.4 })),
  rice: once(() => std(0xfffcf4, 0.6)),
};

function shineDot(parent: THREE.Object3D, p: [number, number, number], s: [number, number, number]) {
  return add(parent, SPH(1, 12, 8), MAT.shine, p, { s, cast: false, recv: false });
}
function veil(parent: THREE.Object3D, p: [number, number, number], s: [number, number, number] = [1.1, 1.1, 1.1]) {
  add(parent, SPH(0.24, 20, 10, Math.PI * 1.05, Math.PI * 0.9, 0.15, 1.35), MAT.veil, p, { s, cast: false });
}
function paperCup(parent: THREE.Object3D, mat: THREE.Material, r = 0.2) {
  const g = group(parent);
  add(g, cached(`pc${r}`, () => new THREE.CylinderGeometry(r, r * 0.8, 0.1, 18, 1, true)), mat, [0, 0.05, 0]);
  add(g, cached(`pcb${r}`, () => new THREE.CircleGeometry(r * 0.8, 18)), mat, [0, 0.003, 0], { r: [-Math.PI / 2, 0, 0] });
  return g;
}

// ───────────────────────── doces ─────────────────────────
/** Cajuzinho: amendoim em forma de caju, com a castanha em cima */
function cajuzinho(coco = false): SweetModel {
  const root = new THREE.Group(), body = group(root);
  paperCup(body, coco ? MAT.cupWhite : MAT.cupPink, 0.2);
  const cj = group(body, [0, 0.1, 0]);
  add(cj, cached('cajuB', () => { const g = new THREE.SphereGeometry(0.18, 20, 14); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i); const k = 1 - Math.max(0, y) * 1.2; q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); q.setY(i, y * 1.4 + 0.12); } g.computeVertexNormals(); return g; }), coco ? M8.coco() : M8.peanut(), [0, 0.06, 0]);
  const nut = add(cj, cached('cajuN', () => new THREE.CapsuleGeometry(0.035, 0.06, 4, 8)), M8.cashew(), [0, 0.44, 0], { r: [0, 0, 1.2] });
  if (coco) for (let i = 0; i < 12; i++) add(cj, cached('cjFlake', () => new THREE.BoxGeometry(0.035, 0.008, 0.016)), MAT.coco, [rr(-0.12, 0.12), rr(0.05, 0.35), 0.14], { r: [0, 0, rr(0, 3)], cast: false });
  if (coco) veil(cj, [0, 0.25, -0.04], [0.9, 1.1, 0.9]);
  const f = face(cj, { y: 0.16, z: 0.15, gap: 0.065, r: 0.045, smile: 0.026, brows: false });
  shineDot(cj, [-0.08, 0.28, 0.1], [0.015, 0.05, 0.01]);
  return { root, body, p: { cj, nut }, face: f };
}
/** Olho de Sogra: ameixa com um olhão de coco que nunca pisca */
function olhoSogra(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  paperCup(body, MAT.cupGold, 0.2);
  const pr = group(body, [0, 0.24, 0]);
  add(pr, SPH(0.2, 22, 16), M8.prune(), [0, 0, 0], { s: [1, 0.95, 0.9] });
  // o "olho": coco branco com a ameixa de pupila, pálpebra e sobrancelha brava
  const eye = group(pr, [0, 0.02, 0.15]);
  add(eye, SPH(0.11, 18, 14), M8.coco(), [0, 0, 0], { s: [1.15, 1, 0.5] });
  const pupil = add(eye, SPH(0.05, 14, 10), M8.prune(), [0, 0, 0.05], { s: [1, 1, 0.5] });
  add(pupil, SPH(0.015, 8, 6), MAT.shine, [-0.015, 0.015, 0.02], { cast: false });
  const lid = add(eye, SPH(0.12, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M8.prune(), [0, 0.0, 0], { s: [1.18, 1, 0.55] });
  lid.rotation.x = -0.4;
  const brow = add(pr, cached('osBrow', () => new THREE.CapsuleGeometry(0.02, 0.18, 4, 8)), MAT.chocDark, [0, 0.16, 0.16], { r: [0, 0, Math.PI / 2 + 0.25] });
  const mouth = add(pr, cached('osMouth', () => new THREE.TorusGeometry(0.03, 0.008, 6, 12, Math.PI)), MAT.mouth, [0, -0.12, 0.17], { cast: false });
  const f = face(pr, { y: 0.0, z: 0.0, gap: 0.01, r: 0.001, brows: false });
  f.g.visible = false;
  return { root, body, p: { pr, eye, pupil, lid, brow, mouth }, face: f };
}
/** Camafeu: bombom de nozes com fondant e meia noz em cima */
function camafeu(glace = false): SweetModel {
  const root = new THREE.Group(), body = group(root);
  paperCup(body, MAT.cupGold, 0.22);
  const cm = group(body, [0, 0.2, 0]);
  add(cm, SPH(0.2, 22, 16), glace ? M8.fondantPink() : M8.fondant(), [0, 0, 0], { s: [1, 0.85, 1] });
  const nut = group(cm, [0, 0.16, 0]);
  add(nut, cached('wnut', () => { const g = new THREE.SphereGeometry(0.09, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, 0.6, 0.8); return g; }), M8.walnut(), [0, 0, 0]);
  add(nut, cached('wnutL', () => new THREE.TorusGeometry(0.05, 0.012, 6, 14, Math.PI)), M8.walnut(), [0, 0.03, 0], { r: [0, Math.PI / 2, 0], cast: false });
  if (glace) { for (let i = 0; i < 10; i++) add(cm, cached('cmSpr', () => new THREE.CapsuleGeometry(0.008, 0.03, 2, 4)), glossy([0xff4f8a, 0x4fc8ff, 0xffd84d, 0x8fe388][i % 4], 0.3, 0.8), [rr(-0.14, 0.14), 0.12, rr(-0.14, 0.14)], { r: [Math.PI / 2, 0, rr(0, 3)], cast: false }); veil(cm, [0, 0.12, -0.05]); }
  const f = face(cm, { y: -0.02, z: 0.18, gap: 0.075, r: 0.048, smile: 0.026, brows: true, browMat: MAT.chocDark });
  shineDot(cm, [-0.1, 0.08, 0.13], [0.04, 0.015, 0.01]);
  return { root, body, p: { cm, nut }, face: f };
}
/** Pão de Ló: bolo fofíssimo e enorme, polvilhado de açúcar */
function paoDeLo(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const cake = group(body);
  add(cake, cached('pdlBody', () => new THREE.CylinderGeometry(0.3, 0.32, 0.3, 30)), M8.sponge(), [0, 0.15, 0]);
  add(cake, SPH(0.3, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2), M8.sponge(), [0, 0.3, 0], { s: [1, 0.3, 1] });
  add(cake, cached('pdlHole', () => new THREE.CylinderGeometry(0.07, 0.07, 0.02, 16)), MAT.chocDark, [0, 0.39, 0], { cast: false });
  for (let i = 0; i < 18; i++) { const a = rr(0, Math.PI * 2), r = rr(0.1, 0.27); add(cake, SPH(0.02, 6, 4), M8.sugarDust(), [Math.cos(a) * r, 0.36 - r * 0.15, Math.sin(a) * r], { s: [1, 0.4, 1], cast: false }); }
  const f = face(cake, { y: 0.15, z: 0.31, gap: 0.09, r: 0.05, smile: 0.03, brows: false });
  return { root, body, p: { cake }, face: f };
}
/** Bolo dos Noivos: três andares, glacê, corações e véu */
function boloNoivos(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const cake = group(body);
  [[0.3, 0.16, 0.08], [0.22, 0.15, 0.24], [0.14, 0.14, 0.39]].forEach(([r, h, y], i) => {
    add(cake, cached(`bnT${i}`, () => new THREE.CylinderGeometry(r, r, h, 28)), MAT.fondant, [0, y, 0]);
    add(cake, cached(`bnR${i}`, () => new THREE.TorusGeometry(r, 0.018, 6, 28)), MAT.pearl, [0, y - h / 2 + 0.01, 0], { r: [Math.PI / 2, 0, 0], cast: false });
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + i; add(cake, SPH(0.022, 8, 6), MAT.rose, [Math.cos(a) * r, y + 0.02, Math.sin(a) * r], { cast: false }); }
  });
  const heart = add(cake, cached('bnHeart', () => { const sh = new THREE.Shape(); sh.moveTo(0, -0.06); sh.bezierCurveTo(-0.09, 0, -0.07, 0.07, 0, 0.04); sh.bezierCurveTo(0.07, 0.07, 0.09, 0, 0, -0.06); return new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 }); }), MAT.red, [0, 0.54, 0], { s: [1.2, 1.2, 1.2] });
  veil(cake, [0, 0.46, -0.04], [0.8, 0.9, 0.8]);
  const f = face(cake, { y: 0.08, z: 0.3, gap: 0.09, r: 0.05, smile: 0.03, brows: false });
  return { root, body, p: { cake, heart }, face: f };
}

const SWEET8: Partial<Record<SweetId, () => SweetModel>> = { cajuzinho: () => cajuzinho(false), cajuCoco: () => cajuzinho(true), olhoSogra, camafeu: () => camafeu(false), camafeuGlace: () => camafeu(true), paoDeLo, boloNoivos };
export function buildSweet8(id: SweetId): SweetModel | null { return SWEET8[id]?.() ?? null; }

/** a noz do Camafeu */
export function buildNutShot() {
  const g = new THREE.Group();
  add(g, cached('nutS', () => { const ge = new THREE.SphereGeometry(0.07, 12, 10); ge.scale(1, 0.8, 0.9); return ge; }), M8.walnut(), [0, 0, 0], { cast: false });
  add(g, cached('nutL', () => new THREE.TorusGeometry(0.05, 0.01, 6, 14)), M8.walnut(), [0, 0, 0], { r: [0, Math.PI / 2, 0], cast: false });
  return g;
}
/** a Chuva de Arroz (o poder do Mundo 8): grãos de arroz e corações caindo */
export function buildRice() {
  const grains = new THREE.InstancedMesh(cached('riceG', () => new THREE.CapsuleGeometry(0.018, 0.04, 3, 6)), M8.rice(), 260);
  grains.frustumCulled = false; grains.castShadow = false;
  const hearts = new THREE.InstancedMesh(cached('riceH', () => { const sh = new THREE.Shape(); sh.moveTo(0, -0.06); sh.bezierCurveTo(-0.09, 0, -0.07, 0.07, 0, 0.04); sh.bezierCurveTo(0.07, 0.07, 0.09, 0, 0, -0.06); return new THREE.ShapeGeometry(sh); }), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.5, 0.8), side: THREE.DoubleSide }), 40);
  hearts.frustumCulled = false; hearts.castShadow = false;
  return { grains, hearts };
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
function guarda(): AntModel {
  const M = M8.royal().clone(), D = M8.royalDark().clone();
  const b = antBody(M);
  const f = face(b.fh, { y: 0.05, z: 0.115, gap: 0.062, r: 0.056, smile: 0.028, brows: true, browMat: D });
  const an = antennae(b.head, D, M, 1);
  const legs = legsOn(b.body, D, 3, { L: 1, r: 1 });
  // capacete com penacho, escudo de casca de noz, lança de palito
  const helm = group(b.head, [-0.02, 0.1, 0]);
  add(helm, SPH(0.15, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M8.gold(), [0, 0, 0], { s: [1.05, 0.75, 1.05] });
  add(helm, cached('plume', () => new THREE.CapsuleGeometry(0.03, 0.12, 4, 8)), M8.ruby(), [-0.04, 0.14, 0], { r: [0, 0, 0.5] });
  const shield = group(b.body, [0.32, 0.02, 0]);
  add(shield, cached('nutShield', () => { const g = new THREE.SphereGeometry(0.17, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, 1.2, 0.5); g.rotateZ(-Math.PI / 2); return g; }), M8.shell(), [0, 0, 0]);
  add(shield, cached('nutShieldC', () => new THREE.TorusGeometry(0.06, 0.015, 6, 16)), M8.gold(), [0.03, 0, 0], { r: [0, Math.PI / 2, 0], cast: false });
  const spear = group(b.body, [0.1, 0.05, -0.14]);
  add(spear, cached('spear', () => new THREE.CylinderGeometry(0.01, 0.01, 0.6, 6)), std(0xe8c890, 0.7), [0, 0.2, 0], { r: [0, 0, -0.3] });
  add(spear, cached('spearT', () => new THREE.ConeGeometry(0.025, 0.07, 8)), M8.gold(), [0.09, 0.48, 0], { r: [0, 0, -0.3] });
  return { root: b.root, body: b.body, head: b.head, face: f, legs, antennae: an, cap: shield, p: { fh: b.fh, helm, spear }, mats: [M, D] };
}
function cavadora(): AntModel {
  const M = M8.digger().clone(), D = M8.diggerDark().clone();
  const b = antBody(M, 0.22);
  const f = face(b.fh, { y: 0.05, z: 0.115, gap: 0.062, r: 0.056, smile: 0.028, brows: false });
  const an = antennae(b.head, D, M, 1);
  const legs = legsOn(b.body, D, 3, { L: 1, r: 1 });
  const helm = group(b.head, [-0.02, 0.1, 0]);
  add(helm, SPH(0.15, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M8.helmet(), [0, 0, 0], { s: [1.05, 0.75, 1.05] });
  add(helm, SPH(0.04, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 1.8, 1.2) }), [0.13, 0.03, 0], { cast: false });
  const lamp = sprite(TEX.glow, new THREE.Color(1.4, 1.2, 0.8), 0.4, 0.6); lamp.position.set(0.16, 0.03, 0); helm.add(lamp);
  const shovel = group(b.body, [0.15, -0.04, 0.13]);
  add(shovel, cached('shovH', () => new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6)), std(0x8a5a2a, 0.7), [0, 0.08, 0]);
  add(shovel, cached('shovB', () => new RoundedBox(1, 0.2)), M8.helmet(), [0, -0.05, 0], { s: [0.08, 0.1, 0.02] });
  return { root: b.root, body: b.body, head: b.head, face: f, legs, antennae: an, cap: null, p: { fh: b.fh, helm, shovel }, mats: [M, D] };
}
function alada(): AntModel {
  const M = M8.royal().clone(), D = M8.royalDark().clone();
  const b = antBody(M);
  const f = face(b.fh, { y: 0.05, z: 0.115, gap: 0.062, r: 0.056, smile: 0.028, brows: false, lidColor: 0xc87a6a });
  const an = antennae(b.head, D, M8.gold(), 1);
  const legs = legsOn(b.body, D, 3, { L: 0.8, r: 0.8 });
  const tiara = group(b.head, [-0.02, 0.14, 0]);
  add(tiara, cached('tiara', () => new THREE.TorusGeometry(0.08, 0.012, 6, 18, Math.PI)), M8.gold(), [0, 0, 0], { r: [0, Math.PI / 2, 0] });
  add(tiara, SPH(0.02, 8, 6), M8.ruby(), [0, 0.08, 0], { cast: false });
  const wings: THREE.Group[] = [];
  for (const sd of [-1, 1]) {
    const w = group(b.body, [-0.08, 0.12, sd * 0.04]);
    add(w, cached('aWing', () => { const g = new THREE.CircleGeometry(0.26, 18); g.scale(1.4, 0.55, 1); g.translate(-0.24, 0, 0); g.rotateX(-Math.PI / 2); return g; }), M8.wing(), [0, 0, 0], { cast: false });
    wings.push(w);
  }
  return { root: b.root, body: b.body, head: b.head, face: f, legs, antennae: an, cap: null, p: { fh: b.fh, wingL: wings[0], wingR: wings[1], tiara }, mats: [M, D] };
}
/** Rainha Formiga: abdômen enorme, manto de veludo com arminho, coroa e cetro */
function rainha(): AntModel {
  const root = new THREE.Group(), body = group(root, [0, 0.36, 0]);
  const M = M8.queen().clone(), D = M8.queenDark().clone();
  body.scale.setScalar(2.2);
  const abd = group(body, [-0.36, 0.04, 0]);
  add(abd, SPH(0.22, 22, 16), M, [0, 0, 0], { s: [1.4, 1.05, 1.1] });
  for (let i = 0; i < 3; i++) add(abd, cached('qBand', () => new THREE.TorusGeometry(0.2, 0.014, 6, 24)), D, [-0.08 + i * 0.1, 0, 0], { r: [0, Math.PI / 2, 0], s: [1, 1.05 - Math.abs(i - 1) * 0.08, 1.1 - Math.abs(i - 1) * 0.08], cast: false });
  add(body, SPH(0.05, 10, 8), M, [-0.12, 0.02, 0]);
  add(body, SPH(0.09, 14, 12), M, [0.0, 0.04, 0], { s: [1.3, 1, 1] });
  // manto
  const cape = group(body, [-0.02, 0.1, 0]);
  add(cape, cached('qCape', () => new THREE.SphereGeometry(0.2, 20, 12, Math.PI * 0.55, Math.PI * 0.9, 0, Math.PI * 0.6)), M8.velvet(), [0, 0, 0], { s: [1.6, 1.1, 1.2] });
  add(cape, cached('qCollar', () => new THREE.TorusGeometry(0.1, 0.035, 8, 20)), M8.ermine(), [0.05, 0.0, 0], { r: [0, Math.PI / 2, 0] });
  const head = group(body, [0.17, 0.12, 0]);
  add(head, SPH(0.15, 20, 16), M, [0, 0, 0], { s: [1, 0.95, 1.05] });
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.55, Math.PI / 2, 0);
  const f = face(fh, { y: 0.04, z: 0.11, gap: 0.06, r: 0.052, smile: 0.028, brows: true, browMat: D, lidColor: 0xa83a2a });
  add(fh, cached('qLips', () => new THREE.TorusGeometry(0.02, 0.009, 6, 14)), glossy(0xff3a6a, 0.2, 1), [0, -0.05, 0.11], { s: [1.3, 0.7, 1], cast: false });
  const crown = group(head, [-0.02, 0.13, 0]);
  add(crown, cached('qCrownB', () => new THREE.CylinderGeometry(0.09, 0.1, 0.06, 16, 1, true)), M8.gold(), [0, 0, 0]);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; add(crown, cached('qCrownP', () => new THREE.ConeGeometry(0.022, 0.07, 6)), M8.gold(), [Math.cos(a) * 0.09, 0.06, Math.sin(a) * 0.09]); add(crown, SPH(0.012, 6, 4), M8.ruby(), [Math.cos(a) * 0.09, 0.1, Math.sin(a) * 0.09], { cast: false }); }
  const an = antennae(head, D, M8.gold(), 1);
  for (const g of an) g.position.y = 0.06;
  const legs = legsOn(body, D, 3, { L: 1.1, r: 1 });
  // cetro de pirulito
  const arms: THREE.Group[] = [];
  const arm = group(body, [0.1, 0.06, 0.13]);
  add(arm, cached('qArm', () => new THREE.CapsuleGeometry(0.016, 0.12, 4, 8)), D, [0.04, -0.05, 0], { r: [0, 0, 0.8] });
  const scepter = group(arm, [0.1, -0.08, 0]);
  add(scepter, cached('qSc', () => new THREE.CylinderGeometry(0.008, 0.008, 0.3, 6)), M8.gold(), [0, 0.12, 0]);
  add(scepter, cached('qScT', () => new THREE.CylinderGeometry(0.05, 0.05, 0.015, 18)), glossy(0xff6f9a, 0.2, 1), [0, 0.28, 0], { r: [Math.PI / 2, 0, 0] });
  arms.push(arm);
  const stars = group(head, [0, 0.36, 0]); stars.visible = false;
  for (let i = 0; i < 4; i++) { const s = sprite(TEX.dizzy, 0xffffff, 0.08, 1, false); s.position.set(Math.cos(i * 1.57) * 0.15, 0, Math.sin(i * 1.57) * 0.15); stars.add(s); }
  return { root, body, head, face: f, legs, antennae: an, arms, cap: null, p: { fh, abd, cape, crown, scepter, stars }, mats: [M, D] };
}

const ANT8: Partial<Record<AntKind, () => AntModel>> = { guarda, cavadora, alada, rainha };
export function buildAnt8(kind: AntKind): AntModel | null { return ANT8[kind]?.() ?? null; }
void V3;
