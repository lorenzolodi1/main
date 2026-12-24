import { AT, pack, PN, type PA, type Pose } from './pose';
import { stance, type Stance } from './stance';

export type Mood = 'neutral' | 'smile' | 'angry' | 'shout' | 'hurt' | 'sad' | 'smirk' | 'wide' | 'dead';
/** Named faces → morph weights. */
export const FACE: Record<Mood, Record<string, number>> = { neutral: {}, smile: { smile: 0.7 }, angry: { angry: 1 }, shout: { shout: 1, angry: 0.6 }, hurt: { hurt: 1 }, sad: { sad: 1 }, smirk: { smirk: 1 }, wide: { wide: 1 }, dead: { blink: 1 } };
type Ease = 'snap' | 'out' | 'in' | 'io' | 'lin' | 'back';
const E: Record<Ease, (t: number) => number> = { snap: t => 1 - (1 - t) ** 5, out: t => 1 - (1 - t) ** 2.4, in: t => t * t * t, io: t => t * t * (3 - 2 * t), lin: t => t, back: t => { const c = 1.9, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; } };
/** Key: seconds, pose written over the guard (or over the previous key when `+`), easing into it. */
export type Key = [number, Pose | null, Ease?];
export interface ClipDef { dur: number; loop?: boolean; /** moment the blow lands */ hit?: number; mood?: Mood; from?: 'stand' | 'guard'; keys?: Key[]; fn?: (t: number, a: PA, s: Stance) => void; /** weapon trail window */ trail?: [number, number]; /** 60 = full rate; lower = held drawings */ fps?: number }

const S = Math.sin, TAU = Math.PI * 2, add = (a: PA, k: string, ...v: number[]) => v.forEach((x, i) => { a[AT[k] + i] += x; });
/** Breathing: chest leads, head and hands follow late. */
function breathe(t: number, a: PA, s: Stance, k = 1) { const b = (s.breath ?? 1) * k, x = S(t * TAU / 3.2), y = S(t * TAU / 3.2 - 0.8); add(a, 'p', 0, -0.006 * b * x, 0); add(a, 's', -1.5 * b * x, 0, 0); add(a, 'n', 0.8 * b * y, S(t * 0.7) * 1.6 * b, 0); add(a, 'r', 0, 0.007 * b * y, 0); add(a, 'l', 0, 0.007 * b * y, 0); }

