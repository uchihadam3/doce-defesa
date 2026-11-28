/**
 * Music of World 4 — "Bosque de Algodão-Doce" (a cotton-candy grove at night).
 *
 *  - battle4 "Ciranda do Sereno": a dreamy E-minor → G ciranda (the slow round-dance of the
 *    Pernambuco coast) at 96 bpm: the surdo thumps on 1, the ganzá breathes, harp and guitar rock
 *    like a hammock; intensity adds the flute lullaby (0.5), then vibraphone answers, an "ooh"
 *    choir and soft palmas (1). The B section opens to G major under the moon.
 *  - boss4 "Tango da Dona Aranha": a sly A-minor tango — habanera pizzicato (3-3-2), sanfona
 *    stabs and a creeping bass; 0.5 brings the sanfona/violin theme with click-clack knitting
 *    (woodblock), and 1 the full strings, timpani and a hushed choir.
 *  - cine_night: the main theme as a lullaby on the music box and celesta, harp and strings.
 *  - cine_aranha: Dona Aranha's tango motif, slower and spookier (pizz, bass clarinet, celesta).
 *
 * Warm and hushed: no cymbal sizzle, the glassy instruments (celesta, music box) stay soft.
 */
import { arp, bassLine, comp, drum, pad, Song, type SongData, waltz } from '../score';
import { bassNote, type ChordSpan, guideTones, harmonyBelow, parseChords, parseLine } from '../theory';
import { chords, theme } from './theme';

// ───────────────────────────── battle4 ─────────────────────────────

const N4_A =
  'B4:2 E5:2 G5:2 F#5:1 E5:1 | D#5:3 E5:1 F#5:4 | G5:2 A5:2 B5:2 A5:1 G5:1 | F#5:6 r:2 |' +
  'E5:2 G5:2 B5:2 C6:1 B5:1 | A5:3 G5:1 F#5:4 | D#5:2 F#5:2 A5:2 G5:1 F#5:1 | E5:6 r:2';
const N4_A2 =
  'B4:2 E5:2 G5:2 F#5:1 E5:1 | D#5:3 E5:1 F#5:4 | G5:2 A5:2 B5:2 D6:1 C6:1 | B5:6 r:2 |' +
  'C6:2 B5:2 A5:2 G5:1 F#5:1 | G5:3 A5:1 B5:4 | A5:2 G5:2 F#5:2 D#5:1 F#5:1 | E5:4 r:2 D5:1 E5:1';
const N4_B =
  'G5:3 A5:1 B5:4 | D6:3 C6:1 B5:4 | C6:2 B5:2 A5:2 G5:2 | A5:6 r:2 |' +
  'B5:3 A5:1 G5:4 | E5:3 F#5:1 G5:4 | A5:2 G5:2 F#5:2 E5:2 | F#5:4 r:2 D#5:1 F#5:1';
const N4_A3 =
  'B4:2 E5:2 G5:2 F#5:1 E5:1 | D#5:3 E5:1 F#5:4 | G5:2 A5:2 B5:2 A5:1 G5:1 | F#5:6 r:2 |' +
  'E5:2 G5:2 B5:2 C6:1 B5:1 | A5:3 G5:1 F#5:4 | D#5:2 F#5:2 A5:2 G5:1 F#5:1 | E5:4 B4:1 C5:1 D5:1 D#5:1';
const N4_CH_A = 'Em | B7 | C | D | Em | Am | B7 | Em';
const N4_CH_A2 = 'Em | B7 | C | G | Am | Em | B7 | Em';
const N4_CH_B = 'G | G/B | C | D7 | G | Em | C B7 | Em B7';

