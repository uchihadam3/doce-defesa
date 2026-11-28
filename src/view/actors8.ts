/**
 * Animações do Mundo 8 (Formigueiro Real). Chamadas pelo SweetActor/AntActor (actors.ts) a cada quadro.
 */
import * as THREE from 'three';
import type { AntActor, Ctx, SweetActor } from './actors';
import { clamp, damp, faceTick, R, V3, type Mood } from './kit';

/** devolve [sx, sy] para os doces do Mundo 8, ou null se não for um deles */
export function animSweet8(a: SweetActor, dt: number, c: Ctx, mood: Mood): [number, number] | null {
  const s = a.s, m = a.m, p = m.p, t = a.t;
  const sq = a.sq.x;
  switch (s.type) {
    case 'cajuCoco':
    case 'cajuzinho': {
      const pump = a.attackT < 0.4 ? Math.sin((a.attackT / 0.4) * Math.PI) * 0.12 : 0;
      p.cj.rotation.z = Math.sin(t * 2.2) * 0.06;
      p.nut.rotation.z = 1.2 + Math.sin(t * 3) * 0.15;
      mood.happy = 1;
      return [(1 + pump) / Math.sqrt(sq), sq * (1 + pump * 0.6)];
    }
    case 'olhoSogra': {
      // o olho segue a formiga mais perto; no olhar bravo a pálpebra baixa e a ameixa treme
      const near = c.closest(s);
      const glare = a.ev.dodge < 1.2 ? 1 - a.ev.dodge / 1.2 : 0;
      (p.pupil as THREE.Mesh).position.x = damp((p.pupil as THREE.Mesh).position.x, near < 4 ? 0.035 : Math.sin(t * 0.7) * 0.03, 6, dt);
      (p.pupil as THREE.Mesh).position.y = Math.sin(t * 0.5) * 0.01;
      (p.lid as THREE.Mesh).rotation.x = damp((p.lid as THREE.Mesh).rotation.x, glare > 0 ? 0.25 : near < 4 ? -0.05 : -0.4, 10, dt);
      (p.brow as THREE.Mesh).rotation.z = Math.PI / 2 + 0.25 + glare * 0.3;
      (p.brow as THREE.Mesh).position.y = 0.16 - glare * 0.03;
      p.pr.rotation.z = glare ? Math.sin(t * 40) * 0.04 : Math.sin(t * 1.1) * 0.03;
      return [(1 + glare * 0.08) / Math.sqrt(sq), sq];
    }
    case 'camafeuGlace':
    case 'camafeu': {
      const at = a.attackT;
      const wind = s.state === 'idle' && c.nearAnt(s) > 0 && s.cd < 0.3 && s.cd > 0;
      if (wind) a.sq.t = 0.86; else if (at > 0.1) a.sq.t = 1;
      p.nut.visible = at > 0.5;
      p.nut.scale.setScalar(clamp((at - 0.5) / 0.3, 0.01, 1));
      p.cm.rotation.y = Math.sin(t * 0.8) * 0.2;
      mood.happy = 1; mood.angry = wind ? 0.6 : 0;
      return [1 / Math.sqrt(sq), sq];
    }
    case 'paoDeLo': {
      // fofo: afunda quando agarram, balança quando respira
      const grab = s.grabbers.length > 0;
      const squish = grab ? 0.85 + Math.sin(t * 8) * 0.03 : 1 + Math.sin(t * 1.3) * 0.02;
      mood.happy = grab ? 0 : 1; mood.scared = grab ? 0.4 : 0; mood.sleep = grab ? 0 : 0.3;
      return [(2 - squish) / Math.sqrt(sq), squish * sq];
    }
    case 'boloNoivos': {
      p.heart.scale.setScalar(1.2 + Math.max(0, Math.sin(t * 5)) * 0.25);
      p.heart.rotation.y = Math.sin(t * 1.2) * 0.4;
      if (Math.random() < dt * 0.6) c.fx.hearts(m.root.position.clone().add(new V3(0, 0.9, 0)), 1, 0.5);
      mood.happy = 1;
      return [1 / Math.sqrt(sq), sq];
    }
  }
  return null;
}

// ───────────────────────── bichos ─────────────────────────
export const GAIT8: Record<string, { f: number; swing: number; bob: number }> = {
  guarda: { f: 14, swing: 0.45, bob: 0.03 },
  cavadora: { f: 17, swing: 0.45, bob: 0.025 },
  alada: { f: 18, swing: 0.4, bob: 0.02 },
};

