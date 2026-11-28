/**
 * Atores: os personagens vivos no tabuleiro. Cada doce e cada bicho tem animações próprias
 * de ficar parado, andar/agir, atacar e reagir. Eles leem o estado da simulação a cada quadro.
 */
import * as THREE from 'three';
import type { AntE, SweetE } from '../sim/battle';
import { buildAnt, buildSweet, zSprite, type AntModel, type SweetModel } from './models';
import { clamp, damp, faceTick, lerp, R, Spring, sprite, TEX, V3 } from './kit';
import { colX, rowZ } from './stage';
import type { Fx } from './fx';

export interface Ctx { time: number; facing: number; fx: Fx; nearAnt: (s: SweetE) => number }

export class SweetActor {
  m: SweetModel;
  sq = new Spring(1, 260, 12);
  wob = new Spring(0, 140, 7);
  tilt = new Spring(0, 160, 9);
  t = R(0, 10);
  attackT = 9;
  pop = 0; // escala de nascimento
  zzzT = 0;
  dizzyStars: THREE.Group | null = null;
  lastState = '';
  constructor(public s: SweetE, hat: boolean, public root: THREE.Object3D) {
    this.m = buildSweet(s.type, hat);
    root.add(this.m.root);
    this.m.root.position.set(colX(s.x), 0, rowZ(s.z));
    this.m.root.scale.setScalar(0.01);
  }
  dispose() { this.m.root.removeFromParent(); }

