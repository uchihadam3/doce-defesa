/**
 * Sound effects of Doce Defesa: pure-DSP recipes rendered once (per variant) into buffers.
 * Cute, sugary and tactile — glass chimes, soft "pff"s, tiny squeaks, chocolate booms.
 */
import { addPartials, Bq, type BqType, LP1, normalize, peakOf, Pulse, Saw, sn, white } from './dsp';
import { noteInto } from './instruments';
import type { SfxId } from './types';
import { clamp, mtof } from './util';

export const SFX_SR = 32000;
const SR = SFX_SR;

export interface SfxDef {
  /** renders one variant: mono, or [L, R] */
  render: () => Float32Array | [Float32Array, Float32Array];
  /** playback gain (rendered sounds are peak-normalised) */
  gain: number;
  /** reverb send */
  rev?: number;
  /** random pitch spread (± fraction) per play */
  vary?: number;
  /** number of distinct renders to rotate */
  variants?: number;
  /** max simultaneous voices of this sound */
  limit?: number;
  /** render early (UI and intro sounds) */
  early?: boolean;
  /** expensive to render: if not ready yet, wait for the background render instead of blocking */
  heavy?: boolean;
}

// ───────────────────────────── toolkit ─────────────────────────────

type Env = (t: number) => number;
type Fn = (t: number) => number;

const buf = (dur: number): Float32Array => new Float32Array(Math.ceil(dur * SR));

const E = {
  /** linear attack then exponential decay */
  perc: (a: number, tau: number): Env => (t) => (t < a ? t / a : Math.exp(-(t - a) / tau)),
  /** attack, hold, linear release ending at d */
  ar: (a: number, r: number, d: number): Env => (t) => (t < a ? t / a : t > d - r ? Math.max(0, (d - t) / r) : 1),
  /** smooth hump over d seconds (peak at p·d) */
  hump: (d: number, p = 0.5, pow = 1.5): Env => (t) => {
    if (t <= 0 || t >= d) return 0;
    const x = t < p * d ? t / (p * d) : (d - t) / ((1 - p) * d);
    return Math.pow(Math.sin((x * Math.PI) / 2), pow);
  },
};

/** exponential glide from a to b over d seconds (then holds b) */
const glide = (a: number, b: number, d: number): Fn => (t) => a * Math.pow(b / a, clamp(t / d, 0, 1));
/** exponential approach from a toward b with time constant tau */
const settle = (a: number, b: number, tau: number): Fn => (t) => b + (a - b) * Math.exp(-t / tau);

type Wave = 'sine' | 'tri' | 'saw' | 'sq';

/** A tone with pitch function, envelope, optional harmonics and vibrato. */
function tone(o: Float32Array, at: number, dur: number, f: Fn, env: Env, opt: { wave?: Wave; gain?: number; h?: number[]; vib?: [number, number]; lp?: number } = {}): void {
  const i0 = Math.floor(at * SR);
  const n = Math.min(o.length - i0, Math.floor(dur * SR));
  const g = opt.gain ?? 1;
  const wave = opt.wave ?? 'sine';
  const saw = new Saw(0);
  const pu = new Pulse(0);
  const lp = opt.lp ? new LP1(opt.lp, SR) : null;
  let ph = 0;
  for (let j = 0; j < n; j++) {
    const t = j / SR;
    let fr = f(t);
    if (opt.vib) fr *= Math.pow(2, (opt.vib[1] * Math.sin(2 * Math.PI * opt.vib[0] * t)) / 1200);
    const dt = fr / SR;
    let s: number;
    if (wave === 'saw') s = saw.next(dt);
    else if (wave === 'sq') s = pu.next(dt, 0.5);
    else {
      ph += dt;
      if (wave === 'tri') {
        s = sn(ph) - sn(3 * ph) / 9 + (fr * 5 < SR * 0.45 ? sn(5 * ph) / 25 : 0);
      } else if (opt.h) {
        s = 0;
        for (let k = 0; k < opt.h.length; k++) if ((k + 1) * fr < SR * 0.45) s += opt.h[k] * sn((k + 1) * ph);
      } else s = sn(ph);
    }
    if (lp) s = lp.run(s);
    o[i0 + j] += s * env(t) * g;
  }
}

type Color = 'white' | 'pink' | 'brown';

/** Filtered noise with an envelope; the filter frequency may move over time. */
function noise(o: Float32Array, at: number, dur: number, env: Env, opt: { type?: BqType; f?: number | Fn; q?: number; gain?: number; color?: Color; type2?: BqType; f2?: number } = {}): void {
  const i0 = Math.floor(at * SR);
  const n = Math.min(o.length - i0, Math.floor(dur * SR));
  const g = opt.gain ?? 1;
  const fF: Fn = typeof opt.f === 'function' ? opt.f : (() => (opt.f as number | undefined) ?? 2000);
  const q = opt.q ?? 0.8;
  const filt = opt.type ? new Bq(opt.type, fF(0), q, SR) : null;
  const filt2 = opt.type2 ? new Bq(opt.type2, opt.f2 ?? 1000, 0.7, SR) : null;
  let b0 = 0, b1 = 0, b2 = 0, br = 0;
  for (let j = 0; j < n; j++) {
    const t = j / SR;
    let x = white();
    if (opt.color === 'pink') {
      b0 = 0.99765 * b0 + x * 0.099046;
      b1 = 0.963 * b1 + x * 0.2965164;
      b2 = 0.57 * b2 + x * 1.0526913;
      x = (b0 + b1 + b2 + x * 0.1848) * 0.25;
    } else if (opt.color === 'brown') {
      br = (br + 0.02 * x) / 1.02;
      x = br * 3.5;
    }
    if (filt) {
      if (typeof opt.f === 'function' && (j & 15) === 0) filt.set(fF(t), q);
      x = filt.run(x);
    }
    if (filt2) x = filt2.run(x);
    o[i0 + j] += x * env(t) * g;
  }
}

/** Decaying partial bank (bells, chimes, metal) at `at`. parts: [ratio, amp, tau] */
function partials(o: Float32Array, at: number, f0: number, parts: [number, number, number][], gain = 1): void {
  addPartials(o, SR, f0, parts.map(([r, a, tau]) => [r, a, tau] as [number, number, number]), at, gain);
}

const GLASS: [number, number, number][] = [[1, 1, 0.5], [2.756, 0.35, 0.22], [5.404, 0.15, 0.1], [8.933, 0.06, 0.05]];
const BELL: [number, number, number][] = [[0.5, 0.25, 1.6], [1, 0.6, 1.2], [1.183, 0.42, 0.8], [1.506, 0.28, 0.7], [2, 0.5, 0.55], [2.514, 0.2, 0.35], [2.662, 0.16, 0.3], [3.011, 0.13, 0.22], [4.166, 0.1, 0.15]];
const METAL: [number, number, number][] = [[1, 1, 0.5], [2.41, 0.6, 0.35], [3.93, 0.45, 0.25], [5.33, 0.3, 0.18], [6.9, 0.2, 0.12], [8.6, 0.12, 0.08]];

