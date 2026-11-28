/**
 * cine_danger "As Formigas Chegam": sneaky pizzicato ostinato over a C pedal, a tiptoeing
 * clarinet, heartbeat drum and violins creeping upward; the second half of the loop climbs a
 * semitone so the tension keeps rising.
 */
import { drum, pad, Song, type SongData } from '../score';
import { parseChords, parseLine, transposeLine, transposeSpans } from '../theory';

const OST = 'C3:1 r:1 G2:1 r:1 Ab2:1 r:1 G2:1 B2:1';
const SNEAK =
  'r:2 C4:1 D4:1 Eb4:1 r:1 D4:1 C4:1 | B3:2 r:2 G3:2 r:2 | r:2 Eb4:1 F4:1 Gb4:1 r:1 F4:1 Eb4:1 | D4:2 r:2 B3:4 |' +
  'r:2 C4:1 D4:1 Eb4:1 r:1 D4:1 C4:1 | G4:2 r:2 Eb4:2 r:2 | r:2 Ab4:1 G4:1 F#4:1 r:1 G4:1 Ab4:1 | B4:2 r:1 C5:1 D5:4!';
const CH = 'Cm | Cm | Abmaj7 | G7 | Cm | Cm | Fm | G7b9';

export function cineDanger(): SongData {
  const s = new Song('cine_danger', 100, 4, 401);
  const pz = s.ch('pizz ostinato', 'pizz', { vol: 0.85, pan: -0.15, rev: 0.25 });
  const pzh = s.ch('pizz high', 'pizz', { vol: 0.3, pan: 0.3, rev: 0.3 });
  const cl = s.ch('clarinet', 'clar', { vol: 0.5, pan: 0.1, rev: 0.3 });
  const str = s.ch('strings', 'strings', { vol: 0.3, rev: 0.4 });
  const vln = s.ch('violins', 'violin', { vol: 0.28, pan: 0.2, rev: 0.4 });
  const bd = s.ch('heartbeat', 'bdrum', { vol: 0.3, rev: 0.2 });
  const rim = s.ch('ticks', 'rim', { vol: 0.18, pan: 0.35, rev: 0.2 });
  const tuba = s.ch('tuba', 'tuba', { vol: 0.45, rev: 0.2 });
  const roll = s.ch('roll', 'roll', { vol: 0.28, rev: 0.3 });
  const sw = s.ch('swell', 'swell', { vol: 0.3, rev: 0.4 });

  s.in('intro');
  for (let b = 0; b < 4; b++) {
    s.notes(pz, parseLine(OST, { unit: 0.5, barBeats: 4, vel: 0.5 + b * 0.08 }), { t0: b * 4, maxD: 0.3 });
    drum(s, bd, 'X..x............', { t0: b * 4, vel: 0.5 + b * 0.1 });
  }
  s.note(str, 8, 8, 60, 0.2);
  s.note(str, 8, 8, 67, 0.18);

  s.in('loop');
  for (const k of [0, 1]) {
    const t0 = k * 32;
    for (let b = 0; b < 8; b++) {
      s.notes(pz, transposeLine(parseLine(OST, { unit: 0.5, barBeats: 4, vel: 0.68 }), k), { t0: t0 + b * 4, maxD: 0.3 });
      drum(s, bd, 'X..x............', { t0: t0 + b * 4, vel: 0.65 + (b % 4) * 0.05 });
      drum(s, rim, '.x.x.x.x', { t0: t0 + b * 4, step: 0.5, vel: 0.8 });
    }
    const mel = transposeLine(parseLine(SNEAK, { unit: 0.5, barBeats: 4, vel: 0.72 }), k);
    s.notes(cl, mel, { t0, legato: 0.7 });
    s.notes(pzh, mel.filter((n) => n.d <= 0.5), { t0, transpose: 12, maxD: 0.25, vel: 0.7 });
    pad(s, str, transposeSpans(parseChords(CH, 4), k, t0), { lo: 55, hi: 72, n: 3, v: 0.3 });
    // violins creep up, bar by bar
    [67, 68, 69, 71].forEach((m, i) => s.note(vln, t0 + 16 + i * 4, 4, m + k, 0.3 + i * 0.08));
    s.note(tuba, t0 + 15, 0.5, 36 + k, 0.6);
    s.note(tuba, t0 + 31, 0.5, 31 + k, 0.7);
    s.note(roll, t0 + 28, 3.9, 60, 0.55);
    s.swellTo(sw, t0 + 32, 0.6);
  }
  s.gain = 1.19;
  return s.build(16, 64);
}
