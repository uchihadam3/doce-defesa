/**
 * Mundo 6 · Vulcão de Caramelo: fim de tarde alaranjado ao pé de um vulcão que borbulha caramelo.
 * O tabuleiro é uma laje de caramelo duro (âmbar, brilhante, com rachaduras que brilham),
 * cercada por uma borda de pé de moleque. Em volta: rios de caramelo quente que brilham, rochas
 * de chocolate, cogumelos de marshmallow tostado, fumacinha e faíscas subindo.
 */
import * as THREE from 'three';
import { add, cached, canvasTex, glossy, group, MAT, SPH, sprite, std, TEX, V3 } from './kit';
import { RoundedBox } from './models';

const GROUND = -0.6;
const DOCK = -0.36;
let s0 = 6666;
const rnd = () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647);
const RR = (a: number, b: number) => a + rnd() * (b - a);

function skyTex() {
  return canvasTex(16, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#5a2a5a'); gr.addColorStop(0.28, '#c8505a'); gr.addColorStop(0.44, '#ff9a4a'); gr.addColorStop(0.54, '#ffd08a'); gr.addColorStop(1, '#6a3a2a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
/** a laje de caramelo vista de cima: âmbar com rachaduras e bolhinhas */
function slabTex() {
  const W = 1024, H = Math.round(1024 * 5.5 / 9.5);
  const ux = (x: number) => ((x + 4.75) / 9.5) * W, uz = (z: number) => ((z + 2.75) / 5.5) * H;
  return canvasTex(W, H, (g) => {
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#e8962a'); gr.addColorStop(0.5, '#f0a83a'); gr.addColorStop(1, '#d8841e');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // faixas levemente diferentes
    for (let r = 0; r < 5; r++) { g.fillStyle = r % 2 ? 'rgba(255,220,140,0.16)' : 'rgba(120,50,0,0.08)'; g.fillRect(0, uz(r - 2.5), W, uz(r - 1.5) - uz(r - 2.5)); }
    // brilho de açúcar queimado
    for (let i = 0; i < 900; i++) { const x = RR(0, W), y = RR(0, H); g.fillStyle = `rgba(255,240,190,${RR(0.04, 0.2)})`; g.beginPath(); g.ellipse(x, y, RR(4, 16), RR(1, 4), RR(0, 3), 0, 7); g.fill(); }
    for (let i = 0; i < 300; i++) { const x = RR(0, W), y = RR(0, H); g.fillStyle = `rgba(110,40,0,${RR(0.05, 0.15)})`; g.beginPath(); g.arc(x, y, RR(2, 6), 0, 7); g.fill(); }
    // bolhinhas
    for (let i = 0; i < 70; i++) { const x = RR(0, W), y = RR(0, H), r = RR(3, 8); g.strokeStyle = 'rgba(255,240,200,0.5)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
    // rachaduras
    g.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      let x = RR(0, W), y = RR(0, H);
      g.strokeStyle = 'rgba(120,40,0,0.45)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 5; k++) { x += RR(-40, 40); y += RR(-25, 25); g.lineTo(x, y); }
      g.stroke();
    }
    // divisões das casas
    g.strokeStyle = 'rgba(110,40,0,0.32)'; g.lineWidth = 3;
    for (let c = 1; c < 9; c++) { g.beginPath(); g.moveTo(ux(c - 4.5), 0); g.lineTo(ux(c - 4.5), H); g.stroke(); }
    for (let r = 1; r < 5; r++) { g.beginPath(); g.moveTo(0, uz(r - 2.5)); g.lineTo(W, uz(r - 2.5)); g.stroke(); }
  });
}
const lavaTex = () => {
  const t = canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#ff9a2a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,${Math.floor(RR(200, 250))},${Math.floor(RR(90, 160))},${RR(0.3, 0.8)})`; g.beginPath(); g.ellipse(RR(0, w), RR(0, h), RR(6, 26), RR(2, 6), 0, 0, 7); g.fill(); }
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(160,50,0,0.35)'; g.beginPath(); g.ellipse(RR(0, w), RR(0, h), RR(8, 20), RR(2, 4), 0, 0, 7); g.fill(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

export interface Volcano { set: THREE.Group; board: THREE.Group; tick: (dt: number, t: number) => void; laneY: number; vent: THREE.Vector3; puff: (k: number) => void }

export function buildVolcano(): Volcano {
  const set = new THREE.Group();
  const board = new THREE.Group();
  const tickers: ((dt: number, t: number) => void)[] = [];
  const dummy = new THREE.Object3D();

  // ── céu de fim de tarde ──
  const sky = new THREE.Mesh(new THREE.SphereGeometry(95, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex(), side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -10; set.add(sky);
  const sunG = sprite(TEX.glow, new THREE.Color(1.8, 1.0, 0.5), 34, 0.7); sunG.position.set(-50, 12, -60); (sunG.material as THREE.SpriteMaterial).fog = false; set.add(sunG);

  // ── o vulcão de caramelo lá no fundo ──
  const vx = 10, vz = -42;
  const V = group(set, [vx, GROUND - 1, vz]);
  const rockM = std(0x6a3a22, 0.85, { bumpMap: TEX.noise, bumpScale: 4 });
  add(V, cached('volCone', () => { const g = new THREE.CylinderGeometry(5, 22, 20, 40, 6, true); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const k = 1 + Math.sin(q.getX(i) * 0.7 + q.getZ(i) * 0.5) * 0.04; q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); } g.computeVertexNormals(); return g; }), rockM, [0, 10, 0], { cast: false });
  add(V, cached('volCap', () => new THREE.CircleGeometry(5, 32)), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.2, 0.35) }), [0, 19.9, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  const lavaM = new THREE.MeshBasicMaterial({ map: lavaTex(), color: new THREE.Color(1.6, 1.0, 0.5) });
  // escorridos de caramelo descendo pelo vulcão
  for (let k = 0; k < 7; k++) {
    const a = -0.9 + k * 0.32;
    const pts = Array.from({ length: 8 }, (_, i) => { const u = i / 7, r = 5 + u * 16.5; return new V3(Math.sin(a + Math.sin(u * 4 + k) * 0.05) * r, 20 - u * 20, Math.cos(a) * r); });
    add(V, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.7 - k * 0.04, 6), lavaM, [0, 0, 0], { cast: false });
  }
  const crater = sprite(TEX.glow, new THREE.Color(2.0, 1.0, 0.3), 22, 0.85); crater.position.set(0, 21, 0); (crater.material as THREE.SpriteMaterial).fog = false; V.add(crater);
  // fumaça saindo do vulcão
  const smoke: THREE.Sprite[] = [];
  for (let i = 0; i < 10; i++) { const s = sprite(TEX.glow, new THREE.Color(0.5, 0.35, 0.35), 10, 0.4, false); (s.material as THREE.SpriteMaterial).fog = false; s.userData.k = i / 10; V.add(s); smoke.push(s); }
  let puffK = 0;
  tickers.push((dt) => {
    puffK = Math.max(0, puffK - dt * 0.6);
    for (const s of smoke) { const u = ((s.userData.k as number) + performance.now() * 0.00004) % 1; s.position.set(Math.sin(u * 6) * 3 + u * 8, 22 + u * 26, Math.cos(u * 5) * 2); s.scale.setScalar(8 + u * 18 + puffK * 10); s.material.opacity = Math.sin(u * Math.PI) * (0.35 + puffK * 0.3); }
    crater.material.opacity = 0.75 + Math.sin(performance.now() * 0.003) * 0.1 + puffK * 0.4;
  });

  // ── montanhas de chocolate e rios de caramelo ──
  for (const [x, z, s] of [[-40, -50, 12], [-18, -60, 10], [34, -50, 11], [56, -30, 9], [-58, -10, 10], [62, 6, 8]] as const) {
    add(set, cached('chMtn', () => new THREE.ConeGeometry(1, 1.4, 9)), std(0x5a2e1a, 0.8, { bumpMap: TEX.noise, bumpScale: 3 }), [x, GROUND + s * 0.6, z], { s: [s, s, s], r: [0, RR(0, 3), 0], cast: false });
  }
  add(set, new THREE.CircleGeometry(80, 48), std(0x8a4a26, 0.95, { bumpMap: TEX.noise, bumpScale: 3 }), [0, GROUND, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  const riverT = lavaTex(); riverT.repeat.set(6, 1);
  const riverM = new THREE.MeshBasicMaterial({ map: riverT, color: new THREE.Color(1.5, 0.95, 0.45) });
  for (const [pts, w] of [
    [[[-30, -30], [-16, -14], [-12, -6], [-14, 4], [-24, 14]], 1.4],
    [[[30, -28], [18, -12], [14, -5.5], [20, 6], [32, 14]], 1.6],
  ] as [[number, number][], number][]) {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new V3(x, GROUND + 0.02, z)));
    const geo = new THREE.TubeGeometry(curve, 60, w, 6, false); geo.scale(1, 0.05, 1);
    add(set, geo, riverM, [0, 0, 0], { cast: false });
  }
  tickers.push((dt) => { riverT.offset.x -= dt * 0.08; lavaM.map!.offset.y += dt * 0.05; });
  // brilho dos rios
  for (const [x, z] of [[-13, -2], [15, -2], [-15, 8], [18, 4]] as const) { const g = sprite(TEX.glow, new THREE.Color(1.6, 0.8, 0.3), 6, 0.45); g.position.set(x, GROUND + 0.5, z); set.add(g); }

  // ── rochas de chocolate, cogumelos de marshmallow tostado, pedras de pé de moleque ──
  const chocRock = std(0x4a2414, 0.6, { bumpMap: TEX.noise, bumpScale: 3 });
  for (const [x, z, s] of [[-9.6, -6.4, 1.3], [-4.4, -8.4, 1.6], [3.4, -7.6, 1.2], [9.2, -6.2, 1.5], [12.4, -1.8, 1.1], [-12.6, -1.2, 1.3], [-11.8, 5.4, 1.1], [11.4, 6.0, 1.2], [-6.4, 8.4, 1], [5.6, 8.6, 1]] as const) {
    const r = group(set, [x, GROUND, z]);
    add(r, cached('rockD', () => new THREE.DodecahedronGeometry(1, 0)), chocRock, [0, 0.4 * s, 0], { s: [s, s * 0.8, s], r: [RR(0, 3), RR(0, 3), RR(0, 3)] });
    add(r, cached('rockD', () => new THREE.DodecahedronGeometry(1, 0)), chocRock, [0.8 * s, 0.2 * s, 0.3 * s], { s: [s * 0.5, s * 0.45, s * 0.5], r: [RR(0, 3), RR(0, 3), 0] });
  }
  const marshTop = std(0xd8a060, 0.7, { bumpMap: TEX.noise, bumpScale: 2 }), marshStem = std(0xfff4ea, 0.8);
  for (const [x, z, s] of [[-7.8, 3.8, 1], [7.6, 4.4, 1.1], [-8.2, -4.4, 0.9], [8.4, -3.6, 0.9], [-13, 9, 1.4], [14, 9, 1.3]] as const) {
    const m = group(set, [x, DOCK - 0.05, z]); m.scale.setScalar(s);
    add(m, cached('msStem', () => new THREE.CylinderGeometry(0.12, 0.16, 0.5, 14)), marshStem, [0, 0.25, 0]);
    add(m, cached('msCap', () => new RoundedBox(0.6, 0.18)), marshTop, [0, 0.62, 0], { s: [1, 0.55, 1] });
    add(m, SPH(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.12, 0.06) }), [0.12, 0.74, 0.12], { cast: false });
  }
  // pedrinhas de pé de moleque espalhadas
  const nutM = glossy(0xd8a45a, 0.4, 0.6, { bumpMap: TEX.noise, bumpScale: 2 });
  const nuts = new THREE.InstancedMesh(cached('nutStone', () => new THREE.DodecahedronGeometry(0.18, 0)), nutM, 40);
  for (let i = 0; i < 40; i++) { const a = RR(0, Math.PI * 2), r = RR(6.5, 14); dummy.position.set(Math.cos(a) * r, GROUND + 0.05, Math.sin(a) * r * 0.8); dummy.rotation.set(RR(0, 3), RR(0, 3), RR(0, 3)); dummy.scale.setScalar(RR(0.6, 1.6)); dummy.updateMatrix(); nuts.setMatrixAt(i, dummy.matrix); }
  set.add(nuts);

  // ── plataforma do bolo: uma bolacha maria grande ──
  const dock = group(set, [-6.0, DOCK - 0.25, 0.05]);
  add(dock, cached('vDock', () => new THREE.CylinderGeometry(1.95, 2.05, 0.5, 40)), std(0xe8b870, 0.8, { bumpMap: TEX.noise, bumpScale: 2 }), [0, 0, 0]);
  for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; add(dock, SPH(0.06, 8, 6), std(0xc8904a, 0.8), [Math.cos(a) * 1.6, 0.26, Math.sin(a) * 1.6], { cast: false }); }

  // ── a laje de caramelo (o tabuleiro) ──
  const W = 9.5, D = 5.5;
  const top = add(board, new THREE.PlaneGeometry(W, D), glossy(0xffffff, 0.22, 0.9, { map: slabTex(), emissive: new THREE.Color(0x5a2400), emissiveIntensity: 0.2 }), [0, 0.002, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  top.receiveShadow = true;
  add(board, new RoundedBox(1, 0.04), glossy(0xc8741a, 0.3, 0.8), [0, -0.1, 0], { s: [W + 0.05, 0.2, D + 0.05] });
  // borda de pé de moleque (amendoins no caramelo)
  const brittle = glossy(0xd89a4a, 0.35, 0.7, { bumpMap: TEX.noise, bumpScale: 2 });
  add(board, new RoundedBox(1, 0.05), brittle, [0, -0.28, 0], { s: [W + 0.4, 0.22, D + 0.4] });
  const pn = new THREE.InstancedMesh(cached('peanut', () => new THREE.CapsuleGeometry(0.05, 0.06, 4, 8)), std(0xe8c890, 0.7), 120);
  let n = 0;
  for (let i = 0; i < 30; i++) for (const z of [-D / 2 - 0.2, D / 2 + 0.2]) { dummy.position.set(-W / 2 + (i + 0.5) * (W / 30), -0.2, z); dummy.rotation.set(RR(0, 3), RR(0, 3), RR(0, 3)); dummy.scale.setScalar(1); dummy.updateMatrix(); pn.setMatrixAt(n++, dummy.matrix); }
  for (let i = 0; i < 18; i++) for (const x of [-W / 2 - 0.2, W / 2 + 0.2]) { dummy.position.set(x, -0.2, -D / 2 + (i + 0.5) * (D / 18)); dummy.rotation.set(RR(0, 3), RR(0, 3), RR(0, 3)); dummy.updateMatrix(); pn.setMatrixAt(n++, dummy.matrix); }
  pn.count = n; pn.castShadow = false; board.add(pn);
  // escorridos de caramelo pela borda
  const drip = new THREE.InstancedMesh(cached('vDrip', () => new THREE.CapsuleGeometry(0.06, 0.16, 4, 8)), glossy(0xe8862a, 0.15, 1), 40);
  n = 0;
  for (let i = 0; i < 20; i++) for (const z of [-D / 2, D / 2]) { dummy.position.set(-W / 2 + (i + 0.5) * (W / 20), -0.1 - (i % 3) * 0.05, z + Math.sign(z) * 0.04); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 0.7 + (i % 4) * 0.3, 1); dummy.updateMatrix(); drip.setMatrixAt(n++, dummy.matrix); }
  drip.count = n; drip.castShadow = false; board.add(drip);

  // ── faíscas subindo ──
  const NS = 90;
  const sparks = new THREE.InstancedMesh(SPH(0.025, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.2, 0.3) }), NS);
  sparks.castShadow = false; sparks.frustumCulled = false; set.add(sparks);
  const pts = Array.from({ length: NS }, () => new V3(RR(-14, 14), RR(-0.6, 6), RR(-9, 9)));
  tickers.push((dt, t) => {
    pts.forEach((p, i) => {
      p.y += dt * (0.3 + (i % 5) * 0.08); p.x += Math.sin(t * 1.3 + i) * dt * 0.25;
      if (p.y > 6) { p.y = GROUND; p.x = RR(-14, 14); p.z = RR(-9, 9); }
      dummy.position.copy(p); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(0.6 + (i % 4) * 0.3); dummy.updateMatrix(); sparks.setMatrixAt(i, dummy.matrix);
    });
    sparks.instanceMatrix.needsUpdate = true;
  });
  void MAT;
  const vent = new V3(vx, GROUND - 1 + 21, vz);
  return { set, board, laneY: 0.02, vent, puff: (k) => { puffK = Math.min(1.5, puffK + k); }, tick: (dt, t) => { for (const f of tickers) f(dt, t); } };
}
