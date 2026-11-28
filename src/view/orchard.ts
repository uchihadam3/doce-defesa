/**
 * Mundo 2 · Pomar Cristalizado: o quintal da vovó ao amanhecer dourado.
 * Tábua de cortar (o tabuleiro) numa mesa rústica de jardim, frutas cristalizadas em volta,
 * árvores de frutas de açúcar, cerca de madeira, a casinha da vovó com a janela da confeitaria,
 * céu pêssego → azul, passarinhos, borboletas, pétalas e poeirinha dourada no ar.
 *
 * Tudo que se repete é InstancedMesh; as texturas são desenhadas uma vez só.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { add, cached, canvasTex, glossy, group, MAT, SPH, sprite, std, taperTube, TEX, V3, lerp } from './kit';

const GROUND = -3.4; // chão do quintal
const TABLE = -0.36; // tampo da mesa (mesma altura do balcão do Mundo 1: o bolo fica igual)
let s0 = 4242;
const rnd = () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647);
const RR = (a: number, b: number) => a + rnd() * (b - a);

// ───────────────────────── texturas ─────────────────────────
function boardTex() {
  const W = 1600, H = Math.round(1600 * 5.5 / 9.5);
  const ux = (x: number) => ((x + 4.75) / 9.5) * W, uz = (z: number) => ((z + 2.75) / 5.5) * H;
  const color = canvasTex(W, H, (g) => {
    // madeira clara cor de mel, veios ao longo do comprimento
    const base = g.createLinearGradient(0, 0, 0, H); base.addColorStop(0, '#e6b77c'); base.addColorStop(0.5, '#eec38a'); base.addColorStop(1, '#dcaa6e');
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    // tábuas coladas (butcher block): faixas de tons diferentes
    let y = 0;
    while (y < H) { const h = RR(34, 70); g.fillStyle = `hsla(${RR(28, 36)},${RR(45, 62)}%,${RR(58, 70)}%,0.45)`; g.fillRect(0, y, W, h); y += h; g.fillStyle = 'rgba(120,70,30,0.18)'; g.fillRect(0, y - 1, W, 2); }
    for (let i = 0; i < 260; i++) {
      const yy = RR(0, H), amp = RR(2, 10), ph = RR(0, 6), f = RR(0.002, 0.008);
      g.strokeStyle = `rgba(${RR(140, 175)},${RR(85, 110)},${RR(40, 60)},${RR(0.06, 0.22)})`; g.lineWidth = RR(0.6, 2.4);
      g.beginPath(); for (let x = 0; x <= W; x += 16) g.lineTo(x, yy + Math.sin(x * f + ph) * amp); g.stroke();
    }
    // nós da madeira
    for (let i = 0; i < 6; i++) { const x = RR(0, W), yy = RR(0, H); for (let k = 6; k > 0; k--) { g.strokeStyle = `rgba(130,75,35,${0.08 + k * 0.03})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, yy, k * 7, k * 3, 0, 0, 7); g.stroke(); } }
    // casas levemente alternadas (ajuda a ler o tabuleiro)
    for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) if ((r + c) % 2 === 0) { g.fillStyle = 'rgba(255,240,215,0.16)'; g.fillRect(ux(c - 4.5), uz(r - 2.5), ux(c - 3.5) - ux(c - 4.5), uz(r - 1.5) - uz(r - 2.5)); }
    // marcas de faca nas divisas das casas
    const knife = (x0: number, y0: number, x1: number, y1: number) => {
      g.strokeStyle = 'rgba(110,62,28,0.55)'; g.lineWidth = 3.2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      g.strokeStyle = 'rgba(255,236,205,0.55)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x0 + 1.5, y0 + 2); g.lineTo(x1 + 1.5, y1 + 2); g.stroke();
    };
    for (let c = 0; c <= 9; c++) { const x = ux(c - 4.5); let yy = uz(-2.5); while (yy < uz(2.5)) { const l = RR(40, 120); knife(x + RR(-2, 2), yy, x + RR(-2, 2), Math.min(uz(2.5), yy + l)); yy += l + RR(4, 14); } }
    for (let r = 0; r <= 5; r++) { const yy = uz(r - 2.5); let x = ux(-4.5); while (x < ux(4.5)) { const l = RR(50, 150); knife(x, yy + RR(-2, 2), Math.min(ux(4.5), x + l), yy + RR(-2, 2)); x += l + RR(4, 16); } }
    // arranhões soltos
    for (let i = 0; i < 160; i++) { const x = RR(0, W), yy = RR(0, H), a = RR(-0.5, 0.5) + (rnd() < 0.5 ? 0 : Math.PI / 2), l = RR(8, 40); g.strokeStyle = `rgba(120,70,35,${RR(0.08, 0.22)})`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + Math.cos(a) * l, yy + Math.sin(a) * l); g.stroke(); }
    // canaleta de suco em volta
    const inset = (0.13 / 9.5) * W, rad = 40;
    g.strokeStyle = 'rgba(120,68,30,0.5)'; g.lineWidth = 9; g.beginPath(); g.roundRect(inset, inset, W - inset * 2, H - inset * 2, rad); g.stroke();
    g.strokeStyle = 'rgba(255,230,190,0.5)'; g.lineWidth = 2; g.beginPath(); g.roundRect(inset + 4, inset + 5, W - inset * 2 - 6, H - inset * 2 - 8, rad); g.stroke();
  });
  const bump = canvasTex(800, 463, (g, w, h) => {
    g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h);
    const ux2 = (x: number) => ((x + 4.75) / 9.5) * w, uz2 = (z: number) => ((z + 2.75) / 5.5) * h;
    g.strokeStyle = '#3a3a3a'; g.lineWidth = 2;
    for (let c = 0; c <= 9; c++) { g.beginPath(); g.moveTo(ux2(c - 4.5), uz2(-2.5)); g.lineTo(ux2(c - 4.5), uz2(2.5)); g.stroke(); }
    for (let r = 0; r <= 5; r++) { g.beginPath(); g.moveTo(ux2(-4.5), uz2(r - 2.5)); g.lineTo(ux2(4.5), uz2(r - 2.5)); g.stroke(); }
    g.lineWidth = 6; g.beginPath(); g.roundRect((0.13 / 9.5) * w, (0.13 / 9.5) * w, w - (0.26 / 9.5) * w, h - (0.26 / 9.5) * w, 20); g.stroke();
    for (let i = 0; i < 2500; i++) { const v = Math.floor(RR(120, 175)); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(RR(0, w), RR(0, h), RR(4, 30), 1); }
  }, false);
  color.anisotropy = 8;
  return { color, bump };
}
function planksTex() {
  const t = canvasTex(1024, 1024, (g, w, h) => {
    const n = 6, ph = h / n;
    for (let i = 0; i < n; i++) {
      const y = i * ph;
      g.fillStyle = `hsl(${RR(24, 32)},${RR(30, 42)}%,${RR(40, 50)}%)`; g.fillRect(0, y, w, ph);
      for (let k = 0; k < 40; k++) { const yy = y + RR(4, ph - 4), amp = RR(1, 6), f = RR(0.004, 0.012), p = RR(0, 6); g.strokeStyle = `rgba(${RR(60, 90)},${RR(35, 55)},${RR(20, 30)},${RR(0.1, 0.35)})`; g.lineWidth = RR(0.8, 2.5); g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, yy + Math.sin(x * f + p) * amp); g.stroke(); }
      // envelhecido (cinza do tempo)
      for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(200,190,170,${RR(0.03, 0.1)})`; g.fillRect(RR(0, w), y + RR(0, ph), RR(40, 200), RR(2, 8)); }
      g.fillStyle = 'rgba(30,18,10,0.85)'; g.fillRect(0, y, w, 5);
      g.fillStyle = 'rgba(255,230,190,0.12)'; g.fillRect(0, y + 5, w, 2);
      // pregos
      for (const x of [w * 0.12, w * 0.62]) for (const yy of [y + ph * 0.25, y + ph * 0.75]) { g.fillStyle = '#4a3a30'; g.beginPath(); g.arc(x + RR(-8, 8), yy, 5, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(30,18,10,0.6)'; g.fillRect(RR(0, w), y, 3, ph);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function grassTex() {
  const t = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#7aa84a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const x = RR(0, w), y = RR(0, h); g.strokeStyle = `hsla(${RR(78, 108)},${RR(35, 60)}%,${RR(32, 58)}%,${RR(0.3, 0.8)})`; g.lineWidth = RR(1, 2.5); g.beginPath(); g.moveTo(x, y); g.lineTo(x + RR(-3, 3), y - RR(4, 12)); g.stroke(); }
    for (let i = 0; i < 60; i++) { g.fillStyle = ['#fff6f0', '#ffd84d', '#ff9ab8'][i % 3]; g.beginPath(); g.arc(RR(0, w), RR(0, h), RR(1.5, 3), 0, 7); g.fill(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function skyTex() {
  return canvasTex(16, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#6fb2e6'); gr.addColorStop(0.28, '#a8d4f0'); gr.addColorStop(0.43, '#ffe4c4'); gr.addColorStop(0.5, '#ffc49a'); gr.addColorStop(0.56, '#ffb890'); gr.addColorStop(1, '#e8a880');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
function ginghamTex() {
  const t = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#fff8f2'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(232,48,72,0.55)'; for (let i = 0; i < 4; i++) { g.fillRect(i * 32, 0, 16, h); g.fillRect(0, i * 32, w, 16); }
    g.fillStyle = 'rgba(255,255,255,0.08)'; for (let i = 0; i < 400; i++) g.fillRect(RR(0, w), RR(0, h), 1, 1);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4);
  return t;
}
function sliceTex(kind: 'orange' | 'kiwi' | 'fig' | 'lemon') {
  return canvasTex(256, 256, (g, w, h) => {
    const c = w / 2;
    if (kind === 'fig') {
      g.fillStyle = '#6a2a5a'; g.beginPath(); g.arc(c, c, c, 0, 7); g.fill();
      const gr = g.createRadialGradient(c, c, 4, c, c, c * 0.9); gr.addColorStop(0, '#fff0d8'); gr.addColorStop(0.35, '#ff8a9a'); gr.addColorStop(0.8, '#d8305a'); gr.addColorStop(1, '#f8e0c0');
      g.fillStyle = gr; g.beginPath(); g.arc(c, c, c * 0.88, 0, 7); g.fill();
      for (let i = 0; i < 160; i++) { const a = RR(0, 6.28), r = RR(c * 0.15, c * 0.72); g.fillStyle = `rgba(${RR(240, 255)},${RR(200, 230)},${RR(120, 160)},0.9)`; g.beginPath(); g.ellipse(c + Math.cos(a) * r, c + Math.sin(a) * r, 2.2, 3.5, a, 0, 7); g.fill(); }
      return;
    }
    const rind = kind === 'orange' ? '#ff8a1a' : kind === 'lemon' ? '#ffd52a' : '#7a5a2a';
    const flesh = kind === 'orange' ? ['#ffb84a', '#ff9a2a'] : kind === 'lemon' ? ['#fff4a0', '#ffe25a'] : ['#c8f06a', '#7ac83a'];
    g.fillStyle = rind; g.beginPath(); g.arc(c, c, c, 0, 7); g.fill();
    g.fillStyle = kind === 'kiwi' ? '#a8d84a' : '#fff4dc'; g.beginPath(); g.arc(c, c, c * 0.9, 0, 7); g.fill();
    if (kind === 'kiwi') {
      const gr = g.createRadialGradient(c, c, 10, c, c, c * 0.85); gr.addColorStop(0, '#fffbe0'); gr.addColorStop(0.3, flesh[0]); gr.addColorStop(1, flesh[1]);
      g.fillStyle = gr; g.beginPath(); g.arc(c, c, c * 0.86, 0, 7); g.fill();
      g.fillStyle = '#fffbe6'; g.beginPath(); g.ellipse(c, c, c * 0.2, c * 0.26, 0, 0, 7); g.fill();
      for (let i = 0; i < 70; i++) { const a = (i / 70) * 6.28 + RR(-0.05, 0.05), r = c * RR(0.3, 0.42); g.fillStyle = '#1a1208'; g.beginPath(); g.ellipse(c + Math.cos(a) * r, c + Math.sin(a) * r, 2.5, 5, a, 0, 7); g.fill(); }
      for (let i = 0; i < 40; i++) { const a = RR(0, 6.28); g.strokeStyle = 'rgba(255,255,220,0.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(c + Math.cos(a) * c * 0.25, c + Math.sin(a) * c * 0.3); g.lineTo(c + Math.cos(a) * c * 0.8, c + Math.sin(a) * c * 0.8); g.stroke(); }
      return;
    }
    const n = kind === 'orange' ? 10 : 9;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * 6.28 + 0.04, a1 = ((i + 1) / n) * 6.28 - 0.04;
      const gr = g.createRadialGradient(c, c, 6, c, c, c * 0.84); gr.addColorStop(0, flesh[0]); gr.addColorStop(1, flesh[1]);
      g.fillStyle = gr; g.beginPath(); g.moveTo(c + Math.cos((a0 + a1) / 2) * 8, c + Math.sin((a0 + a1) / 2) * 8); g.arc(c, c, c * 0.84, a0, a1); g.closePath(); g.fill();
      for (let k = 0; k < 6; k++) { const a = RR(a0 + 0.05, a1 - 0.05), r = RR(c * 0.2, c * 0.78); g.fillStyle = 'rgba(255,255,230,0.35)'; g.beginPath(); g.ellipse(c + Math.cos(a) * r, c + Math.sin(a) * r, 2, 6, a, 0, 7); g.fill(); }
    }
    g.fillStyle = '#fff4dc'; g.beginPath(); g.arc(c, c, 9, 0, 7); g.fill();
  });
}

// ───────────────────────── peças ─────────────────────────
function picketGeo() {
  return cached('picket', () => {
    const b = new THREE.BoxGeometry(0.34, 3.4, 0.09); b.translate(0, 1.7, 0);
    const t = new THREE.ConeGeometry(0.24, 0.38, 4, 1); t.rotateY(Math.PI / 4); t.scale(1, 1, 0.37); t.translate(0, 3.59, 0);
    return mergeGeometries([b.toNonIndexed(), t.toNonIndexed()])!;
  });
}
function tuftGeo() {
  return cached('tuft', () => {
    const parts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 6; i++) { const c = new THREE.ConeGeometry(0.05, RR(0.35, 0.6), 3, 1); c.translate(0, 0.2, 0); c.rotateZ(RR(-0.35, 0.35)); c.rotateX(RR(-0.3, 0.3)); c.translate(RR(-0.08, 0.08), 0, RR(-0.08, 0.08)); parts.push(c.toNonIndexed()); }
    return mergeGeometries(parts)!;
  });
}
function miniAntGeo() {
  return cached('miniAnt', () => {
    const a = new THREE.SphereGeometry(0.035, 8, 6); a.scale(1.3, 1, 1); a.translate(-0.06, 0.035, 0);
    const b = new THREE.SphereGeometry(0.025, 8, 6); b.translate(0, 0.035, 0);
    const c = new THREE.SphereGeometry(0.03, 8, 6); c.translate(0.05, 0.04, 0);
    return mergeGeometries([a, b, c])!;
  });
}
function leafGeo() {
  return cached('petal', () => { const g = new THREE.PlaneGeometry(0.1, 0.07, 2, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -Math.abs(p.getX(i)) * 0.25); g.computeVertexNormals(); return g; });
}

export interface Orchard { set: THREE.Group; board: THREE.Group; tick: (dt: number, t: number) => void; laneY: number }

export function buildOrchard(): Orchard {
  const set = new THREE.Group();
  const board = new THREE.Group();
  const tickers: ((dt: number, t: number) => void)[] = [];
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  // ── céu, sol e morros ──
  const sky = new THREE.Mesh(new THREE.SphereGeometry(95, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -10;
  set.add(sky);
  const sunGlow = sprite(TEX.glow, new THREE.Color(2.2, 1.6, 0.9), 34, 0.85); sunGlow.position.set(-62, 12, -55); (sunGlow.material as THREE.SpriteMaterial).fog = false; set.add(sunGlow);
  const sunDisc = sprite(TEX.glow, new THREE.Color(3, 2.6, 1.8), 9, 1); sunDisc.position.set(-62, 12, -55); (sunDisc.material as THREE.SpriteMaterial).fog = false; set.add(sunDisc);
  const hill = std(0x8fbf6a, 0.9);
  for (const [x, z, r, h] of [[-48, -52, 26, 7], [-8, -62, 30, 9], [34, -50, 24, 6], [62, -8, 26, 7], [52, 38, 22, 6], [-60, 20, 26, 7], [-14, 58, 26, 6]] as const) add(set, SPH(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), hill, [x, GROUND - 0.5, z], { s: [r, h, r * 0.7], cast: false });

  // ── chão de grama ──
  const gt = grassTex(); gt.repeat.set(28, 28);
  add(set, new THREE.CircleGeometry(80, 48), std(0xffffff, 0.95, { map: gt }), [0, GROUND, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  // caminho de terra até a casa
  const path = std(0xd8b48a, 0.95, { bumpMap: TEX.noise, bumpScale: 1 });
  add(set, new THREE.PlaneGeometry(3.2, 26), path, [-2.5, GROUND + 0.01, -18], { r: [-Math.PI / 2, 0, 0.12], cast: false });

  // ── mesa rústica de jardim ──
  const pt = planksTex(); pt.repeat.set(1.4, 1.1);
  const tableMat = std(0xffffff, 0.75, { map: pt, bumpMap: TEX.noise, bumpScale: 0.8 });
  const TW = 22, TD = 11.5, TZ = 0.6;
  add(set, new THREE.PlaneGeometry(TW, TD), tableMat, [0, TABLE, TZ], { r: [-Math.PI / 2, 0, 0], cast: false });
  const edgeMat = std(0x8a6040, 0.8, { bumpMap: TEX.noise, bumpScale: 1 });
  add(set, new THREE.BoxGeometry(TW + 0.2, 0.34, TD + 0.2), edgeMat, [0, TABLE - 0.18, TZ], { cast: false });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(set, new THREE.BoxGeometry(0.6, 3.1, 0.6), edgeMat, [sx * (TW / 2 - 0.8), GROUND + 1.55, TZ + sz * (TD / 2 - 0.8)]);
  add(set, new THREE.BoxGeometry(TW - 1.4, 0.3, 0.3), edgeMat, [0, GROUND + 0.9, TZ - TD / 2 + 0.8]);

  // pano xadrez embaixo do bolo
  const nap = new THREE.PlaneGeometry(3.7, 3.7, 14, 14);
  { const p = nap.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const e = Math.max(Math.abs(x), Math.abs(y)) / 1.85; p.setZ(i, Math.max(0, e - 0.75) * 0.06 * Math.sin(x * 7 + y * 5)); } nap.computeVertexNormals(); }
  add(set, nap, std(0xffffff, 0.85, { map: ginghamTex(), side: THREE.DoubleSide }), [-5.95, TABLE + 0.006, 0.05], { r: [-Math.PI / 2, 0, 0.32], cast: false });

  // ── tábua de cortar (o tabuleiro) ──
  const bt = boardTex();
  const W = 9.5, D = 5.5;
  const side = std(0xd29a5e, 0.6, { bumpMap: TEX.noise, bumpScale: 1.2 });
  add(board, cached('cutBoard', () => { const g = new THREE.BoxGeometry(1, 1, 1, 1, 1, 1); return g; }), side, [0, -0.19, 0], { s: [W, 0.34, D] });
  // borda arredondada (tubinho em volta) para não parecer um bloco
  const rim = cached('cutRim', () => {
    const s = new THREE.Shape(); const w = W / 2, d = D / 2, r = 0.2;
    s.moveTo(-w + r, -d); s.lineTo(w - r, -d); s.quadraticCurveTo(w, -d, w, -d + r); s.lineTo(w, d - r); s.quadraticCurveTo(w, d, w - r, d); s.lineTo(-w + r, d); s.quadraticCurveTo(-w, d, -w, d - r); s.lineTo(-w, -d + r); s.quadraticCurveTo(-w, -d, -w + r, -d);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 4, curveSegments: 8 });
    g.rotateX(-Math.PI / 2); g.translate(0, -0.35, 0);
    return g;
  });
  add(board, rim, side, [0, 0, 0]);
  const top = add(board, new THREE.PlaneGeometry(W - 0.02, D - 0.02), new THREE.MeshPhysicalMaterial({ map: bt.color, bumpMap: bt.bump, bumpScale: 1.6, roughness: 0.62, clearcoat: 0.25, clearcoatRoughness: 0.5, envMapIntensity: 0.5 }), [0, 0.001, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  top.receiveShadow = true;
  // farinha / açúcar fininho na tábua
  const dust = new THREE.InstancedMesh(SPH(0.012, 6, 4), std(0xfff8ee, 0.8), 260);
  for (let i = 0; i < 260; i++) { dummy.position.set(RR(-4.6, 4.6), 0.004, RR(-2.65, 2.65)); dummy.scale.setScalar(RR(0.4, 1.2)); dummy.updateMatrix(); dust.setMatrixAt(i, dummy.matrix); }
  dust.castShadow = false; board.add(dust);

  // ── frutas cristalizadas em volta ──
  const candied = (map: THREE.Texture, rind: number) => [glossy(rind, 0.25, 1, { emissive: new THREE.Color(rind), emissiveIntensity: 0.2 }), new THREE.MeshPhysicalMaterial({ map, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, emissive: new THREE.Color(0xffffff), emissiveMap: map, emissiveIntensity: 0.22, envMapIntensity: 1.1 })];
  const orangeM = candied(sliceTex('orange'), 0xff8a1a), kiwiM = candied(sliceTex('kiwi'), 0x7a5a2a), lemonM = candied(sliceTex('lemon'), 0xffd52a), figM = candied(sliceTex('fig'), 0x6a2a5a);
  const sliceG = cached('slice', () => new THREE.CylinderGeometry(0.5, 0.5, 0.08, 40));
  const slice = (m: THREE.Material[], x: number, z: number, s: number, tilt = 0, ry = 0, y = 0) => { const o = new THREE.Mesh(sliceG, [m[0], m[1], m[1]]); o.position.set(x, TABLE + 0.04 * s + y, z); o.scale.setScalar(s); o.rotation.set(tilt, ry, 0); o.castShadow = true; o.receiveShadow = true; set.add(o); return o; };
  slice(orangeM, -7.7, 3.4, 1.1, 0, 0.3); slice(orangeM, -7.1, 4.3, 0.9, 0.12, 1.1, 0.06);
  slice(kiwiM, 1.4, 4.15, 0.85); slice(kiwiM, 2.3, 4.5, 0.7, -0.1, 0.4, 0.03);
  slice(lemonM, 6.7, 3.8, 0.8, 0, 0.8);
  slice(orangeM, -2.2, -3.75, 0.9, 0, 2);
  slice(figM, 3.5, -3.7, 0.75); slice(kiwiM, 4.4, -3.95, 0.65, 0.1, 1);
  // cerejas em calda
  const cher = glossy(0xd8102c, 0.1, 1, { emissive: new THREE.Color(0x8a0010), emissiveIntensity: 0.35 });
  for (const [x, z, ry] of [[-6.3, 3.3, 0.4], [0.2, -3.8, 2.4], [7.4, 2.6, -0.6], [-8.6, -1.8, 1.5]] as const) {
    const cg = group(set, [x, TABLE, z]); cg.rotation.y = ry;
    for (const s of [-1, 1]) { add(cg, SPH(0.17, 20, 14), cher, [s * 0.16, 0.16, 0]); add(cg, SPH(0.04, 8, 6), MAT.shine, [s * 0.16 - 0.05, 0.27, 0.07], { cast: false }); }
    add(cg, cached('cherStem', () => taperTube([new V3(-0.16, 0.3, 0), new V3(-0.06, 0.62, 0), new V3(0.05, 0.72, 0), new V3(0.16, 0.3, 0)], 16, 5, () => 0.015)), MAT.stem);
  }
  // cristais de açúcar espalhados
  const sug = new THREE.InstancedMesh(cached('sugX', () => new THREE.BoxGeometry(0.07, 0.07, 0.07)), MAT.sugar, 60);
  for (let i = 0; i < 60; i++) { let x, z; do { x = RR(-10, 4.5); z = RR(-4.6, 5); } while (Math.abs(x) < 5.1 && Math.abs(z) < 3.1); dummy.position.set(x, TABLE + 0.02, z); dummy.rotation.set(RR(0, 3), RR(0, 3), RR(0, 3)); dummy.scale.setScalar(RR(0.3, 0.8)); dummy.updateMatrix(); sug.setMatrixAt(i, dummy.matrix); }
  sug.castShadow = false; set.add(sug);
  // cestinha com frutas (fundo à esquerda)
  const basket = group(set, [-8.6, TABLE, -3.6]);
  const wicker = std(0xc8945a, 0.85, { bumpMap: TEX.noise, bumpScale: 3 });
  add(basket, cached('bask', () => new THREE.CylinderGeometry(1.0, 0.75, 0.75, 28, 1, true)), new THREE.MeshStandardMaterial({ color: 0xc8945a, roughness: 0.85, bumpMap: TEX.noise, bumpScale: 3, side: THREE.DoubleSide }), [0, 0.38, 0]);
  add(basket, cached('baskB', () => new THREE.CircleGeometry(0.75, 24)), wicker, [0, 0.02, 0], { r: [-Math.PI / 2, 0, 0] });
  add(basket, cached('baskR', () => new THREE.TorusGeometry(1.0, 0.07, 8, 32)), wicker, [0, 0.76, 0], { r: [Math.PI / 2, 0, 0] });
  add(basket, cached('baskH', () => new THREE.TorusGeometry(0.95, 0.06, 8, 24, Math.PI)), wicker, [0, 0.76, 0], { r: [0, 0.3, 0] });
  const fruitCols = [0xff8a1a, 0xffd52a, 0xd8102c, 0x9ad84a, 0xff6a9a];
  for (let i = 0; i < 11; i++) { const a = i * 2.39, r = (i % 4) * 0.22; const c = fruitCols[i % 5]; add(basket, SPH(0.24, 18, 12), glossy(c, 0.15, 1, { emissive: new THREE.Color(c), emissiveIntensity: 0.22 }), [Math.cos(a) * r, 0.7 + (i > 6 ? 0.18 : 0), Math.sin(a) * r]); }
  // vasinho de flores do campo (frente à esquerda)
  const pot = group(set, [-8.4, TABLE, 2.3]);
  add(pot, cached('fpot', () => new THREE.CylinderGeometry(0.36, 0.28, 0.7, 24)), glossy(0xd86a4a, 0.5, 0.3), [0, 0.35, 0]);
  add(pot, cached('fpotR', () => new THREE.TorusGeometry(0.37, 0.06, 8, 24)), glossy(0xd86a4a, 0.5, 0.3), [0, 0.7, 0], { r: [Math.PI / 2, 0, 0] });
  const daisy = std(0xffffff, 0.6), daisyC = glossy(0xffc83a, 0.4, 0.5), lav = glossy(0xb48cff, 0.5, 0.4);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9, r = i ? 0.18 : 0;
    const stemTop = new V3(Math.cos(a) * r * 2.2, 1.35 + RR(-0.15, 0.25), Math.sin(a) * r * 2.2);
    add(pot, cached(`dStem${i}`, () => taperTube([new V3(Math.cos(a) * r, 0.6, Math.sin(a) * r), new V3(stemTop.x * 0.6, 1.0, stemTop.z * 0.6), stemTop], 8, 4, () => 0.02)), MAT.stem);
    const fl = group(pot, [stemTop.x, stemTop.y, stemTop.z]); fl.rotation.set(RR(-0.4, 0.4), 0, RR(-0.4, 0.4));
    if (i % 3 === 2) { for (let k = 0; k < 5; k++) add(fl, SPH(0.05, 8, 6), lav, [0, -k * 0.07, 0], { s: [1, 1.3, 1] }); continue; }
    for (let k = 0; k < 8; k++) add(fl, SPH(0.07, 8, 6), daisy, [Math.cos(k * 0.785) * 0.09, 0, Math.sin(k * 0.785) * 0.09], { s: [1.3, 0.25, 0.6], r: [0, -k * 0.785, 0], cast: false });
    add(fl, SPH(0.055, 10, 8), daisyC, [0, 0.02, 0], { s: [1, 0.6, 1] });
  }

  // ── formigueiro: a rachadura na mesa e a rampa de terra até a tábua ──
  const dirt = std(0x9a6a44, 0.95, { bumpMap: TEX.noise, bumpScale: 2.5 });
  const dirtD = std(0x7a4e30, 0.95, { bumpMap: TEX.noise, bumpScale: 2.5 });
  const ramp = new THREE.PlaneGeometry(2.4, 6.9, 24, 48);
  ramp.rotateX(-Math.PI / 2);
  { const p = ramp.attributes.position; const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 5.9, z = p.getZ(i); const h = sm(7.1, 5.0, x) * sm(3.45, 2.7, Math.abs(z)); const n = Math.sin(x * 9.1 + z * 3.3) * Math.cos(z * 7.7 - x * 2.1) * 0.035 + Math.sin(z * 23) * 0.01; p.setXYZ(i, x, TABLE + 0.005 + h * 0.355 + n * h, z); } ramp.computeVertexNormals(); }
  add(set, ramp, std(0xa8784e, 0.95, { bumpMap: TEX.noise, bumpScale: 3 }), [0, 0, 0]);
  const clumps = new THREE.InstancedMesh(SPH(1, 8, 6), dirt, 70);
  for (let i = 0; i < 70; i++) { const x = RR(5.0, 7.0), z = RR(-3.2, 3.2); const s = RR(0.04, 0.11); const h = Math.max(0, Math.min(1, (7.1 - x) / 2.1)); dummy.position.set(x, TABLE + 0.36 * h * h * (3 - 2 * h) * (Math.abs(z) < 2.7 ? 1 : 0.4) , z); dummy.scale.set(s * 1.3, s * 0.7, s); dummy.rotation.set(0, RR(0, 3), 0); dummy.updateMatrix(); clumps.setMatrixAt(i, dummy.matrix); }
  clumps.castShadow = true; clumps.receiveShadow = true; set.add(clumps);
  const pebbles = new THREE.InstancedMesh(cached('pebble', () => new THREE.DodecahedronGeometry(1, 0)), dirtD, 70);
  for (let i = 0; i < 70; i++) { const px = RR(5, 7.6), pz = RR(-3.4, 3.4); const h = Math.max(0, Math.min(1, (7.1 - px) / 2.1)); dummy.position.set(px, TABLE + 0.02 + 0.355 * h * h * (3 - 2 * h) * (Math.abs(pz) < 2.7 ? 1 : 0), pz); const s = RR(0.03, 0.09); dummy.scale.set(s, s * 0.7, s); dummy.rotation.set(RR(0, 3), RR(0, 3), RR(0, 3)); dummy.updateMatrix(); pebbles.setMatrixAt(i, dummy.matrix); }
  pebbles.receiveShadow = true; set.add(pebbles);
  // o montinho com o buraco
  const hill2 = group(set, [7.6, TABLE, -3.4]);
  add(hill2, cached('ahill', () => { const pts = [[0.2, 0.75], [0.32, 0.78], [0.6, 0.55], [0.95, 0.25], [1.25, 0.04], [1.4, 0]].map(([x, y]) => new THREE.Vector2(x, y)); return new THREE.LatheGeometry(pts, 32); }), dirt, [0, 0, 0]);
  add(hill2, cached('ahole', () => new THREE.CircleGeometry(0.22, 20)), std(0x1e120a, 1), [0, 0.7, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  // rachadura na tábua da mesa
  const crack = new THREE.Shape(); crack.moveTo(0, 0); const cp: [number, number][] = [[0.4, 0.05], [0.7, -0.06], [1.1, 0.04], [1.5, -0.03], [1.9, 0.06], [2.3, 0]]; for (const [x, y] of cp) crack.lineTo(x, y + 0.05); for (let i = cp.length - 1; i >= 0; i--) crack.lineTo(cp[i][0] - 0.05, cp[i][1] - 0.05); crack.lineTo(0, 0);
  add(set, new THREE.ShapeGeometry(crack), std(0x1a0e08, 1), [6.3, TABLE + 0.004, 1.6], { r: [-Math.PI / 2, 0, -0.6], cast: false });
  // fileirinha de formigas pequenininhas indo e vindo
  const trailPts = [new V3(9.8, TABLE + 0.01, 3.6), new V3(8.4, TABLE + 0.01, 2.6), new V3(7.6, TABLE + 0.01, 1.0), new V3(7.6, TABLE + 0.01, -1.0), new V3(7.3, TABLE + 0.6, -2.4)];
  const trail = new THREE.CatmullRomCurve3(trailPts);
  const NA = 16;
  const mini = new THREE.InstancedMesh(miniAntGeo(), MAT.antDark, NA); mini.castShadow = false; set.add(mini);
  const tmpP = new V3(), tmpT = new V3();
  tickers.push((_dt, t) => {
    for (let i = 0; i < NA; i++) {
      const dir = i % 2 ? 1 : -1;
      let u = ((t * 0.035 + i / NA) % 1); if (dir < 0) u = 1 - u;
      trail.getPointAt(u, tmpP); trail.getTangentAt(u, tmpT);
      dummy.position.copy(tmpP); dummy.position.z += (i % 3 - 1) * 0.06; dummy.position.y += Math.abs(Math.sin(t * 20 + i)) * 0.01;
      dummy.rotation.set(0, Math.atan2(-tmpT.z * dir, tmpT.x * dir), 0); dummy.scale.setScalar(1); dummy.updateMatrix(); mini.setMatrixAt(i, dummy.matrix);
    }
    mini.instanceMatrix.needsUpdate = true;
  });

  // ── cerca de madeira ──
  const fenceMat = std(0xfff6ea, 0.7, { bumpMap: TEX.noise, bumpScale: 0.6 });
  const fenceLines: [number, number, number, number][] = [[-30, -9.5, 13.5, -9.5], [13.5, -9.5, 13.5, 14], [-30, 14, 13.5, 14]];
  let pc = 0; for (const [x0, z0, x1, z1] of fenceLines) pc += Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.62);
  const pickets = new THREE.InstancedMesh(picketGeo(), fenceMat, pc);
  pc = 0;
  for (const [x0, z0, x1, z1] of fenceLines) {
    const L = Math.hypot(x1 - x0, z1 - z0), nn = Math.ceil(L / 0.62), ang = Math.atan2(z1 - z0, x1 - x0);
    for (let i = 0; i < nn; i++) { const u = i / nn; dummy.position.set(lerp(x0, x1, u), GROUND, lerp(z0, z1, u)); dummy.rotation.set(0, -ang, RR(-0.03, 0.03)); dummy.scale.set(1, RR(0.94, 1.04), 1); dummy.updateMatrix(); pickets.setMatrixAt(pc++, dummy.matrix); }
    for (const h of [1.0, 2.6]) { const rail = add(set, new THREE.BoxGeometry(L, 0.18, 0.08), fenceMat, [(x0 + x1) / 2, GROUND + h, (z0 + z1) / 2], { r: [0, -ang, 0] }); rail.position.addScaledVector(new V3(Math.sin(ang), 0, -Math.cos(ang)), 0.09); }
  }
  pickets.castShadow = true; pickets.receiveShadow = true; set.add(pickets);

  // ── árvores de frutas cristalizadas ──
  const trunkMat = std(0x7a5236, 0.85, { bumpMap: TEX.noise, bumpScale: 3 });
  const leafMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.55, clearcoat: 0.6, clearcoatRoughness: 0.3, bumpMap: TEX.noise, bumpScale: 4, envMapIntensity: 0.6 });
  const trees: [number, number, number][] = [[-11, -11.5, 1], [-4.2, -13, 1.15], [3.2, -12, 1], [10, -12.5, 1.1], [16.5, -4, 1.05], [17, 5, 1], [-19, -19, 1.2], [13, -24, 1.3], [27, -12, 1.2], [26, 10, 1.25], [-27, 6, 1.3], [-16, 18, 1.2], [6, 21, 1.15], [-30, -8, 1.1]];
  const blobs: { p: THREE.Vector3; s: number; c: number }[] = [];
  const fruitsPos: { p: THREE.Vector3; k: number }[] = [];
  trees.forEach(([x, z, sc], ti) => {
    const tg = group(set, [x, GROUND, z]); tg.scale.setScalar(sc); tg.rotation.y = RR(0, 6);
    const tp = [new V3(0, 0, 0), new V3(0.15, 1.6, 0.05), new V3(-0.1, 3.2, 0.1), new V3(0.05, 4.4, 0)];
    add(tg, cached(`trunk${ti % 3}`, () => taperTube(tp, 14, 10, (t) => lerp(0.42, 0.18, t))), trunkMat);
    for (let b = 0; b < 3; b++) { const a = b * 2.1 + ti; add(tg, cached(`branch${b}`, () => taperTube([new V3(0, 0, 0), new V3(0.7, 0.6, 0.1), new V3(1.4, 1.0, 0.2)], 8, 6, (t) => lerp(0.16, 0.06, t))), trunkMat, [0, 2.6 + b * 0.5, 0], { r: [0, a, 0] }); }
    for (let k = 0; k < 9; k++) {
      const a = k * 2.39 + ti, r = k ? RR(1.0, 2.0) : 0;
      const p = new V3(Math.cos(a) * r, 4.6 + RR(-0.6, 1.0) - r * 0.25, Math.sin(a) * r).multiplyScalar(sc).applyAxisAngle(new V3(0, 1, 0), tg.rotation.y).add(new V3(x, GROUND, z));
      blobs.push({ p, s: RR(1.2, 1.7) * sc, c: k % 3 });
      for (let f = 0; f < 3; f++) { const fa = RR(0, 6.28), fd = RR(0.2, 1.1) * sc; fruitsPos.push({ p: p.clone().add(new V3(Math.cos(fa) * fd, -RR(0.7, 1.3) * sc, Math.sin(fa) * fd)), k: (ti + k + f) % 4 }); }
    }
  });
  const canopy = new THREE.InstancedMesh(SPH(1, 20, 14), leafMat, blobs.length);
  const greens = [0x6aa84a, 0x8cc25a, 0x5a9a48];
  blobs.forEach((b, i) => { dummy.position.copy(b.p); dummy.rotation.set(0, i, 0); dummy.scale.set(b.s, b.s * 0.85, b.s); dummy.updateMatrix(); canopy.setMatrixAt(i, dummy.matrix); canopy.setColorAt(i, col.set(greens[b.c])); });
  canopy.castShadow = true; canopy.receiveShadow = true; set.add(canopy);
  const fruitMats = [0xff8a1a, 0xffd52a, 0xe8183a, 0xff7ab0].map((c) => glossy(c, 0.12, 1, { emissive: new THREE.Color(c), emissiveIntensity: 0.32, envMapIntensity: 1.3 }));
  fruitMats.forEach((m, k) => {
    const list = fruitsPos.filter((f) => f.k === k);
    const im = new THREE.InstancedMesh(SPH(0.26, 16, 12), m, list.length);
    list.forEach((f, i) => { dummy.position.copy(f.p); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, k === 3 ? 1.25 : 1, 1); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); });
    im.castShadow = true; set.add(im);
  });
  // brilhinho de açúcar nas frutas
  const glints: THREE.Sprite[] = [];
  for (let i = 0; i < fruitsPos.length; i += 5) { const s = sprite(TEX.star, new THREE.Color(2.4, 2.1, 1.7), 0.5, 0.0); s.position.copy(fruitsPos[i].p).add(new V3(0.12, 0.15, 0.2)); set.add(s); glints.push(s); }
  tickers.push((_dt, t) => { glints.forEach((s, i) => { const k = Math.max(0, Math.sin(t * 1.3 + i * 2.7)); (s.material as THREE.SpriteMaterial).opacity = k * k * k * 0.9; s.material.rotation = t * 0.5 + i; }); });

  // ── arbustos e flores junto da cerca ──
  const bush = new THREE.InstancedMesh(SPH(1, 14, 10), leafMat, 60);
  const flowerI = new THREE.InstancedMesh(SPH(0.1, 8, 6), std(0xffffff, 0.55), 220);
  let bi = 0, fi = 0;
  const flowerCols = [0xff9ab8, 0xffffff, 0xffd84d, 0xc8a8ff, 0xff6a6a];
  for (let i = 0; i < 60; i++) {
    const onBack = i < 38;
    const x = onBack ? RR(-24, 13) : RR(12.6, 13.0), z = onBack ? RR(-9.2, -8.6) : RR(-9, 13.5);
    const s = RR(0.8, 1.5);
    dummy.position.set(x - (onBack ? 0 : 0.9), GROUND + s * 0.4, z + (onBack ? 0.9 : 0)); dummy.scale.set(s * 1.2, s * 0.8, s); dummy.rotation.set(0, RR(0, 3), 0); dummy.updateMatrix(); bush.setMatrixAt(bi, dummy.matrix); bush.setColorAt(bi++, col.set(greens[i % 3]).multiplyScalar(0.95));
    for (let k = 0; k < 4 && fi < 220; k++) { const a = RR(0, 6.28); dummy.position.set(x - (onBack ? 0 : 0.9) + Math.cos(a) * s, GROUND + s * RR(0.6, 1.1), z + (onBack ? 0.9 : 0) + Math.sin(a) * s * 0.8); dummy.scale.setScalar(RR(0.8, 1.4)); dummy.updateMatrix(); flowerI.setMatrixAt(fi, dummy.matrix); flowerI.setColorAt(fi++, col.set(flowerCols[(i + k) % 5])); }
  }
  for (; fi < 220; fi++) { dummy.position.set(RR(-14, 12), GROUND + 0.08, RR(-8.5, -6)); dummy.scale.setScalar(RR(0.6, 1)); dummy.updateMatrix(); flowerI.setMatrixAt(fi, dummy.matrix); flowerI.setColorAt(fi, col.set(flowerCols[fi % 5])); }
  bush.count = bi; bush.castShadow = true; set.add(bush); set.add(flowerI);
  const tufts = new THREE.InstancedMesh(tuftGeo(), std(0x6a9a3a, 0.8), 420);
  for (let i = 0; i < 420; i++) { let x, z; do { x = RR(-34, 24); z = RR(-28, 24); } while (x > -12 && x < 12 && z > -6 && z < 7); dummy.position.set(x, GROUND, z); dummy.rotation.set(0, RR(0, 6), 0); dummy.scale.setScalar(RR(1.2, 2.6)); dummy.updateMatrix(); tufts.setMatrixAt(i, dummy.matrix); tufts.setColorAt(i, col.setHSL(RR(0.2, 0.3), RR(0.4, 0.6), RR(0.3, 0.45))); }
  tufts.castShadow = false; set.add(tufts);

  // ── a casinha da vovó, com a janela da confeitaria acesa ──
  const house = group(set, [-3.5, GROUND, -27]); house.rotation.y = 0.12;
  const wall = std(0xfff2e2, 0.8, { bumpMap: TEX.noise, bumpScale: 1.5 });
  add(house, new THREE.BoxGeometry(9, 5, 6), wall, [0, 2.5, 0]);
  const roofG = (() => { const s = new THREE.Shape(); s.moveTo(-5.2, 0); s.lineTo(0, 3.2); s.lineTo(5.2, 0); s.lineTo(-5.2, 0); const g = new THREE.ExtrudeGeometry(s, { depth: 7, bevelEnabled: false }); g.translate(0, 0, -3.5); return g; })();
  add(house, roofG, std(0xd8643a, 0.7, { bumpMap: TEX.noise, bumpScale: 2 }), [0, 5, 0]);
  add(house, new THREE.BoxGeometry(0.9, 2.4, 0.9), std(0xc85a3a, 0.8), [2.6, 7, -0.6]);
  add(house, new THREE.BoxGeometry(1.5, 2.6, 0.15), glossy(0x5aa8a0, 0.4, 0.5), [2.4, 1.3, 3.05]);
  add(house, SPH(0.08, 8, 6), MAT.brass, [2.0, 1.3, 3.15]);
  const glowWin = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.5, 0.7) });
  add(house, new THREE.PlaneGeometry(3.2, 1.9), glowWin, [-1.8, 2.4, 3.02], { cast: false });
  for (const [w, h, x, y] of [[3.5, 0.18, -1.8, 3.4], [3.5, 0.22, -1.8, 1.4], [0.14, 1.9, -1.8, 2.4], [0.14, 1.9, -3.4, 2.4], [0.14, 1.9, -0.2, 2.4]] as const) add(house, new THREE.BoxGeometry(w, h, 0.2), std(0xffffff, 0.5), [x, y, 3.06]);
  // toldo listrado
  const awning = add(house, new THREE.PlaneGeometry(3.8, 1.1, 1, 1), std(0xffffff, 0.6, { map: stripeCanvas(), side: THREE.DoubleSide }), [-1.8, 3.85, 3.4], { r: [-0.9, 0, 0] });
  void awning;
  const winLight = sprite(TEX.glow, new THREE.Color(2, 1.3, 0.6), 5, 0.55); winLight.position.set(-1.8, 2.4, 3.6); house.add(winLight);
  // floreira
  add(house, new THREE.BoxGeometry(3.4, 0.35, 0.45), std(0x8a5a3a, 0.8), [-1.8, 1.15, 3.3]);
  for (let i = 0; i < 9; i++) add(house, SPH(0.18, 8, 6), glossy(flowerCols[i % 5], 0.5, 0.3), [-3.3 + i * 0.38, 1.45, 3.3]);
  // fumacinha da chaminé (cheirinho de bolo)
  const smoke: THREE.Sprite[] = [];
  for (let i = 0; i < 6; i++) { const s = sprite(TEX.glow, new THREE.Color(1, 0.95, 0.92), 1, 0.3, false); house.add(s); smoke.push(s); }
  tickers.push((_dt, t) => { smoke.forEach((s, i) => { const u = (t * 0.12 + i / 6) % 1; s.position.set(2.6 + Math.sin(u * 5 + i) * 0.4 + u * 1.5, 8.4 + u * 5, -0.6); s.scale.setScalar(0.8 + u * 2.4); (s.material as THREE.SpriteMaterial).opacity = 0.35 * Math.sin(u * Math.PI); }); });

  // ── raios de sol e poeirinha dourada ──
  const beamTex = canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,230,180,0)'); gr.addColorStop(0.35, 'rgba(255,220,160,0.6)'); gr.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(0.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, w, h); });
  const beamMat = new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, color: new THREE.Color(1, 0.85, 0.6) });
  const beams: THREE.Mesh[] = [];
  for (const [x, z, w] of [[-9, -6, 2.2], [-4, -8, 1.4], [1, -7, 2.6], [8, -8, 1.8]] as const) { const b = add(set, cached('beam', () => new THREE.PlaneGeometry(1, 14)), beamMat, [x, 3, z], { s: [w, 1, 1], r: [0, 0.5, -0.55], cast: false, recv: false }); b.renderOrder = 5; beams.push(b); }
  tickers.push((_dt, t) => { beamMat.opacity = 0.1 + Math.sin(t * 0.4) * 0.03; });
  const ND = 90;
  const motes = new THREE.BufferGeometry();
  const mp = new Float32Array(ND * 3), mseed = new Float32Array(ND);
  for (let i = 0; i < ND; i++) { mp[i * 3] = RR(-11, 11); mp[i * 3 + 1] = RR(0.3, 4.5); mp[i * 3 + 2] = RR(-7, 5); mseed[i] = RR(0, 100); }
  motes.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const moteMat = new THREE.PointsMaterial({ map: TEX.glow, size: 0.16, color: new THREE.Color(1.6, 1.3, 0.8), transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const motePts = new THREE.Points(motes, moteMat); motePts.frustumCulled = false; set.add(motePts);
  tickers.push((dt, t) => {
    for (let i = 0; i < ND; i++) {
      const k = mseed[i];
      mp[i * 3] += (0.12 + Math.sin(t * 0.3 + k) * 0.08) * dt; mp[i * 3 + 1] += Math.sin(t * 0.7 + k) * 0.05 * dt; mp[i * 3 + 2] += Math.cos(t * 0.5 + k) * 0.05 * dt;
      if (mp[i * 3] > 11) mp[i * 3] = -11;
    }
    motes.attributes.position.needsUpdate = true;
    moteMat.opacity = 0.55 + Math.sin(t * 2.1) * 0.1;
  });

  // ── pétalas caindo ──
  const NP = 24;
  const petals = new THREE.InstancedMesh(leafGeo(), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide, emissive: new THREE.Color(0x5a3a3a), emissiveIntensity: 0.4 }), NP);
  const pState = Array.from({ length: NP }, () => ({ p: new V3(RR(-13, 13), RR(0, 7), RR(-8, 6)), k: RR(0, 100), v: RR(0.25, 0.5) }));
  const petalCols = [0xffb0c8, 0xffd0dc, 0xffc0a8, 0xff98b8];
  pState.forEach((_, i) => petals.setColorAt(i, col.set(petalCols[i % 4])));
  petals.castShadow = false; petals.frustumCulled = false; set.add(petals);
  tickers.push((dt, t) => {
    pState.forEach((s, i) => {
      s.p.x += (0.45 + Math.sin(t * 0.6 + s.k) * 0.3) * dt; s.p.y -= s.v * dt; s.p.z += Math.sin(t * 0.8 + s.k) * 0.25 * dt;
      if (s.p.y < -0.3 || s.p.x > 13) { s.p.set(RR(-14, 8), RR(4, 8), RR(-8, 6)); }
      dummy.position.copy(s.p); dummy.rotation.set(t * 1.7 + s.k, t * 1.1 + s.k * 2, Math.sin(t * 2 + s.k)); dummy.scale.setScalar(2.2); dummy.updateMatrix(); petals.setMatrixAt(i, dummy.matrix);
    });
    petals.instanceMatrix.needsUpdate = true;
  });

  // ── passarinhos lá no alto ──
  const NB = 6;
  const birdMat = std(0x4a3a4a, 0.6, { side: THREE.DoubleSide });
  const bodyG = cached('birdB', () => { const g = new THREE.SphereGeometry(0.22, 10, 8); g.scale(1.6, 0.8, 0.8); return g; });
  const wingG = cached('birdW', () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0.15, 0, 0, -0.2, 0, 0, -0.05, 0, 0.9], 3)); g.computeVertexNormals(); return g; });
  const bB = new THREE.InstancedMesh(bodyG, birdMat, NB), bL = new THREE.InstancedMesh(wingG, birdMat, NB), bRw = new THREE.InstancedMesh(wingG, birdMat, NB);
  for (const im of [bB, bL, bRw]) { im.castShadow = false; im.frustumCulled = false; set.add(im); }
  const birds = Array.from({ length: NB }, (_, i) => ({ r: RR(18, 34), h: RR(6, 12), sp: RR(0.05, 0.09) * (i % 2 ? 1 : -1), k: RR(0, 6.28), cx: RR(-10, 10), cz: RR(-25, -5) }));
  const q = new THREE.Quaternion(), e = new THREE.Euler();
  tickers.push((_dt, t) => {
    birds.forEach((b, i) => {
      const a = b.k + t * b.sp;
      const x = b.cx + Math.cos(a) * b.r, z = b.cz + Math.sin(a) * b.r * 0.6, y = b.h + Math.sin(t * 0.7 + i) * 0.8;
      const yaw = Math.atan2(-(Math.cos(a) * 0.6) * Math.sign(b.sp), -Math.sin(a) * Math.sign(b.sp));
      const flap = Math.sin(t * 9 + i * 1.7) * 0.7 * (0.6 + 0.4 * Math.sin(t * 0.5 + i));
      dummy.position.set(x, y, z); dummy.rotation.set(0, yaw, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); bB.setMatrixAt(i, dummy.matrix);
      e.set(flap, yaw, 0, 'YXZ'); q.setFromEuler(e); dummy.quaternion.copy(q); dummy.updateMatrix(); bL.setMatrixAt(i, dummy.matrix);
      e.set(Math.PI - flap, yaw, 0, 'YXZ'); q.setFromEuler(e); dummy.quaternion.copy(q); dummy.updateMatrix(); bRw.setMatrixAt(i, dummy.matrix);
      dummy.rotation.set(0, 0, 0);
    });
    bB.instanceMatrix.needsUpdate = bL.instanceMatrix.needsUpdate = bRw.instanceMatrix.needsUpdate = true;
  });

  // ── borboletinhas passeando perto das flores ──
  const NF = 7;
  const bfWing = cached('bfW', () => { const g = new THREE.CircleGeometry(0.16, 10); g.translate(0, 0.0, 0.14); g.scale(1, 1, 1); g.rotateX(-Math.PI / 2); return g; });
  const bfMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, side: THREE.DoubleSide, emissive: new THREE.Color(0x3a2a2a), emissiveIntensity: 0.5 });
  const fL = new THREE.InstancedMesh(bfWing, bfMat, NF), fR = new THREE.InstancedMesh(bfWing, bfMat, NF);
  const bfCols = [0xffd84d, 0xff8ab8, 0x9fd8ff, 0xffffff, 0xffa84a, 0xc8a8ff, 0xff8ab8];
  for (let i = 0; i < NF; i++) { fL.setColorAt(i, col.set(bfCols[i])); fR.setColorAt(i, col.set(bfCols[i])); }
  for (const im of [fL, fR]) { im.castShadow = false; im.frustumCulled = false; set.add(im); }
  const flies = Array.from({ length: NF }, (_, i) => ({ c: i < 4 ? new V3(RR(-12, 10), RR(-1.4, 1.2), RR(-8.2, -6.2)) : new V3(RR(10.5, 12.2), RR(-1.2, 1.2), RR(-6, 8)), k: RR(0, 50) }));
  tickers.push((_dt, t) => {
    flies.forEach((f, i) => {
      const tt = t * 0.5 + f.k;
      const x = f.c.x + Math.sin(tt * 1.1) * 2.2 + Math.sin(tt * 2.7) * 0.5, y = f.c.y + Math.sin(tt * 1.9) * 0.6 + Math.sin(t * 9 + i) * 0.06, z = f.c.z + Math.cos(tt * 0.9) * 1.4;
      const yaw = Math.atan2(-Math.cos(tt * 0.9) * 0.6, Math.cos(tt * 1.1) * 1.1);
      const flap = Math.sin(t * 16 + i) * 1.1;
      e.set(flap, yaw, 0, 'YXZ'); q.setFromEuler(e); dummy.position.set(x, y, z); dummy.quaternion.copy(q); dummy.scale.setScalar(1); dummy.updateMatrix(); fL.setMatrixAt(i, dummy.matrix);
      e.set(Math.PI - flap, yaw, 0, 'YXZ'); q.setFromEuler(e); dummy.quaternion.copy(q); dummy.updateMatrix(); fR.setMatrixAt(i, dummy.matrix);
    });
    fL.instanceMatrix.needsUpdate = fR.instanceMatrix.needsUpdate = true;
    dummy.rotation.set(0, 0, 0);
  });

  return { set, board, laneY: 0.012, tick: (dt, t) => { for (const f of tickers) f(dt, t); } };
}

function stripeCanvas() { return canvasTex(256, 32, (g, w, h) => { g.fillStyle = '#fff6f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff7aa0'; for (let i = 0; i < 8; i++) g.fillRect(i * 32, 0, 16, h); g.fillStyle = '#ff7aa0'; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(i * 16 + 8, h, 8, Math.PI, 0); g.fill(); } }); }
