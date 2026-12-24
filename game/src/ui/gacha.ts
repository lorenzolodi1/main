import { $, $$, astrolabe, el, elIcon, esc, icon, ransom, stars, tap, toast } from './dom';
import { screen, sheet } from './nav';
import { face, Portrait } from './portrait';
import { CUR, GACHA, type Cur } from '../data/economy';
import { CHAR, ELEMENTS, ROLES } from '../data/characters';
import { banner } from '../core/clock';
import { grant, newPity, pull, pullSkin, rate5, type Grant } from '../core/gacha';
import { endless, flush, pay, save, type Skin } from '../core/save';
import { secure } from '../core/rng';
import { buzz, music, sfx } from '../core/audio';
import { RAR, look, patternDef, skinName, inkColor, auraKind } from '../art/cosmetics';
import { Stage } from '../gfx/stage';
import { loadChara } from '../chara/store';
import { pressRoom, returns, type Worn } from './pressroom';
import { aura } from '../world/roam';
import { V3 } from '../battle/film';
import { emit } from '../core/bus';

export const wallet = (...c: Cur[]) => `<div class="wal">${c.map(k => `<span>${icon(CUR[k].icon)}${endless() ? '∞' : save().cur[k].toLocaleString('en-GB')}</span>`).join('')}</div>`;
export const refreshWallet = (e: HTMLElement, ...c: Cur[]) => { const w = $('.wal', e); if (w) w.outerHTML = wallet(...c); };
const pc = (v: number, d = 1) => (v * 100).toLocaleString('en-GB', { maximumFractionDigits: d }) + '%';
const pity = () => (save().pity.evento ??= newPity());

