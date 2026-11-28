/**
 * A batalha: regras puras, sem desenho. A camada visual lê as entidades e consome `events`.
 * Coordenadas: x em casas (coluna 0..8; o bolo fica em x < 0; as formigas nascem em x ≈ 9.5).
 */
import { ANTS, LEVEL_BY_ID, STATS, SWEETS, type AntKind, type LevelDef, type SweetId, type Tier } from '../data/defs';
import { Rng } from '../core/rng';

export const COLS = 9;
export const ROWS = 5;
const CAKE_X = -0.55; // a formiga que passa daqui chega ao bolo
const EXIT_X = 9.35; // carregou até aqui = levou embora
const SPAWN_X = 9.6;

export type SweetState = 'idle' | 'lifting' | 'carried' | 'fall' | 'return' | 'windup' | 'roll' | 'gone';
export interface SweetE {
  id: number; type: SweetId; row: number; col: number; x: number; y: number; z: number;
  state: SweetState; cd: number; t: number; grabbers: AntE[]; liftT: number; dizzy: number;
  hits: number; hitIds: Set<number>; fromX: number; fromY: number; retT: number; vx: number;
  blast: number; // casadinho: tempo para a neve depois da explosão
  scared: number; born: number;
}
export type AntState = 'walk' | 'grab' | 'carry' | 'dig' | 'emerge' | 'steal' | 'carrySlice' | 'launched' | 'dead' | 'gone' | 'boss';
export interface AntE {
  id: number; kind: AntKind; row: number; x: number; z: number; y: number; hp: number; maxHp: number; cap: number;
  state: AntState; t: number; slow: number; stun: number; grab: SweetE | null; slice: SliceE | null; slot: number;
  deadT: number; vy: number; vx: number; spin: number; wait: number; lastHit: number; skip: number;
  // chefe
  bossPhase: 'walk' | 'raise' | 'slam' | 'flick' | 'whistle' | 'stunned'; bossT: number; slamCd: number; whistleCd: number; angry: boolean; flickT: number; shield: boolean;
}
export interface ShotE { id: number; kind: 'sprinkle' | 'coco'; row: number; x: number; dmg: number; pierce: number; slow: number; hit: Set<number>; from: number }
export interface CubeE { id: number; x: number; z: number; y: number; value: number; t: number; state: 'fall' | 'rest' | 'fly' | 'done'; fromY: number; golden: boolean; src: 'sky' | 'sweet' | 'ant' }
export interface SliceE { i: number; state: 'home' | 'carried' | 'return' | 'lost'; x: number; z: number; y: number; t: number; carrier: AntE | null }
export interface Card { id: SweetId; cost: number; bake: number; cd: number }

export type BattleEvent =
  | { e: 'place'; s: SweetE } | { e: 'cant'; why: string; row: number; col: number }
  | { e: 'shoot'; s: SweetE; shot: ShotE } | { e: 'shotHit'; shot: ShotE; a: AntE } | { e: 'hit'; a: AntE; dmg: number } | { e: 'capPop'; a: AntE }
  | { e: 'die'; a: AntE } | { e: 'grab'; a: AntE; s: SweetE } | { e: 'lift'; s: SweetE } | { e: 'drop'; s: SweetE } | { e: 'home'; s: SweetE } | { e: 'sweetLost'; s: SweetE }
  | { e: 'sliceStolen'; slice: SliceE; a: AntE } | { e: 'sliceRescued'; slice: SliceE } | { e: 'sliceLost'; slice: SliceE } | { e: 'sliceHome'; slice: SliceE }
  | { e: 'cube'; c: CubeE } | { e: 'collect'; c: CubeE } | { e: 'cubeGone'; c: CubeE }
  | { e: 'puff'; s: SweetE } | { e: 'wake'; s: SweetE } | { e: 'roll'; s: SweetE } | { e: 'bowl'; s: SweetE; a: AntE } | { e: 'boom'; x: number; row: number; s: SweetE }
  | { e: 'wedding'; s: SweetE; a: SweetId; b: SweetId } | { e: 'casBlast'; s: SweetE } | { e: 'casSnow'; s: SweetE }
  | { e: 'dig'; a: AntE } | { e: 'emerge'; a: AntE }
  | { e: 'step'; i: number; name: string; final: boolean } | { e: 'newAnt'; kind: AntKind } | { e: 'spawn'; a: AntE }
  | { e: 'power'; row: number; col: number; r: number } | { e: 'powerReady' } | { e: 'baked'; id: SweetId }
  | { e: 'bossRaise'; a: AntE } | { e: 'bossSlam'; a: AntE } | { e: 'bossWhistle'; a: AntE } | { e: 'bossFlick'; a: AntE; s: SweetE } | { e: 'bossStun'; a: AntE } | { e: 'bossAngry'; a: AntE } | { e: 'bossDown'; a: AntE }
  | { e: 'dizzy'; s: SweetE }
  | { e: 'won' } | { e: 'lost' };

export interface BattleOpts {
  level: LevelDef | string;
  loadout: SweetId[];
  tiers?: Partial<Record<SweetId, Tier>>;
  auto?: boolean;
  startBonus?: number;
  power?: 0 | 1 | 2 | 3; // 0 = sem poder; 1 base; 2 turbinado; 3 tempestade
  seed?: number;
  checkpoint?: Checkpoint;
  seenAnts?: string[];
}
export interface Checkpoint { step: number; sugar: number; sweets: { type: SweetId; row: number; col: number }[]; slices: number; cards: number[]; kills: number }

