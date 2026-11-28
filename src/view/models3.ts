/**
 * Modelos do Mundo 3 (Lago de Chocolate): a Rosquinha Boia, o Churros, o Doce de Leite, o Bombom
 * Surpresa e os três casamentos; a Vespa, as formiguinhas de correição, o Besouro com a bola de
 * açúcar e o Capitão Besourão no barco de biscoito; a Colher de Pau da vovó.
 * Mesmo estilo dos outros mundos: formas redondinhas, brilho de confeitaria, rostos grandes.
 * Sem `sheen`, sem `transmission`.
 */
import * as THREE from 'three';
import type { AntKind, SweetId } from '../data/defs';
import { add, cached, canvasTex, face, fluted, glossy, group, lerp, MAT, SPH, sprite, sprinkleSphere, std, taperTube, TEX, V3 } from './kit';
import type { AntModel, Leg, SweetModel } from './models';

const once = <T>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
let seed = 33;
const rr = (a: number, b: number) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };

// ───────────────────────── texturas ─────────────────────────
export const TEX3 = {
  sleeve: once(() => canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#fff4ea'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e8263f'; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(i * 22, 0); g.lineTo(i * 22 + 11, 0); g.lineTo(i * 22 + 17, h); g.lineTo(i * 22 + 6, h); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(0, 4, w, 3);
    g.fillStyle = '#ffcf3a'; for (let i = 0; i < 24; i++) { g.beginPath(); g.arc(i * 11 + 5, h - 6, 3, 0, 7); g.fill(); }
  })),
  gingham: once(() => canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#fff6f0'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(214,40,70,0.55)'; for (let i = 0; i < 8; i++) { g.fillRect(i * 16, 0, 8, h); g.fillRect(0, i * 16, w, 8); }
  })),
  clay: once(() => canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#c8673a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rr(150, 230)},${rr(80, 130)},${rr(40, 80)},${rr(0.1, 0.35)})`; g.fillRect(rr(0, w), rr(0, h), rr(1, 3), rr(1, 3)); }
    // faixinha pintada à mão (panela de barro)
    g.fillStyle = '#fff2d8'; g.fillRect(0, h * 0.62, w, 6);
    for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(i * 16 + 8, h * 0.62 + 14, 4, 0, 7); g.fill(); }
  })),
  wasp: once(() => canvasTex(256, 64, (g, w, h) => {
    // as listras dão a volta no corpo (a textura envolve a barriga deitada)
    g.fillStyle = '#ffcf2a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2a1a12';
    for (let i = 0; i < 4; i++) { const x = 40 + i * 52; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 10, h / 2, x, h); g.lineTo(x + 22, h); g.quadraticCurveTo(x + 32, h / 2, x + 22, 0); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(0, h * 0.2, w, 4);
  })),
  wing: once(() => canvasTex(128, 64, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 3, 0, 0, 7);
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, 'rgba(220,240,255,0.75)'); gr.addColorStop(0.5, 'rgba(255,230,250,0.55)'); gr.addColorStop(1, 'rgba(210,255,240,0.7)');
    g.fillStyle = gr; g.fill();
    g.strokeStyle = 'rgba(80,60,60,0.55)'; g.lineWidth = 2; g.stroke();
    g.lineWidth = 1.2; g.strokeStyle = 'rgba(80,60,60,0.4)';
    for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(4, h / 2); g.quadraticCurveTo(w * 0.5, h / 2 + (i - 2.5) * 14, w - 8, h / 2 + (i - 2.5) * 6); g.stroke(); }
  })),
  cookie: once(() => {
    const t = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#e0a860'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${rr(160, 240)},${rr(110, 170)},${rr(50, 90)},${rr(0.1, 0.4)})`; g.fillRect(rr(0, w), rr(0, h), rr(1, 4), rr(1, 4)); }
      // furinhos do biscoito
      for (let y = 20; y < h; y += 40) for (let x = 20; x < w; x += 40) { g.fillStyle = 'rgba(120,70,30,0.6)'; g.beginPath(); g.arc(x + ((y / 40) % 2) * 20, y, 4, 0, 7); g.fill(); }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }),
  wafer: once(() => canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#f2d49a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(160,110,50,0.7)'; g.lineWidth = 4;
    for (let i = -4; i < 12; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16 + h, h); g.stroke(); g.beginPath(); g.moveTo(i * 16 + h, 0); g.lineTo(i * 16, h); g.stroke(); }
    // caveirinha de açúcar sorridente pintada na vela
    g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 58, 24, 0, 7); g.fill(); g.fillRect(50, 70, 28, 18);
    g.fillStyle = '#3a1a12'; g.beginPath(); g.arc(55, 56, 7, 0, 7); g.arc(73, 56, 7, 0, 7); g.fill();
    g.fillStyle = '#ff6f9a'; g.beginPath(); g.arc(64, 70, 3, 0, 7); g.fill();
    g.strokeStyle = '#3a1a12'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(54 + i * 6, 80); g.lineTo(54 + i * 6, 88); g.stroke(); }
  })),
  hatBand: once(() => canvasTex(128, 16, (g, w, h) => { g.fillStyle = '#e8b84a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff2b8'; g.fillRect(0, 3, w, 2); g.fillRect(0, h - 5, w, 2); })),
  ribbonW: once(() => canvasTex(64, 16, (g, w, h) => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd36b'; g.fillRect(0, 2, w, 2); g.fillRect(0, h - 4, w, 2); })),
};

// ───────────────────────── materiais ─────────────────────────
export const M3 = {
  donut: once(() => std(0xe8a858, 0.7, { bumpMap: TEX.noise, bumpScale: 1.5 })),
  glaze: once(() => glossy(0xff8ab8, 0.18, 1, { emissive: new THREE.Color(0xc83a7a), emissiveIntensity: 0.12 })),
  churro: once(() => glossy(0xd08a40, 0.5, 0.35, { bumpMap: TEX.noise, bumpScale: 1.2 })),
  churroDark: once(() => glossy(0xa8642a, 0.55, 0.3)),
  caramel: once(() => glossy(0xc8782a, 0.12, 1, { emissive: new THREE.Color(0x6a2a08), emissiveIntensity: 0.18 })),
  caramelPuddle: once(() => new THREE.MeshPhysicalMaterial({ color: 0xc8782a, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, emissive: new THREE.Color(0x5a2408), emissiveIntensity: 0.2, envMapIntensity: 1.3, transparent: true, opacity: 0.92, depthWrite: false })),
  sleeve: once(() => std(0xffffff, 0.6, { map: TEX3.sleeve(), side: THREE.DoubleSide })),
  clay: once(() => std(0xffffff, 0.75, { map: TEX3.clay(), bumpMap: TEX.noise, bumpScale: 1 })),
  clayDark: once(() => std(0x9a4a28, 0.8, { bumpMap: TEX.noise, bumpScale: 1 })),
  gingham: once(() => std(0xffffff, 0.75, { map: TEX3.gingham(), side: THREE.DoubleSide })),
  wood: once(() => std(0xd8a46a, 0.62, { bumpMap: TEX.noise, bumpScale: 1.2 })),
  woodDark: once(() => std(0x9a6438, 0.7, { bumpMap: TEX.noise, bumpScale: 1.2 })),
  foil: once(() => glossy(0xffc83a, 0.16, 1, { metalness: 0.85, bumpMap: TEX.noise, bumpScale: 2.5, side: THREE.DoubleSide })),
  foilRed: once(() => glossy(0xe8263f, 0.18, 1, { metalness: 0.6, bumpMap: TEX.noise, bumpScale: 2, side: THREE.DoubleSide })),
  bonbon: once(() => glossy(0x5a2c16, 0.22, 1, { bumpMap: TEX.noise, bumpScale: 0.4 })),
  sponge: once(() => std(0xf0c47a, 0.85, { bumpMap: TEX.noise, bumpScale: 2 })),
  powder: once(() => std(0xfffaf4, 0.95, { bumpMap: TEX.noise, bumpScale: 3 })),
  satin: once(() => glossy(0xfffaf0, 0.3, 0.6, { map: TEX3.ribbonW() })),
  caramelPop: once(() => glossy(0xe8a040, 0.25, 1, { bumpMap: TEX.noise, bumpScale: 1.5, emissive: new THREE.Color(0x8a4a10), emissiveIntensity: 0.15 })),
  // bichos
  wasp: once(() => glossy(0xffffff, 0.3, 1, { map: TEX3.wasp() })),
  waspDark: once(() => glossy(0x2a1a12, 0.35, 0.9)),
  waspYellow: once(() => glossy(0xffcf2a, 0.3, 1)),
  wing: once(() => new THREE.MeshStandardMaterial({ map: TEX3.wing(), transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.2, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.18, emissiveMap: TEX3.wing() })),
  army: once(() => glossy(0x4a1410, 0.3, 1)), armyDark: once(() => glossy(0x240806, 0.35, 0.9)),
  beetle: once(() => glossy(0x1e7a6a, 0.18, 1, { metalness: 0.45, emissive: new THREE.Color(0x0a2a3a), emissiveIntensity: 0.25 })),
  beetleDark: once(() => glossy(0x123a32, 0.3, 0.9, { metalness: 0.3 })),
  beetleBelly: once(() => glossy(0x3a2a4a, 0.4, 0.6)),
  sugarBall: once(() => new THREE.MeshPhysicalMaterial({ color: 0xfff6fa, roughness: 0.4, clearcoat: 1, bumpMap: TEX.noise, bumpScale: 5, envMapIntensity: 1.1, emissive: new THREE.Color(0x3a2a30), emissiveIntensity: 0.2 })),
  captain: once(() => glossy(0x4a2a8a, 0.16, 1, { metalness: 0.4, emissive: new THREE.Color(0x1a0a3a), emissiveIntensity: 0.3 })),
  captainDark: once(() => glossy(0x22123a, 0.3, 0.9, { metalness: 0.2 })),
  coat: once(() => glossy(0x1a2a5a, 0.5, 0.4)),
  hat: once(() => glossy(0x1a1416, 0.45, 0.5)),
  gold: once(() => glossy(0xe8b84a, 0.2, 1, { metalness: 0.8 })),
  cookie: once(() => std(0xffffff, 0.8, { map: TEX3.cookie(), bumpMap: TEX.noise, bumpScale: 2.5 })),
  cookieDark: once(() => std(0xb8783a, 0.85, { bumpMap: TEX.noise, bumpScale: 2.5 })),
  wafer: once(() => std(0xffffff, 0.75, { map: TEX3.wafer(), side: THREE.DoubleSide })),
  cane: once(() => glossy(0xffffff, 0.2, 1, { map: canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8263f'; for (let i = -2; i < 10; i++) { g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32 + 24); g.lineTo(w, i * 32 + 40); g.lineTo(0, i * 32 + 16); g.fill(); } }) })),
  ball: once(() => glossy(0x3a1a0e, 0.25, 1, { bumpMap: TEX.noise, bumpScale: 0.8 })),
};

// ───────────────────────── geometrias ─────────────────────────
/** tubo canelado (estrela) — o desenho do churros */
function starTube(ro: number, ri: number, h: number, n = 8, segs = 18) {
  return cached(`star${ro}_${ri}_${h}_${n}`, () => {
    const g = new THREE.CylinderGeometry(1, 1, h, n * 4, segs, false);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const a = Math.atan2(z, x), r0 = Math.hypot(x, z);
      if (r0 < 0.01) continue;
      const k = (Math.cos(a * n) + 1) / 2;
      const r = lerp(ri, ro, Math.pow(k, 0.6)) * (1 + Math.sin(y * 31 + a * 3) * 0.02);
      // as pontas são arredondadas
      const t = (y + h / 2) / h, cap = t > 0.94 ? Math.sqrt(Math.max(0, 1 - ((t - 0.94) / 0.06) ** 2)) : t < 0.04 ? 0.9 : 1;
      p.setX(i, Math.cos(a) * r * cap); p.setZ(i, Math.sin(a) * r * cap);
    }
    g.computeVertexNormals();
    return g;
  });
}
const SOFT_SHINE = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95, 0.95, 1.0) });
function shineDot(parent: THREE.Object3D, p: [number, number, number], s: [number, number, number], r: [number, number, number] = [0, 0, 0], soft = false) {
  return add(parent, SPH(1, 12, 8), soft ? SOFT_SHINE : MAT.shine, p, { s, r, cast: false, recv: false });
}
/** açúcar e canela grudados numa superfície (InstancedMesh) */
function specks(parent: THREE.Object3D, n: number, at: (i: number) => [number, number, number], mat: THREE.Material, size: [number, number]) {
  const im = new THREE.InstancedMesh(cached('speck', () => new THREE.BoxGeometry(1, 1, 1)), mat, n);
  const d = new THREE.Object3D();
  for (let i = 0; i < n; i++) { const [x, y, z] = at(i); d.position.set(x, y, z); d.rotation.set(rr(0, 3), rr(0, 3), rr(0, 3)); d.scale.setScalar(rr(size[0], size[1])); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }
  im.castShadow = false;
  parent.add(im);
  return im;
}
/** véu pequenino + pérolas (os casados) */
function veil(parent: THREE.Object3D, y: number, r: number) {
  add(parent, SPH(r, 20, 10, Math.PI * 1.05, Math.PI * 0.9, 0.15, 1.35), MAT.veil, [0, y, -0.02], { s: [1.05, 1.12, 1.1], r: [-0.25, 0, 0.15], cast: false });
  for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45; add(parent, SPH(0.014, 8, 6), MAT.pearl, [Math.sin(a) * r * 0.72, y + r * 0.66, -0.1 + Math.cos(a) * 0.04], { cast: false }); }
}
function bow(parent: THREE.Object3D, p: [number, number, number], mat: THREE.Material, s = 1) {
  const b = group(parent, p);
  for (const k of [-1, 1]) add(b, cached('w3bow', () => new THREE.ConeGeometry(0.035, 0.065, 12)), mat, [k * 0.032 * s, 0, 0], { r: [0, 0, k * Math.PI / 2], s: [s, s, s] });
  add(b, SPH(0.017 * s, 8, 6), MAT.pearl);
  return b;
}

