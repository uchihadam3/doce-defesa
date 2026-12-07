/** Confere que o Modo Difícil é mais difícil que o normal em todas as fases (robôs ótimo e bom, 6 sementes). */
import { LEVELS, play } from './bots';
const only = process.argv.find((a) => a.startsWith('--w='))?.slice(4);
let fail = 0;
for (const lv of LEVELS.filter((l) => !l.endless && (!only || String(l.world) === only))) {
  const sc: number[] = [], txt: string[] = [];
  for (const hard of [false, true]) {
    let w = 0, f = 0, wo = 0;
    for (const sk of ['otimo', 'bom'] as const) for (let s = 1; s <= 6; s++) { const r = play(lv, sk, s, {}, hard); if (r.state === 'won') { w++; f += r.slices; if (sk === 'otimo') wo++; } }
    sc.push(w * 6 + f); txt.push(`${hard ? 'difícil' : 'normal'} ${w}/12`);
    if (hard && wo === 0 && !lv.boss) { fail++; console.log(`  ✗ ${lv.id}: o Modo Difícil tem que ser possível`); }
  }
  const ok = sc[1] < sc[0] * 0.8 || sc[1] <= 12;
  if (!ok) { fail++; console.log(`  ✗ ${lv.id}: o Modo Difícil tem que ser bem mais difícil que o normal`); }
  console.log(`${lv.id} ${txt.join(' · ')} (pontos ${sc[0]} → ${sc[1]})`);
}
console.log(fail ? `\n${fail} problema(s)` : '\ntudo certo');
process.exit(fail ? 1 : 0);
