/**
 * Uma fase em andamento: junta simulação, palco 3D, HUD, toques, tutorial, música e o fim.
 */
import * as THREE from 'three';
import { Battle, type BattleEvent, type Checkpoint } from '../sim/battle';
import { ANTS, SWEETS, VIA_NAME, type AntKind, type LevelDef, type SweetId, type Tier, type Via } from '../data/defs';
import type { SaveData } from '../core/save';
import type { Settings } from '../core/settings';
import { audio } from '../audio';
import { goldenCake } from '../view/modelsHard';
import { BattleView } from '../view/battleView';
import type { Stage } from '../view/stage';
import { Hud } from './hud';
import { renderThumbs, thumb } from '../view/thumbs';

export interface ScreensLike {
  pause(h: { resume(): void; restart(): void; checkpoint?(): void; options(): void; quit(): void }): void;
  newAnt(kind: AntKind): Promise<void>;
  wedding(a: SweetId, b: SweetId): Promise<void>;
  clear(): void;
}
export interface BattleHooks {
  screens: ScreensLike;
  save: SaveData;
  settings: Settings;
  end(r: { win: boolean; stars: number; whole: boolean; obj: boolean; checkpoint: Checkpoint | null; battle: Battle }): void;
  quit(): void;
  restart(cp?: Checkpoint): void;
  options(back: () => void): void;
  persist(): void;
  hard?: boolean; // Modo Difícil
}

export class BattleScene {
  b: Battle;
  view: BattleView;
  hud: Hud;
  paused = false;
  fast = false;
  aiming = false;
  ended = false;
  private endT = -1;
  private drag: { id: SweetId; moved: boolean; x0: number; y0: number } | null = null;
  /** espátula: ligada? e o doce escolhido (casa de origem) */
  spat = false;
  private spatFrom: { row: number; col: number } | null = null;
  private spatDrag = false;
  private tut: Tutor | null;
  private cleanup: (() => void)[] = [];
  private lastFrame = '';
  private dangerT = 0;

  constructor(public stage: Stage, public root: HTMLElement, public level: LevelDef, loadout: SweetId[], public h: BattleHooks, cp?: Checkpoint) {
    const save = h.save;
    const tiers: Partial<Record<SweetId, Tier>> = {};
    for (const id of Object.keys(SWEETS) as SweetId[]) tiers[id] = (save.shop[`tier:${id}`] ?? 0) as Tier;
    const powerKind = level.power === 'tamandua' && save.tamandua ? 'tamandua' : level.power === 'colher' && save.colher ? 'colher' : level.power === 'lua' && save.lua ? 'lua' : level.power === 'sol' && save.sol ? 'sol' : level.power === 'chuva' && save.chuva ? 'chuva' : level.power === 'trem' && save.trem ? 'trem' : level.power === 'arroz' && save.arroz ? 'arroz' : 'granulado';
    const hasPower = powerKind === 'tamandua' ? !!save.tamandua : powerKind === 'colher' ? !!save.colher : powerKind === 'lua' ? !!save.lua : powerKind === 'sol' ? !!save.sol : powerKind === 'chuva' ? !!save.chuva : powerKind === 'trem' ? !!save.trem : powerKind === 'arroz' ? !!save.arroz : save.power;
    const power = !hasPower ? 0 : save.shop.power2 ? 3 : save.shop.power1 ? 2 : 1;
    this.b = new Battle({
      level, loadout, tiers, auto: !!save.shop.auto, startBonus: (save.shop.sugar1 ? 25 : 0) + (save.shop.sugar2 ? 25 : 0), power: power as 0 | 1 | 2 | 3, powerKind,
      seed: (Date.now() & 0xffff) + 1, checkpoint: cp, seenAnts: save.seenAnts, hard: !!h.hard,
    });
    this.view = new BattleView(stage, this.b, save.hats);
    this.view.cake.canela.root.visible = false;
    this.view.cake.cherry.visible = false;
    if (save.flags['hard:all']) goldenCake(this.view.cake);
    this.hud = new Hud(root, this.b, thumb);
    // gera na hora as miniaturas que ainda não existem (as cartas se atualizam sozinhas)
    const missing = this.b.cards.map((c) => c.id).filter((id) => !thumb(id));
    if (missing.length) void renderThumbs(missing).catch(() => {});
    this.view.sugarTarget = () => this.hud.sugarPoint();
    // a primeira vez que um bicho resiste a um tipo de ataque, uma dica explica (uma vez por jornada)
    this.view.onResist = (kind, via, weak) => {
      const key = `resist:${kind}:${via}`;
      if (save.flags[key] || !h.settings.hints) return;
      save.flags[key] = true; h.persist();
      const nm = ANTS[kind as AntKind].name, vn = VIA_NAME[via as Via];
      this.hud.toast(weak ? `Ponto fraco de <b>${nm}</b>: ${vn}!` : `<b>${nm}</b> resiste a ${vn}. Experimente outros doces!`, weak ? '#ffb45a' : '#c8d0e0', 4.5);
    };
    this.hud.onPause = () => this.openPause();
    this.hud.onSpeed = () => { this.fast = !this.fast; this.hud.setSpeed(this.fast); audio.sfx('ui_toggle'); };
    this.hud.onPower = () => {
      if (!this.b.powerReady()) { audio.sfx('ui_deny'); return; }
      // a Colher de Pau não precisa de mira: bate no meio da barra e atordoa todo mundo
      if (this.b.powerKind === 'colher' || this.b.powerKind === 'lua' || this.b.powerKind === 'sol' || this.b.powerKind === 'chuva' || this.b.powerKind === 'arroz') { this.hud.select(null); this.setSpatula(false); this.b.usePower(2, 4); return; }
      this.aiming = !this.aiming; this.hud.powerEl.classList.toggle('aim', this.aiming); this.hud.select(null); this.setSpatula(false); audio.sfx('ui_click'); if (this.aiming) this.hud.toast(this.b.powerKind === 'tamandua' ? 'Toque na <b>faixa</b> que o Tamanduá deve lamber.' : this.b.powerKind === 'trem' ? 'Toque na <b>faixa</b> por onde o Trem de Biscoito vai passar.' : 'Toque no tabuleiro onde a <b>Chuva de Granulado</b> deve cair.', '#ffd36b', 3);
    };
    this.hud.onSpatula = () => { if (this.paused || this.ended) return; if (this.b.spatulaCd > 0) { audio.sfx('ui_deny'); this.hud.toast('A Espátula ainda está esfriando.', '#ffd36b', 1.6); return; } this.setSpatula(!this.spat); audio.sfx('ui_click'); };
    this.hud.onCardDown = (id, e) => this.cardDown(id, e);
    this.hud.setPortrait(stage.portrait);
    this.fitCamera();
    this.bindInput();
    this.tut = h.settings.hints ? new Tutor(this) : null;
    stage.camMode = 'battle';
    audio.music((level.world === 81 ? (level.boss ? 'boss81' : 'battle81') : level.world === 51 ? (level.boss ? 'boss51' : 'battle51') : level.world === 21 ? (level.boss ? 'boss21' : 'battle21') : level.world >= 8 ? (level.boss ? 'boss8' : 'battle8') : level.world >= 7 ? (level.boss ? 'boss7' : 'battle7') : level.world >= 6 ? (level.boss ? 'boss6' : 'battle6') : level.world >= 5 ? (level.boss ? 'boss5' : 'battle5') : level.world >= 4 ? (level.boss ? 'boss4' : 'battle4') : level.world >= 3 ? (level.boss ? 'boss3' : 'battle3') : level.world >= 2 ? (level.boss ? 'boss2' : 'battle2') : level.boss ? 'boss1' : 'battle1') as never);
    audio.intensity(0);
    if (cp) this.hud.banner('De volta!', `Voltando do passo ${level.steps[cp.step]?.name ?? ''}`);
    else this.hud.banner(h.hard ? `${level.world}-${level.index} · Difícil` : `${level.world}-${level.index}`, level.name);
    if (h.hard) root.querySelector('.hud')?.classList.add('hard');
    audio.stinger('level_start');
  }

