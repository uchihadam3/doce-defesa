/**
 * Battle music of World 1.
 *  - battle1 "Chorinho da Confeitaria": a G-major choro (A A' B A' form, 32 bars at 112 bpm) with
 *    cavaquinho levada, upright-bass baixaria, pandeiro and shaker; intensity adds the flute lead
 *    (0.5) and then clarinet countermelody, glock, surdo, agogô, triangle and cuíca (1).
 *  - boss1 "Marcha do Sargento Colherada": a pompous D-minor march with tuba oom-pah, pizzicato,
 *    snare and brass; intensity adds the horn tune (0.5) and piccolo, cymbals, timpani, rolls (1).
 */
import { bassLine, comp, drum, pad, sambaFeel, Song, type SongData } from '../score';
import { type ChordSpan, guideTones, harmonyBelow, parseChords, parseLine } from '../theory';

// ───────────────────────────── battle1 ─────────────────────────────

const A1 =
  'B5:1 D6:2 B5:1 G5:1 D6:2 B5:1 A5:1 B5:1 A5:1 G5:1 E5:2 D5:2 |' +
  'G#5:1 B5:2 G#5:1 E5:1 B5:2 G#5:1 A5:1 G#5:1 A5:1 B5:1 D6:4 |' +
  'C6:1 E6:2 C6:1 A5:1 E6:2 C6:1 B5:1 C6:1 D6:1 E6:1 C6:2 A5:2 |' +
  'F#5:1 A5:2 C6:1 E6:1 D6:1 C6:1 A5:1 F#5:1 G5:1 A5:1 F#5:1 D5:4 |' +
  'D6:1 G6:2 D6:1 B5:1 G6:2 D6:1 E6:1 D6:1 C6:1 B5:1 A5:2 G5:2 |' +
  'D#6:1 F#6:2 D#6:1 B5:1 F#6:2 D#6:1 E6:1 D#6:1 E6:1 F#6:1 A5:2 F#5:2 |' +
  'G5:1 B5:2 E6:1 G6:2 E6:2 C#6:1 E6:2 G6:1 E6:1 C#6:1 A5:1 G5:1 |' +
  'F#5:1 A5:2 D6:1 C6:2 A5:2 F#5:1 E5:1 F#5:1 A5:1 D6:1 C6:1 B5:1 A5:1';

const A2 =
  'B5:1 D6:2 B5:1 G5:1 D6:2 B5:1 A5:1 B5:1 A5:1 G5:1 E5:2 D5:2 |' +
  'G#5:1 B5:2 G#5:1 E5:1 B5:2 G#5:1 A5:1 G#5:1 A5:1 B5:1 D6:4 |' +
  'C6:1 E6:2 C6:1 A5:1 E6:2 C6:1 B5:1 C6:1 D6:1 E6:1 C6:2 A5:2 |' +
  'Eb6:1 C6:2 A5:1 G5:1 Eb6:2 C6:1 D6:1 Eb6:1 D6:1 C6:1 A5:4 |' +
  'B5:1 D6:2 G6:1 F#6:1 E6:1 D6:1 B5:1 G5:1 A5:1 B5:1 D6:1 E6:4 |' +
  'G#5:1 B5:2 D6:1 E6:2 D6:2 B5:1 G#5:1 E5:1 G#5:1 B5:4 |' +
  'C6:1 A5:2 E5:1 G5:2 A5:2 F#5:1 A5:2 C6:1 E6:1 D6:1 C6:1 A5:1 |' +
  'G5:4! r:2 D5:1 G5:1 B5:1 D6:1 G6:2! r:4';

const B =
  'B5:6 A5:1 G5:1 F#5:4 G5:4 |' +
  'A5:6 G5:1 F#5:1 D#5:4 F#5:4 |' +
  'E6:6 D6:1 C6:1 B5:4 A5:2 G5:2 |' +
  'G#5:4 B5:4 D6:4 E6:4 |' +
  'C6:6 B5:1 A5:1 E6:4 C6:4 |' +
  'D6:6 C6:1 A5:1 F#5:4 A5:4 |' +
  'B5:2 E6:2 G6:4 F#6:4 D#6:4 |' +
  'E6:4 B5:4 A5:2 F#5:2 C6:2 A5:2';

