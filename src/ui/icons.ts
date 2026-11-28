/**
 * Ícones em SVG inline (sem emoji). Os coloridos têm cores próprias; os de traço usam currentColor.
 * Use `icon('coin')` para o HTML pronto dentro de um <i class="ic">.
 */

const S = (body: string, vb = '0 0 24 24') => `<svg viewBox="${vb}" aria-hidden="true" focusable="false">${body}</svg>`;
const STROKE = 'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';

const STAR_D = 'M12 2.6l2.85 5.9 6.5.82-4.78 4.47 1.24 6.43L12 17.08 6.19 20.22l1.24-6.43L2.65 9.32l6.5-.82z';

export const I = {
  coin: S(
    '<circle cx="12" cy="12.6" r="10" fill="#d98a12"/><circle cx="12" cy="11.4" r="10" fill="#ffd34d"/><circle cx="12" cy="11.4" r="7.2" fill="#ffc22e" stroke="#e8a020" stroke-width="1.3"/>' +
      '<path d="M12 15.6c-3.1-2-4.3-3.5-4.3-5 0-1.2.9-2.1 2.1-2.1.9 0 1.7.5 2.2 1.3.5-.8 1.3-1.3 2.2-1.3 1.2 0 2.1.9 2.1 2.1 0 1.5-1.2 3-4.3 5z" fill="#fff4c8"/>' +
      '<ellipse cx="7.6" cy="5.9" rx="2.7" ry="1.2" fill="#fff" opacity=".75" transform="rotate(-32 7.6 5.9)"/>',
  ),
  star: S(`<path d="${STAR_D}" fill="#ffd34d" stroke="#c9840f" stroke-width="1.7" stroke-linejoin="round"/><path d="M8.6 9.6c.8-.3 1.6-.5 2.4-.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".85" fill="none"/>`),
  starEmpty: S(`<path d="${STAR_D}" fill="rgba(60,25,15,.35)" stroke="rgba(255,240,230,.45)" stroke-width="1.6" stroke-linejoin="round"/>`),
  starLine: S(`<path d="${STAR_D}" ${STROKE} stroke-width="2"/>`),
  sugar: S(
    '<path d="M12 2.8l8.4 4.3L12 11.4 3.6 7.1z" fill="#fff"/><path d="M3.6 7.1l8.4 4.3v9.9l-8.4-4.3z" fill="#ffe1ec"/><path d="M20.4 7.1L12 11.4v9.9l8.4-4.3z" fill="#f4b6cc"/>' +
      '<path d="M12 2.8l8.4 4.3v9.9L12 21.3l-8.4-4.3V7.1zM12 11.4v9.9M3.6 7.1l8.4 4.3 8.4-4.3" fill="none" stroke="#c4708f" stroke-width="1.1" stroke-linejoin="round"/>' +
      '<circle cx="7" cy="12" r=".9" fill="#fff"/><circle cx="16.5" cy="14" r=".8" fill="#fff" opacity=".8"/>',
  ),
  lock: S(
    '<path d="M7.4 10.4V7.6a4.6 4.6 0 0 1 9.2 0v2.8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><rect x="4.2" y="9.8" width="15.6" height="11.6" rx="3.2" fill="currentColor"/><circle cx="12" cy="14.6" r="1.7" fill="rgba(0,0,0,.35)"/><rect x="11.1" y="15" width="1.8" height="3.4" rx=".9" fill="rgba(0,0,0,.35)"/>',
  ),
  play: S('<path d="M8 5.2v13.6c0 .9 1 1.4 1.7.9l10-6.8a1.1 1.1 0 0 0 0-1.8l-10-6.8C9 3.8 8 4.3 8 5.2z" fill="currentColor"/>'),
  pause: S('<rect x="5.5" y="4.5" width="4.6" height="15" rx="1.8" fill="currentColor"/><rect x="13.9" y="4.5" width="4.6" height="15" rx="1.8" fill="currentColor"/>'),
  gear: S(
    '<path d="M10.3 2.5h3.4l.5 2.6a7.6 7.6 0 0 1 1.9 1.1l2.5-.9 1.7 2.9-2 1.7a7.7 7.7 0 0 1 0 2.2l2 1.7-1.7 2.9-2.5-.9a7.6 7.6 0 0 1-1.9 1.1l-.5 2.6h-3.4l-.5-2.6a7.6 7.6 0 0 1-1.9-1.1l-2.5.9-1.7-2.9 2-1.7a7.7 7.7 0 0 1 0-2.2l-2-1.7 1.7-2.9 2.5.9a7.6 7.6 0 0 1 1.9-1.1z" fill="currentColor"/><circle cx="12" cy="12" r="3" fill="rgba(0,0,0,.3)"/>',
  ),
  back: S(`<path d="M15.5 4.5L8 12l7.5 7.5" ${STROKE} stroke-width="3.4"/>`),
  next: S(`<path d="M8.5 4.5L16 12l-7.5 7.5" ${STROKE} stroke-width="3.4"/>`),
  close: S(`<path d="M6 6l12 12M18 6L6 18" ${STROKE} stroke-width="3.2"/>`),
  check: S(`<path d="M5 12.5l4.6 4.6L19 7.5" ${STROKE} stroke-width="3.4"/>`),
  cake: S(
    '<path d="M3 19.5l16.5-7.2v5.4c0 .8-.5 1.5-1.2 1.8z" fill="#f6d3a0"/><path d="M3 19.5V14L19.5 6.8v5.5z" fill="#ffc6da"/><path d="M3 14l16.5-7.2c.6 1.6-.7 2.4-1.6 2.6-.8.9-1.8.6-2.4 1.4-1 1-2 .4-2.7 1.3-.9.9-1.9.4-2.6 1.2-1 .9-1.9.3-2.6 1.1C6.6 15.3 4.6 15.4 3 14z" fill="#fff4f8"/>' +
      '<path d="M3 16.6l16.5-7.2" stroke="#e86b95" stroke-width="1.2"/><circle cx="15.6" cy="5.4" r="2.2" fill="#e8213f"/><path d="M15.8 3.3c.4-1 1.2-1.6 2.2-1.8" stroke="#5a8a3a" stroke-width="1" fill="none" stroke-linecap="round"/><circle cx="14.9" cy="4.8" r=".6" fill="#fff" opacity=".8"/>' +
      '<path d="M3 14v5.5l16.5-7.2V6.8" fill="none" stroke="#a8603a" stroke-width="1" stroke-linejoin="round"/>',
  ),
  cakeSad: S(
    '<path d="M4 20h16v-6.5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2z" fill="#ffc6da"/><path d="M4 14.4c2 1.4 4 1.4 6 0s4-1.4 6 0 3 1.2 4 .6" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
      '<circle cx="9.3" cy="16.6" r=".9" fill="#5a2a1e"/><circle cx="14.7" cy="16.6" r=".9" fill="#5a2a1e"/><path d="M10.6 19c.8-.6 2-.6 2.8 0" stroke="#5a2a1e" stroke-width="1" fill="none" stroke-linecap="round"/>' +
      '<path d="M7 11.5V9M12 11.5V8.5M17 11.5V9" stroke="#ffe28a" stroke-width="1.6" stroke-linecap="round"/>',
  ),
  heart: S(
    '<path d="M12 21C5.2 16.6 2.5 13.3 2.5 9.6 2.5 6.6 4.8 4.4 7.6 4.4c1.8 0 3.4 1 4.4 2.5 1-1.5 2.6-2.5 4.4-2.5 2.8 0 5.1 2.2 5.1 5.2 0 3.7-2.7 7-9.5 11.4z" fill="#ff5c8a" stroke="#b8305a" stroke-width="1.3" stroke-linejoin="round"/><ellipse cx="7.4" cy="8.4" rx="2.1" ry="1.3" fill="#fff" opacity=".7" transform="rotate(-35 7.4 8.4)"/>',
  ),
  heartLine: S(`<path d="M12 20C5.8 16 3.3 13 3.3 9.6c0-2.6 2-4.6 4.5-4.6 1.7 0 3.2.9 4.2 2.3 1-1.4 2.5-2.3 4.2-2.3 2.5 0 4.5 2 4.5 4.6C20.7 13 18.2 16 12 20z" ${STROKE}/>`),
  oven: S(
    '<rect x="2.5" y="3" width="19" height="18" rx="3" fill="#ffd1e0" stroke="#b8305a" stroke-width="1.3"/><rect x="5" y="8.2" width="14" height="10" rx="2" fill="#5a2a1e"/><rect x="6.5" y="9.6" width="11" height="7.2" rx="1.4" fill="#ff9a3c"/>' +
      '<path d="M7 15c1.5-2 3-2 4.5 0s3 2 4.5 0" stroke="#ffe28a" stroke-width="1.4" fill="none"/><circle cx="6.5" cy="5.6" r="1.1" fill="#b8305a"/><circle cx="10" cy="5.6" r="1.1" fill="#b8305a"/><rect x="13" y="5" width="6" height="1.3" rx=".6" fill="#b8305a"/>',
  ),
  book: S(
    '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z" fill="#ff8fb3" stroke="#a8305a" stroke-width="1.3" stroke-linejoin="round"/><path d="M4 21.5A2.5 2.5 0 0 1 6.5 19H20v3H6.5" fill="#fff4ee" stroke="#a8305a" stroke-width="1.3" stroke-linejoin="round"/>' +
      '<path d="M12.5 14.2c-2.4-1.6-3.4-2.7-3.4-3.9 0-.9.7-1.6 1.6-1.6.7 0 1.4.4 1.8 1 .4-.6 1-1 1.8-1 .9 0 1.6.7 1.6 1.6 0 1.2-1 2.3-3.4 3.9z" fill="#fff"/><path d="M7 2v17" stroke="#a8305a" stroke-width="1" opacity=".5"/>',
  ),
  shop: S(
    '<rect x="3.5" y="10" width="17" height="11" rx="1.6" fill="#fff4ee" stroke="#8a4a2e" stroke-width="1.3"/><rect x="9.5" y="14" width="5" height="7" rx="1" fill="#c07a4a"/>' +
      '<path d="M2.5 6.5L4.5 3h15l2 3.5v2.2a2.3 2.3 0 0 1-3.8 1.6 2.3 2.3 0 0 1-3.8 0 2.3 2.3 0 0 1-3.8 0 2.3 2.3 0 0 1-3.8 0A2.3 2.3 0 0 1 2.5 8.7z" fill="#ff8fb3" stroke="#a8305a" stroke-width="1.3" stroke-linejoin="round"/>' +
      '<path d="M8.3 3l-1 7.3M12 3v7.3M15.7 3l1 7.3" stroke="#fff" stroke-width="1.6"/>',
  ),
  crown: S(
    '<path d="M3 8l4.3 3.6L12 4.5l4.7 7.1L21 8l-1.8 10.5H4.8z" fill="#ffd34d" stroke="#b87a0c" stroke-width="1.4" stroke-linejoin="round"/><rect x="4.6" y="17.2" width="14.8" height="3.2" rx="1" fill="#ffb92e" stroke="#b87a0c" stroke-width="1.2"/>' +
      '<circle cx="12" cy="12.8" r="1.6" fill="#ff5c8a"/><circle cx="7.4" cy="14.2" r="1.1" fill="#8fe3b0"/><circle cx="16.6" cy="14.2" r="1.1" fill="#8fe3b0"/><circle cx="12" cy="4.4" r="1.3" fill="#ffd34d" stroke="#b87a0c"/>',
  ),
  spoon: S(
    '<ellipse cx="15.5" cy="7.5" rx="4.6" ry="5.8" transform="rotate(40 15.5 7.5)" fill="#d8dde6" stroke="#6a7484" stroke-width="1.3"/><ellipse cx="14.6" cy="6.4" rx="1.6" ry="2.6" transform="rotate(40 14.6 6.4)" fill="#fff" opacity=".8"/>' +
      '<path d="M12 11.2L3.4 20.4" stroke="#6a7484" stroke-width="3.6" stroke-linecap="round"/><path d="M12 11.2L3.4 20.4" stroke="#c4cad6" stroke-width="1.6" stroke-linecap="round"/>',
  ),
  flag: S('<path d="M5.5 21.5V3" stroke="#8a5236" stroke-width="2.4" stroke-linecap="round"/><path d="M6.5 3.8h11.5l-2.6 4.1 2.6 4.1H6.5z" fill="#ff5c8a" stroke="#a8305a" stroke-width="1.2" stroke-linejoin="round"/><circle cx="5.5" cy="3" r="1.6" fill="#ffd34d"/>'),
  restart: S(`<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" ${STROKE} stroke-width="3"/><path d="M19.8 3.8v4.6h-4.6" ${STROKE} stroke-width="3"/>`),
  map: S(
    '<path d="M2.8 5.6l5.8-2.2 6.8 2.2 5.8-2.2v15l-5.8 2.2-6.8-2.2-5.8 2.2z" fill="#fff4ee" stroke="#8a4a2e" stroke-width="1.3" stroke-linejoin="round"/><path d="M8.6 3.4v15M15.4 5.6v15" stroke="#8a4a2e" stroke-width="1.1" opacity=".6"/>' +
      '<path d="M5 15.2c2-.5 2.5-3 4.6-3.4 2.4-.4 2.6 2.2 4.8 1.6 1.6-.4 2-2.6 3.8-3" stroke="#ff5c8a" stroke-width="1.5" stroke-dasharray="1.6 1.6" fill="none" stroke-linecap="round"/><circle cx="18.4" cy="9.4" r="1.6" fill="#ff5c8a"/>',
  ),
  home: S(`<path d="M3.5 11L12 4l8.5 7M6 9.5V20h12V9.5" ${STROKE}/>`),
  trash: S(`<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5" ${STROKE} stroke-width="2.2"/>`),
  copy: S(`<rect x="8.5" y="8.5" width="11.5" height="12.5" rx="2.4" ${STROKE} stroke-width="2.2"/><path d="M15.5 5.5V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9.5a2 2 0 0 0 2 2h.5" ${STROKE} stroke-width="2.2"/>`),
  paste: S(`<path d="M9 4.5H7a2 2 0 0 0-2 2V19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6.5a2 2 0 0 0-2-2h-2" ${STROKE} stroke-width="2.2"/><rect x="9" y="2.8" width="6" height="3.6" rx="1.2" ${STROKE} stroke-width="2.2"/><path d="M9 12.5h6M9 16h4" ${STROKE} stroke-width="2.2"/>`),
  download: S(`<path d="M12 3.5v11M7 10l5 5 5-5M4.5 20h15" ${STROKE} stroke-width="2.8"/>`),
  fullscreen: S(`<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" ${STROKE} stroke-width="2.6"/>`),
  music: S('<path d="M9 17.5V5.2l10-2.2v12.2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><ellipse cx="6.4" cy="17.6" rx="3" ry="2.4" fill="currentColor"/><ellipse cx="16.4" cy="15.3" rx="3" ry="2.4" fill="currentColor"/>'),
  speaker: S(`<path d="M4 9.5h3.5L12.5 5v14l-5-4.5H4z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M16 9a4.2 4.2 0 0 1 0 6M18.6 6.4a8 8 0 0 1 0 11.2" ${STROKE} stroke-width="2.2"/>`),
  shake: S(`<rect x="7.5" y="3.5" width="9" height="17" rx="2.2" ${STROKE} stroke-width="2.2"/><path d="M3.5 8.5v7M20.5 8.5v7" ${STROKE} stroke-width="2.2"/><circle cx="12" cy="17.2" r="1" fill="currentColor"/>`),
  bulb: S(
    '<path d="M12 2.8a6.8 6.8 0 0 0-4.2 12.2c.8.6 1.2 1.5 1.2 2.4v.6h6v-.6c0-.9.4-1.8 1.2-2.4A6.8 6.8 0 0 0 12 2.8z" fill="#ffe28a" stroke="#c9840f" stroke-width="1.4"/><rect x="9" y="18.6" width="6" height="2.8" rx="1.2" fill="#c4b4a8"/><path d="M9.6 9.2a2.8 2.8 0 0 1 2.4-2.1" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none"/>',
  ),
  diamond: S(`<path d="M6.5 4h11l3.5 5-9 11L3 9z" ${STROKE} stroke-width="2.2"/><path d="M3 9h18M9.5 4L12 20l2.5-16" ${STROKE} stroke-width="1.6"/>`),
  clock: S(`<circle cx="12" cy="12" r="8.6" ${STROKE} stroke-width="2.2"/><path d="M12 7.2V12l3.2 2" ${STROKE} stroke-width="2.2"/>`),
  sparkle: S('<path d="M12 1.5c.7 5.3 3.2 7.8 8.5 8.5-5.3.7-7.8 3.2-8.5 8.5-.7-5.3-3.2-7.8-8.5-8.5 5.3-.7 7.8-3.2 8.5-8.5z" fill="currentColor"/><path d="M19.5 15.5c.3 2 1.2 2.9 3 3.2-1.8.3-2.7 1.2-3 3.2-.3-2-1.2-2.9-3-3.2 1.8-.3 2.7-1.2 3-3.2z" fill="currentColor" opacity=".7"/>'),
  ant: S(
    '<g fill="#b8342a" stroke="#5a1410" stroke-width="1"><ellipse cx="17.6" cy="13.4" rx="4.2" ry="3.4"/><ellipse cx="11.6" cy="13.2" rx="2.2" ry="1.9"/><circle cx="6.6" cy="12" r="3"/></g>' +
      '<path d="M5.2 9.4C4.6 7.4 3.4 6.4 2 6.2M7.4 9.2c.2-2 1.2-3.2 2.6-3.6M10.6 14.8l-2 4.2M12.4 14.9l1.4 4.3M11 11.6l-2.4-3.2M12.4 11.5l1.6-3.4" stroke="#5a1410" stroke-width="1.1" stroke-linecap="round" fill="none"/><circle cx="5.6" cy="11.3" r=".9" fill="#fff"/>',
  ),
  bow: S(
    '<path d="M12 12L4 6.5c-1.4-1-3 0-2.6 1.7l1.2 5.2c.3 1.4 1.8 2 3 1.3zM12 12l8-5.5c1.4-1 3 0 2.6 1.7l-1.2 5.2c-.3 1.4-1.8 2-3 1.3z" fill="#ff7aa8" stroke="#b8305a" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<path d="M10.6 13.5L8 20.5l2.4-.8 1.6 1.6M13.4 13.5l2.6 7-2.4-.8-1.6 1.6" fill="#ff9cc0" stroke="#b8305a" stroke-width="1.1" stroke-linejoin="round"/><rect x="9.8" y="9.8" width="4.4" height="4.4" rx="1.6" fill="#ff5c8a" stroke="#b8305a" stroke-width="1.2"/>',
  ),
  flowers: S(
    '<path d="M2.5 15c3 3 16 3 19 0" stroke="#5aa84a" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      [
        [5, 14.2, '#ff8fb3'],
        [12, 16, '#ffd34d'],
        [19, 14.2, '#c8a8ff'],
      ]
        .map(([x, y, c]) => `<g transform="translate(${x} ${y})"><circle r="2.2" cy="-2.6" fill="${c}"/><circle r="2.2" cx="2.5" cy="-.8" fill="${c}"/><circle r="2.2" cx="1.5" cy="2" fill="${c}"/><circle r="2.2" cx="-1.5" cy="2" fill="${c}"/><circle r="2.2" cx="-2.5" cy="-.8" fill="${c}"/><circle r="1.4" fill="#fff4c8"/></g>`)
        .join(''),
  ),
  chefHat: S(
    '<path d="M6.5 14.5C3.6 14 2.4 11.4 3.4 9.2c1-2 3.2-2.4 4.4-1.8C8.4 4.8 10.2 3.4 12 3.4s3.6 1.4 4.2 4c1.2-.6 3.4-.2 4.4 1.8 1 2.2-.2 4.8-3.1 5.3z" fill="#fff" stroke="#9a8a80" stroke-width="1.3" stroke-linejoin="round"/>' +
      '<rect x="6.5" y="14" width="11" height="6.5" rx="1.4" fill="#f4ece6" stroke="#9a8a80" stroke-width="1.3"/><path d="M9.5 14.5v5.5M12 14.5v5.5M14.5 14.5v5.5" stroke="#d8ccc4" stroke-width="1"/>',
  ),
  bowTie: S(
    '<path d="M11 12L3.2 7.2c-.9-.6-2 .1-2 1.1v7.4c0 1 1.1 1.7 2 1.1zM13 12l7.8-4.8c.9-.6 2 .1 2 1.1v7.4c0 1-1.1 1.7-2 1.1z" fill="#ffd34d" stroke="#b87a0c" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<rect x="9.6" y="9.4" width="4.8" height="5.2" rx="1.6" fill="#ffb92e" stroke="#b87a0c" stroke-width="1.2"/><path d="M4 10l2 1M4 14l2-1" stroke="#fff" stroke-width="1" opacity=".7"/>',
  ),
  tongs: S(
    '<path d="M5 3.5l9.5 11.2 1.4 4.6c.3.9 1.4 1.1 2 .4l.6-.7" fill="none" stroke="#8a95a8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M3.5 5.5l11.2 9.5 4.6 1.4" fill="none" stroke="#b4bdcc" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M2.8 2.8l3.4 3.4" stroke="#ff8fb3" stroke-width="4" stroke-linecap="round"/><path d="M15.4 19.5l3-1.4 1.6 3.2-3.2 1.2z" fill="#fff" stroke="#c4708f" stroke-width="1"/>',
  ),
  jar: S(
    '<rect x="5" y="2.8" width="14" height="3.6" rx="1.2" fill="#ff8fb3" stroke="#a8305a" stroke-width="1.2"/><path d="M6 6.4h12v1.4c1.6.8 2.4 2.4 2.4 4.2v6.2a3 3 0 0 1-3 3H6.6a3 3 0 0 1-3-3V12c0-1.8.8-3.4 2.4-4.2z" fill="#e8f6ff" stroke="#7a9ab0" stroke-width="1.2" opacity=".95"/>' +
      '<path d="M4.4 13.5h15.2v4.7a2.4 2.4 0 0 1-2.4 2.4H6.8a2.4 2.4 0 0 1-2.4-2.4z" fill="#fff"/><path d="M7 14.5l2-1.5 2 1.5-2 1.5zM12.5 16.5l2-1.5 2 1.5-2 1.5z" fill="#ffd1e0" stroke="#c4708f" stroke-width=".7"/><path d="M6.5 9.5c0-.8.4-1.4 1-1.8" stroke="#fff" stroke-width="1.4" stroke-linecap="round" fill="none"/>',
  ),
  sprinkles: S(
    '<path d="M6 11a4 4 0 0 1 .4-7.9A5 5 0 0 1 16 3.4a3.8 3.8 0 0 1 2.2 7.4z" fill="#fff4ee" stroke="#c4a094" stroke-width="1.2" stroke-linejoin="round"/>' +
      [
        [6, 14, '#ff5c8a', 25],
        [10, 17.5, '#4fcf8a', -20],
        [14, 13.5, '#ffd34d', 30],
        [17.5, 17, '#7ab8ff', -25],
        [8, 21, '#c88aff', 15],
        [15, 21, '#ff8a3c', -10],
      ]
        .map(([x, y, c, r]) => `<rect x="${(x as number) - 0.8}" y="${(y as number) - 1.8}" width="1.6" height="3.6" rx=".8" fill="${c}" transform="rotate(${r} ${x} ${y})"/>`)
        .join(''),
  ),
  ribbon: S('<path d="M7 2.5h10v9.5l-5 3.4-5-3.4z" fill="#ff5c8a"/><circle cx="12" cy="15" r="6" fill="#ffd34d" stroke="#b87a0c" stroke-width="1.3"/><circle cx="12" cy="15" r="3.4" fill="none" stroke="#b87a0c" stroke-width="1"/>'),
  whisk: S(
    '<path d="M12 13.5c-3.2-3.2-4.4-8.6-2.2-10.2S15.2 6.8 12 13.5zM12 13.5c-1.4-4.2-.6-9.6 1.6-10S14 9 12 13.5zM12 13.5C8.8 10.8 5.6 6.6 6.8 4.4s5.6 3 5.2 9.1z" fill="none" stroke="#c4cad6" stroke-width="1.4"/>' +
      '<path d="M12 13.5v8" stroke="#ff8fb3" stroke-width="3" stroke-linecap="round"/>',
  ),
  info: S(`<circle cx="12" cy="12" r="9" ${STROKE} stroke-width="2.2"/><path d="M12 11v5.5" ${STROKE}/><circle cx="12" cy="7.6" r="1.4" fill="currentColor"/>`),
  plus: S(`<path d="M12 5v14M5 12h14" ${STROKE} stroke-width="3.2"/>`),
  equals: S(`<path d="M5 9h14M5 15h14" ${STROKE} stroke-width="3.2"/>`),
  question: S(`<path d="M8.6 8.6a3.6 3.6 0 1 1 5.2 3.2c-1.2.6-1.8 1.4-1.8 2.6v.6" ${STROKE} stroke-width="3"/><circle cx="12" cy="19" r="1.7" fill="currentColor"/>`),
  weight: S('<path d="M6.6 8h10.8l3 12H3.6z" fill="#8a6a5a" stroke="#4a2a1e" stroke-width="1.3" stroke-linejoin="round"/><circle cx="12" cy="5.4" r="2.6" fill="none" stroke="#4a2a1e" stroke-width="1.6"/>'),
  shield: S('<path d="M12 2.8l7.5 3v5.6c0 4.8-3.2 8.4-7.5 9.8-4.3-1.4-7.5-5-7.5-9.8V5.8z" fill="#ff8fb3" stroke="#a8305a" stroke-width="1.3" stroke-linejoin="round"/><path d="M12 5.4v13.4" stroke="#fff" stroke-width="1.4" opacity=".6"/>'),
  caterpillar: S(
    '<path d="M2.6 19.6l.6 1.8M6.6 18.4l.4 1.9M10.8 18.2l.2 2M15 16.4l.6 1.8" stroke="#2f6a1e" stroke-width="1.3" stroke-linecap="round"/>' +
      '<g stroke="#2f6a1e" stroke-width="1.1"><circle cx="3.6" cy="17" r="2.7" fill="#8fd84a"/><circle cx="7.6" cy="15.6" r="3" fill="#a8e05a"/><circle cx="11.8" cy="15.4" r="3.1" fill="#8fd84a"/><circle cx="15.6" cy="13.2" r="3.2" fill="#a8e05a"/></g>' +
      '<circle cx="7.4" cy="14.2" r=".9" fill="#ffd34d"/><circle cx="11.6" cy="14" r=".9" fill="#ffd34d"/><circle cx="15.4" cy="11.8" r=".9" fill="#ffd34d"/>' +
      '<path d="M18.4 5.6c-.4-1.8-1.4-2.8-2.6-3M21.2 5.8c.6-1.6 1.6-2.4 2.6-2.4" stroke="#2f6a1e" stroke-width="1.1" stroke-linecap="round" fill="none"/><circle cx="15.8" cy="2.6" r="1" fill="#ff5c8a"/><circle cx="23.6" cy="3.4" r="1" fill="#ff5c8a"/>' +
      '<circle cx="19.6" cy="9.2" r="3.9" fill="#c8f07a" stroke="#2f6a1e" stroke-width="1.1"/><circle cx="20.6" cy="8.6" r="1.1" fill="#2a1a0e"/><circle cx="20.9" cy="8.3" r=".35" fill="#fff"/><ellipse cx="21.4" cy="10.6" rx="1" ry=".6" fill="#ff8fb3"/><path d="M18 10.8q1 1 2 .2" stroke="#2a1a0e" stroke-width=".8" fill="none" stroke-linecap="round"/>',
  ),
  butterfly: S(
    '<path d="M11.4 11C9 5.6 5.4 3 2.6 3.6 1 4 .8 6.4 2 8.6c1.2 2 4.4 3.2 9.4 2.4z" fill="#ff9a5a" stroke="#a8401a" stroke-width="1.1" stroke-linejoin="round"/>' +
      '<path d="M12.6 11c2.4-5.4 6-8 8.8-7.4 1.6.4 1.8 2.8.6 5-1.2 2-4.4 3.2-9.4 2.4z" fill="#ff9a5a" stroke="#a8401a" stroke-width="1.1" stroke-linejoin="round"/>' +
      '<path d="M11.4 12.4c-4.4.2-7 2-7.2 4.4-.2 2 1.6 3.2 3.4 2.6 2.2-.8 3.6-3.4 3.8-7z" fill="#ffd34d" stroke="#a8601a" stroke-width="1.1" stroke-linejoin="round"/>' +
      '<path d="M12.6 12.4c4.4.2 7 2 7.2 4.4.2 2-1.6 3.2-3.4 2.6-2.2-.8-3.6-3.4-3.8-7z" fill="#ffd34d" stroke="#a8601a" stroke-width="1.1" stroke-linejoin="round"/>' +
      '<circle cx="5.4" cy="6.6" r="1.1" fill="#fff" opacity=".85"/><circle cx="18.6" cy="6.6" r="1.1" fill="#fff" opacity=".85"/><circle cx="7.4" cy="16.4" r=".8" fill="#fff" opacity=".8"/><circle cx="16.6" cy="16.4" r=".8" fill="#fff" opacity=".8"/>' +
      '<rect x="11" y="6.6" width="2" height="12" rx="1" fill="#5a2a1e"/><path d="M11.6 7c-.6-2-1.6-3.2-2.8-3.6M12.4 7c.6-2 1.6-3.2 2.8-3.6" stroke="#5a2a1e" stroke-width=".9" stroke-linecap="round" fill="none"/>',
  ),
  spatula: S(
    '<g transform="rotate(40 12 12)"><rect x="10.5" y="13.4" width="3" height="10" rx="1.5" fill="#d88a4a" stroke="#8a4a22" stroke-width="1.1"/><rect x="10.8" y="11.6" width="2.4" height="2.6" rx=".6" fill="#c4ccd8" stroke="#7a8698" stroke-width=".8"/>' +
      '<rect x="7.2" y=".8" width="9.6" height="11.6" rx="3" fill="#ff8fb3" stroke="#c23a66" stroke-width="1.2"/><path d="M10 3.6v5.6M14 3.6v5.6" stroke="#c23a66" stroke-width="1.2" stroke-linecap="round" opacity=".7"/><path d="M8.8 3.4c0-.9.5-1.4 1.2-1.6" stroke="#fff" stroke-width="1.2" stroke-linecap="round" fill="none" opacity=".85"/></g>',
  ),
  beetle: S(
    '<path d="M6 9l-3-2M6 13H2.6M6.4 17l-3 2M18 9l3-2M18 13h3.4M17.6 17l3 2" stroke="#22123a" stroke-width="1.4" stroke-linecap="round"/>' +
      '<ellipse cx="12" cy="14" rx="6.4" ry="7.4" fill="#5a3aa8" stroke="#22123a" stroke-width="1.2"/><path d="M12 7.4v13.8" stroke="#22123a" stroke-width="1"/>' +
      '<circle cx="12" cy="5.4" r="3" fill="#22123a"/><path d="M9.6 3.4l-1.6-2M14.4 3.4l1.6-2" stroke="#22123a" stroke-width="1.1" stroke-linecap="round"/>' +
      '<path d="M8.4 4.2h7.2l-1-2.2H9.4z" fill="#1a1416" stroke="#e8b84a" stroke-width=".7"/><ellipse cx="9.6" cy="11" rx="1.4" ry="2.4" fill="#fff" opacity=".45"/>',
  ),
  boat: S(
    '<path d="M12 3v11" stroke="#e8263f" stroke-width="1.6"/><path d="M12.6 4l6.2 7.4h-6.2z" fill="#f4d49a" stroke="#a8743a" stroke-width="1"/>' +
      '<path d="M2.6 14.4h18.8l-2.6 5H5.2z" fill="#e0a860" stroke="#8a5028" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<circle cx="7" cy="16.8" r=".8" fill="#8a5028"/><circle cx="11" cy="16.8" r=".8" fill="#8a5028"/><circle cx="15" cy="16.8" r=".8" fill="#8a5028"/>' +
      '<path d="M2 21.4c2-1.2 4-1.2 6 0s4 1.2 6 0 4-1.2 6 0" stroke="#7a4426" stroke-width="1.4" fill="none" stroke-linecap="round"/>',
  ),
  moon: S(
    '<circle cx="12" cy="12" r="8.6" fill="#fff4c8" stroke="#c9a84a" stroke-width="1.3"/><circle cx="9" cy="9.6" r="1.6" fill="#f0dc98"/><circle cx="14.6" cy="14.4" r="2.1" fill="#f0dc98"/><circle cx="13.6" cy="8.4" r="1" fill="#f0dc98"/>' +
      '<path d="M8.4 14.2c.8.9 2 1.3 3.2 1.1" stroke="#c9a84a" stroke-width="1" stroke-linecap="round" fill="none"/><path d="M2.4 5l1 1M21 4l-1 1.2M3 19.5l1.2-.6M20.6 19l-1-.6" stroke="#ffd36b" stroke-width="1.3" stroke-linecap="round"/>',
  ),
  candle: S(
    '<path d="M12 2.6c2.2 2.4 2.6 4.4 0 6.4-2.6-2-2.2-4 0-6.4z" fill="#ffb84a" stroke="#d8641a" stroke-width="1"/><path d="M12 5.4c.9 1 .9 1.8 0 2.6-.9-.8-.9-1.6 0-2.6z" fill="#fff4c8"/>' +
      '<rect x="9.4" y="10" width="5.2" height="11" rx="1.6" fill="#ff8ab8" stroke="#c23a7a" stroke-width="1.1"/><path d="M9.6 13l4.8-2M9.6 17l4.8-2" stroke="#fff" stroke-width="1.3" opacity=".8"/>',
  ),
  spiderIc: S(
    '<path d="M12 2v6" stroke="#e8e8ff" stroke-width="1"/><path d="M8 11L3 7M8 13H2.4M8.4 15l-5 4M16 11l5-4M16 13h5.6M15.6 15l5 4M9 16.6l-3 5M15 16.6l3 5" stroke="#2a1a4a" stroke-width="1.5" stroke-linecap="round"/>' +
      '<ellipse cx="12" cy="15" rx="5.4" ry="5.6" fill="#5a3a8a" stroke="#2a1a4a" stroke-width="1.2"/><circle cx="12" cy="9.6" r="3.4" fill="#5a3a8a" stroke="#2a1a4a" stroke-width="1.1"/>' +
      '<path d="M12 13.6c-1.4-1.2-3 .2-1.6 1.6L12 16.6l1.6-1.4c1.4-1.4-.2-2.8-1.6-1.6z" fill="#ff8ab8"/><circle cx="10.8" cy="9.4" r=".9" fill="#fff"/><circle cx="13.2" cy="9.4" r=".9" fill="#fff"/>',
  ),
  sun: S(
    '<g stroke="#ffb020" stroke-width="1.8" stroke-linecap="round">' + Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return `<path d="M${(12 + Math.cos(a) * 8.4).toFixed(1)} ${(12 + Math.sin(a) * 8.4).toFixed(1)}L${(12 + Math.cos(a) * 10.8).toFixed(1)} ${(12 + Math.sin(a) * 10.8).toFixed(1)}"/>`; }).join('') + '</g>' +
      '<circle cx="12" cy="12" r="6.6" fill="#ffd84d" stroke="#e8901a" stroke-width="1.2"/><path d="M9.2 11.4a1 1 0 0 1 1.6 0M13.2 11.4a1 1 0 0 1 1.6 0M9.8 14a2.6 2.6 0 0 0 4.4 0" stroke="#8a4a10" stroke-width="1" fill="none" stroke-linecap="round"/>',
  ),
  rice: S(
    '<path d="M5 14h14l-1.6 6.4a2 2 0 0 1-2 1.6H8.6a2 2 0 0 1-2-1.6z" fill="#ff9ab8" stroke="#c23a7a" stroke-width="1.2" stroke-linejoin="round"/><path d="M4 14h16" stroke="#c23a7a" stroke-width="1.4" stroke-linecap="round"/>' +
      '<path d="M9 17.4l2 2 4-4" stroke="#fff" stroke-width="1.2" fill="none" opacity=".7"/>' + [[7, 9, 20], [10, 6, -30], [13, 9, 40], [16, 5, -10], [18, 9.4, 30], [11.6, 2.6, 60], [6, 4.6, -50]].map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="1.4" ry=".7" fill="#fff" stroke="#c8b8a8" stroke-width=".5" transform="rotate(${a} ${x} ${y})"/>`).join(''),
  ),
  grasshopper: S(
    '<path d="M4 15c2-4 8-5 13-3" stroke="#2a6a1a" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M4 15c2-4 8-5 13-3" stroke="#6ac83a" stroke-width="3.2" stroke-linecap="round" fill="none"/>' +
      '<circle cx="18" cy="11" r="3.4" fill="#6ac83a" stroke="#2a6a1a" stroke-width="1.1"/><circle cx="19" cy="10.4" r="1.1" fill="#fff"/><circle cx="19.2" cy="10.6" r=".5" fill="#1a1a1a"/>' +
      '<path d="M8 13l3-7 3 8M12 14l-2 6M15 13l1 6" stroke="#2a6a1a" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M18 8c0-3 2-5 4-5M17 8c-1-3-1-5 0-6" stroke="#2a6a1a" stroke-width="1" fill="none" stroke-linecap="round"/>',
  ),
  gem: S(
    '<path d="M12 3l3 5-3 13-3-13z" fill="#ff8ac8" stroke="#a83a7a" stroke-width="1" stroke-linejoin="round"/><path d="M7 7l2 1 3 13-7-9z" fill="#8ac8ff" stroke="#3a7aa8" stroke-width="1" stroke-linejoin="round"/><path d="M17 7l-2 1-3 13 7-9z" fill="#c8a8ff" stroke="#6a4aa8" stroke-width="1" stroke-linejoin="round"/><path d="M12 5l1 3h-2z" fill="#fff" opacity=".8"/>',
  ),
  scarab: S(
    '<ellipse cx="12" cy="14.6" rx="7" ry="6.4" fill="#e8b020" stroke="#6a4a08" stroke-width="1.2"/><path d="M12 8.4v12.4" stroke="#6a4a08" stroke-width="1"/><circle cx="12" cy="7.6" r="3.2" fill="#e8b020" stroke="#6a4a08" stroke-width="1.1"/>' +
      '<path d="M9.4 5l.8-2.4 1.8 1.6 1.8-1.6.8 2.4z" fill="#ffd040" stroke="#a87a10" stroke-width=".8" stroke-linejoin="round"/><circle cx="9.2" cy="13" r="1" fill="#e8203a"/><circle cx="14.8" cy="13" r="1" fill="#20c86a"/>' +
      '<path d="M5.4 12l-2.4-1M5.2 16l-2.6.6M18.6 12l2.4-1M18.8 16l2.6.6" stroke="#6a4a08" stroke-width="1.2" stroke-linecap="round"/>',
  ),
  mole: S(
    '<ellipse cx="12" cy="15" rx="7.6" ry="6" fill="#7a6a7a" stroke="#3a2a3a" stroke-width="1.2"/><path d="M6.6 9.6a5.4 4 0 0 1 10.8 0z" fill="#ffc820" stroke="#a87a10" stroke-width="1"/>' +
      '<circle cx="9.6" cy="12.6" r="1.8" fill="#c8e8ff" stroke="#3a2a1a" stroke-width=".9"/><circle cx="14.4" cy="12.6" r="1.8" fill="#c8e8ff" stroke="#3a2a1a" stroke-width=".9"/><circle cx="12" cy="15.6" r="1.3" fill="#ff8ab0"/>' +
      '<path d="M6 19l-2 2M18 19l2 2M8 20l-1 2.4M16 20l1 2.4" stroke="#3a2a3a" stroke-width="1.2" stroke-linecap="round"/>',
  ),
  queen: S(
    '<ellipse cx="12" cy="16.6" rx="6.4" ry="4.4" fill="#c84a3a" stroke="#6a1a10" stroke-width="1.2"/><circle cx="12" cy="9.6" r="4" fill="#c84a3a" stroke="#6a1a10" stroke-width="1.2"/>' +
      '<path d="M8.2 6.2l1.2-3 1.6 2.2L12 2.4l1 3 1.6-2.2 1.2 3z" fill="#ffd34d" stroke="#c9840f" stroke-width=".9" stroke-linejoin="round"/><circle cx="10.6" cy="9.4" r=".9" fill="#fff"/><circle cx="13.4" cy="9.4" r=".9" fill="#fff"/>' +
      '<path d="M5.6 16c-1.4 1-2 2.6-1.6 4.4M18.4 16c1.4 1 2 2.6 1.6 4.4" stroke="#8a2a6a" stroke-width="2.4" stroke-linecap="round" fill="none"/>',
  ),
  train: S(
    '<rect x="3" y="7" width="11" height="9" rx="2" fill="#e8b870" stroke="#8a5a2a" stroke-width="1.2"/><rect x="14" y="10" width="7" height="6" rx="1.6" fill="#ff8ab8" stroke="#c23a7a" stroke-width="1.2"/>' +
      '<rect x="5" y="9" width="3" height="3" rx=".6" fill="#fff4e0"/><rect x="9" y="9" width="3" height="3" rx=".6" fill="#fff4e0"/><rect x="16" y="4.4" width="2.6" height="5.6" rx=".8" fill="#8a5a2a"/>' +
      '<circle cx="6.4" cy="18" r="2.2" fill="#5a2c16" stroke="#2a1008" stroke-width="1"/><circle cx="12" cy="18" r="2.2" fill="#5a2c16" stroke="#2a1008" stroke-width="1"/><circle cx="18" cy="18" r="2.2" fill="#5a2c16" stroke="#2a1008" stroke-width="1"/>' +
      '<circle cx="17.3" cy="2.8" r="1.3" fill="#fff" opacity=".8"/><path d="M2 21.6h20" stroke="#8a5a2a" stroke-width="1.2" stroke-linecap="round"/>',
  ),
  centipede: S(
    '<g fill="#8ad86a" stroke="#3a7a2a" stroke-width="1">' + [[5, 15], [8.6, 13.6], [12.2, 14.4], [15.6, 13]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6"/>`).join('') + '</g>' +
      '<g stroke="#3a7a2a" stroke-width="1.1" stroke-linecap="round">' + [5, 8.6, 12.2, 15.6].map((x) => `<path d="M${x - 1} 17.4l-.6 2.4M${x + 1} 17.4l.6 2.4"/>`).join('') + '</g>' +
      '<circle cx="19.2" cy="10.6" r="3.2" fill="#8ad86a" stroke="#3a7a2a" stroke-width="1.1"/><circle cx="20.2" cy="10" r=".8" fill="#2a1a12"/><path d="M18 6.4c1-1.4 2.4-1.8 4-1.4" stroke="#ff8ab8" stroke-width="1.8" stroke-linecap="round" fill="none"/><circle cx="21.4" cy="4.8" r="1.1" fill="#ffd36b"/>',
  ),
  raincloud: S(
    '<path d="M6.4 14.6a4 4 0 0 1 .4-8 5.4 5.4 0 0 1 10.2 1.2 3.4 3.4 0 0 1 .6 6.8z" fill="#ffd0e4" stroke="#c23a7a" stroke-width="1.2" stroke-linejoin="round"/><path d="M8.4 9.6a2.6 2.6 0 0 1 3-1.6" stroke="#fff" stroke-width="1.2" stroke-linecap="round" fill="none"/>' +
      '<g fill="#e8406a" stroke="#a8204a" stroke-width=".6"><path d="M8 16.4c.9 1.3 1.2 2 1.2 2.6a1.2 1.2 0 0 1-2.4 0c0-.6.3-1.3 1.2-2.6z"/><path d="M12.6 17.4c.9 1.3 1.2 2 1.2 2.6a1.2 1.2 0 0 1-2.4 0c0-.6.3-1.3 1.2-2.6z"/><path d="M17 16.2c.9 1.3 1.2 2 1.2 2.6a1.2 1.2 0 0 1-2.4 0c0-.6.3-1.3 1.2-2.6z"/></g>',
  ),
  volcano: S(
    '<path d="M2.6 21l6-12.4h6.8l6 12.4z" fill="#a85a2a" stroke="#5a2a10" stroke-width="1.2" stroke-linejoin="round"/><path d="M8.6 8.6c1 1.4 2.4 1.4 3.4 0 1 1.4 2.4 1.4 3.4 0" fill="none" stroke="#ffb84a" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M10.2 9.6l-1.2 4M13.8 9.6l1 3" stroke="#ffb84a" stroke-width="1.6" stroke-linecap="round"/><circle cx="9" cy="4.2" r="1.4" fill="#ffb84a"/><circle cx="14" cy="2.8" r="1.1" fill="#ff8a2a"/><circle cx="12.4" cy="5.6" r=".9" fill="#ffd36b"/>',
  ),
  scorpion: S(
    '<path d="M6 15c-2-2-2-6 1-8 2.6-1.6 5.6-.4 6 2" fill="none" stroke="#c8502a" stroke-width="2.4" stroke-linecap="round"/><path d="M12.4 7.6l1.6-1.8 1 2.4z" fill="#ffb84a" stroke="#8a2a10" stroke-width=".8"/>' +
      '<ellipse cx="13" cy="16" rx="5.4" ry="3.6" fill="#e0683a" stroke="#8a2a10" stroke-width="1.2"/><path d="M18 14.4l3-2.6M18.6 17.2l3 .6M8.4 18.6l-2 2.4M11 19.4l-1 2.4M15 19.4l1 2.2" stroke="#8a2a10" stroke-width="1.3" stroke-linecap="round"/>' +
      '<circle cx="16" cy="14.8" r=".9" fill="#fff"/><circle cx="17.6" cy="15.4" r=".8" fill="#fff"/><rect x="10.6" y="11.6" width="4.6" height="1.6" rx=".6" fill="#2a4a2a"/>',
  ),
  tophat: S(
    '<ellipse cx="12" cy="18.6" rx="9.4" ry="2.4" fill="#1a1a2e" stroke="#0a0a14" stroke-width="1"/><path d="M6.6 18V6.4c0-1.4 2.4-2.4 5.4-2.4s5.4 1 5.4 2.4V18z" fill="#2a2a44" stroke="#0a0a14" stroke-width="1.1"/>' +
      '<rect x="6.6" y="13.4" width="10.8" height="2.6" fill="#8ad8ff"/><path d="M9 6.8v8" stroke="#fff" stroke-width="1" opacity=".3"/><circle cx="15.4" cy="14.7" r="1.2" fill="#fff"/>',
  ),
  snowflake: S(
    '<g stroke="#6ab8f0" stroke-width="1.8" stroke-linecap="round">' + Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a); const p = (r: number, o = 0) => `${(12 + Math.cos(a + o) * r).toFixed(1)} ${(12 + Math.sin(a + o) * r).toFixed(1)}`; return `<path d="M12 12L${(12 + c * 9.6).toFixed(1)} ${(12 + sn * 9.6).toFixed(1)}M${p(6.2)}L${p(8.4, 0.35)}M${p(6.2)}L${p(8.4, -0.35)}"/>`; }).join('') + '</g><circle cx="12" cy="12" r="2.2" fill="#fff" stroke="#6ab8f0" stroke-width="1.2"/>',
  ),
  woodSpoon: S(
    '<g transform="rotate(-35 12 12)"><rect x="10.8" y="9" width="2.4" height="14" rx="1.2" fill="#c8884a" stroke="#7a4a22" stroke-width="1"/><ellipse cx="12" cy="6" rx="4.4" ry="5.4" fill="#e0a868" stroke="#7a4a22" stroke-width="1.1"/><ellipse cx="11" cy="4.6" rx="1.4" ry="2" fill="#fff" opacity=".55"/></g>' +
      '<path d="M3 19l2-1M3.6 15.6l2.2.4M19 4l1.6-1.6M20.6 7.6l2-.6" stroke="#ffd36b" stroke-width="1.4" stroke-linecap="round"/>',
  ),
  anteater: S(
    '<path d="M15.6 12.4c2.6-.4 5-2.8 5.8-6.4.3-1.4 1.6-1.6 2.2-.4.8 2.2-.4 6.4-3.4 8.6z" fill="#8a6a5a" stroke="#4a2e24" stroke-width="1" stroke-linejoin="round"/>' +
      '<path d="M7.6 17.4l-.4 3.2M10.4 18l.2 2.8M15.6 17.6l.4 3M18 16.8l.6 3" stroke="#4a2e24" stroke-width="2" stroke-linecap="round"/>' +
      '<ellipse cx="13" cy="14.6" rx="6.6" ry="4.4" fill="#c8b0a0" stroke="#4a2e24" stroke-width="1"/><path d="M8.4 12.2c2.4 1.6 5 2.6 8 2.4l1.6 2.4c-3.6.6-7-.6-9.8-3z" fill="#2a1a12"/><path d="M8.6 11.6c2.4 1.4 5 2.4 7.8 2.2" stroke="#fff" stroke-width=".9" fill="none" opacity=".9"/>' +
      '<path d="M8.4 11.4C5.6 11.8 3.4 13 1.4 14.6c0 .7.6 1 1.3.9 2.2-.6 4.4-.8 6.8-.7z" fill="#d8c0b0" stroke="#4a2e24" stroke-width="1" stroke-linejoin="round"/><circle cx="7" cy="12.6" r=".8" fill="#2a1a12"/>' +
      '<path d="M1.6 15.4c-1 1.4-.6 3.2.8 3.4 1.2.1 1.6-1 1-1.8" stroke="#ff5c8a" stroke-width="1.2" stroke-linecap="round" fill="none"/>',
  ),
  tray: S(
    '<path d="M2.4 14.6h19.2l-1.4 4.6c-.2.8-.9 1.3-1.7 1.3H5.5c-.8 0-1.5-.5-1.7-1.3z" fill="#c4ccd8" stroke="#6a7688" stroke-width="1.2" stroke-linejoin="round"/><path d="M4.4 16.4h15.2" stroke="#fff" stroke-width="1" opacity=".7"/>' +
      [4.6, 9.6, 14.6]
        .map((x, i) => `<path d="M${x + 0.4} 10.4h4.2l-.6 4h-3z" fill="${['#ff9fc0', '#9ff0c8', '#ffe28a'][i]}" stroke="#8a4a2e" stroke-width=".8" stroke-linejoin="round"/><path d="M${x} 10.6c-.6-1.8.6-3.2 1.6-3 .4-1.6 2.8-1.6 3.2 0 1-.2 1.8 1.4 1 3z" fill="#fff6fa" stroke="#c4a094" stroke-width=".8"/><circle cx="${x + 2.5}" cy="6.8" r=".9" fill="#e8213f"/>`)
        .join(''),
  ),
  wedding: S(
    '<circle cx="9" cy="14" r="6" fill="none" stroke="#ffd34d" stroke-width="2.4"/><circle cx="15" cy="14" r="6" fill="none" stroke="#ffe28a" stroke-width="2.4"/><path d="M12 5.8C9.6 4.2 8.8 3 8.8 2.2c0-.7.6-1.2 1.2-1.2.8 0 1.4.5 2 1.2.6-.7 1.2-1.2 2-1.2.6 0 1.2.5 1.2 1.2 0 .8-.8 2-3.2 3.6z" fill="#ff5c8a"/>',
  ),
};

export type IconName = keyof typeof I;

export function icon(name: IconName, cls = ''): string {
  return `<i class="ic${cls ? ' ' + cls : ''}">${I[name]}</i>`;
}

/** medalha de treino (bronze/prata/ouro) */
export function medal(tier: 1 | 2 | 3, on: boolean): string {
  const c = tier === 1 ? ['#e8a06a', '#a8602e'] : tier === 2 ? ['#e6ecf4', '#8a96a8'] : ['#ffd34d', '#c9840f'];
  const fill = on ? c[0] : 'rgba(90,42,30,.15)';
  const stroke = on ? c[1] : 'rgba(90,42,30,.35)';
  return `<i class="ic medal${on ? ' on' : ''}">${S(
    `<path d="M7 2h4l1.5 5-3 1.5zM17 2h-4l-1.5 5 3 1.5z" fill="${on ? '#ff5c8a' : 'rgba(90,42,30,.2)'}"/><circle cx="12" cy="14.5" r="7" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>` +
      `<text x="12" y="18.3" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="10" fill="${on ? stroke : 'rgba(90,42,30,.4)'}">${tier}</text>`,
  )}</i>`;
}
