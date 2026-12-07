/**
 * O palco 3D: renderizador, pós-processamento, cozinha, tabuleiro de waffle e a câmera que se ajusta à tela.
 * No celular em pé a câmera gira 90°: as formigas descem do alto e o bolo fica embaixo.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Settings } from '../core/settings';
import { add, cached, glossy, group, MAT, R, SPH, std, V3, damp } from './kit';
import { RoundedBox } from './models';
import { buildOrchard, type Orchard } from './orchard';
import { buildLake, type Lake } from './lake';
import { buildGrove, type Grove } from './grove';
import { buildPeaks, type Peaks } from './peaks';
import { buildVolcano, type Volcano } from './volcano';
import { buildVillage, type Village } from './village';
import { buildAnthill, type Anthill } from './anthill';
import { buildFactory, type Factory } from './factory';
import { buildCave, type Cave } from './cave';
import { buildBanquet, type Banquet } from './banquet';

export const colX = (c: number) => c - 4;
export const rowZ = (r: number) => r - 2;

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }';
function tiltShader(dir: THREE.Vector2) {
  return {
    uniforms: { tDiffuse: { value: null }, texel: { value: new THREE.Vector2() }, dir: { value: dir }, amount: { value: 3.0 }, center: { value: 0.5 }, band: { value: 0.26 } },
    vertexShader: VS,
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 texel, dir; uniform float amount, center, band; varying vec2 vUv;
    void main(){ float d = abs(vUv.y-center); float r = smoothstep(band, band+0.3, d)*amount; if(r<0.01){ gl_FragColor=texture2D(tDiffuse,vUv); return; }
    vec4 s=vec4(0.0); float w[5]; w[0]=0.227; w[1]=0.194; w[2]=0.121; w[3]=0.054; w[4]=0.016; s+=texture2D(tDiffuse,vUv)*w[0];
    for(int i=1;i<5;i++){ vec2 o=dir*texel*float(i)*r; s+=texture2D(tDiffuse,vUv+o)*w[i]; s+=texture2D(tDiffuse,vUv-o)*w[i]; } gl_FragColor=s; }`,
  };
}
const GRADE = {
  uniforms: { tDiffuse: { value: null }, vig: { value: 0.75 }, sat: { value: 1.12 }, fade: { value: 0 }, tint: { value: new THREE.Color(1.03, 1.0, 0.98) } },
  vertexShader: VS,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float vig, sat, fade; uniform vec3 tint; varying vec2 vUv;
  void main(){ vec4 c=texture2D(tDiffuse,vUv); float l=dot(c.rgb,vec3(.299,.587,.114)); c.rgb=mix(vec3(l),c.rgb,sat); c.rgb*=tint; vec2 q=vUv-0.5; c.rgb*=1.0-dot(q,q)*vig; c.rgb*=1.0-fade; gl_FragColor=c; }`,
};

const SANITIZE = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: VS,
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
  void main(){ vec4 c = texture2D(tDiffuse, vUv);
    if (any(isnan(c)) || any(isinf(c))) c = vec4(0.0, 0.0, 0.0, 1.0);
    gl_FragColor = clamp(c, vec4(0.0), vec4(64.0)); }`,
};

/** iluminação/céu de cada mundo */
interface Look { bg: number; fog: [number, number, number]; hemi: [number, number, number]; sun: [number, number, number, number, number]; rim: [number, number, number, number, number]; env: number; exposure: number; tint: [number, number, number]; sat: number; vig: number }
const LOOK2: Look = {
  bg: 0xffd6b4, fog: [0xf4d2b8, 34, 92],
  hemi: [0xffe6cc, 0x7a8a4a, 0.62],
  sun: [0xffcc8e, 2.45, -9.5, 7.6, 5.4],
  rim: [0xa8ccff, 0.85, 7, 5, -9],
  env: 0.13, exposure: 1.02, tint: [1.05, 1.0, 0.95], sat: 1.12, vig: 0.7,
};

const LOOK3: Look = {
  bg: 0xf4b8c0, fog: [0xe8b0b8, 30, 90],
  hemi: [0xffe0e8, 0x6a3a2a, 0.6],
  sun: [0xffb890, 2.35, -10, 6.4, 4.6],
  rim: [0xc8a8ff, 1.0, 7, 5, -9],
  env: 0.14, exposure: 1.02, tint: [1.04, 0.98, 1.0], sat: 1.1, vig: 0.72,
};

const LOOK81: Look = {
  bg: 0x2a0a3a, fog: [0x3a1a4a, 30, 80],
  hemi: [0xfff0e0, 0x4a2a5a, 0.72],
  sun: [0xfff0d0, 2.4, -8, 9, 5],
  rim: [0xffb8e8, 1.0, 7, 5, -9],
  env: 0.16, exposure: 1.02, tint: [1.04, 0.99, 1.0], sat: 1.12, vig: 0.75,
};

