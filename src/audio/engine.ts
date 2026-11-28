/**
 * Web Audio runtime of Doce Defesa.
 *
 *  - Instruments and SFX are rendered in pure JS (./instruments, ./sfx) by a time-sliced job
 *    queue (a few ms per slice, highest priority first) into AudioBuffers, lazily and in the
 *    background after unlock. Music tracks only wait for the zones they actually use, and the
 *    next likely tracks are prefetched. World-2 sound effects are "lazy": they render only once a
 *    World-2 track is requested (or one of them is played), so World 1 starts up as before.
 *  - Music is scheduled note by note (lookahead) as cheap buffer sources on mixer channels, so
 *    loops are seamless, intensity layers fade smoothly and memory stays small.
 *  - One shared convolution reverb (procedural impulse), a master compressor + limiter.
 *  - Nothing ever throws: without Web Audio every call is a silent no-op.
 */
import { makeImpulse } from './dsp';
import RenderWorker from './render.worker?worker&inline';
import { INSTS, type InstId, zoneOf } from './instruments';
import { chanGain, type NoteEv, type SongData } from './score';
import { SFX } from './sfx';
import { type Out, runTask, type Task } from './tasks';
import { getSong, getStinger, NEXT, type StingerKey, type TrackId, WORLD2_TRACKS } from './songs';
import type { AudioApi, MusicId, SfxId, StingerId } from './types';
import { clamp, report } from './util';

const LOOKAHEAD = 0.32;
const TICK_MS = 45;
const SLICE_MS = 7;
const MAX_VOICES = 72;

// ───────────────────────────── job queue ─────────────────────────────

interface Job {
  key: string;
  prio: number;
  seq: number;
  /** a render task (runs in the worker when available) and what to do with its result */
  task?: Task;
  apply?: (res: Out[]) => void;
  /** main-thread work (song building, bookkeeping) */
  local?: () => void;
  waiters: Array<() => void>;
  sentAt?: number;
}

interface Reply {
  id: number;
  ok: boolean;
  res?: Out[];
  error?: string;
}

/**
 * Prioritised background rendering. Render tasks go to an inline Web Worker (two in flight, so a
 * newly urgent job waits at most one render); without a worker — or if it fails or stalls — they
 * run on the main thread in slices of a few milliseconds.
 */
class Jobs {
  private q: Job[] = [];
  private readonly byKey = new Map<string, Job>();
  private readonly inflight = new Map<number, Job>();
  private readonly done = new Set<string>();
  private seq = 0;
  private nextId = 1;
  private slicing = false;
  private worker: Worker | null = null;
  private readonly mc: MessageChannel | null;
  private wake: (() => void) | null = null;

  constructor(useWorker: boolean) {
    let mc: MessageChannel | null = null;
    try {
      mc = typeof MessageChannel !== 'undefined' ? new MessageChannel() : null;
      if (mc) mc.port1.onmessage = () => this.wake?.();
    } catch {
      mc = null;
    }
    this.mc = mc;
    if (useWorker && typeof Worker !== 'undefined') {
      try {
        const w = new RenderWorker();
        w.onmessage = (e: MessageEvent<Reply>) => this.onReply(e.data);
        w.onerror = (e) => {
          e.preventDefault?.();
          this.fallback('worker error');
        };
        this.worker = w;
      } catch (e) {
        report('render worker unavailable, rendering on the main thread', e);
      }
    }
  }

  get usesWorker(): boolean {
    return !!this.worker;
  }

  get pending(): number {
    return this.q.length + this.inflight.size;
  }

  add(key: string, prio: number, job: { task?: Task; apply?: (res: Out[]) => void; local?: () => void }): Promise<void> {
    if (this.done.has(key)) return Promise.resolve();
    return new Promise<void>((resolve) => {
      const j = this.byKey.get(key);
      if (j) {
        if (prio < j.prio) j.prio = prio;
        j.waiters.push(resolve);
        return;
      }
      const nj: Job = { key, prio, seq: this.seq++, ...job, waiters: [resolve] };
      this.byKey.set(key, nj);
      this.q.push(nj);
      this.pump();
    });
  }

  /** Runs a job right now on the main thread (a sound needed this instant). */
  runNow(key: string): void {
    if (this.done.has(key)) return;
    const j = this.byKey.get(key);
    if (!j) return;
    const qi = this.q.indexOf(j);
    if (qi >= 0) this.q.splice(qi, 1);
    this.execLocal(j);
  }

  /** Called periodically: a worker that stops answering is replaced by main-thread rendering. */
  watchdog(): void {
    if (!this.worker) return;
    const now = performance.now();
    for (const j of this.inflight.values()) if (j.sentAt !== undefined && now - j.sentAt > 6000) return this.fallback('worker stalled');
  }

