/** RNG deterministico (mulberry32): costumi, stanze e test sono riproducibili dal seme. */
export type Rng = () => number;
export function rng(seed: number): Rng { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const pick = <T>(r: Rng, a: readonly T[]): T => a[Math.floor(r() * a.length)];
export const int = (r: Rng, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
/** Estrazioni della Rotativa: entropia di sistema, non prevedibile. */
export const secure: Rng = () => { const u = new Uint32Array(1); crypto.getRandomValues(u); return u[0] / 4294967296; };
