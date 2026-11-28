/**
 * Music of Secret World I — "Fábrica de Chiclete" (the bubble-gum factory).
 *
 *  - battle21 "Polca da Esteira": a bouncy D-major polka at 132 bpm — tuba oom-pah, marimba and
 *    pizz offbeats, a wood-block "clock" and snare; 0.5 brings the clarinet tune, 1 the brass
 *    answer, glockenspiel and piano sparkles. The B section goes to G.
 *  - boss21 "O Doutor Gafanhoto": a mad-scientist D-minor galop (144 bpm) — pizz/marimba ostinato,
 *    sneaky bass, drums; 0.5 brings the brass and violin, 1 the choir, timpani and bells.
 *  - cine_factory: the polka tune slow and sweet (marimba, clarinet, harp, celesta).
 *  - cine_gafanhoto: the Doctor's motif, sneaky (bass clarinet, pizz, wood block).
 */
import { bassLine, comp, drum, pad, Song, type SongData } from '../score';
import { bassNote, type ChordSpan, harmonyBelow, parseChords, parseLine } from '../theory';

// ───────────────────────────── battle21 ─────────────────────────────

const PK_A =
  'A4:1 D5:1 F#5:1 A5:1 | G5:2 E5:2 | F#5:1 E5:1 D5:1 E5:1 | F#5:2 D5:2 |' +
  'A4:1 C#5:1 E5:1 G5:1 | F#5:2 D5:2 | E5:1 F#5:1 G5:1 E5:1 | D5:3 r:1 |' +
  'B4:1 D5:1 G5:1 B5:1 | A5:2 F#5:2 | G5:1 F#5:1 E5:1 D5:1 | C#5:2 A4:2 |' +
  'D5:1 F#5:1 A5:1 D6:1 | C#6:2 A5:2 | B5:1 A5:1 G5:1 E5:1 | D5:3 r:1';
const PK_B =
  'B4:1 D5:1 G5:2 | B5:2 G5:2 | A5:1 G5:1 F#5:1 E5:1 | D5:2 B4:2 |' +
  'C5:1 E5:1 A5:2 | C6:2 A5:2 | B5:1 A5:1 G5:1 F#5:1 | G5:3 r:1 |' +
  'E5:1 G5:1 B5:2 | A5:2 F#5:2 | G5:1 F#5:1 E5:1 C#5:1 | D5:2 A4:2 |' +
  'B4:1 D5:1 F#5:1 A5:1 | G5:2 E5:2 | C#5:1 E5:1 A5:1 C#5:1 | D5:3 r:1';
const PK_CH_A = 'D | A | D | D | A | D | A | D | G | D | A | A | D | A | G A | D';
const PK_CH_B = 'G | G | D | G | Am | Am | G | G | Em | D | A | D | D | Em | A | D';

export function battle21(): SongData {
  const s = new Song('battle21', 132, 2, 2101);
  s.bright = true;
  // layer 0: the factory polka
  const tuba = s.ch('tuba', 'tuba', { vol: 0.34, rev: 0.12 });
  const mar = s.ch('marimba', 'marimba', { vol: 0.32, pan: -0.25, rev: 0.2 });
  const pz = s.ch('pizz', 'pizz', { vol: 0.32, pan: 0.22, rev: 0.2 });
  const wb = s.ch('wood block', 'wblock', { vol: 0.15, pan: 0.3, rev: 0.15 });
  const sn = s.ch('snare', 'snare', { vol: 0.18, pan: -0.15, rev: 0.15 });
  const bd = s.ch('bass drum', 'bdrum', { vol: 0.17, rev: 0.12 });
  // layer 0.5: clarinet tune
  const cl = s.ch('clarinet', 'clar', { vol: 0.5, pan: 0.05, rev: 0.3, layer: 0.5 });
  // layer 1: brass answer, glock, piano
  const br = s.ch('brass', 'brass', { vol: 0.42, pan: -0.1, rev: 0.3, layer: 1 });
  const glk = s.ch('glockenspiel', 'glock', { vol: 0.08, pan: 0.35, rev: 0.4, layer: 1 });
  const pno = s.ch('piano', 'piano', { vol: 0.3, pan: 0.15, rev: 0.3, layer: 1 });

  const plan: [string, string, number][] = [[PK_A, PK_CH_A, 0], [PK_B, PK_CH_B, 32], [PK_A, PK_CH_A, 64], [PK_B, PK_CH_B, 96]];
  const all: ChordSpan[] = [];
  for (const [mel, ch, t0] of plan) {
    const spans = parseChords(ch, 2, t0);
    all.push(...spans);
    const m = parseLine(mel, { unit: 0.5, barBeats: 2, t0, vel: 0.8 });
    s.notes(cl, m, { legato: 0.8 });
    s.notes(br, harmonyBelow(m, spans, { prefer: [3, 4, 8, 9] }), { legato: 0.8, vel: 0.8, transpose: -12 });
    s.notes(glk, m.filter((n) => n.d >= 1), { vel: 0.35, maxD: 0.3, transpose: 12 });
  }
  bassLine(s, tuba, all, 'march', { lo: 33, v: 0.85, bpb: 2 });
  comp(s, mar, all, { lo: 57, hi: 74, n: 3, step: 0.5, pattern: '.x.x', v: 0.5, d: 0.18, spread: 0.006 });
  comp(s, pz, all, { lo: 50, hi: 65, n: 2, step: 0.5, pattern: '.x.x', v: 0.45, d: 0.15, spread: 0.004 });
  comp(s, pno, all, { lo: 62, hi: 79, n: 3, step: 1, pattern: 'x.', v: 0.35, d: 0.3, spread: 0.01 });
  for (let bar = 0; bar < 64; bar++) {
    const t0 = bar * 2;
    drum(s, wb, bar % 8 === 7 ? 'x.xxx.x.' : 'x...x...', { t0, vel: 0.6, humanize: 0.1 });
    drum(s, sn, bar % 4 === 3 ? '..x.x.xx' : '..x...x.', { t0, vel: 0.7, humanize: 0.1 });
    drum(s, bd, 'X...X...', { t0, vel: 0.8 });
  }
  s.gain = 0.8;
  return s.build(0, 128);
}

