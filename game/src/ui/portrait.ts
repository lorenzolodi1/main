import { rigAtlas } from '../art/rigs';
import type { Atlas } from '../art/atlas';
import { mkCanvas } from '../art/atlas';
import { Animator } from '../art/anim';
import { drawRig } from '../art/draw2d';
import { BUST } from '../art/poses';
import { FIG } from '../art/cast';
import type { Expr } from '../art/figure';

const live = new Set<Portrait>(); let raf = 0, last = 0;
function loop(t: number) {
  raf = live.size ? requestAnimationFrame(loop) : 0; if (t - last < 30) return; const dt = Math.min(0.06, (t - last) / 1000); last = t;
  for (const p of live) { if (!p.cv.isConnected) { if (p.was) live.delete(p); continue; } p.was = true; p.draw(dt); }
}
export type Frame = 'bust' | 'full' | 'knee';
/** Ritratto animato su canvas 2D: respira, sbatte le ciglia, cambia espressione. */
export class Portrait {
  cv = document.createElement('canvas'); was = false; an?: Animator; at?: Atlas; id = ''; flip = false; expr?: Expr; clip = ''; hideArms = true; zoom = 1; dy = 0; dx = 0; private tok = 0;
  constructor(public frame: Frame = 'bust', cls = '') { this.cv.className = cls; }
  async set(id: string, o: { expr?: Expr; clip?: string; skin?: string | null; flip?: boolean } = {}) {
    if (o.expr) this.setExpr(o.expr); if (o.flip !== undefined) this.flip = o.flip; const k = ++this.tok;
    const at = await rigAtlas(id, 1.2, o.skin); if (k !== this.tok) return; this.at = at; this.id = id; const base = o.clip ?? (FIG[id] ? (this.frame === 'bust' ? 'bust' : 'calm') : 'mob'); this.an = new Animator(at.rig, base); this.an.exprLock = this.expr; for (let i = 0; i < 24; i++) this.an.update(1 / 30);
    live.add(this); if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
  }
  setExpr(e: Expr) { this.expr = e; if (this.an) this.an.exprLock = e; }
  draw(dt: number) {
    if (!this.at || !this.an) return; const d = Math.min(2, devicePixelRatio), W = Math.round(this.cv.clientWidth * d), H = Math.round(this.cv.clientHeight * d); if (!W || !H) return; if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
    this.an.update(dt); const c = this.cv.getContext('2d')!; c.clearRect(0, 0, W, H); const h = this.at.rig.height, mob = !FIG[this.id];
    const vis = (mob ? h * 1.18 : this.frame === 'bust' ? Math.min(h * 0.74, 620) : this.frame === 'knee' ? h * 0.9 : h * 1.2) / this.zoom, s = H / vis, y = mob ? H * 0.9 : this.frame === 'full' ? H * 0.93 : H * (this.frame === 'bust' ? 0.13 : 0.1) + h * s;
    drawRig(c, this.at, this.an.pose, this.an.expr, { x: W / 2 + this.dx * W, y: y + this.dy * H, scale: s, flip: this.flip, hide: this.frame === 'full' ? undefined : new Set(['weapon', 'off']) });
  }
  stop() { live.delete(this); this.tok++; }
}
const thumbs = new Map<string, Promise<HTMLCanvasElement>>();
/** Miniatura statica (volto) in cache. */
export function face(id: string, size = 128): HTMLCanvasElement {
  const out = mkCanvas(size, size); const key = id;
  let p = thumbs.get(key); if (!p) { p = (async () => { const at = await rigAtlas(id, 0.5, null), N = 256, c = mkCanvas(N, N), h = at.rig.height, f = !!FIG[id], s = f ? N / 292 : N / (h * 1.12); drawRig(c.getContext('2d')!, at, f ? BUST : {}, 'neutral', { x: N * (f ? 0.47 : 0.52), y: f ? h * s + N * 0.13 : N * 0.94, scale: s, hide: new Set(['weapon', 'off']) }); return c; })(); thumbs.set(key, p); }
  void p.then(c => { const x = out.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, size, size); }); return out;
}
