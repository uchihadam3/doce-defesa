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
import { animGrilo, animLagarta, animSweet2, antExtras, faceAfter2, gaitOf } from './actors2';
import { crumbGeo, M2 } from './models2';
import { animBesourao, animSweet3, animVespa, antExtras3, GAIT3 } from './actors3';
import { rosquinhaModel } from './models3';
import { animAranha, animAranhinha, animMariposa, animSweet4, antExtras4, darkness, GAIT4 } from './actors4';
import { buildWebWrap } from './models4';
import { animBarao, animSweet5, antExtras5, ANT_SCALE5, ANT_Y5, frozenSweet, GAIT5 } from './actors5';
import type { buildIceBlock } from './models5';
import { animRainha, animSweet8, antExtras8, GAIT8 } from './actors8';
import { animGafanhoto, animSweet21, antExtras21, ANT_SCALE21, GAIT21, gumSweet } from './actors21';
import { animSweet51, animToupeira, antExtras51, ANT_SCALE51, GAIT51, rockSweet } from './actors51';
import { animEscaravelho, animSweet81, antExtras81, ANT_SCALE81, GAIT81 } from './actors81';
import { animCentopeia, animSweet7, antExtras7, ANT_SCALE7, ANT_Y7, GAIT7 } from './actors7';
import { animEscorpiao, animSweet6, antExtras6, ANT_SCALE6, ANT_Y6, caramelSweet, GAIT6 } from './actors6';

