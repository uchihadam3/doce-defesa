/**
 * Music of World 3 — "Lago de Chocolate" (a pink dusk over a lake of melted chocolate).
 *
 *  - battle3 "Carimbó do Lago": a swaying G-major carimbó from the river towns of Pará (A A' B A'',
 *    32 bars at 112 bpm). Curimbó drums (low tum + slap), maracas, cavaquinho on the offbeats and a
 *    bass that rocks like a canoe; intensity adds the clarinet lead (0.5), then a flute a sixth below,
 *    marimba offbeat chords and palmas (1). The B section turns to E minor, a little homesick.
 *  - boss3 "Chula do Capitão Besourão": a D-minor sea shanty waltz — tuba and sanfona oompah, snare
 *    rolls like waves; 0.5 brings the Captain's swaggering brass theme with timpani, and 1 (when he
 *    comes ashore on foot) the full strings and a gruff "ho!" choir.
 *  - cine_lake: the main theme at dusk on the vibraphone and flute over harp and strings.
 *  - cine_captain: the Captain's theme, half pompous, half comic (tuba, brass, timpani, snare).
 *
 * Warm on a phone speaker: no glock/cymbal sizzle, leads stay around 1–1.4 kHz.
 */
import { arp, bassLine, comp, drum, pad, Song, type SongData, waltz } from '../score';
import { bassNote, type ChordSpan, guideTones, harmonyBelow, parseChords, parseLine } from '../theory';
import { chords, theme } from './theme';

// ───────────────────────────── battle3 ─────────────────────────────

const C3_A_6 =
  'D5:1 E5:1 G5:2 A5:1 G5:1 E5:2 | D5:3 B4:1 D5:4 | C5:1 D5:1 E5:2 G5:1 E5:1 D5:2 | B4:6 r:2 |' +
  'D5:1 E5:1 G5:2 B5:1 A5:1 G5:2 | A5:3 F#5:1 E5:2 D5:2 |';
const C3_A1 = C3_A_6 + 'C5:1 E5:1 A5:2 G5:1 F#5:1 E5:1 F#5:1 | G5:6 r:2';
const C3_A2 = C3_A_6 + 'E5:1 G5:1 C6:2 B5:1 A5:1 F#5:2 | G5:4 r:2 D5:1 E5:1';
const C3_A3 = C3_A_6 + 'C5:1 E5:1 A5:2 G5:1 F#5:1 E5:1 F#5:1 | G5:4 B4:1 C5:1 D5:1 E5:1';
const C3_B =
  'E5:3 F#5:1 G5:2 B5:2 | A5:3 G5:1 F#5:4 | D5:3 E5:1 F#5:2 A5:2 | G5:3 F#5:1 E5:4 |' +
  'C6:3 B5:1 A5:2 G5:2 | F#5:3 G5:1 A5:4 | B5:2 A5:1 G5:1 F#5:2 D#5:2 | E5:4 r:2 D5:1 E5:1';
const C3_CH_A = 'G | G | C | G | G | D7 | Am7 D7 | G';
const C3_CH_A2 = 'G | G | C | G | G | D7 | C D7 | G';
const C3_CH_B = 'Em | Am7 | D7 | G | C | Am7 | B7 | Em D7';

