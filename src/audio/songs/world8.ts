/**
 * Music of World 8 — "Formigueiro Real" (the royal anthill) and the story's ending.
 *
 *  - battle8 "Marcha da Guarda Real": a proud F-major march at 116 bpm — snare, tuba and pizz under
 *    a guitar strum; intensity adds the trumpet-ish brass tune (0.5), then horns in harmony, a
 *    glockenspiel and choir (1). The B section turns to B♭.
 *  - boss8 "A Rainha": an epic G-minor theme (128 bpm) — driving string ostinato, timpani and
 *    bass; 0.5 brings the brass theme, 1 the choir and bells.
 *  - cine_anthill: the minor version of the main theme, hushed (harp, cello-ish strings, celesta).
 *  - cine_rainha: the Queen's motif, slow and grand (brass, timpani, choir).
 *  - cine_wedding: the main theme as a triumphant wedding waltz (bells, choir, brass, strings).
 */
import { bassLine, comp, drum, pad, Song, type SongData, waltz } from '../score';
import { bassNote, type ChordSpan, harmonyBelow, parseChords, parseLine } from '../theory';
import { chords, chordsMinor, theme, themeMinor } from './theme';

// ───────────────────────────── battle8 ─────────────────────────────

const M8_A =
  'C5:2 F5:2 A5:3 F5:1 | G5:2 E5:2 C5:4 | D5:2 F5:2 Bb5:3 A5:1 | G5:6 r:2 |' +
  'A5:2 C6:2 A5:2 F5:2 | G5:2 Bb5:2 G5:2 E5:2 | F5:2 A5:2 G5:2 E5:2 | F5:6 r:2';
const M8_B =
  'D5:2 F5:2 Bb5:4 | A5:2 G5:2 F5:4 | G5:2 Bb5:2 D6:3 C6:1 | C6:6 r:2 |' +
  'Bb5:2 A5:2 G5:2 F5:2 | E5:2 G5:2 C6:4 | A5:2 F5:2 G5:2 E5:2 | F5:4 r:2 C5:1 E5:1';
const M8_CH_A = 'F | C | Bb | C | F | C | Bb C | F';
const M8_CH_B = 'Bb | F | Gm | C | Bb | C | F C | F C';

export function battle8(): SongData {
  const s = new Song('battle8', 116, 4, 8101);
  s.bright = true;
  // layer 0: the royal guard marches
  const sn = s.ch('snare', 'snare', { vol: 0.34, pan: -0.2, rev: 0.15 });
  const bd = s.ch('bass drum', 'bdrum', { vol: 0.26, rev: 0.15 });
  const tuba = s.ch('tuba', 'tuba', { vol: 0.42, rev: 0.12 });
  const pz = s.ch('pizz', 'pizz', { vol: 0.56, pan: 0.22, rev: 0.25 });
  const gtr = s.ch('guitar', 'guitar', { vol: 0.68, pan: -0.28, rev: 0.2 });
  // layer 0.5: the brass tune
  const br = s.ch('brass', 'brass', { vol: 0.66, pan: 0.04, rev: 0.3, layer: 0.5 });
  // layer 1: horns in harmony, glockenspiel, choir
  const hn = s.ch('horns', 'brass', { vol: 0.34, pan: -0.15, rev: 0.35, layer: 1 });
  const glk = s.ch('glockenspiel', 'glock', { vol: 0.1, pan: 0.35, rev: 0.4, layer: 1 });
  const cho = s.ch('choir', 'choir', { vol: 0.32, rev: 0.5, layer: 1 });

  const plan: [string, string, number][] = [[M8_A, M8_CH_A, 0], [M8_B, M8_CH_B, 32], [M8_A, M8_CH_A, 64], [M8_B, M8_CH_B, 96]];
  const all: ChordSpan[] = [];
  for (const [mel, ch, t0] of plan) {
    const spans = parseChords(ch, 4, t0);
    all.push(...spans);
    const m = parseLine(mel, { unit: 0.5, barBeats: 4, t0, vel: 0.8 });
    s.notes(br, m, { legato: 0.85, transpose: -12 });
    s.notes(hn, harmonyBelow(m, spans, { prefer: [3, 4, 8, 9] }), { legato: 0.85, vel: 0.8, transpose: -12 });
    s.notes(glk, m.filter((n) => n.d >= 2), { vel: 0.4, maxD: 0.4, transpose: 12 });
    pad(s, cho, spans, { lo: 55, hi: 72, n: 3, v: 0.32 });
  }
  bassLine(s, tuba, all, 'march', { lo: 33, v: 0.8 });
  comp(s, pz, all, { lo: 52, hi: 67, n: 3, step: 0.5, pattern: '.x.x.x.x', v: 0.45, d: 0.2, spread: 0.004 });
  comp(s, gtr, all, { lo: 52, hi: 67, n: 3, step: 1, pattern: 'x.x.', v: 0.42, d: 0.6, spread: 0.012 });
  for (let bar = 0; bar < 32; bar++) {
    const t0 = bar * 4;
    drum(s, sn, bar % 4 === 3 ? 'x.x.x.x.xxx.x.x.' : 'x..xx..xx..xx.x.', { t0, vel: 0.75, humanize: 0.12 });
    drum(s, bd, 'X.......X.......', { t0, vel: 0.8 });
  }
  s.gain = 1.1;
  return s.build(0, 128);
}

