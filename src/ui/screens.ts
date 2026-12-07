/**
 * Doce Defesa — todas as telas fora da batalha (DOM + CSS): portão, estúdio, título, menu, jornadas,
 * opções, créditos, mapa, encomenda, armazém, álbum, pausa, resultado e os cartões de novidade.
 * Cada tela é uma camada `position:fixed; inset:0` dentro de `root`, por cima do cenário 3D.
 */
import './ui.css';
import studioLogo from '../assets/uchihadam-production.webp';
import type { SaveData } from '../core/save';
import { listSlots, shopLevel, totalStars } from '../core/save';
import type { Settings } from '../core/settings';
import type { AntKind, LevelDef, PowerKind, ShopId, ShopItem, SweetId, Via, WorldDef } from '../data/defs';
import { ANTS, CARD_ORDER, HARD_REWARDS, HARD_SWEETS, LEVELS, VIA_SWEETS, SECRET, secretOpen, SHOP, SWEETS, TIER_PRICES, WEDDINGS, WORLDS } from '../data/defs';
import { icon, medal, type IconName } from './icons';
import { logoHTML } from './logo';

export type SfxFn = (id: string) => void;
export interface ScreenDeps {
  sfx: SfxFn;
  thumb: (id: SweetId | AntKind | 'casadinho') => string;
  version: string;
}
type SlotRow = ReturnType<typeof listSlots>[number];
type ThumbId = SweetId | AntKind;

