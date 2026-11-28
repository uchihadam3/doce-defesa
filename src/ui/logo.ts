/**
 * O logotipo DOCE DEFESA: letras rosa brilhantes com contorno grosso de chocolate, pingos de
 * chocolate e um coraçãozinho. Cada letra é um grupo próprio para a animação de "cair como bala".
 */

// larguras dos glifos da Fredoka 700 a 112px (medidas uma vez; o espaçamento extra é 3)
const W: Record<string, number> = { D: 73.36, O: 80.75, C: 70.67, E: 67.54, F: 68.66, S: 60.7, A: 79.63, ' ': 26.32 };
const TEXT = 'DOCE DEFESA';
const LS = 3;
const CX = 380;
const FONT = `font-family="Fredoka, 'Trebuchet MS', sans-serif" font-weight="700" font-size="112"`;

interface Glyph { ch: string; x: number; i: number }
const GLYPHS: Glyph[] = (() => {
  const total = [...TEXT].reduce((s, c) => s + W[c], 0) + LS * (TEXT.length - 1);
  let x = CX - total / 2;
  let i = 0;
  const out: Glyph[] = [];
  for (const ch of TEXT) {
    if (ch !== ' ') out.push({ ch, x: x + W[ch] / 2, i: i++ });
    x += W[ch] + LS;
  }
  return out;
})();

// pingos: x, altura (a partir de y=96)
const DRIPS: [number, number][] = [
  [92, 58], [168, 40], [246, 70], [330, 34], [416, 62], [497, 38], [574, 76], [650, 44],
];

let uid = 0;

export const SUBTITLE = 'Até que a formiga nos separe';

/**
 * @param cls classes extras: `anim` (revelação completa), `shiny` (brilho de tempos em tempos), `bob` (flutua)
 */
export function logoHTML(cls = '', sub = true): string {
  const id = `dl${++uid}`;
  const origin = (g: Glyph) => `style="--i:${g.i};transform-origin:${g.x.toFixed(1)}px 124px"`;
  const choc = GLYPHS.map((g) => `<g class="lt" ${origin(g)}><text x="${g.x.toFixed(1)}" y="122" text-anchor="middle" ${FONT} fill="url(#${id}c)" stroke="url(#${id}c)" stroke-width="26" stroke-linejoin="round">${g.ch}</text></g>`).join('');
  const pink = GLYPHS.map(
    (g) =>
      `<g class="lt" ${origin(g)}><text x="${g.x.toFixed(1)}" y="114" text-anchor="middle" ${FONT} fill="url(#${id}p)" stroke="#7a2a44" stroke-width="5" stroke-linejoin="round" paint-order="stroke">${g.ch}</text>` +
      `<text x="${(g.x - 3).toFixed(1)}" y="109" text-anchor="middle" ${FONT} fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.5">${g.ch}</text></g>`,
  ).join('');
  const clip = GLYPHS.map((g) => `<text x="${g.x.toFixed(1)}" y="114" text-anchor="middle" ${FONT}>${g.ch}</text>`).join('');
  const drips = DRIPS.map(([x, hgt], k) => `<g class="drip" style="--d:${k}"><rect x="${x}" y="96" width="${hgt > 50 ? 17 : 14}" height="${hgt}" rx="7.5"/><circle cx="${x + (hgt > 50 ? 8.5 : 7)}" cy="${96 + hgt - 6}" r="${hgt > 50 ? 10 : 8.5}"/></g>`).join('');
  const d = GLYPHS[4]; // o D de DEFESA ganha o coração
  return `<div class="dlogo ${cls}">
  <svg class="dlogo-svg" viewBox="-22 -10 804 196" role="img" aria-label="Doce Defesa">
    <defs>
      <linearGradient id="${id}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6fa"/><stop offset=".42" stop-color="#ffb8d0"/><stop offset="1" stop-color="#ec5f92"/></linearGradient>
      <linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a3a22"/><stop offset="1" stop-color="#3a1a0e"/></linearGradient>
      <linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <clipPath id="${id}k">${clip}</clipPath>
    </defs>
    <g class="drips" fill="url(#${id}c)">${drips}</g>
    <g class="l-choc">${choc}</g>
    <g class="l-pink">${pink}</g>
    <g clip-path="url(#${id}k)"><rect class="shine" x="-160" y="-10" width="110" height="200" fill="url(#${id}s)" transform="skewX(-18)"/></g>
    <g transform="translate(${(d.x - 4).toFixed(1)} 22) rotate(-10)"><g class="heart">
      <path d="M0 22 C-26 6 -26 -14 -12 -16 C-6 -17 -1 -12 0 -8 C1 -12 6 -17 12 -16 C26 -14 26 6 0 22Z" fill="#ff5c8a" stroke="#7a2a44" stroke-width="3"/>
      <ellipse cx="-8" cy="-7" rx="4" ry="2.4" fill="#fff" opacity=".7" transform="rotate(-30 -8 -7)"/>
    </g></g>
  </svg>${sub ? `<div class="dlogo-sub"><i></i><span>${SUBTITLE}</span><i></i></div>` : ''}
</div>`;
}
