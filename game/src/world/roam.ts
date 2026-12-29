import * as THREE from 'three';
import type { Stage, View } from '../gfx/stage';
import { Actor, skinOf } from '../gfx/actor';
import { Fx } from '../gfx/fx';
import { lampsAt, U } from '../gfx/toon';
import { auraKind, inkColor } from '../art/cosmetics';
import { sfx } from '../core/audio';

export interface Rect { x0: number; x1: number; z0: number; z1: number }
export interface Spot { id: string; label: string; icon?: string; x: number; z: number; r: number; h?: number; actor?: Actor; act: () => void; hot?: boolean; tone?: string; far?: number }
/** Bodies read a little larger than life from above. */
const BIG = 1.12;
/** Esplorazione comune a hub e livelli: joystick, tocco sugli oggetti, camera a tre quarti. */
export class Roam implements View {
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(44, 0.5, 0.5, 90); fx = new Fx(); player!: Actor; actors: Actor[] = []; spots: Spot[] = []; walk: Rect[] = []; solid: { x: number; z: number; r: number }[] = []; blocks: Rect[] = [];
  move = new THREE.Vector2(); goal?: { spot?: Spot; x: number; z: number }; locked = false; speed = 5.2; pitch = 0.8; dist = 16.6; camX = 0.7; lamps: [number, number, number, number, string][] = []; private lampT = 0; look = new THREE.Vector3(); zoom = 1; zoomT = 1; private step = 0; private stuck = 0; dashT = 0; private dashCd = 0; private dashV = new THREE.Vector2(); shake = 0; bounds?: Rect; tick?: (dt: number) => void; trail = 0;
  constructor(public stage: Stage) { this.scene.add(this.fx.mesh); }
  async spawnPlayer(id: string, x: number, z: number) { this.player = await Actor.make(id, { base: 'calm' }); this.player.group.scale.multiplyScalar(BIG); this.player.h *= BIG; this.player.weapon(false); this.player.p.set(x, 0, z); this.player.facing(Math.PI, true); this.scene.add(this.player.group); this.actors.push(this.player); this.look.set(x * this.camX, 0.9, z); (this as any).pid = id; }
  async addActor(id: string, x: number, z: number, h?: number, base = 'calm') { const a = await Actor.make(id, { base, h }); if (!h) { a.group.scale.multiplyScalar(BIG); a.h *= BIG; } a.weapon(base === 'mob' && id === 'minio'); a.fps = 30; a.p.set(x, 0, z); this.scene.add(a.group); this.actors.push(a); return a; }
  free(x: number, z: number, r = 0.32): boolean {
    const on = (a: number, b: number) => { for (const w of this.walk) if (a >= w.x0 && a <= w.x1 && b >= w.z0 && b <= w.z1) return true; return false; }, q = r * 0.707; // the whole footprint on the ground, across seams too
    if (!on(x - r, z) || !on(x + r, z) || !on(x, z - r) || !on(x, z + r) || !on(x - q, z - q) || !on(x + q, z - q) || !on(x - q, z + q) || !on(x + q, z + q)) return false;
    for (const s of this.solid) if ((x - s.x) ** 2 + (z - s.z) ** 2 < (s.r + r) ** 2) return false;
    for (const b of this.blocks) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return false;
    return true;
  }
  slide(p: THREE.Vector3, dx: number, dz: number) { if (this.free(p.x + dx, p.z + dz)) { p.x += dx; p.z += dz; return true; } if (this.free(p.x + dx, p.z)) { p.x += dx; return true; } if (this.free(p.x, p.z + dz)) { p.z += dz; return true; } return false; }
  dash(dx: number, dy: number) { if (this.locked || this.dashCd > 0) return; const l = Math.hypot(dx, dy) || 1; this.dashV.set(dx / l, dy / l); this.dashT = 0.2; this.dashCd = 0.75; this.goal = undefined; this.player.anim.play('dash'); sfx('dash'); const at = this.player.p.clone().setY(0.6); for (let i = 0; i < 6; i++) this.fx.add('line', at.clone().add(new THREE.Vector3((Math.random() - .5) * .8, Math.random() * 1.2, 0)), i % 2 ? '#120d14' : '#e5342b', { s0: 1.4, s1: 0.4, r: -Math.atan2(dy, dx), d: 0.35, v: [-dx / l * 2, 0, -dy / l * 2] }); }
  /** Tocco diretto su un oggetto del mondo. */
  tap(px: number, py: number): Spot | undefined {
    if (this.locked) return; let best: Spot | undefined, bd = 1e9; const v = new THREE.Vector3();
    for (const s of this.spots) { const hh = s.h ?? 1.9, a = this.stage.project(v.set(s.x, 0, s.z)), b = this.stage.project(v.set(s.x, hh, s.z)); if (!a.vis && !b.vis) continue; const cy = (a.y + b.y) / 2, ry = Math.abs(a.y - b.y) / 2 + 22, rx = Math.max(38, ry * 0.62), d = ((px - a.x) / rx) ** 2 + ((py - cy) / ry) ** 2; if (d < 1 && d < bd) { bd = d; best = s; } }
    if (best) { this.goTo(best); return best; }
  }
  private path: [number, number][] = []; private pk = '';
  /** Percorso su griglia (ricerca in ampiezza con costo): il tocco porta a destinazione aggirando banchi e persone. */
  private route(tx: number, tz: number, need: number): [number, number][] {
    const P = this.player.p, G = 0.4, q = (v: number) => Math.round(v / G), sx = q(P.x), sz = q(P.z), id = (x: number, z: number) => x * 4096 + z, from = new Map<number, number>(), cost = new Map<number, number>([[id(sx, sz), 0]]), open: [number, number, number][] = [[0, sx, sz]]; let best = [1e9, sx, sz], n = 0;
    while (open.length && n++ < 5000) { let k = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[k][0]) k = i; const [, x, z] = open.splice(k, 1)[0], d = Math.hypot(x * G - tx, z * G - tz); if (d < best[0]) best = [d, x, z]; if (d < Math.max(0.3, need * 0.8)) break;
      for (let dx = -1; dx < 2; dx++) for (let dz = -1; dz < 2; dz++) { if (!dx && !dz) continue; const X = x + dx, Z = z + dz, c = cost.get(id(x, z))! + Math.hypot(dx, dz); if (c >= (cost.get(id(X, Z)) ?? 1e9) || !this.free(X * G, Z * G, 0.34)) continue; if (dx && dz && (!this.free(X * G, z * G, 0.34) || !this.free(x * G, Z * G, 0.34))) continue; cost.set(id(X, Z), c); from.set(id(X, Z), id(x, z)); open.push([c + Math.hypot(X * G - tx, Z * G - tz) / G, X, Z]); } }
    const out: [number, number][] = []; let c = id(best[1], best[2]); while (from.has(c)) { const x = Math.floor((c + 2048) / 4096); out.unshift([x * G, (c - x * 4096) * G]); c = from.get(c)!; } return out;
  }
  goTo(s: Spot) { sfx('tap'); this.goal = { spot: s, x: s.x, z: s.z }; this.fx.add('ring', new THREE.Vector3(s.x, 0.06, s.z), '#e5342b', { s0: 2.4, s1: 0.8, d: 0.4, flat: true }); }
  update(dt: number) {
    const P = this.player; this.dashCd -= dt;
    if (P) {
      let vx = this.move.x, vz = this.move.y, sp = this.speed * Math.min(1, Math.hypot(vx, vz)); const l = Math.hypot(vx, vz);
      if (this.locked) { vx = vz = sp = 0; this.goal = undefined; } else if (this.dashT > 0) { this.dashT -= dt; vx = this.dashV.x; vz = this.dashV.y; sp = 17; } else if (l > 0.12) { vx /= l; vz /= l; this.goal = undefined; }
      else if (this.goal) { const g = this.goal, dx = g.x - P.p.x, dz = g.z - P.p.z, d = Math.hypot(dx, dz), need = g.spot?.r ?? 0.25; if (g.spot) { g.x = g.spot.x; g.z = g.spot.z; } const key = g.x.toFixed(0) + g.z.toFixed(0) + (g.spot?.id ?? g.x); if (key !== this.pk) { this.pk = key; this.path = this.route(g.x, g.z, need); } while (this.path.length && Math.hypot(this.path[0][0] - P.p.x, this.path[0][1] - P.p.z) < 0.22) this.path.shift();
        if (d < need || (!this.path.length && (!g.spot || d > need + 0.6))) { const s = g.spot; this.goal = undefined; this.pk = ''; vx = vz = sp = 0; if (s && d < need + 0.6) { P.facing(Math.atan2(dx, dz)); s.act(); } } else { const [wx, wz] = this.path[0] ?? [g.x, g.z], l2 = Math.hypot(wx - P.p.x, wz - P.p.z) || 1; vx = (wx - P.p.x) / l2; vz = (wz - P.p.z) / l2; sp = this.speed; } } else sp = 0;
      if (sp > 0.3) { const ok = this.slide(P.p, vx * sp * dt, vz * sp * dt); if (!ok && this.goal) { this.pk = ''; if ((this.stuck += dt) > 0.6) { this.goal = undefined; this.stuck = 0; } } else this.stuck = 0; P.facing(Math.atan2(vx, vz)); if (this.dashT <= 0) { if (P.anim.base !== 'run') P.anim.rest('run'); P.anim.speed = 0.75 + sp / this.speed * 0.35; this.step += dt * sp; if (this.step > 1.35) { this.step = 0; sfx('step'); this.fx.add('splat', P.p.clone().setY(0.05), '#120d14', { s0: 0.2, s1: 0.5, d: 0.35, flat: true, r: Math.random() * 6 }); } } }
      else { P.anim.speed = 1; if (P.anim.base !== 'calm') P.anim.rest('calm'); }
      const au = skinOf((this as any).pid, 'aura'); if (au && (this.trail += dt) > 0.13) { this.trail = 0; aura(this.fx, P.p, au.seed); }
      const b = this.bounds, tx = Math.max(b?.x0 ?? -99, Math.min(b?.x1 ?? 99, P.p.x)) * this.camX, tz = Math.max(b?.z0 ?? -99, Math.min(b?.z1 ?? 99, P.p.z)); const q = 1 - Math.exp(-6 * dt); this.look.x += (tx + vx * sp * 0.08 - this.look.x) * q; this.look.z += (tz + vz * sp * 0.08 - this.look.z) * q; U.hero.value.copy(P.p);
    }
    if (this.lamps.length && (this.lampT -= dt) < 0) { this.lampT = 0.25; const c = this.look; lampsAt(this.lamps.length > 8 ? [...this.lamps].sort((a, b) => Math.hypot(a[0] - c.x, a[2] - c.z + 1) - Math.hypot(b[0] - c.x, b[2] - c.z + 1)).slice(0, 8) : this.lamps); }
    this.tick?.(dt); this.zoom += (this.zoomT - this.zoom) * (1 - Math.exp(-4 * dt)); this.shake = Math.max(0, this.shake - dt * 3); const D = this.dist * this.zoom, s = this.shake * 0.25;
    this.cam.position.set(this.look.x + (Math.random() - .5) * s, this.look.y + Math.sin(this.pitch) * D + (Math.random() - .5) * s, this.look.z + Math.cos(this.pitch) * D); this.cam.lookAt(this.look.x, this.look.y, this.look.z); this.cam.updateMatrixWorld();
    this.view.setFromProjectionMatrix(this.vm.multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse));
    for (const a of this.actors) { const d = Math.hypot(a.p.x - this.look.x, a.p.z - this.look.z); this.ball.center.set(a.p.x, a.h * 0.5, a.p.z); this.ball.radius = a.h * 0.5 + 1.7; const vis = d < 15 && this.view.intersectsSphere(this.ball); if (vis && !a.group.visible) a.rig.reset(); a.group.visible = vis; if (!vis) continue; if (a !== P && a.h < 2.6) a.far = this.zoom > 0.93 && d > (a.far ? 2.6 : 3.1), a.chara.lod(a.far ? 2 : 1); // out of frame, shadow included: neither moved nor drawn
      a.gaze = a !== P && P && !a.mob && d < 7 && Math.hypot(a.p.x - P.p.x, a.p.z - P.p.z) < 3.6 ? P.p : undefined; a.tint(U.fog.value, Math.max(0, Math.min(0.94, (Math.hypot(a.p.x - U.hero.value.x, a.p.z - U.hero.value.z) - U.fogR.value.x) / (U.fogR.value.y - U.fogR.value.x) * 1.0))); a.update(dt); } this.fx.update(dt, this.cam);
  }
  private view = new THREE.Frustum(); private vm = new THREE.Matrix4(); private ball = new THREE.Sphere();
  focus(): [THREE.Vector3, number] { return [this.look, 8.4 * Math.min(1, this.zoom + 0.1)]; }
  dispose() { for (const a of this.actors) a.dispose(); this.scene.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose?.(); }); }
}
export function aura(fx: Fx, p: THREE.Vector3, seed: number) {
  const c = inkColor(seed), k = auraKind(seed), at = p.clone().add(new THREE.Vector3((Math.random() - .5) * 1.1, Math.random() * 1.5, (Math.random() - .5) * .3));
  if (k === 'Letters') fx.add('glyph', at, c, { s0: .1, s1: .42, d: .9, v: [0, 1, 0], vr: 2, r: Math.random() }); else if (k === 'Sparks') fx.add('cross', at, c, { s0: .5, s1: .05, d: .6, vr: 4 }); else if (k === 'Pages') fx.add('page', at, c, { s0: .36, s1: .12, d: 1, v: [.6, .9, 0], vr: 4 });
  else if (k === 'Drops') fx.add('drop', at, c, { s0: .3, s1: .05, d: .7, g: -5 }); else if (k === 'Rings') fx.add('ring', p.clone().setY(.08), c, { s0: .3, s1: 1.7, d: .8, flat: true }); else fx.add('shard', at, c, { s0: .46, s1: .1, d: .7, v: [0, 1.6, 0], r: Math.random() * 6 });
}
const MOTIF: Record<string, [Parameters<Fx['add']>[0], number, number]> = { Letters: ['glyph', 0.34, 1.2], Sparks: ['cross', 0.42, 3], Pages: ['page', 0.3, 2.4], Drops: ['drop', 0.28, 0], Rings: ['ring', 0.3, 0], Shards: ['shard', 0.4, 1.6] };
/** The aura of someone standing their ground (battle): a circle of ink underfoot that keeps pulsing, and its own signs climbing around the body.
 *  `c` is the wearer's clock; `up` is how tall they stand; `on` when it is their turn. */