// ───────────────────────────── the Queen (boss8, cine_rainha) ─────────────────────────────

const QN_A =
  'G4:2 Bb4:2 D5:3 C5:1 | Bb4:2 A4:2 G4:4 | Eb5:2 D5:2 C5:2 Bb4:2 | A4:6 r:2 |' +
  'G4:2 Bb4:2 D5:2 G5:2 | F5:2 Eb5:2 D5:4 | C5:2 Eb5:2 D5:2 A4:2 | G4:6 r:2';
const QN_B =
  'Bb4:2 D5:2 F5:4 | Eb5:2 D5:2 C5:4 | D5:2 F5:2 Bb5:3 A5:1 | G5:6 r:2 |' +
  'Eb5:2 G5:2 C6:4 | Bb5:2 A5:2 G5:4 | F#5:2 G5:2 A5:2 F#5:2 | G5:4 r:2 D5:1 F#5:1';
const QN_CH_A = 'Gm | Gm | Cm | D | Gm | Bb F | Cm D | Gm';
const QN_CH_B = 'Bb | Cm F | Bb | Gm | Cm | Gm | D7 | Gm D7';

export function boss8(): SongData {
  const s = new Song('boss8', 128, 4, 8202);
  s.bright = true;
  // layer 0: driving ostinato, bass, timpani hits
  const ost = s.ch('strings ostinato', 'pizz', { vol: 0.52, pan: -0.15, rev: 0.25 });
  const bass = s.ch('bass', 'bass', { vol: 0.62, rev: 0.15 });
  const bd = s.ch('bass drum', 'bdrum', { vol: 0.26, rev: 0.2 });
  const sn = s.ch('snare', 'snare', { vol: 0.2, pan: 0.2, rev: 0.2 });
  // layer 0.5: the brass theme
  const br = s.ch('brass', 'brass', { vol: 0.32, pan: 0.04, rev: 0.3, layer: 0.5 });
  const vln = s.ch('violin', 'violin', { vol: 0.22, pan: 0.2, rev: 0.35, layer: 0.5 });
  // layer 1: choir, timpani, bells
  const cho = s.ch('choir', 'choir', { vol: 0.24, rev: 0.5, layer: 1 });
  const timp = s.ch('timpani', 'timp', { vol: 0.4, rev: 0.3, layer: 1 });
  const bell = s.ch('bells', 'bell', { vol: 0.1, pan: 0.3, rev: 0.45, layer: 1 });

  const plan: [string, string, number][] = [[QN_A, QN_CH_A, 0], [QN_B, QN_CH_B, 32], [QN_A, QN_CH_A, 64], [QN_B, QN_CH_B, 96]];
  const all: ChordSpan[] = [];
  for (const [mel, ch, t0] of plan) {
    const spans = parseChords(ch, 4, t0);
    all.push(...spans);
    const m = parseLine(mel, { unit: 0.5, barBeats: 4, t0, vel: 0.8 });
    s.notes(br, m, { legato: 0.85, transpose: -12 });
    s.notes(vln, harmonyBelow(m, spans, { prefer: [3, 4, 8, 9] }), { legato: 0.9, vel: 0.8 });
    s.note(timp, t0, 1.5, bassNote(spans[0].c, 40), 0.6);
    s.note(timp, t0 + 16, 1, bassNote(spans[4].c, 40), 0.55);
    for (let k = 0; k < 32; k += 8) s.note(bell, t0 + k, 1.5, Math.min(85, bassNote(spans[0].c, 67)), 0.3);
  }
  comp(s, ost, all, { lo: 55, hi: 70, n: 3, step: 0.5, pattern: 'xxxxxxxx', v: 0.42, d: 0.18, spread: 0 });
  bassLine(s, bass, all, 'sneak', { lo: 31, v: 0.78 });
  pad(s, cho, all, { lo: 55, hi: 72, n: 3, v: 0.34 });
  for (let bar = 0; bar < 32; bar++) {
    const t0 = bar * 4;
    drum(s, bd, 'X..x....X..x....', { t0, vel: 0.85 });
    drum(s, sn, '....x.......x...', { t0, vel: 0.7 });
  }
  s.gain = 1.3;
  return s.build(0, 128);
}

