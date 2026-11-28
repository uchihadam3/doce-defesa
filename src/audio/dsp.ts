/**
 * Pure DSP primitives (no Web Audio objects): oscillators, filters, plucked strings, additive
 * partial banks, loop crossfades, mixing and a procedural reverb impulse. Everything here runs in
 * plain JS so it can be time-sliced on the main thread and unit-tested in Node.
 */
import { clamp } from './util';

export interface Rendered {
  /** mono, or left channel */
  data: Float32Array;
  /** right channel when stereo */
  right?: Float32Array;
  sr: number;
  /** sustain loop region in seconds (buffer time) */
  loop?: [number, number];
}

// ───────────────────────────── oscillators ─────────────────────────────

const TBL = 4096;
const SIN = (() => {
  const t = new Float32Array(TBL + 1);
  for (let i = 0; i <= TBL; i++) t[i] = Math.sin((2 * Math.PI * i) / TBL);
  return t;
})();

/** sin(2π·ph) for a phase in cycles (table lookup with interpolation). */
export function sn(ph: number): number {
  const x = (ph - Math.floor(ph)) * TBL;
  const i = x | 0;
  return SIN[i] + (SIN[i + 1] - SIN[i]) * (x - i);
}

export const white = (): number => Math.random() * 2 - 1;

/** PolyBLEP correction for band-limited saw/square. */
function blep(t: number, dt: number): number {
  if (t < dt) {
    const x = t / dt;
    return x + x - x * x - 1;
  }
  if (t > 1 - dt) {
    const x = (t - 1) / dt;
    return x * x + x + x + 1;
  }
  return 0;
}

/** Band-limited sawtooth oscillator (polyBLEP). */
export class Saw {
  ph: number;
  constructor(ph = Math.random()) {
    this.ph = ph;
  }
  next(dt: number): number {
    this.ph += dt;
    if (this.ph >= 1) this.ph -= 1;
    return 2 * this.ph - 1 - blep(this.ph, dt);
  }
}

/** Band-limited pulse oscillator (polyBLEP), width w. */
export class Pulse {
  ph: number;
  constructor(ph = Math.random()) {
    this.ph = ph;
  }
  next(dt: number, w = 0.5): number {
    this.ph += dt;
    if (this.ph >= 1) this.ph -= 1;
    let v = this.ph < w ? 1 : -1;
    v += blep(this.ph, dt);
    let t2 = this.ph - w;
    if (t2 < 0) t2 += 1;
    v -= blep(t2, dt);
    return v;
  }
}

// ───────────────────────────── filters ─────────────────────────────

export type BqType = 'lp' | 'hp' | 'bp' | 'peak' | 'notch' | 'lshelf' | 'hshelf';

/** RBJ biquad. `set` may be called while running (for sweeps; call every few samples). */
export class Bq {
  private b0 = 1;
  private b1 = 0;
  private b2 = 0;
  private a1 = 0;
  private a2 = 0;
  private x1 = 0;
  private x2 = 0;
  private y1 = 0;
  private y2 = 0;
  constructor(
    private type: BqType,
    f: number,
    q: number,
    private sr: number,
    gainDb = 0,
  ) {
    this.set(f, q, gainDb);
  }
  set(f: number, q: number, gainDb = 0): void {
    const w0 = (2 * Math.PI * clamp(f, 10, this.sr * 0.45)) / this.sr;
    const c = Math.cos(w0);
    const s = Math.sin(w0);
    const al = s / (2 * Math.max(0.05, q));
    const A = Math.pow(10, gainDb / 40);
    let b0: number, b1: number, b2: number, a0: number, a1: number, a2: number;
    switch (this.type) {
      case 'lp':
        b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al;
        break;
      case 'hp':
        b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al;
        break;
      case 'bp':
        b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al;
        break;
      case 'notch':
        b0 = 1; b1 = -2 * c; b2 = 1; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al;
        break;
      case 'peak':
        b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A;
        break;
      case 'lshelf': {
        const sq = 2 * Math.sqrt(A) * al;
        b0 = A * (A + 1 - (A - 1) * c + sq); b1 = 2 * A * (A - 1 - (A + 1) * c); b2 = A * (A + 1 - (A - 1) * c - sq);
        a0 = A + 1 + (A - 1) * c + sq; a1 = -2 * (A - 1 + (A + 1) * c); a2 = A + 1 + (A - 1) * c - sq;
        break;
      }
      default: {
        const sq = 2 * Math.sqrt(A) * al;
        b0 = A * (A + 1 + (A - 1) * c + sq); b1 = -2 * A * (A - 1 + (A + 1) * c); b2 = A * (A + 1 + (A - 1) * c - sq);
        a0 = A + 1 - (A - 1) * c + sq; a1 = 2 * (A - 1 - (A + 1) * c); a2 = A + 1 - (A - 1) * c - sq;
      }
    }
    this.b0 = b0 / a0;
    this.b1 = b1 / a0;
    this.b2 = b2 / a0;
    this.a1 = a1 / a0;
    this.a2 = a2 / a0;
  }
  run(x: number): number {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1;
    this.x1 = x;
    this.y2 = this.y1;
    this.y1 = y < 1e-25 && y > -1e-25 ? 0 : y;
    return y;
  }
}