const LOOK51: Look = {
  bg: 0x2a1608, fog: [0x3a2010, 24, 66],
  hemi: [0xffd8a8, 0x3a2010, 0.72],
  sun: [0xffc880, 2.2, -8, 9, 5],
  rim: [0xff9ac8, 1.0, 7, 5, -9],
  env: 0.13, exposure: 1.05, tint: [1.05, 0.98, 0.95], sat: 1.08, vig: 0.82,
};

const LOOK21: Look = {
  bg: 0xf8c8e0, fog: [0xf4c0dc, 34, 90],
  hemi: [0xfff0f8, 0x8a5a8a, 0.72],
  sun: [0xfff4f0, 2.4, -8, 9, 5],
  rim: [0xc8a8ff, 1.0, 7, 5, -9],
  env: 0.16, exposure: 1.0, tint: [1.02, 0.98, 1.02], sat: 1.12, vig: 0.6,
};

const LOOK8: Look = {
  bg: 0x3a2014, fog: [0x4a2a1a, 26, 70],
  hemi: [0xffd8a8, 0x4a2a1a, 0.7],
  sun: [0xffc890, 2.2, -8, 9, 5],
  rim: [0xff9a6a, 1.0, 7, 5, -9],
  env: 0.13, exposure: 1.04, tint: [1.05, 0.99, 0.94], sat: 1.08, vig: 0.8,
};

const LOOK7: Look = {
  bg: 0xcfe8ff, fog: [0xe0f0ff, 40, 115],
  hemi: [0xfff4e0, 0x7a9a5a, 0.68],
  sun: [0xfff0d0, 2.5, -9, 8, 5.4],
  rim: [0xc8e0ff, 0.9, 7, 5, -9],
  env: 0.15, exposure: 1.0, tint: [1.02, 1.0, 0.98], sat: 1.1, vig: 0.62,
};

const LOOK6: Look = {
  bg: 0xf4b080, fog: [0xf0b088, 42, 120],
  hemi: [0xffe0c0, 0x6a3a2a, 0.66],
  sun: [0xffb070, 2.4, -10, 6.6, 4.6],
  rim: [0xff7a4a, 1.1, 7, 5, -9],
  env: 0.15, exposure: 1.0, tint: [1.03, 0.99, 0.96], sat: 1.06, vig: 0.7,
};

const LOOK5: Look = {
  bg: 0xcfe8ff, fog: [0xdcecff, 32, 95],
  hemi: [0xe8f4ff, 0x8aa0c8, 0.72],
  sun: [0xfff2e0, 2.3, -9, 8.4, 5.6],
  rim: [0xa8d8ff, 1.05, 7, 5, -9],
  env: 0.16, exposure: 0.98, tint: [0.98, 1.0, 1.05], sat: 1.06, vig: 0.62,
};

const LOOK4: Look = {
  bg: 0x1c1a40, fog: [0x2a2450, 26, 85],
  hemi: [0x9a9aff, 0x2a1a4a, 0.5],
  sun: [0xc8d0ff, 1.35, -8, 9, 6],
  rim: [0xff9ad8, 1.0, 7, 5, -9],
  env: 0.1, exposure: 1.04, tint: [0.95, 0.96, 1.08], sat: 1.08, vig: 0.85,
};

export interface Frame { portrait: boolean; top: number; bottom: number; left: number; right: number } // margens reservadas para a interface (fração da tela)

