/**
 * Cutscene do Mundo 7 · Vila dos Biscoitos (sem palavras).
 *
 *  1. Manhã de domingo na vila de casinhas de gengibre; passarinhos de suspiro voando.
 *  2. O Cravo e os doces chegam pela calçada de biscoitos.
 *  3. Uma tampa de bueiro pula e uma formiga espia lá de dentro! Os doces se assustam. Um Wafer
 *     Recheado vem pulando, senta em cima do bueiro — bonk! — e a formiga fica presa lá embaixo.
 *     Novo amigo!
 *  4. Num poste de bengala, uma cartinha com selo de coração: é da Canela! Dentro, um coração de papel.
 *  5. Longe dali, no formigueiro, a Canela escreve e a princesinha leva a carta escondida — é ela
 *     quem espalha as pistas!
 *  6. No coreto, a Madame Centopeia sapateia com seus cem tênis; ela bate os pés e todas as tampas
 *     de bueiro da vila pulam.
 *  7. O Wafer senta firme na tampa; o Cravo ergue a cartinha. Capítulo 7.
 */
import * as THREE from 'three';
import { audio } from '../../audio';
import type { AntKind, SweetId } from '../../data/defs';
import type { AntE, SweetE } from '../../sim/battle';
import type { Stage } from '../../view/stage';
import { Fx } from '../../view/fx';
import { add, cached, canvasTex, faceTick, glossy, group, MAT, SPH, sprite, std, TEX, V3 } from '../../view/kit';
import { buildCanela, buildCravo, type Figure } from '../../view/models';
import { AntActor, SweetActor, type Ctx } from '../../view/actors';
import { bump, Director, E, env, prog, pw, snapshotStage, type Cue, type Shot, type V3L } from '../cutscene';

const G0 = -0.6;
type SfxId = Parameters<typeof audio.sfx>[0];
type MusicId = Parameters<typeof audio.music>[0];
const snd = (silent: boolean, id: string, o?: { vol?: number; pan?: number; pitch?: number }) => { if (!silent) try { audio.sfx(id as SfxId, o); } catch { /* sem áudio */ } };
const mus = (silent: boolean, id: string | null, fade = 1.5) => { if (!silent) try { audio.music(id as MusicId, { fade }); } catch { /* sem áudio */ } };

