/**
 * Modelos dos personagens. Cada função monta um grupo com as partes nomeadas para a animação.
 */
import * as THREE from 'three';
import type { AntKind, SweetId } from '../data/defs';
import { add, cached, face, fluted, glossy, group, MAT, R, segment, SPH, sprinkleSphere, sprite, sprMat, std, taperTube, TEX, V3, lerp, SPRINKLE_COLORS, type Face } from './kit';
import { buildAnt2, buildPopShot, buildSweet2 } from './models2';
import { buildAnt3, buildSweet3 } from './models3';
import { buildAnt4, buildStarShot, buildSweet4 } from './models4';
import { buildAnt5, buildIceShot, buildSweet5 } from './models5';
import { buildAnt6, buildFireShot, buildSweet6 } from './models6';
import { buildAnt7, buildDiscShot, buildSweet7 } from './models7';
import { buildAnt8, buildNutShot, buildSweet8 } from './models8';
import { buildAnt21, buildCandyShot, buildGumShot, buildPudimShot, buildSweet21 } from './models21';
import { buildAnt51, buildSweet51, buildTwistShot } from './models51';
import { buildAnt81, buildSweet81, buildTruffleShot } from './models81';
import { buildSweetHard } from './modelsHard';

export interface SweetModel { root: THREE.Group; body: THREE.Group; p: Record<string, THREE.Object3D>; face: Face; face2?: Face; hat?: THREE.Object3D }

function forminha(parent: THREE.Object3D, mat: THREE.Material, r = 0.2) {
  const g = group(parent);
  add(g, fluted(r, r * 0.78, 0.1, 22, 0.01), mat, [0, 0.05, 0]);
  add(g, cached(`circ${r}`, () => new THREE.CircleGeometry(r * 0.78, 28)), mat, [0, 0.003, 0], { r: [-Math.PI / 2, 0, 0] });
  return g;
}

function cupcake(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  add(body, fluted(0.27, 0.2, 0.3, 20, 0.014), MAT.wrapPink, [0, 0.15, 0]);
  add(body, cached('cc0', () => new THREE.CircleGeometry(0.2, 32)), MAT.wrapPink, [0, 0.002, 0], { r: [-Math.PI / 2, 0, 0] });
  const top = group(body, [0, 0.29, 0]);
  add(top, SPH(0.29), MAT.sponge, [0, -0.02, 0], { s: [1, 0.35, 1] });
  const swirl = group(top);
  const turns = 2.6, segs = 150;
  const geo = cached('swirl', () => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= segs; i++) { const t = i / segs, a = t * turns * Math.PI * 2; const rr = 0.215 * Math.pow(1 - t, 0.85); pts.push(new V3(Math.cos(a) * rr, 0.03 + t * 0.33, Math.sin(a) * rr)); }
    return taperTube(pts, segs, 16, (t) => lerp(0.1, 0.035, t) * (1 + 0.08 * Math.sin(t * 40)));
  });
  add(swirl, geo, MAT.pinkIcing);
  add(swirl, cached('swc', () => new THREE.ConeGeometry(0.17, 0.3, 24)), MAT.pinkIcing, [0, 0.16, 0]);
  add(swirl, SPH(0.035, 12, 10), MAT.pinkIcing, [0, 0.37, 0]);
  const dummy = new THREE.Object3D();
  const sg = cached('sg', () => new THREE.CapsuleGeometry(0.009, 0.03, 2, 5));
  for (const c of SPRINKLE_COLORS) {
    const im = new THREE.InstancedMesh(sg, sprMat(c), 12); im.castShadow = false;
    for (let i = 0; i < 12; i++) { const t = R(0.02, 0.85), a = t * turns * Math.PI * 2 + R(-0.6, 0.6), rr = 0.215 * Math.pow(1 - t, 0.85) + lerp(0.1, 0.035, t) * 0.9, y = 0.03 + t * 0.33 + R(0.02, 0.07); dummy.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr); dummy.rotation.set(R(0, 3), R(0, 3), R(0, 3)); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); }
    swirl.add(im);
  }
  const cherry = group(swirl, [0.02, 0.44, 0]);
  add(cherry, SPH(0.075), MAT.cherry, [0, 0, 0], { s: [1, 0.92, 1] });
  add(cherry, SPH(0.018, 8, 6), MAT.shine, [-0.03, 0.04, 0.05], { cast: false });
  add(cherry, cached('stem', () => taperTube([new V3(0, 0.05, 0), new V3(0.03, 0.13, 0), new V3(0.08, 0.18, 0.01)], 12, 6, () => 0.008)), MAT.stem);
  const f = face(body, { y: 0.15, z: 0.235, gap: 0.085, r: 0.062, smile: 0.035, brows: true, browMat: std(0xd8507a, 0.5) });
  return { root, body, p: { top, swirl, cherry }, face: f };
}

