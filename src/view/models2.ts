/**
 * Modelos do Mundo 2 (Pomar Cristalizado): os doces novos, os bichos novos, a Dona Lagarta
 * (lagarta → casulo → Borboleta-Rainha), o Tamanduá e a Espátula.
 * Mesmo estilo do Mundo 1: formas redondinhas, brilho de confeitaria, rostos grandes.
 * Sem `sheen`, sem `transmission`: o "translúcido" é falso (brilho + emissivo + um miolo claro).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { AntKind, SweetId } from '../data/defs';
import { add, cached, canvasTex, face, fluted, glossy, group, lerp, MAT, R, segment, SPH, sprite, std, taperTube, TEX, V3, type Face } from './kit';
import type { AntModel, Leg, SweetModel } from './models';

const once = <T>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
let seed = 11;
const rr = (a: number, b: number) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };

// ───────────────────────── texturas ─────────────────────────
export const TEX2 = {
  cello: once(() => canvasTex(128, 64, (g, w, h) => {
    g.fillStyle = 'rgba(255,255,240,0.55)'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(150,215,60,0.9)';
    for (let i = -2; i < 10; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16 + 7, 0); g.lineTo(i * 16 + 7 + 18, h); g.lineTo(i * 16 + 18, h); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(0, 0, w, 4);
  })),
  pot: once(() => canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#fff6ee'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e8263f'; for (let i = 0; i < 10; i++) g.fillRect((i * w) / 10, 0, w / 20, h);
    g.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 10; i++) g.fillRect((i * w) / 10 + 2, 0, 2, h);
  })),
  pacoca: once(() => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#d9a466'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) {
      const x = rr(0, w), y = rr(0, h), s = rr(1, 4.5);
      const k = rr(0, 1);
      g.fillStyle = k < 0.35 ? `rgba(150,92,40,${rr(0.3, 0.7)})` : k < 0.75 ? `rgba(242,205,150,${rr(0.4, 0.9)})` : `rgba(120,70,30,${rr(0.2, 0.5)})`;
      g.beginPath(); g.ellipse(x, y, s, s * rr(0.5, 1), rr(0, 3), 0, 7); g.fill();
    }
  })),
  pacocaBump: once(() => {
    const t = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 1600; i++) { const x = rr(0, w), y = rr(0, h), s = rr(1, 5); const v = Math.floor(rr(40, 230)); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
    }, false);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }),
  leaf: once(() => canvasTex(128, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const path = () => { g.beginPath(); g.moveTo(w / 2, h - 4); g.bezierCurveTo(w * 1.05, h * 0.72, w * 0.95, h * 0.2, w / 2, 3); g.bezierCurveTo(w * 0.05, h * 0.2, -w * 0.05, h * 0.72, w / 2, h - 4); g.closePath(); };
    path();
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#9fe060'); gr.addColorStop(0.5, '#5cb83a'); gr.addColorStop(1, '#3a8a2a');
    g.fillStyle = gr; g.fill();
    g.strokeStyle = 'rgba(30,90,20,0.9)'; g.lineWidth = 3; path(); g.stroke();
    g.strokeStyle = 'rgba(220,255,170,0.9)'; g.lineWidth = 4; g.beginPath(); g.moveTo(w / 2, h - 4); g.quadraticCurveTo(w * 0.52, h / 2, w / 2, 8); g.stroke();
    g.lineWidth = 2; g.strokeStyle = 'rgba(210,250,160,0.7)';
    for (let i = 1; i < 8; i++) { const y = h - 12 - i * (h / 9); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + s * w * 0.22, y - 10, w / 2 + s * w * 0.38, y - 26); g.stroke(); } }
    // mordidinhas (a saúva corta a folha)
    g.globalCompositeOperation = 'destination-out';
    g.beginPath(); g.arc(w * 0.98, h * 0.42, 14, 0, 7); g.fill();
    g.beginPath(); g.arc(w * 0.02, h * 0.62, 10, 0, 7); g.fill();
    g.globalCompositeOperation = 'source-over';
  })),
  wingF: once(() => canvasTex(512, 256, (g, w, h) => wingPaint(g, w, h, true))),
  wingH: once(() => canvasTex(512, 256, (g, w, h) => wingPaint(g, w, h, false))),
  silk: once(() => {
    const t = canvasTex(128, 256, (g, w, h) => {
      g.fillStyle = '#f6eeff'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) { const y = rr(0, h); g.strokeStyle = `rgba(${rr(200, 235)},${rr(180, 220)},255,${rr(0.3, 0.8)})`; g.lineWidth = rr(1, 3); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + rr(-12, 12), w * 0.7, y + rr(-12, 12), w, y + rr(-8, 8)); g.stroke(); }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }),
  note: once(() => canvasTex(64, 64, (g) => { g.font = '900 50px Fredoka, sans-serif'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#2a5a1a'; g.strokeText('♪', 32, 50); g.fillStyle = '#c8ff8a'; g.fillText('♪', 32, 50); })),
  steam: once(() => canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); })),
  pollen: once(() => canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,250,200,1)'); gr.addColorStop(0.3, 'rgba(255,220,90,0.8)'); gr.addColorStop(1, 'rgba(255,190,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(255,255,230,1)'; g.beginPath(); g.arc(32 + rr(-14, 14), 32 + rr(-14, 14), rr(1.5, 3.5), 0, 7); g.fill(); } })),
  scent: once(() => {
    const t = canvasTex(512, 32, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      for (let x = 0; x < w; x += 2) { const y = h / 2 + Math.sin(x * 0.05) * 6; const a = 0.35 + 0.35 * Math.sin(x * 0.11) ** 2; g.fillStyle = `rgba(255,${150 + Math.floor(60 * Math.sin(x * 0.02) ** 2)},210,${a})`; g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill(); }
      for (let i = 0; i < 28; i++) { const x = rr(0, w), y = rr(4, h - 4); g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.arc(x, y, rr(1, 2.2), 0, 7); g.fill(); }
    });
    t.wrapS = THREE.RepeatWrapping;
    return t;
  }),
  furStripe: once(() => canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#b89a7a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${rr(150, 210)},${rr(120, 170)},${rr(90, 130)},0.5)`; g.fillRect(rr(0, w), rr(0, h), rr(1, 3), rr(4, 10)); }
  })),
};

function wingPaint(g: CanvasRenderingContext2D, w: number, h: number, fore: boolean) {
  g.clearRect(0, 0, w, h);
  // contorno da asa: raiz na esquerda (x=0, y=h/2), ponta na direita
  const P = fore
    ? [[0, h * 0.42], [w * 0.25, h * 0.04], [w * 0.7, h * 0.0], [w * 0.98, h * 0.18], [w * 0.92, h * 0.62], [w * 0.55, h * 0.8], [w * 0.15, h * 0.68], [0, h * 0.56]]
    : [[0, h * 0.3], [w * 0.35, h * 0.08], [w * 0.75, h * 0.18], [w * 0.92, h * 0.5], [w * 0.8, h * 0.88], [w * 0.4, h * 0.98], [w * 0.1, h * 0.7], [0, h * 0.5]];
  const shape = () => { g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } g.closePath(); };
  shape();
  const gr = g.createRadialGradient(0, h / 2, 10, 0, h / 2, w);
  if (fore) { gr.addColorStop(0, '#7a2aa8'); gr.addColorStop(0.28, '#e84a9a'); gr.addColorStop(0.62, '#ff9a4a'); gr.addColorStop(1, '#ffd84a'); }
  else { gr.addColorStop(0, '#5a2a9a'); gr.addColorStop(0.35, '#b85ae8'); gr.addColorStop(0.75, '#ff8ac8'); gr.addColorStop(1, '#ffd0f0'); }
  g.fillStyle = gr; g.fill();
  g.save(); shape(); g.clip();
  // nervuras
  g.strokeStyle = 'rgba(40,10,50,0.55)'; g.lineWidth = 4;
  for (let i = 0; i < 6; i++) { const a = -0.7 + i * 0.28; g.beginPath(); g.moveTo(0, h / 2); g.quadraticCurveTo(w * 0.35, h / 2 + Math.sin(a) * h * 0.4, w * Math.cos(a) * 1.05, h / 2 + Math.sin(a) * h * 0.9); g.stroke(); }
  // olho / mancha
  if (!fore) { g.fillStyle = '#ffe36b'; g.beginPath(); g.arc(w * 0.58, h * 0.6, 26, 0, 7); g.fill(); g.fillStyle = '#5a1a7a'; g.beginPath(); g.arc(w * 0.58, h * 0.6, 15, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(w * 0.6, h * 0.56, 5, 0, 7); g.fill(); }
  else { for (const [x, y, r] of [[0.62, 0.32, 20], [0.4, 0.5, 13]]) { g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(w * x, h * y, r, 0, 7); g.fill(); } }
  g.restore();
  // borda escura com pintinhas brancas
  g.lineWidth = 16; g.strokeStyle = '#3a1240'; shape(); g.stroke();
  g.fillStyle = '#fff6fa';
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (a[0] < 5 && b[0] < 5) continue; for (let k = 0; k < 2; k++) { const t = (k + 0.5) / 2; g.beginPath(); g.arc(lerp(a[0], b[0], t), lerp(a[1], b[1], t), 4, 0, 7); g.fill(); } }
}

// ───────────────────────── materiais ─────────────────────────
export const M2 = {
  lemon: once(() => glossy(0xffd52a, 0.14, 1, { emissive: new THREE.Color(0xffa800), emissiveIntensity: 0.22 })),
  lemonCore: once(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.95, 0.55), transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })),
  cello: once(() => new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: TEX2.cello(), roughness: 0.15, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.4 })),
  shine: once(() => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false })),
  leafGreen: once(() => glossy(0x5cb83a, 0.4, 0.5)),
  pot: once(() => glossy(0xffffff, 0.22, 1, { map: TEX2.pot() })),
  potRed: once(() => glossy(0xe8263f, 0.22, 1)),
  metal: once(() => glossy(0xdfe4ec, 0.16, 1, { metalness: 0.85 })),
  popcorn: once(() => std(0xfff4dc, 0.75, { bumpMap: TEX.noise, bumpScale: 2 })),
  popHull: once(() => glossy(0xf0b040, 0.4, 0.6)),
  gummy: once(() => new THREE.MeshPhysicalMaterial({ color: 0xff2a62, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.04, emissive: new THREE.Color(0xc8103a), emissiveIntensity: 0.32, transparent: true, opacity: 0.88, envMapIntensity: 1.2 })),
  gummyCore: once(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.55, 0.8) })),
  pacoca: once(() => std(0xffffff, 0.92, { map: TEX2.pacoca(), bumpMap: TEX2.pacocaBump(), bumpScale: 3.5 })),
  crumb: once(() => std(0xd9a466, 0.95, { bumpMap: TEX.noise, bumpScale: 2 })),
  crumbDark: once(() => std(0xb27a40, 0.95, { bumpMap: TEX.noise, bumpScale: 2 })),
  crumbLight: once(() => std(0xf0c890, 0.9, { bumpMap: TEX.noise, bumpScale: 2 })),
  kraft: once(() => std(0xc89a5a, 0.75, { side: THREE.DoubleSide, bumpMap: TEX.noise, bumpScale: 0.8 })),
  // bichos
  scout: once(() => glossy(0xd8602a, 0.3, 1)), scoutDark: once(() => glossy(0x7a2a10, 0.4, 0.8)),
  band: once(() => std(0xff6f9a, 0.6, { map: stripeTex('#ff6f9a', '#ffffff') })),
  sauva: once(() => glossy(0x8a3016, 0.32, 1)), sauvaDark: once(() => glossy(0x4a160a, 0.4, 0.8)),
  leaf: once(() => new THREE.MeshStandardMaterial({ map: TEX2.leaf(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.55, envMapIntensity: 0.4, emissive: new THREE.Color(0x1a4a10), emissiveIntensity: 0.25 })),
  soldier: once(() => glossy(0x6e1a10, 0.28, 1)), soldierDark: once(() => glossy(0x3a0c06, 0.35, 0.9)), helmetPlate: once(() => glossy(0x4a1a0e, 0.18, 1, { metalness: 0.25 })),
  cricket: once(() => glossy(0x6cc43a, 0.32, 1)), cricketDark: once(() => glossy(0x3a7a1e, 0.38, 0.8)), cricketBelly: once(() => glossy(0xc8f08a, 0.4, 0.6)),
  cricketWing: once(() => glossy(0x9ad86a, 0.3, 0.8, { transparent: true, opacity: 0.8, side: THREE.DoubleSide })),
  // Dona Lagarta
  cat: once(() => glossy(0x9ad84a, 0.32, 0.9)), catBelly: once(() => glossy(0xe8f8a8, 0.45, 0.5)), catSpot: once(() => glossy(0x9a4ad8, 0.25, 1, { emissive: new THREE.Color(0x5a1a9a), emissiveIntensity: 0.3 })),
  catHead: once(() => glossy(0xb4e85a, 0.3, 0.9)), catFoot: once(() => glossy(0x4a7a2a, 0.4, 0.6)),
  straw: once(() => std(0xf2d48a, 0.8, { bumpMap: TEX.noise, bumpScale: 2.5 })),
  silk: once(() => new THREE.MeshStandardMaterial({ color: 0xffffff, map: TEX2.silk(), bumpMap: TEX2.silk(), bumpScale: 2, roughness: 0.42, emissive: new THREE.Color(0xa060ff), emissiveIntensity: 0.25, envMapIntensity: 0.9 })),
  silkThread: once(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.3, 1.6) })),
  wingF: once(() => new THREE.MeshStandardMaterial({ map: TEX2.wingF(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.45, emissive: new THREE.Color(0xffffff), emissiveMap: TEX2.wingF(), emissiveIntensity: 0.38, envMapIntensity: 0.6 })),
  wingH: once(() => new THREE.MeshStandardMaterial({ map: TEX2.wingH(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.45, emissive: new THREE.Color(0xffffff), emissiveMap: TEX2.wingH(), emissiveIntensity: 0.38, envMapIntensity: 0.6 })),
  bfly: once(() => glossy(0x3a1a4a, 0.3, 1)),
  // tamanduá
  fur: once(() => std(0xc2a482, 0.85, { bumpMap: TEX.noise, bumpScale: 2.5 })),
  furDark: once(() => std(0x3a2a22, 0.8, { bumpMap: TEX.noise, bumpScale: 2 })),
  furLight: once(() => std(0xfff4e6, 0.85, { bumpMap: TEX.noise, bumpScale: 2 })),
  nose: once(() => glossy(0x2a1a1a, 0.2, 1)),
  tongue: once(() => glossy(0xff7aa0, 0.2, 1, { emissive: new THREE.Color(0xff3a6a), emissiveIntensity: 0.18 })),
  // espátula
  blade: once(() => glossy(0xe8ecf2, 0.12, 1, { metalness: 0.9 })),
  handle: once(() => glossy(0xb06a3a, 0.4, 0.6, { bumpMap: TEX.noise, bumpScale: 1 })),
};
function stripeTex(a: string, b: string) { return canvasTex(64, 16, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; g.fillRect(0, h * 0.4, w, h * 0.2); }); }

// ───────────────────────── geometrias ─────────────────────────
/** funil enrugado e torcido (as pontas do papel da bala) */
function crinkle(rt: number, rb: number, h: number, n: number, amp: number, twist: number) {
  return cached(`crk${rt}_${rb}_${h}_${n}_${amp}_${twist}`, () => {
    const g = new THREE.CylinderGeometry(rt, rb, h, 48, 6, true);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const t = (y + h / 2) / h; // 0 embaixo, 1 em cima
      const r = Math.hypot(x, z) || 1, a = Math.atan2(z, x) + twist * t;
      const k = r + amp * t * Math.cos(a * n) + amp * 0.4 * t * Math.sin(a * n * 2.3);
      p.setX(i, Math.cos(a) * k); p.setZ(i, Math.sin(a) * k);
    }
    g.computeVertexNormals();
    return g;
  });
}
/** pedacinhos irregulares de farelo (um só desenho, várias cópias) */
export function crumbGeo() { return cached('crumbGeo', () => { const g = new THREE.DodecahedronGeometry(1, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.75 + ((i * 7919) % 13) / 26; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.7, p.getZ(i) * k); } g.computeVertexNormals(); return g; }); }
/** uma pipoca: várias bolinhas fundidas */
export function popGeo() {
  return cached('popGeo', () => {
    const parts: THREE.BufferGeometry[] = [];
    const pts = [[0, 0, 0, 0.07], [0.055, 0.03, 0.01, 0.055], [-0.05, 0.035, -0.02, 0.055], [0.01, 0.065, 0.03, 0.05], [0.0, -0.02, 0.05, 0.048], [-0.02, 0.02, -0.055, 0.045]];
    for (const [x, y, z, r] of pts) { const s = new THREE.SphereGeometry(r, 10, 8); s.translate(x, y, z); parts.push(s); }
    const g = mergeGeometries(parts)!;
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const n = 1 + Math.sin(p.getX(i) * 90) * 0.05 + Math.cos(p.getZ(i) * 80) * 0.05; p.setXYZ(i, p.getX(i) * n, p.getY(i) * n, p.getZ(i) * n); }
    g.computeVertexNormals();
    return g;
  });
}
function shineDot(parent: THREE.Object3D, p: [number, number, number], s: [number, number, number], r: [number, number, number] = [0, 0, 0]) {
  return add(parent, SPH(1, 12, 8), M2.shine(), p, { s, r, cast: false, recv: false });
}
/** sementinhas/cristais espalhados por uma superfície de revolução */
function crystals(parent: THREE.Object3D, n: number, profile: (t: number) => [number, number], geo: THREE.BufferGeometry, mat: THREE.Material, size: [number, number], t0 = 0, t1 = 1) {
  const im = new THREE.InstancedMesh(geo, mat, n);
  const d = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const t = rr(t0, t1), a = rr(0, Math.PI * 2);
    const [r, y] = profile(t);
    d.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    d.rotation.set(rr(0, 3), rr(0, 3), rr(0, 3));
    d.scale.setScalar(rr(size[0], size[1]));
    d.updateMatrix(); im.setMatrixAt(i, d.matrix);
  }
  im.castShadow = false;
  parent.add(im);
  return im;
}

