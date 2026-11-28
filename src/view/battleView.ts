/**
 * Liga a simulação ao palco: cria/remove atores, desenha tiros, torrões e fatias,
 * e transforma cada evento em animação, efeito e som.
 */
import * as THREE from 'three';
import type { Battle, BattleEvent, CubeE, SweetE } from '../sim/battle';
import type { SweetId } from '../data/defs';
import { audio, type SfxId } from '../audio';
import { AntActor, SweetActor, type Ctx } from './actors';
import { Fx } from './fx';
import { buildCake, buildCube, buildShot, type CakeModel } from './models';
import { clamp, damp, lerp, outBack, R, TEX, V3 } from './kit';
import { colX, rowZ, type Stage } from './stage';

export class BattleView {
  fx: Fx;
  root = new THREE.Group();
  sweets = new Map<number, SweetActor>();
  ants = new Map<number, AntActor>();
  shots = new Map<number, THREE.Group>();
  cubes = new Map<number, { g: THREE.Group; sp: THREE.Sprite; from?: THREE.Vector3 }>();
  cake: CakeModel;
  time = 0;
  /** ponto na tela para onde os torrões voam (o pote de açúcar da HUD) */
  sugarTarget: () => { x: number; y: number } = () => ({ x: 40, y: 40 });

  constructor(public stage: Stage, public b: Battle, public hats: Partial<Record<SweetId, boolean>> = {}) {
    stage.world.add(this.root);
    this.fx = new Fx(this.root);
    this.cake = buildCake({ withCanela: false });
    this.cake.root.position.set(-5.95, 0, 0);
    this.cake.root.rotation.y = 0;
    this.root.add(this.cake.root);
    stage.setLanes(b.level.rows);
    for (const s of b.sweets) this.addSweet(s);
    for (const sl of b.slices) if (sl.state === 'lost') this.cake.slices[sl.i].g.visible = false;
  }

  dispose() {
    this.root.removeFromParent();
    this.fx.clear();
    this.stage.setLanes([0, 1, 2, 3, 4]);
  }

  private addSweet(s: SweetE) {
    const a = new SweetActor(s, !!this.hats[s.type], this.root);
    this.sweets.set(s.id, a);
    return a;
  }
  private pan(x: number) { return clamp((x - 4) / 6, -1, 1) * (this.stage.portrait ? 0.2 : 0.7); }
  private sfx(id: SfxId, x = 4, vol = 1, pitch = 1) { audio.sfx(id, { pan: this.pan(x), vol, pitch }); }
  private wpos(x: number, z: number, y = 0) { return new V3(colX(x), y, rowZ(z)); }