// ───────────────────────── doces ─────────────────────────
/** Rosquinha Boia: a rosquinha de cobertura rosa que bóia na calda (os outros doces sobem nela) */
export function rosquinhaModel(withFace = true): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const ring = group(body, [0, 0.1, 0]);
  add(ring, cached('donut', () => new THREE.TorusGeometry(0.2, 0.1, 18, 40)), M3.donut(), [0, 0, 0], { r: [Math.PI / 2, 0, 0] });
  // cobertura: meia-rosquinha por cima, com bordinha escorrida
  const glaze = cached('donutGlaze', () => {
    const g = new THREE.TorusGeometry(0.2, 0.104, 14, 40, Math.PI * 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const a = Math.atan2(y, x);
      const drip = 0.012 * Math.sin(a * 9) + 0.01 * Math.sin(a * 23);
      if (z < -0.01 + drip) p.setZ(i, -0.01 + drip + (z + 0.01) * 0.12); // achata a parte de baixo (fica escondida)
    }
    g.computeVertexNormals();
    return g;
  });
  add(ring, glaze, M3.glaze(), [0, 0.004, 0], { r: [-Math.PI / 2, 0, 0] });
  // granulado colorido por cima
  const cols = [0xffffff, 0xffd84d, 0x4fc8ff, 0x8fe388, 0xb48cff];
  cols.forEach((c, k) => {
    const im = new THREE.InstancedMesh(cached('dSpr', () => new THREE.CapsuleGeometry(0.008, 0.026, 2, 5)), glossy(c, 0.3, 0.8), 10);
    const d = new THREE.Object3D();
    for (let i = 0; i < 10; i++) { const a = rr(0, 6.28), rad = 0.2 + rr(-0.06, 0.06); d.position.set(Math.cos(a) * rad, 0.098 - Math.abs(rad - 0.2) * 0.6, Math.sin(a) * rad); d.rotation.set(Math.PI / 2, 0, rr(0, 6.28)); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }
    im.castShadow = false; ring.add(im); void k;
  });
  shineDot(ring, [-0.12, 0.1, 0.12], [0.05, 0.01, 0.022], [0, 0.7, 0]);
  let f;
  if (withFace) f = face(ring, { y: 0.01, z: 0.285, gap: 0.07, r: 0.045, smile: 0.024, brows: false });
  else f = face(group(ring), { y: -9, z: 0, gap: 0.01, r: 0.001 });
  // boiazinha: um anel de brilho na calda em volta
  const ripple = add(body, cached('ripple', () => new THREE.RingGeometry(0.3, 0.36, 40)), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 0.9, 0.7), transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }), [0, 0.01, 0], { r: [-Math.PI / 2, 0, 0], cast: false, recv: false });
  return { root, body, p: { ring, ripple }, face: f };
}

