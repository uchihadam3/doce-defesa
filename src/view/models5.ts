/**
 * Modelos do Mundo 5 (Picos de Sorvete).
 */
import * as THREE from 'three';
import { add, cached, glossy, sprite, TEX } from './kit';

const once = <T>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
export const ICE_MAT = once(() => new THREE.MeshPhysicalMaterial({ color: 0xc8ecff, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, emissive: new THREE.Color(0x4aa8e8), emissiveIntensity: 0.35, transparent: true, opacity: 0.88, envMapIntensity: 1.4 }));

/** cubinho de gelo do Picolé */
export function buildIceShot() {
  const g = new THREE.Group();
  add(g, cached('iceCube', () => new THREE.BoxGeometry(0.11, 0.11, 0.11)), ICE_MAT(), [0, 0, 0], { cast: false });
  const glow = sprite(TEX.glow, new THREE.Color(0.7, 1.1, 1.5), 0.4, 0.6); g.add(glow);
  void glossy;
  return g;
}
