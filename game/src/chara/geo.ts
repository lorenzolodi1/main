import * as THREE from 'three';
import type { V3 } from './base';
export type Field = (x: number, y: number, z: number) => number;
export type Wt = readonly (readonly [bone: number, w: number])[];
export const clamp = (v: number, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const nrm = (a: V3): V3 => mul(a, 1 / (len(a) || 1));
export const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** Editable mesh. Everything a character wears is one of these before being merged into a single draw call. */
export class Geo {
  P: number[] = []; J: number[] = []; W: number[] = []; I: number[] = []; M: number[] = []; /** ambient shade 0..1, outline width 0..1, fold strength 0..1 */ A: number[] = []; L: number[] = []; F: number[] = [];
  get n() { return this.P.length / 3; }
  static from(P: ArrayLike<number>, J: ArrayLike<number>, W: ArrayLike<number>, I: ArrayLike<number>, m = 0) { const g = new Geo(); g.P = Array.from(P); g.J = Array.from(J); g.W = Array.from(W, v => v / 255); g.I = Array.from(I); const n = g.n; g.M = new Array(n).fill(m); g.A = new Array(n).fill(1); g.L = new Array(n).fill(1); g.F = new Array(n).fill(0); return g; }
  clone() { const g = new Geo(); for (const k of ['P', 'J', 'W', 'I', 'M', 'A', 'L', 'F'] as const) g[k] = this[k].slice(); return g; }
  v(p: V3, w: Wt, m = 0, a = 1, l = 1, f = 0): number {
    this.P.push(p[0], p[1], p[2]); let q = [...w].filter(x => x[1] > 0.001).sort((x, y) => y[1] - x[1]).slice(0, 4); const s = q.reduce((t, x) => t + x[1], 0) || 1; while (q.length < 4) q.push([0, 0]);
    for (const x of q) { this.J.push(x[0]); this.W.push(x[1] / s); } this.M.push(m); this.A.push(a); this.L.push(l); this.F.push(f); return this.n - 1;
  }
  tri(a: number, b: number, c: number) { this.I.push(a, b, c); } quad(a: number, b: number, c: number, d: number) { this.I.push(a, b, c, a, c, d); }
  p(i: number): V3 { return [this.P[i * 3], this.P[i * 3 + 1], this.P[i * 3 + 2]]; }
  add(g: Geo) { const o = this.n; for (const k of ['P', 'J', 'W', 'M', 'A', 'L', 'F'] as const) { const s = g[k], d = this[k]; for (let i = 0; i < s.length; i++) d.push(s[i]); } for (const i of g.I) this.I.push(i + o); return this; }
  all(o: { m?: number; a?: number; l?: number; f?: number }) { const n = this.n; if (o.m !== undefined) this.M = new Array(n).fill(o.m); if (o.a !== undefined) this.A = new Array(n).fill(o.a); if (o.l !== undefined) this.L = new Array(n).fill(o.l); if (o.f !== undefined) this.F = new Array(n).fill(o.f); return this; }
  private dup(i: number) { for (let a = 0; a < 3; a++) this.P.push(this.P[i * 3 + a]); for (let a = 0; a < 4; a++) { this.J.push(this.J[i * 4 + a]); this.W.push(this.W[i * 4 + a]); } this.M.push(this.M[i]); this.A.push(this.A[i]); this.L.push(this.L[i]); this.F.push(this.F[i]); return this.n - 1; }
  private lerp(a: number, b: number, t: number): number {
    const m = new Map<number, number>(); for (let k = 0; k < 4; k++) { m.set(this.J[a * 4 + k], (m.get(this.J[a * 4 + k]) ?? 0) + this.W[a * 4 + k] * (1 - t)); m.set(this.J[b * 4 + k], (m.get(this.J[b * 4 + k]) ?? 0) + this.W[b * 4 + k] * t); }
    const pa = this.p(a), pb = this.p(b), L = (k: 'A' | 'L' | 'F') => mix(this[k][a], this[k][b], t); return this.v([mix(pa[0], pb[0], t), mix(pa[1], pb[1], t), mix(pa[2], pb[2], t)], [...m], this.M[a], L('A'), L('L'), L('F'));
  }
  /** Splits triangles along f = 0. Returns the set of triangles on the positive side. */
  private split(f: Field): { pos: number[]; neg: number[] } {
    const n = this.n, d = new Array<number>(n); for (let i = 0; i < n; i++) { const v = f(this.P[i * 3], this.P[i * 3 + 1], this.P[i * 3 + 2]); d[i] = Math.abs(v) < 1e-5 ? 1e-5 : v; }
    const cut = new Map<number, number>(), C = (a: number, b: number) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; let q = cut.get(k); if (q === undefined) { q = this.lerp(a, b, d[a] / (d[a] - d[b])); cut.set(k, q); } return q; }, pos: number[] = [], neg: number[] = [], I = this.I;
    for (let i = 0; i < I.length; i += 3) {
      const t = [I[i], I[i + 1], I[i + 2]], s = t.map(v => d[v] > 0), c = +s[0] + +s[1] + +s[2]; if (c === 3) { pos.push(...t); continue; } if (c === 0) { neg.push(...t); continue; }
      const k = c === 1 ? s.indexOf(true) : s.indexOf(false), a = t[k], b = t[(k + 1) % 3], e = t[(k + 2) % 3], ab = C(a, b), ae = C(a, e), one = c === 1 ? pos : neg, two = c === 1 ? neg : pos; one.push(a, ab, ae); two.push(ab, b, e, ab, e, ae);
    }
    return { pos, neg };
  }
  private compact() { const m = new Map<number, number>(), g = new Geo(); for (const i of this.I) { let q = m.get(i); if (q === undefined) { q = g.n; m.set(i, q); for (let a = 0; a < 3; a++) g.P.push(this.P[i * 3 + a]); for (let a = 0; a < 4; a++) { g.J.push(this.J[i * 4 + a]); g.W.push(this.W[i * 4 + a]); } g.M.push(this.M[i]); g.A.push(this.A[i]); g.L.push(this.L[i]); g.F.push(this.F[i]); } g.I.push(q); } Object.assign(this, { P: g.P, J: g.J, W: g.W, I: g.I, M: g.M, A: g.A, L: g.L, F: g.F }); return this; }
  clip(f: Field) { this.I = this.split(f).pos; return this.compact(); }
  /** Gives everything where f > 0 another material, with a perfectly clean edge. */
  paint(f: Field, m: number, o: { a?: number; f?: number } = {}) { const { pos, neg } = this.split(f), map = new Map<number, number>(), q = pos.map(i => { let k = map.get(i); if (k === undefined) { k = this.dup(i); this.M[k] = m; if (o.a !== undefined) this.A[k] = o.a; if (o.f !== undefined) this.F[k] = o.f; map.set(i, k); } return k; }); this.I = [...neg, ...q]; return this.compact(); }
  shade(f: (x: number, y: number, z: number) => number) { for (let i = 0; i < this.n; i++) this.A[i] *= f(this.P[i * 3], this.P[i * 3 + 1], this.P[i * 3 + 2]); return this; }
  fold(f: number | Field) { for (let i = 0; i < this.n; i++) this.F[i] = typeof f === 'number' ? f : f(this.P[i * 3], this.P[i * 3 + 1], this.P[i * 3 + 2]); return this; }
  /** Welds by position and returns group ids, so painted seams still move and shade together. */
  groups(): { g: Int32Array; c: number } { const k = new Map<string, number>(), g = new Int32Array(this.n); let c = 0; for (let i = 0; i < this.n; i++) { const s = `${Math.round(this.P[i * 3] * 2e4)},${Math.round(this.P[i * 3 + 1] * 2e4)},${Math.round(this.P[i * 3 + 2] * 2e4)}`; let q = k.get(s); if (q === undefined) { q = c++; k.set(s, q); } g[i] = q; } return { g, c }; }
  normals(): Float32Array {
    const { g, c } = this.groups(), N = new Float64Array(c * 3), P = this.P, I = this.I;
    for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, d = I[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[d] - P[a], vy = P[d + 1] - P[a + 1], vz = P[d + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const k of [I[i], I[i + 1], I[i + 2]]) { const q = g[k] * 3; N[q] += x; N[q + 1] += y; N[q + 2] += z; } }
    const o = new Float32Array(this.n * 3); for (let i = 0; i < this.n; i++) { const q = g[i] * 3, l = Math.hypot(N[q], N[q + 1], N[q + 2]) || 1; o[i * 3] = N[q] / l; o[i * 3 + 1] = N[q + 1] / l; o[i * 3 + 2] = N[q + 2] / l; } return o;
  }
  offset(d: number | Field) { const N = this.normals(), P = this.P; for (let i = 0; i < this.n; i++) { const k = typeof d === 'number' ? d : d(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); for (let a = 0; a < 3; a++) P[i * 3 + a] += N[i * 3 + a] * k; } return this; }
  move(f: (p: V3, i: number) => V3) { for (let i = 0; i < this.n; i++) { const q = f(this.p(i), i); this.P[i * 3] = q[0]; this.P[i * 3 + 1] = q[1]; this.P[i * 3 + 2] = q[2]; } return this; }
  weight(f: (p: V3) => Wt | undefined) { for (let i = 0; i < this.n; i++) { const w = f(this.p(i)); if (!w) continue; const q = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), s = q.reduce((t, x) => t + x[1], 0) || 1; for (let k = 0; k < 4; k++) { this.J[i * 4 + k] = q[k]?.[0] ?? 0; this.W[i * 4 + k] = (q[k]?.[1] ?? 0) / s; } } return this; }
  /** Laplacian relaxation: turns skin into cloth by forgetting anatomy. */
  relax(it: number, k = 0.5, where?: Field) {
    const { g, c } = this.groups(), nb: Set<number>[] = Array.from({ length: c }, () => new Set()), I = this.I, edge = new Map<string, number>(); for (let i = 0; i < I.length; i += 3) for (let e = 0; e < 3; e++) { const a = g[I[i + e]], b = g[I[i + (e + 1) % 3]]; if (a === b) continue; nb[a].add(b); nb[b].add(a); const q = a < b ? a + ',' + b : b + ',' + a; edge.set(q, (edge.get(q) ?? 0) + 1); }
    const fix = new Uint8Array(c); for (const [q, v] of edge) if (v === 1) for (const s of q.split(',')) fix[+s] = 1; let X = new Float64Array(c * 3); for (let i = 0; i < this.n; i++) for (let a = 0; a < 3; a++) X[g[i] * 3 + a] = this.P[i * 3 + a]; const wt = new Float32Array(c).fill(k); if (where) for (let q = 0; q < c; q++) wt[q] *= clamp(where(X[q * 3], X[q * 3 + 1], X[q * 3 + 2]));
    for (let t = 0; t < it; t++) { const Y = X.slice(); for (let q = 0; q < c; q++) { if (fix[q] || !wt[q]) continue; let x = 0, y = 0, z = 0; for (const r of nb[q]) { x += X[r * 3]; y += X[r * 3 + 1]; z += X[r * 3 + 2]; } const s = nb[q].size || 1; Y[q * 3] = mix(X[q * 3], x / s, wt[q]); Y[q * 3 + 1] = mix(X[q * 3 + 1], y / s, wt[q]); Y[q * 3 + 2] = mix(X[q * 3 + 2], z / s, wt[q]); } X = Y; }
    for (let i = 0; i < this.n; i++) for (let a = 0; a < 3; a++) this.P[i * 3 + a] = X[g[i] * 3 + a]; return this;
  }
  /** Turns open borders inwards so cloth has thickness. */
  rim(t: number, m?: number, a = 0.45) {
    const { g } = this.groups(), I = this.I, N = this.normals(), E = new Map<string, [number, number, number]>(); for (let i = 0; i < I.length; i += 3) for (let e = 0; e < 3; e++) { const x = I[i + e], y = I[i + (e + 1) % 3], q = g[x] < g[y] ? g[x] + ',' + g[y] : g[y] + ',' + g[x], o = E.get(q); if (o) o[2]++; else E.set(q, [x, y, 1]); }
    const inn = new Map<number, number>(), D = (i: number) => { const q = g[i]; let r = inn.get(q); if (r === undefined) { r = this.dup(i); for (let k = 0; k < 3; k++) this.P[r * 3 + k] -= N[i * 3 + k] * t; if (m !== undefined) this.M[r] = m; this.A[r] = a; inn.set(q, r); } return r; };
    for (const [x, y, c] of [...E.values()]) if (c === 1) { const p = this.dup(x), q = this.dup(y); if (m !== undefined) { this.M[p] = this.M[q] = m; } this.I.push(p, D(x), q, q, D(x), D(y)); } return this;
  }
  mirror(swap: (b: number) => number) { const g = this.clone(); for (let i = 0; i < g.n; i++) g.P[i * 3] *= -1; g.J = g.J.map(swap); for (let i = 0; i < g.I.length; i += 3) { const t = g.I[i]; g.I[i] = g.I[i + 1]; g.I[i + 1] = t; } return g; }
  apply(m: THREE.Matrix4) { const v = new THREE.Vector3(); for (let i = 0; i < this.n; i++) { v.set(this.P[i * 3], this.P[i * 3 + 1], this.P[i * 3 + 2]).applyMatrix4(m); this.P[i * 3] = v.x; this.P[i * 3 + 1] = v.y; this.P[i * 3 + 2] = v.z; } if (m.determinant() < 0) for (let i = 0; i < this.I.length; i += 3) { const t = this.I[i]; this.I[i] = this.I[i + 1]; this.I[i + 1] = t; } return this; }
  at(x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s: number | V3 = 1) { const k = typeof s === 'number' ? [s, s, s] : s; return this.apply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(k[0], k[1], k[2]))); }
}

