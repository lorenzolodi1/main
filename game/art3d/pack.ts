/** Offline bake: builds every character, bakes occlusion, makes LODs and writes one compressed blob each. */
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { CAST } from '../src/chara/cast1'; import '../src/chara/cast2'; import '../src/chara/cast3'; import '../src/chara/cast4'; import '../src/chara/cast5';
import { bake } from '../src/chara/model';
import type { Baked } from '../src/chara/chara';
import { intake } from './intake.ts';

const DIRS = Array.from({ length: 40 }, (_, i) => { const y = 1 - (i + 0.5) / 40, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
const zz = (v: number) => (v << 1) ^ (v >> 31);
/** Byte planes of per-column deltas: turns smooth attributes into long runs for deflate. */
function planes(a: ArrayLike<number>, n: number, c: number, bytes: 1 | 2): Uint8Array { const o = new Uint8Array(n * c * bytes), mask = bytes === 1 ? 255 : 65535; for (let k = 0; k < c; k++) { let p = 0; for (let i = 0; i < n; i++) { const v = a[i * c + k] & mask; let d = (v - p) & mask; p = v; d = bytes === 1 ? zz((d << 24) >> 24) & 255 : zz((d << 16) >> 16) & 65535; const at = k * n * bytes + i; o[at] = d & 255; if (bytes === 2) o[at + n] = d >> 8; } } return o; }
async function deflate(b: Uint8Array[]): Promise<Uint8Array> { const s = new Blob(b as BlobPart[]).stream().pipeThrough(new CompressionStream('deflate-raw')); return new Uint8Array(await new Response(s).arrayBuffer()); }

async function make(id: string, given?: Baked) {
  const b = given ?? bake(CAST[id]()), G = b.geo, A = (k: string) => G.attributes[k].array, N = G.attributes.position.count, [fa, fn] = b.faceAt, P0 = A('position') as Float32Array, idx0 = Array.from(G.index!.array), I = Uint32Array.from(idx0.filter((_, i) => idx0[i - (i % 3)] < fa)), IF = Uint32Array.from(idx0.filter((_, i) => idx0[i - (i % 3)] >= fa));
  // ambient occlusion, short range: collars, armpits, under the hair
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(P0.slice(), 3)); tg.setIndex(idx0); const bvh = new MeshBVH(tg), nr = A('normal') as Int8Array, ids = (A('ids') as Uint8Array).slice(), ray = new THREE.Ray(), n = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), RNG = 0.13 * b.h / 1.75, ao = new Float32Array(N);
  for (let i = 0; i < N; i++) { n.set(nr[i * 4], nr[i * 4 + 1], nr[i * 4 + 2]).normalize(); q.setFromUnitVectors(up, n); let s = 0, w = 0; for (const d of DIRS) { ray.direction.set(d[0], d[1], d[2]).applyQuaternion(q); ray.origin.set(P0[i * 3], P0[i * 3 + 1], P0[i * 3 + 2]).addScaledVector(n, 0.0035).addScaledVector(ray.direction, 0.002); const h = bvh.raycastFirst(ray, THREE.DoubleSide, 0, RNG), k = d[1]; w += k; s += k * (h ? Math.min(1, h.distance / RNG) : 1); } ao[i] = s / w; }
  for (let i = 0; i < fa; i++) ids[i * 4 + 1] = Math.round(ids[i * 4 + 1] * Math.min(1, 0.62 + 0.55 * ao[i])); // gentle: flat colour stays flat
  // reorder the body for the vertex cache and for compression
  await MeshoptEncoder.ready; await MeshoptSimplifier.ready; MeshoptSimplifier.useExperimentalFeatures = true; const cc = Uint32Array.from(I); const [rm, uq] = MeshoptEncoder.reorderMesh(cc, true, true); const map = new Uint32Array(N); let un = uq; for (let i = 0; i < fa; i++) map[i] = rm[i] === 0xffffffff ? un++ : rm[i]; for (let i = fa; i < N; i++) map[i] = i;
  const re = <T extends Float32Array | Uint8Array | Int8Array | Uint16Array>(a: T, c: number): T => { const o = a.slice() as T; for (let i = 0; i < N; i++) for (let k = 0; k < c; k++) o[map[i] * c + k] = a[i * c + k]; return o; };
  const P = re(P0, 3), NR = re(nr, 4), ON = re(A('onor') as Int8Array, 4), ID = re(ids, 4), SI = re(A('skinIndex') as Uint8Array, 4), SW = re(A('skinWeight') as Uint8Array, 4), UV = re(A('fuv') as Uint16Array, 2), i0 = new Uint32Array([...cc, ...IF]);
  const S = b.h * 1.7, QP = new Int16Array(N * 3); for (let i = 0; i < N * 3; i++) QP[i] = Math.max(-32767, Math.min(32767, Math.round(P[i] / S * 32767)));
  // LODs share the vertices: only the index buffer changes
  const at = new Float32Array(N * 6); for (let i = 0; i < N; i++) { for (let k = 0; k < 3; k++) at[i * 6 + k] = NR[i * 4 + k] / 127; at[i * 6 + 3] = ID[i * 4] / 8; at[i * 6 + 4] = UV[i * 2] / 65535 * 6; at[i * 6 + 5] = UV[i * 2 + 1] / 65535 * 6; }
  const lod = (src: Uint32Array, r: number, e: number) => MeshoptSimplifier.simplifyWithAttributes(src, P, 3, at, 6, [0.25, 0.25, 0.25, 1, 1, 1], null, Math.floor(src.length * r / 3) * 3, e, [])[0]; const cache = (x: Uint32Array) => { if (!x.length) return x; const y = Uint32Array.from(x); MeshoptEncoder.reorderMesh(y, true, false); return y; }; void cache;
  const l1 = new Uint32Array([...lod(cc, 0.3, 0.02), ...(fn ? lod(IF, 0.42, 0.02) : [])]), l2 = Uint32Array.from(MeshoptSimplifier.simplify(i0, P, 3, Math.floor(i0.length * 0.16 / 3) * 3, 0.012, [])[0]); // shadows only
  const morph = b.morph.map(m => ({ i: m.i, d: Int16Array.from(m.d, v => Math.round(v / S * 32767)) })); const face = fn || given ? new Uint8Array(await (await new Promise<Blob>(ok => (b.face.image as HTMLCanvasElement).toBlob(x => ok(x!), 'image/webp', 0.94))).arrayBuffer()) : new Uint8Array();
  const r4 = (v: number) => Math.round(v * 1e4) / 1e4, head = { id, n: N, i: [i0.length, l1.length, l2.length], s: S, fa: b.faceAt, h: b.h, hc: b.headC.toArray().map(r4), user: b.user, bones: b.bones.map(x => [x.name, x.parent, ...x.p.map(r4)]), springs: b.springs.map(x => ({ ...x, tail: x.tail.map(r4) })), mats: b.mats, names: b.names, ex: b.ex, mo: morph.map(m => m.i.length), face: face.length };
  const js = new TextEncoder().encode(JSON.stringify(head)), L = new Uint8Array(4); new DataView(L.buffer).setUint32(0, js.length, true); const ix = (x: Uint32Array) => planes(x, x.length / 3, 3, 2);
  const parts = [L, js, planes(QP, N, 3, 2), planes(NR, N, 4, 1), planes(ON, N, 4, 1), planes(ID, N, 4, 1), planes(SI, N, 4, 1), planes(SW, N, 4, 1), planes(UV, N, 2, 2), ix(i0), ix(l1), ix(l2), ...morph.flatMap(m => [planes(m.i, m.i.length, 1, 2), planes(m.d, m.i.length, 3, 2)])]; const z = await deflate(parts), out = new Uint8Array(4 + z.length + face.length); new DataView(out.buffer).setUint32(0, z.length, true); out.set(z, 4); out.set(face, 4 + z.length);
  let s = ''; for (let i = 0; i < out.length; i += 0x8000) s += String.fromCharCode(...out.subarray(i, i + 0x8000)); return { b64: btoa(s), info: `${id} ${(out.length / 1024) | 0}KB (face ${(face.length / 1024) | 0}) v${N} t${i0.length / 3}/${l1.length / 3}/${l2.length / 3}` };
}
/** A model delivered from outside: same packing, same LODs. */
async function take(id: string, url: string, o: { h?: number; tris?: number; weapon?: number }) { const { b, rep } = await intake(url, o); return { ...(await make(id, b)), rep }; }
Object.assign(window, { ids: Object.keys(CAST), make, take });