  /** chamados pelos eventos */
  onAttack() { this.attackT = 0; this.sq.t = 1; this.sq.v = 9; }
  onPuff() { this.attackT = 0; this.sq.x = 1.28; }
  onLand() { this.sq.x = 0.62; }
  onDizzy() {
    if (this.dizzyStars) return;
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) { const s = sprite(TEX.dizzy, 0xffffff, 0.14, 1, false); s.position.set(Math.cos(i * 2.1) * 0.25, 0, Math.sin(i * 2.1) * 0.25); g.add(s); }
    g.position.y = 0.85;
    this.m.root.add(g);
    this.dizzyStars = g;
  }

  update(dt: number, c: Ctx) {
    const s = this.s, m = this.m, o = m.root;
    this.t += dt;
    this.attackT += dt;
    this.pop = Math.min(1, this.pop + dt * 3.2);
    const born = this.pop < 1 ? 1 + Math.sin(this.pop * Math.PI) * 0.25 : 1;
    const sq = this.sq.step(dt);
    const wob = this.wob.step(dt);
    o.position.set(colX(s.x), s.y, rowZ(s.z));
    o.rotation.y = damp(o.rotation.y, c.facing, 6, dt);
    const scared = clamp(s.scared, 0, 1);
    const near = c.nearAnt(s); // 0..1 o quanto uma formiga está perto
    // tontura (bateu a colher)
    if (this.dizzyStars) { this.dizzyStars.rotation.y += dt * 5; if (s.dizzy <= 0) { this.dizzyStars.removeFromParent(); this.dizzyStars = null; } }
    // reações gerais
    if (s.state === 'lifting') { this.wob.t = Math.sin(this.t * 22) * 0.08; }
    else if (s.state === 'carried') { this.wob.t = Math.sin(this.t * 7) * 0.22; }
    else if (s.grabbers.length) { this.wob.t = Math.sin(this.t * 16) * 0.05 * s.grabbers.length; }
    else this.wob.t = 0;
    if (s.state === 'return') this.wob.t = Math.sin(this.t * 14) * 0.15;
    if (this.lastState === 'fall' && s.state === 'return') this.onLand();
    this.lastState = s.state;
    o.rotation.z = wob;
    let sx = 1, sy = 1;
    const mood = { lookX: near > 0 ? 1 : Math.sin(this.t * 0.45) * 0.6, lookY: 0, scared, sleep: 0, happy: s.state === 'return' ? 1 : 0, angry: 0 };
    switch (s.type) {
      case 'cupcake': {
        // respira, a cobertura gira devagar, a cereja balança; antes de atirar se encolhe
        const breathe = 1 + Math.sin(this.t * 2.4) * 0.025;
        if (s.state === 'idle' && near > 0 && s.cd < 0.18 && s.cd > 0) this.sq.t = 0.84; else if (this.attackT > 0.1) this.sq.t = 1;
        sx = breathe / Math.sqrt(sq); sy = sq * (2 - breathe);
        const p = m.p;
        p.swirl.rotation.y += dt * (0.4 + (this.attackT < 0.3 ? 8 : 0));
        p.top.rotation.z = damp(p.top.rotation.z, this.attackT < 0.15 ? -0.18 : Math.sin(this.t * 1.8) * 0.04, 10, dt);
        p.cherry.rotation.z = Math.sin(this.t * 3.1) * 0.15 - this.sq.v * 0.03;
        p.cherry.position.y = 0.44 + Math.max(0, this.sq.v) * 0.004;
        mood.angry = near > 0 ? 0.6 : 0;
        break;
      }
      case 'algodao': {
        // nuvem que flutua e respira, cada bolinha no seu ritmo; quando faz um torrão, incha e solta
        const p = m.p;
        p.cloud.position.y = 0.66 + Math.sin(this.t * 1.6) * 0.035;
        p.cloud.rotation.y = Math.sin(this.t * 0.7) * 0.25;
        for (let i = 0; i < 8; i++) { const q = p['puff' + i]; if (q) q.scale.setScalar(1 + Math.sin(this.t * 2.2 + i * 1.7) * 0.06 + (this.attackT < 0.4 ? (1 - this.attackT / 0.4) * 0.25 : 0)); }
        sx = 1 / Math.sqrt(sq); sy = sq;
        mood.happy = 1; mood.sleep = s.state === 'idle' && !near ? 0.35 + Math.sin(this.t * 0.6) * 0.15 : 0;
        break;
      }
      case 'paoDeMel': {
        // pesadão: respira devagar, faz cara feia quando vem formiga, sua quando tentam levantar
        const breathe = 1 + Math.sin(this.t * 1.3) * 0.02;
        sx = breathe / Math.sqrt(sq); sy = sq * (2 - breathe);
        mood.angry = near > 0.3 ? 1 : 0.3;
        const sweat = m.p.sweat as THREE.Sprite;
        sweat.visible = s.grabbers.length > 0 || s.state === 'carried';
        if (sweat.visible) { sweat.position.y = 0.42 - ((this.t * 0.8) % 1) * 0.15; (sweat.material as THREE.SpriteMaterial).opacity = 1 - ((this.t * 0.8) % 1); }
        if (s.grabbers.length) { sx *= 1 + Math.sin(this.t * 30) * 0.02; mood.angry = 0; }
        m.body.rotation.y = Math.sin(this.t * 0.6) * 0.06;
        break;
      }
      case 'brigadeiro': {
        const p = m.p;
        if (s.state === 'idle') {
          // cochilando no forminho: olhos fechados, balança e solta "z"
          mood.sleep = 1;
          p.ball.position.y = 0.25 + Math.sin(this.t * 1.5) * 0.012;
          p.ball.rotation.z = Math.sin(this.t * 0.9) * 0.08;
          p.ball.rotation.x = 0;
          this.zzzT -= dt;
          if (this.zzzT <= 0) { this.zzzT = 1.3; const z = zSprite(); z.position.copy(o.position).add(new V3(0.18, 0.7, 0)); c.fx.root.add(z); c.fx.list.push({ obj: z, kind: 'sprite', v: new V3(0.15, 0.35, 0), life: 1.3, t: 0, sway: R(0, 6), baseOp: 1 } as never); }
          sx = 1 + Math.sin(this.t * 1.5) * 0.02; sy = 1 - Math.sin(this.t * 1.5) * 0.02;
        } else if (s.state === 'windup') {
          // acorda num susto, pula do forminho
          mood.sleep = 0; mood.angry = 1;
          p.cup.visible = true;
          p.ball.position.y = 0.25 + Math.sin(clamp(s.retT / 0.4, 0, 1) * Math.PI) * 0.35;
          p.ball.rotation.z = -s.retT * 6;
          sy = 1.15; sx = 0.92;
        } else if (s.state === 'roll') {
          p.cup.visible = false;
          mood.angry = 1;
          p.ball.position.y = damp(p.ball.position.y, 0.22, 12, dt);
          p.ball.rotation.z -= (s.vx / 0.3) * dt;
          if (Math.random() < 0.6) c.fx.trail(o.position.clone().add(new V3(R(-0.1, 0), 0.05, R(-0.1, 0.1))), 0x3a1a0e, 0.03);
        } else { p.cup.visible = true; }
        break;
      }
      case 'beijinho': {
        // saltitante: pula no ritmo, o cravo da cabeça balança; para atacar inclina para trás e joga coco
        const p = m.p;
        const hop = Math.abs(Math.sin(this.t * 3.2));
        p.ball.position.y = 0.24 + hop * 0.05;
        p.clove.rotation.z = Math.sin(this.t * 3.2 + 0.6) * 0.3;
        if (s.state === 'idle' && near > 0 && s.cd < 0.2 && s.cd > 0) { p.ball.rotation.z = damp(p.ball.rotation.z, 0.35, 14, dt); }
        else p.ball.rotation.z = damp(p.ball.rotation.z, this.attackT < 0.18 ? -0.4 : 0, 14, dt);
        sx = (1 + (1 - hop) * 0.05) / Math.sqrt(sq); sy = sq * (1 - (1 - hop) * 0.05);
        mood.happy = 1;
        break;
      }
      case 'casadinho': {
        // os dois abraçadinhos giram juntos; na explosão pulam e caem com força
        const p = m.p;
        p.pair.rotation.y = Math.sin(this.t * 1.2) * 0.3;
        const jump = this.attackT < 0.4 ? Math.sin((this.attackT / 0.4) * Math.PI) * 0.35 : 0;
        p.pair.position.y = 0.24 + Math.abs(Math.sin(this.t * 2.4)) * 0.03 + jump;
        p.a.rotation.z = Math.sin(this.t * 2.4) * 0.08; p.b.rotation.z = -Math.sin(this.t * 2.4) * 0.08;
        sx = 1 / Math.sqrt(sq); sy = sq;
        faceTick(m.face2, dt, { ...mood, happy: 1 });
        break;
      }
    }
    if (s.dizzy > 0) { mood.scared = 0.6; o.rotation.z = Math.sin(this.t * 6) * 0.12; }
    faceTick(m.face, dt, mood);
    o.scale.set(sx * born * this.pop, sy * born * this.pop, sx * born * this.pop);
  }
}