export function antExtras8(act: AntActor, dt: number, c: Ctx, moving: boolean) {
  const a = act.a, m = act.m, p = m.p, t = act.t, o = m.root;
  // dentro do túnel: some; ao sair, brota do buraco
  o.visible = a.state !== 'tunnel';
  if (a.state === 'emerge' && a.kind !== 'mineira') {
    const u = clamp(a.t / 0.6, 0, 1);
    m.body.position.y -= (1 - u) * 0.35;
    if (Math.random() < dt * 10 && u < 1) c.fx.dirt(o.position.clone().add(new V3(R(-0.1, 0.1), 0.05, R(-0.1, 0.1))), 1);
  }
  if (a.kind === 'guarda') {
    p.spear.rotation.z = moving ? Math.sin(t * 7) * 0.08 : 0;
    p.helm.rotation.z = Math.sin(t * 3) * 0.03;
  }
  if (a.kind === 'cavadora') {
    p.shovel.rotation.z = moving ? Math.sin(t * 9) * 0.3 : Math.sin(t * 2) * 0.1;
  }
  if (a.kind === 'alada') {
    // voando: asas batem rápido e ela fica no alto
    const flying = a.state === 'fly';
    if (flying) { o.position.y = 0.75 + Math.sin(t * 4) * 0.08; for (const L of m.legs) L.hip.rotation.z = 0.4; }
    const f = flying ? Math.sin(t * 34) * 0.6 : Math.sin(t * 2) * 0.05;
    p.wingL.rotation.x = 0.2 + f; p.wingR.rotation.x = -0.2 - f;
    p.wingL.rotation.z = p.wingR.rotation.z = flying ? 0 : -0.5;
  }
}

/** Rainha Formiga: anda majestosa, o manto balança; ergue o cetro para dar ordens */
export function animRainha(act: AntActor, dt: number, c: Ctx, sq: number) {
  const a = act.a, m = act.m, p = m.p, t = act.t, o = m.root;
  const stun = a.stun > 0;
  (p.stars as THREE.Group).visible = stun;
  (p.stars as THREE.Group).rotation.y += dt * 6;
  o.position.y = 0;
  const walking = !a.grab && !stun;
  const g = t * (a.angry ? 7 : 5);
  for (const L of m.legs) {
    L.hip.rotation.y = walking ? Math.sin(g + L.ph) * 0.35 : damp(L.hip.rotation.y, 0, 6, dt);
    L.hip.rotation.x = walking ? Math.max(0, Math.cos(g + L.ph)) * 0.28 * L.s : 0;
  }
  m.body.position.y = 0.36 + (walking ? Math.abs(Math.sin(g)) * 0.02 : 0);
  m.body.rotation.x = clamp((a.row - a.z) * 1.0, -0.4, 0.4);
  p.abd.rotation.z = Math.sin(t * 1.5) * 0.04;
  p.cape.rotation.y = Math.sin(t * 1.2) * 0.08; p.cape.rotation.z = walking ? Math.sin(g) * 0.05 : 0;
  act.cannonT += dt;
  const decree = act.cannonT < 1.2 ? Math.sin((act.cannonT / 1.2) * Math.PI) : 0;
  const arm = (m.arms ?? [])[0];
  if (arm) arm.rotation.z = damp(arm.rotation.z, a.grab ? 1.0 : decree ? 1.6 : 0.2 + Math.sin(t * 1.4) * 0.1, 10, dt);
  m.head.rotation.z = stun ? Math.sin(t * 8) * 0.3 : decree * 0.2 + Math.sin(t * 1.3) * 0.05;
  if (decree && Math.random() < dt * 12) c.fx.sparkle(o.position.clone().add(new V3(0.6, 1.6, 0.3)), new THREE.Color(2.6, 2.2, 1.2), 1, 0.2);
  if (a.angry && Math.random() < dt * 3) c.fx.sparkle(o.position.clone().add(new V3(R(-0.4, 0.4), 1.5, R(-0.3, 0.3))), new THREE.Color(2.4, 1.2, 1.6), 1, 0.2);
  const S = 2.2;
  m.body.scale.set(S / Math.sqrt(sq), S * sq, S / Math.sqrt(sq));
  faceTick(m.face, dt, { lookY: 0.1, angry: stun ? 0 : a.angry ? 1 : 0.5, happy: a.grab ? 1 : 0, scared: stun ? 0.8 : 0 });
}
