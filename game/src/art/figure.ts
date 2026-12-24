import { INK, BONE, Pt, Lock, brush, clip, curve, dark, f, g, hatch, light, line, lock, lockLine, mix, path, poly, shape } from './draw';

export interface Pal { skin: string; hair: string; main: string; second: string; accent: string; metal: string; eye: string; shirt: string; pants: string; boots: string; glove: string }
export interface Part { id: string; svg: string; box: readonly [number, number, number, number] }
export interface Bone { id: string; parent?: string; x: number; y: number }
export interface Slot { part: string; bone: string; group?: string }
export interface Rig { parts: Part[]; bones: Bone[]; slots: Slot[]; height: number; foot: number }

export type Build = 'M' | 'F' | 'B' | 'K';
export interface Dim { sh: number; wa: number; hip: number; T: number; A1: number; A2: number; L1: number; L2: number; aw: number; lw: number; head: number }
export const DIM: Record<Build, Dim> = {
  M: { sh: 80, wa: 46, hip: 46, T: 232, A1: 118, A2: 104, L1: 196, L2: 196, aw: 30, lw: 44, head: 1 },
  F: { sh: 58, wa: 34, hip: 48, T: 216, A1: 108, A2: 98, L1: 200, L2: 196, aw: 23, lw: 42, head: 1 },
  B: { sh: 104, wa: 68, hip: 62, T: 252, A1: 128, A2: 112, L1: 188, L2: 194, aw: 44, lw: 58, head: 1 },
  K: { sh: 50, wa: 36, hip: 38, T: 170, A1: 84, A2: 74, L1: 128, L2: 132, aw: 24, lw: 36, head: 0.98 },
};

export type Expr = 'neutral' | 'blink' | 'smile' | 'angry' | 'shout' | 'hurt' | 'sad' | 'smirk';
export const EXPRS: Expr[] = ['neutral', 'blink', 'smile', 'angry', 'shout', 'hurt', 'sad', 'smirk'];

export interface EyeStyle { w: number; h: number; tilt: number; lash: number; iris: number; lashes?: boolean; heavy?: number; pupil?: 'dot' | 'slit' | 'ring' | 'cross' }
export interface HairDef { back?: Lock[]; front: Lock[]; top?: Lock[]; tail?: Lock[]; tailAt?: readonly [number, number]; cap?: readonly Pt[]; streak?: number[]; shine?: boolean; shave?: boolean }

export interface Ctx { d: Dim; p: Pal; F: boolean }
export interface FigureDef {
  build: Build; pal: Pal; eye: EyeStyle; brow: number; hair: HairDef; jaw?: number;
  sleeve: 'fit' | 'wide' | 'puff' | 'bare' | 'rolled'; gloves?: boolean; wraps?: boolean;
  legs: 'slim' | 'baggy' | 'bare'; boot: number; strap?: number;
  torso: (c: Ctx) => string;
  skirt?: (c: Ctx) => string; // falda davanti
  tails?: (c: Ctx) => string; // falda dietro
  cape?: (c: Ctx) => string;  // mantello / sciarpa dietro
  headOver?: (c: Ctx) => string; // sopra i capelli (cappelli, cuffie)
  headUnder?: (c: Ctx) => string; // dietro la testa
  faceUnder?: (c: Ctx) => string; // barba, trucco: sotto occhi e bocca
  faceOver?: (c: Ctx) => string; // occhiali, bende: sopra gli occhi, sotto la frangia
  weapon?: (c: Ctx) => string; weaponBox?: readonly [number, number, number, number];
  off?: (c: Ctx) => string; offBox?: readonly [number, number, number, number]; // oggetto nella mano lontana
}

const FX = 10, FY = -106; // origine viso (tra gli occhi) rispetto alla base del collo

