/**
 * Animações do Mundo 2. Cada doce/bicho novo tem seu jeito próprio de ficar parado, agir e reagir.
 * Funções chamadas pelo SweetActor/AntActor (actors.ts) a cada quadro.
 */
import * as THREE from 'three';
import { STATS } from '../data/defs';
import type { AntActor, Ctx, SweetActor } from './actors';
import { clamp, damp, faceTick, lerp, outBack, R, V3, type Mood } from './kit';
import { LAG_SEGS, lagParts, TEX2 } from './models2';
import { colX, rowZ } from './stage';

const W = new V3();
const worldOf = (o: THREE.Object3D, x = 0, y = 0, z = 0) => o.localToWorld(W.set(x, y, z)).clone();

/** devolve [sx, sy] (escala) para os doces novos, ou null se não for um deles */
export function animSweet2(a: SweetActor, dt: number, c: Ctx, mood: Mood): [number, number] | null {
  const s = a.s, m = a.m, p = m.p, t = a.t;
  const sq = a.sq.x;
  switch (s.type) {
    case 'limao': {
      // balança de leve; de tempos em tempos tem um arrepio azedo e solta uma névoa cítrica
      const cand = p.candy;
      a.ev.mist -= dt;
      if (a.ev.mist <= 0) { a.ev.mist = R(3.2, 4.6); a.ev.shiver = 0; c.fx.mist(worldOf(cand, 0, 0.15, 0.1), 4); }
      a.ev.shiver += dt;
      const shiv = a.ev.shiver < 0.55 ? Math.sin(a.ev.shiver * 60) * 0.06 * (1 - a.ev.shiver / 0.55) : 0;
      const dodge = a.ev.dodge;
      let rz = Math.sin(t * 1.6) * 0.06, rx = 0;
      if (dodge < 1.4) {
        // "hmpf!": se inclina para trás, toda metida, e rebola
        const u = dodge / 1.4;
        rx = -Math.sin(Math.min(1, u * 3) * Math.PI / 2) * 0.32 * (1 - u);
        rz += Math.sin(dodge * 9) * 0.25 * (1 - u);
        mood.happy = 1; mood.sleep = 0.85; mood.angry = -0.6;
      } else {
        mood.sleep = a.ev.shiver < 0.5 ? 0.9 : c.nearAnt(s) ? 0.55 : 0.38; // olhinhos apertados (azedinha)
        mood.angry = c.nearAnt(s) ? 0.55 : 0.15;
      }
      cand.rotation.z = rz; cand.rotation.x = rx;
      cand.position.y = 0.2 + Math.abs(Math.sin(t * 1.6)) * 0.008;
      p.fanL.rotation.y = Math.sin(t * 5.3) * 0.18; p.fanR.rotation.y = Math.sin(t * 4.7 + 1) * 0.18;
      p.fanL.scale.setScalar(1 + Math.sin(t * 3.1) * 0.04 + (dodge < 0.4 ? 0.15 : 0)); p.fanR.scale.setScalar(1 + Math.sin(t * 3.4 + 2) * 0.04 + (dodge < 0.4 ? 0.15 : 0));
      p.leaf.rotation.z = Math.sin(t * 2.2) * 0.15;
      const pk = m.face.mouth; if (pk) pk.scale.set(dodge < 1.4 ? 1.5 : 1 + Math.sin(t * 2) * 0.12, dodge < 1.4 ? 0.55 : 0.8, 1);
      return [(1 + shiv) / Math.sqrt(sq), sq * (1 - shiv)];
    }
    case 'pipocaCaramelada':
    case 'pipoqueira': {
      // panelinha feliz: balança, solta vapor; antes de atirar a tampa chacoalha; no tiro a tampa pula
      const pot = p.pot, lid = p.lid;
      pot.rotation.z = Math.sin(t * 2.3) * 0.05;
      pot.position.y = Math.abs(Math.sin(t * 4.6)) * 0.012;
      a.ev.steam -= dt;
      if (a.ev.steam <= 0) { a.ev.steam = R(0.7, 1.3); c.fx.steam(worldOf(lid, R(-0.15, 0.15), 0.06, R(-0.1, 0.1))); }
      const near = c.nearAnt(s) > 0;
      const ready = s.state === 'idle' && near && s.cd < 0.45 && s.cd > 0;
      const at = a.attackT;
      let ly = 0, lr = Math.sin(t * 3) * 0.03, lz = 0;
      if (at < 0.7) {
        // pula: sobe rápido, gira, cai e quica
        const up = at < 0.12 ? outBack(at / 0.12) : at < 0.45 ? 1 - ((at - 0.12) / 0.33) ** 2 : Math.abs(Math.sin((at - 0.45) / 0.25 * Math.PI)) * 0.15 * (1 - (at - 0.45) / 0.25);
        ly = up * 0.3; lr = at < 0.45 ? Math.sin(at * 14) * 0.35 : 0; lz = at < 0.45 ? at * 6 : 0;
        p.peek.scale.setScalar(1 + Math.max(0, 0.4 - at) * 1.2);
      } else if (ready) {
        ly = Math.abs(Math.sin(t * 38)) * 0.03; lr = Math.sin(t * 47) * 0.08;
        p.peek.scale.setScalar(1 + Math.abs(Math.sin(t * 30)) * 0.1);
      } else p.peek.scale.setScalar(1);
      lid.position.y = 0.375 + ly; lid.rotation.x = lr; lid.rotation.y = lz;
      if (ready) a.sq.t = 0.92; else if (at > 0.1) a.sq.t = 1;
      mood.happy = 1; mood.angry = ready ? 0.5 : 0; mood.sleep = at < 0.12 ? 0.9 : 0;
      return [1 / Math.sqrt(sq), sq];
    }
    case 'jujuba': {
      // gelatina: treme sem parar; agacha quando a formiga pisa perto; BOING!
      const gum = p.gum;
      const close = c.closest(s);
      if (s.state === 'idle' && close < 0.9 && s.cd <= 0) a.sq.t = 0.82; else if (a.attackT > 0.1) a.sq.t = 1;
      const jig = Math.sin(t * 3.3) * 0.025 + Math.sin(t * 7.1) * 0.01;
      a.tilt.t = 0;
      gum.rotation.z = a.tilt.step(dt) + Math.sin(t * 2.1) * 0.03;
      gum.rotation.x = Math.sin(t * 1.7) * 0.03;
      mood.happy = 1;
      mood.sleep = a.attackT < 0.25 ? 1 : 0;
      mood.lookX = close < 3 ? 1 : mood.lookX;
      const sx = (1 + jig) / Math.sqrt(sq), sy = sq * (1 - jig);
      return [sx, sy];
    }
    case 'pacoca': {
      const block = p.block, pile = p.pile, fg = p.fg;
      const crumbled = s.cd > 0;
      const ct = a.ev.crumble, rt = a.ev.rebuilt;
      const total = a.ev.rebuildTotal || STATS.pacoca.rebuild;
      if (crumbled) {
        block.visible = false; pile.visible = true;
        const shake = s.cd < 1.2 ? Math.sin(t * 40) * 0.012 * (1.2 - s.cd) : 0;
        for (let i = 0; i < 16; i++) {
          const ch = p['c' + i] as THREE.Mesh;
          const u = clamp(ct / 0.4, 0, 1);
          const home = ch.userData.home as THREE.Vector3, rest = ch.userData.rest as THREE.Vector3;
          // pedacinhos se aproximam devagar conforme vai se refazendo
          const back = clamp(1 - s.cd / total, 0, 1) * 0.35;
          ch.position.lerpVectors(rest, home, outBack(u) * (1 - back));
          ch.position.y += Math.sin(u * Math.PI) * 0.18 + shake;
          ch.rotation.set(ch.userData.spin.x * Math.min(ct, 0.4) + Math.sin(t * 3 + i) * 0.05, ch.userData.spin.y * Math.min(ct, 0.4), 0);
        }
        fg.position.y = damp(fg.position.y, 0.095, 10, dt);
        mood.scared = ct < 0.7 ? 1 : 0; mood.happy = ct >= 0.7 ? 1 : 0; mood.sleep = ct >= 0.7 ? 0.6 + Math.sin(t * 7) * 0.1 : 0;
        return [1, 1];
      }
      if (rt < 0.3 && pile.visible) {
        // os pedacinhos voltam voando
        const u = rt / 0.3;
        for (let i = 0; i < 16; i++) { const ch = p['c' + i] as THREE.Mesh; ch.position.lerpVectors(ch.userData.home, ch.userData.rest, u * u); ch.position.y += Math.sin(u * Math.PI) * 0.1; }
        return [1, 1];
      }
      block.visible = true; pile.visible = false;
      fg.position.y = damp(fg.position.y, 0.142, 10, dt);
      // espertinha: olhos que correm de um lado pro outro, risadinha
      const near = c.closest(s) < 2.2;
      a.ev.dart -= dt;
      if (a.ev.dart <= 0) { a.ev.dart = R(0.6, 1.8); a.ev.look = a.ev.look > 0 ? -0.8 : 1; }
      mood.lookX = near ? 1 : a.ev.look; mood.lookY = near ? 0 : 0.3;
      mood.happy = 1; mood.sleep = near ? 0.4 : 0.15;
      const giggle = near ? Math.sin(t * 22) * 0.015 : 0;
      block.position.y = giggle > 0 ? giggle : 0;
      block.rotation.y = near ? Math.sin(t * 9) * 0.04 : Math.sin(t * 0.8) * 0.03;
      const breathe = 1 + Math.sin(t * 1.8) * 0.03;
      return [1 / Math.sqrt(sq), sq * breathe];
    }
  }
  return null;
}
/** depois do faceTick: sobrancelha arqueada da paçoca (cara de arteira) */
export function faceAfter2(a: SweetActor) {
  const f = a.m.face;
  if (a.s.type === 'pacoca' && a.s.cd <= 0 && f.brows.length === 2) { f.brows[1].rotation.z += 0.45; f.brows[1].position.y += f.r * 0.25; f.brows[0].rotation.z -= 0.15; }
}

