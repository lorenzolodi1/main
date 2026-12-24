import { mkCanvas } from '../art/atlas';
export interface FaceSpec { skin: string; iris: string; iris2?: string; brow: string; lash?: string; lip?: string; pupil?: 'round' | 'slit' | 'none' | 'ring' | 'cross'; tired?: number; blush?: number; stubble?: string; draw?: (c: CanvasRenderingContext2D, S: number) => void; sclera?: string; makeup?: string; dead?: 'L' | 'R' }
/** Atlas regions in UV space [x, y, w, h]; index = face part (mouth, iris, skin, white, line, brow, high). */
export const REG: [number, number, number, number][] = [[0.6875, 0, 0.15625, 0.15625], [0, 0.6875, 0.625, 0.3125], [0, 0, 0.6875, 0.6875], [0.6875, 0.15625, 0.3125, 0.15625], [0.6875, 0.3125, 0.25, 0.0625], [0.6875, 0.39, 0.25, 0.0625], [0.6875, 0.47, 0.06, 0.06]];
const hex = (h: string) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
export const tone = (h: string, k: number, to = '#000000') => { const a = hex(h), b = hex(to); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join()})`; };
export function paintFace(f: FaceSpec): HTMLCanvasElement {
  const N = 1024, c = mkCanvas(N, N), x = c.getContext('2d')!, R = (i: number) => REG[i].map(v => v * N); x.fillStyle = f.skin; x.fillRect(0, 0, N, N); const S = R(2)[2], ink = f.lash ?? '#140a12';
  x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; const P = (u: number, v: number): [number, number] => [u * S, v * S];
  if (f.blush) { x.fillStyle = `rgba(190,60,60,${f.blush})`; for (const u of [0.3, 0.7]) { x.beginPath(); x.ellipse(...P(u, 0.625), S * 0.05, S * 0.022, 0, 0, 7); x.fill(); } }
  for (const s of [-1, 1]) {
    if (f.tired) { x.strokeStyle = tone(f.skin, 0.5, '#5a2238'); x.globalAlpha = f.tired; x.lineWidth = S * 0.0036; x.beginPath(); x.moveTo(...P(0.5 + s * 0.105, 0.586)); x.quadraticCurveTo(...P(0.5 + s * 0.15, 0.606), ...P(0.5 + s * 0.2, 0.588)); x.stroke(); x.fillStyle = tone(f.skin, 0.45, '#7a3050'); x.globalAlpha = f.tired * 0.35; x.beginPath(); x.ellipse(...P(0.5 + s * 0.155, 0.578), S * 0.055, S * 0.02, 0, 0, 7); x.fill(); x.globalAlpha = 1; }
    if (f.makeup) { x.fillStyle = f.makeup; x.beginPath(); x.moveTo(...P(0.5 + s * 0.098, 0.52)); x.quadraticCurveTo(...P(0.5 + s * 0.15, 0.488), ...P(0.5 + s * 0.235, 0.505)); x.quadraticCurveTo(...P(0.5 + s * 0.22, 0.55), ...P(0.5 + s * 0.205, 0.56)); x.quadraticCurveTo(...P(0.5 + s * 0.15, 0.515), ...P(0.5 + s * 0.098, 0.52)); x.fill(); }
    x.strokeStyle = tone(f.skin, 0.55, '#3a1424'); x.lineWidth = S * 0.0042; x.beginPath(); x.moveTo(...P(0.5 + s * 0.112, 0.502)); x.quadraticCurveTo(...P(0.5 + s * 0.16, 0.482), ...P(0.5 + s * 0.21, 0.503)); x.stroke();
  }
  x.strokeStyle = tone(f.skin, 0.62, '#4a1626'); x.lineWidth = S * 0.0045; x.beginPath(); x.moveTo(...P(0.506, 0.655)); x.lineTo(...P(0.495, 0.672)); x.lineTo(...P(0.503, 0.6755)); x.stroke();
  if (f.lip) { x.fillStyle = f.lip; x.beginPath(); x.moveTo(...P(0.445, 0.757)); x.quadraticCurveTo(...P(0.475, 0.742), ...P(0.5, 0.748)); x.quadraticCurveTo(...P(0.525, 0.742), ...P(0.555, 0.757)); x.quadraticCurveTo(...P(0.5, 0.79), ...P(0.445, 0.757)); x.fill(); }
  x.strokeStyle = '#3c1220'; x.lineWidth = S * 0.0055; x.beginPath(); x.moveTo(...P(0.436, 0.7565)); x.quadraticCurveTo(...P(0.5, 0.7575), ...P(0.564, 0.7565)); x.stroke(); x.strokeStyle = tone(f.skin, 0.4, '#5a2030'); x.lineWidth = S * 0.0035; x.beginPath(); x.moveTo(...P(0.482, 0.792)); x.lineTo(...P(0.518, 0.792)); x.stroke();
  if (f.stubble) { x.fillStyle = f.stubble; for (let i = 0; i < 900; i++) { const a = Math.random() * Math.PI, r = 0.75 + Math.random() * 0.4; const u = 0.5 + Math.cos(a) * 0.2 * r, v = 0.74 + Math.sin(a) * 0.115 * r; x.fillRect(u * S, v * S, 1.6, 2.6); } }
  f.draw?.(x, S); x.restore();
  // iris: flat graphic shapes, hard edges
  const [ix, iy, iw, ih] = R(1); x.save(); x.translate(ix, iy); x.fillStyle = ink; x.fillRect(0, 0, iw, ih);
  for (const [k, u] of [['R', 0.253], ['L', 0.747]] as const) {
    x.save(); x.translate(u * iw, 0.51 * ih); x.scale(iw * 0.106, ih * 0.245); const dead = f.dead === k, col = dead ? '#b9b4b0' : k === 'L' && f.iris2 ? f.iris2 : f.iris; x.fillStyle = tone(col, 0.72); x.beginPath(); x.arc(0, 0, 1.02, 0, 7); x.fill(); const g = x.createLinearGradient(0, -0.9, 0, 0.9); g.addColorStop(0, tone(col, 0.75)); g.addColorStop(0.42, tone(col, 0.35)); g.addColorStop(0.43, col); g.addColorStop(0.78, tone(col, 0.12, '#ffffff')); g.addColorStop(1, tone(col, 0.45, '#ffffff')); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 0.86, 0, 7); x.fill();
    x.strokeStyle = tone(col, 0.5); x.lineWidth = 0.05; for (let i = 0; i < 14; i++) { const a = 0.35 + (i / 13) * 2.45; x.beginPath(); x.moveTo(Math.cos(a) * 0.46, Math.sin(a) * 0.46); x.lineTo(Math.cos(a) * 0.72, Math.sin(a) * 0.72); x.stroke(); }
    if (!dead) { x.fillStyle = ink; x.strokeStyle = ink; x.lineWidth = 0.12; if (f.pupil === 'slit') { x.beginPath(); x.ellipse(0, 0.02, 0.14, 0.66, 0, 0, 7); x.fill(); } else if (f.pupil === 'ring') { x.beginPath(); x.arc(0, 0, 0.42, 0, 7); x.stroke(); x.beginPath(); x.arc(0, 0, 0.14, 0, 7); x.fill(); } else if (f.pupil === 'cross') { x.fillRect(-0.09, -0.55, 0.18, 1.1); x.fillRect(-0.42, -0.2, 0.84, 0.18); } else if (f.pupil !== 'none') { x.beginPath(); x.ellipse(0, 0.02, 0.36, 0.44, 0, 0, 7); x.fill(); } }
    x.restore();
  } x.restore();
  const [mx, my, mw, mh] = R(0); x.fillStyle = '#f3ebe0'; x.fillRect(mx, my, mw / 2, mh / 2); x.fillStyle = '#8c2434'; x.fillRect(mx + mw / 2, my, mw / 2, mh / 2); x.fillStyle = '#4a0f1c'; x.fillRect(mx, my + mh / 2, mw, mh / 2);
  const [wx, wy, ww, wh] = R(3), sc = f.sclera ?? '#f1ece4'; x.fillStyle = sc; x.fillRect(wx, wy, ww, wh); const sg = x.createLinearGradient(0, wy, 0, wy + wh); sg.addColorStop(0, tone(sc, 0.62, '#4a2a4a')); sg.addColorStop(0.36, tone(sc, 0.5, '#5a3a5a')); sg.addColorStop(0.44, sc); x.fillStyle = sg; x.fillRect(wx, wy, ww, wh);
  const fl = (i: number, col: string) => { const [a, b, w, h] = R(i); x.fillStyle = col; x.fillRect(a - 3, b - 3, w + 6, h + 6); }; fl(4, ink); fl(5, f.brow); fl(6, '#ffffff'); return c;
}
