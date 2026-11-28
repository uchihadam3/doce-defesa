/**
 * Modelos do Mundo 4 (Bosque de Algodão-Doce, à noite): a Vela de Aniversário, a Bala Estrela,
 * o Pirulito Hipnótico, o Suspiro e os casamentos (Cupcake de Aniversário, Torta de Limão,
 * Algodão Estrelado); a Formiga-Sombra, a Mariposa, a Aranhinha e a Dona Aranha; a Lua Cheia.
 * Mesmo estilo: redondinho, brilho de confeitaria, rostos grandes. Sem `sheen`/`transmission`.
 */
import * as THREE from 'three';
import type { AntKind, SweetId } from '../data/defs';
import { add, cached, canvasTex, face, glossy, group, lerp, MAT, SPH, sprite, std, taperTube, TEX, V3 } from './kit';
import { buildSweet, type AntModel, type Leg, type SweetModel } from './models';

const once = <T>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
let seed = 44;
const rr = (a: number, b: number) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };

// ───────────────────────── estrela ─────────────────────────
/** estrela de 5 pontas fofinha (extrudada, com bordas arredondadas) */
export function starGeo(ro = 0.1, ri = 0.045, depth = 0.04) {
  return cached(`star4_${ro}_${ri}_${depth}`, () => {
    const sh = new THREE.Shape();
    for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 + (i / 10) * Math.PI * 2, r = i % 2 ? ri : ro; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) sh.lineTo(x, y); else sh.moveTo(x, y); }
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelSize: depth * 0.45, bevelThickness: depth * 0.5, bevelSegments: 3, curveSegments: 4 });
    g.translate(0, 0, -depth / 2);
    return g;
  });
}
export const M4 = {
  star: once(() => glossy(0xffd84d, 0.18, 1, { emissive: new THREE.Color(0xffb020), emissiveIntensity: 0.75 })),
  starPale: once(() => glossy(0xfff0a0, 0.2, 1, { emissive: new THREE.Color(0xffd060), emissiveIntensity: 0.5 })),
  wax: once(() => glossy(0xffffff, 0.3, 0.6, { map: canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#ffb8d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; for (let i = -2; i < 8; i++) { g.beginPath(); g.moveTo(0, i * 24); g.lineTo(w, i * 24 + 22); g.lineTo(w, i * 24 + 34); g.lineTo(0, i * 24 + 12); g.fill(); } }) })),
  wick: once(() => std(0x3a2a1a, 0.8)),
  flame: once(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.4, 0.5), transparent: true, opacity: 0.95, depthWrite: false })),
  flameCore: once(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.4, 1.6) })),
  candyStick: once(() => std(0xfff6ee, 0.5)),
  meringue: once(() => std(0xfff8f2, 0.85, { bumpMap: TEX.noise, bumpScale: 1.5, emissive: new THREE.Color(0x4a3a6a), emissiveIntensity: 0.15 })),
  meringueToast: once(() => std(0xe8b880, 0.8, { bumpMap: TEX.noise, bumpScale: 1.5 })),
  lemonCurd: once(() => glossy(0xffe04a, 0.25, 0.8, { emissive: new THREE.Color(0xc89a10), emissiveIntensity: 0.15 })),
  crust: once(() => std(0xe0a860, 0.8, { bumpMap: TEX.noise, bumpScale: 2 })),
  // bichos
  shadow: once(() => glossy(0x3a2a5a, 0.3, 1)), shadowDark: once(() => glossy(0x1a1430, 0.35, 0.9)),
  mask: once(() => glossy(0x120e20, 0.3, 0.8)),
  moth: once(() => glossy(0xe8dcc8, 0.95, 0, { bumpMap: TEX.noise, bumpScale: 3 })), mothDark: once(() => glossy(0x9a8670, 0.95, 0, { bumpMap: TEX.noise, bumpScale: 2 })),
  mothWing: once(() => new THREE.MeshStandardMaterial({ map: canvasTex(256, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.beginPath(); g.moveTo(4, h / 2); g.quadraticCurveTo(w * 0.35, -8, w - 10, h * 0.25); g.quadraticCurveTo(w + 6, h * 0.55, w * 0.7, h - 8); g.quadraticCurveTo(w * 0.3, h + 4, 4, h / 2);
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#d8c8b0'); gr.addColorStop(1, '#f4ead8');
    g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(120,96,70,0.7)'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(w * 0.62, h * 0.5, 22, 0, 7); g.fill();
    g.fillStyle = '#7a5aa8'; g.beginPath(); g.arc(w * 0.62, h * 0.5, 15, 0, 7); g.fill();
    g.fillStyle = '#1a1430'; g.beginPath(); g.arc(w * 0.62, h * 0.5, 8, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(w * 0.6, h * 0.45, 3, 0, 7); g.fill();
    g.strokeStyle = 'rgba(120,96,70,0.35)'; g.lineWidth = 1.5; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(8, h / 2); g.quadraticCurveTo(w * 0.4, h * (i / 6), w * 0.9, h * (i / 6.5)); g.stroke(); }
  }), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9, emissive: new THREE.Color(0x2a2030), emissiveIntensity: 0.3 })),
  spider: once(() => glossy(0x5a3a8a, 0.3, 1)), spiderDark: once(() => glossy(0x2a1a4a, 0.35, 0.9)),
  spiderBelly: once(() => glossy(0xff8ab8, 0.35, 0.8)),
  shawl: once(() => std(0xb85a9a, 0.9, { map: canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#b85a9a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,220,240,0.5)'; g.lineWidth = 2; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(i * 8 + 4, h / 2, 4, 0, 7); g.stroke(); } }) })),
  silk: once(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.3, 1.5), transparent: true, opacity: 0.7, depthWrite: false })),
  web: once(() => new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 2.4; const cx = w / 2, cy = h / 2;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 124, cy + Math.sin(a) * 124); g.stroke(); }
    for (let k = 1; k < 7; k++) { g.beginPath(); for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI * 2, r = k * 18 + (i % 2) * 3; const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; if (i) g.quadraticCurveTo(cx + Math.cos(a - 0.26) * (r - 5), cy + Math.sin(a - 0.26) * (r - 5), x, y); else g.moveTo(x, y); } g.stroke(); }
    g.fillStyle = 'rgba(200,230,255,0.9)'; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(rr(20, w - 20), rr(20, h - 20), 2.4, 0, 7); g.fill(); }
  }), color: new THREE.Color(1.15, 1.15, 1.3), transparent: true, depthWrite: false, side: THREE.DoubleSide })),
  glasses: once(() => glossy(0xe8b84a, 0.2, 1, { metalness: 0.7 })),
  moonFace: once(() => new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (g, w, h) => {
    const gr = g.createRadialGradient(w * 0.45, h * 0.42, 10, w / 2, h / 2, w / 2);
    gr.addColorStop(0, '#fffdf0'); gr.addColorStop(0.75, '#fff2c8'); gr.addColorStop(1, '#f0dca0');
    g.fillStyle = gr; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 2, 0, 7); g.fill();
    for (const [x, y, r] of [[80, 90, 16], [170, 160, 22], [120, 190, 10], [180, 80, 9]]) { g.fillStyle = 'rgba(220,190,130,0.3)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    g.fillStyle = '#5a4020'; g.beginPath(); g.ellipse(98, 118, 9, 13, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(158, 118, 9, 13, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(101, 112, 3.5, 0, 7); g.fill(); g.beginPath(); g.arc(161, 112, 3.5, 0, 7); g.fill();
    g.strokeStyle = '#5a4020'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.arc(128, 150, 18, 0.25, Math.PI - 0.25); g.stroke();
    g.fillStyle = 'rgba(255,140,170,0.5)'; g.beginPath(); g.ellipse(78, 146, 14, 8, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(178, 146, 14, 8, 0, 0, 7); g.fill();
  }), transparent: true, depthWrite: false })),
};

