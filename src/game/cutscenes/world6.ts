/**
 * Cutscene do Mundo 6 · Vulcão de Caramelo (sem palavras).
 *
 *  1. Fim de tarde alaranjado; ao fundo, o vulcão de caramelo solta fumaça.
 *  2. O Cravo e os doces atravessam o chão quente; o Picolé derrete de calor, todos suando.
 *  3. O chão treme, o vulcão cospe bolhas de caramelo na direção deles! Um bombonzinho de chocolate
 *     chega correndo e abre um Guarda-Chuva por cima de todo mundo. Novo amigo!
 *  4. Grudado numa pedra de chocolate, um lacinho rosa: é da Canela! O Cravo guarda o laço.
 *  5. Longe dali, no formigueiro, a Canela amarra um laço igualzinho na antena da princesinha,
 *     que fica toda feliz. As duas são amigas.
 *  6. No pé do vulcão, o General Escorpião passa as formigas-brasa em revista (elas batem continência),
 *     ergue a cauda e ferroa uma pedra: caramelo para todo lado. O vulcão ruge.
 *  7. O Guarda-Chuva se abre de novo sobre o grupo; o Cravo ergue o laço. Capítulo 6.
 */
import * as THREE from 'three';
import { audio } from '../../audio';
import type { AntKind, SweetId } from '../../data/defs';
import type { AntE, SweetE } from '../../sim/battle';
import type { Stage } from '../../view/stage';
import { Fx } from '../../view/fx';
import { add, cached, faceTick, group, MAT, R, SPH, sprite, std, TEX, V3 } from '../../view/kit';
import { buildCanela, buildCravo, type Figure } from '../../view/models';
import { buildBlob } from '../../view/models6';
import { AntActor, SweetActor, type Ctx } from '../../view/actors';
import { bump, Director, E, env, prog, pw, snapshotStage, type Cue, type Shot, type V3L } from '../cutscene';

const G0 = -0.6; // chão do vulcão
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

/** laço de fita rosa */
function bow(parent: THREE.Object3D, s = 1) {
  const g = group(parent);
  const m = std(0xff5c8a, 0.5);
  for (const k of [-1, 1]) add(g, cached('w6bow', () => new THREE.ConeGeometry(0.05, 0.09, 12)), m, [k * 0.045, 0, 0], { r: [0, 0, k * Math.PI / 2] });
  add(g, SPH(0.022, 10, 8), m);
  for (const k of [-1, 1]) add(g, cached('w6tail', () => new THREE.CapsuleGeometry(0.012, 0.06, 3, 6)), m, [k * 0.02, -0.05, 0], { r: [0, 0, k * 0.4] });
  g.scale.setScalar(s);
  return g;
}

