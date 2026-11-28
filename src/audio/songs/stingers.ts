/** Short musical stingers (played once over the music, which ducks under them). */
import { arp, drum, pad, Song, type SongData } from '../score';
import { parseChords, parseLine } from '../theory';

export function victory(): SongData {
  const s = new Song('st_victory', 132, 4, 501);
  const fl = s.ch('flute', 'flute', { vol: 0.6, rev: 0.35 });
  const cav = s.ch('cav', 'cav', { vol: 0.45, pan: 0.3, rev: 0.25 });
  const gl = s.ch('glock', 'glock', { vol: 0.3, pan: -0.25, rev: 0.4 });
  const str = s.ch('strings', 'strings', { vol: 0.4, rev: 0.45 });
  const bass = s.ch('bass', 'bass', { vol: 0.65, rev: 0.15 });
  const pj = s.ch('pandeiro', 'pjingle', { vol: 0.35, pan: -0.2, rev: 0.15 });
  const su = s.ch('surdo', 'surdo', { vol: 0.5, rev: 0.15 });
  const tri = s.ch('triangle', 'tri', { vol: 0.22, pan: 0.4, rev: 0.3 });
  const ch = s.ch('chimes', 'chimes', { vol: 0.35, pan: -0.3, rev: 0.5 });
  s.notes(fl, parseLine('D5:1 G5:1 A5:1 B5:1 D6:2 B5:1 D6:1 G6:10!', { unit: 0.25, vel: 0.85 }));
  s.strum(cav, 0, 0.2, [67, 71, 74, 79], 0.7, 0.006);
  s.strum(cav, 0.5, 0.15, [67, 71, 74, 79], 0.5, 0.005, -1);
  s.strum(cav, 1, 0.2, [67, 71, 74, 79], 0.6, 0.006);
  s.strum(cav, 2, 1.2, [67, 71, 74, 76, 79], 0.85, 0.01);
  s.note(gl, 2, 2, 91, 0.7);
  s.note(gl, 2.02, 2, 98, 0.45);
  for (const m of [55, 59, 62, 64, 69]) s.note(str, 2, 2.2, m, 0.5);
  s.note(bass, 0, 1, 43, 0.8);
  s.note(bass, 2, 2, 43, 0.9);
  drum(s, pj, 'x-xx x-xX', { vel: 0.9 });
  s.note(su, 2, 1, 60, 0.9);
  s.note(tri, 2, 2, 60, 0.8);
  s.note(ch, 2, 2, 60, 0.7);
  s.gain = 1.14;
  return s.build(0, 5);
}

export function defeat(): SongData {
  const s = new Song('st_defeat', 92, 4, 502);
  const mb = s.ch('music box', 'mbox', { vol: 0.75, rev: 0.5 });
  const str = s.ch('strings', 'strings', { vol: 0.4, rev: 0.5 });
  const pz = s.ch('pizz', 'pizz', { vol: 0.5, rev: 0.3 });
  const cl = s.ch('clarinet', 'clar', { vol: 0.35, pan: -0.2, rev: 0.45 });
  s.notes(mb, parseLine('A5:1 F5:1 D5:1 C#5:1 D5:3', { unit: 1, vel: 0.7 }));
  s.notes(cl, parseLine('F4:2 E4:2 F4:3', { unit: 1, vel: 0.55 }));
  pad(s, str, parseChords('Dm:2 Gm6:2 | Dm', 4), { lo: 50, hi: 65, n: 3, v: 0.4 });
  s.note(pz, 0, 0.5, 38, 0.7);
  s.note(pz, 2, 0.5, 43, 0.6);
  s.note(pz, 4, 0.5, 38, 0.7);
  s.gain = 0.9;
  return s.build(0, 8);
}