function shineDot(parent: THREE.Object3D, p: [number, number, number], s: [number, number, number]) {
  return add(parent, SPH(1, 12, 8), MAT.shine, p, { s, cast: false, recv: false });
}
/** a chaminha (que tremula) */
function flame(parent: THREE.Object3D, p: [number, number, number], k = 1) {
  const g = group(parent, p);
  const outer = add(g, cached('flameO', () => { const ge = new THREE.SphereGeometry(0.05, 14, 10); const q = ge.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i); if (y > 0) { q.setX(i, q.getX(i) * (1 - y * 12)); q.setZ(i, q.getZ(i) * (1 - y * 12)); q.setY(i, y * 2.6); } } ge.computeVertexNormals(); return ge; }), M4.flame(), [0, 0.04, 0], { cast: false, recv: false });
  add(g, SPH(0.022, 10, 8), M4.flameCore(), [0, 0.03, 0], { cast: false, recv: false });
  const glow = sprite(TEX.glow, new THREE.Color(1.6, 1.1, 0.5), 0.75 * k, 0.75); glow.position.y = 0.06; g.add(glow);
  g.scale.setScalar(k);
  return { g, outer, glow };
}

// ───────────────────────── doces ─────────────────────────
function vela(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  // pinguinho de cera no chão
  add(body, SPH(0.16, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), M4.wax(), [0, 0, 0], { s: [1, 0.18, 1] });
  const stick = group(body);
  add(stick, cached('velaC', () => new THREE.CylinderGeometry(0.075, 0.085, 0.46, 20)), M4.wax(), [0, 0.25, 0]);
  add(stick, SPH(0.075, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M4.wax(), [0, 0.48, 0], { s: [1, 0.3, 1] });
  for (const [a, h] of [[0.4, 0.09], [2.2, 0.06], [4.1, 0.11]] as const) add(stick, cached(`vDrip${h}`, () => new THREE.CapsuleGeometry(0.02, h, 4, 8)), MAT.icing, [Math.cos(a) * 0.075, 0.46 - h / 2, Math.sin(a) * 0.075], { cast: false });
  add(stick, cached('vWick', () => new THREE.CylinderGeometry(0.008, 0.01, 0.06, 6)), M4.wick(), [0, 0.52, 0]);
  const fl = flame(stick, [0, 0.53, 0], 1);
  const f = face(stick, { y: 0.24, z: 0.078, gap: 0.04, r: 0.034, smile: 0.018, brows: false });
  shineDot(stick, [-0.04, 0.38, 0.06], [0.012, 0.06, 0.01]);
  return { root, body, p: { stick, flame: fl.g, flameO: fl.outer, glow: fl.glow }, face: f };
}

function estrela(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  // pirulitinho de estrela num palito, com laço
  add(body, cached('esStick', () => new THREE.CylinderGeometry(0.018, 0.02, 0.32, 8)), M4.candyStick(), [0, 0.16, 0]);
  add(body, SPH(0.12, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), MAT.cupPink, [0, 0, 0], { s: [1, 0.35, 1] });
  const star = group(body, [0, 0.44, 0]);
  add(star, starGeo(0.26, 0.12, 0.1), M4.star(), [0, 0, 0]);
  add(star, starGeo(0.16, 0.075, 0.03), M4.starPale(), [0, 0.0, 0.07], { cast: false });
  shineDot(star, [-0.08, 0.1, 0.1], [0.04, 0.015, 0.01]);
  const glow = sprite(TEX.glow, new THREE.Color(1.3, 1.1, 0.4), 1.0, 0.5); star.add(glow);
  const f = face(star, { y: -0.01, z: 0.11, gap: 0.06, r: 0.045, smile: 0.026, brows: false });
  const bw = group(body, [0, 0.27, 0.02]);
  for (const k of [-1, 1]) add(bw, cached('esBow', () => new THREE.ConeGeometry(0.035, 0.06, 10)), MAT.ribbon, [k * 0.03, 0, 0], { r: [0, 0, k * Math.PI / 2] });
  add(bw, SPH(0.016, 8, 6), MAT.pearl);
  return { root, body, p: { star, glow }, face: f };
}

function pirulito(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  add(body, cached('piStick', () => new THREE.CylinderGeometry(0.02, 0.022, 0.42, 8)), M4.candyStick(), [0, 0.21, 0]);
  add(body, SPH(0.12, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), MAT.cupGold, [0, 0, 0], { s: [1, 0.3, 1] });
  const disc = group(body, [0, 0.62, 0]);
  const spiralTex = canvasTex(256, 256, (g, w, h) => {
    const cx = w / 2, cy = h / 2; const cols = ['#ff4f8a', '#fff6fa', '#9a5ae8', '#fff6fa'];
    for (let i = 0; i < 360; i++) { const a = (i / 360) * Math.PI * 16; const r = (i / 360) * 124; g.strokeStyle = cols[Math.floor(i / 22) % 4]; g.lineWidth = 16; g.beginPath(); g.arc(cx, cy, Math.max(1, r), a, a + 0.25); g.stroke(); }
  });
  const sm = glossy(0xffffff, 0.15, 1, { map: spiralTex, emissive: new THREE.Color(0xffffff), emissiveMap: spiralTex, emissiveIntensity: 0.2 });
  const spin = group(disc);
  add(spin, cached('piDisc', () => new THREE.CylinderGeometry(0.27, 0.27, 0.07, 40)), [glossy(0xff6f9a, 0.2, 1), sm, sm] as unknown as THREE.Material, [0, 0, 0], { r: [Math.PI / 2, 0, 0] });
  shineDot(disc, [-0.1, 0.12, 0.04], [0.05, 0.02, 0.01]);
  const f = face(disc, { y: -0.02, z: 0.045, gap: 0.075, r: 0.05, smile: 0.028, brows: true, browMat: glossy(0x6a1a4a, 0.4, 0.5) });
  // olhos em espiral (hipnose) que aparecem quando gira
  const swirlEyes = group(f.g);
  for (const s of [-1, 1]) { const e = add(swirlEyes, cached('piEye', () => new THREE.TorusGeometry(0.03, 0.007, 6, 18, Math.PI * 3)), MAT.mouth, [s * 0.075, 0, 0.04], { cast: false }); e.rotation.z = s; }
  swirlEyes.visible = false;
  return { root, body, p: { disc, spin, swirlEyes }, face: f };
}

function suspiroShape(parent: THREE.Object3D, mat: THREE.Material, s = 1) {
  // merengue em gota torcida: anéis cada vez menores, girando
  const g = group(parent);
  for (let i = 0; i < 6; i++) { const r = lerp(0.24, 0.05, i / 5) * s; add(g, cached(`susR${i}_${s}`, () => new THREE.TorusGeometry(r, r * 0.55, 10, 22)), mat, [Math.sin(i * 1.3) * 0.01, (0.07 + i * 0.07) * s, Math.cos(i * 1.3) * 0.01], { r: [Math.PI / 2, 0, i * 0.5] }); }
  add(g, cached(`susTip${s}`, () => new THREE.ConeGeometry(0.04 * s, 0.1 * s, 10)), mat, [0, 0.5 * s, 0], { r: [0, 0, 0.3] });
  add(g, SPH(0.2 * s, 18, 12), mat, [0, 0.1 * s, 0], { s: [1.1, 0.6, 1.1] });
  return g;
}
function suspiro(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  const puff = suspiroShape(body, M4.meringue(), 1);
  const f = face(puff, { y: 0.17, z: 0.2, gap: 0.07, r: 0.05, smile: 0.026, brows: false, lidColor: 0xe8dce8 });
  // touca de dormir
  const cap = group(puff, [0.02, 0.44, 0]);
  add(cap, cached('susCap', () => new THREE.ConeGeometry(0.11, 0.26, 16)), std(0x8a9aff, 0.7), [0.04, 0.06, 0], { r: [0, 0, -0.6] });
  add(cap, SPH(0.035, 10, 8), MAT.white, [0.17, 0.12, 0]);
  add(cap, cached('susCapR', () => new THREE.TorusGeometry(0.1, 0.025, 8, 20)), MAT.white, [0, -0.04, 0], { r: [Math.PI / 2, 0, 0] });
  return { root, body, p: { puff, cap }, face: f };
}

/** composições (casamentos): a base é o doce de sempre, sem a escala da buildSweet */
function base(id: SweetId) { const m = buildSweet(id); m.body.scale.setScalar(1); return m; }
function cupcakeVela(): SweetModel {
  const m = base('cupcake');
  const cherry = m.p.cherry; cherry.visible = false;
  const c = group(m.p.swirl, [0, 0.38, 0]);
  add(c, cached('cvC', () => new THREE.CylinderGeometry(0.03, 0.035, 0.2, 14)), M4.wax(), [0, 0.1, 0]);
  add(c, cached('vWick', () => new THREE.CylinderGeometry(0.008, 0.01, 0.06, 6)), M4.wick(), [0, 0.22, 0]);
  const fl = flame(c, [0, 0.23, 0], 0.8);
  // véu e laço de noiva
  add(m.p.swirl, SPH(0.22, 20, 10, Math.PI * 1.05, Math.PI * 0.9, 0.15, 1.35), MAT.veil, [0, 0.12, -0.03], { s: [1.1, 1.1, 1.1], cast: false });
  m.p.flame = fl.g; m.p.flameO = fl.outer; m.p.glow = fl.glow;
  return m;
}
function algodaoEstrela(): SweetModel {
  const m = base('algodao');
  const cloud = m.p.cloud;
  for (let i = 0; i < 6; i++) { const a = i * 1.05; const st = add(cloud, starGeo(0.06, 0.028, 0.025), M4.star(), [Math.cos(a) * 0.24, 0.12 + Math.sin(i * 2) * 0.1, Math.sin(a) * 0.2 + 0.05], { r: [0, -a, 0], cast: false }); st.userData.k = i; }
  const glow = sprite(TEX.glow, new THREE.Color(1.2, 1.0, 0.5), 1.1, 0.35); glow.position.y = 0.05; cloud.add(glow);
  add(cloud, SPH(0.27, 20, 10, Math.PI * 1.05, Math.PI * 0.9, 0.15, 1.35), MAT.veil, [0, 0.05, -0.04], { s: [1.1, 1.1, 1.1], cast: false });
  m.p.glow = glow;
  return m;
}
function tortaLimao(): SweetModel {
  const root = new THREE.Group(), body = group(root);
  // fatia de torta de limão: base de biscoito, creme amarelo e merengue tostadinho em cima
  const slice = group(body);
  const wedge = (r: number, h: number, mat: THREE.Material, y: number) => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.absarc(0, 0, r, -0.5, 0.5, false); sh.lineTo(0, 0); add(slice, cached(`tw${r}_${h}`, () => { const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 16 }); g.rotateX(-Math.PI / 2); g.translate(-r * 0.5, 0, 0); return g; }), mat, [0, y, 0]); };
  wedge(0.4, 0.06, M4.crust(), 0.0);
  wedge(0.38, 0.12, M4.lemonCurd(), 0.07);
  slice.rotation.y = Math.PI / 2;
  const top = group(body, [0, 0.21, 0]);
  for (let i = 0; i < 5; i++) { const p = suspiroShape(top, i % 2 ? M4.meringueToast() : M4.meringue(), 0.32); p.position.set((i % 3 - 1) * 0.1, 0, (Math.floor(i / 3) - 0.3) * 0.12 - 0.05); }
  // rodela de limão
  const lemon = group(body, [0.04, 0.3, 0.06]);
  add(lemon, cached('tlL', () => new THREE.CylinderGeometry(0.07, 0.07, 0.02, 20)), glossy(0xffe04a, 0.2, 1), [0, 0, 0], { r: [0.4, 0, 0.3] });
  const f = face(body, { y: 0.12, z: 0.2, gap: 0.07, r: 0.048, smile: 0.026, brows: false });
  add(top, SPH(0.2, 20, 10, Math.PI * 1.05, Math.PI * 0.9, 0.15, 1.35), MAT.veil, [0, 0, -0.04], { s: [1.1, 1, 1.1], cast: false });
  return { root, body, p: { slice, top, lemon }, face: f };
}

