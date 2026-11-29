/**
 * HUD da batalha: pote de açúcar, cartas do forno, receita (ondas), bolo, poder, pausa e velocidade.
 * No celular em pé, as cartas ficam embaixo; deitado ou no PC, ficam em cima.
 */
import type { Battle } from '../sim/battle';
import { ANTS, SWEETS, type SweetId } from '../data/defs';

const CSS = `
.hud{position:absolute;inset:0;pointer-events:none;font-family:Fredoka,'Trebuchet MS',sans-serif;color:#fff;user-select:none;-webkit-user-select:none}
.hud *{box-sizing:border-box}
.hud .tl{position:absolute;left:max(10px,env(safe-area-inset-left));top:max(8px,env(safe-area-inset-top));display:flex;gap:8px;align-items:flex-start}
.hud .tr{position:absolute;right:max(10px,env(safe-area-inset-right));top:max(8px,env(safe-area-inset-top));display:flex;gap:8px;align-items:flex-start}
.hud .pill{pointer-events:auto;background:rgba(48,24,20,.74);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border-radius:16px;padding:6px 14px 6px 8px;display:flex;align-items:center;gap:8px;font-weight:600;font-size:clamp(18px,2.6vmin,26px);font-variant-numeric:tabular-nums;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.14),0 4px 14px rgba(0,0,0,.25)}
.hud .sugar .cube{width:1.35em;height:1.35em;border-radius:22%;background:linear-gradient(145deg,#fff,#ffe3ee 55%,#f6c2d4);box-shadow:inset -3px -3px 0 rgba(0,0,0,.08),0 0 12px rgba(255,220,240,.9)}
.hud .sugar.pop{animation:hpop .35s ease}
.hud .sugar.deny{animation:hshake .35s ease;box-shadow:inset 0 0 0 2px #ff6f8a}
@keyframes hpop{40%{transform:scale(1.14)}}
@keyframes hshake{20%,60%{transform:translateX(-5px)}40%,80%{transform:translateX(5px)}}
.hud .oven{pointer-events:auto;display:flex;gap:6px;background:rgba(48,24,20,.74);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);padding:6px;border-radius:16px;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.14),0 4px 14px rgba(0,0,0,.25)}
.hud .card{--w:clamp(46px,8.4vmin,74px);position:relative;width:var(--w);border-radius:12px;background:linear-gradient(#fff7f2,#f2d6c8);overflow:hidden;display:flex;flex-direction:column;align-items:center;padding-bottom:3px;box-shadow:0 3px 0 #b8867a;cursor:pointer;transition:transform .12s;touch-action:none}
.hud .card img{width:calc(var(--w) - 6px);height:calc(var(--w) - 6px);display:block;position:relative;z-index:1;pointer-events:none;filter:drop-shadow(0 2px 2px rgba(0,0,0,.2))}
.hud .card span{font-size:calc(var(--w) * .2);font-weight:700;color:#5a2a1e;line-height:1;z-index:1;display:flex;align-items:center;gap:3px}
.hud .card span i{width:.8em;height:.8em;border-radius:2px;background:#fff;box-shadow:inset -1px -1px 0 rgba(0,0,0,.15),0 0 0 1px #e8c0cc;display:inline-block}
.hud .card .bake{position:absolute;inset:0;background:linear-gradient(0deg,rgba(80,40,30,.6),rgba(80,40,30,.35));transform-origin:top;z-index:2}
.hud .card.poor img{filter:grayscale(.7) brightness(.85)}
.hud .card.poor span{color:#b0706a}
.hud .card.sel{transform:translateY(-6px) scale(1.05);box-shadow:0 3px 0 #b8867a,0 0 0 3px #ffd36b,0 0 18px rgba(255,211,107,.9)}
.hud .card.ready{animation:ready .5s ease}
@keyframes ready{40%{transform:scale(1.12)}}
.hud .btn{pointer-events:auto;width:clamp(42px,6.4vmin,54px);height:clamp(42px,6.4vmin,54px);border-radius:14px;border:0;background:linear-gradient(#fff6f0,#f0d0c2);box-shadow:0 3px 0 #b8867a;display:grid;place-items:center;cursor:pointer;color:#5a2a1e}
.hud .btn:active{transform:translateY(2px);box-shadow:0 1px 0 #b8867a}
.hud .btn svg{width:56%;height:56%}
.hud .btn.on{background:linear-gradient(#ffe9a8,#ffc85a);box-shadow:0 3px 0 #b8862a}
.hud .recipe{background:rgba(255,248,240,.92);color:#5a2a1e;border-radius:14px;padding:6px 10px;font-size:clamp(11px,1.6vmin,14px);font-weight:600;display:flex;gap:6px;align-items:center;box-shadow:0 3px 0 rgba(0,0,0,.15)}
.hud .recipe .st{display:flex;align-items:center;gap:4px;opacity:.55}
.hud .recipe .st i{width:.95em;height:.95em;border-radius:50%;border:2px solid #d9a08a;display:inline-block}
.hud .recipe .st.done{opacity:1}.hud .recipe .st.done i{background:#8fd4a8;border-color:#5fb080}
.hud .recipe .st.now{opacity:1;color:#d8406a}.hud .recipe .st.now i{border-color:#ff6f9a;background:#ffd1e0;animation:hblink 1s infinite}
.hud .recipe .st.fin.now{color:#c03a1a}
@keyframes hblink{50%{opacity:.4}}
.hud .bl{position:absolute;left:max(10px,env(safe-area-inset-left));bottom:max(10px,env(safe-area-inset-bottom));display:flex;gap:8px;align-items:center}
.hud .cake{font-size:clamp(15px,2.2vmin,19px);padding:6px 12px}
.hud .slices{display:flex;gap:3px}
.hud .slices i{width:.9em;height:.9em;clip-path:polygon(50% 100%,0 0,100% 0);background:linear-gradient(#fff,#ffd1e0);border-radius:2px}
.hud .slices i.off{background:rgba(255,255,255,.18)}
.hud .slices i.away{background:#ff8fb3;animation:hblink .5s infinite}
.hud .power{pointer-events:auto;position:absolute;right:max(12px,env(safe-area-inset-right));bottom:max(12px,env(safe-area-inset-bottom));width:clamp(64px,10vmin,86px);height:clamp(64px,10vmin,86px);border-radius:50%;border:0;cursor:pointer;background:conic-gradient(#ffd36b calc(var(--p,0)*1%),rgba(48,24,20,.7) 0);padding:5px;box-shadow:0 4px 14px rgba(0,0,0,.35)}
.hud .power b{display:grid;place-items:center;width:100%;height:100%;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff 0,#ffe3ee 30%,#ff8fb3 75%);color:#7a2a44;font-size:clamp(9px,1.4vmin,12px);font-weight:700;text-align:center;line-height:1.05;overflow:hidden;position:relative}
.hud .power b::before{content:"";position:absolute;inset:0;background:radial-gradient(circle,transparent 30%,rgba(0,0,0,0) 31%),repeating-conic-gradient(#ff4f8a 0 8deg,#4fc8ff 8deg 16deg,#ffd84d 16deg 24deg,#8fe388 24deg 32deg);opacity:.25}
.hud .power.ready{animation:pulse 1s infinite}
.hud .power.aim{box-shadow:0 0 0 4px #fff,0 0 24px #ffd36b}
.hud .power[hidden]{display:none}
.hud .power.tam b{background:radial-gradient(circle at 35% 30%,#fff 0,#e8f6d8 30%,#8fd48a 75%);color:#2a5a2a}
.hud .power.tam b::before{background:repeating-conic-gradient(#c88a5a 0 10deg,#e8b88a 10deg 20deg);opacity:.25}
.hud .power.spoon b{background:radial-gradient(circle at 35% 30%,#fff 0,#fbe8d0 30%,#d8a46a 75%);color:#5a2a0e}
.hud .power.moon b{background:radial-gradient(circle at 35% 30%,#fff 0,#fff6d8 30%,#b8a8ff 75%);color:#2a1a5a}
.hud .power.train b{background:radial-gradient(circle at 35% 30%,#fff 0,#ffe0b0 30%,#c8803a 75%);color:#4a2008}
.hud .power.train b::before{background:repeating-linear-gradient(90deg,#8a5230 0 5px,transparent 5px 11px);opacity:.25}
.hud .power.rice b{background:radial-gradient(circle at 35% 30%,#fff 0,#fff4f8 35%,#f2a8c8 80%);color:#7a1a48}
.hud .power.rice b::before{background:radial-gradient(circle,#fff 0 1.5px,transparent 2px) 0 0/8px 8px;opacity:.6}
.hud .power.rain b{background:radial-gradient(circle at 35% 30%,#fff 0,#ffd8e8 30%,#e8508a 75%);color:#5a0a2a}
.hud .power.rain b::before{background:repeating-linear-gradient(105deg,#ff5a8a 0 3px,transparent 3px 12px);opacity:.3}
.hud .power.sun b{background:radial-gradient(circle at 35% 30%,#fff 0,#fff3b0 30%,#ffa82a 75%);color:#6a2a00}
.hud .power.sun b::before{background:repeating-conic-gradient(#ffd84a 0 15deg,transparent 15deg 30deg);opacity:.35}
.hud .power.moon b::before{background:radial-gradient(circle,#ffe9a0 0 30%,transparent 31%);opacity:.35}
.hud .power.spoon b::before{background:repeating-linear-gradient(90deg,#b07040 0 6px,#d8a46a 6px 12px);opacity:.25}
.hud .card.tool{background:linear-gradient(#eef8f2,#cfe8dc);box-shadow:0 3px 0 #7fa894}
.hud .card.tool svg{width:calc(var(--w) - 14px);height:calc(var(--w) - 10px);position:relative;z-index:1}
.hud .card.tool.on{transform:translateY(-6px) scale(1.05);box-shadow:0 3px 0 #7fa894,0 0 0 3px #8fe3b0,0 0 18px rgba(143,227,176,.9)}
.hud .card.tool[hidden]{display:none}
@keyframes pulse{50%{transform:scale(1.08)}}
.hud .banner{position:absolute;left:50%;top:32%;transform:translate(-50%,-50%) scale(.6);opacity:0;text-align:center;pointer-events:none;transition:none}
.hud .banner.show{animation:banner 2.4s cubic-bezier(.2,1.4,.4,1) forwards}
.hud .banner h2{margin:0;font-size:clamp(34px,8vmin,72px);font-weight:700;color:#fff;-webkit-text-stroke:2px #7a2a44;text-shadow:0 5px 0 #7a2a44,0 10px 24px rgba(0,0,0,.4);letter-spacing:.02em}
.hud .banner p{margin:4px 0 0;font-size:clamp(14px,2.6vmin,22px);color:#ffe9f0;text-shadow:0 2px 6px rgba(0,0,0,.6);font-weight:600}
.hud .banner.fin h2{color:#ffe36b;-webkit-text-stroke-color:#8a3a12;text-shadow:0 5px 0 #8a3a12,0 10px 24px rgba(0,0,0,.4)}
@keyframes banner{0%{opacity:0;transform:translate(-50%,-50%) scale(.5)}15%{opacity:1;transform:translate(-50%,-50%) scale(1.06)}25%{transform:translate(-50%,-50%) scale(1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-60%) scale(1)}}
.hud .toast{position:absolute;left:50%;bottom:calc(max(12px,env(safe-area-inset-bottom)) + 4px);transform:translate(-50%,20px);opacity:0;background:rgba(255,250,246,.97);color:#4a2414;border-radius:999px;padding:9px 18px;font-size:clamp(13px,2vmin,16px);font-weight:600;box-shadow:0 6px 20px rgba(0,0,0,.25),inset 0 0 0 2px var(--c,#ff8fb3);transition:transform .35s cubic-bezier(.2,1.6,.4,1),opacity .25s;max-width:min(560px,calc(100% - 180px));text-align:center}
.hud .toast b{color:#d8406a}
.hud .toast.show{opacity:1;transform:translate(-50%,0)}
.hud .drag{position:fixed;width:64px;height:64px;pointer-events:none;transform:translate(-50%,-80%);filter:drop-shadow(0 6px 8px rgba(0,0,0,.3));z-index:5;display:none}
.hud .hint{position:absolute;pointer-events:none;display:none;z-index:4}
.hud .hint .hand{width:46px;height:46px;transform:translate(-30%,-10%);animation:tap 1.1s ease-in-out infinite}
.hud .hint .bubble{position:absolute;left:50%;bottom:60px;transform:translateX(-50%);background:#fff;color:#5a2a1e;border-radius:14px;padding:8px 12px;font-size:clamp(13px,2vmin,16px);font-weight:600;white-space:nowrap;box-shadow:0 6px 18px rgba(0,0,0,.25)}
.hud .hint .bubble::after{content:"";position:absolute;left:50%;bottom:-7px;margin-left:-7px;border:7px solid transparent;border-bottom:0;border-top-color:#fff}
@keyframes tap{0%,100%{transform:translate(-30%,-10%) scale(1)}50%{transform:translate(-30%,0%) scale(.88)}}
.hud .boss{position:absolute;left:50%;bottom:calc(max(10px,env(safe-area-inset-bottom)) + 4px);transform:translateX(-50%);width:min(340px,36vw);pointer-events:none;display:none;flex-direction:column;align-items:center;gap:3px}
.hud .boss b{font-size:clamp(12px,1.8vmin,15px);text-shadow:0 2px 4px rgba(0,0,0,.6)}
.hud .boss .bar{width:100%;height:12px;border-radius:8px;background:rgba(48,24,20,.75);overflow:hidden;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.2)}
.hud .boss .bar i{display:block;height:100%;width:100%;background:linear-gradient(#ff8a6a,#d8283a);transition:width .2s}
@media (max-width:980px){.hud .recipe .st span{display:none}}
/* celular em pé: forno embaixo */
@media (orientation:landscape) and (max-height:520px){.hud .oven{padding:4px;gap:5px;border-radius:13px}.hud .card{--w:46px;border-radius:10px}}
.hud.portrait .oven{position:absolute;left:50%;bottom:max(8px,env(safe-area-inset-bottom));transform:translateX(-50%)}
.hud.portrait .card{--w:inherit}
.hud.portrait .oven{--w:clamp(48px,13.4vw,68px);gap:5px;padding:5px;max-width:calc(100vw - 16px)}
.hud.portrait .bl{bottom:auto;top:calc(max(8px,env(safe-area-inset-top)) + 50px)}
.hud.portrait .cake{padding:4px 10px;font-size:14px}
.hud.portrait .power{bottom:calc(max(8px,env(safe-area-inset-bottom)) + clamp(48px,13.4vw,68px) + 34px)}
.hud.portrait .recipe .st span{display:none}
.hud.portrait .toast{bottom:calc(max(8px,env(safe-area-inset-bottom)) + clamp(48px,13.4vw,68px) + 30px);max-width:calc(100% - 24px)}
.hud.portrait .boss{bottom:auto;top:calc(max(8px,env(safe-area-inset-top)) + 58px);width:70vw}
.hud.hasboss:not(.portrait) .toast{bottom:calc(max(12px,env(safe-area-inset-bottom)) + 52px)}
`;
const ICON = {
  pause: '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="5" height="16" rx="2" fill="currentColor"/><rect x="14" y="4" width="5" height="16" rx="2" fill="currentColor"/></svg>',
  fast: '<svg viewBox="0 0 24 24"><path d="M3 5l9 7-9 7zM12 5l9 7-9 7z" fill="currentColor"/></svg>',
  hand: '<svg viewBox="0 0 48 48" class="hand"><path d="M18 6a4 4 0 0 1 8 0v14l2-1a4 4 0 0 1 5 2l1 2a4 4 0 0 1 5 3l1 9c1 6-4 11-10 11h-6c-4 0-7-2-9-5l-7-10a3.5 3.5 0 0 1 5-5l5 4z" fill="#fff" stroke="#5a2a1e" stroke-width="2.5" stroke-linejoin="round"/></svg>',
};

