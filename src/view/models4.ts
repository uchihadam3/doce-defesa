/**
 * Modelos do Mundo 4 (Bosque de Algodão-Doce, à noite).
 */
import * as THREE from 'three';
import { add, cached, glossy, sprite, TEX } from './kit';

const once = <T>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };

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
export const STAR_MAT = once(() => glossy(0xffd84d, 0.18, 1, { emissive: new THREE.Color(0xffb020), emissiveIntensity: 0.9 }));

/** a estrelinha que a Bala Estrela atira */
export function buildStarShot() {
  const g = new THREE.Group();
  add(g, starGeo(0.11, 0.05, 0.05), STAR_MAT(), [0, 0, 0], { cast: false });
  const glow = sprite(TEX.glow, new THREE.Color(1.6, 1.3, 0.5), 0.7, 0.8);
  g.add(glow);
  return g;
}