// ---------------------------------------------------------------- viso
function faceShape(F: boolean, jaw = 0): Pt[] {
  const j = (F ? -1 : 7) + jaw;
  return [[-57, -44], [-60, -4], [-54, 26 + j * 0.4], [-34 - j * 0.6, 50 + j], [6, 73 + j], [19, 75 + j], [36, 56 + j], [47, 28 + j * 0.4], [45.5, 7], [50, -14], [47, -52], [0, -92]];
}
function eyeSvg(cx: number, cy: number, sc: number, out: number, s: EyeStyle, p: Pal, e: Expr): string {
  const w = s.w * sc, open = ({ neutral: 1, blink: 0, smile: 0.9, angry: 0.78, shout: 1.02, hurt: 0.4, sad: 0.8, smirk: 0.74 } as const)[e] - (s.heavy ?? 0) * (e === 'shout' ? 0 : 1);
  const h = s.h, ix = cx - out * w * 0.5, ox = cx + out * w * 0.52, iy = cy + h * 0.2, oy = cy - s.tilt - (e === 'angry' || e === 'shout' ? 2 : e === 'sad' ? -4 : 0);
  if (e === 'blink') return path(brush([[ix, iy - 1], [cx, cy + h * 0.44], [ox + out * 4, oy + 5]], s.lash * 1.05, 1.2, 1.4), INK) + (s.lashes ? path(brush([[ox - out * 2, oy + 6], [ox + out * 9, oy + 9]], 3.4, 3, 0), INK) : '');
  if (e === 'hurt') return path(brush([[ox + out * 3, cy - 8], [cx - out * 2, cy + 2], [ix, cy + 1]], s.lash * 1.1, 2, 1), INK) + path(brush([[cx - out * 2, cy + 2], [ox, cy + 9]], s.lash * 0.8, 3, 0), INK);
  const top = cy - h * 0.56 * open, bot = cy + h * 0.46;
  const inner = e === 'angry' || e === 'shout' ? 3 : 0;
  const lid: Pt[] = [[ix, iy + inner], [cx - out * w * 0.24, top + h * 0.07 + inner], [cx + out * w * 0.16, top], [ox, oy]];
  const white = curve([[ix, iy + inner, 1], [cx - out * w * 0.24, top + h * 0.07 + inner], [cx + out * w * 0.16, top], [ox, oy, 1], [cx + out * w * 0.3, bot - 2], [cx - out * w * 0.16, bot]]);
  const r = s.iris * (0.5 + sc * 0.5), ry = r * (h > 28 ? 1.4 : 1.25), ex = cx + 2.4, ey = cy - h * 0.01 + (e === 'sad' ? 1.5 : 0);
  const el = (x: number, y: number, a: number, b: number, c: string, x2 = '') => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(a)}" ry="${f(b)}" fill="${c}" ${x2}/>`;
  const pup = s.pupil === 'slit' ? el(ex, ey, r * 0.2, ry * 0.66, INK) : s.pupil === 'ring' ? el(ex, ey, r * 0.55, ry * 0.55, INK) + el(ex, ey, r * 0.3, ry * 0.3, light(p.eye, 0.5)) : s.pupil === 'cross' ? path(poly([[ex - r * .16, ey - ry * .6], [ex + r * .16, ey - ry * .6], [ex + r * .16, ey + ry * .6], [ex - r * .16, ey + ry * .6]]) + poly([[ex - r * .55, ey - 2], [ex + r * .55, ey - 2], [ex + r * .55, ey + 2], [ex - r * .55, ey + 2]]), INK) : el(ex, ey, r * 0.42, ry * 0.46, INK);
  const iris = el(ex, ey, r, ry, INK) + el(ex, ey, r - 1.6, ry - 1.6, p.eye) + clip(`M${f(ex - r)} ${f(ey - ry)}h${f(2 * r)}v${f(ry * 1.02)}q${f(-r)} ${f(ry * 0.3)} ${f(-2 * r)} 0Z`, el(ex, ey, r - 1.6, ry - 1.6, dark(p.eye, 0.75))) + el(ex, ey + ry * 0.58, r * 0.6, ry * 0.26, light(p.eye, 0.55)) + pup
    + el(ex + r * 0.36, ey - ry * 0.42, r * 0.3, ry * 0.25, '#fff') + el(ex - r * 0.42, ey + ry * 0.36, r * 0.15, ry * 0.13, '#fff');
  const lash = brush([...lid, [ox + out * 6, oy - (s.lashes ? 5 : 1)]], s.lash, 1.4, 0, 0.62);
  let o = path(white, '#fdf6ee') + clip(white, path(curve([[cx - w, top - 12], [cx + w, top - 12], [cx + w, top + h * 0.26], [cx - w, top + h * 0.26]]), '#c9b6c4') + iris) + path(lash, INK);
  o += path(brush([[cx - out * w * 0.1, bot + 0.4], [cx + out * w * 0.24, bot - 0.6], [ox - out * 2, oy + h * 0.32]], 2.1, 0.4, 1), INK);
  if (s.lashes) o += path(brush([[ox - out * 3, oy + 1], [ox + out * 9, oy + 1]], 3.6, 3, 0), INK) + path(brush([[ox - out * 7, oy - 4], [ox + out * 6, oy - 11]], 3.2, 3, 0), INK);
  o += path(brush([[ix + out * 5, top - 1 + inner], [cx + out * w * 0.12, top - 6.5], [ox - out * 1, oy - 7]], 1.8, 0, 0), INK, 'opacity=".75"');
  if (s.heavy) o += path(brush([[ix + out * 2, bot + 5], [cx, bot + 7.5], [ox - out * 5, bot + 3]], 2, 0, 0), mix(p.skin, '#5a2a4a', 0.55));
  return o;
}
function browSvg(cx: number, w: number, out: number, th: number, col: string, e: Expr, y0: number): string {
  const a = ({ neutral: 0, blink: 0, smile: -2, angry: 8, shout: 9, hurt: 5, sad: -8, smirk: out < 0 ? 3 : -5 } as const)[e]; // positivo = interno giù
  const lift = ({ neutral: 0, blink: 1, smile: -3, angry: 4, shout: 2, hurt: 4, sad: -1, smirk: 0 } as const)[e];
  const y = y0 + lift, ix = cx - out * w * 0.5, ox = cx + out * w * 0.56;
  return path(brush([[ix, y + a * 0.75], [cx + out * w * 0.12, y - 4 - a * 0.25], [ox, y + 2 - a * 0.45]], th, th * 0.72, 0, 0.32), col);
}
function mouthSvg(e: Expr, p: Pal, F: boolean): string {
  const x = 19, y = F ? 46 : 51, l = (pts: Pt[], w = 2.8) => path(brush(pts, w, 0.8, 0.6), INK);
  const under = path(brush([[x - 5, y + 9], [x + 5, y + 8.5]], 1.8, 0, 0), dark(p.skin, 0.5));
  switch (e) {
    case 'smile': return path(curve([[x - 14, y - 4, 1], [x, y - 1], [x + 12, y - 5, 1], [x + 7, y + 6], [x - 5, y + 7]]), '#7a1f2e') + clip(curve([[x - 14, y - 4, 1], [x, y - 1], [x + 12, y - 5, 1], [x + 7, y + 6], [x - 5, y + 7]]), path(`M${x - 16} ${y - 9}h32v8h-32Z`, '#fff')) + l([[x - 16, y - 5], [x, y - 1], [x + 14, y - 6]], 3) + under;
    case 'smirk': return l([[x - 11, y + 2], [x + 2, y + 2], [x + 14, y - 5]], 3.2) + l([[x + 13, y - 8], [x + 15, y - 3]], 2) + under;
    case 'angry': return path(curve([[x - 12, y + 3, 1], [x, y - 3], [x + 11, y + 1, 1], [x + 9, y + 5], [x - 9, y + 7]]), '#fff') + line(`M${x - 5} ${y - 1}v8M${x + 1} ${y - 2}v8M${x + 6} ${y - 1}v6`, '#8d7a86', 1) + line(curve([[x - 12, y + 3, 1], [x, y - 3], [x + 11, y + 1, 1], [x + 9, y + 5], [x - 9, y + 7]]), INK, 2.2);
    case 'shout': { const m = curve([[x - 15, y - 5, 1], [x, y - 9], [x + 13, y - 7, 1], [x + 11, y + 8], [x, y + 16], [x - 11, y + 10]]); return path(m, '#5e1424') + clip(m, path(`M${x - 18} ${y - 14}h36v9h-36Z`, '#fff') + path(curve([[x - 9, y + 16], [x, y + 6], [x + 9, y + 15], [x, y + 22]]), '#e0596a')) + line(m, INK, 2.6); }
    case 'hurt': { const m = curve([[x - 11, y + 4], [x - 4, y - 3], [x + 4, y + 1], [x + 11, y - 3], [x + 9, y + 6], [x - 4, y + 9]]); return path(m, '#fff') + line(m, INK, 2.4) + line(`M${x - 10} ${y + 4}L${x + 9} ${y + 1}`, INK, 1.4); }
    case 'sad': return l([[x - 10, y + 4], [x, y], [x + 9, y + 4]], 2.8) + under;
    default: return l([[x - 11, y - 0.5], [x + 1, y + 1.5], [x + 11, y - 1.5]], 2.8) + under;
  }
}
function features(d: FigureDef, e: Expr): string {
  const F = d.build === 'F', K = d.build === 'K', ey = K ? 6 : F ? 4 : 2, s = d.eye, bc = mix(d.pal.hair, INK, 0.55);
  let o = eyeSvg(-21, ey, 1, -1, s, d.pal, e) + eyeSvg(33, ey, 0.76, 1, s, d.pal, e);
  const by = ey - s.h * 0.62 - 12;
  o += browSvg(-22, s.w * 1.12, -1, d.brow, bc, e, by) + browSvg(33, s.w * 0.84, 1, d.brow * 0.92, bc, e, by);
  o += mouthSvg(e, d.pal, F || K);
  if (e === 'hurt' || e === 'shout') o += path(brush([[-46, 22], [-40, 29]], 1.8, 0, 0) + brush([[-40, 21], [-34, 28]], 1.8, 0, 0), mix(d.pal.skin, '#b0304a', 0.6));
  if (e === 'sad') o += path(curve([[42, 20], [45, 28], [41, 33], [38, 28]]), '#bfe3f2') + line(curve([[42, 20], [45, 28], [41, 33], [38, 28]]), INK, 1.4);
  return o;
}

