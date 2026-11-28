/**
 * Modelos do Mundo 6 (Vulcão de Caramelo).
 */
import * as THREE from 'three';
import { add, cached, glossy, sprite, TEX } from './kit';

const once = <T>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
export const FIRE_MAT = once(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.2, 0.3) }));

/** bolinha de fogo da Bala Picante */
export function buildFireShot() {
  const g = new THREE.Group();
  add(g, cached('fireBall', () => new THREE.SphereGeometry(0.07, 12, 10)), FIRE_MAT(), [0, 0, 0], { cast: false });
  add(g, cached('fireCore', () => new THREE.SphereGeometry(0.045, 10, 8)), glossy(0xfff0a0, 0.2, 0.5, { emissive: new THREE.Color(0xffd040), emissiveIntensity: 1.2 }), [0.02, 0, 0], { cast: false });
  const glow = sprite(TEX.glow, new THREE.Color(1.8, 0.9, 0.3), 0.55, 0.85); g.add(glow);
  return g;
}