// ───────────────────────────── utilidades ─────────────────────────────
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = (n: number) => Math.round(n).toLocaleString('pt-BR');
const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
// foco automático só para quem está usando o teclado (no toque, o anel de foco só atrapalha)
let usingKeys = false;
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => { if (e.key === 'Tab' || e.key.startsWith('Arrow') || e.key === 'Enter') usingKeys = true; }, true);
  window.addEventListener('pointerdown', () => (usingKeys = false), true);
}
const autoFocus = (scope: HTMLElement) => {
  if (usingKeys) (scope.querySelector('[data-focus]') as HTMLElement | null)?.focus({ preventScroll: true });
};
function el(html: string): HTMLElement {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild as HTMLElement;
}
function fmtTime(s: number): string {
  const m = Math.floor((s || 0) / 60);
  if (m < 60) return `${Math.max(1, m)} min`;
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}min`;
}
const stars3 = (n: number) => [0, 1, 2].map((k) => icon(k < n ? 'star' : 'starEmpty')).join('');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

interface BOpts { cls?: string; ic?: IconName; s?: string; attrs?: string; aria?: string }
/** botão de bala: data-a = ação; data-s = som do clique ('' = nenhum, padrão ui_click) */
/** preço para destrancar as dicas de um bicho no Álbum: mais caro para os bichos dos mundos finais e para os chefões */
export function hintPrice(kind: AntKind, what: 'tip' | 'res'): number {
  const lv = LEVELS.find((l) => l.boss === kind || l.steps.some((st) => st.spawns.some((sp) => sp.kind === kind)));
  const w = lv?.world ?? 1;
  const rank = w <= 8 ? w : w === 21 ? 9 : w === 51 ? 10 : 11;
  const base = what === 'tip' ? 30 + 15 * rank : 20 + 10 * rank;
  return Math.round((base * (ANTS[kind].boss ? 1.5 : 1)) / 5) * 5;
}
/** a linha "resiste a" de um bicho no Álbum */
function resistLine(a: { resist?: Partial<Record<Via, number>> }): string {
  const r = a.resist; if (!r) return '';
  const names = (vs: Via[]) => {
    const n = vs.flatMap((v) => VIA_SWEETS[v]).map((id) => SWEETS[id].name);
    return n.length > 1 ? `${n.slice(0, -1).join(', ')} e ${n[n.length - 1]}` : n.join('');
  };
  const res = (Object.keys(r) as Via[]).filter((v) => r[v]! < 1);
  if (!res.length) return '';
  return `<div class="resist">${res.length ? `<span class="rs">${icon('shield')}<span><b>Resiste a:</b> ${esc(names(res))}</span></span>` : ''}</div>`;
}
function B(a: string, label: string, o: BOpts = {}): string {
  return `<button type="button" class="b ${o.cls ?? ''}" data-a="${a}"${o.s !== undefined ? ` data-s="${o.s}"` : ''}${o.aria ? ` aria-label="${esc(o.aria)}"` : ''}${o.attrs ? ' ' + o.attrs : ''}>${o.ic ? icon(o.ic) : ''}${label ? `<span class="t">${label}</span>` : ''}</button>`;
}
const RB = (a: string, ic: IconName, aria: string, cls = 'choc', s?: string) => B(a, '', { cls: `round ${cls}`, ic, aria, s });

// cores da miniatura reserva (quando o render 3D ainda não existe)
const TH: Record<string, [string, string, boolean?]> = {
  cupcake: ['#ffd1e0', '#ff6f9e'], algodao: ['#fde6ff', '#e294d4'], paoDeMel: ['#e8a86a', '#8a4a22'], brigadeiro: ['#8a5236', '#3a1a0e'],
  beijinho: ['#ffffff', '#ecd6c0', true], casadinho: ['#ffc8dc', '#6a3a22'],
  operaria: ['#ee6a52', '#8a1f14'], tampinha: ['#ff9a7a', '#b8342a'], mineira: ['#ffd36b', '#c07a1a'], sargento: ['#c4483a', '#4a1410'],
  limao: ['#f4ffb0', '#8ac83a', true], pipoqueira: ['#ffe9a0', '#e8613a'], jujuba: ['#ffb8e0', '#d83a8a'], pacoca: ['#f6d8a8', '#b07a3a', true], brigPacoca: ['#d8a070', '#5a2a14'],
  batedora: ['#ffb07a', '#c8501a'], sauva: ['#d86a4a', '#6a2a14'], soldado: ['#b8443a', '#3a0e0a'], grilo: ['#b8e07a', '#4a7a2a'], lagarta: ['#c8f07a', '#3a8a2a'],
};
/** nomes curtos para os cartões pequenos do forno */
const SHORT: Partial<Record<SweetId, string>> = { cupcake: 'Cupcake', algodao: 'Algodão', limao: 'Limão' };
const shortSweet = (id: SweetId) => SHORT[id] ?? SWEETS[id].name;
/** campos que o save pode ou não ter ainda (mundo 2) */
const hasTamandua = (s: SaveData) => !!(s as SaveData & { tamandua?: boolean }).tamandua;
/** receitas que o tutorial / desafio de cada fase pedem (para vir marcadas) */
const OBJ_NEEDS: Partial<Record<LevelDef['objective']['id'], SweetId[]>> = {
  algodoes3: ['algodao'], roll3: ['brigadeiro'], weddings2: ['brigadeiro', 'beijinho'], brigBoss3: ['brigadeiro'],
  dodge8: ['limao'], leaves6: ['pipoqueira'], boing10: ['jujuba'], pacoca2: ['brigadeiro', 'pacoca'],
};
/** quantas receitas cabem na bandeja */
export const traySlots = (s: SaveData): number => 6 + (shopLevel(s, 'slot7') > 0 ? 1 : 0) + (shopLevel(s, 'slot7') > 0 && shopLevel(s, 'slot8') > 0 ? 1 : 0);
/** item da cozinha que precisa de outro comprado antes */
const SHOP_PREREQ: Partial<Record<ShopId, ShopId>> = { sugar2: 'sugar1', slot8: 'slot7' };
const POWER_INFO: Record<PowerKind, { name: string; ic: IconName; how: string }> = {
  granulado: { name: 'Chuva de Granulado', ic: 'sprinkles', how: 'Toque no botão do poder e escolha um lugar: chove granulado em todas as formigas por ali.' },
  tamandua: { name: 'Tamanduá', ic: 'anteater', how: 'Toque no botão do poder e escolha uma faixa: a língua do tamanduá varre a faixa inteira.' },
  sol: { name: 'Sol de Verão', ic: 'sun', how: 'Toque no botão do poder: o sol de verão aparece, derrete o gelo, acaba com a nevasca e deixa os bichos lentos e suados.' },
  arroz: { name: 'Chuva de Arroz', ic: 'rice', how: 'Toque no botão do poder: como no fim de um casamento, cai uma chuva de arroz no tabuleiro que machuca, atordoa e empurra os bichos para trás.' },
  trem: { name: 'Trem de Biscoito', ic: 'train', how: 'Toque no botão e escolha uma faixa: o trenzinho de biscoito passa apitando e atropela todos os bichos dela (e derruba os muros).' },
  chuva: { name: 'Chuva de Groselha', ic: 'raincloud', how: 'Toque no botão do poder: uma nuvem rosa chove groselha geladinha, esfria o vulcão, solta os doces grudados e deixa os bichos lentos.' },
  lua: { name: 'Lua Cheia', ic: 'moon', how: 'Toque no botão do poder: a lua cheia aparece, ilumina o bosque inteiro e ofusca todos os bichos.' },
  colher: { name: 'Colher de Pau', ic: 'woodSpoon', how: 'Toque no botão do poder: a vovó bate a colher na mesa e todos os bichos ficam tontos e levam um susto.' },
};
const nameOf = (id: ThumbId) => (id in SWEETS ? SWEETS[id as SweetId].name : ANTS[id as AntKind].name);
const shortAnt = (k: AntKind) => ANTS[k].name.replace(/^Formiga /, '').replace(/^Sargento .*/, 'Sargento').replace(/^Dona /, '');
const ROLE: Record<string, [string, string]> = { ataque: ['Ataque', 'pink'], açúcar: ['Açúcar', 'gold'], defesa: ['Defesa', 'dim'], controle: ['Controle', 'mint'], especial: ['Especial', 'pink'] };
const TIER_NAMES = ['Bronze', 'Prata', 'Ouro'];
const SECRET_NEED: Record<number, number> = Object.fromEntries(Object.entries(SECRET).map(([k, v]) => [k, v.need]));
const SECRET_NUM: Record<number, string> = Object.fromEntries(Object.entries(SECRET).map(([k, v]) => [k, v.num]));
const SHOP_ART: Partial<Record<ShopId, IconName>> = { auto: 'tongs', sugar1: 'jar', sugar2: 'jar', slot7: 'tray', slot8: 'tray', power1: 'sprinkles', power2: 'sprinkles', 'hat:cupcake': 'bow', 'hat:algodao': 'flowers', 'hat:paoDeMel': 'chefHat', 'hat:brigadeiro': 'bowTie' };
const SAY_HI = ['Olá, querida! Tudo fresquinho hoje.', 'Entra, entra! Tem novidade no balcão.', 'Moedinha bem gasta é doce garantido!', 'Hoje eu caprichei, viu?'];
const SAY_ORCHARD = ['Chegou fruta cristalizada do Pomar, fresquinha!', 'Lá no pomar até as laranjas brilham de açúcar, viu?', 'Cuidado com a Dona Lagarta: ela é gulosa que só!', 'Paçoca com Brigadeiro? Casamento de festa junina!'];
const SAY_LAKE = ['Rosquinha boia na calda, viu? Doce não sabe nadar!', 'Dizem que tem um besouro capitão naquele lago...', 'Doce de leite grudento segura qualquer formiga!', 'Bombom surpresa: cuidado ao pegar, hein!'];
const SAY_VILLAGE = ['Bueiro destampado é porta aberta para formiga!', 'Wafer pesadinho tampa qualquer bueiro, viu?', 'Biscoito da Sorte nunca diz a mesma coisa duas vezes.', 'A Madame Centopeia tem cem tênis... e nenhum par igual!'];
const SAY_FEAST = ['No banquete a mesa gira, viu? Doce em todas as faixas!', 'Trufa é chique: um tirinho só, mas que tirinho!', 'Pavê ou pra comer? Pavê! É a muralha mais pesada.', 'Dizem que o Rei Escaravelho nunca comeu um docinho sem coroa.'];
const SAY_CAVE = ['Rapadura não quebra fácil, viu? Nem com pedra caindo!', 'Pedra que cai em casa vazia vira açúcar: aproveita!', 'Morcego grita fino que só... tapa os ouvidos dos doces!', 'A Dona Toupeira enxerga pouco, mas cava que é uma beleza.'];
const SAY_FACTORY = ['Chiclete de bola bem soprado prende até formiga!', 'Esteira não para, viu? Planeje de trás para a frente.', 'Maria-Mole é fofa, mas dá cada BOING...', 'Dizem que o Doutor Gafanhoto inventou o chiclete que nunca perde o gosto.'];
const SAY_ANTHILL = ['Olho de Sogra encara a formiga até ela ficar sem graça!', 'Cuidado com os túneis: formiga some aqui e aparece ali!', 'Arroz de casamento traz sorte... e espanta formiga!', 'Dizem que a Rainha tem um coração mole debaixo da coroa.'];
const SAY_VOLCANO = ['Guarda-chuva de chocolate não derrete, pode confiar!', 'Quindim gosta de calor, viu? Deixa a bolha cair nele.', 'Cupim é guloso que só: proteja os doces da frente.', 'Dizem que o General Escorpião usa medalha até para dormir.'];
const SAY_SNOW = ['Chocolate quente esquenta até coração de picolé!', 'Cuidado com a nevasca: doce congelado não trabalha.', 'Dizem que o Barão Gélido patina de cartola...', 'Casquinha boa tem bola de sobra para derrubar formiga.'];
const SAY_NIGHT = ['De noite, vela acesa é melhor que lanterna!', 'Suspiro bem feito dá até sono, né?', 'Dizem que a Dona Aranha tricota de madrugada...', 'Estrela de açúcar enxerga no escuro, viu?'];
const SAY_BUY = ['Ótima escolha!', 'Vai ficar uma delícia!', 'Hum, que capricho!', 'Leva com carinho, viu?', 'Essa receita é de família!'];
const SAY_NO = ['Ih, faltam moedinhas...', 'Junta mais um pouquinho, tá?', 'Ainda não dá, meu bem.'];

// ───────────────────────────── a classe ─────────────────────────────
interface Modal { el: HTMLElement; esc?: () => void }
type ShopTab = ShopItem['tab'];

export class Screens {
  private root: HTMLElement;
  private deps: ScreenDeps;
  private cur: HTMLElement | null = null;
  private curEsc: (() => void) | null = null;
  private clean: (() => void)[] = [];
  private modals: Modal[] = [];
  private toasts: HTMLElement;

  constructor(root: HTMLElement, deps: ScreenDeps) {
    this.root = root;
    this.deps = deps;
    this.toasts = el('<div class="dd-toasts" role="status" aria-live="polite"></div>');
    root.appendChild(this.toasts);
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const top = this.modals[this.modals.length - 1];
      const f = top ? top.esc : this.curEsc;
      if (f) {
        e.preventDefault();
        this.deps.sfx('ui_back');
        f();
      }
    });
  }

  // ───────── infraestrutura ─────────
  private sfx(id: string) {
    try { this.deps.sfx(id); } catch { /* som é opcional */ }
  }

  private mount(cls: string, html: string, onEsc?: () => void): HTMLElement {
    this.clear();
    const s = el(`<div class="dd dd-screen ${cls}">${html}</div>`);
    this.root.insertBefore(s, this.toasts.parentNode === this.root ? this.toasts : null);
    this.cur = s;
    this.curEsc = onEsc ?? null;
    this.watchThumbs(s, this.clean);
    requestAnimationFrame(() => {
      if (this.cur === s) autoFocus(s);
    });
    return s;
  }

  /** Remove a tela atual (com uma saída rápida). */
  clear(): void {
    for (const f of this.clean.splice(0)) {
      try { f(); } catch { /* nada */ }
    }
    const c = this.cur;
    this.cur = null;
    this.curEsc = null;
    if (!c) return;
    c.classList.add('out');
    let gone = false;
    const rm = () => {
      if (gone) return;
      gone = true;
      c.remove();
    };
    c.addEventListener('animationend', (e) => { if (e.target === c) rm(); });
    setTimeout(rm, 700);
  }

  private modal(cls: string, html: string, onEsc?: () => void): Modal {
    const m: Modal = { el: el(`<div class="dd dd-modal ${cls}">${html}</div>`), esc: onEsc };
    this.root.insertBefore(m.el, this.toasts.parentNode === this.root ? this.toasts : null);
    this.modals.push(m);
    this.watchThumbs(m.el, null);
    requestAnimationFrame(() => autoFocus(m.el));
    return m;
  }
  private closeModal(m: Modal) {
    const i = this.modals.indexOf(m);
    if (i >= 0) this.modals.splice(i, 1);
    m.el.classList.add('out');
    setTimeout(() => m.el.remove(), 260);
  }

  /** liga cliques (por delegação) às ações data-a, com som de clique e de passar o mouse */
  private wire(scope: HTMLElement, acts: Record<string, (t: HTMLElement, e: Event) => void>) {
    let last = 0;
    let hover: Element | null = null;
    scope.addEventListener('click', (e) => {
      const t = (e.target as Element).closest<HTMLElement>('[data-a]');
      if (!t || !scope.contains(t)) return;
      const fn = acts[t.dataset.a!];
      if (!fn) return;
      e.stopPropagation();
      const now = performance.now();
      if (now - last < 230) return; // toque duplo sem querer
      last = now;
      const s = t.dataset.s;
      if (s !== '') this.sfx(s || 'ui_click');
      if (t.classList.contains('b')) {
        t.classList.remove('boing');
        void t.offsetWidth;
        t.classList.add('boing');
      }
      fn(t, e);
    });
    scope.addEventListener('pointerover', (e) => {
      if (e.pointerType !== 'mouse') return;
      const t = (e.target as Element).closest('[data-a]');
      if (t && t !== hover) {
        hover = t;
        if (!(t as HTMLButtonElement).disabled) this.sfx('ui_hover');
      } else if (!t) hover = null;
    });
  }

  /** miniatura: render 3D se houver, senão um círculo colorido com a inicial */
  private th(id: ThumbId, cls = '', sil = false): string {
    let url = '';
    try { url = this.deps.thumb(id) || ''; } catch { url = ''; }
    const c = TH[id] ?? ['#ffd1e0', '#ff5c8a'];
    if (url) return `<span class="th ${cls}${sil ? ' sil' : ''}"><img src="${url}" alt="" draggable="false"></span>`;
    return `<span class="th fb${c[2] ? ' lt' : ''} ${cls}${sil ? ' sil' : ''}" data-id="${id}" style="--c1:${c[0]};--c2:${c[1]}"><b>${sil ? '?' : esc((id in ANTS ? shortAnt(id as AntKind) : nameOf(id)).charAt(0))}</b></span>`;
  }
  /** troca as miniaturas reserva pelo render 3D assim que ele ficar pronto */
  private watchThumbs(scope: HTMLElement, clean: (() => void)[] | null) {
    let n = 0;
    const iv = setInterval(() => {
      const left = scope.querySelectorAll<HTMLElement>('.th.fb[data-id]');
      if (!left.length || ++n > 30 || !scope.isConnected) return clearInterval(iv);
      left.forEach((t) => {
        let url = '';
        try { url = this.deps.thumb(t.dataset.id as ThumbId) || ''; } catch { /* ainda não */ }
        if (!url) return;
        t.classList.remove('fb', 'lt');
        t.removeAttribute('data-id');
        t.removeAttribute('style');
        t.innerHTML = `<img src="${url}" alt="" draggable="false">`;
      });
    }, 700);
    clean?.push(() => clearInterval(iv));
  }

  private skipper(s: HTMLElement) {
    const st = {
      done: false,
      wait: async (ms: number) => {
        const end = performance.now() + ms;
        while (!st.done && performance.now() < end) await sleep(40);
      },
    };
    const f = () => (st.done = true);
    const t = setTimeout(() => {
      s.addEventListener('click', f);
      window.addEventListener('keydown', f);
    }, 300);
    this.clean.push(() => {
      clearTimeout(t);
      window.removeEventListener('keydown', f);
    });
    return st;
  }

  private bump(e: Element | null, cls = 'shake') {
    if (!e) return;
    e.classList.remove(cls);
    void (e as HTMLElement).offsetWidth;
    e.classList.add(cls);
    setTimeout(() => e.classList.remove(cls), 600);
  }

  private countTo(target: HTMLElement, from: number, to: number, ms: number, tick?: () => void) {
    if (reduced() || ms <= 0 || from === to) {
      target.textContent = fmt(to);
      return;
    }
    const t0 = performance.now();
    let lastTick = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      target.textContent = fmt(from + (to - from) * e);
      if (tick && now - lastTick > 85 && k < 1) {
        lastTick = now;
        tick();
      }
      if (k < 1 && target.isConnected) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ───────────────────────────── avisos ─────────────────────────────
  toast(msg: string): void {
    if (this.toasts.parentNode !== this.root) this.root.appendChild(this.toasts);
    const t = el(`<div class="dd-toast">${icon('heart')}<span>${esc(msg)}</span></div>`);
    this.toasts.appendChild(t);
    while (this.toasts.children.length > 3) this.toasts.firstElementChild!.remove();
    setTimeout(() => {
      t.classList.add('out');
      setTimeout(() => t.remove(), 320);
    }, 2700);
  }

  confirm(text: string, yes = 'Sim', no = 'Não'): Promise<boolean> {
    return new Promise((res) => {
      let done = false;
      const end = (v: boolean) => {
        if (done) return;
        done = true;
        this.closeModal(m);
        res(v);
      };
      const m = this.modal('', `<div class="dialog cream-card" role="alertdialog" aria-modal="true"><p>${esc(text)}</p><div class="row">${B('no', esc(no), { cls: 'cream', s: 'ui_back' })}${B('yes', esc(yes), { cls: 'pink', attrs: 'data-focus' })}</div></div>`, () => end(false));
      this.sfx('ui_open');
      this.wire(m.el, { yes: () => end(true), no: () => end(false) });
      m.el.addEventListener('click', (e) => {
        if (e.target === m.el) {
          this.sfx('ui_close');
          end(false);
        }
      });
    });
  }

  loading(text = 'Assando'): void {
    const t = esc(text.replace(/(\.\.\.|…)$/, ''));
    this.mount('loading', `<div class="whisk"><div class="spoon">${icon('whisk')}</div><div class="bowl"></div></div><p>${t}<i>.</i><i>.</i><i>.</i></p>`);
  }

  // ───────────────────────────── abertura ─────────────────────────────
  gate(): Promise<void> {
    const s = this.mount('gate', `${logoHTML('', true)}<div class="tap"><div class="tap-btn">${icon('play')}</div><p>Toque para começar</p><small>${icon('speaker')}Fica mais doce com som</small></div>`);
    return new Promise((res) => {
      let done = false;
      const go = (e: Event) => {
        if (done) return;
        done = true;
        e.preventDefault();
        s.removeEventListener('click', go);
        window.removeEventListener('keydown', key);
        this.sfx('ui_click');
        if (this.cur === s) this.clear();
        res();
      };
      const key = (e: KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') go(e);
      };
      s.addEventListener('click', go);
      window.addEventListener('keydown', key);
      this.clean.push(() => window.removeEventListener('keydown', key));
    });
  }

  async studio(): Promise<void> {
    const s = this.mount('studio', `<canvas></canvas><div class="emblem"><img alt="Uchihadam Production" src="${studioLogo}" draggable="false"><div class="sweep"></div></div>`);
    (s.querySelector('.emblem') as HTMLElement).style.setProperty('--logo', `url("${studioLogo}")`);
    const skip = this.skipper(s);
    const stop = reduced() ? () => {} : embers(s.querySelector('canvas')!);
    this.clean.push(stop);
    await skip.wait(450);
    if (!skip.done) {
      this.sfx('studio_logo');
      s.classList.add('play');
      await skip.wait(6000);
    }
    if (this.cur === s) this.clear();
    await sleep(skip.done ? 200 : 500);
  }

  title(): Promise<void> {
    const rm = reduced();
    const s = this.mount('title', `<div class="glow"></div><canvas></canvas>${logoHTML(rm ? 'shiny' : 'anim')}<div class="press">${icon('heart')}<span>Toque para jogar</span></div><div class="foot"><span>Uchihadam Production</span><span>v${esc(this.deps.version)}</span></div>`);
    const logo = s.querySelector('.dlogo') as HTMLElement;
    const stop = rm ? () => {} : sprinkleRain(s.querySelector('canvas')!, () => (logo.isConnected ? logo.querySelector('svg')!.getBoundingClientRect() : null));
    this.clean.push(stop);
    return new Promise((res) => {
      let ready = false;
      let done = false;
      const timers: number[] = [];
      const setReady = () => {
        if (ready) return;
        ready = true;
        s.classList.add('ready');
      };
      const tap = (e: Event) => {
        e.preventDefault();
        if (!ready) {
          // pula a animação, mas espera mais um toque
          timers.forEach(clearTimeout);
          logo.classList.remove('anim');
          logo.classList.add('shiny');
          setReady();
          return;
        }
        if (done) return;
        done = true;
        this.sfx('ui_click');
        if (this.cur === s) this.clear();
        res();
      };
      const key = (e: KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') tap(e);
      };
      timers.push(window.setTimeout(() => this.sfx('title_reveal'), rm ? 0 : 180));
      timers.push(window.setTimeout(setReady, rm ? 300 : 3300));
      setTimeout(() => {
        s.addEventListener('click', tap);
        window.addEventListener('keydown', key);
      }, 250);
      this.clean.push(() => {
        timers.forEach(clearTimeout);
        window.removeEventListener('keydown', key);
      });
    });
  }

  // ───────────────────────────── menu principal ─────────────────────────────
  menu(o: { canContinue: boolean; installable: boolean; onContinue(): void; onNew(): void; onLoad(): void; onOptions(): void; onAlmanac?(): void; onCredits(): void; onInstall(): void }): void {
    const s = this.mount(
      'menu',
      `${logoHTML('shiny bob')}
      <div class="stack">
        ${o.canContinue ? B('cont', 'Continuar', { cls: 'big pink', ic: 'play', attrs: 'data-focus' }) : ''}
        ${B('new', 'Nova jornada', { cls: o.canContinue ? 'cream' : 'big pink', ic: o.canContinue ? 'plus' : 'play', attrs: o.canContinue ? '' : 'data-focus' })}
        ${B('load', 'Carregar jornada', { cls: 'cream', ic: 'copy' })}
      </div>
      <div class="chips" style="--n:${2 + (o.onAlmanac ? 1 : 0) + (o.installable ? 1 : 0)}">
        ${B('opt', 'Opções', { cls: 'tile choc', ic: 'gear' })}
        ${o.onAlmanac ? B('alm', 'Álbum', { cls: 'tile choc', ic: 'book' }) : ''}
        ${B('cred', 'Créditos', { cls: 'tile choc', ic: 'heart' })}
        ${o.installable ? B('inst', 'Instalar', { cls: 'tile mint', ic: 'download' }) : ''}
      </div>
      <div class="studio-tag">Uchihadam Production</div><div class="ver">v${esc(this.deps.version)}</div>`,
    );
    this.wire(s, {
      cont: () => o.onContinue(),
      new: () => o.onNew(),
      load: () => o.onLoad(),
      opt: () => o.onOptions(),
      alm: () => o.onAlmanac?.(),
      cred: () => o.onCredits(),
      inst: () => o.onInstall(),
    });
  }

  // ───────────────────────────── jornadas ─────────────────────────────
  /**
   * `h.list` é opcional (padrão: listSlots() do save.ts) — usado pela prévia.
   * Confirmações (apagar / sobrescrever) ficam com quem chama `pick` e `del`.
   */
  slots(mode: 'new' | 'load', h: { pick(slot: number): void; del(slot: number): Promise<void> | void; exportCode(slot: number): string; importCode(code: string, slot: number): boolean; back(): void; list?(): SlotRow[] }): void {
    const list = () => (h.list ? h.list() : listSlots());
    let rows = list();
    const s = this.mount(
      'slots',
      `<div class="topbar">${RB('back', 'back', 'Voltar', 'choc', 'ui_back')}<div class="ttl"><span class="eyebrow">${mode === 'new' ? 'Escolha um cantinho' : 'Suas jornadas'}</span><h1>${mode === 'new' ? 'Nova jornada' : 'Carregar jornada'}</h1></div></div>
      <div class="list"></div>
      <p class="note">O progresso fica salvo neste aparelho. Use “Copiar código” para guardar uma cópia.</p>`,
      () => h.back(),
    );
    const listEl = s.querySelector('.list') as HTMLElement;
    const card = (r: SlotRow) => {
      const d = r.data;
      const n = r.slot + 1;
      if (!d) {
        return `<div class="slot cream-card empty" data-slot="${r.slot}">
          <div class="hd"><div class="num">${n}</div><div><h3>Jornada ${n}</h3><small>Vazia</small></div></div>
          <div class="empty-art">${icon('heartLine')}</div>
          <div class="acts">${B('pick', 'Nova jornada', { cls: 'sm mint', ic: 'plus', attrs: `data-slot="${r.slot}"` })}</div>
          <div class="tools">${B('paste', 'Colar código', { cls: 'xs cream', ic: 'paste', attrs: `data-slot="${r.slot}"` })}</div>
        </div>`;
      }
      const lv = LEVELS.find((l) => l.id === d.current);
      const when = new Date(d.updated || d.created).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
      const maxStars = LEVELS.length * 3;
      return `<div class="slot cream-card" data-slot="${r.slot}">
        <div class="hd"><div class="num">${n}</div><div><h3>Jornada ${n}</h3><small>Última vez: ${esc(when)}</small></div></div>
        <div class="stats">
          <span class="st">${icon('star')}${r.stars}/${maxStars}</span>
          <span class="st">${icon('coin')}${fmt(d.coins)}</span>
          <span class="st clock">${icon('clock')}${fmtTime(d.playTime)}</span>
          <span class="st">${icon('cake')}${d.unlocked.length} receitas</span>
        </div>
        <div class="where">${lv ? `Fase <b>${lv.id}</b> · ${esc(lv.name)}` : 'Tudo vencido!'}</div>
        <div class="acts">${B('pick', mode === 'new' ? 'Recomeçar' : 'Jogar', { cls: `sm ${mode === 'new' ? 'cream' : 'pink'}`, ic: mode === 'new' ? 'restart' : 'play', attrs: `data-slot="${r.slot}"` })}${B('del', '', { cls: 'round sm choc', ic: 'trash', aria: `Apagar jornada ${n}`, attrs: `data-slot="${r.slot}"` })}</div>
        <div class="tools">${B('copy', 'Copiar código', { cls: 'xs cream', ic: 'copy', attrs: `data-slot="${r.slot}"` })}${B('paste', 'Colar código', { cls: 'xs cream', ic: 'paste', attrs: `data-slot="${r.slot}"` })}</div>
      </div>`;
    };
    const render = () => {
      rows = list();
      listEl.innerHTML = rows.map(card).join('');
      (listEl.querySelector('[data-a="pick"]') as HTMLElement | null)?.setAttribute('data-focus', '');
    };
    render();
    const slotOf = (t: HTMLElement) => Number(t.dataset.slot);
    const has = (n: number) => !!rows.find((r) => r.slot === n)?.data;
    this.wire(s, {
      back: () => h.back(),
      pick: (t) => h.pick(slotOf(t)),
      del: async (t) => {
        await h.del(slotOf(t));
        if (this.cur === s) render();
      },
      copy: async (t) => {
        const code = h.exportCode(slotOf(t));
        if (!code) return;
        try {
          await navigator.clipboard.writeText(code);
          this.toast('Código copiado! Guarde num lugar seguro.');
        } catch {
          this.showCode(code);
        }
      },
      paste: async (t) => {
        const n = slotOf(t);
        const code = await this.askCode();
        if (!code) return;
        if (has(n) && !(await this.confirm(`Colar o código por cima da Jornada ${n + 1}?`, 'Colar', 'Cancelar'))) return;
        if (h.importCode(code, n)) {
          this.sfx('unlock');
          render();
          this.toast('Jornada recuperada!');
        } else {
          this.sfx('ui_deny');
          this.toast('Esse código não funcionou. Confira e tente de novo.');
        }
      },
    });
  }

  private showCode(code: string) {
    const m = this.modal('', `<div class="dialog cream-card"><p>Copie este código</p><textarea readonly>${esc(code)}</textarea><small>Guarde num lugar seguro: com ele você recupera a jornada.</small><div class="row">${B('ok', 'Pronto', { cls: 'pink', attrs: 'data-focus' })}</div></div>`, () => this.closeModal(m));
    this.sfx('ui_open');
    const ta = m.el.querySelector('textarea') as HTMLTextAreaElement;
    setTimeout(() => ta.select(), 300);
    this.wire(m.el, { ok: () => this.closeModal(m) });
  }

  private askCode(): Promise<string | null> {
    return new Promise((res) => {
      let done = false;
      const end = (v: string | null) => {
        if (done) return;
        done = true;
        this.closeModal(m);
        res(v);
      };
      const canRead = !!navigator.clipboard?.readText;
      const m = this.modal('', `<div class="dialog cream-card"><p>Cole o código da jornada</p><textarea placeholder="DD1:..." spellcheck="false" autocomplete="off"></textarea><div class="row">${canRead ? B('clip', 'Colar', { cls: 'sm cream', ic: 'paste' }) : ''}${B('no', 'Cancelar', { cls: 'sm cream', s: 'ui_back' })}${B('ok', 'Usar código', { cls: 'sm pink' })}</div></div>`, () => end(null));
      this.sfx('ui_open');
      const ta = m.el.querySelector('textarea') as HTMLTextAreaElement;
      setTimeout(() => ta.focus(), 250);
      this.wire(m.el, {
        clip: async () => {
          try {
            ta.value = (await navigator.clipboard.readText()).trim();
          } catch {
            this.toast('Não consegui ler. Cole com o dedo na caixinha.');
          }
        },
        no: () => end(null),
        ok: () => {
          const v = ta.value.trim();
          if (!v) return this.bump(ta);
          end(v);
        },
      });
    });
  }

  // ───────────────────────────── opções ─────────────────────────────
  options(st: Settings, h: { change(s: Settings): void; back(): void; fullscreen?(): void }): void {
    const cur: Settings = { ...st };
    const range = (k: 'music' | 'sfx', ic: IconName, label: string) =>
      `<div class="opt">${icon(ic)}<span class="lbl">${label}</span><div class="ctl"><input class="range" type="range" min="0" max="100" step="1" value="${Math.round(cur[k] * 100)}" data-k="${k}" aria-label="${label}" style="--v:${Math.round(cur[k] * 100)}%"><span class="val">${Math.round(cur[k] * 100)}</span></div></div>`;
    const tog = (k: 'shake' | 'hints', ic: IconName, label: string) =>
      `<div class="opt">${icon(ic)}<span class="lbl">${label}</span><div class="ctl"><button type="button" class="tog${cur[k] ? ' on' : ''}" data-a="tog" data-k="${k}" data-s="" role="switch" aria-checked="${cur[k]}" aria-label="${label}"><span class="tx">${cur[k] ? 'SIM' : 'NÃO'}</span></button></div></div>`;
    const Q: [Settings['quality'], string][] = [['alta', 'Alta'], ['media', 'Média'], ['baixa', 'Baixa']];
    const s = this.mount(
      'options',
      `<div class="panel">
        <div class="head">${RB('back', 'back', 'Voltar', 'cream', 'ui_back')}<h1>Opções</h1></div>
        <div class="grid">
          ${range('music', 'music', 'Música')}
          ${range('sfx', 'speaker', 'Efeitos')}
          <div class="opt">${icon('diamond')}<span class="lbl">Qualidade</span><div class="ctl"><div class="seg" role="radiogroup" aria-label="Qualidade">${Q.map(([v, l]) => `<button type="button" role="radio" class="${cur.quality === v ? 'on' : ''}" aria-checked="${cur.quality === v}" data-a="q" data-v="${v}" data-s="">${l}</button>`).join('')}</div></div></div>
          ${tog('shake', 'shake', 'Tremor de tela')}
          ${tog('hints', 'bulb', 'Dicas')}
          ${h.fullscreen ? `<div class="opt">${icon('fullscreen')}<span class="lbl">Tela cheia</span><div class="ctl">${B('fs', 'Alternar', { cls: 'xs cream' })}</div></div>` : ''}
        </div>
      </div>`,
      () => h.back(),
    );
    const push = () => h.change({ ...cur });
    s.querySelectorAll<HTMLInputElement>('.range').forEach((r) => {
      const k = r.dataset.k as 'music' | 'sfx';
      const val = r.parentElement!.querySelector('.val') as HTMLElement;
      r.addEventListener('input', () => {
        const v = Number(r.value);
        r.style.setProperty('--v', `${v}%`);
        val.textContent = String(v);
        cur[k] = v / 100;
        push();
      });
      r.addEventListener('change', () => {
        if (k === 'sfx') this.sfx('ui_tab');
      });
    });
    this.wire(s, {
      back: () => h.back(),
      q: (t) => {
        cur.quality = t.dataset.v as Settings['quality'];
        s.querySelectorAll<HTMLElement>('.seg button').forEach((b) => {
          b.classList.toggle('on', b === t);
          b.setAttribute('aria-checked', String(b === t));
        });
        this.sfx('ui_toggle');
        push();
      },
      tog: (t) => {
        const k = t.dataset.k as 'shake' | 'hints';
        cur[k] = !cur[k];
        t.classList.toggle('on', cur[k]);
        t.setAttribute('aria-checked', String(cur[k]));
        t.querySelector('.tx')!.textContent = cur[k] ? 'SIM' : 'NÃO';
        this.sfx('ui_toggle');
        push();
      },
      fs: () => h.fullscreen?.(),
    });
  }

  // ───────────────────────────── extras ─────────────────────────────
  extras(
    d: {
      endless: { open: boolean; best: number };
      daily: { name: string; rule: string; done: boolean; wins: number } | null;
      cines: { id: string; name: string; seen: boolean }[];
      tracks: { id: string; name: string; open: boolean }[];
      medals: { name: string; how: string; got: boolean; ic: IconName }[];
      tab?: string;
    },
    h: { endless(): void; daily(): void; cine(id: string): void; track(id: string): void; back(): void },
  ): void {
    type Tab = 'jogar' | 'cenas' | 'musicas' | 'medalhas';
    let tab: Tab = (d.tab as Tab) ?? 'jogar';
    const TABS: [Tab, string, IconName][] = [['jogar', 'Jogar', 'play'], ['cenas', 'Cenas', 'book'], ['musicas', 'Músicas', 'music'], ['medalhas', 'Medalhas', 'crown']];
    const s = this.mount(
      'alm extras',
      `<div class="topbar">${RB('back', 'back', 'Voltar', 'choc', 'ui_back')}<div class="ttl"><span class="eyebrow">Doce Defesa</span><h1>Extras</h1></div></div>
      <div class="tabs" role="tablist">${TABS.map(([k, l, ic]) => `<button type="button" role="tab" class="tab${k === tab ? ' on' : ''}" data-a="tab" data-k="${k}" data-s="ui_tab">${icon(ic)}<span>${l}</span></button>`).join('')}</div>
      <div class="body"><div class="grid panel"></div></div>
      <p class="count"></p>`,
      () => h.back(),
    );
    const grid = s.querySelector('.grid') as HTMLElement;
    const count = s.querySelector('.count') as HTMLElement;
    const render = () => {
      s.querySelectorAll('.tab').forEach((t) => t.classList.toggle('on', (t as HTMLElement).dataset.k === tab));
      grid.className = `grid panel x-${tab}`;
      if (tab === 'jogar') {
        const e = d.endless, dl = d.daily;
        grid.innerHTML = `
          <div class="xcard cream-card${e.open ? '' : ' locked'}"><span class="big-ic">${icon(e.open ? 'star' : 'lock')}</span><div><h2>Modo Infinito</h2><p>${e.open ? 'Ondas sem fim, cada vez mais difíceis, com um chefão a cada 10. Até onde você aguenta?' : 'Vença a Rainha Formiga (fase 8-6) para liberar.'}</p>${e.open ? `<p class="rec">${icon('crown')} Recorde: <b>${e.best} ${e.best === 1 ? 'onda' : 'ondas'}</b></p>` : ''}</div>${e.open ? B('inf', 'Jogar', { cls: 'pink', ic: 'play' }) : ''}</div>
          <div class="xcard cream-card${dl ? '' : ' locked'}"><span class="big-ic">${icon(dl ? 'cake' : 'lock')}</span><div><h2>Desafio do Dia</h2>${dl ? `<p><b>${esc(dl.name)}</b></p><p>${esc(dl.rule)}</p><p class="rec">${dl.done ? `${icon('check')} Feito hoje! Volte amanhã.` : `${icon('coin')} Vale 300 moedas hoje`} · ${dl.wins} ${dl.wins === 1 ? 'desafio vencido' : 'desafios vencidos'}</p>` : '<p>Vença algumas fases do Mundo 1 para liberar.</p>'}</div>${dl ? B('dia', dl.done ? 'Jogar de novo' : 'Aceitar', { cls: dl.done ? 'cream' : 'pink', ic: 'play' }) : ''}</div>`;
        count.textContent = 'Um desafio novo aparece todo dia.';
      } else if (tab === 'cenas') {
        grid.innerHTML = d.cines.map((c, k) => `<button type="button" class="ent xc${c.seen ? '' : ' unk'}" data-a="cine" data-id="${c.id}" data-s="ui_click" style="--k:${k}"><span class="th fb">${icon(c.seen ? 'play' : 'lock')}</span><span class="nm">${c.seen ? esc(c.name) : '???'}</span></button>`).join('');
        count.textContent = `${d.cines.filter((c) => c.seen).length} de ${d.cines.length} cenas vistas`;
      } else if (tab === 'musicas') {
        grid.innerHTML = d.tracks.map((m, k) => `<button type="button" class="ent xm${m.open ? '' : ' unk'}" data-a="track" data-id="${m.id}" data-s="ui_click" style="--k:${k}"><span class="th fb">${icon(m.open ? 'music' : 'lock')}</span><span class="nm">${m.open ? esc(m.name) : '???'}</span></button>`).join('');
        count.textContent = `${d.tracks.filter((m) => m.open).length} de ${d.tracks.length} músicas · toque para ouvir`;
      } else {
        grid.innerHTML = d.medals.map((m, k) => `<div class="ent xmed${m.got ? ' got' : ' unk'}" style="--k:${k}" title="${esc(m.how)}"><span class="th fb medal">${icon(m.got ? m.ic : 'lock')}</span><span class="nm">${esc(m.name)}</span><small>${esc(m.how)}</small></div>`).join('');
        count.textContent = `${d.medals.filter((m) => m.got).length} de ${d.medals.length} medalhas`;
      }
    };
    render();
    this.wire(s, {
      back: () => h.back(),
      tab: (t) => { tab = t.dataset.k as Tab; render(); },
      inf: () => h.endless(),
      dia: () => h.daily(),
      cine: (t) => { if (!t.classList.contains('unk')) h.cine(t.dataset.id!); else this.sfx('ui_deny'); },
      track: (t) => { if (t.classList.contains('unk')) { this.sfx('ui_deny'); return; } grid.querySelectorAll('.xm').forEach((x) => x.classList.toggle('on', x === t)); h.track(t.dataset.id!); },
    });
  }

  // ───────────────────────────── créditos ─────────────────────────────
  credits(o: { dedication: string; back(): void }): void {
    const L = (a: string, b: string) => `<div class="cl"><span>${a}</span><b>${b}</b></div>`;
    const s = this.mount(
      'credits',
      `<div class="bar">${RB('back', 'back', 'Voltar', 'choc', 'ui_back')}<span class="hint">Segure para acelerar</span></div>
      <div class="frame"><div class="roll">
        ${logoHTML('shiny')}
        <div class="cl"><span>Uma produção</span><img src="${studioLogo}" alt="Uchihadam Production" draggable="false"></div>
        ${L('Direção e design', 'Uchihadam Production')}
        ${L('Programação, arte 3D, animação, música e sons', 'Gerados em tempo real<small>tudo nasce enquanto você joga</small>')}
        <div class="cl"><span>Personagens</span><div class="names"><b>Cravo e Canela</b><b>A Princesinha</b><b>Dona Cocada</b><b>Sargento Colherada</b><b>Dona Lagarta</b><b>Capitão Besourão</b><b>Dona Aranha</b><b>Barão Gélido</b><b>General Escorpião</b><b>Madame Centopeia</b><b>Rainha Formiga</b></div></div>
        ${L('Feito com', 'three.js · Web Audio · TypeScript')}
        <div class="dedic">${icon('heart')}<p>${esc(o.dedication)}</p><small>Obrigado por jogar · v${esc(this.deps.version)}</small></div>
      </div></div>`,
      () => o.back(),
    );
    this.wire(s, { back: () => o.back() });
    const frame = s.querySelector('.frame') as HTMLElement;
    const roll = s.querySelector('.roll') as HTMLElement;
    const dedic = s.querySelector('.dedic') as HTMLElement;
    let y = frame.clientHeight * 0.8;
    let fast = false;
    let run = true;
    let t0 = performance.now();
    const fs = parseFloat(getComputedStyle(s).fontSize) || 16;
    const loop = (now: number) => {
      if (!run) return;
      const dt = Math.min(0.05, (now - t0) / 1000);
      t0 = now;
      const end = -(dedic.offsetTop + dedic.offsetHeight / 2 - frame.clientHeight / 2);
      if (y > end) y = Math.max(end, y - dt * fs * (fast ? 14 : 2.4));
      roll.style.transform = `translateY(${y.toFixed(1)}px)`;
      requestAnimationFrame(loop);
    };
    if (reduced()) y = 0;
    requestAnimationFrame(loop);
    const on = () => (fast = true);
    const off = () => (fast = false);
    frame.addEventListener('pointerdown', on);
    window.addEventListener('pointerup', off);
    window.addEventListener('pointercancel', off);
    frame.addEventListener('wheel', (e) => (y -= e.deltaY), { passive: true });
    this.clean.push(() => {
      run = false;
      window.removeEventListener('pointerup', off);
      window.removeEventListener('pointercancel', off);
    });
  }

  // ───────────────────────────── mapa ─────────────────────────────
  map(save: SaveData, h: { play(levelId: string): void; shop(): void; almanac(): void; menu(): void; world?(n: number): void; extras?(): void; hard?(): void }): void {
    const total = totalStars(save);
    // Modo Difícil: abre depois de vencer a Rainha (8-6); o mapa passa a mostrar as fases do modo
    const hardOpen = (save.levels['8-6']?.stars ?? 0) > 0;
    const hard = hardOpen && !!save.hardOn;
    const recs = hard ? save.hard ?? {} : save.levels;
    const shown = hard ? Object.values(recs).reduce((m, l) => m + (l?.stars ?? 0), 0) : total;
    // abre no mundo da fase em destaque (se ele já estiver aberto)
    const curWorld = LEVELS.find((l) => l.id === save.current)?.world ?? 1;
    const wOpen = WORLDS.findIndex((w) => w.n === curWorld && w.open && WORLD_ART[w.n]);
    let wi = wOpen >= 0 ? wOpen : Math.max(0, WORLDS.findIndex((w) => w.n === 1));
    const s = this.mount(
      'map',
      `<div class="topbar">
        ${RB('menu', 'back', 'Voltar ao menu', 'choc', 'ui_back')}
        <span class="pill${hard ? ' hardp' : ''}" title="${hard ? 'Estrelas do Modo Difícil' : 'Estrelas'}">${icon('star')}<b>${shown}</b></span>
        <span class="pill" title="Moedas">${icon('coin')}<b>${fmt(save.coins)}</b></span>
        <span class="spacer"></span>
        ${hardOpen && h.hard ? B('hard', hard ? 'Modo Normal' : 'Modo Difícil', { cls: `sm ${hard ? 'cream' : 'red'} lbl-b`, ic: hard ? 'cake' : 'crown', aria: hard ? 'Voltar ao Modo Normal' : 'Jogar no Modo Difícil' }) : ''}
        ${h.extras ? B('ext', 'Extras', { cls: 'sm pink lbl-b', ic: 'star', aria: 'Extras' }) : ''}
        ${B('alm', 'Álbum', { cls: 'sm cream lbl-b', ic: 'book', aria: 'Álbum' })}
        ${B('shop', 'Armazém', { cls: 'sm gold lbl-b', ic: 'shop', aria: 'Armazém da Dona Cocada' })}
      </div>
      <div class="area"><div class="stage"></div></div>
      <div class="pager">${RB('prev', 'back', 'Mundo anterior', 'cream', 'page')}<div class="info"><span class="wn"></span><div class="dots">${WORLDS.map((w, i) => `<button type="button" class="dot${w.open ? ' open' : ''}${w.secret ? ' secret' : ''}" data-a="dot" data-k="${i}" data-s="page" aria-label="${w.secret ? 'Mundo secreto' : `Mundo ${w.n}`}"></button>`).join('')}</div></div>${RB('next', 'next', 'Próximo mundo', 'cream', 'page')}</div>`,
      () => h.menu(),
    );
    s.classList.toggle('hard', hard);
    const stage = s.querySelector('.stage') as HTMLElement;
    const wn = s.querySelector('.wn') as HTMLElement;
    const render = (notify: boolean) => {
      const w = WORLDS[wi];
      const art = w.open && secretOpen(save.levels, w.n, total) ? WORLD_ART[w.n] : undefined;
      stage.innerHTML = art ? this.worldPath(save, w, art, recs) : postcard(w, total, save);
      s.dataset.world = String(w.n);
      s.style.setProperty('--w1', w.color[0]);
      s.style.setProperty('--w2', w.color[1]);
      wn.textContent = w.secret ? (art ? `Mundo secreto ${SECRET_NUM[w.n] ?? ''} · ${w.name}` : `Mundo secreto ${SECRET_NUM[w.n] ?? ''}`) : `Mundo ${w.n} · ${w.name}`;
      s.querySelectorAll('.dot').forEach((d, i) => d.classList.toggle('on', i === wi));
      (s.querySelector('[data-a="prev"]') as HTMLElement).classList.toggle('off', wi === 0);
      (s.querySelector('[data-a="next"]') as HTMLElement).classList.toggle('off', wi === WORLDS.length - 1);
      if (notify) h.world?.(w.n);
    };
    const go = (k: number) => {
      const n = Math.max(0, Math.min(WORLDS.length - 1, k));
      if (n === wi) return;
      wi = n;
      render(true);
    };
    render(WORLDS[wi].n !== 1); // avisa quem chama quando o mapa já abre fora do mundo 1 (para trocar o cenário)
    this.wire(s, {
      menu: () => h.menu(),
      alm: () => h.almanac(),
      ext: () => h.extras?.(),
      hard: () => h.hard?.(),
      shop: () => h.shop(),
      prev: () => go(wi - 1),
      next: () => go(wi + 1),
      dot: (t) => go(Number(t.dataset.k)),
      lvl: (t) => {
        const id = t.dataset.id!;
        if (t.classList.contains('locked')) {
          this.sfx('ui_deny');
          this.bump(t.querySelector('.disc'));
          const k = LEVELS.findIndex((l) => l.id === id);
          const prev = LEVELS[k - 1];
          this.toast(hard ? `No Modo Difícil, vença a fase ${prev?.id ?? ''} primeiro.` : prev && prev.world !== LEVELS[k].world ? `Vença a fase ${prev.id} para abrir este mundo.` : 'Vença a fase anterior para abrir esta.');
          return;
        }
        this.sfx('ui_click');
        h.play(id);
      },
    });
    // deslizar o dedo troca de mundo
    const area = s.querySelector('.area') as HTMLElement;
    let sx = 0, sy = 0, sw = false;
    area.addEventListener('pointerdown', (e) => {
      sx = e.clientX;
      sy = e.clientY;
      sw = true;
    });
    area.addEventListener('pointerup', (e) => {
      if (!sw) return;
      sw = false;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        this.sfx('page');
        go(wi + (dx < 0 ? 1 : -1));
      }
    });
  }

  private worldPath(save: SaveData, w: WorldDef, art: WorldArt, recs = save.levels): string {
    const lv = LEVELS.filter((l) => l.world === w.n);
    const won = (id: string) => (recs[id]?.stars ?? 0) > 0;
    // a ordem é a de LEVELS: a primeira fase de um mundo abre quando a última do anterior é vencida
    const open = (l: LevelDef) => {
      const k = LEVELS.indexOf(l);
      return k <= 0 || won(LEVELS[k - 1].id);
    };
    const nextIdx = lv.findIndex((l) => open(l) && !won(l.id));
    const got = lv.reduce((m, l) => m + (recs[l.id]?.stars ?? 0), 0);
    const hardM = recs !== save.levels;
    const nodes = lv
      .map((l, i) => {
        const [lx, ly] = art.ls[i] ?? art.ls[art.ls.length - 1];
        const [px, py] = art.pt[i] ?? art.pt[art.pt.length - 1];
        const locked = !open(l);
        const boss = !!l.boss;
        const n = recs[l.id]?.stars ?? 0;
        const prize = hardM && boss ? HARD_REWARDS[l.id] : undefined;
        const cls = ['node', locked ? 'locked' : '', won(l.id) ? 'won' : '', i === nextIdx ? 'next' : '', boss ? 'boss' : ''].join(' ');
        return `<button type="button" class="${cls}" style="--lx:${lx / 10}%;--ly:${ly / 5}%;--px:${(px / 6).toFixed(2)}%;--py:${py / 10}%;--i:${i}" data-a="lvl" data-id="${l.id}" data-s="" aria-label="Fase ${l.id}: ${esc(l.name)}${locked ? ' (trancada)' : ''}"${i === nextIdx ? ' data-focus' : ''}>
          ${i === nextIdx ? '<span class="here">Jogar!</span>' : ''}
          <span class="disc">${boss ? art.boss : ''}${locked ? icon('lock') : `<b>${l.index}</b>`}</span>
          ${locked ? '' : `<span class="stars">${stars3(n)}</span>`}
          <span class="nm">${l.id} · ${esc(l.name)}</span>
          ${prize ? `<span class="gold-prize${won(l.id) ? ' got' : ''}" title="${esc(SWEETS[prize].name)}">${this.th(prize)}</span>` : ''}
        </button>`;
      })
      .join('');
    return `${art.sky}${art.path('ls', 1000, 500, art.ls, art.decorLs)}${art.path('pt', 600, 1000, art.pt, art.decorPt)}
      <div class="wname"><span class="ribbon">${esc(w.name)}</span>${hardM ? '<span class="hardtag">Modo Difícil</span>' : ''}<span class="prog">${icon('star')}${got}/${lv.length * 3}</span></div>
      ${nodes}`;
  }

  // ───────────────────────────── a encomenda ─────────────────────────────
  levelCard(level: LevelDef, save: SaveData, h: { start(loadout: SweetId[]): void; back(): void }, hard = false): void {
    const MAX = traySlots(save);
    // os Doces de Ouro do Modo Difícil podem ir para qualquer fase (fora dos tutoriais)
    const avail = CARD_ORDER.filter((c) => save.unlocked.includes(c) && (level.cards.includes(c) || (HARD_SWEETS.includes(c) && level.cards.length >= 4)));
    // padrão: o que o tutorial / desafio pede, depois a última bandeja, depois a ordem do forno
    const want: SweetId[] = [];
    const add = (id: SweetId) => {
      if (want.length < MAX && avail.includes(id) && !want.includes(id)) want.push(id);
    };
    if (level.tutorial && level.tutorial in SWEETS) add(level.tutorial as SweetId);
    (OBJ_NEEDS[level.objective.id] ?? []).forEach(add);
    CARD_ORDER.filter((c) => (save.loadout ?? []).includes(c)).forEach(add);
    avail.forEach(add);
    const sel = new Set<SweetId>(want);
    const many = avail.length > 6;
    // muitas receitas: abas por tipo + páginas de 10 (cartões grandes, nome inteiro)
    const paged = avail.length > 10;
    const PER = 10;
    const ROLES: [string, string][] = [['todos', 'Todos'], ['ataque', 'Ataque'], ['açúcar', 'Açúcar'], ['defesa', 'Defesa'], ['controle', 'Controle'], ['especial', 'Especiais']];
    const tabs = ROLES.filter(([r]) => r === 'todos' || avail.some((id) => SWEETS[id].role === r));
    let tab = 'todos', page = 0;
    const inTab = () => (tab === 'todos' ? avail : avail.filter((id) => SWEETS[id].role === tab));
    const kinds: AntKind[] = [];
    for (const st of level.steps) for (const sp of st.spawns) if (!kinds.includes(sp.kind)) kinds.push(sp.kind);
    if (level.boss && !kinds.includes(level.boss)) kinds.push(level.boss);
    const best = (hard ? save.hard ?? {} : save.levels)[level.id]?.stars ?? 0;
    const hardPrize = hard ? HARD_REWARDS[level.id] : undefined;
    const bug = (k: AntKind) => {
      const isNew = level.newAnts.includes(k) && !save.seenAnts.includes(k);
      return `<div class="bug${ANTS[k].boss ? ' boss' : ''}">${this.th(k)}<span>${esc(shortAnt(k))}</span>${isNew ? '<span class="tag pink">Novo!</span>' : ''}</div>`;
    };
    const rcp = (id: SweetId) =>
      `<button type="button" class="rcp${sel.has(id) ? ' on' : ''}" data-a="rcp" data-id="${id}" data-s="" aria-pressed="${sel.has(id)}" aria-label="${esc(SWEETS[id].name)}, ${SWEETS[id].cost} de açúcar" title="${esc(SWEETS[id].name)}">${this.th(id)}<span class="nm">${esc(many && !paged ? shortSweet(id) : SWEETS[id].name)}</span><span class="cost">${icon('sugar')}${SWEETS[id].cost}</span><span class="chk">${icon('check')}</span></button>`;
    // poder e ferramenta da fase
    const pk: PowerKind | undefined = level.power;
    const perks = [
      pk && (pk === 'tamandua' ? hasTamandua(save) : pk === 'colher' ? !!save.colher : pk === 'lua' ? !!save.lua : pk === 'sol' ? !!save.sol : pk === 'chuva' ? !!save.chuva : pk === 'trem' ? !!save.trem : pk === 'arroz' ? !!save.arroz : save.power) ? `<span class="perk power">${icon(POWER_INFO[pk].ic)}<span>Poder: ${POWER_INFO[pk].name}</span></span>` : '',
      level.spatula ? `<span class="perk tool">${icon('spatula')}<span>Espátula liberada</span></span>` : '',
      hardPrize && !save.unlocked.includes(hardPrize) ? `<span class="perk gold">${icon('crown')}<span>Prêmio: ${esc(SWEETS[hardPrize].name)}</span></span>` : '',
    ].join('');
    const pips = Array.from({ length: MAX }, () => '<i></i>').join('');
    const tabsHtml = paged ? `<div class="rtabs" role="tablist">${tabs.map(([r, l]) => `<button type="button" role="tab" class="rtab${r === tab ? ' on' : ''}" data-a="rtab" data-r="${r}" data-s="">${l}<i></i></button>`).join('')}</div>` : '';
    const pagerHtml = paged ? `<div class="rpager"><button type="button" class="rpg" data-a="rpg" data-d="-1" aria-label="Página anterior">${icon('back')}</button><span class="rdots"></span><button type="button" class="rpg nx" data-a="rpg" data-d="1" aria-label="Próxima página">${icon('back')}</button></div>` : '';
    const s = this.mount(
      `lvl${many ? ' many' : ''}${paged ? ' paged' : ''}${hard ? ' hard' : ''}`,
      `<div class="card cream-card" role="dialog" aria-label="Fase ${level.id}">
        <span class="x">${RB('back', 'close', 'Fechar', 'cream', 'ui_back')}</span>
        <div class="head"><span class="eyebrow">${hard ? '<b class="hardtag">Modo Difícil</b> ' : ''}A encomenda · Fase ${level.id}</span><h1>${esc(level.name)}</h1><div class="best" aria-label="${best} de 3 estrelas">${stars3(best)}</div>${perks ? `<div class="perks">${perks}</div>` : ''}</div>
        <div class="left">
          <div class="sec"><h3>${icon('ant')}Quem vem aí</h3><div class="bugs" style="--nb:${kinds.length}">${kinds.map(bug).join('')}</div></div>
          <div class="obj">${icon('star')}<p><small>Desafio</small>${esc(level.objective.text)}</p></div>
        </div>
        <div class="right">
          <div class="sec"><h3>${icon('oven')}<span class="rt">Receitas do dia</span> <span class="cnt" role="status" aria-live="polite"><span class="pips">${pips}</span><b></b></span></h3>${tabsHtml}<div class="recipes" style="--n:${avail.length};--cols:${Math.ceil(avail.length / 2)}">${paged ? '' : avail.map(rcp).join('')}</div>${pagerHtml}</div>
        </div>
        <div class="go">${B('go', 'Assar e começar!', { cls: 'big pink', ic: 'oven', attrs: 'data-focus' })}</div>
      </div>`,
      () => h.back(),
    );
    const cnt = s.querySelector('.cnt') as HTMLElement;
    const cntB = cnt.querySelector('b') as HTMLElement;
    const pipEls = [...cnt.querySelectorAll<HTMLElement>('.pips i')];
    const goB = s.querySelector('[data-a="go"]') as HTMLButtonElement;
    const limit = Math.min(MAX, Math.max(avail.length, 1));
    pipEls.forEach((p, i) => p.classList.toggle('x', i >= limit));
    const grid = s.querySelector('.recipes') as HTMLElement;
    const dots = s.querySelector('.rdots') as HTMLElement | null;
    const pages = () => Math.max(1, Math.ceil(inTab().length / PER));
    const draw = () => {
      if (!paged) return;
      page = Math.max(0, Math.min(page, pages() - 1));
      const items = inTab().slice(page * PER, page * PER + PER);
      grid.innerHTML = items.map(rcp).join('') + '<span class="rcp ghost" aria-hidden="true"><span class="th"></span><span class="nm">&nbsp;</span><span class="cost">&nbsp;</span></span>'.repeat(PER - items.length);
      s.querySelectorAll<HTMLElement>('.rtab').forEach((t) => { const on = t.dataset.r === tab; t.classList.toggle('on', on); t.setAttribute('aria-selected', String(on)); });
      if (dots) dots.innerHTML = pages() > 1 ? Array.from({ length: pages() }, (_, i) => `<i class="${i === page ? 'on' : ''}"></i>`).join('') : '';
      s.querySelectorAll<HTMLElement>('.rpg').forEach((b) => { const d = Number(b.dataset.d); b.classList.toggle('off', pages() <= 1 || (d < 0 ? page === 0 : page >= pages() - 1)); });
      s.querySelector('.rpager')?.classList.toggle('none', pages() <= 1);
    };
    const upd = () => {
      cntB.textContent = `${sel.size}/${limit}`;
      cnt.classList.toggle('full', sel.size >= MAX && avail.length > MAX);
      const chosen = avail.filter((c) => sel.has(c));
      pipEls.forEach((p, i) => {
        p.classList.toggle('on', i < sel.size);
        // a bandeja: cada bolinha mostra o doce escolhido
        if (paged) { const id = chosen[i]; if (p.dataset.id !== (id ?? '')) { p.dataset.id = id ?? ''; p.innerHTML = id ? this.th(id) : ''; } }
      });
      if (paged) s.querySelectorAll<HTMLElement>('.rtab').forEach((t) => { const n = t.dataset.r === 'todos' ? 0 : chosen.filter((c) => SWEETS[c].role === t.dataset.r).length; (t.querySelector('i') as HTMLElement).textContent = n ? String(n) : ''; });
      goB.classList.toggle('off', sel.size === 0);
    };
    draw();
    upd();
    // arrastar o dedo para o lado também vira a página
    if (paged) {
      let x0 = -1;
      grid.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
      grid.addEventListener('pointerup', (e) => { if (x0 < 0) return; const dx = e.clientX - x0; x0 = -1; if (Math.abs(dx) > 50) { const np = page + (dx < 0 ? 1 : -1); if (np >= 0 && np < pages()) { page = np; this.sfx('ui_toggle'); draw(); } } });
    }
    this.wire(s, {
      back: () => h.back(),
      rtab: (t) => { tab = t.dataset.r!; page = 0; this.sfx('ui_toggle'); draw(); },
      rpg: (t) => { const np = page + Number(t.dataset.d); if (np < 0 || np >= pages()) return; page = np; this.sfx('ui_toggle'); draw(); },
      rcp: (t) => {
        const id = t.dataset.id as SweetId;
        if (sel.has(id)) {
          if (sel.size <= 1) {
            this.sfx('ui_deny');
            this.bump(t);
            this.toast('Leve pelo menos uma receita!');
            return;
          }
          sel.delete(id);
        } else {
          if (sel.size >= MAX) {
            this.sfx('ui_deny');
            this.bump(cnt);
            this.bump(t, 'nope');
            this.toast('Bandeja cheia — tire uma receita');
            return;
          }
          sel.add(id);
        }
        this.sfx('ui_toggle');
        t.classList.toggle('on', sel.has(id));
        t.setAttribute('aria-pressed', String(sel.has(id)));
        this.bump(t, 'boing');
        upd();
      },
      go: (t) => {
        if (!sel.size) {
          this.bump(t);
          return;
        }
        h.start(avail.filter((c) => sel.has(c)));
      },
    });
  }

  // ───────────────────────────── armazém ─────────────────────────────
  shop(save: SaveData, h: { buy(id: ShopId): boolean; toggleHat(id: SweetId): void; back(): void }): void {
    let tab: ShopTab = 'doces';
    let page = 0;
    let per = 4;
    const TABS: [ShopTab, string, IconName][] = [['doces', 'Doces', 'cake'], ['cozinha', 'Cozinha', 'oven'], ['enfeites', 'Enfeites', 'bow']];
    // já chegou ao Pomar? (1-6 vencida ou alguma receita do mundo 2)
    const orchard = (save.levels['1-6']?.stars ?? 0) > 0 || LEVELS.some((l) => l.world === 2 && l.unlock && save.unlocked.includes(l.unlock));
    const lake = (save.levels['2-6']?.stars ?? 0) > 0;
    const night = (save.levels['3-6']?.stars ?? 0) > 0;
    const snow = (save.levels['4-6']?.stars ?? 0) > 0;
    const hot = (save.levels['5-6']?.stars ?? 0) > 0;
    const town = (save.levels['6-6']?.stars ?? 0) > 0;
    const royal = (save.levels['7-6']?.stars ?? 0) > 0;
    const fab = (save.levels['8-6']?.stars ?? 0) > 0 && (save.levels['21-1']?.stars ?? 0) > 0;
    const cav = (save.levels['51-1']?.stars ?? 0) > 0;
    const fst = (save.levels['81-1']?.stars ?? 0) > 0;
    const s = this.mount(
      'shop',
      `<div class="topbar">${RB('back', 'back', 'Voltar', 'choc', 'ui_back')}<div class="ttl"><span class="eyebrow">Armazém da</span><h1>Dona Cocada</h1></div><span class="spacer"></span><span class="pill coins-big">${icon('coin')}<b class="cn">${fmt(save.coins)}</b></span></div>
      <div class="cocada-box"><div class="cocada" aria-hidden="true">${cocadaSVG()}</div><div class="bubble">${esc(pick(fst ? SAY_HI.concat(SAY_FEAST, SAY_FEAST) : cav ? SAY_HI.concat(SAY_CAVE, SAY_CAVE) : fab ? SAY_HI.concat(SAY_FACTORY, SAY_FACTORY) : royal ? SAY_HI.concat(SAY_ANTHILL, SAY_ANTHILL) : town ? SAY_HI.concat(SAY_VILLAGE, SAY_VILLAGE) : hot ? SAY_HI.concat(SAY_VOLCANO, SAY_VOLCANO) : snow ? SAY_HI.concat(SAY_SNOW, SAY_SNOW) : night ? SAY_HI.concat(SAY_NIGHT, SAY_NIGHT) : lake ? SAY_HI.concat(SAY_LAKE, SAY_LAKE) : orchard ? SAY_HI.concat(SAY_ORCHARD, SAY_ORCHARD) : SAY_HI))}</div></div>
      <div class="tabs" role="tablist">${TABS.map(([k, l, ic]) => `<button type="button" role="tab" class="tab${k === tab ? ' on' : ''}" data-a="tab" data-k="${k}" data-s="ui_tab">${icon(ic)}<span>${l}</span></button>`).join('')}</div>
      <div class="items"></div>
      <div class="pg"></div>`,
      () => h.back(),
    );
    const items = s.querySelector('.items') as HTMLElement;
    const pg = s.querySelector('.pg') as HTMLElement;
    const coinsEl = s.querySelector('.cn') as HTMLElement;
    const coc = s.querySelector('.cocada') as HTMLElement;
    const bubble = s.querySelector('.bubble') as HTMLElement;
    let shown = save.coins;
    let mood = 0;
    const say = (txt: string, cls: 'happy' | 'deny' | '' = '') => {
      bubble.textContent = txt;
      this.bump(bubble, 'say');
      if (cls) {
        coc.classList.remove('happy', 'deny');
        void coc.offsetWidth;
        coc.classList.add(cls);
        clearTimeout(mood);
        mood = window.setTimeout(() => coc.classList.remove('happy', 'deny'), cls === 'happy' ? 1600 : 700);
      }
    };
    const fs = () => parseFloat(getComputedStyle(s).fontSize) || 16;
    const layout = () => {
      const r = items.getBoundingClientRect();
      const f = fs();
      const gap = 0.65 * f;
      const [mw, mh] = tab === 'doces' ? [15.5, 13.6] : [13, 8.6];
      const cols = Math.max(1, Math.min(4, Math.floor((r.width + gap) / (mw * f + gap))));
      const rows = Math.max(1, Math.min(3, Math.floor((r.height + gap) / (mh * f + gap))));
      per = cols * rows;
      items.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
      items.style.gridTemplateRows = `repeat(${rows}, minmax(0, 1fr))`;
    };
    const list = () => SHOP.filter((i) => i.tab === tab);
    const price = (it: ShopItem, lvl: number) => (it.tab === 'doces' ? TIER_PRICES[lvl] : it.prices[lvl]);
    const buyB = (it: ShopItem, p: number) => B('buy', fmt(p), { cls: `sm gold${save.coins < p ? ' cant' : ''}`, ic: 'coin', s: '', aria: `Comprar por ${p} moedas`, attrs: `data-id="${it.id}"` });
    const card = (it: ShopItem, k: number) => {
      const lvl = shopLevel(save, it.id);
      if (it.tab === 'doces') {
        const id = it.needs!;
        const sw = SWEETS[id];
        if (!save.unlocked.includes(id)) {
          return `<div class="item cream-card locked" style="--k:${k}"><div class="ih">${this.th(id, '', true)}<div><h3>???</h3><span class="tag dim">${icon('lock')}Em breve</span></div></div><p class="desc">${HARD_SWEETS.includes(id) ? 'Um Doce de Ouro: só se ganha vencendo um chefão no Modo Difícil.' : 'Ganhe esta receita nas fases para poder treinar.'}</p></div>`;
        }
        const tiers = sw.tiers
          .map((t, j) => {
            const st = j < lvl ? 'done' : j === lvl ? 'next' : 'later';
            return `<div class="tier ${st}">${medal((j + 1) as 1 | 2 | 3, j < lvl)}<span>${esc(cap(t.replace(/^Ouro:\s*/, '')))}</span>${j < lvl ? icon('check', 'ok') : ''}</div>`;
          })
          .join('');
        return `<div class="item cream-card${lvl >= 3 ? ' owned' : ''}" style="--k:${k}">
          <div class="ih">${this.th(id)}<div><h3>${esc(sw.name)}</h3><span class="tag ${ROLE[sw.role][1]}">${ROLE[sw.role][0]}</span></div></div>
          <div class="tiers">${tiers}</div>
          <div class="foot">${lvl < 3 ? `<span class="lbl">Treino ${TIER_NAMES[lvl]}</span>${buyB(it, price(it, lvl))}` : `<span class="tag mint">${icon('check')}Treino completo!</span>`}</div>
        </div>`;
      }
      const art = SHOP_ART[it.id] ?? 'sparkle';
      const hatFor = it.tab === 'enfeites' ? it.needs! : null;
      const lockedSoon = (hatFor && !save.unlocked.includes(hatFor)) || (it.needsPower && !save.power && !hasTamandua(save));
      if (lockedSoon) {
        return `<div class="item cream-card locked" style="--k:${k}"><div class="ih"><span class="art">${icon(art)}</span><div><h3>???</h3><span class="tag dim">${icon('lock')}Em breve</span></div></div><p class="desc">${hatFor ? 'Um enfeite para uma receita que você ainda vai ganhar.' : 'Uma novidade para os poderes que ainda vão aparecer.'}</p></div>`;
      }
      const owned = lvl >= 1;
      const pre = SHOP_PREREQ[it.id];
      const need = pre && shopLevel(save, pre) < 1 ? (SHOP.find((x) => x.id === pre)?.name ?? null) : null;
      let foot: string;
      if (owned && hatFor) {
        const on = !!save.hats[hatFor];
        foot = `<span class="lbl">${on ? 'Usando' : 'Guardado'}</span><button type="button" class="tog${on ? ' on' : ''}" data-a="hat" data-id="${hatFor}" data-s="" role="switch" aria-checked="${on}" aria-label="Usar ${esc(it.name)}"><span class="tx">${on ? 'SIM' : 'NÃO'}</span></button>`;
      } else if (owned) {
        foot = `<span class="tag mint">${icon('check')}Comprado</span>`;
      } else if (need) {
        foot = `<span class="tag dim">${icon('lock')}Precisa: ${esc(need)}</span>`;
      } else {
        foot = `<span class="lbl">${hatFor ? `Para ${esc(SWEETS[hatFor].name.replace(' Granulado', ''))}` : ''}</span>${buyB(it, price(it, 0))}`;
      }
      const slots = it.id === 'slot7' ? 7 : it.id === 'slot8' ? 8 : 0;
      return `<div class="item cream-card${owned ? ' owned' : ''}${need ? ' needs' : ''}" style="--k:${k}">
        <div class="ih"><span class="art">${icon(art)}${slots ? `<b class="n">${slots}</b>` : ''}</span><div><h3>${esc(it.name)}</h3></div></div>
        <p class="desc">${esc(it.desc)}</p>
        <div class="foot">${foot}</div>
      </div>`;
    };
    const render = () => {
      layout();
      const all = list();
      const pages = Math.max(1, Math.ceil(all.length / per));
      page = Math.max(0, Math.min(page, pages - 1));
      items.innerHTML = all.slice(page * per, page * per + per).map(card).join('');
      pg.innerHTML = pages > 1 ? `${RB('pprev', 'back', 'Página anterior', 'cream', 'page')}<span class="pdots">${Array.from({ length: pages }, (_, i) => `<i class="${i === page ? 'on' : ''}"></i>`).join('')}</span>${RB('pnext', 'next', 'Próxima página', 'cream', 'page')}` : '';
      if (pages > 1) {
        (pg.querySelector('[data-a="pprev"]') as HTMLElement).classList.toggle('off', page === 0);
        (pg.querySelector('[data-a="pnext"]') as HTMLElement).classList.toggle('off', page === pages - 1);
      }
    };
    requestAnimationFrame(render);
    let rt = 0;
    const onResize = () => {
      clearTimeout(rt);
      rt = window.setTimeout(render, 120);
    };
    window.addEventListener('resize', onResize);
    this.clean.push(() => window.removeEventListener('resize', onResize));
    this.wire(s, {
      back: () => h.back(),
      tab: (t) => {
        const k = t.dataset.k as ShopTab;
        if (k === tab) return;
        tab = k;
        page = 0;
        s.querySelectorAll('.tab').forEach((b) => b.classList.toggle('on', b === t));
        render();
      },
      pprev: () => {
        page--;
        render();
      },
      pnext: () => {
        page++;
        render();
      },
      buy: (t) => {
        const id = t.dataset.id as ShopId;
        const before = save.coins;
        const r = t.getBoundingClientRect();
        let ok = false;
        try { ok = h.buy(id); } catch { ok = false; }
        if (ok) {
          this.sfx('ui_buy');
          this.sfx('coins');
          say(pick(SAY_BUY), 'happy');
          this.countTo(coinsEl, shown, save.coins, 700);
          shown = save.coins;
          this.bump(coinsEl.parentElement, 'bump');
          confetti(s, { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight, n: 40, spread: 2.2, power: 0.8 });
          if (before === save.coins) coinsEl.textContent = fmt(save.coins);
          render();
        } else {
          this.sfx('ui_deny');
          this.bump(t);
          say(pick(SAY_NO), 'deny');
        }
      },
      hat: (t) => {
        const id = t.dataset.id as SweetId;
        h.toggleHat(id);
        this.sfx('ui_toggle');
        const on = !!save.hats[id];
        say(on ? 'Que chique! Ficou lindo.' : 'Guardei com cuidado.', on ? 'happy' : '');
        render();
      },
    });
  }

  // ───────────────────────────── álbum ─────────────────────────────
  almanac(save: SaveData, h: { back(): void; buy?(key: string, price: number): boolean }): void {
    type Tab = 'doces' | 'bichos' | 'casamentos';
    let tab: Tab = 'doces';
    let sel = 0;
    const WEDS: { a: SweetId; b: SweetId; r: SweetId; id: string }[] = WEDDINGS.map((w) => ({ a: w.a, b: w.b, r: w.out, id: w.id }));
    const MYSTERY = Math.max(2, 6 - WEDS.length);
    const knowSweet = (id: SweetId) => save.unlocked.includes(id) || save.seenSweets.includes(id);
    const knowAnt = (k: AntKind) => save.seenAnts.includes(k);
    const knowWed = (w: (typeof WEDS)[number]) => save.weddings.some((x) => x === w.id || x === w.r || (x.includes(w.a) && x.includes(w.b)));
    const ANT_ORDER = Object.keys(ANTS) as AntKind[];
    const TABS: [Tab, string, IconName][] = [['doces', 'Doces', 'cake'], ['bichos', 'Bichos', 'ant'], ['casamentos', 'Casamentos', 'wedding']];
    const s = this.mount(
      'alm',
      `<div class="topbar">${RB('back', 'back', 'Voltar', 'choc', 'ui_back')}<div class="ttl"><span class="eyebrow">Caderno da Vovó</span><h1>Álbum</h1></div><span class="spacer"></span><span class="pill coins" title="Moedas">${icon('coin')}<b>${fmt(save.coins)}</b></span></div>
      <div class="tabs" role="tablist">${TABS.map(([k, l, ic]) => `<button type="button" role="tab" class="tab${k === tab ? ' on' : ''}" data-a="tab" data-k="${k}" data-s="ui_tab">${icon(ic)}<span>${l}</span></button>`).join('')}</div>
      <div class="body"><div class="grid panel"></div><div class="detail cream-card"></div></div>
      <p class="count"></p>`,
      () => h.back(),
    );
    const grid = s.querySelector('.grid') as HTMLElement;
    const det = s.querySelector('.detail') as HTMLElement;
    const count = s.querySelector('.count') as HTMLElement;
    const stat = (ic: IconName, t: string) => `<span class="stat">${icon(ic)}${t}</span>`;
    const speed = (v: number) => (v < 0.2 ? 'Bem lenta' : v < 0.5 ? 'Passo normal' : 'Muito rápida');
    // as dicas de cada bicho ficam trancadas: quem quiser saber paga algumas moedas (cada parte separada)
    const lockBox = (k: AntKind, what: 'tip' | 'res') => {
      const a = ANTS[k];
      if (what === 'res' && !Object.values(a.resist ?? {}).some((v) => v! < 1)) return `<div class="resist"><span class="rs">${icon('shield')}<span>Não resiste a nenhum doce em especial.</span></span></div>`;
      const open = !!save.flags[`ver:${what}:${k}`];
      if (open) return what === 'tip' ? `<div class="tip">${icon('bulb')}<p><b>Como vencer</b>${esc(a.counter)}</p></div>` : resistLine(a);
      const price = hintPrice(k, what);
      const title = what === 'tip' ? 'Como vencer' : 'Resistências';
      return `<div class="lockbox ${what}"><span class="lk">${icon('lock')}</span><p><b>${title}</b><span class="blur">${what === 'tip' ? 'Um segredo da Vovó para vencer este bicho.' : 'A que doces ele resiste.'}</span></p>${B(what === 'tip' ? 'buyTip' : 'buyRes', `${price}`, { cls: 'sm gold', ic: 'coin', aria: `Liberar ${title} por ${price} moedas`, attrs: `data-k="${k}" data-p="${price}"` })}</div>`;
    };
    const renderGrid = () => {
      if (tab === 'doces') {
        grid.innerHTML = CARD_ORDER.map((id, k) => `<button type="button" class="ent${knowSweet(id) ? '' : ' unk'}${k === sel ? ' on' : ''}" data-a="ent" data-k="${k}" data-s="ui_tab" style="--k:${k}">${this.th(id, '', !knowSweet(id))}<span class="nm">${knowSweet(id) ? esc(SWEETS[id].name) : '???'}</span></button>`).join('');
        count.textContent = `${CARD_ORDER.filter(knowSweet).length} de ${CARD_ORDER.length} receitas descobertas`;
      } else if (tab === 'bichos') {
        grid.innerHTML = ANT_ORDER.map((k2, k) => `<button type="button" class="ent${knowAnt(k2) ? '' : ' unk'}${k === sel ? ' on' : ''}" data-a="ent" data-k="${k}" data-s="ui_tab" style="--k:${k}">${this.th(k2, '', !knowAnt(k2))}<span class="nm">${knowAnt(k2) ? esc(shortAnt(k2)) : '???'}</span>${ANTS[k2].boss && knowAnt(k2) ? '<span class="tag gold">Chefão</span>' : ''}</button>`).join('');
        count.textContent = `${ANT_ORDER.filter(knowAnt).length} de ${ANT_ORDER.length} bichos encontrados`;
      } else {
        const known = WEDS.map(
          (w, k) =>
            `<button type="button" class="ent wed${knowWed(w) ? '' : ' unk'}${k === sel ? ' on' : ''}" data-a="ent" data-k="${k}" data-s="ui_tab" style="--k:${k}"><span class="pair">${this.th(w.a, '', !knowWed(w))}${icon('heart')}${this.th(w.b, '', !knowWed(w))}</span><span class="nm">${knowWed(w) ? esc(SWEETS[w.r].name) : '???'}</span></button>`,
        );
        const myst = Array.from({ length: MYSTERY }, (_, j) => {
          const k = WEDS.length + j;
          return `<button type="button" class="ent wed unk${k === sel ? ' on' : ''}" data-a="ent" data-k="${k}" data-s="ui_tab" style="--k:${k}"><span class="pair"><span class="th fb sil"><b>?</b></span>${icon('heart')}<span class="th fb sil"><b>?</b></span></span><span class="nm">???</span></button>`;
        });
        grid.innerHTML = known.concat(myst).join('');
        count.textContent = `${WEDS.filter(knowWed).length} de ${WEDS.length + MYSTERY} casamentos descobertos`;
      }
    };
    const unknown = (title: string, txt: string, big: string) => {
      det.className = 'detail cream-card unk';
      det.innerHTML = `<div class="big">${big}</div><h2>${title}</h2><div class="txt"><p>${txt}</p></div>`;
    };
    const renderDetail = () => {
      det.className = 'detail cream-card';
      void det.offsetWidth;
      if (tab === 'doces') {
        const id = CARD_ORDER[sel];
        const sw = SWEETS[id];
        if (!knowSweet(id)) return unknown('???', 'Continue jogando para descobrir esta receita.', this.th(id, '', true));
        const lvl = shopLevel(save, `tier:${id}`);
        det.innerHTML = `<div class="big">${this.th(id)}</div><h2>${esc(sw.name)}</h2>
          <div class="tags"><span class="tag ${ROLE[sw.role][1]}">${ROLE[sw.role][0]}</span>${lvl ? `<span class="tag gold">Treino ${TIER_NAMES[lvl - 1]}</span>` : ''}</div>
          <div class="stats">${stat('sugar', `${sw.cost} de açúcar`)}${stat('oven', `Forno ${sw.bake}s`)}${stat('weight', `Peso ${sw.weight}`)}</div>
          <div class="txt"><p>${esc(sw.desc)}</p><div class="tip">${icon('bulb')}<p><b>Como usar</b>${esc(sw.how)}</p></div></div>`;
      } else if (tab === 'bichos') {
        const k = ANT_ORDER[sel];
        const a = ANTS[k];
        if (!knowAnt(k)) return unknown('???', 'Ainda não apareceu por aqui. Fique de olho na mesa!', this.th(k, '', true));
        det.innerHTML = `<div class="big">${this.th(k)}</div><h2>${esc(a.name)}</h2>
          <div class="tags">${a.boss ? '<span class="tag gold">Chefão</span>' : '<span class="tag dim">Formiga</span>'}</div>
          <div class="stats">${stat('heart', `Vida ${a.hp}`)}${a.cap ? stat('shield', `Tampinha ${a.cap}`) : ''}${stat('clock', speed(a.speed))}</div>
          <div class="txt"><p>${esc(a.desc)}</p>${lockBox(k, 'tip')}${lockBox(k, 'res')}</div>`;
      } else {
        const w = WEDS[sel];
        if (!w || !knowWed(w)) return unknown('Casamento secreto', 'Alguns doces nasceram um para o outro. Experimente juntar receitas diferentes no tabuleiro!', `<span class="th fb sil" style="width:100%;height:100%"><b>?</b></span>`);
        const r = SWEETS[w.r];
        det.innerHTML = `<div class="big pair">${this.th(w.r)}</div><h2>${esc(r.name)}</h2>
          <div class="tags"><span class="tag pink">${icon('heart')}${esc(SWEETS[w.a].name)} + ${esc(SWEETS[w.b].name)}</span></div>
          <div class="eqline">${this.th(w.a)}${icon('plus')}${this.th(w.b)}${icon('equals')}${this.th(w.r)}</div>
          <div class="txt"><p>${esc(r.desc)}</p><div class="tip">${icon('bulb')}<p><b>Como casar</b>${esc(r.how)}</p></div></div>`;
      }
    };
    renderGrid();
    renderDetail();
    const buyHint = (t: HTMLElement, what: 'tip' | 'res') => {
      const k = t.dataset.k as AntKind, price = Number(t.dataset.p);
      if (!h.buy || save.coins < price) { this.sfx('ui_deny'); this.bump(t); this.toast(`Faltam ${fmt(price - save.coins)} moedas. Vença fases para juntar mais!`); return; }
      if (!h.buy(`ver:${what}:${k}`, price)) { this.sfx('ui_deny'); return; }
      this.sfx('ui_buy');
      (s.querySelector('.pill.coins b') as HTMLElement).textContent = fmt(save.coins);
      renderDetail();
    };
    this.wire(s, {
      back: () => h.back(),
      buyTip: (t) => buyHint(t, 'tip'),
      buyRes: (t) => buyHint(t, 'res'),
      tab: (t) => {
        const k = t.dataset.k as Tab;
        if (k === tab) return;
        tab = k;
        sel = 0;
        s.querySelectorAll('.tab').forEach((b) => b.classList.toggle('on', b === t));
        renderGrid();
        renderDetail();
        grid.scrollTop = 0; det.scrollTop = 0;
      },
      ent: (t) => {
        sel = Number(t.dataset.k);
        grid.querySelectorAll('.ent').forEach((b) => b.classList.toggle('on', b === t));
        renderDetail();
        det.scrollTop = 0;
      },
    });
  }

  // ───────────────────────────── pausa ─────────────────────────────
  pause(h: { resume(): void; restart(): void; checkpoint?(): void; options(): void; quit(): void }): void {
    const s = this.mount(
      'pause',
      `<div class="panel" role="dialog" aria-label="Pausa">
        <div class="ribbon">Pausa</div>
        ${B('resume', 'Continuar', { cls: 'big pink', ic: 'play', attrs: 'data-focus' })}
        ${B('restart', 'Recomeçar', { cls: 'cream', ic: 'restart' })}
        ${h.checkpoint ? B('cp', 'Voltar da bandeira', { cls: 'cream', ic: 'flag' }) : ''}
        ${B('opt', 'Opções', { cls: 'cream', ic: 'gear' })}
        ${B('quit', 'Sair para o mapa', { cls: 'choc', ic: 'map' })}
      </div>`,
      () => h.resume(),
    );
    this.wire(s, {
      resume: () => h.resume(),
      restart: async () => {
        if (await this.confirm('Recomeçar a fase do comecinho?', 'Recomeçar', 'Voltar')) h.restart();
      },
      cp: () => h.checkpoint?.(),
      opt: () => h.options(),
      quit: async () => {
        if (await this.confirm('Sair para o mapa? O que foi feito nesta fase se perde.', 'Sair', 'Ficar')) h.quit();
      },
    });
  }

  // ───────────────────────────── resultado ─────────────────────────────
  result(
    o: { win: boolean; stars: number; prevStars: number; coins: number; objText: string; objDone: boolean; whole: boolean; unlock?: SweetId; unlock2?: SweetId; unlockPower?: boolean; powerKind?: PowerKind; levelName: string; msg?: string; ribbon?: string; mapLabel?: string },
    h: { next?(): void; retry(): void; checkpoint?(): void; map(): void },
  ): void {
    const coinRow = `<div class="r coins">${icon('coin')}<span>Moedas</span><span class="v">+<b class="cv">0</b></span></div>`;
    let html: string;
    if (o.win) {
      const st = [0, 1, 2].map((k) => `<div class="s">${icon('starEmpty')}${icon('star', 'full')}${k >= o.prevStars && k < o.stars ? '<span class="tag pink nova">Nova!</span>' : ''}</div>`).join('');
      const got = [o.unlock, o.unlock2].filter((x, i, a): x is SweetId => !!x && a.indexOf(x) === i);
      const pw = POWER_INFO[o.powerKind ?? 'granulado'];
      const prize = [
        got.length === 1 ? `<div class="r prize">${this.th(got[0])}<span><small>Nova receita</small>${esc(SWEETS[got[0]].name)}</span></div>` : '',
        got.length > 1 ? `<div class="r prize two"><span class="ths">${got.map((id) => this.th(id)).join('')}</span><span><small>Novas receitas</small>${got.map((id) => esc(SWEETS[id].name)).join(' <i>e</i> ')}</span></div>` : '',
        o.unlockPower ? `<div class="r prize">${icon(pw.ic)}<span><small>Novo poder</small>${pw.name}</span></div>` : '',
      ].join('');
      html = `<div class="card cream-card${prize ? ' prizes' : ''}">
        <div class="ribbon${o.ribbon ? ' red' : ''}">${esc(o.ribbon ?? 'Encomenda entregue!')}</div>
        <div class="lname">${esc(o.levelName)}</div>
        <div class="stars">${st}</div>
        <div class="rows">
          ${coinRow}
          <div class="r ${o.objDone ? 'ok' : 'no'}">${icon(o.objDone ? 'check' : 'close', 'mark')}<span>${esc(o.objText)}</span></div>
          <div class="r ${o.whole ? 'ok' : 'no'}">${icon(o.whole ? 'cake' : 'close', 'mark')}<span>${o.whole ? 'Bolo inteirinho!' : 'Levaram fatias do bolo'}</span></div>
          ${prize}
        </div>
        <div class="btns">
          ${o.win && h.next ? B('next', 'Próxima fase', { cls: 'big pink', ic: 'play', attrs: 'data-focus' }) : ''}
          ${B('retry', 'Jogar de novo', { cls: h.next ? 'cream' : 'big pink', ic: 'restart', attrs: h.next ? '' : 'data-focus' })}
          ${B('map', o.mapLabel ?? 'Mapa', { cls: 'choc', ic: 'map' })}
        </div>
      </div>`;
    } else {
      html = `<div class="card cream-card">
        <div class="ribbon choc">${esc(o.ribbon ?? 'Ah, não!')}</div>
        <div class="lname">${esc(o.levelName)}</div>
        <div class="sad">${icon('cakeSad')}</div>
        <p class="msg">${esc(o.msg ?? 'As formigas levaram o bolo. Respira, ajeita os doces e tenta de novo: você consegue!')}</p>
        ${o.coins > 0 ? `<div class="rows">${coinRow}</div>` : ''}
        <div class="btns">
          ${B('retry', 'Tentar de novo', { cls: 'big pink', ic: 'restart', attrs: 'data-focus' })}
          ${h.checkpoint ? B('cp', 'Voltar da última bandeira', { cls: 'cream', ic: 'flag' }) : ''}
          ${B('map', o.mapLabel ?? 'Mapa', { cls: 'choc', ic: 'map' })}
        </div>
      </div>`;
    }
    const s = this.mount(`result ${o.win ? 'win' : 'lose'}`, html);
    this.wire(s, {
      next: () => h.next?.(),
      retry: () => h.retry(),
      cp: () => h.checkpoint?.(),
      map: () => h.map(),
    });
    // a sequência: estrelas uma a uma, depois as linhas, depois as moedas contando
    const rm = reduced();
    let alive = true;
    this.clean.push(() => (alive = false));
    const wait = (ms: number) => sleep(rm ? 0 : ms);
    (async () => {
      await wait(o.win ? 550 : 700);
      const starEls = [...s.querySelectorAll<HTMLElement>('.stars .s')];
      for (let k = 0; k < Math.min(3, o.stars) && alive; k++) {
        starEls[k].classList.add('lit');
        this.sfx('star');
        const r = starEls[k].getBoundingClientRect();
        if (!rm) confetti(s, { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight, n: 18, spread: 6.2, power: 0.55, colors: ['#ffd34d', '#ffe9a0', '#fff'] });
        await wait(480);
      }
      if (!alive) return;
      if (o.win && o.stars > 0) confetti(s, { x: 0.5, y: 0.25, n: 110 });
      for (const r of s.querySelectorAll<HTMLElement>('.r')) {
        if (!alive) return;
        r.classList.add('show');
        if (r.classList.contains('coins')) {
          const cv = r.querySelector('.cv') as HTMLElement;
          this.countTo(cv, 0, o.coins, Math.min(1400, 400 + o.coins * 3), () => this.sfx('coin'));
          await wait(400);
        } else if (r.classList.contains('prize')) {
          this.sfx('unlock');
          this.bump(r, 'pop-in');
          await wait(380);
        } else await wait(220);
      }
    })();
  }

  // ───────────────────────────── novidades ─────────────────────────────
  private reveal(kind: string, inner: string, opts: { sfx?: string; party?: boolean; hearts?: boolean } = {}): Promise<void> {
    return new Promise((res) => {
      let done = false;
      const end = () => {
        if (done) return;
        done = true;
        this.closeModal(m);
        res();
      };
      const hearts = opts.hearts && !reduced()
        ? `<div class="hearts">${Array.from({ length: 14 }, (_, i) => icon('heart').replace('<i class="ic"', `<i class="ic" style="left:${(i * 7.3 + Math.random() * 5).toFixed(1)}%;--s:${(1 + Math.random() * 1.4).toFixed(2)}em;--t:${(4 + Math.random() * 3).toFixed(1)}s;--dl:${(Math.random() * 4).toFixed(1)}s;--dx:${((Math.random() - 0.5) * 8).toFixed(1)}em"`)).join('')}</div>`
        : '';
      const m = this.modal(`reveal ${kind}`, `<div class="rays"></div>${hearts}<div class="rc cream-card" role="dialog" aria-modal="true">${inner}</div>`, end);
      this.sfx(opts.sfx ?? 'ui_open');
      if (opts.party) setTimeout(() => confetti(m.el, { x: 0.5, y: 0.42, n: 120 }), 350);
      this.wire(m.el, { ok: end });
      setTimeout(() => {
        m.el.addEventListener('click', (e) => {
          if (e.target === m.el) end();
        });
      }, 1200);
    });
  }

  newAnt(kind: AntKind): Promise<void> {
    const a = ANTS[kind];
    const stats = `<div class="stats"><span class="stat">${icon('heart')}Vida ${a.hp}</span>${a.cap ? `<span class="stat">${icon('shield')}Tampinha ${a.cap}</span>` : ''}<span class="stat">${icon('clock')}${a.speed < 0.2 ? 'Bem lenta' : a.speed < 0.5 ? 'Passo normal' : 'Muito rápida'}</span></div>`;
    return this.reveal(
      'ant',
      `<div class="ribbon ${a.boss ? 'gold' : 'choc'}">${a.boss ? 'Chefão!' : 'Novo bicho!'}</div>
      <div class="hero">${this.th(kind)}</div>
      <h2>${esc(a.name)}</h2>${stats}
      <p class="desc">${esc(a.desc)}</p>
      <p class="albhint">${icon('book')}<span>Quer saber como vencer? Veja no <b>Álbum</b>.</span></p>
      ${B('ok', 'Entendi!', { cls: 'pink', attrs: 'data-focus' })}`,
      { sfx: 'ui_open' },
    );
  }

  newSweet(id: SweetId): Promise<void> {
    const sw = SWEETS[id];
    return this.reveal(
      'sweet',
      `<div class="ribbon mint">Nova receita!</div>
      <div class="hero">${this.th(id)}</div>
      <h2>${esc(sw.name)}</h2>
      <div class="stats"><span class="tag ${ROLE[sw.role][1]}">${ROLE[sw.role][0]}</span>${sw.cost ? `<span class="stat">${icon('sugar')}${sw.cost}</span>` : ''}${sw.bake ? `<span class="stat">${icon('oven')}Forno ${sw.bake}s</span>` : ''}</div>
      <p class="desc">${esc(sw.desc)}</p>
      <div class="tip">${icon('bulb')}<p><b>Como usar</b>${esc(sw.how)}</p></div>
      ${B('ok', 'Oba!', { cls: 'pink', attrs: 'data-focus' })}`,
      { sfx: 'unlock', party: true },
    );
  }

  /** novo poder (padrão: Tamanduá) */
  newPower(kind: PowerKind = 'tamandua'): Promise<void> {
    const p = POWER_INFO[kind];
    return this.reveal(
      `power ${kind}`,
      `<div class="ribbon gold">Novo poder!</div>
      <div class="hero art">${kind === 'tamandua' ? tamanduaSVG() : `<span class="big-ic">${icon(kind === 'colher' ? 'woodSpoon' : kind === 'lua' ? 'moon' : kind === 'sol' ? 'sun' : kind === 'chuva' ? 'raincloud' : kind === 'trem' ? 'train' : kind === 'arroz' ? 'rice' : 'sprinkles')}</span>`}</div>
      <h2>${esc(p.name)}!</h2>
      <p class="desc">${kind === 'tamandua' ? 'Um amigo comilão de formigas veio ajudar a proteger o bolo.' : kind === 'colher' ? 'A colher de pau da vovó! Uma batida na mesa e todos os bichos do chão ficam tontos.' : kind === 'lua' ? 'A Lua Cheia aparece, clareia o bosque inteiro e ofusca todos os bichos.' : kind === 'sol' ? 'O Sol de Verão aparece de óculos escuros: derrete o gelo, para a nevasca e deixa os bichos suando e lentos.' : kind === 'chuva' ? 'Uma nuvem cor-de-rosa chove groselha geladinha: esfria o vulcão, solta os doces grudados e deixa os bichos lentos.' : kind === 'trem' ? 'Piuí! O trenzinho de biscoito passa por uma faixa e atropela todos os bichos dela.' : kind === 'arroz' ? 'Vivam os noivos! Uma chuva de arroz e corações cai em todo o tabuleiro, empurra os bichos para trás e deixa todos tontos.' : 'Uma nuvem de granulado que cai em cima das formigas.'}</p>
      <div class="tip">${icon('bulb')}<p><b>Como usar</b>${esc(p.how)}</p></div>
      ${B('ok', 'Oba!', { cls: 'pink', attrs: 'data-focus' })}`,
      { sfx: 'unlock', party: true },
    );
  }

  /** nova ferramenta: a Espátula */
  newTool(): Promise<void> {
    return this.reveal(
      'tool',
      `<div class="ribbon mint">Nova ferramenta!</div>
      <div class="hero art">${spatulaSVG()}</div>
      <h2>Espátula!</h2>
      <p class="desc">Arraste um doce que já está no tabuleiro para outra casa.</p>
      <div class="tip">${icon('heart')}<p><b>Dica de casamento</b>Dá até para levar um doce até o par dele para casar.</p></div>
      ${B('ok', 'Entendi!', { cls: 'pink', attrs: 'data-focus' })}`,
      { sfx: 'unlock', party: true },
    );
  }

  wedding(a: SweetId, b: SweetId): Promise<void> {
    const w = WEDDINGS.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));
    const rid: SweetId = w?.out ?? 'casadinho';
    const r = SWEETS[rid];
    return this.reveal(
      'wed',
      `<div class="ribbon">Casamento!</div>
      <div class="eq">${this.th(a)}${icon('plus')}${this.th(b)}${icon('equals')}<span class="res-wrap">${this.th(rid, 'res')}</span></div>
      <h2>${esc(SWEETS[a].name)} + ${esc(SWEETS[b].name)} = ${esc(r.name)}</h2>
      <p class="desc">${esc(r.desc)}</p>
      <p class="wedrule">${icon('heart')}<span>Doce casado é especial: <b>nenhum bicho resiste a ele</b>.</span></p>
      ${B('ok', 'Que lindo!', { cls: 'pink', ic: 'heart', attrs: 'data-focus' })}`,
      { sfx: 'unlock', party: true, hearts: true },
    );
  }
}

// ───────────────────────────── mapa: desenho ─────────────────────────────
const MAP_LS: [number, number][] = [[95, 385], [255, 250], [425, 365], [585, 215], [745, 335], [895, 175]];
const MAP_PT: [number, number][] = [[165, 880], [425, 750], [185, 600], [420, 455], [180, 315], [400, 150]];

function smooth(pts: [number, number][]): string {
  const f = (n: number) => n.toFixed(1);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

let svgUid = 0;
function runnerSVG(cls: string, w: number, h: number, nodes: [number, number][], decor: string): string {
  const id = `rn${++svgUid}`;
  const first = nodes[0], last = nodes[nodes.length - 1];
  const pre: [number, number] = cls === 'ls' ? [first[0] - 120, first[1] + 90] : [first[0] - 70, first[1] + 140];
  const post: [number, number] = cls === 'ls' ? [last[0] + 70, last[1] - 70] : [last[0] + 60, last[1] - 70];
  const d = smooth([pre, ...nodes, post]);
  const P = (stroke: string, width: number, extra = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs><pattern id="${id}g" patternUnits="userSpaceOnUse" width="26" height="26" patternTransform="rotate(10)"><rect width="26" height="26" fill="#ffe8ef"/><rect width="13" height="26" fill="#ff9fc0" opacity=".45"/><rect width="26" height="13" fill="#ff9fc0" opacity=".45"/></pattern></defs>
    ${decor}
    ${P('rgba(40,12,8,.38)', 84, 'transform="translate(0 12)"')}
    ${P('#fff8f2', 88, 'stroke-dasharray="6 6" stroke-linecap="butt"')}
    ${P('#fff8f2', 78)}
    ${P(`url(#${id}g)`, 70)}
    ${P('#ffffff', 58, 'stroke-dasharray="9 7" stroke-linecap="butt" opacity=".95"')}
    ${P(`url(#${id}g)`, 53)}
    ${P('#ff5c8a', 8, 'stroke-dasharray="0 39"')}
    ${P('#3fc47e', 8, 'stroke-dasharray="0 39" stroke-dashoffset="-13"')}
    ${P('#ffb92e', 8, 'stroke-dasharray="0 39" stroke-dashoffset="-26"')}
  </svg>`;
}

// enfeites desenhados ao redor da trilha
const cup = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cy="26" rx="34" ry="7" fill="rgba(40,12,8,.28)"/><path d="M-26 -6h52l-6 26a7 7 0 0 1-7 5h-26a7 7 0 0 1-7-5z" fill="#fff" stroke="#e8a4b8" stroke-width="3"/><path d="M26 0c13 0 13 17 0 17" fill="none" stroke="#fff" stroke-width="6"/><path d="M-22 4h44" stroke="#ff8fb3" stroke-width="5"/><circle cx="0" cy="12" r="3" fill="#ff8fb3"/><ellipse cy="-6" rx="26" ry="5" fill="#8a4a2e"/><path d="M-8 -16c-5-7 5-9 0-17M8 -16c-5-7 5-9 0-17" stroke="#fff" stroke-width="3" fill="none" opacity=".55" stroke-linecap="round"/></g>`;
const cupcake = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cy="28" rx="26" ry="6" fill="rgba(40,12,8,.28)"/><path d="M-20 2h40l-6 24h-28z" fill="#ff9fc0" stroke="#c23a66" stroke-width="2.5"/><path d="M-12 4l2 20M0 4v20M12 4l-2 20" stroke="#c23a66" stroke-width="2" opacity=".5"/><path d="M-24 4c-6-10 4-18 10-16 0-12 20-14 26-4 10-4 18 8 12 20z" fill="#fff6fa" stroke="#e8a4b8" stroke-width="2.5"/><circle cx="2" cy="-18" r="7" fill="#e8213f"/><circle cx="0" cy="-20" r="2" fill="#fff" opacity=".8"/><path d="M-12 -2l4-2M6 -6l3 3M-4 -10l3-1M14 -2l3-2" stroke="#4fcf8a" stroke-width="2.5" stroke-linecap="round"/></g>`;
const cherries = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="18" rx="22" ry="5" fill="rgba(40,12,8,.25)"/><path d="M-9 6c2-14 8-24 18-30M9 8c0-14-2-24 0-32" stroke="#5a8a3a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M4 -26c8-6 16-2 18 2-8 4-14 2-18-2z" fill="#6ab04a"/><circle cx="-10" cy="8" r="11" fill="#e8213f"/><circle cx="10" cy="10" r="11" fill="#d01a35"/><circle cx="-14" cy="4" r="3" fill="#fff" opacity=".75"/><circle cx="6" cy="6" r="3" fill="#fff" opacity=".7"/></g>`;
const cubes = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cy="20" rx="30" ry="6" fill="rgba(40,12,8,.25)"/>${[[-14, 4], [14, 6], [0, -12]]
    .map(([cx, cy]) => `<g transform="translate(${cx} ${cy})"><path d="M0 -12l13 6-13 6-13-6z" fill="#fff"/><path d="M-13 -6l13 6v14l-13-6z" fill="#ffe1ec"/><path d="M13 -6L0 0v14l13-6z" fill="#f4b6cc"/></g>`)
    .join('')}</g>`;
const lolly = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="4" cy="44" rx="18" ry="4" fill="rgba(40,12,8,.25)"/><rect x="-2.5" y="0" width="5" height="44" rx="2.5" fill="#fff"/><circle r="22" fill="#7ad8f0" stroke="#fff" stroke-width="4"/><path d="M0 0m-14 0a14 14 0 1 0 28 0a9 9 0 1 0-18 0a4 4 0 1 0 8 0" fill="none" stroke="#fff" stroke-width="4"/></g>`;
const macaron = (x: number, y: number, s: number, c = '#c8a8ff') =>
  `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cy="16" rx="26" ry="6" fill="rgba(40,12,8,.25)"/><ellipse cy="6" rx="22" ry="9" fill="${c}"/><rect x="-20" y="-3" width="40" height="7" rx="3" fill="#fff4ee"/><ellipse cy="-6" rx="22" ry="9" fill="${c}"/><ellipse cx="-7" cy="-9" rx="7" ry="2.5" fill="#fff" opacity=".55"/></g>`;
const sprinkleBits = (pts: [number, number, number][]) =>
  pts.map(([x, y, r], i) => `<rect x="${x - 2.5}" y="${y - 7}" width="5" height="14" rx="2.5" fill="${['#ff5c8a', '#4fcf8a', '#ffb92e', '#7ab8ff', '#c88aff'][i % 5]}" transform="rotate(${r} ${x} ${y})" opacity=".9"/>`).join('');
const DECOR_LS =
  cup(395, 105, 1.1) + cupcake(905, 410, 1.15) + cherries(615, 440, 1.1) + cubes(110, 235, 0.9) + lolly(745, 95, 1) + macaron(255, 445, 1) + macaron(300, 470, 0.8, '#9ff0c8') +
  sprinkleBits([[200, 120, 20], [520, 90, 70], [660, 120, -30], [850, 300, 40], [40, 470, -20], [500, 460, 60], [960, 260, 10], [330, 175, -50], [560, 300, 30], [690, 470, -60]]);
const DECOR_PT =
  cup(470, 905, 1.1) + cupcake(480, 310, 1.15) + cherries(135, 470, 1.1) + cubes(470, 600, 0.9) + lolly(120, 140, 1) + macaron(330, 990, 0.9) + macaron(540, 165, 0.8, '#9ff0c8') +
  sprinkleBits([[60, 700, 20], [540, 450, 70], [300, 520, -30], [70, 240, 40], [560, 780, -20], [290, 380, 60], [80, 960, 10], [300, 220, -50], [530, 1000, 30], [300, 680, -60]]);

// ── Mundo 2 · Pomar Cristalizado: trilha de tábua de madeira com frutas cristalizadas ──
const MAP2_LS: [number, number][] = [[105, 395], [225, 245], [400, 170], [565, 300], [715, 410], [885, 265]];
const MAP2_PT: [number, number][] = [[430, 885], [185, 775], [300, 615], [445, 465], [195, 330], [385, 168]];

/** prolonga a trilha um pouco para fora do primeiro e do último nó */
const ext = (a: [number, number], b: [number, number], k: number): [number, number] => [a[0] + (a[0] - b[0]) * k, a[1] + (a[1] - b[1]) * k];

function boardSVG(cls: string, w: number, h: number, nodes: [number, number][], decor: string): string {
  const id = `bd${++svgUid}`;
  const d = smooth([ext(nodes[0], nodes[1], 0.55), ...nodes, ext(nodes[nodes.length - 1], nodes[nodes.length - 2], 0.45)]);
  const P = (stroke: string, width: number, extra = '', cap = 'round') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="${cap}" stroke-linejoin="round" ${extra}/>`;
  return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs><pattern id="${id}w" patternUnits="userSpaceOnUse" width="90" height="24" patternTransform="rotate(-12)">
      <rect width="90" height="24" fill="#f4c486"/>
      <path d="M0 6c16-4 30 4 45 0s30-4 45 0" stroke="#d8955a" stroke-width="2.4" fill="none" opacity=".85"/>
      <path d="M0 16c14 3 31-2 45 1s31 2 45-1" stroke="#e6ae70" stroke-width="1.6" fill="none"/>
      <ellipse cx="64" cy="11" rx="5" ry="2" fill="none" stroke="#c98a4e" stroke-width="1.3" opacity=".7"/>
    </pattern></defs>
    ${decor}
    ${P('rgba(40,12,8,.38)', 86, 'transform="translate(0 12)"')}
    ${P('#fff4d6', 86)}
    ${P('#8a4a22', 78)}
    ${P('#c47a3e', 72)}
    ${P(`url(#${id}w)`, 64)}
    ${P('#9a5428', 64, 'stroke-dasharray="3 46" opacity=".8"', 'butt')}
    ${P('#ffe9c4', 64, 'stroke-dasharray="2 47" stroke-dashoffset="-3" opacity=".7"', 'butt')}
    ${P('#ff9a3c', 9, 'stroke-dasharray="0 49" stroke-dashoffset="-24"')}
    ${P('#7ac84a', 9, 'stroke-dasharray="0 49" stroke-dashoffset="-40"')}
    ${P('#e8213f', 9, 'stroke-dasharray="0 49" stroke-dashoffset="-8"')}
    ${P('#fff', 4, 'stroke-dasharray="0 49" stroke-dashoffset="-8" transform="translate(-2 -2)" opacity=".7"')}
  </svg>`;
}

const sugarDots = (pts: [number, number][]) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="#fff" opacity=".9"/>`).join('');
/** fatia de laranja (ou limão) cristalizada */
const citrus = (x: number, y: number, s: number, r = 0, lemon = false) => {
  const [rind, rindS, flesh] = lemon ? ['#f4d82a', '#b8960a', '#fff07a'] : ['#ff8a1a', '#c8500a', '#ffb43a'];
  const seg = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return `<path d="M0 0L${(Math.cos(a) * 18.5).toFixed(1)} ${(Math.sin(a) * 18.5).toFixed(1)}" stroke="#fff3d6" stroke-width="2.4" stroke-linecap="round"/>`;
  }).join('');
  return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cy="27" rx="30" ry="6" fill="rgba(40,12,8,.25)"/><g transform="rotate(${r})"><circle r="26" fill="${rind}" stroke="${rindS}" stroke-width="2.5"/><circle r="21.5" fill="#fff3d6"/><circle r="19.5" fill="${flesh}"/>${seg}<circle r="3.2" fill="#fff3d6"/><path d="M-16 -12a20 20 0 0 1 12-7" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".7"/>${sugarDots([[-8, 6], [9, -9], [12, 8], [-3, -13], [2, 14], [-14, -2]])}</g></g>`;
};
const kiwi = (x: number, y: number, s: number) => {
  const seeds = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return `<ellipse cx="${(Math.cos(a) * 9).toFixed(1)}" cy="${(Math.sin(a) * 9).toFixed(1)}" rx="1.3" ry="2.4" fill="#2a1a0e" transform="rotate(${((a * 180) / Math.PI + 90).toFixed(0)} ${(Math.cos(a) * 9).toFixed(1)} ${(Math.sin(a) * 9).toFixed(1)})"/>`;
  }).join('');
  return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cy="24" rx="27" ry="5.5" fill="rgba(40,12,8,.25)"/><circle r="23" fill="#8a6a3a" stroke="#5a3a1a" stroke-width="2.2"/><circle r="20" fill="#7ac84a"/><circle r="15" fill="#9ad85a" opacity=".7"/><ellipse rx="6" ry="4.5" fill="#eef8c8"/>${seeds}<path d="M-13 -10a17 17 0 0 1 9-6" stroke="#fff" stroke-width="2.6" stroke-linecap="round" fill="none" opacity=".6"/>${sugarDots([[-10, 9], [11, -6], [5, 13]])}</g>`;
};
const leaf = (x: number, y: number, s: number, r = 0, c = '#6ab04a') =>
  `<g transform="translate(${x} ${y}) scale(${s}) rotate(${r})"><path d="M0 0C6-14 22-18 34-14 28-2 14 6 0 0z" fill="${c}" stroke="#3a7a2a" stroke-width="2" stroke-linejoin="round"/><path d="M2 -1C12 -6 22 -10 31 -13" stroke="#3a7a2a" stroke-width="1.6" fill="none" opacity=".7"/></g>`;