const CH_A1 = 'G | E7 | Am | D7 | G | B7 | Em A7 | D7';
const CH_A2 = 'G | E7 | Am | Cm6 | G/D | E7 | Am7 D7 | G';
const CH_B = 'Em | B7 | Em | E7 | Am | D7 | Cmaj7 B7 | Em D7';

export function battle1(): SongData {
  const s = new Song('battle1', 112, 4, 101);
  s.feel = sambaFeel(1);
  s.bright = true;
  // layer 0: the regional (rhythm section)
  const bass = s.ch('bass', 'bass', { vol: 0.6, rev: 0.12 });
  const cav = s.ch('cavaquinho', 'cav', { vol: 0.46, pan: 0.3, rev: 0.15 });
  const gtr = s.ch('violão', 'guitar', { vol: 0.34, pan: -0.32, rev: 0.2 });
  const pj = s.ch('pandeiro jingles', 'pjingle', { vol: 0.3, pan: -0.15, rev: 0.12 });
  const pt = s.ch('pandeiro tum', 'ptum', { vol: 0.4, pan: -0.15, rev: 0.12 });
  const sh = s.ch('shaker', 'shaker', { vol: 0.22, pan: 0.42, rev: 0.08 });
  const kick = s.ch('kick', 'kick', { vol: 0.25, rev: 0.05 });
  // layer 0.5: the lead and the backbeat
  const fl = s.ch('flute', 'flute', { vol: 0.5, pan: 0.05, rev: 0.25, layer: 0.5 });
  const ps = s.ch('pandeiro slap', 'pslap', { vol: 0.34, pan: -0.15, rev: 0.12, layer: 0.5 });
  // layer 1: the full roda
  const cl = s.ch('clarinet', 'clar', { vol: 0.34, pan: -0.22, rev: 0.25, layer: 1 });
  const gl = s.ch('glock', 'glock', { vol: 0.14, pan: 0.35, rev: 0.3, layer: 1 });
  const su = s.ch('surdo', 'surdo', { vol: 0.3, rev: 0.1, layer: 1 });
  const ag = s.ch('agogô', 'agogo', { vol: 0.24, pan: 0.45, rev: 0.15, layer: 1 });
  const tri = s.ch('triangle', 'tri', { vol: 0.16, pan: -0.45, rev: 0.15, layer: 1 });
  const trm = s.ch('triangle muted', 'trim', { vol: 0.16, pan: -0.45, rev: 0.1, layer: 1 });
  const cu = s.ch('cuíca', 'cuica', { vol: 0.28, pan: 0.25, rev: 0.2, layer: 1 });

  const sections: [string, string][] = [[A1, CH_A1], [A2, CH_A2], [B, CH_B], [A2, CH_A2]];
  const allSpans: ChordSpan[] = [];
  sections.forEach(([mel, ch], i) => {
    const t0 = i * 32;
    const spans = parseChords(ch, 4, t0);
    allSpans.push(...spans);
    const m = parseLine(mel, { unit: 0.25, barBeats: 4, t0, vel: 0.78 });
    s.notes(fl, m, { legato: 0.92 });
    if (i === 0 || i === 3) s.notes(gl, m.filter((n) => n.d >= 0.5 || n.t % 1 === 0), { transpose: 12, vel: 0.6, maxD: 0.5 });
    if (i === 2) s.notes(cl, harmonyBelow(m, spans), { vel: 0.85 });
    else s.notes(cl, guideTones(spans, 59, 55, 70), { legato: 1, vel: 0.9 });
  });
  bassLine(s, bass, allSpans, 'choro', { lo: 40, v: 0.82 });
  comp(s, cav, allSpans, { lo: 62, hi: 77, n: 4, step: 0.25, pattern: 'X-xu-xux-xu-xu-u', v: 0.5, spread: 0.007, rootless: false });
  comp(s, gtr, allSpans, { lo: 50, hi: 67, n: 4, step: 0.25, pattern: 'x.....x.....x...', v: 0.5, d: 1.2, spread: 0.014, rootless: true });

  for (let bar = 0; bar < 32; bar++) {
    const t0 = bar * 4;
    drum(s, pj, 'x-o- x-ox x-o- x-ox', { t0, vel: 0.85, humanize: 0.15 });
    drum(s, pt, '...x .... ...X ...-', { t0, vel: 0.9 });
    drum(s, sh, '-o-x -o-x -o-x -o-x', { t0, vel: 0.8, humanize: 0.1 });
    drum(s, kick, 'x... .... x... ..-.', { t0, vel: 0.8 });
    drum(s, ps, '.... x... .... x..-', { t0, vel: 0.85 });
    drum(s, su, '.... o... .... X...', { t0, vel: 0.85 });
    drum(s, trm, 'x.x. x.x. x.x. x.x.', { t0, vel: 0.6 });
    drum(s, tri, '.x.. .x.. .x.. .x..', { t0, vel: 0.7 });
    // agogô (two-bar call): high = 79, low = 74
    const agp = bar % 2 === 0 ? [[0, 79], [0.5, 79], [1, 74], [1.75, 79], [2.5, 74], [3, 79]] : [[0.5, 74], [1, 79], [1.5, 79], [2.5, 74], [3.25, 74]];
    for (const [t, mm] of agp) s.note(ag, t0 + t, 0.3, mm, 0.6 + (t === 0 ? 0.2 : 0));
    if (bar % 4 === 3) {
      s.note(cu, t0 + 3, 0.3, 70, 0.6);
      s.note(cu, t0 + 3.5, 0.3, 76, 0.75);
    }
  }
  s.gain = 0.86;
  return s.build(0, 128);
}

