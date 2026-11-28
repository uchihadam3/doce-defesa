/**
 * Music of World 2 — "Pomar Cristalizado" (grandma's backyard orchard at dawn).
 *
 *  - battle2 "Baião do Pomar": a bright D-major baião / forró pé-de-serra (A A' B A'', 32 bars at
 *    120 bpm). Zabumba + bacalhau, warm triangle, ganzá, baião bass, viola caipira and sanfona
 *    offbeat chords; intensity adds the sanfona lead (0.5), then the pífano second voice, palmas
 *    and zabumba fills (1). The B section turns to B minor with a lydian (#11) "nordestino" lift.
 *  - boss2 "A Valsa da Dona Lagarta": a sly chromatic 3/4 crawl in A minor (pizz + tuba + bass
 *    clarinet inchworm ostinato, woodblock legs); 0.5 adds the greedy clarinet/bass-clarinet theme
 *    with brass and crunchy "chomps"; at 1 the crawl melts away and the same harmony becomes the
 *    Borboleta-Rainha's soaring, airy, slightly eerie waltz (flute, violins, "ooh" choir, harp).
 *  - cine_orchard: dawn over the crystal orchard — the main theme in D on the flute over harp and
 *    strings, then the sanfona carries it on a journey (valsa caipira with viola and bass).
 *  - cine_friend: Canela and the ant princess — an E-minor music-box dance with pizzicato and a
 *    tender clarinet.
 *  - cine_lagarta: Dona Lagarta munching through the orchard — the boss crawl, low reeds and
 *    crunchy bites, comic and a little ominous.
 *
 * Everything stays warm on a phone speaker: no glock/jingle/cymbal sizzle, leads at or below ~1.4 kHz
 * (only the quiet dawn birds of cine_orchard go higher, still under 2.4 kHz).
 */
import { arp, bassLine, comp, drum, pad, sambaFeel, Song, type SongData, waltz } from '../score';
import { bassNote, type ChordSpan, guideTones, harmonyBelow, type MelNote, parseChords, parseLine } from '../theory';
import { chords, theme } from './theme';

const at = (n: MelNote[], dt: number): MelNote[] => n.map((x) => ({ ...x, t: x.t + dt }));

// ───────────────────────────── battle2 ─────────────────────────────

const B2_A1 =
  'A4:2 D5:1 F#5:3 A5:2 G5:1 F#5:1 E5:2 D5:2 E5:2 |' +
  'F#5:3 E5:3 C5:2 D5:8 |' +
  'B4:2 D5:1 G5:3 B5:2 A5:1 G5:1 F#5:2 E5:2 G5:2 |' +
  'F#5:3 E5:3 D5:2 C#5:2 E5:1 A5:3 G5:2 |' +
  'F#5:3 A5:3 D6:2 C#6:1 B5:1 A5:2 F#5:2 A5:2 |' +
  'G5:3 E5:3 C5:2 G5:3 E5:3 C5:2 |' +
  'B4:2 D5:1 G5:3 B5:2 C#5:2 E5:1 G5:3 A5:2 |' +
  'F#5:4 D5:4 r:4 A4:1 B4:1 C#5:2';

const B2_A2_7 =
  'D5:2 D5:1 F#5:3 A5:2 G5:1 F#5:1 E5:2 D5:2 E5:2 |' +
  'F#5:3 E5:3 C5:2 D5:4 r:2 F#5:1 G5:1 |' +
  'A5:3 B5:3 D6:2 B5:2 A5:2 G5:2 B5:2 |' +
  'Bb5:3 A5:3 G5:2 E5:4 r:2 E5:1 F#5:1 |' +
  'F#5:3 A5:3 D6:2 C#6:1 D6:1 A5:2 F#5:2 D5:2 |' +
  'D#5:3 F#5:3 A5:2 B5:4 A5:2 F#5:2 |' +
  'G5:2 F#5:1 E5:3 D5:2 C#5:2 E5:1 G5:3 B5:2 |';

const B2_A2 = B2_A2_7 + 'A5:3 F#5:3 D5:2 D5:2 r:2 F#4:1 G4:1 A4:2';
const B2_A3 = B2_A2_7 + 'A5:3 F#5:3 D5:2! r:4 E4:1 F#4:1 G4:2';

