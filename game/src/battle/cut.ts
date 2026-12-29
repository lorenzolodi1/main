// Pre-rendered Ultimates: a short film plays full screen and the game letters over it, in time with the blows.
import { pack } from '../core/packs';
import { save } from '../core/save';
import { buzz, hush, sfx, still, voice, type Sfx } from '../core/audio';
import { el, ransom } from '../ui/dom';

/** One thing that lands at second `at`. x and y are the centre, in % of the screen; size in rem. */
export type Beat = { at: number; d: number } & ({ word: string; x: number; y: number; size: number; rot?: number; cls?: string } | { name: true; y: number } | { /** subtitle, with the stretch of the recorded line that says it */ say: string; from: number; to: number; big?: boolean; /** said in total silence */ alone?: boolean });
export interface Hit { at: number; sfx?: Sfx; rate?: number; vol?: number; buzz?: 'light' | 'medium' | 'heavy'; shake?: number }
export interface Cut { file: string; /** seconds where the film is cut off and the battle comes back */ end: number; flash: string; beats: Beat[]; hits: Hit[] }
export interface Loaded { v: HTMLVideoElement; free: () => void }

const inApp = () => 'ReactNativeWebView' in window, DIR = import.meta.env.DEV ? '/packs/' : 'packs/';
const reels = new Map<string, Promise<string>>();
/** Inside the app the film has to cross over from the shell: do it early, so that nothing heavy happens when the card is pressed. */
export const warm = (c: Cut) => { let p = reels.get(c.file); if (!p) { p = pack(c.file).then(b => URL.createObjectURL(new Blob([b], { type: 'video/webm' }))); reels.set(c.file, p); p.catch(() => reels.delete(c.file)); } return p; };
export const warmUp = (c: Cut) => { if (inApp()) void warm(c).catch(() => {}); };
/** A film ready to start on its first frame, or nothing if this device cannot show it: the caller then falls back. */
export async function load(c: Cut): Promise<Loaded | undefined> {
  const v = document.createElement('video'); const free = () => { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); };
  v.muted = true; v.playsInline = true; v.preload = 'auto'; v.disablePictureInPicture = true; v.className = 'cutv';
  if (!v.canPlayType('video/webm; codecs="vp9"')) return undefined;
  const tryAt = (src: string) => new Promise<boolean>(ok => { const t = setTimeout(() => ok(false), 8000), end = (r: boolean) => { clearTimeout(t); v.oncanplaythrough = v.onerror = null; ok(r); }; v.oncanplaythrough = () => end(true); v.onerror = () => end(false); v.src = src; v.load(); });
  try {
    if (!inApp() && await tryAt(DIR + c.file)) return { v, free };
    if (await tryAt(await warm(c))) return { v, free };
  } catch { /* no film on this device */ }
  free(); return undefined;
}

