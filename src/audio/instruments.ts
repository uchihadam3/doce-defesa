/**
 * Instrument definitions for Doce Defesa. Each instrument is rendered (pure JS) once per pitch
 * zone into a sample and replayed with a small playback-rate transposition — a whole orchestra
 * for the cost of a few buffer sources.
 */
import {
  additive, addPartials, Bq, filterBuf, finish, ks, makeLoop, membrane, mixInto, noiseInto, normalize,
  harmTable, pingsInto, Pulse, type Rendered, Saw, sn, tl, white,
} from './dsp';
import { clamp, mtof } from './util';

export type InstId =
  // tonal
  | 'mbox' | 'celesta' | 'glock' | 'vibes' | 'marimba' | 'harp' | 'guitar' | 'cav' | 'bass' | 'pizz'
  | 'flute' | 'clar' | 'strings' | 'violin' | 'brass' | 'tuba' | 'piano' | 'bell' | 'timp' | 'agogo' | 'cuica'
  // World 2 tonal: sanfona (accordion), viola caipira, bass clarinet, airy "ooh" choir
  | 'sanfona' | 'viola' | 'bclar' | 'choir'
  // one-shot percussion (single zone at MIDI 60)
  | 'kick' | 'bdrum' | 'snare' | 'brush' | 'swish' | 'shaker' | 'pjingle' | 'ptum' | 'pslap' | 'rim'
  | 'tri' | 'trim' | 'surdo' | 'cym' | 'swell' | 'wblock' | 'roll' | 'chimes'
  // World 2 percussion (warm: nothing harsh above ~5 kHz): zabumba + bacalhau, triangle, ganzá, palmas, crunch
  | 'zab' | 'zabtak' | 'triw' | 'triwm' | 'ganza' | 'clap' | 'crunch';

export interface InstSpec {
  lo: number;
  hi: number;
  step: number;
  /** 'ring' plays the sample out (optionally damped at note end); 'sustain' loops until note end */
  mode: 'ring' | 'sustain';
  /** note-off damping time (s) for ring instruments; undefined = ring freely */
  damp?: number;
  /** release time (s) for sustain instruments */
  rel?: number;
  /** output gain relative to a 0.9-peak sample */
  gain: number;
  /** cap on ring time (s) to save voices */
  maxRing?: number;
  /** unpitched: the zone is 60, transposition only for variation */
  perc?: boolean;
  render: (m: number) => Rendered;
}

// ───────────────────────────── tonal renderers ─────────────────────────────

function musicBox(m: number): Rendered {
  const f = mtof(m) * Math.pow(2, (Math.random() * 6 - 3) / 1200);
  const sr = 36000;
  const tau = clamp(1.45 - (m - 72) * 0.032, 0.45, 1.45);
  const dur = Math.min(2.3, tau * 2.4 + 0.15);
  const out = additive(sr, dur, f, [
    [1, 1, tau],
    [1, 0.32, tau * 0.8, 5.5],
    [2, 0.07, tau * 0.3],
    [3, 0.025, tau * 0.18],
    [6.27, 0.17, 0.09],
    [17.55, 0.05, 0.022],
  ], { noise: 0.05, noiseTau: 0.0012, noiseLp: 7500, attack: 0.0006, finish: false });
  // the comb's tiny mechanical tick
  pingsInto(out, sr, [[2300, 0.035, 0.003], [3900, 0.02, 0.002]]);
  finish(out, sr, 0.0006);
  return { data: out, sr };
}

function celesta(m: number): Rendered {
  const f = mtof(m);
  const sr = 36000;
  const tau = clamp(1.7 - (m - 72) * 0.017, 0.5, 1.9);
  return {
    data: additive(sr, Math.min(2.6, tau * 2.2), f, [[1, 1, tau], [2.0, 0.2, tau * 0.33], [3.0, 0.06, tau * 0.17], [4.16, 0.05, 0.07], [1, 0.12, tau * 1.2, 3]], {
      noise: 0.035, noiseTau: 0.0015, noiseLp: 5000,
    }),
    sr,
  };
}

function glock(m: number): Rendered {
  const f = mtof(m);
  const sr = 40000;
  const tau = clamp(2.4 - (m - 72) * 0.03, 0.8, 2.6);
  return {
    data: additive(sr, Math.min(2.1, tau * 1.5), f, [[1, 1, tau], [2.756, 0.38, tau * 0.45], [5.404, 0.17, tau * 0.2], [8.933, 0.07, tau * 0.1]], {
      noise: 0.025, noiseTau: 0.0009, noiseLp: 8000, attack: 0.0015,
    }),
    sr,
  };
}

function vibes(m: number): Rendered {
  const f = mtof(m);
  const sr = 32000;
  const tau = clamp(3.0 - (m - 53) * 0.045, 1.1, 3.0);
  const dur = Math.min(2.7, tau * 1.2);
  const out = additive(sr, dur, f, [[1, 1, tau], [4.0, 0.28, tau * 0.12], [10.0, 0.06, 0.04], [1, 0.1, tau, 2]], {
    noise: 0.07, noiseTau: 0.003, noiseLp: 2200, finish: false,
  });
  // the motor's tremolo (gentle, slow) — what makes a vibraphone sound like a vibraphone
  const rate = 5.2;
  const ph = Math.random();
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const depth = 0.28 * Math.min(1, t / 0.15);
    out[i] *= 1 - depth * (0.5 + 0.5 * sn(rate * t + ph));
  }
  finish(out, sr, 0.0015);
  return { data: out, sr };
}

function marimba(m: number): Rendered {
  const f = mtof(m);
  const sr = 32000;
  const tau = clamp(0.95 - (m - 55) * 0.012, 0.2, 1.05);
  return {
    data: additive(sr, tau * 2.4 + 0.1, f, [[1, 1, tau], [3.93, 0.3, tau * 0.13], [9.2, 0.08, 0.03]], { noise: 0.07, noiseTau: 0.003, noiseLp: 1800 }),
    sr,
  };
}

