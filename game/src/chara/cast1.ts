import { BUILDS } from './body';
import { bandage, belt, below, boots, box, buckle, buttons, collar, gloves, legs, lapel, max, mix, onTorso, plate, ribbon, ss, strap, tail, top, vneck, wrap, type Wt } from './wear';
import { nibBlade } from './arms';
import { D, dirOf, onHead } from './hair';
import { tone } from './face';
import { Forge } from './model';
import type { V3 } from './base';
import { spineW } from './body';
void [below, buttons, lapel, max, plate, dirOf, D, mix, ss, onTorso];

/** Point below the scalp, for hair chains: az, height drop and distance from the skull. */
export const hang = (f: Forge, az: number, el: number, drops: [out: number, down: number][]): V3[] => { const p = onHead(f.B, az, el, 1.05), a = az * D, k = f.B.faceScale; return [p, ...drops.map(([o, d]) => [p[0] + Math.sin(a) * o * k, p[1] - d * k, p[2] + Math.cos(a) * o * k] as V3)]; };
/** Male face: longer jaw, narrower eyes, straighter brow. `age` hollows the cheeks. */
export const manly = (f: Forge, o: { jaw?: number; eye?: number; chin?: number; hollow?: number; brow?: number; browT?: number; nose?: number; eyeW?: number; eyeS?: number; cheek?: number } = {}) => { const C = f.B.headC, s = f.B.faceScale; f.warp = ([x, y, z], k) => {
  const v = (C[1] - y) / s, ax = Math.abs(x) / s, sg = Math.sign(x), fr = ss(-0.02, 0.05, (z - C[2]) / s); let X = x, Y = y, Z = z; const ey = 0.0265, ex = 0.0335, q = (1 - ss(0.016, 0.032, Math.abs(v - ey))) * fr * (1 - ss(0.032, 0.045, Math.abs(ax - ex)));
  Y = C[1] - s * (ey + (v - ey) * (1 - (o.eye ?? 0.2) * q)); X = sg * s * (ex + (ax - ex) * (1 - (o.eyeS ?? 0.06) * q) + (o.eyeW ?? 0) * q); if (ax < 1e-4) X = x; if (k === 5) { Y = C[1] - s * (0.004 + (v - 0.004) * (o.browT ?? 1.5)) - (o.brow ?? 0.0045) * s; Z += 0.0012 * s; }
  const j = ss(0.05, 0.105, v) * fr; Y -= (o.chin ?? 0.007) * s * j; X *= 1 + (o.jaw ?? 0.05) * ss(0.045, 0.085, v) * (1 - ss(0.112, 0.13, v)) * ss(0.012, 0.04, ax) + (o.cheek ?? 0) * Math.exp(-(((v - 0.045) / 0.02) ** 2)); if (o.jaw) X *= 1 + o.jaw * 0.9 * ss(0.085, 0.112, v) * fr;
  if (o.hollow) { const h = Math.exp(-(((v - 0.068) / 0.017) ** 2) - (((ax - 0.05) / 0.015) ** 2)) * fr; Z -= o.hollow * 0.008 * s * h; X -= sg * o.hollow * 0.004 * s * h; } if (k === 2) { const n = Math.exp(-(((v - 0.047) / 0.013) ** 2) - ((ax / 0.0075) ** 2)), br = Math.exp(-((ax / 0.006) ** 2)) * ss(0.008, 0.02, v) * (1 - ss(0.04, 0.05, v)); Z += (o.nose ?? 0.003) * s * (n + br * 0.6); } return [X, Y, Z]; }; };

export const CAST: Record<string, () => Forge> = {};

