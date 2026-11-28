/**
 * Cutscene do Mundo 3 · Lago de Chocolate (sem palavras).
 *
 *  1. Fim de tarde cor-de-rosa: a câmera desce do céu até o lago de chocolate.
 *  2. O Cravo e os doces chegam à margem de biscoito. O rastro das formigas termina na calda…
 *  3. …e lá, boiando, brilha o sapatinho da Canela. O Cravo leva um susto.
 *  4. Bolhas! Uma Rosquinha Boia sobe do chocolate, sorridente, e oferece carona.
 *     Todos pulam nela; o Cravo pesca o sapatinho e abraça.
 *  5. Longe dali, no formigueiro: a despensa vazia. As formiguinhas estão fracas de fome;
 *     a princesinha mostra o pote vazio. A Canela entende tudo e abraça a princesinha.
 *  6. Neblina no lago: surge o barco de biscoito do Capitão Besourão. Ele espia de luneta, ri
 *     e dispara o canhão: SPLASH ao lado da rosquinha!
 *  7. O Cravo ergue o sapatinho como uma bandeira e a rosquinha rema em frente. Capítulo 3.
 */
import * as THREE from 'three';
import { audio } from '../../audio';
import type { AntKind, SweetId } from '../../data/defs';
import type { AntE, SweetE } from '../../sim/battle';
import type { Stage } from '../../view/stage';
import { Fx } from '../../view/fx';
import { add, cached, faceTick, glossy, group, MAT, R, SPH, sprite, std, TEX, V3 } from '../../view/kit';
import { buildCanela, buildCravo, type Figure } from '../../view/models';
import { buildCannonball, rosquinhaModel } from '../../view/models3';
import { AntActor, SweetActor, type Ctx } from '../../view/actors';
import { bump, Director, E, env, prog, pw, snapshotStage, type Cue, type Shot, type V3L } from '../cutscene';

const LAKE = -0.3;
const DOCK = -0.36;
type SfxId = Parameters<typeof audio.sfx>[0];
type MusicId = Parameters<typeof audio.music>[0];
const snd = (silent: boolean, id: string, o?: { vol?: number; pan?: number; pitch?: number }) => { if (!silent) try { audio.sfx(id as SfxId, o); } catch { /* sem áudio */ } };
const mus = (silent: boolean, id: string | null, fade = 1.5) => { if (!silent) try { audio.music(id as MusicId, { fade }); } catch { /* sem áudio */ } };

function fakeSweet(type: SweetId, x: number, z: number): SweetE {
  return { id: Math.floor(Math.random() * 1e9), type, row: Math.round(z), col: Math.round(x), x, y: 0, z, state: 'idle', cd: 9, t: 0, grabbers: [], liftT: 0, dizzy: 0, hits: 0, hitIds: new Set(), fromX: x, fromY: 0, retT: 0, vx: 0, blast: 0, scared: 0, born: 0, trail0: x, boia: false };
}
function fakeAnt(kind: AntKind, x: number, z: number): AntE {
  return {
    id: Math.floor(Math.random() * 1e9), kind, row: Math.round(z), x, z, y: 0, hp: 10, maxHp: 10, cap: 0, state: kind === 'besourao' ? 'boss' : 'walk', t: 0, slow: 0, stun: 0, grab: null, slice: null, slot: 0,
    deadT: 0, vy: 0, vx: 0, spin: 0, wait: 0, lastHit: 0, skip: 0, turned: new Set(), jumped: false, hopT: 0, hopFrom: 0, pushCd: 0, crumbed: new Set(), dodgeCd: 0,
    lagPhase: 'crawl', lagT: 0, flyCd: 9, pollenCd: 9, capPhase: 'sail', capT: 0, cannonCd: 9, summonCd: 9, sticky: 0, ballHits: 0,
    bossPhase: 'walk', bossT: 0, slamCd: 9, whistleCd: 9, angry: false, flickT: 0, shield: false,
  };
}
/** coordenadas do mundo → coordenadas da batalha (os atores usam colX/rowZ) */
const bx = (wx: number) => wx + 4, bz = (wz: number) => wz + 2;

