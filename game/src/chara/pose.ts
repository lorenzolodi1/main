import * as THREE from 'three';
import type { V3 } from './base';
import type { Chara } from './chara';

/** Body language in human terms: where hands and feet are, what the weapon points at. IK does the joints.
 *  Metres on a 1.75 m figure, degrees, x = the character's left, z = forward. */
export interface Pose {
  /** hips offset / hips rotation / spine rotation relative to hips / head rotation (absolute) : [pitch, yaw, roll] */ p?: V3; h?: V3; s?: V3; n?: V3;
  /** right hand: position from the chest centre in chest space, elbow pole, weapon (or finger) direction, edge (or palm) direction, curl */ r?: V3; re?: V3; rw?: V3; ru?: V3; rh?: number;
  l?: V3; le?: V3; lw?: V3; lu?: V3; lh?: number;
  /** feet: [x, z, yaw, lift, heel pitch]; knees: pole */ fr?: [number, number, number, number, number]; fl?: [number, number, number, number, number]; kr?: V3; kl?: V3; /** extra spring wind */ wind?: number; /** left hand joins the weapon: 0..1 */ tw?: number; /** root offset, turn (degrees) and forward tumble */ o?: V3; tu?: number; tp?: number;
}
const LAY: [keyof Pose, number[]][] = [['p', [0, 0, 0]], ['h', [0, 0, 0]], ['s', [0, 0, 0]], ['n', [0, 0, 0]], ['r', [-0.23, -0.5, 0.06]], ['re', [-0.55, -0.2, -0.8]], ['rw', [0, 0, 0]], ['ru', [0, 0, 1]], ['rh', [0.35]], ['l', [0.23, -0.5, 0.06]], ['le', [0.55, -0.2, -0.8]], ['lw', [0, 0, 0]], ['lu', [0, 0, 1]], ['lh', [0.35]], ['fr', [-0.095, 0, -10, 0, 0]], ['fl', [0.095, 0, 10, 0, 0]], ['kr', [-0.15, 0, 1]], ['kl', [0.15, 0, 1]], ['wind', [0]], ['tw', [0]], ['o', [0, 0, 0]], ['tu', [0]], ['tp', [0]]];
export const AT: Record<string, number> = {}; let NP = 0; for (const [k, d] of LAY) { AT[k] = NP; NP += d.length; } export const PN = NP;
export type PA = Float32Array;
export function pack(o: Pose, b?: PA): PA { const a = b ? b.slice() : new Float32Array(NP); for (const [k, d] of LAY) { const v = o[k] as number[] | number | undefined; if (v === undefined) { if (!b) a.set(d, AT[k]); } else if (typeof v === 'number') a[AT[k]] = v; else a.set(v, AT[k]); } return a; }
/** Scratch paper: the maths below needs hundreds of vectors per body per frame. They come from a pool that is rewound at every solve,
 *  so nothing is left for the garbage collector. A pooled value (and every clone) is only good until the next rewind: keep `nv`/`nq` for what must last. */
const VP: THREE.Vector3[] = [], QP: THREE.Quaternion[] = []; let vi = 0, qi = 0;
class PV extends THREE.Vector3 { clone() { return v0(this.x, this.y, this.z) as this; } }
class PQ extends THREE.Quaternion { clone() { return q0().copy(this) as this; } }
const nv = (x = 0, y = 0, z = 0): THREE.Vector3 => new PV(x, y, z), nq = (): THREE.Quaternion => new PQ();
const v0 = (x = 0, y = 0, z = 0): THREE.Vector3 => (VP[vi++] ??= nv()).set(x, y, z), q0 = (): THREE.Quaternion => (QP[qi++] ??= nq()).set(0, 0, 0, 1);
const EU = new THREE.Euler(), MB = new THREE.Matrix4(), SC = new THREE.Vector3(), R = Math.PI / 180, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const eu = (p: number, y: number, r: number) => q0().setFromEuler(EU.set(p * R, y * R, r * R, 'YXZ'));
const basis = (x: THREE.Vector3, y: THREE.Vector3, z: THREE.Vector3) => q0().setFromRotationMatrix(MB.makeBasis(x, y, z));
const orth = (v: THREE.Vector3, n: THREE.Vector3) => v.addScaledVector(n, -v.dot(n));
const FING = ['Index', 'Middle', 'Ring', 'Little'];

