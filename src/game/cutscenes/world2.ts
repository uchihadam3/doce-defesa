/**
 * Cutscene do Mundo 2 · Pomar Cristalizado (sem palavras).
 *
 *  1. Amanhecer no quintal da vovó; a câmera desce das árvores de frutas cristalizadas até a mesa.
 *  2. O Cravo e os doces seguem a trilha de torrões de açúcar deixada pelas formigas.
 *  3. Num galhinho de cerejas cristalizadas, preso, o véu da Canela. Ela está deixando pistas!
 *  4. Longe dali, a Canela, presa no cortejo das formigas, faz amizade com a princesinha formiga.
 *     A sombra roxa da Rainha passa; a princesinha se esconde no colo da Canela.
 *  5. Crec, crec: a Dona Lagarta, enfeitiçada, surge comendo uma laranja inteira e olha para os doces.
 *     O Cravo ergue o véu como uma bandeira. Capítulo 2.
 */
import * as THREE from 'three';
import { audio } from '../../audio';
import type { AntKind, SweetId } from '../../data/defs';
import type { AntE, SweetE } from '../../sim/battle';
import type { Stage } from '../../view/stage';
import { Fx } from '../../view/fx';
import { add, cached, faceTick, glossy, group, MAT, R, SPH, sprite, sprMat, std, TEX, V3 } from '../../view/kit';
import { buildAnt, buildCanela, buildCravo, RoundedBox, type Figure } from '../../view/models';
import { AntActor, SweetActor, type Ctx } from '../../view/actors';
import { bump, Director, E, env, prog, pw, snapshotStage, type Cue, type Shot, type V3L } from '../cutscene';

const Y0 = -0.36; // tampo da mesa do jardim
type SfxId = Parameters<typeof audio.sfx>[0];
type MusicId = Parameters<typeof audio.music>[0];
const snd = (silent: boolean, id: string, o?: { vol?: number; pan?: number; pitch?: number }) => { if (!silent) try { audio.sfx(id as SfxId, o); } catch { /* sem áudio */ } };
const mus = (silent: boolean, id: string | null, fade = 1.5) => { if (!silent) try { audio.music(id as MusicId, { fade }); } catch { /* sem áudio */ } };

// entidades "de mentira" para reaproveitar as animações dos atores da batalha
function fakeSweet(type: SweetId, x: number, z: number): SweetE {
  return { id: Math.floor(Math.random() * 1e9), type, row: Math.round(z), col: Math.round(x), x, y: 0, z, state: 'idle', cd: 9, t: 0, grabbers: [], liftT: 0, dizzy: 0, hits: 0, hitIds: new Set(), fromX: x, fromY: 0, retT: 0, vx: 0, blast: 0, scared: 0, born: 0, trail0: x, boia: false };
}
function fakeAnt(kind: AntKind, x: number, z: number): AntE {
  return {
    id: Math.floor(Math.random() * 1e9), kind, row: Math.round(z), x, z, y: 0, hp: 10, maxHp: 10, cap: 0, state: kind === 'lagarta' ? 'boss' : 'walk', t: 0, slow: 0, stun: 0, grab: null, slice: null, slot: 0,
    deadT: 0, vy: 0, vx: 0, spin: 0, wait: 0, lastHit: 0, skip: 0, turned: new Set(), jumped: false, hopT: 0, hopFrom: 0, pushCd: 0, crumbed: new Set(), dodgeCd: 0,
    lagPhase: 'crawl', lagT: 0, flyCd: 9, pollenCd: 9, capPhase: 'sail', capT: 0, cannonCd: 9, summonCd: 9, sticky: 0, ballHits: 0,
    bossPhase: 'walk', bossT: 0, slamCd: 9, whistleCd: 9, angry: false, flickT: 0, shield: false,
  };
}
/** coordenadas do mundo → coordenadas da batalha (os atores usam colX/rowZ) */
const bx = (wx: number) => wx + 4, bz = (wz: number) => wz + 2;

