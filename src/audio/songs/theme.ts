/**
 * "Valsa de Cravo e Canela" — the main theme of Doce Defesa, and every track built on it:
 * menu (music-box waltz), map (walking 4/4 variation), cine_love, cine_sad (F minor),
 * cine_hope (building to a brave statement) and the credits (full arrangement).
 *
 * The melody is a 16-bar waltz in F with a warm jazz progression (I–vi–ii–V–iii–VI–ii–V, then
 * I–I7–IV–iv minor plagal–iii–VI7♭9–ii–V–I6/9). Motifs move in sequence (bars 1–2 / 3–4), the
 * climax lands on F6 over B♭maj7 and falls through D♭ (the borrowed minor iv: the "sigh").
 */
import { arp, bassLine, drum, pad, Song, type SongData, waltz } from '../score';
import { type Chord, type ChordSpan, harmonyBelow, type MelNote, parseChords, parseLine, transposeLine, transposeSpans, voice, warp } from '../theory';

// ───────────────────────────── the theme ─────────────────────────────

/** 3/4, unit = eighth note. */
export const THEME =
  'A5:3 G5:1 A5:2 | E6:4 D6:2 | G5:3 F5:1 G5:2 | D6:4 C6:2 | E6:3 D6:1 C6:2 | C6:3 A5:1 F#5:2 | A5:2 Bb5:2 D6:2 | C6:4 Bb5:2 |' +
  'A5:3 G5:1 A5:2 | Eb6:4 D6:2 | D6:2 F6:4 | Db6:4 C6:2 | A5:2 C6:2 E6:2 | Eb6:4 D6:2 | Bb5:2 A5:1 G5:2 E5:1 | F5:6';

export const THEME_CHORDS =
  'Fmaj7 | Dm9 | Gm7 | C9 | Am7 | D7 | Gm7 | C7sus4:2 C7:1 | Fmaj7 | F7 | Bbmaj7 | Bbm6 | Am7 | D7b9 | Gm7:1.5 C7:1.5 | F69';

/** The theme in F minor (for cine_sad). */
export const THEME_MINOR =
  'Ab5:3 G5:1 Ab5:2 | Eb6:4 Db6:2 | G5:3 F5:1 G5:2 | Db6:4 C6:2 | Eb6:3 Db6:1 C6:2 | C6:3 Ab5:1 F5:2 | Ab5:2 Bb5:2 Db6:2 | C6:4 Bb5:2 |' +
  'Ab5:3 G5:1 Ab5:2 | Eb6:4 Db6:2 | Db6:2 F6:4 | Db6:4 C6:2 | Ab5:2 C6:2 Eb6:2 | Eb6:4 Db6:2 | Bb5:2 Ab5:1 G5:2 E5:1 | F5:6';

export const THEME_MINOR_CHORDS =
  'Fm9 | Dbmaj9 | Bbm6 | C7b9 | Abmaj7 | Dbmaj7 | Bbm7 | C7sus4:2 C7:1 | Fm9 | F7b13 | Bbm9 | Gbmaj7#11 | Abmaj7 | Dbmaj9 | Gm7b5:1.5 C7b9:1.5 | Fmadd9';

/** The theme in 4/4 (waltz bars warped to a tresillo-like 3+3+2 lilt). */
export const THEME_CHORDS_44 =
  'Fmaj7 | Dm9 | Gm7 | C9 | Am7 | D7 | Gm7 | C7sus4:3 C7:1 | Fmaj7 | F7 | Bbmaj7 | Bbm6 | Am7 | D7b9 | Gm7:2 C7:2 | F69';

const W34: [number, number][] = [[0, 0], [1, 1.5], [1.5, 2], [2, 3], [3, 4]];