const SWEET4: Partial<Record<SweetId, () => SweetModel>> = { vela, estrela, pirulito, suspiro, cupcakeVela, algodaoEstrela, tortaLimao };
export function buildSweet4(id: SweetId): SweetModel | null { return SWEET4[id]?.() ?? null; }

/** a estrelinha que a Bala Estrela atira */
export function buildStarShot() {
  const g = new THREE.Group();
  add(g, starGeo(0.11, 0.05, 0.05), M4.star(), [0, 0, 0], { cast: false });
  const glow = sprite(TEX.glow, new THREE.Color(1.6, 1.3, 0.5), 0.7, 0.8);
  g.add(glow);
  return g;
}

/** a teia que a Dona Aranha tece de pé na faixa */
export function buildWebWall() {
  const g = new THREE.Group();
  const w = add(g, cached('webW', () => new THREE.CircleGeometry(0.5, 24)), M4.web(), [0, 0.5, 0], { r: [0, Math.PI / 2, 0], cast: false, recv: false });
  for (const [a, b] of [[[0, 1.05, -0.45], [0, 0, -0.5]], [[0, 1.05, 0.45], [0, 0, 0.5]]] as const) {
    const m = new THREE.Mesh(cached('webPost', () => new THREE.CylinderGeometry(0.008, 0.008, 1, 4)), M4.silk());
    const A = new V3(...a), B = new V3(...b); m.position.copy(A).add(B).multiplyScalar(0.5); m.scale.y = A.distanceTo(B); m.lookAt(B); m.rotateX(Math.PI / 2); g.add(m);
  }
  return { root: g, web: w };
}
/** o casulo de teia em volta de um doce enrolado */
export function buildWebWrap() {
  const g = new THREE.Group();
  const m = new THREE.Mesh(cached('wrapG', () => { const ge = new THREE.SphereGeometry(0.36, 12, 10); return new THREE.WireframeGeometry(ge); }) as unknown as THREE.BufferGeometry, M4.silk());
  g.add(new THREE.LineSegments(m.geometry, new THREE.LineBasicMaterial({ color: new THREE.Color(1.4, 1.4, 1.6), transparent: true, opacity: 0.75 })));
  g.add(add(g, SPH(0.37, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, depthWrite: false }), [0, 0, 0], { cast: false }));
  return g;
}
/** a Lua Cheia (o poder do Mundo 4) */
export function buildLuaPower() {
  const g = new THREE.Group();
  const disc = add(g, cached('luaD', () => new THREE.CircleGeometry(2.4, 48)), M4.moonFace(), [0, 0, 0], { cast: false, recv: false });
  const glow = sprite(TEX.glow, new THREE.Color(1.4, 1.3, 0.9), 11, 0.8); g.add(glow);
  return { root: g, disc, glow };
}

