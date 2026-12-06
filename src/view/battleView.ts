/**
 * Liga a simulação ao palco: cria/remove atores, desenha tiros, torrões e fatias,
 * e transforma cada evento em animação, efeito e som.
 * Mundo 2: curvas da trilha, rastro de cheiro, farelo de paçoca, pipoca em arco, espátula,
 * Tamanduá e a Dona Lagarta.
 */
import * as THREE from 'three';
import type { AntE, Battle, BattleEvent, CubeE, ShotE, SweetE } from '../sim/battle';
import type { SweetId, Turn } from '../data/defs';
import { audio, type SfxId } from '../audio';
import { AntActor, SweetActor, type Ctx } from './actors';
import { Fx } from './fx';
import { buildCake, buildCube, buildShot, buildSweet, type CakeModel } from './models';
import { buildFallingStar } from './modelsHard';
import { buildSpatula, buildTamandua, crumbGeo, M2, TEX2, type TamanduaModel } from './models2';
import { buildCannonball, buildPuddle, buildWoodSpoon, M3 } from './models3';
import { buildScoopBall, buildSolPower } from './models5';
import { buildBlob, buildChuvaPower, buildGoo, buildWarn } from './models6';
import { buildCookieWall, buildTrain } from './models7';
import { buildRice } from './models8';
import { buildRock } from './models51';
import { buildLuaPower, buildWebWall } from './models4';
import { ANTS, STATS } from '../data/defs';
import { add, cached, clamp, damp, easeInOut, faceTick, glossy, lerp, MAT, outBack, R, SPH, sprite, TEX, V3 } from './kit';
import { colX, rowZ, type Stage } from './stage';

interface SpatAnim { a: SweetActor; spat: THREE.Group; blade: THREE.Group; from: THREE.Vector3; to: THREE.Vector3; t: number; landed: boolean }
interface TamAnim { row: number; t: number; m: TamanduaModel; tongue: THREE.InstancedMesh; tip: THREE.Mesh; flung: Set<number>; licked: boolean }
interface CrumbVis { im: THREE.InstancedMesh; offs: Float32Array }
interface BallAnim { g: THREE.Group; from: THREE.Vector3; to: THREE.Vector3; t: number; dur: number; done: boolean }
interface SpoonAnim { m: ReturnType<typeof buildWoodSpoon>; t: number; hit: boolean }