  dispose() {
    for (const c of this.cleanup) c();
    this.view.dispose();
    this.hud.dispose();
    this.stage.hover.visible = false;
  }

  private fitCamera() {
    const f = this.hud.frame();
    const key = `${this.stage.portrait}|${f.top.toFixed(2)}|${f.bottom.toFixed(2)}`;
    if (key !== this.lastFrame) { this.lastFrame = key; this.stage.setFrame(f); }
  }

  // ───────────── entrada ─────────────
  private bindInput() {
    const cv = this.stage.renderer.domElement;
    const on = <K extends keyof WindowEventMap>(t: EventTarget, ev: K | string, fn: (e: never) => void) => { t.addEventListener(ev, fn as EventListener); this.cleanup.push(() => t.removeEventListener(ev, fn as EventListener)); };
    on(cv, 'pointerdown', (e: PointerEvent) => this.boardDown(e));
    on(window, 'pointermove', (e: PointerEvent) => this.move(e));
    on(window, 'pointerup', (e: PointerEvent) => this.up(e));
    on(window, 'keydown', (e: KeyboardEvent) => {
      if (this.ended) return;
      if (e.key === 'Escape' || e.key === 'p') { this.paused ? null : this.openPause(); }
      const n = Number(e.key);
      if (n >= 1 && n <= this.b.cards.length) { const id = this.b.cards[n - 1].id; this.hud.select(this.hud.selected === id ? null : id); audio.sfx('ui_click'); }
      if (e.key === 'f') this.hud.onSpeed();
      if (e.key === 'q') this.hud.onPower();
    });
    on(document, 'visibilitychange', () => { if (document.hidden && !this.paused && !this.ended) this.openPause(); });
  }

  setSpatula(on: boolean) {
    this.spat = on;
    this.spatFrom = null;
    this.spatDrag = false;
    this.hud.spatulaEl.classList.toggle('on', on);
    (this.view as unknown as { previewMove?: (a: number, b: number, c: number, d: number | null) => void }).previewMove?.(0, 0, 0, null);
    if (on) { this.hud.select(null); this.aiming = false; this.hud.powerEl.classList.remove('aim'); this.hud.toast('<b>Espátula:</b> toque num doce e depois na casa nova (ou arraste).', '#8fe3b0', 3); }
  }
  private spatAt(row: number, col: number) {
    const b = this.b;
    if (!this.spatFrom) {
      const s = b.grid[row]?.[col];
      if (s && s.state === 'idle' && !s.grabbers.length) { this.spatFrom = { row, col }; audio.sfx('spatula_lift' as never); return true; }
      audio.sfx('cant');
      return false;
    }
    const f = this.spatFrom;
    if (f.row === row && f.col === col) { this.spatFrom = null; return true; }
    if (b.moveSweet(f.row, f.col, row, col)) { audio.sfx('spatula_drop' as never); this.setSpatula(false); return true; }
    audio.sfx('cant');
    return false;
  }