export function battle3(): SongData {
  const s = new Song('battle3', 112, 4, 2101);
  s.bright = true;
  // layer 0: the carimbó band
  const bass = s.ch('bass', 'bass', { vol: 0.54, rev: 0.12 });
  const cav = s.ch('cavaquinho', 'cav', { vol: 0.42, pan: 0.28, rev: 0.18 });
  const gtr = s.ch('guitar', 'guitar', { vol: 0.35, pan: -0.3, rev: 0.2 });
  const tum = s.ch('curimbó low', 'ptum', { vol: 0.46, pan: -0.06, rev: 0.12 });
  const slp = s.ch('curimbó slap', 'pslap', { vol: 0.3, pan: 0.1, rev: 0.12 });
  const mar = s.ch('maracas', 'shaker', { vol: 0.22, pan: -0.4, rev: 0.1 });
  const mar2 = s.ch('maracas 2', 'shaker', { vol: 0.14, pan: 0.4, rev: 0.1 });
  // layer 0.5: the clarinet sings
  const lead = s.ch('clarinet', 'clar', { vol: 0.42, pan: 0.02, rev: 0.22, layer: 0.5 });
  // layer 1: flute second voice, marimba offbeats, palmas
  const fl = s.ch('flute', 'flute', { vol: 0.3, pan: -0.15, rev: 0.28, layer: 1 });
  const mrb = s.ch('marimba', 'marimba', { vol: 0.3, pan: 0.2, rev: 0.22, layer: 1 });
  const clp = s.ch('palmas', 'clap', { vol: 0.2, pan: 0.12, rev: 0.2, layer: 1 });

  const plan: [string, string, number][] = [[C3_A1, C3_CH_A, 0], [C3_A2, C3_CH_A2, 1], [C3_B, C3_CH_B, 2], [C3_A3, C3_CH_A, 3]];
  const all: ChordSpan[] = [];
  for (const [mel, ch, i] of plan) {
    const t0 = i * 32;
    const spans = parseChords(ch, 4, t0);
    all.push(...spans);
    const m = parseLine(mel, { unit: 0.5, barBeats: 4, t0, vel: 0.8 });
    s.notes(lead, m, { legato: 0.9 });
    if (i === 2) s.notes(fl, guideTones(spans, 71, 64, 79), { vel: 0.8 });
    else s.notes(fl, harmonyBelow(m, spans, { prefer: [8, 9, 3, 4] }), { legato: 0.9, vel: 0.85 });
  }
  bassLine(s, bass, all, 'baiao', { lo: 38, v: 0.78 });
  // the cavaquinho chops the offbeats, the guitar rocks on 1 and the and-of-2
  comp(s, cav, all, { lo: 62, hi: 76, n: 3, step: 0.5, pattern: '.x.x.x.x', v: 0.5, d: 0.2, spread: 0.006, rootless: true });
  comp(s, gtr, all, { lo: 52, hi: 67, n: 4, step: 0.5, pattern: 'x..x..x.', v: 0.45, d: 0.7, spread: 0.012, rootless: false });
  comp(s, mrb, all, { lo: 60, hi: 74, n: 2, step: 0.5, pattern: '..x...x.', v: 0.42, d: 0.3, spread: 0, rootless: true });

  for (let bar = 0; bar < 32; bar++) {
    const t0 = bar * 4;
    const end = bar % 8 === 7;
    // curimbó: the deep "tum" on 1 and the and-of-2, the slap on 3 (the canoe sway)
    drum(s, tum, 'X.....x.X.......', { t0, vel: 0.9, d: 0.6 });
    drum(s, slp, end ? '........x.x.x.x.' : '........x.....-.', { t0, vel: 0.85, humanize: 0.3 });
    drum(s, mar, 'x-o-x-o-x-o-x-o-', { t0, vel: 0.8, humanize: 0.15 });
    drum(s, mar2, '..x...x...x...x.', { t0, vel: 0.7 });
    drum(s, clp, end ? '....x.......x.x.' : '....x.......x...', { t0, vel: 0.8 });
  }
  s.gain = 0.95;
  return s.build(0, 128);
}

// ───────────────────────────── the Captain's theme (boss3, cine_captain) ─────────────────────────────

const CAP_P1 =
  'D5:2 D5:1 E5:1 F5:2 | A5:3 G5:1 F5:2 | E5:2 C5:1 D5:1 E5:2 | F5:3 E5:1 D5:2 |' +
  'D5:2 D5:1 E5:1 F5:2 | A5:2 C6:2 A5:2 | G5:2 E5:1 F5:1 G5:2 | A5:4 r:2';
const CAP_P2 =
  'A5:2 A5:1 Bb5:1 A5:2 | G5:3 F5:1 E5:2 | F5:2 F5:1 G5:1 F5:2 | E5:3 D5:1 C#5:2 |' +
  'D5:2 F5:1 A5:1 D6:2 | C6:3 Bb5:1 A5:2 | G5:2 E5:1 C#5:1 E5:2 | D5:4 r:2';
const CAP_CH1 = 'Dm | Dm | C | Dm | Dm | F | C | A7';
const CAP_CH2 = 'F | C | Dm | A7 | Dm | Gm | A7 | Dm';

/** oompah: tuba on 1, sanfona "pah-pah" on 2 and 3 */
function oompah(s: Song, tuba: number, san: number, spans: ChordSpan[], v = 0.75): void {
  waltz(s, tuba, san, spans, { bassLo: 33, lo: 57, hi: 69, n: 3, vb: v, vc: v * 0.55, chordD: 0.3, alt: true });
}