const pics = new Map<string, Promise<HTMLImageElement>>();
const pic = (n: string) => { let p = pics.get(n); if (!p) { p = pack(n).then(async b => { const i = new Image(); i.src = URL.createObjectURL(new Blob([b], { type: 'image/webp' })); await i.decode(); return i; }); pics.set(n, p); p.catch(() => pics.delete(n)); } return p; };
/** The first frame twice: as it is, and as the filthy copy the player signs on (tools/grunge.py). */
export const page = (c: Cut) => Promise.all([pic(c.file.replace('.webm', '.first.webp')), pic(c.file.replace('.webm', '.copy.webp'))]).catch(() => undefined);
/** How much closer the page is held while it waits for the signature. */
const NEAR = 1.1, AT = '50% 42%';
const wob = (seed: number, step: number) => { const v = Array.from({ length: 64 }, (_, i) => { const x = Math.sin((i + 1) * 127.1 + seed * 311.7) * 43758.5; return (x - Math.floor(x)) * 2 - 1; }); return (y: number) => { const k = y / step + 4096, i = Math.floor(k), t = k - i, s = t * t * (3 - 2 * t); return v[i & 63] * (1 - s) + v[(i + 1) & 63] * s; }; };
/** The tear is drawn at three quarters of the picture: nobody reads grain in half a second, and a slow phone moves half the pixels. */
const K = 0.75, sheet = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => { const c = document.createElement('canvas'); c.width = w * K; c.height = h * K; const g = c.getContext('2d')!; g.scale(K, K); return [c, g]; };
/** The copy as a sheet of paper that rips open the way the finger went. All the drawing is done while the player is still reading: a frame of the tear is three blits and a few scraps. Pixels are those of the picture. */
function paper(img: HTMLImageElement, still: HTMLElement) {
  const W = img.naturalWidth, H = img.naturalHeight, [cv, g] = sheet(W, H), V = Math.ceil(Math.hypot(W, H) / 2) + 40, seed = Math.random() * 99, n1 = wob(seed, 210), n2 = wob(seed + 1, 58), n3 = wob(seed + 2, 13), n4 = wob(seed + 3, 34), n5 = wob(seed + 4, 7);
  const lip: number[] = [], core: number[] = [], N = Math.ceil(V * 2 / 7), Z = 104, SW = 236; for (let i = 0; i <= N; i++) { const y = i * 7 - V; lip.push(Z + n1(y) * 46 + n2(y) * 17 + n3(y) * 6); core.push(9 + 30 * Math.max(0, n4(y) * 0.7 + n2(y + 900) * 0.5 + 0.15) + 5 * n5(y)); } // where the sheet ends, and how much of its white inside shows
  const [flat, fg] = sheet(W, H), [hole, h] = sheet(SW, V * 2), [edge, e] = sheet(SW, V * 2); fg.drawImage(img, 0, 0, W, H);
  const side = (c: CanvasRenderingContext2D, o: (i: number) => number, to: number) => { c.beginPath(); for (let i = 0; i <= N; i++) c.lineTo(o(i), i * 7); c.lineTo(to, V * 2); c.lineTo(to, 0); c.closePath(); };
  side(h, i => lip[i] + core[i], 0); h.fill();
  e.fillStyle = '#0c080e'; e.globalAlpha = 0.065; for (let d = 30; d > 0; d -= 4) { side(e, i => lip[i] - d, SW); e.fill(); } e.globalAlpha = 1; e.fillStyle = '#efe6d6'; side(e, i => lip[i], SW); e.fill(); // its shadow on the page below, its torn inside
  e.strokeStyle = 'rgba(120,104,92,.35)'; e.beginPath(); for (let i = 1; i < N; i += 2) { e.moveTo(lip[i] + 2, i * 7); e.lineTo(lip[i] + core[i] * 0.7, i * 7 + 5 * n5(i * 21)); } e.stroke(); e.globalCompositeOperation = 'destination-out'; side(e, i => lip[i] + core[i], SW); e.fill(); e.globalCompositeOperation = 'source-over'; e.strokeStyle = 'rgba(60,48,44,.5)'; e.lineWidth = 1.6; e.beginPath(); for (let i = 0; i <= N; i++) e.lineTo(lip[i] + core[i], i * 7); e.stroke();
  const bits = Array.from({ length: 5 }, (_, i) => ({ at: 0.12 + i * 0.15, v: n1(i * 97) * V * 0.7, r: 9 + 12 * Math.abs(n2(i * 71)), w: n2(i * 53) * 9, u: 260 + 380 * Math.abs(n4(i * 41)), d: n3(i * 29) * 260 }));
  cv.className = 'cutv'; for (const x of [flat, hole, edge]) g.drawImage(x, 0, 0); // on the graphics chip before it is needed; the still picture covers it until then
  return { cv, rip(a: number, seen: number, ms: number) {
    const c = Math.cos(a), s = Math.sin(a), half = Math.abs(c) * W * seen / 2 + Math.abs(s) * H / 2 + 90; let t0 = 0;
    const f = (t: number) => {
      t0 ||= t; const q = (t - t0) / ms; if (q >= 1) { cv.remove(); return; } requestAnimationFrame(f); still.remove(); const k = q < 0.5 ? 2.6 * q * q * (1 - 0.46 * q) : 1 - (1 - q) * (1 - q) * 2, x = half * (2 * k - 1), p = k * k, z = 1 + 0.05 * p;
      g.globalCompositeOperation = 'copy'; g.setTransform(z * K, 0, 0, z * K, (W / 2 + 34 * p * c) * K, (H / 2 + 34 * p * s) * K); g.rotate(0.022 * p); g.drawImage(flat, -W / 2, -H / 2, W, H); // the hand pulls the rest of the sheet along
      g.setTransform(c * K, s * K, -s * K, c * K, W / 2 * K, H / 2 * K); g.globalCompositeOperation = 'destination-out'; g.drawImage(hole, x - Z, -V, SW, V * 2); g.fillRect(-V * 3, -V, V * 3 + x - Z + 1, V * 2); g.globalCompositeOperation = 'source-over'; g.drawImage(edge, x - Z, -V, SW, V * 2);
      for (const b of bits) { const u = (k - b.at) / 0.45; if (u <= 0 || u >= 1) continue; const r = b.w * u + b.at * 9, C = Math.cos(r) * b.r, D = Math.sin(r) * b.r, bx = half * (2 * b.at - 1) + b.u * u, by = b.v + b.d * u; g.fillStyle = b.w > 0 ? '#efe6d6' : '#4a4644'; g.beginPath(); g.moveTo(bx - C, by - D); g.lineTo(bx + C * 0.4 + D * 0.8, by + D * 0.4 - C * 0.8); g.lineTo(bx + C, by + D); g.lineTo(bx - D * 0.6, by + C * 0.6); g.fill(); }
    }; requestAnimationFrame(f);
  } };
}
/** The set, standing before anyone signs: colour below, copy above. `open` rips the copy along the direction of the signature, pulls back and leaves the film on its first frame. */
export function lay(c: Cut, P: [HTMLImageElement, HTMLImageElement], top: HTMLElement, col: string) {
  const box = el(`<div class="cut" style="--ec:${col}"><div class="cutw"></div><div class="cutl"></div></div>`), w = box.firstElementChild as HTMLElement, [first, still] = P; for (const i of P) { i.className = 'cutv'; i.alt = ''; } w.append(first, still); // the very pictures that are already decoded, not copies
  let baked: ReturnType<typeof paper> | undefined; const bake = () => { if (!baked) { baked = paper(P[1], still); still.before(baked.cv); } return baked; }; /* not while the sheet is still flying in */ setTimeout(() => { if (box.isConnected) bake(); }, 700); w.style.cssText = `transform:scale(${NEAR});transform-origin:${AT}`; top.append(box);
  return { box, async open(L: Loaded, dir: number) {
    const copy = bake(); L.v.poster = first.src; copy.cv.before(L.v); const r = box.getBoundingClientRect(), o = { fill: 'both' as const }; copy.rip(dir, Math.min(1, r.width / r.height * copy.cv.height / copy.cv.width), 460);
    const a = w.animate([{ transform: `scale(${NEAR + 0.025})` }, { transform: 'none' }], { ...o, duration: 560, easing: 'cubic-bezier(.4,0,.12,1)' }); void a.finished.then(() => { w.style.cssText = ''; a.cancel(); first.remove(); }, () => {}); await new Promise(r => setTimeout(r, 270)); // the film starts under the last of the tear, so nothing ever stands still
  } };
}