function bassPluck(m: number): Rendered {
  const f0 = mtof(m);
  const r = ks(f0, { dur: 1.7, t60: clamp(1.9 - (m - 28) * 0.025, 0.9, 1.9), bright: 0.27, pick: 0.27, soft: 1300, srTarget: 24000 });
  const y = r.data;
  const sr = r.sr;
  // the woody body thump of an upright bass: a fundamental that blooms and decays
  let ph = 0;
  for (let i = 0; i < y.length; i++) {
    const t = i / sr;
    ph += f0 / sr;
    y[i] += 0.55 * Math.sin(2 * Math.PI * ph) * (1 - Math.exp(-t / 0.006)) * Math.exp(-t / 0.42);
  }
  // finger noise
  noiseInto(y, sr, [new Bq('lp', 700, 0.7, sr)], 0.12, 0.012);
  finish(y, sr, 0.002);
  return { data: y, sr };
}

/** Flute: harmonic voice with breath, chiff and delayed vibrato; seamless sustain loop. */
function flute(m: number): Rendered {
  const f0 = mtof(m);
  const sr = 32000;
  const vibBase = 5.1;
  const cycles = 6;
  const P = Math.max(1, Math.round((f0 * cycles) / vibBase));
  const L = P / f0;
  const vr = cycles / L;
  const ls = 1.0;
  const le = ls + L;
  const n = Math.floor(sr * (le + 0.06));
  const out = new Float32Array(n);
  const reg = clamp((m - 60) / 36, 0, 1);
  const H = [1, 0.5 - reg * 0.2, 0.22 - reg * 0.1, 0.1 - reg * 0.05, 0.05 - reg * 0.03, 0.025];
  const vph = 0.75; // vibrato starts at its zero crossing going down (phase in cycles)
  let ph = Math.random();
  const nb = new Bq('bp', Math.min(f0 * 2, 9000), 2.2, sr);
  const nh = new Bq('hp', 2500, 0.7, sr);
  let dph = f0 / sr;
  const K = H.filter((_, k) => (k + 1) * f0 < sr * 0.45).length;
  const T0 = harmTable([H[0]]);
  const T1 = harmTable(H.slice(0, K).map((h, k) => (k === 0 ? 0 : h)));
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const ve = clamp((t - 0.22) / 0.55, 0, 1);
    const vib = sn(vr * t + vph);
    if ((i & 15) === 0) dph = (f0 * Math.pow(2, (13 * ve * vib + 8 * Math.exp(-t / 0.03)) / 1200)) / sr;
    ph += dph;
    const A = (1 - Math.exp(-t / 0.04)) * (1 + 0.18 * Math.exp(-t / 0.06)) * (1 + 0.05 * ve * vib);
    const bright = 1 + 0.6 * Math.exp(-t / 0.05);
    const s = tl(T0, ph) + bright * tl(T1, ph);
    const breath = nb.run(white()) * (0.05 + 0.3 * Math.exp(-t / 0.035)) + nh.run(white()) * (0.012 + 0.05 * Math.exp(-t / 0.03));
    out[i] = s * A + breath * Math.min(1, t / 0.01);
  }
  makeLoop(out, sr, ls, le, 0.12);
  normalize(out, 0.9);
  return { data: out, sr, loop: [ls, le] };
}

/** Clarinet: odd-harmonic reed voice, warm and woody; seamless loop. */
function clarinet(m: number): Rendered {
  return clarinetVoice(m, { sr: 32000, reg0: 50, roll: 1800, breath: 1 });
}

/** Bass clarinet: the same reed, an octave down, darker and breathier (Dona Lagarta's voice). */
function bassClarinet(m: number): Rendered {
  return clarinetVoice(m, { sr: 16000, reg0: 34, roll: 1250, breath: 1.6 });
}

function clarinetVoice(m: number, o: { sr: number; reg0: number; roll: number; breath: number }): Rendered {
  const f0 = mtof(m);
  const sr = o.sr;
  const cycles = 5;
  const P = Math.max(1, Math.round((f0 * cycles) / 4.6));
  const L = P / f0;
  const vr = cycles / L;
  const ls = 0.9;
  const le = ls + L;
  const n = Math.floor(sr * (le + 0.06));
  const out = new Float32Array(n);
  const reg = clamp((m - o.reg0) / 36, 0, 1);
  const H: number[] = [];
  for (let k = 1; k <= 12 && k * f0 < Math.min(7000, sr * 0.45); k++) {
    const odd = k % 2 === 1;
    const roll = 1 / (1 + Math.pow((k * f0) / (o.roll + reg * 1200), 2));
    H.push((odd ? 1 / Math.pow(k, 0.9) : 0.12 / k) * roll);
  }
  let ph = Math.random();
  const TB = harmTable(H);
  const nb = new Bq('bp', Math.min(f0 * 3, 9000), 1.5, sr);
  let dph = f0 / sr;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const ve = clamp((t - 0.35) / 0.5, 0, 1);
    const vib = sn(vr * t + 0.75);
    if ((i & 15) === 0) dph = (f0 * Math.pow(2, (5 * ve * vib - 6 * Math.exp(-t / 0.025)) / 1200)) / sr;
    ph += dph;
    const A = (1 - Math.exp(-t / 0.035)) * (1 + 0.1 * Math.exp(-t / 0.08)) * (1 + 0.03 * ve * vib);
    out[i] = tl(TB, ph) * A + nb.run(white()) * (0.015 + 0.08 * Math.exp(-t / 0.03)) * o.breath;
  }
  makeLoop(out, sr, ls, le, 0.1);
  normalize(out, 0.9);
  return { data: out, sr, loop: [ls, le] };
}