export const theme = (k = 0, vel = 0.8): MelNote[] => transposeLine(parseLine(THEME, { unit: 0.5, barBeats: 3, vel }), k);
export const themeMinor = (k = 0, vel = 0.8): MelNote[] => transposeLine(parseLine(THEME_MINOR, { unit: 0.5, barBeats: 3, vel }), k);
export const theme44 = (k = 0, vel = 0.8): MelNote[] => warp(theme(k, vel), 3, 4, W34);
export const chords = (t0 = 0, k = 0): ChordSpan[] => transposeSpans(parseChords(THEME_CHORDS, 3), k, t0);
export const chordsMinor = (t0 = 0): ChordSpan[] => parseChords(THEME_MINOR_CHORDS, 3, t0);
export const chords44 = (t0 = 0, k = 0): ChordSpan[] => transposeSpans(parseChords(THEME_CHORDS_44, 4), k, t0);

const shiftN = (n: MelNote[], dt: number): MelNote[] => n.map((x) => ({ ...x, t: x.t + dt }));
const range = (n: MelNote[], a: number, b: number): MelNote[] => n.filter((x) => x.t >= a - 1e-6 && x.t < b - 1e-6);
const spansIn = (s: ChordSpan[], a: number, b: number): ChordSpan[] => s.filter((x) => x.t >= a - 1e-6 && x.t < b - 1e-6);

// ───────────────────────────── menu ─────────────────────────────

export function menu(): SongData {
  const s = new Song('menu', 94, 3, 11);
  const mbox = s.ch('music box', 'mbox', { vol: 0.85, rev: 0.35 });
  const mbox8 = s.ch('music box 8va', 'mbox', { vol: 0.16, pan: 0.2, rev: 0.5 });
  const vln = s.ch('violins', 'violin', { vol: 0.42, pan: 0.12, rev: 0.45 });
  const harp = s.ch('harp', 'harp', { vol: 0.55, pan: -0.25, rev: 0.35 });
  const harpB = s.ch('harp bass', 'harp', { vol: 0.6, pan: -0.1, rev: 0.3 });
  const strings = s.ch('strings', 'strings', { vol: 0.3, rev: 0.5 });
  const pizz = s.ch('pizz', 'pizz', { vol: 0.38, pan: 0.05, rev: 0.3 });
  const cel = s.ch('celesta', 'celesta', { vol: 0.3, pan: 0.3, rev: 0.5 });

  // intro: the music box is wound and starts to sing
  s.in('intro');
  const intro = parseLine('C5:1 F5:1 A5:1 C6:1 E6:1 F6:1 | A6:2 r:4', { unit: 0.5, barBeats: 3, vel: 0.6 });
  s.notes(mbox, intro);
  s.note(harpB, 0, 3, 41, 0.6);
  s.note(strings, 0, 6, 65, 0.35);
  s.note(strings, 0, 6, 69, 0.3);
  s.note(strings, 0, 6, 72, 0.25);

  s.in('loop');
  const A = chords(0);
  const B = chords(48);
  // A: music box melody, harp waltz, a breath of strings
  s.notes(mbox, theme(0, 0.82));
  waltz(s, harpB, harp, A, { bassLo: 41, lo: 57, hi: 72, n: 3, vb: 0.7, vc: 0.38, chordD: 0.9, alt: true });
  pad(s, strings, A, { lo: 53, hi: 72, n: 3, v: 0.32 });
  // B: the violins take the tune, the music box shimmers an octave above, harp in eighths
  s.notes(vln, theme(0, 0.72), { t0: 48, legato: 1.0 });
  s.notes(mbox8, theme(12, 0.5), { t0: 48 });
  s.notes(mbox, harmonyBelow(theme(0, 0.55), chords(0)), { t0: 48 });
  arp(s, harp, B, { lo: 53, hi: 76, n: 4, step: 0.5, pattern: [0, 1, 2, 3, 2, 1], v: 0.4, d: 1.2 });
  waltz(s, pizz, -1, B, { bassLo: 38, lo: 0, hi: 0, vb: 0.7, alt: true });
  pad(s, strings, B, { lo: 55, hi: 74, n: 4, v: 0.38 });
  // little celesta answers in the held bars
  const fills: [number, string][] = [[45, 'A5:1 C6:1 F6:1 A6:1'], [93, 'C6:1 F6:1 A6:1 C7:1']];
  for (const [t, line] of fills) s.notes(cel, parseLine(line, { unit: 0.5, vel: 0.55 }), { t0: t + 1 });
  s.gain = 0.77;
  return s.build(6, 96);
}