/** Closed thin solid from a parametric sheet: capes, coat tails, skirts, collars. */
export interface SheetO { u: number; v: number; at: (u: number, v: number) => V3; w: (u: number, v: number, p: V3) => Wt; t?: number; m: number; in?: number; closed?: boolean; f?: number; trim?: { m: number; e: number; w?: number }; a?: (u: number, v: number) => number; flip?: boolean }
function sheet0(o: SheetO): Geo {
  const g = new Geo(), tw = o.trim ? o.trim.w ?? 0.03 : 0, V = o.v + (tw ? 1 : 0), U = o.u + (tw && !o.closed ? 2 : 0), t = o.t ?? 0.006, P: V3[][] = [], sgn = o.flip ? -1 : 1, tu = tw * 0.55, pu = (i: number) => !tw || o.closed ? i / U : i === 0 ? 0 : i === U ? 1 : tu + (1 - 2 * tu) * (i - 1) / (U - 2), pv = (j: number) => !tw ? j / V : j === V ? 1 : (1 - tw) * j / (V - 1);
  for (let j = 0; j <= V; j++) { const r: V3[] = []; for (let i = 0; i <= U; i++) r.push(o.at(pu(i), pv(j))); P.push(r); }
  const nor = (i: number, j: number): V3 => { const c = !!o.closed, i0 = c ? (i - 1 + U) % U : Math.max(0, i - 1), i1 = c ? (i + 1) % U : Math.min(U, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(V, j + 1); return nrm(mul(cross(sub(P[j1][i], P[j0][i]), sub(P[j][i1], P[j][i0])), sgn)); };
  const tr = o.trim, isT = (i: number, j: number) => !!tr && (j >= V - tr.e || (!o.closed && (i < tr.e || i >= U - tr.e)));
  for (const side of [0, 1]) for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const m = side ? (o.in ?? o.m) : isT(i, j) ? tr!.m : o.m, q = ([[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as const).map(([a, b]) => { const k = `${side},${a},${b},${m}`; let r = seen.get(k); if (r === undefined) { const n = nor(o.closed ? a % U : a, b), p = add(P[b][a], n, side ? -t / 2 : t / 2); r = g.v(p, o.w(pu(a), pv(b), P[b][a]), m, (o.a?.(pu(a), pv(b)) ?? 1) * (side ? 0.62 : 1), 1, side ? 0 : o.f ?? 0.5); seen.set(k, r); } return r; }); if ((side === 0) === (sgn > 0)) g.quad(q[0], q[3], q[2], q[1]); else g.quad(q[0], q[1], q[2], q[3]); }
  // edges
  const E = (a: [number, number], b: [number, number]) => { const m = tr ? tr.m : o.m, v = (s: number, [i, j]: [number, number]) => { const n = nor(o.closed ? i % U : i, j); return g.v(add(P[j][i], n, s ? -t / 2 : t / 2), o.w(pu(i), pv(j), P[j][i]), m, 1, 1, 0); }, q = [v(0, a), v(1, a), v(1, b), v(0, b)]; if (sgn > 0) g.quad(q[0], q[1], q[2], q[3]); else g.quad(q[3], q[2], q[1], q[0]); };
  for (let i = 0; i < U; i++) { E([i, V], [i + 1, V]); E([i + 1, 0], [i, 0]); } if (!o.closed) for (let j = 0; j < V; j++) { E([0, j], [0, j + 1]); E([U, j + 1], [U, j]); } return g;
}
const seen = new Map<string, number>();
export function cloth(o: SheetO): Geo { seen.clear(); return sheet0(o); }

/** Swept tube with elliptical, optionally ridged section: hair locks, cords, handles, horns. */
export interface TubeO { path: V3[]; r: (t: number) => number; flat?: number; sides?: number; up?: V3 | ((t: number) => V3); w: Wt | ((t: number) => Wt); m: number; l?: (t: number) => number; a?: (t: number) => number; ridge?: number; twist?: number; cap?: boolean }
export function tube(o: TubeO): Geo {
  const g = new Geo(), n = o.path.length, S = o.sides ?? 6, flat = o.flat ?? 1, W = (t: number) => typeof o.w === 'function' ? o.w(t) : o.w; let up: V3 = typeof o.up === 'function' ? o.up(0) : o.up ?? [0, 1, 0]; const ring: number[][] = [];
  for (let k = 0; k < n; k++) {
    const t = k / (n - 1), T = nrm(sub(o.path[Math.min(n - 1, k + 1)], o.path[Math.max(0, k - 1)])); if (typeof o.up === 'function') up = o.up(t); let X = cross(up, T); if (len(X) < 1e-3) X = cross([1, 0.1, 0], T); X = nrm(X); const Y = nrm(cross(T, X)); if (typeof o.up !== 'function') up = Y;
    const r = o.r(t), row: number[] = []; if (r < 1e-4) { const i = g.v(o.path[k], W(t), o.m, o.a?.(t) ?? 1, o.l?.(t) ?? 1); ring.push(new Array(S).fill(i)); continue; }
    for (let s = 0; s < S; s++) { const a = (s / S) * Math.PI * 2 + (o.twist ?? 0) * t, c = Math.cos(a), d = Math.sin(a), rr = o.ridge && d > 0.9 ? 1 + o.ridge : 1; row.push(g.v(add(add(o.path[k], X, c * r), Y, d * r * flat * rr), W(t), o.m, o.a?.(t) ?? 1, o.l?.(t) ?? 1)); } ring.push(row);
  }
  for (let k = 0; k < n - 1; k++) for (let s = 0; s < S; s++) { const a = ring[k][s], b = ring[k][(s + 1) % S], c = ring[k + 1][(s + 1) % S], d = ring[k + 1][s]; if (a !== b) g.tri(a, b, c); if (c !== d) g.tri(a, c, d); }
  if (o.cap !== false) { for (const [k, f] of [[0, false], [n - 1, true]] as const) { const R = ring[k]; if (R[0] === R[1]) continue; const i = g.v(o.path[k], W(k / (n - 1)), o.m, o.a?.(k ? 1 : 0) ?? 1, o.l?.(k ? 1 : 0) ?? 1); for (let s = 0; s < S; s++) f ? g.tri(i, R[s], R[(s + 1) % S]) : g.tri(i, R[(s + 1) % S], R[s]); } }
  return g;
}
/** Flat plate with bevel from a 2D outline (blades, buckles, badges). Lies in XY, thickness along Z. */
export function plate(pts: [number, number][], t: number, w: Wt, m: number, o: { bevel?: number; edge?: number; holes?: [number, number][][]; a?: number } = {}): Geo {
  const g = new Geo(), c = pts.map(p => new THREE.Vector2(...p)); if (THREE.ShapeUtils.isClockWise(c)) c.reverse(); const H = (o.holes ?? []).map(h => { const q = h.map(p => new THREE.Vector2(...p)); if (!THREE.ShapeUtils.isClockWise(q)) q.reverse(); return q; }), b = o.bevel ?? 0;
  const inset = (L: THREE.Vector2[], d: number) => L.map((p, i) => { const a = L[(i - 1 + L.length) % L.length], e = L[(i + 1) % L.length], n1 = new THREE.Vector2(-(p.y - a.y), p.x - a.x).normalize(), n2 = new THREE.Vector2(-(e.y - p.y), e.x - p.x).normalize(), n = n1.clone().add(n2), l = n.length() || 1; n.multiplyScalar(1 / l); const k = d / Math.max(0.45, n.dot(n1)); return p.clone().addScaledVector(n, k); });
  const ci = b ? inset(c, b) : c, Hi = b ? H.map(h => inset(h, b)) : H, T = THREE.ShapeUtils.triangulateShape(ci, Hi), all = [ci, ...Hi].flat(), a = o.a ?? 1; for (const s of [1, -1]) { const i0 = g.n; for (const p of all) g.v([p.x, p.y, (s * t) / 2], w, m, a); for (const q of T) s > 0 ? g.tri(i0 + q[0], i0 + q[1], i0 + q[2]) : g.tri(i0 + q[2], i0 + q[1], i0 + q[0]); }
  const em = o.edge ?? m, wall = (A: THREE.Vector2[], za: number, B: THREE.Vector2[], zb: number) => { for (let i = 0; i < A.length; i++) { const k = (i + 1) % A.length, q = [g.v([A[i].x, A[i].y, za], w, em, a), g.v([A[k].x, A[k].y, za], w, em, a), g.v([B[k].x, B[k].y, zb], w, em, a), g.v([B[i].x, B[i].y, zb], w, em, a)]; g.quad(q[0], q[1], q[2], q[3]); } };
  for (const [O, N] of [[c, ci], ...H.map((h, i) => [h, Hi[i]])] as [THREE.Vector2[], THREE.Vector2[]][]) { if (b) { const z = Math.max(0.0002, t * 0.08); wall(N, -t / 2, O, -z / 2); wall(O, -z / 2, O, z / 2); wall(O, z / 2, N, t / 2); } else wall(O, -t / 2, O, t / 2); } return g;
}
/** Solid of revolution around Y. */
export function lathe(prof: [r: number, y: number][], w: Wt, m: number, sides = 12, o: { sx?: number; sz?: number; a?: number } = {}): Geo {
  if (prof[prof.length - 1][1] < prof[0][1]) prof = [...prof].reverse(); const g = new Geo(), R = prof.map(([r, y]) => r < 1e-4 ? new Array<number>(sides).fill(g.v([0, y, 0], w, m, o.a ?? 1)) : Array.from({ length: sides }, (_, s) => { const a = (s / sides) * Math.PI * 2; return g.v([Math.sin(a) * r * (o.sx ?? 1), y, Math.cos(a) * r * (o.sz ?? 1)], w, m, o.a ?? 1); }));
  for (let k = 0; k < R.length - 1; k++) for (let s = 0; s < sides; s++) { const a = R[k][s], b = R[k][(s + 1) % sides], c = R[k + 1][(s + 1) % sides], d = R[k + 1][s]; if (a !== b) g.tri(a, b, c); if (c !== d) g.tri(a, c, d); } return g;
}
export function box(x: number, y: number, z: number, w: Wt, m: number, b = 0): Geo { const h = Math.min(x, y) / 2; return plate([[-x / 2, -y / 2], [x / 2, -y / 2], [x / 2, y / 2], [-x / 2, y / 2]], z, w, m, { bevel: Math.min(b, h * 0.8) }); }
/** Smooth path through points. */
export function curve(p: V3[], n: number): V3[] { const c = new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(...q)), false, 'centripetal'); return c.getPoints(n - 1).map(q => [q.x, q.y, q.z] as V3); }
/** Rotates a part made in local axes so its +Y points along d. */
export function aim(g: Geo, o: V3, d: V3, roll = 0, s = 1) { const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), roll)); return g.apply(new THREE.Matrix4().compose(new THREE.Vector3(...o), q, new THREE.Vector3(s, s, s))); }