// ───────────────────────── doces ─────────────────────────
function limao(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const candy = group(body, [0, 0.2, 0]);
  add(candy, SPH(1, 36, 26), M2.lemon(), [0, 0, 0], { s: [0.245, 0.19, 0.2] });
  // miolo claro (finge a bala translúcida)
  add(candy, SPH(1, 20, 14), M2.lemonCore(), [0, 0.02, 0.06], { s: [0.15, 0.12, 0.12], cast: false });
  shineDot(candy, [-0.09, 0.12, 0.12], [0.06, 0.025, 0.02], [0.4, -0.3, 0.5]);
  shineDot(candy, [-0.15, 0.06, 0.12], [0.018, 0.012, 0.01]);
  // papel torcido nas pontas
  const fans: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const w = group(candy, [s * 0.215, 0, 0]);
    w.rotation.z = -s * Math.PI / 2;
    add(w, crinkle(0.032, 0.075, 0.07, 9, 0.006, 1.4), M2.cello(), [0, 0.03, 0], { cast: false });
    const fan = group(w, [0, 0.065, 0]);
    add(fan, crinkle(0.17, 0.032, 0.16, 11, 0.045, 1.8), M2.cello(), [0, 0.08, 0], { cast: false });
    fans.push(fan);
  }
  // folhinha de limão
  const leaf = group(candy, [0.04, 0.18, -0.02]);
  add(leaf, SPH(1, 14, 10), M2.leafGreen(), [0.05, 0.02, 0], { s: [0.08, 0.016, 0.04], r: [0, 0.3, 0.35] });
  add(leaf, cached('lmst', () => new THREE.CylinderGeometry(0.008, 0.01, 0.05, 6)), MAT.stem, [0, 0.0, 0], { r: [0, 0, -0.5] });
  const f = face(candy, { y: 0.0, z: 0.178, gap: 0.078, r: 0.054, smile: 0.026, lidColor: 0xe8b41a, brows: true, browMat: glossy(0x8a6a10, 0.4, 0.5) });
  // boquinha azeda (biquinho)
  if (f.mouth) { f.mouth.removeFromParent(); }
  const pucker = add(f.g, cached('pucker', () => new THREE.TorusGeometry(0.017, 0.009, 8, 18)), MAT.mouth, [0.006, -0.068, 0.012], { s: [1, 0.8, 1], cast: false });
  f.mouth = pucker;
  return { root, body, p: { candy, fanL: fans[0], fanR: fans[1], leaf }, face: f };
}