export function auraStand(fx: Fx, p: THREE.Vector3, k: { seed: number; rarity: number }, c: { t: number; a: number; r: number }, dt: number, up: number, on: boolean) {
  const col = inkColor(k.seed), [m, size, vr] = MOTIF[auraKind(k.seed)] ?? MOTIF.Shards, arms = k.rarity >= 2 ? 3 : 2, big = (0.85 + k.rarity * 0.1) * (on ? 1.25 : 1); c.t += dt; c.a -= dt; c.r -= dt; const g = p.clone().setY(p.y + 0.06);
  if (c.r <= 0) { c.r = on ? 0.8 : 1.3; fx.add('ring', g, col, { s0: 1.1 * big, s1: 2.5 * big, d: 1.25, flat: true }); }
  if (c.a > 0) return; c.a = on ? 0.085 : 0.12; fx.add('ring', g, col, { s0: 1.25 * big, s1: 1.3 * big, d: 0.3, flat: true });
  for (let i = 0; i < arms; i++) { const q = (c.t * 0.42 + i / arms) % 1, a = c.t * 2.3 + i * 6.283 / arms, R = 0.62 * (1 - q * 0.35); fx.add(m, new THREE.Vector3(p.x + Math.cos(a) * R, p.y + 0.1 + q * up, p.z + Math.sin(a) * R), col, { s0: size * big, s1: size * 0.25, d: 0.62, v: [0, 0.35, 0], vr, r: vr ? a : 0 }); }
}