// ───────────────────────── bichos ─────────────────────────
const GAIT: Record<string, { f: number; swing: number; bob: number }> = {
  batedora: { f: 27, swing: 0.55, bob: 0.018 },
  sauva: { f: 13, swing: 0.38, bob: 0.02 },
  soldado: { f: 9.5, swing: 0.42, bob: 0.04 },
};
export function gaitOf(kind: string) { return GAIT[kind]; }

/** extras por bicho, depois do andar genérico (sauva, soldado, batedora) */
export function antExtras(act: AntActor, dt: number, c: Ctx, moving: boolean, ph: number) {
  const a = act.a, m = act.m, p = m.p, t = act.t;
  if (a.kind === 'batedora') {
    // corre inclinada para a frente, faixa e apito chacoalhando, poeirinha nos pés
    m.body.rotation.z = moving ? -0.16 : 0;
    p.tail.rotation.z = Math.sin(t * 22) * 0.35 + (moving ? 0.4 : 0);
    p.tail.rotation.x = Math.sin(t * 17) * 0.2;
    p.whistle.rotation.z = Math.sin(ph * 2) * 0.4;
    m.head.rotation.z += moving ? Math.sin(t * 30) * 0.04 : 0;
    for (const [i, g] of m.antennae.entries()) g.rotation.z = Math.sin(t * 14 + i) * 0.35 - (moving ? 0.35 : 0);
    if (moving && Math.random() < dt * 9) c.fx.puff(m.root.position.clone().add(new V3(R(0.15, 0.3), 0.04, R(-0.1, 0.1))), 0xf0d8c0, 1, 0.22);
  }
  if (a.kind === 'sauva') {
    const leaf = p.leaf;
    const on = !act.capGone;
    // folha balança no passo e dá um tranco quando leva um tiro
    act.leafJolt.t = 0;
    const j = act.leafJolt.step(dt);
    if (on) { leaf.rotation.x = 0.12 + Math.sin(ph * 0.5) * 0.08; leaf.rotation.z = -0.42 + j + Math.sin(t * 1.3) * 0.05; }
    for (const L of m.legs) if (L.i === 0) L.hip.rotation.z = damp(L.hip.rotation.z, on ? 1.1 : 0, 8, dt);
    m.head.rotation.z = on ? 0.18 + j * 0.3 : m.head.rotation.z;
    if (!on && act.capT < 1.2) m.head.rotation.y = Math.sin(act.capT * 12) * 0.4 * (1 - act.capT / 1.2); // procura a folha
  }
  if (a.kind === 'soldado') {
    // pisa forte, gingando; mandíbulas abrem e fecham
    m.body.rotation.x = moving ? Math.sin(ph) * 0.06 : 0;
    const clack = Math.max(0, Math.sin(t * 3.2)) ** 4;
    let jaw = 0.12 + clack * 0.25;
    const u = act.shoveT;
    if (u < 0.8) {
      // empurrão: recua, investe com a cabeça, volta
      const off = u < 0.16 ? -0.14 * (u / 0.16) : u < 0.3 ? lerp(-0.14, 0.24, (u - 0.16) / 0.14) : 0.24 * Math.max(0, 1 - (u - 0.3) / 0.5);
      m.body.position.x = off;
      m.body.rotation.z = u < 0.16 ? 0.15 * (u / 0.16) : u < 0.3 ? lerp(0.15, -0.25, (u - 0.16) / 0.14) : -0.25 * Math.max(0, 1 - (u - 0.3) / 0.5);
      jaw = u < 0.3 ? 0.55 : 0.1;
    } else m.body.position.x = damp(m.body.position.x, 0, 8, dt);
    p.jawL.rotation.y = -jaw; p.jawR.rotation.y = jaw;
    p.helm.rotation.z = Math.sin(ph) * 0.03;
  }
}