/** String ensemble pad (stereo): detuned saws with drifting vibrato, warm lowpass, slow bow. */
function stringsPad(m: number): Rendered {
  const f0 = mtof(m);
  const sr = 22050;
  const ls = 1.3;
  const le = 3.3;
  const n = Math.floor(sr * (le + 0.05));
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const voices: [number, number, number][] = [[-13, 4.6, -1], [-4, 5.3, 1], [6, 5.0, -1], [12, 5.7, 1], [-8, 4.9, 0.3], [2, 5.5, -0.3]];
  const fc = Math.min(4200, f0 * 5 + 700);
  for (const [det, rate, side] of voices) {
    const s = new Saw();
    const vph = Math.random();
    const depth = 7 + Math.random() * 6;
    const gL = side < 0 ? 1 : 1 - side * 0.7;
    const gR = side > 0 ? 1 : 1 + side * 0.7;
    for (let i0 = 0; i0 < n; i0 += 32) {
      const t = i0 / sr;
      const cents = det + depth * Math.min(1, t / 0.8) * sn(rate * t + vph);
      const dt = (f0 * Math.pow(2, cents / 1200)) / sr;
      const iEnd = Math.min(n, i0 + 32);
      for (let i = i0; i < iEnd; i++) {
        const x = s.next(dt);
        L[i] += x * gL;
        R[i] += x * gR;
      }
    }
  }
  for (const d of [L, R]) {
    const fs = [new Bq('lp', fc, 0.6, sr), new Bq('lp', fc * 1.3, 0.5, sr), new Bq('peak', 480, 1.0, sr, 3), new Bq('peak', 2600, 1.2, sr, 2)];
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const e = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, t / 0.42));
      d[i] = fs[3].run(fs[2].run(fs[1].run(fs[0].run(d[i])))) * e;
    }
  }
  makeLoop(L, sr, ls, le, 0.45);
  makeLoop(R, sr, ls, le, 0.45);
  normalize(L, 0.9, R);
  return { data: L, right: R, sr, loop: [ls, le] };
}

/** Expressive violin section for melodies: faster bow, stronger vibrato, brighter body. */
function violin(m: number): Rendered {
  const f0 = mtof(m);
  const sr = 32000;
  const ls = 1.0;
  const le = 2.4;
  const n = Math.floor(sr * (le + 0.05));
  const out = new Float32Array(n);
  const fc = Math.min(6500, f0 * 6 + 1200);
  for (const [det, rate] of [[-6, 5.4], [0, 5.9], [7, 5.6]] as [number, number][]) {
    const s = new Saw();
    const vph = Math.random();
    for (let i0 = 0; i0 < n; i0 += 32) {
      const t = i0 / sr;
      const ve = clamp((t - 0.12) / 0.35, 0, 1);
      const cents = det + 16 * ve * sn(rate * t + vph) - 10 * Math.exp(-t / 0.04);
      const dt = (f0 * Math.pow(2, cents / 1200)) / sr;
      const iEnd = Math.min(n, i0 + 32);
      for (let i = i0; i < iEnd; i++) out[i] += s.next(dt);
    }
  }
  const eq = [new Bq('lp', fc, 0.7, sr), new Bq('peak', 450, 1.2, sr, 4), new Bq('peak', 2900, 1.4, sr, 4), new Bq('hshelf', 6000, 0.7, sr, -6)];
  const bow = new Bq('bp', 3500, 1, sr);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const e = (1 - Math.exp(-t / 0.06)) * (1 + 0.12 * Math.exp(-t / 0.1));
    const x = eq[3].run(eq[2].run(eq[1].run(eq[0].run(out[i]))));
    out[i] = x * e + (t < 0.3 ? bow.run(white()) * 0.04 * Math.exp(-t / 0.05) : 0);
  }
  makeLoop(out, sr, ls, le, 0.3);
  normalize(out, 0.9);
  return { data: out, sr, loop: [ls, le] };
}

/** Brass section: two saws through a brightness envelope (the "blat"), lip scoop, vibrato. */
function brassVoice(m: number, o: { sr: number; formant: number; brightMul: number; pulse?: boolean; vib: number }): Rendered {
  const f0 = mtof(m);
  const sr = o.sr;
  const cycles = 4;
  const P = Math.max(1, Math.round((f0 * cycles) / 5.0));
  const L = P / f0;
  const vr = cycles / L;
  const ls = 0.8;
  const le = ls + L;
  const n = Math.floor(sr * (le + 0.05));
  const out = new Float32Array(n);
  const s1 = new Saw();
  const s2 = new Saw();
  const pu = new Pulse();
  const f1 = new Bq('lp', 1000, 0.9, sr);
  const f2 = new Bq('lp', 1000, 0.7, sr);
  const form = new Bq('peak', o.formant, 1.1, sr, 5);
  let fcS = 0;
  let dt = f0 / sr;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const A = (1 - Math.exp(-t / 0.022)) * (0.78 + 0.32 * Math.exp(-t / 0.11));
    if ((i & 15) === 0) {
      fcS = clamp(f0 * (1.4 + o.brightMul * A * A), 120, sr * 0.42);
      f1.set(fcS, 0.9);
      f2.set(fcS * 1.4, 0.7);
    }
    if ((i & 7) === 0) {
      const ve = clamp((t - 0.35) / 0.4, 0, 1);
      dt = (f0 * Math.pow(2, (o.vib * ve * sn(vr * t + 0.75) - 45 * Math.exp(-t / 0.028)) / 1200)) / sr;
    }
    let x = s1.next(dt) * 0.6 + s2.next(dt * 1.0035) * 0.4;
    if (o.pulse) x = x * 0.5 + pu.next(dt, 0.38) * 0.5;
    out[i] = form.run(f2.run(f1.run(x))) * A;
  }
  // a breathy buzz at the start
  noiseInto(out, sr, [new Bq('bp', o.formant * 1.5, 1, sr)], 0.06, 0.03);
  makeLoop(out, sr, ls, le, 0.08);
  normalize(out, 0.9);
  return { data: out, sr, loop: [ls, le] };
}

function piano(m: number): Rendered {
  const f0 = mtof(m);
  const sr = m < 80 ? 26000 : 32000;
  const tau1 = clamp(3.0 * Math.pow(2, -(m - 48) / 22), 0.7, 4.2);
  const B = 0.00018 + 0.0007 * Math.max(0, (m - 72) / 24);
  const np = Math.max(3, Math.min(12, Math.floor(4800 / f0)));
  const partials: [number, number, number, number][] = [];
  for (let k = 1; k <= np; k++) {
    const ratio = k * Math.sqrt(1 + B * k * k);
    const felt = 1 / (1 + Math.pow((k * f0) / 1300, 2));
    const amp = (1 / Math.pow(k, 1.2)) * felt * (k === 1 ? 1.15 : 1);
    const tau = tau1 / (1 + 0.25 * (k - 1) + (k * f0) / 3000);
    partials.push([ratio, amp * 0.6, tau * 0.4, 0.5]);
    partials.push([ratio, amp * 0.42, tau * 1.15, -0.5]);
  }
  const dur = Math.min(3.6, tau1 * 1.3 + 0.4);
  return { data: additive(sr, dur, f0, partials, { attack: 0.003, noise: 0.06, noiseTau: 0.006, noiseLp: 900 }), sr };
}

