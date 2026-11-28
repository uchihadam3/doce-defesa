/**
 * Mundo Secreto II · Caverna de Rapadura: uma gruta enorme de açúcar mascavo.
 * Estalactites e estalagmites de rapadura, cristais de açúcar cor-de-rosa e azuis que brilham,
 * trilhos de mina com vagonetes cheios de pedras de rapadura, lampiões pendurados e um laguinho
 * de melado lá no fundo. O tabuleiro é um chão de lajotas de pedra.
 */
import * as THREE from 'three';
import { add, cached, canvasTex, glossy, group, SPH, sprite, std, TEX, V3 } from './kit';
import { RoundedBox } from './models';

const GROUND = -0.6;
const DOCK = -0.36;
let s0 = 5151;
const rnd = () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647);
const RR = (a: number, b: number) => a + rnd() * (b - a);

function rockTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8a5a34'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '60,30,12' : '200,140,80'},${RR(0.05, 0.25)})`; g.beginPath(); g.arc(RR(0, w), RR(0, h), RR(1, 6), 0, 7); g.fill(); }
    for (let i = 0; i < 18; i++) { g.strokeStyle = 'rgba(40,20,8,0.3)'; g.lineWidth = 2; g.beginPath(); let x = RR(0, w), y = RR(0, h); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += RR(-24, 24); y += RR(-24, 24); g.lineTo(x, y); } g.stroke(); }
  });
}
function slabTex() {
  const W = 1024, H = Math.round(1024 * 5.5 / 9.5);
  const ux = (x: number) => ((x + 4.75) / 9.5) * W, uz = (z: number) => ((z + 2.75) / 5.5) * H;
  return canvasTex(W, H, (g) => {
    g.fillStyle = '#6a4428'; g.fillRect(0, 0, W, H);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) {
      const x0 = ux(c - 4.5) + 5, y0 = uz(r - 2.5) + 5, ww = ux(c - 3.5) - ux(c - 4.5) - 10, hh = uz(r - 1.5) - uz(r - 2.5) - 10;
      const gr = g.createLinearGradient(x0, y0, x0 + ww, y0 + hh); gr.addColorStop(0, (r + c) % 2 ? '#c8905a' : '#b8804a'); gr.addColorStop(1, (r + c) % 2 ? '#a87040' : '#986034');
      g.fillStyle = gr; g.beginPath(); g.roundRect(x0, y0, ww, hh, 16); g.fill();
      g.strokeStyle = 'rgba(60,30,10,0.4)'; g.lineWidth = 3; g.stroke();
      for (let k = 0; k < 8; k++) { g.fillStyle = 'rgba(255,220,170,0.18)'; g.beginPath(); g.arc(x0 + RR(10, ww - 10), y0 + RR(10, hh - 10), RR(2, 5), 0, 7); g.fill(); }
    }
  });
}

export interface Cave { set: THREE.Group; board: THREE.Group; tick: (dt: number, t: number) => void; laneY: number }

