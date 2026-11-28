/**
 * Modelos do Mundo 6 (Vulcão de Caramelo): o Guarda-Chuva de Chocolate, a Bala Picante, o Pé de
 * Moleque, o Quindim e os casamentos (Cupcake Apimentado, Quindim de Coco, Pé de Moleque com Mel);
 * a Formiga-Brasa, o Tatu-Bola, o Cupim e o General Escorpião; a Chuva de Groselha, as bolhas de
 * caramelo, a casca de caramelo dos doces grudados e o aviso da erupção.
 * Mesmo estilo: redondinho, brilho de confeitaria, rostos grandes. Sem `sheen`/`transmission`.
 */
import * as THREE from 'three';
import type { AntKind, SweetId } from '../data/defs';
import { add, cached, canvasTex, face, glossy, group, MAT, SPH, sprite, std, TEX, V3 } from './kit';
import { buildSweet, RoundedBox, type AntModel, type SweetModel } from './models';
import { antennae, legsOn } from './models4';

const once = <T>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
let seed = 66;
const rr = (a: number, b: number) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };

export const FIRE_MAT = once(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.2, 0.3) }));
export const M6 = {
  caramel: once(() => glossy(0xe8862a, 0.12, 1, { emissive: new THREE.Color(0x6a2a00), emissiveIntensity: 0.35 })),
  caramelShell: once(() => new THREE.MeshPhysicalMaterial({ color: 0xf0a040, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, emissive: new THREE.Color(0x8a3a00), emissiveIntensity: 0.3, transparent: true, opacity: 0.6, depthWrite: false, envMapIntensity: 1.5 })),
  choc: once(() => glossy(0x5a2c16, 0.3, 0.9)),
  canopy: once(() => glossy(0xffffff, 0.35, 0.8, { side: THREE.DoubleSide, map: canvasTex(256, 64, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ff8ab8' : '#6a3418'; g.fillRect((i * w) / 8, 0, w / 8 + 1, h); } g.fillStyle = 'rgba(255,255,255,0.25)'; for (let i = 0; i < 8; i++) g.fillRect((i * w) / 8 + 3, 0, 3, h); }) })),
  candyRed: once(() => glossy(0xe8203a, 0.15, 1, { emissive: new THREE.Color(0x5a0a10), emissiveIntensity: 0.3 })),
  wrapper: once(() => glossy(0xffd8e0, 0.25, 0.8, { side: THREE.DoubleSide, transparent: true, opacity: 0.85 })),
  brittle: once(() => glossy(0xd8902a, 0.25, 0.9, { bumpMap: TEX.noise, bumpScale: 1.5 })),
  peanut: once(() => std(0xf0d0a0, 0.7, { bumpMap: TEX.noise, bumpScale: 1 })),
  quindim: once(() => glossy(0xffc81a, 0.08, 1, { emissive: new THREE.Color(0x8a5a00), emissiveIntensity: 0.25 })),
  coco: once(() => std(0xfff4e0, 0.85, { bumpMap: TEX.noise, bumpScale: 3 })),
  chili: once(() => glossy(0xe8202a, 0.2, 1)),
  // bichos
  ember: once(() => glossy(0x3a1a16, 0.5, 0.6, { emissive: new THREE.Color(0xff5a10), emissiveIntensity: 0.25, emissiveMap: canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 3; for (let i = 0; i < 16; i++) { let x = rr(0, w), y = rr(0, h); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { x += rr(-14, 14); y += rr(-10, 10); g.lineTo(x, y); } g.stroke(); } }) })),
  emberDark: once(() => glossy(0x1a0a08, 0.5, 0.5)),
  pill: once(() => glossy(0x8a86a8, 0.35, 0.8, { bumpMap: TEX.noise, bumpScale: 0.6 })), pillDark: once(() => glossy(0x4a4668, 0.4, 0.6)),
  termite: once(() => glossy(0xf4e4c8, 0.4, 0.6)), termiteHead: once(() => glossy(0xa8642a, 0.3, 0.9)),
  scorp: once(() => glossy(0xe0602a, 0.25, 1)), scorpDark: once(() => glossy(0x8a2a10, 0.3, 0.9)),
  army: once(() => glossy(0x3a5a3a, 0.5, 0.5)), medal: once(() => glossy(0xffd040, 0.2, 1, { metalness: 0.6 })),
  rainCloud: once(() => std(0xffc8dc, 0.9, { emissive: new THREE.Color(0x6a2a4a), emissiveIntensity: 0.2 })),
  rainDrop: once(() => glossy(0xe8306a, 0.1, 1, { emissive: new THREE.Color(0x8a0a2a), emissiveIntensity: 0.4 })),
};

function shineDot(parent: THREE.Object3D, p: [number, number, number], s: [number, number, number]) {
  return add(parent, SPH(1, 12, 8), MAT.shine, p, { s, cast: false, recv: false });
}

// ───────────────────────── doces ─────────────────────────
/** Guarda-Chuva: um bombonzinho de chocolate segurando um guarda-chuva listrado */
function guardaChuva(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const bon = group(body, [0, 0.2, 0]);
  add(bon, SPH(0.2, 22, 16), M6.choc(), [0, 0, 0], { s: [1, 0.95, 1] });
  for (let i = 0; i < 5; i++) add(bon, cached('gcStripe', () => new THREE.TorusGeometry(0.15, 0.008, 6, 20, Math.PI)), MAT.pinkIcing, [0, 0.12, -0.05 + i * 0.025], { r: [0.4, 0, 0], cast: false });
  const f = face(bon, { y: 0.0, z: 0.19, gap: 0.07, r: 0.048, smile: 0.026, brows: false });
  shineDot(bon, [-0.09, 0.1, 0.13], [0.02, 0.05, 0.01]);
  const um = group(body, [0.12, 0.2, 0.06]);
  add(um, cached('gcStick', () => new THREE.CylinderGeometry(0.014, 0.014, 0.6, 8)), MAT.cupWhite, [0, 0.3, 0]);
  add(um, cached('gcHook', () => new THREE.TorusGeometry(0.05, 0.016, 8, 16, Math.PI)), MAT.red, [0.05, 0, 0], { r: [0, 0, Math.PI] });
  const canopy = group(um, [0, 0.62, 0]);
  add(canopy, cached('gcCan', () => new THREE.SphereGeometry(0.42, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2.6)), M6.canopy(), [0, -0.14, 0], { s: [1, 0.75, 1] });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; add(canopy, SPH(0.022, 8, 6), MAT.cherry, [Math.cos(a) * 0.38, -0.1, Math.sin(a) * 0.38], { cast: false }); }
  add(canopy, SPH(0.03, 10, 8), MAT.cherry, [0, 0.17, 0]);
  return { root, body, p: { bon, um, canopy }, face: f };
}
/** Bala Picante: balinha de canela vermelha, embrulhada, com sobrancelhas de foguinho */
function balaPicante(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const candy = group(body, [0, 0.3, 0]);
  add(candy, SPH(0.2, 22, 16), M6.candyRed(), [0, 0, 0], { s: [1.25, 1, 1] });
  for (let i = 0; i < 4; i++) add(candy, cached('bpSwirl', () => new THREE.TorusGeometry(0.2, 0.012, 6, 24, Math.PI * 0.6)), MAT.white, [0, 0, 0], { r: [Math.PI / 2, 0, i * 1.6], s: [1.25, 1, 1], cast: false });
  const wraps: THREE.Group[] = [];
  for (const sd of [-1, 1]) {
    const w = group(candy, [sd * 0.26, 0, 0]);
    add(w, cached('bpWrap', () => { const g = new THREE.ConeGeometry(0.12, 0.18, 8, 1, true); g.rotateZ(Math.PI / 2); return g; }), M6.wrapper(), [sd * 0.06, 0, 0], { r: [0, sd > 0 ? Math.PI : 0, 0] });
    wraps.push(w);
  }
  const f = face(candy, { y: -0.01, z: 0.19, gap: 0.07, r: 0.05, smile: 0.024, brows: true, browMat: glossy(0xff8a1a, 0.2, 0.6, { emissive: new THREE.Color(0xff6a00), emissiveIntensity: 0.6 }) });
  const fl = sprite(TEX.glow, new THREE.Color(1.8, 0.8, 0.2), 0.5, 0.4); fl.position.set(0, 0.22, 0); candy.add(fl);
  shineDot(candy, [-0.1, 0.11, 0.13], [0.04, 0.015, 0.01]);
  add(body, SPH(0.13, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), MAT.cupGold, [0, 0, 0], { s: [1, 0.3, 1] });
  return { root, body, p: { candy, wrapL: wraps[0], wrapR: wraps[1], flame: fl }, face: f };
}
/** Pé de Moleque: um tijolão crocante de amendoim, carrancudo */
function peDeMoleque(mel = false): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const brick = group(body);
  add(brick, cached('pmB', () => new RoundedBox(1, 0.12)), M6.brittle(), [0, 0.2, 0], { s: [0.62, 0.38, 0.46] });
  const nuts = new THREE.InstancedMesh(cached('pmNut', () => new THREE.CapsuleGeometry(0.03, 0.04, 4, 8)), M6.peanut(), 22);
  const d = new THREE.Object3D();
  for (let i = 0; i < 22; i++) { const side = i % 3; d.position.set(rr(-0.28, 0.28), side === 0 ? 0.39 : rr(0.06, 0.36), side === 0 ? rr(-0.2, 0.2) : side === 1 ? 0.23 : -0.23); d.rotation.set(rr(0, 3), rr(0, 3), rr(0, 3)); d.scale.setScalar(1); d.updateMatrix(); nuts.setMatrixAt(i, d.matrix); }
  brick.add(nuts);
  const f = face(brick, { y: 0.2, z: 0.235, gap: 0.09, r: 0.05, smile: 0.024, brows: true, browMat: MAT.chocDark });
  if (mel) {
    add(brick, cached('pmMel', () => new RoundedBox(1, 0.1)), MAT.choc, [0, 0.41, 0], { s: [0.64, 0.06, 0.48] });
    for (let i = 0; i < 5; i++) add(brick, cached('pmDrip', () => new THREE.CapsuleGeometry(0.022, 0.07, 4, 8)), MAT.choc, [-0.24 + i * 0.12, 0.35, 0.24], { cast: false });
    add(brick, SPH(0.26, 20, 10, Math.PI * 1.05, Math.PI * 0.9, 0.15, 1.35), MAT.veil, [0, 0.32, -0.05], { s: [1.3, 1, 1.1], cast: false });
  }
  return { root, body, p: { brick }, face: f };
}
/** Quindim: cúpula amarela brilhante em cima de uma base de coco */
function quindim(coco = false): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const q = group(body);
  add(q, cached('qdBase', () => new THREE.CylinderGeometry(0.24, 0.26, 0.08, 28)), M6.coco(), [0, 0.04, 0]);
  add(q, cached('qdDome', () => new THREE.CylinderGeometry(0.16, 0.24, 0.3, 28, 1)), M6.quindim(), [0, 0.23, 0]);
  add(q, SPH(0.16, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2), M6.quindim(), [0, 0.38, 0], { s: [1, 0.35, 1] });
  shineDot(q, [-0.09, 0.3, 0.17], [0.02, 0.08, 0.01]);
  const f = face(q, { y: 0.22, z: 0.205, gap: 0.075, r: 0.048, smile: 0.026, brows: false });
  const glow = sprite(TEX.glow, new THREE.Color(1.4, 1.1, 0.3), 0.7, 0.3); glow.position.y = 0.3; q.add(glow);
  if (coco) {
    for (let i = 0; i < 14; i++) add(q, cached('qdFlake', () => new THREE.BoxGeometry(0.04, 0.008, 0.018)), MAT.coco, [rr(-0.12, 0.12), 0.43, rr(-0.12, 0.12)], { r: [0, rr(0, 3), 0], cast: false });
    add(q, SPH(0.22, 20, 10, Math.PI * 1.05, Math.PI * 0.9, 0.15, 1.35), MAT.veil, [0, 0.3, -0.04], { s: [1.1, 1.1, 1.1], cast: false });
  }
  return { root, body, p: { q, glow }, face: f };
}
function cupcakePimenta(): SweetModel {
  const m = buildSweet('cupcake'); m.body.scale.setScalar(1);
  m.p.cherry.visible = false;
  const c = group(m.p.swirl, [0, 0.36, 0]);
  add(c, cached('chili', () => { const pts = Array.from({ length: 8 }, (_, i) => new V3(Math.sin(i * 0.3) * 0.04, i * 0.03, 0)); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.03, 8); }), M6.chili(), [0, 0, 0], { r: [0, 0, 0.5] });
  add(c, cached('chiliStem', () => new THREE.CylinderGeometry(0.012, 0.016, 0.05, 6)), MAT.stem, [-0.1, 0.2, 0], { r: [0, 0, 0.8] });
  add(m.p.swirl, SPH(0.22, 20, 10, Math.PI * 1.05, Math.PI * 0.9, 0.15, 1.35), MAT.veil, [0, 0.12, -0.03], { s: [1.1, 1.1, 1.1], cast: false });
  const fl = sprite(TEX.glow, new THREE.Color(1.8, 0.8, 0.2), 0.5, 0.35); fl.position.y = 0.45; m.p.swirl.add(fl);
  m.p.flame = fl;
  return m;
}