function churchBell(m: number): Rendered {
  const f = mtof(m);
  const T = clamp(4.5 - (m - 55) * 0.05, 2.2, 4.8);
  const P: [number, number, number][] = [
    [0.5, 0.3, T], [1.0, 0.6, T * 0.7], [1.183, 0.42, T * 0.5], [1.506, 0.28, T * 0.42], [2.0, 0.5, T * 0.34],
    [2.514, 0.2, T * 0.22], [2.662, 0.16, T * 0.18], [3.011, 0.13, T * 0.14], [4.166, 0.1, T * 0.09], [5.433, 0.05, T * 0.05],
  ];
  return { data: additive(24000, Math.min(4.2, T * 0.95), f, P, { noise: 0.05, noiseTau: 0.004, noiseLp: 2500, attack: 0.002 }), sr: 24000 };
}

function timpani(m: number): Rendered {
  return {
    data: additive(24000, 2.6, mtof(m), [[1, 1, 1.9], [1.504, 0.7, 1.3], [1.742, 0.45, 0.9], [2.0, 0.4, 0.8], [2.245, 0.28, 0.6], [2.494, 0.2, 0.45], [2.8, 0.1, 0.35]], {
      noise: 0.3, noiseTau: 0.012, noiseLp: 800, attack: 0.002,
    }),
    sr: 24000,
  };
}

function agogo(m: number): Rendered {
  const f = mtof(m);
  return { data: additive(36000, 0.7, f, [[1, 1, 0.3], [2.2, 0.35, 0.12], [3.45, 0.2, 0.06], [5.1, 0.08, 0.03]], { noise: 0.2, noiseTau: 0.0015, noiseLp: 6000 }), sr: 36000 };
}

/** Cuíca: the samba friction drum's cartoon "hoo-hoo" (pitch swoop). */
function cuica(m: number): Rendered {
  const f0 = mtof(m);
  const sr = 32000;
  const dur = 0.34;
  const n = Math.floor(sr * dur);
  const out = new Float32Array(n);
  let ph = 0;
  const bp = new Bq('bp', f0 * 2, 3, sr);
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const bend = t < 0.09 ? -7 + 9 * (t / 0.09) : 2 - 6 * ((t - 0.09) / (dur - 0.09));
    ph += (f0 * Math.pow(2, bend / 12)) / sr;
    const A = Math.sin(Math.PI * Math.min(1, t / dur)) ** 0.7;
    out[i] = A * (sn(ph) + 0.35 * sn(2 * ph) + 0.1 * sn(3 * ph)) + bp.run(white()) * 0.15 * A;
  }
  finish(out, sr, 0.004);
  return { data: out, sr };
}

// ───────────────────────────── percussion ─────────────────────────────

function perc(dur: number, sr: number, build: (out: Float32Array, sr: number) => void, attack = 0.0005): Rendered {
  const out = new Float32Array(Math.floor(sr * dur));
  build(out, sr);
  finish(out, sr, attack);
  return { data: out, sr };
}

function kick(): Rendered {
  return perc(0.5, 24000, (out, sr) => {
    let ph = 0;
    const lp = new Bq('lp', 3000, 0.7, sr);
    for (let i = 0; i < out.length; i++) {
      const t = i / sr;
      ph += (50 + 95 * Math.exp(-t / 0.028)) / sr;
      let y = sn(ph) * (1 - Math.exp(-t / 0.001)) * Math.exp(-t / 0.24);
      if (t < 0.02) y += lp.run(white()) * 0.25 * Math.exp(-t / 0.003);
      out[i] = Math.tanh(1.3 * y);
    }
  });
}

function bdrum(): Rendered {
  return membrane(46, {
    dur: 1.4, modes: [[1, 1, 0.55], [1.59, 0.35, 0.25], [2.14, 0.2, 0.16], [2.65, 0.12, 0.1]],
    glide: 0.1, glideTau: 0.05, thump: 0.8, thumpTau: 0.3, stick: 0.35, stickLp: 900, drive: 1.2,
  });
}

function snare(): Rendered {
  return perc(0.45, 32000, (out, sr) => {
    for (const [f, a, tau] of [[195, 0.75, 0.08], [340, 0.35, 0.05]] as [number, number, number][]) {
      let ph = 0;
      for (let i = 0; i < out.length; i++) {
        const t = i / sr;
        ph += (f * (1 + 0.07 * Math.exp(-t / 0.012))) / sr;
        out[i] += a * Math.exp(-t / tau) * sn(ph);
      }
    }
    noiseInto(out, sr, [new Bq('hp', 1500, 0.7, sr), new Bq('lp', 9500, 0.7, sr)], 0.95, 0.12, 0.0008);
    noiseInto(out, sr, [new Bq('bp', 4500, 0.9, sr)], 0.2, 0.17);
  });
}

function brushTap(): Rendered {
  return perc(0.35, 32000, (out, sr) => {
    const bp = new Bq('bp', 3800, 0.55, sr);
    let grain = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / sr;
      grain += (Math.random() - grain) * 0.03;
      const env = Math.min(1, t / 0.004) * Math.exp(-t / 0.075);
      out[i] = bp.run(white()) * env * (0.5 + grain);
    }
    pingsInto(out, sr, [[220, 0.09, 0.05]]);
  }, 0.002);
}

function swish(): Rendered {
  return perc(0.5, 32000, (out, sr) => {
    const bp = new Bq('bp', 2600, 0.5, sr);
    const hp = new Bq('hp', 1200, 0.7, sr);
    let grain = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / sr;
      grain += (Math.random() - grain) * 0.01;
      bp.set(2600 + 2400 * Math.min(1, t / 0.3), 0.5);
      const env = Math.sin(Math.PI * Math.min(1, t / 0.42)) ** 1.5;
      out[i] = hp.run(bp.run(white())) * env * (0.6 + grain);
    }
  }, 0.02);
}

function shaker(): Rendered {
  return perc(0.16, 40000, (out, sr) => {
    const f = () => [new Bq('bp', 6800, 0.9, sr), new Bq('hp', 3800, 0.7, sr)];
    noiseInto(out, sr, f(), 0.9, 0.03, 0.01);
    noiseInto(out, sr, f(), 0.3, 0.022, 0.005, 0.036);
  }, 0.006);
}

