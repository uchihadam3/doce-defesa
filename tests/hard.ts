/**
 * Modo Difícil: em cada fase, o melhor robô (ótimo) vence no máximo 1 de 30 partidas (1 ou 2 das sementes 1 a 60).
 * Uma pessoa joga bem melhor que o robô; essa única vitória prova que a fase é possível.
 */
import { LEVELS, play } from './bots';
const only = process.argv.find((a) => a.startsWith('--w='))?.slice(4);
const N = 60;
let fail = 0;
for (const lv of LEVELS.filter((l) => !l.endless && (!only || String(l.world) === only))) {
  const wins: number[] = [];
  for (let s = 1; s <= N && wins.length < 3; s++) if (play(lv, 'otimo', s, {}, true).state === 'won') wins.push(s);
  if (wins.length === 0) { fail++; console.log(`  ✗ ${lv.id}: o Modo Difícil tem que ser possível (o robô ótimo não venceu nenhuma de ${N})`); }
  if (wins.length >= 3) { fail++; console.log(`  ✗ ${lv.id}: o Modo Difícil está fácil demais (o robô ótimo venceu mais de 2 de ${N})`); }
  console.log(`${lv.id} difícil: robô ótimo venceu ${wins.length >= 3 ? '3+' : wins.length} de ${N}${wins.length ? ` (semente ${wins.join(', ')})` : ''}`);
}
console.log(fail ? `\n${fail} problema(s)` : '\ntudo certo');
process.exit(fail ? 1 : 0);
