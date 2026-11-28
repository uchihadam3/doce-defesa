/**
 * Music of World 7 — "Vila dos Biscoitos" (a sunny gingerbread village).
 *
 *  - battle7 "Xote da Vila": a lilting G-major xote at 108 bpm — zabumba, triangle and a bouncy
 *    bass under a viola strum; intensity adds the sanfona tune (0.5), then the flute in thirds,
 *    marimba twinkles and palmas (1). The B section turns to C.
 *  - boss7 "Galope da Madame": a fast, posh E-minor galope (152 bpm) — oom-pah tuba, snare,
 *    pizz; 0.5 brings the sanfona/violin theme, 1 the brass, timpani and choir.
 *  - cine_village: the main theme as a gentle 3/4 on viola and sanfona.
 *  - cine_centopeia: the Madame's galope, slower and sneakier (tuba, pizz, bassoon-ish clarinet).
 */
import { bassLine, comp, drum, pad, Song, type SongData, waltz } from '../score';
import { bassNote, type ChordSpan, harmonyBelow, parseChords, parseLine } from '../theory';
import { chords, theme } from './theme';

// ───────────────────────────── battle7 ─────────────────────────────

const X7_A =
  'D5:2 G5:2 B5:2 A5:1 G5:1 | F#5:2 E5:2 D5:4 | E5:2 G5:2 C6:2 B5:1 A5:1 | B5:6 r:2 |' +
  'A5:2 F#5:2 D5:2 E5:1 F#5:1 | G5:2 B5:2 A5:2 G5:1 E5:1 | D5:2 E5:2 F#5:2 A5:2 | G5:6 r:2';
const X7_B =
  'E5:2 G5:2 C6:4 | B5:2 A5:2 G5:4 | A5:2 C6:2 E6:2 D6:1 C6:1 | B5:6 r:2 |' +
  'C6:2 B5:2 A5:2 G5:2 | F#5:2 G5:2 A5:4 | B5:2 A5:2 G5:2 F#5:2 | G5:4 r:2 D5:1 F#5:1';
const X7_CH_A = 'G | D7 | C | G | D | G Em | Am D7 | G';
const X7_CH_B = 'C | G | Am | Em | C | D | D7 | G D7';

export function battle7(): SongData {
  const s = new Song('battle7', 108, 4, 7101);
  s.bright = true;
  // layer 0: the xote trio + viola
  const zab = s.ch('zabumba', 'zab', { vol: 0.5, rev: 0.12 });
  const tak = s.ch('zabumba rim', 'zabtak', { vol: 0.24, pan: 0.1, rev: 0.12 });
  const tri = s.ch('triangle', 'triw', { vol: 0.16, pan: -0.35, rev: 0.15 });
  const bass = s.ch('bass', 'bass', { vol: 0.62, rev: 0.12 });
  const vio = s.ch('viola', 'viola', { vol: 0.5, pan: 0.25, rev: 0.2 });
  // layer 0.5: the sanfona tune
  const san = s.ch('sanfona', 'sanfona', { vol: 0.64, pan: 0.04, rev: 0.25, layer: 0.5 });
  // layer 1: flute in thirds, marimba, palmas
  const fl = s.ch('flute', 'flute', { vol: 0.36, pan: -0.15, rev: 0.3, layer: 1 });
  const mar = s.ch('marimba', 'marimba', { vol: 0.22, pan: 0.3, rev: 0.25, layer: 1 });
  const clp = s.ch('palmas', 'clap', { vol: 0.14, pan: 0.15, rev: 0.2, layer: 1 });

  const plan: [string, string, number][] = [[X7_A, X7_CH_A, 0], [X7_B, X7_CH_B, 32], [X7_A, X7_CH_A, 64], [X7_B, X7_CH_B, 96]];
  const all: ChordSpan[] = [];
  for (const [mel, ch, t0] of plan) {
    const spans = parseChords(ch, 4, t0);
    all.push(...spans);
    const m = parseLine(mel, { unit: 0.5, barBeats: 4, t0, vel: 0.8 });
    s.notes(san, m, { legato: 0.85 });
    s.notes(fl, harmonyBelow(m, spans, { prefer: [3, 4, 8, 9] }), { legato: 0.9, vel: 0.8 });
    s.notes(mar, m.filter((n) => n.d >= 2), { vel: 0.5, maxD: 0.4 });
  }
  bassLine(s, bass, all, 'baiao', { lo: 36, v: 0.78 });
  comp(s, vio, all, { lo: 55, hi: 71, n: 3, step: 0.5, pattern: 'x.xx.x.x', v: 0.45, d: 0.3, spread: 0.01 });
  for (let bar = 0; bar < 32; bar++) {
    const t0 = bar * 4;
    drum(s, zab, 'X..x....X..x..x.', { t0, vel: 0.85 });
    drum(s, tak, '....x.......x...', { t0, vel: 0.7 });
    drum(s, tri, 'x-o-x-o-x-o-x-o-', { t0, vel: 0.7, humanize: 0.15 });
    drum(s, clp, '....x.......x...', { t0, vel: 0.7 });
  }
  s.gain = 0.95;
  return s.build(0, 128);
}