const B2_B =
  'B4:4 D5:2 F#5:2 B5:6 A5:2 |' +
  'G5:2 F#5:2 E5:2 D5:2 F#5:8 |' +
  'E5:4 F#5:2 A#5:2 C#6:6 B5:2 |' +
  'B5:3 A5:3 F#5:2 D5:8 |' +
  'D5:2 G5:2 B5:2 D6:2 C#6:3 B5:3 A5:2 |' +
  'A5:4 F#5:4 D5:4 F#5:2 A5:2 |' +
  'G#5:3 B5:3 D6:2 C#6:2 B5:2 G#5:2 E5:2 |' +
  'A5:4 G5:2 E5:2 C#5:4 r:2 A4:1 C#5:1';

const B2_CH_A1 = 'D | D7 | G | D A7 | D | C | G A7 | D';
const B2_CH_A2 = 'D | D7 | G | Gm6 | D/A | B7 | Em7 A7 | D';
const B2_CH_B = 'Bm | Bm | F#7 | Bm | G | D | E7 | A7';

export function battle2(): SongData {
  const s = new Song('battle2', 120, 4, 1101);
  s.feel = sambaFeel(0.7);
  s.bright = true;
  // layer 0: the trio pé-de-serra (+ bass and viola)
  const bass = s.ch('bass', 'bass', { vol: 0.52, rev: 0.12 });
  const vio = s.ch('viola caipira', 'viola', { vol: 0.42, pan: -0.3, rev: 0.18 });
  const sch = s.ch('sanfona chords', 'sanfona', { vol: 0.25, pan: 0.22, rev: 0.18 });
  const zab = s.ch('zabumba', 'zab', { vol: 0.44, pan: -0.05, rev: 0.1 });
  const tak = s.ch('bacalhau', 'zabtak', { vol: 0.32, pan: -0.05, rev: 0.1 });
  const trm = s.ch('triangle muted', 'triwm', { vol: 0.25, pan: 0.38, rev: 0.12 });
  const tro = s.ch('triangle open', 'triw', { vol: 0.19, pan: 0.38, rev: 0.15 });
  const gz = s.ch('ganzá', 'ganza', { vol: 0.19, pan: -0.42, rev: 0.08 });
  // layer 0.5: the sanfona sings
  const lead = s.ch('sanfona lead', 'sanfona', { vol: 0.56, pan: 0.04, rev: 0.22, layer: 0.5 });
  // layer 1: pífano second voice, palmas, zabumba fills
  const fife = s.ch('pífano', 'flute', { vol: 0.3, pan: -0.18, rev: 0.25, layer: 1 });
  const clp = s.ch('palmas', 'clap', { vol: 0.24, pan: 0.15, rev: 0.2, layer: 1 });
  const zf = s.ch('zabumba fills', 'zab', { vol: 0.36, pan: 0.05, rev: 0.12, layer: 1 });
  const tk2 = s.ch('bacalhau 2', 'zabtak', { vol: 0.2, pan: 0.2, rev: 0.12, layer: 1 });

  const plan: [string, string, number][] = [[B2_A1, B2_CH_A1, 0], [B2_A2, B2_CH_A2, 1], [B2_B, B2_CH_B, 2], [B2_A3, B2_CH_A2, 3]];
  const all: ChordSpan[] = [];
  for (const [mel, ch, i] of plan) {
    const t0 = i * 32;
    const spans = parseChords(ch, 4, t0);
    all.push(...spans);
    const m = parseLine(mel, { unit: 0.25, barBeats: 4, t0, vel: 0.8 });
    s.notes(lead, m, { legato: 0.93 });
    if (i === 2) s.notes(fife, guideTones(spans, 74, 66, 81), { vel: 0.85 });
    else s.notes(fife, harmonyBelow(m, spans), { legato: 0.9, vel: 0.9 });
  }
  bassLine(s, bass, all, 'baiao', { lo: 38, v: 0.82 });
  // viola caipira on the baião cell (3+3+2), sanfona left hand "pah" on the offbeats
  comp(s, vio, all, { lo: 57, hi: 74, n: 4, step: 0.25, pattern: 'X..x..x.x..x..x.', v: 0.48, d: 0.55, spread: 0.009, rootless: false });
  comp(s, sch, all, { lo: 62, hi: 74, n: 3, step: 0.5, pattern: '.x.x.x.x', v: 0.5, d: 0.2, spread: 0, rootless: true });

  for (let bar = 0; bar < 32; bar++) {
    const t0 = bar * 4;
    const end = bar % 8 === 7;
    // zabumba: open "tum" on 1 and the a-of-1, a pressed "tum" on 2; bacalhau ticking in between
    drum(s, zab, 'X..x....X..x....', { t0, vel: 0.9, d: 0.8 });
    drum(s, zab, '....-.......-...', { t0, vel: 0.9, d: 0.1 });
    drum(s, tak, '..-.x.x-..-.x.x.', { t0, vel: 0.85, humanize: 0.2 });
    drum(s, trm, 'x-.-x-.-x-.-x-.-', { t0, vel: 0.85, humanize: 0.12 });
    drum(s, tro, '..x...x...x...x.', { t0, vel: 0.75 });
    drum(s, gz, 'o-x-o-x-o-x-o-x-', { t0, vel: 0.8, humanize: 0.15 });
    drum(s, clp, end ? '....x.......x.x.' : '....x.......x..-', { t0, vel: 0.85 });
    drum(s, tk2, '.x.....x.x.....x', { t0, vel: 0.7, humanize: 0.3 });
    if (bar % 4 === 3) drum(s, zf, end ? 'X.x.X.x.XxXxX.X.' : '........X..x.x.x', { t0, vel: 0.85, d: 0.6 });
  }
  s.gain = 0.94;
  return s.build(0, 128);
}

