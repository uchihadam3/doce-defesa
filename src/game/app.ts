/**
 * O jogo: telas, jornadas (saves), mapa, loja, batalhas e cutscenes.
 */
import * as THREE from 'three';
import { Screens, traySlots } from '../ui/screens';
import { audio } from '../audio';
import { Stage } from '../view/stage';
import { BattleScene } from './battleScene';
import { renderThumbs, thumb } from '../view/thumbs';
import { ANTS, CARD_ORDER, HARD_REWARDS, LEVELS, LEVEL_BY_ID, SHOP, STATS, SWEETS, COINS, WEDDINGS, secretOpen, type ShopId, type SweetId } from '../data/defs';
import { dailyLevel, dayKey, ENDLESS } from '../data/extras';
import { MUSIC_LABEL } from '../audio/lab';
import { MUSIC_IDS } from '../audio/types';
import { deleteSlot, exportCode, importCode, lastSlot, loadSlot, newSave, totalStars, writeSave, type SaveData } from '../core/save';
import { loadSettings, saveSettings, type Settings } from '../core/settings';
import { Battle, type Checkpoint } from '../sim/battle';
import { BattleView } from '../view/battleView';
import { damp } from '../view/kit';
import { goldenCake } from '../view/modelsHard';

export const DEDICATION = 'Para o amor da minha vida.\nCada doce deste jogo foi feito pensando em você.';

export class App {
  stage: Stage;
  screens: Screens;
  settings: Settings;
  save: SaveData | null = null;
  battle: BattleScene | null = null;
  backdrop: BattleView | null = null;
  private last = performance.now();
  private playStart = 0;
  installEvt: (Event & { prompt?: () => Promise<void> }) | null = null;
  private orbit = 0;

