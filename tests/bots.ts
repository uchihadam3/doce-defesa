/** Robôs que jogam a batalha sem tela, para medir a dificuldade. */
import { Battle } from '../src/sim/battle';
import { LEVELS, SWEETS, type LevelDef, type SweetId } from '../src/data/defs';

export type Skill = 'otimo' | 'bom' | 'medio' | 'ruim';
const PROFILE: Record<Skill, { collect: number; react: number; think: number; walls: boolean; smart: boolean }> = {
  otimo: { collect: 1, react: 0.4, think: 0.4, walls: true, smart: true },
  bom: { collect: 0.92, react: 1.2, think: 1.2, walls: true, smart: true },
  medio: { collect: 0.75, react: 2.5, think: 2.5, walls: true, smart: false },
  ruim: { collect: 0.45, react: 4, think: 5, walls: false, smart: false },
};

export function play(level: LevelDef, skill: Skill, seed = 1, tiers = {}) {
  const P = PROFILE[skill];
  const loadout = pickLoadout(level);
  const b = new Battle({ level, loadout, seed, power: level.world > 1 || level.index >= 4 ? 1 : 0, powerKind: level.power ?? 'granulado', tiers });
  const dt = 1 / 30;
  let think = 0;
  const seen = new Set<number>();
  const decided = new Map<number, boolean>();
  let rnd = seed * 9301 + 49297;
  const r = () => ((rnd = (rnd * 9301 + 49297) % 233280) / 233280);
  const rows = level.rows;
  while (b.state === 'play' && b.time < 600) {
    // pegar torrões
    for (const c of b.cubes) {
      if (c.state !== 'rest' && c.state !== 'fall') continue;
      if (!decided.has(c.id)) decided.set(c.id, r() < P.collect);
      if (decided.get(c.id) && (c.state === 'rest' ? c.t > P.react * 0.5 : c.t > P.react + 0.6)) b.collect(c);
    }
    think -= dt;
    if (think <= 0) {
      think = P.think;
      decide(b, P, rows, r);
    }
    if (b.powerReady() && P.smart && b.powerKind === 'tamandua') {
      let best = -1, br = 0;
      for (const rr of rows) { const n = b.ants.filter((a) => a.row === rr && a.state !== 'dead' && a.state !== 'gone').length + (b.boss && b.boss.row === rr && b.boss.state !== 'dead' ? 4 : 0); if (n > best) { best = n; br = rr; } }
      if (best >= 3) b.usePower(br, 4);
    } else if (b.powerReady() && P.smart) {
      // poder onde tem mais formigas
      let best = -1, br = 0, bc = 0;
      for (const rr of rows) for (let c = 1; c < 8; c++) { const n = b.ants.filter((a) => a.state !== 'dead' && a.state !== 'gone' && Math.abs(a.row - rr) <= 1 && Math.abs(a.x - c) <= 1.5).length; if (n > best) { best = n; br = rr; bc = c; } }
      if (best >= 3) b.usePower(br, bc);
    }
    b.update(dt);
    b.events.length = 0;
    for (const a of b.ants) seen.add(a.id);
  }
  return { state: b.state, time: Math.round(b.time), slices: b.slicesLeft(), ...b.result(), stats: b.stats, sugar: b.sugar };
}