/** o grilo: anda devagar, canta de vez em quando e pula por cima do primeiro doce */
export function animGrilo(act: AntActor, dt: number, c: Ctx, sq: number) {
  const a = act.a, m = act.m, p = m.p, t = act.t;
  const stun = a.stun > 0;
  const hop = a.state === 'hop';
  const moving = a.state === 'walk' && !stun;
  const ph = t * 11 * (a.slow > 0 ? 0.45 : 1);
  for (const L of m.legs) {
    if (moving) { L.hip.rotation.y = Math.sin(ph + L.ph) * 0.4; L.hip.rotation.x = Math.max(0, Math.cos(ph + L.ph)) * 0.25 * L.s; }
    else if (hop) { L.hip.rotation.y = damp(L.hip.rotation.y, -0.5, 10, dt); L.hip.rotation.z = damp(L.hip.rotation.z, 0.5, 10, dt); }
    else { L.hip.rotation.y = damp(L.hip.rotation.y, 0, 8, dt); L.hip.rotation.x = 0; L.hip.rotation.z = damp(L.hip.rotation.z, 0, 8, dt); }
  }
  // pernas de trás: dobradas andando; no pulo estica tudo
  let femur = -0.05 + (moving ? Math.sin(ph * 0.5) * 0.06 : 0), tibia = 0.0, pitch = 0, wing = 0;
  if (hop) {
    const u = clamp(a.hopT / 0.6, 0, 1);
    act.landT = 0;
    // empurra o chão (coxa desce, canela estica para trás) e voa com as pernas esticadas
    if (u < 0.18) { femur = lerp(-0.3, 0.55, u / 0.18); tibia = lerp(0.5, -1.0, u / 0.18); }
    else { femur = lerp(0.55, 0.15, (u - 0.18) / 0.82); tibia = lerp(-1.0, -0.25, (u - 0.18) / 0.82); }
    pitch = u < 0.5 ? 0.45 * Math.sin(u * Math.PI) : -0.35 * Math.sin(u * Math.PI);
    wing = Math.sin(u * Math.PI);
    if (Math.random() < dt * 25) c.fx.sparkle(m.root.position.clone().add(new V3(0.2, 0.2, 0)), new THREE.Color(1.6, 2.6, 1.2), 1, 0.15);
  } else if (act.landT < 0.35) {
    // aterrissa amortecendo
    act.landT += dt;
    const u = act.landT / 0.35;
    femur = lerp(-0.35, -0.05, u); tibia = lerp(0.55, 0, u);
    if (act.landT - dt <= 0) { act.sq.x = 0.72; c.fx.puff(m.root.position.clone().add(new V3(0, 0.05, 0)), 0xf0e0c8, 3, 0.35); }
  }
  // canto: esfrega as asas e solta uma notinha
  act.chirpT -= dt;
  let rub = 0;
  if (act.chirpT < 0) {
    rub = Math.sin(t * 70) * 0.18;
    if (act.chirpT < -0.7) { act.chirpT = R(3.5, 7); }
    else if (act.chirpT + dt >= 0) { c.fx.note(m.root.position.clone().add(new V3(0, 0.7, 0))); c.sfx('cricket_chirp', a.x, 0.25); }
  }
  p.hipL.rotation.z = femur; p.hipR.rotation.z = femur;
  p.kneeL.rotation.z = tibia; p.kneeR.rotation.z = tibia;
  p.wingL.rotation.x = -0.18 - wing * 0.9 + rub; p.wingR.rotation.x = 0.18 + wing * 0.9 - rub;
  p.wingL.rotation.z = -0.1 + wing * 0.3; p.wingR.rotation.z = -0.1 + wing * 0.3;
  m.body.rotation.z = damp(m.body.rotation.z, pitch, 12, dt);
  m.body.position.y = 0.22 + (moving ? Math.abs(Math.sin(ph)) * 0.015 : 0);
  m.head.rotation.z = Math.sin(t * 2.1) * 0.06 + (stun ? Math.sin(t * 10) * 0.3 : 0);
  for (const [i, g] of m.antennae.entries()) { g.rotation.x = Math.sin(t * 2.3 + i * 1.3) * 0.18; g.rotation.z = Math.sin(t * 1.7 + i) * 0.12 + (hop ? -0.3 : 0); }
  const s = 1.1;
  m.body.scale.set(s / Math.sqrt(sq), s * sq, s / Math.sqrt(sq));
  faceTick(m.face, dt, { lookY: 0.2, scared: stun ? 0.7 : 0, happy: hop ? 1 : 0.5 });
}