// ───────────────────────────── map ─────────────────────────────

export function map(): SongData {
  const s = new Song('map', 104, 4, 23);
  const k = 2; // G major
  const pz = s.ch('pizz melody', 'pizz', { vol: 1.0, pan: -0.05, rev: 0.25 });
  const mar = s.ch('marimba', 'marimba', { vol: 0.4, pan: 0.2, rev: 0.25 });
  const fl = s.ch('flute', 'flute', { vol: 0.5, pan: 0.1, rev: 0.35 });
  const gl = s.ch('glock', 'glock', { vol: 0.16, pan: 0.3, rev: 0.4 });
  const gtr = s.ch('guitar', 'guitar', { vol: 0.42, pan: -0.3, rev: 0.2 });
  const cav = s.ch('cavaquinho', 'cav', { vol: 0.25, pan: 0.35, rev: 0.2 });
  const bass = s.ch('bass', 'bass', { vol: 0.45, rev: 0.12 });
  const sh = s.ch('shaker', 'shaker', { vol: 0.28, pan: 0.4, rev: 0.1 });
  const rim = s.ch('rim', 'rim', { vol: 0.22, pan: -0.35, rev: 0.15 });
  const wb = s.ch('woodblock', 'wblock', { vol: 0.16, pan: 0.45, rev: 0.2 });

  const A = chords44(0, k);
  const B = chords44(64, k);
  const mel = theme44(k - 12, 0.78);
  const hi = theme44(k, 0.75);
  // A: plucky — pizzicato tune, marimba doubling
  s.notes(pz, mel, { maxD: 0.45 });
  s.notes(mar, mel, { maxD: 0.6, vel: 0.85 });
  // B: the flute sings it legato, glock on the downbeats
  s.notes(fl, hi, { t0: 64 });
  s.notes(gl, hi.filter((n) => Math.abs(n.t % 4) < 0.01), { t0: 64, vel: 0.7 });
  for (const [sp, t0] of [[A, 0], [B, 64]] as [ChordSpan[], number][]) {
    // walking bass in two, guitar "chick" on 2 and 4
    walkBass(s, bass, sp);
    for (const x of sp) {
      for (let t = 0; t < x.d - 1e-6; t += 1) {
        const beat = Math.round((x.t + t) % 4);
        if (beat === 1 || beat === 3) {
          const v = voiceSmall(x.c, 55, 69);
          s.strum(gtr, x.t + t, 0.35, v, 0.45, 0.008);
        }
      }
    }
    drum(s, sh, 'x-o- x-o- x-o- x-o-', { t0, times: 16, vel: 0.9, humanize: 0.2 });
    drum(s, rim, '.... x... .... x...', { t0, times: 16, vel: 0.8 });
    drum(s, wb, '.... .... .... ..x. .... .... .... ....', { t0, times: 8, vel: 0.7 });
  }
  // B adds a light cavaquinho shimmer
  for (const x of B) {
    for (let t = 0; t < x.d - 1e-6; t += 1) {
      const T = x.t + t;
      const v = voiceSmall(x.c, 64, 79);
      s.strum(cav, T + 0.5, 0.2, v, 0.4, 0.006, -1);
      if (Math.round(T % 2) === 1) s.strum(cav, T + 0.75, 0.15, v, 0.28, 0.005, 1);
    }
  }
  s.gain = 1.26;
  return s.build(0, 128);
}

// small helpers shared by the 4/4 arrangements
function walkBass(s: Song, ch: number, sp: ChordSpan[]): void {
  bassLine(s, ch, sp, 'walk2', { lo: 36, v: 0.75 });
}
function voiceSmall(c: Chord, lo: number, hi: number): number[] {
  return voice(c, { lo, hi, n: 3, rootless: true });
}

// ───────────────────────────── cine_love ─────────────────────────────

