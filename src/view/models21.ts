/**
 * Modelos do Mundo Secreto I (Fábrica de Chiclete): Chiclete de Bola, Confete de Chocolate,
 * Maria-Mole e Pudim de Leite; a Formiga de Corda (de lata, com chave nas costas), a Formiga
 * Chicleteira, a Formiga Empilhadeira e o Doutor Gafanhoto. Os tiros: bola de chiclete, confete
 * e colherada de pudim. Mesmo estilo: redondinho, brilho de confeitaria, rostos grandes.
 */
import * as THREE from 'three';
import type { AntKind, SweetId } from '../data/defs';
import { add, cached, face, glossy, group, MAT, SPH, sprite, std, TEX } from './kit';
import { RoundedBox, type AntModel, type SweetModel } from './models';
import { antennae, legsOn } from './models4';

const once = <T>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
let seed = 2121;
const rr = (a: number, b: number) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
export const CONF_COLS = [0xff4f6a, 0xffd84d, 0x4fc8ff, 0x8fe388, 0xff8ad8, 0xff9a3a];

export const M21 = {
  gum: once(() => glossy(0xff8ac8, 0.35, 0.7)),
  gumDark: once(() => glossy(0xe0509a, 0.35, 0.7)),
  bubble: once(() => new THREE.MeshPhysicalMaterial({ color: 0xff9ad8, transparent: true, opacity: 0.45, roughness: 0.1, clearcoat: 1, depthWrite: false, emissive: new THREE.Color(0x8a2a5a), emissiveIntensity: 0.25 })),
  wrapper: once(() => std(0xfff4c8, 0.7, { side: THREE.DoubleSide })),
  tube: once(() => glossy(0x6a3aa8, 0.3, 0.8)),
  tubeCap: once(() => glossy(0xffd84d, 0.25, 0.9)),
  marsh: once(() => std(0xfff4f8, 0.85, { bumpMap: TEX.noise, bumpScale: 1.2 })),
  marshPink: once(() => std(0xffd0e0, 0.85, { bumpMap: TEX.noise, bumpScale: 1.2 })),
  flan: once(() => glossy(0xffd88a, 0.3, 0.6)),
  caramel: once(() => glossy(0xa8501a, 0.1, 1)),
  plate: once(() => glossy(0xffffff, 0.25, 0.5)),
  // bichos
  tin: once(() => glossy(0x9ab8c8, 0.25, 1, { metalness: 0.6 })), tinDark: once(() => glossy(0x4a5a6a, 0.3, 0.9, { metalness: 0.5 })),
  brass: once(() => glossy(0xe0b040, 0.25, 1, { metalness: 0.6 })),
  pinkAnt: once(() => glossy(0xd84a8a, 0.3, 1)), pinkAntDark: once(() => glossy(0x6a1a3a, 0.35, 0.8)),
  workAnt: once(() => glossy(0x8a4a2a, 0.3, 1)), workAntDark: once(() => glossy(0x3a1a0a, 0.35, 0.8)),
  hardhat: once(() => glossy(0xffc820, 0.25, 0.9)),
  steel: once(() => glossy(0x8a8a90, 0.3, 0.9, { metalness: 0.6 })),
  hopper: once(() => glossy(0x6ac83a, 0.3, 1)), hopperDark: once(() => glossy(0x2a6a1a, 0.35, 0.9)),
  coat: once(() => std(0xfafafa, 0.8, { side: THREE.DoubleSide })),
  lens: once(() => glossy(0x8ad8ff, 0.05, 1, { transparent: true, opacity: 0.7 })),
};

function shineDot(parent: THREE.Object3D, p: [number, number, number], s: [number, number, number]) {
  return add(parent, SPH(1, 12, 8), MAT.shine, p, { s, cast: false, recv: false });
}

