import type { Atlas } from './atlas';
import { solve } from './anim';
import type { Expr, Pose } from './figure';

export interface DrawOpts { x: number; y: number; scale: number; flip?: boolean; headScale?: number; paper?: boolean; hide?: Set<string>; tint?: string }
/** Disegna un rig su canvas 2D: bordo di carta ritagliata, china, colore. */
export function drawRig(ctx: CanvasRenderingContext2D, at: Atlas, pose: Pose, expr: Expr, o: DrawOpts): void {
  const m = solve(at.rig, pose, o.headScale), k = at.maskScale, base = ctx.getTransform();
  const pass = (src: HTMLCanvasElement, q: number) => {
    for (const s of at.rig.slots) {
      if (o.hide?.has(s.bone)) continue;
      const c = at.cells.get(s.group === 'face' ? 'face:' + expr : s.part); if (!c) continue;
      const b = m.get(s.bone)!;
      ctx.setTransform(base); ctx.translate(o.x, o.y); ctx.scale(o.flip ? -o.scale : o.scale, o.scale); ctx.transform(...b);
      ctx.drawImage(src, c.u * q, c.v * q, c.w * q, c.h * q, c.ox, c.oy, c.pw, c.ph);
    }
  };
  if (o.paper !== false) pass(at.paper, k);
  pass(at.ink, k); pass(at.fill, 1);
  ctx.setTransform(base);
}