export function cineLove(): SongData {
  const s = new Song('cine_love', 80, 3, 31);
  const mbox = s.ch('music box', 'mbox', { vol: 0.8, rev: 0.45 });
  const desc = s.ch('descant', 'mbox', { vol: 0.32, pan: 0.25, rev: 0.55 });
  const vln = s.ch('violins', 'violin', { vol: 0.5, pan: 0.1, rev: 0.5 });
  const clar = s.ch('clarinet', 'clar', { vol: 0.3, pan: -0.2, rev: 0.45 });
  const harp = s.ch('harp', 'harp', { vol: 0.36, pan: -0.25, rev: 0.45 });
  const harpB = s.ch('harp bass', 'harp', { vol: 0.42, pan: -0.1, rev: 0.4 });
  const str = s.ch('strings', 'strings', { vol: 0.4, rev: 0.55 });

  s.in('intro');
  s.notes(harp, parseLine('F3:1 C4:1 A4:1 C5:1 E5:1 A5:1 | F6:6', { unit: 0.5, barBeats: 3, vel: 0.5 }));
  s.note(str, 0, 6, 57, 0.3);
  s.note(str, 0, 6, 64, 0.25);

  s.in('loop');
  const A = chords(0);
  const B = chords(48);
  s.notes(mbox, theme(0, 0.75));
  arp(s, harp, A, { lo: 53, hi: 77, n: 4, step: 0.5, pattern: [0, 2, 3, 4, 3, 2], v: 0.36, d: 1.4 });
  waltz(s, harpB, -1, A, { bassLo: 36, lo: 0, hi: 0, vb: 0.6 });
  pad(s, str, A, { lo: 53, hi: 72, n: 4, v: 0.35 });
  // B: violins sing, the music box floats a descant (a sixth above), clarinet guide line
  s.notes(vln, theme(-12, 0.75), { t0: 48 });
  s.notes(desc, harmonyBelow(theme(0, 0.6), chords(0)), { t0: 48 });
  s.notes(clar, harmonyBelow(theme(-12, 0.6), chords(0), { prefer: [8, 9, 3, 4] }), { t0: 48, legato: 1 });
  arp(s, harp, B, { lo: 53, hi: 77, n: 4, step: 0.5, pattern: [0, 1, 2, 3, 2, 1], v: 0.36, d: 1.4 });
  waltz(s, harpB, -1, B, { bassLo: 36, lo: 0, hi: 0, vb: 0.6, alt: true });
  pad(s, str, B, { lo: 55, hi: 74, n: 4, v: 0.42 });
  s.gain = 0.95;
  return s.build(6, 96);
}

// ───────────────────────────── cine_sad ─────────────────────────────

export function cineSad(): SongData {
  const s = new Song('cine_sad', 66, 3, 41);
  const clar = s.ch('clarinet', 'clar', { vol: 0.6, rev: 0.5 });
  const vln = s.ch('violins', 'violin', { vol: 0.45, pan: 0.1, rev: 0.55 });
  const mbox = s.ch('music box (memory)', 'mbox', { vol: 0.22, pan: 0.3, rev: 0.65 });
  const pno = s.ch('piano', 'piano', { vol: 0.5, pan: -0.15, rev: 0.45 });
  const str = s.ch('strings', 'strings', { vol: 0.36, rev: 0.6 });
  const pizz = s.ch('pizz', 'pizz', { vol: 0.3, rev: 0.4 });

  s.in('intro');
  s.note(pno, 0, 3, 41, 0.5);
  s.note(pno, 0, 3, 53, 0.4);
  s.note(str, 0, 3, 56, 0.3);
  s.note(str, 0, 3, 60, 0.25);

  s.in('loop');
  const A = chordsMinor(0);
  const B = chordsMinor(48);
  s.notes(clar, themeMinor(-12, 0.7));
  arp(s, pno, A, { lo: 48, hi: 72, n: 4, step: 1, pattern: [0, 2, 3], v: 0.35, d: 2 });
  waltz(s, pno, -1, A, { bassLo: 41, lo: 0, hi: 0, vb: 0.45 });
  pad(s, str, A, { lo: 53, hi: 70, n: 3, v: 0.3 });
  s.notes(vln, themeMinor(-12, 0.7), { t0: 48 });
  s.notes(mbox, themeMinor(0, 0.5), { t0: 48 });
  arp(s, pno, B, { lo: 48, hi: 72, n: 4, step: 0.5, pattern: [0, 2, 3, 4, 3, 2], v: 0.3, d: 1.5 });
  waltz(s, pizz, -1, B, { bassLo: 36, lo: 0, hi: 0, vb: 0.6 });
  pad(s, str, B, { lo: 55, hi: 72, n: 4, v: 0.36 });
  s.gain = 0.96;
  return s.build(3, 96);
}