function jingles(out: Float32Array, sr: number, amp: number, from = 0): void {
  for (const at of [0, 0.006 + Math.random() * 0.004, 0.015 + Math.random() * 0.006]) {
    const parts: [number, number, number][] = [];
    for (let k = 0; k < 9; k++) parts.push([4800 + Math.random() * 7000, amp * (0.05 + Math.random() * 0.04), 0.05 + Math.random() * 0.12]);
    pingsInto(out, sr, parts, from + at);
  }
  noiseInto(out, sr, [new Bq('hp', 6000, 0.7, sr)], amp * 0.5, 0.035, 0.0005, from);
}

function pjingle(): Rendered {
  return perc(0.3, 44100, (out, sr) => jingles(out, sr, 1));
}

function ptum(): Rendered {
  return perc(0.55, 32000, (out, sr) => {
    const m = membrane(118, { sr, dur: 0.55, modes: [[1, 1, 0.22], [1.59, 0.3, 0.1], [2.14, 0.16, 0.07]], glide: 0.07, glideTau: 0.03, thump: 0.4, thumpTau: 0.1, stick: 0.15, stickLp: 1200 });
    for (let i = 0; i < out.length && i < m.data.length; i++) out[i] += m.data[i];
    jingles(out, sr, 0.5);
  });
}

function pslap(): Rendered {
  return perc(0.3, 40000, (out, sr) => {
    noiseInto(out, sr, [new Bq('bp', 1500, 1.1, sr)], 0.8, 0.018);
    pingsInto(out, sr, [[340, 0.4, 0.04], [610, 0.2, 0.025]]);
    jingles(out, sr, 0.7);
  });
}

function rim(): Rendered {
  return perc(0.12, 32000, (out, sr) => {
    noiseInto(out, sr, [new Bq('bp', 2000, 2, sr)], 0.5, 0.006);
    pingsInto(out, sr, [[1750, 0.5, 0.022], [820, 0.25, 0.03]]);
  });
}

function triangle(open: boolean): Rendered {
  return perc(open ? 1.6 : 0.16, 44100, (out, sr) => {
    const parts: [number, number, number][] = [];
    const base = 1180;
    for (let k = 1; k <= 11; k++) {
      const f = base * k * (1 + 0.004 * k * k) * (0.997 + Math.random() * 0.006);
      parts.push([f, 0.6 / Math.pow(k, 0.55), (open ? 1.4 : 0.07) / (1 + 0.12 * k)]);
    }
    pingsInto(out, sr, parts);
    noiseInto(out, sr, [new Bq('hp', 7000, 0.7, sr)], 0.25, 0.004);
    const hp = new Bq('hp', 2000, 0.7, sr);
    filterBuf(out, hp);
  });
}

function surdo(): Rendered {
  return membrane(58, {
    sr: 24000, dur: 1.0, modes: [[1, 1, 0.45], [1.59, 0.28, 0.2], [2.14, 0.15, 0.12]],
    glide: 0.12, glideTau: 0.04, thump: 0.6, thumpTau: 0.2, stick: 0.3, stickLp: 1100, drive: 1.1,
  });
}

function cymbal(): Rendered {
  return perc(2.6, 32000, (out, sr) => {
    noiseInto(out, sr, [new Bq('hp', 2800, 0.7, sr), new Bq('lp', 11000, 0.7, sr)], 0.45, 0.9, 0.002);
    noiseInto(out, sr, [new Bq('hp', 4500, 0.7, sr)], 0.5, 0.05, 0.0008);
    const parts: [number, number, number][] = [];
    for (let k = 0; k < 26; k++) parts.push([2400 + Math.random() * 7500, 0.02 + Math.random() * 0.025, 0.4 + Math.random() * 1.2]);
    pingsInto(out, sr, parts);
  }, 0.001);
}

function swell(): Rendered {
  return perc(3.2, 32000, (out, sr) => {
    const hp = new Bq('hp', 3000, 0.7, sr);
    const lp = new Bq('lp', 9000, 0.7, sr);
    for (let i = 0; i < out.length; i++) {
      const t = i / sr;
      const env = t < 2.6 ? Math.pow(t / 2.6, 2.4) : Math.exp(-(t - 2.6) / 0.12);
      out[i] = lp.run(hp.run(white())) * env;
    }
    const parts: [number, number, number][] = [];
    for (let k = 0; k < 14; k++) parts.push([3000 + Math.random() * 5000, 0.015, 0.8]);
    const tmp = new Float32Array(out.length);
    pingsInto(tmp, sr, parts);
    for (let i = 0; i < out.length; i++) {
      const t = i / sr;
      const env = t < 2.6 ? Math.pow(t / 2.6, 2) : Math.exp(-(t - 2.6) / 0.12);
      out[i] += tmp[i] * env * 8;
    }
  }, 0.05);
}

function wblock(): Rendered {
  return { data: additive(36000, 0.25, 1050, [[1, 1, 0.05], [2.58, 0.35, 0.025], [4.3, 0.12, 0.012]], { noise: 0.25, noiseTau: 0.0012, noiseLp: 5000 }), sr: 36000 };
}

/** Buzz roll (sustain loop) for marches and swells. */
function roll(): Rendered {
  const sr = 32000;
  const ls = 0.3;
  const le = 1.5;
  const n = Math.floor(sr * (le + 0.05));
  const out = new Float32Array(n);
  const hp = new Bq('hp', 1700, 0.7, sr);
  const lp = new Bq('lp', 9000, 0.7, sr);
  let next = 0;
  let env = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    if (t >= next) {
      env = 0.6 + Math.random() * 0.4;
      next = t + 1 / (26 + Math.random() * 6);
    }
    env *= Math.exp(-1 / (0.03 * sr));
    out[i] = lp.run(hp.run(white())) * env * Math.min(1, t / 0.05) + 0.15 * env * Math.sin(2 * Math.PI * 200 * t);
  }
  makeLoop(out, sr, ls, le, 0.12);
  normalize(out, 0.9);
  return { data: out, sr, loop: [ls, le] };
}