/** Thrown from the pressed card onto the whole screen. Resolves when it lands. */
export async function slam(e: HTMLElement, card: DOMRect, all: DOMRect): Promise<void> {
  const x = card.left + card.width / 2 - all.left - all.width / 2, y = card.top + card.height / 2 - all.top - all.height / 2, s = card.width / all.width * 1.1, side = x > 1 ? -1 : 1, T = (k: number, z: number, r: number) => `translate(${(x * k).toFixed(1)}px,${(y * k).toFixed(1)}px) scale(${z.toFixed(3)}) rotate(${(r * side).toFixed(1)}deg)`;
  const edge = el('<div class="sheetedge"></div>'); e.append(edge); e.style.willChange = 'transform'; edge.animate([{ opacity: 1, offset: 0.55 }, { opacity: 0 }], { duration: FLY, fill: 'both' });
  const a = e.animate([{ transform: T(1, s, -3), easing: 'cubic-bezier(.3,0,.6,1)' }, { transform: T(0.72, s + (1 - s) * 0.3, 9), offset: 0.42, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: T(0, 1.09, -1.2), offset: 0.9, easing: 'ease-out' }, { transform: 'none' }], { duration: FLY / 0.9 });
  await new Promise(r => setTimeout(r, FLY)); void a.finished.then(() => { e.style.willChange = ''; edge.remove(); }, () => {});
}
/** How long the sheet flies, ms. */
export const FLY = 300;