const TONGUE_N = 240;
const bumpS = (t: number, a: number, d: number) => (t > a && t < a + d ? Math.sin(((t - a) / d) * Math.PI) : 0);
const CRUMB_N = 140;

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
  /** avisa a tela quando um bicho resiste (ou é fraco) a um tipo de ataque */
  onResist: (kind: string, via: string, weak: boolean) => void = () => {};
  // ── Mundo 2 ──
  private turnMarks: { g: THREE.Group; dots: THREE.InstancedMesh; pts: THREE.Vector3[]; base: number[] }[] = [];
  private scent: THREE.Mesh[] = [];
  private crumbVis = new Map<number, CrumbVis>();
  private spats: SpatAnim[] = [];
  private tams: TamAnim[] = [];
  private ghost: { g: THREE.Group; type: SweetId; mat: THREE.MeshBasicMaterial } | null = null;
  private ghostT = 0;
  private pickedId = -1;
  private chirpCd = 0;
  private ambT = R(6, 12);
  // ── Mundo 3 ──
  private puddles = new Map<number, { g: THREE.Group; len: number; grow: number }>();
  private balls: BallAnim[] = [];
  private spoons: SpoonAnim[] = [];
  // ── Mundo 4 ──
  private night: { mesh: THREE.Mesh; tex: THREE.DataTexture; data: Uint8Array; t: number } | null = null;
  private moonV = 0;
  private webMeshes = new Map<number, { root: THREE.Group; web: THREE.Mesh; hit: number }>();
  private luas: { m: ReturnType<typeof buildLuaPower>; t: number }[] = [];
  // ── Mundo 5 ──
  private bliz: { g: THREE.Group; flakes: THREE.InstancedMesh; pts: THREE.Vector3[]; glows: THREE.Sprite[]; on: number } | null = null;
  private sols: { m: ReturnType<typeof buildSolPower>; t: number }[] = [];
  // ── Mundo 6 ──
  private warns: { key: string; mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; t: number }[] = [];
  private blobs: { g: THREE.Group; from: THREE.Vector3; to: THREE.Vector3; t: number; dur: number }[] = [];
  private rocks: { g: THREE.Group; to: THREE.Vector3; t: number }[] = [];
  private falling: { g: THREE.Group; to: THREE.Vector3; t: number; x: number }[] = [];
  private goos = new Map<string, { root: THREE.Group; mat: THREE.MeshPhysicalMaterial; until: number }>();
  private chuvas: { m: ReturnType<typeof buildChuvaPower>; t: number; drops: THREE.Vector3[] }[] = [];
  // ── Mundo 7 ──
  private trains: { m: ReturnType<typeof buildTrain>; t: number; row: number }[] = [];
  // ── Mundo 8 ──
  private rices: { m: ReturnType<typeof buildRice>; t: number; pts: THREE.Vector3[]; hp: THREE.Vector3[] }[] = [];

  /** a área do doce que está sendo colocado (a casa embaixo do dedo) */
  areaPreview: { id: SweetId; row: number; col: number } | null = null;
  private hitT = new Map<number, number>();
  private areaTiles: THREE.Mesh[] = [];
  private areaGroup = new THREE.Group();
  private static areaTex: THREE.Texture | null = null;
  /** a cor da área de cada doce (só os que agem numa região) */
  private static AREA_COLOR: Partial<Record<SweetId, number>> = {
    guardaChuva: 0x8fd8ff, chocolateQuente: 0xff7a1a, chocMarsh: 0xff7a1a, suspiro: 0xd8b0ff, tortaLimao: 0xe8f070,
    limao: 0xfff06a, pirulito: 0xff7ab8, olhoSogra: 0x8ff0a0, casadinho: 0xff9ab0, manjar: 0xbfe6ff,
  };
  private areaTexture() {
    if (BattleView.areaTex) return BattleView.areaTex;
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const g = cv.getContext('2d')!;
    const rr = (x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    // miolo bem clarinho e uma borda macia que brilha
    rr(10, 10, 108, 108, 22); g.fillStyle = 'rgba(255,255,255,0.22)'; g.fill();
    g.shadowColor = 'rgba(255,255,255,0.9)'; g.shadowBlur = 10; g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,0.85)'; rr(12, 12, 104, 104, 20); g.stroke();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    BattleView.areaTex = t;
    return t;
  }
  /** desenha no chão as casas que os doces de área cobrem (Guarda-Chuva, Chocolate Quente, Suspiro…) */
  private updateAreas() {
    const want: { r: number; c: number; color: number; strong: boolean }[] = [];
    const seen = new Set<string>();
    const addArea = (id: SweetId, row: number, col: number, strong: boolean) => {
      const color = BattleView.AREA_COLOR[id];
      if (color == null) return;
      const cells = this.b.areaOf(id, row, col);
      if (!cells) return;
      for (const [r, c] of cells) { const k = `${color}:${r}:${c}:${strong}`; if (seen.has(k)) continue; seen.add(k); want.push({ r, c, color, strong }); }
    };
    for (const sw of this.b.sweets) if (sw.state === 'idle') addArea(sw.type, sw.row, sw.col, false);
    const pv = this.areaPreview;
    if (pv) addArea(pv.id, pv.row, pv.col, true);
    while (this.areaTiles.length < want.length) {
      const m = new THREE.Mesh(cached('areaTile', () => new THREE.PlaneGeometry(0.94, 0.94)), new THREE.MeshBasicMaterial({ map: this.areaTexture(), transparent: true, depthWrite: false, opacity: 0.5 }));
      m.rotation.x = -Math.PI / 2; m.renderOrder = 2;
      this.areaGroup.add(m); this.areaTiles.push(m);
    }
    const pulse = 0.85 + Math.sin(this.time * 2.2) * 0.15;
    this.areaTiles.forEach((m, i) => {
      const w = want[i];
      m.visible = !!w;
      if (!w) return;
      m.position.set(w.c - 4, 0.11 + (w.strong ? 0.004 : 0), w.r - 2);
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.color.setHex(w.color);
      mat.opacity = Math.min(1, (w.strong ? 0.95 : 0.34) * (w.color === 0xff7a1a && !w.strong ? 1.9 : 1) * pulse);
    });
  }

  constructor(public stage: Stage, public b: Battle, public hats: Partial<Record<SweetId, boolean>> = {}) {
    stage.world.add(this.root);
    this.root.add(this.areaGroup);
    this.fx = new Fx(this.root);
    this.cake = buildCake({ withCanela: false });
    this.cake.root.position.set(-5.95, 0, 0);
    this.cake.root.rotation.y = 0;
    this.root.add(this.cake.root);
    stage.setLanes(b.level.rows);
    stage.setLiquid(b.level.liquid ?? []);
    stage.setIce(b.level.ice ?? []);
    stage.setHoles(b.level.holes ?? []);
    stage.setTunnels(b.level.tunnels ?? []);
    stage.setBelts(b.level.belts ?? []);
    if (b.level.night) this.buildNight();
    if (b.level.blizzard) this.buildBlizzard();
    for (const s of b.sweets) this.addSweet(s);
    for (const sl of b.slices) if (sl.state === 'lost') this.cake.slices[sl.i].g.visible = false;
    for (const t of b.level.turns ?? []) if (b.level.rows.includes(t.row) && b.level.rows.includes(t.to)) this.addTurn(t);
  }

  dispose() {
    this.root.removeFromParent();
    this.fx.clear();
    this.stage.setLanes([0, 1, 2, 3, 4]);
    this.stage.setLiquid([]);
    this.stage.setIce([]);
    this.stage.setHoles([]);
    this.stage.setTunnels([]);
    this.stage.setBelts([]);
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
          if (ev.s.type === 'rosquinha') { this.splash(this.wpos(ev.s.x, ev.s.z, -0.05), 1); this.sfx('boia_place', ev.s.x); }
          fx.puff(p, 0xffffff, 6, 0.55); fx.sparkle(p.clone().add(new V3(0, 0.3, 0)), undefined, 5);
          this.sfx('place', ev.s.x);
          break;
        }
        case 'cant': this.sfx('cant', ev.col); break;
        case 'shoot': {
          const pop = ev.shot.kind === 'pop' || ev.shot.kind === 'star' || ev.shot.kind === 'pudim';
          this.sweets.get(ev.s.id)?.onAttack();
          const churro = ev.shot.kind === 'churro';
          const g = buildShot(ev.shot.kind, ev.shot.id);
          g.position.copy(this.wpos(pop ? ev.shot.x0 ?? ev.shot.x : ev.shot.x, ev.s.z, ev.s.type === 'cupcake' || ev.s.type === 'cupcakeOuro' ? 0.82 : pop ? 0.75 : churro ? 0.95 : ev.shot.kind === 'ice' ? 0.7 : ev.shot.kind === 'fire' ? 0.62 : ev.shot.kind === 'disc' ? 0.5 : 0.5));
          if (churro) g.scale.setScalar(1.3);
          this.root.add(g);
          this.shots.set(ev.shot.id, g);
          if (ev.shot.kind === 'ice') { fx.sparkle(this.wpos(ev.s.x + 0.2, ev.s.z, 0.8), new THREE.Color(1.4, 1.9, 2.6), 3, 0.2); fx.puff(this.wpos(ev.s.x + 0.2, ev.s.z, 0.75), 0xe8f6ff, 2, 0.3); }
          this.sfx(ev.shot.kind === 'truffle' ? 'truffle_shoot' : ev.shot.kind === 'twist' ? 'twist_shoot' : ev.shot.kind === 'gum' ? 'gum_blow' : ev.shot.kind === 'candy' ? 'confete_shoot' : ev.shot.kind === 'pudim' ? 'pudim_throw' : ev.shot.kind === 'nut' ? 'nut_throw' : ev.shot.kind === 'disc' ? 'disc_throw' : ev.shot.kind === 'fire' ? 'fire_shoot' : ev.shot.kind === 'ice' ? 'ice_shoot' : ev.shot.kind === 'star' ? 'star_shoot' : ev.s.type === 'cupcake' || ev.s.type === 'cupcakeVela' || ev.s.type === 'cupcakeOuro' ? 'cupcake_shoot' : pop ? 'pop_shoot' : churro ? 'churro_shoot' : 'beijinho_shoot', ev.s.x, 0.7);
          if (churro) fx.sparkle(this.wpos(ev.s.x + 0.2, ev.s.z, 1.0), new THREE.Color(2.6, 2, 1.4), 3, 0.2);
          if (ev.s.type === 'cupcake') fx.sprinkles(this.wpos(ev.s.x + 0.1, ev.s.z, 0.9), 3);
          if (ev.s.type === 'cupcakeOuro') fx.sparkle(this.wpos(ev.s.x + 0.2, ev.s.z, 0.9), new THREE.Color(3, 2.4, 0.9), 4, 0.25);
          if (pop) { fx.puff(this.wpos(ev.s.x, ev.s.z, 0.8), 0xffffff, 3, 0.35); fx.sparkle(this.wpos(ev.s.x, ev.s.z, 0.85), new THREE.Color(3, 2.6, 1.6), 2, 0.2); }
          break;
        }
        case 'shotHit': {
          const lag = ev.a.kind === 'lagarta';
          const p = this.wpos(ev.a.x, ev.a.z, ev.a.kind === 'sargento' || ev.a.kind === 'besourao' ? 0.9 : lag ? (ev.a.lagPhase === 'fly' ? 1.1 : 0.6) : ev.a.y > 0.3 ? ev.a.y + 0.1 : 0.35);
          const act = this.ants.get(ev.a.id);
          const leaf = ev.a.kind === 'sauva' && act && !act.capGone;
          if (leaf) {
            // a folha segura o tiro: papel amassado, pedacinhos verdes
            act!.leafHit();
            const lp = p.clone().add(new V3(-0.25, 0.25, 0));
            fx.bits(lp, [0x5cb83a, 0x9fe060, 0x3a8a2a], 5, 1.2, 0.03, M2.leafGreen());
            this.sfx('leaf_block', ev.a.x, 0.5, R(0.9, 1.15));
            if (ev.shot.kind === 'sprinkle') fx.sprinkles(lp, 2); else fx.coco(lp, 3);
          } else if (ev.shot.kind === 'churro') { fx.bits(p, [0xd08a40, 0xfff6fa, 0xa8642a], 6, 1.3, 0.03); fx.sparkle(p, new THREE.Color(2.6, 2.2, 1.6), 2, 0.2); this.sfx('churro_hit', ev.a.x, 0.55, R(0.9, 1.1)); }
          else if (ev.shot.kind === 'sprinkle') { fx.sprinkles(p, 6); this.sfx('sprinkle_hit', ev.a.x, 0.6); }
          else if (ev.shot.kind === 'nut') { /* o espirro aparece no nutSplit */ }
          else if (ev.shot.kind === 'disc') { fx.crumbs(p, 3, 0.8); this.sfx('sprinkle_hit', ev.a.x, 0.4, 0.8); }
          else if (ev.shot.kind === 'fire') { fx.sparkle(p, new THREE.Color(2.6, 1.4, 0.4), 3, 0.2); }
          else if (ev.shot.kind === 'ice') { fx.bits(p, [0xd8f2ff, 0xffffff, 0x9ad8ff], 7, 1.2, 0.03); fx.sparkle(p, new THREE.Color(1.4, 1.9, 2.6), 3, 0.2); this.sfx('thaw', ev.a.x, 0.45, R(1.3, 1.6)); }
          else { fx.coco(p, 8); this.sfx('coconut_hit', ev.a.x, 0.6); }
          if (ev.a.kind === 'besouro' && ev.a.cap > 0) { fx.bits(p.clone().add(new V3(-0.3, 0, 0)), [0xfff6fa, 0xffffff], 3, 1, 0.025); }
          if (ev.a.kind === 'besourao' && ev.a.capPhase === 'sail') { fx.bits(p.clone().add(new V3(-0.6, -0.4, 0)), [0xe0a860, 0xc8843a], 3, 1, 0.03); }
          if (ev.a.kind === 'sargento' && ev.a.shield) { fx.sparkle(p, new THREE.Color(2.5, 2.5, 2.8), 2, 0.2); this.sfx('boss_clang', ev.a.x, 0.35, R(1.2, 1.5)); }
          break;
        }
        case 'hit': {
          // dano contínuo (Pé de Moleque espetando, caramelo…) chega aos pouquinhos a cada quadro:
          // o "levou um golpe" (que amassa o bicho) só toca de vez em quando, senão ele fica deformado
          const last = this.hitT.get(ev.a.id) ?? -9;
          if (ev.dmg >= 0.5 ? this.time - last > 0.12 : this.time - last > 0.6) { this.hitT.set(ev.a.id, this.time); this.ants.get(ev.a.id)?.onHit(); this.sfx('ant_hit', ev.a.x, ev.dmg >= 0.5 ? 0.35 : 0.15); }
          break;
        }
        case 'capPop': this.ants.get(ev.a.id)?.popCap(fx); this.sfx('cap_pop', ev.a.x); break;
        case 'die': this.sfx(ev.a.kind === 'sargento' || ev.a.kind === 'lagarta' || ev.a.kind === 'besourao' || ev.a.kind === 'aranha' || ev.a.kind === 'barao' || ev.a.kind === 'escorpiao' || ev.a.kind === 'centopeia' || ev.a.kind === 'rainha' ? 'boss_defeat' : 'ant_die', ev.a.x); if (ev.a.kind === 'vespa') this.sfx('ant_squeak', ev.a.x, 0.4, 1.3); break;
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
        case 'roll': this.sfx('brigadeiro_roll', ev.s.x); fx.puff(this.wpos(ev.s.x, ev.s.z, 0.1), 0xffffff, 4, 0.4); if (ev.s.type === 'brigPacoca') fx.crumbs(this.wpos(ev.s.x, ev.s.z, 0.2), 8); break;
        case 'bowl': this.sfx('bowling_hit', ev.a.x, 1, R(0.9, 1.15)); fx.choc(this.wpos(ev.a.x, ev.a.z, 0.3), 6); if (ev.s.type === 'brigPacoca') fx.crumbs(this.wpos(ev.a.x, ev.a.z, 0.3), 6); this.stage.kick(0.25); break;
        case 'boom': {
          const p = this.wpos(ev.x, ev.row, 0.25);
          const a = this.sweets.get(ev.s.id);
          if (a) { a.dispose(); this.sweets.delete(ev.s.id); }
          fx.ring(p, 0x6a3a1e, 3.2, 0.7); fx.puff(p.clone().add(new V3(0, 0.2, 0)), 0x7a4a2e, 8, 0.85); fx.choc(p.clone().add(new V3(0, 0.2, 0)), 24); fx.flash(p.clone().add(new V3(0, 0.4, 0)), new THREE.Color(2.4, 1.6, 0.8), 2.5); fx.sparkle(p.clone().add(new V3(0, 0.4, 0)), new THREE.Color(3.2, 2.4, 1.4), 8, 0.6);
          if (ev.s.type === 'brigPacoca') fx.crumbs(p.clone().add(new V3(0, 0.3, 0)), 22, 2);
          this.sfx('brigadeiro_boom', ev.x); this.stage.kick(0.7);
          break;
        }
        case 'wedding': {
          const p = this.wpos(ev.s.x, ev.s.z, 0.5);
          // os dois antigos somem num brilho (o ator velho já foi removido no sync)
          fx.hearts(p, 12, 1.2); fx.confetti(p, 50); fx.ring(p, 0xffd36b, 2.4, 0.9); fx.sparkle(p, new THREE.Color(3.2, 2.8, 1.8), 16, 0.7); fx.flash(p, new THREE.Color(2.4, 2, 1.6), 2.4);
          if (ev.s.type === 'brigPacoca') fx.crumbs(p, 14, 1.4);
          this.sfx('wedding_bells', ev.s.x); this.sfx('wedding_kiss', ev.s.x, 0.8);
          const a = this.sweets.get(ev.s.id); if (a) { a.pop = 0; a.sq.x = 0.3; }
          break;
        }
        case 'casBlast': {
          this.sweets.get(ev.s.id)?.onAttack();
          const p = this.wpos(ev.s.x, ev.s.z, 0.1);
          // explosão de chocolate bem visível: pega a faixa dele e as duas do lado, até 4 casas para a frente
          fx.ring(p, 0x6a3a1e, 4.2, 0.7, 0.85); fx.ring(p.clone().setY(0.15), 0xffc070, 2.2, 0.35, 0.7);
          fx.choc(p.clone().add(new V3(0, 0.4, 0)), 40);
          for (let k = 1; k <= 4; k++) { const q = this.wpos(ev.s.x + k, ev.s.z, 0.3); fx.choc(q, 8); fx.puff(q, 0x6a3a1e, 2, 0.45); for (const dz of [-1, 1]) fx.choc(this.wpos(ev.s.x + k, ev.s.z + dz, 0.3), 4); }
          fx.puff(p.clone().add(new V3(0, 0.4, 0)), 0x8a5a3a, 6, 0.8);
          fx.sparkle(p.clone().add(new V3(0, 0.8, 0)), new THREE.Color(3, 2, 1.2), 10, 0.6);
          this.sfx('casadinho_blast', ev.s.x); this.stage.kick(0.55);
          break;
        }
        case 'casSnow': {
          // depois do chocolate, neva coco: quem estiver perto fica lento
          const p = this.wpos(ev.s.x, ev.s.z, 0.1);
          fx.ring(p, 0xffffff, 4.4, 0.9, 0.7);
          for (let k = 0; k <= 4; k++) for (const dz of [-1, 0, 1]) fx.coco(this.wpos(ev.s.x + k, ev.s.z + dz, 1.4), dz ? 6 : 12);
          fx.puff(p.clone().add(new V3(0.8, 0.6, 0)), 0xffffff, 8, 0.7);
          break;
        }
        case 'dig': this.sfx('miner_dig', ev.a.x, 0.6); break;
        case 'emerge': { const p = this.wpos(ev.a.x, ev.a.z, 0.1); fx.dirt(p, 14); fx.puff(p, 0xc89a7a, 8, 0.55); this.sfx('miner_emerge', ev.a.x); break; }
        case 'power': this.powerRain(ev.row, ev.col, ev.r); break;
        case 'powerReady': this.sfx('power_ready', 0); break;
        case 'baked': this.sfx('bake_ready', 0, 0.35); break;
        case 'bossRaise': this.sfx('boss_clang', ev.a.x, 0.6, 0.8); break;
        case 'bossSlam': { const p = this.wpos(ev.a.x - 0.6, ev.a.row, 0.1); fx.ring(p, 0xffffff, 4, 0.6, 0.7); fx.puff(p, 0xffffff, 8, 0.7); fx.sprinkles(p, 10); this.sfx('boss_slam', ev.a.x); this.stage.kick(1); break; }
        case 'bossWhistle': this.sfx('boss_whistle', ev.a.x); break;
        case 'bossFlick': { const a = this.sweets.get(ev.s.id); if (a) this.flyAway(a, new V3(-0.5, 4, R(-2, 2))); this.sfx('boss_clang', ev.a.x); this.sfx('whoosh', ev.a.x); break; }
        case 'bossStun': this.sfx('boss_hurt', ev.a.x); this.stage.kick(0.5); if (ev.a.kind === 'lagarta') fx.sparkle(this.wpos(ev.a.x, ev.a.z, 1.1), undefined, 6, 0.4); break;
        case 'bossAngry': this.sfx('boss_roar', ev.a.x); this.stage.kick(0.6); break;
        case 'bossDown': { const p = this.wpos(ev.a.x, ev.a.z, 1); fx.confetti(p, 60); fx.sparkle(p, undefined, 20, 1); this.stage.kick(0.8); break; }
        case 'dizzy': this.sweets.get(ev.s.id)?.onDizzy(); break;
        // ───────── Mundo 2 ─────────
        case 'spawn': {
          if (ev.a.kind === 'batedora') this.sfx('scout_dash', ev.a.x, 0.45);
          if (ev.a.kind === 'lagarta') { this.sfx('lagarta_laugh', ev.a.x); fx.sparkle(this.wpos(ev.a.x, ev.a.z, 0.9), new THREE.Color(2, 1, 3), 8, 0.6); }
          if (ev.a.kind === 'grilo') this.sfx('cricket_chirp', ev.a.x, 0.35);
          if (ev.a.kind === 'vespa') this.sfx('vespa_buzz', ev.a.x, 0.5);
          if (ev.a.kind === 'mariposa') this.sfx('moth_flutter', ev.a.x, 0.5);
          if (ev.a.kind === 'aranha') { this.sfx('aranha_laugh', ev.a.x); this.sfx('boss_roar', ev.a.x, 0.5, 1.3); }
          if (ev.a.kind === 'rainha') { this.sfx('rainha_laugh', ev.a.x); this.sfx('boss_roar', ev.a.x, 0.5, 0.8); }
          if (ev.a.kind === 'alada') this.sfx('wing_buzz', ev.a.x, 0.4);
          if (ev.a.kind === 'centopeia') { this.sfx('centopeia_laugh', ev.a.x); this.sfx('boss_roar', ev.a.x, 0.45, 1.1); }
          if (ev.a.kind === 'escorpiao') { this.sfx('escorpiao_laugh', ev.a.x); this.sfx('boss_roar', ev.a.x, 0.5, 0.9); }
          if (ev.a.kind === 'brasinha') this.sfx('ember_burst', ev.a.x, 0.25, 1.4);
          if (ev.a.kind === 'barao') { this.sfx('barao_laugh', ev.a.x); this.sfx('boss_roar', ev.a.x, 0.45, 1.2); }
          if (ev.a.kind === 'patinadora') this.sfx('skate', ev.a.x, 0.4);
          if (ev.a.back) { fx.icon(TEX.alert, this.wpos(8.6, ev.a.z, 0.9), 0.3, 1.4, 0.4); this.sfx('ant_squeak', 8, 0.6, 0.8); }
          if (ev.a.kind === 'besourao') { this.sfx('boss_roar', ev.a.x); this.splash(this.wpos(ev.a.x, ev.a.z, 0), 1.5); }
          break;
        }
        case 'turn': {
          // a formiga encontra a curva da trilha: um brilhinho no doce de açúcar
          const p = this.wpos(ev.a.x - 0.2, (ev.from + ev.a.row) / 2, 0.15);
          fx.sparkle(p, new THREE.Color(3, 2.2, 2.6), 2, 0.25);
          this.sfx('ant_squeak', ev.a.x, 0.2, R(1.1, 1.4));
          break;
        }
        case 'dodge': {
          this.ants.get(ev.a.id)?.onDodge();
          this.sweets.get(ev.s.id)?.onDodge();
          fx.mist(this.wpos(ev.s.x + 0.4, ev.s.z, 0.3), 6);
          fx.sparkle(this.wpos(ev.s.x, ev.s.z, 0.75), new THREE.Color(1.6, 1.6, 0.8), 3, 0.2);
          this.sfx('lemon_dodge', ev.a.x, 0.7);
          this.sfx('lemon_spray', ev.s.x, 0.45);
          break;
        }
        case 'trail': {
          this.sfx('trail_scent', 8, 0.45);
          for (let i = 0; i < 6; i++) fx.sparkle(this.wpos(R(3, 8.5), ev.row, 0.1), new THREE.Color(3, 1.6, 2.4), 1, 0.2);
          break;
        }
        case 'boing': {
          this.sweets.get(ev.s.id)?.onBoing();
          const p = this.wpos(ev.s.x, ev.s.z, 0.05);
          fx.ring(p, 0xff5a8a, 1.8, 0.45, 0.7);
          fx.sparkle(p.clone().add(new V3(0.3, 0.5, 0)), new THREE.Color(3, 1.4, 2), 5, 0.3);
          fx.bits(p.clone().add(new V3(0, 0.4, 0)), [0xfff6fa, 0xffffff], 5, 1.3, 0.02, glossy(0xffffff, 0.3, 1));
          this.sfx('boing', ev.s.x, 0.9, R(0.95, 1.1));
          break;
        }
        case 'crumble': {
          this.sweets.get(ev.s.id)?.onCrumble();
          this.ants.get(ev.a.id)?.onStuck();
          const p = this.wpos(ev.s.x, ev.s.z, 0.15);
          fx.crumbs(p, 20, 1.6); fx.puff(p, 0xe8c898, 6, 0.5); fx.ring(p, 0xd9a466, 1.6, 0.5, 0.5);
          this.sfx('crumble', ev.s.x); this.stage.kick(0.15);
          break;
        }
        case 'rebuilt': {
          this.sweets.get(ev.s.id)?.onRebuilt();
          const p = this.wpos(ev.s.x, ev.s.z, 0.25);
          fx.sparkle(p, new THREE.Color(3, 2.4, 1.6), 6, 0.35); fx.puff(p, 0xfff0d8, 4, 0.4);
          this.sfx('place', ev.s.x, 0.5, 1.25);
          break;
        }
        case 'crumbStuck': {
          this.ants.get(ev.a.id)?.onStuck();
          const p = this.wpos(ev.a.x, ev.a.z, 0.1);
          fx.crumbs(p, 8, 0.9);
          this.sfx('crumb_trap', ev.a.x, 0.7);
          break;
        }
        case 'leafDrop': {
          this.ants.get(ev.a.id)?.dropLeaf(fx);
          fx.bits(this.wpos(ev.a.x - 0.2, ev.a.z, 0.5), [0x5cb83a, 0x9fe060], 6, 1.4, 0.03, M2.leafGreen());
          this.sfx('leaf_drop', ev.a.x);
          break;
        }
        case 'shove': {
          this.ants.get(ev.a.id)?.onShove();
          const sa = this.sweets.get(ev.s.id);
          if (sa) { sa.wob.kick(-8); sa.sq.x = 0.75; }
          const p = this.wpos(ev.s.x + 0.35, ev.s.z, 0.3);
          fx.puff(p, 0xffffff, 5, 0.5); fx.icon(TEX.dizzy, p.clone().add(new V3(0, 0.3, 0)), 0.22, 0.5, 0.6);
          fx.puff(this.wpos(ev.s.x, ev.s.z, 0.05), 0xe8d0b0, 4, 0.4);
          this.sfx('soldier_shove', ev.a.x); this.stage.kick(0.3);
          break;
        }
        case 'hop': {
          fx.puff(this.wpos(ev.a.x, ev.a.z, 0.05), 0xf0e0c8, 4, 0.4);
          this.sfx('cricket_jump', ev.a.x, 0.8);
          break;
        }
        case 'moved': this.spatula(ev.s, ev.fromRow, ev.fromCol); break;
        case 'popLand': {
          const p = this.wpos(ev.x, ev.row, 0.12);
          fx.popBurst(p);
          this.sfx('pop_land', ev.x, 0.7, R(0.9, 1.15));
          break;
        }
        case 'tamandua': this.tamandua(ev.row); break;
        case 'munchStart': {
          this.sweets.get(ev.s.id)?.onMunch();
          this.sfx('munch', ev.a.x, 0.9);
          this.sfx('sweet_scared', ev.s.x, 0.6);
          break;
        }
        case 'munch': {
          const p = this.wpos(ev.s.x, ev.s.z, 0.3);
          const a = this.sweets.get(ev.s.id);
          if (a) { a.dispose(); this.sweets.delete(ev.s.id); }
          fx.bits(p, [0x4a2414, 0xffb3c8, 0xfff4ec, 0xd9a466], 12, 1.5, 0.04); fx.puff(p, 0xffffff, 5, 0.5); fx.hearts(this.wpos(ev.a.x + 0.3, ev.a.z, 1.2), 2, 0.8);
          this.sfx('munch', ev.a.x, 0.7); this.sfx('lagarta_laugh', ev.a.x, 0.8);
          break;
        }
        case 'cocoon': {
          const p = this.wpos(ev.a.x, ev.a.z, 0.4);
          fx.ring(p, 0xc8a0ff, 3, 0.9, 0.6); fx.sparkle(p.clone().add(new V3(0, 0.5, 0)), new THREE.Color(2.4, 1.8, 3.2), 14, 0.8); fx.puff(p, 0xf4e8ff, 8, 0.7);
          this.sfx('cocoon', ev.a.x); this.stage.kick(0.3);
          break;
        }
        case 'hatch': {
          const p = this.wpos(ev.a.x, ev.a.z, 0.8);
          fx.flash(p, new THREE.Color(2.6, 1.8, 3), 4); fx.ring(p, 0xffd0f0, 4, 0.9, 0.7);
          fx.bits(p, [0xf6eeff, 0xe8d8ff, 0xffffff], 18, 2.2, 0.05, glossy(0xf6eeff, 0.4, 0.6));
          fx.sparkle(p, new THREE.Color(3, 2.4, 3), 22, 1.1); fx.confetti(p, 24);
          this.sfx('cocoon_hatch', ev.a.x); this.sfx('butterfly_flap', ev.a.x, 0.8); this.stage.kick(0.6);
          break;
        }
        case 'flyTurn': {
          this.sfx('butterfly_flap', ev.a.x, 0.6);
          fx.sparkle(this.wpos(ev.a.x, ev.from, 1.1), new THREE.Color(3, 2, 2.8), 5, 0.5);
          break;
        }
        case 'pollen': {
          fx.pollen(rowZ(ev.row), colX(Math.max(-0.4, ev.a.x - 3.5)), colX(ev.a.x), 1.4);
          this.sfx('butterfly_pollen', ev.a.x);
          break;
        }
        // ───────── Mundo 8 ─────────
        case 'tunnelIn': { const p = this.wpos(ev.x, ev.row, 0.05); fx.dirt(p, 8); fx.puff(p, 0xa87a5a, 4, 0.4); this.sfx('tunnel_in', ev.x, 0.6); break; }
        case 'tunnelOut': { const p = this.wpos(ev.x, ev.row, 0.05); fx.dirt(p, 10); fx.puff(p, 0xa87a5a, 5, 0.45); this.sfx('tunnel_out', ev.x, 0.6); break; }
        case 'glare': { this.sweets.get(ev.s.id)?.onGlare(); const p = this.wpos(ev.a.x, ev.a.z, 0.6); fx.ring(this.wpos(ev.a.x, ev.a.z, 0.05), 0x8a3a6a, 1.2, 0.4, 0.6); fx.icon(TEX.alert, p, 0.22, 0.9, 0.4); this.sfx('glare', ev.s.x, 0.7); break; }
        case 'nutSplit': { const p = this.wpos(ev.x, ev.row, 0.45); fx.bits(p, [0x9a6030, 0xfff8f0, 0xc8904a], 8 + ev.n * 2, 1.4, 0.035); for (const dr of [-1, 1]) fx.bits(this.wpos(ev.x, ev.row + dr, 0.4), [0x9a6030, 0xfff8f0], 4, 1, 0.03); this.sfx('nut_crack', ev.x, 0.55, R(0.9, 1.15)); break; }
        case 'land': { const p = this.wpos(ev.a.x, ev.a.z, 0.05); fx.puff(p, 0xe8c8a8, 5, 0.4); this.sfx('sweet_land', ev.a.x, 0.4, 1.3); break; }
        case 'decree': { const act = this.ants.get(ev.a.id); if (act) act.cannonT = 0; for (const o of this.ants.values()) if (o.a.state !== 'dead') fx.sparkle(o.m.root.position.clone().add(new V3(0, 0.6, 0)), new THREE.Color(2.6, 2.0, 1.0), 2, 0.2); this.sfx('royal_decree', ev.a.x); break; }
        case 'royalTunnel': { fx.dirt(this.wpos(ev.fromX, ev.from, 0.05), 16); fx.puff(this.wpos(ev.fromX, ev.from, 0.1), 0xa87a5a, 10, 0.8); fx.dirt(this.wpos(ev.a.x, ev.a.row, 0.05), 16); fx.puff(this.wpos(ev.a.x, ev.a.row, 0.1), 0xa87a5a, 10, 0.8); this.sfx('tunnel_out', ev.a.x, 1, 0.7); this.stage.kick(0.5); break; }
        case 'arroz': this.ricePower(); break;
        // ───────── Mundo Secreto III ─────────
        case 'spinWarn': { this.stage.spinWarn?.(ev.dir); this.sfx('spin_warn', 4, 0.7); break; }
        case 'spin': { this.stage.spinTable?.(ev.dir); this.spinMoves(ev.moves); this.sfx('table_spin', 4, 0.8); this.stage.kick(0.15); break; }
        case 'manjarWave': { this.sweets.get(ev.s.id)?.onBlock(); const p = this.wpos(ev.s.x + 2, ev.s.z, 0.1); fx.ring(this.wpos(ev.s.x, ev.s.z, 0.05), 0xe8f4ff, 3.2, 0.6, 0.6); fx.sparkle(p, new THREE.Color(1.8, 2.2, 2.6), 10, 1.2); this.sfx('manjar_wave', ev.s.x, 0.7); break; }
        case 'flyEat': { const p = new V3(colX(ev.c.x), 0.3, rowZ(ev.c.z)); fx.sparkle(p, new THREE.Color(2.6, 2.2, 1.2), 6, 0.3); this.sfx('fly_eat', ev.c.x, 0.7); break; }
        case 'serve': this.sfx('serve', ev.a.x, 0.6); break;
        case 'kingSpin': { const act = this.ants.get(ev.a.id); if (act) act.cannonT = 0; this.sfx('king_bang', ev.a.x, 0.9); this.stage.kick(0.25); break; }
        // ───────── Mundo Secreto II ─────────
        case 'caveWarn': { this.caveWarn(ev.cells); this.sfx('cave_rumble', 4, 0.7); this.stage.kick(0.12); break; }
        case 'caveIn': {
          this.caveLand(ev.x, ev.row);
          const p = this.wpos(ev.x, ev.row, 0.2);
          fx.bits(p, [0xa8642a, 0x7a4418, 0xd8a060], 12, 1.4, 0.05); fx.puff(p, 0xc8a88a, 6, 0.6);
          if (ev.kind === 'shield') { const sa = this.grid(ev.x, ev.row); sa?.onBlock(); fx.sparkle(p.clone().add(new V3(0, 0.5, 0)), new THREE.Color(2.6, 2.0, 1.2), 8, 0.3); }
          this.sfx('rock_fall', ev.x, 0.8, R(0.85, 1.1)); this.stage.kick(0.15);
          break;
        }
        case 'unrock': { fx.bits(this.wpos(ev.s.x, ev.s.z, 0.5), [0xa8642a, 0x7a4418], 8, 1.2, 0.04); break; }
        case 'screech': { const act = this.ants.get(ev.a.id); const p = act?.m.root.position.clone() ?? this.wpos(ev.a.x, ev.a.z, 1); fx.ring(p.clone().setY(0.6), 0xd8a0ff, 1.6, 0.4, 0.5); this.sfx('screech', ev.a.x, 0.6, R(0.95, 1.1)); break; }
        case 'horn': { this.sweets.get(ev.s.id)?.onDodge(); fx.puff(this.wpos(ev.s.x, ev.s.z, 0.3), 0xe8d8b0, 5, 0.4); this.sfx('horn_hit', ev.s.x, 0.8); break; }
        case 'hornBreak': { const act = this.ants.get(ev.a.id); if (act?.m.cap) { act.m.cap.visible = false; fx.bits(act.m.cap.getWorldPosition(new V3()), [0xe8d8b0, 0xc8b890], 10, 1.4, 0.05); } this.sfx('horn_break', ev.a.x, 0.9); break; }
        case 'wormUp': { const p = this.wpos(ev.a.x, ev.a.z, 0.05); fx.dirt(p, 14); fx.puff(p, 0xb89a7a, 5, 0.5); this.sfx('worm_pop', ev.a.x, 0.7); break; }
        case 'jaw': { this.sweets.get(ev.s.id)?.onBlock(); fx.icon(TEX.dizzy, this.wpos(ev.a.x, ev.a.z, 0.7), 0.2, 0.9, 0.4); this.sfx('jaw_bite', ev.s.x, 0.7, R(0.9, 1.1)); break; }
        case 'toupDig': { const p = this.wpos(ev.a.x, ev.a.z, 0.05); fx.dirt(p, 24); fx.puff(p, 0xb89a7a, 10, 0.9); this.sfx('mole_dig', ev.a.x, 0.9); break; }
        case 'toupUp': { const act = this.ants.get(ev.a.id); if (act) act.surfT = 0; const p = this.wpos(ev.a.x, ev.a.row, 0.05); fx.dirt(p, 24); fx.puff(p, 0xb89a7a, 10, 0.9); this.stage.kick(0.25); this.sfx('mole_up', ev.a.x, 0.9); break; }
        // ───────── Mundo Secreto I ─────────
        case 'belt': { this.stage.beltKick(ev.turbo); this.sfx('belt_move', 4, ev.turbo ? 0.8 : 0.5, ev.turbo ? 1.3 : 1); break; }
        case 'bubble': { const p = this.wpos(ev.a.x, ev.a.z, 0.5); fx.sparkle(p, new THREE.Color(2.6, 1.4, 2.2), 6, 0.3); this.sfx('bubble_trap', ev.a.x, 0.7); break; }
        case 'bubblePop': { const p = this.ants.get(ev.a.id)?.m.root.position.clone().add(new V3(0, 0.6, 0)) ?? this.wpos(ev.a.x, ev.a.z, 0.6); fx.bits(p, [0xff8ac8, 0xffc8e8, 0xe0509a], ev.burst ? 18 : 10, 1.6, 0.04); if (ev.burst) fx.ring(this.wpos(ev.a.x, ev.a.z, 0.05), 0xff8ac8, 1.6, 0.4, 0.6); this.sfx('bubble_pop', ev.a.x, 0.7, R(0.9, 1.15)); break; }
        case 'gummed': { const p = this.wpos(ev.s.x, ev.s.z, 0.6); fx.bits(p, [0xff8ac8, 0xe0509a], 8, 1.0, 0.04); this.sfx('gum_splat', ev.s.x, 0.7); break; }
        case 'ungum': { fx.puff(this.wpos(ev.s.x, ev.s.z, 0.6), 0xffc8e8, 4, 0.4); break; }
        case 'mmBoing': { this.sweets.get(ev.s.id)?.onBlock(); const p = this.wpos(ev.s.x, ev.s.z, 0.3); fx.ring(p, 0xffd0e0, 1.4, 0.35, 0.6); fx.puff(p, 0xfff4f8, 5, 0.5); this.sfx('boing', ev.s.x, 0.9, 0.8); break; }
        case 'pudimLand': { const p = this.wpos(ev.x, ev.row, 0.1); fx.bits(p, [0xffd88a, 0xa8501a, 0xfff0c8], 10 + ev.n * 3, 1.3, 0.045); fx.ring(p, 0xa8501a, 1.2, 0.4, 0.55); this.sfx('pudim_splat', ev.x, 0.8, R(0.9, 1.1)); break; }
        case 'windUp': this.sfx('wind_up', ev.a.x, 0.35, R(0.9, 1.15)); break;
        case 'forkLift': this.sfx('forklift', ev.a.x, 0.6); break;
        case 'gafHop': { const act = this.ants.get(ev.a.id); act?.onLadyHop(ev.fromX); fx.puff(this.wpos(ev.fromX, ev.from, 0.05), 0xd8f0c8, 10, 0.8); this.stage.kick(0.25); this.sfx('gaf_hop', ev.a.x, 0.9); break; }
        case 'gafLever': { const act = this.ants.get(ev.a.id); if (act) act.cannonT = 0; this.stage.kick(0.35); this.sfx('gaf_lever', ev.a.x, 0.9); for (const o of this.ants.values()) if (o.a.state !== 'dead' && o.a.kind !== 'gafanhoto') fx.sparkle(o.m.root.position.clone().add(new V3(0, 0.6, 0)), new THREE.Color(1.4, 2.4, 1.4), 2, 0.2); break; }
        // ───────── Mundo 7 ─────────
        case 'holeEmerge': { const p = this.wpos(ev.col, ev.row, 0.1); fx.dirt(p, 10); fx.puff(p, 0xe8c890, 6, 0.5); this.sfx('hole_pop', ev.col); break; }
        case 'sealed': { const a = this.sweets.get(ev.s.id); a?.onLand(); const p = this.wpos(ev.s.x, ev.s.z, 0.1); fx.ring(p, 0xc8904a, 1.2, 0.4, 0.6); fx.puff(p, 0xe8c890, 4, 0.4); this.sfx('hole_clang', ev.s.x); this.stage.kick(0.12); break; }
        case 'swallow': {
          const a = this.sweets.get(ev.s.id);
          if (a) { this.sweets.delete(ev.s.id); const g = a.m.root; const y0 = g.position.y; this.fx.custom(g, 0.7, (_p, _dt, u) => { g.position.y = y0 - u * 0.8; g.rotation.y += 0.4; g.scale.setScalar(Math.max(0.01, 1 - u)); }); }
          fx.dirt(this.wpos(ev.s.x, ev.s.z, 0.1), 12); this.sfx('swallow', ev.s.x); this.sfx('sweet_lost', ev.s.x, 0.5);
          break;
        }
        case 'starfall': {
          // a Estrela Cadente pede, e uma estrela cai do céu em cima do bicho mais forte
          this.sweets.get(ev.s.id)?.onAttack();
          fx.sparkle(this.wpos(ev.s.x, ev.s.z, 1.0), new THREE.Color(3, 2.6, 1.2), 6, 0.35);
          this.sfx('star_shoot', ev.s.x, 0.8);
          const g = buildFallingStar();
          g.visible = false;
          g.scale.setScalar(1.8);
          this.root.add(g);
          this.falling.push({ g, to: this.wpos(ev.x, ev.row, 0.35), t: -0.25, x: ev.x });
          break;
        }
        case 'fortune': {
          this.sweets.get(ev.s.id)?.onFortune();
          const p = this.wpos(ev.s.x, ev.s.z, 0.9);
          fx.sparkle(p, new THREE.Color(2.6, 2.2, 1.2), 8, 0.4);
          if (ev.kind === 'stars') for (let x = ev.s.x + 1; x < 9; x += 0.7) fx.sparkle(this.wpos(x, ev.s.z, 0.5), new THREE.Color(3, 2.6, 1.4), 2, 0.3);
          if (ev.kind === 'rush') fx.ring(this.wpos(ev.s.x, ev.s.z, 0.05), 0x8fe388, 2.6, 0.6, 0.6);
          this.sfx('fortune', ev.s.x);
          break;
        }
        case 'chomp': { this.sweets.get(ev.s.id)?.onAttack(); fx.crumbs(this.wpos(ev.a.x, ev.a.z, 0.4), 6, 1); this.sfx('chomp', ev.s.x, 0.8, R(0.9, 1.1)); break; }
        case 'ladyHop': { this.ants.get(ev.a.id)?.onLadyHop(ev.from); this.sfx('lady_flutter', ev.a.x, 0.6); break; }
        case 'shell': this.sfx('shell_hide', ev.a.x, 0.5); break;
        case 'resist': {
          // resistiu: faísca cinza e um "tim" (o ataque quicou); fraco: estouro laranja
          const p = this.wpos(ev.a.x, ev.a.z, 0.75);
          if (ev.weak) { fx.sparkle(p, new THREE.Color(3, 1.6, 0.5), 5, 0.3); this.sfx('ant_hit', ev.a.x, 0.6, 0.8); }
          else { fx.sparkle(p, new THREE.Color(1.4, 1.4, 1.5), 4, 0.22); this.sfx('hole_clang', ev.a.x, 0.22, 1.8); }
          this.onResist(ev.a.kind, ev.via, ev.weak);
          break;
        }
        case 'stomp': { const act = this.ants.get(ev.a.id); if (act) act.cannonT = 0; const p = this.wpos(ev.a.x - 0.5, ev.a.z, 0.05); fx.ring(p, 0xe8c890, 2.6, 0.6, 0.7); fx.puff(p, 0xe8c890, 10, 0.8); this.sfx('stomp', ev.a.x); this.stage.kick(0.5); break; }
        case 'centLane': { this.sfx('scuttle', ev.a.x); fx.puff(this.wpos(ev.a.x, ev.from, 0.05), 0xe8c890, 6, 0.5); break; }
        case 'trem': this.trainPower(ev.row); break;
        case 'discTurn': this.sfx('disc_whoosh', ev.shot.x, 0.4); break;
        // ───────── Mundo 6 ─────────
        case 'eruptWarn': {
          this.stage.volcano?.puff(0.8);
          this.sfx('rumble', 8, 0.8); this.stage.kick(0.25);
          const vent = this.stage.volcano?.vent ?? new V3(10, 20, -42);
          ev.cells.forEach((c, i) => {
            const w = buildWarn(); w.mesh.position.set(colX(c.x), 0.03, rowZ(c.row)); this.root.add(w.mesh);
            this.warns.push({ key: c.x + ',' + c.row, mesh: w.mesh, mat: w.mat, t: 0 });
            const g = buildBlob(); g.visible = false; this.root.add(g);
            const dur = 1.3;
            this.blobs.push({ g, from: vent.clone().add(new V3(R(-1, 1), 0, R(-1, 1))), to: this.wpos(c.x, c.row, 0.1), t: -(STATS.erupt.warn - dur) - i * 0.04, dur });
          });
          break;
        }
        case 'erupt': {
          const key = ev.x + ',' + ev.row;
          const wi = this.warns.findIndex((w) => w.key === key);
          if (wi >= 0) { this.warns[wi].mesh.removeFromParent(); this.warns.splice(wi, 1); }
          const p = this.wpos(ev.x, ev.row, 0.15);
          if (ev.blocked) {
            const um = b6Umbrella(this.b, ev.x, ev.row);
            const q = um ? this.wpos(um.x, um.row, 1.25) : p.clone().setY(1.1);
            fx.bits(q, [0xe8862a, 0xffc860, 0xffffff], 10, 1.6, 0.04); fx.sparkle(q, new THREE.Color(2.4, 1.6, 0.8), 6, 0.4);
            if (um) this.sweets.get(um.id)?.onBlock();
            this.sfx('umbrella_block', ev.x, 0.8);
          } else {
            fx.ring(p.clone().setY(0.05), 0xe8862a, 1.6, 0.5, 0.7); fx.bits(p, [0xe8862a, 0xffb840, 0x8a3a10], 14, 1.8, 0.045); fx.flash(p.clone().setY(0.4), new THREE.Color(2.4, 1.4, 0.5), 1.6);
            this.sfx('erupt_land', ev.x, 0.8, R(0.9, 1.1)); this.stage.kick(0.15);
          }
          break;
        }
        case 'caramel': this.sfx('caramel_stick', ev.s.x, 0.7); break;
        case 'uncaramel': { const p = this.wpos(ev.s.x, ev.s.z, 0.5); fx.bits(p, [0xe8862a, 0xffc860], 10, 1.4, 0.035); this.sfx('caramel_crack', ev.s.x, 0.6); break; }
        case 'quindimBurst': { const p = this.wpos(ev.s.x, ev.s.z, 0.8); fx.sparkle(p, new THREE.Color(3, 2.4, 1), 12, 0.5); fx.ring(this.wpos(ev.s.x, ev.s.z, 0.05), 0xffd040, 1.8, 0.6, 0.6); this.sweets.get(ev.s.id)?.onAttack(); this.sfx('quindim_burst', ev.s.x); break; }
        case 'fireBoom': { const p = this.wpos(ev.x, ev.row, 0.45); fx.flash(p, new THREE.Color(2.6, 1.3, 0.4), 1.4); fx.ring(p.clone().setY(0.06), 0xff7a2a, 1.4, 0.4, 0.6); fx.bits(p, [0xff7a2a, 0xffd040, 0xe8203a], 8, 1.3, 0.03); this.sfx('fire_boom', ev.x, 0.55, R(0.9, 1.15)); break; }
        case 'prick': { this.sfx('prick', ev.a.x, 0.6, R(0.9, 1.2)); fx.icon(TEX.sweat, this.wpos(ev.a.x, ev.a.z, 0.6), 0.14, 0.7, 0.5); break; }
        case 'unroll': { const p = this.wpos(ev.s.x + 0.3, ev.s.z, 0.3); fx.puff(p, 0xc8a080, 4, 0.4); this.sfx('tatu_bump', ev.a.x); this.stage.kick(0.1); break; }
        case 'chew': this.sfx('chew', ev.a.x, 0.6); break;
        case 'chewed': { const a = this.sweets.get(ev.s.id); if (a) { fx.crumbs(a.m.root.position.clone().add(new V3(0, 0.3, 0)), 14, 1.4); a.dispose(); this.sweets.delete(ev.s.id); } this.sfx('crumble', ev.s.x); this.sfx('sweet_lost', ev.s.x, 0.6); break; }
        case 'ember': { const p = this.wpos(ev.a.x, ev.a.z, 0.3); fx.flash(p, new THREE.Color(2.6, 1.2, 0.3), 1.8); fx.bits(p, [0xff7a2a, 0xffd040], 14, 2.2, 0.03); for (const sw of ev.s) this.icyBreath(p, this.wpos(sw.x, sw.z, 0.4), new THREE.Color(1.8, 0.9, 0.3)); this.sfx('ember_burst', ev.a.x, 0.7); break; }
        case 'sting': { const act = this.ants.get(ev.a.id); if (act) act.cannonT = 0; this.icyBreath(this.wpos(ev.a.x - 0.4, ev.a.z, 1.3), this.wpos(ev.s.x, ev.s.z, 0.5), new THREE.Color(1.8, 0.9, 0.3)); this.sfx('sting', ev.a.x); break; }
        case 'scuttle': { this.sfx('scuttle', ev.a.x); fx.dirt(this.wpos(ev.a.x, ev.from, 0.05), 8); break; }
        case 'rumble': this.stage.volcano?.puff(1.2); this.stage.kick(0.4); break;
        case 'chuva': this.chuvaPower(); break;
        // ───────── Mundo 5 ─────────
        case 'blizzard': if (ev.on) { this.sfx('blizzard_wind', 9, 0.9); if (this.bliz) this.bliz.on = 1; } break;
        case 'frozen': { const p = this.wpos(ev.s.x, ev.s.z, 0.5); fx.sparkle(p, new THREE.Color(1.4, 1.9, 2.6), 6, 0.35); fx.puff(p, 0xe8f6ff, 3, 0.45); this.sfx('freeze', ev.s.x, 0.6, R(0.9, 1.15)); break; }
        case 'thaw': { const p = this.wpos(ev.s.x, ev.s.z, 0.6); fx.bits(p, [0xd8f2ff, 0xffffff, 0x9ad8ff], 10, 1.4, 0.035); fx.puff(p, 0xffffff, 3, 0.4); this.sfx('thaw', ev.s.x, 0.55); break; }
        case 'steam': {
          this.sweets.get(ev.s.id)?.onSteam();
          const p = this.wpos(ev.s.x, ev.s.z, 0.7);
          fx.ring(this.wpos(ev.s.x, ev.s.z, 0.06), 0xffb890, 2.2, 0.6, 0.45); for (let i = 0; i < 4; i++) fx.puff(p.clone().add(new V3(R(-0.3, 0.3), i * 0.12, R(-0.3, 0.3))), 0xfff4ee, 1, 0.45);
          this.sfx('steam_puff', ev.s.x, 0.6);
          break;
        }
        case 'scoop': this.scoopDrop(ev.s, ev.a); break;
        case 'skate': { const p = this.wpos(ev.a.x, ev.from, 0.05); fx.bits(p, [0xffffff, 0xd8f2ff], 6, 0.9, 0.025); this.sfx('skate', ev.a.x, 0.5, R(0.9, 1.2)); break; }
        case 'flea': { this.ants.get(ev.a.id)?.onFlea(ev.from); fx.puff(this.wpos(ev.from, ev.a.z, 0.05), 0xffffff, 3, 0.3); this.sfx('flea_hop', ev.a.x, 0.5, R(0.9, 1.25)); break; }
        case 'iceFreeze': { this.ants.get(ev.a.id)?.onIceFreeze(); const p = this.wpos(ev.a.x, ev.a.z, 0.4); fx.ring(this.wpos(ev.a.x, ev.a.z, 0.05), 0x9ad8ff, 1.4, 0.5, 0.6); fx.sparkle(p, new THREE.Color(1.6, 2, 2.8), 8, 0.35); this.sfx('ice_freeze', ev.a.x, 0.6); break; }
        case 'sol': this.solPower(); break;
        case 'baraoBlow': {
          const act = this.ants.get(ev.a.id); if (act) act.cannonT = 0;
          const from = this.wpos(ev.a.x - 0.5, ev.a.z, 1.2);
          for (const sw of ev.s) this.icyBreath(from, this.wpos(sw.x, sw.z, 0.5));
          this.sfx('barao_blow', ev.a.x);
          break;
        }
        case 'baraoSkate': { this.sfx('skate', ev.a.x, 0.8, 0.8); if (Math.random() < 0.4) this.sfx('barao_laugh', ev.a.x, 0.7); fx.bits(this.wpos(ev.a.x, ev.from, 0.05), [0xffffff, 0xd8f2ff], 10, 1.2, 0.03); break; }
        // ───────── Mundo 4 ─────────
        case 'yawn': {
          this.sweets.get(ev.s.id)?.onYawn();
          const p = this.wpos(ev.s.x, ev.s.z, 0.6);
          fx.ring(this.wpos(ev.s.x, ev.s.z, 0.05), 0xc8b0ff, 3.2, 0.9, 0.5); fx.puff(p, 0xe8e0ff, 6, 0.6);
          for (let i = 0; i < 3; i++) fx.icon(TEX.zzz, p.clone().add(new V3(R(-0.2, 0.3), i * 0.15, 0)), 0.2 + i * 0.05, 1.2, 0.6);
          this.sfx('yawn', ev.s.x);
          break;
        }
        case 'hypno': {
          this.sweets.get(ev.s.id)?.onHypno();
          fx.ring(this.wpos(ev.s.x + 1.2, ev.s.z, 0.08), 0xff6fb8, 2.6, 0.8, 0.5); fx.sparkle(this.wpos(ev.s.x, ev.s.z, 0.9), new THREE.Color(2.4, 1.4, 2.8), 6, 0.3);
          this.sfx('hypno', ev.s.x);
          break;
        }
        case 'starLand': {
          const p = this.wpos(ev.x, ev.row, 0.15);
          fx.sparkle(p.clone().setY(0.4), new THREE.Color(3, 2.6, 1.2), 10, 0.5); fx.ring(p, 0xffd84d, 1.6, 0.5, 0.6); fx.flash(p.clone().setY(0.4), new THREE.Color(2.4, 2.0, 0.9), 1.6);
          this.sfx('star_land', ev.x, 0.7, R(0.9, 1.15));
          break;
        }
        case 'snuff': {
          const p = this.wpos(ev.s.x, ev.s.z, 0.85);
          for (let i = 0; i < 4; i++) fx.puff(p.clone().add(new V3(0, i * 0.1, 0)), 0x8a8aa0, 1, 0.35);
          const a = this.sweets.get(ev.s.id); if (a && ev.s.type === 'vela') { this.flyAway(a, new V3(0.4, 1.6, R(-0.4, 0.4))); }
          this.sfx('snuff', ev.s.x); this.sfx('moth_flutter', ev.a.x, 0.6);
          break;
        }
        case 'webbed': { const p = this.wpos(ev.s.x, ev.s.z, 0.5); fx.sparkle(p, new THREE.Color(2, 2, 2.4), 8, 0.4); this.sfx('web_wrap', ev.s.x); break; }
        case 'spiderDrop': this.sfx('spider_drop', ev.a.x, 0.55); break;
        case 'spiderUp': this.sfx('spider_drop', ev.a.x, 0.4, 1.4); break;
        case 'webWall': this.sfx(this.stage.worldId === 7 ? 'wall_build' : 'web_wall', ev.w.x); break;
        case 'webHit': { const W = this.webMeshes.get(ev.w.id); if (W) W.hit = 0; break; }
        case 'webBreak': { const p = this.wpos(ev.w.x, ev.w.row, 0.5); fx.bits(p, [0xffffff, 0xe8e8ff], 12, 1.4, 0.02); fx.puff(p, 0xffffff, 4, 0.5); this.sfx('web_break', ev.w.x); break; }
        case 'moon': this.sfx(ev.on ? 'moon_on' : 'moon_off', 4, 0.6); break;
        case 'moonOff': this.sfx('moon_off', 4, 1); this.stage.kick(0.3); break;
        case 'lua': this.luaPower(); break;
        case 'climb': this.sfx('aranha_laugh', ev.a.x); fx.sparkle(this.wpos(ev.a.x, ev.a.z, 1.2), new THREE.Color(2, 1.6, 2.6), 10, 0.6); break;
        // ───────── Mundo 3 ─────────
        case 'onBoia': {
          const p = this.wpos(ev.s.x, ev.s.z, 0.1);
          this.splash(p, 0.7); fx.puff(p, 0xffffff, 5, 0.5); fx.sparkle(p.clone().add(new V3(0, 0.4, 0)), undefined, 4);
          this.sfx('place', ev.s.x); this.sfx('splash', ev.s.x, 0.5, 1.2);
          break;
        }
        case 'bombomBoom': {
          const p = this.wpos(ev.s.x, ev.s.z, 0.3);
          const a = this.sweets.get(ev.s.id);
          if (a) { a.dispose(); this.sweets.delete(ev.s.id); }
          fx.ring(p, 0xffc83a, 3.4, 0.7); fx.flash(p.clone().add(new V3(0, 0.3, 0)), new THREE.Color(3, 2.2, 1.2), 3);
          fx.choc(p.clone().add(new V3(0, 0.2, 0)), 26); fx.bits(p, [0xffc83a, 0xffe08a, 0xe8263f], 18, 2.4, 0.05, M3.foil());
          fx.puff(p, 0x7a4a2e, 9, 0.9); fx.confetti(p, 20); fx.sparkle(p.clone().add(new V3(0, 0.4, 0)), new THREE.Color(3.2, 2.4, 1.4), 10, 0.7);
          this.sfx('bombom_boom', ev.s.x); this.stage.kick(0.8);
          break;
        }
        case 'churroBoom': {
          const p = this.wpos(ev.x, ev.row, 0.4);
          fx.ring(p, 0x6a3a1e, 2.2, 0.5, 0.6); fx.choc(p, 14); fx.sprinkles(p, 10); fx.puff(p, 0x7a4a2e, 5, 0.6);
          this.sfx('brigadeiro_boom', ev.x, 0.55, 1.3); this.stage.kick(0.25);
          break;
        }
        case 'colher': this.spoonSlam(); break;
        case 'cannon': {
          const act = this.ants.get(ev.a.id);
          act?.onCannon();
          const from = act ? act.m.p.cannon.getWorldPosition(new V3()).sub(this.root.getWorldPosition(new V3())).add(new V3(-0.6, 0.35, 0)) : this.wpos(ev.a.x - 1, ev.a.z, 1);
          const g = buildCannonball(); g.position.copy(from); g.scale.setScalar(1.3); this.root.add(g);
          this.balls.push({ g, from, to: this.wpos(ev.s.x, ev.s.z, 0.5), t: 0, dur: 0.55 + Math.abs(ev.a.x - ev.s.x) * 0.05, done: false });
          fx.puff(from, 0xffffff, 6, 0.7); fx.flash(from, new THREE.Color(2.6, 1.8, 1), 1.5);
          this.sfx('cannon_fire', ev.a.x); this.stage.kick(0.35);
          break;
        }
        case 'sink': {
          const p = this.wpos(ev.a.x, ev.a.z, 0);
          this.splash(p, 2.2); this.sfx('ship_sink', ev.a.x); this.stage.kick(0.5);
          break;
        }
        case 'surface': {
          this.ants.get(ev.a.id)?.onSurface();
          const p = this.wpos(ev.a.x, ev.a.z, 0);
          this.splash(p, 1.8); fx.choc(p.clone().add(new V3(0, 0.4, 0)), 20);
          this.sfx('splash', ev.a.x, 1, 0.7); this.sfx('boss_roar', ev.a.x, 0.9); this.stage.kick(0.6);
          break;
        }
        case 'ballHit': {
          const sa = this.sweets.get(ev.s.id);
          if (sa) { sa.wob.kick(-9); sa.sq.x = 0.7; }
          const p = this.wpos(ev.s.x + 0.4, ev.s.z, 0.35);
          fx.bits(p, [0xfff6fa, 0xffffff], 5, 1.2, 0.025); fx.puff(p, 0xffffff, 4, 0.45);
          this.sfx('beetle_bump', ev.a.x); this.stage.kick(0.2);
          break;
        }
        case 'ballBreak': this.ants.get(ev.a.id)?.breakBall(fx); this.sfx('ball_break', ev.a.x); break;
        case 'nibble': fx.crumbs(new V3(-5.4, 0.8, rowZ(ev.a.row) * 0.3), 4, 0.8); this.sfx('nibble', 0, 0.6); break;
        case 'ram': {
          const sa = this.sweets.get(ev.s.id);
          if (sa) { sa.wob.kick(-10); sa.sq.x = 0.65; }
          const p = this.wpos(ev.s.x + 0.4, ev.s.z, 0.3);
          fx.puff(p, 0xffffff, 5, 0.55); this.splash(p.clone().setY(-0.05), 0.6);
          this.sfx('ram_bump', ev.a.x); this.stage.kick(0.35);
          break;
        }
        default: break;
      }
    }
  }

  // ───────────────────────── Mundo 4: a noite ─────────────────────────
  private static NX = 96; private static NZ = 56;
  private buildNight() {
    const NX = BattleView.NX, NZ = BattleView.NZ;
    const data = new Uint8Array(NX * NZ * 4);
    const tex = new THREE.DataTexture(data, NX, NZ, THREE.RGBAFormat);
    tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
    const mesh = add(this.root, new THREE.PlaneGeometry(9.5, 5.5), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }), [0, 0.035, 0], { r: [-Math.PI / 2, 0, 0], cast: false, recv: false });
    mesh.renderOrder = 2;
    this.night = { mesh, tex, data, t: 0 };
  }
  /** a sombra azul-escura no tabuleiro: some perto das velas, das estrelas, do bolo e com a lua */
  private updateNight(dt: number) {
    const N = this.night!, b = this.b;
    const on = b.moonOn || b.time < b.lunaUntil ? 1 : 0;
    this.moonV = damp(this.moonV, on, on ? 1.6 : 2.4, dt);
    this.stage.setMoon(this.moonV);
    N.t -= dt;
    if (N.t > 0) return;
    N.t = 1 / 20;
    const NX = BattleView.NX, NZ = BattleView.NZ, d = N.data;
    const src: { x: number; row: number; r: number }[] = [];
    for (const s of b.sweets) if ((s.type === 'vela' || s.type === 'cupcakeVela') && (s.state === 'idle' || s.state === 'return')) src.push({ x: s.x, row: s.z, r: 1.7 + (s.type === 'cupcakeVela' ? 0.5 : b.tier('vela') >= 1 ? 0.45 : 0) });
    for (const L of b.lights) src.push({ x: L.x, row: L.row, r: L.r * Math.min(1, (L.until - b.time) / 0.8) });
    const cake = 2.4;
    const flick = 1 + Math.sin(this.time * 19) * 0.015;
    for (let j = 0; j < NZ; j++) {
      const row = ((NZ - 1 - j + 0.5) / NZ) * 5.5 - 2.75 + 2; // a textura começa embaixo
      for (let i = 0; i < NX; i++) {
        const x = ((i + 0.5) / NX) * 9.5 - 4.75 + 4;
        let lit = clamp((cake + 0.35 - x) / 0.7, 0, 1);
        for (const L of src) { const dx = x - L.x, dz = row - L.row; const dist = Math.sqrt(dx * dx + dz * dz); lit = Math.max(lit, clamp((L.r * flick - dist) / 0.6, 0, 1)); }
        const dark = (1 - lit) * (1 - this.moonV);
        const k = (j * NX + i) * 4;
        d[k] = 6; d[k + 1] = 5; d[k + 2] = 24; d[k + 3] = Math.round(dark * 232);
      }
    }
    N.tex.needsUpdate = true;
  }
  private updateWebs(dt: number) {
    const live = new Set<number>();
    for (const w of this.b.webs) {
      live.add(w.id);
      let W = this.webMeshes.get(w.id);
      if (!W) { const m = this.stage.worldId === 7 ? buildCookieWall() : buildWebWall(); this.root.add(m.root); W = { root: m.root, web: m.web as THREE.Mesh, hit: 9 }; this.webMeshes.set(w.id, W); W.root.scale.setScalar(0.01); this.fx.sparkle(this.wpos(w.x, w.row, 0.5), new THREE.Color(2, 2, 2.4), 8, 0.4); }
      W.hit += dt;
      W.root.position.set(colX(w.x), 0, rowZ(w.row));
      W.root.scale.setScalar(damp(W.root.scale.x, 1, 6, dt));
      W.web.rotation.x = W.hit < 0.4 ? Math.sin(W.hit * 40) * 0.15 * (1 - W.hit / 0.4) : Math.sin(this.time * 1.3 + w.id) * 0.03;
    }
    for (const [id, W] of this.webMeshes) if (!live.has(id)) { W.root.removeFromParent(); this.webMeshes.delete(id); }
  }
  private luaPower() {
    const m = buildLuaPower();
    this.root.add(m.root);
    this.luas.push({ m, t: 0 });
    this.sfx('lua_power', 4);
  }
  private updateLuas(dt: number) {
    for (let i = this.luas.length - 1; i >= 0; i--) {
      const L = this.luas[i];
      L.t += dt;
      const t = L.t;
      // a lua sobe por trás do tabuleiro, sorri, pisca forte e vai se apagando
      const up = easeInOut(clamp(t / 1.0, 0, 1));
      L.m.root.position.set(0.5, lerp(-2.5, 3.2, up), -4.5);
      L.m.root.lookAt(this.stage.camera.position.clone().sub(this.root.getWorldPosition(new V3())));
      const fade = t > 2.4 ? Math.max(0, 1 - (t - 2.4) / 0.8) : 1;
      (L.m.disc.material as THREE.MeshBasicMaterial).opacity = fade;
      L.m.glow.material.opacity = (0.6 + Math.sin(t * 8) * 0.1) * fade;
      L.m.root.scale.setScalar(1 + bumpS(t, 1.0, 0.5) * 0.15);
      if (t >= 1.0 && t - dt < 1.0) {
        this.fx.flash(new V3(0, 1, 0), new THREE.Color(2.6, 2.4, 1.8), 9);
        for (const act of this.ants.values()) { this.fx.sparkle(act.m.root.position.clone().add(new V3(0, 0.5, 0)), new THREE.Color(2.6, 2.4, 1.6), 3, 0.3); act.sq.v += 8; }
        this.stage.kick(0.5);
      }
      if (t > 3.3) { L.m.root.removeFromParent(); this.luas.splice(i, 1); }
    }
  }

  // ───────── Mundo 8 ─────────
  private ricePower() {
    const m = buildRice();
    this.root.add(m.grains, m.hearts);
    this.rices.push({ m, t: 0, pts: Array.from({ length: 260 }, () => new V3(R(-4.8, 4.8), R(3, 7), R(-2.8, 2.8))), hp: Array.from({ length: 40 }, () => new V3(R(-4.8, 4.8), R(3, 6), R(-2.8, 2.8))) });
    this.sfx('rice_power', 4);
  }
  private updateRices(dt: number) {
    const d = new THREE.Object3D();
    for (let i = this.rices.length - 1; i >= 0; i--) {
      const Rc = this.rices[i];
      Rc.t += dt;
      const t = Rc.t;
      // o arroz cai girando e quica no chão; os corações descem balançando
      Rc.pts.forEach((p, k) => {
        if (p.y > 0.02) p.y -= dt * (4 + (k % 5)); else p.y = 0.02;
        d.position.copy(p); d.rotation.set(t * 8 + k, t * 5 + k, 0); d.scale.setScalar(t < 2.6 ? 1 : Math.max(0.01, 1 - (t - 2.6) * 2)); d.updateMatrix(); Rc.m.grains.setMatrixAt(k, d.matrix);
      });
      Rc.hp.forEach((p, k) => {
        p.y = Math.max(0.05, p.y - dt * 1.6);
        d.position.set(p.x + Math.sin(t * 3 + k) * 0.2, p.y, p.z); d.rotation.set(0, t * 2 + k, Math.sin(t * 4 + k) * 0.4); d.scale.setScalar((t < 2.6 ? 1 : Math.max(0.01, 1 - (t - 2.6) * 2)) * 1.3); d.updateMatrix(); Rc.m.hearts.setMatrixAt(k, d.matrix);
      });
      Rc.m.grains.instanceMatrix.needsUpdate = true; Rc.m.hearts.instanceMatrix.needsUpdate = true;
      if (t >= 0.9 && t - dt < 0.9) { for (const act of this.ants.values()) { this.fx.sparkle(act.m.root.position.clone().add(new V3(0, 0.5, 0)), new THREE.Color(2.4, 2.4, 2.2), 2, 0.3); act.sq.v += 6; } this.stage.kick(0.35); }
      if (t > 3.2) { Rc.m.grains.removeFromParent(); Rc.m.hearts.removeFromParent(); this.rices.splice(i, 1); }
    }
  }

  // ───────── Mundo 7 ─────────
  private trainPower(row: number) {
    const m = buildTrain();
    m.root.position.set(colX(-2.5), 0, rowZ(row));
    m.root.scale.setScalar(1.1);
    this.root.add(m.root);
    this.trains.push({ m, t: 0, row });
    this.sfx('train_power', 4);
  }
  private updateTrains(dt: number) {
    for (let i = this.trains.length - 1; i >= 0; i--) {
      const T = this.trains[i];
      T.t += dt;
      // o trem entra pela esquerda (do lado do bolo) e atravessa a faixa inteira apitando
      const x = -2.5 + T.t * 6.5;
      T.m.root.position.x = colX(x);
      T.m.root.position.y = Math.abs(Math.sin(T.t * 20)) * 0.02;
      faceTick(T.m.face, dt, { happy: 1, lookY: 0 });
      if (Math.random() < 0.7) this.fx.puff(T.m.root.position.clone().add(new V3(0.35, 1.25, 0)), 0xffffff, 1, 0.35);
      if (Math.random() < 0.4) this.fx.crumbs(T.m.root.position.clone().add(new V3(-0.5, 0.1, R(-0.3, 0.3))), 1, 0.6);
      if (x > 12) { T.m.root.removeFromParent(); this.trains.splice(i, 1); }
    }
  }

  // ───────── Mundo 6 ─────────
  /** Mundo Secreto III: a mesa gira e os doces deslizam para a faixa nova, num arco */
  private spinning: { a: SweetActor; from: THREE.Vector3; to: THREE.Vector3; t: number }[] = [];
  private spinMoves(moves: { s: SweetE; fromRow: number }[]) {
    for (const mv of moves) {
      const a = this.sweets.get(mv.s.id);
      if (!a) continue;
      const from = this.wpos(mv.s.col, mv.fromRow, 0), to = this.wpos(mv.s.col, mv.s.row, 0);
      a.override = from.clone();
      this.spinning.push({ a, from, to, t: 0 });
    }
  }
  private updateSpinning(dt: number) {
    for (let i = this.spinning.length - 1; i >= 0; i--) {
      const S = this.spinning[i];
      S.t += dt;
      const u = Math.min(1, S.t / 0.8), e = u * u * (3 - 2 * u);
      S.a.override = S.from.clone().lerp(S.to, e).add(new V3(0, Math.sin(u * Math.PI) * 0.35, 0));
      if (u >= 1) { S.a.override = null; this.spinning.splice(i, 1); }
    }
  }
  /** Mundo Secreto II: marcas no chão e pedras de rapadura que despencam do teto */
  private caveWarn(cells: { x: number; row: number }[]) {
    cells.forEach((c, i) => {
      const w = buildWarn(); w.mesh.position.set(colX(c.x), 0.03, rowZ(c.row)); w.mat.color.setRGB(0.8, 0.45, 0.15); this.root.add(w.mesh);
      this.warns.push({ key: c.x + ',' + c.row, mesh: w.mesh, mat: w.mat, t: 0 });
      const g = buildRock(); g.visible = false; this.root.add(g);
      this.rocks.push({ g, to: this.wpos(c.x, c.row, 0.2), t: -(STATS.cave.warn - 0.45) - i * 0.05 });
    });
  }
  private caveLand(x: number, row: number) {
    const key = x + ',' + row;
    const wi = this.warns.findIndex((w) => w.key === key);
    if (wi >= 0) { this.warns[wi].mesh.removeFromParent(); this.warns.splice(wi, 1); }
  }
  /** a sala da casa (para reagir) */
  private grid(x: number, row: number) { const s = this.b.grid[row]?.[x]; return s ? this.sweets.get(s.id) : undefined; }
  private updateFalling(dt: number) {
    for (let i = this.falling.length - 1; i >= 0; i--) {
      const K = this.falling[i];
      K.t += dt;
      if (K.t < 0) continue;
      const u = Math.min(1, K.t / 0.6);
      K.g.visible = u < 1;
      K.g.position.copy(K.to).add(new V3((1 - u) * 2.2, (1 - u) * 6.5, 0));
      K.g.rotation.z = Math.atan2(2.2, 6.5);
      K.g.children[0].rotation.y += dt * 12;
      if (Math.random() < dt * 30) this.fx.sparkle(K.g.position.clone(), new THREE.Color(3, 2.5, 1.0), 1, 0.15);
      if (u >= 1) {
        this.fx.sparkle(K.to.clone().setY(0.5), new THREE.Color(3.2, 2.7, 1.2), 14, 0.6);
        this.fx.ring(K.to.clone().setY(0.05), 0xffe070, 1.4, 0.5, 0.5);
        this.sfx('star_land', K.x, 0.9);
        K.g.removeFromParent(); this.falling.splice(i, 1);
      }
    }
  }
  private updateRocks(dt: number) {
    for (let i = this.rocks.length - 1; i >= 0; i--) {
      const K = this.rocks[i];
      K.t += dt;
      if (K.t < -0.6) continue;
      // poeirinha caindo do teto antes da pedra
      if (K.t < 0) { if (Math.random() < dt * 14) this.fx.bits(K.to.clone().setY(4.5), [0xc8a88a, 0xa8642a], 1, 0.1, 0.025); continue; }
      const u = Math.min(1, K.t / 0.45);
      K.g.visible = u < 1;
      K.g.position.copy(K.to).setY(K.to.y + (1 - u * u) * 5.5);
      K.g.rotation.x += dt * 5; K.g.rotation.z += dt * 3;
      if (u >= 1) { K.g.removeFromParent(); this.rocks.splice(i, 1); }
    }
  }
  private updateVolcano(dt: number) {
    for (const w of this.warns) { w.t += dt; const k = 0.5 + Math.sin(w.t * 14) * 0.5; w.mat.opacity = 0.45 + k * 0.5; w.mesh.scale.setScalar(0.85 + k * 0.15); }
    for (let i = this.blobs.length - 1; i >= 0; i--) {
      const B = this.blobs[i];
      B.t += dt;
      if (B.t < 0) continue;
      const u = Math.min(1, B.t / B.dur);
      B.g.visible = u < 1;
      B.g.position.lerpVectors(B.from, B.to, u);
      B.g.position.y += Math.sin(u * Math.PI) * 6 * (1 - u * 0.3);
      B.g.rotation.x += dt * 6;
      if (Math.random() < 0.5) this.fx.trail(B.g.position, 0xffa040, 0.05);
      if (u >= 1) { B.g.removeFromParent(); this.blobs.splice(i, 1); }
    }
    // poças de caramelo (seguem a lista da simulação)
    const live = new Set<string>();
    for (const g of this.b.goo) {
      const key = g.row + ',' + g.x + ',' + g.until.toFixed(2);
      live.add(key);
      if (!this.goos.has(key)) { const m = buildGoo(); m.root.position.set(colX(g.x), 0, rowZ(g.row)); m.root.rotation.y = R(0, 6); m.root.scale.setScalar(0.01); this.root.add(m.root); this.goos.set(key, { root: m.root, mat: m.mat, until: g.until }); }
    }
    for (const [key, G] of this.goos) {
      const left = G.until - this.b.time;
      if (!live.has(key) || left <= 0) { G.root.removeFromParent(); this.goos.delete(key); continue; }
      G.root.scale.setScalar(damp(G.root.scale.x, 1, 8, dt));
      G.mat.opacity = Math.min(1, left / 1.5);
    }
    this.updateChuvas(dt);
  }
  private chuvaPower() {
    const m = buildChuvaPower();
    this.root.add(m.root); this.root.add(m.drops);
    this.chuvas.push({ m, t: 0, drops: Array.from({ length: 160 }, () => new V3(R(-4.6, 4.6), R(0, 4), R(-2.6, 2.6))) });
    this.sfx('chuva_power', 4);
  }
  private updateChuvas(dt: number) {
    const d = new THREE.Object3D();
    for (let i = this.chuvas.length - 1; i >= 0; i--) {
      const C = this.chuvas[i];
      C.t += dt;
      const t = C.t;
      // a nuvem rosa entra, chove groselha e vai embora sorrindo
      const inK = Math.min(1, t / 0.7), outK = t > 3.2 ? (t - 3.2) / 0.8 : 0;
      C.m.root.position.set(lerp(-9, 0.4, easeInOut(inK)) + outK * 10, 4.2, -0.6);
      C.m.root.scale.setScalar(0.85 + Math.sin(t * 3) * 0.03);
      faceTick(C.m.face, dt, { happy: 1, lookY: -0.5 });
      const raining = t > 0.6 && t < 3.6;
      C.drops.forEach((p, k) => {
        p.y -= dt * 7;
        if (p.y < 0) { p.y = 4; if (raining && Math.random() < 0.25) this.fx.ring(new V3(p.x, 0.03, p.z), 0xe8306a, 0.35, 0.3, 0.5); }
        d.position.set(p.x, p.y, p.z); d.scale.setScalar(raining ? 1 : 0.001); d.updateMatrix(); C.m.drops.setMatrixAt(k, d.matrix);
      });
      C.m.drops.instanceMatrix.needsUpdate = true;
      if (t >= 1 && t - dt < 1) { for (const act of this.ants.values()) { this.fx.icon(TEX.sweat, act.m.root.position.clone().add(new V3(0, 0.7, 0.1)), 0.16, 0.9, 0.5); act.sq.v += 6; } this.stage.kick(0.3); }
      if (t > 4.1) { C.m.root.removeFromParent(); C.m.drops.removeFromParent(); this.chuvas.splice(i, 1); }
    }
  }

  // ───────── Mundo 5 ─────────
  /** a parede de nevasca que varre o tabuleiro da direita para a esquerda */
  private buildBlizzard() {
    const g = new THREE.Group(); g.visible = false; this.root.add(g);
    const N = 220;
    const flakes = new THREE.InstancedMesh(SPH(0.035, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.45, 1.55), transparent: true, opacity: 0.95, depthWrite: false }), N);
    flakes.frustumCulled = false; flakes.castShadow = false; g.add(flakes);
    const pts = Array.from({ length: N }, () => new V3(R(-0.7, 0.9), R(0, 2.6), R(-2.8, 2.8)));
    const glows: THREE.Sprite[] = [];
    for (let i = 0; i < 9; i++) { const sp = sprite(TEX.glow, new THREE.Color(1.1, 1.2, 1.35), 2.2, 0.55, false); sp.position.set(R(-0.2, 0.4), R(0.4, 1.6), -2.4 + i * 0.6); sp.scale.set(2.2, 2.6, 1); g.add(sp); glows.push(sp); }
    this.bliz = { g, flakes, pts, glows, on: 0 };
  }
  private updateBlizzard(dt: number) {
    const B = this.bliz!, b = this.b;
    const active = b.blizX >= 0;
    B.g.visible = active;
    // aviso: flocos começam a cair na beira direita uns segundos antes
    const warn = !active && b.time >= b.sunUntil && b.blizT > STATS.blizzard.every - 3;
    if (warn && Math.random() < dt * 14) this.fx.puff(this.wpos(R(8.4, 9.6), R(-0.2, 4.2), R(0.4, 1.8)), 0xffffff, 1, 0.35);
    if (!active) return;
    B.g.position.x = colX(b.blizX) + 0.3;
    const d = new THREE.Object3D();
    B.pts.forEach((p, i) => {
      p.y -= dt * (1.2 + (i % 5) * 0.3); p.x += Math.sin(this.time * 3 + i) * dt * 1.4; p.z += Math.cos(this.time * 2 + i * 0.7) * dt * 0.6;
      if (p.y < 0) { p.y = 2.6; p.x = R(-0.7, 0.9); }
      d.position.copy(p); d.scale.setScalar(0.7 + (i % 4) * 0.3); d.updateMatrix(); B.flakes.setMatrixAt(i, d.matrix);
    });
    B.flakes.instanceMatrix.needsUpdate = true;
    B.glows.forEach((sp, i) => { sp.material.opacity = 0.4 + Math.sin(this.time * 4 + i) * 0.12; sp.material.rotation += dt * (i % 2 ? 1 : -1); });
    if (Math.random() < dt * 20) this.fx.puff(this.wpos(b.blizX + R(-0.2, 0.6), R(-0.3, 4.3), 0.15), 0xffffff, 1, 0.5);
  }
  /** a bola de sorvete da casquinha cai na cabeça do ladrão */
  private scoopDrop(s: SweetE, a: AntE) {
    const from = this.wpos(s.x, s.z, 1.3 + s.hits * 0.25), to = this.wpos(a.x, a.z, 0.45);
    const ball = buildScoopBall(s.hits);
    ball.scale.setScalar(1.3);
    this.fx.custom(ball, 0.5, (_p, _dt, u) => {
      const k = Math.min(1, u / 0.7);
      ball.position.lerpVectors(from, to, k); ball.position.y += Math.sin(k * Math.PI) * 0.6;
      ball.rotation.z += 0.3;
      if (u >= 0.7) { ball.scale.set(1.3 + (u - 0.7) * 4, Math.max(0.2, 1.3 - (u - 0.7) * 4), 1.3 + (u - 0.7) * 4); }
    });
    window.setTimeout(() => { this.fx.bits(to, [0xffb8d0, 0xfff0d8, 0xffffff], 10, 1.4, 0.04); this.fx.puff(to, 0xffffff, 3, 0.4); this.fx.icon(TEX.dizzy, to.clone().add(new V3(0, 0.4, 0)), 0.2, 0.8, 0.3); }, 360);
    this.sfx('scoop_drop', s.x, 0.8);
    this.sweets.get(s.id)?.onAttack();
  }
  /** o sopro gelado do Barão: um rastro de cristais até o doce */
  private icyBreath(from: THREE.Vector3, to: THREE.Vector3, color = new THREE.Color(0.9, 1.3, 1.8)) {
    for (let i = 0; i < 10; i++) {
      const sp = sprite(TEX.glow, color, 0.35, 0.8, false);
      const delay = i * 0.04;
      this.fx.custom(sp, 0.9, (_p, _dt, u) => {
        const k = clamp((u * 0.9 - delay) / 0.5, 0, 1);
        sp.position.lerpVectors(from, to, k).add(new V3(Math.sin(i * 3 + u * 9) * 0.1, Math.cos(i * 2 + u * 7) * 0.1, 0));
        sp.material.opacity = k > 0 && k < 1 ? 0.8 : k >= 1 ? Math.max(0, 0.8 - (u - 0.6) * 3) : 0;
        sp.scale.setScalar(0.25 + k * 0.3);
      });
    }
  }
  private solPower() {
    const m = buildSolPower();
    this.root.add(m.root);
    this.sols.push({ m, t: 0 });
    this.sfx('sol_power', 4);
  }
  private updateSols(dt: number) {
    for (let i = this.sols.length - 1; i >= 0; i--) {
      const L = this.sols[i];
      L.t += dt;
      const t = L.t;
      // o sol nasce de óculos escuros, gira os raios, brilha forte e o gelo derrete
      const up = easeInOut(clamp(t / 0.9, 0, 1));
      L.m.root.position.set(0.5, lerp(-2.5, 2.5, up), -4.2);
      L.m.root.lookAt(this.stage.camera.position.clone().sub(this.root.getWorldPosition(new V3())));
      L.m.rays.rotation.z += dt * 1.2;
      const fade = t > 2.4 ? Math.max(0, 1 - (t - 2.4) / 0.8) : 1;
      (L.m.disc.material as THREE.MeshBasicMaterial).opacity = fade;
      (L.m.rays.children[0] as THREE.Mesh | undefined) && ((((L.m.rays.children[0] as THREE.Mesh).material) as THREE.MeshBasicMaterial).opacity = 0.85 * fade);
      L.m.glow.material.opacity = (0.7 + Math.sin(t * 8) * 0.1) * fade;
      L.m.root.scale.setScalar(1 + bumpS(t, 0.9, 0.5) * 0.18);
      if (t >= 0.9 && t - dt < 0.9) {
        this.fx.flash(new V3(0, 1, 0), new THREE.Color(3, 2.4, 1.2), 10);
        for (const act of this.ants.values()) { this.fx.icon(TEX.sweat, act.m.root.position.clone().add(new V3(0, 0.7, 0.1)), 0.16, 0.9, 0.5); act.sq.v += 8; }
        for (let r = 0; r < 5; r++) for (let k = 0; k < 4; k++) this.fx.puff(this.wpos(R(0, 9), r, 0.1), 0xffffff, 1, 0.5);
        this.stage.kick(0.5);
      }
      if (t > 3.3) { L.m.root.removeFromParent(); this.sols.splice(i, 1); }
    }
  }

  /** respingo de chocolate (anel + gotinhas) */
  private splash(p: THREE.Vector3, size = 1) {
    this.fx.ring(p.clone().setY(Math.max(-0.06, p.y)), 0x8a5030, 1.2 * size + 0.6, 0.55, 0.55);
    this.fx.bits(p.clone().add(new V3(0, 0.1, 0)), [0x6a361c, 0x8a4a28, 0x4a2414], Math.round(8 * size + 4), 1.4 + size * 0.4, 0.04, MAT.choc);
  }

  // ───────────────────────── Mundo 3: Colher de Pau ─────────────────────────
  private spoonSlam() {
    const m = buildWoodSpoon();
    // a colher fica pendurada num pivô alto à direita e desce girando até o meio da barra
    const pivot = new THREE.Group();
    const K = 1.12;
    m.root.scale.setScalar(K);
    m.root.position.y = -5.5 * K;
    m.root.rotation.y = Math.PI / 2;
    pivot.add(m.root);
    pivot.position.set(colX(8.6), 4.2, rowZ(2) + 0.3);
    this.root.add(pivot);
    this.spoons.push({ m: { ...m, root: pivot }, t: 0, hit: false });
    this.sfx('whoosh', 4, 0.8, 0.7);
  }
  private updateSpoons(dt: number) {
    for (let i = this.spoons.length - 1; i >= 0; i--) {
      const S = this.spoons[i];
      S.t += dt;
      const t = S.t, o = S.m.root;
      // entra levantada (apontando para cima), toma impulso, desce de uma vez, quica e sai
      const UP = 2.7, BACK = 3.0, HIT = -0.85;
      let ang: number;
      if (t < 0.4) ang = lerp(UP - 0.8, BACK, easeInOut(t / 0.4));
      else if (t < 0.58) ang = lerp(BACK, HIT, Math.pow((t - 0.4) / 0.18, 2));
      else if (t < 1.3) ang = HIT + Math.abs(Math.sin((t - 0.58) * 14)) * 0.12 * (1 - (t - 0.58) / 0.72);
      else ang = lerp(HIT, UP + 0.4, easeInOut(clamp((t - 1.3) / 0.55, 0, 1)));
      o.rotation.set(0, 0, ang);
      const fade = t < 0.2 ? t / 0.2 : t > 1.6 ? Math.max(0.001, 1 - (t - 1.6) / 0.25) : 1;
      o.scale.setScalar(fade);
      if (t >= 0.58 && !S.hit) {
        S.hit = true;
        const p = new V3(colX(4), 0.05, rowZ(2));
        this.fx.ring(p, 0xffe0b0, 6.5, 0.9, 0.7); this.fx.ring(p, 0x8a5030, 4.5, 0.7, 0.5);
        this.fx.flash(p.clone().setY(0.4), new THREE.Color(2.6, 2.0, 1.4), 4);
        this.fx.puff(p, 0xfff0d8, 14, 1.2); this.fx.sparkle(p.clone().setY(0.6), undefined, 16, 2.5);
        for (let r = 0; r < 5; r++) { this.fx.choc(new V3(colX(R(1, 8)), 0.3, rowZ(r)), 6); if (this.b.isLiquid(r)) this.splash(new V3(colX(R(2, 7)), -0.05, rowZ(r)), 1); }
        for (const act of this.ants.values()) if (act.a.state !== 'fly' && act.a.state !== 'dead') { act.sq.v += 10; this.fx.icon(TEX.dizzy, act.m.root.position.clone().add(new V3(0, 0.7, 0)), 0.22, 1.2, 0.3); }
        this.sfx('spoon_slam', 4); this.stage.kick(1.3);
      }
      if (t > 1.95) { o.removeFromParent(); this.spoons.splice(i, 1); }
    }
  }
  private updateBalls(dt: number) {
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const B = this.balls[i];
      B.t += dt;
      const u = clamp(B.t / B.dur, 0, 1);
      B.g.position.lerpVectors(B.from, B.to, u);
      B.g.position.y += Math.sin(u * Math.PI) * (1.2 + B.from.distanceTo(B.to) * 0.12);
      B.g.rotation.z += dt * 10;
      if (Math.random() < 0.7) this.fx.trail(B.g.position, 0xe8d8c8, 0.04);
      if (u >= 1 && !B.done) {
        B.done = true;
        this.fx.choc(B.to, 12); this.fx.puff(B.to, 0xffffff, 5, 0.5); this.fx.sparkle(B.to, undefined, 4, 0.3);
        this.sfx('cannon_hit', (B.to.x + 4), 0.9); this.stage.kick(0.3);
        B.g.removeFromParent(); this.balls.splice(i, 1);
      }
    }
  }
  /** a poça de doce de leite na frente de cada pote */
  private updatePuddles(dt: number) {
    const live = new Set<number>();
    const len = STATS.doceDeLeite.len + (this.b.tier('doceDeLeite') >= 1 ? 1 : 0);
    for (const s of this.b.sweets) {
      if (s.type !== 'doceDeLeite' || s.state === 'gone') continue;
      live.add(s.id);
      let P = this.puddles.get(s.id);
      if (!P) { const g = buildPuddle(len); this.root.add(g); P = { g, len, grow: 0 }; this.puddles.set(s.id, P); }
      const on = s.state === 'idle';
      P.grow = damp(P.grow, on ? 1 : 0, on ? 1.6 : 6, dt);
      P.g.visible = P.grow > 0.02;
      P.g.position.set(colX(s.col), this.b.isLiquid(s.row) ? -0.07 : 0.005, rowZ(s.row));
      P.g.scale.set(Math.max(0.01, P.grow), 1, 0.6 + P.grow * 0.4);
      // formiga grudada: a poça treme
      if (P.grow > 0.9 && this.b.ants.some((a) => a.row === s.row && a.sticky > 0)) P.g.scale.y = 1 + Math.sin(this.time * 20) * 0.3;
    }
    for (const [id, P] of this.puddles) if (!live.has(id)) { P.g.removeFromParent(); this.puddles.delete(id); }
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

  // ───────────────────────── Mundo 2: trilhas que fazem curva ─────────────────────────
  /** um caminho de confeitos de açúcar com uma seta, da casa (row,col) até a faixa nova */
  private addTurn(t: Turn) {
    const g = new THREE.Group();
    const z0 = rowZ(t.row), z1 = rowZ(t.to), x0 = colX(t.col) + 0.5, x1 = colX(t.col) - 0.62;
    const curve = new THREE.CubicBezierCurve3(new V3(x0, 0.05, z0), new V3(x0 - 0.5, 0.05, z0), new V3(x1 + 0.35, 0.05, z1 + (z0 - z1) * 0.15), new V3(x1, 0.05, z1));
    const N = 11;
    const pts = curve.getSpacedPoints(N + 1).slice(0, N);
    const dots = new THREE.InstancedMesh(cached('turnDot', () => new THREE.SphereGeometry(0.055, 12, 8)), glossy(0xffffff, 0.2, 1, { emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.12 }), N);
    const cols = [0xff6f9a, 0xfff4f8, 0xffd84d, 0xfff4f8, 0x8fd8ff, 0xfff4f8];
    const base: number[] = [];
    const c = new THREE.Color();
    pts.forEach((_, i) => { dots.setColorAt(i, c.set(cols[i % cols.length])); base.push(lerp(0.7, 1.15, i / N)); });
    dots.castShadow = true;
    g.add(dots);
    // seta de bala: triângulo arredondado na ponta, apontando para a faixa nova
    const tip = curve.getPoint(1), tan = curve.getTangent(1);
    const arrow = new THREE.Group();
    const sh = new THREE.Shape(); sh.moveTo(0.22, 0); sh.quadraticCurveTo(0.05, 0.13, -0.12, 0.2); sh.quadraticCurveTo(-0.06, 0, -0.12, -0.2); sh.quadraticCurveTo(0.05, -0.13, 0.22, 0);
    add(arrow, cached('turnArrow', () => { const ge = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }); ge.rotateX(-Math.PI / 2); return ge; }), glossy(0xff5a8a, 0.2, 1, { emissive: new THREE.Color(0xff2a6a), emissiveIntensity: 0.25 }), [0, 0, 0]);
    add(arrow, cached('turnArrowW', () => new THREE.SphereGeometry(0.035, 8, 6)), M2.shine(), [0.02, 0.07, -0.05], { cast: false });
    arrow.position.copy(tip).add(new V3(0, 0, 0)); arrow.rotation.y = Math.atan2(-tan.z, tan.x);
    g.add(arrow);
    // brilho suave por baixo (lê bem na madeira)
    const glow = new THREE.Mesh(cached('turnGlow', () => new THREE.PlaneGeometry(1, 1)), new THREE.MeshBasicMaterial({ map: TEX.glow, color: new THREE.Color(1, 0.55, 0.75), transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.rotation.x = -Math.PI / 2; glow.position.set((x0 + x1) / 2, 0.02, (z0 + z1) / 2); glow.scale.set(1.6, Math.abs(z1 - z0) + 0.9, 1);
    g.add(glow);
    this.root.add(g);
    this.turnMarks.push({ g, dots, pts, base });
  }

  // ───────────────────────── Mundo 2: espátula ─────────────────────────
  private spatula(s: SweetE, fromRow: number, fromCol: number) {
    const a = this.sweets.get(s.id);
    if (!a) return;
    a.picked = false;
    const sp = buildSpatula();
    sp.root.scale.setScalar(2.1);
    this.root.add(sp.root);
    const from = this.wpos(fromCol, fromRow, 0), to = this.wpos(s.col, s.row, 0);
    a.override = from.clone();
    this.spats.push({ a, spat: sp.root, blade: sp.blade, from, to, t: 0, landed: false });
    this.fx.sparkle(from.clone().add(new V3(0, 0.4, 0)), new THREE.Color(2.6, 2.8, 3), 4, 0.3);
  }
  private updateSpatulas(dt: number) {
    for (let i = this.spats.length - 1; i >= 0; i--) {
      const S = this.spats[i];
      S.t += dt;
      const t = S.t, sp = S.spat;
      const P = new V3();
      // 0–.22 desce e escorrega por baixo · .22–.38 levanta · .38–.78 viaja em arco · .78–.95 inclina e solta · depois sobe e some
      let blade = new V3(), tilt = 0, sweetOn = true;
      if (t < 0.22) { const u = easeInOut(t / 0.22); blade.copy(S.from).add(new V3(lerp(-0.9, -0.05, u), lerp(0.9, 0.04, u), 0)); tilt = lerp(-0.5, -0.12, u); P.copy(S.from); }
      else if (t < 0.38) { const u = easeInOut((t - 0.22) / 0.16); blade.copy(S.from).add(new V3(-0.05, lerp(0.04, 0.55, u), 0)); tilt = lerp(-0.12, 0.05, u); }
      else if (t < 0.78) { const u = easeInOut((t - 0.38) / 0.4); blade.lerpVectors(S.from, S.to, u).add(new V3(-0.05, 0.55 + Math.sin(u * Math.PI) * 0.6, 0)); tilt = 0.05 + Math.sin(u * Math.PI * 2) * 0.06; }
      else if (t < 0.95) { const u = (t - 0.78) / 0.17; blade.copy(S.to).add(new V3(-0.05 - u * 0.2, 0.55 - u * 0.15, 0)); tilt = lerp(0.05, 0.6, u); sweetOn = u < 0.35; }
      else { const u = clamp((t - 0.95) / 0.35, 0, 1); blade.copy(S.to).add(new V3(-0.25 - u * 0.5, 0.4 + u * 1.2, 0)); tilt = 0.6; sweetOn = false; sp.scale.setScalar(2.1 * (1 - u * u) + 0.001); }
      sp.position.copy(blade); sp.rotation.set(0, Math.PI / 2, tilt);
      if (sweetOn && t >= 0.22) S.a.override = blade.clone().add(new V3(0.05, 0.02, 0));
      else if (!sweetOn) {
        // pulinho até a casa nova
        const u = clamp((t - 0.84) / 0.3, 0, 1);
        const top = S.to.clone().add(new V3(-0.1, 0.4, 0));
        S.a.override = top.lerp(S.to, u); S.a.override.y = 0.4 * (1 - u) + Math.sin(u * Math.PI) * 0.35;
        if (u >= 1 && !S.landed) { S.landed = true; S.a.sq.x = 0.6; this.fx.puff(S.to.clone().add(new V3(0, 0.1, 0)), 0xffffff, 5, 0.45); this.fx.sparkle(S.to.clone().add(new V3(0, 0.4, 0)), undefined, 4, 0.3); this.sfx('sweet_land', S.a.s.x, 0.6); }
      }
      if (S.landed && t > 1.3) { S.a.override = null; sp.removeFromParent(); this.spats.splice(i, 1); }
    }
  }

  /** prévia da espátula: um fantasminha do doce na casa de destino (null esconde) */
  previewMove(fromRow: number, fromCol: number, toRow: number, toCol: number | null) {
    const reset = toCol == null && fromRow === 0 && fromCol === 0 && toRow === 0;
    const s = reset ? null : this.b.grid[fromRow]?.[fromCol] ?? null;
    // o doce de origem fica levantadinho
    const want = s ? s.id : -1;
    if (want !== this.pickedId) { const old = this.sweets.get(this.pickedId); if (old) old.picked = false; this.pickedId = want; }
    const src = this.sweets.get(want); if (src) src.picked = true;
    if (!s || toCol == null) { if (this.ghost) this.ghost.g.visible = false; return; }
    if (!this.ghost || this.ghost.type !== s.type) {
      this.ghost?.g.removeFromParent();
      const m = buildSweet(s.type);
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
      m.root.traverse((o) => { const mm = o as THREE.Mesh; if (mm.isMesh) { mm.material = mat; mm.castShadow = false; } else if ((o as THREE.Sprite).isSprite) o.visible = false; });
      this.root.add(m.root);
      this.ghost = { g: m.root, type: s.type, mat };
    }
    const ok = this.b.canMove(fromRow, fromCol, toRow, toCol);
    this.ghost.mat.color.set(ok === 'wed' ? 0xffd36b : ok === 'ok' ? 0xd8fff0 : 0xff8fa8);
    this.ghost.g.visible = true;
    this.ghost.g.position.copy(this.wpos(toCol, toRow, 0));
    this.ghost.g.rotation.y = this.stage.portrait ? -1.15 : 0.5;
  }

  // ───────────────────────── Mundo 2: Tamanduá ─────────────────────────
  private tamandua(row: number) {
    const m = buildTamandua();
    m.root.scale.setScalar(1.65);
    this.root.add(m.root);
    const tongue = new THREE.InstancedMesh(cached('tongueS', () => new THREE.SphereGeometry(0.075, 10, 8)), M2.tongue(), TONGUE_N);
    tongue.count = 0; tongue.castShadow = true; tongue.frustumCulled = false;
    this.root.add(tongue);
    const tip = add(this.root, SPH(0.12, 16, 12), M2.tongue(), [0, 0, 0]);
    tip.visible = false;
    this.tams.push({ row, t: 0, m, tongue, tip, flung: new Set(), licked: false });
    this.sfx('tamandua_call', 0);
  }
  private updateTamanduas(dt: number) {
    for (let i = this.tams.length - 1; i >= 0; i--) {
      const T = this.tams[i];
      T.t += dt;
      const t = T.t, m = T.m;
      const z = rowZ(T.row);
      // por cima do bolo nas faixas do meio; nas pontas pode chegar mais baixo
      const hy = Math.abs(z) >= 1.9 ? 1.25 : 3.0;
      const peek = t < 0.32 ? outBack(t / 0.32) : t > 1.55 ? 1 - easeInOut(clamp((t - 1.55) / 0.4, 0, 1)) : 1;
      m.root.position.set(lerp(-12, -6.45, peek), lerp(hy - 1.6, hy, peek), z + 0.4);
      const look = Math.atan2(hy - 0.1, 2.6);
      m.root.rotation.set(0, 0.12, -look * 0.72);
      m.head.rotation.z = t < 0.32 ? Math.sin(t * 30) * 0.06 : t > 1.15 ? Math.sin(t * 14) * 0.05 : 0;
      m.ears.forEach((e, k) => { e.rotation.z = Math.sin(t * 9 + k) * 0.25 + (t < 0.35 ? 0.4 : 0); });
      const happy = t > 1.12;
      m.face.eyes.scale.y = happy ? 0.15 : 1;
      // língua: sai varrendo a faixa e volta
      const out = t < 0.32 ? 0 : t < 0.74 ? easeInOut((t - 0.32) / 0.42) : t < 1.12 ? 1 - easeInOut((t - 0.74) / 0.38) : 0;
      if (t >= 0.32 && !T.licked) { T.licked = true; this.sfx('tamandua_lick', 0); }
      m.root.updateMatrixWorld(true);
      const mouth = m.mouth.getWorldPosition(new V3()).sub(this.root.getWorldPosition(new V3()));
      const tipX = lerp(mouth.x + 0.1, 4.85, out);
      const end = new V3(tipX, 0.1, z);
      const len = Math.max(0, tipX - mouth.x);
      if (out > 0.002) {
        const ctrl = new V3(Math.min(mouth.x + 0.6, tipX), 0.15, z);
        const curve = new THREE.QuadraticBezierCurve3(mouth, ctrl, end);
        const n = Math.min(TONGUE_N, Math.max(2, Math.floor((len + mouth.y) / 0.045)));
        const d = new THREE.Object3D();
        for (let k = 0; k < n; k++) { const u = k / (n - 1); curve.getPoint(u, d.position); d.position.y += Math.sin(u * 20 - t * 30) * 0.012 * u; const s = lerp(1.15, 0.85, u) * (1 + Math.sin(u * 40 - t * 25) * 0.04); d.scale.set(s, s * 0.75, s); d.updateMatrix(); T.tongue.setMatrixAt(k, d.matrix); }
        T.tongue.count = n; T.tongue.instanceMatrix.needsUpdate = true;
        T.tip.visible = true; T.tip.position.copy(end); T.tip.scale.set(1.2, 0.75, 1.3);
        if (Math.random() < dt * 30) this.fx.sparkle(end.clone().add(new V3(0, 0.1, 0)), new THREE.Color(3, 2, 2.4), 1, 0.15);
        // as formigas que a ponta alcança saem voando
        for (const [id, act] of this.ants) {
          if (T.flung.has(id) || act.a.kind === 'lagarta' || act.a.kind === 'sargento') continue;
          if (Math.abs(act.a.row - T.row) > 0.01 && Math.abs(act.a.z - T.row) > 0.5) continue;
          if (colX(act.a.x) <= tipX + 0.1) { T.flung.add(id); act.fling(out > 0.98 ? 1 : (t < 0.74 ? 1 : -1)); this.fx.puff(act.m.root.position.clone().add(new V3(0, 0.2, 0)), 0xffc8d8, 2, 0.35); }
        }
      } else { T.tongue.count = 0; T.tip.visible = false; }
      if (t > 2.0) { m.root.removeFromParent(); T.tongue.removeFromParent(); T.tip.removeFromParent(); this.tams.splice(i, 1); }
    }
  }

  // ───────────────────────── Mundo 2: rastros ─────────────────────────
  private updateTrails(dt: number) {
    const b = this.b;
    // cheiro da batedora: faixa rosada brilhante
    for (let r = 0; r < 5; r++) {
      const left = b.trailUntil[r] - b.time;
      const want = left > 0 ? clamp(left / 1.5, 0, 1) : 0;
      let m = this.scent[r];
      if (!m && want > 0) {
        const tex = TEX2.scent();
        m = add(this.root, cached('scentG', () => new THREE.PlaneGeometry(9.6, 0.42)), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.2, 0.8, 1.1), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), [0.35, 0.03, rowZ(r) + 0.18], { r: [-Math.PI / 2, 0, 0], cast: false, recv: false });
        this.scent[r] = m;
      }
      if (!m) continue;
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.opacity = damp(mat.opacity, want * 0.7, 5, dt);
      m.visible = mat.opacity > 0.01;
      if (m.visible && Math.random() < dt * 5 * want) this.fx.sparkle(this.wpos(R(0, 8.8), r + 0.18, 0.08), new THREE.Color(3, 1.5, 2.3), 1, 0.08);
    }
    const tex = this.scent.find((x) => x)?.material as THREE.MeshBasicMaterial | undefined;
    if (tex?.map) tex.map.offset.x -= dt * 0.12;
    // farelo do brigadeiro de paçoca
    const live = new Set<number>();
    for (const c of b.crumbs) {
      live.add(c.id);
      let v = this.crumbVis.get(c.id);
      if (!v) {
        const im = new THREE.InstancedMesh(crumbGeo(), M2.crumb(), CRUMB_N);
        im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false;
        const offs = new Float32Array(CRUMB_N * 5);
        for (let k = 0; k < CRUMB_N; k++) { offs[k * 5] = R(-0.06, 0.06); offs[k * 5 + 1] = R(-0.3, 0.3) * R(0.3, 1); offs[k * 5 + 2] = R(0.025, 0.055); offs[k * 5 + 3] = R(0, 6.28); offs[k * 5 + 4] = R(0, 1); }
        im.setColorAt(0, new THREE.Color());
        for (let k = 0; k < CRUMB_N; k++) im.setColorAt(k, new THREE.Color([0xffffff, 0xd8b088, 0xfff0d0][k % 3]));
        this.root.add(im);
        v = { im, offs };
        this.crumbVis.set(c.id, v);
      }
      const x0 = colX(c.x0), x1 = colX(c.x1), len = Math.max(0, x1 - x0);
      const n = Math.min(CRUMB_N, Math.floor(len * 15));
      const fade = clamp((c.until - b.time) / 1.2, 0, 1);
      const d = new THREE.Object3D();
      for (let k = 0; k < n; k++) {
        const o = v.offs;
        d.position.set(x0 + (k / 15) + o[k * 5], 0.02, rowZ(c.row) + o[k * 5 + 1]);
        d.rotation.set(o[k * 5 + 3], o[k * 5 + 3] * 2, 0);
        // os mais novos acabaram de cair (crescem); todos encolhem quando o farelo vai sumindo
        const grow = clamp((len - k / 15) * 3, 0, 1);
        const sc = o[k * 5 + 2] * grow * clamp(fade * 1.4 - o[k * 5 + 4] * 0.4, 0, 1);
        d.scale.set(sc, sc * 0.7, sc);
        d.updateMatrix(); v.im.setMatrixAt(k, d.matrix);
      }
      v.im.count = n; v.im.instanceMatrix.needsUpdate = true;
    }
    for (const [id, v] of this.crumbVis) if (!live.has(id)) { v.im.removeFromParent(); v.im.dispose(); this.crumbVis.delete(id); }
    // confeitos das curvas: uma onda de brilho correndo na direção da curva
    for (const T of this.turnMarks) {
      const d = new THREE.Object3D();
      T.pts.forEach((p, k) => { const w = Math.max(0, Math.sin(this.time * 4 - k * 0.7)); d.position.copy(p).add(new V3(0, w * 0.05, 0)); d.scale.setScalar(T.base[k] * (1 + w * 0.35)); d.updateMatrix(); T.dots.setMatrixAt(k, d.matrix); });
      T.dots.instanceMatrix.needsUpdate = true;
      const arrow = T.g.children[1];
      arrow.scale.setScalar(1 + Math.max(0, Math.sin(this.time * 4 - T.pts.length * 0.7)) * 0.25);
    }
  }

  private updatePop(sh: ShotE, g: THREE.Group, dt: number) {
    const u = clamp((sh.t ?? 0) / (sh.dur ?? 1), 0, 1);
    const x0 = sh.x0 ?? sh.x, tx = sh.tx ?? sh.x;
    const H = 1.0 + Math.abs(tx - x0) * 0.12;
    g.position.set(colX(lerp(x0, tx, u)), lerp(0.75, 0.15, u) + Math.sin(u * Math.PI) * H, rowZ(sh.row));
    g.rotation.x += dt * 9; g.rotation.z += dt * 13;
    g.scale.setScalar(1 + Math.sin(u * Math.PI) * 0.25);
    if (Math.random() < 0.6) this.fx.trail(g.position, sh.kind === 'star' ? [0xffe060, 0xfff4b0][Math.floor(R(0, 2))] : [0xfff4dc, 0xffd36b, 0xffffff][Math.floor(R(0, 3))], 0.025);
  }

  /** tempo de jogo e um quadro de animação */
  update(dt: number, simDt: number) {
    this.time += dt;
    const b = this.b;
    this.updateAreas();
    const facing = this.stage.portrait ? -1.15 : 0.5;
    const live0 = (a: { state: string }) => a.state !== 'dead' && a.state !== 'dig' && a.state !== 'gone';
    const ctx: Ctx = {
      time: this.time, facing, fx: this.fx,
      nearAnt: (s) => (b.ants.some((a) => a.row === s.row && a.x > s.x && a.x - s.x < 3.5 && live0(a)) ? 1 : 0),
      closest: (s) => { let d = Infinity; for (const a of b.ants) if (a.row === s.row && a.x > s.x - 0.2 && live0(a)) d = Math.min(d, a.x - s.x); return d; },
      sfx: (id, x, vol = 1) => { if (id === 'cricket_chirp') { if (this.chirpCd > 0) return; this.chirpCd = 2.5; } this.sfx(id as SfxId, x, vol); },
      liquid: (r) => b.isLiquid(r),
      dark: b.level.night ? (a) => (b.visible(a) ? 0 : 1) : undefined,
      air: (s) => b.ants.some((a) => a.row === s.row && a.state === 'fly' && a.x > s.x),
    };
    if (this.chirpCd > 0) this.chirpCd -= dt;
    // doces: sincroniza
    const live = new Set<number>();
    for (const s of b.sweets) {
      live.add(s.id);
      if (!this.sweets.has(s.id)) this.addSweet(s);
    }
    for (const [id, a] of this.sweets) {
      if (!live.has(id) || a.s.state === 'gone') {
        if (a.s.type === 'beijinho' || a.s.type === 'brigadeiro' || a.s.type === 'pacoca' || a.s.type === 'brigPacoca') { this.fx.sparkle(a.m.root.position.clone().add(new V3(0, 0.4, 0)), undefined, 4, 0.3); }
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
      const flying = act.flingT >= 0 && act.flingT < 0.85;
      if ((!liveA.has(id) || act.a.state === 'gone') && !flying) {
        if (act.a.state === 'dead' || act.a.hp <= 0 || act.flingT >= 0) {
          const p = act.m.root.position.clone(); p.y = Math.max(0.25, p.y);
          const boss = act.a.kind === 'sargento' || act.a.kind === 'lagarta' || act.a.kind === 'besourao' || act.a.kind === 'aranha' || act.a.kind === 'barao' || act.a.kind === 'escorpiao' || act.a.kind === 'centopeia' || act.a.kind === 'rainha';
          this.fx.puff(p, 0xffffff, 6, boss ? 1.5 : 0.55); this.fx.sparkle(p, undefined, 4); this.fx.bits(p, [0xffffff, 0xffe6ee], 5, 1.4, 0.03);
        }
        act.dispose(); this.ants.delete(id); continue;
      }
      if (simDt > 0 || flying) act.update(dt, ctx);
      // à noite, longe da luz da vela (ou da lua), o bicho some no escuro: só aparece quando chega perto da luz
      if (b.level.night && !ANTS[act.a.kind].boss) act.m.root.visible = act.darkV < 0.5;
    }
    // tiros
    const liveS = new Set(b.shots.map((s) => s.id));
    for (const [id, g] of this.shots) {
      const sh = b.shots.find((s) => s.id === id);
      if (!liveS.has(id) || !sh) { g.removeFromParent(); this.shots.delete(id); continue; }
      if (sh.kind === 'pop' || sh.kind === 'star' || sh.kind === 'pudim') { this.updatePop(sh, g, dt); continue; }
      g.position.x = colX(sh.x);
      if (sh.kind === 'churro') { g.position.y = damp(g.position.y, 0.75, 3, dt); g.rotation.x += dt * 7; if (Math.random() < 0.6) this.fx.trail(g.position.clone().add(new V3(-0.25, 0, 0)), [0xfff6fa, 0xd08a40][Math.floor(R(0, 2))], 0.02); continue; }
      if (sh.kind === 'disc') { g.position.y = damp(g.position.y, 0.4, 6, dt); (g.userData.spin as THREE.Object3D).rotation.y += dt * 20; continue; }
      g.position.y = damp(g.position.y, 0.42, 6, dt);
      g.rotation.x += dt * 14; g.rotation.y += dt * 9;
      if (Math.random() < 0.5) this.fx.trail(g.position, sh.kind === 'coco' ? 0xffffff : sh.kind === 'ice' ? 0xc8ecff : sh.kind === 'fire' ? [0xff7a2a, 0xffd040][Math.floor(R(0, 2))] : [0xff4f8a, 0x4fc8ff, 0xffd84d, 0x8fe388][Math.floor(R(0, 4))]);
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
        const wp = this.wpos(sl.x - 0.05, sl.z, (sl.y || 0.5) + Math.sin(this.time * 9) * 0.03);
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
    // Mundo 2
    this.updateTrails(dt);
    this.updateSpatulas(dt);
    this.updateTamanduas(dt);
    this.updateSpoons(dt);
    this.updateBalls(dt);
    this.updatePuddles(dt);
    if (this.night) this.updateNight(dt);
    this.updateWebs(dt);
    this.updateLuas(dt);
    this.updateSols(dt);
    this.updateVolcano(dt);
    this.updateTrains(dt);
    this.updateRices(dt);
    this.updateRocks(dt);
    this.updateFalling(dt);
    this.updateSpinning(dt);
    if (this.bliz) this.updateBlizzard(dt);
    if (this.ghost?.g.visible) { this.ghostT += dt; this.ghost.g.position.y = 0.06 + Math.sin(this.ghostT * 5) * 0.04; this.ghost.mat.opacity = 0.42 + Math.sin(this.ghostT * 7) * 0.1; }
    // passarinhos do pomar de vez em quando
    if (this.stage.worldId === 2 && simDt > 0) {
      this.ambT -= dt;
      if (this.ambT <= 0) { this.ambT = R(16, 30); this.sfx(Math.random() < 0.7 ? 'bird_morning' : 'branch_rustle', R(-2, 10), 0.28); }
    }
    // corujinha ao longe no bosque
    if (this.stage.worldId === 4 && simDt > 0) {
      this.ambT -= dt;
      if (this.ambT <= 0) { this.ambT = R(14, 26); this.sfx('owl_hoot', R(-2, 10), 0.3); }
    }
    // bolhas de chocolate no lago
    if (this.stage.worldId === 3 && simDt > 0) {
      this.ambT -= dt;
      if (this.ambT <= 0) { this.ambT = R(7, 15); this.sfx('choc_bubble', R(-2, 10), 0.3); }
    }
    this.fx.update(dt);
  }
}

/** o Guarda-Chuva que segurou a bolha que caiu nessa casa */
function b6Umbrella(b: Battle, x: number, row: number) {
  return b.sweets.find((s) => s.type === 'guardaChuva' && (s.state === 'idle' || s.state === 'return') && Math.abs(s.row - row) <= 1 && x - s.col >= -1 && x - s.col <= 2) ?? null;
}
