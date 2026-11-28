/**
 * Music of Secret World III — "O Banquete Proibido" (the forbidden feast).
 *
 *  - battle81 "Valsa do Banquete": a grand B♭-major waltz at 160 bpm (3/4) — oom-pah-pah tuba and
 *    pizz/harp, strings pad; 0.5 brings the violin tune, 1 the brass answer and glockenspiel.
 *  - boss81 "O Rei Escaravelho": a pompous G-minor processional (112 bpm) — ostinato, bass, timpani
 *    and snare; 0.5 brass and violin, 1 choir and bells.
 *  - cine_feast: the waltz soft and elegant (harp, flute, strings, celesta).
 *  - cine_escaravelho: the King's motif, grand and slow.
 */
import { bassLine, comp, drum, pad, Song, type SongData, waltz } from '../score';
import { bassNote, type ChordSpan, harmonyBelow, parseChords, parseLine } from '../theory';

// ───────────────────────────── battle81 ─────────────────────────────

const VB_A =
  'F5:2 Bb5:2 D6:2 | C6:4 Bb5:2 | A5:2 C6:2 Eb6:2 | D6:6 |' +
  'G5:2 Bb5:2 Eb6:2 | D6:4 C6:2 | Bb5:2 A5:2 C6:2 | Bb5:6 |' +
  'D5:2 F5:2 Bb5:2 | A5:4 G5:2 | F5:2 G5:2 A5:2 | Bb5:4 C6:2 |' +
  'D6:2 C6:2 Bb5:2 | A5:2 G5:2 F5:2 | G5:2 A5:2 C6:2 | Bb5:6';
const VB_B =
  'Eb6:4 D6:2 | C6:4 Bb5:2 | Bb5:4 A5:2 | G5:6 |' +
  'C6:4 Bb5:2 | A5:4 G5:2 | F5:2 G5:2 A5:2 | F5:6 |' +
  'Bb5:2 C6:2 D6:2 | Eb6:4 D6:2 | C6:2 D6:2 Eb6:2 | F6:4 D6:2 |' +
  'Eb6:2 D6:2 C6:2 | Bb5:2 A5:2 G5:2 | A5:2 C6:2 A5:2 | Bb5:6';
const VB_CH_A = 'Bb | Bb | F | Bb | Eb | Bb | F | Bb | Bb | F | F | Bb | Bb | F | C7 F | Bb';
const VB_CH_B = 'Cm | F | F | Gm | F | F | F | F | Bb | Eb | Cm | Bb | Cm | Gm | F | Bb';

export function battle81(): SongData {
  const s = new Song('battle81', 160, 3, 8101 + 80);
  s.bright = true;
  // layer 0: the grand waltz
  const tuba = s.ch('tuba', 'tuba', { vol: 0.32, rev: 0.15 });
  const pz = s.ch('pizz', 'pizz', { vol: 0.58, pan: 0.2, rev: 0.25 });
  const harp = s.ch('harp', 'harp', { vol: 0.5, pan: -0.25, rev: 0.35 });
  const str = s.ch('strings', 'strings', { vol: 0.26, rev: 0.45 });
  const tri = s.ch('triangle', 'triw', { vol: 0.1, pan: 0.35, rev: 0.3 });
  // layer 0.5: violin tune
  const vln = s.ch('violin', 'violin', { vol: 0.46, pan: 0.05, rev: 0.35, layer: 0.5 });
  // layer 1: brass answer and glockenspiel
  const br = s.ch('brass', 'brass', { vol: 0.3, pan: -0.1, rev: 0.35, layer: 1 });
  const glk = s.ch('glockenspiel', 'glock', { vol: 0.07, pan: 0.35, rev: 0.45, layer: 1 });

  const plan: [string, string, number][] = [[VB_A, VB_CH_A, 0], [VB_B, VB_CH_B, 48], [VB_A, VB_CH_A, 96], [VB_B, VB_CH_B, 144]];
  const all: ChordSpan[] = [];
  for (const [mel, ch, t0] of plan) {
    const spans = parseChords(ch, 3, t0);
    all.push(...spans);
    const m = parseLine(mel, { unit: 0.5, barBeats: 3, t0, vel: 0.8 });
    s.notes(vln, m, { legato: 0.9 });
    s.notes(br, harmonyBelow(m, spans, { prefer: [3, 4, 8, 9] }), { legato: 0.85, vel: 0.75, transpose: -12 });
    s.notes(glk, m.filter((n) => n.d >= 2), { vel: 0.3, maxD: 0.3 });
  }
  waltz(s, tuba, pz, all, { bassLo: 34, lo: 53, hi: 70, n: 3, vb: 0.7, vc: 0.4, chordD: 0.4, alt: true });
  comp(s, harp, all, { lo: 58, hi: 77, n: 3, step: 1, pattern: 'x..', v: 0.35, d: 0.8, spread: 0.03 });
  pad(s, str, all, { lo: 50, hi: 67, n: 3, v: 0.26 });
  for (let bar = 0; bar < 64; bar++) drum(s, tri, 'x.....', { t0: bar * 3, vel: 0.45 });
  s.gain = 1.5;
  return s.build(0, 192);
}

