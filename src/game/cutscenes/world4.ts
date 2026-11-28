/**
 * Cutscene do Mundo 4 · Bosque de Algodão-Doce (sem palavras).
 *
 *  1. Céu estrelado sobre o bosque de algodão-doce. A lua se esconde atrás das nuvens.
 *  2. O Cravo e os doces andam no escuro, assustados, só com os vaga-lumes.
 *  3. Uma Vela de Aniversário perdida acorda: a chaminha acende e ilumina todo mundo. Nova amiga!
 *  4. Na luz da vela, brilham pérolas no caminho: são do vestido da Canela! Uma trilha.
 *  5. Longe dali, numa janelinha do formigueiro, a Canela arranca as pérolas do vestido e,
 *     com a ajuda da princesinha, deixa-as cair pela fresta — pistas para o Cravo.
 *  6. A trilha termina numa teia enorme entre as árvores, com vaga-lumes presos. A lua some.
 *     Pelo fio, descendo do céu, tricotando de óculos: a Dona Aranha. Ela sorri.
 *  7. A Vela brilha mais forte; o Cravo ergue a pérola. Capítulo 4.
 */
import * as THREE from 'three';
import { audio } from '../../audio';
import type { AntKind, SweetId } from '../../data/defs';
import type { AntE, SweetE } from '../../sim/battle';
import type { Stage } from '../../view/stage';
import { Fx } from '../../view/fx';
import { add, cached, faceTick, group, MAT, R, SPH, sprite, std, TEX, V3 } from '../../view/kit';
import { buildCanela, buildCravo, type Figure } from '../../view/models';
import { buildWebWall } from '../../view/models4';
import { AntActor, SweetActor, type Ctx } from '../../view/actors';
import { bump, Director, E, env, prog, pw, snapshotStage, type Cue, type Shot, type V3L } from '../cutscene';

const G0 = -0.58; // chão do bosque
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

