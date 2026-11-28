/**
 * Doce Defesa — definições de jogo (doces, bichos, fases, loja).
 * Unidades: posição em casas (coluna 0..8, linha 0..4), tempo em segundos, velocidade em casas/s.
 */

export type SweetId = 'cupcake' | 'algodao' | 'paoDeMel' | 'brigadeiro' | 'beijinho' | 'casadinho' | 'limao' | 'pipoqueira' | 'jujuba' | 'pacoca' | 'brigPacoca';
export type AntKind = 'operaria' | 'tampinha' | 'mineira' | 'sargento' | 'batedora' | 'sauva' | 'soldado' | 'grilo' | 'lagarta';
export type PowerKind = 'granulado' | 'tamandua';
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
  limao: {
    id: 'limao', name: 'Bala de Limão', role: 'controle', cost: 25, bake: 14, weight: 0, card: true,
    desc: 'Azedinha! As formigas odeiam limão: quando chegam perto, trocam de faixa.',
    how: 'Ponha onde você quer que as formigas desviem. Ela não é carregada.',
    tiers: ['Espanta de mais longe', 'Fica pronta 30% mais rápido', 'Ouro: quem desvia leva uma ardidinha de dano'],
  },
  pipoqueira: {
    id: 'pipoqueira', name: 'Pipoqueira', role: 'ataque', cost: 150, bake: 8, weight: 3, card: true,
    desc: 'Uma panelinha que estoura pipoca em arco: passa por cima de escudos e respinga nas faixas vizinhas.',
    how: 'Acerta por cima das folhas da Saúva e pega as faixas do lado.',
    tiers: ['+25% de força', 'Estoura 20% mais rápido', 'Ouro: pipoca caramelada que deixa lento'],
  },
  jujuba: {
    id: 'jujuba', name: 'Jujuba', role: 'controle', cost: 75, bake: 18, weight: 2, card: true,
    desc: 'Um trampolim de goma: a formiga que pisa é arremessada para trás.',
    how: 'Ponha na frente: ela devolve as formigas duas casas.',
    tiers: ['Recarrega mais rápido', 'Arremessa mais longe', 'Ouro: arremessa duas formigas de uma vez'],
  },
  pacoca: {
    id: 'pacoca', name: 'Paçoca', role: 'controle', cost: 50, bake: 16, weight: 0, card: true,
    desc: 'Fica no chão e esfarela quando uma formiga pisa: ela atola e toma dano. Depois se refaz.',
    how: 'Armadilha no chão. As formigas não conseguem carregá-la.',
    tiers: ['Mais dano', 'Se refaz 30% mais rápido', 'Ouro: prende por mais tempo'],
  },
  brigPacoca: {
    id: 'brigPacoca', name: 'Brigadeiro de Paçoca', role: 'especial', cost: 0, bake: 0, weight: 3,
    desc: 'Brigadeiro + Paçoca, casados. Rola pela faixa e deixa um rastro de farelo que prende as formigas.',
    how: 'Nasce de um casamento: ponha uma Paçoca em cima de um Brigadeiro (ou o contrário).',
    tiers: ['', '', ''],
  },
};
export const CARD_ORDER: SweetId[] = ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca'];
/** casamentos: [a, b] em qualquer ordem → resultado */
export const WEDDINGS: { a: SweetId; b: SweetId; out: SweetId; id: string }[] = [
  { a: 'brigadeiro', b: 'beijinho', out: 'casadinho', id: 'casadinho' },
  { a: 'brigadeiro', b: 'pacoca', out: 'brigPacoca', id: 'brigPacoca' },
];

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
  tamandua: { kills: 16, dmg: 24, boss: 45 },
  limao: { range: 1.25 },
  pipoqueira: { rate: 2.3, dmg: 2.6, splash: 1.3, flight: 0.75 },
  jujuba: { cd: 3.2, push: 2.2 },
  pacoca: { dmg: 5, stun: 2.2, rebuild: 11 },
  brigPacoca: { trail: 5, stun: 1.6 },
  spatula: 16,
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
  batedora: { id: 'batedora', name: 'Formiga Batedora', hp: 5, speed: 0.62, desc: 'Corre na frente e deixa um cheirinho na faixa: as formigas que vêm atrás andam mais rápido.', counter: 'Derrube-a cedo. A Bala de Limão apaga a trilha de cheiro da faixa.' },
  sauva: { id: 'sauva', name: 'Saúva', hp: 8, cap: 14, speed: 0.27, desc: 'Carrega uma folha enorme na frente, que segura os tiros retos.', counter: 'A pipoca da Pipoqueira cai por cima da folha. O Brigadeiro arranca a folha de uma vez.' },
  soldado: { id: 'soldado', name: 'Formiga Soldado', hp: 16, speed: 0.25, desc: 'Fortona: em vez de carregar, empurra o doce da frente uma casa para trás.', counter: 'Deixe espaço ocupado atrás dos seus doces para ela não conseguir empurrar, e acerte-a com força.' },
  grilo: { id: 'grilo', name: 'Grilo', hp: 6, speed: 0.42, desc: 'Pula por cima do primeiro doce que encontra.', counter: 'Tenha atiradores mais atrás ou uma Paçoca esperando onde ele cai.' },
  lagarta: { id: 'lagarta', name: 'Dona Lagarta', hp: 265, speed: 0.12, boss: true, desc: 'Gulosa e enfeitiçada: come os doces da faixa, vira casulo e sai como Borboleta-Rainha.', counter: 'Enquanto rasteja, segure-a com muralhas e Brigadeiros. Como borboleta, ela voa trocando de faixa: espalhe atiradores e Pipoqueiras.' },
};

