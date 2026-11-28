/**
 * Doce Defesa — definições de jogo (doces, bichos, fases, loja).
 * Unidades: posição em casas (coluna 0..8, linha 0..4), tempo em segundos, velocidade em casas/s.
 */

export type SweetId = 'cupcake' | 'algodao' | 'paoDeMel' | 'brigadeiro' | 'beijinho' | 'casadinho';
export type AntKind = 'operaria' | 'tampinha' | 'mineira' | 'sargento';
export type Tier = 0 | 1 | 2 | 3; // 0 = sem treino, 1 bronze, 2 prata, 3 ouro

export interface SweetDef {
  id: SweetId;
  name: string;
  role: 'ataque' | 'açúcar' | 'defesa' | 'controle' | 'especial';
  cost: number;
  bake: number; // tempo de forno (recarga) em s
  weight: number; // quantas formigas para levantar
  desc: string;
  how: string; // dica curta para o cartão
  /** compra/treino na loja */
  tiers: [string, string, string];
  card?: boolean; // aparece no forno (casadinho não: nasce de casamento)
}

export const SWEETS: Record<SweetId, SweetDef> = {
  cupcake: {
    id: 'cupcake', name: 'Cupcake Granulado', role: 'ataque', cost: 100, bake: 6, weight: 2, card: true,
    desc: 'Atira granulado colorido em tudo o que vier pela faixa.',
    how: 'Coloque e ele atira sozinho para a direita.',
    tiers: ['+25% de força', 'Atira 20% mais rápido', 'Ouro: o granulado atravessa e acerta a formiga de trás'],
  },
  algodao: {
    id: 'algodao', name: 'Algodão-Doce', role: 'açúcar', cost: 50, bake: 6, weight: 2, card: true,
    desc: 'Uma nuvem sonhadora que faz torrões de açúcar.',
    how: 'Faz um torrão de açúcar de tempos em tempos. Toque no torrão para pegar.',
    tiers: ['Primeiro torrão sai bem mais cedo', 'Faz torrões 15% mais rápido', 'Ouro: às vezes faz um torrão dourado (vale 50)'],
  },
  paoDeMel: {
    id: 'paoDeMel', name: 'Pão de Mel', role: 'defesa', cost: 50, bake: 20, weight: 3, card: true,
    desc: 'Pesado e teimoso. Precisa de 3 formigas para ser levantado.',
    how: 'Coloque na frente: as formigas param nele.',
    tiers: ['As formigas demoram o dobro para levantá-lo', 'Precisa de 4 formigas', 'Ouro: quem carrega fica grudado e anda devagar'],
  },
  brigadeiro: {
    id: 'brigadeiro', name: 'Brigadeiro', role: 'ataque', cost: 125, bake: 26, weight: 2, card: true,
    desc: 'Cochila no forminho até a formiga chegar perto. Aí rola pela faixa derrubando todo mundo.',
    how: 'Rola quando uma formiga chega perto e explode no fim.',
    tiers: ['Fica pronto 25% mais rápido', 'Derruba 2 formigas a mais', 'Ouro: a explosão deixa uma poça de chocolate que gruda'],
  },
  beijinho: {
    id: 'beijinho', name: 'Beijinho', role: 'controle', cost: 100, bake: 8, weight: 2, card: true,
    desc: 'Joga coco ralado: as formigas escorregam e andam devagar.',
    how: 'Deixa as formigas lentas. Ponha em cima de um Brigadeiro para casar!',
    tiers: ['Formigas ficam ainda mais lentas', 'Joga coco 25% mais rápido', 'Ouro: o coco atravessa toda a fila'],
  },
  casadinho: {
    id: 'casadinho', name: 'Casadinho', role: 'especial', cost: 0, bake: 0, weight: 4,
    desc: 'Brigadeiro + Beijinho, casados. Explode em chocolate e depois neva coco.',
    how: 'Nasce de um casamento: ponha um Beijinho em cima de um Brigadeiro (ou o contrário).',
    tiers: ['', '', ''],
  },
};
export const CARD_ORDER: SweetId[] = ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho'];