/** Mark tree / bell-tree glissando: a cascade of tiny bells (magic!). */
function chimes(): Rendered {
  const sr = 44100;
  const out = new Float32Array(Math.floor(sr * 2.4));
  const N = 16;
  for (let k = 0; k < N; k++) {
    const at = k * 0.045 + Math.random() * 0.008;
    const f = 2400 * Math.pow(2, (k * 1.6) / 12) * (0.99 + Math.random() * 0.02);
    addPartials(out, sr, f, [[1, 0.5, 0.9], [2.76, 0.15, 0.3], [5.4, 0.06, 0.1]], at, 0.7 + Math.random() * 0.3);
  }
  finish(out, sr, 0.001);
  return { data: out, sr };
}

// ───────────────────────────── World 2 instruments ─────────────────────────────

/**
 * Sanfona (forró accordion): three free reeds — 8', 8' a few cents sharp (the gentle "tremolo"
 * of a pé-de-serra box) and the 16' bassoon reed — as band-limited pulses, a bellows swell at the
 * attack and a warm reed-box filter (rolled off above ~4 kHz). Every oscillator completes whole
 * cycles over the sustain loop, so the loop is exactly periodic.
 */
function sanfona(m: number): Rendered {
  const f0 = mtof(m);
  const sr = 24000;
  const P = 2 * Math.max(1, Math.round((f0 * 1.0) / 2));
  const L = P / f0;
  const q = (f: number): number => Math.max(1, Math.round(f * L)) / L;
  const reeds: [number, number, number][] = [
    [f0, 1, 0.34],
    [q(f0 * Math.pow(2, 8 / 1200)), 0.7, 0.3],
    [f0 / 2, m < 60 ? 0.22 : 0.4, 0.4],
  ];
  const ls = 0.7;
  const le = ls + L;
  const n = Math.floor(sr * (le + 0.06));
  const out = new Float32Array(n);
  const osc = reeds.map(() => new Pulse());
  const fc = Math.min(3400, f0 * 5.5 + 900);
  const f1 = new Bq('lp', fc, 0.7, sr);
  const f2 = new Bq('lp', fc * 1.3, 0.6, sr);
  const form = new Bq('peak', 1200, 1.1, sr, 4);
  const pres = new Bq('peak', 2300, 1.4, sr, 1.5);
  const shelf = new Bq('hshelf', 3800, 0.7, sr, -10);
  const hp = new Bq('hp', 80, 0.7, sr);
  const air = new Bq('bp', 1500, 0.8, sr);
  const drift = Math.max(1, Math.round(0.9 * L)) / L;
  const dph = Math.random();
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const A = (1 - Math.exp(-t / 0.026)) * (1 + 0.16 * Math.exp(-t / 0.09)) * (1 + 0.025 * sn(drift * t + dph));
    let x = 0;
    for (let k = 0; k < 3; k++) x += osc[k].next(reeds[k][0] / sr, reeds[k][2]) * reeds[k][1];
    const y = hp.run(shelf.run(pres.run(form.run(f2.run(f1.run(x))))));
    out[i] = y * A + air.run(white()) * (0.006 + 0.06 * Math.exp(-t / 0.03));
  }
  makeLoop(out, sr, ls, le, 0.05);
  normalize(out, 0.9);
  return { data: out, sr, loop: [ls, le] };
}

/** Viola caipira: paired steel courses (a unison pair, plus the octave string on the low courses). */
function viola(m: number): Rendered {
  const f0 = mtof(m);
  const sr = 32000;
  const dur = clamp(2.0 - (m - 50) * 0.025, 0.9, 2.0);
  const t60 = clamp(2.2 - (m - 50) * 0.035, 0.8, 2.2);
  const out = new Float32Array(Math.floor(sr * dur));
  const a = ks(f0, { dur, t60, bright: 0.6, pick: 0.14, soft: 4600, nasal: 1500, nasalDb: 4, body: [[190, 1.4, 3], [520, 1.5, 2]] });
  const b = ks(f0 * Math.pow(2, 5 / 1200), { dur, t60: t60 * 0.9, bright: 0.56, pick: 0.2, soft: 4300 });
  mixInto(out, sr, a.data, a.sr, 0, 0.62);
  mixInto(out, sr, b.data, b.sr, 0.0035, 0.5);
  if (m < 66) {
    const c = ks(f0 * 2, { dur: dur * 0.8, t60: t60 * 0.6, bright: 0.48, pick: 0.17, soft: 4800 });
    mixInto(out, sr, c.data, c.sr, 0.0018, 0.3);
  }
  filterBuf(out, new Bq('hshelf', 4200, 0.7, sr, -6));
  finish(out, sr, 0.0008);
  return { data: out, sr };
}

/** Airy "ooh" choir pad (stereo): detuned saws through a soft vowel, a breath of air, slow swell. */
function choir(m: number): Rendered {
  const f0 = mtof(m);
  const sr = 22050;
  const ls = 1.3;
  const le = 3.1;
  const n = Math.floor(sr * (le + 0.05));
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const voices: [number, number, number][] = [[-9, 4.8, -1], [-3, 5.4, 1], [4, 5.1, -0.6], [10, 5.7, 0.6], [0, 5.0, 0]];
  for (const [det, rate, side] of voices) {
    const s = new Saw();
    const vph = Math.random();
    const gL = side < 0 ? 1 : 1 - side * 0.7;
    const gR = side > 0 ? 1 : 1 + side * 0.7;
    for (let i0 = 0; i0 < n; i0 += 32) {
      const t = i0 / sr;
      const cents = det + 9 * Math.min(1, t / 0.7) * sn(rate * t + vph);
      const dt = (f0 * Math.pow(2, cents / 1200)) / sr;
      const iEnd = Math.min(n, i0 + 32);
      for (let i = i0; i < iEnd; i++) {
        const x = s.next(dt);
        L[i] += x * gL;
        R[i] += x * gR;
      }
    }
  }
  const F1 = Math.max(400, f0 * 1.15);
  for (const d of [L, R]) {
    const b1 = new Bq('bp', F1, 2.2, sr);
    const b2 = new Bq('bp', Math.max(820, f0 * 2.1), 3, sr);
    const b3 = new Bq('bp', 2500, 4, sr);
    const lp = new Bq('lp', 3000, 0.6, sr);
    const lp2 = new Bq('lp', 3600, 0.6, sr);
    const air = new Bq('bp', 1400, 0.7, sr);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const e = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, t / 0.5));
      const x = d[i];
      const y = b1.run(x) + b2.run(x) * 0.45 + b3.run(x) * 0.08 + x * 0.04;
      d[i] = (lp2.run(lp.run(y)) + air.run(white()) * 0.05) * e;
    }
  }
  makeLoop(L, sr, ls, le, 0.45);
  makeLoop(R, sr, ls, le, 0.45);
  normalize(L, 0.9, R);
  return { data: L, right: R, sr, loop: [ls, le] };
}

