/**
 * Animações do Mundo 4 (noite). Chamadas pelo SweetActor/AntActor (actors.ts) a cada quadro.
 */
import * as THREE from 'three';
import type { AntActor, Ctx, SweetActor } from './actors';
import { canvasTex, clamp, damp, faceTick, lerp, R, sprite, V3, type Mood } from './kit';

const W = new V3();
const worldOf = (o: THREE.Object3D, x = 0, y = 0, z = 0) => o.localToWorld(W.set(x, y, z)).clone();

let spiralTex: THREE.Texture | null = null;
export function spiralSprite() {
  spiralTex ??= canvasTex(64, 64, (g) => { g.strokeStyle = '#c8a0ff'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 120; i++) { const a = (i / 120) * Math.PI * 6, r = (i / 120) * 28; const x = 32 + Math.cos(a) * r, y = 32 + Math.sin(a) * r; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); });
  return sprite(spiralTex, 0xffffff, 0.22, 1, false);
}

function flicker(a: SweetActor, t: number) {
  const fo = a.m.p.flameO, gl = a.m.p.glow as THREE.Sprite | undefined;
  if (fo) { fo.scale.set(1 + Math.sin(t * 23) * 0.08, 1 + Math.sin(t * 17) * 0.18 + Math.sin(t * 31) * 0.06, 1); fo.rotation.z = Math.sin(t * 7) * 0.12; }
  if (gl) gl.material.opacity = 0.6 + Math.sin(t * 13) * 0.08 + Math.sin(t * 29) * 0.05;
}

/** devolve [sx, sy] para os doces do Mundo 4, ou null se não for um deles */
export function animSweet4(a: SweetActor, dt: number, c: Ctx, mood: Mood): [number, number] | null {
  const s = a.s, m = a.m, p = m.p, t = a.t;
  const sq = a.sq.x;
  switch (s.type) {
    case 'vela': {
      flicker(a, t);
      p.stick.rotation.z = Math.sin(t * 1.6) * 0.04;
      mood.happy = 1; mood.sleep = 0.2 + Math.sin(t * 0.7) * 0.1; mood.lookY = 0.3;
      return [1 / Math.sqrt(sq), sq];
    }
    case 'estrela': {
      // gira devagar, brilha; no tiro dá uma piscadela e um giro rápido
      const st = p.star;
      const at = a.attackT;
      st.rotation.y = Math.sin(t * 0.9) * 0.4 + (at < 0.4 ? (1 - at / 0.4) * Math.PI * 2 : 0);
      st.position.y = 0.44 + Math.sin(t * 2.2) * 0.02;
      (p.glow as THREE.Sprite).material.opacity = 0.4 + Math.sin(t * 3) * 0.12 + (at < 0.3 ? 0.4 : 0);
      if (at < 0.2) mood.sleep = 0.9;
      mood.happy = 1;
      return [1 / Math.sqrt(sq), sq];
    }
    case 'pirulito': {
      // a espiral gira sempre; quando hipnotiza, gira rapidíssimo e os olhinhos viram espiral
      const hyp = a.ev.dodge < 1.6;
      a.ev.look += dt * (hyp ? 14 : 1.6);
      p.spin.rotation.y = a.ev.look;
      p.swirlEyes.visible = hyp;
      m.face.eyes.visible = !hyp;
      p.disc.rotation.z = Math.sin(t * 1.4) * 0.08;
      if (hyp) { p.swirlEyes.rotation.z += dt * 9; mood.happy = 1; }
      mood.lookX = Math.sin(t * 0.6);
      return [1 / Math.sqrt(sq), sq];
    }
    case 'tortaLimao':
    case 'suspiro': {
      // respira devagarinho, sonolento; quando boceja: estica, abre a boca e solta "zzz"
      const yawn = a.ev.dodge < 1.4 ? Math.sin(clamp(a.ev.dodge / 1.4, 0, 1) * Math.PI) : 0;
      const breathe = 1 + Math.sin(t * 1.3) * 0.03;
      mood.sleep = yawn > 0.2 ? 1 : 0.55 + Math.sin(t * 0.5) * 0.2; mood.scared = yawn > 0.4 ? 0.6 : 0; mood.happy = 1;
      if (s.type === 'suspiro') { p.cap.rotation.z = Math.sin(t * 1.3) * 0.1 - yawn * 0.4; }
      else { p.lemon.rotation.y += dt * 0.8; }
      return [breathe / Math.sqrt(sq) * (1 - yawn * 0.06), sq * (2 - breathe) * (1 + yawn * 0.18)];
    }
    case 'cupcakeVela': {
      flicker(a, t);
      const breathe = 1 + Math.sin(t * 2.4) * 0.025;
      if (s.state === 'idle' && c.nearAnt(s) > 0 && s.cd < 0.18 && s.cd > 0) a.sq.t = 0.84; else if (a.attackT > 0.1) a.sq.t = 1;
      p.swirl.rotation.y += dt * (0.4 + (a.attackT < 0.3 ? 8 : 0));
      p.top.rotation.z = damp(p.top.rotation.z, a.attackT < 0.15 ? -0.18 : Math.sin(t * 1.8) * 0.04, 10, dt);
      mood.happy = 1; mood.angry = c.nearAnt(s) > 0 ? 0.5 : 0;
      return [breathe / Math.sqrt(sq), sq * (2 - breathe)];
    }
    case 'algodaoEstrela': {
      const cl = p.cloud;
      cl.position.y = 0.66 + Math.sin(t * 1.6) * 0.035;
      cl.rotation.y = Math.sin(t * 0.7) * 0.25 + t * 0.2;
      for (const ch of cl.children) if (ch.userData.k !== undefined) ch.scale.setScalar(1 + Math.sin(t * 4 + ch.userData.k * 1.3) * 0.25);
      (p.glow as THREE.Sprite).material.opacity = 0.3 + Math.sin(t * 2) * 0.1;
      mood.happy = 1; mood.sleep = 0.3;
      return [1 / Math.sqrt(sq), sq];
    }
  }
  return null;
}