function decide(b: Battle, P: { walls: boolean; smart: boolean }, rows: number[], r: () => number) {
  const has = (id: SweetId) => b.cards.some((c) => c.id === id);
  const can = (id: SweetId, row: number, col: number) => b.canPlace(id, row, col);
  const threat = (row: number) => b.ants.filter((a) => a.row === row && a.state !== 'dead' && a.state !== 'gone').length;
  const count = (id: SweetId, row?: number) => b.sweets.filter((s) => s.type === id && s.state !== 'gone' && (row == null || s.row === row)).length;
  const order = [...rows].sort((x, y) => threat(y) - threat(x));
  // 1) geradores
  if (has('algodao') && count('algodao') < Math.min(rows.length + (rows.length > 3 ? 2 : 1), 7) && b.time < 200) {
    for (const row of order) for (const col of [0, 1]) if (can('algodao', row, col) === 'ok') { if (col === 1 && count('algodao', row) >= 1 && count('algodao') < rows.length) continue; b.place('algodao', row, col); return; }
  }
  // 2) emergência: faixa ameaçada sem atirador
  for (const row of order) {
    if (threat(row) && count('cupcake', row) === 0) for (const col of [1, 2, 0, 3]) if (can('cupcake', row, col) === 'ok') { b.place('cupcake', row, col); return; }
  }
  // 3) brigadeiro na faixa mais cheia
  if (has('brigadeiro') && P.smart) {
    const row = order[0];
    if (threat(row) >= 2 && count('brigadeiro', row) === 0) for (const col of [4, 3, 5]) if (can('brigadeiro', row, col) === 'ok') { b.place('brigadeiro', row, col); return; }
  }
  // 3b) casamento
  if (has('beijinho') && P.smart) for (const s of b.sweets) if (s.type === 'brigadeiro' && s.state === 'idle' && can('beijinho', s.row, s.col) === 'wed' && b.sugar >= 200) { b.place('beijinho', s.row, s.col); return; }
  // 4) muralhas
  if (P.walls && has('paoDeMel')) for (const row of order) if (count('paoDeMel', row) === 0 && (threat(row) || b.time > 40)) for (const col of [5, 6]) if (can('paoDeMel', row, col) === 'ok') { b.place('paoDeMel', row, col); return; }
  // 4b) mundo 2: pipoqueiras contra folhas, limão nas curvas, jujuba e paçoca na frente
  const hasLeaf = b.ants.some((a) => a.kind === 'sauva' && a.cap > 0) || b.level.newAnts.includes('sauva') || b.level.world >= 2;
  if (has('pipoqueira') && hasLeaf) for (const row of order) if (count('pipoqueira', row) === 0 && (threat(row) || b.time > 30)) for (const col of [1, 2, 3]) if (can('pipoqueira', row, col) === 'ok') { b.place('pipoqueira', row, col); return; }
  if (has('jujuba') && P.smart) for (const row of order) if (count('jujuba', row) === 0 && threat(row) >= 2) for (const col of [6, 5]) if (can('jujuba', row, col) === 'ok') { b.place('jujuba', row, col); return; }
  if (has('pacoca') && P.smart) {
    for (const s of b.sweets) if (s.type === 'brigadeiro' && s.state === 'idle' && can('pacoca', s.row, s.col) === 'wed' && b.sugar >= 175) { b.place('pacoca', s.row, s.col); return; }
    for (const row of order) if (count('pacoca', row) === 0 && threat(row)) for (const col of [4, 3]) if (can('pacoca', row, col) === 'ok') { b.place('pacoca', row, col); return; }
  }
  if (has('limao') && P.smart && b.level.turns) for (const row of order) if (count('limao', row) === 0 && threat(row) >= 2 && rows.length > 1) for (const col of [7]) if (can('limao', row, col) === 'ok' && row !== 2) { b.place('limao', row, col); return; }
  // 5) mais atiradores
  const want = rows.length === 1 ? 4 : 3;
  for (const row of order) if (count('cupcake', row) < want) for (const col of [1, 2, 3, 4]) if (can('cupcake', row, col) === 'ok') { b.place('cupcake', row, col); return; }
  if (has('beijinho')) for (const row of order) if (count('beijinho', row) === 0 && threat(row)) for (const col of [3, 4, 2]) if (can('beijinho', row, col) === 'ok') { b.place('beijinho', row, col); return; }
  void r; void SWEETS;
}

function pickLoadout(level: LevelDef): SweetId[] {
  const pref: SweetId[] = ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'pipoqueira', 'pacoca', 'jujuba', 'beijinho', 'limao'];
  return pref.filter((x) => level.cards.includes(x)).slice(0, 6);
}
export { LEVELS };