// ---------------------------------------------------------------- testa
function headBase(d: FigureDef, part: 'neck' | 'face'): string {
  const p = d.pal, F = d.build === 'F', fs = faceShape(F || d.build === 'K', d.jaw), sk = dark(p.skin, 0.36);
  const nw = d.build === 'B' ? 40 : F ? 19 : 26;
  const neck = curve([[-nw + 2, -62, 1], [-nw, -20], [-nw - 10, 14, 1], [nw + 10, 14, 1], [nw - 2, -22], [nw, -60, 1]]);
  const face = curve(fs);
  const hairShadow = d.hair.front.map(l => lock(l)).join('');
  const ear = curve([[-56, -8], [-68, -14], [-71, 4], [-62, 24], [-53, 24]]);
  if (part === 'neck') return shape(neck, p.skin, { sh: curve([[-60, -80], [60, -80], [44, -26], [10, -4], [-26, -14]]), shc: sk });
  const fo = shape(ear, p.skin, { shc: sk, sh: curve([[-66, -6], [-58, -4], [-56, 16], [-64, 12]]) })
    + path(face, p.skin)
    + clip(face,
      path(curve([[-70, -60], [-46, -40], [-50, 20], [-22, 52], [6, 90], [-70, 90]]), sk),
      g('translate(-3 11)', path(hairShadow, sk)),
      hatch(-58, 24, 20, 34, 6.5, -52, dark(p.skin, 0.9), 1.5, 0.5))
    + line(face, INK, 3.4)
    + path(brush([[25, 22], [29, 29], [21, 31]], 2.6, 0.4, 0.3), INK) + path(poly([[21, 31], [28, 30], [23, 35]]), sk);
  return g(`translate(${FX} ${FY})`, fo, d.faceUnder?.({ d: DIM[d.build], p, F }) ?? '');
}
function hairGroup(ls: Lock[], col: string, sh: string, hi: string, o: { cap?: readonly Pt[]; shine?: boolean; streak?: Set<number>; accent?: string; lw?: number } = {}): string {
  const ds = ls.map(l => lock(l)), cap = o.cap ? curve(o.cap) : '';
  let s = [cap, ...ds].filter(Boolean).map(d => line(d, INK, (o.lw ?? 3.4) * 2)).join('');
  if (cap) s += path(cap, col);
  ds.forEach((d, i) => {
    const c = o.streak?.has(i) ? o.accent! : col, L = ls[i];
    s += path(d, c);
    s += path(lock([L[0] - 2, L[1], L[2], L[3], L[4] * 1.02 + (L[4] >= 0 ? -1 : 1) * L[5] * 0.26, L[5] * 0.5]), dark(c, 0.55));
  });
  ls.forEach(l => { s += path(lockLine(l, 1), INK, 'opacity=".8"'); });
  if (cap && o.shine) {
    let z = '', y = -78; // riflesso a zig-zag da incisione
    for (let i = 0; i <= 9; i++) { const x = -52 + i * 11, yy = y + Math.pow((i - 5) / 5, 2) * 26; z += `${i ? 'L' : 'M'}${f(x)} ${f(yy - (i % 2 ? 9 : 1))}`; }
    for (let i = 9; i >= 0; i--) { const x = -52 + i * 11, yy = y + Math.pow((i - 5) / 5, 2) * 26; z += `L${f(x)} ${f(yy + (i % 2 ? 9 : 3))}`; }
    s += clip([cap, ...ds].join(''), path(z + 'Z', hi, 'opacity=".9"'));
  }
  return s + (sh ? '' : '');
}
const CAP: Pt[] = [[-64, 0], [-70, -46], [-54, -96], [-10, -118], [36, -106], [58, -68], [54, -30], [34, -62], [-20, -70], [-46, -40]];
const CAPBACK: Pt[] = [[-66, 20], [-72, -46], [-54, -96], [-10, -118], [36, -106], [58, -68], [52, 10], [20, 46], [-40, 50]];