function pipoqueira(caramel = false): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const pot = group(body);
  const popM = caramel ? glossy(0xe8a040, 0.25, 1, { bumpMap: TEX.noise, bumpScale: 1.5, emissive: new THREE.Color(0x8a4a10), emissiveIntensity: 0.15 }) : M2.popcorn();
  const prof = [[0, 0.05], [0.17, 0.05], [0.215, 0.09], [0.24, 0.17], [0.238, 0.26], [0.222, 0.335], [0.232, 0.355], [0.235, 0.37]].map(([x, y]) => new THREE.Vector2(x, y));
  add(pot, cached('pot', () => new THREE.LatheGeometry(prof, 40)), M2.pot());
  add(pot, cached('potRim', () => new THREE.TorusGeometry(0.232, 0.016, 8, 40)), M2.metal(), [0, 0.365, 0], { r: [Math.PI / 2, 0, 0] });
  add(pot, cached('potBand', () => new THREE.TorusGeometry(0.205, 0.012, 8, 40)), M2.potRed(), [0, 0.085, 0], { r: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; add(pot, SPH(0.045, 12, 10), M2.potRed(), [Math.cos(a) * 0.15, 0.035, Math.sin(a) * 0.15], { s: [1, 0.8, 1] }); }
  for (const s of [-1, 1]) add(pot, cached('potH', () => new THREE.TorusGeometry(0.06, 0.016, 8, 16, Math.PI)), M2.metal(), [s * 0.245, 0.28, 0], { r: [0, 0, -s * Math.PI / 2] });
  // pipocas espiando pela borda
  const peek = group(pot, [0, 0.37, 0]);
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; add(peek, popGeo(), popM, [Math.cos(a) * 0.18, 0.01, Math.sin(a) * 0.18], { r: [rr(0, 3), rr(0, 3), 0], s: [0.85, 0.85, 0.85] }); }
  // tampa
  const lid = group(pot, [0, 0.375, 0]);
  add(lid, SPH(0.235, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), M2.metal(), [0, 0, 0], { s: [1, 0.42, 1] });
  add(lid, cached('lidRim', () => new THREE.TorusGeometry(0.235, 0.012, 6, 40)), M2.metal(), [0, 0.0, 0], { r: [Math.PI / 2, 0, 0] });
  add(lid, cached('knobS', () => new THREE.CylinderGeometry(0.018, 0.024, 0.05, 10)), M2.metal(), [0, 0.11, 0]);
  add(lid, SPH(0.045, 16, 12), M2.potRed(), [0, 0.15, 0]);
  shineDot(lid, [-0.08, 0.08, 0.06], [0.05, 0.012, 0.025], [0.3, 0.6, 0.3]);
  const f = face(pot, { y: 0.2, z: 0.232, gap: 0.085, r: 0.058, smile: 0.034, brows: true, browMat: glossy(0x8a1020, 0.4, 0.5) });
  if (caramel) {
    // casou com o doce de leite: calda escorrendo pela tampa, laço e véu
    const cm = glossy(0xc8782a, 0.12, 1, { emissive: new THREE.Color(0x6a2a08), emissiveIntensity: 0.18 });
    add(lid, SPH(0.2, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2.6), cm, [0, 0.012, 0], { s: [1, 0.45, 1], cast: false });
    for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.2; add(pot, cached('pcDrip', () => new THREE.CapsuleGeometry(0.016, 0.05 + (i % 3) * 0.02, 4, 8)), cm, [Math.cos(a) * 0.236, 0.34 - (i % 3) * 0.015, Math.sin(a) * 0.236], { cast: false }); }
    const bw = group(lid, [0.12, 0.1, 0.12]); bw.rotation.set(0.3, 0.6, -0.3);
    for (const k of [-1, 1]) add(bw, cached('bpBow', () => new THREE.ConeGeometry(0.035, 0.065, 12)), MAT.ribbon, [k * 0.032, 0, 0], { r: [0, 0, k * Math.PI / 2] });
    add(bw, SPH(0.017, 8, 6), MAT.pearl);
    add(lid, SPH(0.24, 20, 10, Math.PI * 1.05, Math.PI * 0.9, 0.15, 1.35), MAT.veil, [0, 0.0, -0.02], { s: [1.05, 0.9, 1.1], r: [-0.25, 0, 0.15], cast: false });
  }
  return { root, body, p: { pot, lid, peek }, face: f };
}

function jujuba(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const gum = group(body);
  const P: [number, number][] = [[0, 0], [0.235, 0], [0.252, 0.025], [0.25, 0.1], [0.235, 0.18], [0.2, 0.26], [0.145, 0.32], [0.075, 0.355], [0, 0.365]];
  const prof = (t: number): [number, number] => { const f = t * (P.length - 2) + 1; const i = Math.min(P.length - 2, Math.floor(f)); const u = f - i; return [lerp(P[i][0], P[i + 1][0], u), lerp(P[i][1], P[i + 1][1], u)]; };
  const pts = P.map(([x, y]) => new THREE.Vector2(x, y));
  add(gum, cached('gumO', () => new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(28), 40)), M2.gummy());
  add(gum, cached('gumI', () => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map((v) => v.clone().multiplyScalar(0.72))).getPoints(16), 20)), M2.gummyCore(), [0, 0.04, 0], { cast: false });
  crystals(gum, 130, (t) => { const [r, y] = prof(t); return [r + 0.004, y]; }, cached('sugC', () => new THREE.BoxGeometry(0.02, 0.02, 0.02)), MAT.sugar, [0.55, 1.15], 0.05, 1);
  shineDot(gum, [-0.08, 0.29, 0.1], [0.07, 0.025, 0.035], [0.5, -0.4, 0.4]);
  shineDot(gum, [0.14, 0.12, 0.17], [0.02, 0.04, 0.01], [0, 0.6, 0]);
  const f = face(gum, { y: 0.16, z: 0.238, gap: 0.08, r: 0.058, smile: 0.034 });
  return { root, body, p: { gum }, face: f };
}

