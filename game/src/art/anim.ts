import type { Expr, Pose, Rig } from './figure';

type Key = readonly [t: number, pose: Pose, ease?: 'snap' | 'out' | 'in' | 'io'];
export interface Clip { dur: number; loop?: boolean; keys?: readonly Key[]; fn?: (t: number, s: number) => Pose; rate?: number; expr?: Expr }
const S = Math.sin, TAU = Math.PI * 2;
const E = { snap: (t: number) => 1 - Math.pow(1 - t, 5), out: (t: number) => 1 - Math.pow(1 - t, 2.4), in: (t: number) => t * t * t, io: (t: number) => t * t * (3 - 2 * t) };

export type Style = 'slash' | 'thrust' | 'smash' | 'cast' | 'punch';
const G: Pose = { hips: { y: 22, r: 0.04 }, torso: { r: 0.1 }, head: { r: -0.1 }, legN: { r: 0.34 }, shinN: { r: 0.12 }, legF: { r: -0.42 }, shinF: { r: 0.38 }, armN: { r: 0.5 }, foreN: { r: -0.95 }, weapon: { r: 1.75 }, armF: { r: -0.55 }, foreF: { r: -0.9 }, off: { r: 1.2 } };
const p = (o: Pose, b: Pose = G): Pose => { const r: Pose = { ...b }; for (const k in o) r[k] = { ...b[k], ...o[k] }; return r; };

