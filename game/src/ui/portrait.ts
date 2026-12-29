import { pack as packed } from '../core/packs';
import { ART } from './art';
import * as THREE from 'three';
import { Actor, dyed, skinOf } from '../gfx/actor';
import { Chara } from '../chara/chara';
import { loadChara } from '../chara/store';
import { AT, pack, Rig } from '../chara/pose';
import { stance } from '../chara/stance';
import type { Mood } from '../chara/anim';
import { lin } from '../chara/ink';
import { newLight, Shadow, viewU } from '../chara/view3';
import { CHAR, ELEMENTS } from '../data/characters';
import { save } from '../core/save';

/** The photo studio: a second, transparent renderer shared by every portrait on screen. */
const V = viewU(newLight()); let S: { r: THREE.WebGLRenderer; sh: Shadow } | undefined;
export function studio() {
  if (S) return S; const cv = document.createElement('canvas'), r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.setClearColor(0, 0); r.setPixelRatio(1); cv.addEventListener('webglcontextlost', e => e.preventDefault()); return (S = { r, sh: new Shadow(V, 1024) });
}
/** Cut-out paper edge, drawn behind the figure. */
function sticker(c: Chara, w = 4.6, col = '#f4ead6', off?: THREE.Vector2) { const m = (c.line.material as THREE.ShaderMaterial).clone(); m.uniforms = { ...(c.line.material as THREE.ShaderMaterial).uniforms, width: { value: w }, ink: { value: lin(col) }, ...(off ? { off: { value: off } } : {}) }; m.depthWrite = false; m.depthTest = false; m.side = THREE.DoubleSide; const g = new THREE.BufferGeometry(), L = c.b.lods; for (const k in c.line.geometry.attributes) g.setAttribute(k, c.line.geometry.attributes[k]); g.setIndex(L ? L[Math.min(1, L.length - 1)] : c.line.geometry.index); /* a silhouette does not need the fine mesh */ const e = new THREE.SkinnedMesh(g, m); e.bind(c.skel, new THREE.Matrix4()); e.frustumCulled = false; e.renderOrder = off ? -2 : -1; c.root.add(e); return e; }
const foe = (id: string) => !CHAR[id] && !id.startsWith('npc_');
const BONE = lin('#f4ead6');
export type Frame = 'bust' | 'full' | 'knee';
export function shot(scene: THREE.Scene, b: { h: number; headC: THREE.Vector3 }, id: string, frame: Frame | 'face', W: number, H: number, zoom: number, dx: number, dy: number, cam: THREE.PerspectiveCamera, out: CanvasRenderingContext2D, ss = 1, hp?: THREE.Vector3, at?: { vis: number; cx: number; cy: number }) {
  const { r, sh } = studio(), hd = hp?.y ?? b.headC.y, mob = foe(id), k = b.h / 1.75, vis0 = (frame === 'face' ? (mob ? 0.62 : 0.46) : frame === 'bust' ? (mob ? 1.7 : 1.18) : frame === 'knee' ? 1.62 : 2.15) * (frame === 'face' ? (id === 'npc_gatto' ? 0.7 : 1) : k) / zoom, vis = at?.vis ?? vis0;
  const top = hd + (frame === 'face' ? vis * 0.5 - 0.015 : 0.24 * k + (id === 'sibilla' || id === 'minio' || id === 'capolettera' ? 0.1 : 0)), cy = frame === 'full' ? b.h * 0.5 : top - vis * 0.5; cam.fov = 19; cam.aspect = W / H; const D = vis / 2 / Math.tan(cam.fov * Math.PI / 360); cam.near = D * 0.3; cam.far = D * 2.5; cam.position.set(-dx * vis * cam.aspect, cy + 0.02 + dy * vis, D); cam.lookAt(-dx * vis * cam.aspect, cy + dy * vis, 0); if (at) { cam.position.set(at.cx, at.cy, D); cam.lookAt(at.cx, at.cy, 0); } if (hp) { cam.position.x += hp.x; cam.position.z += hp.z; } cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const w = Math.round(W * ss), h = Math.round(H * ss); if (r.domElement.width < w || r.domElement.height < h) r.setSize(Math.max(w, r.domElement.width), Math.max(h, r.domElement.height), false); const CH = r.domElement.height;
  const col = CHAR[id] ? ELEMENTS[CHAR[id].el].fx : id === 'minio' ? '#ffb43a' : '#ff4a3a'; V.light.rim.copy(lin(col)).lerp(lin('#ff4a3a'), CHAR[id]?.el === 'biacca' || CHAR[id]?.el === 'nerofumo' ? 0.8 : 0.25); V.o.res.value.set(W, H); V.o.width.value = frame === 'face' ? 2 : 1.15 * Math.max(1, H / 640) + 0.6; V.u.dotS.value = Math.max(1.1, H / 640); sh.aim(new THREE.Vector3(0, frame === 'full' ? b.h * 0.5 : hd - 0.25 * k, 0), (frame === 'full' ? 1.25 : 0.85) * k);
  r.setScissorTest(false); sh.render(r, scene); r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.setScissorTest(true); r.clear(); r.render(scene, cam); out.drawImage(r.domElement, 0, CH - h, w, h, 0, 0, out.canvas.width, out.canvas.height);
}