// ───────────────────────── formigas ─────────────────────────
export class AntActor {
  m: AntModel;
  sq = new Spring(1, 300, 14);
  t = R(0, 10);
  flash = 0;
  yaw = Math.PI;
  capGone = false;
  shown = true;
  constructor(public a: AntE, public root: THREE.Object3D) {
    this.m = buildAnt(a.kind);
    root.add(this.m.root);
    this.m.root.position.set(colX(a.x), 0, rowZ(a.z));
    this.m.root.rotation.y = Math.PI;
  }
  dispose() { this.m.root.removeFromParent(); }
  onHit() { this.flash = 0.1; this.sq.v += 6; }
  popCap(fx: Fx) {
    const cap = this.m.cap;
    if (!cap || this.capGone) return;
    this.capGone = true;
    const w = new V3(); cap.getWorldPosition(w);
    cap.removeFromParent(); cap.position.copy(w); cap.scale.setScalar(1.05);
    fx.root.add(cap);
    fx.list.push({ obj: cap, kind: 'bit', v: new V3(R(0.5, 1.5), 3, R(-0.6, 0.6)), spin: new V3(R(-9, 9), R(-9, 9), R(-9, 9)), life: 1.6, t: 0, bounce: true } as never);
  }

  update(dt: number, c: Ctx) {
    const a = this.a, m = this.m, o = m.root;
    this.t += dt;
    const sq = this.sq.step(dt);
    const slow = a.slow > 0;
    const kind = a.kind;
    // flash branco ao levar dano + tom azul de coco (lento)
    if (this.flash > 0) this.flash -= dt;
    const f = this.flash > 0 ? 0.9 : 0;
    for (const mat of m.mats) mat.emissive.setRGB(f + (slow ? 0.06 : 0), f + (slow ? 0.12 : 0), f + (slow ? 0.24 : 0));
    // posição
    o.position.x = colX(a.x);
    o.position.z = rowZ(a.z);
    const dead = a.state === 'dead';
    // direção: para a esquerda (π) andando; carregando, volta para a direita (0)
    const want = a.state === 'carry' || a.state === 'carrySlice' || a.state === 'emerge' ? 0 : Math.PI;
    this.yaw = damp(this.yaw, dead ? this.yaw : want, 8, dt);
    o.rotation.y = this.yaw;
    const moving = a.state === 'walk' || a.state === 'carry' || a.state === 'carrySlice' || a.state === 'boss';
    // mineira cavando: some a formiga, aparece o montinho de terra andando
    if (kind === 'mineira') {
      const digging = a.state === 'dig';
      m.p.mound.visible = digging || (a.state === 'emerge' && a.t < 0.4);
      m.body.visible = !digging;
      if (digging) { m.p.mound.rotation.y = this.t * 2; m.p.mound.position.y = Math.abs(Math.sin(this.t * 12)) * 0.03; if (Math.random() < dt * 12) c.fx.dirt(o.position.clone().add(new V3(0.2, 0.05, 0)), 1); }
      if (a.state === 'emerge') { m.body.position.y = lerp(-0.3, 0.24, clamp(a.t / 0.6, 0, 1)) + Math.sin(clamp(a.t / 0.6, 0, 1) * Math.PI) * 0.25; }
    }
    if (dead) {
      // cai de costas, mexe as perninhas, depois some num puf
      o.rotation.z = damp(o.rotation.z, Math.PI, 12, dt);
      o.position.y = Math.max(a.y, Math.sin(clamp(a.deadT / 0.4, 0, 1) * Math.PI) * 0.35);
      for (const L of m.legs) L.hip.rotation.y = Math.sin(this.t * 32 + L.ph) * 0.55;
      for (const g of m.antennae) g.rotation.z = Math.sin(this.t * 20) * 0.4;
      faceTick(m.face, dt, { scared: 1 });
      if (kind === 'sargento') { m.body.rotation.x = damp(m.body.rotation.x, 0.4, 3, dt); }
      return;
    }
    o.rotation.z = damp(o.rotation.z, 0, 10, dt);
    o.rotation.x = 0;
    if (a.state === 'launched') { o.position.y = a.y; o.rotation.z += dt * 12; o.rotation.x += dt * 5; faceTick(m.face, dt, { scared: 1 }); return; }
    o.position.y = 0;
    if (kind === 'sargento') return this.boss(dt, c, sq);
    // andar: trípode (3 patas de cada vez), com o jeito de cada uma
    const gait = kind === 'tampinha' ? 12 : kind === 'mineira' ? 19 : 15.5;
    const fr = (a.state === 'carry' || a.state === 'carrySlice' ? gait * 0.8 : gait) * (slow ? 0.45 : 1);
    const ph = this.t * fr;
    const stun = a.stun > 0;
    for (const L of m.legs) {
      const p = ph + L.ph;
      if (moving && !stun) {
        L.hip.rotation.y = Math.sin(p) * (kind === 'tampinha' ? 0.35 : 0.45);
        L.hip.rotation.x = Math.max(0, Math.cos(p)) * 0.28 * L.s;
      } else if (a.state === 'grab' || a.state === 'steal') {
        L.hip.rotation.y = Math.sin(this.t * 26 + L.ph) * 0.18;
        L.hip.rotation.x = 0;
      } else { L.hip.rotation.y = damp(L.hip.rotation.y, 0, 8, dt); L.hip.rotation.x = 0; }
      // patas da frente para cima quando carrega
      const carrying = a.state === 'carry' || a.state === 'carrySlice';
      L.hip.rotation.z = damp(L.hip.rotation.z, carrying && L.i === 0 ? 1.0 : a.state === 'grab' && L.i === 0 ? 0.5 : 0, 10, dt);
    }
    // corpo: sobe e desce no passo; a tampinha rebola; a mineira anda abaixadinha
    const bob = moving && !stun ? Math.abs(Math.sin(ph)) * (kind === 'tampinha' ? 0.035 : 0.025) : 0;
    const baseY = kind === 'mineira' ? 0.2 : 0.24;
    if (kind !== 'mineira' || a.state !== 'emerge') m.body.position.y = baseY + bob;
    m.body.rotation.z = a.state === 'grab' ? Math.sin(this.t * 18) * 0.12 - 0.2 : a.state === 'carry' || a.state === 'carrySlice' ? -0.12 : kind === 'mineira' ? -0.12 : 0;
    m.body.rotation.x = kind === 'tampinha' && moving ? Math.sin(ph * 0.5) * 0.12 : 0;
    m.head.rotation.z = Math.sin(this.t * 2.3) * 0.08 + (kind === 'tampinha' ? Math.sin(ph) * 0.06 : 0);
    m.head.rotation.y = kind === 'mineira' ? Math.sin(this.t * 1.7) * 0.4 : 0; // olha para os lados, desconfiada
    for (const [i, g] of m.antennae.entries()) { g.rotation.z = Math.sin(this.t * (kind === 'mineira' ? 9 : 5) + i) * 0.25; g.rotation.x = Math.sin(this.t * 3.7 + i * 2) * 0.2; }
    if (m.cap && !this.capGone) m.cap.rotation.x = Math.sin(ph) * 0.08;
    if (stun) { m.head.rotation.z = Math.sin(this.t * 10) * 0.3; }
    const s = 1.05;
    m.body.scale.set(s / Math.sqrt(sq), s * sq, s / Math.sqrt(sq));
    faceTick(m.face, dt, { lookY: 0.3, scared: stun ? 0.7 : 0, angry: kind === 'tampinha' ? 0.6 : a.state === 'grab' ? 0.5 : 0 });
  }

