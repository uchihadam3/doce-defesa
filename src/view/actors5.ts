/**
 * Animações do Mundo 5 (Picos de Sorvete). Chamadas pelo SweetActor/AntActor (actors.ts) a cada quadro.
 */
import * as THREE from 'three';
import { STATS } from '../data/defs';
import type { AntActor, Ctx, SweetActor } from './actors';
import { clamp, damp, faceTick, lerp, R, V3, type Mood } from './kit';
import { buildIceBlock } from './models5';
import { colX } from './stage';

const ICY = new THREE.Color(0.25, 0.55, 0.9);

function steamTick(g: THREE.Object3D | undefined, t: number, k = 1) {
  if (!g) return;
  for (const ch of g.children) {
    const sp = ch as THREE.Sprite; const u = ((t * 0.45 * k + (sp.userData.k as number)) % 1);
    sp.position.set(Math.sin(u * 6 + (sp.userData.k as number) * 9) * 0.06, u * 0.5, 0);
    sp.scale.setScalar(0.12 + u * 0.28);
    sp.material.opacity = Math.sin(u * Math.PI) * 0.55;
  }
}

/** devolve [sx, sy] para os doces do Mundo 5, ou null se não for um deles */
export function animSweet5(a: SweetActor, dt: number, c: Ctx, mood: Mood): [number, number] | null {
  const s = a.s, m = a.m, p = m.p, t = a.t;
  const sq = a.sq.x;
  switch (s.type) {
    case 'chocMarsh':
    case 'chocolateQuente': {
      // a caneca respira, o vapor sobe; quando solta o bafo quente, o vapor dispara
      const puff = a.ev.steam < 0.6;
      steamTick(p.steam, t, puff ? 3 : 1);
      a.ev.steam += dt;
      p.marsh.rotation.y += dt * 0.5;
      p.marsh.position.y = 0.39 + Math.sin(t * 2.2) * 0.008;
      p.mug.rotation.z = Math.sin(t * 1.4) * 0.03 + (puff ? Math.sin(a.ev.steam * 30) * 0.04 : 0);
      mood.happy = 1; mood.sleep = puff ? 0 : 0.35;
      const breathe = 1 + Math.sin(t * 1.8) * 0.02 + (puff ? (1 - a.ev.steam / 0.6) * 0.08 : 0);
      return [breathe / Math.sqrt(sq), sq * (2 - breathe)];
    }
    case 'picoleCoco':
    case 'picole': {
      // balança no palito; antes de atirar inclina para trás, depois dá um tranco
      const near = c.nearAnt(s);
      const back = s.state === 'idle' && near > 0 && s.cd < 0.25 && s.cd > 0;
      p.pop.rotation.z = damp(p.pop.rotation.z, back ? 0.25 : a.attackT < 0.15 ? -0.3 : Math.sin(t * 1.6) * 0.06, 12, dt);
      (p.frost as THREE.Sprite).material.opacity = 0.2 + Math.sin(t * 2.4) * 0.08 + (a.attackT < 0.25 ? 0.3 : 0);
      mood.happy = 1; mood.angry = near > 0 ? 0.4 : 0;
      return [1 / Math.sqrt(sq), sq];
    }
    case 'casquinhaTrufada':
    case 'casquinha': {
      // as bolas: só aparecem as que ela tem; a próxima vai "crescendo" enquanto se refaz
      const max = 4;
      const regrow = STATS.casquinha.regrow;
      for (let i = 0; i < max; i++) {
        const g = p['scoop' + i];
        if (i < s.hits) { g.visible = true; g.scale.setScalar(damp(g.scale.x, 1, 8, dt)); g.rotation.y = Math.sin(t * 1.2 + i) * 0.15; }
        else if (i === s.hits && s.blast > 0) { g.visible = true; g.scale.setScalar(0.2 + clamp(s.blast / regrow, 0, 1) * 0.6); }
        else { g.visible = false; g.scale.setScalar(0.2); }
      }
      // a cereja vai para o topo da pilha
      const top = Math.max(0, Math.min(max, s.hits));
      p.cherry.position.y = damp(p.cherry.position.y, top ? 0.55 + (top - 1) * 0.2 + 0.17 : 0.5, 8, dt);
      p.c.rotation.z = Math.sin(t * 1.3) * 0.05 * (1 + top * 0.3);
      mood.happy = top > 0 ? 1 : 0; mood.scared = top === 0 ? 0.6 : mood.scared;
      return [1 / Math.sqrt(sq), sq];
    }
    case 'napolitano': {
      const at = a.attackT;
      p.wafer.rotation.z = -0.3 + Math.sin(t * 2) * 0.08 + (at < 0.5 ? Math.sin(at * 30) * 0.2 : 0);
      mood.happy = 1; mood.sleep = 0.2;
      const pump = at < 0.4 ? Math.sin((at / 0.4) * Math.PI) * 0.12 : 0;
      return [(1 + pump) / Math.sqrt(sq), sq * (1 + pump * 0.5)];
    }
  }
  return null;
}

