/**
 * Os Doces de Ouro (prêmios do Modo Difícil): Cupcake de Ouro, Algodão Arco-Íris, Bolo de Rolo e
 * Estrela Cadente. A estrela que cai do céu em cima do bicho mais forte.
 */
import * as THREE from 'three';
import type { SweetId } from '../data/defs';
import { add, cached, face, glossy, group, MAT, SPH, std, TEX } from './kit';
import type { SweetModel } from './models';

const once = <T>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };

export const MH = {
  gold: once(() => glossy(0xffc83a, 0.18, 1, { metalness: 0.75, emissive: new THREE.Color(0x5a3a00), emissiveIntensity: 0.25 })),
  goldIcing: once(() => glossy(0xffc828, 0.22, 1, { metalness: 0.55, emissive: new THREE.Color(0x8a5a00), emissiveIntensity: 0.35 })),
  goldFoil: once(() => glossy(0xf0b020, 0.2, 1, { metalness: 0.8 })),
  ruby: once(() => glossy(0xff2a4a, 0.08, 1, { emissive: new THREE.Color(0x6a0010), emissiveIntensity: 0.5 })),
  rainbow: (c: number) => glossy(c, 0.45, 0.5, { emissive: new THREE.Color(c).multiplyScalar(0.12) }),
  rollSponge: once(() => std(0xf0c070, 0.85, { bumpMap: TEX.noise, bumpScale: 1.5 })),
  guava: once(() => glossy(0xc8243a, 0.25, 0.9)),
  sugar: once(() => std(0xfff8ec, 0.9)),
  starGlow: once(() => glossy(0xffe060, 0.15, 1, { emissive: new THREE.Color(0xffb020), emissiveIntensity: 0.9 })),
  trail: once(() => new THREE.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })),
};

/** coroinha de ouro com rubi */
function crown(parent: THREE.Object3D, p: [number, number, number], s = 1) {
  const g = group(parent, p);
  g.scale.setScalar(s);
  add(g, cached('hcBand', () => new THREE.CylinderGeometry(0.075, 0.08, 0.04, 16, 1, true)), MH.gold(), [0, 0, 0], { cast: false });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; add(g, cached('hcTip', () => new THREE.ConeGeometry(0.022, 0.05, 6)), MH.gold(), [Math.cos(a) * 0.075, 0.04, Math.sin(a) * 0.075], { cast: false }); add(g, SPH(0.01, 6, 5), MH.gold(), [Math.cos(a) * 0.075, 0.068, Math.sin(a) * 0.075], { cast: false }); }
  add(g, SPH(0.018, 8, 6), MH.ruby(), [0, 0.005, 0.078], { cast: false });
  return g;
}

/** troca os materiais de um modelo já pronto (para os doces que são versões de ouro de outros) */
function recolor(m: SweetModel, map: Map<THREE.Material, THREE.Material>, fallback?: (mat: THREE.Material) => THREE.Material | undefined) {
  m.root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material)) return;
    const n = map.get(mesh.material) ?? fallback?.(mesh.material);
    if (n) mesh.material = n;
  });
}

/** Cupcake de Ouro: o cupcake de sempre, de papel dourado, cobertura de ouro e coroa */
function cupcakeOuro(base: (id: SweetId) => SweetModel): SweetModel {
  const m = base('cupcake');
  recolor(m, new Map<THREE.Material, THREE.Material>([[MAT.wrapPink, MH.goldFoil()], [MAT.pinkIcing, MH.goldIcing()]]));
  crown(m.p.swirl, [0, 0.4, 0], 1.1);
  return m;
}

/** Algodão Arco-Íris: a nuvem de todas as cores, num cone dourado */
function algodaoArcoIris(base: (id: SweetId) => SweetModel): SweetModel {
  const m = base('algodao');
  const COL = [0xff7a9a, 0xffb05a, 0xfff07a, 0x8ef0a0, 0x8ac8ff, 0xc8a0ff, 0xffffff, 0xffa0e0];
  let k = 0;
  const cotton = MAT.cotton;
  recolor(m, new Map<THREE.Material, THREE.Material>([[MAT.paperCone, MH.goldFoil()]]), (mat) => (mat === cotton ? MH.rainbow(COL[k++ % COL.length]) : undefined));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; add(m.p.cloud, cached('aiStar', () => new THREE.OctahedronGeometry(0.025)), MH.starGlow(), [Math.cos(a) * 0.3, Math.sin(i * 2.1) * 0.12, Math.sin(a) * 0.3], { cast: false }); }
  return m;
}