// ---------------------------------------------------------------- arti
function limb(L: number, w0: number, w1: number, fill: string, bow = 0, ext: { sh?: number; in?: string } = {}): string {
  const d = curve([[-w0 / 2, -w0 * 0.28], [0, -w0 * 0.52], [w0 / 2, -w0 * 0.28], [w0 * 0.5 + bow, L * 0.4], [w1 / 2, L], [0, L + w1 * 0.34], [-w1 / 2, L], [-w0 * 0.5 - bow * 0.4, L * 0.4]]);
  // il contorno resta aperto in alto: spalle e gomiti si fondono senza "snodi da burattino"
  const open = curve([[w0 / 2, -w0 * 0.1], [w0 * 0.5 + bow, L * 0.4], [w1 / 2, L], [0, L + w1 * 0.34], [-w1 / 2, L], [-w0 * 0.5 - bow * 0.4, L * 0.4], [-w0 / 2, -w0 * 0.2]], false);
  return shape(d, fill, { sh: curve([[-w0, -w0], [-w0 * (ext.sh ?? 0.08), -w0 * 0.4], [-w0 * 0.12, L * 0.5], [-w1 * 0.05, L * 1.2], [-w0, L * 1.2]]), in: ext.in, lw: 0 }) + line(open, INK, 3.2);
}
function hand(p: Pal, d: FigureDef, w: number): string {
  const c = d.gloves ? p.glove : d.wraps ? mix(BONE, p.skin, 0.2) : p.skin, k = w / 24;
  const h = curve([[-10 * k, -4], [11 * k, -4], [16 * k, 12 * k], [15 * k, 28 * k], [4 * k, 35 * k], [-9 * k, 32 * k], [-13 * k, 14 * k]]);
  let s = shape(h, c, { sh: curve([[-16 * k, -6], [-4 * k, 0], [-4 * k, 40 * k], [-20 * k, 40 * k]]) });
  s += line(`M${f(15 * k)} ${f(17 * k)}q${f(-9 * k)} ${f(1 * k)} ${f(-13 * k)} ${f(3 * k)}M${f(14 * k)} ${f(24 * k)}q${f(-8 * k)} ${f(1 * k)} ${f(-12 * k)} ${f(2 * k)}M${f(10 * k)} ${f(31 * k)}q${f(-6 * k)} ${f(-1 * k)} ${f(-9 * k)} ${f(0)}`, INK, 1.8);
  s += shape(curve([[8 * k, 0], [16 * k, 6 * k], [10 * k, 17 * k], [0, 18 * k], [1 * k, 10 * k]]), c, { lw: 2.2 });
  return s;
}
function upperArm(d: FigureDef, D: Dim): string {
  const p = d.pal, w = D.aw, L = D.A1;
  if (d.sleeve === 'bare' || d.sleeve === 'rolled' && false) return limb(L, w, w * 0.82, p.skin, 2);
  if (d.sleeve === 'puff') return limb(L, w * 0.9, w * 0.8, p.main) + shape(curve([[-w * 0.8, -4], [0, -w * 0.72], [w * 0.8, -4], [w * 0.95, L * 0.3], [w * 0.5, L * 0.52], [-w * 0.5, L * 0.52], [-w * 0.95, L * 0.3]]), p.main, { sh: curve([[-w * 1.2, -20], [-w * 0.2, -10], [-w * 0.3, L * 0.6], [-w * 1.2, L * 0.6]]), in: line(`M${f(-w * .4)} ${f(L * .5)}L${f(-w * .5)} ${f(L * .3)}M0 ${f(L * .5)}L0 ${f(L * .26)}M${f(w * .4)} ${f(L * .5)}L${f(w * .45)} ${f(L * .3)}`, INK, 2) });
  const k = d.sleeve === 'wide' ? 1.22 : 1.12;
  return limb(L, w * k, w * (d.sleeve === 'wide' ? 1.15 : 1), p.main, 3, { in: path(brush([[-w * 0.5, L * 0.8], [0, L * 0.86], [w * 0.4, L * 0.78]], 2.6, 0, 0) + brush([[w * 0.55, L * 0.66], [w * 0.1, L * 0.72]], 2.4, 0, 0), INK) });
}
function foreArm(d: FigureDef, D: Dim): string {
  const p = d.pal, w = D.aw, L = D.A2, H = g(`translate(0 ${L})`, hand(p, d, w));
  if (d.sleeve === 'bare' || d.sleeve === 'rolled') {
    const c = d.wraps ? mix(BONE, p.skin, 0.2) : p.skin;
    let s = H + limb(L, w * 0.92, w * 0.66, c, 2, { in: d.wraps ? line([0.2, 0.38, 0.56, 0.74, 0.92].map(t => `M${f(-w)} ${f(L * t + 7)}L${f(w)} ${f(L * t - 7)}`).join(''), INK, 1.8) : '' });
    if (d.sleeve === 'rolled') s += shape(curve([[-w * 0.66, -w * 0.4], [w * 0.66, -w * 0.4], [w * 0.7, L * 0.2], [-w * 0.7, L * 0.24]]), p.main, { in: line(`M${f(-w)} ${f(L * 0.1)}L${f(w)} ${f(L * 0.06)}`, INK, 2) });
    return s;
  }
  if (d.sleeve === 'wide') return H + shape(curve([[-w * 0.6, -w * 0.3], [0, -w * 0.5], [w * 0.6, -w * 0.3], [w * 0.95, L * 0.92, 1], [0, L * 1.04], [-w * 1.15, L * 0.94, 1]]), p.main, { sh: curve([[-w * 2, -20], [-w * 0.1, -14], [-w * 0.3, L * 1.2], [-w * 2, L * 1.2]]), in: path(curve([[-w * 2, L * 0.8], [0, L * 0.9], [w * 2, L * 0.78], [w * 2, L * 0.88], [0, L], [-w * 2, L * 0.9]]), p.accent) });
  const cuff = shape(curve([[-w * 0.56, L * 0.74, 1], [0, L * 0.78], [w * 0.56, L * 0.74, 1], [w * 0.54, L * 0.99, 1], [0, L * 1.04], [-w * 0.54, L * 0.99, 1]]), p.second, { in: path(curve([[-w, L * 0.72], [-w * 0.1, L * 0.72], [-w * 0.1, L * 1.1], [-w, L * 1.1]]), dark(p.second)) });
  return H + limb(L * 0.94, w * 1.02, w * 0.9, p.main, 2) + cuff;
}
function thigh(d: FigureDef, D: Dim): string {
  const p = d.pal, w = D.lw;
  if (d.legs === 'bare') return limb(D.L1, w * 1.05, w * 0.74, p.skin, 3);
  return limb(D.L1, w * 1.12, w * (d.legs === 'baggy' ? 1.12 : 0.8), p.pants, d.legs === 'baggy' ? 6 : 3, { in: path(brush([[-w * 0.4, D.L1 * 0.9], [0, D.L1 * 0.94], [w * 0.4, D.L1 * 0.88]], 2.6, 0, 0), INK) });
}
function shin(d: FigureDef, D: Dim): string {
  const p = d.pal, w = D.lw, L = D.L2, bt = L * (1 - d.boot);
  let s = d.legs === 'baggy' ? limb(L * 0.9, w * 1.1, w * 0.98, p.pants, 8, { in: path(brush([[-w * 0.5, L * 0.6], [0, L * 0.68], [w * 0.5, L * 0.58]], 3, 0, 0) + brush([[-w * 0.3, L * 0.74], [w * 0.4, L * 0.7]], 2.6, 0, 0), INK) }) : limb(L * 0.95, w * 0.78, w * 0.46, d.legs === 'bare' ? p.skin : p.pants, 4);
  // stivale: punta a destra
  const fw = w * 0.36, x = w * 0.5;
  const top = Math.min(bt, L - 34);
  const boot = curve([[-x * 0.92, top, 1], [0, top + 5], [x * 0.94, top - 2, 1], [x * 0.74, L * 0.72], [x * 0.7, L - 14], [x * 1.5, L + 6], [x * 2.06, L + 22], [x * 2.0, L + 32, 1], [-x * 0.95, L + 32, 1], [-x * 0.96, L + 8], [-fw * 1.1, L * 0.76]]);
  s += shape(boot, p.boots, { sh: curve([[-x * 3, top - 20], [-x * 0.16, top - 10], [-x * 0.16, L], [x * 0.7, L + 24], [x * 2.4, L + 26], [x * 2.4, L + 50], [-x * 3, L + 50]]), in: path(brush([[x * 0.3, top + 14], [x * 0.34, L * 0.8], [x * 0.5, L - 6]], 4, 0, 0), light(p.boots, 0.35)) + (d.strap ? Array.from({ length: d.strap }, (_, i) => { const y = L - 8 - i * 24; return path(poly([[-60, y + 4], [60, y - 6], [60, y + 3], [-60, y + 13]]), p.accent) + line(`M-60 ${y + 4}L60 ${y - 6}M-60 ${y + 13}L60 ${y + 3}`, INK, 2); }).join('') : '') });
  s += shape(poly([[-x * 1.02, L + 29], [x * 2.06, L + 29], [x * 2.02, L + 39], [-x * 0.98, L + 39]]), mix(p.boots, INK, 0.6), { lw: 2.4 });
  if (d.boot > 0.3) s += shape(curve([[-x * 1.02, top - 4, 1], [0, top + 2], [x * 1.04, top - 7, 1], [x, top + 9, 1], [0, top + 17], [-x, top + 11, 1]]), p.accent, { lw: 2.6 });
  return s;
}

