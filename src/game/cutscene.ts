/**
 * Diretor de cutscenes: uma linha do tempo com planos de câmera (dolly, grua, órbita, aproximação,
 * troca de foco pelo tilt-shift), deixas (sons, efeitos), cartelas de lugar/capítulo, tarjas pretas
 * e fades em DOM, e "segure para pular" com um anel de progresso no canto.
 *
 * O conteúdo da cena é desenhado por `def.update(t, dt)` — idealmente uma função pura do tempo, para
 * que `seek()` funcione (as partículas são reconstruídas com um pequeno pré-rolo silencioso).
 */
import * as THREE from 'three';
import '@fontsource/fredoka/400.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import type { Stage } from '../view/stage';

// ───────────────────────── tempo e curvas ─────────────────────────
export type Ease = (u: number) => number;
const c01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const E = {
  linear: (u: number) => u,
  in: (u: number) => u * u,
  out: (u: number) => 1 - (1 - u) * (1 - u),
  inOut: (u: number) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2),
  in3: (u: number) => u * u * u,
  out3: (u: number) => 1 - Math.pow(1 - u, 3),
  inOut3: (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  sine: (u: number) => 0.5 - Math.cos(u * Math.PI) / 2,
  outBack: (u: number) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); },
  outElastic: (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : Math.pow(2, -10 * u) * Math.sin((u * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
  step: (u: number) => (u < 1 ? 0 : 1),
};
export const sat = c01;
/** progresso 0..1 entre a e b, com curva */
export const prog = (t: number, a: number, b: number, e: Ease = E.inOut) => e(c01((t - a) / (b - a)));
/** envelope: sobe de a→b, fica, desce de c→d */
export const env = (t: number, a: number, b: number, c: number, d: number, e: Ease = E.inOut) => prog(t, a, b, e) * (1 - prog(t, c, d, e));
/** um "pulinho" senoidal de duração d começando em a */
export const bump = (t: number, a: number, d: number) => (t > a && t < a + d ? Math.sin(((t - a) / d) * Math.PI) : 0);
/** oscilação amortecida depois de um impulso em a (follow-through) */
export const wob = (t: number, a: number, amp: number, freq = 3, decay = 5) => (t < a ? 0 : amp * Math.exp(-(t - a) * decay) * Math.sin((t - a) * freq * Math.PI * 2));
/** valores por chaves [tempo, valor] com curva entre chaves */
export function pw(t: number, keys: ReadonlyArray<readonly [number, number]>, e: Ease = E.inOut): number {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t < keys[i][0]) { const a = keys[i - 1], b = keys[i]; return a[1] + (b[1] - a[1]) * e((t - a[0]) / Math.max(1e-6, b[0] - a[0])); }
  }
  return keys[keys.length - 1][1];
}
export type V3L = readonly [number, number, number];
export function pwV(t: number, keys: ReadonlyArray<readonly [number, V3L]>, out: THREE.Vector3, e: Ease = E.inOut): THREE.Vector3 {
  if (t <= keys[0][0]) return out.set(keys[0][1][0], keys[0][1][1], keys[0][1][2]);
  for (let i = 1; i < keys.length; i++) {
    if (t < keys[i][0]) {
      const a = keys[i - 1], b = keys[i], u = e((t - a[0]) / Math.max(1e-6, b[0] - a[0]));
      return out.set(a[1][0] + (b[1][0] - a[1][0]) * u, a[1][1] + (b[1][1] - a[1][1]) * u, a[1][2] + (b[1][2] - a[1][2]) * u);
    }
  }
  const l = keys[keys.length - 1][1];
  return out.set(l[0], l[1], l[2]);
}