export function battle4(): SongData {
  const s = new Song('battle4', 96, 4, 3101);
  s.bright = true;
  // layer 0: the ciranda circle
  const bass = s.ch('bass', 'bass', { vol: 0.68, rev: 0.15 });
  const harp = s.ch('harp', 'harp', { vol: 0.62, pan: -0.28, rev: 0.35 });
  const gtr = s.ch('guitar', 'guitar', { vol: 0.62, pan: 0.25, rev: 0.25 });
  const sur = s.ch('surdo', 'surdo', { vol: 0.62, rev: 0.18 });
  const gz = s.ch('ganzá', 'ganza', { vol: 0.28, pan: -0.38, rev: 0.12 });
  const tri = s.ch('triangle', 'triwm', { vol: 0.14, pan: 0.38, rev: 0.2 });
  // layer 0.5: the flute sings the lullaby
  const fl = s.ch('flute', 'flute', { vol: 0.5, pan: 0.04, rev: 0.35, layer: 0.5 });
  // layer 1: vibraphone answers, choir, palmas
  const vib = s.ch('vibraphone', 'vibes', { vol: 0.28, pan: 0.2, rev: 0.4, layer: 1 });
  const cho = s.ch('choir', 'choir', { vol: 0.22, rev: 0.5, layer: 1 });
  const clp = s.ch('palmas', 'clap', { vol: 0.16, pan: -0.12, rev: 0.25, layer: 1 });

  const plan: [string, string, number][] = [[N4_A, N4_CH_A, 0], [N4_A2, N4_CH_A2, 1], [N4_B, N4_CH_B, 2], [N4_A3, N4_CH_A, 3]];
  const all: ChordSpan[] = [];
  for (const [mel, ch, i] of plan) {
    const t0 = i * 32;
    const spans = parseChords(ch, 4, t0);
    all.push(...spans);
    const m = parseLine(mel, { unit: 0.5, barBeats: 4, t0, vel: 0.78 });
    s.notes(fl, m, { legato: 0.95 });
    if (i === 2) s.notes(vib, guideTones(spans, 71, 64, 79), { vel: 0.8 });
    else s.notes(vib, harmonyBelow(m, spans, { prefer: [8, 9, 3, 4] }), { legato: 0.9, vel: 0.8 });
    pad(s, cho, spans, { lo: 55, hi: 72, n: 3, v: 0.36 });
  }
  bassLine(s, bass, all, 'bossa', { lo: 38, v: 0.74 });
  arp(s, harp, all, { lo: 52, hi: 76, n: 4, step: 0.5, pattern: [0, 1, 2, 3, 2, 1, 2, 1], v: 0.32, d: 1.4 });
  comp(s, gtr, all, { lo: 52, hi: 67, n: 4, step: 0.5, pattern: 'x..x..x.', v: 0.42, d: 0.8, spread: 0.014, rootless: false });
  for (let bar = 0; bar < 32; bar++) {
    const t0 = bar * 4;
    const end = bar % 8 === 7;
    // ciranda: the big "tum" on 1 (everyone steps forward), softer on 3
    drum(s, sur, 'X.......o.......', { t0, vel: 0.9, d: 1.2 });
    drum(s, gz, 'x-o-x-o-x-o-x-o-', { t0, vel: 0.75, humanize: 0.2 });
    drum(s, tri, '....x.......x...', { t0, vel: 0.7 });
    drum(s, clp, end ? '....x...x...x.x.' : '....x.......x...', { t0, vel: 0.75 });
  }
  s.gain = 0.98;
  return s.build(0, 128);
}

// ───────────────────────────── Dona Aranha's tango (boss4, cine_aranha) ─────────────────────────────

const TG_A =
  'E5:3 F5:1 E5:2 D5:1 C5:1 | B4:3 C5:1 D5:4 | F5:3 G5:1 F5:2 E5:1 D5:1 | C5:6 r:2 |' +
  'A4:1 B4:1 C5:1 D5:1 E5:2 A5:2 | G#5:3 F5:1 E5:4 | D5:2 F5:2 B5:2 A5:1 G#5:1 | A5:6 r:2';
const TG_B =
  'C6:3 B5:1 A5:2 G5:2 | F5:3 E5:1 D5:4 | B5:3 A5:1 G#5:2 F5:2 | E5:6 r:2 |' +
  'A5:2 C6:2 E6:2 D6:1 C6:1 | B5:3 A5:1 G#5:4 | F5:2 E5:2 D5:2 B4:1 G#4:1 | A4:4 r:2 E5:1 G#5:1';
const TG_CH_A = 'Am | E7 | Dm | Am | Am | E7 | Dm6 E7 | Am';
const TG_CH_B = 'F | Dm | E7 | Am | F | E7 | Dm E7 | Am E7';