export const CLIPS: Record<string, Clip> = {
  idle: { dur: 2.6, loop: true, rate: 9, fn: t => { const a = S(t * TAU), b = S(t * TAU - 0.7); return p({ hips: { y: 20 + a * 3, r: 0.04 }, torso: { r: 0.09 + a * 0.018, sy: 1 + a * 0.008 }, head: { r: -0.1 - b * 0.025 }, armN: { r: 0.5 + b * 0.045 }, foreN: { r: -0.95 + b * 0.05 }, armF: { r: -0.55 - b * 0.04 }, legN: { r: 0.34 - a * 0.01 }, shinN: { r: 0.12 + a * 0.02 } }); } },
  calm: { dur: 3.4, loop: true, rate: 8, fn: t => { const a = S(t * TAU), b = S(t * TAU - 0.8); return { hips: { y: 2 + a * 1.6 }, torso: { r: 0.02 + a * 0.01, sy: 1 + a * 0.007 }, head: { r: -0.02 - b * 0.022 }, legN: { r: 0.09 }, shinN: { r: 0.02 }, legF: { r: -0.11 }, shinF: { r: 0.06 }, armN: { r: 0.16 + b * 0.02 }, foreN: { r: -0.24 + b * 0.02 }, armF: { r: -0.14 - b * 0.02 }, foreF: { r: -0.26 }, weapon: { r: 2.5 }, off: { r: 0.4 } }; } },
  bust: { dur: 3.6, loop: true, rate: 9, fn: t => { const a = S(t * TAU), b = S(t * TAU - 0.9); return { hips: { y: a * 1.4 }, torso: { r: 0.04 + a * 0.008, sy: 1 + a * 0.008 }, head: { r: -0.05 - b * 0.018, y: a * 1.2 }, armN: { r: 0.14 + b * 0.012 }, foreN: { r: -0.1 }, armF: { r: -0.14 }, foreF: { r: -0.1 } }; } },
  run: { dur: 0.52, loop: true, rate: 22, fn: t => { const a = S(t * TAU), c = Math.cos(t * TAU); return { hips: { y: 14 - Math.abs(c) * 16, r: 0.05 }, torso: { r: 0.24 }, head: { r: -0.16 }, legN: { r: a * 0.95 - 0.15 }, shinN: { r: Math.max(0, c) * 1.2 + 0.25 }, legF: { r: -a * 0.95 - 0.15 }, shinF: { r: Math.max(0, -c) * 1.2 + 0.25 }, armN: { r: -a * 0.9 + 0.35 }, foreN: { r: -1.1 }, weapon: { r: 2.9 }, armF: { r: a * 0.9 }, foreF: { r: -1.2 }, off: { r: 0.9 } }; } },
  dash: { dur: 0.3, rate: 30, fn: () => ({ hips: { y: 60, r: 0.3 }, torso: { r: 0.5 }, head: { r: -0.5 }, legN: { r: 1.2 }, shinN: { r: 0.5 }, legF: { r: -1.0 }, shinF: { r: 1.2 }, armN: { r: 1.5 }, foreN: { r: -0.2 }, weapon: { r: 2.6 }, armF: { r: 1.0 }, foreF: { r: -0.4 } }) },
  slash: { dur: 0.95, rate: 40, expr: 'shout', keys: [
    [0, G], [0.3, p({ hips: { x: -34, y: 44, r: -0.08 }, torso: { r: -0.34 }, head: { r: 0.22 }, armN: { r: 2.5 }, foreN: { r: 0.5 }, weapon: { r: 0.5 }, armF: { r: -1.3 }, foreF: { r: -0.3 }, legN: { r: 0.62 }, shinN: { r: 0.4 } }), 'out'],
    [0.42, p({ hips: { x: 70, y: 62, r: 0.16 }, torso: { r: 0.56 }, head: { r: -0.4 }, armN: { r: 5.0 }, foreN: { r: 0.2 }, weapon: { r: 2.3 }, armF: { r: 0.9 }, foreF: { r: -0.4 }, legN: { r: 0.95 }, shinN: { r: 0.2 }, legF: { r: -0.95 }, shinF: { r: 0.9 } }), 'snap'],
    [0.68, p({ hips: { x: 74, y: 66, r: 0.17 }, torso: { r: 0.6 }, head: { r: -0.42 }, armN: { r: 5.35 }, foreN: { r: 0.2 }, weapon: { r: 2.7 }, armF: { r: 1.0 }, legN: { r: 0.97 }, shinN: { r: 0.2 }, legF: { r: -0.97 }, shinF: { r: 0.9 } }), 'out'],
    [1, p({ armN: { r: 0.5 + TAU } }), 'io']] },
  smash: { dur: 1.1, rate: 40, expr: 'shout', keys: [
    [0, G], [0.36, p({ hips: { x: -20, y: -30 }, torso: { r: -0.42 }, head: { r: 0.3 }, armN: { r: 3.0 }, foreN: { r: 0.5 }, weapon: { r: 2.7 }, armF: { r: -2.8 }, foreF: { r: -0.4 }, legN: { r: 0.2 }, shinN: { r: 0.9 }, legF: { r: -0.8 }, shinF: { r: 1.3 } }), 'out'],
    [0.48, p({ hips: { x: 56, y: 92, r: 0.2 }, torso: { r: 0.72 }, head: { r: -0.5 }, armN: { r: 5.1 }, foreN: { r: 0.1 }, weapon: { r: 3.1 }, armF: { r: -0.9 }, foreF: { r: -0.1 }, legN: { r: 0.9 }, shinN: { r: 0.6 }, legF: { r: -1.1 }, shinF: { r: 1.25 } }), 'snap'],
    [0.74, p({ hips: { x: 56, y: 96, r: 0.2 }, torso: { r: 0.76 }, head: { r: -0.5 }, armN: { r: 5.15 }, foreN: { r: 0.1 }, weapon: { r: 3.1 }, armF: { r: -0.9 }, legN: { r: 0.9 }, shinN: { r: 0.6 }, legF: { r: -1.1 }, shinF: { r: 1.25 } })], [1, p({ armN: { r: 0.5 + TAU } }), 'io']] },
  thrust: { dur: 0.9, rate: 40, expr: 'angry', keys: [
    [0, G], [0.3, p({ hips: { x: -46, y: 40 }, torso: { r: -0.2 }, head: { r: 0.1 }, armN: { r: 1.35 }, foreN: { r: -2.2 }, weapon: { r: 2.45 }, armF: { r: -1.3 }, foreF: { r: -0.2 }, legN: { r: 0.6 }, shinN: { r: 0.5 } }), 'out'],
    [0.41, p({ hips: { x: 96, y: 74, r: 0.14 }, torso: { r: 0.4 }, head: { r: -0.36 }, armN: { r: -1.75 }, foreN: { r: -0.12 }, weapon: { r: 3.05 }, armF: { r: 1.3 }, foreF: { r: -0.2 }, legN: { r: 1.1 }, shinN: { r: 0.12 }, legF: { r: -1.05 }, shinF: { r: 1.05 } }), 'snap'],
    [0.7, p({ hips: { x: 100, y: 76, r: 0.14 }, torso: { r: 0.42 }, head: { r: -0.36 }, armN: { r: -1.78 }, foreN: { r: -0.1 }, weapon: { r: 3.05 }, armF: { r: 1.35 }, foreF: { r: -0.2 }, legN: { r: 1.12 }, shinN: { r: 0.12 }, legF: { r: -1.07 }, shinF: { r: 1.05 } })], [1, G, 'io']] },
  punch: { dur: 0.9, rate: 40, expr: 'shout', keys: [
    [0, G], [0.18, p({ torso: { r: -0.15 }, armF: { r: 0.6 }, foreF: { r: -2.0 }, hips: { x: -20, y: 40 } }), 'out'], [0.28, p({ hips: { x: 40, y: 50 }, torso: { r: 0.4 }, armF: { r: -1.7 }, foreF: { r: 0 }, armN: { r: 1.2 }, foreN: { r: -2.0 } }), 'snap'],
    [0.42, p({ hips: { x: 30, y: 60 }, torso: { r: 0.1 }, armN: { r: 1.6 }, foreN: { r: -1.8 }, armF: { r: -0.8 }, foreF: { r: -1.4 } }), 'out'], [0.52, p({ hips: { x: 90, y: 66, r: 0.15 }, torso: { r: 0.62 }, head: { r: -0.4 }, armN: { r: -2.1 }, foreN: { r: 0 }, armF: { r: 1 }, foreF: { r: -1.2 }, legN: { r: 1.0 }, shinN: { r: 0.2 }, legF: { r: -0.9 }, shinF: { r: 0.9 } }), 'snap'],
    [0.74, p({ hips: { x: 92, y: 66, r: 0.15 }, torso: { r: 0.64 }, head: { r: -0.4 }, armN: { r: -2.15 }, foreN: { r: 0 }, armF: { r: 1 }, foreF: { r: -1.2 }, legN: { r: 1.0 }, shinN: { r: 0.2 }, legF: { r: -0.9 }, shinF: { r: 0.9 } })], [1, G, 'io']] },
  cast: { dur: 1.05, rate: 34, expr: 'angry', keys: [
    [0, G], [0.28, p({ hips: { y: 34 }, torso: { r: 0.2 }, head: { r: 0.12 }, armN: { r: 0.9 }, foreN: { r: -1.9 }, armF: { r: -0.2 }, foreF: { r: -1.9 } }), 'out'],
    [0.42, p({ hips: { y: -8 }, torso: { r: -0.16 }, head: { r: -0.12 }, armN: { r: 0.9 }, foreN: { r: -0.3 }, weapon: { r: 1.3 }, armF: { r: -2.2 }, foreF: { r: -0.2 }, off: { r: 2.2 }, legN: { r: 0.22 }, shinN: { r: 0.05 }, legF: { r: -0.3 }, shinF: { r: 0.1 } }), 'snap'],
    [0.76, p({ hips: { y: -10 }, torso: { r: -0.18 }, head: { r: -0.14 }, armN: { r: 0.95 }, foreN: { r: -0.3 }, weapon: { r: 1.25 }, armF: { r: -2.28 }, foreF: { r: -0.2 }, off: { r: 2.2 }, legN: { r: 0.22 }, shinN: { r: 0.05 }, legF: { r: -0.3 }, shinF: { r: 0.1 } })], [1, G, 'io']] },
  hit: { dur: 0.5, rate: 40, expr: 'hurt', keys: [[0, p({ hips: { x: -44, y: 40, r: -0.12 }, torso: { r: -0.45 }, head: { r: 0.5 }, armN: { r: -0.6 }, foreN: { r: -0.8 }, armF: { r: -1.2 }, foreF: { r: -0.5 } })], [0.35, p({ hips: { x: -36, y: 40, r: -0.1 }, torso: { r: -0.38 }, head: { r: 0.4 }, armN: { r: -0.5 }, foreN: { r: -0.8 }, armF: { r: -1.1 } }), 'out'], [1, G, 'io']] },
  ko: { dur: 0.9, rate: 16, expr: 'hurt', fn: t => { const k = Math.min(1, t * 2); return { hips: { x: -20, y: 40 + k * 150, r: -0.1 }, torso: { r: 0.5 * k }, head: { r: 0.45 * k }, legN: { r: 0.25 }, shinN: { r: 1.9 * k }, legF: { r: -1.3 * k }, shinF: { r: 1.9 * k }, armN: { r: -0.3 }, foreN: { r: -0.3 }, weapon: { r: 1.8 }, armF: { r: -0.4 }, foreF: { r: -0.2 }, off: { r: .4 } }; } },
  win: { dur: 3, loop: true, rate: 12, expr: 'smile', fn: t => { const a = S(t * TAU); return { hips: { y: 4 + a * 2 }, torso: { r: -0.08 }, head: { r: 0.02 + a * 0.02 }, legN: { r: 0.16 }, shinN: { r: 0.05 }, legF: { r: -0.2 }, shinF: { r: 0.1 }, armN: { r: 2.5 + a * 0.03 }, foreN: { r: 0.7 }, weapon: { r: 2.7 }, armF: { r: 0.5 }, foreF: { r: -1.7 }, off: { r: 1.4 } }; } },
  // nemici
  mob: { dur: 2.2, loop: true, rate: 12, fn: (t, s) => { const a = S(t * TAU + s), b = S(t * TAU * 2 + s); return { hips: { y: a * 9 }, torso: { r: a * 0.03, sx: 1 - b * 0.012, sy: 1 + b * 0.018 }, head: { x: a * 3, y: b * 2 }, armN: { r: 0.18 + a * 0.12 }, armF: { r: -0.18 - a * 0.12 }, halo: { r: t * TAU * 0.25 }, tail: { r: b * 0.2 }, l0: { r: 1.1 + b * 0.08 }, l1: { r: 0.4 - b * 0.08 }, l2: { r: -0.4 + b * 0.08 }, l3: { r: -1.1 - b * 0.08 }, l4: { r: 1.9 + a * 0.08 }, l5: { r: -1.9 - a * 0.08 } }; } },
  mobAtk: { dur: 0.95, rate: 40, keys: [[0, { armN: { r: 0.2 }, armF: { r: -0.2 } }], [0.34, { hips: { x: 40, y: -10 }, torso: { r: 0.22, sx: 0.92, sy: 1.1 }, armN: { r: 2.2 }, armF: { r: 1.8 } }, 'out'], [0.45, { hips: { x: -110, y: 24 }, torso: { r: -0.34, sx: 1.14, sy: 0.9 }, armN: { r: 0.9 }, armF: { r: 1.1 }, head: { x: -14 } }, 'snap'], [0.7, { hips: { x: -112, y: 24 }, torso: { r: -0.35, sx: 1.1, sy: 0.92 }, armN: { r: 0.7 }, armF: { r: 0.9 }, head: { x: -14 } }], [1, { armN: { r: 0.2 }, armF: { r: -0.2 } }, 'io']] },
  mobHit: { dur: 0.45, rate: 50, keys: [[0, { hips: { x: 60 }, torso: { r: 0.3, sx: 0.86, sy: 1.1 }, armN: { r: -0.6 }, armF: { r: -0.9 } }], [0.3, { hips: { x: 44 }, torso: { r: 0.18, sx: 1.06, sy: 0.95 }, armN: { r: -0.5 }, armF: { r: -0.8 } }, 'out'], [1, { armN: { r: 0.2 }, armF: { r: -0.2 } }, 'io']] },
  mobBreak: { dur: 2.2, loop: true, rate: 14, expr: 'hurt', fn: t => { const a = S(t * TAU); return { hips: { x: 24, y: 40 + a * 4 }, torso: { r: 0.3 + a * 0.02, sy: 0.9 }, head: { y: 6 }, armN: { r: 0.5 }, armF: { r: 0.4 }, l0: { r: 1.5 }, l1: { r: 0.9 }, l2: { r: -0.9 }, l3: { r: -1.5 }, l4: { r: 1.2 }, l5: { r: -1.2 } }; } },
};