function pacoca(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const block = group(body);
  const geo = cached('pacocaBlk', () => {
    const s = 0.25, c = 0.05;
    const sh = new THREE.Shape();
    sh.moveTo(-s + c, -s); sh.lineTo(s - c, -s); sh.quadraticCurveTo(s, -s, s, -s + c); sh.lineTo(s, s - c); sh.quadraticCurveTo(s, s, s - c, s); sh.lineTo(-s + c, s); sh.quadraticCurveTo(-s, s, -s, s - c); sh.lineTo(-s, -s + c); sh.quadraticCurveTo(-s, -s, -s + c, -s);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 3, curveSegments: 4 });
    g.rotateX(-Math.PI / 2); g.translate(0, 0.035, 0);
    // bordas esfareladas
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const e = Math.max(Math.abs(x), Math.abs(z)) > 0.24 ? 1 : 0; const n = Math.sin(x * 61 + z * 37) * Math.cos(z * 53 - y * 41); p.setXYZ(i, x + e * n * 0.012, y + n * 0.006, z + e * n * 0.012); }
    g.computeVertexNormals();
    // uv: topo em 0..1; lados com o farelo "em pé"
    const uv = g.attributes.uv, nr = g.attributes.normal;
    for (let i = 0; i < uv.count; i++) { if (Math.abs(nr.getY(i)) > 0.6) uv.setXY(i, p.getX(i) * 2 + 0.5, p.getZ(i) * 2 + 0.5); else uv.setXY(i, (p.getX(i) + p.getZ(i)) * 2 + 0.5, p.getY(i) * 2); }
    return g;
  });
  add(block, geo, M2.pacoca());
  // farelinhos em volta
  const im = new THREE.InstancedMesh(crumbGeo(), M2.crumb(), 14);
  const d = new THREE.Object3D();
  for (let i = 0; i < 14; i++) { const a = rr(0, 6.28), r = rr(0.3, 0.36); d.position.set(Math.cos(a) * r, 0.008, Math.sin(a) * r); d.rotation.set(rr(0, 3), rr(0, 3), rr(0, 3)); d.scale.setScalar(rr(0.012, 0.024)); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }
  im.castShadow = false; body.add(im);
  // pilha esfarelada (aparece quando uma formiga pisa)
  const pile = group(body);
  const chunks: THREE.Mesh[] = [];
  const mats = [M2.crumb(), M2.crumbDark(), M2.crumbLight()];
  for (let i = 0; i < 16; i++) {
    const big = i < 7;
    const m = add(pile, crumbGeo(), mats[i % 3], [0, 0, 0], { s: [1, 1, 1] });
    const a = rr(0, 6.28), r = big ? rr(0.04, 0.17) : rr(0.15, 0.3);
    m.userData.home = new V3(Math.cos(a) * r, big ? rr(0.03, 0.08) : 0.02, Math.sin(a) * r);
    m.userData.rest = new V3(rr(-0.18, 0.18), rr(0.03, 0.09), rr(-0.18, 0.18));
    m.userData.size = big ? rr(0.06, 0.085) : rr(0.028, 0.045);
    m.userData.spin = new V3(rr(-3, 3), rr(-3, 3), rr(-3, 3));
    m.scale.setScalar(m.userData.size);
    m.position.copy(m.userData.home);
    chunks.push(m);
  }
  pile.visible = false;
  // rosto no topo, olhando para cima (para a câmera)
  const fg = group(body, [0, 0.142, 0.06]);
  fg.rotation.x = -1.05;
  const f = face(fg, { y: 0.0, z: 0.0, gap: 0.085, r: 0.058, smile: 0.034, brows: true, lidColor: 0xb8823e, browMat: glossy(0x6a3a14, 0.4, 0.5) });
  if (f.mouth) { f.mouth.rotation.z = Math.PI + 0.28; f.mouth.position.x = 0.012; }
  return { root, body, p: { block, pile, fg, ...Object.fromEntries(chunks.map((c, i) => ['c' + i, c])) }, face: f };
}

function brigPacoca(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const cup = group(body);
  add(cup, fluted(0.22, 0.17, 0.1, 22, 0.01), M2.kraft(), [0, 0.05, 0]);
  add(cup, cached('circK', () => new THREE.CircleGeometry(0.17, 28)), M2.kraft(), [0, 0.003, 0], { r: [-Math.PI / 2, 0, 0] });
  const ball = group(body, [0, 0.25, 0]);
  add(ball, SPH(0.22, 32, 24), MAT.choc);
  // farelo de paçoca grudado
  const mats = [M2.crumb(), M2.crumbLight(), M2.crumbDark()];
  mats.forEach((m, k) => {
    const n = 70;
    const im = new THREE.InstancedMesh(crumbGeo(), m, n);
    const d = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      let u; do { u = rr(-1, 1); } while (u < -0.45);
      const th = rr(0, 6.28), s = Math.sqrt(1 - u * u);
      const nrm = new V3(s * Math.cos(th), u, s * Math.sin(th));
      // deixa o rostinho livre
      if (nrm.z > 0.55 && nrm.y < 0.45 && nrm.y > -0.35) { i--; continue; }
      d.position.copy(nrm).multiplyScalar(0.222);
      d.rotation.set(rr(0, 3), rr(0, 3), rr(0, 3));
      d.scale.setScalar(rr(0.013, 0.026) * (k === 2 ? 0.8 : 1));
      d.updateMatrix(); im.setMatrixAt(i, d.matrix);
    }
    im.castShadow = false;
    ball.add(im);
  });
  const f = face(ball, { y: 0.03, z: 0.196, gap: 0.075, r: 0.058, smile: 0.03, lidColor: 0x3a1a0e, brows: true });
  // lacinho e um véu pequenino (são casados!)
  const bow = group(ball, [0.08, 0.19, 0.06]); bow.rotation.set(0.3, 0, -0.4);
  for (const s of [-1, 1]) add(bow, cached('bpBow', () => new THREE.ConeGeometry(0.035, 0.065, 12)), MAT.ribbon, [s * 0.032, 0, 0], { r: [0, 0, s * Math.PI / 2] });
  add(bow, SPH(0.017, 8, 6), MAT.pearl);
  add(ball, SPH(0.24, 20, 10, Math.PI * 1.05, Math.PI * 0.9, 0.15, 1.35), MAT.veil, [0, 0.02, -0.02], { s: [1.05, 1.12, 1.1], r: [-0.25, 0, 0.15], cast: false });
  for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45; add(ball, SPH(0.014, 8, 6), MAT.pearl, [Math.sin(a) * 0.17, 0.16 + Math.cos(a) * 0.03, -0.1 + Math.cos(a) * 0.04], { cast: false }); }
  return { root, body, p: { ball, cup, bow }, face: f };
}

const SWEET2: Partial<Record<SweetId, () => SweetModel>> = { limao, pipoqueira: () => pipoqueira(false), pipocaCaramelada: () => pipoqueira(true), jujuba, pacoca, brigPacoca };
export function buildSweet2(id: SweetId): SweetModel | null { return SWEET2[id]?.() ?? null; }

/** a pipoca voando */
export function buildPopShot() {
  const g = new THREE.Group();
  add(g, popGeo(), M2.popcorn(), [0, 0, 0], { s: [2.3, 2.3, 2.3] });
  add(g, SPH(0.03, 8, 6), M2.popHull(), [0.02, -0.07, 0.04], { s: [1, 0.5, 1] });
  return g;
}

