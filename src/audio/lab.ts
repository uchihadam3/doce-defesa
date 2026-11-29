/**
 * Audio lab (dev page, opened with ?audiolab): every music track with an intensity slider, every
 * stinger and every SFX, plus mix controls and engine diagnostics.
 */
import { audio, audioStats, MUSIC_IDS, type MusicId, type SfxId, SFX_IDS, STINGER_IDS, type StingerId } from './index';

const GROUPS: [string, (id: SfxId) => boolean][] = [
  ['UI', (id) => id.startsWith('ui_') || ['coin', 'coins', 'star', 'unlock', 'page'].includes(id)],
  ['Economia', (id) => ['sugar_spawn', 'sugar_collect', 'place', 'bake_ready', 'cant'].includes(id)],
  ['Docinhos', (id) => /^(cupcake|sprinkle_hit|algodao|paodemel|brigadeiro|bowling|beijinho|coconut|casadinho|wedding|sweet_)/.test(id)],
  ['Formigas', (id) => /^(ant_|cap_pop|carry_alarm|slice_|miner_)/.test(id)],
  ['Poder', (id) => /^(power_|sprinkle_rain)/.test(id)],
  ['Chefão', (id) => id.startsWith('boss_')],
  ['Fluxo', (id) => ['wave_bell', 'final_bell', 'new_enemy', 'countdown'].includes(id)],
  ['História', (id) => ['studio_logo', 'title_reveal', 'whoosh', 'sparkle', 'heart_pop', 'door_creak', 'moon_chime', 'tiny_steps', 'gasp', 'thud', 'magic'].includes(id)],
  ['Mundo 2 · Docinhos', (id) => /^(pop_|boing|lemon_spray|crumble|crumb_trap|spatula_)/.test(id)],
  ['Mundo 2 · Bichinhos', (id) => /^(lemon_dodge|leaf_|cricket_|soldier_|scout_|trail_|tamandua_)/.test(id)],
  ['Mundo 2 · Dona Lagarta', (id) => /^(munch|cocoon|butterfly_|lagarta_)/.test(id)],
  ['Mundo 2 · Cena', (id) => ['bird_morning', 'branch_rustle', 'veil_find'].includes(id)],
  ['Mundo 4 · Bosque', (id) => ['star_shoot', 'star_land', 'yawn', 'hypno', 'snuff', 'moth_flutter', 'web_wrap', 'spider_drop', 'web_wall', 'web_break', 'moon_on', 'moon_off', 'lua_power', 'aranha_laugh', 'owl_hoot'].includes(id)],
  ['Mundo 3 · Lago', (id) => ['splash', 'boia_place', 'churro_shoot', 'churro_hit', 'vespa_buzz', 'bombom_boom', 'cannon_fire', 'cannon_hit', 'ship_sink', 'beetle_bump', 'ball_break', 'nibble', 'ram_bump', 'spoon_slam', 'choc_bubble'].includes(id)],
];

export const MUSIC_LABEL: Record<MusicId, string> = {
  menu: 'Menu — valsa da caixinha',
  map: 'Mapa — passeio',
  shop: 'Loja — bossa da Dona Cocada',
  battle1: 'Batalha 1 — chorinho',
  boss1: 'Chefão — marcha do Sargento',
  cine_wonder: 'Cena: maravilha',
  cine_love: 'Cena: amor',
  cine_danger: 'Cena: perigo',
  cine_sad: 'Cena: tristeza',
  cine_hope: 'Cena: esperança',
  credits: 'Créditos',
  battle2: 'Batalha 2 — baião do pomar',
  boss2: 'Chefão 2 — valsa da Dona Lagarta',
  cine_orchard: 'Cena: amanhecer no pomar',
  cine_friend: 'Cena: a princesinha formiga',
  cine_lagarta: 'Cena: Dona Lagarta comilona',
  battle3: 'Batalha 3 — carimbó do lago',
  boss3: 'Chefão 3 — chula do Capitão Besourão',
  cine_lake: 'Cena: o lago ao entardecer',
  cine_captain: 'Cena: o Capitão',
  battle4: 'Batalha 4 — ciranda do sereno',
  boss4: 'Chefão 4 — tango da Dona Aranha',
  cine_night: 'Cena: canção de ninar',
  cine_aranha: 'Cena: a Dona Aranha',
  battle5: 'Batalha 5 — valsa dos patins',
  boss5: 'Chefão 5 — minueto do Barão Gélido',
  cine_snow: 'Cena: valsa da neve',
  cine_barao: 'Cena: o Barão Gélido',
  battle6: 'Batalha 6 — frevo do caramelo',
  boss6: 'Chefão 6 — maracatu do General',
  cine_volcano: 'Cena: o vulcão',
  cine_escorpiao: 'Cena: o General Escorpião',
  battle7: 'Batalha 7 — xote da vila',
  boss7: 'Chefão 7 — galope da Madame',
  cine_village: 'Cena: a vila',
  cine_centopeia: 'Cena: a Madame Centopeia',
  battle8: 'Batalha 8 — marcha da guarda real',
  boss8: 'Chefão 8 — a Rainha',
  cine_anthill: 'Cena: o formigueiro',
  cine_rainha: 'Cena: a Rainha Formiga',
  cine_wedding: 'Final: valsa do casamento',
  battle21: 'Secreto I — polca da esteira',
  boss21: 'Chefão secreto I — o Doutor Gafanhoto',
  cine_factory: 'Cena: a fábrica de chiclete',
  cine_gafanhoto: 'Cena: o Doutor Gafanhoto',
  battle51: 'Secreto II — baião da mina',
  boss51: 'Chefão secreto II — Dona Toupeira',
  cine_cave: 'Cena: a caverna de rapadura',
  cine_toupeira: 'Cena: Dona Toupeira',
  battle81: 'Secreto III — valsa do banquete',
  boss81: 'Chefão secreto III — o Rei Escaravelho',
  cine_feast: 'Cena: o banquete proibido',
  cine_escaravelho: 'Cena: o Rei Escaravelho',
};

