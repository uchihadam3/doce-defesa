/** Miniaturas dos personagens renderizadas em 3D (para as cartas do forno, a loja e o almanaque). */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SWEETS, type AntKind, type SweetId } from '../data/defs';
import { buildAnt, buildSweet } from './models';

const cache = new Map<string, string>();
export function thumb(id: string): string { return cache.get(id) ?? ''; }

export async function renderThumbs(ids: (SweetId | AntKind)[], size = 192) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  let r: THREE.WebGLRenderer;
  try { r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch { return; }
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.setClearColor(0x000000, 0);
  const sc = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(r);
  sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  sc.environmentIntensity = 0.25;
  sc.add(new THREE.HemisphereLight(0xffffff, 0xb8806a, 1.1));
  const d = new THREE.DirectionalLight(0xffffff, 2.3); d.position.set(-2, 4, 3); sc.add(d);
  const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 30);
  const sweets = new Set<string>(Object.keys(SWEETS));
  for (const id of ids) {
    if (cache.has(id)) continue;
    const obj = sweets.has(id) ? buildSweet(id as SweetId).root : buildAnt(id as AntKind).root;
    if (!sweets.has(id)) obj.rotation.y = -0.6; else obj.rotation.y = 0.4;
    if (id === 'pacoca') obj.rotation.x = 0.35; // a paçoca é deitada: inclina para o rosto aparecer
    if (id === 'lagarta') obj.rotation.y = -0.35;
    sc.add(obj);
    const box = new THREE.Box3().setFromObject(obj);
    const c = box.getCenter(new THREE.Vector3());
    const sz = box.getSize(new THREE.Vector3()).length();
    cam.position.set(c.x + sz * 0.7, c.y + sz * 0.9, c.z + sz * 2.3);
    cam.lookAt(c);
    r.render(sc, cam);
    cache.set(id, cv.toDataURL('image/png'));
    sc.remove(obj);
    await new Promise((res) => setTimeout(res, 0));
  }
  r.dispose();
  r.forceContextLoss();
}