export async function playWorld6(stage: Stage, root: HTMLElement): Promise<void> {
  const restore = snapshotStage(stage);
  stage.setWorld(6);
  const scene = stage.scene;
  const G = new THREE.Group(); G.name = 'world6';
  scene.add(G);
  const fx = new Fx(G);
  const T = new V3();
  const A = group(G, [0, 0, 0]);
  const vent = stage.volcano?.vent.clone() ?? new V3(10, 20, -42);

  // ───────────── a trilha, a pedra com o laço, o pátio do General ─────────────
  const pathZ = (x: number) => 2.4 + Math.sin(x * 0.4) * 0.35;
  const rockAt = new V3(-0.2, G0, pathZ(-0.2) - 0.9);
  add(A, cached('w6rock', () => new THREE.DodecahedronGeometry(0.5, 0)), std(0x4a2414, 0.6, { bumpMap: TEX.noise, bumpScale: 3 }), [rockAt.x, G0 + 0.3, rockAt.z], { s: [1.2, 0.9, 1], r: [0.3, 0.5, 0.2] });
  const ribbon = bow(A, 1.6); ribbon.position.set(rockAt.x + 0.1, G0 + 0.72, rockAt.z + 0.3);
  const ribbonGlow = sprite(TEX.glow, new THREE.Color(1.4, 0.8, 1.0), 0.6, 0); ribbonGlow.position.copy(ribbon.position); A.add(ribbonGlow);
  const yardAt = new V3(6.2, G0, 0.4);
  add(A, cached('w6yard', () => new THREE.CircleGeometry(2.6, 40)), std(0x3a1a10, 0.9, { bumpMap: TEX.noise, bumpScale: 2 }), [yardAt.x, G0 + 0.012, yardAt.z], { r: [-Math.PI / 2, 0, 0], cast: false });
  const target = add(A, cached('w6target', () => new THREE.DodecahedronGeometry(0.4, 0)), std(0x6a3a22, 0.7, { bumpMap: TEX.noise, bumpScale: 3 }), [yardAt.x - 1.5, G0 + 0.3, yardAt.z - 0.2], { r: [0.4, 0.2, 0.3] });
  const goo = add(A, cached('w6goo', () => new THREE.CircleGeometry(0.6, 20)), new THREE.MeshPhysicalMaterial({ color: 0xe8862a, roughness: 0.1, clearcoat: 1, emissive: new THREE.Color(0x6a2a00), emissiveIntensity: 0.4 }), [target.position.x, G0 + 0.02, target.position.z], { r: [-Math.PI / 2, 0, 0], cast: false });
  goo.scale.setScalar(0.01);
  // bolhas de caramelo voando (pose define tudo pelo tempo)
  const blobs = Array.from({ length: 6 }, (_, i) => { const g = buildBlob(); A.add(g); g.visible = false; return { g, i }; });

  // ───────────── a janelinha do formigueiro (longe), com o brilho do vulcão lá fora ─────────────
  const P = group(G, [60, 0, 60]);
  const dirt = std(0x6a4a3a, 0.95, { bumpMap: TEX.noise, bumpScale: 3, side: THREE.BackSide });
  add(P, new THREE.SphereGeometry(5, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2), dirt, [0, -0.2, 0], { s: [1, 0.7, 1], cast: false });
  add(P, new THREE.CircleGeometry(5, 32), std(0x7a5a3a, 0.95, { bumpMap: TEX.noise, bumpScale: 2 }), [0, -0.2, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  const win = group(P, [0, 1.6, -3.0]);
  add(win, cached('w6win', () => new THREE.CircleGeometry(1.1, 32)), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 0.7, 0.45) }), [0, 0, 0.01]);
  add(win, cached('w6volc', () => { const sh = new THREE.Shape(); sh.moveTo(-0.9, -0.9); sh.lineTo(-0.2, 0.1); sh.lineTo(0.2, 0.1); sh.lineTo(0.9, -0.9); return new THREE.ShapeGeometry(sh); }), new THREE.MeshBasicMaterial({ color: 0x5a2a1a }), [0.1, -0.1, 0.02]);
  add(win, cached('w5rim', () => new THREE.TorusGeometry(1.12, 0.12, 10, 32)), std(0x8a6040, 0.8), [0, 0, 0.03]);
  const winGlow = sprite(TEX.glow, new THREE.Color(1.4, 0.7, 0.3), 4, 0.5); winGlow.position.set(0, 0, 0.3); win.add(winGlow);
  const plight = new THREE.PointLight(0xffa070, 5, 9, 1.6); plight.position.set(0, 1.8, -1.6); P.add(plight);
  const plight2 = new THREE.PointLight(0xffc880, 3, 7, 1.6); plight2.position.set(-1.6, 1.2, 1.4); P.add(plight2);
  const canela: Figure = buildCanela(); P.add(canela.root); canela.root.position.set(-0.6, -0.2, -2.0); canela.root.scale.setScalar(2.0);
  const veilOnCanela = canela.head.children.find((o) => (o as THREE.Mesh).material === MAT.veil); if (veilOnCanela) veilOnCanela.visible = false;
  const ctx: Ctx = { time: 0, facing: 0.9, fx, nearAnt: () => 0, closest: () => Infinity, sfx: () => {}, liquid: () => false, air: () => false };
  const PA = group(P, [0, -0.2, 0]);
  const prinE = fakeAnt('operaria', bx(0.6), bz(-1.9)); prinE.state = 'grab';
  const princess = new AntActor(prinE, PA);
  princess.m.root.scale.setScalar(1.6);
  const crown = group(princess.m.head, [-0.02, 0.15, 0]);
  add(crown, cached('w2crown', () => new THREE.CylinderGeometry(0.07, 0.08, 0.05, 10, 1, true)), MAT.brass, [0, 0, 0]);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; add(crown, cached('w2cp', () => new THREE.ConeGeometry(0.02, 0.06, 6)), MAT.brass, [Math.cos(a) * 0.075, 0.05, Math.sin(a) * 0.075]); }
  const prinBow = bow(princess.m.antennae[1] ?? princess.m.head, 0.9); prinBow.position.set(0.1, 0.15, 0.05); prinBow.visible = false;
  const handBow = bow(P, 1.8); handBow.visible = false;

  // ───────────── personagens ─────────────
  const SA = group(A, [0, G0, 0]);
  const cravo: Figure = buildCravo(); SA.add(cravo.root); cravo.root.scale.setScalar(1.5);
  const heldBow = bow(A, 1.4); heldBow.visible = false;
  const SW: { id: SweetId; off: number; dz: number }[] = [
    { id: 'cupcake', off: 0.85, dz: -0.4 }, { id: 'algodao', off: 1.45, dz: 0.4 }, { id: 'picole', off: 2.05, dz: -0.1 }, { id: 'chocolateQuente', off: 2.6, dz: 0.3 },
  ];
  const sweets = SW.map((d) => { const s = fakeSweet(d.id, 0, 0); const a = new SweetActor(s, false, SA); a.pop = 1; return { d, s, a }; });
  // o Guarda-Chuva que chega correndo
  const gcS = fakeSweet('guardaChuva', bx(-6), bz(4.6));
  const gc = new SweetActor(gcS, false, SA); gc.pop = 1;
  // o General e as formigas-brasa
  const geE = fakeAnt('escorpiao', bx(yardAt.x + 1.2), bz(yardAt.z)); geE.state = 'boss';
  const general = new AntActor(geE, SA);
  const soldiers = [[-0.9, -1.2], [-0.2, -1.25], [0.5, -1.2], [1.2, -1.15]].map(([dx, dz]) => { const e = fakeAnt('brasinha', bx(yardAt.x + dx), bz(yardAt.z + dz)); e.state = 'grab'; const a = new AntActor(e, SA); return { e, a, dz }; });

  // ───────────── estado ao longo do tempo ─────────────
  const cravoX = (t: number) => pw(t, [[5, -10], [12, -5.4], [20, -5.4], [26.5, -0.9], [44, -0.9], [48, 0.2]], E.inOut);
  // as bolhas: [quando saem, alvo]
  const volley1 = (i: number) => ({ at: 13.2 + i * 0.15, to: new V3(-5.6 + (i % 3) * 0.5 - 0.5, G0 + 0.1, pathZ(-5.4) + (i < 3 ? -0.3 : 0.4)) });
  const volley2 = (i: number) => ({ at: 54.2 + i * 0.15, to: new V3(0.4 + (i % 3) * 0.5 - 0.5, G0 + 0.1, pathZ(0.2) + (i < 3 ? -0.3 : 0.4)) });
  function pose(t: number, dt: number) {
    ctx.time = t;
    const d = dt > 0 ? dt : 1e-4;
    // ── Cravo ──
    const cx = cravoX(t);
    const walking = (t > 5 && t < 12) || (t > 20 && t < 26.5) || (t > 44 && t < 48);
    const cz = pathZ(cx);
    cravo.root.position.set(cx, walking ? Math.abs(Math.sin(t * 8)) * 0.05 : 0, cz);
    const yaw = t < 12 ? 1.45 : t < 20 ? pw(t, [[12, 1.45], [12.8, 0.2], [16.5, 0.4], [19.5, 1.4]]) : t < 44 ? pw(t, [[20, 1.45], [26.5, 1.45], [28, 0.4]]) : pw(t, [[44, 1.4], [48, 1.3], [49, 1.5]]);
    cravo.root.rotation.y = yaw;
    const sw = walking ? Math.sin(t * 8) * 0.5 : 0;
    cravo.arms[0].rotation.x = sw; cravo.arms[1].rotation.x = -sw;
    const pick = env(t, 26, 26.8, 27.4, 28);
    const raise = prog(t, 56.8, 57.9, E.outBack);
    const cover = env(t, 12.8, 13.1, 14.2, 14.8) + env(t, 53.8, 54.1, 55.2, 55.8) * (1 - raise);
    cravo.arms[1].rotation.z = 0.5 - pick * 1.6 + raise * 2.3 + cover * 1.6;
    cravo.arms[0].rotation.z = -env(t, 28, 28.6, 30.2, 30.8) * 1.1 - cover * 1.6;
    cravo.head.rotation.x = t > 25.6 && t < 27.6 ? 0.35 : 0;
    for (const [i, f] of cravo.feet.entries()) f.position.z = 0.02 + (walking ? Math.sin(t * 8 + i * Math.PI) * 0.05 : 0);
    faceTick(cravo.face, d, { scared: env(t, 12.6, 13, 14.4, 15) + env(t, 53.6, 54, 55, 55.6) * 0.6, happy: env(t, 15.6, 16.4, 19, 20) + env(t, 28, 28.6, 30.2, 30.8) + env(t, 56.4, 57, 60, 61), lookX: t > 12 && t < 15 ? 0.6 : 0, lookY: t > 12.6 && t < 14.4 ? 0.7 : t > 25.6 && t < 27.6 ? -0.4 : 0 });
    heldBow.visible = t > 26.8;
    if (heldBow.visible) { cravo.arms[1].updateMatrixWorld(true); cravo.arms[1].localToWorld(T.set(0.03, -0.17, 0.06)); A.worldToLocal(T); heldBow.position.copy(T); heldBow.rotation.z = Math.sin(t * 3) * 0.2; }
    ribbon.visible = t < 26.8;
    ribbonGlow.material.opacity = env(t, 21.5, 22.5, 26.4, 26.8) * (0.4 + Math.sin(t * 4) * 0.15);
    // ── doces seguindo, suando de calor ──
    const hot = t > 5 && t < 12.8 ? 1 : 0;
    for (const [i, w] of sweets.entries()) {
      const delay = w.d.off * 0.5;
      const sx = cravoX(t - delay) - w.d.off;
      const moving = (t - delay > 5 && t - delay < 12) || (t - delay > 20 && t - delay < 26.5) || (t - delay > 44 && t - delay < 48);
      w.s.x = bx(sx); w.s.z = bz(pathZ(sx) + w.d.dz);
      w.s.y = moving ? Math.abs(Math.sin(t * 8 + i)) * 0.08 : 0;
      w.s.scared = env(t, 12.6, 13, 14.4, 15) + env(t, 53.6, 54, 55, 55.6);
      ctx.facing = moving ? 1.25 : t > 48 ? 1.2 : 0.6;
      w.a.update(d, ctx);
      w.a.m.root.position.y += bump(t, 15.8 + i * 0.1, 0.35) * 0.2 + bump(t, 57.2 + i * 0.1, 0.4) * 0.2;
      if (hot && w.d.id === 'picole') { w.a.m.root.scale.y *= 1 - Math.min(0.15, (t - 5) * 0.02); }
    }
    if (hot && dt > 0 && Math.random() < dt * 3) fx.icon(TEX.sweat, cravo.root.position.clone().add(new V3(0.1, G0 + 1.3, 0)), 0.14, 0.7, 0.4);
    // ── o Guarda-Chuva: corre até o grupo, abre e segura as bolhas; depois segue junto ──
    const gx = t < 13 ? pw(t, [[11.8, -7.8], [13, -5.4]], E.out) : t < 20 ? -5.4 : t < 48 ? cravoX(t - 0.3) + 0.3 : pw(t, [[48, cravoX(47.7) + 0.3], [53.6, cravoX(47.7) + 0.3], [54, 0.3]], E.out);
    const gz = t < 13 ? pw(t, [[11.8, 4.8], [13, pathZ(-5.4) + 0.1]], E.out) : pathZ(gx) + 0.1;
    gcS.x = bx(gx); gcS.z = bz(gz);
    gcS.y = (t > 11.8 && t < 13) || (t > 20 && t < 26.5) || (t > 44 && t < 48) ? Math.abs(Math.sin(t * 12)) * 0.1 : 0;
    gc.m.root.visible = t > 11.6;
    gc.update(d, { ...ctx, facing: 1.0 });
    const open = Math.max(env(t, 12.9, 13.2, 19, 20), env(t, 53.8, 54.1, 60, 62));
    gc.m.p.um.scale.setScalar(1 + open * 0.9);
    gc.m.p.um.position.y = 0.2 + open * 0.25;
    gc.m.p.canopy.rotation.y += d * (0.5 + open * 2);
    // bolhas
    blobs.forEach(({ g, i }) => {
      const v = t < 40 ? volley1(i) : volley2(i);
      const u = (t - v.at) / 1.0;
      g.visible = u > 0 && u < 1;
      if (!g.visible) return;
      g.position.lerpVectors(vent, v.to, u);
      g.position.y += Math.sin(u * Math.PI) * 8;
      // as que caem em cima do grupo batem no guarda-chuva e espirram para o lado
      if (u > 0.85) { g.position.y = Math.max(g.position.y, G0 + 1.9); }
    });
    // ── a janelinha: a Canela amarra o laço na antena da princesinha ──
    canela.root.rotation.y = pw(t, [[31, 0.6], [33, 0.9], [36, 0.7], [38, 0.3]]);
    canela.arms[1].rotation.z = -0.5 - env(t, 33, 33.6, 35.4, 36) * 1.3;
    canela.arms[0].rotation.z = 0.5 + env(t, 33, 33.6, 35.4, 36) * 1.1;
    faceTick(canela.face, d, { lookX: 0.6, happy: 1, lookY: 0.1 });
    handBow.visible = t > 31 && t < 35.2;
    if (handBow.visible) { canela.arms[1].updateMatrixWorld(true); canela.arms[1].localToWorld(T.set(0.03, -0.17, 0.06)); P.worldToLocal(T); handBow.position.copy(T); }
    prinBow.visible = t >= 35.2;
    prinE.x = bx(pw(t, [[31, 1.0], [33, 0.3]])); prinE.z = bz(-1.7);
    prinE.state = t > 31 && t < 33 ? 'walk' : 'grab';
    princess.update(d, ctx);
    princess.m.root.rotation.y = Math.PI + 0.7;
    princess.m.root.position.y = bump(t, 36, 0.5) * 0.3 + bump(t, 37, 0.5) * 0.2;
    // ── o General: passa a tropa em revista, ferroa a pedra, o vulcão ruge ──
    const gxw = pw(t, [[40, yardAt.x + 1.6], [44, yardAt.x + 0.2], [46, yardAt.x - 0.4]], E.inOut);
    geE.x = bx(gxw); geE.z = bz(yardAt.z + 0.3); geE.row = geE.z;
    if (t >= 47.6 && t < 47.75 && general.cannonT > 1) general.cannonT = 0;
    if (t < 47.6) general.cannonT = 9;
    geE.stun = 0; geE.angry = t > 48.2;
    general.update(d, ctx);
    general.m.root.rotation.y = t < 46 ? Math.PI : pw(t, [[46, Math.PI], [47.2, Math.PI - 0.5]]);
    soldiers.forEach(({ e, a }, i) => {
      e.state = 'grab'; e.x = bx(yardAt.x - 0.9 + i * 0.7); e.z = bz(yardAt.z - 1.2);
      a.update(d, ctx);
      a.m.root.rotation.y = -Math.PI / 2 + 0.5;
      const salute = env(t, 41 + i * 0.4, 41.4 + i * 0.4, 45, 45.6);
      a.m.legs[0].hip.rotation.z = salute * 1.4;
      a.m.body.position.y = 0.24 + salute * 0.05;
    });
    const splat = prog(t, 47.9, 48.4, E.outBack);
    goo.scale.setScalar(Math.max(0.01, splat));
    target.scale.setScalar(1 + bump(t, 47.9, 0.3) * 0.2);
    stage.volcano?.puff(t > 48.2 && t < 49 ? 0.05 : 0);
  }

  // ───────────── planos ─────────────
  const S = (at: number, end: number, pos: V3L[], look: V3L[], o: Partial<Shot> = {}): Shot => ({ at, end, pos, look, ...o });
  const wp = (o: THREE.Object3D, dy = 0) => { o.getWorldPosition(T); T.y += dy; return T.clone(); };
  const shots: Shot[] = [
    // 1. o vulcão ao pôr do sol
    S(0, 5.5, [[-4, 4, 14], [-6, 2.4, 10]], [[8, 14, -40], [-4, 0.4, 0]], { fov: 40, ease: E.inOut }),
    // 2. o chão quente
    S(5.5, 12, [[-12, 2.6, 6.4], [-7.6, 2.2, 6.2]], [[-9.6, G0 + 0.3, 2.4], [-5.8, G0 + 0.3, 2.6]], { fov: 34, focus: () => wp(cravo.root, 0.3), band: 0.24, blur: 2 }),
    // 3. as bolhas vêm! o Guarda-Chuva chega
    S(12, 15.5, [[-8.6, 0.4, 6.2], [-8.8, 0.6, 6.4]], [[-5.6, G0 + 1.2, 2.4], [-5.6, G0 + 1.4, 2.6]], { fov: 38, focus: () => wp(gc.m.root, 0.6), band: 0.3, blur: 1.6 }),
    S(15.5, 20, [[-4.6, 0.2, 5.6], [-4.8, 0.15, 5.4]], [[-5.6, G0 + 0.6, 2.6]], { fov: 30, focus: () => wp(gc.m.root, 0.4), band: 0.2, blur: 2.4 }),
    // 4. o laço na pedra
    S(20, 26, [[-4.4, 0.6, 6.4], [-1.6, 0.5, 5.2]], [[-2.6, G0 + 0.4, 2.4], [-0.2, G0 + 0.6, 1.6]], { fov: 34, focus: () => wp(ribbon), band: 0.24, blur: 2 }),
    S(26, 31, [[-0.4, 0.3, 4.6], [-0.5, 0.25, 4.4]], [[-0.9, G0 + 0.5, 2.6]], { fov: 28, focus: () => wp(cravo.head), band: 0.14, blur: 3 }),
    // 5. a Canela e a princesinha
    S(31, 35.5, [[61.4, 1.3, 61.0], [61.0, 1.25, 60.6]], [[59.8, 0.9, 57.8]], { fov: 32, focus: () => wp(canela.head), band: 0.28, blur: 1.8 }),
    S(35.5, 40, [[60.8, 0.6, 60.4], [60.6, 0.55, 60.2]], [[60.2, 0.4, 58.2]], { fov: 30, focus: () => wp(princess.m.head), band: 0.2, blur: 2.4, sway: 0.004 }),
    // 6. o General e a tropa
    S(40, 46, [[3.4, 0.6, 4.6], [4.0, 0.8, 4.2]], [[yardAt.x, G0 + 0.6, yardAt.z], [yardAt.x - 0.4, G0 + 0.7, yardAt.z]], { fov: 36, focus: () => wp(general.m.root, 0.6), band: 0.3, blur: 1.6 }),
    S(46, 50, [[3.4, 0.4, 3.8], [3.2, 0.5, 4.0]], [[yardAt.x - 0.8, G0 + 0.7, yardAt.z]], { fov: 34, focus: () => wp(general.m.root, 0.8), band: 0.24, blur: 2 }),
    S(50, 53.5, [[0, 1.2, 9], [2, 3, 12]], [[8, 10, -30], [8, 14, -40]], { fov: 40 }),
    // 7. o guarda-chuva de novo e o herói
    S(53.5, 61, [[-1.6, 0.4, 5.6], [-1.2, 0.5, 5.8]], [[0.2, G0 + 0.8, 2.4]], { fov: [34, 36], focus: () => wp(cravo.root, 0.6), band: 0.3, blur: 1.6 }),
    S(61, 68, [[-2.6, 1.4, 8.0], [-2.0, 2.4, 9.0]], [[2.4, G0 + 0.8, 1.8], [4, G0 + 1.6, -2]], { fov: 38, band: 0.4, blur: 1.2 }),
  ];
  const cues: Cue[] = [
    { at: 0.3, run: (s) => mus(s, 'cine_volcano', 1.2) },
    { at: 2, run: (s) => { snd(s, 'rumble', { vol: 0.5 }); stage.volcano?.puff(0.8); } },
    { at: 7, run: (s) => snd(s, 'tiny_steps', { vol: 0.45 }) },
    { at: 12.4, run: (s) => { snd(s, 'rumble'); stage.kick(0.5); stage.volcano?.puff(1.5); } },
    { at: 12.8, run: (s) => snd(s, 'gasp', { vol: 0.6 }) },
    { at: 13.1, run: (s) => snd(s, 'magic', { vol: 0.5 }) },
    { at: 14.1, run: (s) => { snd(s, 'umbrella_block'); for (let i = 0; i < 3; i++) fx.bits(wp(gc.m.p.canopy, 0.2), [0xe8862a, 0xffc860], 8, 1.6, 0.04); } },
    { at: 14.5, run: (s) => snd(s, 'umbrella_block', { pitch: 1.2 }) },
    { at: 16, run: (s) => { snd(s, 'heart_pop', { vol: 0.6 }); fx.hearts(wp(gc.m.root, 1.0), 4, 0.7); } },
    { at: 22, run: (s) => snd(s, 'veil_find', { vol: 0.8 }) },
    { at: 26.8, run: (s) => { snd(s, 'sparkle', { vol: 0.6 }); fx.sparkle(wp(heldBow), new THREE.Color(2, 1.4, 1.8), 8, 0.2); } },
    { at: 28.4, run: (s) => { snd(s, 'heart_pop', { vol: 0.6 }); fx.hearts(wp(cravo.head, 0.15), 4, 0.6); } },
    { at: 35.2, run: (s) => { snd(s, 'sparkle', { vol: 0.6 }); fx.sparkle(wp(prinBow), new THREE.Color(2, 1.4, 1.8), 8, 0.2); } },
    { at: 36, run: (s) => { snd(s, 'heart_pop', { vol: 0.6 }); fx.hearts(wp(princess.m.head, 0.3), 5, 0.8); } },
    { at: 40, run: (s) => mus(s, 'cine_escorpiao', 1.0) },
    { at: 41, run: (s) => snd(s, 'scuttle') },
    { at: 42.5, run: (s) => snd(s, 'ui_click', { vol: 0.5 }) },
    { at: 46.4, run: (s) => snd(s, 'escorpiao_laugh') },
    { at: 47.8, run: (s) => snd(s, 'sting') },
    { at: 48, run: (s) => { snd(s, 'erupt_land'); fx.bits(target.getWorldPosition(new V3()).add(new V3(0, 0.3, 0)), [0xe8862a, 0xffc860, 0x8a3a10], 18, 2, 0.05); } },
    { at: 50.2, run: (s) => { snd(s, 'rumble'); stage.kick(0.7); stage.volcano?.puff(1.5); } },
    { at: 53.6, run: (s) => snd(s, 'gasp', { vol: 0.5 }) },
    { at: 55.1, run: (s) => snd(s, 'umbrella_block') },
    { at: 57.2, run: (s) => { snd(s, 'title_reveal', { vol: 0.45 }); fx.sparkle(wp(heldBow), new THREE.Color(2.4, 1.6, 2.2), 14, 0.4); } },
    { at: 57.5, run: (s) => mus(s, 'cine_volcano', 2.0) },
    { at: 66.5, run: (s) => mus(s, null, 2.0) },
  ];

  try { await stage.renderer.compileAsync(scene, stage.camera); } catch { /* ok */ }

  const director = new Director(stage, root, {
    duration: 69,
    shots, cues,
    cards: [
      { at: 0.6, end: 5, title: 'Vulcão de Caramelo', sub: 'Fim de tarde' },
      { at: 62, end: 67.5, kicker: 'Capítulo 6', title: 'Vulcão de Caramelo' },
    ],
    black: [[0, 1], [0.8, 0], [30.7, 0], [31, 1], [31.3, 0], [39.7, 0], [40, 1], [40.3, 0], [67, 0], [68.6, 1]],
    bars: [[0, 0], [5, 0], [5.8, 1]],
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
  void R;
}
