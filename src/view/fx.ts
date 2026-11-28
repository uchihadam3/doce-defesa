/** Partículas e efeitos: granulado, poeira, corações, confete, anéis, explosões. */
import * as THREE from 'three';
import { cached, glossy, MAT, R, sprite, sprMat, std, TEX, V3, SPRINKLE_COLORS } from './kit';
import { crumbGeo, M2, popGeo, TEX2 } from './models2';

interface P { obj: THREE.Object3D; v?: THREE.Vector3; spin?: THREE.Vector3; life: number; t: number; kind: 'bit' | 'sprite' | 'ring' | 'trail' | 'text' | 'custom'; grow?: number; r1?: number; sway?: number; twinkle?: boolean; bounce?: boolean; baseOp?: number; follow?: () => THREE.Vector3; fn?: (p: P, dt: number, u: number) => void; floor?: number }

export class Fx {
  list: P[] = [];
  constructor(public root: THREE.Object3D) {}

  update(dt: number) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.t += dt;
      const u = p.t / p.life;
      const o = p.obj;
      if (p.fn) {
        p.fn(p, dt, Math.min(1, u));
      } else if (p.kind === 'ring') {
        o.scale.setScalar(0.2 + u * (p.r1 ?? 2));
        ((o as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (p.baseOp ?? 0.6) * (1 - u) * (1 - u);
      } else if (p.kind === 'sprite' || p.kind === 'text') {
        if (p.v) o.position.addScaledVector(p.v, dt);
        if (p.follow) o.position.add(p.follow());
        if (p.grow) o.scale.multiplyScalar(1 + dt * p.grow);
        if (p.sway != null) o.position.x += Math.sin(p.t * 5 + p.sway) * dt * 0.3;
        const m = (o as THREE.Sprite).material as THREE.SpriteMaterial;
        m.opacity = (p.twinkle ? Math.abs(Math.sin(p.t * 14)) : (p.baseOp ?? 0.85)) * Math.min(1, (1 - u) * 3);
      } else {
        if (p.v) {
          p.v.y -= 9 * dt;
          o.position.addScaledVector(p.v, dt);
          const fl = p.floor ?? 0.03;
          if (p.bounce && o.position.y < fl) { o.position.y = fl; p.v.y = Math.abs(p.v.y) * 0.35; p.v.x *= 0.6; p.v.z *= 0.6; if (p.spin) p.spin.multiplyScalar(0.5); }
        }
        if (p.spin) { o.rotation.x += p.spin.x * dt; o.rotation.y += p.spin.y * dt; o.rotation.z += p.spin.z * dt; }
        const k = u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1;
        o.scale.setScalar(Math.max(0.01, p.kind === 'trail' ? 1 - u : k));
      }
      if (u >= 1) { o.removeFromParent(); this.list.splice(i, 1); }
    }
  }
  clear() { for (const p of this.list) p.obj.removeFromParent(); this.list = []; }

