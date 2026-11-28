/**
 * Sound effects of Doce Defesa: pure-DSP recipes rendered once (per variant) into buffers.
 * Cute, sugary and tactile — glass chimes, soft "pff"s, tiny squeaks, chocolate booms.
 */
import { addPartials, Bq, type BqType, filterBuf, LP1, normalize, peakOf, Pulse, Saw, sn, white } from './dsp';
import { type InstId, noteInto } from './instruments';
import type { SfxId } from './types';
import { clamp, mtof } from './util';

export const SFX_SR = 32000;
/** World-2 sounds are lowpassed at ~5 kHz, so they render at lower rates (less memory). */
export const SFX_SR_W2 = 16000;
export const SFX_SR_W2_HEAVY = 22050;
/** The rate of the render in progress (read by every helper below). */
let SR = SFX_SR;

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
  /** World 2: not pre-rendered at unlock; rendered when a World-2 track starts (or on first use) */
  lazy?: boolean;
}

/** Renders one variant of a sound at its own sample rate. */
export function renderSfx(id: SfxId): { data: Float32Array; right?: Float32Array; sr: number } {
  const def = SFX[id];
  const prev = SR;
  SR = def.lazy ? (def.heavy ? SFX_SR_W2_HEAVY : SFX_SR_W2) : SFX_SR;
  try {
    const r = def.render();
    return Array.isArray(r) ? { data: r[0], right: r[1], sr: SR } : { data: r, sr: SR };
  } finally {
    SR = prev;
  }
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

// ───────────────────────────── World-2 toolkit (warm) ─────────────────────────────

/** Warmth guard for World 2: a gentle lowpass + high shelf, so nothing is harsh on a phone. */
function warm(o: Float32Array, lp = 5200): Float32Array {
  filterBuf(o, new Bq('lp', lp, 0.6, SR), new Bq('hshelf', 3500, 0.7, SR, -4));
  return o;
}

/** stereoMix with the warmth guard applied to each finished channel. */
function stereoW(shared: Float32Array, per: (o: Float32Array) => void): [Float32Array, Float32Array] {
  return stereoMix(shared, (d) => {
    per(d);
    warm(d);
  });
}

/** Finishes a hand-built stereo pair: warmth guard, DC guard, joint normalisation, end fade. */
function done2(L: Float32Array, R: Float32Array): [Float32Array, Float32Array] {
  for (const d of [L, R]) {
    warm(d);
    let hp = 0;
    for (let i = 0; i < d.length; i++) {
      hp += 0.0006 * (d[i] - hp);
      d[i] -= hp;
    }
  }
  normalize(L, 0.9, R);
  const nf = Math.min(L.length, Math.floor(0.01 * SR));
  for (const d of [L, R]) for (let i = 0; i < nf; i++) d[d.length - 1 - i] *= i / nf;
  return [L, R];
}

/** A held instrument note of `dur` seconds with a smooth release (sustained samples cut cleanly). */
function held(o: Float32Array, at: number, inst: InstId, m: number, g: number, dur: number, rel = 0.25): void {
  const tmp = new Float32Array(Math.ceil((dur + 0.01) * SR));
  noteInto(tmp, SR, inst, m, 0, g, dur);
  const nr = Math.min(tmp.length, Math.floor(rel * SR));
  for (let i = 0; i < nr; i++) tmp[tmp.length - 1 - i] *= Math.pow(i / nr, 1.5);
  const i0 = Math.floor(at * SR);
  for (let i = 0; i < tmp.length && i0 + i < o.length; i++) o[i0 + i] += tmp[i];
}

/** D-major pentatonic (D E F# A B), the key of the orchard. */
const PENTA = [2, 4, 6, 9, 11];
const snapPenta = (m: number): number => {
  let x = Math.round(m);
  while (!PENTA.includes(((x % 12) + 12) % 12)) x++;
  return x;
};

/** Warm sparkle: soft celesta twinkles in a mid register (no glassy high pings). */
function twinkle(o: Float32Array, at: number, dur: number, count: number, gain = 1, lo = 76, hi = 88): void {
  for (let k = 0; k < count; k++) {
    const t = at + Math.random() * dur;
    note(o, t, 'celesta', Math.min(hi, snapPenta(lo + Math.random() * (hi - lo))), gain * (0.4 + Math.random() * 0.6), 0.9);
  }
}

/** Dry crunchy grains (popcorn, paçoca, a bite) — band-limited clicks, nothing above ~3.5 kHz. */
function grains(o: Float32Array, at: number, dur: number, count: number, gain = 1, lo = 800, hi = 3000, shape = 1.5): void {
  for (let k = 0; k < count; k++) {
    const t = at + Math.pow(Math.random(), shape) * dur;
    click(o, t, lo + Math.random() * (hi - lo), gain * (0.45 + Math.random() * 0.55) * (1 - 0.6 * ((t - at) / Math.max(dur, 1e-3))), 0.0022 + Math.random() * 0.0015);
  }
}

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

  // ───────────────────────────── World 2 — "Pomar Cristalizado" ─────────────────────────────
  // All warm (lowpassed, nothing piercing): sparkles are mid-register celesta, not glass pings.

  // ── sweets ──
  pop_shoot: {
    gain: 0.45, vary: 0.06, variants: 4, limit: 6, lazy: true,
    render: () => {
      const o = buf(0.4);
      // the kettle lid rattles…
      const f = 560 + Math.random() * 120;
      for (let k = 0; k < 5; k++) {
        const t = k * 0.016 + Math.random() * 0.006;
        partials(o, t, f * (0.97 + Math.random() * 0.06), [[1, 1, 0.025], [2.41, 0.45, 0.018], [3.93, 0.2, 0.012]], 0.32 * (1 - k * 0.12));
      }
      // …and 2–3 soft pops fly out
      const n = 2 + (Math.random() < 0.5 ? 1 : 0);
      for (let k = 0; k < n; k++) {
        const t = 0.06 + k * (0.05 + Math.random() * 0.03);
        const p = 420 + Math.random() * 260;
        tone(o, t, 0.05, settle(p, p * 2.1, 0.012), E.perc(0.0008, 0.012), { gain: 0.8, h: [1, 0.25] });
        noise(o, t, 0.04, E.perc(0.0005, 0.008), { type: 'bp', f: 1100 + Math.random() * 500, q: 1.1, gain: 0.7, color: 'pink' });
      }
      return done(warm(o));
    },
  },
  pop_land: {
    gain: 0.42, vary: 0.07, variants: 4, limit: 6, lazy: true,
    render: () => {
      const o = buf(0.35);
      tone(o, 0, 0.12, settle(230, 95, 0.025), E.perc(0.001, 0.035), { gain: 0.7 });
      tone(o, 0, 0.04, settle(500, 1050, 0.01), E.perc(0.0006, 0.01), { gain: 0.55, h: [1, 0.2] });
      noise(o, 0, 0.05, E.perc(0.0005, 0.01), { type: 'bp', f: 1300, q: 1, gain: 0.8, color: 'pink' });
      grains(o, 0.012, 0.16, 9, 0.6, 1100, 3200);
      return done(warm(o), 1.1);
    },
  },
  boing: {
    gain: 0.48, vary: 0.05, variants: 2, limit: 4, rev: 0.12, lazy: true,
    render: () => {
      const o = buf(0.7);
      const f0 = 200 + Math.random() * 30;
      // the jelly sheet springs: a decaying wobble on a pitch that settles a little higher
      const f: Fn = (t) => f0 * (1 + 0.32 * Math.exp(-t / 0.16) * Math.sin(2 * Math.PI * 10 * t)) * (0.85 + 0.25 * Math.min(1, t / 0.25));
      tone(o, 0, 0.62, f, E.perc(0.004, 0.2), { h: [1, 0.55, 0.25, 0.1], lp: 2200, gain: 0.9 });
      voice(o, 0, 0.3, (t) => f(t) * 0.5, E.hump(0.3, 0.2, 1), VOW.o, { gain: 0.5 });
      tone(o, 0, 0.1, settle(160, 70, 0.02), E.perc(0.001, 0.03), { gain: 0.6 });
      return done(warm(o));
    },
  },
  lemon_spray: {
    gain: 0.3, vary: 0.05, variants: 3, limit: 4, lazy: true,
    render: () => {
      const o = buf(0.35);
      const env: Env = (t) => E.hump(0.3, 0.12, 1.2)(t) * (0.8 + 0.2 * Math.sin(2 * Math.PI * 45 * t));
      noise(o, 0, 0.3, env, { type: 'bp', f: glide(3400, 2200, 0.3), q: 0.8, gain: 0.9 });
      noise(o, 0, 0.3, E.hump(0.3, 0.15), { type: 'lp', f: 1400, gain: 0.25, color: 'pink' });
      for (let k = 0; k < 4; k++) click(o, 0.05 + Math.random() * 0.2, 1800 + Math.random() * 1000, 0.18, 0.002);
      note(o, 0.03, 'celesta', [83, 85, 88][Math.floor(Math.random() * 3)], 0.16, 0.3);
      return done(warm(o, 4800));
    },
  },
  crumble: {
    gain: 0.45, vary: 0.06, variants: 3, limit: 4, lazy: true,
    render: () => {
      const o = buf(0.75);
      // a first crack, then the dry sandy paçoca trickling apart
      noise(o, 0, 0.04, E.perc(0.0005, 0.008), { type: 'bp', f: 1500, q: 0.9, gain: 0.9, color: 'pink' });
      tone(o, 0, 0.08, settle(180, 90, 0.02), E.perc(0.001, 0.025), { gain: 0.45 });
      grains(o, 0.015, 0.6, 40, 0.6, 700, 3000, 1.8);
      noise(o, 0.01, 0.6, E.perc(0.01, 0.15), { type: 'bp', f: 1100, q: 0.6, gain: 0.25, color: 'pink' });
      return done(warm(o), 1.1);
    },
  },
  crumb_trap: {
    gain: 0.45, vary: 0.05, variants: 2, limit: 4, lazy: true,
    render: () => {
      const o = buf(0.6);
      grains(o, 0, 0.09, 12, 0.7, 800, 2800, 1.4);
      tone(o, 0, 0.1, settle(200, 100, 0.03), E.perc(0.001, 0.03), { gain: 0.5 });
      // …stuck! a sticky stretchy "nnngk" and a tiny surprised squeak
      voice(o, 0.07, 0.28, glide(150, 115, 0.25), E.hump(0.28, 0.15, 1), (t) => lerpV(VOW.u, VOW.o, clamp(t / 0.2, 0, 1)), { gain: 0.6, breath: 0.1 });
      noise(o, 0.07, 0.28, E.hump(0.28, 0.2), { type: 'lp', f: glide(900, 400, 0.25), gain: 0.35, color: 'brown' });
      tone(o, 0.34, 0.08, glide(1300, 1650, 0.06), E.hump(0.08, 0.3), { h: [1, 0.15], gain: 0.35 });
      return done(warm(o));
    },
  },
  spatula_lift: {
    gain: 0.45, vary: 0.03, variants: 2, lazy: true,
    render: () => {
      const o = buf(0.6);
      // scrape: stick-slip friction through the spatula's metal modes
      const reso = [new Bq('bp', 1150, 9, SR), new Bq('bp', 2350, 10, SR), new Bq('bp', 3300, 10, SR)];
      const d = 0.26;
      let ph = 0;
      for (let i = 0; i < Math.floor(d * SR); i++) {
        const t = i / SR;
        ph += (90 + (160 * t) / d) / SR;
        let x = white() * 0.08;
        if (ph >= 1) {
          ph -= 1;
          x += 0.8 + white() * 0.3;
        }
        o[i] += (reso[0].run(x) + reso[1].run(x) * 0.5 + reso[2].run(x) * 0.2) * E.ar(0.02, 0.06, d)(t);
      }
      // lift: a light metal "ting" and a little whoosh up
      partials(o, 0.27, 620, METAL.map(([r, a, t]) => [r, a, t * 0.35] as [number, number, number]), 0.3);
      noise(o, 0.26, 0.25, E.hump(0.25, 0.4), { type: 'bp', f: glide(600, 1800, 0.25), q: 0.9, gain: 0.3, color: 'pink' });
      return done(warm(o));
    },
  },
  spatula_drop: {
    gain: 0.5, vary: 0.03, variants: 2, rev: 0.2, lazy: true,
    render: () => {
      const o = buf(0.75);
      tone(o, 0, 0.25, settle(210, 85, 0.03), E.perc(0.002, 0.06), { gain: 0.9 });
      noise(o, 0, 0.1, E.perc(0.002, 0.025), { type: 'lp', f: 1200, gain: 0.5, color: 'pink' });
      const r = [[81, 85, 88], [78, 83, 86], [74, 81, 86]][Math.floor(Math.random() * 3)];
      r.forEach((m, i) => note(o, 0.08 + i * 0.05, 'celesta', m, 0.3 + i * 0.08, 0.7));
      return done(warm(o));
    },
  },

  // ── ants & critters ──
  lemon_dodge: {
    gain: 0.36, vary: 0.07, variants: 3, limit: 4, lazy: true,
    render: () => {
      const o = buf(0.5);
      // "eek!"…
      tone(o, 0, 0.11, (t) => 1050 + 650 * Math.min(1, t / 0.03) - (300 * Math.max(0, t - 0.06)) / 0.05, E.hump(0.11, 0.25, 1), { h: [1, 0.2], vib: [30, 60], gain: 0.7 });
      // …and tiny quick feet to the next lane
      let t = 0.13;
      for (let k = 0; k < 7; k++) {
        partials(o, t, 1300 + (k % 2) * 300 + Math.random() * 150, [[1, 1, 0.01], [2.3, 0.35, 0.006]], 0.5 * (1 - k * 0.08));
        click(o, t, 2400, 0.22, 0.0015);
        t += 0.04 + Math.random() * 0.012;
      }
      noise(o, 0.12, 0.3, E.hump(0.3, 0.3), { type: 'bp', f: glide(900, 2000, 0.3), q: 0.8, gain: 0.18, color: 'pink' });
      return done(warm(o));
    },
  },
  leaf_block: {
    gain: 0.42, vary: 0.08, variants: 3, limit: 5, lazy: true,
    render: () => {
      const o = buf(0.32);
      noise(o, 0, 0.03, E.perc(0.0005, 0.006), { type: 'bp', f: 1200 + Math.random() * 300, q: 0.9, gain: 1 });
      tone(o, 0, 0.08, settle(170, 85, 0.02), E.perc(0.001, 0.025), { gain: 0.5 });
      // the leaf's papery rattle
      const rate = 60 + Math.random() * 25;
      const rat: Env = (t) => E.perc(0.002, 0.045)(t) * (0.5 + 0.5 * Math.abs(Math.sin(2 * Math.PI * rate * t)));
      noise(o, 0.004, 0.18, rat, { type: 'bp', f: 2300, q: 0.7, gain: 0.5 });
      return done(warm(o));
    },
  },
  leaf_drop: {
    gain: 0.4, vary: 0.05, variants: 2, limit: 3, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(1.2);
      const rus: Env = (t) => E.hump(0.16, 0.3)(t) * (0.4 + 0.6 * Math.abs(Math.sin(2 * Math.PI * 55 * t)));
      noise(o, 0, 0.16, rus, { type: 'bp', f: 2000, q: 0.7, gain: 0.7 });
      // flutter: soft swishes slowing down as it sways to the ground
      let t = 0.12;
      let p = 0.075;
      for (let k = 0; k < 9 && t < 1.0; k++) {
        const d = p * 1.3;
        noise(o, t, d, E.hump(d, 0.4, 1.3), { type: 'bp', f: 900 + (k % 2) * 500 + Math.random() * 200, q: 0.8, gain: 0.45 * (1 - k * 0.06), color: 'pink' });
        t += p;
        p *= 1.18;
      }
      noise(o, 1.02, 0.12, E.perc(0.003, 0.03), { type: 'bp', f: 1400, q: 0.8, gain: 0.25 });
      return done(warm(o));
    },
  },
  cricket_jump: {
    gain: 0.38, vary: 0.05, variants: 2, limit: 3, lazy: true,
    render: () => {
      const o = buf(0.5);
      // chirp: three quick stridulation pulses on a soft carrier
      const fc = 2050 + Math.random() * 200;
      for (let k = 0; k < 3; k++) tone(o, k * 0.03, 0.022, () => fc, E.hump(0.022, 0.3, 1), { h: [1, 0.12], gain: 0.4 });
      // spring hop: "bwip!" + a tiny landing tick
      tone(o, 0.11, 0.13, glide(280, 950, 0.1), E.perc(0.004, 0.05), { h: [1, 0.4, 0.15], gain: 0.75 });
      noise(o, 0.11, 0.14, E.hump(0.14, 0.5), { type: 'bp', f: glide(700, 2000, 0.12), q: 0.9, gain: 0.25, color: 'pink' });
      click(o, 0.32, 1800, 0.3, 0.002);
      return done(warm(o));
    },
  },
  cricket_chirp: {
    gain: 0.15, vary: 0.04, variants: 2, limit: 2, rev: 0.3, lazy: true,
    render: () => {
      const o = buf(0.55);
      const fc = 1950 + Math.random() * 280;
      for (let c = 0; c < 2; c++) {
        const n = 3 + (Math.random() < 0.5 ? 1 : 0);
        for (let k = 0; k < n; k++) tone(o, c * 0.24 + k * 0.033, 0.024, () => fc, E.hump(0.024, 0.35, 1), { gain: 0.6 * (1 - k * 0.1) });
      }
      return done(warm(o));
    },
  },
  soldier_shove: {
    gain: 0.5, vary: 0.05, variants: 2, limit: 3, lazy: true,
    render: () => {
      const o = buf(0.7);
      // "hmph!"
      voice(o, 0, 0.16, glide(185, 140, 0.14), E.hump(0.16, 0.25, 1), (t) => lerpV(VOW.u, VOW.o, clamp(t / 0.1, 0, 1)), { gain: 1, breath: 0.2 });
      tone(o, 0.02, 0.12, settle(150, 80, 0.03), E.perc(0.002, 0.04), { gain: 0.5 });
      // the sweet slides along the board
      const fr: Env = (t) => E.ar(0.03, 0.15, 0.42)(t) * (0.7 + 0.3 * Math.sin(2 * Math.PI * 23 * t));
      noise(o, 0.12, 0.42, fr, { type: 'bp', f: glide(1300, 700, 0.42), q: 1.1, gain: 0.55, color: 'pink' });
      noise(o, 0.12, 0.42, E.ar(0.03, 0.15, 0.42), { type: 'lp', f: 300, gain: 0.25, color: 'brown' });
      return done(warm(o), 1.1);
    },
  },
  scout_dash: {
    gain: 0.38, vary: 0.07, variants: 3, limit: 4, lazy: true,
    render: () => {
      const o = buf(0.45);
      let t = 0;
      let p = 0.03;
      for (let k = 0; k < 11; k++) {
        partials(o, t, 1500 + (k % 2) * 350 + Math.random() * 150, [[1, 1, 0.008], [2.3, 0.3, 0.005]], 0.4);
        click(o, t, 2600, 0.2, 0.0012);
        t += p;
        p *= 0.93;
      }
      noise(o, 0, 0.4, E.hump(0.4, 0.45, 1.3), { type: 'bp', f: (x) => 600 + 1500 * Math.sin(Math.PI * clamp(x / 0.4, 0, 1)), q: 0.9, gain: 0.55, color: 'pink' });
      return done(warm(o));
    },
  },
  trail_scent: {
    gain: 0.36, vary: 0.03, variants: 2, limit: 3, rev: 0.3, lazy: true,
    render: () => {
      const o = buf(0.7);
      noise(o, 0, 0.16, E.hump(0.16, 0.7, 1.2), { type: 'bp', f: glide(700, 3200, 0.16), q: 1.3, gain: 0.45 });
      tone(o, 0, 0.16, glide(500, 1300, 0.15), E.hump(0.16, 0.8), { h: [1, 0.2], gain: 0.3 });
      const r = [[78, 81, 86], [81, 83, 88], [76, 81, 85]][Math.floor(Math.random() * 3)];
      r.forEach((m, i) => note(o, 0.13 + i * 0.04, 'celesta', m, 0.35 + i * 0.1, 0.6));
      return done(warm(o));
    },
  },
  tamandua_call: {
    gain: 0.45, vary: 0.03, variants: 1, limit: 1, rev: 0.25, lazy: true,
    render: () => {
      const o = buf(1.0);
      // snuffle-snuffle-snuffle…
      for (let k = 0; k < 3; k++) {
        const t = k * 0.11;
        noise(o, t, 0.07, E.hump(0.07, 0.3), { type: 'bp', f: 800 + k * 150 + Math.random() * 100, q: 1.6, gain: 0.6 + k * 0.1, color: 'pink' });
        noise(o, t, 0.07, E.hump(0.07, 0.3), { type: 'lp', f: 400, gain: 0.25, color: 'brown' });
      }
      // …"fiu-fiuu!"
      const w = 1050 + Math.random() * 80;
      tone(o, 0.4, 0.14, glide(w * 0.8, w * 1.2, 0.1), E.ar(0.015, 0.04, 0.14), { gain: 0.6 });
      tone(o, 0.58, 0.32, (t) => w * 1.35 * (1 - 0.18 * Math.min(1, t / 0.3)) * (1 + 0.008 * Math.sin(2 * Math.PI * 6 * t)), E.ar(0.015, 0.12, 0.32), { gain: 0.65 });
      noise(o, 0.4, 0.5, E.hump(0.5, 0.3), { type: 'bp', f: 1300, q: 1.5, gain: 0.08 });
      return done(warm(o));
    },
  },
  tamandua_lick: {
    gain: 0.45, vary: 0.03, variants: 1, limit: 2, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(1.2);
      const d = 1.0;
      // the tongue unrolls: a slide whistle swooping out and back…
      const f: Fn = (t) => {
        const x = clamp(t / d, 0, 1);
        return 450 + 900 * Math.sin(Math.PI * Math.pow(x, 0.8)) * (1 - 0.3 * x);
      };
      tone(o, 0, d, f, E.ar(0.04, 0.2, d), { h: [1, 0.25, 0.08], vib: [7, 25], gain: 0.5, lp: 2400 });
      // …over a soft wobbling "lap-lap-lap"
      const lap: Env = (t) => E.ar(0.05, 0.25, d)(t) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 9 * t));
      voice(o, 0, d, (t) => 140 + 30 * Math.sin(2 * Math.PI * 3 * t), lap, (t) => lerpV(VOW.i, VOW.u, clamp(t / d, 0, 1)), { gain: 0.35, breath: 0.15 });
      noise(o, 0, d, lap, { type: 'bp', f: glide(1800, 700, d), q: 0.9, gain: 0.2, color: 'pink' });
      // and a satisfied "pop!" as it snaps back
      tone(o, d, 0.08, glide(350, 1000, 0.05), E.perc(0.001, 0.025), { h: [1, 0.3], gain: 0.7 });
      return done(warm(o));
    },
  },

  // ── boss: Dona Lagarta → casulo → Borboleta-Rainha ──
  munch: {
    gain: 0.55, vary: 0.04, variants: 2, limit: 2, rev: 0.12, lazy: true,
    render: () => {
      const o = buf(1.7);
      let t = 0;
      for (let k = 0; k < 5; k++) {
        const big = k === 0 || k === 3;
        // jaw "nom" + crunch
        voice(o, t, 0.12, glide(big ? 150 : 175, 120, 0.1), E.hump(0.12, 0.2, 1), (x) => lerpV(VOW.a, VOW.u, clamp(x / 0.08, 0, 1)), { gain: big ? 0.7 : 0.5, breath: 0.1 });
        tone(o, t, 0.1, settle(190, 85, 0.02), E.perc(0.001, 0.03), { gain: big ? 0.7 : 0.45 });
        grains(o, t + 0.01, 0.09, big ? 14 : 8, big ? 0.75 : 0.5, 800, 3200);
        t += 0.24 + Math.random() * 0.04;
      }
      // "mmm!"
      voice(o, t, 0.2, glide(190, 230, 0.18), E.hump(0.2, 0.5), VOW.u, { gain: 0.35 });
      return done(warm(o), 1.1);
    },
  },
  cocoon: {
    heavy: true, gain: 0.5, rev: 0.35, limit: 1, lazy: true,
    render: () => {
      const o = buf(1.7);
      // hardening: a soft rising harp line, then a shimmering crystal chord
      [62, 66, 69, 73, 74, 78].forEach((m, i) => note(o, 0.1 + i * 0.17, 'harp', m, 0.3 + i * 0.04));
      note(o, 1.1, 'vibes', 69, 0.5);
      note(o, 1.1, 'vibes', 74, 0.4);
      note(o, 1.12, 'celesta', 81, 0.45);
      note(o, 1.14, 'celesta', 86, 0.3);
      tone(o, 0, 1.3, (t) => 220 * (1 + 0.004 * Math.sin(2 * Math.PI * 5 * t)), E.ar(0.3, 0.4, 1.3), { gain: 0.12, h: [1, 0.3] });
      // the silk winds round and round, faster and tighter
      let ph = 0;
      const whirl: Env = (t) => {
        ph += (6 + 14 * clamp(t / 1.1, 0, 1)) / SR;
        return E.ar(0.15, 0.25, 1.2)(t) * (0.45 + 0.55 * Math.pow(Math.abs(Math.sin(Math.PI * ph)), 2));
      };
      noise(o, 0, 1.2, whirl, { type: 'bp', f: (t) => 1300 + 900 * clamp(t / 1.1, 0, 1), q: 1.2, gain: 0.5 });
      noise(o, 1.1, 0.4, E.perc(0.005, 0.1), { type: 'bp', f: 2200, q: 1, gain: 0.15 });
      return done(warm(o));
    },
  },
  cocoon_hatch: {
    heavy: true, gain: 0.6, rev: 0.4, limit: 1, lazy: true,
    render: () => {
      const o = buf(2.4);
      // cracks: small, then wider, then it opens
      [0, 0.22, 0.38, 0.5, 0.58].forEach((t, i) => {
        noise(o, t, 0.05, E.perc(0.0005, 0.01 + i * 0.002), { type: 'bp', f: 1400 + Math.random() * 900, q: 1, gain: 0.5 + i * 0.1 });
        tone(o, t, 0.08, settle(220 - i * 15, 100, 0.02), E.perc(0.001, 0.025), { gain: 0.3 + i * 0.05 });
        grains(o, t, 0.05, 4 + i, 0.35, 900, 2900);
      });
      // bloom: a harp glissando up the D pentatonic into a warm chord (strings + "ooh" choir)
      [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86].forEach((m, i) => note(o, 0.62 + i * 0.035, 'harp', m, 0.35 + i * 0.03));
      for (const m of [62, 66, 69, 74]) held(o, 0.62, 'strings', m, 0.22, 1.7, 0.7);
      for (const m of [69, 74, 78]) held(o, 0.66, 'choir', m, 0.22, 1.6, 0.7);
      note(o, 1.0, 'celesta', 86, 0.4);
      note(o, 1.0, 'celesta', 81, 0.35);
      tone(o, 0.6, 0.12, glide(300, 900, 0.08), E.perc(0.001, 0.04), { gain: 0.5 });
      return stereoW(o, (d) => {
        noise(d, 0.6, 1.0, E.hump(1.0, 0.25), { type: 'bp', f: glide(700, 2600, 0.8), q: 0.8, gain: 0.16 });
        twinkle(d, 1.0, 0.9, 6, 0.25);
      });
    },
  },
  butterfly_flap: {
    gain: 0.4, vary: 0.05, variants: 2, limit: 2, rev: 0.2, lazy: true,
    render: () => {
      const o = buf(1.0);
      // four slow wingbeats: a soft downstroke "fwmp" and a lighter upstroke
      for (let k = 0; k < 4; k++) {
        const t = k * 0.25;
        noise(o, t, 0.16, E.hump(0.16, 0.35, 1.4), { type: 'bp', f: glide(500, 900, 0.16), q: 0.8, gain: 0.8, color: 'pink' });
        noise(o, t, 0.16, E.hump(0.16, 0.35, 1.4), { type: 'lp', f: 260, gain: 0.35, color: 'brown' });
        noise(o, t + 0.13, 0.1, E.hump(0.1, 0.5), { type: 'bp', f: 1300, q: 0.8, gain: 0.25, color: 'pink' });
      }
      return done(warm(o));
    },
  },
  butterfly_pollen: {
    gain: 0.4, vary: 0.02, variants: 2, limit: 3, rev: 0.4, lazy: true,
    render: () => {
      const o = buf(1.2);
      twinkle(o, 0, 0.55, 9, 0.6, 76, 90);
      noise(o, 0, 0.6, E.hump(0.6, 0.25), { type: 'bp', f: 3000, q: 0.6, gain: 0.06 });
      return done(warm(o));
    },
  },
  lagarta_laugh: {
    gain: 0.5, vary: 0.02, variants: 1, limit: 1, rev: 0.25, lazy: true,
    render: () => {
      const o = buf(1.3);
      // "nhé-hé-hé-hé… hmmm!": giggles sliding down her chromatic crawl, then a greedy wobble
      [64, 63, 62, 61].forEach((m, i) => {
        const t = i * 0.13;
        voice(o, t, 0.1, (x) => mtof(m) * (1 + 0.04 * Math.exp(-x / 0.02)), E.hump(0.1, 0.25, 1), VOW.e, { gain: 0.7 });
        held(o, t, 'bclar', m - 12, 0.4, 0.1, 0.03);
      });
      voice(o, 0.56, 0.5, (x) => mtof(57) * (1 + 0.025 * Math.sin(2 * Math.PI * 6.5 * x)) * (1 + 0.06 * Math.exp(-x / 0.05)), E.ar(0.03, 0.2, 0.5), (x) => lerpV(VOW.a, VOW.u, clamp(x / 0.35, 0, 1)), { gain: 0.75, breath: 0.05 });
      held(o, 0.56, 'bclar', 45, 0.45, 0.5, 0.2);
      return done(warm(o));
    },
  },

  // ── story / scene ──
  bird_morning: {
    heavy: true, gain: 0.34, rev: 0.45, variants: 1, limit: 2, lazy: true,
    render: () => {
      const L = buf(2.3);
      const R = buf(2.3);
      const call = (o: Float32Array, at0: number, kind: number, g: number): void => {
        if (kind === 0) {
          // "fee-bee": two clear whistled notes, the second lower
          tone(o, at0, 0.22, (t) => 2100 * (1 - (0.06 * t) / 0.22), E.ar(0.02, 0.08, 0.22), { gain: 0.6 * g });
          tone(o, at0 + 0.28, 0.26, (t) => 1650 * (1 + 0.03 * Math.sin(2 * Math.PI * 18 * t)), E.ar(0.02, 0.1, 0.26), { gain: 0.55 * g });
        } else if (kind === 1) {
          // a little warbling trill
          tone(o, at0, 0.45, (t) => 1800 + 350 * Math.sin(2 * Math.PI * 14 * t) - 400 * t, (t) => E.ar(0.03, 0.12, 0.45)(t) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 14 * t + 1)), { gain: 0.45 * g });
        } else {
          // "tchip-tchip"
          for (let k = 0; k < 2; k++) tone(o, at0 + k * 0.12, 0.07, glide(1500, 2300, 0.06), E.hump(0.07, 0.4), { gain: 0.5 * g });
        }
      };
      // one bird on the left, another answers from the right, then the first again
      const ka = Math.floor(Math.random() * 3);
      const kb = (ka + 1 + Math.floor(Math.random() * 2)) % 3;
      call(L, 0.05, ka, 1);
      call(R, 0.07, ka, 0.35);
      call(R, 0.75, kb, 1);
      call(L, 0.77, kb, 0.3);
      if (Math.random() < 0.7) {
        call(L, 1.5, ka, 0.8);
        call(R, 1.52, ka, 0.28);
      }
      return done2(L, R);
    },
  },
  branch_rustle: {
    gain: 0.4, vary: 0.06, variants: 3, limit: 2, rev: 0.2, lazy: true,
    render: () => {
      const o = buf(0.9);
      const sw = 5 + Math.random() * 2;
      const sway: Env = (t) => E.hump(0.8, 0.35, 1)(t) * (0.5 + 0.5 * Math.abs(Math.sin(2 * Math.PI * (sw + 3 * t) * t)));
      noise(o, 0, 0.8, sway, { type: 'bp', f: 2000 + Math.random() * 400, q: 0.6, gain: 0.5 });
      grains(o, 0, 0.75, 30, 0.35, 1200, 3400, 1);
      // the branch's soft woody creak
      const creak = 170 + Math.random() * 30;
      tone(o, 0.15, 0.3, glide(creak, creak * 0.92, 0.3), E.hump(0.3, 0.5), { wave: 'tri', lp: 900, gain: 0.12 });
      return done(warm(o));
    },
  },
  veil_find: {
    heavy: true, gain: 0.5, rev: 0.5, limit: 1, lazy: true,
    render: () => {
      const o = buf(2.6);
      // the head of "Valsa de Cravo e Canela" on the music box (F#–E–C#, in the orchard's D)
      note(o, 0, 'mbox', 78, 0.8);
      note(o, 0.42, 'mbox', 76, 0.6);
      note(o, 0.6, 'mbox', 85, 0.85);
      note(o, 0.61, 'mbox', 81, 0.3);
      for (const [m, g] of [[50, 0.35], [57, 0.3], [66, 0.25]] as [number, number][]) note(o, 0.6, 'harp', m, g);
      held(o, 0.55, 'strings', 62, 0.18, 1.8, 0.8);
      held(o, 0.55, 'strings', 69, 0.15, 1.8, 0.8);
      return stereoW(o, (d) => twinkle(d, 0.75, 0.8, 5, 0.22, 81, 90));
    },
  },

  // ───────────────────────────── World 3 — "Lago de Chocolate" ─────────────────────────────
  // Thick, round, gloopy: chocolate is viscous, so splashes are low "blorp"s, never hissy.

  splash: {
    gain: 0.48, vary: 0.07, variants: 3, limit: 4, rev: 0.12, lazy: true,
    render: () => {
      const o = buf(0.7);
      // a thick "bloop": a falling bubble tone + a wet low body
      const f = 260 + Math.random() * 60;
      tone(o, 0, 0.18, (t) => f * (1 + 2.2 * Math.exp(-t / 0.03)), E.perc(0.002, 0.06), { gain: 0.5 });
      tone(o, 0.0, 0.25, settle(140, 70, 0.05), E.perc(0.002, 0.08), { gain: 0.55 });
      noise(o, 0, 0.45, E.perc(0.004, 0.12), { type: 'lp', f: glide(1800, 500, 0.4), gain: 0.5, color: 'pink' });
      // droplets falling back
      for (let k = 0; k < 6; k++) { const t = 0.12 + Math.random() * 0.4; const g = 380 + Math.random() * 300; tone(o, t, 0.06, (x) => g * (1 + 1.5 * Math.exp(-x / 0.012)), E.perc(0.001, 0.02), { gain: 0.2 + Math.random() * 0.15 }); }
      return done(warm(o, 4200));
    },
  },
  boia_place: {
    gain: 0.45, vary: 0.04, variants: 2, limit: 3, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.8);
      // the rosquinha plops in and bobs: bloop + a squishy rubber wobble
      tone(o, 0, 0.16, (t) => 300 * (1 + 1.8 * Math.exp(-t / 0.025)), E.perc(0.002, 0.05), { gain: 0.55 });
      const wob: Fn = (t) => 190 * (1 + 0.18 * Math.exp(-t / 0.25) * Math.sin(2 * Math.PI * 6 * t));
      tone(o, 0.06, 0.6, wob, E.perc(0.01, 0.2), { h: [1, 0.4, 0.15], lp: 1500, gain: 0.45 });
      noise(o, 0, 0.3, E.perc(0.003, 0.08), { type: 'lp', f: 900, gain: 0.35, color: 'pink' });
      note(o, 0.08, 'marimba', 72 + [0, 4, 7][Math.floor(Math.random() * 3)], 0.25);
      return done(warm(o, 4000));
    },
  },
  churro_shoot: {
    gain: 0.42, vary: 0.06, variants: 3, limit: 5, lazy: true,
    render: () => {
      const o = buf(0.45);
      // a springy "thwip" from the paper sleeve + sugar dust
      tone(o, 0, 0.12, glide(180, 520, 0.08), E.perc(0.002, 0.05), { wave: 'tri', lp: 1800, gain: 0.55 });
      noise(o, 0, 0.18, E.perc(0.002, 0.05), { type: 'bp', f: glide(900, 2200, 0.12), q: 1.2, gain: 0.6, color: 'pink' });
      tone(o, 0.01, 0.08, settle(130, 70, 0.02), E.perc(0.001, 0.03), { gain: 0.5 });
      grains(o, 0.04, 0.25, 10, 0.25, 1500, 3500, 1.4);
      return done(warm(o, 4600));
    },
  },
  churro_hit: {
    gain: 0.38, vary: 0.07, variants: 3, limit: 6, lazy: true,
    render: () => {
      const o = buf(0.3);
      // crunchy fried-dough bonk
      tone(o, 0, 0.1, settle(260, 120, 0.02), E.perc(0.001, 0.03), { gain: 0.6, h: [1, 0.3] });
      noise(o, 0, 0.06, E.perc(0.0006, 0.012), { type: 'bp', f: 1400, q: 0.9, gain: 0.7, color: 'pink' });
      grains(o, 0.01, 0.12, 9, 0.5, 900, 2800, 1.6);
      return done(warm(o), 1.1);
    },
  },
  vespa_buzz: {
    gain: 0.3, vary: 0.05, variants: 2, limit: 2, rev: 0.1, lazy: true,
    render: () => {
      const o = buf(1.3);
      // a buzzy flyby (filtered saw with wing tremolo), passing from far to near
      const f0 = 185 + Math.random() * 20;
      const env: Env = (t) => E.hump(1.2, 0.55, 1.2)(t) * (0.75 + 0.25 * Math.sin(2 * Math.PI * 28 * t));
      tone(o, 0, 1.2, (t) => f0 * (1 + 0.04 * Math.sin(2 * Math.PI * 3 * t)) * (t > 0.66 ? 0.94 : 1), env, { wave: 'saw', lp: 1300, gain: 0.5 });
      tone(o, 0, 1.2, (t) => f0 * 2.01, env, { wave: 'saw', lp: 1700, gain: 0.18 });
      noise(o, 0, 1.2, env, { type: 'bp', f: 700, q: 2, gain: 0.15 });
      return done(warm(o, 3000));
    },
  },
  bombom_boom: {
    heavy: true, gain: 0.6, vary: 0.04, variants: 2, limit: 2, rev: 0.25, lazy: true,
    render: () => {
      const o = buf(1.4);
      // fuse fizz → POP of foil → round chocolate boom + a sly "ta-dá" on the marimba
      noise(o, 0, 0.14, E.ar(0.01, 0.03, 0.14), { type: 'bp', f: 1800, q: 1, gain: 0.25 });
      tone(o, 0.14, 0.5, settle(110, 42, 0.08), E.perc(0.002, 0.2), { gain: 0.95 });
      noise(o, 0.14, 0.9, E.perc(0.002, 0.25), { type: 'lp', f: glide(2600, 300, 0.6), gain: 0.85, color: 'pink' });
      partials(o, 0.14, 520, [[1, 1, 0.05], [2.41, 0.6, 0.04], [3.93, 0.4, 0.03]], 0.35);
      grains(o, 0.2, 0.7, 24, 0.4, 900, 3200, 1.6);
      note(o, 0.55, 'marimba', 67, 0.35); note(o, 0.68, 'marimba', 72, 0.45);
      return done(warm(o, 4200), 1.3);
    },
  },
  cannon_fire: {
    heavy: true, gain: 0.55, vary: 0.05, variants: 2, limit: 2, rev: 0.25, lazy: true,
    render: () => {
      const o = buf(1.0);
      // a round "BOOMF" (it's a chocolate cannon: plush, not sharp) + a little whistle as the ball flies
      tone(o, 0, 0.6, settle(95, 38, 0.1), E.perc(0.003, 0.22), { gain: 1 });
      noise(o, 0, 0.7, E.perc(0.003, 0.18), { type: 'lp', f: glide(2200, 250, 0.5), gain: 0.9, color: 'brown' });
      noise(o, 0, 0.08, E.perc(0.001, 0.02), { type: 'bp', f: 900, q: 0.8, gain: 0.5, color: 'pink' });
      tone(o, 0.1, 0.5, glide(900, 600, 0.5), E.hump(0.5, 0.3), { gain: 0.12, lp: 1600 });
      return done(warm(o, 3800), 1.4);
    },
  },
  cannon_hit: {
    gain: 0.5, vary: 0.06, variants: 3, limit: 3, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.6);
      tone(o, 0, 0.3, settle(170, 60, 0.04), E.perc(0.002, 0.1), { gain: 0.9 });
      noise(o, 0, 0.35, E.perc(0.002, 0.09), { type: 'lp', f: glide(2400, 500, 0.3), gain: 0.7, color: 'pink' });
      grains(o, 0.02, 0.3, 16, 0.4, 800, 2800, 1.5);
      return done(warm(o), 1.2);
    },
  },
  ship_sink: {
    heavy: true, gain: 0.5, rev: 0.3, limit: 1, lazy: true,
    render: () => {
      const o = buf(2.6);
      // wood creaks, then glug-glug bubbles going down + a sad descending tuba
      for (let k = 0; k < 3; k++) { const c = 150 + Math.random() * 40; tone(o, k * 0.35, 0.4, glide(c, c * 0.85, 0.4), E.hump(0.4, 0.5), { wave: 'tri', lp: 900, gain: 0.25 }); }
      for (let k = 0; k < 14; k++) { const t = 0.6 + k * 0.12 + Math.random() * 0.05; const g = 220 + Math.random() * 180 - k * 6; tone(o, t, 0.09, (x) => g * (1 + 1.6 * Math.exp(-x / 0.02)), E.perc(0.002, 0.03), { gain: 0.35 * (1 - k / 18) }); }
      noise(o, 0.5, 1.8, E.hump(1.8, 0.3), { type: 'lp', f: 600, gain: 0.35, color: 'brown' });
      note(o, 0.9, 'tuba', 43, 0.5, 0.45); note(o, 1.35, 'tuba', 42, 0.5, 0.45); note(o, 1.8, 'tuba', 41, 0.55, 0.8);
      return done(warm(o, 3600));
    },
  },
  beetle_bump: {
    gain: 0.45, vary: 0.06, variants: 3, limit: 4, lazy: true,
    render: () => {
      const o = buf(0.5);
      // the sugar ball rolls into a sweet: grainy rumble → bonk + a crystal sprinkle
      noise(o, 0, 0.2, E.ar(0.04, 0.05, 0.2), { type: 'bp', f: 600, q: 0.7, gain: 0.4, color: 'pink' });
      tone(o, 0.16, 0.16, settle(220, 110, 0.03), E.perc(0.001, 0.05), { gain: 0.8, h: [1, 0.3] });
      grains(o, 0.17, 0.25, 14, 0.45, 1200, 3200, 1.5);
      note(o, 0.2, 'celesta', 84 + Math.floor(Math.random() * 5), 0.12, 0.3);
      return done(warm(o), 1.1);
    },
  },
  ball_break: {
    gain: 0.5, vary: 0.05, variants: 2, limit: 3, rev: 0.2, lazy: true,
    render: () => {
      const o = buf(0.9);
      // the sugar ball shatters into crystals (warm celesta sparkles, not glass)
      tone(o, 0, 0.12, settle(300, 140, 0.03), E.perc(0.001, 0.04), { gain: 0.6 });
      noise(o, 0, 0.1, E.perc(0.0006, 0.02), { type: 'bp', f: 1600, q: 0.8, gain: 0.7, color: 'pink' });
      grains(o, 0.01, 0.5, 30, 0.5, 1000, 3400, 1.8);
      for (const [t, m] of [[0.05, 84], [0.11, 88], [0.17, 91], [0.24, 86]] as [number, number][]) note(o, t, 'celesta', m, 0.22, 0.4);
      return done(warm(o, 4800));
    },
  },
  nibble: {
    gain: 0.35, vary: 0.08, variants: 3, limit: 3, lazy: true,
    render: () => {
      const o = buf(0.35);
      // tiny "nhac-nhac" of the army ants
      for (let k = 0; k < 3; k++) { const t = k * 0.08; grains(o, t, 0.04, 5, 0.55, 1200, 3000, 1); tone(o, t, 0.04, settle(500, 300, 0.01), E.perc(0.001, 0.012), { gain: 0.3 }); }
      return done(warm(o));
    },
  },
  ram_bump: {
    gain: 0.5, vary: 0.05, variants: 2, limit: 3, rev: 0.12, lazy: true,
    render: () => {
      const o = buf(0.6);
      // cookie boat thuds into a sweet: hollow biscuit "tunk" + splash
      partials(o, 0, 160, [[1, 1, 0.12], [1.6, 0.5, 0.08], [2.3, 0.3, 0.05]], 0.7);
      tone(o, 0, 0.2, settle(120, 60, 0.04), E.perc(0.002, 0.07), { gain: 0.8 });
      noise(o, 0.02, 0.4, E.perc(0.004, 0.1), { type: 'lp', f: glide(1500, 400, 0.3), gain: 0.4, color: 'pink' });
      return done(warm(o, 3800), 1.1);
    },
  },
  spoon_slam: {
    heavy: true, gain: 0.62, vary: 0.03, variants: 2, limit: 1, rev: 0.35, lazy: true,
    render: () => {
      const o = buf(1.8);
      // grandma's wooden spoon: a huge woody WHACK, the board rings, then a proud little fanfare
      partials(o, 0, 120, [[1, 1, 0.3], [2.32, 0.6, 0.2], [3.7, 0.35, 0.12], [5.1, 0.2, 0.08]], 0.9);
      tone(o, 0, 0.6, settle(90, 40, 0.08), E.perc(0.002, 0.25), { gain: 1 });
      noise(o, 0, 0.5, E.perc(0.002, 0.12), { type: 'lp', f: glide(2600, 350, 0.4), gain: 0.9, color: 'pink' });
      for (let k = 0; k < 10; k++) { const t = 0.15 + Math.random() * 0.5; const g = 300 + Math.random() * 250; tone(o, t, 0.07, (x) => g * (1 + 1.4 * Math.exp(-x / 0.015)), E.perc(0.001, 0.025), { gain: 0.18 }); }
      for (const [t, m, g] of [[0.55, 67, 0.4], [0.7, 72, 0.45], [0.85, 76, 0.5], [1.0, 79, 0.55]] as [number, number, number][]) note(o, t, 'brass', m, g, 0.35);
      note(o, 1.0, 'brass', 72, 0.35, 0.6);
      return done(warm(o, 4200), 1.2);
    },
  },
  choc_bubble: {
    gain: 0.25, vary: 0.1, variants: 3, limit: 2, rev: 0.2, lazy: true,
    render: () => {
      const o = buf(0.5);
      // a lazy chocolate bubble pops ("blup")
      const f = 180 + Math.random() * 80;
      tone(o, 0, 0.2, (t) => f * (1 + 1.2 * Math.min(1, t / 0.12)), E.hump(0.2, 0.7, 1), { gain: 0.5 });
      tone(o, 0.18, 0.06, settle(f * 3, f * 2, 0.01), E.perc(0.001, 0.02), { gain: 0.25 });
      return done(warm(o, 3000));
    },
  },

  // ───────────────────────────── World 4 — "Bosque de Algodão-Doce" (night) ─────────────────────────────
  // Hushed and dreamy: celesta, music box, soft breathy noises — nothing wakes the baby.

  star_shoot: {
    gain: 0.36, vary: 0.05, variants: 3, limit: 5, rev: 0.25, lazy: true,
    render: () => {
      const o = buf(0.6);
      // a soft rising "fwiii" + a celesta twinkle
      tone(o, 0, 0.3, glide(500, 1100, 0.25), E.hump(0.3, 0.3), { wave: 'tri', lp: 1800, gain: 0.4 });
      noise(o, 0, 0.3, E.hump(0.3, 0.3), { type: 'bp', f: glide(1200, 2600, 0.3), q: 1.4, gain: 0.3 });
      note(o, 0.05, 'celesta', [84, 88, 91][Math.floor(Math.random() * 3)], 0.4, 0.5);
      return done(warm(o, 4800));
    },
  },
  star_land: {
    gain: 0.4, vary: 0.05, variants: 3, limit: 5, rev: 0.3, lazy: true,
    render: () => {
      const o = buf(0.9);
      tone(o, 0, 0.14, settle(220, 110, 0.03), E.perc(0.001, 0.05), { gain: 0.5 });
      noise(o, 0, 0.12, E.perc(0.001, 0.03), { type: 'bp', f: 1400, q: 0.9, gain: 0.4, color: 'pink' });
      for (const [t, m] of [[0.02, 79], [0.08, 84], [0.15, 88]] as [number, number][]) note(o, t, 'celesta', m, 0.3, 0.6);
      return done(warm(o, 4800));
    },
  },
  yawn: {
    gain: 0.42, vary: 0.04, variants: 2, limit: 2, rev: 0.25, lazy: true,
    render: () => {
      const o = buf(1.4);
      // a big cute meringue yawn "aaaah-mm" falling, then a music-box lullaby fragment
      voice(o, 0, 0.9, (t) => 330 * Math.pow(0.6, t / 0.9) * (1 + 0.02 * Math.sin(2 * Math.PI * 5 * t)), E.hump(0.9, 0.3, 1), (t) => lerpV(VOW.a, VOW.o, clamp(t / 0.8, 0, 1)), { gain: 0.6, breath: 0.25 });
      noise(o, 0, 0.9, E.hump(0.9, 0.35), { type: 'lp', f: 1200, gain: 0.15, color: 'pink' });
      for (const [t, m] of [[0.8, 76], [1.0, 72], [1.2, 69]] as [number, number][]) note(o, t, 'mbox', m, 0.35);
      return done(warm(o, 4200));
    },
  },
  hypno: {
    gain: 0.4, vary: 0.03, variants: 2, limit: 2, rev: 0.35, lazy: true,
    render: () => {
      const o = buf(1.3);
      // a wobbly "uuuuu" spiral: vibrato tone circling + a slow glissando of celesta
      tone(o, 0, 1.2, (t) => 440 * (1 + 0.06 * Math.sin(2 * Math.PI * (6 + t * 6) * t)), E.hump(1.2, 0.3), { h: [1, 0.3, 0.1], lp: 1600, gain: 0.5 });
      tone(o, 0, 1.2, (t) => 660 * (1 + 0.06 * Math.sin(2 * Math.PI * (6 + t * 6) * t + 1)), E.hump(1.2, 0.4), { lp: 1800, gain: 0.25 });
      for (let k = 0; k < 6; k++) note(o, 0.1 + k * 0.14, 'celesta', 84 - k * 2, 0.22, 0.4);
      return done(warm(o, 4200));
    },
  },
  snuff: {
    gain: 0.4, vary: 0.06, variants: 2, limit: 3, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.6);
      // "pff" — the candle goes out, a tiny sad sizzle
      noise(o, 0, 0.3, E.perc(0.01, 0.08), { type: 'bp', f: glide(1600, 600, 0.25), q: 0.8, gain: 0.8, color: 'pink' });
      noise(o, 0.05, 0.45, E.hump(0.45, 0.2), { type: 'lp', f: 800, gain: 0.2, color: 'pink' });
      tone(o, 0.12, 0.3, glide(500, 300, 0.3), E.hump(0.3, 0.2), { wave: 'tri', lp: 1200, gain: 0.18 });
      return done(warm(o, 4200));
    },
  },
  moth_flutter: {
    gain: 0.3, vary: 0.06, variants: 2, limit: 2, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.9);
      // soft dusty wing beats
      for (let k = 0; k < 9; k++) noise(o, k * 0.085, 0.07, E.hump(0.07, 0.4), { type: 'bp', f: 700 + Math.random() * 300, q: 0.9, gain: 0.5 * (0.6 + 0.4 * Math.sin((k / 8) * Math.PI)), color: 'pink' });
      return done(warm(o, 3200));
    },
  },
  web_wrap: {
    gain: 0.38, vary: 0.05, variants: 2, limit: 3, rev: 0.2, lazy: true,
    render: () => {
      const o = buf(0.8);
      // silky zip-zip-zip as the spiderling spins the thread
      for (let k = 0; k < 4; k++) noise(o, k * 0.13, 0.11, E.hump(0.11, 0.6), { type: 'bp', f: glide(1500, 2600, 0.11), q: 2, gain: 0.5 });
      note(o, 0.5, 'celesta', 81, 0.25, 0.4);
      return done(warm(o, 4600));
    },
  },
  spider_drop: {
    gain: 0.34, vary: 0.06, variants: 2, limit: 3, rev: 0.2, lazy: true,
    render: () => {
      const o = buf(0.7);
      // a falling "bwoooop" on a thread + boing of the silk
      tone(o, 0, 0.5, glide(900, 300, 0.45), E.hump(0.5, 0.3), { h: [1, 0.25], lp: 1600, gain: 0.45 });
      tone(o, 0.45, 0.2, (t) => 260 * (1 + 0.1 * Math.exp(-t / 0.05) * Math.sin(2 * Math.PI * 30 * t)), E.perc(0.003, 0.08), { gain: 0.35 });
      return done(warm(o, 3800));
    },
  },
  web_wall: {
    gain: 0.4, vary: 0.04, variants: 2, limit: 2, rev: 0.3, lazy: true,
    render: () => {
      const o = buf(1.0);
      // stretchy strings being strung: plucks in a whole-tone run + silk shimmer
      for (const [t, m] of [[0, 62], [0.1, 64], [0.2, 66], [0.3, 68], [0.4, 70]] as [number, number][]) note(o, t, 'harp', m, 0.35);
      noise(o, 0, 0.7, E.hump(0.7, 0.4), { type: 'bp', f: 2200, q: 1.5, gain: 0.12 });
      return done(warm(o, 4600));
    },
  },
  web_break: {
    gain: 0.4, vary: 0.06, variants: 2, limit: 3, rev: 0.2, lazy: true,
    render: () => {
      const o = buf(0.6);
      for (let k = 0; k < 4; k++) note(o, k * 0.04, 'pizz', 72 - k * 5, 0.35);
      noise(o, 0, 0.2, E.perc(0.001, 0.05), { type: 'bp', f: 1800, q: 1, gain: 0.3 });
      return done(warm(o, 4600));
    },
  },
  moon_on: {
    gain: 0.3, vary: 0.02, variants: 1, limit: 1, rev: 0.5, lazy: true, heavy: true,
    render: () => {
      const o = buf(2.2);
      // the moon peeks out: a soft choir swell + music-box sparkle
      for (const m of [64, 68, 71]) held(o, 0, 'choir', m, 0.28, 1.8, 0.9);
      for (const [t, m] of [[0.3, 83], [0.6, 88], [0.9, 91]] as [number, number][]) note(o, t, 'mbox', m, 0.3);
      return done(warm(o, 4200));
    },
  },
  moon_off: {
    gain: 0.3, vary: 0.02, variants: 1, limit: 1, rev: 0.45, lazy: true,
    render: () => {
      const o = buf(1.6);
      for (const m of [57, 60, 64]) held(o, 0, 'strings', m, 0.25, 1.3, 0.7);
      noise(o, 0, 1.2, E.hump(1.2, 0.3), { type: 'lp', f: 600, gain: 0.25, color: 'brown' });
      return done(warm(o, 3600));
    },
  },
  lua_power: {
    heavy: true, gain: 0.55, rev: 0.5, limit: 1, lazy: true,
    render: () => {
      const o = buf(2.6);
      // the full moon rises: a slow harp glissando into a bright warm chord and a soft "bong"
      for (let k = 0; k < 12; k++) note(o, k * 0.07, 'harp', 55 + k * 2 + (k % 3 === 2 ? 1 : 0), 0.3);
      for (const m of [64, 67, 72, 76]) held(o, 0.9, 'choir', m, 0.3, 1.5, 0.8);
      partials(o, 1.0, 220, [[1, 1, 1.0], [2.01, 0.4, 0.7], [3.02, 0.2, 0.5]], 0.5);
      for (const [t, m] of [[1.0, 88], [1.15, 91], [1.3, 96]] as [number, number][]) note(o, t, 'celesta', m, 0.3, 0.6);
      return done(warm(o, 4600));
    },
  },
  aranha_laugh: {
    gain: 0.45, vary: 0.04, variants: 2, limit: 1, rev: 0.25, lazy: true,
    render: () => {
      const o = buf(1.3);
      // a grandmotherly sly cackle "hi-hi-hi-hiii"
      for (let k = 0; k < 4; k++) { const f0 = 300 + k * 30; voice(o, k * 0.18, k === 3 ? 0.45 : 0.14, (t) => f0 * (1 - t * 0.3), E.hump(k === 3 ? 0.45 : 0.14, 0.3, 1), VOW.i, { gain: 0.55, breath: 0.15 }); }
      note(o, 0.75, 'pizz', 50, 0.4); note(o, 0.95, 'pizz', 49, 0.35);
      return done(warm(o, 4000));
    },
  },
  owl_hoot: {
    gain: 0.25, vary: 0.05, variants: 2, limit: 1, rev: 0.45, lazy: true,
    render: () => {
      const o = buf(1.4);
      // "hu-huuu" far away in the grove
      for (const [t, d, f] of [[0, 0.22, 380], [0.35, 0.6, 360]] as [number, number, number][]) tone(o, t, d, (x) => f * (1 - 0.06 * x / d), E.hump(d, 0.3), { h: [1, 0.15], lp: 900, gain: 0.6 });
      noise(o, 0, 1, E.hump(1, 0.4), { type: 'lp', f: 500, gain: 0.08, color: 'pink' });
      return done(warm(o, 3000));
    },
  },
  // ───────────────────────────── World 5 — "Picos de Sorvete" (icy morning) ─────────────────────────────
  // Crisp and twinkly: glockenspiel, celesta, airy noise, crunchy ice.

  blizzard_wind: {
    gain: 0.34, vary: 0.03, variants: 1, limit: 1, rev: 0.4, lazy: true, heavy: true,
    render: () => {
      const o = buf(3.4);
      // a soft howling gust that sweeps across, with tinkling snow
      noise(o, 0, 3.2, E.hump(3.2, 0.35), { type: 'bp', f: (t) => 500 + 700 * Math.sin(Math.PI * t / 3.2) + 120 * Math.sin(2 * Math.PI * 1.3 * t), q: 1.6, gain: 0.7, color: 'pink' });
      noise(o, 0.2, 2.8, E.hump(2.8, 0.4), { type: 'lp', f: 420, gain: 0.35, color: 'brown' });
      tone(o, 0.4, 2.4, (t) => 300 + 140 * Math.sin(Math.PI * t / 2.4), E.hump(2.4, 0.4), { wave: 'sine', lp: 900, gain: 0.08 });
      twinkle(o, 0.3, 2.6, 8, 0.22, 74, 86);
      return done(warm(o, 4400));
    },
  },
  freeze: {
    gain: 0.38, vary: 0.06, variants: 3, limit: 4, rev: 0.25, lazy: true,
    render: () => {
      const o = buf(0.8);
      // crackling crystals growing: a rising crunchy shimmer + a glassy ping
      grains(o, 0, 0.4, 26, 0.5, 2400, 7000, 1.2);
      noise(o, 0, 0.35, E.hump(0.35, 0.7), { type: 'hp', f: glide(2000, 6000, 0.35), gain: 0.25 });
      note(o, 0.32, 'celesta', [79, 81, 84][Math.floor(Math.random() * 3)], 0.35, 0.6);
      return done(warm(o, 6000));
    },
  },
  thaw: {
    gain: 0.34, vary: 0.06, variants: 2, limit: 3, rev: 0.25, lazy: true,
    render: () => {
      const o = buf(0.8);
      // drip-drip and a little relieved crack
      for (const [t, f] of [[0.05, 1400], [0.22, 1100], [0.4, 1600]] as [number, number][]) tone(o, t, 0.08, glide(f * 0.6, f, 0.04), E.perc(0.002, 0.04), { gain: 0.35 });
      grains(o, 0, 0.18, 8, 0.25, 1500, 4000, 1.5);
      return done(warm(o, 5000));
    },
  },
  ice_shoot: {
    gain: 0.34, vary: 0.06, variants: 3, limit: 5, rev: 0.2, lazy: true,
    render: () => {
      const o = buf(0.5);
      // a frosty "fsshink"
      noise(o, 0, 0.18, E.perc(0.005, 0.06), { type: 'hp', f: 3000, gain: 0.5 });
      tone(o, 0, 0.18, glide(900, 1800, 0.15), E.perc(0.002, 0.06), { wave: 'tri', lp: 3000, gain: 0.25 });
      note(o, 0.02, 'celesta', [79, 81, 84][Math.floor(Math.random() * 3)], 0.3, 0.4);
      return done(warm(o, 6400));
    },
  },
  ice_freeze: {
    gain: 0.4, vary: 0.05, variants: 2, limit: 3, rev: 0.3, lazy: true,
    render: () => {
      const o = buf(0.9);
      // "tchink!": an ant turns to an ice statue — glassy chord + crunch
      noise(o, 0, 0.12, E.perc(0.001, 0.04), { type: 'bp', f: 3500, q: 1, gain: 0.5 });
      for (const m of [76, 79, 83]) note(o, 0.01, 'glock', m, 0.3, 0.7);
      grains(o, 0.05, 0.3, 14, 0.3, 2500, 6500, 1.3);
      return done(warm(o, 6200));
    },
  },
  scoop_drop: {
    gain: 0.45, vary: 0.06, variants: 3, limit: 3, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.7);
      // whistle down + a soft creamy "splut" + a tiny bonk
      tone(o, 0, 0.22, glide(1400, 500, 0.22), E.hump(0.22, 0.3), { wave: 'sine', gain: 0.3 });
      noise(o, 0.22, 0.2, E.perc(0.003, 0.07), { type: 'lp', f: 900, gain: 0.8, color: 'pink' });
      tone(o, 0.22, 0.2, settle(260, 140, 0.04), E.perc(0.002, 0.08), { gain: 0.5 });
      note(o, 0.3, 'marimba', 72, 0.3);
      return done(warm(o, 4200));
    },
  },
  skate: {
    gain: 0.26, vary: 0.08, variants: 3, limit: 3, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.55);
      // blade on ice: a gliding "shhhk"
      noise(o, 0, 0.45, E.hump(0.45, 0.25), { type: 'bp', f: glide(2600, 1700, 0.45), q: 2.2, gain: 0.6 });
      noise(o, 0.38, 0.08, E.perc(0.002, 0.03), { type: 'hp', f: 4000, gain: 0.3 });
      return done(warm(o, 7000));
    },
  },
  flea_hop: {
    gain: 0.3, vary: 0.08, variants: 3, limit: 3, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.5);
      // a tiny springy "pwoing!"
      tone(o, 0, 0.3, (t) => 600 + 1600 * t + 120 * Math.sin(2 * Math.PI * 22 * t) * Math.exp(-t / 0.1), E.perc(0.002, 0.12), { wave: 'tri', lp: 3000, gain: 0.45 });
      click(o, 0, 3000, 0.3);
      return done(warm(o, 5200));
    },
  },
  steam_puff: {
    gain: 0.3, vary: 0.06, variants: 2, limit: 3, rev: 0.2, lazy: true,
    render: () => {
      const o = buf(0.8);
      // a cozy warm "fffhh" + a bubbly blub
      noise(o, 0, 0.5, E.hump(0.5, 0.2), { type: 'bp', f: glide(900, 1800, 0.5), q: 0.7, gain: 0.55, color: 'pink' });
      for (const t of [0.08, 0.2]) tone(o, t, 0.08, glide(300, 600, 0.06), E.perc(0.003, 0.04), { gain: 0.25 });
      return done(warm(o, 4200));
    },
  },
  barao_blow: {
    gain: 0.45, vary: 0.04, variants: 2, limit: 1, rev: 0.35, lazy: true,
    render: () => {
      const o = buf(1.4);
      // a snooty "hmph" then an icy breath "fhuuuuu" with crystals
      voice(o, 0, 0.2, (t) => 170 * (1 - t), E.hump(0.2, 0.3, 1), VOW.o, { gain: 0.45, breath: 0.3 });
      noise(o, 0.2, 1.0, E.hump(1.0, 0.25), { type: 'bp', f: glide(1500, 3200, 1.0), q: 1.2, gain: 0.6 });
      grains(o, 0.4, 0.8, 20, 0.35, 3000, 7000, 1.3);
      note(o, 1.0, 'glock', 79, 0.35, 0.6);
      return done(warm(o, 5600));
    },
  },
  barao_laugh: {
    gain: 0.45, vary: 0.04, variants: 2, limit: 1, rev: 0.25, lazy: true,
    render: () => {
      const o = buf(1.3);
      // an aristocratic "ho-ho-ho!"
      for (let k = 0; k < 3; k++) voice(o, k * 0.22, k === 2 ? 0.4 : 0.15, (t) => (200 - k * 10) * (1 - t * 0.2), E.hump(k === 2 ? 0.4 : 0.15, 0.3, 1), VOW.o, { gain: 0.55, breath: 0.1 });
      note(o, 0.8, 'pizz', 52, 0.4); note(o, 0.95, 'pizz', 55, 0.35);
      return done(warm(o, 4000));
    },
  },
  sol_power: {
    heavy: true, gain: 0.55, rev: 0.45, limit: 1, lazy: true,
    render: () => {
      const o = buf(2.6);
      // summer sun bursts out: a bright brass-ish swell, a warm major chord and a sizzle as the ice melts
      for (let k = 0; k < 8; k++) note(o, k * 0.06, 'marimba', 60 + [0, 4, 7, 12, 16, 19, 24, 28][k], 0.3);
      for (const m of [60, 64, 67, 72]) held(o, 0.5, 'strings', m, 0.32, 1.6, 0.8);
      partials(o, 0.55, 262, [[1, 1, 1.2], [2, 0.5, 0.8], [3, 0.3, 0.6], [4, 0.15, 0.4]], 0.4);
      noise(o, 0.7, 1.4, E.hump(1.4, 0.3), { type: 'hp', f: 3000, gain: 0.18 });
      for (const [t, m] of [[1.0, 79], [1.15, 84], [1.3, 88]] as [number, number][]) note(o, t, 'glock', m, 0.25, 0.6);
      return done(warm(o, 5200));
    },
  },
  // ───────────────────────────── World 6 — "Vulcão de Caramelo" (hot, bubbly) ─────────────────────────────
  // Warm and round: marimba, low bubbles, soft crackles — the volcano rumbles but never booms harshly.

  rumble: {
    gain: 0.5, vary: 0.04, variants: 1, limit: 1, rev: 0.3, lazy: true,
    render: () => {
      const o = buf(1.8);
      // a deep volcanic grumble with bubbling
      noise(o, 0, 1.7, E.hump(1.7, 0.3), { type: 'lp', f: (t) => 160 + 60 * Math.sin(2 * Math.PI * 3 * t), gain: 0.9, color: 'brown' });
      tone(o, 0, 1.6, (t) => 48 + 6 * Math.sin(2 * Math.PI * 5 * t), E.hump(1.6, 0.35), { gain: 0.5 });
      for (let k = 0; k < 7; k++) tone(o, 0.2 + k * 0.18, 0.1, glide(180, 360, 0.08), E.perc(0.005, 0.05), { gain: 0.25 });
      return done(warm(o, 2400));
    },
  },
  erupt_land: {
    gain: 0.5, vary: 0.06, variants: 2, limit: 4, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.7);
      // a heavy gooey "splorp" with a sizzle
      tone(o, 0, 0.25, settle(320, 110, 0.05), E.perc(0.002, 0.1), { gain: 0.6 });
      noise(o, 0, 0.22, E.perc(0.003, 0.07), { type: 'lp', f: 900, gain: 0.7, color: 'pink' });
      noise(o, 0.08, 0.5, E.hump(0.5, 0.2), { type: 'bp', f: 2000, q: 0.8, gain: 0.15 });
      for (const t of [0.12, 0.24]) tone(o, t, 0.07, glide(260, 520, 0.05), E.perc(0.003, 0.03), { gain: 0.25 });
      return done(warm(o, 3600));
    },
  },
  umbrella_block: {
    gain: 0.42, vary: 0.06, variants: 2, limit: 3, rev: 0.2, lazy: true,
    render: () => {
      const o = buf(0.6);
      // "boing-plop" on the umbrella canopy + a happy marimba
      tone(o, 0, 0.3, (t) => 220 * (1 + 0.25 * Math.exp(-t / 0.06) * Math.sin(2 * Math.PI * 24 * t)), E.perc(0.002, 0.15), { wave: 'tri', lp: 1600, gain: 0.5 });
      noise(o, 0, 0.1, E.perc(0.002, 0.03), { type: 'lp', f: 1200, gain: 0.4, color: 'pink' });
      note(o, 0.08, 'marimba', 76, 0.35); note(o, 0.16, 'marimba', 81, 0.3);
      return done(warm(o, 4200));
    },
  },
  caramel_stick: {
    gain: 0.38, vary: 0.06, variants: 2, limit: 3, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.6);
      // sticky stretching "squelch"
      noise(o, 0, 0.4, E.hump(0.4, 0.3), { type: 'bp', f: glide(700, 300, 0.4), q: 3, gain: 0.6, color: 'pink' });
      tone(o, 0.05, 0.3, glide(300, 180, 0.3), E.hump(0.3, 0.3), { wave: 'tri', lp: 900, gain: 0.3 });
      return done(warm(o, 3200));
    },
  },
  caramel_crack: {
    gain: 0.36, vary: 0.06, variants: 2, limit: 3, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.5);
      // brittle caramel shell cracking
      grains(o, 0, 0.25, 12, 0.5, 900, 3200, 1.5);
      tone(o, 0, 0.1, settle(600, 300, 0.02), E.perc(0.001, 0.04), { gain: 0.3 });
      return done(warm(o, 4000));
    },
  },
  quindim_burst: {
    gain: 0.4, vary: 0.04, variants: 1, limit: 2, rev: 0.3, lazy: true,
    render: () => {
      const o = buf(0.9);
      // a wobbly jelly "blub" then two golden coin-ish marimba notes
      tone(o, 0, 0.3, (t) => 300 * (1 + 0.15 * Math.sin(2 * Math.PI * 14 * t)), E.hump(0.3, 0.3), { wave: 'tri', lp: 1400, gain: 0.4 });
      for (const [t, m] of [[0.2, 79], [0.32, 84], [0.44, 88]] as [number, number][]) note(o, t, 'marimba', m, 0.32);
      return done(warm(o, 4200));
    },
  },
  fire_shoot: {
    gain: 0.34, vary: 0.06, variants: 2, limit: 5, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.45);
      // a little spicy "fwoosh-pt"
      noise(o, 0, 0.3, E.hump(0.3, 0.2), { type: 'bp', f: glide(500, 1400, 0.3), q: 0.9, gain: 0.6, color: 'pink' });
      tone(o, 0, 0.12, settle(400, 200, 0.03), E.perc(0.002, 0.05), { gain: 0.3 });
      return done(warm(o, 3800));
    },
  },
  fire_boom: {
    gain: 0.4, vary: 0.06, variants: 2, limit: 4, rev: 0.2, lazy: true,
    render: () => {
      const o = buf(0.6);
      // a small warm "puff-pop" with crackles
      noise(o, 0, 0.2, E.perc(0.002, 0.07), { type: 'lp', f: 1100, gain: 0.7, color: 'pink' });
      tone(o, 0, 0.18, settle(220, 90, 0.04), E.perc(0.002, 0.08), { gain: 0.5 });
      grains(o, 0.05, 0.35, 10, 0.3, 800, 2600, 1.5);
      return done(warm(o, 3600));
    },
  },
  prick: {
    gain: 0.36, vary: 0.08, variants: 2, limit: 3, rev: 0.1, lazy: true,
    render: () => {
      const o = buf(0.45);
      // "ai!" — a tiny squeaky ouch + crunchy peanut
      voice(o, 0.02, 0.16, (t) => 520 * (1 - t * 1.5), E.hump(0.16, 0.2, 1), VOW.a, { gain: 0.45, breath: 0.1 });
      grains(o, 0, 0.1, 5, 0.3, 800, 2200, 1.5);
      return done(warm(o, 4000));
    },
  },
  tatu_bump: {
    gain: 0.42, vary: 0.06, variants: 2, limit: 3, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.6);
      // a hollow "tok" of the shell + uncurling clicks
      tone(o, 0, 0.12, settle(300, 220, 0.02), E.perc(0.001, 0.05), { h: [1, 0.4, 0.2], gain: 0.6 });
      noise(o, 0, 0.06, E.perc(0.001, 0.02), { type: 'bp', f: 1400, q: 1.2, gain: 0.3 });
      for (let k = 0; k < 4; k++) note(o, 0.15 + k * 0.06, 'marimba', 62 + k * 3, 0.25);
      return done(warm(o, 4000));
    },
  },
  chew: {
    gain: 0.36, vary: 0.08, variants: 2, limit: 3, rev: 0.1, lazy: true,
    render: () => {
      const o = buf(0.8);
      // nom-nom-nom crunchy gnawing
      for (let k = 0; k < 5; k++) { grains(o, k * 0.14, 0.08, 5, 0.45, 600, 2000, 1.5); tone(o, k * 0.14, 0.06, settle(260, 180, 0.02), E.perc(0.002, 0.03), { gain: 0.25 }); }
      return done(warm(o, 3600));
    },
  },
  ember_burst: {
    gain: 0.4, vary: 0.06, variants: 2, limit: 3, rev: 0.2, lazy: true,
    render: () => {
      const o = buf(0.7);
      // a soft fiery "fff-pop" with sparks
      noise(o, 0, 0.3, E.hump(0.3, 0.15), { type: 'bp', f: glide(400, 1200, 0.3), q: 0.8, gain: 0.6, color: 'pink' });
      grains(o, 0.1, 0.45, 16, 0.35, 900, 2800, 1.4);
      tone(o, 0, 0.15, settle(180, 90, 0.04), E.perc(0.002, 0.06), { gain: 0.4 });
      return done(warm(o, 3800));
    },
  },
  sting: {
    gain: 0.45, vary: 0.04, variants: 2, limit: 2, rev: 0.2, lazy: true,
    render: () => {
      const o = buf(0.8);
      // a whippy "fwip" of the tail + sticky splat
      noise(o, 0, 0.18, E.hump(0.18, 0.3), { type: 'bp', f: glide(600, 1800, 0.18), q: 1.4, gain: 0.6 });
      tone(o, 0.18, 0.2, settle(260, 120, 0.04), E.perc(0.002, 0.08), { gain: 0.5 });
      noise(o, 0.2, 0.3, E.hump(0.3, 0.2), { type: 'bp', f: glide(700, 300, 0.3), q: 3, gain: 0.4, color: 'pink' });
      return done(warm(o, 3600));
    },
  },
  scuttle: {
    gain: 0.36, vary: 0.06, variants: 2, limit: 2, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.6);
      // many little feet clicking sideways
      for (let k = 0; k < 9; k++) noise(o, k * 0.055, 0.03, E.perc(0.001, 0.012), { type: 'bp', f: 900 + (k % 3) * 200, q: 1.4, gain: 0.6 });
      return done(warm(o, 3600));
    },
  },
  escorpiao_laugh: {
    gain: 0.45, vary: 0.04, variants: 1, limit: 1, rev: 0.25, lazy: true,
    render: () => {
      const o = buf(1.3);
      // a gruff military "har-har-HAR!"
      for (let k = 0; k < 3; k++) voice(o, k * 0.24, k === 2 ? 0.42 : 0.16, (t) => (130 + k * 12) * (1 - t * 0.2), E.hump(k === 2 ? 0.42 : 0.16, 0.3, 1), VOW.a, { gain: 0.6, growl: 0.3, breath: 0.1 });
      note(o, 0.85, 'pizz', 45, 0.4); note(o, 1.0, 'pizz', 50, 0.35);
      return done(warm(o, 3600));
    },
  },
  chuva_power: {
    heavy: true, gain: 0.5, rev: 0.45, limit: 1, lazy: true,
    render: () => {
      const o = buf(2.8);
      // a cheerful raincloud: soft rain hiss, pattering marimba drops and a happy major chord
      noise(o, 0.3, 2.3, E.hump(2.3, 0.25), { type: 'bp', f: 1600, q: 0.6, gain: 0.25, color: 'pink' });
      for (let k = 0; k < 18; k++) note(o, 0.4 + k * 0.11 + Math.random() * 0.04, 'marimba', [72, 76, 79, 84, 81, 77][k % 6], 0.22);
      for (const m of [60, 64, 67, 72]) held(o, 0.5, 'strings', m, 0.26, 1.8, 0.8);
      return done(warm(o, 4400));
    },
  },
  // ───────────────────────────── World 7 — "Vila dos Biscoitos" (sunny village) ─────────────────────────────
  // Crunchy and cheerful: woodblock, marimba, little whistles and cookie crunches.

  disc_throw: {
    gain: 0.34, vary: 0.06, variants: 2, limit: 4, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.4);
      // a little "fwip" of a spinning cookie
      noise(o, 0, 0.25, E.hump(0.25, 0.2), { type: 'bp', f: glide(700, 1500, 0.25), q: 1.2, gain: 0.55, color: 'pink' });
      tone(o, 0, 0.06, settle(500, 300, 0.02), E.perc(0.001, 0.03), { gain: 0.3 });
      return done(warm(o, 4000));
    },
  },
  disc_whoosh: {
    gain: 0.26, vary: 0.06, variants: 1, limit: 3, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.35);
      noise(o, 0, 0.3, E.hump(0.3, 0.5), { type: 'bp', f: glide(1500, 700, 0.3), q: 1.4, gain: 0.5, color: 'pink' });
      return done(warm(o, 3600));
    },
  },
  hole_pop: {
    gain: 0.4, vary: 0.06, variants: 2, limit: 3, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.5);
      // the manhole lid lifts: a hollow "tunk" + a dirt puff + a cheeky squeak
      tone(o, 0, 0.12, settle(260, 180, 0.03), E.perc(0.002, 0.06), { h: [1, 0.5, 0.25], gain: 0.55 });
      noise(o, 0.02, 0.2, E.perc(0.005, 0.08), { type: 'lp', f: 900, gain: 0.4, color: 'brown' });
      tone(o, 0.16, 0.12, glide(700, 1100, 0.1), E.hump(0.12, 0.3), { wave: 'tri', lp: 2000, gain: 0.2 });
      return done(warm(o, 3600));
    },
  },
  hole_clang: {
    gain: 0.42, vary: 0.05, variants: 2, limit: 3, rev: 0.2, lazy: true,
    render: () => {
      const o = buf(0.7);
      // "BONK!" — the ant bumps its head on the wafer lid: a woody knock and a dazed wobble
      tone(o, 0, 0.1, settle(420, 300, 0.02), E.perc(0.001, 0.05), { h: [1, 0.6, 0.3], gain: 0.6 });
      noise(o, 0, 0.05, E.perc(0.001, 0.015), { type: 'bp', f: 1200, q: 1.5, gain: 0.4 });
      tone(o, 0.12, 0.45, (t) => 520 * (1 + 0.08 * Math.sin(2 * Math.PI * 9 * t)), E.hump(0.45, 0.2), { wave: 'tri', lp: 1600, gain: 0.18 });
      return done(warm(o, 3800));
    },
  },
  swallow: {
    gain: 0.4, vary: 0.05, variants: 1, limit: 2, rev: 0.2, lazy: true,
    render: () => {
      const o = buf(0.9);
      // "shluuurp" down the drain
      noise(o, 0, 0.7, E.hump(0.7, 0.3), { type: 'bp', f: glide(1200, 250, 0.7), q: 2.2, gain: 0.6, color: 'pink' });
      tone(o, 0, 0.7, glide(600, 120, 0.7), E.hump(0.7, 0.3), { wave: 'tri', lp: 1200, gain: 0.25 });
      return done(warm(o, 3400));
    },
  },
  fortune: {
    gain: 0.4, vary: 0.04, variants: 2, limit: 2, rev: 0.3, lazy: true,
    render: () => {
      const o = buf(1.0);
      // a crack of the cookie and a little marimba "ta-da"
      grains(o, 0, 0.08, 6, 0.4, 900, 2400, 1.5);
      for (const [t, m] of [[0.1, 72], [0.2, 76], [0.3, 79], [0.45, 84]] as [number, number][]) note(o, t, 'marimba', m, 0.32);
      return done(warm(o, 4200));
    },
  },
  chomp: {
    gain: 0.45, vary: 0.06, variants: 2, limit: 3, rev: 0.1, lazy: true,
    render: () => {
      const o = buf(0.5);
      // a big crunchy "NHAC!"
      tone(o, 0, 0.08, settle(300, 160, 0.02), E.perc(0.001, 0.04), { gain: 0.6 });
      grains(o, 0.01, 0.15, 10, 0.55, 600, 2000, 1.5);
      noise(o, 0, 0.06, E.perc(0.001, 0.02), { type: 'bp', f: 900, q: 1, gain: 0.4 });
      return done(warm(o, 3400));
    },
  },
  lady_flutter: {
    gain: 0.3, vary: 0.06, variants: 2, limit: 2, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.6);
      // the shell clicks open and tiny wings buzz
      tone(o, 0, 0.05, settle(900, 700, 0.01), E.perc(0.001, 0.02), { gain: 0.3 });
      for (let k = 0; k < 14; k++) noise(o, 0.04 + k * 0.03, 0.025, E.hump(0.025, 0.4), { type: 'bp', f: 600, q: 1, gain: 0.35, color: 'pink' });
      return done(warm(o, 3400));
    },
  },
  shell_hide: {
    gain: 0.34, vary: 0.06, variants: 1, limit: 2, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.4);
      // a quick "fwup" into the shell and a hollow tok
      tone(o, 0, 0.15, glide(500, 220, 0.15), E.hump(0.15, 0.3), { wave: 'tri', lp: 1400, gain: 0.35 });
      tone(o, 0.12, 0.08, settle(380, 300, 0.02), E.perc(0.001, 0.04), { h: [1, 0.5], gain: 0.4 });
      return done(warm(o, 3600));
    },
  },
  stomp: {
    gain: 0.5, vary: 0.04, variants: 2, limit: 2, rev: 0.2, lazy: true,
    render: () => {
      const o = buf(0.9);
      // a hundred sneakers stamp at once: thuddy rumble + squeaks
      for (let k = 0; k < 6; k++) tone(o, k * 0.025, 0.2, settle(120, 60, 0.04), E.perc(0.002, 0.1), { gain: 0.35 });
      noise(o, 0, 0.4, E.perc(0.005, 0.15), { type: 'lp', f: 400, gain: 0.6, color: 'brown' });
      for (let k = 0; k < 3; k++) tone(o, 0.15 + k * 0.08, 0.06, glide(1200, 1500, 0.05), E.hump(0.06, 0.4), { wave: 'tri', lp: 2200, gain: 0.12 });
      return done(warm(o, 3000));
    },
  },
  wall_build: {
    gain: 0.36, vary: 0.04, variants: 1, limit: 2, rev: 0.2, lazy: true,
    render: () => {
      const o = buf(0.8);
      // tap-tap-tap of the trowel and bricks stacking
      for (let k = 0; k < 4; k++) { tone(o, k * 0.14, 0.06, settle(700, 500, 0.01), E.perc(0.001, 0.02), { h: [1, 0.4], gain: 0.35 }); note(o, k * 0.14 + 0.05, 'marimba', 60 + k * 2, 0.2); }
      return done(warm(o, 3800));
    },
  },
  centopeia_laugh: {
    gain: 0.45, vary: 0.04, variants: 1, limit: 1, rev: 0.25, lazy: true,
    render: () => {
      const o = buf(1.3);
      // a posh "oh-ho-ho-hooo!"
      for (let k = 0; k < 4; k++) voice(o, k * 0.2, k === 3 ? 0.45 : 0.13, (t) => (380 - k * 25) * (1 + 0.06 * Math.sin(2 * Math.PI * 6 * t)), E.hump(k === 3 ? 0.45 : 0.13, 0.3, 1), VOW.o, { gain: 0.55, breath: 0.15 });
      return done(warm(o, 3800));
    },
  },
  train_power: {
    heavy: true, gain: 0.5, rev: 0.35, limit: 1, lazy: true,
    render: () => {
      const o = buf(2.6);
      // "piuí!" then chugga-chugga across the lane and a happy chord
      for (const [t, f] of [[0, 880], [0.35, 1046]] as [number, number][]) tone(o, t, 0.3, (x) => f * (1 + 0.01 * Math.sin(2 * Math.PI * 6 * x)), E.hump(0.3, 0.2), { h: [1, 0.5, 0.3], lp: 2400, gain: 0.25 });
      for (let k = 0; k < 14; k++) noise(o, 0.7 + k * 0.11, 0.08, E.perc(0.003, 0.05), { type: 'bp', f: k % 2 ? 500 : 800, q: 1, gain: 0.4, color: 'pink' });
      for (const m of [60, 64, 67, 72]) held(o, 1.4, 'strings', m, 0.22, 1.0, 0.6);
      note(o, 1.4, 'marimba', 84, 0.3); note(o, 1.55, 'marimba', 88, 0.3);
      return done(warm(o, 3800));
    },
  },
  // ───────────────────────────── World 8 — "Formigueiro Real" (royal anthill) ─────────────────────────────
  // Grand but cosy: earthy thumps, regal fanfares on brass, harp and bells.

  tunnel_in: {
    gain: 0.36, vary: 0.06, variants: 2, limit: 3, rev: 0.2, lazy: true,
    render: () => {
      const o = buf(0.5);
      // dives in: a soft earthy "fwump" sliding down
      noise(o, 0, 0.35, E.hump(0.35, 0.2), { type: 'lp', f: glide(900, 250, 0.35), gain: 0.7, color: 'brown' });
      tone(o, 0, 0.3, glide(400, 150, 0.3), E.hump(0.3, 0.2), { wave: 'tri', lp: 900, gain: 0.25 });
      return done(warm(o, 3000));
    },
  },
  tunnel_out: {
    gain: 0.36, vary: 0.06, variants: 2, limit: 3, rev: 0.2, lazy: true,
    render: () => {
      const o = buf(0.5);
      // pops out: dirt spray + a rising "boop"
      noise(o, 0, 0.25, E.perc(0.005, 0.1), { type: 'lp', f: 1200, gain: 0.6, color: 'brown' });
      tone(o, 0.04, 0.2, glide(200, 520, 0.18), E.hump(0.2, 0.3), { wave: 'tri', lp: 1400, gain: 0.3 });
      return done(warm(o, 3400));
    },
  },
  glare: {
    gain: 0.4, vary: 0.04, variants: 2, limit: 2, rev: 0.3, lazy: true,
    render: () => {
      const o = buf(0.9);
      // a stern mother-in-law glare: a low "hmm!" and a frozen string stab
      voice(o, 0, 0.3, (t) => 200 * (1 - t * 0.3), E.hump(0.3, 0.3, 1), VOW.o, { gain: 0.45, breath: 0.2 });
      for (const m of [57, 63]) held(o, 0.25, 'strings', m, 0.3, 0.4, 0.3);
      note(o, 0.25, 'pizz', 45, 0.4);
      return done(warm(o, 3600));
    },
  },
  nut_throw: {
    gain: 0.32, vary: 0.06, variants: 2, limit: 4, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.35);
      noise(o, 0, 0.18, E.hump(0.18, 0.3), { type: 'bp', f: glide(600, 1200, 0.18), q: 1, gain: 0.5, color: 'pink' });
      tone(o, 0, 0.05, settle(700, 500, 0.01), E.perc(0.001, 0.02), { h: [1, 0.5], gain: 0.3 });
      return done(warm(o, 3800));
    },
  },
  nut_crack: {
    gain: 0.4, vary: 0.06, variants: 2, limit: 4, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.45);
      // a woody crack and crumbs flying
      tone(o, 0, 0.06, settle(900, 600, 0.01), E.perc(0.001, 0.025), { h: [1, 0.6, 0.3], gain: 0.5 });
      grains(o, 0.01, 0.2, 10, 0.45, 700, 2200, 1.5);
      return done(warm(o, 3600));
    },
  },
  royal_decree: {
    gain: 0.45, vary: 0.02, variants: 1, limit: 1, rev: 0.35, lazy: true,
    render: () => {
      const o = buf(1.4);
      // a short royal fanfare
      for (const [t, m, d] of [[0, 60, 0.18], [0.2, 60, 0.12], [0.34, 64, 0.18], [0.54, 67, 0.6]] as [number, number, number][]) held(o, t, 'brass', m, 0.38, d, 0.15);
      note(o, 0.54, 'timp', 43, 0.6);
      return done(warm(o, 3800));
    },
  },
  rainha_laugh: {
    gain: 0.45, vary: 0.04, variants: 1, limit: 1, rev: 0.3, lazy: true,
    render: () => {
      const o = buf(1.4);
      // a grand, regal "ah-ha-ha-haaa!"
      for (let k = 0; k < 4; k++) voice(o, k * 0.22, k === 3 ? 0.5 : 0.14, (t) => (330 - k * 20) * (1 + 0.04 * Math.sin(2 * Math.PI * 5 * t)), E.hump(k === 3 ? 0.5 : 0.14, 0.3, 1), VOW.a, { gain: 0.55, breath: 0.12 });
      return done(warm(o, 3800));
    },
  },
  wing_buzz: {
    gain: 0.28, vary: 0.06, variants: 1, limit: 2, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.6);
      tone(o, 0, 0.55, (t) => 180 + 20 * Math.sin(2 * Math.PI * 7 * t), E.hump(0.55, 0.3), { wave: 'saw', lp: 900, gain: 0.25 });
      return done(warm(o, 2400));
    },
  },
  rice_power: {
    heavy: true, gain: 0.5, rev: 0.45, limit: 1, lazy: true,
    render: () => {
      const o = buf(2.8);
      // wedding bells and rice raining down
      for (const [t, m] of [[0, 72], [0.25, 76], [0.5, 79], [0.75, 84]] as [number, number][]) held(o, t, 'bell', Math.min(85, m - 12), 0.3, 0.8, 0.6);
      noise(o, 0.4, 2.0, E.hump(2.0, 0.25), { type: 'bp', f: 1800, q: 0.6, gain: 0.2, color: 'pink' });
      grains(o, 0.5, 1.8, 40, 0.3, 1200, 3200, 1.3);
      for (const m of [60, 64, 67, 72]) held(o, 1.0, 'strings', m, 0.24, 1.4, 0.7);
      return done(warm(o, 4200));
    },
  },
  // ── Mundo Secreto I — Fábrica de Chiclete ──
  belt_move: {
    gain: 0.32, vary: 0.05, variants: 1, limit: 1, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.8);
      // the conveyor clunks one step: motor whirr + a ratchet clack
      tone(o, 0, 0.6, glide(70, 110, 0.4), E.hump(0.6, 0.3), { wave: 'saw', lp: 500, gain: 0.3 });
      for (let i = 0; i < 4; i++) tone(o, 0.1 + i * 0.1, 0.04, () => 420 - i * 30, E.perc(0.001, 0.02), { h: [1, 0.5, 0.2], gain: 0.35 });
      noise(o, 0.5, 0.1, E.perc(0.002, 0.04), { type: 'lp', f: 900, gain: 0.5 });
      return done(warm(o, 2600));
    },
  },
  gum_blow: {
    gain: 0.34, vary: 0.06, variants: 1, limit: 3, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.5);
      // blowing a bubble: a soft "fffuu" and a rising rubbery tone
      noise(o, 0, 0.3, E.hump(0.3, 0.4), { type: 'bp', f: 900, q: 1.2, gain: 0.3, color: 'pink' });
      tone(o, 0.05, 0.3, glide(220, 480, 0.28), E.hump(0.3, 0.5), { wave: 'tri', lp: 1200, gain: 0.3 });
      return done(warm(o, 3000));
    },
  },
  bubble_trap: {
    gain: 0.36, vary: 0.06, variants: 1, limit: 3, rev: 0.25, lazy: true,
    render: () => {
      const o = buf(0.6);
      // the ant gets sealed in: a squelchy "bloop" and a wobble
      tone(o, 0, 0.35, (t) => 260 * (1 + 0.25 * Math.sin(2 * Math.PI * 9 * t)) * (1 + t), E.perc(0.01, 0.14), { wave: 'sine', gain: 0.5 });
      tone(o, 0.03, 0.2, glide(600, 300, 0.18), E.perc(0.005, 0.07), { wave: 'tri', lp: 1600, gain: 0.25 });
      return done(warm(o, 2800));
    },
  },
  bubble_pop: {
    gain: 0.36, vary: 0.08, variants: 1, limit: 4, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.3);
      // POP!
      noise(o, 0, 0.06, E.perc(0.001, 0.02), { type: 'bp', f: 1400, q: 1, gain: 0.7 });
      tone(o, 0, 0.12, glide(700, 220, 0.1), E.perc(0.001, 0.04), { wave: 'sine', gain: 0.4 });
      return done(warm(o, 3400));
    },
  },
  gum_splat: {
    gain: 0.34, vary: 0.06, variants: 1, limit: 3, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.4);
      // a wet gum splat
      noise(o, 0, 0.18, E.perc(0.004, 0.06), { type: 'lp', f: 900, gain: 0.6, color: 'brown' });
      tone(o, 0.01, 0.15, glide(300, 140, 0.12), E.perc(0.004, 0.05), { wave: 'sine', gain: 0.35 });
      return done(warm(o, 2600));
    },
  },
  confete_shoot: {
    gain: 0.24, vary: 0.08, variants: 1, limit: 6, rev: 0.1, lazy: true,
    render: () => {
      const o = buf(0.18);
      // a tiny candy "pip"
      tone(o, 0, 0.08, glide(900, 600, 0.06), E.perc(0.001, 0.025), { wave: 'tri', lp: 2400, gain: 0.35 });
      noise(o, 0, 0.03, E.perc(0.001, 0.01), { type: 'bp', f: 1800, q: 1, gain: 0.25 });
      return done(warm(o, 3400));
    },
  },
  pudim_throw: {
    gain: 0.3, vary: 0.06, variants: 1, limit: 4, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.4);
      // a spoon flick: whoosh + wobbly flan
      noise(o, 0, 0.22, E.hump(0.22, 0.4), { type: 'bp', f: glide(500, 1400, 0.2), q: 0.8, gain: 0.35 });
      tone(o, 0.02, 0.25, (t) => 330 * (1 + 0.08 * Math.sin(2 * Math.PI * 14 * t)), E.perc(0.01, 0.1), { wave: 'sine', gain: 0.25 });
      return done(warm(o, 3000));
    },
  },
  pudim_splat: {
    gain: 0.38, vary: 0.06, variants: 1, limit: 4, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.5);
      // SPLAT of pudding + caramel drip
      noise(o, 0, 0.25, E.perc(0.003, 0.09), { type: 'lp', f: 1100, gain: 0.7, color: 'brown' });
      tone(o, 0.01, 0.25, glide(240, 110, 0.2), E.perc(0.004, 0.08), { wave: 'sine', gain: 0.45 });
      tone(o, 0.22, 0.1, glide(900, 1300, 0.08), E.perc(0.002, 0.03), { wave: 'sine', gain: 0.12 });
      return done(warm(o, 2800));
    },
  },
  wind_up: {
    gain: 0.26, vary: 0.06, variants: 1, limit: 2, rev: 0.1, lazy: true,
    render: () => {
      const o = buf(0.9);
      // a clockwork key being wound: click-click-click
      for (let i = 0; i < 8; i++) tone(o, i * 0.1, 0.03, () => 1500 + (i % 2) * 300, E.perc(0.001, 0.012), { h: [1, 0.4], gain: 0.25, lp: 2600 });
      return done(warm(o, 3000));
    },
  },
  forklift: {
    gain: 0.3, vary: 0.05, variants: 1, limit: 2, rev: 0.1, lazy: true,
    render: () => {
      const o = buf(0.8);
      // hydraulic lift: a rising motor hum + beep
      tone(o, 0, 0.6, glide(90, 160, 0.5), E.hump(0.6, 0.4), { wave: 'saw', lp: 600, gain: 0.3 });
      tone(o, 0.5, 0.12, () => 880, E.ar(0.005, 0.02, 0.12), { wave: 'sine', gain: 0.18 });
      return done(warm(o, 2600));
    },
  },
  gaf_hop: {
    gain: 0.45, vary: 0.05, variants: 1, limit: 2, rev: 0.25, lazy: true,
    render: () => {
      const o = buf(1.0);
      // a huge spring jump: boing whoosh + landing thud
      tone(o, 0, 0.4, glide(120, 520, 0.35), E.hump(0.4, 0.2), { wave: 'tri', lp: 1400, gain: 0.4 });
      noise(o, 0.05, 0.35, E.hump(0.35, 0.5), { type: 'bp', f: glide(400, 1200, 0.3), q: 0.8, gain: 0.3 });
      tone(o, 0.7, 0.2, glide(90, 50, 0.15), E.perc(0.002, 0.08), { wave: 'sine', gain: 0.6 });
      noise(o, 0.7, 0.2, E.perc(0.002, 0.07), { type: 'lp', f: 400, gain: 0.5, color: 'brown' });
      return done(warm(o, 2600));
    },
  },
  gaf_lever: {
    heavy: true, gain: 0.45, rev: 0.3, limit: 1, lazy: true,
    render: () => {
      const o = buf(1.6);
      // the big lever: CLUNK, a siren-ish horn and the factory speeding up
      tone(o, 0, 0.12, settle(200, 120, 0.02), E.perc(0.002, 0.05), { h: [1, 0.7, 0.4, 0.2], gain: 0.6 });
      tone(o, 0.15, 1.0, (t) => 300 + 80 * Math.sin(2 * Math.PI * 2 * t), E.hump(1.0, 0.3), { wave: 'saw', lp: 1200, gain: 0.25 });
      tone(o, 0.2, 1.2, glide(60, 140, 1.0), E.hump(1.2, 0.6), { wave: 'saw', lp: 500, gain: 0.3 });
      return done(warm(o, 2800));
    },
  },
  gaf_laugh: {
    gain: 0.4, vary: 0.04, variants: 1, limit: 1, rev: 0.3, lazy: true,
    render: () => {
      const o = buf(1.3);
      // the Doctor's nerdy "heh-heh-heh"
      for (let i = 0; i < 4; i++) voice(o, i * 0.22, 0.16, (t) => 330 - i * 15 + 40 * t, E.hump(0.16, 0.3, 1), VOW.e, { gain: 0.45, breath: 0.25 });
      return done(warm(o, 3400));
    },
  },
  factory_horn: {
    heavy: true, gain: 0.4, rev: 0.4, limit: 1, lazy: true,
    render: () => {
      const o = buf(1.8);
      // the factory whistle: two-tone steam horn
      for (const f of [233, 294]) tone(o, 0, 1.4, (t) => f * (1 + 0.004 * Math.sin(2 * Math.PI * 5 * t)), E.ar(0.08, 0.4, 1.4), { wave: 'saw', lp: 1100, gain: 0.22 });
      noise(o, 0, 1.4, E.ar(0.05, 0.4, 1.4), { type: 'bp', f: 1200, q: 0.7, gain: 0.08, color: 'pink' });
      return done(warm(o, 2600));
    },
  },
  // ── Mundo Secreto II — Caverna de Rapadura ──
  cave_rumble: {
    gain: 0.42, vary: 0.05, variants: 1, limit: 1, rev: 0.4, lazy: true,
    render: () => {
      const o = buf(1.6);
      // the cave ceiling groans: a deep rumble and trickling pebbles
      noise(o, 0, 1.4, E.hump(1.4, 0.3), { type: 'lp', f: 220, gain: 0.8, color: 'brown' });
      tone(o, 0, 1.2, (t) => 45 + 6 * Math.sin(2 * Math.PI * 3 * t), E.hump(1.2, 0.3), { wave: 'sine', gain: 0.35 });
      grains(o, 0.3, 1.0, 14, 0.25, 500, 1500, 1.5);
      return done(warm(o, 2000));
    },
  },
  rock_fall: {
    gain: 0.45, vary: 0.06, variants: 1, limit: 4, rev: 0.25, lazy: true,
    render: () => {
      const o = buf(0.6);
      // a chunk of rapadura hits the floor: thud + crumble
      tone(o, 0, 0.25, glide(110, 50, 0.2), E.perc(0.002, 0.09), { wave: 'sine', gain: 0.7 });
      noise(o, 0, 0.2, E.perc(0.002, 0.06), { type: 'lp', f: 700, gain: 0.6, color: 'brown' });
      grains(o, 0.03, 0.3, 10, 0.35, 600, 1800, 1.5);
      return done(warm(o, 2600));
    },
  },
  twist_shoot: {
    gain: 0.28, vary: 0.07, variants: 1, limit: 5, rev: 0.1, lazy: true,
    render: () => {
      const o = buf(0.25);
      // a candy wrapper flick: paper rustle + a little "tic"
      noise(o, 0, 0.1, E.perc(0.002, 0.04), { type: 'bp', f: 2200, q: 1.2, gain: 0.3 });
      tone(o, 0, 0.08, glide(700, 500, 0.06), E.perc(0.001, 0.03), { wave: 'tri', lp: 2200, gain: 0.3 });
      return done(warm(o, 3400));
    },
  },
  screech: {
    gain: 0.3, vary: 0.06, variants: 1, limit: 2, rev: 0.3, lazy: true,
    render: () => {
      const o = buf(0.6);
      // a little bat squeak (kept soft and below 2.5 kHz)
      for (let i = 0; i < 3; i++) tone(o, i * 0.12, 0.1, glide(1400, 1900, 0.08), E.hump(0.1, 0.3), { wave: 'sine', gain: 0.3 });
      noise(o, 0, 0.4, E.hump(0.4, 0.3), { type: 'bp', f: 1200, q: 2, gain: 0.08, color: 'pink' });
      return done(warm(o, 2600));
    },
  },
  horn_hit: {
    gain: 0.4, vary: 0.05, variants: 1, limit: 3, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.5);
      // the rhino beetle's headbutt: BONK
      tone(o, 0, 0.2, settle(260, 180, 0.02), E.perc(0.002, 0.07), { h: [1, 0.6, 0.3], gain: 0.6 });
      noise(o, 0, 0.1, E.perc(0.002, 0.03), { type: 'lp', f: 900, gain: 0.4 });
      return done(warm(o, 2800));
    },
  },
  horn_break: {
    gain: 0.4, vary: 0.05, variants: 1, limit: 2, rev: 0.2, lazy: true,
    render: () => {
      const o = buf(0.6);
      // the horn cracks off: crack + clatter
      noise(o, 0, 0.05, E.perc(0.001, 0.015), { type: 'bp', f: 1600, q: 1, gain: 0.7 });
      grains(o, 0.02, 0.4, 8, 0.4, 700, 2000, 1.5);
      tone(o, 0.05, 0.3, glide(500, 200, 0.25), E.perc(0.005, 0.1), { wave: 'tri', lp: 1600, gain: 0.25 });
      return done(warm(o, 3000));
    },
  },
  worm_pop: {
    gain: 0.34, vary: 0.06, variants: 1, limit: 3, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.45);
      // the worm pops out of the ground: dirt burst + a rubbery "bloop"
      noise(o, 0, 0.2, E.perc(0.004, 0.06), { type: 'lp', f: 1000, gain: 0.55, color: 'brown' });
      tone(o, 0.02, 0.2, glide(180, 420, 0.15), E.hump(0.2, 0.4), { wave: 'sine', gain: 0.35 });
      return done(warm(o, 2600));
    },
  },
  jaw_bite: {
    gain: 0.38, vary: 0.06, variants: 1, limit: 3, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.6);
      // CHOMP on the hard taffy, then a dizzy "boing-oing"
      noise(o, 0, 0.08, E.perc(0.001, 0.025), { type: 'bp', f: 1200, q: 1, gain: 0.6 });
      tone(o, 0.12, 0.35, (t) => 300 * (1 + 0.1 * Math.sin(2 * Math.PI * 12 * t)), E.perc(0.01, 0.15), { wave: 'sine', gain: 0.35 });
      return done(warm(o, 2800));
    },
  },
  mole_dig: {
    gain: 0.45, vary: 0.04, variants: 1, limit: 1, rev: 0.25, lazy: true,
    render: () => {
      const o = buf(1.0);
      // Dona Toupeira digs down fast: scratchy dirt flurry
      for (let i = 0; i < 8; i++) noise(o, i * 0.08, 0.1, E.perc(0.003, 0.04), { type: 'bp', f: 600 + (i % 3) * 200, q: 0.8, gain: 0.45, color: 'brown' });
      tone(o, 0, 0.8, glide(160, 60, 0.7), E.hump(0.8, 0.3), { wave: 'sine', gain: 0.3 });
      return done(warm(o, 2400));
    },
  },
  mole_up: {
    gain: 0.5, vary: 0.04, variants: 1, limit: 1, rev: 0.3, lazy: true,
    render: () => {
      const o = buf(1.0);
      // she bursts out: a big earthy WHUMP and pebbles
      tone(o, 0, 0.4, glide(90, 45, 0.3), E.perc(0.003, 0.15), { wave: 'sine', gain: 0.7 });
      noise(o, 0, 0.4, E.perc(0.004, 0.12), { type: 'lp', f: 600, gain: 0.7, color: 'brown' });
      grains(o, 0.1, 0.6, 14, 0.35, 500, 1600, 1.5);
      return done(warm(o, 2400));
    },
  },
  mole_laugh: {
    gain: 0.42, vary: 0.04, variants: 1, limit: 1, rev: 0.3, lazy: true,
    render: () => {
      const o = buf(1.3);
      // a low, cheeky granny chuckle
      for (let i = 0; i < 4; i++) voice(o, i * 0.24, 0.18, (t) => 190 - i * 8 + 30 * t, E.hump(0.18, 0.3, 1), VOW.o, { gain: 0.5, breath: 0.25 });
      return done(warm(o, 3200));
    },
  },
  cave_drip: {
    gain: 0.25, vary: 0.1, variants: 1, limit: 2, rev: 0.6, lazy: true,
    render: () => {
      const o = buf(0.8);
      // a single water drop echoing in the cave
      tone(o, 0, 0.15, glide(1300, 700, 0.1), E.perc(0.001, 0.05), { wave: 'sine', gain: 0.4 });
      return done(warm(o, 3000));
    },
  },
  // ── Mundo Secreto III — O Banquete Proibido ──
  spin_warn: {
    gain: 0.36, vary: 0.04, variants: 1, limit: 1, rev: 0.3, lazy: true,
    render: () => {
      const o = buf(1.2);
      // a music-box crank winding up: tick-tick-tick, rising
      for (let i = 0; i < 8; i++) tone(o, i * 0.12, 0.05, () => 520 + i * 40, E.perc(0.001, 0.02), { h: [1, 0.5], gain: 0.3, lp: 2200 });
      tone(o, 0, 1.0, glide(120, 220, 1.0), E.hump(1.0, 0.7), { wave: 'saw', lp: 700, gain: 0.18 });
      return done(warm(o, 2600));
    },
  },
  table_spin: {
    heavy: true, gain: 0.4, rev: 0.3, limit: 1, lazy: true,
    render: () => {
      const o = buf(1.2);
      // the lazy susan turns: a wooden rumble whoosh and clinking dishes
      noise(o, 0, 0.9, E.hump(0.9, 0.4), { type: 'bp', f: glide(300, 900, 0.8), q: 0.7, gain: 0.35, color: 'brown' });
      for (const [t, m] of [[0.2, 79], [0.45, 76], [0.7, 81]] as [number, number][]) held(o, t, 'bell', Math.min(84, m - 12), 0.18, 0.4, 0.3);
      return done(warm(o, 3000));
    },
  },
  truffle_shoot: {
    gain: 0.34, vary: 0.05, variants: 1, limit: 3, rev: 0.15, lazy: true,
    render: () => {
      const o = buf(0.4);
      // a classy "pomp": a cork-like pop and a short velvet tone
      noise(o, 0, 0.05, E.perc(0.001, 0.015), { type: 'bp', f: 900, q: 1.5, gain: 0.6 });
      tone(o, 0.01, 0.2, glide(330, 280, 0.15), E.perc(0.004, 0.08), { wave: 'tri', lp: 1600, gain: 0.35 });
      return done(warm(o, 3000));
    },
  },
  manjar_wave: {
    gain: 0.34, vary: 0.05, variants: 1, limit: 2, rev: 0.4, lazy: true,
    render: () => {
      const o = buf(0.9);
      // a wobbly jelly "bwoing" and a cool shimmer
      tone(o, 0, 0.5, (t) => 220 * (1 + 0.15 * Math.sin(2 * Math.PI * 10 * t) * Math.exp(-t * 4)), E.perc(0.01, 0.2), { wave: 'sine', gain: 0.45 });
      for (const m of [72, 76, 79]) held(o, 0.1, 'celesta', m, 0.16, 0.5, 0.3);
      return done(warm(o, 3000));
    },
  },
  fly_buzz: {
    gain: 0.24, vary: 0.06, variants: 1, limit: 2, rev: 0.1, lazy: true,
    render: () => {
      const o = buf(0.7);
      tone(o, 0, 0.65, (t) => 210 + 25 * Math.sin(2 * Math.PI * 9 * t), E.hump(0.65, 0.3), { wave: 'saw', lp: 800, gain: 0.22 });
      return done(warm(o, 2200));
    },
  },
  fly_eat: {
    gain: 0.3, vary: 0.06, variants: 1, limit: 3, rev: 0.1, lazy: true,
    render: () => {
      const o = buf(0.4);
      // the fly gobbles a sugar cube: nom-nom crunch
      grains(o, 0, 0.25, 8, 0.45, 600, 1600, 1.5);
      tone(o, 0.05, 0.2, glide(260, 200, 0.18), E.hump(0.2, 0.3), { wave: 'saw', lp: 700, gain: 0.15 });
      return done(warm(o, 2600));
    },
  },
  serve: {
    gain: 0.3, vary: 0.05, variants: 1, limit: 2, rev: 0.2, lazy: true,
    render: () => {
      const o = buf(0.5);
      // a tray "ding!" as the waiter picks up a sweet
      held(o, 0, 'bell', 72, 0.25, 0.35, 0.2);
      noise(o, 0, 0.08, E.perc(0.002, 0.03), { type: 'bp', f: 1500, q: 2, gain: 0.15 });
      return done(warm(o, 3200));
    },
  },
  king_bang: {
    gain: 0.45, vary: 0.04, variants: 1, limit: 1, rev: 0.35, lazy: true,
    render: () => {
      const o = buf(1.0);
      // the King bangs his fork-scepter on the table: CLANG and a brass "ta-daa"
      tone(o, 0, 0.3, settle(300, 220, 0.03), E.perc(0.002, 0.12), { h: [1, 0.7, 0.4, 0.2], gain: 0.5 });
      for (const [t, m] of [[0.15, 55], [0.3, 60]] as [number, number][]) held(o, t, 'brass', m, 0.3, 0.4, 0.25);
      return done(warm(o, 2800));
    },
  },
  king_laugh: {
    gain: 0.42, vary: 0.04, variants: 1, limit: 1, rev: 0.35, lazy: true,
    render: () => {
      const o = buf(1.5);
      // a pompous royal "ho-ho-ho"
      for (let i = 0; i < 3; i++) voice(o, i * 0.32, 0.26, (t) => 150 - i * 6 + 20 * t, E.hump(0.26, 0.3, 1), VOW.o, { gain: 0.55, breath: 0.2, growl: 0.1 });
      return done(warm(o, 3000));
    },
  },
  feast_fanfare: {
    heavy: true, gain: 0.45, rev: 0.4, limit: 1, lazy: true,
    render: () => {
      const o = buf(2.2);
      // a grand banquet fanfare
      for (const [t, m] of [[0, 60], [0.25, 64], [0.5, 67], [0.75, 72]] as [number, number][]) held(o, t, 'brass', m, 0.3, 0.6, 0.3);
      for (const m of [60, 64, 67]) held(o, 1.0, 'brass', m, 0.22, 1.0, 0.5);
      return done(warm(o, 3200));
    },
  },
};