  private finish(j: Job): void {
    this.byKey.delete(j.key);
    this.done.add(j.key);
    for (const w of j.waiters) w();
  }

  private execLocal(j: Job): void {
    if (this.done.has(j.key)) return;
    try {
      if (j.local) j.local();
      if (j.task && j.apply) j.apply(runTask(j.task));
    } catch (e) {
      report('render ' + j.key, e);
    }
    this.finish(j);
  }

  private onReply(m: Reply): void {
    const j = this.inflight.get(m.id);
    if (!j) return;
    this.inflight.delete(m.id);
    if (!this.done.has(j.key)) {
      if (m.ok && m.res && j.apply) {
        try {
          j.apply(m.res);
        } catch (e) {
          report('apply ' + j.key, e);
        }
        this.finish(j);
      } else {
        report('worker render ' + j.key, m.error);
        this.execLocal(j);
      }
    }
    this.pump();
  }

  private fallback(why: string): void {
    report('render worker failed, falling back to the main thread', why);
    try {
      this.worker?.terminate();
    } catch {
      /* ignore */
    }
    this.worker = null;
    for (const j of this.inflight.values()) if (!this.done.has(j.key)) this.q.push(j);
    this.inflight.clear();
    this.pump();
  }

  private take(pred: (j: Job) => boolean): Job | undefined {
    let bi = -1;
    for (let i = 0; i < this.q.length; i++) {
      const a = this.q[i];
      if (!pred(a)) continue;
      if (bi < 0 || a.prio < this.q[bi].prio || (a.prio === this.q[bi].prio && a.seq < this.q[bi].seq)) bi = i;
    }
    return bi < 0 ? undefined : this.q.splice(bi, 1)[0];
  }

  private pump(): void {
    const w = this.worker;
    if (w) {
      while (this.inflight.size < 2) {
        const j = this.take((x) => !!x.task && !x.local);
        if (!j) break;
        const id = this.nextId++;
        j.sentAt = performance.now();
        this.inflight.set(id, j);
        try {
          w.postMessage({ id, task: j.task });
        } catch (e) {
          this.inflight.delete(id);
          this.q.push(j);
          this.fallback(String(e));
          return;
        }
      }
    }
    if (!this.slicing && this.q.some((x) => !w || !!x.local || !x.task)) void this.slices();
  }

  private yieldNow(): Promise<void> {
    return new Promise<void>((r) => {
      if (this.mc && typeof document !== 'undefined' && !document.hidden) {
        this.wake = () => {
          this.wake = null;
          r();
        };
        this.mc.port2.postMessage(0);
      } else setTimeout(r, 0);
    });
  }

  private async slices(): Promise<void> {
    this.slicing = true;
    try {
      for (;;) {
        await this.yieldNow();
        const t0 = performance.now();
        let ran = false;
        while (performance.now() - t0 < SLICE_MS) {
          const j = this.take((x) => !this.worker || !!x.local || !x.task);
          if (!j) break;
          ran = true;
          this.execLocal(j);
        }
        if (!ran) break;
      }
    } finally {
      this.slicing = false;
    }
    this.pump();
  }
}

// ───────────────────────────── buffers ─────────────────────────────

function toBuffer(ctx: BaseAudioContext, r: { data: Float32Array; right?: Float32Array; sr: number }): AudioBuffer {
  const chans = r.right ? 2 : 1;
  let sr = r.sr;
  let L = r.data;
  let R = r.right;
  let b: AudioBuffer;
  try {
    b = ctx.createBuffer(chans, L.length, sr);
  } catch {
    // very old engines only accept rates near the context rate: resample
    const to = ctx.sampleRate;
    const rs = (d: Float32Array): Float32Array => {
      const n = Math.floor((d.length * to) / sr);
      const o = new Float32Array(n);
      const k = sr / to;
      for (let i = 0; i < n; i++) {
        const p = i * k;
        const j = p | 0;
        o[i] = j + 1 < d.length ? d[j] + (d[j + 1] - d[j]) * (p - j) : 0;
      }
      return o;
    };
    L = rs(L);
    if (R) R = rs(R);
    sr = to;
    b = ctx.createBuffer(chans, L.length, sr);
  }
  b.getChannelData(0).set(L);
  if (R) b.getChannelData(1).set(R);
  return b;
}

class Bank {
  readonly bufs = new Map<string, AudioBuffer>();
  /** sustain loop points in seconds (buffer time) */
  readonly loops = new Map<string, [number, number]>();
  bytes = 0;
  constructor(private readonly ctx: AudioContext, private readonly jobs: Jobs) {}

  key(inst: InstId, zone: number): string {
    return inst + ':' + zone;
  }

  get(inst: InstId, zone: number): AudioBuffer | undefined {
    return this.bufs.get(this.key(inst, zone));
  }

