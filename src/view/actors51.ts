/**
 * Animações do Mundo Secreto II (Caverna de Rapadura). Chamadas pelo SweetActor/AntActor (actors.ts).
 */
import * as THREE from 'three';
import type { AntActor, Ctx, SweetActor } from './actors';
import { clamp, damp, faceTick, R, V3, type Mood } from './kit';
import { buildRubble } from './models51';

/** devolve [sx, sy] para os doces da caverna, ou null se não for um deles */
export function animSweet51(a: SweetActor, dt: number, c: Ctx, mood: Mood): [number, number] | null {
  const s = a.s, p = a.m.p, t = a.t;
  const sq = a.sq.x;
  switch (s.type) {
    case 'rapadura': {
      const thud = a.ev.dodge < 0.4 ? Math.sin((a.ev.dodge / 0.4) * Math.PI * 3) * (1 - a.ev.dodge / 0.4) : 0;
      p.rp.rotation.z = thud * 0.06;
      mood.happy = s.grabbers.length ? 0 : 1; mood.angry = s.grabbers.length ? 0.6 : 0;
      return [(1 + thud * 0.05) / Math.sqrt(sq), sq * (1 - thud * 0.06)];
    }
    case 'balaDeCoco': {
      const kick = a.attackT < 0.2 ? Math.sin((a.attackT / 0.2) * Math.PI) : 0;
      p.bc.rotation.x = Math.sin(t * 1.5) * 0.1 + kick * 0.6;
      p.bc.position.x = -kick * 0.05;
      mood.happy = 1;
      return [1 / Math.sqrt(sq), sq];
    }
    case 'pamonha': {
      const puff = a.attackT < 0.5 ? Math.sin((a.attackT / 0.5) * Math.PI) * 0.12 : 0;
      p.pm.rotation.z = Math.sin(t * 1.2) * 0.05;
      (p.peek as THREE.Mesh).position.y = 0.1 + Math.max(0, Math.sin(t * 0.8)) * 0.02;
      mood.happy = 1; mood.sleep = 0.2;
      return [(1 + puff) / Math.sqrt(sq), sq * (1 + puff * 0.5)];
    }
    case 'quebraQueixo': {
      const bite = a.ev.dodge < 0.6 ? 1 - a.ev.dodge / 0.6 : 0;
      p.pull.scale.y = 1 + Math.sin(t * 2) * 0.15 + bite * 0.8;
      p.qq.rotation.z = Math.sin(t * 1.4) * 0.03 + bite * Math.sin(t * 30) * 0.04;
      mood.happy = bite ? 0 : 1; mood.angry = bite ? 1 : 0;
      return [1 / Math.sqrt(sq), sq];
    }
  }
  return null;
}

/** doce soterrado: um montinho de pedras de rapadura em cima */
export function rockSweet(a: SweetActor, dt: number, mood: Mood) {
  const on = (a.s.rock ?? 0) > 0 && a.s.state === 'idle';
  const ud = a.m.root.userData as { rubble?: THREE.Group };
  if (on && !ud.rubble) { ud.rubble = buildRubble(); ud.rubble.position.set(0, 0.35, 0.05); a.m.root.add(ud.rubble); ud.rubble.scale.setScalar(0.01); }
  if (!ud.rubble) return;
  const k = damp(ud.rubble.scale.x, on ? 1.4 : 0.01, on ? 16 : 6, dt);
  ud.rubble.scale.setScalar(k);
  ud.rubble.visible = k > 0.03;
  if (on) { mood.scared = 0.6; mood.happy = 0; mood.sleep = 0.4; }
}

// ───────────────────────── bichos ─────────────────────────
export const GAIT51: Record<string, { f: number; swing: number; bob: number }> = {
  rinoceronte: { f: 12, swing: 0.35, bob: 0.015 },
  morcego: { f: 10, swing: 0.2, bob: 0 },
  minhoca: { f: 6, swing: 0, bob: 0 },
};
export const ANT_SCALE51: Record<string, number> = { rinoceronte: 1.2, morcego: 1.0, minhoca: 1.0 };

