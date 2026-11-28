/**
 * Music of Secret World II — "Caverna de Rapadura" (the brown-sugar cave).
 *
 *  - battle51 "Baião da Mina": an A-minor baião at 112 bpm — zabumba and triangle-ish ganzá, a
 *    sanfona comp and plucky viola; 0.5 brings the sanfona tune, 1 the flute answer and marimba.
 *  - boss51 "Dona Toupeira": a stomping E-minor theme (120 bpm) — low pizz ostinato, bass, surdo;
 *    0.5 brings brass and violin, 1 the choir, timpani and bells.
 *  - cine_cave: the baião tune slow and echoing (harp, flute, marimba, strings).
 *  - cine_toupeira: the boss motif, sleepy and sly (bass clarinet, pizz, celesta).
 */
import { bassLine, comp, drum, pad, Song, type SongData } from '../score';
import { bassNote, type ChordSpan, harmonyBelow, parseChords, parseLine } from '../theory';

// ───────────────────────────── battle51 ─────────────────────────────

const BM_A =
  'E5:1 E5:1 G5:1 A5:1 C6:2 B5:2 | A5:2 G5:2 E5:4 | D5:1 E5:1 F5:1 G5:1 A5:2 G5:2 | E5:6 r:2 |' +
  'E5:1 E5:1 G5:1 A5:1 C6:2 D6:2 | C6:2 B5:2 A5:4 | G5:1 F5:1 E5:1 D5:1 E5:2 G#5:2 | A5:6 r:2';
const BM_B =
  'C6:2 B5:1 A5:1 G5:2 E5:2 | F5:2 E5:1 D5:1 C5:4 | D5:2 E5:1 F5:1 G5:2 A5:2 | G5:6 r:2 |' +
  'A5:2 G5:1 F5:1 E5:2 C5:2 | D5:2 F5:2 A5:4 | G#5:2 A5:1 B5:1 C6:2 B5:2 | A5:4 r:2 E5:1 G#5:1';
const BM_CH_A = 'Am | Am E | Dm G | Am | Am | F E | Dm E | Am';
const BM_CH_B = 'C | F | Dm G | C | Am | Dm | E | Am E';

export function battle51(): SongData {
  const s = new Song('battle51', 112, 4, 5101);
  s.bright = true;
  // layer 0: the baião groove
  const zab = s.ch('zabumba', 'zab', { vol: 0.42, rev: 0.12 });
  const tak = s.ch('zabumba rim', 'zabtak', { vol: 0.24, pan: 0.15, rev: 0.12 });
  const tri = s.ch('triangle', 'triw', { vol: 0.14, pan: 0.35, rev: 0.2 });
  const san = s.ch('sanfona comp', 'sanfona', { vol: 0.36, pan: -0.2, rev: 0.25 });
  const vio = s.ch('viola', 'viola', { vol: 0.4, pan: 0.25, rev: 0.2 });
  const bass = s.ch('bass', 'bass', { vol: 0.5, rev: 0.12 });
  // layer 0.5: the sanfona tune
  const lead = s.ch('sanfona', 'sanfona', { vol: 0.5, pan: 0.05, rev: 0.3, layer: 0.5 });
  // layer 1: flute answer and marimba sparkle
  const fl = s.ch('flute', 'flute', { vol: 0.4, pan: -0.15, rev: 0.35, layer: 1 });
  const mar = s.ch('marimba', 'marimba', { vol: 0.24, pan: 0.3, rev: 0.3, layer: 1 });

  const plan: [string, string, number][] = [[BM_A, BM_CH_A, 0], [BM_B, BM_CH_B, 32], [BM_A, BM_CH_A, 64], [BM_B, BM_CH_B, 96]];
  const all: ChordSpan[] = [];
  for (const [mel, ch, t0] of plan) {
    const spans = parseChords(ch, 4, t0);
    all.push(...spans);
    const m = parseLine(mel, { unit: 0.5, barBeats: 4, t0, vel: 0.8 });
    s.notes(lead, m, { legato: 0.85 });
    s.notes(fl, harmonyBelow(m, spans, { prefer: [3, 4, 8, 9] }), { legato: 0.85, vel: 0.75 });
  }
  bassLine(s, bass, all, 'baiao', { lo: 33, v: 0.8 });
  comp(s, san, all, { lo: 52, hi: 67, n: 3, step: 0.5, pattern: 'x..x..x.', v: 0.4, d: 0.3, spread: 0.006 });
  comp(s, vio, all, { lo: 55, hi: 70, n: 3, step: 0.5, pattern: '.x.x.x.x', v: 0.4, d: 0.18, spread: 0.01 });
  comp(s, mar, all, { lo: 64, hi: 79, n: 2, step: 0.5, pattern: 'x.x..x.x', v: 0.35, d: 0.15, spread: 0.004 });
  for (let bar = 0; bar < 32; bar++) {
    const t0 = bar * 4;
    drum(s, zab, 'X..x..X.X..x..X.', { t0, vel: 0.85, humanize: 0.08 });
    drum(s, tak, '....x.......x...', { t0, vel: 0.7 });
    drum(s, tri, 'x.xxx.xxx.xxx.xx', { t0, vel: 0.5, humanize: 0.1 });
  }
  s.gain = 1.08;
  return s.build(0, 128);
}