/** números de combate (com o treino aplicado em sim/battle.ts) */
export const STATS = {
  cupcake: { dmg: 1, rate: 1.45, shotSpeed: 5.2 },
  algodao: { first: 6, every: 10, value: 25 },
  paoDeMel: { lift: 1.0 },
  brigadeiro: { trigger: 1.5, speed: 3.6, hitDmg: 14, hits: 4, boomDmg: 12, boomR: 1.25, bossDmg: 45 },
  beijinho: { dmg: 0.6, rate: 1.9, slow: 0.45, slowTime: 2.6, shotSpeed: 4.4 },
  casadinho: { rate: 3.6, range: 2.7, dmg: 5, slowTime: 3.5 },
  liftTime: 1.0,
  carrySpeed: 0.3,
  skyEvery: 8.5,
  cubeLife: 9,
  sliceCount: 6,
  power: { kills: 14, dmg: 16 },
};

export interface AntDef {
  id: AntKind;
  name: string;
  hp: number;
  cap?: number; // tampinha: escudo que absorve antes
  speed: number;
  desc: string;
  counter: string;
  boss?: boolean;
}
export const ANTS: Record<AntKind, AntDef> = {
  operaria: { id: 'operaria', name: 'Formiga Operária', hp: 7, speed: 0.3, desc: 'Anda, junta com as amigas e leva embora o que achar pela frente.', counter: 'Derrube as carregadoras e o doce cai e volta para casa.' },
  tampinha: { id: 'tampinha', name: 'Formiga Tampinha', hp: 7, cap: 12, speed: 0.28, desc: 'Usa uma tampinha de garrafa de capacete. Aguenta bem mais.', counter: 'Quando a tampinha voa, ela fica igual a uma operária. O Brigadeiro tira a tampinha de uma vez.' },
  mineira: { id: 'mineira', name: 'Formiga Mineira', hp: 8, speed: 0.95, desc: 'Cava um túnel por baixo de tudo e sai bem na frente do bolo para roubar uma fatia.', counter: 'Ela volta pela faixa carregando a fatia: tenha atiradores na faixa para pegá-la de volta.' },
  sargento: { id: 'sargento', name: 'Sargento Colherada', hp: 260, speed: 0.13, boss: true, desc: 'Formiga soldado gigante com uma colher de escudo. Bate a colher na mesa e deixa os doces tontos.', counter: 'A colher segura os tiros de frente. Quando ele levanta a colher para bater, é a hora de acertar! Brigadeiro derruba ele por um tempo.' },
};

// ───────────────────────── fases ─────────────────────────
export interface Spawn { t: number; kind: AntKind; row?: number; n?: number }
export interface Step { name: string; delay: number; spawns: Spawn[]; final?: boolean }
export interface Objective { id: 'noTheft' | 'algodoes3' | 'noLoss' | 'roll3' | 'weddings2' | 'brigBoss3'; text: string }
export interface LevelDef {
  id: string; // '1-1'
  world: number;
  index: number;
  name: string;
  rows: number[]; // faixas abertas
  cards: SweetId[]; // receitas disponíveis
  startSugar: number;
  sky: boolean;
  steps: Step[];
  objective: Objective;
  unlock?: SweetId; // o que ganha ao vencer
  unlockPower?: boolean;
  boss?: AntKind;
  tutorial?: string;
  newAnts: AntKind[];
  coins: number;
}

const S = (t: number, kind: AntKind, row?: number, n?: number): Spawn => ({ t, kind, row, n });