// ───────────────────────────── the Lagarta crawl (boss2, cine_lagarta) ─────────────────────────────

/**
 * The inchworm ostinato, one 3/4 bar per chord: bass, the semitone below, bass — a breath — then
 * the flattened fifth sliding onto the fifth. Pizz/tuba double the downbeat.
 */
function crawl(s: Song, spans: ChordSpan[], o: { reed: number; pz?: number; tuba?: number; v?: number }): void {
  const v = o.v ?? 0.75;
  for (const sp of spans) {
    for (let t = 0; t < sp.d - 1e-6; t += 3) {
      const T = sp.t + t;
      const R = bassNote(sp.c, 40);
      let f5 = bassNote(sp.c, R + 1, 'fifth');
      if (f5 - R > 9) f5 -= 12;
      if (f5 <= R) f5 = R + 7;
      const seq: [number, number, number][] = [[0, R, 1], [0.5, R - 1, 0.62], [1, R, 0.8], [2, f5 - 1, 0.62], [2.5, f5, 0.78]];
      for (const [dt, m, vv] of seq) s.note(o.reed, T + dt, 0.42, m, v * vv * (0.94 + s.rnd() * 0.1));
      if (o.pz !== undefined) s.note(o.pz, T, 0.5, R, v * 1.05);
      if (o.tuba !== undefined) s.note(o.tuba, T, 0.8, R - 12, v * 0.9);
    }
  }
}

// ───────────────────────────── boss2 ─────────────────────────────

const LAG_P1 =
  'A4:1 B4:1 C5:1 D#5:1 E5:2 | G#5:3 F5:1 E5:2 | D#5:1 E5:1 G5:1 F5:1 E5:1 D5:1 | C5:4 B4:1 A4:1 |' +
  'A4:1 C5:1 E5:1 G#5:1 A5:2 | Ab5:3 G5:1 F5:2 | E5:1 F5:1 E5:1 D5:1 B4:1 G#4:1 | B4:4 r:2';
const LAG_P2_7 =
  'A4:1 B4:1 C5:1 D#5:1 E5:2 | G#5:3 F5:1 E5:2 | D5:1 E5:1 F5:1 E5:1 D#5:1 E5:1 | A5:3 F#5:1 E5:2 |' +
  'D5:1 F5:1 B5:2 A5:2 | G#5:1 A5:1 G#5:1 F5:1 E5:1 D5:1 | C5:2 B4:1 G#4:1 A4:2 |';