  constructor(public root: HTMLElement) {
    this.settings = loadSettings();
    this.stage = new Stage(root, this.settings.quality);
    this.stage.shakeOn = this.settings.shake;
    this.stage.onAutoQuality = (q) => { this.settings.quality = q; saveSettings(this.settings); };
    this.screens = new Screens(root, { sfx: (id) => audio.sfx(id as never), thumb: (id) => thumb(id), version: __BUILD__ });
    audio.setVolumes({ music: this.settings.music, sfx: this.settings.sfx });
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); this.installEvt = e as never; });
    document.addEventListener('visibilitychange', () => audio.setPaused(document.hidden));
    requestAnimationFrame((t) => this.frame(t));
  }

  // ───────────── laço ─────────────
  private frame(now: number) {
    requestAnimationFrame((t) => this.frame(t));
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (document.hidden) return;
    if (this.battle) this.battle.update(dt);
    else if (this.backdrop) {
      this.backdrop.update(dt, dt);
      if (this.stage.camMode === 'free' && !this.cine) {
        this.orbit += dt * 0.05;
        const P = this.stage.portrait;
        const r = P ? 15 : 12.5;
        const target = new THREE.Vector3(-1.2, 0.4, 0);
        const pos = new THREE.Vector3(target.x + Math.sin(this.orbit) * r * 0.55, P ? 8 : 5.6, target.z + Math.cos(this.orbit) * r);
        this.stage.camera.position.lerp(pos, 1 - Math.exp(-dt * 2));
        this.stage.camera.fov = damp(this.stage.camera.fov, P ? 48 : 34, 3, dt);
        this.stage.camera.updateProjectionMatrix();
        this.stage.camera.lookAt(target);
      }
    }
    if (this.save && this.battle) this.save.playTime += dt;
    this.stage.render(dt);
  }
  cine = false;

  // ───────────── abertura ─────────────
  async boot(skipIntro = false) {
    await this.screens.gate();
    await audio.unlock();
    renderThumbs([...CARD_ORDER, 'casadinho', 'brigPacoca', 'operaria', 'tampinha', 'mineira', 'sargento', 'batedora', 'sauva', 'soldado', 'grilo', 'lagarta', 'churrosChoc', 'pipocaCaramelada', 'bemCasado', 'vespa', 'correicao', 'besouro', 'besourao', 'vela', 'estrela', 'pirulito', 'suspiro', 'cupcakeVela', 'tortaLimao', 'algodaoEstrela', 'sombra', 'mariposa', 'aranhinha', 'aranha', 'cupcakeOuro', 'algodaoArcoIris', 'boloDeRolo', 'estrelaCadente']).catch(() => {});
    if (!skipIntro) {
      await this.screens.studio();
      this.showBackdrop();
      audio.music('menu');
      await this.screens.title();
    } else { this.showBackdrop(); audio.music('menu'); }
    this.menu();
  }

  /** o tabuleiro decorado e vivo atrás dos menus */
  /** troca o cenário 3D para o mundo (cozinha no 1, pomar no 2…) */
  setWorld(n: number) { (this.stage as unknown as { setWorld?: (n: number) => void }).setWorld?.(n); }
  worldOf(id: string | undefined) { return LEVEL_BY_ID.get(id ?? '1-1')?.world ?? 1; }

  backdropWorld = 1;
  showBackdrop(world?: number) {
    if (this.backdrop) return;
    const w0 = world ?? this.worldOf(this.save?.current);
    const w = (w0 === 21 || w0 === 51 || w0 === 81) && this.save && secretOpen(this.save.levels, w0, totalStars(this.save)) ? w0 : Math.min(8, w0);
    this.backdropWorld = w;
    this.setWorld(w);
    const b = new Battle({ level: w === 81 ? '81-5' : w === 51 ? '51-5' : w === 21 ? '21-5' : w >= 8 ? '8-5' : w >= 7 ? '7-5' : w >= 6 ? '6-5' : w >= 5 ? '5-5' : w >= 4 ? '4-5' : w >= 3 ? '3-5' : w >= 2 ? '2-5' : '1-5', loadout: [...CARD_ORDER], seed: 7 });
    const place = (id: SweetId, r: number, c: number) => { b.sugar = 9999; b.cards.forEach((x) => (x.cd = 0)); b.place(id, r, c); };
    if (w === 81) {
      place('sonho', 0, 0); place('trufa', 0, 2); place('manjar', 1, 4); place('pave', 0, 6);
      place('algodao', 1, 0); place('trufa', 1, 1); place('balaDeCoco', 2, 2); place('sonho', 2, 0);
      place('algodao', 3, 0); place('manjar', 3, 4); place('pave', 2, 6); place('trufa', 4, 1);
      place('balaDeCoco', 3, 1); place('sonho', 4, 0); place('rapadura', 4, 5); place('cupcake', 2, 1);
    } else if (w === 51) {
      place('pamonha', 0, 0); place('balaDeCoco', 0, 2); place('quebraQueixo', 1, 4); place('rapadura', 0, 6);
      place('algodao', 1, 0); place('balaDeCoco', 1, 1); place('balaDeCoco', 2, 2); place('pamonha', 2, 0);
      place('algodao', 3, 0); place('quebraQueixo', 3, 4); place('rapadura', 2, 6); place('pudim', 4, 1);
      place('balaDeCoco', 3, 1); place('pamonha', 4, 0); place('rapadura', 4, 5); place('cupcake', 2, 1);
    } else if (w === 21) {
      place('cajuzinho', 0, 0); place('confete', 0, 2); place('chiclete', 1, 3); place('mariaMole', 0, 6);
      place('algodao', 1, 0); place('pudim', 1, 1); place('confete', 2, 2); place('cajuzinho', 2, 0);
      place('algodao', 3, 0); place('chiclete', 3, 3); place('mariaMole', 2, 6); place('pudim', 4, 1);
      place('confete', 3, 1); place('cajuzinho', 4, 0); place('mariaMole', 4, 5); place('cupcake', 2, 1);
    } else if (w >= 8) {
      place('cajuzinho', 0, 0); place('camafeu', 0, 2); place('olhoSogra', 1, 2); place('paoDeLo', 0, 6);
      place('algodao', 1, 0); place('cupcake', 1, 1); place('camafeu', 2, 2); place('cajuzinho', 2, 0);
      place('algodao', 3, 0); place('olhoSogra', 3, 2); place('paoDeLo', 2, 6); place('camafeu', 4, 2);
      place('cupcake', 3, 1); place('cajuzinho', 4, 0); place('brigadeiro', 4, 5); place('cupcake', 2, 1);
    } else if (w >= 7) {
      for (const r of [0, 2, 4]) place('algodao', r, 0);
      for (const r of [1, 3]) place('biscoitoSorte', r, 0);
      place('gengibre', 0, 2); place('cupcake', 1, 1); place('gengibre', 2, 2); place('cupcake', 3, 1); place('gengibre', 4, 2);
      place('wafer', 1, 3); place('wafer', 3, 3); place('macaron', 0, 6); place('macaron', 2, 6); place('brigadeiro', 4, 5);
    } else if (w >= 6) {
      for (const r of [0, 2, 4]) place('algodao', r, 0);
      for (const r of [1, 3]) place('quindim', r, 0);
      place('balaPicante', 0, 1); place('guardaChuva', 1, 2); place('cupcake', 1, 1); place('balaPicante', 2, 1); place('peDeMoleque', 2, 6);
      place('guardaChuva', 3, 5); place('cupcake', 3, 1); place('balaPicante', 4, 2); place('brigadeiro', 4, 4); place('cupcake', 2, 3);
    } else if (w >= 5) {
      for (const r of [0, 1, 2, 3, 4]) place('algodao', r, 0);
      place('picole', 0, 1); place('casquinha', 0, 4); place('chocolateQuente', 1, 2); place('napolitano', 1, 1); place('picole', 2, 1);
      place('casquinha', 2, 5); place('cupcake', 3, 1); place('chocolateQuente', 3, 4); place('picole', 4, 2); place('brigadeiro', 4, 5); place('paoDeMel', 2, 7);
    } else if (w >= 4) {
      for (const r of [0, 1, 2, 3, 4]) place('algodao', r, 0);
      place('vela', 0, 3); place('vela', 2, 4); place('vela', 4, 2); place('vela', 1, 6); place('vela', 3, 6);
      place('estrela', 0, 1); place('cupcake', 1, 1); place('estrela', 2, 2); place('suspiro', 3, 3); place('pirulito', 4, 4); place('cupcake', 3, 1); place('brigadeiro', 1, 4); place('paoDeMel', 2, 7);
      b.moonOn = true;
    } else if (w >= 3) {
      // lago: faixas 0, 2 e 4 de calda, com rosquinhas boiando
      for (const [r, c] of [[0, 0], [0, 2], [0, 5], [2, 1], [2, 4], [4, 0], [4, 3], [4, 6]]) place('rosquinha', r, c);
      place('algodao', 0, 0); place('churros', 0, 2); place('cupcake', 2, 1); place('pipoqueira', 2, 4); place('algodao', 4, 0); place('bombom', 4, 3);
      place('algodao', 1, 0); place('churros', 1, 1); place('doceDeLeite', 1, 4); place('paoDeMel', 3, 6); place('cupcake', 3, 1); place('brigadeiro', 3, 3);
    } else {
    place('algodao', 0, 0); place('cupcake', 0, 2); place('paoDeMel', 1, 5); place('cupcake', 1, 1); place('beijinho', 2, 3); place('brigadeiro', 3, 4);
    place('algodao', 3, 0); place('cupcake', 4, 2); place('brigadeiro', 2, 6); place('beijinho', 2, 6); place('cupcake', 2, 1);
    }
    if (w === 2) { place('pipoqueira', 3, 2); place('jujuba', 4, 5); place('limao', 0, 7); place('pacoca', 4, 6); }
    b.events.length = 0;
    this.backdrop = new BattleView(this.stage, b, this.save?.hats ?? {});
    this.backdrop.cake.canela.root.visible = true;
    if (this.save?.flags['hard:all']) goldenCake(this.backdrop.cake);
    this.backdrop.handle([]);
    this.stage.camMode = 'free';
    this.stage.hover.visible = false;
  }
  hideBackdrop() { this.backdrop?.dispose(); this.backdrop = null; }

  // ───────────── menus ─────────────
  menu() {
    this.showBackdrop();
    audio.music('menu');
    const last = lastSlot();
    this.screens.menu({
      canContinue: last != null,
      installable: !!this.installEvt,
      onContinue: () => { const s = loadSlot(last!); if (s) void this.startJourney(s, false); },
      onNew: () => this.slots('new'),
      onLoad: () => this.slots('load'),
      onOptions: () => this.options(() => this.menu()),
      onCredits: () => { audio.music('credits'); this.screens.credits({ dedication: DEDICATION, back: () => this.menu() }); },
      onInstall: async () => { const e = this.installEvt; if (e?.prompt) { await e.prompt(); this.installEvt = null; } else this.screens.toast('No iPhone: toque em Compartilhar e depois em "Adicionar à Tela de Início".'); },
    });
  }

  slots(mode: 'new' | 'load') {
    this.screens.slots(mode, {
      pick: async (slot) => {
        if (mode === 'new') {
          if (loadSlot(slot) && !(await this.screens.confirm('Começar uma jornada nova aqui? A jornada que está neste espaço será apagada.', 'Começar', 'Voltar'))) return;
          const s = newSave(slot);
          writeSave(s);
          void this.startJourney(s, true);
        } else { const s = loadSlot(slot); if (s) void this.startJourney(s, false); }
      },
      del: async (slot) => { if (await this.screens.confirm('Apagar esta jornada para sempre?', 'Apagar', 'Voltar')) deleteSlot(slot); this.slots(mode); },
      exportCode: (slot) => { const s = loadSlot(slot); return s ? exportCode(s) : ''; },
      importCode: (code, slot) => { const s = importCode(code, slot); if (!s) return false; writeSave(s); return true; },
      back: () => this.menu(),
    });
  }

  options(back: () => void) {
    this.screens.options(this.settings, {
      change: (s) => {
        const q = s.quality !== this.settings.quality;
        this.settings = { ...s };
        saveSettings(this.settings);
        audio.setVolumes({ music: s.music, sfx: s.sfx });
        this.stage.shakeOn = s.shake;
        if (q) this.stage.setQuality(s.quality);
      },
      back,
      fullscreen: () => { const d = document.documentElement; if (!document.fullscreenElement) d.requestFullscreen?.().catch(() => {}); else document.exitFullscreen?.().catch(() => {}); },
    });
  }

  persist() { if (this.save) writeSave(this.save); }

  async startJourney(s: SaveData, fresh: boolean) {
    this.save = s;
    this.screens.clear();
    if (fresh || !s.flags.intro) {
      await this.playIntro();
      s.flags.intro = true;
      this.persist();
    }
    this.map();
  }

  /** a cutscene de chegada a um mundo novo */
  async playWorldCine(name: string) {
    this.cine = true;
    this.hideBackdrop();
    this.screens.clear();
    try {
      if (name === 'world2') { const m = await import('./cutscenes/world2'); this.setWorld(2); await m.playWorld2(this.stage, this.root); }
      if (name === 'world4') { const m = await import('./cutscenes/world4'); this.setWorld(4); await m.playWorld4(this.stage, this.root); }
      if (name === 'world3') { const m = await import('./cutscenes/world3'); this.setWorld(3); await m.playWorld3(this.stage, this.root); }
      if (name === 'world7') { const m = await import('./cutscenes/world7'); this.setWorld(7); await m.playWorld7(this.stage, this.root); }
      if (name === 'world6') { const m = await import('./cutscenes/world6'); this.setWorld(6); await m.playWorld6(this.stage, this.root); }
      if (name === 'world81') { const m = await import('./cutscenes/world81'); this.setWorld(81); await m.playWorld81(this.stage, this.root); }
      if (name === 'world51') { const m = await import('./cutscenes/world51'); this.setWorld(51); await m.playWorld51(this.stage, this.root); }
      if (name === 'world21') { const m = await import('./cutscenes/world21'); this.setWorld(21); await m.playWorld21(this.stage, this.root); }
      if (name === 'world8') { const m = await import('./cutscenes/world8'); this.setWorld(8); await m.playWorld8(this.stage, this.root); }
      if (name === 'final') { const m = await import('./cutscenes/final'); this.setWorld(8); await m.playFinal(this.stage, this.root); }
      if (name === 'world5') { const m = await import('./cutscenes/world5'); this.setWorld(5); await m.playWorld5(this.stage, this.root); }
    } catch (e) { console.warn(e); }
    this.stage.perfHold = false;
    this.root.querySelectorAll('.cine').forEach((el) => el.remove());
    this.cine = false;
    this.stage.camMode = 'free';
  }

  /** fim de uma partida do Modo Infinito ou do Desafio do Dia */
  private extraResult(id: string, loadout: SweetId[], r: { win: boolean; stars: number; whole: boolean; obj: boolean; battle?: { stepIndex: number } }) {
    const s = this.save!;
    const lv = LEVEL_BY_ID.get(id)!;
    const h = { retry: () => { this.endBattle(); this.play(id, loadout); }, map: () => { this.endBattle(); this.extras(); } };
    if (lv.endless) {
      const waves = Math.max(0, (r.battle?.stepIndex ?? 0) + (r.win ? 1 : 0));
      s.best = s.best ?? {};
      const prev = s.best.inf ?? 0;
      const rec = waves > prev;
      if (rec) s.best.inf = waves;
      const coins = waves * 12;
      s.coins += coins; s.coinsEarned += coins;
      this.persist();
      this.screens.result({ win: false, stars: 0, prevStars: 0, coins, objText: '', objDone: rec, whole: false, levelName: `Modo Infinito · ${waves} ${waves === 1 ? 'onda' : 'ondas'}`, ribbon: rec ? 'Novo recorde!' : 'Fim de jogo', msg: rec ? `Você aguentou ${waves} ondas! É o seu novo recorde.` : `Você aguentou ${waves} ondas. Seu recorde é ${prev}.`, mapLabel: 'Extras' } as Parameters<Screens['result']>[0], h);
      if (rec) audio.stinger('stars', { count: 3 });
      return;
    }
    // Desafio do Dia
    let coins = 0;
    const key = 'dia:' + (lv.daily ?? dayKey());
    if (r.win && !s.flags[key]) { s.flags[key] = true; s.dailyWins = (s.dailyWins ?? 0) + 1; coins = lv.coins; s.coins += coins; s.coinsEarned += coins; }
    this.persist();
    this.screens.result({ win: r.win, stars: r.stars, prevStars: 3, coins, objText: lv.objective.text, objDone: r.win, whole: r.whole, levelName: lv.name, mapLabel: 'Extras' } as Parameters<Screens['result']>[0], { ...h, checkpoint: undefined });
    if (r.win) audio.stinger('stars', { count: r.stars });
  }

  /** fim de uma fase do Modo Difícil: recordes à parte, moedas a mais e os Doces de Ouro dos chefões */
  private hardResult(id: string, loadout: SweetId[], r: { win: boolean; stars: number; whole: boolean; obj: boolean; checkpoint: Checkpoint | null }) {
    const s = this.save!;
    const lv = LEVEL_BY_ID.get(id)!;
    s.hard = s.hard ?? {};
    const prev = s.hard[id];
    const prevStars = prev?.stars ?? 0;
    let coins = 0;
    let unlock: SweetId | undefined;
    if (r.win) {
      const first = !prev || prev.stars === 0;
      coins = Math.round((lv.coins * (first ? COINS.firstClear : COINS.replay) + Math.max(0, r.stars - prevStars) * COINS.star) * STATS.hard.coins);
      s.hard[id] = { stars: Math.max(prevStars, r.stars), best: Math.max(prev?.best ?? 0, r.stars), obj: !!(prev?.obj || r.obj), whole: !!(prev?.whole || r.whole) };
      s.coins += coins; s.coinsEarned += coins;
      const g = HARD_REWARDS[id];
      if (g && !s.unlocked.includes(g)) { s.unlocked.push(g); unlock = g; }
    }
    this.persist();
    const k = LEVELS.findIndex((l) => l.id === id);
    const nextL = LEVELS[k + 1];
    const next = r.win && nextL && secretOpen(s.levels, nextL.world, totalStars(s)) ? nextL : undefined;
    const all = r.win && LEVELS.filter((l) => l.world <= 8).every((l) => (s.hard![l.id]?.stars ?? 0) > 0) && !s.flags['hard:all'];
    if (all) s.flags['hard:all'] = true;
    const showResult = () => this.screens.result(
      { win: r.win, stars: r.stars, prevStars, coins, objText: lv.objective.text, objDone: r.obj, whole: r.whole, unlock, levelName: `${lv.world}-${lv.index} · ${lv.name}`, ribbon: r.win ? (all ? 'Lenda da Confeitaria!' : 'Vitória difícil!') : undefined, msg: r.win ? undefined : 'O Modo Difícil não perdoa. Tente outra bandeja!' } as Parameters<Screens['result']>[0],
      {
        next: next ? () => { this.endBattle(); this.levelCard(next.id); } : undefined,
        retry: () => { this.endBattle(); this.play(id, loadout); },
        checkpoint: !r.win && r.checkpoint ? () => { this.endBattle(); this.play(id, loadout, r.checkpoint!); } : undefined,
        map: () => { this.endBattle(); this.map(); },
      },
    );
    if (r.win) audio.stinger('stars', { count: r.stars });
    if (r.win && lv.boss) audio.stinger('world_clear');
    this.persist();
    void (async () => {
      if (unlock) await this.screens.newSweet(unlock);
      showResult();
      if (all) this.screens.toast('Você venceu todas as fases do Modo Difícil! O Bolo de Ouro agora brilha no tabuleiro.');
    })();
  }

  /** o final da história: a cutscene, depois os créditos, depois segue */
  async playOutro(name: string, after: () => void) {
    const s = this.save!;
    await this.playWorldCine(name);
    s.flags['cine:' + name] = true;
    this.persist();
    audio.music('credits');
    this.screens.credits({ dedication: DEDICATION, back: () => after() });
  }

  async playIntro() {
    this.cine = true;
    this.hideBackdrop();
    this.screens.clear();
    try {
      const { playIntro } = await import('./cutscenes/intro');
      await playIntro(this.stage, this.root);
    } catch (e) { console.warn(e); }
    this.stage.perfHold = false;
    this.root.querySelectorAll('.cine').forEach((el) => el.remove()); // nunca deixa a camada preta para trás
    this.cine = false;
    this.stage.camMode = 'free';
  }

  map() {
    const s = this.save!;
    this.showBackdrop();
    audio.music('map');
    this.screens.map(s, {
      play: (id) => this.levelCard(id),
      shop: () => this.shop(),
      almanac: () => this.screens.almanac(s, { back: () => this.map() }),
      extras: () => this.extras(),
      hard: () => {
        s.hardOn = !s.hardOn; this.persist();
        audio.sfx(s.hardOn ? 'ui_open' : 'ui_toggle');
        if (s.hardOn && !s.flags['hard:intro']) { s.flags['hard:intro'] = true; this.persist(); this.screens.toast('Modo Difícil! Formigas mais fortes, rápidas e numerosas. Vença os chefões para ganhar os Doces de Ouro.'); }
        this.map();
      },
      menu: () => { this.save = null; this.menu(); },
      world: (n: number) => { if (this.stage.camMode === 'free' && this.backdropWorld !== ((n === 21 || n === 51 || n === 81) && this.save && !secretOpen(this.save.levels, n, totalStars(this.save)) ? 8 : n === 21 || n === 51 || n === 81 ? n : Math.min(n, 8))) { this.hideBackdrop(); this.showBackdrop(n); } },
    });
  }

  // ───────────── extras: Infinito, Desafio do Dia, cenas, músicas, medalhas ─────────────
  extras(tab?: string) {
    const s = this.save!;
    const won = (id: string) => (s.levels[id]?.stars ?? 0) > 0;
    const wonIds = Object.keys(s.levels).filter(won);
    const dl = dailyLevel(wonIds);
    const maxW = Math.max(1, ...wonIds.map((id) => LEVEL_BY_ID.get(id)?.world ?? 1).map((w) => (w > 8 ? 8 + [21, 51, 81].indexOf(w) + 1 : w)));
    const CINES: [string, string, string][] = [['intro', 'A Abertura', 'intro'], ['world2', 'O Pomar', 'cine:world2'], ['world3', 'O Lago', 'cine:world3'], ['world4', 'O Bosque', 'cine:world4'], ['world5', 'Os Picos', 'cine:world5'], ['world6', 'O Vulcão', 'cine:world6'], ['world7', 'A Vila', 'cine:world7'], ['world8', 'O Formigueiro', 'cine:world8'], ['final', 'O Final', 'cine:final'], ['world21', 'A Fábrica', 'cine:world21'], ['world51', 'A Caverna', 'cine:world51'], ['world81', 'O Banquete', 'cine:world81']];
    const trackWorld = (id: string) => { const m = /(\d+)$/.exec(id); if (m) { const n = Number(m[1]); return n > 8 ? 8 + [21, 51, 81].indexOf(n) + 1 : n; } return id.startsWith('cine_') ? (['cine_wonder', 'cine_love', 'cine_danger', 'cine_sad', 'cine_hope'].includes(id) ? 1 : 8) : 0; };
    const stars = totalStars(s);
    const all3 = LEVELS.every((l) => (s.levels[l.id]?.stars ?? 0) >= 3);
    const wholes = Object.values(s.levels).filter((l) => l.whole).length;
    const best = s.best?.inf ?? 0, dw = s.dailyWins ?? 0;
    const hw = (id: string) => (s.hard?.[id]?.stars ?? 0) > 0;
    const M = (name: string, how: string, got: boolean, ic: Parameters<Screens['extras']>[0]['medals'][number]['ic']) => ({ name, how, got, ic });
    const WN = ['Confeitaria', 'Pomar', 'Lago', 'Bosque', 'Picos', 'Vulcão', 'Vila', 'Formigueiro'];
    const medals = [
      M('Primeira fornada', 'Vença a fase 1-1', won('1-1'), 'cake'),
      ...WN.map((n, i) => M(n, `Vença o chefão do Mundo ${i + 1}`, won(`${i + 1}-6`), 'crown')),
      M('Felizes para sempre', 'Veja o final da história', !!s.flags['cine:final'], 'heart'),
      M('Fábrica', 'Vença o Doutor Gafanhoto', won('21-6'), 'gear'),
      M('Caverna', 'Vença a Dona Toupeira', won('51-6'), 'gem'),
      M('Banquete', 'Vença o Rei Escaravelho', won('81-6'), 'scarab'),
      M('Cem estrelas', 'Junte 100 estrelas', stars >= 100, 'star'),
      M('Céu estrelado', 'Três estrelas em todas as fases', all3, 'star'),
      M('Doceira completa', 'Ganhe todas as receitas', CARD_ORDER.every((c) => s.unlocked.includes(c)), 'book'),
      M('Casamenteira', `Descubra ${Math.min(10, WEDDINGS.length)} casamentos`, s.weddings.length >= Math.min(10, WEDDINGS.length), 'wedding'),
      M('Bolo intacto', 'Termine 20 fases sem perder fatia', wholes >= 20, 'cake'),
      M('Bicharada', `Conheça ${Object.keys(ANTS).length} bichos`, s.seenAnts.length >= Object.keys(ANTS).length, 'ant'),
      M('Infinito 10', 'Chegue à onda 10 no Modo Infinito', best >= 10, 'star'),
      M('Infinito 25', 'Chegue à onda 25 no Modo Infinito', best >= 25, 'crown'),
      M('Coragem', 'Vença uma fase no Modo Difícil', hw('1-1'), 'crown'),
      M('Cupcake de Ouro', 'Vença a Dona Lagarta no Modo Difícil', hw('2-6'), 'crown'),
      M('Arco-Íris', 'Vença a Dona Aranha no Modo Difícil', hw('4-6'), 'crown'),
      M('Bolo de Rolo', 'Vença o General Escorpião no Modo Difícil', hw('6-6'), 'crown'),
      M('Estrela Cadente', 'Vença a Rainha no Modo Difícil', hw('8-6'), 'crown'),
      M('Lenda da Confeitaria', 'Vença todas as fases dos 8 mundos no Modo Difícil', !!s.flags['hard:all'], 'diamond'),
      M('Desafio aceito', 'Vença um Desafio do Dia', dw >= 1, 'cake'),
      M('Semana doce', 'Vença 7 Desafios do Dia', dw >= 7, 'heart'),
    ];
    audio.music('map');
    this.screens.extras({
      endless: { open: won('8-6'), best },
      daily: dl ? { name: dl.level.name, rule: dl.rule.text, done: !!s.flags['dia:' + dayKey()], wins: dw } : null,
      cines: CINES.map(([id, name, flag]) => ({ id, name, seen: !!s.flags[flag] })),
      tracks: MUSIC_IDS.filter((id) => id !== 'credits' || s.flags['cine:final']).map((id) => ({ id, name: MUSIC_LABEL[id] ?? id, open: trackWorld(id) <= maxW })),
      medals,
      tab,
    }, {
      endless: () => this.levelCard(ENDLESS.id),
      daily: () => { if (dailyLevel(wonIds)) this.levelCard('dia'); },
      cine: async (id) => { if (id === 'intro') await this.playIntro(); else await this.playWorldCine(id); this.showBackdrop(); this.extras('cenas'); },
      track: (id) => audio.music(id as never),
      back: () => this.map(),
    });
  }

  async levelCard(id: string) {
    const s = this.save!;
    const lv = LEVEL_BY_ID.get(id)!;
    if (lv.cine && !s.flags['cine:' + lv.cine]) {
      await this.playWorldCine(lv.cine);
      s.flags['cine:' + lv.cine] = true;
      this.persist();
    }
    if (this.worldOf(this.backdrop ? s.current : id) !== lv.world || !this.backdrop) { this.hideBackdrop(); s.current = id; this.showBackdrop(); }
    // receitas que a fase já dá de presente (a Rosquinha Boia do Mundo 3)
    for (const g of lv.grant ?? []) if (!s.unlocked.includes(g)) { s.unlocked.push(g); this.persist(); await this.screens.newSweet(g); }
    if (lv.spatula && !s.flags['tool:spatula']) {
      s.flags['tool:spatula'] = true;
      this.persist();
      const sc = this.screens as unknown as { newTool?: () => Promise<void> };
      if (sc.newTool) await sc.newTool();
    }
    const hard = this.isHard(id);
    this.screens.levelCard(lv, s, {
      start: (loadout) => { s.loadout = loadout; this.persist(); this.play(id, loadout); },
      back: () => (lv.endless || lv.daily ? this.extras() : this.map()),
    }, hard);
  }

  /** a fase está sendo jogada no Modo Difícil? (só as fases do mapa, depois de zerar o jogo) */
  isHard(id: string) {
    const s = this.save!;
    const lv = LEVEL_BY_ID.get(id);
    return !!s.hardOn && (s.levels['8-6']?.stars ?? 0) > 0 && !!lv && !lv.endless && !lv.daily;
  }

  shop() {
    const s = this.save!;
    audio.music('shop');
    this.screens.shop(s, {
      buy: (id: ShopId) => {
        const item = SHOP.find((x) => x.id === id)!;
        const lvl = s.shop[id] ?? 0;
        const price = item.prices[lvl];
        if (price == null || s.coins < price) return false;
        if (item.needs && !s.unlocked.includes(item.needs)) return false;
        if (item.needsPower && !s.power && !s.tamandua && !s.colher && !s.lua && !s.sol && !s.chuva && !s.trem && !s.arroz) return false;
        if (id === 'sugar2' && !s.shop.sugar1) return false;
        if (id === 'slot8' && !s.shop.slot7) return false;
        s.coins -= price;
        s.shop[id] = lvl + 1;
        if (id.startsWith('hat:')) s.hats[id.slice(4) as SweetId] = true;
        this.persist();
        return true;
      },
      toggleHat: (id) => { s.hats[id] = !s.hats[id]; this.persist(); this.hideBackdrop(); this.showBackdrop(); },
      back: () => this.map(),
    });
  }

  // ───────────── batalha ─────────────
  play(id: string, loadout: SweetId[], cp?: Checkpoint) {
    const s = this.save!;
    const lv = LEVEL_BY_ID.get(id)!;
    this.screens.clear();
    this.hideBackdrop();
    this.battle?.dispose();
    this.setWorld(lv.world);
    this.playStart = performance.now();
    this.battle = new BattleScene(this.stage, this.root, lv, loadout.length ? loadout : lv.cards.filter((c) => s.unlocked.includes(c)).slice(0, traySlots(s)), {
      screens: this.screens,
      save: s,
      settings: this.settings,
      persist: () => this.persist(),
      hard: this.isHard(id),
      options: (back) => this.options(back),
      quit: () => { this.endBattle(); this.map(); },
      restart: (c) => { this.endBattle(); this.play(id, loadout, c); },
      end: (r) => this.result(id, loadout, r),
    });
  }
  endBattle() { this.battle?.dispose(); this.battle = null; }

  private result(id: string, loadout: SweetId[], r: { win: boolean; stars: number; whole: boolean; obj: boolean; checkpoint: Checkpoint | null }) {
    const s = this.save!;
    const lv = LEVEL_BY_ID.get(id)!;
    if (lv.endless || lv.daily) { this.extraResult(id, loadout, r); return; }
    if (this.isHard(id)) { this.hardResult(id, loadout, r); return; }
    const prev = s.levels[id];
    const prevStars = prev?.stars ?? 0;
    let coins = 0;
    let unlock: SweetId | undefined;
    let unlock2: SweetId | undefined;
    let unlockPower = false;
    let powerKind: 'granulado' | 'tamandua' | 'colher' | 'lua' | 'sol' | 'chuva' | 'trem' | 'arroz' = 'granulado';
    if (r.win) {
      const first = !prev || prev.stars === 0;
      coins = Math.round(lv.coins * (first ? COINS.firstClear : COINS.replay)) + Math.max(0, r.stars - prevStars) * COINS.star;
      s.levels[id] = { stars: Math.max(prevStars, r.stars), best: Math.max(prev?.best ?? 0, r.stars), obj: !!(prev?.obj || r.obj), whole: !!(prev?.whole || r.whole) };
      s.coins += coins;
      s.coinsEarned += coins;
      if (lv.unlock && !s.unlocked.includes(lv.unlock)) { s.unlocked.push(lv.unlock); unlock = lv.unlock; }
      if (lv.unlock2 && !s.unlocked.includes(lv.unlock2)) { s.unlocked.push(lv.unlock2); unlock2 = lv.unlock2; }
      if (lv.unlockPower && !s.power) { s.power = true; unlockPower = true; }
      if (lv.unlockTamandua && !s.tamandua) { s.tamandua = true; unlockPower = true; powerKind = 'tamandua'; }
      if (lv.unlockColher && !s.colher) { s.colher = true; unlockPower = true; powerKind = 'colher'; }
      if (lv.unlockLua && !s.lua) { s.lua = true; unlockPower = true; powerKind = 'lua'; }
      if (lv.unlockSol && !s.sol) { s.sol = true; unlockPower = true; powerKind = 'sol'; }
      if (lv.unlockChuva && !s.chuva) { s.chuva = true; unlockPower = true; powerKind = 'chuva'; }
      if (lv.unlockTrem && !s.trem) { s.trem = true; unlockPower = true; powerKind = 'trem'; }
      if (lv.unlockArroz && !s.arroz) { s.arroz = true; unlockPower = true; powerKind = 'arroz'; }
      const next = LEVELS[LEVELS.findIndex((l) => l.id === id) + 1];
      if (next && secretOpen(s.levels, next.world, totalStars(s))) s.current = next.id;
    }
    this.persist();
    const nextL = LEVELS[LEVELS.findIndex((l) => l.id === id) + 1];
    const next = nextL && secretOpen(s.levels, nextL.world, totalStars(s)) ? nextL : undefined;
    // o final da história: na primeira vitória da última fase, depois do resultado
    const outro = r.win && lv.outro && !s.flags['cine:' + lv.outro] ? lv.outro : undefined;
    const showResult = () => this.screens.result(
      { win: r.win, stars: r.stars, prevStars, coins, objText: lv.objective.text, objDone: r.obj, whole: r.whole, unlock, unlock2, unlockPower, powerKind, levelName: `${lv.world}-${lv.index} · ${lv.name}` } as Parameters<Screens['result']>[0],
      {
        next: r.win && next ? () => { this.endBattle(); if (outro) void this.playOutro(outro, () => this.levelCard(next.id)); else this.levelCard(next.id); } : undefined,
        retry: () => { this.endBattle(); this.play(id, loadout); },
        checkpoint: !r.win && r.checkpoint ? () => { this.endBattle(); this.play(id, loadout, r.checkpoint!); } : undefined,
        map: () => { this.endBattle(); if (outro) void this.playOutro(outro, () => this.map()); else this.map(); },
      },
    );
    if (r.win) audio.stinger('stars', { count: r.stars });
    const sc = this.screens as unknown as { newPower?: (k: string) => Promise<void> };
    void (async () => {
      if (unlock) await this.screens.newSweet(unlock);
      if (unlock2) await this.screens.newSweet(unlock2);
      if (unlockPower && powerKind !== 'granulado' && sc.newPower) await sc.newPower(powerKind);
      showResult();
    })();
    if (r.win && lv.boss) audio.stinger('world_clear');
    void SWEETS;
  }
}
