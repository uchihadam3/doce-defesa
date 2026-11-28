/** Render tasks shared by the render worker and the main-thread fallback (pure). */
import { type InstId, renderZone } from './instruments';
import { renderSfx } from './sfx';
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
  const out: Out[] = [];
  for (let i = 0; i < t.n; i++) out.push(renderSfx(t.id));
  return out;
}