// ───────────────────────── planos de câmera ─────────────────────────
export interface CamPose { pos: THREE.Vector3; look: THREE.Vector3; fov: number; roll: number }
export interface Shot {
  at: number; end: number; name?: string;
  /** pontos de passagem da câmera (1 = fixa, 2 = reta, 3+ = curva suave) */
  pos: V3L[]; look: V3L[];
  ease?: Ease;
  fov?: number | [number, number];
  roll?: number;
  /** ajuste livre depois do caminho (seguir um personagem, órbita…) */
  cam?: (u: number, t: number, c: CamPose) => void;
  /** ponto em foco (o tilt-shift centraliza a faixa nítida nele) */
  focus?: V3L | (() => THREE.Vector3 | null);
  /** meia-altura da faixa nítida (fração da área visível) e força do desfoque */
  band?: number; blur?: number;
  /** respiração de câmera na mão (unidades do mundo) */
  sway?: number;
}
export interface Cue { at: number; run: (silent: boolean) => void }
export interface Card { at: number; end: number; title: string; sub?: string; kicker?: string }
export interface CutsceneDef {
  duration: number;
  shots: Shot[];
  cues: Cue[];
  cards: Card[];
  /** opacidade do preto por chaves [t, 0..1] */
  black: [number, number][];
  /** tarjas (0..1) por chaves */
  bars: [number, number][];
  update(t: number, dt: number): void;
  /** antes de um seek: limpar partículas etc. */
  reset?(): void;
  /** chamado uma vez ao terminar (pulado ou não), antes de tirar o preto */
  finish?(skipped: boolean): void;
  onSkipStart?(): void;
}

// ───────────────────────── foto do palco (para restaurar tudo) ─────────────────────────
interface LightSnap { l: THREE.Light; color: THREE.Color; intensity: number; visible: boolean; pos: THREE.Vector3; ground?: THREE.Color; target?: THREE.Vector3 }
export function snapshotStage(stage: Stage) {
  const sc = stage.scene, cam = stage.camera, sun = stage.sun;
  const lights: LightSnap[] = [];
  sc.traverse((o) => {
    const l = o as THREE.Light;
    if (!l.isLight) return;
    const s: LightSnap = { l, color: l.color.clone(), intensity: l.intensity, visible: l.visible, pos: l.position.clone() };
    if ((l as THREE.HemisphereLight).isHemisphereLight) s.ground = (l as THREE.HemisphereLight).groundColor.clone();
    if ((l as THREE.DirectionalLight).isDirectionalLight) s.target = (l as THREE.DirectionalLight).target.position.clone();
    lights.push(s);
  });
  const shadowCam = sun.shadow.camera;
  const shadow = { left: shadowCam.left, right: shadowCam.right, top: shadowCam.top, bottom: shadowCam.bottom, near: shadowCam.near, far: shadowCam.far, bias: sun.shadow.bias, normalBias: sun.shadow.normalBias, radius: sun.shadow.radius };
  const bg = sc.background;
  const bgSnap = bg instanceof THREE.Color ? bg.clone() : bg;
  const fog = sc.fog;
  const fogSnap = fog ? { color: fog.color.clone(), near: (fog as THREE.Fog).near, far: (fog as THREE.Fog).far, density: (fog as THREE.FogExp2).density } : null;
  const envI = sc.environmentIntensity;
  const exposure = stage.renderer.toneMappingExposure;
  const camSnap = { pos: cam.position.clone(), quat: cam.quaternion.clone(), fov: cam.fov, near: cam.near, far: cam.far, up: cam.up.clone() };
  const tilt = (p: typeof stage.tiltH) => ({ amount: p.uniforms.amount.value as number, band: p.uniforms.band.value as number, center: p.uniforms.center.value as number, enabled: p.enabled });
  const tiltH = tilt(stage.tiltH), tiltV = tilt(stage.tiltV);
  const g = stage.grade.uniforms;
  const grade = { fade: g.fade.value as number, vig: g.vig.value as number, sat: g.sat.value as number, tint: (g.tint.value as THREE.Color).clone() };
  const bloom = { strength: stage.bloom.strength, radius: stage.bloom.radius, threshold: stage.bloom.threshold };
  const camMode = stage.camMode, worldVis = stage.world.visible, setVis = stage.set.visible;
  const shake = stage.shake;
  return () => {
    for (const s of lights) {
      s.l.color.copy(s.color); s.l.intensity = s.intensity; s.l.visible = s.visible; s.l.position.copy(s.pos);
      if (s.ground) (s.l as THREE.HemisphereLight).groundColor.copy(s.ground);
      if (s.target) { const t = (s.l as THREE.DirectionalLight).target; t.position.copy(s.target); t.updateMatrixWorld(); }
    }
    Object.assign(shadowCam, { left: shadow.left, right: shadow.right, top: shadow.top, bottom: shadow.bottom, near: shadow.near, far: shadow.far });
    shadowCam.updateProjectionMatrix();
    sun.shadow.bias = shadow.bias; sun.shadow.normalBias = shadow.normalBias; sun.shadow.radius = shadow.radius;
    sc.background = bgSnap instanceof THREE.Color ? bgSnap.clone() : bgSnap;
    sc.fog = fog;
    if (fog && fogSnap) { fog.color.copy(fogSnap.color); if ((fog as THREE.Fog).isFog) { (fog as THREE.Fog).near = fogSnap.near; (fog as THREE.Fog).far = fogSnap.far; } else (fog as THREE.FogExp2).density = fogSnap.density; }
    sc.environmentIntensity = envI;
    stage.renderer.toneMappingExposure = exposure;
    cam.position.copy(camSnap.pos); cam.quaternion.copy(camSnap.quat); cam.fov = camSnap.fov; cam.near = camSnap.near; cam.far = camSnap.far; cam.up.copy(camSnap.up); cam.updateProjectionMatrix();
    const put = (p: typeof stage.tiltH, s: typeof tiltH) => { p.uniforms.amount.value = s.amount; p.uniforms.band.value = s.band; p.uniforms.center.value = s.center; };
    put(stage.tiltH, tiltH); put(stage.tiltV, tiltV);
    const gu = stage.grade.uniforms;
    gu.fade.value = grade.fade; gu.vig.value = grade.vig; gu.sat.value = grade.sat; (gu.tint.value as THREE.Color).copy(grade.tint);
    stage.bloom.strength = bloom.strength; stage.bloom.radius = bloom.radius; stage.bloom.threshold = bloom.threshold;
    stage.world.visible = worldVis; stage.set.visible = setVis;
    stage.shake = shake;
    stage.camMode = camMode;
    stage.resize(); // volta a câmera da batalha para o enquadramento certo
  };
}

