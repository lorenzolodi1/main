type H = (d?: any) => void; const m = new Map<string, Set<H>>();
export const on = (e: string, f: H) => { (m.get(e) ?? m.set(e, new Set()).get(e)!).add(f); return () => m.get(e)?.delete(f); };
export const emit = (e: string, d?: unknown) => m.get(e)?.forEach(f => f(d));