/** Zabumba: a deep felt-mallet boom with enough skin "tum" (200–800 Hz) to read on a phone. */
function zabumba(): Rendered {
  return membrane(76, {
    sr: 24000, dur: 0.9, modes: [[1, 1, 0.3], [1.59, 0.45, 0.15], [2.14, 0.3, 0.09], [2.65, 0.2, 0.06], [3.2, 0.12, 0.04]],
    glide: 0.14, glideTau: 0.035, thump: 0.7, thumpTau: 0.14, stick: 0.4, stickLp: 1500, drive: 1.25,
  });
}

/** The bacalhau: a thin stick on the zabumba's bottom skin — a dry, snappy "tak". */
function zabTak(): Rendered {
  return perc(0.18, 32000, (out, sr) => {
    noiseInto(out, sr, [new Bq('bp', 1700, 1.1, sr), new Bq('lp', 4500, 0.7, sr)], 0.75, 0.011);
    pingsInto(out, sr, [[285, 0.45, 0.035], [520, 0.2, 0.02]]);
    noiseInto(out, sr, [new Bq('bp', 3000, 1.5, sr)], 0.1, 0.003);
  });
}

/** A warmer, rounder triangle for World 2 (lower pitch, nothing above ~5 kHz). */
function warmTriangle(open: boolean): Rendered {
  return perc(open ? 1.0 : 0.12, 32000, (out, sr) => {
    const parts: [number, number, number][] = [];
    for (let k = 1; k <= 8; k++) {
      const f = 980 * k * (1 + 0.004 * k * k) * (0.997 + Math.random() * 0.006);
      if (f > 5000) break;
      parts.push([f, 0.6 / Math.pow(k, 0.85), (open ? 0.7 : 0.045) / (1 + 0.25 * k)]);
    }
    pingsInto(out, sr, parts);
    noiseInto(out, sr, [new Bq('bp', 2800, 1.2, sr)], 0.1, 0.003);
    filterBuf(out, new Bq('hp', 600, 0.7, sr), new Bq('lp', 5200, 0.7, sr));
  });
}

function ganza(): Rendered {
  return perc(0.14, 32000, (out, sr) => {
    const f = (): Bq[] => [new Bq('bp', 3000, 0.8, sr), new Bq('lp', 5000, 0.7, sr)];
    noiseInto(out, sr, f(), 0.9, 0.028, 0.008);
    noiseInto(out, sr, f(), 0.35, 0.02, 0.004, 0.03);
  }, 0.006);
}

/** Palmas: a few hands clapping together (warm, no sizzle). */
function clap(): Rendered {
  return perc(0.3, 32000, (out, sr) => {
    for (const [at, g] of [[0, 0.7], [0.009, 0.85], [0.019, 1]]) {
      noiseInto(out, sr, [new Bq('bp', 1250 + Math.random() * 200, 1.0, sr), new Bq('lp', 4200, 0.7, sr)], g, 0.005, 0.0004, at);
    }
    noiseInto(out, sr, [new Bq('bp', 1500, 0.8, sr), new Bq('lp', 4000, 0.7, sr)], 0.5, 0.05, 0.001, 0.02);
  });
}

/** A bite into something crisp: a low thump and a cluster of dry grains. */
function crunch(): Rendered {
  return perc(0.3, 32000, (out, sr) => {
    pingsInto(out, sr, [[150, 0.35, 0.03], [95, 0.3, 0.05]]);
    for (let k = 0; k < 14; k++) {
      const at = Math.pow(Math.random(), 1.6) * 0.14;
      noiseInto(out, sr, [new Bq('bp', 900 + Math.random() * 2200, 1.4, sr), new Bq('lp', 4500, 0.7, sr)], (0.5 + Math.random() * 0.5) * (1 - at * 4), 0.003 + Math.random() * 0.004, 0.0003, at);
    }
  });
}

// ───────────────────────────── table ─────────────────────────────

const P60 = { lo: 60, hi: 60, step: 12, perc: true } as const;