function algodao(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  add(body, cached('cone', () => new THREE.ConeGeometry(0.11, 0.5, 24, 1, true)), MAT.paperCone, [0, 0.25, 0], { r: [Math.PI, 0, 0] });
  const cloud = group(body, [0, 0.66, 0]);
  const puffs: THREE.Object3D[] = [];
  ([[0, 0, 0, 0.26], [0.19, 0.04, 0.03, 0.17], [-0.18, 0.05, 0.02, 0.18], [0.05, 0.19, -0.03, 0.18], [-0.09, -0.1, 0.1, 0.15], [0.1, -0.08, 0.12, 0.14], [-0.05, 0.12, 0.15, 0.13], [0.0, 0.02, -0.18, 0.18]] as const).forEach(([x, y, z, r]) => puffs.push(add(cloud, SPH(r, 24, 18), MAT.cotton, [x, y, z])));
  const f = face(cloud, { y: 0.0, z: 0.235, gap: 0.075, r: 0.058, smile: 0.032 });
  return { root, body, p: { cloud, ...Object.fromEntries(puffs.map((p, i) => ['puff' + i, p])) }, face: f };
}

function paoDeMel(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const prof = [[0, 0], [0.33, 0], [0.345, 0.03], [0.345, 0.36], [0.32, 0.44], [0.22, 0.49], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y));
  add(body, cached('pdm', () => new THREE.LatheGeometry(prof, 48)), MAT.choc);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 8; i++) { const x = -0.24 + i * 0.06; pts.push(new V3(x, 0.497 - Math.abs(x) * 0.12, (i % 2 ? 1 : -1) * Math.sqrt(Math.max(0, 0.06 - x * x)) * 0.85)); }
  add(body, cached('pdmz', () => taperTube(pts, 80, 8, () => 0.018)), MAT.icing);
  for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3, h = 0.06 + ((i * 37) % 10) / 100; add(body, cached(`drip${h}`, () => new THREE.CapsuleGeometry(0.022, h, 4, 8)), MAT.icing, [Math.sin(a) * 0.335, 0.43 - h / 2, Math.cos(a) * 0.335], { cast: false }); }
  const f = face(body, { y: 0.25, z: 0.325, gap: 0.1, r: 0.07, smile: 0.045, brows: true });
  const sweat = sprite(TEX.sweat, 0xffffff, 0.12, 1, false); sweat.position.set(0.24, 0.42, 0.26); sweat.visible = false; body.add(sweat);
  return { root, body, p: { sweat }, face: f };
}

function brigadeiro(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const cup = forminha(body, MAT.cupGold, 0.22);
  const ball = group(body, [0, 0.25, 0]);
  add(ball, SPH(0.22, 32, 24), MAT.choc);
  sprinkleSphere(ball, 0.22, 240, [0x2a120a, 0x3a1a0e], [0.012, 0.03], -0.55);
  const f = face(ball, { y: 0.03, z: 0.195, gap: 0.075, r: 0.058, smile: 0.03, lidColor: 0x3a1a0e, brows: true });
  const zzz = group(body, [0.2, 0.55, 0.1]);
  return { root, body, p: { ball, cup, zzz }, face: f };
}

function beijinho(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  forminha(body, MAT.cupPink, 0.21);
  const ball = group(body, [0, 0.24, 0]);
  add(ball, SPH(0.205, 32, 24), MAT.cocoWhite);
  const dummy = new THREE.Object3D();
  const im = new THREE.InstancedMesh(cached('flake', () => new THREE.BoxGeometry(0.03, 0.006, 0.014)), MAT.coco, 150); im.castShadow = false;
  for (let i = 0; i < 150; i++) { let u; do { u = R(-1, 1); } while (u < -0.5); const th = R(0, 6.28), s = Math.sqrt(1 - u * u); const n = new V3(s * Math.cos(th), u, s * Math.sin(th)); dummy.position.copy(n).multiplyScalar(0.208); dummy.lookAt(n.clone().multiplyScalar(2)); dummy.rotateZ(R(0, 3)); dummy.rotateX(R(-0.6, 0.6)); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); }
  ball.add(im);
  // o cravo-da-índia no topo, como no beijinho de verdade
  const clove = group(ball, [0, 0.2, 0]);
  add(clove, cached('clv', () => new THREE.CylinderGeometry(0.012, 0.007, 0.08, 6)), MAT.clove, [0, 0.03, 0]);
  for (let i = 0; i < 4; i++) add(clove, SPH(0.018, 8, 6), MAT.clove, [Math.cos(i * 1.57) * 0.022, 0.075, Math.sin(i * 1.57) * 0.022]);
  add(clove, SPH(0.018, 8, 6), MAT.clove, [0, 0.09, 0]);
  const f = face(ball, { y: 0.02, z: 0.18, gap: 0.072, r: 0.055, smile: 0.03 });
  return { root, body, p: { ball, clove }, face: f };
}

