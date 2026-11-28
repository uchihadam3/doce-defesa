/**
 * Audio entry point of DOCE DEFESA — "até que a formiga nos separe".
 * 100% synthesized with the Web Audio API: no audio files, no network.
 *
 *   import { audio } from './audio';
 *   window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
 *   audio.music('menu');
 *   audio.sfx('sugar_collect', { pan: -0.3 });
 */
import { engine } from './engine';
import type { AudioApi } from './types';

export type { AudioApi, MusicId, SfxId, StingerId } from './types';
export { MUSIC_IDS, SFX_IDS, STINGER_IDS } from './types';

export const audio: AudioApi = {
  unlock: () => engine.unlock(),
  music: (id, opts) => engine.music(id, opts),
  intensity: (v) => engine.intensity(v),
  sfx: (id, opts) => engine.sfx(id, opts),
  stinger: (id, opts) => engine.stinger(id, opts),
  duck: (amount, seconds) => engine.duck(amount, seconds),
  setVolumes: (v) => engine.setVolumes(v),
  setPaused: (p) => engine.setPaused(p),
};

/** Diagnostics for the audio lab (context state, memory, voices, render queue). */
export const audioStats = (): ReturnType<typeof engine.stats> & ReturnType<typeof engine.meter> => ({ ...engine.stats(), ...engine.meter() });
