/**
 * Score model (pure): songs are lists of note events on mixer channels, organised in an optional
 * intro and a seamless loop. Accompaniment generators (waltz, bossa, choro levada, march, pads,
 * arpeggios, drum grids) turn chord timelines into idiomatic parts.
 */
import type { InstId } from './instruments';
import { bassNote, type Chord, type ChordSpan, chordAt, type MelNote, voice } from './theory';
import { clamp, rng, smooth } from './util';

export interface NoteEv {
  t: number; // beats from section start
  d: number; // beats
  m: number; // MIDI
  v: number; // 0..1
  ch: number;
}

export interface ChannelDef {
  name: string;
  inst: InstId;
  vol: number;
  pan: number;
  /** reverb send 0..1 */
  rev: number;
  /** intensity at which this channel is fully in (0 = always) */
  layer: number;
  /** intensity at which this channel has fully faded out again (1 = gone at full intensity); undefined = never */
  out?: number;
}

/** Mixer gain of a channel at intensity I: fades in over 0.3 below `layer`, out over 0.3 below `out`. */
export function chanGain(I: number, c: { layer: number; out?: number }): number {
  const fin = c.layer <= 0 ? 1 : smooth((I - (c.layer - 0.3)) / 0.3);
  const fout = c.out === undefined ? 1 : 1 - smooth((I - (c.out - 0.3)) / 0.3);
  return fin * fout;
}

export interface SongData {
  id: string;
  bpm: number;
  bpb: number;
  channels: ChannelDef[];
  intro: NoteEv[];
  introBeats: number;
  loop: NoteEv[];
  loopBeats: number;
  /** master gain of the song */
  gain: number;
  /** intensity also opens a brightness filter */
  bright: boolean;
}

export type Feel = (t: number) => number;

/** Brazilian sixteenth-note lilt (samba/choro): the 2nd and 4th sixteenths sit a hair late. */
export const sambaFeel = (amt = 1): Feel => (t) => {
  const pos = t * 4;
  const i = Math.round(pos);
  if (Math.abs(pos - i) > 0.02) return t;
  const k = ((i % 4) + 4) % 4;
  return t + amt * [0, 0.028, 0.008, 0.02][k];
};

/** Swung eighths (ratio 0.5 = straight, 0.6 = light swing). */
export const swingFeel = (ratio: number): Feel => (t) => {
  const pos = t * 2;
  const i = Math.round(pos);
  if (Math.abs(pos - i) > 0.02 || i % 2 === 0) return t;
  return t + (ratio - 0.5);
};

export class Song {
  readonly channels: ChannelDef[] = [];
  private sec: 'intro' | 'loop' = 'loop';
  private readonly evs = { intro: [] as NoteEv[], loop: [] as NoteEv[] };
  feel: Feel = (t) => t;
  gain = 1;
  bright = false;
  readonly rnd: () => number;

  constructor(readonly id: string, readonly bpm: number, readonly bpb: number, seed = 7) {
    this.rnd = rng(seed);
  }

  ch(name: string, inst: InstId, o: { vol?: number; pan?: number; rev?: number; layer?: number; out?: number } = {}): number {
    this.channels.push({ name, inst, vol: o.vol ?? 0.7, pan: o.pan ?? 0, rev: o.rev ?? 0.25, layer: o.layer ?? 0, out: o.out });
    return this.channels.length - 1;
  }

  in(sec: 'intro' | 'loop'): this {
    this.sec = sec;
    return this;
  }

  /** seconds → beats at this tempo */
  sec2b(s: number): number {
    return (s * this.bpm) / 60;
  }

  note(ch: number, t: number, d: number, m: number, v = 0.8): void {
    if (v <= 0 || d <= 0) return;
    this.evs[this.sec].push({ t, d, m: Math.round(m), v: clamp(v, 0, 1), ch });
  }

  notes(ch: number, list: MelNote[], o: { t0?: number; vel?: number; transpose?: number; legato?: number; maxD?: number } = {}): void {
    for (const n of list) {
      const d = Math.min(o.maxD ?? Infinity, n.d * (o.legato ?? 1));
      this.note(ch, (o.t0 ?? 0) + n.t, d, n.m + (o.transpose ?? 0), n.v * (o.vel ?? 1));
    }
  }

  /** Chord notes with a strum spread (seconds); dir 1 = low→high, -1 = high→low. */
  strum(ch: number, t: number, d: number, ms: number[], v: number, spread = 0.012, dir = 1): void {
    const order = [...ms].sort((a, b) => (a - b) * dir);
    const sb = this.sec2b(spread);
    order.forEach((m, i) => this.note(ch, t + i * sb, Math.max(0.05, d - i * sb), m, v * (1 - i * 0.04)));
  }