// ───────────────────────── fases ─────────────────────────
export interface Spawn { t: number; kind: AntKind; row?: number; n?: number }
export interface Step { name: string; delay: number; spawns: Spawn[]; final?: boolean }
export interface Objective { id: 'noTheft' | 'algodoes3' | 'noLoss' | 'roll3' | 'weddings2' | 'brigBoss3' | 'dodge8' | 'leaves6' | 'boing10' | 'pacoca2' | 'tamandua2'; text: string }
export interface Turn { row: number; col: number; to: number }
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
  unlock2?: SweetId;
  turns?: Turn[]; // trilhas que fazem curva (a formiga troca de faixa ao passar)
  spatula?: boolean;
  power?: PowerKind;
  unlockTamandua?: boolean;
  cine?: string; // cutscene antes da primeira fase do mundo
  unlockPower?: boolean;
  boss?: AntKind;
  tutorial?: string;
  newAnts: AntKind[];
  coins: number;
}

const S = (t: number, kind: AntKind, row?: number, n?: number): Spawn => ({ t, kind, row, n });

export const LEVELS: LevelDef[] = [
  {
    id: '1-1', world: 1, index: 1, name: 'A Primeira Fornada', rows: [2], cards: ['cupcake'], startSugar: 100, sky: true,
    tutorial: 'basics', newAnts: ['operaria'], unlock: 'algodao', coins: 120,
    objective: { id: 'noTheft', text: 'Não deixe nenhuma formiga chegar no bolo' },
    steps: [
      { name: 'Misturar', delay: 14, spawns: [S(0, 'operaria', 2), S(22, 'operaria', 2)] },
      { name: 'Untar', delay: 8, spawns: [S(0, 'operaria', 2), S(8, 'operaria', 2), S(14, 'operaria', 2, 2), S(22, 'operaria', 2)] },
      { name: 'Confeitar', delay: 6, final: true, spawns: [S(0, 'operaria', 2, 2), S(4, 'operaria', 2), S(8, 'operaria', 2, 2), S(13, 'operaria', 2, 3), S(18, 'operaria', 2, 2)] },
    ],
  },
  {
    id: '1-2', world: 1, index: 2, name: 'Nuvem de Açúcar', rows: [1, 2, 3], cards: ['cupcake', 'algodao'], startSugar: 50, sky: true,
    tutorial: 'algodao', newAnts: [], unlock: 'paoDeMel', coins: 140,
    objective: { id: 'algodoes3', text: 'Tenha 3 Algodões-Doces no tabuleiro ao mesmo tempo' },
    steps: [
      { name: 'Misturar', delay: 22, spawns: [S(0, 'operaria', 2, 2), S(16, 'operaria', 1, 2), S(28, 'operaria', 3, 2)] },
      { name: 'Untar', delay: 8, spawns: [S(0, 'operaria', undefined, 2), S(8, 'operaria', undefined, 2), S(14, 'operaria', 2, 3), S(24, 'operaria', undefined, 2), S(30, 'operaria', undefined, 2)] },
      { name: 'Assar', delay: 8, spawns: [S(0, 'operaria', 1, 3), S(10, 'operaria', 3, 3), S(18, 'operaria', undefined, 2), S(24, 'operaria', undefined, 2), S(28, 'operaria', undefined, 2)] },
      { name: 'Confeitar', delay: 8, final: true, spawns: [S(0, 'operaria', 1, 3), S(2, 'operaria', 2, 3), S(4, 'operaria', 3, 3), S(12, 'operaria', undefined, 2), S(15, 'operaria', undefined, 2), S(18, 'operaria', undefined, 2), S(22, 'operaria', 2, 3)] },
    ],
  },
  {
    id: '1-3', world: 1, index: 3, name: 'Teimoso como Pão de Mel', rows: [0, 1, 2, 3, 4], cards: ['cupcake', 'algodao', 'paoDeMel'], startSugar: 50, sky: true,
    tutorial: 'paoDeMel', newAnts: ['tampinha'], unlock: 'brigadeiro', unlockPower: true, coins: 160,
    objective: { id: 'noLoss', text: 'Nenhum doce pode ser levado embora' },
    steps: [
      { name: 'Misturar', delay: 24, spawns: [S(0, 'operaria', undefined, 2), S(14, 'operaria', undefined, 2), S(24, 'operaria', undefined, 2), S(30, 'operaria', undefined, 3)] },
      { name: 'Untar', delay: 6, spawns: [S(0, 'operaria', undefined, 3), S(6, 'tampinha'), S(14, 'operaria', undefined, 2), S(20, 'operaria', undefined, 3), S(28, 'operaria', undefined, 2)] },
      { name: 'Assar', delay: 6, spawns: [S(0, 'tampinha'), S(5, 'operaria', undefined, 4), S(14, 'operaria', undefined, 2), S(18, 'tampinha'), S(26, 'operaria', undefined, 3), S(30, 'operaria', undefined, 2)] },
      { name: 'Confeitar', delay: 8, final: true, spawns: [S(0, 'operaria', 0, 3), S(1, 'operaria', 4, 3), S(4, 'tampinha', 2), S(8, 'operaria', undefined, 4), S(14, 'tampinha'), S(16, 'operaria', undefined, 3), S(22, 'tampinha'), S(24, 'operaria', undefined, 3)] },
    ],
  },
  {
    id: '1-4', world: 1, index: 4, name: 'Rola, Brigadeiro!', rows: [0, 1, 2, 3, 4], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro'], startSugar: 50, sky: true,
    tutorial: 'brigadeiro', newAnts: ['mineira'], unlock: 'beijinho', coins: 180,
    objective: { id: 'roll3', text: 'Derrube 3 formigas com um único Brigadeiro' },
    steps: [
      { name: 'Misturar', delay: 22, spawns: [S(0, 'operaria', undefined, 2), S(10, 'operaria', undefined, 2), S(18, 'operaria', undefined, 3), S(26, 'tampinha'), S(32, 'operaria', undefined, 4)] },
      { name: 'Untar', delay: 6, spawns: [S(0, 'mineira', 2), S(6, 'operaria', undefined, 3), S(12, 'tampinha'), S(18, 'operaria', undefined, 4), S(26, 'operaria', undefined, 2), S(28, 'tampinha')] },
      { name: 'Assar', delay: 6, spawns: [S(0, 'operaria', undefined, 4), S(6, 'mineira'), S(10, 'tampinha'), S(14, 'operaria', undefined, 3), S(20, 'tampinha', undefined, 2), S(26, 'operaria', undefined, 4)] },
      { name: 'Confeitar', delay: 8, final: true, spawns: [S(0, 'operaria', undefined, 4), S(2, 'operaria', undefined, 4), S(5, 'tampinha'), S(7, 'tampinha'), S(10, 'mineira'), S(12, 'operaria', undefined, 4), S(18, 'tampinha', undefined, 2), S(20, 'mineira'), S(24, 'operaria', undefined, 4)] },
    ],
  },
  {
    id: '1-5', world: 1, index: 5, name: 'Sim, Aceito!', rows: [0, 1, 2, 3, 4], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho'], startSugar: 75, sky: true,
    tutorial: 'wedding', newAnts: [], coins: 200,
    objective: { id: 'weddings2', text: 'Faça 2 casamentos na mesma fase' },
    steps: [
      { name: 'Misturar', delay: 24, spawns: [S(0, 'operaria', undefined, 3), S(10, 'tampinha'), S(18, 'operaria', undefined, 3), S(26, 'operaria', undefined, 2), S(30, 'tampinha')] },
      { name: 'Untar', delay: 6, spawns: [S(0, 'operaria', undefined, 4), S(6, 'mineira'), S(10, 'tampinha', undefined, 2), S(18, 'operaria', undefined, 4), S(24, 'tampinha'), S(28, 'operaria', undefined, 3)] },
      { name: 'Assar', delay: 6, spawns: [S(0, 'tampinha', undefined, 2), S(4, 'operaria', undefined, 4), S(10, 'mineira'), S(14, 'operaria', undefined, 4), S(18, 'tampinha', undefined, 2), S(24, 'operaria', undefined, 4), S(28, 'mineira')] },
      { name: 'Confeitar', delay: 8, final: true, spawns: [S(0, 'operaria', 0, 4), S(0, 'operaria', 4, 4), S(4, 'tampinha', 1, 2), S(4, 'tampinha', 3, 2), S(9, 'mineira'), S(12, 'operaria', 2, 4), S(16, 'tampinha', undefined, 2), S(20, 'operaria', undefined, 4), S(22, 'mineira'), S(26, 'tampinha', undefined, 2), S(28, 'operaria', undefined, 4)] },
    ],
  },
  {
    id: '1-6', world: 1, index: 6, name: 'O Sargento Colherada', rows: [0, 1, 2, 3, 4], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho'], startSugar: 100, sky: true,
    newAnts: ['sargento'], boss: 'sargento', coins: 300,
    objective: { id: 'brigBoss3', text: 'Acerte o Sargento com 3 Brigadeiros' },
    steps: [
      { name: 'Misturar', delay: 26, spawns: [S(0, 'operaria', undefined, 3), S(8, 'tampinha'), S(16, 'operaria', undefined, 3), S(24, 'mineira'), S(28, 'tampinha', undefined, 2)] },
      { name: 'Untar', delay: 6, spawns: [S(0, 'operaria', undefined, 3), S(6, 'tampinha', undefined, 2), S(12, 'mineira'), S(16, 'operaria', undefined, 3), S(22, 'tampinha', undefined, 2), S(26, 'operaria', undefined, 3)] },
      { name: 'Chega o Sargento', delay: 8, final: true, spawns: [S(0, 'sargento', 2), S(10, 'operaria', undefined, 2), S(24, 'tampinha', undefined, 2), S(40, 'mineira'), S(50, 'operaria', undefined, 3)] },
    ],
  },
  // ─────────── Mundo 2 · Pomar Cristalizado ───────────
  {
    id: '2-1', world: 2, index: 1, name: 'A Trilha de Açúcar', rows: [0, 1, 2, 3, 4], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho'], startSugar: 75, sky: true,
    tutorial: 'turns', newAnts: ['batedora'], unlock: 'limao', coins: 220, cine: 'world2',
    turns: [{ row: 1, col: 5, to: 2 }, { row: 3, col: 3, to: 2 }],
    objective: { id: 'noTheft', text: 'Não deixe nenhuma formiga chegar no bolo' },
    steps: [
      { name: 'Colher', delay: 22, spawns: [S(0, 'operaria', 1), S(8, 'operaria', 3), S(14, 'batedora', 2), S(20, 'operaria', undefined, 2), S(26, 'tampinha', 1), S(30, 'operaria', undefined, 2)] },
      { name: 'Descascar', delay: 6, spawns: [S(0, 'batedora', 1), S(1, 'operaria', 1, 3), S(8, 'tampinha', 3), S(12, 'batedora', 0), S(13, 'operaria', 0, 2), S(20, 'operaria', undefined, 3), S(26, 'tampinha', undefined, 2), S(30, 'mineira')] },
      { name: 'Cristalizar', delay: 6, spawns: [S(0, 'batedora', 3), S(1, 'operaria', 3, 3), S(6, 'tampinha', 1, 2), S(12, 'mineira'), S(14, 'operaria', undefined, 3), S(20, 'batedora', 4), S(21, 'operaria', 4, 2), S(26, 'tampinha', undefined, 2)] },
      { name: 'Servir', delay: 8, final: true, spawns: [S(0, 'batedora', 1), S(0, 'batedora', 3), S(2, 'operaria', 1, 3), S(2, 'operaria', 3, 3), S(8, 'tampinha', 2, 2), S(12, 'mineira'), S(14, 'operaria', undefined, 3), S(18, 'batedora', 0), S(19, 'tampinha', 0, 2), S(24, 'operaria', undefined, 3), S(26, 'mineira'), S(28, 'tampinha', undefined, 2)] },
    ],
  },
  {
    id: '2-2', world: 2, index: 2, name: 'Azedinho, Azedinho', rows: [0, 1, 2, 3, 4], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao'], startSugar: 75, sky: true,
    tutorial: 'limao', newAnts: ['sauva'], unlock: 'pipoqueira', unlockTamandua: true, spatula: true, coins: 240,
    turns: [{ row: 0, col: 6, to: 1 }, { row: 4, col: 6, to: 3 }],
    objective: { id: 'dodge8', text: 'Faça 8 formigas desviarem de uma Bala de Limão' },
    steps: [
      { name: 'Colher', delay: 22, spawns: [S(0, 'operaria', 2), S(8, 'batedora', 1), S(12, 'operaria', 3, 2), S(18, 'sauva', 2), S(26, 'operaria', undefined, 3), S(30, 'tampinha')] },
      { name: 'Descascar', delay: 6, spawns: [S(0, 'sauva', 1), S(4, 'operaria', 1, 2), S(8, 'batedora', 0), S(9, 'operaria', 0, 3), S(16, 'sauva', 3), S(20, 'tampinha', undefined, 2), S(26, 'mineira'), S(28, 'operaria', undefined, 3)] },
      { name: 'Cristalizar', delay: 6, spawns: [S(0, 'sauva', 2), S(2, 'sauva', 4), S(6, 'operaria', undefined, 3), S(10, 'batedora', 3), S(11, 'tampinha', 3, 2), S(16, 'mineira'), S(18, 'sauva', 1), S(22, 'operaria', undefined, 3), S(28, 'tampinha', undefined, 2)] },
      { name: 'Servir', delay: 8, final: true, spawns: [S(0, 'batedora', 0), S(0, 'batedora', 4), S(1, 'operaria', 0, 3), S(1, 'operaria', 4, 3), S(6, 'sauva', 2, 2), S(10, 'mineira'), S(12, 'tampinha', undefined, 2), S(16, 'sauva', undefined, 2), S(20, 'operaria', undefined, 3), S(24, 'batedora', 2), S(25, 'operaria', 2, 3), S(30, 'sauva', undefined, 2)] },
    ],
  },
  {
    id: '2-3', world: 2, index: 3, name: 'Pipoca no Pomar', rows: [0, 1, 2, 3, 4], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira'], startSugar: 75, sky: true,
    tutorial: 'pipoqueira', newAnts: ['grilo'], unlock: 'jujuba', spatula: true, power: 'tamandua', coins: 260,
    turns: [{ row: 2, col: 6, to: 1 }, { row: 2, col: 2, to: 3 }],
    objective: { id: 'leaves6', text: 'Derrube 6 folhas de Saúva' },
    steps: [
      { name: 'Colher', delay: 24, spawns: [S(0, 'sauva', 2), S(10, 'operaria', undefined, 2), S(16, 'grilo', 1), S(22, 'sauva', 3), S(28, 'operaria', undefined, 3)] },
      { name: 'Descascar', delay: 6, spawns: [S(0, 'grilo', 0), S(2, 'sauva', 0), S(6, 'batedora', 4), S(7, 'operaria', 4, 3), S(12, 'sauva', 2, 2), S(18, 'grilo', 3), S(20, 'tampinha', undefined, 2), S(26, 'mineira'), S(28, 'sauva', undefined, 2)] },
      { name: 'Cristalizar', delay: 6, spawns: [S(0, 'sauva', 1, 2), S(0, 'sauva', 3, 2), S(6, 'grilo', undefined, 2), S(10, 'operaria', undefined, 3), S(14, 'batedora', 2), S(15, 'tampinha', 2, 2), S(20, 'mineira'), S(22, 'sauva', undefined, 2), S(28, 'grilo', undefined, 2)] },
      { name: 'Servir', delay: 8, final: true, spawns: [S(0, 'sauva', 0, 2), S(0, 'sauva', 4, 2), S(4, 'grilo', 2, 2), S(8, 'batedora', 1), S(9, 'operaria', 1, 3), S(12, 'tampinha', 3, 3), S(16, 'mineira'), S(18, 'sauva', undefined, 3), S(22, 'grilo', undefined, 2), S(26, 'operaria', undefined, 3), S(30, 'sauva', undefined, 2), S(32, 'mineira')] },
    ],
  },
  {
    id: '2-4', world: 2, index: 4, name: 'Pula, Jujuba!', rows: [0, 1, 2, 3, 4], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba'], startSugar: 100, sky: true,
    tutorial: 'jujuba', newAnts: ['soldado'], unlock: 'pacoca', spatula: true, power: 'tamandua', coins: 280,
    turns: [{ row: 1, col: 4, to: 0 }, { row: 3, col: 4, to: 4 }, { row: 0, col: 7, to: 1 }, { row: 4, col: 7, to: 3 }],
    objective: { id: 'boing10', text: 'Arremesse 10 formigas com a Jujuba' },
    steps: [
      { name: 'Colher', delay: 24, spawns: [S(0, 'operaria', undefined, 2), S(8, 'soldado', 2), S(14, 'grilo', 1), S(20, 'sauva', 3), S(26, 'operaria', undefined, 3), S(30, 'soldado', 0)] },
      { name: 'Descascar', delay: 6, spawns: [S(0, 'soldado', 1), S(2, 'operaria', 1, 3), S(8, 'batedora', 3), S(9, 'tampinha', 3, 2), S(14, 'grilo', undefined, 2), S(18, 'sauva', 2, 2), S(22, 'mineira'), S(26, 'soldado', 4), S(28, 'operaria', undefined, 3)] },
      { name: 'Cristalizar', delay: 6, spawns: [S(0, 'soldado', 2), S(1, 'sauva', 2, 2), S(6, 'batedora', 0), S(7, 'operaria', 0, 3), S(12, 'grilo', undefined, 2), S(16, 'soldado', 3), S(18, 'tampinha', undefined, 2), S(22, 'mineira'), S(24, 'sauva', undefined, 2), S(28, 'operaria', undefined, 3)] },
      { name: 'Servir', delay: 8, final: true, spawns: [S(0, 'soldado', 1), S(0, 'soldado', 3), S(2, 'operaria', 1, 3), S(2, 'operaria', 3, 3), S(8, 'batedora', 2), S(9, 'sauva', 2, 2), S(12, 'grilo', undefined, 3), S(16, 'mineira'), S(18, 'soldado', undefined, 2), S(22, 'tampinha', undefined, 3), S(26, 'sauva', undefined, 2), S(28, 'mineira'), S(30, 'operaria', undefined, 3)] },
    ],
  },
  {
    id: '2-5', world: 2, index: 5, name: 'Paçoca com Brigadeiro', rows: [0, 1, 2, 3, 4], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca'], startSugar: 100, sky: true,
    tutorial: 'pacoca', newAnts: [], spatula: true, power: 'tamandua', coins: 300,
    turns: [{ row: 2, col: 7, to: 1 }, { row: 2, col: 7, to: 3 }, { row: 0, col: 3, to: 1 }, { row: 4, col: 3, to: 3 }],
    objective: { id: 'pacoca2', text: 'Faça 2 Brigadeiros de Paçoca (Paçoca em cima de Brigadeiro)' },
    steps: [
      { name: 'Colher', delay: 26, spawns: [S(0, 'operaria', undefined, 3), S(8, 'grilo', undefined, 2), S(14, 'soldado'), S(18, 'sauva', undefined, 2), S(24, 'batedora', 2), S(25, 'operaria', 2, 3), S(30, 'tampinha', undefined, 2)] },
      { name: 'Descascar', delay: 6, spawns: [S(0, 'soldado', undefined, 2), S(4, 'sauva', undefined, 2), S(8, 'grilo', undefined, 2), S(12, 'mineira'), S(14, 'batedora', 0), S(15, 'operaria', 0, 3), S(20, 'tampinha', undefined, 3), S(24, 'soldado'), S(28, 'sauva', undefined, 2), S(30, 'mineira')] },
      { name: 'Cristalizar', delay: 6, spawns: [S(0, 'batedora', 4), S(1, 'operaria', 4, 3), S(4, 'soldado', 2, 2), S(8, 'sauva', undefined, 3), S(12, 'grilo', undefined, 3), S(16, 'mineira'), S(18, 'tampinha', undefined, 3), S(24, 'soldado', undefined, 2), S(28, 'operaria', undefined, 3), S(30, 'mineira')] },
      { name: 'Servir', delay: 8, final: true, spawns: [S(0, 'batedora', 0), S(0, 'batedora', 2), S(0, 'batedora', 4), S(1, 'operaria', 0, 3), S(1, 'operaria', 2, 3), S(1, 'operaria', 4, 3), S(8, 'soldado', undefined, 2), S(10, 'sauva', undefined, 3), S(14, 'grilo', undefined, 3), S(18, 'mineira'), S(20, 'tampinha', undefined, 3), S(24, 'soldado', undefined, 2), S(26, 'mineira'), S(28, 'sauva', undefined, 3), S(32, 'operaria', undefined, 3)] },
    ],
  },
  {
    id: '2-6', world: 2, index: 6, name: 'A Dona Lagarta', rows: [0, 1, 2, 3, 4], cards: ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca'], startSugar: 125, sky: true,
    newAnts: ['lagarta'], boss: 'lagarta', spatula: true, power: 'tamandua', coins: 420,
    turns: [{ row: 0, col: 6, to: 1 }, { row: 4, col: 6, to: 3 }],
    objective: { id: 'noLoss', text: 'Nenhum doce pode ser levado ou comido' },
    steps: [
      { name: 'Colher', delay: 26, spawns: [S(0, 'operaria', undefined, 3), S(8, 'sauva', undefined, 2), S(14, 'grilo', undefined, 2), S(20, 'soldado'), S(24, 'batedora', 1), S(25, 'operaria', 1, 3), S(30, 'mineira')] },
      { name: 'Descascar', delay: 6, spawns: [S(0, 'soldado', undefined, 2), S(4, 'sauva', undefined, 3), S(10, 'grilo', undefined, 2), S(14, 'tampinha', undefined, 3), S(18, 'mineira'), S(20, 'batedora', 3), S(21, 'operaria', 3, 3), S(28, 'sauva', undefined, 2)] },
      { name: 'Chega a Dona Lagarta', delay: 10, final: true, spawns: [S(0, 'lagarta', 2), S(12, 'operaria', undefined, 3), S(26, 'sauva', undefined, 2), S(40, 'grilo', undefined, 2), S(52, 'soldado', undefined, 2), S(64, 'batedora', undefined, 2)] },
    ],
  },
];
export const LEVEL_BY_ID = new Map(LEVELS.map((l) => [l.id, l]));

