/**
 * Cutscene do Mundo Secreto II · Caverna de Rapadura (sem palavras).
 *
 *  1. A gruta de açúcar mascavo: estalactites, cristais brilhando, uma gotinha pingando.
 *  2. O Cravo e a Canela chegam de vagonete pelos trilhos da mina, os doces num segundo vagonete.
 *     Pulam para fora.
 *  3. Dois morcegos de caramelo passam voando rente: a Canela se agarra no Cravo, os doces se abaixam.
 *  4. De trás de um cristal sai uma Bala de Coco, toda embrulhadinha: novo amigo!
 *  5. O chão treme… a Dona Toupeira brota da terra, de capacete e óculos fundo de garrafa, dá uma
 *     risadinha, acena com a picareta e afunda de novo — e pedras de rapadura caem do teto.
 *  6. A poeira baixa. O Cravo e a Canela dão as mãos e encaram a escuridão. Mundo Secreto II.
 */
import * as THREE from 'three';
import { audio } from '../../audio';
import type { SweetId } from '../../data/defs';
import type { Stage } from '../../view/stage';
import { Fx } from '../../view/fx';
import { add, cached, faceTick, glossy, group, MAT, std, TEX, V3 } from '../../view/kit';
import { buildCanela, buildCravo, RoundedBox, type Figure } from '../../view/models';
import { AntActor, SweetActor, type Ctx } from '../../view/actors';
import { buildRock } from '../../view/models51';
import { bump, Director, E, env, prog, pw, snapshotStage, type Cue, type Shot, type V3L } from '../cutscene';
import { bx, bz, fakeAnt, fakeSweet } from './world8';

const G0 = -0.6;
type SfxId = Parameters<typeof audio.sfx>[0];
type MusicId = Parameters<typeof audio.music>[0];
const snd = (silent: boolean, id: string, o?: { vol?: number; pan?: number; pitch?: number }) => { if (!silent) try { audio.sfx(id as SfxId, o); } catch { /* sem áudio */ } };
const mus = (silent: boolean, id: string | null, fade = 1.5) => { if (!silent) try { audio.music(id as MusicId, { fade }); } catch { /* sem áudio */ } };
const antYaw = (dx: number, dz: number) => Math.atan2(-dz, dx);

function cart(parent: THREE.Object3D) {
  const g = group(parent);
  add(g, cached('ctBody', () => new RoundedBox(1, 0.06)), glossy(0x6a6a74, 0.35, 0.9, { metalness: 0.5 }), [0, 0.45, 0], { s: [1.5, 0.6, 1.0] });
  add(g, cached('ctRim', () => new THREE.BoxGeometry(1.54, 0.06, 1.04)), glossy(0xffc820, 0.3, 0.8), [0, 0.76, 0], { cast: false });
  const wheels: THREE.Mesh[] = [];
  for (const dx of [-0.5, 0.5]) for (const dz of [-0.42, 0.42]) wheels.push(add(g, cached('ctWheel', () => new THREE.CylinderGeometry(0.17, 0.17, 0.08, 14)), glossy(0x3a3a44, 0.4, 0.8, { metalness: 0.5 }), [dx, 0.17, dz], { r: [Math.PI / 2, 0, 0] }));
  return { g, wheels };
}