const LAG_P2 = LAG_P2_7 + 'A4:2 r:4';
const LAG_P2_END = LAG_P2_7 + 'B4:2 C5:1 B4:1 E4:1 G#4:1';
const LAG_B =
  'C5:1 C5:1 r:1 A4:1 C5:1 E5:1 | G5:3 F5:1 E5:2 | B4:1 B4:1 r:1 G4:1 B4:1 D5:1 | F5:3 E5:1 C#5:2 |' +
  'A4:1 A4:1 r:1 F4:1 A4:1 C5:1 | Eb5:3 D5:1 B4:2 | E5:1 G5:1 B5:1 C6:1 B5:1 G5:1 | G#5:3 F5:1 D5:1 B4:1 |' +
  'C5:1 C5:1 r:1 A4:1 C5:1 E5:1 | A5:3 G5:1 F#5:1 C5:1 | B4:1 B4:1 r:1 G4:1 B4:1 D5:1 | G5:3 F5:1 E5:1 C#5:1 |' +
  'D5:1 E5:1 F5:1 A5:1 C6:2 | Ab5:2 F5:2 D5:2 | A4:1 B4:1 D5:1 E5:1 A5:2 | G#5:2 F5:1 E5:1 D5:1 B4:1';

// the Borboleta-Rainha's waltz (unit = quarter)
const BUT_P1 = 'E5:1 A5:2 | B5:3 | C6:2 B5:1 | A5:3 | C6:1 E6:2 | D6:3 | G#5:2 B5:1 | B5:3';
const BUT_P2_7 = 'E5:1 A5:2 | B5:3 | C6:1 D6:1 E6:1 | E6:2 D6:1 | B5:3 | G#5:2 B5:1 | A5:3 |';
const BUT_P2 = BUT_P2_7 + 'A5:3';
const BUT_P2_END = BUT_P2_7 + 'G#5:3';
const BUT_B =
  'A5:1 C6:2 | E6:3 | D6:2 B5:1 | C#6:3 | E6:3 | D6:2 B5:1 | G5:1 B5:1 E6:1 | D6:2 G#5:1 |' +
  'A5:1 C6:2 | E6:3 | D6:2 B5:1 | C#6:2 E6:1 | F6:2 E6:1 | D6:3 | B5:3 | G#5:3';

const BOSS2_P1 = 'Am | Ammaj7/G# | Am7/G | D9/F# | Fmaj7 | Bb7 | E7 | E7';
const BOSS2_P2 = 'Am | Ammaj7/G# | Am7/G | D9/F# | Dm6/F | E7 | Am | Am';
const BOSS2_P2_END = 'Am | Ammaj7/G# | Am7/G | D9/F# | Dm6/F | E7 | Am | E7';
const BOSS2_B = 'Fmaj7 | Fmaj7 | Em7 | A7 | Dm9 | G7 | Cmaj7 | E7 | Fmaj7 | F#m7b5 | Em7 | A7 | Dm7 | Bb7 | E7sus4 | E7';

