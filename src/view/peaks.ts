/**
 * Mundo 5 · Picos de Sorvete: manhã fria e azul-clara nas montanhas de sorvete.
 * O tabuleiro são "degraus de sorvete": uma laje de sorvete napolitano em camadas (morango, creme e
 * chocolate) com bordas escorrendo; as pistas de gelo são faixas de gelo liso e brilhante.
 * Em volta: montanhas de bolas de sorvete com cobertura e granulado, pinheiros de casquinha,
 * bonecos de neve de marshmallow, um iglu de torrões de açúcar e neve caindo devagar.
 */
import * as THREE from 'three';
import { add, cached, canvasTex, glossy, group, MAT, SPH, sprite, std, TEX, V3 } from './kit';
import { RoundedBox } from './models';
import { colX, rowZ } from './stage';

const GROUND = -0.6;
const DOCK = -0.36;
let s0 = 5555;
const rnd = () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647);
const RR = (a: number, b: number) => a + rnd() * (b - a);

function skyTex() {
  return canvasTex(16, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#6ab8f0'); gr.addColorStop(0.3, '#a8dcf8'); gr.addColorStop(0.46, '#e8f6ff'); gr.addColorStop(0.55, '#fff0f6'); gr.addColorStop(1, '#d8e8f8');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
/** a laje de sorvete vista de cima: cada faixa um sabor, casas marcadas por “colheradas” */
function slabTex() {
  const W = 1024, H = Math.round(1024 * 5.5 / 9.5);
  const ux = (x: number) => ((x + 4.75) / 9.5) * W, uz = (z: number) => ((z + 2.75) / 5.5) * H;
  const flav = ['#ffc8dc', '#fff4e0', '#c89a78', '#fff4e0', '#ffc8dc'];
  return canvasTex(W, H, (g) => {
    g.fillStyle = '#9a6444'; g.fillRect(0, 0, W, H); // borda de chocolate
    for (let r = 0; r < 5; r++) { g.fillStyle = flav[r]; g.fillRect(0, uz(r - 2.5) - 1, W, uz(r - 1.5) - uz(r - 2.5) + 2); }
    // textura cremosa
    for (let i = 0; i < 1600; i++) { const x = RR(0, W), y = RR(0, H); g.fillStyle = `rgba(255,255,255,${RR(0.05, 0.25)})`; g.beginPath(); g.ellipse(x, y, RR(3, 14), RR(1, 4), RR(0, 3), 0, 7); g.fill(); }
    for (let i = 0; i < 500; i++) { const x = RR(0, W), y = RR(0, H); g.fillStyle = `rgba(120,70,60,${RR(0.04, 0.12)})`; g.beginPath(); g.arc(x, y, RR(1, 3), 0, 7); g.fill(); }
    // pedacinhos de morango e flocos
    for (let i = 0; i < 120; i++) { const x = RR(0, W), y = RR(0, H); g.fillStyle = rnd() < 0.5 ? 'rgba(220,40,80,0.55)' : 'rgba(70,40,30,0.55)'; g.fillRect(x, y, RR(3, 7), RR(2, 5)); }
    // divisões das casas (marquinhas da colher)
    g.strokeStyle = 'rgba(140,90,90,0.28)'; g.lineWidth = 3;
    for (let c = 1; c < 9; c++) { g.beginPath(); g.moveTo(ux(c - 4.5), 0); g.lineTo(ux(c - 4.5), H); g.stroke(); }
    for (let r = 1; r < 5; r++) { g.strokeStyle = 'rgba(140,90,90,0.4)'; g.beginPath(); g.moveTo(0, uz(r - 2.5)); g.lineTo(W, uz(r - 2.5)); g.stroke(); }
  });
}
function iceTex() {
  const t = canvasTex(256, 64, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#d8f2ff'); gr.addColorStop(0.5, '#b8e4ff'); gr.addColorStop(1, '#d8f2ff');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1.5;
    for (let i = 0; i < 14; i++) { let x = RR(0, w), y = RR(0, h); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += RR(-20, 20); y += RR(-10, 10); g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(RR(0, w), RR(0, h), RR(6, 18), RR(1, 2), RR(-0.3, 0.3), 0, 7); g.fill(); }
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

export interface Peaks { set: THREE.Group; board: THREE.Group; tick: (dt: number, t: number) => void; laneY: number; setIce: (rows: number[]) => void }

export function buildPeaks(): Peaks {
  const set = new THREE.Group();
  const board = new THREE.Group();
  const tickers: ((dt: number, t: number) => void)[] = [];
  const dummy = new THREE.Object3D();

  // ── céu claro e sol de inverno ──
  const sky = new THREE.Mesh(new THREE.SphereGeometry(95, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -10; set.add(sky);
  const sunG = sprite(TEX.glow, new THREE.Color(1.6, 1.5, 1.3), 30, 0.7); sunG.position.set(40, 30, -60); (sunG.material as THREE.SpriteMaterial).fog = false; set.add(sunG);

  // ── montanhas de bolas de sorvete com cobertura ──
  const flavors = [0xffb8d0, 0xfff0d8, 0xb8805a, 0xb8f0d0, 0xc8b8ff, 0xffe08a];
  const scoopM = flavors.map((c) => std(c, 0.75, { bumpMap: TEX.noise, bumpScale: 2 }));
  const toppingM = [glossy(0x5a2c16, 0.2, 1), glossy(0xff6f9a, 0.2, 1), glossy(0xfff6ee, 0.25, 1)];
  for (const [x, z, s] of [[-40, -55, 14], [-12, -64, 18], [18, -58, 15], [46, -46, 13], [64, -10, 12], [-64, 4, 13], [-30, -40, 9], [30, -34, 8]] as const) {
    const m = group(set, [x, GROUND - 1, z]);
    for (let k = 0; k < 4; k++) { const r = s * (1 - k * 0.22); add(m, SPH(1, 24, 14), scoopM[(k + Math.floor(Math.abs(x))) % scoopM.length], [RR(-0.15, 0.15) * s, k * s * 0.55, RR(-0.1, 0.1) * s], { s: [r, r * 0.78, r * 0.85], cast: false }); }
    add(m, SPH(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2.4), toppingM[Math.floor(RR(0, 3))], [0, s * 1.65 + s * 0.2, 0], { s: [s * 0.4, s * 0.25, s * 0.38], cast: false });
    add(m, SPH(s * 0.09, 14, 10), MAT.cherry, [0, s * 2.05, 0], { cast: false });
  }
  // ── chão de neve (chantili) ──
  add(set, new THREE.CircleGeometry(80, 48), std(0xf4f8ff, 0.95, { bumpMap: TEX.noise, bumpScale: 2 }), [0, GROUND, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  for (let i = 0; i < 26; i++) { const a = RR(0, Math.PI * 2), r = RR(9, 30); add(set, SPH(1, 16, 10), std(0xffffff, 0.95), [Math.cos(a) * r, GROUND - 0.2, Math.sin(a) * r * 0.7], { s: [RR(1.5, 3.5), RR(0.4, 1), RR(1.5, 3)], cast: false }); }

  // ── pinheiros de casquinha (de cabeça para baixo) com neve de açúcar ──
  const coneM = std(0xd8a058, 0.75, { map: canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#d8a058'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a8703a'; g.lineWidth = 3; for (let i = -4; i < 8; i++) { g.beginPath(); g.moveTo(i * 12, 0); g.lineTo(i * 12 + h, h); g.stroke(); g.beginPath(); g.moveTo(i * 12 + h, 0); g.lineTo(i * 12, h); g.stroke(); } }), bumpMap: TEX.noise, bumpScale: 1 });
  for (const [x, z, s] of [[-9.6, -6.6, 1.3], [-4.6, -8.2, 1.6], [3, -7.8, 1.4], [9, -6.6, 1.7], [12.6, -2, 1.3], [-13, -1.5, 1.4], [-12, 5.6, 1.2], [11.6, 6.2, 1.3], [-6.4, 8.6, 1.1], [5.6, 8.8, 1.0], [17, -9, 2], [-18, -9, 2.2], [20, 3, 1.8], [-20, 3, 1.8]] as const) {
    const t = group(set, [x, GROUND, z]); t.scale.setScalar(s);
    for (let k = 0; k < 3; k++) { add(t, cached(`pine${k}`, () => new THREE.ConeGeometry(0.9 - k * 0.22, 1.2, 14)), coneM, [0, 0.9 + k * 0.62, 0]); add(t, cached(`pineSnow${k}`, () => new THREE.ConeGeometry(0.62 - k * 0.15, 0.4, 14)), MAT.white, [0, 1.42 + k * 0.62, 0], { cast: false }); }
    add(t, SPH(0.12, 10, 8), MAT.cherry, [0, 2.9, 0]);
  }
  // ── bonecos de neve de marshmallow e iglu de torrões ──
  for (const [x, z, ry] of [[-7.8, 3.8, 0.4], [7.4, 4.2, -0.4], [-8.2, -4.4, 0.8]] as const) {
    const sm = group(set, [x, DOCK - 0.05, z]); sm.rotation.y = ry;
    const mm = std(0xfffaf4, 0.8);
    add(sm, cached('smB', () => new THREE.CylinderGeometry(0.4, 0.42, 0.6, 20)), mm, [0, 0.3, 0]);
    add(sm, cached('smH', () => new THREE.CylinderGeometry(0.28, 0.3, 0.42, 20)), mm, [0, 0.82, 0]);
    for (const s of [-1, 1]) add(sm, SPH(0.04, 8, 6), MAT.chocDark, [s * 0.09, 0.9, 0.27], { cast: false });
    add(sm, cached('smN', () => new THREE.ConeGeometry(0.05, 0.22, 10)), glossy(0xff8a2a, 0.4, 0.5), [0, 0.82, 0.32], { r: [Math.PI / 2, 0, 0] });
    add(sm, cached('smScarf', () => new THREE.TorusGeometry(0.29, 0.06, 8, 20)), glossy(0xff5a8a, 0.6, 0.3), [0, 0.62, 0], { r: [Math.PI / 2, 0, 0] });
  }
  const igloo = group(set, [9.4, DOCK - 0.05, -1.6]);
  const cubes = new THREE.InstancedMesh(cached('igCube', () => new RoundedBox(0.3, 0.04)), MAT.sugar, 60);
  let n = 0;
  for (let k = 0; k < 5; k++) { const r = 1.0 * Math.cos((k / 5) * Math.PI / 2), y = Math.sin((k / 5) * Math.PI / 2) * 1.0; const cnt = Math.max(1, Math.round(r * 18)); for (let i = 0; i < cnt && n < 60; i++) { const a = (i / cnt) * Math.PI * 2 + k * 0.2; if (a > 1.3 && a < 1.9 && k < 2) continue; dummy.position.set(Math.cos(a) * r, y + 0.15, Math.sin(a) * r); dummy.rotation.set(0, -a, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); cubes.setMatrixAt(n++, dummy.matrix); } }
  cubes.count = n; igloo.add(cubes);

  // ── plataforma do bolo (um biscoito wafer na neve) ──
  const dock = group(set, [-6.0, DOCK - 0.25, 0.05]);
  add(dock, cached('pkDock', () => new THREE.CylinderGeometry(1.95, 2.05, 0.5, 40)), std(0xf0d8b0, 0.8, { bumpMap: TEX.noise, bumpScale: 2 }), [0, 0, 0]);
  for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2; add(dock, SPH(0.28, 12, 8), MAT.white, [Math.cos(a) * 2.0, 0.18, Math.sin(a) * 2.0], { s: [1, 0.5, 1], cast: false }); }

  // ── a laje de sorvete (o tabuleiro) ──
  const W = 9.5, D = 5.5;
  const top = add(board, new THREE.PlaneGeometry(W, D), std(0xffffff, 0.7, { map: slabTex(), bumpMap: TEX.noise, bumpScale: 0.8 }), [0, 0.002, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  top.receiveShadow = true;
  // camadas na lateral (morango, creme, chocolate) — os "degraus"
  const layers = [0xffb8d0, 0xfff0d8, 0x8a5a3a];
  layers.forEach((c, k) => add(board, new RoundedBox(1, 0.04), std(c, 0.7, { bumpMap: TEX.noise, bumpScale: 1 }), [0, -0.07 - k * 0.12, 0], { s: [W + k * 0.18, 0.12, D + k * 0.18] }));
  // escorridos de sorvete pelas bordas
  const drip = new THREE.InstancedMesh(cached('pkDrip', () => new THREE.CapsuleGeometry(0.07, 0.18, 4, 8)), std(0xffd0e0, 0.6), 40);
  n = 0;
  for (let i = 0; i < 20; i++) for (const z of [-D / 2, D / 2]) { dummy.position.set(-W / 2 + (i + 0.5) * (W / 20), -0.12 - (i % 3) * 0.04, z + Math.sign(z) * 0.05); dummy.scale.set(1, 0.7 + (i % 4) * 0.25, 1); dummy.updateMatrix(); drip.setMatrixAt(n++, dummy.matrix); }
  drip.count = n; drip.castShadow = false; board.add(drip);
  // granulado por cima
  const sprCols = [0xff4f8a, 0x4fc8ff, 0xffd84d, 0x8fe388, 0xb48cff];
  for (const c of sprCols) { const im = new THREE.InstancedMesh(cached('pkSpr', () => new THREE.CapsuleGeometry(0.01, 0.04, 2, 4)), glossy(c, 0.3, 0.8), 18); for (let i = 0; i < 18; i++) { dummy.position.set(RR(-4.6, 4.6), 0.012, RR(-2.6, 2.6)); dummy.rotation.set(Math.PI / 2, 0, RR(0, 6)); dummy.scale.setScalar(1); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); } im.castShadow = false; board.add(im); }
  // pistas de gelo
  const iceT = iceTex(); iceT.repeat.set(3, 1);
  const iceM = new THREE.MeshPhysicalMaterial({ map: iceT, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, emissive: new THREE.Color(0x3a78a8), emissiveIntensity: 0.25, envMapIntensity: 1.6, transparent: true, opacity: 0.94 });
  const iceRows: THREE.Group[] = [];
  for (let r = 0; r < 5; r++) {
    const g = group(board, [0, 0, rowZ(r)]);
    add(g, cached('iceLane', () => new RoundedBox(1, 0.02)), iceM, [0, 0.012, 0], { s: [W - 0.06, 0.03, 0.94], cast: false });
    const sh = sprite(TEX.glow, new THREE.Color(0.9, 1.1, 1.4), 1.2, 0.35); sh.position.set(RR(-3, 3), 0.06, 0); sh.scale.set(2.4, 0.4, 1); g.add(sh);
    g.userData.shine = sh;
    g.visible = false; iceRows.push(g);
  }
  tickers.push((dt) => { for (const g of iceRows) if (g.visible) { const sh = g.userData.shine as THREE.Sprite; sh.position.x += dt * 1.4; if (sh.position.x > 5) sh.position.x = -5; } });
  const setIce = (rows: number[]) => iceRows.forEach((g, r) => (g.visible = rows.includes(r)));

  // ── neve caindo ──
  const NS = 220;
  const snow = new THREE.InstancedMesh(SPH(0.03, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.35, 1.45) }), NS);
  snow.castShadow = false; snow.frustumCulled = false; set.add(snow);
  const flakes = Array.from({ length: NS }, () => new V3(RR(-14, 14), RR(-0.5, 9), RR(-9, 9)));
  tickers.push((dt, t) => {
    flakes.forEach((p, i) => {
      p.y -= dt * (0.5 + (i % 5) * 0.1); p.x += Math.sin(t * 0.8 + i) * dt * 0.3;
      if (p.y < GROUND) { p.y = 9; p.x = RR(-14, 14); }
      dummy.position.copy(p); dummy.scale.setScalar(0.7 + (i % 4) * 0.25); dummy.updateMatrix(); snow.setMatrixAt(i, dummy.matrix);
    });
    snow.instanceMatrix.needsUpdate = true;
  });
  void colX;
  return { set, board, laneY: 0.02, setIce, tick: (dt, t) => { for (const f of tickers) f(dt, t); } };
}