export interface Stats { thefts: number; lostSweets: number; maxAlgodao: number; bestRoll: number; weddings: number; brigBoss: number; kills: number; placed: number; time: number }

export class Battle {
  level: LevelDef;
  rng: Rng;
  sweets: SweetE[] = [];
  ants: AntE[] = [];
  shots: ShotE[] = [];
  cubes: CubeE[] = [];
  slices: SliceE[] = [];
  cards: Card[] = [];
  events: BattleEvent[] = [];
  grid: (SweetE | null)[][] = [];
  sugar: number;
  time = 0;
  state: 'play' | 'won' | 'lost' = 'play';
  stepIndex = -1;
  stepT = 0; // tempo dentro do passo atual (negativo = espera antes de começar)
  stepSpawned = 0;
  waitingNext = true;
  checkpoint: Checkpoint | null = null;
  power: number;
  powerCharge = 0;
  powerNeed: number;
  stats: Stats = { thefts: 0, lostSweets: 0, maxAlgodao: 0, bestRoll: 0, weddings: 0, brigBoss: 0, kills: 0, placed: 0, time: 0 };
  tiers: Partial<Record<SweetId, Tier>>;
  auto: boolean;
  seen: Set<string>;
  skyT = 4;
  boss: AntE | null = null;
  private nid = 1;
  private pending: { at: number; kind: AntKind; row?: number; n: number }[] = [];

  constructor(o: BattleOpts) {
    this.level = typeof o.level === 'string' ? LEVEL_BY_ID.get(o.level)! : o.level;
    this.rng = new Rng(o.seed ?? 12345);
    this.tiers = o.tiers ?? {};
    this.auto = !!o.auto;
    this.power = o.power ?? 0;
    this.powerNeed = Math.round(STATS.power.kills * (this.power >= 2 ? 0.75 : 1));
    this.seen = new Set(o.seenAnts ?? []);
    for (let r = 0; r < ROWS; r++) this.grid.push(new Array(COLS).fill(null));
    for (let i = 0; i < STATS.sliceCount; i++) this.slices.push({ i, state: 'home', x: -1.5, z: 0, y: 0, t: 0, carrier: null });
    this.sugar = this.level.startSugar + (o.startBonus ?? 0);
    const cards = o.loadout.filter((id) => this.level.cards.includes(id));
    this.cards = cards.map((id) => {
      const d = SWEETS[id];
      const bake = id === 'brigadeiro' && this.tier('brigadeiro') >= 1 ? d.bake * 0.75 : d.bake;
      return { id, cost: d.cost, bake, cd: id === 'brigadeiro' ? bake * 0.6 : id === 'paoDeMel' ? 0 : 0 };
    });
    const cp = o.checkpoint;
    if (cp) {
      this.sugar = cp.sugar;
      this.powerCharge = cp.kills;
      cp.cards.forEach((v, i) => this.cards[i] && (this.cards[i].cd = v));
      for (const s of cp.sweets) this.addSweet(s.type, s.row, s.col, false);
      for (let i = cp.slices; i < this.slices.length; i++) this.slices[i].state = 'lost';
      this.stepIndex = cp.step - 1;
    }
    this.beginWait();
  }

  tier(id: SweetId): Tier { return (this.tiers[id] ?? 0) as Tier; }
  slicesLeft() { return this.slices.filter((s) => s.state !== 'lost').length; }
  slicesHome() { return this.slices.filter((s) => s.state === 'home').length; }
  alive() { return this.ants.filter((a) => a.state !== 'dead' && a.state !== 'gone'); }
  get step() { return this.level.steps[Math.max(0, this.stepIndex)]; }
  get progress() {
    const n = this.level.steps.length;
    const st = this.level.steps[this.stepIndex];
    if (!st || this.stepIndex < 0) return 0;
    const inner = this.waitingNext ? 1 : Math.min(1, this.stepSpawned / Math.max(1, st.spawns.length));
    return (this.stepIndex + inner) / n;
  }

  // ───────────── jogador ─────────────
  canPlace(id: SweetId, row: number, col: number): 'ok' | 'wed' | 'sugar' | 'oven' | 'row' | 'busy' {
    const card = this.cards.find((c) => c.id === id);
    if (!card) return 'row';
    if (!this.level.rows.includes(row) || col < 0 || col >= COLS) return 'row';
    const there = this.grid[row][col];
    if (there) {
      const pair = (there.type === 'brigadeiro' && id === 'beijinho') || (there.type === 'beijinho' && id === 'brigadeiro');
      if (!pair || there.state !== 'idle') return 'busy';
    }
    if (card.cd > 0) return 'oven';
    if (this.sugar < card.cost) return 'sugar';
    return there ? 'wed' : 'ok';
  }

