/**
 * Animações do Mundo 3. Cada doce/bicho novo tem seu jeito próprio de ficar parado, agir e reagir.
 * Funções chamadas pelo SweetActor/AntActor (actors.ts) a cada quadro.
 */
import * as THREE from 'three';
import type { AntActor, Ctx, SweetActor } from './actors';
import { clamp, damp, easeInOut, faceTick, lerp, R, V3, type Mood } from './kit';

const W = new V3();
const worldOf = (o: THREE.Object3D, x = 0, y = 0, z = 0) => o.localToWorld(W.set(x, y, z)).clone();

/** devolve [sx, sy] (escala) para os doces do Mundo 3, ou null se não for um deles */
export function animSweet3(a: SweetActor, dt: number, c: Ctx, mood: Mood): [number, number] | null {
  const s = a.s, m = a.m, p = m.p, t = a.t;
  const sq = a.sq.x;
  switch (s.type) {
    case 'rosquinha': {
      // boiando feliz: gira devagarinho, a ondinha em volta pulsa; espera alguém subir
      p.ring.rotation.y = Math.sin(t * 0.5) * 0.5;
      p.ring.rotation.z = Math.sin(t * 1.7) * 0.05;
      const rp = p.ripple as THREE.Mesh;
      const u = (t * 0.6) % 1;
      rp.scale.setScalar(1 + u * 0.5); (rp.material as THREE.MeshBasicMaterial).opacity = (1 - u) * 0.4;
      mood.happy = 1; mood.lookY = 0.4; mood.sleep = 0.25 + Math.sin(t * 0.8) * 0.1;
      return [1 + Math.sin(t * 2.2) * 0.03, 1 - Math.sin(t * 2.2) * 0.03];
    }
    case 'churrosChoc':
    case 'churros': {
      // balança no saquinho; antes do tiro se curva para trás e solta o churros num estalo
      const st = p.stick;
      const near = c.nearAnt(s) > 0 || c.air(s);
      const ready = s.state === 'idle' && near && s.cd < 0.4 && s.cd > 0;
      let lean = Math.sin(t * 1.4) * 0.05;
      if (ready) lean = damp(st.rotation.z, 0.32, 10, dt) + Math.sin(t * 40) * 0.01;
      else if (a.attackT < 0.35) { const u = a.attackT / 0.35; lean = lerp(-0.4, 0, easeInOut(u)) + Math.sin(u * 18) * 0.06 * (1 - u); }
      st.rotation.z = lean;
      st.rotation.x = Math.sin(t * 1.1) * 0.04;
      // de vez em quando solta açúcar e canela
      a.ev.steam -= dt;
      if (a.ev.steam <= 0) { a.ev.steam = R(1.2, 2.4); c.fx.sparkle(worldOf(st, 0, 0.5, 0), new THREE.Color(2.6, 2.2, 1.8), 2, 0.15); }
      if (s.type === 'churrosChoc' && s.state === 'idle') {
        a.ev.heart -= dt;
        if (a.ev.heart <= 0) { a.ev.heart = R(1.8, 3); c.fx.hearts(a.m.root.position.clone().add(new V3(0.1, 1.1, 0)), 1, 0.6); }
        mood.happy = 1;
      }
      mood.angry = near ? 0.55 : 0; mood.happy = near ? 0 : 1;
      if (a.attackT < 0.15) mood.sleep = 0.9;
      if (ready) a.sq.t = 0.9; else if (a.attackT > 0.1) a.sq.t = 1;
      return [1 / Math.sqrt(sq), sq];
    }
    case 'doceDeLeite': {
      // mexe o doce com a colher de pau; quando uma formiga gruda na poça, ri e mexe mais rápido
      const close = c.closest(s);
      const stuck = close > 0.3 && close < 3.6;
      a.ev.dart += dt * (stuck ? 4.5 : 1.3);
      const sp = p.spoon;
      p.goo.rotation.y = a.ev.dart;
      sp.rotation.x = Math.sin(a.ev.dart * 2) * 0.12;
      p.pot.rotation.z = Math.sin(t * 2) * 0.03 + (stuck ? Math.sin(t * 18) * 0.03 : 0);
      p.cloth.rotation.y = Math.sin(t * 1.3) * 0.08;
      a.ev.steam -= dt;
      if (a.ev.steam <= 0) { a.ev.steam = R(0.9, 1.6); c.fx.steam(worldOf(p.goo, R(-0.1, 0.1), 0.05, R(-0.1, 0.1))); }
      mood.happy = 1; mood.sleep = stuck ? 0.75 : 0.2; mood.lookX = stuck ? 1 : mood.lookX;
      const giggle = stuck ? Math.abs(Math.sin(t * 16)) * 0.03 : 0;
      return [1 / Math.sqrt(sq) + giggle * 0.5, sq * (1 + Math.sin(t * 1.9) * 0.02) - giggle * 0.3];
    }
    case 'bombom': {
      // arteiro: olha de um lado pro outro, abafando uma risadinha; se pegam ele, o pavio acende
      const grabbed = s.grabbers.length > 0;
      a.ev.dart -= dt;
      if (a.ev.dart <= 0) { a.ev.dart = R(0.7, 1.9); a.ev.look = a.ev.look > 0 ? -0.9 : 1; }
      mood.lookX = grabbed ? 0 : a.ev.look;
      mood.happy = 1; mood.sleep = grabbed ? 0.85 : 0.3;
      const spark = p.spark as THREE.Sprite;
      spark.visible = grabbed;
      if (grabbed) { spark.scale.setScalar(0.12 + Math.random() * 0.08); if (Math.random() < dt * 20) c.fx.sparkle(worldOf(p.fuse, 0.05, 0.09, 0), new THREE.Color(3, 2.2, 1), 1, 0.1); }
      p.ball.rotation.z = grabbed ? Math.sin(t * 40) * 0.08 : Math.sin(t * 1.3) * 0.06;
      p.ball.position.y = 0.25 + (grabbed ? 0 : Math.abs(Math.sin(t * 9)) * 0.008 * (Math.sin(t * 0.7) > 0.6 ? 1 : 0));
      p.bow.rotation.y = 0.4 + Math.sin(t * 2.4) * 0.2;
      return [1 / Math.sqrt(sq), sq];
    }
    case 'bemCasado': {
      // os dois pãezinhos casados: embalam devagar, cochilam sorrindo, coraçõezinhos
      p.cake.rotation.z = Math.sin(t * 1.1) * 0.05;
      p.cake.rotation.y = Math.sin(t * 0.6) * 0.12;
      p.bow.rotation.z = Math.sin(t * 2.2) * 0.12;
      a.ev.heart -= dt;
      if (a.ev.heart <= 0 && s.state === 'idle') { a.ev.heart = R(1.6, 2.8); c.fx.hearts(a.m.root.position.clone().add(new V3(0.1, 0.9, 0)), 1, 0.6); }
      mood.happy = 1; mood.sleep = s.grabbers.length ? 0 : 0.7; mood.angry = s.grabbers.length ? 0.6 : 0;
      const breathe = 1 + Math.sin(t * 1.6) * 0.02;
      return [breathe / Math.sqrt(sq), sq * (2 - breathe)];
    }
  }
  return null;
}