const gumdrop = (x: number, y: number, s: number, c: string, c2: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cy="13" rx="17" ry="4.5" fill="rgba(40,12,8,.25)"/><path d="M-15 11c-2-16 4-26 15-26s17 10 15 26c-8 3-22 3-30 0z" fill="${c}" stroke="${c2}" stroke-width="2"/><ellipse cx="-5" cy="-6" rx="4" ry="6" fill="#fff" opacity=".45" transform="rotate(20 -5 -6)"/>${sugarDots([[4, -4], [8, 4], [-8, 6], [0, 8], [-2, -10]])}</g>`;
/** arvorezinha do pomar com frutas cristalizadas */
const tree = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cy="52" rx="44" ry="9" fill="rgba(40,12,8,.28)"/><path d="M-7 52c3-14 4-26 2-40h10c-2 14-1 26 2 40z" fill="#a8683a" stroke="#6a3a1a" stroke-width="2.4" stroke-linejoin="round"/><path d="M0 22c-8-4-14-4-20 0M2 16c8-6 14-6 20-2" stroke="#6a3a1a" stroke-width="3.4" stroke-linecap="round" fill="none"/>
    ${[[-24, -4, 22], [22, -6, 22], [0, -22, 26], [-14, -32, 18], [16, -34, 18], [0, 4, 22]].map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#6ab04a" stroke="#3a7a2a" stroke-width="2.4"/>`).join('')}
    ${[[-24, -4, 22], [22, -6, 22], [0, -22, 26], [-14, -32, 18], [16, -34, 18], [0, 4, 22]].map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r - 2.5}" fill="#8fd04a"/>`).join('')}
    <ellipse cx="-12" cy="-38" rx="10" ry="5" fill="#c8f07a" opacity=".7" transform="rotate(-20 -12 -38)"/>
    ${[[-22, -2, '#ff9a3c'], [18, -12, '#ff9a3c'], [2, -30, '#e8213f'], [-8, 8, '#ffd34d'], [22, 10, '#e8213f'], [-20, -26, '#ffd34d'], [14, -40, '#ff9a3c']].map(([cx, cy, c]) => `<circle cx="${cx}" cy="${cy}" r="5.6" fill="${c}" stroke="rgba(90,30,10,.45)" stroke-width="1.4"/><circle cx="${(cx as number) - 1.8}" cy="${(cy as number) - 1.8}" r="1.6" fill="#fff" opacity=".8"/>`).join('')}</g>`;
const glints = (pts: [number, number, number][]) =>
  pts.map(([x, y, s]) => `<path d="M${x} ${y - 8 * s}C${x + s} ${y - s} ${x + s} ${y - s} ${x + 8 * s} ${y}C${x + s} ${y + s} ${x + s} ${y + s} ${x} ${y + 8 * s}C${x - s} ${y + s} ${x - s} ${y + s} ${x - 8 * s} ${y}C${x - s} ${y - s} ${x - s} ${y - s} ${x} ${y - 8 * s}z" fill="#fff8d8" opacity=".85"/>`).join('');
const DECOR2_LS =
  tree(560, 105, 1.05) + citrus(90, 230, 1.05, 10) + citrus(760, 110, 0.9, -20, true) + kiwi(380, 410, 1.05) + cherries(245, 440, 1.1) + cherries(950, 420, 1) +
  leaf(830, 410, 1.1, -30) + leaf(110, 470, 0.9, -160, '#7ac84a') + leaf(640, 470, 0.9, 200) + leaf(300, 130, 0.8, -60, '#7ac84a') + gumdrop(500, 440, 1, '#ff8fb3', '#c23a66') + gumdrop(925, 155, 0.9, '#ffd34d', '#c9840f') + gumdrop(30, 330, 0.8, '#9ff0c8', '#3a9a6a') +
  glints([[170, 140, 1.2], [470, 70, 1], [690, 200, 0.9], [830, 60, 1.1], [300, 330, 0.8], [960, 300, 1], [610, 380, 0.8], [40, 120, 0.9]]);
const DECOR2_PT =
  tree(470, 600, 1.05) + citrus(95, 560, 1.05, 15) + citrus(505, 300, 0.9, -15, true) + kiwi(85, 200, 1.05) + cherries(530, 750, 1.1) + cherries(330, 960, 0.95) +
  leaf(80, 420, 1, -20) + leaf(520, 990, 0.9, 200, '#7ac84a') + leaf(320, 380, 0.8, 30, '#7ac84a') + leaf(35, 880, 0.9, -40) + gumdrop(560, 420, 0.95, '#ff8fb3', '#c23a66') + gumdrop(80, 980, 0.85, '#ffd34d', '#c9840f') + gumdrop(310, 245, 0.75, '#9ff0c8', '#3a9a6a') +
  glints([[120, 700, 1.1], [540, 180, 1], [300, 520, 0.9], [560, 860, 1], [60, 300, 0.9], [330, 700, 0.8], [520, 540, 0.8]]);

// ───────── Mundo 3 · Lago de Chocolate: um rio de chocolate com rosquinhas boiando ─────────
const MAP3_LS: [number, number][] = [[95, 300], [250, 175], [430, 290], [600, 175], [760, 300], [905, 190]];
const MAP3_PT: [number, number][] = [[150, 890], [420, 760], [190, 610], [430, 460], [190, 320], [400, 160]];
function riverSVG(cls: string, w: number, h: number, nodes: [number, number][], decor: string): string {
  const id = `rv${++svgUid}`;
  const d = smooth([ext(nodes[0], nodes[1], 0.55), ...nodes, ext(nodes[nodes.length - 1], nodes[nodes.length - 2], 0.45)]);
  const P = (stroke: string, width: number, extra = '', cap = 'round') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="${cap}" stroke-linejoin="round" ${extra}/>`;
  return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a5a34"/><stop offset=".5" stop-color="#7a4022"/><stop offset="1" stop-color="#5a2c16"/></linearGradient></defs>
    ${decor}
    ${P('rgba(40,12,8,.35)', 96, 'transform="translate(0 12)"')}
    ${P('#f6d8b0', 96)}
    ${P('#d8a46a', 88)}
    ${P(`url(#${id}g)`, 76)}
    ${P('#b8784a', 6, 'stroke-dasharray="40 70" opacity=".55" transform="translate(0 -14)"', 'round')}
    ${P('#f2c49a', 4, 'stroke-dasharray="18 90" stroke-dashoffset="-30" opacity=".6" transform="translate(0 10)"', 'round')}
    ${P('#ff8ab8', 14, 'stroke-dasharray="0 130" stroke-dashoffset="-65"')}
    ${P('#7a4022', 6, 'stroke-dasharray="0 130" stroke-dashoffset="-65"')}
  </svg>`;
}
/** pedra de marshmallow */
const mallow = (x: number, y: number, s: number, c = '#fff6fa') => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cy="16" rx="24" ry="6" fill="rgba(40,12,8,.25)"/><rect x="-20" y="-14" width="40" height="28" rx="12" fill="${c}" stroke="rgba(120,60,60,.35)" stroke-width="2"/><ellipse cy="-9" rx="17" ry="5" fill="#fff" opacity=".8"/></g>`;
/** vitória-régia de biscoito de menta com florzinha */
const pad = (x: number, y: number, s: number, flower = true) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0L30 -8A31 18 0 1 1 30 8z" fill="#9ae0b0" stroke="#3a9a6a" stroke-width="2.4"/>${flower ? '<g transform="translate(-6 -4)">' + [0, 72, 144, 216, 288].map((a) => `<ellipse rx="7" ry="4" transform="rotate(${a}) translate(6 0)" fill="#ff9ac8" stroke="#c23a7a" stroke-width="1.2"/>`).join('') + '<circle r="3.6" fill="#ffd34d"/></g>' : ''}</g>`;
/** taboa de chocolate */
const reed = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})" stroke-linecap="round"><path d="M0 0C2 -20 -4 -40 -2 -62M8 0C10 -16 14 -30 16 -48M-8 0C-10 -14 -14 -26 -18 -38" stroke="#5aa83a" stroke-width="3.4" fill="none"/><rect x="-6" y="-80" width="8" height="22" rx="4" fill="#5a2c16"/><rect x="12" y="-64" width="7" height="18" rx="3.5" fill="#6a361c" transform="rotate(14 15 -55)"/></g>`;
/** pirulito na margem */
const lolly3 = (x: number, y: number, s: number, c: string) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-2.5" y="-6" width="5" height="46" rx="2.5" fill="#fff6ee" stroke="rgba(90,42,30,.3)"/><circle cy="-24" r="20" fill="${c}" stroke="rgba(90,30,30,.35)" stroke-width="2"/><path d="M0 -24m-12 0a12 12 0 1 0 12 -12a8 8 0 1 1 -6 8" stroke="#fff" stroke-width="3.2" fill="none" opacity=".85"/></g>`;
/** barquinho de biscoito com vela de wafer (o Capitão!) */
const cookieBoat = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M2 -46v40" stroke="#e8263f" stroke-width="4"/><path d="M5 -44l26 30H5z" fill="#f4d49a" stroke="#a8743a" stroke-width="2"/><path d="M-34 -6h70l-10 18h-50z" fill="#e0a860" stroke="#8a5028" stroke-width="2.4" stroke-linejoin="round"/>${[-18, -4, 10, 24].map((cx) => `<circle cx="${cx}" cy="3" r="2" fill="#8a5028"/>`).join('')}<path d="M-38 16c6 -4 12 -4 18 0s12 4 18 0 12 -4 18 0 12 4 18 0" stroke="#fff0e0" stroke-width="2.4" fill="none" opacity=".7"/></g>`;
const bubbles = (pts: [number, number, number][]) => pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#8a4a28" stroke="#c8885a" stroke-width="1.4"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.3}" fill="#f2c49a" opacity=".8"/>`).join('');
const DECOR3_LS =
  mallow(60, 440, 1.1) + mallow(330, 420, 0.9, '#ffd0e0') + mallow(960, 380, 1, '#d8f0ff') + pad(520, 410, 1.1) + pad(160, 120, 0.9, false) + pad(820, 440, 0.95) + pad(700, 80, 0.8) +
  reed(30, 250, 1) + reed(980, 120, 0.9) + reed(560, 120, 0.8) + lolly3(360, 90, 1, '#ff8ab8') + lolly3(820, 110, 0.9, '#8fd8ff') + lolly3(470, 470, 0.8, '#ffd34d') +
  cookieBoat(975, 285, 0.9) + bubbles([[230, 380, 6], [640, 300, 5], [880, 360, 7], [120, 200, 5], [700, 210, 4]]);