export function openGacha(back: () => void) {
  const b = banner(), c = CHAR[b.five], E = ELEMENTS[c.el]; music('press');
  const s = screen(`<div class="gbg" style="--ec:${E.col}">${astrolabe('PRESS·LEAD·NOMEN·RETURN·')}<div class="g1"></div><div class="g2"></div></div>${wallet('piombini')}
    <div class="gname"><span class="tag red">Featured printing</span><div class="nm">${ransom(c.name, { cls: 'pop', bare: 0 })}</div><div class="tt">${elIcon(c.el)} ${esc(c.title)}</div>${stars(5)}</div>
    <div class="gq el">“${esc(c.quote)}”</div>
    <div class="g4"><small>Rate up</small><div>${b.four.map(i => `<span data-i="${i}"></span>`).join('')}</div></div>
    <div class="gend"><b class="an">${b.endsIn}</b> ${b.endsIn === 1 ? 'day left' : 'days left'}</div>
    <div class="gbot"><div class="gpit"><span></span><button class="lnk pr">Rates and guarantees</button></div><div class="gbts"><button class="btn bone p1">1 sheet <small></small></button><button class="btn red p10">10 sheets <small></small></button></div></div>`, 'gacha', { title: 'The Press', back: () => { s.close(); back(); } });
  const p = new Portrait('knee', 'gpor'); $('.gbg', s.el).append(p.cv); void p.set(b.five, { expr: 'smirk', skin: null }); $$('.g4 [data-i]', s.el).forEach(e => { e.append(face(e.dataset.i!, 128)); e.insertAdjacentHTML('beforeend', `<i>${CHAR[e.dataset.i!].name}</i>`); });
  const upd = () => { const q = pity(); $('.gpit span', s.el).innerHTML = `5★ guaranteed within <b>${GACHA.hard5 - q.five}</b>${q.guar5 ? ` · next is <b>${esc(c.name)}</b>` : ''}`; refreshWallet(s.el, 'piombini'); $('.p1 small', s.el).innerHTML = icon('sort') + GACHA.cost; $('.p10 small', s.el).innerHTML = icon('sort') + GACHA.cost * 10; };
  upd(); tap($('.pr', s.el), () => rates(s.el));
  const go = async (n: number) => {
    const S = save(), cost = GACHA.cost * n; if (!pay({ piombini: cost })) { sfx('no'); toast('Not enough Sorts. The Margin and the Gazette have more.', 'red'); return; }
    const q = pity(), res: Grant[] = []; for (let i = 0; i < n; i++) { const x = pull(q, b, secure); res.push(grant(S, x)); S.history.unshift({ b: 'evento', id: x.id, s: x.stars, t: Date.now() }); } S.history.length = Math.min(S.history.length, 200); flush(); // salvato PRIMA dell'animazione: chiudere l'app non cambia l'esito
    if (import.meta.env.DEV) { const w = new URLSearchParams(location.search).get('who'); if (w) res.splice(0, res.length, { id: w, stars: CHAR[w].stars, isNew: true, dupe: 1, bonus: '' } as unknown as Grant); }
    for (const r of res) if (CHAR[r.id]) void loadChara(r.id).catch(() => {}); await pressRoom(Stage.main, Math.max(...res.map(r => r.stars)) as 3 | 4 | 5, Stage.main.view!); await reveal(res); upd(); emit('pulled', res);
  };
  tap($('.p1', s.el), () => void go(1)); tap($('.p10', s.el), () => void go(10));
}
function rates(host: HTMLElement) {
  const b = banner(), q = pity(), G = GACHA, n5 = [b.five, ...G.standard5].map(i => CHAR[i].name), h = save().history;
  sheet(host, `<h2>Rates and guarantees</h2><p>Cost: ${G.cost} Sorts per sheet. In this edition Sorts are earned only by playing.</p>
  <table><tr><td>5★ character</td><td>${pc(G.rate5)}</td></tr><tr><td>4★ character</td><td>${pc(G.rate4)}</td></tr><tr><td>3★ materials</td><td>${pc(1 - G.rate5 - G.rate4)}</td></tr><tr><td>5★ average with guarantees</td><td>≈ 1.6%</td></tr><tr><td>4★ or higher, average with guarantees</td><td>≈ 14%</td></tr></table>
  <p><b>5★ guarantee.</b> A 5★ within ${G.hard5} sheets for certain. From sheet ${G.soft5} the chance rises by ${pc(G.step5, 0)} each time. Your next one: <b>${pc(rate5(q.five))}</b>.</p>
  <p><b>50 / 50.</b> A 5★ is ${esc(CHAR[b.five].name)} ${pc(G.featured5, 0)} of the time. If not, the following 5★ certainly is.</p><p><b>4★ guarantee.</b> At least one 4★ every ${G.hard4} sheets; ${pc(G.featured4, 0)} of the time it is one of the two featured.</p><p><b>The count carries over</b> when the printing changes.</p><p><b>Duplicates.</b> Each copy raises stats by 6%, up to 6 copies. After that: ${G.dupeMaxPiombini} Sorts and ${G.dupeCarta} Paper.</p>
  <p><b>5★ available:</b> ${n5.join(', ')}.<br><b>4★ available:</b> ${G.pool4.map(i => CHAR[i].name).join(', ')}.</p>
  <h2>History</h2><p>Sheets printed: ${q.total}</p><table>${h.length ? h.slice(0, 60).map(x => `<tr><td>${x.s === 3 ? CUR[x.id as Cur]?.name : `<b>${esc(CHAR[x.id]?.name ?? x.id)}</b>`} ${x.s}★</td><td>${new Date(x.t).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</td></tr>`).join('') : '<tr><td>No sheets yet.</td><td></td></tr>'}</table>`);
}
/** One return on the main stage: the page tears, someone stands there, a tap lets them go. True = skip the rest. */
async function stand(id: string, tier: number, html: string, w?: Worn): Promise<boolean> {
  const app = $('#app'), st = Stage.main, back = st.view!, was = st.paused; let nx: () => void = () => {}, jump: () => void = () => {}, stood = false, all = false;
  app.classList.add('cine'); const s = screen(html + '<button class="btn ink sk">Skip</button>', 'clr reveal s' + tier, { host: '#top', back: () => (stood ? nx() : jump()) }); s.el.querySelector('.back')?.remove(); s.el.append(el('<div class="flashw"></div>'));
  const R = await returns(st, id, tier, s.el, back, w), next = new Promise<void>(d => (nx = d)); jump = R.jump; s.el.addEventListener('click', () => (stood ? nx() : jump())); tap($('.sk', s.el), () => { all = true; nx(); });
  void R.landed.then(() => { stood = true; s.el.classList.add('stood'); }); await next; sfx('page'); R.end(); st.paused = was; app.classList.remove('cine'); s.close(); s.el.remove(); return all;
}
async function reveal(res: Grant[]) {
  let all = false; const show = res.filter(r => r.stars > 3 || res.length === 1);
  for (const r of show) {
    if (all && r.stars < 5) continue; const c = CHAR[r.id];
    if (!c) { await new Promise<void>(d => { const s = screen(`<div class="mat"><div style="font-size:4rem">${icon(CUR[r.id as Cur].icon)}</div><div style="font-size:1rem">${ransom(CUR[r.id as Cur].name, { cls: 'pop' })}</div><div class="an" style="font-size:.9rem">${r.bonus}</div><p>Nobody answered. The Press gave back what it had.</p></div>`, 'dark dots', { back: () => { s.close(); d(); } }); s.el.querySelector('.back')?.remove(); sfx('r3'); s.el.addEventListener('click', () => { s.close(); d(); }); }); continue; }
    if (await stand(r.id, r.stars, `<div class="rvn"><div class="nm">${ransom(c.name, { cls: 'pop', bare: 0 })}</div><div class="tt">${elIcon(c.el)} ${esc(c.title)}</div>${stars(r.stars)} ${r.isNew ? '<span class="tag gold">New</span>' : `<span class="tag">${r.dupe > 6 ? r.bonus : 'Copy ' + r.dupe + ' of 6'}</span>`}</div><div class="rvq el"><span>“${esc(c.quote)}”</span></div><div class="rvr"><span class="tag red">${ROLES[c.role].name}</span></div>`)) all = true;
  }
  if (res.length > 1) await new Promise<void>(d => {
    const s = screen(`<div class="sum">${[...res].sort((a, b) => b.stars - a.stars).map((r, i) => `<div class="sc s${r.stars}" style="--i:${i}" data-i="${r.id}">${r.stars === 3 ? `<div class="mt">${icon(CUR[r.id as Cur].icon)}</div>` : ''}<b>${esc(r.stars === 3 ? CUR[r.id as Cur].name : CHAR[r.id].name)}</b><span>${r.stars === 3 ? r.bonus : r.isNew ? 'New' : '+1 copy'}</span></div>`).join('')}</div><div class="cen"><button class="btn red ok">Continue</button></div>`, 'dark dots', { title: 'Returned tonight', back: () => { s.close(); d(); } }); s.el.querySelector('.back')?.remove();
    $$('.sc.s4,.sc.s5', s.el).forEach(e => { e.prepend(face(e.dataset.i!, 180)); e.style.setProperty('--ec', ELEMENTS[CHAR[e.dataset.i!].el].col); }); sfx('page'); tap($('.ok', s.el), () => { s.close(); d(); });
  });
}
// ------------------------------------------------ Atelier: cosmetici infiniti
let sw = 0;
export function swatch(k: Skin): string {
  const c = RAR[k.rarity].col; if (k.slot === 'costume') { const L = look(k), id = 'sw' + sw++; return `<svg viewBox="0 0 100 100"><defs>${patternDef(id, L)}</defs><path d="M32 12Q50 24 68 12L92 28 82 48 73 43V90H27V43L18 48 8 28Z" fill="url(#${id})" stroke="#120d14" stroke-width="5" stroke-linejoin="round"/><path d="M34 13Q50 34 66 13" fill="none" stroke="${L.accent}" stroke-width="6"/><path d="M27 78H73" stroke="${L.second}" stroke-width="8"/></svg>`; }
  const q = inkColor(k.seed); return k.slot === 'aura' ? `<svg viewBox="0 0 100 100"><path d="M50 6L60 38 94 30 68 52 88 82 54 66 40 96 38 62 6 62 34 44 18 14 44 34Z" fill="${q}" stroke="#120d14" stroke-width="5"/><text x="50" y="62" text-anchor="middle" font-family="Abril Fatface" font-size="28" fill="#120d14">${auraKind(k.seed)[0]}</text></svg>` : `<svg viewBox="0 0 100 100"><path d="M50 8C76 44 82 54 82 68a32 26 0 0 1-64 0C18 54 26 42 50 8Z" fill="${q}" stroke="#120d14" stroke-width="5"/><path d="M34 66c0 12 6 17 15 19" stroke="#fff" stroke-width="6" fill="none"/><path d="M4 90l18-8M80 94l16-6" stroke="${c}" stroke-width="6"/></svg>`;
}
export const skinCard = (k: Skin, i = 0, on = false) => `<button class="skc ${on ? 'on' : ''}" style="--i:${i};--rc:${RAR[k.rarity].col}" data-s="${k.id}">${swatch(k)}<b>${esc(skinName(k))}</b><small>${RAR[k.rarity].name}${k.slot === 'costume' ? ' · ' + look(k).edName : ''}</small></button>`;
export function openAtelier(back: () => void, wardrobe: () => void) {
  const b = Array.from({ length: 3 }, (_, i) => ({ id: 'demo' + i, seed: Math.floor(Math.random() * 4e9), slot: 'costume' as const, rarity: (3 - i) as 3 | 2 | 1, ed: 0.1 })), K = GACHA.skin;
  const s = screen(`<div class="abg">${astrolabe('SILK·INK·NEEDLE·THREAD·')}<div class="g2"></div></div>${wallet('pigmento')}<div class="atx"><p class="el">Every garment grows from one number: colour, pattern, wear, edition. You will almost certainly never see the same one twice.</p></div><div class="gbot"><div class="gpit"><span>Illuminated guaranteed within <b class="k"></b></span><button class="lnk pr">Rates</button></div><div class="gbts"><button class="btn bone p1">1 garment <small>${icon('drop')}${GACHA.costSkin}</small></button><button class="btn red p10">10 garments <small>${icon('drop')}${GACHA.costSkin * 10}</small></button></div><button class="btn ink wd">Wardrobe</button></div>`, 'gacha atel', { title: 'Atelier', back: () => { s.close(); back(); } });
  const p = new Portrait('full', 'gpor'); $('.abg', s.el).append(p.cv); let i = 0; const S = save(); const T = S.team; // sfilata di prova: costumi generati al momento
  const step = async () => { if (!s.el.isConnected) return; const d = b[i % 3]; (S.skins as Skin[]).push(d); try { await p.set(T[i % T.length], { skin: d.id, clip: i % 2 ? 'win' : 'calm' }); } finally { S.skins = S.skins.filter(x => x !== d); } i++; setTimeout(step, 2600); }; void step();
  const upd = () => { $('.k', s.el).textContent = String(K.hardLeg - S.skinPity); refreshWallet(s.el, 'pigmento'); }; upd();
  tap($('.pr', s.el), () => sheet(s.el, `<h2>Atelier rates</h2><p>Cost: ${GACHA.costSkin} Pigment per garment. In this edition Pigment is earned only by playing.</p><table><tr><td>Illuminated</td><td>${pc(K.leg)}</td></tr><tr><td>Epic</td><td>${pc(K.epi)}</td></tr><tr><td>Rare</td><td>${pc(K.rar)}</td></tr><tr><td>Common</td><td>${pc(1 - K.leg - K.epi - K.rar)}</td></tr></table><p>One Illuminated within ${K.hardLeg} garments for certain.</p><p>Type: garment 60%, aura 20%, ink 20%. Garments are cosmetic only and never change strength.</p>`));
  tap($('.wd', s.el), () => { s.close(); wardrobe(); });
  const go = async (n: number) => { const c = GACHA.costSkin * n; if (!pay({ pigmento: c })) { sfx('no'); toast('Not enough Pigment. Try the Gazette, a descent or the stationer.', 'red'); return; } const r = Array.from({ length: n }, () => pullSkin(S, secure)); flush(); // saved BEFORE the animation, as for people
    if (import.meta.env.DEV) { const q = new URLSearchParams(location.search); if (q.has('rar')) Object.assign(r[0], { rarity: +q.get('rar')!, slot: q.get('slot') ?? 'costume' }); }
    for (const id of S.team) void loadChara(id).catch(() => {}); await pressRoom(Stage.main, Math.max(...r.map(tierOf)) as 3 | 4 | 5, Stage.main.view!); await wearSkins(r); if (r.length > 1) await showSkins(r); upd(); }; tap($('.p1', s.el), () => void go(1)); tap($('.p10', s.el), () => void go(10));
}
/** Common and rare share the blue tell, epic is violet, illuminated is gold: same machine, same verdict as for people. */
const tierOf = (k: Skin) => (k.rarity === 3 ? 5 : k.rarity === 2 ? 4 : 3) as 3 | 4 | 5;
async function wearSkins(r: Skin[]) {
  const T = save().team, top = [...r].sort((a, b) => b.rarity - a.rarity)[0], show = r.length === 1 ? r : r.filter(k => k.rarity > 1); if (!show.length) show.push(top); let i = 0, all = false;
  for (const k of show) {
    if (all && k.rarity < 3) continue; const id = T[i++ % T.length], full = skinName(k), ink = k.slot === 'costume' ? undefined : inkColor(k.seed), what = k.slot === 'costume' ? 'Garment' : k.slot === 'aura' ? 'Aura' : 'Ink'; let c = 0;
    const w: Worn = { name: k.slot === 'costume' ? full.split(' ')[0] : k.slot === 'aura' ? auraKind(k.seed) : 'Ink', skin: k.slot === 'costume' ? k.id : undefined, col: k.rarity === 3 ? undefined : ink ?? RAR[k.rarity].col, tick: k.slot === 'costume' ? undefined : (R, _t, dt) => { if ((c += dt) < 0.09) return; c = 0; if (k.slot === 'aura') aura(R.fx, R.me.p, k.seed); else R.fx.add('splat', R.me.p.clone().add(V3((Math.random() - 0.5) * 1.8, Math.random() * 2, -0.4)), ink!, { s0: 0.1, s1: 0.7, d: 0.7, r: Math.random() * 6 }); } };
    if (await stand(id, Math.max(4, tierOf(k)), `<div class="rvn"><div class="nm" style="font-size:${Math.min(1.1, 13 / full.length).toFixed(2)}rem">${ransom(full, { cls: 'pop', bare: 0 })}</div><div class="tt">${what}, worn by ${esc(CHAR[id].name)}</div><span class="tag" style="background:${RAR[k.rarity].col};color:#120d14">${RAR[k.rarity].name}</span> ${k.slot === 'costume' ? `<span class="tag">${look(k).edName}</span>` : ''}</div><div class="rvq el"><span>Anyone in the party can wear it. It is in the Wardrobe.</span></div><div class="rvr rvs">${swatch(k)}</div>`, w)) all = true;
  }
}
function showSkins(r: Skin[]): Promise<void> { return new Promise(d => { const top = Math.max(...r.map(x => x.rarity)); sfx(top === 3 ? 'r5' : top === 2 ? 'r4' : 'r3'); buzz(top > 1 ? 'heavy' : 'medium'); const s = screen(`<div class="body"><div class="skg ${r.length === 1 ? 'one' : ''}">${[...r].sort((a, b) => b.rarity - a.rarity).map((k, i) => skinCard(k, i)).join('')}</div></div><div class="cen"><button class="btn red ok">Continue</button></div>`, 'dark dots', { title: 'Just sewn', back: () => { s.close(); d(); } }); s.el.querySelector('.back')?.remove(); tap($('.ok', s.el), () => { s.close(); d(); }); }); }