// ───────────────────────── bichos ─────────────────────────
export const GAIT4: Record<string, { f: number; swing: number; bob: number }> = {
  sombra: { f: 24, swing: 0.5, bob: 0.02 },
  aranhinha: { f: 20, swing: 0.4, bob: 0.015 },
};

/** silhueta no escuro: o corpo some na noite e só os olhinhos brilham */
export function darkness(act: AntActor, dt: number, dark: number) {
  const m = act.m;
  act.darkV = damp(act.darkV, dark, 6, dt);
  const d = act.darkV;
  if (d < 0.01 && !act.eyesG) return;
  for (const mat of m.mats) {
    const base = (mat.userData.base as THREE.Color | undefined) ?? (mat.userData.base = mat.color.clone());
    mat.color.copy(base).lerp(NIGHT, d * 0.82);
  }
  if (!act.eyesG) {
    act.eyesG = true;
    act.eyeSprites = [];
    for (const e of m.face.eyes.children) { const sp = sprite(EYE_TEX(), new THREE.Color(1.6, 1.5, 0.6), 0.16, 0); sp.position.z = 0.02; e.add(sp); act.eyeSprites.push(sp); }
  }
  for (const sp of act.eyeSprites ?? []) sp.material.opacity = 0; // no escuro não aparece nem o brilho dos olhos
}
const NIGHT = new THREE.Color(0x14122a);
let eyeTex: THREE.Texture | null = null;
const EYE_TEX = () => (eyeTex ??= canvasTex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,220,1)'); gr.addColorStop(0.35, 'rgba(255,240,120,0.8)'); gr.addColorStop(1, 'rgba(255,220,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); }));