export class Stage {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);
  world = new THREE.Group(); // tudo que pertence à batalha
  set = new THREE.Group(); // cozinha
  board = new THREE.Group();
  composer!: EffectComposer;
  bloom!: UnrealBloomPass;
  tiltH!: ShaderPass; tiltV!: ShaderPass; grade!: ShaderPass;
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  rim: THREE.DirectionalLight;
  /** mundo cujo cenário está montado (1 = cozinha/waffle, 2 = pomar/tábua) */
  worldId = 1;
  private setW1 = new THREE.Group(); private boardW1 = new THREE.Group();
  private orchard: Orchard | null = null;
  private lake: Lake | null = null;
  private grove: Grove | null = null;
  private peaks: Peaks | null = null;
  volcano: Volcano | null = null;
  village: Village | null = null;
  anthill: Anthill | null = null;
  factory: Factory | null = null;
  cave: Cave | null = null;
  banquet: Banquet | null = null;
  private look1!: Look;
  private ambT = 0;
  portrait = false;
  frame: Frame = { portrait: false, top: 0.14, bottom: 0.04, left: 0.02, right: 0.02 };
  shake = 0;
  shakeOn = true;
  /** câmera livre (cutscenes/menu) ou a câmera da batalha */
  camMode: 'battle' | 'free' = 'battle';
  camLook = new V3(0.2, 0, 0.3);
  private base = { pos: new V3(), look: new V3() };
  private quality: Settings['quality'] = 'alta';
  private w = 1; private h = 1;
  parallax = { x: 0, y: 0, tx: 0, ty: 0 };
  hover: THREE.Mesh;
  /** perdeu o contexto 3D (falta de memória no celular) */
  lost = false;
  /** não troca a qualidade sozinho enquanto uma cutscene estiver rodando */
  perfHold = false;
  /** chamado quando a qualidade cai sozinha por o aparelho estar lento */
  onAutoQuality: (q: Settings['quality']) => void = () => {};
  private perf = { t: 0, frames: 0, slow: 0, fast: 0, ups: 0 };
  ghost: THREE.Group | null = null;

  constructor(public container: HTMLElement, quality: Settings['quality']) {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; }, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', () => { this.lost = false; this.setQuality('baixa'); this.onAutoQuality('baixa'); }, false);
    this.renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none';
    container.prepend(this.renderer.domElement);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.scene.background = new THREE.Color(0xd9aea0);
    this.scene.fog = new THREE.Fog(0xd9aea0, 40, 90);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.12;
    this.hemi = new THREE.HemisphereLight(0xfff2ec, 0x9a6a5a, 0.55);
    this.sun = new THREE.DirectionalLight(0xffe4c8, 2.1);
    this.sun.position.set(-5, 12, 7);
    this.sun.castShadow = true;
    Object.assign(this.sun.shadow.camera, { left: -10, right: 10, top: 8, bottom: -8, near: 2, far: 34 });
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.02; this.sun.shadow.radius = 4;
    const rim = new THREE.DirectionalLight(0xffc8e0, 0.9); rim.position.set(6, 5, -9);
    this.rim = rim;
    this.scene.add(this.hemi, this.sun, rim, this.set, this.world);
    this.world.add(this.board);
    this.set.add(this.setW1);
    this.board.add(this.boardW1);
    this.buildKitchen();
    this.buildBoard();
    this.hover = add(this.board, cached('hov', () => new RoundedBox(1, 0.12)), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false }), [0, 0.06, 0], { s: [0.94, 0.05, 0.94], cast: false, recv: false });
    this.hover.visible = false;
    this.setQuality(quality);
    this.look1 = this.readLook();
    new ResizeObserver(() => this.resize()).observe(container);
    this.resize();
  }

  setQuality(q: Settings['quality']) {
    this.quality = q;
    // pedido: mais nítido no celular. Mesmo na baixa a tela não fica borrada (o que a baixa corta são os efeitos)
    const pr = Math.min(window.devicePixelRatio || 1, q === 'alta' ? 2.5 : q === 'media' ? 2 : 1.5);
    this.renderer.setPixelRatio(pr);
    this.renderer.shadowMap.enabled = q !== 'baixa';
    this.sun.shadow.mapSize.set(q === 'alta' ? 2048 : 1024, q === 'alta' ? 2048 : 1024);
    this.sun.shadow.map?.dispose(); this.sun.shadow.map = null as unknown as THREE.WebGLRenderTarget;
    const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: q === 'baixa' ? 2 : 4 });
    this.composer?.dispose();
    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    // algumas placas de vídeo de celular soltam pixels inválidos (NaN/infinito); o brilho e o desfoque
    // espalhariam isso pela tela inteira (tela preta). Este filtro troca esses pixels antes.
    this.composer.addPass(new ShaderPass(SANITIZE));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.2, 0.5, 1.4);
    this.bloom.enabled = q !== 'baixa';
    this.composer.addPass(this.bloom);
    this.tiltH = new ShaderPass(tiltShader(new THREE.Vector2(1, 0)));
    this.tiltV = new ShaderPass(tiltShader(new THREE.Vector2(0, 1)));
    this.tiltH.enabled = this.tiltV.enabled = q !== 'baixa';
    this.composer.addPass(this.tiltH); this.composer.addPass(this.tiltV);
    this.grade = new ShaderPass(GRADE);
    this.composer.addPass(this.grade);
    this.composer.addPass(new OutputPass());
    this.resize();
  }

  resize() {
    const w = this.container.clientWidth || 1, h = this.container.clientHeight || 1;
    this.w = w; this.h = h;
    this.renderer.setSize(w, h, false);
    this.composer?.setSize(w, h);
    this.composer?.setPixelRatio(this.renderer.getPixelRatio());
    const pr = this.renderer.getPixelRatio();
    for (const p of [this.tiltH, this.tiltV]) if (p) (p.uniforms.texel.value as THREE.Vector2).set(1 / (w * pr), 1 / (h * pr));
    this.camera.aspect = w / h;
    this.portrait = h > w * 1.05;
    this.frame.portrait = this.portrait;
    if (this.camMode === 'battle') this.fitBattle();
  }

  /** margens da interface: chamadas pela HUD quando muda */
  setFrame(f: Partial<Frame>) { Object.assign(this.frame, f); if (this.camMode === 'battle') this.fitBattle(); }

  /** encontra a distância da câmera em que o tabuleiro, o bolo e a entrada cabem na tela livre */
  fitBattle() {
    const P = this.portrait;
    this.camera.fov = P ? 44 : 30;
    this.camera.updateProjectionMatrix();
    // bem de cima e perto: o tabuleiro ocupa o máximo da tela (o bolo pode ficar cortado na borda)
    const pitch = P ? 1.2 : 0.88; // ~69° / 50° (deitado: mais perto e menos mesa)
    const yaw = P ? -Math.PI / 2 : 0;
    const look = P ? new V3(-0.35, 0, 0.05) : new V3(-0.35, 0, 0.15);
    const dir = new V3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const pts: THREE.Vector3[] = [];
    for (const x of P ? [-6.0, 5.0] : [-5.8, 5.0]) { pts.push(new V3(x, 0, 2.85), new V3(x, 0, -2.85), new V3(x, 0.5, -2.85)); }
    const f = this.frame;
    const up = P ? new V3(1, 0, 0) : new V3(0, 0, -1);
    const right = P ? new V3(0, 0, 1) : new V3(1, 0, 0);
    const tanH = Math.tan((this.camera.fov * Math.PI) / 360);
    const L = new V3(), v = new V3();
    // para uma distância d, centraliza os pontos na área livre (algumas iterações) e diz se cabem
    const place = (d: number) => {
      let su = 0, sr = 0, ok = false;
      for (let k = 0; k < 6; k++) {
        L.copy(look).addScaledVector(up, su).addScaledVector(right, sr);
        this.camera.position.copy(L).addScaledVector(dir, d);
        this.camera.lookAt(L);
        this.camera.updateMatrixWorld();
        let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
        for (const p of pts) { v.copy(p).project(this.camera); const sx = (v.x + 1) / 2, sy = (1 - v.y) / 2; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); }
        ok = x1 - x0 <= 1 - f.left - f.right && y1 - y0 <= 1 - f.top - f.bottom;
        const ey = (y0 + y1) / 2 - (f.top + 1 - f.bottom) / 2, ex = (x0 + x1) / 2 - (f.left + 1 - f.right) / 2;
        const H = 2 * d * tanH;
        su -= ey * H * 0.9; sr += ex * H * this.camera.aspect * 0.9;
      }
      return ok;
    };
    let lo = 4, hi = 60;
    for (let it = 0; it < 22; it++) { const d = (lo + hi) / 2; if (place(d)) hi = d; else lo = d; }
    place(hi);
    this.base.look.copy(L);
    this.base.pos.copy(this.camera.position);
    this.camera.position.copy(this.base.pos);
    this.camera.lookAt(this.base.look);
  }

  private readLook(): Look {
    const sc = this.scene, fog = sc.fog as THREE.Fog, g = this.grade.uniforms, t = g.tint.value as THREE.Color;
    return {
      bg: (sc.background as THREE.Color).getHex(), fog: [fog.color.getHex(), fog.near, fog.far],
      hemi: [this.hemi.color.getHex(), this.hemi.groundColor.getHex(), this.hemi.intensity],
      sun: [this.sun.color.getHex(), this.sun.intensity, this.sun.position.x, this.sun.position.y, this.sun.position.z],
      rim: [this.rim.color.getHex(), this.rim.intensity, this.rim.position.x, this.rim.position.y, this.rim.position.z],
      env: sc.environmentIntensity, exposure: this.renderer.toneMappingExposure, tint: [t.r, t.g, t.b], sat: g.sat.value as number, vig: g.vig.value as number,
    };
  }
  private applyLook(L: Look) {
    const sc = this.scene;
    sc.background = new THREE.Color(L.bg);
    sc.fog = new THREE.Fog(L.fog[0], L.fog[1], L.fog[2]);
    this.hemi.color.setHex(L.hemi[0]); this.hemi.groundColor.setHex(L.hemi[1]); this.hemi.intensity = L.hemi[2];
    this.sun.color.setHex(L.sun[0]); this.sun.intensity = L.sun[1]; this.sun.position.set(L.sun[2], L.sun[3], L.sun[4]);
    this.rim.color.setHex(L.rim[0]); this.rim.intensity = L.rim[1]; this.rim.position.set(L.rim[2], L.rim[3], L.rim[4]);
    sc.environmentIntensity = L.env;
    this.renderer.toneMappingExposure = L.exposure;
    const g = this.grade.uniforms; (g.tint.value as THREE.Color).setRGB(L.tint[0], L.tint[1], L.tint[2]); g.sat.value = L.sat; g.vig.value = L.vig;
  }
  /**
   * Troca o cenário: 1 = Confeitaria da Vovó (cozinha + waffle), 2 = Pomar Cristalizado (quintal ao
   * amanhecer + tábua de cortar). O tabuleiro tem a mesma grade (9×5, topo em y=0), então faixas,
   * destaque e câmera continuam iguais. O pomar é montado na primeira vez que for pedido.
   */
  setWorld(n: number) {
    const w = (n >= 2 && n <= 8) || n === 21 || n === 51 || n === 81 ? n : 1;
    if (w === this.worldId && (w === 1 || (w === 2 && this.orchard) || (w === 3 && this.lake) || (w === 4 && this.grove) || (w === 5 && this.peaks) || (w === 6 && this.volcano) || (w === 7 && this.village) || (w === 8 && this.anthill) || (w === 21 && this.factory) || (w === 51 && this.cave) || (w === 81 && this.banquet))) return;
    if (w === 81 && !this.banquet) {
      this.banquet = buildBanquet();
      this.set.add(this.banquet.set);
      this.board.add(this.banquet.board);
    }
    if (w === 51 && !this.cave) {
      this.cave = buildCave();
      this.set.add(this.cave.set);
      this.board.add(this.cave.board);
    }
    if (w === 21 && !this.factory) {
      this.factory = buildFactory();
      this.set.add(this.factory.set);
      this.board.add(this.factory.board);
    }
    if (w === 8 && !this.anthill) {
      this.anthill = buildAnthill();
      this.set.add(this.anthill.set);
      this.board.add(this.anthill.board);
    }
    if (w === 7 && !this.village) {
      this.village = buildVillage();
      this.set.add(this.village.set);
      this.board.add(this.village.board);
    }
    if (w === 6 && !this.volcano) {
      this.volcano = buildVolcano();
      this.set.add(this.volcano.set);
      this.board.add(this.volcano.board);
    }
    if (w === 5 && !this.peaks) {
      this.peaks = buildPeaks();
      this.set.add(this.peaks.set);
      this.board.add(this.peaks.board);
    }
    if (w === 4 && !this.grove) {
      this.grove = buildGrove();
      this.set.add(this.grove.set);
      this.board.add(this.grove.board);
    }
    if (w === 2 && !this.orchard) {
      this.orchard = buildOrchard();
      this.set.add(this.orchard.set);
      this.board.add(this.orchard.board);
    }
    if (w === 3 && !this.lake) {
      this.lake = buildLake();
      this.set.add(this.lake.set);
      this.board.add(this.lake.board);
    }
    this.worldId = w;
    this.setW1.visible = this.boardW1.visible = w === 1;
    if (this.orchard) this.orchard.set.visible = this.orchard.board.visible = w === 2;
    if (this.lake) this.lake.set.visible = this.lake.board.visible = w === 3;
    if (this.grove) this.grove.set.visible = this.grove.board.visible = w === 4;
    if (this.peaks) { this.peaks.set.visible = this.peaks.board.visible = w === 5; if (w !== 5) this.peaks.setIce([]); }
    if (this.volcano) this.volcano.set.visible = this.volcano.board.visible = w === 6;
    if (this.village) { this.village.set.visible = this.village.board.visible = w === 7; if (w !== 7) this.village.setHoles([]); }
    if (this.anthill) { this.anthill.set.visible = this.anthill.board.visible = w === 8; if (w !== 8) this.anthill.setTunnels([]); }
    if (this.factory) { this.factory.set.visible = this.factory.board.visible = w === 21; if (w !== 21) this.factory.setBelts([]); }
    if (this.cave) this.cave.set.visible = this.cave.board.visible = w === 51;
    if (this.banquet) this.banquet.set.visible = this.banquet.board.visible = w === 81;
    this.applyLook(w === 81 ? LOOK81 : w === 51 ? LOOK51 : w === 21 ? LOOK21 : w === 8 ? LOOK8 : w === 7 ? LOOK7 : w === 6 ? LOOK6 : w === 5 ? LOOK5 : w === 4 ? LOOK4 : w === 3 ? LOOK3 : w === 2 ? LOOK2 : this.look1);
    this.moonV = -1; this.setMoon(0);
    // a sombra do sol baixo é mais comprida: um pouco mais de folga na caixa da sombra
    Object.assign(this.sun.shadow.camera, w >= 2 ? { left: -12, right: 12, top: 9, bottom: -9, near: 2, far: 40 } : { left: -10, right: 10, top: 8, bottom: -8, near: 2, far: 34 });
    this.sun.shadow.camera.updateProjectionMatrix();
    this.setLanes(this.openLanes);
  }
  /** Mundo 4: a lua (0 escondida … 1 cheia) clareia o bosque */
  private moonV = 0;
  setMoon(v: number) {
    if (this.worldId !== 4 || Math.abs(v - this.moonV) < 0.002) return;
    this.moonV = v;
    this.grove?.setMoon(v);
    this.hemi.intensity = LOOK4.hemi[2] * (1 + v * 0.7);
    this.sun.intensity = LOOK4.sun[1] * (1 + v * 0.8);
  }
  /** Mundo 3: faixas de calda (os quadradinhos da barra derretem) */
  setLiquid(rows: number[]) { this.lake?.setLiquid(this.worldId === 3 ? rows : []); }
  /** Mundo 8: túneis */
  setBelts(rows: number[]) { this.factory?.setBelts(this.worldId === 21 ? rows : []); }
  beltKick(turbo: boolean) { this.factory?.kick(turbo); }
  spinWarn(dir: number) { this.banquet?.warn(dir); }
  spinTable(dir: number) { this.banquet?.spin(dir); }
  setTunnels(t: [number, number, number, number][]) { this.anthill?.setTunnels(this.worldId === 8 ? t : []); }
  /** Mundo 7: bueiros */
  setHoles(h: [number, number][]) { this.village?.setHoles(this.worldId === 7 ? h : []); }
  /** Mundo 5: pistas de gelo liso */
  setIce(rows: number[]) { this.peaks?.setIce(this.worldId === 5 ? rows : []); }

  kick(amount: number) { if (this.shakeOn) this.shake = Math.max(this.shake, amount); }

  /** mede os quadros por segundo; se ficar lento por alguns segundos, baixa a qualidade */
  private watchPerf(dt: number) {
    const P = this.perf;
    if (document.hidden || dt <= 0 || this.perfHold) { P.t = 0; P.frames = 0; return; }
    P.t += dt; P.frames++;
    if (P.t < 2) return;
    const fps = P.frames / P.t;
    P.t = 0; P.frames = 0;
    if (fps < 26 && this.quality !== 'baixa') {
      P.slow++; P.fast = 0;
      if (P.slow >= 2) { P.slow = 0; const q = this.quality === 'alta' ? 'media' : 'baixa'; this.setQuality(q); this.onAutoQuality(q); }
    } else P.slow = 0;
    // sobrando fôlego por um bom tempo: volta a subir a qualidade (no máximo duas vezes por sessão, para não ficar pulando)
    if (fps > 50 && this.quality !== 'alta' && P.ups < 2) {
      P.fast++;
      if (P.fast >= 5) { P.fast = 0; P.ups++; const q = this.quality === 'baixa' ? 'media' : 'alta'; this.setQuality(q); this.onAutoQuality(q); }
    } else if (fps <= 50) P.fast = 0;
  }

  render(dt: number) {
    if (this.lost) return;
    this.watchPerf(dt);
    if (this.orchard && this.worldId === 2 && this.set.visible) { this.ambT += dt; this.orchard.tick(Math.min(dt, 0.05), this.ambT); }
    if (this.lake && this.worldId === 3 && this.set.visible) { this.ambT += dt; this.lake.tick(Math.min(dt, 0.05), this.ambT); }
    if (this.grove && this.worldId === 4 && this.set.visible) { this.ambT += dt; this.grove.tick(Math.min(dt, 0.05), this.ambT); }
    if (this.peaks && this.worldId === 5 && this.set.visible) { this.ambT += dt; this.peaks.tick(Math.min(dt, 0.05), this.ambT); }
    if (this.banquet && this.worldId === 81 && this.set.visible) { this.ambT += dt; this.banquet.tick(Math.min(dt, 0.05), this.ambT); }
    if (this.cave && this.worldId === 51 && this.set.visible) { this.ambT += dt; this.cave.tick(Math.min(dt, 0.05), this.ambT); }
    if (this.factory && this.worldId === 21 && this.set.visible) { this.ambT += dt; this.factory.tick(Math.min(dt, 0.05), this.ambT); }
    if (this.anthill && this.worldId === 8 && this.set.visible) { this.ambT += dt; this.anthill.tick(Math.min(dt, 0.05), this.ambT); }
    if (this.village && this.worldId === 7 && this.set.visible) { this.ambT += dt; this.village.tick(Math.min(dt, 0.05), this.ambT); }
    if (this.volcano && this.worldId === 6 && this.set.visible) { this.ambT += dt; this.volcano.tick(Math.min(dt, 0.05), this.ambT); }
    if (this.camMode === 'battle') {
      const p = this.parallax;
      p.x = damp(p.x, p.tx, 2.5, dt); p.y = damp(p.y, p.ty, 2.5, dt);
      this.camera.position.copy(this.base.pos);
      const right = this.portrait ? new V3(0, 0, 1) : new V3(1, 0, 0);
      this.camera.position.addScaledVector(right, p.x * 0.5).add(new V3(0, p.y * 0.3, 0));
      this.camera.lookAt(this.base.look);
    }
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 2.5);
      const s = this.shake * this.shake * 0.18;
      this.camera.position.add(new V3(R(-s, s), R(-s, s), R(-s, s)));
    }
    const tb = this.portrait ? 0.5 : 0.5;
    (this.tiltH.uniforms.center.value as number) = tb;
    this.tiltV.uniforms.center.value = tb;
    this.composer.render(dt);
  }

  /** casa do tabuleiro sob o ponteiro (ou null) */
  private ray = new THREE.Raycaster();
  private plane = new THREE.Plane(new V3(0, 1, 0), 0);
  pick(clientX: number, clientY: number): { row: number; col: number; x: number; z: number } | null {
    const r = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(ndc, this.camera);
    const hit = new V3();
    if (!this.ray.ray.intersectPlane(this.plane, hit)) return null;
    const col = Math.round(hit.x + 4), row = Math.round(hit.z + 2);
    return { row, col, x: hit.x, z: hit.z };
  }
  /** posição na tela (px) de um ponto do mundo */
  toScreen(p: THREE.Vector3) {
    const v = p.clone().project(this.camera);
    return { x: ((v.x + 1) / 2) * this.w, y: ((1 - v.y) / 2) * this.h };
  }
  /** ponto do mundo na frente da câmera que corresponde a um ponto da tela (para voar até a HUD) */
  fromScreen(x: number, y: number, dist = 6) {
    const v = new V3((x / this.w) * 2 - 1, -(y / this.h) * 2 + 1, 0.5).unproject(this.camera);
    return this.camera.position.clone().addScaledVector(v.sub(this.camera.position).normalize(), dist);
  }

  // ───────────── cenário ─────────────
  private buildKitchen() {
    const s = this.setW1;
    add(s, new THREE.PlaneGeometry(60, 40), MAT.marble, [2, -0.36, 1], { r: [-Math.PI / 2, 0, 0], cast: false });
    add(s, new THREE.PlaneGeometry(60, 14), MAT.wall, [2, 6.6, -7.4], { cast: false });
    add(s, new THREE.PlaneGeometry(40, 14), MAT.wall, [16, 6.6, 0], { r: [0, -Math.PI / 2, 0], cast: false });
    add(s, new THREE.BoxGeometry(60, 0.3, 0.6), std(0xfff4ee, 0.4), [2, -0.2, -7.15], { cast: false });
    // janela com a lua (vista do celular em pé)
    const win = group(s, [15.9, 4.2, -1]); win.rotation.y = -Math.PI / 2;
    add(win, new THREE.PlaneGeometry(4, 3), new THREE.MeshBasicMaterial({ color: 0x2b2a5a }), [0, 0, 0], { cast: false });
    add(win, SPH(0.45), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.5, 1.2) }), [0.9, 0.6, 0.05], { cast: false });
    for (const [w, h, x, y] of [[4.3, 0.18, 0, 1.55], [4.3, 0.25, 0, -1.55], [0.14, 3, 0, 0], [4, 0.12, 0, 0]]) add(win, new THREE.BoxGeometry(w, h, 0.2), std(0xfff8f0, 0.4), [x, y, 0.08]);
    // rolo de massa
    const rp = group(s, [1.5, -0.12, 4.3]); rp.rotation.y = 0.12;
    add(rp, new THREE.CylinderGeometry(0.22, 0.22, 3.2, 32), MAT.wood, [0, 0, 0], { r: [0, 0, Math.PI / 2] });
    for (const k of [-1, 1]) add(rp, new THREE.CylinderGeometry(0.08, 0.08, 0.6, 16), MAT.wood, [k * 1.9, 0, 0], { r: [0, 0, Math.PI / 2] });
    // pote de vidro com balas
    const jar = group(s, [-8.4, -0.36, -3.6]);
    add(jar, new THREE.CylinderGeometry(0.8, 0.8, 1.7, 40, 1, true), MAT.glass, [0, 0.85, 0], { cast: false });
    add(jar, new THREE.CylinderGeometry(0.85, 0.85, 0.22, 40), glossy(0xff9ab8, 0.3), [0, 1.8, 0]);
    const cols = [0xff4f8a, 0x4fc8ff, 0xffd84d, 0x8fe388, 0xb48cff];
    for (let i = 0; i < 40; i++) add(jar, SPH(0.16, 14, 10), glossy(cols[i % 5], 0.2, 1), [R(-0.55, 0.55), R(0.2, 1.2), R(-0.55, 0.55)], { cast: false });
    // vaso de rosas
    const vase = group(s, [-8.2, -0.36, 3.0]);
    add(vase, new THREE.CylinderGeometry(0.35, 0.28, 0.9, 32), glossy(0xffffff, 0.15, 1), [0, 0.45, 0]);
    for (let i = 0; i < 6; i++) { const a = i * 1.05; const rose = group(vase, [Math.cos(a) * 0.3, 1.25 + R(-0.1, 0.15), Math.sin(a) * 0.3]); for (let k = 0; k < 6; k++) add(rose, SPH(0.12 - k * 0.012, 14, 10), MAT.rose, [Math.cos(k * 2.4) * 0.05, k * 0.02, Math.sin(k * 2.4) * 0.05], { s: [1, 0.7, 1] }); add(vase, SPH(0.12, 10, 8), MAT.leaf, [Math.cos(a + 0.5) * 0.4, 1.0, Math.sin(a + 0.5) * 0.4], { s: [1.3, 0.3, 0.7] }); }
    // saco de açúcar tombado (de onde vêm as formigas)
    const bag = group(s, [7.2, -0.36, -1.9]); bag.rotation.y = -0.5;
    add(bag, new RoundedBox(1, 0.2), MAT.paper, [0, 0.45, 0], { s: [1.6, 1.0, 1.1], r: [0, 0, 1.45] });
    add(bag, new THREE.BoxGeometry(0.3, 0.9, 1.0), MAT.paper, [-0.95, 0.5, 0], { r: [0, 0, 1.2] });
    add(bag, new THREE.PlaneGeometry(0.7, 0.4), std(0xff7aa0, 0.6), [0.05, 0.96, 0.25], { r: [-Math.PI / 2, 0, 1.45], cast: false });
    const dummy = new THREE.Object3D();
    const spill = new THREE.InstancedMesh(cached('spillc', () => new RoundedBox(0.09, 0.02)), MAT.sugar, 220);
    for (let i = 0; i < 220; i++) { const a = R(-1.2, 1.2), d = R(0.3, 1.6) * R(0.4, 1); dummy.position.set(-0.9 - Math.cos(a) * d, 0.04 + R(0, 0.06) * (1.6 - d), Math.sin(a) * d * 1.1); dummy.rotation.set(R(0, 3), R(0, 3), R(0, 3)); dummy.scale.setScalar(R(0.4, 1.1)); dummy.updateMatrix(); spill.setMatrixAt(i, dummy.matrix); }
    bag.add(spill);
    // granulado espalhado no balcão
    for (const c of cols) {
      const im = new THREE.InstancedMesh(cached('cspr', () => new THREE.CapsuleGeometry(0.014, 0.05, 2, 5)), glossy(c, 0.3, 0.8), 30);
      for (let i = 0; i < 30; i++) { let x, z; do { x = R(-10, 10); z = R(-5, 6); } while (Math.abs(x) < 5.4 && Math.abs(z) < 3.3); dummy.position.set(x, -0.34, z); dummy.rotation.set(Math.PI / 2, 0, R(0, 6.3)); dummy.scale.setScalar(1); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); }
      s.add(im);
    }
  }

  private buildBoard() {
    const b = this.boardW1;
    const W = 9.5, D = 5.5;
    add(b, new RoundedBox(1, 0.04), MAT.waffle, [0, -0.18, 0], { s: [W, 0.36, D] });
    const dummy = new THREE.Object3D();
    const big = new THREE.InstancedMesh(new RoundedBox(1, 0.35), MAT.waffleRidge, 40);
    let n = 0;
    for (let c = 0; c <= 9; c++) { dummy.position.set(colX(c) - 0.5, 0.07, 0); dummy.scale.set(0.12, 0.16, D - 0.25); dummy.updateMatrix(); big.setMatrixAt(n++, dummy.matrix); }
    for (let r = 0; r <= 5; r++) { dummy.position.set(0, 0.07, rowZ(r) - 0.5); dummy.scale.set(W - 0.25, 0.16, 0.12); dummy.updateMatrix(); big.setMatrixAt(n++, dummy.matrix); }
    big.count = n; big.castShadow = true; big.receiveShadow = true; b.add(big);
    const small = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), MAT.waffle, 40);
    n = 0;
    for (let c = 0; c < 9; c++) { dummy.position.set(colX(c), 0.025, 0); dummy.scale.set(0.05, 0.06, D - 0.3); dummy.updateMatrix(); small.setMatrixAt(n++, dummy.matrix); }
    for (let r = 0; r < 5; r++) { dummy.position.set(0, 0.025, rowZ(r)); dummy.scale.set(W - 0.3, 0.06, 0.05); dummy.updateMatrix(); small.setMatrixAt(n++, dummy.matrix); }
    small.count = n; small.receiveShadow = true; b.add(small);
    for (let i = 0; i < 7; i++) { const x = -4.4 + i * 1.45 + R(-0.3, 0.3); const h = R(0.12, 0.3); add(b, new THREE.CapsuleGeometry(0.05, h, 4, 10), MAT.honey, [x, -0.05 - h / 2, D / 2 + 0.01], { cast: false }); }
    const dust = new THREE.InstancedMesh(SPH(0.012, 6, 4), std(0xffffff, 0.8), 500);
    for (let i = 0; i < 500; i++) { dummy.position.set(R(-4.7, 4.7), R(0.005, 0.07), R(-2.7, 2.7)); dummy.scale.setScalar(R(0.5, 1.4)); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); dust.setMatrixAt(i, dummy.matrix); }
    dust.castShadow = false; b.add(dust);
  }

  /** escurece as faixas fechadas (fases iniciais) */
  private lanes: THREE.Mesh[] = [];
  private openLanes = [0, 1, 2, 3, 4];
  setLanes(open: number[]) {
    for (const l of this.lanes) l.removeFromParent();
    this.lanes = [];
    this.openLanes = [...open];
    const y = this.worldId === 2 && this.orchard ? this.orchard.laneY : this.worldId === 3 && this.lake ? this.lake.laneY : this.worldId === 4 && this.grove ? this.grove.laneY : this.worldId === 5 && this.peaks ? this.peaks.laneY : this.worldId === 6 && this.volcano ? this.volcano.laneY : this.worldId === 7 && this.village ? this.village.laneY : this.worldId === 81 && this.banquet ? this.banquet.laneY : this.worldId === 51 && this.cave ? this.cave.laneY : this.worldId === 21 && this.factory ? this.factory.laneY : this.worldId === 8 && this.anthill ? this.anthill.laneY : 0.17;
    for (let r = 0; r < 5; r++) {
      if (open.includes(r)) continue;
      const m = add(this.board, cached('laneG', () => new THREE.PlaneGeometry(9.4, 0.98)), new THREE.MeshBasicMaterial({ color: this.worldId >= 2 ? 0x3a2410 : 0x3a1a0e, transparent: true, opacity: this.worldId >= 2 ? 0.5 : 0.42, depthWrite: false }), [0, y, rowZ(r)], { r: [-Math.PI / 2, 0, 0], cast: false, recv: false });
      this.lanes.push(m);
    }
  }
}