export async function playWorld51(stage: Stage, root: HTMLElement): Promise<void> {
  const restore = snapshotStage(stage);
  stage.setWorld(51);
  const scene = stage.scene;
  const G = new THREE.Group(); G.name = 'world51';
  scene.add(G);
  const fx = new Fx(G);
  const T = new V3();
  const A = group(G, [0, 0, 0]);
  const ctx: Ctx = { time: 0, facing: 0.9, fx, nearAnt: () => 0, closest: () => Infinity, sfx: () => {}, liquid: () => false, air: () => false };

  // ───────────── os vagonetes e as pedras ─────────────
  const RZ = 6.6;
  const c1 = cart(A), c2 = cart(A);
  const rocks = [0, 1, 2, 3].map(() => { const r = buildRock(); r.visible = false; A.add(r); return r; });
  const ROCK_AT: [number, number, number][] = [[-1.2, 3.2, 38.4], [1.4, 4.8, 38.9], [-3.6, 2.6, 39.3], [0.6, 2.0, 39.7]];

  // ───────────── personagens ─────────────
  const SA = group(A, [0, G0, 0]);
  const cravo: Figure = buildCravo(); SA.add(cravo.root); cravo.root.scale.setScalar(1.5);
  const canela: Figure = buildCanela(); SA.add(canela.root); canela.root.scale.setScalar(1.5);
  const veil = canela.head.children.find((o) => (o as THREE.Mesh).material === MAT.veil) as THREE.Mesh | undefined;
  if (veil) { const vm = (veil.material as THREE.MeshPhysicalMaterial).clone(); vm.opacity = 0.45; veil.material = vm; }
  const SW: { id: SweetId; dx: number; dz: number }[] = [
    { id: 'cupcake', dx: -0.4, dz: 0.2 }, { id: 'algodao', dx: 0.35, dz: -0.15 }, { id: 'confete', dx: -0.1, dz: -0.3 },
  ];
  const sweets = SW.map((d) => { const s = fakeSweet(d.id, 0, 0); const a = new SweetActor(s, false, SA); a.pop = 1; return { d, s, a }; });
  const bcS = fakeSweet('balaDeCoco', bx(3), bz(5.4));
  const bc = new SweetActor(bcS, false, SA); bc.pop = 1;
  const bats = [0, 1].map((i) => { const e = fakeAnt('morcego', bx(10), bz(3)); e.state = 'fly'; return { e, a: new AntActor(e, SA), i }; });
  const TA = group(A, [0, G0, 0]);
  const toupE = fakeAnt('toupeira', bx(2.6), bz(1.6)); toupE.state = 'boss';
  const toup = new AntActor(toupE, TA);
  toup.m.root.scale.setScalar(0.9);

  // ───────────── estado ao longo do tempo ─────────────
  const cartX = (t: number) => pw(t, [[5.6, -17], [13, -4.2]], E.out);
  const outX = -3.2, outZ = 4.4;
  let prevT = 0;
  function pose(t: number, dt: number) {
    ctx.time = t;
    const d = dt > 0 ? dt : 1e-4;
    // ── vagonetes ──
    const cx = cartX(t), cx2 = cartX(t - 0.9) - 2.0;
    const rattle = t > 5.6 && t < 13 ? Math.sin(t * 30) * 0.015 : 0;
    c1.g.position.set(cx, G0 + 0.1 + rattle, RZ); c2.g.position.set(cx2, G0 + 0.1 - rattle, RZ);
    for (const w of [...c1.wheels, ...c2.wheels]) w.rotation.y = -cx * 2;
    // ── o Cravo e a Canela: no vagonete, pulam fora, ficam juntinhos ──
    const hop = prog(t, 14, 14.8, E.inOut), hop2 = prog(t, 14.4, 15.2, E.inOut);
    const clingT = env(t, 19, 19.5, 23, 23.8);
    const crx = t < 14 ? cx + 0.25 : outX + (1 - hop) * (cartX(14) + 0.25 - outX);
    const crz = t < 14 ? RZ : RZ + (outZ - RZ) * hop;
    const cnx = t < 14.4 ? cx - 0.3 : outX - 0.6 + clingT * 0.25 + (1 - hop2) * (cartX(14.4) - 0.3 - (outX - 0.6));
    const cnz = t < 14.4 ? RZ : RZ + (outZ - 0.4 - RZ) * hop2;
    const inCart = (u: number) => u < 1 ? 0.45 : 0;
    cravo.root.position.set(crx, (t < 14 ? 0.45 : inCart(hop) * (1 - hop)) + Math.sin(hop * Math.PI) * 0.6, crz);
    canela.root.position.set(cnx, (t < 14.4 ? 0.45 : 0) + Math.sin(hop2 * Math.PI) * 0.6, cnz);
    const look = t < 14 ? 1.5 : t < 18 ? pw(t, [[14, 1.5], [15, 0.4]]) : t < 24 ? pw(t, [[18, 0.4], [19, -0.6], [22, 0.6], [23.5, 0.4]]) : t < 30 ? pw(t, [[24, 0.4], [25, 1.3]]) : t < 48 ? pw(t, [[30, 1.3], [31, 1.1]]) : pw(t, [[48, 1.1], [49, 2.4]]);
    cravo.root.rotation.y = look; canela.root.rotation.y = look + (clingT > 0.5 ? 0.9 : 0);
    const hold = t > 48.6 ? 1 : 0;
    const cheer = env(t, 6.4, 7, 12, 12.8);
    cravo.arms[0].rotation.z = -cheer * 2.2 - env(t, 41, 41.5, 44, 44.6) * 0.6;
    cravo.arms[1].rotation.z = 0.5 + cheer * 1.6 + hold * 0.5 + clingT * 0.4;
    canela.arms[1].rotation.z = cheer * 2.2 + env(t, 44.5, 45, 47.4, 48) * 2.0;
    canela.arms[0].rotation.z = -hold * 0.6 - clingT * 1.0;
    canela.arms[0].rotation.x = -clingT * 0.8;
    const scared = Math.max(clingT, env(t, 30.4, 31, 37.6, 38.4) * 0.8, env(t, 38.4, 38.7, 40.2, 41));
    faceTick(cravo.face, d, { happy: (cheer + env(t, 26, 26.6, 29, 30) + env(t, 48.6, 49.2, 60, 61)), scared: scared * 0.6, angry: env(t, 41, 41.6, 48, 48.6) * 0.6, lookY: t > 18.5 && t < 23 ? 0.8 : 0 });
    faceTick(canela.face, d, { happy: (cheer + env(t, 26, 26.6, 29, 30) + env(t, 48.6, 49.2, 60, 61)), scared, lookY: t > 18.5 && t < 23 ? 0.8 : 0 });
    if (veil) veil.rotation.set(-0.3 + Math.sin(t * 2.1) * 0.03, 0, Math.sin(t * 3.4) * 0.05);
    // ── doces: no segundo vagonete, depois em volta ──
    for (const [i, w] of sweets.entries()) {
      const hh = prog(t, 15 + i * 0.25, 15.8 + i * 0.25, E.inOut);
      const ix = cx2 + w.d.dx, iz = RZ + w.d.dz;
      const fx2 = outX - 1.4 - i * 0.6, fz2 = outZ + 0.6 - (i % 2) * 0.7;
      const sx = t < 15 + i * 0.25 ? ix : ix + (fx2 - ix) * hh;
      const sz = t < 15 + i * 0.25 ? iz : iz + (fz2 - iz) * hh;
      w.s.x = bx(sx); w.s.z = bz(sz);
      w.s.y = (t < 15 + i * 0.25 ? 0.5 : 0) + Math.sin(hh * Math.PI) * 0.6 - env(t, 19, 19.4, 23, 23.6) * 0.1;
      w.s.scared = scared;
      ctx.facing = t < 15 ? 1.5 : t > 48 ? 2.2 : 0.6;
      w.a.update(d, ctx);
      w.a.m.root.position.y += bump(t, 27 + i * 0.1, 0.35) * 0.2 + bump(t, 49 + i * 0.1, 0.4) * 0.25;
    }
    // ── morcegos ──
    for (const B of bats) {
      const u = (t - 18.2 - B.i * 0.6) / 5;
      B.a.m.root.visible = u > 0 && u < 1;
      B.e.x = bx(6 - u * 18); B.e.z = bz(4.0 + Math.sin(u * Math.PI * 2 + B.i) * 0.8 + B.i * 0.5); B.e.row = B.e.z;
      B.e.state = 'fly';
      B.a.update(d, ctx);
      B.a.m.root.position.y = 1.4 - Math.sin(Math.max(0, Math.min(1, u)) * Math.PI) * 0.7;
      B.a.m.root.rotation.y = Math.PI;
    }
    // ── a Bala de Coco sai de trás do cristal ──
    const bcu = prog(t, 24.4, 26.6, E.inOut);
    bcS.x = bx(t < 42 ? 1.2 - bcu * 3.6 : outX + 0.9); bcS.z = bz(t < 42 ? 5.4 - bcu * 0.4 : outZ + 0.9);
    bcS.y = t > 24.4 && t < 26.6 ? Math.abs(Math.sin(t * 9)) * 0.2 : 0;
    bc.m.root.visible = t > 24.2;
    bc.update(d, { ...ctx, facing: t < 26.8 ? -1.4 : 0.6 });
    // ── a Dona Toupeira ──
    const up = t > 30.6 && t < 38.2;
    toupE.tunT = t > 38.2 || t < 30.6 ? 1 : 0;
    toupE.x = bx(2.6); toupE.z = bz(1.6); toupE.row = toupE.z;
    if (dt > 0 && t >= 30.6 && prevT < 30.6) toup.surfT = 0;
    toup.update(d, ctx);
    toup.m.root.visible = t > 30.4 && t < 40.5;
    toup.m.root.rotation.y = antYaw(-0.9, 0.8);
    if (up) { const arm = (toup.m.arms ?? [])[0]; if (arm) arm.rotation.z = 0.4 + env(t, 34, 34.4, 35.8, 36.2) * (1.2 + Math.sin(t * 14) * 0.3); }
    // ── as pedras caem ──
    rocks.forEach((r, i) => {
      const [x, z, at] = ROCK_AT[i];
      const u = (t - at) / 0.45;
      r.visible = u > 0 && u < 1;
      r.position.set(x, G0 + 0.2 + (1 - u * u) * 6, z);
      r.rotation.set(t * 4, t * 3, 0);
    });
    prevT = t;
  }

  // ───────────── planos ─────────────
  const S = (at: number, end: number, pos: V3L[], look: V3L[], o: Partial<Shot> = {}): Shot => ({ at, end, pos, look, ...o });
  const wp = (o: THREE.Object3D, dy = 0) => { o.getWorldPosition(T); T.y += dy; return T.clone(); };
  const shots: Shot[] = [
    S(0, 5.6, [[-2, 6, 15], [-1, 3.6, 12]], [[2, 3, -12], [1, 0.6, -4]], { fov: 46, ease: E.inOut }),
    S(5.6, 13.6, [[-14, 1.2, 11.2], [-5, 1.0, 10.6]], [[-14, G0 + 0.8, RZ], [-4.6, G0 + 0.8, RZ]], { fov: 36, focus: () => wp(cravo.root, 0.5), band: 0.3, blur: 1.4 }),
    S(13.6, 18.2, [[-2.0, 0.8, 9.8], [-2.2, 0.8, 9.6]], [[-3.6, G0 + 0.6, 5.4]], { fov: 38, focus: () => wp(cravo.root, 0.4), band: 0.35, blur: 1.4 }),
    S(18.2, 24.2, [[-1.0, 0.0, 8.4], [-1.4, 0.1, 8.6]], [[-3.4, G0 + 1.2, 4.2], [-3.2, G0 + 1.1, 4.0]], { fov: 40, focus: () => wp(canela.head), band: 0.3, blur: 1.6 }),
    S(24.2, 30.2, [[-0.4, 0.2, 7.4], [-0.6, 0.2, 7.2]], [[-0.8, G0 + 0.4, 5.0], [-2.0, G0 + 0.5, 4.8]], { fov: 34, focus: () => wp(bc.m.root, 0.3), band: 0.26, blur: 1.8 }),
    S(30.2, 38, [[0.4, 0.3, 5.6], [0.6, 0.4, 5.8]], [[2.6, G0 + 0.9, 1.6], [2.6, G0 + 1.0, 1.6]], { fov: 36, focus: () => wp(toup.m.root, 0.8), band: 0.35, blur: 1.4 }),
    S(38, 41.4, [[-1.0, 1.6, 9.6], [-1.2, 1.8, 10.0]], [[-1.4, G0 + 0.6, 3.6]], { fov: 42, band: 0.45, blur: 1.0 }),
    S(41.4, 48.4, [[-1.0, 0.3, 7.6], [-0.8, 0.35, 7.8]], [[-3.2, G0 + 0.8, outZ - 0.2], [-3.0, G0 + 0.85, outZ - 0.2]], { fov: 34, focus: () => wp(cravo.root, 0.6), band: 0.3, blur: 1.6 }),
    S(48.4, 55, [[-1.4, 0.4, 6.4], [-1.5, 0.45, 6.6]], [[-3.0, G0 + 0.9, outZ - 0.2]], { fov: 34, focus: () => wp(cravo.head), band: 0.24, blur: 2 }),
    S(55, 63, [[-6, 1.4, 10], [-7, 2.8, 12]], [[2, 0.2, -2], [4, 0.8, -6]], { fov: 40, band: 0.4, blur: 1.2 }),
  ];
  const cues: Cue[] = [
    { at: 0.3, run: (s) => mus(s, 'cine_cave', 1.2) },
    { at: 2.4, run: (s) => snd(s, 'cave_drip', { vol: 0.6 }) },
    { at: 5.6, run: (s) => snd(s, 'belt_move', { vol: 0.5, pitch: 0.7 }) },
    { at: 9, run: (s) => snd(s, 'belt_move', { vol: 0.4, pitch: 0.8 }) },
    { at: 14.6, run: (s) => snd(s, 'sweet_land', { vol: 0.6 }) },
    { at: 18.4, run: (s) => snd(s, 'screech', { vol: 0.6 }) },
    { at: 19.2, run: (s) => snd(s, 'gasp', { vol: 0.6 }) },
    { at: 20.4, run: (s) => snd(s, 'screech', { vol: 0.5, pitch: 1.1 }) },
    { at: 24.4, run: (s) => snd(s, 'twist_shoot', { vol: 0.5 }) },
    { at: 26.8, run: (s) => { snd(s, 'heart_pop', { vol: 0.6 }); fx.hearts(wp(bc.m.root, 0.6), 4, 0.6); } },
    { at: 29.6, run: (s) => { snd(s, 'cave_rumble'); stage.kick(0.2); } },
    { at: 30.4, run: (s) => mus(s, 'cine_toupeira', 0.8) },
    { at: 30.6, run: (s) => { snd(s, 'mole_up'); fx.dirt(new V3(2.6, G0 + 0.1, 1.6), 30); fx.puff(new V3(2.6, G0 + 0.2, 1.6), 0xb89a7a, 12, 1.0); stage.kick(0.3); } },
    { at: 32.6, run: (s) => snd(s, 'mole_laugh') },
    { at: 37.4, run: (s) => { snd(s, 'mole_dig'); fx.dirt(new V3(2.6, G0 + 0.1, 1.6), 24); } },
    { at: 38, run: (s) => { snd(s, 'cave_rumble', { vol: 0.9 }); stage.kick(0.3); } },
    ...ROCK_AT.map(([x, z, at]) => ({ at: at + 0.45, run: (s: boolean) => { snd(s, 'rock_fall', { vol: 0.8 }); fx.bits(new V3(x, G0 + 0.2, z), [0xa8642a, 0x7a4418, 0xd8a060], 12, 1.4, 0.05); fx.puff(new V3(x, G0 + 0.3, z), 0xc8a88a, 6, 0.7); stage.kick(0.15); } })),
    { at: 49.2, run: (s) => { snd(s, 'title_reveal', { vol: 0.45 }); fx.sparkle(wp(cravo.head, 0.3), new THREE.Color(2.4, 1.8, 1.4), 14, 0.4); fx.hearts(wp(canela.head, 0.3), 4, 0.6); } },
    { at: 49.6, run: (s) => mus(s, 'cine_cave', 2.0) },
    { at: 61, run: (s) => mus(s, null, 2.0) },
  ];

  try { await stage.renderer.compileAsync(scene, stage.camera); } catch { /* ok */ }

  const director = new Director(stage, root, {
    duration: 63.5,
    shots, cues,
    cards: [
      { at: 0.6, end: 5.2, kicker: 'Mundo secreto II', title: 'Caverna de Rapadura' },
      { at: 56.5, end: 62, kicker: 'Mundo secreto II', title: 'Caverna de Rapadura' },
    ],
    black: [[0, 1], [0.8, 0], [61.6, 0], [63.2, 1]],
    bars: [[0, 0], [5.4, 0], [6.2, 1]],
    update: (t, dt) => { pose(t, dt); if (dt > 0) fx.update(dt); },
    reset: () => { fx.clear(); prevT = 0; },
    onSkipStart: () => { try { audio.music(null, { fade: 0.6 }); } catch { /* sem áudio */ } },
    finish: () => { fx.clear(); G.removeFromParent(); restore(); },
  });
  stage.camMode = 'free';
  stage.world.visible = false;
  if (import.meta.env.DEV) (window as unknown as { __cine?: unknown }).__cine = { seek: (t: number) => director.seek(t), pause: (p = true) => { director.paused = p; }, get t() { return director.t; }, skip: () => director.skip() };
  await director.run();
  if (import.meta.env.DEV) delete (window as unknown as { __cine?: unknown }).__cine;
}
void std; void TEX;
