/**
 * Cutscene do Mundo 8 · Formigueiro Real (sem palavras).
 *
 *  1. O grande salão debaixo da terra: lanternas de gota de mel, raízes, estandartes vermelhos.
 *  2. O Cravo e os doces saem de um túnel, na ponta dos pés.
 *  3. Dois guardas reais vêm marchando! Os doces congelam de medo… mas um Olho de Sogra, que
 *     estava sentado numa pedrinha, encara os guardas — e eles ficam paralisados de vergonha.
 *     A turma passa de fininho. Novo amigo!
 *  4. Lá em cima, na salinha, a princesinha entra correndo e pulando: “ele chegou!”. A Canela
 *     junta as mãos e se enche de corações.
 *  5. No trono de torrões, a Rainha Formiga ergue o cetro: os guardas batem as lanças no chão.
 *  6. O Cravo ergue o braço, decidido. Capítulo 8.
 */
import * as THREE from 'three';
import { audio } from '../../audio';
import type { AntKind, SweetId } from '../../data/defs';
import type { AntE, SweetE } from '../../sim/battle';
import type { Stage } from '../../view/stage';
import { Fx } from '../../view/fx';
import { add, cached, faceTick, group, MAT, std, TEX, V3 } from '../../view/kit';
import { buildCanela, buildCravo, type Figure } from '../../view/models';
import { AntActor, SweetActor, type Ctx } from '../../view/actors';
import { bump, Director, E, env, prog, pw, snapshotStage, type Cue, type Shot, type V3L } from '../cutscene';

const G0 = -0.6;
type SfxId = Parameters<typeof audio.sfx>[0];
type MusicId = Parameters<typeof audio.music>[0];
const snd = (silent: boolean, id: string, o?: { vol?: number; pan?: number; pitch?: number }) => { if (!silent) try { audio.sfx(id as SfxId, o); } catch { /* sem áudio */ } };
const mus = (silent: boolean, id: string | null, fade = 1.5) => { if (!silent) try { audio.music(id as MusicId, { fade }); } catch { /* sem áudio */ } };

export function fakeSweet(type: SweetId, x: number, z: number): SweetE {
  return { id: Math.floor(Math.random() * 1e9), type, row: Math.round(z), col: Math.round(x), x, y: 0, z, state: 'idle', cd: 9, t: 0, grabbers: [], liftT: 0, dizzy: 0, hits: 0, hitIds: new Set(), fromX: x, fromY: 0, retT: 0, vx: 0, blast: 0, scared: 0, born: 0, trail0: x, boia: false };
}
export function fakeAnt(kind: AntKind, x: number, z: number): AntE {
  return {
    id: Math.floor(Math.random() * 1e9), kind, row: Math.round(z), x, z, y: 0, hp: 10, maxHp: 10, cap: 0, state: 'walk', t: 0, slow: 0, stun: 0, grab: null, slice: null, slot: 0,
    deadT: 0, vy: 0, vx: 0, spin: 0, wait: 0, lastHit: 0, skip: 0, turned: new Set(), jumped: false, hopT: 0, hopFrom: 0, pushCd: 0, crumbed: new Set(), dodgeCd: 0,
    lagPhase: 'crawl', lagT: 0, flyCd: 9, pollenCd: 9, capPhase: 'sail', capT: 0, cannonCd: 9, summonCd: 9, sticky: 0, ballHits: 0,
    bossPhase: 'walk', bossT: 0, slamCd: 9, whistleCd: 9, angry: false, flickT: 0, shield: false,
  };
}
export const bx = (wx: number) => wx + 4, bz = (wz: number) => wz + 2;

