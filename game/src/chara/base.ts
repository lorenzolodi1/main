import data from '../../art3d/build/base.bin?inline';
export type V3 = [number, number, number];
export interface Bone { name: string; parent: number; p: V3 }
export interface Mesh0 { P: Float32Array; J: Uint8Array; W: Uint8Array; I: Uint16Array }
export interface Base { bones: Bone[]; body: Mesh0; face: Mesh0 & { U: Uint16Array; K: Uint8Array }; morphs: Record<string, { i: Uint16Array; d: Int16Array }>; ex: string[] }
let B: Base | undefined;
/** Decodes the shared base mesh once. */
export function base(): Base {
  if (B) return B; const s = atob(data.slice(data.indexOf(',') + 1)), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  const n = new DataView(u.buffer).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(u.subarray(4, 4 + n))) as { bones: [string, number, number, number, number][]; at: Record<string, [number, string, number]>; ex: string[] }, o0 = 4 + n;
  const get = (k: string) => { const [o, t, c] = h.at[k], C = { u1: Uint8Array, u2: Uint16Array, i2: Int16Array }[t]!; return new C(u.buffer, o0 + o, c); }, f = (k: string) => Float32Array.from(get(k), v => (v / 32767) * 2);
  // weld seam duplicates: the body carries no texture
  const P0 = f('bp'), J0 = get('bj'), W0 = get('bw'), I0 = get('bi'), key = new Map<string, number>(), map: number[] = [], P: number[] = [], J: number[] = [], W: number[] = [];
  for (let i = 0; i < P0.length / 3; i++) { const k = `${Math.round(P0[i * 3] * 5e3)},${Math.round(P0[i * 3 + 1] * 5e3)},${Math.round(P0[i * 3 + 2] * 5e3)}`; let q = key.get(k); if (q === undefined) { q = P.length / 3; key.set(k, q); for (let a = 0; a < 3; a++) P.push(P0[i * 3 + a]); for (let a = 0; a < 4; a++) { J.push(J0[i * 4 + a]); W.push(W0[i * 4 + a]); } } map.push(q); }
  const I: number[] = []; for (let i = 0; i < I0.length; i += 3) { const a = map[I0[i]], b = map[I0[i + 1]], c = map[I0[i + 2]]; if (a !== b && b !== c && a !== c) I.push(a, b, c); }
  const morphs: Base['morphs'] = {}; for (const e of h.ex) morphs[e] = { i: get('mi_' + e) as Uint16Array, d: get('md_' + e) as Int16Array };
  return (B = { bones: h.bones.map(b => ({ name: b[0], parent: b[1], p: [b[2], b[3], b[4]] })), body: { P: Float32Array.from(P), J: Uint8Array.from(J), W: Uint8Array.from(W), I: Uint16Array.from(I) }, face: { P: f('fp'), U: get('fu') as Uint16Array, J: get('fj') as Uint8Array, W: get('fw') as Uint8Array, I: get('fi') as Uint16Array, K: get('fk') as Uint8Array }, morphs, ex: h.ex });
}