function churrosModel(choc = false): SweetModel {
  const root = new THREE.Group(), body = group(root);
  // saquinho de papel listrado
  const sleeve = group(body);
  add(sleeve, cached('slv', () => new THREE.CylinderGeometry(0.135, 0.105, 0.24, 28, 1, true)), M3.sleeve(), [0, 0.12, 0]);
  add(sleeve, cached('slvB', () => new THREE.CircleGeometry(0.105, 24)), M3.sleeve(), [0, 0.002, 0], { r: [-Math.PI / 2, 0, 0] });
  const stick = group(body, [0, 0.12, 0]);
  add(stick, starTube(0.095, 0.07, 0.56, 8), M3.churro(), [0, 0.26, 0]);
  // açúcar e canela
  specks(stick, 90, () => { const a = rr(0, 6.28), y = rr(0.14, 0.52); return [Math.cos(a) * 0.092, y, Math.sin(a) * 0.092]; }, MAT.sugar, [0.008, 0.016]);
  specks(stick, 40, () => { const a = rr(0, 6.28), y = rr(0.14, 0.52); return [Math.cos(a) * 0.09, y, Math.sin(a) * 0.09]; }, M3.churroDark(), [0.006, 0.012]);
  // recheio de doce de leite saindo da ponta
  const tip = group(stick, [0, 0.55, 0]);
  add(tip, SPH(0.06, 16, 12), M3.caramel(), [0, 0.0, 0], { s: [1, 0.7, 1] });
  add(tip, cached('chDrip', () => new THREE.CapsuleGeometry(0.018, 0.06, 4, 8)), M3.caramel(), [0.05, -0.04, 0.04], { cast: false });
  if (choc) {
    // metade mergulhada no chocolate, com granulado
    add(stick, cached('chocDip', () => new THREE.CylinderGeometry(0.104, 0.104, 0.2, 28, 1, true)), MAT.choc, [0, 0.44, 0]);
    add(stick, SPH(0.104, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), MAT.choc, [0, 0.54, 0], { s: [1, 0.5, 1] });
    for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3; add(stick, cached('chDr', () => new THREE.CapsuleGeometry(0.016, 0.05, 4, 8)), MAT.choc, [Math.sin(a) * 0.1, 0.33 - (i % 3) * 0.015, Math.cos(a) * 0.1], { cast: false }); }
    sprinkleSphere(group(stick, [0, 0.47, 0]), 0.105, 70, [0xff4f8a, 0xffd84d, 0x4fc8ff, 0xffffff], [0.006, 0.02], 0);
    tip.visible = false;
  }
  const f = face(stick, { y: 0.27, z: 0.098, gap: 0.052, r: 0.044, smile: 0.024, brows: true, browMat: M3.churroDark() });
  if (choc) { bow(stick, [0.07, 0.6, 0.05], MAT.ribbon); veil(stick, 0.5, 0.12); }
  return { root, body, p: { stick, sleeve, tip }, face: f };
}