  /** consome os eventos da simulação. Devolve-os para a HUD. */
  handle(events: BattleEvent[]) {
    const fx = this.fx;
    for (const ev of events) {
      switch (ev.e) {
        case 'place': {
          const a = this.addSweet(ev.s);
          void a;
          const p = this.wpos(ev.s.x, ev.s.z, 0.1);
          fx.puff(p, 0xffffff, 6, 0.55); fx.sparkle(p.clone().add(new V3(0, 0.3, 0)), undefined, 5);
          this.sfx('place', ev.s.x);
          break;
        }
        case 'cant': this.sfx('cant', ev.col); break;
        case 'shoot': {
          this.sweets.get(ev.s.id)?.onAttack();
          const g = buildShot(ev.shot.kind);
          g.position.copy(this.wpos(ev.shot.x, ev.s.z, ev.s.type === 'cupcake' ? 0.82 : 0.5));
          this.root.add(g);
          this.shots.set(ev.shot.id, g);
          this.sfx(ev.s.type === 'cupcake' ? 'cupcake_shoot' : 'beijinho_shoot', ev.s.x, 0.7);
          if (ev.s.type === 'cupcake') fx.sprinkles(this.wpos(ev.s.x + 0.1, ev.s.z, 0.9), 3);
          break;
        }
        case 'shotHit': {
          const p = this.wpos(ev.a.x, ev.a.z, ev.a.kind === 'sargento' ? 0.9 : 0.35);
          if (ev.shot.kind === 'sprinkle') { fx.sprinkles(p, 6); this.sfx('sprinkle_hit', ev.a.x, 0.6); }
          else { fx.coco(p, 8); this.sfx('coconut_hit', ev.a.x, 0.6); }
          if (ev.a.kind === 'sargento' && ev.a.shield) { fx.sparkle(p, new THREE.Color(2.5, 2.5, 2.8), 2, 0.2); this.sfx('boss_clang', ev.a.x, 0.35, R(1.2, 1.5)); }
          break;
        }
        case 'hit': this.ants.get(ev.a.id)?.onHit(); this.sfx('ant_hit', ev.a.x, 0.35); break;
        case 'capPop': this.ants.get(ev.a.id)?.popCap(fx); this.sfx('cap_pop', ev.a.x); break;
        case 'die': this.sfx(ev.a.kind === 'sargento' ? 'boss_defeat' : 'ant_die', ev.a.x); break;
        case 'grab': {
          this.sfx(ev.s.type === 'paoDeMel' ? 'paodemel_grunt' : 'ant_grab', ev.a.x, 0.6);
          if (ev.s.grabbers.length === 1) this.sfx('sweet_scared', ev.s.x, 0.5);
          break;
        }
        case 'lift': this.sfx('ant_lift', ev.s.x); this.sfx('carry_alarm', ev.s.x, 0.7); fx.icon(TEX.alert, this.wpos(ev.s.x, ev.s.z, 1.3), 0.32, 1.2, 0.3); break;
        case 'drop': this.sfx('sweet_rescued', ev.s.x); fx.puff(this.wpos(ev.s.x, ev.s.z, 0.2), 0xffffff, 4, 0.4); break;
        case 'home': this.sfx('sweet_happy', ev.s.col, 0.7); fx.hearts(this.wpos(ev.s.col, ev.s.row, 0.8), 3); break;
        case 'sweetLost': {
          const a = this.sweets.get(ev.s.id);
          if (a) this.flyAway(a, new V3(2.5, 2.5, R(-0.6, 0.6)));
          this.sfx('sweet_lost', 8);
          break;
        }
        case 'sliceStolen': this.sfx('slice_stolen', 0); break;
        case 'sliceRescued': this.sfx('slice_rescued', ev.slice.x); fx.sparkle(this.wpos(ev.slice.x, ev.slice.z, 0.6), undefined, 6); break;
        case 'sliceLost': this.sfx('slice_lost', 8); this.cake.slices[ev.slice.i].g.visible = false; break;
        case 'sliceHome': fx.sparkle(new V3(-5.4, 0.7, 0), undefined, 6); break;
        case 'cube': this.addCube(ev.c); if (ev.c.src !== 'ant') this.sfx('sugar_spawn', ev.c.x, 0.35); break;
        case 'collect': { this.sfx('sugar_collect', ev.c.x); const v = this.cubes.get(ev.c.id); if (v) { v.from = v.g.position.clone(); fx.sparkle(v.g.position, undefined, 5, 0.2); } break; }
        case 'cubeGone': { const v = this.cubes.get(ev.c.id); if (v) { fx.puff(v.g.position, 0xffffff, 3, 0.3); v.g.removeFromParent(); this.cubes.delete(ev.c.id); } break; }
        case 'puff': this.sweets.get(ev.s.id)?.onPuff(); this.sfx('algodao_puff', ev.s.x, 0.6); fx.sparkle(this.wpos(ev.s.x, ev.s.z, 1.0), new THREE.Color(3, 2, 2.6), 4, 0.3); break;
        case 'wake': this.sfx('brigadeiro_wake', ev.s.x); fx.icon(TEX.alert, this.wpos(ev.s.x, ev.s.z, 0.95), 0.25, 0.6, 0.4); break;
        case 'roll': this.sfx('brigadeiro_roll', ev.s.x); fx.puff(this.wpos(ev.s.x, ev.s.z, 0.1), 0xffffff, 4, 0.4); break;
        case 'bowl': this.sfx('bowling_hit', ev.a.x, 1, R(0.9, 1.15)); fx.choc(this.wpos(ev.a.x, ev.a.z, 0.3), 6); this.stage.kick(0.25); break;
        case 'boom': {
          const p = this.wpos(ev.x, ev.row, 0.25);
          const a = this.sweets.get(ev.s.id);
          if (a) { a.dispose(); this.sweets.delete(ev.s.id); }
          fx.ring(p, 0x6a3a1e, 3.2, 0.7); fx.puff(p.clone().add(new V3(0, 0.2, 0)), 0x7a4a2e, 8, 0.85); fx.choc(p.clone().add(new V3(0, 0.2, 0)), 24); fx.flash(p.clone().add(new V3(0, 0.4, 0)), new THREE.Color(2.4, 1.6, 0.8), 2.5); fx.sparkle(p.clone().add(new V3(0, 0.4, 0)), new THREE.Color(3.2, 2.4, 1.4), 8, 0.6);
          this.sfx('brigadeiro_boom', ev.x); this.stage.kick(0.7);
          break;
        }
        case 'wedding': {
          const p = this.wpos(ev.s.x, ev.s.z, 0.5);
          // os dois antigos somem num brilho (o ator velho já foi removido no sync)
          fx.hearts(p, 12, 1.2); fx.confetti(p, 50); fx.ring(p, 0xffd36b, 2.4, 0.9); fx.sparkle(p, new THREE.Color(3.2, 2.8, 1.8), 16, 0.7); fx.flash(p, new THREE.Color(2.4, 2, 1.6), 2.4);
          this.sfx('wedding_bells', ev.s.x); this.sfx('wedding_kiss', ev.s.x, 0.8);
          const a = this.sweets.get(ev.s.id); if (a) { a.pop = 0; a.sq.x = 0.3; }
          break;
        }
        case 'casBlast': {
          this.sweets.get(ev.s.id)?.onAttack();
          const p = this.wpos(ev.s.x, ev.s.z, 0.1);
          fx.ring(p, 0x6a3a1e, 3.0, 0.6, 0.7); fx.choc(p.clone().add(new V3(0, 0.35, 0)), 14); this.sfx('casadinho_blast', ev.s.x); this.stage.kick(0.3);
          break;
        }
        case 'casSnow': { const p = this.wpos(ev.s.x, ev.s.z, 0.1); fx.ring(p, 0xffffff, 3.4, 0.8, 0.5); fx.coco(p.clone().add(new V3(0, 0.5, 0)), 26); break; }
        case 'dig': this.sfx('miner_dig', ev.a.x, 0.6); break;
        case 'emerge': { const p = this.wpos(ev.a.x, ev.a.z, 0.1); fx.dirt(p, 14); fx.puff(p, 0xc89a7a, 8, 0.55); this.sfx('miner_emerge', ev.a.x); break; }
        case 'power': this.powerRain(ev.row, ev.col, ev.r); break;
        case 'powerReady': this.sfx('power_ready', 0); break;
        case 'baked': this.sfx('bake_ready', 0, 0.35); break;
        case 'bossRaise': this.sfx('boss_clang', ev.a.x, 0.6, 0.8); break;
        case 'bossSlam': { const p = this.wpos(ev.a.x - 0.6, ev.a.row, 0.1); fx.ring(p, 0xffffff, 4, 0.6, 0.7); fx.puff(p, 0xffffff, 8, 0.7); fx.sprinkles(p, 10); this.sfx('boss_slam', ev.a.x); this.stage.kick(1); break; }
        case 'bossWhistle': this.sfx('boss_whistle', ev.a.x); break;
        case 'bossFlick': { const a = this.sweets.get(ev.s.id); if (a) this.flyAway(a, new V3(-0.5, 4, R(-2, 2))); this.sfx('boss_clang', ev.a.x); this.sfx('whoosh', ev.a.x); break; }
        case 'bossStun': this.sfx('boss_hurt', ev.a.x); this.stage.kick(0.5); break;
        case 'bossAngry': this.sfx('boss_roar', ev.a.x); this.stage.kick(0.6); break;
        case 'bossDown': { const p = this.wpos(ev.a.x, ev.a.z, 1); fx.confetti(p, 60); fx.sparkle(p, undefined, 20, 1); this.stage.kick(0.8); break; }
        case 'dizzy': this.sweets.get(ev.s.id)?.onDizzy(); break;
        default: break;
      }
    }
  }