  place(id: SweetId, row: number, col: number): boolean {
    const ok = this.canPlace(id, row, col);
    if (ok !== 'ok' && ok !== 'wed') {
      this.events.push({ e: 'cant', why: ok, row, col });
      return false;
    }
    const card = this.cards.find((c) => c.id === id)!;
    this.sugar -= card.cost;
    card.cd = card.bake;
    if (ok === 'wed') {
      const old = this.grid[row][col]!;
      this.removeSweet(old);
      const s = this.addSweet('casadinho', row, col, true);
      this.stats.weddings++;
      this.events.push({ e: 'wedding', s, a: old.type, b: id });
      return true;
    }
    this.addSweet(id, row, col, true);
    this.stats.placed++;
    return true;
  }

  collect(c: CubeE) {
    if (c.state !== 'fall' && c.state !== 'rest') return;
    c.state = 'fly';
    c.t = 0;
    this.sugar += c.value;
    this.events.push({ e: 'collect', c });
  }

  powerReady() { return this.power > 0 && this.powerCharge >= this.powerNeed; }
  usePower(row: number, col: number): boolean {
    if (!this.powerReady()) return false;
    this.powerCharge = 0;
    const r = this.power >= 3 ? 1.5 : 1.0;
    const dmg = STATS.power.dmg * (this.power >= 3 ? 1.4 : 1);
    this.events.push({ e: 'power', row, col, r });
    for (const a of this.ants) {
      if (!this.targetable(a)) continue;
      if (Math.abs(a.row - row) <= Math.round(r) && Math.abs(a.x - col) <= r + 0.5) this.damage(a, a.kind === 'sargento' ? dmg * 1.5 : dmg, true);
    }
    return true;
  }

  snapshot(): Checkpoint {
    return {
      step: Math.max(0, this.stepIndex), sugar: this.sugar, kills: this.powerCharge,
      sweets: this.sweets.filter((s) => s.state === 'idle' || s.state === 'windup').map((s) => ({ type: s.type, row: s.row, col: s.col })),
      slices: this.slicesLeft(), cards: this.cards.map((c) => c.cd),
    };
  }

  // ───────────── entidades ─────────────
  private addSweet(type: SweetId, row: number, col: number, fresh: boolean): SweetE {
    const d = STATS as unknown as Record<string, { first?: number }>;
    const s: SweetE = {
      id: this.nid++, type, row, col, x: col, y: 0, z: row, state: 'idle', t: 0, grabbers: [], liftT: 0, dizzy: 0, hits: 0, hitIds: new Set(),
      fromX: col, fromY: 0, retT: 0, vx: 0, blast: 0, scared: 0, born: this.time,
      cd: type === 'algodao' ? (this.tier('algodao') >= 1 ? 2.5 : (d.algodao.first ?? 6)) : type === 'cupcake' ? 0.6 : type === 'beijinho' ? 0.8 : type === 'casadinho' ? 1.2 : 0,
    };
    this.sweets.push(s);
    this.grid[row][col] = s;
    if (fresh) this.events.push({ e: 'place', s });
    if (type === 'algodao') this.stats.maxAlgodao = Math.max(this.stats.maxAlgodao, this.sweets.filter((x) => x.type === 'algodao' && x.state !== 'gone').length);
    return s;
  }
  private removeSweet(s: SweetE) {
    s.state = 'gone';
    if (this.grid[s.row][s.col] === s) this.grid[s.row][s.col] = null;
    for (const a of s.grabbers) { a.grab = null; if (a.state === 'grab' || a.state === 'carry') a.state = 'walk'; }
    s.grabbers = [];
  }
  private weight(s: SweetE) { return SWEETS[s.type].weight + (s.type === 'paoDeMel' && this.tier('paoDeMel') >= 2 ? 1 : 0); }

  private spawnAnt(kind: AntKind, row: number, x: number): AntE {
    const d = ANTS[kind];
    const a: AntE = {
      id: this.nid++, kind, row, x, z: row, y: 0, hp: d.hp, maxHp: d.hp, cap: d.cap ?? 0, state: kind === 'mineira' ? 'dig' : kind === 'sargento' ? 'boss' : 'walk',
      t: this.rng.next() * 10, slow: 0, stun: 0, grab: null, slice: null, slot: 0, deadT: 0, vy: 0, vx: 0, spin: 0, wait: 0, lastHit: 0, skip: 0,
      bossPhase: 'walk', bossT: 0, slamCd: 7, whistleCd: 11, angry: false, flickT: 0, shield: true,
    };
    this.ants.push(a);
    if (kind === 'sargento') this.boss = a;
    if (!this.seen.has(kind)) { this.seen.add(kind); this.events.push({ e: 'newAnt', kind }); }
    this.events.push({ e: 'spawn', a });
    if (kind === 'mineira') this.events.push({ e: 'dig', a });
    return a;
  }

  private targetable(a: AntE) { return a.state !== 'dead' && a.state !== 'gone' && a.state !== 'dig' && a.state !== 'launched'; }

