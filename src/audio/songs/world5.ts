/**
 * Music of World 5 — "Picos de Sorvete" (ice-cream mountains on a crisp winter morning).
 *
 *  - battle5 "Valsa dos Patins": a sparkly D-major skating waltz at 152 bpm (3/4): the harp-and-pizz
 *    "oom-pah-pah" glides, glockenspiel twinkles; intensity adds the clarinet tune (0.5), then the
 *    violins in thirds, sleigh-bell jingles and a big string swell (1). The B section turns to G.
 *  - boss5 "Minueto do Barão Gélido": a pompous D-minor minuet (3/4, 120 bpm) — staccato pizz and
 *    harpsichord-like marimba, a stiff-necked bassoon-ish bass; 0.5 brings the violin theme and
 *    brass stabs, 1 the timpani, choir and full strings.
 *  - cine_snow: the main theme as a slow skating waltz on celesta and glockenspiel.
 *  - cine_barao: the Barão's minuet, slower and frostier (celesta, pizz, bass clarinet).
 *
 * Bright but soft: the glassy instruments stay low in the mix so nothing gets shrill.
 */
import { arp, comp, drum, pad, Song, type SongData, waltz } from '../score';
import { bassNote, type ChordSpan, guideTones, harmonyBelow, parseChords, parseLine } from '../theory';
import { chords, theme } from './theme';

// ───────────────────────────── battle5 ─────────────────────────────

// 3/4: one bar = 6 eighth-note units
const V5_A =
  'A5:4 F#5:2 | D5:4 E5:2 | F#5:2 G5:2 A5:2 | B5:6 | A5:4 G5:2 | F#5:4 E5:2 | D5:2 E5:2 F#5:2 | E5:6 |' +
  'A5:4 F#5:2 | D5:4 E5:2 | F#5:2 G5:2 A5:2 | D6:6 | C#6:4 B5:2 | A5:4 G5:2 | F#5:2 E5:2 C#5:2 | D5:6';
const V5_B =
  'B5:4 G5:2 | D5:4 G5:2 | B5:2 C6:2 D6:2 | B5:6 | A5:4 F#5:2 | D5:4 F#5:2 | A5:2 G5:2 F#5:2 | E5:6 |' +
  'G5:4 E5:2 | C#5:4 E5:2 | G5:2 F#5:2 E5:2 | F#5:4 D5:2 | B5:4 A5:2 | G5:2 F#5:2 E5:2 | A5:2 G#5:2 B5:2 | A5:6';
const V5_CH_A = 'D | D | D | G | D | A | A7 | A7 | D | D | D | Bm | G | D | A7 | D';
const V5_CH_B = 'G | G | G | G | D | D | A | A | A | A | A7 | D | G | D/A | E7 | A7';

export function battle5(): SongData {
  const s = new Song('battle5', 152, 3, 5101);
  s.bright = true;
  // layer 0: the gliding oom-pah-pah
  const harpB = s.ch('harp bass', 'harp', { vol: 0.24, pan: -0.15, rev: 0.3 });
  const pz = s.ch('pizz', 'pizz', { vol: 0.16, pan: 0.22, rev: 0.3 });
  const bass = s.ch('bass', 'bass', { vol: 1.38, rev: 0.15 });
  const glk = s.ch('glockenspiel', 'glock', { vol: 0.08, pan: 0.35, rev: 0.45 });
  const tri = s.ch('triangle', 'triwm', { vol: 0.12, pan: -0.35, rev: 0.25, layer: 1 });
  // layer 0.5: the clarinet sings the skating tune
  const cl = s.ch('clarinet', 'clar', { vol: 0.34, pan: 0.04, rev: 0.35, layer: 0.5 });
  const cel = s.ch('celesta', 'celesta', { vol: 0.15, pan: -0.3, rev: 0.45, layer: 0.5 });
  // layer 1: violins in thirds, sleigh bells, string swell
  const vln = s.ch('violins', 'violin', { vol: 0.22, pan: 0.2, rev: 0.4, layer: 1 });
  const str = s.ch('strings', 'strings', { vol: 0.26, rev: 0.5, layer: 1 });
  const jg = s.ch('sleigh bells', 'pjingle', { vol: 0.2, pan: -0.25, rev: 0.25, layer: 1 });

  const plan: [string, string, number][] = [[V5_A, V5_CH_A, 0], [V5_B, V5_CH_B, 48], [V5_A, V5_CH_A, 96]];
  const all: ChordSpan[] = [];
  for (const [mel, ch, t0] of plan) {
    const spans = parseChords(ch, 3, t0);
    all.push(...spans);
    const m = parseLine(mel, { unit: 0.5, barBeats: 3, t0, vel: 0.8 });
    s.notes(cl, m, { legato: 0.92 });
    s.notes(vln, harmonyBelow(m, spans, { prefer: [3, 4, 8, 9] }), { legato: 0.92, vel: 0.8 });
    if (t0 === 48) s.notes(cel, guideTones(spans, 79, 72, 88), { vel: 0.6 });
    else s.notes(cel, m.filter((n) => n.t % 6 < 1e-6 || n.d >= 3), { transpose: 12, vel: 0.45 });
    pad(s, str, spans, { lo: 55, hi: 74, n: 3, v: 0.3 });
  }
  waltz(s, harpB, pz, all, { bassLo: 38, lo: 57, hi: 74, n: 3, vb: 0.7, vc: 0.42, chordD: 0.35, alt: true });
  for (const sp of all) for (let t = 0; t < sp.d - 1e-6; t += 3) s.note(bass, sp.t + t, 1.2, bassNote(sp.c, 33), 0.6);
  arp(s, glk, all, { lo: 76, hi: 93, n: 3, step: 1.5, pattern: [2, 1, 0, 1], v: 0.26, d: 1.2 });
  for (let bar = 0; bar < 48; bar++) {
    const t0 = bar * 3;
    drum(s, tri, bar % 4 === 3 ? '..x.x.' : '......x', { t0, vel: 0.65 });
    drum(s, jg, bar % 2 ? '..x.x.' : 'x.x.x.', { t0, vel: 0.6, humanize: 0.2 });
  }
  s.gain = 0.96;
  return s.build(0, 144);
}

