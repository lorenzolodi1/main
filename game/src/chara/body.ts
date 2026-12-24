import { base, type Bone, type V3 } from './base';
import { Geo, mix, ss, type Wt } from './geo';

/** Physique. 1 = the neutral base body. */
export interface Build { h: number; leg: number; torso: number; arm: number; head: number; sh: number; neck: number; neckR: number; tx: number; tz: number; waist: number; hip: number; hipZ: number; armR: number; foreR: number; thigh: number; calf: number; hand: number; foot: number; bust: number; male: number; lats: number }
const F0: Build = { h: 1.66, leg: 1.12, torso: 0.97, arm: 1.02, head: 0.94, sh: 1, neck: 1.05, neckR: 0.98, tx: 0.97, tz: 0.96, waist: 0.93, hip: 0.97, hipZ: 0.98, armR: 0.95, foreR: 0.95, thigh: 0.95, calf: 0.96, hand: 1, foot: 1, bust: 1, male: 0, lats: 0 };
const M0: Build = { h: 1.77, leg: 1.13, torso: 1.0, arm: 1.05, head: 0.9, sh: 1.2, neck: 1.12, neckR: 1.2, tx: 1.1, tz: 1.04, waist: 1.1, hip: 0.92, hipZ: 0.9, armR: 1.12, foreR: 1.1, thigh: 0.97, calf: 1.02, hand: 1.1, foot: 1.1, bust: 0, male: 1, lats: 0.15 };
export const BUILDS = {
  girl: F0, woman: { ...F0, h: 1.72, leg: 1.14, bust: 1.1 }, teen: { ...F0, h: 1.57, leg: 1.07, head: 1, bust: 0.35, hip: 0.92, thigh: 0.92 }, fighter: { ...F0, h: 1.7, sh: 1.1, armR: 1.14, foreR: 1.16, thigh: 1.06, calf: 1.05, waist: 0.98, tx: 1.02, neckR: 1.08, lats: 0.35, hand: 1.08 },
  lad: M0, slim: { ...M0, h: 1.8, leg: 1.17, sh: 1.14, tx: 1.02, armR: 1, foreR: 1, tz: 0.98, waist: 0.95, thigh: 0.92 }, youth: { ...M0, h: 1.62, leg: 1.07, head: 0.97, sh: 1.07, tx: 1, armR: 0.95, foreR: 0.95, neckR: 1.06, thigh: 0.93, lats: 0.1 }, elder: { ...M0, h: 1.86, leg: 1.18, sh: 1.2, head: 0.88 },
  giant: { ...M0, h: 2.06, leg: 1.12, head: 0.84, sh: 1.52, tx: 1.5, tz: 1.42, waist: 1.42, hip: 1.18, hipZ: 1.2, armR: 1.75, foreR: 1.7, thigh: 1.32, calf: 1.32, hand: 1.42, foot: 1.32, neckR: 1.7, neck: 0.95, lats: 0.6 },
  digger: { ...M0, h: 1.98, leg: 1.14, head: 0.86, sh: 1.38, tx: 1.26, tz: 1.16, waist: 1.12, hip: 1, hipZ: 0.96, armR: 1.36, foreR: 1.36, thigh: 1.1, calf: 1.12, hand: 1.28, foot: 1.2, neckR: 1.36, lats: 0.6 },
} satisfies Record<string, Build>;

