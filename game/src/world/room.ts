import * as THREE from 'three';
import { Roam, type Rect } from './roam';
import { inkSea, Kit, U, type CellName } from '../gfx/toon';
import type { Stage } from '../gfx/stage';
import type { Actor } from '../gfx/actor';
import { rng, pick, int, type Rng } from '../core/rng';
import { BONE } from '../art/draw';

export type RoomKind = 'fight' | 'elite' | 'boss' | 'event' | 'shop' | 'rest';
export interface Theme { bg: string; seaA: string; seaB: string; seaC: string; floor: string; edge: string; props: string[]; fog: [number, number] }
export const THEMES: Theme[] = [
  { bg: '#f1e6d2', seaA: '#f1e6d2', seaB: '#1a141f', seaC: '#e5342b', floor: '#fbf3e4', edge: '#2a2130', props: ['#e5342b', '#2a2130', '#cbbdb0'], fog: [15, 31] },
  { bg: '#1c1329', seaA: '#1c1329', seaB: '#e5342b', seaC: '#3b2350', floor: '#d9cbd8', edge: '#7c2430', props: ['#8a3fc4', '#e3b04b', '#3b2350'], fog: [14, 28] },
  { bg: '#123a40', seaA: '#123a40', seaB: '#7fe0c4', seaC: '#0c262e', floor: '#e4ecd8', edge: '#1d5a5a', props: ['#e3b04b', '#219c84', '#e5342b'], fog: [14, 29] },
  { bg: '#c9281f', seaA: '#c9281f', seaB: '#1a0d12', seaC: '#8c1512', floor: '#fbeedd', edge: '#1a0d12', props: ['#1a0d12', '#e3b04b', '#fbf3e4'], fog: [16, 34] },
];
export interface Foe { actor: Actor; ids: string[]; home: [number, number]; x: number; z: number; alert: number; spot: import('./roam').Spot; elite: boolean; t: number; dir: number }
/** Livello ostile: isole di pagine sopra il vuoto, generate dal seme. */
export class Room extends Roam {
  foes: Foe[] = []; onTouch?: (f: Foe, ambush: 'us' | 'them' | '') => void; gates: { x: number; z: number }[] = []; end = -9; private far: THREE.Object3D[] = []; chests: { x: number; z: number; mesh: THREE.Object3D; open: boolean }[] = [];
  static async make(stage: Stage, player: string, seed: number, kind: RoomKind, theme: Theme): Promise<Room> { const r = new Room(stage); r.theme = theme; r.build(rng(seed), kind, theme); r.enter(); r.scene.background = new THREE.Color(theme.bg); await r.spawnPlayer(player, 0, r.startZ); return r; }
  startZ = 6; theme!: Theme; cleared = false;
  enter() { U.fog.value.set(this.theme.bg); U.fogR.value.set(...this.theme.fog); }
  private slab(k: Kit, r: Rng, R: Rect, t: Theme, cell: CellName) { const w = R.x1 - R.x0, d = R.z1 - R.z0, x = (R.x0 + R.x1) / 2, z = (R.z0 + R.z1) / 2; k.box(x, -0.5, z, w, 0.5, d, t.edge, { topCol: t.floor, top: cell, topRep: [Math.max(1, Math.round(w / 2.6)), Math.max(1, Math.round(d / 2.6))], line: 0.07 }); for (let i = 1; i < 4; i++) k.box(x + (r() - .5) * .3, -0.5 - i * 0.24, z + (r() - .5) * .3, w - 0.25 * i, 0.2, d - 0.25 * i, i % 2 ? BONE : t.edge, { line: 0.04 }); this.walk.push(R); }
  private build(r: Rng, kind: RoomKind, t: Theme) {
    const k = new Kit(), big = kind === 'fight' || kind === 'elite'; this.camX = 0.75;
    if (kind === 'boss') { this.slab(k, r, { x0: -4.6, x1: 4.6, z0: -9, z1: 7.5 }, t, 'glyphs'); this.end = -9; }
    else { // catena di isole sovrapposte
      let z = 8, x = 0; const n = big ? 3 : 2; this.startZ = 6.4;
      for (let i = 0; i < n; i++) { const w = 5.4 + r() * 2.4, d = 6 + r() * 2.2, nx = i === 0 ? 0 : Math.max(-2.2, Math.min(2.2, x + (r() - .5) * 4)); this.slab(k, r, { x0: nx - w / 2, x1: nx + w / 2, z0: z - d, z1: z }, t, pick(r, ['text', 'proof', 'glyphs', 'cobble'] as const)); if (i && r() < 0.7) { const s = r() < .5 ? -1 : 1, bx = nx + s * (w / 2 + .9); this.slab(k, r, { x0: bx - 1.5, x1: bx + 1.5, z0: z - d * .8, z1: z - d * .3 }, t, 'hatch'); } x = nx; z -= d - 0.9; }
      this.end = z + 0.9;
    }
    const last = this.walk.filter(w => Math.abs(w.z0 - this.end) < 0.01)[0] ?? this.walk[0], cx = (last.x0 + last.x1) / 2; this.gates = [-1, 0, 1].map(i => ({ x: cx + i * Math.min(2, (last.x1 - last.x0) / 2 - 0.9), z: last.z0 + 0.7 }));
    this.bounds = { x0: -4, x1: 4, z0: this.end + 2.5, z1: 6 };
    const clear = (X: number, Z: number, q: number) => this.free(X, Z, q) && Math.hypot(X, Z - this.startZ) > 2.4 && Z > this.end + 2.6 && !this.solid.some(s => Math.hypot(s.x - X, s.z - Z) < s.r + q + .8);
    for (let i = 0, m = 0; i < 80 && m < (kind === 'boss' ? 0 : big ? 9 : 5); i++) {
      const X = (r() - .5) * 11, Z = this.end + r() * (8 - this.end), q = 0.55; if (!clear(X, Z, q)) continue; m++; const c = pick(r, t.props), ty = int(r, 0, 5), rot = r() * 6;
      if (ty === 0) for (let j = 0; j < 4; j++) k.box(X + (r() - .5) * .2, j * 0.26, Z, 1.1 - j * .12, 0.25, 0.85 - j * .1, pick(r, t.props), { rotY: rot + (r() - .5) * .5, front: 'spine', sides: 'hatch', line: 0.03 });
      else if (ty === 1) k.box(X, 0, Z, 0.95, 0.95, 0.95, '#c9ced8', { cell: 'typecase', top: 'typecase', rotY: rot, line: 0.045 }); else if (ty === 2) { k.cyl(X, 0, Z, 0.42, 0.42, 0.7, c, { seg: 12 }); k.cyl(X, 0.7, Z, 0.2, 0.26, 0.24, '#2a2130', { seg: 10 }); k.cyl(X + .5, 0.012, Z + .35, 0.55, 0.5, 0.015, c, { seg: 9, line: 0.02 }); }
      else if (ty === 3) { k.cyl(X, 0, Z, 0.24, 0.1, 0.3, '#2a2130', { seg: 8 }); k.cyl(X, 0.3, Z, 0.06, 0.05, 2.3, '#2a2130', { seg: 6 }); k.cyl(X, 2.1, Z, 0.02, 0.26, 0.55, '#ffe9a0', { seg: 6 }); } else if (ty === 4) k.box(X, -0.1, Z, 0.5, 1.9, 0.5, t.edge, { cell: 'glyphs', rotZ: (r() - .5) * .3, rotY: rot, line: 0.045 }); else { k.box(X, 0, Z, 1.2, 1.5, 0.1, '#ffffff', { front: pick(r, ['posterA', 'posterB', 'posterC'] as const), rotX: -0.2, line: 0.04 }); }
      this.solid.push({ x: X, z: Z, r: ty === 3 ? 0.25 : 0.52 });
    }
    // relitti sul mare: palazzi-libro e caratteri giganti alla deriva
    for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, X = s * (7 + r() * 9), Z = 8 - i * 2 - r() * 2, h = 1.5 + r() * 5; r() < .5 ? k.box(X, -2.6, Z, 2 + r() * 2, h, 1.6 + r() * 2, pick(r, t.props), { front: pick(r, ['windows', 'spine', 'typecase'] as const), sides: 'windows', rotY: (r() - .5), rotZ: (r() - .5) * .35, line: 0.07 }) : k.box(X, -2.6, Z, 1.8, h * .7, 1.8, BONE, { cell: 'glyphs', top: 'typecase', rotY: r() * 3, rotZ: (r() - .5) * .5, line: 0.07 }); }
    this.scene.add(k.build(), inkSea(t.seaA, t.seaB, t.seaC));
    for (let i = 0; i < 7; i++) { const c = new Kit(); c.box(0, 0, 0, 1 + r(), 0.05, 1.4 + r(), BONE, { top: pick(r, ['text', 'proof', 'glyphs'] as const) }); const o = c.build(); o.position.set((r() - .5) * 15, -1 + r() * 3.5, this.end - 2 - r() * 7); o.rotation.set(r(), r() * 6, r()); this.scene.add(o); this.far.push(o); }
    this.tick = dt => { this.far.forEach((o, i) => { o.rotation.y += dt * .2; o.position.y += Math.sin(U.time.value * .8 + i) * dt * .25; }); if (Math.random() < dt * 5) this.fx.add(pick(Math.random, ['glyph', 'page', 'drop'] as const), new THREE.Vector3((Math.random() - .5) * 12, -1.5, this.player.p.z + (Math.random() - .7) * 14), pick(Math.random, t.props), { s0: .2, s1: .34, d: 3.4, v: [0, 1.1, 0], vr: 1.4, r: Math.random() * 6 }); this.ai(dt); };
  }
  async addFoe(ids: string[], x: number, z: number, elite: boolean) { const H = { capolettera: 2.7, legame: 2.8, minio: 5, parentesi: 1.9 }[ids[0]] ?? 1.75; const a = await this.addActor(ids[0], x, z, H, 'mob'); const spot = { id: 'foe' + this.foes.length, label: '', icon: 'sword', x, z, r: 1.7, h: H, actor: a, act: () => this.onTouch?.(f, 'us') }; const f: Foe = { actor: a, ids, home: [x, z], x, z, alert: 0, spot, elite, t: Math.random() * 9, dir: Math.random() * 6 }; this.foes.push(f); this.spots.push(spot); return f; }
  spawnPoint(r: Rng): [number, number] { for (let i = 0; i < 300; i++) { const w = pick(r, this.walk), x = w.x0 + 1 + r() * (w.x1 - w.x0 - 2), z = w.z0 + 1 + r() * (w.z1 - w.z0 - 2); if (this.free(x, z, .7) && z < this.startZ - 5 && !this.foes.some(f => Math.hypot(f.x - x, f.z - z) < 2.6) && !this.chests.some(c => Math.hypot(c.x - x, c.z - z) < 1.4)) return [x, z]; } return [0, this.end + 3]; }
  /** Punto libero più vicino a quello chiesto (per incontri e bancarelle). */
  near(x: number, z: number): [number, number] { for (let R = 0; R < 5; R += 0.4) for (let a = 0; a < 8; a++) { const X = x + Math.cos(a * 0.785) * R, Z = z + Math.sin(a * 0.785) * R; if (this.free(X, Z, 1.15) && Z > this.end + 2.4) return [X, Z]; } return [x, z]; }
  addChest(x: number, z: number) { const k = new Kit(); k.box(0, 0, 0, 0.9, 0.5, 0.6, '#7c5238', { front: 'wood', sides: 'wood' }); k.box(0, 0.5, 0, 0.94, 0.22, 0.64, '#e3b04b', { top: 'hatch' }); k.box(0, 0.36, 0.33, 0.2, 0.26, 0.06, '#e5342b'); const m = k.build(); m.position.set(x, 0, z); m.rotation.y = (Math.random() - .5) * .8; this.scene.add(m); const c = { x, z, mesh: m as THREE.Object3D, open: false }; this.chests.push(c); return c; }
  removeFoe(f: Foe) { f.actor.dispose(); this.actors = this.actors.filter(a => a !== f.actor); this.foes = this.foes.filter(x => x !== f); this.spots = this.spots.filter(s => s !== f.spot); }
  private ai(dt: number) {
    if (this.locked || !this.player) return; const P = this.player.p;
    for (const f of this.foes) {
      f.t += dt; if (f.ids[0] === 'minio') { f.actor.flip = false; if (Math.hypot(P.x - f.x, P.z - f.z) < 3.4) { this.onTouch?.(f, ''); return; } continue; }
      const dx = P.x - f.x, dz = P.z - f.z, d = Math.hypot(dx, dz), see = d < 4.6; if (see && f.alert <= 0) { f.actor.flash('#e5342b', .8); this.fx.add('cross', f.actor.p.clone().add(new THREE.Vector3(0, f.spot.h! + .5, 0)), '#e5342b', { s0: .2, s1: 1.3, d: .5 }); f.alert = 2.6; } else if (!see) f.alert -= dt;
      let vx = 0, vz = 0, s = 0; if (f.alert > 0) { vx = dx / d; vz = dz / d; s = 2.9; } else { if (f.t > 2.4) { f.t = 0; f.dir = Math.random() * 6.28; } const hx = f.home[0] - f.x, hz = f.home[1] - f.z; if (Math.hypot(hx, hz) > 2) f.dir = Math.atan2(hz, hx); vx = Math.cos(f.dir); vz = Math.sin(f.dir); s = f.t < 1.3 ? .9 : 0; }
      if (s) { this.slide(f.actor.p, vx * s * dt, vz * s * dt); f.x = f.actor.p.x; f.z = f.actor.p.z; f.spot.x = f.x; f.spot.z = f.z; if (Math.abs(vx) > .1) f.actor.flip = vx > 0; }
      if (d < 1.05) { this.onTouch?.(f, this.dashT > 0 ? 'us' : 'them'); return; }
    }
  }
}
/** Arena di battaglia: una pagina rotonda nel vuoto, lettere giganti sullo sfondo. */
export function arena(t: Theme, seed: number, boss = false): THREE.Scene {
  const s = new THREE.Scene(), k = new Kit(), r = rng(seed); s.background = new THREE.Color(t.bg);
  k.cyl(0, -0.5, 0, 6.6, 6.6, 0.5, t.edge, { seg: 28, topCol: t.floor, line: 0.09 }); for (let i = 1; i < 5; i++) k.cyl((r() - .5) * .5, -0.5 - i * .32, (r() - .5) * .5, 6.6 - i * .55, 6.6 - i * .5, 0.26, i % 2 ? BONE : t.edge, { seg: 24, line: 0.05 });
  k.box(0, 0, 0, 7.4, 0.025, 7.4, t.floor, { top: 'text', topRep: [2, 2], rotY: 0.5, line: 0 }); k.box(1.4, 0.02, -2.6, 3.4, 0.02, 3, t.floor, { top: 'proof', rotY: -0.3, line: 0.015 }); k.box(-2.4, 0.02, 2.8, 2.8, 0.02, 2.6, t.floor, { top: 'glyphs', rotY: 0.9, line: 0.015 });
  for (let i = 0; i < 26; i++) { const a = r() * 6.283, R = 15 + r() * 15, h = 3 + r() * 6; k.box(Math.sin(a) * R, -5.4, Math.cos(a) * R, 1.8 + r() * 2, h, 1.8 + r() * 1.6, pick(r, [...t.props, BONE]), { front: pick(r, ['windows', 'glyphs', 'typecase', 'spine'] as const), sides: 'glyphs', rotY: a + Math.PI, rotZ: (r() - .5) * .4, line: 0.09 }); }
  if (boss) for (const x of [-4.4, 4.4]) { k.cyl(x, 0, -4.6, 0.6, 0.5, 5.5, t.edge, { seg: 8, cell: 'typecase' }); k.box(x, 5.5, -4.6, 1.5, .5, 1.5, '#e3b04b'); }
  s.add(k.build(), inkSea(t.seaA, t.seaB, t.seaC, -2.6)); return s;
}
