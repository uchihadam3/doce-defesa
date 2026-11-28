/**
 * Cutscene do Mundo 5 · Picos de Sorvete (sem palavras).
 *
 *  1. Manhã fria nas montanhas de sorvete; a neve cai devagar.
 *  2. O Cravo e os doces sobem a trilha de neve tremendo de frio. Vem uma rajada de vento.
 *  3. Perto do boneco de neve, um Chocolate Quente acorda e solta um bafo quentinho: todo mundo
 *     se aquece. Novo amigo!
 *  4. Na neve, um coração feito de pérolas: a Canela passou por aqui! O Cravo guarda a pérola do meio.
 *  5. Longe dali, no formigueiro, a Canela sopra o vidro gelado da janela e desenha um coração.
 *     A princesinha traz um cachecol para ela.
 *  6. Num lago congelado, patinando de cartola: o Barão Gélido. Ele tira o chapéu, ri e sopra:
 *     a trilha inteira vira gelo na frente dos doces.
 *  7. O Chocolate Quente respira fundo e derrete o gelo; o Cravo ergue a pérola. Capítulo 5.
 */
import * as THREE from 'three';
import { audio } from '../../audio';
import type { AntKind, SweetId } from '../../data/defs';
import type { AntE, SweetE } from '../../sim/battle';
import type { Stage } from '../../view/stage';
import { Fx } from '../../view/fx';
import { add, cached, canvasTex, faceTick, group, MAT, R, SPH, sprite, std, TEX, V3 } from '../../view/kit';
import { buildCanela, buildCravo, type Figure } from '../../view/models';
import { ICE_MAT } from '../../view/models5';
import { AntActor, SweetActor, type Ctx } from '../../view/actors';
import { bump, Director, E, env, prog, pw, snapshotStage, type Cue, type Shot, type V3L } from '../cutscene';

const G0 = -0.6; // chão de neve
type SfxId = Parameters<typeof audio.sfx>[0];
type MusicId = Parameters<typeof audio.music>[0];
const snd = (silent: boolean, id: string, o?: { vol?: number; pan?: number; pitch?: number }) => { if (!silent) try { audio.sfx(id as SfxId, o); } catch { /* sem áudio */ } };
const mus = (silent: boolean, id: string | null, fade = 1.5) => { if (!silent) try { audio.music(id as MusicId, { fade }); } catch { /* sem áudio */ } };

function fakeSweet(type: SweetId, x: number, z: number): SweetE {
  return { id: Math.floor(Math.random() * 1e9), type, row: Math.round(z), col: Math.round(x), x, y: 0, z, state: 'idle', cd: 9, t: 0, grabbers: [], liftT: 0, dizzy: 0, hits: 3, hitIds: new Set(), fromX: x, fromY: 0, retT: 0, vx: 0, blast: 0, scared: 0, born: 0, trail0: x, boia: false };
}
function fakeAnt(kind: AntKind, x: number, z: number): AntE {
  return {
    id: Math.floor(Math.random() * 1e9), kind, row: Math.round(z), x, z, y: 0, hp: 10, maxHp: 10, cap: 0, state: 'walk', t: 0, slow: 0, stun: 0, grab: null, slice: null, slot: 0,
    deadT: 0, vy: 0, vx: 0, spin: 0, wait: 0, lastHit: 0, skip: 0, turned: new Set(), jumped: false, hopT: 0, hopFrom: 0, pushCd: 0, crumbed: new Set(), dodgeCd: 0,
    lagPhase: 'crawl', lagT: 0, flyCd: 9, pollenCd: 9, capPhase: 'sail', capT: 0, cannonCd: 9, summonCd: 9, sticky: 0, ballHits: 0,
    bossPhase: 'walk', bossT: 0, slamCd: 9, whistleCd: 9, angry: false, flickT: 0, shield: false,
  };
}
const bx = (wx: number) => wx + 4, bz = (wz: number) => wz + 2;