// ───────────────────────────── the King (boss81, cine_escaravelho) ─────────────────────────────

const KS_A =
  'G4:2 G4:1 A4:1 Bb4:2 D5:2 | C5:2 Bb4:2 A4:4 | Bb4:2 C5:2 D5:2 G5:2 | F#5:6 r:2 |' +
  'G5:2 F5:1 Eb5:1 D5:2 Bb4:2 | C5:2 A4:2 F#4:4 | G4:2 A4:2 Bb4:2 F#4:2 | G4:6 r:2';
const KS_B =
  'Eb5:2 D5:1 C5:1 Bb4:2 G4:2 | F4:2 A4:2 C5:4 | D5:2 F5:2 Bb5:3 A5:1 | G5:6 r:2 |' +
  'C5:2 Eb5:2 G5:4 | F#5:2 G5:2 A5:4 | Bb5:2 A5:2 G5:2 F#5:2 | G5:4 r:2 D5:1 F#5:1';
const KS_CH_A = 'Gm | Cm D | Gm | D | Eb Bb | Cm D | Gm D | Gm';
const KS_CH_B = 'Eb | F | Bb | Gm | Cm | D | Gm D | Gm D7';

export function boss81(): SongData {
  const s = new Song('boss81', 112, 4, 8202 + 80);
  s.bright = true;
  const ost = s.ch('strings ostinato', 'pizz', { vol: 0.5, pan: -0.15, rev: 0.25 });
  const bass = s.ch('bass', 'bass', { vol: 0.6, rev: 0.15 });
  const timp0 = s.ch('timpani low', 'timp', { vol: 0.34, rev: 0.25 });
  const sn = s.ch('snare', 'snare', { vol: 0.2, pan: 0.2, rev: 0.2 });
  const br = s.ch('brass', 'brass', { vol: 0.34, pan: 0.04, rev: 0.3, layer: 0.5 });
  const vln = s.ch('violin', 'violin', { vol: 0.22, pan: 0.2, rev: 0.35, layer: 0.5 });
  const cho = s.ch('choir', 'choir', { vol: 0.24, rev: 0.5, layer: 1 });
  const bell = s.ch('bells', 'bell', { vol: 0.1, pan: 0.3, rev: 0.45, layer: 1 });

  const plan: [string, string, number][] = [[KS_A, KS_CH_A, 0], [KS_B, KS_CH_B, 32], [KS_A, KS_CH_A, 64], [KS_B, KS_CH_B, 96]];
  const all: ChordSpan[] = [];
  for (const [mel, ch, t0] of plan) {
    const spans = parseChords(ch, 4, t0);
    all.push(...spans);
    const m = parseLine(mel, { unit: 0.5, barBeats: 4, t0, vel: 0.8 });
    s.notes(br, m, { legato: 0.85 });
    s.notes(vln, harmonyBelow(m, spans, { prefer: [3, 4, 8, 9] }), { legato: 0.9, vel: 0.8, transpose: 12 });
    for (let k = 0; k < 32; k += 8) s.note(bell, t0 + k, 1.5, Math.min(84, bassNote(spans[0].c, 64)), 0.3);
  }
  comp(s, ost, all, { lo: 55, hi: 70, n: 3, step: 0.5, pattern: 'x.x.x.xx', v: 0.42, d: 0.18, spread: 0 });
  bassLine(s, bass, all, 'march', { lo: 31, v: 0.8 });
  pad(s, cho, all, { lo: 55, hi: 72, n: 3, v: 0.34 });
  for (let bar = 0; bar < 32; bar++) {
    const t0 = bar * 4;
    s.note(timp0, t0, 1, bassNote(all[Math.min(all.length - 1, bar)].c, 40), 0.55);
    drum(s, sn, 'x..xx...x..xx.x.', { t0, vel: 0.65 });
  }
  s.gain = 1.3;
  return s.build(0, 128);
}

