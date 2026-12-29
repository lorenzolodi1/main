import * as THREE from 'three';
import { U } from './toon';
import { Chara, type Baked } from '../chara/chara';
import { loadChara } from '../chara/store';
import { AT, Rig } from '../chara/pose';
import { FACE, Player, type Mood } from '../chara/anim';
import { stance } from '../chara/stance';
import { lin, type Mat, type ViewU } from '../chara/ink';
import { newLight, Shadow, viewU } from '../chara/view3';
import { look } from '../art/cosmetics';
import { save, type Skin } from '../core/save';

const texOf = new WeakMap<HTMLCanvasElement, THREE.CanvasTexture>();
export function canvasTex(c: HTMLCanvasElement): THREE.CanvasTexture { let t = texOf.get(c); if (!t) { t = new THREE.CanvasTexture(c); t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 2; texOf.set(c, t); } return t; }

/** Light, line width and shadow map of the main stage. */
export const VU: ViewU = viewU(newLight()); export const SHADOW = new Shadow(VU, 1024); VU.u.time = U.time as THREE.IUniform; U.shT = VU.u.shT; U.shM = VU.u.shM; U.shOn = VU.u.shOn; U.lDir = VU.u.lDir; VU.u.lamps = U.lamps; VU.u.lampC = U.lampC;
export function lightTo(o: { dir?: [number, number, number]; key?: string; amb?: string; rim?: string; rimDir?: [number, number, number] }) { const L = VU.light; if (o.dir) L.dir.set(...o.dir).normalize(); if (o.rimDir) L.rimDir.set(...o.rimDir).normalize(); if (o.key) L.key.copy(lin(o.key)); if (o.amb) L.amb.copy(lin(o.amb)); if (o.rim) L.rim.copy(lin(o.rim)); }

export const skinOf = (id: string, slot: 'skin' | 'aura' | 'ink'): Skin | undefined => { const k = save()?.chars[id]?.[slot]; return k ? save().skins.find(s => s.id === k) : undefined; };
/** Costume: a new dye lot and a printed pattern over the same tailoring. */
export function dyed(b: Baked, s?: Pick<Skin, 'seed' | 'rarity' | 'ed'>): Mat[] {
  if (!s) return b.mats; const k = look(s), set: Record<string, string | undefined> = { main: k.main, second: k.second, accent: k.accent, pants: k.pants, boots: k.boots, sole: k.boots, hair: k.hair, gold: s.rarity === 3 ? '#ffd35a' : undefined };
  return b.mats.map((m, i) => { const n = b.names[i], c = set[n]; if (!c) return m; const p = n === 'main' && k.pat ? { p: Math.min(10, k.pat), pc: k.accent } : {}; return { ...m, c, s: undefined, ...p }; });
}