/** doce congelado pela nevasca: bloco de gelo em volta, parado, tremendo de frio */
export function frozenSweet(a: SweetActor, dt: number, mood: Mood) {
  const on = (a.s.ice ?? 0) > 0 && a.s.state === 'idle';
  if (on && !a.iceBlock) { a.iceBlock = buildIceBlock(); a.m.root.add(a.iceBlock.root); a.iceBlock.root.scale.setScalar(0.01); }
  if (!a.iceBlock) return false;
  const B = a.iceBlock;
  const k = damp(B.root.scale.x, on ? 1 : 0.01, on ? 14 : 8, dt);
  B.root.scale.setScalar(k);
  B.root.visible = k > 0.03;
  if (on) {
    B.glint.material.opacity = 0.3 + Math.sin(a.t * 3) * 0.2;
    mood.scared = 0.5; mood.happy = 0; mood.sleep = 0.4;
    a.m.root.rotation.z = Math.sin(a.t * 40) * 0.01;
  }
  return on;
}

// ───────────────────────── bichos ─────────────────────────
export const GAIT5: Record<string, { f: number; swing: number; bob: number }> = {
  patinadora: { f: 7, swing: 0.3, bob: 0.01 },
  pulga: { f: 24, swing: 0.35, bob: 0.02 },
  ieti: { f: 9, swing: 0.42, bob: 0.045 },
};
export const ANT_SCALE5: Record<string, number> = { pulga: 1, ieti: 1.6, patinadora: 1.05 };
export const ANT_Y5: Record<string, number> = { pulga: 0.2, ieti: 0.36, patinadora: 0.26 };

/** extras depois do andar genérico (patinadora, pulga, iéti; congelada pelo picolé) */
export function antExtras5(act: AntActor, dt: number, c: Ctx, moving: boolean) {
  const a = act.a, m = act.m, p = m.p, t = act.t, o = m.root;
  act.hopT += dt;
  if (a.kind === 'patinadora') {
    // desliza: corpo balança de um lado a outro, cachecol voando
    m.body.rotation.x = moving ? Math.sin(t * 3.5) * 0.18 : 0;
    p.tail.rotation.y = Math.sin(t * 9) * 0.3 - 0.2; p.tail.rotation.z = Math.sin(t * 7) * 0.2;
    if (moving && Math.random() < dt * 8) c.fx.trail(o.position.clone().add(new V3(R(0.1, 0.3), 0.03, R(-0.08, 0.08))), 0xe8f6ff, 0.03);
    // trocando de faixa: inclina forte para o lado
    const dz = a.row - a.z;
    m.body.rotation.x += clamp(dz * 1.4, -0.5, 0.5);
  }
  if (a.kind === 'pulga') {
    // saltitante sempre; o pulo grande é um arco por cima dos doces
    const H = 0.45;
    if (act.hopT < H) {
      const u = act.hopT / H;
      o.position.x = lerp(colX(act.hopFrom), colX(a.x), u);
      o.position.y = Math.sin(u * Math.PI) * 0.9;
      m.body.rotation.z = -0.6 + u * 1.2;
      for (const k of [0, 1]) p['hind' + k].rotation.z = -0.8;
    } else {
      const hop = moving ? Math.abs(Math.sin(t * 9)) * 0.07 : 0;
      o.position.y += hop;
      for (const k of [0, 1]) p['hind' + k].rotation.z = damp(p['hind' + k].rotation.z, moving ? Math.sin(t * 9) * 0.3 : 0, 12, dt);
    }
  }
  if (a.kind === 'ieti' && m.arms) {
    // passos pesados (o chão treme um tiquinho) e braços balançando; carregando, braços para cima
    const carrying = a.state === 'carry';
    m.arms.forEach((g, i) => { g.rotation.z = damp(g.rotation.z, carrying ? 1.3 : moving ? Math.sin(t * 4.5 + i * Math.PI) * 0.5 : 0, 8, dt); });
    if (moving && Math.random() < dt * 3) c.fx.puff(o.position.clone().add(new V3(0.1, 0.04, R(-0.2, 0.2))), 0xffffff, 1, 0.3);
  }
  // congelada pelo picolé: azulada, parada, cristaizinhos
  if (act.iceT >= 0 && a.stun > 0) {
    for (const mat of m.mats) mat.emissive.copy(ICY);
    for (const L of m.legs) { L.hip.rotation.y = 0; L.hip.rotation.x = 0; }
    o.position.y = 0;
    if (Math.random() < dt * 4) c.fx.sparkle(o.position.clone().add(new V3(R(-0.2, 0.2), 0.4, R(-0.2, 0.2))), new THREE.Color(1.4, 1.8, 2.4), 1, 0.1);
  } else if (a.stun <= 0) act.iceT = -1;
}