// ───────────────────────────── cine_hope ─────────────────────────────

export function cineHope(): SongData {
  const s = new Song('cine_hope', 96, 4, 53);
  const fl = s.ch('flute', 'flute', { vol: 0.55, rev: 0.45 });
  const br = s.ch('horns', 'brass', { vol: 0.5, pan: -0.1, rev: 0.4 });
  const vln = s.ch('violins', 'violin', { vol: 0.4, pan: 0.15, rev: 0.45 });
  const str = s.ch('strings', 'strings', { vol: 0.4, rev: 0.5 });
  const harp = s.ch('harp', 'harp', { vol: 0.35, pan: -0.3, rev: 0.4 });
  const tuba = s.ch('tuba', 'tuba', { vol: 0.45, rev: 0.25 });
  const timp = s.ch('timpani', 'timp', { vol: 0.5, rev: 0.4 });
  const sn = s.ch('snare', 'snare', { vol: 0.3, pan: 0.15, rev: 0.3 });
  const roll = s.ch('roll', 'roll', { vol: 0.32, pan: 0.15, rev: 0.35 });
  const bd = s.ch('bass drum', 'bdrum', { vol: 0.45, rev: 0.3 });
  const cym = s.ch('cymbal', 'cym', { vol: 0.32, pan: 0.3, rev: 0.4 });
  const swell = s.ch('swell', 'swell', { vol: 0.35, pan: -0.2, rev: 0.5 });
  const gl = s.ch('glock', 'glock', { vol: 0.2, pan: 0.35, rev: 0.45 });

  // intro (8 bars, F): a lone flute remembers the theme, the orchestra gathers courage
  s.in('intro');
  const iA = chords44(0).slice(0, 9);
  const mel = theme44(0, 0.7);
  s.notes(fl, range(mel, 0, 32));
  pad(s, str, iA.filter((x) => x.t < 32), { lo: 53, hi: 72, n: 3, v: 0.3 });
  arp(s, harp, spansIn(iA, 16, 32), { lo: 53, hi: 79, n: 4, step: 0.5, pattern: [0, 1, 2, 3, 4, 3, 2, 1], v: 0.32, d: 1 });
  for (let b = 4; b < 8; b++) s.note(timp, b * 4, 1, b < 7 ? 41 : 48, 0.35 + b * 0.05);
  s.note(roll, 28, 3.9, 60, 0.55);
  s.swellTo(swell, 32, 0.8);
  s.note(gl, 31, 1, 91, 0.5);
  s.note(gl, 31.5, 1, 96, 0.6);

  // loop (16 bars, G): brave — horns take the tune, violins soar an octave up
  s.in('loop');
  const k = 2;
  const L = chords44(0, k);
  const mg = theme44(k, 0.8);
  s.notes(br, transposeLine(mg, -12));
  s.notes(vln, mg, { vel: 0.85 });
  pad(s, str, L, { lo: 55, hi: 76, n: 4, v: 0.4 });
  arp(s, harp, L, { lo: 55, hi: 81, n: 4, step: 0.5, pattern: [0, 1, 2, 3, 4, 3, 2, 1], v: 0.3, d: 1 });
  bassLine(s, tuba, L, 'march', { lo: 31, v: 0.7 });
  for (let b = 0; b < 16; b++) {
    drum(s, sn, b % 4 === 3 ? 'x..x x.x. x..x xxxx' : 'x..- x... x..- x.-.', { t0: b * 4, vel: 0.8, humanize: 0.3 });
    drum(s, bd, 'x... .... o... ....', { t0: b * 4, vel: 0.8 });
    const c = L.find((x) => Math.abs(x.t - b * 4) < 1e-6)?.c;
    if (c) s.note(timp, b * 4, 1, 36 + ((c.root - 0 + 12) % 12) + (c.root < 2 ? 12 : 0), 0.5);
  }
  s.note(cym, 0, 2, 60, 0.8);
  s.note(cym, 32, 2, 60, 0.7);
  s.note(roll, 60, 3.8, 60, 0.5);
  s.swellTo(swell, 64, 0.6);
  s.notes(gl, mg.filter((n) => n.d >= 1.5), { transpose: 12, vel: 0.6 });
  s.gain = 1.05;
  return s.build(32, 64);
}