export function boss2(): SongData {
  const s = new Song('boss2', 144, 3, 1202);
  s.bright = true;
  // layer 0: the crawl (fades away when she becomes the butterfly) + pizz bass and a low string bed
  const pzb = s.ch('pizz bass', 'pizz', { vol: 0.62, pan: -0.08, rev: 0.22 });
  const str = s.ch('low strings', 'strings', { vol: 0.2, rev: 0.35 });
  const tuba = s.ch('tuba', 'tuba', { vol: 0.42, rev: 0.15, out: 1 });
  const bcl = s.ch('bass clarinet crawl', 'bclar', { vol: 0.5, pan: 0.1, rev: 0.18, out: 1 });
  const pzc = s.ch('pizz chords', 'pizz', { vol: 0.34, pan: 0.28, rev: 0.22, out: 1 });
  const wb = s.ch('woodblock legs', 'wblock', { vol: 0.14, pan: 0.4, rev: 0.2, out: 1 });
  const bd = s.ch('bass drum', 'bdrum', { vol: 0.22, rev: 0.18, out: 1 });
  // layer 0.5: Dona Lagarta's greedy theme
  const cl = s.ch('clarinet', 'clar', { vol: 0.42, pan: -0.05, rev: 0.25, layer: 0.5, out: 1 });
  const bcl2 = s.ch('bass clarinet theme', 'bclar', { vol: 0.26, pan: -0.15, rev: 0.22, layer: 0.5, out: 1 });
  const br = s.ch('muted brass', 'brass', { vol: 0.3, pan: 0.18, rev: 0.25, layer: 0.5, out: 1 });
  const cr = s.ch('chomps', 'crunch', { vol: 0.34, pan: 0.25, rev: 0.15, layer: 0.5, out: 1 });
  const rim = s.ch('tiptoes', 'rim', { vol: 0.12, pan: -0.35, rev: 0.2, layer: 0.5, out: 1 });
  const timp = s.ch('timpani', 'timp', { vol: 0.4, rev: 0.3, layer: 0.5 });
  // layer 1: the Borboleta-Rainha
  const fl = s.ch('flute', 'flute', { vol: 0.5, pan: 0.08, rev: 0.4, layer: 1 });
  const vln = s.ch('violins', 'violin', { vol: 0.34, pan: 0.2, rev: 0.42, layer: 1 });
  const cho = s.ch('choir', 'choir', { vol: 0.3, rev: 0.5, layer: 1 });
  const harp = s.ch('harp', 'harp', { vol: 0.42, pan: -0.28, rev: 0.4, layer: 1 });
  const harpB = s.ch('harp bass', 'harp', { vol: 0.5, pan: -0.12, rev: 0.35, layer: 1 });
  const cel = s.ch('celesta', 'celesta', { vol: 0.2, pan: 0.32, rev: 0.5, layer: 1 });

  const plan: [string, string, string, number, number][] = [
    [LAG_P1, BUT_P1, BOSS2_P1, 0, 8],
    [LAG_P2, BUT_P2, BOSS2_P2, 24, 8],
    [LAG_B, BUT_B, BOSS2_B, 48, 16],
    [LAG_P1, BUT_P1, BOSS2_P1, 96, 8],
    [LAG_P2_END, BUT_P2_END, BOSS2_P2_END, 120, 8],
  ];
  const all: ChordSpan[] = [];
  for (const [lag, but, ch, t0, bars] of plan) {
    const spans = parseChords(ch, 3, t0);
    all.push(...spans);
    const m = parseLine(lag, { unit: 0.5, barBeats: 3, t0, vel: 0.78 });
    s.notes(cl, m, { legato: 0.8 });
    s.notes(bcl2, m, { transpose: -12, legato: 0.7, vel: 0.9 });
    const b = parseLine(but, { unit: 1, barBeats: 3, t0, vel: 0.75 });
    s.notes(fl, b);
    s.notes(vln, harmonyBelow(b, spans, { prefer: [3, 4, 8, 9] }).map((n) => ({ ...n, m: n.m - 12 })), { vel: 0.95 });
    // greedy punctuation at the phrase ends: a brass grumble and chomp-chomp-chomp
    const endT = t0 + (bars - 1) * 3;
    const last = spans[spans.length - 1].c;
    const v = [bassNote(last, 52), bassNote(last, 52, 'third'), bassNote(last, 52, 'fifth')].sort((x, y) => x - y);
    s.strum(br, endT, 0.4, v, 0.7, 0.006);
    s.strum(br, endT + 1.5, 0.3, v.map((x) => x - 1), 0.55, 0.006);
    for (const [dt, vv] of [[1, 0.6], [1.5, 0.7], [2, 0.9]] as [number, number][]) s.note(cr, endT + dt, 0.3, 60, vv);
    s.note(timp, t0, 1.5, bassNote(spans[0].c, 40), 0.55);
    s.note(cel, t0, 2, bassNote(spans[0].c, 74, 'fifth'), 0.45);
    s.note(cel, t0 + 0.5, 2, bassNote(spans[0].c, 79), 0.4);
  }
  crawl(s, all, { reed: bcl, pz: pzb, tuba, v: 0.74 });
  comp(s, pzc, all, { lo: 55, hi: 69, n: 3, step: 1, pattern: '.xx', cycle: 3, v: 0.5, d: 0.25, spread: 0.004 });
  pad(s, str, all, { lo: 45, hi: 62, n: 3, v: 0.28 });
  pad(s, cho, all, { lo: 57, hi: 76, n: 3, v: 0.45 });
  arp(s, harp, all, { lo: 53, hi: 79, n: 4, step: 0.5, pattern: [-1, -1, 0, 1, 2, 3], v: 0.42, d: 1.4 });
  waltz(s, harpB, -1, all, { bassLo: 38, lo: 0, hi: 0, vb: 0.62, alt: true });
  for (let bar = 0; bar < 48; bar++) {
    const t0 = bar * 3;
    s.note(wb, t0 + 1.5, 0.2, bar % 2 ? 57 : 62, 0.5);
    s.note(wb, t0 + 2.5, 0.2, bar % 2 ? 62 : 57, 0.42);
    drum(s, rim, '..x.x.', { t0, step: 0.5, vel: 0.6, humanize: 0.2 });
    if (bar % 2 === 0) s.note(bd, t0, 1, 60, 0.6);
  }
  s.gain = 0.85;
  return s.build(0, 144);
}

