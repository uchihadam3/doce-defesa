/**
 * Animações do Mundo 6 (Vulcão de Caramelo). Chamadas pelo SweetActor/AntActor (actors.ts) a cada quadro.
 */
import * as THREE from 'three';
import type { AntActor, Ctx, SweetActor } from './actors';
import { clamp, damp, faceTick, R, V3, type Mood } from './kit';
import { buildCaramelShell } from './models6';

/** devolve [sx, sy] para os doces do Mundo 6, ou null se não for um deles */
export function animSweet6(a: SweetActor, dt: number, c: Ctx, mood: Mood): [number, number] | null {
  const s = a.s, m = a.m, p = m.p, t = a.t;
  const sq = a.sq.x;
  switch (s.type) {
    case 'guardaChuva': {
      // o bombonzinho segura firme; o guarda-chuva gira devagar e treme quando segura uma bolha
      const hit = a.ev.dodge < 0.6;
      p.canopy.rotation.y += dt * (0.4 + (hit ? 6 : 0));
      p.um.rotation.z = Math.sin(t * 1.3) * 0.05 + (hit ? Math.sin(a.ev.dodge * 40) * 0.12 : 0);
      p.bon.position.y = 0.2 + Math.abs(Math.sin(t * 2)) * 0.01;
      mood.happy = 1; mood.scared = hit ? 0.4 : 0;
      return [1 / Math.sqrt(sq), sq];
    }
    case 'balaPicante': {
      // a bala gira de raiva e as pontas do papel batem; antes de cuspir fogo infla
      const near = c.nearAnt(s);
      p.candy.rotation.x = Math.sin(t * 2) * 0.1;
      p.wrapL.rotation.x = Math.sin(t * 9) * 0.4; p.wrapR.rotation.x = -Math.sin(t * 9) * 0.4;
      const fl = p.flame as THREE.Sprite; fl.material.opacity = 0.3 + Math.sin(t * 12) * 0.1 + (a.attackT < 0.3 ? 0.5 : 0);
      if (s.state === 'idle' && near > 0 && s.cd < 0.3 && s.cd > 0) a.sq.t = 1.15; else if (a.attackT > 0.1) a.sq.t = 1;
      mood.angry = near > 0 ? 1 : 0.5;
      return [Math.sqrt(sq), 1 / Math.sqrt(sq)];
    }
    case 'peMel':
    case 'peDeMoleque': {
      // pesadão e carrancudo; quando alguém espeta a mão nele, ele dá um sorrisinho
      const grabbed = s.grabbers.length > 0;
      mood.angry = grabbed ? 0 : 0.7; mood.happy = grabbed ? 1 : 0;
      p.brick.rotation.z = grabbed ? Math.sin(t * 30) * 0.02 : 0;
      const breathe = 1 + Math.sin(t * 1.2) * 0.015;
      return [breathe / Math.sqrt(sq), sq * (2 - breathe)];
    }
    case 'quindimCoco':
    case 'quindim': {
      // balança como gelatina; ao soltar torrão dá uma tremidinha
      const wob = Math.sin(t * 5) * 0.03 + (a.attackT < 0.5 ? Math.sin(a.attackT * 30) * 0.08 * (1 - a.attackT / 0.5) : 0);
      (p.glow as THREE.Sprite).material.opacity = 0.25 + Math.sin(t * 2) * 0.08;
      mood.happy = 1;
      return [(1 + wob) / Math.sqrt(sq), sq * (1 - wob)];
    }
    case 'cupcakePimenta': {
      const breathe = 1 + Math.sin(t * 2.4) * 0.025;
      if (s.state === 'idle' && c.nearAnt(s) > 0 && s.cd < 0.18 && s.cd > 0) a.sq.t = 0.84; else if (a.attackT > 0.1) a.sq.t = 1;
      p.swirl.rotation.y += dt * (0.4 + (a.attackT < 0.3 ? 8 : 0));
      (p.flame as THREE.Sprite).material.opacity = 0.3 + Math.sin(t * 10) * 0.1;
      mood.happy = 1; mood.angry = c.nearAnt(s) > 0 ? 0.6 : 0;
      return [breathe / Math.sqrt(sq), sq * (2 - breathe)];
    }
  }
  return null;
}

/** doce grudado pelo caramelo: casca âmbar em volta, parado */
export function caramelSweet(a: SweetActor, dt: number, mood: Mood) {
  const on = (a.s.caramel ?? 0) > 0 && a.s.state === 'idle';
  if (on && !a.shell) { a.shell = buildCaramelShell(); a.m.root.add(a.shell); a.shell.scale.setScalar(0.01); }
  if (!a.shell) return false;
  const k = damp(a.shell.scale.x, on ? 1 : 0.01, on ? 12 : 6, dt);
  a.shell.scale.setScalar(k);
  a.shell.visible = k > 0.03;
  if (on) { mood.scared = 0.4; mood.happy = 0; mood.sleep = 0.3; }
  return on;
}

// ───────────────────────── bichos ─────────────────────────
export const GAIT6: Record<string, { f: number; swing: number; bob: number }> = {
  brasinha: { f: 18, swing: 0.45, bob: 0.025 },
  tatu: { f: 20, swing: 0.4, bob: 0.01 },
  cupim: { f: 16, swing: 0.4, bob: 0.02 },
};
export const ANT_SCALE6: Record<string, number> = { brasinha: 1.05, tatu: 1.15, cupim: 1.0 };
export const ANT_Y6: Record<string, number> = { tatu: 0.2, cupim: 0.22 };