// ───────────────────────── bichos ─────────────────────────
export function legsOn(body: THREE.Object3D, D: THREE.Material, n: number, o: { L: number; r: number; spread?: number; y?: number }): Leg[] {
  const legs: Leg[] = [];
  const xs = Array.from({ length: n }, (_, i) => 0.08 - (i / Math.max(1, n - 1)) * 0.2);
  xs.forEach((x, i) => {
    for (const s of [-1, 1]) {
      const hip = group(body, [x, o.y ?? -0.01, s * 0.06]);
      const L = o.L, sp = o.spread ?? 0;
      const knee = new V3((i - (n - 1) / 2) * -0.06 * L, 0.12 * L, s * (0.16 + sp) * L), foot = new V3((i - (n - 1) / 2) * -0.14 * L, -0.22, s * (0.27 + sp * 1.4) * L);
      for (const [a, b, r] of [[new V3(), knee, 0.016], [knee, foot, 0.013]] as const) {
        const d = new V3().subVectors(b, a); const len = d.length();
        const m = new THREE.Mesh(cached(`l4_${r}`, () => new THREE.CapsuleGeometry(r * o.r, 1, 4, 8)), D);
        m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize()); m.scale.set(1, len, 1); m.castShadow = true; hip.add(m);
      }
      legs.push({ hip, s, i, ph: (i % 2 === 0) === (s > 0) ? 0 : Math.PI });
    }
  });
  return legs;
}
export function antennae(head: THREE.Object3D, D: THREE.Material, tip: THREE.Material, k: number, feather = false): THREE.Group[] {
  const out: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const g = group(head, [0.0, 0.11 * k, s * 0.06 * k]);
    add(g, cached(`a4${s}`, () => taperTube([new V3(0, 0, 0), new V3(0.03, 0.1, s * 0.03), new V3(0.12, 0.17, s * 0.07)], 14, 6, (t) => lerp(0.012, 0.008, t))), D, [0, 0, 0], { s: [k, k, k] });
    if (feather) for (let i = 0; i < 6; i++) add(g, cached('feath', () => new THREE.CapsuleGeometry(0.006, 0.05, 2, 4)), tip, [(0.03 + i * 0.016) * k, (0.08 + i * 0.016) * k, s * (0.02 + i * 0.009) * k], { r: [s * 0.9, 0, 0.6], cast: false });
    else add(g, SPH(0.026 * k, 10, 8), tip, [0.12 * k, 0.17 * k, s * 0.07 * k]);
    out.push(g);
  }
  return out;
}