export function buildCave(): Cave {
  const set = new THREE.Group();
  const board = new THREE.Group();
  const tickers: ((dt: number, t: number) => void)[] = [];
  const dummy = new THREE.Object3D();
  const rockM = std(0xffffff, 0.92, { map: rockTex(), bumpMap: TEX.noise, bumpScale: 6 });

  // ── a gruta ──
  const dome = new THREE.Mesh(new THREE.SphereGeometry(40, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), std(0x7a4a2a, 0.95, { map: rockTex(), bumpMap: TEX.noise, bumpScale: 8, side: THREE.BackSide }));
  dome.scale.set(1, 0.42, 0.8); dome.position.y = GROUND - 0.5; set.add(dome);
  add(set, new THREE.CircleGeometry(40, 48), rockM, [0, GROUND, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  // estalactites e estalagmites de rapadura
  const stM = std(0xa8642a, 0.8, { bumpMap: TEX.noise, bumpScale: 3 });
  const stal = new THREE.InstancedMesh(cached('stal', () => new THREE.ConeGeometry(0.6, 3, 7)), stM, 70);
  let n = 0;
  for (let i = 0; i < 40; i++) { const x = RR(-24, 24), z = RR(-16, -5) * (rnd() < 0.25 ? -0.55 : 1); const sc = RR(0.5, 1.8); dummy.position.set(x, 15.5 - sc * 1.5 - Math.abs(x) * 0.12 - Math.abs(z) * 0.1, z); dummy.rotation.set(Math.PI, 0, 0); dummy.scale.set(sc, sc * RR(0.8, 1.6), sc); dummy.updateMatrix(); stal.setMatrixAt(n++, dummy.matrix); }
  for (let i = 0; i < 30; i++) { const a = RR(-Math.PI, 0.2), r = RR(9, 18); const sc = RR(0.4, 1.3); dummy.position.set(Math.cos(a) * r * 1.2, GROUND + sc * 1.4, Math.sin(a) * r * 0.75); dummy.rotation.set(0, 0, RR(-0.1, 0.1)); dummy.scale.set(sc, sc * RR(0.8, 1.5), sc); dummy.updateMatrix(); stal.setMatrixAt(n++, dummy.matrix); }
  stal.count = n; stal.castShadow = false; set.add(stal);
  // cristais de açúcar que brilham
  const crystals: THREE.Mesh[] = [];
  for (const [x, z, c, s] of [[-13, -7, 0xff8ac8, 1.4], [-9, -11, 0x8ac8ff, 1.1], [11, -8, 0xff8ac8, 1.6], [15, -3, 0x8ac8ff, 1.2], [-16, 2, 0xc8a8ff, 1.3], [7, -12, 0xc8a8ff, 1.0], [16, 5, 0xff8ac8, 1.0], [-11, 7, 0x8ac8ff, 1.1]] as const) {
    const cg = group(set, [x, GROUND, z]); cg.scale.setScalar(s);
    for (let k = 0; k < 4; k++) {
      const m = add(cg, cached('xtal5', () => new THREE.OctahedronGeometry(0.4, 0)), glossy(c, 0.1, 1, { emissive: new THREE.Color(c), emissiveIntensity: 0.55, transparent: true, opacity: 0.9 }), [RR(-0.3, 0.3), 0.4 + k * 0.15, RR(-0.3, 0.3)], { s: [0.6, 1.6 + k * 0.3, 0.6], r: [RR(-0.3, 0.3), RR(0, 3), RR(-0.3, 0.3)], cast: false });
      crystals.push(m);
    }
    const gl = sprite(TEX.glow, new THREE.Color(c).multiplyScalar(1.4), 3.2, 0.35, false); gl.position.set(0, 1, 0); cg.add(gl);
  }
  tickers.push((dt, t) => crystals.forEach((m, i) => { ((m.material as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.45 + Math.sin(t * 1.6 + i) * 0.2); void dt; }));
  // trilhos de mina com vagonetes
  const railM = glossy(0x8a8a90, 0.35, 0.9, { metalness: 0.6 });
  const woodM = std(0x8a5a2a, 0.85);
  for (const [z, x0, x1] of [[-7.5, -20, 20], [6.6, -18, 18]] as const) {
    for (const dz of [-0.35, 0.35]) add(set, cached('rail', () => new THREE.BoxGeometry(1, 0.06, 0.06)), railM, [(x0 + x1) / 2, GROUND + 0.1, z + dz], { s: [x1 - x0, 1, 1], cast: false });
    for (let x = x0; x <= x1; x += 0.9) add(set, cached('sleeper', () => new THREE.BoxGeometry(0.2, 0.06, 1.0)), woodM, [x, GROUND + 0.04, z], { cast: false });
  }
  const carts: THREE.Group[] = [];
  for (const [x, z] of [[-12, -7.5], [9, -7.5], [13, 6.6]] as const) {
    const cg = group(set, [x, GROUND + 0.1, z]);
    add(cg, cached('cart', () => new RoundedBox(1, 0.06)), glossy(0x6a6a74, 0.35, 0.9, { metalness: 0.5 }), [0, 0.5, 0], { s: [1.4, 0.7, 0.9] });
    for (const dx of [-0.45, 0.45]) for (const dz of [-0.4, 0.4]) add(cg, cached('cartW', () => new THREE.CylinderGeometry(0.16, 0.16, 0.08, 12)), railM, [dx, 0.16, dz], { r: [Math.PI / 2, 0, 0] });
    for (let k = 0; k < 6; k++) add(cg, cached('cartRock', () => new THREE.DodecahedronGeometry(0.22, 0)), stM, [RR(-0.4, 0.4), 0.9 + RR(0, 0.15), RR(-0.25, 0.25)], { r: [RR(0, 3), RR(0, 3), 0] });
    carts.push(cg);
  }
  tickers.push((dt, t) => { const c = carts[0]; c.position.x = -12 + Math.sin(t * 0.15) * 6; void dt; });
  // lampiões pendurados
  const lampM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.6, 0.6) });
  const lamps: THREE.Group[] = [];
  for (const [x, z, h] of [[-8, -5, 4.2], [-2, -8, 5], [5, -8, 5], [10, -5, 4.2], [-13, 2, 4.4], [13, 2, 4.4]] as const) {
    const l = group(set, [x, GROUND + h + 1.4, z]);
    add(l, cached('lpCord', () => new THREE.CylinderGeometry(0.02, 0.02, 1.4, 4)), woodM, [0, 0.7, 0], { cast: false });
    add(l, cached('lpCage', () => new THREE.CylinderGeometry(0.18, 0.22, 0.4, 8, 1, true)), railM, [0, -0.1, 0], { cast: false });
    add(l, SPH(0.13, 12, 10), lampM, [0, -0.1, 0], { cast: false });
    const gl = sprite(TEX.glow, new THREE.Color(1.8, 1.2, 0.5), 3, 0.5); gl.position.y = -0.1; l.add(gl);
    lamps.push(l);
  }
  tickers.push((dt, t) => { lamps.forEach((l, i) => { l.rotation.z = Math.sin(t * 0.9 + i) * 0.06; }); void dt; });
  // laguinho de melado no fundo
  const pool = add(set, cached('melPool', () => new THREE.CircleGeometry(5, 40)), glossy(0x8a4a1a, 0.05, 1, { emissive: new THREE.Color(0x2a1004), emissiveIntensity: 0.4 }), [2, GROUND + 0.02, -12], { r: [-Math.PI / 2, 0, 0], s: [1.6, 1, 1], cast: false });
  tickers.push((dt, t) => { pool.rotation.z = t * 0.02; void dt; });

  // ── plataforma do bolo: uma laje de rapadura ──
  const dock = group(set, [-6.0, DOCK - 0.25, 0.05]);
  add(dock, cached('cvDock', () => new THREE.CylinderGeometry(1.95, 2.05, 0.5, 9)), std(0xa8642a, 0.8, { bumpMap: TEX.noise, bumpScale: 3 }), [0, 0, 0]);
  add(dock, cached('cvDockR', () => new THREE.TorusGeometry(2.0, 0.07, 8, 40)), glossy(0xffd060, 0.25, 0.9, { metalness: 0.5 }), [0, 0.25, 0], { r: [Math.PI / 2, 0, 0], cast: false });

  // ── o chão de lajotas (tabuleiro) ──
  const W = 9.5, D = 5.5;
  add(board, new RoundedBox(1, 0.05), std(0x5a3a20, 0.9, { bumpMap: TEX.noise, bumpScale: 3 }), [0, -0.14, 0], { s: [W + 0.4, 0.26, D + 0.4] });
  const top = add(board, new THREE.PlaneGeometry(W, D), std(0xffffff, 0.85, { map: slabTex(), bumpMap: TEX.noise, bumpScale: 1.5 }), [0, 0.002, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  top.receiveShadow = true;
  const edge = new THREE.InstancedMesh(cached('cvEdge', () => new THREE.DodecahedronGeometry(0.2, 0)), stM, 60);
  n = 0;
  for (let i = 0; i < 18; i++) for (const z of [-D / 2 - 0.14, D / 2 + 0.14]) { dummy.position.set(-W / 2 + (i + 0.5) * (W / 18), 0.02, z); dummy.rotation.set(RR(0, 3), RR(0, 3), 0); dummy.scale.setScalar(RR(0.8, 1.2)); dummy.updateMatrix(); edge.setMatrixAt(n++, dummy.matrix); }
  for (let i = 0; i < 10; i++) for (const x of [-W / 2 - 0.14, W / 2 + 0.14]) { dummy.position.set(x, 0.02, -D / 2 + (i + 0.5) * (D / 10)); dummy.rotation.set(RR(0, 3), RR(0, 3), 0); dummy.updateMatrix(); edge.setMatrixAt(n++, dummy.matrix); }
  edge.count = n; edge.castShadow = false; board.add(edge);

  // ── poeirinha de açúcar no ar ──
  const NS = 50;
  const motes = new THREE.InstancedMesh(SPH(0.03, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.4, 1.0) }), NS);
  motes.castShadow = false; motes.frustumCulled = false; set.add(motes);
  const pts = Array.from({ length: NS }, () => new V3(RR(-14, 14), RR(0, 6), RR(-9, 9)));
  tickers.push((dt, t) => {
    pts.forEach((p, i) => { dummy.position.set(p.x + Math.sin(t * 0.4 + i) * 0.4, p.y + Math.sin(t * 0.6 + i * 2) * 0.3, p.z + Math.cos(t * 0.3 + i) * 0.4); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(0.6 + Math.sin(t * 3 + i) * 0.4); dummy.updateMatrix(); motes.setMatrixAt(i, dummy.matrix); });
    motes.instanceMatrix.needsUpdate = true; void dt;
  });
  return { set, board, laneY: 0.02, tick: (dt, t) => { for (const f of tickers) f(dt, t); } };
}
