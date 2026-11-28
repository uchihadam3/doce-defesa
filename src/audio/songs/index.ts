/** Registry of all music tracks and stingers (built lazily, once). */
import type { SongData } from '../score';
import { battle1, boss1 } from './battle';
import { cineDanger } from './cine';
import { shop } from './shop';
import { defeat, levelStart, stars, victory, worldClear } from './stingers';
import { cineHope, cineLove, cineSad, cineWonder, credits, map, menu } from './theme';

export type TrackId =
  | 'menu' | 'map' | 'shop' | 'battle1' | 'boss1' | 'cine_wonder' | 'cine_love' | 'cine_danger' | 'cine_sad' | 'cine_hope' | 'credits';

export const TRACKS: Record<TrackId, () => SongData> = {
  menu,
  map,
  shop,
  battle1,
  boss1,
  cine_wonder: cineWonder,
  cine_love: cineLove,
  cine_danger: cineDanger,
  cine_sad: cineSad,
  cine_hope: cineHope,
  credits,
};

/** The tracks most likely to be requested after each one (prefetched in the background). */
export const NEXT: Record<TrackId, TrackId[]> = {
  menu: ['map', 'cine_wonder', 'battle1'],
  map: ['battle1', 'shop'],
  shop: ['map', 'battle1'],
  battle1: ['boss1', 'map'],
  boss1: ['map', 'cine_hope'],
  cine_wonder: ['cine_love', 'cine_danger'],
  cine_love: ['cine_danger', 'cine_sad'],
  cine_danger: ['cine_sad', 'battle1'],
  cine_sad: ['cine_hope'],
  cine_hope: ['map', 'battle1'],
  credits: ['menu'],
};

export type StingerKey = 'victory' | 'defeat' | 'stars1' | 'stars2' | 'stars3' | 'level_start' | 'world_clear';

export const STINGERS: Record<StingerKey, () => SongData> = {
  victory,
  defeat,
  stars1: () => stars(1),
  stars2: () => stars(2),
  stars3: () => stars(3),
  level_start: levelStart,
  world_clear: worldClear,
};

const cache = new Map<string, SongData>();

export function getSong(id: TrackId): SongData {
  let s = cache.get(id);
  if (!s) {
    s = TRACKS[id]();
    cache.set(id, s);
  }
  return s;
}

export function getStinger(id: StingerKey): SongData {
  const k = 'st:' + id;
  let s = cache.get(k);
  if (!s) {
    s = STINGERS[id]();
    cache.set(k, s);
  }
  return s;
}
