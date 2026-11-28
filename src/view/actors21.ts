/**
 * Animações do Mundo Secreto I (Fábrica de Chiclete). Chamadas pelo SweetActor/AntActor (actors.ts).
 */
import * as THREE from 'three';
import type { AntActor, Ctx, SweetActor } from './actors';
import { clamp, damp, faceTick, V3, type Mood } from './kit';
import { buildBubble, buildGumBlob } from './models21';

/** devolve [sx, sy] para os doces da fábrica, ou null se não for um deles */
export function animSweet21(a: SweetActor, dt: number, c: Ctx, mood: Mood): [number, number] | null {
  const s = a.s, p = a.m.p, t = a.t;
  const sq = a.sq.x;
  switch (s.type) {
    case 'chiclete': {
      // masca, masca… a bola cresce antes de soprar
      const ready = s.state === 'idle' && s.cd < 1.2 && c.nearAnt(s) > 0;
      const grow = ready ? 1 - clamp(s.cd / 1.2, 0, 1) : 0;
      const after = a.attackT < 0.25 ? 1 - a.attackT / 0.25 : 0;
      (p.bub as THREE.Mesh).scale.setScalar(0.25 + grow * 1.2 - after * 0.2);
      (p.bub as THREE.Mesh).visible = grow > 0.05 || after > 0;
      p.ck.rotation.z = Math.sin(t * 6) * 0.04 * (1 - grow);
      const chew = 1 + Math.sin(t * 9) * 0.04 * (1 - grow);
      mood.happy = 1;
      return [chew / Math.sqrt(sq), sq / chew];
    }
    case 'confete': {
      const kick = a.attackT < 0.15 ? Math.sin((a.attackT / 0.15) * Math.PI) : 0;
      p.pile.position.y = 0.44 + kick * 0.05;
      p.pile.rotation.y = t * 0.6;
      p.tb.rotation.z = -kick * 0.08;
      mood.happy = 1; mood.angry = (s.burst ?? 0) > 0 ? 0.6 : 0;
      return [(1 + kick * 0.06) / Math.sqrt(sq), sq * (1 - kick * 0.05)];
    }
    case 'mariaMole': {
      // fofa: balança; quando agarram, aperta e prepara o BOING
      const grab = s.grabbers.length > 0;
      const boing = a.ev.dodge < 0.5 ? Math.sin((a.ev.dodge / 0.5) * Math.PI * 2) * (1 - a.ev.dodge / 0.5) : 0;
      const squeeze = grab ? 0.88 + Math.sin(t * 10) * 0.03 : 1;
      p.mm.rotation.z = Math.sin(t * 1.7) * 0.03;
      mood.happy = grab ? 0 : 1; mood.angry = grab ? 0.7 : 0;
      const k = squeeze * (1 + boing * 0.25);
      return [(2 - k) / Math.sqrt(sq), k * sq];
    }
    case 'pudim': {
      const jig = Math.sin(t * 7) * 0.025 + (a.attackT < 0.3 ? Math.sin((a.attackT / 0.3) * Math.PI * 3) * 0.06 * (1 - a.attackT / 0.3) : 0);
      p.pd.rotation.z = jig * 0.5;
      mood.happy = 1;
      return [(1 - jig) / Math.sqrt(sq), sq * (1 + jig)];
    }
  }
  return null;
}

/** doce colado pela chicleteira: aparece a bola de chiclete grudada em cima */
export function gumSweet(a: SweetActor, dt: number, mood: Mood) {
  const on = (a.s.gum ?? 0) > 0 && a.s.state === 'idle';
  const ud = a.m.root.userData as { gum?: THREE.Group };
  if (on && !ud.gum) { ud.gum = buildGumBlob(); ud.gum.position.set(0, 0.55, 0.1); a.m.root.add(ud.gum); ud.gum.scale.setScalar(0.01); }
  if (!ud.gum) return;
  const k = damp(ud.gum.scale.x, on ? 1 : 0.01, on ? 14 : 6, dt);
  ud.gum.scale.setScalar(k);
  ud.gum.visible = k > 0.03;
  if (on) { mood.scared = 0.5; mood.happy = 0; ud.gum.rotation.y += dt * 0.5; }
}

// ───────────────────────── bichos ─────────────────────────
export const GAIT21: Record<string, { f: number; swing: number; bob: number }> = {
  robo: { f: 24, swing: 0.35, bob: 0.01 },
  chicleteira: { f: 15, swing: 0.45, bob: 0.03 },
  empilhadeira: { f: 12, swing: 0.4, bob: 0.015 },
};
export const ANT_SCALE21: Record<string, number> = { robo: 1.05, chicleteira: 1.0, empilhadeira: 1.15 };