  need(inst: InstId, zone: number, prio: number): Promise<void> {
    const k = this.key(inst, zone);
    if (this.bufs.has(k)) return Promise.resolve();
    return this.jobs.add('z:' + k, prio, {
      task: { kind: 'zone', inst, zone },
      apply: ([r]) => {
        if (this.bufs.has(k)) return;
        const b = toBuffer(this.ctx, r);
        this.bufs.set(k, b);
        if (r.loop) this.loops.set(k, [r.loop[0], Math.min(r.loop[1], b.duration - 0.002)]);
        this.bytes += b.length * b.numberOfChannels * 4;
      },
    });
  }

  zonesOf(song: SongData): [InstId, number][] {
    const seen = new Set<string>();
    const out: [InstId, number][] = [];
    for (const list of [song.intro, song.loop]) {
      for (const e of list) {
        const inst = song.channels[e.ch].inst;
        const z = zoneOf(inst, e.m);
        const k = inst + ':' + z;
        if (!seen.has(k)) {
          seen.add(k);
          out.push([inst, z]);
        }
      }
    }
    return out;
  }

  ensure(song: SongData, prio: number): Promise<void> {
    return Promise.all(this.zonesOf(song).map(([i, z]) => this.need(i, z, prio))).then(() => undefined);
  }

  ready(song: SongData): boolean {
    return this.zonesOf(song).every(([i, z]) => this.bufs.has(this.key(i, z)));
  }
}

// ───────────────────────────── music player ─────────────────────────────

interface Voice {
  src: AudioBufferSourceNode;
  g: GainNode;
  end: number;
}

interface Strip {
  g: GainNode;
  pan: StereoPannerNode | null;
  send: GainNode;
  /** current target gain (JS mirror) */
  target: number;
}

/** One playing song (or stinger): channel strips + lookahead note scheduling. */
class Player {
  readonly out: GainNode;
  readonly wet: GainNode;
  private readonly filt: BiquadFilterNode | null = null;
  private readonly strips: Strip[] = [];
  private readonly voices: Voice[] = [];
  private sec: 'intro' | 'loop' = 'intro';
  private idx = 0;
  private secStart = 0;
  private readonly spb: number;
  started = false;
  finished = false;
  stopAt = Infinity;
  private intensityV = 0;

  constructor(
    private readonly E: Engine,
    readonly song: SongData,
    dryDest: AudioNode,
    wetDest: AudioNode,
    readonly once: boolean,
  ) {
    const ctx = E.ctx!;
    this.spb = 60 / song.bpm;
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.wet = ctx.createGain();
    this.wet.gain.value = 0;
    if (song.bright) {
      this.filt = ctx.createBiquadFilter();
      this.filt.type = 'lowpass';
      this.filt.Q.value = 0.5;
      this.filt.frequency.value = 7000;
      this.out.connect(this.filt).connect(dryDest);
    } else this.out.connect(dryDest);
    this.wet.connect(wetDest);
    for (const c of song.channels) {
      const g = ctx.createGain();
      g.gain.value = 0;
      let pan: StereoPannerNode | null = null;
      try {
        pan = ctx.createStereoPanner();
        pan.pan.value = clamp(c.pan, -1, 1);
      } catch {
        pan = null;
      }
      const send = ctx.createGain();
      send.gain.value = c.rev;
      if (pan) {
        g.connect(pan);
        pan.connect(this.out);
        pan.connect(send);
      } else {
        g.connect(this.out);
        g.connect(send);
      }
      send.connect(this.wet);
      this.strips.push({ g, pan, send, target: 0 });
    }
  }

  setIntensity(I: number, tau = 0.45): void {
    this.intensityV = I;
    const ctx = this.E.ctx!;
    const t = ctx.currentTime;
    this.song.channels.forEach((c, i) => {
      const v = c.vol * chanGain(I, c);
      const s = this.strips[i];
      s.target = v;
      s.g.gain.cancelScheduledValues(t);
      s.g.gain.setTargetAtTime(v, t, this.started ? tau : 0.001);
    });
    if (this.filt) {
      this.filt.frequency.cancelScheduledValues(t);
      this.filt.frequency.setTargetAtTime(6000 + 14000 * Math.pow(I, 1.3), t, this.started ? 0.6 : 0.001);
    }
  }

  start(when: number, fade: number, level: number): void {
    const g = this.out.gain;
    const w = this.wet.gain;
    for (const p of [g, w]) {
      p.cancelScheduledValues(when);
      p.setValueAtTime(0.0001, when);
      p.linearRampToValueAtTime(level * this.song.gain, when + Math.max(0.02, fade));
    }
    this.secStart = when;
    this.sec = this.song.intro.length || this.song.introBeats > 0 ? 'intro' : 'loop';
    this.idx = 0;
    this.started = true;
    this.setIntensity(this.intensityV, 0.001);
  }