// ───────────────────────────── the Madame's galope (boss7, cine_centopeia) ─────────────────────────────

const GL_A =
  'B4:1 E5:1 G5:1 B5:1 A5:2 G5:2 | F#5:1 G5:1 A5:1 F#5:1 D#5:4 | E5:1 F#5:1 G5:1 A5:1 B5:2 C6:2 | B5:6 r:2 |' +
  'C6:2 B5:2 A5:2 G5:2 | A5:2 G5:2 F#5:2 E5:2 | F#5:1 G5:1 A5:1 F#5:1 D#5:2 F#5:2 | E5:6 r:2';
const GL_B =
  'G5:2 B5:2 D6:4 | C6:2 B5:2 A5:4 | A5:2 C6:2 E6:4 | D6:2 C6:2 B5:4 |' +
  'C6:2 A5:2 F#5:2 A5:2 | B5:2 G5:2 E5:2 G5:2 | F#5:2 A5:2 C6:2 B5:1 A5:1 | B5:4 r:2 B4:1 D#5:1';
const GL_CH_A = 'Em | B7 | Em | Em | Am | Em | B7 | Em';
const GL_CH_B = 'G | Am | D | G | Am | Em | B7 | Em B7';

export function boss7(): SongData {
  const s = new Song('boss7', 152, 4, 7202);
  s.bright = true;
  // layer 0: oom-pah, snare, pizz
  const tuba = s.ch('tuba', 'tuba', { vol: 0.5, rev: 0.12 });
  const sn = s.ch('snare', 'snare', { vol: 0.26, pan: -0.2, rev: 0.15 });
  const pz = s.ch('pizz', 'pizz', { vol: 0.5, pan: 0.22, rev: 0.25 });
  const bd = s.ch('bass drum', 'bdrum', { vol: 0.24, rev: 0.15 });
  // layer 0.5: sanfona + violin theme
  const san = s.ch('sanfona', 'sanfona', { vol: 0.4, pan: 0.04, rev: 0.25, layer: 0.5 });
  const vln = s.ch('violin', 'violin', { vol: 0.24, pan: 0.2, rev: 0.3, layer: 0.5 });
  // layer 1: brass, timpani, choir
  const br = s.ch('brass', 'brass', { vol: 0.24, pan: -0.15, rev: 0.3, layer: 1 });
  const timp = s.ch('timpani', 'timp', { vol: 0.38, rev: 0.3, layer: 1 });
  const cho = s.ch('choir', 'choir', { vol: 0.22, rev: 0.5, layer: 1 });

  const plan: [string, string, number][] = [[GL_A, GL_CH_A, 0], [GL_B, GL_CH_B, 32], [GL_A, GL_CH_A, 64], [GL_B, GL_CH_B, 96]];
  const all: ChordSpan[] = [];
  for (const [mel, ch, t0] of plan) {
    const spans = parseChords(ch, 4, t0);
    all.push(...spans);
    const m = parseLine(mel, { unit: 0.5, barBeats: 4, t0, vel: 0.8 });
    s.notes(san, m, { legato: 0.8 });
    s.notes(vln, harmonyBelow(m, spans, { prefer: [3, 4, 8, 9] }), { legato: 0.85, vel: 0.8 });
    s.note(timp, t0, 1.5, bassNote(spans[0].c, 40), 0.6);
    s.note(timp, t0 + 16, 1, bassNote(spans[4].c, 40), 0.55);
  }
  bassLine(s, tuba, all, 'march', { lo: 33, v: 0.8 });
  comp(s, pz, all, { lo: 52, hi: 67, n: 3, step: 0.5, pattern: '.x.x.x.x', v: 0.5, d: 0.2, spread: 0.004 });
  comp(s, br, all, { lo: 53, hi: 69, n: 3, step: 1, pattern: '.x.x', v: 0.45, d: 0.3, spread: 0, rootless: false });
  pad(s, cho, all, { lo: 57, hi: 72, n: 3, v: 0.34 });
  for (let bar = 0; bar < 32; bar++) {
    const t0 = bar * 4;
    drum(s, sn, '..x...x...x...x.', { t0, vel: 0.8 });
    drum(s, bd, 'x...x...x...x...', { t0, vel: 0.75 });
  }
  s.gain = 0.92;
  return s.build(0, 128);
}

