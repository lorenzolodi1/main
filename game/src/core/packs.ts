/** Heavy assets travel inside the page as inert text blocks (production) or as plain files (dev server). */
const mem = new Map<string, Promise<Uint8Array<ArrayBuffer>>>();
export function b64(s: string): Uint8Array<ArrayBuffer> { const U = Uint8Array as unknown as { fromBase64?: (s: string) => Uint8Array<ArrayBuffer> }; if (U.fromBase64) return U.fromBase64(s); const t = atob(s), o = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) o[i] = t.charCodeAt(i); return o; }
export function pack(name: string): Promise<Uint8Array<ArrayBuffer>> {
  let p = mem.get(name); if (p) return p; const el = document.getElementById('pk:' + name);
  p = el ? Promise.resolve().then(() => { const d = b64(el.textContent!); el.remove(); return d; }) : fetch('/packs/' + name).then(async r => { if (!r.ok || /html/.test(r.headers.get('content-type') ?? '')) throw new Error('pack ' + name); return new Uint8Array(await r.arrayBuffer()); });
  mem.set(name, p); p.catch(() => mem.delete(name)); return p;
}
export async function inflate(b: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> { return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); }
