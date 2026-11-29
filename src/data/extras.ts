/**
 * As coisas extras do jogo: o Modo Infinito (ondas sem fim, cada vez mais difíceis) e o Desafio do
 * Dia (uma fase já vencida, sorteada pela data, com uma regra especial). Os dois viram LevelDef
 * comuns e são registrados no LEVEL_BY_ID (mas não entram no mapa nem na sequência de fases).
 */
import { CARD_ORDER, LEVEL_BY_ID, LEVELS, type AntKind, type LevelDef, type Spawn, type Step, type SweetId } from './defs';

const POOL: [number, AntKind[]][] = [
  [0, ['operaria', 'tampinha', 'batedora', 'soldado', 'sauva', 'grilo']],
  [5, ['vespa', 'correicao', 'besouro', 'joaninha', 'mineira', 'tatu']],
  [12, ['guarda', 'cavadora', 'alada', 'caracol', 'cupim', 'pedreira', 'pulga']],
  [20, ['robo', 'chicleteira', 'empilhadeira', 'minhoca', 'morcego', 'rinoceronte', 'ieti']],
  [30, ['garcom', 'mosca', 'barata']],
];
const BOSSES: AntKind[] = ['sargento', 'lagarta', 'escorpiao', 'centopeia', 'rainha', 'gafanhoto', 'toupeira', 'escaravelho'];
export const ENDLESS_WAVES = 60;

function rng(seed: number) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/** o Modo Infinito: 60 ondas (ninguém chega lá...), um chefão a cada 10 */
function buildEndless(): LevelDef {
  const r = rng(4242);
  const steps: Step[] = [];
  for (let n = 0; n < ENDLESS_WAVES; n++) {
    const pool = POOL.filter(([w]) => n >= w).flatMap(([, k]) => k);
    const groups = Math.min(12, 3 + Math.floor(n * 0.6));
    const spawns: Spawn[] = [];
    if (n % 10 === 9) spawns.push({ t: 0, kind: BOSSES[Math.floor(n / 10) % BOSSES.length], row: 2, n: 1 });
    for (let k = 0; k < groups; k++) {
      const kind = pool[Math.floor(r() * pool.length)];
      spawns.push({ t: k * (n % 10 === 9 ? 6 : 3.5), kind, row: undefined, n: Math.min(5, 1 + Math.floor(r() * (2 + n / 8))) });
    }
    steps.push({ name: `Onda ${n + 1}`, delay: n === 0 ? 24 : 7, spawns, final: n === ENDLESS_WAVES - 1 });
  }
  return {
    id: 'inf', world: 8, index: 0, name: 'Modo Infinito', rows: [0, 1, 2, 3, 4], cards: [...CARD_ORDER], startSugar: 300, sky: true,
    newAnts: [], spatula: true, power: 'arroz', coins: 0, endless: true,
    objective: { id: 'noTheft', text: 'Aguente o máximo de ondas que conseguir!' },
    steps,
  };
}
export const ENDLESS: LevelDef = buildEndless();
LEVEL_BY_ID.set(ENDLESS.id, ENDLESS);

// ───────────────────────── Desafio do Dia ─────────────────────────
export interface DailyRule { id: string; name: string; text: string }
export const DAILY_RULES: DailyRule[] = [
  { id: 'poucas', name: 'Só quatro receitas', text: 'Hoje o forno só assa 4 receitas. Escolha bem!' },
  { id: 'rapidas', name: 'Formigas apressadas', text: 'As formigas estão 30% mais rápidas (mas você começa com mais açúcar).' },
  { id: 'semCeu', name: 'Sem açúcar do céu', text: 'Não cai açúcar do céu: só os doces fazem torrões (você começa com mais açúcar).' },
  { id: 'poder', name: 'Poder em dobro', text: 'O poder carrega duas vezes mais rápido, mas as formigas são mais fortes.' },
  { id: 'ricas', name: 'Despensa cheia', text: 'Você começa com muito açúcar, mas as formigas estão bem mais fortes.' },
];
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

/** a fase do dia: sorteada entre as fases já vencidas (sem chefões), com uma regra especial */
export function dailyLevel(won: string[], key = dayKey()): { level: LevelDef; rule: DailyRule; base: LevelDef } | null {
  const pool = LEVELS.filter((l) => won.includes(l.id) && !l.boss && l.index >= 2 && !l.tutorial?.startsWith('basics'));
  if (!pool.length) return null;
  const h = hash(key);
  const base = pool[h % pool.length];
  const rule = DAILY_RULES[Math.floor(h / 7) % DAILY_RULES.length];
  const r = rng(h);
  const lv: LevelDef = { ...base, id: 'dia', name: `Desafio do Dia · ${base.name}`, daily: key, coins: 300, cine: undefined, outro: undefined, grant: undefined, unlock: undefined, unlock2: undefined, tutorial: undefined, newAnts: [], objective: { id: base.objective.id, text: rule.name + ': ' + rule.text }, mods: { rule: rule.id } };
  lv.unlockTamandua = lv.unlockColher = lv.unlockLua = lv.unlockSol = lv.unlockChuva = lv.unlockTrem = lv.unlockArroz = lv.unlockPower = undefined;
  if (rule.id === 'poucas') {
    const must: SweetId[] = base.cards.includes('algodao') ? ['cupcake', 'algodao'] : ['cupcake'];
    const rest = base.cards.filter((c) => !must.includes(c)).sort(() => r() - 0.5);
    lv.cards = [...must, ...rest].slice(0, 4);
    lv.startSugar = base.startSugar + 50;
  }
  if (rule.id === 'rapidas') { lv.mods = { ...lv.mods, speed: 1.3 }; lv.startSugar = base.startSugar + 100; }
  if (rule.id === 'semCeu') { lv.sky = false; lv.startSugar = base.startSugar + 150; }
  if (rule.id === 'poder') lv.mods = { ...lv.mods, power: 0.5, hp: 1.25 };
  if (rule.id === 'ricas') { lv.startSugar = base.startSugar * 3; lv.mods = { ...lv.mods, hp: 1.5 }; }
  LEVEL_BY_ID.set('dia', lv);
  return { level: lv, rule, base };
}
