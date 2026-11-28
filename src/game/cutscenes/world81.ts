/**
 * Cutscene do Mundo Secreto III · O Banquete Proibido (sem palavras).
 *
 *  1. O salão de festas: lustres de cristal, cortinas roxas, mesas cheias de bolos.
 *  2. O Cravo e a Canela entram de mãos dadas com os doces, de boca aberta com tanta comida.
 *  3. No meio do salão, uma mesa giratória com bolos lindos. A Canela suspira, os doces ficam com água
 *     na boca (corações).
 *  4. Uma Trufa de monóculo se aproxima e faz uma reverência: novo amigo!
 *  5. Fanfarra! O Rei Escaravelho entra com dois garçons, bate o garfo na mesa e ela gira, gira…
 *     ele dá uma risada pomposa e aponta: o banquete é dele.
 *  6. Os garçons avançam; o Cravo e a Canela dão as mãos e encaram o Rei. Mundo Secreto III.
 */
import * as THREE from 'three';
import { audio } from '../../audio';
import type { SweetId } from '../../data/defs';
import type { Stage } from '../../view/stage';
import { Fx } from '../../view/fx';
import { add, cached, faceTick, glossy, group, MAT, std, V3 } from '../../view/kit';
import { buildCanela, buildCravo, type Figure } from '../../view/models';
import { AntActor, SweetActor, type Ctx } from '../../view/actors';
import { bump, Director, E, env, prog, pw, snapshotStage, type Cue, type Shot, type V3L } from '../cutscene';
import { bx, bz, fakeAnt, fakeSweet } from './world8';

const G0 = -0.6;
type SfxId = Parameters<typeof audio.sfx>[0];
type MusicId = Parameters<typeof audio.music>[0];
const snd = (silent: boolean, id: string, o?: { vol?: number; pan?: number; pitch?: number }) => { if (!silent) try { audio.sfx(id as SfxId, o); } catch { /* sem áudio */ } };
const mus = (silent: boolean, id: string | null, fade = 1.5) => { if (!silent) try { audio.music(id as MusicId, { fade }); } catch { /* sem áudio */ } };
const antYaw = (dx: number, dz: number) => Math.atan2(-dz, dx);