export function boss4(): SongData {
  const s = new Song('boss4', 108, 4, 3202);
  s.bright = true;
  // layer 0: the habanera walk (pizz, sanfona stabs, creeping bass)
  const pz = s.ch('pizz', 'pizz', { vol: 0.5, pan: -0.2, rev: 0.25 });
  const san = s.ch('sanfona', 'sanfona', { vol: 0.32, pan: 0.2, rev: 0.22 });
  const bass = s.ch('bass', 'bass', { vol: 0.5, rev: 0.15 });
  const bd = s.ch('bass drum', 'bdrum', { vol: 0.24, rev: 0.2 });
  const rim = s.ch('rim', 'rim', { vol: 0.14, pan: 0.3, rev: 0.2 });
  // layer 0.5: her theme, and the click-clack of the knitting needles
  const lead = s.ch('sanfona lead', 'sanfona', { vol: 0.5, pan: 0.04, rev: 0.25, layer: 0.5 });
  const vln = s.ch('violin', 'violin', { vol: 0.3, pan: 0.22, rev: 0.35, layer: 0.5 });
  const wb = s.ch('knitting', 'wblock', { vol: 0.14, pan: 0.42, rev: 0.2, layer: 0.5 });
  // layer 1: the moon goes out — full strings, timpani, hushed choir
  const str = s.ch('strings', 'strings', { vol: 0.32, rev: 0.45, layer: 1 });
  const timp = s.ch('timpani', 'timp', { vol: 0.42, rev: 0.3, layer: 1 });
  const cho = s.ch('choir', 'choir', { vol: 0.24, rev: 0.5, layer: 1 });

  const plan: [string, string, number][] = [[TG_A, TG_CH_A, 0], [TG_B, TG_CH_B, 32], [TG_A, TG_CH_A, 64], [TG_B, TG_CH_B, 96]];
  const all: ChordSpan[] = [];
  for (const [mel, ch, t0] of plan) {
    const spans = parseChords(ch, 4, t0);
    all.push(...spans);
    const m = parseLine(mel, { unit: 0.5, barBeats: 4, t0, vel: 0.8 });
    s.notes(lead, m, { legato: 0.8 });
    s.notes(vln, harmonyBelow(m, spans, { prefer: [3, 4, 8, 9] }), { legato: 0.9, vel: 0.85 });
    s.note(timp, t0, 1.5, bassNote(spans[0].c, 40), 0.6);
    s.note(timp, t0 + 28, 1, bassNote(spans[spans.length - 1].c, 40), 0.55);
  }
  // habanera: dotted 8th + 16th + two 8ths (3-3-2)
  comp(s, pz, all, { lo: 52, hi: 67, n: 3, step: 0.25, pattern: 'x..x..x.x..x..x.', v: 0.5, d: 0.2, spread: 0.004 });
  comp(s, san, all, { lo: 57, hi: 72, n: 3, step: 0.5, pattern: 'x.....x.', v: 0.5, d: 0.25, spread: 0, rootless: true });
  bassLine(s, bass, all, 'sneak', { lo: 33, v: 0.75 });
  pad(s, str, all, { lo: 48, hi: 67, n: 4, v: 0.3 });
  pad(s, cho, all, { lo: 57, hi: 72, n: 3, v: 0.36 });
  for (let bar = 0; bar < 32; bar++) {
    const t0 = bar * 4;
    drum(s, bd, 'X..x..x.X.......', { t0, vel: 0.8 });
    drum(s, rim, '....x.......x.x.', { t0, vel: 0.7, humanize: 0.2 });
    drum(s, wb, '..x...x...x.x.x.', { t0, vel: 0.6, humanize: 0.3 });
  }
  s.gain = 0.86;
  return s.build(0, 128);
}

// ───────────────────────────── cine_night ─────────────────────────────