const DECOR3_PT =
  mallow(60, 980, 1) + mallow(530, 620, 0.9, '#ffd0e0') + mallow(70, 450, 0.85, '#d8f0ff') + pad(520, 880, 1.05) + pad(80, 720, 0.9, false) + pad(520, 300, 0.9) +
  reed(560, 520, 0.9) + reed(30, 230, 0.9) + lolly3(300, 980, 0.9, '#ff8ab8') + lolly3(560, 180, 0.8, '#ffd34d') + lolly3(70, 560, 0.75, '#8fd8ff') +
  cookieBoat(470, 70, 0.9) + bubbles([[300, 700, 6], [90, 860, 5], [330, 400, 5], [540, 760, 4], [250, 230, 5]]);

// ───────── Mundo 4 · Bosque de Algodão-Doce: uma trilha de nuvem no céu estrelado ─────────
const MAP4_LS: [number, number][] = [[100, 380], [255, 250], [420, 330], [590, 205], [745, 300], [900, 170]];
const MAP4_PT: [number, number][] = [[420, 900], [170, 760], [400, 610], [180, 460], [410, 320], [210, 165]];
function cloudSVG(cls: string, w: number, h: number, nodes: [number, number][], decor: string): string {
  const d = smooth([ext(nodes[0], nodes[1], 0.55), ...nodes, ext(nodes[nodes.length - 1], nodes[nodes.length - 2], 0.45)]);
  const P = (stroke: string, width: number, extra = '', cap = 'round') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="${cap}" stroke-linejoin="round" ${extra}/>`;
  return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    ${decor}
    ${P('rgba(10,6,30,.4)', 100, 'transform="translate(0 12)"')}
    ${P('#cfc4f4', 98, 'stroke-dasharray="1 24"')}
    ${P('#d8d0f8', 86)}
    ${P('#eae4ff', 70)}
    ${P('#fff', 16, 'stroke-dasharray="0 34" opacity=".8"')}
    ${P('#ffe27a', 7, 'stroke-dasharray="0 68" stroke-dashoffset="-34"')}
  </svg>`;
}
const starP = (x: number, y: number, r: number, c = '#ffe27a') => { const pts = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i / 10) * Math.PI * 2, rr = i % 2 ? r * 0.45 : r; return `${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)}`; }).join(' '); return `<polygon points="${pts}" fill="${c}" stroke="#c9840f" stroke-width="1.2" stroke-linejoin="round"/>`; };
const twinkles = (pts: [number, number, number][]) => pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff6d8" opacity=".85"/>`).join('');
const moonSVG = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="46" fill="#fff6c8" opacity=".25"/><circle r="34" fill="#fff4c8" stroke="#d8c07a" stroke-width="2"/><circle cx="-10" cy="-8" r="6" fill="#f0dc98"/><circle cx="12" cy="10" r="8" fill="#f0dc98"/><path d="M-14 4a6 6 0 0 0 10 0M6 4a6 6 0 0 0 10 0" stroke="#a8884a" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>`;
const ccTree = (x: number, y: number, s: number, c: string) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-4" y="-10" width="8" height="54" rx="4" fill="#fff6f0" stroke="#e8508a" stroke-width="2"/>${[[-20, -24, 22], [16, -28, 22], [0, -46, 26], [-8, -10, 18], [12, -8, 18]].map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}" stroke="rgba(60,30,90,.35)" stroke-width="2"/>`).join('')}<circle cx="-6" cy="-52" r="7" fill="#fff" opacity=".45"/></g>`;
const mush = (x: number, y: number, s: number, c: string) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-6" y="-4" width="12" height="18" rx="5" fill="#fff6f0"/><path d="M-20 -2a20 16 0 0 1 40 0z" fill="${c}" stroke="rgba(60,20,60,.4)" stroke-width="2"/><circle cx="-8" cy="-10" r="3" fill="#fff"/><circle cx="6" cy="-12" r="2.4" fill="#fff"/></g>`;
const candleSVG = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><circle cy="-34" r="18" fill="#ffd36b" opacity=".25"/><path d="M0 -44c6 7 6 12 0 16-6-4-6-9 0-16z" fill="#ffb84a" stroke="#d8641a" stroke-width="1.5"/><rect x="-7" y="-26" width="14" height="34" rx="4" fill="#ff9ac8" stroke="#c23a7a" stroke-width="1.6"/><path d="M-7 -16l14-6M-7 -4l14-6" stroke="#fff" stroke-width="2.4"/></g>`;
const DECOR4_LS =
  moonSVG(880, 70, 1.1) + ccTree(60, 200, 1, '#ff9ac8') + ccTree(330, 450, 0.9, '#c8a0ff') + ccTree(700, 450, 1, '#9ad0ff') + ccTree(980, 380, 0.85, '#ffb8e0') +
  mush(180, 470, 1, '#ff8ab8') + mush(520, 120, 0.9, '#9ad0ff') + mush(820, 420, 0.8, '#c8a0ff') + candleSVG(380, 150, 1) + candleSVG(640, 440, 0.9) +
  starP(150, 90, 14) + starP(480, 60, 10) + starP(700, 110, 12) + starP(30, 420, 9) + twinkles([[260, 70, 2.4], [420, 40, 2], [560, 90, 2.6], [760, 40, 2], [960, 230, 2.4], [300, 120, 1.8], [620, 60, 1.8]]);
const DECOR4_PT =
  moonSVG(500, 90, 1) + ccTree(530, 560, 0.95, '#ff9ac8') + ccTree(60, 620, 0.9, '#c8a0ff') + ccTree(560, 260, 0.85, '#9ad0ff') + ccTree(70, 300, 0.9, '#ffb8e0') +
  mush(300, 990, 0.9, '#ff8ab8') + mush(540, 780, 0.85, '#9ad0ff') + mush(60, 880, 0.8, '#c8a0ff') + candleSVG(300, 470, 0.9) + candleSVG(540, 420, 0.8) +
  starP(90, 120, 13) + starP(330, 60, 10) + starP(560, 960, 11) + twinkles([[200, 60, 2.4], [420, 200, 2], [120, 420, 2.6], [560, 650, 2], [320, 840, 2.4], [80, 1000, 1.8]]);

// ── Mundo 5 · Picos de Sorvete ──
const MAP5_LS: [number, number][] = [[95, 420], [250, 320], [400, 390], [560, 270], [720, 330], [890, 190]];
const MAP5_PT: [number, number][] = [[200, 950], [420, 800], [190, 650], [410, 500], [200, 350], [380, 170]];
function snowSVG(cls: string, w: number, h: number, nodes: [number, number][], decor: string): string {
  const d = smooth([ext(nodes[0], nodes[1], 0.55), ...nodes, ext(nodes[nodes.length - 1], nodes[nodes.length - 2], 0.45)]);
  const P = (stroke: string, width: number, extra = '', cap = 'round') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="${cap}" stroke-linejoin="round" ${extra}/>`;
  return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    ${decor}
    ${P('rgba(40,70,120,.25)', 100, 'transform="translate(0 12)"')}
    ${P('#a8d4f4', 98)}
    ${P('#dff1ff', 84)}
    ${P('#fff', 64)}
    ${P('#b8e0ff', 6, 'stroke-dasharray="26 18" opacity=".9"')}
    ${P('#ff9ac0', 6, 'stroke-dasharray="0 44" stroke-dashoffset="-22"')}
  </svg>`;
}
/** montanha de bolas de sorvete com cobertura e cereja */
const scoopMtn = (x: number, y: number, s: number, cols: string[]) => `<g transform="translate(${x} ${y}) scale(${s})">${cols.map((c, i) => `<ellipse cx="${(i % 2 ? 6 : -6)}" cy="${-i * 34}" rx="${58 - i * 12}" ry="${40 - i * 7}" fill="${c}" stroke="rgba(90,60,90,.3)" stroke-width="3"/>`).join('')}<path d="M${-30 + cols.length * 6} ${-cols.length * 34 + 12}q${30 - cols.length * 6} -26 ${60 - cols.length * 12} 0q-8 14 -14 4q-6 16 -14 2q-8 14 -14 0z" fill="#5a2c16"/><circle cy="${-cols.length * 34 - 16}" r="9" fill="#e8213f" stroke="#a8102a" stroke-width="2"/><circle cx="-3" cy="${-cols.length * 34 - 19}" r="2.6" fill="#fff" opacity=".7"/></g>`;
const conePine = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})">${[0, 1, 2].map((k) => `<path d="M${-30 + k * 7} ${-k * 26}L0 ${-46 - k * 26}L${30 - k * 7} ${-k * 26}z" fill="#dca05a" stroke="#a8703a" stroke-width="2.4" stroke-linejoin="round"/><path d="M${-14 + k * 3} ${-24 - k * 26}L0 ${-46 - k * 26}L${14 - k * 3} ${-24 - k * 26}q-7 6-14 0q-7 6-14 0z" fill="#fff"/>`).join('')}<circle cy="-102" r="6" fill="#e8213f"/></g>`;
const snowman = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-16" y="-30" width="32" height="30" rx="10" fill="#fffaf4" stroke="#c8c0d8" stroke-width="2.4"/><rect x="-12" y="-54" width="24" height="24" rx="8" fill="#fffaf4" stroke="#c8c0d8" stroke-width="2.4"/><circle cx="-5" cy="-44" r="2" fill="#2a1a12"/><circle cx="5" cy="-44" r="2" fill="#2a1a12"/><path d="M0 -40l9 2-9 2z" fill="#ff8a2a"/><path d="M-14 -30h28" stroke="#ff5a8a" stroke-width="5" stroke-linecap="round"/></g>`;
const flakes = (pts: [number, number, number][]) => pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".9"/>`).join('');
const DECOR5_LS =
  scoopMtn(160, 200, 1.1, ['#ffb8d0', '#fff0d8', '#b8805a']) + scoopMtn(500, 150, 0.9, ['#b8f0d0', '#ffb8d0']) + scoopMtn(860, 420, 1, ['#fff0d8', '#c8b8ff', '#ffb8d0']) +
  conePine(50, 300, 0.9) + conePine(330, 480, 0.8) + conePine(640, 470, 0.85) + conePine(1000, 300, 0.9) + conePine(700, 120, 0.7) +
  snowman(470, 470, 1) + snowman(810, 110, 0.8) +
  flakes([[300, 60, 3], [620, 40, 2.6], [740, 220, 3], [80, 120, 2.4], [960, 90, 3], [420, 250, 2.2], [210, 420, 2.6], [560, 380, 2.2]]);
const DECOR5_PT =
  scoopMtn(120, 260, 1, ['#ffb8d0', '#fff0d8', '#b8805a']) + scoopMtn(500, 620, 0.9, ['#b8f0d0', '#ffb8d0']) + scoopMtn(120, 1000, 0.8, ['#fff0d8', '#c8b8ff']) +
  conePine(560, 300, 0.85) + conePine(60, 560, 0.8) + conePine(560, 980, 0.8) + conePine(300, 420, 0.6) +
  snowman(520, 450, 0.9) + snowman(80, 820, 0.85) +
  flakes([[200, 80, 3], [460, 60, 2.6], [320, 260, 2.4], [80, 420, 2.8], [540, 760, 2.4], [300, 900, 2.6], [460, 1040, 2.2]]);

// ── Mundo 6 · Vulcão de Caramelo ──
const MAP6_LS: [number, number][] = [[100, 410], [255, 300], [410, 380], [575, 260], [735, 340], [895, 205]];
const MAP6_PT: [number, number][] = [[400, 950], [180, 800], [400, 650], [180, 500], [400, 350], [220, 190]];
function lavaSVG(cls: string, w: number, h: number, nodes: [number, number][], decor: string): string {
  const d = smooth([ext(nodes[0], nodes[1], 0.55), ...nodes, ext(nodes[nodes.length - 1], nodes[nodes.length - 2], 0.45)]);
  const P = (stroke: string, width: number, extra = '', cap = 'round') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="${cap}" stroke-linejoin="round" ${extra}/>`;
  return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    ${decor}
    ${P('rgba(40,10,0,.35)', 100, 'transform="translate(0 12)"')}
    ${P('#8a4a1a', 98)}
    ${P('#d8902a', 84)}
    ${P('#f4b44a', 66)}
    ${P('#fff0b0', 8, 'stroke-dasharray="2 30" opacity=".85"')}
    ${P('#e8862a', 10, 'stroke-dasharray="0 52" stroke-dashoffset="-26"')}
  </svg>`;
}
const volcanoSVG = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-120 60L-40 -70h80L120 60z" fill="#7a3a1a" stroke="#4a1a08" stroke-width="4" stroke-linejoin="round"/><path d="M-40 -70h80l-10 22c-10 10-20-4-30 6-10-10-20 4-30-6z" fill="#ffb84a"/>${[[-30, -48, 60], [8, -48, 90], [26, -48, 50]].map(([x0, y0, l]) => `<path d="M${x0} ${y0}q${-4} ${l / 2} ${2} ${l}" stroke="#ff9a2a" stroke-width="9" stroke-linecap="round" fill="none"/>`).join('')}<ellipse cx="0" cy="-74" rx="44" ry="8" fill="#ffd36b" opacity=".9"/>${[[-14, -110, 14], [10, -138, 18], [-6, -170, 22]].map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#c8a8a0" opacity=".55"/>`).join('')}<circle cx="24" cy="-100" r="8" fill="#ffb84a"/><circle cx="-26" cy="-92" r="6" fill="#ff8a2a"/></g>`;
const marshShroom = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-8" y="-6" width="16" height="22" rx="6" fill="#fff4ea" stroke="#d8b8a0" stroke-width="2"/><rect x="-26" y="-22" width="52" height="20" rx="9" fill="#d8a060" stroke="#8a5a2a" stroke-width="2.4"/><ellipse cx="-8" cy="-16" rx="7" ry="3" fill="#fff" opacity=".45"/></g>`;
const chocRock = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-30 14l-6-22 18-16 26 4 14 20-10 16z" fill="#4a2414" stroke="#2a1008" stroke-width="3" stroke-linejoin="round"/><path d="M-16 -14l10 4" stroke="#8a5a3a" stroke-width="3" stroke-linecap="round"/></g>`;
const emberDots = (pts: [number, number, number][]) => pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffb84a" opacity=".9"/>`).join('');
const DECOR6_LS =
  volcanoSVG(760, 140, 1.1) + chocRock(70, 230, 1.2) + chocRock(470, 480, 1) + chocRock(980, 420, 1.1) + marshShroom(180, 480, 1.1) + marshShroom(640, 470, 1) + marshShroom(330, 120, 0.9) + marshShroom(1000, 300, 0.9) +
  emberDots([[260, 60, 3], [420, 200, 2.4], [560, 70, 3], [900, 60, 2.6], [120, 120, 2.2], [700, 300, 2.4], [980, 200, 2]]);
