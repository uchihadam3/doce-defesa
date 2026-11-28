/**
 * Offline mixdown and analysis (pure, Node-testable; used by the self-test, not by the game).
 * Renders a song exactly the way the runtime schedules it — same zones, velocity curve, layer
 * gains, sustain loops, releases, damping and brightness filter — but dry (no reverb), so levels,
 * loop seams and spectral balance can be checked without a browser.
 */
import { Bq } from './dsp';
import { INSTS, type InstId, renderZone, zoneOf } from './instruments';
import { chanGain, type NoteEv, type SongData } from './score';
import { clamp } from './util';

interface Zone {
  data: Float32Array;
  right?: Float32Array;
  sr: number;
  loop?: [number, number];
}

const zones = new Map<string, Zone>();

/** Shared zone cache (rendering every zone once per process). */
export function zone(inst: InstId, z: number): Zone {
  const k = inst + ':' + z;
  let r = zones.get(k);
  if (!r) {
    r = renderZone(inst, z);
    zones.set(k, r);
  }
  return r;
}

export interface Mix {
  L: Float32Array;
  R: Float32Array;
  sr: number;
  /** seconds where the first loop pass starts, and the loop length */
  loopAt: number;
  loopLen: number;
}

/** Renders intro + `loops` passes of the loop at intensity I (plus a ring-out tail). */
export function mixdown(song: SongData, I: number, o: { sr?: number; loops?: number; tail?: number } = {}): Mix {
  const sr = o.sr ?? 22050;
  const loops = o.loops ?? 1;
  const spb = 60 / song.bpm;
  const introLen = song.introBeats * spb;
  const loopLen = song.loopBeats * spb;
  const n = Math.ceil((introLen + loops * loopLen + (o.tail ?? 3)) * sr);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const passes: [NoteEv[], number][] = [[song.intro, 0]];
  for (let k = 0; k < loops; k++) passes.push([song.loop, introLen + k * loopLen]);
  for (const [list, t0] of passes) {
    for (const e of list) {
      const c = song.channels[e.ch];
      const g = c.vol * chanGain(I, c) * song.gain;
      if (g < 0.002) continue;
      const spec = INSTS[c.inst];
      const z = zoneOf(c.inst, e.m);
      const r = zone(c.inst, z);
      const rate = Math.pow(2, (e.m - z) / 12);
      const vel = Math.pow(e.v, 1.45) * spec.gain * g;
      const T = t0 + e.t * spb;
      const dur = e.d * spb;
      const off = T + Math.max(0.03, dur);
      let end: number;
      let tau = Infinity;
      if (spec.mode === 'sustain') {
        tau = (spec.rel ?? 0.1) / 3;
        end = off + (spec.rel ?? 0.1) * 2 + 0.05;
        if (!r.loop) end = Math.min(end, T + r.data.length / r.sr / rate);
      } else {
        end = T + Math.min(r.data.length / r.sr / rate, spec.maxRing ?? 99);
        if (spec.damp !== undefined && off < end) {
          tau = spec.damp / 3;
          end = Math.min(end, off + spec.damp * 1.6);
        }
      }
      const p = clamp(c.pan, -1, 1);
      const gl = Math.cos(((p + 1) * Math.PI) / 4) * Math.SQRT2;
      const gr = Math.sin(((p + 1) * Math.PI) / 4) * Math.SQRT2;
      const i0 = Math.max(0, Math.floor(T * sr));
      const i1 = Math.min(n, Math.ceil(end * sr));
      const step = (r.sr / sr) * rate;
      const ls = r.loop ? r.loop[0] * r.sr : 0;
      const le = r.loop ? Math.min(r.loop[1] * r.sr, r.data.length - 2) : 0;
      const kRel = tau === Infinity ? 1 : Math.exp(-1 / (tau * sr));
      const iOff = Math.floor(off * sr);
      let env = vel;
      let pos = 0;
      const dl = r.data;
      const dr = r.right ?? r.data;
      for (let i = i0; i < i1; i++) {
        if (spec.mode === 'sustain' && r.loop) {
          while (pos >= le) pos -= le - ls;
        } else if (pos >= dl.length - 1) break;
        const j = pos | 0;
        const f = pos - j;
        const a = dl[j] + (dl[j + 1] - dl[j]) * f;
        const b = dr[j] + (dr[j + 1] - dr[j]) * f;
        if (i >= iOff) env *= kRel;
        L[i] += a * env * gl;
        R[i] += b * env * gr;
        pos += step;
      }
    }
  }
  if (song.bright) {
    const fc = 6000 + 14000 * Math.pow(I, 1.3);
    for (const d of [L, R]) {
      const f = new Bq('lp', fc, 0.5, sr);
      for (let i = 0; i < n; i++) d[i] = f.run(d[i]);
    }
  }
  return { L, R, sr, loopAt: introLen, loopLen };
}

// ───────────────────────────── analysis ─────────────────────────────

/** Mid (L+R)/2 of a stereo mix. */
export function mid(m: { L: Float32Array; R: Float32Array }): Float32Array {
  const o = new Float32Array(m.L.length);
  for (let i = 0; i < o.length; i++) o[i] = (m.L[i] + m.R[i]) * 0.5;
  return o;
}

const db = (x: number): number => 10 * Math.log10(x + 1e-20);

/** Loudness-ish level: RMS (dB) after an approximate K-weighting (100 Hz HP + presence shelf). */
export function loudness(x: Float32Array, sr: number, from = 0, to = x.length): number {
  const hp = new Bq('hp', 100, 0.7, sr);
  const sh = new Bq('hshelf', 1500, 0.7, sr, 4);
  let e = 0;
  for (let i = 0; i < to; i++) {
    const y = sh.run(hp.run(x[i]));
    if (i >= from) e += y * y;
  }
  return db(e / Math.max(1, to - from));
}

