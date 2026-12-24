// Primitive del disegno vettoriale: tutto il gioco è generato da qui, zero immagini.
export type Pt = readonly [number, number, 1?]; // terzo valore = spigolo vivo
export const f = (v: number) => (Math.round(v * 10) / 10).toString();

let uid = 0;
export const newId = (p = 'i') => p + (uid++).toString(36);

/** Curva Catmull-Rom attraverso i punti; i punti marcati restano spigoli. */
export function curve(pts: readonly Pt[], closed = true, k = 0.17): string {
  const n = pts.length;
  const at = (i: number) => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1 = p1[2] ? p1 : [p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k];
    const c2 = p2[2] ? p2 : [p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k];
    d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return closed ? d + 'Z' : d;
}
export const poly = (pts: readonly Pt[]) => 'M' + pts.map(p => `${f(p[0])} ${f(p[1])}`).join('L') + 'Z';

function sample(pts: readonly Pt[], steps: number): [number, number][] {
  const out: [number, number][] = [], n = pts.length;
  const at = (i: number) => pts[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < n - 1; i++) for (let s = 0; s < steps; s++) {
    const t = s / steps, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    const q = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
    out.push([q(0), q(1)]);
  }
  out.push([pts[n - 1][0], pts[n - 1][1]]);
  return out;
}
/** Tratto di pennino: spessore variabile w0 -> w -> w1. */
export function brush(pts: readonly Pt[], w: number, w0 = 0, w1 = 0, peak = 0.45): string {
  const s = sample(pts, 7), L: string[] = [], R: string[] = [];
  s.forEach((p, i) => {
    const t = i / (s.length - 1);
    const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i + 1)];
    let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const e = t < peak ? w0 + (w - w0) * Math.sin((t / peak) * Math.PI / 2) : w1 + (w - w1) * Math.cos(((t - peak) / (1 - peak)) * Math.PI / 2);
    L.push(`${f(p[0] + nx * e / 2)} ${f(p[1] + ny * e / 2)}`);
    R.unshift(`${f(p[0] - nx * e / 2)} ${f(p[1] - ny * e / 2)}`);
  });
  return `M${L.join('L')}L${R.join('L')}Z`;
}
/** Ciocca di capelli: radice larga, punta affilata, pancia curva. */
export type Lock = readonly [x0: number, y0: number, x1: number, y1: number, bend: number, w: number];
export function lock([x0, y0, x1, y1, bend, w]: Lock): string {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  const mx = x0 + dx * 0.5 + nx * bend, my = y0 + dy * 0.5 + ny * bend, h = w / 2;
  return `M${f(x0 + nx * h)} ${f(y0 + ny * h)}Q${f(mx + nx * h * 1.5)} ${f(my + ny * h * 1.5)} ${f(x1)} ${f(y1)}Q${f(mx - nx * h * 1.1)} ${f(my - ny * h * 1.1)} ${f(x0 - nx * h)} ${f(y0 - ny * h)}Z`;
}
export function lockLine([x0, y0, x1, y1, bend, w]: Lock, side = 1, a = 0.18, b = 0.86): string {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  const q = (t: number): Pt => {
    const o = side * w * 0.2 * (1 - t), m = 2 * t * (1 - t) * bend;
    return [x0 + dx * t + nx * (m + o), y0 + dy * t + ny * (m + o)];
  };
  return brush([q(a), q((a + b) / 2), q(b)], Math.max(2, w * 0.09));
}

export const path = (d: string, fill: string, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
export const line = (d: string, col = INK, w = 3, extra = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
export const g = (t: string, ...c: string[]) => `<g transform="${t}">${c.join('')}</g>`;
export const clip = (d: string, ...c: string[]) => { const i = newId('c'); return `<clipPath id="${i}"><path d="${d}"/></clipPath><g clip-path="url(#${i})">${c.join('')}</g>`; };

export const INK = '#120d14';
export const BONE = '#f4ead6';

/** Forma cel-shaded: campitura, ombra ritagliata dentro, contorno a china. */
export function shape(d: string, fill: string, o: { sh?: string | string[]; shc?: string; hi?: string | string[]; hic?: string; in?: string; lw?: number } = {}): string {
  const arr = (x?: string | string[]) => x === undefined ? [] : Array.isArray(x) ? x : [x];
  const inner = arr(o.sh).map(p => path(p, o.shc ?? dark(fill))).join('') + arr(o.hi).map(p => path(p, o.hic ?? light(fill))).join('') + (o.in ?? '');
  return path(d, fill) + (inner ? clip(d, inner) : '') + (o.lw === 0 ? '' : line(d, INK, o.lw ?? 3.2));
}

// ---------- colore
export function rgb(h: string): [number, number, number] { if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; const v = parseInt(h.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255]; }
export const hex = (r: number, gg: number, b: number) => '#' + [r, gg, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export function mix(a: string, b: string, t: number): string { const x = rgb(a), y = rgb(b); return hex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); }
/** Ombra: scurisce virando verso il viola-inchiostro, mai verso il grigio. */
export const dark = (c: string, t = 0.42) => { const [r, gg, b] = rgb(c); return mix(hex(r * 0.82, gg * 0.7, b * 0.86), '#1a0f2a', t * 0.62); };
export const light = (c: string, t = 0.4) => mix(c, '#fff4dc', t);
export function hsl(h: number, s: number, l: number): string {
  const a = s * Math.min(l, 1 - l), k = (n: number) => (n + h / 30) % 12, c = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return hex(c(0) * 255, c(8) * 255, c(4) * 255);
}
/** Tratteggio da incisione (l'ingrediente "Metaphor"). */
export function hatch(x: number, y: number, w: number, h: number, gap = 6, ang = -40, col = INK, sw = 1.6, op = 0.5): string {
  let s = ''; const r = Math.hypot(w, h);
  for (let i = -r; i < r; i += gap) s += `M${f(-r)} ${f(i)}L${f(r)} ${f(i + (Math.sin(i * 12.9) * gap) / 5)}`;
  return `<g transform="translate(${f(x + w / 2)} ${f(y + h / 2)}) rotate(${ang})" opacity="${op}">${line(s, col, sw)}</g>`;
}
