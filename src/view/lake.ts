/**
 * Mundo 3 · Lago de Chocolate: fim de tarde cor-de-rosa sobre um lago de chocolate ao leite.
 * O tabuleiro é uma barra de chocolate gigante boiando; nas faixas de calda os quadradinhos
 * derreteram e o chocolate corre (é ali que a Rosquinha Boia trabalha). Em volta: pedras de
 * marshmallow, taboas de chocolate, vitórias-régias de biscoito de menta, pirulitos na margem,
 * montanhas de brownie com chantili, uma cachoeira de chocolate e peixinhos de goma pulando.
 *
 * Tudo que se repete é InstancedMesh; as texturas são desenhadas uma vez só.
 */
import * as THREE from 'three';
import { add, cached, canvasTex, glossy, group, MAT, SPH, sprite, std, TEX, V3 } from './kit';
import { RoundedBox } from './models';
import { colX, rowZ } from './stage';

const LAKE = -0.3; // superfície do lago
const DOCK = -0.36; // tampo do biscoito-ilha do bolo (mesma altura das mesas dos outros mundos)
let s0 = 777;
const rnd = () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647);
const RR = (a: number, b: number) => a + rnd() * (b - a);

// ───────────────────────── texturas ─────────────────────────
function skyTex() {
  return canvasTex(16, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#7a6ac8'); gr.addColorStop(0.25, '#c89ae0'); gr.addColorStop(0.4, '#ffb8c8'); gr.addColorStop(0.48, '#ffcfa0'); gr.addColorStop(0.53, '#ffb08a'); gr.addColorStop(1, '#c8786a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
/** mapa de normais de ondinhas (gerado de uma altura feita de senos) */
function rippleNormal(size = 256) {
  const H = new Float32Array(size * size);
  const waves = Array.from({ length: 9 }, () => ({ kx: Math.round(RR(-6, 6)), ky: Math.round(RR(-6, 6)), a: RR(0.3, 1), p: RR(0, 6.28) }));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { let v = 0; for (const W of waves) v += Math.sin(((x * W.kx + y * W.ky) / size) * Math.PI * 2 + W.p) * W.a; H[y * size + x] = v; }
  const t = canvasTex(size, size, (g) => {
    const d = g.createImageData(size, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const dx = H[y * size + ((x + 1) % size)] - H[y * size + ((x - 1 + size) % size)];
      const dy = H[((y + 1) % size) * size + x] - H[((y - 1 + size) % size) * size + x];
      const n = new V3(-dx * 0.35, -dy * 0.35, 1).normalize();
      d.data[i * 4] = (n.x * 0.5 + 0.5) * 255; d.data[i * 4 + 1] = (n.y * 0.5 + 0.5) * 255; d.data[i * 4 + 2] = (n.z * 0.5 + 0.5) * 255; d.data[i * 4 + 3] = 255;
    }
    g.putImageData(d, 0, 0);
  }, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** listras de calda correndo (cor, para as faixas derretidas) */
function flowTex() {
  const t = canvasTex(256, 64, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4a2210'); gr.addColorStop(0.5, '#7a4022'); gr.addColorStop(1, '#4a2210');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { const y = RR(4, h - 4); g.strokeStyle = `rgba(${RR(150, 210)},${RR(90, 130)},${RR(60, 90)},${RR(0.15, 0.45)})`; g.lineWidth = RR(1, 3); g.beginPath(); g.moveTo(RR(0, w), y); g.bezierCurveTo(RR(0, w), y + RR(-4, 4), RR(0, w), y + RR(-4, 4), RR(0, w), y); g.stroke(); }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,220,190,${RR(0.2, 0.5)})`; g.beginPath(); g.ellipse(RR(0, w), RR(6, h - 6), RR(4, 14), RR(0.8, 1.6), 0, 0, 7); g.fill(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** os quadradinhos da barra: bordinha em relevo e um coraçãozinho estampado */
function tileTex() {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#8a5030'; g.fillRect(0, 0, w, h);
    const gr = g.createRadialGradient(w * 0.4, h * 0.35, 4, w / 2, h / 2, w * 0.7); gr.addColorStop(0, 'rgba(255,220,190,0.22)'); gr.addColorStop(1, 'rgba(0,0,0,0.12)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(60,28,12,0.55)'; g.lineWidth = 5; g.strokeRect(16, 16, w - 32, h - 32);
    g.strokeStyle = 'rgba(255,215,180,0.35)'; g.lineWidth = 2; g.strokeRect(19, 19, w - 38, h - 38);
    g.fillStyle = 'rgba(60,28,12,0.35)';
    g.beginPath(); g.moveTo(64, 84); g.bezierCurveTo(40, 70, 42, 50, 54, 48); g.bezierCurveTo(60, 47, 64, 52, 64, 56); g.bezierCurveTo(64, 52, 68, 47, 74, 48); g.bezierCurveTo(86, 50, 88, 70, 64, 84); g.fill();
    g.fillStyle = 'rgba(255,220,190,0.25)'; g.beginPath(); g.ellipse(56, 56, 5, 3, -0.6, 0, 7); g.fill();
  });
}

export interface Lake { set: THREE.Group; board: THREE.Group; tick: (dt: number, t: number) => void; laneY: number; setLiquid: (rows: number[]) => void }

export function buildLake(): Lake {
  const set = new THREE.Group();
  const board = new THREE.Group();
  const tickers: ((dt: number, t: number) => void)[] = [];
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  // ── céu de fim de tarde, sol baixinho, nuvens de algodão-doce ──
  const sky = new THREE.Mesh(new THREE.SphereGeometry(95, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -10;
  set.add(sky);
  const sunGlow = sprite(TEX.glow, new THREE.Color(2.2, 1.3, 1.0), 38, 0.85); sunGlow.position.set(-60, 8, -58); (sunGlow.material as THREE.SpriteMaterial).fog = false; set.add(sunGlow);
  const sunDisc = sprite(TEX.glow, new THREE.Color(3, 2.2, 1.6), 10, 1); sunDisc.position.set(-60, 8, -58); (sunDisc.material as THREE.SpriteMaterial).fog = false; set.add(sunDisc);
  const cloudM = new THREE.MeshStandardMaterial({ color: 0xffd0e0, roughness: 1, emissive: new THREE.Color(0x8a4a6a), emissiveIntensity: 0.55, fog: false });
  const clouds: THREE.Group[] = [];
  for (let i = 0; i < 9; i++) {
    const c = group(set, [RR(-70, 60), RR(14, 30), RR(-75, -45)]);
    for (let k = 0; k < 6; k++) add(c, SPH(1, 14, 10), cloudM, [k * 2.2 - 5 + RR(-0.6, 0.6), RR(-0.5, 1.2), RR(-1, 1)], { s: [RR(2.2, 3.6), RR(1.4, 2.3), RR(1.6, 2.4)], cast: false, recv: false });
    c.scale.setScalar(RR(0.8, 1.5));
    clouds.push(c);
  }
  tickers.push((dt) => { for (const [i, c] of clouds.entries()) { c.position.x += dt * (0.3 + (i % 3) * 0.12); if (c.position.x > 75) c.position.x = -80; } });

  // ── montanhas de brownie com chantili ──
  const brownie = std(0x5a3020, 0.9, { bumpMap: TEX.noise, bumpScale: 3 });
  const cream = std(0xfff6ee, 0.7);
  for (const [x, z, r, h] of [[-46, -60, 20, 22], [-14, -66, 24, 28], [22, -62, 18, 20], [52, -48, 22, 18], [70, -6, 18, 14], [-70, 6, 20, 16]] as const) {
    add(set, cached(`mtn${r}`, () => new THREE.ConeGeometry(1, 1, 12, 3)), brownie, [x, LAKE + h / 2 - 1, z], { s: [r, h, r * 0.8], cast: false });
    add(set, cached('mtnCap', () => { const g = new THREE.ConeGeometry(1, 1, 12, 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) + Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 6) * 0.08); return g; }), cream, [x, LAKE + h - 1 - h * 0.17, z], { s: [r * 0.36, h * 0.36, r * 0.36 * 0.8], cast: false });
  }

  // ── o lago ──
  const nrm = rippleNormal();
  nrm.repeat.set(14, 14);
  const lakeM = new THREE.MeshPhysicalMaterial({ color: 0x6a361c, roughness: 0.16, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08, normalMap: nrm, normalScale: new THREE.Vector2(0.35, 0.35), envMapIntensity: 1.0 });
  const lake = add(set, new THREE.CircleGeometry(85, 56), lakeM, [0, LAKE, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  lake.receiveShadow = true;
  tickers.push((dt) => { nrm.offset.x += dt * 0.004; nrm.offset.y += dt * 0.0025; });
  // reflexo dourado do sol no chocolate
  const glint = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: TEX.glow, color: new THREE.Color(1.1, 0.6, 0.35), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  glint.rotation.x = -Math.PI / 2; glint.position.set(-26, LAKE + 0.01, -24); glint.scale.set(34, 10, 1); glint.rotation.z = -0.75;
  set.add(glint);

  // ── margem do fundo: areia de biscoito triturado com pirulitos ──
  const sand = std(0xd8a46a, 0.95, { bumpMap: TEX.noise, bumpScale: 2 });
  add(set, cached('bank', () => { const g = new THREE.CylinderGeometry(1, 1, 1, 48, 1, false, Math.PI * 0.62, Math.PI * 0.76); return g; }), sand, [0, LAKE - 0.4, 6], { s: [34, 1.2, 30], cast: false });
  const popCols = [0xff5a8a, 0xffd84d, 0x8fd8ff, 0xc8a8ff, 0x9ae86a, 0xff9a4a];
  const stickM = std(0xfff6ee, 0.5);
  for (let i = 0; i < 14; i++) {
    const a = Math.PI * 0.66 + (i / 13) * Math.PI * 0.68, r = RR(27, 31);
    const x = Math.cos(a) * r * 1.13, z = 6 - Math.sin(a) * r;
    const h = RR(2.5, 5);
    const g = group(set, [x, LAKE + 0.4, z]);
    add(g, cached('popStick', () => new THREE.CylinderGeometry(0.08, 0.1, 1, 8)), stickM, [0, h / 2, 0], { s: [1, h, 1] });
    const c = popCols[i % popCols.length];
    const head = add(g, cached('popHead', () => new THREE.CylinderGeometry(1, 1, 0.3, 28)), glossy(c, 0.2, 1, { emissive: new THREE.Color(c), emissiveIntensity: 0.25 }), [0, h + 0.9, 0], { r: [Math.PI / 2, 0, 0], s: [RR(0.8, 1.3), 1, RR(0.8, 1.3)] });
    head.rotation.z = RR(-0.3, 0.3);
    add(g, cached('popSwirl', () => new THREE.TorusGeometry(0.62, 0.09, 6, 30)), MAT.white, [0, h + 0.9, 0.16], { cast: false });
  }

  // ── cachoeira de chocolate saindo das montanhas (fundo à direita) ──
  const fallT = flowTex(); fallT.repeat.set(1, 3); fallT.rotation = Math.PI / 2;
  const fallM = new THREE.MeshPhysicalMaterial({ map: fallT, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1, emissive: new THREE.Color(0x3a1a08), emissiveIntensity: 0.25, envMapIntensity: 1 });
  const cliff = group(set, [18, LAKE, -30]);
  add(cliff, cached('cliff', () => new THREE.CylinderGeometry(5, 7, 9, 10, 3)), brownie, [0, 4.5, -1.5], { cast: false });
  add(cliff, cached('cliffCream', () => new THREE.SphereGeometry(5.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.3)), cream, [0, 8.6, -1.5], { s: [1, 0.4, 1], cast: false });
  add(cliff, cached('fall', () => { const g = new THREE.PlaneGeometry(3, 9, 4, 10); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, Math.pow((4.5 - y) / 9, 2) * 2.4); } g.computeVertexNormals(); return g; }), fallM, [0, 4.6, 4.6], { cast: false });
  const splash = sprite(TEX.glow, new THREE.Color(1.2, 0.8, 0.6), 6, 0.45); splash.position.set(0, 0.6, 7.2); cliff.add(splash);
  tickers.push((dt, t) => { fallT.offset.x -= dt * 0.6; splash.scale.setScalar(6 + Math.sin(t * 5) * 0.5); });

  // ── biscoito-ilha onde fica o bolo ──
  const cookieT = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#e8b070'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${RR(170, 240)},${RR(120, 170)},${RR(60, 100)},${RR(0.1, 0.35)})`; g.fillRect(RR(0, w), RR(0, h), RR(1, 4), RR(1, 4)); }
    g.strokeStyle = 'rgba(140,80,40,0.55)'; g.lineWidth = 4; g.beginPath(); g.arc(128, 128, 110, 0, 7); g.stroke();
    for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.28; g.fillStyle = 'rgba(140,80,40,0.55)'; g.beginPath(); g.arc(128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96, 3, 0, 7); g.fill(); }
    for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(140,80,40,0.6)'; g.beginPath(); g.arc(RR(70, 186), RR(70, 186), 3, 0, 7); g.fill(); }
  });
  const island = group(set, [-6.0, 0, 0.05]);
  const cookieSide = std(0xd09858, 0.85, { bumpMap: TEX.noise, bumpScale: 2 });
  add(island, cached('isl', () => new THREE.CylinderGeometry(2.05, 2.15, 0.5, 48)), [cookieSide, std(0xffffff, 0.8, { map: cookieT, bumpMap: TEX.noise, bumpScale: 2 }), cookieSide] as unknown as THREE.Material, [0, DOCK - 0.25, 0]);
  for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2; add(island, cached('islBump', () => new THREE.SphereGeometry(0.16, 8, 6)), cookieSide, [Math.cos(a) * 2.08, DOCK - 0.25, Math.sin(a) * 2.08], { s: [1, 1.4, 1], cast: false }); }
  // espuminha de leite em volta da ilha
  add(island, cached('islFoam', () => new THREE.RingGeometry(2.1, 2.55, 48)), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 0.95, 0.85), transparent: true, opacity: 0.32, depthWrite: false }), [0, LAKE + 0.012, 0], { r: [-Math.PI / 2, 0, 0], cast: false, recv: false });

  // ── a barra de chocolate (o tabuleiro) ──
  const W = 9.5, D = 5.5;
  const chocSide = glossy(0x6a3820, 0.35, 0.6, { bumpMap: TEX.noise, bumpScale: 0.6 });
  add(board, new RoundedBox(1, 0.06), chocSide, [0, -0.26, 0], { s: [W, 0.44, D] });
  // papel dourado aberto embaixo da barra (a embalagem!)
  const foilT = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#e8b84a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(255,${RR(220, 255)},${RR(150, 210)},${RR(0.2, 0.6)})`; g.fillRect(RR(0, w), RR(0, h), RR(2, 9), 1); } });
  const foil = new THREE.MeshPhysicalMaterial({ map: foilT, metalness: 0.85, roughness: 0.25, clearcoat: 1, bumpMap: TEX.noise, bumpScale: 3, envMapIntensity: 1.2, side: THREE.DoubleSide });
  add(board, cached('foil', () => { const g = new THREE.PlaneGeometry(W + 1.4, D + 1.4, 20, 12); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const e = Math.max(Math.abs(x) / ((W + 1.4) / 2), Math.abs(y) / ((D + 1.4) / 2)); p.setZ(i, Math.max(0, e - 0.82) * 1.4 + Math.sin(x * 9 + y * 7) * 0.02); } g.computeVertexNormals(); return g; }), foil, [0, -0.47, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  // embalagem vermelha com o nome (uma pontinha aparece do lado direito)
  const wrapT = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#c81a3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd36b'; g.fillRect(0, 18, w, 6); g.fillRect(0, h - 24, w, 6); g.font = '700 34px Fredoka, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff6ee'; g.fillText('CHOCO·LAGO', w / 2, h / 2 + 12); });
  add(board, cached('wrapper', () => { const g = new THREE.BoxGeometry(1.2, 0.5, D + 0.3, 1, 1, 6); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + Math.sin(p.getZ(i) * 3) * 0.04); g.computeVertexNormals(); return g; }), std(0xffffff, 0.55, { map: wrapT }), [W / 2 + 0.55, -0.24, 0], { r: [0, 0, 0.12] });
  // quadradinhos
  const tileM = new THREE.MeshPhysicalMaterial({ map: tileTex(), roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.18, bumpMap: TEX.noise, bumpScale: 0.4, envMapIntensity: 0.9 });
  const tiles = new THREE.InstancedMesh(cached('tile', () => { const g = new RoundedBox(1, 0.08); return g; }), tileM, 45);
  tiles.castShadow = true; tiles.receiveShadow = true;
  board.add(tiles);
  const placeTiles = (liquid: number[]) => {
    let n = 0;
    for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) {
      const melt = liquid.includes(r);
      dummy.position.set(colX(c), melt ? -0.4 : -0.06, rowZ(r)); dummy.scale.set(0.95, melt ? 0.001 : 0.12, 0.95); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
      tiles.setMatrixAt(n++, dummy.matrix);
    }
    tiles.instanceMatrix.needsUpdate = true;
  };
  // faixas de calda (chocolate derretido correndo)
  const flowM: THREE.MeshPhysicalMaterial[] = [];
  const rivers: THREE.Group[] = [];
  for (let r = 0; r < 5; r++) {
    const g = group(board, [0, 0, rowZ(r)]);
    const ft = flowTex(); ft.repeat.set(3, 1);
    const m = new THREE.MeshPhysicalMaterial({ map: ft, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.06, normalMap: nrm, normalScale: new THREE.Vector2(0.25, 0.25), emissive: new THREE.Color(0x2a1006), emissiveIntensity: 0.3, envMapIntensity: 1.1 });
    flowM.push(m);
    add(g, cached('river', () => { const ge = new THREE.PlaneGeometry(W + 0.2, 1.0, 40, 4); const p = ge.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, (1 - Math.abs(y) * 2) * 0.03 + Math.sin(x * 4) * 0.008); } ge.computeVertexNormals(); return ge; }), m, [0, -0.08, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
    // bordas derretidas (os quadradinhos vizinhos escorrem)
    for (const s of [-1, 1]) add(g, cached('riverLip', () => new THREE.CapsuleGeometry(0.06, W - 0.2, 4, 10)), glossy(0x6a3820, 0.25, 0.8), [0, -0.06, s * 0.49], { r: [0, 0, Math.PI / 2], s: [1, 1, 0.8], cast: false });
    // chocolate caindo nas pontas da barra
    for (const s of [-1, 1]) add(g, cached('riverFall', () => { const ge = new THREE.PlaneGeometry(0.9, 0.45, 4, 4); const p = ge.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, Math.pow((0.225 - y) / 0.45, 2) * 0.2); } ge.computeVertexNormals(); return ge; }), m, [s * (W / 2 + 0.02), -0.28, 0], { r: [0, -s * Math.PI / 2, 0], cast: false });
    g.visible = false;
    rivers.push(g);
  }
  tickers.push((dt) => { for (const m of flowM) if (m.map) m.map.offset.x -= dt * 0.08; });
  const setLiquid = (rows: number[]) => { placeTiles(rows); rivers.forEach((g, r) => (g.visible = rows.includes(r))); };
  setLiquid([]);
  // raspinhas de chocolate branco espalhadas na barra
  const shav = new THREE.InstancedMesh(cached('shav', () => new THREE.TorusGeometry(0.03, 0.012, 4, 10, Math.PI * 1.4)), std(0xfff4e6, 0.5), 50);
  for (let i = 0; i < 50; i++) { dummy.position.set(RR(-4.6, 4.6), 0.02, RR(-2.6, 2.6)); dummy.rotation.set(Math.PI / 2, 0, RR(0, 6)); dummy.scale.setScalar(RR(0.6, 1.3)); dummy.updateMatrix(); shav.setMatrixAt(i, dummy.matrix); }
  shav.castShadow = false; board.add(shav);

  // ── pedras de marshmallow, taboas de chocolate, vitórias-régias de biscoito de menta ──
  const mallows = [std(0xfff6fa, 0.8), std(0xffc8dc, 0.8), std(0xd8f0ff, 0.8)];
  const mal = cached('mallow', () => { const g = new THREE.CylinderGeometry(0.5, 0.5, 0.75, 20, 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); const k = 1 - Math.pow(Math.abs(y) / 0.375, 3) * 0.18; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return g; });
  for (const [x, z, s, tilt] of [[-8.6, 3.2, 1.2, 0.3], [-9.2, 2.2, 0.8, -0.2], [7.4, 3.9, 1.0, 0.5], [8.6, 3.3, 0.7, 0.1], [-8.4, -3.8, 1.1, -0.4], [6.9, -4.3, 0.9, 0.2], [9.4, -1.0, 1.3, 0.6], [-3.2, -4.6, 0.7, 0.3], [2.8, 4.6, 0.8, -0.3]] as const) {
    add(set, mal, mallows[Math.floor(RR(0, 3))], [x, LAKE + 0.15 * s, z], { s: [s, s, s], r: [tilt, RR(0, 3), tilt * 0.5] });
  }
  // taboas: cabinho verde + "salsicha" de chocolate
  const reedStem = std(0x6aa84a, 0.6), reedHead = glossy(0x4a2414, 0.4, 0.6, { bumpMap: TEX.noise, bumpScale: 1 });
  const NR = 26;
  const stems = new THREE.InstancedMesh(cached('reedS', () => new THREE.CylinderGeometry(0.025, 0.035, 1, 6)), reedStem, NR);
  const heads = new THREE.InstancedMesh(cached('reedH', () => new THREE.CapsuleGeometry(0.07, 0.3, 4, 8)), reedHead, NR);
  const reeds: { x: number; z: number; h: number; k: number }[] = [];
  for (let i = 0; i < NR; i++) { const cl = [[-8.9, 3.8], [8.2, 4.4], [-9.6, -3.2], [9.6, 0.4], [7.6, -4.8]][i % 5]; reeds.push({ x: cl[0] + RR(-0.8, 0.8), z: cl[1] + RR(-0.6, 0.6), h: RR(1.2, 2.2), k: RR(0, 6) }); }
  for (const im of [stems, heads]) { im.castShadow = true; set.add(im); }
  tickers.push((_dt, t) => {
    reeds.forEach((r, i) => {
      const sw = Math.sin(t * 1.1 + r.k) * 0.06;
      dummy.position.set(r.x, LAKE + r.h / 2, r.z); dummy.rotation.set(0, 0, sw); dummy.scale.set(1, r.h, 1); dummy.updateMatrix(); stems.setMatrixAt(i, dummy.matrix);
      dummy.position.set(r.x - Math.sin(sw) * r.h, LAKE + r.h + 0.05, r.z); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); heads.setMatrixAt(i, dummy.matrix);
    });
    stems.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
  });
  // vitórias-régias (biscoitos de menta) com florzinhas de confeito
  const mint = std(0x9ae0b0, 0.7, { bumpMap: TEX.noise, bumpScale: 1.5 });
  const pads: { g: THREE.Group; k: number; y: number }[] = [];
  for (const [x, z, s] of [[-7.4, 4.3, 0.9], [5.4, 4.8, 0.7], [9.0, 2.0, 0.8], [-9.8, -0.6, 1.0], [4.6, -4.8, 0.75], [-5.0, -4.9, 0.65], [12, 5, 1.1], [-12, 5.5, 1.2]] as const) {
    const g = group(set, [x, LAKE + 0.02, z]);
    add(g, cached('pad', () => new THREE.CylinderGeometry(0.62, 0.62, 0.06, 28, 1, false, 0.35, Math.PI * 2 - 0.7)), mint, [0, 0, 0], { s: [s, 1, s] });
    if (s > 0.75) { const fl = group(g, [0.15 * s, 0.06, 0.1 * s]); for (let k = 0; k < 6; k++) add(fl, SPH(0.09, 8, 6), glossy(0xff9ac8, 0.3, 0.6), [Math.cos(k * 1.05) * 0.1, 0.03, Math.sin(k * 1.05) * 0.1], { s: [1.4, 0.5, 0.8], r: [0, -k * 1.05, 0.4], cast: false }); add(fl, SPH(0.06, 8, 6), glossy(0xffd84d, 0.3, 0.6), [0, 0.06, 0], { cast: false }); }
    pads.push({ g, k: RR(0, 6), y: g.position.y });
  }
  tickers.push((_dt, t) => { for (const p of pads) { p.g.position.y = p.y + Math.sin(t * 1.3 + p.k) * 0.02; p.g.rotation.y = Math.sin(t * 0.3 + p.k) * 0.3; } });

  // ── biscoitos boiando ao longe ──
  const chipM = std(0xd8a060, 0.8, { bumpMap: TEX.noise, bumpScale: 2 });
  const floats: { o: THREE.Object3D; k: number; y: number }[] = [];
  for (let i = 0; i < 7; i++) {
    const a = RR(0, Math.PI * 2), r = RR(14, 28);
    const o = group(set, [Math.cos(a) * r, LAKE + 0.03, Math.sin(a) * r - 6]);
    add(o, cached('fCookie', () => new THREE.CylinderGeometry(0.7, 0.7, 0.14, 20)), chipM);
    for (let k = 0; k < 5; k++) add(o, SPH(0.08, 6, 4), MAT.chocDark, [RR(-0.4, 0.4), 0.07, RR(-0.4, 0.4)], { cast: false });
    floats.push({ o, k: RR(0, 6), y: o.position.y });
  }
  tickers.push((_dt, t) => { for (const f of floats) { f.o.position.y = f.y + Math.sin(t * 1.1 + f.k) * 0.04; f.o.rotation.z = Math.sin(t * 0.9 + f.k) * 0.05; } });

  // ── peixinhos de goma pulando no chocolate ──
  const fishCols = [0xff4f6a, 0xffd84d, 0x6ad8ff, 0x9ae86a];
  const fishGeo = cached('fish', () => {
    const g = new THREE.SphereGeometry(0.18, 14, 10); g.scale(1.6, 0.8, 0.55);
    return g;
  });
  const fishes = fishCols.map((c, i) => {
    const g = new THREE.Group();
    add(g, fishGeo, new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.18, clearcoat: 1, emissive: new THREE.Color(c), emissiveIntensity: 0.35, transparent: true, opacity: 0.9 }));
    add(g, cached('fishTail', () => new THREE.ConeGeometry(0.13, 0.2, 4)), new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.2, clearcoat: 1, emissive: new THREE.Color(c), emissiveIntensity: 0.35 }), [-0.32, 0, 0], { r: [0, 0, Math.PI / 2], s: [1, 1, 0.3] });
    add(g, SPH(0.03, 6, 5), MAT.iris, [0.18, 0.04, 0.07], { cast: false });
    g.visible = false;
    set.add(g);
    return { g, t: RR(2, 9) + i * 3, x: 0, z: 0, dir: 1 };
  });
  const rings: { m: THREE.Mesh; t: number }[] = [];
  const ringMat = () => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 0.85, 0.7), transparent: true, opacity: 0, depthWrite: false });
  for (let i = 0; i < 6; i++) { const m = add(set, cached('fRing', () => new THREE.RingGeometry(0.2, 0.28, 24)), ringMat(), [0, LAKE + 0.015, 0], { r: [-Math.PI / 2, 0, 0], cast: false, recv: false }); m.visible = false; rings.push({ m, t: 9 }); }
  const splashAt = (x: number, z: number) => { const r = rings.find((q) => q.t > 1.2); if (r) { r.t = 0; r.m.position.set(x, LAKE + 0.015, z); r.m.visible = true; } };
  tickers.push((dt) => {
    for (const f of fishes) {
      f.t -= dt;
      if (f.t <= 0 && !f.g.visible) {
        // pula de um lugar visível (frente/lados, fora do tabuleiro)
        const spots = [[RR(-9, 9), RR(4.3, 6)], [RR(-11, -7.5), RR(-4, 4)], [RR(7.5, 11), RR(-4, 4)], [RR(-8, 8), RR(-6, -4.2)]];
        const s = spots[Math.floor(RR(0, 4))];
        f.x = s[0]; f.z = s[1]; f.dir = rnd() < 0.5 ? 1 : -1; f.g.visible = true; f.t = 0; splashAt(f.x, f.z);
      }
      if (f.g.visible) {
        f.t += dt * 2;
        const u = f.t / 1.4;
        if (u >= 1) { f.g.visible = false; f.t = RR(5, 12); splashAt(f.x + f.dir * 1.1, f.z); continue; }
        f.g.position.set(f.x + f.dir * u * 1.1, LAKE + Math.sin(u * Math.PI) * 0.9, f.z);
        f.g.rotation.set(0, f.dir > 0 ? 0 : Math.PI, Math.cos(u * Math.PI) * 0.9 * f.dir * (f.dir > 0 ? 1 : -1));
      }
    }
    for (const r of rings) { if (r.t > 1.2) continue; r.t += dt; const u = r.t / 1.2; r.m.scale.setScalar(1 + u * 3); (r.m.material as THREE.MeshBasicMaterial).opacity = (1 - u) * 0.5; if (u >= 1) r.m.visible = false; }
  });

  // ── poeirinha dourada / bolhas de chocolate estourando ──
  const NB = 18;
  const bub = new THREE.InstancedMesh(SPH(0.08, 10, 8), glossy(0x7a4022, 0.1, 1), NB);
  bub.castShadow = false; set.add(bub);
  const bubs = Array.from({ length: NB }, () => ({ x: 0, z: 0, t: RR(0, 3), d: RR(1.5, 3) }));
  const reset = (b: (typeof bubs)[number]) => { let x, z; do { x = RR(-12, 12); z = RR(-7, 7); } while (Math.abs(x) < 5.2 && Math.abs(z) < 3.2 || (x < -3.8 && Math.hypot(x + 6, z) < 2.6)); b.x = x; b.z = z; b.t = 0; b.d = RR(1.5, 3.2); };
  bubs.forEach(reset);
  tickers.push((dt) => {
    bubs.forEach((b, i) => {
      b.t += dt;
      if (b.t > b.d) { splashAt(b.x, b.z); reset(b); }
      const u = b.t / b.d, s = Math.sin(Math.min(1, u * 1.2) * Math.PI / 2) * (u > 0.9 ? (1 - u) * 10 : 1);
      dummy.position.set(b.x, LAKE, b.z); dummy.scale.set(s, s * 0.7, s); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); bub.setMatrixAt(i, dummy.matrix);
    });
    bub.instanceMatrix.needsUpdate = true;
  });
  const NS = 40;
  const motes = new THREE.InstancedMesh(SPH(0.02, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.6, 1.1) }), NS);
  motes.castShadow = false; set.add(motes);
  const mp = Array.from({ length: NS }, () => new V3(RR(-12, 12), RR(0.3, 3.5), RR(-6, 6)));
  tickers.push((_dt, t) => { mp.forEach((p, i) => { dummy.position.set(p.x + Math.sin(t * 0.3 + i) * 0.4, p.y + Math.sin(t * 0.5 + i * 1.7) * 0.25, p.z + Math.cos(t * 0.25 + i) * 0.3); dummy.scale.setScalar(0.6 + Math.sin(t * 2 + i) * 0.4); dummy.updateMatrix(); motes.setMatrixAt(i, dummy.matrix); }); motes.instanceMatrix.needsUpdate = true; });
  void col;

  return { set, board, laneY: 0.02, setLiquid, tick: (dt, t) => { for (const f of tickers) f(dt, t); } };
}