export function antExtras6(act: AntActor, dt: number, c: Ctx, moving: boolean) {
  const a = act.a, m = act.m, p = m.p, t = act.t, o = m.root;
  if (a.kind === 'brasinha') {
    (p.flame as THREE.Sprite).material.opacity = 0.6 + Math.sin(t * 17) * 0.2;
    (p.glow as THREE.Sprite).material.opacity = 0.3 + Math.sin(t * 5) * 0.1;
    for (const mat of m.mats) if (mat.emissiveMap) mat.emissiveIntensity = 0.9 + Math.sin(t * 6) * 0.3;
    if (Math.random() < dt * 5) c.fx.sparkle(o.position.clone().add(new V3(R(-0.1, 0.2), 0.4, R(-0.1, 0.1))), new THREE.Color(2.4, 1.2, 0.3), 1, 0.1);
  }
  if (a.kind === 'tatu') {
    const rolling = !!a.rolling && a.state === 'walk';
    (p.ball as THREE.Group).visible = rolling;
    m.body.visible = !rolling;
    if (rolling) { (p.ball as THREE.Group).rotation.z += dt * 9; o.position.y = Math.abs(Math.sin(t * 9)) * 0.03; if (Math.random() < dt * 6) c.fx.trail(o.position.clone().add(new V3(0.2, 0.04, R(-0.1, 0.1))), 0xc8a080, 0.03); }
  }
  if (a.kind === 'cupim') {
    // roendo: mandíbulas batendo e farelinhos voando
    const chewing = !!a.chew && a.state === 'walk';
    const k = chewing ? Math.sin(t * 22) * 0.35 : Math.sin(t * 3) * 0.08;
    (p.mandL as THREE.Mesh).rotation.y = 0.4 + k; (p.mandR as THREE.Mesh).rotation.y = -0.4 - k;
    (p.crumbs as THREE.Group).visible = chewing;
    if (chewing) { m.head.rotation.z = Math.sin(t * 22) * 0.08; if (Math.random() < dt * 8) c.fx.crumbs(o.position.clone().add(new V3(-0.25, 0.25, R(-0.1, 0.1))), 1, 0.5); }
  }
  void moving;
}

/** General Escorpião: anda de lado com as pinças em guarda, ergue a cauda para ferroar */
export function animEscorpiao(act: AntActor, dt: number, c: Ctx, sq: number) {
  const a = act.a, m = act.m, p = m.p, t = act.t, o = m.root;
  const stun = a.stun > 0;
  (p.stars as THREE.Group).visible = stun;
  (p.stars as THREE.Group).rotation.y += dt * 6;
  o.position.y = 0;
  const walking = !a.grab && !stun;
  const g = t * 6;
  for (const L of m.legs) {
    L.hip.rotation.y = walking ? Math.sin(g + L.ph + L.i) * 0.3 : damp(L.hip.rotation.y, 0, 6, dt);
    L.hip.rotation.x = walking ? Math.max(0, Math.cos(g + L.ph + L.i)) * 0.25 * L.s : 0;
  }
  m.body.position.y = 0.42 + (walking ? Math.abs(Math.sin(g)) * 0.015 : 0);
  m.body.rotation.x = clamp((a.row - a.z) * 1.0, -0.4, 0.4);
  // a cauda: balança, e na ferroada estica para a frente
  act.cannonT += dt;
  const sting = act.cannonT < 0.7 ? Math.sin((act.cannonT / 0.7) * Math.PI) : 0;
  for (let i = 0; i < 5; i++) { const sg = p['seg' + i]; sg.rotation.z = -0.5 - sting * 0.25 + Math.sin(t * 2 + i * 0.6) * 0.06 * (1 - sting); }
  (p.stingGlow as THREE.Sprite).material.opacity = 0.5 + Math.sin(t * 6) * 0.2 + sting * 0.5;
  // pinças: abrem e fecham; agarrando, apertam o doce
  for (const [i, arm] of (m.arms ?? []).entries()) {
    const jaw = arm.userData.jaw as THREE.Mesh; const sd = jaw.userData.sd as number;
    jaw.rotation.y = sd * (a.grab ? 0.1 : 0.35 + Math.sin(t * 5 + i) * 0.25);
    arm.rotation.y = damp(arm.rotation.y, a.grab ? -sd * 0.3 : stun ? sd * 0.4 : Math.sin(t * 1.5 + i) * 0.15, 8, dt);
    arm.rotation.z = damp(arm.rotation.z, a.grab ? 0.4 : 0, 8, dt);
  }
  p.cap.rotation.z = a.angry ? Math.sin(t * 20) * 0.05 : 0;
  m.head.rotation.z = stun ? Math.sin(t * 8) * 0.3 : Math.sin(t * 1.4) * 0.05;
  if (a.angry && Math.random() < dt * 4) c.fx.puff(o.position.clone().add(new V3(R(-0.2, 0.2), 1.3, R(-0.2, 0.2))), 0x8a5a4a, 1, 0.3);
  const S = 2.0;
  m.body.scale.set(S / Math.sqrt(sq), S * sq, S / Math.sqrt(sq));
  faceTick(m.face, dt, { lookY: 0.1, angry: stun ? 0 : 1, happy: a.grab ? 1 : 0, scared: stun ? 0.8 : 0 });
}