export async function playWorld5(stage: Stage, root: HTMLElement): Promise<void> {
  const restore = snapshotStage(stage);
  stage.setWorld(5);
  const scene = stage.scene;
  const G = new THREE.Group(); G.name = 'world5';
  scene.add(G);
  const fx = new Fx(G);
  const T = new V3();
  const A = group(G, [0, 0, 0]);

  // ───────────── a trilha de neve, o coração de pérolas, o lago congelado ─────────────
  const pathZ = (x: number) => 2.4 + Math.sin(x * 0.4) * 0.35;
  const dummy = new THREE.Object3D();
  const steps = new THREE.InstancedMesh(SPH(1, 10, 6), std(0xe8f0ff, 0.95), 40);
  for (let i = 0; i < 40; i++) { const x = -11 + i * 0.42; dummy.position.set(x, G0 - 0.02, pathZ(x) + (i % 2 ? 0.12 : -0.12)); dummy.scale.set(0.09, 0.02, 0.06); dummy.updateMatrix(); steps.setMatrixAt(i, dummy.matrix); }
  steps.castShadow = false; A.add(steps);
  const heartAt = new V3(-0.4, G0 + 0.04, pathZ(-0.4) - 0.2);
  const pearls: { m: THREE.Mesh; g: THREE.Sprite }[] = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const hx = 16 * Math.sin(a) ** 3, hy = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
    const p = new V3(heartAt.x + hx * 0.028, heartAt.y, heartAt.z - hy * 0.028);
    const m = add(A, SPH(0.05, 12, 8), MAT.pearl, [p.x, p.y, p.z]);
    const g = sprite(TEX.glow, new THREE.Color(1.2, 1.15, 1.3), 0.4, 0); g.position.copy(p).setY(p.y + 0.05); A.add(g);
    pearls.push({ m, g });
  }
  const center = add(A, SPH(0.065, 14, 10), MAT.pearl, [heartAt.x, heartAt.y + 0.01, heartAt.z + 0.05]);
  const heldPearl = add(A, SPH(0.06, 14, 10), MAT.pearl, [0, 0, 0]);
  const heldGlow = sprite(TEX.glow, new THREE.Color(1.3, 1.25, 1.4), 0.6, 0.5); heldPearl.add(heldGlow);
  heldPearl.visible = false;
  // o caminho congelado pelo sopro do Barão
  const iceM = ICE_MAT().clone(); iceM.opacity = 0; iceM.depthWrite = false;
  const icePath = add(A, cached('w5icePath', () => new RoundedPlane(5.2, 1.6)), iceM, [2.4, G0 + 0.015, pathZ(2.4)], { r: [-Math.PI / 2, 0, 0.08], cast: false });
  // o lago congelado
  const lakeAt = new V3(6.2, G0, 0.4);
  add(A, cached('w5lake', () => new THREE.CircleGeometry(2.6, 48)), new THREE.MeshPhysicalMaterial({ color: 0xc8ecff, roughness: 0.05, clearcoat: 1, emissive: new THREE.Color(0x3a78a8), emissiveIntensity: 0.25, envMapIntensity: 1.6 }), [lakeAt.x, G0 + 0.012, lakeAt.z], { r: [-Math.PI / 2, 0, 0], cast: false });
  add(A, cached('w5lakeRim', () => new THREE.TorusGeometry(2.6, 0.14, 8, 48)), std(0xffffff, 0.9), [lakeAt.x, G0 + 0.02, lakeAt.z], { r: [Math.PI / 2, 0, 0], s: [1, 1, 0.5], cast: false });
  const lakeShine = sprite(TEX.glow, new THREE.Color(0.9, 1.1, 1.4), 2.4, 0.3); lakeShine.position.set(lakeAt.x - 0.6, G0 + 0.05, lakeAt.z + 0.3); lakeShine.scale.set(3, 0.6, 1); A.add(lakeShine);
  // neve caindo perto da câmera
  const NS = 140;
  const snow = new THREE.InstancedMesh(SPH(0.025, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.35, 1.45) }), NS);
  snow.frustumCulled = false; snow.castShadow = false; G.add(snow);
  const flakes = Array.from({ length: NS }, () => new V3(R(-12, 10), R(-0.6, 5), R(-2, 7)));

  // ───────────── a janelinha do formigueiro (longe), com neve lá fora ─────────────
  const P = group(G, [60, 0, 60]);
  const dirt = std(0x6a4a3a, 0.95, { bumpMap: TEX.noise, bumpScale: 3, side: THREE.BackSide });
  add(P, new THREE.SphereGeometry(5, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2), dirt, [0, -0.2, 0], { s: [1, 0.7, 1], cast: false });
  add(P, new THREE.CircleGeometry(5, 32), std(0x7a5a3a, 0.95, { bumpMap: TEX.noise, bumpScale: 2 }), [0, -0.2, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  const win = group(P, [0, 1.6, -3.0]);
  add(win, cached('w5win', () => new THREE.CircleGeometry(1.1, 32)), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.85, 0.95, 1.15) }), [0, 0, 0.01]);
  const winFlakes: THREE.Mesh[] = [];
  for (let i = 0; i < 16; i++) winFlakes.push(add(win, SPH(0.025, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), [R(-0.8, 0.8), R(-0.7, 0.8), 0.03], { cast: false }));
  add(win, cached('w5rim', () => new THREE.TorusGeometry(1.12, 0.12, 10, 32)), std(0x8a6040, 0.8), [0, 0, 0.02]);
  // o vidro embaçado e o coração desenhado com o dedo
  const fogM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
  add(win, cached('w5fog', () => new THREE.CircleGeometry(0.55, 24)), fogM, [-0.25, -0.15, 0.05]);
  const heartTex = canvasTex(128, 128, (g) => { g.strokeStyle = '#ff6f9a'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(64, 104); g.bezierCurveTo(10, 70, 18, 22, 64, 44); g.bezierCurveTo(110, 22, 118, 70, 64, 104); g.stroke(); });
  const heartM = new THREE.MeshBasicMaterial({ map: heartTex, transparent: true, opacity: 0, depthWrite: false });
  add(win, cached('w5heart', () => new THREE.PlaneGeometry(0.6, 0.6)), heartM, [-0.25, -0.15, 0.06]);
  const plight = new THREE.PointLight(0xc8e0ff, 5, 9, 1.6); plight.position.set(0, 1.8, -1.6); P.add(plight);
  const plight2 = new THREE.PointLight(0xffc880, 3, 7, 1.6); plight2.position.set(-1.6, 1.2, 1.4); P.add(plight2);
  const canela: Figure = buildCanela(); P.add(canela.root); canela.root.position.set(-0.4, -0.2, -2.2); canela.root.scale.setScalar(2.0);
  const veilOnCanela = canela.head.children.find((o) => (o as THREE.Mesh).material === MAT.veil); if (veilOnCanela) veilOnCanela.visible = false;
  const scarf = add(P, cached('w5scarf', () => new THREE.TorusGeometry(0.16, 0.06, 8, 20)), std(0x4ab8ff, 0.85), [0, 0, 0], { r: [Math.PI / 2, 0, 0] });
  scarf.visible = false;
  const ctx: Ctx = { time: 0, facing: 0.9, fx, nearAnt: () => 0, closest: () => Infinity, sfx: () => {}, liquid: () => false, air: () => false };
  const PA = group(P, [0, -0.2, 0]);
  const prinE = fakeAnt('operaria', bx(1.6), bz(-1.9)); prinE.state = 'walk';
  const princess = new AntActor(prinE, PA);
  princess.m.root.scale.setScalar(1.6);
  const crown = group(princess.m.head, [-0.02, 0.15, 0]);
  add(crown, cached('w2crown', () => new THREE.CylinderGeometry(0.07, 0.08, 0.05, 10, 1, true)), MAT.brass, [0, 0, 0]);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; add(crown, cached('w2cp', () => new THREE.ConeGeometry(0.02, 0.06, 6)), MAT.brass, [Math.cos(a) * 0.075, 0.05, Math.sin(a) * 0.075]); }
  const carried = add(princess.m.head, cached('w5scarf', () => new THREE.TorusGeometry(0.16, 0.06, 8, 20)), std(0x4ab8ff, 0.85), [0.15, 0.15, 0], { r: [Math.PI / 2, 0, 0], s: [0.5, 0.5, 0.5] });

  // ───────────── personagens da montanha ─────────────
  const SA = group(A, [0, G0, 0]);
  const cravo: Figure = buildCravo(); SA.add(cravo.root); cravo.root.scale.setScalar(1.5);
  const SW: { id: SweetId; off: number; dz: number }[] = [
    { id: 'cupcake', off: 0.85, dz: -0.4 }, { id: 'algodao', off: 1.45, dz: 0.4 }, { id: 'vela', off: 2.05, dz: -0.1 }, { id: 'suspiro', off: 2.6, dz: 0.3 },
  ];
  const sweets = SW.map((d) => { const s = fakeSweet(d.id, 0, 0); const a = new SweetActor(s, false, SA); a.pop = 1; return { d, s, a }; });
  // o Chocolate Quente que acorda perto do boneco de neve
  const cqX0 = -3.0, cqZ0 = 3.3;
  const cqS = fakeSweet('chocolateQuente', bx(cqX0), bz(cqZ0));
  const cq = new SweetActor(cqS, false, SA); cq.pop = 1;
  const cqLight = new THREE.PointLight(0xffa870, 0, 5, 1.4); SA.add(cqLight);
  // o Barão Gélido
  const brE = fakeAnt('barao', bx(lakeAt.x), bz(lakeAt.z)); brE.state = 'boss';
  const barao = new AntActor(brE, SA);
  barao.m.root.visible = false;

  // ───────────── estado ao longo do tempo ─────────────
  const cravoX = (t: number) => pw(t, [[5, -10], [13, -5.0], [20, -5.0], [27, -1.2], [44, -1.2], [48, -0.4]], E.inOut);
  let prevT = 0;
  function pose(t: number, dt: number) {
    ctx.time = t;
    const d = dt > 0 ? dt : 1e-4;
    // neve
    flakes.forEach((p, i) => {
      if (dt > 0) { p.y -= dt * (0.5 + (i % 5) * 0.12) * (1 + bump(t, 9.5, 2.5) * 2); p.x += (Math.sin(t + i) * 0.2 + bump(t, 9.5, 2.5) * 3) * dt; }
      if (p.y < G0) { p.y = 5; p.x = R(-12, 10); }
      dummy.position.copy(p); dummy.scale.setScalar(0.8 + (i % 3) * 0.3); dummy.updateMatrix(); snow.setMatrixAt(i, dummy.matrix);
    });
    snow.instanceMatrix.needsUpdate = true;
    // ── Cravo ──
    const cx = cravoX(t);
    const walking = (t > 5 && t < 13) || (t > 20 && t < 27) || (t > 44 && t < 48);
    const cz = pathZ(cx);
    const cold = t < 15.5 ? 1 : 0;
    const shiver = cold ? Math.sin(t * 40) * 0.015 : 0;
    cravo.root.position.set(cx + shiver, walking ? Math.abs(Math.sin(t * 8)) * 0.05 : 0, cz);
    const yaw = t < 13 ? 1.45 : t < 20 ? pw(t, [[13, 1.45], [14, 0.4], [18, 0.6], [19.5, 1.4]]) : t < 44 ? pw(t, [[20, 1.45], [27, 1.45], [28.5, 0.4]]) : pw(t, [[44, 1.4], [48, 1.3], [49, 1.5]]);
    cravo.root.rotation.y = yaw;
    const sw = walking ? Math.sin(t * 8) * 0.5 : 0;
    cravo.arms[0].rotation.x = sw; cravo.arms[1].rotation.x = -sw;
    const pick = env(t, 26.5, 27.2, 27.8, 28.4);
    const raise = prog(t, 56.5, 57.6, E.outBack);
    const hug = cold * 0.8; // braços cruzados de frio
    cravo.arms[1].rotation.z = 0.5 - pick * 1.6 + raise * 2.3 - hug * 0.4;
    cravo.arms[0].rotation.z = -env(t, 28.4, 29, 30.5, 31) * 1.1 + hug * 0.4;
    cravo.head.rotation.x = t > 26 && t < 28 ? 0.35 : 0;
    for (const [i, f] of cravo.feet.entries()) f.position.z = 0.02 + (walking ? Math.sin(t * 8 + i * Math.PI) * 0.05 : 0);
    const shock = env(t, 51.2, 51.6, 53.5, 54.5);
    faceTick(cravo.face, d, { scared: Math.max(cold * 0.6, shock), happy: env(t, 16, 17, 19, 20) + env(t, 28.4, 29, 30.5, 31) + env(t, 56, 56.6, 60, 61), lookX: t > 13 && t < 18 ? -0.8 : 0, lookY: t > 26 && t < 28 ? -0.6 : 0, angry: t > 57 && t < 59 ? 0.4 : 0 });
    heldPearl.visible = t > 27.2;
    if (heldPearl.visible) { cravo.arms[1].updateMatrixWorld(true); cravo.arms[1].localToWorld(T.set(0.03, -0.17, 0.06)); A.worldToLocal(T); heldPearl.position.copy(T); heldGlow.material.opacity = 0.5 + bump(t, 57, 3) * 0.6; }
    center.visible = t < 27.2;
    pearls.forEach((p, i) => { const lit = prog(t, 22 + i * 0.12, 22.6 + i * 0.12); p.g.material.opacity = lit * (0.5 + Math.sin(t * 3 + i) * 0.15); });
    // ── doces seguindo, tremendo de frio ──
    for (const [i, w] of sweets.entries()) {
      const delay = w.d.off * 0.5;
      const sx = cravoX(t - delay) - w.d.off;
      const moving = (t - delay > 5 && t - delay < 13) || (t - delay > 20 && t - delay < 27) || (t - delay > 44 && t - delay < 48);
      w.s.x = bx(sx); w.s.z = bz(pathZ(sx) + w.d.dz);
      w.s.y = moving ? Math.abs(Math.sin(t * 8 + i)) * 0.08 : 0;
      w.s.scared = Math.max(cold, shock);
      ctx.facing = moving ? 1.25 : t > 48 ? 1.2 : 0.6;
      w.a.update(d, ctx);
      w.a.m.root.position.y += bump(t, 16.2 + i * 0.1, 0.35) * 0.2 + bump(t, 51.4 + i * 0.12, 0.35) * 0.18 + bump(t, 58.6 + i * 0.1, 0.4) * 0.2;
      if (cold) w.a.m.root.rotation.z = Math.sin(t * 34 + i) * 0.05;
    }
    // ── o Chocolate Quente: cochilando → acorda e solta o bafo → segue o grupo → derrete o gelo ──
    const awake = t > 14.6;
    const follow = t > 20;
    const qx = !follow ? cqX0 : t < 48.6 ? cravoX(t - 0.4) + 0.5 : pw(t, [[48.6, cravoX(48.2) + 0.5], [54.5, cravoX(48.2) + 0.5], [55.4, 0.6]], E.inOut);
    const qz = !follow ? cqZ0 : t < 20.8 ? pw(t, [[20, cqZ0], [20.8, pathZ(qx) - 0.55]]) : pathZ(qx) + (t > 54.5 ? 0.1 : -0.55);
    cqS.x = bx(qx); cqS.z = bz(qz);
    cqS.y = (t > 20 && t < 27) || (t > 44 && t < 48) || (t > 54.5 && t < 55.4) ? Math.abs(Math.sin(t * 9)) * 0.08 : 0;
    if (dt > 0 && ((t >= 15.6 && prevT < 15.6) || (t >= 55.8 && prevT < 55.8))) cq.onSteam();
    cq.update(d, { ...ctx, facing: t > 54 ? 1.4 : 0.8 });
    if (!awake) faceTick(cq.m.face, d, { sleep: 1 });
    cq.m.root.position.y += bump(t, 14.8, 0.4) * 0.3;
    const warmth = env(t, 15.4, 16, 19, 21) + env(t, 55.6, 56.2, 58.5, 60);
    cqLight.intensity = warmth * 5;
    cqLight.position.set(cq.m.root.position.x, 0.8, cq.m.root.position.z);
    // ── a janelinha: a Canela sopra o vidro, desenha um coração; a princesa traz o cachecol ──
    canela.root.rotation.y = pw(t, [[31, 3.0], [35.5, 3.1], [37, 0.9], [40, 0.9]]);
    canela.head.rotation.x = t < 36 ? 0.15 : -0.1;
    canela.arms[1].rotation.z = -0.5 - env(t, 33.6, 34, 35, 35.4) * 1.6;
    canela.arms[1].rotation.x = env(t, 33.6, 34, 35, 35.4) * Math.sin(t * 6) * 0.3;
    fogM.opacity = env(t, 32, 33, 39, 40) * 0.55;
    heartM.opacity = prog(t, 34, 35.2) * (1 - prog(t, 39, 40));
    faceTick(canela.face, d, { lookY: 0.3, happy: t > 35 ? 1 : 0.2, sleep: t > 31 && t < 34 ? 0.3 : 0 });
    for (const [i, f] of winFlakes.entries()) { f.position.y = 0.8 - ((t * 0.25 + i * 0.37) % 1.6); f.position.x = -0.8 + ((i * 0.53) % 1.6) + Math.sin(t + i) * 0.05; f.visible = Math.hypot(f.position.x, f.position.y) < 1.0; }
    prinE.x = bx(pw(t, [[35.5, 1.8], [37.5, 0.5]])); prinE.z = bz(-1.8);
    prinE.state = t > 35.5 && t < 37.5 ? 'walk' : 'grab';
    princess.update(d, ctx);
    princess.m.root.rotation.y = Math.PI + 0.6;
    carried.visible = t < 38;
    scarf.visible = t >= 38;
    if (scarf.visible) { canela.head.updateMatrixWorld(true); canela.head.localToWorld(T.set(0, -0.08, 0)); P.worldToLocal(T); scarf.position.copy(T); scarf.scale.setScalar(1.6); }
    // ── o Barão: patina no lago em círculos, para, tira a cartola, ri e sopra ──
    barao.m.root.visible = t > 40;
    if (t > 40) {
      const circ = t < 47.5;
      const a = (t - 40) * 0.9;
      const bxw = circ ? lakeAt.x + Math.cos(a) * 1.6 : pw(t, [[47.5, lakeAt.x + Math.cos(7.5 * 0.9) * 1.6], [49, lakeAt.x - 1.7]], E.out);
      const bzw = circ ? lakeAt.z + Math.sin(a) * 1.1 : pw(t, [[47.5, lakeAt.z + Math.sin(7.5 * 0.9) * 1.1], [49, lakeAt.z + 1.4]], E.out);
      brE.x = bx(bxw); brE.z = bz(bzw); brE.row = brE.z; // sem inclinar de lado
      if (t >= 50.8 && prevT < 50.8) barao.cannonT = 0; // o sopro
      barao.update(d, ctx);
      barao.m.root.rotation.y = circ ? Math.atan2(-Math.cos(a) * 1.1, -Math.sin(a) * 1.6) : pw(t, [[47.5, barao.m.root.rotation.y], [49, Math.PI + 0.25]]);
      // tira a cartola (cumprimento)
      const tip = env(t, 49.2, 49.6, 50.2, 50.6);
      const hat = barao.m.p.hat; hat.position.y = 0.1 + tip * 0.12; hat.rotation.z = -0.15 - tip * 0.6;
    }
    // ── o gelo na trilha: aparece com o sopro, some com o bafo quente ──
    iceM.opacity = prog(t, 51.2, 52.4) * (1 - prog(t, 56, 57.6)) * 0.85;
    icePath.visible = iceM.opacity > 0.01;
    lakeShine.position.x = lakeAt.x - 1 + ((t * 0.4) % 2);
    prevT = t;
  }

  // ───────────── planos ─────────────
  const S = (at: number, end: number, pos: V3L[], look: V3L[], o: Partial<Shot> = {}): Shot => ({ at, end, pos, look, ...o });
  const wp = (o: THREE.Object3D, dy = 0) => { o.getWorldPosition(T); T.y += dy; return T.clone(); };
  const shots: Shot[] = [
    // 1. as montanhas de sorvete
    S(0, 5.5, [[-4, 5, 16], [-7, 2.2, 10]], [[-6, 9, -50], [-6, 0.2, 0]], { fov: 40, ease: E.inOut }),
    // 2. subindo com frio, a rajada
    S(5.5, 13.5, [[-12, 2.8, 6.2], [-7.6, 2.4, 6.0]], [[-9.6, G0 + 0.3, 2.4], [-5.4, G0 + 0.3, 2.6]], { fov: 34, focus: () => wp(cravo.root, 0.3), band: 0.24, blur: 2 }),
    // 3. o Chocolate Quente acorda
    S(13.5, 20, [[-2.2, 0.1, 6.0], [-2.4, 0.05, 5.8]], [[-3.4, G0 + 0.3, 3.0]], { fov: 32, focus: () => wp(cq.m.root, 0.3), band: 0.2, blur: 2.4 }),
    // 4. o coração de pérolas
    S(20, 27, [[-4.6, 0.5, 6.6], [-1.6, 0.6, 6.0]], [[-3.2, G0 + 0.3, 2.6], [-0.6, G0 + 0.1, 2.3]], { fov: 34, focus: () => heartAt.clone(), band: 0.26, blur: 2 }),
    S(27, 31, [[-0.5, 0.3, 4.4], [-0.6, 0.25, 4.2]], [[-1.2, G0 + 0.5, 2.6]], { fov: 28, focus: () => wp(cravo.head), band: 0.14, blur: 3 }),
    // 5. a Canela na janelinha
    S(31, 35.5, [[61.6, 1.4, 61.0], [61.2, 1.35, 60.6]], [[59.8, 1.2, 57.4]], { fov: 32, focus: () => wp(canela.head), band: 0.3, blur: 1.8 }),
    S(35.5, 40, [[62.4, 1.2, 61.6], [62.2, 1.1, 61.4]], [[59.8, 0.9, 57.8]], { fov: 32, focus: () => wp(canela.head), band: 0.22, blur: 2.2, sway: 0.004 }),
    // 6. o Barão no lago
    S(40, 47.5, [[3.0, 0.8, 5.2], [3.8, 0.6, 4.8]], [[lakeAt.x, G0 + 0.8, lakeAt.z], [lakeAt.x - 0.6, G0 + 0.9, lakeAt.z]], { fov: 34, focus: () => wp(barao.m.root, 0.8), band: 0.28, blur: 1.8 }),
    S(47.5, 51, [[3.0, 0.6, 4.6], [3.2, 0.55, 4.4]], [[4.5, G0 + 1.3, 1.8]], { fov: 36, focus: () => wp(barao.m.root, 1.2), band: 0.2, blur: 2.4 }),
    S(51, 55, [[-2.4, 1.2, 6.2], [-2.0, 1.4, 6.4]], [[1.4, G0 + 0.4, 2.4]], { fov: 36, focus: () => wp(cravo.root, 0.5), band: 0.3, blur: 1.6 }),
    // 7. o bafo quente e o herói
    S(55, 61, [[0.0, 0.3, 5.2], [0.4, 0.4, 5.4]], [[0.4, G0 + 0.5, 2.6]], { fov: [32, 36], focus: () => wp(cravo.root, 0.6), band: 0.3, blur: 1.6 }),
    S(61, 68, [[-2.6, 1.4, 8.0], [-2.0, 2.4, 9.0]], [[2.4, G0 + 0.8, 1.8], [3.0, G0 + 1.2, 1.4]], { fov: 38, band: 0.4, blur: 1.2 }),
  ];
  const cues: Cue[] = [
    { at: 0.3, run: (s) => mus(s, 'cine_snow', 1.2) },
    { at: 7, run: (s) => snd(s, 'tiny_steps', { vol: 0.45 }) },
    { at: 9.2, run: (s) => snd(s, 'blizzard_wind', { vol: 0.8 }) },
    { at: 11.5, run: (s) => snd(s, 'gasp', { vol: 0.4, pitch: 1.2 }) },
    { at: 14.6, run: (s) => { snd(s, 'sweet_happy', { pitch: 0.9 }); fx.sparkle(wp(cq.m.root, 0.6), new THREE.Color(2.6, 1.8, 1.2), 8, 0.3); } },
    { at: 15.6, run: (s) => { snd(s, 'steam_puff'); for (let i = 0; i < 6; i++) fx.puff(wp(cq.m.root, 0.7 + i * 0.12), 0xfff4ee, 1, 0.5); } },
    { at: 16.4, run: (s) => { snd(s, 'heart_pop', { vol: 0.6 }); fx.hearts(wp(cq.m.root, 1.0), 4, 0.7); } },
    { at: 22, run: (s) => snd(s, 'veil_find', { vol: 0.8 }) },
    { at: 27.2, run: (s) => { snd(s, 'star_land', { vol: 0.6 }); fx.sparkle(wp(heldPearl), new THREE.Color(1.6, 1.5, 1.7), 8, 0.2); } },
    { at: 28.6, run: (s) => { snd(s, 'heart_pop', { vol: 0.6 }); fx.hearts(wp(cravo.head, 0.15), 4, 0.6); } },
    { at: 32.2, run: (s) => snd(s, 'steam_puff', { vol: 0.4, pitch: 1.3 }) },
    { at: 34.2, run: (s) => snd(s, 'sparkle', { vol: 0.5 }) },
    { at: 38, run: (s) => { snd(s, 'heart_pop', { vol: 0.5 }); fx.hearts(wp(canela.head, 0.25), 4, 0.8); } },
    { at: 40, run: (s) => mus(s, 'cine_barao', 1.0) },
    { at: 41, run: (s) => snd(s, 'skate', { vol: 0.8 }) },
    { at: 44, run: (s) => snd(s, 'skate', { vol: 0.8, pitch: 0.9 }) },
    { at: 49.4, run: (s) => snd(s, 'barao_laugh') },
    { at: 50.8, run: (s) => snd(s, 'barao_blow') },
    { at: 51.3, run: (s) => { snd(s, 'freeze', { vol: 0.8 }); for (let i = 0; i < 8; i++) fx.sparkle(new V3(0 + i * 0.6, G0 + 0.1, pathZ(i * 0.6)), new THREE.Color(1.4, 1.9, 2.6), 3, 0.3); } },
    { at: 51.8, run: (s) => snd(s, 'gasp', { vol: 0.6 }) },
    { at: 55.8, run: (s) => { snd(s, 'steam_puff', { vol: 0.9, pitch: 0.8 }); for (let i = 0; i < 10; i++) fx.puff(wp(cq.m.root, 0.6 + i * 0.1).add(new V3(i * 0.25, 0, 0)), 0xfff4ee, 1, 0.55); } },
    { at: 56.6, run: (s) => snd(s, 'thaw') },
    { at: 57.2, run: (s) => { snd(s, 'title_reveal', { vol: 0.45 }); fx.sparkle(wp(heldPearl), new THREE.Color(2.4, 2.2, 2.6), 14, 0.4); } },
    { at: 57.5, run: (s) => mus(s, 'cine_snow', 2.0) },
    { at: 66.5, run: (s) => mus(s, null, 2.0) },
  ];

  try { await stage.renderer.compileAsync(scene, stage.camera); } catch { /* ok */ }

  const director = new Director(stage, root, {
    duration: 69,
    shots, cues,
    cards: [
      { at: 0.6, end: 5, title: 'Picos de Sorvete', sub: 'Manhã gelada' },
      { at: 62, end: 67.5, kicker: 'Capítulo 5', title: 'Picos de Sorvete' },
    ],
    black: [[0, 1], [0.8, 0], [30.7, 0], [31, 1], [31.3, 0], [39.7, 0], [40, 1], [40.3, 0], [67, 0], [68.6, 1]],
    bars: [[0, 0], [5, 0], [5.8, 1]],
    update: (t, dt) => { pose(t, dt); if (dt > 0) fx.update(dt); },
    reset: () => { fx.clear(); prevT = 0; },
    onSkipStart: () => { try { audio.music(null, { fade: 0.6 }); } catch { /* sem áudio */ } },
    finish: () => { fx.clear(); plight.dispose(); plight2.dispose(); cqLight.dispose(); G.removeFromParent(); restore(); },
  });
  stage.camMode = 'free';
  stage.world.visible = false;
  if (import.meta.env.DEV) (window as unknown as { __cine?: unknown }).__cine = { seek: (t: number) => director.seek(t), pause: (p = true) => { director.paused = p; }, get t() { return director.t; }, skip: () => director.skip() };
  await director.run();
  if (import.meta.env.DEV) delete (window as unknown as { __cine?: unknown }).__cine;
}

/** retângulo de cantos arredondados (o gelo da trilha) */
class RoundedPlane extends THREE.ShapeGeometry {
  constructor(w: number, h: number) {
    const r = Math.min(w, h) * 0.45, x = -w / 2, y = -h / 2;
    const s = new THREE.Shape();
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    super(s, 12);
  }
}