function casadinho(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  add(body, fluted(0.36, 0.3, 0.12, 26, 0.012), MAT.cupWhite, [0, 0.06, 0]);
  add(body, cached('cc3', () => new THREE.CircleGeometry(0.3, 30)), MAT.cupWhite, [0, 0.003, 0], { r: [-Math.PI / 2, 0, 0] });
  const pair = group(body, [0, 0.24, 0]);
  const a = group(pair, [-0.15, 0, 0]); add(a, SPH(0.2, 32, 24), MAT.choc); sprinkleSphere(a, 0.2, 180, [0x2a120a, 0x3a1a0e], [0.011, 0.028], -0.5);
  const b = group(pair, [0.15, 0, 0]); add(b, SPH(0.19, 32, 24), MAT.cocoWhite);
  const fa = face(a, { y: 0.03, z: 0.17, gap: 0.065, r: 0.05, smile: 0.028 });
  const fb = face(b, { y: 0.03, z: 0.165, gap: 0.062, r: 0.048, smile: 0.028 });
  a.rotation.y = 0.35; b.rotation.y = -0.35;
  add(pair, cached('ring', () => new THREE.TorusGeometry(0.06, 0.012, 10, 24)), MAT.brass, [0, 0.2, 0.02], { r: [0.3, 0, 0] });
  add(b, SPH(0.22, 24, 12, 0, Math.PI * 2, 0, 1.2), MAT.veil, [0, 0.04, -0.03], { s: [1, 1.1, 1], cast: false });
  const hat = group(a, [0, 0.2, 0]); // cartolinha do noivo
  add(hat, cached('cartola', () => new THREE.CylinderGeometry(0.07, 0.075, 0.1, 20)), MAT.suit, [0, 0.06, 0]);
  add(hat, cached('aba', () => new THREE.CylinderGeometry(0.12, 0.12, 0.015, 24)), MAT.suit, [0, 0.01, 0]);
  return { root, body, p: { pair, a, b }, face: fa, face2: fb };
}

// enfeites da loja
function hatFor(id: SweetId, m: SweetModel) {
  const g = new THREE.Group();
  if (id === 'cupcake') { const p = m.p.swirl; g.position.set(0.12, 0.2, 0.08); for (const s of [-1, 1]) add(g, SPH(0.05, 12, 10), glossy(0xff5c8a, 0.35, 0.6), [s * 0.055, 0, 0], { s: [1.2, 0.8, 0.5], r: [0, 0, s * 0.3] }); add(g, SPH(0.025, 10, 8), glossy(0xff5c8a, 0.35, 0.6)); p.add(g); }
  if (id === 'algodao') { g.position.set(0, 0.22, 0); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; add(g, SPH(0.035, 10, 8), glossy([0xffffff, 0xffd84d, 0x9fd8ff][i % 3], 0.4, 0.5), [Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17]); } m.p.cloud.add(g); }
  if (id === 'paoDeMel') { g.position.set(0, 0.5, 0); add(g, cached('chefb', () => new THREE.CylinderGeometry(0.16, 0.16, 0.1, 24)), MAT.white, [0, 0.05, 0]); for (let i = 0; i < 5; i++) add(g, SPH(0.1, 14, 10), MAT.white, [Math.cos(i * 1.25) * 0.09, 0.16, Math.sin(i * 1.25) * 0.09]); m.body.add(g); }
  if (id === 'brigadeiro') { g.position.set(0, -0.2, 0.17); for (const s of [-1, 1]) add(g, cached('bow', () => new THREE.ConeGeometry(0.04, 0.07, 12)), MAT.brass, [s * 0.035, 0, 0], { r: [0, 0, s * Math.PI / 2] }); add(g, SPH(0.018, 8, 6), MAT.brass); m.p.ball.add(g); }
  return g;
}

export function buildSweet(id: SweetId, hat = false): SweetModel {
  const mh = buildSweetHard(id, (b) => buildSweet(b));
  if (mh) { if (id === 'boloDeRolo' || id === 'estrelaCadente') mh.body.scale.setScalar(1.3); return mh; }
  const m81 = buildSweet81(id);
  if (m81) { m81.body.scale.setScalar(id === 'pave' ? 1.2 : 1.32); return m81; }
  const m51 = buildSweet51(id);
  if (m51) { m51.body.scale.setScalar(id === 'rapadura' ? 1.22 : 1.32); return m51; }
  const m21 = buildSweet21(id);
  if (m21) { m21.body.scale.setScalar(id === 'mariaMole' ? 1.2 : 1.32); return m21; }
  const m8 = buildSweet8(id);
  if (m8) { m8.body.scale.setScalar(id === 'paoDeLo' || id === 'boloNoivos' ? 1.25 : 1.38); return m8; }
  const m7 = buildSweet7(id);
  if (m7) { m7.body.scale.setScalar(id === 'wafer' || id === 'waferChoc' ? 1.25 : 1.38); return m7; }
  const m6 = buildSweet6(id);
  if (m6) { m6.body.scale.setScalar(id === 'peDeMoleque' || id === 'peMel' ? 1.25 : 1.38); return m6; }
  const m5 = buildSweet5(id);
  if (m5) { m5.body.scale.setScalar(id === 'napolitano' ? 1.3 : 1.38); return m5; }
  const m4 = buildSweet4(id);
  if (m4) { m4.body.scale.setScalar(id === 'vela' ? 1.3 : 1.38); return m4; }
  const m3 = buildSweet3(id);
  if (m3) { m3.body.scale.setScalar(id === 'bemCasado' ? 1.25 : 1.38); return m3; }
  const m2 = buildSweet2(id);
  if (m2) { m2.body.scale.setScalar(id === 'pacoca' ? 1.3 : 1.38); return m2; }
  const m = ({ cupcake, algodao, paoDeMel, brigadeiro, beijinho, casadinho } as Record<SweetId, () => SweetModel>)[id]();
  m.body.scale.setScalar(id === 'paoDeMel' ? 1.25 : 1.38);
  if (hat && id !== 'casadinho' && id !== 'beijinho') m.hat = hatFor(id, m);
  m.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = o.castShadow && true; });
  return m;
}