/** Barão Gélido: patina elegante, sopra gelo, agarra os doces com as lâminas */
export function animBarao(act: AntActor, dt: number, c: Ctx, sq: number) {
  const a = act.a, m = act.m, p = m.p, t = act.t, o = m.root;
  const stun = a.stun > 0;
  (p.stars as THREE.Group).visible = stun;
  (p.stars as THREE.Group).rotation.y += dt * 6;
  o.position.y = 0;
  // patinando: passadas longas alternadas, corpo deslizando
  const glide = !a.grab && !stun;
  const g = t * 2.6;
  for (const L of m.legs) {
    L.hip.rotation.y = glide ? Math.sin(g + L.ph) * 0.35 : damp(L.hip.rotation.y, 0, 6, dt);
    L.hip.rotation.x = glide ? Math.max(0, Math.sin(g + L.ph)) * 0.35 * L.s : 0;
  }
  m.body.position.y = 0.62 + (glide ? Math.sin(g * 2) * 0.02 : 0);
  m.body.rotation.x = glide ? Math.sin(g) * 0.1 + clamp((a.row - a.z) * 1.2, -0.5, 0.5) : 0;
  // braços: em guarda, levantados agarrando, ou tontos
  act.cannonT += dt;
  const blow = act.cannonT < 1.0;
  const [l, r] = m.arms ?? [];
  const want = a.grab ? 1.6 + Math.sin(t * 14) * 0.15 : stun ? -0.6 : blow ? 0.9 : 0.3 + Math.sin(t * 1.5) * 0.1;
  if (l) { l.rotation.z = damp(l.rotation.z, want, 10, dt); r.rotation.z = damp(r.rotation.z, a.grab ? want : want * 0.8, 10, dt); }
  // sopro gelado
  const br = p.breath as THREE.Sprite;
  br.material.opacity = blow ? Math.sin(clamp(act.cannonT, 0, 1) * Math.PI) * 0.9 : 0;
  br.scale.setScalar(0.4 + act.cannonT * 1.6);
  m.head.rotation.z = blow ? -0.25 : stun ? Math.sin(t * 8) * 0.3 : Math.sin(t * 1.3) * 0.06;
  // a cartola ajeitada de vez em quando
  p.hat.rotation.z = -0.15 + Math.sin(t * 0.7) * 0.05 + (a.angry ? Math.sin(t * 20) * 0.04 : 0);
  if (glide && Math.random() < dt * 10) c.fx.trail(o.position.clone().add(new V3(R(0.2, 0.6), 0.03, R(-0.15, 0.15))), 0xe8f6ff, 0.04);
  if (a.angry && Math.random() < dt * 4) c.fx.sparkle(o.position.clone().add(new V3(R(-0.3, 0.3), 1.4, R(-0.3, 0.3))), new THREE.Color(1.4, 1.8, 2.6), 1, 0.2);
  const S = 2.1;
  m.body.scale.set(S / Math.sqrt(sq), S * sq, S / Math.sqrt(sq));
  faceTick(m.face, dt, { lookY: 0.1, angry: stun ? 0 : a.angry ? 1 : 0.5, happy: a.grab ? 1 : 0, scared: stun ? 0.8 : 0 });
}
