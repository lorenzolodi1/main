import { RELEASES, type Release } from '../data/story';
import { GACHA } from '../data/economy';
import { save } from './save';
const DAY = 864e5;
/** Giorno locale con cambio alle 04:00, come nei live service. */
const dayNo = (t: number) => { const d = new Date(t - 4 * 36e5); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY); };
/** L'orologio non torna indietro: se la data del telefono arretra, resta fermo all'ultimo istante visto. */
export function now(): number { const s = save(), t = Date.now(); if (t > s.lastSeen) s.lastSeen = t; return s.lastSeen; }
export const today = () => dayNo(now());
export const gameDay = () => Math.max(0, today() - dayNo(save().created));
export const released = (): Release[] => RELEASES.filter(r => r.day <= gameDay());
export const nextRelease = (): Release | undefined => RELEASES.find(r => r.day > gameDay());
export const activeEvents = (): Release[] => RELEASES.filter(r => r.kind === 'evento' && r.day <= gameDay() && gameDay() < r.day + (r.len ?? 1));
export const eventOn = (e: Release['ev']) => activeEvents().some(r => r.ev === e);
export function banner(day = gameDay()) {
  const i = Math.floor(day / GACHA.bannerDays), f5 = GACHA.schedule[i % GACHA.schedule.length];
  const n = GACHA.pool4.length, f4 = [GACHA.pool4[(i * 2) % n], GACHA.pool4[(i * 2 + 1) % n]];
  return { id: 'evento', index: i, five: f5, four: f4, endsIn: (i + 1) * GACHA.bannerDays - day };
}
export function msToReset(): number { const t = now(), d = new Date(t); d.setHours(4, 0, 0, 0); if (d.getTime() <= t) d.setDate(d.getDate() + 1); return d.getTime() - t; }
