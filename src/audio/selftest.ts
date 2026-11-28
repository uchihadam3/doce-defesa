/**
 * Pure (Node) self-test of the audio engine's data and DSP — no Web Audio needed.
 *   npx tsx src/audio/selftest.ts
 * Checks the theory helpers, builds every track/stinger (bar lengths are validated while parsing),
 * renders every instrument zone used and every SFX variant, and fails on NaN/silence.
 */
import assert from 'node:assert/strict';
import { peakOf } from './dsp';
import { INSTS, type InstId, renderZone, zoneOf } from './instruments';
import { SFX } from './sfx';
import { getSong, getStinger, STINGERS, type StingerKey, TRACKS, type TrackId } from './songs';
import { noteToMidi, parseChord, parseChords, parseLine, voice, warp } from './theory';
import { MUSIC_IDS, SFX_IDS } from './types';

export function selftest(log: (s: string) => void = console.log): void {
  assert.equal(noteToMidi('C4'), 60);
  assert.equal(noteToMidi('Bb5'), 82);
  assert.deepEqual(parseChord('Fmaj7').pcs, [5, 9, 0, 4]);
  assert.equal(voice(parseChord('Cmaj7'), { lo: 55, hi: 72, n: 4 }).length, 4);
  assert.throws(() => parseLine('A5:3 G5:1 | E6:4', { unit: 0.5, barBeats: 3 }));
  assert.throws(() => parseChords('C | D E:1', 4));
  const w = warp(parseLine('A5:3 G5:1 A5:2', { unit: 0.5 }), 3, 4, [[0, 0], [1, 1.5], [1.5, 2], [2, 3], [3, 4]]);
  assert.deepEqual(w.map((n) => [n.t, n.d]), [[0, 2], [2, 1], [3, 1]]);
  assert.deepEqual([...MUSIC_IDS].sort(), Object.keys(TRACKS).sort());
  assert.deepEqual([...SFX_IDS].sort(), Object.keys(SFX).sort());

  const zones = new Map<string, [InstId, number]>();
  const songs = [...(Object.keys(TRACKS) as TrackId[]).map(getSong), ...(Object.keys(STINGERS) as StingerKey[]).map(getStinger)];
  for (const s of songs) {
    assert.ok(s.loop.length > 0, s.id + ' has notes');
    for (const e of [...s.intro, ...s.loop]) {
      const inst = s.channels[e.ch].inst;
      zones.set(inst + ':' + zoneOf(inst, e.m), [inst, zoneOf(inst, e.m)]);
    }
    log(`${s.id}: ${((s.loopBeats * 60) / s.bpm).toFixed(1)}s loop, ${s.intro.length + s.loop.length} notes`);
  }
  let bytes = 0;
  for (const [k, [inst, z]] of zones) {
    const r = renderZone(inst, z);
    for (const d of [r.data, r.right]) {
      if (!d) continue;
      for (let i = 0; i < d.length; i++) if (!Number.isFinite(d[i])) throw new Error('non-finite sample in ' + k);
      assert.ok(peakOf(d) > 0.3, 'silent zone ' + k);
      bytes += d.length * 4;
    }
    if (r.loop) assert.ok(r.loop[1] * r.sr <= r.data.length, 'loop inside buffer ' + k);
  }
  log(`${zones.size} instrument zones (${Object.keys(INSTS).length} instruments), ${(bytes / 1048576).toFixed(1)} MB`);
  for (const id of SFX_IDS) {
    const r = SFX[id].render();
    for (const d of Array.isArray(r) ? r : [r]) {
      for (let i = 0; i < d.length; i++) if (!Number.isFinite(d[i])) throw new Error('non-finite sample in sfx ' + id);
      assert.ok(peakOf(d) > 0.3, 'silent sfx ' + id);
    }
  }
  log(`${SFX_IDS.length} sfx ok`);
}

const isMain = typeof process !== 'undefined' && Array.isArray(process.argv) && /selftest\.ts$/.test(process.argv[1] ?? '');
if (isMain) {
  selftest();
  console.log('audio selftest passed');
}