  private flyAway(a: SweetActor, v: THREE.Vector3) {
    this.sweets.delete(a.s.id);
    const o = a.m.root;
    this.fx.list.push({ obj: o, kind: 'bit', v, spin: new V3(R(-6, 6), R(-6, 6), R(-6, 6)), life: 1.6, t: 0 } as never);
  }

  private addCube(c: CubeE) {
    const v = buildCube(c.golden);
    v.g.position.copy(this.wpos(c.x, c.z, c.y));
    this.root.add(v.g);
    this.cubes.set(c.id, v);
  }

  private powerRain(row: number, col: number, r: number) {
    const fx = this.fx;
    this.sfx('power_cast', col); this.sfx('sprinkle_rain', col);
    const c = this.wpos(col, row, 0);
    fx.ring(c, 0xff8fb3, 2.5 + r, 0.8, 0.7);
    for (let i = 0; i < 70; i++) {
      const p = c.clone().add(new V3(R(-r - 0.5, r + 0.5), R(3, 5), R(-r - 0.5, r + 0.5)));
      const g = buildShot('sprinkle');
      g.position.copy(p);
      this.root.add(g);
      fx.list.push({ obj: g, kind: 'bit', v: new V3(0, -R(2, 5), 0), spin: new V3(R(-8, 8), R(-8, 8), 0), life: R(0.9, 1.4), t: 0, bounce: true } as never);
    }
    setTimeout(() => { fx.sprinkles(c.clone().add(new V3(0, 0.2, 0)), 30); this.stage.kick(0.5); }, 600);
  }