/** boca de túnel de terra (um arco baixo com escuro dentro) */
export function tunnelArch(parent: THREE.Object3D, x: number, z: number, ry: number, s = 1) {
  const g = group(parent, [x, G0, z]); g.rotation.y = ry; g.scale.setScalar(s);
  const dirt = std(0x7a4a2a, 0.95, { bumpMap: TEX.noise, bumpScale: 3 });
  add(g, cached('w8archR', () => new THREE.TorusGeometry(1.0, 0.32, 10, 24, Math.PI)), dirt, [0, 0, 0]);
  add(g, cached('w8archH', () => new THREE.CircleGeometry(1.0, 24, 0, Math.PI)), new THREE.MeshBasicMaterial({ color: 0x140804 }), [0, 0, -0.05], { cast: false });
  add(g, cached('w8archM', () => new THREE.SphereGeometry(1.5, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2)), dirt, [0, -0.1, -0.9], { s: [1.1, 0.95, 0.7] });
  return g;
}
/** a coroinha da princesa */
export function princessCrown(head: THREE.Object3D) {
  const crown = group(head, [-0.02, 0.15, 0]);
  add(crown, cached('w2crown', () => new THREE.CylinderGeometry(0.07, 0.08, 0.05, 10, 1, true)), MAT.brass, [0, 0, 0]);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; add(crown, cached('w2cp', () => new THREE.ConeGeometry(0.02, 0.06, 6)), MAT.brass, [Math.cos(a) * 0.075, 0.05, Math.sin(a) * 0.075]); }
  return crown;
}