// ───────────────────────────── cine_anthill ─────────────────────────────

export function cineAnthill(): SongData {
  const s = new Song('cine_anthill', 76, 3, 8303);
  const harpB = s.ch('harp bass', 'harp', { vol: 0.45, pan: -0.15, rev: 0.45 });
  const harp = s.ch('harp', 'harp', { vol: 0.3, pan: -0.3, rev: 0.45 });
  const str = s.ch('strings', 'strings', { vol: 0.34, rev: 0.55 });
  const cel = s.ch('celesta', 'celesta', { vol: 0.42, pan: 0.25, rev: 0.5 });
  const cl = s.ch('clarinet', 'clar', { vol: 0.36, rev: 0.4 });

  s.in('intro');
  for (const [m, v] of [[45, 0.26], [52, 0.24], [57, 0.22], [60, 0.2]] as [number, number][]) s.note(str, 0, 6, m, v);

  s.in('loop');
  const A = chordsMinor(0);
  const B = chordsMinor(48);
  s.notes(cel, themeMinor(0, 0.7));
  waltz(s, harpB, harp, A, { bassLo: 36, lo: 55, hi: 72, n: 3, vb: 0.55, vc: 0.3, chordD: 0.5, alt: true });
  pad(s, str, A, { lo: 48, hi: 67, n: 3, v: 0.3 });
  s.notes(cl, themeMinor(0, 0.7), { t0: 48, legato: 0.95 });
  waltz(s, harpB, harp, B, { bassLo: 36, lo: 55, hi: 72, n: 3, vb: 0.55, vc: 0.3, chordD: 0.5, alt: true });
  pad(s, str, B, { lo: 50, hi: 69, n: 4, v: 0.32 });
  s.note(cel, 94.5, 0.5, 72, 0.45); s.note(cel, 95, 0.5, 76, 0.45); s.note(cel, 95.5, 0.5, 79, 0.45);
  s.gain = 1.2;
  return s.build(6, 96);
}

// ───────────────────────────── cine_rainha ─────────────────────────────