/** Dona Lagarta: rastejar em onda, mastigar, casulo, Borboleta-Rainha */
export function animLagarta(act: AntActor, dt: number, c: Ctx, sq: number) {
  const a = act.a, m = act.m, t = act.t;
  const L = lagParts(m);
  const P = a.lagPhase;
  if (act.lagLast !== P) { act.lagLast = P; act.lagT = 0; }
  act.lagT += dt;
  const pt = act.lagT;
  const o = m.root;
  // brilho do feitiço nos olhos (fraquinho, como a rainha)
  const spell = 0.45 + Math.sin(t * 2.2) * 0.12;
  for (const g of L.eyeGlow) (g.material as THREE.SpriteMaterial).opacity = spell * 0.7;
  for (const i of L.iris) i.emissiveIntensity = spell * 1.5;
  L.stars.visible = a.stun > 0 && P !== 'fly';
  L.stars.rotation.y += dt * 6;
  const dead = a.state === 'dead';

  if (P === 'fly') {
    L.cat.visible = false;
    L.cocoon.visible = false;
    L.fly.visible = true;
    const u = clamp(pt / 0.8, 0, 1);
    L.fly.scale.setScalar(lerp(0.3, 1, outBack(u)) * 1.5);
    // bater de asas: rápido para subir, plana às vezes
    const glide = Math.max(0, Math.sin(t * 0.9)) > 0.85;
    const fl = glide ? 0.15 + Math.sin(t * 3) * 0.08 : Math.sin(t * 8.5) * 0.75 + 0.15;
    const unfold = lerp(1.4, 0, outBack(u));
    L.wings[0].rotation.x = -fl - unfold; L.wings[1].rotation.x = fl + unfold;
    const vz = (a.z - act.prevZ) / Math.max(dt, 1e-3);
    const vx = (a.x - act.prevX) / Math.max(dt, 1e-3);
    o.position.y = (dead ? a.y : 1.1) + Math.sin(t * 8.5 + 1.2) * (glide ? 0.02 : 0.08) - Math.min(0.25, Math.abs(vz) * 0.2);
    L.fly.rotation.x = damp(L.fly.rotation.x, clamp(-vz * 0.5, -0.5, 0.5) * (vx < 0 ? -1 : 1), 5, dt); // inclina nas curvas
    L.fly.rotation.z = 0.12 + Math.sin(t * 8.5) * 0.04;
    L.bflyAnt.forEach((g, i) => { g.rotation.z = Math.sin(t * 3 + i) * 0.12; });
    if (Math.random() < dt * 6) c.fx.sparkle(worldOf(L.fly, -0.4, 0, 0), new THREE.Color(R(2, 3), R(1.2, 2.2), R(2, 3)), 1, 0.3);
    if (a.stun > 0) L.bflyHead.rotation.z = Math.sin(t * 10) * 0.3; else L.bflyHead.rotation.z = Math.sin(t * 1.5) * 0.08;
    faceTick(L.bflyFace, dt, { lookY: -0.3, lookX: 0.6, happy: 1, angry: a.stun > 0 ? 0 : 0.35, scared: a.stun > 0 || dead ? 0.8 : 0 });
    if (dead) { L.fly.rotation.z = damp(L.fly.rotation.z, 1.2, 3, dt); o.position.y = Math.max(0.1, 1.1 - a.deadT * 0.9); L.wings[0].rotation.x = -0.2; L.wings[1].rotation.x = 0.2; }
    return;
  }
  L.fly.visible = false;
  if (P === 'cocoon') {
    o.position.y = 0;
    // a lagarta se enrola (segmentos sobem em espiral) e o casulo cresce em volta
    const wrap = clamp(pt / 1.3, 0, 1);
    L.cat.visible = wrap < 0.95;
    L.segs.forEach((g, i) => {
      const k = i / (LAG_SEGS - 1);
      const a0 = k * Math.PI * 3.2;
      const tx = Math.cos(a0) * 0.18, ty = 0.2 + k * 1.1, tz = Math.sin(a0) * 0.18;
      g.position.x = lerp(-0.05 - i * 0.3, tx, outBack(wrap)); g.position.y = lerp(g.userData.r, ty, wrap); g.position.z = lerp(0, tz, wrap);
      g.scale.setScalar(1 - wrap * 0.4);
    });
    L.head.position.set(lerp(0.32, 0.05, wrap), lerp(0.6, 1.35, wrap), 0);
    L.cocoon.visible = true;
    L.cocoon.position.y = 0;
    const grow = clamp((pt - 0.3) / 1.2, 0, 1);
    L.cocoon.scale.set(lerp(0.3, 1, outBack(grow)), lerp(0.1, 1, grow), lerp(0.3, 1, outBack(grow)));
    L.thread.geometry.setDrawRange(0, Math.floor(clamp(pt / 1.6, 0, 1) * (L.thread.geometry.index?.count ?? 0) / 6) * 6);
    // pulsa, balança cada vez mais perto de abrir
    const k = clamp(a.lagT / 7, 0, 1);
    const sm = L.shell.material as THREE.MeshStandardMaterial;
    sm.emissiveIntensity = 0.25 + (0.2 + k * 0.5) * (0.5 + 0.5 * Math.sin(t * (2.5 + k * 9)));
    (L.cocoonGlow.material as THREE.SpriteMaterial).opacity = clamp(pt - 0.6, 0, 1) * (0.25 + k * 0.4) * (0.7 + 0.3 * Math.sin(t * (2.5 + k * 9)));
    const wob = k > 0.45 ? Math.sin(t * (6 + k * 18)) * 0.06 * k : Math.sin(t * 1.2) * 0.015;
    L.cocoon.rotation.z = wob; L.cocoon.rotation.x = Math.cos(t * 5.3) * wob * 0.5;
    if (Math.random() < dt * (1 + k * 6)) c.fx.sparkle(worldOf(L.cocoon, R(-0.4, 0.4), R(0.3, 1.5), R(-0.4, 0.4)), new THREE.Color(2.2, 1.6, 3), 1, 0.2);
    faceTick(m.face, dt, { sleep: 1 });
    return;
  }
  // rastejando / mastigando
  L.cocoon.visible = false; L.cat.visible = true;
  o.position.y = 0;
  const stun = a.stun > 0;
  const munch = P === 'munch';
  const crawl = !munch && !stun && !dead;
  const sp = a.slow > 0 ? 0.55 : 1;
  act.wave += dt * (crawl ? 4.2 * sp : munch ? 1.2 : 0);
  const w = act.wave;
  L.segs.forEach((g, i) => {
    const ph = w - i * 0.8;
    const lift = Math.max(0, Math.sin(ph));
    g.position.x = damp(g.position.x, -0.05 - i * 0.3 + Math.sin(ph - 0.6) * 0.035, 10, dt);
    g.position.y = damp(g.position.y, g.userData.r + lift * 0.13, 12, dt);
    g.position.z = damp(g.position.z, Math.sin(w * 0.5 - i * 0.5) * 0.03 * (crawl ? 1 : 0), 6, dt);
    g.scale.set(1 + lift * 0.06, 1 - lift * 0.04, 1);
  });
  // cabeça: balança gulosa; mastigando abaixa e mastiga o doce
  const hx = munch ? 0.48 : 0.32, hy = munch ? 0.45 + Math.abs(Math.sin(t * 9)) * 0.05 : 0.6 + Math.sin(w + 0.6) * 0.04;
  L.head.position.x = damp(L.head.position.x, hx, 8, dt);
  L.head.position.y = damp(L.head.position.y, hy, 10, dt);
  L.head.position.z = 0;
  L.head.rotation.y = damp(L.head.rotation.y, munch ? 0.25 : 0.55, 5, dt);
  L.head.rotation.z = munch ? -0.25 + Math.sin(t * 9) * 0.12 : stun ? Math.sin(t * 9) * 0.25 : Math.sin(t * 1.9) * 0.06;
  L.hat.rotation.z = 0.22 + Math.sin(w * 1 + 1) * 0.05;
  L.necklace.rotation.x = Math.sin(w) * 0.05;
  if (m.face.mouthO && m.face.mouth) {
    // mastigando: abre e fecha a boca, com a linguinha
    faceTick(m.face, dt, { lookY: -0.2, lookX: munch ? 0.6 : 0.3, happy: 1, angry: munch ? 0 : 0.25, scared: stun ? 0.7 : dead ? 1 : 0, sleep: munch ? 0.5 : 0 });
    if (munch && !stun) {
      const open = Math.sin(t * 9) > 0;
      m.face.mouth.visible = !open; m.face.mouthO.visible = open; m.face.mouthO.scale.set(1.3, open ? 1.3 : 0.4, 1);
      L.jaw.visible = open;
      if (open && Math.random() < dt * 8 && a.grab) c.fx.bits(new V3(colX(a.grab.x) + R(-0.1, 0.2), 0.35, rowZ(a.grab.z) + R(-0.15, 0.15)), [0x4a2414, 0xffb3c8, 0xfff4ec, 0xd9a466], 2, 1.2, 0.035);
    } else { L.jaw.visible = false; }
  }
  if (dead) { o.rotation.z = damp(o.rotation.z, 0.9, 4, dt); o.position.y = Math.sin(clamp(a.deadT / 0.4, 0, 1) * Math.PI) * 0.2; }
  const s = 1.0;
  L.cat.scale.set(s / Math.sqrt(sq), s * sq, s / Math.sqrt(sq));
}
