import * as THREE from 'three';
import { base, type V3 } from './base';
import { makeBody, swapSide, type Body, type Build } from './body';
import { Geo, hash, len, ss, sub, type Wt } from './geo';
import { Hair, type Chain } from './hair';
import { paintFace, REG, type FaceSpec } from './face';
import { inkMats, palTex, type Mat, type ViewU } from './ink';

export interface Spring { bones: number[]; stiff: number; drag: number; grav: number; r: number; tail: V3; wind: number }
export interface JointDef { name: string; parent: number; p: V3 }
/** Workshop for one character: collects parts, bones and dyes, then bakes one mesh. */
export class Forge {
  B: Body; bones: JointDef[]; mats: Mat[] = []; names: string[] = []; g = new Geo(); springs: Spring[] = []; hair: Hair; face!: FaceSpec; warp?: (p: V3, kind: number) => V3; skinMat = 0; weaponLen = 1; noFace = false; swap: number[];
  constructor(public build: Build) { this.B = makeBody(build); this.bones = this.B.bones.map(b => ({ ...b, p: [...b.p] as V3 })); this.hair = new Hair(this.B); this.bone('R_Weapon', 'R_Hand', this.palm('R')); this.bone('L_Weapon', 'L_Hand', this.palm('L')); this.swap = swapSide(this.bones); }
  palm(s: 'L' | 'R'): V3 { const h = this.B.bones[this.B.id(s + '_Hand')].p, m = this.B.bones[this.B.id(s + '_Middle1')].p; return [h[0] + (m[0] - h[0]) * 0.86, h[1] - 0.02 * this.B.b.hand, h[2] + 0.004]; }
  mat(name: string, m: Mat): number { this.mats.push(m); this.names.push(name); return this.mats.length - 1; }
  /** Declares dyes by name; the name decides the surface. */
  dyes<K extends string>(o: Record<K, string | Mat>): Record<K, number> { const r = {} as Record<K, number>; for (const n in o) { const v = o[n], m: Mat = typeof v === 'string' ? { c: v } : { ...v }; m.k ??= /^hair/.test(n) ? 1 : /^(metal|gold|steel|edge)/.test(n) ? 2 : /^skin/.test(n) ? 3 : /^glow/.test(n) ? 4 : /^(boots|leather|sole|strap)/.test(n) ? 5 : 0; if (m.k === 5) m.g ??= 0.55; r[n] = this.mat(n, m); if (n === 'skin') this.skinMat = r[n]; } return r; }
  /** Depth of the (sculpted) face surface at x, y. */
  faceZ(x: number, y: number): number { const F = base().face, fp = this.B.face; let b = [9, 9, 9], z = [0, 0, 0]; for (let i = 0; i < F.K.length; i++) { if (F.K[i] !== 2) continue; let q: V3 = [fp[i * 3], fp[i * 3 + 1], fp[i * 3 + 2]]; if (q[2] < this.B.headC[2] || Math.abs(q[0] - x) > 0.03 || Math.abs(q[1] - y) > 0.03) continue; if (this.warp) q = this.warp(q, 2); const d = Math.hypot(q[0] - x, q[1] - y); const w = b.indexOf(Math.max(...b)); if (d < b[w]) { b[w] = d; z[w] = q[2]; } } const w = b.map(d => 1 / (d + 0.0008)); return (z[0] * w[0] + z[1] * w[1] + z[2] * w[2]) / (w[0] + w[1] + w[2]); }
  /** Bare skin that stays visible. */
  body(m: number, keep: (x: number, y: number, z: number) => number) { this.add(this.B.skin.clone().clip(keep).all({ m })); }
  id(n: string) { return this.bones.findIndex(b => b.name === n); }
  bone(name: string, parent: string | number, p: V3): number { this.bones.push({ name, parent: typeof parent === 'number' ? parent : this.id(parent), p }); return this.bones.length - 1; }
  /** Spring chain through the given points (first = pivot). */
  chain(name: string, parent: string | number, pts: V3[], o: Partial<Spring> = {}): number[] { const ids: number[] = []; let par = typeof parent === 'number' ? parent : this.id(parent); for (let i = 0; i < pts.length - 1; i++) { par = this.bone(name + i, par, pts[i]); ids.push(par); } this.springs.push({ bones: ids, stiff: o.stiff ?? 0.6, drag: o.drag ?? 0.35, grav: o.grav ?? 0.25, r: o.r ?? 0.02, tail: pts[pts.length - 1], wind: o.wind ?? 1 }); return ids; }
  hairChain(name: string, pts: V3[], o: Partial<Spring> = {}) { const ids = this.chain('h_' + name, 'C_Head', pts, o); let L = 0; for (let i = 1; i < pts.length; i++) L += len(sub(pts[i], pts[i - 1])); this.hair.chains.set(name, { ids, pts, len: L } as Chain); }
  add(g: Geo) { this.g.add(g); return this; }
  both(g: Geo) { this.g.add(g); this.g.add(g.mirror(b => this.swap[b] >= 0 ? this.swap[b] : b)); return this; }
  w(n: string, k = 1): Wt { return [[this.id(n), k]]; }
}
export interface Baked { geo: THREE.BufferGeometry; bones: JointDef[]; springs: Spring[]; mats: Mat[]; names: string[]; face: THREE.Texture; faceAt: [number, number]; faceP: Float32Array; morph: { i: Uint16Array; d: Float32Array }[]; ex: string[]; h: number; headC: THREE.Vector3; build: Build; tris: number; user: Record<string, number> }
export function bake(f: Forge): Baked {
  const G = f.g; G.add(f.hair.g); const N = G.normals(), n = G.n, S = base(), F = S.face, fn = f.noFace ? 0 : F.P.length / 3, T = n + fn, P = new Float32Array(T * 3), nr = new Int8Array(T * 4), on = new Int8Array(T * 4), id = new Uint8Array(T * 4), si = new Uint8Array(T * 4), sw = new Uint8Array(T * 4), uv = new Uint16Array(T * 2);
  const b = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255))), i8 = (v: number) => Math.max(-127, Math.min(127, Math.round(v * 127)));
  for (let i = 0; i < n; i++) { for (let a = 0; a < 3; a++) { P[i * 3 + a] = G.P[i * 3 + a]; nr[i * 4 + a] = on[i * 4 + a] = i8(N[i * 3 + a]); } on[i * 4 + 3] = i8(G.L[i]); id.set([G.M[i], b(G.A[i]), b(G.F[i]), 0], i * 4); let s = 0; for (let a = 0; a < 4; a++) { si[i * 4 + a] = G.J[i * 4 + a]; s += sw[i * 4 + a] = b(G.W[i * 4 + a]); } sw[i * 4] += 255 - s; }
  const morph: Baked['morph'] = [], C = f.B.headC, R = f.B.headR, fp = f.B.face.slice(), I = G.I.slice();
  if (fn) {
    if (f.warp) for (let i = 0; i < fn; i++) { const q = f.warp([fp[i * 3], fp[i * 3 + 1], fp[i * 3 + 2]], F.K[i]); fp.set(q, i * 3); }
    const g = Geo.from(fp, F.J, F.W, F.I), M = g.normals(), eyeY = C[1] - 0.026 * f.B.faceScale;
    for (let i = 0; i < fn; i++) {
      const o = n + i, x = fp[i * 3], y = fp[i * 3 + 1], z = fp[i * 3 + 2], kd = F.K[i]; P.set([x, y, z], o * 3); let a = [(x - C[0]) / R[0], (y - C[1]) / R[1] * 0.55, (z - C[2]) / R[2] + 0.25]; const l = Math.hypot(a[0], a[1], a[2]); const skin = kd === 2, front = skin && z > C[2] + 0.02 && Math.abs(x) < R[0] * 0.86, q = front ? 0.72 : 0; a = a.map((v, e) => v / l * q + M[i * 3 + e] * (1 - q)); const l2 = Math.hypot(a[0], a[1], a[2]) || 1; for (let e = 0; e < 3; e++) { nr[o * 4 + e] = i8(a[e] / l2); on[o * 4 + e] = i8(M[i * 3 + e]); } on[o * 4 + 3] = skin && Math.abs(y - eyeY) > 0.0 ? (front && Math.hypot(Math.abs(x) - 0.033 * f.B.faceScale, y - eyeY) < 0.03 * f.B.faceScale ? 0 : Math.round(100 * (1 - ss(0.55, 0.82, front ? M[i * 3 + 2] : 0)))) : 0;
      const under = skin && y < C[1] - R[1] * 0.93 && z < C[2] + R[2] * 0.62 ? 0.62 : 1; id.set([skin ? 200 : 201, b(under), 0, 0], o * 4); si.set(F.J.subarray(i * 4, i * 4 + 4), o * 4); let s = 0; for (let e = 0; e < 4; e++) { const w = F.W[i * 4 + e]; sw[o * 4 + e] = w; s += w; } sw[o * 4] += 255 - s;
      const r = REG[kd]; uv[o * 2] = Math.round((r[0] + r[2] * F.U[i * 2] / 65535) * 65535); uv[o * 2 + 1] = Math.round((r[1] + r[3] * F.U[i * 2 + 1] / 65535) * 65535);
    }
    for (const i of F.I) I.push(i + n); for (const e of S.ex) { const m = S.morphs[e], d = new Float32Array(m.d.length); for (let i = 0; i < d.length; i++) d[i] = (m.d[i] / 32767) * 0.05 * f.B.faceScale; morph.push({ i: m.i, d }); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 4, true)); g.setAttribute('onor', new THREE.BufferAttribute(on, 4, true)); g.setAttribute('ids', new THREE.BufferAttribute(id, 4)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); g.setAttribute('fuv', new THREE.BufferAttribute(uv, 2, true)); g.setIndex(T > 65535 ? new THREE.BufferAttribute(Uint32Array.from(I), 1) : new THREE.BufferAttribute(Uint16Array.from(I), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, f.build.h * 0.5, 0), f.build.h * 1.6);
  const tex = new THREE.CanvasTexture(f.noFace ? document.createElement('canvas') : paintFace(f.face)); tex.flipY = false; tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  return { geo: g, bones: f.bones, springs: f.springs, mats: f.mats, names: f.names, face: tex, faceAt: [n, fn], faceP: fp, morph, ex: S.ex, h: f.build.h, headC: new THREE.Vector3(...C), build: f.build, tris: I.length / 3, user: { weapon: f.weaponLen } };
}
/** Live instance: skeleton, materials, expression state. */
export class Chara {
  root = new THREE.Group(); mesh: THREE.SkinnedMesh; line: THREE.SkinnedMesh; bones: THREE.Bone[] = []; ix = new Map<string, number>(); own; pal: THREE.DataTexture; ex: Record<string, number> = {}; private exKey = ''; geo: THREE.BufferGeometry; skel: THREE.Skeleton;
  constructor(public b: Baked, v: ViewU, mats?: Mat[]) {
    b.bones.forEach((d, i) => { const o = new THREE.Bone(); o.name = d.name; this.ix.set(d.name, i); const q = d.parent < 0 ? [0, 0, 0] : b.bones[d.parent].p; o.position.set(d.p[0] - q[0], d.p[1] - q[1], d.p[2] - q[2]); if (d.parent < 0) this.root.add(o); else this.bones[d.parent].add(o); this.bones.push(o); });
    this.skel = new THREE.Skeleton(this.bones, b.bones.map(d => new THREE.Matrix4().makeTranslation(-d.p[0], -d.p[1], -d.p[2]))); this.pal = palTex(mats ?? b.mats); const M = inkMats(v, this.pal, b.face, b.headC); this.own = { ...M.own, fl: M.line.uniforms.fl };
    this.geo = new THREE.BufferGeometry(); for (const k in b.geo.attributes) this.geo.setAttribute(k, b.geo.attributes[k]); this.geo.setIndex(b.geo.index); this.geo.boundingSphere = b.geo.boundingSphere; if (b.faceAt[1]) this.geo.setAttribute('position', (b.geo.attributes.position as THREE.BufferAttribute).clone());
    this.mesh = new THREE.SkinnedMesh(this.geo, M.main); this.line = new THREE.SkinnedMesh(this.geo, M.line); for (const m of [this.mesh, this.line]) { m.frustumCulled = false; m.bind(this.skel, new THREE.Matrix4()); this.root.add(m); } this.line.renderOrder = 1;
  }
  dye(m: Mat[]) { palTex(m, this.pal); }
  bone(n: string) { return this.bones[this.ix.get(n)!]; }
  /** Applies expression weights on the CPU, only when they change. */
  express(w: Record<string, number>) {
    const k = this.b.ex.map(e => Math.round((w[e] ?? 0) * 40)).join(); if (k === this.exKey || !this.b.faceAt[1]) return; this.exKey = k; const A = this.geo.attributes.position as THREE.BufferAttribute, P = A.array as Float32Array, [o] = this.b.faceAt; P.set(this.b.faceP, o * 3);
    this.b.ex.forEach((e, j) => { const v = w[e] ?? 0; if (Math.abs(v) < 0.01) return; const { i, d } = this.b.morph[j]; for (let q = 0; q < i.length; q++) { const t = (o + i[q]) * 3; P[t] += d[q * 3] * v; P[t + 1] += d[q * 3 + 1] * v; P[t + 2] += d[q * 3 + 2] * v; } }); A.clearUpdateRanges(); A.addUpdateRange(o * 3, this.b.faceAt[1] * 3); A.needsUpdate = true;
  }
  dispose() { this.geo.dispose(); (this.mesh.material as THREE.Material).dispose(); (this.line.material as THREE.Material).dispose(); this.pal.dispose(); this.skel.dispose(); this.root.removeFromParent(); }
}
export { hash };
