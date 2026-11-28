/**
 * Music theory helpers (pure, Node-testable): note names, chord symbols, voicings, a tiny melody
 * notation and harmonisation helpers used to write the scores of Doce Defesa.
 */

const LETTER: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** "C4" → 60, "Bb5" → 82, "F#3" → 54. Throws on bad input (scores are static data). */
export function noteToMidi(name: string): number {
  const m = /^([A-Ga-g])([#b]*)(-?\d)$/.exec(name.trim());
  if (!m) throw new Error(`bad note "${name}"`);
  let pc = LETTER[m[1].toUpperCase()];
  for (const c of m[2]) pc += c === '#' ? 1 : -1;
  return pc + (parseInt(m[3], 10) + 1) * 12;
}

const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
export function midiToName(m: number): string {
  return NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
}

/** Pitch class of a root name like "Bb" or "F#". */
export function pcOf(root: string): number {
  const m = /^([A-Ga-g])([#b]*)$/.exec(root);
  if (!m) throw new Error(`bad root "${root}"`);
  let pc = LETTER[m[1].toUpperCase()];
  for (const c of m[2]) pc += c === '#' ? 1 : -1;
  return ((pc % 12) + 12) % 12;
}

/** Chord qualities → intervals above the root (semitones, may exceed an octave). */
export const QUALITIES: Record<string, number[]> = {
  '': [0, 4, 7],
  maj: [0, 4, 7],
  '6': [0, 4, 7, 9],
  '69': [0, 4, 7, 9, 14],
  maj7: [0, 4, 7, 11],
  maj9: [0, 4, 7, 11, 14],
  'maj7#11': [0, 4, 7, 11, 18],
  add9: [0, 4, 7, 14],
  m: [0, 3, 7],
  madd9: [0, 3, 7, 14],
  m6: [0, 3, 7, 9],
  m69: [0, 3, 7, 9, 14],
  m7: [0, 3, 7, 10],
  m9: [0, 3, 7, 10, 14],
  m11: [0, 3, 7, 10, 14, 17],
  mmaj7: [0, 3, 7, 11],
  m7b5: [0, 3, 6, 10],
  dim: [0, 3, 6],
  dim7: [0, 3, 6, 9],
  aug: [0, 4, 8],
  '7': [0, 4, 7, 10],
  '9': [0, 4, 7, 10, 14],
  '13': [0, 4, 7, 10, 14, 21],
  '7b9': [0, 4, 7, 10, 13],
  '7#9': [0, 4, 7, 10, 15],
  '7b13': [0, 4, 7, 10, 20],
  '7#5': [0, 4, 8, 10],
  '7#11': [0, 4, 7, 10, 18],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  '7sus4': [0, 5, 7, 10],
  '9sus4': [0, 5, 7, 10, 14],
};

export interface Chord {
  sym: string;
  root: number; // pitch class
  bass: number; // pitch class (slash chords)
  ivs: number[]; // intervals above root
  pcs: number[]; // pitch classes (unique)
}

export function parseChord(sym: string): Chord {
  const s = sym.trim();
  const m = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(s);
  if (!m) throw new Error(`bad chord "${sym}"`);
  const root = pcOf(m[1]);
  const q = m[2];
  const ivs = QUALITIES[q];
  if (!ivs) throw new Error(`unknown chord quality "${q}" in "${sym}"`);
  const bass = m[3] ? pcOf(m[3]) : root;
  const pcs: number[] = [];
  for (const iv of ivs) {
    const pc = (root + iv) % 12;
    if (!pcs.includes(pc)) pcs.push(pc);
  }
  return { sym: s, root, bass, ivs, pcs };
}

/** The chord's thirds/sevenths/colours in priority order for compact voicings. */
export function colorOrder(c: Chord): number[] {
  const pri = (iv: number): number => {
    const x = iv % 12;
    if (x === 3 || x === 4) return 0; // third
    if (x === 10 || x === 11) return 1; // seventh
    if (x === 9 && !c.ivs.some((v) => v % 12 === 10 || v % 12 === 11)) return 1; // sixth acting as 7th
    if (iv > 12) return 2; // tensions
    if (x === 5 || x === 2) return 0; // sus
    if (x === 6 || x === 8) return 1; // altered fifth
    if (x === 7) return 3;
    if (x === 9) return 2;
    return 4; // root
  };
  const ivs = [...c.ivs].sort((a, b) => pri(a) - pri(b));
  const out: number[] = [];
  for (const iv of ivs) {
    const pc = (c.root + iv) % 12;
    if (!out.includes(pc)) out.push(pc);
  }
  return out;
}

/** All MIDI notes of pitch class pc within [lo, hi]. */
function pcIn(pc: number, lo: number, hi: number): number[] {
  const out: number[] = [];
  let m = lo + ((pc - lo) % 12 + 12) % 12;
  for (; m <= hi; m += 12) out.push(m);
  return out;
}

export interface VoiceOpts {
  lo: number;
  hi: number;
  n: number;
  /** omit the root (the bass plays it) */
  rootless?: boolean;
  prev?: number[] | null;
  /** preferred centre pitch */
  center?: number;
}

/**
 * Chooses a smooth, idiomatic voicing: picks the n most characteristic pitch classes and searches
 * placements within the range, minimising voice movement from the previous chord, distance from a
 * centre and harsh low clusters.
 */
export function voice(c: Chord, o: VoiceOpts): number[] {
  let pcs = colorOrder(c);
  if (o.rootless && pcs.length > 3) pcs = pcs.filter((p) => p !== c.root);
  pcs = pcs.slice(0, o.n);
  while (pcs.length < o.n) pcs.push(pcs[pcs.length % Math.max(1, pcs.length)] ?? c.root);
  const center = o.center ?? (o.lo + o.hi) / 2;
  const cands = pcs.map((pc) => pcIn(pc, o.lo, o.hi));
  let best: number[] = [];
  let bestScore = Infinity;
  const cur: number[] = [];
  const rec = (i: number): void => {
    if (i === cands.length) {
      const v = [...cur].sort((a, b) => a - b);
      for (let k = 1; k < v.length; k++) if (v[k] === v[k - 1]) return;
      const span = v[v.length - 1] - v[0];
      if (span > 19) return;
      let score = 0;
      const mean = v.reduce((a, b) => a + b, 0) / v.length;
      score += Math.abs(mean - center) * 0.6;
      score += span * 0.08;
      for (let k = 1; k < v.length; k++) {
        const d = v[k] - v[k - 1];
        if (d === 1 && v[k - 1] < 64) score += 3;
        if (d <= 2 && v[k - 1] < 52) score += 4;
      }
      if (o.prev && o.prev.length) {
        const p = [...o.prev].sort((a, b) => a - b);
        for (let k = 0; k < v.length; k++) score += Math.abs(v[k] - p[Math.min(k, p.length - 1)]) * 0.9;
      }
      if (score < bestScore) {
        bestScore = score;
        best = v;
      }
      return;
    }
    for (const m of cands[i]) {
      cur.push(m);
      rec(i + 1);
      cur.pop();
    }
  };
  rec(0);
  if (!best.length) best = pcs.map((pc) => pcIn(pc, o.lo, o.lo + 12)[0] ?? o.lo).sort((a, b) => a - b);
  return best;
}

/** Bass note (MIDI) of the chord near a register: root or slash bass, at or above lo. */
export function bassNote(c: Chord, lo: number, which: 'root' | 'fifth' | 'third' | 'octave' = 'root'): number {
  let pc = c.bass;
  if (which === 'fifth') {
    const fifth = c.ivs.find((v) => v % 12 === 7 || v % 12 === 6 || v % 12 === 8);
    pc = (c.root + (fifth ?? 7)) % 12;
  } else if (which === 'third') {
    const th = c.ivs.find((v) => v % 12 === 3 || v % 12 === 4 || v % 12 === 5);
    pc = (c.root + (th ?? 4)) % 12;
  }
  const m = lo + ((pc - lo) % 12 + 12) % 12;
  return which === 'octave' ? m + 12 : m;
}

// ───────────────────────────── timelines ─────────────────────────────

export interface ChordSpan {
  t: number; // beats
  d: number;
  c: Chord;
}

/**
 * "Fmaj7 | Dm9 | Gm7 C7 | F69" → chord spans. Several chords in a bar split it equally unless
 * given explicit beats: "Gm7:1.5 C7:1.5".
 */
export function parseChords(src: string, barBeats: number, t0 = 0): ChordSpan[] {
  const bars = src.split('|').map((b) => b.trim()).filter((b) => b.length);
  const out: ChordSpan[] = [];
  let t = t0;
  for (const bar of bars) {
    const toks = bar.split(/\s+/);
    const explicit = toks.every((x) => x.includes(':'));
    if (!explicit && toks.some((x) => x.includes(':'))) throw new Error(`bar "${bar}" mixes timed and untimed chords`);
    let used = 0;
    for (const tok of toks) {
      const [sym, dur] = tok.split(':');
      const d = explicit ? parseFloat(dur) : barBeats / toks.length;
      if (sym === '%') {
        const last = out[out.length - 1];
        if (last) out.push({ t: t + used, d, c: last.c });
      } else out.push({ t: t + used, d, c: parseChord(sym) });
      used += d;
    }
    if (Math.abs(used - barBeats) > 1e-6) throw new Error(`bar "${bar}" has ${used} beats, expected ${barBeats}`);
    t += barBeats;
  }
  return out;
}

export function chordAt(spans: ChordSpan[], t: number): Chord {
  let c = spans[0].c;
  for (const s of spans) {
    if (s.t <= t + 1e-6) c = s.c;
    else break;
  }
  return c;
}

// ───────────────────────────── melody notation ─────────────────────────────

export interface MelNote {
  t: number; // beats
  d: number; // beats
  m: number; // MIDI
  v: number; // velocity 0..1
}

/**
 * Tiny melody notation. Tokens separated by spaces; `|` marks bars (checked when barBeats is
 * given). A token is `NOTE:DUR` with NOTE like A5, Bb4, F#5 or `r` (rest) and DUR in `unit` beats
 * (default 0.25 = sixteenth). DUR may be a fraction "4/3". Suffixes: `!` accent, `?` ghost,
 * `.` staccato (half length), `~` tie into the next note of the same pitch.
 */
export function parseLine(src: string, o: { unit?: number; barBeats?: number; t0?: number; vel?: number; transpose?: number } = {}): MelNote[] {
  const unit = o.unit ?? 0.25;
  const vel = o.vel ?? 0.8;
  const out: MelNote[] = [];
  let t = o.t0 ?? 0;
  let barStart = t;
  let tie = false;
  const bars = src.split('|');
  for (let bi = 0; bi < bars.length; bi++) {
    const toks = bars[bi].trim().split(/\s+/).filter((x) => x.length);
    if (!toks.length) continue;
    for (const raw of toks) {
      const mm = /^([A-Ga-g][#b]*-?\d|r):([\d./]+)([!?.~]*)$/.exec(raw);
      if (!mm) throw new Error(`bad melody token "${raw}"`);
      const [, name, durS, mods] = mm;
      let du: number;
      if (durS.includes('/')) {
        const [a, b] = durS.split('/');
        du = parseFloat(a) / parseFloat(b);
      } else du = parseFloat(durS);
      const d = du * unit;
      if (name !== 'r') {
        const m = noteToMidi(name) + (o.transpose ?? 0);
        let v = vel;
        if (mods.includes('!')) v = Math.min(1, vel * 1.22);
        if (mods.includes('?')) v = vel * 0.5;
        const last = out[out.length - 1];
        if (tie && last && last.m === m) last.d += d;
        else out.push({ t, d: mods.includes('.') ? d * 0.5 : d, m, v });
        tie = mods.includes('~');
      } else tie = false;
      t += d;
    }
    if (o.barBeats) {
      const len = t - barStart;
      if (Math.abs(len - o.barBeats) > 1e-6) throw new Error(`melody bar ${bi + 1} "${bars[bi].trim()}" has ${len} beats, expected ${o.barBeats}`);
    }
    barStart = t;
  }
  return out;
}

/** Total length (beats) of a melody line. */
export function lineBeats(src: string, unit = 0.25): number {
  let n = 0;
  for (const raw of src.split(/[\s|]+/).filter((x) => x.length)) {
    const mm = /:([\d./]+)/.exec(raw);
    if (!mm) continue;
    const s = mm[1];
    n += s.includes('/') ? parseFloat(s.split('/')[0]) / parseFloat(s.split('/')[1]) : parseFloat(s);
  }
  return n * unit;
}

/**
 * Time-warps a melody written in one metre to another, bar by bar, with a piecewise-linear map
 * (e.g. a 3/4 waltz bar onto a 4/4 bar: 0→0, 1→1.5, 1.5→2, 2→3, 3→4 gives a tresillo lilt).
 */
export function warp(notes: MelNote[], fromBar: number, toBar: number, map: [number, number][]): MelNote[] {
  const f = (b: number): number => {
    for (let i = 1; i < map.length; i++) {
      const [x0, y0] = map[i - 1];
      const [x1, y1] = map[i];
      if (b <= x1 + 1e-9) return y0 + ((b - x0) / (x1 - x0)) * (y1 - y0);
    }
    return map[map.length - 1][1];
  };
  return notes.map((n) => {
    const bar = Math.floor(n.t / fromBar + 1e-9);
    const p0 = n.t - bar * fromBar;
    const p1 = p0 + n.d;
    const s = bar * toBar + f(p0);
    const e = bar * toBar + f(Math.min(fromBar, p1)) + Math.max(0, p1 - fromBar) * (toBar / fromBar);
    return { ...n, t: s, d: e - s };
  });
}

/** Maps a melody's pitches through a pitch-class table (e.g. major → minor mode change). */
export function remap(notes: MelNote[], table: Record<number, number>, keyPc: number): MelNote[] {
  return notes.map((n) => {
    const rel = (((n.m - keyPc) % 12) + 12) % 12;
    const to = table[rel];
    return to === undefined ? n : { ...n, m: n.m + (to - rel) };
  });
}

/**
 * Second voice under a melody: a chord tone a third (or a sixth) below each note, falling back to
 * the nearest chord tone below — the sweet "duet in thirds" sound.
 */
export function harmonyBelow(mel: MelNote[], spans: ChordSpan[], o: { minGap?: number; prefer?: number[] } = {}): MelNote[] {
  const prefer = o.prefer ?? [3, 4, 8, 9, 5];
  return mel.map((n) => {
    const c = chordAt(spans, n.t);
    let pick = -1;
    for (const iv of prefer) {
      const cand = n.m - iv;
      if (c.pcs.includes(((cand % 12) + 12) % 12)) {
        pick = cand;
        break;
      }
    }
    if (pick < 0) {
      for (let iv = o.minGap ?? 3; iv < 13; iv++) {
        const cand = n.m - iv;
        if (c.pcs.includes(((cand % 12) + 12) % 12)) {
          pick = cand;
          break;
        }
      }
    }
    if (pick < 0) pick = n.m - 12;
    return { ...n, m: pick, v: n.v * 0.8 };
  });
}

/** Smooth guide-tone line (thirds and sevenths) through a chord timeline, one note per chord. */
export function guideTones(spans: ChordSpan[], start: number, lo: number, hi: number): MelNote[] {
  const out: MelNote[] = [];
  let prev = start;
  for (const s of spans) {
    const c = s.c;
    const guides = c.ivs.filter((v) => [3, 4, 10, 11, 9, 5].includes(v % 12)).map((v) => (c.root + v) % 12);
    const pcs = guides.length ? guides : c.pcs;
    let best = prev;
    let bd = Infinity;
    for (const pc of pcs) {
      for (const m of pcIn(pc, lo, hi)) {
        const d = Math.abs(m - prev) + (m === prev ? 0.5 : 0);
        if (d < bd) {
          bd = d;
          best = m;
        }
      }
    }
    out.push({ t: s.t, d: s.d, m: best, v: 0.7 });
    prev = best;
  }
  return out;
}

/** Transposes a chord by k semitones. */
export function transposeChord(c: Chord, k: number): Chord {
  const t = (pc: number): number => (((pc + k) % 12) + 12) % 12;
  return { sym: c.sym, root: t(c.root), bass: t(c.bass), ivs: c.ivs, pcs: c.pcs.map(t) };
}

export function transposeSpans(spans: ChordSpan[], k: number, dt = 0): ChordSpan[] {
  return spans.map((s) => ({ t: s.t + dt, d: s.d, c: transposeChord(s.c, k) }));
}

export function transposeLine(notes: MelNote[], k: number, dt = 0): MelNote[] {
  return notes.map((n) => ({ ...n, m: n.m + k, t: n.t + dt }));
}