  /** Cymbal swell (the 'swell' sample peaks 2.6 s in) timed to crest exactly on `beat`. */
  swellTo(ch: number, beat: number, v = 0.7): void {
    const st = beat - this.sec2b(2.6);
    this.note(ch, Math.max(0, st), this.sec2b(3.2), 60, v);
  }

  build(introBeats: number, loopBeats: number): SongData {
    const fix = (list: NoteEv[], len: number): NoteEv[] => {
      const out = list.map((e) => ({ ...e, t: this.feel(e.t) }));
      for (const e of out) {
        if (!Number.isFinite(e.t) || !Number.isFinite(e.d) || !Number.isFinite(e.m)) throw new Error(`${this.id}: bad event`);
        if (e.t < -0.01 || e.t >= len + 1e-6) throw new Error(`${this.id}: event at ${e.t} outside section of ${len} beats`);
      }
      return out.sort((a, b) => a.t - b.t);
    };
    return {
      id: this.id,
      bpm: this.bpm,
      bpb: this.bpb,
      channels: this.channels,
      intro: fix(this.evs.intro, introBeats),
      introBeats,
      loop: fix(this.evs.loop, loopBeats),
      loopBeats,
      gain: this.gain,
      bright: this.bright,
    };
  }
}

// ───────────────────────────── generators ─────────────────────────────

export interface DrumOpts {
  t0?: number;
  /** beats per character */
  step?: number;
  m?: number;
  vel?: number;
  /** repeat count of the whole pattern */
  times?: number;
  d?: number;
  /** probability of skipping ghost notes ('-') for a human feel */
  humanize?: number;
}

/**
 * Drum grid: 'X' accent, 'x' normal, 'o' soft, '-' ghost, '.' rest; spaces and '|' ignored.
 * Returns the beats covered.
 */
export function drum(s: Song, ch: number, pattern: string, o: DrumOpts = {}): number {
  const p = pattern.replace(/[\s|]/g, '');
  const step = o.step ?? 0.25;
  const vel = o.vel ?? 1;
  const V: Record<string, number> = { X: 1, x: 0.72, o: 0.5, '-': 0.28 };
  const times = o.times ?? 1;
  for (let r = 0; r < times; r++) {
    for (let i = 0; i < p.length; i++) {
      const c = p[i];
      if (c === '.') continue;
      if (c === '-' && o.humanize && s.rnd() < o.humanize) continue;
      const v = V[c];
      if (v === undefined) throw new Error(`bad drum char "${c}"`);
      s.note(ch, (o.t0 ?? 0) + (r * p.length + i) * step, o.d ?? step, o.m ?? 60, v * vel * (0.93 + s.rnd() * 0.1));
    }
  }
  return p.length * step * times;
}

export interface PadOpts {
  lo: number;
  hi: number;
  n: number;
  v?: number;
  rootless?: boolean;
  /** re-attack every `every` beats instead of holding the whole chord */
  every?: number;
  overlap?: number;
}

/** Sustained voice-led chords. */
export function pad(s: Song, ch: number, spans: ChordSpan[], o: PadOpts): void {
  let prev: number[] | null = null;
  for (const sp of spans) {
    const v = voice(sp.c, { lo: o.lo, hi: o.hi, n: o.n, rootless: o.rootless, prev });
    prev = v;
    const every = o.every ?? sp.d;
    for (let t = 0; t < sp.d - 1e-6; t += every) {
      const d = Math.min(every, sp.d - t) + (o.overlap ?? 0.05);
      for (const m of v) s.note(ch, sp.t + t, d, m, o.v ?? 0.6);
    }
  }
}

/** Arpeggiator: steps through chord tones (pattern indexes into an ascending voicing). */
export function arp(
  s: Song, ch: number, spans: ChordSpan[],
  o: { lo: number; hi: number; n?: number; step: number; pattern: number[]; v?: number; d?: number; accent?: number; skipFirst?: boolean },
): void {
  let prev: number[] | null = null;
  for (const sp of spans) {
    const vv = voice(sp.c, { lo: o.lo, hi: o.hi, n: o.n ?? 4, prev });
    prev = vv;
    const tones = [...vv, ...vv.map((m) => m + 12)];
    let k = 0;
    for (let t = 0; t < sp.d - 1e-6; t += o.step, k++) {
      if (o.skipFirst && k === 0) continue;
      const idx = o.pattern[k % o.pattern.length];
      if (idx < 0) continue;
      const m = tones[Math.min(idx, tones.length - 1)];
      const acc = k % (o.accent ?? 1000) === 0 ? 1.15 : 1;
      s.note(ch, sp.t + t, o.d ?? o.step * 1.5, m, (o.v ?? 0.6) * acc * (0.92 + s.rnd() * 0.12));
    }
  }
}