  damage(a: AntE, dmg: number, area = false) {
    if (!this.targetable(a) && a.state !== 'launched') return;
    if (a.kind === 'sargento' && a.shield && !area) dmg *= 0.35;
    if (a.cap > 0) {
      a.cap -= dmg;
      if (a.cap <= 0) { dmg = -a.cap; a.cap = 0; this.events.push({ e: 'capPop', a }); } else dmg = 0;
    }
    a.hp -= dmg;
    a.lastHit = this.time;
    this.events.push({ e: 'hit', a, dmg });
    if (a.hp <= 0) this.kill(a);
  }
  private kill(a: AntE) {
    if (a.state === 'dead') return;
    this.release(a);
    a.state = 'dead';
    a.deadT = 0;
    this.stats.kills++;
    if (this.power > 0) { const was = this.powerReady(); this.powerCharge = Math.min(this.powerNeed, this.powerCharge + 1); if (!was && this.powerReady()) this.events.push({ e: 'powerReady' }); }
    this.events.push({ e: 'die', a });
    if (a.kind === 'sargento') this.events.push({ e: 'bossDown', a });
    if (a.kind !== 'sargento' && this.rng.next() < 0.22) this.dropCube(a.x, a.row, 10, 'ant');
  }
  /** solta o que a formiga estava segurando */
  private release(a: AntE) {
    if (a.slice) {
      const sl = a.slice;
      a.slice = null;
      sl.carrier = null;
      sl.state = 'return';
      sl.t = 0;
      this.events.push({ e: 'sliceRescued', slice: sl });
    }
    const s = a.grab;
    if (s) {
      a.grab = null;
      s.grabbers = s.grabbers.filter((g) => g !== a);
      if ((s.state === 'carried' || s.state === 'lifting') && s.grabbers.length < this.weight(s)) {
        const wasCarried = s.state === 'carried';
        s.state = wasCarried ? 'fall' : 'idle';
        s.fromX = s.x; s.fromY = s.y; s.retT = 0; s.liftT = 0;
        for (const g of s.grabbers) { g.grab = null; g.state = 'walk'; }
        s.grabbers = [];
        if (wasCarried) this.events.push({ e: 'drop', s });
      }
    }
  }

  dropCube(x: number, row: number, value: number, src: CubeE['src'], golden = false) {
    const c: CubeE = { id: this.nid++, x: x + (this.rng.next() - 0.5) * 0.4, z: row + (this.rng.next() - 0.5) * 0.3, y: src === 'sky' ? 6 : 0.9, value, t: 0, state: 'fall', fromY: src === 'sky' ? 6 : 0.9, golden, src };
    this.cubes.push(c);
    this.events.push({ e: 'cube', c });
  }

  // ───────────── passos (ondas) ─────────────
  private beginWait() {
    this.waitingNext = true;
    const next = this.level.steps[this.stepIndex + 1];
    this.stepT = next ? -next.delay : 0;
  }
  private startStep() {
    this.stepIndex++;
    const st = this.level.steps[this.stepIndex];
    this.waitingNext = false;
    this.stepT = 0;
    this.stepSpawned = 0;
    if (this.stepIndex > 0) this.checkpoint = this.snapshot();
    this.pending = st.spawns.map((sp) => ({ at: sp.t, kind: sp.kind, row: sp.row, n: sp.n ?? 1 })).sort((a, b) => a.at - b.at);
    this.events.push({ e: 'step', i: this.stepIndex, name: st.name, final: !!st.final });
  }
  private lastRow = -1;
  private pickRow(): number {
    const rows = this.level.rows;
    if (rows.length === 1) return rows[0];
    let r = rows[this.rng.int(rows.length)];
    if (r === this.lastRow) r = rows[this.rng.int(rows.length)];
    this.lastRow = r;
    return r;
  }

  // ───────────── laço ─────────────
  update(dt: number) {
    if (this.state !== 'play') return;
    this.time += dt;
    this.stats.time = this.time;
    // passos
    this.stepT += dt;
    if (this.waitingNext) {
      if (this.stepT >= 0 && this.stepIndex + 1 < this.level.steps.length) this.startStep();
    } else {
      while (this.pending.length && this.pending[0].at <= this.stepT) {
        const p = this.pending.shift()!;
        const row = p.row ?? this.pickRow();
        for (let i = 0; i < p.n; i++) this.spawnAnt(p.kind, row, SPAWN_X + i * 0.5 + (p.kind === 'sargento' ? 0.6 : 0));
        this.stepSpawned++;
      }
      if (!this.pending.length) {
        const st = this.level.steps[this.stepIndex];
        const left = this.alive().length;
        if (st.final) {
          if (left === 0 && !this.slices.some((s) => s.state === 'carried' || s.state === 'return')) this.win();
        } else if (left <= 1 || this.stepT > (st.spawns.at(-1)?.t ?? 0) + 22) {
          this.beginWait();
        }
      }
    }
    // açúcar do céu
    if (this.level.sky) {
      this.skyT -= dt;
      if (this.skyT <= 0) {
        this.skyT = STATS.skyEvery + (this.rng.next() - 0.5) * 3;
        const rows = this.level.rows;
        this.dropCube(0.3 + this.rng.next() * 7, rows[this.rng.int(rows.length)], 25, 'sky');
      }
    }
    // forno
    for (const c of this.cards) if (c.cd > 0) { c.cd -= dt; if (c.cd <= 0) { c.cd = 0; this.events.push({ e: 'baked', id: c.id }); } }
    this.updateSweets(dt);
    this.updateAnts(dt);
    this.updateShots(dt);
    this.updateCubes(dt);
    this.updateSlices(dt);
    if (this.slicesLeft() <= 0) this.lose();
  }