  bits(pos: THREE.Vector3, colors: number[], n = 10, up = 1.6, size = 0.035, mat?: THREE.Material) {
    const geo = cached(`fxb${size}`, () => new THREE.CapsuleGeometry(size * 0.4, size, 2, 5));
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(geo, mat ?? sprMat(colors[i % colors.length]));
      m.position.copy(pos); m.rotation.set(R(0, 3), R(0, 3), R(0, 3)); m.castShadow = true;
      this.root.add(m);
      this.list.push({ obj: m, kind: 'bit', v: new V3(R(-1.4, 1.4), R(0.6, 1.4) * up, R(-1.1, 1.1)), spin: new V3(R(-12, 12), R(-12, 12), 0), life: R(0.9, 1.5), t: 0, bounce: true });
    }
  }
  sprinkles(pos: THREE.Vector3, n = 7) { this.bits(pos, SPRINKLE_COLORS, n, 1.4); }
  choc(pos: THREE.Vector3, n = 18) { this.bits(pos, [0x3a1a0e, 0x4a2414, 0x2a120a], n, 2.1, 0.05); }
  coco(pos: THREE.Vector3, n = 12) {
    const geo = cached('fxc', () => new THREE.BoxGeometry(0.04, 0.008, 0.02));
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, MAT.coco); m.position.copy(pos); this.root.add(m); this.list.push({ obj: m, kind: 'bit', v: new V3(R(-1.6, 2), R(0.8, 2.2), R(-0.7, 0.7)), spin: new V3(R(-10, 10), R(-10, 10), 0), life: R(1, 1.6), t: 0, bounce: true }); }
  }
  dirt(pos: THREE.Vector3, n = 10) { this.bits(pos, [0x8a5a3a, 0xa87a5a, 0x6a4a2a], n, 1.5, 0.05, MAT.dirt); }
  confetti(pos: THREE.Vector3, n = 40) {
    const cols = [0xff6f9a, 0xffd36b, 0x8fe3b0, 0x8fc8ff, 0xffffff];
    const geo = cached('conf', () => new THREE.PlaneGeometry(0.06, 0.035));
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(geo, cached(`cm${i % 5}`, () => new THREE.BufferGeometry()) && confMat(cols[i % 5]));
      m.position.copy(pos).add(new V3(0, 0.5, 0)); this.root.add(m);
      this.list.push({ obj: m, kind: 'bit', v: new V3(R(-1.6, 1.6), R(2, 4), R(-1.2, 1.2)), spin: new V3(R(-14, 14), R(-14, 14), R(-14, 14)), life: R(1.4, 2.2), t: 0, bounce: true });
    }
  }
  puff(pos: THREE.Vector3, color = 0xffffff, n = 6, size = 0.5) {
    for (let i = 0; i < n; i++) {
      const s = sprite(TEX.glow, color, size * R(0.6, 1.1), 0.7, false);
      s.position.copy(pos).add(new V3(R(-0.2, 0.2), R(0, 0.2), R(-0.2, 0.2)));
      this.root.add(s);
      this.list.push({ obj: s, kind: 'sprite', v: new V3(R(-0.5, 0.5), R(0.3, 0.9), R(-0.4, 0.4)), life: R(0.5, 0.9), t: 0, grow: 1.0, baseOp: 0.7 });
    }
  }
  sparkle(pos: THREE.Vector3, color?: THREE.Color, n = 6, spread = 0.4) {
    for (let i = 0; i < n; i++) {
      const s = sprite(TEX.star, color ?? new THREE.Color(3, 2.6, 2.8), R(0.12, 0.26));
      s.position.copy(pos).add(new V3(R(-spread, spread), R(0, spread), R(-spread, spread)));
      this.root.add(s);
      this.list.push({ obj: s, kind: 'sprite', v: new V3(0, R(0.2, 0.6), 0), life: R(0.4, 0.9), t: 0, twinkle: true });
    }
  }
  hearts(pos: THREE.Vector3, n = 5, size = 1) {
    for (let i = 0; i < n; i++) {
      const s = sprite(TEX.heart, new THREE.Color(2.2, 0.9, 1.3), R(0.18, 0.32) * size, 1, false);
      s.position.copy(pos).add(new V3(R(-0.3, 0.3), R(0, 0.3), R(-0.2, 0.2)));
      this.root.add(s);
      this.list.push({ obj: s, kind: 'sprite', v: new V3(R(-0.3, 0.3), R(0.6, 1.1), 0), life: R(1, 1.6), t: 0, sway: R(0, 6), baseOp: 1 });
    }
  }
  icon(tex: THREE.Texture, pos: THREE.Vector3, size = 0.3, life = 1, rise = 0.6) {
    const s = sprite(tex, 0xffffff, size, 1, false);
    s.position.copy(pos);
    this.root.add(s);
    this.list.push({ obj: s, kind: 'sprite', v: new V3(0, rise, 0), life, t: 0, baseOp: 1 });
    return s;
  }
  ring(pos: THREE.Vector3, color: number, r1 = 2.2, life = 0.6, op = 0.6) {
    const m = new THREE.Mesh(cached('ringg', () => new THREE.RingGeometry(0.8, 1, 48)), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.copy(pos); m.position.y = 0.08;
    this.root.add(m);
    this.list.push({ obj: m, kind: 'ring', r1, life, t: 0, baseOp: op });
  }
  trail(pos: THREE.Vector3, color: number, size = 0.022) {
    const m = new THREE.Mesh(cached(`tr${size}`, () => new THREE.SphereGeometry(size, 6, 4)), cached(`trm${color}`, () => new THREE.BufferGeometry()) && trailMat(color));
    m.position.copy(pos).add(new V3(R(-0.04, 0.04), R(-0.04, 0.04), R(-0.04, 0.04)));
    this.root.add(m);
    this.list.push({ obj: m, kind: 'trail', life: 0.35, t: 0 });
  }
  flash(pos: THREE.Vector3, color: THREE.Color, size = 2) {
    const s = sprite(TEX.glow, color, size, 1);
    s.position.copy(pos);
    this.root.add(s);
    this.list.push({ obj: s, kind: 'sprite', life: 0.35, t: 0, grow: 1.5, baseOp: 1 });
  }
}
export interface Fx {
  /** névoa cítrica (bala de limão) */
  mist(pos: THREE.Vector3, n?: number): void;
  steam(pos: THREE.Vector3): void;
  /** nuvem de pólen brilhante sobre uma faixa */
  pollen(z: number, x0: number, x1: number, y?: number): void;
  /** folha caindo balançando (saúva) */
  flutter(obj: THREE.Object3D, v: THREE.Vector3): void;
  crumbs(pos: THREE.Vector3, n?: number, up?: number): void;
  popBurst(pos: THREE.Vector3): void;
  note(pos: THREE.Vector3): void;
  custom(obj: THREE.Object3D, life: number, fn: (p: P, dt: number, u: number) => void): void;
}
Fx.prototype.custom = function (this: Fx, obj, life, fn) { this.root.add(obj); this.list.push({ obj, kind: 'custom', life, t: 0, fn }); };
Fx.prototype.mist = function (this: Fx, pos, n = 5) {
  for (let i = 0; i < n; i++) {
    const s = sprite(TEX2.steam(), new THREE.Color(1.0, 0.95, 0.45), R(0.16, 0.28), 0.32, false);
    s.position.copy(pos).add(new V3(R(-0.25, 0.25), R(0, 0.2), R(-0.2, 0.2)));
    this.root.add(s);
    this.list.push({ obj: s, kind: 'sprite', v: new V3(R(-0.25, 0.25), R(0.25, 0.6), R(-0.2, 0.2)), life: R(0.8, 1.2), t: 0, grow: 0.6, baseOp: 0.3, sway: R(0, 6) });
  }
  this.sparkle(pos.clone().add(new V3(0, 0.15, 0)), new THREE.Color(1.4, 1.5, 0.7), 2, 0.25);
};
Fx.prototype.steam = function (this: Fx, pos) {
  const s = sprite(TEX2.steam(), 0xffffff, R(0.12, 0.2), 0.5, false);
  s.position.copy(pos);
  this.root.add(s);
  this.list.push({ obj: s, kind: 'sprite', v: new V3(R(-0.05, 0.05), R(0.35, 0.55), R(-0.05, 0.05)), life: R(1.0, 1.5), t: 0, grow: 1.2, baseOp: 0.4, sway: R(0, 6) });
};
Fx.prototype.pollen = function (this: Fx, z, x0, x1, y = 1.3) {
  for (let i = 0; i < 46; i++) {
    const s = sprite(TEX2.pollen(), new THREE.Color(2.2, 1.9, 0.9), R(0.18, 0.42), 0.9, true);
    s.position.set(R(x0, x1), y + R(-0.2, 0.5), z + R(-0.45, 0.45));
    this.root.add(s);
    this.list.push({ obj: s, kind: 'sprite', v: new V3(R(-0.3, 0.3), -R(0.3, 0.7), R(-0.15, 0.15)), life: R(1.4, 2.4), t: 0, sway: R(0, 6), baseOp: 0.85 });
  }
  for (let i = 0; i < 4; i++) this.sparkle(new V3(R(x0, x1), y, z), new THREE.Color(3, 2.6, 1.4), 4, 0.5);
};
Fx.prototype.flutter = function (this: Fx, obj, v) {
  const w = new V3(); obj.getWorldPosition(w);
  const q = new THREE.Quaternion(); obj.getWorldQuaternion(q);
  obj.removeFromParent(); obj.position.copy(w); obj.quaternion.copy(q);
  const k = R(0, 6), r0 = obj.rotation.clone();
  this.custom(obj, 2.6, (p, dt, u) => {
    const o = p.obj, vv = v;
    vv.y = Math.max(vv.y - 6 * dt, -0.55);
    vv.x *= 1 - dt * 1.2; vv.z *= 1 - dt * 1.2;
    o.position.x += (vv.x + Math.sin(p.t * 4.2 + k) * 0.9) * dt;
    o.position.z += (vv.z + Math.cos(p.t * 3.1 + k) * 0.3) * dt;
    o.position.y = Math.max(0.02, o.position.y + vv.y * dt);
    o.rotation.set(r0.x + Math.sin(p.t * 4.2 + k) * 0.7, r0.y + p.t * 1.5, r0.z + Math.cos(p.t * 4.2 + k) * 0.5);
    o.scale.setScalar(u > 0.8 ? Math.max(0.01, (1 - u) / 0.2) : 1);
  });
};
Fx.prototype.crumbs = function (this: Fx, pos, n = 12, up = 1.6) {
  const mats = [M2.crumb(), M2.crumbDark(), M2.crumbLight()];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(crumbGeo(), mats[i % 3]);
    m.scale.setScalar(R(0.025, 0.05)); m.position.copy(pos); m.castShadow = true;
    this.root.add(m);
    const sc = m.scale.x;
    this.list.push({ obj: m, kind: 'custom', v: new V3(R(-1.3, 1.3), R(0.6, 1.4) * up, R(-1, 1)), spin: new V3(R(-10, 10), R(-10, 10), 0), life: R(0.9, 1.4), t: 0, fn: (p, dt, u) => {
      const o = p.obj; p.v!.y -= 9 * dt; o.position.addScaledVector(p.v!, dt);
      if (o.position.y < 0.02) { o.position.y = 0.02; p.v!.y = Math.abs(p.v!.y) * 0.3; p.v!.x *= 0.5; p.v!.z *= 0.5; }
      o.rotation.x += p.spin!.x * dt; o.rotation.y += p.spin!.y * dt;
      o.scale.setScalar(sc * (u > 0.7 ? (1 - u) / 0.3 : 1) + 0.0001);
    } });
  }
};
Fx.prototype.popBurst = function (this: Fx, pos) {
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(popGeo(), M2.popcorn());
    const sc = R(0.6, 1.1); m.scale.setScalar(sc); m.position.copy(pos); m.castShadow = true;
    this.root.add(m);
    this.list.push({ obj: m, kind: 'custom', v: new V3(R(-1.4, 1.4), R(1.2, 2.6), R(-1.1, 1.1)), spin: new V3(R(-12, 12), R(-12, 12), 0), life: R(0.9, 1.3), t: 0, fn: (p, dt, u) => {
      const o = p.obj; p.v!.y -= 9 * dt; o.position.addScaledVector(p.v!, dt);
      if (o.position.y < 0.05) { o.position.y = 0.05; p.v!.y = Math.abs(p.v!.y) * 0.4; p.v!.x *= 0.6; p.v!.z *= 0.6; }
      o.rotation.x += p.spin!.x * dt; o.rotation.z += p.spin!.y * dt;
      o.scale.setScalar(sc * (u > 0.75 ? (1 - u) / 0.25 : 1) + 0.0001);
    } });
  }
  this.puff(pos.clone().add(new V3(0, 0.1, 0)), 0xfff4dc, 5, 0.5);
  this.sparkle(pos.clone().add(new V3(0, 0.2, 0)), new THREE.Color(3, 2.6, 1.6), 4, 0.35);
  this.ring(pos, 0xffe8b0, 1.6, 0.45, 0.55);
};
Fx.prototype.note = function (this: Fx, pos) {
  const s = sprite(TEX2.note(), 0xffffff, 0.22, 1, false);
  s.position.copy(pos);
  this.root.add(s);
  this.list.push({ obj: s, kind: 'sprite', v: new V3(R(-0.1, 0.1), 0.55, 0), life: 1.2, t: 0, sway: R(0, 6), baseOp: 1 });
};

const cm = new Map<number, THREE.Material>();
function confMat(c: number) { if (!cm.has(c)) cm.set(c, std(c, 0.5, { side: THREE.DoubleSide })); return cm.get(c)!; }
const tm = new Map<number, THREE.Material>();
function trailMat(c: number) { if (!tm.has(c)) tm.set(c, new THREE.MeshBasicMaterial({ color: c, transparent: true })); return tm.get(c)!; }
export { glossy };