/** A glassy ping (glockenspiel-like) at MIDI note m. */
function ping(o: Float32Array, at: number, m: number, gain = 1, tau = 0.5): void {
  partials(o, at, mtof(m), GLASS.map(([r, a, t]) => [r, a, (t * tau) / 0.5] as [number, number, number]), gain);
  noise(o, at, 0.004, E.perc(0.0002, 0.001), { type: 'hp', f: 6000, gain: 0.15 * gain });
}

/** Short impulsive click (a tick, a grain of sugar). */
function click(o: Float32Array, at: number, f: number, gain = 1, tau = 0.002): void {
  noise(o, at, tau * 8, E.perc(0.0002, tau), { type: 'bp', f, q: 1.5, gain });
}

/** Formant "voice" (cute grunts, roars): a saw through vowel resonances. */
function voice(o: Float32Array, at: number, dur: number, f0: Fn, env: Env, formants: [number, number, number][] | ((t: number) => [number, number, number][]), opt: { gain?: number; growl?: number; breath?: number } = {}): void {
  const i0 = Math.floor(at * SR);
  const n = Math.min(o.length - i0, Math.floor(dur * SR));
  const fs = typeof formants === 'function' ? formants : () => formants;
  const init = fs(0);
  const bank = init.map(([f, q]) => new Bq('bp', f, q, SR));
  const saw = new Saw(0);
  let cur = init;
  for (let j = 0; j < n; j++) {
    const t = j / SR;
    if (typeof formants === 'function' && (j & 31) === 0) {
      cur = fs(t);
      cur.forEach(([f, q], k) => bank[k].set(f, q));
    }
    const gr = opt.growl ? 1 + opt.growl * Math.sin(2 * Math.PI * 31 * t) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 7 * t)) : 1;
    let x = saw.next(f0(t) / SR) * gr + (opt.breath ? white() * opt.breath : 0);
    let y = 0;
    for (let k = 0; k < bank.length; k++) y += bank[k].run(x) * cur[k][2];
    o[i0 + j] += y * env(t) * (opt.gain ?? 1);
  }
}

const VOW: Record<string, [number, number, number][]> = {
  a: [[800, 6, 1], [1200, 7, 0.6], [2600, 8, 0.25]],
  o: [[480, 6, 1], [850, 7, 0.5], [2400, 8, 0.15]],
  u: [[330, 6, 1], [800, 7, 0.3], [2300, 8, 0.08]],
  e: [[500, 6, 1], [1800, 8, 0.5], [2600, 9, 0.3]],
  i: [[300, 6, 1], [2300, 9, 0.5], [3000, 9, 0.3]],
};
const lerpV = (a: [number, number, number][], b: [number, number, number][], x: number): [number, number, number][] =>
  a.map((p, k) => [p[0] + (b[k][0] - p[0]) * x, p[1], p[2] + (b[k][2] - p[2]) * x] as [number, number, number]);

/** Sugar-crystal shimmer: a burst of tiny random high pings. */
function shimmer(o: Float32Array, at: number, dur: number, count: number, gain = 1, lo = 84, hi = 108): void {
  for (let k = 0; k < count; k++) {
    const t = at + Math.random() * dur;
    ping(o, t, lo + Math.random() * (hi - lo), gain * (0.4 + Math.random() * 0.6), 0.15 + Math.random() * 0.2);
  }
}

/** Gentle soft-clip + peak normalisation. */
function done(o: Float32Array, drive = 0): Float32Array {
  if (drive > 0) {
    const g = 1 / (peakOf(o) || 1);
    const k = 1 / Math.tanh(drive);
    for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * g * drive) * k;
  }
  // DC / rumble guard
  let hp = 0;
  for (let i = 0; i < o.length; i++) {
    hp += 0.0006 * (o[i] - hp);
    o[i] -= hp;
  }
  normalize(o, 0.9);
  const nf = Math.min(o.length, Math.floor(0.008 * SR));
  for (let i = 0; i < nf; i++) o[o.length - 1 - i] *= i / nf;
  return o;
}

function stereo(make: () => Float32Array): [Float32Array, Float32Array] {
  const L = make();
  const R = make();
  const p = Math.max(peakOf(L), peakOf(R));
  if (p > 0) for (const d of [L, R]) for (let i = 0; i < d.length; i++) d[i] *= 0.9 / p;
  return [L, R];
}

/** Stereo from a shared (tonal) layer plus decorrelated per-channel layers (noise, shimmer). */
function stereoMix(shared: Float32Array, per: (o: Float32Array) => void): [Float32Array, Float32Array] {
  const L = shared.slice();
  const R = shared.slice();
  per(L);
  per(R);
  const p = Math.max(peakOf(L), peakOf(R));
  if (p > 0) for (const d of [L, R]) for (let i = 0; i < d.length; i++) d[i] *= 0.9 / p;
  const nf = Math.min(L.length, Math.floor(0.01 * SR));
  for (const d of [L, R]) for (let i = 0; i < nf; i++) d[d.length - 1 - i] *= i / nf;
  return [L, R];
}

const note = (o: Float32Array, at: number, inst: Parameters<typeof noteInto>[2], m: number, g: number, maxDur = Infinity): void => noteInto(o, SR, inst, m, at, g, maxDur);

// ───────────────────────────── recipes ─────────────────────────────