// ───────────────────────── DOM ─────────────────────────
const CSS = `
.cine{position:absolute;inset:0;z-index:60;overflow:hidden;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;font-family:Fredoka,'Trebuchet MS',sans-serif;cursor:default}
.cine .lbx{position:absolute;left:0;right:0;height:0;background:#000;will-change:transform}
.cine .lbx.lbt{top:0}.cine .lbx.lbb{bottom:0}
.cine .blk{position:absolute;inset:0;background:#000;opacity:1;pointer-events:none}
.cine .card{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;color:#fff4e6;pointer-events:none;opacity:0;padding:0 24px}
.cine .card .k{font-weight:600;font-size:clamp(13px,2.1vw,20px);letter-spacing:.42em;text-transform:uppercase;color:#ffd9a8;opacity:.9;margin-bottom:.5em;padding-left:.42em}
.cine .card .h{font-weight:700;font-size:clamp(30px,6.4vw,74px);line-height:1.05;letter-spacing:.02em;text-shadow:0 0 18px rgba(255,190,140,.55),0 0 42px rgba(255,140,170,.35),0 3px 0 rgba(90,40,30,.55)}
.cine .card .s{font-weight:400;font-size:clamp(14px,2.4vw,24px);letter-spacing:.3em;color:#cfe0ff;margin-top:.7em;padding-left:.3em;text-shadow:0 0 14px rgba(150,180,255,.6)}
.cine .card .orn{display:block;margin:.55em auto 0;width:min(240px,46vw);height:12px;opacity:.85}
.cine .skip{position:absolute;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));width:46px;height:46px;opacity:0;transition:opacity .35s;pointer-events:none}
.cine .skip svg{width:100%;height:100%;overflow:visible}
.cine .skip .bg{fill:rgba(0,0,0,.35);stroke:rgba(255,255,255,.25);stroke-width:2}
.cine .skip .pr{fill:none;stroke:#ffd36b;stroke-width:3.2;stroke-linecap:round;transform:rotate(-90deg);transform-origin:23px 23px;filter:drop-shadow(0 0 4px rgba(255,200,100,.8))}
.cine .skip .ic{fill:rgba(255,255,255,.9)}
`;
const ORN = `<svg class="orn" viewBox="0 0 240 12"><path d="M8 6H100M140 6H232" stroke="#ffd9a8" stroke-width="1.2" stroke-linecap="round" opacity=".7"/><path d="M120 1.5c-2.6-2.8-7-0.6-5.6 2.8 1 2.4 5.6 5.4 5.6 5.4s4.6-3 5.6-5.4c1.4-3.4-3-5.6-5.6-2.8z" fill="#ff8fb0"/><circle cx="106" cy="6" r="1.6" fill="#ffd9a8"/><circle cx="134" cy="6" r="1.6" fill="#ffd9a8"/></svg>`;