// ───────────────────────────── cine_orchard ─────────────────────────────

export function cineOrchard(): SongData {
  const s = new Song('cine_orchard', 84, 3, 1303);
  const k = -3; // D major: the key of the orchard
  const fl = s.ch('flute', 'flute', { vol: 0.52, pan: 0.05, rev: 0.45 });
  const birds = s.ch('birds', 'flute', { vol: 0.16, pan: 0.45, rev: 0.55 });
  const san = s.ch('sanfona', 'sanfona', { vol: 0.5, pan: -0.06, rev: 0.35 });
  const harp = s.ch('harp', 'harp', { vol: 0.4, pan: -0.28, rev: 0.45 });
  const harpB = s.ch('harp bass', 'harp', { vol: 0.42, pan: -0.1, rev: 0.4 });
  const str = s.ch('strings', 'strings', { vol: 0.38, rev: 0.55 });
  const cho = s.ch('choir', 'choir', { vol: 0.24, pan: 0.1, rev: 0.6 });
  const cel = s.ch('celesta', 'celesta', { vol: 0.22, pan: 0.3, rev: 0.55 });
  const vio = s.ch('viola caipira', 'viola', { vol: 0.34, pan: -0.32, rev: 0.25 });
  const bass = s.ch('bass', 'bass', { vol: 0.46, rev: 0.15 });
  const zab = s.ch('zabumba heartbeat', 'zab', { vol: 0.26, rev: 0.2 });
  const tri = s.ch('triangle', 'triw', { vol: 0.1, pan: 0.35, rev: 0.3 });

  // intro: dawn breaks — a long D chord swells, birds wake, the harp climbs into the light
  s.in('intro');
  for (const [m, v] of [[50, 0.3], [57, 0.28], [62, 0.26], [66, 0.24]] as [number, number][]) s.note(str, 0, 12, m, v);
  for (const m of [62, 66, 69]) s.note(cho, 3, 9, m, 0.4);
  s.notes(harp, parseLine('D4:1 A4:1 D5:1 E5:1 F#5:1 A5:1 | D6:6', { unit: 0.5, barBeats: 3, vel: 0.45 }), { t0: 6 });
  const twitter = (t0: number, base: number): void => {
    s.notes(birds, parseLine(`${base === 0 ? 'A6' : 'B6'}:1 F#6:1 A6:1 r:1 D7:1 B6:3`, { unit: 0.25, vel: 0.5 }), { t0, maxD: 0.2 });
  };
  twitter(1.5, 0);
  twitter(4.25, 1);
  twitter(8.5, 0);
  s.note(cel, 9, 3, 86, 0.4);
  s.note(cel, 9.5, 3, 81, 0.35);

  s.in('loop');
  const A = chords(0, k);
  const B = chords(48, k);
  // A: the flute remembers the theme in the morning light
  s.notes(fl, theme(k, 0.76));
  arp(s, harp, A, { lo: 50, hi: 77, n: 4, step: 0.5, pattern: [0, 1, 2, 3, 2, 1], v: 0.34, d: 1.4 });
  waltz(s, harpB, -1, A, { bassLo: 38, lo: 0, hi: 0, vb: 0.6, alt: true });
  pad(s, str, A, { lo: 50, hi: 69, n: 3, v: 0.32 });
  pad(s, cho, A.filter((x) => x.t >= 24), { lo: 57, hi: 74, n: 3, v: 0.4 });
  twitter(13.5, 1);
  // B: the journey — the sanfona takes the tune, flute a sixth above, viola + bass waltz
  s.notes(san, theme(k - 12, 0.78), { t0: 48 });
  s.notes(fl, harmonyBelow(theme(k, 0.6), chords(0, k), { prefer: [3, 4, 8, 9] }), { t0: 48, legato: 0.95 });
  waltz(s, bass, vio, B, { bassLo: 38, lo: 57, hi: 72, n: 3, vb: 0.75, vc: 0.42, chordD: 0.7, alt: true });
  pad(s, str, B, { lo: 53, hi: 72, n: 4, v: 0.34 });
  for (let b = 0; b < 16; b++) {
    const t0 = 48 + b * 3;
    s.note(zab, t0, 1.2, 60, b % 4 === 0 ? 0.7 : 0.5);
    if (b % 2 === 1) s.note(tri, t0 + 2, 1, 60, 0.45);
  }
  s.note(cel, 45, 3, 86, 0.4);
  s.note(cel, 93, 3, 81, 0.35);
  s.gain = 1.18;
  return s.build(12, 96);
}