const DECOR6_PT =
  volcanoSVG(320, 150, 0.9) + chocRock(80, 330, 1) + chocRock(540, 560, 1) + chocRock(80, 1000, 1) + marshShroom(540, 820, 1) + marshShroom(70, 650, 0.9) + marshShroom(540, 300, 0.9) +
  emberDots([[120, 80, 3], [520, 90, 2.6], [300, 420, 2.4], [80, 470, 2.6], [540, 700, 2.2], [300, 880, 2.4], [480, 1040, 2.2]]);

// ── Mundo 7 · Vila dos Biscoitos ──
const MAP7_LS: [number, number][] = [[100, 400], [250, 300], [405, 390], [565, 280], [725, 360], [890, 220]];
const MAP7_PT: [number, number][] = [[210, 950], [420, 810], [200, 660], [410, 510], [200, 360], [390, 190]];
function cookieSVG(cls: string, w: number, h: number, nodes: [number, number][], decor: string): string {
  const d = smooth([ext(nodes[0], nodes[1], 0.55), ...nodes, ext(nodes[nodes.length - 1], nodes[nodes.length - 2], 0.45)]);
  const P = (stroke: string, width: number, extra = '', cap = 'round') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="${cap}" stroke-linejoin="round" ${extra}/>`;
  return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    ${decor}
    ${P('rgba(60,40,10,.25)', 100, 'transform="translate(0 12)"')}
    ${P('#a8703a', 98)}
    ${P('#e8b870', 86)}
    ${P('#c88a4a', 44, 'stroke-dasharray="40 46"', 'butt')}
    ${P('#fff4dc', 6, 'stroke-dasharray="0 22" opacity=".9"')}
  </svg>`;
}
const gingerHouse = (x: number, y: number, s: number, roof: string) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-40" y="-40" width="80" height="60" rx="6" fill="#c8803a" stroke="#7a4a1a" stroke-width="3"/><path d="M-52 -36L0 -86l52 50z" fill="${roof}" stroke="#7a4a1a" stroke-width="3" stroke-linejoin="round"/>${[-36, -24, -12, 0, 12, 24, 36].map((dx) => `<circle cx="${dx}" cy="-36" r="5" fill="#fff"/>`).join('')}<rect x="-10" y="-8" width="20" height="28" rx="8" fill="#7a4a1a"/><rect x="-32" y="-26" width="14" height="14" rx="3" fill="#fff4c0"/><rect x="18" y="-26" width="14" height="14" rx="3" fill="#fff4c0"/>${['#ff4f8a', '#4fc8ff', '#ffd84d', '#8fe388'].map((c, i) => `<circle cx="${-30 + i * 20}" cy="14" r="4" fill="${c}"/>`).join('')}</g>`;
const lollyTree = (x: number, y: number, s: number, c: string) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-3" y="-10" width="6" height="56" rx="3" fill="#fff4ea" stroke="#d8c0a8" stroke-width="2"/><circle cy="-30" r="28" fill="${c}" stroke="rgba(60,20,40,.35)" stroke-width="3"/><circle cy="-30" r="18" fill="none" stroke="#fff" stroke-width="4"/><circle cy="-30" r="8" fill="none" stroke="#fff" stroke-width="4"/></g>`;
const caneLamp = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 40V-30a14 14 0 0 1 28 0" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M0 40V-30a14 14 0 0 1 28 0" fill="none" stroke="#e8203a" stroke-width="9" stroke-dasharray="7 7" stroke-linecap="round"/><circle cx="28" cy="-22" r="8" fill="#fff0a0"/></g>`;
const DECOR7_LS =
  gingerHouse(160, 170, 1, '#ffffff') + gingerHouse(520, 130, 0.9, '#ffc8dc') + gingerHouse(960, 420, 0.95, '#c8f0ff') + gingerHouse(640, 470, 0.8, '#fff0a0') +
  lollyTree(60, 250, 1, '#ff6f9a') + lollyTree(340, 480, 0.9, '#8fe388') + lollyTree(780, 120, 0.9, '#b48cff') + lollyTree(1010, 230, 0.8, '#ffd84d') +
  caneLamp(460, 450, 1) + caneLamp(840, 470, 0.9) + caneLamp(320, 110, 0.9);
const DECOR7_PT =
  gingerHouse(110, 260, 0.9, '#ffffff') + gingerHouse(510, 600, 0.85, '#ffc8dc') + gingerHouse(110, 1000, 0.8, '#c8f0ff') +
  lollyTree(540, 280, 0.9, '#ff6f9a') + lollyTree(60, 560, 0.85, '#8fe388') + lollyTree(540, 980, 0.8, '#b48cff') +
  caneLamp(320, 420, 0.9) + caneLamp(80, 760, 0.85) + caneLamp(530, 760, 0.85);

// ── Mundo 8 · Formigueiro Real ──
const MAP8_LS: [number, number][] = [[100, 300], [255, 400], [410, 290], [570, 390], [730, 280], [895, 210]];
const MAP8_PT: [number, number][] = [[400, 960], [190, 820], [400, 670], [190, 520], [400, 370], [300, 190]];
function tunnelSVG(cls: string, w: number, h: number, nodes: [number, number][], decor: string): string {
  const d = smooth([ext(nodes[0], nodes[1], 0.55), ...nodes, ext(nodes[nodes.length - 1], nodes[nodes.length - 2], 0.45)]);
  const P = (stroke: string, width: number, extra = '', cap = 'round') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="${cap}" stroke-linejoin="round" ${extra}/>`;
  return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    ${decor}
    ${P('rgba(20,8,0,.45)', 108, 'transform="translate(0 12)"')}
    ${P('#3a200e', 106)}
    ${P('#7a4a26', 90)}
    ${P('#a8703e', 70)}
    ${P('#c8904e', 8, 'stroke-dasharray="3 24" opacity=".8"')}
    ${P('#e8203a', 10, 'stroke-dasharray="0 56" stroke-dashoffset="-28"')}
    ${P('#ffd84d', 5, 'stroke-dasharray="0 56" stroke-dashoffset="-28"')}
  </svg>`;
}
/** cogumelo que brilha (lampião do formigueiro) */
const glowShroom = (x: number, y: number, s: number, c: string) => `<g transform="translate(${x} ${y}) scale(${s})"><circle cy="-22" r="40" fill="${c}" opacity=".18"/><rect x="-6" y="-14" width="12" height="30" rx="5" fill="#f4e4c8" stroke="#a88a60" stroke-width="2"/><path d="M-28 -12q0-30 28-30t28 30z" fill="${c}" stroke="rgba(40,20,0,.4)" stroke-width="2.4"/><circle cx="-10" cy="-24" r="4" fill="#fff" opacity=".8"/><circle cx="8" cy="-30" r="3" fill="#fff" opacity=".7"/><circle cx="14" cy="-18" r="2.6" fill="#fff" opacity=".7"/></g>`;
/** pote de mel guardado na despensa da Rainha */
const honeyJar = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-22" y="-34" width="44" height="46" rx="14" fill="#ffb02a" stroke="#8a4a0a" stroke-width="3"/><rect x="-24" y="-42" width="48" height="12" rx="5" fill="#e8203a" stroke="#8a1020" stroke-width="2.4"/><path d="M-14 -24q4 12 0 22" stroke="#fff4c0" stroke-width="5" stroke-linecap="round" fill="none" opacity=".7"/><path d="M10 -30v16" stroke="#ffd84d" stroke-width="6" stroke-linecap="round"/></g>`;
/** estandarte real pendurado na parede de terra */
const banner = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-26" y="-58" width="52" height="5" rx="2.5" fill="#ffd84d"/><path d="M-20 -54h40v58l-20-12-20 12z" fill="#c8204a" stroke="#6a0a20" stroke-width="2.4" stroke-linejoin="round"/><path d="M-10 -30l4-10 6 7 6-7 4 10z" fill="#ffd84d"/><circle cy="-14" r="5" fill="#fff" opacity=".85"/></g>`;
const rootCurl = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0q30 20 10 50t20 50" fill="none" stroke="#5a3418" stroke-width="7" stroke-linecap="round"/><path d="M10 50q-20 6-28 26" fill="none" stroke="#5a3418" stroke-width="4" stroke-linecap="round"/></g>`;
const glints8 = (pts: [number, number, number][]) => pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffe8a0" opacity=".85"/>`).join('');
const DECOR8_LS =
  rootCurl(240, 0, 1) + rootCurl(660, 0, 0.9) + rootCurl(980, 10, 0.8) +
  banner(470, 150, 1.1) + banner(820, 470, 1) + banner(110, 470, 0.9) +
  glowShroom(60, 200, 1.1, '#8fe3c8') + glowShroom(330, 500, 1, '#c8a8ff') + glowShroom(640, 170, 0.9, '#ffb8d0') + glowShroom(1010, 340, 1, '#8fe3c8') +
  honeyJar(330, 210, 0.9) + honeyJar(990, 470, 0.85) + honeyJar(700, 470, 0.8) +
  glints8([[160, 120, 2.6], [420, 60, 2.2], [560, 260, 2.4], [880, 110, 2.6], [760, 360, 2], [240, 300, 2.2], [940, 260, 2.4]]);
