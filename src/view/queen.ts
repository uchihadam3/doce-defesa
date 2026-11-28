/**
 * Rainha Formigona: a rainha das formigas. Grande, vaidosa e imponente, mas fofa — o mesmo estilo
 * das formigas (vermelho-castanho brilhante, olhos grandes), com coroa de cubos de açúcar e balas,
 * capa de veludo com gola de arminho, luvinhas brancas, pirulito-cetro e um abdômen comprido.
 * Segredo da história: um brilho roxo bem fraquinho nos olhos (ela está enfeitiçada pela Gulodice).
 *
 * Unidades: o modelo tem ~1.3 de altura com a coroa (escala 1). A frente é +x, como as formigas.
 */
import * as THREE from 'three';
import { add, cached, canvasTex, face, glossy, group, MAT, segment, SPH, sprite, std, taperTube, TEX, V3, lerp, type Face } from './kit';
import { RoundedBox, type Leg } from './models';

export interface QueenArm { shoulder: THREE.Group; elbow: THREE.Group; hand: THREE.Object3D }
export interface QueenModel {
  root: THREE.Group;
  /** tudo que respira/agacha junto */
  body: THREE.Group;
  abdomen: THREE.Group;
  thorax: THREE.Group;
  /** pescoço + cabeça (gire para olhar) */
  head: THREE.Group;
  face: Face;
  crown: THREE.Group;
  collar: THREE.Group;
  cape: THREE.Mesh;
  antennae: THREE.Group[];
  /** 4 patas de andar (as da frente viraram braços) */
  legs: Leg[];
  /** [0] = esquerdo (lado -z, segura o cetro), [1] = direito (lado +z, o que aponta) */
  arms: QueenArm[];
  scepter: THREE.Group;
  eyeGlow: THREE.Sprite[];
  mats: { body: THREE.MeshPhysicalMaterial; dark: THREE.MeshPhysicalMaterial; iris: THREE.MeshPhysicalMaterial; cape: THREE.MeshPhysicalMaterial };
  /** posições de repouso da capa (para o balanço) */
  capeRest: Float32Array;
  capeUV: Float32Array;
}

const spiralTex = () => canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#fff6fa'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#ff5c8a'; g.lineWidth = 9; g.lineCap = 'round';
  g.beginPath();
  for (let i = 0; i <= 200; i++) { const a = i * 0.16, r = i * 0.3; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
  g.stroke();
});
let SPIRAL: THREE.Texture | null = null;

