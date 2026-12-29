import { $, astrolabe, el, esc, icon, ransom, tap, wait } from './dom';
import { screen, sheet } from './nav';
import { Portrait } from './portrait';
import { SCENES, NPCS, type Line, type Scene } from '../data/story';
import { CHAR } from '../data/characters';
import { sfx } from '../core/audio';
import { inkColor } from '../art/cosmetics';
import { save } from '../core/save';
const EXTRA: Record<string, string> = { minio: 'Minio' };
export const nameOf = (id: string) => CHAR[id]?.name ?? EXTRA[id] ?? NPCS.find(n => n.id === id)?.name.split(',')[0] ?? id;
const figOf = (id: string) => NPCS.find(n => n.id === id)?.fig ?? id;
export interface DlgOpt { choices?: string[]; world?: boolean }
/** Dialogo a schermo intero. Ritorna l'indice della scelta finale (o -1). */
export async function talk(sc: Pick<Scene, 'lines' | 'bg'> & { title?: string }, o: DlgOpt = {}): Promise<number> {
  const s = screen(`${o.world ? '<div class="veil" style="z-index:0;background:linear-gradient(transparent 20%,#120d14d0 75%)"></div>' : `<div class="bg ${sc.bg}">${astrolabe()}</div>`}
    ${sc.title ? `<div class="ttl">${ransom(sc.title, { cls: 'pop', bare: 0 })}</div>` : ''}<div class="who L none"></div><div class="who R none"></div>
    <div class="box"><div class="s1"></div><div class="s2"></div><div class="s3"></div><div class="nm"></div><div class="tx"></div><i class="nx"></i></div>
    <div class="opt"><button class="btn ink log">Log</button><button class="btn red skip">Skip</button></div>`, o.world ? 'dlg' : 'dlg full', { back: () => { skip = true; adv?.(); } });
  s.el.querySelector('.back')?.remove();
  const L = $('.who.L', s.el), R = $('.who.R', s.el), pl = new Portrait(), pr = new Portrait(); for (const [h, p] of [[L, pl], [R, pr]] as const) { p.cv.style.cssText = 'width:100%;height:100%'; h.append(p.cv); }
  const nm = $('.nm', s.el), tx = $('.tx', s.el), nx = $('.nx', s.el); let skip = false, adv: (() => void) | undefined, idL = '', idR = ''; const seen: Line[] = [];
  if (!sc.lines.length) { s.close(); return -1; } if (sc.lines.length < 2) $('.opt', s.el).remove();
  const left = sc.lines.find(l => l[0] === 'rigo') ? 'rigo' : sc.lines.find(l => l[0])?.[0] ?? '';
  s.el.addEventListener('click', () => adv?.()); tap(s.el.querySelector('.skip'), () => { skip = true; adv?.(); });
  tap(s.el.querySelector('.log'), () => { const sh = sheet(s.el, `<h2>So far</h2>${seen.map(l => `<p><b>${esc(l[0] ? nameOf(l[0]) : '')}</b> ${esc(l[2])}</p>`).join('')}`); sh.el.scrollTop = 1e6; });
  for (const l of sc.lines) {
    if (skip) break; seen.push(l); const [who, ex, text] = l;
    if (who) {
      const isL = who === left; if (isL) { if (idL !== who) { idL = who; void pl.set(figOf(who), { expr: ex, flip: false }); } pl.setExpr(ex); } else { if (idR !== who) { idR = who; R.classList.add('none'); void pr.set(figOf(who), { expr: ex, flip: true }); await wait(60); } pr.setExpr(ex); }
      L.classList.toggle('none', !idL); R.classList.toggle('none', !idR); L.classList.toggle('off', !isL); R.classList.toggle('off', isL); pl.dark = !isL; pr.dark = isL; (isL ? L : R).style.zIndex = '3'; (isL ? R : L).style.zIndex = '2'; nm.innerHTML = ransom(nameOf(who), { cls: 'pop', bare: 0 });
    } else { L.classList.add('off'); R.classList.add('off'); pl.dark = pr.dark = true; nm.innerHTML = ''; }
    tx.className = 'tx' + (!who ? ' narr' : ex === 'shout' ? ' shout' : ''); tx.innerHTML = [...text].map(c => `<span>${esc(c)}</span>`).join(''); nx.classList.remove('on');
    if (ex === 'shout') { s.el.animate([{ transform: 'translate(.0rem,0)' }, { transform: 'translate(.14rem,-.1rem)' }, { transform: 'translate(-.12rem,.08rem)' }, { transform: 'none' }], { duration: 220 }); sfx('hit'); }
    const spk = who ? (who === left ? pl : pr) : undefined; (who === left ? pr : pl).talk(false); spk?.talk(true); const sp = [...tx.children]; let i = 0, done = false; adv = () => { done = true; };
    while (i < sp.length && !done) { const c = text[i]; for (let k = 0; k < 1; k++) sp[i++]?.classList.add('on'); if (i % 3 === 0) sfx('type'); await wait('.!?…'.includes(c) && i < sp.length ? 190 : c === ',' || c === ':' ? 90 : 17); }
    spk?.talk(false); sp.forEach(e => e.classList.add('on')); nx.classList.add('on');
    if (o.choices && l === sc.lines[sc.lines.length - 1]) break;
    if (!skip) { await new Promise<void>(r => { adv = () => { sfx('tap'); r(); }; }); }
  }
  adv = undefined; let ch = -1;
  if (o.choices) { nx.classList.remove('on'); ch = await new Promise<number>(r => { const c = el(`<div class="choices">${o.choices!.map((t, i) => `<button class="btn ${i ? 'ink' : 'red'}">${esc(t)}</button>`).join('')}</div>`); [...c.children].forEach((b, i) => tap(b, () => r(i))); s.el.append(c); }); }
  pl.stop(); pr.stop(); s.close(); await wait(120); return ch;
}
export const scene = (id: string) => talk(SCENES[id]);
export const auraCol = (id: string) => { const k = save().chars[id]?.ink; const s = k && save().skins.find(x => x.id === k); return s ? inkColor(s.seed) : undefined; };
export { icon };