const SWEET6: Partial<Record<SweetId, () => SweetModel>> = { guardaChuva, balaPicante, peDeMoleque: () => peDeMoleque(false), peMel: () => peDeMoleque(true), quindim: () => quindim(false), quindimCoco: () => quindim(true), cupcakePimenta };
export function buildSweet6(id: SweetId): SweetModel | null { return SWEET6[id]?.() ?? null; }

/** bolinha de fogo da Bala Picante */
export function buildFireShot() {
  const g = new THREE.Group();
  add(g, cached('fireBall', () => new THREE.SphereGeometry(0.07, 12, 10)), FIRE_MAT(), [0, 0, 0], { cast: false });
  add(g, cached('fireCore', () => new THREE.SphereGeometry(0.045, 10, 8)), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.2, 1.2) }), [0.02, 0, 0], { cast: false });
  const glow = sprite(TEX.glow, new THREE.Color(1.8, 0.9, 0.3), 0.55, 0.85); g.add(glow);
  return g;
}
/** a bolha de caramelo que o vulcão cospe */
export function buildBlob() {
  const g = new THREE.Group();
  add(g, SPH(0.16, 16, 12), M6.caramel(), [0, 0, 0], { cast: true });
  add(g, SPH(0.08, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.4, 0.5) }), [0.05, 0.05, 0.06], { cast: false });
  const glow = sprite(TEX.glow, new THREE.Color(1.8, 0.9, 0.3), 1.0, 0.8); g.add(glow);
  return g;
}
/** a casca de caramelo em volta de um doce grudado */
export function buildCaramelShell() {
  const g = new THREE.Group();
  add(g, SPH(0.36, 20, 14, 0, Math.PI * 2, 0, Math.PI / 1.6), M6.caramelShell(), [0, 0.12, 0], { s: [1.12, 1.75, 1.12], cast: false });
  const gl = sprite(TEX.glow, new THREE.Color(1.4, 0.8, 0.3), 0.5, 0.4); gl.position.set(-0.18, 0.6, 0.25); g.add(gl);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; add(g, cached('shDrip', () => new THREE.CapsuleGeometry(0.035, 0.1, 4, 8)), M6.caramel(), [Math.cos(a) * 0.33, 0.12, Math.sin(a) * 0.33], { cast: false }); }
  add(g, cached('shPool', () => new THREE.CircleGeometry(0.42, 24)), M6.caramel(), [0, 0.012, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  return g;
}
/** poça de caramelo no chão (gruda as formigas) */
export function buildGoo() {
  const g = new THREE.Group();
  const m = M6.caramel().clone(); m.transparent = true; m.color.set(0x9a4210); m.emissive.set(0x3a1000); m.roughness = 0.05;
  add(g, cached('gooD', () => { const sh = new THREE.Shape(); for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2, r = 0.38 + Math.sin(i * 2.7) * 0.06; if (i) sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); else sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(sh, 6); }), m, [0, 0.015, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  for (let i = 0; i < 3; i++) add(g, SPH(0.04, 8, 6), m, [rr(-0.2, 0.2), 0.02, rr(-0.2, 0.2)], { s: [1, 0.5, 1], cast: false });
  return { root: g, mat: m };
}
/** aviso no chão de onde a bolha vai cair */
export function buildWarn() {
  const tex = canvasTex(128, 128, (g) => {
    g.fillStyle = 'rgba(60,10,20,0.35)'; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill();
    g.strokeStyle = '#4a0a14'; g.lineWidth = 16; g.beginPath(); g.arc(64, 64, 50, 0, 7); g.stroke();
    g.strokeStyle = '#ff2a4a'; g.lineWidth = 9; g.beginPath(); g.arc(64, 64, 50, 0, 7); g.stroke();
    g.strokeStyle = '#ffffff'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(44, 44); g.lineTo(84, 84); g.moveTo(84, 44); g.lineTo(44, 84); g.stroke();
  });
  const m = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.2, 1.1, 1.1), transparent: true, depthWrite: false });
  const mesh = new THREE.Mesh(cached('warnP', () => new THREE.PlaneGeometry(0.9, 0.9)), m);
  mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0.03;
  return { mesh, mat: m };
}
/** a Chuva de Groselha (o poder do Mundo 6) */
export function buildChuvaPower() {
  const g = new THREE.Group();
  const cloud = group(g);
  for (const [x, y, z, r] of [[0, 0, 0, 1.4], [-1.4, -0.2, 0.2, 1.1], [1.5, -0.1, 0, 1.2], [-0.6, 0.6, -0.2, 1.0], [0.8, 0.5, 0.1, 1.0], [-2.4, -0.4, 0, 0.8], [2.6, -0.3, 0, 0.8]] as const) add(cloud, SPH(r, 18, 12), M6.rainCloud(), [x, y, z], { cast: false });
  const f = face(cloud, { y: -0.1, z: 1.3, gap: 0.5, r: 0.28, smile: 0.16, brows: false });
  const drops = new THREE.InstancedMesh(cached('rainD', () => new THREE.CapsuleGeometry(0.03, 0.12, 3, 6)), M6.rainDrop(), 160);
  drops.frustumCulled = false; drops.castShadow = false;
  return { root: g, cloud, face: f, drops };
}