export const live = new Set<Portrait>(); let raf = 0, last = 0;
function loop(t: number) {
  raf = live.size ? requestAnimationFrame(loop) : 0; if (t - last < 30 && ![...live].some(p => p.fast)) return; const dt = Math.min(0.06, (t - last) / 1000); last = t;
  for (const p of live) { if (!p.cv.isConnected) { if (p.was) p.drop(); continue; } if (p.cv.closest('.bye')) continue; /* the page is leaving */ p.was = true; p.draw(dt); }
}
/** Living portrait on a 2D canvas: breathes, blinks, talks, changes its mind. */
export class Portrait {
  cv = document.createElement('canvas'); was = false; a?: Actor; id = ''; flip = false; expr?: Mood; zoom = 1; dy = 0; dx = 0; ready?: Promise<void>; /** Something is under the finger: every frame counts. */ fast = false; /** Hard shadow beside the figure, in rem: drawn with it, because a CSS shadow is worked out again at every frame. */ cast?: { x: number; y: number; col: string }; private castAt = new THREE.Vector2(); /** In the dark, listening. */ dark = false; private dk = 0; private rim?: THREE.Color; protected tok = 0; protected scene = new THREE.Scene(); protected cam = new THREE.PerspectiveCamera(); protected c2?: CanvasRenderingContext2D;
  constructor(public frame: Frame = 'bust', cls = '') { this.cv.className = cls; }
  set(id: string, o: { expr?: string; clip?: string; skin?: string | null; flip?: boolean } = {}): Promise<void> {
    if (o.expr) this.setExpr(o.expr); if (o.flip !== undefined) this.flip = o.flip; const k = ++this.tok;
    return (this.ready = (async () => {
      const a = await Actor.make(id, { base: o.clip ?? (foe(id) ? 'mob' : 'calm'), lod: 0, skin: o.skin, view: V }); if (k !== this.tok) { a.dispose(); return; } this.a?.dispose(); this.a = a; this.id = id; a.facing(this.flip ? -0.42 : 0.42, true); a.weapon(this.frame === 'full' || foe(id)); a.fps = 30; a.mood = this.expr; this.rim = (sticker(a.chara, this.frame === 'bust' ? 5 : 4).material as THREE.ShaderMaterial).uniforms.ink.value as THREE.Color; if (this.cast) sticker(a.chara, this.frame === 'bust' ? 5 : 4, this.cast.col, this.castAt); this.scene.clear(); this.scene.add(a.group); for (let i = 0; i < 20; i++) a.update(1 / 30);
      this.wake();
    })());
  }
  protected wake() { live.add(this); if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  setExpr(e: string) { this.expr = (e === 'blink' ? 'dead' : e) as Mood; if (this.a) this.a.mood = this.expr; }
  play(clip: string) { this.a?.anim.play(clip); }
  talk(on: boolean) { if (this.a) this.a.talking = on; }
  draw(dt: number) {
    if (!this.a) return; const d = Math.min(2, devicePixelRatio), w = this.cv.clientWidth, h = this.cv.clientHeight, W = Math.round(w * d), H = Math.round(h * d); if (!W || !H) return; if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
    if (this.cast) { const rem = parseFloat(getComputedStyle(document.documentElement).fontSize); this.castAt.set(this.cast.x * rem, -this.cast.y * rem); } if (this.dk !== +this.dark) { const k = +this.dark, d = Math.min(1, dt * 14); this.dk = Math.abs(k - this.dk) < 0.02 ? k : this.dk + (k - this.dk) * d; } if (this.rim) { this.a.u.dim.value = this.dk * 0.967; this.rim.copy(BONE).multiplyScalar(1 - this.dk * 0.58); } this.a.update(dt); const c = (this.c2 ??= this.cv.getContext('2d')!); c.clearRect(0, 0, W, H); shot(this.scene, this.a.chara.b, this.id, this.frame, w, h, this.zoom, this.dx, this.dy, this.cam, c, d);
  }
  drop() { live.delete(this); this.a?.dispose(); this.a = undefined; }
  stop() { this.tok++; live.delete(this); setTimeout(() => this.drop(), 600); }
}
const thumbs = new Map<string, Promise<HTMLCanvasElement>>(); let chain: Promise<unknown> = Promise.resolve();
const inks = new Map<string, Promise<HTMLImageElement>>();
const ink = (id: string) => { let p = inks.get(id); if (!p) { p = packed(`art/${id}.face.webp`).then(async b => { const i = new Image(); i.src = URL.createObjectURL(new Blob([b], { type: 'image/webp' })); await i.decode(); return i; }); inks.set(id, p); p.catch(() => inks.delete(id)); } return p; };
/** Faces photographed beforehand by tools/faces3d.cjs: a page full of people must not wait for fifteen bodies to be built. */
let album: Promise<Map<string, Blob>> | undefined; const shots = new Map<string, Promise<ImageBitmap>>();
const photo = (id: string) => {
  let p = shots.get(id); if (p) return p;
  album ??= packed('faces.bin').then(d => { const n = new DataView(d.buffer, d.byteOffset).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(d.subarray(4, 4 + n))) as Record<string, [number, number]>; return new Map(Object.entries(H).map(([k, [o, s]]) => [k, new Blob([d.slice(4 + n + o, 4 + n + o + s)], { type: 'image/webp' })])); });
  p = album.then(a => { const b = a.get(id); if (!b) throw new Error('no photo of ' + id); return createImageBitmap(b); }); shots.set(id, p); p.catch(() => { shots.delete(id); }); return p;
};
const print = (i: CanvasImageSource, o: HTMLCanvasElement) => { const x = o.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.clearRect(0, 0, o.width, o.height); x.drawImage(i, 0, 0, o.width, o.height); };
/** Builds the studio's shaders once, under a cover, and keeps them. */
export async function warmStudio() {
  if (S) return; const a = await Actor.make('rigo', { lod: 1, view: V, skin: null }), s = new THREE.Scene(), cv = document.createElement('canvas'), rem = parseFloat(getComputedStyle(document.documentElement).fontSize), d = Math.min(2, devicePixelRatio); cv.width = cv.height = 8;
  sticker(a.chara); s.add(a.group); const { r } = studio(); r.setSize(Math.round(10.6 * rem * d), Math.round(15.6 * rem * d), false); a.group.updateMatrixWorld(true); shot(s, a.chara.b, 'rigo', 'knee', 8, 8, 1, 0, 0, new THREE.PerspectiveCamera(), cv.getContext('2d')!); a.dispose();
}
/** The face for a small tile: the painted close-up if there is one, else a photograph; a new one is taken only for a costume, one at a time and without hurry. */
export function face(id: string, size = 128): HTMLCanvasElement {
  if (ART[id]) { const o = document.createElement('canvas'); o.width = o.height = size; const put = (i: HTMLImageElement) => { const x = o.getContext('2d')!, n = i.naturalWidth, t = size <= 128 ? 0.78 : 1; x.imageSmoothingQuality = 'high'; x.drawImage(i, n * (1 - t) / 2, t < 1 ? n * 0.047 : 0, n * t, n * t, 0, 0, size, size); }; /* the smallest tiles get the tighter framing */ ink(id).then(put, () => void modelled(id, size, o)); return o; }
  const o = document.createElement('canvas'); o.width = o.height = size; const sk = skinOf(id, 'skin'); if (sk) { if (!thumbs.has(id + sk.id)) void photo(id).then(p => print(p, o), () => {}); return modelled(id, size, o); }
  photo(id).then(p => print(p, o), () => void modelled(id, size, o)); return o;
}
export function modelled(id: string, size: number, out = document.createElement('canvas')): HTMLCanvasElement {
  out.width = out.height = size; const sk = skinOf(id, 'skin'), key = id + (sk?.id ?? ''); void save;
  let p = thumbs.get(key); if (!p) { p = chain.then(async () => { await new Promise(r => setTimeout(r, 140)); const b = await loadChara(id), c = new Chara(b, V, dyed(b, sk), 0), g = new Rig(c), s = new THREE.Scene(), cv = document.createElement('canvas'); cv.width = cv.height = 256; const st = stance(id), a = pack(foe(id) ? st.guard : st.stand); a.set([2, 0, 3], AT.n); a.set([0, 0, 0], AT.h); a.set([0, 0, 0], AT.s); a[AT.tw] = 0; g.grip = { r: false, l: false }; for (const n of ['R_Weapon', 'L_Weapon']) if (c.ix.has(n)) c.bone(n).scale.setScalar(1e-4); c.root.rotation.y = 0.36; s.add(c.root); g.solve(a); for (let i = 0; i < 40; i++) g.springs(1 / 30); if (CHAR[id]) c.express({ angry: 0.35 }); c.root.updateMatrixWorld(true); const hp = foe(id) ? new THREE.Vector3(0, 0.09, 0).applyMatrix4(c.bone('C_Head').matrixWorld) : undefined; shot(s, b, id, 'face', 256, 256, 1, 0, 0, new THREE.PerspectiveCamera(), cv.getContext('2d')!, 1, hp); c.dispose(); return cv; }); chain = p.catch(() => {}); thumbs.set(key, p); }
  void p.then(c => print(c, out)); return out;
}