// ───────────────────────────── cine_friend ─────────────────────────────

const FR_A =
  'B5:1 G5:1 E5:1 G5:1 B5:2 | C6:1 B5:1 A5:1 E5:1 A5:2 | F#5:1 A5:1 C6:1 B5:1 A5:2 | B5:2 G5:2 r:2 |' +
  'E5:1 G5:1 C6:2 B5:1 A5:1 | A5:1 C6:1 E6:2 D6:1 C6:1 | C6:2 A5:1 D#5:2 F#5:1 | E5:4 r:2';
const FR_B =
  'G5:3 F#5:1 E5:2 | D5:4 B4:2 | C5:2 E5:2 A5:2 | F#5:4 r:2 |' +
  'B5:3 A5:1 G5:2 | E5:4 G5:2 | F#5:3 E5:1 C5:2 | D#5:4 r:2';
const FR_C =
  'E6:3 D6:1 B5:2 | C6:3 B5:1 G5:2 | B5:2 D6:2 B5:2 | A5:3 F#5:1 E5:2 |' +
  'G5:3 F#5:1 E5:2 | F#5:2 D#5:2 B4:2 | G5:1 F#5:1 E5:4 | r:4 B4:1 E5:1';
const FR_CH_A = 'Em | Am | D7 | G | C | Am | F#m7b5:1.5 B7:1.5 | Em';
const FR_CH_B = 'Cmaj7 | Bm7 | Am7 | D7 | Gmaj7 | Em7 | Am6 | B7';
const FR_CH_C = 'Cmaj7 | Am7 | G/B | Am6 | Em/B | B7 | Em | Em';

export function cineFriend(): SongData {
  const s = new Song('cine_friend', 104, 3, 1404);
  const mb = s.ch('music box', 'mbox', { vol: 0.78, rev: 0.4 });
  const mb8 = s.ch('music box descant', 'mbox', { vol: 0.22, pan: 0.25, rev: 0.5 });
  const cl = s.ch('clarinet', 'clar', { vol: 0.46, pan: -0.15, rev: 0.4 });
  const pzb = s.ch('pizz bass', 'pizz', { vol: 0.6, pan: -0.05, rev: 0.25 });
  const pzc = s.ch('pizz chords', 'pizz', { vol: 0.34, pan: 0.25, rev: 0.3 });
  const harp = s.ch('harp', 'harp', { vol: 0.32, pan: -0.3, rev: 0.4 });
  const str = s.ch('strings', 'strings', { vol: 0.22, rev: 0.5 });

  s.in('intro');
  s.notes(mb, parseLine('B4:1 E5:1 G5:1 B5:1 E6:2', { unit: 0.5, vel: 0.55 }));
  s.note(pzb, 0, 0.5, 40, 0.6);

  s.in('loop');
  const A = parseChords(FR_CH_A, 3, 0);
  const B = parseChords(FR_CH_B, 3, 24);
  const A2 = parseChords(FR_CH_A, 3, 48);
  const C = parseChords(FR_CH_C, 3, 72);
  const all = [...A, ...B, ...A2, ...C];
  const ma = parseLine(FR_A, { unit: 0.5, barBeats: 3, vel: 0.75 });
  const mbB = parseLine(FR_B, { unit: 0.5, barBeats: 3, t0: 24, vel: 0.72 });
  const mc = parseLine(FR_C, { unit: 0.5, barBeats: 3, t0: 72, vel: 0.72 });
  // A: the little dance on the music box; B: the clarinet, tender (the music box echoes it at the end)
  s.notes(mb, ma);
  s.notes(cl, mbB, { legato: 1 });
  s.notes(mb8, mbB.filter((n) => n.t >= 36), { vel: 0.8 });
  // A': music box + clarinet singing sixths below; C: together, slower, a little sad
  s.notes(mb, at(ma, 48));
  s.notes(cl, harmonyBelow(at(ma, 48), A2, { prefer: [8, 9, 3, 4] }).map((n) => ({ ...n, m: n.m - 12 })), { legato: 1, vel: 0.85 });
  s.notes(mb, mc);
  s.notes(cl, guideTones(C, 59, 55, 69), { vel: 0.8 });
  waltz(s, pzb, pzc, all, { bassLo: 40, lo: 55, hi: 69, n: 3, vb: 0.7, vc: 0.4, chordD: 0.3, alt: true });
  arp(s, harp, [...B, ...C], { lo: 52, hi: 76, n: 4, step: 0.5, pattern: [0, 1, 2, 3, 2, 1], v: 0.3, d: 1.2 });
  pad(s, str, all, { lo: 52, hi: 69, n: 3, v: 0.28 });
  s.gain = 0.56;
  return s.build(3, 96);
}