// ───────────────────────────── cine_feast ─────────────────────────────

export function cineFeast(): SongData {
  const s = new Song('cine_feast', 132, 3, 8303 + 80);
  const harpB = s.ch('harp bass', 'harp', { vol: 0.45, pan: -0.15, rev: 0.45 });
  const harp = s.ch('harp', 'harp', { vol: 0.3, pan: -0.3, rev: 0.45 });
  const fl = s.ch('flute', 'flute', { vol: 0.4, rev: 0.45 });
  const str = s.ch('strings', 'strings', { vol: 0.28, rev: 0.55 });
  const cel = s.ch('celesta', 'celesta', { vol: 0.28, pan: 0.3, rev: 0.5 });

  s.in('intro');
  for (const [t, m] of [[0, 70], [1, 74], [2, 77]] as [number, number][]) s.note(cel, t, 1, m, 0.35);

  s.in('loop');
  const A = parseChords(VB_CH_A, 3, 0);
  const m = parseLine(VB_A, { unit: 0.5, barBeats: 3, vel: 0.72 });
  s.notes(fl, m, { legato: 0.92, transpose: -12 });
  s.notes(cel, m.filter((n) => n.d >= 4), { vel: 0.3, maxD: 0.6 });
  waltz(s, harpB, harp, A, { bassLo: 34, lo: 53, hi: 70, n: 3, vb: 0.55, vc: 0.3, chordD: 0.5, alt: true });
  pad(s, str, A, { lo: 50, hi: 67, n: 3, v: 0.28 });
  s.gain = 1.78;
  return s.build(3, 48);
}

// ───────────────────────────── cine_escaravelho ─────────────────────────────

export function cineEscaravelho(): SongData {
  const s = new Song('cine_escaravelho', 84, 4, 8404 + 80);
  const br = s.ch('brass', 'brass', { vol: 0.4, rev: 0.35 });
  const str = s.ch('strings', 'strings', { vol: 0.32, rev: 0.5 });
  const cho = s.ch('choir', 'choir', { vol: 0.24, rev: 0.55 });
  const timp = s.ch('timpani', 'timp', { vol: 0.42, rev: 0.3 });
  const pz = s.ch('pizz', 'pizz', { vol: 0.45, pan: 0.2, rev: 0.3 });

  s.in('intro');
  s.note(timp, 0, 2, 43, 0.6); s.note(timp, 2, 2, 38, 0.55);

  s.in('loop');
  const spans = parseChords(KS_CH_A, 4, 0);
  const m = parseLine(KS_A, { unit: 0.5, barBeats: 4, vel: 0.78 });
  s.notes(br, m, { legato: 0.85 });
  pad(s, str, spans, { lo: 43, hi: 62, n: 3, v: 0.32 });
  pad(s, cho, spans, { lo: 55, hi: 69, n: 3, v: 0.3 });
  comp(s, pz, spans, { lo: 50, hi: 65, n: 3, step: 1, pattern: 'x.x.', v: 0.45, d: 0.3, spread: 0.004 });
  for (let bar = 0; bar < 8; bar += 2) s.note(timp, bar * 4, 1.5, bassNote(spans[bar].c, 40), 0.55);
  s.note(str, 28, 4.2, 55, 0.3); s.note(str, 28, 4.2, 62, 0.26);
  s.gain = 2.0;
  return s.build(4, 32);
}