/** extras depois do andar genérico (sombra, aranhinha no chão) */
export function antExtras4(act: AntActor, dt: number, c: Ctx, moving: boolean) {
  const a = act.a, m = act.m, p = m.p, t = act.t;
  if (a.kind === 'sombra') {
    p.hood.rotation.z = Math.sin(t * 9) * 0.08;
    m.body.rotation.z = moving ? -0.12 : 0;
    if (moving && Math.random() < dt * 6) c.fx.puff(m.root.position.clone().add(new V3(R(0.15, 0.3), 0.08, R(-0.1, 0.1))), 0x4a3a7a, 1, 0.2);
  }
  // hipnotizada: cabeça gira devagar e uma espiral roda em cima
  const hyp = (a.hypno ?? 0) > 0;
  if (hyp && !act.spiral) { act.spiral = spiralSprite(); act.spiral.position.set(0, 0.75, 0); m.root.add(act.spiral); }
  if (act.spiral) { act.spiral.visible = hyp; if (hyp) { act.spiral.material.rotation += dt * 6; m.head.rotation.y = Math.sin(t * 3) * 0.5; } }
  // dormindo (suspiro): zzz de vez em quando
  if ((a.zzz ?? 0) > 0 && a.stun > 0) {
    act.zzzT -= dt;
    if (act.zzzT <= 0) { act.zzzT = 0.9; c.fx.icon(ZZZ(), m.root.position.clone().add(new V3(0.1, 0.6, 0)), 0.18, 0.9, 0.5); }
    m.body.rotation.z = damp(m.body.rotation.z, 0.25, 6, dt);
  }
}
let zzz: THREE.Texture | null = null;
const ZZZ = () => (zzz ??= canvasTex(64, 64, (g) => { g.font = '700 46px Fredoka, sans-serif'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#3a2a6a'; g.strokeText('z', 32, 46); g.fillStyle = '#d8ccff'; g.fillText('z', 32, 46); }));

/** a mariposa: voa batendo as asas largas, tremula perto da luz */
export function animMariposa(act: AntActor, dt: number, c: Ctx, sq: number) {
  const a = act.a, m = act.m, p = m.p, t = act.t, o = m.root;
  const dead = a.state === 'dead';
  o.position.y = Math.max(0, a.y - (a.y > 0.1 ? 0.14 : 0) + (dead ? 0 : Math.sin(t * 4) * 0.08));
  const flap = dead ? 0 : Math.sin(t * 16);
  for (let i = 0; i < 4; i++) { const w = p['wing' + i]; const s = w.userData.s as number; w.rotation.x = s * (0.2 + flap * 0.8); }
  m.body.rotation.z = dead ? 0 : -0.15 + Math.sin(t * 4) * 0.08;
  for (const L of m.legs) { L.hip.rotation.y = Math.sin(t * 5 + L.ph) * 0.15; L.hip.rotation.z = 0.3; }
  for (const [i, g] of m.antennae.entries()) g.rotation.z = Math.sin(t * 6 + i) * 0.2;
  if (!dead && Math.random() < dt * 3) c.fx.sparkle(worldOf(p.wing0, 0, 0, 0.1), new THREE.Color(0.9, 0.85, 0.7), 1, 0.08);
  m.body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
  faceTick(m.face, dt, { lookY: -0.3, happy: 1, sleep: 0.35, scared: dead ? 1 : 0 });
}

/** aranhinha pendurada no fio (descendo, enrolando o doce, subindo) */
export function animAranhinha(act: AntActor, dt: number, c: Ctx, sq: number) {
  const a = act.a, m = act.m, p = m.p, t = act.t, o = m.root;
  const hanging = a.state === 'hang';
  const thread = p.thread as THREE.Mesh;
  thread.visible = hanging;
  if (hanging) {
    o.position.y = a.y - 0.3;
    o.rotation.y = damp(o.rotation.y, Math.PI / 2 + Math.sin(t * 1.3) * 0.3, 4, dt);
    thread.scale.y = Math.max(0.1, 4.6 - o.position.y);
    m.body.rotation.z = Math.sin(t * 2) * 0.1;
    const busy = a.spPhase === 'stay';
    for (const L of m.legs) { L.hip.rotation.y = Math.sin(t * (busy ? 26 : 6) + L.ph) * (busy ? 0.35 : 0.15); L.hip.rotation.z = busy ? 0.3 : -0.2; L.hip.rotation.x = 0; }
    if (busy && Math.random() < dt * 10) c.fx.sparkle(o.position.clone().add(new V3(0, -0.15, 0)), new THREE.Color(1.4, 1.4, 1.6), 1, 0.15);
    m.body.scale.set(0.75 / Math.sqrt(sq), 0.75 * sq, 0.75 / Math.sqrt(sq));
    faceTick(m.face, dt, { lookY: -0.6, happy: busy ? 1 : 0.4, angry: 0.3 });
    return true;
  }
  return false;
}

/** Dona Aranha: anda tricotando, tece teias, sobe pelo fio e desce em outra faixa */
export function animAranha(act: AntActor, dt: number, c: Ctx, sq: number) {
  const a = act.a, m = act.m, p = m.p, t = act.t, o = m.root;
  const ph = a.arPhase ?? 'walk';
  (p.stars as THREE.Group).visible = a.stun > 0;
  (p.stars as THREE.Group).rotation.y += dt * 6;
  const thread = p.thread as THREE.Mesh;
  thread.visible = ph !== 'walk' || act.surfT < 1;
  o.position.y = a.y;
  thread.scale.y = Math.max(0.2, 6 - a.y);
  const moving = ph === 'walk' && !a.grab && a.stun <= 0;
  const g = t * (ph === 'walk' ? 7 : 3);
  for (const L of m.legs) {
    L.hip.rotation.y = moving ? Math.sin(g + L.ph + L.i) * 0.35 : ph === 'walk' ? damp(L.hip.rotation.y, 0, 6, dt) : Math.sin(t * 4 + L.ph) * 0.2;
    L.hip.rotation.x = moving ? Math.max(0, Math.cos(g + L.ph + L.i)) * 0.3 * L.s : 0;
    L.hip.rotation.z = ph === 'climb' ? 0.6 : 0;
  }
  m.body.position.y = 0.6 + (moving ? Math.abs(Math.sin(g)) * 0.03 : 0);
  m.body.rotation.z = a.grab ? -0.3 + Math.sin(t * 18) * 0.06 : ph === 'climb' ? 0.5 : 0;
  // agulhas de tricô (clique-clique) e o xale balançando
  p.knit.rotation.x = Math.sin(t * 9) * 0.25;
  p.shawl.rotation.y = Math.sin(t * 1.5) * 0.08;
  act.cannonT += dt;
  if (act.cannonT < 0.6) p.knit.rotation.z = Math.sin(act.cannonT * 20) * 0.5;
  const S = 2.0;
  m.body.scale.set(S / Math.sqrt(sq), S * sq, S / Math.sqrt(sq));
  faceTick(m.face, dt, { lookY: 0.1, angry: a.stun > 0 ? 0 : ph === 'climb' ? 0.3 : 0.75, happy: a.grab ? 1 : 0, scared: a.stun > 0 ? 0.8 : 0 });
  void lerp;
}