// ───────────────────────── formigas ─────────────────────────
export interface Leg { hip: THREE.Group; s: number; i: number; ph: number }
export interface AntModel { root: THREE.Group; body: THREE.Group; head: THREE.Group; face: Face; legs: Leg[]; antennae: THREE.Group[]; arms?: THREE.Group[]; cap: THREE.Group | null; p: Record<string, THREE.Object3D>; mats: THREE.MeshPhysicalMaterial[] }

export function buildAnt(kind: AntKind): AntModel {
  if (kind === 'sargento') return buildSargento();
  const m2 = buildAnt2(kind) ?? buildAnt3(kind) ?? buildAnt4(kind) ?? buildAnt5(kind) ?? buildAnt6(kind) ?? buildAnt7(kind) ?? buildAnt8(kind) ?? buildAnt21(kind) ?? buildAnt51(kind) ?? buildAnt81(kind);
  if (m2) return m2;
  const root = new THREE.Group(), body = group(root, [0, 0.24, 0]);
  const base = kind === 'mineira' ? MAT.antMine : MAT.ant;
  const M = base.clone(), D = MAT.antDark.clone();
  body.scale.setScalar(1.05);
  add(body, SPH(0.16), M, [-0.32, 0.04, 0], { s: [1.3, 1.05, 1.08] });
  add(body, SPH(0.05, 12, 10), M, [-0.14, 0.01, 0]);
  add(body, SPH(0.085), M, [-0.03, 0.02, 0], { s: [1.45, 1, 1] });
  const head = group(body, [0.17, 0.08, 0]);
  add(head, SPH(0.155), M, [0, 0, 0], { s: [1, 0.95, 1.05] });
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.75, Math.PI / 2, 0);
  const f = face(fh, { y: 0.05, z: 0.115, gap: 0.062, r: 0.056, smile: 0.028, brows: kind === 'tampinha', browMat: D });
  const antennae: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const g = group(head, [0.0, 0.11, s * 0.06]);
    add(g, cached(`ant${s}`, () => taperTube([new V3(0, 0, 0), new V3(0.03, 0.1, s * 0.03), new V3(0.12, 0.17, s * 0.07)], 14, 6, (t) => lerp(0.012, 0.008, t))), D);
    add(g, SPH(0.028, 10, 8), M, [0.12, 0.17, s * 0.07]);
    antennae.push(g);
  }
  for (const s of [-1, 1]) add(head, cached('mand', () => new THREE.ConeGeometry(0.025, 0.08, 8)), D, [0.15, -0.06, s * 0.04], { r: [0, 0, -Math.PI / 2 - 0.4] });
  const legs: Leg[] = [];
  [0.04, -0.03, -0.1].forEach((x, i) => {
    for (const s of [-1, 1]) {
      const hip = group(body, [x, -0.01, s * 0.06]);
      const knee = new V3((i - 1) * -0.05, 0.08, s * 0.15), foot = new V3((i - 1) * -0.12, -0.21, s * 0.25);
      segment(hip, new V3(0, 0, 0), knee, 0.016, D);
      segment(hip, knee, foot, 0.013, D);
      legs.push({ hip, s, i, ph: (i % 2 === 0) === (s > 0) ? 0 : Math.PI });
    }
  });
  let cap: THREE.Group | null = null;
  const p: Record<string, THREE.Object3D> = {};
  if (kind === 'tampinha') {
    cap = group(head, [-0.01, 0.12, 0]); cap.rotation.z = 0.25;
    add(cap, cached('tamp', () => new THREE.CylinderGeometry(0.135, 0.15, 0.06, 24)), MAT.capRed);
    for (let i = 0; i < 21; i++) { const a = (i / 21) * Math.PI * 2; add(cap, cached('crimp', () => new THREE.BoxGeometry(0.025, 0.05, 0.02)), MAT.capRed, [Math.cos(a) * 0.152, -0.012, Math.sin(a) * 0.152], { r: [0, -a, 0], cast: false }); }
    add(cap, cached('tampw', () => new THREE.CylinderGeometry(0.1, 0.1, 0.005, 24)), MAT.capWhite, [0, 0.032, 0], { cast: false });
  }
  if (kind === 'mineira') {
    cap = group(head, [-0.02, 0.1, 0]);
    add(cap, SPH(0.15, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), MAT.helmet, [0, 0, 0], { s: [1.05, 0.8, 1.05] });
    add(cap, cached('lamp', () => new THREE.CylinderGeometry(0.04, 0.04, 0.04, 16)), glossy(0xffffff, 0.1, 1), [0.13, 0.04, 0], { r: [0, 0, Math.PI / 2] });
    const l = sprite(TEX.glow, new THREE.Color(3, 2.6, 1.6), 0.35); l.position.set(0.17, 0.04, 0); cap.add(l);
    const mound = group(root); // monte de terra para quando estiver cavando
    for (let i = 0; i < 9; i++) add(mound, SPH(R(0.07, 0.13), 10, 8), MAT.dirt, [R(-0.25, 0.15), 0.02, R(-0.12, 0.12)], { s: [1, 0.6, 1] });
    mound.visible = false; p.mound = mound;
  }
  return { root, body, head, face: f, legs, antennae, cap, p, mats: [M, D] };
}

