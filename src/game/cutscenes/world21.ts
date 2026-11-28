/**
 * Cutscene do Mundo Secreto I · Fábrica de Chiclete (sem palavras).
 *
 *  1. O galpão cor-de-rosa: máquinas de chiclete gigantes, engrenagens, bolhas subindo.
 *  2. Recém-casados, o Cravo e a Canela (de véu) entram de mãos dadas, com os doces, para um passeio.
 *  3. Na esteira passam bolinhas de chiclete. Uma caixa pula e de dentro sai um Confete de Chocolate:
 *     novo amigo!
 *  4. Um Chiclete de Bola na esteira sopra uma bola enorme… PLOC! Estoura na cara do Cravo.
 *     Todo mundo ri.
 *  5. Lá no alto, no painel de controle, o Doutor Gafanhoto observa pelos óculos, ri e puxa a
 *     alavanca: as esteiras disparam, a sirene toca e Formigas de Corda saem marchando de uma porta.
 *  6. O Cravo e a Canela se olham, dão as mãos e encaram a fábrica. Mundo Secreto I.
 */
import * as THREE from 'three';
import { audio } from '../../audio';
import type { SweetId } from '../../data/defs';
import type { Stage } from '../../view/stage';
import { Fx } from '../../view/fx';
import { add, cached, canvasTex, faceTick, glossy, group, MAT, SPH, std, V3 } from '../../view/kit';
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
const BALLS = [0xff4f8a, 0xffd84d, 0x4fc8ff, 0x8fe388, 0xff9a3a, 0xc88aff];