// ───────────────────────── doces ─────────────────────────
/** Chiclete de Bola: um tabletinho rosa embrulhado, mascando e soprando bola */
function chiclete(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const ck = group(body, [0, 0.2, 0]);
  add(ck, cached('ckBody', () => new RoundedBox(1, 0.3)), M21.gum(), [0, 0, 0], { s: [0.36, 0.36, 0.3] });
  // a embalagem aberta embaixo, com as pontinhas torcidas
  add(ck, cached('ckWrap', () => new THREE.CylinderGeometry(0.21, 0.2, 0.14, 4, 1, true)), M21.wrapper(), [0, -0.12, 0], { r: [0, Math.PI / 4, 0] });
  for (const sd of [-1, 1]) add(ck, cached('ckTwist', () => new THREE.ConeGeometry(0.06, 0.12, 8)), M21.wrapper(), [sd * 0.25, -0.1, 0], { r: [0, 0, sd * Math.PI / 2] });
  const bub = add(ck, SPH(0.12, 20, 14), M21.bubble(), [0, -0.04, 0.2], { cast: false });
  const f = face(ck, { y: 0.05, z: 0.15, gap: 0.075, r: 0.05, smile: 0.0, brows: false });
  shineDot(ck, [-0.1, 0.1, 0.12], [0.03, 0.02, 0.01]);
  return { root, body, p: { ck, bub }, face: f };
}
/** Confete de Chocolate: um tubinho roxo cheio de confetes coloridos */
function confete(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const tb = group(body, [0, 0, 0]);
  add(tb, cached('cfTube', () => new THREE.CylinderGeometry(0.16, 0.17, 0.42, 24)), M21.tube(), [0, 0.21, 0]);
  add(tb, cached('cfRim', () => new THREE.TorusGeometry(0.165, 0.025, 8, 24)), M21.tubeCap(), [0, 0.42, 0], { r: [Math.PI / 2, 0, 0] });
  add(tb, cached('cfBand', () => new THREE.CylinderGeometry(0.172, 0.172, 0.08, 24, 1, true)), M21.tubeCap(), [0, 0.12, 0]);
  // a pilha de confetes saindo por cima
  const pile = group(tb, [0, 0.44, 0]);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, r = i % 3 ? 0.09 : 0.03;
    add(pile, cached('cfDisc', () => { const g = new THREE.SphereGeometry(0.05, 14, 8); g.scale(1, 0.4, 1); return g; }), glossy(CONF_COLS[i % CONF_COLS.length], 0.25, 0.8), [Math.cos(a) * r, 0.02 + (i % 2) * 0.03, Math.sin(a) * r], { r: [rr(-0.5, 0.5), 0, rr(-0.5, 0.5)], cast: false });
  }
  const f = face(tb, { y: 0.26, z: 0.16, gap: 0.07, r: 0.05, smile: 0.028, brows: true, browMat: MAT.chocDark });
  shineDot(tb, [-0.1, 0.3, 0.12], [0.015, 0.08, 0.01]);
  return { root, body, p: { tb, pile }, face: f };
}
/** Maria-Mole: um cubão fofo de marshmallow com coco ralado */
function mariaMole(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const mm = group(body, [0, 0, 0]);
  add(mm, cached('mmBody', () => new RoundedBox(1, 0.22)), M21.marsh(), [0, 0.22, 0], { s: [0.5, 0.44, 0.46] });
  add(mm, cached('mmTop', () => new RoundedBox(1, 0.3)), M21.marshPink(), [0, 0.44, 0], { s: [0.52, 0.06, 0.48] });
  for (let i = 0; i < 22; i++) add(mm, cached('mmFlake', () => new THREE.BoxGeometry(0.04, 0.008, 0.018)), MAT.coco, [rr(-0.22, 0.22), rr(0.05, 0.47), i % 2 ? 0.235 : rr(-0.2, 0.2)], { r: [rr(0, 3), rr(0, 3), rr(0, 3)], cast: false });
  const f = face(mm, { y: 0.24, z: 0.235, gap: 0.09, r: 0.055, smile: 0.03, brows: false });
  return { root, body, p: { mm }, face: f };
}
/** Pudim de Leite: o clássico de calda, num pratinho */
function pudim(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  add(body, cached('pdPlate', () => new THREE.CylinderGeometry(0.3, 0.26, 0.03, 28)), M21.plate(), [0, 0.015, 0]);
  const pd = group(body, [0, 0.03, 0]);
  add(pd, cached('pdBody', () => new THREE.CylinderGeometry(0.17, 0.23, 0.26, 28)), M21.flan(), [0, 0.13, 0]);
  add(pd, cached('pdTop', () => new THREE.CylinderGeometry(0.17, 0.17, 0.03, 28)), M21.caramel(), [0, 0.27, 0]);
  add(pd, cached('pdHole', () => new THREE.CylinderGeometry(0.05, 0.05, 0.035, 16)), MAT.chocDark, [0, 0.275, 0], { cast: false });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; add(pd, cached('pdDrip', () => new THREE.CapsuleGeometry(0.018, 0.05 + 0.0, 3, 6)), M21.caramel(), [Math.cos(a) * 0.18, 0.23, Math.sin(a) * 0.18], { cast: false }); }
  add(body, cached('pdPool', () => new THREE.CylinderGeometry(0.27, 0.27, 0.01, 24)), M21.caramel(), [0, 0.032, 0], { cast: false });
  const f = face(pd, { y: 0.12, z: 0.2, gap: 0.08, r: 0.05, smile: 0.03, brows: false });
  shineDot(pd, [-0.08, 0.2, 0.15], [0.02, 0.05, 0.01]);
  return { root, body, p: { pd }, face: f };
}