export function buildQueen(): QueenModel {
  const root = new THREE.Group();
  const body = group(root);
  const M = glossy(0x9e3a1c, 0.3, 1, { sheen: 0.35, sheenColor: new THREE.Color(0xff9060) });
  const D = glossy(0x561c0e, 0.38, 0.8);
  const ring = glossy(0x6e2412, 0.34, 0.9);

  // ── abdômen comprido (o "vestido" da rainha), com listras ──
  const abdomen = group(body, [-0.46, 0.33, 0]);
  abdomen.rotation.z = 0.1;
  const A = [0.56, 0.31, 0.34] as const;
  add(abdomen, SPH(1, 32, 24), M, [0, 0, 0], { s: [A[0], A[1], A[2]] });
  for (const xl of [-0.3, -0.08, 0.14]) {
    const k = Math.sqrt(1 - (xl / A[0]) ** 2) * 1.015;
    add(abdomen, cached('qring', () => new THREE.TorusGeometry(1, 0.035, 8, 40)), ring, [xl, 0, 0], { r: [0, Math.PI / 2, 0], s: [A[2] * k, A[1] * k, 1], cast: false });
  }
  add(abdomen, SPH(0.08, 14, 10), D, [-0.55, -0.04, 0], { s: [0.7, 0.8, 0.8] }); // pontinha
  // cintura
  add(body, SPH(0.075, 16, 12), M, [0.06, 0.38, 0]);

  // ── tórax de pé (postura de rainha) ──
  const thorax = group(body, [0.17, 0.52, 0]);
  thorax.rotation.z = -0.22;
  add(thorax, SPH(1, 28, 20), M, [0, 0, 0], { s: [0.15, 0.22, 0.16] });

  // gola de arminho (bolinhas brancas com pintinhas pretas)
  const collar = group(body, [0.22, 0.73, 0]);
  const fur = std(0xfffaf6, 0.9, { bumpMap: TEX.noise, bumpScale: 1.5 });
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    add(collar, SPH(0.062, 14, 10), fur, [Math.cos(a) * 0.14, Math.sin(a * 2) * 0.01, Math.sin(a) * 0.15], { cast: false });
    if (i % 3 === 0) add(collar, cached('qspot', () => new THREE.CapsuleGeometry(0.008, 0.02, 2, 6)), MAT.chocDark, [Math.cos(a) * 0.19, 0.0, Math.sin(a) * 0.2], { cast: false });
  }

  // ── cabeça ──
  const head = group(body, [0.25, 0.92, 0]);
  add(head, SPH(0.215, 32, 24), M, [0, 0, 0], { s: [1, 0.95, 1.05] });
  const fh = group(head); fh.rotation.order = 'YXZ'; fh.rotation.set(-0.12, Math.PI / 2, 0);
  const f = face(fh, { y: 0.0, z: 0.175, gap: 0.085, r: 0.078, smile: 0.038, brows: true, browMat: D, lidColor: 0x7e2c16 });
  // íris própria (para o brilho roxo do feitiço) e batom
  const iris = glossy(0x2a1420, 0.2, 1, { emissive: new THREE.Color(0x9a3cff), emissiveIntensity: 0.0 });
  for (const p of f.pupils) p.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.material === MAT.iris) m.material = iris; });
  if (f.mouth) f.mouth.material = glossy(0xd8204a, 0.25, 1);
  // cílios (vaidosa) — 3 em cada olho, no canto de fora
  const lashMat = MAT.chocDark;
  f.eyes.children.forEach((e, i) => {
    const s = i === 0 ? -1 : 1;
    for (let k = 0; k < 3; k++) {
      const a = 0.55 + k * 0.32;
      add(e, cached('qlash', () => new THREE.CapsuleGeometry(0.007, 0.04, 2, 5)), lashMat, [s * Math.cos(a) * 0.08, Math.sin(a) * 0.09 + 0.01, 0.02], { r: [0, 0, s * (a - Math.PI / 2) * 1.1], cast: false });
    }
  });
  // pintinha de charme
  add(fh, SPH(0.011, 8, 6), MAT.chocDark, [0.13, -0.08, 0.15], { cast: false });
  // brilho do feitiço (bem fraquinho; controlado por setQueenSpell)
  const eyeGlow: THREE.Sprite[] = [];
  for (const s of [-1, 1]) { const g = sprite(TEX.glow, new THREE.Color(1.3, 0.35, 2.4), 0.26, 0); g.position.set(s * 0.085, 0.0, 0.24); fh.add(g); eyeGlow.push(g); }
  // mandíbulas
  for (const s of [-1, 1]) add(head, cached('qmand', () => new THREE.ConeGeometry(0.03, 0.09, 8)), D, [0.19, -0.11, s * 0.05], { r: [0, 0, -Math.PI / 2 - 0.5] });
  // antenas longas com cachinho
  const antennae: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const g = group(head, [0.02, 0.16, s * 0.08]);
    add(g, cached(`qant${s}`, () => taperTube([new V3(0, 0, 0), new V3(0.02, 0.14, s * 0.05), new V3(0.12, 0.25, s * 0.11), new V3(0.2, 0.24, s * 0.13), new V3(0.2, 0.18, s * 0.12)], 24, 6, (t) => lerp(0.016, 0.009, t))), D);
    add(g, SPH(0.03, 12, 10), M, [0.2, 0.18, s * 0.12]);
    antennae.push(g);
  }

  // ── coroa: anel de cubinhos de açúcar, balas e pontas douradas, almofadinha de veludo ──
  const crown = group(head, [0.0, 0.19, 0]);
  crown.rotation.set(0.12, 0, -0.16);
  const cushion = glossy(0x7a2a9a, 0.6, 0.3, { sheen: 1, sheenColor: new THREE.Color(0xd8a0ff) });
  add(crown, SPH(0.12, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), cushion, [0, 0.02, 0], { s: [1, 0.7, 1] });
  const candy = [0xff3a6a, 0x3ac8ff, 0x8fe36b, 0xffd84d];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const c = add(crown, cached('qcube', () => new RoundedBox(0.075, 0.014)), MAT.sugar, [Math.cos(a) * 0.12, 0.04, Math.sin(a) * 0.12], { r: [0, -a, 0] });
    c.castShadow = true;
    if (i % 2 === 0) add(crown, SPH(0.03, 14, 10), glossy(candy[(i / 2) % 4], 0.12, 1, { transmission: 0, emissive: new THREE.Color(candy[(i / 2) % 4]), emissiveIntensity: 0.25 }), [Math.cos(a) * 0.12, 0.105, Math.sin(a) * 0.12]);
    else add(crown, cached('qspike', () => new THREE.ConeGeometry(0.022, 0.08, 10)), MAT.gold, [Math.cos(a) * 0.12, 0.115, Math.sin(a) * 0.12]);
  }
  // bala de coração na frente
  const heart = group(crown, [0.135, 0.07, 0]); heart.rotation.y = Math.PI / 2;
  const hm = glossy(0xff4f8a, 0.15, 1, { emissive: new THREE.Color(0xff2a6a), emissiveIntensity: 0.3 });
  for (const s of [-1, 1]) add(heart, SPH(0.026, 12, 10), hm, [s * 0.018, 0.01, 0]);
  add(heart, cached('qheart', () => new THREE.ConeGeometry(0.037, 0.05, 14)), hm, [0, -0.022, 0], { r: [Math.PI, 0, 0] });
  // brilho de estrela na coroa
  const twinkle = sprite(TEX.star, new THREE.Color(3, 2.6, 2.2), 0.16); twinkle.position.set(0.05, 0.16, 0.08); crown.add(twinkle);

  // ── patas (4 de andar) ──
  const legs: Leg[] = [];
  [0, 1].forEach((i) => {
    for (const s of [-1, 1]) {
      const hip = group(body, [0.1 - i * 0.13, 0.42, s * 0.09]);
      const knee = new V3(0.06 - i * 0.2, 0.1, s * 0.22), foot = new V3(0.1 - i * 0.34, -0.41, s * 0.36);
      segment(hip, new V3(0, 0, 0), knee, 0.024, D);
      segment(hip, knee, foot, 0.02, D);
      add(hip, SPH(0.03, 10, 8), D, [foot.x, foot.y, foot.z], { s: [1.3, 0.7, 1] });
      legs.push({ hip, s, i, ph: (i % 2 === 0) === (s > 0) ? 0 : Math.PI });
    }
  });
  // ── braços (as patas da frente) com luvinhas brancas ──
  const glove = std(0xffffff, 0.55);
  const arms: QueenArm[] = [];
  for (const s of [-1, 1]) {
    const shoulder = group(body, [0.24, 0.64, s * 0.14]);
    segment(shoulder, new V3(0, 0, 0), new V3(0.05, -0.16, s * 0.05), 0.026, D);
    const elbow = group(shoulder, [0.05, -0.16, s * 0.05]);
    segment(elbow, new V3(0, 0, 0), new V3(0.16, -0.02, 0), 0.022, D);
    add(elbow, cached('qcuff', () => new THREE.CylinderGeometry(0.035, 0.03, 0.04, 14)), glove, [0.13, -0.016, 0], { r: [0, 0, Math.PI / 2] });
    const hand = add(elbow, SPH(0.042, 14, 10), glove, [0.18, -0.02, 0]);
    arms.push({ shoulder, elbow, hand });
  }
  // pose de repouso: mãozinhas na frente, elegantes
  arms[0].shoulder.rotation.set(0.15, 0, 0.1); arms[1].shoulder.rotation.set(-0.15, 0, 0.1);
  arms[0].elbow.rotation.z = 0.5; arms[1].elbow.rotation.z = 0.5;

  // cetro de pirulito na mão esquerda
  const scepter = group(arms[0].hand, [0, 0, 0]);
  add(scepter, cached('qstick', () => new THREE.CylinderGeometry(0.012, 0.012, 0.56, 10)), std(0xfffaf0, 0.5), [0, 0.18, 0]);
  if (!SPIRAL) SPIRAL = spiralTex();
  const lolly = std(0xffffff, 0.3, { map: SPIRAL });
  const side = glossy(0xff5c8a, 0.2, 1);
  const disc = new THREE.Mesh(cached('qlolly', () => new THREE.CylinderGeometry(0.13, 0.13, 0.05, 32)), [side, lolly, lolly]);
  disc.position.set(0, 0.52, 0); disc.rotation.set(Math.PI / 2, 0, 0); disc.castShadow = true;
  scepter.add(disc);
  const bow = group(scepter, [0, 0.38, 0]);
  for (const s of [-1, 1]) add(bow, cached('qbow', () => new THREE.ConeGeometry(0.035, 0.07, 10)), MAT.ribbon, [0, 0, s * 0.035], { r: [s * Math.PI / 2, 0, 0] });
  scepter.rotation.set(-0.25, 0, 0.35);

  // ── capa de veludo: parte de trás do pescoço, cai sobre o abdômen até o chão ──
  const NU = 16, NV = 12;
  const capeGeo = new THREE.PlaneGeometry(1, 1, NU, NV);
  const pos = capeGeo.attributes.position as THREE.BufferAttribute;
  const uv = capeGeo.attributes.uv as THREE.BufferAttribute;
  const cols = new Float32Array(pos.count * 3);
  const P = new V3(), P0 = new V3(), P1 = new V3(), P2 = new V3();
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i), v = 1 - uv.getY(i); // v = 0 no ombro, 1 na barra
    const a = lerp(-1.75, 1.75, u); // 0 = costas
    P0.set(0.22 - Math.cos(a) * 0.17, 0.78, Math.sin(a) * 0.19);
    P1.set(-0.42 - Math.cos(a) * 0.42, 0.98, Math.sin(a) * 0.46);
    P2.set(-0.62 - Math.cos(a) * 0.5, 0.03, Math.sin(a) * 0.6);
    const w0 = (1 - v) * (1 - v), w1 = 2 * v * (1 - v), w2 = v * v;
    P.set(0, 0, 0).addScaledVector(P0, w0).addScaledVector(P1, w1).addScaledVector(P2, w2);
    pos.setXYZ(i, P.x, P.y, P.z);
    // barra dourada e beirada da frente dourada
    const trim = v > 0.9 || u < 0.035 || u > 0.965;
    const c = trim ? new THREE.Color(0xffcf4a) : new THREE.Color(0xffffff);
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  capeGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  capeGeo.computeVertexNormals();
  const capeMat = new THREE.MeshPhysicalMaterial({ color: 0x6a2a9a, vertexColors: true, roughness: 0.75, sheen: 1, sheenRoughness: 0.4, sheenColor: new THREE.Color(0xe0a8ff), side: THREE.DoubleSide, envMapIntensity: 0.5 });
  const cape = new THREE.Mesh(capeGeo, capeMat);
  cape.castShadow = true; cape.receiveShadow = true;
  body.add(cape);

  root.traverse((o) => { if ((o as THREE.Mesh).isMesh && !(o as THREE.Mesh).castShadow) (o as THREE.Mesh).receiveShadow = true; });
  return {
    root, body, abdomen, thorax, head, face: f, crown, collar, cape, antennae, legs, arms, scepter, eyeGlow,
    mats: { body: M, dark: D, iris, cape: capeMat },
    capeRest: Float32Array.from(pos.array as Float32Array), capeUV: Float32Array.from(uv.array as Float32Array),
  };
}