export const LEVELS: LevelDef[] = [
  {
    id: '1-1', world: 1, index: 1, name: 'A Primeira Fornada', rows: [2], cards: ['cupcake'], startSugar: 150, sky: true,
    tutorial: 'basics', newAnts: ['operaria'], unlock: 'algodao', coins: 120,
    objective: { id: 'noTheft', text: 'Não deixe nenhuma formiga chegar no bolo' },
    steps: [
      { name: 'Misturar', delay: 14, spawns: [S(0, 'operaria', 2), S(22, 'operaria', 2)] },
      { name: 'Untar', delay: 8, spawns: [S(0, 'operaria', 2), S(12, 'operaria', 2), S(22, 'operaria', 2)] },
      { name: 'Confeitar', delay: 8, final: true, spawns: [S(0, 'operaria', 2), S(3, 'operaria', 2), S(9, 'operaria', 2), S(15, 'operaria', 2, 2)] },
    ],
  },
  {
    id: '1-2', world: 1, index: 2, name: 'Nuvem de Açúcar', rows: [1, 2, 3], cards: ['cupcake', 'algodao'], startSugar: 75, sky: true,
    tutorial: 'algodao', newAnts: [], unlock: 'paoDeMel', coins: 140,
    objective: { id: 'algodoes3', text: 'Tenha 3 Algodões-Doces no tabuleiro ao mesmo tempo' },
    steps: [
      { name: 'Misturar', delay: 22, spawns: [S(0, 'operaria', 2), S(16, 'operaria', 1), S(28, 'operaria', 3)] },
      { name: 'Untar', delay: 8, spawns: [S(0, 'operaria'), S(8, 'operaria'), S(14, 'operaria', 2, 2), S(24, 'operaria'), S(30, 'operaria')] },
      { name: 'Assar', delay: 8, spawns: [S(0, 'operaria', 1, 2), S(10, 'operaria', 3, 2), S(18, 'operaria'), S(24, 'operaria'), S(28, 'operaria')] },
      { name: 'Confeitar', delay: 8, final: true, spawns: [S(0, 'operaria', 1, 2), S(2, 'operaria', 2, 2), S(4, 'operaria', 3, 2), S(12, 'operaria'), S(15, 'operaria'), S(18, 'operaria'), S(22, 'operaria', 2, 2)] },
    ],
  },
  {
    id: '1-3', world: 1, index: 3, name: 'Teimoso como Pão de Mel', rows: [0, 1, 2, 3, 4], cards: ['cupcake', 'algodao', 'paoDeMel'], startSugar: 75, sky: true,
    tutorial: 'paoDeMel', newAnts: ['tampinha'], unlock: 'brigadeiro', unlockPower: true, coins: 160,
    objective: { id: 'noLoss', text: 'Nenhum doce pode ser levado embora' },
    steps: [
      { name: 'Misturar', delay: 24, spawns: [S(0, 'operaria'), S(14, 'operaria'), S(24, 'operaria'), S(30, 'operaria', undefined, 2)] },
      { name: 'Untar', delay: 6, spawns: [S(0, 'operaria', undefined, 2), S(6, 'tampinha'), S(14, 'operaria'), S(20, 'operaria', undefined, 2), S(28, 'operaria')] },
      { name: 'Assar', delay: 6, spawns: [S(0, 'tampinha'), S(5, 'operaria', undefined, 3), S(14, 'operaria'), S(18, 'tampinha'), S(26, 'operaria', undefined, 2), S(30, 'operaria')] },
      { name: 'Confeitar', delay: 8, final: true, spawns: [S(0, 'operaria', 0, 2), S(1, 'operaria', 4, 2), S(4, 'tampinha', 2), S(8, 'operaria', undefined, 3), S(14, 'tampinha'), S(16, 'operaria', undefined, 2), S(22, 'tampinha'), S(24, 'operaria', undefined, 2)] },
    ],
  },
  {
    id: '1-4', world: 1, index: 4, name: 'Rola, Brigadeiro!', rows: [0, 1, 2, 3, 4], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro'], startSugar: 75, sky: true,
    tutorial: 'brigadeiro', newAnts: ['mineira'], unlock: 'beijinho', coins: 180,
    objective: { id: 'roll3', text: 'Derrube 3 formigas com um único Brigadeiro' },
    steps: [
      { name: 'Misturar', delay: 22, spawns: [S(0, 'operaria'), S(10, 'operaria'), S(18, 'operaria', undefined, 2), S(26, 'tampinha'), S(32, 'operaria', undefined, 3)] },
      { name: 'Untar', delay: 6, spawns: [S(0, 'mineira', 2), S(6, 'operaria', undefined, 2), S(12, 'tampinha'), S(18, 'operaria', undefined, 3), S(26, 'operaria'), S(28, 'tampinha')] },
      { name: 'Assar', delay: 6, spawns: [S(0, 'operaria', undefined, 3), S(6, 'mineira'), S(10, 'tampinha'), S(14, 'operaria', undefined, 2), S(20, 'tampinha', undefined, 2), S(26, 'operaria', undefined, 3)] },
      { name: 'Confeitar', delay: 8, final: true, spawns: [S(0, 'operaria', undefined, 3), S(2, 'operaria', undefined, 3), S(5, 'tampinha'), S(7, 'tampinha'), S(10, 'mineira'), S(12, 'operaria', undefined, 3), S(18, 'tampinha', undefined, 2), S(20, 'mineira'), S(24, 'operaria', undefined, 3)] },
    ],
  },
  {
    id: '1-5', world: 1, index: 5, name: 'Sim, Aceito!', rows: [0, 1, 2, 3, 4], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho'], startSugar: 100, sky: true,
    tutorial: 'wedding', newAnts: [], coins: 200,
    objective: { id: 'weddings2', text: 'Faça 2 casamentos na mesma fase' },
    steps: [
      { name: 'Misturar', delay: 24, spawns: [S(0, 'operaria', undefined, 2), S(10, 'tampinha'), S(18, 'operaria', undefined, 2), S(26, 'operaria'), S(30, 'tampinha')] },
      { name: 'Untar', delay: 6, spawns: [S(0, 'operaria', undefined, 3), S(6, 'mineira'), S(10, 'tampinha', undefined, 2), S(18, 'operaria', undefined, 3), S(24, 'tampinha'), S(28, 'operaria', undefined, 2)] },
      { name: 'Assar', delay: 6, spawns: [S(0, 'tampinha', undefined, 2), S(4, 'operaria', undefined, 3), S(10, 'mineira'), S(14, 'operaria', undefined, 3), S(18, 'tampinha', undefined, 2), S(24, 'operaria', undefined, 3), S(28, 'mineira')] },
      { name: 'Confeitar', delay: 8, final: true, spawns: [S(0, 'operaria', 0, 3), S(0, 'operaria', 4, 3), S(4, 'tampinha', 1, 2), S(4, 'tampinha', 3, 2), S(9, 'mineira'), S(12, 'operaria', 2, 3), S(16, 'tampinha', undefined, 2), S(20, 'operaria', undefined, 3), S(22, 'mineira'), S(26, 'tampinha', undefined, 2), S(28, 'operaria', undefined, 3)] },
    ],
  },
  {
    id: '1-6', world: 1, index: 6, name: 'O Sargento Colherada', rows: [0, 1, 2, 3, 4], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho'], startSugar: 125, sky: true,
    newAnts: ['sargento'], boss: 'sargento', coins: 300,
    objective: { id: 'brigBoss3', text: 'Acerte o Sargento com 3 Brigadeiros' },
    steps: [
      { name: 'Misturar', delay: 26, spawns: [S(0, 'operaria', undefined, 2), S(8, 'tampinha'), S(16, 'operaria', undefined, 3), S(24, 'mineira'), S(28, 'tampinha', undefined, 2)] },
      { name: 'Untar', delay: 6, spawns: [S(0, 'operaria', undefined, 3), S(6, 'tampinha', undefined, 2), S(12, 'mineira'), S(16, 'operaria', undefined, 3), S(22, 'tampinha', undefined, 2), S(26, 'operaria', undefined, 3)] },
      { name: 'Chega o Sargento', delay: 8, final: true, spawns: [S(0, 'sargento', 2), S(10, 'operaria', undefined, 2), S(24, 'tampinha', undefined, 2), S(40, 'mineira'), S(50, 'operaria', undefined, 3)] },
    ],
  },
];
export const LEVEL_BY_ID = new Map(LEVELS.map((l) => [l.id, l]));