/** Two frames: what was just added is really on the screen. */
const two = () => new Promise<void>(r => requestAnimationFrame(() => requestAnimationFrame(() => r())));
/** Plays it. A tap after the first half second skips. */
export async function show(c: Cut, L: Loaded, name: string, top: HTMLElement, col: string, who = '', set?: HTMLElement, back: () => void | Promise<void> = () => {}): Promise<void> {
  const calm = save().set.calm, box = set ?? el(`<div class="cut" style="--ec:${col}"><div class="cutw"></div><div class="cutl"></div></div>`), frame = box.firstElementChild as HTMLElement, over = box.lastElementChild as HTMLElement, { v } = L;
  if (!set) { frame.append(v); top.append(box); } hush(c.end - 0.4, 0.22);
  const beats = [...c.beats].sort((a, b) => a.at - b.at), hits = [...c.hits].sort((a, b) => a.at - b.at), stops: (() => void)[] = []; let raf = 0, up = 0, skipped = false; const loud = Math.min(1, save().set.sfx);
  const put = (b: Beat) => {
    if ('say' in b && b.alone) still(b.d, c.end - 0.4 - b.at);
    if ('say' in b && who && voice(who, 'ult', 5, [b.from, b.to])) { v.volume = loud * 0.45; clearTimeout(up); up = window.setTimeout(() => { v.volume = loud; }, (b.to - b.from) * 1000); } // the film leans back while he speaks
    const e = 'say' in b ? el(`<div class="subt c-ult${b.big ? ' big' : ''}" style="--d:${b.d}s"><span>${b.say}</span></div>`) : 'name' in b
      ? el(`<div class="cutn" style="top:${b.y}%;--d:${b.d}s;font-size:${Math.min(2.3, 11 / Math.max(...name.split(' ').map(w => w.length))).toFixed(2)}rem">${name.split(' ').map((w, i) => `<div style="--k:${i}">${ransom(w, { cls: 'pop', bare: 0 })}</div>`).join('')}</div>`)
      : el(`<div class="cuto ${b.cls ?? ''}" style="left:${b.x}%;top:${b.y}%;--r:${b.rot ?? 0}deg;--d:${b.d}s;font-size:${b.size}rem" aria-hidden="true"><b>${[...b.word].map((ch, i) => `<i style="transform:translateY(${i % 2 ? 0.06 : -0.06}em) rotate(${(i % 3 - 1) * 5}deg) scale(${i % 2 ? 1.12 : 1})">${ch}</i>`).join('')}</b></div>`);
    over.append(e); setTimeout(() => e.remove(), b.d * 1000);
  };
  const land = (h: Hit) => { if (h.sfx) stops.push(sfx(h.sfx, h.rate, h.vol)); if (h.buzz) buzz(h.buzz); if (h.shake && !calm) { const s = h.shake; frame.animate([0, 1, 2, 3, 4, 5].map(i => ({ transform: `translate(${((i % 2 ? 1 : -1) * s * (1 - i / 5)).toFixed(2)}rem,${((i % 3 ? -0.6 : 0.8) * s * (1 - i / 5)).toFixed(2)}rem) scale(1.03)` })), { duration: 260 }); } };
  await new Promise<void>(ok => {
    let done = false, t0 = 0, last = -1, seen = performance.now(); const fin = () => { if (done) return; done = true; cancelAnimationFrame(raf); clearInterval(dog); ok(); };
    const dog = window.setInterval(() => { if (document.hidden) { seen = performance.now(); return; } if (v.currentTime !== last) { last = v.currentTime; seen = performance.now(); if (v.paused && !v.ended) void v.play().catch(fin); } else if (performance.now() - seen > 2500) fin(); }, 250); // a stuck decoder must not hold the battle hostage
    const f = () => { const t = v.currentTime; while (beats[0] && beats[0].at <= t) put(beats.shift()!); while (hits[0] && hits[0].at <= t) land(hits.shift()!); if (t >= c.end || v.ended) { fin(); return; } raf = requestAnimationFrame(f); };
    box.addEventListener('pointerdown', () => { if (t0 && performance.now() - t0 > 500) { skipped = true; fin(); } });
    const go = () => v.play().then(() => { t0 = performance.now(); f(); }); v.volume = loud; v.muted = !(save().set.sfx > 0); go().catch(() => { v.muted = true; go().catch(fin); }); // sound needs a gesture somewhere before: the signature is one
  });
  if (skipped) for (const s of stops) s();
  const w = el(`<div style="position:absolute;inset:0;background:${c.flash};z-index:41"></div>`); top.append(w); if (!skipped) buzz('heavy');
  // behind the flash, one thing at a time: the film goes, the decoder is let go, the battle comes back and runs. Only then the flash lifts
  await two(); box.remove(); L.free(); await back(); void w.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calm ? 420 : 260, easing: 'ease-in' }).finished.finally(() => w.remove()); await new Promise(r => setTimeout(r, 150));
}