/** força do feitiço nos olhos (0 = nada, 1 = bem visível). Na história fica fraquinho (~0.3–0.6). */
export function setQueenSpell(q: QueenModel, k: number) {
  for (const g of q.eyeGlow) (g.material as THREE.SpriteMaterial).opacity = Math.min(1, k) * 0.75;
  q.mats.iris.emissiveIntensity = k * 1.6;
}

/** balanço da capa: `wind` 0..1 (andar/brisa), `swish` -1..1 (giro rápido, joga a barra para o lado) */
export function waveCape(q: QueenModel, t: number, wind = 0.3, swish = 0) {
  const pos = q.cape.geometry.attributes.position as THREE.BufferAttribute;
  const R = q.capeRest, U = q.capeUV;
  for (let i = 0; i < pos.count; i++) {
    const u = U[i * 2], v = 1 - U[i * 2 + 1];
    const a = lerp(-1.75, 1.75, u);
    const w = v * v;
    const wave = Math.sin(t * 2.6 + u * 7 + v * 3) * 0.035 * wind * w + Math.sin(t * 4.1 - u * 5) * 0.015 * wind * w;
    const sx = -Math.cos(a) * wave, sz = Math.sin(a) * wave;
    pos.setXYZ(i, R[i * 3] + sx - Math.abs(swish) * 0.12 * w, R[i * 3 + 1] + Math.abs(swish) * 0.18 * w * (1 - Math.abs(Math.sin(a)) * 0.5), R[i * 3 + 2] + sz + swish * 0.35 * w);
  }
  pos.needsUpdate = true;
  q.cape.geometry.computeVertexNormals();
}