const DECOR8_PT =
  rootCurl(80, 0, 1) + rootCurl(480, 0, 0.9) +
  banner(120, 300, 1) + banner(520, 600, 0.95) + banner(110, 1000, 0.9) +
  glowShroom(540, 290, 1, '#8fe3c8') + glowShroom(70, 600, 0.95, '#c8a8ff') + glowShroom(540, 900, 0.9, '#ffb8d0') + glowShroom(300, 470, 0.7, '#ffd36b') +
  honeyJar(530, 760, 0.85) + honeyJar(80, 780, 0.8) + honeyJar(530, 1060, 0.8) +
  glints8([[200, 120, 2.6], [460, 180, 2.2], [300, 600, 2.4], [80, 450, 2.6], [520, 460, 2.2], [300, 900, 2.4], [460, 1040, 2.2]]);

// ── Mundo Secreto I · Fábrica de Chiclete ──
const MAP21_LS: [number, number][] = [[100, 400], [255, 300], [410, 390], [570, 290], [730, 380], [895, 230]];
const MAP21_PT: [number, number][] = [[200, 960], [410, 820], [200, 670], [410, 520], [200, 370], [330, 190]];
function beltSVG(cls: string, w: number, h: number, nodes: [number, number][], decor: string): string {
  const d = smooth([ext(nodes[0], nodes[1], 0.55), ...nodes, ext(nodes[nodes.length - 1], nodes[nodes.length - 2], 0.45)]);
  const P = (stroke: string, width: number, extra = '', cap = 'round') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="${cap}" stroke-linejoin="round" ${extra}/>`;
  return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    ${decor}
    ${P('rgba(60,20,60,.3)', 104, 'transform="translate(0 12)"')}
    ${P('#ffd820', 102)}
    ${P('#3a2a4a', 90)}
    ${P('#6e4a80', 74)}
    ${P('#ff8ac8', 74, 'stroke-dasharray="6 30"', 'butt')}
    ${P('#c8b8d8', 6, 'stroke-dasharray="0 36" stroke-dashoffset="-18" opacity=".8"')}
  </svg>`;
}
const gumMachine = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-26" y="-8" width="52" height="42" rx="10" fill="#e8203a" stroke="#8a0a1a" stroke-width="3"/><rect x="-8" y="6" width="16" height="10" rx="3" fill="#d0d0d8"/><circle cy="-40" r="38" fill="#fff" fill-opacity=".45" stroke="#c8c8d8" stroke-width="3"/>${[[-16, -30, '#ff4f8a'], [8, -44, '#ffd84d'], [-4, -22, '#4fc8ff'], [18, -24, '#8fe388'], [-14, -52, '#ff9a3a'], [4, -62, '#c88aff'], [-24, -40, '#ff4f8a'], [22, -46, '#4fc8ff'], [0, -38, '#ffd84d']].map(([cx, cy, c]) => `<circle cx="${cx}" cy="${cy}" r="9" fill="${c}"/>`).join('')}<ellipse cx="-14" cy="-58" rx="8" ry="5" fill="#fff" opacity=".8"/><rect x="-14" y="-82" width="28" height="8" rx="3" fill="#e8203a"/></g>`;
const gearSVG = (x: number, y: number, r: number, c: string) => `<g transform="translate(${x} ${y})"><g class="gear-spin">${Array.from({ length: 10 }, (_, i) => `<rect x="${-r * 0.16}" y="${-r - r * 0.18}" width="${r * 0.32}" height="${r * 0.36}" rx="3" fill="${c}" transform="rotate(${i * 36})"/>`).join('')}<circle r="${r}" fill="${c}"/><circle r="${r * 0.35}" fill="rgba(255,255,255,.7)"/></g></g>`;
const gumBox = (x: number, y: number, s: number, c: string) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-26" y="-22" width="52" height="40" rx="5" fill="${c}" stroke="rgba(80,40,80,.35)" stroke-width="3"/><rect x="-26" y="-8" width="52" height="8" fill="#e8203a" opacity=".8"/><circle cx="0" cy="8" r="7" fill="#fff" opacity=".8"/></g>`;
const bubbles21 = (pts: [number, number, number][]) => pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ff9ad8" fill-opacity=".35" stroke="#fff" stroke-opacity=".6" stroke-width="2"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.2}" fill="#fff" opacity=".7"/>`).join('');
const DECOR21_LS =
  gumMachine(120, 230, 1.1) + gumMachine(980, 440, 1.0) + gumMachine(640, 160, 0.9) +
  gearSVG(330, 120, 34, '#ffd84d') + gearSVG(385, 160, 20, '#4fc8ff') + gearSVG(860, 110, 30, '#8fe388') + gearSVG(470, 470, 26, '#c88aff') +
  gumBox(250, 480, 1.1, '#c8e8ff') + gumBox(800, 470, 1, '#fff0b0') + gumBox(1010, 260, 0.9, '#ffc8e0') +
  bubbles21([[200, 70, 14], [540, 60, 18], [740, 220, 10], [60, 400, 12], [960, 120, 16], [420, 260, 9], [600, 480, 12]]);