const CSS = `
.alab{--bg:#2a1a22;--card:#3b2530;--ink:#ffeef3;--dim:#d8b7c4;--acc:#ff8fb3;--acc2:#ffd36b;
  min-height:100vh;box-sizing:border-box;padding:16px;background:var(--bg);color:var(--ink);
  font:14px/1.4 Nunito,system-ui,sans-serif;}
.alab h1{font:700 22px Fredoka,system-ui,sans-serif;margin:0 0 4px}
.alab h2{font:700 15px Fredoka,system-ui,sans-serif;margin:18px 0 8px;color:var(--acc2)}
.alab .sub{color:var(--dim);margin-bottom:12px}
.alab .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.alab button{background:var(--card);color:var(--ink);border:1px solid #5a3a48;border-radius:10px;padding:8px 12px;
  font:inherit;cursor:pointer;touch-action:manipulation}
.alab button:hover{border-color:var(--acc)}
.alab button.on{background:var(--acc);color:#2a1a22;border-color:var(--acc)}
.alab button.big{font-size:16px;padding:12px 18px;background:var(--acc);color:#2a1a22;font-weight:800}
.alab label{display:flex;gap:8px;align-items:center;color:var(--dim)}
.alab input[type=range]{width:160px;accent-color:var(--acc)}
.alab .stats{font:12px ui-monospace,monospace;color:var(--dim);margin-top:8px;white-space:pre-wrap}
.alab .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}
.alab .grid button{text-align:left;font-size:13px;padding:7px 10px}
`;