function buildSargento(): AntModel {
  const root = new THREE.Group(), body = group(root, [0, 0.62, 0]);
  const M = MAT.antSoldier.clone(), D = MAT.antDark.clone();
  body.scale.setScalar(2.3);
  add(body, SPH(0.16), M, [-0.32, 0.02, 0], { s: [1.3, 1.05, 1.1] });
  add(body, SPH(0.05, 12, 10), M, [-0.14, 0.01, 0]);
  add(body, SPH(0.095), M, [-0.02, 0.05, 0], { s: [1.2, 1.3, 1.1] });
  // faixa e medalha
  add(body, cached('sash', () => new THREE.TorusGeometry(0.1, 0.014, 6, 20)), MAT.red, [-0.02, 0.05, 0], { r: [Math.PI / 2, 0.5, 0], s: [1.1, 1.2, 1] });
  add(body, cached('medal', () => new THREE.CylinderGeometry(0.025, 0.025, 0.01, 14)), MAT.brass, [0.04, 0.07, 0.085], { r: [Math.PI / 2, 0, 0] });
  const head = group(body, [0.17, 0.12, 0]);
  add(head, SPH(0.16), M, [0, 0, 0]);
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.5, Math.PI / 2, 0);
  const f = face(fh, { y: 0.05, z: 0.12, gap: 0.062, r: 0.05, smile: 0.03, brows: true, browMat: D, cheeks: false });
  // bigodão
  for (const s of [-1, 1]) add(head, cached('mus', () => new THREE.CapsuleGeometry(0.02, 0.07, 4, 8)), MAT.hairD, [0.15, -0.03, s * 0.045], { r: [s * 1.1, 0, 0.4] });
  // quepe militar
  const cap = group(head, [-0.01, 0.12, 0]);
  add(cap, cached('quepe', () => new THREE.CylinderGeometry(0.15, 0.13, 0.09, 24)), MAT.army, [0, 0.03, 0]);
  add(cap, cached('vis', () => new THREE.CylinderGeometry(0.1, 0.1, 0.012, 20, 1, false, -Math.PI / 2, Math.PI)), MAT.chocDark, [0.07, -0.01, 0], { r: [0, 0, -0.15] });
  add(cap, cached('insig', () => new THREE.CylinderGeometry(0.03, 0.03, 0.01, 12)), MAT.brass, [0.14, 0.04, 0], { r: [0, 0, Math.PI / 2] });
  const antennae: THREE.Group[] = [];
  for (const s of [-1, 1]) { const g = group(head, [0.0, 0.1, s * 0.08]); add(g, cached(`sant${s}`, () => taperTube([new V3(0, 0, 0), new V3(0.02, 0.1, s * 0.05), new V3(0.1, 0.16, s * 0.1)], 12, 6, () => 0.01)), D); add(g, SPH(0.025, 10, 8), M, [0.1, 0.16, s * 0.1]); antennae.push(g); }
  const legs: Leg[] = [];
  [0.04, -0.03, -0.1].forEach((x, i) => { for (const s of [-1, 1]) { const hip = group(body, [x, -0.02, s * 0.06]); const knee = new V3((i - 1) * -0.05, 0.06, s * 0.15), foot = new V3((i - 1) * -0.1, -0.25, s * 0.22); segment(hip, new V3(0, 0, 0), knee, 0.02, D); segment(hip, knee, foot, 0.016, D); legs.push({ hip, s, i, ph: (i % 2 === 0) === (s > 0) ? 0 : Math.PI }); } });
  // braço com a colher (escudo) e braço do apito
  const arm = group(body, [0.05, 0.08, -0.1]);
  segment(arm, new V3(0, 0, 0), new V3(0.12, -0.02, -0.08), 0.02, D);
  const spoon = group(arm, [0.15, -0.02, -0.11]);
  add(spoon, cached('spoonH', () => new THREE.CylinderGeometry(0.012, 0.018, 0.4, 10)), MAT.spoon, [0, 0.12, 0]);
  add(spoon, SPH(0.16, 24, 18), MAT.spoon, [0, -0.13, 0], { s: [0.75, 1, 0.3] });
  spoon.rotation.set(0.1, 0.2, -0.3);
  const arm2 = group(body, [0.05, 0.08, 0.1]);
  segment(arm2, new V3(0, 0, 0), new V3(0.1, 0.04, 0.06), 0.02, D);
  const whistle = group(head, [0.17, -0.06, 0.02]); add(whistle, cached('wh', () => new THREE.CylinderGeometry(0.02, 0.025, 0.06, 12)), MAT.brass, [0, 0, 0], { r: [0, 0, Math.PI / 2] }); whistle.visible = false;
  const stars = group(head, [0, 0.3, 0]); stars.visible = false;
  for (let i = 0; i < 4; i++) { const s = sprite(TEX.dizzy, 0xffffff, 0.1, 1, false); s.position.set(Math.cos(i * 1.57) * 0.18, 0, Math.sin(i * 1.57) * 0.18); stars.add(s); }
  return { root, body, head, face: f, legs, antennae, arms: [arm, arm2], cap, p: { spoon, whistle, stars, arm, arm2 }, mats: [M, D] };
}