function doceDeLeiteModel(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const pot = group(body);
  const prof = [[0, 0.02], [0.17, 0.02], [0.22, 0.07], [0.25, 0.16], [0.245, 0.25], [0.225, 0.3], [0.235, 0.32], [0.25, 0.335], [0.245, 0.35]].map(([x, y]) => new THREE.Vector2(x, y));
  add(pot, cached('clayPot', () => new THREE.LatheGeometry(prof, 40)), M3.clay());
  add(pot, cached('clayRim', () => new THREE.TorusGeometry(0.243, 0.018, 8, 40)), M3.clayDark(), [0, 0.345, 0], { r: [Math.PI / 2, 0, 0] });
  // alcinhas de barro
  for (const s of [-1, 1]) add(pot, cached('clayH', () => new THREE.TorusGeometry(0.05, 0.016, 8, 16, Math.PI)), M3.clayDark(), [s * 0.25, 0.25, 0], { r: [0, 0, -s * Math.PI / 2] });
  // o doce de leite lá dentro, brilhando, com uma ondinha
  const goo = group(pot, [0, 0.32, 0]);
  add(goo, cached('gooTop', () => { const g = new THREE.CircleGeometry(0.225, 36); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sin(Math.hypot(x, y) * 40) * 0.006); } g.computeVertexNormals(); return g; }), M3.caramel(), [0, 0, 0], { r: [-Math.PI / 2, 0, 0], cast: false });
  // escorridinho pela borda
  for (const a of [0.5, 1.9, -0.6]) add(pot, cached('gooDrip', () => new THREE.CapsuleGeometry(0.022, 0.06, 4, 8)), M3.caramel(), [Math.sin(a) * 0.248, 0.3, Math.cos(a) * 0.248], { cast: false });
  // colher de pau mexendo
  const spoon = group(goo, [0.06, 0, -0.04]);
  add(spoon, cached('dlSpH', () => new THREE.CylinderGeometry(0.014, 0.018, 0.42, 10)), M3.wood(), [0, 0.18, 0]);
  add(spoon, SPH(0.05, 14, 10), M3.wood(), [0, -0.02, 0], { s: [0.8, 1.1, 0.35] });
  spoon.rotation.z = -0.35;
  // paninho xadrez amarrado no pescoço do pote
  const cloth = group(pot, [0, 0.3, 0]);
  add(cloth, cached('clothBand', () => { const g = new THREE.CylinderGeometry(0.257, 0.262, 0.05, 40, 1, true); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); if (p.getY(i) < 0) p.setY(i, p.getY(i) - Math.max(0, Math.sin(a * 6)) * 0.03); } g.computeVertexNormals(); return g; }), M3.gingham(), [0, 0, 0]);
  const knot = bow(cloth, [0.12, 0.0, 0.22], glossy(0xd8283a, 0.4, 0.5), 1.1); knot.rotation.y = 0.5;
  const f = face(pot, { y: 0.17, z: 0.245, gap: 0.085, r: 0.058, smile: 0.034, brows: true, lidColor: 0xa8502a, browMat: M3.clayDark() });
  return { root, body, p: { pot, goo, spoon, cloth }, face: f };
}

function bombomModel(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  // forminha de papel laminado dourado
  const cup = group(body);
  add(cup, fluted(0.235, 0.17, 0.12, 24, 0.016), M3.foil(), [0, 0.06, 0]);
  add(cup, cached('bbCirc', () => new THREE.CircleGeometry(0.17, 28)), M3.foil(), [0, 0.003, 0], { r: [-Math.PI / 2, 0, 0] });
  const ball = group(body, [0, 0.25, 0]);
  add(ball, SPH(0.215, 32, 24), M3.bonbon());
  // espiral de chocolate por cima
  add(ball, cached('bbSwirl', () => { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * Math.PI * 5; const r = 0.12 * (1 - t); pts.push(new V3(Math.cos(a) * r, 0.2 + t * 0.06 - (0.12 - r) * 0.1 * 0, Math.sin(a) * r)); } return taperTube(pts, 60, 8, (t) => lerp(0.022, 0.012, t)); }), MAT.chocMilk);
  // papel dourado aberto embaixo, fita vermelha em cruz
  add(ball, SPH(0.222, 28, 12, 0, Math.PI * 2, Math.PI * 0.58, Math.PI * 0.42), M3.foil(), [0, 0, 0], { cast: false });
  for (const ry of [0, Math.PI / 2]) add(ball, cached('bbRib', () => new THREE.TorusGeometry(0.218, 0.014, 6, 40, Math.PI)), M3.foilRed(), [0, 0, 0], { r: [0, ry, 0], cast: false });
  const b = bow(ball, [0, 0.235, 0], M3.foilRed(), 1.3); b.rotation.y = 0.4;
  shineDot(ball, [-0.08, 0.12, 0.13], [0.06, 0.02, 0.03], [0.5, -0.4, 0.4]);
  const f = face(ball, { y: 0.0, z: 0.196, gap: 0.075, r: 0.058, smile: 0.032, lidColor: 0x3a1a0e, brows: true });
  // pavio escondido (a surpresa!) que acende quando levantam
  const fuse = group(ball, [0.07, 0.24, -0.05]);
  add(fuse, cached('fuse', () => taperTube([new V3(0, 0, 0), new V3(0.02, 0.05, 0), new V3(0.05, 0.08, 0.01)], 8, 5, () => 0.008)), MAT.chocDark);
  const spark = sprite(TEX.star, new THREE.Color(3, 2.2, 1), 0.14, 1); spark.position.set(0.05, 0.085, 0.01); fuse.add(spark); spark.visible = false;
  return { root, body, p: { ball, cup, bow: b, fuse, spark }, face: f };
}

