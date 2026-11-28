/**
 * Music of World 6 — "Vulcão de Caramelo" (a bubbling caramel volcano at sunset).
 *
 *  - battle6 "Frevo do Caramelo": a hot B♭-major frevo at 144 bpm — tuba march bass, the snare's
 *    rolling frevo groove and surdo; intensity adds the clarinet tune (0.5), then brass answering in
 *    harmony, palmas and the cymbal-free brightness of the agogô (1). The B section turns to E♭.
 *  - boss6 "Maracatu do General": a heavy D-minor maracatu (96 bpm) — alfaias (surdo/bass drum),
 *    gonguê (agogô) and caixa; 0.5 brings the violin theme and brass stabs, 1 the timpani, choir
 *    and full strings.
 *  - cine_volcano: the main theme as a warm 3/4 on marimba and strings.
 *  - cine_escorpiao: the General's maracatu, slower and darker (bass clarinet, timpani, gonguê).
 */
import { arp, bassLine, comp, drum, pad, Song, type SongData, waltz } from '../score';
import { bassNote, type ChordSpan, harmonyBelow, parseChords, parseLine } from '../theory';
import { chords, theme } from './theme';

// ───────────────────────────── battle6 ─────────────────────────────

const F6_A =
  'F5:1 G5:1 F5:1 D5:1 Bb4:2 D5:2 | C5:1 D5:1 C5:1 A4:1 F4:2 A4:2 | Bb4:1 C5:1 D5:1 Eb5:1 F5:2 G5:2 | F5:6 r:2 |' +
  'G5:1 A5:1 G5:1 Eb5:1 C5:2 Eb5:2 | F5:1 G5:1 F5:1 D5:1 Bb4:2 D5:2 | C5:1 D5:1 Eb5:1 C5:1 A4:2 C5:2 | Bb4:6 r:2';
const F6_B =
  'Eb5:2 G5:2 Bb5:2 G5:2 | F5:2 D5:2 Bb4:4 | C5:1 Eb5:1 G5:1 Eb5:1 C5:2 Eb5:2 | D5:6 r:2 |' +
  'Eb5:2 G5:2 Bb5:2 C6:2 | A5:2 F5:2 C5:4 | D5:1 Eb5:1 F5:1 G5:1 A5:2 C6:2 | Bb5:4 F5:1 G5:1 A5:1 F5:1';
const F6_CH_A = 'Bb | F7 | Bb Eb | F | Cm | Bb | F7 | Bb';
const F6_CH_B = 'Eb | Bb | Cm | Gm | Eb | F | F7 | Bb F7';

export function battle6(): SongData {
  const s = new Song('battle6', 144, 4, 6101);
  s.bright = true;
  // layer 0: the frevo street band
  const tuba = s.ch('tuba', 'tuba', { vol: 0.42, rev: 0.12 });
  const sn = s.ch('snare', 'snare', { vol: 0.42, pan: -0.2, rev: 0.15 });
  const cav = s.ch('cavaquinho', 'cav', { vol: 0.48, pan: -0.3, rev: 0.18 });
  const sur = s.ch('surdo', 'surdo', { vol: 0.42, rev: 0.15 });
  const gtr = s.ch('guitar', 'guitar', { vol: 0.62, pan: 0.28, rev: 0.2 });
  // layer 0.5: the clarinet tune
  const cl = s.ch('clarinet', 'clar', { vol: 0.44, pan: 0.04, rev: 0.3, layer: 0.5 });
  // layer 1: brass answers, palmas, agogô
  const br = s.ch('brass', 'brass', { vol: 0.34, pan: -0.15, rev: 0.3, layer: 1 });
  const clp = s.ch('palmas', 'clap', { vol: 0.14, pan: 0.15, rev: 0.2, layer: 1 });
  const ag = s.ch('agogô', 'agogo', { vol: 0.1, pan: 0.35, rev: 0.2, layer: 1 });

  const plan: [string, string, number][] = [[F6_A, F6_CH_A, 0], [F6_B, F6_CH_B, 32], [F6_A, F6_CH_A, 64], [F6_B, F6_CH_B, 96]];
  const all: ChordSpan[] = [];
  for (const [mel, ch, t0] of plan) {
    const spans = parseChords(ch, 4, t0);
    all.push(...spans);
    const m = parseLine(mel, { unit: 0.5, barBeats: 4, t0, vel: 0.8 });
    s.notes(cl, m, { legato: 0.85 });
    s.notes(br, harmonyBelow(m, spans, { prefer: [3, 4, 8, 9] }), { legato: 0.8, vel: 0.8, transpose: -12 });
  }
  bassLine(s, tuba, all, 'march', { lo: 34, v: 0.8 });
  comp(s, gtr, all, { lo: 52, hi: 67, n: 3, step: 0.5, pattern: '.x.x.x.x', v: 0.42, d: 0.3, spread: 0.008 });
  comp(s, cav, all, { lo: 62, hi: 76, n: 3, step: 0.25, pattern: 'x.xx.xx.x.xx.x.x', v: 0.4, d: 0.12, spread: 0.004 });
  for (let bar = 0; bar < 32; bar++) {
    const t0 = bar * 4;
    drum(s, sn, 'x-xx-x-xx-xx-x-x', { t0, vel: 0.7, humanize: 0.15 });
    drum(s, sur, '....X.......X..o', { t0, vel: 0.85 });
    drum(s, clp, '....x.......x...', { t0, vel: 0.7 });
    drum(s, ag, 'x..x..x...x.x...', { t0, vel: 0.6 });
  }
  s.gain = 0.95;
  return s.build(0, 128);
}