// ───────────────────────── noivinhos (Cravo e Canela) ─────────────────────────
export interface Figure { root: THREE.Group; body: THREE.Group; head: THREE.Group; face: Face; arms: THREE.Group[]; feet: THREE.Object3D[] }
export function buildCravo(): Figure {
  const root = new THREE.Group(), body = group(root);
  add(body, cached('cvb', () => new THREE.CapsuleGeometry(0.1, 0.18, 6, 14)), MAT.suit, [0, 0.21, 0]);
  add(body, cached('shirt', () => new THREE.ConeGeometry(0.045, 0.1, 3)), MAT.white, [0, 0.33, 0.075], { r: [0.3, 0, Math.PI] });
  add(body, SPH(0.028, 10, 8), MAT.red, [0, 0.36, 0.095]);
  for (const s of [-1, 1]) add(body, cached('bowt', () => new THREE.ConeGeometry(0.025, 0.05, 10)), MAT.red, [s * 0.03, 0.36, 0.095], { r: [0, 0, s * Math.PI / 2] });
  const flower = group(body, [-0.07, 0.3, 0.085]); add(flower, SPH(0.02, 8, 6), MAT.rose);
  const head = group(body, [0, 0.5, 0]);
  add(head, SPH(0.11), MAT.skin);
  add(head, SPH(0.115, 20, 12, 0, Math.PI * 2, 0, 1.3), MAT.hairD, [0, 0.015, -0.01]);
  add(head, SPH(0.04, 10, 8), MAT.hairD, [0.05, 0.1, 0.06], { s: [1.4, 0.7, 1] });
  const f = face(head, { y: 0.0, z: 0.095, gap: 0.04, r: 0.03, smile: 0.018 });
  const arms: THREE.Group[] = [];
  for (const s of [-1, 1]) { const a = group(body, [s * 0.11, 0.33, 0]); segment(a, new V3(0, 0, 0), new V3(s * 0.03, -0.15, 0.02), 0.03, MAT.suit); add(a, SPH(0.03, 10, 8), MAT.skin, [s * 0.035, -0.18, 0.02]); arms.push(a); }
  const feet: THREE.Object3D[] = [];
  for (const s of [-1, 1]) feet.push(add(body, SPH(0.045, 12, 8), MAT.chocDark, [s * 0.05, 0.02, 0.02], { s: [1, 0.6, 1.4] }));
  return { root, body, head, face: f, arms, feet };
}
export function buildCanela(): Figure {
  const root = new THREE.Group(), body = group(root);
  add(body, cached('dress', () => new THREE.ConeGeometry(0.17, 0.36, 28)), MAT.dress, [0, 0.18, 0]);
  add(body, SPH(0.075), MAT.dress, [0, 0.36, 0], { s: [1, 1.2, 0.9] });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; add(body, SPH(0.018, 8, 6), MAT.pearl, [Math.cos(a) * 0.165, 0.02, Math.sin(a) * 0.165], { cast: false }); }
  const head = group(body, [0, 0.5, 0]);
  add(head, SPH(0.105), MAT.skin);
  add(head, SPH(0.11, 20, 12, 0, Math.PI * 2, 0, 1.4), MAT.hairB, [0, 0.015, -0.015]);
  add(head, SPH(0.06), MAT.hairB, [0, 0.06, -0.09]);
  const f = face(head, { y: 0, z: 0.09, gap: 0.038, r: 0.029, smile: 0.017 });
  add(head, SPH(0.16, 20, 12, 0, Math.PI * 2, 0, 1.1), MAT.veil, [0, 0.02, -0.03], { s: [1, 1.5, 1], cast: false });
  const tiara = group(head, [0, 0.1, 0.02]); for (let i = 0; i < 5; i++) add(tiara, SPH(0.012, 8, 6), MAT.pearl, [(i - 2) * 0.025, Math.sin((i / 4) * Math.PI) * 0.015, 0.03]);
  const arms: THREE.Group[] = [];
  for (const s of [-1, 1]) { const a = group(body, [s * 0.08, 0.38, 0]); segment(a, new V3(0, 0, 0), new V3(s * 0.04, -0.14, 0.03), 0.025, MAT.skin); arms.push(a); }
  const bq = group(arms[0], [-0.04, -0.17, 0.06]); for (let k = 0; k < 5; k++) add(bq, SPH(0.03, 10, 8), MAT.rose, [Math.cos(k * 1.3) * 0.03, Math.sin(k * 1.3) * 0.02, 0]);
  const feet: THREE.Object3D[] = [];
  return { root, body, head, face: f, arms, feet };
}