// ───────────────────────── bichos ─────────────────────────
export const GAIT3: Record<string, { f: number; swing: number; bob: number }> = {
  correicao: { f: 30, swing: 0.55, bob: 0.015 },
  besouro: { f: 8, swing: 0.34, bob: 0.02 },
};

/** extras depois do andar genérico (correição, besouro) */
export function antExtras3(act: AntActor, dt: number, c: Ctx, moving: boolean, ph: number) {
  const a = act.a, m = act.m, p = m.p, t = act.t;
  if (a.kind === 'correicao') {
    const clack = Math.max(0, Math.sin(t * 9)) ** 3;
    p.jawL.rotation.y = -0.1 - clack * 0.35; p.jawR.rotation.y = 0.1 + clack * 0.35;
    m.body.rotation.z = moving ? -0.1 : m.body.rotation.z;
  }
  if (a.kind === 'besouro') {
    // a bola de açúcar rola na frente; o besouro empurra com a cabeça baixa
    const ball = m.cap;
    if (ball && !act.capGone) {
      const inner = ball.children[0]?.userData.inner as THREE.Object3D | undefined;
      const dx = a.x - act.prevX2;
      if (inner) inner.rotation.z += (dx / 0.28) * 1;
      ball.position.y = 0.28 + (moving ? Math.abs(Math.sin(ph)) * 0.01 : 0);
      m.body.rotation.z = moving ? -0.18 : -0.05;
      m.head.rotation.z = -0.25;
      if (moving && Math.random() < dt * 4) c.fx.sparkle(ball.getWorldPosition(new V3()).add(new V3(0, -0.2, 0)), new THREE.Color(2.6, 2.6, 2.8), 1, 0.12);
    }
    p.shell.rotation.x = Math.sin(t * 1.3) * 0.02;
  }
  act.prevX2 = a.x;
}

