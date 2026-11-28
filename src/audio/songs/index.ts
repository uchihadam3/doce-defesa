/** Registry of all music tracks and stingers (built lazily, once). */
import type { SongData } from '../score';
import { battle1, boss1 } from './battle';
import { cineDanger } from './cine';
import { shop } from './shop';
import { defeat, levelStart, stars, victory, worldClear } from './stingers';
import { cineHope, cineLove, cineSad, cineWonder, credits, map, menu } from './theme';
import { battle2, boss2, cineFriend, cineLagarta, cineOrchard } from './world2';
import { battle3, boss3, cineCaptain, cineLake } from './world3';
import { battle4, boss4, cineAranha, cineNight } from './world4';
import { battle5, boss5, cineBarao, cineSnow } from './world5';
import { battle6, boss6, cineEscorpiao, cineVolcano } from './world6';
import { battle7, boss7, cineCentopeia, cineVillage } from './world7';
import { battle8, boss8, cineAnthill, cineRainha, cineWedding } from './world8';
import { battle21, boss21, cineFactory, cineGafanhoto } from './world21';
import { battle51, boss51, cineCave, cineToupeira } from './world51';
import { battle81, boss81, cineEscaravelho, cineFeast } from './world81';

export type TrackId =
  | 'menu' | 'map' | 'shop' | 'battle1' | 'boss1' | 'cine_wonder' | 'cine_love' | 'cine_danger' | 'cine_sad' | 'cine_hope' | 'credits'
  | 'battle2' | 'boss2' | 'cine_orchard' | 'cine_friend' | 'cine_lagarta'
  | 'battle3' | 'boss3' | 'cine_lake' | 'cine_captain'
  | 'battle4' | 'boss4' | 'cine_night' | 'cine_aranha'
  | 'battle5' | 'boss5' | 'cine_snow' | 'cine_barao'
  | 'battle6' | 'boss6' | 'cine_volcano' | 'cine_escorpiao'
  | 'battle7' | 'boss7' | 'cine_village' | 'cine_centopeia'
  | 'battle8' | 'boss8' | 'cine_anthill' | 'cine_rainha' | 'cine_wedding'
  | 'battle21' | 'boss21' | 'cine_factory' | 'cine_gafanhoto'
  | 'battle51' | 'boss51' | 'cine_cave' | 'cine_toupeira'
  | 'battle81' | 'boss81' | 'cine_feast' | 'cine_escaravelho';

/** World-2/3 tracks: requesting one also warms up the lazy (World 2 and 3) sound effects. */
export const WORLD2_TRACKS: ReadonlySet<TrackId> = new Set<TrackId>(['battle2', 'boss2', 'cine_orchard', 'cine_friend', 'cine_lagarta', 'battle3', 'boss3', 'cine_lake', 'cine_captain', 'battle4', 'boss4', 'cine_night', 'cine_aranha', 'battle5', 'boss5', 'cine_snow', 'cine_barao', 'battle6', 'boss6', 'cine_volcano', 'cine_escorpiao', 'battle7', 'boss7', 'cine_village', 'cine_centopeia', 'battle8', 'boss8', 'cine_anthill', 'cine_rainha', 'cine_wedding', 'battle21', 'boss21', 'cine_factory', 'cine_gafanhoto', 'battle51', 'boss51', 'cine_cave', 'cine_toupeira', 'battle81', 'boss81', 'cine_feast', 'cine_escaravelho']);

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
  battle2,
  boss2,
  cine_orchard: cineOrchard,
  cine_friend: cineFriend,
  cine_lagarta: cineLagarta,
  battle3,
  boss3,
  cine_lake: cineLake,
  cine_captain: cineCaptain,
  battle4,
  boss4,
  cine_night: cineNight,
  cine_aranha: cineAranha,
  battle5,
  boss5,
  cine_snow: cineSnow,
  cine_barao: cineBarao,
  battle6,
  boss6,
  cine_volcano: cineVolcano,
  cine_escorpiao: cineEscorpiao,
  battle7,
  boss7,
  cine_village: cineVillage,
  cine_centopeia: cineCentopeia,
  battle8,
  boss8,
  cine_anthill: cineAnthill,
  cine_rainha: cineRainha,
  cine_wedding: cineWedding,
  battle21,
  boss21,
  cine_factory: cineFactory,
  cine_gafanhoto: cineGafanhoto,
  battle51,
  boss51,
  cine_cave: cineCave,
  cine_toupeira: cineToupeira,
  battle81,
  boss81,
  cine_feast: cineFeast,
  cine_escaravelho: cineEscaravelho,
};

/** The tracks most likely to be requested after each one (prefetched in the background). */
export const NEXT: Record<TrackId, TrackId[]> = {
  menu: ['map', 'cine_wonder', 'battle1'],
  map: ['battle1', 'shop', 'battle2', 'battle3', 'battle4', 'battle5', 'battle6', 'battle7', 'battle8', 'battle21', 'battle51', 'battle81'],
  shop: ['map', 'battle1'],
  battle1: ['boss1', 'map'],
  boss1: ['map', 'cine_hope'],
  cine_wonder: ['cine_love', 'cine_danger'],
  cine_love: ['cine_danger', 'cine_sad'],
  cine_danger: ['cine_sad', 'battle1'],
  cine_sad: ['cine_hope'],
  cine_hope: ['map', 'battle1'],
  credits: ['menu'],
  battle2: ['boss2', 'map'],
  boss2: ['map', 'cine_orchard'],
  cine_orchard: ['cine_friend', 'cine_lagarta', 'battle2'],
  cine_friend: ['cine_lagarta', 'battle2'],
  cine_lagarta: ['boss2', 'battle2'],
  battle3: ['boss3', 'map'],
  boss3: ['map'],
  cine_lake: ['cine_sad', 'cine_captain', 'battle3'],
  cine_captain: ['battle3'],
  battle4: ['boss4', 'map'],
  boss4: ['map'],
  cine_night: ['cine_aranha', 'battle4'],
  cine_aranha: ['battle4'],
  battle5: ['boss5', 'map'],
  boss5: ['map'],
  cine_snow: ['cine_barao', 'battle5'],
  cine_barao: ['battle5'],
  battle6: ['boss6', 'map'],
  boss6: ['map'],
  cine_volcano: ['cine_escorpiao', 'battle6'],
  cine_escorpiao: ['battle6'],
  battle7: ['boss7', 'map'],
  boss7: ['map'],
  cine_village: ['cine_centopeia', 'battle7'],
  cine_centopeia: ['battle7'],
  battle8: ['boss8', 'map'],
  boss8: ['cine_wedding', 'map'],
  cine_anthill: ['cine_rainha', 'battle8'],
  cine_rainha: ['battle8'],
  cine_wedding: ['credits'],
  battle21: ['boss21', 'map'],
  boss21: ['map'],
  cine_factory: ['cine_gafanhoto', 'battle21'],
  cine_gafanhoto: ['battle21'],
  battle51: ['boss51', 'map'],
  boss51: ['map'],
  cine_cave: ['cine_toupeira', 'battle51'],
  cine_toupeira: ['battle51'],
  battle81: ['boss81', 'map'],
  boss81: ['map'],
  cine_feast: ['cine_escaravelho', 'battle81'],
  cine_escaravelho: ['battle81'],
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