/** Waltz "oom-pah-pah": bass on 1 (root / fifth alternating), chord on 2 and 3. */
export function waltz(
  s: Song, chBass: number, chChord: number, spans: ChordSpan[],
  o: { bassLo: number; lo: number; hi: number; n?: number; vb?: number; vc?: number; chordD?: number; bpb?: number; alt?: boolean },
): void {
  let prev: number[] | null = null;
  let bar = 0;
  for (const sp of spans) {
    const vv = voice(sp.c, { lo: o.lo, hi: o.hi, n: o.n ?? 3, rootless: true, prev });
    prev = vv;
    for (let t = 0; t < sp.d - 1e-6; t += 3, bar++) {
      const which = o.alt && bar % 2 === 1 && sp.c.bass === sp.c.root ? 'fifth' : 'root';
      const b = bassNote(sp.c, o.bassLo, which);
      if (chBass >= 0) s.note(chBass, sp.t + t, Math.min(3, sp.d - t), b, o.vb ?? 0.75);
      for (let k = 1; k < 3; k++) {
        if (t + k >= sp.d - 1e-6) break;
        if (chChord >= 0) for (const m of vv) s.note(chChord, sp.t + t + k, o.chordD ?? 0.6, m, (o.vc ?? 0.45) * (k === 1 ? 1 : 0.85));
      }
    }
  }
}

/** Approach note into a target from below/above (chromatic or diatonic step). */
function approach(target: number, r: () => number): number {
  return target + (r() < 0.5 ? -1 : r() < 0.5 ? 2 : -2);
}

export type BassStyle = 'bossa' | 'choro' | 'march' | 'walk2' | 'sneak' | 'baiao';

/** Bass lines in several Brazilian / comic styles. */
export function bassLine(s: Song, ch: number, spans: ChordSpan[], style: BassStyle, o: { lo: number; v?: number; bpb?: number } = { lo: 36 }): void {
  const v = o.v ?? 0.8;
  const bpb = o.bpb ?? 4;
  for (let i = 0; i < spans.length; i++) {
    const sp = spans[i];
    const next = spans[i + 1] ?? spans[0];
    const root = bassNote(sp.c, o.lo);
    const fifth = bassNote(sp.c, o.lo, 'fifth');
    const f5 = fifth > root + 7 ? fifth - 12 : fifth;
    const nextRoot = bassNote(next.c, o.lo);
    const r = s.rnd;
    for (let t = 0; t < sp.d - 1e-6; t += bpb) {
      const len = Math.min(bpb, sp.d - t);
      const T = sp.t + t;
      const last = t + bpb >= sp.d - 1e-6;
      switch (style) {
        case 'bossa':
          // root on 1, fifth on 3 with a soft anticipation pickup
          s.note(ch, T, 1.4, root, v);
          if (len > 2) s.note(ch, T + 2, 1.4, f5 < root - 5 ? f5 + 12 : f5, v * 0.85);
          if (len >= 4 && last && r() < 0.6) s.note(ch, T + 3.5, 0.45, approach(nextRoot, r), v * 0.6);
          break;
        case 'choro': {
          // baixaria: root (dotted 8th) + pickup 16th, fifth on 2, octave or 3rd on 3, run to next
          const third = bassNote(sp.c, o.lo, 'third');
          if (len >= 2) {
            s.note(ch, T, 0.7, root, v);
            s.note(ch, T + 0.75, 0.25, root + 12 > o.lo + 24 ? root : root + 12, v * 0.45);
            s.note(ch, T + 1, 0.9, f5, v * 0.8);
          }
          if (len >= 4) {
            if (last && r() < 0.55) {
              // walking run into the next chord (sixteenths on beat 4)
              const tgt = nextRoot;
              const run = [tgt - 5, tgt - 4, tgt - 2, tgt - 1].map((x) => (x < o.lo ? x + 12 : x));
              s.note(ch, T + 2, 0.9, third < root ? third + 12 : third, v * 0.75);
              run.forEach((m, k) => s.note(ch, T + 3 + k * 0.25, 0.24, m, v * (0.55 + k * 0.08)));
            } else {
              s.note(ch, T + 2, 0.7, root, v * 0.85);
              s.note(ch, T + 2.75, 0.25, third < root ? third + 12 : third, v * 0.45);
              s.note(ch, T + 3, 0.9, f5, v * 0.75);
            }
          } else if (len > 1 && len < 2) s.note(ch, T, len * 0.9, root, v);
          break;
        }
        case 'march':
          // tuba oom on 1 and 3 (root / fifth)
          s.note(ch, T, 0.85, root, v);
          if (len > 2) s.note(ch, T + 2, 0.85, f5, v * 0.85);
          if (len >= 4 && last && r() < 0.4) {
            s.note(ch, T + 3, 0.45, approach(nextRoot, r) + 0, v * 0.6);
            s.note(ch, T + 3.5, 0.45, nextRoot - 1, v * 0.6);
          }
          break;
        case 'walk2':
          // walking in two: half notes with occasional quarter approaches
          s.note(ch, T, 1.8, root, v);
          if (len > 2) {
            if (last && r() < 0.6) {
              s.note(ch, T + 2, 0.9, f5, v * 0.8);
              s.note(ch, T + 3, 0.9, approach(nextRoot, r), v * 0.7);
            } else s.note(ch, T + 2, 1.8, f5, v * 0.8);
          }
          break;
        case 'baiao': {
          // the baião cell, twice a bar: root (dotted 8th) + root 16th tied into beat 2, then the
          // fifth; the second cell answers with the octave and walks into the next chord
          const oct = root + 12 <= o.lo + 19 ? root + 12 : root;
          for (let h = 0; h + 1 < len + 1e-6 && h < 4; h += 2) {
            const T2 = T + h;
            const second = h === 2;
            s.note(ch, T2, 0.62, root, v * (second ? 0.9 : 1));
            s.note(ch, T2 + 0.75, 0.3, second ? oct : root, v * 0.62);
            if (second && last && r() < 0.7) {
              s.note(ch, T2 + 1, 0.45, f5, v * 0.78);
              s.note(ch, T2 + 1.5, 0.45, approach(nextRoot, r), v * 0.66);
            } else s.note(ch, T2 + 1, 0.9, f5, v * 0.8);
          }
          break;
        }
        case 'sneak':
          // staccato tiptoe on 1 and 3 with a chromatic neighbour
          s.note(ch, T, 0.35, root, v);
          s.note(ch, T + 1, 0.3, f5, v * 0.7);
          if (len > 2) {
            s.note(ch, T + 2, 0.35, root, v * 0.9);
            s.note(ch, T + 3, 0.3, root + (r() < 0.5 ? 1 : -1), v * 0.65);
          }
          break;
      }
    }
  }
}