// ───────────────────────────── Dona Toupeira (boss51, cine_toupeira) ─────────────────────────────

const TP_A =
  'E4:2 G4:2 B4:3 A4:1 | G4:2 F#4:2 E4:4 | C5:2 B4:2 A4:2 G4:2 | F#4:6 r:2 |' +
  'E4:2 G4:2 B4:2 E5:2 | D5:2 C5:2 B4:4 | A4:2 C5:2 B4:2 F#4:2 | E4:6 r:2';
const TP_B =
  'G4:2 B4:2 D5:4 | C5:2 B4:2 A4:4 | B4:2 D5:2 G5:3 F#5:1 | E5:6 r:2 |' +
  'C5:2 E5:2 A5:4 | G5:2 F#5:2 E5:4 | D#5:2 E5:2 F#5:2 D#5:2 | E5:4 r:2 B4:1 D#5:1';
const TP_CH_A = 'Em | Em | Am | B | Em | G D | Am B | Em';
const TP_CH_B = 'G | Am D | G | Em | Am | Em | B7 | Em B7';

export function boss51(): SongData {
  const s = new Song('boss51', 120, 4, 5202);
  s.bright = true;
  const ost = s.ch('pizz ostinato', 'pizz', { vol: 0.52, pan: -0.15, rev: 0.22 });
  const bass = s.ch('bass', 'bass', { vol: 0.62, rev: 0.12 });
  const sur = s.ch('surdo', 'surdo', { vol: 0.34, rev: 0.2 });
  const sn = s.ch('snare', 'snare', { vol: 0.2, pan: 0.2, rev: 0.2 });
  const br = s.ch('brass', 'brass', { vol: 0.32, pan: 0.04, rev: 0.3, layer: 0.5 });
  const vln = s.ch('violin', 'violin', { vol: 0.22, pan: 0.2, rev: 0.35, layer: 0.5 });
  const cho = s.ch('choir', 'choir', { vol: 0.24, rev: 0.5, layer: 1 });
  const timp = s.ch('timpani', 'timp', { vol: 0.4, rev: 0.3, layer: 1 });
  const bell = s.ch('bells', 'bell', { vol: 0.1, pan: 0.3, rev: 0.45, layer: 1 });

  const plan: [string, string, number][] = [[TP_A, TP_CH_A, 0], [TP_B, TP_CH_B, 32], [TP_A, TP_CH_A, 64], [TP_B, TP_CH_B, 96]];
  const all: ChordSpan[] = [];
  for (const [mel, ch, t0] of plan) {
    const spans = parseChords(ch, 4, t0);
    all.push(...spans);
    const m = parseLine(mel, { unit: 0.5, barBeats: 4, t0, vel: 0.8 });
    s.notes(br, m, { legato: 0.85 });
    s.notes(vln, harmonyBelow(m, spans, { prefer: [3, 4, 8, 9] }), { legato: 0.9, vel: 0.8, transpose: 12 });
    s.note(timp, t0, 1.5, bassNote(spans[0].c, 40), 0.6);
    s.note(timp, t0 + 16, 1, bassNote(spans[4].c, 40), 0.55);
    for (let k = 0; k < 32; k += 8) s.note(bell, t0 + k, 1.5, Math.min(84, bassNote(spans[0].c, 64)), 0.3);
  }
  comp(s, ost, all, { lo: 50, hi: 64, n: 3, step: 0.5, pattern: 'x.xxx.xx', v: 0.44, d: 0.18, spread: 0 });
  bassLine(s, bass, all, 'sneak', { lo: 28, v: 0.8 });
  pad(s, cho, all, { lo: 52, hi: 69, n: 3, v: 0.34 });
  for (let bar = 0; bar < 32; bar++) {
    const t0 = bar * 4;
    drum(s, sur, 'X.......X..x....', { t0, vel: 0.85 });
    drum(s, sn, '....x.......x..x', { t0, vel: 0.65 });
  }
  s.gain = 1.3;
  return s.build(0, 128);
}