// ───────────────────────── o diretor ─────────────────────────
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
export class Director {
  t = 0;
  paused = false;
  private ended = false;
  private skipping = -1;
  private holdT = 0;
  private holding = false;
  private hintT = 4.5;
  private raf = 0;
  private last = 0;
  private resolve: ((r: 'done' | 'skipped') => void) | null = null;
  private el: HTMLDivElement;
  private barT: HTMLDivElement; private barB: HTMLDivElement; private blk: HTMLDivElement; private card: HTMLDivElement; private skipEl: HTMLDivElement; private ring: SVGCircleElement;
  private curCard = -1;
  private curves = new Map<Shot, { p: THREE.CatmullRomCurve3 | null; l: THREE.CatmullRomCurve3 | null }>();
  private pose: CamPose = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 30, roll: 0 };
  /** centro da faixa nítida do tilt-shift (o palco tenta pôr 0.5 a cada quadro; nós mandamos) */
  private center = 0.5;
  private patched: { h: unknown; v: unknown; oh: unknown; ov: unknown } | null = null;
  private off: (() => void)[] = [];
  /** fração da tela coberta por cada tarja agora */
  barFrac = 0;

  constructor(public stage: Stage, public root: HTMLElement, public def: CutsceneDef) {
    const el = (this.el = document.createElement('div'));
    el.className = 'cine';
    el.innerHTML = `<style>${CSS}</style><div class="blk"></div><div class="lbx lbt"></div><div class="lbx lbb"></div><div class="card"></div>
      <div class="skip"><svg viewBox="0 0 46 46"><circle class="bg" cx="23" cy="23" r="21"/><circle class="pr" cx="23" cy="23" r="21" stroke-dasharray="131.95" stroke-dashoffset="131.95"/><path class="ic" d="M15 15.5l9 7.5-9 7.5zM24 15.5l9 7.5-9 7.5z"/></svg></div>`;
    this.blk = el.querySelector('.blk')!; this.barT = el.querySelector('.lbx.lbt')!; this.barB = el.querySelector('.lbx.lbb')!; this.card = el.querySelector('.card')!;
    this.skipEl = el.querySelector('.skip')!; this.ring = el.querySelector('.pr')!;
    root.appendChild(el);
    // segurar para pular
    const down = (e: PointerEvent) => { e.preventDefault(); this.holding = true; this.hintT = Math.max(this.hintT, 1.2); };
    const up = () => { this.holding = false; };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    el.addEventListener('pointermove', () => { this.hintT = Math.max(this.hintT, 1.5); });
    const kd = (e: KeyboardEvent) => {
      if (this.ended) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.skip(); }
      else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); this.holding = true; this.hintT = Math.max(this.hintT, 1.2); }
    };
    const ku = (e: KeyboardEvent) => { if (e.key === ' ' || e.key === 'Enter') { this.holding = false; e.stopPropagation(); } };
    window.addEventListener('keydown', kd, true); window.addEventListener('keyup', ku, true);
    const vis = () => { this.last = performance.now(); this.holding = false; };
    document.addEventListener('visibilitychange', vis);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    this.off.push(() => { window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); window.removeEventListener('keydown', kd, true); window.removeEventListener('keyup', ku, true); document.removeEventListener('visibilitychange', vis); });
    for (const s of def.shots) this.curves.set(s, { p: s.pos.length > 2 ? new THREE.CatmullRomCurve3(s.pos.map((p) => new THREE.Vector3(...p)), false, 'centripetal') : null, l: s.look.length > 2 ? new THREE.CatmullRomCurve3(s.look.map((p) => new THREE.Vector3(...p)), false, 'centripetal') : null });
    this.patchTilt();
  }

  /** começa a tocar; resolve ao fim (ou ao pular) */
  run(): Promise<'done' | 'skipped'> {
    return new Promise((res) => {
      this.resolve = res;
      this.stage.perfHold = true;
      this.last = performance.now();
      this.fire(-1, 0, false);
      this.def.update(0, 0);
      this.applyCamera();
      this.applyDom(0);
      this.raf = requestAnimationFrame(this.frame);
    });
  }

  skip() {
    if (this.ended || this.skipping >= 0) return;
    this.skipping = 0;
    this.def.onSkipStart?.();
  }

  /** pula para t (pré-rolo silencioso para refazer as partículas) */
  seek(t: number, preroll = 1.2) {
    t = Math.max(0, Math.min(this.def.duration, t));
    this.def.reset?.();
    let s = Math.max(0, t - preroll);
    this.t = s;
    this.def.update(s, 0);
    const h = 1 / 30;
    while (s < t - 1e-6) { const d = Math.min(h, t - s); this.fire(s, s + d, true); s += d; this.t = s; this.def.update(s, d); }
    this.t = t;
    this.applyCamera();
    this.applyDom(0);
  }

  private frame = (now: number) => {
    if (this.ended) return;
    this.raf = requestAnimationFrame(this.frame);
    const raw = Math.min(0.25, Math.max(0, (now - this.last) / 1000)); // tempo real (segurar/pular)
    // tempo real: num aparelho lento a cena pula quadros, mas nunca fica em câmera lenta (som e imagem juntos)
    let dt = Math.min(0.25, raw);
    this.last = now;
    if (document.hidden) dt = 0;
    if (this.stage.lost && this.skipping < 0) this.skip();
    this.patchTilt();
    // segurar para pular
    if (this.holding && this.skipping < 0) { this.holdT += raw; if (this.holdT >= 0.9) this.skip(); } else this.holdT = Math.max(0, this.holdT - raw * 3);
    this.hintT -= raw;
    if (this.skipping >= 0) {
      this.skipping += raw;
      if (this.skipping >= 0.4) { this.finish(true); return; }
    } else if (!this.paused && dt > 0) {
      const t0 = this.t, t1 = Math.min(this.def.duration, this.t + dt);
      this.fire(t0, t1, false);
      this.t = t1;
      this.def.update(t1, dt);
      if (t1 >= this.def.duration) { this.applyCamera(); this.applyDom(dt); this.finish(false); return; }
    } else if (this.paused) this.def.update(this.t, 0);
    this.applyCamera();
    this.applyDom(dt);
  };

  private fire(t0: number, t1: number, silent: boolean) {
    for (const c of this.def.cues) if (c.at > t0 && c.at <= t1) { try { c.run(silent); } catch (e) { console.warn('cue', e); } }
  }

  shotAt(t: number): Shot {
    const sh = this.def.shots;
    let cur = sh[0];
    for (const s of sh) if (t >= s.at) cur = s;
    return cur;
  }

  /** quão "estreita" está a área visível (0 = paisagem larga, 1 = celular em pé) */
  private narrow() {
    const w = this.stage.container.clientWidth || 1, h = this.stage.container.clientHeight || 1;
    const vis = h * (1 - 2 * this.barFrac);
    const av = w / Math.max(1, vis);
    return { av, n: c01((2.2 - av) / (2.2 - 0.62)) };
  }

  private applyCamera() {
    const st = this.stage, cam = st.camera, s = this.shotAt(this.t), c = this.pose;
    const u = c01((this.t - s.at) / Math.max(1e-6, s.end - s.at));
    const ue = (s.ease ?? E.inOut)(u);
    const cv = this.curves.get(s)!;
    const lerpPts = (pts: V3L[], curve: THREE.CatmullRomCurve3 | null, out: THREE.Vector3) => {
      if (curve) return curve.getPoint(ue, out);
      if (pts.length === 1) return out.set(pts[0][0], pts[0][1], pts[0][2]);
      const a = pts[0], b = pts[1];
      return out.set(a[0] + (b[0] - a[0]) * ue, a[1] + (b[1] - a[1]) * ue, a[2] + (b[2] - a[2]) * ue);
    };
    lerpPts(s.pos, cv.p, c.pos);
    lerpPts(s.look, cv.l, c.look);
    c.fov = typeof s.fov === 'number' ? s.fov : s.fov ? s.fov[0] + (s.fov[1] - s.fov[0]) * ue : 30;
    c.roll = s.roll ?? 0;
    s.cam?.(u, this.t, c);
    // câmera na mão
    const sw = s.sway ?? 0.012, T = this.t;
    c.look.x += Math.sin(T * 0.9) * sw + Math.sin(T * 2.3) * sw * 0.35;
    c.look.y += Math.sin(T * 1.3 + 1) * sw * 0.8;
    // tela estreita: recua um pouco e abre a lente para caber o mesmo assunto
    const { av, n } = this.narrow();
    if (n > 0) { tmp.subVectors(c.pos, c.look); c.pos.copy(c.look).addScaledVector(tmp, 1 + 0.22 * n); }
    const tv = Math.tan((c.fov * Math.PI) / 360);
    const coverage = 1 - 0.42 * n, dolly = 1 + 0.22 * n;
    const tvVis = Math.max(tv, (tv * 2.2 * coverage) / dolly / av);
    const tvFull = tvVis / Math.max(0.3, 1 - 2 * this.barFrac);
    cam.fov = Math.min(80, (Math.atan(tvFull) * 360) / Math.PI);
    cam.position.copy(c.pos);
    cam.up.set(Math.sin(c.roll), Math.cos(c.roll), 0);
    cam.lookAt(c.look);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    // foco (tilt-shift)
    const vis = 1 - 2 * this.barFrac;
    let center = 0.5;
    const f = typeof s.focus === 'function' ? s.focus() : s.focus ? tmp2.set(s.focus[0], s.focus[1], s.focus[2]) : null;
    if (f) { tmp.copy(f).project(cam); if (tmp.z < 1) center = c01((tmp.y + 1) / 2); }
    this.center = center;
    const band = (s.band ?? 0.3) * vis, blur = s.blur ?? 2.2;
    for (const p of [st.tiltH, st.tiltV]) { p.uniforms.band.value = band; p.uniforms.amount.value = blur; }
  }

  private applyDom(dt: number) {
    const d = this.def, t = this.t;
    const w = this.stage.container.clientWidth || 1, h = this.stage.container.clientHeight || 1;
    // tarjas: em paisagem mostram ~2.2:1; em pé, ~0.66:1
    const portrait = h > w * 1.05;
    const target = portrait ? Math.max(0.06, (1 - w / 0.66 / h) / 2) : Math.max(0, (1 - w / 2.2 / h) / 2);
    const amt = pw(t, d.bars, E.inOut);
    this.barFrac = Math.min(0.24, target) * amt;
    const px = this.barFrac * h;
    this.barT.style.height = this.barB.style.height = `${px.toFixed(1)}px`;
    let blk = pw(t, d.black, E.linear);
    if (this.skipping >= 0) blk = Math.max(blk, c01(this.skipping / 0.35));
    this.blk.style.opacity = blk.toFixed(3);
    // cartelas
    let ci = -1;
    for (let i = 0; i < d.cards.length; i++) if (t >= d.cards[i].at && t < d.cards[i].end) ci = i;
    if (ci !== this.curCard) {
      this.curCard = ci;
      const c = d.cards[ci];
      this.card.innerHTML = c ? `${c.kicker ? `<div class="k">${c.kicker}</div>` : ''}<div class="h">${c.title}</div>${ORN}${c.sub ? `<div class="s">${c.sub}</div>` : ''}` : '';
    }
    if (ci >= 0) {
      const c = d.cards[ci];
      const a = env(t, c.at, c.at + 0.9, c.end - 0.8, c.end, E.sine);
      const u = c01((t - c.at) / (c.end - c.at));
      this.card.style.opacity = (this.skipping >= 0 ? 0 : a).toFixed(3);
      this.card.style.transform = `translateY(-50%) scale(${(1.04 - 0.04 * E.out(u)).toFixed(4)})`;
      this.card.style.letterSpacing = `${(0.06 * (1 - E.out(u))).toFixed(3)}em`;
    } else this.card.style.opacity = '0';
    // anel de pular
    const showSkip = this.holding || this.hintT > 0 || this.holdT > 0;
    this.skipEl.style.opacity = this.ended ? '0' : showSkip ? (this.holding ? '1' : '0.6') : '0';
    this.ring.setAttribute('stroke-dashoffset', (131.95 * (1 - c01(this.holdT / 0.9))).toFixed(2));
    void dt;
  }

  /** o palco recoloca o centro do tilt-shift a cada quadro; trocamos o uniforme por um que lê o nosso */
  private patchTilt() {
    const st = this.stage;
    if (this.patched && this.patched.h === st.tiltH && this.patched.v === st.tiltV) return;
    const self = this;
    const mk = () => ({ get value() { return self.center; }, set value(_v: number) { /* ignorado durante a cutscene */ } });
    const oh = st.tiltH.uniforms.center, ov = st.tiltV.uniforms.center;
    st.tiltH.uniforms.center = mk() as unknown as THREE.IUniform;
    st.tiltV.uniforms.center = mk() as unknown as THREE.IUniform;
    this.patched = { h: st.tiltH, v: st.tiltV, oh, ov };
  }
  private unpatchTilt() {
    const p = this.patched; if (!p) return;
    const st = this.stage;
    if (p.h === st.tiltH) st.tiltH.uniforms.center = p.oh as THREE.IUniform;
    if (p.v === st.tiltV) st.tiltV.uniforms.center = p.ov as THREE.IUniform;
    this.patched = null;
  }

  private finish(skipped: boolean) {
    if (this.ended) return;
    this.ended = true;
    cancelAnimationFrame(this.raf);
    for (const f of this.off) f();
    this.unpatchTilt();
    try { this.def.finish?.(skipped); } catch (e) { console.warn('cutscene finish', e); }
    // tira o preto devagar (o jogo já aparece por baixo), depois some com o DOM
    this.blk.style.transition = 'opacity .45s ease';
    this.blk.style.opacity = '1';
    this.card.style.opacity = '0';
    this.skipEl.style.opacity = '0';
    this.el.style.pointerEvents = 'none';
    requestAnimationFrame(() => {
      this.barT.style.transition = this.barB.style.transition = 'height .45s ease';
      this.barT.style.height = this.barB.style.height = '0px';
      this.blk.style.opacity = '0';
    });
    window.setTimeout(() => { this.el.remove(); this.resolve?.(skipped ? 'skipped' : 'done'); }, 480);
  }
}
