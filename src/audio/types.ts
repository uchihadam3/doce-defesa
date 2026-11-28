/** Public audio types of Doce Defesa (re-exported by ./index). */

export type MusicId =
  | 'menu' // title + main menu: a sweet music-box waltz with soft strings (the main theme)
  | 'map' // world map / level select: light, walking-tempo variation of the main theme, plucky
  | 'shop' // Dona Cocada's shop: cozy bossa nova, nylon guitar, brushed drums, vibraphone
  | 'battle1' // World 1 battle: upbeat chorinho groove, loopable, intensity layers
  | 'boss1' // World 1 boss (Sargento Colherada): comedic-tense march
  | 'cine_wonder' // cutscene: magic awakening at midnight
  | 'cine_love' // cutscene: the newlyweds, tender romantic theme
  | 'cine_danger' // cutscene: ants invade, sneaky pizzicato tension that rises
  | 'cine_sad' // cutscene: Canela is carried away, minor version of the love theme
  | 'cine_hope' // cutscene: Cravo decides to go after her, building, hopeful, brave
  | 'credits'; // end/credits: full warm arrangement of the main theme

export type SfxId =
  // UI
  | 'ui_hover' | 'ui_click' | 'ui_back' | 'ui_open' | 'ui_close' | 'ui_buy' | 'ui_deny' | 'ui_tab' | 'ui_toggle'
  | 'coin' | 'coins' | 'star' | 'unlock' | 'page'
  // economy / placement
  | 'sugar_spawn' | 'sugar_collect' | 'place' | 'bake_ready' | 'cant'
  // sweets
  | 'cupcake_shoot' | 'sprinkle_hit' | 'algodao_puff' | 'paodemel_grunt' | 'brigadeiro_wake' | 'brigadeiro_roll'
  | 'brigadeiro_boom' | 'bowling_hit' | 'beijinho_shoot' | 'coconut_hit' | 'casadinho_blast' | 'wedding_bells' | 'wedding_kiss'
  | 'sweet_scared' | 'sweet_happy' | 'sweet_land'
  // ants & enemies
  | 'ant_hit' | 'ant_die' | 'ant_grab' | 'ant_lift' | 'cap_pop' | 'carry_alarm' | 'sweet_rescued' | 'sweet_lost'
  | 'slice_stolen' | 'slice_rescued' | 'slice_lost' | 'miner_dig' | 'miner_emerge' | 'ant_squeak'
  // power
  | 'power_ready' | 'power_cast' | 'sprinkle_rain'
  // boss
  | 'boss_roar' | 'boss_whistle' | 'boss_slam' | 'boss_clang' | 'boss_hurt' | 'boss_defeat'
  // flow
  | 'wave_bell' | 'final_bell' | 'new_enemy' | 'countdown'
  // story / cinematic
  | 'studio_logo' // Uchihadam Production intro (~5s): whoosh, embers, fire roar into a low gong
  | 'title_reveal' // Doce Defesa logo reveal (~3s): sugary sparkle glissando + bright chime + soft pop
  | 'whoosh' | 'sparkle' | 'heart_pop' | 'door_creak' | 'moon_chime' | 'tiny_steps' | 'gasp' | 'thud' | 'magic';

export type StingerId = 'victory' | 'defeat' | 'stars' | 'level_start' | 'world_clear';

export interface AudioApi {
  /** Call from the first user gesture (creates/resumes the AudioContext, starts pre-rendering). Safe to call many times. */
  unlock(): Promise<void>;
  /** Crossfade to a music track (null = fade out). Default fade 1.2s. Same track = no-op. */
  music(id: MusicId | null, opts?: { fade?: number }): void;
  /** Battle intensity 0..1: adds/removes layers of the battle/boss track smoothly. */
  intensity(v: number): void;
  /** One-shot. pan -1..1 (left/right of screen), vol 0..1 multiplier, pitch multiplier (1 = normal). */
  sfx(id: SfxId, opts?: { vol?: number; pan?: number; pitch?: number }): void;
  /** Short musical stingers; they duck the music briefly. 'stars' takes count 1..3 (plays rising notes). */
  stinger(id: StingerId, opts?: { count?: number }): void;
  /** Temporarily lower music (0..1 amount) for seconds (e.g. new-enemy card, pause menu). */
  duck(amount: number, seconds: number): void;
  setVolumes(v: { music?: number; sfx?: number }): void;
  /** Pause/resume everything (game paused / tab hidden). */
  setPaused(p: boolean): void;
}

export const MUSIC_IDS: MusicId[] = ['menu', 'map', 'shop', 'battle1', 'boss1', 'cine_wonder', 'cine_love', 'cine_danger', 'cine_sad', 'cine_hope', 'credits'];

export const SFX_IDS: SfxId[] = [
  'ui_hover', 'ui_click', 'ui_back', 'ui_open', 'ui_close', 'ui_buy', 'ui_deny', 'ui_tab', 'ui_toggle',
  'coin', 'coins', 'star', 'unlock', 'page',
  'sugar_spawn', 'sugar_collect', 'place', 'bake_ready', 'cant',
  'cupcake_shoot', 'sprinkle_hit', 'algodao_puff', 'paodemel_grunt', 'brigadeiro_wake', 'brigadeiro_roll',
  'brigadeiro_boom', 'bowling_hit', 'beijinho_shoot', 'coconut_hit', 'casadinho_blast', 'wedding_bells', 'wedding_kiss',
  'sweet_scared', 'sweet_happy', 'sweet_land',
  'ant_hit', 'ant_die', 'ant_grab', 'ant_lift', 'cap_pop', 'carry_alarm', 'sweet_rescued', 'sweet_lost',
  'slice_stolen', 'slice_rescued', 'slice_lost', 'miner_dig', 'miner_emerge', 'ant_squeak',
  'power_ready', 'power_cast', 'sprinkle_rain',
  'boss_roar', 'boss_whistle', 'boss_slam', 'boss_clang', 'boss_hurt', 'boss_defeat',
  'wave_bell', 'final_bell', 'new_enemy', 'countdown',
  'studio_logo', 'title_reveal',
  'whoosh', 'sparkle', 'heart_pop', 'door_creak', 'moon_chime', 'tiny_steps', 'gasp', 'thud', 'magic',
];

export const STINGER_IDS: StingerId[] = ['victory', 'defeat', 'stars', 'level_start', 'world_clear'];