export async function playWorld3(stage: Stage, root: HTMLElement): Promise<void> {
  const restore = snapshotStage(stage);
  stage.setWorld(3);
  const scene = stage.scene;
  const G = new THREE.Group(); G.name = 'world3';
  scene.add(G);
  const fx = new Fx(G);
  const T = new V3(), T2 = new V3();

  // ───────────── a margem (o biscoito-ilha) e o lago ─────────────
  const A = group(G, [0, 0, 0]);
  // trilha de farelos chegando na margem
  const dummy = new THREE.Object3D();
  const crumbs = new THREE.InstancedMesh(cached('w3crumb', () => new THREE.BoxGeometry(0.06, 0.03, 0.06)), MAT.sugar, 40);
  for (let i = 0; i < 40; i++) { const x = -7.8 + i * 0.05 + R(-0.1, 0.1); dummy.position.set(x + i * 0.02, DOCK + 0.02, 0.9 + Math.sin(i * 0.5) * 0.2 + R(-0.1, 0.1)); dummy.rotation.set(R(0, 3), R(0, 3), R(0, 3)); dummy.updateMatrix(); crumbs.setMatrixAt(i, dummy.matrix); }
  A.add(crumbs);
  // o sapatinho da Canela, boiando
  const shoe = group(A);
  const shoeM = glossy(0xfffaf4, 0.15, 1, { emissive: new THREE.Color(0xffe8f0), emissiveIntensity: 0.15 });
  // sapatilha de noiva: biqueira arredondada, abertura cor-de-rosa, saltinho e laço
  add(shoe, SPH(1, 24, 14, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65), shoeM, [0, 0.05, 0], { s: [0.13, 0.055, 0.06] });
  add(shoe, cached('w3sole', () => new THREE.CylinderGeometry(1, 1, 1, 24)), glossy(0xffe0ec, 0.3, 0.6), [0, 0.01, 0], { s: [0.13, 0.012, 0.06] });
  add(shoe, cached('w3shoeIn', () => new THREE.CircleGeometry(1, 20)), MAT.pinkIcing, [-0.03, 0.062, 0], { r: [-Math.PI / 2, 0, 0], s: [0.07, 0.04, 1], cast: false });
  add(shoe, cached('w3heel', () => new THREE.CylinderGeometry(0.012, 0.02, 0.06, 8)), shoeM, [-0.11, -0.015, 0]);
  const shoeBow = group(shoe, [0.07, 0.07, 0]);
  const shoeGlow = sprite(TEX.glow, new THREE.Color(1.1, 1.0, 1.05), 0.55, 0.3); shoe.add(shoeGlow);
  shoe.scale.setScalar(1.6);
  // a Rosquinha Boia gigante (vira jangada) com uma tábua de wafer em cima
  const raftM = rosquinhaModel(true);
  const raft = group(A);
  raft.add(raftM.root);
  raftM.body.scale.setScalar(1.38 * 2.3);
  const plank = add(raft, cached('w3plank', () => new THREE.BoxGeometry(1.4, 0.06, 1.1)), std(0xf2d49a, 0.7, { bumpMap: TEX.noise, bumpScale: 1 }), [0, 0.56, -0.05]);
  void plank;
  // a colher-remo
  const oar = group(raft, [0, 0.62, 0.35]);
  add(oar, cached('w3oar', () => new THREE.CylinderGeometry(0.02, 0.025, 0.9, 8)), std(0xd8a46a, 0.6), [0, 0, 0], { r: [0, 0, 1.0] });
  add(oar, SPH(0.08, 12, 8), std(0xd8a46a, 0.6), [0.4, -0.27, 0], { s: [1, 1.3, 0.35] });

  // ───────────── a despensa vazia do formigueiro (longe, fechada numa caverna) ─────────────
  const P = group(G, [60, 0, 60]);
  const dirt = std(0x7a4a2e, 0.95, { bumpMap: TEX.noise, bumpScale: 3, side: THREE.BackSide });
  add(P, new THREE.SphereGeometry(5, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2), dirt, [0, -0.2, 0], { s: [1, 0.7, 1], cast: false });
  add(P, new THREE.CircleGeometry(5, 32), std(0x8a5a3a, 0.95, { bumpMap: TEX.noise, bumpScale: 2 }), [0, -0.2, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  const wood = std(0xb07a4a, 0.7, { bumpMap: TEX.noise, bumpScale: 1 });
  for (const y of [0.55, 1.15]) add(P, cached('w3shelf', () => new THREE.BoxGeometry(2.4, 0.06, 0.4)), wood, [0, y, -1.9]);
  for (const x of [-1.15, 1.15]) add(P, cached('w3post', () => new THREE.BoxGeometry(0.08, 1.6, 0.08)), wood, [x, 0.6, -1.75]);
  // potes vazios nas prateleiras
  const jarM = MAT.glass;
  for (const [x, y] of [[-0.8, 0.58], [-0.25, 0.58], [0.45, 0.58], [-0.55, 1.18], [0.2, 1.18], [0.8, 1.18]] as const) { add(P, cached('w3jar', () => new THREE.CylinderGeometry(0.13, 0.13, 0.3, 16)), jarM, [x, y + 0.15, -1.9], { cast: false }); add(P, cached('w3lid', () => new THREE.CylinderGeometry(0.14, 0.14, 0.04, 16)), MAT.red, [x, y + 0.32, -1.9]); }
  // um único farelinho
  add(P, cached('w3crumb1', () => new THREE.BoxGeometry(0.05, 0.03, 0.05)), MAT.sugar, [0.45, 0.62, -1.9]);
  // lamparina (vagalume num pote) e luz quente
  const lamp = sprite(TEX.glow, new THREE.Color(1.6, 1.2, 0.6), 0.8, 0.6); lamp.position.set(-1.6, 1.4, -1.2); P.add(lamp);
  const plight = new THREE.PointLight(0xffc880, 6, 9, 1.6); plight.position.set(-1.4, 1.6, 0.2); P.add(plight);
  const plight2 = new THREE.PointLight(0xffa0c8, 2.5, 8, 1.6); plight2.position.set(1.8, 1.2, 1.5); P.add(plight2);
  // Canela, a princesinha e as formiguinhas fracas
  const canela: Figure = buildCanela(); P.add(canela.root); canela.root.position.set(0.15, -0.2, 0.1); canela.root.scale.setScalar(2.0);
  const veilOnCanela = canela.head.children.find((o) => (o as THREE.Mesh).material === MAT.veil); if (veilOnCanela) veilOnCanela.visible = false;
  const ctx: Ctx = { time: 0, facing: 0.9, fx, nearAnt: () => 0, closest: () => Infinity, sfx: () => {}, liquid: () => false, air: () => false };
  const PA = group(P, [0, -0.2, 0]); // os atores usam colX/rowZ; este grupo é a "mesa" da despensa
  const prinE = fakeAnt('operaria', bx(1.0), bz(0.3)); prinE.state = 'grab';
  const princess = new AntActor(prinE, PA);
  princess.m.root.scale.setScalar(1.6);
  const crown = group(princess.m.head, [-0.02, 0.15, 0]);
  add(crown, cached('w2crown', () => new THREE.CylinderGeometry(0.07, 0.08, 0.05, 10, 1, true)), MAT.brass, [0, 0, 0]);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; add(crown, cached('w2cp', () => new THREE.ConeGeometry(0.02, 0.06, 6)), MAT.brass, [Math.cos(a) * 0.075, 0.05, Math.sin(a) * 0.075]); }
  const jar = group(princess.m.root, [0.32, 0.36, 0.05]);
  add(jar, cached('w3jarS', () => new THREE.CylinderGeometry(0.08, 0.08, 0.18, 14)), MAT.glass, [0, 0, 0], { cast: false });
  add(jar, cached('w3lidS', () => new THREE.CylinderGeometry(0.085, 0.085, 0.03, 14)), MAT.red, [0, 0.1, 0]);
  const tired = [[-1.4, 0.9, 0.4], [-0.9, 1.6, -0.6], [1.7, 1.1, 2.6], [2.2, 0.2, 2.2], [-1.9, -0.2, -0.3]].map(([x, z, ry]) => {
    const e = fakeAnt('operaria', bx(x), bz(z)); e.state = 'grab'; e.stun = 9;
    const act = new AntActor(e, PA); act.m.root.scale.setScalar(1.1); act.m.root.rotation.y = ry;
    return { e, act };
  });

  // ───────────── personagens da margem ─────────────
  const cravo: Figure = buildCravo(); A.add(cravo.root); cravo.root.scale.setScalar(1.6);
  const brows: THREE.Mesh[] = [];
  for (const s of [-1, 1]) brows.push(add(cravo.face.g, cached('w2brow', () => new THREE.CapsuleGeometry(0.0055, 0.024, 3, 6)), MAT.hairD, [s * 0.04, 0.044, 0.01], { cast: false }));
  const SW: { id: SweetId; off: number; dz: number; seat: [number, number] }[] = [
    { id: 'cupcake', off: 0.8, dz: -0.35, seat: [-0.5, -0.3] }, { id: 'algodao', off: 1.35, dz: 0.35, seat: [0.5, -0.32] },
    { id: 'churros', off: 1.9, dz: -0.15, seat: [-0.18, -0.48] }, { id: 'brigadeiro', off: 2.45, dz: 0.3, seat: [0.2, -0.5] },
  ];
  const sweets = SW.map((d) => { const s = fakeSweet(d.id, 0, 0); const a = new SweetActor(s, false, A); a.pop = 1; return { d, s, a }; });
  // Capitão Besourão no barco
  const capE = fakeAnt('besourao', bx(6), bz(-6)); capE.state = 'boss'; capE.capPhase = 'sail'; capE.hp = 100; capE.maxHp = 100;
  const capA = group(G, [0, LAKE + 0.12, 0]);
  const cap = new AntActor(capE, capA);
  const ball = buildCannonball(); ball.scale.setScalar(1.4); ball.visible = false; G.add(ball);
  // neblina
  const fogS: THREE.Sprite[] = [];
  for (let i = 0; i < 14; i++) { const s = sprite(TEX.glow, new THREE.Color(1.0, 0.85, 0.9), R(3, 5), 0); s.position.set(R(-1, 8), LAKE + R(0.3, 1.4), R(-8, -2)); (s.material as THREE.SpriteMaterial).blending = THREE.NormalBlending; G.add(s); fogS.push(s); }

  // ───────────── estado ao longo do tempo ─────────────
  const SHORE = -4.15; // borda do biscoito-ilha (x)
  const cravoX = (t: number) => pw(t, [[5, -8.6], [11, SHORE - 0.25]], E.inOut);
  const raftPos = (t: number) => {
    // sobe do chocolate perto da margem, encosta, e depois rema para a frente
    const x = pw(t, [[17, -2.7], [21, -3.35], [26, -3.35], [55, -3.0], [64, -0.6]], E.inOut);
    const z = pw(t, [[17, 1.2], [21, 0.9], [55, 0.9], [64, 0.2]]);
    return T2.set(x, LAKE, z);
  };

  function pose(t: number, dt: number) {
    ctx.time = t;
    const d = dt > 0 ? dt : 1e-4;
    // ── a jangada ──
    const rp = raftPos(t).clone();
    const rise = prog(t, 17.2, 18.6, E.outBack);
    raft.visible = t > 17;
    raft.position.set(rp.x, LAKE - 0.08 - (1 - rise) * 0.7 + Math.sin(t * 1.6) * 0.03, rp.z);
    raft.rotation.set(Math.sin(t * 1.3) * 0.03, 0.4 + Math.sin(t * 0.7) * 0.05 - bump(t, 18.6, 1.2) * 0.3, Math.sin(t * 1.1) * 0.03 + bump(t, 49.7, 0.8) * 0.12);
    faceTick(raftM.face, d, { happy: 1, lookX: t < 26 ? -0.8 : 0.6, sleep: bump(t, 19.6, 0.4) > 0.3 ? 0.9 : 0.15, scared: t > 49.6 && t < 51 ? 0.8 : 0 });
    raftM.p.ripple.visible = t > 17;
    oar.rotation.x = t > 55 ? Math.sin(t * 4) * 0.5 : 0;
    oar.visible = t > 26;
    // ── Cravo ──
    const onRaft = t > 23.2;
    let cx = cravoX(t), cy = DOCK, cz = 0.9 + Math.sin(cx * 0.6) * 0.15;
    if (onRaft) {
      raft.updateMatrixWorld(true);
      raft.localToWorld(T.set(0.0, 0.6, 0.3)); A.worldToLocal(T);
      cx = T.x; cy = T.y; cz = T.z;
    } else if (t > 22.4) {
      // o pulo para a rosquinha
      const u = prog(t, 22.4, 23.2, E.linear);
      raft.updateMatrixWorld(true); raft.localToWorld(T.set(0, 0.6, 0.3)); A.worldToLocal(T);
      cx = cravoX(22.4) + (T.x - cravoX(22.4)) * u; cy = DOCK + (T.y - DOCK) * u + Math.sin(u * Math.PI) * 0.7; cz = 0.9 + (T.z - 0.9) * u;
    }
    const walking = t > 5 && t < 11;
    cravo.root.position.set(cx, cy + (walking ? Math.abs(Math.sin(t * 9)) * 0.05 : 0), cz);
    const yaw = t < 11 ? 1.4 : t < 22 ? pw(t, [[11, 1.4], [12.5, 0.9], [17, 0.9], [18, 1.6], [21.5, 1.6]]) : t < 40 ? 1.2 : pw(t, [[40, 1.2], [45, 0.4], [52, 0.5], [55, 0.2]]);
    cravo.root.rotation.y = yaw;
    const sw = walking ? Math.sin(t * 9) * 0.5 : 0;
    cravo.arms[0].rotation.x = sw; cravo.arms[1].rotation.x = -sw;
    // pesca o sapatinho e abraça; ergue como bandeira no fim
    const reach = env(t, 24, 24.6, 25.3, 25.9);
    const hug = env(t, 25.9, 26.6, 28, 28.8);
    const raiseS = prog(t, 55.2, 56.4, E.outBack);
    cravo.arms[1].rotation.z = 0.5 - reach * 1.8 + hug * 0.9 + raiseS * 2.3;
    cravo.arms[0].rotation.z = -hug * 1.1;
    cravo.head.rotation.x = t > 11.5 && t < 17 ? 0.25 : 0;
    for (const [i, f] of cravo.feet.entries()) f.position.z = 0.02 + (walking ? Math.sin(t * 9 + i * Math.PI) * 0.05 : 0);
    const decided = t > 55;
    brows.forEach((b, i) => { b.rotation.z = Math.PI / 2 + (i ? 1 : -1) * (decided ? -0.35 : 0.2); });
    faceTick(cravo.face, d, { lookY: t > 11.5 && t < 17 ? -0.5 : 0, lookX: t > 44 && t < 52 ? 0.8 : 0, happy: hug, scared: (t > 13.2 && t < 15) || (t > 49.6 && t < 52) ? 0.8 : 0, angry: decided ? 0.5 : 0, sleep: t > 26.4 && t < 28.4 ? 0.85 : 0 });
    // ── o sapatinho ──
    if (t < 24.6) {
      shoe.position.set(-3.2 + Math.sin(t * 0.4) * 0.1, LAKE + 0.01 + Math.sin(t * 2.1) * 0.02, 2.0 - (t - 0) * 0.02);
      shoe.rotation.set(Math.sin(t * 1.7) * 0.1, t * 0.2, Math.sin(t * 1.3) * 0.1);
    } else {
      cravo.arms[1].updateMatrixWorld(true);
      cravo.arms[1].localToWorld(T.set(0.03, -0.2, 0.06)); A.worldToLocal(T);
      const chest = T2.copy(cravo.root.position).add(new V3(0.05, 0.42, 0.14));
      shoe.position.copy(hug > 0.01 && t < 30 ? T.lerp(chest, hug) : T);
      shoe.rotation.set(0, yaw + Math.PI / 2, t > 55.2 ? 0.5 + Math.sin(t * 5) * 0.2 : 0.2);
    }
    shoe.scale.setScalar(t > 24.6 ? (t > 55.2 ? 1.6 + prog(t, 55.2, 56.4) * 0.5 : 1.6) : 1.6);
    shoeGlow.material.opacity = 0.15 + bump(t, 12.4, 3) * 0.35 + bump(t, 55.5, 3) * 0.3;
    // ── doces: andam até a margem, pulam na jangada ──
    for (const [i, w] of sweets.entries()) {
      const delay = w.d.off * 0.5;
      const jumpAt = 22.0 + i * 0.35;
      let sx = cravoX(t - delay) - w.d.off * 0.55;
      let sy = DOCK, sz = 0.9 + w.d.dz;
      if (t > jumpAt) {
        raft.updateMatrixWorld(true);
        raft.localToWorld(T.set(w.d.seat[0], 0.6, w.d.seat[1])); A.worldToLocal(T);
        const u = prog(t, jumpAt, jumpAt + 0.8, E.linear);
        sx = sx + (T.x - sx) * u; sy = DOCK + (T.y - DOCK) * u + Math.sin(u * Math.PI) * 0.6; sz = sz + (T.z - sz) * u;
      }
      w.s.x = bx(sx); w.s.z = bz(sz);
      const moving = t - delay > 5 && t - delay < 11;
      w.s.y = sy + (moving && w.d.id !== 'brigadeiro' ? Math.abs(Math.sin(t * 8 + i)) * 0.1 : 0);
      w.s.scared = (t > 13.2 && t < 15) || (t > 49.6 && t < 52.5) ? 1 : 0;
      ctx.facing = moving ? 1.2 : t > 40 ? 0.7 : 0.9;
      w.a.update(d, ctx);
      w.a.m.root.position.y = w.s.y + bump(t, 49.7 + i * 0.1, 0.4) * 0.3;
      if (w.d.id === 'brigadeiro') w.a.m.p.ball.rotation.z = -sx * 2.2;
    }
    // ── despensa ──
    prinE.x = bx(pw(t, [[28, 1.4], [31, 0.9]])); prinE.z = bz(0.35);
    prinE.state = t > 28 && t < 31 ? 'walk' : 'grab';
    princess.update(d, ctx);
    princess.m.root.rotation.y = Math.PI + 0.35;
    jar.visible = t > 31;
    jar.rotation.z = t > 32 && t < 35 ? Math.sin(t * 6) * 0.3 : 0; // mostra o pote vazio (sacode: nada!)
    princess.m.head.rotation.z = t > 35 && t < 38 ? -0.3 : 0;
    for (const w of tired) { w.act.update(d, ctx); w.act.m.root.position.y = 0; }
    const sad = t < 37 ? 1 : 0;
    canela.head.rotation.x = sad * 0.15;
    canela.root.rotation.y = pw(t, [[28, 0.4], [32, 0.9], [36, 1.2], [37.5, 1.4]]);
    const hugC = env(t, 37.4, 38.4, 41, 41.5);
    canela.arms[1].rotation.z = -0.5 - hugC * 1.3;
    canela.arms[0].rotation.z = 0.5 + hugC * 0.6;
    faceTick(canela.face, d, { lookX: t > 31 && t < 37 ? 0.8 : 0, lookY: -0.4, happy: hugC, sleep: t > 33 && t < 37 ? 0.6 : hugC * 0.8, scared: t > 32.5 && t < 34 ? 0.5 : 0 });
    // ── neblina e o Capitão ──
    const fogA = env(t, 41.5, 43.5, 52, 55);
    for (const [i, s] of fogS.entries()) { s.material.opacity = fogA * 0.42; s.position.x += d * (0.15 + (i % 3) * 0.08); if (s.position.x > 9) s.position.x = -1; }
    capA.visible = t > 41.5;
    if (t > 41.5) {
      capE.x = bx(pw(t, [[41.5, 7.5], [47, 3.6], [64, 2.4]], E.inOut));
      capE.z = bz(pw(t, [[41.5, -5.5], [47, -3.6], [64, -2.6]]));
      if (t > 48.7 && t < 48.75) cap.onCannon();
      cap.update(d, ctx);
      cap.m.root.rotation.y = Math.PI + 0.75;
      cap.m.p.arm.rotation.z = t > 44 && t < 47.8 ? 0.9 : t < 49.4 ? -0.6 : 0.6 + Math.sin(t * 6) * 0.2;
    }
    // a bala de canhão: do canhão até ao lado da jangada
    const bu = prog(t, 48.7, 49.7, E.linear);
    ball.visible = t > 48.7 && t < 49.7;
    if (ball.visible) {
      cap.m.p.cannon.getWorldPosition(T);
      raft.getWorldPosition(T2); T2.x += 0.9; T2.z -= 0.6; T2.y = LAKE;
      ball.position.lerpVectors(T, T2, bu); ball.position.y += Math.sin(bu * Math.PI) * 2.0;
      ball.rotation.z += d * 8;
    }
  }

  // ───────────── planos ─────────────
  const S = (at: number, end: number, pos: V3L[], look: V3L[], o: Partial<Shot> = {}): Shot => ({ at, end, pos, look, ...o });
  const wp = (o: THREE.Object3D, dy = 0) => { o.getWorldPosition(T); T.y += dy; return T.clone(); };
  const shots: Shot[] = [
    // 1. céu cor-de-rosa → o lago
    S(0, 5, [[-6, 10, 16], [-8, 5, 10]], [[-20, 8, -40], [-6, 0.5, -6]], { fov: 40, ease: E.inOut }),
    // 2. chegam à margem
    S(5, 11.5, [[-10.6, 0.7, 4.2], [-7.6, 0.5, 4.0]], [[-8.2, -0.1, 0.9], [-4.8, -0.15, 0.9]], { fov: 34, focus: () => wp(cravo.root, 0.3), band: 0.24, blur: 2 }),
    // 3. o sapatinho boiando (ponto de vista do Cravo)
    S(11.5, 15.5, [[-4.8, 0.25, 1.5], [-4.6, 0.2, 1.6]], [[-3.2, LAKE, 2.0]], { fov: 28, focus: () => wp(shoe), band: 0.14, blur: 3 }),
    // 4. bolhas… a Rosquinha Boia sobe
    S(15.5, 22, [[-1.6, 0.6, 3.6], [-1.8, 0.5, 3.3]], [[-3.2, LAKE + 0.4, 1.0]], { fov: 32, focus: () => wp(raft, 0.4), band: 0.24, blur: 2.2 }),
    // 5. pulam na jangada; pesca e abraça o sapatinho
    S(22, 25, [[-5.6, 0.9, 3.4], [-5.2, 0.8, 3.2]], [[-3.6, 0.1, 0.9]], { fov: 34, focus: () => wp(raft, 0.5), band: 0.28, blur: 1.8 }),
    S(25, 28.5, [[-2.2, 1.1, 3.3], [-2.3, 1.05, 3.1]], [[-3.25, 0.75, 1.2]], { fov: 30, focus: () => wp(cravo.head), band: 0.12, blur: 3.2, sway: 0.004 }),
    // 6. a despensa vazia
    S(28.5, 33, [[63.2, 1.6, 64.2], [62.6, 1.4, 63.5]], [[60.2, 0.6, 59.4]], { fov: 36, focus: () => wp(canela.head), band: 0.3, blur: 1.8 }),
    S(33, 37, [[61.6, 0.9, 61.6], [61.4, 0.85, 61.3]], [[60.6, 0.5, 60.2]], { fov: 30, focus: () => wp(princess.m.head), band: 0.18, blur: 2.6, sway: 0.004 }),
    S(37, 41.5, [[61.2, 1.3, 62.6], [60.9, 1.2, 62.2]], [[60.3, 0.75, 60.1]], { fov: 30, focus: () => wp(canela.head), band: 0.16, blur: 2.6 }),
    // 7. neblina: o barco do Capitão surge
    S(41.5, 47, [[-1.2, 0.6, 1.4], [-0.6, 0.7, 0.6]], [[5.5, 0.6, -4.8], [3.8, 0.6, -3.8]], { fov: 32, focus: () => wp(cap.m.root, 0.8), band: 0.26, blur: 2 }),
    S(47, 48.7, [[2.0, 1.0, -1.4], [2.1, 1.0, -1.6]], [[3.5, 1.0, -3.6]], { fov: 28, focus: () => wp(cap.m.head), band: 0.16, blur: 2.6 }),
    // 8. o tiro! SPLASH
    S(48.7, 53, [[-6.2, 1.8, 4.4], [-5.9, 1.6, 4.1]], [[-2.4, 0.1, 0.3]], { fov: 36, focus: () => wp(raft, 0.5), band: 0.32, blur: 1.6 }),
    // 9. herói: o Cravo ergue o sapatinho; a rosquinha rema
    S(53, 64, [[-2.6, 0.85, 3.4], [-0.4, 1.0, 3.0]], [[-3.0, 0.7, 1.0], [-0.8, 0.7, 0.4]], { fov: [32, 36], focus: () => wp(cravo.root, 0.6), band: 0.3, blur: 1.6 }),
    S(64, 72, [[-3.2, 1.6, 5.2], [-2.6, 2.4, 6.2]], [[0.2, 0.3, -0.6], [1.2, 0.4, -1.6]], { fov: 38, band: 0.4, blur: 1.2 }),
  ];
  const cues: Cue[] = [
    { at: 0.3, run: (s) => mus(s, 'cine_lake', 1.2) },
    { at: 3.8, run: (s) => snd(s, 'choc_bubble', { vol: 0.6 }) },
    { at: 6, run: (s) => snd(s, 'tiny_steps', { vol: 0.5 }) },
    { at: 9, run: (s) => snd(s, 'tiny_steps', { vol: 0.45 }) },
    { at: 12.4, run: (s) => { snd(s, 'veil_find'); fx.sparkle(wp(shoe), undefined, 10, 0.3); } },
    { at: 13.3, run: (s) => snd(s, 'gasp', { vol: 0.55 }) },
    { at: 15.8, run: (s) => snd(s, 'choc_bubble', { vol: 0.8 }) },
    { at: 16.5, run: (s) => snd(s, 'choc_bubble', { vol: 0.8, pitch: 1.2 }) },
    { at: 17.3, run: (s) => { snd(s, 'splash'); fx.ring(wp(raft).setY(LAKE + 0.02), 0x8a5030, 3, 0.7, 0.6); fx.bits(wp(raft, 0.4), [0x6a361c, 0x8a4a28], 18, 2.2, 0.05, MAT.choc); } },
    { at: 18.8, run: (s) => snd(s, 'boia_place', { vol: 0.8 }) },
    { at: 19.6, run: (s) => { snd(s, 'sweet_happy', { pitch: 0.9 }); fx.hearts(wp(raft, 1.0), 3, 0.8); } },
    { at: 22.4, run: (s) => snd(s, 'whoosh', { vol: 0.4, pitch: 1.4 }) },
    { at: 23.2, run: (s) => snd(s, 'sweet_land', { vol: 0.7 }) },
    { at: 24.4, run: (s) => snd(s, 'splash', { vol: 0.4, pitch: 1.5 }) },
    { at: 26.2, run: (s) => { snd(s, 'heart_pop', { vol: 0.6 }); fx.hearts(wp(cravo.head, 0.15), 4, 0.6); } },
    { at: 28.5, run: (s) => mus(s, 'cine_sad', 1.4) },
    { at: 33.2, run: (s) => snd(s, 'ant_squeak', { vol: 0.45, pitch: 0.8 }) },
    { at: 37.6, run: (s) => { snd(s, 'heart_pop', { vol: 0.5 }); fx.hearts(wp(canela.head, 0.2), 4, 0.8); } },
    { at: 41.5, run: (s) => mus(s, 'cine_captain', 0.8) },
    { at: 45, run: (s) => snd(s, 'boss_roar', { vol: 0.7, pitch: 0.9 }) },
    { at: 48.7, run: (s) => { snd(s, 'cannon_fire'); fx.puff(wp(cap.m.p.cannon, 0.3), 0xffffff, 8, 0.8); } },
    { at: 49.7, run: (s) => { snd(s, 'cannon_hit'); snd(s, 'splash', { vol: 1 }); const p = wp(raft).add(new V3(0.9, 0, -0.6)); p.y = LAKE + 0.02; fx.ring(p, 0x8a5030, 3.5, 0.8, 0.7); fx.bits(p.clone().setY(LAKE + 0.4), [0x6a361c, 0x8a4a28], 26, 2.8, 0.06, MAT.choc); stage.kick(0.6); } },
    { at: 50.2, run: (s) => snd(s, 'gasp', { vol: 0.6 }) },
    { at: 55.4, run: (s) => { snd(s, 'title_reveal', { vol: 0.45 }); fx.sparkle(wp(shoe), new THREE.Color(1.6, 1.5, 1.2), 12, 0.4); } },
    { at: 56.5, run: (s) => mus(s, 'cine_lake', 2.0) },
    { at: 70.4, run: (s) => mus(s, null, 2.0) },
  ];

  try { await stage.renderer.compileAsync(scene, stage.camera); } catch { /* ok */ }

  const director = new Director(stage, root, {
    duration: 73,
    shots, cues,
    cards: [
      { at: 0.6, end: 4.6, title: 'Lago de Chocolate', sub: 'Entardecer' },
      { at: 65, end: 71.4, kicker: 'Capítulo 3', title: 'Lago de Chocolate' },
    ],
    black: [[0, 1], [0.8, 0], [28.2, 0], [28.5, 1], [28.8, 0], [41.2, 0], [41.5, 1], [41.8, 0], [71, 0], [72.6, 1]],
    bars: [[0, 0], [4.6, 0], [5.4, 1]],
    update: (t, dt) => { pose(t, dt); if (dt > 0) fx.update(dt); },
    reset: () => fx.clear(),
    onSkipStart: () => { try { audio.music(null, { fade: 0.6 }); } catch { /* sem áudio */ } },
    finish: () => { fx.clear(); plight.dispose(); plight2.dispose(); G.removeFromParent(); restore(); },
  });
  stage.camMode = 'free';
  stage.world.visible = false;
  if (import.meta.env.DEV) (window as unknown as { __cine?: unknown }).__cine = { seek: (t: number) => director.seek(t), pause: (p = true) => { director.paused = p; }, get t() { return director.t; }, skip: () => director.skip() };
  await director.run();
  if (import.meta.env.DEV) delete (window as unknown as { __cine?: unknown }).__cine;
}
