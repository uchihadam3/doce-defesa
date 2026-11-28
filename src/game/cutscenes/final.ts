/**
 * O FINAL da história (sem palavras) — toca na primeira vitória da fase 8-6.
 *
 *  1. Depois da batalha: a Rainha Formiga, tonta, sentada no meio do salão. O Cravo e os doces chegam.
 *  2. A princesinha corre e fica na frente da mãe. O Cravo se ajoelha e estende a mão; ela pula de
 *     alegria e o leva pelo túnel.
 *  3. Na salinha, a Canela atrás das grades de alcaçuz. Ela vê o Cravo e corre até as grades.
 *     A princesinha puxa a alavanca de pirulito: as grades sobem! Abraço, giro, corações.
 *     O Cravo tira do bolso o véu que achou no Pomar e o coloca de volta na cabeça dela.
 *  4. A Rainha aparece na porta, brava. A princesinha leva para ela um cupcake; a Rainha prova…
 *     fica vermelhinha, sorri, e ergue o cetro: abençoa os noivos.
 *  5. A festa de casamento no salão: arco de flores, a Rainha celebrando, os guardas jogando arroz e
 *     TODOS os doces amigos de todos os mundos em volta. O beijo, os fogos, a valsa.
 *  6. A câmera sobe; "Fim". Uma produção Uchihadam Production.
 */
import * as THREE from 'three';
import { audio } from '../../audio';
import { CARD_ORDER, type SweetId } from '../../data/defs';
import type { Stage } from '../../view/stage';
import { Fx } from '../../view/fx';
import { add, cached, faceTick, glossy, group, MAT, SPH, sprite, std, TEX, V3 } from '../../view/kit';
import { buildCanela, buildCravo, type Figure } from '../../view/models';
import { AntActor, SweetActor, type Ctx } from '../../view/actors';
import { bump, Director, E, env, prog, pw, snapshotStage, type Cue, type Shot, type V3L } from '../cutscene';
import { bx, bz, fakeAnt, fakeSweet, princessCrown, tunnelArch } from './world8';

const G0 = -0.6;
type SfxId = Parameters<typeof audio.sfx>[0];
type MusicId = Parameters<typeof audio.music>[0];
const snd = (silent: boolean, id: string, o?: { vol?: number; pan?: number; pitch?: number }) => { if (!silent) try { audio.sfx(id as SfxId, o); } catch { /* sem áudio */ } };
const mus = (silent: boolean, id: string | null, fade = 1.5) => { if (!silent) try { audio.music(id as MusicId, { fade }); } catch { /* sem áudio */ } };
/** direção (dx, dz) → giro de uma Figura (que olha para +z) */
const yawTo = (dx: number, dz: number) => Math.atan2(dx, dz);
/** direção (dx, dz) → giro de uma formiga (cabeça para +x) */
const antYaw = (dx: number, dz: number) => Math.atan2(-dz, dx);

/** o véu da Canela (o mesmo que o Cravo achou no Pomar) */
function veilProp(parent: THREE.Object3D) {
  const veilMat = MAT.veil.clone(); veilMat.opacity = 0.62;
  const g = group(parent);
  add(g, SPH(0.2, 20, 12, 0, Math.PI * 2, 0, 1.15), veilMat, [0, 0, 0], { s: [1, 1.45, 0.45], cast: false });
  for (let i = 0; i < 6; i++) add(g, SPH(0.016, 8, 6), MAT.pearl, [Math.cos(i * 1.05) * 0.16, 0.05, Math.sin(i * 1.05) * 0.07], { cast: false });
  const glow = sprite(TEX.glow, new THREE.Color(1.1, 1.05, 1.2), 0.5, 0.12); g.add(glow);
  return g;
}
/** arco de flores do casamento */
function flowerArch(parent: THREE.Object3D, x: number, z: number) {
  const g = group(parent, [x, G0, z]);
  add(g, cached('fnArch', () => new THREE.TorusGeometry(1.25, 0.07, 10, 40, Math.PI)), glossy(0xfff4ea, 0.4, 0.5), [0, 0, 0]);
  for (const s of [-1, 1]) add(g, cached('fnPost', () => new THREE.CylinderGeometry(0.08, 0.1, 0.3, 12)), glossy(0xffd36b, 0.3, 0.7), [s * 1.25, 0.15, 0]);
  const cols = [0xff8ab8, 0xffffff, 0xffd36b, 0xff6f9a, 0xc8a8ff];
  for (let i = 0; i <= 22; i++) {
    const a = (i / 22) * Math.PI;
    add(g, SPH(0.1, 10, 8), glossy(cols[i % cols.length], 0.4, 0.4), [Math.cos(a) * 1.25, Math.sin(a) * 1.25, 0.04], { s: [1, 1, 0.7] });
    if (i % 2) add(g, SPH(0.07, 8, 6), std(0x6fcf7a, 0.7), [Math.cos(a) * 1.36, Math.sin(a) * 1.36, -0.03], { s: [1.4, 0.7, 0.6], cast: false });
  }
  // coração no topo e um tapete até a câmera
  const heart = group(g, [0, 1.42, 0.05]);
  add(heart, SPH(0.13, 14, 10), glossy(0xe8205a, 0.3, 0.7), [-0.08, 0.04, 0]);
  add(heart, SPH(0.13, 14, 10), glossy(0xe8205a, 0.3, 0.7), [0.08, 0.04, 0]);
  add(heart, cached('fnHeartC', () => new THREE.ConeGeometry(0.17, 0.24, 14)), glossy(0xe8205a, 0.3, 0.7), [0, -0.12, 0], { r: [Math.PI, 0, 0] });
  add(g, cached('fnRug', () => new THREE.PlaneGeometry(1.1, 7)), std(0xe8204a, 0.8), [0, 0.012, 3.4], { r: [-Math.PI / 2, 0, 0], cast: false });
  return { g, heart };
}