  private boss(dt: number, c: Ctx, sq: number) {
    const a = this.a, m = this.m;
    const P = a.bossPhase;
    const spoon = m.p.spoon, arm = m.p.arm, whistle = m.p.whistle, stars = m.p.stars;
    whistle.visible = P === 'whistle';
    stars.visible = P === 'stunned';
    stars.rotation.y += dt * 6;
    // marcha: passos pesados, peito estufado
    const marching = P === 'walk';
    const ph = this.t * 7;
    for (const L of m.legs) {
      L.hip.rotation.y = marching ? Math.sin(ph + L.ph) * 0.4 : damp(L.hip.rotation.y, 0, 6, dt);
      L.hip.rotation.x = marching ? Math.max(0, Math.cos(ph + L.ph)) * 0.35 * L.s : 0;
    }
    m.body.position.y = 0.62 + (marching ? Math.abs(Math.sin(ph)) * 0.05 : 0);
    m.body.rotation.z = marching ? -0.06 : 0;
    // colher: escudo na frente / levantada / batida / peteleco
    let ax = 0, az = 0, sy = 0.2;
    if (P === 'raise') { const u = clamp(a.bossT / 1.7, 0, 1); az = lerp(0, 2.2, u); sy = 0.2 + u * 0.3; ax = Math.sin(this.t * 30) * 0.03 * u; }
    else if (P === 'slam') { const u = clamp(a.bossT / 0.25, 0, 1); az = lerp(2.2, -0.4, u); }
    else if (P === 'flick') { az = Math.sin(this.t * 6) * 0.4 + 0.4; }
    else if (P === 'stunned') { az = -0.8; }
    arm.rotation.z = damp(arm.rotation.z, az, 14, dt);
    arm.rotation.x = ax;
    spoon.rotation.y = damp(spoon.rotation.y, sy, 8, dt);
    m.p.arm2.rotation.z = P === 'whistle' ? 1.3 : Math.sin(this.t * 3.5) * 0.4; // braço livre marcando o passo
    m.head.rotation.z = P === 'stunned' ? Math.sin(this.t * 8) * 0.3 : P === 'whistle' ? 0.2 : Math.sin(this.t * 2) * 0.05;
    for (const [i, g] of m.antennae.entries()) g.rotation.z = Math.sin(this.t * 3 + i) * 0.2 - (a.angry ? 0.3 : 0);
    const s = 2.3;
    m.body.scale.set(s / Math.sqrt(sq), s * sq, s / Math.sqrt(sq));
    if (a.angry && Math.random() < dt * 3) c.fx.puff(this.m.root.position.clone().add(new V3(0.4, 1.4, 0)), 0xffffff, 1, 0.4);
    faceTick(m.face, dt, { lookY: 0.2, angry: P === 'stunned' ? 0 : 1, scared: P === 'stunned' ? 0.8 : 0 });
  }
}