  fadeOut(fade: number): void {
    const ctx = this.E.ctx!;
    const t = ctx.currentTime;
    for (const p of [this.out.gain, this.wet.gain]) {
      p.cancelScheduledValues(t);
      p.setValueAtTime(Math.max(0.0001, p.value), t);
      p.linearRampToValueAtTime(0.0001, t + Math.max(0.03, fade));
    }
    this.stopAt = t + Math.max(0.03, fade);
  }

  /** Schedules notes up to `horizon` (context time). Returns false when fully done. */
  tick(now: number, horizon: number): boolean {
    if (!this.started) return true;
    if (now > this.stopAt + 0.1) {
      this.dispose();
      return false;
    }
    const h = Math.min(horizon, this.stopAt);
    let guard = 0;
    while (!this.finished && guard++ < 4000) {
      const list = this.sec === 'intro' ? this.song.intro : this.song.loop;
      const len = this.sec === 'intro' ? this.song.introBeats : this.song.loopBeats;
      if (this.idx >= list.length) {
        const nextStart = this.secStart + len * this.spb;
        if (this.once) {
          this.finished = true;
          this.stopAt = nextStart + 4;
          break;
        }
        this.secStart = nextStart;
        this.sec = 'loop';
        this.idx = 0;
        if (!this.song.loop.length) {
          this.finished = true;
          break;
        }
        continue;
      }
      const e = list[this.idx];
      const T = this.secStart + e.t * this.spb;
      if (T > h) break;
      this.idx++;
      if (T < now - 0.03) continue; // late (the tab stalled): skip rather than pile up
      this.play(e, Math.max(T, now));
    }
    // prune finished voices
    for (let i = this.voices.length - 1; i >= 0; i--) if (this.voices[i].end < now) this.voices.splice(i, 1);
    return !(this.finished && now > this.stopAt);
  }

  private play(e: NoteEv, T: number): void {
    const s = this.strips[e.ch];
    if (!s || s.target < 0.002) return; // layer is out
    const c = this.song.channels[e.ch];
    const spec = INSTS[c.inst];
    const z = zoneOf(c.inst, e.m);
    const bank = this.E.bank!;
    const buf = bank.get(c.inst, z);
    if (!buf) {
      void bank.need(c.inst, z, 0);
      return;
    }
    if (this.voices.length >= MAX_VOICES && e.v < 0.75) return;
    if (this.E.totalVoices() > MAX_VOICES * 1.6) return;
    const ctx = this.E.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    let rate = Math.pow(2, (e.m - z) / 12);
    if (spec.perc) rate *= 1 + (Math.random() - 0.5) * 0.025;
    src.playbackRate.value = rate;
    const g = ctx.createGain();
    const t = T + (Math.random() - 0.5) * 0.004;
    const vel = Math.pow(e.v, 1.45) * spec.gain * (0.95 + Math.random() * 0.1);
    const dur = e.d * this.spb;
    let end: number;
    g.gain.setValueAtTime(vel, t);
    if (spec.mode === 'sustain') {
      const lp = bank.loops.get(bank.key(c.inst, z));
      if (lp) {
        src.loop = true;
        src.loopStart = lp[0];
        src.loopEnd = lp[1];
      }
      const rel = spec.rel ?? 0.1;
      const off = t + Math.max(0.03, dur);
      g.gain.setTargetAtTime(0, off, rel / 3);
      end = off + rel * 2 + 0.05;
      if (!lp) end = Math.min(end, t + buf.duration / rate);
    } else {
      end = t + Math.min(buf.duration / rate, spec.maxRing ?? 99);
      if (spec.damp !== undefined) {
        const off = t + Math.max(0.03, dur);
        if (off < end) {
          g.gain.setTargetAtTime(0, off, spec.damp / 3);
          end = Math.min(end, off + spec.damp * 1.6);
        }
      }
    }
    src.connect(g).connect(s.g);
    try {
      src.start(t);
      src.stop(end + 0.02);
    } catch (err) {
      report('note', err);
      return;
    }
    src.onended = () => {
      try {
        g.disconnect();
      } catch {
        /* gone */
      }
    };
    this.voices.push({ src, g, end });
  }

  get voiceCount(): number {
    return this.voices.length;
  }

  dispose(): void {
    for (const v of this.voices) {
      try {
        v.src.stop();
      } catch {
        /* not started / already stopped */
      }
    }
    this.voices.length = 0;
    const nodes: (AudioNode | null)[] = [this.out, this.wet, this.filt];
    for (const s of this.strips) nodes.push(s.g, s.pan, s.send);
    for (const n of nodes) {
      try {
        n?.disconnect();
      } catch {
        /* already */
      }
    }
    this.finished = true;
  }
}

