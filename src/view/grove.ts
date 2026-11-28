/**
 * Mundo 4 · Bosque de Algodão-Doce, à noite.
 * O tabuleiro é uma nuvem fofa e azulada; em volta, árvores de algodão-doce (rosa, lilás e azul)
 * com troncos de bengala, cogumelos de marshmallow, morros de algodão, um céu fundo cheio de estrelas,
 * a lua grande que se esconde e aparece atrás das nuvens, e vaga-lumes passeando.
 *
 * `setMoon(v)` (0 = escondida, 1 = cheia) acende a lua, o céu e o luar no bosque.
 */
import * as THREE from 'three';
import { add, cached, canvasTex, glossy, group, MAT, SPH, sprite, std, TEX, V3 } from './kit';
import { colX, rowZ } from './stage';

const GROUND = -0.6;
const DOCK = -0.36;
let s0 = 4444;
const rnd = () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647);
const RR = (a: number, b: number) => a + rnd() * (b - a);

function skyTex() {
  return canvasTex(16, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#0a0a2a'); gr.addColorStop(0.3, '#1c1a4a'); gr.addColorStop(0.45, '#3a2a6a'); gr.addColorStop(0.52, '#6a3a7a'); gr.addColorStop(0.6, '#2a1e4a'); gr.addColorStop(1, '#14102a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
function moonTex() {
  return canvasTex(256, 256, (g, w, h) => {
    const gr = g.createRadialGradient(w * 0.45, h * 0.42, 10, w / 2, h / 2, w / 2);
    gr.addColorStop(0, '#fffbe8'); gr.addColorStop(0.7, '#f6ecc8'); gr.addColorStop(1, '#e8d8a8');
    g.fillStyle = gr; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 2, 0, 7); g.fill();
    for (const [x, y, r] of [[90, 100, 18], [160, 150, 26], [120, 180, 12], [170, 80, 10], [70, 160, 9]]) { g.fillStyle = 'rgba(200,180,130,0.35)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    // rostinho sonolento da lua
    g.strokeStyle = 'rgba(150,120,70,0.7)'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.arc(98, 120, 12, 0.2, Math.PI - 0.2); g.stroke();
    g.beginPath(); g.arc(158, 120, 12, 0.2, Math.PI - 0.2); g.stroke();
    g.beginPath(); g.arc(128, 160, 14, 0.3, Math.PI - 0.3); g.stroke();
    g.fillStyle = 'rgba(255,150,170,0.45)'; g.beginPath(); g.ellipse(80, 145, 14, 8, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(176, 145, 14, 8, 0, 0, 7); g.fill();
  });
}
/** a nuvem-tabuleiro vista de cima: tons de azul e lilás, casas marcadas por estrelinhas */
function cloudTex() {
  const W = 1024, H = Math.round(1024 * 5.5 / 9.5);
  const ux = (x: number) => ((x + 4.75) / 9.5) * W, uz = (z: number) => ((z + 2.75) / 5.5) * H;
  return canvasTex(W, H, (g) => {
    const base = g.createLinearGradient(0, 0, W, H); base.addColorStop(0, '#c8c0f0'); base.addColorStop(0.5, '#d8d0f8'); base.addColorStop(1, '#b8b8ec');
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) { const x = RR(0, W), y = RR(0, H), r = RR(10, 50); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(255,255,255,${RR(0.15, 0.4)})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    // casas alternadas bem de leve
    for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) if ((r + c) % 2 === 0) { g.fillStyle = 'rgba(120,100,200,0.1)'; g.fillRect(ux(c - 4.5), uz(r - 2.5), ux(c - 3.5) - ux(c - 4.5), uz(r - 1.5) - uz(r - 2.5)); }
    // estrelinhas nos cantos das casas
    g.fillStyle = 'rgba(255,240,180,0.9)';
    for (let r = 0; r <= 5; r++) for (let c = 0; c <= 9; c++) { const x = ux(c - 4.5), y = uz(r - 2.5); g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k / 10) * Math.PI * 2, rr = k % 2 ? 2.4 : 6; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); }
    // linhas pontilhadas entre as casas
    g.fillStyle = 'rgba(110,90,190,0.35)';
    for (let c = 1; c < 9; c++) for (let y = uz(-2.5); y < uz(2.5); y += 9) g.fillRect(ux(c - 4.5) - 1, y, 2, 4);
    for (let r = 1; r < 5; r++) for (let x = ux(-4.5); x < ux(4.5); x += 9) g.fillRect(x, uz(r - 2.5) - 1, 4, 2);
  });
}

