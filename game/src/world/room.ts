import * as THREE from 'three';
import { Roam } from './roam';
import { Kit, U } from '../gfx/toon';
import type { Stage } from '../gfx/stage';
import type { Actor } from '../gfx/actor';
import { rng, pick, type Rng } from '../core/rng';
import { mood, Prop, seaOf, THEMES, type Theme } from './set';
export { THEMES, type Theme };
export type RoomKind = 'fight' | 'elite' | 'boss' | 'event' | 'shop' | 'rest';

export interface Foe { actor: Actor; ids: string[]; home: [number, number]; x: number; z: number; alert: number; spot: import('./roam').Spot; elite: boolean; t: number; dir: number }
type Pt = [number, number];
/** Hand-drawn plans, in metres. The way in is at the bottom; the doors are always at the end of a walk, never in sight of it.
 *  A big landmark (blocks) · B standing piece (blocks) · L lamp (blocks, thin) · everything else on the floor is only there to be seen. */
interface Plan { walk: [x0: number, x1: number, z0: number, z1: number][]; start: Pt; gates: Pt[]; foes: Pt[]; chest: Pt; ev: Pt; big?: Pt[]; mid?: Pt[]; lamps: Pt[]; candles?: Pt[] }
const PLANS: Record<'large' | 'small', Plan[]> = {
  large: [
    { // The long way round: up, across the square, back on yourself
      walk: [[-6, -1, 5, 14], [-6, 6, -1, 5], [1, 6, -8, -1], [-6, 6, -14, -8], [-10, -6, 0, 4]], start: [-3.5, 12.4], gates: [[-4.6, -13.2], [-2.4, -13.2], [-0.2, -13.2]], foes: [[2.6, 1.8], [3.4, -6], [-2.2, -11]], chest: [-8.8, 2], ev: [5.2, -13], big: [[5, 4]], mid: [[-5.3, 5.6], [1.7, -7.4]], lamps: [[-1.6, 9.5], [-5.4, -0.4], [5.4, -1.4], [0.4, -8.6]], candles: [[-9.4, 0.7], [-9.4, 3.3], [5.3, -12.2]] },
    { // Cloister: a pit in the middle, two ways past it, one of them watched
      walk: [[-6, 6, 7, 12], [-6, -2, -5, 7], [2, 6, -5, 7], [-6, 6, -11, -5], [6, 10, 7, 10]], start: [-3.6, 10.8], gates: [[1, -10.2], [3, -10.2], [5, -10.2]], foes: [[4, 1.5], [-4, -2.5], [1.5, -8]], chest: [9, 8.6], ev: [-5.3, -10.2], mid: [[-5.4, 3.2], [5.4, -3.6]], lamps: [[-2.4, 7.6], [2.4, 7.6], [-2.4, -5.4], [2.4, -5.4]], candles: [[-5.4, 11.4], [9.4, 7.5]] },
    { // Nave: a straight walk under the arches, chapels on both sides, the altar out of the light
      walk: [[-3, 3, -13, 13], [-7, -3, 3, 7], [3, 7, -3, 1], [-7, -3, -9, -5]], start: [0, 11.8], gates: [[-2, -12.2], [0, -12.2], [2, -12.2]], foes: [[0, 2.6], [5, -1], [-1, -7]], chest: [-5.8, -7], ev: [-5.9, 5], big: [], mid: [[-2.5, 9], [2.5, 9], [-2.5, 1], [2.5, 4.8], [-2.5, -3], [2.5, -5.4], [-2.5, -10.4], [2.5, -10.4]], lamps: [[-6.4, 3.6], [6.4, -2.4], [-6.4, -5.6]], candles: [[-6.3, 6.2], [6.3, 0.2], [-1.6, -12.4], [1.6, -12.4]] },
    { // Broken bridges: three islands, none of them facing the next
      walk: [[-7, -1, 7, 13], [-1, 3, 8, 10], [3, 8, 2, 11], [-1, 3, 3, 5], [-7, -1, -3, 6], [-5, -3, -7, -3], [-7, 5, -13, -7]], start: [-4, 11.6], gates: [[-1, -12.2], [1.4, -12.2], [3.8, -12.2]], foes: [[5.6, 6], [-4, 1.6], [0.6, -9.6]], chest: [7, 3], ev: [-6.2, -11.6], big: [[-6.1, 5.1]], mid: [[7.3, 10.3], [-6.3, -2.4]], lamps: [[-1.5, 11.6], [3.5, 5.8], [-1.5, -2.4], [-2.4, -7.6]], candles: [[-6.4, 7.6], [-6.4, -7.7]] },
  ],
  small: [
    { walk: [[-2, 2, 2, 10], [-6, 6, -5, 2], [-6, -2, -9, -5]], start: [0, 8.8], gates: [[-5.2, -8.2], [-4, -8.2], [-2.8, -8.2]], foes: [], chest: [5, 0.6], ev: [5.2, -4], mid: [[-5.4, 1.4]], lamps: [[-1.6, 2.4], [5.4, -4.4]], candles: [[2.4, -4.4], [-1.4, 9.4]] },
    { walk: [[-6, -1, 3, 9], [-3, 5, -4, 3], [1, 5, -9, -4]], start: [-4, 7.6], gates: [[1.9, -8.2], [3, -8.2], [4.1, -8.2]], foes: [], chest: [-5.2, 3.9], ev: [-2.4, -3.2], mid: [[4.4, 2.4]], lamps: [[-1.5, 8.4], [-2.5, 2.6], [4.5, -4.4]], candles: [[-2.2, -3.4]] },
  ],
};
/** Hostile level: an authored plan, dressed by its theme, mirrored by the seed. */
export class Room extends Roam {
  foes: Foe[] = []; onTouch?: (f: Foe, ambush: 'us' | 'them' | '') => void; gates: { x: number; z: number }[] = []; chests: { x: number; z: number; mesh: THREE.Object3D; open: boolean }[] = []; plan!: Plan; startX = 0; startZ = 6; theme!: Theme; cleared = false; private far: THREE.Object3D[] = [];
  static async make(stage: Stage, player: string, seed: number, kind: RoomKind, theme: Theme): Promise<Room> { const r = new Room(stage); r.theme = theme; r.build(rng(seed), kind, theme); r.enter(); r.scene.background = new THREE.Color(theme.bg); await r.spawnPlayer(player, r.startX, r.startZ); return r; }
  enter() { mood(this.theme); }
  private build(r: Rng, kind: RoomKind, t: Theme) {
    const k = new Kit(), p = new Prop(k, t, r, this.lamps), boss = kind === 'boss', big = kind === 'fight' || kind === 'elite', T = THEMES.indexOf(t);
    const src: Plan = boss ? { walk: [[-3, 3, 2, 12], [-7, 7, -10, 2]], start: [0, 10.6], gates: [[5.6, -9.2]], foes: [], chest: [0, 0], ev: [6, 1], lamps: [], mid: [[-6, -1], [6, -1], [-6, -6], [6, -6], [-2.6, 6.4], [2.6, 6.4]], candles: [[-2.4, 10.8], [2.4, 10.8], [-4.4, -8.8], [4.4, -8.8]] } : pick(r, PLANS[big ? 'large' : 'small']), m = !boss && r() < 0.5 ? -1 : 1, X = (a: Pt): Pt => [a[0] * m, a[1]];
    const P: Plan = this.plan = { ...src, walk: src.walk.map(([a, b, c, d]) => m < 0 ? [-b, -a, c, d] : [a, b, c, d]), start: X(src.start), gates: src.gates.map(X), foes: src.foes.map(X), chest: X(src.chest), ev: X(src.ev), big: src.big?.map(X), mid: src.mid?.map(X), lamps: src.lamps.map(X), candles: src.candles?.map(X) }; if (m < 0) P.gates.reverse();
    [this.startX, this.startZ] = P.start; this.gates = P.gates.map(([x, z]) => ({ x, z })); this.walk = P.walk.map(([x0, x1, z0, z1]) => ({ x0, x1, z0, z1 })); const W = this.walk, zs = W.map(w => w.z0), z0 = Math.min(...zs), z1 = Math.max(...W.map(w => w.z1)), xa = Math.min(...W.map(w => w.x0)), xb = Math.max(...W.map(w => w.x1)); this.camX = 0.92; this.bounds = { x0: xa + 2.6, x1: xb - 2.6, z0: z0 + 3.4, z1: z1 - 2.6 };
    // ground, metre by metre
    const on = new Set<string>(); for (const w of W) for (let x = w.x0; x < w.x1; x++) for (let z = w.z0; z < w.z1; z++) on.add(x + ',' + z); const has = (x: number, z: number) => on.has(x + ',' + z), odd = new Set<string>(); for (const w of W) for (let q = 0; q < 2; q++) { const x = 2 * Math.floor((w.x0 + r() * (w.x1 - w.x0)) / 2), z = 2 * Math.floor((w.z0 + r() * (w.z1 - w.z0)) / 2); odd.add(x + ',' + z); }
    for (const c of on) { const [x, z] = c.split(',').map(Number); k.tile(x, 0, z, t.floor, odd.has(2 * Math.floor(x / 2) + ',' + 2 * Math.floor(z / 2)) ? t.tile2 : t.tile, x, z); }
    for (const w of W) { const w0 = w.x1 - w.x0, d = w.z1 - w.z0, cx = (w.x0 + w.x1) / 2, cz = (w.z0 + w.z1) / 2; k.box(cx, -3.6, cz, w0, 3.59, d, t.edge, { cell: 'stone', rep: [Math.round(w0 / 2), 2], line: 0.05 }); k.box(cx, -5, cz, w0 - 0.8, 1.5, d - 0.8, t.trim, { cell: 'stone', rep: [Math.round(w0 / 2), 1] }); }
    // edges: tall walls only where nothing is hidden behind them; iron at the sides; a bare lip towards us
    const runs = (test: (a: number, b: number) => boolean, a0: number, a1: number, b0: number, b1: number, fn: (b: number, s: number, e: number) => void) => { for (let b = b0; b <= b1; b++) { let s: number | undefined; for (let a = a0; a <= a1 + 1; a++) { const q = a <= a1 && test(a, b); if (q && s === undefined) s = a; else if (!q && s !== undefined) { fn(b, s, a); s = undefined; } } } };
    runs((x, z) => has(x, z) && !has(x, z - 1), xa, xb, z0, z1, (z, s, e) => { for (let x = s; x < e;) { const w = Math.min(e - x, 2 + Math.floor(r() * 3)), cx = x + w / 2; let gap = 9; for (let q = x; q < x + w; q++) for (let g = 2; g < 9; g++) if (has(q, z - g)) gap = Math.min(gap, g); const H = Math.min(gap * 0.85 - 0.6, 3.2 + r() * 2.4); if (H > 1.6) { const f = pick(r, t.front); k.box(cx, 0, z - 0.45, w - 0.02, H, 0.9, r() < 0.5 ? t.wall : t.edge, { front: f, rep: [Math.max(1, Math.round(w / 2)), Math.max(1, Math.round(H / 2))] }); if (T === 1) { k.box(cx, H, z - 0.45, w + 0.1, 0.16, 1.1, t.trim); } else if (T === 0 && gap > 7) k.roof(cx, H, z - 0.5, w + 0.3, 1.2 + r(), 1.3, t.trim); else { k.box(cx, H, z - 0.45, w + 0.12, 0.24, 1.15, t.trim); if (r() < 0.4) k.cyl(cx, H + 0.24, z - 0.45, 0.24, 0.02, 1.2, t.trim, { seg: 4 }); } k.box(cx, 0, z + 0.03, w, 0.3, 0.12, t.trim); } else k.box(cx, 0, z - 0.12, w, 0.55, 0.24, t.trim, { cell: 'stone', rep: [w, 1] }); x += w; } });
    const rail = (x: number, s: number, e: number) => { k.box(x, 0, (s + e) / 2, 0.22, 0.16, e - s, t.trim); k.box(x, 0.72, (s + e) / 2, 0.07, 0.06, e - s, t.trim, { line: 0.018 }); for (let z = s + 0.25; z < e; z += 0.5) k.cyl(x, 0.16, z, 0.032, 0.012, 0.82, t.trim, { seg: 4, line: 0.014 }); };
    runs((z, x) => has(x, z) && !has(x - 1, z), z0, z1, xa, xb, (x, s, e) => rail(x + 0.02, s, e)); runs((z, x) => has(x, z) && !has(x + 1, z), z0, z1, xa, xb, (x, s, e) => rail(x + 0.98, s, e)); runs((x, z) => has(x, z) && !has(x, z + 1), xa, xb, z0, z1, (z, s, e) => k.box((s + e) / 2, 0, z + 0.94, e - s, 0.1, 0.18, t.trim));
    // what stands up
    const block = (x: number, z: number, q: number) => this.solid.push({ x, z, r: q }), face0 = (x: number) => (x > 0 ? -0.5 : 0.5);
    for (const [x, z] of P.lamps) { if (T === 1) { p.books(x, z, 3, 0.7); p.lantern(x, 0.56, z); p.lamps.push([x, 1, z, 5.6, t.glow]); } else p.lamp(x, z, 2.6, x > (xa + xb) / 2 ? -1 : 1); block(x, z, 0.26); }
    for (const [x, z] of P.mid ?? []) { if (T === 0) { r() < 0.5 ? p.coffin(x, z, face0(x), true) : p.grave(x, z, 1.25, face0(x)); block(x, z, 0.5); } else if (T === 1) { p.books(x, z, 9, 1); block(x, z, 0.5); } else { p.column(x, z, 2.6 + r() * 1.4, r() < 0.3); block(x, z, 0.55); } }
    for (const [x, z] of P.big ?? []) { T === 1 ? p.shelf(x, z, 1.7, 3.2, face0(x) * 0.6) : p.statue(x, z, 1.05, face0(x)); block(x, z, 0.85); }
    // what only lies there
    for (const [x, z] of P.candles ?? []) p.candles(x, z, 6); for (const w of W) { p.pages(w.x0 + 1 + r() * (w.x1 - w.x0 - 2), w.z0 + 1 + r() * (w.z1 - w.z0 - 2), 3, 0.7); } if (T === 0 || T === 3) for (const w of W) if (w.x1 - w.x0 > 4 && r() < 0.7) { const z = w.z0 + 1 + r() * 2; if (!has(w.x0, w.z0 - 1)) p.sheets(w.x0, w.x1, 3.1, z - 1.4); }
    for (const [x, z] of P.gates) { k.box(x, 0, z - 0.72, 1.5, 2.5, 0.3, t.trim, { line: 0.04 }); k.box(x, 0, z - 0.6, 1.06, 2.1, 0.12, '#120c18', { front: 'door', line: 0.02 }); k.box(x, 2.5, z - 0.66, 1.8, 0.28, 0.5, t.edge); }
    if (boss) { k.box(0, 0, -8.7, 6, 0.3, 2.4, t.edge, { cell: 'stone' }); k.box(0, 0.3, -9.1, 4, 0.3, 1.8, t.edge, { cell: 'stone' }); this.blocks.push({ x0: -3, x1: 3, z0: -10, z1: -7.6 }); k.box(0, 0.02, 4, 1.8, 0.02, 15, t.accent, { top: 'hatch', topRep: [1, 7], line: 0.02 }); this.lamps.push([0, 2.6, -7.4, 8, '#ff7a3a']); }
    if (P === this.plan && big && src === PLANS.large[1]) { p.statue(0, 1, 2.3, 0); k.cyl(0, -5, 1, 1.9, 1.5, 5, t.edge, { seg: 10, cell: 'stone' }); }
    // the drowned city, too far to help
    for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, x = (s > 0 ? xb : xa) + s * (3.5 + r() * 8), z = z1 + 2 - i * (z1 - z0 + 8) / 22, h = 2 + r() * 4.6; r() < 0.55 ? p.house(x, z, 2 + r() * 2, h, 2 + r() * 1.6, r() < 0.5 ? t.edge : t.wall, -5.4) : r() < 0.6 ? p.tower(x, z, h + 1, 1.5, -5.6) : k.box(x, -5, z, 1.7, h, 1.5, t.trim, { front: 'spine', rotY: r() * 3, rotZ: (r() - 0.5) * 0.5 }); }
    this.scene.add(k.build(), seaOf(t, -3.4));
    for (let i = 0; i < 6; i++) { const c = new Kit(); c.box(0, 0, 0, 0.8 + r(), 0.04, 1.1 + r(), '#d8ccb8', { top: pick(r, ['text', 'proof', 'names'] as const), wind: 0.01 }); const o = c.build(); o.position.set(xa - 3 + r() * (xb - xa + 6), -1.4 + r(), z0 + r() * (z1 - z0)); o.rotation.set(r() * 0.4, r() * 6, r() * 0.4); this.scene.add(o); this.far.push(o); }
    this.tick = dt => { this.far.forEach((o, i) => { o.rotation.y += dt * .12; o.position.y += Math.sin(U.time.value * .8 + i) * dt * .18; }); if (Math.random() < dt * 4) this.fx.add(T === 1 ? 'dot' : pick(Math.random, ['page', 'dot', 'dot'] as const), new THREE.Vector3(this.player.p.x + (Math.random() - .5) * 11, T === 3 ? 0 : 4, this.player.p.z + (Math.random() - .6) * 10), pick(Math.random, t.motes), { s0: .07, s1: .05, d: 4, v: [.3, T === 3 ? 0.9 : -0.8, .1], vr: 1.4, r: Math.random() * 6 }); this.ai(dt); };
  }
  async addFoe(ids: string[], x: number, z: number, elite: boolean) { const a = await this.addActor(ids[0], x, z, ids[0] === 'minio' ? 4.4 : undefined, 'mob'), H = a.h; a.facing(Math.random() * 6, true); const spot = { id: 'foe' + this.foes.length, label: '', icon: 'sword', x, z, r: 1.7, h: H, actor: a, act: () => this.onTouch?.(f, 'us') }; const f: Foe = { actor: a, ids, home: [x, z], x, z, alert: 0, spot, elite, t: Math.random() * 9, dir: Math.random() * 6 }; this.foes.push(f); this.spots.push(spot); return f; }
  addChest(x: number, z: number) { const k = new Kit(); k.box(0, 0, 0, 0.95, 0.5, 0.6, '#5a3a34', { front: 'wood', sides: 'wood' }); k.box(0, 0.5, 0, 1, 0.2, 0.66, '#d9a83e', { top: 'hatch' }); k.box(0, 0.34, 0.32, 0.2, 0.26, 0.06, '#c4242a'); for (const q of [-0.36, 0.36]) k.box(q, 0, 0.02, 0.09, 0.72, 0.64, '#d9a83e'); this.lamps.push([x, 0.9, z + 0.3, 2.6, '#ffc24a']); const m = k.build(); m.position.set(x, 0, z); m.rotation.y = (Math.random() - .5) * .8; this.scene.add(m); const c = { x, z, mesh: m as THREE.Object3D, open: false }; this.chests.push(c); return c; }
  removeFoe(f: Foe) { f.actor.dispose(); this.actors = this.actors.filter(a => a !== f.actor); this.foes = this.foes.filter(x => x !== f); this.spots = this.spots.filter(s => s !== f.spot); }
  private ai(dt: number) {
    if (this.locked || !this.player) return; const P = this.player.p;
    for (const f of this.foes) {
      f.t += dt; if (f.ids[0] === 'minio') { f.actor.facing(0); if (Math.hypot(P.x - f.x, P.z - f.z) < 3.4) { this.onTouch?.(f, ''); return; } continue; }
      const dx = P.x - f.x, dz = P.z - f.z, d = Math.hypot(dx, dz), see = d < 4.6; if (see && f.alert <= 0) { f.actor.flash('#e5342b', .8); this.fx.add('cross', f.actor.p.clone().add(new THREE.Vector3(0, f.spot.h! + .5, 0)), '#e5342b', { s0: .2, s1: 1.3, d: .5 }); f.alert = 2.6; } else if (!see) f.alert -= dt;
      let vx = 0, vz = 0, s = 0; if (f.alert > 0) { vx = dx / d; vz = dz / d; s = 2.9; } else { if (f.t > 2.4) { f.t = 0; f.dir = Math.random() * 6.28; } const hx = f.home[0] - f.x, hz = f.home[1] - f.z; if (Math.hypot(hx, hz) > 2) f.dir = Math.atan2(hz, hx); vx = Math.cos(f.dir); vz = Math.sin(f.dir); s = f.t < 1.3 ? .9 : 0; }
      if (s) { this.slide(f.actor.p, vx * s * dt, vz * s * dt); f.x = f.actor.p.x; f.z = f.actor.p.z; f.spot.x = f.x; f.spot.z = f.z; f.actor.facing(Math.atan2(vx, vz)); f.actor.anim.rest('run'); f.actor.anim.speed = f.alert > 0 ? 0.95 : 0.45; } else { f.actor.anim.rest('mob'); f.actor.anim.speed = 1; }
      if (d < 1.05) { this.onTouch?.(f, this.dashT > 0 ? 'us' : 'them'); return; }
    }
  }
}
