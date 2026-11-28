/**
 * Pure (Node) self-test of the audio engine's data and DSP — no Web Audio needed.
 *   npx tsx src/audio/selftest.ts
 * Checks the theory helpers, builds every track/stinger (bar lengths are validated while parsing),
 * renders every instrument zone used and every SFX variant, and fails on NaN/silence.
 * World 2 also gets an offline mixdown (./mixdown): levels balanced against World 1, clean loop
 * seams, warm spectra (nothing shrill), intensity layers/crossfades and memory budgets.
 */
import assert from 'node:assert/strict';
import { peakOf } from './dsp';
import { INSTS, type InstId, renderZone, zoneOf } from './instruments';
import { hfRatio, loudness, mid, mixdown, phoneLoudness, seam, shrill, songBytes } from './mixdown';
import { chanGain } from './score';
import { renderSfx, SFX } from './sfx';
import { getSong, getStinger, NEXT, STINGERS, type StingerKey, TRACKS, type TrackId, WORLD2_TRACKS } from './songs';
import { noteToMidi, parseChord, parseChords, parseLine, voice, warp } from './theory';
import { MUSIC_IDS, SFX_IDS } from './types';

// medições reproduzíveis: os instrumentos sorteiam fase/afinação com Math.random, então o teste usa
// uma semente fixa (senão o volume medido varia ~1 dB de uma rodada para outra)
{ let seed = 20241128; Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); }

const MB = (b: number): string => (b / 1048576).toFixed(1) + ' MB';

export function selftest(log: (s: string) => void = console.log, o: { quick?: boolean } = {}): void {
  assert.equal(noteToMidi('C4'), 60);
  assert.equal(noteToMidi('Bb5'), 82);
  assert.deepEqual(parseChord('Fmaj7').pcs, [5, 9, 0, 4]);
  assert.deepEqual(parseChord('Ammaj7/G#').pcs, [9, 0, 4, 8]);
  assert.equal(voice(parseChord('Cmaj7'), { lo: 55, hi: 72, n: 4 }).length, 4);
  assert.throws(() => parseLine('A5:3 G5:1 | E6:4', { unit: 0.5, barBeats: 3 }));
  assert.throws(() => parseChords('C | D E:1', 4));
  const w = warp(parseLine('A5:3 G5:1 A5:2', { unit: 0.5 }), 3, 4, [[0, 0], [1, 1.5], [1.5, 2], [2, 3], [3, 4]]);
  assert.deepEqual(w.map((n) => [n.t, n.d]), [[0, 2], [2, 1], [3, 1]]);
  assert.deepEqual([...MUSIC_IDS].sort(), Object.keys(TRACKS).sort());
  assert.deepEqual([...MUSIC_IDS].sort(), Object.keys(NEXT).sort());
  assert.deepEqual([...SFX_IDS].sort(), Object.keys(SFX).sort());
  assert.ok(NEXT.battle2.includes('boss2'), 'battle2 prefetches boss2');
  // intensity layers: fade in below `layer`, out below `out` (boss2's crawl → butterfly)
  assert.equal(chanGain(0, { layer: 0 }), 1);
  assert.equal(chanGain(0.55, { layer: 0.5 }), 1);
  assert.equal(chanGain(0.15, { layer: 0.5 }), 0);
  assert.equal(chanGain(0.55, { layer: 0, out: 1 }), 1);
  assert.equal(chanGain(1, { layer: 0, out: 1 }), 0);
  assert.equal(chanGain(1, { layer: 1 }), 1);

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
  log(`${zones.size} instrument zones (${Object.keys(INSTS).length} instruments), ${MB(bytes)}`);
  let w2bytes = 0;
  for (const id of SFX_IDS) {
    const def = SFX[id];
    const r = renderSfx(id);
    for (const d of [r.data, r.right]) {
      if (!d) continue;
      for (let i = 0; i < d.length; i++) if (!Number.isFinite(d[i])) throw new Error('non-finite sample in sfx ' + id);
      assert.ok(peakOf(d) > 0.3, 'silent sfx ' + id);
    }
    if (def.lazy) {
      // World 2 must stay warm on a phone: little energy above 5 kHz, no loud pure tone above 2.5 kHz
      const sh = shrill(r.data, r.sr);
      assert.ok(sh.hf < 0.05, `sfx ${id} too bright: ${(sh.hf * 100).toFixed(1)}% above 5 kHz`);
      assert.ok(sh.tone < 0.05, `sfx ${id} has a piercing tone at ${sh.toneHz.toFixed(0)} Hz (${(sh.tone * 100).toFixed(1)}%)`);
      w2bytes += (r.data.length + (r.right?.length ?? 0)) * 4 * (def.variants ?? 1);
    }
  }
  // os efeitos dos mundos 2 em diante ficam na memória juntos: até 18 MB ainda é folgado num celular
  assert.ok(w2bytes < 18 * 1048576, 'World-2/3 sfx memory ' + MB(w2bytes));
  log(`${SFX_IDS.length} sfx ok (World 2: ${SFX_IDS.filter((id) => SFX[id].lazy).length} lazy, ${MB(w2bytes)}, all warm)`);
  if (!o.quick) mixChecks(log);
}