  private cardDown(id: SweetId, e: PointerEvent) {
    if (this.paused || this.ended) return;
    this.aiming = false; this.hud.powerEl.classList.remove('aim');
    if (this.spat) this.setSpatula(false);
    this.drag = { id, moved: false, x0: e.clientX, y0: e.clientY };
    audio.sfx('ui_click');
  }
  private move(e: PointerEvent) {
    if (this.paused || this.ended) return;
    const d = this.drag;
    if (d) {
      if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 12) {
        d.moved = true;
        this.hud.select(d.id);
        this.hud.dragEl.src = thumb(d.id);
        this.hud.dragEl.style.display = 'block';
      }
      if (d.moved) { this.hud.dragEl.style.left = `${e.clientX}px`; this.hud.dragEl.style.top = `${e.clientY}px`; }
    }
    // cursor sobre o tabuleiro
    const id = this.hud.selected;
    const cell = this.stage.pick(e.clientX, e.clientY);
    if ((id || this.aiming || this.spat) && cell && cell.col >= 0 && cell.col < 9 && cell.row >= 0 && cell.row < 5) {
      const hv = this.stage.hover;
      hv.visible = true;
      hv.position.set(cell.col - 4, 0.06, cell.row - 2);
      const mat = hv.material as THREE.MeshBasicMaterial;
      if (this.aiming && (this.b.powerKind === 'tamandua' || this.b.powerKind === 'trem')) { mat.color.set(0x8fe388); hv.position.x = 0; hv.scale.set(9.4, 0.05, 0.94); }
      else if (this.aiming) { mat.color.set(0xffd36b); hv.scale.set(2.9, 0.05, 2.9); }
      else if (this.spat) {
        hv.scale.set(0.94, 0.05, 0.94);
        if (!this.spatFrom) { const s = this.b.grid[cell.row]?.[cell.col]; mat.color.set(s && s.state === 'idle' ? 0x8fe3b0 : 0xff6f8a); }
        else { const ok = this.b.canMove(this.spatFrom.row, this.spatFrom.col, cell.row, cell.col); mat.color.set(ok === 'ok' ? 0x9fffc8 : ok === 'wed' ? 0xffd36b : 0xff6f8a); (this.view as unknown as { previewMove?: (a: number, b: number, c: number, d: number | null) => void }).previewMove?.(this.spatFrom.row, this.spatFrom.col, cell.row, ok === 'no' ? null : cell.col); }
      }
      else { const ok = this.b.canPlace(id!, cell.row, cell.col); mat.color.set(ok === 'ok' ? 0x9fffc8 : ok === 'wed' ? 0xffd36b : 0xff6f8a); hv.scale.set(0.94, 0.05, 0.94); }
    } else this.stage.hover.visible = false;
    // no PC, passar o mouse por cima do torrão já pega
    if (e.pointerType === 'mouse' && !d) this.collectAt(e.clientX, e.clientY, 26);
    this.stage.parallax.tx = e.pointerType === 'mouse' ? ((e.clientX / innerWidth) - 0.5) * 0.6 : 0;
    this.stage.parallax.ty = e.pointerType === 'mouse' ? ((e.clientY / innerHeight) - 0.5) * 0.4 : 0;
  }
  private up(e: PointerEvent) {
    if (this.spat && this.spatDrag && this.spatFrom) {
      this.spatDrag = false;
      const cell = this.stage.pick(e.clientX, e.clientY);
      if (cell && (cell.row !== this.spatFrom.row || cell.col !== this.spatFrom.col)) this.spatAt(cell.row, cell.col);
      return;
    }
    const d = this.drag;
    if (!d) return;
    this.drag = null;
    this.hud.dragEl.style.display = 'none';
    if (!d.moved) { this.hud.select(this.hud.selected === d.id ? null : d.id); return; }
    const cell = this.stage.pick(e.clientX, e.clientY);
    if (cell) this.tryPlace(d.id, cell.row, cell.col);
    this.hud.select(null);
    this.stage.hover.visible = false;
  }
  private boardDown(e: PointerEvent) {
    if (this.paused || this.ended) return;
    if (this.collectAt(e.clientX, e.clientY, e.pointerType === 'mouse' ? 34 : 48)) return;
    const cell = this.stage.pick(e.clientX, e.clientY);
    if (!cell) return;
    if (this.spat) {
      const had = !!this.spatFrom;
      this.spatAt(cell.row, cell.col);
      if (!had && this.spatFrom) this.spatDrag = true;
      return;
    }
    if (this.aiming) {
      if (this.b.usePower(Math.max(0, Math.min(4, cell.row)), Math.max(0, Math.min(8, cell.col)))) { this.aiming = false; this.hud.powerEl.classList.remove('aim'); this.stage.hover.visible = false; }
      return;
    }
    const id = this.hud.selected;
    if (id) {
      if (this.tryPlace(id, cell.row, cell.col)) { this.hud.select(null); this.stage.hover.visible = false; }
    }
  }
  private tryPlace(id: SweetId, row: number, col: number) {
    const ok = this.b.canPlace(id, row, col);
    if (ok === 'sugar') { this.hud.denySugar(); audio.sfx('ui_deny'); this.hud.toast('Falta açúcar: pegue mais torrões.', '#ff8fb3', 2); return false; }
    if (ok === 'oven') { audio.sfx('ui_deny'); this.hud.toast(`O ${SWEETS[id].name} ainda está no forno.`, '#ffd36b', 2); return false; }
    if (ok === 'water') { audio.sfx('cant'); this.hud.toast('Na calda o doce afunda: ponha antes uma <b>Rosquinha Boia</b>.', '#ffd36b', 3); return false; }
    if (ok === 'row' && id === 'rosquinha') { audio.sfx('cant'); this.hud.toast('A <b>Rosquinha Boia</b> só fica nas faixas de calda.', '#ffd36b', 2.5); return false; }
    if (ok === 'busy' || ok === 'row') { audio.sfx('cant'); return false; }
    return this.b.place(id, row, col);
  }
  private collectAt(x: number, y: number, radius: number) {
    const r = this.stage.renderer.domElement.getBoundingClientRect();
    let best = null, bd = radius;
    for (const c of this.b.cubes) {
      if (c.state !== 'rest' && c.state !== 'fall') continue;
      if (c.state === 'fall' && c.y > 2.5) continue;
      const p = this.stage.toScreen(new THREE.Vector3(c.x - 4, c.y, c.z - 2));
      const dd = Math.hypot(p.x + r.left - x, p.y + r.top - y);
      if (dd < bd) { bd = dd; best = c; }
    }
    if (best) { this.b.collect(best); return true; }
    return false;
  }

  // ───────────── pausa ─────────────
  openPause() {
    if (this.paused || this.ended) return;
    this.paused = true;
    audio.setPaused(false);
    audio.duck(0.6, 999);
    audio.sfx('ui_open');
    this.h.screens.pause({
      resume: () => this.resume(),
      restart: () => { this.h.screens.clear(); this.h.restart(); },
      checkpoint: this.b.checkpoint ? () => { this.h.screens.clear(); this.h.restart(this.b.checkpoint!); } : undefined,
      options: () => this.h.options(() => this.openPauseAgain()),
      quit: () => { this.h.screens.clear(); this.h.quit(); },
    });
  }
  private openPauseAgain() { this.paused = false; this.openPause(); }
  resume() { this.h.screens.clear(); this.paused = false; audio.duck(0, 0.01); audio.sfx('ui_close'); }

  private async modal(p: Promise<void>) {
    this.paused = true;
    audio.duck(0.5, 999);
    await p.catch(() => {});
    this.h.screens.clear();
    audio.duck(0, 0.01);
    this.paused = false;
  }

  // ───────────── laço ─────────────
  update(dt: number) {
    if (this.hud.el.classList.contains('portrait') !== this.stage.portrait) this.hud.setPortrait(this.stage.portrait);
    this.fitCamera();
    let simDt = 0;
    if (!this.paused) {
      const scale = this.endT >= 0 ? 0.35 : this.fast ? 2 : 1;
      simDt = dt * scale;
      // passos pequenos e fixos para as regras ficarem estáveis
      let left = simDt;
      while (left > 1e-6) { const h = Math.min(left, 1 / 60); this.b.update(h); left -= h; }
      const evs = this.b.events.splice(0);
      this.view.handle(evs);
      this.react(evs);
      this.tut?.update(dt);
      this.hud.update(dt);
      this.music(dt);
    }
    this.view.update(this.paused ? 0 : dt * (this.fast ? 1.4 : 1), simDt);
    if (this.endT >= 0) {
      this.endT += dt;
      if (this.endT > 2.4 && !this.ended) this.finish();
    }
  }

  private music(dt: number) {
    const b = this.b;
    const danger = b.slices.some((s) => s.state === 'carried') || b.sweets.some((s) => s.state === 'carried');
    if (danger) this.dangerT = 3;
    this.dangerT -= dt;
    const final = b.step?.final && !b.waitingNext;
    let v = b.stepIndex < 0 || b.waitingNext ? 0.15 : final || this.dangerT > 0 ? 1 : 0.55;
    // na música da Dona Lagarta, o máximo é a Borboleta-Rainha
    if (b.level.boss === 'lagarta') v = b.boss?.lagPhase === 'fly' ? 1 : Math.min(0.7, v);
    // no Capitão Besourão o máximo é quando ele vem a pé
    if (b.level.boss === 'besourao' && b.boss) v = b.boss.capPhase === 'charge' ? 1 : Math.min(0.7, v);
    if (b.level.boss === 'aranha' && b.boss) v = b.boss.flickT ? 1 : Math.min(0.7, v);
    audio.intensity(v);
  }

  private react(evs: BattleEvent[]) {
    const b = this.b;
    for (const ev of evs) {
      switch (ev.e) {
        case 'step': {
          const st = b.level.steps[ev.i];
          if (ev.final) { audio.sfx('final_bell'); this.hud.banner(st.name + '!', b.level.boss ? 'Lá vem ele…' : 'A última fornada!', true); }
          else { audio.sfx('wave_bell'); this.hud.banner(st.name, `Passo ${ev.i + 1} de ${b.level.steps.length}`); }
          break;
        }
        case 'newAnt': {
          const k = ev.kind;
          if (!this.h.save.seenAnts.includes(k)) { this.h.save.seenAnts.push(k); this.h.persist(); }
          audio.sfx('new_enemy');
          void this.modal(this.h.screens.newAnt(k));
          break;
        }
        case 'wedding': {
          const key = ev.s.type;
          if (!this.h.save.weddings.includes(key)) { this.h.save.weddings.push(key); this.h.persist(); setTimeout(() => void this.modal(this.h.screens.wedding(ev.a, ev.b)), 1300); }
          else this.hud.toast(`<b>Casamento!</b> Nasceu ${ev.s.type === 'pipocaCaramelada' ? 'uma' : 'um'} ${SWEETS[ev.s.type].name}.`, '#ffd36b', 2.5);
          break;
        }
        case 'lift': this.hud.toast(`<b>Estão levando o ${SWEETS[ev.s.type].name}!</b> Derrube as carregadoras.`, '#ff8fb3', 3); break;
        case 'drop': this.hud.toast('<b>Doce salvo!</b> Ele está voltando para casa.', '#8fe3b0', 2.2); break;
        case 'sweetLost': this.hud.toast(`Levaram o ${SWEETS[ev.s.type].name} embora…`, '#ff8fb3', 2.5); break;
        case 'sliceStolen': this.hud.toast('<b>Roubaram uma fatia do bolo!</b> Pegue de volta antes que saia da mesa.', '#ff8fb3', 3.5); break;
        case 'sliceRescued': this.hud.toast('<b>Fatia resgatada!</b>', '#8fe3b0', 2); break;
        case 'sliceLost': this.hud.toast(`Uma fatia foi embora… Restam ${b.slicesLeft()}.`, '#ff8fb3', 3); break;
        case 'powerReady': this.hud.toast(b.powerKind === 'tamandua' ? 'O <b>Tamanduá</b> está com fome! Toque no botão redondo.' : b.powerKind === 'colher' ? 'A <b>Colher de Pau</b> da vovó está pronta! Toque no botão redondo.' : b.powerKind === 'lua' ? 'A <b>Lua Cheia</b> está pronta! Toque no botão redondo.' : b.powerKind === 'sol' ? 'O <b>Sol de Verão</b> está pronto! Toque no botão redondo.' : b.powerKind === 'chuva' ? 'A <b>Chuva de Groselha</b> está pronta! Toque no botão redondo.' : b.powerKind === 'trem' ? 'O <b>Trem de Biscoito</b> está chegando! Toque no botão redondo e escolha a faixa.' : b.powerKind === 'arroz' ? 'A <b>Chuva de Arroz</b> está pronta! Toque no botão redondo.' : '<b>Chuva de Granulado</b> pronta! Toque no botão redondo.', '#ffd36b', 3); break;
        // ── Mundo 3 ──
        case 'snuff': this.first('snuff', 'A <b>Mariposa</b> apagou uma vela! Derrube-as antes que cheguem na luz.', '#ff8fb3'); break;
        case 'webbed': this.first('webbed', 'A <b>Aranhinha</b> enrolou um doce na teia: ele fica parado um tempinho.', '#ff8fb3'); break;
        case 'webWall': if (b.level.world === 7) this.first('wall7', 'A <b>Pedreira</b> levantou um muro de biscoito: o disco do Gengibre e a pipoca passam por cima.', '#ffd36b'); else this.first('webw', 'A <b>Dona Aranha</b> teceu uma teia: ela segura os tiros retos. A Bala Estrela passa por cima!', '#ffd36b'); break;
        case 'moonOff': this.hud.toast('<b>A Dona Aranha apagou a lua!</b> Agora só as velas iluminam.', '#c8a8ff', 3.5); break;
        case 'moon': if (ev.on) this.first('moon', 'A <b>lua</b> saiu de trás das nuvens: dá para ver tudo por um tempinho!', '#c8d8ff'); break;
        case 'yawn': this.first('yawn', 'O <b>Suspiro</b> bocejou e as formigas em volta cochilaram.', '#c8b8ff'); break;
        case 'hypno': this.first('hypno', 'Hipnotizadas pelo <b>Pirulito</b>: elas andam para trás!', '#ff9ad8'); break;
        case 'spawn': if (ev.a.kind === 'vespa') this.first('vespa', 'A <b>Vespa</b> voa por cima dos doces! Só o <b>Churros</b> e a pipoca alcançam.', '#ffd36b'); break;
        case 'ballHit': this.first('ball', 'O <b>Besouro</b> empurra os doces com a bola de açúcar. Quebre a bola!', '#ff8fb3'); break;
        case 'ballBreak': this.first('ballb', 'A <b>bola de açúcar</b> quebrou! Agora ele é só um besouro forte.', '#8fe3b0'); break;
        case 'bombomBoom': this.first('bomb', '<b>Surpresa!</b> O Bombom explodiu nas formigas que tentaram levá-lo.', '#ffd36b'); break;
        case 'nibble': this.first('nib', 'As <b>formiguinhas de correição</b> levam só farelinhos: três farelos fazem uma fatia!', '#ff8fb3'); break;
        case 'cannon': this.first('cannon', 'O <b>Capitão</b> atira balas de chocolate: o doce fica tonto e vai para trás.', '#ff8fb3'); break;
        case 'ram': this.first('ram', 'O barco empurra o que estiver na frente. Doces pesados seguram mais!', '#ffd36b'); break;
        case 'sink': this.hud.toast('<b>O barco afundou!</b> Ele vai voltar a pé, mais rápido e sem a casca do barco.', '#c8a8ff', 3.5); break;
        // ── Mundo Secreto III ──
        case 'spinWarn': this.first('spin', 'Olha a seta: <b>a mesa vai girar!</b> Os doces parados mudam de faixa junto com ela.', '#ffd36b'); break;
        case 'manjarWave': this.first('manjar', 'O <b>Manjar</b> tremeu e soltou uma onda geladinha: a faixa toda ficou lenta.', '#e8f4ff'); break;
        case 'flyEat': this.first('flyeat', 'A <b>Mosca</b> comeu um torrão que ninguém pegou! Pegue o açúcar rapidinho.', '#ff8fb3'); break;
        case 'serve': this.first('serve', 'A <b>Formiga-Garçom</b> carrega doces mais rápido. Derrube antes que saia da mesa!', '#ff8fb3'); break;
        case 'kingSpin': this.first('kingspin', 'O <b>Rei Escaravelho</b> bateu o garfo: ele manda a mesa girar quando quer!', '#ffd36b'); break;
        // ── Mundo Secreto II ──
        case 'caveWarn': this.first('cave', 'O teto vai <b>desmoronar</b> onde tem o X! Doce atingido fica soterrado um tempinho; em casa vazia a pedra vira açúcar.', '#e8a860'); break;
        case 'caveIn': if (ev.kind === 'shield') this.first('shield', 'A <b>Rapadura</b> aguentou a pedrada e ainda deu açúcar!', '#ffd36b'); else if (ev.kind === 'sugar') this.first('rocksugar', 'Pedra de rapadura em casa vazia vira <b>açúcar</b>. Pegue o torrão!', '#ffd36b'); break;
        case 'screech': this.first('screech', 'O <b>Morcego</b> deu um gritinho: os doces perto ficaram tontos.', '#d8a0ff'); break;
        case 'horn': this.first('horn', 'O <b>Besouro-Rinoceronte</b> deu uma chifrada e jogou o doce para trás!', '#ff8fb3'); break;
        case 'hornBreak': this.first('hornb', 'O chifre quebrou no doce pesado! Agora ele é só um besouro forte.', '#8fe3b0'); break;
        case 'wormUp': this.first('worm', 'A <b>Minhoca</b> brotou no meio do tabuleiro! Tenha atiradores olhando para o meio.', '#ff9ab0'); break;
        case 'jaw': this.first('jaw', '<b>Nhac… ai!</b> O Quebra-Queixo deixou a formiga tonta.', '#fff0f4'); break;
        case 'toupDig': this.first('toup', 'A <b>Dona Toupeira</b> cavou para baixo da terra: ela vai sair em outra faixa e o teto desmorona em volta!', '#e8a860'); break;
        // ── Mundo Secreto I ──
        case 'belt': if (!ev.turbo) this.first('belt', 'A <b>esteira</b> andou: os doces parados nela vão uma casa para trás, e as formigas correm mais em cima dela!', '#ff9ad8'); else this.first('turbo', '<b>Tranco duplo!</b> O Doutor puxou a alavanca: as esteiras deram dois passos.', '#8fe388'); break;
        case 'bubble': this.first('bubble', 'O <b>Chiclete de Bola</b> prendeu a formiga numa bolha: ela fica flutuando um tempinho.', '#ff9ad8'); break;
        case 'gummed': this.first('gummed', 'A <b>Chicleteira</b> colou um doce com chiclete: ele fica parado até soltar.', '#ff8fb3'); break;
        case 'mmBoing': this.first('mmboing', '<b>BOING!</b> A Maria-Mole jogou para trás quem tentou levá-la.', '#ffd0e0'); break;
        case 'pudimLand': this.first('pudim', 'A colherada de <b>Pudim</b> caiu por cima de tudo e deixou as formigas grudentas.', '#ffd88a'); break;
        case 'windUp': this.first('robo', 'A <b>Formiga de Corda</b> parou para dar corda: é a hora de acertar!', '#c8d8e8'); break;
        case 'forkLift': this.first('fork', 'A <b>Empilhadeira</b> levanta sozinha qualquer doce, até os pesados!', '#ff8fb3'); break;
        case 'gafHop': this.first('gafhop', 'O <b>Doutor Gafanhoto</b> pulou para outra faixa! Tenha defesa em todas.', '#8fe388'); break;
        // ── Mundo 8 ──
        case 'tunnelOut': this.first('tunnel', 'Uma formiga entrou num <b>túnel</b> e saiu em outra faixa! Fique de olho nas saídas.', '#e8b870'); break;
        case 'glare': this.first('glare', 'O <b>Olho de Sogra</b> encarou a formiga: ela ficou paralisada de vergonha!', '#c8a8ff'); break;
        case 'nutSplit': this.first('nut', 'A castanha do <b>Camafeu</b> quebrou em pedacinhos que acertam mais formigas!', '#ffd36b'); break;
        case 'land': this.first('land', 'A <b>Formiga Alada</b> pousou! Voando, só tiros altos e a pipoca alcançam.', '#ff8fb3'); break;
        case 'decree': this.first('decree', 'A <b>Rainha</b> deu uma ordem: as formigas ficaram mais rápidas por um tempinho!', '#ff8fb3'); break;
        case 'royalTunnel': this.first('royal', 'A <b>Rainha</b> fugiu pelo túnel real e saiu em outra faixa!', '#ff8fb3'); break;
        case 'arroz': this.hud.toast('<b>Vivam os noivos!</b> A Chuva de Arroz caiu em todo o tabuleiro!', '#ffd0e4', 2.5); break;
        // ── Mundo 7 ──
        case 'holeEmerge': this.first('hole', 'Uma formiga saiu do <b>bueiro</b>! Um doce pesado em cima (como o <b>Wafer</b>) tampa a saída.', '#e8b870'); break;
        case 'swallow': this.first('swallow', 'O doce leve em cima do bueiro foi <b>puxado para baixo</b>! Use doces pesados nos bueiros.', '#ff8fb3'); break;
        case 'sealed': this.first('sealed', '<b>Bonk!</b> O Wafer tampou o bueiro e a formiga teve que voltar.', '#8fe3b0'); break;
        case 'fortune': this.first('fortune', ev.kind === 'sugar' ? 'O <b>Biscoito da Sorte</b> deu açúcar!' : ev.kind === 'stars' ? 'O <b>Biscoito da Sorte</b> soltou estrelinhas na faixa!' : 'O <b>Biscoito da Sorte</b> apressou os doces em volta!', '#ffd36b'); break;
        case 'chomp': this.first('chomp', '<b>Nhac!</b> O Macaron mordeu quem chegou perto.', '#ffb8d0'); break;
        case 'shell': this.first('shell', 'O <b>Caracol</b> se escondeu na concha: espere ele sair ou use explosões.', '#ff8fb3'); break;
        case 'stomp': this.first('stomp', 'A <b>Madame Centopeia</b> pisou forte: os doces perto ficaram tontos e foram para trás!', '#ff8fb3'); break;
        case 'trem': this.hud.toast('<b>Piuí!</b> O Trem de Biscoito atropelou a faixa!', '#ffd36b', 2.5); break;
        // ── Mundo 6 ──
        case 'eruptWarn': this.first('erupt', '<b>O vulcão vai cuspir caramelo!</b> Onde tem o X vai cair uma bolha: doce atingido gruda um tempinho.', '#ffb84a'); break;
        case 'erupt': if (ev.blocked) this.first('block', 'O <b>Guarda-Chuva</b> segurou a bolha de caramelo!', '#ff9ab8'); break;
        case 'caramel': this.first('caramel', 'Doce <b>grudado no caramelo</b> fica parado, mas fica mais pesado de levar.', '#ffb84a'); break;
        case 'quindimBurst': this.first('qburst', 'O <b>Quindim</b> adora calor: a bolha virou açúcar extra!', '#ffd36b'); break;
        case 'chew': this.first('chew', 'O <b>Cupim</b> está roendo um doce! Derrube-o antes que ele acabe.', '#ff8fb3'); break;
        case 'unroll': this.first('unroll', 'O <b>Tatu-Bola</b> se desenrolou: agora os tiros machucam de verdade!', '#ffd36b'); break;
        case 'ember': if (ev.s.length) this.first('ember', 'A <b>Formiga-Brasa</b> soltou faíscas e grudou caramelo nos doces em volta.', '#ff8fb3'); break;
        case 'sting': this.first('sting', 'O <b>General</b> ferroou um doce com caramelo! O Guarda-Chuva também protege da ferroada.', '#ff8fb3'); break;
        case 'chuva': this.hud.toast('<b>Chuva de Groselha!</b> O vulcão esfriou e os doces se soltaram.', '#ff9ab8', 3); break;
        // ── Mundo 5 ──
        case 'blizzard': if (ev.on) this.first('bliz', '<b>Nevasca!</b> Os doces longe do <b>Chocolate Quente</b> vão congelar.', '#9ad8ff'); break;
        case 'frozen': this.first('frozen', 'Doce <b>congelado</b> fica parado até derreter. Chocolate Quente perto protege do frio!', '#9ad8ff'); break;
        case 'iceFreeze': this.first('icefz', 'Três cubinhos do <b>Picolé</b> e a formiga vira estátua de gelo!', '#9ad8ff'); break;
        case 'scoop': this.first('scoop', 'A <b>Casquinha</b> derrubou uma bola de sorvete na cabeça de quem tentou levá-la!', '#ffb8d0'); break;
        case 'skate': this.first('skate', 'A <b>Patinadora</b> troca de faixa deslizando. Tenha atiradores em várias faixas!', '#ff8fb3'); break;
        case 'flea': this.first('flea', 'A <b>Pulga-da-Neve</b> pula por cima dos doces! Atiradores perto do bolo pegam ela.', '#ff8fb3'); break;
        case 'baraoBlow': this.first('blow', 'O <b>Barão</b> soprou gelo nos doces! Chocolate Quente perto protege do sopro.', '#9ad8ff'); break;
        case 'sol': this.hud.toast('<b>Sol de Verão!</b> O gelo derreteu e a nevasca parou um tempinho.', '#ffd36b', 3); break;
        case 'dodge': this.first('dodge', 'A formiga sentiu o cheiro do <b>limão</b> e trocou de faixa!', '#ffe36b'); break;
        case 'turn': this.first('turn', 'Nas <b>curvas da trilha</b> as formigas trocam de faixa. Fique de olho nas setas!', '#ffd36b'); break;
        case 'trail': this.first('trail', 'A <b>Batedora</b> deixou cheiro na faixa: as próximas formigas correm mais.', '#ff8fb3'); break;
        case 'shove': this.first('shove', 'A <b>Soldado</b> empurrou o doce para trás!', '#ff8fb3'); break;
        case 'hop': this.first('hop', 'O <b>Grilo</b> pulou por cima do doce!', '#ff8fb3'); break;
        case 'leafDrop': this.first('leaf', 'A folha da <b>Saúva</b> caiu: agora ela é igual às outras.', '#8fe3b0'); break;
        case 'munchStart': this.first('munch', 'A <b>Dona Lagarta</b> está comendo o doce! Acerte-a para ela soltar.', '#ff8fb3'); break;
        case 'cocoon': this.hud.toast('Ela virou <b>casulo</b>: nada a acerta agora. Prepare-se!', '#c8a8ff', 3.5); break;
        case 'hatch': this.hud.toast('<b>Borboleta-Rainha!</b> Ela voa trocando de faixa: espalhe atiradores.', '#c8a8ff', 4); break;
        case 'bossAngry': this.hud.toast('<b>O Sargento ficou bravo!</b> Agora ele marcha mais rápido.', '#ff8fb3', 3); break;
        case 'bossRaise': this.hud.toast('Ele levantou a colher: <b>acerte agora!</b>', '#ffd36b', 1.6); break;
        case 'won': this.endT = 0; audio.stinger('victory'); this.celebrate(); break;
        case 'lost': this.endT = 0; audio.stinger('defeat'); break;
        default: break;
      }
    }
  }

  private shown = new Set<string>();
  private first(key: string, html: string, color: string) { if (this.shown.has(key)) return; this.shown.add(key); this.hud.toast(html, color, 3.5); }

  private celebrate() {
    for (const a of this.view.sweets.values()) { a.sq.x = 0.7; this.view.fx.hearts(a.m.root.position.clone().add(new THREE.Vector3(0, 0.8, 0)), 1); }
    this.view.fx.confetti(new THREE.Vector3(-2, 1, 0), 60);
    this.view.fx.confetti(new THREE.Vector3(2, 1, 0), 60);
  }

  private finish() {
    this.ended = true;
    this.stage.hover.visible = false;
    const r = this.b.result();
    this.h.end({ win: this.b.state === 'won', stars: r.stars, whole: r.whole, obj: r.obj, checkpoint: this.b.checkpoint, battle: this.b });
  }
}

