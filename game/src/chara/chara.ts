import * as THREE from 'three';
import type { V3 } from './base';
import { inkMats, palTex, type Mat, type ViewU } from './ink';
import { CAST } from './view3';

export interface Spring { bones: number[]; stiff: number; drag: number; grav: number; r: number; tail: V3; wind: number }
export interface JointDef { name: string; parent: number; p: V3 }
export interface Baked { geo: THREE.BufferGeometry; /** index buffers, detailed to coarse, sharing the vertices */ lods?: THREE.BufferAttribute[]; bones: JointDef[]; springs: Spring[]; mats: Mat[]; names: string[]; face: THREE.Texture; faceAt: [number, number]; faceP: Float32Array; morph: { i: Uint16Array; d: Float32Array }[]; ex: string[]; h: number; headC: THREE.Vector3; tris: number; user: Record<string, number>; /** bodies alive right now; at zero the painted face (5 MB on the GPU) is let go, and sent again if they return */ uses?: number }

const NONE = new THREE.Color(1, 1, 1);
/** three throws a shader away with the last body that wore it, and builds it again for the next: a stall at every change of scene. The first body of each view leaves its materials behind, and the shaders with them. */
const first = new WeakSet<ViewU>();
/** Live instance: skeleton, materials, expression state. */
export class Chara {
  root = new THREE.Group(); mesh: THREE.SkinnedMesh; line: THREE.SkinnedMesh; shade: THREE.SkinnedMesh; bones: THREE.Bone[] = []; ix = new Map<string, number>(); own; pal: THREE.DataTexture; private exKey = ''; geo: THREE.BufferGeometry; private gl: THREE.BufferGeometry; private gs: THREE.BufferGeometry; skel: THREE.Skeleton; /** false = the bones have not moved since they were last sent to the GPU (only an Actor ever says so) */ moved = true; quiet = false; private level = -1;
  constructor(public b: Baked, v: ViewU, mats?: Mat[], lod = 0) {
    b.uses = (b.uses ?? 0) + 1; b.bones.forEach((d, i) => { const o = new THREE.Bone(); o.name = d.name; this.ix.set(d.name, i); const q = d.parent < 0 ? [0, 0, 0] : b.bones[d.parent].p; o.position.set(d.p[0] - q[0], d.p[1] - q[1], d.p[2] - q[2]); if (d.parent < 0) this.root.add(o); else this.bones[d.parent].add(o); this.bones.push(o); });
    if (!first.has(v)) { first.add(v); this.stays = true; }
    this.skel = new THREE.Skeleton(this.bones, b.bones.map(d => new THREE.Matrix4().makeTranslation(-d.p[0], -d.p[1], -d.p[2]))); const send = this.skel.update.bind(this.skel); this.skel.update = () => { if (this.moved || !this.skel.boneTexture) send(); if (this.quiet) this.moved = false; }; this.pal = palTex(mats ?? b.mats); const M = inkMats(v, this.pal, b.face, b.headC); this.own = { ...M.own, fl: M.line.uniforms.fl };
    const pos = b.faceAt[1] ? (b.geo.attributes.position as THREE.BufferAttribute).clone() : b.geo.attributes.position, mk = () => { const g = new THREE.BufferGeometry(); for (const k in b.geo.attributes) g.setAttribute(k, k === 'position' ? pos : b.geo.attributes[k]); g.boundingSphere = b.geo.boundingSphere; return g; }; this.geo = mk(); this.gl = mk(); this.gs = mk();
    this.mesh = new THREE.SkinnedMesh(this.geo, M.main); this.line = new THREE.SkinnedMesh(this.gl, M.line); this.shade = new THREE.SkinnedMesh(this.gs, CAST); this.lod(lod); for (const m of [this.mesh, this.line, this.shade]) { m.frustumCulled = false; m.bind(this.skel, new THREE.Matrix4()); this.root.add(m); } this.line.renderOrder = 1; this.shade.layers.set(1); void NONE;
  }
  /** 0 = portrait, 1 = battle and exploration, 2 = crowd. */
  lod(n: number) { if (n === this.level) return; this.level = n; const L = this.b.lods, at = (i: number) => { if (!L) return this.b.geo.index; let b = L[0]; for (let j = 1; j <= Math.min(i, L.length - 1); j++) if (L[j].count < b.count) b = L[j]; return b; }; this.geo.setIndex(at(n)!); this.gl.setIndex(at(n)!); this.gs.setIndex(at(Math.max(1, n + 1))!); }
  dye(m: Mat[]) { palTex(m, this.pal); }
  bone(n: string) { return this.bones[this.ix.get(n)!]; }
  /** Applies expression weights on the CPU, only when they change. */
  express(w: Record<string, number>) {
    const k = this.b.ex.map(e => Math.round((w[e] ?? 0) * 40)).join(); if (k === this.exKey || !this.b.faceAt[1]) return; this.exKey = k; const A = this.geo.attributes.position as THREE.BufferAttribute, P = A.array as Float32Array, [o] = this.b.faceAt; P.set(this.b.faceP, o * 3);
    this.b.ex.forEach((e, j) => { const v = w[e] ?? 0; if (Math.abs(v) < 0.01) return; const { i, d } = this.b.morph[j]; for (let q = 0; q < i.length; q++) { const t = (o + i[q]) * 3; P[t] += d[q * 3] * v; P[t + 1] += d[q * 3 + 1] * v; P[t + 2] += d[q * 3 + 2] * v; } }); A.clearUpdateRanges(); A.addUpdateRange(o * 3, this.b.faceAt[1] * 3); A.needsUpdate = true;
  }
  private gone = false; private stays = false;
  dispose() { if (this.gone) return; this.gone = true; if (!--this.b.uses!) this.b.face.dispose(); for (const g of [this.geo, this.gl, this.gs]) { g.setIndex(null); g.dispose(); } if (!this.stays) { (this.mesh.material as THREE.Material).dispose(); (this.line.material as THREE.Material).dispose(); } this.pal.dispose(); this.skel.dispose(); this.root.removeFromParent(); }
}