export function antExtras51(act: AntActor, dt: number, c: Ctx, moving: boolean) {
  const a = act.a, m = act.m, p = m.p, t = act.t, o = m.root;
  if (a.kind === 'morcego') {
    const flying = a.state === 'fly';
    if (flying) o.position.y = 0.9 + Math.sin(t * 3) * 0.1;
    const f = flying ? Math.sin(t * 16) * 0.8 : Math.sin(t * 2) * 0.1;
    p.wingL.rotation.x = f; p.wingR.rotation.x = -f;
    m.body.rotation.z = flying ? Math.sin(t * 16) * 0.05 : 0;
  }
  if (a.kind === 'minhoca') {
    // embaixo da terra: some, e um montinho de terra anda; ao brotar, sobe do chão
    o.visible = a.state !== 'dig';
    if (a.state === 'dig' && Math.random() < dt * 12) c.fx.dirt(o.position.clone().add(new V3(R(-0.1, 0.2), 0.05, R(-0.1, 0.1))), 1);
    if (a.state === 'emerge') m.body.position.y = 0.12 - (1 - clamp(a.t / 0.7, 0, 1)) * 0.3;
    for (let i = 0; i < 6; i++) { const sg = p['s' + i]; sg.position.y = Math.sin(t * 8 - i * 0.9) * (moving ? 0.035 : 0.01); sg.position.z = Math.sin(t * 4 - i * 0.7) * 0.02; }
  }
  if (a.kind === 'rinoceronte' && m.cap) m.cap.rotation.z = moving ? Math.sin(t * 6) * 0.06 : 0;
}

/** Dona Toupeira: anda devagar, cava e some no chão, e brota em outra faixa */
export function animToupeira(act: AntActor, dt: number, c: Ctx, sq: number) {
  const a = act.a, m = act.m, p = m.p, t = act.t, o = m.root;
  const stun = a.stun > 0;
  (p.stars as THREE.Group).visible = stun;
  (p.stars as THREE.Group).rotation.y += dt * 6;
  const under = (a.tunT ?? 0) > 0;
  act.surfT += dt;
  const rise = clamp(act.surfT / 0.8, 0, 1);
  o.position.y = under ? damp(o.position.y, -1.4, 6, dt) : -1.2 * (1 - rise);
  if ((under || rise < 1) && Math.random() < dt * 20) c.fx.dirt(o.position.clone().setY(0.05).add(new V3(R(-0.4, 0.4), 0, R(-0.3, 0.3))), 2);
  const walking = !a.grab && !stun && !under;
  const g = t * (a.angry ? 6 : 4.5);
  for (const L of m.legs) {
    L.hip.rotation.y = walking ? Math.sin(g + L.ph) * 0.35 : damp(L.hip.rotation.y, 0, 6, dt);
    L.hip.rotation.x = walking ? Math.max(0, Math.cos(g + L.ph)) * 0.25 * L.s : 0;
  }
  m.body.position.y = 0.36 + (walking ? Math.abs(Math.sin(g)) * 0.02 : 0);
  m.body.rotation.x = clamp((a.row - a.z) * 1.0, -0.4, 0.4);
  const dig = under ? Math.sin(t * 14) : 0;
  const arm = (m.arms ?? [])[0];
  if (arm) arm.rotation.z = damp(arm.rotation.z, a.grab ? 1.0 : under ? 1.2 + dig * 0.6 : 0.2 + Math.sin(t * 1.5) * 0.15, 12, dt);
  m.head.rotation.z = stun ? Math.sin(t * 8) * 0.3 : Math.sin(t * 1.3) * 0.06;
  m.body.rotation.z = under ? 0.5 : 0;
  if (a.angry && Math.random() < dt * 3) c.fx.puff(o.position.clone().add(new V3(0.3, 1.0, 0)), 0xb89a7a, 1, 0.3);
  m.body.scale.set(2.0 / Math.sqrt(sq), 2.0 * sq, 2.0 / Math.sqrt(sq));
  faceTick(m.face, dt, { lookY: 0.1, angry: stun ? 0 : a.angry ? 1 : 0.4, happy: a.grab ? 1 : 0, scared: stun ? 0.8 : 0 });
}