const SPRINGY: Record<string, [k: number, amt: number, wob: number]> = { cape: [60, 1.4, 0.09], tail: [70, 1.2, 0.07], hairB: [90, 0.35, 0.02], tails: [80, 0.8, 0.03], skirt: [90, 0.45, 0.018] };
const near = (a: number, to: number) => { let d = (a - to) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return to + d; };

/** Stato animato di un rig: clip + fusione + molle per capelli, code e sciarpe. */
export class Animator {
  pose: Pose = {}; clip = 'idle'; t = 0; base = 'idle'; expr: Expr = 'neutral'; exprLock?: Expr; seed = Math.random() * 6; speed = 1;
  private blink = 1 + Math.random() * 3; private sp: Record<string, { a: number; v: number }> = {}; private lastX = 0; private clock = 0; wind = 0;
  onDone?: () => void;
  constructor(public rig: Rig, base = 'idle') { this.base = this.clip = base; this.t = Math.random() * CLIPS[base].dur; }
  play(clip: string, done?: () => void) { this.clip = clip; this.t = 0; this.onDone = done; for (const k in this.pose) if (this.pose[k].r) this.pose[k].r = near(this.pose[k].r!, 0); }
  rest(base: string) { if (this.base === this.clip) { this.clip = base; } this.base = base; }
  update(dt: number) {
    dt *= this.speed; this.t += dt; this.clock += dt;
    let c = CLIPS[this.clip];
    if (!c.loop && this.t >= c.dur) { if (this.clip === 'ko') this.t = c.dur; else { this.clip = this.base; this.t = 0; c = CLIPS[this.base]; for (const k in this.pose) if (this.pose[k].r) this.pose[k].r = near(this.pose[k].r!, 0); const f = this.onDone; this.onDone = undefined; f?.(); } }
    const u = c.loop ? (this.t / c.dur) % 1 : Math.min(1, this.t / c.dur), target = c.fn ? c.fn(u, this.seed) : this.keyed(c.keys!, u), q = 1 - Math.exp(-(c.rate ?? 14) * dt);
    for (const b of this.rig.bones) {
      const a = (this.pose[b.id] ??= {}), z = target[b.id] ?? {};
      a.r = (a.r ?? 0) + ((z.r ?? 0) - (a.r ?? 0)) * q; a.x = (a.x ?? 0) + ((z.x ?? 0) - (a.x ?? 0)) * q; a.y = (a.y ?? 0) + ((z.y ?? 0) - (a.y ?? 0)) * q;
      a.sx = (a.sx ?? 1) + ((z.sx ?? 1) - (a.sx ?? 1)) * q; a.sy = (a.sy ?? 1) + ((z.sy ?? 1) - (a.sy ?? 1)) * q;
    }
    const hx = this.pose.hips?.x ?? 0, vel = dt > 0 ? (hx - this.lastX) / dt * 0.0016 : 0; this.lastX = hx;
    const lean = (this.pose.torso?.r ?? 0) + (this.pose.head?.r ?? 0) * 0.4;
    for (const id in SPRINGY) if (this.pose[id]) {
      const [k, amt, wob] = SPRINGY[id], s = (this.sp[id] ??= { a: 0, v: 0 }), goal = Math.max(-1.1, Math.min(1.1, -lean * 0.7 + (vel + this.wind) * amt)) + S(this.clock * 2.1 + id.length + this.seed) * wob;
      const d = Math.min(dt, 0.033); s.v += (k * (goal - s.a) - 9 * s.v) * d; s.a += s.v * d; this.pose[id].r = s.a;
    }
    this.blink -= dt; if (this.blink < -0.13) this.blink = 1.6 + Math.random() * 3.6;
    const ex = c.expr ?? this.exprLock ?? 'neutral'; this.expr = this.blink < 0 && (ex === 'neutral' || ex === 'smirk' || ex === 'sad') ? 'blink' : ex;
  }
  private keyed(k: readonly Key[], u: number): Pose {
    let i = 0; while (i < k.length - 2 && u > k[i + 1][0]) i++;
    const [t0, a] = k[i], [t1, b, e] = k[i + 1], f = E[e ?? 'io'](Math.max(0, Math.min(1, (u - t0) / (t1 - t0)))), o: Pose = {};
    for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[id] ?? {}, y = b[id] ?? {}, L = (m: number, n: number) => m + (n - m) * f; o[id] = { r: L(x.r ?? 0, y.r ?? 0), x: L(x.x ?? 0, y.x ?? 0), y: L(x.y ?? 0, y.y ?? 0), sx: L(x.sx ?? 1, y.sx ?? 1), sy: L(x.sy ?? 1, y.sy ?? 1) }; }
    return o;
  }
}

// matrici 2D [a,b,c,d,e,f] come canvas
export type M = [number, number, number, number, number, number];
export function solve(rig: Rig, pose: Pose, headScale = 1): Map<string, M> {
  const out = new Map<string, M>();
  for (const b of rig.bones) {
    const P = b.parent ? out.get(b.parent)! : ([1, 0, 0, 1, 0, 0] as M), q = pose[b.id] ?? {}, hs = b.id === 'head' ? headScale : 1;
    const c = Math.cos(q.r ?? 0), s = S(q.r ?? 0), sx = (q.sx ?? 1) * hs, sy = (q.sy ?? 1) * hs, x = b.x + (q.x ?? 0), y = b.y + (q.y ?? 0);
    const m: M = [c * sx, s * sx, -s * sy, c * sy, x, y];
    out.set(b.id, [P[0] * m[0] + P[2] * m[1], P[1] * m[0] + P[3] * m[1], P[0] * m[2] + P[2] * m[3], P[1] * m[2] + P[3] * m[3], P[0] * m[4] + P[2] * m[5] + P[4], P[1] * m[4] + P[3] * m[5] + P[5]]);
  }
  return out;
}
