/**
 * Animações do Mundo 7 (Vila dos Biscoitos). Chamadas pelo SweetActor/AntActor (actors.ts) a cada quadro.
 */
import * as THREE from 'three';
import type { AntActor, Ctx, SweetActor } from './actors';
import { clamp, damp, faceTick, lerp, R, V3, type Mood } from './kit';
import { colX } from './stage';

/** devolve [sx, sy] para os doces do Mundo 7, ou null se não for um deles */
export function animSweet7(a: SweetActor, dt: number, c: Ctx, mood: Mood): [number, number] | null {
  const s = a.s, m = a.m, p = m.p, t = a.t;
  const sq = a.sq.x;
  switch (s.type) {
    case 'gengibreGlace':
    case 'gengibre': {
      // balança de um pé para o outro; arremessa o disco com o braço inteiro
      const at = a.attackT;
      const wind = s.state === 'idle' && c.nearAnt(s) > 0 && s.cd < 0.35 && s.cd > 0;
      p.armR.rotation.z = damp(p.armR.rotation.z, at < 0.2 ? -1.4 : wind ? 1.2 : Math.sin(t * 2) * 0.15, 14, dt);
      p.armL.rotation.z = Math.sin(t * 2 + 1) * 0.15;
      p.disc.visible = at > 0.6 || at > 9;
      p.man.rotation.z = Math.sin(t * 3) * 0.06;
      p.legL.position.y = 0.08 + Math.max(0, Math.sin(t * 3)) * 0.02; p.legR.position.y = 0.08 + Math.max(0, -Math.sin(t * 3)) * 0.02;
      mood.happy = 1; mood.angry = wind ? 0.6 : 0;
      return [1 / Math.sqrt(sq), sq];
    }
    case 'waferChoc':
    case 'wafer': {
      const grabbed = s.grabbers.length > 0;
      mood.angry = grabbed ? 1 : 0.6;
      p.blk.rotation.z = grabbed ? Math.sin(t * 30) * 0.02 : 0;
      const breathe = 1 + Math.sin(t * 1.1) * 0.012;
      return [breathe / Math.sqrt(sq), sq * (2 - breathe)];
    }
    case 'biscoitoSorte': {
      // abre de surpresa, o papelzinho pula para fora e brilha
      const u = a.ev.dodge;
      const open = u < 1.6 ? Math.sin(clamp(u / 1.6, 0, 1) * Math.PI) : 0;
      p.L.rotation.z = open * 0.6; p.R.rotation.z = -open * 0.6;
      p.paper.position.y = 0.02 + open * 0.22; p.paper.rotation.y = 0.3 + open * 2;
      (p.glow as THREE.Sprite).material.opacity = open * 0.7;
      p.ck.position.y = 0.2 + Math.abs(Math.sin(t * 1.6)) * 0.015 + open * 0.08;
      mood.happy = 1; mood.sleep = open ? 0 : 0.3;
      return [1 / Math.sqrt(sq), sq];
    }
    case 'macaronCoco':
    case 'macaron': {
      // a tampa abre como uma boca e fecha na mordida
      const near = c.closest(s) < 1.4;
      const bite = a.attackT < 0.4 ? Math.sin((a.attackT / 0.4) * Math.PI) : 0;
      const gape = near && !bite ? 0.35 + Math.sin(t * 6) * 0.08 : 0;
      p.top.rotation.z = damp(p.top.rotation.z, bite ? -0.05 : gape, 20, dt);
      p.top.position.y = 0.07 + gape * 0.12 - bite * 0.02;
      p.mac.position.x = bite * 0.12;
      mood.angry = near ? 1 : 0.3; mood.happy = bite ? 1 : 0;
      return [(1 + bite * 0.15) / Math.sqrt(sq), sq * (1 - bite * 0.1)];
    }
  }
  return null;
}

// ───────────────────────── bichos ─────────────────────────
export const GAIT7: Record<string, { f: number; swing: number; bob: number }> = {
  joaninha: { f: 20, swing: 0.4, bob: 0.015 },
  pedreira: { f: 15, swing: 0.45, bob: 0.025 },
  caracol: { f: 4, swing: 0, bob: 0 },
};
export const ANT_SCALE7: Record<string, number> = { joaninha: 1.1, caracol: 1.25, pedreira: 1.05 };
export const ANT_Y7: Record<string, number> = { joaninha: 0.2, caracol: 0.12 };