const DECOR21_PT =
  gumMachine(530, 280, 1.0) + gumMachine(70, 620, 0.9) + gumMachine(530, 920, 0.9) +
  gearSVG(90, 280, 30, '#ffd84d') + gearSVG(140, 320, 18, '#4fc8ff') + gearSVG(520, 620, 26, '#8fe388') + gearSVG(80, 1000, 24, '#c88aff') +
  gumBox(310, 440, 0.9, '#c8e8ff') + gumBox(300, 1040, 0.9, '#fff0b0') +
  bubbles21([[200, 90, 14], [460, 140, 18], [300, 560, 10], [60, 460, 12], [540, 760, 14], [300, 860, 9], [460, 1060, 12]]);

// ── Mundo Secreto II · Caverna de Rapadura ──
const MAP51_LS: [number, number][] = [[100, 300], [255, 400], [410, 300], [570, 400], [730, 300], [895, 240]];
const MAP51_PT: [number, number][] = [[400, 960], [190, 820], [400, 670], [190, 520], [400, 370], [300, 190]];
function mineSVG(cls: string, w: number, h: number, nodes: [number, number][], decor: string): string {
  const d = smooth([ext(nodes[0], nodes[1], 0.55), ...nodes, ext(nodes[nodes.length - 1], nodes[nodes.length - 2], 0.45)]);
  const P = (stroke: string, width: number, extra = '', cap = 'round') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="${cap}" stroke-linejoin="round" ${extra}/>`;
  return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    ${decor}
    ${P('rgba(20,8,0,.45)', 104, 'transform="translate(0 12)"')}
    ${P('#4a2a12', 102)}
    ${P('#8a5a2a', 88)}
    ${P('#6a3a18', 66, 'stroke-dasharray="14 18"', 'butt')}
    ${P('#c8c8d0', 7, 'transform="translate(0 -18)"')}
    ${P('#c8c8d0', 7, 'transform="translate(0 18)"')}
  </svg>`;
}
const stalactite = (x: number, s: number) => `<path d="M${x - 22 * s} 0L${x} ${120 * s}L${x + 22 * s} 0z" fill="#a8642a" stroke="#6a3a14" stroke-width="3" stroke-linejoin="round"/><path d="M${x - 8 * s} 0L${x} ${70 * s}L${x + 4 * s} 0z" fill="#d8904a" opacity=".6"/>`;
const crystal = (x: number, y: number, s: number, c: string) => `<g transform="translate(${x} ${y}) scale(${s})"><circle cy="-20" r="36" fill="${c}" opacity=".2"/>${[[-12, 0, -0.3], [0, -6, 0], [12, 0, 0.3]].map(([dx, dy, a]) => `<path d="M${dx} ${dy}l-9 -6 9 -40 9 40z" fill="${c}" stroke="rgba(255,255,255,.7)" stroke-width="2" stroke-linejoin="round" transform="rotate(${(a as number) * 40} ${dx} ${dy})"/>`).join('')}</g>`;
const mineCart = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-34 -30h68l-8 32h-52z" fill="#6a6a74" stroke="#3a3a44" stroke-width="3" stroke-linejoin="round"/>${[[-20, -36], [0, -40], [18, -35], [-8, -46], [10, -48]].map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="10" fill="#a8642a" stroke="#6a3a14" stroke-width="2"/>`).join('')}<circle cx="-18" cy="6" r="8" fill="#3a3a44"/><circle cx="18" cy="6" r="8" fill="#3a3a44"/></g>`;
const lantern = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -60V-20" stroke="#5a3a1a" stroke-width="3"/><circle cy="0" r="26" fill="#ffd060" opacity=".25"/><rect x="-10" y="-18" width="20" height="28" rx="5" fill="#ffd36b" stroke="#5a4a3a" stroke-width="3"/><path d="M-12 -18h24M-12 10h24" stroke="#5a4a3a" stroke-width="3"/></g>`;
const DECOR51_LS =
  stalactite(60, 1) + stalactite(190, 0.7) + stalactite(330, 1.1) + stalactite(500, 0.8) + stalactite(640, 1.2) + stalactite(800, 0.7) + stalactite(960, 1) +
  crystal(150, 480, 1.1, '#ff8ac8') + crystal(640, 470, 0.8, '#8ac8ff') + crystal(1000, 400, 1, '#c8a8ff') + crystal(820, 520, 0.8, '#ff8ac8') +
  mineCart(330, 200, 1) + mineCart(700, 180, 0.9) + lantern(250, 120, 1) + lantern(880, 140, 1);
const DECOR51_PT =
  stalactite(60, 1) + stalactite(200, 0.8) + stalactite(360, 1.1) + stalactite(520, 0.8) +
  crystal(530, 300, 1, '#ff8ac8') + crystal(70, 600, 0.9, '#8ac8ff') + crystal(530, 900, 0.9, '#c8a8ff') + crystal(80, 1040, 0.8, '#ff8ac8') +
  mineCart(300, 450, 0.9) + mineCart(320, 1050, 0.8) + lantern(100, 280, 1) + lantern(520, 600, 1);

// ── Mundo Secreto III · O Banquete Proibido ──
const MAP81_LS: [number, number][] = [[100, 400], [255, 300], [410, 400], [570, 300], [730, 390], [895, 240]];
const MAP81_PT: [number, number][] = [[200, 960], [410, 820], [200, 670], [410, 520], [200, 370], [330, 190]];
function carpetSVG(cls: string, w: number, h: number, nodes: [number, number][], decor: string): string {
  const d = smooth([ext(nodes[0], nodes[1], 0.55), ...nodes, ext(nodes[nodes.length - 1], nodes[nodes.length - 2], 0.45)]);
  const P = (stroke: string, width: number, extra = '', cap = 'round') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="${cap}" stroke-linejoin="round" ${extra}/>`;
  return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    ${decor}
    ${P('rgba(30,0,40,.35)', 104, 'transform="translate(0 12)"')}
    ${P('#ffd040', 102)}
    ${P('#a81a4a', 88)}
    ${P('#d8306a', 64)}
    ${P('#ffd040', 5, 'stroke-dasharray="2 22" opacity=".9"')}
  </svg>`;
}
const chandelier = (x: number, s: number) => `<g transform="translate(${x} 0) scale(${s})"><path d="M0 0V40" stroke="#ffd040" stroke-width="3"/><ellipse cy="48" rx="40" ry="10" fill="none" stroke="#ffd040" stroke-width="5"/>${[-30, -15, 0, 15, 30].map((dx) => `<path d="M${dx} 52l-4 10 4 8 4-8z" fill="#e8f4ff" stroke="#8ab8ff" stroke-width="1.5"/><circle cx="${dx}" cy="40" r="5" fill="#fff4b0"/>`).join('')}<circle cy="48" r="44" fill="#fff4b0" opacity=".12"/></g>`;
const tierCake = (x: number, y: number, s: number, c: string) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-34" y="-20" width="68" height="20" rx="6" fill="${c}" stroke="rgba(120,40,80,.35)" stroke-width="3"/><rect x="-24" y="-38" width="48" height="18" rx="6" fill="#fff4f8" stroke="rgba(120,40,80,.35)" stroke-width="3"/><rect x="-14" y="-54" width="28" height="16" rx="5" fill="${c}" stroke="rgba(120,40,80,.35)" stroke-width="3"/><circle cy="-60" r="6" fill="#e8203a"/><path d="M-40 0h80" stroke="#d8d8e0" stroke-width="6" stroke-linecap="round"/></g>`;
const goblet = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-14 -40h28l-4 20a10 10 0 0 1-20 0z" fill="#ffd040" stroke="#a87a10" stroke-width="2"/><path d="M0 -10v18M-10 8h20" stroke="#a87a10" stroke-width="4" stroke-linecap="round"/><path d="M-10 -36h20l-2 10h-16z" fill="#c8204a" opacity=".8"/></g>`;
const sparks81 = (pts: [number, number, number][]) => pts.map(([x, y, r]) => `<path d="M${x} ${y - r * 2}L${x + r * 0.5} ${y - r * 0.5}L${x + r * 2} ${y}L${x + r * 0.5} ${y + r * 0.5}L${x} ${y + r * 2}L${x - r * 0.5} ${y + r * 0.5}L${x - r * 2} ${y}L${x - r * 0.5} ${y - r * 0.5}z" fill="#ffe8a0" opacity=".85"/>`).join('');
const DECOR81_LS =
  chandelier(180, 1) + chandelier(520, 1.2) + chandelier(860, 1) +
  tierCake(140, 520, 1, '#ffc8dc') + tierCake(640, 500, 0.9, '#c8e8ff') + tierCake(1000, 460, 0.9, '#fff0b0') +
  goblet(320, 500, 1) + goblet(800, 520, 0.9) + goblet(60, 260, 0.8) + goblet(980, 220, 0.8) +
  sparks81([[300, 160, 6], [700, 180, 5], [420, 250, 4], [960, 330, 5], [80, 400, 5], [560, 420, 4]]);
const DECOR81_PT =
  chandelier(150, 0.9) + chandelier(450, 0.9) +
  tierCake(520, 320, 0.9, '#ffc8dc') + tierCake(80, 600, 0.8, '#c8e8ff') + tierCake(520, 940, 0.8, '#fff0b0') +
  goblet(70, 300, 0.8) + goblet(530, 640, 0.8) + goblet(90, 1040, 0.8) +
  sparks81([[300, 200, 6], [480, 480, 5], [100, 460, 4], [300, 760, 5], [480, 1060, 4]]);