/**
 * Level as heard on a phone speaker: little below ~300 Hz survives and the ear leans on 1–4 kHz
 * (4th-order 300 Hz highpass + a presence bump), RMS in dB.
 */
export function phoneLoudness(x: Float32Array, sr: number, from = 0, to = x.length): number {
  const h1 = new Bq('hp', 300, 0.54, sr);
  const h2 = new Bq('hp', 300, 1.31, sr);
  const pk = new Bq('peak', 2500, 0.8, sr, 4);
  let e = 0;
  for (let i = 0; i < to; i++) {
    const y = pk.run(h2.run(h1.run(x[i])));
    if (i >= from) e += y * y;
  }
  return db(e / Math.max(1, to - from));
}

/** Fraction of the energy above `fc` (4th-order highpass). */
export function hfRatio(x: Float32Array, sr: number, fc = 5000): number {
  const a = new Bq('hp', fc, 0.54, sr);
  const b = new Bq('hp', fc, 1.31, sr);
  let e = 0;
  let h = 0;
  for (let i = 0; i < x.length; i++) {
    const y = b.run(a.run(x[i]));
    e += x[i] * x[i];
    h += y * y;
  }
  return h / (e + 1e-20);
}

/** In-place radix-2 complex FFT. */
function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const w = (-2 * Math.PI) / len;
    for (let i = 0; i < n; i += len) {
      for (let k = 0; k < len / 2; k++) {
        const c = Math.cos(w * k);
        const s = Math.sin(w * k);
        const a = i + k;
        const b = a + len / 2;
        const xr = re[b] * c - im[b] * s;
        const xi = re[b] * s + im[b] * c;
        re[b] = re[a] - xr;
        im[b] = im[a] - xi;
        re[a] += xr;
        im[a] += xi;
      }
    }
  }
}

/** Averaged power spectrum (Hann windows of 2048, 50% overlap); bin k is k·sr/2048 Hz. */
export function spectrum(x: Float32Array, N = 2048): Float64Array {
  const P = new Float64Array(N / 2);
  const re = new Float64Array(N);
  const im = new Float64Array(N);
  let frames = 0;
  for (let s = 0; s + N <= Math.max(N, x.length); s += N / 2) {
    for (let i = 0; i < N; i++) {
      re[i] = (x[s + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
      im[i] = 0;
    }
    fft(re, im);
    for (let k = 0; k < N / 2; k++) P[k] += re[k] * re[k] + im[k] * im[k];
    frames++;
  }
  for (let k = 0; k < N / 2; k++) P[k] /= frames;
  return P;
}

/**
 * Shrillness of a sound: `hf` = energy fraction above 5 kHz; `tone` = the strongest single
 * spectral line above 2.5 kHz relative to the whole spectrum (a loud pure high tone scores high,
 * noise or a warm sound scores low).
 */
export function shrill(x: Float32Array, sr: number): { hf: number; tone: number; toneHz: number } {
  const P = spectrum(x);
  const N = P.length * 2;
  let tot = 0;
  for (const p of P) tot += p;
  let best = 0;
  let bestK = 0;
  for (let k = Math.ceil((2500 * N) / sr); k < P.length - 1; k++) {
    const v = P[k - 1] + P[k] + P[k + 1];
    if (v > best) {
      best = v;
      bestK = k;
    }
  }
  return { hf: hfRatio(x, sr), tone: best / (tot + 1e-20), toneHz: (bestK * sr) / N };
}

/**
 * Seam check: short-term levels (100 ms windows, dB) in the second around a boundary (`at`, s)
 * compared with the level distribution of the reference span [refFrom, refTo). A clean seam never
 * drops into a hole far below the music's quiet moments nor spikes above its loudest ones.
 * Returns how far the seam goes below the 10th percentile (`hole`, ≤ 0 is fine) and above the
 * 99th percentile (`spike`).
 */
export function seam(x: Float32Array, sr: number, at: number, refFrom: number, refTo: number): { hole: number; spike: number } {
  const w = Math.floor(0.1 * sr);
  const lev = (i: number): number => {
    let e = 0;
    for (let k = 0; k < w; k++) e += (x[i + k] ?? 0) ** 2;
    return db(e / w);
  };
  const ref: number[] = [];
  for (let i = Math.floor(refFrom * sr); i + w <= Math.floor(refTo * sr); i += w) ref.push(lev(i));
  ref.sort((a, b) => a - b);
  const p10 = ref[Math.floor(ref.length * 0.1)] ?? -200;
  const p99 = ref[Math.min(ref.length - 1, Math.floor(ref.length * 0.99))] ?? 0;
  let hole = -Infinity;
  let spike = -Infinity;
  for (let i = Math.floor((at - 0.5) * sr); i < Math.floor((at + 0.5) * sr); i += w) {
    const v = lev(Math.max(0, i));
    hole = Math.max(hole, p10 - v);
    spike = Math.max(spike, v - p99);
  }
  return { hole, spike };
}

/** Bytes of all zones a song uses (what playing it costs in memory). */
export function songBytes(song: SongData): number {
  const seen = new Set<string>();
  let b = 0;
  for (const e of [...song.intro, ...song.loop]) {
    const inst = song.channels[e.ch].inst;
    const z = zoneOf(inst, e.m);
    const k = inst + ':' + z;
    if (seen.has(k)) continue;
    seen.add(k);
    const r = zone(inst, z);
    b += (r.data.length + (r.right?.length ?? 0)) * 4;
  }
  return b;
}