  /** tempo de jogo e um quadro de animação */
  update(dt: number, simDt: number) {
    this.time += dt;
    const b = this.b;
    const facing = this.stage.portrait ? -1.15 : 0.5;
    const ctx: Ctx = { time: this.time, facing, fx: this.fx, nearAnt: (s) => (b.ants.some((a) => a.row === s.row && a.x > s.x && a.x - s.x < 3.5 && a.state !== 'dead' && a.state !== 'dig' && a.state !== 'gone') ? 1 : 0) };
    // doces: sincroniza
    const live = new Set<number>();
    for (const s of b.sweets) {
      live.add(s.id);
      if (!this.sweets.has(s.id)) this.addSweet(s);
    }
    for (const [id, a] of this.sweets) {
      if (!live.has(id) || a.s.state === 'gone') {
        if (a.s.type === 'beijinho' || a.s.type === 'brigadeiro') { this.fx.sparkle(a.m.root.position.clone().add(new V3(0, 0.4, 0)), undefined, 4, 0.3); }
        a.dispose(); this.sweets.delete(id); continue;
      }
      a.update(simDt > 0 ? dt : 0.0001, ctx);
    }
    // formigas
    const liveA = new Set<number>();
    for (const a of b.ants) {
      liveA.add(a.id);
      if (!this.ants.has(a.id)) this.ants.set(a.id, new AntActor(a, this.root));
    }
    for (const [id, act] of this.ants) {
      if (!liveA.has(id) || act.a.state === 'gone') {
        if (act.a.state === 'dead' || act.a.hp <= 0) {
          const p = act.m.root.position.clone(); p.y = 0.25;
          this.fx.puff(p, 0xffffff, 6, act.a.kind === 'sargento' ? 1.5 : 0.55); this.fx.sparkle(p, undefined, 4); this.fx.bits(p, [0xffffff, 0xffe6ee], 5, 1.4, 0.03);
        }
        act.dispose(); this.ants.delete(id); continue;
      }
      if (simDt > 0) act.update(dt, ctx);
    }
    // tiros
    const liveS = new Set(b.shots.map((s) => s.id));
    for (const [id, g] of this.shots) {
      const sh = b.shots.find((s) => s.id === id);
      if (!liveS.has(id) || !sh) { g.removeFromParent(); this.shots.delete(id); continue; }
      g.position.x = colX(sh.x);
      g.position.y = damp(g.position.y, 0.42, 6, dt);
      g.rotation.x += dt * 14; g.rotation.y += dt * 9;
      if (Math.random() < 0.5) this.fx.trail(g.position, sh.kind === 'coco' ? 0xffffff : [0xff4f8a, 0x4fc8ff, 0xffd84d, 0x8fe388][Math.floor(R(0, 4))]);
    }
    // torrões
    const target = this.sugarTarget();
    for (const [id, v] of this.cubes) {
      const c = b.cubes.find((x) => x.id === id);
      if (!c) {
        if (v.from) { v.g.removeFromParent(); this.cubes.delete(id); continue; }
        v.g.removeFromParent(); this.cubes.delete(id); continue;
      }
      v.sp.material.rotation += dt * 2;
      v.sp.scale.setScalar(0.25 + Math.abs(Math.sin(this.time * 4 + id)) * 0.15);
      if (c.state === 'fly') {
        const from = v.from ?? v.g.position.clone();
        v.from = from;
        const u = clamp(c.t / 0.75, 0, 1), e = u * u * (3 - 2 * u);
        const to = this.stage.fromScreen(target.x, target.y, 5);
        v.g.position.lerpVectors(from, to, e);
        v.g.position.y += Math.sin(u * Math.PI) * 1.0;
        v.g.scale.setScalar(1 - u * 0.5);
      } else {
        v.g.position.set(colX(c.x), c.y + (c.state === 'rest' ? Math.sin(this.time * 4 + id) * 0.04 + 0.04 : 0), rowZ(c.z));
        // pisca quando vai sumir
        v.g.visible = !(c.state === 'rest' && c.t > 6.5 && Math.sin(c.t * 18) > 0);
      }
      v.g.rotation.y += dt * 2;
    }
    // fatias do bolo
    for (const sl of b.slices) {
      const m = this.cake.slices[sl.i];
      if (sl.state === 'carried' && sl.carrier) {
        const wp = this.wpos(sl.x - 0.05, sl.z, 0.5 + Math.sin(this.time * 9) * 0.03);
        this.cake.root.worldToLocal(wp);
        wp.addScaledVector(m.dir, -0.3);
        m.g.position.lerp(wp, 1 - Math.exp(-dt * 12));
        m.g.scale.setScalar(damp(m.g.scale.x, 0.5, 8, dt));
        m.g.rotation.z = Math.sin(this.time * 6) * 0.06;
      } else if (sl.state === 'return') {
        const u = clamp(sl.t / 1.0, 0, 1);
        m.g.position.lerp(new V3(0, Math.sin(u * Math.PI) * 1.0, 0), 1 - Math.exp(-dt * 6));
        m.g.scale.setScalar(lerp(0.5, 1, outBack(u)));
        m.g.rotation.z = 0;
      } else if (sl.state === 'home') {
        m.g.position.lerp(new V3(0, 0, 0), 1 - Math.exp(-dt * 10));
        m.g.scale.setScalar(damp(m.g.scale.x, 1, 10, dt));
      }
    }
    // noivinho no bolo (a Canela foi levada: o Cravo fica sozinho, olhando a porta)
    const cr = this.cake.cravo;
    cr.root.rotation.z = Math.sin(this.time * 1.6) * 0.05;
    cr.arms[0].rotation.z = Math.sin(this.time * 2) * 0.1 - 0.1;
    this.cake.cherry.rotation.y += dt;
    this.fx.update(dt);
  }
}
