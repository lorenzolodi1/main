import { rng } from '../core/rng';
import { sfx, buzz } from '../core/audio';
export const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
export const $$ = (s: string, r: ParentNode = document) => [...r.querySelectorAll(s)] as HTMLElement[];
export const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export function el(html: string): HTMLElement { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as HTMLElement; }
export const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
export const tap = (e: Element | null, f: (e: Event) => void, snd: Parameters<typeof sfx>[0] | null = 'tap') => e?.addEventListener('click', ev => { ev.stopPropagation(); if (snd) sfx(snd, 1, snd === 'tap' || snd === 'back' || snd === 'no' ? 1 : 0.5); buzz(); f(ev); });

/** Press and hold. The tap that ends the hold is swallowed, so a `tap` on the same element does not also fire. */
export function hold(e: HTMLElement, f: () => void, ms = 380) {
  let t = 0, x = 0, y = 0, held = 0; const off = () => { clearTimeout(t); e.classList.remove('hold'); if (held === 1) held = performance.now(); };
  e.addEventListener('pointerdown', ev => { x = ev.clientX; y = ev.clientY; held = 0; clearTimeout(t); e.classList.add('hold'); t = window.setTimeout(() => { held = 1; e.classList.remove('hold'); buzz('medium'); sfx('tap'); f(); }, ms); });
  e.addEventListener('pointermove', ev => { if (Math.hypot(ev.clientX - x, ev.clientY - y) > 14 && !held) off(); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) e.addEventListener(k, off);
  e.addEventListener('click', ev => { if (held && (held === 1 || performance.now() - held < 500)) { ev.stopImmediatePropagation(); ev.preventDefault(); } held = 0; }, true);
}

const RF = ['Anton', 'Abril Fatface', 'Grenze', 'Special Elite', 'Anton', 'Abril Fatface'], RB = [['#120d14', '#f7efdf'], ['#f7efdf', '#120d14'], ['#e5342b', '#f7efdf'], ['#f7efdf', '#e5342b'], ['#120d14', '#e3b04b'], ['transparent', 'inherit']];
/** Titoli "riscatto": ogni lettera ritagliata da un giornale diverso. Deterministico sul testo. */
export function ransom(t: string, o: { bare?: number; cls?: string } = {}): string {
  let s = 7; for (const c of t) s = (s * 31 + c.charCodeAt(0)) >>> 0; const r = rng(s); let last = -1;
  return `<span class="ransom ${o.cls ?? ''}" aria-label="${esc(t)}">` + t.split(' ').map(w => `<span class="rw">` + [...w].map((c, i) => { let f = RF[Math.floor(r() * RF.length)]; if (f === 'Grenze' && /i/i.test(c)) f = 'Abril Fatface'; /* a blackletter I reads as a D */ let b = r() < (o.bare ?? 0.25) ? 5 : Math.floor(r() * 5); if (b === last) b = (b + 1) % 5; last = b; const rot = (r() - 0.5) * 14, sz = 0.88 + r() * 0.34, up = r() < 0.75 || 'LIlij'.includes(c) ? c.toUpperCase() : c.toLowerCase(), y = (r() - 0.5) * 0.14; const p = () => (r() * 7).toFixed(0); return `<i style="--i:${i};font-family:'${f}';background:${RB[b][0]};color:${RB[b][1]};font-size:${sz.toFixed(2)}em;transform:translateY(${y.toFixed(2)}em) rotate(${rot.toFixed(1)}deg);clip-path:${b === 5 ? 'none' : `polygon(${p()}% ${p()}%,${100 - +p()}% ${p()}%,${100 - +p()}% ${100 - +p()}%,${p()}% ${100 - +p()}%)`}">${esc(up)}</i>`; }).join('') + '</span>').join('') + '</span>';
}
/** Astrolabio inciso che ruota dietro i menu (l'anima "Metaphor"). */
export function astrolabe(txt = 'COLOPHON·MEMORIA·NOMEN·ERRATA·', col = 'currentColor'): string {
  let t = ''; for (let i = 0; i < 72; i++) { const a = (i / 72) * 6.283, r0 = i % 6 ? 186 : 176; t += `M${(200 + Math.cos(a) * r0).toFixed(1)} ${(200 + Math.sin(a) * r0).toFixed(1)}L${(200 + Math.cos(a) * 194).toFixed(1)} ${(200 + Math.sin(a) * 194).toFixed(1)}`; }
  let st = ''; for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, r = i % 2 ? 40 : i % 4 ? 84 : 112; st += `${i ? 'L' : 'M'}${(200 + Math.cos(a) * r).toFixed(1)} ${(200 + Math.sin(a) * r).toFixed(1)}`; }
  const layer = (c: string, x: string) => `<svg class="${c}" viewBox="0 0 400 400" fill="none" stroke="${col}">${x}</svg>`; // two flat layers the GPU can turn by itself: turning groups inside one drawing means repainting it all, every frame
  return `<div class="astro" aria-hidden="true">${layer('spin', `<circle cx="200" cy="200" r="196" stroke-width="3"/><path d="${t}" stroke-width="2"/><circle cx="200" cy="200" r="142" stroke-width="2"/><path d="${st}Z" stroke-width="3"/><circle cx="200" cy="200" r="118" stroke-width="1.5" stroke-dasharray="3 7"/><ellipse cx="200" cy="200" rx="118" ry="50" stroke-width="2"/><ellipse cx="200" cy="200" rx="50" ry="118" stroke-width="2"/>`)}${layer('spin rev', [...(txt + txt).slice(0, 44)].map((c, i, a) => `<text transform="rotate(${(i / a.length) * 360} 200 200) translate(200 48)" text-anchor="middle" font-family="Grenze" font-size="25" fill="${col}" stroke="none">${c}</text>`).join(''))}</div>`;
}
const IC: Record<string, string> = {
  down: '<path d="M5 10l11 11 11-11" fill="none" stroke-width="6"/>',
  sort: '<path d="M7 9l9-5 9 5v15l-9 5-9-5z" fill="#c9ced8"/><path d="M7 9l9 5v15l-9-5z" fill="#7b8292"/><path d="M16 14l9-5v15l-9 5z" fill="#a3aab8"/><text x="16" y="12" font-size="8" font-family="Abril Fatface" text-anchor="middle" fill="#120d14">R</text>',
  drop: '<path d="M16 3c6 9 9 12 9 17a9 9 0 0 1-18 0c0-5 3-8 9-17z" fill="#a94be0"/><path d="M12 19c0 4 2 6 5 7" stroke="#fff" stroke-width="2.4" fill="none"/>', sheet: '<path d="M7 4h13l6 6v18H7z" fill="#f4ead6"/><path d="M20 4v6h6" fill="#cbbdb0"/><path d="M11 14h10M11 18h10M11 22h6" stroke="#120d14" stroke-width="2"/>',
  proof: '<path d="M5 7l17-3 4 21-17 3z" fill="#f4ead6"/><path d="M10 12l11-2M11 17l11-2M12 22l6-1" stroke="#e5342b" stroke-width="2.4"/>', sword: '<path d="M16 2l6 13-6 10-6-10z" fill="#f4ead6"/><path d="M16 4v14M10 27h12" stroke="#120d14" stroke-width="2.4"/>', skull: '<path d="M6 14a10 10 0 0 1 20 0c0 5-3 6-3 9H9c0-3-3-4-3-9z" fill="#f4ead6"/><circle cx="12" cy="15" r="3" fill="#120d14"/><circle cx="20" cy="15" r="3" fill="#120d14"/><path d="M13 23v5M16 23v5M19 23v5" stroke="#120d14" stroke-width="2"/>',
  crown: '<path d="M4 24l2-15 6 7 4-11 4 11 6-7 2 15z" fill="#e3b04b"/><path d="M4 27h24" stroke="#120d14" stroke-width="3"/>', quest: '<path d="M4 6c5-2 9-1 12 2 3-3 7-4 12-2v18c-5-2-9-1-12 2-3-3-7-4-12-2z" fill="#f4ead6"/><path d="M16 8v18" stroke="#120d14" stroke-width="2.4"/>', bag: '<path d="M6 11h20l-2 17H8z" fill="#219c84"/><path d="M11 13V9a5 5 0 0 1 10 0v4" fill="none" stroke="#120d14" stroke-width="2.6"/>', heart: '<path d="M16 28C2 18 4 6 11 6c3 0 5 3 5 4 0-1 2-4 5-4 7 0 9 12-5 22z" fill="#e5342b"/>',
  talk: '<path d="M3 6h26v16H15l-7 6v-6H3z" fill="#f4ead6"/><path d="M9 12h14M9 17h9" stroke="#120d14" stroke-width="2.4"/>', gear: '<path d="M14 3h4l1 4 3 1 4-2 2 3-3 3v4l3 3-2 3-4-2-3 1-1 4h-4l-1-4-3-1-4 2-2-3 3-3v-4L4 9l2-3 4 2 3-1z" fill="#c9ced8"/><circle cx="16" cy="14" r="4" fill="#120d14"/>', press: '<circle cx="16" cy="16" r="13" fill="#e5342b"/><path d="M16 3v26M3 16h26M7 7l18 18M25 7L7 25" stroke="#120d14" stroke-width="2.4"/><circle cx="16" cy="16" r="5" fill="#f4ead6"/>', menu: '<path d="M16 2l5 14-5 14-5-14z" fill="#f4ead6"/><circle cx="16" cy="14" r="2.4" fill="#120d14"/><path d="M16 16v14" stroke="#120d14" stroke-width="1.8"/>', shield: '<path d="M16 3l11 4v9c0 7-5 11-11 13C10 27 5 23 5 16V7z" fill="#7fd0c0"/>', gate: '<path d="M6 29V12a10 10 0 0 1 20 0v17z" fill="#f4ead6"/><path d="M11 29V14a5 5 0 0 1 10 0v15z" fill="#120d14"/>', dress: '<path d="M11 4l5 4 5-4 7 6-4 6-2-1v13H10V15l-2 1-4-6z" fill="#a94be0"/>', x: '<path d="M7 7l18 18M25 7L7 25" stroke="currentColor" stroke-width="5"/>', star: '<path d="M16 2l4 10 10 1-8 7 3 10-9-6-9 6 3-10-8-7 10-1z" fill="#e3b04b"/>', lock: '<path d="M7 14h18v14H7z" fill="#c9ced8"/><path d="M11 14v-4a5 5 0 0 1 10 0v4" fill="none" stroke="#120d14" stroke-width="3"/>',
};
export const icon = (n: string, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 32 32" stroke="#120d14" stroke-width="2" stroke-linejoin="round" aria-hidden="true">${IC[n] ?? IC.star}</svg>`;
export const elIcon = (e: string) => { const c: Record<string, [string, string]> = { cinabro: ['#e5342b', 'M16 5c5 6 8 9 8 14a8 8 0 0 1-16 0c0-3 2-5 4-7 0 3 2 4 3 4 1-4-1-7 1-11z'], cobalto: ['#3b66e8', 'M16 4v24M6 10l20 12M26 10L6 22'], zolfo: ['#f0b41c', 'M19 3L8 18h7l-3 11 12-16h-7z'], verderame: ['#219c84', 'M5 13h15a4 4 0 1 0-4-4M5 19h19a4 4 0 1 1-4 4M5 25h8'], porpora: ['#8a3fc4', 'M16 5l9 11-9 11-9-11zM16 12v8'], biacca: ['#f4ead6', 'M16 4l3 9 9 3-9 3-3 9-3-9-9-3 9-3z'], nerofumo: ['#3a3048', 'M22 6a11 11 0 1 0 4 15A9 9 0 0 1 22 6z'] }; const [k, d] = c[e]; const ln = e === 'cobalto' || e === 'verderame'; return `<svg class="eli" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 0l14 8v16l-14 8L2 24V8z" fill="#120d14"/><path d="M16 2.6l11.6 6.7v13.4L16 29.4 4.4 22.7V9.3z" fill="${k}"/><path transform="translate(4.8 4.8) scale(.7)" d="${d}" fill="${ln ? 'none' : e === 'biacca' ? '#120d14' : '#fff'}" stroke="${ln ? '#fff' : 'none'}" stroke-width="3.4" stroke-linecap="round"/></svg>`; };
export const stars = (n: number) => `<span class="stars">${icon('star').repeat(n)}</span>`;
/** How long a line must stay on screen to be read, in ms. One rule for the whole game. */
export const readMs = (t: string, min = 1500) => Math.max(min, 850 + 55 * t.replace(/<[^>]*>|&\w+;/g, '').length);
let busy = false, queue: (() => void)[] = [];
/** Small slips near the top. They never play under a transition: they wait for it to pass. */
export function toast(html: string, cls = '') {
  if (busy) { queue.push(() => toast(html, cls)); return; }
  const t = el(`<div class="toast ${cls}"><div>${html}</div></div>`), n = readMs(html, 2600); $('#toasts').append(t); setTimeout(() => t.classList.add('out'), n); setTimeout(() => t.remove(), n + 400);
}
export interface Banner { loot: (chips: string[]) => void; out: () => Promise<void> }
/** Large lettering over everything, world included: it survives the change of scene beneath it and leaves only when read. */
export function banner(word: string, chips: string[] = []): Banner {
  let due = performance.now() + readMs(word); const e = el(`<div class="bnr"><div class="bw" style="font-size:${Math.min(1.7, 11.5 / word.length).toFixed(2)}rem">${ransom(word, { bare: 0 })}</div><div class="bl"></div></div>`); $('#app').append(e);
  const loot = (c: string[]) => { $('.bl', e).innerHTML = c.map((x, i) => `<span style="--i:${i}">${x}</span>`).join(''); if (c.length) due = Math.max(due, performance.now() + 1200 + 200 * c.length); }; loot(chips);
  return { loot, async out() { await wait(Math.max(0, due - performance.now())); e.classList.add('out'); await wait(320); e.remove(); } };
}
/** Hands on the 3D world, set by main: this file must not know about it. `ready` sends everything to the GPU, `settle` waits until it runs evenly. */
export const world = { hold: (_: boolean) => {}, ready: async () => {}, settle: async (_need?: number, _cap?: number) => {} };
const flush = () => { const q = queue; queue = []; if (q.length) setTimeout(() => q.forEach(f => f()), 300); };
/** Transizione a strappo: tre lame di carta attraversano lo schermo. `mid` gira quando è tutto coperto.
 *  The world stands still while the blades cross; behind them it is prepared, drawn, and shown only once it runs.
 *  The word outlives the blades: it stays over the new place for a moment, and only then the promise resolves. */
export async function wipe(mid: () => void | Promise<void>, word = '') {
  if (busy) { await mid(); return; } busy = true; sfx('wipe'); world.hold(true); const w = el('<div class="wipe"><b></b><b></b><b></b></div>'); $('#app').append(w); await wait(word ? 180 : 330); const b = word ? banner(word) : undefined, t0 = performance.now(); if (b) await wait(150);
  try { await mid(); await world.ready(); } finally { world.hold(false); await world.settle(3, 500); await wait(b ? Math.max(0, 700 - (performance.now() - t0)) : 0); w.classList.add('go'); busy = false; setTimeout(() => w.remove(), 460); flush(); if (b) { await wait(620); await b.out(); } }
}
const TIPS = ['A quick swipe is a dash. Touch an Erratum while dashing and you strike first.', 'Signature Points belong to the whole party. Someone else pays for the one you waste.', 'Hit what they are weak to. When the grey bar is empty they kneel, and their turn comes later.', 'Hold a card in battle to read who is standing there.', 'When one of them kneels, do not kneel with it.', 'Nobody remembers the ones who were struck out. That is how you know there were some.', 'The Glosses you find stay with you until you climb back up. Then someone rubs them out.'];
let tip = Math.floor(Math.random() * TIPS.length);
/** A real loading page, for the passages between the Alley and the Margin: one opaque sheet, nothing drawn beneath it. `mid` gets a `step(0..1)` to call as the work advances.
 *  Everything that moves here is a transform or an opacity: it goes on moving while the page is busy. */
export async function loading(word: string, mid: (step: (k: number) => void) => Promise<void>) {
  if (busy) { await mid(() => {}); return; } busy = true; sfx('wipe'); world.hold(true); tip = (tip + 1) % TIPS.length;
  const e = el(`<div class="load"><div class="lw" style="font-size:${Math.min(1.7, 11 / Math.max(...word.split(' ').map(w => w.length + 1), word.length / 2)).toFixed(2)}rem">${ransom(word, { bare: 0 })}</div><p>${esc(TIPS[tip])}</p><div class="tally">${'<i></i>'.repeat(5)}</div><div class="ln"></div></div>`), T = [...e.querySelectorAll<HTMLElement>('.tally i')], t0 = performance.now(); let lit = 0;
  const step = (k: number) => { const n = Math.min(5, Math.floor(k * 5 + 0.01)); while (lit < n) T[lit++].classList.add('on'); }; $('#app').append(e); await wait(260);
  try { step(0.2); await mid(k => step(0.2 + k * 0.4)); step(0.6); await world.ready(); step(0.8); } finally { world.hold(false); await world.settle(6, 1400); await wait(Math.max(0, 1100 - (performance.now() - t0))); step(1); await wait(240); e.classList.add('go'); busy = false; await wait(300); e.remove(); flush(); }
}