// ───────────────────────────── the General's maracatu (boss6, cine_escorpiao) ─────────────────────────────

const MR_A =
  'D5:2 F5:2 A5:3 G5:1 | F5:2 E5:2 D5:4 | C5:2 D5:2 E5:2 F5:2 | E5:6 r:2 |' +
  'D5:2 F5:2 A5:2 C6:2 | Bb5:2 A5:2 G5:4 | F5:2 E5:2 C#5:2 E5:2 | D5:6 r:2';
const MR_B =
  'F5:2 A5:2 C6:4 | Bb5:2 A5:2 G5:4 | A5:2 G5:2 F5:2 E5:2 | F5:6 r:2 |' +
  'G5:2 Bb5:2 D6:4 | C6:2 Bb5:2 A5:4 | G5:2 F5:2 E5:2 C#5:2 | D5:4 r:2 A4:1 C#5:1';
const MR_CH_A = 'Dm | Dm | C | A7 | Dm | Gm | A7 | Dm';
const MR_CH_B = 'F | Gm | C | F | Gm | Dm | A7 | Dm A7';

export function boss6(): SongData {
  const s = new Song('boss6', 96, 4, 6202);
  s.bright = true;
  // layer 0: the baque — alfaias, gonguê, caixa, bass
  const alf = s.ch('alfaia', 'surdo', { vol: 0.66, rev: 0.18 });
  const bd = s.ch('alfaia low', 'bdrum', { vol: 0.3, rev: 0.2 });
  const gong = s.ch('gonguê', 'agogo', { vol: 0.12, pan: 0.3, rev: 0.2 });
  const cx = s.ch('caixa', 'snare', { vol: 0.14, pan: -0.25, rev: 0.18 });
  const bass = s.ch('bass', 'bass', { vol: 0.6, rev: 0.15 });
  // layer 0.5: violin theme, brass stabs
  const vln = s.ch('violin', 'violin', { vol: 0.36, pan: 0.05, rev: 0.35, layer: 0.5 });
  const br = s.ch('brass', 'brass', { vol: 0.24, pan: -0.12, rev: 0.3, layer: 0.5 });
  // layer 1: timpani, choir, strings
  const timp = s.ch('timpani', 'timp', { vol: 0.4, rev: 0.3, layer: 1 });
  const cho = s.ch('choir', 'choir', { vol: 0.24, rev: 0.5, layer: 1 });
  const str = s.ch('strings', 'strings', { vol: 0.28, rev: 0.45, layer: 1 });

  const plan: [string, string, number][] = [[MR_A, MR_CH_A, 0], [MR_B, MR_CH_B, 32], [MR_A, MR_CH_A, 64], [MR_B, MR_CH_B, 96]];
  const all: ChordSpan[] = [];
  for (const [mel, ch, t0] of plan) {
    const spans = parseChords(ch, 4, t0);
    all.push(...spans);
    const m = parseLine(mel, { unit: 0.5, barBeats: 4, t0, vel: 0.8 });
    s.notes(vln, m, { legato: 0.85 });
    s.note(timp, t0, 1.5, bassNote(spans[0].c, 40), 0.6);
    s.note(timp, t0 + 16, 1, bassNote(spans[4].c, 40), 0.55);
  }
  comp(s, br, all, { lo: 53, hi: 69, n: 3, step: 0.5, pattern: 'x..x....', v: 0.5, d: 0.3, spread: 0, rootless: false });
  bassLine(s, bass, all, 'sneak', { lo: 33, v: 0.75 });
  pad(s, str, all, { lo: 48, hi: 67, n: 4, v: 0.3 });
  pad(s, cho, all, { lo: 57, hi: 72, n: 3, v: 0.34 });
  for (let bar = 0; bar < 32; bar++) {
    const t0 = bar * 4;
    drum(s, alf, 'X..x..x.X...x.x.', { t0, vel: 0.85 });
    drum(s, bd, 'X.......X.......', { t0, vel: 0.8 });
    drum(s, gong, 'x..x..x...x.x...', { t0, vel: 0.65 });
    drum(s, cx, 'xxx.xxx.xxx.x.x.', { t0, vel: 0.55, humanize: 0.2 });
  }
  s.gain = 0.92;
  return s.build(0, 128);
}