export interface WorldDef { n: number; name: string; board: string; open: boolean; secret?: boolean; color: [string, string] }
export const WORLDS: WorldDef[] = [
  { n: 1, name: 'Confeitaria da Vovó', board: 'Waffle no balcão', open: true, color: ['#ffb8d0', '#c07a34'] },
  { n: 2, name: 'Pomar Cristalizado', board: 'Tábua de frutas', open: false, color: ['#ffd36b', '#e8613a'] },
  { n: 21, name: 'Fábrica de Chiclete', board: 'Esteira', open: false, secret: true, color: ['#ff9ad8', '#9a4ad8'] },
  { n: 3, name: 'Lago de Chocolate', board: 'Barra de chocolate', open: false, color: ['#c88a5a', '#4a2414'] },
  { n: 4, name: 'Bosque de Algodão-Doce', board: 'Nuvem à noite', open: false, color: ['#c8a8ff', '#4a3a8a'] },
  { n: 5, name: 'Picos de Sorvete', board: 'Degraus de sorvete', open: false, color: ['#a8f0ff', '#4a9ac8'] },
  { n: 51, name: 'Caverna de Rapadura', board: 'Bolo no meio', open: false, secret: true, color: ['#d8a85a', '#6a4a1a'] },
  { n: 6, name: 'Vulcão de Caramelo', board: 'Caramelo quente', open: false, color: ['#ffb84a', '#c8401a'] },
  { n: 7, name: 'Vila dos Biscoitos', board: 'Biscoitos', open: false, color: ['#f0c890', '#a8703a'] },
  { n: 8, name: 'Formigueiro Real', board: 'Túneis', open: false, color: ['#d86a5a', '#5a1a1a'] },
  { n: 81, name: 'O Banquete Proibido', board: 'Mesa giratória', open: false, secret: true, color: ['#ffd36b', '#8a1a4a'] },
];