// ───────────────────────────── the Doctor (boss21, cine_gafanhoto) ─────────────────────────────

const GF_A =
  'D5:1 F5:1 A5:1 F5:1 D5:1 F5:1 A5:2 | G5:1 Bb5:1 G5:1 E5:1 C#5:2 A4:2 | D5:1 E5:1 F5:1 G5:1 A5:2 D6:2 | C#6:4 A5:4 |' +
  'Bb5:1 A5:1 G5:1 F5:1 E5:2 G5:2 | A5:1 G5:1 F5:1 E5:1 D5:2 F5:2 | E5:1 F5:1 G5:1 E5:1 C#5:2 E5:2 | D5:6 r:2';
const GF_B =
  'F5:2 A5:2 C6:3 Bb5:1 | A5:2 G5:2 F5:4 | Bb5:2 A5:2 G5:2 F5:2 | E5:6 r:2 |' +
  'D5:1 F5:1 A5:1 D6:1 C#6:2 A5:2 | Bb5:1 A5:1 G5:1 F5:1 E5:2 C#5:2 | D5:1 E5:1 F5:1 G5:1 A5:2 C#5:2 | D5:4 r:2 A4:1 C#5:1';
const GF_CH_A = 'Dm | Gm A | Dm | A | Gm C | Dm Bb | A | Dm';
const GF_CH_B = 'F | C F | Bb | A | Dm | Gm A | Dm A | Dm A';

export function boss21(): SongData {
  const s = new Song('boss21', 144, 4, 2202);
  s.bright = true;
  const ost = s.ch('pizz ostinato', 'pizz', { vol: 0.5, pan: -0.15, rev: 0.22 });
  const mar = s.ch('marimba', 'marimba', { vol: 0.4, pan: 0.25, rev: 0.2 });
  const bass = s.ch('bass', 'bass', { vol: 0.62, rev: 0.12 });
  const bd = s.ch('bass drum', 'bdrum', { vol: 0.26, rev: 0.2 });
  const sn = s.ch('snare', 'snare', { vol: 0.22, pan: 0.2, rev: 0.2 });
  const br = s.ch('brass', 'brass', { vol: 0.32, pan: 0.04, rev: 0.3, layer: 0.5 });
  const vln = s.ch('violin', 'violin', { vol: 0.22, pan: 0.2, rev: 0.35, layer: 0.5 });
  const cho = s.ch('choir', 'choir', { vol: 0.24, rev: 0.5, layer: 1 });
  const timp = s.ch('timpani', 'timp', { vol: 0.4, rev: 0.3, layer: 1 });
  const bell = s.ch('bells', 'bell', { vol: 0.1, pan: 0.3, rev: 0.45, layer: 1 });

  const plan: [string, string, number][] = [[GF_A, GF_CH_A, 0], [GF_B, GF_CH_B, 32], [GF_A, GF_CH_A, 64], [GF_B, GF_CH_B, 96]];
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
  comp(s, ost, all, { lo: 55, hi: 70, n: 3, step: 0.5, pattern: 'xxxxxxxx', v: 0.42, d: 0.16, spread: 0 });
  comp(s, mar, all, { lo: 62, hi: 77, n: 2, step: 0.5, pattern: 'x.xxx.xx', v: 0.4, d: 0.14, spread: 0.004 });
  bassLine(s, bass, all, 'sneak', { lo: 33, v: 0.78 });
  pad(s, cho, all, { lo: 55, hi: 72, n: 3, v: 0.34 });
  for (let bar = 0; bar < 32; bar++) {
    const t0 = bar * 4;
    drum(s, bd, 'X...x...X...x...', { t0, vel: 0.85 });
    drum(s, sn, '..x...x...x...xx', { t0, vel: 0.65 });
  }
  s.gain = 1.3;
  return s.build(0, 128);
}