interface WorldArt {
  ls: [number, number][];
  pt: [number, number][];
  decorLs: string;
  decorPt: string;
  path: (cls: string, w: number, h: number, nodes: [number, number][], decor: string) => string;
  boss: string; // enfeites do nó do chefão (dentro do .disc)
  sky: string; // camada atrás da trilha
}
const WORLD_ART: Record<number, WorldArt> = {
  1: { ls: MAP_LS, pt: MAP_PT, decorLs: DECOR_LS, decorPt: DECOR_PT, path: runnerSVG, boss: `<span class="crown">${icon('crown')}</span><span class="spoon">${icon('spoon')}</span>`, sky: '' },
  2: {
    ls: MAP2_LS, pt: MAP2_PT, decorLs: DECOR2_LS, decorPt: DECOR2_PT, path: boardSVG,
    boss: `<span class="crown">${icon('crown')}</span><span class="spoon bug">${icon('caterpillar')}</span><span class="fly">${icon('butterfly')}</span>`,
    sky: '<div class="sun" aria-hidden="true"></div>',
  },
  3: {
    ls: MAP3_LS, pt: MAP3_PT, decorLs: DECOR3_LS, decorPt: DECOR3_PT, path: riverSVG,
    boss: `<span class="crown">${icon('crown')}</span><span class="spoon bug">${icon('beetle')}</span><span class="fly boat">${icon('boat')}</span>`,
    sky: '<div class="sun dusk" aria-hidden="true"></div>',
  },
  4: {
    ls: MAP4_LS, pt: MAP4_PT, decorLs: DECOR4_LS, decorPt: DECOR4_PT, path: cloudSVG,
    boss: `<span class="crown">${icon('crown')}</span><span class="spoon bug spider">${icon('spiderIc')}</span><span class="fly">${icon('moon')}</span>`,
    sky: '',
  },
  5: {
    ls: MAP5_LS, pt: MAP5_PT, decorLs: DECOR5_LS, decorPt: DECOR5_PT, path: snowSVG,
    boss: `<span class="crown">${icon('crown')}</span><span class="spoon bug hat">${icon('tophat')}</span><span class="fly">${icon('snowflake')}</span>`,
    sky: '<div class="sun winter" aria-hidden="true"></div><div class="snowfall" aria-hidden="true"></div>',
  },
  6: {
    ls: MAP6_LS, pt: MAP6_PT, decorLs: DECOR6_LS, decorPt: DECOR6_PT, path: lavaSVG,
    boss: `<span class="crown">${icon('crown')}</span><span class="spoon bug scorp">${icon('scorpion')}</span><span class="fly">${icon('volcano')}</span>`,
    sky: '<div class="sun dusk volcano" aria-hidden="true"></div><div class="sparks" aria-hidden="true"></div>',
  },
  7: {
    ls: MAP7_LS, pt: MAP7_PT, decorLs: DECOR7_LS, decorPt: DECOR7_PT, path: cookieSVG,
    boss: `<span class="crown">${icon('crown')}</span><span class="spoon bug centi">${icon('centipede')}</span><span class="fly">${icon('train')}</span>`,
    sky: '<div class="sun" aria-hidden="true"></div>',
  },
  8: {
    ls: MAP8_LS, pt: MAP8_PT, decorLs: DECOR8_LS, decorPt: DECOR8_PT, path: tunnelSVG,
    boss: `<span class="crown">${icon('crown')}</span><span class="spoon bug queen">${icon('queen')}</span><span class="fly">${icon('rice')}</span>`,
    sky: '<div class="glow8" aria-hidden="true"></div>',
  },
  21: {
    ls: MAP21_LS, pt: MAP21_PT, decorLs: DECOR21_LS, decorPt: DECOR21_PT, path: beltSVG,
    boss: `<span class="crown">${icon('crown')}</span><span class="spoon bug hopper">${icon('grasshopper')}</span><span class="fly">${icon('gear')}</span>`,
    sky: '<div class="bubbles21" aria-hidden="true"></div>',
  },
  51: {
    ls: MAP51_LS, pt: MAP51_PT, decorLs: DECOR51_LS, decorPt: DECOR51_PT, path: mineSVG,
    boss: `<span class="crown">${icon('crown')}</span><span class="spoon bug mole">${icon('mole')}</span><span class="fly">${icon('gem')}</span>`,
    sky: '<div class="glow8" aria-hidden="true"></div>',
  },
  81: {
    ls: MAP81_LS, pt: MAP81_PT, decorLs: DECOR81_LS, decorPt: DECOR81_PT, path: carpetSVG,
    boss: `<span class="crown">${icon('crown')}</span><span class="spoon bug scarab">${icon('scarab')}</span><span class="fly">${icon('cake')}</span>`,
    sky: '<div class="sparks81" aria-hidden="true"></div>',
  },
};

function postcard(w: WorldDef, total: number, save?: SaveData): string {
  if (w.secret) {
    const need = SECRET_NEED[w.n] ?? 0;
    const after = SECRET[w.n]?.after ?? '';
    const beat = !!save && (save.levels[after]?.stars ?? 0) > 0;
    const pct = need ? Math.min(100, (total / need) * 100) : 0;
    const msg = total < need ? `Junte ${need} estrelas para descobrir` : !beat ? `Você tem estrelas de sobra! Agora vença a fase ${after} para abrir o caminho.` : 'Você tem estrelas de sobra... mas o caminho ainda está escondido.';
    return `<div class="postcard secret"><div class="q">?</div><span class="eyebrow">Mundo secreto ${SECRET_NUM[w.n] ?? ''}</span><div class="need"><p>${msg}</p><div class="meter"><i style="width:${pct.toFixed(0)}%"></i></div><p>${icon('star')} ${total}/${need}</p></div>${w.open ? '' : '<span class="tag dark">Em breve</span>'}</div>`;
  }
  return `<div class="postcard" style="--w1:${w.color[0]};--w2:${w.color[1]}"><div class="lockb">${icon('lock')}</div><span class="eyebrow">Mundo ${w.n}</span><h2>${esc(w.name)}</h2><p>Tabuleiro: ${esc(w.board)}</p><span class="tag dark">Em breve</span></div>`;
}

// ───────────────────────────── ilustrações dos cartões ─────────────────────────────
function tamanduaSVG(): string {
  const fur = (pts: [number, number, number, number][]) => pts.map(([x1, y1, x2, y2]) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#a8887a" stroke-width="3" stroke-linecap="round" opacity=".8"/>`).join('');
  return `<svg class="ill tam" viewBox="0 0 220 172" aria-hidden="true">
    <ellipse cx="118" cy="160" rx="84" ry="9" fill="rgba(40,12,8,.28)"/>
    <g class="tail"><path d="M148 104C176 100 200 80 208 46c5-24-14-34-24-18-8 14-14 32-40 50z" fill="#7a5a4a" stroke="#4a2e24" stroke-width="3" stroke-linejoin="round"/>
      ${fur([[170, 90, 186, 70], [182, 82, 198, 58], [160, 96, 176, 80], [192, 70, 204, 46]])}</g>
    <path d="M150 128l-2 28M168 124l2 30" stroke="#4a2e24" stroke-width="12" stroke-linecap="round"/>
    <ellipse cx="122" cy="110" rx="52" ry="34" fill="#c8b0a0" stroke="#4a2e24" stroke-width="3"/>
    <ellipse cx="128" cy="96" rx="34" ry="12" fill="#dcc8b8" opacity=".7"/>
    <path d="M76 98c26-10 54-18 84-22l6 14c-30 4-58 12-82 24z" fill="#2a1a14"/>
    <path d="M78 94c26-9 52-16 80-20" stroke="#fff6ee" stroke-width="4" stroke-linecap="round" fill="none"/>
    <path d="M92 128v28M110 132v24" stroke="#f0e4da" stroke-width="13" stroke-linecap="round"/><path d="M92 136v6M110 138v6" stroke="#2a1a14" stroke-width="13"/>
    <path d="M86 156h12M104 156h12" stroke="#4a2e24" stroke-width="5" stroke-linecap="round"/>
    <path d="M90 80C68 82 46 96 18 112c-7 4-5 13 2 13 26-1 48-6 72-8z" fill="#dcc8b8" stroke="#4a2e24" stroke-width="3" stroke-linejoin="round"/>
    <path d="M26 112c16-8 30-14 46-18" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".6"/>
    <ellipse cx="82" cy="80" rx="7" ry="8" fill="#b8a090" stroke="#4a2e24" stroke-width="2.6"/>
    <circle cx="62" cy="97" r="6.5" fill="#2a1a12"/><circle cx="64.2" cy="94.8" r="2.3" fill="#fff"/>
    <ellipse cx="58" cy="108" rx="7" ry="4" fill="#ff9aa8" opacity=".75"/>
    <g transform="translate(92 100) rotate(-24)"><path d="M0 0L-11-8q-3 8 0 16zM0 0l11-8q3 8 0 16z" fill="#ff8fb3" stroke="#c23a66" stroke-width="2" stroke-linejoin="round"/><circle r="3.6" fill="#ff5c8a" stroke="#c23a66" stroke-width="1.6"/><circle cx="-6" cy="-3" r="1.4" fill="#fff" opacity=".8"/></g>
    <path class="tongue" d="M18 124c-12 6-16 22-4 26 10 3 14-8 6-11" stroke="#ff5c8a" stroke-width="5" stroke-linecap="round" fill="none"/>
    ${glints([[30, 40, 1.1], [150, 30, 0.9], [196, 120, 0.8]])}
  </svg>`;
}

function spatulaSVG(): string {
  const tile = (x: number) => `<rect x="${x}" y="128" width="70" height="36" rx="9" fill="#ffe8ef" stroke="#e8a4b8" stroke-width="3"/><path d="M${x + 35} 128v36M${x} 146h70" stroke="#ff9fc0" stroke-width="3" opacity=".55"/>`;
  return `<svg class="ill spa" viewBox="0 0 220 172" aria-hidden="true">
    <ellipse cx="110" cy="166" rx="96" ry="6" fill="rgba(40,12,8,.2)"/>
    ${tile(14)}${tile(136)}
    <ellipse cx="49" cy="138" rx="20" ry="5.5" fill="none" stroke="#e8a4b8" stroke-width="2.6" stroke-dasharray="5 5"/>
    <path d="M44 122C52 62 160 54 170 116" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="2 11"/>
    <path d="M158 112l12 9 5-15" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
    <g class="lift">
      <path d="M56 58h14M52 68h12M58 48h10" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".75"/>
      <path d="M140 84c8-2 12-8 14-16" stroke="#9aa4b4" stroke-width="7" stroke-linecap="round" fill="none"/>
      <path d="M152 70L196 22" stroke="#8a4a22" stroke-width="13" stroke-linecap="round"/><path d="M152 70L196 22" stroke="#d88a4a" stroke-width="8" stroke-linecap="round"/><path d="M160 58l28-30" stroke="#f0b07a" stroke-width="2.4" stroke-linecap="round"/>
      <rect x="146" y="62" width="14" height="12" rx="3" fill="#c4ccd8" stroke="#6a7688" stroke-width="2" transform="rotate(-48 153 68)"/>
      <rect x="78" y="78" width="66" height="14" rx="7" fill="#ff8fb3" stroke="#c23a66" stroke-width="3" transform="rotate(-4 111 85)"/>
      <path d="M86 82h40" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".7" transform="rotate(-4 111 85)"/>
      ${cupcake(110, 52, 0.85)}
    </g>
    ${glints([[24, 36, 1.1], [196, 92, 0.8], [80, 18, 0.8]])}
  </svg>`;
}

// ───────────────────────────── Dona Cocada ─────────────────────────────
function cocadaSVG(): string {
  const flakes: string[] = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 46; i++) {
    const x = 48 + rnd() * 104, y = 56 + rnd() * 148;
    if (x > 64 && x < 136 && y > 126) continue; // avental
    if (y < 124 && x > 62 && x < 138 && y > 76) continue; // rosto
    const a = rnd() * 180;
    flakes.push(`<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="7" height="2.4" rx="1.2" fill="${rnd() > 0.5 ? '#e2b47a' : '#fff'}" transform="rotate(${a.toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`);
  }
  return `<svg viewBox="0 0 200 232">
    <ellipse cx="100" cy="222" rx="72" ry="9" fill="rgba(30,10,6,.35)"/>
    <g class="body">
      <ellipse cx="76" cy="214" rx="17" ry="8" fill="#8a4a2e"/><ellipse cx="124" cy="214" rx="17" ry="8" fill="#8a4a2e"/>
      <path d="M44 146c-20 8-24 26-18 38" stroke="#d9a868" stroke-width="20" stroke-linecap="round" fill="none"/><path d="M44 146c-20 8-24 26-18 38" stroke="#fbefd6" stroke-width="13" stroke-linecap="round" fill="none"/>
      <path d="M40 94C36 62 60 48 100 48s64 14 60 46l4 86c2 24-24 32-64 32s-66-8-64-32z" fill="#fbefd6" stroke="#d9a868" stroke-width="4" stroke-linejoin="round"/>
      <path d="M38 176c18 16 106 16 124 0 2 22-24 32-62 32s-64-10-62-32z" fill="#efc98e" opacity=".8"/>
      ${flakes.join('')}
      <path d="M64 130h72l7 64c-22 11-64 11-86 0z" fill="#ff8fb3" stroke="#c23a66" stroke-width="3" stroke-linejoin="round"/>
      ${Array.from({ length: 9 }, (_, i) => `<circle cx="${66 + i * 8.5}" cy="130" r="4.4" fill="#fff"/>`).join('')}
      <path d="M64 132L50 104M136 132l14-28" stroke="#ff8fb3" stroke-width="5" stroke-linecap="round"/>
      <path d="M100 178c-9-6-13-10-13-14 0-3 2-5 5-5 3 0 5 2 8 5 3-3 5-5 8-5 3 0 5 2 5 5 0 4-4 8-13 14z" fill="#fff" opacity=".95"/>
      <path d="M74 150h52" stroke="#fff" stroke-width="2.5" stroke-dasharray="4 4" opacity=".7"/>
      <g>${[[60, 56, 13], [76, 46, 14], [94, 41, 15], [112, 43, 14], [128, 49, 13], [141, 59, 11], [50, 66, 10]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f4f2f8" stroke="#bcb8cc" stroke-width="2.5"/>`).join('')}
        <circle cx="100" cy="22" r="17" fill="#f4f2f8" stroke="#bcb8cc" stroke-width="2.5"/><path d="M88 18c4-6 16-8 22-2" stroke="#d8d4e4" stroke-width="3" fill="none" stroke-linecap="round"/>
        <g transform="translate(117 14)"><circle r="5" cx="0" cy="-6" fill="#ff8fb3"/><circle r="5" cx="6" cy="-1" fill="#ff8fb3"/><circle r="5" cx="3" cy="6" fill="#ff8fb3"/><circle r="5" cx="-4" cy="5" fill="#ff8fb3"/><circle r="5" cx="-6" cy="-2" fill="#ff8fb3"/><circle r="3.4" fill="#ffd34d"/></g></g>
      <ellipse cx="70" cy="112" rx="9" ry="6" fill="#ff9aa8" opacity=".6"/><ellipse cx="130" cy="112" rx="9" ry="6" fill="#ff9aa8" opacity=".6"/>
      <g class="eyes-open"><circle cx="83" cy="96" r="5.2" fill="#3a1a0e"/><circle cx="117" cy="96" r="5.2" fill="#3a1a0e"/><circle cx="85" cy="94" r="1.8" fill="#fff"/><circle cx="119" cy="94" r="1.8" fill="#fff"/></g>
      <g class="eyes-happy" fill="none" stroke="#3a1a0e" stroke-width="3.4" stroke-linecap="round"><path d="M77 98q6-8 12 0"/><path d="M111 98q6-8 12 0"/></g>
      <g fill="rgba(255,255,255,.28)" stroke="#c9840f" stroke-width="3.5"><circle cx="83" cy="96" r="13.5"/><circle cx="117" cy="96" r="13.5"/></g>
      <path d="M96.5 94q3.5-3 7 0" stroke="#c9840f" stroke-width="3" fill="none"/><path d="M69.5 92l-10-4M130.5 92l10-4" stroke="#c9840f" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M73 78q9-6 18-1M109 77q9-5 18 1" stroke="#a8a4b8" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M90 114q10 10 20 0" stroke="#8a3a2a" stroke-width="3.2" fill="#c84a5a" stroke-linecap="round" stroke-linejoin="round"/>
      <g class="arm-r"><path d="M158 140c18-4 26-18 26-32" stroke="#d9a868" stroke-width="20" stroke-linecap="round" fill="none"/><path d="M158 140c18-4 26-18 26-32" stroke="#fbefd6" stroke-width="13" stroke-linecap="round" fill="none"/>
        <g transform="translate(184 98) rotate(-20)"><ellipse rx="7" ry="12" fill="#c07a4a" stroke="#8a4a2e" stroke-width="2"/><rect x="-2.5" y="10" width="5" height="22" rx="2.5" fill="#c07a4a" stroke="#8a4a2e" stroke-width="1.5"/></g></g>
    </g>
  </svg>`;
}

// ───────────────────────────── efeitos (canvas) ─────────────────────────────
function fitCanvas(cv: HTMLCanvasElement): CanvasRenderingContext2D {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = cv.clientWidth || window.innerWidth, h = cv.clientHeight || window.innerHeight;
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  const g = cv.getContext('2d')!;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return g;
}

/** brasas subindo atrás do emblema do estúdio */
function embers(cv: HTMLCanvasElement): () => void {
  let g = fitCanvas(cv);
  let run = true;
  const P: { x: number; y: number; vx: number; vy: number; l: number; s: number; d: number }[] = [];
  let t0 = performance.now();
  const onR = () => (g = fitCanvas(cv));
  window.addEventListener('resize', onR);
  const loop = (now: number) => {
    if (!run) return;
    requestAnimationFrame(loop);
    const dt = Math.min(2.5, (now - t0) / 16.7);
    t0 = now;
    const W = cv.clientWidth, H = cv.clientHeight;
    g.clearRect(0, 0, W, H);
    for (let k = 0; k < 2; k++) if (P.length < 150) P.push({ x: W * (0.25 + Math.random() * 0.5), y: H * (0.55 + Math.random() * 0.5), vx: (Math.random() - 0.5) * 0.6, vy: -0.5 - Math.random() * 1.5, l: 1, s: 0.8 + Math.random() * 2.2, d: 0.004 + Math.random() * 0.004 });
    g.globalCompositeOperation = 'lighter';
    for (const p of P) {
      p.x += (p.vx + Math.sin(p.y * 0.02) * 0.3) * dt;
      p.y += p.vy * dt;
      p.l -= p.d * dt;
      const a = Math.max(0, p.l);
      g.fillStyle = `rgba(255,${110 + Math.floor(a * 110)},${40 + Math.floor(a * 30)},${a * 0.8})`;
      g.beginPath();
      g.arc(p.x, p.y, p.s * (0.4 + a * 0.6), 0, Math.PI * 2);
      g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    for (let i = P.length - 1; i >= 0; i--) if (P[i].l <= 0) P.splice(i, 1);
  };
  requestAnimationFrame(loop);
  return () => {
    run = false;
    window.removeEventListener('resize', onR);
  };
}

/** granulado caindo devagar + brilhinhos em volta do logo (tela de título) */
function sprinkleRain(cv: HTMLCanvasElement, logoRect: () => DOMRect | null): () => void {
  let g = fitCanvas(cv);
  let run = true;
  const C = ['#ff8fb3', '#ffd36b', '#8fe3b0', '#9ac8ff', '#c8a8ff', '#ffffff'];
  const W0 = () => cv.clientWidth, H0 = () => cv.clientHeight;
  const S = Array.from({ length: 46 }, () => ({ x: Math.random() * W0(), y: Math.random() * H0(), v: 0.35 + Math.random() * 0.7, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.04, c: C[Math.floor(Math.random() * C.length)], s: 0.6 + Math.random() * 0.8 }));
  const T: { x: number; y: number; l: number; s: number }[] = [];
  const start = performance.now();
  let t0 = start;
  const onR = () => (g = fitCanvas(cv));
  window.addEventListener('resize', onR);
  const loop = (now: number) => {
    if (!run) return;
    requestAnimationFrame(loop);
    const dt = Math.min(2.5, (now - t0) / 16.7);
    t0 = now;
    const W = W0(), H = H0();
    g.clearRect(0, 0, W, H);
    for (const p of S) {
      p.y += p.v * dt;
      p.r += p.vr * dt;
      if (p.y > H + 20) {
        p.y = -20;
        p.x = Math.random() * W;
      }
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.r);
      g.globalAlpha = 0.35 + p.s * 0.3;
      g.fillStyle = p.c;
      const l = 9 * p.s, w = 3.2 * p.s;
      g.beginPath();
      g.roundRect(-w / 2, -l / 2, w, l, w / 2);
      g.fill();
      g.restore();
    }
    // brilhos depois que o logo pousou
    const r = now - start > 2600 ? logoRect() : null;
    if (r && Math.random() < 0.12 * dt) T.push({ x: r.left + Math.random() * r.width, y: r.top + r.height * (0.1 + Math.random() * 0.75), l: 1, s: 4 + Math.random() * 7 });
    g.globalAlpha = 1;
    for (const t of T) {
      t.l -= 0.022 * dt;
      const k = Math.sin(Math.max(0, t.l) * Math.PI);
      const s = t.s * k;
      g.fillStyle = `rgba(255,250,235,${k})`;
      g.beginPath();
      g.moveTo(t.x, t.y - s);
      g.quadraticCurveTo(t.x, t.y, t.x + s, t.y);
      g.quadraticCurveTo(t.x, t.y, t.x, t.y + s);
      g.quadraticCurveTo(t.x, t.y, t.x - s, t.y);
      g.quadraticCurveTo(t.x, t.y, t.x, t.y - s);
      g.fill();
    }
    for (let i = T.length - 1; i >= 0; i--) if (T[i].l <= 0) T.splice(i, 1);
  };
  requestAnimationFrame(loop);
  return () => {
    run = false;
    window.removeEventListener('resize', onR);
  };
}

/** confete (e granulado) estourando de um ponto; x/y em fração da tela */
function confetti(host: HTMLElement, o: { x?: number; y?: number; n?: number; spread?: number; power?: number; colors?: string[] } = {}): void {
  if (reduced() || !host.isConnected) return;
  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:6';
  host.appendChild(cv);
  const g = fitCanvas(cv);
  const W = cv.clientWidth, H = cv.clientHeight;
  const cx = (o.x ?? 0.5) * W, cy = (o.y ?? 0.4) * H;
  const C = o.colors ?? ['#ff5c8a', '#ff8fb3', '#ffd34d', '#8fe3b0', '#9ac8ff', '#c8a8ff', '#ffffff'];
  const spread = o.spread ?? 1.6;
  const pw = (o.power ?? 1) * Math.min(1.4, Math.max(0.7, H / 700));
  const P = Array.from({ length: o.n ?? 80 }, () => {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * spread;
    const v = (6 + Math.random() * 10) * pw;
    return { x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.4, c: C[Math.floor(Math.random() * C.length)], w: 4 + Math.random() * 5, h: 7 + Math.random() * 7, k: Math.random() < 0.3 };
  });
  let t0 = performance.now();
  const end = t0 + 3200;
  const loop = (now: number) => {
    const dt = Math.min(2.5, (now - t0) / 16.7);
    t0 = now;
    g.clearRect(0, 0, W, H);
    for (const p of P) {
      p.vy += 0.32 * dt;
      p.vx *= Math.pow(0.985, dt);
      p.vy *= Math.pow(0.985, dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += p.vr * dt;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.r);
      g.fillStyle = p.c;
      g.globalAlpha = Math.max(0, Math.min(1, (end - now) / 700));
      if (p.k) {
        g.beginPath();
        g.arc(0, 0, p.w / 1.6, 0, Math.PI * 2);
        g.fill();
      } else g.fillRect(-p.w / 2, (-p.h / 2) * Math.abs(Math.cos(p.r * 1.7)), p.w, p.h * Math.abs(Math.cos(p.r * 1.7)) + 1);
      g.restore();
    }
    if (now < end && cv.isConnected) requestAnimationFrame(loop);
    else cv.remove();
  };
  requestAnimationFrame(loop);
}
