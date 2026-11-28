/**
 * "Bossa da Dona Cocada" — the shop: a cosy bossa nova in C. Nylon guitar on the bossa clave,
 * upright bass, brushes, rim clave and a vibraphone melody; the B section quotes the main theme
 * (warped into 4/4) on the flute while the vibes comp underneath.
 */
import { bassLine, comp, drum, Song, type SongData } from '../score';
import { parseChords, parseLine } from '../theory';
import { chords44, theme44 } from './theme';

const SHOP_A =
  'r:1 E5:1 G5:1 B5:3 A5:2 | G5:6 r:1 E5:1 | F5:1 A5:1 C6:1 E6:3 D6:2 | C6:2 B5:4 r:1 G5:1 |' +
  'r:1 G5:1 B5:1 D6:3 C6:2 | C#6:3 Bb5:3 G5:2 | F5:3 E5:1 F5:1 A5:3 | G5:4 F5:2 D5:2 |' +
  'r:1 E5:1 G5:1 B5:3 A5:2 | Bb5:6 r:1 G5:1 | A5:1 C6:1 E6:4 C6:2 | Ab5:4 G5:2 F5:2 |' +
  'E5:1 G5:1 B5:1 D6:5 | C#6:3 B5:3 A5:2 | C6:2 A5:2 B5:2 F5:2 | E5:8';

const SHOP_CH =
  'Cmaj9 | Am9 | Dm9 | G13 | Em7 | A7b9 | Dm9 | G7sus4 G7 | Cmaj9 | C9 | Fmaj7 | Fm6 | Em7 | A7 | Dm7 G7 | C69';

export function shop(): SongData {
  const s = new Song('shop', 126, 4, 303);
  const vib = s.ch('vibraphone', 'vibes', { vol: 0.62, pan: 0.12, rev: 0.4 });
  const fl = s.ch('flute', 'flute', { vol: 0.45, pan: -0.05, rev: 0.4 });
  const vibC = s.ch('vibes comp', 'vibes', { vol: 0.24, pan: 0.3, rev: 0.4 });
  const gtr = s.ch('nylon guitar', 'guitar', { vol: 0.75, pan: -0.28, rev: 0.25 });
  const bass = s.ch('bass', 'bass', { vol: 0.55, rev: 0.12 });
  const kick = s.ch('kick', 'kick', { vol: 0.15, rev: 0.05 });
  const rim = s.ch('rim clave', 'rim', { vol: 0.28, pan: 0.3, rev: 0.2 });
  const swish = s.ch('brush swish', 'swish', { vol: 0.3, pan: 0.15, rev: 0.15 });
  const tap = s.ch('brush tap', 'brush', { vol: 0.34, pan: 0.15, rev: 0.15 });
  const sh = s.ch('shaker', 'shaker', { vol: 0.14, pan: -0.4, rev: 0.1 });
  const str = s.ch('strings', 'strings', { vol: 0.16, rev: 0.5 });

  const A = parseChords(SHOP_CH, 4, 0);
  const B = chords44(64, -5);
  s.notes(vib, parseLine(SHOP_A, { unit: 0.5, barBeats: 4, vel: 0.75 }));
  s.notes(fl, theme44(-5, 0.75), { t0: 64 });
  const all = [...A, ...B];
  comp(s, gtr, all, { lo: 52, hi: 69, n: 4, step: 0.5, pattern: 'X..x..x..x..x.x.', v: 0.5, d: 0.42, spread: 0.016, rootless: true });
  bassLine(s, bass, all, 'bossa', { lo: 36, v: 0.8 });
  comp(s, vibC, B, { lo: 57, hi: 74, n: 3, step: 0.5, pattern: '..x.....x...x...', v: 0.45, d: 1.2, spread: 0.0, rootless: true, t0: 64 });
  for (let bar = 0; bar < 32; bar++) {
    const t0 = bar * 4;
    drum(s, kick, 'X..xX..x', { t0, step: 0.5, vel: 0.75 });
    drum(s, tap, '..x...x.', { t0, step: 0.5, vel: 0.8 });
    drum(s, sh, '-o-o-o-o-o-o-o-o', { t0, vel: 0.8, humanize: 0.3 });
    for (let b = 0; b < 4; b++) s.note(swish, t0 + b, 1, 60, b % 2 ? 0.7 : 0.5);
  }
  for (let two = 0; two < 16; two++) drum(s, rim, 'x..x..x...x..x..', { t0: two * 8, step: 0.5, vel: 0.8 });
  // a whisper of strings under the final bars of each half
  for (const t of [56, 120]) {
    s.note(str, t, 8, 64, 0.3);
    s.note(str, t, 8, 67, 0.25);
    s.note(str, t, 8, 71, 0.22);
  }
  s.gain = 0.9;
  return s.build(0, 128);
}