// ───────────────────────────── cine_village ─────────────────────────────

export function cineVillage(): SongData {
  const s = new Song('cine_village', 84, 3, 7303);
  const k = 5;
  const vio = s.ch('guitar', 'guitar', { vol: 0.85, rev: 0.35 });
  const san = s.ch('sanfona', 'sanfona', { vol: 0.32, rev: 0.35 });
  const harpB = s.ch('harp bass', 'harp', { vol: 0.42, pan: -0.15, rev: 0.4 });
  const harp = s.ch('harp', 'harp', { vol: 0.28, pan: -0.3, rev: 0.4 });
  const str = s.ch('strings', 'strings', { vol: 0.3, rev: 0.5 });
  const tri = s.ch('surdo', 'surdo', { vol: 0.24, rev: 0.3 });

  s.in('intro');
  for (const [m, v] of [[48, 0.26], [55, 0.24], [60, 0.22], [64, 0.2]] as [number, number][]) s.note(str, 0, 6, m, v);
  s.note(tri, 0, 1, 48, 0.5); s.note(tri, 3, 1, 48, 0.4);

  s.in('loop');
  const A = chords(0, k);
  const B = chords(48, k);
  s.notes(vio, theme(k, 0.7));
  waltz(s, harpB, harp, A, { bassLo: 36, lo: 55, hi: 72, n: 3, vb: 0.55, vc: 0.3, chordD: 0.5, alt: true });
  pad(s, str, A, { lo: 50, hi: 69, n: 3, v: 0.26 });
  s.notes(san, theme(k, 0.7), { t0: 48, legato: 0.95 });
  s.notes(vio, harmonyBelow(theme(k, 0.5), chords(0, k), { prefer: [8, 9, 3, 4] }), { t0: 48, legato: 0.9 });
  waltz(s, harpB, harp, B, { bassLo: 36, lo: 55, hi: 72, n: 3, vb: 0.55, vc: 0.3, chordD: 0.5, alt: true });
  pad(s, str, B, { lo: 53, hi: 72, n: 4, v: 0.28 });
  for (let bar = 0; bar < 32; bar++) s.note(tri, bar * 3, 0.5, 48, bar % 4 === 0 ? 0.45 : 0.25);
  s.note(vio, 94.5, 0.5, 76, 0.45); s.note(vio, 95, 0.5, 79, 0.45); s.note(vio, 95.5, 0.5, 83, 0.45);
  s.gain = 2.05;
  return s.build(6, 96);
}

// ───────────────────────────── cine_centopeia ─────────────────────────────

export function cineCentopeia(): SongData {
  const s = new Song('cine_centopeia', 110, 4, 7404);
  const tuba = s.ch('tuba', 'tuba', { vol: 0.5, rev: 0.2 });
  const pz = s.ch('pizz', 'pizz', { vol: 0.5, pan: 0.22, rev: 0.3 });
  const bcl = s.ch('bass clarinet', 'bclar', { vol: 0.46, rev: 0.25 });
  const str = s.ch('strings', 'strings', { vol: 0.28, rev: 0.5 });
  const wb = s.ch('woodblock', 'wblock', { vol: 0.14, pan: 0.35, rev: 0.2 });

  s.in('intro');
  s.notes(pz, parseLine('B4:1 r:1 E5:1 r:1 G5:2 r:2', { unit: 0.5, barBeats: 4, vel: 0.5 }));

  s.in('loop');
  const spans = parseChords(GL_CH_A, 4, 0);
  const m = parseLine(GL_A, { unit: 0.5, barBeats: 4, vel: 0.78 });
  s.notes(bcl, m, { transpose: -12, legato: 0.75 });
  bassLine(s, tuba, spans, 'march', { lo: 33, v: 0.75 });
  comp(s, pz, spans, { lo: 52, hi: 67, n: 3, step: 0.5, pattern: '.x.x.x.x', v: 0.45, d: 0.2, spread: 0.004 });
  pad(s, str, spans, { lo: 48, hi: 64, n: 3, v: 0.28 });
  for (let bar = 0; bar < 8; bar++) drum(s, wb, '..x...x...x.x.x.', { t0: bar * 4, vel: 0.6, humanize: 0.3 });
  s.note(str, 28, 4.2, 59, 0.28); s.note(str, 28, 4.2, 63, 0.24);
  // ponte para a volta do loop
  for (const [t, m] of [[30, 59], [30.5, 63], [31, 66], [31.5, 63]] as [number, number][]) { s.note(pz, t, 0.3, m, 0.55); s.note(bcl, t, 0.45, m - 12, 0.5); }
  s.note(tuba, 30, 1, 35, 0.7); s.note(tuba, 31, 1, 40, 0.7);
  s.gain = 1.05;
  return s.build(4, 32);
}