CAST.rigo = () => {
  const f = new Forge(BUILDS.lad), { L } = f.B, k = L.k;
  const coat = f.mat('main', { c: '#26222e', s: '#08060c', k: 0 }), red = f.mat('accent', { c: '#c8202b', s: '#5a0a1c' }), shirt = f.mat('second', { c: '#d9d2c6', s: '#77647a' }), pants = f.mat('pants', { c: '#2c2833', s: '#0b0810' }), boot = f.mat('boots', { c: '#3a2f36', s: '#0c080e', g: 0.6, k: 5 }), skin = (f.skinMat = f.mat('skin', { c: '#f1d9c8', k: 3 })), hair = f.mat('hair', { c: '#2a2733', s: '#07050a', k: 1 }), white = f.mat('hair2', { c: '#ece6e2', s: '#8b7d97', k: 1 }), metal = f.mat('metal', { c: '#b9b4c0', s: '#2b2734', k: 2 }), gold = f.mat('gold', { c: '#c79a3e', s: '#4a2a12', k: 2 }), wrapM = f.mat('wrap', { c: '#cfc6b8', s: '#75667a' }), glow = f.mat('glow', { c: '#ff3b2e', k: 4 }), steel = f.mat('steel', { c: '#3b3745', s: '#0b0910', k: 2 }), sole = f.mat('sole', { c: '#121015' }), inkH = f.mat('ink', { c: '#17121c', s: '#050308', g: 0.8, k: 5 });
  f.face = { skin: '#f1d9c8', iris: '#d8232a', brow: '#1a1620', tired: 0.9, pupil: 'slit', draw: (c, S) => { c.strokeStyle = tone('#f1d9c8', 0.55, '#8a1a24'); c.lineWidth = S * 0.006; c.beginPath(); c.moveTo(S * 0.62, S * 0.6); c.lineTo(S * 0.74, S * 0.665); c.stroke(); } }; manly(f, { eye: 0.22, jaw: 0.03 });
  f.add(f.B.skin.clone().clip((x, y) => y > L.chest - 0.12 ? Math.min(L.wrist - 0.02 - Math.abs(x), x < 0 || Math.abs(x) < L.shX * 0.9 ? 1 : -1) : -1).all({ m: skin }));
  // shirt open at the neck, bandaged chest visible
  f.add(top(f, { m: shirt, lo: L.waist - 0.03, sleeve: 0, t: 0.006, neck: vneck(f, L.chest - 0.02, 0.075 * k), relax: 3, loose: 0.006 })); f.add(legs(f, { m: pants, hi: L.waist - 0.02, lo: L.ankle + 0.02, t: 0.008, bunch: 0.007 })); f.add(boots(f, { m: boot, sole, hi: L.knee - 0.12, cuff: { m: boot, w: 0.03 }, pointed: 0.6 }));
  for (const y of [0.2, 0.29]) for (const s of [1, -1] as const) { const a = f.bones[f.id((s > 0 ? 'L_' : 'R_') + 'LowerLeg')].p, b = f.bones[f.id((s > 0 ? 'L_' : 'R_') + 'Foot')].p, q = (a[1] - y) / (a[1] - b[1]), w: Wt = f.w((s > 0 ? 'L_' : 'R_') + 'LowerLeg'); f.add(box(0.03, 0.026, 0.01, w, metal, 0.003).at(mix(a[0], b[0], q), y, mix(a[2], b[2], q) + 0.062)); f.add(beltLimb(mix(a[0], b[0], q), y, mix(a[2], b[2], q), 0.057, 0.066, 0.018, w, sole)); }
  // long coat: right sleeve torn away
  const cut = (x: number, y: number) => x < -(L.shX + 0.055 + 0.02 * Math.sin(y * 160)) ? -1 : 1; const body = top(f, { m: coat, lo: L.hipY - 0.01, sleeve: 0.99, t: 0.017, wide: 0.55, bell: 0.006, neck: vneck(f, L.hipY + 0.06, 0.1 * k, 0.75), cuff: { m: red, w: 0.03 }, relax: 4, fold: 0.7 }); body.clip((x, y) => cut(x, y) > 0 ? 1 : -(Math.abs(x) - L.shX - 0.055)); body.paint((x, y, z) => z > 0.02 && y > L.hipY - 0.02 && y < L.neck ? 0.012 - Math.abs(Math.abs(x) - 0.1 * k * Math.pow(Math.max(0, (y - L.hipY - 0.06) / (L.neck + 0.01 - L.hipY - 0.06)), 0.75) - 0.004) : -1, red);
  for (let i = 0; i < 7; i++) body.paint((x, y, z) => z < 0 && Math.abs(x) < L.shX * 0.9 ? Math.min(0.0045 - Math.abs(x - (i - 3) * 0.019 - (y - L.chest) * 0.12), 0.085 - Math.abs(y - L.chest - 0.02 + (i % 2) * 0.012)) : -1, red); body.paint((x, y, z) => z < 0 && Math.abs(x) < 0.1 ? 0.005 - Math.abs(y - L.chest - 0.02 - x * 0.5) : -1, red);
  body.rim(0.012, red); f.add(body);
  f.add(tail(f, { name: 'coat', m: coat, in: red, y0: L.hipY + 0.005, y1: L.knee - 0.2, a0: 28, a1: 332, cols: 7, rows: 3, u: 34, v: 9, r0: 0.018, flare: 0.17, back: 0.05, wave: 0.018, waveN: 7, hem: u => 0.05 * Math.abs(Math.sin(u * 23)) + 0.03 * Math.sin(u * 51), f: 0.6 }));
  f.add(collar(f, { m: coat, in: red, h: 0.105 * k, open: 40, r0: 0.082 * k, r1: 0.125 * k, peak: 0.35, lean: 0.4, trim: { m: red, e: 1 } }));
  f.add(belt(f, { y: L.waist - 0.03, h: 0.036, m: boot, out: 0.02 })); f.add(buckle(f, 4, L.waist - 0.03, 0.06, 0.05, metal, 0.03)); f.add(belt(f, { y: L.hipY - 0.0, h: 0.026, m: sole, out: 0.028, tilt: 0.035 })); f.add(strap(f, [[-32, L.shoulder + 0.02], [-10, L.chest], [22, L.waist + 0.05], [70, L.waist - 0.02]], 0.034, boot, 0.024)); for (let i = 0; i < 4; i++) { const p = onTorso(f, -8 + i * 8, L.chest + 0.01 - i * 0.034, 0.036); f.add(box(0.017, 0.026, 0.016, spineW(f.B, p[1]), metal, 0.002).at(p[0], p[1], p[2], 0, 0, 0.5)); }
  // bandaged arm that ends in ink
  f.add(bandage(f, 'R_UpperArm', L.shX + 0.03, L.elbow - 0.01, 5, wrapM)); f.add(bandage(f, 'R_LowerArm', L.elbow - 0.01, L.wrist - 0.05, 6, wrapM, 0.006)); f.add(gloves(f, { m: inkH, from: 0.075, side: -1, t: 0.002 })); f.add(gloves(f, { m: boot, from: 0.02, side: 1, cuff: { m: red, w: 0.014, t: 0.003 } }));
  // scarf
  f.add(wrap(f, { m: red, th: 0.027, r: 0.086, turns: 2 })); const nk = f.bones[f.id('C_Neck')].p; for (const [i, s] of [[0, 1], [1, 0.72]] as const) f.add(ribbon(f, 'scarf' + i, 'C_UpperChest', [[0.05 * k, nk[1] + 0.01, nk[2] - 0.075], [0.08 + i * 0.03, nk[1] - 0.12 * s, nk[2] - 0.15], [0.1 + i * 0.05, nk[1] - 0.33 * s, nk[2] - 0.19], [0.11 + i * 0.06, nk[1] - 0.56 * s, nk[2] - 0.2], [0.1 + i * 0.07, nk[1] - 0.8 * s, nk[2] - 0.2]], 0.085, red, { w1: 0.13, end: 0.7, r: 0.05, wind: 2.2, grav: 0.3, stiff: 0.12, f: 0.9 }));
  // hair: black, unkempt, one white lock across the left eye
  const H = f.hair; f.hairChain('b', hang(f, 180, -6, [[0.03, 0.05], [0.04, 0.12]]), { stiff: 1.3 }); f.hairChain('f', hang(f, 0, 42, [[0.05, 0.06], [0.05, 0.13]]), { stiff: 1.6, drag: 0.4, grav: 0.1 }); H.whorl = dirOf(175, 72);
  H.cap(hair, az => { const a = Math.abs(az); return a < 60 ? 42 - a * 0.1 : a < 105 ? mix(36, -8, ss(60, 105, a)) : -34; });
  H.row(8, [115, 245], -24, { len: 0.12, w: 0.06, m: hair, lift: 0.25, ch: 'b', grav: 0.4, flick: 0.5 }, { seed: 3, len: 0.35 }).row(10, [98, 262], -2, { len: 0.16, w: 0.07, m: hair, lift: 0.3, ch: 'b', grav: 0.35, flick: 1 }, { seed: 5, len: 0.35 }).row(11, [88, 272], 24, { len: 0.17, w: 0.078, m: hair, lift: 0.3, ch: 'b', grav: 0.32, flick: 1.3 }, { seed: 7, len: 0.35 }).row(9, [85, 275], 48, { len: 0.17, w: 0.085, m: hair, lift: 0.3, grav: 0.3, flick: 1.5 }, { seed: 9, len: 0.3 });
  for (const q of [1, -1]) H.row(4, [q * 66, q * 100], [22, 0], { len: 0.15, w: 0.052, m: hair, lift: 0.2, grav: 0.5, flick: 0.5 }, { seed: 12 + q }).row(4, [q * 58, q * 96], [46, 34], { len: 0.17, w: 0.066, m: hair, lift: 0.35, grav: 0.45, flick: 1.1 }, { seed: 15 + q });
  H.row(8, [-125, 125], 66, { len: 0.18, w: 0.064, m: hair, lift: 0.34, grav: 0.36, hug: 0.14, flick: 1 }, { seed: 17, len: 0.3 }).row(5, [130, 230], 66, { len: 0.15, w: 0.07, m: hair, lift: 0.3, grav: 0.3, hug: 0.12, flick: 1 }, { seed: 18, len: 0.35 });
  H.row(7, [-62, 58], 52, { len: 0.15, w: 0.058, m: hair, lift: 0.55, grav: 0.55, ch: 'f' }, { seed: 23, len: 0.25, w: 0.35, mix: t => ({ curl: (t - 0.5) * 0.55, len: 0.12 + 0.07 * Math.abs(t - 0.45) * 2 }) }).row(5, [-50, 40], 60, { len: 0.13, w: 0.05, m: hair, lift: 0.75, grav: 0.55, ch: 'f' }, { seed: 29, len: 0.4 });
  H.lock({ az: 20, el: 56, len: 0.215, w: 0.05, m: white, lift: 0.75, grav: 0.52, ch: 'f', curl: -0.2 }); H.lock({ az: 30, el: 53, len: 0.19, w: 0.034, m: white, lift: 0.65, grav: 0.52, ch: 'f', curl: -0.12 }); H.lock({ az: -8, el: 54, len: 0.17, w: 0.052, m: hair, lift: 0.7, grav: 0.55, ch: 'f', curl: 0.32 });
  // piping, seams and the seven strokes on the back
  f.add(nibBlade(f.w('R_Weapon'), { steel, edge: metal, glow, wrap: wrapM, gold }).at(...f.palm('R'))); f.weaponLen = 1.4; return f;
};
import { tube } from './geo';
/** Strap around a straight limb. */
export function beltLimb(x: number, y: number, z: number, rx: number, rz: number, h: number, w: Wt, m: number) { const path: V3[] = Array.from({ length: 17 }, (_, i) => { const a = i / 16 * Math.PI * 2; return [x + Math.sin(a) * rx, y, z + Math.cos(a) * rz]; }); return tube({ path, r: () => h / 2, flat: 0.35, sides: 4, m, w, up: t => [Math.sin(t * Math.PI * 2), 0, Math.cos(t * Math.PI * 2)], cap: false }); }
