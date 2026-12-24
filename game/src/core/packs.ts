/** Heavy assets: plain files beside the page on the web, handed over by the native shell inside the app. */
const mem = new Map<string, Promise<Uint8Array<ArrayBuffer>>>();
type Shell = { postMessage(s: string): void };
export function b64(s: string): Uint8Array<ArrayBuffer> { const U = Uint8Array as unknown as { fromBase64?: (s: string) => Uint8Array<ArrayBuffer> }; if (U.fromBase64) return U.fromBase64(s); const t = atob(s), o = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) o[i] = t.charCodeAt(i); return o; }
const DIR = import.meta.env.DEV ? '/packs/' : 'packs/', shell = () => (window as unknown as { ReactNativeWebView?: Shell }).ReactNativeWebView;
// ------------------------------------------------ app: ask, receive in slices, join
const wait = new Map<string, { bits: string[]; ok: (b: Uint8Array<ArrayBuffer>) => void; no: (e: Error) => void }>();
Object.assign(window, { __errataPack: (name: string, i: number, n: number, s: string) => { const w = wait.get(name); if (!w) return; if (n < 1) { wait.delete(name); w.no(new Error('pack ' + name)); return; } w.bits[i] = s; let have = 0; for (const b of w.bits) if (b !== undefined) have++; if (have === n) { wait.delete(name); try { w.ok(b64(w.bits.join(''))); } catch (e) { w.no(e as Error); } } } });
const ask = (sh: Shell, name: string) => new Promise<Uint8Array<ArrayBuffer>>((ok, no) => { wait.set(name, { bits: [], ok, no }); sh.postMessage(JSON.stringify({ type: 'pack', data: name })); setTimeout(() => { if (wait.has(name)) { wait.delete(name); no(new Error('pack timeout ' + name)); } }, 20000); });
const get = async (name: string) => { const r = await fetch(DIR + name); if (!r.ok || /html/.test(r.headers.get('content-type') ?? '')) throw new Error('pack ' + name); return new Uint8Array(await r.arrayBuffer()); };
export function pack(name: string, keep = false): Promise<Uint8Array<ArrayBuffer>> {
  let p = mem.get(name); if (p) return p; const sh = shell(), once = () => (sh ? ask(sh, name) : get(name)); p = once().catch(() => once()); mem.set(name, p); const drop = () => { mem.delete(name); }; p.then(keep ? () => {} : drop, drop); return p;
}
export async function inflate(b: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> { return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); }