/**
 * Comping on a rhythm grid: pattern chars per step ('X' accent, 'x' hit, 'u' up-stroke, '-' muted
 * ghost, '.' rest) repeated over each chord; voicings follow the harmony.
 */
export function comp(
  s: Song, ch: number, spans: ChordSpan[],
  o: { lo: number; hi: number; n?: number; step: number; pattern: string; v?: number; d?: number; spread?: number; rootless?: boolean; t0?: number; cycle?: number },
): void {
  const p = o.pattern.replace(/[\s|]/g, '');
  let prev: number[] | null = null;
  const cyc = (o.cycle ?? p.length) * o.step;
  for (const sp of spans) {
    const vv = voice(sp.c, { lo: o.lo, hi: o.hi, n: o.n ?? 4, rootless: o.rootless ?? true, prev });
    prev = vv;
    for (let t = 0; t < sp.d - 1e-6; t += o.step) {
      const T = sp.t + t;
      const idx = Math.round(((T - (o.t0 ?? 0)) % cyc) / o.step) % p.length;
      const c = p[idx];
      if (c === '.') continue;
      const base = o.v ?? 0.55;
      const v = c === 'X' ? base * 1.2 : c === 'x' ? base : c === 'u' ? base * 0.75 : base * 0.3;
      const dir = c === 'u' ? -1 : 1;
      const d = c === '-' ? 0.06 : o.d ?? o.step * 0.9;
      const notes = c === '-' ? vv.slice(-2) : vv;
      s.strum(ch, T, d, notes, v * (0.92 + s.rnd() * 0.1), o.spread ?? 0.01, dir);
    }
  }
}

export function chordsAt(spans: ChordSpan[], t: number): Chord {
  return chordAt(spans, t);
}

/** Shifts a chord timeline in time. */
export function shift(spans: ChordSpan[], dt: number): ChordSpan[] {
  return spans.map((s) => ({ ...s, t: s.t + dt }));
}

/** Shifts melody notes in time. */
export function at(notes: MelNote[], dt: number): MelNote[] {
  return notes.map((n) => ({ ...n, t: n.t + dt }));
}