// ───────────────────────── bichos ─────────────────────────
function antBody(M: THREE.MeshPhysicalMaterial, D: THREE.MeshPhysicalMaterial, y = 0.24) {
  const root = new THREE.Group(), body = group(root, [0, y, 0]);
  add(body, SPH(0.15, 18, 14), M, [-0.3, 0.04, 0], { s: [1.3, 1, 1.05] });
  add(body, SPH(0.05, 10, 8), M, [-0.14, 0.01, 0]);
  add(body, SPH(0.085, 14, 12), M, [-0.03, 0.02, 0], { s: [1.4, 1, 1] });
  const head = group(body, [0.17, 0.08, 0]);
  add(head, SPH(0.155, 20, 16), M, [0, 0, 0], { s: [1, 0.95, 1.05] });
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.75, Math.PI / 2, 0);
  return { root, body, head, fh, D };
}
function brasinha(): AntModel {
  const M = M6.ember().clone(), D = M6.emberDark().clone();
  const b = antBody(M, D);
  const f = face(b.fh, { y: 0.05, z: 0.115, gap: 0.062, r: 0.056, smile: 0.028, brows: true, browMat: glossy(0xff8a1a, 0.3, 0.5, { emissive: new THREE.Color(0xff6a00), emissiveIntensity: 0.8 }) });
  const an = antennae(b.head, D, FIRE_MAT(), 1);
  const legs = legsOn(b.body, D, 3, { L: 1, r: 1 });
  const flame = sprite(TEX.glow, new THREE.Color(2.0, 0.9, 0.2), 0.55, 0.8); flame.position.set(0.15, 0.3, 0); b.body.add(flame);
  const glow = sprite(TEX.glow, new THREE.Color(1.4, 0.5, 0.1), 1.2, 0.35); glow.position.set(-0.1, 0.05, 0); b.body.add(glow);
  return { root: b.root, body: b.body, head: b.head, face: f, legs, antennae: an, cap: null, p: { fh: b.fh, flame, glow }, mats: [M, D] };
}
function tatu(): AntModel {
  const root = new THREE.Group(), body = group(root, [0, 0.2, 0]);
  const M = M6.pill().clone(), D = M6.pillDark().clone();
  // corpo de placas (desenrolado)
  const shell = group(body);
  for (let i = 0; i < 6; i++) add(shell, cached(`tatuPl${i}`, () => new THREE.SphereGeometry(0.2 - Math.abs(i - 2.5) * 0.02, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2)), i % 2 ? D : M, [-0.32 + i * 0.1, 0, 0], { s: [0.55, 1, 1] });
  const head = group(body, [0.24, 0.02, 0]);
  add(head, SPH(0.11, 16, 12), M, [0, 0, 0], { s: [0.9, 0.85, 1] });
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.3, Math.PI / 2, 0);
  const f = face(fh, { y: 0.03, z: 0.085, gap: 0.05, r: 0.042, smile: 0.022, brows: false });
  const an = antennae(head, D, M, 0.8);
  const legs = legsOn(body, D, 3, { L: 0.65, r: 0.9, y: -0.02 });
  // a bolinha (enrolado)
  const ball = group(root, [0, 0.2, 0]);
  add(ball, SPH(0.2, 20, 16), M, [0, 0, 0]);
  for (let i = 0; i < 5; i++) add(ball, cached('tatuBand', () => new THREE.TorusGeometry(0.2, 0.012, 6, 24)), D, [0, 0, 0], { r: [0, 0, (i / 5) * Math.PI], cast: false });
  ball.visible = false;
  return { root, body, head, face: f, legs, antennae: an, cap: null, p: { fh, shell, ball }, mats: [M, D] };
}
function cupim(): AntModel {
  const M = M6.termite().clone(), H = M6.termiteHead().clone();
  const b = antBody(M, H, 0.22);
  // cabeção marrom com mandíbulas e um guardanapo no pescoço (ele vem comer!)
  b.head.children[0].removeFromParent();
  add(b.head, SPH(0.16, 20, 16), H, [0, 0, 0], { s: [1.05, 0.95, 1.05] });
  const mands: THREE.Mesh[] = [];
  for (const sd of [-1, 1]) mands.push(add(b.head, cached('cpMand', () => { const g = new THREE.ConeGeometry(0.03, 0.14, 8); g.rotateZ(-Math.PI / 2); return g; }), H, [0.16, -0.06, sd * 0.05], { r: [0, sd * -0.4, 0] }));
  add(b.body, cached('cpBib', () => { const sh = new THREE.Shape(); sh.moveTo(-0.09, 0); sh.lineTo(0.09, 0); sh.lineTo(0, -0.14); sh.closePath(); return new THREE.ShapeGeometry(sh); }), new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, map: canvasTex(32, 32, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#e8406a'; for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) if ((i + k) % 2) g.fillRect(i * 8, k * 8, 8, 8); }) }), [0.12, 0.0, 0], { r: [0, Math.PI / 2, 0], cast: false });
  const f = face(b.fh, { y: 0.05, z: 0.12, gap: 0.062, r: 0.054, smile: 0.03, brows: false });
  const an = antennae(b.head, H, H, 0.8);
  const legs = legsOn(b.body, H, 3, { L: 0.9, r: 0.9 });
  const crumbs = group(b.head, [0.2, -0.05, 0]); crumbs.visible = false;
  for (let i = 0; i < 5; i++) add(crumbs, cached('cpCrumb', () => new THREE.BoxGeometry(0.025, 0.025, 0.025)), M6.brittle(), [rr(0, 0.06), rr(-0.04, 0.04), rr(-0.05, 0.05)], { cast: false });
  return { root: b.root, body: b.body, head: b.head, face: f, legs, antennae: an, cap: null, p: { fh: b.fh, mandL: mands[0], mandR: mands[1], crumbs }, mats: [M, H] };
}
/** General Escorpião: de quepe e medalhas, com pinças e a cauda de caramelo */
function escorpiao(): AntModel {
  const root = new THREE.Group(), body = group(root, [0, 0.42, 0]);
  const M = M6.scorp().clone(), D = M6.scorpDark().clone();
  body.scale.setScalar(2.0);
  // corpo em placas
  for (let i = 0; i < 4; i++) add(body, SPH(0.13 - i * 0.008, 18, 12), i % 2 ? D : M, [0.02 - i * 0.1, 0, 0], { s: [0.75, 0.6, 1] });
  const head = group(body, [0.14, 0.03, 0]);
  add(head, SPH(0.11, 18, 14), M, [0, 0, 0], { s: [1, 0.85, 1.05] });
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.35, Math.PI / 2, 0);
  const f = face(fh, { y: 0.03, z: 0.09, gap: 0.05, r: 0.042, smile: 0.024, brows: true, browMat: D });
  add(fh, cached('scStache', () => new THREE.TorusGeometry(0.035, 0.01, 6, 14, Math.PI)), MAT.chocDark, [0, -0.04, 0.1], { cast: false });
  // quepe militar
  const cap = group(head, [-0.01, 0.09, 0]);
  add(cap, cached('scCap', () => new THREE.CylinderGeometry(0.1, 0.085, 0.07, 20)), M6.army(), [0, 0.03, 0]);
  add(cap, cached('scVisor', () => new THREE.CylinderGeometry(0.07, 0.07, 0.01, 16, 1, false, -Math.PI / 2, Math.PI)), MAT.chocDark, [0.05, 0, 0], { r: [0, 0, 0] });
  add(cap, starGeoSmall(), M6.medal(), [0.08, 0.04, 0], { r: [0, Math.PI / 2, 0], cast: false });
  // medalhas no peito
  for (let i = 0; i < 3; i++) add(body, cached('scMedal', () => new THREE.CylinderGeometry(0.018, 0.018, 0.006, 12)), M6.medal(), [0.08, -0.02 - i * 0.035, 0.07 + (i - 1) * 0.03], { r: [Math.PI / 2, 0, 0], cast: false });
  // pinças
  const arms: THREE.Group[] = [];
  for (const sd of [-1, 1]) {
    const a = group(body, [0.12, -0.02, sd * 0.1]);
    add(a, cached('scArm', () => new THREE.CapsuleGeometry(0.02, 0.12, 4, 8)), M, [0.06, 0, sd * 0.04], { r: [Math.PI / 2, 0, sd * 0.6] });
    const claw = group(a, [0.14, 0, sd * 0.09]);
    add(claw, SPH(0.05, 12, 10), M, [0, 0, 0], { s: [1.3, 0.8, 1] });
    const jaw = add(claw, cached('scJaw', () => new THREE.ConeGeometry(0.02, 0.08, 8)), D, [0.06, 0, sd * 0.02], { r: [0, 0, -Math.PI / 2] });
    jaw.userData.sd = sd;
    a.userData.claw = claw; a.userData.jaw = jaw;
    arms.push(a);
  }
  // cauda em arco, com o ferrão de caramelo brilhando
  const tail = group(body, [-0.36, 0.02, 0]);
  let parent: THREE.Object3D = tail;
  const segs: THREE.Group[] = [];
  for (let i = 0; i < 5; i++) {
    const sgm = group(parent, [i ? -0.07 : 0, i ? 0.02 : 0, 0]);
    sgm.rotation.z = -0.5;
    add(sgm, SPH(0.045 - i * 0.003, 12, 10), i % 2 ? D : M, [0, 0, 0]);
    segs.push(sgm); parent = sgm;
  }
  const sting = group(parent, [-0.06, 0, 0]);
  add(sting, SPH(0.04, 12, 10), M6.caramel(), [0, 0, 0], { s: [1.2, 1, 1] });
  add(sting, cached('scSting', () => new THREE.ConeGeometry(0.018, 0.07, 8)), M6.caramel(), [-0.02, -0.04, 0], { r: [0, 0, 2.6] });
  const stingGlow = sprite(TEX.glow, new THREE.Color(1.8, 0.9, 0.3), 0.3, 0.7); sting.add(stingGlow);
  const legs = legsOn(body, D, 4, { L: 0.9, r: 0.9, y: -0.03 });
  const stars = group(head, [0, 0.3, 0]); stars.visible = false;
  for (let i = 0; i < 4; i++) { const s = sprite(TEX.dizzy, 0xffffff, 0.08, 1, false); s.position.set(Math.cos(i * 1.57) * 0.14, 0, Math.sin(i * 1.57) * 0.14); stars.add(s); }
  const p: Record<string, THREE.Object3D> = { fh, cap, tail, sting, stingGlow, stars };
  segs.forEach((g, i) => (p['seg' + i] = g));
  return { root, body, head, face: f, legs, antennae: [], arms, cap: null, p, mats: [M, D] };
}
function starGeoSmall() {
  return cached('scStar', () => { const sh = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 + (i / 10) * Math.PI * 2, r = i % 2 ? 0.012 : 0.026; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) sh.lineTo(x, y); else sh.moveTo(x, y); } return new THREE.ShapeGeometry(sh); });
}

const ANT6: Partial<Record<AntKind, () => AntModel>> = { brasinha, tatu, cupim, escorpiao };
export function buildAnt6(kind: AntKind): AntModel | null { return ANT6[kind]?.() ?? null; }