  private antAhead(s: SweetE, range = 9.6, from = -0.15): AntE | null {
    let best: AntE | null = null;
    for (const a of this.ants) {
      if (a.row !== s.row || !this.targetable(a)) continue;
      if (a.x < s.x + from || a.x > Math.min(EXIT_X + 0.2, s.x + range)) continue;
      if (!best || a.x < best.x) best = a;
    }
    return best;
  }

  private updateSweets(dt: number) {
    for (const s of [...this.sweets]) {
      if (s.state === 'gone') { this.sweets.splice(this.sweets.indexOf(s), 1); continue; }
      s.t += dt;
      s.scared = Math.max(0, s.scared - dt);
      if (s.dizzy > 0) { s.dizzy -= dt; continue; }
      switch (s.state) {
        case 'lifting': {
          s.liftT += dt;
          const need = STATS.liftTime * (s.type === 'paoDeMel' && this.tier('paoDeMel') >= 1 ? 2 : 1);
          s.scared = 1;
          if (s.liftT >= need) {
            s.state = 'carried';
            if (this.grid[s.row][s.col] === s) this.grid[s.row][s.col] = null;
            for (const g of s.grabbers) g.state = 'carry';
            this.events.push({ e: 'lift', s });
          }
          continue;
        }
        case 'carried': {
          s.scared = 1;
          const gs = s.grabbers;
          if (gs.length) s.x = gs.reduce((m, g) => m + g.x, 0) / gs.length - 0.12;
          s.y = Math.min(0.45, s.y + dt * 1.5);
          if (s.x > EXIT_X) {
            for (const g of gs) { g.state = 'gone'; g.grab = null; }
            s.grabbers = [];
            s.state = 'gone';
            this.stats.lostSweets++;
            this.events.push({ e: 'sweetLost', s });
          }
          continue;
        }
        case 'fall': {
          s.retT += dt;
          s.y = Math.max(0, s.fromY - s.retT * s.retT * 9);
          if (s.y <= 0) { s.state = 'return'; s.fromX = s.x; s.retT = 0; }
          continue;
        }
        case 'return': {
          const dur = Math.max(0.45, Math.abs(s.fromX - s.col) * 0.32);
          s.retT += dt;
          const u = Math.min(1, s.retT / dur);
          s.x = s.fromX + (s.col - s.fromX) * u;
          s.y = Math.abs(Math.sin(u * Math.PI * Math.max(1, Math.round(Math.abs(s.fromX - s.col) / 0.7)))) * 0.35;
          if (u >= 1) {
            s.y = 0; s.x = s.col;
            const occ = this.grid[s.row][s.col];
            if (occ && occ !== s) {
              // o lugar foi ocupado: o doce volta para o forno pronto
              s.state = 'gone';
              const card = this.cards.find((c) => c.id === s.type);
              if (card) card.cd = 0;
            } else {
              this.grid[s.row][s.col] = s;
              s.state = 'idle';
              this.events.push({ e: 'home', s });
            }
          }
          continue;
        }
        case 'windup': {
          s.retT += dt;
          if (s.retT > 0.4) {
            s.state = 'roll'; s.vx = 0;
            if (this.grid[s.row][s.col] === s) this.grid[s.row][s.col] = null;
            for (const g of s.grabbers) { g.grab = null; g.state = 'walk'; }
            s.grabbers = [];
            this.events.push({ e: 'roll', s });
          }
          continue;
        }
        case 'roll': {
          const B = STATS.brigadeiro;
          s.vx = Math.min(B.speed, s.vx + dt * 10);
          s.x += s.vx * dt;
          const maxHits = B.hits + (this.tier('brigadeiro') >= 2 ? 2 : 0);
          for (const a of this.ants) {
            if (a.row !== s.row || !this.targetable(a) || s.hitIds.has(a.id) || Math.abs(a.x - s.x) > 0.36) continue;
            s.hitIds.add(a.id);
            s.hits++;
            this.events.push({ e: 'bowl', s, a });
            if (a.kind === 'sargento') {
              this.stats.brigBoss++;
              this.damage(a, B.bossDmg, true);
              if (a.state !== 'dead') { a.bossPhase = 'stunned'; a.bossT = 0; a.shield = false; this.events.push({ e: 'bossStun', a }); }
              s.hits = 99;
              break;
            }
            this.release(a);
            this.damage(a, B.hitDmg, true);
            if (a.state !== 'dead') { a.state = 'launched'; a.vy = 2.6; a.vx = 1.4; a.spin = 10; }
            else { a.vy = 3; a.vx = 1.6; }
          }
          this.stats.bestRoll = Math.max(this.stats.bestRoll, Math.min(s.hits, 20));
          if (s.hits >= maxHits || s.x > 8.7) this.explode(s);
          continue;
        }
      }
      // idle
      if (s.grabbers.length) s.scared = Math.max(s.scared, 0.7);
      const T = this.tier(s.type);
      if (s.type === 'cupcake') {
        s.cd -= dt;
        const tgt = this.antAhead(s);
        if (tgt && s.cd <= 0) {
          const C = STATS.cupcake;
          s.cd = C.rate * (T >= 2 ? 0.8 : 1);
          const shot: ShotE = { id: this.nid++, kind: 'sprinkle', row: s.row, x: s.x + 0.3, dmg: C.dmg * (T >= 1 ? 1.25 : 1), pierce: T >= 3 ? 2 : 1, slow: 0, hit: new Set(), from: s.id };
          this.shots.push(shot);
          this.events.push({ e: 'shoot', s, shot });
        } else if (s.cd < 0) s.cd = 0;
      } else if (s.type === 'beijinho') {
        s.cd -= dt;
        const tgt = this.antAhead(s);
        if (tgt && s.cd <= 0) {
          const B = STATS.beijinho;
          s.cd = B.rate * (T >= 2 ? 0.75 : 1);
          const shot: ShotE = { id: this.nid++, kind: 'coco', row: s.row, x: s.x + 0.3, dmg: B.dmg, pierce: T >= 3 ? 99 : 1, slow: B.slow * (T >= 1 ? 0.75 : 1), hit: new Set(), from: s.id };
          this.shots.push(shot);
          this.events.push({ e: 'shoot', s, shot });
        } else if (s.cd < 0) s.cd = 0;
      } else if (s.type === 'algodao') {
        s.cd -= dt;
        if (s.cd <= 0) {
          const A = STATS.algodao;
          s.cd = A.every * (T >= 2 ? 0.85 : 1);
          const golden = T >= 3 && this.rng.next() < 0.25;
          this.dropCube(s.x + 0.15, s.row, golden ? 50 : A.value, 'sweet', golden);
          this.events.push({ e: 'puff', s });
        }
      } else if (s.type === 'brigadeiro') {
        const tgt = this.antAhead(s, STATS.brigadeiro.trigger, 0.05);
        if (tgt && !s.grabbers.length) { s.state = 'windup'; s.retT = 0; this.events.push({ e: 'wake', s }); }
        else if (s.grabbers.length && this.rng.next() < dt * 0.8) { s.state = 'windup'; s.retT = 0; this.events.push({ e: 'wake', s }); }
      } else if (s.type === 'casadinho') {
        s.cd -= dt;
        const C = STATS.casadinho;
        if (s.blast > 0) {
          s.blast -= dt;
          if (s.blast <= 0) {
            this.events.push({ e: 'casSnow', s });
            for (const a of this.ants) if (this.targetable(a) && Math.abs(a.row - s.row) <= 1 && a.x > s.x - 0.8 && a.x < s.x + C.range + 0.4) { a.slow = Math.max(a.slow, C.slowTime); this.damage(a, 1, true); }
          }
        }
        const tgt = this.antAhead(s, C.range, -0.6);
        if (tgt && s.cd <= 0) {
          s.cd = C.rate;
          s.blast = 0.4;
          this.events.push({ e: 'casBlast', s });
          for (const a of this.ants) {
            if (!this.targetable(a)) continue;
            const dr = Math.abs(a.row - s.row);
            if (dr <= 1 && a.x > s.x - 0.7 && a.x < s.x + C.range) this.damage(a, C.dmg * (dr ? 0.5 : 1), true);
          }
        } else if (s.cd < 0) s.cd = 0;
      }
    }
  }