const LOW: Pose = { p: [0, -0.24, 0.12], h: [14, 30, 0], s: [22, 20, 0], n: [-6, 0, 0], fr: [-0.24, -0.34, -40, 0, 26], fl: [0.14, 0.42, 6, 0, 0] };
export const CLIPS: Record<string, ClipDef> = {
  calm: { dur: 1e9, from: 'stand', fps: 24, fn: (t, a, s) => breathe(t, a, s) },
  idle: { dur: 1e9, fps: 24, fn: (t, a, s) => { breathe(t, a, s, 1.5); add(a, 'p', S(t * 1.1) * 0.008, 0, 0); } },
  bust: { dur: 1e9, from: 'stand', fps: 24, fn: (t, a, s) => breathe(t, a, s, 0.9) },
  win: { dur: 1e9, from: 'stand', fps: 24, fn: (t, a, s) => { if (s.win) a.set(pack(s.win)); breathe(t, a, s); } },
  mob: { dur: 1e9, fps: 24, fn: (t, a, s) => { const b = s.breath ?? 1; breathe(t, a, s, 1.2); add(a, 'n', 0, S(t * 0.9) * 5, S(t * 1.7) * 4 * b); add(a, 'r', S(t * 1.3) * 0.02, S(t * 1.9) * 0.02 * b, 0); add(a, 'l', S(t * 1.5) * 0.02, S(t * 1.6 + 1) * 0.02 * b, 0); add(a, 'p', S(t * 0.8) * 0.02, S(t * 1.6) * 0.01, 0); if (a[AT.fr + 3] > 0.05) { const f = S(t * 1.8) * 0.05 + 0.05; add(a, 'p', 0, f, 0); a[AT.fr + 3] += f; a[AT.fl + 3] += f; } } },
  mobBreak: { dur: 1e9, fps: 12, fn: (t, a) => { const x = S(t * 2.4); add(a, 'p', 0, -0.3, 0); a.set([24, a[AT.h + 1], 8 + x], AT.h); a.set([34, 0, 14 + x * 2], AT.s); a.set([52, 0, 20 + x * 4], AT.n); a.set([-0.2, -0.62, 0.3], AT.r); a.set([0.18, -0.64, 0.26], AT.l); a[AT.tw] = 0; a[AT.rh] = 0.3; a[AT.lh] = 0.3; } },
  run: { dur: 0.62, loop: true, from: 'stand', fn: (t, a, s) => {
    const p = t / 0.62 * TAU, w = s.walk, st = w === 'heavy' ? 0.3 : w === 'light' ? 0.38 : w === 'stiff' ? 0.31 : 0.33, lean = w === 'light' ? 20 : w === 'stiff' ? 8 : 14, up = w === 'light' ? 0.055 : 0.035; const c = Math.cos(p), z = S(p);
    a.set([w === 'sway' ? z * 0.02 : 0, -0.075 + Math.abs(c) * up, 0], AT.p); a.set([lean * 0.4, z * 12, z * (w === 'sway' ? 5 : 2)], AT.h); a.set([lean, -z * 24, -z * 3], AT.s); a.set([lean * 0.25, 0, 0], AT.n);
    const leg = (k: string, q: number, x: number, yaw: number) => { const zz = S(q), cc = Math.cos(q); a.set([x, zz * st - 0.03, yaw, Math.max(0, cc) * 0.24 + Math.max(0, -zz) * 0.05, cc > 0 ? 50 * Math.max(0, cc) * (zz < 0.3 ? 1 : 0.2) - Math.max(0, zz) * 14 : Math.max(0, -zz) * 40], AT[k]); }; leg('fr', p, -0.06, -4); leg('fl', p + Math.PI, 0.06, 4);
    const arm = (k: string, q: number, d: number) => { const zz = S(q); a.set([d * (0.22 - Math.max(0, zz) * 0.06), -0.34 + Math.max(0, zz) * 0.12, zz * 0.26 + 0.05], AT[k]); a.set([d * 0.5, -0.1, -1], AT[k + 'e']); a.set([0, 0, 0], AT[k + 'w']); a[AT[k + 'h']] = 0.7; }; arm('r', p + Math.PI, -1); arm('l', p, 1); a[AT.tw] = 0;
  } },
  dash: { dur: 0.34, keys: [[0, { ...LOW, r: [-0.34, -0.42, -0.24], re: [-0.8, 0.4, -0.4], rw: [-0.3, -0.2, -0.95], l: [0.2, -0.2, 0.36], lw: [0, 0.3, 1], tw: 0 }], [0.34, { ...LOW, p: [0, -0.2, 0.16], r: [-0.36, -0.4, -0.26], re: [-0.8, 0.4, -0.4], rw: [-0.3, -0.1, -0.95], l: [0.22, -0.22, 0.3], tw: 0, fr: [-0.2, 0.4, -4, 0, 0], fl: [0.14, -0.42, 20, 0.06, 50] }, 'out']] },
  slash: { dur: 1.0, hit: 0.36, mood: 'shout', trail: [0.26, 0.5], keys: [[0, {}],
    [0.24, { p: [0, -0.12, -0.12], h: [-2, -58, 0], s: [-6, -34, 6], n: [2, 26, 0], r: [-0.3, 0.12, -0.14], re: [-0.8, 0.5, -0.3], rw: [-0.1, 0.62, -0.78], ru: [0.2, 0.7, 0.6], l: [0.05, -0.14, 0.4], fr: [-0.22, -0.4, -62, 0, 0], fl: [0.14, 0.2, 0, 0.04, -10] }, 'out'],
    [0.31, { p: [0, -0.16, 0.12], h: [8, -6, 0], s: [10, 4, -4], n: [2, 8, 0], r: [-0.26, 0.02, 0.36], re: [-0.8, 0.2, 0], rw: [-0.86, 0.4, 0.34], ru: [0.45, 0, 0.9], l: [0.18, -0.2, 0.2], fr: [-0.22, -0.4, -50, 0, 20], fl: [0.16, 0.42, 6, 0, 0] }, 'in'],
    [0.38, { p: [0, -0.24, 0.24], h: [12, 34, 0], s: [22, 30, -4], n: [-8, -8, 0], r: [0.08, -0.34, 0.44], re: [-0.8, -0.3, 0.2], rw: [0.7, -0.3, 0.66], ru: [0.7, 0, -0.7], l: [0.32, -0.32, 0.12], fr: [-0.24, -0.4, -34, 0, 34], fl: [0.18, 0.46, 8, 0, 0] }, 'lin'],
    [0.5, { p: [0, -0.26, 0.26], h: [14, 44, 0], s: [26, 42, -4], n: [-8, -14, 0], r: [0.26, -0.4, 0.26], re: [-0.6, 0.2, 0.6], rw: [0.72, -0.2, -0.62], ru: [-0.6, 0, -0.75], l: [0.34, -0.3, 0], fr: [-0.24, -0.4, -30, 0, 36], fl: [0.18, 0.46, 8, 0, 0] }, 'out'],
    [0.72, { p: [0, -0.25, 0.25], h: [14, 46, 0], s: [27, 44, -4], n: [-8, -16, 0], r: [0.27, -0.41, 0.24], re: [-0.6, 0.2, 0.6], rw: [0.7, -0.22, -0.66], ru: [-0.6, 0, -0.75], l: [0.34, -0.3, 0], fr: [-0.24, -0.4, -30, 0, 36], fl: [0.18, 0.46, 8, 0, 0] }, 'out'], [1.0, {}, 'io']] },
  smash: { dur: 1.15, hit: 0.46, mood: 'shout', trail: [0.36, 0.56], keys: [[0, {}],
    [0.32, { o: [0, 0.34, 0], p: [0, -0.04, -0.06], h: [-14, -14, 0], s: [-24, -10, 0], n: [6, 8, 0], r: [-0.12, 0.36, -0.12], re: [-0.8, 0.5, 0.2], rw: [-0.1, 0.35, -0.93], ru: [0, 0.93, 0.35], l: [0.12, 0.32, 0], le: [0.8, 0.5, 0.2], fr: [-0.14, -0.24, -20, 0.08, 40], fl: [0.12, 0.1, 6, 0.2, 10] }, 'out'],
    [0.4, { o: [0, 0.2, 0.1], p: [0, -0.1, 0.08], h: [8, 0, 0], s: [6, 0, 0], n: [2, 0, 0], r: [-0.08, 0.22, 0.36], re: [-0.8, 0.2, 0.2], rw: [0, 0.92, 0.4], ru: [0, -0.4, 0.92], l: [0.1, 0.16, 0.36], fr: [-0.18, -0.26, -24, 0.04, 40], fl: [0.14, 0.3, 6, 0.06, 0] }, 'in'],
    [0.47, { o: [0, 0, 0.16], p: [0, -0.36, 0.16], h: [24, 6, 0], s: [36, 4, 0], n: [-14, 0, 0], r: [-0.04, -0.34, 0.5], re: [-0.8, -0.2, 0.2], rw: [0.04, -0.42, 0.9], ru: [0, -0.9, -0.42], l: [0.14, -0.38, 0.4], fr: [-0.22, -0.36, -30, 0, 44], fl: [0.18, 0.4, 8, 0, 0] }, 'lin'],
    [0.8, { o: [0, 0, 0.16], p: [0, -0.38, 0.17], h: [25, 6, 0], s: [38, 4, 0], n: [-16, 0, 0], r: [-0.04, -0.36, 0.5], re: [-0.8, -0.2, 0.2], rw: [0.04, -0.46, 0.88], ru: [0, -0.88, -0.46], l: [0.14, -0.4, 0.4], fr: [-0.22, -0.36, -30, 0, 44], fl: [0.18, 0.4, 8, 0, 0] }, 'out'], [1.15, {}, 'io']] },
  thrust: { dur: 0.92, hit: 0.33, mood: 'angry', trail: [0.24, 0.42], keys: [[0, {}],
    [0.22, { p: [0, -0.16, -0.16], h: [0, -62, 0], s: [2, -28, 0], n: [2, 30, 0], r: [-0.3, -0.06, -0.24], re: [-0.8, 0.2, -0.6], rw: [0.5, 0, 0.86], ru: [0, -1, 0], l: [0.1, -0.06, 0.44], lw: [0, 0.2, 1], lu: [0, -1, 0], lh: 0.1, tw: 0, fr: [-0.14, -0.4, -70, 0, 0], fl: [0.1, 0.16, 0, 0.03, -8] }, 'out'],
    [0.33, { o: [0, 0, 0.14], p: [0, -0.3, 0.3], h: [12, 24, 0], s: [14, 26, 0], n: [-6, -6, 0], r: [-0.08, -0.02, 0.6], re: [-0.8, -0.4, 0], rw: [-0.02, -0.02, 1], ru: [0, -1, 0], l: [0.3, -0.16, -0.34], le: [0.6, 0.6, -0.5], lw: [0.4, 0.2, -0.9], lh: 0.2, tw: 0, fr: [-0.16, -0.46, -56, 0, 40], fl: [0.12, 0.56, 4, 0, 0] }, 'snap'],
    [0.62, { o: [0, 0, 0.15], p: [0, -0.31, 0.32], h: [12, 27, 0], s: [15, 28, 0], n: [-6, -8, 0], r: [-0.08, -0.02, 0.61], re: [-0.8, -0.4, 0], rw: [-0.02, -0.03, 1], ru: [0, -1, 0], l: [0.32, -0.14, -0.36], le: [0.6, 0.6, -0.5], lw: [0.4, 0.2, -0.9], lh: 0.2, tw: 0, fr: [-0.16, -0.46, -56, 0, 42], fl: [0.12, 0.56, 4, 0, 0] }, 'out'], [0.92, {}, 'io']] },
  punch: { dur: 1.0, hit: 0.2, mood: 'shout', keys: [[0, {}],
    [0.12, { p: [0, -0.14, -0.04], h: [4, -50, 0], s: [8, -30, 0], n: [4, 26, 0], l: [0.16, -0.12, 0.02], le: [0.8, 0, -0.6], lw: [0, 0, 1], lu: [0, 1, 0], lh: 1 }, 'out'],
    [0.2, { p: [0, -0.16, 0.12], h: [8, -56, 0], s: [10, -36, 0], n: [0, 36, 0], l: [0.1, 0.02, 0.62], le: [0.9, 0, 0], lw: [0, 0, 1], lu: [0, 1, 0], lh: 1, r: [-0.16, -0.08, 0.16], fl: [0.14, 0.36, -4, 0, 0] }, 'snap'],
    [0.32, { p: [0, -0.22, 0.04], h: [6, -56, 0], s: [14, -40, 0], n: [0, 34, 0], r: [-0.34, -0.16, -0.24], re: [-0.8, 0.2, -0.6], rw: [0, 0, 1], ru: [0, 1, 0], rh: 1, l: [0.14, -0.04, 0.34], fr: [-0.2, -0.34, -50, 0, 20], fl: [0.14, 0.34, -4, 0, 0] }, 'out'],
    [0.41, { o: [0, 0, 0.14], p: [0, -0.24, 0.28], h: [14, 40, 0], s: [20, 38, -4], n: [-6, -16, 0], r: [-0.02, 0.02, 0.66], re: [-0.9, 0.1, 0], rw: [0, 0.05, 1], ru: [0, 1, 0], rh: 1, l: [0.26, -0.24, 0], le: [0.8, 0, -0.7], fr: [-0.2, -0.3, -30, 0, 46], fl: [0.16, 0.46, 2, 0, 0] }, 'snap'],
    [0.7, { o: [0, 0, 0.15], p: [0, -0.25, 0.3], h: [14, 43, 0], s: [21, 40, -4], n: [-6, -18, 0], r: [-0.02, 0.02, 0.67], re: [-0.9, 0.1, 0], rw: [0, 0.05, 1], ru: [0, 1, 0], rh: 1, l: [0.26, -0.24, 0], le: [0.8, 0, -0.7], fr: [-0.2, -0.3, -30, 0, 46], fl: [0.16, 0.46, 2, 0, 0] }, 'out'], [1.0, {}, 'io']] },
  cast: { dur: 1.15, hit: 0.46, mood: 'angry', keys: [[0, {}],
    [0.3, { p: [0, -0.12, -0.03], h: [6, -20, 0], s: [20, -14, 0], n: [22, 6, 0], r: [-0.12, -0.24, 0.24], re: [-0.9, -0.2, 0], rw: [0.3, 0.94, -0.1], l: [0.06, -0.2, 0.26], le: [0.9, -0.3, 0], lw: [-0.5, 0.8, 0.2], lu: [0, 0, -1], lh: 0.6, tw: 0, wind: 0.2 }, 'out'],
    [0.45, { o: [0, 0.05, 0], p: [0, 0.03, 0.05], h: [-6, 6, 0], s: [-14, 8, 0], n: [-6, 0, 0], r: [-0.42, -0.02, 0.1], re: [-0.8, -0.4, -0.3], rw: [-0.45, 0.88, 0.1], l: [0.14, 0.14, 0.54], le: [0.7, -0.7, 0], lw: [0, 0.35, 0.94], lu: [0, -0.9, 0.35], lh: 0.02, tw: 0, wind: 2.4, fr: [-0.12, -0.18, -34, 0, 18], fl: [0.12, 0.2, 8, 0, 0] }, 'back'],
    [0.85, { o: [0, 0.06, 0], p: [0, 0.03, 0.05], h: [-7, 8, 0], s: [-15, 10, 0], n: [-6, 0, 0], r: [-0.43, -0.01, 0.08], re: [-0.8, -0.4, -0.3], rw: [-0.5, 0.86, 0.06], l: [0.14, 0.15, 0.55], le: [0.7, -0.7, 0], lw: [0, 0.4, 0.92], lu: [0, -0.9, 0.4], lh: 0, tw: 0, wind: 1.6, fr: [-0.12, -0.18, -34, 0, 18], fl: [0.12, 0.2, 8, 0, 0] }, 'io'], [1.15, {}, 'io']] },
  hit: { dur: 0.6, mood: 'hurt', keys: [[0, { p: [0, -0.12, -0.18], h: [-12, -10, 4], s: [-16, 22, 12], n: [-26, 30, 12], r: [-0.42, -0.24, 0.06], l: [0.4, -0.12, 0.16], le: [0.6, 0.3, -0.6], tw: 0, fr: [-0.18, -0.4, -40, 0, 0], fl: [0.14, 0.1, 6, 0.05, -14], wind: -1.4 }], [0.16, { p: [0, -0.16, -0.24], h: [-8, -10, 4], s: [10, 16, 10], n: [16, 20, 10], r: [-0.36, -0.36, 0.1], l: [0.3, -0.3, 0.2], tw: 0, fr: [-0.2, -0.46, -44, 0, 0], fl: [0.14, 0.06, 6, 0, 0] }, 'out'], [0.6, {}, 'io']] },
  ko: { dur: 1e9, mood: 'dead', keys: [[0, { p: [0, -0.1, -0.1], h: [-10, 0, 0], s: [-14, 10, 8], n: [-24, 10, 10], tw: 0 }], [0.3, { p: [0, -0.46, -0.05], h: [6, 0, 0], s: [14, 6, 6], n: [10, 0, 10], r: [-0.3, -0.5, 0.16], rh: 0.5, l: [0.28, -0.5, 0.1], tw: 0, fr: [-0.12, -0.4, -10, 0, 66], fl: [0.14, -0.3, 10, 0.02, 60], kr: [-0.2, -0.4, 1], kl: [0.2, -0.4, 1] }, 'in'], [0.62, { p: [0, -0.55, 0.02], h: [20, 0, 0], s: [38, 4, 8], n: [58, 0, 16], r: [-0.24, -0.6, 0.14], rw: [-0.6, -0.5, 0.6], rh: 0.4, l: [0.22, -0.6, 0.14], tw: 0, fr: [-0.12, -0.36, -8, 0, 74], fl: [0.13, -0.36, 8, 0, 74], kr: [-0.2, -0.4, 1], kl: [0.2, -0.4, 1] }, 'out']] },
  mobAtk: { dur: 1.0, hit: 0.42, mood: 'shout', trail: [0.34, 0.54], keys: [[0, {}],
    [0.32, { p: [0, -0.2, -0.2], h: [-6, -34, 0], s: [-10, -30, -6], n: [-10, 30, 10], r: [-0.46, 0.24, -0.16], re: [-0.8, 0.5, -0.4], rw: [-0.4, 0.8, 0.2], ru: [0, 0, 1], rh: 0.25, l: [0.3, -0.12, 0.36], fr: [-0.2, -0.38, -48, 0, 0], fl: [0.16, 0.12, 0, 0.04, 0] }, 'out'],
    [0.42, { o: [0, 0.06, 0.2], p: [0, -0.26, 0.24], h: [18, 26, 0], s: [30, 34, 0], n: [-16, -14, -8], r: [0.02, -0.26, 0.56], re: [-0.9, 0.1, 0], rw: [0.5, -0.6, 0.62], ru: [0.6, 0, -0.7], rh: 0.2, l: [0.4, -0.26, -0.1], fr: [-0.2, -0.32, -30, 0, 40], fl: [0.18, 0.46, 6, 0, 0] }, 'snap'],
    [0.68, { o: [0, 0, 0.2], p: [0, -0.28, 0.24], h: [20, 32, 0], s: [34, 40, 0], n: [-16, -18, -8], r: [0.12, -0.44, 0.44], re: [-0.8, 0.2, 0.2], rw: [0.8, -0.5, 0.1], ru: [0.6, 0, -0.7], rh: 0.2, l: [0.4, -0.26, -0.12], fr: [-0.2, -0.32, -30, 0, 40], fl: [0.18, 0.46, 6, 0, 0] }, 'out'], [1.0, {}, 'io']] },
  mobHit: { dur: 0.5, mood: 'hurt', keys: [[0, { p: [0, -0.1, -0.22], h: [-14, 10, 0], s: [-20, 24, 14], n: [-30, 34, 20], r: [-0.44, -0.1, 0.14], l: [0.44, -0.06, 0.1], tw: 0, wind: -1.6 }], [0.14, { p: [0, -0.18, -0.26], h: [-4, 6, 0], s: [14, 16, 10], n: [20, 16, 14], tw: 0 }, 'out'], [0.5, {}, 'io']] },
  // conversation
  talk: { dur: 2.4, from: 'stand', fps: 24, keys: [[0, null], [0.4, { l: [0.2, -0.22, 0.34], le: [0.7, -0.7, 0], lw: [0.1, 0.3, 0.95], lu: [0, 1, -0.2], lh: 0.15, n: [4, 2, 5] }, 'back'], [1.7, { l: [0.21, -0.23, 0.33], le: [0.7, -0.7, 0], lw: [0.2, 0.25, 0.95], lu: [0, 1, -0.2], lh: 0.2, n: [3, -2, 2] }, 'io'], [2.4, null, 'io']] },
};