const SWEET21: Partial<Record<SweetId, () => SweetModel>> = { chiclete, confete, mariaMole, pudim };
export function buildSweet21(id: SweetId): SweetModel | null { return SWEET21[id]?.() ?? null; }

// ───────────────────────── tiros ─────────────────────────
export function buildGumShot() {
  const g = new THREE.Group();
  add(g, SPH(0.08, 14, 10), M21.gum(), [0, 0, 0], { cast: false });
  add(g, SPH(0.02, 8, 6), MAT.shine, [-0.03, 0.03, 0.05], { cast: false });
  return g;
}
export function buildCandyShot(i: number) {
  const g = new THREE.Group();
  add(g, cached('cfShot', () => { const ge = new THREE.SphereGeometry(0.06, 12, 8); ge.scale(1, 0.45, 1); return ge; }), glossy(CONF_COLS[i % CONF_COLS.length], 0.25, 0.8), [0, 0, 0], { r: [Math.PI / 2, 0, 0], cast: false });
  return g;
}
export function buildPudimShot() {
  const g = new THREE.Group();
  add(g, cached('pdShot', () => new THREE.CylinderGeometry(0.08, 0.1, 0.1, 16)), M21.flan(), [0, 0, 0], { cast: false });
  add(g, cached('pdShotT', () => new THREE.CylinderGeometry(0.08, 0.08, 0.02, 16)), M21.caramel(), [0, 0.055, 0], { cast: false });
  return g;
}
/** a bolha de chiclete que prende uma formiga */
export function buildBubble() {
  const g = new THREE.Group();
  add(g, SPH(0.36, 24, 16), M21.bubble(), [0, 0, 0], { cast: false });
  add(g, SPH(0.06, 10, 8), MAT.shine, [-0.15, 0.17, 0.2], { s: [1, 0.6, 0.5], cast: false });
  return g;
}
/** a bola de chiclete colada num doce */
export function buildGumBlob() {
  const g = new THREE.Group();
  add(g, SPH(0.14, 14, 10), M21.gumDark(), [0, 0, 0], { s: [1.4, 0.6, 1.2] });
  for (let i = 0; i < 4; i++) add(g, cached('gumStr', () => new THREE.CapsuleGeometry(0.015, 0.12, 3, 6)), M21.gum(), [Math.cos(i * 1.6) * 0.12, -0.08, Math.sin(i * 1.6) * 0.1], { r: [0, 0, 0.2], cast: false });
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
/** Formiga de Corda: de lata, com rebites e a chave de dar corda nas costas */
function robo(): AntModel {
  const M = M21.tin().clone(), D = M21.tinDark().clone();
  const b = antBody(M);
  const f = face(b.fh, { y: 0.05, z: 0.115, gap: 0.062, r: 0.056, smile: 0.022, brows: false, lidColor: 0x6a7a8a });
  const an = antennae(b.head, D, M21.brass(), 1);
  const legs = legsOn(b.body, D, 3, { L: 1, r: 1 });
  for (let i = 0; i < 6; i++) add(b.body, SPH(0.014, 6, 4), M21.brass(), [-0.42 + (i % 3) * 0.1, 0.13, (i < 3 ? 1 : -1) * 0.1], { cast: false });
  add(b.body, cached('rbSeam', () => new THREE.TorusGeometry(0.15, 0.01, 6, 22)), M21.brass(), [-0.3, 0.04, 0], { r: [0, Math.PI / 2, 0], s: [1.05, 1, 1.3], cast: false });
  const key = group(b.body, [-0.32, 0.2, 0]);
  add(key, cached('rbKeyS', () => new THREE.CylinderGeometry(0.015, 0.015, 0.12, 8)), M21.brass(), [0, 0.04, 0]);
  for (const sd of [-1, 1]) add(key, cached('rbKeyW', () => new THREE.TorusGeometry(0.05, 0.016, 8, 16)), M21.brass(), [0, 0.11, sd * 0.06], { r: [0, 0, 0] });
  return { root: b.root, body: b.body, head: b.head, face: f, legs, antennae: an, cap: null, p: { fh: b.fh, key }, mats: [M, D] };
}
/** Formiga Chicleteira: rosa, mascando, com uma bola de chiclete na boca */
function chicleteira(): AntModel {
  const M = M21.pinkAnt().clone(), D = M21.pinkAntDark().clone();
  const b = antBody(M);
  const f = face(b.fh, { y: 0.05, z: 0.115, gap: 0.062, r: 0.056, smile: 0.0, brows: true, browMat: D });
  const an = antennae(b.head, D, M21.gum(), 1);
  const legs = legsOn(b.body, D, 3, { L: 1, r: 1 });
  const bub = add(b.head, SPH(0.07, 16, 12), M21.bubble(), [0.15, -0.06, 0], { cast: false });
  // boné de lado
  const cap = group(b.head, [-0.01, 0.11, 0]);
  add(cap, SPH(0.15, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M21.gumDark(), [0, 0, 0], { s: [1.05, 0.6, 1.05] });
  add(cap, cached('chVisor', () => new THREE.CylinderGeometry(0.1, 0.1, 0.015, 16, 1, false, 0, Math.PI)), M21.gumDark(), [0.02, 0.0, 0.1], { r: [0, -Math.PI / 2, 0] });
  return { root: b.root, body: b.body, head: b.head, face: f, legs, antennae: an, cap: null, p: { fh: b.fh, bub }, mats: [M, D] };
}
/** Formiga Empilhadeira: capacete amarelo e o garfo de empilhadeira na frente */
function empilhadeira(): AntModel {
  const M = M21.workAnt().clone(), D = M21.workAntDark().clone();
  const b = antBody(M, 0.26);
  b.body.scale.setScalar(1.15);
  const f = face(b.fh, { y: 0.05, z: 0.115, gap: 0.062, r: 0.056, smile: 0.026, brows: true, browMat: D });
  const an = antennae(b.head, D, M21.hardhat(), 1);
  const legs = legsOn(b.body, D, 3, { L: 1, r: 1.1 });
  const helm = group(b.head, [-0.02, 0.1, 0]);
  add(helm, SPH(0.15, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M21.hardhat(), [0, 0, 0], { s: [1.08, 0.78, 1.08] });
  add(helm, cached('ehBrim', () => new THREE.TorusGeometry(0.15, 0.014, 6, 22)), M21.hardhat(), [0, 0.0, 0], { r: [Math.PI / 2, 0, 0], cast: false });
  const fork = group(b.body, [0.3, -0.12, 0]);
  add(fork, cached('efMast', () => new THREE.BoxGeometry(0.03, 0.26, 0.2)), M21.steel(), [-0.02, 0.1, 0]);
  for (const sd of [-1, 1]) add(fork, cached('efTine', () => new THREE.BoxGeometry(0.2, 0.015, 0.03)), M21.steel(), [0.09, -0.02, sd * 0.07]);
  return { root: b.root, body: b.body, head: b.head, face: f, legs, antennae: an, cap: null, p: { fh: b.fh, helm, fork }, mats: [M, D] };
}
/** Doutor Gafanhoto: verde, jaleco branco, óculos de proteção e pernas de trás enormes */
function gafanhoto(): AntModel {
  const root = new THREE.Group(), body = group(root, [0, 0.34, 0]);
  const M = M21.hopper().clone(), D = M21.hopperDark().clone();
  body.scale.setScalar(2.0);
  const abd = group(body, [-0.3, 0.02, 0]);
  add(abd, cached('gfAbd', () => new THREE.CapsuleGeometry(0.11, 0.3, 6, 14)), M, [0, 0, 0], { r: [0, 0, Math.PI / 2 + 0.15] });
  for (let i = 0; i < 4; i++) add(abd, cached('gfBand', () => new THREE.TorusGeometry(0.105, 0.01, 6, 18)), D, [-0.12 + i * 0.07, -0.01 + i * 0.008, 0], { r: [0, Math.PI / 2, 0], cast: false });
  add(body, SPH(0.1, 14, 12), M, [-0.02, 0.05, 0], { s: [1.3, 1.1, 1] });
  // jaleco: uma capinha branca sobre o tórax, com bolso e caneta
  const coat = group(body, [-0.06, 0.06, 0]);
  add(coat, cached('gfCoat', () => new THREE.SphereGeometry(0.15, 18, 10, Math.PI * 0.5, Math.PI, 0, Math.PI * 0.62)), M21.coat(), [0, 0, 0], { s: [1.5, 1.1, 1.05] });
  add(coat, cached('gfPen', () => new THREE.CylinderGeometry(0.008, 0.008, 0.06, 6)), glossy(0x3a6ae8, 0.3, 0.8), [0.05, 0.02, 0.13], { cast: false });
  const head = group(body, [0.14, 0.13, 0]);
  add(head, cached('gfHead', () => { const g = new THREE.SphereGeometry(0.13, 20, 16); g.scale(1.15, 1.1, 0.95); return g; }), M, [0, 0, 0]);
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.45, Math.PI / 2, 0);
  const f = face(fh, { y: 0.02, z: 0.1, gap: 0.06, r: 0.05, smile: 0.026, brows: true, browMat: D });
  // óculos de proteção na testa
  const gog = group(head, [0.02, 0.09, 0]);
  add(gog, cached('gfStrap', () => new THREE.TorusGeometry(0.125, 0.014, 6, 24)), std(0x3a3a3a, 0.6), [0, 0, 0], { r: [0, 0, 0.3], s: [1, 1, 1.05] });
  for (const sd of [-1, 1]) add(gog, cached('gfLens', () => new THREE.CylinderGeometry(0.035, 0.035, 0.03, 16)), M21.lens(), [0.11, 0.03, sd * 0.045], { r: [0, 0, Math.PI / 2 - 0.3] });
  const an = antennae(head, D, M, 1.3);
  for (const g of an) g.position.y = 0.06;
  const legs = legsOn(body, D, 2, { L: 0.9, r: 0.9 });
  // as pernonas de trás (dobradas, prontas para pular)
  const hind: THREE.Group[] = [];
  for (const sd of [-1, 1]) {
    const h = group(body, [-0.1, 0.02, sd * 0.11]);
    add(h, cached('gfThigh', () => new THREE.CapsuleGeometry(0.035, 0.26, 4, 10)), M, [-0.08, 0.1, 0], { r: [0, 0, 1.0] });
    const shin = group(h, [-0.2, 0.2, 0]);
    add(shin, cached('gfShin', () => new THREE.CapsuleGeometry(0.018, 0.28, 4, 8)), D, [-0.02, -0.14, 0], { r: [0, 0, -0.25] });
    h.userData.shin = shin;
    hind.push(h);
  }
  // prancheta na mão
  const arms: THREE.Group[] = [];
  const arm = group(body, [0.08, 0.04, 0.12]);
  add(arm, cached('gfArm', () => new THREE.CapsuleGeometry(0.014, 0.1, 4, 8)), D, [0.03, -0.04, 0], { r: [0, 0, 0.8] });
  const board = group(arm, [0.08, -0.07, 0.02]);
  add(board, cached('gfBoard', () => new THREE.BoxGeometry(0.09, 0.12, 0.008)), std(0xc89a5a, 0.7), [0, 0, 0]);
  add(board, cached('gfPaper', () => new THREE.BoxGeometry(0.075, 0.09, 0.002)), std(0xffffff, 0.8), [0, -0.008, 0.005], { cast: false });
  arms.push(arm);
  const stars = group(head, [0, 0.32, 0]); stars.visible = false;
  for (let i = 0; i < 4; i++) { const s = sprite(TEX.dizzy, 0xffffff, 0.08, 1, false); s.position.set(Math.cos(i * 1.57) * 0.15, 0, Math.sin(i * 1.57) * 0.15); stars.add(s); }
  return { root, body, head, face: f, legs, antennae: an, arms, cap: null, p: { fh, abd, coat, gog, hindL: hind[0], hindR: hind[1], board, stars }, mats: [M, D] };
}

const ANT21: Partial<Record<AntKind, () => AntModel>> = { robo, chicleteira, empilhadeira, gafanhoto };
export function buildAnt21(kind: AntKind): AntModel | null { return ANT21[kind]?.() ?? null; }
