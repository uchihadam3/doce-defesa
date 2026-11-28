/**
 * Prévia das telas com dados de mentira: `?ui=<nome>`.
 * Nomes: gate, studio, title, menu, slots, options, credits, map (mundo 2), map1 / shop1 (jornada ainda no mundo 1), level, level2 (2-5),
 * shop, almanac, pause, win, win2 (duas receitas + Tamanduá), lose, newant, newsweet, newpower, newtool, wedding, wedding2
 * (e também loading, confirm).
 */
import { Screens } from './screens';
import type { SaveData } from '../core/save';
import { newSave, totalStars } from '../core/save';
import { DEFAULT_SETTINGS, type Settings } from '../core/settings';
import { LEVELS, SHOP, TIER_PRICES, type ShopId } from '../data/defs';

/** jornada no mundo 2: o Pomar aberto, com algumas estrelas */
function sample(slot = 0): SaveData {
  const s = early(slot);
  s.coins = 2380;
  s.coinsEarned = 4100;
  s.playTime = 9400 + slot * 1300;
  s.levels = {
    ...s.levels,
    '1-4': { stars: 2, best: 2, obj: false, whole: true },
    '1-5': { stars: 3, best: 3, obj: true, whole: true },
    '1-6': { stars: 2, best: 2, obj: true, whole: false },
    '2-1': { stars: 3, best: 3, obj: true, whole: true },
    '2-2': { stars: 1, best: 1, obj: false, whole: false },
  };
  s.current = '2-3';
  s.unlocked = ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira'];
  s.shop = { ...s.shop, 'tier:limao': 1, slot7: 1 };
  s.seenAnts = ['operaria', 'tampinha', 'mineira', 'sargento', 'batedora', 'sauva'];
  s.seenSweets = [...s.unlocked];
  s.weddings = ['casadinho', 'brigPacoca'];
  s.loadout = ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao'];
  (s as SaveData & { tamandua?: boolean }).tamandua = true;
  s.flags['cine:world2'] = true;
  return s;
}

/** jornada ainda no mundo 1 */
function early(slot = 0): SaveData {
  const s = newSave(slot);
  s.coins = 1450;
  s.coinsEarned = 2600;
  s.playTime = 5400 + slot * 1300;
  s.levels = {
    '1-1': { stars: 3, best: 3, obj: true, whole: true },
    '1-2': { stars: 2, best: 2, obj: false, whole: true },
    '1-3': { stars: 3, best: 3, obj: true, whole: true },
    '1-4': { stars: 1, best: 1, obj: false, whole: false },
  };
  s.current = '1-5';
  s.unlocked = ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho'];
  s.shop = { 'tier:cupcake': 2, 'tier:algodao': 3, sugar1: 1, 'hat:cupcake': 1 };
  s.hats = { cupcake: true };
  s.seenAnts = ['operaria', 'tampinha', 'mineira'];
  s.seenSweets = ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho'];
  s.weddings = ['casadinho'];
  s.power = true;
  return s;
}

/** um fundo de mentira no lugar do cenário 3D, para ver a transparência dos painéis */
function fakeBackdrop(root: HTMLElement) {
  const d = document.createElement('div');
  d.style.cssText =
    'position:fixed;inset:0;background:radial-gradient(circle at 20% 30%,#ffd6e4 0 12%,transparent 13%),radial-gradient(circle at 75% 60%,#ffe9b0 0 10%,transparent 11%),radial-gradient(circle at 60% 20%,#c8f0dc 0 7%,transparent 8%),linear-gradient(160deg,#ffd1dc,#f6c3a8 55%,#e8a070);';
  const board = document.createElement('div');
  board.style.cssText =
    'position:absolute;left:18%;right:12%;top:32%;bottom:14%;border-radius:18px;background:repeating-conic-gradient(#fff 0 25%,#ffd6e8 0 50%) 0 0/12% 20%;transform:perspective(600px) rotateX(38deg);box-shadow:0 30px 40px rgba(120,40,20,.3);border:14px solid #f0a070';
  d.appendChild(board);
  root.appendChild(d);
}