// ───────────────────────── bichos ─────────────────────────
interface AntParams { M: THREE.MeshPhysicalMaterial; D: THREE.MeshPhysicalMaterial; abd: [number, number, number]; abdR: number; thor: [number, number, number]; headR: number; legLen: number; legR: number; scale: number; brows: boolean; mand: number }
function antBase(kind: AntKind, o: AntParams): AntModel {
  const root = new THREE.Group(), body = group(root, [0, 0.24, 0]);
  const M = o.M.clone(), D = o.D.clone();
  body.scale.setScalar(o.scale);
  const abdomen = group(body, [-0.32, 0.04, 0]);
  add(abdomen, SPH(o.abdR), M, [0, 0, 0], { s: o.abd });
  add(body, SPH(0.05, 12, 10), M, [-0.14, 0.01, 0]);
  add(body, SPH(0.085), M, [-0.03, 0.02, 0], { s: o.thor });
  const head = group(body, [0.17, 0.08, 0]);
  add(head, SPH(o.headR), M, [0, 0, 0], { s: [1, 0.95, 1.05] });
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.75, Math.PI / 2, 0);
  const k = o.headR / 0.155;
  const f = face(fh, { y: 0.05 * k, z: 0.115 * k, gap: 0.062 * k, r: 0.056 * k, smile: 0.028 * k, brows: o.brows, browMat: D });
  const antennae: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const g = group(head, [0.0, 0.11 * k, s * 0.06 * k]);
    add(g, cached(`ant2${s}`, () => taperTube([new V3(0, 0, 0), new V3(0.03, 0.1, s * 0.03), new V3(0.12, 0.17, s * 0.07)], 14, 6, (t) => lerp(0.012, 0.008, t))), D);
    add(g, SPH(0.028, 10, 8), M, [0.12, 0.17, s * 0.07]);
    antennae.push(g);
  }
  const mands: THREE.Object3D[] = [];
  for (const s of [-1, 1]) mands.push(add(head, cached('mand', () => new THREE.ConeGeometry(0.025, 0.08, 8)), D, [0.15 * k, -0.06 * k, s * 0.04 * k], { r: [0, 0, -Math.PI / 2 - 0.4], s: [o.mand, o.mand, o.mand] }));
  const legs: Leg[] = [];
  [0.04, -0.03, -0.1].forEach((x, i) => {
    for (const s of [-1, 1]) {
      const hip = group(body, [x, -0.01, s * 0.06]);
      const L = o.legLen;
      const knee = new V3((i - 1) * -0.05 * L, 0.08 * L + 0.01, s * 0.15 * L), foot = new V3((i - 1) * -0.12 * L, -0.21 - (L - 1) * 0.02, s * 0.25 * L);
      segment(hip, new V3(0, 0, 0), knee, 0.016 * o.legR, D);
      segment(hip, knee, foot, 0.013 * o.legR, D);
      legs.push({ hip, s, i, ph: (i % 2 === 0) === (s > 0) ? 0 : Math.PI });
    }
  });
  void kind;
  return { root, body, head, face: f, legs, antennae, cap: null, p: { abdomen, fh, mandL: mands[0], mandR: mands[1] }, mats: [M, D] };
}

function batedora(): AntModel {
  const m = antBase('batedora', { M: M2.scout(), D: M2.scoutDark(), abd: [1.15, 0.82, 0.86], abdR: 0.14, thor: [1.5, 0.85, 0.85], headR: 0.145, legLen: 1.07, legR: 0.95, scale: 1.0, brows: true, mand: 0.8 });
  // faixa de cabeça (esportista!) com as pontinhas soltas
  const band = group(m.head, [-0.03, 0.07, 0]); band.rotation.z = 1.05;
  add(band, cached('hband', () => new THREE.TorusGeometry(0.128, 0.024, 8, 28)), M2.band(), [0, 0, 0], { r: [Math.PI / 2, 0, 0] });
  const tail = group(band, [-0.13, 0, 0]);
  for (const s of [-1, 1]) add(tail, cached('hbt', () => new THREE.CapsuleGeometry(0.014, 0.08, 3, 6)), M2.band(), [-0.05, -0.02, s * 0.025], { r: [s * 0.4, 0, 1.2] });
  // apito no cordão
  const whistle = group(m.body, [0.12, -0.04, 0.0]);
  add(whistle, cached('cord', () => new THREE.TorusGeometry(0.07, 0.005, 4, 20, Math.PI)), MAT.white, [0, 0.05, 0], { r: [0, Math.PI / 2, Math.PI] , cast: false });
  const wh = group(whistle, [0.0, -0.025, 0]);
  add(wh, cached('wh2', () => new THREE.CylinderGeometry(0.016, 0.02, 0.05, 10)), MAT.brass, [0, 0, 0], { r: [0, 0, Math.PI / 2] });
  add(wh, SPH(0.022, 10, 8), MAT.brass, [-0.02, -0.005, 0]);
  m.p.band = band; m.p.tail = tail; m.p.whistle = wh;
  return m;
}

function sauva(): AntModel {
  const m = antBase('sauva', { M: M2.sauva(), D: M2.sauvaDark(), abd: [1.25, 1.0, 1.05], abdR: 0.16, thor: [1.45, 1.05, 1.0], headR: 0.165, legLen: 1, legR: 1.1, scale: 1.05, brows: true, mand: 1.5 });
  // espinhos nas costas
  for (const [x, z] of [[-0.06, 0.04], [-0.06, -0.04], [0.02, 0.05], [0.02, -0.05]]) add(m.body, cached('spine', () => new THREE.ConeGeometry(0.018, 0.07, 6)), m.mats[1], [x, 0.11, z], { r: [z * 6, 0, 0.3] });
  for (const s of [-1, 1]) add(m.head, cached('hspine', () => new THREE.ConeGeometry(0.02, 0.08, 6)), m.mats[1], [-0.06, 0.12, s * 0.07], { r: [s * 0.5, 0, 0.5] });
  // a folha: segurada pelas mandíbulas, levantada como escudo/vela
  const cap = group(m.head, [0.13, -0.02, 0]);
  const leaf = group(cap, [0, 0, 0]);
  const geo = cached('leafG', () => {
    const g = new THREE.PlaneGeometry(0.5, 0.74, 6, 10);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, -x * x * 0.9 + Math.sin(y * 6) * 0.015); }
    g.translate(0, 0.37, 0);
    g.computeVertexNormals();
    return g;
  });
  const lm = add(leaf, geo, M2.leaf(), [0, 0, 0], { r: [0, 0, 0] });
  lm.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: TEX2.leaf(), alphaTest: 0.5 });
  add(leaf, cached('lstem', () => new THREE.CylinderGeometry(0.008, 0.01, 0.12, 6)), MAT.stem, [0, -0.02, 0]);
  leaf.rotation.set(0.12, -0.55, -0.42); // em pé, inclinada para a frente e virada para a câmera
  return { ...m, cap, p: { ...m.p, leaf } };
}

function soldado(): AntModel {
  const m = antBase('soldado', { M: M2.soldier(), D: M2.soldierDark(), abd: [1.3, 1.05, 1.1], abdR: 0.165, thor: [1.4, 1.2, 1.15], headR: 0.2, legLen: 1.05, legR: 1.45, scale: 1.25, brows: true, mand: 0.01 });
  // capacete: placa escura com crista
  const helm = group(m.head, [-0.03, 0.02, 0]); helm.rotation.z = 0.55;
  add(helm, SPH(0.212, 26, 12, 0, Math.PI * 2, 0, 0.95), M2.helmetPlate(), [0, 0, 0], { s: [1.08, 1.0, 1.08] });
  add(helm, cached('helmRim', () => new THREE.TorusGeometry(0.17, 0.02, 6, 28)), M2.helmetPlate(), [0, 0.12, 0], { r: [Math.PI / 2, 0, 0], s: [1.1, 1.1, 1] });
  add(helm, cached('crest', () => new THREE.TorusGeometry(0.205, 0.02, 6, 24, Math.PI * 0.6)), M2.helmetPlate(), [0, 0.0, 0], { r: [0, 0, Math.PI * 0.2] });
  // band-aid (já brigou muito)
  const ba = group(helm, [-0.02, 0.2, 0.08]); ba.rotation.set(0.4, 0, 0.3);
  add(ba, cached('band1', () => new THREE.BoxGeometry(0.1, 0.008, 0.03)), std(0xf0c8a0, 0.7), [0, 0, 0], { r: [0, 0.7, 0] });
  add(ba, cached('band1', () => new THREE.BoxGeometry(0.1, 0.008, 0.03)), std(0xf0c8a0, 0.7), [0, 0.002, 0], { r: [0, -0.7, 0] });
  // mandíbulas enormes e curvas
  const jaws: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const j = group(m.head, [0.16, -0.07, s * 0.05]);
    add(j, cached(`jaw${s}`, () => taperTube([new V3(0, 0, 0), new V3(0.09, -0.01, s * 0.05), new V3(0.17, 0.0, s * 0.02), new V3(0.2, 0.01, -s * 0.04)], 14, 7, (t) => lerp(0.032, 0.008, t))), m.mats[1]);
    for (let k = 0; k < 2; k++) add(j, cached('tooth', () => new THREE.ConeGeometry(0.012, 0.03, 5)), m.mats[1], [0.1 + k * 0.04, 0.0, s * (0.03 - k * 0.02)], { r: [0, 0, 0], cast: false });
    jaws.push(j);
  }
  m.p.mandL.visible = false; m.p.mandR.visible = false;
  m.p.jawL = jaws[0]; m.p.jawR = jaws[1]; m.p.helm = helm;
  return m;
}