/** a vespa: voa alto, asas zumbindo, perninhas penduradas; carrega a fatia no ar */
export function animVespa(act: AntActor, dt: number, c: Ctx, sq: number) {
  const a = act.a, m = act.m, p = m.p, t = act.t, o = m.root;
  const dead = a.state === 'dead';
  const carry = a.state === 'carrySlice';
  const hover = Math.sin(t * 5.5) * 0.06 + Math.sin(t * 2.3) * 0.03;
  o.position.y = Math.max(0, a.y + (dead ? 0 : hover) - 0.24 * (a.y > 0.1 ? 1 : 0) + (a.y > 0.1 ? 0.1 : 0));
  const flap = dead ? 0 : Math.sin(t * 62);
  for (let i = 0; i < 4; i++) {
    const w = p['wing' + i];
    const s = w.userData.s as number, k = w.userData.k as number;
    w.rotation.x = s * (0.25 + flap * (k ? 0.75 : 0.9));
  }
  if (!dead && Math.random() < dt * 2.5) c.fx.sparkle(worldOf(p.wing0, -0.1, 0, 0), new THREE.Color(0.8, 0.9, 1.1), 1, 0.04);
  // corpo inclinado para a frente voando; a barriga balança (ferrão pronto)
  m.body.rotation.z = dead ? damp(m.body.rotation.z, 0, 4, dt) : carry ? -0.05 + Math.sin(t * 3) * 0.05 : -0.22 + Math.sin(t * 4) * 0.04;
  p.abdomen.rotation.z = 0.35 + Math.sin(t * 7) * 0.12;
  for (const L of m.legs) { L.hip.rotation.y = Math.sin(t * 6 + L.ph) * 0.12; L.hip.rotation.z = damp(L.hip.rotation.z, carry && L.i === 0 ? 1.0 : 0.25, 8, dt); L.hip.rotation.x = 0; }
  for (const [i, g] of m.antennae.entries()) { g.rotation.z = Math.sin(t * 8 + i) * 0.2; g.rotation.x = Math.sin(t * 5 + i * 2) * 0.15; }
  m.head.rotation.z = Math.sin(t * 2) * 0.1;
  m.body.position.y = 0.24;
  m.body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
  faceTick(m.face, dt, { lookY: -0.4, angry: carry ? 0 : 0.75, happy: carry ? 1 : 0, scared: dead ? 1 : 0 });
}

