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
/** A film ready to start on its first frame, or nothing if this device cannot show it: the caller then falls back. */
export async function load(c: Cut): Promise<Loaded | undefined> {
  const v = document.createElement('video'); let url = ''; const free = () => { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); if (url) URL.revokeObjectURL(url); };
  v.muted = true; v.playsInline = true; v.preload = 'auto'; v.disablePictureInPicture = true; v.className = 'cutv';
  if (!v.canPlayType('video/webm; codecs="vp9"')) return undefined;
  const tryAt = (src: string) => new Promise<boolean>(ok => { const t = setTimeout(() => ok(false), 8000), end = (r: boolean) => { clearTimeout(t); v.oncanplaythrough = v.onerror = null; ok(r); }; v.oncanplaythrough = () => end(true); v.onerror = () => end(false); v.src = src; v.load(); });
  try {
    if (!inApp() && await tryAt(DIR + c.file)) return { v, free };
    url = URL.createObjectURL(new Blob([await pack(c.file)], { type: 'video/webm' })); if (await tryAt(url)) return { v, free };
  } catch { /* no film on this device */ }
  free(); return undefined;
}

/** Plays it. A tap after the first half second skips. */
export async function show(c: Cut, L: Loaded, name: string, top: HTMLElement, col: string, who = ''): Promise<void> {
  const calm = save().set.calm, box = el(`<div class="cut" style="--ec:${col}"><div class="cutw"></div><div class="cutl"></div></div>`), frame = box.firstElementChild as HTMLElement, over = box.lastElementChild as HTMLElement, { v } = L;
  frame.append(v); top.append(box); hush(c.end - 0.4, 0.22);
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
  const w = el(`<div style="position:absolute;inset:0;background:${c.flash};z-index:41"></div>`); top.append(w); void w.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calm ? 420 : 260, easing: 'ease-in' }).finished.finally(() => w.remove()); if (!skipped) buzz('heavy'); box.remove(); L.free();
}