// ───────────────────────── bolo (com 6 fatias = vidas) ─────────────────────────
export interface CakeModel { root: THREE.Group; slices: { g: THREE.Group; dir: THREE.Vector3 }[]; top: THREE.Group; cravo: Figure; canela: Figure; cherry: THREE.Group }
export function buildCake(opts: { withCanela?: boolean } = {}): CakeModel {
  const root = new THREE.Group();
  const plate = glossy(0xfff4ee, 0.2, 1, { metalness: 0.3 });
  add(root, cached('cp0', () => new THREE.CylinderGeometry(1.45, 1.2, 0.18, 48)), plate, [0, -0.27, 0]);
  add(root, cached('cp1', () => new THREE.CylinderGeometry(0.25, 0.4, 0.2, 24)), plate, [0, -0.12, 0]);
  add(root, cached('cp2', () => new THREE.CylinderGeometry(1.4, 1.4, 0.06, 48)), plate, [0, -0.02, 0]);
  const H = 0.62, Rb = 1.15;
  const slices: CakeModel['slices'] = [];
  for (let i = 0; i < 6; i++) {
    const a0 = (i / 6) * Math.PI * 2 + 0.02, a1 = ((i + 1) / 6) * Math.PI * 2 - 0.02;
    const g = group(root);
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.absarc(0, 0, Rb, a0, a1, false); sh.lineTo(0, 0);
    add(g, cached(`slice${i}`, () => new THREE.ExtrudeGeometry(sh, { depth: H, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 24 })), MAT.fondant, [0, 0.02, 0], { r: [-Math.PI / 2, 0, 0] });
    const fsh = new THREE.Shape(); fsh.moveTo(0, 0); fsh.absarc(0, 0, Rb - 0.015, a0 + 0.005, a1 - 0.005, false); fsh.lineTo(0, 0);
    for (const y of [0.2, 0.42]) add(g, cached(`fill${i}`, () => new THREE.ExtrudeGeometry(fsh, { depth: 0.05, bevelEnabled: false, curveSegments: 24 })), MAT.filling, [0, y, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
    for (let k = 0; k < 4; k++) { const a = lerp(a0, a1, (k + 0.5) / 4); add(g, SPH(0.05, 10, 8), MAT.pearl, [Math.cos(a) * Rb, H + 0.03, -Math.sin(a) * Rb], { cast: false }); }
    add(g, cached(`rib${i}`, () => new THREE.TorusGeometry(Rb + 0.005, 0.045, 8, 12, a1 - a0)), MAT.ribbon, [0, 0.14, 0], { r: [-Math.PI / 2, 0, a0], cast: false });
    const mid = (a0 + a1) / 2;
    slices.push({ g, dir: new V3(Math.cos(mid), 0, -Math.sin(mid)) });
  }
  const t2 = group(root, [0, 0.66, 0]);
  add(t2, cached('t2', () => new THREE.CylinderGeometry(0.85, 0.85, 0.52, 48)), MAT.fondant, [0, 0.26, 0]);
  add(t2, cached('t2r', () => new THREE.TorusGeometry(0.855, 0.04, 8, 48)), MAT.ribbon, [0, 0.1, 0], { r: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283; add(t2, SPH(0.045, 10, 8), MAT.pearl, [Math.cos(a) * 0.85, 0.53, Math.sin(a) * 0.85], { cast: false }); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; const h = 0.1 + ((i * 7) % 5) * 0.03; add(t2, cached(`dr${h}`, () => new THREE.CapsuleGeometry(0.035, h, 4, 8)), MAT.pinkIcing, [Math.cos(a) * 0.85, 0.5 - h / 2, Math.sin(a) * 0.85], { cast: false }); }
  const t3 = group(root, [0, 1.2, 0]);
  add(t3, cached('t3', () => new THREE.CylinderGeometry(0.55, 0.55, 0.44, 40)), MAT.fondant, [0, 0.22, 0]);
  add(t3, cached('t3r', () => new THREE.TorusGeometry(0.555, 0.035, 8, 40)), MAT.ribbon, [0, 0.08, 0], { r: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 + 0.4; const rose = group(t3, [Math.cos(a) * 0.45, 0.46, Math.sin(a) * 0.45]); for (let k = 0; k < 5; k++) add(rose, SPH(0.08 - k * 0.01, 12, 8), MAT.rose, [Math.cos(k * 2.4) * 0.03, k * 0.015, Math.sin(k * 2.4) * 0.03], { s: [1, 0.7, 1], cast: false }); }
  // a Cereja de Ouro (o coração do bolo)
  const cherry = group(t3, [0, 0.52, -0.32]);
  add(cherry, SPH(0.1), MAT.gold); const cg = sprite(TEX.glow, new THREE.Color(1.6, 1.2, 0.5), 0.6, 0.6); cherry.add(cg);
  add(cherry, cached('gstem', () => taperTube([new V3(0, 0.06, 0), new V3(0.04, 0.16, 0), new V3(0.1, 0.2, 0.01)], 10, 6, () => 0.01)), MAT.stem);
  const top = group(root, [0, 1.66, 0.05]); top.rotation.y = 0.35;
  const cravo = buildCravo(); cravo.root.position.x = -0.14; top.add(cravo.root);
  const canela = buildCanela(); canela.root.position.x = 0.14; top.add(canela.root);
  canela.root.visible = opts.withCanela !== false;
  cravo.arms[1].rotation.z = 0.5; canela.arms[1].rotation.z = -0.5;
  return { root, slices, top, cravo, canela, cherry };
}

export function buildCube(golden = false) {
  const g = new THREE.Group();
  add(g, cached('cube', () => new RoundedBox(0.22, 0.03)), golden ? MAT.gold : MAT.sugar);
  const sp = sprite(TEX.star, new THREE.Color(3, 2.6, 2.9), 0.34); sp.position.set(0.06, 0.08, 0.1); g.add(sp);
  const gl = sprite(TEX.glow, golden ? new THREE.Color(1.6, 1.1, 0.3) : new THREE.Color(1.2, 0.8, 1.0), 0.9, 0.5); g.add(gl);
  return { g, sp };
}
/** caixa arredondada simples (sem depender dos addons) */
class RoundedBox extends THREE.BufferGeometry {
  constructor(size: number, r: number) {
    super();
    const b = new THREE.BoxGeometry(size, size, size, 6, 6, 6);
    const p = b.attributes.position; const h = size / 2 - r; const v = new V3();
    for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i), p.getZ(i)); const c = new V3(Math.max(-h, Math.min(h, v.x)), Math.max(-h, Math.min(h, v.y)), Math.max(-h, Math.min(h, v.z))); const d = v.clone().sub(c); if (d.lengthSq() > 0) d.setLength(r); v.copy(c).add(d); p.setXYZ(i, v.x, v.y, v.z); }
    this.copy(b); this.computeVertexNormals();
  }
}
export { RoundedBox };

/** o churros voador: estrela canelada dourada, açúcar e canela */
const churroGeo = () => cached('churroG', () => {
  const sh = new THREE.Shape();
  for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 0.032 : 0.05; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) sh.lineTo(x, y); else sh.moveTo(x, y); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.42, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.02, bevelSegments: 2 });
  g.translate(0, 0, -0.21); g.rotateY(Math.PI / 2);
  return g;
});
export const CHURRO_MAT = glossy(0xc8843a, 0.45, 0.4);
export function buildShot(kind: 'sprinkle' | 'coco' | 'pop' | 'churro' | 'star' | 'ice' | 'fire' | 'disc' | 'nut' | 'gum' | 'candy' | 'pudim' | 'twist' | 'truffle', i = 0) {
  if (kind === 'truffle') return buildTruffleShot();
  if (kind === 'twist') return buildTwistShot();
  if (kind === 'gum') return buildGumShot();
  if (kind === 'candy') return buildCandyShot(i);
  if (kind === 'pudim') return buildPudimShot();
  if (kind === 'pop') return buildPopShot();
  if (kind === 'nut') return buildNutShot();
  if (kind === 'disc') return buildDiscShot();
  if (kind === 'fire') return buildFireShot();
  if (kind === 'ice') return buildIceShot();
  if (kind === 'star') return buildStarShot();
  const g = new THREE.Group();
  if (kind === 'churro') {
    add(g, churroGeo(), CHURRO_MAT);
    for (let i = 0; i < 14; i++) add(g, cached('cinS', () => new THREE.BoxGeometry(0.012, 0.012, 0.012)), i % 3 ? MAT.sugar : MAT.chocMilk, [R(-0.2, 0.2), R(-0.05, 0.05), R(-0.05, 0.05)], { cast: false });
    return g;
  }
  if (kind === 'sprinkle') for (let i = 0; i < 6; i++) add(g, cached('shotS', () => new THREE.CapsuleGeometry(0.02, 0.06, 2, 6)), sprMat(SPRINKLE_COLORS[i % 5]), [R(-0.06, 0.06), R(-0.05, 0.05), R(-0.05, 0.05)], { r: [R(0, 3), R(0, 3), 0] });
  else for (let i = 0; i < 7; i++) add(g, cached('shotC', () => new THREE.BoxGeometry(0.05, 0.01, 0.025)), MAT.coco, [R(-0.07, 0.07), R(-0.05, 0.05), R(-0.05, 0.05)], { r: [R(0, 3), R(0, 3), 0] });
  return g;
}
export function zSprite() { return sprite(TEX.zzz, 0xffffff, 0.2, 1, false); }