// ───────────────────────────── cine_volcano ─────────────────────────────

export function cineVolcano(): SongData {
  const s = new Song('cine_volcano', 80, 3, 6303);
  const k = -2;
  const mar = s.ch('marimba', 'marimba', { vol: 0.6, rev: 0.4 });
  const harpB = s.ch('harp bass', 'harp', { vol: 0.42, pan: -0.15, rev: 0.4 });
  const harp = s.ch('harp', 'harp', { vol: 0.3, pan: -0.3, rev: 0.45 });
  const str = s.ch('strings', 'strings', { vol: 0.32, rev: 0.55 });
  const cl = s.ch('clarinet', 'clar', { vol: 0.34, rev: 0.4 });
  const sur = s.ch('surdo', 'surdo', { vol: 0.3, rev: 0.3 });

  s.in('intro');
  for (const [m, v] of [[46, 0.26], [53, 0.24], [58, 0.22], [62, 0.2]] as [number, number][]) s.note(str, 0, 6, m, v);
  s.note(sur, 0, 1, 48, 0.6); s.note(sur, 3, 1, 48, 0.5);

  s.in('loop');
  const A = chords(0, k);
  const B = chords(48, k);
  s.notes(mar, theme(k, 0.7));
  waltz(s, harpB, harp, A, { bassLo: 36, lo: 55, hi: 72, n: 3, vb: 0.55, vc: 0.3, chordD: 0.5, alt: true });
  pad(s, str, A, { lo: 48, hi: 67, n: 3, v: 0.28 });
  s.notes(cl, theme(k, 0.7), { t0: 48, legato: 0.95 });
  s.notes(mar, harmonyBelow(theme(k, 0.5), chords(0, k), { prefer: [8, 9, 3, 4] }), { t0: 48, legato: 0.9 });
  waltz(s, harpB, harp, B, { bassLo: 36, lo: 55, hi: 72, n: 3, vb: 0.55, vc: 0.3, chordD: 0.5, alt: true });
  pad(s, str, B, { lo: 51, hi: 70, n: 4, v: 0.3 });
  for (let bar = 0; bar < 32; bar++) s.note(sur, bar * 3, 1, 48, bar % 4 === 0 ? 0.5 : 0.3);
  // ponte para a volta do loop
  s.note(mar, 94.5, 0.5, 74, 0.45); s.note(mar, 95, 0.5, 77, 0.45); s.note(mar, 95.5, 0.5, 81, 0.45);
  s.gain = 1.2;
  return s.build(6, 96);
}

// ───────────────────────────── cine_escorpiao ─────────────────────────────

export function cineEscorpiao(): SongData {
  const s = new Song('cine_escorpiao', 84, 4, 6404);
  const bcl = s.ch('bass clarinet', 'bclar', { vol: 0.5, rev: 0.25 });
  const mar = s.ch('marimba', 'marimba', { vol: 0.36, pan: 0.3, rev: 0.45 });
  const alf = s.ch('alfaia', 'surdo', { vol: 0.5, rev: 0.25 });
  const gong = s.ch('gonguê', 'agogo', { vol: 0.1, pan: 0.3, rev: 0.25 });
  const str = s.ch('strings', 'strings', { vol: 0.28, rev: 0.5 });
  const timp = s.ch('timpani', 'timp', { vol: 0.4, rev: 0.3 });

  s.in('intro');
  s.note(timp, 0, 2, 38, 0.55);
  s.notes(mar, parseLine('D6:1 r:1 A5:1 r:1 F5:2 r:2', { unit: 0.5, barBeats: 4, vel: 0.4 }));

  s.in('loop');
  const spans = parseChords(MR_CH_A, 4, 0);
  const m = parseLine(MR_A, { unit: 0.5, barBeats: 4, vel: 0.78 });
  s.notes(bcl, m, { transpose: -12, legato: 0.8 });
  s.notes(mar, m.filter((n) => n.t >= 16), { vel: 0.55 });
  pad(s, str, spans, { lo: 48, hi: 64, n: 3, v: 0.3 });
  for (let bar = 0; bar < 8; bar++) { drum(s, alf, bar === 7 ? 'X..x..x.X..x.xxx' : 'X..x..x.X...x...', { t0: bar * 4, vel: 0.7 }); drum(s, gong, 'x..x..x...x.x...', { t0: bar * 4, vel: 0.55 }); }
  s.note(str, 28, 4.2, 57, 0.3); s.note(str, 28, 4.2, 61, 0.26); s.note(str, 28, 4.2, 64, 0.24);
  s.note(mar, 30, 0.5, 69, 0.45); s.note(mar, 30.5, 0.5, 73, 0.45); s.note(mar, 31, 1, 74, 0.45);
  s.gain = 1.05;
  void arp;
  return s.build(4, 32);
}