function grilo(): AntModel {
  const root = new THREE.Group(), body = group(root, [0, 0.22, 0]);
  const M = M2.cricket().clone(), D = M2.cricketDark().clone(), B = M2.cricketBelly();
  body.scale.setScalar(1.1);
  // corpo comprido
  add(body, cached('crBody', () => new THREE.CapsuleGeometry(0.11, 0.32, 8, 16)), M, [-0.12, 0.02, 0], { r: [0, 0, Math.PI / 2 + 0.12] });
  add(body, cached('crBelly', () => new THREE.CapsuleGeometry(0.095, 0.28, 8, 14)), B, [-0.12, -0.02, 0], { r: [0, 0, Math.PI / 2 + 0.12], s: [1, 1, 0.9] });
  // asas dobradas nas costas
  const wings: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const w = group(body, [0.02, 0.1, s * 0.035]);
    add(w, SPH(1, 16, 8), M2.cricketWing(), [-0.17, 0, 0], { s: [0.22, 0.025, 0.07], cast: false });
    w.rotation.set(s * 0.18, 0, -0.1);
    wings.push(w);
  }
  // cabeça grande
  const head = group(body, [0.17, 0.08, 0]);
  add(head, SPH(0.135, 24, 18), M, [0, 0, 0], { s: [1, 1.05, 1] });
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.6, Math.PI / 2, 0);
  const f = face(fh, { y: 0.03, z: 0.1, gap: 0.062, r: 0.058, smile: 0.026, brows: false });
  // antenas bem compridas para trás
  const antennae: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const g = group(head, [0.08, 0.09, s * 0.05]);
    add(g, cached(`crAnt${s}`, () => taperTube([new V3(0, 0, 0), new V3(0.06, 0.18, s * 0.06), new V3(-0.05, 0.36, s * 0.14), new V3(-0.3, 0.44, s * 0.2), new V3(-0.55, 0.4, s * 0.24)], 30, 5, (t) => lerp(0.01, 0.004, t))), D);
    antennae.push(g);
  }
  // 4 perninhas da frente (as de andar)
  const legs: Leg[] = [];
  [0.1, 0.0].forEach((x, i) => {
    for (const s of [-1, 1]) {
      const hip = group(body, [x, -0.04, s * 0.06]);
      const knee = new V3(0.06 - i * 0.08, 0.04, s * 0.13), foot = new V3(0.1 - i * 0.14, -0.17, s * 0.2);
      segment(hip, new V3(0, 0, 0), knee, 0.014, D); segment(hip, knee, foot, 0.012, D);
      legs.push({ hip, s, i, ph: (i % 2 === 0) === (s > 0) ? 0 : Math.PI });
    }
  });
  // pernas de trás: coxa grossa para cima, canela para trás (as de pular)
  const hind: { hip: THREE.Group; knee: THREE.Group }[] = [];
  for (const s of [-1, 1]) {
    const hip = group(body, [-0.04, -0.03, s * 0.1]);
    add(hip, SPH(0.045, 12, 10), M, [0, 0, s * 0.01]);
    add(hip, cached(`femur${s}`, () => taperTube([new V3(0, 0, 0), new V3(-0.1, 0.12, s * 0.05), new V3(-0.2, 0.2, s * 0.075), new V3(-0.29, 0.22, s * 0.08)], 12, 8, (t) => 0.04 * Math.sin(Math.PI * (0.25 + t * 0.6)) + 0.013)), M);
    add(hip, cached(`femurS${s}`, () => taperTube([new V3(-0.02, 0.03, s * 0.03), new V3(-0.1, 0.13, s * 0.065), new V3(-0.2, 0.2, s * 0.085)], 10, 6, () => 0.012)), D);
    const knee = group(hip, [-0.29, 0.22, s * 0.08]);
    add(knee, SPH(0.022, 8, 6), D);
    add(knee, cached('tibia', () => taperTube([new V3(0, 0, 0), new V3(0.02, -0.15, 0), new V3(0.04, -0.33, 0)], 10, 6, () => 0.012)), D);
    add(knee, SPH(0.022, 8, 6), D, [0.05, -0.34, 0], { s: [1.6, 0.6, 1] });
    for (let k = 0; k < 3; k++) add(knee, cached('crSp', () => new THREE.ConeGeometry(0.006, 0.03, 4)), D, [0.008 + k * 0.012, -0.1 - k * 0.07, 0], { r: [0, 0, -0.8], cast: false });
    hind.push({ hip, knee });
  }
  for (let k = 0; k < 3; k++) add(body, cached('crRing', () => new THREE.TorusGeometry(0.1, 0.012, 6, 20)), D, [-0.2 - k * 0.07, 0.0 + k * 0.006, 0], { r: [0, Math.PI / 2, 0], s: [1, 1 - k * 0.1, 1 - k * 0.1], cast: false });
  return { root, body, head, face: f, legs, antennae, cap: null, p: { wingL: wings[0], wingR: wings[1], hipL: hind[0].hip, kneeL: hind[0].knee, hipR: hind[1].hip, kneeR: hind[1].knee, fh }, mats: [M, D] };
}