export async function playWorld21(stage: Stage, root: HTMLElement): Promise<void> {
  const restore = snapshotStage(stage);
  stage.setWorld(21);
  const scene = stage.scene;
  const G = new THREE.Group(); G.name = 'world21';
  scene.add(G);
  const fx = new Fx(G);
  const T = new V3();
  const A = group(G, [0, 0, 0]);
  const ctx: Ctx = { time: 0, facing: 0.9, fx, nearAnt: () => 0, closest: () => Infinity, sfx: () => {}, liquid: () => false, air: () => false };

  // ───────────── a esteira com bolinhas de chiclete ─────────────
  const BZ = -1.4;
  const belt = group(A, [1, G0, BZ]);
  add(belt, cached('cbBody', () => new THREE.BoxGeometry(11, 0.5, 1.0)), glossy(0x8a8aa8, 0.35, 0.9, { metalness: 0.5 }), [0, 0.25, 0]);
  const beltTex = canvasTex(128, 32, (g, w, h) => { g.fillStyle = '#5a3a6a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff8ac8'; g.fillRect(w * 0.45, 0, w * 0.1, h); });
  beltTex.wrapS = THREE.RepeatWrapping; beltTex.repeat.set(11, 1);
  add(belt, cached('cbTop', () => new THREE.PlaneGeometry(10.8, 0.86)), std(0xffffff, 0.7, { map: beltTex }), [0, 0.505, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  for (const sd of [-1, 1]) add(belt, cached('cbRail', () => new THREE.BoxGeometry(11, 0.08, 0.06)), glossy(0xffd820, 0.4, 0.6), [0, 0.54, sd * 0.47], { cast: false });
  const balls = Array.from({ length: 9 }, (_, i) => add(belt, SPH(0.16, 14, 10), glossy(BALLS[i % BALLS.length], 0.3, 0.7), [0, 0.68, 0]));
  // a caixa de onde sai o Confete
  const box = group(A, [-1.6, G0, 1.0]);
  add(box, cached('cBox', () => new THREE.BoxGeometry(0.55, 0.5, 0.55)), std(0xc8e8ff, 0.7), [0, 0.25, 0]);
  add(box, cached('cBoxT', () => new THREE.BoxGeometry(0.57, 0.1, 0.12)), std(0xe8203a, 0.6), [0, 0.3, 0], { cast: false });
  const lid = group(box, [0, 0.5, -0.27]);
  add(lid, cached('cBoxL', () => new THREE.BoxGeometry(0.57, 0.04, 0.57)), std(0xa8d0f0, 0.7), [0, 0, 0.28]);
  // o painel de controle do Doutor (uma sacada com alavanca)
  const BAL = new V3(6.4, G0, -4.4);
  const bal = group(A, [BAL.x, BAL.y, BAL.z]);
  add(bal, cached('balBase', () => new THREE.BoxGeometry(3.0, 1.6, 2.0)), glossy(0xd0d4e4, 0.35, 0.9, { metalness: 0.4 }), [0, 0.8, 0]);
  add(bal, cached('balStripe', () => new THREE.BoxGeometry(3.02, 0.2, 2.02)), glossy(0xff6fae, 0.35, 0.8), [0, 1.45, 0], { cast: false });
  for (const x of [-1.4, -0.7, 0, 0.7, 1.4]) add(bal, cached('balPost', () => new THREE.CylinderGeometry(0.04, 0.04, 0.6, 8)), glossy(0xffd820, 0.4, 0.6), [x, 1.9, 0.95]);
  add(bal, cached('balRail', () => new THREE.BoxGeometry(3.0, 0.06, 0.06)), glossy(0xffd820, 0.4, 0.6), [0, 2.2, 0.95]);
  const lever = group(bal, [1.1, 1.6, 0.3]);
  add(lever, cached('lvBase', () => new THREE.BoxGeometry(0.3, 0.12, 0.3)), glossy(0x3a3a4a, 0.4, 0.8), [0, 0.06, 0]);
  const stick = group(lever, [0, 0.1, 0]);
  add(stick, cached('lvStick', () => new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8)), glossy(0xd0d0d8, 0.3, 0.9, { metalness: 0.6 }), [0, 0.3, 0]);
  add(stick, SPH(0.08, 12, 10), glossy(0xe8203a, 0.2, 0.9), [0, 0.62, 0]);
  const lamp = add(bal, SPH(0.14, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 0.1, 0.1) }), [-1.1, 1.72, 0.3]);
  // a porta de onde saem as Formigas de Corda
  const door = group(A, [10.4, G0, -1.0]); door.rotation.y = -Math.PI / 2;
  add(door, cached('drFrame', () => new THREE.BoxGeometry(1.6, 1.8, 0.3)), glossy(0x8a8aa8, 0.35, 0.9, { metalness: 0.5 }), [0, 0.9, 0]);
  add(door, cached('drHole', () => new THREE.PlaneGeometry(1.2, 1.4)), new THREE.MeshBasicMaterial({ color: 0x1a0a1a }), [0, 0.75, 0.16], { cast: false });
  const shutter = add(door, cached('drShut', () => new THREE.BoxGeometry(1.24, 1.44, 0.06)), std(0xffd820, 0.6), [0, 0.75, 0.2]);

  // ───────────── personagens ─────────────
  const SA = group(A, [0, G0, 0]);
  const cravo: Figure = buildCravo(); SA.add(cravo.root); cravo.root.scale.setScalar(1.5);
  const canela: Figure = buildCanela(); SA.add(canela.root); canela.root.scale.setScalar(1.5);
  const veil = canela.head.children.find((o) => (o as THREE.Mesh).material === MAT.veil) as THREE.Mesh | undefined;
  if (veil) { const vm = (veil.material as THREE.MeshPhysicalMaterial).clone(); vm.opacity = 0.45; veil.material = vm; }
  const splat = add(cravo.head, SPH(0.1, 14, 10), glossy(0xff8ac8, 0.35, 0.7), [0, 0, 0.09], { s: [1.2, 1.0, 0.35], cast: false });
  splat.visible = false;
  const SW: { id: SweetId; off: number; dz: number }[] = [
    { id: 'cupcake', off: 0.9, dz: 0.5 }, { id: 'algodao', off: 1.5, dz: -0.2 }, { id: 'brigadeiro', off: 2.1, dz: 0.4 }, { id: 'olhoSogra', off: 2.7, dz: -0.1 },
  ];
  const sweets = SW.map((d) => { const s = fakeSweet(d.id, 0, 0); const a = new SweetActor(s, false, SA); a.pop = 1; return { d, s, a }; });
  const cfS = fakeSweet('confete', bx(-1.6), bz(1.0));
  const cf = new SweetActor(cfS, false, SA); cf.pop = 1;
  const BA = group(A, [0, G0 + 0.5, 0]);
  const ckS = fakeSweet('chiclete', bx(-4), bz(BZ));
  const ck = new SweetActor(ckS, false, BA); ck.pop = 1;
  const DA = group(A, [0, G0 + 1.6, 0]);
  const docE = fakeAnt('gafanhoto', bx(BAL.x - 0.3), bz(BAL.z + 0.1)); docE.state = 'boss';
  const doc = new AntActor(docE, DA);
  doc.m.root.scale.setScalar(0.85);
  const robos = [0, 1, 2, 3].map((i) => { const e = fakeAnt('robo', bx(10.4), bz(-1.0)); return { e, a: new AntActor(e, SA), i }; });

  // ───────────── estado ao longo do tempo ─────────────
  const PZ = 3.2;
  const cravoX = (t: number) => pw(t, [[6, -12], [13.5, -3.2], [42, -3.2], [44, -2.6]], E.inOut);
  let beltS = 0, prevT = 0;
  function pose(t: number, dt: number) {
    ctx.time = t;
    const d = dt > 0 ? dt : 1e-4;
    // ── a esteira (dispara depois da alavanca) ──
    const fast = t > 34.2;
    beltS += d * (t > 20.5 && t < 25.6 ? 0 : fast ? 3.2 : 0.8);
    beltTex.offset.x = -beltS / 1;
    balls.forEach((b, i) => { const x = ((beltS + i * 1.2) % 10.8) - 5.4; b.position.x = x; b.visible = Math.abs(x) < 5.2; b.rotation.z = -beltS * 3; });
    // ── o Cravo e a Canela, de mãos dadas ──
    const cx = cravoX(t);
    const walking = (t > 6 && t < 13.5) || (t > 42 && t < 44);
    const laugh = env(t, 25.6, 26.2, 29, 30);
    cravo.root.position.set(cx, walking ? Math.abs(Math.sin(t * 8)) * 0.05 : 0, PZ);
    canela.root.position.set(cx + 0.05, walking ? Math.abs(Math.sin(t * 8 + 1)) * 0.05 : 0, PZ - 0.55);
    const look = t < 13.5 ? 1.5 : t < 21 ? pw(t, [[13.5, 1.5], [14.4, 3.0]]) : t < 31 ? pw(t, [[21, 3.0], [22, 3.6]]) : t < 47 ? pw(t, [[31, 3.6], [32, 2.6], [36, 2.6], [37, 1.8]]) : pw(t, [[47, 1.8], [48, 0.4]]);
    cravo.root.rotation.y = look; canela.root.rotation.y = look - (t > 47 && t < 50.4 ? 1.1 : 0) + (t > 25.6 && t < 30 ? 0.6 : 0);
    if (t > 47 && t < 50.4) cravo.root.rotation.y = look + 0.9;
    const sw = walking ? Math.sin(t * 8) * 0.5 : 0;
    const hold = t < 14 || t > 49.6 ? 1 : 0;
    cravo.arms[0].rotation.x = sw; cravo.arms[1].rotation.x = -sw * (1 - hold);
    canela.arms[1].rotation.x = -sw; canela.arms[0].rotation.x = sw * (1 - hold);
    const brave = env(t, 44, 44.6, 60, 61);
    cravo.arms[1].rotation.z = 0.5 + hold * 0.5 - env(t, 26, 26.4, 28.6, 29) * 0.6;
    cravo.arms[0].rotation.z = -brave * 2.4 * (1 - hold) - env(t, 25.5, 25.7, 26.2, 26.6) * 1.4;
    canela.arms[0].rotation.z = -hold * 0.6;
    canela.arms[1].rotation.z = laugh * 1.6 + brave * 2.4 * (1 - hold);
    for (const [i, f] of cravo.feet.entries()) f.position.z = 0.02 + (walking ? Math.sin(t * 8 + i * Math.PI) * 0.05 : 0);
    const scared = env(t, 34.4, 34.8, 39, 40);
    faceTick(cravo.face, d, { happy: (t < 34 ? 1 : 0) * (1 - env(t, 24.6, 25.2, 25.6, 26.2)) + env(t, 49.6, 50.2, 60, 61), scared: scared * 0.6 + env(t, 24.6, 25, 25.4, 25.8), angry: env(t, 42, 42.6, 49, 50) * 0.7, sleep: env(t, 25.4, 25.6, 26.4, 26.8) * 0.9, lookY: t > 31 && t < 37 ? 0.6 : 0 });
    faceTick(canela.face, d, { happy: (t < 34 ? 1 : 0) + laugh + env(t, 49.6, 50.2, 60, 61), scared: scared * 0.7, angry: env(t, 42, 42.6, 49, 50) * 0.6, lookY: t > 31 && t < 37 ? 0.6 : 0 });
    if (veil) veil.rotation.set(-0.3 + Math.sin(t * 2.1) * 0.03, 0, Math.sin(t * 3.4) * 0.05);
    splat.visible = t > 25.3 && t < 30.4;
    splat.scale.set(1.2 * Math.min(1, (t - 25.3) * 6) * (t > 29.6 ? Math.max(0, (30.4 - t) / 0.8) : 1), 1, 0.35);
    // ── doces ──
    for (const [i, w] of sweets.entries()) {
      const delay = w.d.off * 0.5;
      const sx = cravoX(t - delay) - w.d.off;
      const moving = (t - delay > 6 && t - delay < 13.5) || (t - delay > 42 && t - delay < 44);
      w.s.x = bx(sx); w.s.z = bz(PZ + w.d.dz);
      w.s.y = moving ? Math.abs(Math.sin(t * 8 + i)) * 0.08 : 0;
      w.s.scared = scared;
      ctx.facing = moving ? 1.3 : t > 44 ? 1.3 : t > 31 ? 2.6 : 3.0;
      w.a.update(d, ctx);
      w.a.m.root.position.y += bump(t, 19.2 + i * 0.08, 0.35) * 0.2 + laugh * Math.abs(Math.sin(t * 10 + i)) * 0.08 + bump(t, 50 + i * 0.1, 0.4) * 0.25;
    }
    // ── a caixa pula e sai o Confete ──
    lid.rotation.x = -prog(t, 17.6, 18.0, E.outBack) * 1.9;
    box.position.y = G0 + bump(t, 17.4, 0.25) * 0.08 + bump(t, 16.8, 0.25) * 0.05;
    const cfOut = prog(t, 18.0, 18.8, E.out);
    cfS.x = bx(t < 20 ? -1.6 + cfOut * 0.4 : t < 42 ? -1.2 : cravoX(t - 1.6) - 3.3);
    cfS.z = bz(t < 18.8 ? 1.0 + cfOut * 0.3 : PZ - 1.0);
    cfS.y = t < 18.8 ? 0.3 + Math.sin(cfOut * Math.PI) * 0.7 - cfOut * 0.3 : bump(t, 19.4, 0.3) * 0.2;
    cf.m.root.visible = t > 17.9;
    cf.update(d, { ...ctx, facing: t < 20 ? 0.5 : 3.0 });
    // ── o Chiclete de Bola na esteira ──
    const ckx = t < 20.5 ? -6 + (t - 14) * 0.85 : t < 25.6 ? -0.5 : -0.5 + (t - 25.6) * (fast ? 3.2 : 0.8);
    ckS.x = bx(ckx); ckS.z = bz(BZ);
    ck.m.root.visible = t > 14 && ckx < 5;
    ck.update(d, { ...ctx, facing: 0.4 });
    const blow = prog(t, 21.2, 25.2, E.in);
    (ck.m.p.bub as THREE.Mesh).visible = t > 21.2 && t < 25.25;
    (ck.m.p.bub as THREE.Mesh).scale.setScalar(0.3 + blow * 4.2);
    // ── o Doutor no painel ──
    docE.x = bx(BAL.x - 0.3 + Math.sin(t * 0.6) * 0.06); docE.z = bz(BAL.z + 0.1); docE.row = docE.z;
    if (dt > 0 && t >= 33.6 && prevT < 33.6) doc.cannonT = 0;
    if (t < 33) doc.cannonT = 9;
    doc.update(d, ctx);
    doc.m.root.rotation.y = antYaw(-0.5, 1);
    stick.rotation.x = -prog(t, 33.6, 34.1, E.outBack) * 1.2;
    (lamp.material as THREE.MeshBasicMaterial).color.setRGB(t > 34 && Math.sin(t * 12) > 0 ? 2.4 : 0.6, 0.15, 0.15);
    // ── a porta abre; as Formigas de Corda marcham ──
    shutter.position.y = 0.75 + prog(t, 35, 36, E.inOut) * 1.4;
    for (const r of robos) {
      const t0 = 36 + r.i * 0.9;
      const u = clamp01((t - t0) / 10);
      r.e.x = bx(10.4 - u * 6.2); r.e.z = bz(-1.0 + Math.min(1, (t - t0) / 1.6) * (0.5 + (r.i % 2) * 0.9)); r.e.row = r.e.z;
      r.e.windT = ((t - t0) % 2.6 + 2.6) % 2.6;
      r.e.state = 'walk';
      r.a.update(d, ctx);
      r.a.m.root.visible = t > t0;
    }
    prevT = t;
  }
  const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

  // ───────────── planos ─────────────
  const S = (at: number, end: number, pos: V3L[], look: V3L[], o: Partial<Shot> = {}): Shot => ({ at, end, pos, look, ...o });
  const wp = (o: THREE.Object3D, dy = 0) => { o.getWorldPosition(T); T.y += dy; return T.clone(); };
  const shots: Shot[] = [
    S(0, 6, [[-4, 7, 16], [-3, 4, 12]], [[2, 4, -12], [1, 1, -4]], { fov: 46, ease: E.inOut }),
    S(6, 13.6, [[-8.6, 0.9, 7.6], [-6.0, 0.8, 7.2]], [[-11, G0 + 0.6, 2.4], [-5, G0 + 0.5, 2.2]], { fov: 36, focus: () => wp(cravo.root, 0.3), band: 0.28, blur: 1.6 }),
    S(13.6, 17, [[-3.4, 0.9, 6.0], [-2.8, 0.9, 5.8]], [[0.5, G0 + 0.6, BZ], [1.0, G0 + 0.6, BZ]], { fov: 38, band: 0.35, blur: 1.4 }),
    S(17, 21, [[-2.4, 0.1, 3.6], [-2.3, 0.1, 3.5]], [[-1.5, G0 + 0.4, 1.1]], { fov: 32, focus: () => wp(cf.m.root, 0.3), band: 0.24, blur: 2 }),
    S(21, 25.4, [[0.2, 0.6, 1.8], [0.1, 0.62, 1.6]], [[-0.5, G0 + 1.0, BZ]], { fov: 32, focus: () => wp(ck.m.root, 0.5), band: 0.26, blur: 1.8 }),
    S(25.4, 30.6, [[-4.2, 0.3, 1.5], [-4.3, 0.3, 1.6]], [[-3.2, G0 + 0.85, PZ - 0.2]], { fov: 32, focus: () => wp(cravo.head), band: 0.2, blur: 2.2 }),
    S(30.6, 36, [[3.6, 1.0, 0.4], [3.8, 1.2, 0.0]], [[BAL.x - 0.3, G0 + 2.4, BAL.z], [BAL.x - 0.2, G0 + 2.5, BAL.z]], { fov: 34, focus: () => wp(doc.m.head), band: 0.3, blur: 1.6 }),
    S(36, 42, [[4.6, 1.2, 4.8], [3.4, 1.0, 5.0]], [[8.6, G0 + 0.5, -0.6], [5.4, G0 + 0.4, 0.0]], { fov: 38, band: 0.4, blur: 1.2 }),
    S(42, 49.6, [[-0.6, 0.5, 7.2], [-0.2, 0.6, 7.4]], [[-2.8, G0 + 0.7, PZ - 0.2], [-2.6, G0 + 0.8, PZ - 0.2]], { fov: 34, focus: () => wp(cravo.root, 0.6), band: 0.3, blur: 1.6 }),
    S(49.6, 55, [[-0.8, 0.35, 4.6], [-0.9, 0.38, 4.5]], [[-2.6, G0 + 0.9, PZ - 0.3]], { fov: 30, focus: () => wp(cravo.head), band: 0.22, blur: 2 }),
    S(55, 63, [[-6, 1.2, 8.6], [-7, 2.6, 10.6]], [[0, 0.2, -2], [3, 0.8, -5]], { fov: 40, band: 0.4, blur: 1.2 }),
  ];
  const cues: Cue[] = [
    { at: 0.3, run: (s) => mus(s, 'cine_factory', 1.2) },
    { at: 6.4, run: (s) => snd(s, 'tiny_steps', { vol: 0.45 }) },
    { at: 14, run: (s) => snd(s, 'belt_move', { vol: 0.5 }) },
    { at: 16.8, run: (s) => snd(s, 'thud', { vol: 0.4 }) },
    { at: 17.6, run: (s) => { snd(s, 'boing', { vol: 0.6 }); fx.confetti(wp(box, 0.6), 24); } },
    { at: 19.2, run: (s) => { snd(s, 'heart_pop', { vol: 0.6 }); fx.hearts(wp(cf.m.root, 0.8), 4, 0.6); } },
    { at: 21.4, run: (s) => snd(s, 'gum_blow', { vol: 0.6 }) },
    { at: 23.2, run: (s) => snd(s, 'gum_blow', { vol: 0.5, pitch: 0.8 }) },
    { at: 25.25, run: (s) => { snd(s, 'bubble_pop', { vol: 0.9, pitch: 0.7 }); fx.bits(wp(ck.m.root, 0.6), [0xff8ac8, 0xffc8e8], 20, 2.0, 0.05); } },
    { at: 25.6, run: (s) => snd(s, 'gum_splat', { vol: 0.6 }) },
    { at: 26.6, run: (s) => { snd(s, 'sweet_happy', { vol: 0.6 }); fx.hearts(wp(canela.head, 0.2), 4, 0.6); } },
    { at: 30.6, run: (s) => mus(s, 'cine_gafanhoto', 1.0) },
    { at: 31.6, run: (s) => snd(s, 'gaf_laugh') },
    { at: 33.6, run: (s) => { snd(s, 'gaf_lever'); stage.kick(0.3); } },
    { at: 34.4, run: (s) => snd(s, 'factory_horn', { vol: 0.8 }) },
    { at: 34.8, run: (s) => snd(s, 'gasp', { vol: 0.6 }) },
    { at: 35, run: (s) => snd(s, 'door_creak', { vol: 0.5 }) },
    { at: 36.5, run: (s) => snd(s, 'wind_up', { vol: 0.5 }) },
    { at: 38.5, run: (s) => snd(s, 'wind_up', { vol: 0.4, pitch: 1.2 }) },
    { at: 50.2, run: (s) => { snd(s, 'title_reveal', { vol: 0.45 }); fx.sparkle(wp(cravo.head, 0.3), new THREE.Color(2.4, 1.8, 2.2), 14, 0.4); fx.hearts(wp(canela.head, 0.3), 4, 0.6); } },
    { at: 50.6, run: (s) => mus(s, 'cine_factory', 2.0) },
    { at: 61, run: (s) => mus(s, null, 2.0) },
  ];

  try { await stage.renderer.compileAsync(scene, stage.camera); } catch { /* ok */ }

  const director = new Director(stage, root, {
    duration: 63.5,
    shots, cues,
    cards: [
      { at: 0.6, end: 5.4, kicker: 'Mundo secreto I', title: 'Fábrica de Chiclete' },
      { at: 56.5, end: 62, kicker: 'Mundo secreto I', title: 'Fábrica de Chiclete' },
    ],
    black: [[0, 1], [0.8, 0], [61.6, 0], [63.2, 1]],
    bars: [[0, 0], [5.6, 0], [6.4, 1]],
    update: (t, dt) => { pose(t, dt); if (dt > 0) fx.update(dt); },
    reset: () => { fx.clear(); prevT = 0; beltS = 0; },
    onSkipStart: () => { try { audio.music(null, { fade: 0.6 }); } catch { /* sem áudio */ } },
    finish: () => { fx.clear(); G.removeFromParent(); restore(); },
  });
  stage.camMode = 'free';
  stage.world.visible = false;
  if (import.meta.env.DEV) (window as unknown as { __cine?: unknown }).__cine = { seek: (t: number) => director.seek(t), pause: (p = true) => { director.paused = p; }, get t() { return director.t; }, skip: () => director.skip() };
  await director.run();
  if (import.meta.env.DEV) delete (window as unknown as { __cine?: unknown }).__cine;
}