export async function playWorld2(stage: Stage, root: HTMLElement): Promise<void> {
  const restore = snapshotStage(stage);
  stage.setWorld(2);
  const scene = stage.scene;
  const G = new THREE.Group(); G.name = 'world2';
  scene.add(G);
  const A = group(G, [0, Y0, 0]); // tudo em cima da mesa
  const fx = new Fx(G);

  // ───────────── cenário próprio da cena ─────────────
  // trilha de torrões de açúcar deixada pelas formigas
  const trailPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 60; i++) { const x = -9 + i * 0.3; trailPts.push(new V3(x, 0.02, 1.4 + Math.sin(x * 0.7) * 0.35)); }
  const dummy = new THREE.Object3D();
  const crumbs = new THREE.InstancedMesh(cached('w2crumb', () => new RoundedBox(0.07, 0.015)), MAT.sugar, trailPts.length * 2);
  trailPts.forEach((p, i) => { for (let k = 0; k < 2; k++) { dummy.position.set(p.x + R(-0.1, 0.1), 0.03, p.z + R(-0.12, 0.12)); dummy.rotation.set(R(0, 3), R(0, 3), R(0, 3)); dummy.scale.setScalar(R(0.6, 1.2)); dummy.updateMatrix(); crumbs.setMatrixAt(i * 2 + k, dummy.matrix); } });
  A.add(crumbs);
  // galhinho de cerejas cristalizadas com o véu preso
  const sprig = group(A, [-1.0, 0, -0.4]);
  add(sprig, cached('w2stem', () => new THREE.CylinderGeometry(0.03, 0.05, 1.3, 8)), std(0x6a4a2a, 0.8), [0, 0.65, 0], { r: [0, 0, 0.08] });
  add(sprig, cached('w2twig', () => new THREE.CylinderGeometry(0.015, 0.025, 0.55, 6)), std(0x6a4a2a, 0.8), [0.2, 1.05, 0], { r: [0, 0, -0.9] });
  add(sprig, cached('w2twig2', () => new THREE.CylinderGeometry(0.015, 0.025, 0.45, 6)), std(0x6a4a2a, 0.8), [-0.16, 0.85, 0.02], { r: [0, 0, 0.95] });
  const candied = glossy(0xe8213f, 0.08, 1, { emissive: 0x5a0010, emissiveIntensity: 0.25 });
  for (const [x, y, z] of [[0.42, 1.08, 0.02], [0.36, 0.96, -0.08], [-0.36, 0.86, 0.05], [0.05, 1.32, 0]] as const) { add(sprig, SPH(0.09, 16, 12), candied, [x, y, z]); add(sprig, SPH(0.02, 8, 6), MAT.shine, [x - 0.03, y + 0.04, z + 0.07], { cast: false }); }
  for (const [x, y, z, r] of [[0.15, 1.2, 0.05, 0.6], [-0.2, 1.0, -0.05, -0.5], [0.3, 0.8, 0.06, 0.9]] as const) add(sprig, SPH(0.1, 10, 8), MAT.leaf, [x, y, z], { s: [1.3, 0.25, 0.6], r: [0, 0, r] });
  const sparkleSprig = sprite(TEX.glow, new THREE.Color(1.4, 1.2, 1.0), 1.3, 0.25); sparkleSprig.position.set(0.1, 1.0, 0.1); sprig.add(sparkleSprig);
  // o véu (solto, para o Cravo pegar)
  const veilMat = MAT.veil.clone(); veilMat.opacity = 0.62;
  const veil = group(A);
  add(veil, SPH(0.2, 20, 12, 0, Math.PI * 2, 0, 1.15), veilMat, [0, 0, 0], { s: [1, 1.45, 0.45], cast: false });
  for (let i = 0; i < 6; i++) add(veil, SPH(0.016, 8, 6), MAT.pearl, [Math.cos(i * 1.05) * 0.16, 0.05, Math.sin(i * 1.05) * 0.07], { cast: false });
  const veilGlow = sprite(TEX.glow, new THREE.Color(1.3, 1.25, 1.4), 0.9, 0.35); veil.add(veilGlow);
  // fatia de laranja gigante (a Dona Lagarta sai de trás dela comendo)
  const orange = group(A, [2.6, 0, -1.7]);
  orange.rotation.set(0, -0.4, 0);
  const peel = glossy(0xff8a1a, 0.3, 0.8), pulp = glossy(0xffb43a, 0.18, 1, { emissive: 0x6a3000, emissiveIntensity: 0.2 });
  add(orange, cached('w2or', () => new THREE.CylinderGeometry(0.85, 0.85, 0.16, 36, 1, false, 0, Math.PI)), peel, [0, 0, 0], { r: [Math.PI / 2, 0, 0] });
  const pulpM = add(orange, cached('w2orp', () => new THREE.CylinderGeometry(0.78, 0.78, 0.18, 36, 1, false, 0, Math.PI)), pulp, [0, 0, 0.005], { r: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI + Math.PI / 12; add(orange, cached('w2seg', () => new THREE.BoxGeometry(0.02, 0.7, 0.2)), MAT.white, [Math.cos(a) * 0.38, Math.sin(a) * 0.38, 0], { r: [0, 0, a - Math.PI / 2], cast: false }); }
  orange.position.y = 0.0;
  const bites: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) { const b = add(orange, SPH(0.22, 12, 8), std(0x7a5a3a, 0.9), [-0.55 + i * 0.25, 0.55 - Math.abs(i - 1) * 0.08, 0], { s: [1, 1, 0.6], cast: false }); b.visible = false; bites.push(b); }
  // liteira de torrão de açúcar onde a Canela é levada
  const litter = group(A, [7.4, 0, 3.2]);
  add(litter, new RoundedBox(0.45, 0.06), MAT.sugar, [0, 0.225, 0]);
  const cushion = add(litter, cached('w2cush', () => new THREE.CylinderGeometry(0.24, 0.24, 0.06, 20)), glossy(0xff9ab8, 0.5, 0.3), [0, 0.47, 0]);
  void cushion;
  // sombra roxa da Rainha
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x2a0a3a, transparent: true, opacity: 0, depthWrite: false });
  const qShadow = add(A, cached('w2sh', () => new THREE.CircleGeometry(1, 32)), shadowMat, [0, 0.025, 0], { r: [-Math.PI / 2, 0, 0], s: [2.6, 1.2, 1], cast: false, recv: false });
  const qGlow = sprite(TEX.glow, new THREE.Color(1.4, 0.4, 2.2), 2.6, 0); A.add(qGlow);

  // ───────────── personagens ─────────────
  const cravo: Figure = buildCravo(); A.add(cravo.root); cravo.root.scale.setScalar(1.35);
  const canela: Figure = buildCanela(); litter.add(canela.root); canela.root.position.set(0, 0.5, 0); canela.root.scale.setScalar(1.25);
  const veilOnCanela = canela.head.children.find((o) => (o as THREE.Mesh).material === MAT.veil); if (veilOnCanela) veilOnCanela.visible = false; // ela perdeu o véu
  // sobrancelhas do Cravo (decisão)
  const brows: THREE.Mesh[] = [];
  for (const s of [-1, 1]) brows.push(add(cravo.face.g, cached('w2brow', () => new THREE.CapsuleGeometry(0.0055, 0.024, 3, 6)), MAT.hairD, [s * 0.04, 0.044, 0.01], { cast: false }));
  // doces (atores de verdade, com as animações da batalha)
  const SW: { id: SweetId; off: number; dz: number }[] = [
    { id: 'cupcake', off: 0.9, dz: -0.35 }, { id: 'algodao', off: 1.5, dz: 0.4 }, { id: 'beijinho', off: 2.1, dz: -0.2 },
    { id: 'brigadeiro', off: 2.7, dz: 0.35 }, { id: 'paoDeMel', off: 3.4, dz: -0.1 },
  ];
  const sweets = SW.map((d) => { const s = fakeSweet(d.id, 0, 0); const a = new SweetActor(s, false, A); a.pop = 1; return { d, s, a }; });
  // formigas do cortejo e a princesinha
  const carriers = [[-0.38, -0.34], [0.38, -0.34], [-0.52, -0.06], [0.52, -0.06]].map(([dx, dz]) => { const e = fakeAnt('operaria', bx(7.4 + dx), bz(3.2 + dz)); e.state = 'grab'; const act = new AntActor(e, A); return { e, act, dx, dz }; });
  const prinE = fakeAnt('operaria', bx(9.2), bz(3.9)); prinE.state = 'walk';
  const princess = new AntActor(prinE, A);
  princess.m.root.scale.setScalar(0.85);
  const crown = group(princess.m.head, [-0.02, 0.15, 0]);
  add(crown, cached('w2crown', () => new THREE.CylinderGeometry(0.07, 0.08, 0.05, 10, 1, true)), MAT.brass, [0, 0, 0]);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; add(crown, cached('w2cp', () => new THREE.ConeGeometry(0.02, 0.06, 6)), MAT.brass, [Math.cos(a) * 0.075, 0.05, Math.sin(a) * 0.075]); add(crown, SPH(0.012, 6, 4), glossy([0xff5c8a, 0x4fc8ff, 0x8fe388][i % 3], 0.1, 1), [Math.cos(a) * 0.075, 0.085, Math.sin(a) * 0.075], { cast: false }); }
  const bow = group(princess.m.body, [-0.42, 0.18, 0]);
  for (const s of [-1, 1]) add(bow, cached('w2bow', () => new THREE.ConeGeometry(0.05, 0.09, 10)), glossy(0xff6f9a, 0.3, 0.6), [0, 0, s * 0.05], { r: [s * Math.PI / 2, 0, 0] });
  // a doçura oferecida (um granulado)
  const treat = add(A, cached('w2treat', () => new THREE.CapsuleGeometry(0.02, 0.06, 2, 6)), sprMat(0xff4f8a), [0, 0, 0], { r: [0, 0, Math.PI / 2] });
  // Dona Lagarta
  const lagE = fakeAnt('lagarta', bx(3.2), bz(-1.8)); lagE.state = 'boss'; lagE.hp = 100; lagE.maxHp = 100;
  const lag = new AntActor(lagE, A);
  lag.m.root.visible = false;

  // ───────────── estado ao longo do tempo ─────────────
  const ctxFacing = { v: 0.9 };
  const ctx: Ctx = { time: 0, facing: 0.9, fx, nearAnt: () => 0, closest: () => Infinity, sfx: () => {}, liquid: () => false, air: () => false };
  const T = new V3(), T2 = new V3();
  let lastT = 0;
  const cravoX = (t: number) => pw(t, [[13, -8.2], [21.5, -2.4], [24.5, -1.75], [50, -1.75], [58.5, -1.2]], E.inOut);

  function pose(t: number, dt: number) {
    ctx.time = t;
    // ── Cravo ──
    const cx = cravoX(t);
    const walking = (t > 13 && t < 21.5) || (t > 57.5 && t < 58.6);
    const hop = bump(t, 25.2, 0.9) * 0.6;
    const cz = 1.45 + Math.sin(cx * 0.7) * 0.32 - prog(t, 21.5, 24.5) * 0.7;
    const bob = walking ? Math.abs(Math.sin(t * 9)) * 0.05 : 0;
    cravo.root.position.set(cx, bob + hop, cz);
    // vira: andando para a direita, olhando para cima (véu), para a câmera, para a Lagarta
    const yaw = t < 21.5 ? 1.25 : t < 30 ? pw(t, [[21.5, 1.25], [23, 0.2], [29, 0.2], [30, 0.35]]) : t < 50 ? pw(t, [[30, 0.35], [33, 0.1], [35, 0.9]]) : pw(t, [[50, 0.9], [51.5, 1.6], [58, 1.2]]);
    cravo.root.rotation.y = yaw;
    cravo.head.rotation.x = t > 21.5 && t < 26 ? -prog(t, 21.5, 23) * 0.45 * (1 - prog(t, 25, 26)) : t > 51 && t < 55 ? -0.15 : 0;
    const sw = walking ? Math.sin(t * 9) * 0.5 : 0;
    cravo.arms[0].rotation.x = sw; cravo.arms[1].rotation.x = -sw;
    // pega o véu e abraça
    const reach = env(t, 25.6, 26.3, 27.2, 28);
    cravo.arms[1].rotation.z = 0.5 - reach * 1.9;
    const hug = env(t, 28, 29, 33.5, 34.5);
    cravo.arms[0].rotation.z = -hug * 1.1; cravo.arms[1].rotation.z += -hug * 0.2 + hug * 0.9;
    // erguer o véu como bandeira
    const raise = prog(t, 58.6, 59.8, E.outBack);
    if (t > 58.6) { cravo.arms[1].rotation.z = 0.5 - raise * 2.6; cravo.arms[1].rotation.x = 0; }
    for (const [i, f] of cravo.feet.entries()) f.position.z = 0.02 + (walking ? Math.sin(t * 9 + i * Math.PI) * 0.05 : 0);
    const decided = t > 33.5 && t < 36 || t > 55.5;
    brows.forEach((b, i) => { b.rotation.z = Math.PI / 2 + (i ? 1 : -1) * (decided ? -0.35 : 0.2); });
    faceTick(cravo.face, dt, { lookY: t > 21.5 && t < 26 ? 0.8 : 0, lookX: t > 50 ? 0.8 : 0, happy: hug, scared: t > 51 && t < 55.5 ? 0.6 : 0, angry: decided ? 0.5 : 0, sleep: t > 29 && t < 32.5 ? 0.85 : 0 });
    // ── o véu ──
    if (t < 26.3) {
      const flut = Math.sin(t * 3.1) * 0.12 + Math.sin(t * 7.3) * 0.04;
      veil.position.set(-0.62, 1.02, -0.38);
      veil.rotation.set(0.2 + flut, 0.3, -0.5 + flut * 0.5);
    } else {
      // na mão do Cravo
      cravo.arms[1].updateMatrixWorld(true);
      cravo.arms[1].localToWorld(T.set(0.03, -0.16, 0.06));
      A.worldToLocal(T);
      const toChest = hug > 0.01 && t < 35 ? T2.copy(cravo.root.position).add(new V3(0.05, 0.42, 0.14)) : null;
      veil.position.copy(toChest ? T.lerp(toChest, hug) : T);
      veil.rotation.set(t > 58.6 ? -0.4 + Math.sin(t * 6) * 0.15 : 0.1, yaw, t > 58.6 ? Math.sin(t * 5) * 0.25 : 0.2);
      veil.scale.setScalar(t > 58.6 ? 1.25 : 1);
    }
    veilGlow.material.opacity = 0.25 + bump(t, 25.8, 2.5) * 0.6;
    // ── doces seguindo ──
    for (const [i, w] of sweets.entries()) {
      const delay = w.d.off * 0.55;
      const sx = cravoX(t - delay) - w.d.off;
      const moving = t - delay > 13 && t - delay < 21.5;
      let sz = 1.45 + Math.sin(sx * 0.7) * 0.32 + w.d.dz;
      let fx2 = sx;
      const form = prog(t, 55.5, 58.5);
      if (form > 0) { fx2 = sx + (-1.75 - 0.42 * (i + 1) - sx) * form; sz = sz + (0.5 - 0.42 * (i % 2) - 0.12 * i - sz) * form; }
      w.s.x = bx(fx2); w.s.z = bz(sz);
      w.s.y = moving && w.d.id !== 'brigadeiro' ? Math.abs(Math.sin(t * 8 + i)) * 0.1 : 0;
      w.s.scared = t > 51 && t < 57 ? 1 : 0;
      ctx.facing = moving ? 1.2 : t > 50 ? 1.1 : t > 26 ? 0.6 : 0.9;
      w.a.update(dt > 0 ? dt : 1e-4, ctx);
      if (w.d.id === 'brigadeiro') { const ball = w.a.m.p.ball; ball.rotation.z = -sx * 2.2; }
      // saltinho de susto quando a Lagarta aparece
      w.a.m.root.position.y += bump(t, 52.4 + i * 0.12, 0.35) * 0.25;
    }
    ctxFacing.v = 0.9;
    // ── Canela, carregadoras e a princesinha ──
    for (const c of carriers) { c.e.x = bx(7.4 + c.dx); c.e.z = bz(3.2 + c.dz); c.act.update(dt > 0 ? dt : 1e-4, ctx); c.act.m.root.rotation.y = c.dx < 0 ? 0.2 : Math.PI - 0.2; }
    const sad = t < 41.5 ? 1 : 0;
    canela.head.rotation.x = sad * 0.25 - bump(t, 41.5, 1.2) * 0.1;
    canela.root.rotation.y = pw(t, [[36, 0.6], [39, 1.1], [41, 1.5], [47.5, 1.5], [48.5, 0.9]]);
    canela.arms[1].rotation.z = -0.5 - env(t, 41.6, 42.3, 43.6, 44.3) * 1.2 + env(t, 48.4, 49, 50.5, 51) * -0.6;
    faceTick(canela.face, dt, { lookX: t > 38 && t < 48 ? 0.8 : 0, lookY: -0.3, happy: t > 43.8 && t < 48.2 ? 1 : 0, sleep: sad ? 0.45 : 0, scared: t > 48.2 && t < 50.5 ? 0.8 : 0 });
    // princesinha: espia, se aproxima, come, rodopia, se esconde
    const px = pw(t, [[36, 8.9], [38, 8.5], [39.2, 8.5], [41, 7.75], [46, 7.75], [47.4, 7.75], [48.6, 7.55]]);
    const pz = pw(t, [[36, 4.5], [38, 4.3], [41, 3.85], [48.6, 3.62]]);
    prinE.x = bx(px); prinE.z = bz(pz);
    prinE.state = (t > 38 && t < 38.6) || (t > 39.2 && t < 41) || (t > 47.6 && t < 48.6) ? 'walk' : 'grab';
    princess.update(dt > 0 ? dt : 1e-4, ctx);
    const spin = prog(t, 45.2, 46.8, E.inOut) * Math.PI * 4;
    princess.m.root.rotation.y = Math.PI + 0.25 + spin;
    princess.m.root.position.y = bump(t, 45.2, 0.5) * 0.18 + bump(t, 46.0, 0.5) * 0.18;
    princess.m.head.rotation.z = t > 38 && t < 39 ? Math.sin(t * 12) * 0.25 : 0; // espiando, tímida
    // o granulado: da mão da Canela para a princesinha
    const give = prog(t, 42.3, 43.4);
    canela.arms[1].updateMatrixWorld(true);
    canela.arms[1].localToWorld(T.set(0.04, -0.15, 0.05)); A.worldToLocal(T);
    princess.m.head.updateMatrixWorld(true);
    princess.m.head.localToWorld(T2.set(0.16, -0.02, 0)); A.worldToLocal(T2);
    treat.visible = t > 41.6 && t < 44.2;
    treat.position.lerpVectors(T, T2, give);
    treat.scale.setScalar(t > 43.5 ? Math.max(0.01, 1 - (t - 43.5) / 0.7) : 1);
    // sombra roxa da Rainha atravessando
    const sh = env(t, 47.8, 48.4, 50.2, 51);
    shadowMat.opacity = sh * 0.38;
    qShadow.position.set(pw(t, [[47.8, 10.5], [51, 4.5]], E.linear), 0.025, 4.3);
    qGlow.material.opacity = sh * 0.35;
    qGlow.position.set(qShadow.position.x, 0.5, 4.6);
    // ── Dona Lagarta ──
    lag.m.root.visible = t > 50;
    if (t > 50) {
      lagE.lagPhase = t < 54.6 ? 'munch' : 'crawl';
      lagE.lagT = t - 50;
      lagE.x = bx(pw(t, [[50, 3.4], [54.6, 2.9], [62, 1.4]], E.inOut));
      lagE.z = bz(pw(t, [[50, -2.0], [54.6, -1.5], [62, -1.0]]));
      lag.update(dt > 0 ? dt : 1e-4, ctx);
      // sai de trás da laranja olhando para os doces
      lag.m.root.position.y = (prog(t, 50, 51.5) - 1) * 0.6;
      lag.m.root.rotation.y = Math.PI - 0.3;
    }
    for (const [i, b] of bites.entries()) b.visible = t > 50.6 + i * 1.1;
    pulpM.scale.set(1, 1, 1 - prog(t, 50.5, 54) * 0.15);
    void lastT;
    lastT = t;
  }

  // ───────────── planos ─────────────
  const follow = (fn: () => THREE.Vector3, k: number) => (_u: number, _t: number, c: { look: THREE.Vector3 }) => { c.look.lerp(fn(), k); };
  const S = (at: number, end: number, pos: V3L[], look: V3L[], o: Partial<Shot> = {}): Shot => ({ at, end, pos, look, ...o });
  const wp = (o: THREE.Object3D, dy = 0) => { o.getWorldPosition(T); T.y += dy; return T.clone(); };
  const y = (v: number) => Y0 + v;
  const shots: Shot[] = [
    // 1. amanhecer: grua das árvores até a mesa
    S(0, 4.5, [[-2, 9, 14]], [[0, 3, -12]], { fov: 40 }),
    S(4.5, 13, [[-2, 9, 14], [-6, 4, 9], [-10.5, y(1.3), 4.8]], [[0, 3, -12], [-4, 0.5, -4], [-7.4, y(0.3), 1.3]], { fov: [40, 32], band: 0.3, blur: 1.6, ease: E.inOut }),
    // 2. a trilha de açúcar: acompanha o Cravo
    S(13, 21.5, [[-9.6, y(0.55), 3.9], [-3.2, y(0.55), 3.9]], [[-8.2, y(0.25), 1.5], [-2.4, y(0.25), 1.4]], { fov: 34, focus: () => wp(cravo.root, 0.3), band: 0.22, blur: 2.2, sway: 0.01 }),
    // 3. ele vê o véu: de baixo para cima
    S(21.5, 25, [[-2.9, y(0.25), 2.5], [-2.7, y(0.22), 2.3]], [[-0.9, y(0.95), -0.4], [-0.85, y(1.0), -0.4]], { fov: 34, focus: () => wp(veil), band: 0.2, blur: 2.6 }),
    // 4. pega o véu
    S(25, 29, [[-0.4, y(0.7), 2.1], [-0.6, y(0.75), 1.9]], [[-1.4, y(0.6), -0.2]], { fov: 30, focus: () => wp(cravo.root, 0.6), band: 0.22, blur: 2.4 }),
    // 5. abraça o véu (close) e decide
    S(29, 36, [[-1.05, y(0.85), 0.85], [-1.15, y(0.82), 0.72]], [[-1.72, y(0.62), 0.05]], { fov: 26, cam: follow(() => wp(cravo.head), 0.6), focus: () => wp(cravo.head), band: 0.1, blur: 3.4, sway: 0.004 }),
    // 6. a Canela no cortejo; chega a princesinha
    S(36, 43, [[9.1, y(1.2), 6.0], [8.8, y(1.1), 5.7]], [[7.6, y(0.55), 3.4]], { fov: 34, focus: () => wp(canela.head), band: 0.26, blur: 2 }),
    S(43, 47.6, [[8.45, y(1.05), 5.5], [8.35, y(1.0), 5.35]], [[7.5, y(0.72), 3.45]], { fov: 30, focus: () => wp(canela.head), band: 0.16, blur: 2.8, sway: 0.004 }),
    S(47.6, 50.2, [[9.6, y(1.7), 6.6], [9.2, y(1.5), 6.3]], [[7.4, y(0.4), 3.6]], { fov: 34, band: 0.3, blur: 1.8 }),
    // 7. crec, crec: a Dona Lagarta
    S(50.2, 55.2, [[0.9, y(0.15), 1.5], [1.1, y(0.25), 1.3]], [[2.7, y(0.55), -1.6]], { fov: 34, focus: () => wp(lag.m.root, 0.5), band: 0.2, blur: 2.4, sway: 0.008 }),
    S(55.2, 62, [[-4.8, y(1.45), 3.7], [-4.3, y(1.3), 3.4]], [[1.4, y(0.3), -1.1], [1.1, y(0.4), -1.0]], { fov: 34, focus: () => wp(cravo.root, 0.4), band: 0.3, blur: 1.8 }),
    // 8. herói: o Cravo com o véu erguido
    S(62, 70.5, [[-0.2, y(0.35), 1.9], [0.15, y(0.45), 2.35]], [[-2.1, y(0.55), 0.4]], { fov: [34, 37], focus: () => wp(cravo.root, 0.6), band: 0.3, blur: 1.6 }),
  ];
  const cues: Cue[] = [
    { at: 0.3, run: (s) => mus(s, 'cine_orchard', 1.2) },
    { at: 3.5, run: (s) => snd(s, 'bird_morning', { vol: 0.7 }) },
    { at: 9.5, run: (s) => snd(s, 'bird_morning', { vol: 0.55, pitch: 1.08 }) },
    { at: 14, run: (s) => snd(s, 'tiny_steps', { vol: 0.5 }) },
    { at: 17, run: (s) => snd(s, 'tiny_steps', { vol: 0.45 }) },
    { at: 22.4, run: (s) => { snd(s, 'branch_rustle', { vol: 0.6 }); snd(s, 'gasp', { vol: 0.4, pitch: 1.3 }); } },
    { at: 25.3, run: (s) => snd(s, 'whoosh', { vol: 0.35, pitch: 1.5 }) },
    { at: 26.3, run: (s) => { snd(s, 'veil_find'); fx.sparkle(wp(veil), undefined, 10, 0.3); } },
    { at: 29.6, run: (s) => { snd(s, 'heart_pop', { vol: 0.6 }); fx.hearts(wp(cravo.head, 0.15), 4, 0.6); } },
    { at: 36, run: (s) => mus(s, 'cine_friend', 1.6) },
    { at: 38, run: (s) => snd(s, 'ant_squeak', { vol: 0.5, pitch: 1.4 }) },
    { at: 43.6, run: (s) => { snd(s, 'heart_pop'); fx.hearts(wp(princess.m.head, 0.2), 5, 0.6); } },
    { at: 45.3, run: (s) => snd(s, 'sweet_happy', { pitch: 1.3 }) },
    { at: 47.9, run: (s) => { snd(s, 'magic', { vol: 0.5, pitch: 0.7 }); } },
    { at: 50.2, run: (s) => mus(s, 'cine_lagarta', 0.8) },
    { at: 50.6, run: (s) => { snd(s, 'munch'); fx.bits(wp(orange, 0.6), [0xff8a1a, 0xffb43a], 8, 1.4, 0.05); } },
    { at: 51.7, run: (s) => { snd(s, 'munch'); fx.bits(wp(orange, 0.6), [0xff8a1a, 0xffb43a], 8, 1.4, 0.05); } },
    { at: 52.4, run: (s) => snd(s, 'gasp', { vol: 0.6 }) },
    { at: 54.8, run: (s) => snd(s, 'lagarta_laugh') },
    { at: 58.7, run: (s) => { snd(s, 'title_reveal', { vol: 0.45 }); fx.sparkle(wp(veil), new THREE.Color(1.6, 1.5, 1.2), 12, 0.4); } },
    { at: 69.4, run: (s) => mus(s, null, 2.2) },
  ];

  // compila os materiais escondido pelo preto
  try { await stage.renderer.compileAsync(scene, stage.camera); } catch { /* ok */ }

  const director = new Director(stage, root, {
    duration: 72,
    shots, cues,
    cards: [
      { at: 0.6, end: 4.2, title: 'Pomar Cristalizado', sub: 'Amanhecer' },
      { at: 63.5, end: 70, kicker: 'Capítulo 2', title: 'Pomar Cristalizado' },
    ],
    black: [[0, 1], [3.9, 1], [5.2, 0], [69.6, 0], [71.6, 1]],
    bars: [[0, 0], [4, 0], [5, 1]],
    update: (t, dt) => { pose(t, dt); if (dt > 0) fx.update(dt); },
    reset: () => fx.clear(),
    onSkipStart: () => { try { audio.music(null, { fade: 0.6 }); } catch { /* sem áudio */ } },
    finish: () => { fx.clear(); G.removeFromParent(); restore(); },
  });
  stage.camMode = 'free';
  stage.world.visible = false;
  if (import.meta.env.DEV) (window as unknown as { __cine?: unknown }).__cine = { seek: (t: number) => director.seek(t), pause: (p = true) => { director.paused = p; }, get t() { return director.t; }, skip: () => director.skip() };
  await director.run();
  if (import.meta.env.DEV) delete (window as unknown as { __cine?: unknown }).__cine;
}