interface Opt { base?: string; lod?: number; skin?: string | null; h?: number; view?: ViewU }
const MW = new THREE.Matrix4(), TIP = new THREE.Vector3(), Q0 = new THREE.Vector3();
/** A body in a scene: skeleton, clip player, springs, face, weapon trail. */
export class Actor {
  group = new THREE.Group(); chara: Chara; rig: Rig; anim: Player; h: number; /** world yaw now / wanted; 0 looks at the camera (+z) */ yaw = 0; yawT = 0; turn = 14; mood?: Mood; talking = false; /** look at this point with the head */ gaze?: THREE.Vector3; private gz = 0;
  private acc = Math.random() / 30; /* out of step with the others: the crowd never moves all in one frame */ private blink = 1 + Math.random() * 4; private face: Record<string, number> = {}; private blob: THREE.Mesh; trail?: Trail; trailCol = '#e5342b'; hide = new Set<string>(); casts = true; /** far from the eye: drawn with the coarser mesh */ far = false; fps = 60; get mob() { return this.anim.base === 'mob'; }
  static async make(id: string, o: Opt = {}): Promise<Actor> { const b = await loadChara(id), sk = o.skin === null ? undefined : o.skin ? save().skins.find(x => x.id === o.skin) : skinOf(id, 'skin'); return new Actor(id, b, dyed(b, sk), o); }
  constructor(public id: string, b: Baked, mats: Mat[], o: Opt) {
    this.chara = new Chara(b, o.view ?? VU, mats, o.lod ?? 1); this.rig = new Rig(this.chara); const st = stance(id), g = this.rig; g.off2 = st.off2 ?? -0.2; if (st.left) g.grip = { r: false, l: true }; if (id === 'brusca' || id === 'echo' || !id.match(/^(rigo|alda|bodo|caslon|sibilla|ottavia|moro|zefiro|tito|lazzaro|gemma|orfeo|numa|minio)$/)) g.grip = { r: false, l: false };
    this.anim = new Player(id, o.base ?? 'idle'); const s = o.h ? o.h / b.h : 1; this.h = b.h * s; this.group.scale.setScalar(s); this.group.add(this.chara.root);
    this.blob = new THREE.Mesh(new THREE.CircleGeometry(0.42 * b.h / 1.75, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#07040a', transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); this.blob.position.y = 0.012; this.group.add(this.blob); this.still(); this.pose(0.001);
  }
  /** The scene asks for every bone's matrix each time it is drawn. If neither the pose nor the place has changed, the answer is already there. */
  private stale = true;
  private still() { const g = this.group, r = this.chara.root, all = THREE.Object3D.prototype.updateMatrixWorld; this.chara.quiet = true; r.updateMatrixWorld = () => { r.updateMatrix(); if (!this.stale && MW.multiplyMatrices(g.matrixWorld, r.matrix).equals(r.matrixWorld)) return; this.stale = false; this.chara.moved = true; all.call(r, true); }; }
  get p() { return this.group.position; }
  get u() { return this.chara.own as Record<string, THREE.IUniform>; }
  set flip(v: boolean) { this.yawT = v ? -Math.PI / 2 : Math.PI / 2; }
  facing(y: number, now = false) { this.yawT = y; if (now) { this.yaw = y; this.group.rotation.y = y; this.rig.reset(); } }
  toward(p: THREE.Vector3, now = false) { this.facing(Math.atan2(p.x - this.p.x, p.z - this.p.z), now); }
  weapon(on: boolean) { for (const n of ['R_Weapon', 'L_Weapon']) if (this.chara.ix.has(n)) this.chara.bone(n).scale.setScalar(on ? 1 : 1e-4); this.stale = true; }
  flash(col = '#ffffff', v = 1) { const c = lin(col); (this.u.flash.value as THREE.Vector4).set(c.r, c.g, c.b, v); }
  tint(col: THREE.Color, a: number) { (this.u.tint.value as THREE.Vector4).set(col.r, col.g, col.b, a); this.u.fogA && (this.u.fogA.value = a); }
  /** World position of a point along the weapon (metres from the grip). */
  tip(d: number, out = new THREE.Vector3(), left = false) { const b = this.chara.ix.get(left ? 'L_Weapon' : 'R_Weapon'); if (b === undefined) return this.bone(left ? 'L_Hand' : 'R_Hand', out); return out.set(0, d, 0).applyMatrix4(this.chara.bones[b].matrixWorld); }
  bone(n: string, out = new THREE.Vector3()) { return out.setFromMatrixPosition(this.chara.bone(n).matrixWorld); }
  private pose(dt: number) {
    const a = this.anim.out, r = this.chara.root, k = this.rig.k; if (this.gaze || this.gz) { let g = 0; if (this.gaze) { g = Math.atan2(this.gaze.x - this.p.x, this.gaze.z - this.p.z) - this.yaw; g = Math.atan2(Math.sin(g), Math.cos(g)); g = Math.abs(g) > 1.9 ? 0 : Math.max(-0.95, Math.min(0.95, g)); } this.gz += (g - this.gz) * Math.min(1, dt * 5); if (Math.abs(this.gz) < 0.002 && !this.gaze) this.gz = 0; a[AT.n + 1] += this.gz * 57.3 * 0.8; a[AT.s + 1] += this.gz * 57.3 * 0.2; }
    this.rig.solve(a); r.position.set(a[AT.o] * k, a[AT.o + 1] * k, a[AT.o + 2] * k); r.rotation.set(a[AT.tp] * Math.PI / 180, a[AT.tu] * Math.PI / 180, 0); this.group.updateWorldMatrix(true, false); this.stale = true; this.rig.springs(dt); this.chara.moved = true;
  }
  update(dt: number) {
    const d = Math.atan2(Math.sin(this.yawT - this.yaw), Math.cos(this.yawT - this.yaw)); this.yaw += d * (1 - Math.exp(-this.turn * dt)); this.group.rotation.y = this.yaw;
    this.anim.update(dt); const f = this.u.flash.value as THREE.Vector4; f.w = Math.max(0, f.w - dt * 6); this.acc += dt; const fps = Math.min(this.fps, this.anim.def.fps ?? 60);
    if (this.acc >= 1 / fps - 0.004) { this.pose(Math.min(this.acc, 0.05)); this.acc = 0; if (this.trail) { const T = this.anim.def.trail, on = !!T && this.anim.t >= T[0] && this.anim.t <= T[1], L = this.chara.b.user.weapon; this.trail.push(on, this.tip(Math.max(0.12, L * 0.3), Q0), this.tip(L * 1.02, TIP)); } }
    this.trail?.update(dt); this.blob.visible = !SHADOW.on && this.group.visible; this.chara.shade.visible = this.casts && (this.u.alpha.value as number) > 0.5;
    // the face eases between moods; blinking never stops
    this.blink -= dt; if (this.blink < -0.13) this.blink = 1.4 + Math.random() * 3.6; const m = (this.anim.clip !== this.anim.base && this.anim.def.mood) || (this.anim.clip === 'ko' ? 'dead' : this.mood) || 'neutral', T = { ...FACE[m] }; if (this.blink < 0 && !T.blink) T.blink = Math.max(T.blink ?? 0, 1 - Math.abs(this.blink + 0.065) / 0.065 * 0.5); if (this.talking) { const q = Math.floor(performance.now() / 95) % 7; T[(['A', 'I', 'O', 'A', 'I', 'A', 'O'] as const)[q]] = [0.7, 0.3, 0.6, 0.2, 0.5, 0.9, 0][q]; }
    let ch = false; for (const k of new Set([...Object.keys(T), ...Object.keys(this.face)])) { const w = T[k] ?? 0, c = this.face[k] ?? 0, n = c + (w - c) * Math.min(1, dt * (k === 'blink' ? 40 : 22)); if (Math.abs(n - c) > 0.004) ch = true; if (n < 0.004 && !w) delete this.face[k]; else this.face[k] = n; } if (ch) this.chara.express(this.face);
  }
  addTrail(scene: THREE.Scene) { if (this.trail || this.chara.b.user.weapon < 0.5 || stance(this.id).left) return; this.trail = new Trail(this.trailCol); scene.add(this.trail.mesh); }
  dispose() { this.chara.dispose(); this.trail?.dispose(); this.blob.geometry.dispose(); (this.blob.material as THREE.Material).dispose(); this.group.removeFromParent(); }
}

/** Ink ribbon left in the air by a blade: black edge, coloured belly, torn tail. */
export class Trail {
  mesh: THREE.Mesh; private N = 40; private P: THREE.BufferAttribute; private W: THREE.BufferAttribute; private pts: { a: THREE.Vector3; b: THREE.Vector3; t: number; on: boolean }[] = []; life = 0.2; col: THREE.IUniform<THREE.Color>;
  constructor(col: string) {
    const g = new THREE.BufferGeometry(), N = this.N * 4, idx: number[] = []; for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); this.P = new THREE.BufferAttribute(new Float32Array(N * 6), 3).setUsage(THREE.DynamicDrawUsage); this.W = new THREE.BufferAttribute(new Float32Array(N * 4), 2).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.P); g.setAttribute('uv', this.W); g.setIndex(idx); this.col = { value: lin(col) };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { col: this.col }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: `precision highp float; varying vec2 v; uniform vec3 col; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); } void main(){ float s=floor(v.y*22.); float n=h(vec2(s,3.)); float age=v.x; if(age>.35+n*.65||v.y<age*.75*(.6+n*.4)) discard; vec3 c=v.y>.9?vec3(1.):v.y>.62-n*.12?col:vec3(.05,.03,.06); if(age>.6&&n>.5) c=col; gl_FragColor=vec4(c,1.); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 15; this.mesh.visible = false;
  }
  push(on: boolean, a: THREE.Vector3, b: THREE.Vector3) { if (on) { this.pts.unshift({ a: a.clone(), b: b.clone(), t: 0, on }); if (this.pts.length > this.N) this.pts.pop(); } }
  update(dt: number) {
    for (const p of this.pts) p.t += dt; while (this.pts.length && this.pts[this.pts.length - 1].t > this.life) this.pts.pop(); const n = this.pts.length; this.mesh.visible = n > 1; if (n < 2) return;
    const P = this.P.array as Float32Array, W = this.W.array as Float32Array, sub = 4, cr = (p: number, q: number, r: number, s: number, t: number) => 0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t * t * t); let k = 0; const at = (i: number) => this.pts[Math.max(0, Math.min(n - 1, i))];
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < sub; j++) { const u = j / sub, A = at(i - 1), B = at(i), C = at(i + 1), D = at(i + 2), age = (B.t + (C.t - B.t) * u) / this.life; for (const e of ['a', 'b'] as const) { const o = k * 6 + (e === 'a' ? 0 : 3); P[o] = cr(A[e].x, B[e].x, C[e].x, D[e].x, u); P[o + 1] = cr(A[e].y, B[e].y, C[e].y, D[e].y, u); P[o + 2] = cr(A[e].z, B[e].z, C[e].z, D[e].z, u); } W.set([age, 0, age, 1], k * 4); k++; }
    this.mesh.geometry.setDrawRange(0, (k - 1) * 6); this.P.needsUpdate = this.W.needsUpdate = true;
  }
  private static kept = false; /** the first one leaves its shader behind for the others */
  dispose() { this.mesh.geometry.dispose(); if (Trail.kept) (this.mesh.material as THREE.Material).dispose(); Trail.kept = true; this.mesh.removeFromParent(); }
}
