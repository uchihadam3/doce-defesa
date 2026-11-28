/**
 * Mundo Secreto III · O Banquete Proibido: o salão de festas do Rei Escaravelho.
 * Piso xadrez de mármore, colunas douradas, cortinas roxas, lustres de cristal, mesas compridas com
 * toalha de renda cheias de bolos, taças e candelabros. O tabuleiro é uma mesa giratória redonda
 * de madeira com toalha xadrez; um anel dourado gira e setas avisam para onde a mesa vai rodar.
 */
import * as THREE from 'three';
import { add, cached, canvasTex, glossy, group, SPH, sprite, std, TEX, V3 } from './kit';
import { RoundedBox } from './models';

const GROUND = -0.6;
const DOCK = -0.36;
let s0 = 8181;
const rnd = () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647);
const RR = (a: number, b: number) => a + rnd() * (b - a);

function marbleTex() {
  const t = canvasTex(256, 256, (g, w, h) => {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#f4ecf8' : '#a888b8'; g.fillRect((x * w) / 4, (y * h) / 4, w / 4, h / 4); }
    g.strokeStyle = 'rgba(200,170,220,0.25)'; g.lineWidth = 2;
    for (let i = 0; i < 12; i++) { g.beginPath(); let x = RR(0, w), y = RR(0, h); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += RR(-30, 30); y += RR(-30, 30); g.lineTo(x, y); } g.stroke(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 12);
  return t;
}
function clothTex() {
  const W = 1024, H = Math.round(1024 * 5.5 / 9.5);
  const ux = (x: number) => ((x + 4.75) / 9.5) * W, uz = (z: number) => ((z + 2.75) / 5.5) * H;
  return canvasTex(W, H, (g) => {
    g.fillStyle = '#fff4f8'; g.fillRect(0, 0, W, H);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) {
      const x0 = ux(c - 4.5), y0 = uz(r - 2.5), ww = ux(c - 3.5) - x0, hh = uz(r - 1.5) - y0;
      g.fillStyle = (r + c) % 2 ? '#ffd0e0' : '#fff4f8'; g.fillRect(x0, y0, ww, hh);
      g.strokeStyle = 'rgba(200,120,160,0.35)'; g.lineWidth = 3; g.strokeRect(x0 + 2, y0 + 2, ww - 4, hh - 4);
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(x0 + ww / 2, y0 + hh / 2, 6, 0, 7); g.fill();
    }
  });
}

export interface Banquet { set: THREE.Group; board: THREE.Group; tick: (dt: number, t: number) => void; laneY: number; warn: (dir: number) => void; spin: (dir: number) => void }

export function buildBanquet(): Banquet {
  const set = new THREE.Group();
  const board = new THREE.Group();
  const tickers: ((dt: number, t: number) => void)[] = [];
  const dummy = new THREE.Object3D();

  // ── o salão ──
  add(set, new THREE.CircleGeometry(42, 48), std(0xffffff, 0.35, { map: marbleTex() }), [0, GROUND, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  const wall = add(set, new THREE.CylinderGeometry(30, 30, 22, 48, 1, true), std(0x4a1a5a, 0.9, { side: THREE.BackSide }), [0, GROUND + 11, 0], { cast: false });
  wall.scale.set(1, 1, 0.75);
  // colunas douradas e cortinas
  const gold = glossy(0xffd040, 0.2, 1, { metalness: 0.6 });
  const curtain = std(0x8a2aa8, 0.85, { side: THREE.DoubleSide });
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.95 + i * (Math.PI * 0.9 / 8);
    const x = Math.cos(a) * 26, z = Math.sin(a) * 19;
    add(set, cached('bqCol', () => new THREE.CylinderGeometry(0.6, 0.7, 14, 16)), gold, [x, GROUND + 7, z]);
    const cg = group(set, [x * 0.97, GROUND + 7, z * 0.97]); cg.lookAt(0, GROUND + 7, 0);
    add(cg, cached('bqCurt', () => { const g = new THREE.PlaneGeometry(4, 13, 12, 1); const q = g.attributes.position; for (let k = 0; k < q.count; k++) q.setZ(k, Math.sin(q.getX(k) * 4) * 0.25); g.computeVertexNormals(); return g; }), curtain, [2.6, 0, 0.2], { cast: false });
  }
  // lustres de cristal
  const lustres: THREE.Group[] = [];
  for (const [x, z, h] of [[-8, -6, 6], [0, -9, 7], [8, -6, 6]] as const) {
    const l = group(set, [x, GROUND + h + 3, z]);
    add(l, cached('luChain', () => new THREE.CylinderGeometry(0.03, 0.03, 3, 4)), gold, [0, 1.5, 0], { cast: false });
    add(l, cached('luRing', () => new THREE.TorusGeometry(1.0, 0.06, 8, 28)), gold, [0, 0, 0], { r: [Math.PI / 2, 0, 0], cast: false });
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; add(l, cached('luDrop', () => new THREE.OctahedronGeometry(0.1, 0)), glossy(0xe8f4ff, 0.05, 1, { emissive: new THREE.Color(0x8ab8ff), emissiveIntensity: 0.4 }), [Math.cos(a) * 1.0, -0.25, Math.sin(a) * 1.0], { s: [1, 1.8, 1], cast: false }); }
    const gl = sprite(TEX.glow, new THREE.Color(1.8, 1.5, 1.0), 5, 0.4, false); gl.position.y = -0.2; l.add(gl);
    lustres.push(l);
  }
  tickers.push((dt, t) => { lustres.forEach((l, i) => { l.rotation.y = t * 0.1 + i; }); void dt; });
  // mesas do banquete com bolos e taças
  const lace = std(0xffffff, 0.8);
  for (const [x, z, w] of [[-12, -4, 6], [12, -4, 6], [-11, 6, 5], [11, 6, 5]] as const) {
    const tg = group(set, [x, GROUND, z]);
    add(tg, cached('bqTable', () => new RoundedBox(1, 0.06)), lace, [0, 0.9, 0], { s: [w, 0.12, 1.6] });
    add(tg, cached('bqCloth', () => new THREE.BoxGeometry(1, 0.8, 1)), std(0xffd0e0, 0.8), [0, 0.45, 0], { s: [w - 0.1, 1, 1.5] });
    for (let k = 0; k < 3; k++) {
      const cx = -w / 2 + 1 + k * ((w - 2) / 2);
      const cake = group(tg, [cx, 0.96, 0]);
      for (let tier = 0; tier < 3; tier++) add(cake, cached(`bqCake${tier}`, () => new THREE.CylinderGeometry(0.4 - tier * 0.1, 0.4 - tier * 0.1, 0.22, 20)), std([0xfff0f4, 0xffc8dc, 0xc8e8ff][k], 0.7), [0, 0.11 + tier * 0.22, 0]);
      add(cake, SPH(0.06, 10, 8), glossy(0xe8203a, 0.2, 0.9), [0, 0.72, 0]);
      add(tg, cached('bqGlass', () => new THREE.CylinderGeometry(0.08, 0.04, 0.3, 10)), glossy(0xe8f4ff, 0.05, 1, { transparent: true, opacity: 0.6 }), [cx + 0.6, 1.11, 0.4], { cast: false });
    }
    const cand = group(tg, [0, 0.96, -0.4]);
    add(cand, cached('bqCand', () => new THREE.CylinderGeometry(0.05, 0.12, 0.7, 10)), gold, [0, 0.35, 0]);
    for (const dx of [-0.25, 0, 0.25]) { add(cand, cached('bqCandle', () => new THREE.CylinderGeometry(0.04, 0.04, 0.25, 8)), std(0xfff4e0, 0.6), [dx, 0.8, 0]); const fl = sprite(TEX.glow, new THREE.Color(2.4, 1.6, 0.6), 0.35, 0.8); fl.position.set(dx, 0.98, 0); cand.add(fl); }
  }

  // ── plataforma do bolo: uma bandeja de prata ──
  const dock = group(set, [-6.0, DOCK - 0.25, 0.05]);
  add(dock, cached('bqDock', () => new THREE.CylinderGeometry(1.95, 2.05, 0.5, 40)), glossy(0xd8d8e0, 0.2, 1, { metalness: 0.6 }), [0, 0, 0]);
  add(dock, cached('bqDockR', () => new THREE.TorusGeometry(2.0, 0.08, 8, 40)), gold, [0, 0.25, 0], { r: [Math.PI / 2, 0, 0], cast: false });

  // ── a mesa giratória (tabuleiro) ──
  const W = 9.5, D = 5.5;
  add(board, new RoundedBox(1, 0.05), std(0x7a3a1a, 0.6, { bumpMap: TEX.noise, bumpScale: 1 }), [0, -0.14, 0], { s: [W + 0.4, 0.26, D + 0.4] });
  const top = add(board, new THREE.PlaneGeometry(W, D), std(0xffffff, 0.8, { map: clothTex() }), [0, 0.002, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  top.receiveShadow = true;
  // renda na borda
  const lc = new THREE.InstancedMesh(SPH(0.09, 8, 6), lace, 80);
  let n = 0;
  for (let i = 0; i < 24; i++) for (const z of [-D / 2 - 0.12, D / 2 + 0.12]) { dummy.position.set(-W / 2 + (i + 0.5) * (W / 24), -0.02, z); dummy.scale.set(1, 0.5, 1); dummy.updateMatrix(); lc.setMatrixAt(n++, dummy.matrix); }
  for (let i = 0; i < 14; i++) for (const x of [-W / 2 - 0.12, W / 2 + 0.12]) { dummy.position.set(x, -0.02, -D / 2 + (i + 0.5) * (D / 14)); dummy.updateMatrix(); lc.setMatrixAt(n++, dummy.matrix); }
  lc.count = n; lc.castShadow = false; board.add(lc);
  // o anel dourado que gira embaixo da mesa (gira de verdade quando a mesa roda)
  const ring = group(board, [0, -0.3, 0]);
  add(ring, cached('bqRing', () => new THREE.TorusGeometry(3.2, 0.09, 8, 60)), gold, [0, 0, 0], { r: [Math.PI / 2, 0, 0], s: [1.5, 0.9, 1], cast: false });
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; add(ring, SPH(0.08, 8, 6), glossy(0xe8203a, 0.1, 1), [Math.cos(a) * 4.8, 0, Math.sin(a) * 2.9], { cast: false }); }
  // setas que avisam para onde a mesa vai girar (nas duas pontas)
  const arrowM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.6, 0.4), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const arrows: THREE.Mesh[] = [];
  for (const x of [-W / 2 - 0.45, W / 2 + 0.45]) {
    const m = add(board, cached('bqArrow', () => { const sh = new THREE.Shape(); sh.moveTo(-0.18, -0.9); sh.lineTo(0.18, -0.9); sh.lineTo(0.18, 0.4); sh.lineTo(0.38, 0.4); sh.lineTo(0, 0.95); sh.lineTo(-0.38, 0.4); sh.lineTo(-0.18, 0.4); sh.closePath(); return new THREE.ShapeGeometry(sh); }), arrowM, [x, 0.05, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
    arrows.push(m);
  }
  let warnT = 0, spinT = 9, dirNow = 1;
  const warn = (dir: number) => { warnT = 2; dirNow = dir; for (const a of arrows) a.rotation.z = dir > 0 ? Math.PI : 0; };
  const spin = (dir: number) => { spinT = 0; dirNow = dir; warnT = 0; };
  tickers.push((dt, t) => {
    warnT = Math.max(0, warnT - dt);
    arrowM.opacity = warnT > 0 ? 0.5 + Math.sin(t * 14) * 0.4 : Math.max(0, arrowM.opacity - dt * 3);
    for (const a of arrows) a.position.z = warnT > 0 ? (dirNow > 0 ? 1 : -1) * Math.sin(t * 6) * 0.3 : 0;
    spinT += dt;
    ring.rotation.y += dt * (spinT < 0.8 ? dirNow * 5 * Math.sin((spinT / 0.8) * Math.PI) : 0.05);
  });

  // ── confetes dourados flutuando ──
  const NS = 50;
  const motes = new THREE.InstancedMesh(SPH(0.03, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.8, 0.8) }), NS);
  motes.castShadow = false; motes.frustumCulled = false; set.add(motes);
  const pts = Array.from({ length: NS }, () => new V3(RR(-14, 14), RR(0, 7), RR(-9, 9)));
  tickers.push((dt, t) => {
    pts.forEach((p, i) => { dummy.position.set(p.x + Math.sin(t * 0.4 + i) * 0.4, p.y + Math.sin(t * 0.6 + i * 2) * 0.3, p.z + Math.cos(t * 0.3 + i) * 0.4); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(0.6 + Math.sin(t * 3 + i) * 0.4); dummy.updateMatrix(); motes.setMatrixAt(i, dummy.matrix); });
    motes.instanceMatrix.needsUpdate = true; void dt;
  });
  return { set, board, laneY: 0.02, warn, spin, tick: (dt, t) => { for (const f of tickers) f(dt, t); } };
}