// ───────────────────────── tutorial ─────────────────────────
class Tutor {
  step = 0;
  t = 0;
  done = new Set<string>();
  constructor(public s: BattleScene) {}
  private at(x: number, z: number, y = 0.2) { const p = this.s.stage.toScreen(new THREE.Vector3(x - 4, y, z - 2)); return p; }
  private card(id: SweetId) { const el = this.s.hud.cards.get(id); if (!el) return null; const r = el.getBoundingClientRect(); const o = this.s.hud.el.getBoundingClientRect(); return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height * 0.55 }; }
  once(key: string, fn: () => void) { if (!this.done.has(key)) { this.done.add(key); fn(); } }
  update(dt: number) {
    const s = this.s, b = s.b, hud = s.hud, lv = b.level.id;
    this.t += dt;
    let hint: [string, number, number] | null = null;
    if (lv === '1-1') {
      const placed = b.sweets.length > 0;
      const cube = b.cubes.find((c) => c.state === 'rest' || (c.state === 'fall' && c.y < 1.5));
      if (b.stats.placed === 0 && b.sugar < 100 && cube) { const p = this.at(cube.x, cube.z, cube.y); hint = ['Toque no torrão de açúcar', p.x, p.y]; }
      else if (!placed && hud.selected !== 'cupcake') { const p = this.card('cupcake'); if (p) hint = ['Toque no Cupcake', p.x, p.y]; }
      else if (!placed) { const p = this.at(1, 2); hint = ['Agora toque aqui no tabuleiro', p.x, p.y]; }
      else if (b.stats.placed === 1 && b.sugar >= 100 && this.t > 4) { const p = this.card('cupcake'); if (p) hint = ['Mais um Cupcake!', p.x, p.y]; }
      if (placed) this.once('shoot', () => hud.toast('Ele atira sozinho! Continue pegando açúcar e coloque mais Cupcakes.', '#8fe3b0', 4));
    }
    if (lv === '1-2' && !b.sweets.some((x) => x.type === 'algodao')) {
      if (hud.selected !== 'algodao') { const p = this.card('algodao'); if (p && b.sugar >= 50) hint = ['O Algodão-Doce faz açúcar', p.x, p.y]; }
      else { const p = this.at(0, 2); hint = ['Ponha na coluna da esquerda', p.x, p.y]; }
    }
    if (lv === '1-3') this.once('pdm', () => hud.toast('O <b>Pão de Mel</b> é pesado: só sai do lugar com 3 formigas. Ponha na frente!', '#ffd36b', 5));
    if (lv === '1-4') this.once('brig', () => hud.toast('O <b>Brigadeiro</b> cochila até a formiga chegar perto. Aí ele rola!', '#ffd36b', 5));
    if (lv === '1-5') {
      const brig = b.sweets.find((x) => x.type === 'brigadeiro' && x.state === 'idle');
      const card = b.cards.find((c) => c.id === 'beijinho');
      if (brig && card && card.cd <= 0 && b.sugar >= card.cost && b.stats.weddings === 0) {
        if (hud.selected !== 'beijinho') { const p = this.card('beijinho'); if (p) hint = ['Pegue o Beijinho…', p.x, p.y]; }
        else { const p = this.at(brig.x, brig.z, 0.4); hint = ['…e solte em cima do Brigadeiro!', p.x, p.y]; }
      }
      if (b.stats.weddings === 0) this.once('wed', () => hud.toast('Ponha um <b>Beijinho em cima de um Brigadeiro</b>: eles se casam!', '#ffd36b', 5));
    }
    if (lv === '2-1') this.once('turns', () => hud.toast('Novo lugar, novas trilhas: veja as <b>setas</b> no tabuleiro. Nelas as formigas trocam de faixa.', '#ffd36b', 6));
    if (lv === '2-2') {
      const card = b.cards.find((c) => c.id === 'limao');
      if (card && !b.sweets.some((x) => x.type === 'limao') && b.sugar >= card.cost && card.cd <= 0) {
        if (hud.selected !== 'limao') { const p = this.card('limao'); if (p) hint = ['A Bala de Limão espanta as formigas', p.x, p.y]; }
        else { const p = this.at(6, 2); hint = ['Ponha onde elas devem desviar', p.x, p.y]; }
      }
      if (b.stats.dodges > 0) this.once('spat', () => hud.toast('Agora a <b>Espátula</b>: toque nela, depois num doce e na casa nova.', '#8fe3b0', 6));
    }
    if (lv === '2-3') this.once('pop', () => hud.toast('A <b>Pipoqueira</b> joga pipoca por cima das folhas das Saúvas.', '#ffd36b', 5));
    if (lv === '2-4') this.once('juj', () => hud.toast('A <b>Jujuba</b> é um trampolim: ponha na frente e veja as formigas voarem!', '#ffd36b', 5));
    if (lv === '2-5') this.once('pac', () => hud.toast('A <b>Paçoca</b> fica no chão e prende as formigas. Em cima de um Brigadeiro, eles se casam!', '#ffd36b', 6));
    if (lv === '4-1') {
      const card = b.cards.find((c) => c.id === 'vela');
      if (card && b.stats.velas === 0 && b.sugar >= card.cost && card.cd <= 0) {
        if (hud.selected !== 'vela') { const p = this.card('vela'); if (p) hint = ['A Vela ilumina o escuro', p.x, p.y]; }
        else { const p = this.at(4, 2); hint = ['Acenda aqui no meio', p.x, p.y]; }
      }
      this.once('night', () => hud.toast('É noite no bosque: <b>no escuro os atiradores não enxergam</b> as formigas. Acenda <b>Velas</b>!', '#c8b8ff', 6));
    }
    if (lv === '4-2') this.once('estrela', () => hud.toast('A <b>Bala Estrela</b> enxerga no escuro e acende uma luzinha onde a estrela cai.', '#ffd36b', 5));
    if (lv === '4-3') this.once('pirulito', () => hud.toast('O <b>Pirulito Hipnótico</b> faz as formigas da frente andarem para trás (se tiver luz para elas verem).', '#ff9ad8', 6));
    if (lv === '4-4') this.once('suspiro', () => hud.toast('O <b>Suspiro</b> boceja e faz dormir quem está perto, até no escuro. E a <b>Lua Cheia</b> ilumina tudo!', '#c8b8ff', 6));
    if (lv === '7-1') {
      const card = b.cards.find((c) => c.id === 'wafer');
      const hs = b.level.holes ?? [];
      const free = hs.find(([r, c]) => !b.grid[r][c]);
      if (card && free && b.sugar >= card.cost && card.cd <= 0 && b.stats.sealed === 0) {
        if (hud.selected !== 'wafer') { const p = this.card('wafer'); if (p) hint = ['O Wafer é pesado: tampa bueiros', p.x, p.y]; }
        else { const p = this.at(free[0], free[1]); hint = ['Ponha em cima do bueiro', p.x, p.y]; }
      }
      this.once('holes', () => hud.toast('Na vila tem <b>bueiros</b>: formigas saem por eles no meio do caminho! Tampe com doces pesados.', '#e8b870', 6));
    }
    if (lv === '7-2') this.once('gengibre', () => hud.toast('O <b>Boneco de Gengibre</b> joga um disco que vai e volta, acertando todo mundo duas vezes.', '#e8b870', 5));
    if (lv === '7-3') this.once('biscoitoSorte', () => hud.toast('O <b>Biscoito da Sorte</b> se abre de vez em quando com uma surpresa: açúcar, estrelinhas ou pressa!', '#ffd36b', 6));
    if (lv === '7-4') this.once('macaron', () => hud.toast('O <b>Macaron</b> morde forte quem chega bem perto. E chegou o <b>Trem de Biscoito</b>!', '#ffb8d0', 6));
    if (lv === '81-1') {
      this.once('spin', () => hud.toast('No banquete a <b>mesa gira</b>: de tempos em tempos todos os doces parados passam para a faixa vizinha. Espalhe defesas por todas!', '#ffd36b', 7));
      this.once('trufa', () => hud.toast('Você ganhou a <b>Trufa de Chocolate</b>: tiro lento e fortíssimo na formiga mais forte!', '#c8905a', 5));
    }
    if (lv === '81-2') this.once('manjar', () => hud.toast('O <b>Manjar de Coco</b> solta ondas que deixam a faixa toda lenta.', '#e8f4ff', 5));
    if (lv === '81-3') this.once('sonho', () => hud.toast('O <b>Sonho</b> demora, mas faz torrões dourados que valem o dobro.', '#ffd36b', 5));
    if (lv === '81-4') this.once('pave', () => hud.toast('O <b>Pavê</b> é a muralha mais pesada: precisa de cinco formigas para levar!', '#c8905a', 5));
    if (lv === '81-5') this.once('spin5', () => hud.toast('Aqui a mesa gira <b>mais vezes</b>. Doces em todas as faixas!', '#ffd36b', 6));
    if (lv === '51-1') {
      this.once('cave', () => hud.toast('Na caverna o teto <b>desmorona</b>: onde aparecer o X vai cair uma pedra de rapadura. Em casa vazia ela vira açúcar!', '#e8a860', 7));
      this.once('balaDeCoco', () => hud.toast('Você ganhou a <b>Bala de Coco</b>: o tiro atravessa duas formigas!', '#fff0f4', 5));
    }
    if (lv === '51-2') this.once('rapadura', () => hud.toast('A <b>Rapadura</b> é pesadíssima (quatro formigas para levar) e aguenta os desmoronamentos.', '#e8a860', 6));
    if (lv === '51-3') this.once('pamonha', () => hud.toast('A <b>Pamonha</b> solta dois torrões de açúcar de uma vez.', '#ffd860', 5));
    if (lv === '51-4') this.once('quebraQueixo', () => hud.toast('O <b>Quebra-Queixo</b> deixa tonta a formiga que tenta mordê-lo.', '#fff0f4', 5));
    if (lv === '51-5') this.once('cave5', () => hud.toast('Aqui o teto desmorona <b>mais vezes</b>. Rapaduras nos lugares certos salvam a defesa!', '#e8a860', 6));
    if (lv === '21-1') {
      this.once('belts', () => hud.toast('Na fábrica tem <b>esteiras</b>: de tempos em tempos elas andam e levam os doces parados uma casa para trás. Em cima delas as formigas correm mais!', '#ff9ad8', 7));
      this.once('confete', () => hud.toast('Você ganhou o <b>Confete de Chocolate</b>: rajadas de três confetes!', '#ffd84d', 5));
    }
    if (lv === '21-2') this.once('chiclete', () => hud.toast('O <b>Chiclete de Bola</b> prende a formiga da frente numa bolha. Ponha no meio da faixa.', '#ff9ad8', 6));
    if (lv === '21-3') this.once('mariaMole', () => hud.toast('A <b>Maria-Mole</b> é uma muralha borrachuda: quem agarra leva um BOING para trás.', '#ffd0e0', 6));
    if (lv === '21-4') this.once('pudim', () => hud.toast('O <b>Pudim</b> arremessa por cima de escudos e muros, e deixa todo mundo lento.', '#ffd88a', 6));
    if (lv === '21-5') this.once('belts5', () => hud.toast('<b>Todas as faixas são esteiras</b> e elas andam mais rápido. Planeje de trás para a frente!', '#ff9ad8', 6));
    if (lv === '8-1') {
      const card = b.cards.find((c) => c.id === 'olhoSogra');
      const tn = (b.level.tunnels ?? [])[0];
      if (card && tn && !b.sweets.some((x) => x.type === 'olhoSogra') && b.sugar >= card.cost && card.cd <= 0) {
        if (hud.selected !== 'olhoSogra') { const p = this.card('olhoSogra'); if (p) hint = ['O Olho de Sogra paralisa quem sai do túnel', p.x, p.y]; }
        else { const p = this.at(tn[2], Math.max(0, tn[3] - 1)); hint = ['Ponha perto da saída do túnel', p.x, p.y]; }
      }
      this.once('tunnels', () => hud.toast('No formigueiro tem <b>túneis</b>: as formigas entram numa faixa e saem em outra! Vigie as saídas.', '#e8b870', 6));
    }
    if (lv === '8-2') this.once('camafeu', () => hud.toast('O <b>Camafeu</b> joga castanhas que quebram em pedacinhos e acertam as formigas de trás.', '#ffd36b', 5));
    if (lv === '8-3') this.once('cajuzinho', () => hud.toast('O <b>Cajuzinho</b> dá açúcar extra, e cada vez mais. Plante no fundo, longe das formigas!', '#ffb86b', 6));
    if (lv === '8-4') this.once('paoDeLo', () => hud.toast('O <b>Pão de Ló</b> é fofinho e enorme: demora muito para levarem. E chegou a <b>Chuva de Arroz</b>!', '#ffd0e4', 6));
    if (lv === '6-1') {
      const card = b.cards.find((c) => c.id === 'guardaChuva');
      if (card && !b.sweets.some((x) => x.type === 'guardaChuva') && b.sugar >= card.cost && card.cd <= 0) {
        if (hud.selected !== 'guardaChuva') { const p = this.card('guardaChuva'); if (p) hint = ['O Guarda-Chuva segura as bolhas', p.x, p.y]; }
        else { const p = this.at(2, 2); hint = ['Ponha no meio dos seus doces', p.x, p.y]; }
      }
      this.once('volcano', () => hud.toast('O <b>vulcão</b> cospe bolhas de caramelo: os doces atingidos grudam. O <b>Guarda-Chuva</b> protege as casas em volta!', '#ffb84a', 6));
    }
    if (lv === '6-2') this.once('balaPicante', () => hud.toast('A <b>Bala Picante</b> cospe bolinhas de fogo que estouram e queimam as formigas vizinhas.', '#ff8a5a', 5));
    if (lv === '6-3') this.once('peDeMoleque', () => hud.toast('O <b>Pé de Moleque</b> é pesadão e espeta quem tenta levá-lo. E os cupins têm dificuldade de roer!', '#ffd36b', 6));
    if (lv === '6-4') this.once('quindim', () => hud.toast('O <b>Quindim</b> faz açúcar e, se a bolha de caramelo cair nele, dá açúcar extra! E chegou a <b>Chuva de Groselha</b>.', '#ffd36b', 6));
    if (lv === '5-1') {
      const card = b.cards.find((c) => c.id === 'chocolateQuente');
      if (card && b.stats.quentes === 0 && b.sugar >= card.cost && card.cd <= 0) {
        if (hud.selected !== 'chocolateQuente') { const p = this.card('chocolateQuente'); if (p) hint = ['O Chocolate Quente esquenta os vizinhos', p.x, p.y]; }
        else { const p = this.at(2, 2); hint = ['Ponha no meio dos seus doces', p.x, p.y]; }
      }
      this.once('ice', () => hud.toast('Nas <b>pistas de gelo</b> os bichos escorregam rápido, mas cada tiro os empurra para trás!', '#9ad8ff', 6));
    }
    if (lv === '5-2') this.once('picole', () => hud.toast('O <b>Picolé</b> atira cubinhos de gelo que deixam as formigas lentas e até congelam.', '#9ad8ff', 5));
    if (lv === '5-3') this.once('casquinha', () => hud.toast('A <b>Casquinha</b> derruba uma bola na cabeça de quem tentar levá-la. As bolas crescem de novo!', '#ffb8d0', 6));
    if (lv === '5-4') this.once('napolitano', () => hud.toast('O <b>Napolitano</b> solta três torrões de açúcar de uma vez. E o <b>Sol de Verão</b> derrete todo o gelo!', '#ffd36b', 6));
    if (lv === '3-1') {
      const liq = b.level.liquid ?? [];
      const card = b.cards.find((c) => c.id === 'rosquinha');
      if (card && b.stats.boias === 0 && b.sugar >= card.cost && card.cd <= 0) {
        if (hud.selected !== 'rosquinha') { const p = this.card('rosquinha'); if (p) hint = ['A Rosquinha Boia flutua na calda', p.x, p.y]; }
        else { const p = this.at(1, liq[0] ?? 1); hint = ['Ponha na faixa de chocolate derretido', p.x, p.y]; }
      }
      this.once('calda', () => hud.toast('Algumas faixas viraram <b>calda</b>: ponha uma <b>Rosquinha Boia</b> e depois o doce em cima dela!', '#ffd36b', 6));
    }
    if (lv === '3-2') this.once('churros', () => hud.toast('O <b>Churros</b> atravessa todas as formigas da faixa e acerta até quem voa.', '#ffd36b', 5));
    if (lv === '3-3') this.once('ddl', () => hud.toast('O <b>Doce de Leite</b> faz uma poça grudenta na frente: as formigas andam devagarinho nela.', '#ffd36b', 6));
    if (lv === '3-4') this.once('bombom', () => hud.toast('O <b>Bombom Surpresa</b> explode quando as formigas tentam levá-lo. Deixe que peguem!', '#ffd36b', 6));
    if (lv === '3-5') this.once('colher', () => hud.toast('A <b>Colher de Pau</b> da vovó atordoa todas as formigas no chão de uma vez.', '#ffd36b', 5));
    hud.hint(hint ? hint[0] : null, hint?.[1], hint?.[2]);
  }
}
export { ANTS };