function bemCasadoModel(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const cake = group(body);
  const disc = cached('bcDisc', () => { const g = new THREE.CylinderGeometry(0.27, 0.27, 0.15, 36, 3); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); const r = Math.hypot(p.getX(i), p.getZ(i)); if (r > 0.01) { const k = 1 - Math.pow(Math.abs(y) / 0.075, 4) * 0.12; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } } g.computeVertexNormals(); return g; });
  add(cake, disc, M3.sponge(), [0, 0.075, 0]);
  add(cake, cached('bcFill', () => new THREE.CylinderGeometry(0.245, 0.245, 0.05, 36)), M3.caramel(), [0, 0.17, 0]);
  add(cake, disc, M3.sponge(), [0, 0.265, 0]);
  add(cake, SPH(0.24, 30, 10, 0, Math.PI * 2, 0, Math.PI / 2), M3.powder(), [0, 0.33, 0], { s: [1, 0.12, 1] });
  // fita de cetim em volta e laço grande
  add(cake, cached('bcBand', () => new THREE.CylinderGeometry(0.276, 0.276, 0.06, 40, 1, true)), M3.satin(), [0, 0.265, 0]);
  const b = group(cake, [0, 0.36, 0]);
  for (const s of [-1, 1]) { add(b, cached('bcLoop', () => new THREE.TorusGeometry(0.07, 0.025, 8, 18)), M3.satin(), [s * 0.07, 0.03, 0], { r: [0, 0, s * 0.5], s: [1, 0.75, 1] }); add(b, cached('bcTail', () => new THREE.BoxGeometry(0.03, 0.12, 0.012)), M3.satin(), [s * 0.04, -0.03, 0.06], { r: [0.3, 0, s * 0.5] }); }
  add(b, SPH(0.03, 10, 8), MAT.pearl);
  veil(cake, 0.26, 0.28);
  const f = face(cake, { y: 0.17, z: 0.26, gap: 0.095, r: 0.062, smile: 0.036, brows: true, lidColor: 0xd0a060 });
  return { root, body, p: { cake, bow: b }, face: f };
}

const SWEET3: Partial<Record<SweetId, () => SweetModel>> = {
  rosquinha: () => rosquinhaModel(true), churros: () => churrosModel(false), churrosChoc: () => churrosModel(true),
  doceDeLeite: doceDeLeiteModel, bombom: bombomModel, bemCasado: bemCasadoModel,
};
export function buildSweet3(id: SweetId): SweetModel | null { return SWEET3[id]?.() ?? null; }

/** a poça de doce de leite na frente do pote (comprimento em casas) */
export function buildPuddle(len: number) {
  const g = new THREE.Group();
  const geo = cached(`puddle${len}`, () => {
    const sh = new THREE.Shape();
    const N = 40;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2;
      const w = len / 2 + 0.1, d = 0.36;
      const wob = 1 + Math.sin(a * 5) * 0.07 + Math.sin(a * 11 + 1) * 0.04;
      const x = Math.cos(a) * w * wob, y = Math.sin(a) * d * wob * (1 - Math.cos(a) * 0.15);
      if (i) sh.lineTo(x, y); else sh.moveTo(x, y);
    }
    const ge = new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.03, bevelSegments: 3, curveSegments: 6 });
    ge.rotateX(-Math.PI / 2);
    return ge;
  });
  add(g, geo, M3.caramelPuddle(), [len / 2 + 0.45, 0.004, 0], { cast: false });
  // brilhinhos
  for (let i = 0; i < 3; i++) add(g, SPH(1, 10, 6), MAT.shine, [0.6 + i * len * 0.3, 0.03, rr(-0.18, 0.18)], { s: [0.06, 0.005, 0.02], cast: false, recv: false });
  return g;
}

// ───────────────────────── bichos ─────────────────────────
function legsOn(body: THREE.Object3D, D: THREE.Material, o: { L: number; r: number; xs: number[]; y?: number; hang?: number }): Leg[] {
  const legs: Leg[] = [];
  o.xs.forEach((x, i) => {
    for (const s of [-1, 1]) {
      const hip = group(body, [x, o.y ?? -0.01, s * 0.06]);
      const L = o.L, h = o.hang ?? 0;
      const knee = new V3((i - 1) * -0.05 * L, 0.08 * L + 0.01 - h * 0.1, s * 0.15 * L * (1 - h * 0.5)), foot = new V3((i - 1) * -0.12 * L + h * 0.05, -0.21 * L - h * 0.05, s * 0.25 * L * (1 - h * 0.6));
      add(hip, SPH(0.02 * o.r, 8, 6), D);
      const a = new THREE.Mesh(cached(`lg${o.r}_${L}_${h}_${i}`, () => new THREE.CapsuleGeometry(0.016 * o.r, 1, 4, 8)), D); placeSeg(a, new V3(0, 0, 0), knee); hip.add(a);
      const b = new THREE.Mesh(cached(`lg2${o.r}_${L}_${h}_${i}`, () => new THREE.CapsuleGeometry(0.013 * o.r, 1, 4, 8)), D); placeSeg(b, knee, foot); hip.add(b);
      a.castShadow = b.castShadow = true;
      legs.push({ hip, s, i, ph: (i % 2 === 0) === (s > 0) ? 0 : Math.PI });
    }
  });
  return legs;
}
function placeSeg(m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) {
  const d = new V3().subVectors(b, a);
  const len = d.length();
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize());
  m.scale.set(1, len, 1);
}
function antennaePair(head: THREE.Object3D, D: THREE.Material, M: THREE.Material, k: number, curl = 1) {
  const out: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const g = group(head, [0.0, 0.11 * k, s * 0.06 * k]);
    add(g, cached(`a3ant${s}_${curl}`, () => taperTube([new V3(0, 0, 0), new V3(0.03, 0.1, s * 0.03), new V3(0.12 * curl, 0.17, s * 0.07), new V3(0.16 * curl, 0.14, s * 0.08)], 14, 6, (t) => lerp(0.012, 0.008, t))), D, [0, 0, 0], { s: [k, k, k] });
    add(g, SPH(0.026 * k, 10, 8), M, [0.16 * curl * k, 0.14 * k, s * 0.08 * k]);
    out.push(g);
  }
  return out;
}