/** Offline mixdowns: World 2 against World 1 (levels, seams, spectra, memory). */
function mixChecks(log: (s: string) => void): void {
  const SR = 16000;
  const measure = (id: TrackId, I: number): { lu: number; ph: number; hf: number; hole: number; spike: number } => {
    const m = mixdown(getSong(id), I, { loops: 2, sr: SR });
    const x = mid(m);
    const a = m.loopAt;
    const b = m.loopAt + m.loopLen;
    for (let i = 0; i < x.length; i += 997) if (!Number.isFinite(x[i])) throw new Error('non-finite mix ' + id);
    const sm = seam(x, SR, b, a, b);
    const ia = Math.floor(a * SR);
    const ib = Math.floor(b * SR);
    return { lu: loudness(x, SR, ia, ib), ph: phoneLoudness(x, SR, ia, ib), hf: hfRatio(x.subarray(ia, ib), SR), ...sm };
  };
  const row = (id: TrackId, I: number, r: ReturnType<typeof measure>): string =>
    `${id} @${I}: ${r.lu.toFixed(1)} dB (phone ${r.ph.toFixed(1)}), ${(r.hf * 100).toFixed(2)}% >5k, seam hole ${r.hole.toFixed(1)} spike ${r.spike.toFixed(1)}`;
  const ok = (id: TrackId, I: number, r: ReturnType<typeof measure>): void => {
    assert.ok(r.lu > -45, `${id} @${I} is silent`);
    assert.ok(r.hole < 8, `${id} @${I}: a hole at the loop seam (${r.hole.toFixed(1)} dB)`);
    assert.ok(r.spike < 3, `${id} @${I}: a spike at the loop seam (${r.spike.toFixed(1)} dB)`);
    assert.ok(r.hf < 0.005, `${id} @${I}: too bright (${(r.hf * 100).toFixed(2)}% above 5 kHz)`);
  };
  // battles: battle2 within 2 dB of battle1 at every intensity — full-range and as heard on a phone
  // speaker — and louder as intensity rises
  const b2: number[] = [];
  for (const I of [0, 0.55, 1]) {
    const r1 = measure('battle1', I);
    const r2 = measure('battle2', I);
    ok('battle2', I, r2);
    log(row('battle1', I, r1) + '  |  ' + row('battle2', I, r2));
    assert.ok(Math.abs(r2.lu - r1.lu) < 2, `battle2 @${I} is ${(r2.lu - r1.lu).toFixed(1)} dB off battle1`);
    assert.ok(Math.abs(r2.ph - r1.ph) < 2, `battle2 @${I} is ${(r2.ph - r1.ph).toFixed(1)} dB off battle1 on a phone`);
    b2.push(r2.lu);
  }
  assert.ok(b2[0] < b2[1] && b2[1] < b2[2] + 0.5, 'battle2 layers build up');
  // battle3/4 and boss3/4: same rules as World 2
  for (const [bt, bs] of [['battle3', 'boss3'], ['battle4', 'boss4'], ['battle5', 'boss5'], ['battle6', 'boss6'], ['battle7', 'boss7'], ['battle8', 'boss8'], ['battle21', 'boss21'], ['battle51', 'boss51'], ['battle81', 'boss81']] as [TrackId, TrackId][]) {
  const b3: number[] = [];
  for (const I of [0, 0.55, 1]) {
    const r1 = measure('battle1', I);
    const r3 = measure(bt, I);
    ok(bt, I, r3);
    log(row('battle1', I, r1) + '  |  ' + row(bt, I, r3));
    assert.ok(Math.abs(r3.lu - r1.lu) < 2, `${bt} @${I} is ${(r3.lu - r1.lu).toFixed(1)} dB off battle1`);
    assert.ok(Math.abs(r3.ph - r1.ph) < 2, `${bt} @${I} is ${(r3.ph - r1.ph).toFixed(1)} dB off battle1 on a phone`);
    b3.push(r3.lu);
  }
  assert.ok(b3[0] < b3[1] && b3[1] < b3[2] + 0.5, `${bt} layers build up`);
  for (const I of [0.55, 1]) {
    const r1 = measure('boss1', I);
    const r3 = measure(bs, I);
    const rb = measure('battle1', I);
    ok(bs, I, r3);
    log(row('boss1', I, r1) + '  |  ' + row(bs, I, r3));
    assert.ok(r3.lu > r1.lu - 1.5 && r3.lu < rb.lu + 1.5, `${bs} @${I} level ${r3.lu.toFixed(1)} outside [boss1 ${r1.lu.toFixed(1)}, battle1 ${rb.lu.toFixed(1)}]`);
  }
  }
  // boss2: between boss1 and battle1 (± 1.5 dB) at 0.55 and 1; the butterfly crossfade keeps the level
  const bs: number[] = [];
  for (const I of [0, 0.55, 1]) {
    const r1 = measure('boss1', I);
    const r2 = measure('boss2', I);
    const rb = measure('battle1', I);
    ok('boss2', I, r2);
    log(row('boss1', I, r1) + '  |  ' + row('boss2', I, r2));
    if (I > 0) {
      assert.ok(r2.lu > r1.lu - 1.5 && r2.lu < rb.lu + 1.5, `boss2 @${I} level ${r2.lu.toFixed(1)} outside [boss1 ${r1.lu.toFixed(1)}, battle1 ${rb.lu.toFixed(1)}]`);
      assert.ok(r2.ph > r1.ph - 1.5 && r2.ph < rb.ph + 1.5, `boss2 @${I} phone level ${r2.ph.toFixed(1)} outside [boss1 ${r1.ph.toFixed(1)}, battle1 ${rb.ph.toFixed(1)}]`);
    }
    bs.push(r2.lu);
  }
  assert.ok(Math.abs(bs[2] - bs[1]) < 2.5, 'boss2 crawl → butterfly keeps its level');
  // cutscenes: within 2.5 dB of the World-1 cutscene average
  const ref = ['cine_wonder', 'cine_love', 'cine_danger', 'cine_sad', 'cine_hope'] as TrackId[];
  const refs = ref.map((id) => measure(id, 0.55));
  const refLu = refs.reduce((a, r) => a + r.lu, 0) / ref.length;
  const refPh = refs.reduce((a, r) => a + r.ph, 0) / ref.length;
  for (const id of ['cine_orchard', 'cine_friend', 'cine_lagarta', 'cine_lake', 'cine_captain', 'cine_night', 'cine_aranha', 'cine_snow', 'cine_barao', 'cine_volcano', 'cine_escorpiao', 'cine_village', 'cine_centopeia', 'cine_anthill', 'cine_rainha', 'cine_wedding', 'cine_factory', 'cine_gafanhoto', 'cine_cave', 'cine_toupeira', 'cine_feast', 'cine_escaravelho'] as TrackId[]) {
    const r = measure(id, 0.55);
    ok(id, 0.55, r);
    log(row(id, 0.55, r) + `  (World-1 cutscenes ${refLu.toFixed(1)} dB, phone ${refPh.toFixed(1)})`);
    assert.ok(Math.abs(r.lu - refLu) < 2.5, `${id} is ${(r.lu - refLu).toFixed(1)} dB off the other cutscenes`);
    assert.ok(Math.abs(r.ph - refPh) < 2.5, `${id} is ${(r.ph - refPh).toFixed(1)} dB off the other cutscenes on a phone`);
  }
  // memory: what World 2's music adds on top of World 1's instrument zones
  const w1 = new Set<string>();
  const extra = new Map<string, number>();
  const W2 = [...WORLD2_TRACKS];
  for (const id of Object.keys(TRACKS) as TrackId[]) {
    const s = getSong(id);
    for (const e of [...s.intro, ...s.loop]) {
      const inst = s.channels[e.ch].inst;
      const k = inst + ':' + zoneOf(inst, e.m);
      if (!WORLD2_TRACKS.has(id)) w1.add(k);
    }
  }
  for (const id of W2) {
    const s = getSong(id);
    for (const e of [...s.intro, ...s.loop]) {
      const inst = s.channels[e.ch].inst;
      const z = zoneOf(inst, e.m);
      const k = inst + ':' + z;
      if (w1.has(k) || extra.has(k)) continue;
      const r = renderZone(inst, z);
      extra.set(k, (r.data.length + (r.right?.length ?? 0)) * 4);
    }
  }
  const extraB = [...extra.values()].reduce((a, b) => a + b, 0);
  log(`World-2 music: ${W2.map((id) => `${id} ${MB(songBytes(getSong(id)))}`).join(', ')}; new zones ${MB(extraB)} (battle1 ${MB(songBytes(getSong('battle1')))})`);
  assert.ok(extraB < 14 * 1048576, 'World-2/3 zones ' + MB(extraB));
}

const isMain = typeof process !== 'undefined' && Array.isArray(process.argv) && /selftest\.ts$/.test(process.argv[1] ?? '');
if (isMain) {
  selftest(console.log, { quick: process.argv.includes('--quick') });
  console.log('audio selftest passed');
}