// ───────────────────────────── cine_cave ─────────────────────────────

export function cineCave(): SongData {
  const s = new Song('cine_cave', 84, 4, 5303);
  const harp = s.ch('harp', 'harp', { vol: 0.4, pan: -0.2, rev: 0.55 });
  const fl = s.ch('flute', 'flute', { vol: 0.36, rev: 0.55 });
  const mar = s.ch('marimba', 'marimba', { vol: 0.32, pan: 0.25, rev: 0.5 });
  const str = s.ch('strings', 'strings', { vol: 0.28, rev: 0.6 });
  const bass = s.ch('bass', 'bass', { vol: 0.36, rev: 0.3 });

  s.in('intro');
  s.note(mar, 0, 1, 76, 0.4); s.note(mar, 1, 1, 72, 0.35); s.note(mar, 2, 1, 69, 0.3); s.note(mar, 3, 1, 64, 0.3);

  s.in('loop');
  const spans = parseChords(BM_CH_A, 4, 0);
  const m = parseLine(BM_A, { unit: 0.5, barBeats: 4, vel: 0.7 });
  s.notes(fl, m, { legato: 0.95, transpose: -12 });
  comp(s, harp, spans, { lo: 48, hi: 67, n: 3, step: 1, pattern: 'x.xx', v: 0.38, d: 0.8, spread: 0.03 });
  comp(s, mar, spans, { lo: 60, hi: 76, n: 2, step: 0.5, pattern: 'x...x.x.', v: 0.3, d: 0.3, spread: 0.01 });
  pad(s, str, spans, { lo: 45, hi: 64, n: 3, v: 0.28 });
  bassLine(s, bass, spans, 'baiao', { lo: 33, v: 0.6 });
  s.note(harp, 30, 2.4, 57, 0.32); s.note(str, 29, 3.2, 52, 0.26);
  s.gain = 1.85;
  return s.build(4, 32);
}

// ───────────────────────────── cine_toupeira ─────────────────────────────

export function cineToupeira(): SongData {
  const s = new Song('cine_toupeira', 92, 4, 5404);
  const bcl = s.ch('bass clarinet', 'bclar', { vol: 0.5, rev: 0.3 });
  const pz = s.ch('pizz', 'pizz', { vol: 0.46, pan: 0.2, rev: 0.3 });
  const cel = s.ch('celesta', 'celesta', { vol: 0.28, pan: 0.3, rev: 0.45 });
  const str = s.ch('strings', 'strings', { vol: 0.28, rev: 0.5 });
  const sur = s.ch('surdo', 'surdo', { vol: 0.26, rev: 0.25 });

  s.in('intro');
  s.note(sur, 0, 1, 60, 0.6); s.note(sur, 2, 1, 60, 0.5);

  s.in('loop');
  const spans = parseChords(TP_CH_A, 4, 0);
  const m = parseLine(TP_A, { unit: 0.5, barBeats: 4, vel: 0.72 });
  s.notes(bcl, m, { legato: 0.8 });
  s.notes(cel, m.filter((n) => n.d >= 2), { vel: 0.3, maxD: 0.5, transpose: 12 });
  comp(s, pz, spans, { lo: 45, hi: 62, n: 2, step: 1, pattern: 'x.x.', v: 0.5, d: 0.25, spread: 0.004 });
  pad(s, str, spans, { lo: 45, hi: 62, n: 3, v: 0.28 });
  for (let bar = 0; bar < 8; bar++) drum(s, sur, 'X.......X.......', { t0: bar * 4, vel: 0.6 });
  s.gain = 1.05;
  return s.build(4, 32);
}