function vespa(): AntModel {
  const root = new THREE.Group(), body = group(root, [0, 0.24, 0]);
  const M = M3.waspYellow().clone(), D = M3.waspDark().clone();
  body.scale.setScalar(1.0);
  // barriga listrada, deitada, com o ferrão
  const abdomen = group(body, [-0.3, -0.02, 0]);
  abdomen.rotation.z = 0.35;
  add(abdomen, SPH(0.15, 28, 20), M3.wasp(), [0, 0, 0], { s: [1.0, 1.55, 1.0], r: [0, 0, Math.PI / 2] });
  add(abdomen, cached('sting', () => new THREE.ConeGeometry(0.03, 0.12, 10)), D, [-0.26, 0, 0], { r: [0, 0, Math.PI / 2] });
  add(body, SPH(0.04, 10, 8), D, [-0.13, 0.01, 0]);
  add(body, SPH(0.1, 20, 16), D, [-0.03, 0.03, 0], { s: [1.25, 1, 1] });
  add(body, SPH(0.05, 12, 10), M, [-0.0, 0.1, 0], { s: [1.4, 0.5, 1.2] });
  const head = group(body, [0.15, 0.07, 0]);
  add(head, SPH(0.14, 24, 18), M, [0, 0, 0], { s: [1, 0.95, 1.05] });
  // olhões compostos laterais (por trás do rosto fofo)
  for (const s of [-1, 1]) add(head, SPH(0.06, 12, 10), D, [0.02, 0.04, s * 0.1], { s: [1, 1.2, 0.7] });
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.6, Math.PI / 2, 0);
  const f = face(fh, { y: 0.045, z: 0.105, gap: 0.055, r: 0.05, smile: 0.024, brows: true, browMat: D });
  const antennae = antennaePair(head, D, D, 0.9, 0.8);
  for (const s of [-1, 1]) add(head, cached('wMand', () => new THREE.ConeGeometry(0.02, 0.06, 8)), D, [0.13, -0.06, s * 0.03], { r: [0, 0, -Math.PI / 2 - 0.4] });
  // asas: dois pares, batendo rápido
  const wings: THREE.Group[] = [];
  for (const s of [-1, 1]) for (const k of [0, 1]) {
    const w = group(body, [-0.02 - k * 0.06, 0.12, s * 0.05]);
    const m = add(w, cached('wWing', () => { const g = new THREE.PlaneGeometry(0.34, 0.15); g.translate(-0.15, 0, 0); g.rotateX(-Math.PI / 2); return g; }), M3.wing(), [0, 0, 0], { cast: false, recv: false });
    m.scale.setScalar(k ? 0.75 : 1);
    m.rotation.y = s * (0.5 + k * 0.25);
    w.userData.s = s; w.userData.k = k;
    wings.push(w);
  }
  const legs = legsOn(body, D, { L: 0.85, r: 0.9, xs: [0.04, -0.03, -0.1], hang: 1 });
  return { root, body, head, face: f, legs, antennae, cap: null, p: { abdomen, fh, wing0: wings[0], wing1: wings[1], wing2: wings[2], wing3: wings[3] }, mats: [M, D] };
}

function correicao(): AntModel {
  const root = new THREE.Group(), body = group(root, [0, 0.16, 0]);
  const M = M3.army().clone(), D = M3.armyDark().clone();
  body.scale.setScalar(0.62);
  add(body, SPH(0.15, 18, 14), M, [-0.3, 0.04, 0], { s: [1.25, 1, 1.05] });
  add(body, SPH(0.05, 10, 8), M, [-0.14, 0.01, 0]);
  add(body, SPH(0.085, 14, 12), M, [-0.03, 0.02, 0], { s: [1.4, 1, 1] });
  const head = group(body, [0.17, 0.08, 0]);
  add(head, SPH(0.17, 20, 16), M, [0, 0, 0], { s: [1, 0.95, 1.05] });
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.7, Math.PI / 2, 0);
  const f = face(fh, { y: 0.06, z: 0.125, gap: 0.07, r: 0.062, smile: 0.03, brows: true, browMat: D });
  const antennae = antennaePair(head, D, M, 1.05);
  // mandíbulas enormes (é um bichinho pequeno mas valente)
  const jaws: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const j = group(head, [0.15, -0.06, s * 0.05]);
    add(j, cached(`cJaw${s}`, () => taperTube([new V3(0, 0, 0), new V3(0.08, -0.01, s * 0.05), new V3(0.15, 0.0, s * 0.02), new V3(0.17, 0.01, -s * 0.03)], 12, 6, (t) => lerp(0.028, 0.007, t))), D);
    jaws.push(j);
  }
  const legs = legsOn(body, D, { L: 1.05, r: 1.1, xs: [0.04, -0.03, -0.1] });
  return { root, body, head, face: f, legs, antennae, cap: null, p: { jawL: jaws[0], jawR: jaws[1], fh }, mats: [M, D] };
}

/** a bola de açúcar que o besouro empurra */
function sugarBall(r: number) {
  const g = new THREE.Group();
  const inner = group(g);
  add(inner, SPH(r, 28, 20), M3.sugarBall());
  specks(inner, 70, () => { const u = rr(-1, 1), th = rr(0, 6.28), s = Math.sqrt(1 - u * u); return [s * Math.cos(th) * r, u * r, s * Math.sin(th) * r]; }, MAT.sugar, [0.025, 0.05]);
  // granulado colorido grudado (ela rolou pela cozinha toda)
  const cols = [0xff4f8a, 0xffd84d, 0x4fc8ff];
  for (const c of cols) specks(inner, 10, () => { const u = rr(-1, 1), th = rr(0, 6.28), s = Math.sqrt(1 - u * u); return [s * Math.cos(th) * r * 1.01, u * r * 1.01, s * Math.sin(th) * r * 1.01]; }, glossy(c, 0.3, 0.8), [0.015, 0.025]);
  g.userData.inner = inner;
  return g;
}

function beetleBody(M: THREE.MeshPhysicalMaterial, D: THREE.MeshPhysicalMaterial, B: THREE.Material) {
  const root = new THREE.Group(), body = group(root, [0, 0.26, 0]);
  // carapaça: duas asas duras com a costura no meio
  const shell = group(body, [-0.16, 0.05, 0]);
  for (const s of [-1, 1]) add(shell, SPH(0.22, 28, 18, s > 0 ? 0 : Math.PI, Math.PI, 0, Math.PI * 0.62), M, [0, 0, s * 0.006], { s: [1.35, 0.95, 1.0] });
  add(shell, SPH(0.21, 24, 12, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), B, [0, 0.02, 0], { s: [1.3, 0.6, 0.96] });
  add(shell, cached('seam', () => new THREE.TorusGeometry(0.21, 0.006, 4, 30, Math.PI * 0.55)), D, [0, 0, 0], { r: [0, 0, Math.PI * 0.22], s: [1.35, 0.95, 1], cast: false });
  shineDot(shell, [0.02, 0.17, 0.08], [0.08, 0.02, 0.03], [0, 0.3, 0.2], true);
  shineDot(shell, [-0.12, 0.13, -0.08], [0.04, 0.012, 0.02], [0, -0.3, 0.3], true);
  // pescoço (pronoto) e cabeça
  add(body, SPH(0.13, 20, 14), M, [0.12, 0.04, 0], { s: [0.85, 0.75, 1.05] });
  const head = group(body, [0.25, 0.04, 0]);
  add(head, SPH(0.12, 20, 16), D, [0, 0, 0], { s: [1, 0.9, 1.05] });
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.45, Math.PI / 2, 0);
  const f = face(fh, { y: 0.03, z: 0.095, gap: 0.055, r: 0.05, smile: 0.024, brows: true, browMat: D });
  return { root, body, shell, head, face: f, fh };
}