// ───────────────────────────── credits ─────────────────────────────

export function credits(): SongData {
  const s = new Song('credits', 92, 3, 61);
  const mbox = s.ch('music box', 'mbox', { vol: 0.6, rev: 0.4 });
  const mbox8 = s.ch('music box 8va', 'mbox', { vol: 0.25, pan: 0.25, rev: 0.5 });
  const cel = s.ch('celesta', 'celesta', { vol: 0.35, pan: 0.3, rev: 0.45 });
  const fl = s.ch('flute', 'flute', { vol: 0.5, pan: 0.05, rev: 0.4 });
  const vln = s.ch('violins', 'violin', { vol: 0.45, pan: 0.12, rev: 0.45 });
  const clar = s.ch('clarinet', 'clar', { vol: 0.3, pan: -0.2, rev: 0.4 });
  const gtr = s.ch('guitar', 'guitar', { vol: 0.42, pan: -0.3, rev: 0.25 });
  const vib = s.ch('vibes', 'vibes', { vol: 0.3, pan: 0.3, rev: 0.4 });
  const harp = s.ch('harp', 'harp', { vol: 0.32, pan: -0.35, rev: 0.4 });
  const bass = s.ch('bass', 'bass', { vol: 0.5, rev: 0.15 });
  const str = s.ch('strings', 'strings', { vol: 0.36, rev: 0.5 });
  const swish = s.ch('brush swish', 'swish', { vol: 0.25, pan: 0.2, rev: 0.2 });
  const tap = s.ch('brush tap', 'brush', { vol: 0.28, pan: 0.2, rev: 0.2 });
  const sh = s.ch('shaker', 'shaker', { vol: 0.2, pan: 0.4, rev: 0.15 });
  const gl = s.ch('glock', 'glock', { vol: 0.18, pan: 0.35, rev: 0.45 });

  // intro: the music box alone, then the celesta joins
  s.in('intro');
  s.notes(mbox, parseLine('F5:1 A5:1 C6:1 E6:1 F6:2 | A5:1 C6:1 E6:1 G6:1 A6:2 | Bb5:1 D6:1 F6:1 A6:1 Bb6:2 | C6:1 E6:1 G6:1 Bb6:1 C7:2', { unit: 0.5, barBeats: 3, vel: 0.6 }));
  s.notes(cel, parseLine('r:6 | r:6 | D5:6 | E5:6', { unit: 0.5, barBeats: 3, vel: 0.4 }));
  s.note(str, 6, 6, 58, 0.25);
  s.note(str, 6, 6, 62, 0.25);

  s.in('loop');
  const A = chords(0);
  const B = chords(48);
  // A: flute melody, guitar waltz with upright bass, brushes
  s.notes(fl, theme(0, 0.78));
  waltz(s, bass, gtr, A, { bassLo: 36, lo: 52, hi: 69, n: 3, vb: 0.75, vc: 0.42, chordD: 0.7, alt: true });
  pad(s, str, A, { lo: 53, hi: 72, n: 3, v: 0.3 });
  s.notes(cel, harmonyBelow(theme(0, 0.5), chords(0)).filter((n) => n.d >= 1));
  // B: violins + music box 8va + clarinet harmony, vibes comp, harp
  s.notes(vln, theme(-12, 0.78), { t0: 48 });
  s.notes(mbox8, theme(0, 0.6), { t0: 48 });
  s.notes(clar, harmonyBelow(theme(-12, 0.62), chords(0)), { t0: 48 });
  waltz(s, bass, vib, B, { bassLo: 36, lo: 57, hi: 72, n: 3, vb: 0.75, vc: 0.38, chordD: 0.8, alt: true });
  arp(s, harp, B, { lo: 55, hi: 79, n: 4, step: 0.5, pattern: [0, 1, 2, 3, 2, 1], v: 0.3, d: 1.2 });
  pad(s, str, B, { lo: 55, hi: 74, n: 4, v: 0.4 });
  drum(s, sh, 'x-o-o-', { t0: 48, step: 0.5, times: 16, vel: 0.8, humanize: 0.2 });
  for (let b = 0; b < 32; b++) {
    s.note(swish, b * 3, 1, 60, 0.55);
    drum(s, tap, '.xx', { t0: b * 3, step: 1, vel: b % 2 ? 0.55 : 0.65 });
  }
  s.notes(gl, parseLine('C6:1 F6:1 A6:1 C7:3', { unit: 0.5, vel: 0.6 }), { t0: 93 });
  s.gain = 1.13;
  return s.build(12, 96);
}