/** One-pole lowpass. */
export class LP1 {
  z = 0;
  k: number;
  constructor(f: number, sr: number) {
    this.k = 1 - Math.exp((-2 * Math.PI * f) / sr);
  }
  set(f: number, sr: number): void {
    this.k = 1 - Math.exp((-2 * Math.PI * Math.min(f, sr * 0.45)) / sr);
  }
  run(x: number): number {
    this.z += this.k * (x - this.z);
    return this.z;
  }
}

/** Apply a filter chain over a buffer in place. */
export function filterBuf(d: Float32Array, ...fs: Bq[]): void {
  for (let i = 0; i < d.length; i++) {
    let x = d[i];
    for (const f of fs) x = f.run(x);
    d[i] = x;
  }
}

// ───────────────────────────── building blocks ─────────────────────────────

/** Partial: [ratio, amp, tau (s), cents?, attack (s)?] */
export type Partial = [number, number, number, number?, number?];

/**
 * Additive synthesis with phasor recurrences (fast, exact). Each partial decays exponentially
 * with its own tau; optional per-partial attack ramp.
 */
export function additive(
  sr: number,
  dur: number,
  f0: number,
  partials: Partial[],
  opt: { attack?: number; noise?: number; noiseTau?: number; noiseLp?: number; finish?: boolean } = {},
): Float32Array {
  const n = Math.max(16, Math.floor(sr * dur));
  const out = new Float32Array(n);
  addPartials(out, sr, f0, partials, 0);
  if (opt.noise) {
    const k = Math.exp(-1 / ((opt.noiseTau ?? 0.004) * sr));
    const lp = new LP1(opt.noiseLp ?? 3000, sr);
    const lp2 = new LP1(opt.noiseLp ?? 3000, sr);
    let env = opt.noise;
    for (let i = 0; i < n && env > 1e-5; i++) {
      out[i] += lp2.run(lp.run(white())) * env * 2;
      env *= k;
    }
  }
  if (opt.finish !== false) finish(out, sr, opt.attack ?? 0.002);
  return out;
}

/** Adds decaying partials into out starting at time `from` (s). */
export function addPartials(out: Float32Array, sr: number, f0: number, partials: Partial[], from = 0, gain = 1): void {
  const n = out.length;
  const i0 = Math.floor(from * sr);
  for (const [ratio, amp, tau, cents = 0, att = 0] of partials) {
    const f = f0 * ratio * Math.pow(2, cents / 1200);
    if (f >= sr * 0.46 || amp <= 0) continue;
    const w = (2 * Math.PI * f) / sr;
    const c = Math.cos(w);
    const s = Math.sin(w);
    const ph = Math.random() * Math.PI * 2;
    let x = Math.cos(ph);
    let y = Math.sin(ph);
    let env = amp * gain;
    const k = Math.exp(-1 / (Math.max(0.002, tau) * sr));
    const na = att > 0 ? Math.floor(att * sr) : 0;
    for (let i = i0, j = 0; i < n; i++, j++) {
      out[i] += (na && j < na ? (j / na) * (j / na) : 1) * env * y;
      const nx = x * c - y * s;
      y = x * s + y * c;
      x = nx;
      env *= k;
      if (env < 1e-5) break;
    }
  }
}

/** Attack ramp, peak normalisation and an end fade. */
export function finish(out: Float32Array, sr: number, attack: number, peakTo = 0.9, endFade = 0.03): void {
  const na = Math.max(1, Math.floor(attack * sr));
  for (let i = 0; i < na && i < out.length; i++) out[i] *= i / na;
  normalize(out, peakTo);
  const nf = Math.min(out.length, Math.floor(endFade * sr));
  for (let i = 0; i < nf; i++) out[out.length - 1 - i] *= i / nf;
}

export function peakOf(d: Float32Array): number {
  let p = 0;
  for (let i = 0; i < d.length; i++) {
    const v = d[i] < 0 ? -d[i] : d[i];
    if (v > p) p = v;
  }
  return p;
}

export function normalize(d: Float32Array, to: number, d2?: Float32Array): void {
  const p = Math.max(peakOf(d), d2 ? peakOf(d2) : 0);
  if (p > 0) {
    const g = to / p;
    for (let i = 0; i < d.length; i++) d[i] *= g;
    if (d2) for (let i = 0; i < d2.length; i++) d2[i] *= g;
  }
}

