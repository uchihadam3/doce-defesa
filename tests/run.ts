/** Testes: a batalha roda sem erro e a dificuldade está na faixa certa. */
import { LEVELS, play, type Skill } from './bots';

let fail = 0;
const ok = (cond: boolean, msg: string) => { if (!cond) { fail++; console.log('  ✗ ' + msg); } };
const verbose = process.argv.includes('-v');

const only = process.argv.find((a) => a.startsWith('--w='))?.slice(4);
for (const lv of LEVELS.filter((l) => !only || String(l.world) === only)) {
  const res: Record<Skill, { win: number; stars: number; slices: number }> = { otimo: { win: 0, stars: 0, slices: 0 }, bom: { win: 0, stars: 0, slices: 0 }, medio: { win: 0, stars: 0, slices: 0 }, ruim: { win: 0, stars: 0, slices: 0 } };
  const N = 6;
  for (const sk of ['otimo', 'bom', 'medio', 'ruim'] as Skill[]) {
    for (let s = 1; s <= N; s++) {
      const r = play(lv, sk, s);
      if (r.state === 'won') res[sk].win++;
      res[sk].stars += r.stars;
      res[sk].slices += r.slices;
      if (verbose && s === 1) console.log(`   ${lv.id} ${sk}: ${r.state} t=${r.time}s fatias=${r.slices} ★${r.stars} kills=${r.stats.kills} perdidos=${r.stats.lostSweets} roubos=${r.stats.thefts}`);
    }
  }
  const line = (['otimo', 'bom', 'medio', 'ruim'] as Skill[]).map((k) => `${k} ${res[k].win}/${N} (fatias ${(res[k].slices / N).toFixed(1)})`).join(' · ');
  console.log(`${lv.id} ${lv.name}: ${line}`);
  // Os robôs jogam pior que uma pessoa: do Mundo 2 em diante a fase só precisa ser POSSÍVEL para o robô
  // (o ótimo vence de vez em quando); uma pessoa que pensa vence mais. E ela não pode ser fácil demais.
  if (lv.world === 1) {
    ok(res.otimo.win >= N - 1, `${lv.id}: o jogador ótimo tem que vencer quase sempre`);
    ok(res.bom.win >= N - 2, `${lv.id}: o jogador bom tem que vencer na maioria das vezes`);
  } else {
    ok(res.otimo.win >= (lv.boss ? 1 : 2), `${lv.id}: tem que ser possível (o robô ótimo vence ${lv.boss ? 'pelo menos uma vez' : 'de vez em quando'})`);
    if (lv.index >= 2) ok(res.medio.win <= N - 2, `${lv.id}: não pode ser fácil demais (o jogador médio não pode vencer quase sempre)`);
    if (lv.index >= 2) ok(res.bom.win < N - 1 || res.bom.slices / N < 5.5, `${lv.id}: não pode ser fácil demais (o jogador bom não pode sair sempre com o bolo inteiro)`);
  }
  if (lv.index >= 4 || lv.world >= 2) ok(res.ruim.win <= N - 2, `${lv.id}: quem joga mal tem que conseguir perder`);
  if (lv.world >= 2 && lv.boss) ok(res.medio.win <= N - 2, `${lv.id}: o chefe do mundo ${lv.world} tem que exigir jogar bem`);
  else if (lv.index >= 2) ok(res.ruim.slices / N < 6, `${lv.id}: quem joga mal tem que perder fatias`);
}
console.log(fail ? `\n${fail} problema(s)` : '\ntudo certo');
process.exit(fail ? 1 : 0);