export interface Ctx {
  time: number; facing: number; fx: Fx; nearAnt: (s: SweetE) => number;
  /** distância (em casas) até a formiga mais próxima à frente na faixa (Infinity se nenhuma) */
  closest: (s: SweetE) => number;
  sfx: (id: string, x: number, vol?: number) => void;
  /** Mundo 3: a faixa é de calda? */
  liquid: (row: number) => boolean;
  /** tem vespa voando na faixa, à frente? */
  air: (s: SweetE) => boolean;
  /** Mundo 4: quão escondida no escuro está a formiga (0 à vista … 1 no breu) */
  dark?: (a: AntE) => number;
}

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
  /** cronômetros das reações (segundos desde o evento) */
  ev: Record<string, number> = { mist: R(1, 4), shiver: 9, dodge: 9, steam: R(0, 1), crumble: 9, rebuilt: 9, rebuildTotal: 0, dart: 1, look: 1, heart: R(1, 3), munch: -1 };
  /** posição forçada (espátula carregando) */
  override: THREE.Vector3 | null = null;
  /** levantado pela espátula (prévia de arrastar) */
  picked = false;
  /** Mundo 3: a rosquinha embaixo (doce boiando na calda) */
  boia: SweetModel | null = null;
  splashT = 9;
  /** Mundo 4: enrolado na teia */
  wrap: THREE.Group | null = null;
  /** Mundo 5: bloco de gelo (congelado pela nevasca) */
  iceBlock: ReturnType<typeof buildIceBlock> | null = null;
  onSteam() { this.ev.steam = 0; }
  /** Mundo 6: casca de caramelo (grudado) */
  shell: THREE.Group | null = null;
  onBlock() { this.ev.dodge = 0; }
  onFortune() { this.ev.dodge = 0; }
  onGlare() { this.ev.dodge = 0; }
  onHypno() { this.ev.dodge = 0; this.sq.x = 0.8; }
  onYawn() { this.ev.dodge = 0; }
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
  onBoing() { this.attackT = 0; this.sq.x = 0.42; this.sq.v = 0; this.sq.t = 1; this.tilt.kick(-6); }
  onDodge() { this.ev.dodge = 0; this.wob.kick(3); }
  onCrumble() { this.ev.crumble = 0; this.ev.rebuildTotal = Math.max(0.5, this.s.cd); }
  onRebuilt() { this.ev.rebuilt = 0; this.sq.x = 0.45; this.sq.v = 4; }
  onMunch() { this.ev.munch = 0; }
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
    for (const k of ['shiver', 'dodge', 'crumble', 'rebuilt']) this.ev[k] += dt;
    if (this.ev.munch >= 0) this.ev.munch += dt;
    this.pop = Math.min(1, this.pop + dt * 3.2);
    const born = this.pop < 1 ? 1 + Math.sin(this.pop * Math.PI) * 0.25 : 1;
    const sq = this.sq.step(dt);
    const wob = this.wob.step(dt);
    if (this.override) o.position.copy(this.override);
    else o.position.set(colX(s.x), s.y + (this.picked ? 0.14 + Math.sin(this.t * 9) * 0.03 : 0), rowZ(s.z));
    // Mundo 3: boiando na calda (a rosquinha vai embaixo dos outros doces)
    if (s.boia && s.type !== 'rosquinha' && !this.boia) { this.boia = rosquinhaModel(false); this.boia.body.scale.setScalar(1.38); o.add(this.boia.root); m.body.position.y = 0.17; }
    if (!s.boia && this.boia) { this.boia.root.removeFromParent(); this.boia = null; m.body.position.y = 0; }
    const floating = !this.override && c.liquid(s.row) && (s.state === 'idle' || s.state === 'windup');
    if (floating) {
      const ph = s.col * 0.9;
      o.position.y += -0.1 + Math.sin(this.t * 1.8 + ph) * 0.025;
      o.rotation.x = Math.sin(this.t * 1.3 + ph) * 0.035;
      if (this.boia) this.boia.p.ring.rotation.y = Math.sin(this.t * 0.5) * 0.3;
    } else o.rotation.x = 0;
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
    const mood: { lookX: number; lookY: number; scared: number; sleep: number; happy: number; angry: number } = { lookX: near > 0 ? 1 : Math.sin(this.t * 0.45) * 0.6, lookY: 0, scared, sleep: 0, happy: s.state === 'return' ? 1 : 0, angry: 0 };
    const r2 = animSweet2(this, dt, c, mood) ?? animSweet3(this, dt, c, mood) ?? animSweet4(this, dt, c, mood) ?? animSweet5(this, dt, c, mood) ?? animSweet6(this, dt, c, mood) ?? animSweet7(this, dt, c, mood) ?? animSweet21(this, dt, c, mood) ?? animSweet51(this, dt, c, mood) ?? animSweet81(this, dt, c, mood) ?? animSweet8(this, dt, c, mood);
    // enrolado na teia da aranhinha: parado, com cara de susto
    const webbed = (s.web ?? 0) > 0 && s.state === 'idle';
    if (webbed && !this.wrap) { this.wrap = buildWebWrap(); this.wrap.position.y = 0.32; o.add(this.wrap); }
    if (this.wrap) { this.wrap.visible = webbed; if (webbed) { this.wrap.rotation.y += dt * 0.6; this.wrap.scale.setScalar(1 + Math.sin(this.t * 3) * 0.02); mood.scared = 0.7; } }
    if (r2) { sx = r2[0]; sy = r2[1]; }
    switch (s.type) {
      case 'boloDeRolo': {
        // rocambole pesadão: quando tentam levar, treme e faz careta
        const grab = s.grabbers.length > 0;
        m.p.roll.rotation.x = grab ? Math.sin(this.t * 14) * 0.04 : Math.sin(this.t * 1.2) * 0.02;
        mood.angry = grab ? 0.7 : 0; mood.happy = grab ? 0 : 1;
        sx = 1 / Math.sqrt(sq); sy = sq;
        break;
      }
      case 'estrelaCadente': {
        // flutua girando devagar; quando chama a estrela, dá um rodopio e brilha
        const spin = this.attackT < 0.6 ? (1 - this.attackT / 0.6) : 0;
        m.p.star.position.y = 0.36 + Math.sin(this.t * 2) * 0.05 + spin * 0.12;
        m.p.star.rotation.y = Math.sin(this.t * 0.9) * 0.35 + spin * Math.PI * 2;
        m.p.star.rotation.z = Math.sin(this.t * 1.3) * 0.08;
        m.p.tail.scale.setScalar(1 + Math.sin(this.t * 6) * 0.1 + spin * 0.5);
        if (Math.random() < dt * 3) c.fx.sparkle(o.position.clone().add(new V3((Math.random() - 0.5) * 0.5, 0.6, (Math.random() - 0.5) * 0.4)), new THREE.Color(2.8, 2.3, 1.0), 1, 0.15);
        mood.happy = 1;
        sx = 1 / Math.sqrt(sq); sy = sq;
        break;
      }
      case 'cupcake': case 'cupcakeOuro': {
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
      case 'algodao': case 'algodaoArcoIris': {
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
      case 'brigPacoca':
      case 'brigadeiro': {
        const p = m.p;
        const wed = s.type === 'brigPacoca';
        if (s.state === 'idle' && wed) {
          // recém-casado: cochila sorrindo, abraçado no farelo, e solta coraçõezinhos
          mood.sleep = 0.75; mood.happy = 1;
          p.ball.position.y = 0.25 + Math.sin(this.t * 1.8) * 0.014;
          p.ball.rotation.z = Math.sin(this.t * 1.1) * 0.1;
          p.ball.rotation.x = 0;
          p.bow.rotation.z = -0.4 + Math.sin(this.t * 2.6) * 0.15;
          this.ev.heart -= dt;
          if (this.ev.heart <= 0) { this.ev.heart = R(1.6, 2.6); c.fx.hearts(o.position.clone().add(new V3(0.12, 0.75, 0)), 1, 0.6); }
          sx = 1 + Math.sin(this.t * 1.8) * 0.025; sy = 1 - Math.sin(this.t * 1.8) * 0.025;
        } else if (s.state === 'idle') {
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
          if (Math.random() < 0.6) c.fx.trail(o.position.clone().add(new V3(R(-0.1, 0), 0.05, R(-0.1, 0.1))), wed ? 0xd9a466 : 0x3a1a0e, 0.03);
          if (wed && Math.random() < dt * 14) c.fx.crumbs(o.position.clone().add(new V3(-0.1, 0.15, 0)), 1, 0.6);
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
    if (this.picked) { mood.scared = 0.6; mood.happy = 0; o.rotation.z = Math.sin(this.t * 7) * 0.1; }
    // sendo comido pela Dona Lagarta: treme, encolhe e grita
    let shrink = 1;
    if (this.ev.munch >= 0) {
      const dur = s.type === 'paoDeMel' ? 5 : s.type === 'pacoca' ? 1.2 : 2.6;
      const u = clamp(this.ev.munch / dur, 0, 1);
      shrink = lerp(1, 0.5, u);
      o.rotation.z = Math.sin(this.t * 34) * 0.1;
      mood.scared = 1; mood.happy = 0;
      if (s.state !== 'idle') this.ev.munch = -1;
    }
    frozenSweet(this, dt, mood);
    caramelSweet(this, dt, mood);
    gumSweet(this, dt, mood);
    rockSweet(this, dt, mood);
    faceTick(m.face, dt, mood);
    faceAfter2(this);
    o.scale.set(sx * born * this.pop * shrink, sy * born * this.pop * shrink, sx * born * this.pop * shrink);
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
  // reações do Mundo 2
  dodgeT = 9; shoveT = 9; capT = 9; landT = 9; chirpT = R(2, 6);
  stuck = false;
  leafJolt = new Spring(0, 160, 7);
  /** língua do tamanduá: tempo desde o arremesso (negativo = nada) */
  flingT = -1;
  flingV = new V3();
  prevX: number; prevZ: number;
  lagLast = ''; lagT = 0; wave = 0;
  // Mundo 3
  prevX2 = 0; cannonT = 9; surfT = 9;
  // Mundo 4
  darkV = 0; eyesG = false; eyeSprites: THREE.Sprite[] | null = null; spiral: THREE.Sprite | null = null; zzzT = 0;
  // Mundo 5
  hopT = 9; hopFrom = 0; iceT = -1; hideK = 0;
  onLadyHop(from: number) { this.hopT = 0; this.hopFrom = from; }
  onFlea(from: number) { this.hopT = 0; this.hopFrom = from; }
  onIceFreeze() { this.iceT = 0; }
  private crumbPile: THREE.InstancedMesh | null = null;
  constructor(public a: AntE, public root: THREE.Object3D) {
    this.m = buildAnt(a.kind);
    root.add(this.m.root);
    this.m.root.position.set(colX(a.x), 0, rowZ(a.z));
    this.m.root.rotation.y = Math.PI;
    this.prevX = a.x; this.prevZ = a.z;
  }
  dispose() { this.m.root.removeFromParent(); }
  private spread = 0;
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
  /** saúva: a folha leva o tiro (dá um tranco) */
  leafHit() { if (!this.capGone) this.leafJolt.kick(-7); }
  /** saúva: a folha cai voando, balançando como folha de verdade */
  dropLeaf(fx: Fx) {
    const cap = this.m.cap;
    if (!cap || this.capGone) return;
    this.capGone = true; this.capT = 0;
    fx.flutter(cap, new V3(R(0.6, 1.2), 2.2, R(-0.5, 0.5)));
  }
  onDodge() { this.dodgeT = 0; }
  onCannon() { this.cannonT = 0; }
  onSurface() { this.surfT = 0; }
  /** besouro: a bola de açúcar se despedaça */
  breakBall(fx: Fx) {
    const cap = this.m.cap;
    if (!cap || this.capGone) return;
    this.capGone = true;
    const w = cap.getWorldPosition(new V3());
    cap.visible = false;
    fx.bits(w, [0xfff6fa, 0xffffff, 0xffd84d, 0xff4f8a], 16, 1.8, 0.05);
    fx.sparkle(w, new THREE.Color(3, 3, 3.2), 8, 0.5);
    fx.puff(w, 0xffffff, 6, 0.6);
  }
  onShove() { this.shoveT = 0; }
  onStuck() { this.stuck = true; }
  fling(dir = 1) { if (this.flingT >= 0) return; this.flingT = 0; this.flingV.set(R(0.4, 1.4) * dir, R(3.2, 4.2), R(-0.8, 0.8)); }

  private pile(on: boolean) {
    if (on && !this.crumbPile) {
      const im = new THREE.InstancedMesh(crumbGeo(), M2.crumb(), 9);
      const d = new THREE.Object3D();
      for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; d.position.set(Math.cos(a) * 0.22, 0.03, Math.sin(a) * 0.2); d.rotation.set(R(0, 3), R(0, 3), R(0, 3)); d.scale.setScalar(R(0.05, 0.08)); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }
      im.castShadow = false;
      this.m.root.add(im);
      this.crumbPile = im;
    }
    if (this.crumbPile) this.crumbPile.visible = on;
  }

  update(dt: number, c: Ctx) {
    const a = this.a, m = this.m, o = m.root;
    this.t += dt;
    this.dodgeT += dt; this.shoveT += dt; this.capT += dt;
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
    // várias formigas no mesmo doce: o sim já separa em z (slot); aqui recua um pouco em x quem está de lado
    const side = a.grab && (a.state === 'grab' || a.state === 'carry') ? Math.abs(a.z - a.row) : 0;
    this.spread = damp(this.spread, side, 8, dt);
    o.position.x += this.spread * 0.6;
    const dead = a.state === 'dead';
    // arremessada pela língua do tamanduá: voa girando (só visual)
    if (this.flingT >= 0) {
      this.flingT += dt;
      const ft = this.flingT;
      o.position.x = colX(a.x) + this.flingV.x * ft;
      o.position.z = rowZ(a.z) + this.flingV.z * ft;
      o.position.y = Math.max(0, this.flingV.y * ft - 4.5 * ft * ft);
      o.rotation.z += dt * 14; o.rotation.x += dt * 6;
      for (const L of m.legs) L.hip.rotation.y = Math.sin(this.t * 32 + L.ph) * 0.55;
      faceTick(m.face, dt, { scared: 1 });
      this.prevX = a.x; this.prevZ = a.z;
      return;
    }
    // direção: para a esquerda (π) andando; carregando, volta para a direita (0).
    // trocando de faixa (curva da trilha, desvio do limão) ela anda na diagonal e vira o corpo.
    let want = a.state === 'carry' || a.state === 'carrySlice' || a.state === 'emerge' ? 0 : Math.PI;
    const lane = a.state === 'carrySlice' ? a.row + 0.42 : a.row;
    const dz = lane - a.z;
    if ((a.state === 'walk' || a.state === 'carry' || a.state === 'carrySlice' || (a.state === 'boss' && kind === 'lagarta')) && Math.abs(dz) > 0.03 && a.stun <= 0) {
      const dirX = want === 0 ? 1 : -1;
      want = Math.atan2(-clamp(dz * 3, -0.75, 0.75), dirX * 0.45);
    }
    if (kind === 'lagarta' && a.lagPhase === 'fly') { const vx = a.x - this.prevX; if (Math.abs(vx) > 1e-4) want = vx > 0 ? 0 : Math.PI; if (Math.abs(dz) > 0.03) want = Math.atan2(-clamp(dz * 3, -0.9, 0.9), (vx > 0 ? 1 : -1) * 0.6); }
    while (want - this.yaw > Math.PI) want -= Math.PI * 2;
    while (want - this.yaw < -Math.PI) want += Math.PI * 2;
    this.yaw = damp(this.yaw, dead ? this.yaw : want, 8, dt);
    o.rotation.y = this.yaw;
    if (kind === 'lagarta') { animLagarta(this, dt, c, sq); this.prevX = a.x; this.prevZ = a.z; return; }
    if (c.dark) darkness(this, dt, a.state === 'dead' ? 0 : c.dark(a));
    if (kind === 'mariposa' && (a.state !== 'dead' || a.y > 0.05)) { animMariposa(this, dt, c, sq); this.prevX = a.x; this.prevZ = a.z; o.rotation.z = a.state === 'dead' ? damp(o.rotation.z, Math.PI * 0.6, 6, dt) : 0; return; }
    if (kind === 'aranhinha' && animAranhinha(this, dt, c, sq)) { this.prevX = a.x; this.prevZ = a.z; return; }
    if (kind === 'aranha' && a.state !== 'dead') { animAranha(this, dt, c, sq); this.prevX = a.x; this.prevZ = a.z; return; }
    if (kind === 'vespa' && (a.state !== 'dead' || a.y > 0.05)) { animVespa(this, dt, c, sq); this.prevX = a.x; this.prevZ = a.z; if (a.state === 'dead') { o.rotation.z = damp(o.rotation.z, Math.PI * 0.6, 6, dt); } else o.rotation.z = 0; return; }
    if (kind === 'escaravelho' && a.state !== 'dead') { animEscaravelho(this, dt, c, sq); this.prevX = a.x; this.prevZ = a.z; return; }
    if (kind === 'toupeira' && a.state !== 'dead') { animToupeira(this, dt, c, sq); this.prevX = a.x; this.prevZ = a.z; return; }
    if (kind === 'gafanhoto' && a.state !== 'dead') { animGafanhoto(this, dt, c, sq); this.prevX = a.x; this.prevZ = a.z; return; }
    if (kind === 'rainha' && a.state !== 'dead') { animRainha(this, dt, c, sq); this.prevX = a.x; this.prevZ = a.z; return; }
    if (kind === 'centopeia' && a.state !== 'dead') { animCentopeia(this, dt, c, sq); this.prevX = a.x; this.prevZ = a.z; return; }
    if (kind === 'escorpiao' && a.state !== 'dead') { animEscorpiao(this, dt, c, sq); this.prevX = a.x; this.prevZ = a.z; return; }
    if (kind === 'barao' && a.state !== 'dead') { animBarao(this, dt, c, sq); this.prevX = a.x; this.prevZ = a.z; return; }
    if (kind === 'besourao' && a.state !== 'dead') { animBesourao(this, dt, c, sq); this.prevX = a.x; this.prevZ = a.z; return; }
    const moving = a.state === 'walk' || a.state === 'carry' || a.state === 'carrySlice' || a.state === 'boss';
    // mineira cavando: some a formiga, aparece o montinho de terra andando
    if (kind === 'mineira') {
      const digging = a.state === 'dig';
      m.p.mound.visible = digging || (a.state === 'emerge' && a.t < 0.4);
      m.body.visible = !digging;
      if (digging) { m.p.mound.rotation.y = this.t * 2; m.p.mound.position.y = Math.abs(Math.sin(this.t * 12)) * 0.03; if (Math.random() < dt * 12) c.fx.dirt(o.position.clone().add(new V3(0.2, 0.05, 0)), 1); }
      if (a.state === 'emerge') { m.body.position.y = lerp(-0.3, 0.24, clamp(a.t / 0.6, 0, 1)) + Math.sin(clamp(a.t / 0.6, 0, 1) * Math.PI) * 0.25; }
    }
    this.prevX = a.x; this.prevZ = a.z;
    if (dead) {
      // cai de costas, mexe as perninhas, depois some num puf
      this.pile(false);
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
    if (a.state === 'launched') {
      o.position.y = a.y; o.rotation.z += dt * 12; o.rotation.x += dt * 5; faceTick(m.face, dt, { scared: 1 });
      if (Math.random() < dt * 10) c.fx.sparkle(o.position.clone(), new THREE.Color(3, 1.6, 2.4), 1, 0.1);
      this.pile(false);
      return;
    }
    o.position.y = kind === 'grilo' ? a.y : 0;
    // Mundo 3: nadando na calda (só a parte de cima aparece, deixa um rastrinho)
    const swim = c.liquid(a.row) && Math.abs(a.z - a.row) < 0.3 && kind !== 'grilo' && (a.state === 'walk' || a.state === 'carry' || a.state === 'grab' || a.state === 'steal' || a.state === 'carrySlice');
    if (swim) { o.position.y = -0.13 + Math.sin(this.t * 4 + a.id) * 0.015; if (Math.random() < dt * 5) c.fx.trail(o.position.clone().add(new V3(R(0.1, 0.35), 0.14, R(-0.15, 0.15))), 0x9a5a34, 0.04); }
    if (kind === 'sargento') return this.boss(dt, c, sq);
    // atolada no farelo de paçoca
    const stun = a.stun > 0;
    if (!stun) this.stuck = false;
    this.pile(this.stuck && stun);
    if (kind === 'grilo') { animGrilo(this, dt, c, sq); this.reactions(dt, c); return; }
    // andar: trípode (3 patas de cada vez), com o jeito de cada uma
    const G = gaitOf(kind) ?? GAIT3[kind] ?? GAIT4[kind] ?? GAIT5[kind] ?? GAIT6[kind] ?? GAIT7[kind] ?? GAIT8[kind] ?? GAIT21[kind] ?? GAIT51[kind] ?? GAIT81[kind];
    const gait = G ? G.f : kind === 'tampinha' ? 12 : kind === 'mineira' ? 19 : 15.5;
    const fr = (a.state === 'carry' || a.state === 'carrySlice' ? gait * 0.8 : gait) * (slow ? 0.45 : 1);
    const ph = this.t * fr;
    const swing = G ? G.swing : kind === 'tampinha' ? 0.35 : 0.45;
    for (const L of m.legs) {
      const p = ph + L.ph;
      if (this.stuck && stun) {
        // atolada: as patinhas tremem de leve, sem entortar
        L.hip.rotation.y = Math.sin(this.t * 14 + L.ph) * 0.16;
        L.hip.rotation.x = Math.max(0, Math.sin(this.t * 14 + L.ph)) * 0.08 * L.s;
      } else if (moving && !stun) {
        L.hip.rotation.y = Math.sin(p) * swing;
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
    const bob = moving && !stun ? Math.abs(Math.sin(ph)) * (G ? G.bob : kind === 'tampinha' ? 0.035 : 0.025) : 0;
    const baseY = kind === 'mineira' ? 0.2 : ANT_Y5[kind] ?? ANT_Y6[kind] ?? ANT_Y7[kind] ?? 0.24;
    if (kind !== 'mineira' || a.state !== 'emerge') m.body.position.y = baseY + bob - (this.stuck && stun ? 0.025 : 0);
    m.body.rotation.z = a.state === 'grab' ? Math.sin(this.t * 18) * 0.12 - 0.2 : a.state === 'carry' || a.state === 'carrySlice' ? -0.12 : kind === 'mineira' ? -0.12 : 0;
    m.body.rotation.x = kind === 'tampinha' && moving ? Math.sin(ph * 0.5) * 0.12 : this.stuck && stun ? Math.sin(this.t * 9) * 0.04 : 0;
    m.head.rotation.z = Math.sin(this.t * 2.3) * 0.08 + (kind === 'tampinha' ? Math.sin(ph) * 0.06 : 0);
    m.head.rotation.y = kind === 'mineira' ? Math.sin(this.t * 1.7) * 0.4 : 0; // olha para os lados, desconfiada
    for (const [i, g] of m.antennae.entries()) { g.rotation.z = Math.sin(this.t * (kind === 'mineira' ? 9 : 5) + i) * 0.25; g.rotation.x = Math.sin(this.t * 3.7 + i * 2) * 0.2; }
    if (m.cap && !this.capGone && kind !== 'sauva') m.cap.rotation.x = Math.sin(ph) * 0.08;
    if (stun) { m.head.rotation.z = Math.sin(this.t * 10) * 0.3; }
    antExtras(this, dt, c, moving && !stun, ph);
    antExtras3(this, dt, c, moving && !stun, ph);
    antExtras4(this, dt, c, moving && !stun);
    antExtras5(this, dt, c, moving && !stun);
    antExtras6(this, dt, c, moving && !stun);
    antExtras7(this, dt, c, moving && !stun);
    antExtras8(this, dt, c, moving && !stun);
    antExtras21(this, dt, c, moving && !stun);
    antExtras51(this, dt, c, moving && !stun);
    antExtras81(this, dt, c, moving && !stun);
    const s = 1.05 * (kind === 'soldado' ? 1.25 / 1.05 : kind === 'correicao' ? 0.62 / 1.05 : kind === 'aranhinha' ? 0.75 / 1.05 : ANT_SCALE21[kind] ? ANT_SCALE21[kind] / 1.05 : ANT_SCALE51[kind] ? ANT_SCALE51[kind] / 1.05 : ANT_SCALE81[kind] ? ANT_SCALE81[kind] / 1.05 : ANT_SCALE5[kind] ? ANT_SCALE5[kind] / 1.05 : ANT_SCALE6[kind] ? ANT_SCALE6[kind] / 1.05 : ANT_SCALE7[kind] ? ANT_SCALE7[kind] / 1.05 : 1);
    m.body.scale.set(s / Math.sqrt(sq), s * sq, s / Math.sqrt(sq));
    this.reactions(dt, c);
    faceTick(m.face, dt, { lookY: 0.3, scared: stun || this.dodgeT < 0.6 ? 0.7 : 0, angry: kind === 'tampinha' || kind === 'soldado' || kind === 'sauva' ? 0.6 : kind === 'batedora' ? 0.35 : a.state === 'grab' ? 0.5 : 0 });
  }

  /** reações comuns: susto do limão (pulinho de nojo) */
  private reactions(dt: number, c: Ctx) {
    const m = this.m;
    if (this.dodgeT < 0.45) {
      const u = this.dodgeT / 0.45;
      m.body.position.y += Math.sin(u * Math.PI) * 0.16;
      m.head.rotation.y = Math.sin(this.dodgeT * 30) * 0.3;
      if (this.dodgeT - dt <= 0) c.fx.icon(TEX.sweat, m.root.position.clone().add(new V3(0, 0.6, 0.1)), 0.14, 0.7, 0.5);
    }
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
