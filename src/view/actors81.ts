/**
 * Animações do Mundo Secreto III (O Banquete Proibido). Chamadas pelo SweetActor/AntActor (actors.ts).
 */
import * as THREE from 'three';
import type { AntActor, Ctx, SweetActor } from './actors';
import { clamp, damp, faceTick, V3, type Mood } from './kit';

/** devolve [sx, sy] para os doces do banquete, ou null se não for um deles */
export function animSweet81(a: SweetActor, dt: number, c: Ctx, mood: Mood): [number, number] | null {
  const s = a.s, p = a.m.p, t = a.t;
  const sq = a.sq.x;
  switch (s.type) {
    case 'trufa': {
      const kick = a.attackT < 0.25 ? Math.sin((a.attackT / 0.25) * Math.PI) : 0;
      p.tf.rotation.z = -kick * 0.2;
      p.mono.rotation.z = Math.sin(t * 2) * 0.1;
      mood.happy = 1; mood.angry = kick > 0 ? 0.8 : 0;
      return [(1 + kick * 0.05) / Math.sqrt(sq), sq];
    }
    case 'manjar': {
      const wave = a.ev.dodge < 0.6 ? Math.sin((a.ev.dodge / 0.6) * Math.PI * 4) * (1 - a.ev.dodge / 0.6) : 0;
      const jig = Math.sin(t * 6) * 0.02 + wave * 0.12;
      p.mj.rotation.z = jig * 0.6;
      mood.happy = 1;
      return [(1 - jig) / Math.sqrt(sq), sq * (1 + jig)];
    }
    case 'sonho': {
      const puff = a.attackT < 0.5 ? Math.sin((a.attackT / 0.5) * Math.PI) * 0.1 : 0;
      p.sn.rotation.y = Math.sin(t * 0.7) * 0.2;
      mood.happy = 1; mood.sleep = 0.3;
      return [(1 + puff) / Math.sqrt(sq), sq * (1 + puff * 0.6)];
    }
    case 'pave': {
      const grab = s.grabbers.length > 0;
      p.pv.rotation.z = grab ? Math.sin(t * 14) * 0.02 : 0;
      mood.happy = grab ? 0 : 1; mood.angry = grab ? 0.6 : 0;
      return [1 / Math.sqrt(sq), sq];
    }
  }
  return null;
}

// ───────────────────────── bichos ─────────────────────────
export const GAIT81: Record<string, { f: number; swing: number; bob: number }> = {
  garcom: { f: 16, swing: 0.4, bob: 0.02 },
  mosca: { f: 10, swing: 0.2, bob: 0 },
  barata: { f: 26, swing: 0.5, bob: 0.01 },
};
export const ANT_SCALE81: Record<string, number> = { garcom: 1.05, mosca: 0.95, barata: 1.05 };

export function antExtras81(act: AntActor, dt: number, c: Ctx, moving: boolean) {
  const a = act.a, m = act.m, p = m.p, t = act.t, o = m.root;
  if (a.kind === 'garcom') {
    // bandeja equilibrada no alto; carregando, o doce vai em cima da bandeja
    p.tray.rotation.z = Math.sin(t * 3) * 0.06; p.tray.rotation.x = Math.sin(t * 2.3) * 0.05;
    p.tray.visible = a.state !== 'carry';
  }
  if (a.kind === 'mosca') {
    const flying = a.state === 'fly';
    if (flying) o.position.y = 0.85 + Math.sin(t * 5) * 0.08;
    const f = flying ? Math.sin(t * 40) * 0.6 : 0;
    p.wingL.rotation.x = 0.3 + f; p.wingR.rotation.x = -0.3 - f;
  }
  if (a.kind === 'barata' && m.cap) m.cap.rotation.z = moving ? Math.sin(t * 20) * 0.03 : 0;
}

/** Rei Escaravelho: anda majestoso, a capa balança; bate o garfo-cetro para a mesa girar */
export function animEscaravelho(act: AntActor, dt: number, c: Ctx, sq: number) {
  const a = act.a, m = act.m, p = m.p, t = act.t, o = m.root;
  const stun = a.stun > 0;
  (p.stars as THREE.Group).visible = stun;
  (p.stars as THREE.Group).rotation.y += dt * 6;
  o.position.y = 0;
  const walking = !a.grab && !stun;
  const g = t * (a.angry ? 6.5 : 4.5);
  for (const L of m.legs) {
    L.hip.rotation.y = walking ? Math.sin(g + L.ph) * 0.35 : damp(L.hip.rotation.y, 0, 6, dt);
    L.hip.rotation.x = walking ? Math.max(0, Math.cos(g + L.ph)) * 0.26 * L.s : 0;
  }
  m.body.position.y = 0.34 + (walking ? Math.abs(Math.sin(g)) * 0.02 : 0);
  m.body.rotation.x = clamp((a.row - a.z) * 1.0, -0.4, 0.4);
  p.cape.rotation.y = Math.sin(t * 1.2) * 0.08;
  act.cannonT += dt;
  const bang = act.cannonT < 1.0 ? Math.sin((act.cannonT / 1.0) * Math.PI) : 0;
  const arm = (m.arms ?? [])[0];
  if (arm) arm.rotation.z = damp(arm.rotation.z, a.grab ? 1.0 : bang ? 1.7 : 0.2 + Math.sin(t * 1.4) * 0.1, 10, dt);
  m.head.rotation.z = stun ? Math.sin(t * 8) * 0.3 : bang * 0.2 + Math.sin(t * 1.3) * 0.05;
  if (bang && Math.random() < dt * 12) c.fx.sparkle(o.position.clone().add(new V3(0.6, 1.4, 0.3)), new THREE.Color(2.6, 2.2, 1.0), 1, 0.2);
  if (Math.random() < dt * 1.5) c.fx.sparkle(o.position.clone().add(new V3((Math.random() - 0.5) * 0.8, 0.9, (Math.random() - 0.5) * 0.6)), new THREE.Color(2.6, 2.0, 0.8), 1, 0.15);
  m.body.scale.set(2.1 / Math.sqrt(sq), 2.1 * sq, 2.1 / Math.sqrt(sq));
  faceTick(m.face, dt, { lookY: 0.1, angry: stun ? 0 : a.angry ? 1 : 0.4, happy: a.grab ? 1 : 0, scared: stun ? 0.8 : 0 });
}