export interface Grove { set: THREE.Group; board: THREE.Group; tick: (dt: number, t: number) => void; laneY: number; setMoon: (v: number) => void }

export function buildGrove(): Grove {
  const set = new THREE.Group();
  const board = new THREE.Group();
  const tickers: ((dt: number, t: number) => void)[] = [];
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  let moonV = 0;

  // ── céu, estrelas e lua ──
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, fog: false, depthWrite: false, color: new THREE.Color(0.75, 0.75, 0.85) });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(95, 32, 16), skyMat);
  sky.renderOrder = -10;
  set.add(sky);
  const NST = 260;
  const stars = new THREE.InstancedMesh(SPH(0.18, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.5, 1.2), fog: false }), NST);
  const starPos: THREE.Vector3[] = [];
  for (let i = 0; i < NST; i++) { const a = RR(0, Math.PI * 2), e = RR(0.12, 1.25); const p = new V3(Math.cos(a) * Math.cos(e) * 88, Math.sin(e) * 88, Math.sin(a) * Math.cos(e) * 88); starPos.push(p); }
  stars.frustumCulled = false; set.add(stars);
  tickers.push((_dt, t) => { starPos.forEach((p, i) => { dummy.position.copy(p); dummy.scale.setScalar(0.5 + Math.abs(Math.sin(t * (0.6 + (i % 7) * 0.2) + i)) * 0.9); dummy.updateMatrix(); stars.setMatrixAt(i, dummy.matrix); }); stars.instanceMatrix.needsUpdate = true; });
  const moon = new THREE.Mesh(new THREE.CircleGeometry(7, 48), new THREE.MeshBasicMaterial({ map: moonTex(), transparent: true, fog: false, depthWrite: false }));
  moon.position.set(-30, 30, -70); moon.lookAt(0, 0, 0);
  set.add(moon);
  const moonGlow = sprite(TEX.glow, new THREE.Color(1.2, 1.1, 0.8), 40, 0.5); moonGlow.position.copy(moon.position).multiplyScalar(1.01); (moonGlow.material as THREE.SpriteMaterial).fog = false; set.add(moonGlow);
  // nuvens que passam na frente da lua
  const cloudM = new THREE.MeshStandardMaterial({ color: 0x4a3a7a, roughness: 1, emissive: new THREE.Color(0x2a1a4a), emissiveIntensity: 0.6, fog: false, transparent: true, opacity: 0.95 });
  const moonClouds: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const c = group(set, [-30, 30 + (i - 1) * 3, -66 + i]);
    for (let k = 0; k < 6; k++) add(c, SPH(1, 14, 10), cloudM, [k * 2.6 - 6.5, RR(-0.8, 1.2), RR(-1, 1)], { s: [RR(2.6, 4), RR(1.6, 2.6), 2], cast: false, recv: false });
    c.lookAt(0, 0, 0);
    moonClouds.push(c);
  }

  // ── chão: morros de algodão-doce ──
  const hillCols = [0x8a6ac8, 0x6a5aa8, 0xa87ac8, 0x5a4a98];
  for (const [x, z, r, h] of [[-46, -50, 24, 8], [-10, -60, 30, 10], [30, -52, 26, 8], [60, -14, 24, 7], [52, 34, 22, 6], [-58, 18, 26, 8], [-16, 54, 24, 6]] as const) add(set, SPH(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), std(hillCols[Math.floor(RR(0, 4))], 1, { bumpMap: TEX.noise, bumpScale: 2 }), [x, GROUND - 0.6, z], { s: [r, h, r * 0.7], cast: false });
  add(set, new THREE.CircleGeometry(80, 48), std(0x3a2e6a, 1, { bumpMap: TEX.noise, bumpScale: 3 }), [0, GROUND, 0], { r: [-Math.PI / 2, 0, 0], cast: false });

  // ── árvores de algodão-doce com tronco de bengala ──
  const puffCols = [0xff9ac8, 0xc8a0ff, 0x9ad0ff, 0xffb8e0];
  const caneM = glossy(0xffffff, 0.25, 1, { map: canvasTex(32, 256, (g, w, h) => { g.fillStyle = '#fff6f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8508a'; for (let i = -2; i < 12; i++) { g.beginPath(); g.moveTo(0, i * 24); g.lineTo(w, i * 24 + 18); g.lineTo(w, i * 24 + 30); g.lineTo(0, i * 24 + 12); g.fill(); } }) });
  const treeSpots: [number, number, number][] = [[-9.5, -6.5, 1.3], [-4, -8, 1.6], [2.5, -7.6, 1.4], [8.5, -6.8, 1.7], [12.5, -2, 1.3], [-13, -1, 1.5], [-12.5, 5.5, 1.2], [11.5, 6, 1.3], [-6, 8.5, 1.1], [5, 8.8, 1.0], [16, -9, 2], [-18, -9, 2.2], [20, 2, 1.8], [-20, 3, 1.8]];
  const puffs: { m: THREE.Mesh; k: number; s: number }[] = [];
  for (const [x, z, s] of treeSpots) {
    const tg = group(set, [x, GROUND, z]);
    tg.scale.setScalar(s);
    add(tg, cached('gTrunk', () => new THREE.CylinderGeometry(0.12, 0.16, 2.6, 10)), caneM, [0, 1.3, 0]);
    const c = puffCols[Math.floor(RR(0, puffCols.length))];
    const pm = new THREE.MeshStandardMaterial({ color: c, roughness: 1, emissive: new THREE.Color(c), emissiveIntensity: 0.28 });
    for (let k = 0; k < 7; k++) { const m = add(tg, SPH(1, 16, 12), pm, [RR(-0.8, 0.8), 2.8 + RR(-0.3, 0.7), RR(-0.6, 0.6)], { s: [0.75, 0.7, 0.75] }); m.scale.multiplyScalar(RR(0.8, 1.25)); puffs.push({ m, k: RR(0, 6), s: m.scale.x }); }
  }
  tickers.push((_dt, t) => { for (const p of puffs) p.m.scale.setScalar(p.s * (1 + Math.sin(t * 0.8 + p.k) * 0.03)); });

  // ── cogumelos de marshmallow brilhando ──
  const capM = [glossy(0xff8ab8, 0.4, 0.5, { emissive: new THREE.Color(0xff5a9a), emissiveIntensity: 0.45 }), glossy(0x9ad0ff, 0.4, 0.5, { emissive: new THREE.Color(0x4a9aff), emissiveIntensity: 0.45 })];
  for (const [x, z, s] of [[-7.6, 3.8, 1], [-8.4, 3.2, 0.7], [6.8, 4.2, 0.9], [7.6, 3.6, 0.6], [-6.8, -4.4, 0.8], [6.4, -4.6, 1.1], [9.6, 0.6, 0.8], [-9.6, -2, 0.9]] as const) {
    const g = group(set, [x, DOCK - 0.05, z]); g.scale.setScalar(s);
    add(g, cached('mStem', () => new THREE.CylinderGeometry(0.12, 0.16, 0.5, 12)), std(0xfff6f0, 0.8), [0, 0.25, 0]);
    add(g, SPH(0.4, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), capM[Math.floor(RR(0, 2))], [0, 0.48, 0], { s: [1, 0.7, 1] });
    for (let k = 0; k < 4; k++) add(g, SPH(0.05, 8, 6), MAT.white, [Math.cos(k * 1.6) * 0.24, 0.6 + (k % 2) * 0.06, Math.sin(k * 1.6) * 0.24], { cast: false });
  }

  // ── a nuvem do bolo (à esquerda) ──
  const cloudSoft = new THREE.MeshStandardMaterial({ color: 0xd8d0f4, roughness: 1, emissive: new THREE.Color(0x3a2a6a), emissiveIntensity: 0.35 });
  const cakeCloud = group(set, [-6.0, DOCK - 0.22, 0.05]);
  for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; add(cakeCloud, SPH(1, 16, 12), cloudSoft, [Math.cos(a) * 1.8, RR(-0.05, 0.1), Math.sin(a) * 1.7], { s: [0.7, 0.42, 0.7] }); }
  add(cakeCloud, cached('ccTop', () => new THREE.CylinderGeometry(1.95, 1.8, 0.4, 40)), cloudSoft, [0, 0, 0]);

  // ── a nuvem-tabuleiro ──
  const W = 9.5, D = 5.5;
  const top = add(board, new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: cloudTex(), roughness: 1, emissive: new THREE.Color(0x2a2050), emissiveIntensity: 0.35 }), [0, 0.002, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  top.receiveShadow = true;
  add(board, new THREE.BoxGeometry(W, 0.4, D), cloudSoft, [0, -0.2, 0], { cast: false });
  // bordas fofas (bolinhas de nuvem em volta)
  const NB = 64;
  const rim = new THREE.InstancedMesh(SPH(1, 14, 10), cloudSoft, NB);
  let n = 0;
  for (let i = 0; i < 18; i++) for (const z of [-D / 2, D / 2]) { dummy.position.set(-W / 2 + (i + 0.5) * (W / 18), -0.12, z + Math.sign(z) * 0.08); dummy.scale.set(0.42, 0.3, 0.32); dummy.updateMatrix(); rim.setMatrixAt(n++, dummy.matrix); }
  for (let i = 0; i < 11; i++) for (const x of [-W / 2, W / 2]) { dummy.position.set(x + Math.sign(x) * 0.08, -0.12, -D / 2 + (i + 0.5) * (D / 11)); dummy.scale.set(0.32, 0.3, 0.42); dummy.updateMatrix(); rim.setMatrixAt(n++, dummy.matrix); }
  rim.count = n; rim.castShadow = false; board.add(rim);
  // gotinhas de orvalho brilhando na nuvem
  const dew = new THREE.InstancedMesh(SPH(0.02, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.3, 1.6) }), 90);
  for (let i = 0; i < 90; i++) { dummy.position.set(RR(-4.6, 4.6), 0.01, RR(-2.6, 2.6)); dummy.scale.setScalar(RR(0.5, 1.2)); dummy.updateMatrix(); dew.setMatrixAt(i, dummy.matrix); }
  dew.castShadow = false; board.add(dew);

  // ── vaga-lumes ──
  const NF = 40;
  const flies = new THREE.InstancedMesh(SPH(0.03, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.4, 0.8) }), NF);
  flies.frustumCulled = false; flies.castShadow = false; set.add(flies);
  const fly = Array.from({ length: NF }, () => ({ c: new V3(RR(-12, 12), RR(0.2, 2.4), RR(-7, 7)), k: RR(0, 50), sp: RR(0.3, 0.7) }));
  for (const f of fly) if (Math.abs(f.c.x) < 5 && Math.abs(f.c.z) < 3.2) f.c.z = Math.sign(f.c.z || 1) * RR(3.4, 7);
  tickers.push((_dt, t) => {
    fly.forEach((f, i) => {
      const tt = t * f.sp + f.k;
      dummy.position.set(f.c.x + Math.sin(tt * 1.3) * 1.2, f.c.y + Math.sin(tt * 2.1) * 0.3, f.c.z + Math.cos(tt * 0.9) * 0.9);
      dummy.scale.setScalar(Math.max(0.05, Math.sin(t * 2.4 + i * 1.7)) * 1.2);
      dummy.updateMatrix(); flies.setMatrixAt(i, dummy.matrix);
    });
    flies.instanceMatrix.needsUpdate = true;
  });

  // ── a lua sai e se esconde ──
  tickers.push((dt) => {
    for (const [i, c] of moonClouds.entries()) { const want = moonV > 0.5 ? (i - 1) * 6 + 18 : (i - 1) * 4; c.position.x += (-30 + want - c.position.x) * Math.min(1, dt * 1.5); }
    (moon.material as THREE.MeshBasicMaterial).color.setScalar(0.55 + moonV * 0.75);
    moonGlow.material.opacity = 0.2 + moonV * 0.6;
    skyMat.color.setRGB(0.7 + moonV * 0.35, 0.7 + moonV * 0.35, 0.82 + moonV * 0.3);
  });
  void col; void colX; void rowZ;

  return { set, board, laneY: 0.02, setMoon: (v) => { moonV = v; }, tick: (dt, t) => { for (const f of tickers) f(dt, t); } };
}