export const SFX: Record<SfxId, SfxDef> = {
  // ── UI ──
  ui_hover: {
    gain: 0.16, vary: 0.04, variants: 2, early: true,
    render: () => {
      const o = buf(0.08);
      tone(o, 0, 0.08, settle(2600, 2350, 0.02), E.perc(0.001, 0.014), { h: [1, 0, 0.15] });
      return done(o);
    },
  },
  ui_click: {
    gain: 0.42, vary: 0.04, variants: 2, early: true,
    render: () => {
      const o = buf(0.12);
      tone(o, 0, 0.1, settle(1250, 620, 0.012), E.perc(0.0008, 0.025), { h: [1, 0.2] });
      click(o, 0, 3500, 0.35);
      return done(o);
    },
  },
  ui_back: {
    gain: 0.36, vary: 0.02, early: true,
    render: () => {
      const o = buf(0.25);
      tone(o, 0, 0.1, settle(820, 740, 0.01), E.perc(0.002, 0.03), { h: [1, 0.25] });
      tone(o, 0.07, 0.15, settle(600, 555, 0.01), E.perc(0.002, 0.045), { h: [1, 0.25] });
      return done(o);
    },
  },
  ui_open: {
    gain: 0.42, early: true,
    render: () => {
      const o = buf(0.6);
      noise(o, 0, 0.25, E.hump(0.25, 0.7), { type: 'bp', f: glide(700, 3500, 0.25), q: 1.2, gain: 0.25 });
      note(o, 0.12, 'marimba', 84, 0.6);
      note(o, 0.19, 'marimba', 91, 0.7);
      ping(o, 0.19, 103, 0.15, 0.3);
      return done(o);
    },
  },
  ui_close: {
    gain: 0.38, early: true,
    render: () => {
      const o = buf(0.5);
      noise(o, 0, 0.22, E.hump(0.22, 0.3), { type: 'bp', f: glide(3000, 700, 0.22), q: 1.2, gain: 0.22 });
      note(o, 0.02, 'marimba', 91, 0.6);
      note(o, 0.09, 'marimba', 84, 0.65);
      return done(o);
    },
  },
  ui_buy: {
    gain: 0.55, rev: 0.2, early: true,
    render: () => {
      const o = buf(1.0);
      click(o, 0, 2500, 0.6, 0.004);
      tone(o, 0, 0.06, settle(500, 1100, 0.02), E.perc(0.001, 0.03), { gain: 0.4 });
      [88, 91, 96].forEach((m, i) => note(o, 0.05 + i * 0.06, 'celesta', m, 0.6));
      ping(o, 0.17, 100, 0.5, 0.6);
      shimmer(o, 0.15, 0.25, 6, 0.25);
      return done(o);
    },
  },
  ui_deny: {
    gain: 0.4, vary: 0.02, early: true,
    render: () => {
      const o = buf(0.35);
      tone(o, 0, 0.12, settle(360, 330, 0.02), E.perc(0.004, 0.05), { wave: 'tri', gain: 0.8, lp: 1500 });
      tone(o, 0.13, 0.2, settle(280, 248, 0.03), E.perc(0.004, 0.07), { wave: 'tri', gain: 0.8, lp: 1200 });
      return done(o);
    },
  },
  ui_tab: {
    gain: 0.35, vary: 0.03, variants: 2, early: true,
    render: () => {
      const o = buf(0.3);
      note(o, 0, 'marimba', 86, 0.8, 0.3);
      click(o, 0, 3000, 0.2);
      return done(o);
    },
  },
  ui_toggle: {
    gain: 0.38, early: true,
    render: () => {
      const o = buf(0.2);
      click(o, 0, 2200, 0.8, 0.003);
      click(o, 0.05, 3200, 0.6, 0.002);
      tone(o, 0.05, 0.08, glide(900, 1500, 0.05), E.perc(0.002, 0.025), { gain: 0.5 });
      return done(o);
    },
  },
  coin: {
    gain: 0.45, vary: 0.02, variants: 2, rev: 0.15, early: true,
    render: () => {
      const o = buf(0.7);
      ping(o, 0, 95, 0.7, 0.25);
      ping(o, 0.07, 100, 1, 0.6);
      noise(o, 0, 0.05, E.perc(0.001, 0.01), { type: 'hp', f: 7000, gain: 0.2 });
      return done(o);
    },
  },
  coins: {
    gain: 0.5, rev: 0.15, early: true,
    render: () => {
      const o = buf(1.0);
      const ms = [95, 100, 98, 103, 96, 101, 104];
      ms.forEach((m, i) => ping(o, i * 0.055 + Math.random() * 0.02, m, 0.6 + Math.random() * 0.3, 0.3));
      noise(o, 0, 0.45, E.hump(0.45, 0.2), { type: 'hp', f: 6500, gain: 0.12 });
      return done(o);
    },
  },
  star: {
    gain: 0.5, rev: 0.3, vary: 0.01, early: true,
    render: () => {
      const o = buf(1.3);
      [96, 100, 103, 108].forEach((m, i) => ping(o, i * 0.045, m, 0.8, 0.6));
      note(o, 0, 'celesta', 84, 0.5);
      shimmer(o, 0.08, 0.4, 10, 0.3, 96, 112);
      return done(o);
    },
  },
  unlock: {
    heavy: true, gain: 0.55, rev: 0.35, early: true,
    render: () => {
      const o = buf(1.8);
      [72, 76, 79, 83, 86, 88, 91, 95].forEach((m, i) => note(o, i * 0.035, 'harp', m, 0.45));
      note(o, 0.3, 'celesta', 91, 0.7);
      note(o, 0.3, 'celesta', 95, 0.5);
      ping(o, 0.3, 103, 0.6, 0.9);
      shimmer(o, 0.3, 0.6, 10, 0.3);
      tone(o, 0.28, 0.08, settle(400, 900, 0.03), E.perc(0.001, 0.03), { gain: 0.4 });
      return done(o);
    },
  },
  page: {
    gain: 0.35, vary: 0.05, variants: 2, early: true,
    render: () => {
      const o = buf(0.3);
      const fl: Env = (t) => E.hump(0.26, 0.35)(t) * (0.6 + 0.4 * Math.sin(2 * Math.PI * (40 + 60 * t) * t));
      noise(o, 0, 0.26, fl, { type: 'bp', f: glide(1500, 4500, 0.2), q: 0.7, gain: 0.8 });
      noise(o, 0.2, 0.06, E.perc(0.001, 0.012), { type: 'bp', f: 2500, q: 1, gain: 0.4 });
      return done(o);
    },
  },

  // ── economy / placement ──
  sugar_spawn: {
    gain: 0.3, vary: 0.04, variants: 2, rev: 0.2,
    render: () => {
      const o = buf(0.45);
      tone(o, 0, 0.06, settle(500, 900, 0.02), E.perc(0.001, 0.02), { gain: 0.4 });
      ping(o, 0.01, 98 + Math.floor(Math.random() * 3) * 2, 0.6, 0.3);
      shimmer(o, 0.02, 0.15, 3, 0.25, 100, 110);
      return done(o);
    },
  },
  sugar_collect: {
    gain: 0.5, vary: 0.012, variants: 3, rev: 0.25, limit: 4,
    render: () => {
      const o = buf(0.9);
      // rising glass chime in G pentatonic (sits in the battle key)
      const runs = [[86, 91, 95, 98], [83, 86, 91, 95], [88, 91, 93, 98]];
      const r = runs[Math.floor(Math.random() * runs.length)];
      r.forEach((m, i) => ping(o, i * 0.042, m, 0.55 + i * 0.12, 0.35 + i * 0.08));
      note(o, 0.126, 'celesta', r[3] - 12, 0.35);
      shimmer(o, 0.1, 0.25, 6, 0.25, 98, 112);
      return done(o);
    },
  },
  place: {
    gain: 0.6, vary: 0.05, variants: 3,
    render: () => {
      const o = buf(0.45);
      tone(o, 0, 0.2, settle(240, 95, 0.04), E.perc(0.002, 0.06), { gain: 0.9 });
      noise(o, 0, 0.12, E.perc(0.002, 0.03), { type: 'lp', f: 1400, gain: 0.5, color: 'pink' });
      // a little bounce (squishy sweet settling)
      tone(o, 0.09, 0.12, settle(300, 180, 0.03), E.perc(0.002, 0.03), { gain: 0.35 });
      ping(o, 0.05, 96, 0.12, 0.25);
      return done(o);
    },
  },
  bake_ready: {
    gain: 0.4, rev: 0.25,
    render: () => {
      const o = buf(1.4);
      // the oven timer's little bell: "ding!"
      partials(o, 0, 1760, BELL.map(([r, a, t]) => [r, a, t * 0.7] as [number, number, number]), 0.8);
      partials(o, 0.003, 2637, [[1, 0.3, 0.4], [2.76, 0.1, 0.15]], 0.6);
      click(o, 0, 5000, 0.3);
      return done(o);
    },
  },
  cant: {
    gain: 0.38, vary: 0.02,
    render: () => {
      const o = buf(0.3);
      tone(o, 0, 0.25, glide(320, 210, 0.22), E.perc(0.005, 0.09), { wave: 'tri', gain: 0.9, lp: 1300, vib: [18, 30] });
      return done(o);
    },
  },

  // ── sweets ──
  cupcake_shoot: {
    gain: 0.45, vary: 0.06, variants: 4, limit: 6,
    render: () => {
      const o = buf(0.3);
      // soft "pff"
      noise(o, 0, 0.09, E.perc(0.004, 0.025), { type: 'bp', f: glide(1600, 600, 0.08), q: 0.9, gain: 0.9, color: 'pink' });
      tone(o, 0, 0.05, settle(520, 850, 0.015), E.perc(0.001, 0.015), { gain: 0.35 });
      // tiny rattle of sprinkles
      for (let k = 0; k < 6; k++) click(o, 0.02 + k * 0.012 + Math.random() * 0.008, 4500 + Math.random() * 4000, 0.25 + Math.random() * 0.2, 0.0015);
      return done(o);
    },
  },
  sprinkle_hit: {
    gain: 0.35, vary: 0.08, variants: 4, limit: 6,
    render: () => {
      const o = buf(0.25);
      for (let k = 0; k < 3; k++) ping(o, k * 0.018 + Math.random() * 0.01, 96 + Math.random() * 12, 0.5, 0.08);
      tone(o, 0, 0.04, settle(380, 200, 0.01), E.perc(0.001, 0.012), { gain: 0.5 });
      return done(o);
    },
  },
  algodao_puff: {
    gain: 0.42, vary: 0.05, variants: 3, rev: 0.2,
    render: () => {
      const o = buf(0.55);
      noise(o, 0, 0.45, E.hump(0.45, 0.3, 1.2), { type: 'bp', f: (t) => 500 + 2600 * Math.sin(Math.PI * clamp(t / 0.45, 0, 1)), q: 0.6, gain: 0.9, color: 'pink' });
      tone(o, 0, 0.2, glide(300, 520, 0.15), E.hump(0.2, 0.3), { gain: 0.25 });
      shimmer(o, 0.1, 0.25, 4, 0.18, 96, 108);
      return done(o);
    },
  },
  paodemel_grunt: {
    gain: 0.5, vary: 0.06, variants: 3,
    render: () => {
      const o = buf(0.35);
      voice(o, 0, 0.3, glide(175, 120, 0.25), E.hump(0.3, 0.2, 1), (t) => lerpV(VOW.u, VOW.o, clamp(t / 0.2, 0, 1)), { gain: 1.2, breath: 0.15 });
      return done(o, 1.4);
    },
  },
  brigadeiro_wake: {
    gain: 0.5, rev: 0.15,
    render: () => {
      const o = buf(0.7);
      // a sleepy "mm?" then a bright "bwip!"
      voice(o, 0, 0.22, glide(220, 260, 0.2), E.hump(0.22, 0.5), VOW.u, { gain: 0.6 });
      tone(o, 0.24, 0.18, glide(380, 1100, 0.12), E.perc(0.004, 0.06), { h: [1, 0.3, 0.1], gain: 0.7, vib: [22, 40] });
      ping(o, 0.32, 96, 0.5, 0.4);
      return done(o);
    },
  },
  brigadeiro_roll: {
    heavy: true, gain: 0.55, limit: 3,
    render: () => {
      const o = buf(1.3);
      const d = 1.25;
      const env = E.ar(0.08, 0.35, d);
      let ph = 0;
      const am: Env = (t) => {
        ph += (8 + 7 * (t / d)) / SR;
        return env(t) * (0.55 + 0.45 * Math.abs(Math.sin(Math.PI * ph)));
      };
      noise(o, 0, d, am, { type: 'lp', f: 380, q: 0.9, gain: 1.4, color: 'brown' });
      tone(o, 0, d, (t) => 58 + 8 * Math.sin(2 * Math.PI * 6 * t), env, { gain: 0.5, h: [1, 0.4] });
      // crumbs ticking off the board
      for (let k = 0; k < 14; k++) click(o, Math.random() * d * 0.9, 1500 + Math.random() * 1500, 0.12, 0.003);
      return done(o, 1.2);
    },
  },
  brigadeiro_boom: {
    gain: 0.85, rev: 0.3, limit: 3,
    render: () => {
      const o = buf(1.6);
      tone(o, 0, 1.0, settle(110, 38, 0.12), E.perc(0.002, 0.32), { gain: 1.2, h: [1, 0.3] });
      noise(o, 0, 1.4, E.perc(0.003, 0.3), { type: 'lp', f: settle(4000, 300, 0.15), q: 0.7, gain: 1.0, color: 'pink' });
      // chocolate splat
      noise(o, 0.01, 0.25, E.perc(0.002, 0.06), { type: 'bp', f: 750, q: 1.2, gain: 0.8 });
      // sprinkles crackling after
      for (let k = 0; k < 18; k++) click(o, 0.12 + Math.random() * 0.8, 3000 + Math.random() * 6000, 0.15 + Math.random() * 0.15, 0.002);
      return done(o, 1.6);
    },
  },
  bowling_hit: {
    gain: 0.6, vary: 0.04, variants: 3, limit: 4,
    render: () => {
      const o = buf(0.7);
      tone(o, 0, 0.25, settle(160, 70, 0.04), E.perc(0.001, 0.07), { gain: 0.9 });
      // pins (ants!) clattering
      for (let k = 0; k < 6; k++) {
        const at = k * 0.03 + Math.random() * 0.06;
        const f = 900 + Math.random() * 1400;
        partials(o, at, f, [[1, 1, 0.05], [2.3, 0.5, 0.03], [3.9, 0.25, 0.02]], 0.5 + Math.random() * 0.4);
        click(o, at, 3500, 0.35);
      }
      return done(o, 1.2);
    },
  },
  beijinho_shoot: {
    gain: 0.45, vary: 0.06, variants: 3, limit: 6,
    render: () => {
      const o = buf(0.25);
      // a tiny kiss: "m-chu!"
      tone(o, 0, 0.07, glide(450, 1400, 0.06), E.perc(0.004, 0.025), { h: [1, 0.25], gain: 0.6 });
      noise(o, 0.04, 0.06, E.perc(0.001, 0.012), { type: 'bp', f: 2600, q: 1.4, gain: 0.7 });
      return done(o);
    },
  },
  coconut_hit: {
    gain: 0.4, vary: 0.07, variants: 3, limit: 6,
    render: () => {
      const o = buf(0.25);
      partials(o, 0, 620, [[1, 1, 0.04], [2.45, 0.5, 0.025], [4.1, 0.2, 0.012]], 1);
      for (let k = 0; k < 4; k++) click(o, 0.01 + Math.random() * 0.05, 2500 + Math.random() * 3000, 0.25, 0.002);
      return done(o);
    },
  },
  casadinho_blast: {
    gain: 0.7, rev: 0.3,
    render: () => {
      const o = buf(1.4);
      // pop… POOF! and a sugar sparkle
      tone(o, 0, 0.06, settle(400, 1000, 0.02), E.perc(0.001, 0.02), { gain: 0.5 });
      tone(o, 0.08, 0.6, settle(140, 45, 0.08), E.perc(0.002, 0.2), { gain: 1 });
      noise(o, 0.08, 0.8, E.perc(0.003, 0.18), { type: 'lp', f: settle(5000, 500, 0.12), gain: 0.9, color: 'pink' });
      [84, 88, 91, 96].forEach((m, i) => note(o, 0.15 + i * 0.03, 'celesta', m, 0.35));
      shimmer(o, 0.15, 0.5, 10, 0.25);
      return done(o, 1.3);
    },
  },
  wedding_bells: {
    heavy: true, gain: 0.6, rev: 0.45,
    render: () => {
      const o = buf(2.8);
      // ding-dong-ding of little chapel bells + a sparkling chime
      [[0, 79], [0.28, 76], [0.56, 72], [0.84, 79]].forEach(([t, m], i) => partials(o, t, mtof(m), BELL, i === 3 ? 0.9 : 0.7));
      [91, 95, 98, 103].forEach((m, i) => ping(o, 0.9 + i * 0.05, m, 0.35, 0.8));
      return stereoMix(o, (d) => shimmer(d, 0.9, 0.8, 6, 0.15));
    },
  },
  wedding_kiss: {
    gain: 0.5, rev: 0.25,
    render: () => {
      const o = buf(0.9);
      // "mmm—wah!" and two hearts rising
      voice(o, 0, 0.12, glide(260, 300, 0.1), E.hump(0.12, 0.6), VOW.u, { gain: 0.5 });
      tone(o, 0.1, 0.12, glide(500, 1600, 0.08), E.perc(0.003, 0.04), { h: [1, 0.3], gain: 0.7 });
      noise(o, 0.16, 0.05, E.perc(0.001, 0.01), { type: 'bp', f: 3000, q: 1.5, gain: 0.6 });
      ping(o, 0.25, 91, 0.5, 0.5);
      ping(o, 0.34, 96, 0.6, 0.6);
      return done(o);
    },
  },
  sweet_scared: {
    gain: 0.4, vary: 0.08, variants: 3,
    render: () => {
      const o = buf(0.35);
      tone(o, 0, 0.3, (t) => 1300 + 1100 * Math.min(1, t / 0.06) - 400 * Math.max(0, t - 0.15) / 0.15, E.hump(0.3, 0.2, 1), { h: [1, 0.2], vib: [26, 90], gain: 0.8 });
      return done(o);
    },
  },
  sweet_happy: {
    gain: 0.4, vary: 0.05, variants: 3, rev: 0.15,
    render: () => {
      const o = buf(0.5);
      tone(o, 0, 0.1, glide(880, 1320, 0.07), E.perc(0.004, 0.04), { h: [1, 0.2], gain: 0.7 });
      tone(o, 0.1, 0.16, glide(1320, 1760, 0.06), E.perc(0.004, 0.06), { h: [1, 0.2], gain: 0.8, vib: [14, 25] });
      shimmer(o, 0.12, 0.2, 3, 0.2, 98, 108);
      return done(o);
    },
  },
  sweet_land: {
    gain: 0.45, vary: 0.06, variants: 2,
    render: () => {
      const o = buf(0.3);
      tone(o, 0, 0.18, settle(200, 80, 0.03), E.perc(0.002, 0.05), { gain: 0.9 });
      noise(o, 0, 0.1, E.perc(0.002, 0.025), { type: 'lp', f: 1000, gain: 0.5, color: 'pink' });
      return done(o);
    },
  },

  // ── ants & enemies ──
  ant_hit: {
    gain: 0.36, vary: 0.1, variants: 4, limit: 6,
    render: () => {
      const o = buf(0.12);
      tone(o, 0, 0.06, settle(480, 240, 0.012), E.perc(0.001, 0.018), { gain: 0.8 });
      click(o, 0, 2800, 0.6, 0.002);
      tone(o, 0.015, 0.05, glide(2200, 2900, 0.04), E.hump(0.05, 0.3), { gain: 0.18 });
      return done(o);
    },
  },
  ant_die: {
    gain: 0.45, vary: 0.08, variants: 3, limit: 5, rev: 0.15,
    render: () => {
      const o = buf(0.55);
      // tiny squeak…
      tone(o, 0, 0.1, (t) => 1900 + 900 * Math.sin(Math.PI * clamp(t / 0.1, 0, 1)), E.hump(0.1, 0.3, 1), { h: [1, 0.15], gain: 0.6 });
      // …and poof
      noise(o, 0.07, 0.4, E.perc(0.006, 0.09), { type: 'bp', f: glide(2500, 500, 0.3), q: 0.7, gain: 0.9, color: 'pink' });
      shimmer(o, 0.1, 0.15, 3, 0.15, 98, 108);
      return done(o);
    },
  },
  ant_grab: {
    gain: 0.38, vary: 0.07, variants: 3,
    render: () => {
      const o = buf(0.2);
      voice(o, 0, 0.09, glide(320, 420, 0.07), E.hump(0.09, 0.3), VOW.a, { gain: 0.8 });
      noise(o, 0.02, 0.08, E.perc(0.002, 0.02), { type: 'bp', f: 3000, q: 0.8, gain: 0.3 });
      return done(o);
    },
  },
  ant_lift: {
    gain: 0.42, vary: 0.05, variants: 3,
    render: () => {
      const o = buf(0.45);
      // "hn… hnn… HUP!" — little heave blips
      [[0, 300, 0.06], [0.11, 340, 0.06], [0.24, 450, 0.1]].forEach(([t, f, d], i) =>
        voice(o, t, d, glide(f, f * 1.15, d), E.hump(d, 0.3), i === 2 ? VOW.a : VOW.u, { gain: 0.6 + i * 0.25, breath: 0.1 }));
      return done(o);
    },
  },
  cap_pop: {
    gain: 0.5, vary: 0.05, variants: 2,
    render: () => {
      const o = buf(0.5);
      tone(o, 0, 0.06, glide(350, 1300, 0.04), E.perc(0.001, 0.02), { gain: 0.7 });
      partials(o, 0.01, 3200, [[1, 1, 0.12], [1.47, 0.6, 0.09], [2.13, 0.4, 0.06], [2.9, 0.2, 0.04]], 0.5);
      click(o, 0, 4000, 0.6);
      return done(o);
    },
  },
  carry_alarm: {
    gain: 0.4, rev: 0.12, limit: 2,
    render: () => {
      const o = buf(0.7);
      // a toy "wee-woo" with a hiccup at the end
      for (let k = 0; k < 3; k++) {
        tone(o, k * 0.2, 0.1, settle(1050, 1180, 0.02), E.ar(0.005, 0.03, 0.1), { wave: 'tri', gain: 0.8, vib: [12, 15] });
        tone(o, k * 0.2 + 0.1, 0.1, settle(1180, 880, 0.02), E.ar(0.005, 0.03, 0.1), { wave: 'tri', gain: 0.7 });
      }
      return done(o);
    },
  },
  sweet_rescued: {
    gain: 0.5, rev: 0.25,
    render: () => {
      const o = buf(1.0);
      [79, 83, 86, 91].forEach((m, i) => note(o, i * 0.06, 'marimba', m, 0.6));
      ping(o, 0.18, 98, 0.6, 0.6);
      tone(o, 0, 0.05, glide(400, 900, 0.04), E.perc(0.001, 0.02), { gain: 0.3 });
      shimmer(o, 0.18, 0.3, 5, 0.2);
      return done(o);
    },
  },
  sweet_lost: {
    gain: 0.5, rev: 0.25,
    render: () => {
      const o = buf(1.1);
      tone(o, 0, 0.75, glide(900, 420, 0.7), E.ar(0.03, 0.2, 0.75), { h: [1, 0.15], vib: [6, 30], gain: 0.6 });
      note(o, 0.55, 'tuba', 41, 0.7, 0.45);
      return done(o);
    },
  },
  slice_stolen: {
    gain: 0.55, rev: 0.2,
    render: () => {
      const o = buf(1.0);
      // "dun-dun!" + scurrying feet
      note(o, 0, 'brass', 50, 0.7, 0.18);
      note(o, 0.2, 'brass', 49, 0.85, 0.35);
      note(o, 0, 'tuba', 38, 0.6, 0.18);
      note(o, 0.2, 'tuba', 37, 0.7, 0.35);
      for (let k = 0; k < 8; k++) click(o, 0.5 + k * 0.045, 1800 + (k % 2) * 600, 0.35, 0.003);
      return done(o);
    },
  },
  slice_rescued: {
    gain: 0.55, rev: 0.3,
    render: () => {
      const o = buf(1.2);
      note(o, 0, 'brass', 67, 0.6, 0.12);
      note(o, 0.11, 'brass', 72, 0.7, 0.12);
      note(o, 0.22, 'brass', 76, 0.85, 0.5);
      [88, 91, 96].forEach((m, i) => ping(o, 0.22 + i * 0.04, m, 0.4, 0.6));
      shimmer(o, 0.25, 0.4, 6, 0.2);
      return done(o);
    },
  },
  slice_lost: {
    gain: 0.55, rev: 0.25,
    render: () => {
      const o = buf(1.6);
      // the sad trombone, sweetly: wah… wah… waaah
      note(o, 0, 'brass', 55, 0.7, 0.28);
      note(o, 0.32, 'brass', 54, 0.7, 0.28);
      note(o, 0.64, 'brass', 53, 0.8, 0.8);
      tone(o, 0.64, 0.8, (t) => mtof(53) * Math.pow(2, (-20 * t + 12 * Math.sin(2 * Math.PI * 5 * t) * Math.min(1, t * 3)) / 1200), E.ar(0.02, 0.2, 0.8), { wave: 'saw', gain: 0.12, lp: 900 });
      return done(o);
    },
  },
  miner_dig: {
    gain: 0.4, vary: 0.08, variants: 3,
    render: () => {
      const o = buf(0.6);
      for (let k = 0; k < 3; k++) {
        const at = k * 0.17 + Math.random() * 0.03;
        const gr: Env = (t) => E.perc(0.005, 0.04)(t) * (0.5 + Math.random());
        noise(o, at, 0.14, gr, { type: 'lp', f: 1400 + Math.random() * 600, q: 1, gain: 0.9, color: 'pink' });
        click(o, at, 2200, 0.25, 0.003);
      }
      return done(o);
    },
  },
  miner_emerge: {
    gain: 0.55, rev: 0.15,
    render: () => {
      const o = buf(0.8);
      tone(o, 0, 0.3, settle(150, 60, 0.05), E.perc(0.002, 0.09), { gain: 0.9 });
      noise(o, 0, 0.5, E.perc(0.004, 0.12), { type: 'lp', f: settle(2500, 600, 0.1), gain: 0.9, color: 'pink' });
      for (let k = 0; k < 12; k++) click(o, 0.08 + Math.random() * 0.5, 1200 + Math.random() * 2000, 0.25, 0.003);
      tone(o, 0.05, 0.06, glide(500, 1200, 0.05), E.perc(0.001, 0.02), { gain: 0.35 });
      return done(o, 1.2);
    },
  },
  ant_squeak: {
    gain: 0.3, vary: 0.1, variants: 3,
    render: () => {
      const o = buf(0.16);
      tone(o, 0, 0.05, glide(2000, 2800, 0.04), E.hump(0.05, 0.3), { h: [1, 0.15], gain: 0.7 });
      tone(o, 0.07, 0.06, glide(2200, 3000, 0.05), E.hump(0.06, 0.3), { h: [1, 0.15], gain: 0.6 });
      return done(o);
    },
  },

  // ── power ──
  power_ready: {
    gain: 0.5, rev: 0.4,
    render: () => {
      const o = buf(1.6);
      [79, 83, 86, 91, 95].forEach((m, i) => note(o, i * 0.07, 'celesta', m, 0.55 + i * 0.06));
      ping(o, 0.35, 103, 0.6, 1);
      noise(o, 0, 0.5, E.hump(0.5, 0.8), { type: 'hp', f: 6000, gain: 0.12 });
      shimmer(o, 0.35, 0.6, 8, 0.2);
      return done(o);
    },
  },
  power_cast: {
    gain: 0.6, rev: 0.35,
    render: () => {
      const o = buf(1.2);
      noise(o, 0, 0.55, E.hump(0.55, 0.8, 1), { type: 'bp', f: glide(400, 6000, 0.55), q: 1.4, gain: 0.8 });
      tone(o, 0, 0.55, glide(300, 1500, 0.55), E.hump(0.55, 0.85), { h: [1, 0.3, 0.1], gain: 0.25 });
      [86, 91, 95, 98, 103].forEach((m, i) => ping(o, 0.5 + i * 0.025, m, 0.5, 0.6));
      tone(o, 0.52, 0.08, settle(300, 900, 0.02), E.perc(0.001, 0.03), { gain: 0.5 });
      return done(o);
    },
  },
  sprinkle_rain: {
    heavy: true, gain: 0.55, rev: 0.3, limit: 2,
    render: () =>
      stereo(() => {
        const o = buf(2.0);
        noise(o, 0, 1.8, E.hump(1.8, 0.25), { type: 'hp', f: 5000, gain: 0.12 });
        for (let k = 0; k < 70; k++) {
          const t = Math.pow(Math.random(), 0.8) * 1.6;
          if (Math.random() < 0.5) ping(o, t, 94 + Math.random() * 16, 0.25 + Math.random() * 0.25, 0.06 + Math.random() * 0.08);
          else click(o, t, 3000 + Math.random() * 6000, 0.25 + Math.random() * 0.25, 0.0015);
        }
        return o;
      }),
  },

  // ── boss ──
  boss_roar: {
    gain: 0.7, rev: 0.25, limit: 2,
    render: () => {
      const o = buf(1.2);
      const d = 1.0;
      voice(o, 0, d, (t) => 105 + 45 * Math.sin(Math.PI * clamp(t / d, 0, 1)) - 30 * Math.max(0, t - 0.6), E.ar(0.06, 0.3, d), (t) => lerpV(VOW.a, VOW.o, clamp((t - 0.3) / 0.6, 0, 1)), { gain: 1.4, growl: 0.5, breath: 0.25 });
      tone(o, 0, d, settle(70, 52, 0.3), E.ar(0.08, 0.4, d), { gain: 0.5 });
      return done(o, 1.6);
    },
  },
  boss_whistle: {
    gain: 0.45, rev: 0.25, limit: 2,
    render: () => {
      const o = buf(0.9);
      // army pea-whistle: "fweet — fweeeet!"
      const tr = (t: number): number => 2800 * (1 + 0.035 * Math.sin(2 * Math.PI * 38 * t));
      tone(o, 0, 0.18, tr, E.ar(0.01, 0.04, 0.18), { h: [1, 0.1], gain: 0.7 });
      tone(o, 0.26, 0.5, (t) => tr(t) * (1 + 0.02 * Math.min(1, t * 6)), E.ar(0.01, 0.08, 0.5), { h: [1, 0.1], gain: 0.8 });
      noise(o, 0, 0.18, E.ar(0.01, 0.04, 0.18), { type: 'bp', f: 2800, q: 2, gain: 0.25 });
      noise(o, 0.26, 0.5, E.ar(0.01, 0.08, 0.5), { type: 'bp', f: 2850, q: 2, gain: 0.25 });
      return done(o);
    },
  },
  boss_slam: {
    gain: 0.85, rev: 0.3, limit: 2,
    render: () => {
      const o = buf(1.5);
      tone(o, 0, 1.0, settle(95, 32, 0.1), E.perc(0.002, 0.3), { gain: 1.3, h: [1, 0.35] });
      partials(o, 0, 420, METAL.map(([r, a, t]) => [r, a, t * 1.1] as [number, number, number]), 0.6);
      noise(o, 0, 0.9, E.perc(0.002, 0.2), { type: 'lp', f: settle(5000, 400, 0.1), gain: 0.9, color: 'pink' });
      for (let k = 0; k < 14; k++) click(o, 0.05 + Math.random() * 0.6, 1500 + Math.random() * 4000, 0.2, 0.003);
      return done(o, 1.8);
    },
  },
  boss_clang: {
    gain: 0.55, vary: 0.04, variants: 3, rev: 0.25, limit: 3,
    render: () => {
      const o = buf(1.0);
      partials(o, 0, 520 + Math.random() * 40, METAL, 1);
      click(o, 0, 4000, 0.8, 0.002);
      tone(o, 0, 0.1, settle(260, 140, 0.02), E.perc(0.001, 0.03), { gain: 0.4 });
      return done(o, 1.1);
    },
  },
  boss_hurt: {
    gain: 0.6, vary: 0.05, variants: 2, rev: 0.2,
    render: () => {
      const o = buf(0.6);
      voice(o, 0, 0.4, glide(300, 170, 0.35), E.ar(0.01, 0.15, 0.4), (t) => lerpV(VOW.o, VOW.u, clamp(t / 0.3, 0, 1)), { gain: 1.2, breath: 0.2 });
      partials(o, 0, 610, METAL.map(([r, a, t]) => [r, a, t * 0.5] as [number, number, number]), 0.3);
      return done(o, 1.3);
    },
  },
  boss_defeat: {
    heavy: true, gain: 0.75, rev: 0.35, limit: 1,
    render: () => {
      const o = buf(2.6);
      // slide whistle down… CLANG… poof, then a sparkle
      tone(o, 0, 0.9, glide(1600, 260, 0.85), E.ar(0.02, 0.1, 0.9), { h: [1, 0.12], vib: [7, 35], gain: 0.5 });
      partials(o, 0.9, 480, METAL, 0.8);
      tone(o, 0.9, 0.8, settle(110, 40, 0.1), E.perc(0.002, 0.25), { gain: 1 });
      [84, 88, 91, 96, 100].forEach((m, i) => ping(o, 1.3 + i * 0.06, m, 0.4, 0.8));
      return stereoMix(o, (d) => {
        noise(d, 0.9, 1.0, E.perc(0.003, 0.25), { type: 'lp', f: settle(5000, 600, 0.15), gain: 0.8, color: 'pink' });
        shimmer(d, 1.35, 0.8, 7, 0.18);
      });
    },
  },

  // ── flow ──
  wave_bell: {
    gain: 0.5, rev: 0.4, limit: 1,
    render: () => {
      const o = buf(2.0);
      partials(o, 0, mtof(81), BELL, 0.8);
      partials(o, 0.38, mtof(81), BELL, 0.65);
      return done(o);
    },
  },
  final_bell: {
    heavy: true, gain: 0.6, rev: 0.45, limit: 1,
    render: () => {
      const o = buf(3.0);
      [0, 0.3, 0.6].forEach((t, i) => partials(o, t, mtof(i === 2 ? 76 : 81), BELL, 0.7 + i * 0.1));
      partials(o, 0.6, mtof(45), BELL.map(([r, a, t]) => [r, a, t * 1.8] as [number, number, number]), 0.8);
      tone(o, 0.6, 1.5, settle(70, 55, 0.2), E.perc(0.003, 0.5), { gain: 0.35 });
      return done(o);
    },
  },
  new_enemy: {
    gain: 0.5, rev: 0.3, limit: 1,
    render: () => {
      const o = buf(1.4);
      // "uh-oh?": two pizz bass notes and a questioning vibes rise
      note(o, 0, 'pizz', 43, 0.8);
      note(o, 0.22, 'pizz', 42, 0.9);
      note(o, 0.45, 'vibes', 74, 0.5);
      note(o, 0.6, 'vibes', 79, 0.6);
      ping(o, 0.6, 98, 0.25, 0.5);
      return done(o);
    },
  },
  countdown: {
    gain: 0.45, vary: 0, limit: 1,
    render: () => {
      const o = buf(0.3);
      note(o, 0, 'wblock', 60, 0.8);
      tone(o, 0, 0.12, () => 880, E.perc(0.002, 0.05), { h: [1, 0.2], gain: 0.4 });
      return done(o);
    },
  },

  // ── story / cinematic ──
  studio_logo: {
    heavy: true, gain: 0.85, rev: 0.25, limit: 1, early: true,
    render: () => {
      const D = 5.6;
      const hit = 2.8;
      // the strike (shared by both channels): sub boom + a resonant low gong and a dark chime
      const o = buf(D);
      tone(o, hit, 2.4, settle(80, 41, 0.25), E.perc(0.003, 0.7), { gain: 1.1, h: [1, 0.25] });
      partials(o, hit, 55, [[1, 1, 2.6], [1.42, 0.7, 2.0], [1.98, 0.6, 1.8], [2.48, 0.45, 1.5], [2.95, 0.35, 1.3], [3.6, 0.3, 1.1], [4.3, 0.2, 0.9], [5.1, 0.12, 0.7]], 0.9);
      partials(o, hit + 0.01, mtof(57), BELL.map(([r, a, t]) => [r, a, t * 2.2] as [number, number, number]), 0.45);
      partials(o, hit + 0.02, mtof(64), [[1, 0.5, 1.6], [2.0, 0.2, 0.9], [3.0, 0.1, 0.5]], 0.3);
      noise(o, hit, 0.4, E.perc(0.001, 0.06), { type: 'lp', f: 2500, gain: 0.6, color: 'pink' });
      return stereoMix(o, (d) => {
        // 1. a deep whoosh rising out of the dark
        noise(d, 0, 2.2, E.hump(2.2, 0.75, 1.6), { type: 'lp', f: glide(140, 1100, 2.0), q: 1.1, gain: 1.4, color: 'brown' });
        noise(d, 0.3, 2.0, E.hump(2.0, 0.85, 2), { type: 'bp', f: glide(300, 2400, 1.9), q: 0.9, gain: 0.35 });
        // 2. embers crackling, thickening as the fire wakes
        for (let k = 0; k < 60; k++) {
          const t = 0.3 + Math.pow(Math.random(), 0.7) * 3.6;
          const dens = Math.min(1, t / 2.5);
          if (Math.random() < 0.3 + dens * 0.7) click(d, t, 1800 + Math.random() * 5000, (0.15 + Math.random() * 0.35) * (0.5 + dens), 0.0012 + Math.random() * 0.002);
        }
        // 3. the fire roar: a turbulent band of noise swelling into the strike
        let turb = 0;
        let tt = 0;
        const roar: Env = (t) => {
          tt += (Math.random() - 0.5) * 0.4;
          turb += (tt - turb) * 0.002;
          tt *= 0.999;
          const sw = t < 1.9 ? Math.pow(t / 1.9, 2.2) : Math.exp(-(t - 1.9) / 0.9);
          return sw * (0.7 + 0.6 * Math.abs(turb));
        };
        noise(d, 0.9, 4.2, roar, { type: 'bp', f: (t) => 500 + 900 * Math.min(1, t / 1.9), q: 0.5, gain: 1.1, color: 'pink' });
        noise(d, 0.9, 4.2, roar, { type: 'lp', f: 260, q: 0.8, gain: 0.8, color: 'brown' });
      });
    },
  },
  title_reveal: {
    heavy: true, gain: 0.65, rev: 0.4, limit: 1, early: true,
    render: () => {
      const o = buf(3.2);
      // sugary glissando up (C major pentatonic)
      const g = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96, 98, 100, 103];
      g.forEach((m, i) => ping(o, i * 0.042, m, 0.35 + i * 0.03, 0.35));
      // soft pop
      tone(o, 0.6, 0.08, glide(280, 900, 0.05), E.perc(0.001, 0.03), { gain: 0.7, h: [1, 0.3] });
      // bright chime (C add9) with a shimmer tail
      [72, 79, 84, 86, 88, 91].forEach((m) => note(o, 0.62, 'celesta', m, 0.4));
      [96, 100, 103].forEach((m, i) => ping(o, 0.64 + i * 0.012, m, 0.55, 1.1));
      return stereoMix(o, (d) => {
        noise(d, 0, 0.62, E.hump(0.62, 0.9), { type: 'hp', f: glide(3000, 9000, 0.6), gain: 0.15 });
        shimmer(d, 0.7, 1.6, 10, 0.18);
      });
    },
  },
  whoosh: {
    gain: 0.45, vary: 0.08, variants: 3,
    render: () => {
      const o = buf(0.6);
      noise(o, 0, 0.5, E.hump(0.5, 0.45, 1.4), { type: 'bp', f: (t) => 400 + 2200 * Math.sin(Math.PI * clamp(t / 0.5, 0, 1)), q: 0.9, gain: 1, color: 'pink' });
      return done(o);
    },
  },
  sparkle: {
    gain: 0.4, rev: 0.35, variants: 3,
    render: () => {
      const o = buf(0.9);
      shimmer(o, 0, 0.35, 7, 0.7, 92, 108);
      noise(o, 0, 0.4, E.hump(0.4, 0.3), { type: 'hp', f: 7000, gain: 0.1 });
      return done(o);
    },
  },
  heart_pop: {
    gain: 0.45, vary: 0.06, variants: 3, rev: 0.2,
    render: () => {
      const o = buf(0.5);
      tone(o, 0, 0.09, glide(320, 1000, 0.06), E.perc(0.002, 0.03), { h: [1, 0.35, 0.1], gain: 0.8 });
      ping(o, 0.05, 96, 0.4, 0.4);
      ping(o, 0.09, 100, 0.3, 0.4);
      return done(o);
    },
  },
  door_creak: {
    gain: 0.5, rev: 0.35,
    render: () => {
      const o = buf(1.5);
      // stick-slip friction of an old bakery door
      const d = 1.35;
      const reso = [new Bq('bp', 820, 6, SR), new Bq('bp', 1450, 7, SR), new Bq('bp', 2600, 8, SR)];
      let ph = 0;
      const n = Math.floor(d * SR);
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const rate = 55 + 140 * (0.5 + 0.5 * Math.sin(2 * Math.PI * 0.8 * t + 1)) + 40 * Math.sin(2 * Math.PI * 3.1 * t);
        ph += rate / SR;
        let x = 0;
        if (ph >= 1) {
          ph -= 1;
          x = 1 + white() * 0.3;
        }
        x += white() * 0.02;
        const env = E.ar(0.08, 0.25, d)(t);
        o[i] += (reso[0].run(x) * 1 + reso[1].run(x) * 0.7 + reso[2].run(x) * 0.4) * env;
      }
      return done(o, 1.1);
    },
  },
  moon_chime: {
    // badalada de relógio de parede à meia-noite: sino grave, corpo de vibrafone, sem agudos
    heavy: true, gain: 0.55, rev: 0.5,
    render: () => {
      const o = buf(4.0);
      note(o, 0, 'bell', 55, 0.75);
      note(o, 0.004, 'vibes', 55, 0.4);
      note(o, 0.006, 'vibes', 62, 0.14);
      note(o, 0.01, 'marimba', 43, 0.3);
      return stereoMix(o, (d) => { note(d, 0.012 + Math.random() * 0.01, 'bell', 62, 0.12); });
    },
  },
  tiny_steps: {
    gain: 0.4, variants: 2,
    render: () => {
      const o = buf(0.9);
      let t = 0;
      for (let k = 0; k < 9; k++) {
        partials(o, t, 1500 + (k % 2) * 400 + Math.random() * 200, [[1, 1, 0.012], [2.3, 0.4, 0.008]], 0.7 + Math.random() * 0.3);
        click(o, t, 3500, 0.3, 0.0015);
        t += 0.07 + Math.random() * 0.03;
      }
      return done(o);
    },
  },
  gasp: {
    gain: 0.45, vary: 0.05, variants: 2,
    render: () => {
      const o = buf(0.4);
      // a breathy little "hah!" (inhale with a vowel)
      voice(o, 0, 0.25, glide(420, 520, 0.2), E.hump(0.25, 0.2, 1), (t) => lerpV(VOW.a, VOW.e, clamp(t / 0.2, 0, 1)), { gain: 0.35, breath: 1.6 });
      return done(o);
    },
  },
  thud: {
    gain: 0.6, vary: 0.05, variants: 2,
    render: () => {
      const o = buf(0.5);
      tone(o, 0, 0.4, settle(100, 45, 0.05), E.perc(0.002, 0.11), { gain: 1 });
      noise(o, 0, 0.2, E.perc(0.002, 0.04), { type: 'lp', f: 700, gain: 0.6, color: 'pink' });
      return done(o, 1.2);
    },
  },
  magic: {
    heavy: true, gain: 0.55, rev: 0.45,
    render: () => {
      const o = buf(1.8);
      [79, 83, 86, 88, 91, 95, 98, 100, 103].forEach((m, i) => ping(o, i * 0.06, m, 0.4 + i * 0.03, 0.5));
      note(o, 0.55, 'celesta', 91, 0.5);
      note(o, 0.55, 'celesta', 95, 0.4);
      return stereoMix(o, (d) => {
        noise(d, 0, 0.9, E.hump(0.9, 0.6), { type: 'bp', f: glide(800, 7000, 0.9), q: 1.2, gain: 0.4 });
        shimmer(d, 0.4, 0.9, 8, 0.2);
      });
    },
  },
};
