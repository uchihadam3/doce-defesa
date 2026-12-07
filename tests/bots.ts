/** Robôs que jogam a batalha sem tela, para medir a dificuldade. */
import { Battle, worldRank } from '../src/sim/battle';
import { ANTS, LEVELS, SWEETS, type LevelDef, type SweetId, type Via } from '../src/data/defs';

export type Skill = 'otimo' | 'bom' | 'medio' | 'ruim';
const PROFILE: Record<Skill, { collect: number; react: number; think: number; walls: boolean; smart: boolean }> = {
  otimo: { collect: 1, react: 0.4, think: 0.4, walls: true, smart: true },
  bom: { collect: 0.92, react: 1.2, think: 1.2, walls: true, smart: true },
  medio: { collect: 0.75, react: 2.5, think: 2.5, walls: true, smart: false },
  ruim: { collect: 0.45, react: 4, think: 5, walls: false, smart: false },
};

/** opts.loadout troca a bandeja; opts.air faz o robô escolher atiradores que alcançam quem voa (para provar que dá) */
export function play(level: LevelDef, skill: Skill, seed = 1, tiers = {}, hard = false, opts: { loadout?: SweetId[]; air?: boolean; wed?: boolean } = {}) {
  const P = { ...PROFILE[skill], air: !!opts.air, wed: !!opts.wed };
  const loadout = opts.loadout ?? pickLoadout(level);
  // como uma pessoa de verdade, os robôs compram os upgrades da loja conforme avançam
  const rank = worldRank(level.world);
  const T = (hard || rank >= 7 ? 3 : rank >= 5 ? 2 : rank >= 3 ? 1 : 0) as 0 | 1 | 2 | 3;
  const up = Object.keys(tiers).length ? tiers : Object.fromEntries(loadout.map((id) => [id, T]));
  const b = new Battle({ level, loadout, seed, power: level.world > 1 || level.index >= 4 ? (hard || rank >= 5 ? 2 : 1) : 0, powerKind: level.power ?? 'granulado', tiers: up, startBonus: hard || rank >= 5 ? 50 : rank >= 3 ? 25 : 0, hard });
  const dt = 1 / 30;
  let think = 0;
  const seen = new Set<number>();
  const decided = new Map<number, boolean>();
  let rnd = seed * 9301 + 49297;
  const r = () => ((rnd = (rnd * 9301 + 49297) % 233280) / 233280);
  const rows = level.rows;
  while (b.state === 'play' && b.time < (level.endless ? 3000 : 600)) {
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
    if (b.powerReady() && P.smart && (b.powerKind === 'lua' || b.powerKind === 'sol' || b.powerKind === 'chuva' || b.powerKind === 'arroz')) {
      const n = b.ants.filter((a) => a.state !== 'dead' && a.state !== 'gone' && a.x < 7).length;
      if (n >= 6 || (b.boss && b.boss.state !== 'dead' && b.boss.x < 5)) b.usePower(0, 0);
    } else if (b.powerReady() && P.smart && b.powerKind === 'colher') {
      const n = b.ants.filter((a) => a.state !== 'dead' && a.state !== 'gone' && a.state !== 'fly' && a.x < 6).length;
      if (n >= 6 || (b.boss && b.boss.state !== 'dead' && b.boss.x < 5)) b.usePower(0, 0);
    } else if (b.powerReady() && P.smart && (b.powerKind === 'tamandua' || b.powerKind === 'trem')) {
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
  return { left: b.ants.filter((a) => a.state !== 'dead' && a.state !== 'gone').map((a) => `${a.kind}@${a.x.toFixed(1)} r${a.row} ${a.state} hp${a.hp.toFixed(0)} stun${a.stun.toFixed(1)} slow${a.slow.toFixed(1)} hyp${(a.hypno ?? 0).toFixed(1)} zzz${(a.zzz ?? 0).toFixed(1)}`), sw: b.sweets.filter((x) => x.state !== 'gone').map((x) => `${x.type}${x.row},${x.col}`).join(' '), state: b.state, time: Math.round(b.time), slices: b.slicesLeft(), ...b.result(), stats: b.stats, sugar: b.sugar };
}

const AIR = new Set<SweetId>(['churros', 'pudim', 'estrela', 'pipoqueira']);
function decide(b: Battle, P: { walls: boolean; smart: boolean; air?: boolean; wed?: boolean }, rows: number[], r: () => number) {
  const has = (id: SweetId) => b.cards.some((c) => c.id === id);
  // na calda: primeiro a boia, depois o doce em cima dela
  const raw = (id: SweetId, row: number, col: number) => b.canPlace(id, row, col);
  const cost = (id: SweetId) => b.cards.find((c) => c.id === id)?.cost ?? 999;
  const holes = b.level.holes ?? [];
  const isHole = (row: number, col: number) => holes.some(([r, c]) => r === row && c === col);
  const heavy = (id: SweetId) => SWEETS[id].weight >= 3;
  const can = (id: SweetId, row: number, col: number) => {
    if (P.smart && isHole(row, col) && !heavy(id) && raw(id, row, col) === 'ok') return 'busy';
    const c = raw(id, row, col);
    if (c === 'boia') return 'ok';
    if (c === 'water' && raw('rosquinha', row, col) === 'ok' && b.sugar >= cost('rosquinha') + (P.smart ? cost(id) : 0)) return 'ok';
    return c;
  };
  // modo casamenteiro (só para provar que os objetivos de casamento dão): casa o que puder, com folga de açúcar
  if (P.wed && b.time > 20 && b.stats.weddings < 3) for (const c of b.cards) for (const s of b.sweets) if (s.state === 'idle' && can(c.id, s.row, s.col) === 'wed' && b.sugar >= c.cost + 75) { b.place(c.id, s.row, s.col); return; }
  const place0 = b.place.bind(b);
  b.place = (id: SweetId, row: number, col: number) => (raw(id, row, col) === 'water' ? place0('rosquinha', row, col) : place0(id, row, col));
  const threat = (row: number) => b.ants.filter((a) => a.row === row && a.state !== 'dead' && a.state !== 'gone').length;
  const count = (id: SweetId, row?: number) => b.sweets.filter((s) => s.type === id && s.state !== 'gone' && (row == null || s.row === row)).length;
  const order = [...rows].sort((x, y) => threat(y) - threat(x));
  // 1) geradores
  if (has('algodao') && count('algodao') < Math.min(rows.length + (rows.length > 3 ? 2 : 1), 7) && b.time < 200) {
    for (const row of order) for (const col of [0, 1]) if (can('algodao', row, col) === 'ok') { if (col === 1 && count('algodao', row) >= 1 && count('algodao') < rows.length) continue; b.place('algodao', row, col); return; }
  }
  // 1b) noite: velas para enxergar (quem joga mal esquece)
  if (b.level.night && has('vela') && P.walls) {
    const cols = P.smart ? [3, 6] : [3];
    const lightNear = (row: number, col: number) => b.sweets.some((x) => x.row === row && (x.type === 'vela' || x.type === 'cupcakeVela') && x.state !== 'gone' && Math.abs(x.col - col) <= 1);
    for (const row of order) if (threat(row) || b.time > 12) for (const col of cols) if (!lightNear(row, col)) for (const c of [col, col - 1, col + 1]) if (can('vela', row, c) === 'ok') { b.place('vela', row, c); return; }
  }
  // 1c) gelo: Chocolate Quente para a nevasca não congelar tudo
  if (b.level.blizzard && has('chocolateQuente') && P.walls) {
    const spots: [number, number][] = P.smart ? [[1, 2], [3, 2], [1, 5], [3, 5]] : [[2, 2]];
    for (const [row, col] of spots) if (b.level.rows.includes(row) && (b.time > 10 || threat(row)) && !b.sweets.some((x) => (x.type === 'chocolateQuente' || x.type === 'chocMarsh') && x.state !== 'gone' && x.row === row && Math.abs(x.col - col) <= 1)) for (const c of [col, col - 1, col + 1]) if (can('chocolateQuente', row, c) === 'ok') { b.place('chocolateQuente', row, c); return; }
  }
  // 1d) vulcão: Guarda-Chuvas cobrindo o tabuleiro
  if (b.level.volcano && has('guardaChuva') && P.walls) {
    const spots: [number, number][] = P.smart ? [[1, 2], [3, 2], [1, 5], [3, 5]] : [[2, 2]];
    for (const [row, col] of spots) if (b.level.rows.includes(row) && (b.time > 8 || threat(row)) && !b.sweets.some((x) => x.type === 'guardaChuva' && x.state !== 'gone' && x.row === row && Math.abs(x.col - col) <= 1)) for (const c of [col, col - 1, col + 1]) if (can('guardaChuva', row, c) === 'ok') { b.place('guardaChuva', row, c); return; }
  }
  // 1e) vila: Wafer em cima dos bueiros
  if (holes.length && has('wafer') && P.walls) {
    const list = P.smart ? holes : holes.slice(0, 1);
    for (const [row, col] of list) if (b.level.rows.includes(row) && (b.time > 6 || threat(row)) && can('wafer', row, col) === 'ok') { b.place('wafer', row, col); return; }
  }
  // 2) emergência: faixa ameaçada sem atirador
  for (const row of order) {
    if (threat(row) && count('cupcake', row) === 0) for (const col of [1, 2, 0, 3]) if (can('cupcake', row, col) === 'ok') { b.place('cupcake', row, col); return; }
  }
  // 2b) vespa no ar: churros (ou pipoqueira) na faixa dela — guarda açúcar se precisar
  if (P.smart) for (const a of b.ants) if (a.state === 'fly' && count('churros', a.row) + count('churrosChoc', a.row) + count('pipoqueira', a.row) === 0) {
    const id: SweetId = has('churros') ? 'churros' : 'pipoqueira';
    if (!has(id)) break;
    for (const col of [1, 2, 0, 3]) { const c = can(id, a.row, col); if (c === 'ok') { b.place(id, a.row, col); return; } if (c === 'sugar') return; }
  }
  // 2c) chefe: concentra fogo na faixa dele (e nas vizinhas, para a pipoca)
  const boss = b.boss && b.boss.state !== 'dead' ? b.boss : null;
  const bossRow = boss?.row ?? (b.level.boss && b.level.world >= 3 && b.stepIndex >= b.level.steps.length - 2 ? b.level.steps.at(-1)!.spawns.find((x) => x.kind === b.level.boss)?.row : undefined);
  if (bossRow != null && P.smart) {
    if (boss && has('brigadeiro') && count('brigadeiro', bossRow) === 0) for (const col of [3, 4, 2]) { const c = can('brigadeiro', bossRow, col); if (c === 'ok') { b.place('brigadeiro', bossRow, col); return; } if (c === 'sugar') return; }
    if (has('churros') && count('churros', bossRow) + count('churrosChoc', bossRow) < 2) for (const col of [0, 1, 2]) { const c = can('churros', bossRow, col); if (c === 'ok') { b.place('churros', bossRow, col); return; } if (c === 'sugar') return; }
    for (const rr of [bossRow, bossRow - 1, bossRow + 1]) if (rows.includes(rr) && has('pipoqueira') && count('pipoqueira', rr) < (rr === bossRow ? 2 : 1)) for (const col of [1, 2, 3, 0]) if (can('pipoqueira', rr, col) === 'ok') { b.place('pipoqueira', rr, col); return; }
    if (has('paoDeMel') && count('paoDeMel', bossRow) === 0) for (const col of [6, 5]) if (can('paoDeMel', bossRow, col) === 'ok') { b.place('paoDeMel', bossRow, col); return; }
  }
  // 4h) formigueiro: Olho de Sogra vigiando as saídas dos túneis, Cajuzinho, Camafeu e Pão de Ló
  if (b.level.tunnels && has('olhoSogra') && P.walls) {
    const exits = b.level.tunnels.map(([, , tr, tc]) => [tr, tc] as [number, number]);
    const list = P.smart ? exits : exits.slice(0, 1);
    for (const [row, col] of list) if (b.level.rows.includes(row) && !b.sweets.some((x) => x.type === 'olhoSogra' && x.state !== 'gone' && Math.abs(x.row - row) <= 1 && col - x.col >= 0 && col - x.col <= 3)) for (const c of [col - 1, col - 2, col - 3]) if (c >= 0 && can('olhoSogra', row, c) === 'ok') { b.place('olhoSogra', row, c); return; }
  }
  if (b.level.world === 81 && P.smart) {
    const K = b.boss && b.boss.state !== 'dead' ? b.boss : null;
    if (K) for (const it of ['pave', 'rapadura'] as SweetId[]) if (has(it) && count(it, K.row) === 0) for (const col of [Math.min(7, Math.floor(K.x) - 1), Math.min(6, Math.floor(K.x) - 2)]) if (col >= 1 && can(it, K.row, col) === 'ok') { b.place(it, K.row, col); return; }
    if (has('sonho') && count('sonho') < 3 && b.time < 150) for (const row of order) for (const col of [0, 1]) if (can('sonho', row, col) === 'ok') { b.place('sonho', row, col); return; }
    if (has('trufa')) for (const row of order) if (count('trufa', row) === 0 && (threat(row) || b.time > 40)) for (const col of [2, 1, 3]) if (can('trufa', row, col) === 'ok') { b.place('trufa', row, col); return; }
    if (has('balaDeCoco')) for (const row of order) if (count('balaDeCoco', row) === 0 && threat(row) >= 2) for (const col of [1, 2, 3]) if (can('balaDeCoco', row, col) === 'ok') { b.place('balaDeCoco', row, col); return; }
    if (has('manjar')) for (const row of order) if (count('manjar', row) === 0 && threat(row) >= 2) for (const col of [3, 4]) if (can('manjar', row, col) === 'ok') { b.place('manjar', row, col); return; }
    if (has('pave')) for (const row of order) if (count('pave', row) === 0 && threat(row) >= 2) for (const col of [6, 5]) if (can('pave', row, col) === 'ok') { b.place('pave', row, col); return; }
  }
  if (b.level.world === 51 && P.smart) {
    if (has('pamonha') && count('pamonha') < 3 && b.time < 150) for (const row of order) for (const col of [0, 1]) if (can('pamonha', row, col) === 'ok') { b.place('pamonha', row, col); return; }
    if (has('balaDeCoco')) for (const row of order) if (count('balaDeCoco', row) === 0 && (threat(row) || b.time > 40)) for (const col of [2, 1, 3]) if (can('balaDeCoco', row, col) === 'ok') { b.place('balaDeCoco', row, col); return; }
    if (has('pudim')) for (const row of order) if (count('pudim', row) === 0 && threat(row) >= 2 && count('pudim') < 3) for (const col of [1, 2, 0]) if (can('pudim', row, col) === 'ok') { b.place('pudim', row, col); return; }
    if (has('rapadura')) for (const row of order) if (count('rapadura', row) === 0 && threat(row) >= 2) for (const col of [6, 5]) if (can('rapadura', row, col) === 'ok') { b.place('rapadura', row, col); return; }
    if (has('quebraQueixo')) for (const row of order) if (count('quebraQueixo', row) === 0 && threat(row) >= 2) for (const col of [5, 4]) if (can('quebraQueixo', row, col) === 'ok') { b.place('quebraQueixo', row, col); return; }
  }
  if (b.level.world === 21 && P.smart) {
    if (has('cajuzinho') && count('cajuzinho') < 4 && b.time < 150) for (const row of order) for (const col of [0, 1]) if (can('cajuzinho', row, col) === 'ok') { b.place('cajuzinho', row, col); return; }
    if (has('confete')) for (const row of order) if (count('confete', row) === 0 && (threat(row) || b.time > 40)) for (const col of [2, 1, 3]) if (can('confete', row, col) === 'ok') { b.place('confete', row, col); return; }
    if (has('pudim')) for (const row of order) if (count('pudim', row) === 0 && threat(row) >= 2 && count('pudim') < 3) for (const col of [1, 2, 0]) if (can('pudim', row, col) === 'ok') { b.place('pudim', row, col); return; }
    if (has('chiclete')) for (const row of order) if (count('chiclete', row) === 0 && threat(row) >= 2) for (const col of [3, 4]) if (can('chiclete', row, col) === 'ok') { b.place('chiclete', row, col); return; }
    if (has('mariaMole')) for (const row of order) if (count('mariaMole', row) === 0 && threat(row) >= 2) for (const col of [6, 5]) if (can('mariaMole', row, col) === 'ok') { b.place('mariaMole', row, col); return; }
  }
  if (b.level.world === 8 && P.smart) {
    if (has('cajuzinho') && count('cajuzinho') < 4 && b.time < 150) for (const row of order) for (const col of [0, 1]) if (can('cajuzinho', row, col) === 'ok') { b.place('cajuzinho', row, col); return; }
    if (has('camafeu')) for (const row of order) if (count('camafeu', row) + count('camafeuGlace', row) === 0 && (threat(row) || b.time > 40)) for (const col of [2, 1, 3]) { const c = can('camafeu', row, col); if (c === 'ok') { b.place('camafeu', row, col); return; } }
    if (has('paoDeLo')) for (const row of order) if (count('paoDeLo', row) === 0 && threat(row) >= 2) for (const col of [6, 5]) if (can('paoDeLo', row, col) === 'ok') { b.place('paoDeLo', row, col); return; }
  }
  // 4g) vila: Biscoito da Sorte, Gengibre (o disco passa por cima dos muros) e Macaron na frente
  if (b.level.world === 7 && P.smart) {
    if (has('biscoitoSorte') && count('biscoitoSorte') < 2 && b.time < 150) for (const row of order) for (const col of [0, 1]) if (can('biscoitoSorte', row, col) === 'ok') { b.place('biscoitoSorte', row, col); return; }
    if (has('gengibre')) for (const row of order) if (count('gengibre', row) + count('gengibreGlace', row) === 0 && (threat(row) || b.time > 40)) for (const col of [3, 2, 4]) { const c = can('gengibre', row, col); if (c === 'ok') { b.place('gengibre', row, col); return; } }
    if (has('macaron')) for (const row of order) if (count('macaron', row) === 0 && threat(row) >= 2) for (const col of [6, 5]) if (can('macaron', row, col) === 'ok') { b.place('macaron', row, col); return; }
  }
  // 4f) vulcão: Quindim (açúcar barato), Bala Picante e Pé de Moleque na frente
  if (b.level.world === 6 && P.smart) {
    if (has('quindim') && count('quindim') < 3 && b.time < 150) for (const row of order) for (const col of [0, 1]) if (can('quindim', row, col) === 'ok') { b.place('quindim', row, col); return; }
    if (has('balaPicante')) for (const row of order) if (count('balaPicante', row) + count('cupcakePimenta', row) === 0 && (threat(row) || b.time > 40)) for (const col of [2, 1, 3]) { const c = can('balaPicante', row, col); if (c === 'ok') { b.place('balaPicante', row, col); return; } }
    if (has('peDeMoleque')) for (const row of order) if (count('peDeMoleque', row) === 0 && threat(row) >= 2) for (const col of [6, 5]) if (can('peDeMoleque', row, col) === 'ok') { b.place('peDeMoleque', row, col); return; }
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
  // 4c) mundo 3: churros contra vespas, doce de leite na frente, bombom onde aperta
  const air = b.ants.filter((a) => a.state === 'fly').length;
  if (has('churros') && (air || b.level.newAnts.includes('vespa') || b.time > 60)) for (const row of order) if (count('churros', row) === 0 && (threat(row) || air) && (P.smart || count('churros') < 2)) for (const col of [1, 2, 0]) if (can('churros', row, col) === 'ok') { b.place('churros', row, col); return; }
  if (has('doceDeLeite') && P.smart) for (const row of order) if (count('doceDeLeite', row) === 0 && threat(row) >= 2) for (const col of [5, 4]) if (can('doceDeLeite', row, col) === 'ok') { b.place('doceDeLeite', row, col); return; }
  if (has('bombom') && P.smart) for (const row of order) if (threat(row) >= 3 && count('bombom', row) === 0) for (const col of [6, 5]) if (can('bombom', row, col) === 'ok') { b.place('bombom', row, col); return; }
  if (has('churros') && P.smart) for (const s of b.sweets) if (s.type === 'brigadeiro' && s.state === 'idle' && can('churros', s.row, s.col) === 'wed' && b.sugar >= 225) { b.place('churros', s.row, s.col); return; }
  // 4d) noite: Bala Estrela (enxerga no escuro), Suspiro e Pirulito na frente
  if (b.level.night && P.smart) {
    if (has('estrela')) for (const row of order) if (count('estrela', row) + count('algodaoEstrela', row) === 0 && (threat(row) || b.time > 40)) for (const col of [2, 1, 3]) { const c = can('estrela', row, col); if (c === 'ok') { b.place('estrela', row, col); return; } }
    if (has('suspiro')) for (const row of order) if (count('suspiro', row) === 0 && threat(row) >= 2) for (const col of [5, 4]) if (can('suspiro', row, col) === 'ok') { b.place('suspiro', row, col); return; }
    if (has('pirulito')) for (const row of order) if (count('pirulito', row) === 0 && threat(row) >= 2) for (const col of [4, 3]) if (can('pirulito', row, col) === 'ok') { b.place('pirulito', row, col); return; }
  }
  // 4e) gelo: Picolé, Casquinha na frente, Napolitano para açúcar
  if (b.level.world === 5 && P.smart) {
    if (has('napolitano') && count('napolitano') < 2 && b.time < 150) for (const row of order) for (const col of [0, 1]) if (can('napolitano', row, col) === 'ok') { b.place('napolitano', row, col); return; }
    if (has('picole')) for (const row of order) if (count('picole', row) + count('picoleCoco', row) === 0 && (threat(row) || b.time > 40)) for (const col of [2, 1, 3]) { const c = can('picole', row, col); if (c === 'ok') { b.place('picole', row, col); return; } }
    if (has('casquinha')) for (const row of order) if (count('casquinha', row) === 0 && threat(row) >= 2) for (const col of [6, 5]) if (can('casquinha', row, col) === 'ok') { b.place('casquinha', row, col); return; }
  }
  // 5) mais atiradores
  // como uma pessoa que pensa: olha quem vem na faixa e escolhe o atirador que eles menos resistem
  // se a fase se arrasta, reforça (como uma pessoa faria)
  const want = (rows.length === 1 ? 4 : 3) + (b.time > 240 ? 2 : 0);
  const fit = (row: number, via: Via, id?: SweetId) => b.ants.filter((a) => a.row === row && a.state !== 'dead' && a.state !== 'gone').reduce((m, a) => m + (P.air && a.state === 'fly' ? (id && AIR.has(id) ? 3 * (ANTS[a.kind].resist?.[via] ?? 1) : 0) : (ANTS[a.kind].resist?.[via] ?? 1) + (via === 'arco' && a.cap > 0 ? 0.6 : 0)), 0);
  // os atiradores que a bandeja tem, cada um com o seu tipo de ataque
  const SHOOT: [SweetId, Via][] = [['cupcake', 'granulado'], ['pipoqueira', 'arco'], ['estrela', 'arco'], ['churros', 'arremesso'], ['picole', 'frio'], ['balaPicante', 'fogo'], ['gengibre', 'arremesso'], ['camafeu', 'arremesso'], ['confete', 'granulado'], ['balaDeCoco', 'arremesso'], ['trufa', 'arremesso'], ...(P.air ? [['pudim', 'arco'] as [SweetId, Via]] : [])];
  const mine = SHOOT.filter(([id]) => has(id));
  const shooters = (row: number) => mine.reduce((m, [id]) => m + count(id, row), 0);
  for (const row of order) if (shooters(row) < want && mine.length) {
    const pickId = P.smart && threat(row) ? mine.slice().sort((x, y) => fit(row, y[1], y[0]) - fit(row, x[1], x[0]))[0][0] : mine[0][0];
    for (const col of [1, 2, 3, 4]) { const c = can(pickId, row, col); if (c === 'ok') { b.place(pickId, row, col); return; } if (c === 'sugar' && pickId !== mine[0][0]) return; }
  }
  if (has('beijinho')) for (const row of order) if (count('beijinho', row) === 0 && threat(row)) for (const col of [3, 4, 2]) if (can('beijinho', row, col) === 'ok') { b.place('beijinho', row, col); return; }
  void r; void SWEETS;
}

function pickLoadout(level: LevelDef): SweetId[] {
  if (level.world === 81) {
    const p81: SweetId[] = ['cupcake', 'algodao', 'trufa', 'sonho', 'manjar', 'pave', 'brigadeiro', 'pipoqueira', 'balaDeCoco', 'rapadura', 'pudim'];
    return p81.filter((x) => level.cards.includes(x)).slice(0, 8);
  }
  if (level.world === 51) {
    const p51: SweetId[] = ['cupcake', 'algodao', 'balaDeCoco', 'pamonha', 'rapadura', 'quebraQueixo', 'brigadeiro', 'pipoqueira', 'pudim', 'confete', 'chiclete', 'paoDeMel'];
    return p51.filter((x) => level.cards.includes(x)).slice(0, 8);
  }
  if (level.world === 21) {
    const p21: SweetId[] = ['cupcake', 'algodao', 'confete', 'chiclete', 'pudim', 'mariaMole', 'brigadeiro', 'cajuzinho', 'paoDeLo', 'camafeu', 'pipoqueira', 'paoDeMel'];
    return p21.filter((x) => level.cards.includes(x)).slice(0, 8);
  }
  if (level.world >= 8) {
    const p8: SweetId[] = ['cupcake', 'algodao', 'olhoSogra', 'camafeu', 'brigadeiro', 'cajuzinho', 'paoDeLo', 'pipoqueira', 'paoDeMel'];
    return p8.filter((x) => level.cards.includes(x)).slice(0, 8);
  }
  if (level.world >= 7) {
    const p7: SweetId[] = ['cupcake', 'algodao', 'wafer', 'gengibre', 'brigadeiro', 'biscoitoSorte', 'macaron', 'pipoqueira', 'paoDeMel'];
    return p7.filter((x) => level.cards.includes(x)).slice(0, 8);
  }
  if (level.world >= 6) {
    const p6: SweetId[] = ['cupcake', 'algodao', 'guardaChuva', 'balaPicante', 'brigadeiro', 'quindim', 'peDeMoleque', 'pipoqueira', 'paoDeMel'];
    return p6.filter((x) => level.cards.includes(x)).slice(0, 8);
  }
  if (level.world >= 5) {
    const p5: SweetId[] = ['cupcake', 'algodao', 'chocolateQuente', 'picole', 'casquinha', 'brigadeiro', 'napolitano', 'paoDeMel', 'pipoqueira'];
    return p5.filter((x) => level.cards.includes(x)).slice(0, 8);
  }
  if (level.world >= 4) {
    const p4: SweetId[] = ['cupcake', 'algodao', 'vela', 'estrela', 'paoDeMel', 'brigadeiro', 'suspiro', 'pirulito', 'churros', 'pipoqueira', 'doceDeLeite'];
    return p4.filter((x) => level.cards.includes(x)).slice(0, 8);
  }
  const pref: SweetId[] = level.world >= 3
    ? (level.boss ? ['cupcake', 'algodao', 'rosquinha', 'churros', 'pipoqueira', 'brigadeiro', 'paoDeMel', 'doceDeLeite'] : ['cupcake', 'algodao', 'rosquinha', 'paoDeMel', 'churros', 'brigadeiro', 'doceDeLeite', 'bombom', 'pipoqueira', 'pacoca'])
    : ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'pipoqueira', 'pacoca', 'jujuba', 'beijinho', 'limao'];
  return pref.filter((x) => level.cards.includes(x) && (x !== 'rosquinha' || level.liquid?.length)).slice(0, level.world >= 3 ? 8 : 6);
}
export { LEVELS };
