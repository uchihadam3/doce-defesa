/**
 * Mundo 8 · Formigueiro Real: o grande salão dentro do formigueiro.
 * Uma cúpula de terra iluminada por lanternas de gotas de mel, raízes penduradas, estandartes
 * vermelhos com coroa, cristais de açúcar nas paredes e, lá no fundo, o trono de torrões da Rainha.
 * O tabuleiro é o chão de terra batida do salão, com ladrilhos de casca de pão; as bocas dos túneis
 * (entrada e saída, da mesma cor) ficam marcadas nas casas.
 */
import * as THREE from 'three';
import { add, cached, canvasTex, glossy, group, MAT, SPH, sprite, std, TEX, V3 } from './kit';
import { RoundedBox } from './models';
import { colX, rowZ } from './stage';

const GROUND = -0.6;
const DOCK = -0.36;
let s0 = 8888;
const rnd = () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647);
const RR = (a: number, b: number) => a + rnd() * (b - a);
const PAIR = [0xffd36b, 0x8fe3ff, 0xff8ab8, 0xb8ff8a];

function earthTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8a5a3a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '60,30,15' : '180,130,90'},${RR(0.05, 0.25)})`; g.beginPath(); g.arc(RR(0, w), RR(0, h), RR(1, 5), 0, 7); g.fill(); }
    for (let i = 0; i < 30; i++) { g.strokeStyle = 'rgba(50,25,10,0.3)'; g.lineWidth = 2; g.beginPath(); let x = RR(0, w), y = RR(0, h); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += RR(-20, 20); y += RR(-20, 20); g.lineTo(x, y); } g.stroke(); }
  });
}
function floorTex() {
  const W = 1024, H = Math.round(1024 * 5.5 / 9.5);
  const ux = (x: number) => ((x + 4.75) / 9.5) * W, uz = (z: number) => ((z + 2.75) / 5.5) * H;
  return canvasTex(W, H, (g) => {
    g.fillStyle = '#b08058'; g.fillRect(0, 0, W, H);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) {
      const x0 = ux(c - 4.5) + 4, y0 = uz(r - 2.5) + 4, ww = ux(c - 3.5) - ux(c - 4.5) - 8, hh = uz(r - 1.5) - uz(r - 2.5) - 8;
      const gr = g.createLinearGradient(x0, y0, x0 + ww, y0 + hh); gr.addColorStop(0, (r + c) % 2 ? '#e0b07a' : '#d0a06a'); gr.addColorStop(1, (r + c) % 2 ? '#c8905a' : '#b88050');
      g.fillStyle = gr; g.beginPath(); g.roundRect(x0, y0, ww, hh, 14); g.fill();
      g.strokeStyle = 'rgba(90,50,20,0.35)'; g.lineWidth = 3; g.stroke();
      for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,230,180,0.25)'; g.beginPath(); g.arc(x0 + RR(10, ww - 10), y0 + RR(10, hh - 10), RR(1.5, 3), 0, 7); g.fill(); }
    }
  });
}

export interface Anthill { set: THREE.Group; board: THREE.Group; tick: (dt: number, t: number) => void; laneY: number; setTunnels: (t: [number, number, number, number][]) => void; mouthAt: (row: number, col: number) => THREE.Vector3 | null }

export function buildAnthill(): Anthill {
  const set = new THREE.Group();
  const board = new THREE.Group();
  const tickers: ((dt: number, t: number) => void)[] = [];
  const dummy = new THREE.Object3D();
  const earth = std(0xffffff, 0.95, { map: earthTex(), bumpMap: TEX.noise, bumpScale: 4 });

  // ── a cúpula de terra (por dentro) ──
  const dome = new THREE.Mesh(new THREE.SphereGeometry(40, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), std(0x6a4028, 0.95, { map: earthTex(), bumpMap: TEX.noise, bumpScale: 6, side: THREE.BackSide }));
  dome.scale.set(1, 0.45, 0.8); dome.position.y = GROUND - 0.5; set.add(dome);
  add(set, new THREE.CircleGeometry(40, 48), earth, [0, GROUND, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  // bocas de túnel nas paredes (escuras, com brilho lá no fundo)
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.95 + i * (Math.PI * 0.9 / 8);
    const x = Math.cos(a) * 24, z = Math.sin(a) * 18;
    const t = group(set, [x, GROUND, z]); t.lookAt(0, GROUND, 0);
    add(t, cached('wallHole', () => new THREE.CircleGeometry(2.2, 24, 0, Math.PI)), new THREE.MeshBasicMaterial({ color: 0x1a0c06 }), [0, 0, 0.6], { cast: false });
    add(t, cached('wallRim', () => new THREE.TorusGeometry(2.2, 0.35, 8, 24, Math.PI)), std(0x8a5a3a, 0.9, { bumpMap: TEX.noise, bumpScale: 3 }), [0, 0, 0.6], { cast: false });
    const glow = sprite(TEX.glow, new THREE.Color(1.2, 0.7, 0.3), 3, 0.25, false); glow.position.set(0, 0.8, 0.4); t.add(glow);
  }
  // raízes penduradas do teto
  const rootM = std(0x5a3418, 0.9);
  for (let i = 0; i < 26; i++) {
    const x = RR(-20, 20), z = RR(-15, -3) * (rnd() < 0.3 ? -0.6 : 1), len = RR(2, 6);
    const pts = Array.from({ length: 5 }, (_, k) => new V3(x + Math.sin(k + i) * 0.3, 12 - k * (len / 4), z + Math.cos(k * 1.3 + i) * 0.3));
    add(set, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.12 - 0.02 * (i % 3), 5), rootM, [0, 0, 0], { cast: false });
  }
  // lanternas de gotas de mel (balançam de leve)
  const lanterns: THREE.Group[] = [];
  const honey = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.4, 0.4) });
  for (const [x, z, h] of [[-9, -6, 4], [-3, -9, 5], [4, -9, 5], [10, -6, 4], [-13, 1, 4.5], [13, 1, 4.5], [-8, 7, 3.6], [8, 7, 3.6]] as const) {
    const l = group(set, [x, GROUND + h + 1.6, z]);
    add(l, cached('lanCord', () => new THREE.CylinderGeometry(0.02, 0.02, 1.6, 4)), rootM, [0, 0.8, 0], { cast: false });
    add(l, cached('lanDrop', () => { const g = new THREE.SphereGeometry(0.3, 16, 12); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i); if (y > 0) { q.setX(i, q.getX(i) * (1 - y * 1.6)); q.setZ(i, q.getZ(i) * (1 - y * 1.6)); q.setY(i, y * 1.6); } } g.computeVertexNormals(); return g; }), honey, [0, 0, 0], { cast: false });
    const gl = sprite(TEX.glow, new THREE.Color(1.8, 1.1, 0.4), 3.2, 0.55); l.add(gl);
    lanterns.push(l);
  }
  tickers.push((dt, t) => { lanterns.forEach((l, i) => { l.rotation.z = Math.sin(t * 0.8 + i) * 0.05; }); void dt; });
  // estandartes reais
  const banner = std(0xffffff, 0.8, { side: THREE.DoubleSide, map: canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#c8203a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd34d'; g.beginPath(); g.moveTo(14, 60); g.lineTo(20, 40); g.lineTo(28, 52); g.lineTo(32, 36); g.lineTo(36, 52); g.lineTo(44, 40); g.lineTo(50, 60); g.closePath(); g.fill(); g.fillRect(0, 0, w, 8); g.fillStyle = '#c8203a'; g.beginPath(); g.moveTo(0, h); g.lineTo(w / 2, h - 20); g.lineTo(w, h); g.fill(); }) });
  const banners: THREE.Mesh[] = [];
  for (const [x, z, ry] of [[-6, -10.5, 0.2], [6, -10.5, -0.2], [-14, -4, 0.9], [14, -4, -0.9]] as const) { const b = add(set, cached('banner', () => new THREE.PlaneGeometry(1.4, 2.8, 4, 8)), banner, [x, GROUND + 4.5, z], { r: [0, ry, 0], cast: false }); banners.push(b); }
  tickers.push((dt, t) => { banners.forEach((b, i) => { b.rotation.z = Math.sin(t * 0.9 + i) * 0.03; }); void dt; });
  // cristais de açúcar nas paredes
  for (let i = 0; i < 16; i++) { const a = RR(-Math.PI, 0), r = RR(16, 22); add(set, cached('xtal', () => new THREE.OctahedronGeometry(0.5, 0)), glossy(0xffe8f8, 0.1, 1, { emissive: new THREE.Color(0xff8ac0), emissiveIntensity: 0.35, transparent: true, opacity: 0.9 }), [Math.cos(a) * r, GROUND + RR(0.5, 4), Math.sin(a) * r * 0.8], { s: [RR(0.6, 1.4), RR(1, 2.4), RR(0.6, 1.4)], r: [RR(-0.4, 0.4), RR(0, 3), RR(-0.4, 0.4)], cast: false }); }
  // o trono de torrões, lá no fundo
  const throne = group(set, [12, GROUND, -7]); throne.rotation.y = -0.7;
  const cubes = new THREE.InstancedMesh(cached('thCube', () => new RoundedBox(0.5, 0.06)), MAT.sugar, 60);
  let n = 0;
  for (let y = 0; y < 4; y++) for (let x = -2; x <= 2; x++) { if (y > 1 && Math.abs(x) < 2 && y < 4) continue; dummy.position.set(x * 0.52, 0.26 + y * 0.52, -0.6); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); cubes.setMatrixAt(n++, dummy.matrix); }
  for (let x = -2; x <= 2; x++) for (const z of [0, 0.52]) { dummy.position.set(x * 0.52, 0.26, z); dummy.updateMatrix(); cubes.setMatrixAt(n++, dummy.matrix); }
  cubes.count = n; throne.add(cubes);
  add(throne, cached('thCush', () => new RoundedBox(1, 0.1)), glossy(0xc8203a, 0.6, 0.3), [0, 0.6, 0.26], { s: [2.2, 0.16, 0.9] });
  add(throne, cached('thCrown', () => new THREE.CylinderGeometry(0.3, 0.34, 0.2, 10, 1, true)), MAT.brass, [0, 2.4, -0.6]);
  // pedrinhas e cogumelos
  const pebM = std(0xa88060, 0.9);
  const pebs = new THREE.InstancedMesh(cached('peb', () => new THREE.DodecahedronGeometry(0.2, 0)), pebM, 50);
  for (let i = 0; i < 50; i++) { const a = RR(0, Math.PI * 2), r = RR(6.5, 15); dummy.position.set(Math.cos(a) * r, GROUND + 0.05, Math.sin(a) * r * 0.8); dummy.rotation.set(RR(0, 3), RR(0, 3), RR(0, 3)); dummy.scale.setScalar(RR(0.5, 1.5)); dummy.updateMatrix(); pebs.setMatrixAt(i, dummy.matrix); }
  set.add(pebs);
  for (const [x, z, s] of [[-8, 4.5, 1], [8, 4.8, 0.9], [-9, -4.6, 1.1], [9, -4.2, 1], [-12, 8, 1.3]] as const) {
    const m = group(set, [x, GROUND, z]); m.scale.setScalar(s);
    add(m, cached('mshS', () => new THREE.CylinderGeometry(0.1, 0.14, 0.5, 10)), std(0xfff0e0, 0.8), [0, 0.25, 0]);
    add(m, SPH(0.4, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), glossy(0xe86a8a, 0.4, 0.5, { emissive: new THREE.Color(0x8a2a4a), emissiveIntensity: 0.3 }), [0, 0.5, 0], { s: [1, 0.6, 1] });
  }

  // ── plataforma do bolo: uma bandeja dourada ──
  const dock = group(set, [-6.0, DOCK - 0.25, 0.05]);
  add(dock, cached('ahDock', () => new THREE.CylinderGeometry(1.95, 2.05, 0.5, 40)), glossy(0xe8c070, 0.3, 0.7, { metalness: 0.4 }), [0, 0, 0]);
  add(dock, cached('ahDockR', () => new THREE.TorusGeometry(2.0, 0.08, 8, 40)), MAT.brass, [0, 0.25, 0], { r: [Math.PI / 2, 0, 0], cast: false });

  // ── o chão do salão (tabuleiro) ──
  const W = 9.5, D = 5.5;
  add(board, new RoundedBox(1, 0.05), std(0x7a4a2a, 0.9, { bumpMap: TEX.noise, bumpScale: 2 }), [0, -0.14, 0], { s: [W + 0.4, 0.26, D + 0.4] });
  const top = add(board, new THREE.PlaneGeometry(W, D), std(0xffffff, 0.85, { map: floorTex(), bumpMap: TEX.noise, bumpScale: 1.2 }), [0, 0.002, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  top.receiveShadow = true;
  // borda de torrões de açúcar
  const edge = new THREE.InstancedMesh(cached('edgeCube', () => new RoundedBox(0.28, 0.05)), MAT.sugar, 60);
  n = 0;
  for (let i = 0; i < 18; i++) for (const z of [-D / 2 - 0.12, D / 2 + 0.12]) { dummy.position.set(-W / 2 + (i + 0.5) * (W / 18), 0.0, z); dummy.rotation.set(0, RR(-0.2, 0.2), 0); dummy.scale.setScalar(1); dummy.updateMatrix(); edge.setMatrixAt(n++, dummy.matrix); }
  for (let i = 0; i < 10; i++) for (const x of [-W / 2 - 0.12, W / 2 + 0.12]) { dummy.position.set(x, 0.0, -D / 2 + (i + 0.5) * (D / 10)); dummy.rotation.set(0, RR(-0.2, 0.2), 0); dummy.updateMatrix(); edge.setMatrixAt(n++, dummy.matrix); }
  edge.count = n; edge.castShadow = false; board.add(edge);

  // ── bocas dos túneis no chão ──
  const tunGrp = group(board);
  const mouths = new Map<string, THREE.Vector3>();
  const setTunnels = (list: [number, number, number, number][]) => {
    while (tunGrp.children.length) tunGrp.children[0].removeFromParent();
    mouths.clear();
    list.forEach(([r, c, tr, tc], i) => {
      const col = PAIR[i % PAIR.length];
      for (const [rr, cc, out] of [[r, c, false], [tr, tc, true]] as const) {
        const g = group(tunGrp, [colX(cc), 0.012, rowZ(rr)]);
        add(g, cached('tunHole', () => new THREE.CircleGeometry(0.36, 24)), new THREE.MeshBasicMaterial({ color: 0x1a0c06 }), [0, 0.004, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
        add(g, cached('tunRim', () => new THREE.TorusGeometry(0.38, 0.07, 8, 24)), std(0x8a5a3a, 0.9, { bumpMap: TEX.noise, bumpScale: 3 }), [0, 0.02, 0], { r: [Math.PI / 2, 0, 0], cast: false });
        // anel colorido: a entrada e a saída do mesmo túnel têm a mesma cor
        const ring = add(g, cached('tunRing', () => new THREE.RingGeometry(0.43, 0.49, 28)), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.3), transparent: true, opacity: 0.9, side: THREE.DoubleSide }), [0, 0.03, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
        ring.userData.k = i;
        // setinha: para dentro na entrada, para fora na saída
        const ar = add(g, cached('tunArrow', () => { const sh = new THREE.Shape(); sh.moveTo(0, 0.12); sh.lineTo(-0.1, -0.04); sh.lineTo(0.1, -0.04); sh.closePath(); return new THREE.ShapeGeometry(sh); }), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.3), transparent: true, opacity: 0.9 }), [out ? -0.55 : 0.55, 0.035, 0], { r: [-Math.PI / 2, 0, out ? Math.PI / 2 : Math.PI / 2], cast: false });
        void ar;
        mouths.set(rr + ',' + cc, new V3(colX(cc), 0, rowZ(rr)));
      }
    });
  };
  tickers.push((dt, t) => { for (const g of tunGrp.children) for (const ch of g.children) if (ch.userData.k !== undefined) ((ch as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.6 + Math.sin(t * 3 + (ch.userData.k as number)) * 0.3; void dt; });

  // ── vagalumes de açúcar flutuando ──
  const NS = 60;
  const motes = new THREE.InstancedMesh(SPH(0.03, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.6, 0.6) }), NS);
  motes.castShadow = false; motes.frustumCulled = false; set.add(motes);
  const pts = Array.from({ length: NS }, () => new V3(RR(-14, 14), RR(0, 6), RR(-9, 9)));
  tickers.push((dt, t) => {
    pts.forEach((p, i) => { dummy.position.set(p.x + Math.sin(t * 0.5 + i) * 0.4, p.y + Math.sin(t * 0.7 + i * 2) * 0.3, p.z + Math.cos(t * 0.4 + i) * 0.4); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(0.6 + Math.sin(t * 3 + i) * 0.4); dummy.updateMatrix(); motes.setMatrixAt(i, dummy.matrix); });
    motes.instanceMatrix.needsUpdate = true; void dt;
  });
  return { set, board, laneY: 0.02, setTunnels, mouthAt: (r, c) => mouths.get(r + ',' + c)?.clone() ?? null, tick: (dt, t) => { for (const f of tickers) f(dt, t); } };
}