export async function playWorld4(stage: Stage, root: HTMLElement): Promise<void> {
  const restore = snapshotStage(stage);
  stage.setWorld(4);
  stage.setMoon(0);
  const scene = stage.scene;
  const G = new THREE.Group(); G.name = 'world4';
  scene.add(G);
  const fx = new Fx(G);
  const T = new V3(), T2 = new V3();
  const A = group(G, [0, 0, 0]);

  // ───────────── o caminho de nuvem e as pérolas ─────────────
  const pathM = new THREE.MeshStandardMaterial({ color: 0xc8c0f0, roughness: 1, emissive: new THREE.Color(0x2a2050), emissiveIntensity: 0.4 });
  const pathX = (i: number) => -11 + i * 0.55;
  const pathZ = (x: number) => 1.2 + Math.sin(x * 0.45) * 0.6;
  const dummy = new THREE.Object3D();
  const puffs = new THREE.InstancedMesh(SPH(1, 12, 8), pathM, 60);
  for (let i = 0; i < 60; i++) { const x = pathX(i * 0.5) + R(-0.1, 0.1); dummy.position.set(x, G0 - 0.05, pathZ(x) + R(-0.5, 0.5)); dummy.scale.set(R(0.4, 0.7), 0.15, R(0.4, 0.6)); dummy.updateMatrix(); puffs.setMatrixAt(i, dummy.matrix); }
  puffs.castShadow = false; A.add(puffs);
  const pearls: { m: THREE.Mesh; g: THREE.Sprite; x: number }[] = [];
  for (let i = 0; i < 8; i++) {
    const x = -2.2 + i * 0.75, z = pathZ(x) + Math.sin(i * 2.1) * 0.15;
    const m = add(A, SPH(0.06, 14, 10), MAT.pearl, [x, G0 + 0.06, z]);
    const g = sprite(TEX.glow, new THREE.Color(1.2, 1.15, 1.3), 0.5, 0); g.position.set(x, G0 + 0.12, z); A.add(g);
    pearls.push({ m, g, x });
  }
  // a pérola na mão do Cravo
  const heldPearl = add(A, SPH(0.06, 14, 10), MAT.pearl, [0, 0, 0]);
  const heldGlow = sprite(TEX.glow, new THREE.Color(1.3, 1.25, 1.4), 0.6, 0.5); heldPearl.add(heldGlow);
  heldPearl.visible = false;
  // a grande teia entre duas árvores, com vaga-lumes presos
  const webAt = new V3(5.2, G0, 1.4);
  const bigWeb = buildWebWall();
  bigWeb.root.position.copy(webAt); bigWeb.root.scale.setScalar(3.4); bigWeb.root.rotation.y = 0.25;
  A.add(bigWeb.root);
  const trapped: THREE.Sprite[] = [];
  for (let i = 0; i < 6; i++) { const s = sprite(TEX.glow, new THREE.Color(2.0, 2.2, 0.7), 0.35, 0.9); s.position.set(webAt.x + R(-0.2, 0.2), G0 + R(0.6, 2.8), webAt.z + R(-1.3, 1.3)); A.add(s); trapped.push(s); }

  // ───────────── a janelinha do formigueiro (longe) ─────────────
  const P = group(G, [60, 0, 60]);
  const dirt = std(0x6a4a3a, 0.95, { bumpMap: TEX.noise, bumpScale: 3, side: THREE.BackSide });
  add(P, new THREE.SphereGeometry(5, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2), dirt, [0, -0.2, 0], { s: [1, 0.7, 1], cast: false });
  add(P, new THREE.CircleGeometry(5, 32), std(0x7a5a3a, 0.95, { bumpMap: TEX.noise, bumpScale: 2 }), [0, -0.2, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  // janela redonda com o céu e a lua
  const win = group(P, [0, 1.6, -3.0]);
  add(win, cached('w4win', () => new THREE.CircleGeometry(1.1, 32)), new THREE.MeshBasicMaterial({ color: 0x1c1a4a }), [0, 0, 0.01]);
  add(win, cached('w4moon', () => new THREE.CircleGeometry(0.32, 24)), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.25, 1.0) }), [0.35, 0.3, 0.02]);
  for (let i = 0; i < 9; i++) add(win, SPH(0.02, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.4, 1.2) }), [R(-0.8, 0.8), R(-0.6, 0.7), 0.03], { cast: false });
  add(win, cached('w4rim', () => new THREE.TorusGeometry(1.12, 0.12, 10, 32)), std(0x8a6040, 0.8), [0, 0, 0.02]);
  const winGlow = sprite(TEX.glow, new THREE.Color(0.6, 0.6, 1.2), 4, 0.6); winGlow.position.set(0, 0, 0.3); win.add(winGlow);
  const plight = new THREE.PointLight(0xa8b0ff, 5, 9, 1.6); plight.position.set(0, 1.8, -1.6); P.add(plight);
  const plight2 = new THREE.PointLight(0xffc880, 3, 7, 1.6); plight2.position.set(-1.6, 1.2, 1.4); P.add(plight2);
  const canela: Figure = buildCanela(); P.add(canela.root); canela.root.position.set(-0.4, -0.2, -2.2); canela.root.scale.setScalar(2.0);
  const veilOnCanela = canela.head.children.find((o) => (o as THREE.Mesh).material === MAT.veil); if (veilOnCanela) veilOnCanela.visible = false;
  const dropPearl = add(P, SPH(0.07, 12, 8), MAT.pearl, [0, 0, 0]); dropPearl.visible = false;
  const ctx: Ctx = { time: 0, facing: 0.9, fx, nearAnt: () => 0, closest: () => Infinity, sfx: () => {}, liquid: () => false, air: () => false };
  const PA = group(P, [0, -0.2, 0]);
  const prinE = fakeAnt('operaria', bx(0.6), bz(-1.9)); prinE.state = 'grab';
  const princess = new AntActor(prinE, PA);
  princess.m.root.scale.setScalar(1.6);
  const crown = group(princess.m.head, [-0.02, 0.15, 0]);
  add(crown, cached('w2crown', () => new THREE.CylinderGeometry(0.07, 0.08, 0.05, 10, 1, true)), MAT.brass, [0, 0, 0]);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; add(crown, cached('w2cp', () => new THREE.ConeGeometry(0.02, 0.06, 6)), MAT.brass, [Math.cos(a) * 0.075, 0.05, Math.sin(a) * 0.075]); }

  // ───────────── personagens do bosque ─────────────
  const SA = group(A, [0, G0, 0]); // os atores (que usam y=0 como chão) ficam no chão do bosque
  const cravo: Figure = buildCravo(); SA.add(cravo.root); cravo.root.scale.setScalar(1.5);
  const SW: { id: SweetId; off: number; dz: number }[] = [
    { id: 'cupcake', off: 0.85, dz: -0.4 }, { id: 'algodao', off: 1.45, dz: 0.4 }, { id: 'estrela', off: 2.05, dz: -0.1 }, { id: 'suspiro', off: 2.6, dz: 0.3 },
  ];
  const sweets = SW.map((d) => { const s = fakeSweet(d.id, 0, 0); const a = new SweetActor(s, false, SA); a.pop = 1; return { d, s, a }; });
  // a Vela de Aniversário que acorda
  const velaS = fakeSweet('vela', bx(-3.4), bz(2.2));
  const vela = new SweetActor(velaS, false, SA); vela.pop = 1;
  const velaLight = new THREE.PointLight(0xffb870, 0, 6, 1.4); SA.add(velaLight);
  // Dona Aranha
  const arE = fakeAnt('aranha', bx(webAt.x - 0.6), bz(webAt.z)); arE.state = 'boss'; arE.arPhase = 'down'; arE.y = 6;
  const aranha = new AntActor(arE, SA);
  aranha.m.root.visible = false;

  // ───────────── estado ao longo do tempo ─────────────
  const cravoX = (t: number) => pw(t, [[5, -9.5], [13, -4.3], [20, -4.3], [27, -1.2], [44, -1.2], [51, 2.6]], E.inOut);
  function pose(t: number, dt: number) {
    ctx.time = t;
    const d = dt > 0 ? dt : 1e-4;
    // lua: aparece no começo, some no escuro, volta um pouquinho, some de vez quando a Aranha chega
    const moon = env(t, 0, 0.5, 3.5, 5.5) + env(t, 22, 24, 27, 28) * 0.4;
    stage.setMoon(moon);
    // ── Cravo ──
    const cx = cravoX(t);
    const walking = (t > 5 && t < 13) || (t > 20 && t < 27) || (t > 44 && t < 51);
    const cz = pathZ(cx);
    cravo.root.position.set(cx, walking ? Math.abs(Math.sin(t * 8)) * 0.05 : 0, cz);
    const yaw = t < 13 ? 1.45 : t < 20 ? pw(t, [[13, 1.45], [14, 0.6], [17.5, 0.9], [19.5, 1.4]]) : t < 44 ? pw(t, [[20, 1.45], [27, 1.45], [28.5, 0.4]]) : pw(t, [[44, 1.4], [51, 1.3], [53, 0.5]]);
    cravo.root.rotation.y = yaw;
    const sw = walking ? Math.sin(t * 8) * 0.5 : 0;
    cravo.arms[0].rotation.x = sw; cravo.arms[1].rotation.x = -sw;
    const scared = t < 13 || (t > 51 && t < 55) ? 1 : 0;
    const pick = env(t, 26.5, 27.2, 27.8, 28.4);
    const raise = prog(t, 56, 57.2, E.outBack);
    cravo.arms[1].rotation.z = 0.5 - pick * 1.6 + raise * 2.3;
    cravo.arms[0].rotation.z = -env(t, 28.4, 29, 30.5, 31) * 1.1;
    cravo.head.rotation.x = t > 26 && t < 28 ? 0.35 : 0;
    for (const [i, f] of cravo.feet.entries()) f.position.z = 0.02 + (walking ? Math.sin(t * 8 + i * Math.PI) * 0.05 : 0);
    faceTick(cravo.face, d, { scared: scared * 0.7, happy: env(t, 15, 16, 19, 20) + env(t, 28.4, 29, 30.5, 31), lookX: t > 13 && t < 18 ? -0.8 : 0, lookY: t > 26 && t < 28 ? -0.6 : 0, angry: t > 55.5 ? 0.5 : 0 });
    // a pérola: no chão → na mão → erguida
    heldPearl.visible = t > 27.2;
    if (heldPearl.visible) { cravo.arms[1].updateMatrixWorld(true); cravo.arms[1].localToWorld(T.set(0.03, -0.17, 0.06)); A.worldToLocal(T); heldPearl.position.copy(T); heldGlow.material.opacity = 0.5 + bump(t, 56.5, 3) * 0.6; }
    pearls.forEach((p, i) => {
      const lit = prog(t, 22.5 + i * 0.35, 23.2 + i * 0.35);
      p.g.material.opacity = lit * (0.55 + Math.sin(t * 3 + i) * 0.15);
      p.m.visible = !(i === 0 && t > 27.2);
    });
    // ── doces seguindo, com medo do escuro ──
    for (const [i, w] of sweets.entries()) {
      const delay = w.d.off * 0.5;
      const sx = cravoX(t - delay) - w.d.off;
      const moving = (t - delay > 5 && t - delay < 13) || (t - delay > 20 && t - delay < 27) || (t - delay > 44 && t - delay < 51);
      w.s.x = bx(sx); w.s.z = bz(pathZ(sx) + w.d.dz);
      w.s.y = moving ? Math.abs(Math.sin(t * 8 + i)) * 0.08 : 0;
      w.s.scared = scared;
      ctx.facing = moving ? 1.25 : t > 51 ? 1.0 : 0.6;
      w.a.update(d, ctx);
      w.a.m.root.position.y += bump(t, 15.2 + i * 0.1, 0.35) * 0.2 + bump(t, 52.2 + i * 0.12, 0.35) * 0.22;
      // tremendo de medo no escuro
      if (scared && t < 13) w.a.m.root.rotation.z = Math.sin(t * 30 + i) * 0.04;
    }
    // ── a Vela: dormindo apagada → acorda e acende → segue o grupo, brilhando cada vez mais ──
    const lightUp = prog(t, 14.4, 15.4, E.outBack);
    const vx = t < 20 ? -3.4 : cravoX(t - 0.3) + 0.6;
    velaS.x = bx(vx); velaS.z = bz(pathZ(vx) + 0.55);
    velaS.y = (t > 20 && t < 27) || (t > 44 && t < 51) ? Math.abs(Math.sin(t * 9)) * 0.08 : 0;
    vela.update(d, { ...ctx, facing: 0.8 });
    const fl = vela.m.p.flame; fl.visible = t > 14.4; fl.scale.setScalar(Math.max(0.01, lightUp) * (1 + bump(t, 55.8, 2) * 0.8));
    velaLight.intensity = lightUp * (4 + bump(t, 55.8, 2) * 6) * (1 + Math.sin(t * 19) * 0.05);
    velaLight.position.set(vela.m.root.position.x, 0.9, vela.m.root.position.z);
    if (t < 14.4) faceTick(vela.m.face, d, { sleep: 1 });
    // ── Canela na janelinha ──
    canela.root.rotation.y = pw(t, [[31, 2.9], [34, 3.1], [36, 2.6], [38, 0.6], [40, 0.9]]);
    canela.arms[1].rotation.z = -0.5 - env(t, 32, 32.6, 33.6, 34.2) * 1.4 - env(t, 34.8, 35.4, 36, 36.6) * 1.4;
    canela.head.rotation.x = t > 37.5 ? -0.2 : 0.1;
    faceTick(canela.face, d, { lookY: t > 37.5 ? 0.4 : -0.2, happy: t > 37.5 ? 1 : 0.3, sleep: t > 31 && t < 37 ? 0.3 : 0 });
    dropPearl.visible = (t > 33.6 && t < 34.4) || (t > 36 && t < 36.8);
    const dp = t < 34.4 ? prog(t, 33.6, 34.4, E.linear) : prog(t, 36, 36.8, E.linear);
    dropPearl.position.set(0.1, 1.5 + dp * 0.3, -2.9 - dp * 0.3); dropPearl.scale.setScalar(1 - dp * 0.6);
    prinE.x = bx(pw(t, [[31, 1.4], [34.5, 0.4], [37, 0.25]])); prinE.z = bz(-2.0);
    prinE.state = t > 31 && t < 34.5 ? 'walk' : 'grab';
    princess.update(d, ctx);
    princess.m.root.rotation.y = Math.PI + 0.6;
    princess.m.root.position.y = bump(t, 37.6, 0.5) * 0.25;
    // ── a teia, os vaga-lumes presos e a Dona Aranha ──
    trapped.forEach((s, i) => { s.material.opacity = 0.5 + Math.sin(t * 4 + i * 1.7) * 0.4; s.scale.setScalar(0.3 + Math.sin(t * 3 + i) * 0.06); });
    bigWeb.web.rotation.x = Math.sin(t * 0.8) * 0.04;
    aranha.m.root.visible = t > 47.5;
    if (t > 47.5) {
      arE.y = Math.max(0.6, 6 - prog(t, 47.5, 51.5, E.out) * 5.4) + Math.sin(t * 1.4) * 0.05;
      arE.arPhase = t < 51.5 ? 'down' : 'walk';
      arE.x = bx(webAt.x - 0.4); arE.z = bz(webAt.z);
      aranha.update(d, ctx);
      aranha.m.root.rotation.y = Math.PI + 0.5;
    }
  }

  // ───────────── planos ─────────────
  const S = (at: number, end: number, pos: V3L[], look: V3L[], o: Partial<Shot> = {}): Shot => ({ at, end, pos, look, ...o });
  const wp = (o: THREE.Object3D, dy = 0) => { o.getWorldPosition(T); T.y += dy; return T.clone(); };
  const shots: Shot[] = [
    // 1. céu estrelado → o bosque
    S(0, 5.5, [[-6, 6, 14], [-8, 2.6, 9]], [[-16, 14, -40], [-6, 0.2, -2]], { fov: 40, ease: E.inOut }),
    // 2. no escuro, com medo
    S(5.5, 13.5, [[-12, 0.6, 4.6], [-6.4, 0.4, 4.4]], [[-9.2, G0 + 0.3, 1.0], [-4.4, G0 + 0.3, 1.2]], { fov: 34, focus: () => wp(cravo.root, 0.3), band: 0.24, blur: 2 }),
    // 3. a vela acorda
    S(13.5, 20, [[-2.4, 0.1, 4.2], [-2.6, 0.05, 4.0]], [[-3.6, G0 + 0.3, 1.8]], { fov: 30, focus: () => wp(vela.m.root, 0.3), band: 0.18, blur: 2.6 }),
    // 4. as pérolas no caminho
    S(20, 27, [[-5.6, 0.6, 4.6], [-2.4, 0.5, 4.4]], [[-3.6, G0 + 0.3, 1.2], [-0.6, G0 + 0.3, 1.4]], { fov: 34, focus: () => wp(cravo.root, 0.3), band: 0.26, blur: 2 }),
    S(27, 31, [[-0.4, 0.2, 2.8], [-0.5, 0.15, 2.6]], [[-1.2, G0 + 0.5, 1.4]], { fov: 28, focus: () => wp(cravo.head), band: 0.14, blur: 3 }),
    // 5. a Canela na janelinha
    S(31, 35.5, [[62.6, 1.4, 62.2], [62.2, 1.3, 61.8]], [[59.8, 1.0, 57.6]], { fov: 34, focus: () => wp(canela.head), band: 0.3, blur: 1.8 }),
    S(35.5, 40, [[61.2, 0.9, 60.4], [61.0, 0.85, 60.2]], [[59.9, 0.8, 57.9]], { fov: 28, focus: () => wp(canela.head), band: 0.16, blur: 2.6, sway: 0.004 }),
    // 6. a teia, a lua some, a Dona Aranha desce
    S(40, 47.5, [[0.6, 0.6, 5.6], [2.6, 0.9, 5.2]], [[4.2, G0 + 1.2, 1.4], [5.2, G0 + 1.4, 1.4]], { fov: 34, focus: () => webAt.clone().setY(G0 + 1.4), band: 0.28, blur: 1.8 }),
    S(47.5, 53, [[3.2, 1.2, 4.0], [3.4, 0.9, 3.8]], [[5.0, G0 + 2.6, 1.4], [5.0, G0 + 1.0, 1.4]], { fov: 32, focus: () => wp(aranha.m.root, 0.9), band: 0.22, blur: 2.2 }),
    // 7. herói
    S(53, 60.5, [[0.4, 0.4, 4.0], [0.9, 0.5, 4.2]], [[2.4, G0 + 0.6, 1.5]], { fov: [32, 36], focus: () => wp(cravo.root, 0.6), band: 0.3, blur: 1.6 }),
    S(60.5, 68, [[-2.0, 1.4, 6.6], [-1.4, 2.2, 7.6]], [[3.2, G0 + 0.8, 1.2], [3.6, G0 + 1.2, 1.0]], { fov: 38, band: 0.4, blur: 1.2 }),
  ];
  const cues: Cue[] = [
    { at: 0.3, run: (s) => mus(s, 'cine_night', 1.2) },
    { at: 4.0, run: (s) => snd(s, 'moon_off', { vol: 0.6 }) },
    { at: 7, run: (s) => snd(s, 'owl_hoot', { vol: 0.7 }) },
    { at: 9, run: (s) => snd(s, 'tiny_steps', { vol: 0.45 }) },
    { at: 11.5, run: (s) => snd(s, 'gasp', { vol: 0.4, pitch: 1.2 }) },
    { at: 14.4, run: (s) => { snd(s, 'magic', { vol: 0.6 }); fx.sparkle(wp(vela.m.root, 0.6), new THREE.Color(2.6, 1.8, 0.8), 12, 0.4); } },
    { at: 15.4, run: (s) => { snd(s, 'sweet_happy', { pitch: 1.2 }); fx.hearts(wp(vela.m.root, 0.9), 3, 0.6); } },
    { at: 22.5, run: (s) => snd(s, 'veil_find', { vol: 0.8 }) },
    { at: 27.2, run: (s) => { snd(s, 'star_land', { vol: 0.6 }); fx.sparkle(wp(heldPearl), new THREE.Color(1.6, 1.5, 1.7), 8, 0.2); } },
    { at: 28.6, run: (s) => { snd(s, 'heart_pop', { vol: 0.6 }); fx.hearts(wp(cravo.head, 0.15), 4, 0.6); } },
    { at: 33.8, run: (s) => snd(s, 'sparkle', { vol: 0.5 }) },
    { at: 36.2, run: (s) => snd(s, 'sparkle', { vol: 0.5, pitch: 1.2 }) },
    { at: 37.8, run: (s) => { snd(s, 'heart_pop', { vol: 0.5 }); fx.hearts(wp(canela.head, 0.25), 4, 0.8); } },
    { at: 40, run: (s) => mus(s, 'cine_aranha', 1.0) },
    { at: 44.5, run: (s) => snd(s, 'moon_off') },
    { at: 47.8, run: (s) => snd(s, 'spider_drop', { vol: 0.9, pitch: 0.7 }) },
    { at: 51.6, run: (s) => snd(s, 'aranha_laugh') },
    { at: 52.3, run: (s) => snd(s, 'gasp', { vol: 0.6 }) },
    { at: 55.8, run: (s) => { snd(s, 'title_reveal', { vol: 0.45 }); fx.sparkle(wp(vela.m.root, 0.7), new THREE.Color(2.6, 2, 1), 14, 0.5); } },
    { at: 57, run: (s) => mus(s, 'cine_night', 2.0) },
    { at: 66.5, run: (s) => mus(s, null, 2.0) },
  ];

  try { await stage.renderer.compileAsync(scene, stage.camera); } catch { /* ok */ }

  const director = new Director(stage, root, {
    duration: 69,
    shots, cues,
    cards: [
      { at: 0.6, end: 5, title: 'Bosque de Algodão-Doce', sub: 'Noite' },
      { at: 61.5, end: 67.5, kicker: 'Capítulo 4', title: 'Bosque de Algodão-Doce' },
    ],
    black: [[0, 1], [0.8, 0], [30.7, 0], [31, 1], [31.3, 0], [39.7, 0], [40, 1], [40.3, 0], [67, 0], [68.6, 1]],
    bars: [[0, 0], [5, 0], [5.8, 1]],
    update: (t, dt) => { pose(t, dt); if (dt > 0) fx.update(dt); },
    reset: () => fx.clear(),
    onSkipStart: () => { try { audio.music(null, { fade: 0.6 }); } catch { /* sem áudio */ } },
    finish: () => { fx.clear(); plight.dispose(); plight2.dispose(); velaLight.dispose(); G.removeFromParent(); restore(); },
  });
  stage.camMode = 'free';
  stage.world.visible = false;
  if (import.meta.env.DEV) (window as unknown as { __cine?: unknown }).__cine = { seek: (t: number) => director.seek(t), pause: (p = true) => { director.paused = p; }, get t() { return director.t; }, skip: () => director.skip() };
  await director.run();
  if (import.meta.env.DEV) delete (window as unknown as { __cine?: unknown }).__cine;
}