function fakeSweet(type: SweetId, x: number, z: number): SweetE {
  return { id: Math.floor(Math.random() * 1e9), type, row: Math.round(z), col: Math.round(x), x, y: 0, z, state: 'idle', cd: 9, t: 0, grabbers: [], liftT: 0, dizzy: 0, hits: 0, hitIds: new Set(), fromX: x, fromY: 0, retT: 0, vx: 0, blast: 0, scared: 0, born: 0, trail0: x, boia: false };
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

/** tampa de bueiro de biscoito (com grade) */
function manhole(parent: THREE.Object3D, x: number, z: number) {
  const g = group(parent, [x, G0 + 0.03, z]);
  add(g, cached('w7holeD', () => new THREE.CylinderGeometry(0.42, 0.42, 0.03, 28)), std(0x2a1408, 0.9), [0, -0.01, 0], { cast: false });
  const lid = group(g, [0, 0.02, 0]);
  add(lid, cached('w7lid', () => new THREE.CylinderGeometry(0.4, 0.4, 0.05, 28)), glossy(0xc8904a, 0.4, 0.5), [0, 0, 0]);
  for (let i = -2; i <= 2; i++) add(lid, cached('w7bar', () => new THREE.BoxGeometry(0.05, 0.02, 0.6)), std(0x7a4a1a, 0.6), [i * 0.13, 0.03, 0], { s: [1, 1, 1 - Math.abs(i) * 0.18], cast: false });
  return { g, lid };
}
/** envelope com selo de coração */
function letter(parent: THREE.Object3D) {
  const g = group(parent);
  add(g, cached('w7env', () => new THREE.BoxGeometry(0.3, 0.2, 0.015)), std(0xfff4ea, 0.8), [0, 0, 0]);
  add(g, cached('w7flap', () => { const sh = new THREE.Shape(); sh.moveTo(-0.15, 0.1); sh.lineTo(0.15, 0.1); sh.lineTo(0, -0.02); sh.closePath(); return new THREE.ShapeGeometry(sh); }), std(0xf4e4d4, 0.8, { side: THREE.DoubleSide }), [0, 0, 0.009], { cast: false });
  add(g, SPH(0.03, 10, 8), glossy(0xe8205a, 0.3, 0.8), [0, 0.0, 0.012], { s: [1, 1, 0.4], cast: false });
  return g;
}

export async function playWorld7(stage: Stage, root: HTMLElement): Promise<void> {
  const restore = snapshotStage(stage);
  stage.setWorld(7);
  const scene = stage.scene;
  const G = new THREE.Group(); G.name = 'world7';
  scene.add(G);
  const fx = new Fx(G);
  const T = new V3();
  const A = group(G, [0, 0, 0]);

  // ───────────── a rua, o bueiro, o poste com a carta ─────────────
  const pathZ = (x: number) => 2.4 + Math.sin(x * 0.35) * 0.3;
  const holeX = -4.2;
  const hole = manhole(A, holeX, pathZ(holeX) - 0.1);
  const postAt = new V3(0.4, G0, pathZ(0.4) - 1.0);
  const caneM = glossy(0xffffff, 0.3, 0.8, { map: canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8203a'; for (let i = -4; i < 20; i++) { g.beginPath(); g.moveTo(0, i * 20); g.lineTo(w, i * 20 + 30); g.lineTo(w, i * 20 + 40); g.lineTo(0, i * 20 + 10); g.fill(); } }) });
  add(A, cached('w7post', () => new THREE.CylinderGeometry(0.07, 0.09, 2.2, 12)), caneM, [postAt.x, G0 + 1.1, postAt.z]);
  add(A, cached('w7hook', () => new THREE.TorusGeometry(0.22, 0.07, 10, 20, Math.PI)), caneM, [postAt.x + 0.22, G0 + 2.2, postAt.z]);
  const pinned = letter(A); pinned.position.set(postAt.x, G0 + 0.95, postAt.z + 0.1); pinned.scale.setScalar(1.8);
  const pinnedGlow = sprite(TEX.glow, new THREE.Color(1.4, 1.0, 1.1), 0.7, 0); pinnedGlow.position.copy(pinned.position); A.add(pinnedGlow);
  const heldLetter = letter(A); heldLetter.visible = false; heldLetter.scale.setScalar(1.5);
  const paperHeart = add(A, cached('w7heart', () => { const sh = new THREE.Shape(); sh.moveTo(0, -0.08); sh.bezierCurveTo(-0.12, 0, -0.09, 0.09, 0, 0.05); sh.bezierCurveTo(0.09, 0.09, 0.12, 0, 0, -0.08); return new THREE.ShapeGeometry(sh); }), std(0xff6f9a, 0.6, { side: THREE.DoubleSide }), [0, 0, 0], { cast: false });
  paperHeart.visible = false;
  // os bueiros da vila (para a cena do sapateado)
  const villageHoles = [[3.2, -1.6], [5.0, 4.2], [-1.8, 4.6], [6.6, -2.8]].map(([x, z]) => manhole(A, x, z));

  // ───────────── a sala da Canela (longe) ─────────────
  const P = group(G, [60, 0, 60]);
  const dirt = std(0x6a4a3a, 0.95, { bumpMap: TEX.noise, bumpScale: 3, side: THREE.BackSide });
  add(P, new THREE.SphereGeometry(5, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2), dirt, [0, -0.2, 0], { s: [1, 0.7, 1], cast: false });
  add(P, new THREE.CircleGeometry(5, 32), std(0x7a5a3a, 0.95, { bumpMap: TEX.noise, bumpScale: 2 }), [0, -0.2, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  const desk = group(P, [-0.3, -0.2, -1.6]);
  add(desk, cached('w7desk', () => new THREE.CylinderGeometry(0.6, 0.6, 0.12, 24)), std(0xc8904a, 0.7), [0, 0.7, 0]);
  add(desk, cached('w7deskL', () => new THREE.CylinderGeometry(0.1, 0.14, 0.7, 12)), std(0xa8703a, 0.7), [0, 0.35, 0]);
  const deskPaper = add(desk, cached('w7paper', () => new THREE.PlaneGeometry(0.4, 0.3)), std(0xfff8f0, 0.8, { side: THREE.DoubleSide }), [0.1, 0.77, 0.1], { r: [-Math.PI / 2, 0, 0.2], cast: false });
  const deskLetter = letter(P); deskLetter.visible = false;
  const plight = new THREE.PointLight(0xfff0d0, 5, 9, 1.6); plight.position.set(0, 1.8, -1.0); P.add(plight);
  const canela: Figure = buildCanela(); P.add(canela.root); canela.root.position.set(-1.0, -0.2, -1.3); canela.root.scale.setScalar(2.0);
  const veilOnCanela = canela.head.children.find((o) => (o as THREE.Mesh).material === MAT.veil); if (veilOnCanela) veilOnCanela.visible = false;
  const ctx: Ctx = { time: 0, facing: 0.9, fx, nearAnt: () => 0, closest: () => Infinity, sfx: () => {}, liquid: () => false, air: () => false };
  const PA = group(P, [0, -0.2, 0]);
  const prinE = fakeAnt('operaria', bx(0.6), bz(-1.4)); prinE.state = 'grab';
  const princess = new AntActor(prinE, PA);
  princess.m.root.scale.setScalar(1.6);
  const crown = group(princess.m.head, [-0.02, 0.15, 0]);
  add(crown, cached('w2crown', () => new THREE.CylinderGeometry(0.07, 0.08, 0.05, 10, 1, true)), MAT.brass, [0, 0, 0]);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; add(crown, cached('w2cp', () => new THREE.ConeGeometry(0.02, 0.06, 6)), MAT.brass, [Math.cos(a) * 0.075, 0.05, Math.sin(a) * 0.075]); }

  // ───────────── personagens ─────────────
  const SA = group(A, [0, G0, 0]);
  const cravo: Figure = buildCravo(); SA.add(cravo.root); cravo.root.scale.setScalar(1.5);
  const SW: { id: SweetId; off: number; dz: number }[] = [
    { id: 'cupcake', off: 0.85, dz: -0.4 }, { id: 'algodao', off: 1.45, dz: 0.4 }, { id: 'guardaChuva', off: 2.05, dz: -0.1 }, { id: 'quindim', off: 2.6, dz: 0.3 },
  ];
  const sweets = SW.map((d) => { const s = fakeSweet(d.id, 0, 0); const a = new SweetActor(s, false, SA); a.pop = 1; return { d, s, a }; });
  const wfS = fakeSweet('wafer', bx(-7), bz(4.8));
  const wf = new SweetActor(wfS, false, SA); wf.pop = 1;
  const peekE = fakeAnt('operaria', bx(holeX), bz(pathZ(holeX) - 0.1)); peekE.state = 'grab';
  const peek = new AntActor(peekE, SA);
  // a Madame no coreto
  const CA = group(A, [0, -0.36, 0]);
  const coreto = new V3(9.6, 0, 1.8);
  const mdE = fakeAnt('centopeia', bx(coreto.x), bz(coreto.z)); mdE.state = 'boss';
  const madame = new AntActor(mdE, CA);

  // ───────────── estado ao longo do tempo ─────────────
  const cravoX = (t: number) => pw(t, [[5, -10], [12, -5.8], [20, -5.8], [26.5, -0.4], [44, -0.4], [48, 0.6]], E.inOut);
  let prevT = 0;
  function pose(t: number, dt: number) {
    ctx.time = t;
    const d = dt > 0 ? dt : 1e-4;
    // ── Cravo ──
    const cx = cravoX(t);
    const walking = (t > 5 && t < 12) || (t > 20 && t < 26.5) || (t > 44 && t < 48);
    cravo.root.position.set(cx, walking ? Math.abs(Math.sin(t * 8)) * 0.05 : 0, pathZ(cx));
    const yaw = t < 12 ? 1.45 : t < 20 ? pw(t, [[12, 1.45], [12.6, 0.9], [16.5, 0.7], [19.5, 1.4]]) : t < 44 ? pw(t, [[20, 1.45], [26.5, 1.45], [27.5, -0.2]]) : pw(t, [[44, 1.4], [48, 1.3], [49, 1.5]]);
    cravo.root.rotation.y = yaw;
    const sw = walking ? Math.sin(t * 8) * 0.5 : 0;
    cravo.arms[0].rotation.x = sw; cravo.arms[1].rotation.x = -sw;
    const pick = env(t, 26.4, 27, 27.6, 28.2);
    const raise = prog(t, 56.8, 57.9, E.outBack);
    cravo.arms[1].rotation.z = 0.5 - pick * 1.8 + raise * 2.3;
    cravo.arms[0].rotation.z = -env(t, 28.2, 28.8, 30.2, 30.8) * 1.0;
    for (const [i, f] of cravo.feet.entries()) f.position.z = 0.02 + (walking ? Math.sin(t * 8 + i * Math.PI) * 0.05 : 0);
    const scare = env(t, 12.4, 12.7, 14, 14.6) + env(t, 52.6, 53, 54, 54.6) * 0.6;
    faceTick(cravo.face, d, { scared: scare, happy: env(t, 16.2, 17, 19, 20) + env(t, 28.2, 28.8, 30.2, 30.8) + env(t, 56.4, 57, 60, 61), lookX: t > 12 && t < 15 ? -0.5 : 0, lookY: t > 27 && t < 30 ? -0.3 : 0 });
    heldLetter.visible = t > 27;
    if (heldLetter.visible) { cravo.arms[1].updateMatrixWorld(true); cravo.arms[1].localToWorld(T.set(0.03, -0.2, 0.08)); A.worldToLocal(T); heldLetter.position.copy(T); heldLetter.rotation.set(0, 1.2, Math.sin(t * 2) * 0.1); }
    pinned.visible = t < 27;
    pinnedGlow.material.opacity = env(t, 21.5, 22.5, 26.6, 27) * (0.5 + Math.sin(t * 4) * 0.15);
    // o coração de papel sai da carta e flutua
    const hk = prog(t, 28.4, 30, E.out);
    paperHeart.visible = t > 28.4 && t < 31;
    if (paperHeart.visible) { paperHeart.position.copy(heldLetter.position).add(new V3(0, hk * 0.7, 0.1)); paperHeart.rotation.y = t * 3; paperHeart.scale.setScalar(1 + hk * 0.6); }
    // ── doces ──
    for (const [i, w] of sweets.entries()) {
      const delay = w.d.off * 0.5;
      const sx = cravoX(t - delay) - w.d.off;
      const moving = (t - delay > 5 && t - delay < 12) || (t - delay > 20 && t - delay < 26.5) || (t - delay > 44 && t - delay < 48);
      w.s.x = bx(sx); w.s.z = bz(pathZ(sx) + w.d.dz);
      w.s.y = moving ? Math.abs(Math.sin(t * 8 + i)) * 0.08 : 0;
      w.s.scared = scare;
      ctx.facing = moving ? 1.25 : t > 48 ? 1.2 : 0.6;
      w.a.update(d, ctx);
      w.a.m.root.position.y += bump(t, 12.5 + i * 0.08, 0.4) * 0.3 + bump(t, 16.4 + i * 0.1, 0.35) * 0.2 + bump(t, 57.2 + i * 0.1, 0.4) * 0.2;
    }
    // ── o bueiro: a tampa pula, a formiga espia; o Wafer chega e senta — bonk ──
    const lidPop = Math.max(bump(t, 12.2, 0.5), t > 12.6 && t < 13.6 ? 0.25 : 0);
    hole.lid.position.y = 0.02 + lidPop * 0.5;
    hole.lid.rotation.z = lidPop * 0.8;
    hole.lid.position.x = lidPop * 0.3;
    const peekUp = env(t, 12.5, 12.9, 14.2, 14.6);
    peek.m.root.visible = peekUp > 0.02;
    peekE.y = 0;
    peek.update(d, ctx);
    peek.m.root.position.y = -0.5 + peekUp * 0.55;
    peek.m.root.rotation.y = Math.PI + 0.6;
    const wx = pw(t, [[13.6, -7.2], [15.2, holeX]], E.out);
    const wz = pw(t, [[13.6, 4.8], [15.2, pathZ(holeX) - 0.1]], E.out);
    wfS.x = bx(t < 20 ? wx : t < 44 ? cravoX(t - 0.2) - 3.2 : pw(t, [[44, cravoX(43.8) - 3.2], [52.4, cravoX(43.8) - 3.2], [53.2, holeX + 4.6]], E.out));
    wfS.z = bz(t < 20 ? wz : pathZ(wfS.x - 4) + 0.6);
    wfS.y = (t > 13.6 && t < 15.2 ? Math.abs(Math.sin(t * 10)) * 0.25 : 0) + ((t > 20 && t < 26.5) || (t > 44 && t < 48) ? Math.abs(Math.sin(t * 9)) * 0.1 : 0);
    wf.m.root.visible = t > 13.4;
    wf.update(d, { ...ctx, facing: 1.0 });
    if (dt > 0 && t >= 15.2 && prevT < 15.2) wf.onLand();
    if (t > 15.2 && t < 20) hole.lid.position.y = 0.02;
    // ── a Canela escreve; a princesinha leva a carta ──
    canela.root.rotation.y = pw(t, [[31, 2.6], [35, 2.6], [36, 0.9]]);
    canela.arms[1].rotation.z = -0.5 - env(t, 31.4, 31.8, 34.6, 35) * 0.9;
    canela.arms[1].rotation.x = env(t, 31.4, 31.8, 34.6, 35) * Math.sin(t * 9) * 0.25;
    faceTick(canela.face, d, { lookY: t < 35 ? -0.5 : 0.1, happy: 1, lookX: t > 35 ? 0.5 : 0 });
    deskPaper.visible = t < 35;
    deskLetter.visible = t > 35 && t < 36.4;
    if (deskLetter.visible) { canela.arms[1].updateMatrixWorld(true); canela.arms[1].localToWorld(T.set(0.03, -0.17, 0.06)); P.worldToLocal(T); deskLetter.position.copy(T); }
    prinE.x = bx(pw(t, [[35, 1.0], [36.2, 0.2], [37.4, 0.2], [39.8, 2.6]])); prinE.z = bz(pw(t, [[35, -1.2], [37.4, -1.2], [39.8, 0.8]]));
    prinE.state = (t > 35 && t < 36.2) || t > 37.4 ? 'carry' : 'grab';
    princess.update(d, ctx);
    princess.m.root.rotation.y = t < 37.4 ? Math.PI + 0.6 : -0.3;
    if (t > 36.4) { princess.m.head.updateMatrixWorld(true); princess.m.head.localToWorld(T.set(0.05, 0.22, 0)); P.worldToLocal(T); deskLetter.visible = true; deskLetter.position.copy(T); deskLetter.rotation.set(-0.3, 0.4, 0.1); }
    // ── a Madame sapateia no coreto ──
    mdE.x = bx(coreto.x + Math.sin(t * 0.8) * 0.2); mdE.z = bz(coreto.z); mdE.row = mdE.z;
    if (dt > 0 && ((t >= 47.6 && prevT < 47.6) || (t >= 49.2 && prevT < 49.2))) madame.cannonT = 0;
    if (t < 40) madame.cannonT = 9;
    madame.update(d, ctx);
    madame.m.root.rotation.y = Math.PI - 0.8 + Math.sin(t * 2) * 0.2;
    madame.m.root.position.y = Math.abs(Math.sin(t * 6)) * 0.04;
    // as tampas da vila pulam com o pisão
    const jump = bump(t, 47.7, 0.5) + bump(t, 49.3, 0.5);
    for (const [i, h] of villageHoles.entries()) { h.lid.position.y = 0.02 + jump * (0.3 + i * 0.05); h.lid.rotation.x = jump * 0.4 * (i % 2 ? 1 : -1); }
    const j2 = bump(t, 52.7, 0.4);
    if (t > 50) hole.lid.position.y = 0.02 + j2 * 0.25;
    prevT = t;
  }

  // ───────────── planos ─────────────
  const S = (at: number, end: number, pos: V3L[], look: V3L[], o: Partial<Shot> = {}): Shot => ({ at, end, pos, look, ...o });
  const wp = (o: THREE.Object3D, dy = 0) => { o.getWorldPosition(T); T.y += dy; return T.clone(); };
  const shots: Shot[] = [
    S(0, 5.5, [[-4, 4.5, 15], [-6, 2.4, 10]], [[0, 4, -30], [-4, 0.4, 0]], { fov: 40, ease: E.inOut }),
    S(5.5, 12, [[-11.6, 2.0, -1.2], [-9.4, 1.8, -1.2]], [[-9.6, G0 + 0.3, 2.4], [-6.0, G0 + 0.3, 2.6]], { fov: 34, focus: () => wp(cravo.root, 0.3), band: 0.24, blur: 2 }),
    S(12, 15.6, [[-3.2, 0.3, 5.6], [-3.3, 0.25, 5.4]], [[holeX, G0 + 0.2, 2.2]], { fov: 34, focus: () => wp(hole.g, 0.2), band: 0.22, blur: 2 }),
    S(15.6, 20, [[-4.6, 0.1, 4.8], [-4.7, 0.05, 4.6]], [[holeX, G0 + 0.4, 2.2]], { fov: 30, focus: () => wp(wf.m.root, 0.4), band: 0.2, blur: 2.4 }),
    S(20, 26, [[-2.4, 0.5, 5.4], [-0.6, 0.4, 3.9]], [[-1.6, G0 + 0.6, 2.2], [0.4, G0 + 0.9, 1.4]], { fov: 34, focus: () => wp(pinned), band: 0.24, blur: 2 }),
    S(26, 31, [[0.6, 0.5, 4.4], [0.5, 0.45, 4.2]], [[-0.2, G0 + 0.7, 2.2]], { fov: 28, focus: () => wp(cravo.head), band: 0.14, blur: 3 }),
    S(31, 35.5, [[60.6, 1.6, 61.4], [60.3, 1.5, 61.0]], [[59.5, 0.7, 58.6]], { fov: 32, focus: () => wp(canela.head), band: 0.28, blur: 1.8 }),
    S(35.5, 40, [[61.4, 0.8, 61.2], [61.6, 0.7, 61.0]], [[60.2, 0.4, 59.2], [61.2, 0.4, 60.2]], { fov: 34, focus: () => wp(princess.m.head), band: 0.24, blur: 2, sway: 0.004 }),
    S(40, 46, [[6.0, 1.0, 5.6], [6.6, 0.9, 5.2]], [[coreto.x, 0.4, coreto.z], [coreto.x, 0.5, coreto.z]], { fov: 36, focus: () => wp(madame.m.root, 0.6), band: 0.3, blur: 1.6 }),
    S(46, 51, [[2, 2.6, 8], [1.4, 3.2, 9]], [[5, G0 + 0.4, 1], [5, G0 + 0.4, 0.6]], { fov: 40, band: 0.4, blur: 1.2 }),
    S(51, 55.5, [[-2.6, 0.6, 5.8], [-2.4, 0.7, 6.0]], [[-1.4, G0 + 0.4, 2.4]], { fov: 36, focus: () => wp(wf.m.root, 0.4), band: 0.3, blur: 1.6 }),
    S(55.5, 61, [[0.6, 0.4, 5.4], [0.9, 0.5, 5.6]], [[0.2, G0 + 0.8, 2.4]], { fov: [32, 36], focus: () => wp(cravo.root, 0.6), band: 0.3, blur: 1.6 }),
    S(61, 68, [[-2.6, 1.6, 8.6], [-2.0, 2.6, 9.6]], [[2.4, G0 + 0.8, 1.8], [4, G0 + 1.4, -2]], { fov: 38, band: 0.4, blur: 1.2 }),
  ];
  const cues: Cue[] = [
    { at: 0.3, run: (s) => mus(s, 'cine_village', 1.2) },
    { at: 7, run: (s) => snd(s, 'tiny_steps', { vol: 0.45 }) },
    { at: 9, run: (s) => snd(s, 'bird_morning', { vol: 0.5 }) },
    { at: 12.2, run: (s) => snd(s, 'hole_pop') },
    { at: 12.6, run: (s) => snd(s, 'gasp', { vol: 0.6 }) },
    { at: 15.2, run: (s) => { snd(s, 'hole_clang'); fx.puff(wp(hole.g, 0.1), 0xe8c890, 8, 0.5); stage.kick(0.2); } },
    { at: 16.4, run: (s) => { snd(s, 'heart_pop', { vol: 0.6 }); fx.hearts(wp(wf.m.root, 0.9), 4, 0.7); } },
    { at: 22, run: (s) => snd(s, 'veil_find', { vol: 0.8 }) },
    { at: 27, run: (s) => { snd(s, 'page', { vol: 0.7 }); } },
    { at: 28.4, run: (s) => { snd(s, 'sparkle', { vol: 0.6 }); fx.sparkle(wp(heldLetter, 0.3), new THREE.Color(2.4, 1.4, 1.8), 10, 0.3); } },
    { at: 29, run: (s) => { snd(s, 'heart_pop', { vol: 0.6 }); fx.hearts(wp(cravo.head, 0.15), 4, 0.6); } },
    { at: 31.6, run: (s) => snd(s, 'page', { vol: 0.5 }) },
    { at: 35.2, run: (s) => snd(s, 'sparkle', { vol: 0.5 }) },
    { at: 37.6, run: (s) => snd(s, 'tiny_steps', { vol: 0.4 }) },
    { at: 40, run: (s) => mus(s, 'cine_centopeia', 1.0) },
    { at: 42, run: (s) => snd(s, 'centopeia_laugh') },
    { at: 47.6, run: (s) => { snd(s, 'stomp'); stage.kick(0.5); } },
    { at: 47.8, run: (s) => snd(s, 'hole_pop', { pitch: 0.9 }) },
    { at: 49.2, run: (s) => { snd(s, 'stomp'); stage.kick(0.6); } },
    { at: 49.4, run: (s) => snd(s, 'hole_pop', { pitch: 1.1 }) },
    { at: 53.2, run: (s) => { snd(s, 'hole_clang'); fx.puff(wp(hole.g, 0.1), 0xe8c890, 6, 0.5); } },
    { at: 57.2, run: (s) => { snd(s, 'title_reveal', { vol: 0.45 }); fx.sparkle(wp(heldLetter, 0.2), new THREE.Color(2.4, 1.8, 2.2), 14, 0.4); } },
    { at: 57.5, run: (s) => mus(s, 'cine_village', 2.0) },
    { at: 66.5, run: (s) => mus(s, null, 2.0) },
  ];

  try { await stage.renderer.compileAsync(scene, stage.camera); } catch { /* ok */ }

  const director = new Director(stage, root, {
    duration: 69,
    shots, cues,
    cards: [
      { at: 0.6, end: 5, title: 'Vila dos Biscoitos', sub: 'Manhã de domingo' },
      { at: 62, end: 67.5, kicker: 'Capítulo 7', title: 'Vila dos Biscoitos' },
    ],
    black: [[0, 1], [0.8, 0], [30.7, 0], [31, 1], [31.3, 0], [39.7, 0], [40, 1], [40.3, 0], [67, 0], [68.6, 1]],
    bars: [[0, 0], [5, 0], [5.8, 1]],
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