// ───────────────────────────── boss1 ─────────────────────────────

const BOSS_A =
  'D5:3 A4:1 D5:3 F5:1 A5:6 F5:2 |' +
  'G5:3 F5:1 E5:3 D5:1 E5:4 A4:4 |' +
  'Bb4:3 D5:1 G5:4 F5:3 E5:1 D5:4 |' +
  'C#5:3 D5:1 E5:3 G5:1 F5:2 E5:2 D5:2 C#5:2 |' +
  'D5:3 A4:1 D5:3 F5:1 A5:3 Bb5:1 A5:4 |' +
  'F5:3 D5:1 Bb4:3 D5:1 F5:4 Bb5:4 |' +
  'G#4:3 B4:1 D5:3 E5:1 F5:2 E5:2 D5:2 B4:2 |' +
  'A4:4! r:2 A4:1 A4:1 C#5:2 E5:2 A5:4!';

const BOSS_B =
  'G5:2 r:2 G5:2 F#5:2 G5:2 r:2 D5:4 |' +
  'A5:2 r:2 A5:2 G#5:2 A5:2 r:2 E5:4 |' +
  'Bb5:2 A5:2 G5:2 F5:2 E5:2 F5:2 G5:2 E5:2 |' +
  'C#5:2 r:2 E5:2 r:2 A5:4 r:4 |' +
  'G5:2 r:2 G5:2 F#5:2 G5:2 r:2 D5:4 |' +
  'A5:2 r:2 A5:2 G#5:2 A5:2 r:2 E5:4 |' +
  'Bb5:2 C6:2 D6:2 Bb5:2 G5:2 A5:2 Bb5:2 G5:2 |' +
  'E5:2 F5:2 E5:2 D5:2 C#5:4 A4:4';

const BOSS_CH_A = 'Dm | Dm | Gm | A7 | Dm | Bb | E7 | A7';
const BOSS_CH_B = 'Gm | A7 | Bb | A7 | Gm | A7 | Bb Gm6 | A7';