/** Bolo de Rolo: rocambole deitado, com a espiral de goiabada, polvilhado de açúcar */
function boloDeRolo(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  add(body, cached('brPlate', () => new THREE.CylinderGeometry(0.36, 0.32, 0.03, 28)), glossy(0xffffff, 0.25, 0.5), [0, 0.015, 0]);
  const roll = group(body, [0, 0.22, 0]);
  // o rolo: um cilindro deitado (o eixo vai de lado a lado, a espiral aparece de frente)
  add(roll, cached('brRoll', () => new THREE.CylinderGeometry(0.19, 0.19, 0.5, 28)), MH.rollSponge(), [0, 0, 0], { r: [0, 0, Math.PI / 2] });
  // a espiral de goiabada nas duas pontas
  const spiral = cached('brSpiral', () => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 120; i++) { const t = i / 120, a = t * Math.PI * 2 * 4, r = 0.02 + t * 0.16; pts.push(new THREE.Vector3(0, Math.sin(a) * r, Math.cos(a) * r)); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.012, 5, false);
  });
  for (const sd of [-1, 1]) add(roll, spiral, MH.guava(), [sd * 0.251, 0, 0], { cast: false });
  // faixas finas de goiabada ao redor (as camadas de fora)
  for (const x of [-0.17, -0.06, 0.06, 0.17]) add(roll, cached('brBand', () => new THREE.TorusGeometry(0.191, 0.006, 5, 28)), MH.guava(), [x, 0, 0], { r: [0, Math.PI / 2, 0], cast: false });
  for (let i = 0; i < 30; i++) { const x = -0.22 + (i * 0.37) % 0.44, a = -0.9 + ((i * 0.61) % 1.8); add(roll, SPH(0.011, 5, 4), MH.sugar(), [x, Math.cos(a) * 0.192, Math.sin(a) * 0.192], { cast: false }); }
  crown(roll, [0.12, 0.2, 0], 0.8);
  const f = face(roll, { y: 0.0, z: 0.185, gap: 0.09, r: 0.055, smile: 0.03, brows: true, browMat: MAT.chocDark });
  return { root, body, p: { roll }, face: f };
}

/** Estrela Cadente: um docinho de estrela de cinco pontas, flutuando, com rabo de brilho */
function estrelaCadente(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  add(body, cached('ecBase', () => new THREE.CylinderGeometry(0.16, 0.2, 0.06, 20)), MH.gold(), [0, 0.03, 0]);
  const star = group(body, [0, 0.36, 0]);
  const geo = cached('ecStar', () => {
    const s = new THREE.Shape();
    for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.11 : 0.26; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i === 0) s.moveTo(x, y); else s.lineTo(x, y); }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.035, bevelSegments: 3 });
    g.translate(0, 0, -0.04);
    return g;
  });
  add(star, geo, MH.starGlow(), [0, 0, 0]);
  // rabo de brilho atrás
  const tail = group(star, [0, 0, -0.12]);
  for (let i = 0; i < 3; i++) add(tail, cached('ecTail', () => new THREE.ConeGeometry(0.09, 0.5, 12, 1, true)), MH.trail(), [(i - 1) * 0.08, 0.06 - i * 0.04, -0.2], { r: [-Math.PI / 2 + 0.2, 0, 0], s: [1 - i * 0.2, 1 - i * 0.15, 1], cast: false, recv: false });
  tail.position.set(-0.15, 0.12, 0); tail.rotation.y = -Math.PI / 2;
  const f = face(star, { y: 0.0, z: 0.085, gap: 0.08, r: 0.045, smile: 0.026, brows: false });
  return { root, body, p: { star, tail }, face: f };
}

export function buildSweetHard(id: SweetId, base: (id: SweetId) => SweetModel): SweetModel | null {
  if (id === 'cupcakeOuro') return cupcakeOuro(base);
  if (id === 'algodaoArcoIris') return algodaoArcoIris(base);
  if (id === 'boloDeRolo') return boloDeRolo();
  if (id === 'estrelaCadente') return estrelaCadente();
  return null;
}

/** a estrela que cai do céu: a bolinha brilhante com rastro */
export function buildFallingStar() {
  const g = new THREE.Group();
  const geo = cached('fsOct', () => new THREE.OctahedronGeometry(0.2));
  add(g, geo, MH.starGlow(), [0, 0, 0], { s: [0.8, 0.8, 0.8], cast: false });
  add(g, cached('fsTrail', () => new THREE.ConeGeometry(0.12, 1.4, 12, 1, true)), MH.trail(), [0, 0.75, 0], { cast: false, recv: false });
  return g;
}

/** o Bolo de Ouro: prêmio de quem vence todas as fases do Modo Difícil (prato dourado e coroa) */
export function goldenCake(cake: { root: THREE.Group; top: THREE.Group }) {
  if (cake.root.userData.gold) return;
  cake.root.userData.gold = true;
  for (const ch of cake.root.children.slice(0, 3)) { const m = ch as THREE.Mesh; if (m.isMesh) m.material = MH.gold(); }
  crown(cake.top, [0, 0.12, 0], 2.6);
}