export const INSTS: Record<InstId, InstSpec> = {
  mbox: { lo: 64, hi: 100, step: 4, mode: 'ring', gain: 0.55, render: musicBox },
  celesta: { lo: 60, hi: 100, step: 4, mode: 'ring', gain: 0.55, render: celesta },
  glock: { lo: 72, hi: 104, step: 4, mode: 'ring', gain: 0.4, render: glock },
  vibes: { lo: 53, hi: 89, step: 4, mode: 'ring', damp: 0.6, gain: 0.55, render: vibes },
  marimba: { lo: 45, hi: 93, step: 4, mode: 'ring', gain: 0.6, render: marimba },
  harp: {
    lo: 36, hi: 96, step: 4, mode: 'ring', gain: 0.55,
    render: (m) => ks(mtof(m), { dur: clamp(2.7 - (m - 48) * 0.03, 1.2, 2.7), t60: clamp(3.8 - (m - 48) * 0.055, 1.1, 4), bright: 0.55, pick: 0.3, soft: 5200 }),
  },
  guitar: {
    lo: 40, hi: 84, step: 4, mode: 'ring', damp: 0.12, gain: 0.6,
    render: (m) => ks(mtof(m), { dur: clamp(2.4 - (m - 45) * 0.03, 1.1, 2.4), t60: clamp(2.6 - (m - 45) * 0.04, 0.9, 2.6), bright: 0.4, pick: 0.18, soft: 3600, body: [[118, 1.4, 3], [240, 1.6, 2]] }),
  },
  cav: {
    lo: 60, hi: 92, step: 4, mode: 'ring', damp: 0.06, gain: 0.5,
    render: (m) => ks(mtof(m), { dur: clamp(1.3 - (m - 60) * 0.012, 0.7, 1.3), t60: clamp(1.1 - (m - 60) * 0.012, 0.5, 1.1), bright: 0.88, pick: 0.12, nasal: 1900, nasalDb: 5, soft: 9000, srTarget: 40000 }),
  },
  bass: { lo: 28, hi: 60, step: 4, mode: 'ring', damp: 0.09, gain: 0.85, render: bassPluck },
  pizz: {
    lo: 36, hi: 88, step: 4, mode: 'ring', gain: 0.75,
    render: (m) => ks(mtof(m), { dur: 0.8, t60: clamp(0.52 - (m - 40) * 0.004, 0.22, 0.55), bright: 0.36, pick: 0.22, soft: 2800, body: [[290, 1.2, 4], [540, 1.3, 3]] }),
  },
  flute: { lo: 60, hi: 98, step: 3, mode: 'sustain', rel: 0.12, gain: 0.5, render: flute },
  clar: { lo: 50, hi: 86, step: 4, mode: 'sustain', rel: 0.1, gain: 0.5, render: clarinet },
  strings: { lo: 41, hi: 86, step: 5, mode: 'sustain', rel: 0.7, gain: 0.45, render: stringsPad },
  violin: { lo: 55, hi: 95, step: 4, mode: 'sustain', rel: 0.28, gain: 0.45, render: violin },
  brass: { lo: 41, hi: 81, step: 4, mode: 'sustain', rel: 0.09, gain: 0.5, render: (m) => brassVoice(m, { sr: 32000, formant: 1150, brightMul: 7, vib: 7 }) },
  tuba: { lo: 26, hi: 58, step: 4, mode: 'sustain', rel: 0.09, gain: 0.75, render: (m) => brassVoice(m, { sr: 22050, formant: 330, brightMul: 4.5, pulse: true, vib: 5 }) },
  piano: { lo: 43, hi: 91, step: 4, mode: 'ring', damp: 0.9, gain: 0.6, render: piano },
  bell: { lo: 55, hi: 85, step: 6, mode: 'ring', gain: 0.5, render: churchBell },
  timp: { lo: 38, hi: 58, step: 4, mode: 'ring', gain: 0.75, render: timpani },
  agogo: { lo: 71, hi: 79, step: 4, mode: 'ring', gain: 0.4, render: agogo },
  cuica: { lo: 64, hi: 76, step: 6, mode: 'ring', gain: 0.4, render: cuica },
  kick: { ...P60, mode: 'ring', gain: 0.8, render: kick },
  bdrum: { ...P60, mode: 'ring', gain: 0.85, render: bdrum },
  snare: { ...P60, mode: 'ring', gain: 0.55, render: snare },
  brush: { ...P60, mode: 'ring', gain: 0.5, render: brushTap },
  swish: { ...P60, mode: 'ring', gain: 0.35, render: swish },
  shaker: { ...P60, mode: 'ring', gain: 0.35, render: shaker },
  pjingle: { ...P60, mode: 'ring', gain: 0.35, render: pjingle },
  ptum: { ...P60, mode: 'ring', gain: 0.6, render: ptum },
  pslap: { ...P60, mode: 'ring', gain: 0.45, render: pslap },
  rim: { ...P60, mode: 'ring', gain: 0.45, render: rim },
  tri: { ...P60, mode: 'ring', gain: 0.25, maxRing: 1.4, render: () => triangle(true) },
  trim: { ...P60, mode: 'ring', gain: 0.25, render: () => triangle(false) },
  surdo: { ...P60, mode: 'ring', gain: 0.75, render: surdo },
  cym: { ...P60, mode: 'ring', gain: 0.4, render: cymbal },
  swell: { ...P60, mode: 'ring', gain: 0.4, render: swell },
  wblock: { ...P60, mode: 'ring', gain: 0.45, render: wblock },
  roll: { ...P60, mode: 'sustain', rel: 0.08, gain: 0.35, render: roll },
  chimes: { ...P60, mode: 'ring', gain: 0.4, render: chimes },
  // World 2
  sanfona: { lo: 46, hi: 88, step: 3, mode: 'sustain', rel: 0.07, gain: 0.5, render: sanfona },
  viola: { lo: 48, hi: 84, step: 4, mode: 'ring', damp: 0.1, gain: 0.55, render: viola },
  bclar: { lo: 34, hi: 66, step: 4, mode: 'sustain', rel: 0.09, gain: 0.55, render: bassClarinet },
  choir: { lo: 48, hi: 84, step: 6, mode: 'sustain', rel: 0.6, gain: 0.45, render: choir },
  zab: { ...P60, mode: 'ring', damp: 0.12, gain: 0.8, render: zabumba },
  zabtak: { ...P60, mode: 'ring', gain: 0.5, render: zabTak },
  triw: { ...P60, mode: 'ring', gain: 0.25, maxRing: 0.9, render: () => warmTriangle(true) },
  triwm: { ...P60, mode: 'ring', gain: 0.25, render: () => warmTriangle(false) },
  ganza: { ...P60, mode: 'ring', gain: 0.35, render: ganza },
  clap: { ...P60, mode: 'ring', gain: 0.45, render: clap },
  crunch: { ...P60, mode: 'ring', gain: 0.5, render: crunch },
};

/** The zone (rendered pitch) used for a MIDI note. */
export function zoneOf(inst: InstId, midi: number): number {
  const s = INSTS[inst];
  if (s.perc) return 60;
  const z = s.lo + Math.round((midi - s.lo) / s.step) * s.step;
  return clamp(z, s.lo, s.lo + Math.floor((s.hi - s.lo) / s.step) * s.step);
}

export function renderZone(inst: InstId, zone: number): Rendered {
  // cada amostra sai sempre igual: o sorteio (fase, afinação, ruído) usa uma semente do próprio instrumento e da nota
  const real = Math.random;
  let seed = 2166136261;
  for (const ch of inst + ':' + zone) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
  Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  try { return INSTS[inst].render(zone); } finally { Math.random = real; }
}

const noteCache = new Map<string, Rendered>();

/** Renders a note of an instrument straight into a mono buffer (used by SFX recipes). */
export function noteInto(out: Float32Array, sr: number, inst: InstId, midi: number, at: number, gain: number, maxDur = Infinity): void {
  const z = zoneOf(inst, midi);
  const k = inst + ':' + z;
  let r = noteCache.get(k);
  if (!r) {
    r = renderZone(inst, z);
    if (noteCache.size > 32) noteCache.clear();
    noteCache.set(k, r);
  }
  mixInto(out, sr, r.data, r.sr, at, gain, Math.pow(2, (midi - z) / 12), maxDur);
}