// ---------------------------------------------------------------- mattoni per gli abiti (torso: bacino in 0,0; collo in 2,-T)
export function body(c: Ctx): Pt[] {
  const { sh, wa, hip, T } = c.d;
  const bust = c.F ? 7 : 0;
  return [[-18, -T - 4], [-sh + 8, -T + 10], [-sh, -T + 32], [-sh + 13, -T + 78], [-wa, -88], [-hip, -8], [-hip + 2, 14, 1], [hip - 2, 14, 1], [hip - 2, -8], [wa - 2, -90], [sh - 20 + bust, -T + 84], [sh - 8, -T + 32], [sh - 14, -T + 12], [24, -T - 4]];
}
export function torsoBase(c: Ctx, fill: string, o: { in?: string; soft?: boolean } = {}): string {
  const { sh, wa, T } = c.d;
  const sha = curve([[-sh * 2, -T - 30], [-sh * 0.62, -T + 6], [-sh * 0.5, -T + 90], [-wa * 0.45, -88], [-wa * 0.4, 30], [-sh * 2, 30]]);
  const fem = c.F ? path(curve([[-34, -T + 92], [-10, -T + 106], [18, -T + 96], [40, -T + 104], [46, -T + 92], [30, -T + 118], [4, -T + 114], [-22, -T + 120]]), dark(fill)) : '';
  return shape(curve(body(c)), fill, { sh: sha, in: fem + (o.in ?? '') });
}
/** Giacca aperta: due pannelli attorno a una linea d'apertura. ox = scostamento apertura */
export function jacket(c: Ctx, fill: string, o: { gapTop?: number; gapMid?: number; gapBot?: number; lap?: string; bottom?: number; crop?: number; in?: string } = {}): string {
  const { sh, wa, hip, T } = c.d, gt = o.gapTop ?? 16, gm = o.gapMid ?? 10, gb = o.gapBot ?? 22, b = o.bottom ?? 14, cy = o.crop ? -o.crop : b;
  const hw = o.crop ? wa + 6 : hip + 4;
  const near = curve([[-20, -T - 8, 1], [-sh + 6, -T + 7], [-sh - 5, -T + 32], [-sh + 9, -T + 80], [-wa - 5, Math.min(-88, cy - 20)], [-hw, cy, 1], [10 - gb, cy + 6, 1], [10 - gm, -T * 0.46], [6 - gt, -T + 30, 1]]);
  const far = curve([[24, -T - 8, 1], [sh - 10, -T + 9], [sh - 3, -T + 32], [sh - 14, -T + 84], [wa + 3, Math.min(-88, cy - 20)], [hw - 2, cy, 1], [14 + gb, cy + 4, 1], [14 + gm, -T * 0.46], [16 + gt, -T + 30, 1]]);
  const s = shape(far, fill, { sh: curve([[14 - 4, -T], [14 + gm + 9, -T + 60], [14 + gm + 8, -60], [14 + gb + 8, 30], [0, 30]]) }) + shape(near, fill, { sh: curve([[-sh * 2, -T - 30], [-sh * 0.64, -T + 4], [-sh * 0.56, -T + 90], [-wa * 0.72, -88], [-hip * 0.6, 40], [-sh * 2, 40]]), in: hatch(-sh, -T + 50, 34, 120, 7, -58, INK, 1.7, 0.42) + (o.in ?? '') });
  const lap = o.lap ? shape(poly([[-20, -T - 10], [6 - gt, -T + 30], [10 - gm - 2, -T * 0.52], [-gm - 26, -T + 66], [-gm - 34, -T + 52], [-gm - 26, -T + 44]]), o.lap, { lw: 2.8 }) + shape(poly([[25, -T - 10], [16 + gt, -T + 30], [14 + gm + 2, -T * 0.52], [gm + 40, -T + 68], [gm + 46, -T + 54], [gm + 38, -T + 46]]), o.lap, { lw: 2.8 }) : '';
  return s + lap;
}
export function highCollar(c: Ctx, fill: string, h = 34, lining = dark(fill, 0.8)): string {
  const T = c.d.T;
  return shape(curve([[-30, -T + 4, 1], [-34, -T - h, 1], [0, -T - h + 14], [36, -T - h + 2, 1], [32, -T + 4, 1]]), lining, { lw: 2.8 }) ;
}
export function collarFront(c: Ctx, fill: string, h = 34, gap = 14): string {
  const T = c.d.T;
  return shape(poly([[-34, -T - h], [-36, -T + 8], [8 - gap / 2, -T + 28], [2 - gap, -T - 4], [-20, -T - h + 12]]), fill, { sh: poly([[-40, -T - h], [-26, -T - h], [-22, -T + 30], [-40, -T + 30]]), lw: 3 })
    + shape(poly([[37, -T - h + 2], [36, -T + 8], [12 + gap / 2, -T + 28], [18 + gap, -T - 4], [28, -T - h + 14]]), fill, { lw: 3 });
}
export function belt(c: Ctx, y: number, col: string, met: string, h = 15): string {
  const w = Math.abs(y) < 40 ? c.d.hip + 5 : c.d.wa + 6;
  return shape(curve([[-w, y, 1], [0, y + 6], [w, y - 2, 1], [w, y + h - 2, 1], [0, y + h + 6], [-w, y + h, 1]]), col, { lw: 2.8 }) + shape(poly([[4, y + 1], [26, y + 1], [26, y + h + 8], [4, y + h + 8]]), met, { lw: 2.6, in: path(poly([[9, y + 6], [21, y + 6], [21, y + h + 3], [9, y + h + 3]]), col) });
}
export const button = (x: number, y: number, col: string, r = 4.2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" stroke="${INK}" stroke-width="2"/>`;
/** Lembo che pende dal bacino. pts: dall'alto a sx, in senso orario. */
export const flap = (pts: readonly Pt[], fill: string, inner = '', shade?: string) => shape(curve(pts), fill, { sh: shade ?? undefined, in: inner });

// ---------------------------------------------------------------- assemblaggio
export function buildFigure(d: FigureDef): Rig {
  const D = DIM[d.build], F = d.build === 'F', c: Ctx = { d: D, p: d.pal, F }, p = d.pal, h = d.hair;
  const hairCol = [p.hair, dark(p.hair), light(p.hair, 0.42)] as const;
  const T = (s: string) => g(`translate(${FX} ${FY})`, s);
  const parts: Part[] = [];
  const add = (id: string, svg: string | undefined, box: Part['box']) => { if (svg) parts.push({ id, svg, box }); };
  const st = new Set(h.streak ?? []);
  add('cape', d.cape?.(c), [-190, -60, 330, 500]);
  add('hairB', T(hairGroup(h.back ?? [], dark(p.hair, 0.34), '', hairCol[2], { cap: h.shave ? undefined : CAPBACK })) + (d.headUnder ? T(d.headUnder(c)) : ''), [-190, -300, 380, 520]);
  if (h.tail) add('tail', hairGroup(h.tail, p.hair, hairCol[1], hairCol[2], {}), [-190, -70, 300, 420]);
  add('uarm', upperArm(d, D), [-D.aw * 1.3, -D.aw, D.aw * 2.6, D.A1 + D.aw * 2]);
  add('farm', foreArm(d, D), [-D.aw * 1.4, -D.aw, D.aw * 2.8, D.A2 + D.aw * 3.1]);
  add('thigh', thigh(d, D), [-D.lw, -D.lw, D.lw * 2, D.L1 + D.lw * 1.7]);
  add('shin', shin(d, D), [-D.lw * 0.95, -D.lw, D.lw * 2.3, D.L2 + D.lw + 50]);
  add('tails', d.tails?.(c), [-150, -30, 270, 420]);
  add('skirt', d.skirt?.(c), [-150, -40, 280, 400]);
  add('torso', d.torso(c), [-D.sh - 45, -D.T - 70, D.sh * 2 + 90, D.T + 120]);
  add('neck', headBase(d, 'neck'), [-60, -76, 120, 100]);
  add('head', headBase(d, 'face'), [-80, -230, 175, 250]);
  add('faceOver', d.faceOver && T(d.faceOver(c)), [-90, -170, 170, 190]);
  for (const e of EXPRS) add('face:' + e, T(features(d, e)), [-52, -160, 130, 130]);
  add('hairF', T(hairGroup(h.front, p.hair, hairCol[1], hairCol[2], { cap: h.shave ? undefined : (h.cap ?? CAP), shine: h.shine !== false, streak: st, accent: p.accent }) + (h.top ? hairGroup(h.top, p.hair, hairCol[1], hairCol[2], {}) : '') + (d.headOver?.(c) ?? '')), [-150, -330, 330, 370]);
  add('weapon', d.weapon?.(c), d.weaponBox ?? [-80, -420, 160, 520]);
  add('off', d.off?.(c), d.offBox ?? [-80, -120, 160, 220]);

  const hipY = -(D.L1 + D.L2 + 39);
  const bones: Bone[] = [
    { id: 'root', x: 0, y: 0 },
    { id: 'hips', parent: 'root', x: 0, y: hipY },
    { id: 'legF', parent: 'hips', x: D.hip * 0.42, y: 4 }, { id: 'shinF', parent: 'legF', x: 0, y: D.L1 },
    { id: 'legN', parent: 'hips', x: -D.hip * 0.42, y: 4 }, { id: 'shinN', parent: 'legN', x: 0, y: D.L1 },
    { id: 'tails', parent: 'hips', x: 0, y: 0 }, { id: 'skirt', parent: 'hips', x: 0, y: 0 },
    { id: 'torso', parent: 'hips', x: 0, y: 0 },
    { id: 'cape', parent: 'torso', x: -6, y: -D.T + 16 },
    { id: 'armF', parent: 'torso', x: D.sh - 16, y: -D.T + 24 }, { id: 'foreF', parent: 'armF', x: 0, y: D.A1 }, { id: 'off', parent: 'foreF', x: 2, y: D.A2 + 16 },
    { id: 'neck', parent: 'torso', x: 2, y: -D.T },
    { id: 'head', parent: 'torso', x: 2, y: -D.T },
    { id: 'hairB', parent: 'head', x: 0, y: 0 },
    { id: 'tail', parent: 'head', x: (h.tailAt?.[0] ?? -50) + FX, y: (h.tailAt?.[1] ?? -60) + FY },
    { id: 'armN', parent: 'torso', x: -D.sh + 14, y: -D.T + 24 }, { id: 'foreN', parent: 'armN', x: 0, y: D.A1 }, { id: 'weapon', parent: 'foreN', x: 2, y: D.A2 + 18 },
  ];
  const has = new Set(parts.map(x => x.id));
  const slots: Slot[] = ([
    ['cape', 'cape'], ['tail', 'tail'], ['hairB', 'hairB'], ['off', 'off'], ['uarm', 'armF'], ['farm', 'foreF'],
    ['tails', 'tails'], ['thigh', 'legF'], ['shin', 'shinF'], ['thigh', 'legN'], ['shin', 'shinN'], ['neck', 'neck'], ['torso', 'torso'], ['skirt', 'skirt'],
    ['head', 'head'], ['face', 'head'], ['faceOver', 'head'], ['hairF', 'head'], ['weapon', 'weapon'], ['uarm', 'armN'], ['farm', 'foreN'],
  ] as const).filter(([a]) => a === 'face' || has.has(a)).map(([part, bone]) => ({ part, bone, group: part === 'face' ? 'face' : undefined }));
  return { parts, bones, slots, height: -hipY + D.T + 215, foot: 0 };
}

// ---------------------------------------------------------------- posa statica -> SVG (per anteprime e test)
export type Pose = Record<string, { r?: number; x?: number; y?: number; sx?: number; sy?: number }>;
export function rigToSvg(rig: Rig, pose: Pose = {}, expr: Expr = 'neutral'): string {
  const byId = new Map(rig.bones.map(b => [b.id, b])), pm = new Map(rig.parts.map(p => [p.id, p]));
  const chain = (id: string): string => { const b = byId.get(id)!, q = pose[id] ?? {}; return (b.parent ? chain(b.parent) : '') + `translate(${b.x + (q.x ?? 0)} ${b.y + (q.y ?? 0)}) rotate(${((q.r ?? 0) * 180) / Math.PI}) scale(${q.sx ?? 1} ${q.sy ?? 1})`; };
  return rig.slots.map(s => g(chain(s.bone), pm.get(s.group === 'face' ? 'face:' + expr : s.part)?.svg ?? '')).join('');
}