export function cineNight(): SongData {
  const s = new Song('cine_night', 72, 3, 3303);
  const k = 2; // a warm lullaby
  const mb = s.ch('music box', 'mbox', { vol: 0.66, rev: 0.45 });
  const cel = s.ch('celesta', 'celesta', { vol: 0.3, pan: 0.25, rev: 0.5 });
  const harp = s.ch('harp', 'harp', { vol: 0.36, pan: -0.28, rev: 0.45 });
  const harpB = s.ch('harp bass', 'harp', { vol: 0.42, pan: -0.1, rev: 0.4 });
  const str = s.ch('strings', 'strings', { vol: 0.34, rev: 0.55 });
  const cho = s.ch('choir', 'choir', { vol: 0.2, rev: 0.6 });
  const fl = s.ch('flute', 'flute', { vol: 0.36, rev: 0.45 });

  s.in('intro');
  for (const [m, v] of [[50, 0.28], [57, 0.26], [62, 0.24], [66, 0.22]] as [number, number][]) s.note(str, 0, 9, m, v);
  s.notes(cel, parseLine('A5:1 F#5:1 D5:1 F#5:1 A5:1 D6:1 | C#6:3 A5:3', { unit: 0.5, barBeats: 3, vel: 0.35 }), { t0: 3 });

  s.in('loop');
  const A = chords(0, k);
  const B = chords(48, k);
  s.notes(mb, theme(k, 0.7));
  arp(s, harp, A, { lo: 50, hi: 77, n: 4, step: 0.5, pattern: [0, 1, 2, 3, 2, 1], v: 0.3, d: 1.4 });
  waltz(s, harpB, -1, A, { bassLo: 38, lo: 0, hi: 0, vb: 0.55, alt: true });
  pad(s, str, A, { lo: 50, hi: 69, n: 3, v: 0.3 });
  s.notes(fl, theme(k, 0.7), { t0: 48 });
  s.notes(cel, harmonyBelow(theme(k, 0.5), chords(0, k), { prefer: [8, 9, 3, 4] }), { t0: 48, legato: 0.9 });
  arp(s, harp, B, { lo: 50, hi: 77, n: 4, step: 0.5, pattern: [0, 2, 1, 3, 2, 1], v: 0.28, d: 1.4 });
  waltz(s, harpB, -1, B, { bassLo: 38, lo: 0, hi: 0, vb: 0.55, alt: true });
  pad(s, str, B, { lo: 53, hi: 72, n: 4, v: 0.32 });
  pad(s, cho, B, { lo: 57, hi: 72, n: 3, v: 0.34 });
  s.gain = 1.15;
  return s.build(9, 96);
}

// ───────────────────────────── cine_aranha ─────────────────────────────

export function cineAranha(): SongData {
  const s = new Song('cine_aranha', 92, 4, 3404);
  const pz = s.ch('pizz', 'pizz', { vol: 0.5, pan: -0.2, rev: 0.3 });
  const bcl = s.ch('bass clarinet', 'bclar', { vol: 0.5, rev: 0.25 });
  const cel = s.ch('celesta', 'celesta', { vol: 0.3, pan: 0.3, rev: 0.5 });
  const san = s.ch('sanfona', 'sanfona', { vol: 0.3, pan: 0.15, rev: 0.25 });
  const str = s.ch('strings', 'strings', { vol: 0.26, rev: 0.45 });
  const wb = s.ch('knitting', 'wblock', { vol: 0.14, pan: 0.42, rev: 0.2 });
  const timp = s.ch('timpani', 'timp', { vol: 0.4, rev: 0.3 });

  s.in('intro');
  s.note(timp, 0, 2, 45, 0.5);
  s.notes(cel, parseLine('E6:1 r:1 C6:1 r:1 A5:2 r:2', { unit: 0.5, barBeats: 4, vel: 0.4 }));

  s.in('loop');
  const spans = parseChords(TG_CH_A, 4, 0);
  const m = parseLine(TG_A, { unit: 0.5, barBeats: 4, vel: 0.78 });
  s.notes(bcl, m, { transpose: -12, legato: 0.8 });
  s.notes(cel, m.filter((n) => n.t >= 16), { transpose: 12, vel: 0.6 });
  comp(s, pz, spans, { lo: 52, hi: 67, n: 3, step: 0.25, pattern: 'x..x..x.x..x..x.', v: 0.5, d: 0.2, spread: 0.004 });
  comp(s, san, spans, { lo: 57, hi: 72, n: 3, step: 0.5, pattern: 'x.....x.', v: 0.45, d: 0.25, spread: 0, rootless: true });
  pad(s, str, spans, { lo: 48, hi: 64, n: 3, v: 0.3 });
  for (let bar = 0; bar < 8; bar++) drum(s, wb, '..x...x...x.x.x.', { t0: bar * 4, vel: 0.6, humanize: 0.3 });
  // ponte para a volta do loop (sem buraco na emenda)
  s.note(cel, 31, 0.5, 76, 0.5); s.note(cel, 31.5, 0.5, 80, 0.5);
  s.note(str, 30, 2.2, 52, 0.28); s.note(str, 30, 2.2, 56, 0.24);
  s.gain = 1.0;
  return s.build(4, 32);
}