function sombra(): AntModel {
  const root = new THREE.Group(), body = group(root, [0, 0.24, 0]);
  const M = M4.shadow().clone(), D = M4.shadowDark().clone();
  add(body, SPH(0.15, 18, 14), M, [-0.3, 0.04, 0], { s: [1.3, 1, 1.05] });
  add(body, SPH(0.05, 10, 8), M, [-0.14, 0.01, 0]);
  add(body, SPH(0.085, 14, 12), M, [-0.03, 0.02, 0], { s: [1.4, 1, 1] });
  const head = group(body, [0.17, 0.08, 0]);
  add(head, SPH(0.155, 20, 16), M, [0, 0, 0], { s: [1, 0.95, 1.05] });
  // máscara de ladrãozinho e capuz
  add(head, cached('sMask', () => new THREE.TorusGeometry(0.15, 0.03, 8, 24, Math.PI)), M4.mask(), [0.03, 0.04, 0], { r: [Math.PI / 2, 0, -Math.PI / 2 + 0.3], s: [1, 1.1, 1] });
  const hood = group(head, [-0.03, 0.05, 0]);
  add(hood, SPH(0.18, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), D, [0, 0, 0], { s: [1.05, 0.9, 1.08], r: [0, 0, 0.6] });
  add(hood, cached('hoodTip', () => new THREE.ConeGeometry(0.06, 0.16, 10)), D, [-0.14, 0.1, 0], { r: [0, 0, 1.6] });
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.75, Math.PI / 2, 0);
  const f = face(fh, { y: 0.05, z: 0.115, gap: 0.062, r: 0.056, smile: 0.028, brows: true, browMat: D });
  const an = antennae(head, D, M, 1);
  const legs = legsOn(body, D, 3, { L: 1, r: 1 });
  return { root, body, head, face: f, legs, antennae: an, cap: null, p: { hood, fh }, mats: [M, D] };
}