// ───────────────────────────── cine_lagarta ─────────────────────────────

export function cineLagarta(): SongData {
  const s = new Song('cine_lagarta', 120, 3, 1505);
  const bcl = s.ch('bass clarinet', 'bclar', { vol: 0.56, pan: 0.05, rev: 0.2 });
  const tuba = s.ch('tuba', 'tuba', { vol: 0.5, rev: 0.15 });
  const pz = s.ch('pizz', 'pizz', { vol: 0.5, pan: -0.15, rev: 0.22 });
  const san = s.ch('low sanfona', 'sanfona', { vol: 0.24, pan: 0.25, rev: 0.25 });
  const cl = s.ch('clarinet', 'clar', { vol: 0.48, pan: -0.1, rev: 0.25 });
  const bcl2 = s.ch('bass clarinet theme', 'bclar', { vol: 0.3, pan: -0.2, rev: 0.22 });
  const cr = s.ch('crunch', 'crunch', { vol: 0.46, pan: 0.2, rev: 0.15 });
  const bd = s.ch('bass drum', 'bdrum', { vol: 0.3, rev: 0.2 });
  const timp = s.ch('timpani', 'timp', { vol: 0.42, rev: 0.3 });
  const wb = s.ch('woodblock', 'wblock', { vol: 0.14, pan: 0.4, rev: 0.2 });
  const str = s.ch('low strings', 'strings', { vol: 0.22, rev: 0.35 });

  // intro: a hungry silence… a single bite, a low tuba "hmm"
  s.in('intro');
  s.note(cr, 1, 0.3, 60, 0.9);
  s.note(tuba, 3, 2.5, 33, 0.6);
  s.note(cr, 4.5, 0.3, 58, 0.6);
  s.note(timp, 3, 2, 45, 0.5);

  s.in('loop');
  const spans = [...parseChords(BOSS2_P1, 3, 0), ...parseChords(BOSS2_P1, 3, 24)];
  crawl(s, spans, { reed: bcl, pz, tuba, v: 0.78 });
  pad(s, str, spans, { lo: 45, hi: 60, n: 3, v: 0.3 });
  // the low sanfona pumps its 16' reeds on 2 and 3 (sly, a little drunk)
  comp(s, san, spans, { lo: 50, hi: 62, n: 3, step: 1, pattern: '.xx', cycle: 3, v: 0.5, d: 0.35, spread: 0.01 });
  // second half: Dona Lagarta's greedy theme
  const m = parseLine(LAG_P1, { unit: 0.5, barBeats: 3, t0: 24, vel: 0.78 });
  s.notes(cl, m, { legato: 0.8 });
  s.notes(bcl2, m, { transpose: -12, legato: 0.7, vel: 0.9 });
  // munching: CHOMP on the first bar of each pair, chomp-chomp-chomp on the next
  for (let bar = 0; bar < 16; bar++) {
    const t0 = bar * 3;
    if (bar % 2 === 0) {
      s.note(cr, t0, 0.3, 57, 0.95);
      s.note(bd, t0, 1, 60, 0.7);
    } else {
      s.note(cr, t0 + 1, 0.3, 62, 0.6);
      s.note(cr, t0 + 1.5, 0.3, 60, 0.7);
      s.note(cr, t0 + 2, 0.3, 64, 0.85);
    }
    s.note(wb, t0 + 1.5, 0.2, bar % 2 ? 57 : 62, 0.45);
    if (bar % 8 === 0) s.note(timp, t0, 1.5, 45, 0.6);
  }
  s.note(timp, 42, 1.5, 40, 0.55);
  s.gain = 1.0;
  return s.build(6, 48);
}
