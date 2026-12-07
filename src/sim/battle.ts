/**
 * A batalha: regras puras, sem desenho. A camada visual lê as entidades e consome `events`.
 * Coordenadas: x em casas (coluna 0..8; o bolo fica em x < 0; as formigas nascem em x ≈ 9.5).
 */
import { ANTS, HARD_SWEETS, LEVEL_BY_ID, STATS, SWEETS, WEDDINGS, type AntKind, type LevelDef, type PowerKind, type SweetId, type Tier, type Via } from '../data/defs';
import { Rng } from '../core/rng';

/** a ordem de dificuldade dos mundos (os secretos vêm depois do 8) */
export const worldRank = (w: number) => (w <= 8 ? w : w === 21 ? 9 : w === 51 ? 10 : 11);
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
  trail0: number; // brigadeiro de paçoca: onde o rastro começou
  boia: boolean; // está em cima de uma rosquinha (faixa de calda)
  web?: number; // Mundo 4: enrolado na teia da aranhinha (parado)
  ice?: number; // Mundo 5: congelado pela nevasca (parado)
  caramel?: number; // Mundo 6: grudado no caramelo da erupção (parado, mais pesado de levar)
  gum?: number; // Mundo Secreto I: colado pela chicleteira (parado)
  burst?: number; // confete: tiros que faltam na rajada
  rock?: number; // Mundo Secreto II: soterrado pelo desmoronamento (parado)
}
export type AntState = 'walk' | 'grab' | 'carry' | 'dig' | 'emerge' | 'steal' | 'carrySlice' | 'launched' | 'dead' | 'gone' | 'boss' | 'hop' | 'fly' | 'hang' | 'tunnel';
export interface AntE {
  id: number; kind: AntKind; row: number; x: number; z: number; y: number; hp: number; maxHp: number; cap: number;
  state: AntState; t: number; slow: number; stun: number; grab: SweetE | null; slice: SliceE | null; slot: number;
  deadT: number; vy: number; vx: number; spin: number; wait: number; lastHit: number; skip: number;
  turned: Set<number>; jumped: boolean; hopT: number; hopFrom: number; pushCd: number; crumbed: Set<number>; dodgeCd: number;
  // Dona Lagarta
  lagPhase: 'crawl' | 'munch' | 'cocoon' | 'fly'; lagT: number; flyCd: number; pollenCd: number;
  // Capitão Besourão
  capPhase: 'sail' | 'sink' | 'charge'; capT: number; cannonCd: number; summonCd: number;
  sticky: number; // na poça de doce de leite
  ballHits: number;
  back?: boolean; // voltou depois de levar um doce
  /** saiu de um túnel atrás de todos os doces (do lado do bolo): ninguém conseguiria barrar */
  dug?: boolean;
  /** chegou no bolo e não tinha mais fatia: volta de mãos vazias, pegando algum doce no caminho */
  emptyBack?: boolean;
  // Mundo 4
  hypno?: number; zzz?: number;
  spPhase?: 'down' | 'stay' | 'up'; spT?: number; spTarget?: SweetE | null; spN?: number;
  arPhase?: 'walk' | 'climb' | 'down';
  // Mundo 5
  iceHits?: number;
  // Mundo 6
  rolling?: boolean; chew?: SweetE | null; chewT?: number;
  // Mundo 7
  hideT?: number; hideCd?: number; built?: boolean;
  // Mundo 8
  tunT?: number; tunTo?: { row: number; x: number }; hasteT?: number;
  // Mundo Secreto I
  bubble?: number; windT?: number; gumCd?: number;
  // chefe
  /** quantas vezes a Rainha já fugiu pelo túnel */
  royalEsc?: number;
  bossPhase: 'walk' | 'raise' | 'slam' | 'flick' | 'whistle' | 'stunned'; bossT: number; slamCd: number; whistleCd: number; angry: boolean; flickT: number; shield: boolean;
}
export interface ShotE { id: number; kind: 'sprinkle' | 'coco' | 'pop' | 'churro' | 'star' | 'ice' | 'fire' | 'disc' | 'nut' | 'gum' | 'candy' | 'pudim' | 'twist' | 'truffle'; back?: boolean; row: number; x: number; dmg: number; pierce: number; slow: number; hit: Set<number>; from: number; x0?: number; tx?: number; t?: number; dur?: number }
export interface WebE { id: number; row: number; x: number; hp: number }
export interface GooE { row: number; x: number; until: number }
export interface LightE { x: number; row: number; r: number; until: number }
export interface Crumb { id: number; row: number; x0: number; x1: number; until: number }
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
  | { e: 'turn'; a: AntE; from: number } | { e: 'dodge'; a: AntE; from: number; s: SweetE } | { e: 'trail'; row: number } | { e: 'boing'; s: SweetE; a: AntE }
  | { e: 'crumble'; s: SweetE; a: AntE } | { e: 'rebuilt'; s: SweetE } | { e: 'crumbStuck'; a: AntE } | { e: 'leafDrop'; a: AntE } | { e: 'shove'; a: AntE; s: SweetE }
  | { e: 'hop'; a: AntE } | { e: 'moved'; s: SweetE; fromRow: number; fromCol: number } | { e: 'popLand'; x: number; row: number } | { e: 'tamandua'; row: number }
  | { e: 'bombomBoom'; s: SweetE } | { e: 'colher' } | { e: 'cannon'; a: AntE; s: SweetE } | { e: 'sink'; a: AntE } | { e: 'ballHit'; a: AntE; s: SweetE } | { e: 'ballBreak'; a: AntE } | { e: 'churroBoom'; x: number; row: number } | { e: 'onBoia'; s: SweetE } | { e: 'nibble'; a: AntE } | { e: 'turnBack'; a: AntE } | { e: 'ram'; a: AntE; s: SweetE } | { e: 'surface'; a: AntE }
  | { e: 'yawn'; s: SweetE; n: number } | { e: 'hypno'; s: SweetE; n: number } | { e: 'starLand'; x: number; row: number } | { e: 'snuff'; a: AntE; s: SweetE } | { e: 'webbed'; a: AntE; s: SweetE }
  | { e: 'spiderDrop'; a: AntE } | { e: 'spiderUp'; a: AntE } | { e: 'webWall'; w: WebE } | { e: 'webHit'; w: WebE } | { e: 'webBreak'; w: WebE } | { e: 'moon'; on: boolean } | { e: 'moonOff' } | { e: 'lua' } | { e: 'climb'; a: AntE } | { e: 'lightScare'; a: AntE }
  | { e: 'blizzard'; on: boolean } | { e: 'frozen'; s: SweetE } | { e: 'thaw'; s: SweetE } | { e: 'scoop'; s: SweetE; a: AntE } | { e: 'skate'; a: AntE; from: number } | { e: 'flea'; a: AntE; from: number }
  | { e: 'steam'; s: SweetE } | { e: 'iceFreeze'; a: AntE } | { e: 'sol' } | { e: 'baraoBlow'; a: AntE; s: SweetE[] } | { e: 'baraoSkate'; a: AntE; from: number }
  | { e: 'eruptWarn'; cells: { x: number; row: number }[] } | { e: 'erupt'; x: number; row: number; blocked: boolean } | { e: 'caramel'; s: SweetE } | { e: 'uncaramel'; s: SweetE } | { e: 'quindimBurst'; s: SweetE }
  | { e: 'fireBoom'; x: number; row: number; n: number } | { e: 'prick'; a: AntE; s: SweetE } | { e: 'unroll'; a: AntE; s: SweetE } | { e: 'chew'; a: AntE; s: SweetE } | { e: 'chewed'; a: AntE; s: SweetE } | { e: 'ember'; a: AntE; s: SweetE[] }
  | { e: 'holeEmerge'; a: AntE; row: number; col: number } | { e: 'sealed'; s: SweetE; a: AntE } | { e: 'swallow'; s: SweetE; a: AntE } | { e: 'fortune'; s: SweetE; kind: 'sugar' | 'stars' | 'rush' }
  | { e: 'chomp'; s: SweetE; a: AntE } | { e: 'ladyHop'; a: AntE; from: number } | { e: 'shell'; a: AntE } | { e: 'stomp'; a: AntE; s: SweetE[] } | { e: 'centLane'; a: AntE; from: number } | { e: 'trem'; row: number } | { e: 'discTurn'; shot: ShotE }
  | { e: 'tunnelIn'; a: AntE; row: number; x: number } | { e: 'tunnelOut'; a: AntE; row: number; x: number } | { e: 'glare'; s: SweetE; a: AntE } | { e: 'nutSplit'; x: number; row: number; n: number } | { e: 'land'; a: AntE }
  | { e: 'decree'; a: AntE } | { e: 'royalTunnel'; a: AntE; from: number; fromX: number } | { e: 'arroz' }
  | { e: 'belt'; rows: number[]; turbo: boolean } | { e: 'bubble'; a: AntE } | { e: 'bubblePop'; a: AntE; burst: boolean } | { e: 'gummed'; a: AntE; s: SweetE } | { e: 'ungum'; s: SweetE }
  | { e: 'mmBoing'; s: SweetE; n: number } | { e: 'pudimLand'; x: number; row: number; n: number } | { e: 'windUp'; a: AntE } | { e: 'forkLift'; a: AntE; s: SweetE } | { e: 'gafHop'; a: AntE; from: number; fromX: number } | { e: 'gafLever'; a: AntE }
  | { e: 'caveWarn'; cells: { x: number; row: number }[] } | { e: 'caveIn'; x: number; row: number; kind: 'sweet' | 'shield' | 'sugar' | 'none' } | { e: 'unrock'; s: SweetE }
  | { e: 'screech'; a: AntE; n: number } | { e: 'horn'; a: AntE; s: SweetE } | { e: 'hornBreak'; a: AntE } | { e: 'wormUp'; a: AntE } | { e: 'jaw'; s: SweetE; a: AntE } | { e: 'toupDig'; a: AntE } | { e: 'toupUp'; a: AntE; from: number; fromX: number }
  | { e: 'spinWarn'; dir: number } | { e: 'spin'; moves: { s: SweetE; fromRow: number }[]; dir: number } | { e: 'manjarWave'; s: SweetE; n: number } | { e: 'flyEat'; a: AntE; c: CubeE } | { e: 'serve'; a: AntE; s: SweetE } | { e: 'kingSpin'; a: AntE } | { e: 'starfall'; s: SweetE; x: number; row: number } | { e: 'resist'; a: AntE; via: Via; weak: boolean }
  | { e: 'sting'; a: AntE; s: SweetE } | { e: 'scuttle'; a: AntE; from: number } | { e: 'chuva' } | { e: 'rumble' }
  | { e: 'munch'; a: AntE; s: SweetE } | { e: 'munchStart'; a: AntE; s: SweetE } | { e: 'cocoon'; a: AntE } | { e: 'hatch'; a: AntE } | { e: 'pollen'; a: AntE; row: number } | { e: 'flyTurn'; a: AntE; from: number }
  | { e: 'won' } | { e: 'lost' };

export interface BattleOpts {
  level: LevelDef | string;
  loadout: SweetId[];
  tiers?: Partial<Record<SweetId, Tier>>;
  auto?: boolean;
  startBonus?: number;
  power?: 0 | 1 | 2 | 3; // 0 = sem poder; 1 base; 2 turbinado; 3 tempestade
  powerKind?: PowerKind;
  seed?: number;
  checkpoint?: Checkpoint;
  seenAnts?: string[];
  hard?: boolean; // Modo Difícil
}
export interface Checkpoint { step: number; sugar: number; sweets: { type: SweetId; row: number; col: number }[]; slices: number; cards: number[]; kills: number }