function besouro(): AntModel {
  const M = M3.beetle().clone(), D = M3.beetleDark().clone();
  const { root, body, shell, head, face: f, fh } = beetleBody(M, D, M3.beetleBelly());
  body.scale.setScalar(1.05);
  // chifrinho
  add(head, cached('horn', () => taperTube([new V3(0, 0, 0), new V3(0.06, 0.06, 0), new V3(0.08, 0.14, 0)], 10, 8, (t) => lerp(0.03, 0.006, t))), D, [0.06, 0.06, 0]);
  const antennae = antennaePair(head, D, D, 0.7, 0.6);
  const legs = legsOn(body, D, { L: 1.05, r: 1.3, xs: [0.12, 0.0, -0.14], y: -0.05 });
  // a bola de açúcar na frente
  const cap = group(root, [0.62, 0.28, 0]);
  cap.add(sugarBall(0.28));
  return { root, body, head, face: f, legs, antennae, cap, p: { shell, fh, ball: cap }, mats: [M, D] };
}

/** Capitão Besourão: besouro-capitão de tricórnio e casaca, no barco de biscoito com vela de wafer */
function besourao(): AntModel {
  const M = M3.captain().clone(), D = M3.captainDark().clone();
  const { root, body, shell, head, face: f, fh } = beetleBody(M, D, M3.beetleBelly());
  body.position.y = 0.55;
  body.scale.setScalar(2.1);
  // casaca azul com botões dourados e dragonas
  const coat = group(body, [0.12, 0.02, 0]);
  add(coat, SPH(0.14, 20, 14), M3.coat(), [0, 0, 0], { s: [0.9, 0.85, 1.12] });
  for (let i = 0; i < 3; i++) add(coat, SPH(0.014, 8, 6), M3.gold(), [0.11, 0.05 - i * 0.045, 0.03], { cast: false });
  for (const s of [-1, 1]) {
    const ep = group(coat, [0.0, 0.08, s * 0.13]);
    add(ep, cached('epau', () => new THREE.CylinderGeometry(0.05, 0.05, 0.02, 16)), M3.gold(), [0, 0, 0], { r: [s * 0.4, 0, 0] });
    for (let k = 0; k < 6; k++) add(ep, cached('fringe', () => new THREE.CapsuleGeometry(0.006, 0.03, 2, 4)), M3.gold(), [Math.cos(k * 1.05) * 0.045, -0.025, Math.sin(k * 1.05) * 0.045], { cast: false });
  }
  // bigode enrolado
  for (const s of [-1, 1]) add(head, cached(`mus3${s}`, () => taperTube([new V3(0, 0, 0), new V3(0.03, -0.02, s * 0.05), new V3(0.02, 0.01, s * 0.1), new V3(-0.01, 0.03, s * 0.1)], 12, 6, (t) => lerp(0.016, 0.006, t))), MAT.hairD, [0.11, -0.03, 0]);
  // tricórnio com âncora
  const hat = group(head, [-0.01, 0.1, 0]);
  hat.rotation.z = 0.15;
  add(hat, cached('triH', () => { const g = new THREE.CylinderGeometry(0.21, 0.23, 0.04, 3, 1); g.rotateY(Math.PI / 6); return g; }), M3.hat(), [0, 0, 0]);
  add(hat, cached('triCrown', () => new THREE.SphereGeometry(0.12, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2)), M3.hat(), [0, 0.01, 0], { s: [1.1, 1.0, 1.1] });
  add(hat, cached('triBand', () => new THREE.TorusGeometry(0.17, 0.008, 4, 3)), M3.gold(), [0, 0.022, 0], { r: [Math.PI / 2, 0, Math.PI / 6], s: [1.2, 1.2, 1] });
  const anchor = group(hat, [0.115, 0.06, 0]);
  anchor.rotation.y = Math.PI / 2;
  add(anchor, cached('anc1', () => new THREE.BoxGeometry(0.01, 0.06, 0.008)), M3.gold());
  add(anchor, cached('anc2', () => new THREE.TorusGeometry(0.025, 0.006, 4, 12, Math.PI)), M3.gold(), [0, -0.02, 0], { r: [0, 0, Math.PI] });
  add(anchor, cached('anc3', () => new THREE.TorusGeometry(0.01, 0.004, 4, 10)), M3.gold(), [0, 0.035, 0]);
  const antennae = antennaePair(head, D, M3.gold(), 0.7, 0.6);
  const legs = legsOn(body, D, { L: 0.9, r: 1.9, xs: [0.12, 0.0, -0.14], y: -0.05 });
  // óculo de capitão (luneta) numa das mãos
  const arm = group(body, [0.16, 0.0, 0.12]);
  add(arm, cached('bArm', () => new THREE.CapsuleGeometry(0.018, 0.1, 4, 8)), D, [0.04, 0.02, 0.02], { r: [0, 0, -1.0] });
  const scope = group(arm, [0.1, 0.06, 0.02]);
  add(scope, cached('scope', () => new THREE.CylinderGeometry(0.018, 0.024, 0.14, 12)), M3.gold(), [0, 0, 0], { r: [0, 0, Math.PI / 2 - 0.3] });
  // ── o barco de biscoito ──
  const boat = group(root, [0, 0, 0]);
  const hull = cached('hull', () => {
    const prof = [[0.0, -0.34], [0.55, -0.3], [0.85, -0.16], [0.95, 0.0], [0.97, 0.12], [0.92, 0.16]].map(([x, y]) => new THREE.Vector2(x, y));
    const g = new THREE.LatheGeometry(prof, 36);
    g.scale(1.55, 1, 0.82);
    g.computeVertexNormals();
    return g;
  });
  add(boat, hull, M3.cookie(), [0, 0.12, 0]);
  add(boat, cached('hullRim', () => { const g = new THREE.TorusGeometry(0.92, 0.06, 8, 40); g.rotateX(Math.PI / 2); g.scale(1.55, 1, 0.82); return g; }), M3.cookieDark(), [0, 0.28, 0]);
  add(boat, cached('deck', () => { const g = new THREE.CircleGeometry(0.88, 32); g.rotateX(-Math.PI / 2); g.scale(1.55, 1, 0.82); return g; }), M3.cookieDark(), [0, 0.2, 0], { cast: false });
  // mastro de bengala doce e vela de wafer
  const mast = group(boat, [-0.35, 0.2, 0]);
  add(mast, cached('mast', () => new THREE.CylinderGeometry(0.04, 0.045, 2.0, 12)), M3.cane(), [0, 1.0, 0]);
  add(mast, cached('mastTop', () => new THREE.TorusGeometry(0.12, 0.04, 8, 16, Math.PI)), M3.cane(), [0.12, 2.0, 0]);
  const sail = group(mast, [0, 1.05, 0]);
  add(sail, cached('sail', () => { const g = new THREE.PlaneGeometry(1.1, 1.3, 8, 8); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sin(((x + 0.55) / 1.1) * Math.PI) * 0.22 * (1 - Math.abs(y) * 0.3)); } g.translate(0.55, 0, 0); g.computeVertexNormals(); return g; }), M3.wafer(), [0.05, 0, 0], { r: [0, Math.PI / 2 - 0.25, 0] });
  // bandeirinha
  add(mast, cached('flag', () => { const g = new THREE.PlaneGeometry(0.4, 0.22); g.translate(0.2, 0, 0); return g; }), glossy(0xe8263f, 0.4, 0.4, { side: THREE.DoubleSide }), [0, 1.9, 0], { r: [0, Math.PI / 2, 0], cast: false });
  // canhão de chocolate na proa
  const cannon = group(boat, [1.2, 0.36, 0]);
  add(cannon, cached('cBarrel', () => new THREE.CylinderGeometry(0.09, 0.13, 0.55, 16)), MAT.chocDark, [0.12, 0.08, 0], { r: [0, 0, -Math.PI / 2 + 0.3] });
  add(cannon, cached('cMouth', () => new THREE.TorusGeometry(0.095, 0.03, 8, 16)), M3.gold(), [0.36, 0.17, 0], { r: [0, Math.PI / 2, 0.3] });
  for (const s of [-1, 1]) add(cannon, cached('cWheel', () => new THREE.CylinderGeometry(0.1, 0.1, 0.04, 14)), M3.cookieDark(), [0, -0.04, s * 0.13], { r: [Math.PI / 2, 0, 0] });
  // balas de chocolate no convés
  for (let i = 0; i < 4; i++) add(boat, SPH(0.08, 12, 10), M3.ball(), [0.75 - (i % 2) * 0.14, 0.27 + (i > 1 ? 0.11 : 0), -0.3 + (i % 2) * 0.07 + (i > 1 ? 0.04 : 0)]);
  // boias de rosquinha penduradas no casco
  for (const s of [-1, 1]) { const b = rosquinhaModel(false); b.body.scale.setScalar(0.6); b.root.position.set(0.3, 0.08, s * 0.8); b.root.rotation.set(s * 1.3, 0, 0); b.p.ripple.visible = false; boat.add(b.root); }
  // espuma em volta do barco
  const foam = add(boat, cached('foam', () => { const g = new THREE.RingGeometry(0.95, 1.2, 40); g.rotateX(-Math.PI / 2); g.scale(1.55, 1, 0.82); return g; }), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.8, 0.62, 0.5), transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }), [0, 0.02, 0], { cast: false, recv: false });
  const stars = group(head, [0, 0.3, 0]); stars.visible = false;
  for (let i = 0; i < 4; i++) { const s = sprite(TEX.dizzy, 0xffffff, 0.1, 1, false); s.position.set(Math.cos(i * 1.57) * 0.18, 0, Math.sin(i * 1.57) * 0.18); stars.add(s); }
  return { root, body, head, face: f, legs, antennae, cap: null, p: { shell, fh, hat, coat, arm, scope, boat, mast, sail, cannon, foam, stars }, mats: [M, D] };
}