export function antExtras21(act: AntActor, dt: number, c: Ctx, moving: boolean) {
  const a = act.a, m = act.m, p = m.p, t = act.t, o = m.root;
  if (a.kind === 'robo') {
    // a chave gira rápido correndo; parada, gira devagar dando corda
    const winding = (a.windT ?? 0) > 2.0;
    p.key.rotation.y += dt * (winding ? 4 : moving ? 14 : 2);
    if (winding) { for (const L of m.legs) { L.hip.rotation.y = damp(L.hip.rotation.y, 0, 12, dt); } m.body.rotation.z = Math.sin(t * 20) * 0.03; }
  }
  if (a.kind === 'chicleteira') {
    const b = p.bub as THREE.Mesh;
    b.scale.setScalar(0.6 + Math.max(0, Math.sin(t * 1.6)) * 0.9);
  }
  if (a.kind === 'empilhadeira') {
    const lift = a.state === 'grab' || a.state === 'carry' ? 1 : 0;
    p.fork.position.y = damp(p.fork.position.y, -0.12 + lift * 0.12, 6, dt);
    p.helm.rotation.z = Math.sin(t * 3) * 0.03;
  }
  // presa numa bolha de chiclete: flutua dentro da bolha, girando devagar
  const ud = o.userData as { bub?: THREE.Group };
  const inB = (a.bubble ?? 0) > 0 && a.state !== 'dead';
  if (inB && !ud.bub) { ud.bub = buildBubble(); ud.bub.position.set(0, 0.3, 0); o.add(ud.bub); ud.bub.scale.setScalar(0.01); }
  if (ud.bub) {
    const k = damp(ud.bub.scale.x, inB ? 1 : 0.01, inB ? 10 : 20, dt);
    ud.bub.scale.setScalar(k * (1 + Math.sin(t * 5) * 0.03));
    ud.bub.visible = k > 0.05;
  }
  if (inB) {
    o.position.y = 0.35 + Math.sin(t * 2.5) * 0.06;
    m.body.rotation.z = Math.sin(t * 1.3) * 0.25;
    for (const L of m.legs) L.hip.rotation.y = Math.sin(t * 14 + L.ph) * 0.4;
  }
}

/** Doutor Gafanhoto: anda com as patas da frente, pernonas de trás dobradas; pula e puxa a alavanca */
export function animGafanhoto(act: AntActor, dt: number, c: Ctx, sq: number) {
  const a = act.a, m = act.m, p = m.p, t = act.t, o = m.root;
  const stun = a.stun > 0;
  (p.stars as THREE.Group).visible = stun;
  (p.stars as THREE.Group).rotation.y += dt * 6;
  const air = a.y > 0.02;
  o.position.y = air ? Math.sin(clamp(a.y / 1.2, 0, 1) * Math.PI * 0.5) * 1.1 : 0;
  const walking = !a.grab && !stun && !air;
  const g = t * (a.angry ? 7 : 5);
  for (const L of m.legs) {
    L.hip.rotation.y = walking ? Math.sin(g + L.ph) * 0.35 : damp(L.hip.rotation.y, 0, 6, dt);
    L.hip.rotation.x = walking ? Math.max(0, Math.cos(g + L.ph)) * 0.25 * L.s : 0;
  }
  // as pernas de trás esticam no pulo
  const ext = air ? 1 : 0;
  for (const h of [p.hindL, p.hindR]) {
    h.rotation.z = damp(h.rotation.z, ext ? -0.9 : 0, ext ? 18 : 6, dt);
    (h.userData.shin as THREE.Object3D).rotation.z = damp((h.userData.shin as THREE.Object3D).rotation.z, ext ? 1.2 : 0, ext ? 18 : 6, dt);
  }
  m.body.position.y = 0.34 + (walking ? Math.abs(Math.sin(g)) * 0.02 : 0);
  m.body.rotation.x = clamp((a.row - a.z) * 1.0, -0.4, 0.4);
  m.body.rotation.z = air ? 0.25 : 0;
  // a alavanca: ergue a prancheta e bate
  act.cannonT += dt;
  const lever = act.cannonT < 1.0 ? Math.sin((act.cannonT / 1.0) * Math.PI) : 0;
  const arm = (m.arms ?? [])[0];
  if (arm) arm.rotation.z = damp(arm.rotation.z, a.grab ? 1.0 : lever ? 1.8 : 0.3 + Math.sin(t * 1.6) * 0.1, 10, dt);
  m.head.rotation.z = stun ? Math.sin(t * 8) * 0.3 : lever * 0.25 + Math.sin(t * 1.4) * 0.05;
  for (const [i, an] of m.antennae.entries()) an.rotation.z = Math.sin(t * 4 + i) * 0.3;
  if (lever && Math.random() < dt * 14) c.fx.sparkle(o.position.clone().add(new V3(0.6, 1.5, 0.3)), new THREE.Color(1.4, 2.4, 1.4), 1, 0.2);
  if (a.angry && Math.random() < dt * 3) c.fx.puff(o.position.clone().add(new V3(0.3, 1.2, 0)), 0xd8f0c8, 1, 0.3);
  const S = 1.0;
  m.body.scale.set(S / Math.sqrt(sq) * 2.0, S * sq * 2.0, S / Math.sqrt(sq) * 2.0);
  faceTick(m.face, dt, { lookY: 0.1, angry: stun ? 0 : a.angry ? 1 : 0.4, happy: a.grab ? 1 : 0, scared: stun ? 0.8 : 0 });
}