// ───────────────────────────── engine ─────────────────────────────

interface SfxVoice {
  id: SfxId;
  end: number;
}

class Engine implements AudioApi {
  ctx: AudioContext | null = null;
  bank: Bank | null = null;
  private jobs: Jobs | null = null;
  private master: GainNode | null = null;
  private musicIn: GainNode | null = null;
  private musicWetIn: GainNode | null = null;
  private duckU: GainNode[] = [];
  private duckS: GainNode[] = [];
  private musicVolN: GainNode[] = [];
  private stingIn: GainNode | null = null;
  private stingWet: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private sfxWet: GainNode | null = null;
  private verbIn: GainNode | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private meterNode: AnalyserNode | null = null;
  private meterBuf: Float32Array<ArrayBuffer> | null = null;
  private unlocking: Promise<void> | null = null;
  private failed = false;

  private vol = { music: 0.55, sfx: 0.8 };
  private want: { id: MusicId | null; fade: number } | null = null;
  private current: { id: MusicId; p: Player | null; loading: boolean } | null = null;
  private players: Player[] = [];
  private stingers: Player[] = [];
  private intensityV = 0;
  private userPaused = false;
  private hidden = false;
  private sfxBufs = new Map<SfxId, AudioBuffer[]>();
  private sfxRot = new Map<SfxId, number>();
  private lastSfx = new Map<SfxId, number>();
  private sfxVoices: SfxVoice[] = [];
  private lazyQueued = false;

  constructor() {
    try {
      if (typeof document !== 'undefined') {
        this.hidden = !!document.hidden;
        document.addEventListener('visibilitychange', () => {
          this.hidden = !!document.hidden;
          this.applyPause();
        });
      }
    } catch {
      /* no DOM */
    }
  }

  // ── lifecycle ──

  unlock(): Promise<void> {
    try {
      if (this.failed) return Promise.resolve();
      if (this.ctx) return this.resume();
      if (this.unlocking) return this.unlocking;
      this.unlocking = this.create().catch((e) => {
        report('unlock', e);
      });
      return this.unlocking;
    } catch (e) {
      report('unlock', e);
      return Promise.resolve();
    }
  }