function mariposa(): AntModel {
  const root = new THREE.Group(), body = group(root, [0, 0.24, 0]);
  const M = M4.moth().clone(), D = M4.mothDark().clone();
  const abdomen = group(body, [-0.26, -0.02, 0]);
  add(abdomen, SPH(0.12, 18, 14), M, [0, 0, 0], { s: [1.6, 0.95, 0.95] });
  for (let i = 0; i < 3; i++) add(abdomen, cached('mRing', () => new THREE.TorusGeometry(0.1, 0.012, 6, 18)), D, [-0.06 + i * 0.06, 0, 0], { r: [0, Math.PI / 2, 0], s: [1, 1 - i * 0.05, 1 - i * 0.05], cast: false });
  add(body, SPH(0.11, 18, 14), M, [-0.04, 0.02, 0], { s: [1.1, 1.05, 1.05] });
  // golinha peluda
  add(body, cached('mCollar', () => new THREE.TorusGeometry(0.1, 0.04, 8, 20)), M, [0.06, 0.03, 0], { r: [0, Math.PI / 2, 0] });
  const head = group(body, [0.15, 0.06, 0]);
  add(head, SPH(0.13, 20, 16), M, [0, 0, 0]);
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.55, Math.PI / 2, 0);
  const f = face(fh, { y: 0.04, z: 0.1, gap: 0.055, r: 0.052, smile: 0.024, brows: false, lidColor: 0xc8b8a0 });
  const an = antennae(head, D, D, 0.95, true);
  const wings: THREE.Group[] = [];
  for (const s of [-1, 1]) for (const k of [0, 1]) {
    const w = group(body, [-0.03 - k * 0.07, 0.1, s * 0.05]);
    const m = add(w, cached('mWing', () => { const g = new THREE.PlaneGeometry(0.44, 0.24); g.translate(-0.06, 0, 0.12); g.rotateX(-Math.PI / 2); return g; }), M4.mothWing(), [0, 0, 0], { cast: false });
    m.scale.set(k ? 0.75 : 1, 1, s * (k ? 0.8 : 1));
    m.rotation.y = k ? 0.5 * s : -0.15 * s;
    w.userData.s = s; w.userData.k = k;
    wings.push(w);
  }
  const legs = legsOn(body, D, 3, { L: 0.8, r: 0.8 });
  return { root, body, head, face: f, legs, antennae: an, cap: null, p: { abdomen, fh, wing0: wings[0], wing1: wings[1], wing2: wings[2], wing3: wings[3] }, mats: [M, D] };
}