const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
let injected = false;
export class Hud {
  el: HTMLElement;
  sugarEl: HTMLElement; ovenEl: HTMLElement; recipeEl: HTMLElement; slicesEl: HTMLElement; powerEl: HTMLButtonElement; bannerEl: HTMLElement; toastEl: HTMLElement; dragEl: HTMLImageElement; hintEl: HTMLElement; bossEl: HTMLElement; speedEl: HTMLButtonElement; spatulaEl!: HTMLElement;
  cards = new Map<SweetId, HTMLElement>();
  selected: SweetId | null = null;
  private lastSugar = -1;
  private toastT = 0;
  private portrait = false;
  onPause = () => {};
  onSpeed = () => {};
  onPower = () => {};
  onCardDown: (id: SweetId, e: PointerEvent) => void = () => {};
  onSpatula = () => {};

  constructor(root: HTMLElement, public b: Battle, public thumb: (id: string) => string) {
    if (!injected) { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); injected = true; }
    const el = document.createElement('div');
    el.className = 'hud';
    el.innerHTML = `
      <div class="tl"><div class="pill sugar"><span class="cube"></span><span class="n">0</span></div><div class="oven"></div></div>
      <div class="tr"><div class="recipe"></div><button class="btn speed" aria-label="Velocidade">${ICON.fast}</button><button class="btn pause" aria-label="Pausar">${ICON.pause}</button></div>
      <div class="bl"><div class="pill cake"><span>Bolo</span><span class="slices"></span></div></div>
      <div class="boss"><b>Sargento Colherada</b><div class="bar"><i></i></div></div>
      <button class="power" hidden aria-label="Poder"><b>Chuva de<br>Granulado</b></button>
      <div class="banner"><h2></h2><p></p></div>
      <div class="toast" role="status"></div>
      <img class="drag" alt="">
      <div class="hint">${ICON.hand}<div class="bubble"></div></div>`;
    root.appendChild(el);
    this.el = el;
    const q = <T extends HTMLElement>(s: string) => el.querySelector(s) as T;
    this.sugarEl = q('.sugar'); this.ovenEl = q('.oven'); this.recipeEl = q('.recipe'); this.slicesEl = q('.slices'); this.powerEl = q('.power');
    this.bannerEl = q('.banner'); this.toastEl = q('.toast'); this.dragEl = q('.drag'); this.hintEl = q('.hint'); this.bossEl = q('.boss'); this.speedEl = q('.speed');
    for (const c of b.cards) {
      const card = document.createElement('div');
      card.className = 'card';
      card.dataset.id = c.id;
      card.title = SWEETS[c.id].name;
      card.innerHTML = `<img alt="" src="${thumb(c.id) || BLANK}" data-ok="${thumb(c.id) ? 1 : 0}"><span><i></i>${c.cost}</span><div class="bake"></div>`;
      card.addEventListener('pointerdown', (e) => { e.preventDefault(); this.onCardDown(c.id, e); });
      this.ovenEl.appendChild(card);
      this.cards.set(c.id, card);
    }
    const sp = document.createElement('div');
    sp.className = 'card tool';
    sp.title = 'Espátula: mude um doce de lugar';
    sp.innerHTML = `<svg viewBox="0 0 40 54"><rect x="17" y="27" width="6" height="24" rx="3" fill="#b07a4a"/><rect x="9" y="3" width="22" height="26" rx="6" fill="#c8d8e4" stroke="#5a7a8a" stroke-width="2"/><path d="M14 9h12M14 14h12M14 19h12" stroke="#8aa4b4" stroke-width="1.5"/></svg><span>Espátula</span><div class="bake"></div>`;
    sp.addEventListener('pointerdown', (e) => { e.preventDefault(); this.onSpatula(); });
    sp.hidden = !b.level.spatula;
    this.ovenEl.appendChild(sp);
    this.spatulaEl = sp;
    if (b.powerKind === 'arroz') { this.powerEl.classList.add('rice'); (this.powerEl.querySelector('b') as HTMLElement).innerHTML = 'Chuva de Arroz!'; this.powerEl.setAttribute('aria-label', 'Chuva de Arroz'); }
    if (b.powerKind === 'trem') { this.powerEl.classList.add('train'); (this.powerEl.querySelector('b') as HTMLElement).innerHTML = 'Trem de Biscoito!'; this.powerEl.setAttribute('aria-label', 'Trem de Biscoito'); }
    if (b.powerKind === 'chuva') { this.powerEl.classList.add('rain'); (this.powerEl.querySelector('b') as HTMLElement).innerHTML = 'Chuva de Groselha!'; this.powerEl.setAttribute('aria-label', 'Chuva de Groselha'); }
    if (b.powerKind === 'sol') { this.powerEl.classList.add('sun'); (this.powerEl.querySelector('b') as HTMLElement).innerHTML = 'Sol de Verão!'; this.powerEl.setAttribute('aria-label', 'Sol de Verão'); }
    if (b.powerKind === 'lua') { this.powerEl.classList.add('moon'); (this.powerEl.querySelector('b') as HTMLElement).innerHTML = 'Lua Cheia!'; this.powerEl.setAttribute('aria-label', 'Lua Cheia'); }
    if (b.powerKind === 'colher') { this.powerEl.classList.add('spoon'); (this.powerEl.querySelector('b') as HTMLElement).innerHTML = 'Colher de Pau!'; this.powerEl.setAttribute('aria-label', 'Colher de Pau'); }
    if (b.powerKind === 'tamandua') { this.powerEl.classList.add('tam'); (this.powerEl.querySelector('b') as HTMLElement).innerHTML = 'Tamanduá!'; this.powerEl.setAttribute('aria-label', 'Tamanduá'); }
    this.recipeEl.innerHTML = b.level.endless ? '<div class="st now inf"><i></i><span>Onda 1</span></div>' : b.level.steps.map((s, i) => `<div class="st ${s.final ? 'fin' : ''}" data-i="${i}"><i></i><span>${s.name}</span></div>`).join('');
    this.slicesEl.innerHTML = b.slices.map(() => '<i></i>').join('');
    q<HTMLButtonElement>('.pause').addEventListener('click', () => this.onPause());
    this.speedEl.addEventListener('click', () => this.onSpeed());
    this.powerEl.addEventListener('click', () => this.onPower());
    this.powerEl.hidden = b.power <= 0;
  }

  dispose() { this.el.remove(); }
  setPortrait(p: boolean) {
    this.portrait = p;
    this.el.classList.toggle('portrait', p);
    // em pé o forno vai para baixo da tela; deitado, fica ao lado do pote de açúcar
    if (p && this.ovenEl.parentElement !== this.el) this.el.appendChild(this.ovenEl);
    const n = this.ovenEl.querySelectorAll('.card:not([hidden])').length;
    if (p) this.ovenEl.style.setProperty('--w', `min(13.4vw, 68px, calc((100vw - 34px) / ${Math.max(1, n)} - 6px))`); else this.ovenEl.style.removeProperty('--w');
    if (!p && this.ovenEl.parentElement === this.el) (this.el.querySelector('.tl') as HTMLElement).appendChild(this.ovenEl);
  }
  /** fração da tela coberta pela HUD (para a câmera enquadrar o tabuleiro no resto) */
  frame() {
    const h = this.el.clientHeight || 1, w = this.el.clientWidth || 1;
    if (this.portrait) {
      const top = Math.max((this.el.querySelector('.bl') as HTMLElement).getBoundingClientRect().bottom, (this.el.querySelector('.tr') as HTMLElement).getBoundingClientRect().bottom) + 4;
      const bot = h - (this.ovenEl.getBoundingClientRect().top - 6);
      return { top: Math.min(0.22, top / h + 0.01), bottom: Math.min(0.26, bot / h + 0.01), left: 0.03, right: 0.03 };
    }
    const top = Math.max(this.ovenEl.getBoundingClientRect().bottom, (this.el.querySelector('.tr') as HTMLElement).getBoundingClientRect().bottom) + 4;
    return { top: Math.min(0.24, top / h), bottom: 0.075, left: 0.02 + 0 / w, right: 0.02 };
  }
  sugarPoint() { const r = (this.sugarEl.querySelector('.cube') as HTMLElement).getBoundingClientRect(); const o = this.el.getBoundingClientRect(); return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2 }; }

  select(id: SweetId | null) {
    this.selected = id;
    for (const [k, c] of this.cards) c.classList.toggle('sel', k === id);
  }
  denySugar() { this.sugarEl.classList.remove('deny'); void this.sugarEl.offsetWidth; this.sugarEl.classList.add('deny'); }
  setSpeed(fast: boolean) { this.speedEl.classList.toggle('on', fast); }

  banner(title: string, sub: string, final = false) {
    const b = this.bannerEl;
    (b.querySelector('h2') as HTMLElement).textContent = title;
    (b.querySelector('p') as HTMLElement).textContent = sub;
    b.classList.toggle('fin', final);
    b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
  }
  toast(html: string, color = '#ff8fb3', secs = 3) {
    const t = this.toastEl;
    t.innerHTML = html; t.style.setProperty('--c', color);
    t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
    this.toastT = secs;
  }
  hint(text: string | null, x = 0, y = 0) {
    const h = this.hintEl;
    if (!text) { h.style.display = 'none'; return; }
    h.style.display = 'block';
    h.style.left = `${x}px`; h.style.top = `${y}px`;
    (h.querySelector('.bubble') as HTMLElement).textContent = text;
  }

  update(dt: number) {
    const b = this.b;
    if (this.toastT > 0) { this.toastT -= dt; if (this.toastT <= 0) this.toastEl.classList.remove('show'); }
    if (b.sugar !== this.lastSugar) {
      (this.sugarEl.querySelector('.n') as HTMLElement).textContent = String(b.sugar);
      if (b.sugar > this.lastSugar && this.lastSugar >= 0) { this.sugarEl.classList.remove('pop'); void this.sugarEl.offsetWidth; this.sugarEl.classList.add('pop'); }
      this.lastSugar = b.sugar;
    }
    for (const c of b.cards) {
      const el = this.cards.get(c.id)!;
      const img = el.querySelector('img') as HTMLImageElement;
      if (img.dataset.ok !== '1') { const t = this.thumb(c.id); if (t) { img.src = t; img.dataset.ok = '1'; } }
      const bake = el.querySelector('.bake') as HTMLElement;
      const u = c.cd > 0 ? c.cd / c.bake : 0;
      bake.style.transform = `scaleY(${u})`;
      const wasReady = el.dataset.r === '1';
      const ready = c.cd <= 0;
      if (ready && !wasReady) { el.classList.remove('ready'); void el.offsetWidth; el.classList.add('ready'); }
      el.dataset.r = ready ? '1' : '0';
      el.classList.toggle('poor', b.sugar < c.cost);
    }
    const steps = this.recipeEl.children;
    if (b.level.endless) { const sp = (steps[0] as HTMLElement).querySelector('span')!; const t = `Onda ${Math.max(1, b.stepIndex + 1)}`; if (sp.textContent !== t) sp.textContent = t; }
    else for (let i = 0; i < steps.length; i++) {
      const s = steps[i] as HTMLElement;
      const done = i < b.stepIndex || (i === b.stepIndex && b.waitingNext) || b.state === 'won';
      s.classList.toggle('done', done);
      s.classList.toggle('now', i === b.stepIndex && !done);
    }
    const sl = this.slicesEl.children;
    b.slices.forEach((x, i) => { (sl[i] as HTMLElement).className = x.state === 'lost' ? 'off' : x.state === 'carried' ? 'away' : ''; });
    if (b.level.spatula) {
      const u = b.spatulaCd > 0 ? b.spatulaCd / 16 : 0;
      (this.spatulaEl.querySelector('.bake') as HTMLElement).style.transform = `scaleY(${u})`;
    }
    if (b.power > 0) {
      const p = b.powerCharge / b.powerNeed;
      this.powerEl.style.setProperty('--p', String(Math.round(p * 100)));
      this.powerEl.classList.toggle('ready', b.powerReady());
    }
    if (b.boss && b.boss.state !== 'gone') {
      this.bossEl.style.display = 'flex';
      this.el.classList.add('hasboss');
      (this.bossEl.querySelector('b') as HTMLElement).textContent = ANTS[b.boss.kind].name;
      (this.bossEl.querySelector('.bar i') as HTMLElement).style.width = `${Math.max(0, (b.boss.hp / b.boss.maxHp) * 100)}%`;
    } else { this.bossEl.style.display = 'none'; this.el.classList.remove('hasboss'); }
  }
}