  private async create(): Promise<void> {
    if (typeof window === 'undefined') {
      this.failed = true;
      return;
    }
    const AC: typeof AudioContext | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) {
      this.failed = true;
      return;
    }
    let ctx: AudioContext;
    try {
      ctx = new AC({ latencyHint: 'interactive' });
    } catch {
      try {
        ctx = new AC();
      } catch (e) {
        this.failed = true;
        report('AudioContext', e);
        return;
      }
    }
    this.ctx = ctx;
    // iOS: play a silent buffer inside the gesture
    try {
      const b = ctx.createBuffer(1, 1, ctx.sampleRate);
      const s = ctx.createBufferSource();
      s.buffer = b;
      s.connect(ctx.destination);
      s.start(0);
    } catch {
      /* fine */
    }
    const resuming = this.resume();
    let noWorker = false;
    try {
      noWorker = typeof location !== 'undefined' && /[?&]audionoworker\b/.test(location.search);
    } catch {
      /* no location */
    }
    this.jobs = new Jobs(!noWorker);
    this.bank = new Bank(ctx, this.jobs);
    this.buildGraph(ctx);
    this.timer = setInterval(() => this.tick(), TICK_MS);
    this.prerender();
    await resuming;
    if (this.want) {
      const w = this.want;
      this.want = null;
      this.music(w.id, { fade: w.fade });
    }
  }

  private buildGraph(ctx: AudioContext): void {
    const G = (v = 1): GainNode => {
      const g = ctx.createGain();
      g.gain.value = v;
      return g;
    };
    // master: soft-knee glue compressor → brickwall-ish limiter
    const master = G(0.9);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 12;
    comp.ratio.value = 3;
    comp.attack.value = 0.008;
    comp.release.value = 0.25;
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -2.5;
    lim.knee.value = 0;
    lim.ratio.value = 20;
    lim.attack.value = 0.002;
    lim.release.value = 0.12;
    master.connect(comp).connect(lim).connect(ctx.destination);
    this.master = master;
    try {
      const an = ctx.createAnalyser();
      an.fftSize = 2048;
      lim.connect(an);
      this.meterNode = an;
    } catch {
      this.meterNode = null;
    }

    // reverb
    const verbIn = G(1);
    try {
      const conv = ctx.createConvolver();
      const [L, R] = makeImpulse(ctx.sampleRate, 2.2, 1.8);
      const ir = ctx.createBuffer(2, L.length, ctx.sampleRate);
      ir.getChannelData(0).set(L);
      ir.getChannelData(1).set(R);
      conv.normalize = false;
      conv.buffer = ir;
      const verbOut = G(0.55);
      verbIn.connect(conv).connect(verbOut).connect(master);
    } catch (e) {
      report('reverb', e);
    }
    this.verbIn = verbIn;

    // music: players → duck(user) → duck(stinger) → volume → master; same chain for the send
    const mkChain = (dest: AudioNode): GainNode => {
      const inN = G(1);
      const du = G(1);
      const ds = G(1);
      const mv = G(this.vol.music);
      inN.connect(du).connect(ds).connect(mv).connect(dest);
      this.duckU.push(du);
      this.duckS.push(ds);
      this.musicVolN.push(mv);
      return inN;
    };
    this.musicIn = mkChain(master);
    this.musicWetIn = mkChain(verbIn);
    // stingers: not ducked, follow the music volume
    const sIn = G(1);
    const sv = G(this.vol.music);
    sIn.connect(sv).connect(master);
    const sw = G(1);
    const sv2 = G(this.vol.music);
    sw.connect(sv2).connect(verbIn);
    this.musicVolN.push(sv, sv2);
    this.stingIn = sIn;
    this.stingWet = sw;
    // sfx
    this.sfxBus = G(this.vol.sfx);
    this.sfxBus.connect(master);
    this.sfxWet = G(this.vol.sfx);
    this.sfxWet.connect(verbIn);
  }

  private resume(): Promise<void> {
    const c = this.ctx;
    if (!c || this.userPaused || this.hidden) return Promise.resolve();
    if (c.state === 'running' || c.state === 'closed') return Promise.resolve();
    return Promise.race([c.resume().catch(() => undefined), new Promise<void>((r) => setTimeout(r, 250))]).then(() => undefined);
  }

  private applyPause(): void {
    const c = this.ctx;
    if (!c) return;
    try {
      if (this.userPaused || this.hidden) {
        if (c.state === 'running') void c.suspend().catch(() => undefined);
      } else if (c.state !== 'running' && c.state !== 'closed') void c.resume().catch(() => undefined);
    } catch (e) {
      report('pause', e);
    }
  }

  /** Background pre-rendering order: UI + intro first, the menu music, then everything else. */
  private prerender(): void {
    const jobs = this.jobs!;
    const ids = Object.keys(SFX) as SfxId[];
    for (const id of ids) if (SFX[id].early) this.queueSfx(id, 1);
    void jobs.add('song:menu', 2, { local: () => void this.bank!.ensure(getSong('menu'), 2) });
    for (const id of ids) if (!SFX[id].early && !SFX[id].lazy) this.queueSfx(id, 3);
    for (const k of ['level_start', 'victory', 'stars1', 'stars2', 'stars3', 'defeat', 'world_clear'] as StingerKey[]) {
      void jobs.add('st:' + k, 4, { local: () => void this.bank!.ensure(getStinger(k), 4) });
    }
  }

  /** World-2 sounds are rendered in the background only once World 2 is in play. */
  private queueLazySfx(): void {
    if (this.lazyQueued || !this.jobs) return;
    this.lazyQueued = true;
    for (const id of Object.keys(SFX) as SfxId[]) if (SFX[id].lazy) this.queueSfx(id, 5);
  }

  private queueSfx(id: SfxId, prio: number): void {
    const n = Math.max(1, SFX[id].variants ?? 1);
    void this.jobs!.add('sfx:' + id, prio, { task: { kind: 'sfx', id, n }, apply: (res) => this.storeSfx(id, res) });
  }

  private storeSfx(id: SfxId, res: Out[]): void {
    if (this.sfxBufs.has(id) || !this.ctx) return;
    const list = res.map((r) => toBuffer(this.ctx!, r));
    for (const b of list) this.bank!.bytes += b.length * b.numberOfChannels * 4;
    this.sfxBufs.set(id, list);
  }

  private tick(): void {
    try {
      const c = this.ctx;
      this.jobs?.watchdog();
      if (!c || c.state !== 'running') return;
      const now = c.currentTime;
      const h = now + LOOKAHEAD;
      this.players = this.players.filter((p) => p.tick(now, h));
      this.stingers = this.stingers.filter((p) => p.tick(now, h));
      if (this.sfxVoices.length) this.sfxVoices = this.sfxVoices.filter((v) => v.end > now);
    } catch (e) {
      report('tick', e);
    }
  }

  totalVoices(): number {
    let n = this.sfxVoices.length;
    for (const p of this.players) n += p.voiceCount;
    for (const p of this.stingers) n += p.voiceCount;
    return n;
  }

  // ── music ──

  music(id: MusicId | null, opts?: { fade?: number }): void {
    try {
      const fade = clamp(opts?.fade ?? 1.2, 0, 10);
      if (!this.ctx) {
        this.want = { id, fade };
        return;
      }
      if (id === null) {
        for (const p of this.players) if (p.stopAt === Infinity) p.fadeOut(fade);
        this.current = null;
        return;
      }
      if (this.current && this.current.id === id) return;
      if (!(id in NEXT)) return;
      if (WORLD2_TRACKS.has(id as TrackId)) this.queueLazySfx();
      const entry: { id: MusicId; p: Player | null; loading: boolean } = { id, p: null, loading: true };
      this.current = entry;
      const song = getSong(id as TrackId);
      const begin = (): void => {
        if (this.current !== entry || !this.ctx) return;
        const p = new Player(this, song, this.musicIn!, this.musicWetIn!, false);
        p.setIntensity(this.intensityV, 0.001);
        const when = this.ctx.currentTime + 0.06;
        const old = this.players.filter((x) => x !== p && !x.finished && x.stopAt === Infinity);
        p.start(when, old.length ? fade : Math.min(fade, 0.12), 1);
        for (const o of old) o.fadeOut(fade);
        this.players.push(p);
        entry.p = p;
        entry.loading = false;
        this.prefetch(id as TrackId);
      };
      if (this.bank!.ready(song)) begin();
      else void this.bank!.ensure(song, 0).then(begin);
    } catch (e) {
      report('music', e);
    }
  }

  private prefetch(id: TrackId): void {
    const jobs = this.jobs!;
    for (const n of NEXT[id] ?? []) {
      void jobs.add('song:' + n, 6, { local: () => void this.bank!.ensure(getSong(n), 6) });
    }
  }

  intensity(v: number): void {
    try {
      const I = clamp(Number.isFinite(v) ? v : 0, 0, 1);
      if (Math.abs(I - this.intensityV) < 0.005) return;
      this.intensityV = I;
      for (const p of this.players) if (p === this.current?.p) p.setIntensity(I);
    } catch (e) {
      report('intensity', e);
    }
  }

  // ── stingers ──

  stinger(id: StingerId, opts?: { count?: number }): void {
    try {
      if (!this.ctx || !this.bank) return;
      const key: StingerKey = id === 'stars' ? (`stars${clamp(Math.round(opts?.count ?? 3), 1, 3)}` as StingerKey) : (id as StingerKey);
      const song = getStinger(key);
      const t0 = this.ctx.currentTime;
      const go = (): void => {
        if (!this.ctx) return;
        // drop it if rendering took too long (it would land out of context)
        if (this.ctx.currentTime - t0 > 1.5) return;
        const p = new Player(this, song, this.stingIn!, this.stingWet!, true);
        p.setIntensity(1, 0.001);
        const when = this.ctx.currentTime + 0.03;
        p.start(when, 0.01, 1);
        this.stingers.push(p);
        const len = (song.loopBeats * 60) / song.bpm;
        this.duckFor(this.duckS, 0.6, when, Math.max(0.5, len - 0.6), 1.0);
      };
      if (this.bank.ready(song)) go();
      else void this.bank.ensure(song, 0).then(go);
    } catch (e) {
      report('stinger', e);
    }
  }

  private duckFor(nodes: GainNode[], amount: number, when: number, hold: number, release: number): void {
    const level = clamp(1 - amount, 0, 1);
    for (const n of nodes) {
      const p = n.gain;
      p.cancelScheduledValues(when);
      p.setValueAtTime(p.value, when);
      p.linearRampToValueAtTime(level, when + 0.08);
      if (Number.isFinite(hold) && hold < 3600) {
        p.setValueAtTime(level, when + 0.08 + hold);
        p.linearRampToValueAtTime(1, when + 0.08 + hold + release);
      }
    }
  }

  duck(amount: number, seconds: number): void {
    try {
      if (!this.ctx) return;
      const a = clamp(Number.isFinite(amount) ? amount : 0, 0, 1);
      const s = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
      this.duckFor(this.duckU, a, this.ctx.currentTime, s, a > 0 ? 0.6 : 0.15);
    } catch (e) {
      report('duck', e);
    }
  }

  // ── sfx ──

  sfx(id: SfxId, opts?: { vol?: number; pan?: number; pitch?: number }): void {
    try {
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running' || !this.sfxBus) return;
      const def = SFX[id];
      if (!def) return;
      const now = ctx.currentTime;
      const last = this.lastSfx.get(id);
      if (last !== undefined && now - last < 0.03) return;
      const limit = def.limit ?? 8;
      let same = 0;
      for (const v of this.sfxVoices) if (v.id === id) same++;
      if (same >= limit || this.sfxVoices.length >= 40) return;
      let list = this.sfxBufs.get(id);
      if (!list && def.lazy) this.queueLazySfx();
      if (!list && def.heavy && this.jobs!.usesWorker) {
        // long cinematic sounds: don't block the main thread, play as soon as the worker is done
        const t0 = now;
        this.queueSfx(id, 0);
        void this.jobs!.add('sfx:' + id, 0, {}).then(() => {
          if (this.ctx && this.ctx.currentTime - t0 < 1.0 && this.sfxBufs.has(id)) this.sfx(id, opts);
        });
        return;
      }
      if (!list) {
        this.jobs!.runNow('sfx:' + id);
        if (!this.sfxBufs.has(id)) this.storeSfx(id, runTask({ kind: 'sfx', id, n: 1 }));
        list = this.sfxBufs.get(id);
        if (!list) return;
      }
      this.lastSfx.set(id, now);
      const rot = ((this.sfxRot.get(id) ?? Math.floor(Math.random() * list.length)) + 1 + Math.floor(Math.random() * Math.max(1, list.length - 1))) % list.length;
      this.sfxRot.set(id, rot);
      const b = list[rot];
      const src = ctx.createBufferSource();
      src.buffer = b;
      const vary = def.vary ?? 0.03;
      const pitch = clamp(Number.isFinite(opts?.pitch) ? (opts!.pitch as number) : 1, 0.25, 4);
      src.playbackRate.value = pitch * (1 + (Math.random() * 2 - 1) * vary);
      const g = ctx.createGain();
      g.gain.value = def.gain * clamp(Number.isFinite(opts?.vol) ? (opts!.vol as number) : 1, 0, 2);
      src.connect(g);
      let pan: StereoPannerNode | null = null;
      const pv = clamp(Number.isFinite(opts?.pan) ? (opts!.pan as number) : 0, -1, 1);
      if (pv !== 0) {
        try {
          pan = ctx.createStereoPanner();
          pan.pan.value = pv * 0.8;
        } catch {
          pan = null;
        }
      }
      const outN: AudioNode = pan ? (g.connect(pan), pan) : g;
      outN.connect(this.sfxBus);
      let send: GainNode | null = null;
      if (def.rev) {
        send = ctx.createGain();
        send.gain.value = def.rev;
        outN.connect(send).connect(this.sfxWet!);
      }
      src.start(now);
      const end = now + b.duration / src.playbackRate.value;
      this.sfxVoices.push({ id, end });
      src.onended = () => {
        for (const n of [g, pan, send]) {
          try {
            n?.disconnect();
          } catch {
            /* gone */
          }
        }
      };
    } catch (e) {
      report('sfx ' + id, e);
    }
  }

  // ── mix ──

  setVolumes(v: { music?: number; sfx?: number }): void {
    try {
      if (v.music !== undefined && Number.isFinite(v.music)) this.vol.music = clamp(v.music, 0, 1);
      if (v.sfx !== undefined && Number.isFinite(v.sfx)) this.vol.sfx = clamp(v.sfx, 0, 1);
      const c = this.ctx;
      if (!c) return;
      const t = c.currentTime;
      for (const n of this.musicVolN) n.gain.setTargetAtTime(this.vol.music, t, 0.05);
      for (const n of [this.sfxBus, this.sfxWet]) n?.gain.setTargetAtTime(this.vol.sfx, t, 0.05);
    } catch (e) {
      report('volumes', e);
    }
  }

  setPaused(p: boolean): void {
    this.userPaused = !!p;
    this.applyPause();
  }

  // ── diagnostics (audio lab) ──

  /** Output level of the last ~43 ms (after the limiter), in dBFS. */
  meter(): { peakDb: number; rmsDb: number } {
    const an = this.meterNode;
    if (!an) return { peakDb: -120, rmsDb: -120 };
    if (!this.meterBuf || this.meterBuf.length !== an.fftSize) this.meterBuf = new Float32Array(an.fftSize);
    an.getFloatTimeDomainData(this.meterBuf);
    let p = 0;
    let e = 0;
    for (const x of this.meterBuf) {
      const a = Math.abs(x);
      if (a > p) p = a;
      e += x * x;
    }
    const db = (v: number): number => Math.max(-120, 20 * Math.log10(v + 1e-12));
    return { peakDb: db(p), rmsDb: db(Math.sqrt(e / this.meterBuf.length)) };
  }

  stats(): { state: string; worker: boolean; memoryMB: number; voices: number; jobs: number; buffers: number; music: string | null; playing: boolean; intensity: number } {
    return {
      playing: !!this.current?.p,
      worker: !!this.jobs?.usesWorker,
      state: this.ctx ? this.ctx.state : this.failed ? 'unavailable' : 'locked',
      memoryMB: Math.round(((this.bank?.bytes ?? 0) / 1048576) * 10) / 10,
      voices: this.totalVoices(),
      jobs: this.jobs?.pending ?? 0,
      buffers: (this.bank?.bufs.size ?? 0) + this.sfxBufs.size,
      music: this.current?.id ?? null,
      intensity: this.intensityV,
    };
  }
}

export const engine = new Engine();
