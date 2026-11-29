/**
 * Saves: 3 jornadas no localStorage, salvas a cada fase e a cada compra.
 * Dá para exportar/importar como código de texto (cópia de segurança).
 */
import type { ShopId, SweetId } from '../data/defs';

export interface LevelRecord { stars: number; best: number; obj: boolean; whole: boolean }
export interface SaveData {
  v: 1;
  slot: number;
  created: number;
  updated: number;
  playTime: number; // s
  coins: number;
  coinsEarned: number;
  levels: Record<string, LevelRecord>;
  current: string; // fase em destaque no mapa
  unlocked: SweetId[]; // receitas ganhas
  shop: Partial<Record<ShopId, number>>; // nível comprado de cada item
  hats: Partial<Record<SweetId, boolean>>; // enfeites ligados
  seenAnts: string[];
  seenSweets: string[];
  weddings: string[]; // casamentos descobertos
  power: boolean;
  tamandua?: boolean; // poder do Mundo 2
  colher?: boolean; // poder do Mundo 3
  lua?: boolean; // poder do Mundo 4
  sol?: boolean; // poder do Mundo 5
  chuva?: boolean; // poder do Mundo 6
  trem?: boolean; // poder do Mundo 7
  arroz?: boolean; // poder do Mundo 8
  flags: Record<string, boolean>; // cenas vistas, dicas etc.
  best?: Record<string, number>; // recordes (Modo Infinito)
  dailyWins?: number; // Desafios do Dia vencidos
  hard?: Record<string, LevelRecord>; // fases vencidas no Modo Difícil
  hardOn?: boolean; // o mapa está no Modo Difícil
  loadout: SweetId[];
}

const KEY = (slot: number) => `doce-defesa.slot${slot}`;
export const SLOTS = 3;

export function newSave(slot: number): SaveData {
  const now = Date.now();
  return {
    v: 1, slot, created: now, updated: now, playTime: 0, coins: 0, coinsEarned: 0, levels: {}, current: '1-1',
    unlocked: ['cupcake'], shop: {}, hats: {}, seenAnts: [], seenSweets: [], weddings: [], power: false, flags: {}, loadout: [],
  };
}

function valid(d: unknown): d is SaveData {
  return !!d && typeof d === 'object' && (d as SaveData).v === 1 && typeof (d as SaveData).levels === 'object';
}

export function loadSlot(slot: number): SaveData | null {
  try {
    const raw = localStorage.getItem(KEY(slot));
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!valid(d)) return null;
    return Object.assign(newSave(slot), d, { slot });
  } catch {
    return null;
  }
}

export function writeSave(s: SaveData): boolean {
  s.updated = Date.now();
  try {
    localStorage.setItem(KEY(s.slot), JSON.stringify(s));
    localStorage.setItem('doce-defesa.last', String(s.slot));
    return true;
  } catch {
    return false;
  }
}

export function deleteSlot(slot: number) {
  try { localStorage.removeItem(KEY(slot)); } catch { /* armazenamento bloqueado */ }
}

export function lastSlot(): number | null {
  try {
    const v = localStorage.getItem('doce-defesa.last');
    if (v == null) return null;
    const n = Number(v);
    return loadSlot(n) ? n : null;
  } catch {
    return null;
  }
}

export function listSlots(): { slot: number; data: SaveData | null; stars: number }[] {
  const out = [];
  for (let i = 0; i < SLOTS; i++) {
    const d = loadSlot(i);
    out.push({ slot: i, data: d, stars: d ? totalStars(d) : 0 });
  }
  return out;
}

export function totalStars(s: SaveData): number {
  return Object.values(s.levels).reduce((m, l) => m + (l?.stars ?? 0), 0);
}

export function exportCode(s: SaveData): string {
  const json = JSON.stringify(s);
  return 'DD1:' + btoa(unescape(encodeURIComponent(json)));
}

export function importCode(code: string, slot: number): SaveData | null {
  try {
    const c = code.trim().replace(/^DD1:/, '');
    const d = JSON.parse(decodeURIComponent(escape(atob(c))));
    if (!valid(d)) return null;
    return Object.assign(newSave(slot), d, { slot });
  } catch {
    return null;
  }
}

export function shopLevel(s: SaveData, id: ShopId): number {
  return s.shop[id] ?? 0;
}