export function antExtras7(act: AntActor, dt: number, c: Ctx, moving: boolean) {
  const a = act.a, m = act.m, p = m.p, t = act.t, o = m.root;
  if (a.kind === 'joaninha') {
    // o voo por cima do doce: o casco abre e as asinhas batem
    const H = 0.55;
    const flying = act.hopT < H;
    if (flying) {
      const u = act.hopT / H;
      o.position.x = lerp(colX(act.hopFrom), colX(a.x), u);
      o.position.y = Math.sin(u * Math.PI) * 0.9;
    }
    p.coverL.rotation.x = damp(p.coverL.rotation.x, flying ? 0.9 : 0, 14, dt); p.coverR.rotation.x = damp(p.coverR.rotation.x, flying ? -0.9 : 0, 14, dt);
    (p.wingL as THREE.Mesh).visible = (p.wingR as THREE.Mesh).visible = flying;
    if (flying) { (p.wingL as THREE.Mesh).rotation.x = Math.sin(t * 40) * 0.5; (p.wingR as THREE.Mesh).rotation.x = -Math.sin(t * 40) * 0.5; }
  }
  if (a.kind === 'caracol') {
    // escorrega devagar (o corpo estica e encolhe); escondido, só a concha aparece
    const hide = (a.hideT ?? 0) > 0;
    act.hideK = damp(act.hideK, hide ? 1 : 0, 12, dt);
    const k = act.hideK;
    (p.foot as THREE.Mesh).scale.set(1 - k * 0.6, 1 - k * 0.5, 0.9);
    m.head.scale.setScalar(Math.max(0.01, 1 - k));
    (p.shell as THREE.Group).position.y = 0.2 - k * 0.08;
    const stretch = moving && !hide ? Math.sin(t * 4) * 0.06 : 0;
    m.body.scale.x *= 1 + stretch;
    for (const st of m.antennae) st.rotation.z = Math.sin(t * 2 + st.position.z * 20) * 0.2;
    if (moving && !hide && Math.random() < dt * 4) c.fx.trail(o.position.clone().add(new V3(0.3, 0.02, R(-0.05, 0.05))), 0xd8f0c0, 0.03);
  }
  if (a.kind === 'pedreira') {
    // construindo: bate a colher no muro
    const building = a.stun > 0 && a.built;
    (p.tool as THREE.Group).rotation.z = building ? Math.sin(t * 18) * 0.8 : Math.sin(t * 4) * 0.1;
    if (building && Math.random() < dt * 8) c.fx.crumbs(o.position.clone().add(new V3(-0.4, 0.25, R(-0.1, 0.1))), 1, 0.5);
    p.hat.rotation.z = Math.sin(t * 3) * 0.05;
  }
}

/** Madame Centopeia: os gomos ondulam, cem tênis marcham, e o pisão levanta a frente */
export function animCentopeia(act: AntActor, dt: number, c: Ctx, sq: number) {
  const a = act.a, m = act.m, p = m.p, t = act.t, o = m.root;
  const stun = a.stun > 0;
  (p.stars as THREE.Group).visible = stun;
  (p.stars as THREE.Group).rotation.y += dt * 6;
  o.position.y = 0;
  const walking = !a.grab && !stun;
  const g = t * (a.angry ? 11 : 8);
  for (let i = 0; i < 7; i++) {
    const sg = p['seg' + i];
    sg.position.y = walking ? Math.abs(Math.sin(g * 0.5 + i * 0.7)) * 0.03 : 0;
    sg.position.z = Math.sin(t * 2 + i * 0.8) * 0.03 + clamp((a.row - a.z) * 0.15 * i, -0.3, 0.3);
  }
  for (const L of m.legs) L.hip.rotation.z = walking ? Math.sin(g + L.ph + L.i * 0.6) * 0.5 : damp(L.hip.rotation.z, 0, 6, dt);
  act.cannonT += dt;
  const stomp = act.cannonT < 0.6 ? Math.sin((act.cannonT / 0.6) * Math.PI) : 0;
  m.body.rotation.z = stomp * 0.35 + (a.grab ? 0.25 + Math.sin(t * 16) * 0.05 : 0);
  m.body.position.y = 0.36 + stomp * 0.15;
  m.head.rotation.z = stun ? Math.sin(t * 8) * 0.3 : Math.sin(t * 1.7) * 0.08;
  p.hat.rotation.z = Math.sin(t * 2.5) * 0.08;
  if (walking && Math.random() < dt * 6) c.fx.puff(o.position.clone().add(new V3(R(0.2, 1.4), 0.04, R(-0.2, 0.2))), 0xe8c890, 1, 0.25);
  const S = 1.8;
  m.body.scale.set(S / Math.sqrt(sq), S * sq, S / Math.sqrt(sq));
  faceTick(m.face, dt, { lookY: 0.1, angry: stun ? 0 : a.angry ? 1 : 0.4, happy: a.grab ? 1 : 0.3, scared: stun ? 0.8 : 0 });
}