export function audioLab(container: HTMLElement): void {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  container.innerHTML = '';
  const root = el('div', 'alab');
  container.appendChild(root);
  root.appendChild(el('h1', '', 'Doce Defesa — Audio Lab'));
  root.appendChild(el('div', 'sub', 'Tudo sintetizado ao vivo com Web Audio. Toque em qualquer botão para ligar o som.'));

  const start = el('button', 'big', '▶ Ligar o som') as HTMLButtonElement;
  root.appendChild(row(start));
  const unlock = (): void => void audio.unlock();
  start.onclick = () => {
    unlock();
    start.textContent = 'Som ligado ✓';
  };
  root.addEventListener('pointerdown', unlock, { capture: true });

  // mix
  root.appendChild(el('h2', '', 'Mixagem'));
  const vols = { music: 0.55, sfx: 0.8 };
  const mix = row(
    slider('Música', 0, 1, vols.music, 0.01, (v) => audio.setVolumes({ music: v })),
    slider('SFX', 0, 1, vols.sfx, 0.01, (v) => audio.setVolumes({ sfx: v })),
  );
  root.appendChild(mix);
  let paused = false;
  const pauseB = el('button', '', 'Pausar tudo') as HTMLButtonElement;
  pauseB.onclick = () => {
    paused = !paused;
    audio.setPaused(paused);
    pauseB.classList.toggle('on', paused);
  };
  const duckB = el('button', '', 'Duck 60% por 2s') as HTMLButtonElement;
  duckB.onclick = () => audio.duck(0.6, 2);
  root.appendChild(row(pauseB, duckB));

  // music
  root.appendChild(el('h2', '', 'Música'));
  const mButtons = new Map<MusicId | null, HTMLButtonElement>();
  const mRow = el('div', 'grid');
  const pick = (id: MusicId | null): void => {
    unlock();
    audio.music(id);
    for (const [k, b] of mButtons) b.classList.toggle('on', k === id && id !== null);
  };
  for (const id of MUSIC_IDS) {
    const b = el('button', '', MUSIC_LABEL[id]) as HTMLButtonElement;
    b.onclick = () => pick(id);
    mButtons.set(id, b);
    mRow.appendChild(b);
  }
  const stop = el('button', '', '■ Parar música') as HTMLButtonElement;
  stop.onclick = () => pick(null);
  mButtons.set(null, stop);
  mRow.appendChild(stop);
  root.appendChild(mRow);
  const iLabel = el('span', '', '0.00');
  const iSlider = slider('Intensidade (batalha/chefão; no chefão 2, 1 = borboleta)', 0, 1, 0, 0.01, (v) => {
    audio.intensity(v);
    iLabel.textContent = v.toFixed(2);
  });
  iSlider.appendChild(iLabel);
  const presets = [0, 0.15, 0.55, 1].map((v) => {
    const b = el('button', '', String(v)) as HTMLButtonElement;
    b.onclick = () => {
      audio.intensity(v);
      const inp = iSlider.querySelector('input') as HTMLInputElement;
      inp.value = String(v);
      iLabel.textContent = v.toFixed(2);
    };
    return b;
  });
  root.appendChild(row(iSlider, ...presets));

  // stingers
  root.appendChild(el('h2', '', 'Vinhetas'));
  const sRow = el('div', 'row');
  for (const id of STINGER_IDS) {
    if (id === 'stars') {
      for (const n of [1, 2, 3]) sRow.appendChild(btn(`stars ×${n}`, () => audio.stinger('stars', { count: n })));
    } else sRow.appendChild(btn(id, () => audio.stinger(id as StingerId)));
  }
  root.appendChild(sRow);

  // sfx
  root.appendChild(el('h2', '', 'Efeitos'));
  const opts = { pan: 0, pitch: 1, vol: 1 };
  root.appendChild(
    row(
      slider('Pan', -1, 1, 0, 0.05, (v) => (opts.pan = v)),
      slider('Pitch', 0.5, 2, 1, 0.01, (v) => (opts.pitch = v)),
      slider('Vol', 0, 1, 1, 0.01, (v) => (opts.vol = v)),
    ),
  );
  const play = (id: SfxId): void => {
    unlock();
    audio.sfx(id, { ...opts });
  };
  const placed = new Set<SfxId>();
  for (const [name, f] of GROUPS) {
    const ids = SFX_IDS.filter((id) => f(id) && !placed.has(id));
    if (!ids.length) continue;
    root.appendChild(el('h2', '', name));
    const g = el('div', 'grid');
    for (const id of ids) {
      placed.add(id);
      g.appendChild(btn(id, () => play(id)));
    }
    root.appendChild(g);
  }
  const rest = SFX_IDS.filter((id) => !placed.has(id));
  if (rest.length) {
    root.appendChild(el('h2', '', 'Outros'));
    const g = el('div', 'grid');
    for (const id of rest) g.appendChild(btn(id, () => play(id)));
    root.appendChild(g);
  }
  root.appendChild(row(btn('Rajada: 10× pop_shoot', () => {
    for (let i = 0; i < 10; i++) setTimeout(() => play('pop_shoot'), i * 110);
  }), btn('Rajada: 8× leaf_block', () => {
    for (let i = 0; i < 8; i++) setTimeout(() => play('leaf_block'), i * 130);
  })));
  root.appendChild(row(btn('Rajada: 12× cupcake_shoot', () => {
    for (let i = 0; i < 12; i++) setTimeout(() => play('cupcake_shoot'), i * 90);
  }), btn('Rajada: 10× sugar_collect', () => {
    for (let i = 0; i < 10; i++) setTimeout(() => play('sugar_collect'), i * 140);
  })));

  const stats = el('div', 'stats', '');
  root.appendChild(stats);
  const upd = (): void => {
    const s = audioStats();
    stats.textContent = `contexto: ${s.state}   worker: ${s.worker ? 'sim' : 'não'}   música: ${s.music ?? '—'}   intensidade: ${s.intensity.toFixed(2)}\n` +
      `vozes: ${s.voices}   buffers: ${s.buffers}   memória: ${s.memoryMB} MB   fila de render: ${s.jobs}\n` +
      `saída: pico ${s.peakDb.toFixed(1)} dBFS   rms ${s.rmsDb.toFixed(1)} dBFS`;
  };
  upd();
  setInterval(upd, 250);
}

function el(tag: string, cls = '', text?: string): HTMLElement {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function row(...kids: HTMLElement[]): HTMLElement {
  const r = el('div', 'row');
  for (const k of kids) r.appendChild(k);
  return r;
}

function btn(text: string, on: () => void): HTMLButtonElement {
  const b = el('button', '', text) as HTMLButtonElement;
  b.onclick = on;
  return b;
}

function slider(label: string, min: number, max: number, val: number, step: number, on: (v: number) => void): HTMLElement {
  const l = el('label', '', label);
  const i = document.createElement('input');
  i.type = 'range';
  i.min = String(min);
  i.max = String(max);
  i.step = String(step);
  i.value = String(val);
  i.oninput = () => on(parseFloat(i.value));
  l.appendChild(i);
  return l;
}