export async function playFinal(stage: Stage, root: HTMLElement): Promise<void> {
  const restore = snapshotStage(stage);
  stage.setWorld(8);
  const scene = stage.scene;
  const G = new THREE.Group(); G.name = 'final';
  scene.add(G);
  const fx = new Fx(G);
  const T = new V3();
  const A = group(G, [0, 0, 0]);
  const ctx: Ctx = { time: 0, facing: 0.9, fx, nearAnt: () => 0, closest: () => Infinity, sfx: () => {}, liquid: () => false, air: () => false };

  // ═════════════ o salão: depois da batalha (1–2) e a festa (5–6) ═════════════
  tunnelArch(A, -1.2, -5.2, 0.15, 1.0);
  const SA = group(A, [0, G0, 0]);
  const cravo: Figure = buildCravo(); SA.add(cravo.root); cravo.root.scale.setScalar(1.5);
  const canelaW: Figure = buildCanela(); SA.add(canelaW.root); canelaW.root.scale.setScalar(1.5);
  const veilW = canelaW.head.children.find((o) => (o as THREE.Mesh).material === MAT.veil) as THREE.Mesh | undefined;
  if (veilW) { const vm = (veilW.material as THREE.MeshPhysicalMaterial).clone(); vm.opacity = 0.45; veilW.material = vm; }
  const TEAM: { id: SweetId; off: number; dz: number }[] = [
    { id: 'cupcake', off: 0.85, dz: -0.35 }, { id: 'algodao', off: 1.45, dz: 0.35 }, { id: 'brigadeiro', off: 2.05, dz: -0.1 }, { id: 'olhoSogra', off: 2.6, dz: 0.3 },
  ];
  const team = TEAM.map((d) => { const s = fakeSweet(d.id, 0, 0); const a = new SweetActor(s, false, SA); a.pop = 1; return { d, s, a }; });
  // a Rainha (tonta no salão; depois celebrando o casamento)
  const QH = new V3(3.0, 0, -2.4);
  const qE = fakeAnt('rainha', bx(QH.x), bz(QH.z)); qE.state = 'boss';
  const queen = new AntActor(qE, SA);
  const prE = fakeAnt('operaria', bx(6), bz(0.4));
  const princess = new AntActor(prE, SA); princess.m.root.scale.setScalar(1.2);
  princessCrown(princess.m.head);
  // a festa
  const ARCH = new V3(2, 0, -2.2);
  const arch = flowerArch(A, ARCH.x, ARCH.z);
  const guests = CARD_ORDER.map((id, i) => {
    const side = i % 2 ? 1 : -1, k = Math.floor(i / 2);
    const col = k % 3, row = Math.floor(k / 3);
    const x = side < 0 ? 0.0 - col * 1.2 : 4.0 + col * 1.2;
    const z = -2.4 + row * 1.0 + (col % 2) * 0.3;
    const s = fakeSweet(id, bx(x), bz(z)); const a = new SweetActor(s, false, SA); a.pop = 1;
    return { s, a, side, i, x, z };
  });
  const bolo = fakeSweet('boloNoivos', bx(0.9), bz(-3.0));
  const boloA = new SweetActor(bolo, false, SA); boloA.pop = 1;
  const party = group(A, [0, 0, 0]);
  const partyGuards = [-1, 1].map((sd, i) => { const e = fakeAnt('guarda', bx(ARCH.x + sd * 1.9), bz(ARCH.z - 0.5)); return { e, a: new AntActor(e, SA), sd, i }; });

  // ═════════════ a salinha da Canela, com as grades (3–4) ═════════════
  const P = group(G, [60, 0, 60]);
  const dirt = std(0x6a4a3a, 0.95, { bumpMap: TEX.noise, bumpScale: 3, side: THREE.BackSide });
  add(P, new THREE.SphereGeometry(5, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2), dirt, [0, -0.2, 0], { s: [1, 0.7, 1], cast: false });
  add(P, new THREE.CircleGeometry(5, 32), std(0x7a5a3a, 0.95, { bumpMap: TEX.noise, bumpScale: 2 }), [0, -0.2, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  add(P, cached('w8bed', () => new THREE.CylinderGeometry(0.9, 0.95, 0.25, 24)), std(0xffb8d0, 0.8), [-2.1, -0.08, -2.7]);
  const win = group(P, [-1.2, 1.5, -3.4]);
  add(win, cached('w8win', () => new THREE.CircleGeometry(0.6, 24)), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.2, 0.7) }), [0, 0, 0], { cast: false });
  const licorice = std(0x2a0a14, 0.5);
  for (let i = -2; i <= 2; i++) add(win, cached('w8bar', () => new THREE.CylinderGeometry(0.03, 0.03, 1.2, 8)), licorice, [i * 0.22, 0, 0.04], { s: [1, 1 - Math.abs(i) * 0.15, 1] });
  // a grade: barras de alcaçuz de uma parede à outra, em z = -1.2
  const gate = group(P, [0, -0.2, -1.2]);
  for (let i = 0; i < 27; i++) add(gate, cached('fnGate', () => new THREE.CylinderGeometry(0.045, 0.045, 2.2, 10)), licorice, [-4.7 + i * 0.36, 1.1, 0]);
  add(gate, cached('fnBeam', () => new THREE.BoxGeometry(9.6, 0.14, 0.14)), std(0x4a1a24, 0.5), [0, 2.2, 0]);
  const lever = group(P, [1.7, -0.2, -0.7]);
  add(lever, cached('fnLevB', () => new THREE.CylinderGeometry(0.12, 0.14, 0.12, 14)), std(0x6a3a22, 0.8), [0, 0.06, 0]);
  const stick = group(lever, [0, 0.1, 0]);
  add(stick, cached('fnLevS', () => new THREE.CylinderGeometry(0.025, 0.025, 0.6, 8)), std(0xfff4ea, 0.6), [0, 0.3, 0]);
  add(stick, cached('fnLevH', () => new THREE.SphereGeometry(0.12, 16, 12)), glossy(0xff6f9a, 0.2, 0.8), [0, 0.62, 0], { s: [1, 1, 0.5] });
  const plight = new THREE.PointLight(0xfff0d0, 5, 9, 1.6); plight.position.set(0, 1.8, -1.0); P.add(plight);
  const RS = group(P, [0, -0.2, 0]);
  const canela: Figure = buildCanela(); RS.add(canela.root); canela.root.scale.setScalar(2.0);
  const veilOnCanela = canela.head.children.find((o) => (o as THREE.Mesh).material === MAT.veil) as THREE.Mesh | undefined;
  if (veilOnCanela) { veilOnCanela.visible = false; const vm = (veilOnCanela.material as THREE.MeshPhysicalMaterial).clone(); vm.opacity = 0.45; veilOnCanela.material = vm; }
  const cravoR: Figure = buildCravo(); RS.add(cravoR.root); cravoR.root.scale.setScalar(2.0);
  const veil = veilProp(RS); veil.visible = false;
  const prR = fakeAnt('operaria', bx(3.4), bz(0.8));
  const princessR = new AntActor(prR, RS); princessR.m.root.scale.setScalar(1.6);
  princessCrown(princessR.m.head);
  const qR = fakeAnt('rainha', bx(3.6), bz(0.4)); qR.state = 'boss';
  const queenR = new AntActor(qR, RS); queenR.m.root.scale.setScalar(1.3);
  const treat = fakeSweet('cupcake', bx(1), bz(0));
  const treatA = new SweetActor(treat, false, RS); treatA.pop = 1;

  // ───────────── estado ao longo do tempo ─────────────
  // 1–2: o Cravo chega, a princesinha protege a mãe, ele se ajoelha, ela o leva
  const cravoX = (t: number) => pw(t, [[1.5, -4.2], [7.5, 0.4], [12.6, 0.4], [15.8, -1.2]], E.inOut);
  const cravoZ = (t: number) => pw(t, [[12.6, 1.2], [15.8, -4.4]], E.inOut);
  const WALTZ = [72, 81] as const;
  let prevT = 0;
  const rice = (pos: THREE.Vector3, n = 8) => fx.bits(pos, [0xffffff, 0xfff4e0, 0xffe8f0], n, 2.0, 0.03);
  function pose(t: number, dt: number) {
    ctx.time = t;
    const d = dt > 0 ? dt : 1e-4;
    const hall = t < 16 || t > 46;
    A.visible = hall; P.visible = !hall;
    // ═══ 1–2 ═══
    if (t < 16) {
      const cx = cravoX(t), cz = cravoZ(t);
      const walking = (t > 1.5 && t < 7.5) || t > 12.6;
      const kneel = env(t, 9.4, 10, 11.8, 12.4);
      cravo.root.position.set(cx, (walking ? Math.abs(Math.sin(t * 8)) * 0.05 : 0) - kneel * 0.12, cz);
      cravo.root.rotation.y = t < 7.5 ? 1.5 : t < 12.6 ? pw(t, [[7.5, 1.5], [8.4, 0.9]]) : yawTo(-0.4, -1);
      cravo.body.rotation.x = kneel * 0.3;
      const sw = walking ? Math.sin(t * 8) * 0.5 : 0;
      cravo.arms[0].rotation.x = sw; cravo.arms[1].rotation.x = -sw - kneel * 1.2;
      cravo.arms[1].rotation.z = 0.5 - (t > 12.4 ? 0.4 : 0);
      cravo.arms[0].rotation.z = 0;
      faceTick(cravo.face, d, { happy: 0.5 + kneel * 0.5, scared: env(t, 8.2, 8.5, 9.2, 9.6) * 0.5, lookX: t > 7.5 && t < 12.6 ? 0.5 : 0, lookY: -kneel * 0.4 });
      for (const [i, f] of cravo.feet.entries()) f.position.z = 0.02 + (walking ? Math.sin(t * 8 + i * Math.PI) * 0.05 : 0);
      for (const [i, w] of team.entries()) {
        const delay = w.d.off * 0.5;
        const sx = pw(t - delay, [[1.5, -4.2], [7.5, 0.4]], E.inOut) - w.d.off;
        const moving = t - delay > 1.5 && t - delay < 7.5;
        w.s.x = bx(sx); w.s.z = bz(1.2 + w.d.dz); w.s.y = moving ? Math.abs(Math.sin(t * 8 + i)) * 0.08 : 0;
        w.s.scared = env(t, 8.2, 8.5, 9.6, 10) * 0.6;
        ctx.facing = moving ? 1.3 : 0.9;
        w.a.update(d, ctx);
        w.a.m.root.position.y += bump(t, 12.4 + i * 0.1, 0.35) * 0.2;
        w.a.m.root.visible = true;
      }
      // a Rainha tonta, sentadinha
      qE.x = bx(QH.x); qE.z = bz(QH.z); qE.row = qE.z; qE.stun = 2; qE.angry = false; qE.grab = null;
      queen.cannonT = 9;
      queen.update(d, ctx);
      queen.m.root.rotation.y = antYaw(-0.5, 1);
      queen.m.root.position.y = -0.18;
      // a princesinha corre, abre caminho na frente da mãe, pula de alegria e leva o Cravo
      prE.x = bx(pw(t, [[7.8, 6.0], [9.2, 1.9], [12.6, 1.9], [15.8, -0.6]], E.out)); prE.z = bz(pw(t, [[7.8, 0.4], [9.2, -0.6], [12.6, -0.6], [15.8, -4.6]], E.out));
      prE.state = 'walk';
      princess.update(d, ctx);
      princess.m.root.visible = t > 7.6;
      princess.m.root.rotation.y = t < 9.2 ? antYaw(-1, -0.2) : t < 12.6 ? antYaw(-1, 0.6) : antYaw(-0.3, -1);
      princess.m.root.position.y = Math.abs(Math.sin(t * 8)) * 0.18 * env(t, 11.2, 11.4, 12.4, 12.6) + bump(t, 9.3, 0.3) * 0.2;
      canelaW.root.visible = false;
      arch.g.visible = false; boloA.m.root.visible = false;
      for (const g of guests) g.a.m.root.visible = false;
      for (const g of partyGuards) g.a.m.root.visible = false;
    }
    // ═══ 3–4: a salinha ═══
    if (t >= 16 && t <= 46) {
      // o Cravo entra com a princesinha
      const crX = pw(t, [[17.4, 3.0], [19.6, 0.25], [23.6, 0.25], [24.6, 0.15], [33.6, 0.15], [34.8, 0.5]], E.inOut);
      const crZ = pw(t, [[17.4, 1.4], [19.6, -0.75], [23.6, -0.75], [24.6, -0.98], [33.6, -0.98], [34.8, -0.7]], E.inOut);
      const cnX = pw(t, [[19.6, -0.5], [20.6, 0.05], [23.6, 0.05], [24.6, 0.1]], E.inOut);
      const cnZ = pw(t, [[19.6, -2.9], [20.6, -1.6], [23.6, -1.6], [24.6, -1.42]], E.inOut);
      const hug = env(t, 24.4, 25, 29.2, 29.8);
      const spin = t > 25 && t < 29 ? Math.sin((t - 25) * Math.PI / 4) * 0.4 : 0;
      const mid = new V3((crX + cnX) / 2, 0, (crZ + cnZ) / 2);
      const rel = (x: number, z: number) => { const dx = x - mid.x, dz = z - mid.z; const c = Math.cos(spin), s = Math.sin(spin); return [mid.x + dx * c - dz * s, mid.z + dx * s + dz * c]; };
      const [ax, az] = rel(crX, crZ), [bxx, bzz] = rel(cnX, cnZ);
      const crWalk = (t > 17.4 && t < 19.6) || (t > 23.6 && t < 24.6);
      cravoR.root.position.set(ax, crWalk ? Math.abs(Math.sin(t * 8)) * 0.05 : 0, az);
      const brave = env(t, 34, 34.6, 39.6, 40.4);
      cravoR.root.rotation.y = t < 19.6 ? yawTo(-1, -1) : t < 34 ? yawTo(bxx - ax, bzz - az) : pw(t, [[34, yawTo(-1, 0)], [34.6, yawTo(1, 0.6)], [40.4, yawTo(1, 0.6)], [41.2, yawTo(-0.4, 1)]]);
      const sw = crWalk ? Math.sin(t * 8) * 0.5 : 0;
      cravoR.arms[0].rotation.x = sw; cravoR.arms[1].rotation.x = -sw;
      const giveVeil = env(t, 29.8, 30.4, 31.6, 32.2);
      cravoR.arms[0].rotation.z = -hug * 1.1 - brave * 0.8 - env(t, 42, 42.6, 45, 46) * 2.0;
      cravoR.arms[1].rotation.z = 0.5 + hug * 0.9 + giveVeil * 1.2 + env(t, 42, 42.6, 45, 46) * 1.6;
      cravoR.arms[1].rotation.x += -giveVeil * 0.9;
      faceTick(cravoR.face, d, { happy: env(t, 19.6, 20.2, 33.8, 34.2) + env(t, 40.6, 41.2, 46, 47), sleep: hug > 0.6 ? 0.8 : 0, angry: brave * 0.5, lookY: 0.1 });
      // a Canela: triste na janela → corre às grades → abraço → o véu
      canela.root.position.set(bxx, (t > 19.6 && t < 20.6) || (t > 23.6 && t < 24.6) ? Math.abs(Math.sin(t * 9)) * 0.05 : 0, bzz);
      canela.root.rotation.y = t < 18.8 ? yawTo(-0.4, -1) : t < 19.6 ? pw(t, [[18.8, yawTo(-0.4, -1)], [19.4, yawTo(0.3, 1)]]) : t < 34 ? yawTo(ax - bxx, az - bzz) : t < 40.4 ? yawTo(1, 0.8) : yawTo(0.4, 1);
      const bars = env(t, 20.6, 20.9, 23.2, 23.6);
      canela.arms[0].rotation.z = -hug * 1.1 - bars * 0.6 - env(t, 42, 42.6, 45, 46) * 2.0;
      canela.arms[1].rotation.z = hug * 1.1 + bars * 0.6 + env(t, 32.2, 32.6, 33.4, 33.8) * 1.6 + env(t, 42, 42.6, 45, 46) * 2.0;
      canela.arms[0].rotation.x = canela.arms[1].rotation.x = -bars * 0.8;
      const scared = env(t, 34, 34.4, 38.6, 39.4);
      faceTick(canela.face, d, { happy: t < 18.8 ? 0 : 1 - scared, scared: scared * 0.8 + (t < 18.8 ? 0.25 : 0), sleep: hug > 0.6 ? 0.8 : 0, lookY: t < 18.8 ? 0.6 : 0.1 });
      canela.body.rotation.z = Math.sin(t * 3) * 0.05 * env(t, 20.6, 21, 23, 23.6);
      // as grades sobem quando a princesinha puxa a alavanca
      const lift = prog(t, 22.4, 23.6, E.inOut);
      gate.position.y = -0.2 + lift * 2.3;
      gate.position.z = -1.2 + Math.sin(t * 30) * 0.01 * env(t, 22.2, 22.4, 23.4, 23.6);
      stick.rotation.z = -prog(t, 21.6, 22.4, E.outBack) * 1.1;
      // o véu: do bolso do Cravo para a cabeça dela
      veil.visible = t > 29.8 && t < 32.4;
      if (veil.visible) {
        cravoR.arms[1].updateMatrixWorld(true); cravoR.arms[1].localToWorld(T.set(0.03, -0.2, 0.08)); RS.worldToLocal(T);
        const from = T.clone();
        canela.head.updateMatrixWorld(true); canela.head.localToWorld(T.set(0, 0.12, -0.02)); RS.worldToLocal(T);
        veil.position.copy(from.lerp(T, prog(t, 30.6, 32.2, E.inOut)));
        veil.rotation.set(0.1, canela.root.rotation.y, Math.sin(t * 4) * 0.1);
        veil.scale.setScalar(1.4);
      }
      if (veilOnCanela) veilOnCanela.visible = t >= 32.4;
      // a princesinha: entra, puxa a alavanca, leva o cupcake para a mãe
      prR.x = bx(pw(t, [[17.2, 3.6], [19.4, 1.9], [20.6, 1.9], [21.4, 1.95], [36.4, 1.95], [37.8, 2.4], [40.6, 2.4], [41.6, 1.4]], E.inOut));
      prR.z = bz(pw(t, [[17.2, 1.6], [19.4, -0.3], [20.6, -0.3], [21.4, -0.3], [36.4, -0.3], [37.8, 0.5], [40.6, 0.5], [41.6, 0.0]], E.inOut));
      prR.state = 'walk';
      princessR.update(d, ctx);
      princessR.m.root.rotation.y = t < 19.4 ? antYaw(-1, -1) : t < 36.4 ? antYaw(-0.4, -1) : t < 40.6 ? antYaw(1, 0.4) : antYaw(-0.6, -0.4);
      princessR.m.root.position.y = Math.abs(Math.sin(t * 8)) * 0.16 * (env(t, 23.6, 24, 27, 27.6) + env(t, 41.2, 41.6, 45, 46)) + bump(t, 22.2, 0.3) * 0.12;
      treat.x = prR.x; treat.z = prR.z;
      treatA.m.root.visible = t > 36.2 && t < 39.2;
      treatA.update(d, { ...ctx, facing: 0.6 });
      treatA.m.root.position.y += 0.55;
      const bite = prog(t, 38.4, 39.2);
      treatA.m.root.scale.setScalar(0.8 * (1 - bite * 0.9));
      // a Rainha aparece na porta, brava; prova o cupcake; fica vermelhinha e abençoa
      const qIn = prog(t, 33.6, 35.2, E.out);
      qR.x = bx(3.8 - qIn * 0.6); qR.z = bz(0.9); qR.row = qR.z;
      qR.stun = 0; qR.angry = t < 39.6;
      qR.grab = t > 39.6 ? treat : null;
      if (dt > 0 && t >= 42 && prevT < 42) queenR.cannonT = 0;
      if (t < 41) queenR.cannonT = 9;
      queenR.update(d, ctx);
      queenR.m.root.visible = t > 33.4;
      queenR.m.root.rotation.y = antYaw(-1, 0.3);
      queenR.m.head.rotation.x = bump(t, 38.6, 0.4) * 0.3;
    }
    // ═══ 5–6: a festa de casamento ═══
    if (t > 46) {
      // os noivos debaixo do arco; o beijo; a valsa
      const wz = WALTZ[0], we = WALTZ[1];
      const dance = env(t, wz, wz + 0.8, we - 0.8, we);
      const th = prog(t, wz, we, E.inOut) * Math.PI * 2 * 2.5;
      const cen = new V3(ARCH.x, 0, ARCH.z + 1.1 + dance * 0.4);
      const gap = 0.36 - env(t, 60.4, 61.2, 63.4, 64) * 0.2 - dance * 0.08;
      const aC = Math.PI + th, aN = th;
      const cxp = cen.x + Math.cos(aC) * gap, czp = cen.z + Math.sin(aC) * gap * (0.4 + dance * 0.6);
      const nxp = cen.x + Math.cos(aN) * gap, nzp = cen.z + Math.sin(aN) * gap * (0.4 + dance * 0.6);
      cravo.root.position.set(cxp, dance * Math.abs(Math.sin(t * 5)) * 0.04, czp);
      canelaW.root.visible = true; canelaW.root.position.set(nxp, dance * Math.abs(Math.sin(t * 5 + 1)) * 0.04, nzp);
      const face = env(t, 58.6, 59.4, 66, 66.8) + dance;
      cravo.root.rotation.y = face > 0.02 ? yawTo(nxp - cxp, nzp - czp) * Math.min(1, face) + 0.25 * (1 - Math.min(1, face)) : 0.25;
      canelaW.root.rotation.y = face > 0.02 ? yawTo(cxp - nxp, czp - nzp) * Math.min(1, face) - 0.25 * (1 - Math.min(1, face)) : -0.25;
      cravo.body.rotation.x = 0; cravo.root.position.y += 0;
      const kiss = env(t, 60.6, 61.2, 63.2, 63.8);
      cravo.body.rotation.z = 0; cravo.head.rotation.x = kiss * 0.2; canelaW.head.rotation.x = kiss * 0.2;
      const cheer = env(t, 66.4, 66.8, 70, 71);
      cravo.arms[0].rotation.x = cravo.arms[1].rotation.x = -dance * 0.9;
      cravo.arms[0].rotation.z = -cheer * 2.2 - dance * 0.3; cravo.arms[1].rotation.z = 0.5 + cheer * 1.8 + dance * 0.2;
      canelaW.arms[0].rotation.x = canelaW.arms[1].rotation.x = -dance * 0.9;
      canelaW.arms[0].rotation.z = -cheer * 2.2 - dance * 0.3; canelaW.arms[1].rotation.z = cheer * 2.2 + dance * 0.3;
      for (const f of cravo.feet) f.position.z = 0.02;
      faceTick(cravo.face, d, { happy: 1, sleep: kiss * 0.9 });
      faceTick(canelaW.face, d, { happy: 1, sleep: kiss * 0.9 });
      if (veilW) veilW.rotation.set(-0.3 - 0.2 * dance + Math.sin(t * 2.1) * 0.03, 0, Math.sin(t * 3.4) * 0.05 + dance * 0.18);
      // a turma do Cravo fica na primeira fila, perto dos noivos
      for (const [i, w] of team.entries()) {
        w.s.x = bx(i % 2 ? 3.1 : 0.9); w.s.z = bz(i < 2 ? -1.7 : -0.9);
        w.s.y = Math.abs(Math.sin(t * 6 + i)) * 0.08 * (cheer + dance);
        w.s.scared = 0;
        ctx.facing = i % 2 ? -1.2 : 1.2;
        w.a.update(d, ctx);
        w.a.m.root.visible = true;
      }
      // a Rainha celebra atrás do arco; a princesinha do lado
      qE.x = bx(ARCH.x); qE.z = bz(ARCH.z - 1.3); qE.row = qE.z; qE.stun = 0; qE.angry = false; qE.grab = bolo;
      if (dt > 0 && ((t >= 64.2 && prevT < 64.2) || (t >= 66.4 && prevT < 66.4))) queen.cannonT = 0;
      if (t < 50) queen.cannonT = 9;
      queen.update(d, ctx);
      queen.m.root.rotation.y = antYaw(0, 1);
      queen.m.root.position.y = 0;
      prE.x = bx(ARCH.x + 1.5); prE.z = bz(ARCH.z - 0.6); prE.state = 'walk';
      princess.update(d, ctx);
      princess.m.root.visible = true;
      princess.m.root.rotation.y = antYaw(-0.4, 1);
      princess.m.root.position.y = Math.abs(Math.sin(t * 7)) * 0.15 * (cheer + dance);
      arch.g.visible = true;
      arch.heart.scale.setScalar(1 + Math.max(0, Math.sin(t * 5)) * 0.15 + kiss * 0.4);
      boloA.m.root.visible = true; boloA.update(d, { ...ctx, facing: 0.3 });
      for (const g of guests) {
        g.a.m.root.visible = true;
        ctx.facing = g.side < 0 ? 0.9 : -0.9;
        g.s.y = Math.abs(Math.sin(t * 6 + g.i * 0.7)) * 0.1 * (cheer + dance * 0.8 + env(t, 46, 46.5, 48, 49) * 0.4);
        g.a.update(d, ctx);
      }
      for (const g of partyGuards) {
        g.a.m.root.visible = true;
        g.e.x = bx(ARCH.x + g.sd * 1.9); g.e.z = bz(ARCH.z - 0.5);
        g.a.update(d, ctx);
        g.a.m.root.rotation.y = antYaw(-g.sd * 0.6, 1);
        g.a.m.root.position.y = bump(t, 66.4 + g.i * 0.1, 0.3) * 0.15;
      }
      // arroz e confete caindo
      if (dt > 0) {
        if (t > 47 && t < 88 && Math.random() < dt * 4) rice(new V3(ARCH.x + (Math.random() - 0.5) * 3, G0 + 2.4, ARCH.z + 0.6 + (Math.random() - 0.5) * 2), 4);
        if (t > 66.4 && t < 82 && Math.random() < dt * 2) fx.confetti(new V3(ARCH.x + (Math.random() - 0.5) * 6, G0 + 2.2, ARCH.z + 1 + (Math.random() - 0.5) * 3), 14);
        if (t > 72 && t < 92 && Math.random() < dt * 1.6) { const p = new V3((Math.random() - 0.5) * 16, 4 + Math.random() * 3, -6 + Math.random() * 6); fx.sparkle(p, new THREE.Color().setHSL(Math.random(), 0.8, 0.7).multiplyScalar(2.4), 16, 1.2); fx.flash(p, new THREE.Color(1.6, 1.3, 1.6), 1.6); }
      }
    }
    void party;
    prevT = t;
  }

  // ───────────── planos ─────────────
  const S = (at: number, end: number, pos: V3L[], look: V3L[], o: Partial<Shot> = {}): Shot => ({ at, end, pos, look, ...o });
  const wp = (o: THREE.Object3D, dy = 0) => { o.getWorldPosition(T); T.y += dy; return T.clone(); };
  const R = (x: number, y: number, z: number): V3L => [60 + x, y, 60 + z];
  const shots: Shot[] = [
    // 1–2: o salão depois da batalha
    S(0, 7.6, [[-3.6, 2.6, 8.6], [-2.0, 1.4, 6.6]], [[1.6, G0 + 0.6, -1.4], [1.2, G0 + 0.4, -0.6]], { fov: 40, ease: E.inOut, focus: () => wp(queen.m.root, 0.5), band: 0.4, blur: 1.2 }),
    S(7.6, 12.4, [[1.6, 0.0, 3.6], [1.5, -0.05, 3.4]], [[1.2, G0 + 0.4, -0.4]], { fov: 34, focus: () => wp(princess.m.root, 0.3), band: 0.28, blur: 1.8 }),
    S(12.4, 16, [[2.6, 0.6, 3.4], [2.4, 0.9, 3.8]], [[0.0, G0 + 0.4, -2.6], [-0.6, G0 + 0.4, -3.6]], { fov: 36, focus: () => wp(cravo.root, 0.3), band: 0.3, blur: 1.6 }),
    // 3: a salinha, as grades, o abraço, o véu
    S(16, 19.6, [R(0.4, 0.9, 0.6), R(0.3, 0.85, 0.4)], [R(-0.6, 0.6, -2.9)], { fov: 36, focus: () => wp(canela.head), band: 0.3, blur: 1.6 }),
    S(19.6, 24.2, [R(0.6, 1.2, 2.8), R(0.5, 1.1, 2.6)], [R(0.3, 0.5, -1.3)], { fov: 44, focus: () => wp(gate, 0.6), band: 0.4, blur: 1.2 }),
    S(24.2, 29.6, [R(-1.7, 0.85, -0.4), R(-1.5, 0.8, -0.5)], [R(0.15, 0.75, -1.2)], { fov: 32, focus: () => wp(canela.head), band: 0.24, blur: 2 }),
    S(29.6, 33.6, [R(-2.0, 1.1, -0.3), R(-1.9, 1.05, -0.35)], [R(0.12, 0.85, -1.2)], { fov: 36, focus: () => wp(canela.head), band: 0.2, blur: 2.2 }),
    // 4: a Rainha na porta, o cupcake, a bênção
    S(33.6, 38, [R(-1.4, 0.8, 1.6), R(-1.3, 0.8, 1.5)], [R(2.2, 0.6, 0.2)], { fov: 42, focus: () => wp(queenR.m.root, 0.6), band: 0.4, blur: 1.2 }),
    S(38, 41.6, [R(0.4, 0.75, 2.5), R(0.5, 0.75, 2.5)], [R(2.9, 0.7, 0.8)], { fov: 34, focus: () => wp(queenR.m.head), band: 0.26, blur: 1.8 }),
    S(41.6, 46, [R(0.4, 1.2, 3.2), R(0.2, 1.4, 3.6)], [R(1.2, 0.5, -0.4)], { fov: 44, band: 0.45, blur: 1.0 }),
    // 5: a festa
    S(46, 52, [[2, 5.6, 10.4], [2, 2.6, 7.2]], [[2, G0 + 1.4, -3.4], [2, G0 + 0.8, -1.6]], { fov: 42, ease: E.inOut, band: 0.45, blur: 1.0 }),
    S(52, 55.5, [[-3.6, 1.2, 4.2], [-1.6, 1.0, 4.6]], [[-1.2, G0 + 0.2, -0.6], [0.8, G0 + 0.2, -0.6]], { fov: 38, band: 0.3, blur: 1.6 }),
    S(55.5, 58.6, [[7.6, 1.2, 4.2], [5.6, 1.0, 4.6]], [[5.2, G0 + 0.2, -0.6], [3.2, G0 + 0.2, -0.6]], { fov: 38, band: 0.3, blur: 1.6 }),
    S(58.6, 64.2, [[2.0, 0.3, 1.0], [2.0, 0.28, 0.8]], [[2.0, G0 + 0.8, -1.1]], { fov: 30, focus: () => wp(cravo.head), band: 0.2, blur: 2.4 }),
    S(64.2, 72, [[2, 1.6, 4.0], [2.4, 2.2, 5.0]], [[2, G0 + 1.0, -2.0], [2, G0 + 1.4, -2.4]], { fov: 40, focus: () => wp(queen.m.root, 0.4), band: 0.4, blur: 1.2 }),
    S(72, 81, [[2, 0.4, 2.8], [2, 0.5, 3.0]], [[2, G0 + 0.6, -0.9]], { fov: 34, cam: (u, _t, c) => { const a = (u - 0.5) * 1.0; c.pos.set(2 + Math.sin(a) * 2.0, 0.7 + u * 0.3, -0.9 + Math.cos(a) * 2.0); }, focus: () => wp(cravo.root, 0.5), band: 0.3, blur: 1.6 }),
    // 6: a câmera sobe; Fim
    S(81, 97, [[2, 1.4, 5.6], [2, 6.4, 12.0], [2, 11, 16]], [[2, G0 + 0.6, -1.6], [2, 0.6, -3.0], [2, 3, -10]], { fov: 44, ease: E.inOut, band: 0.6, blur: 0.6 }),
  ];
  const cues: Cue[] = [
    { at: 0.3, run: (s) => mus(s, 'cine_anthill', 1.2) },
    { at: 1.8, run: (s) => snd(s, 'tiny_steps', { vol: 0.45 }) },
    { at: 8.0, run: (s) => snd(s, 'tiny_steps', { vol: 0.35, pitch: 1.4 }) },
    { at: 9.3, run: (s) => snd(s, 'gasp', { vol: 0.5 }) },
    { at: 11.3, run: (s) => { snd(s, 'heart_pop', { vol: 0.6 }); fx.hearts(wp(princess.m.root, 0.5), 4, 0.5); } },
    { at: 16, run: (s) => mus(s, 'cine_love', 1.5) },
    { at: 18.9, run: (s) => snd(s, 'gasp', { vol: 0.6 }) },
    { at: 21.8, run: (s) => snd(s, 'door_creak', { vol: 0.6 }) },
    { at: 22.5, run: (s) => snd(s, 'magic', { vol: 0.5 }) },
    { at: 25, run: (s) => { snd(s, 'heart_pop'); const p = wp(canela.head, 0.2); fx.hearts(p, 10, 1.0); fx.sparkle(p, new THREE.Color(2.4, 1.4, 1.8), 14, 0.4); } },
    { at: 27, run: () => fx.hearts(wp(canela.head, 0.3), 6, 0.8) },
    { at: 30, run: (s) => snd(s, 'veil_find', { vol: 0.9 }) },
    { at: 32.4, run: (s) => { snd(s, 'sparkle', { vol: 0.7 }); fx.sparkle(wp(canela.head, 0.3), new THREE.Color(2.4, 2.2, 2.6), 18, 0.4); } },
    { at: 33.6, run: (s) => mus(s, 'cine_rainha', 0.8) },
    { at: 34.2, run: (s) => { snd(s, 'stomp', { vol: 0.6 }); stage.kick(0.3); } },
    { at: 34.6, run: (s) => snd(s, 'gasp', { vol: 0.6 }) },
    { at: 38.5, run: (s) => snd(s, 'munch', { vol: 0.6 }) },
    { at: 39.4, run: (s) => { snd(s, 'heart_pop'); fx.hearts(wp(queenR.m.head, 0.3), 8, 1.0); } },
    { at: 40, run: (s) => mus(s, 'cine_love', 1.5) },
    { at: 42, run: (s) => { snd(s, 'royal_decree'); fx.sparkle(wp(queenR.m.head, 0.6), new THREE.Color(2.6, 2.2, 1.2), 16, 0.5); } },
    { at: 42.6, run: () => { fx.hearts(wp(canela.head, 0.3), 6, 0.8); fx.hearts(wp(cravoR.head, 0.3), 6, 0.8); } },
    { at: 46, run: (s) => mus(s, 'cine_wedding', 1.0) },
    { at: 47, run: (s) => snd(s, 'wedding_bells', { vol: 0.7 }) },
    { at: 61, run: (s) => { snd(s, 'wedding_kiss'); const p = wp(cravo.head, 0.15).lerp(wp(canelaW.head, 0.15), 0.5); fx.hearts(p, 14, 1.2); fx.sparkle(p, new THREE.Color(2.6, 1.6, 2.0), 20, 0.5); } },
    { at: 64.2, run: (s) => snd(s, 'royal_decree', { vol: 0.7 }) },
    { at: 66.4, run: (s) => { snd(s, 'rice_power'); for (const g of partyGuards) rice(wp(g.a.m.root, 1.0), 20); fx.confetti(new V3(ARCH.x, G0 + 1.6, ARCH.z + 1), 50); } },
    { at: 67, run: (s) => snd(s, 'wedding_bells', { vol: 0.6 }) },
    { at: 73, run: (s) => snd(s, 'sparkle', { vol: 0.5 }) },
    { at: 76, run: (s) => snd(s, 'magic', { vol: 0.5 }) },
    { at: 81.5, run: (s) => snd(s, 'wedding_bells', { vol: 0.5 }) },
    { at: 85, run: (s) => snd(s, 'title_reveal', { vol: 0.5 }) },
    { at: 91, run: (s) => snd(s, 'studio_logo', { vol: 0.6 }) },
  ];

  try { await stage.renderer.compileAsync(scene, stage.camera); } catch { /* ok */ }

  const director = new Director(stage, root, {
    duration: 98,
    shots, cues,
    cards: [
      { at: 0.6, end: 6, kicker: 'Capítulo final', title: 'Até que a formiga nos separe' },
      { at: 85, end: 90.4, title: 'Fim', sub: 'e foram docemente felizes para sempre' },
      { at: 91, end: 96.6, kicker: 'Uma produção', title: 'Uchihadam Production' },
    ],
    black: [[0, 1], [0.8, 0], [15.6, 0], [16, 1], [16.4, 0], [45.6, 0], [46, 1], [46.4, 0], [96.4, 0], [97.8, 1]],
    bars: [[0, 0], [6, 0], [6.8, 1]],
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