export function stars(count: number): SongData {
  const n = Math.max(1, Math.min(3, Math.round(count)));
  const s = new Song('st_stars' + n, 120, 4, 503 + n);
  const gl = s.ch('glock', 'glock', { vol: 0.42, rev: 0.45 });
  const cel = s.ch('celesta', 'celesta', { vol: 0.4, pan: -0.2, rev: 0.45 });
  const harp = s.ch('harp', 'harp', { vol: 0.35, pan: 0.25, rev: 0.4 });
  const str = s.ch('strings', 'strings', { vol: 0.3, rev: 0.5 });
  const ch = s.ch('chimes', 'chimes', { vol: 0.35, pan: 0.35, rev: 0.5 });
  const tri = s.ch('tri', 'tri', { vol: 0.2, pan: -0.35, rev: 0.4 });
  const notes = [88, 91, 96];
  for (let i = 0; i < n; i++) {
    const t = i * 0.8;
    s.note(gl, t, 1.5, notes[i], 0.75 + i * 0.08);
    s.note(cel, t, 1.5, notes[i] - 12, 0.6);
    s.note(tri, t, 1, 60, 0.5 + i * 0.15);
  }
  const end = (n - 1) * 0.8 + 0.6;
  arp(s, harp, parseChords('Cmaj9:2', 2, end), { lo: 60, hi: 88, n: 5, step: 0.125, pattern: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, -1, -1, -1, -1, -1, -1], v: 0.5, d: 1.2 });
  for (const m of [60, 64, 67, 71]) s.note(str, end, 2, m, 0.4);
  if (n === 3) s.note(ch, end, 2, 60, 0.75);
  s.gain = [2.3, 1.7, 1.45][n - 1];
  return s.build(0, end + 3);
}

export function levelStart(): SongData {
  const s = new Song('st_level', 120, 4, 506);
  const fl = s.ch('flute', 'flute', { vol: 0.55, rev: 0.3 });
  const cav = s.ch('cav', 'cav', { vol: 0.45, pan: 0.3, rev: 0.2 });
  const pj = s.ch('pandeiro', 'pjingle', { vol: 0.35, pan: -0.2, rev: 0.15 });
  const su = s.ch('surdo', 'surdo', { vol: 0.5, rev: 0.12 });
  const gl = s.ch('glock', 'glock', { vol: 0.3, rev: 0.35 });
  const tri = s.ch('tri', 'tri', { vol: 0.2, pan: 0.4, rev: 0.3 });
  drum(s, pj, 'o-xx', { vel: 0.9 });
  s.notes(fl, parseLine('r:3 D6:1 G6:6!', { unit: 0.25, vel: 0.85 }));
  s.strum(cav, 1, 0.9, [67, 71, 74, 79], 0.8, 0.008);
  s.note(gl, 1, 1.5, 91, 0.7);
  s.note(su, 1, 1, 60, 0.9);
  s.note(tri, 1, 1.5, 60, 0.7);
  s.gain = 1.4;
  return s.build(0, 4);
}

export function worldClear(): SongData {
  const s = new Song('st_world', 116, 4, 507);
  const vln = s.ch('violins', 'violin', { vol: 0.55, pan: 0.12, rev: 0.45 });
  const br = s.ch('horns', 'brass', { vol: 0.45, pan: -0.12, rev: 0.4 });
  const str = s.ch('strings', 'strings', { vol: 0.42, rev: 0.5 });
  const harp = s.ch('harp', 'harp', { vol: 0.35, pan: -0.3, rev: 0.45 });
  const tuba = s.ch('tuba', 'tuba', { vol: 0.45, rev: 0.2 });
  const timp = s.ch('timp', 'timp', { vol: 0.5, rev: 0.35 });
  const roll = s.ch('roll', 'roll', { vol: 0.3, rev: 0.3 });
  const cym = s.ch('cym', 'cym', { vol: 0.4, pan: 0.3, rev: 0.4 });
  const ch = s.ch('chimes', 'chimes', { vol: 0.4, pan: 0.35, rev: 0.5 });
  const gl = s.ch('glock', 'glock', { vol: 0.3, pan: 0.3, rev: 0.45 });
  const mel = parseLine('A5:8 G5:4 A5:4 | E6:12 D6:4 | F6:16!', { unit: 0.25, barBeats: 4, vel: 0.85 });
  s.notes(vln, mel);
  s.notes(br, mel, { transpose: -12 });
  const spans = parseChords('Fmaj7 | Dm9:3 C7sus4:1 | F69', 4);
  pad(s, str, spans, { lo: 53, hi: 74, n: 4, v: 0.45 });
  arp(s, harp, spans, { lo: 53, hi: 84, n: 4, step: 0.25, pattern: [0, 1, 2, 3, 4, 5, 6, 7], v: 0.35, d: 0.8 });
  s.note(tuba, 0, 3.5, 29, 0.6);
  s.note(tuba, 4, 3, 26, 0.6);
  s.note(tuba, 8, 3, 29, 0.8);
  s.note(roll, 6, 2, 60, 0.6);
  s.note(timp, 8, 2, 41, 0.9);
  s.note(cym, 8, 3, 60, 0.85);
  s.note(ch, 8, 2, 60, 0.8);
  for (const [i, m] of [89, 93, 96, 101].entries()) s.note(gl, 8 + i * 0.25, 2, m, 0.6);
  return s.build(0, 13);
}
