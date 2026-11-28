/**
 * Mundo Secreto I · Fábrica de Chiclete: um galpão cor-de-rosa cheio de máquinas.
 * Máquinas de chiclete de bola gigantes, canos listrados, engrenagens girando, prensas que sobem e
 * descem e bolhas de chiclete subindo até o teto. O tabuleiro é uma bancada de metal; as faixas de
 * esteira têm a lona listrada que anda (uma casa por vez, puxando os doces para trás).
 */
import * as THREE from 'three';
import { add, cached, canvasTex, glossy, group, MAT, SPH, sprite, std, TEX, V3 } from './kit';
import { RoundedBox } from './models';
import { colX, rowZ } from './stage';

const GROUND = -0.6;
const DOCK = -0.36;
let s0 = 2121;
const rnd = () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647);
const RR = (a: number, b: number) => a + rnd() * (b - a);
const BALLS = [0xff4f8a, 0xffd84d, 0x4fc8ff, 0x8fe388, 0xff9a3a, 0xc88aff, 0xffffff];

function tileTex() {
  return canvasTex(256, 256, (g, w, h) => {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#ffd8ec' : '#fff4fa'; g.fillRect((x * w) / 8, (y * h) / 8, w / 8, h / 8); }
  });
}
function plateTex() {
  const W = 1024, H = Math.round(1024 * 5.5 / 9.5);
  const ux = (x: number) => ((x + 4.75) / 9.5) * W, uz = (z: number) => ((z + 2.75) / 5.5) * H;
  return canvasTex(W, H, (g) => {
    g.fillStyle = '#c8ccd8'; g.fillRect(0, 0, W, H);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) {
      const x0 = ux(c - 4.5) + 4, y0 = uz(r - 2.5) + 4, ww = ux(c - 3.5) - ux(c - 4.5) - 8, hh = uz(r - 1.5) - uz(r - 2.5) - 8;
      const gr = g.createLinearGradient(x0, y0, x0 + ww, y0 + hh); gr.addColorStop(0, (r + c) % 2 ? '#eef0f8' : '#e0e4f0'); gr.addColorStop(1, (r + c) % 2 ? '#d0d4e4' : '#c4c8d8');
      g.fillStyle = gr; g.beginPath(); g.roundRect(x0, y0, ww, hh, 10); g.fill();
      g.strokeStyle = 'rgba(90,90,120,0.35)'; g.lineWidth = 3; g.stroke();
      g.fillStyle = 'rgba(120,120,150,0.5)';
      for (const [dx, dy] of [[10, 10], [ww - 10, 10], [10, hh - 10], [ww - 10, hh - 10]]) { g.beginPath(); g.arc(x0 + dx, y0 + dy, 3.5, 0, 7); g.fill(); }
    }
  });
}
function beltTex() {
  const t = canvasTex(128, 64, (g, w, h) => {
    g.fillStyle = '#5a3a6a'; g.fillRect(0, 0, w, h);
    // ripas da lona (uma por casa) com listras rosas
    g.fillStyle = '#6e4a80'; g.fillRect(0, 0, w * 0.5, h);
    g.fillStyle = 'rgba(255,140,200,0.85)'; g.fillRect(w * 0.47, 0, w * 0.06, h);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(w - 4, 0, 4, h);
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, 2, w, 3);
  });
  t.wrapS = THREE.RepeatWrapping; t.repeat.set(9.3, 1);
  return t;
}
function hazardTex() {
  const t = canvasTex(64, 16, (g, w, h) => { g.fillStyle = '#ffd820'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2a2a'; for (let i = -2; i < 6; i++) { g.beginPath(); g.moveTo(i * 16, h); g.lineTo(i * 16 + 8, h); g.lineTo(i * 16 + 16, 0); g.lineTo(i * 16 + 8, 0); g.fill(); } });
  t.wrapS = THREE.RepeatWrapping; t.repeat.set(20, 1);
  return t;
}

export interface Factory { set: THREE.Group; board: THREE.Group; tick: (dt: number, t: number) => void; laneY: number; setBelts: (rows: number[]) => void; kick: (turbo: boolean) => void }

export function buildFactory(): Factory {
  const set = new THREE.Group();
  const board = new THREE.Group();
  const tickers: ((dt: number, t: number) => void)[] = [];
  const dummy = new THREE.Object3D();

  // ── o galpão ──
  const floorM = std(0xffffff, 0.6, { map: (() => { const t = tileTex(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10); return t; })() });
  add(set, new THREE.CircleGeometry(42, 48), floorM, [0, GROUND, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  const wallM = std(0xf4b8d8, 0.9, { side: THREE.BackSide });
  const room = add(set, new THREE.CylinderGeometry(30, 30, 24, 48, 1, true), wallM, [0, GROUND + 12, 0], { cast: false });
  room.scale.set(1, 1, 0.75);
  // faixa de azulejos e rodapé
  add(set, new THREE.CylinderGeometry(29.9, 29.9, 1.2, 48, 1, true), std(0xc86aa8, 0.8, { side: THREE.BackSide }), [0, GROUND + 0.6, 0], { s: [1, 1, 0.75], cast: false });
  // janelões redondos no alto, com luz entrando
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * 0.86 + i * (Math.PI * 0.72 / 6);
    const x = Math.cos(a) * 29.4, z = Math.sin(a) * 22;
    const w = group(set, [x, GROUND + 9, z]); w.lookAt(0, GROUND + 9, 0);
    add(w, cached('fWin', () => new THREE.CircleGeometry(2.2, 28)), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.5, 1.7) }), [0, 0, 0.1], { cast: false });
    add(w, cached('fWinR', () => new THREE.TorusGeometry(2.2, 0.25, 8, 28)), glossy(0xffffff, 0.3, 0.6), [0, 0, 0.1], { cast: false });
    for (const r of [0, Math.PI / 2]) add(w, cached('fWinB', () => new THREE.BoxGeometry(4.4, 0.16, 0.1)), glossy(0xffffff, 0.3, 0.6), [0, 0, 0.15], { r: [0, 0, r], cast: false });
  }

  // ── máquinas de chiclete de bola gigantes ──
  const machines: THREE.Group[] = [];
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, roughness: 0.05, clearcoat: 1, depthWrite: false });
  for (const [x, z, s] of [[-12, -9, 1.5], [12, -9.5, 1.6], [-16, 3, 1.3], [16, 2, 1.2], [0, -14, 2.0]] as const) {
    const m = group(set, [x, GROUND, z]); m.scale.setScalar(s);
    add(m, cached('gmBase', () => new THREE.CylinderGeometry(0.9, 1.1, 1.4, 24)), glossy(0xe8203a, 0.25, 0.8), [0, 0.7, 0]);
    add(m, cached('gmSlot', () => new THREE.BoxGeometry(0.4, 0.3, 0.1)), glossy(0xd0d0d8, 0.3, 0.9, { metalness: 0.6 }), [0, 0.8, 0.96]);
    add(m, cached('gmKnob', () => new THREE.CylinderGeometry(0.18, 0.18, 0.12, 16)), glossy(0xd0d0d8, 0.3, 0.9, { metalness: 0.6 }), [0, 0.45, 1.0], { r: [Math.PI / 2, 0, 0] });
    add(m, SPH(1.2, 28, 20), glass, [0, 2.4, 0], { cast: false });
    const balls = new THREE.InstancedMesh(SPH(0.2, 12, 8), glossy(0xffffff, 0.3, 0.7), 40);
    for (let i = 0; i < 40; i++) { const a = RR(0, Math.PI * 2), r = RR(0, 0.85), y = RR(1.45, 2.7); dummy.position.set(Math.cos(a) * r * (1 - Math.max(0, y - 2.4)), y, Math.sin(a) * r); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); balls.setMatrixAt(i, dummy.matrix); balls.setColorAt(i, new THREE.Color(BALLS[i % BALLS.length])); }
    balls.castShadow = false; m.add(balls);
    add(m, cached('gmTop', () => new THREE.CylinderGeometry(0.5, 0.7, 0.3, 20)), glossy(0xe8203a, 0.25, 0.8), [0, 3.65, 0]);
    add(m, SPH(0.18, 12, 8), glossy(0xffd84d, 0.25, 0.9), [0, 3.9, 0]);
    machines.push(m);
  }
  // ── canos listrados ao longo da parede ──
  const pipeM = glossy(0xffffff, 0.3, 0.6, { map: (() => { const t = canvasTex(64, 16, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff6fae'; for (let i = 0; i < 4; i++) g.fillRect(i * 16, 0, 8, h); }); t.wrapS = THREE.RepeatWrapping; t.repeat.set(30, 1); return t; })() });
  for (const [y, z0] of [[5.5, -13], [7.2, -12.5]] as const) {
    const pts = [new V3(-26, GROUND + y, z0 + 6), new V3(-14, GROUND + y, z0), new V3(0, GROUND + y + 0.6, z0 - 1), new V3(14, GROUND + y, z0), new V3(26, GROUND + y, z0 + 6)];
    add(set, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.35, 12), pipeM, [0, 0, 0], { cast: false });
  }
  // ── engrenagens girando na parede ──
  const gears: THREE.Mesh[] = [];
  const gearGeo = (r: number) => cached(`gear${r}`, () => {
    const sh = new THREE.Shape(); const n = 12;
    for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2, rr = i % 2 ? r : r * 0.82; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) sh.lineTo(x, y); else sh.moveTo(x, y); }
    const hole = new THREE.Path(); hole.absarc(0, 0, r * 0.25, 0, Math.PI * 2, true); sh.holes.push(hole);
    return new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false });
  });
  for (const [x, z, r, c] of [[-7, -15, 2.2, 0xffd84d], [-3.6, -15.5, 1.4, 0x4fc8ff], [6, -15, 2.6, 0x8fe388], [9.6, -14.6, 1.5, 0xff9a3a], [-20, -8, 2, 0xc88aff], [20, -8, 2.2, 0xff6fae]] as const) {
    const gm = add(set, gearGeo(r), glossy(c, 0.3, 0.8), [x, GROUND + 4 + r, z], { cast: false });
    gm.lookAt(0, gm.position.y, 0);
    gm.userData.dir = r > 1.8 ? 1 : -1.6;
    gears.push(gm);
  }
  tickers.push((dt) => { for (const g of gears) g.rotateZ(dt * 0.4 * (g.userData.dir as number)); });
  // ── prensas de chiclete (sobem e descem) ──
  const presses: THREE.Group[] = [];
  for (const [x, z] of [[-9, -5.5], [9, -5.8]] as const) {
    const pg = group(set, [x, GROUND, z]);
    add(pg, cached('prBase', () => new RoundedBox(1, 0.1)), glossy(0x8a8aa8, 0.3, 0.9, { metalness: 0.5 }), [0, 0.4, 0], { s: [2.2, 0.8, 1.6] });
    for (const sd of [-1, 1]) add(pg, cached('prPost', () => new THREE.CylinderGeometry(0.12, 0.12, 3.2, 12)), glossy(0xd0d0e0, 0.3, 0.9, { metalness: 0.6 }), [sd * 0.9, 2.2, 0]);
    add(pg, cached('prTop', () => new RoundedBox(1, 0.1)), glossy(0xe8203a, 0.3, 0.8), [0, 3.9, 0], { s: [2.4, 0.5, 1.6] });
    const ram = group(pg, [0, 2.6, 0]);
    add(ram, cached('prRam', () => new RoundedBox(1, 0.1)), glossy(0xffd84d, 0.3, 0.8), [0, 0, 0], { s: [1.5, 0.4, 1.1] });
    const slab = add(pg, cached('prSlab', () => new RoundedBox(1, 0.2)), glossy(0xff8ac8, 0.35, 0.7), [0, 0.92, 0], { s: [1.4, 0.25, 1.0] });
    pg.userData = { ram, slab };
    presses.push(pg);
  }
  tickers.push((dt, t) => presses.forEach((pg, i) => { const u = Math.max(0, Math.sin(t * 1.4 + i * 2)); (pg.userData.ram as THREE.Group).position.y = 2.6 - Math.pow(u, 4) * 1.4; (pg.userData.slab as THREE.Mesh).scale.y = 0.25 * (1 - Math.pow(u, 6) * 0.4); void dt; }));
  // ── caixas de chiclete empilhadas ──
  for (const [x, z, n] of [[-14, -2, 3], [14, -3, 2], [-11, 6.5, 2], [12, 6, 3]] as const) {
    for (let i = 0; i < n; i++) {
      const b = add(set, cached('box', () => new RoundedBox(1, 0.05)), std([0xffc8e0, 0xc8e8ff, 0xfff0b0][i % 3], 0.7), [x + RR(-0.2, 0.2), GROUND + 0.45 + i * 0.9, z + RR(-0.2, 0.2)], { s: [1.3, 0.9, 1.0] });
      b.rotation.y = RR(-0.4, 0.4);
      add(set, cached('boxTape', () => new THREE.BoxGeometry(1.32, 0.12, 0.08)), std(0xe8203a, 0.6), [b.position.x, b.position.y + 0.1, b.position.z], { r: [0, b.rotation.y, 0], cast: false });
    }
  }

  // ── plataforma do bolo: uma balança de fábrica ──
  const dock = group(set, [-6.0, DOCK - 0.25, 0.05]);
  add(dock, cached('fDock', () => new THREE.CylinderGeometry(1.95, 2.05, 0.5, 40)), glossy(0xd0d4e4, 0.3, 0.9, { metalness: 0.5 }), [0, 0, 0]);
  add(dock, cached('fDockR', () => new THREE.TorusGeometry(2.0, 0.08, 8, 40)), glossy(0xff6fae, 0.3, 0.8), [0, 0.25, 0], { r: [Math.PI / 2, 0, 0], cast: false });

  // ── a bancada (tabuleiro) ──
  const W = 9.5, D = 5.5;
  add(board, new RoundedBox(1, 0.05), glossy(0x8a8aa8, 0.35, 0.9, { metalness: 0.5 }), [0, -0.14, 0], { s: [W + 0.4, 0.26, D + 0.4] });
  const top = add(board, new THREE.PlaneGeometry(W, D), std(0xffffff, 0.5, { map: plateTex(), metalness: 0.2 }), [0, 0.002, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  top.receiveShadow = true;
  const hz = std(0xffffff, 0.6, { map: hazardTex() });
  for (const z of [-D / 2 - 0.12, D / 2 + 0.12]) add(board, cached('hzStrip', () => new THREE.BoxGeometry(W + 0.4, 0.06, 0.18)), hz, [0, 0.0, z], { cast: false });

  // ── as esteiras ──
  const beltGrp = group(board);
  const beltTexs: THREE.Texture[] = [];
  const rollers: THREE.Mesh[] = [];
  let shift = 0, shiftTo = 0, rollT = 0;
  const setBelts = (rows: number[]) => {
    while (beltGrp.children.length) beltGrp.children[0].removeFromParent();
    beltTexs.length = 0; rollers.length = 0;
    for (const r of rows) {
      const tex = beltTex();
      beltTexs.push(tex);
      const m = add(beltGrp, cached('beltG', () => new THREE.PlaneGeometry(9.3, 0.84)), std(0xffffff, 0.75, { map: tex }), [0, 0.008, rowZ(r)], { r: [-Math.PI / 2, 0, 0], cast: false });
      m.receiveShadow = true;
      for (const sd of [-1, 1]) {
        const rl = add(beltGrp, cached('roller', () => new THREE.CylinderGeometry(0.09, 0.09, 0.9, 14)), glossy(0xd0d0e0, 0.3, 0.9, { metalness: 0.6 }), [sd * 4.68, 0.02, rowZ(r)], { r: [Math.PI / 2, 0, 0], cast: false });
        rollers.push(rl);
      }
      for (const sd of [-1, 1]) add(beltGrp, cached('beltRail', () => new THREE.BoxGeometry(9.3, 0.04, 0.04)), glossy(0xffd820, 0.4, 0.6), [0, 0.03, rowZ(r) + sd * 0.44], { cast: false });
      // setinhas pintadas mostrando para onde a esteira anda
      for (const c of [1, 4, 7]) add(beltGrp, cached('beltArrow', () => { const sh = new THREE.Shape(); sh.moveTo(-0.14, 0); sh.lineTo(0.06, 0.12); sh.lineTo(0.06, -0.12); sh.closePath(); return new THREE.ShapeGeometry(sh); }), new THREE.MeshBasicMaterial({ color: 0xffd8f0, transparent: true, opacity: 0.55 }), [colX(c), 0.012, rowZ(r)], { r: [-Math.PI / 2, 0, 0], cast: false });
    }
  };
  /** a esteira anda uma casa (para a esquerda, em direção ao bolo) */
  const kick = (turbo: boolean) => { shiftTo += turbo ? 2 : 1; rollT = turbo ? 1.2 : 0.7; };
  tickers.push((dt) => {
    // a lona anda junto com os doces: 1 casa = 1/9.3 da textura repetida → offset de 1 ripa
    shift += (shiftTo - shift) * Math.min(1, dt * 5);
    for (const t of beltTexs) t.offset.x = shift / 1;
    rollT = Math.max(0, rollT - dt);
    for (const r of rollers) r.rotation.y += dt * (rollT > 0 ? 9 : 0.4);
  });

  // ── bolhas de chiclete subindo até o teto ──
  const NB = 24;
  const bubM = new THREE.MeshPhysicalMaterial({ color: 0xff9ad8, transparent: true, opacity: 0.35, roughness: 0.1, clearcoat: 1, depthWrite: false });
  const bubs = new THREE.InstancedMesh(SPH(0.4, 16, 12), bubM, NB);
  bubs.castShadow = false; bubs.frustumCulled = false; set.add(bubs);
  const bp = Array.from({ length: NB }, () => ({ x: RR(-20, 20), z: RR(-14, -5) * (rnd() < 0.3 ? -0.7 : 1), y: RR(0, 14), s: RR(0.5, 1.6), v: RR(0.4, 0.9) }));
  tickers.push((dt, t) => {
    bp.forEach((b, i) => { b.y += b.v * dt; if (b.y > 15) b.y = 0; dummy.position.set(b.x + Math.sin(t * 0.6 + i) * 0.5, GROUND + b.y, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(b.s * (b.y > 13.5 ? Math.max(0.05, (15 - b.y) / 1.5) : 1)); dummy.updateMatrix(); bubs.setMatrixAt(i, dummy.matrix); });
    bubs.instanceMatrix.needsUpdate = true;
  });
  // brilho suave das janelas
  for (const [x, z] of [[-10, -12], [10, -12], [0, -16]] as const) { const gl = sprite(TEX.glow, new THREE.Color(1.3, 1.1, 1.3), 12, 0.18, false); gl.position.set(x, GROUND + 9, z); set.add(gl); }
  void MAT; void machines;
  return { set, board, laneY: 0.02, setBelts, kick, tick: (dt, t) => { for (const f of tickers) f(dt, t); } };
}