// ───────────────────────────── cine_factory ─────────────────────────────

export function cineFactory(): SongData {
  const s = new Song('cine_factory', 100, 2, 2303);
  const mar = s.ch('marimba', 'marimba', { vol: 0.42, pan: -0.2, rev: 0.35 });
  const harp = s.ch('harp', 'harp', { vol: 0.36, pan: 0.2, rev: 0.4 });
  const cl = s.ch('clarinet', 'clar', { vol: 0.42, rev: 0.4 });
  const cel = s.ch('celesta', 'celesta', { vol: 0.34, pan: 0.3, rev: 0.45 });
  const tuba = s.ch('tuba', 'tuba', { vol: 0.36, rev: 0.2 });
  const str = s.ch('strings', 'strings', { vol: 0.26, rev: 0.5 });

  s.in('intro');
  s.note(cel, 0, 0.5, 74, 0.4); s.note(cel, 0.5, 0.5, 78, 0.4); s.note(cel, 1, 0.5, 81, 0.4); s.note(cel, 1.5, 0.5, 86, 0.35);

  s.in('loop');
  const A = parseChords(PK_CH_A, 2, 0);
  const m = parseLine(PK_A, { unit: 0.5, barBeats: 2, vel: 0.75 });
  s.notes(cl, m, { legato: 0.9 });
  s.notes(cel, m.filter((n) => n.d >= 1), { t0: 0, vel: 0.35, maxD: 0.4, transpose: 12 });
  bassLine(s, tuba, A, 'march', { lo: 33, v: 0.7, bpb: 2 });
  comp(s, mar, A, { lo: 57, hi: 74, n: 3, step: 0.5, pattern: '.x.x', v: 0.42, d: 0.2, spread: 0.006 });
  comp(s, harp, A, { lo: 50, hi: 67, n: 3, step: 1, pattern: 'x.', v: 0.38, d: 0.6, spread: 0.02 });
  pad(s, str, A, { lo: 50, hi: 67, n: 3, v: 0.26 });
  s.gain = 0.93;
  return s.build(2, 32);
}

// ───────────────────────────── cine_gafanhoto ─────────────────────────────

export function cineGafanhoto(): SongData {
  const s = new Song('cine_gafanhoto', 96, 4, 2404);
  const bcl = s.ch('bass clarinet', 'bclar', { vol: 0.5, rev: 0.3 });
  const pz = s.ch('pizz', 'pizz', { vol: 0.46, pan: 0.2, rev: 0.3 });
  const wb = s.ch('wood block', 'wblock', { vol: 0.24, pan: -0.3, rev: 0.2 });
  const cel = s.ch('celesta', 'celesta', { vol: 0.3, pan: 0.3, rev: 0.45 });
  const str = s.ch('strings', 'strings', { vol: 0.28, rev: 0.5 });

  s.in('intro');
  s.note(pz, 0, 1, 50, 0.5); s.note(pz, 1, 1, 45, 0.5); s.note(pz, 2, 1, 50, 0.5); s.note(pz, 3, 1, 45, 0.5);

  s.in('loop');
  const spans = parseChords(GF_CH_A, 4, 0);
  const m = parseLine(GF_A, { unit: 0.5, barBeats: 4, vel: 0.72 });
  s.notes(bcl, m, { transpose: -12, legato: 0.75 });
  s.notes(cel, m.filter((n) => n.d >= 2), { vel: 0.35, maxD: 0.5 });
  comp(s, pz, spans, { lo: 45, hi: 62, n: 2, step: 1, pattern: 'x.x.', v: 0.5, d: 0.25, spread: 0.004 });
  pad(s, str, spans, { lo: 45, hi: 62, n: 3, v: 0.28 });
  for (let bar = 0; bar < 8; bar++) drum(s, wb, bar % 2 ? 'x..x..x.x...x...' : 'x...x...x...x...', { t0: bar * 4, vel: 0.55 });
  s.gain = 1.1;
  return s.build(4, 32);
}