/** Karplus-Strong pluck tuned exactly by choosing the buffer's sample rate. */
export function ks(
  f0: number,
  o: { dur: number; t60: number; bright: number; pick: number; srTarget?: number; nasal?: number; nasalDb?: number; soft?: number; body?: [number, number, number][]; stretch?: number },
): Rendered {
  const target = o.srTarget ?? 32000;
  const N = Math.max(4, Math.round(target / f0 - 0.5));
  const sr = clamp((N + 0.5) * f0, 22050, 96000);
  const len = Math.floor(sr * o.dur);
  const y = new Float32Array(len);
  const exc = new Float32Array(N);
  const lp = new LP1(400 + 14000 * o.bright * o.bright, sr);
  let mean = 0;
  for (let i = 0; i < N; i++) {
    exc[i] = lp.run(white());
    mean += exc[i];
  }
  mean /= N;
  for (let i = 0; i < N; i++) exc[i] -= mean;
  const p = Math.max(1, Math.round(o.pick * N));
  const orig = exc.slice();
  for (let i = p; i < N; i++) exc[i] = orig[i] - orig[i - p];
  for (let i = 0; i < N && i < len; i++) y[i] = exc[i];
  const g = Math.pow(0.001, 1 / (f0 * o.t60));
  const S = o.stretch ?? 0.5;
  for (let i = N; i < len; i++) {
    const a1 = y[i - N];
    const a2 = i - N - 1 >= 0 ? y[i - N - 1] : 0;
    y[i] = g * (S * a1 + (1 - S) * a2);
  }
  if (o.soft) {
    const f1 = new LP1(o.soft, sr);
    for (let i = 0; i < len; i++) y[i] = f1.run(y[i]);
  }
  if (o.nasal) filterBuf(y, new Bq('peak', o.nasal, 1.3, sr, o.nasalDb ?? 7));
  if (o.body) for (const [f, q, db] of o.body) filterBuf(y, new Bq('peak', f, q, sr, db));
  finish(y, sr, 0.0008);
  return { data: y, sr };
}

/** Decaying filtered noise into `out`. */
export function noiseInto(out: Float32Array, sr: number, filters: Bq[], gain: number, tau: number, attack = 0.0005, from = 0): void {
  const n = out.length;
  for (let i = Math.floor(from * sr); i < n; i++) {
    const t = i / sr - from;
    const env = gain * (1 - Math.exp(-t / attack)) * Math.exp(-t / tau);
    if (t > 0.05 && env < 1e-5) break;
    let x = white();
    for (const f of filters) x = f.run(x);
    out[i] += x * env;
  }
}

/** Sum of decaying sine pings [Hz, amp, tau] into `out`. */
export function pingsInto(out: Float32Array, sr: number, parts: [number, number, number][], from = 0): void {
  for (const [f, a, tau] of parts) addPartials(out, sr, f, [[1, a, tau]], from);
}

/** Struck membrane: gliding modes + low thump + stick noise. */
export function membrane(
  f0: number,
  o: { sr?: number; dur: number; modes: [number, number, number][]; glide: number; glideTau: number; thump: number; thumpTau: number; stick: number; stickLp: number; drive?: number },
): Rendered {
  const sr = o.sr ?? 24000;
  const n = Math.floor(sr * o.dur);
  const out = new Float32Array(n);
  for (const [r, a, tau] of o.modes) {
    let ph = Math.random();
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const env = a * Math.exp(-t / tau);
      if (env < 1e-5) break;
      ph += (f0 * r * (1 + o.glide * Math.exp(-t / o.glideTau))) / sr;
      out[i] += env * sn(ph);
    }
  }
  if (o.thump > 0) {
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const env = o.thump * Math.exp(-t / o.thumpTau);
      if (env < 1e-5) break;
      ph += (f0 * 0.92 * (1 + 0.6 * Math.exp(-t / 0.02))) / sr;
      out[i] += env * sn(ph);
    }
  }
  if (o.stick > 0) {
    const lp = new Bq('lp', o.stickLp, 0.7, sr);
    const ns = Math.min(n, Math.floor(sr * 0.08));
    for (let i = 0; i < ns; i++) out[i] += lp.run(white()) * o.stick * Math.exp(-i / sr / 0.007);
  }
  if (o.drive) {
    const d = o.drive;
    const k = 1 / Math.tanh(d);
    const g = 1 / (peakOf(out) || 1);
    for (let i = 0; i < n; i++) out[i] = Math.tanh(d * out[i] * g) * k;
  }
  finish(out, sr, 0.0008);
  return { data: out, sr };
}

/**
 * Makes [ls, le] (seconds) a seamless sustain loop: the audio just before le is crossfaded
 * (equal power) into the audio just before ls, so jumping from le back to ls is continuous.
 */
