// Dalla descrizione vettoriale alla texture: un atlas per personaggio, generato sul telefono al volo.
import anton from '../fonts/anton-latin-400-normal.woff2?inline';
import abril from '../fonts/abril-fatface-latin-400-normal.woff2?inline';
import grenze from '../fonts/grenze-gotisch-latin-700-normal.woff2?inline';
import { INK } from './draw';
import type { Rig } from './figure';

const FONTS: Record<string, string> = { Anton: anton, 'Abril Fatface': abril, Grenze: grenze };
export function fontCss(svg: string): string {
  return Object.keys(FONTS).filter(k => svg.includes(`"${k}"`)).map(k => `@font-face{font-family:'${k}';src:url(${FONTS[k]})}`).join('');
}
export async function svgToImage(body: string, w: number, h: number): Promise<HTMLImageElement> {
  const css = fontCss(body);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${css ? `<style>${css}</style>` : ''}${body}</svg>`;
  const img = new Image(), url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try { img.src = url; await img.decode(); } finally { setTimeout(() => URL.revokeObjectURL(url), 4000); }
  return img;
}
export const mkCanvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

export interface Cell { u: number; v: number; w: number; h: number; ox: number; oy: number; pw: number; ph: number } // px atlas + riquadro in unità locali
export interface Atlas { fill: HTMLCanvasElement; ink: HTMLCanvasElement; paper: HTMLCanvasElement; cells: Map<string, Cell>; size: [number, number]; scale: number; rig: Rig; maskScale: number }

const cache = new Map<string, Promise<Atlas>>();
export function getAtlas(key: string, make: () => Rig, scale: number, keep = 14): Promise<Atlas> {
  const k = key + '@' + scale; let a = cache.get(k);
  if (a) cache.delete(k); else a = bake(make(), scale);
  cache.set(k, a);
  const same = [...cache.keys()].filter(q => q.endsWith('@' + scale)), max = scale > 0.8 ? 5 : keep; if (same.length > max) cache.delete(same[0]);
  return a;
}

async function bake(rig: Rig, scale: number): Promise<Atlas> {
  const INKR = 4.2 * scale, PAPR = 11 * scale, pad = Math.ceil(PAPR + 3);
  const items = rig.parts.map(p => ({ p, w: Math.ceil(p.box[2] * scale) + pad * 2, h: Math.ceil(p.box[3] * scale) + pad * 2 })).sort((a, b) => b.h - a.h);
  const area = items.reduce((s, i) => s + i.w * i.h, 0), W = Math.max(Math.ceil(Math.sqrt(area) * 1.08), ...items.map(i => i.w));
  const cells = new Map<string, Cell>(); let x = 0, y = 0, row = 0, body = '';
  for (const { p, w, h } of items) {
    if (x + w > W) { x = 0; y += row; row = 0; }
    cells.set(p.id, { u: x, v: y, w, h, ox: p.box[0] - pad / scale, oy: p.box[1] - pad / scale, pw: w / scale, ph: h / scale });
    body += `<svg x="${x + pad}" y="${y + pad}" width="${p.box[2] * scale}" height="${p.box[3] * scale}" viewBox="${p.box.join(' ')}" overflow="hidden">${p.svg}</svg>`;
    x += w; row = Math.max(row, h);
  }
  const H = y + row, img = await svgToImage(body, W, H);
  const fill = mkCanvas(W, H); fill.getContext('2d')!.drawImage(img, 0, 0);
  const maskScale = 0.5;
  const dil = (r: number, n: number, col: string, src: CanvasImageSource) => {
    const c = mkCanvas(W * maskScale, H * maskScale), x2 = c.getContext('2d')!;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; x2.drawImage(src, Math.cos(a) * r * maskScale, Math.sin(a) * r * maskScale, W * maskScale, H * maskScale); }
    x2.drawImage(src, 0, 0, W * maskScale, H * maskScale);
    x2.globalCompositeOperation = 'source-in'; x2.fillStyle = col; x2.fillRect(0, 0, c.width, c.height);
    return c;
  };
  const ink = dil(INKR, 12, INK, fill), paper = dil(PAPR, 20, '#f7efdf', fill);
  return { fill, ink, paper, cells, size: [W, H], scale, rig, maskScale };
}