export async function playWorld8(stage: Stage, root: HTMLElement): Promise<void> {
  const restore = snapshotStage(stage);
  stage.setWorld(8);
  const scene = stage.scene;
  const G = new THREE.Group(); G.name = 'world8';
  scene.add(G);
  const fx = new Fx(G);
  const T = new V3();
  const A = group(G, [0, 0, 0]);

  // ───────────── o túnel de entrada e a pedrinha do Olho de Sogra ─────────────
  const pathZ = (x: number) => 3.7 + Math.sin(x * 0.4) * 0.15;
  tunnelArch(A, -12.6, 3.6, 1.35, 1.1);
  const rockAt = new V3(-4.4, G0, 2.9);
  add(A, cached('w8rock', () => new THREE.DodecahedronGeometry(0.32, 0)), std(0x9a7050, 0.9, { bumpMap: TEX.noise, bumpScale: 3 }), [rockAt.x, G0 + 0.12, rockAt.z], { s: [1.3, 0.6, 1.1] });

  // ───────────── a salinha da Canela (longe) ─────────────
  const P = group(G, [60, 0, 60]);
  const dirt = std(0x6a4a3a, 0.95, { bumpMap: TEX.noise, bumpScale: 3, side: THREE.BackSide });
  add(P, new THREE.SphereGeometry(5, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2), dirt, [0, -0.2, 0], { s: [1, 0.7, 1], cast: false });
  add(P, new THREE.CircleGeometry(5, 32), std(0x7a5a3a, 0.95, { bumpMap: TEX.noise, bumpScale: 2 }), [0, -0.2, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  // caminha de pétalas e uma janelinha redonda com grade de alcaçuz
  add(P, cached('w8bed', () => new THREE.CylinderGeometry(0.9, 0.95, 0.25, 24)), std(0xffb8d0, 0.8), [1.6, -0.08, -2.0]);
  const win = group(P, [-0.6, 1.5, -3.4]);
  add(win, cached('w8win', () => new THREE.CircleGeometry(0.6, 24)), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.2, 0.7) }), [0, 0, 0], { cast: false });
  for (let i = -2; i <= 2; i++) add(win, cached('w8bar', () => new THREE.CylinderGeometry(0.03, 0.03, 1.2, 8)), std(0x2a0a14, 0.5), [i * 0.22, 0, 0.04], { s: [1, 1 - Math.abs(i) * 0.15, 1] });
  const plight = new THREE.PointLight(0xfff0d0, 5, 9, 1.6); plight.position.set(0, 1.8, -1.0); P.add(plight);
  const canela: Figure = buildCanela(); P.add(canela.root); canela.root.position.set(-0.6, -0.2, -2.6); canela.root.scale.setScalar(2.0);
  const veilOnCanela = canela.head.children.find((o) => (o as THREE.Mesh).material === MAT.veil); if (veilOnCanela) veilOnCanela.visible = false;
  const near = { v: Infinity };
  const ctx: Ctx = { time: 0, facing: 0.9, fx, nearAnt: () => 0, closest: () => near.v, sfx: () => {}, liquid: () => false, air: () => false };
  const PA = group(P, [0, -0.2, 0]);
  const prinE = fakeAnt('operaria', bx(2.6), bz(-0.6));
  const princess = new AntActor(prinE, PA);
  princess.m.root.scale.setScalar(1.6);
  princessCrown(princess.m.head);

  // ───────────── personagens do salão ─────────────
  const SA = group(A, [0, G0, 0]);
  const cravo: Figure = buildCravo(); SA.add(cravo.root); cravo.root.scale.setScalar(1.5);
  const SW: { id: SweetId; off: number; dz: number }[] = [
    { id: 'cupcake', off: 0.85, dz: -0.35 }, { id: 'algodao', off: 1.45, dz: 0.35 }, { id: 'wafer', off: 2.05, dz: -0.1 }, { id: 'macaron', off: 2.6, dz: 0.3 },
  ];
  const sweets = SW.map((d) => { const s = fakeSweet(d.id, 0, 0); const a = new SweetActor(s, false, SA); a.pop = 1; return { d, s, a }; });
  const olS = fakeSweet('olhoSogra', bx(rockAt.x), bz(rockAt.z));
  const olho = new SweetActor(olS, false, SA); olho.pop = 1;
  const guards = [0, 1].map((i) => { const e = fakeAnt('guarda', bx(4 + i), bz(2.7 + i * 0.3)); return { e, a: new AntActor(e, SA), i }; });
  // a Rainha diante do trono, com a guarda real em fila
  const TH = new V3(12, G0, -7);
  const QA = group(A, [0, G0, 0]);
  const qE = fakeAnt('rainha', bx(TH.x - 0.8), bz(TH.z + 1.0)); qE.state = 'boss';
  const queen = new AntActor(qE, QA);
  const QP = new V3(TH.x - 0.8, 0, TH.z + 1.0), QF = new V3(-0.35, 0, 0.94), QS = new V3(0.94, 0, 0.35);
  const royalAt = (i: number) => QP.clone().addScaledVector(QF, 1.4 + Math.floor(i / 2) * 1.1).addScaledVector(QS, i % 2 ? 1.0 : -1.0);
  const royal = [0, 1, 2, 3].map((i) => { const p = royalAt(i); const e = fakeAnt('guarda', bx(p.x), bz(p.z)); e.state = 'walk'; return { e, a: new AntActor(e, QA), i }; });

  // ───────────── estado ao longo do tempo ─────────────
  const cravoX = (t: number) => pw(t, [[6, -12.6], [12.5, -6.6], [18.4, -6.6], [23, -1.2], [50, -1.2], [53, -0.4]], E.inOut);
  let prevT = 0;
  function pose(t: number, dt: number) {
    ctx.time = t;
    const d = dt > 0 ? dt : 1e-4;
    // ── Cravo ──
    const cx = cravoX(t);
    const walking = (t > 6 && t < 12.5) || (t > 18.4 && t < 23) || (t > 50 && t < 53);
    const tiptoe = t > 18.4 && t < 23;
    cravo.root.position.set(cx, walking ? Math.abs(Math.sin(t * (tiptoe ? 6 : 8))) * (tiptoe ? 0.08 : 0.05) : 0, pathZ(cx));
    const yaw = t < 12.5 ? 1.5 : t < 18.4 ? pw(t, [[12.5, 1.5], [13.4, 0.9], [17.8, 0.9], [18.4, 1.5]]) : t < 50 ? pw(t, [[18.4, 1.5], [23, 1.5], [24, 0.6], [48, 0.6], [49, 1.2]]) : 1.2;
    cravo.root.rotation.y = yaw;
    const sw = walking ? Math.sin(t * 8) * (tiptoe ? 0.25 : 0.5) : 0;
    cravo.arms[0].rotation.x = sw; cravo.arms[1].rotation.x = -sw;
    const raise = prog(t, 54.6, 55.6, E.outBack);
    cravo.arms[1].rotation.z = 0.5 + raise * 2.3 - env(t, 13, 13.4, 16.6, 17.2) * 0.9;
    cravo.arms[0].rotation.z = -env(t, 13, 13.4, 16.6, 17.2) * 0.9;
    for (const [i, f] of cravo.feet.entries()) f.position.z = 0.02 + (walking ? Math.sin(t * 8 + i * Math.PI) * 0.05 : 0);
    const scare = env(t, 13.2, 13.6, 16.4, 17);
    faceTick(cravo.face, d, { scared: scare, happy: env(t, 17.2, 17.8, 21, 22) + env(t, 22.6, 23.2, 25, 26) + env(t, 54.4, 55, 60, 61), angry: env(t, 47, 48, 53, 54) * 0.6, lookX: t > 13 && t < 17 ? 0.6 : 0 });
    // ── doces ──
    for (const [i, w] of sweets.entries()) {
      const delay = w.d.off * 0.5;
      const sx = cravoX(t - delay) - w.d.off;
      const tt = t - delay;
      const moving = (tt > 6 && tt < 12.5) || (tt > 18.4 && tt < 23) || (tt > 50 && tt < 53);
      w.s.x = bx(sx); w.s.z = bz(pathZ(sx) + w.d.dz);
      w.s.y = moving ? Math.abs(Math.sin(t * 8 + i)) * 0.08 : 0;
      w.s.scared = scare;
      ctx.facing = moving ? 1.3 : t > 23 ? 0.7 : 0.9;
      w.a.update(d, ctx);
      w.a.m.root.position.y += bump(t, 13.3 + i * 0.08, 0.4) * 0.25 + bump(t, 22.8 + i * 0.1, 0.35) * 0.2 + bump(t, 55 + i * 0.1, 0.4) * 0.25;
    }
    // ── os guardas marcham; o Olho de Sogra encara; eles ficam paralisados ──
    for (const g of guards) {
      const gx = pw(t, [[11, 3.8 + g.i * 1.0], [16.2, -3.0 + g.i * 1.0]]);
      g.e.x = bx(gx); g.e.z = bz(2.5 + g.i * 0.35); g.e.row = g.e.z;
      g.e.stun = t > 16.4 && t < 30 ? 2 : 0;
      g.e.state = t > 16.4 ? 'walk' : 'walk';
      g.a.update(d, ctx);
      g.a.m.root.visible = t > 10 && t < 32;
      if (t > 16.4 && t < 30) g.a.m.root.rotation.z = Math.sin(t * 9 + g.i) * 0.03;
    }
    near.v = t > 14 && t < 22 ? 2 : Infinity;
    const ox = pw(t, [[21.6, rockAt.x], [23.4, -2.6]], E.out);
    olS.x = bx(t < 21.6 ? rockAt.x : t < 50 ? ox : cravoX(t - 1.6) - 1.6);
    olS.z = bz(t < 21.6 ? rockAt.z : pathZ(olS.x - 4) + 0.55);
    olS.y = (t < 21.6 ? 0.14 : 0) + (t > 21.6 && t < 23.4 ? Math.abs(Math.sin(t * 10)) * 0.2 : 0) + bump(t, 55.2, 0.4) * 0.25;
    if (dt > 0 && t >= 16.2 && prevT < 16.2) olho.onGlare();
    olho.update(d, { ...ctx, facing: t < 21.6 ? -0.2 : 1.0 });
    // ── a princesinha conta a novidade para a Canela ──
    prinE.x = bx(pw(t, [[27.4, 2.6], [29.2, -1.7]], E.out)); prinE.z = bz(pw(t, [[27.4, -0.6], [29.2, -1.7]], E.out));
    prinE.state = t > 27.4 && t < 29.2 ? 'walk' : 'grab';
    princess.update(d, ctx);
    princess.m.root.position.y = Math.abs(Math.sin(t * 7)) * 0.2 * env(t, 29.2, 29.4, 33, 33.4);
    princess.m.root.rotation.y = t < 29.2 ? 0.1 : 0.8 + Math.sin(t * 5) * 0.2;
    canela.root.rotation.y = pw(t, [[26, 0.3], [28.6, 0.3], [29.4, -0.3]]);
    const clasp = env(t, 30.2, 30.8, 35.6, 36.4);
    canela.arms[0].rotation.z = -clasp * 1.3; canela.arms[1].rotation.z = clasp * 1.3;
    canela.arms[0].rotation.x = canela.arms[1].rotation.x = -clasp * 0.9;
    canela.body.rotation.z = Math.sin(t * 3) * 0.06 * clasp;
    faceTick(canela.face, d, { happy: 0.3 + clasp, lookY: t < 28.6 ? 0.5 : -0.2, sleep: t < 28 ? 0.4 : 0, lookX: t > 29 ? 0.5 : 0 });
    // ── a Rainha ergue o cetro; a guarda bate as lanças ──
    qE.x = bx(TH.x - 0.8 + Math.sin(t * 0.5) * 0.05); qE.z = bz(TH.z + 1.0); qE.row = qE.z;
    if (dt > 0 && ((t >= 41.4 && prevT < 41.4) || (t >= 44.2 && prevT < 44.2))) queen.cannonT = 0;
    if (t < 39) queen.cannonT = 9;
    queen.update(d, ctx);
    queen.m.root.rotation.y = -1.93; // de frente para o salão
    for (const g of royal) {
      const rp = royalAt(g.i); g.e.x = bx(rp.x); g.e.z = bz(rp.z);
      g.a.update(d, ctx);
      g.a.m.root.rotation.y = g.i % 2 ? 2.78 : -0.36; // frente a frente, dos dois lados do corredor
      g.a.m.root.position.y = (bump(t, 42.1 + g.i * 0.05, 0.3) + bump(t, 44.9 + g.i * 0.05, 0.3)) * 0.12;
    }
    prevT = t;
  }

  // ───────────── planos ─────────────
  const S = (at: number, end: number, pos: V3L[], look: V3L[], o: Partial<Shot> = {}): Shot => ({ at, end, pos, look, ...o });
  const wp = (o: THREE.Object3D, dy = 0) => { o.getWorldPosition(T); T.y += dy; return T.clone(); };
  const shots: Shot[] = [
    S(0, 6, [[-2, 7.5, 16], [-4, 4.2, 12]], [[4, 4, -12], [0, 1, -4]], { fov: 46, ease: E.inOut }),
    S(6, 12.6, [[-8.4, 0.9, 7.4], [-7.0, 0.8, 7.2]], [[-12, G0 + 0.6, 3.6], [-8.6, G0 + 0.4, 3.6]], { fov: 36, focus: () => wp(cravo.root, 0.3), band: 0.26, blur: 1.8 }),
    S(12.6, 16, [[-8.4, 0.4, 6.0], [-8.3, 0.35, 5.8]], [[-3.0, G0 + 0.5, 2.8], [-4.2, G0 + 0.5, 2.8]], { fov: 34, focus: () => wp(guards[0].a.m.root, 0.4), band: 0.3, blur: 1.6 }),
    S(16, 18.6, [[-5.0, -0.2, 4.4], [-5.1, -0.25, 4.3]], [[-4.4, G0 + 0.3, 2.9]], { fov: 28, focus: () => wp(olho.m.root, 0.3), band: 0.18, blur: 2.6 }),
    S(18.6, 23.4, [[-3.4, 0.6, 7.2], [-2.2, 0.5, 6.6]], [[-4.6, G0 + 0.4, 3.2], [-2.2, G0 + 0.4, 3.2]], { fov: 36, focus: () => wp(cravo.root, 0.4), band: 0.3, blur: 1.6 }),
    S(23.4, 26, [[-0.2, 0.2, 5.6], [-0.3, 0.15, 5.4]], [[-1.4, G0 + 0.6, 3.6]], { fov: 30, focus: () => wp(cravo.head), band: 0.18, blur: 2.6 }),
    S(26, 31, [[61.8, 0.9, 60.6], [61.5, 0.8, 60.4]], [[59.6, 0.6, 57.6], [60.0, 0.5, 57.8]], { fov: 34, focus: () => wp(canela.head), band: 0.3, blur: 1.6 }),
    S(31, 37, [[61.5, 0.6, 60.0], [61.4, 0.6, 59.9]], [[59.8, 0.5, 57.6]], { fov: 34, focus: () => wp(canela.head), band: 0.3, blur: 1.6 }),
    S(37, 43.4, [[8.8, 1.7, -0.6], [9.8, 1.0, -2.2]], [[11.1, 0.2, -6.0], [11.2, 0.4, -6.0]], { fov: 38, focus: () => wp(queen.m.root, 0.8), band: 0.4, blur: 1.4 }),
    S(43.4, 47.2, [[10.5, 0.2, -3.8], [10.55, 0.2, -3.9]], [[11.2, 0.38, -6.0]], { fov: 34, focus: () => wp(queen.m.head), band: 0.3, blur: 1.6 }),
    S(47.2, 53.6, [[-1.0, 0.0, 6.6], [-0.4, 0.2, 7.2]], [[-1.0, G0 + 0.6, 3.6], [0.0, G0 + 0.6, 3.4]], { fov: 36, focus: () => wp(cravo.root, 0.6), band: 0.3, blur: 1.6 }),
    S(53.6, 58, [[0.9, 0.2, 6.2], [1.1, 0.3, 6.4]], [[-0.4, G0 + 0.8, 3.6]], { fov: [32, 36], focus: () => wp(cravo.root, 0.6), band: 0.3, blur: 1.6 }),
    S(58, 65, [[-4, 1.2, 9.6], [-5, 2.6, 11.4]], [[3, 0.2, -2], [6, 0.6, -5]], { fov: 40, band: 0.4, blur: 1.2 }),
  ];
  const cues: Cue[] = [
    { at: 0.3, run: (s) => mus(s, 'cine_anthill', 1.2) },
    { at: 6.4, run: (s) => snd(s, 'tunnel_out', { vol: 0.6 }) },
    { at: 7.4, run: (s) => snd(s, 'tiny_steps', { vol: 0.45 }) },
    { at: 11.4, run: (s) => snd(s, 'stomp', { vol: 0.25 }) },
    { at: 12.4, run: (s) => snd(s, 'stomp', { vol: 0.3 }) },
    { at: 13.3, run: (s) => snd(s, 'gasp', { vol: 0.6 }) },
    { at: 16.2, run: (s) => { snd(s, 'glare'); fx.flash(wp(olho.m.root, 0.4), new THREE.Color(1.6, 1.2, 2.0), 1.4); } },
    { at: 16.6, run: () => { for (const g of guards) fx.sparkle(wp(g.a.m.head, 0.15), new THREE.Color(2.4, 1.2, 1.6), 6, 0.2); } },
    { at: 19, run: (s) => snd(s, 'tiny_steps', { vol: 0.3 }) },
    { at: 23.0, run: (s) => { snd(s, 'heart_pop', { vol: 0.6 }); fx.hearts(wp(olho.m.root, 0.6), 4, 0.6); } },
    { at: 29.4, run: (s) => snd(s, 'sparkle', { vol: 0.5 }) },
    { at: 30.8, run: (s) => { snd(s, 'heart_pop', { vol: 0.7 }); fx.hearts(wp(canela.head, 0.2), 6, 0.8); } },
    { at: 33, run: () => fx.hearts(wp(canela.head, 0.2), 4, 0.7) },
    { at: 37, run: (s) => mus(s, 'cine_rainha', 1.0) },
    { at: 39.4, run: (s) => snd(s, 'rainha_laugh') },
    { at: 41.4, run: (s) => snd(s, 'royal_decree') },
    { at: 42.1, run: (s) => { snd(s, 'stomp', { vol: 0.6 }); stage.kick(0.3); } },
    { at: 44.9, run: (s) => { snd(s, 'stomp', { vol: 0.7 }); stage.kick(0.4); } },
    { at: 55, run: (s) => { snd(s, 'title_reveal', { vol: 0.45 }); fx.sparkle(wp(cravo.head, 0.4), new THREE.Color(2.4, 1.8, 2.2), 14, 0.4); } },
    { at: 55.4, run: (s) => mus(s, 'cine_anthill', 2.0) },
    { at: 63.5, run: (s) => mus(s, null, 2.0) },
  ];

  try { await stage.renderer.compileAsync(scene, stage.camera); } catch { /* ok */ }

  const director = new Director(stage, root, {
    duration: 66,
    shots, cues,
    cards: [
      { at: 0.6, end: 5.4, title: 'Formigueiro Real', sub: 'Debaixo da terra' },
      { at: 59, end: 64.5, kicker: 'Capítulo 8', title: 'Formigueiro Real' },
    ],
    black: [[0, 1], [0.8, 0], [25.7, 0], [26, 1], [26.3, 0], [36.7, 0], [37, 1], [37.3, 0], [64, 0], [65.6, 1]],
    bars: [[0, 0], [5.6, 0], [6.4, 1]],
    update: (t, dt) => { pose(t, dt); if (dt > 0) fx.update(dt); },
    reset: () => { fx.clear(); prevT = 0; },
    onSkipStart: () => { try { audio.music(null, { fade: 0.6 }); } catch { /* sem áudio */ } },
    finish: () => { fx.clear(); plight.dispose(); G.removeFromParent(); restore(); },
  });
  stage.camMode = 'free';
  stage.world.visible = false;
  if (import.meta.env.DEV) (window as unknown as { __cine?: unknown }).__cine = { seek: (t: number) => director.seek(t), pause: (p = true) => { director.paused = p; }, get t() { return director.t; }, skip: () => director.skip() };
  await director.run();
  if (import.meta.env.DEV) delete (window as unknown as { __cine?: unknown }).__cine;
}