// ───────────────────────────── the Barão's minuet (boss5, cine_barao) ─────────────────────────────

const MN_A =
  'D5:2 F5:2 A5:2 | D6:4 C#6:2 | D6:2 A5:2 F5:2 | E5:6 | F5:2 G5:2 A5:2 | Bb5:4 A5:2 | G5:2 F5:2 E5:2 | D5:6 |' +
  'A5:2 Bb5:2 A5:2 | G5:4 F5:2 | E5:2 F5:2 G5:2 | A5:6 | D6:2 C6:2 Bb5:2 | A5:2 G5:2 F5:2 | E5:2 D5:2 C#5:2 | D5:6';
const MN_B =
  'F5:2 A5:2 C6:2 | F6:4 E6:2 | D6:2 C6:2 Bb5:2 | A5:6 | Bb5:2 A5:2 G5:2 | C6:4 Bb5:2 | A5:2 G5:2 F5:2 | E5:6 |' +
  'D5:2 E5:2 F5:2 | G5:4 A5:2 | Bb5:2 A5:2 G5:2 | F5:4 E5:2 | A5:2 Bb5:2 C#6:2 | D6:4 A5:2 | Bb5:2 G5:2 E5:2 | D5:6';
const MN_CH_A = 'Dm | Dm | Dm | A7 | Dm | Gm | C7 | F | Dm | Gm | C | F | Bb | Gm | A7 | Dm';
const MN_CH_B = 'F | F | Bb | F | Gm | C7 | F | A7 | Dm | Gm | C7 | F | A7 | Dm | Gm A7 | Dm';

export function boss5(): SongData {
  const s = new Song('boss5', 120, 3, 5202);
  s.bright = true;
  // layer 0: stiff, courtly steps
  const pz = s.ch('pizz', 'pizz', { vol: 0.48, pan: -0.22, rev: 0.25 });
  const mar = s.ch('harpsichord', 'marimba', { vol: 0.32, pan: 0.22, rev: 0.25 });
  const bass = s.ch('bass', 'bclar', { vol: 0.4, rev: 0.2 });
  const rim = s.ch('rim', 'rim', { vol: 0.12, pan: 0.3, rev: 0.2 });
  // layer 0.5: the violin theme and brass stabs
  const vln = s.ch('violin', 'violin', { vol: 0.4, pan: 0.05, rev: 0.35, layer: 0.5 });
  const br = s.ch('brass', 'brass', { vol: 0.24, pan: -0.1, rev: 0.3, layer: 0.5 });
  // layer 1: frost storm — timpani, choir, strings
  const timp = s.ch('timpani', 'timp', { vol: 0.4, rev: 0.3, layer: 1 });
  const cho = s.ch('choir', 'choir', { vol: 0.24, rev: 0.5, layer: 1 });
  const str = s.ch('strings', 'strings', { vol: 0.3, rev: 0.45, layer: 1 });
  const glk = s.ch('glockenspiel', 'glock', { vol: 0.12, pan: 0.4, rev: 0.45, layer: 1 });

  const plan: [string, string, number][] = [[MN_A, MN_CH_A, 0], [MN_B, MN_CH_B, 48]];
  const all: ChordSpan[] = [];
  for (const [mel, ch, t0] of plan) {
    const spans = parseChords(ch, 3, t0);
    all.push(...spans);
    const m = parseLine(mel, { unit: 0.5, barBeats: 3, t0, vel: 0.8 });
    s.notes(vln, m, { legato: 0.75 });
    s.notes(glk, m.filter((n) => n.d >= 2), { transpose: 12, vel: 0.4, maxD: 0.5 });
    for (let k = 0; k < 16; k += 4) s.note(timp, t0 + k * 3, 1, bassNote(spans[k].c, 40), 0.55);
  }
  comp(s, pz, all, { lo: 50, hi: 65, n: 3, step: 1, pattern: '.xx', v: 0.5, d: 0.25, spread: 0.004 });
  comp(s, mar, all, { lo: 62, hi: 79, n: 3, step: 0.5, pattern: 'x.x.x.', v: 0.36, d: 0.2, spread: 0.01 });
  comp(s, br, all, { lo: 53, hi: 69, n: 3, step: 3, pattern: 'x', v: 0.45, d: 0.4, spread: 0, rootless: false });
  for (const sp of all) for (let t = 0; t < sp.d - 1e-6; t += 3) s.note(bass, sp.t + t, 0.9, bassNote(sp.c, 38), 0.7);
  pad(s, str, all, { lo: 50, hi: 69, n: 4, v: 0.3 });
  pad(s, cho, all, { lo: 57, hi: 72, n: 3, v: 0.34 });
  for (let bar = 0; bar < 32; bar++) drum(s, rim, '..x.x.', { t0: bar * 3, vel: 0.6, humanize: 0.15 });
  s.gain = 1.05;
  return s.build(0, 96);
}