export function boss3(): SongData {
  const s = new Song('boss3', 150, 3, 2202);
  s.bright = true;
  // layer 0: the ship rocking
  const tuba = s.ch('tuba', 'tuba', { vol: 0.5, rev: 0.15 });
  const san = s.ch('sanfona', 'sanfona', { vol: 0.3, pan: 0.2, rev: 0.2 });
  const sn = s.ch('snare waves', 'snare', { vol: 0.16, pan: -0.2, rev: 0.25 });
  const bd = s.ch('bass drum', 'bdrum', { vol: 0.26, rev: 0.18 });
  const str = s.ch('low strings', 'strings', { vol: 0.2, rev: 0.35 });
  const pz = s.ch('pizz', 'pizz', { vol: 0.32, pan: -0.25, rev: 0.22 });
  // layer 0.5: the Captain swaggers in
  const br = s.ch('brass', 'brass', { vol: 0.44, pan: 0.04, rev: 0.25, layer: 0.5 });
  const bcl = s.ch('bass clarinet', 'bclar', { vol: 0.28, pan: -0.12, rev: 0.2, layer: 0.5 });
  const timp = s.ch('timpani', 'timp', { vol: 0.42, rev: 0.3, layer: 0.5 });
  // layer 1: ashore! strings and the crew's "ho!"
  const vln = s.ch('violins', 'violin', { vol: 0.34, pan: 0.2, rev: 0.4, layer: 1 });
  const cho = s.ch('crew', 'choir', { vol: 0.3, rev: 0.45, layer: 1 });
  const sw = s.ch('swell', 'swell', { vol: 0.14, rev: 0.4, layer: 1 });

  const plan: [string, string, number][] = [[CAP_P1, CAP_CH1, 0], [CAP_P2, CAP_CH2, 24], [CAP_P1, CAP_CH1, 48], [CAP_P2, CAP_CH2, 72]];
  const all: ChordSpan[] = [];
  for (const [mel, ch, t0] of plan) {
    const spans = parseChords(ch, 3, t0);
    all.push(...spans);
    const m = parseLine(mel, { unit: 0.5, barBeats: 3, t0, vel: 0.8 });
    s.notes(br, m, { legato: 0.85 });
    s.notes(bcl, m, { transpose: -12, legato: 0.7, vel: 0.85 });
    s.notes(vln, harmonyBelow(m, spans, { prefer: [3, 4, 8, 9] }), { legato: 0.95, vel: 0.85 });
    s.note(timp, t0, 1.5, bassNote(spans[0].c, 40), 0.6);
    s.note(timp, t0 + 21, 1, bassNote(spans[spans.length - 1].c, 40), 0.55);
    s.note(timp, t0 + 22, 1, bassNote(spans[spans.length - 1].c, 40), 0.6);
    s.note(sw, t0 + 18, 6, 60, 0.6);
  }
  oompah(s, tuba, san, all, 0.78);
  pad(s, str, all, { lo: 45, hi: 62, n: 3, v: 0.26 });
  pad(s, cho, all, { lo: 50, hi: 65, n: 3, v: 0.4, every: 6 });
  comp(s, pz, all, { lo: 55, hi: 67, n: 2, step: 0.5, pattern: '...x.x', cycle: 3, v: 0.4, d: 0.2, spread: 0 });
  for (let bar = 0; bar < 32; bar++) {
    const t0 = bar * 3;
    // waves: a soft snare roll swelling on beat 3, a bass drum on 1
    drum(s, sn, bar % 2 ? '....-o' : '..--ox', { t0, step: 0.5, vel: 0.6, humanize: 0.3 });
    s.note(bd, t0, 1, 60, bar % 2 ? 0.5 : 0.7);
  }
  s.gain = 0.86;
  return s.build(0, 96);
}

// ───────────────────────────── cine_lake ─────────────────────────────