interface SB { bone: THREE.Bone; init: THREE.Quaternion; axis: THREE.Vector3; len: number; cur: THREE.Vector3; prev: THREE.Vector3; s: Chara['b']['springs'][number]; k: number }
export class Rig {
  private Q = new Map<string, THREE.Quaternion>(); private X = new Map<string, THREE.Vector3>(); private off = new Map<string, THREE.Vector3>(); k: number; private sb: SB[] = []; /** ordinary bones hanging from a spring */ private loose: THREE.Object3D[] = []; private t = Math.random() * 9; private first = true; grip = { r: true, l: false }; /** where the second hand sits along the weapon */ off2 = -0.2; private wr = nv(); private wd = nv(0, 1, 0); wind = 0; gust = new THREE.Vector3(0.2, 0, -0.3); headK = 1;
  private a1: number; private a2: number; private l1: number; private l2: number; private shC: THREE.Vector3; private ank: number; rest = pack({}); pose = pack({}); private hips0: THREE.Vector3;
  constructor(public c: Chara) {
    const B = c.b.bones, P = (n: string) => nv(...B[c.ix.get(n)!].p); this.k = c.b.h / 1.75; for (const b of B) if (b.parent >= 0) this.off.set(b.name, nv(...b.p).sub(nv(...B[b.parent].p)));
    this.a1 = P('L_UpperArm').distanceTo(P('L_LowerArm')); this.a2 = P('L_LowerArm').distanceTo(P('L_Hand')); this.l1 = P('L_UpperLeg').distanceTo(P('L_LowerLeg')); this.l2 = P('L_LowerLeg').distanceTo(P('L_Foot')); this.shC = P('L_UpperArm').add(P('R_UpperArm')).multiplyScalar(0.5).sub(P('C_UpperChest')); this.ank = P('L_Foot').y; this.hips0 = P('C_Hips');
    for (const s of c.b.springs) s.bones.forEach((i, j) => { const end = j < s.bones.length - 1 ? B[s.bones[j + 1]].p : s.tail, ax = nv(...end).sub(nv(...B[i].p)); this.sb.push({ bone: c.bones[i], init: nq(), axis: nv().copy(ax).normalize(), len: ax.length(), cur: nv(), prev: nv(), s, k: j }); });
    const chain = new Set<THREE.Object3D>(this.sb.map(j => j.bone)); for (const b of chain) for (const o of b.children) if (!chain.has(o)) this.loose.push(o);
  }
  private set(n: string, par: string | null, q: THREE.Quaternion) { this.Q.set(n, q); const b = this.c.bone(n); if (par) { const pq = this.Q.get(par)!; b.quaternion.copy(pq).invert().multiply(q); this.X.set(n, this.off.get(n)!.clone().applyQuaternion(pq).add(this.X.get(par)!)); } else b.quaternion.copy(q); }
  solve(a: PA) {
    vi = qi = 0; this.pose = a; const k = this.k, V = (n: string) => v0(a[AT[n]], a[AT[n] + 1], a[AT[n] + 2]), E = (n: string) => eu(a[AT[n]], a[AT[n] + 1], a[AT[n] + 2]);
    const hq = E('h'), hp = V('p').multiplyScalar(k).add(this.hips0); const F = [0, 1].map(i => { const o = AT[i ? 'fl' : 'fr']; return { x: a[o] * k, z: a[o + 1] * k, yaw: a[o + 2], lift: a[o + 3] * k, pit: a[o + 4] }; });
    const foot = F.map((f, i) => { const q = eu(f.pit, f.yaw, 0), toe = v0(0, 0, 0.13 * k), t = v0(f.x, this.ank + f.lift, f.z); if (f.pit > 0) { const h = toe.clone().sub(toe.clone().applyQuaternion(q)); t.y += Math.max(0, h.y); } return { q, t, i }; });
    // keep both grounded feet in reach
    for (const f of foot) { const s = f.i ? 'L_' : 'R_', hip = this.off.get(s + 'UpperLeg')!.clone().applyQuaternion(hq).add(hp), d = hip.clone().sub(f.t), m = (this.l1 + this.l2) * 0.995, hz = Math.hypot(d.x, d.z); if (hz < m && F[f.i].lift < 0.05) { const my = Math.sqrt(m * m - hz * hz); if (d.y > my) hp.y -= d.y - my; } }
    const H = this.c.bone('C_Hips'); H.position.copy(hp); this.X.set('C_Hips', hp); this.set('C_Hips', null, hq); const sp = [a[AT.s], a[AT.s + 1], a[AT.s + 2]], st = (f: number) => hq.clone().multiply(eu(sp[0] * f, sp[1] * f, sp[2] * f)); this.set('C_Spine', 'C_Hips', st(0.32)); this.set('C_Chest', 'C_Spine', st(0.66)); this.set('C_UpperChest', 'C_Chest', st(1)); const cq = this.Q.get('C_UpperChest')!, nq = E('n'); this.set('C_Neck', 'C_UpperChest', cq.clone().slerp(nq, 0.45)); this.set('C_Head', 'C_Neck', nq);
    const cc = this.shC.clone().applyQuaternion(cq).add(this.X.get('C_UpperChest')!);
    for (const side of [-1, 1]) {
      const s = side > 0 ? 'L_' : 'R_', n = side > 0 ? 'l' : 'r', tw = side > 0 ? a[AT.tw] : 0, tgt = V(n).multiplyScalar(k).applyQuaternion(cq).add(cc); if (tw > 0) tgt.lerp(this.wr.clone().addScaledVector(this.wd, this.off2 * k), tw); const loc = V(n), up = clamp((loc.y + 0.12) * 60, 0, 28), fw = clamp(loc.z * 26, -6, 18); this.set(s + 'Shoulder', 'C_UpperChest', cq.clone().multiply(eu(0, -side * fw, side * up)));
      const S = this.off.get(s + 'UpperArm')!.clone().applyQuaternion(this.Q.get(s + 'Shoulder')!).add(this.X.get(s + 'Shoulder')!); let D = tgt.clone().sub(S); const m = (this.a1 + this.a2) * 0.998, d = clamp(D.length(), 0.06, m); D.normalize(); const pole = orth(V(n + 'e').applyQuaternion(cq), D); if (pole.lengthSq() < 1e-6) pole.set(0, -1, 0); pole.normalize();
      const ca = clamp((this.a1 ** 2 + d * d - this.a2 ** 2) / (2 * this.a1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca), u = D.clone().multiplyScalar(ca).addScaledVector(pole, sa).normalize(), el = S.clone().addScaledVector(u, this.a1), hand = S.clone().addScaledVector(D, d), f = hand.clone().sub(el).normalize();
      const nn = u.clone().cross(pole.clone().negate()).normalize(), y = nn.clone().multiplyScalar(-side), mk = (dir: THREE.Vector3) => { const x = dir.clone().multiplyScalar(side), yy = orth(y.clone(), x).normalize(); return basis(x, yy, x.clone().cross(yy)); }; const uq = mk(u), fq = mk(f);
      const wd = tw > 0.5 ? this.wd.clone() : V(n + 'w'), wu = V(n + 'u'), grip = side > 0 ? this.grip.l || tw > 0.5 : this.grip.r; let hqn: THREE.Quaternion, wq: THREE.Quaternion | undefined;
      if (wd.lengthSq() < 0.01) hqn = fq.clone().multiply(eu(0, side * 6, side * -8)); else {
        wd.normalize(); if (grip) { let z = wd.clone(); const c = z.dot(f); if (c > 0.62) { const p = orth(z.clone(), f); if (p.lengthSq() < 0.02) p.copy(orth(wu.clone(), f)).negate(); p.normalize(); z = f.clone().multiplyScalar(0.62).addScaledVector(p, 0.785).normalize(); } else if (c < -0.62) { const p = orth(z.clone(), f); if (p.lengthSq() < 0.02) p.copy(wu); p.normalize(); z = f.clone().multiplyScalar(-0.62).addScaledVector(p, 0.785).normalize(); } const x = orth(f.clone(), z).normalize().multiplyScalar(side); hqn = basis(x, z.clone().cross(x), z); const wx = orth(wu, wd); if (wx.lengthSq() < 1e-4) wx.set(1, 0, 0); wx.normalize(); wq = basis(wx, wd, wx.clone().cross(wd)); }
        else { const x = wd.clone().multiplyScalar(side), yy = orth(wu.clone().negate(), x).normalize(); hqn = basis(x, yy, x.clone().cross(yy)); const lim = 1.25, an = hqn.angleTo(fq); if (an > lim) hqn = fq.clone().slerp(hqn, lim / an); }
      }
      // share the wrist twist with the forearm
      const rel = fq.clone().invert().multiply(hqn), twi = 2 * Math.atan2(rel.x, rel.w), tn = Math.atan2(Math.sin(twi), Math.cos(twi)); const fq2 = fq.clone().multiply(q0().setFromAxisAngle(v0(1, 0, 0), clamp(tn, -2.4, 2.4) * 0.55)); this.set(s + 'UpperArm', s + 'Shoulder', uq); this.set(s + 'LowerArm', s + 'UpperArm', fq2); this.set(s + 'Hand', s + 'LowerArm', hqn);
      if (side < 0) { this.wr.copy(hand); if (V('rw').lengthSq() > 0.01) this.wd.copy(wd); else this.wd.copy(f); } const wb = this.c.ix.get(s + 'Weapon'); if (wb !== undefined) this.c.bones[wb].quaternion.copy(wq ? hqn.clone().invert().multiply(wq) : q0().setFromAxisAngle(v0(1, 0, 0), Math.PI / 2));
      const cu = tw > 0.5 ? 0.95 : a[AT[n + 'h']]; FING.forEach((fn, i) => { const g = clamp(cu + (cu > 0.1 && cu < 0.75 ? (i - 1) * 0.07 : 0), -0.15, 1.1), A = [68, 88, 52]; for (let j = 1; j <= 3; j++) this.c.bone(s + fn + j).quaternion.setFromEuler(EU.set(0, cu < 0.12 ? side * (1.5 - i) * -5 * R * (j === 1 ? 1 : 0) : 0, -side * A[j - 1] * g * R, 'XYZ')); });
      const g = clamp(cu, 0, 1); this.c.bone(s + 'Thumb1').quaternion.copy(eu(g * 38, side * (12 + g * 6), -side * g * 22)); this.c.bone(s + 'Thumb2').quaternion.copy(eu(0, side * g * 34, 0)); this.c.bone(s + 'Thumb3').quaternion.copy(eu(0, side * g * 44, 0));
      // leg
      const f2 = foot[side > 0 ? 1 : 0], hip = this.off.get(s + 'UpperLeg')!.clone().applyQuaternion(hq).add(hp), T = f2.t.clone(); D = T.clone().sub(hip); const lm = (this.l1 + this.l2) * 0.998, ld = clamp(D.length(), 0.12, lm); D.normalize(); const kp = orth(V('k' + n).applyQuaternion(eu(0, F[f2.i].yaw * 0.6, 0)), D).normalize(), c1 = clamp((this.l1 ** 2 + ld * ld - this.l2 ** 2) / (2 * this.l1 * ld), -1, 1), s1 = Math.sqrt(1 - c1 * c1), lu = D.clone().multiplyScalar(c1).addScaledVector(kp, s1).normalize(), kn = hip.clone().addScaledVector(lu, this.l1), an = hip.clone().addScaledVector(D, ld), lf = an.sub(kn).normalize(), hx = lu.clone().cross(kp.clone().negate()).normalize(), lk = (dir: THREE.Vector3) => { const y1 = dir.clone().negate(), x1 = orth(hx.clone(), y1).normalize(); return basis(x1, y1, x1.clone().cross(y1)); };
      this.set(s + 'UpperLeg', 'C_Hips', lk(lu)); this.set(s + 'LowerLeg', s + 'UpperLeg', lk(lf)); this.set(s + 'Foot', s + 'LowerLeg', f2.q); const tb = this.c.ix.get(s + 'ToeBase'); if (tb !== undefined) this.c.bones[tb].quaternion.copy(eu(-Math.max(0, F[f2.i].pit) * 0.9, 0, 0));
    }
    if (this.headK !== 1) this.c.bone('C_Head').scale.setScalar(this.headK);
  }
  /** World-space verlet chains: coats, capes, hair. Call after the root has been placed. */
  springs(dt: number) {
    vi = qi = 0; this.c.root.updateMatrixWorld(true); if (!this.sb.length) return; dt = Math.min(dt, 1 / 24); this.t += dt; const S = SC.setFromMatrixScale(this.c.root.matrixWorld).y, wp = (n: string) => v0().setFromMatrixPosition(this.c.bone(n).matrixWorld), k = this.k * S, B = this.c.b.user; const caps: [THREE.Vector3, THREE.Vector3, number][] = []; for (const s of ['L_', 'R_']) { const a = wp(s + 'UpperLeg'), b = wp(s + 'LowerLeg'), c = wp(s + 'Foot'); caps.push([a, b, 0.075 * k * B.thigh], [b, c, 0.058 * k * B.calf]); } const hd = wp('C_Head'), ch = wp('C_UpperChest'), hh = wp('C_Hips'); caps.push([ch, hh, 0.1 * k * B.tx], [hd.clone().add(v0(0, 0.09 * k, 0)), hd.clone().add(v0(0, 0.1 * k, 0)), 0.1 * k * B.head]);
    const pq = q0(), wq = q0(), hm = v0(), gust = Math.sin(this.t * 1.7) * 0.5 + Math.sin(this.t * 2.9 + 1) * 0.3; const w = this.wind + this.pose[AT.wind];
    const vm = vi, qm = qi; for (const j of this.sb) {
      vi = vm; qi = qm; const b = j.bone, pm = b.parent!.matrixWorld; pm.decompose(hm, pq, SC); hm.copy(b.position).applyMatrix4(pm); // parents come first in every chain, so their matrices are already final
      const L = j.len * S, rest = j.axis.clone().applyQuaternion(wq.copy(pq).multiply(j.init)); if (this.first) { j.cur.copy(hm).addScaledVector(rest, L); j.prev.copy(j.cur); }
      const v = j.cur.clone().sub(j.prev).multiplyScalar(1 - j.s.drag), nx = j.cur.clone().add(v).addScaledVector(rest, j.s.stiff * dt * 3.2 * L / 0.12).add(v0(0, -j.s.grav * dt * 2 * L / 0.12, 0)).addScaledVector(this.gust, (w + 0.12) * (0.6 + gust) * j.s.wind * dt * (0.5 + j.k * 0.35) * L / 0.12); nx.sub(hm).setLength(L).add(hm);
      if (j.s.r > 0) for (const [p, q, r] of caps) { const pqv = q.clone().sub(p), t = clamp(nx.clone().sub(p).dot(pqv) / (pqv.lengthSq() || 1), 0, 1), c = p.clone().addScaledVector(pqv, t), e = nx.clone().sub(c), m = r + j.s.r * k, l = e.length(); if (l < m) { nx.copy(c).addScaledVector(e.multiplyScalar(1 / (l || 1)), m); nx.sub(hm).setLength(L).add(hm); } }
      j.prev.copy(j.cur); j.cur.copy(nx); const to = nx.clone().sub(hm).normalize(), dq = q0().setFromUnitVectors(rest, to); b.quaternion.copy(pq.invert().multiply(dq).multiply(wq)); b.updateMatrix(); b.matrixWorld.multiplyMatrices(pm, b.matrix);
    } for (const o of this.loose) o.updateMatrixWorld(true); this.first = false;
  }
  reset() { this.first = true; }
}