// ───────────────────────────── cine_wonder ─────────────────────────────

export function cineWonder(): SongData {
  const s = new Song('cine_wonder', 64, 4, 71);
  const cel = s.ch('celesta', 'celesta', { vol: 0.32, pan: 0.15, rev: 0.6 });
  const gl = s.ch('glass', 'glock', { vol: 0.22, pan: 0.35, rev: 0.7 });
  const mbox = s.ch('music box', 'mbox', { vol: 0.8, pan: -0.05, rev: 0.6 });
  const str = s.ch('strings', 'strings', { vol: 0.42, rev: 0.65 });
  const harp = s.ch('harp', 'harp', { vol: 0.35, pan: -0.3, rev: 0.6 });
  const vib = s.ch('vibes', 'vibes', { vol: 0.25, pan: -0.35, rev: 0.6 });
  const ch = s.ch('chimes', 'chimes', { vol: 0.4, pan: 0.4, rev: 0.6 });
  const sw = s.ch('swell', 'swell', { vol: 0.4, pan: -0.3, rev: 0.7 });

  s.in('intro');
  s.note(sw, 0.6, 3.4, 60, 0.7);
  s.note(str, 0, 8, 53, 0.25);
  s.note(str, 0, 8, 60, 0.22);
  s.note(ch, 6, 2, 60, 0.7);
  s.note(gl, 4, 2, 89, 0.4);

  s.in('loop');
  const L = parseChords('Fmaj9 | Dbmaj7#11 | Bbmaj9 | C9sus4 | Fmaj9 | Abmaj7#11 | Gm9 | C9sus4', 4);
  pad(s, str, L, { lo: 53, hi: 74, n: 4, v: 0.38 });
  // twinkling celesta: up-and-down sixteenths over the chord
  arp(s, cel, L, { lo: 72, hi: 96, n: 4, step: 0.25, pattern: [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 3, 4, 5], v: 0.38, d: 0.6 });
  arp(s, harp, L, { lo: 41, hi: 65, n: 4, step: 0.5, pattern: [0, 1, 2, 3, 4, -1, -1, -1], v: 0.35, d: 2 });
  for (const x of L) s.note(gl, x.t, 2, 84 + ((x.c.root + 7 - 0) % 12), 0.4);
  // the theme awakens on the music box (bars 5–8)
  s.notes(mbox, parseLine('A5:2 G5:1 A5:1 | C6:4 | G5:2 F5:1 G5:1 | D6:4', { unit: 1, barBeats: 4, vel: 0.6 }), { t0: 16 });
  s.notes(vib, parseLine('r:4 | r:4 | r:4 | r:2 D5:2 | r:4 | r:4 | r:4 | r:2 F5:1 G5:1', { unit: 1, barBeats: 4, vel: 0.4 }));
  s.note(ch, 0, 2, 60, 0.6);
  s.note(ch, 16, 2, 60, 0.5);
  s.swellTo(sw, 32, 0.45);
  s.gain = 1.32;
  return s.build(8, 32);
}