export async function playWorld81(stage: Stage, root: HTMLElement): Promise<void> {
  const restore = snapshotStage(stage);
  stage.setWorld(81);
  const scene = stage.scene;
  const G = new THREE.Group(); G.name = 'world81';
  scene.add(G);
  const fx = new Fx(G);
  const T = new V3();
  const A = group(G, [0, 0, 0]);
  const ctx: Ctx = { time: 0, facing: 0.9, fx, nearAnt: () => 0, closest: () => Infinity, sfx: () => {}, liquid: () => false, air: () => false };

  // ───────────── a mesa giratória do meio do salão ─────────────
  const TB = new V3(2.4, G0, -1.4);
  const table = group(A, [TB.x, TB.y, TB.z]);
  add(table, cached('lzLeg', () => new THREE.CylinderGeometry(0.25, 0.5, 0.8, 16)), glossy(0xffd040, 0.2, 1, { metalness: 0.6 }), [0, 0.4, 0]);
  add(table, cached('lzBase', () => new THREE.CylinderGeometry(1.8, 1.8, 0.12, 40)), std(0xfff4f8, 0.8), [0, 0.86, 0]);
  const top = group(table, [0, 0.95, 0]);
  add(top, cached('lzTop', () => new THREE.CylinderGeometry(1.5, 1.5, 0.08, 40)), glossy(0x8a4a2a, 0.4, 0.6), [0, 0, 0]);
  add(top, cached('lzRim', () => new THREE.TorusGeometry(1.5, 0.05, 8, 40)), glossy(0xffd040, 0.2, 1, { metalness: 0.6 }), [0, 0.04, 0], { r: [Math.PI / 2, 0, 0], cast: false });
  const tops: SweetId[] = ['boloNoivos', 'pave', 'manjar', 'sonho'];
  const TA = group(top, [0, 0.04, 0]);
  const deco = tops.map((id, i) => { const a = (i / 4) * Math.PI * 2; const s = fakeSweet(id, 4 + Math.cos(a) * 0.95, 2 + Math.sin(a) * 0.95); const act = new SweetActor(s, false, TA); act.pop = 1; return { s, act, a }; });

  // ───────────── personagens ─────────────
  const SA = group(A, [0, G0, 0]);
  const cravo: Figure = buildCravo(); SA.add(cravo.root); cravo.root.scale.setScalar(1.5);
  const canela: Figure = buildCanela(); SA.add(canela.root); canela.root.scale.setScalar(1.5);
  const veil = canela.head.children.find((o) => (o as THREE.Mesh).material === MAT.veil) as THREE.Mesh | undefined;
  if (veil) { const vm = (veil.material as THREE.MeshPhysicalMaterial).clone(); vm.opacity = 0.45; veil.material = vm; }
  const SW: { id: SweetId; off: number; dz: number }[] = [
    { id: 'cupcake', off: 0.9, dz: 0.5 }, { id: 'balaDeCoco', off: 1.5, dz: -0.2 }, { id: 'confete', off: 2.1, dz: 0.4 },
  ];
  const sweets = SW.map((d) => { const s = fakeSweet(d.id, 0, 0); const a = new SweetActor(s, false, SA); a.pop = 1; return { d, s, a }; });
  const tfS = fakeSweet('trufa', bx(1.2), bz(4.8));
  const tf = new SweetActor(tfS, false, SA); tf.pop = 1;
  const KA = group(A, [0, G0, 0]);
  const kE = fakeAnt('escaravelho', bx(9), bz(-1.4)); kE.state = 'boss';
  const king = new AntActor(kE, KA);
  king.m.root.scale.setScalar(0.85);
  const waiters = [0, 1].map((i) => { const e = fakeAnt('garcom', bx(9.5), bz(-2.6 + i * 2.4)); return { e, a: new AntActor(e, SA), i }; });

  // ───────────── estado ao longo do tempo ─────────────
  const PZ = 3.6;
  const cravoX = (t: number) => pw(t, [[5.8, -11], [13, -2.6], [49, -2.6], [51, -1.8]], E.inOut);
  let spinA = 0, prevT = 0;
  function pose(t: number, dt: number) {
    ctx.time = t;
    const d = dt > 0 ? dt : 1e-4;
    // ── a mesa gira (devagar; depois da batida do Rei, rodopia) ──
    const whirl = env(t, 36.2, 36.8, 40, 41.5);
    spinA += d * (0.15 + whirl * 5);
    top.rotation.y = spinA;
    for (const D of deco) { D.act.update(d, { ...ctx, facing: 0.4 }); D.act.m.root.position.set(Math.cos(D.a) * 0.95, 0, Math.sin(D.a) * 0.95); D.act.m.root.scale.setScalar(0.75); }
    // ── o Cravo e a Canela ──
    const cx = cravoX(t);
    const walking = (t > 5.8 && t < 13) || (t > 49 && t < 51);
    cravo.root.position.set(cx, walking ? Math.abs(Math.sin(t * 8)) * 0.05 : 0, PZ);
    canela.root.position.set(cx + 0.05, walking ? Math.abs(Math.sin(t * 8 + 1)) * 0.05 : 0, PZ - 0.55);
    const look = t < 13 ? 1.5 : t < 20 ? pw(t, [[13, 1.5], [14, 2.6]]) : t < 27 ? pw(t, [[20, 2.6], [21, 1.0]]) : t < 47 ? pw(t, [[27, 1.0], [28, 2.2]]) : t < 51 ? 1.5 : pw(t, [[51, 1.5], [52, 1.9]]);
    cravo.root.rotation.y = look; canela.root.rotation.y = look + (t > 47 && t < 49.6 ? -0.9 : 0);
    if (t > 47 && t < 49.6) cravo.root.rotation.y = look + 0.9;
    const sw = walking ? Math.sin(t * 8) * 0.5 : 0;
    const hold = t < 13.4 || t > 49.4 ? 1 : 0;
    cravo.arms[0].rotation.x = sw; cravo.arms[1].rotation.x = -sw * (1 - hold);
    canela.arms[1].rotation.x = -sw; canela.arms[0].rotation.x = sw * (1 - hold);
    const awe = env(t, 13.4, 14, 19, 19.8);
    const brave = env(t, 44.5, 45, 60, 61);
    cravo.arms[1].rotation.z = 0.5 + hold * 0.5;
    cravo.arms[0].rotation.z = -awe * 0.8 - brave * 2.4 * (1 - hold);
    canela.arms[0].rotation.z = -hold * 0.6 - awe * 0.4;
    canela.arms[1].rotation.z = awe * 1.6 + brave * 2.4 * (1 - hold);
    const scared = env(t, 30, 30.6, 42, 43);
    faceTick(cravo.face, d, { happy: awe + env(t, 21, 21.6, 26, 27) + env(t, 49.6, 50.2, 60, 61), scared: scared * 0.5, angry: env(t, 43, 43.6, 49, 49.6) * 0.7, lookY: t > 13 && t < 20 ? 0.2 : 0 });
    faceTick(canela.face, d, { happy: awe * 1.2 + env(t, 21, 21.6, 26, 27) + env(t, 49.6, 50.2, 60, 61), scared: scared * 0.7, angry: env(t, 43, 43.6, 49, 49.6) * 0.5, lookY: t > 13 && t < 20 ? 0.2 : 0 });
    if (veil) veil.rotation.set(-0.3 + Math.sin(t * 2.1) * 0.03, 0, Math.sin(t * 3.4) * 0.05);
    // ── doces ──
    for (const [i, w] of sweets.entries()) {
      const delay = w.d.off * 0.5;
      const sx = cravoX(t - delay) - w.d.off;
      const moving = (t - delay > 5.8 && t - delay < 13) || (t - delay > 49 && t - delay < 51);
      w.s.x = bx(sx); w.s.z = bz(PZ + w.d.dz);
      w.s.y = moving ? Math.abs(Math.sin(t * 8 + i)) * 0.08 : 0;
      w.s.scared = scared;
      ctx.facing = moving ? 1.3 : t > 27 ? 2.2 : 2.6;
      w.a.update(d, ctx);
      w.a.m.root.position.y += bump(t, 15.2 + i * 0.1, 0.35) * 0.18 + bump(t, 50 + i * 0.1, 0.4) * 0.25;
    }
    // ── a Trufa chega e faz reverência ──
    const tu = prog(t, 20, 22.4, E.inOut);
    tfS.x = bx(t < 47 ? 1.2 - tu * 2.6 : cravoX(t - 1.6) - 2.7); tfS.z = bz(t < 47 ? 4.8 - tu * 0.4 : PZ - 0.9);
    tfS.y = t > 20 && t < 22.4 ? Math.abs(Math.sin(t * 9)) * 0.15 : 0;
    tf.m.root.visible = t > 19.6;
    tf.update(d, { ...ctx, facing: t < 22.6 ? -1.4 : t < 47 ? -1.6 : 1.4 });
    tf.m.body.rotation.x = env(t, 22.8, 23.2, 24.2, 24.6) * 0.5;
    // ── o Rei Escaravelho e os garçons ──
    kE.x = bx(pw(t, [[28.4, 9.5], [33.6, 4.6]], E.out)); kE.z = bz(-1.4); kE.row = kE.z;
    if (dt > 0 && t >= 35.8 && prevT < 35.8) king.cannonT = 0;
    if (dt > 0 && t >= 39.4 && prevT < 39.4) king.cannonT = 0;
    if (t < 35) king.cannonT = 9;
    king.update(d, ctx);
    king.m.root.visible = t > 28;
    king.m.root.rotation.y = t < 33.6 ? 0 + Math.PI : antYaw(-0.8, 1);
    for (const W of waiters) {
      const wx = pw(t, [[28.8 + W.i * 0.4, 10.2], [34 + W.i * 0.4, 5.2], [43.6, 5.2], [49, 1.0]], E.inOut);
      W.e.x = bx(wx); W.e.z = bz(W.i ? 1.0 : -3.0); W.e.row = W.e.z; W.e.state = 'walk';
      W.a.update(d, ctx);
      W.a.m.root.visible = t > 28.6;
    }
    prevT = t;
  }

  // ───────────── planos ─────────────
  const S = (at: number, end: number, pos: V3L[], look: V3L[], o: Partial<Shot> = {}): Shot => ({ at, end, pos, look, ...o });
  const wp = (o: THREE.Object3D, dy = 0) => { o.getWorldPosition(T); T.y += dy; return T.clone(); };
  const shots: Shot[] = [
    S(0, 5.8, [[-4, 7, 15], [-2, 4.2, 12]], [[2, 4, -12], [1, 1, -4]], { fov: 46, ease: E.inOut }),
    S(5.8, 13.2, [[-8.6, 1.0, 8.4], [-5.4, 0.9, 8.0]], [[-10, G0 + 0.6, PZ], [-3.4, G0 + 0.6, PZ]], { fov: 36, focus: () => wp(cravo.root, 0.4), band: 0.3, blur: 1.4 }),
    S(13.2, 20, [[-1.4, 0.5, 6.0], [-1.3, 0.6, 6.2]], [[-2.6, G0 + 0.9, PZ - 0.2], [-2.4, G0 + 0.9, PZ - 0.2]], { fov: 34, focus: () => wp(canela.head), band: 0.26, blur: 1.8 }),
    S(20, 27, [[-0.6, 0.3, 6.6], [-0.8, 0.35, 6.4]], [[-1.4, G0 + 0.4, 4.2]], { fov: 34, focus: () => wp(tf.m.root, 0.3), band: 0.26, blur: 1.8 }),
    S(27, 33.6, [[1.0, 1.6, 4.6], [0.4, 1.2, 5.2]], [[TB.x, G0 + 1.2, TB.z], [6, G0 + 0.8, -1.4]], { fov: 40, band: 0.4, blur: 1.2 }),
    S(33.6, 41.6, [[3.0, 0.9, 2.6], [3.2, 1.0, 2.8]], [[TB.x + 0.8, G0 + 1.1, TB.z], [TB.x + 1.0, G0 + 1.2, TB.z]], { fov: 40, focus: () => wp(king.m.head), band: 0.35, blur: 1.4 }),
    S(41.6, 47, [[5.6, 0.5, 1.8], [5.4, 0.6, 2.0]], [[4.6, G0 + 1.0, -1.4]], { fov: 34, focus: () => wp(king.m.head), band: 0.26, blur: 1.8 }),
    S(47, 55, [[-0.4, 0.35, 6.8], [-0.2, 0.4, 7.0]], [[-2.4, G0 + 0.9, PZ - 0.3]], { fov: 34, focus: () => wp(cravo.head), band: 0.24, blur: 2 }),
    S(55, 63, [[-6, 1.4, 10], [-7, 2.8, 12]], [[2, 0.4, -2], [3, 1, -5]], { fov: 40, band: 0.4, blur: 1.2 }),
  ];
  const cues: Cue[] = [
    { at: 0.3, run: (s) => mus(s, 'cine_feast', 1.2) },
    { at: 6.2, run: (s) => snd(s, 'tiny_steps', { vol: 0.45 }) },
    { at: 14, run: (s) => { snd(s, 'gasp', { vol: 0.5 }); fx.hearts(wp(canela.head, 0.3), 4, 0.6); } },
    { at: 15.4, run: () => { for (const w of sweets) fx.hearts(wp(w.a.m.root, 0.7), 2, 0.4); } },
    { at: 23, run: (s) => snd(s, 'truffle_shoot', { vol: 0.5 }) },
    { at: 24, run: (s) => { snd(s, 'heart_pop', { vol: 0.6 }); fx.hearts(wp(tf.m.root, 0.6), 4, 0.6); } },
    { at: 27, run: (s) => mus(s, 'cine_escaravelho', 0.8) },
    { at: 27.4, run: (s) => snd(s, 'feast_fanfare', { vol: 0.8 }) },
    { at: 30, run: (s) => snd(s, 'tiny_steps', { vol: 0.4, pitch: 0.8 }) },
    { at: 35.8, run: (s) => { snd(s, 'king_bang'); stage.kick(0.25); } },
    { at: 36.3, run: (s) => snd(s, 'table_spin') },
    { at: 38, run: (s) => snd(s, 'king_laugh') },
    { at: 39.4, run: (s) => { snd(s, 'king_bang', { vol: 0.7 }); fx.sparkle(wp(king.m.head, 0.5), new THREE.Color(2.6, 2.2, 1.0), 14, 0.5); } },
    { at: 44, run: (s) => snd(s, 'serve', { vol: 0.6 }) },
    { at: 50.2, run: (s) => { snd(s, 'title_reveal', { vol: 0.45 }); fx.sparkle(wp(cravo.head, 0.3), new THREE.Color(2.4, 1.8, 2.2), 14, 0.4); fx.hearts(wp(canela.head, 0.3), 4, 0.6); } },
    { at: 50.6, run: (s) => mus(s, 'cine_feast', 2.0) },
    { at: 61, run: (s) => mus(s, null, 2.0) },
  ];

  try { await stage.renderer.compileAsync(scene, stage.camera); } catch { /* ok */ }

  const director = new Director(stage, root, {
    duration: 63.5,
    shots, cues,
    cards: [
      { at: 0.6, end: 5.4, kicker: 'Mundo secreto III', title: 'O Banquete Proibido' },
      { at: 56.5, end: 62, kicker: 'Mundo secreto III', title: 'O Banquete Proibido' },
    ],
    black: [[0, 1], [0.8, 0], [61.6, 0], [63.2, 1]],
    bars: [[0, 0], [5.6, 0], [6.4, 1]],
    update: (t, dt) => { pose(t, dt); if (dt > 0) fx.update(dt); },
    reset: () => { fx.clear(); prevT = 0; spinA = 0; },
    onSkipStart: () => { try { audio.music(null, { fade: 0.6 }); } catch { /* sem áudio */ } },
    finish: () => { fx.clear(); G.removeFromParent(); restore(); },
  });
  stage.camMode = 'free';
  stage.world.visible = false;
  if (import.meta.env.DEV) (window as unknown as { __cine?: unknown }).__cine = { seek: (t: number) => director.seek(t), pause: (p = true) => { director.paused = p; }, get t() { return director.t; }, skip: () => director.skip() };
  await director.run();
  if (import.meta.env.DEV) delete (window as unknown as { __cine?: unknown }).__cine;
}