// ───────────────────────── Dona Lagarta ─────────────────────────
export interface LagartaParts {
  cat: THREE.Group; segs: THREE.Group[]; head: THREE.Group; hat: THREE.Group; necklace: THREE.Group; jaw: THREE.Object3D;
  cocoon: THREE.Group; shell: THREE.Mesh; thread: THREE.Mesh; cocoonGlow: THREE.Sprite;
  fly: THREE.Group; wings: THREE.Group[]; bflyHead: THREE.Group; bflyFace: Face; bflyAnt: THREE.Group[];
  eyeGlow: THREE.Sprite[]; iris: THREE.MeshPhysicalMaterial[]; stars: THREE.Group;
}
export const LAG_SEGS = 9;
function lagarta(): AntModel {
  const root = new THREE.Group(), body = group(root);
  const cat = group(body);
  const M = M2.cat().clone(), Bm = M2.catBelly(), S = M2.catSpot(), F = M2.catFoot();
  const segs: THREE.Group[] = [];
  for (let i = 0; i < LAG_SEGS; i++) {
    const r = lerp(0.3, 0.17, i / (LAG_SEGS - 1));
    const g = group(cat, [-0.05 - i * 0.3, r, 0]);
    add(g, SPH(r, 24, 18), M, [0, 0, 0], { s: [0.95, 1, 1] });
    add(g, SPH(r * 0.92, 20, 12), Bm, [0, -r * 0.25, 0], { s: [0.9, 0.7, 0.98], cast: false });
    for (const s of [-1, 1]) {
      add(g, SPH(r * 0.22, 10, 8), S, [0, r * 0.62, s * r * 0.55], { s: [1, 0.6, 1], cast: false });
      add(g, SPH(r * 0.2, 10, 8), F, [0, -r * 0.88, s * r * 0.48], { s: [1, 0.7, 1.1] });
    }
    if (i === LAG_SEGS - 1) add(g, cached('tailT', () => new THREE.ConeGeometry(0.06, 0.18, 10)), S, [-r * 0.9, r * 0.5, 0], { r: [0, 0, 1.1] });
    g.userData.r = r;
    segs.push(g);
  }
  // cabeça
  const head = group(cat, [0.32, 0.6, 0]);
  const HM = M2.catHead().clone();
  add(head, SPH(0.36, 32, 24), HM, [0, 0, 0], { s: [1, 0.95, 1] });
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.2, Math.PI / 2, 0);
  const f = face(fh, { y: 0.04, z: 0.3, gap: 0.13, r: 0.11, smile: 0.075, brows: true, browMat: glossy(0x3a6a1a, 0.4, 0.5), lidColor: 0x8ac84a });
  const irisA: THREE.MeshPhysicalMaterial[] = [];
  const iris = glossy(0x2a1430, 0.2, 1, { emissive: new THREE.Color(0x9a3cff), emissiveIntensity: 0.9 });
  irisA.push(iris);
  for (const p of f.pupils) p.traverse((o) => { const mm = o as THREE.Mesh; if (mm.isMesh && mm.material === MAT.iris) mm.material = iris; });
  if (f.mouth) f.mouth.material = glossy(0x8a1a3a, 0.3, 0.8);
  // cílios (uma senhora!)
  f.eyes.children.forEach((e, i) => { const s = i === 0 ? -1 : 1; for (let k = 0; k < 3; k++) { const a = 0.5 + k * 0.35; add(e, cached('lLash', () => new THREE.CapsuleGeometry(0.01, 0.06, 2, 5)), MAT.chocDark, [s * Math.cos(a) * 0.115, Math.sin(a) * 0.13 + 0.01, 0.02], { r: [0, 0, s * (a - Math.PI / 2) * 1.1], cast: false }); } });
  const eyeGlow: THREE.Sprite[] = [];
  for (const s of [-1, 1]) { const g = sprite(TEX.glow, new THREE.Color(1.3, 0.35, 2.4), 0.36, 0.5); g.position.set(s * 0.13, 0.04, 0.38); fh.add(g); eyeGlow.push(g); }
  // língua gulosa (aparece mastigando)
  const jaw = add(fh, SPH(0.05, 12, 8), MAT.tongue, [0.0, -0.17, 0.3], { s: [1.2, 0.5, 0.6], cast: false });
  jaw.visible = false;
  // antenas com pompom
  for (const s of [-1, 1]) {
    const g = group(head, [0.0, 0.3, s * 0.13]);
    add(g, cached(`lagAnt${s}`, () => taperTube([new V3(0, 0, 0), new V3(0.05, 0.14, s * 0.05), new V3(0.16, 0.22, s * 0.08)], 12, 6, () => 0.016)), MAT.chocDark);
    add(g, SPH(0.045, 12, 10), S, [0.16, 0.22, s * 0.08]);
  }
  // chapéu de palha com flores
  const hat = group(head, [-0.04, 0.3, 0]); hat.rotation.set(0.15, 0, 0.22);
  add(hat, cached('brim', () => new THREE.CylinderGeometry(0.34, 0.36, 0.025, 32)), M2.straw(), [0, 0, 0]);
  add(hat, cached('crown', () => new THREE.CylinderGeometry(0.17, 0.2, 0.15, 24)), M2.straw(), [0, 0.08, 0]);
  add(hat, cached('hatBand', () => new THREE.TorusGeometry(0.195, 0.025, 8, 28)), MAT.ribbon, [0, 0.03, 0], { r: [Math.PI / 2, 0, 0] });
  for (const [x, z, c] of [[0.13, 0.12, 0xff7aa0], [0.03, 0.19, 0xffffff], [-0.06, 0.16, 0xffd84d]] as const) {
    const fl = group(hat, [x, 0.05, z]);
    const pm = glossy(c, 0.4, 0.4);
    for (let k = 0; k < 5; k++) add(fl, SPH(0.03, 8, 6), pm, [Math.cos(k * 1.256) * 0.032, 0, Math.sin(k * 1.256) * 0.032], { s: [1, 0.5, 1], cast: false });
    add(fl, SPH(0.02, 8, 6), MAT.gold, [0, 0.01, 0], { cast: false });
  }
  // colar de pérolas
  const necklace = group(cat, [0.12, 0.42, 0]); necklace.rotation.z = -0.5;
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; add(necklace, SPH(0.034, 10, 8), MAT.pearl, [Math.sin(a) * 0.04, Math.cos(a) * 0.2 - 0.02, Math.sin(a) * 0.27], { cast: false }); }
  // estrelinhas de tontura
  const stars = group(head, [0, 0.55, 0]); stars.visible = false;
  for (let i = 0; i < 4; i++) { const s = sprite(TEX.dizzy, 0xffffff, 0.16, 1, false); s.position.set(Math.cos(i * 1.57) * 0.3, 0, Math.sin(i * 1.57) * 0.3); stars.add(s); }

  // ── casulo ──
  const cocoon = group(body); cocoon.visible = false;
  const cp = [[0, 0], [0.18, 0.03], [0.36, 0.22], [0.44, 0.55], [0.42, 0.9], [0.32, 1.2], [0.16, 1.42], [0.05, 1.52], [0, 1.54]].map(([x, y]) => new THREE.Vector2(x, y));
  const shell = add(cocoon, cached('cocoonG', () => new THREE.LatheGeometry(new THREE.SplineCurve(cp).getPoints(30), 36)), M2.silk().clone(), [0, 0, 0]);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; add(cocoon, SPH(0.03, 8, 6), MAT.gold, [Math.cos(a) * 0.33, 1.18, Math.sin(a) * 0.33], { cast: false }); }
  const thread = add(cocoon, cached('silkT', () => { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 160; i++) { const t = i / 160, a = t * Math.PI * 2 * 9; const y = 0.05 + t * 1.42; const r = new THREE.SplineCurve(cp).getPoint(Math.min(1, y / 1.54)).x + 0.02; pts.push(new V3(Math.cos(a) * r, y, Math.sin(a) * r)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 480, 0.012, 4, false); }), M2.silkThread(), [0, 0, 0], { cast: false });
  const cocoonGlow = sprite(TEX.glow, new THREE.Color(1.2, 0.6, 2.2), 2.2, 0.0); cocoonGlow.position.y = 0.8; cocoon.add(cocoonGlow);

  // ── Borboleta-Rainha ──
  const fly = group(body); fly.visible = false;
  const BM = M2.bfly().clone();
  add(fly, cached('bfThor', () => new THREE.CapsuleGeometry(0.09, 0.16, 6, 14)), BM, [0.02, 0, 0], { r: [0, 0, Math.PI / 2] });
  add(fly, cached('bfAbd', () => new THREE.CapsuleGeometry(0.075, 0.46, 6, 14)), BM, [-0.32, -0.03, 0], { r: [0, 0, Math.PI / 2 + 0.08] });
  for (let i = 0; i < 4; i++) add(fly, cached('bfRing', () => new THREE.TorusGeometry(0.07, 0.012, 6, 18)), S, [-0.2 - i * 0.1, -0.025 - i * 0.008, 0], { r: [0, Math.PI / 2, 0], s: [1, 1 - i * 0.08, 1 - i * 0.08], cast: false });
  const wings: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const w = group(fly, [0.02, 0.05, s * 0.06]);
    const fw = add(w, cached('wingFG', () => { const g = new THREE.PlaneGeometry(1.3, 0.65, 8, 4); g.rotateX(-Math.PI / 2); g.translate(0.65, 0, 0); g.rotateY(-Math.PI / 2 + 0.5); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, d * d * 0.06); } g.computeVertexNormals(); return g; }), M2.wingF(), [0, 0, 0], { cast: true });
    const hw = add(w, cached('wingHG', () => { const g = new THREE.PlaneGeometry(0.95, 0.6, 6, 4); g.rotateX(-Math.PI / 2); g.translate(0.47, 0, 0); g.rotateY(-Math.PI / 2 - 0.55); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, d * d * 0.05 - 0.01); } g.computeVertexNormals(); return g; }), M2.wingH(), [-0.08, -0.01, 0], { cast: true });
    if (s < 0) { fw.scale.z = -1; hw.scale.z = -1; }
    wings.push(w);
  }
  const bh = group(fly, [0.2, 0.06, 0]);
  add(bh, SPH(0.14, 24, 18), BM, [0, 0, 0]);
  const bfh = group(bh); bfh.rotation.order = 'YXZ'; bfh.rotation.set(-0.25, Math.PI / 2, 0);
  const f2 = face(bfh, { y: 0.0, z: 0.115, gap: 0.058, r: 0.052, smile: 0.03, brows: true, browMat: MAT.chocDark, lidColor: 0x4a2a5a });
  const iris2 = glossy(0x2a1430, 0.2, 1, { emissive: new THREE.Color(0x9a3cff), emissiveIntensity: 0.9 });
  irisA.push(iris2);
  for (const p of f2.pupils) p.traverse((o) => { const mm = o as THREE.Mesh; if (mm.isMesh && mm.material === MAT.iris) mm.material = iris2; });
  if (f2.mouth) f2.mouth.material = glossy(0xd8204a, 0.25, 1);
  for (const s of [-1, 1]) { const g = sprite(TEX.glow, new THREE.Color(1.3, 0.35, 2.4), 0.18, 0.5); g.position.set(s * 0.058, 0, 0.16); bfh.add(g); eyeGlow.push(g); }
  // tiara
  const tiara = group(bh, [-0.01, 0.13, 0]);
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.35; add(tiara, cached('tiaraS', () => new THREE.ConeGeometry(0.018, 0.06 , 6)), MAT.gold, [Math.sin(a) * 0.03, 0.01 + (i === 2 ? 0.015 : 0), Math.cos(a) * 0.09 - 0.0], { r: [0, 0, 0], cast: false }); }
  add(tiara, SPH(0.02, 8, 6), glossy(0xff4f8a, 0.1, 1, { emissive: new THREE.Color(0xff2a6a), emissiveIntensity: 0.5 }), [0.0, 0.05, 0.0], { cast: false });
  // colar pequeno
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; add(fly, SPH(0.018, 8, 6), MAT.pearl, [0.12 + Math.sin(a) * 0.02, Math.cos(a) * 0.08 - 0.02, Math.sin(a) * 0.1], { cast: false }); }
  // antenas enroladinhas
  const bflyAnt: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const g = group(bh, [0.07, 0.1, s * 0.05]);
    add(g, cached(`bfAnt${s}`, () => taperTube([new V3(0, 0, 0), new V3(0.08, 0.16, s * 0.05), new V3(0.2, 0.26, s * 0.1), new V3(0.27, 0.25, s * 0.11), new V3(0.26, 0.2, s * 0.11)], 20, 5, () => 0.009)), MAT.chocDark);
    add(g, SPH(0.025, 8, 6), MAT.gold, [0.26, 0.2, s * 0.11]);
    bflyAnt.push(g);
  }
  const parts: LagartaParts = { cat, segs, head, hat, necklace, jaw, cocoon, shell, thread, cocoonGlow, fly, wings, bflyHead: bh, bflyFace: f2, bflyAnt, eyeGlow, iris: irisA, stars };
  return { root, body, head, face: f, legs: [], antennae: [], cap: null, p: { lag: parts as unknown as THREE.Object3D }, mats: [M, HM, BM] };
}

