/**
 * Mundo 7 · Vila dos Biscoitos: manhã ensolarada numa vilinha de casas de gengibre.
 * O tabuleiro é um quadriculado de biscoitos amanteigados (baunilha e chocolate, com furinhos de
 * garfo) apoiado numa bandeja; alguns biscoitos são tampas de bueiro (grade de biscoito) por onde
 * as formigas saem. Em volta: casinhas de gengibre com telhado de glacê, postes de bengala, um
 * coreto de biscoito, árvores de pirulito, calçada de biscoitinhos e passarinhos de suspiro.
 */
import * as THREE from 'three';
import { add, cached, canvasTex, glossy, group, MAT, SPH, sprite, std, TEX, V3 } from './kit';
import { RoundedBox } from './models';
import { colX, rowZ } from './stage';

const GROUND = -0.6;
const DOCK = -0.36;
let s0 = 7777;
const rnd = () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647);
const RR = (a: number, b: number) => a + rnd() * (b - a);

function skyTex() {
  return canvasTex(16, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#6ac0ff'); gr.addColorStop(0.35, '#a8dcff'); gr.addColorStop(0.5, '#fff0dc'); gr.addColorStop(1, '#d8e8c8');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
function cookieTex(choc: boolean) {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = choc ? '#8a5230' : '#f0c27a'; g.fillRect(0, 0, w, h);
    const gr = g.createRadialGradient(64, 64, 20, 64, 64, 90); gr.addColorStop(0, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, choc ? 'rgba(40,10,0,0.35)' : 'rgba(150,80,20,0.35)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) { g.fillStyle = choc ? `rgba(40,15,5,${RR(0.05, 0.2)})` : `rgba(160,90,30,${RR(0.05, 0.2)})`; g.beginPath(); g.arc(RR(0, w), RR(0, h), RR(0.6, 2), 0, 7); g.fill(); }
    // furinhos de garfo
    g.fillStyle = choc ? 'rgba(30,10,0,0.55)' : 'rgba(140,80,20,0.55)';
    for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(34 + i * 30, 34 + k * 30, 3.6, 0, 7); g.fill(); }
    // borda ondulada
    g.strokeStyle = choc ? 'rgba(40,15,5,0.6)' : 'rgba(160,90,30,0.55)'; g.lineWidth = 5;
    g.beginPath(); for (let i = 0; i <= 48; i++) { const t = (i / 48) * Math.PI * 2; const x = 64 + Math.cos(t) * (60 + Math.sin(t * 12) * 2), y = 64 + Math.sin(t) * (60 + Math.sin(t * 12) * 2); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
  });
}

export interface Village { set: THREE.Group; board: THREE.Group; tick: (dt: number, t: number) => void; laneY: number; setHoles: (h: [number, number][]) => void; holeAt: (row: number, col: number) => THREE.Object3D | null }

export function buildVillage(): Village {
  const set = new THREE.Group();
  const board = new THREE.Group();
  const tickers: ((dt: number, t: number) => void)[] = [];
  const dummy = new THREE.Object3D();

  // ── céu de manhã e nuvens de algodão ──
  const sky = new THREE.Mesh(new THREE.SphereGeometry(95, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -10; set.add(sky);
  const sunG = sprite(TEX.glow, new THREE.Color(1.6, 1.5, 1.2), 26, 0.7); sunG.position.set(35, 34, -60); (sunG.material as THREE.SpriteMaterial).fog = false; set.add(sunG);
  const cloudM = std(0xffffff, 0.9);
  const clouds: THREE.Group[] = [];
  for (const [x, y, z, s] of [[-30, 22, -60, 3], [10, 26, -70, 4], [44, 20, -55, 3], [-55, 18, -30, 2.6]] as const) {
    const c = group(set, [x, y, z]); c.scale.setScalar(s);
    for (const [dx, dy, r] of [[0, 0, 1.2], [-1.2, -0.2, 0.9], [1.3, -0.1, 1.0], [0.5, 0.6, 0.8]] as const) add(c, SPH(r, 14, 10), cloudM, [dx, dy, 0], { cast: false });
    clouds.push(c);
  }
  tickers.push((dt) => { for (const c of clouds) { c.position.x += dt * 0.6; if (c.position.x > 70) c.position.x = -70; } });

  // ── chão de grama de açúcar verde e calçada de biscoitinhos ──
  add(set, new THREE.CircleGeometry(80, 48), std(0xa8d878, 0.95, { bumpMap: TEX.noise, bumpScale: 2 }), [0, GROUND, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  const pave = new THREE.InstancedMesh(cached('paveC', () => new THREE.CylinderGeometry(0.42, 0.42, 0.08, 16)), std(0xe8b870, 0.8, { bumpMap: TEX.noise, bumpScale: 2 }), 160);
  let n = 0;
  for (let i = 0; i < 160; i++) { const a = (i / 160) * Math.PI * 2; const r = 7.6 + (i % 2) * 0.8; dummy.position.set(Math.cos(a) * r * 1.35, GROUND + 0.02, Math.sin(a) * r * 0.95); dummy.rotation.set(0, RR(0, 3), 0); dummy.scale.setScalar(RR(0.85, 1.1)); dummy.updateMatrix(); pave.setMatrixAt(n++, dummy.matrix); }
  pave.castShadow = false; set.add(pave);

  // ── casinhas de gengibre ──
  const ginger = std(0xc8803a, 0.75, { bumpMap: TEX.noise, bumpScale: 2 });
  const roofCols = [0xffffff, 0xffc8dc, 0xc8f0ff, 0xfff0a0];
  const candyCols = [0xff4f8a, 0x4fc8ff, 0xffd84d, 0x8fe388, 0xb48cff];
  for (const [x, z, s, ry] of [[-11, -7, 1.6, 0.3], [-5, -9.5, 1.9, 0.05], [2.5, -9.4, 1.7, -0.05], [9.6, -7.4, 1.8, -0.35], [13.4, -1.6, 1.4, -1.1], [-13.6, -1.2, 1.5, 1.1], [-12.6, 6.4, 1.3, 2.1], [12.4, 6.8, 1.3, -2.1], [-22, -14, 2.4, 0.4], [22, -13, 2.4, -0.4], [0, -18, 2.6, 0]] as const) {
    const h = group(set, [x, GROUND, z]); h.scale.setScalar(s); h.rotation.y = ry;
    add(h, cached('hsBody', () => new RoundedBox(1, 0.06)), ginger, [0, 0.45, 0], { s: [1.4, 0.9, 1.1] });
    const roofM = glossy(roofCols[Math.floor(RR(0, 4))], 0.4, 0.6);
    const roof = add(h, cached('hsRoof', () => { const g = new THREE.CylinderGeometry(0.02, 1.05, 0.7, 4, 1); g.rotateY(Math.PI / 4); return g; }), roofM, [0, 1.25, 0], { s: [1.15, 1, 0.9] });
    void roof;
    // glacê escorrendo da beira do telhado
    for (let i = 0; i < 8; i++) add(h, cached('hsDrip', () => new THREE.CapsuleGeometry(0.04, 0.08, 4, 8)), MAT.icing, [-0.66 + i * 0.19, 0.86, 0.56], { cast: false });
    add(h, cached('hsDoor', () => new RoundedBox(1, 0.1)), std(0x8a4a22, 0.7), [0, 0.28, 0.56], { s: [0.32, 0.48, 0.04] });
    for (const sx of [-0.42, 0.42]) { add(h, cached('hsWin', () => new RoundedBox(1, 0.1)), glossy(0xfff4c0, 0.2, 0.8, { emissive: new THREE.Color(0xffc860), emissiveIntensity: 0.3 }), [sx, 0.55, 0.56], { s: [0.24, 0.24, 0.03] }); }
    for (let i = 0; i < 5; i++) add(h, SPH(0.05, 8, 6), glossy(candyCols[i], 0.3, 0.8), [-0.5 + i * 0.25, 0.08, 0.57], { cast: false });
    add(h, cached('hsChim', () => new RoundedBox(1, 0.1)), std(0xe8a0a0, 0.7), [0.4, 1.5, -0.1], { s: [0.18, 0.4, 0.18] });
  }
  // ── postes de bengala doce ──
  const caneM = glossy(0xffffff, 0.3, 0.8, { map: canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8203a'; for (let i = -4; i < 20; i++) { g.beginPath(); g.moveTo(0, i * 20); g.lineTo(w, i * 20 + 30); g.lineTo(w, i * 20 + 40); g.lineTo(0, i * 20 + 10); g.fill(); } }) });
  for (const [x, z] of [[-8.6, 4.2], [8.2, 4.6], [-8.8, -4.8], [8.8, -4.4]] as const) {
    const p = group(set, [x, GROUND, z]);
    add(p, cached('caneP', () => new THREE.CylinderGeometry(0.08, 0.1, 2.6, 12)), caneM, [0, 1.3, 0]);
    add(p, cached('caneH', () => new THREE.TorusGeometry(0.25, 0.08, 10, 20, Math.PI)), caneM, [0.25, 2.6, 0]);
    add(p, SPH(0.16, 14, 10), glossy(0xfff0a0, 0.2, 0.6, { emissive: new THREE.Color(0xffd060), emissiveIntensity: 0.6 }), [0.5, 2.45, 0], { cast: false });
  }
  // ── árvores de pirulito ──
  for (const [x, z, s, c] of [[-14.5, -4.8, 1.3, 0xff6f9a], [14.8, -5.2, 1.2, 0x8fe388], [-16, 3.4, 1.1, 0xffd84d], [16.2, 3.2, 1.2, 0xb48cff], [-6.6, 9.4, 0.9, 0x4fc8ff], [6, 9.6, 1, 0xff6f9a]] as const) {
    const t = group(set, [x, GROUND, z]); t.scale.setScalar(s);
    add(t, cached('lolS', () => new THREE.CylinderGeometry(0.06, 0.06, 2, 8)), MAT.cupWhite, [0, 1, 0]);
    const disc = add(t, cached('lolD', () => new THREE.CylinderGeometry(0.7, 0.7, 0.16, 28)), glossy(c, 0.15, 1), [0, 2.4, 0], { r: [Math.PI / 2, 0, 0] });
    add(t, cached('lolR', () => new THREE.TorusGeometry(0.5, 0.05, 6, 24)), MAT.white, [0, 2.4, 0.09], { cast: false });
    add(t, cached('lolR2', () => new THREE.TorusGeometry(0.28, 0.05, 6, 20)), MAT.white, [0, 2.4, 0.09], { cast: false });
    void disc;
  }
  // ── coreto de biscoito (onde a Madame Centopeia mora) ──
  const cor = group(set, [9.6, DOCK - 0.25, 1.8]);
  add(cor, cached('corBase', () => new THREE.CylinderGeometry(1.2, 1.3, 0.25, 8)), ginger, [0, 0.12, 0]);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; add(cor, cached('corCol', () => new THREE.CylinderGeometry(0.06, 0.06, 1.2, 8)), caneM, [Math.cos(a) * 1.0, 0.85, Math.sin(a) * 1.0]); }
  add(cor, cached('corRoof', () => new THREE.ConeGeometry(1.45, 0.8, 8)), glossy(0xffc8dc, 0.4, 0.6), [0, 1.85, 0]);
  add(cor, SPH(0.12, 12, 10), MAT.cherry, [0, 2.3, 0]);

  // ── plataforma do bolo: uma bandeja de biscoito redonda ──
  const dock = group(set, [-6.0, DOCK - 0.25, 0.05]);
  add(dock, cached('vlDock', () => new THREE.CylinderGeometry(1.95, 2.05, 0.5, 40)), std(0xf0c88a, 0.8, { bumpMap: TEX.noise, bumpScale: 2 }), [0, 0, 0]);
  for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2; add(dock, SPH(0.06, 8, 6), glossy(candyCols[k % 5], 0.3, 0.8), [Math.cos(a) * 1.75, 0.26, Math.sin(a) * 1.75], { cast: false }); }

  // ── o tabuleiro: biscoitos quadrados em xadrez sobre uma bandeja ──
  const W = 9.5, D = 5.5;
  add(board, new RoundedBox(1, 0.05), std(0xd8a868, 0.6), [0, -0.12, 0], { s: [W + 0.3, 0.22, D + 0.3] });
  add(board, new THREE.PlaneGeometry(W + 0.1, D + 0.1), std(0xb8783a, 0.8), [0, -0.005, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  const vanM = std(0xffffff, 0.75, { map: cookieTex(false), bumpMap: TEX.noise, bumpScale: 1 });
  const chocM = std(0xffffff, 0.75, { map: cookieTex(true), bumpMap: TEX.noise, bumpScale: 1 });
  const cookieGeo = cached('cookieT', () => new RoundedBox(1, 0.1));
  const vans = new THREE.InstancedMesh(cookieGeo, vanM, 45), chocs = new THREE.InstancedMesh(cookieGeo, chocM, 45);
  let nv = 0, nc = 0;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) {
    dummy.position.set(colX(c), -0.03, rowZ(r)); dummy.rotation.set(0, 0, 0); dummy.scale.set(0.96, 0.08, 0.96); dummy.updateMatrix();
    if ((r + c) % 2) chocs.setMatrixAt(nc++, dummy.matrix); else vans.setMatrixAt(nv++, dummy.matrix);
  }
  vans.count = nv; chocs.count = nc; vans.receiveShadow = chocs.receiveShadow = true;
  board.add(vans, chocs);
  // granulado e gotinhas de chocolate espalhados
  for (const c of candyCols) { const im = new THREE.InstancedMesh(cached('vlSpr', () => new THREE.CapsuleGeometry(0.01, 0.04, 2, 4)), glossy(c, 0.3, 0.8), 14); for (let i = 0; i < 14; i++) { dummy.position.set(RR(-4.6, 4.6), 0.015, RR(-2.6, 2.6)); dummy.rotation.set(Math.PI / 2, 0, RR(0, 6)); dummy.scale.setScalar(1); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); } im.castShadow = false; board.add(im); }

  // ── bueiros (tampas de biscoito com grade) ──
  const holeGrp = group(board);
  const holeM = std(0x6a3a1a, 0.6);
  const grateM = glossy(0xc8904a, 0.4, 0.5);
  const holes = new Map<string, THREE.Group>();
  const setHoles = (list: [number, number][]) => {
    for (const g of holes.values()) g.removeFromParent();
    holes.clear();
    for (const [r, c] of list) {
      const g = group(holeGrp, [colX(c), 0.012, rowZ(r)]);
      add(g, cached('holeD', () => new THREE.CylinderGeometry(0.42, 0.42, 0.04, 28)), holeM, [0, 0, 0], { cast: false });
      add(g, cached('holeRim', () => new THREE.TorusGeometry(0.42, 0.05, 8, 28)), grateM, [0, 0.02, 0], { r: [Math.PI / 2, 0, 0], cast: false });
      for (let i = -2; i <= 2; i++) add(g, cached('holeBar', () => new RoundedBox(1, 0.2)), grateM, [i * 0.15, 0.03, 0], { s: [0.06, 0.03, 0.72 - Math.abs(i) * 0.12], cast: false });
      const glow = sprite(TEX.glow, new THREE.Color(0.6, 0.3, 0.1), 0.9, 0.25, false); glow.position.y = 0.05; g.add(glow);
      holes.set(r + ',' + c, g);
    }
  };

  // ── passarinhos de suspiro voando ──
  const birds: { g: THREE.Group; r: number; h: number; k: number; w: THREE.Mesh[] }[] = [];
  for (let i = 0; i < 4; i++) {
    const g = group(set);
    add(g, SPH(0.18, 12, 10), MAT.icing, [0, 0, 0], { s: [1.3, 0.9, 0.9], cast: false });
    add(g, cached('birdBeak', () => new THREE.ConeGeometry(0.04, 0.1, 8)), glossy(0xffb84a, 0.4, 0.5), [0.24, 0.02, 0], { r: [0, 0, -Math.PI / 2], cast: false });
    const w = [-1, 1].map((sd) => add(g, cached('birdW', () => new THREE.CircleGeometry(0.16, 10, 0, Math.PI)), new THREE.MeshStandardMaterial({ color: 0xffc8dc, side: THREE.DoubleSide }), [0, 0.06, sd * 0.08], { r: [Math.PI / 2 * sd, 0, 0], cast: false }));
    birds.push({ g, r: RR(12, 20), h: RR(5, 8), k: RR(0, 6), w });
  }
  tickers.push((dt, t) => {
    for (const b of birds) { const a = t * 0.12 + b.k; b.g.position.set(Math.cos(a) * b.r, b.h + Math.sin(t + b.k) * 0.4, Math.sin(a) * b.r * 0.6 - 8); b.g.rotation.y = -a - Math.PI / 2; const f = Math.sin(t * 12 + b.k) * 0.8; b.w[0].rotation.x = -Math.PI / 2 + f; b.w[1].rotation.x = Math.PI / 2 - f; }
    void dt;
  });
  void V3;
  return { set, board, laneY: 0.04, setHoles, holeAt: (r, c) => holes.get(r + ',' + c) ?? null, tick: (dt, t) => { for (const f of tickers) f(dt, t); } };
}