  private explode(s: SweetE) {
    const B = STATS.brigadeiro;
    const r = B.boomR * (this.tier('brigadeiro') >= 3 ? 1.3 : 1);
    this.events.push({ e: 'boom', x: s.x, row: s.row, s });
    for (const a of this.ants) if (this.targetable(a) && a.row === s.row && Math.abs(a.x - s.x) < r) this.damage(a, a.kind === 'sargento' ? 10 : B.boomDmg, true);
    if (this.tier('brigadeiro') >= 3) for (const a of this.ants) if (a.row === s.row && Math.abs(a.x - s.x) < 2) a.slow = Math.max(a.slow, 4);
    this.removeSweet(s);
  }

  private frontAnt(a: AntE): AntE | null {
    let best: AntE | null = null;
    for (const b of this.ants) {
      if (b === a || b.row !== a.row || (b.state !== 'walk' && b.state !== 'grab' && b.state !== 'steal')) continue;
      if (b.kind === 'sargento') continue;
      if (b.x < a.x && a.x - b.x < 0.46 && (!best || b.x > best.x)) best = b;
    }
    return best;
  }

  private updateAnts(dt: number) {
    for (const a of [...this.ants]) {
      a.t += dt;
      if (a.state === 'gone') { this.ants.splice(this.ants.indexOf(a), 1); continue; }
      if (a.state === 'dead') {
        a.deadT += dt;
        if (a.vy || a.vx) { a.vy -= 9 * dt; a.x += a.vx * dt; a.y = Math.max(0, a.y + a.vy * dt); if (a.y <= 0 && a.vy < 0) { a.vy = 0; a.vx = 0; } }
        if (a.deadT > 1.1) a.state = 'gone';
        continue;
      }
      if (a.state === 'launched') {
        a.vy -= 9 * dt; a.x += a.vx * dt; a.y += a.vy * dt;
        if (a.y <= 0 && a.vy < 0) { a.y = 0; a.state = 'walk'; a.stun = 0.9; }
        continue;
      }
      const slowMul = a.slow > 0 ? 1 - STATS.beijinho.slow : 1;
      if (a.slow > 0) a.slow -= dt;
      if (a.stun > 0) { a.stun -= dt; continue; }
      const base = ANTS[a.kind].speed * (a.angry ? 1.35 : 1);
      switch (a.state) {
        case 'dig':
          a.x -= base * dt;
          if (a.x <= -0.35) { a.state = 'emerge'; a.t = 0; a.x = -0.35; this.events.push({ e: 'emerge', a }); }
          break;
        case 'emerge':
          if (a.t > 0.9) { a.state = 'walk'; }
          break;
        case 'walk': {
          // doce na frente?
          let target: SweetE | null = null;
          for (const s of this.sweets) {
            if (s.row !== a.row || (s.state !== 'idle' && s.state !== 'lifting') || s.id === a.skip) continue;
            if (a.x > s.x && a.x - s.x < 0.55) { target = s; break; }
          }
          const front = this.frontAnt(a);
          if (!target && front && front.state === 'grab' && front.grab && front.grab.grabbers.length < this.weight(front.grab)) target = front.grab;
          if (target) {
            if (target.state === 'idle' && target.grabbers.length < this.weight(target)) {
              a.state = 'grab';
              a.grab = target;
              a.slot = target.grabbers.length;
              target.grabbers.push(a);
              this.events.push({ e: 'grab', a, s: target });
              if (target.grabbers.length >= this.weight(target)) { target.state = 'lifting'; target.liftT = 0; }
              if (target.type === 'paoDeMel' && target.grabbers.length === 1) this.events.push({ e: 'grab', a, s: target });
            }
          } else if (!front) {
            a.x -= base * slowMul * dt;
          }
          if (a.x <= CAKE_X) { a.state = 'steal'; a.t = 0; }
          break;
        }
        case 'grab': {
          const s = a.grab;
          if (!s || s.state === 'gone' || s.state === 'return' || s.state === 'fall') { a.grab = null; a.state = 'walk'; break; }
          // sozinha, sem levar tiro e sem ajuda chegando: contorna o doce e segue para o bolo
          if (s.state === 'idle' && s.grabbers.length < this.weight(s)) {
            a.wait += dt;
            const help = this.ants.some((b) => b !== a && b.row === a.row && b.x > a.x && (b.state === 'walk' || b.state === 'dig') && b.x < EXIT_X);
            if (a.wait > 6 && this.time - a.lastHit > 4 && !help) {
              s.grabbers = s.grabbers.filter((g) => g !== a);
              a.grab = null; a.skip = s.id; a.wait = 0; a.state = 'walk'; a.x = s.x - 0.05;
              break;
            }
          } else a.wait = 0;
          const tx = s.x + 0.42 + (a.slot ? 0.1 : 0);
          a.x += (tx - a.x) * Math.min(1, dt * 6);
          a.z = a.row + [0, -0.24, 0.24, -0.12, 0.12][a.slot % 5];
          break;
        }
        case 'carry': {
          const s = a.grab;
          if (!s) { a.state = 'walk'; break; }
          const sticky = s.type === 'paoDeMel' && this.tier('paoDeMel') >= 3 ? 0.55 : 1;
          a.x += STATS.carrySpeed * slowMul * sticky * dt;
          break;
        }
        case 'steal': {
          if (a.t > 0.6) {
            const sl = this.slices.find((x) => x.state === 'home');
            if (!sl) { a.state = 'walk'; a.x = CAKE_X + 0.01; break; }
            sl.state = 'carried';
            sl.carrier = a;
            a.slice = sl;
            a.state = 'carrySlice';
            this.stats.thefts++;
            this.events.push({ e: 'sliceStolen', slice: sl, a });
          }
          break;
        }
        case 'carrySlice': {
          a.x += STATS.carrySpeed * 1.15 * slowMul * dt;
          a.z += (a.row + 0.42 - a.z) * Math.min(1, dt * 2);
          const sl = a.slice!;
          sl.x = a.x; sl.z = a.z; sl.y = 0.5;
          if (a.x > EXIT_X) {
            sl.state = 'lost'; sl.carrier = null; a.slice = null; a.state = 'gone';
            this.events.push({ e: 'sliceLost', slice: sl });
          }
          break;
        }
        case 'boss':
          this.updateBoss(a, dt);
          break;
      }
      if (a.state === 'walk' || a.state === 'dig') a.z += (a.row - a.z) * Math.min(1, dt * 3);
    }
  }

