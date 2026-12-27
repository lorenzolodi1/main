import { START, TEST_FUNDS, type Cur } from '../data/economy';
export interface OwnedChar { lvl: number; dupes: number; skin?: string; aura?: string; ink?: string; isNew?: boolean }
export interface Skin { id: string; seed: number; slot: 'costume' | 'aura' | 'inchiostro'; rarity: 0 | 1 | 2 | 3; ed: number }
export interface Pity { five: number; four: number; guar5: boolean; guar4: boolean; total: number }
export interface Save {
  v: number; created: number; lastSeen: number; cur: Record<Cur, number>;
  chars: Record<string, OwnedChar>; team: string[]; skins: Skin[]; pity: Record<string, Pity>; skinPity: number;
  history: { b: string; id: string; s: number; t: number }[]; step: string; seen: string[]; best: number; runs: number; tuto: string[];
  daily: { day: number; prog: Record<string, number>; claimed: string[] }; login: { day: number; n: number }; shop: { day: number; bought: Record<string, number> };
  set: { music: number; sfx: number; voice?: number; haptic: boolean; quality: 'auto' | 'bassa' | 'alta'; speed: 1 | 2; auto: boolean; calm: boolean; endless?: boolean };
}
export const VERSION = 1, KEY = 'errata.save';
const owned = (): OwnedChar => ({ lvl: 1, dupes: 0 });
export function fresh(now = Date.now()): Save {
  return { v: VERSION, created: now, lastSeen: now, cur: { ...START }, chars: { rigo: owned() }, team: ['rigo'], skins: [], pity: {}, skinPity: 0, history: [], step: 'start', seen: [], best: 0, runs: 0, tuto: [],
    daily: { day: -1, prog: {}, claimed: [] }, login: { day: -1, n: 0 }, shop: { day: -1, bought: {} },
    set: { music: 0.6, sfx: 0.8, voice: 0.8, haptic: true, quality: 'auto', speed: 1, auto: false, calm: false, endless: true } };
}
/** Migrazioni: aggiungere un passo per versione, mai modificare quelli vecchi. */
const MIGR: Record<number, (s: any) => void> = {};
export function parse(raw: string | null | undefined): Save | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw); if (typeof s?.v !== 'number' || !s.chars?.rigo) return null;
    for (let v = s.v; v < VERSION; v++) MIGR[v]?.(s);
    const f = fresh(s.created); s.v = VERSION; s.set = { ...f.set, ...s.set }; s.cur = { ...f.cur, ...s.cur };
    return { ...f, ...s };
  } catch { return null; }
}

declare global { interface Window { ReactNativeWebView?: { postMessage(m: string): void }; __ERRATA_BOOT__?: { save?: string; insets?: { top: number; bottom: number }; build?: string } } }
export const native = (type: string, data?: unknown) => window.ReactNativeWebView?.postMessage(JSON.stringify({ type, data }));

let cur: Save, timer = 0;
export const save = () => cur;
export function load(): Save {
  let ls: string | null = null; try { ls = localStorage.getItem(KEY); } catch { /* sandbox senza storage */ }
  const a = parse(window.__ERRATA_BOOT__?.save), b = parse(ls);
  cur = a && b ? (a.lastSeen >= b.lastSeen ? a : b) : a ?? b ?? fresh();
  return cur;
}
/** Doppio salvataggio: WebView + file nativo Android (sopravvive alla pulizia cache). */
export function flush() {
  clearTimeout(timer); timer = 0; const raw = JSON.stringify(cur);
  try { localStorage.setItem(KEY, raw); } catch { /* ok */ }
  native('save', raw);
}
export function commit() { if (!timer) timer = window.setTimeout(flush, 250); }
/** The only way to spend. With endless funds nothing is refused and the real balance is never touched. */
export const endless = () => TEST_FUNDS && cur.set.endless !== false;
export function pay(o: Partial<Record<Cur, number>>): boolean {
  if (endless()) return true; const L = Object.entries(o) as [Cur, number][];
  if (L.some(([k, n]) => cur.cur[k] < n)) return false; for (const [k, n] of L) cur.cur[k] -= n; return true;
}
/** Browser copy, testing only: the guided opening is over, the party is complete, the first descent is waiting. 'again' marks a save erased on purpose: that one starts from the prologue. */
export function skipOpening(s: Save, day: number): boolean {
  if (s.tuto.includes('again') || !OPENING.includes(s.step)) return false;
  for (const id of ['alda', 'bodo']) { s.chars[id] ??= owned(); if (s.team.length < 3 && !s.team.includes(id)) s.team.push(id); }
  s.step = 'run1'; for (const x of ['intro', 'hub1', 'caslon1', 'missione1']) if (!s.seen.includes(x)) s.seen.push(x); for (const x of ['roam', 'hub']) if (!s.tuto.includes(x)) s.tuto.push(x);
  if (s.login.day !== day) s.login = { day, n: s.login.n + 1 }; return true;
}
const OPENING = ['start', 'meet_bodo', 'meet_caslon', 'first_pull', 'brief'];
export function reset() { cur = fresh(); cur.tuto.push('again'); flush(); }