export function cineLake(): SongData {
  const s = new Song('cine_lake', 78, 3, 2303);
  const k = -2; // Bb: warm and a little dreamy at dusk
  const vib = s.ch('vibraphone', 'vibes', { vol: 0.5, pan: 0.1, rev: 0.5 });
  const fl = s.ch('flute', 'flute', { vol: 0.42, pan: -0.08, rev: 0.45 });
  const harp = s.ch('harp', 'harp', { vol: 0.4, pan: -0.28, rev: 0.45 });
  const harpB = s.ch('harp bass', 'harp', { vol: 0.42, pan: -0.1, rev: 0.4 });
  const str = s.ch('strings', 'strings', { vol: 0.36, rev: 0.55 });
  const cho = s.ch('choir', 'choir', { vol: 0.22, pan: 0.1, rev: 0.6 });
  const mrb = s.ch('marimba ripples', 'marimba', { vol: 0.2, pan: 0.32, rev: 0.45 });

  // intro: the lake glows — a long chord, ripples on the marimba
  s.in('intro');
  for (const [m, v] of [[46, 0.3], [53, 0.28], [58, 0.26], [62, 0.24]] as [number, number][]) s.note(str, 0, 9, m, v);
  for (const m of [58, 62, 65]) s.note(cho, 2, 7, m, 0.38);
  s.notes(mrb, parseLine('F5:1 D5:1 Bb4:1 D5:1 F5:1 Bb5:1 | A5:2 F5:2 D5:2', { unit: 0.5, barBeats: 3, vel: 0.4 }), { t0: 3 });

  s.in('loop');
  const A = chords(0, k);
  const B = chords(48, k);
  s.notes(vib, theme(k, 0.72));
  arp(s, harp, A, { lo: 50, hi: 77, n: 4, step: 0.5, pattern: [0, 1, 2, 3, 2, 1], v: 0.32, d: 1.4 });
  waltz(s, harpB, -1, A, { bassLo: 38, lo: 0, hi: 0, vb: 0.58, alt: true });
  pad(s, str, A, { lo: 50, hi: 69, n: 3, v: 0.3 });
  // B: the flute takes the tune, the vibraphone answers a sixth below, the choir hums
  s.notes(fl, theme(k, 0.74), { t0: 48 });
  s.notes(vib, harmonyBelow(theme(k, 0.55), chords(0, k), { prefer: [8, 9, 3, 4] }), { t0: 48, legato: 0.9 });
  arp(s, harp, B, { lo: 50, hi: 77, n: 4, step: 0.5, pattern: [0, 2, 1, 3, 2, 1], v: 0.3, d: 1.4 });
  waltz(s, harpB, -1, B, { bassLo: 38, lo: 0, hi: 0, vb: 0.58, alt: true });
  pad(s, str, B, { lo: 53, hi: 72, n: 4, v: 0.32 });
  pad(s, cho, B, { lo: 57, hi: 72, n: 3, v: 0.36 });
  for (let b = 0; b < 32; b += 4) s.notes(mrb, parseLine('F6:1 D6:1 Bb5:1', { unit: 0.25, vel: 0.3 }), { t0: b * 3 + 2 });
  s.gain = 1.12;
  return s.build(9, 96);
}

// ───────────────────────────── cine_captain ─────────────────────────────

export function cineCaptain(): SongData {
  const s = new Song('cine_captain', 138, 3, 2404);
  const tuba = s.ch('tuba', 'tuba', { vol: 0.52, rev: 0.15 });
  const san = s.ch('sanfona', 'sanfona', { vol: 0.3, pan: 0.2, rev: 0.2 });
  const br = s.ch('brass', 'brass', { vol: 0.5, rev: 0.25 });
  const bcl = s.ch('bass clarinet', 'bclar', { vol: 0.32, pan: -0.15, rev: 0.2 });
  const timp = s.ch('timpani', 'timp', { vol: 0.46, rev: 0.3 });
  const sn = s.ch('snare', 'snare', { vol: 0.2, pan: -0.2, rev: 0.25 });
  const str = s.ch('low strings', 'strings', { vol: 0.24, rev: 0.35 });

  // intro: three pompous hits and a timpani roll (the Captain appears in the fog)
  s.in('intro');
  for (const [t, m] of [[0, 50], [1.5, 50], [3, 45]] as [number, number][]) { s.strum(br, t, 0.6, [m, m + 3, m + 7], 0.8, 0.008); s.note(timp, t, 1, m - 12 < 38 ? m : m - 12, 0.7); }
  for (let i = 0; i < 6; i++) s.note(sn, 4.5 + i * 0.25, 0.25, 60, 0.3 + i * 0.08);

  s.in('loop');
  const spans = [...parseChords(CAP_CH1, 3, 0), ...parseChords(CAP_CH2, 3, 24)];
  const m = [...parseLine(CAP_P1, { unit: 0.5, barBeats: 3, vel: 0.8 }), ...parseLine(CAP_P2, { unit: 0.5, barBeats: 3, t0: 24, vel: 0.8 })];
  s.notes(br, m, { legato: 0.85 });
  s.notes(bcl, m, { transpose: -12, legato: 0.7, vel: 0.85 });
  oompah(s, tuba, san, spans, 0.8);
  pad(s, str, spans, { lo: 45, hi: 62, n: 3, v: 0.28 });
  for (let bar = 0; bar < 16; bar++) {
    const t0 = bar * 3;
    drum(s, sn, bar % 2 ? '....-o' : '..--ox', { t0, step: 0.5, vel: 0.6, humanize: 0.3 });
    if (bar % 4 === 0) s.note(timp, t0, 1.5, 38, 0.6);
  }
  s.gain = 0.9;
  return s.build(6, 48);
}