export interface Marks { crotch: number; hipY: number; waist: number; chest: number; shoulder: number; neck: number; chin: number; top: number; knee: number; ankle: number; legX: number; shX: number; elbow: number; wrist: number; tip: number; k: number }
export interface Body { b: Build; bones: Bone[]; skin: Geo; face: Float32Array; L: Marks; id: (n: string) => number; ring: (y: number, a: number) => number; slice: (y: number) => { r: Float32Array; cz: number }; headC: V3; headR: V3; faceScale: number }
export const swapSide = (bones: Bone[]) => bones.map(b => { const n = b.name.startsWith('L_') ? 'R_' + b.name.slice(2) : b.name.startsWith('R_') ? 'L_' + b.name.slice(2) : b.name; return bones.findIndex(x => x.name === n); });
export function makeBody(b: Build): Body {
  const B = base(), nm = B.bones.map(x => x.name), S = B.bones.map((q): V3 => {
    const n = q.name.slice(2);
    if (n === 'Hips') return [b.hip, b.torso, b.hipZ]; if (n === 'Spine') return [b.waist, b.torso, mix(b.hipZ, b.tz, 0.5)]; if (n === 'Chest') return [b.tx, b.torso, b.tz]; if (n === 'UpperChest') return [b.tx, b.torso, b.tz]; if (n === 'Neck') return [b.neckR, b.neck, b.neckR]; if (n === 'Head') return [b.head, b.head, b.head];
    if (n === 'Shoulder') return [b.sh, mix(1, b.armR, 0.6), mix(1, b.armR, 0.7)]; if (n === 'UpperArm') return [b.arm, b.armR, b.armR]; if (n === 'LowerArm') return [b.arm, b.foreR, b.foreR]; if (/Hand|Index|Middle|Ring|Little|Thumb/.test(n)) return [b.hand, b.hand, b.hand];
    if (n === 'UpperLeg') return [b.thigh, b.leg, b.thigh]; if (n === 'LowerLeg') return [b.calf, b.leg, b.calf]; return [b.foot, b.foot, b.foot];
  });
  const N: V3[] = []; for (let i = 0; i < nm.length; i++) { const p = B.bones[i].parent, q = B.bones[i].p; if (p < 0) { N.push([...q]); continue; } const o = B.bones[p].p, s = S[p]; let d: V3 = [(q[0] - o[0]) * s[0], (q[1] - o[1]) * s[1], (q[2] - o[2]) * s[2]]; if (nm[i].endsWith('UpperLeg')) d = [(q[0] - o[0]) * mix(1, b.hip, 0.8), d[1], d[2]]; N.push([N[p][0] + d[0], N[p][1] + d[1], N[p][2] + d[2]]); }
  const map = (P: Float32Array, J: Uint8Array, W: Uint8Array) => { const o = new Float32Array(P.length); for (let i = 0; i < P.length / 3; i++) { let x = 0, y = 0, z = 0, t = 0; for (let k = 0; k < 4; k++) { const w = W[i * 4 + k]; if (!w) continue; const j = J[i * 4 + k], c = B.bones[j].p, s = S[j], n = N[j]; x += w * (n[0] + s[0] * (P[i * 3] - c[0])); y += w * (n[1] + s[1] * (P[i * 3 + 1] - c[1])); z += w * (n[2] + s[2] * (P[i * 3 + 2] - c[2])); t += w; } o[i * 3] = x / t; o[i * 3 + 1] = y / t; o[i * 3 + 2] = z / t; } return o; };
  const P = map(B.body.P, B.body.J, B.body.W), Fc = map(B.face.P, B.face.J, B.face.W); let lo = 1e9, hi = -1e9; for (let i = 1; i < P.length; i += 3) lo = Math.min(lo, P[i]); for (let i = 1; i < Fc.length; i += 3) hi = Math.max(hi, Fc[i]);
  const k = b.h / (hi - lo + 0.03), fix = (a: Float32Array) => { for (let i = 0; i < a.length; i += 3) { a[i] *= k; a[i + 1] = (a[i + 1] - lo) * k; a[i + 2] *= k; } }; fix(P); fix(Fc); for (const n of N) { n[0] *= k; n[1] = (n[1] - lo) * k; n[2] *= k; }
  const bones = nm.map((name, i) => ({ name, parent: B.bones[i].parent, p: N[i] })), id = (n: string) => nm.indexOf(n), at = (n: string) => N[id(n)];
  const L: Marks = { crotch: at('L_UpperLeg')[1] - 0.075 * k * b.leg, hipY: at('C_Hips')[1], waist: at('C_Spine')[1] + 0.075 * k * b.torso, chest: at('C_UpperChest')[1], shoulder: at('L_UpperArm')[1], neck: at('C_Neck')[1], chin: at('C_Head')[1] - 0.01 * k, top: b.h, knee: at('L_LowerLeg')[1], ankle: at('L_Foot')[1], legX: at('L_UpperLeg')[0], shX: at('L_UpperArm')[0], elbow: at('L_LowerArm')[0], wrist: at('L_Hand')[0], tip: at('L_Middle3')[0], k };
  // sculpting that scaling alone cannot do
  const W = B.body.W, J = B.body.J, arm = (i: number) => { let s = 0; for (let q = 0; q < 4; q++) if (/Arm|Hand|Shoulder|Index|Middle|Ring|Little|Thumb/.test(nm[J[i * 4 + q]])) s += W[i * 4 + q] / 255; return s; };
  for (let i = 0; i < P.length / 3; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = arm(i), T = (y - L.waist) / (L.shoulder - L.waist);
    if (a < 0.6 && T > 0 && T < 1.05) {
      const bust = ss(0.18, 0.5, T) * (1 - ss(0.72, 1.0, T)), ax = Math.abs(x) / (L.shX * 0.8), zc = at('C_Chest')[2];
      if (b.bust < 1 && z > zc) { const flat = zc + (z - zc) * (1 - (1 - b.bust) * 0.24 * bust * (1 - ss(0.75, 1.1, ax))); P[i * 3 + 2] = flat; }
      if (b.bust > 1 && z > zc) P[i * 3 + 2] = zc + (z - zc) * (1 + (b.bust - 1) * bust);
      if (b.lats) P[i * 3] = x * (1 + b.lats * 0.13 * ss(0.25, 0.75, T) * (1 - ss(0.95, 1.05, T)) * (1 - a)); // V-shaped back
    }
  }
  const skin = Geo.from(P, B.body.J, B.body.W, B.body.I), slices = new Map<number, { r: Float32Array; cz: number }>();
  const slice = (y: number) => {
    const q = Math.round(y * 200); let s = slices.get(q); if (s) return s; const A = 48, r = new Float32Array(A), cz = y > L.waist ? at('C_Chest')[2] : at('C_Hips')[2], I = B.body.I, yy = q / 200;
    for (let i = 0; i < I.length; i += 3) for (let e = 0; e < 3; e++) { const u = I[i + e], v = I[i + (e + 1) % 3], y0 = P[u * 3 + 1], y1 = P[v * 3 + 1]; if ((y0 - yy) * (y1 - yy) > 0 || y0 === y1 || arm(u) > 0.5) continue; const t = (yy - y0) / (y1 - y0), x = mix(P[u * 3], P[v * 3], t), z = mix(P[u * 3 + 2], P[v * 3 + 2], t) - cz, an = Math.atan2(x, z), d = Math.hypot(x, z); for (let w = -3; w <= 3; w++) { const c = ((Math.round((an / (Math.PI * 2)) * A) + w) % A + A) % A, da = (c / A) * Math.PI * 2 - an, pr = d * Math.cos(da); if (Math.abs(w) < 2 || pr > 0) r[c] = Math.max(r[c], pr); } }
    for (let pass = 0; pass < 3; pass++) { const o = r.slice(); for (let c = 0; c < A; c++) r[c] = Math.max(o[c] * 0.98, (o[(c + A - 1) % A] + o[c] + o[(c + 1) % A]) / 3); } s = { r, cz }; slices.set(q, s); return s;
  };
  const ring = (y: number, a: number) => { const { r } = slice(y), t = ((a / (Math.PI * 2)) % 1 + 1) % 1 * 48, i = Math.floor(t); return mix(r[i % 48], r[(i + 1) % 48], t - i); };
  const hs = b.head * k, h = at('C_Head'), headC: V3 = [0, h[1] + 0.098 * hs, h[2] + 0.0005 * hs];
  return { b, bones, skin, face: Fc, L, id, ring, slice, headC, headR: [0.0975 * hs, 0.118 * hs, 0.108 * hs], faceScale: hs };
}
/** Torso weights as a function of height, for parts that do not come from the skin itself. */
export const spineW = (B: Body, y: number): Wt => { const q = ['C_Hips', 'C_Spine', 'C_Chest', 'C_UpperChest', 'C_Neck', 'C_Head'].map(n => B.id(n)), d = 0.035 * B.L.k, s = q.map((b, i) => i ? ss(B.bones[b].p[1] - d, B.bones[b].p[1] + d, y) : 1); return q.map((b, i) => [b, Math.max(0, s[i] - (s[i + 1] ?? 0))] as const); };