function spiderBody(M: THREE.MeshPhysicalMaterial, D: THREE.MeshPhysicalMaterial, belly: THREE.Material) {
  const root = new THREE.Group(), body = group(root, [0, 0.3, 0]);
  const abd = group(body, [-0.2, 0.08, 0]);
  add(abd, SPH(0.24, 24, 18), M, [0, 0, 0], { s: [1.05, 1, 1] });
  // coraçãozinho rosa nas costas
  add(abd, cached('spHeart', () => { const sh = new THREE.Shape(); sh.moveTo(0, -0.06); sh.bezierCurveTo(-0.09, 0, -0.07, 0.07, 0, 0.04); sh.bezierCurveTo(0.07, 0.07, 0.09, 0, 0, -0.06); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.01, bevelEnabled: false }); return g; }), belly, [0.02, 0.17, 0], { r: [-Math.PI / 2 + 0.6, 0, Math.PI / 2], s: [1.4, 1.4, 1], cast: false });
  const head = group(body, [0.16, 0.02, 0]);
  add(head, SPH(0.15, 20, 16), M, [0, 0, 0]);
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.4, Math.PI / 2, 0);
  const f = face(fh, { y: 0.03, z: 0.12, gap: 0.06, r: 0.055, smile: 0.026, brows: true, browMat: D, lidColor: 0x4a2a7a });
  // olhinhos extras (aranha tem oito!)
  for (const [x, y] of [[-0.06, 0.1], [0.06, 0.1], [-0.11, 0.06], [0.11, 0.06]]) add(fh, SPH(0.014, 8, 6), MAT.iris, [x, y, 0.12], { cast: false });
  for (const s of [-1, 1]) add(head, cached('fang', () => new THREE.ConeGeometry(0.014, 0.05, 6)), MAT.white, [0.12, -0.08, s * 0.03], { r: [0, 0, Math.PI], cast: false });
  const legs = legsOn(body, D, 4, { L: 1.25, r: 1, spread: 0.06, y: -0.02 });
  return { root, body, head, face: f, legs, abd, fh };
}
function aranhinha(): AntModel {
  const M = M4.spider().clone(), D = M4.spiderDark().clone();
  const b = spiderBody(M, D, M4.spiderBelly());
  b.body.scale.setScalar(0.75);
  const thread = add(b.root, cached('thread', () => { const g = new THREE.CylinderGeometry(0.006, 0.006, 1, 4); g.translate(0, 0.5, 0); return g; }), M4.silk(), [0, 0.4, 0], { cast: false, recv: false });
  return { root: b.root, body: b.body, head: b.head, face: b.face, legs: b.legs, antennae: [], cap: null, p: { abd: b.abd, fh: b.fh, thread }, mats: [M, D] };
}
/** Dona Aranha: a tecelã, com xale de crochê, óculos de vovó e agulhas de tricô */
function aranha(): AntModel {
  const M = M4.spider().clone(), D = M4.spiderDark().clone();
  const b = spiderBody(M, D, M4.spiderBelly());
  b.body.position.y = 0.6;
  b.body.scale.setScalar(2.0);
  const shawl = group(b.body, [0.06, 0.05, 0]);
  add(shawl, SPH(0.17, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), M4.shawl(), [0, 0, 0], { s: [1.1, 0.9, 1.2], r: [0, 0, -0.5] });
  for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3; add(shawl, SPH(0.016, 8, 6), MAT.white, [Math.sin(a) * 0.05 - 0.06, -0.08, Math.cos(a) * 0.18], { cast: false }); }
  const glasses = group(b.head, [0.13, 0.04, 0]);
  for (const s of [-1, 1]) add(glasses, cached('glass', () => new THREE.TorusGeometry(0.035, 0.007, 6, 16)), M4.glasses(), [0, 0, s * 0.055], { r: [0, Math.PI / 2, 0] });
  add(glasses, cached('glassB', () => new THREE.CylinderGeometry(0.004, 0.004, 0.04, 4)), M4.glasses(), [0, 0.0, 0], { r: [Math.PI / 2, 0, 0] });
  // coque de vovó com um grampo de estrela
  const bun = group(b.head, [-0.08, 0.14, 0]);
  add(bun, SPH(0.07, 14, 10), D, [0, 0, 0]);
  add(bun, starGeo(0.03, 0.014, 0.01), M4.star(), [0.02, 0.06, 0.03], { cast: false });
  const knit = group(b.body, [0.22, -0.06, 0.08]);
  for (const s of [-1, 1]) add(knit, cached('needle', () => new THREE.CylinderGeometry(0.006, 0.006, 0.3, 6)), M4.glasses(), [0, 0, s * 0.03], { r: [0.3 * s, 0, 1.2] });
  add(knit, SPH(0.05, 12, 10), M4.shawl(), [0.02, -0.04, 0]);
  const thread = add(b.root, cached('thread', () => { const g = new THREE.CylinderGeometry(0.006, 0.006, 1, 4); g.translate(0, 0.5, 0); return g; }), M4.silk(), [0, 1.0, 0], { cast: false, recv: false });
  thread.scale.set(3, 1, 3);
  const stars = group(b.head, [0, 0.3, 0]); stars.visible = false;
  for (let i = 0; i < 4; i++) { const s = sprite(TEX.dizzy, 0xffffff, 0.1, 1, false); s.position.set(Math.cos(i * 1.57) * 0.18, 0, Math.sin(i * 1.57) * 0.18); stars.add(s); }
  return { root: b.root, body: b.body, head: b.head, face: b.face, legs: b.legs, antennae: [], cap: null, p: { abd: b.abd, fh: b.fh, shawl, glasses, knit, thread, stars }, mats: [M, D] };
}

const ANT4: Partial<Record<AntKind, () => AntModel>> = { sombra, mariposa, aranhinha, aranha };
export function buildAnt4(kind: AntKind): AntModel | null { return ANT4[kind]?.() ?? null; }