export interface Stats { thefts: number; crossed: number; lostSweets: number; maxAlgodao: number; bestRoll: number; weddings: number; brigBoss: number; kills: number; placed: number; time: number; dodges: number; leaves: number; boings: number; pacocaWeds: number; moves: number; vespas: number; boias: number; bombs: number; powers: number; velas: number; mariposas: number; hypnos: number; sleeps: number; quentes: number; freezes: number; scoops: number; blocked: number; fireHits: number; pricks: number; quindims: number; sealed: number; discs: number; fortunes: number; chomps: number; glares: number; splits: number; cajus: number; bubbles: number; mmBoings: number; pudins: number; shields: number; pamonhas: number; jaws: number; manjars: number; sonhos: number; trufas: number }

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
  stats: Stats = { thefts: 0, crossed: 0, lostSweets: 0, maxAlgodao: 0, bestRoll: 0, weddings: 0, brigBoss: 0, kills: 0, placed: 0, time: 0, dodges: 0, leaves: 0, boings: 0, pacocaWeds: 0, moves: 0, vespas: 0, boias: 0, bombs: 0, powers: 0, velas: 0, mariposas: 0, hypnos: 0, sleeps: 0, quentes: 0, freezes: 0, scoops: 0, blocked: 0, fireHits: 0, pricks: 0, quindims: 0, sealed: 0, discs: 0, fortunes: 0, chomps: 0, glares: 0, splits: 0, cajus: 0, bubbles: 0, mmBoings: 0, pudins: 0, shields: 0, pamonhas: 0, jaws: 0, manjars: 0, sonhos: 0, trufas: 0 };
  powerKind: PowerKind = 'granulado';
  hard = false;
  trailUntil = [0, 0, 0, 0, 0];
  crumbs: Crumb[] = [];
  spatulaCd = 0;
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
    this.powerKind = o.powerKind ?? 'granulado';
    this.powerNeed = Math.round((this.powerKind === 'tamandua' ? STATS.tamandua.kills : this.powerKind === 'colher' ? STATS.colher.kills : this.powerKind === 'lua' ? STATS.lua.kills : this.powerKind === 'sol' ? STATS.sol.kills : this.powerKind === 'chuva' ? STATS.chuva.kills : this.powerKind === 'trem' ? STATS.trem.kills : this.powerKind === 'arroz' ? STATS.arroz.kills : STATS.power.kills) * (this.power >= 2 ? 0.75 : 1) * (this.level.mods?.power ?? 1));
    this.seen = new Set(o.seenAnts ?? []);
    for (let r = 0; r < ROWS; r++) this.grid.push(new Array(COLS).fill(null));
    for (let i = 0; i < STATS.sliceCount; i++) this.slices.push({ i, state: 'home', x: -1.5, z: 0, y: 0, t: 0, carrier: null });
    this.hard = !!o.hard;
    this.sugar = Math.round(this.level.startSugar * (this.hard ? STATS.hard.sugar : 1)) + (o.startBonus ?? 0);
    // os Doces de Ouro (prêmios do Modo Difícil) entram em qualquer fase fora dos tutoriais
    const cards = o.loadout.filter((id) => this.level.cards.includes(id) || (HARD_SWEETS.includes(id) && this.level.cards.length >= 4));
    this.cards = cards.map((id) => {
      const d = SWEETS[id];
      const bake = d.bake * (id === 'brigadeiro' && this.tier('brigadeiro') >= 1 ? 0.75 : id === 'limao' && this.tier('limao') >= 2 ? 0.7 : 1);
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

  /** formigas que levaram um doce e vão voltar */
  comeback: { kind: AntKind; row: number; at: number }[] = [];
  // ───────────── jogador ─────────────
  nibbles = 0;
  // Mundo 4 (noite)
  moonT = 0; moonOn = false; moonOffUntil = 0; lunaUntil = 0;
  lights: LightE[] = [];
  webs: WebE[] = [];
  private lightSrc: { x: number; row: number; r: number }[] = [];
  // Mundo 5 (gelo)
  blizT = 0; blizX = -1; sunUntil = 0;
  private blizHit = new Set<number>();
  // Mundo 6 (vulcão)
  eruptT = 0; eruptWarnT = 0; rainUntil = 0;
  eruptCells: { x: number; row: number }[] = [];
  goo: GooE[] = [];
  /** as casas que um doce cobre com o efeito dele (para desenhar no tabuleiro); null se ele não tem área */
  areaOf(type: SweetId, row: number, col: number): [number, number][] | null {
    const out: [number, number][] = [];
    const put = (r: number, c: number) => { if (this.level.rows.includes(r) && c >= 0 && c < COLS && !out.some(([x, y]) => x === r && y === c)) out.push([r, c]); };
    const ahead = (rows: number[], from: number, to: number) => { for (const r of rows) for (let c = from; c <= to; c++) put(r, c); };
    switch (type) {
      case 'guardaChuva': ahead([row - 1, row, row + 1], col - 1, col + (this.tier('guardaChuva') >= 3 ? 2 : 1)); break;
      case 'chocolateQuente': case 'chocMarsh': {
        const R = (type === 'chocMarsh' ? 2.2 : STATS.chocolateQuente.r) + (this.tier('chocolateQuente') >= 1 ? 0.4 : 0);
        for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if ((c - col) ** 2 + (r - row) ** 2 <= R * R) put(r, c);
        break;
      }
      case 'suspiro': case 'tortaLimao': {
        const R = STATS.suspiro.r * (this.tier('suspiro') >= 3 ? 1.35 : 1);
        ahead([row - 1, row, row + 1], col, col + Math.floor(R + 0.3));
        if (type === 'tortaLimao') ahead([row], col + 1, col + Math.max(1, Math.floor(STATS.limao.range * (this.tier('limao') >= 1 ? 1.3 : 1))));
        break;
      }
      case 'limao': ahead([row], col + 1, col + Math.max(1, Math.floor(STATS.limao.range * (this.tier('limao') >= 1 ? 1.3 : 1)))); break;
      case 'pirulito': ahead([row], col + 1, col + Math.floor(STATS.pirulito.range)); break;
      case 'olhoSogra': ahead([row - 1, row, row + 1], col, col + Math.floor(STATS.olhoSogra.r * (this.tier('olhoSogra') >= 3 ? 1.6 : 1))); break;
      case 'casadinho': ahead([row - 1, row, row + 1], col, col + Math.floor(STATS.casadinho.range)); break;
      case 'manjar': ahead([row], col, col + Math.floor(STATS.manjar.r)); break;
      default: return null;
    }
    return out;
  }
  /** Mundo 6: algum Guarda-Chuva cobre essa casa? */
  covered(col: number, row: number): boolean {
    for (const s of this.sweets) {
      if (s.type !== 'guardaChuva' || (s.state !== 'idle' && s.state !== 'return')) continue;
      const dc = col - s.col;
      if (Math.abs(row - s.row) <= 1 && dc >= -1 && dc <= (this.tier('guardaChuva') >= 3 ? 2 : 1)) return true;
    }
    return false;
  }
  /** Mundo 4: tem luz nessa casa? (bolo, velas, estrelas, lua) */
  lit(x: number, row: number): boolean {
    if (!this.level.night) return true;
    if (this.moonOn || this.time < this.lunaUntil) return true;
    if (x <= STATS.night.cake) return true;
    for (const L of this.lightSrc) { const dx = x - L.x, dy = row - L.row; if (dx * dx + dy * dy <= L.r * L.r) return true; }
    for (const L of this.lights) { const dx = x - L.x, dy = row - L.row; if (dx * dx + dy * dy <= L.r * L.r) return true; }
    return false;
  }
  /** a formiga está à vista? (no escuro só aparecem os olhinhos) */
  visible(a: AntE) { return this.lit(a.x, a.row); }
  isIce(row: number) { return !!this.level.ice?.includes(row); }
  /** Mundo 5: o doce está perto de um Chocolate Quente? (não congela) */
  warm(x: number, row: number): boolean {
    for (const s of this.sweets) {
      if ((s.type !== 'chocolateQuente' && s.type !== 'chocMarsh') || (s.state !== 'idle' && s.state !== 'return')) continue;
      const r = (s.type === 'chocMarsh' ? 2.2 : STATS.chocolateQuente.r) + (this.tier('chocolateQuente') >= 1 ? 0.4 : 0);
      const dx = x - s.x, dy = row - s.row;
      if (dx * dx + dy * dy <= r * r) return true;
    }
    return false;
  }
  isLiquid(row: number) { return !!this.level.liquid?.includes(row); }
  canPlace(id: SweetId, row: number, col: number): 'ok' | 'wed' | 'sugar' | 'oven' | 'row' | 'busy' | 'water' | 'boia' {
    const card = this.cards.find((c) => c.id === id);
    if (!card) return 'row';
    if (!this.level.rows.includes(row) || col < 0 || col >= COLS) return 'row';
    const there = this.grid[row][col];
    const liquid = this.isLiquid(row);
    if (id === 'rosquinha' && !liquid) return 'row';
    if (there && there.type === 'rosquinha' && id !== 'rosquinha') {
      if (there.state !== 'idle') return 'busy';
      if (card.cd > 0) return 'oven';
      if (this.sugar < card.cost) return 'sugar';
      return 'boia';
    }
    if (!there && liquid && id !== 'rosquinha') return 'water';
    if (there) {
      if (!weddingOf(there.type, id) || there.state !== 'idle') return 'busy';
    }
    if (card.cd > 0) return 'oven';
    if (this.sugar < card.cost) return 'sugar';
    return there ? 'wed' : 'ok';
  }

  place(id: SweetId, row: number, col: number): boolean {
    const ok = this.canPlace(id, row, col);
    if (ok !== 'ok' && ok !== 'wed' && ok !== 'boia') {
      this.events.push({ e: 'cant', why: ok, row, col });
      return false;
    }
    const card = this.cards.find((c) => c.id === id)!;
    this.sugar -= card.cost;
    card.cd = card.bake;
    if (ok === 'boia') {
      this.removeSweet(this.grid[row][col]!);
      const s = this.addSweet(id, row, col, true);
      s.boia = true;
      this.stats.placed++;
      this.events.push({ e: 'onBoia', s });
      return true;
    }
    if (id === 'rosquinha') this.stats.boias++;
    if (id === 'vela') this.stats.velas++;
    if (ok === 'wed') {
      this.marry(this.grid[row][col]!, id);
      return true;
    }
    this.addSweet(id, row, col, true);
    this.stats.placed++;
    return true;
  }

  private marry(old: SweetE, id: SweetId) {
    const w = weddingOf(old.type, id)!;
    const { row, col } = old;
    const boia = old.boia;
    this.removeSweet(old);
    const s = this.addSweet(w.out, row, col, true);
    s.boia = boia;
    this.stats.weddings++;
    if (w.out === 'brigPacoca') this.stats.pacocaWeds++;
    this.events.push({ e: 'wedding', s, a: old.type, b: id });
  }

  /** Espátula: muda um doce de lugar (ou leva um até o par dele: casamento!) */
  canMove(fr: number, fc: number, tr: number, tc: number): 'ok' | 'wed' | 'no' | 'cd' {
    if (!this.level.spatula) return 'no';
    if (this.spatulaCd > 0) return 'cd';
    const s = this.grid[fr]?.[fc];
    if (!s || s.state !== 'idle' || s.grabbers.length || s.dizzy > 0) return 'no';
    if (!this.level.rows.includes(tr) || tc < 0 || tc >= COLS || (tr === fr && tc === fc)) return 'no';
    const there = this.grid[tr][tc];
    if (there && there.type === 'rosquinha' && s.type !== 'rosquinha') return there.state === 'idle' ? 'ok' : 'no';
    if (there) return there.state === 'idle' && weddingOf(there.type, s.type) ? 'wed' : 'no';
    if (this.isLiquid(tr) && !s.boia && s.type !== 'rosquinha') return 'no';
    if (!this.isLiquid(tr) && s.type === 'rosquinha') return 'no';
    return 'ok';
  }
  moveSweet(fr: number, fc: number, tr: number, tc: number): boolean {
    const ok = this.canMove(fr, fc, tr, tc);
    if (ok !== 'ok' && ok !== 'wed') return false;
    const s = this.grid[fr][fc]!;
    this.spatulaCd = STATS.spatula;
    this.stats.moves++;
    if (ok === 'wed') { this.removeSweet(s); this.marry(this.grid[tr][tc]!, s.type); return true; }
    const dest = this.grid[tr][tc];
    if (dest && dest.type === 'rosquinha') { this.removeSweet(dest); s.boia = true; }
    else if (!this.isLiquid(tr) && s.boia) s.boia = false;
    this.grid[fr][fc] = null;
    s.row = tr; s.col = tc; s.z = tr; s.x = tc;
    this.grid[tr][tc] = s;
    this.events.push({ e: 'moved', s, fromRow: fr, fromCol: fc });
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
    this.stats.powers++;
    if (this.powerKind === 'arroz') {
      // Chuva de Arroz: como na saída dos noivos — machuca, atordoa e empurra todo mundo para trás
      const R = STATS.arroz;
      const m = this.power >= 3 ? 1.4 : 1;
      this.events.push({ e: 'arroz' });
      for (const a of this.ants) {
        if (!this.targetable(a)) continue;
        const boss = ANTS[a.kind].boss;
        this.damage(a, (boss ? R.boss : R.dmg) * m, true);
        if (a.state === 'dead' || boss) continue;
        a.stun = Math.max(a.stun, R.stun);
        if (a.state === 'walk' || a.state === 'emerge') a.x = Math.min(EXIT_X - 0.4, a.x + R.push * (this.power >= 2 ? 1.3 : 1));
      }
      return true;
    }
    if (this.powerKind === 'trem') {
      // o trenzinho de biscoito passa na faixa e atropela tudo
      const T = STATS.trem;
      const m = this.power >= 3 ? 1.4 : 1;
      this.events.push({ e: 'trem', row });
      for (const a of this.ants) if (a.row === row && (this.targetable(a) || a.state === 'dig' || a.state === 'emerge')) { if (a.state === 'dig') a.state = 'walk'; this.damage(a, (ANTS[a.kind].boss ? T.boss : T.dmg) * m, true); }
      for (const w of [...this.webs]) if (w.row === row) { this.webs.splice(this.webs.indexOf(w), 1); this.events.push({ e: 'webBreak', w }); }
      return true;
    }
    if (this.powerKind === 'chuva') {
      // Chuva de Groselha: esfria o vulcão, solta os doces grudados e deixa os bichos lentos
      const L = STATS.chuva;
      const m = this.power >= 3 ? 1.4 : 1;
      this.rainUntil = this.time + L.time * (this.power >= 2 ? 1.25 : 1);
      this.eruptCells = []; this.eruptT = 0;
      for (const sw of this.sweets) if (sw.caramel! > 0) { sw.caramel = 0; this.events.push({ e: 'uncaramel', s: sw }); }
      this.events.push({ e: 'chuva' });
      for (const a of this.ants) {
        if (!this.targetable(a)) continue;
        const boss = ANTS[a.kind].boss;
        this.damage(a, L.dmg * m * (boss ? 2 : 1), true);
        if (a.state !== 'dead') a.slow = Math.max(a.slow, L.slow);
      }
      return true;
    }
    if (this.powerKind === 'sol') {
      // Sol de Verão: o gelo derrete, a nevasca acaba e os bichos suam e ficam lentos
      const L = STATS.sol;
      const m = this.power >= 3 ? 1.4 : 1;
      this.sunUntil = this.time + L.time * (this.power >= 2 ? 1.25 : 1);
      this.blizX = -1; this.blizT = 0;
      for (const sw of this.sweets) if (sw.ice! > 0) { sw.ice = 0; this.events.push({ e: 'thaw', s: sw }); }
      this.events.push({ e: 'sol' });
      for (const a of this.ants) {
        if (!this.targetable(a)) continue;
        const boss = ANTS[a.kind].boss;
        this.damage(a, L.dmg * m * (boss ? 2 : 1), true);
        if (a.state !== 'dead') a.slow = Math.max(a.slow, L.slow);
      }
      return true;
    }
    if (this.powerKind === 'lua') {
      // Lua Cheia: tudo se ilumina e os bichos ficam ofuscados
      const L = STATS.lua;
      const m = this.power >= 3 ? 1.4 : 1;
      this.lunaUntil = this.time + L.time * (this.power >= 2 ? 1.25 : 1);
      this.events.push({ e: 'lua' });
      for (const a of this.ants) {
        if (!this.targetable(a)) continue;
        const boss = ANTS[a.kind].boss;
        this.damage(a, L.dmg * m * (boss ? 2 : 1), true);
        if (a.state !== 'dead') a.stun = Math.max(a.stun, boss ? 1.2 : L.stun);
      }
      return true;
    }
    if (this.powerKind === 'colher') {
      // a vovó bate a colher na mesa: todo mundo (que não voa) fica tonto
      const C = STATS.colher;
      const m = this.power >= 3 ? 1.4 : 1;
      this.events.push({ e: 'colher' });
      for (const a of this.ants) {
        if (!this.targetable(a) || a.state === 'fly') continue;
        const boss = ANTS[a.kind].boss;
        this.damage(a, C.dmg * m * (boss ? 2 : 1), true);
        if (a.state !== 'dead') a.stun = Math.max(a.stun, boss ? 1.6 : C.stun);
      }
      return true;
    }
    if (this.powerKind === 'tamandua') {
      // a língua do tamanduá varre a faixa inteira
      const T = STATS.tamandua;
      const m = this.power >= 3 ? 1.4 : 1;
      this.events.push({ e: 'tamandua', row });
      for (const a of this.ants) if (a.row === row && (this.targetable(a) || a.state === 'dig')) { if (a.state === 'dig') { a.state = 'walk'; } this.damage(a, (ANTS[a.kind].boss ? T.boss : T.dmg) * m, true); }
      return true;
    }
    const r = this.power >= 3 ? 1.5 : 1.0;
    const dmg = STATS.power.dmg * (this.power >= 3 ? 1.4 : 1);
    this.events.push({ e: 'power', row, col, r });
    for (const a of this.ants) {
      if (!this.targetable(a)) continue;
      if (Math.abs(a.row - row) <= Math.round(r) && Math.abs(a.x - col) <= r + 0.5) this.damage(a, ANTS[a.kind].boss ? dmg * 1.5 : dmg, true);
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
      fromX: col, fromY: 0, retT: 0, vx: 0, blast: 0, scared: 0, born: this.time, trail0: col, boia: false,
      cd: type === 'algodao' ? (this.tier('algodao') >= 1 ? 2.5 : (d.algodao.first ?? 6)) : type === 'cupcake' ? 0.6 : type === 'beijinho' ? 0.8 : type === 'casadinho' ? 1.2 : type === 'churros' || type === 'churrosChoc' ? 0.8 : 0,
    };
    if (type === 'casquinha' || type === 'casquinhaTrufada') s.hits = STATS.casquinha.scoops + (this.tier('casquinha') >= 3 ? 1 : 0);
    if (type === 'napolitano') s.cd = STATS.napolitano.first * (this.tier('napolitano') >= 1 ? 0.5 : 1);
    if (type === 'quindim' || type === 'quindimCoco') s.cd = STATS.quindim.first * (this.tier('quindim') >= 1 ? 0.5 : 1);
    if (type === 'balaPicante' || type === 'cupcakePimenta') s.cd = 0.8;
    if (type === 'biscoitoSorte') s.cd = STATS.biscoitoSorte.first;
    if (type === 'cajuzinho' || type === 'cajuCoco') s.cd = STATS.cajuzinho.first * (this.tier('cajuzinho') >= 1 ? 0.5 : 1);
    if (type === 'olhoSogra') s.cd = 2;
    if (type === 'chiclete') s.cd = 1.5;
    if (type === 'confete' || type === 'pudim') s.cd = 0.6;
    if (type === 'mariaMole') s.cd = STATS.mariaMole.react;
    if (type === 'balaDeCoco') s.cd = 0.6;
    if (type === 'pamonha') s.cd = STATS.pamonha.first * (this.tier('pamonha') >= 1 ? 0.5 : 1);
    if (type === 'quebraQueixo') s.cd = 0;
    if (type === 'trufa') s.cd = 0.8;
    if (type === 'cupcakeOuro') s.cd = 0.6;
    if (type === 'algodaoArcoIris') s.cd = STATS.algodaoArcoIris.first * (this.tier('algodaoArcoIris') >= 1 ? 0.5 : 1);
    if (type === 'estrelaCadente') s.cd = 3;
    if (type === 'manjar') s.cd = 2;
    if (type === 'sonho') s.cd = STATS.sonho.first * (this.tier('sonho') >= 1 ? 0.5 : 1);
    if (type === 'camafeu' || type === 'camafeuGlace') s.cd = 0.7;
    if (type === 'gengibre' || type === 'gengibreGlace') s.cd = 0.6;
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
  private weight(s: SweetE) { return SWEETS[s.type].weight + (s.type === 'paoDeMel' && this.tier('paoDeMel') >= 2 ? 1 : 0) + ((s.type === 'peDeMoleque' || s.type === 'guardaChuva' || s.type === 'wafer' || s.type === 'paoDeLo') && this.tier(s.type) >= 2 ? 1 : 0) + (s.caramel! > 0 ? 2 : 0); }
  /** força de quem está puxando (a soldado vale por duas) */
  private pull(s: SweetE) { return s.grabbers.reduce((m, g) => m + (g.kind === 'empilhadeira' ? 4 : g.kind === 'garcom' ? 1.5 : g.kind === 'rinoceronte' && g.cap <= 0 ? 2 : g.kind === 'ieti' ? 3 : g.kind === 'soldado' || (g.kind === 'besouro' && g.cap <= 0) ? 2 : g.kind === 'correicao' ? 0.5 : 1), 0); }
  /** a cada mundo os bichos ficam 10% mais resistentes (os chefes já são ajustados à mão) */
  /** pedido da usuária: todos os bichos com um pouco mais de vida (chefões ainda mais) */
  private toughness(boss?: boolean) {
    // quem chega longe já comprou os upgrades da loja: os bichos acompanham
    const r = this.level.endless ? 3 : worldRank(this.level.world);
    const k = r >= 7 ? (boss ? 1.9 : 2.3) : r >= 5 ? (boss ? 1.5 : 1.6) : r >= 3 ? (boss ? 1.15 : 1.35) : (boss ? 1.1 : 1.15);
    // Modo Difícil: quem joga já tem tudo no máximo, então os primeiros mundos ganham bem mais força
    const hk = !this.hard ? 1 : r <= 1 ? 2.2 : r <= 2 ? 3.0 : r <= 4 ? 2.5 : r <= 6 ? 1.9 : r <= 8 ? 1.35 : 1.3;
    // modo normal mais duro do Mundo 2 em diante (uma pessoa joga melhor que os robôs de teste)
    const N = STATS.normal, nr = (r >= 9 ? N.secret : r >= 7 ? N.late : r >= 5 ? N.mid : 1) * (r === 9 ? N.w21 : 1);
    const nd = !this.hard && r >= 2 && !this.level.endless ? (boss ? N.boss : N.hp) * nr * (N.per[this.level.id] ?? 1) : 1;
    return nd * this.toughness1(boss) * k * (this.hard ? hk * (STATS.hard.ease[this.level.id] ?? 1) * (boss ? STATS.hard.boss / STATS.hard.hp : 1) : 1);
  }
  private toughness1(boss?: boolean) {
    const m = this.level.mods?.hp ?? 1;
    if (this.level.endless) return boss ? 0.6 + 0.04 * Math.max(0, this.stepIndex) : (0.9 + 0.06 * Math.max(0, this.stepIndex)) * m;
    return this.toughness0(boss) * (boss ? 1 : m);
  }
  private toughness0(boss?: boolean) { const w = worldRank(this.level.world); return boss ? 1 : w === 1 ? 1.45 : 1 + 0.1 * (w - 1) + (w >= 9 ? 0.35 : 0); }
  private grabbable(s: SweetE) { return SWEETS[s.type].weight > 0; }

  private spawnAnt(kind: AntKind, row: number, x: number): AntE {
    const d = ANTS[kind];
    const a: AntE = {
      id: this.nid++, kind, row, x, z: row, y: 0, hp: d.hp * this.toughness(d.boss), maxHp: d.hp * this.toughness(d.boss), cap: (d.cap ?? 0) * this.toughness(d.boss), state: kind === 'mineira' || kind === 'minhoca' ? 'dig' : ANTS[kind].boss ? 'boss' : kind === 'vespa' || kind === 'mariposa' || kind === 'alada' || kind === 'morcego' || kind === 'mosca' ? 'fly' : 'walk',
      t: this.rng.next() * 10, slow: 0, stun: 0, grab: null, slice: null, slot: 0, deadT: 0, vy: 0, vx: 0, spin: 0, wait: 0, lastHit: 0, skip: 0,
      bossPhase: 'walk', bossT: 0, slamCd: 7, whistleCd: 11, angry: false, flickT: 0, shield: true,
      capPhase: 'sail', capT: 0, cannonCd: 6, summonCd: 12, sticky: 0, ballHits: 0,
      turned: new Set(), jumped: false, hopT: 0, hopFrom: 0, pushCd: 0, crumbed: new Set(), dodgeCd: 0, lagPhase: 'crawl', lagT: 0, flyCd: 4.5, pollenCd: 6,
    };
    if (kind === 'aranhinha') this.spiderAim(a, true);
    if (kind === 'aranha') { a.arPhase = 'walk'; a.cannonCd = 6; a.summonCd = 11; }
    if (kind === 'tatu') a.rolling = true;
    if (kind === 'escorpiao') { a.cannonCd = 7; a.summonCd = 12; a.flyCd = 10; }
    if (kind === 'rainha') { a.cannonCd = 16; a.summonCd = 10; a.flyCd = 12; }
    if (kind === 'alada') a.y = 1;
    if (kind === 'morcego') { a.y = 1; a.pollenCd = 2 + this.rng.next() * 2; }
    if (kind === 'minhoca') a.hopFrom = STATS.minhoca.lo + this.rng.next() * (STATS.minhoca.hi - STATS.minhoca.lo);
    if (kind === 'toupeira') { a.flyCd = STATS.toupeira.dig; a.summonCd = 12; }
    if (kind === 'mosca') a.y = 1;
    if (kind === 'escaravelho') { a.flyCd = STATS.escaravelho.spin; a.summonCd = 10; }
    if (kind === 'rinoceronte') a.pushCd = 0;
    this.ants.push(a);
    if (ANTS[kind].boss) this.boss = a;
    if (!this.seen.has(kind)) { this.seen.add(kind); this.events.push({ e: 'newAnt', kind }); }
    this.events.push({ e: 'spawn', a });
    if (kind === 'mineira' || kind === 'minhoca') this.events.push({ e: 'dig', a });
    return a;
  }

  private targetable(a: AntE) { return !(a.kind === 'toupeira' && (a.tunT ?? 0) > 0) && a.state !== 'dead' && a.state !== 'gone' && a.state !== 'dig' && a.state !== 'launched' && a.state !== 'tunnel' && !((a.kind === 'aranhinha' || a.kind === 'aranha') && a.y > 1.3); }

  /** doce casado herda os upgrades da loja dos dois doces que o formaram */
  wedBoost(type: SweetId) {
    const w = WEDDINGS.find((x) => x.out === type);
    if (!w) return 1;
    return [1, 1.2, 1.5, 2.05][Math.max(this.tier(w.a), this.tier(w.b))];
  }
  /** o tiro saiu de um doce casado? (doce casado é especial: nenhum bicho resiste a ele) */
  private wedShot(sh: ShotE) {
    const x = sh as ShotE & { wed?: boolean };
    if (x.wed == null) { const src = this.sweets.find((o) => o.id === sh.from); x.wed = !!src && WED_OUT.has(src.type); }
    return x.wed;
  }
  /** última vez que cada bicho mostrou que resistiu (para não encher a tela de avisos) */
  private resistT = new Map<number, number>();
  private hypImm = new Map<number, number>();
  private holdCd = new Map<number, number>();
  damage(a: AntE, dmg: number, area = false, via?: Via, wed = false) {
    if (!this.targetable(a) && a.state !== 'launched') return;
    // cada bicho resiste (ou é fraco) a um tipo de ataque: tiro reto, pipoca/por cima ou explosão
    // doce casado não sofre resistência, mas aproveita o ponto fraco do bicho
    let rk = via ? ANTS[a.kind].resist?.[via] : undefined;
    if (wed && rk != null && rk < 1) rk = undefined;
    if (rk != null && rk !== 1) {
      dmg *= rk;
      if (this.time - (this.resistT.get(a.id) ?? -9) > 0.7) { this.resistT.set(a.id, this.time); this.events.push({ e: 'resist', a, via: via!, weak: rk > 1 }); }
    }
    if (a.kind === 'sargento' && a.shield && !area) dmg *= 0.35;
    // a guarda real protege a Rainha: com guarda viva logo à frente dela na faixa, os tiros retos perdem força
    if (a.kind === 'rainha' && !area && this.ants.some((g) => g.kind === 'guarda' && g.row === a.row && this.targetable(g) && g.x < a.x && a.x - g.x < 2.2)) {
      dmg *= 0.5;
      if (this.time - (this.resistT.get(a.id) ?? -9) > 0.7) { this.resistT.set(a.id, this.time); this.events.push({ e: 'resist', a, via: via ?? 'granulado', weak: false }); }
    }
    if (a.kind === 'lagarta' && a.lagPhase === 'cocoon') return;
    if (a.kind === 'lagarta' && a.lagPhase === 'fly') dmg *= 2.1; // asas delicadas
    if (a.kind === 'besourao' && a.capPhase === 'sink') return;
    if (a.kind === 'besourao' && a.capPhase === 'sail' && !area) dmg *= 0.5;
    if (a.kind === 'tatu' && a.rolling) dmg *= STATS.tatu.armor;
    if (a.kind === 'caracol' && !area) {
      const C = STATS.caracol;
      if ((a.hideT ?? 0) > 0) dmg *= C.armor;
      else if ((a.hideCd ?? 0) <= 0 && a.state === 'walk') { a.hideT = C.hide; a.hideCd = C.cd; this.events.push({ e: 'shell', a }); }
    }
    if (a.cap > 0 && !((a.kind === 'sauva' || a.kind === 'besouro' || a.kind === 'guarda') && area)) {
      a.cap -= dmg;
      if (a.cap <= 0) {
        dmg = -a.cap; a.cap = 0;
        if (a.kind === 'sauva') { this.stats.leaves++; this.events.push({ e: 'leafDrop', a }); } else if (a.kind === 'besouro') this.events.push({ e: 'ballBreak', a }); else this.events.push({ e: 'capPop', a });
      } else dmg = 0;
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
    if (a.kind === 'vespa') this.stats.vespas++;
    if (a.kind === 'mariposa') this.stats.mariposas++;
    if (this.power > 0) { const was = this.powerReady(); this.powerCharge = Math.min(this.powerNeed, this.powerCharge + (a.kind === 'correicao' ? 1 / 3 : 1)); if (!was && this.powerReady()) this.events.push({ e: 'powerReady' }); }
    this.events.push({ e: 'die', a });
    if (ANTS[a.kind].boss) this.events.push({ e: 'bossDown', a });
    if (a.kind === 'brasinha') this.emberBurst(a);
    if (!ANTS[a.kind].boss && this.rng.next() < 0.22) this.dropCube(a.x, a.row, 10, 'ant');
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
      if ((s.state === 'carried' || s.state === 'lifting') && this.pull(s) < this.weight(s)) {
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

  // ───────────── Mundo Secreto III: a mesa giratória ─────────────
  spinT = 0; spinWarnT = 0; spinDir = 1;
  private spinTick(dt: number) {
    if (this.spinWarnT > 0) { this.spinWarnT -= dt; if (this.spinWarnT <= 0) this.spinNow(); return; }
    if (!this.level.spin) return;
    this.spinT += dt;
    if (this.spinT >= this.level.spin.every) { this.spinT = 0; this.spinWarn(); }
  }
  spinWarn() {
    if (this.spinWarnT > 0) return;
    this.spinDir = this.rng.next() < 0.5 ? 1 : -1;
    this.spinWarnT = STATS.spin.warn;
    this.events.push({ e: 'spinWarn', dir: this.spinDir });
  }
  /** a mesa gira: em cada coluna, os doces parados passam para a faixa seguinte (a última volta para a primeira) */
  spinNow() {
    const rows = [...this.level.rows].sort((p, q) => p - q);
    if (rows.length < 2) return;
    const moves: { s: SweetE; fromRow: number }[] = [];
    for (let c = 0; c < COLS; c++) {
      const mov = rows.map((r) => this.grid[r][c]).filter((sw): sw is SweetE => !!sw && sw.state === 'idle' && !sw.grabbers.length);
      for (const sw of mov) this.grid[sw.row][c] = null;
      for (const sw of mov) {
        const i = rows.indexOf(sw.row);
        const to = rows[(i + this.spinDir + rows.length) % rows.length];
        const dest = this.grid[to][c] ? sw.row : to;
        if (this.grid[dest][c]) { this.grid[sw.row][c] = sw; continue; }
        if (dest !== sw.row) moves.push({ s: sw, fromRow: sw.row });
        sw.row = dest; sw.z = dest; this.grid[dest][c] = sw;
      }
    }
    this.events.push({ e: 'spin', moves, dir: this.spinDir });
  }

  // ───────────── Mundo Secreto II: desmoronamentos ─────────────
  caveT = 0; caveWarnT = 0; caveCells: { x: number; row: number }[] = [];
  private caveTick(dt: number) {
    const C = this.level.cave;
    if (this.caveCells.length) {
      this.caveWarnT -= dt;
      if (this.caveWarnT <= 0) { const cells = this.caveCells; this.caveCells = []; for (const c of cells) this.landRock(c.x, c.row); }
      return;
    }
    if (!C) return;
    this.caveT += dt;
    if (this.caveT >= C.every) { this.caveT = 0; this.caveNow(C.n); }
  }
  /** o teto da caverna avisa onde as pedras de rapadura vão cair (metade mira nos doces) */
  caveNow(n: number, near?: { x: number; row: number }) {
    if (this.caveCells.length) return;
    const rows = this.level.rows;
    const used = new Set<string>();
    const targets = this.sweets.filter((o) => o.state === 'idle' && !(o.rock! > 0));
    for (let i = 0; i < n; i++) {
      let x = 0, row = rows[0];
      for (let k = 0; k < 8; k++) {
        if (near) { x = Math.max(0, Math.min(8, Math.round(near.x) - 1 + this.rng.int(3))); row = rows.includes(near.row + (i % 3) - 1) ? near.row + (i % 3) - 1 : near.row; }
        else if (targets.length && this.rng.next() < 0.5) { const t = targets[this.rng.int(targets.length)]; x = t.col; row = t.row; }
        else { x = this.rng.int(8); row = rows[this.rng.int(rows.length)]; }
        if (!used.has(x + ',' + row)) break;
      }
      used.add(x + ',' + row);
      this.caveCells.push({ x, row });
    }
    this.caveWarnT = STATS.cave.warn;
    this.events.push({ e: 'caveWarn', cells: [...this.caveCells] });
  }
  private landRock(x: number, row: number) {
    const C = STATS.cave;
    for (const a of this.ants) if (this.targetable(a) && a.state !== 'fly' && a.row === row && Math.abs(a.x - x) < 0.6) { this.damage(a, C.dmg, true); if (a.state !== 'dead' && !ANTS[a.kind].boss) a.stun = Math.max(a.stun, C.stun); }
    const sw = this.grid[row]?.[x];
    if (sw && sw.state === 'idle') {
      if (sw.type === 'rapadura') {
        this.stats.shields++;
        const n = this.tier('rapadura') >= 2 ? 2 : 1;
        for (let i = 0; i < n; i++) this.dropCube(x + i * 0.2, row, C.sugar, 'sweet');
        this.events.push({ e: 'caveIn', x, row, kind: 'shield' });
        return;
      }
      sw.rock = C.bury;
      this.events.push({ e: 'caveIn', x, row, kind: 'sweet' });
      return;
    }
    if (!sw) { this.dropCube(x, row, C.sugar, 'sweet'); this.events.push({ e: 'caveIn', x, row, kind: 'sugar' }); return; }
    this.events.push({ e: 'caveIn', x, row, kind: 'none' });
  }

  // ───────────── Mundo Secreto I: esteiras ─────────────
  beltT = 0;
  private roboGo(a: AntE, dt: number) {
    // a formiga de corda corre, para para dar corda e corre de novo
    const R = STATS.robo;
    a.windT = (a.windT ?? this.rng.next() * R.go) + dt;
    const cyc = R.go + R.wind;
    if (a.windT >= cyc) a.windT -= cyc;
    const winding = a.windT > R.go;
    if (winding && a.windT - dt <= R.go) this.events.push({ e: 'windUp', a });
    return winding ? 0 : 1;
  }
  private isBelt(row: number) { return !!this.level.belts?.includes(row); }
  private beltTick(dt: number) {
    this.beltT += dt;
    if (this.beltT < (this.level.beltEvery ?? STATS.belt.every)) return;
    this.beltT = 0;
    this.beltShift(false);
  }
  /** as esteiras andam uma casa: os doces parados vão uma casa para trás (para perto do bolo) */
  beltShift(turbo: boolean) {
    const rows = (this.level.belts ?? []).filter((r) => this.level.rows.includes(r));
    for (const r of rows) for (let c = 1; c < COLS; c++) {
      const sw = this.grid[r][c];
      if (!sw || sw.state !== 'idle' || sw.grabbers.length || this.grid[r][c - 1]) continue;
      this.grid[r][c] = null; this.grid[r][c - 1] = sw;
      sw.fromX = sw.x; sw.col = c - 1; sw.state = 'return'; sw.retT = 0;
    }
    if (rows.length) this.events.push({ e: 'belt', rows, turbo });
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
    this.pending = st.spawns.map((sp) => ({ at: sp.t, kind: sp.kind, row: sp.row, n: this.hard && !ANTS[sp.kind].boss ? Math.ceil((sp.n ?? 1) * STATS.hard.more) : sp.n ?? 1 })).sort((a, b) => a.at - b.at);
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
    // formigas que levaram um doce voltando
    for (let i = this.comeback.length - 1; i >= 0; i--) {
      const c = this.comeback[i];
      if (c.at > this.time) continue;
      this.comeback.splice(i, 1);
      const a = this.spawnAnt(c.kind, this.level.rows.includes(c.row) ? c.row : this.pickRow(), SPAWN_X);
      a.back = true;
    }
    if (this.level.night) this.nightTick(dt);
    if (this.level.blizzard) this.blizzardTick(dt);
    if (this.level.volcano) this.volcanoTick(dt);
    if (this.level.belts) this.beltTick(dt);
    if (this.level.cave || this.caveCells.length) this.caveTick(dt);
    if (this.level.spin || this.spinWarnT > 0) this.spinTick(dt);
    if (this.goo.length) this.goo = this.goo.filter((g) => g.until > this.time);
    if (this.level.world === 81) this.stats.sonhos = Math.max(this.stats.sonhos, this.sweets.filter((x) => x.type === 'sonho' && x.state !== 'gone').length);
    if (this.level.world === 51) this.stats.pamonhas = Math.max(this.stats.pamonhas, this.sweets.filter((x) => x.type === 'pamonha' && x.state !== 'gone').length);
    if (this.level.world === 8) this.stats.cajus = Math.max(this.stats.cajus, this.sweets.filter((x) => (x.type === 'cajuzinho' || x.type === 'cajuCoco') && x.state !== 'gone').length);
    if (this.level.world === 5) this.stats.quentes = Math.max(this.stats.quentes, this.sweets.filter((x) => (x.type === 'chocolateQuente' || x.type === 'chocMarsh') && x.state !== 'gone').length);
    // passos
    this.stepT += dt;
    if (this.waitingNext) {
      if (this.stepT >= 0 && this.stepIndex + 1 < this.level.steps.length) this.startStep();
    } else {
      while (this.pending.length && this.pending[0].at <= this.stepT) {
        const p = this.pending.shift()!;
        const row = p.row ?? this.pickRow();
        for (let i = 0; i < p.n; i++) { const a = this.spawnAnt(p.kind, row, SPAWN_X + i * 0.5 + (p.kind === 'sargento' ? 0.6 : 0)); if (this.level.holes && a.state === 'walk' && this.rng.next() < STATS.holes.chance) this.fromHole(a); }
        this.stepSpawned++;
      }
      if (!this.pending.length) {
        const st = this.level.steps[this.stepIndex];
        const left = this.alive().length;
        if (st.final) {
          if (left === 0 && !this.comeback.length && !this.slices.some((s) => s.state === 'carried' || s.state === 'return')) this.win();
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
    // espátula, trilhas de cheiro (batedora) e farelo
    if (this.spatulaCd > 0) this.spatulaCd = Math.max(0, this.spatulaCd - dt);
    for (let r = 0; r < 5; r++) if (this.trailUntil[r] > this.time && this.sweets.some((x) => x.row === r && x.type === 'limao' && x.state === 'idle')) this.trailUntil[r] = 0;
    this.crumbs = this.crumbs.filter((c) => c.until > this.time);
    // forno
    for (const c of this.cards) if (c.cd > 0) { c.cd -= dt; if (c.cd <= 0) { c.cd = 0; this.events.push({ e: 'baked', id: c.id }); } }
    this.updateSweets(dt);
    this.updateAnts(dt);
    this.updateShots(dt);
    this.updateCubes(dt);
    this.updateSlices(dt);
    if (this.slicesLeft() <= 0) this.lose();
  }

  private blizzardTick(dt: number) {
    const B = STATS.blizzard;
    if (this.time < this.sunUntil) return;
    if (this.blizX < 0) {
      this.blizT += dt;
      if (this.blizT >= B.every) { this.blizT = 0; this.blizX = 9.8; this.blizHit.clear(); this.events.push({ e: 'blizzard', on: true }); }
      return;
    }
    this.blizX -= (10.5 / B.sweep) * dt;
    for (const s of this.sweets) {
      if (s.state !== 'idle' || this.blizHit.has(s.id) || s.x < this.blizX || s.x > this.blizX + 0.6) continue;
      this.blizHit.add(s.id);
      if (s.type === 'chocolateQuente' || s.type === 'chocMarsh' || this.warm(s.x, s.row)) continue;
      s.ice = B.freeze; this.events.push({ e: 'frozen', s });
    }
    if (this.blizX < -0.8) { this.blizX = -1; this.events.push({ e: 'blizzard', on: false }); }
  }
  /** Mundo 8: a formiga entra num túnel e sai em outro lugar depois de um tempinho */
  private enterTunnel(a: AntE, row: number, x: number, time: number = STATS.tunnel.time) {
    this.events.push({ e: 'tunnelIn', a, row: a.row, x: a.x });
    a.state = 'tunnel'; a.tunT = time; a.tunTo = { row, x };
  }
  /** o Olho de Sogra encara quem sai do túnel perto dele */
  private glareAt(a: AntE, stun: number) {
    const O = STATS.olhoSogra;
    const r = O.r * (this.tier('olhoSogra') >= 3 ? 1.6 : 1);
    const s = this.sweets.find((o) => o.type === 'olhoSogra' && o.state === 'idle' && !(o.caramel! > 0) && Math.abs(o.row - a.row) <= 1 && a.x > o.x - 0.6 && a.x - o.x <= r);
    if (!s || ANTS[a.kind].boss) return false;
    a.stun = Math.max(a.stun, stun * (this.tier('olhoSogra') >= 1 ? 1.3 : 1));
    this.damage(a, O.dmg, true);
    this.stats.glares++;
    this.events.push({ e: 'glare', s, a });
    return true;
  }
  /** Mundo 7: a formiga sai por um bueiro no meio do tabuleiro */
  private fromHole(a: AntE) {
    const hs = (this.level.holes ?? []).filter(([r]) => this.level.rows.includes(r));
    if (!hs.length) return;
    const [r, c] = hs[this.rng.int(hs.length)];
    const s = this.grid[r][c];
    if (s && s.state === 'idle' && this.weight(s) >= 3) {
      // bueiro tampado por um doce pesado: a formiga dá de cara na tampa e volta lá para trás
      this.stats.sealed++;
      if (s.type === 'waferChoc') this.damage(a, 6, true);
      if (this.tier('wafer') >= 3 && a.state !== 'dead') a.stun = Math.max(a.stun, 2);
      this.events.push({ e: 'sealed', s, a });
      return;
    }
    if (s && s.state === 'idle' && this.grabbable(s)) {
      // doce leve em cima do bueiro: puxado para baixo!
      this.stats.lostSweets++;
      this.removeSweet(s);
      this.events.push({ e: 'swallow', s, a });
    }
    a.row = r; a.z = r; a.x = c + 0.3; a.state = 'emerge'; a.t = 0;
    this.events.push({ e: 'holeEmerge', a, row: r, col: c });
  }
  private volcanoTick(dt: number) {
    const V = this.level.volcano!;
    if (this.time < this.rainUntil) { this.eruptCells = []; return; }
    if (this.eruptCells.length) {
      this.eruptWarnT -= dt;
      if (this.eruptWarnT <= 0) { const cells = this.eruptCells; this.eruptCells = []; for (const c of cells) this.landBlob(c.x, c.row); }
      return;
    }
    this.eruptT += dt;
    if (this.eruptT >= V.every) { this.eruptT = 0; this.eruptNow(V.n); }
  }
  /** o vulcão escolhe onde as bolhas vão cair (mais da metade mira nos doces) e avisa */
  eruptNow(n: number, aim = STATS.erupt.aim) {
    if (this.time < this.rainUntil || this.eruptCells.length) return;
    const rows = this.level.rows;
    const used = new Set<string>();
    const targets = this.sweets.filter((s) => s.state === 'idle' && !(s.caramel! > 0) && s.type !== 'rosquinha');
    for (let i = 0; i < n; i++) {
      let x = 0, row = rows[0];
      for (let k = 0; k < 8; k++) {
        if (targets.length && this.rng.next() < aim) { const t = targets[this.rng.int(targets.length)]; x = t.col; row = t.row; }
        else { x = 1 + this.rng.int(7); row = rows[this.rng.int(rows.length)]; }
        if (!used.has(x + ',' + row)) break;
      }
      used.add(x + ',' + row);
      this.eruptCells.push({ x, row });
    }
    this.eruptWarnT = STATS.erupt.warn;
    this.events.push({ e: 'eruptWarn', cells: [...this.eruptCells] });
  }
  private landBlob(x: number, row: number) {
    const E = STATS.erupt;
    const blocked = this.covered(x, row);
    this.events.push({ e: 'erupt', x, row, blocked });
    if (blocked) { this.stats.blocked++; return; }
    for (const a of this.ants) if (this.targetable(a) && a.state !== 'fly' && a.row === row && Math.abs(a.x - x) < 0.6) this.damage(a, E.dmg, true);
    const s = this.grid[row]?.[x];
    let onSweet = false;
    if (s && s.state === 'idle') {
      if (s.type === 'quindim' || s.type === 'quindimCoco') {
        this.stats.quindims++;
        const n = this.tier('quindim') >= 3 ? 3 : 2;
        for (let k = 0; k < n; k++) this.dropCube(s.x + 0.15 + (k - (n - 1) / 2) * 0.15, s.row, 25, 'sweet');
        this.events.push({ e: 'quindimBurst', s });
        return;
      }
      s.caramel = E.stick;
      this.events.push({ e: 'caramel', s });
      onSweet = true;
    }
    // o caramelo respinga nas casas do lado (menos onde o Guarda-Chuva cobre)
    for (const dx of [-1, 1]) {
      const o = this.grid[row]?.[x + dx];
      if (!o || o.state !== 'idle' || this.covered(x + dx, row) || o.type === 'rosquinha' || o.type === 'quindim' || o.type === 'quindimCoco') continue;
      o.caramel = Math.max(o.caramel ?? 0, E.stick * 0.6);
      this.events.push({ e: 'caramel', s: o });
    }
    if (!onSweet) this.goo.push({ row, x, until: this.time + E.goo });
  }
  /** a Formiga-Brasa solta faíscas quando cai: os doces em volta grudam no caramelo */
  private emberBurst(a: AntE) {
    const B = STATS.brasinha;
    const hit: SweetE[] = [];
    for (const s of this.sweets) {
      if (s.state !== 'idle' || Math.hypot(s.x - a.x, s.row - a.row) > B.r || this.covered(s.col, s.row)) continue;
      if (s.type === 'quindim' || s.type === 'quindimCoco') continue;
      s.caramel = Math.max(s.caramel ?? 0, B.stick);
      hit.push(s);
    }
    this.events.push({ e: 'ember', a, s: hit });
  }
  private nightTick(dt: number) {
    const N = STATS.night;
    this.moonT += dt;
    const on = this.moonT % (N.dark + N.moon) > N.dark && this.time > this.moonOffUntil;
    if (on !== this.moonOn) { this.moonOn = on; this.events.push({ e: 'moon', on }); }
    this.lights = this.lights.filter((l) => l.until > this.time);
    this.lightSrc.length = 0;
    for (const s of this.sweets) {
      if (s.state !== 'idle' && s.state !== 'return') continue;
      if (s.type === 'vela') this.lightSrc.push({ x: s.x, row: s.row, r: STATS.vela.r + (this.tier('vela') >= 1 ? 0.45 : 0) });
      if (s.type === 'cupcakeVela') this.lightSrc.push({ x: s.x, row: s.row, r: STATS.vela.r + 0.5 });
    }
  }
  /** aranhinha: escolhe um doce para enrolar e se posiciona em cima dele, lá no alto */
  private spiderAim(a: AntE, first = false) {
    const opts = this.sweets.filter((s) => s.state === 'idle' && SWEETS[s.type].weight > 0 && !(s.web! > 0) && s.type !== 'rosquinha');
    const att = opts.filter((s) => ['cupcake', 'cupcakeVela', 'churros', 'churrosChoc', 'pipoqueira', 'pipocaCaramelada', 'estrela', 'algodaoEstrela', 'beijinho', 'algodao'].includes(s.type));
    const pool = att.length ? att : opts;
    const t = pool.length ? pool[this.rng.int(pool.length)] : null;
    a.spTarget = t; a.spN = a.spN ?? 0; a.spT = 0;
    if (!t) { if (first) { a.state = 'walk'; a.y = 0; } else { a.state = 'gone'; } return; }
    a.state = 'hang'; a.spPhase = 'down'; a.row = t.row; a.z = t.row; a.x = t.x + 0.08; a.y = 3.6;
    this.events.push({ e: 'spiderDrop', a });
  }
  private antAhead(s: SweetE, range = 9.6, from = -0.15, air = false, dark = false): AntE | null {
    let best: AntE | null = null;
    for (const a of this.ants) {
      if (a.row !== s.row || !this.targetable(a)) continue;
      if (!dark && this.level.night && !this.visible(a)) continue;
      if (a.state === 'fly' && !air) continue;
      if (a.x < s.x + from || a.x > Math.min(EXIT_X + 0.2, s.x + range)) continue;
      if (!best || a.x < best.x) best = a;
    }
    return best;
  }

  /** Quebra-Queixo: quem morde fica com o queixo grudado, tonta, e larga o doce */
  private jawTick(s: SweetE, dt: number) {
    const Q = STATS.quebraQueixo, T = this.tier('quebraQueixo');
    if (s.cd > 0) s.cd -= dt;
    if (!s.grabbers.length || s.cd > 0) return;
    s.cd = Q.cd * (T >= 2 ? 0.75 : 1);
    const gs = [...s.grabbers];
    for (const g of gs) {
      g.grab = null; g.state = 'walk';
      g.stun = Math.max(g.stun, Q.stun * (T >= 1 ? 1.35 : 1));
      this.damage(g, Q.dmg, true);
      this.stats.jaws++;
      this.events.push({ e: 'jaw', s, a: g });
    }
    if (T >= 3) for (const o of this.ants) if (this.targetable(o) && !ANTS[o.kind].boss && o.row === s.row && Math.abs(o.x - s.x) < 1.2 && !gs.includes(o)) o.stun = Math.max(o.stun, 1.2);
    s.grabbers = []; s.state = 'idle'; s.liftT = 0;
  }

  /** Maria-Mole: quem agarra leva um BOING e sai voando para trás */
  private mmTick(s: SweetE, dt: number) {
    const M = STATS.mariaMole, T = this.tier('mariaMole');
    if (!s.grabbers.length) { s.cd = Math.min(s.cd, M.react); return; }
    s.cd -= dt;
    if (s.cd > 0) return;
    s.cd = M.every * (T >= 2 ? 0.75 : 1);
    const gs = [...s.grabbers];
    for (const g of gs) {
      g.grab = null; g.state = 'walk';
      g.x = Math.min(EXIT_X - 0.4, g.x + M.push * (T >= 1 ? 1.4 : 1));
      g.stun = Math.max(g.stun, T >= 3 ? 1.5 : 0.4);
    }
    s.grabbers = []; s.state = 'idle'; s.liftT = 0;
    this.stats.mmBoings++;
    this.events.push({ e: 'mmBoing', s, n: gs.length });
  }

  private updateSweets(dt: number) {
    for (const s of [...this.sweets]) {
      if (s.state === 'gone') { this.sweets.splice(this.sweets.indexOf(s), 1); continue; }
      s.t += dt;
      s.scared = Math.max(0, s.scared - dt);
      if (s.dizzy > 0) { s.dizzy -= dt; continue; }
      if (s.web! > 0) { s.web! -= dt; if (s.state === 'idle') continue; }
      if (s.rock! > 0) { s.rock! -= dt; if (s.rock! <= 0) { s.rock = 0; this.events.push({ e: 'unrock', s }); } if (s.state === 'idle') continue; }
      if (s.gum! > 0) { s.gum! -= dt; if (s.gum! <= 0) { s.gum = 0; this.events.push({ e: 'ungum', s }); } if (s.state === 'idle') continue; }
      if (s.ice! > 0) { s.ice! -= dt; if (s.ice! <= 0) this.events.push({ e: 'thaw', s }); if (s.state === 'idle') continue; }
      if (s.caramel! > 0) { s.caramel! -= dt; if (s.caramel! <= 0) { s.caramel = 0; this.events.push({ e: 'uncaramel', s }); } if (s.state === 'idle') continue; }
      if (s.type === 'mariaMole' && (s.state === 'idle' || s.state === 'lifting')) this.mmTick(s, dt);
      if (s.type === 'quebraQueixo' && (s.state === 'idle' || s.state === 'lifting')) this.jawTick(s, dt);
      switch (s.state) {
        case 'lifting': {
          if (s.type === 'bombom') { this.bombomBoom(s); continue; }
          // o Brigadeiro não se deixa levar: quem pega acorda ele, e ele sai rolando
          if (s.type === 'brigadeiro' || s.type === 'brigPacoca') { s.state = 'windup'; s.retT = 0.15; this.events.push({ e: 'wake', s }); continue; }
          s.liftT += dt;
          // as muralhas demoram bem mais para serem levantadas (e o treino da loja deixa ainda mais pesadas)
          const L = STATS.lift as Partial<Record<SweetId, number>>;
          const up = s.type === 'paoDeMel' ? (this.tier('paoDeMel') >= 1 ? 1.6 : 1) : s.type === 'paoDeLo' || s.type === 'boloDeRolo' || s.type === 'pave' || s.type === 'rapadura' ? (this.tier(s.type) >= 1 ? 1.4 : 1) : 1;
          const need = STATS.liftTime * (L[s.type] ?? 1) * up;
          if ((s.type === 'paoDeLo' && this.tier('paoDeLo') >= 3) || (s.type === 'rapadura' && this.tier('rapadura') >= 3) || (s.type === 'pave' && this.tier('pave') >= 3)) for (const g of s.grabbers) this.damage(g, 1 * dt, true);
          if (s.type === 'boloNoivos') for (const g of s.grabbers) this.damage(g, 3 * this.wedBoost(s.type) * dt, true, undefined, true);
          if (s.type === 'bemCasado') for (const g of s.grabbers) { g.slow = Math.max(g.slow, 3); this.damage(g, 1.5 * this.wedBoost(s.type) * dt, true, undefined, true); }
          if (s.type === 'pave' && this.tier('pave') >= 2) for (const g of s.grabbers) g.sticky = Math.max(g.sticky, 2);
          if (s.type === 'boloDeRolo') for (const g of s.grabbers) { g.slow = Math.max(g.slow, STATS.boloDeRolo.wrap * (this.tier('boloDeRolo') >= 2 ? 1.6 : 1)); if (this.tier('boloDeRolo') >= 3) this.damage(g, 1 * dt, true); }
          s.scared = 1;
          if (s.liftT >= need) {
            s.state = 'carried';
            if (this.grid[s.row][s.col] === s) this.grid[s.row][s.col] = null;
            for (const g of s.grabbers) g.state = 'carry';
            this.events.push({ e: 'lift', s });
          }
          // enquanto tentam levantar, o doce continua atacando quem está na frente (só para quando é carregado)
          if (s.state !== 'lifting') continue;
          break;
        }
        case 'carried': {
          s.scared = 1;
          const gs = s.grabbers;
          if (gs.length) s.x = gs.reduce((m, g) => m + g.x, 0) / gs.length - 0.12;
          s.y = Math.min(0.45, s.y + dt * 1.5);
          if (s.x > EXIT_X) {
            // quem levou o doce entrega no formigueiro e volta para buscar mais
            for (const g of gs) { g.state = 'gone'; g.grab = null; if (!ANTS[g.kind].boss && !g.back) this.comeback.push({ kind: g.kind, row: g.row, at: this.time + 4 + this.rng.next() * 2 }); }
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
          if (s.y <= 0) {
            // o doce fica onde a formiga caiu: procura a casa livre mais perto dali
            s.state = 'return'; s.fromX = s.x; s.retT = 0;
            const want = Math.max(0, Math.min(COLS - 1, Math.round(s.x)));
            for (let d = 0; d < COLS; d++) {
              const c = [want - d, want + d].find((k) => k >= 0 && k < COLS && (!this.grid[s.row][k] || this.grid[s.row][k] === s));
              if (c != null) { s.col = c; break; }
            }
          }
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
            s.state = 'roll'; s.vx = 0; s.trail0 = s.x;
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
          const maxHits = B.hits + (this.tier('brigadeiro') >= 2 ? 2 : 0) + (s.type === 'brigPacoca' ? 3 : 0);
          for (const a of this.ants) {
            if (a.row !== s.row || !this.targetable(a) || s.hitIds.has(a.id) || Math.abs(a.x - s.x) > 0.36) continue;
            if (a.kind === 'lagarta' && a.lagPhase === 'fly') continue;
            s.hitIds.add(a.id);
            s.hits++;
            this.events.push({ e: 'bowl', s, a });
            if (a.kind === 'sauva' && a.cap > 0) { a.cap = 0; this.stats.leaves++; this.events.push({ e: 'leafDrop', a }); }
            if (a.kind === 'rainha' || a.kind === 'gafanhoto' || a.kind === 'toupeira' || a.kind === 'escaravelho') {
              this.stats.brigBoss++;
              this.damage(a, B.bossDmg, true, 'explosao');
              if (a.state !== 'dead') { a.stun = 2.2; a.grab = null; this.events.push({ e: 'bossStun', a }); }
              s.hits = 99;
              break;
            }
            if (a.kind === 'centopeia') {
              this.stats.brigBoss++;
              this.damage(a, B.bossDmg, true, 'explosao');
              if (a.state !== 'dead') { a.stun = 2.4; a.grab = null; this.events.push({ e: 'bossStun', a }); }
              s.hits = 99;
              break;
            }
            if (a.kind === 'escorpiao') {
              this.stats.brigBoss++;
              this.damage(a, B.bossDmg, true, 'explosao');
              if (a.state !== 'dead') { a.stun = 2.4; a.grab = null; this.events.push({ e: 'bossStun', a }); }
              s.hits = 99;
              break;
            }
            if (a.kind === 'barao') {
              this.stats.brigBoss++;
              this.damage(a, B.bossDmg, true, 'explosao');
              if (a.state !== 'dead') { a.stun = 2.4; a.grab = null; this.events.push({ e: 'bossStun', a }); }
              s.hits = 99;
              break;
            }
            if (a.kind === 'aranha') {
              this.stats.brigBoss++;
              this.damage(a, B.bossDmg, true, 'explosao');
              if (a.state !== 'dead' && a.arPhase === 'walk') { a.stun = 2.4; a.grab = null; this.events.push({ e: 'bossStun', a }); }
              s.hits = 99;
              break;
            }
            if (a.kind === 'besourao') {
              this.stats.brigBoss++;
              this.damage(a, B.bossDmg, true, 'explosao');
              if (a.state !== 'dead' && a.capPhase !== 'sink') { a.stun = 2.4; this.events.push({ e: 'bossStun', a }); }
              s.hits = 99;
              break;
            }
            if (a.kind === 'lagarta') {
              this.stats.brigBoss++;
              this.damage(a, B.bossDmg, true, 'explosao');
              if (a.state !== 'dead' && a.lagPhase !== 'cocoon') { a.stun = 2.6; if (a.lagPhase === 'munch') { a.lagPhase = 'crawl'; a.grab = null; } this.events.push({ e: 'bossStun', a }); }
              s.hits = 99;
              break;
            }
            if (a.kind === 'sargento') {
              this.stats.brigBoss++;
              this.damage(a, B.bossDmg, true, 'explosao');
              if (a.state !== 'dead') { a.bossPhase = 'stunned'; a.bossT = 0; a.shield = false; this.events.push({ e: 'bossStun', a }); }
              s.hits = 99;
              break;
            }
            this.release(a);
            this.damage(a, B.hitDmg * (s.type === 'brigPacoca' ? 1.4 : 1), true, 'explosao');
            if (a.state !== 'dead') { a.state = 'launched'; a.vy = 2.6; a.vx = 1.4; a.spin = 10; }
            else { a.vy = 3; a.vx = 1.6; }
          }
          this.stats.bestRoll = Math.max(this.stats.bestRoll, Math.min(s.hits, 20));
          if (s.type === 'brigPacoca') this.layCrumbs(s);
          if (s.hits >= maxHits || s.x > 8.7) this.explode(s);
          continue;
        }
      }
      // idle
      if (s.grabbers.length) s.scared = Math.max(s.scared, 0.7);
      // o Bombom Surpresa explode assim que alguém põe a mão nele
      if (s.type === 'bombom' && s.grabbers.length) { this.bombomBoom(s); continue; }
      // ...e também quando um bicho passa por cima voltando com o que roubou (doce ou fatia do bolo)
      if (s.type === 'bombom' && this.ants.some((a) => a.row === s.row && this.targetable(a) && (a.state === 'carry' || a.state === 'carrySlice') && a.y < 0.3 && Math.abs(a.x - s.x) < 0.45 && a.grab !== s)) { this.bombomBoom(s); continue; }
      const T = this.tier(s.type);
      if (s.type === 'cupcake' || s.type === 'cupcakeVela') {
        s.cd -= dt;
        const tgt = this.antAhead(s);
        if (tgt && s.cd <= 0) {
          const C = STATS.cupcake;
          const tc = this.tier('cupcake');
          s.cd = C.rate * (tc >= 2 ? 0.8 : 1) * (s.type === 'cupcakeVela' ? 0.8 : 1);
          const shot: ShotE = { id: this.nid++, kind: 'sprinkle', row: s.row, x: s.x + 0.3, dmg: C.dmg * (tc >= 1 ? 1.25 : 1) * (s.type === 'cupcakeVela' ? 1.6 : 1), pierce: tc >= 3 ? 2 : 1, slow: 0, hit: new Set(), from: s.id };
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
      } else if (s.type === 'algodao' || s.type === 'algodaoEstrela' || s.type === 'chocMarsh') {
        if (s.type === 'algodaoEstrela') { s.blast -= dt; if (s.blast <= 0) { const tg = this.antAhead(s, 9.6, -0.15, true, true); if (tg) { s.blast = 4; this.fireStar(s, tg); } else s.blast = 0; } }
        s.cd -= dt;
        if (s.cd <= 0) {
          const A = STATS.algodao;
          s.cd = A.every * (T >= 2 ? 0.85 : 1) * (s.type === 'algodao' ? 1 : 0.7);
          const golden = T >= 3 && this.rng.next() < 0.25;
          this.dropCube(s.x + 0.15, s.row, golden ? 50 : A.value, 'sweet', golden);
          this.events.push({ e: 'puff', s });
        }
      } else if (s.type === 'jujuba') {
        s.cd -= dt;
        if (s.cd <= 0) {
          const J = STATS.jujuba;
          let n = 0;
          for (const a of this.ants) {
            if (a.row !== s.row || ANTS[a.kind].boss || (a.state !== 'walk' && a.state !== 'grab') || a.x <= s.x || a.x - s.x > 0.62) continue;
            this.release(a);
            if (a.grab) { a.grab.grabbers = a.grab.grabbers.filter((g) => g !== a); a.grab = null; }
            a.state = 'launched'; a.vy = 3.1; a.vx = J.push * (this.tier('jujuba') >= 2 ? 1.5 : 1) / 0.66; a.spin = 8;
            this.damage(a, 1, true);
            this.stats.boings++;
            this.events.push({ e: 'boing', s, a });
            n++;
            if (n >= (this.tier('jujuba') >= 3 ? 2 : 1)) break;
          }
          if (n) s.cd = J.cd * (this.tier('jujuba') >= 1 ? 0.75 : 1);
        }
      } else if (s.type === 'cajuzinho' || s.type === 'cajuCoco') {
        s.cd -= dt;
        if (s.cd <= 0) {
          const C = STATS.cajuzinho;
          s.cd = (s.type === 'cajuCoco' ? 4.5 : C.every) * (T >= 2 ? 0.85 : 1);
          const golden = T >= 3 && this.rng.next() < 0.25;
          this.dropCube(s.x + 0.15, s.row, golden ? 50 : s.type === 'cajuCoco' ? 35 : C.value, 'sweet', golden);
          this.events.push({ e: 'puff', s });
        }
      } else if (s.type === 'olhoSogra') {
        s.cd -= dt;
        if (s.cd <= 0) {
          const O = STATS.olhoSogra;
          const tgt = this.ants.filter((a) => this.targetable(a) && a.state === 'walk' && !ANTS[a.kind].boss && a.row === s.row && a.x > s.x && a.x - s.x <= O.r).sort((x, y) => x.x - y.x)[0];
          if (tgt) {
            s.cd = O.every * (T >= 2 ? 0.75 : 1);
            tgt.stun = Math.max(tgt.stun, O.glance * (T >= 1 ? 1.3 : 1));
            this.stats.glares++;
            this.events.push({ e: 'glare', s, a: tgt });
          } else s.cd = 0.5;
        }
      } else if (s.type === 'camafeu' || s.type === 'camafeuGlace') {
        s.cd -= dt;
        const tgt = this.antAhead(s);
        if (tgt && s.cd <= 0) {
          const C = STATS.camafeu;
          const tc = this.tier('camafeu');
          s.cd = C.rate * (tc >= 2 ? 0.8 : 1) * (s.type === 'camafeuGlace' ? 0.8 : 1);
          const shot: ShotE = { id: this.nid++, kind: 'nut', row: s.row, x: s.x + 0.3, dmg: C.dmg * (tc >= 1 ? 1.25 : 1), pierce: 1, slow: s.type === 'camafeuGlace' ? 1 : 0, hit: new Set(), from: s.id };
          this.shots.push(shot);
          this.events.push({ e: 'shoot', s, shot });
        } else if (s.cd < 0) s.cd = 0;
      } else if (s.type === 'gengibre' || s.type === 'gengibreGlace') {
        s.cd -= dt;
        const G = STATS.gengibre;
        const reach = G.reach + (this.tier('gengibre') >= 3 ? 1.5 : 0);
        const tgt = this.antAhead(s, reach + 0.3);
        if (tgt && s.cd <= 0) {
          const tg = this.tier('gengibre');
          s.cd = G.rate * (tg >= 2 ? 0.8 : 1) * (s.type === 'gengibreGlace' ? 0.85 : 1);
          const shot: ShotE = { id: this.nid++, kind: 'disc', row: s.row, x: s.x + 0.3, x0: s.x + 0.2, tx: Math.min(8.9, s.x + reach), dmg: G.dmg * (tg >= 1 ? 1.25 : 1), pierce: 99, slow: s.type === 'gengibreGlace' ? 0.4 : 0, hit: new Set(), from: s.id };
          this.shots.push(shot);
          this.events.push({ e: 'shoot', s, shot });
        } else if (s.cd < 0) s.cd = 0;
      } else if (s.type === 'biscoitoSorte') {
        s.cd -= dt;
        if (s.cd <= 0) {
          const B = STATS.biscoitoSorte;
          s.cd = B.every * (T >= 1 ? 0.8 : 1);
          const k = this.rng.next();
          const kind = k < 0.4 ? 'sugar' : k < 0.7 ? 'stars' : 'rush';
          this.stats.fortunes++;
          if (kind === 'sugar') { for (let i = 0; i < 2; i++) this.dropCube(s.x + 0.1 + i * 0.15, s.row, T >= 3 && i === 0 ? 50 : B.value, 'sweet', T >= 3 && i === 0); }
          else if (kind === 'stars') { for (const a of this.ants) if (this.targetable(a) && a.row === s.row && a.x > s.x) this.damage(a, B.dmg * (T >= 2 ? 1.4 : 1), true); }
          else for (const o of this.sweets) if (o !== s && o.state === 'idle' && Math.abs(o.row - s.row) <= 1 && Math.abs(o.col - s.col) <= 1) o.cd = Math.max(0, o.cd - B.rush * (T >= 2 ? 1.5 : 1));
          this.events.push({ e: 'fortune', s, kind });
        }
      } else if (s.type === 'cupcakeOuro') {
        s.cd -= dt;
        const tgt = this.antAhead(s);
        if (tgt && s.cd <= 0) {
          const C = STATS.cupcakeOuro;
          s.cd = C.rate * (T >= 2 ? 0.8 : 1);
          const shot: ShotE = { id: this.nid++, kind: 'sprinkle', row: s.row, x: s.x + 0.3, dmg: C.dmg * (T >= 1 ? 1.25 : 1), pierce: C.pierce, slow: T >= 3 ? 1 : 0, hit: new Set(), from: s.id };
          this.shots.push(shot);
          this.events.push({ e: 'shoot', s, shot });
        } else if (s.cd < 0) s.cd = 0;
      } else if (s.type === 'algodaoArcoIris') {
        s.cd -= dt;
        if (s.cd <= 0) {
          const P = STATS.algodaoArcoIris;
          s.cd = P.every * (T >= 2 ? 0.85 : 1);
          this.dropCube(s.x + 0.15, s.row, P.value, 'sweet', true);
          if (T >= 3 && this.rng.next() < 0.3) this.dropCube(s.x + 0.35, s.row, P.value, 'sweet', true);
          this.events.push({ e: 'puff', s });
        }
      } else if (s.type === 'estrelaCadente') {
        s.cd -= dt;
        if (s.cd <= 0) {
          const P = STATS.estrelaCadente;
          const tgt = this.ants.filter((a) => this.targetable(a) && a.x < 9 && (!this.level.night || this.visible(a))).sort((p, q) => q.hp - p.hp)[0];
          if (tgt) {
            s.cd = P.every * (T >= 2 ? 0.8 : 1);
            const dmg = P.dmg * (T >= 1 ? 1.25 : 1);
            this.damage(tgt, dmg, true);
            if (T >= 3) for (const o of this.ants) if (o !== tgt && this.targetable(o) && Math.abs(o.row - tgt.row) <= 1 && Math.abs(o.x - tgt.x) < P.splash) this.damage(o, dmg * 0.4, true);
            this.events.push({ e: 'starfall', s, x: tgt.x, row: tgt.row });
          } else s.cd = 0.4;
        }
      } else if (s.type === 'trufa') {
        s.cd -= dt;
        if (s.cd <= 0) {
          const P = STATS.trufa;
          const tgt = this.ants.filter((a) => this.targetable(a) && a.row === s.row && a.x > s.x && a.state !== 'fly' && (!this.level.night || this.visible(a))).sort((p, q) => q.hp - p.hp)[0];
          if (tgt) {
            s.cd = P.rate * (T >= 2 ? 0.8 : 1);
            const shot: ShotE = { id: this.nid++, kind: 'truffle', row: s.row, x: s.x + 0.3, dmg: P.dmg * (T >= 1 ? 1.25 : 1), pierce: 1, slow: 0, hit: new Set(), from: s.id };
            (shot as ShotE & { target?: number }).target = tgt.id;
            this.shots.push(shot);
            this.events.push({ e: 'shoot', s, shot });
          } else s.cd = 0.2;
        }
      } else if (s.type === 'manjar') {
        s.cd -= dt;
        if (s.cd <= 0) {
          const M = STATS.manjar;
          const hit = this.ants.filter((a) => this.targetable(a) && a.row === s.row && a.x > s.x - 0.2 && a.x - s.x <= M.r && a.state !== 'fly');
          if (hit.length) {
            s.cd = M.every * (T >= 2 ? 0.75 : 1);
            for (const a of hit) { a.slow = Math.max(a.slow, M.slow * (T >= 1 ? 1.4 : 1)); this.damage(a, M.dmg, true); if (T >= 3 && a.state !== 'dead' && !ANTS[a.kind].boss) a.stun = Math.max(a.stun, 1.0); }
            this.stats.manjars += hit.length;
            this.events.push({ e: 'manjarWave', s, n: hit.length });
          } else s.cd = 0.4;
        }
      } else if (s.type === 'sonho') {
        s.cd -= dt;
        if (s.cd <= 0) {
          const P = STATS.sonho;
          s.cd = P.every * (T >= 2 ? 0.85 : 1);
          this.dropCube(s.x + 0.15, s.row, P.value, 'sweet', true);
          if (T >= 3 && this.rng.next() < 0.3) this.dropCube(s.x + 0.35, s.row, P.value, 'sweet', true);
          this.events.push({ e: 'puff', s });
        }
      } else if (s.type === 'balaDeCoco') {
        s.cd -= dt;
        const tgt = this.antAhead(s);
        if (tgt && s.cd <= 0) {
          const B = STATS.balaDeCoco;
          s.cd = B.rate * (T >= 2 ? 0.8 : 1);
          const shot: ShotE = { id: this.nid++, kind: 'twist', row: s.row, x: s.x + 0.3, dmg: B.dmg * (T >= 1 ? 1.25 : 1), pierce: B.pierce + (T >= 3 ? 1 : 0), slow: 0, hit: new Set(), from: s.id };
          this.shots.push(shot);
          this.events.push({ e: 'shoot', s, shot });
        } else if (s.cd < 0) s.cd = 0;
      } else if (s.type === 'pamonha') {
        s.cd -= dt;
        if (s.cd <= 0) {
          const P = STATS.pamonha;
          s.cd = P.every * (T >= 2 ? 0.85 : 1);
          for (let i = 0; i < 2; i++) { const golden = T >= 3 && i === 0 && this.rng.next() < 0.35; this.dropCube(s.x + 0.1 + i * 0.2, s.row, golden ? 50 : P.value, 'sweet', golden); }
          this.events.push({ e: 'puff', s });
        }
      } else if (s.type === 'chiclete') {
        s.cd -= dt;
        if (s.cd <= 0) {
          const C = STATS.chiclete;
          const tgt = this.antAhead(s, C.r);
          if (tgt) {
            s.cd = C.every * (T >= 2 ? 0.75 : 1);
            const shot: ShotE = { id: this.nid++, kind: 'gum', row: s.row, x: s.x + 0.3, dmg: C.dmg, pierce: 1, slow: 0, hit: new Set(), from: s.id };
            this.shots.push(shot);
            this.events.push({ e: 'shoot', s, shot });
          } else s.cd = 0.3;
        }
      } else if (s.type === 'confete') {
        s.cd -= dt;
        const C = STATS.confete;
        if (s.burst! > 0) {
          s.blast -= dt;
          if (s.blast <= 0) {
            s.burst!--; s.blast = C.gap;
            const shot: ShotE = { id: this.nid++, kind: 'candy', row: s.row, x: s.x + 0.3, dmg: C.dmg * (T >= 1 ? 1.25 : 1), pierce: 1, slow: 0, hit: new Set(), from: s.id };
            this.shots.push(shot);
            this.events.push({ e: 'shoot', s, shot });
          }
        } else {
          const tgt = this.antAhead(s);
          if (tgt && s.cd <= 0) { s.cd = C.rate * (T >= 2 ? 0.8 : 1); s.burst = C.n + (T >= 3 ? 1 : 0); s.blast = 0; }
          else if (s.cd < 0) s.cd = 0;
        }
      } else if (s.type === 'pudim') {
        s.cd -= dt;
        const tgt = this.antAhead(s, 9.6, -0.15, true);
        if (tgt && s.cd <= 0) {
          const P = STATS.pudim;
          s.cd = P.rate * (T >= 2 ? 0.8 : 1);
          const lead = tgt.state === 'walk' || tgt.state === 'fly' ? ANTS[tgt.kind].speed * P.flight * 0.8 : 0;
          const shot: ShotE = { id: this.nid++, kind: 'pudim', row: s.row, x: s.x + 0.2, x0: s.x + 0.2, tx: Math.max(s.x + 0.5, tgt.x - lead), t: 0, dur: P.flight, dmg: P.dmg * (T >= 1 ? 1.25 : 1), pierce: 1, slow: 1, hit: new Set(), from: s.id };
          this.shots.push(shot);
          this.events.push({ e: 'shoot', s, shot });
        } else if (s.cd < 0) s.cd = 0;
      } else if (s.type === 'macaron' || s.type === 'macaronCoco') {
        s.cd -= dt;
        if (s.cd <= 0) {
          const M = STATS.macaron;
          const tm = this.tier('macaron');
          const mc = s.type === 'macaronCoco';
          const near = this.ants.filter((a) => this.targetable(a) && a.state !== 'fly' && a.row === s.row && a.x > s.x - 0.1 && a.x - s.x <= M.reach * (mc ? 1.3 : 1)).sort((x, y) => x.x - y.x).slice(0, tm >= 3 || mc ? 2 : 1);
          if (near.length) {
            s.cd = M.cd * (tm >= 2 ? 0.75 : 1) * (mc ? 0.75 : 1);
            for (const a of near) {
              this.stats.chomps++;
              this.events.push({ e: 'chomp', s, a });
              this.damage(a, M.dmg * (tm >= 1 ? 1.3 : 1) * (mc ? 1.4 : 1) * (ANTS[a.kind].boss ? 0.5 : 1), true);
              if (s.type === 'macaronCoco' && a.state !== 'dead') a.slow = Math.max(a.slow, 3);
            }
          } else s.cd = 0;
        }
      } else if (s.type === 'balaPicante' || s.type === 'cupcakePimenta') {
        s.cd -= dt;
        const tgt = this.antAhead(s);
        if (tgt && s.cd <= 0) {
          const B = STATS.balaPicante;
          const tb = this.tier('balaPicante');
          const pim = s.type === 'cupcakePimenta';
          s.cd = (pim ? 1.2 : B.rate) * (tb >= 2 ? 0.8 : 1);
          const shot: ShotE = { id: this.nid++, kind: 'fire', row: s.row, x: s.x + 0.3, dmg: B.dmg * (tb >= 1 ? 1.25 : 1), pierce: 1, slow: 0, hit: new Set(), from: s.id };
          this.shots.push(shot);
          this.events.push({ e: 'shoot', s, shot });
        } else if (s.cd < 0) s.cd = 0;
      } else if (s.type === 'quindim' || s.type === 'quindimCoco') {
        s.cd -= dt;
        if (s.cd <= 0) {
          const Q = STATS.quindim;
          s.cd = (s.type === 'quindimCoco' ? 4.5 : Q.every) * (T >= 2 ? 0.85 : 1);
          this.dropCube(s.x + 0.15, s.row, s.type === 'quindimCoco' ? 35 : Q.value, 'sweet');
          this.events.push({ e: 'puff', s });
        }
      } else if (s.type === 'chocolateQuente') {
        s.cd -= dt;
        if (s.cd <= 0) {
          const C = STATS.chocolateQuente;
          s.cd = C.every;
          let n = 0;
          for (const a of this.ants) if (this.targetable(a) && a.state !== 'fly' && Math.abs(a.row - s.row) <= 1 && Math.abs(a.x - s.x) < 1.0) { this.damage(a, C.dmg * (T >= 2 ? 1.6 : 1), true); n++; }
          if (n) this.events.push({ e: 'steam', s });
          if (T >= 3) for (const o of this.sweets) if (o.ice! > 0 && Math.hypot(o.x - s.x, o.row - s.row) < 1.7) { o.ice = 0; this.events.push({ e: 'thaw', s: o }); }
        }
      } else if (s.type === 'picole' || s.type === 'picoleCoco') {
        s.cd -= dt;
        const tgt = this.antAhead(s);
        if (tgt && s.cd <= 0) {
          const P = STATS.picole;
          const tp = this.tier('picole');
          s.cd = P.rate * (tp >= 2 ? 0.8 : 1);
          const shot: ShotE = { id: this.nid++, kind: 'ice', row: s.row, x: s.x + 0.3, dmg: P.dmg * (tp >= 1 ? 1.25 : 1), pierce: s.type === 'picoleCoco' ? 3 : 1, slow: s.type === 'picoleCoco' ? 0.62 : P.slow, hit: new Set(), from: s.id };
          this.shots.push(shot);
          this.events.push({ e: 'shoot', s, shot });
        } else if (s.cd < 0) s.cd = 0;
      } else if (s.type === 'casquinha' || s.type === 'casquinhaTrufada') {
        const max = STATS.casquinha.scoops + (this.tier('casquinha') >= 3 ? 1 : 0);
        if (s.hits < max) { s.blast += dt; if (s.blast >= STATS.casquinha.regrow * (this.tier('casquinha') >= 1 ? 0.7 : 1) * (s.type === 'casquinhaTrufada' ? 0.6 : 1)) { s.blast = 0; s.hits++; } } else s.blast = 0;
      } else if (s.type === 'napolitano') {
        s.cd -= dt;
        if (s.cd <= 0) {
          const N = STATS.napolitano;
          s.cd = N.every * (T >= 2 ? 0.85 : 1);
          for (let k = 0; k < 3; k++) { const golden = T >= 3 && k === 0 && this.rng.next() < 0.3; this.dropCube(s.x + 0.15 + (k - 1) * 0.12, s.row, golden ? 50 : N.value, 'sweet', golden); }
          this.events.push({ e: 'puff', s });
        }
      } else if (s.type === 'estrela') {
        s.cd -= dt;
        const tgt = this.antAhead(s, 9.6, -0.15, true, true);
        if (tgt && s.cd <= 0) { s.cd = STATS.estrela.rate * (T >= 2 ? 0.8 : 1); this.fireStar(s, tgt); }
        else if (s.cd < 0) s.cd = 0;
      } else if (s.type === 'pirulito') {
        s.cd -= dt;
        if (s.cd <= 0) {
          const P = STATS.pirulito;
          const max = T >= 3 ? 5 : P.n;
          // quem acabou de ser hipnotizado fica uns segundos sem cair de novo (senão o bicho vai e volta para sempre)
          const got = this.ants.filter((a) => a.row === s.row && a.state === 'walk' && !ANTS[a.kind].boss && a.x > s.x && a.x - s.x < P.range && this.visible(a) && (this.hypImm.get(a.id) ?? -1) <= this.time).sort((x, y) => x.x - y.x).slice(0, max);
          if (got.length) {
            for (const a of got) { a.hypno = P.time * (T >= 1 ? 1.35 : 1); this.hypImm.set(a.id, this.time + a.hypno + 8); this.stats.hypnos++; }
            s.cd = P.cd * (T >= 2 ? 0.75 : 1);
            this.events.push({ e: 'hypno', s, n: got.length });
          } else s.cd = 0;
        }
      } else if (s.type === 'suspiro' || s.type === 'tortaLimao') {
        s.cd -= dt;
        if (s.cd <= 0) {
          const Z = STATS.suspiro;
          const ts = this.tier('suspiro');
          const r = Z.r * (ts >= 3 ? 1.35 : 1);
          const near = this.ants.filter((a) => this.targetable(a) && a.state !== 'fly' && Math.abs(a.row - s.row) <= 1 && a.x > s.x - 0.6 && a.x - s.x < r + 0.3 && (this.hypImm.get(-a.id) ?? -1) <= this.time);
          if (near.length) {
            const torta = s.type === 'tortaLimao';
            for (const a of near) { const t = Z.sleep * (ts >= 1 ? 1.3 : 1) * (torta ? 1.25 : 1) * (ANTS[a.kind].boss ? 0.35 : 1); a.stun = Math.max(a.stun, t); a.zzz = t; this.hypImm.set(-a.id, this.time + t + 6); this.stats.sleeps++; if (torta) this.damage(a, 3 * this.wedBoost(s.type), true, undefined, true); }
            s.cd = Z.every * (ts >= 2 ? 0.8 : 1) * (torta ? 0.7 : 1);
            this.events.push({ e: 'yawn', s, n: near.length });
          } else s.cd = 0;
        }
      } else if (s.type === 'vela') {
        if (this.tier('vela') >= 3) { s.blast -= dt; if (s.blast <= 0) { s.blast = 1; for (const a of this.ants) if (this.targetable(a) && a.row === s.row && Math.abs(a.x - s.x) < 0.7) this.damage(a, 1, true); } }
      } else if (s.type === 'pacoca') {
        if (s.cd > 0) { s.cd -= dt; if (s.cd <= 0) this.events.push({ e: 'rebuilt', s }); }
      } else if (s.type === 'churros' || s.type === 'churrosChoc') {
        s.cd -= dt;
        const tgt = this.antAhead(s, 9.6, -0.15, true);
        if (tgt && s.cd <= 0) {
          const C = STATS.churros;
          const choc = s.type === 'churrosChoc';
          s.cd = C.rate * (this.tier('churros') >= 2 ? 0.8 : 1) * (choc ? 0.85 : 1);
          const shot: ShotE = { id: this.nid++, kind: 'churro', row: s.row, x: s.x + 0.3, dmg: C.dmg * (choc ? 1.1 : 1) * (this.tier('churros') >= 1 ? 1.25 : 1) * (this.tier('churros') >= 3 ? 1.3 : 1) * (s.boia && this.tier('rosquinha') >= 3 ? 1.1 : 1), pierce: 99, slow: 0, hit: new Set(), from: s.id };
          (shot as ShotE & { boom?: boolean }).boom = s.type === 'churrosChoc';
          this.shots.push(shot);
          this.events.push({ e: 'shoot', s, shot });
        } else if (s.cd < 0) s.cd = 0;
      } else if (s.type === 'pipoqueira' || s.type === 'pipocaCaramelada') {
        s.cd -= dt;
        const tgt = this.antAhead(s, 9.6, -0.15, true);
        if (tgt && s.cd <= 0) {
          const P = STATS.pipoqueira;
          s.cd = P.rate * (T >= 2 ? 0.8 : 1) * (s.type === 'pipocaCaramelada' ? 0.75 : 1);
          const lead = tgt.state === 'walk' || tgt.state === 'fly' ? ANTS[tgt.kind].speed * P.flight * 0.8 : 0;
          const shot: ShotE = { id: this.nid++, kind: 'pop', row: s.row, x: s.x + 0.2, x0: s.x + 0.2, tx: Math.max(s.x + 0.5, tgt.x - lead), t: 0, dur: P.flight, dmg: P.dmg * (T >= 1 ? 1.25 : 1) * (s.type === 'pipocaCaramelada' ? 1.2 : 1), pierce: s.type === 'pipocaCaramelada' ? 2 : 1, slow: T >= 3 || s.type === 'pipocaCaramelada' ? 0.45 : 0, hit: new Set(), from: s.id };
          this.shots.push(shot);
          this.events.push({ e: 'shoot', s, shot });
        } else if (s.cd < 0) s.cd = 0;
      } else if (s.type === 'brigadeiro' || s.type === 'brigPacoca') {
        // chefão é enorme: o Brigadeiro enxerga de mais longe e já sai rolando nele
        const bossNear = this.ants.some((a) => ANTS[a.kind].boss && a.row === s.row && this.targetable(a) && a.x > s.x && a.x - s.x < 3.5 && (!this.level.night || this.visible(a)));
        const tgt = bossNear || this.antAhead(s, STATS.brigadeiro.trigger, 0.05);
        if (tgt && !s.grabbers.length) { s.state = 'windup'; s.retT = 0; this.events.push({ e: 'wake', s }); }
        else if (s.grabbers.length) { s.state = 'windup'; s.retT = 0.15; this.events.push({ e: 'wake', s }); }
      } else if (s.type === 'casadinho') {
        s.cd -= dt;
        const C = STATS.casadinho;
        if (s.blast > 0) {
          s.blast -= dt;
          if (s.blast <= 0) {
            this.events.push({ e: 'casSnow', s });
            for (const a of this.ants) if (this.targetable(a) && Math.abs(a.row - s.row) <= 1 && a.x > s.x - 0.8 && a.x < s.x + C.range + 0.4) { a.slow = Math.max(a.slow, C.slowTime); this.damage(a, 1.5 * this.wedBoost(s.type), true, undefined, true); }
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
            if (dr <= 1 && a.x > s.x - 0.7 && a.x < s.x + C.range) this.damage(a, C.dmg * this.wedBoost(s.type) * (dr ? 0.5 : 1), true, 'explosao', true);
          }
        } else if (s.cd < 0) s.cd = 0;
      }
    }
  }

  private explode(s: SweetE) {
    const B = STATS.brigadeiro;
    const r = B.boomR * (this.tier('brigadeiro') >= 3 ? 1.3 : 1);
    this.events.push({ e: 'boom', x: s.x, row: s.row, s });
    for (const a of this.ants) if (this.targetable(a) && a.row === s.row && Math.abs(a.x - s.x) < r) this.damage(a, a.kind === 'sargento' ? 10 : B.boomDmg, true, 'explosao');
    if (this.tier('brigadeiro') >= 3) for (const a of this.ants) if (a.row === s.row && Math.abs(a.x - s.x) < 2) a.slow = Math.max(a.slow, 4);
    this.removeSweet(s);
  }

  private frontAnt(a: AntE): AntE | null {
    let best: AntE | null = null;
    for (const b of this.ants) {
      if (b === a || b.row !== a.row || (b.state !== 'walk' && b.state !== 'grab' && b.state !== 'steal')) continue;
      if (ANTS[b.kind].boss) continue;
      if (b.x < a.x && a.x - b.x < 0.46 && (!best || b.x > best.x)) best = b;
    }
    return best;
  }

  private updateAnts(dt: number) {
    for (const a of [...this.ants]) {
      a.t += dt;
      if (a.state === 'gone') { this.ants.splice(this.ants.indexOf(a), 1); continue; }
      if (a.state === 'dead') {
        if (a.kind === 'vespa' && a.y > 0) { a.y = Math.max(0, a.y - dt * 3); }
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
      if (a.bubble! > 0) {
        a.bubble! -= dt;
        if (a.bubble! <= 0) {
          a.bubble = 0;
          const burst = this.tier('chiclete') >= 3;
          if (burst) for (const o of this.ants) if (this.targetable(o) && o.row === a.row && Math.abs(o.x - a.x) < 0.9) this.damage(o, STATS.chiclete.pop, true);
          this.events.push({ e: 'bubblePop', a, burst });
        }
      }
      const slowMul = a.slow > 0 ? 1 - STATS.beijinho.slow : 1;
      if (a.slow > 0) a.slow -= dt;
      if (a.pushCd > 0) a.pushCd -= dt;
      if (a.dodgeCd > 0) a.dodgeCd -= dt;
      if (a.sticky > 0) a.sticky -= dt;
      if (a.hideCd! > 0) a.hideCd! -= dt;
      if (a.hasteT! > 0) a.hasteT! -= dt;
      if (a.hideT! > 0) { a.hideT! -= dt; if (a.state === 'walk') continue; }
      if (a.stun > 0) { a.stun -= dt; continue; }
      // armadilhas no chão (Paçoca, poça de Doce de Leite, farelo): valem também para quem volta carregando e para os chefões
      if ((a.state === 'carry' || a.state === 'carrySlice' || a.state === 'boss') && this.groundTraps(a, dt)) continue;
      if (a.state === 'boss' && a.grab && this.bossHold(a, a.grab, dt)) continue;
      const base = ANTS[a.kind].speed * (a.angry ? 1.35 : 1) * (this.level.mods?.speed ?? 1) * (this.hard ? STATS.hard.speed : 1);
      switch (a.state) {
        case 'dig': {
          a.x -= base * dt;
          const up = a.kind === 'minhoca' ? a.hopFrom : -0.35;
          if (a.x <= up) { a.state = 'emerge'; a.t = 0; a.x = up; a.dug = a.x < 0.2; this.events.push({ e: 'emerge', a }); if (a.kind === 'minhoca') this.events.push({ e: 'wormUp', a }); }
          break;
        }
        case 'emerge':
          if (a.t > 0.9) { a.state = 'walk'; }
          break;
        case 'walk': {
          if (a.hypno! > 0) {
            // hipnotizada: anda para trás, olhando o pirulito girar
            a.hypno! -= dt;
            a.x = Math.min(EXIT_X - 0.6, a.x + base * 0.8 * dt);
            break;
          }
          if (a.kind === 'joaninha' && a.flyCd > 0) a.flyCd -= dt;
          if (a.kind === 'patinadora') {
            a.flyCd -= dt;
            if (a.flyCd <= 0) {
              a.flyCd = 2.4;
              const opts = [a.row - 1, a.row + 1].filter((r) => this.level.rows.includes(r));
              if (opts.length) { const from = a.row; a.row = opts[this.rng.int(opts.length)]; this.events.push({ e: 'skate', a, from }); }
            }
          }
          if (a.kind === 'pulga') {
            a.pollenCd -= dt;
            if (a.pollenCd <= 0) { a.pollenCd = 3; const from = a.x; a.x = Math.max(CAKE_X + 0.1, a.x - 1.4); this.events.push({ e: 'flea', a, from }); break; }
          }
          if (a.kind === 'pedreira' && !a.built) {
            // a pedreira levanta um muro de biscoito na frente do primeiro doce
            const first = this.sweets.filter((x) => x.row === a.row && x.state === 'idle' && x.x < a.x && a.x - x.x < 2.6).sort((x, y) => y.x - x.x)[0];
            if (first && a.x - first.x > 0.9) {
              a.built = true; a.stun = STATS.pedreira.build;
              const wx = a.x - 0.45;
              if (!this.webs.some((w) => w.row === a.row && Math.abs(w.x - wx) < 1)) { const w: WebE = { id: this.nid++, row: a.row, x: wx, hp: STATS.pedreira.wall * this.toughness() }; this.webs.push(w); this.events.push({ e: 'webWall', w }); }
              break;
            }
          }
          if (a.kind === 'chicleteira') {
            // cospe uma bola de chiclete no doce da frente: ele fica colado, sem fazer nada
            a.gumCd = (a.gumCd ?? 1.5) - dt;
            if (a.gumCd <= 0) {
              const C = STATS.chicleteira;
              const t = this.sweets.filter((x) => x.row === a.row && x.state === 'idle' && x.x < a.x && a.x - x.x <= C.r && !(x.gum! > 0)).sort((x, y) => y.x - x.x)[0];
              if (t) { a.gumCd = C.cd; t.gum = C.stick; a.stun = 0.5; this.events.push({ e: 'gummed', a, s: t }); break; }
              a.gumCd = 0.4;
            }
          }
          if (this.walkSpecials(a, dt)) break;
          // doce na frente?
          let target: SweetE | null = null;
          for (const s of this.sweets) {
            if (s.row !== a.row || (s.state !== 'idle' && s.state !== 'lifting') || s.id === a.skip || !this.grabbable(s)) continue;
            if (a.x > s.x && a.x - s.x < 0.55) { target = s; break; }
          }
          const front = this.frontAnt(a);
          if (!target && front && front.state === 'grab' && front.grab && this.pull(front.grab) < this.weight(front.grab)) target = front.grab;
          if (target && a.kind === 'grilo' && !a.jumped) { a.jumped = true; a.state = 'hop'; a.hopT = 0; a.hopFrom = a.x; this.events.push({ e: 'hop', a }); break; }
          if (target && a.kind === 'soldado' && a.pushCd <= 0 && target.state === 'idle' && !target.grabbers.length && target.col > 0 && !this.grid[target.row][target.col - 1] && target.dizzy <= 0) {
            // a soldado empurra o doce uma casa para trás
            this.grid[target.row][target.col] = null;
            target.fromX = target.x; target.col -= 1; target.state = 'return'; target.retT = 0;
            a.pushCd = 2.4;
            this.events.push({ e: 'shove', a, s: target });
            break;
          }
          if (target && a.kind === 'rinoceronte' && a.cap > 0 && a.pushCd <= 0 && target.state === 'idle') {
            // chifrada: joga o doce duas casas para trás; doce pesado quebra o chifre
            a.pushCd = 2.4;
            if (this.weight(target) >= 3) { a.cap = 0; this.events.push({ e: 'hornBreak', a }); target.scared = 1.5; a.stun = 1; break; }
            this.events.push({ e: 'horn', a, s: target });
            if (target.type === 'bombom') { this.bombomBoom(target); break; }
            const back = [STATS.rinoceronte.push, 1].find((k) => target.col - k >= 0 && !this.grid[target.row][target.col - k]);
            if (back) { this.grid[target.row][target.col] = null; this.grid[target.row][target.col - back] = target; target.fromX = target.x; target.col -= back; target.state = 'return'; target.retT = 0; }
            else { target.dizzy = 2.5; this.events.push({ e: 'dizzy', s: target }); }
            break;
          }
          if (target && a.kind === 'besouro' && a.cap > 0 && a.pushCd <= 0 && target.state === 'idle') {
            a.pushCd = 1.3;
            if (this.weight(target) >= 3) { a.cap = 0; this.events.push({ e: 'ballBreak', a }); target.scared = 1.5; break; }
            this.events.push({ e: 'ballHit', a, s: target });
            if (target.type === 'bombom') { this.bombomBoom(target); a.cap = 0; break; }
            const back = [2, 1].find((k) => target.col - k >= 0 && !this.grid[target.row][target.col - k] && (!this.isLiquid(target.row) || target.boia));
            if (back) { this.grid[target.row][target.col] = null; target.fromX = target.x; target.col -= back; target.state = 'return'; target.retT = 0; }
            else { target.dizzy = 2.5; this.events.push({ e: 'dizzy', s: target }); }
            a.cap -= 9; a.ballHits++;
            if (a.cap <= 0) { a.cap = 0; this.events.push({ e: 'ballBreak', a }); }
            break;
          }
          if (target && a.kind === 'cavadora' && !a.jumped && target.state === 'idle') {
            // a cavadora cava por baixo do doce e sai do outro lado
            a.jumped = true;
            this.enterTunnel(a, a.row, Math.max(CAKE_X + 0.1, target.x - STATS.cavadora.back), STATS.cavadora.dive);
            break;
          }
          if (target && a.kind === 'joaninha') {
            if (a.flyCd <= 0) { const from = a.x; a.flyCd = STATS.joaninha.cd; a.x = Math.max(CAKE_X + 0.1, target.x - 0.7); this.events.push({ e: 'ladyHop', a, from }); break; }
          }
          if (target && a.kind === 'tatu' && a.rolling) {
            // o tatu-bola bate no doce, deixa ele tonto e se desenrola
            a.rolling = false;
            if (target.state === 'idle') { target.dizzy = Math.max(target.dizzy, 2); this.events.push({ e: 'dizzy', s: target }); }
            this.events.push({ e: 'unroll', a, s: target });
            a.stun = 0.6;
            break;
          }
          if (target && a.kind === 'cupim') {
            // o cupim não carrega: rói o doce até sumir com ele
            if (target.state !== 'idle') break;
            if (a.chew !== target) { a.chew = target; a.chewT = 0; this.events.push({ e: 'chew', a, s: target }); }
            const hard = target.type === 'peDeMoleque' || target.type === 'peMel';
            if (hard && this.tier('peDeMoleque') >= 3) { this.damage(a, 2 * dt, true); }
            a.chewT! += dt;
            if (a.chewT! >= STATS.cupim.chew * (hard ? 2.5 : 1)) {
              a.chew = null; a.chewT = 0;
              this.stats.lostSweets++;
              this.removeSweet(target);
              this.events.push({ e: 'chewed', a, s: target });
            }
            break;
          }
          if (target && (target.type === 'casquinha' || target.type === 'casquinhaTrufada') && target.state === 'idle' && target.hits > 0 && !(target.ice! > 0)) {
            // uma bola de sorvete cai na cabeça de quem tenta levar a casquinha
            const C = STATS.casquinha;
            target.hits--;
            this.stats.scoops++;
            this.events.push({ e: 'scoop', s: target, a });
            if (target.type === 'casquinhaTrufada') { for (const o of this.ants) if (this.targetable(o) && o.row === a.row && Math.abs(o.x - a.x) < 1.2) { this.damage(o, 10 * this.wedBoost('casquinhaTrufada'), true, 'explosao', true); if (o.state !== 'dead' && !ANTS[o.kind].boss) o.stun = Math.max(o.stun, C.stun); } }
            else { this.damage(a, C.dmg * (this.tier('casquinha') >= 2 ? 1.4 : 1), true); if ((a.state as string) !== 'dead' && !ANTS[a.kind].boss) a.stun = Math.max(a.stun, C.stun); }
            break;
          }
          if (target) {
            if (target.state === 'idle' && this.pull(target) < this.weight(target)) {
              a.state = 'grab';
              a.grab = target;
              a.slot = target.grabbers.length;
              target.grabbers.push(a);
              this.events.push({ e: 'grab', a, s: target });
              if (a.kind === 'empilhadeira') this.events.push({ e: 'forkLift', a, s: target });
              if (a.kind === 'garcom') this.events.push({ e: 'serve', a, s: target });
              if (target.type === 'peDeMoleque' || target.type === 'peMel') { this.stats.pricks++; this.events.push({ e: 'prick', a, s: target }); }
              if (this.pull(target) >= this.weight(target)) { target.state = 'lifting'; target.liftT = 0; }
            }
          } else if (!front) {
            const scent = this.trailUntil[a.row] > this.time && a.kind !== 'batedora' ? 1.35 : 1;
            const swim = this.isLiquid(a.row) ? STATS.swim : 1;
            const stick = a.sticky > 0 ? 1 - STATS.doceDeLeite.slow * (this.tier('doceDeLeite') >= 2 ? 1.2 : 1) : 1;
            const belt = this.isBelt(a.row) ? STATS.belt.speed : 1;
            const robo = a.kind === 'robo' ? this.roboGo(a, dt) : a.kind === 'minhoca' ? 0.45 : 1;
            const shade = belt * robo * (a.kind === 'sombra' && this.level.night && this.visible(a) ? 0.4 : 1) * (this.isIce(a.row) ? STATS.ice.speed : 1) * (a.kind === 'tatu' && a.rolling ? STATS.tatu.roll / ANTS.tatu.speed : 1) * ((a.hasteT ?? 0) > 0 ? 1.5 : 1);
            for (const g of this.goo) if (g.row === a.row && Math.abs(a.x - g.x) < 0.5 && a.kind !== 'tatu') { a.sticky = Math.max(a.sticky, 0.25); break; }
            a.x -= base * slowMul * scent * swim * Math.max(0.15, stick) * shade * dt;
            if (a.kind === 'batedora') { if (this.trailUntil[a.row] <= this.time) this.events.push({ e: 'trail', row: a.row }); this.trailUntil[a.row] = this.time + 10; }
          }
          if (a.x <= CAKE_X) { a.state = 'steal'; a.t = 0; }
          break;
        }
        case 'grab': {
          const s = a.grab;
          if (!s || s.state === 'gone' || s.state === 'return' || s.state === 'fall') { a.grab = null; a.state = 'walk'; break; }
          if (s.type === 'waferChoc') { this.damage(a, 3.2 * this.wedBoost(s.type) * dt, true, undefined, true); if ((a.state as string) === 'dead') break; }
          if (s.type === 'peDeMoleque' || s.type === 'peMel') { this.damage(a, STATS.peDeMoleque.prick * (s.type === 'peMel' ? 2 : 1) * (this.tier('peDeMoleque') >= 1 ? 1.4 : 1) * dt, true); if ((a.state as string) === 'dead') break; }
          // sozinha, sem levar tiro e sem ajuda chegando: contorna o doce e segue para o bolo
          if (s.state === 'idle' && this.pull(s) < this.weight(s)) {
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
          const sticky = (s.type === 'paoDeMel' && this.tier('paoDeMel') >= 3) || s.type === 'bemCasado' ? 0.5 : 1;
          if (s.type === 'peDeMoleque' || s.type === 'peMel') { this.damage(a, STATS.peDeMoleque.prick * dt, true); if ((a.state as string) === 'dead') break; }
          a.x += STATS.carrySpeed * slowMul * sticky * (this.isBelt(a.row) ? STATS.belt.carry : 1) * (a.kind === 'garcom' && s.grabbers.length === 1 ? STATS.garcom.carry : 1) * dt;
          break;
        }
        case 'steal': {
          if (a.t > 0.6) {
            const sl = this.slices.find((x) => x.state === 'home');
            if (!sl) { this.goBack(a); break; }
            // formiguinhas de correição: cada uma leva só um farelo; três farelos fazem uma fatia
            if (a.kind === 'correicao' && ++this.nibbles % 3 !== 0) { a.state = 'carrySlice'; a.slice = null; this.events.push({ e: 'nibble', a }); break; }
            sl.state = 'carried';
            sl.carrier = a;
            a.slice = sl;
            a.state = 'carrySlice';
            this.stats.thefts++; if (!a.dug) this.stats.crossed++;
            this.events.push({ e: 'sliceStolen', slice: sl, a });
          }
          break;
        }
        case 'fly': {
          if (a.kind === 'mariposa') {
            let tgt: SweetE | null = null;
            for (const s of this.sweets) if ((s.type === 'vela' || s.type === 'cupcakeVela') && (s.state === 'idle') && (!tgt || s.x > tgt.x)) tgt = s;
            if (tgt) {
              const sp = ANTS.mariposa.speed * slowMul;
              a.x += Math.sign(tgt.x + 0.2 - a.x) * Math.min(Math.abs(tgt.x + 0.2 - a.x), sp * dt);
              a.z += Math.sign(tgt.row - a.z) * Math.min(Math.abs(tgt.row - a.z), sp * 1.4 * dt);
              a.row = Math.round(a.z);
              a.y = 1.0;
              if (Math.abs(a.x - tgt.x - 0.2) < 0.12 && Math.abs(a.z - tgt.row) < 0.12) {
                // apaga a vela com as asas e vai embora
                this.events.push({ e: 'snuff', a, s: tgt });
                if (tgt.type === 'vela') { this.stats.lostSweets++; this.removeSweet(tgt); } else tgt.type = 'cupcake';
                a.state = 'carrySlice'; a.slice = null;
              }
              break;
            }
          }
          if (a.kind === 'mosca') {
            // pousa no torrão de açúcar mais perto (que ninguém pegou) e come
            const cube = this.cubes.filter((c) => c.state === 'rest' && c.t > 2 && c.x < a.x + 0.4 && Math.abs(c.z - a.z) <= 1.2).sort((p, q) => q.x - p.x)[0];
            if (cube) {
              const sp = ANTS.mosca.speed * slowMul;
              a.x += Math.sign(cube.x - a.x) * Math.min(Math.abs(cube.x - a.x), sp * dt);
              a.z += Math.sign(cube.z - a.z) * Math.min(Math.abs(cube.z - a.z), sp * 1.5 * dt);
              a.row = Math.round(Math.max(0, Math.min(4, a.z)));
              a.y = 1.0;
              if (Math.abs(a.x - cube.x) < 0.15 && Math.abs(a.z - cube.z) < 0.15) { cube.state = 'done'; this.events.push({ e: 'flyEat', a, c: cube }); this.events.push({ e: 'cubeGone', c: cube }); }
              break;
            }
          }
          if (a.kind === 'morcego') {
            a.pollenCd -= dt;
            if (a.pollenCd <= 0) {
              const M = STATS.morcego;
              const hit = this.sweets.filter((o) => o.state === 'idle' && Math.abs(o.row - a.row) <= 1 && Math.abs(o.x - a.x) <= M.r);
              if (hit.length) {
                a.pollenCd = M.screech;
                for (const o of hit) { o.dizzy = Math.max(o.dizzy, M.dizzy); this.events.push({ e: 'dizzy', s: o }); }
                this.events.push({ e: 'screech', a, n: hit.length });
              } else a.pollenCd = 0.4;
            }
          }
          if (a.kind === 'alada' && a.x < STATS.alada.land) { a.state = 'walk'; a.y = 0; this.events.push({ e: 'land', a }); break; }
          a.x -= ANTS[a.kind].speed * slowMul * dt;
          a.y = 1.0;
          a.z += (a.row - a.z) * Math.min(1, dt * 3);
          if (a.x <= CAKE_X) {
            const sl = this.slices.find((x) => x.state === 'home');
            if (sl) { sl.state = 'carried'; sl.carrier = a; a.slice = sl; a.state = 'carrySlice'; this.stats.thefts++; this.stats.crossed++; this.events.push({ e: 'sliceStolen', slice: sl, a }); }
            else this.goBack(a);
          }
          break;
        }
        case 'tunnel': {
          a.tunT = (a.tunT ?? 0) - dt;
          if (a.tunT <= 0 && a.tunTo) {
            a.row = a.tunTo.row; a.z = a.row; a.x = a.tunTo.x; a.state = 'emerge'; a.t = 0; a.dug = a.x < 0.2;
            this.events.push({ e: 'tunnelOut', a, row: a.row, x: a.x });
            this.glareAt(a, STATS.olhoSogra.stun);
          }
          break;
        }
        case 'hang': {
          const t = a.spTarget;
          a.spT = (a.spT ?? 0) + dt;
          if (a.spPhase === 'down') {
            a.y = Math.max(0.7, a.y - 2.4 * dt);
            if (t && t.state === 'idle') a.x = t.x + 0.08;
            if (a.y <= 0.7) {
              if (t && t.state === 'idle' && t.row === a.row) { t.web = 5; this.events.push({ e: 'webbed', a, s: t }); }
              a.spPhase = 'stay'; a.spT = 0;
            }
          } else if (a.spPhase === 'stay') {
            if (a.spT > 3) { a.spPhase = 'up'; this.events.push({ e: 'spiderUp', a }); }
          } else {
            a.y += 1.8 * dt;
            if (a.y > 3.6) { a.spN = (a.spN ?? 0) + 1; if (a.spN >= 3) a.state = 'gone'; else this.spiderAim(a); }
          }
          break;
        }
        case 'carrySlice': {
          a.x += STATS.carrySpeed * (a.kind === 'vespa' ? 1.2 : 1.15) * slowMul * dt;
          a.z += (a.row + 0.42 - a.z) * Math.min(1, dt * 2);
          const sl = a.slice;
          if (!sl) {
            if (a.emptyBack && a.y < 0.3) {
              // voltando de mãos vazias: o primeiro doce do caminho vai junto
              const t = this.sweets.find((o) => o.row === a.row && o.state === 'idle' && o.id !== a.skip && o.x > a.x - 0.1 && o.x - a.x < 0.55 && this.grabbable(o) && this.pull(o) < this.weight(o));
              if (t) {
                a.emptyBack = false; a.state = 'grab'; a.grab = t; a.slot = t.grabbers.length; t.grabbers.push(a); a.wait = 0;
                this.events.push({ e: 'grab', a, s: t });
                if (t.type === 'peDeMoleque' || t.type === 'peMel') { this.stats.pricks++; this.events.push({ e: 'prick', a, s: t }); }
                if (this.pull(t) >= this.weight(t)) { t.state = 'lifting'; t.liftT = 0; }
                break;
              }
            }
            if (a.x > EXIT_X) a.state = 'gone';
            break;
          }
          sl.x = a.x; sl.z = a.z; sl.y = a.kind === 'vespa' ? 0.75 : 0.5;
          if (a.x > EXIT_X) {
            sl.state = 'lost'; sl.carrier = null; a.slice = null; a.state = 'gone';
            this.events.push({ e: 'sliceLost', slice: sl });
          }
          break;
        }
        case 'hop': {
          a.hopT += dt;
          const u = Math.min(1, a.hopT / 0.6);
          a.x = a.hopFrom - 1.7 * u;
          a.y = Math.sin(u * Math.PI) * 0.9;
          if (u >= 1) { a.y = 0; a.state = 'walk'; if (a.x <= CAKE_X) { a.state = 'steal'; a.t = 0; } }
          break;
        }
        case 'boss':
          if (a.kind === 'lagarta') this.updateLagarta(a, dt); else if (a.kind === 'besourao') this.updateBesourao(a, dt); else if (a.kind === 'aranha') this.updateAranha(a, dt); else if (a.kind === 'barao') this.updateBarao(a, dt); else if (a.kind === 'escorpiao') this.updateEscorpiao(a, dt); else if (a.kind === 'centopeia') this.updateCentopeia(a, dt); else if (a.kind === 'rainha') this.updateRainha(a, dt); else if (a.kind === 'gafanhoto') this.updateGafanhoto(a, dt); else if (a.kind === 'toupeira') this.updateToupeira(a, dt); else if (a.kind === 'escaravelho') this.updateEscaravelho(a, dt); else this.updateBoss(a, dt);
          break;
      }
      if (a.state === 'walk' || a.state === 'dig') a.z += (a.row - a.z) * Math.min(1, dt * 3);
    }
  }

  /** chegou no bolo e não sobrou fatia: não fica parado lá, dá meia-volta */
  private goBack(a: AntE) {
    a.state = 'carrySlice'; a.slice = null; a.emptyBack = true; a.y = a.kind === 'vespa' || a.y > 0.3 ? a.y : 0;
    this.events.push({ e: 'turnBack', a });
  }

  /** o chefão está segurando um doce para arrancar: o doce se defende como faria com uma formiga */
  private bossHold(a: AntE, s: SweetE, dt: number): boolean {
    if (s.state !== 'idle') return false;
    const L = (STATS.lift as Partial<Record<SweetId, number>>)[s.type] ?? 1;
    // muralha: o chefão demora mais para arrancar
    if (L > 1) { a.capT = (a.capT ?? 0) - dt * (1 - 1 / Math.sqrt(L)); if (a.kind === 'sargento' && a.bossPhase === 'flick') a.bossT -= dt * (1 - 1 / Math.sqrt(L)); }
    const cd = (this.holdCd.get(s.id) ?? 0) - dt;
    this.holdCd.set(s.id, cd);
    const ready = cd <= 0;
    const wait = (t: number) => this.holdCd.set(s.id, t);
    switch (s.type) {
      case 'bombom': this.bombomBoom(s); a.grab = null; return true;
      case 'casquinha': case 'casquinhaTrufada':
        if (ready && s.hits > 0) { s.hits--; wait(1.4); this.stats.scoops++; this.events.push({ e: 'scoop', s, a }); this.damage(a, (s.type === 'casquinhaTrufada' ? 13 * this.wedBoost(s.type) : STATS.casquinha.dmg * (this.tier('casquinha') >= 2 ? 1.4 : 1)) * 1.5, true); a.stun = Math.max(a.stun, 0.6); return true; }
        break;
      case 'peDeMoleque': case 'peMel':
        this.damage(a, STATS.peDeMoleque.prick * (s.type === 'peMel' ? 2 : 1) * (this.tier('peDeMoleque') >= 1 ? 1.4 : 1) * 2.5 * dt, true);
        if (ready) { wait(1); this.events.push({ e: 'prick', s, a }); }
        break;
      case 'mariaMole':
        if (ready) { wait(STATS.mariaMole.every); a.grab = null; a.capT = 0; if (a.kind === 'sargento') { a.bossPhase = 'walk'; a.bossT = 0; } a.x = Math.min(EXIT_X - 0.4, a.x + STATS.mariaMole.push * 0.6); a.stun = Math.max(a.stun, 0.6); this.stats.mmBoings++; this.events.push({ e: 'mmBoing', s, n: 1 }); return true; }
        break;
      case 'quebraQueixo':
        if (ready) { wait(STATS.quebraQueixo.cd * 1.5); a.stun = Math.max(a.stun, STATS.quebraQueixo.stun * 0.5); this.damage(a, 6, true); this.stats.jaws++; this.events.push({ e: 'jaw', s, a }); return true; }
        break;
      case 'boloDeRolo': a.slow = Math.max(a.slow, 2); break;
      case 'bemCasado': a.slow = Math.max(a.slow, 2); this.damage(a, 1.5 * this.wedBoost(s.type) * dt, true, undefined, true); break;
      case 'boloNoivos': this.damage(a, 3 * this.wedBoost(s.type) * dt, true, undefined, true); break;
      case 'waferChoc': this.damage(a, 4 * this.wedBoost(s.type) * dt, true, undefined, true); break;
      case 'pave': if (this.tier('pave') >= 2) a.sticky = Math.max(a.sticky, 1); break;
    }
    return false;
  }

  /** armadilhas do chão para quem não está andando normal: bichos voltando com o roubo e chefões */
  private groundTraps(a: AntE, dt: number): boolean {
    if (a.y > 0.05 || a.kind === 'vespa' || a.kind === 'alada' || a.kind === 'mosca' || a.kind === 'morcego' || a.kind === 'mariposa' || (a.kind === 'lagarta' && a.lagPhase === 'fly')) return false;
    const boss = !!ANTS[a.kind].boss;
    for (const s of this.sweets) {
      if (s.row !== a.row || s.state !== 'idle') continue;
      if (s.type === 'doceDeLeite') {
        const len = STATS.doceDeLeite.len + (this.tier('doceDeLeite') >= 1 ? 1 : 0);
        if (a.x > s.x + 0.4 && a.x < s.x + 0.5 + len) { a.slow = Math.max(a.slow, boss ? 0.5 : 0.8); a.sticky = 0.25; if (this.tier('doceDeLeite') >= 3 && this.rng.next() < dt) this.damage(a, 1, true); }
      }
      if (s.type === 'pacoca' && s.cd <= 0 && Math.abs(a.x - s.x) < (boss ? 0.55 : 0.3)) {
        const P = STATS.pacoca;
        a.stun = P.stun * (this.tier('pacoca') >= 3 ? 1.6 : 1) * (boss ? 0.45 : 1);
        s.cd = P.rebuild * (this.tier('pacoca') >= 2 ? 0.7 : 1);
        this.damage(a, P.dmg * (this.tier('pacoca') >= 1 ? 1.4 : 1) * (boss ? 2 : 1), true);
        this.events.push({ e: 'crumble', s, a });
        return true;
      }
    }
    for (const c of this.crumbs) if (c.row === a.row && !a.crumbed.has(c.id) && a.x >= c.x0 && a.x <= c.x1) { a.crumbed.add(c.id); a.stun = STATS.brigPacoca.stun * (boss ? 0.45 : 1); this.events.push({ e: 'crumbStuck', a }); return true; }
    return false;
  }

  /** o que acontece com uma formiga andando antes de procurar doces: curvas da trilha, limão, paçoca, farelo */
  private walkSpecials(a: AntE, dt: number): boolean {
    const turns = this.level.turns;
    if (turns) for (let i = 0; i < turns.length; i++) {
      const t = turns[i];
      if (t.row === a.row && !a.turned.has(i) && a.x <= t.col + 0.05 && a.x > t.col - 0.6 && this.level.rows.includes(t.to)) { a.turned.add(i); const from = a.row; a.row = t.to; this.events.push({ e: 'turn', a, from }); }
    }
    const tun = this.level.tunnels;
    if (tun) for (let i = 0; i < tun.length; i++) {
      const [r, c, tr, tc] = tun[i];
      if (r === a.row && !a.turned.has(100 + i) && a.x <= c + 0.1 && a.x > c - 0.6 && this.level.rows.includes(tr)) {
        a.turned.add(100 + i);
        this.enterTunnel(a, tr, tc + 0.25);
        return true;
      }
    }
    for (const s of this.sweets) {
      if (s.row !== a.row || s.state !== 'idle') continue;
      if (s.type === 'doceDeLeite') {
        const len = STATS.doceDeLeite.len + (this.tier('doceDeLeite') >= 1 ? 1 : 0);
        if (a.x > s.x + 0.4 && a.x < s.x + 0.5 + len) { a.sticky = 0.25; if (this.tier('doceDeLeite') >= 3 && this.rng.next() < dt) this.damage(a, 1, true); }
      }
      if ((s.type === 'limao' || s.type === 'tortaLimao') && a.dodgeCd <= 0 && a.x > s.x && a.x - s.x < STATS.limao.range * (this.tier('limao') >= 1 ? 1.3 : 1)) {
        const opts = [a.row - 1, a.row + 1].filter((r) => this.level.rows.includes(r) && !this.sweets.some((x) => x.row === r && x.type === 'limao' && Math.abs(x.x - s.x) < 1.5));
        if (opts.length) {
          const from = a.row;
          a.row = opts[this.rng.int(opts.length)];
          a.dodgeCd = 1.2;
          this.stats.dodges++;
          if (this.tier('limao') >= 3) this.damage(a, 2, true);
          this.events.push({ e: 'dodge', a, from, s });
          return true;
        }
      }
      if (s.type === 'pacoca' && s.cd <= 0 && Math.abs(a.x - s.x) < 0.28 && a.y <= 0.01) {
        const P = STATS.pacoca;
        a.stun = P.stun * (this.tier('pacoca') >= 3 ? 1.6 : 1);
        s.cd = P.rebuild * (this.tier('pacoca') >= 2 ? 0.7 : 1);
        this.damage(a, P.dmg * (this.tier('pacoca') >= 1 ? 1.4 : 1), true);
        this.events.push({ e: 'crumble', s, a });
        return true;
      }
    }
    for (const c of this.crumbs) if (c.row === a.row && !a.crumbed.has(c.id) && a.x >= c.x0 && a.x <= c.x1) { a.crumbed.add(c.id); a.stun = STATS.brigPacoca.stun; this.events.push({ e: 'crumbStuck', a }); return true; }
    void dt;
    return false;
  }

  /** o Bombom Surpresa explode quando tentam levá-lo (ou quando a bala do Capitão acerta) */
  private fireStar(s: SweetE, tgt: AntE) {
    const E = STATS.estrela;
    const lead = tgt.state === 'walk' || tgt.state === 'fly' ? ANTS[tgt.kind].speed * E.flight * 0.8 : 0;
    const shot: ShotE = { id: this.nid++, kind: 'star', row: s.row, x: s.x + 0.2, x0: s.x + 0.2, tx: Math.max(s.x + 0.5, tgt.x - lead), t: 0, dur: E.flight, dmg: E.dmg * (this.tier('estrela') >= 1 ? 1.25 : 1), pierce: 1, slow: 0, hit: new Set(), from: s.id };
    this.shots.push(shot);
    this.events.push({ e: 'shoot', s, shot });
  }
  private bombomBoom(s: SweetE) {
    const B = STATS.bombom;
    const T = this.tier('bombom');
    const r = B.r * (T >= 1 ? 1.3 : 1), dmg = B.dmg * (T >= 2 ? 1.35 : 1);
    this.events.push({ e: 'bombomBoom', s });
    this.stats.bombs++;
    for (const a of this.ants) {
      if (!this.targetable(a)) continue;
      const dr = Math.abs(a.row - s.row);
      if (dr <= 1 && Math.abs(a.x - s.x) < r) {
        this.damage(a, dmg * (dr ? 0.5 : 1), true, 'explosao');
        if (T >= 3) a.slow = Math.max(a.slow, 3);
        // o susto da explosão faz quem estava levando alguma coisa largar tudo (o doce ou a fatia voltam para casa)
        if (a.state === 'carry' || a.state === 'carrySlice' || a.state === 'grab') { this.release(a); a.state = 'walk'; a.stun = Math.max(a.stun, 1.2); }
      }
    }
    this.removeSweet(s);
  }

  /** Capitão Besourão: navega na calda atirando balas de açúcar; quando o barco afunda, vem a pé */
  private updateBarao(a: AntE, dt: number) {
    const rows = this.level.rows;
    a.z += (a.row - a.z) * Math.min(1, dt * 2.5);
    if (a.stun > 0) return;
    if (!a.angry && a.hp < a.maxHp * 0.5) {
      // bravo: patina mais rápido e chama uma nevasca
      a.angry = true; this.events.push({ e: 'bossAngry', a });
      if (this.time > this.sunUntil) { this.blizX = 9.8; this.blizT = 0; this.blizHit.clear(); this.events.push({ e: 'blizzard', on: true }); }
    }
    a.flyCd -= dt; a.cannonCd -= dt; a.summonCd -= dt;
    if (a.flyCd <= 0 && !a.grab) {
      a.flyCd = a.angry ? 6 : 8.5;
      const opts = [a.row - 1, a.row + 1].filter((r) => rows.includes(r));
      if (opts.length) { const from = a.row; a.row = opts[this.rng.int(opts.length)]; this.events.push({ e: 'baraoSkate', a, from }); }
    }
    if (a.cannonCd <= 0) {
      a.cannonCd = a.angry ? 7.5 : 10;
      // sopro gelado: congela os dois doces mais perto à frente (a não ser que estejam quentinhos)
      const t = this.sweets.filter((s) => s.state === 'idle' && Math.abs(s.row - a.row) <= 1 && s.x < a.x && !this.warm(s.x, s.row) && s.type !== 'chocolateQuente' && s.type !== 'chocMarsh').sort((x, y) => y.x - x.x).slice(0, 2);
      for (const s of t) s.ice = 6;
      if (t.length) this.events.push({ e: 'baraoBlow', a, s: t });
    }
    if (a.summonCd <= 0) { a.summonCd = 16; for (let i = 0; i < 2; i++) this.spawnAnt('patinadora', rows[this.rng.int(rows.length)], SPAWN_X); }
    if (a.grab) {
      const s = a.grab;
      if (s.state !== 'idle') { a.grab = null; return; }
      s.scared = 2; s.ice = Math.max(s.ice ?? 0, 1);
      a.capT += dt;
      if (a.capT > 1.8) { this.events.push({ e: 'bossFlick', a, s }); this.stats.lostSweets++; if (s.type === 'bombom') this.bombomBoom(s); else this.removeSweet(s); a.grab = null; }
      return;
    }
    for (const s of this.sweets) if (s.row === a.row && s.state === 'idle' && a.x > s.x && a.x - s.x < 0.85 && SWEETS[s.type].weight > 0) { a.grab = s; a.capT = 0; return; }
    a.x -= ANTS.barao.speed * (a.angry ? 1.4 : 1) * (a.slow > 0 ? 0.6 : 1) * (a.sticky > 0 ? 0.5 : 1) * dt;
    if (a.x <= CAKE_X + 0.3) { for (const sl of this.slices) sl.state = 'lost'; this.lose(); }
  }

  /** General Escorpião: ferroa os doces com caramelo, chama erupções e, bravo, corre entre as faixas */
  private updateEscorpiao(a: AntE, dt: number) {
    const rows = this.level.rows;
    a.z += (a.row - a.z) * Math.min(1, dt * 2.5);
    if (a.stun > 0) return;
    if (!a.angry && a.hp < a.maxHp * 0.5) { a.angry = true; this.events.push({ e: 'bossAngry', a }); this.eruptNow(5, 0.8); }
    a.flyCd -= dt; a.cannonCd -= dt; a.summonCd -= dt;
    if (a.flyCd <= 0 && !a.grab) {
      a.flyCd = a.angry ? 7 : 10;
      const opts = [a.row - 1, a.row + 1].filter((r) => rows.includes(r));
      if (opts.length) { const from = a.row; a.row = opts[this.rng.int(opts.length)]; this.events.push({ e: 'scuttle', a, from }); }
    }
    if (a.cannonCd <= 0 && !a.grab) {
      // ferroada: o doce mais perto à frente gruda no caramelo e fica tonto
      const t = this.sweets.filter((s) => s.state === 'idle' && s.row === a.row && s.x < a.x && a.x - s.x < 2.4 && !this.covered(s.col, s.row)).sort((x, y) => y.x - x.x)[0];
      if (t) { a.cannonCd = a.angry ? 6 : 8; t.caramel = 7; t.dizzy = Math.max(t.dizzy, 1.2); this.events.push({ e: 'sting', a, s: t }); }
      else a.cannonCd = 1;
    }
    if (a.summonCd <= 0) { a.summonCd = a.angry ? 11 : 15; this.events.push({ e: 'rumble' }); this.eruptNow(4, 0.8); }
    if (a.grab) {
      const s = a.grab;
      if (s.state !== 'idle') { a.grab = null; return; }
      s.scared = 2;
      a.capT += dt;
      if (a.capT > 2.4) { this.events.push({ e: 'bossFlick', a, s }); this.stats.lostSweets++; if (s.type === 'bombom') this.bombomBoom(s); else this.removeSweet(s); a.grab = null; }
      return;
    }
    for (const s of this.sweets) if (s.row === a.row && s.state === 'idle' && a.x > s.x && a.x - s.x < 0.85 && SWEETS[s.type].weight > 0) {
      if (this.weight(s) >= 4) { if (a.cannonCd > 1) a.cannonCd = 0.5; break; } // pesado demais: ferroa
      a.grab = s; a.capT = 0; return;
    }
    if (this.sweets.some((s) => s.row === a.row && s.state === 'idle' && a.x > s.x && a.x - s.x < 0.85 && this.weight(s) >= 4)) return;
    a.x -= ANTS.escorpiao.speed * (a.angry ? 1.35 : 1) * (a.slow > 0 ? 0.6 : 1) * (a.sticky > 0 ? 0.5 : 1) * dt;
    for (const g of this.goo) if (g.row === a.row && Math.abs(a.x - g.x) < 0.5) { a.sticky = Math.max(a.sticky, 0.25); break; }
    if (a.x <= CAKE_X + 0.3) { for (const sl of this.slices) sl.state = 'lost'; this.lose(); }
  }

  /** Madame Centopeia: pisa forte (doces tontos e empurrados), troca de faixa, agarra e joga longe */
  private updateCentopeia(a: AntE, dt: number) {
    const rows = this.level.rows;
    a.z += (a.row - a.z) * Math.min(1, dt * 2.5);
    if (a.stun > 0) return;
    if (!a.angry && a.hp < a.maxHp * 0.5) {
      a.angry = true; this.events.push({ e: 'bossAngry', a });
      for (let i = 0; i < 2; i++) this.spawnAnt('joaninha', rows[this.rng.int(rows.length)], SPAWN_X);
    }
    a.flyCd -= dt; a.cannonCd -= dt;
    if (a.flyCd <= 0 && !a.grab) {
      a.flyCd = a.angry ? 7 : 10;
      const opts = [a.row - 1, a.row + 1].filter((r) => rows.includes(r));
      if (opts.length) { const from = a.row; a.row = opts[this.rng.int(opts.length)]; this.events.push({ e: 'centLane', a, from }); }
    }
    if (a.cannonCd <= 0 && !a.grab) {
      a.cannonCd = a.angry ? 7 : 9.5;
      // pisão: os doces perto ficam tontos e vão uma casa para trás
      const hit = this.sweets.filter((s) => s.state === 'idle' && Math.abs(s.row - a.row) <= 1 && s.x < a.x + 0.3 && a.x - s.x < 1.8);
      for (const s of hit) {
        s.dizzy = Math.max(s.dizzy, 2);
        if (this.weight(s) < 3 && s.col > 0 && !this.grid[s.row][s.col - 1]) { this.grid[s.row][s.col] = null; s.fromX = s.x; s.col -= 1; s.state = 'return'; s.retT = 0; }
      }
      this.events.push({ e: 'stomp', a, s: hit });
    }
    if (a.grab) {
      const s = a.grab;
      if (s.state !== 'idle') { a.grab = null; return; }
      s.scared = 2;
      a.capT += dt;
      if (a.capT > 2.6) { this.events.push({ e: 'bossFlick', a, s }); this.stats.lostSweets++; if (s.type === 'bombom') this.bombomBoom(s); else this.removeSweet(s); a.grab = null; }
      return;
    }
    let blocked = false;
    for (const s of this.sweets) if (s.row === a.row && s.state === 'idle' && a.x > s.x && a.x - s.x < 0.85 && SWEETS[s.type].weight > 0) {
      if (this.weight(s) >= 4) { blocked = true; if (a.cannonCd > 1.5) a.cannonCd = 1.5; break; }
      a.grab = s; a.capT = 0; return;
    }
    if (blocked) return;
    a.x -= ANTS.centopeia.speed * (a.angry ? 1.3 : 1) * (a.slow > 0 ? 0.6 : 1) * (a.sticky > 0 ? 0.5 : 1) * dt;
    if (a.x <= CAKE_X + 0.3) { for (const sl of this.slices) sl.state = 'lost'; this.lose(); }
  }

  /** Rainha Formiga: chama a guarda, dá ordens que apressam a corte e foge pelos túneis */
  private updateEscaravelho(a: AntE, dt: number) {
    const rows = this.level.rows;
    const K = STATS.escaravelho;
    a.z += (a.row - a.z) * Math.min(1, dt * 2.5);
    if (a.stun > 0) return;
    if (!a.angry && a.hp < a.maxHp * 0.5) {
      a.angry = true; this.events.push({ e: 'bossAngry', a });
      for (const r of rows.filter((x) => x !== a.row).slice(0, 3)) this.spawnAnt('garcom', r, SPAWN_X);
    }
    a.flyCd -= dt; a.summonCd -= dt;
    if (a.summonCd <= 0) { a.summonCd = K.summon * (a.angry ? 0.7 : 1); const r = [a.row - 1, a.row + 1].filter((x) => rows.includes(x)); for (const rr of r.length ? r : [a.row]) this.spawnAnt(this.rng.next() < 0.6 ? 'garcom' : 'barata', rr, Math.min(SPAWN_X, a.x + 1)); }
    if (a.flyCd <= 0) {
      // o Rei bate o cetro e manda girar a mesa (e ele mesmo muda de faixa junto)
      a.flyCd = K.spin * (a.angry ? 0.7 : 1);
      this.events.push({ e: 'kingSpin', a });
      this.spinWarn();
      return;
    }
    if (a.grab) {
      const sw = a.grab;
      if (sw.state !== 'idle') { a.grab = null; return; }
      sw.scared = 2;
      a.capT += dt;
      if (a.capT > (a.angry ? 2.6 : 3.2)) { this.events.push({ e: 'bossFlick', a, s: sw }); this.stats.lostSweets++; if (sw.type === 'bombom') this.bombomBoom(sw); else this.removeSweet(sw); a.grab = null; }
      return;
    }
    for (const sw of this.sweets) if (sw.row === a.row && sw.state === 'idle' && a.x > sw.x && a.x - sw.x < 0.9 && SWEETS[sw.type].weight > 0) {
      if (sw.type === 'quebraQueixo' && sw.cd <= 0) { sw.cd = STATS.quebraQueixo.cd; a.stun = 1.2; this.stats.jaws++; this.events.push({ e: 'jaw', s: sw, a }); return; }
      if (this.weight(sw) >= 5) return;
      a.grab = sw; a.capT = 0; return;
    }
    a.x -= ANTS.escaravelho.speed * (a.angry ? 1.35 : 1) * (a.slow > 0 ? 0.6 : 1) * (a.sticky > 0 ? 0.5 : 1) * dt;
    if (a.x <= CAKE_X + 0.3) { for (const sl of this.slices) sl.state = 'lost'; this.lose(); }
  }

  private updateToupeira(a: AntE, dt: number) {
    const rows = this.level.rows;
    const T = STATS.toupeira;
    a.z += (a.row - a.z) * Math.min(1, dt * 3);
    if ((a.tunT ?? 0) > 0) {
      // cavando por baixo: sai em outra faixa, mais para a frente, e o teto desmorona em volta
      a.tunT! -= dt;
      if (a.tunT! <= 0) {
        a.tunT = 0;
        const from = a.row, fromX = a.x;
        const opts = rows.filter((r) => r !== a.row);
        a.row = opts.length ? opts[this.rng.int(opts.length)] : a.row; a.z = a.row;
        let nx = Math.max(CAKE_X + 1.5, a.x - 1.4);
        for (const sw of this.sweets) if (sw.row === a.row && sw.state === 'idle' && Math.abs(sw.x - nx) < 0.6) nx = sw.x + 0.7;
        a.x = Math.min(8.6, nx);
        this.events.push({ e: 'toupUp', a, from, fromX });
        this.caveNow(a.angry ? 4 : 3, { x: a.x - 1, row: a.row });
      }
      return;
    }
    if (a.stun > 0) return;
    if (!a.angry && a.hp < a.maxHp * 0.5) {
      a.angry = true; this.events.push({ e: 'bossAngry', a });
      for (const r of rows.filter((x) => x !== a.row).slice(0, 2)) this.spawnAnt('minhoca', r, SPAWN_X);
    }
    a.flyCd -= dt; a.summonCd -= dt;
    if (a.summonCd <= 0) { a.summonCd = a.angry ? 10 : 14; this.spawnAnt(this.rng.next() < 0.5 ? 'minhoca' : 'morcego', rows[this.rng.int(rows.length)], SPAWN_X); }
    if (a.flyCd <= 0 && !a.grab) {
      a.flyCd = T.dig * (a.angry ? 0.7 : 1);
      a.tunT = T.under;
      this.events.push({ e: 'toupDig', a });
      return;
    }
    if (a.grab) {
      const sw = a.grab;
      if (sw.state !== 'idle') { a.grab = null; return; }
      sw.scared = 2;
      a.capT += dt;
      if (a.capT > 2.4) { this.events.push({ e: 'bossFlick', a, s: sw }); this.stats.lostSweets++; if (sw.type === 'bombom') this.bombomBoom(sw); else this.removeSweet(sw); a.grab = null; }
      return;
    }
    for (const sw of this.sweets) if (sw.row === a.row && sw.state === 'idle' && a.x > sw.x && a.x - sw.x < 0.9 && SWEETS[sw.type].weight > 0) {
      if (sw.type === 'quebraQueixo' && sw.cd <= 0) { sw.cd = STATS.quebraQueixo.cd; a.stun = 1.2; this.stats.jaws++; this.events.push({ e: 'jaw', s: sw, a }); return; }
      if (this.weight(sw) >= 4) return;
      a.grab = sw; a.capT = 0; return;
    }
    a.x -= ANTS.toupeira.speed * (a.angry ? 1.3 : 1) * (a.slow > 0 ? 0.6 : 1) * (a.sticky > 0 ? 0.5 : 1) * dt;
    if (a.x <= CAKE_X + 0.3) { for (const sl of this.slices) sl.state = 'lost'; this.lose(); }
  }

  private updateGafanhoto(a: AntE, dt: number) {
    const rows = this.level.rows;
    const G = STATS.gafanhoto;
    a.z += (a.row - a.z) * Math.min(1, dt * 3);
    if (a.y > 0) a.y = Math.max(0, a.y - dt * 2.4);
    if (a.stun > 0) return;
    if (!a.angry && a.hp < a.maxHp * 0.5) {
      a.angry = true; this.events.push({ e: 'bossAngry', a });
      for (const r of rows.filter((x) => x !== a.row).slice(0, 2)) this.spawnAnt('robo', r, SPAWN_X);
    }
    a.flyCd -= dt; a.cannonCd -= dt;
    if (a.cannonCd <= 0) {
      // puxa a alavanca: as esteiras dão um tranco duplo e as formigas apressam o passo
      a.cannonCd = G.lever * (a.angry ? 0.75 : 1);
      this.beltShift(true); this.beltShift(true);
      for (const o of this.ants) if (o !== a && this.targetable(o)) o.hasteT = 3;
      this.events.push({ e: 'gafLever', a });
      if (a.angry) this.spawnAnt('robo', rows[this.rng.int(rows.length)], SPAWN_X);
      return;
    }
    if (a.flyCd <= 0 && !a.grab) {
      // um pulo enorme para outra faixa, e um pouco para a frente
      a.flyCd = G.hop * (a.angry ? 0.75 : 1);
      const opts = rows.filter((r) => Math.abs(r - a.row) >= 1 && Math.abs(r - a.row) <= 2);
      if (opts.length) {
        const from = a.row, fromX = a.x;
        a.row = opts[this.rng.int(opts.length)];
        let nx = Math.max(CAKE_X + 1.2, a.x - 1.2);
        for (const sw of this.sweets) if (sw.row === a.row && sw.state === 'idle' && Math.abs(sw.x - nx) < 0.6) nx = sw.x + 0.7;
        a.x = Math.min(8.6, nx); a.y = 1.2;
        this.events.push({ e: 'gafHop', a, from, fromX });
        return;
      }
    }
    if (a.grab) {
      const sw = a.grab;
      if (sw.state !== 'idle') { a.grab = null; return; }
      sw.scared = 2;
      a.capT += dt;
      if (a.capT > 2.4) { this.events.push({ e: 'bossFlick', a, s: sw }); this.stats.lostSweets++; if (sw.type === 'bombom') this.bombomBoom(sw); else this.removeSweet(sw); a.grab = null; }
      return;
    }
    for (const sw of this.sweets) if (sw.row === a.row && sw.state === 'idle' && a.x > sw.x && a.x - sw.x < 0.9 && SWEETS[sw.type].weight > 0) {
      if (sw.type === 'mariaMole' && a.pushCd <= 0) { a.pushCd = 3; a.x = Math.min(8.6, a.x + 0.8); this.stats.mmBoings++; this.events.push({ e: 'mmBoing', s: sw, n: 1 }); return; }
      if (this.weight(sw) >= 4) return;
      a.grab = sw; a.capT = 0; return;
    }
    a.x -= ANTS.gafanhoto.speed * (a.angry ? 1.3 : 1) * (a.slow > 0 ? 0.6 : 1) * (a.sticky > 0 ? 0.5 : 1) * (this.isBelt(a.row) ? 1.2 : 1) * dt;
    if (a.x <= CAKE_X + 0.3) { for (const sl of this.slices) sl.state = 'lost'; this.lose(); }
  }

  private updateRainha(a: AntE, dt: number) {
    const rows = this.level.rows;
    a.z += (a.row - a.z) * Math.min(1, dt * 2.5);
    if (a.stun > 0) return;
    const esc = a.royalEsc ?? 0;
    if ((esc === 0 && a.hp < a.maxHp * 0.6) || (esc === 1 && a.hp < a.maxHp * 0.25)) {
      // brava: some num túnel e reaparece em outra faixa, um pouco mais para trás (duas vezes)
      a.royalEsc = esc + 1;
      if (!a.angry) { a.angry = true; this.events.push({ e: 'bossAngry', a }); }
      const opts = rows.filter((r) => r !== a.row);
      const from = a.row, fromX = a.x;
      a.row = opts[this.rng.int(opts.length)]; a.z = a.row; a.x = Math.min(8.6, a.x + 1.5); a.grab = null;
      this.events.push({ e: 'royalTunnel', a, from, fromX });
      for (let i = 0; i < 2 + esc; i++) this.spawnAnt('guarda', i === 0 ? a.row : rows[this.rng.int(rows.length)], i === 0 ? Math.max(CAKE_X + 1, a.x - 0.8) : SPAWN_X);
      return;
    }
    a.summonCd -= dt; a.cannonCd -= dt; a.flyCd -= dt;
    if (a.summonCd <= 0) { a.summonCd = a.angry ? 11 : 14; const r = [a.row - 1, a.row + 1].filter((x) => rows.includes(x)); for (const rr of r.length ? r : [a.row]) this.spawnAnt(this.rng.next() < 0.5 ? 'guarda' : 'alada', rr, Math.min(SPAWN_X, a.x + 1)); this.events.push({ e: 'bossWhistle', a }); }
    if (a.cannonCd <= 0) {
      // ordem real: todas as formigas apressam o passo
      a.cannonCd = a.angry ? 14 : 18;
      for (const o of this.ants) if (o !== a && this.targetable(o)) o.hasteT = 4;
      this.events.push({ e: 'decree', a });
    }
    if (a.grab) {
      const s = a.grab;
      if (s.state !== 'idle') { a.grab = null; return; }
      s.scared = 2;
      a.capT += dt;
      if (a.capT > (a.angry ? 1.9 : 2.6)) { this.events.push({ e: 'bossFlick', a, s }); this.stats.lostSweets++; if (s.type === 'bombom') this.bombomBoom(s); else this.removeSweet(s); a.grab = null; }
      return;
    }
    for (const s of this.sweets) if (s.row === a.row && s.state === 'idle' && a.x > s.x && a.x - s.x < 0.9 && SWEETS[s.type].weight > 0) {
      if (this.weight(s) >= 4) return; // pesado demais: a Rainha fica parada, empurrando
      a.grab = s; a.capT = 0; return;
    }
    a.x -= ANTS.rainha.speed * (a.angry ? 1.3 : 1) * (a.slow > 0 ? 0.6 : 1) * (a.sticky > 0 ? 0.5 : 1) * dt;
    if (a.x <= CAKE_X + 0.3) { for (const sl of this.slices) sl.state = 'lost'; this.lose(); }
  }

  private updateAranha(a: AntE, dt: number) {
    const rows = this.level.rows;
    if (a.stun > 0) return;
    switch (a.arPhase) {
      case 'climb':
        // sobe pelo fio, apaga a lua e desce em outra faixa
        a.y += 2.2 * dt;
        if (a.y > 4) {
          const opts = rows.filter((r) => r !== a.row);
          a.row = opts[this.rng.int(opts.length)]; a.z = a.row;
          a.x = Math.min(8.4, a.x + 2.2);
          a.arPhase = 'down';
        }
        return;
      case 'down':
        a.y = Math.max(0, a.y - 2.6 * dt);
        if (a.y <= 0) { a.arPhase = 'walk'; a.flickT = 1; }
        return;
      default: {
        if (a.hp < a.maxHp * 0.5 && !a.flickT) {
          a.arPhase = 'climb'; a.grab = null;
          this.moonOffUntil = this.time + 16; this.moonOn = false;
          this.events.push({ e: 'climb', a }); this.events.push({ e: 'moonOff' });
          for (let i = 0; i < 2; i++) this.spawnAnt('aranhinha', rows[this.rng.int(rows.length)], SPAWN_X);
          return;
        }
        a.cannonCd -= dt; a.summonCd -= dt;
        if (a.cannonCd <= 0) {
          a.cannonCd = a.flickT ? 7 : 9.5;
          const wx = Math.floor(a.x - 1.3) + 0.5;
          if (wx > 1 && !this.webs.some((w) => w.row === a.row && Math.abs(w.x - wx) < 1.5)) { const w: WebE = { id: this.nid++, row: a.row, x: wx, hp: 10 * this.toughness() }; this.webs.push(w); this.events.push({ e: 'webWall', w }); }
        }
        if (a.summonCd <= 0) { a.summonCd = 15; for (let i = 0; i < 2; i++) this.spawnAnt('aranhinha', rows[this.rng.int(rows.length)], SPAWN_X); }
        // enrola o doce da frente e joga longe
        if (a.grab) {
          const s = a.grab;
          if (s.state !== 'idle') { a.grab = null; return; }
          s.scared = 2; s.web = 2;
          a.capT += dt;
          if (a.capT > 1.8) { this.events.push({ e: 'bossFlick', a, s }); this.stats.lostSweets++; if (s.type === 'bombom') this.bombomBoom(s); else this.removeSweet(s); a.grab = null; }
          return;
        }
        for (const s of this.sweets) if (s.row === a.row && s.state === 'idle' && a.x > s.x && a.x - s.x < 0.85 && SWEETS[s.type].weight > 0) { a.grab = s; a.capT = 0; return; }
        // as teias que ela teceu e ficaram para trás somem
        this.webs = this.webs.filter((w) => !(w.row === a.row && w.x > a.x + 0.5));
        a.x -= ANTS.aranha.speed * (a.flickT ? 1.35 : 1) * (a.slow > 0 ? 0.6 : 1) * (a.sticky > 0 ? 0.5 : 1) * dt;
      }
    }
    if (a.x <= CAKE_X + 0.3) { for (const sl of this.slices) sl.state = 'lost'; this.lose(); }
  }

  private updateBesourao(a: AntE, dt: number) {
    a.capT += dt;
    const rows = this.level.rows;
    if (a.stun > 0) return;
    switch (a.capPhase) {
      case 'sail': {
        if (a.hp < a.maxHp * 0.5) { a.capPhase = 'sink'; a.capT = 0; this.events.push({ e: 'sink', a }); return; }
        a.cannonCd -= dt; a.summonCd -= dt;
        if (a.cannonCd <= 0) {
          a.cannonCd = a.hp < a.maxHp * 0.75 ? 5 : 6.5;
          let best: SweetE | null = null;
          for (const s of this.sweets) if (s.state === 'idle' && Math.abs(s.row - a.row) <= 1 && s.x < a.x && s.type !== 'rosquinha' && (!best || s.x > best.x)) best = s;
          if (best) {
            this.events.push({ e: 'cannon', a, s: best });
            if (best.type === 'bombom') this.bombomBoom(best);
            else {
              best.dizzy = 3;
              this.events.push({ e: 'dizzy', s: best });
              if (SWEETS[best.type].weight < 3 && best.col > 0 && !this.grid[best.row][best.col - 1] && (!this.isLiquid(best.row) || best.boia)) { this.grid[best.row][best.col] = null; best.fromX = best.x; best.col -= 1; best.state = 'return'; best.retT = 0; }
            }
          }
        }
        if (a.summonCd <= 0) { a.summonCd = 16; for (let i = 0; i < 4; i++) this.spawnAnt('correicao', rows[this.rng.int(rows.length)], SPAWN_X + i * 0.25); }
        // o barco não atravessa doces: encosta e dá trombadas até tirar o doce do caminho
        let block: SweetE | null = null;
        for (const s of this.sweets) if (s.row === a.row && (s.state === 'idle' || s.state === 'return') && s.x < a.x && a.x - s.x < 0.8) { if (!block || s.x > block.x) block = s; }
        if (block) {
          a.pushCd -= dt;
          if (a.pushCd <= 0) {
            a.pushCd = 3.4;
            const heavy = SWEETS[block.type].weight >= 3;
            this.events.push({ e: 'ram', a, s: block });
            if (block.type === 'bombom') this.bombomBoom(block);
            else if (heavy) {
              a.ballHits++;
              block.dizzy = Math.max(block.dizzy, 1);
              if (a.ballHits >= 3) { a.ballHits = 0; this.events.push({ e: 'bossFlick', a, s: block }); this.stats.lostSweets++; this.removeSweet(block); }
            } else if (block.col > 0 && !this.grid[block.row][block.col - 1]) { this.grid[block.row][block.col] = null; this.grid[block.row][block.col - 1] = block; block.fromX = block.x; block.col -= 1; block.state = 'return'; block.retT = 0; block.dizzy = 1.5; }
            else { this.events.push({ e: 'bossFlick', a, s: block }); this.stats.lostSweets++; this.removeSweet(block); }
          }
        } else { a.pushCd = Math.min(a.pushCd, 0.8); a.x -= ANTS.besourao.speed * (a.slow > 0 ? 0.6 : 1) * dt; }
        break;
      }
      case 'sink':
        // afunda, nada por baixo da calda e reaparece mais atrás, a pé
        if (a.capT > 2.2) { a.capPhase = 'charge'; a.capT = 0; a.x = Math.min(8.6, a.x + 3.2); this.events.push({ e: 'surface', a }); }
        return;
      case 'charge': {
        if (a.grab) {
          const s = a.grab;
          if (s.state !== 'idle') { a.grab = null; break; }
          s.scared = 2;
          if (a.capT > 1.6) { this.events.push({ e: 'bossFlick', a, s }); this.stats.lostSweets++; if (s.type === 'bombom') this.bombomBoom(s); else this.removeSweet(s); a.grab = null; }
          return;
        }
        for (const s of this.sweets) if (s.row === a.row && s.state === 'idle' && a.x > s.x && a.x - s.x < 0.8 && s.type !== 'rosquinha' && SWEETS[s.type].weight > 0) { a.grab = s; a.capT = 0; return; }
        a.x -= ANTS.besourao.speed * 1.5 * (a.slow > 0 ? 0.6 : 1) * (a.sticky > 0 ? 0.5 : 1) * dt;
        break;
      }
    }
    if (a.x <= CAKE_X + 0.3) { for (const sl of this.slices) sl.state = 'lost'; this.lose(); }
  }

  private layCrumbs(s: SweetE) {
    let c = this.crumbs.find((x) => x.id === s.id);
    if (!c) { c = { id: s.id, row: s.row, x0: s.trail0, x1: s.x, until: 0 }; this.crumbs.push(c); }
    c.x1 = Math.max(c.x1, s.x);
    c.until = this.time + STATS.brigPacoca.trail;
  }

  /** Dona Lagarta: rasteja comendo doces, vira casulo e sai Borboleta-Rainha */
  private updateLagarta(a: AntE, dt: number) {
    a.lagT += dt;
    const rows = this.level.rows;
    switch (a.lagPhase) {
      case 'crawl': {
        if (a.hp < a.maxHp * 0.5) { a.lagPhase = 'cocoon'; a.lagT = 0; this.events.push({ e: 'cocoon', a }); for (let i = 0; i < 3; i++) this.spawnAnt(i ? 'operaria' : 'batedora', rows[this.rng.int(rows.length)], SPAWN_X + i * 0.4); return; }
        for (const s of this.sweets) {
          if (s.row !== a.row || s.state !== 'idle' || a.x <= s.x || a.x - s.x > 0.95 || (SWEETS[s.type].weight === 0 && s.type !== 'limao')) continue;
          if (s.type === 'limao') {
            // limão? que nojo! ela troca de faixa
            const opts = [a.row - 1, a.row + 1].filter((r) => rows.includes(r));
            if (opts.length) { const from = a.row; a.row = opts[this.rng.int(opts.length)]; this.events.push({ e: 'dodge', a, from, s }); }
            return;
          }
          a.lagPhase = 'munch'; a.lagT = 0; a.grab = s; s.scared = 3;
          this.events.push({ e: 'munchStart', a, s });
          return;
        }
        a.x -= ANTS.lagarta.speed * (a.slow > 0 ? 0.55 : 1) * dt;
        a.z += (a.row - a.z) * Math.min(1, dt * 2);
        if (a.x <= CAKE_X + 0.3) { for (const sl of this.slices) sl.state = 'lost'; this.lose(); }
        return;
      }
      case 'munch': {
        const s = a.grab;
        if (!s || s.state !== 'idle') { a.grab = null; a.lagPhase = 'crawl'; return; }
        s.scared = 2;
        if (a.lagT > (s.type === 'paoDeMel' ? 5 : s.type === 'pacoca' ? 1.2 : 2.6)) {
          this.events.push({ e: 'munch', a, s });
          this.stats.lostSweets++;
          this.removeSweet(s);
          a.hp = Math.min(a.maxHp, a.hp + 4); // gulosa: comer cura
          a.grab = null; a.lagPhase = 'crawl'; a.lagT = 0;
        }
        return;
      }
      case 'cocoon':
        if (a.lagT > 7) { a.lagPhase = 'fly'; a.lagT = 0; a.y = 1.1; a.flyCd = 4.5; a.pollenCd = 5; a.hopFrom = a.x; this.events.push({ e: 'hatch', a }); }
        return;
      case 'fly': {
        a.flyCd -= dt; a.pollenCd -= dt;
        if (a.flyCd <= 0 && rows.length > 1) { const from = a.row; let r = rows[this.rng.int(rows.length)]; if (r === from) r = rows[(rows.indexOf(r) + 1) % rows.length]; a.row = r; a.flyCd = 4.5; this.events.push({ e: 'flyTurn', a, from }); }
        if (a.pollenCd <= 0) {
          a.pollenCd = 7;
          this.events.push({ e: 'pollen', a, row: a.row });
          for (const s of this.sweets) if (s.row === a.row && s.state === 'idle' && s.x < a.x && s.x > a.x - 3.5) { s.dizzy = 2.4; this.events.push({ e: 'dizzy', s }); }
        }
        // ao nascer, a borboleta sobe e volta para o fundo da mesa antes de atacar
        if (a.lagT < 2.2) { const u = a.lagT / 2.2; a.x = a.hopFrom + (8.6 - a.hopFrom) * (u * u * (3 - 2 * u)); return; }
        a.x -= 0.16 * (a.slow > 0 ? 0.6 : 1) * dt;
        a.z += (a.row - a.z) * Math.min(1, dt * 2.5);
        if (a.x <= CAKE_X + 0.3) { for (const sl of this.slices) sl.state = 'lost'; this.lose(); }
        return;
      }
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
          if (s.state !== 'idle' || Math.abs(s.row - a.row) > 0 || SWEETS[s.type].weight === 0) continue;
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
      if (sh.kind === 'pop' || sh.kind === 'star' || sh.kind === 'pudim') {
        sh.t! += dt;
        const u = Math.min(1, sh.t! / sh.dur!);
        sh.x = sh.x0! + (sh.tx! - sh.x0!) * u;
        if (u >= 1 && sh.kind === 'star') {
          // a estrela cai, acerta quem estiver ali (até no escuro e no ar) e acende uma luzinha
          const E = STATS.estrela;
          this.events.push({ e: 'starLand', x: sh.tx!, row: sh.row });
          for (const a of this.ants) if (this.targetable(a) && a.row === sh.row && Math.abs(a.x - sh.tx!) < E.splash) this.damage(a, sh.dmg, true, 'arco', this.wedShot(sh));
          if (this.level.night) this.lights.push({ x: sh.tx!, row: sh.row, r: 1.1, until: this.time + E.light * (this.tier('estrela') >= 3 ? 2 : 1) });
          this.shots.splice(i, 1);
          continue;
        }
        if (u >= 1 && sh.kind === 'pudim') {
          // a colherada de pudim cai, espirra e deixa todo mundo grudento
          const P = STATS.pudim;
          const r = P.splash * (this.tier('pudim') >= 3 ? 1.5 : 1);
          let n = 0;
          for (const a of this.ants) if (this.targetable(a) && a.row === sh.row && Math.abs(a.x - sh.tx!) < r) { this.damage(a, sh.dmg, true, 'arco'); a.slow = Math.max(a.slow, P.slow); n++; }
          this.stats.pudins += n;
          this.events.push({ e: 'pudimLand', x: sh.tx!, row: sh.row, n });
          this.shots.splice(i, 1);
          continue;
        }
        if (u >= 1) {
          const P = STATS.pipoqueira;
          this.events.push({ e: 'popLand', x: sh.tx!, row: sh.row });
          for (const a of this.ants) {
            if (!this.targetable(a)) continue;
            const dr = Math.abs(a.row - sh.row);
            if (dr <= 1 && Math.abs(a.x - sh.tx!) < 0.6) { this.damage(a, sh.dmg * (dr ? P.splash : 1), true, 'arco', this.wedShot(sh)); if (sh.slow) a.slow = Math.max(a.slow, 2); if (sh.pierce === 2 && a.state !== 'dead' && !ANTS[a.kind].boss) a.stun = Math.max(a.stun, 0.7); }
          }
          this.shots.splice(i, 1);
        }
        continue;
      }
      if (sh.kind === 'disc') {
        // o disco vai até o alcance, dá meia-volta e volta acertando de novo
        if (!sh.back) { sh.x += STATS.gengibre.speed * dt; if (sh.x >= sh.tx!) { sh.back = true; sh.hit.clear(); this.events.push({ e: 'discTurn', shot: sh }); } }
        else { sh.x -= STATS.gengibre.speed * 1.1 * dt; if (sh.x <= sh.x0!) { this.shots.splice(i, 1); continue; } }
        for (const a of this.ants) {
          if (a.row !== sh.row || !this.targetable(a) || sh.hit.has(a.id) || Math.abs(a.x - sh.x) > 0.3 || a.state === 'fly') continue;
          if (this.level.night && !this.visible(a)) continue;
          sh.hit.add(a.id);
          this.stats.discs++;
          this.events.push({ e: 'shotHit', shot: sh, a });
          this.damage(a, sh.dmg, false, 'arremesso', this.wedShot(sh));
          if (sh.slow) a.slow = Math.max(a.slow, 2.5);
        }
        continue;
      }
      sh.x += (sh.kind === 'coco' ? STATS.beijinho.shotSpeed : sh.kind === 'churro' ? STATS.churros.speed : sh.kind === 'ice' ? STATS.picole.speed : sh.kind === 'fire' ? STATS.balaPicante.speed : sh.kind === 'nut' ? STATS.camafeu.speed : sh.kind === 'gum' ? STATS.chiclete.speed : sh.kind === 'candy' ? STATS.confete.speed : sh.kind === 'twist' ? STATS.balaDeCoco.speed : sh.kind === 'truffle' ? STATS.trufa.speed : STATS.cupcake.shotSpeed) * dt;
      let gone = sh.x > EXIT_X + 0.4;
      // teias da Dona Aranha seguram os tiros retos
      for (const w of this.webs) {
        if (gone || w.row !== sh.row || Math.abs(w.x - sh.x) > 0.25) continue;
        w.hp -= sh.dmg; gone = true;
        this.events.push({ e: 'webHit', w });
        if (w.hp <= 0) { this.webs.splice(this.webs.indexOf(w), 1); this.events.push({ e: 'webBreak', w }); }
        break;
      }
      if (gone && sh.kind === 'churro') {
        const lx = (sh as ShotE & { lastX?: number; boom?: boolean }).lastX;
        if ((sh as ShotE & { boom?: boolean }).boom && lx != null) {
          this.events.push({ e: 'churroBoom', x: lx, row: sh.row });
          for (const a of this.ants) if (this.targetable(a) && Math.abs(a.row - sh.row) <= 0 && Math.abs(a.x - lx) < 1.1) this.damage(a, 4, true, 'explosao');
        }
      }
      for (const a of this.ants) {
        if (gone) break;
        if (a.row !== sh.row || !this.targetable(a) || sh.hit.has(a.id) || Math.abs(a.x - sh.x) > 0.3) continue;
        if (a.state === 'fly' && sh.kind !== 'churro') continue;
        if (this.level.night && !this.visible(a)) continue; // no escuro o tiro passa sem ver
        if (a.kind === 'sargento') { sh.hit.add(a.id); sh.pierce = 0; }
        if (sh.kind === 'churro') (sh as ShotE & { lastX?: number }).lastX = a.x;
        sh.hit.add(a.id);
        this.events.push({ e: 'shotHit', shot: sh, a });
        // o churros fura a casca do barco melhor que os tiros comuns
        if (sh.kind === 'truffle') this.stats.trufas++;
        this.damage(a, sh.kind === 'churro' && a.kind === 'besourao' && a.capPhase === 'sail' ? sh.dmg * 1.6 : sh.kind === 'truffle' && ANTS[a.kind].boss && this.tier('trufa') >= 3 ? sh.dmg * 2 : sh.dmg, false, viaOfShot(sh.kind), this.wedShot(sh));
        if (sh.slow) a.slow = Math.max(a.slow, sh.kind === 'ice' ? STATS.picole.slowTime : STATS.beijinho.slowTime);
        if (sh.kind === 'nut') {
          // a noz espirra pedacinhos nas faixas do lado
          const C = STATS.camafeu;
          let n = 0;
          for (const o of this.ants) if (o !== a && Math.abs(o.row - sh.row) === 1 && this.targetable(o) && o.state !== 'fly' && Math.abs(o.x - a.x) < 0.7) { this.damage(o, C.split * (this.tier('camafeu') >= 3 ? 1.5 : 1) * (sh.slow ? 1.3 : 1), true); n++; }
          for (const o of this.ants) if (o !== a && o.row === sh.row && this.targetable(o) && Math.abs(o.x - a.x) < 0.5) { this.damage(o, C.split * 0.6, true); n++; }
          this.stats.splits += n;
          this.events.push({ e: 'nutSplit', x: a.x, row: sh.row, n });
        }
        if (sh.kind === 'gum' && a.state !== 'dead') {
          // a bola de chiclete prende a formiga numa bolha, flutuando
          const C = STATS.chiclete;
          if (ANTS[a.kind].boss) a.slow = Math.max(a.slow, C.stun);
          else {
            this.release(a);
            if (a.state === 'grab' || a.state === 'carry') a.state = 'walk';
            const tt = C.stun * (this.tier('chiclete') >= 1 ? 1.35 : 1);
            a.bubble = tt; a.stun = Math.max(a.stun, tt);
            this.stats.bubbles++;
            this.events.push({ e: 'bubble', a });
          }
        }
        if (sh.kind === 'fire') {
          // a bolinha de fogo estoura e queima quem está perto na faixa
          const B = STATS.balaPicante;
          const r = B.splash * (this.tier('balaPicante') >= 3 ? 1.5 : 1);
          let n = 1;
          for (const o of this.ants) if (o !== a && o.row === sh.row && this.targetable(o) && o.state !== 'fly' && Math.abs(o.x - a.x) < r) { this.damage(o, B.splashDmg, true, 'fogo', this.wedShot(sh)); n++; }
          this.stats.fireHits += n;
          this.events.push({ e: 'fireBoom', x: a.x, row: sh.row, n });
        }
        if (sh.kind === 'ice' && a.state !== 'dead' && !ANTS[a.kind].boss) {
          a.iceHits = (a.iceHits ?? 0) + 1;
          if (a.iceHits >= (this.tier('picole') >= 3 ? 2 : 3)) { a.iceHits = 0; a.stun = Math.max(a.stun, STATS.picole.freeze); this.stats.freezes++; this.events.push({ e: 'iceFreeze', a }); }
        }
        // no gelo, o tiro empurra a formiga para trás
        if (this.isIce(a.row) && a.state === 'walk' && !ANTS[a.kind].boss && a.kind !== 'ieti') a.x = Math.min(EXIT_X - 0.4, a.x + STATS.ice.push);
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
      o === 'noTheft' ? st.crossed <= (this.level.objective.max ?? 0) :
      o === 'algodoes3' ? st.maxAlgodao >= 3 :
      o === 'noLoss' ? st.lostSweets <= (this.level.objective.max ?? 0) :
      o === 'roll3' ? st.bestRoll >= 3 :
      o === 'weddings2' ? st.weddings >= 2 :
      o === 'brigBoss3' ? st.brigBoss >= 3 :
      o === 'dodge8' ? st.dodges >= 8 :
      o === 'leaves6' ? st.leaves >= 6 :
      o === 'boing10' ? st.boings >= 10 :
      o === 'pacoca2' ? st.pacocaWeds >= 2 :
      o === 'vespas6' ? st.vespas >= 6 :
      o === 'boias8' ? st.boias >= 8 :
      o === 'bombom3' ? st.bombs >= 3 :
      o === 'weddings3' ? st.weddings >= 3 :
      o === 'colher2' ? st.powers >= 2 :
      o === 'velas6' ? st.velas >= 6 :
      o === 'mariposas5' ? st.mariposas >= 5 :
      o === 'hypno8' ? st.hypnos >= 8 :
      o === 'sleep10' ? st.sleeps >= 10 :
      o === 'quentes4' ? st.quentes >= 4 :
      o === 'freeze8' ? st.freezes >= 8 :
      o === 'scoops8' ? st.scoops >= 8 :
      o === 'blocked5' ? st.blocked >= 5 :
      o === 'fire25' ? st.fireHits >= 25 :
      o === 'pricks15' ? st.pricks >= 15 :
      o === 'quindim3' ? st.quindims >= 3 :
      o === 'sealed3' ? st.sealed >= 3 :
      o === 'discs30' ? st.discs >= 30 :
      o === 'fortunes6' ? st.fortunes >= 6 :
      o === 'chomps10' ? st.chomps >= 10 :
      o === 'glares8' ? st.glares >= 8 :
      o === 'splits20' ? st.splits >= 20 :
      o === 'cajus4' ? st.cajus >= 4 :
      o === 'bubbles6' ? st.bubbles >= 6 :
      o === 'boings8' ? st.mmBoings >= 8 :
      o === 'pudins30' ? st.pudins >= 30 :
      o === 'shields5' ? st.shields >= 5 :
      o === 'pamonhas3' ? st.pamonhas >= 3 :
      o === 'jaws10' ? st.jaws >= 10 :
      o === 'manjar12' ? st.manjars >= 12 :
      o === 'sonhos3' ? st.sonhos >= 3 :
      o === 'trufas25' ? st.trufas >= 25 : false;
    const stars = this.state === 'won' ? 1 + (whole ? 1 : 0) + (obj ? 1 : 0) : 0;
    return { stars, whole, obj };
  }
}

const WED_OUT = new Set<SweetId>(WEDDINGS.map((w) => w.out));
/** o tipo de ataque de cada tiro: granulado, frio, fogo ou arremesso */
function viaOfShot(kind: ShotE['kind']): Via {
  return kind === 'sprinkle' || kind === 'candy' ? 'granulado' : kind === 'ice' ? 'frio' : kind === 'fire' ? 'fogo' : 'arremesso';
}
function weddingOf(a: SweetId, b: SweetId) {
  return WEDDINGS.find((w) => (w.a === a && w.b === b) || (w.a === b && w.b === a)) ?? null;
}
