/**
 * DOCE DEFESA — até que a formiga nos separe. Uchihadam Production.
 */
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import './ui/ui.css';
import { App } from './game/app';

declare global {
  interface Window { __app?: App; __ready?: boolean }
}

async function boot() {
  const p = new URLSearchParams(location.search);
  const container = document.getElementById('app')!;
  if (p.has('ui')) { const { uiPreview } = await import('./ui/preview'); return uiPreview(container, p.get('ui') || 'menu'); }
  if (p.has('audiolab')) { const { audioLab } = await import('./audio/lab'); return audioLab(container); }
  await Promise.all([document.fonts.load('700 40px Fredoka'), document.fonts.load('800 16px Nunito')]).catch(() => {});
  const app = new App(container);
  window.__app = app;
  window.__ready = true;
  // o jogo instalado: cópia offline + atualização automática (só no site publicado)
  let top = false;
  try { top = window.top === window.self; } catch { top = false; }
  const secure = location.protocol === 'https:' || location.hostname === 'localhost';
  if (import.meta.env.PROD && 'serviceWorker' in navigator && secure && top) {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('./sw.js').catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) app.screens.toast('Versão nova baixada! Ela entra na próxima vez que abrir o jogo.'); });
  }
  try {
    const prev = localStorage.getItem('doce-defesa.version');
    if (prev && prev !== __BUILD__) setTimeout(() => app.screens.toast('O jogo foi atualizado!'), 9000);
    localStorage.setItem('doce-defesa.version', __BUILD__);
  } catch { /* armazenamento bloqueado */ }
  // atalhos de desenvolvimento: ?play=1-3 (direto numa fase), ?map, ?skip, ?cine=intro
  if (p.has('play') || p.has('map')) {
    const { newSave } = await import('./core/save');
    const { LEVELS, LEVEL_BY_ID, CARD_ORDER, ANTS } = await import('./data/defs');
    await import('./data/extras');
    const s = newSave(2);
    s.flags.intro = true;
    s.unlocked = ['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'rosquinha', 'churros', 'doceDeLeite', 'bombom', 'vela', 'estrela', 'pirulito', 'suspiro'];
    s.tamandua = true;
    s.colher = true;
    s.lua = true;
    s.sol = true;
    s.chuva = true;
    s.trem = true;
    s.arroz = true;
    s.power = true;
    s.coins = Number(p.get('coins') ?? 0);
    const all = p.get('done') === 'all';
    for (const l of LEVELS) if (all || p.get('done')?.split(',').includes(l.id)) s.levels[l.id] = { stars: 3, best: 3, obj: true, whole: true };
    if (all) { s.seenAnts = Object.keys(ANTS); s.seenSweets = [...CARD_ORDER]; s.unlocked = [...CARD_ORDER]; for (const c of ['world2', 'world3', 'world4', 'world5', 'world6', 'world7', 'world8', 'final', 'world21']) s.flags['cine:' + c] = true; s.best = { inf: 17 }; s.dailyWins = 3; }
    // Modo Difícil: ?hard (liga o modo), ?hdone=all|1-1,1-2 (fases vencidas no difícil), ?gold (Bolo de Ouro)
    if (p.has('hard')) s.hardOn = true;
    if (p.has('hdone')) { const hd = p.get('hdone')!; s.hard = {}; for (const l of LEVELS) if (hd === 'all' || hd.split(',').includes(l.id)) s.hard[l.id] = { stars: 2, best: 2, obj: false, whole: false }; }
    if (p.has('gold')) s.flags['hard:all'] = true;
    if (p.has('nogold')) s.unlocked = s.unlocked.filter((c) => !['cupcakeOuro', 'algodaoArcoIris', 'boloDeRolo', 'estrelaCadente'].includes(c));
    app.save = s;
    await app.screens.gate();
    const { audio } = await import('./audio');
    await audio.unlock();
    const { renderThumbs } = await import('./view/thumbs');
    await renderThumbs(['cupcake', 'algodao', 'paoDeMel', 'brigadeiro', 'beijinho', 'limao', 'pipoqueira', 'jujuba', 'pacoca', 'casadinho', 'brigPacoca', 'operaria', 'tampinha', 'mineira', 'sargento', 'batedora', 'sauva', 'soldado', 'grilo', 'lagarta', 'rosquinha', 'churros', 'doceDeLeite', 'bombom', 'vespa', 'correicao', 'besouro', 'besourao', 'vela', 'estrela', 'pirulito', 'suspiro', 'sombra', 'mariposa', 'aranhinha', 'aranha', 'cupcakeOuro', 'algodaoArcoIris', 'boloDeRolo', 'estrelaCadente']);
    if (p.has('play')) { const id = p.get('play') || '1-1'; const ld = p.get('load')?.split(',') as never[] | undefined; app.play(id, ld ?? LEVEL_BY_ID.get(id)!.cards.filter((c) => s.unlocked.includes(c)).slice(0, 8)); }
    else if (p.has('card')) { app.map(); void app.levelCard(p.get('card')!); }
    else if (p.has('extras')) { app.map(); app.extras(p.get('extras') || undefined); }
    else app.map();
    return;
  }
  if (p.has('cine')) { await app.screens.gate(); const { audio } = await import('./audio'); await audio.unlock(); const cn = p.get('cine'); if (cn === 'world2' || cn === 'world3' || cn === 'world4' || cn === 'world5' || cn === 'world6' || cn === 'world7' || cn === 'world8' || cn === 'final' || cn === 'world21' || cn === 'world51' || cn === 'world81') await app.playWorldCine(cn); else await app.playIntro(); app.menu(); return; }
  await app.boot(p.has('skip'));
}

boot().catch((e) => {
  console.error(e);
  const el = document.createElement('pre');
  el.style.cssText = 'position:fixed;inset:20px;color:#f88;font:12px monospace;white-space:pre-wrap;z-index:999';
  el.textContent = 'Doce Defesa não conseguiu começar:\n' + (e?.stack ?? e);
  document.body.appendChild(el);
});
