/** Render tasks shared by the render worker and the main-thread fallback (pure). */
import { type InstId, renderZone } from './instruments';
import { SFX, SFX_SR } from './sfx';
import type { SfxId } from './types';

export type Task = { kind: 'zone'; inst: InstId; zone: number } | { kind: 'sfx'; id: SfxId; n: number };

export interface Out {
  data: Float32Array;
  right?: Float32Array;
  sr: number;
  loop?: [number, number];
}

export function runTask(t: Task): Out[] {
  if (t.kind === 'zone') return [renderZone(t.inst, t.zone)];
  const def = SFX[t.id];
  const out: Out[] = [];
  for (let i = 0; i < t.n; i++) {
    const r = def.render();
    out.push(Array.isArray(r) ? { data: r[0], right: r[1], sr: SFX_SR } : { data: r, sr: SFX_SR });
  }
  return out;
}