export interface WorldDef { n: number; name: string; board: string; open: boolean; secret?: boolean; color: [string, string] }
export const WORLDS: WorldDef[] = [
  { n: 1, name: 'Confeitaria da Vovó', board: 'Waffle no balcão', open: true, color: ['#ffb8d0', '#c07a34'] },
  { n: 2, name: 'Pomar Cristalizado', board: 'Tábua de frutas', open: true, color: ['#ffd36b', '#e8613a'] },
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
  | 'auto' | 'sugar1' | 'sugar2' | 'power1' | 'power2' | 'slot7' | 'slot8'
  | 'hat:cupcake' | 'hat:paoDeMel' | 'hat:algodao' | 'hat:brigadeiro';
export interface ShopItem { id: ShopId; tab: 'doces' | 'cozinha' | 'enfeites'; name: string; desc: string; prices: number[]; needs?: SweetId; needsPower?: boolean }
export const TIER_PRICES = [250, 650, 1300];
export const SHOP: ShopItem[] = [
  ...CARD_ORDER.map((id): ShopItem => ({ id: `tier:${id}`, tab: 'doces', name: SWEETS[id].name, desc: '', prices: TIER_PRICES, needs: id })),
  { id: 'auto', tab: 'cozinha', name: 'Pegador de Torrões', desc: 'Os torrões de açúcar voam sozinhos para o pote depois de um instante.', prices: [700] },
  { id: 'sugar1', tab: 'cozinha', name: 'Pote Cheio', desc: 'Começa toda fase com +25 de açúcar.', prices: [450] },
  { id: 'sugar2', tab: 'cozinha', name: 'Pote Transbordando', desc: 'Começa toda fase com mais +25 de açúcar.', prices: [1100] },
  { id: 'slot7', tab: 'cozinha', name: 'Bandeja Maior', desc: 'Leve 7 receitas para cada fase em vez de 6.', prices: [900] },
  { id: 'slot8', tab: 'cozinha', name: 'Bandeja de Festa', desc: 'Leve 8 receitas para cada fase.', prices: [2200] },
  { id: 'power1', tab: 'cozinha', name: 'Poder Turbinado', desc: 'Os poderes (Chuva de Granulado e Tamanduá) carregam 25% mais rápido.', prices: [600], needsPower: true },
  { id: 'power2', tab: 'cozinha', name: 'Poder Caprichado', desc: 'Os poderes ficam mais fortes: a Chuva de Granulado cobre mais área e o Tamanduá lambe com mais força.', prices: [1400], needsPower: true },
  { id: 'hat:cupcake', tab: 'enfeites', name: 'Laço de Fita', desc: 'Um laço rosa para os Cupcakes. Só beleza.', prices: [300], needs: 'cupcake' },
  { id: 'hat:algodao', tab: 'enfeites', name: 'Coroa de Flores', desc: 'Florzinhas no Algodão-Doce. Só beleza.', prices: [300], needs: 'algodao' },
  { id: 'hat:paoDeMel', tab: 'enfeites', name: 'Chapéu de Chef', desc: 'O Pão de Mel vira chef. Só beleza.', prices: [400], needs: 'paoDeMel' },
  { id: 'hat:brigadeiro', tab: 'enfeites', name: 'Gravatinha', desc: 'Uma gravata-borboleta dourada para o Brigadeiro. Só beleza.', prices: [400], needs: 'brigadeiro' },
];

export const COINS = { firstClear: 1, star: 40, replay: 0.3 };