  private updateBoss(a: AntE, dt: number) {
    a.bossT += dt;
    a.slamCd -= dt;
    a.whistleCd -= dt;
    if (!a.angry && a.hp < a.maxHp * 0.5) { a.angry = true; this.events.push({ e: 'bossAngry', a }); }
    const speed = ANTS.sargento.speed * (a.angry ? 1.35 : 1) * (a.slow > 0 ? 0.6 : 1);
    switch (a.bossPhase) {
      case 'stunned':
        a.shield = false;
        if (a.bossT > 2.6) { a.bossPhase = 'walk'; a.bossT = 0; a.shield = true; }
        return;
      case 'raise':
        a.shield = false;
        if (a.bossT > 1.7) {
          a.bossPhase = 'slam'; a.bossT = 0;
          this.events.push({ e: 'bossSlam', a });
          for (const s of this.sweets) if (s.state === 'idle' && Math.abs(s.row - a.row) <= 1 && s.x < a.x + 0.5 && s.x > a.x - 3) { s.dizzy = 3.2; this.events.push({ e: 'dizzy', s }); }
        }
        return;
      case 'slam':
        if (a.bossT > 0.8) { a.bossPhase = 'walk'; a.bossT = 0; a.shield = true; a.slamCd = a.angry ? 7 : 9.5; }
        return;
      case 'whistle':
        if (a.bossT > 1.2) {
          const rows = this.level.rows;
          const n = a.angry ? 3 : 2;
          for (let i = 0; i < n; i++) this.spawnAnt(this.rng.next() < 0.3 ? 'tampinha' : 'operaria', rows[this.rng.int(rows.length)], SPAWN_X + i * 0.3);
          a.bossPhase = 'walk'; a.bossT = 0; a.whistleCd = a.angry ? 11 : 15;
        }
        return;
      case 'flick': {
        const s = a.grab;
        if (!s || s.state !== 'idle') { a.grab = null; a.bossPhase = 'walk'; a.bossT = 0; return; }
        if (a.bossT > (s.type === 'paoDeMel' ? 6 : 3.2)) {
          this.events.push({ e: 'bossFlick', a, s });
          this.stats.lostSweets++;
          this.removeSweet(s);
          a.grab = null; a.bossPhase = 'walk'; a.bossT = 0;
        }
        return;
      }
      case 'walk': {
        if (a.slamCd <= 0) { a.bossPhase = 'raise'; a.bossT = 0; this.events.push({ e: 'bossRaise', a }); return; }
        if (a.whistleCd <= 0) { a.bossPhase = 'whistle'; a.bossT = 0; this.events.push({ e: 'bossWhistle', a }); return; }
        for (const s of this.sweets) {
          if (s.state !== 'idle' || Math.abs(s.row - a.row) > 0) continue;
          if (a.x > s.x && a.x - s.x < 0.75) { a.bossPhase = 'flick'; a.bossT = 0; a.grab = s; s.scared = 3; return; }
        }
        a.x -= speed * dt;
        if (a.x <= CAKE_X + 0.2) {
          for (const sl of this.slices) sl.state = 'lost';
          this.lose();
        }
      }
    }
  }