/** Capitão Besourão: navega no barco de biscoito, atira com o canhão, afunda e volta a pé */
export function animBesourao(act: AntActor, dt: number, c: Ctx, sq: number) {
  const a = act.a, m = act.m, p = m.p, t = act.t, o = m.root;
  const boat = p.boat, sail = p.sail, cannon = p.cannon;
  const ph = a.capPhase;
  act.cannonT += dt;
  (p.stars as THREE.Group).visible = a.stun > 0;
  (p.stars as THREE.Group).rotation.y += dt * 6;
  const S = 2.1;
  if (ph === 'sail') {
    boat.visible = true;
    boat.position.y = Math.sin(t * 1.4) * 0.04;
    boat.rotation.x = Math.sin(t * 1.1) * 0.05; boat.rotation.z = Math.sin(t * 0.8) * 0.04;
    sail.rotation.y = Math.sin(t * 1.6) * 0.1;
    sail.scale.z = 1 + Math.sin(t * 2.3) * 0.1;
    // tranco do canhão
    const ct = act.cannonT;
    cannon.position.x = 1.2 - (ct < 0.12 ? ct / 0.12 : Math.max(0, 1 - (ct - 0.12) / 0.5)) * 0.2;
    cannon.rotation.z = ct < 0.5 ? Math.sin(ct * 30) * 0.05 * (1 - ct / 0.5) : 0;
    // em pé no convés, olhando de luneta
    m.body.position.y = 0.46 + boat.position.y + Math.sin(t * 2.2) * 0.01;
    m.body.rotation.z = boat.rotation.z * 0.5;
    p.arm.rotation.z = ct < 0.8 ? -0.6 : 0.55 + Math.sin(t * 0.9) * 0.15; // aponta quando atira
    for (const L of m.legs) L.hip.visible = false; // sentado no barco
    o.position.y = -0.12;
    if (Math.random() < dt * 3) c.fx.trail(o.position.clone().add(new V3(R(1.2, 1.6), 0.15, R(-0.7, 0.7))), 0xe8c8b0, 0.05);
    faceTick(m.face, dt, { lookY: 0.1, angry: a.stun > 0 ? 0 : 0.8, scared: a.stun > 0 ? 0.8 : 0 });
  } else if (ph === 'sink') {
    // o barco afunda devagar, inclinando; ele bate continência e some na calda
    const u = clamp(a.capT / 2.2, 0, 1);
    boat.position.y = -easeInOut(u) * 1.3; boat.rotation.z = u * 0.5; boat.rotation.x = Math.sin(t * 6) * 0.05 * (1 - u);
    m.body.position.y = 0.46 - easeInOut(u) * 1.6;
    p.arm.rotation.z = 1.6;
    o.position.y = -0.12;
    if (Math.random() < dt * 18) c.fx.trail(o.position.clone().add(new V3(R(-1, 1), 0.1, R(-0.6, 0.6))), 0x8a5030, 0.07);
    faceTick(m.face, dt, { scared: 1 });
  } else {
    // a pé (nadando na calda), bravo e mais rápido
    boat.visible = false;
    for (const L of m.legs) L.hip.visible = true;
    const moving = !a.grab && a.stun <= 0;
    const ph2 = t * 9;
    for (const L of m.legs) { L.hip.rotation.y = moving ? Math.sin(ph2 + L.ph) * 0.5 : damp(L.hip.rotation.y, 0, 6, dt); L.hip.rotation.x = moving ? Math.max(0, Math.cos(ph2 + L.ph)) * 0.35 * L.s : 0; }
    act.surfT += dt;
    const rise = clamp(act.surfT / 0.6, 0, 1);
    m.body.position.y = lerp(-0.6, 0.44, easeInOut(rise)) + (moving ? Math.abs(Math.sin(ph2)) * 0.04 : 0);
    m.body.rotation.z = a.grab ? -0.35 + Math.sin(t * 20) * 0.08 : -0.12;
    p.arm.rotation.z = a.grab ? 1.4 : Math.sin(t * 6) * 0.5;
    o.position.y = c.liquid(a.row) ? -0.18 : 0;
    if (c.liquid(a.row) && moving && Math.random() < dt * 8) c.fx.trail(o.position.clone().add(new V3(R(0.3, 0.8), 0.15, R(-0.5, 0.5))), 0xa86a40, 0.06);
    if (Math.random() < dt * 2.5) c.fx.puff(o.position.clone().add(new V3(0.5, 1.6, 0)), 0xffffff, 1, 0.4);
    faceTick(m.face, dt, { lookY: 0.1, angry: a.stun > 0 ? 0 : 1, scared: a.stun > 0 ? 0.8 : 0 });
  }
  p.hat.rotation.z = 0.15 + Math.sin(t * 2) * 0.04;
  for (const [i, g] of m.antennae.entries()) g.rotation.z = Math.sin(t * 3 + i) * 0.2;
  m.body.scale.set(S / Math.sqrt(sq), S * sq, S / Math.sqrt(sq));
}