// ───────────────────────────── cine_snow ─────────────────────────────

export function cineSnow(): SongData {
  const s = new Song('cine_snow', 84, 3, 5303);
  const k = 2;
  const cel = s.ch('celesta', 'celesta', { vol: 0.55, rev: 0.5 });
  const glk = s.ch('glockenspiel', 'glock', { vol: 0.16, pan: 0.3, rev: 0.55 });
  const harpB = s.ch('harp bass', 'harp', { vol: 0.24, pan: -0.15, rev: 0.4 });
  const harp = s.ch('harp', 'harp', { vol: 0.3, pan: -0.3, rev: 0.45 });
  const str = s.ch('strings', 'strings', { vol: 0.3, rev: 0.55 });
  const cl = s.ch('clarinet', 'clar', { vol: 0.34, rev: 0.4 });

  s.in('intro');
  for (const [m, v] of [[50, 0.26], [57, 0.24], [62, 0.22], [69, 0.2]] as [number, number][]) s.note(str, 0, 6, m, v);
  s.notes(glk, parseLine('A6:1 F#6:1 D6:1 A5:1 D6:2 | F#6:6', { unit: 0.5, barBeats: 3, vel: 0.3 }));

  s.in('loop');
  const A = chords(0, k);
  const B = chords(48, k);
  s.notes(cel, theme(k, 0.7));
  waltz(s, harpB, harp, A, { bassLo: 38, lo: 57, hi: 74, n: 3, vb: 0.55, vc: 0.3, chordD: 0.5, alt: true });
  pad(s, str, A, { lo: 50, hi: 69, n: 3, v: 0.28 });
  s.notes(cl, theme(k, 0.7), { t0: 48, legato: 0.95 });
  s.notes(cel, harmonyBelow(theme(k, 0.5), chords(0, k), { prefer: [8, 9, 3, 4] }), { t0: 48, legato: 0.9, transpose: 12 });
  waltz(s, harpB, harp, B, { bassLo: 38, lo: 57, hi: 74, n: 3, vb: 0.55, vc: 0.3, chordD: 0.5, alt: true });
  pad(s, str, B, { lo: 53, hi: 72, n: 4, v: 0.3 });
  // ponte para a volta do loop
  s.note(cel, 94.5, 0.5, 81, 0.45); s.note(cel, 95, 0.5, 78, 0.45); s.note(cel, 95.5, 0.5, 74, 0.45);
  s.gain = 0.95;
  return s.build(6, 96);
}

// ───────────────────────────── cine_barao ─────────────────────────────

export function cineBarao(): SongData {
  const s = new Song('cine_barao', 96, 3, 5404);
  const pz = s.ch('pizz', 'pizz', { vol: 0.48, pan: -0.2, rev: 0.3 });
  const bcl = s.ch('bass clarinet', 'bclar', { vol: 0.5, rev: 0.25 });
  const cel = s.ch('celesta', 'celesta', { vol: 0.4, pan: 0.3, rev: 0.5 });
  const str = s.ch('strings', 'strings', { vol: 0.3, rev: 0.5 });
  const timp = s.ch('timpani', 'timp', { vol: 0.38, rev: 0.3 });

  s.in('intro');
  s.note(timp, 0, 2, 38, 0.5);
  s.notes(cel, parseLine('D6:1 r:1 A5:1 r:1 F5:2', { unit: 0.5, barBeats: 3, vel: 0.4 }));

  s.in('loop');
  const spans = parseChords(MN_CH_A, 3, 0);
  const m = parseLine(MN_A, { unit: 0.5, barBeats: 3, vel: 0.78 });
  s.notes(bcl, m, { transpose: -12, legato: 0.75 });
  s.notes(cel, m.filter((n) => n.t >= 24), { transpose: 12, vel: 0.55 });
  comp(s, pz, spans, { lo: 50, hi: 65, n: 3, step: 1, pattern: '.xx', v: 0.5, d: 0.25, spread: 0.004 });
  pad(s, str, spans, { lo: 48, hi: 64, n: 3, v: 0.3 });
  // ponte para a volta do loop
  s.note(cel, 46, 0.5, 69, 0.5); s.note(cel, 46.5, 0.5, 72, 0.5); s.note(cel, 47, 1, 74, 0.5);
  s.gain = 1.1;
  return s.build(3, 48);
}
