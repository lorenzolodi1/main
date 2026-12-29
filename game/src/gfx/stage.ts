import * as THREE from 'three';
import { printPlate, U } from './toon';
import { SHADOW, VU } from './actor';
import { save } from '../core/save';
export interface View { scene: THREE.Scene; cam: THREE.PerspectiveCamera; update(dt: number): void; /** centre and radius of what must cast shadows */ focus?(): [THREE.Vector3, number]; dispose?(): void }
const nap = (ms: number) => new Promise<void>(r => setTimeout(r, ms)), KEY = 'errata.sharp';
/** The sharpness this phone was found able to hold: next time it starts from there instead of stumbling down to it. */
const learnt = () => { try { const v = +(localStorage.getItem(KEY) ?? 2); return v >= 1 && v <= 2 ? v : 2; } catch { return 2; } }, learn = (v: number) => { try { localStorage.setItem(KEY, String(v)); } catch { /* private mode */ } };
/** Renderer unico. Qualità adattiva: scende di risoluzione prima di perdere fluidità, e dopo ogni discesa aspetta quattro volte tanto prima di risalire. */
export class Stage {
  static main: Stage;
  r: THREE.WebGLRenderer; view?: View; w = 1; h = 1; dpr = 1; private last = 0; private avg = 16; private hot = 0; private idle = 0; private patience = 1200; /** true when a full page hides the world */ cover: () => boolean = () => false; paused = false; /** the world stands still under a transition; its last picture stays on screen */ held = false; private since = 0; timeScale = 1; fps = 60;
  constructor(public canvas: HTMLCanvasElement) {
    Stage.main = this;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false }); this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.setClearColor('#120d14'); printPlate(this.r);
    new ResizeObserver(() => this.size()).observe(canvas.parentElement!); this.size(true);
    canvas.addEventListener('webglcontextlost', e => e.preventDefault());
    document.addEventListener('visibilitychange', () => { this.last = 0; });
    const loop = (t: number) => { requestAnimationFrame(loop); if (document.hidden) return; const raw = this.last ? t - this.last : 16; this.last = t; if (this.held || this.cover()) { this.since = t; return; } if (this.paused) this.since = t; this.tune(raw, t); this.frame(Math.min(raw, 50) / 1000); }; requestAnimationFrame(loop);
  }
  size(reset = false) {
    const p = this.canvas.parentElement!; this.w = Math.max(1, p.clientWidth); this.h = Math.max(1, p.clientHeight); const q = save().set.quality, max = q === 'bassa' ? 1.1 : q === 'alta' ? 2.5 : 2;
    if (reset) this.dpr = Math.min(devicePixelRatio, q === 'auto' ? learnt() : max); this.dpr = Math.min(this.dpr, max, devicePixelRatio);
    this.r.setPixelRatio(this.dpr); this.r.setSize(this.w, this.h, false); U.dot.value = 3.1 * this.dpr; VU.u.dotS.value = 1.15 * this.dpr; (VU.o.res.value as THREE.Vector2).set(this.w, this.h); VU.o.width.value = 1.5; SHADOW.on = q !== 'bassa'; if (this.view) this.fit(this.view.cam);
  }
  fit(c: THREE.PerspectiveCamera) { c.aspect = this.w / this.h; c.updateProjectionMatrix(); }
  set(v: View, keep = false) { if (!keep && this.view !== v) this.view?.dispose?.(); this.view = v; this.fit(v.cam); }
  private tune(ms: number, t: number) {
    if (this.paused || t - this.since < 1200) { this.avg = 16; this.hot = 0; return; } // passages, films and pages say nothing about how the world runs
    if (ms > 200) return; this.avg += (ms - this.avg) * 0.05; this.fps = 1000 / this.avg; if (save().set.quality !== 'auto') return;
    if (this.avg > 21) { if (++this.hot > 50 && this.dpr > 1) { this.dpr = Math.max(1, this.dpr - 0.25); this.hot = 0; this.avg = 16; this.patience *= 4; this.size(); learn(this.dpr); } this.idle = 0; } else { this.hot = 0; if (this.avg < 17.4 && ++this.idle > this.patience && this.dpr < Math.min(2, devicePixelRatio)) { this.dpr = Math.min(this.dpr + 0.25, 2); this.idle = 0; this.size(); learn(this.dpr); } }
  }
  private frame(dt: number) { const v = this.view; if (!v || this.paused) return; dt *= this.timeScale; U.time.value += dt; v.update(dt); this.paint(v); }
  private paint(v: View) { v.scene.matrixWorldAutoUpdate = false; v.scene.updateMatrixWorld(); /* once, for shadow and picture both */ const f = v.focus?.(); if (f) { SHADOW.aim(f[0], f[1]); SHADOW.render(this.r, v.scene); } else VU.u.shOn.value = 0; this.r.render(v.scene, v.cam); }
  /** Under a cover: everything the first seconds will need goes to the GPU now, seen or not. */
  async ready() {
    const v = this.view; if (!v) return; await Promise.race([this.r.compileAsync(v.scene, v.cam).catch(() => {}), nap(4000)]); if (this.view !== v) return; v.update(0.001);
    const back: (() => void)[] = []; v.scene.traverse(o => { const { visible, frustumCulled } = o; if (!visible || frustumCulled) { o.visible = true; o.frustumCulled = false; back.push(() => { o.visible = visible; o.frustumCulled = frustumCulled; }); } }); this.paint(v); for (const f of back) f();
  }
  /** Waits until the world runs evenly again, or `cap` ms at most: only then is a cover lifted. */
  settle(need = 4, cap = 700) { return new Promise<void>(ok => { const t0 = performance.now(); let l = 0, n = 0; const f = (t: number) => { if (l && t - l < 30) n++; else n = 0; l = t; n >= need || t - t0 > cap ? ok() : requestAnimationFrame(f); }; requestAnimationFrame(f); }); }
  /** Lets go of the place just left before the next one is built, so that the two never sit in memory together. */
  drop() { const v = this.view; this.view = undefined; v?.dispose?.(); }
  project(p: THREE.Vector3): { x: number; y: number; vis: boolean } { const q = p.clone().project(this.view!.cam); return { x: (q.x * 0.5 + 0.5) * this.w, y: (-q.y * 0.5 + 0.5) * this.h, vis: q.z < 1 && Math.abs(q.x) < 1.1 && Math.abs(q.y) < 1.1 }; }
}