export function boss1(): SongData {
  const s = new Song('boss1', 108, 4, 202);
  s.bright = true;
  const tuba = s.ch('tuba', 'tuba', { vol: 0.5, rev: 0.15 });
  const pz = s.ch('pizz chords', 'pizz', { vol: 0.42, pan: 0.25, rev: 0.2 });
  const pzm = s.ch('pizz tiptoe', 'pizz', { vol: 0.55, pan: -0.2, rev: 0.25 });
  const sn = s.ch('snare', 'snare', { vol: 0.34, pan: 0.12, rev: 0.18 });
  const bd = s.ch('bass drum', 'bdrum', { vol: 0.3, rev: 0.15 });
  const str = s.ch('low strings', 'strings', { vol: 0.24, rev: 0.3 });
  const br = s.ch('horns', 'brass', { vol: 0.7, pan: -0.08, rev: 0.25, layer: 0.5 });
  const stab = s.ch('brass stabs', 'brass', { vol: 0.34, pan: 0.15, rev: 0.25, layer: 0.5 });
  const sn2 = s.ch('snare ghosts', 'snare', { vol: 0.2, pan: 0.12, rev: 0.15, layer: 0.5 });
  const pic = s.ch('piccolo', 'flute', { vol: 0.3, pan: 0.3, rev: 0.25, layer: 1 });
  const gl = s.ch('glock', 'glock', { vol: 0.14, pan: 0.35, rev: 0.3, layer: 1 });
  const cym = s.ch('cymbals', 'cym', { vol: 0.32, pan: -0.25, rev: 0.3, layer: 1 });
  const timp = s.ch('timpani', 'timp', { vol: 0.5, rev: 0.3, layer: 1 });
  const roll = s.ch('roll', 'roll', { vol: 0.3, pan: 0.12, rev: 0.25, layer: 1 });

  const plan: [string, string, number][] = [[BOSS_A, BOSS_CH_A, 0], [BOSS_A, BOSS_CH_A, 1], [BOSS_B, BOSS_CH_B, 2], [BOSS_A, BOSS_CH_A, 3]];
  const all: ChordSpan[] = [];
  for (const [mel, ch, i] of plan) {
    const t0 = i * 32;
    const spans = parseChords(ch, 4, t0);
    all.push(...spans);
    const m = parseLine(mel, { unit: 0.25, barBeats: 4, t0, vel: 0.8 });
    if (i === 2) {
      // B: the sneaky tiptoe (pizzicato + piccolo), brass grumbles on the A7 bars
      s.notes(pzm, m, { maxD: 0.3 });
      s.notes(pic, m, { maxD: 0.4, vel: 0.9 });
      for (const sp of spans) {
        if (sp.c.sym === 'A7') {
          s.strum(stab, sp.t, 0.3, [57, 61, 64], 0.8, 0.005);
          s.strum(stab, sp.t + 3.5, 0.25, [57, 61, 64], 0.65, 0.005);
        }
      }
    } else {
      s.notes(br, m, { transpose: -12, legato: 0.9 });
      s.notes(pic, m, { legato: 0.6, vel: 0.75 });
      s.notes(gl, m.filter((n) => n.v > 0.85 || n.d >= 1), { vel: 0.7, maxD: 0.5 });
      // pompous stabs at the phrase ends
      s.strum(stab, t0 + 28, 0.5, [57, 61, 64, 67], 0.9, 0.006);
      s.strum(stab, t0 + 31, 0.7, [57, 61, 64, 69], 1, 0.006);
      s.note(cym, t0, 2.5, 60, i === 3 ? 0.9 : 0.7);
    }
  }
  bassLine(s, tuba, all, 'march', { lo: 26, v: 0.85 });
  comp(s, pz, all, { lo: 55, hi: 69, n: 3, step: 1, pattern: '.x.x', v: 0.6, d: 0.25, spread: 0.004 });
  pad(s, str, all, { lo: 45, hi: 60, n: 3, v: 0.3 });
  for (let bar = 0; bar < 32; bar++) {
    const t0 = bar * 4;
    const end = bar % 8 === 7;
    drum(s, sn, end ? 'x.x. x.x. xxxx X...' : 'x..x x... x..x x.x.', { t0, vel: 0.85 });
    drum(s, sn2, '.-.. ..-- .-.. ..-.', { t0, vel: 0.9, humanize: 0.3 });
    drum(s, bd, 'X... .... x... ....', { t0, vel: 0.85 });
    if (bar % 4 === 0) {
      const c = all.find((x) => Math.abs(x.t - t0) < 1e-6)?.c;
      const root = c ? 38 + ((c.root - 2 + 12) % 12) : 38;
      s.note(timp, t0, 1, root, 0.7);
      s.note(timp, t0 + 2, 1, root + 7 > 57 ? root - 5 : root + 7, 0.5);
    }
    if (end) s.note(roll, t0, 3.9, 60, 0.6);
  }
  s.gain = 0.8;
  return s.build(0, 128);
}