/** Per-person ultimates and flourishes register here (battle/ult.ts). */
export const clipOf = (id: string, name: string): ClipDef => CLIPS[id + '.' + name] ?? CLIPS[name] ?? CLIPS.idle;
interface Built { base: PA; keys: { t: number; a: PA; e: (t: number) => number }[] }
const built = new Map<string, Built>();
function build(id: string, name: string): Built {
  const k = id + '/' + name; let b = built.get(k); if (b) return b; const c = clipOf(id, name), s = stance(id), rest = c.from === 'stand' ? s.stand : s.guard, g = pack(rest), hold: Pose = s.left && name !== 'ko' && name !== 'film' ? { l: rest.l, le: rest.le, lw: rest.lw, lu: rest.lu, lh: rest.lh } : {}; if (c.from !== 'stand' && s.two && s.guard.tw === undefined) g[AT.tw] = 1;
  const bend = (p: Pose): PA => { const a = pack({ ...p, ...hold }, g); if (p.tw === undefined && p.r && s.two) a[AT.tw] = 1; return a; }; b = { base: g, keys: (c.keys ?? []).map(([t, p, e]) => ({ t, a: p ? bend(p) : g, e: E[e ?? 'io'] })) }; built.set(k, b); return b;
}
/** Clip player with cross-fade; the only state a body needs. */
export class Player {
  out: PA = new Float32Array(PN); private from: PA = new Float32Array(PN); private fade = 1; private fd = 0.12; clip = 'idle'; base: string; t = 0; speed = 1; onDone?: () => void; private life = Math.random() * 20; mirror = false;
  constructor(public id: string, base = 'idle') { this.base = this.clip = base; this.sample(); this.from.set(this.out); }
  get def() { return clipOf(this.id, this.clip); }
  play(n: string, o: { fade?: number; done?: () => void } = {}) { this.from.set(this.out); this.fade = 0; this.fd = o.fade ?? (n === 'hit' || n === 'mobHit' ? 0.03 : n === 'run' ? 0.12 : 0.07); this.clip = n; this.t = 0; this.onDone = o.done; }
  rest(b: string) { const was = this.clip === this.base; this.base = b; if (was && this.clip !== b) this.play(b, { fade: 0.18 }); }
  update(dt: number) { dt *= this.speed; this.t += dt; this.life += dt; const c = this.def; if (this.t >= c.dur) { if (c.loop) this.t %= c.dur; else if (this.clip !== this.base) { const d = this.onDone; this.play(this.base, { fade: 0.14 }); d?.(); } } this.fade = Math.min(1, this.fade + dt / this.fd); this.sample(); }
  private sample() {
    const c = this.def, b = build(this.id, this.clip), s = stance(this.id), o = this.out, K = b.keys; o.set(b.base);
    if (K.length) { let i = 0; while (i < K.length - 1 && K[i + 1].t <= this.t) i++; const p = K[i], n = K[Math.min(i + 1, K.length - 1)]; if (p === n) o.set(p.a); else { const u = n.e(Math.max(0, Math.min(1, (this.t - p.t) / (n.t - p.t)))); for (let j = 0; j < PN; j++) o[j] = p.a[j] + (n.a[j] - p.a[j]) * u; } if (this.clip === 'ko') breathe(this.life, o, s, 0.5); }
    c.fn?.(c.loop ? this.t : this.life, o, s);
    if (this.fade < 1) { const u = E.io(this.fade), f = this.from; for (let j = 0; j < PN; j++) o[j] = f[j] + (o[j] - f[j]) * u; }
  }
}