// ───────────────────────── loja ─────────────────────────
export type ShopId =
  | `tier:${SweetId}`
  | 'auto' | 'sugar1' | 'sugar2' | 'power1' | 'power2'
  | 'hat:cupcake' | 'hat:paoDeMel' | 'hat:algodao' | 'hat:brigadeiro';
export interface ShopItem { id: ShopId; tab: 'doces' | 'cozinha' | 'enfeites'; name: string; desc: string; prices: number[]; needs?: SweetId; needsPower?: boolean }
export const TIER_PRICES = [250, 650, 1300];
export const SHOP: ShopItem[] = [
  ...CARD_ORDER.map((id): ShopItem => ({ id: `tier:${id}`, tab: 'doces', name: SWEETS[id].name, desc: '', prices: TIER_PRICES, needs: id })),
  { id: 'auto', tab: 'cozinha', name: 'Pegador de Torrões', desc: 'Os torrões de açúcar voam sozinhos para o pote depois de um instante.', prices: [700] },
  { id: 'sugar1', tab: 'cozinha', name: 'Pote Cheio', desc: 'Começa toda fase com +25 de açúcar.', prices: [450] },
  { id: 'sugar2', tab: 'cozinha', name: 'Pote Transbordando', desc: 'Começa toda fase com mais +25 de açúcar.', prices: [1100] },
  { id: 'power1', tab: 'cozinha', name: 'Granulado Turbinado', desc: 'A Chuva de Granulado carrega 25% mais rápido.', prices: [600], needsPower: true },
  { id: 'power2', tab: 'cozinha', name: 'Tempestade de Granulado', desc: 'A Chuva de Granulado cobre uma área maior e bate mais forte.', prices: [1400], needsPower: true },
  { id: 'hat:cupcake', tab: 'enfeites', name: 'Laço de Fita', desc: 'Um laço rosa para os Cupcakes. Só beleza.', prices: [300], needs: 'cupcake' },
  { id: 'hat:algodao', tab: 'enfeites', name: 'Coroa de Flores', desc: 'Florzinhas no Algodão-Doce. Só beleza.', prices: [300], needs: 'algodao' },
  { id: 'hat:paoDeMel', tab: 'enfeites', name: 'Chapéu de Chef', desc: 'O Pão de Mel vira chef. Só beleza.', prices: [400], needs: 'paoDeMel' },
  { id: 'hat:brigadeiro', tab: 'enfeites', name: 'Gravatinha', desc: 'Uma gravata-borboleta dourada para o Brigadeiro. Só beleza.', prices: [400], needs: 'brigadeiro' },
];

export const COINS = { firstClear: 1, star: 40, replay: 0.3 };