const ANT3: Partial<Record<AntKind, () => AntModel>> = { vespa, correicao, besouro, besourao };
export function buildAnt3(kind: AntKind): AntModel | null { return ANT3[kind]?.() ?? null; }

/** a bala do canhão (bolinha de chocolate com açúcar) */
export function buildCannonball() {
  const g = new THREE.Group();
  add(g, SPH(0.12, 16, 12), M3.ball());
  specks(g, 14, () => { const u = rr(-1, 1), th = rr(0, 6.28), s = Math.sqrt(1 - u * u); return [s * Math.cos(th) * 0.12, u * 0.12, s * Math.sin(th) * 0.12]; }, MAT.sugar, [0.015, 0.025]);
  return g;
}

/** a Colher de Pau da vovó (o poder do Mundo 3) */
export function buildWoodSpoon() {
  const root = new THREE.Group();
  const handle = group(root);
  add(handle, cached('wsHandle', () => new THREE.CylinderGeometry(0.11, 0.15, 5.2, 16)), M3.wood(), [0, 2.9, 0]);
  add(handle, SPH(0.15, 14, 10), M3.wood(), [0, 5.5, 0]);
  add(handle, cached('wsHole', () => new THREE.TorusGeometry(0.1, 0.03, 8, 16)), M3.woodDark(), [0, 5.2, 0], { r: [0, Math.PI / 2, 0] });
  // fitinha vermelha amarrada (a colher é da vovó!)
  add(handle, cached('wsRib', () => new THREE.TorusGeometry(0.14, 0.03, 6, 18)), MAT.red, [0, 4.6, 0], { r: [Math.PI / 2, 0, 0] });
  bow(handle, [0, 4.6, 0.15], MAT.red, 3);
  const bowl = group(root, [0, 0, 0]);
  add(bowl, SPH(0.55, 28, 18), M3.wood(), [0, 0, 0], { s: [0.75, 1, 0.24] });
  add(bowl, SPH(0.5, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), M3.woodDark(), [0, 0, 0.06], { s: [0.68, 0.92, 0.18], r: [Math.PI / 2, 0, 0], cast: false });
  // restinho de doce de leite na colher
  add(bowl, SPH(0.2, 14, 10), M3.caramel(), [0.05, -0.15, 0.1], { s: [1.2, 0.9, 0.3], cast: false });
  return { root, handle, bowl };
}