export function uiPreview(root: HTMLElement, name: string): void {
  const opaque = ['gate', 'studio', 'title', 'credits', 'loading'];
  if (!opaque.includes(name)) fakeBackdrop(root);
  const ui = new Screens(root, { sfx: (id) => console.debug('[sfx]', id), thumb: () => '', version: 'prévia' });
  const save = name === 'map1' || name === 'shop1' ? early() : sample();
  if (name === 'level2' || name === 'almanac') {
    save.unlocked = ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca'];
    save.seenSweets = [...save.unlocked];
    save.seenAnts.push('grilo', 'soldado', 'lagarta');
  }
  let settings: Settings = { ...DEFAULT_SETTINGS };
  const say = (m: string) => ui.toast(m);

  const map = () =>
    ui.map(save, {
      play: (id) => level(id),
      shop: () => shop(),
      almanac: () => ui.almanac(save, { back: map }),
      menu: () => menu(),
      world: (n) => console.debug('mundo', n),
    });
  const level = (id = '1-5') =>
    ui.levelCard(LEVELS.find((l) => l.id === id)!, save, { start: (l) => say(`Começar com ${l.length} receitas`), back: map });
  const shop = () =>
    ui.shop(save, {
      buy: (id: ShopId) => {
        const it = SHOP.find((x) => x.id === id)!;
        const lvl = save.shop[id] ?? 0;
        const price = it.tab === 'doces' ? TIER_PRICES[lvl] : it.prices[lvl];
        if (price == null || save.coins < price) return false;
        save.coins -= price;
        save.shop[id] = lvl + 1;
        if (id.startsWith('hat:')) save.hats[id.slice(4) as keyof SaveData['hats']] = true;
        return true;
      },
      toggleHat: (id) => (save.hats[id] = !save.hats[id]),
      back: map,
    });
  const menu = () =>
    ui.menu({
      canContinue: true,
      installable: true,
      onContinue: map,
      onNew: () => slots('new'),
      onLoad: () => slots('load'),
      onOptions: options,
      onAlmanac: () => ui.almanac(save, { back: menu }),
      onCredits: credits,
      onInstall: () => say('Instalar!'),
    });
  const fake = [sample(0), null, sample(2)] as (SaveData | null)[];
  fake[2]!.levels = { '1-1': { stars: 1, best: 1, obj: false, whole: false } };
  fake[2]!.current = '1-2';
  fake[2]!.coins = 120;
  fake[2]!.unlocked = ['cupcake', 'algodao'];
  const slots = (mode: 'new' | 'load') =>
    ui.slots(mode, {
      list: () => fake.map((d, slot) => ({ slot, data: d, stars: d ? totalStars(d) : 0 })),
      pick: (n) => say(`Jornada ${n + 1}`),
      del: async (n) => {
        if (await ui.confirm('Apagar esta jornada para sempre?', 'Apagar', 'Voltar')) fake[n] = null;
      },
      exportCode: () => 'DD1:' + btoa('prévia'.replace(/[^\x00-\x7f]/g, '')),
      importCode: (code, n) => {
        if (!code.startsWith('DD1:')) return false;
        fake[n] = sample(n);
        return true;
      },
      back: menu,
    });
  const options = () =>
    ui.options(settings, {
      change: (s) => (settings = s),
      back: menu,
      fullscreen: () => say('Tela cheia'),
    });
  const credits = () =>
    ui.credits({
      dedication: 'Para o amor da minha vida.\nQue nenhuma formiga, nunca, nos separe.',
      back: menu,
    });
  const result = (win: boolean, two = false) =>
    ui.result(
      two
        ? { win: true, stars: 2, prevStars: 0, coins: 320, objText: 'Faça 8 formigas desviarem de uma Bala de Limão', objDone: true, whole: false, unlock: 'pipoqueira', unlock2: 'jujuba', unlockPower: true, powerKind: 'tamandua', levelName: '2-2 · Azedinho, Azedinho' }
        : win
        ? { win: true, stars: 3, prevStars: 1, coins: 180, objText: 'Derrube 3 formigas com um único Brigadeiro', objDone: true, whole: true, unlock: 'beijinho', unlockPower: false, levelName: '1-4 · Rola, Brigadeiro!' }
        : { win: false, stars: 0, prevStars: 1, coins: 24, objText: 'Derrube 3 formigas com um único Brigadeiro', objDone: false, whole: false, levelName: '1-4 · Rola, Brigadeiro!' },
      { next: win ? () => say('Próxima!') : undefined, retry: () => result(win, two), checkpoint: win ? undefined : () => say('Da bandeira!'), map },
    );
  const loop = async (f: () => Promise<void>) => {
    for (;;) {
      await f();
      await new Promise((r) => setTimeout(r, 400));
    }
  };

  switch (name) {
    case 'gate': void ui.gate().then(() => say('Começou!')); break;
    case 'studio': void loop(() => ui.studio()); break;
    case 'title': void ui.title().then(() => menu()); break;
    case 'menu': menu(); break;
    case 'slots': slots('load'); break;
    case 'options': options(); break;
    case 'credits': credits(); break;
    case 'map': case 'map1': map(); break;
    case 'level': level('1-4'); break;
    case 'level2': level('2-5'); break;
    case 'shop': case 'shop1': shop(); break;
    case 'almanac': ui.almanac(save, { back: menu }); break;
    case 'pause': ui.pause({ resume: () => say('Continuar'), restart: () => say('Recomeçar'), checkpoint: () => say('Bandeira'), options, quit: map }); break;
    case 'win': result(true); break;
    case 'win2': result(true, true); break;
    case 'lose': result(false); break;
    case 'newant': void loop(() => ui.newAnt('mineira')); break;
    case 'newsweet': void loop(() => ui.newSweet('beijinho')); break;
    case 'newsweet2': void loop(() => ui.newSweet('pacoca')); break;
    case 'newpower': void loop(() => ui.newPower('tamandua')); break;
    case 'newpower1': void loop(() => ui.newPower('granulado')); break;
    case 'newtool': void loop(() => ui.newTool()); break;
    case 'wedding': void loop(() => ui.wedding('brigadeiro', 'beijinho')); break;
    case 'wedding2': void loop(() => ui.wedding('pacoca', 'brigadeiro')); break;
    case 'loading': ui.loading('Assando a fase'); break;
    case 'confirm': void ui.confirm('Apagar esta jornada para sempre?', 'Apagar', 'Voltar').then((v) => say(v ? 'Sim' : 'Não')); break;
    default: say(`Tela desconhecida: ${name}`); menu();
  }
}