const ANT2: Partial<Record<AntKind, () => AntModel>> = { batedora, sauva, soldado, grilo, lagarta };
export function buildAnt2(kind: AntKind): AntModel | null { return ANT2[kind]?.() ?? null; }
export function lagParts(m: AntModel) { return m.p.lag as unknown as LagartaParts; }

// ───────────────────────── Tamanduá ─────────────────────────
export interface TamanduaModel { root: THREE.Group; head: THREE.Group; snout: THREE.Group; mouth: THREE.Object3D; ears: THREE.Group[]; face: Face; neck: THREE.Group }
export function buildTamandua(): TamanduaModel {
  const root = new THREE.Group();
  const neck = group(root);
  // pescoço com a faixa preta e branca (o "colete" do tamanduá-bandeira)
  add(neck, cached('tNeck', () => new THREE.CapsuleGeometry(0.42, 0.9, 8, 18)), M2.fur(), [-0.75, -0.25, 0], { r: [0, 0, Math.PI / 2 + 0.35] });
  add(neck, cached('tStripe', () => new THREE.CapsuleGeometry(0.43, 0.25, 6, 18)), M2.furDark(), [-0.85, -0.2, 0], { r: [0, 0, Math.PI / 2 + 0.35], s: [1.02, 1, 1.02] });
  add(neck, cached('tStripeW', () => new THREE.CapsuleGeometry(0.435, 0.08, 6, 18)), M2.furLight(), [-0.68, -0.13, 0], { r: [0, 0, Math.PI / 2 + 0.35], s: [1.02, 1, 1.02] });
  const head = group(root);
  add(head, SPH(0.42, 32, 24), M2.fur(), [0, 0, 0], { s: [1.15, 0.9, 0.9] });
  add(head, SPH(0.3, 20, 14), M2.furLight(), [0.08, -0.12, 0], { s: [1.2, 0.7, 0.85], cast: false });
  // focinho comprido
  const snout = group(head, [0.38, -0.05, 0]);
  add(snout, cached('tSnout', () => taperTube([new V3(0, 0, 0), new V3(0.35, -0.04, 0), new V3(0.75, -0.1, 0), new V3(1.05, -0.17, 0)], 24, 16, (t) => lerp(0.24, 0.085, Math.pow(t, 0.8)))), M2.fur());
  add(snout, SPH(0.095, 16, 12), M2.nose(), [1.07, -0.17, 0], { s: [0.7, 0.9, 1] });
  add(snout, SPH(0.02, 6, 5), MAT.shine, [1.09, -0.12, 0.04], { cast: false });
  const mouth = group(snout, [1.08, -0.22, 0]);
  const f = face(head, { y: 0.0, z: 0.0, gap: 0.26, r: 0.095, smile: 0, cheeks: false, lidColor: 0xb89a7a });
  f.g.rotation.y = Math.PI / 2; f.g.position.set(0.31, 0.15, 0);
  f.eyes.children.forEach((e, i) => { e.position.x = (i ? 1 : -1) * 0.24; e.position.y = 0.05; e.rotation.set(-0.55, (i ? 1 : -1) * 0.6, 0); e.scale.setScalar(1.25); });
  // cílios grandes (ela é muito fofa)
  f.eyes.children.forEach((e, i) => { const s = i ? 1 : -1; for (let k = 0; k < 3; k++) { const a = 0.6 + k * 0.32; add(e, cached('tLash', () => new THREE.CapsuleGeometry(0.008, 0.05, 2, 5)), MAT.chocDark, [s * Math.cos(a) * 0.1, Math.sin(a) * 0.11 + 0.01, 0.02], { r: [0, 0, s * (a - Math.PI / 2) * 1.1], cast: false }); } });
  for (const s of [-1, 1]) add(head, SPH(0.07, 10, 8), MAT.cheek, [0.5, -0.06, s * 0.2], { s: [1.4, 0.8, 0.5], r: [0, s * 0.8, 0], cast: false });
  // florzinha atrás da orelha (é do pomar!)
  const fl = group(head, [-0.2, 0.3, 0.3]);
  for (let k = 0; k < 6; k++) add(fl, SPH(0.06, 8, 6), MAT.white, [Math.cos(k * 1.05) * 0.07, 0, Math.sin(k * 1.05) * 0.07], { s: [1.2, 0.35, 0.7], r: [0, -k * 1.05, 0], cast: false });
  add(fl, SPH(0.045, 8, 6), glossy(0xffc83a, 0.4, 0.5), [0, 0.02, 0], { s: [1, 0.6, 1], cast: false });
  fl.rotation.set(0.9, 0, 0.3);
  const ears: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const e = group(head, [-0.12, 0.3, s * 0.22]);
    add(e, SPH(0.11, 14, 10), M2.fur(), [0, 0.04, 0], { s: [0.7, 1, 0.45] });
    add(e, SPH(0.075, 12, 8), MAT.tongue, [0.02, 0.04, s * 0.02], { s: [0.6, 0.9, 0.3], cast: false });
    e.rotation.x = s * 0.4;
    ears.push(e);
  }
  // tufinho de pelo
  for (let i = 0; i < 4; i++) add(head, cached('tTuft', () => new THREE.ConeGeometry(0.05, 0.16, 6)), M2.fur(), [-0.05 - i * 0.06, 0.38 - i * 0.02, (i - 1.5) * 0.04], { r: [0, 0, 0.6 + i * 0.1] });
  return { root, head, snout, mouth, ears, face: f, neck };
}

// ───────────────────────── Espátula ─────────────────────────
export function buildSpatula() {
  const root = new THREE.Group();
  const blade = group(root);
  const geo = cached('spBlade', () => {
    const w = 0.42, h = 0.55, c = 0.08;
    const sh = new THREE.Shape();
    sh.moveTo(-w / 2, -h / 2 + c); sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + c, -h / 2); sh.lineTo(w / 2 - c, -h / 2); sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + c);
    sh.lineTo(w / 2 - 0.04, h / 2); sh.lineTo(-w / 2 + 0.04, h / 2); sh.closePath();
    for (let i = 0; i < 4; i++) { const x = -0.12 + i * 0.08; const hole = new THREE.Path(); hole.moveTo(x - 0.015, -0.12); hole.lineTo(x + 0.015, -0.12); hole.lineTo(x + 0.015, 0.17); hole.lineTo(x - 0.015, 0.17); hole.closePath(); sh.holes.push(hole); }
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 1, curveSegments: 6 });
    g.rotateX(-Math.PI / 2); g.translate(0, 0, 0);
    return g;
  });
  add(blade, geo, M2.blade(), [0, 0, 0]);
  const neck = group(root, [0, 0, -0.28]);
  add(neck, cached('spNeck', () => taperTube([new V3(0, 0.01, 0), new V3(0, 0.08, -0.12), new V3(0, 0.2, -0.3)], 12, 8, () => 0.022)), M2.blade());
  add(neck, cached('spHandle', () => new THREE.CapsuleGeometry(0.045, 0.55, 6, 12)), M2.handle(), [0, 0.38, -0.58], { r: [Math.PI / 2 - 0.55, 0, 0] });
  for (const k of [0, 1]) add(neck, SPH(0.016, 8, 6), MAT.brass, [0, 0.27 + k * 0.1, -0.42 - k * 0.15], { cast: false });
  return { root, blade };
}
