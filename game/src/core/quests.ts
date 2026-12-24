import { DAILY } from '../data/economy';
import { eventOn, today } from './clock';
import { commit, save } from './save';
import { emit } from './bus';
export function daily() { const s = save(), d = today(); if (s.daily.day !== d) s.daily = { day: d, prog: {}, claimed: [] }; if (s.shop.day !== d) s.shop = { day: d, bought: {} }; return s.daily; }
export function track(id: string, n = 1) { if (n <= 0) return; const d = daily(), q = DAILY.quests.find(x => x.id === id); if (!q) return; const was = d.prog[id] ?? 0; d.prog[id] = Math.min(q.n, was + n); if (was < q.n && d.prog[id] >= q.n) emit('quest', q); commit(); }
export const claimable = () => { const d = daily(); return DAILY.quests.filter(q => (d.prog[q.id] ?? 0) >= q.n && !d.claimed.includes(q.id)); };
export function claim(id: string) { const d = daily(), q = DAILY.quests.find(x => x.id === id)!; if (d.claimed.includes(id) || (d.prog[id] ?? 0) < q.n) return; d.claimed.push(id); const k = eventOn('pigmento') ? 2 : 1; save().cur.piombini += q.piombini; save().cur.pigmento += q.pigmento * k; commit(); return q; }
/** Premio d'accesso: una volta al giorno reale, ciclo di 7. */
export function login(): { n: number; piombini: number } | undefined { const s = save(), d = today(); if (s.login.day === d) return; const piombini = DAILY.login[s.login.n % 7]; s.login = { day: d, n: s.login.n + 1 }; s.cur.piombini += piombini; commit(); return { n: ((s.login.n - 1) % 7) + 1, piombini }; }
