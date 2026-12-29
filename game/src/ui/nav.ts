import { $, el, icon, tap, ransom, wait } from './dom';
import { sfx } from '../core/audio';
export interface Scr { el: HTMLElement; close: () => void; onClose?: () => void }
const stack: { s: Scr; back?: () => void; solid?: boolean }[] = []; let gone = 0;
const hides = (cls: string, host?: string) => !(/\b(clr|evi|dlg(?! full))\b/.test(cls) || host);
/** Pila di schermate. Il tasto Indietro di Android passa di qui. */
export function screen(html: string, cls = '', o: { back?: boolean | (() => void); title?: string; host?: string; onClose?: () => void } = {}): Scr {
  const e = el(`<section class="scr ${cls}">${o.title ? `<div class="hd">${ransom(o.title, { cls: 'pop' })}</div>` : ''}${html}</section>`); let dead = false;
  const s: Scr = { el: e, onClose: o.onClose, close() { if (dead) return; dead = true; const i = stack.findIndex(x => x.s === s); if (i >= 0) stack.splice(i, 1); if (hides(cls, o.host)) gone = performance.now() + 240; e.classList.add('bye'); setTimeout(() => e.remove(), 230); s.onClose?.(); } };
  const back = typeof o.back === 'function' ? o.back : () => s.close();
  if (o.back) { const b = el(`<button class="back" aria-label="Back">${icon('x')}</button>`); tap(b, back, 'back'); e.append(b); }
  stack.push({ s, back: o.back ? back : undefined, solid: hides(cls, o.host) }); $(o.host ?? '#screens').append(e); return s;
}
export function sheet(host: HTMLElement, html: string, cls = ''): { el: HTMLElement; close: () => void } {
  const v = el('<div class="veil"></div>'), e = el(`<div class="sheet ${cls}">${html}</div>`), close = () => { v.remove(); e.remove(); const i = stack.findIndex(x => x.s.el === e); if (i >= 0) stack.splice(i, 1); }; tap(v, close, 'back'); host.append(v, e); stack.push({ s: { el: e, close }, back: close }); return { el: e, close };
}
export const depth = () => stack.length;
/** A page is lying over the whole street, or sliding over it: the street keeps its last picture and nobody draws it. */
export const covered = () => (performance.now() < gone || stack.some(x => x.solid)) && !$('#app').classList.contains('cine');
export const topScr = () => stack[stack.length - 1]?.s;
export function goBack(): boolean { const t = stack[stack.length - 1]; if (!t) return false; if (t.back) { sfx('back'); t.back(); } return true; }
export const closeAll = async () => { while (stack.length) stack[stack.length - 1].s.close(); await wait(0); };