  private updateShots(dt: number) {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const sh = this.shots[i];
      sh.x += (sh.kind === 'coco' ? STATS.beijinho.shotSpeed : STATS.cupcake.shotSpeed) * dt;
      let gone = sh.x > EXIT_X + 0.4;
      for (const a of this.ants) {
        if (gone) break;
        if (a.row !== sh.row || !this.targetable(a) || sh.hit.has(a.id) || Math.abs(a.x - sh.x) > 0.3) continue;
        if (a.kind === 'sargento') { sh.hit.add(a.id); sh.pierce = 0; }
        sh.hit.add(a.id);
        this.events.push({ e: 'shotHit', shot: sh, a });
        this.damage(a, sh.dmg);
        if (sh.slow) a.slow = Math.max(a.slow, STATS.beijinho.slowTime);
        sh.pierce--;
        if (sh.pierce <= 0) gone = true;
      }
      if (gone) this.shots.splice(i, 1);
    }
  }

  private updateCubes(dt: number) {
    for (let i = this.cubes.length - 1; i >= 0; i--) {
      const c = this.cubes[i];
      c.t += dt;
      if (c.state === 'fall') {
        const dur = c.src === 'sky' ? 2.4 : 0.6;
        const u = Math.min(1, c.t / dur);
        c.y = c.src === 'sky' ? c.fromY * (1 - u) + 0.18 * u : 0.18 + Math.sin(u * Math.PI) * 0.6;
        if (c.src !== 'sky') c.x += dt * 0.35;
        if (u >= 1) { c.state = 'rest'; c.t = 0; c.y = 0.18; }
      } else if (c.state === 'rest') {
        if (this.auto && c.t > 1.0) this.collect(c);
        else if (c.t > STATS.cubeLife) { c.state = 'done'; this.events.push({ e: 'cubeGone', c }); }
      } else if (c.state === 'fly') {
        if (c.t > 0.8) c.state = 'done';
      }
      if (c.state === 'done') this.cubes.splice(i, 1);
    }
  }

  private updateSlices(dt: number) {
    for (const sl of this.slices) {
      if (sl.state === 'return') {
        sl.t += dt;
        if (sl.t > 1.0) { sl.state = 'home'; sl.t = 0; this.events.push({ e: 'sliceHome', slice: sl }); }
      }
    }
  }

  private win() {
    if (this.state !== 'play') return;
    this.state = 'won';
    this.events.push({ e: 'won' });
  }
  private lose() {
    if (this.state !== 'play') return;
    this.state = 'lost';
    this.events.push({ e: 'lost' });
  }

  /** estrelas: 1 vencer, +1 bolo inteiro, +1 objetivo */
  result() {
    const whole = this.slicesLeft() === STATS.sliceCount;
    const o = this.level.objective.id;
    const st = this.stats;
    const obj =
      o === 'noTheft' ? st.thefts === 0 :
      o === 'algodoes3' ? st.maxAlgodao >= 3 :
      o === 'noLoss' ? st.lostSweets === 0 :
      o === 'roll3' ? st.bestRoll >= 3 :
      o === 'weddings2' ? st.weddings >= 2 :
      o === 'brigBoss3' ? st.brigBoss >= 3 : false;
    const stars = this.state === 'won' ? 1 + (whole ? 1 : 0) + (obj ? 1 : 0) : 0;
    return { stars, whole, obj };
  }
}