export function makeLoop(d: Float32Array, sr: number, ls: number, le: number, xf: number): void {
  const s = Math.floor(ls * sr);
  const e = Math.min(d.length, Math.floor(le * sr));
  const x = Math.min(Math.floor(xf * sr), s, e - s - 1);
  if (x <= 4) return;
  for (let i = 0; i < x; i++) {
    const w = i / x;
    const a = Math.cos(w * Math.PI * 0.5);
    const b = Math.sin(w * Math.PI * 0.5);
    d[e - x + i] = d[e - x + i] * a + d[s - x + i] * b;
  }
}

/** Mixes src (at srcSr) into out (at outSr) starting at `at` seconds, with gain and pitch rate. */
export function mixInto(out: Float32Array, outSr: number, src: Float32Array, srcSr: number, at: number, gain: number, rate = 1, maxDur = Infinity): void {
  const step = (srcSr / outSr) * rate;
  const i0 = Math.max(0, Math.floor(at * outSr));
  const iMax = Math.min(out.length, i0 + Math.floor(maxDur * outSr));
  let p = 0;
  for (let i = i0; i < iMax; i++, p += step) {
    const j = p | 0;
    if (j + 1 >= src.length) break;
    out[i] += gain * (src[j] + (src[j + 1] - src[j]) * (p - j));
  }
}

/** Gentle saturation in place. */
export function saturate(d: Float32Array, drive: number): void {
  const k = 1 / Math.tanh(drive);
  for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * drive) * k;
}

// ───────────────────────────── reverb ─────────────────────────────

/**
 * Procedural stereo impulse response: a warm wooden room (the bakery at night) with early
 * reflections and a diffuse tail that darkens as it decays.
 */
export function makeImpulse(sr: number, len = 2.3, decay = 1.9, seed = 1): [Float32Array, Float32Array] {
  const n = Math.floor(sr * len);
  const pre = Math.floor(0.012 * sr);
  const out: [Float32Array, Float32Array] = [new Float32Array(n), new Float32Array(n)];
  let s = seed * 2654435761 >>> 0 || 1;
  const rnd = (): number => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) / 4294967296) * 2 - 1;
  };
  for (let ch = 0; ch < 2; ch++) {
    const d = out[ch];
    let lp = 0;
    let lp2 = 0;
    let hp = 0;
    for (let i = pre; i < n; i++) {
      const t = (i - pre) / sr;
      const env = Math.exp((-6.9 * t) / decay);
      const k = 0.1 + 0.5 * Math.exp(-t / (decay * 0.3));
      const x = rnd();
      lp += k * (x - lp);
      lp2 += 0.6 * (lp - lp2);
      const y = lp2 * 0.8 + lp * 0.2;
      hp += 0.004 * (y - hp);
      const fadeIn = Math.min(1, t / 0.025);
      d[i] = (y - hp) * env * fadeIn;
    }
    // early reflections (wooden shelves, tiles, glass jars)
    for (let e = 0; e < 9; e++) {
      const idx = pre + Math.floor((0.003 + rnd() * 0.5 * 0.09 + 0.045) * sr * (0.5 + e * 0.12));
      if (idx < n) d[idx] += (rnd() < 0 ? -1 : 1) * (0.55 - e * 0.045) * 0.7;
    }
    const fade = Math.floor(0.1 * sr);
    for (let i = 0; i < fade; i++) d[n - 1 - i] *= i / fade;
  }
  const p = Math.max(peakOf(out[0]), peakOf(out[1]));
  // normalise energy, not peak: keeps the wet level predictable
  let e = 0;
  for (let i = 0; i < n; i++) e += out[0][i] * out[0][i] + out[1][i] * out[1][i];
  const g = p > 0 ? 1 / Math.sqrt(e / 2) : 1;
  for (let i = 0; i < n; i++) {
    out[0][i] *= g;
    out[1][i] *= g;
  }
  return out;
}

// ───────────────────────────── wavetables ─────────────────────────────

const WT = 2048;

/** One cycle of a harmonic spectrum (amps[k] = amplitude of harmonic k+1). */
export function harmTable(amps: number[]): Float32Array {
  const t = new Float32Array(WT + 1);
  for (let k = 0; k < amps.length; k++) {
    const a = amps[k];
    if (!a) continue;
    for (let j = 0; j <= WT; j++) t[j] += a * Math.sin((2 * Math.PI * (k + 1) * j) / WT);
  }
  return t;
}

/** Interpolated wavetable read at a phase in cycles. */
export function tl(tab: Float32Array, ph: number): number {
  const x = (ph - Math.floor(ph)) * WT;
  const i = x | 0;
  return tab[i] + (tab[i + 1] - tab[i]) * (x - i);
}