export function cineRainha(): SongData {
  const s = new Song('cine_rainha', 84, 4, 8404);
  const br = s.ch('brass', 'brass', { vol: 0.4, rev: 0.35 });
  const str = s.ch('strings', 'strings', { vol: 0.32, rev: 0.5 });
  const cho = s.ch('choir', 'choir', { vol: 0.24, rev: 0.55 });
  const timp = s.ch('timpani', 'timp', { vol: 0.42, rev: 0.3 });
  const pz = s.ch('pizz', 'pizz', { vol: 0.45, pan: 0.2, rev: 0.3 });

  s.in('intro');
  s.note(timp, 0, 2, 43, 0.6); s.note(timp, 2, 2, 38, 0.55);

  s.in('loop');
  const spans = parseChords(QN_CH_A, 4, 0);
  const m = parseLine(QN_A, { unit: 0.5, barBeats: 4, vel: 0.78 });
  s.notes(br, m, { transpose: -12, legato: 0.85 });
  pad(s, str, spans, { lo: 43, hi: 62, n: 3, v: 0.32 });
  pad(s, cho, spans, { lo: 55, hi: 69, n: 3, v: 0.3 });
  comp(s, pz, spans, { lo: 50, hi: 65, n: 3, step: 1, pattern: 'x.x.', v: 0.45, d: 0.3, spread: 0.004 });
  for (let bar = 0; bar < 8; bar += 2) s.note(timp, bar * 4, 1.5, bassNote(spans[bar].c, 40), 0.55);
  s.note(str, 28, 4.2, 55, 0.3); s.note(str, 28, 4.2, 62, 0.26);
  s.gain = 2.35;
  return s.build(4, 32);
}

// ───────────────────────────── cine_wedding (the ending) ─────────────────────────────

export function cineWedding(): SongData {
  const s = new Song('cine_wedding', 92, 3, 8505);
  const k = 0;
  const br = s.ch('brass', 'brass', { vol: 0.34, rev: 0.4 });
  const bell = s.ch('bells', 'bell', { vol: 0.14, pan: 0.3, rev: 0.5 });
  const cho = s.ch('choir', 'choir', { vol: 0.26, rev: 0.55 });
  const str = s.ch('strings', 'strings', { vol: 0.34, rev: 0.55 });
  const harpB = s.ch('harp bass', 'harp', { vol: 0.5, pan: -0.15, rev: 0.4 });
  const harp = s.ch('harp', 'harp', { vol: 0.32, pan: -0.3, rev: 0.4 });
  const glk = s.ch('celesta', 'celesta', { vol: 0.3, pan: 0.35, rev: 0.5 });

  s.in('intro');
  for (const [t, m] of [[0, 72], [0.5, 76], [1, 79], [1.5, 84]] as [number, number][]) s.note(bell, t, 2, Math.min(85, m - 12), 0.4);
  for (const m of [48, 55, 60, 64]) s.note(str, 0, 6, m, 0.26);

  s.in('loop');
  const A = chords(0, k);
  const B = chords(48, k);
  s.notes(br, theme(k, 0.75), { transpose: -12 });
  waltz(s, harpB, harp, A, { bassLo: 36, lo: 55, hi: 72, n: 3, vb: 0.6, vc: 0.32, chordD: 0.5, alt: true });
  pad(s, str, A, { lo: 50, hi: 69, n: 3, v: 0.3 });
  pad(s, cho, B, { lo: 55, hi: 72, n: 3, v: 0.34 });
  s.notes(glk, theme(k, 0.5), { t0: 48 });
  s.notes(br, harmonyBelow(theme(k, 0.6), chords(0, k), { prefer: [8, 9, 3, 4] }), { t0: 48, legato: 0.9, transpose: -12 });
  waltz(s, harpB, harp, B, { bassLo: 36, lo: 55, hi: 72, n: 3, vb: 0.6, vc: 0.32, chordD: 0.5, alt: true });
  pad(s, str, B, { lo: 53, hi: 72, n: 4, v: 0.32 });
  for (let bar = 0; bar < 32; bar += 4) s.note(bell, bar * 3, 2, 60 + (bar % 8 ? 7 : 12), 0.28);
  s.note(glk, 94.5, 0.5, 72, 0.4); s.note(glk, 95, 0.5, 76, 0.4); s.note(glk, 95.5, 0.5, 79, 0.4);
  s.gain = 2.7;
  return s.build(6, 96);
}
