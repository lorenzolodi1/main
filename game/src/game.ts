// Regia: titolo → prologo → Vicolo ⇄ spedizioni. Qui si decide "cosa succede dopo".
import type { Stage } from './gfx/stage';
import { BattleView, results } from './battle/view';
import { THEMES } from './world/room';
import { Hub } from './world/hub';
import { RoamUI } from './world/roamui';
import type { Spot } from './world/roam';
import { Run, type Mode } from './run';
import { EVIDENCE, NPCS, STEPS, type Line } from './data/story';
import { FIRST, TALK } from './data/talk';
import { HOME_AT, spotOf } from './ui/evidence';
import { CHAR } from './data/characters';
import { DAILY, TEST_FUNDS } from './data/economy';
import { commit, native, save, skipOpening } from './core/save';
import { login, claimable } from './core/quests';
import { newPity } from './core/gacha';
import { on } from './core/bus';
import { gameDay, today } from './core/clock';
import { rng } from './core/rng';
import { $, astrolabe, el, esc, icon, ransom, tap, loading, toast, wait, wipe } from './ui/dom';
import { depth, screen, sheet } from './ui/nav';
import { Portrait, warmStudio } from './ui/portrait';
import { scene, talk } from './ui/dialog';
import { intro } from './ui/intro';
import { openGacha, openAtelier } from './ui/gacha';
import { newsCount, openJournal, openMenu, openOptions, openRoster, openShop, openTeam } from './ui/menu';
import { music, sfx, volumes } from './core/audio';

let stage: Stage, hub: Hub | undefined, ui: RoamUI | undefined, talkN = 0;
const at = (id: string) => STEPS.findIndex(s => s.id === id), step = () => STEPS.findIndex(s => s.id === save().step), done = (id: string) => step() > at(id);
const setStep = (id: string) => { save().step = id; commit(); refresh(); };
const join = (id: string) => { const s = save(); s.chars[id] ??= { lvl: 1, dupes: 0, isNew: true }; if (s.team.length < 3 && !s.team.includes(id)) s.team.push(id); commit(); };

export async function boot(st: Stage) {
  stage = st; const q = new URLSearchParams(location.search);
  on('quest', x => toast(`${icon('quest')} ${esc(x.text)}: done`, 'gold')); on('skin', () => { stale = true; }); on('team', () => { stale = true; });
  if (import.meta.env.DEV && q.has('dev')) { const s = save(); for (const c of Object.keys(CHAR)) s.chars[c] ??= { lvl: 5, dupes: 1 }; s.team = (q.get('team') ?? 'rigo,alda,bodo').split(','); s.step = q.get('step') ?? 'free'; s.cur = { piombini: 9999, pigmento: 9999, carta: 9999, bozze: 99 }; s.tuto = ['roam']; s.login = { day: today(), n: 3 }; }
  const quick = TEST_FUNDS && !window.ReactNativeWebView && !q.has('dev') && !save().tuto.includes('again'); if (quick && skipOpening(save(), today())) commit();
  $('#boot').remove(); native('ready');
  if (q.has('intro')) await intro(+q.get('intro')!);
  if (q.get('dlg')) await scene(q.get('dlg')!);
  if (q.get('bt')) { const r = await BattleView.run(stage, { team: q.get('team')!.split(',').map(id => ({ id, lvl: 5, dupes: 0 })), foes: q.get('bt')!.split(',').map(id => ({ id, lvl: 2 })) }, THEMES[+(q.get('t') ?? 0)], 3, { boss: q.get('bt') === 'minio' }); await results(r.win, { hero: 'rigo', rows: [['sort', 'Sorts', '+12']] }); return; }
  if (!q.has('nt') && !quick) await title();
  if (!save().seen.includes('intro') && !(import.meta.env.DEV && q.has('dev'))) { await intro(); save().seen.push('intro'); commit(); }
  if (save().step === 'start') await prologue(); await toHub('Galley Alley'); if (q.get('open')) menu(q.get('open')!);
}
async function title() {
  const T = save().team, s = screen(`${astrolabe()}<div class="slab2"></div><div class="slab"></div><div class="logo">${ransom('Errata', { cls: 'pop', bare: 0 })}</div><div class="sub">There is never a body. There was never anyone.</div><div class="go">${ransom('Tap', { bare: 1 })}</div><div class="ver">${esc(window.__ERRATA_BOOT__?.build ?? 'web')} · day ${gameDay() + 1}</div>`, 'title dots', { back: false });
  const p = new Portrait('bust', 'hero'); p.cast = { x: 0.16, y: 0.1, col: '#120d14' }; s.el.querySelector('.slab')!.after(p.cv); void p.set(T[0], { expr: 'smirk' }); await new Promise<void>(r => s.el.addEventListener('click', () => r(), { once: true })); music('title'); sfx('enter'); volumes(); p.setExpr('shout'); await wait(380); p.stop(); s.close();
}
// ------------------------------------------------ prologo: si combatte entro il primo minuto
async function prologue() {
  await scene('prologo'); const T = THEMES[0]; for (;;) { const r = await BattleView.run(stage, { team: [{ id: 'rigo', lvl: 1, dupes: 0 }], foes: [{ id: 'virgola', lvl: 1 }] }, T, 5, { tuto: true, noFlee: true }); if (r.win) break; }
  await scene('alda_arriva'); join('alda');
  for (;;) { const r = await BattleView.run(stage, { team: [{ id: 'rigo', lvl: 1, dupes: 0 }, { id: 'alda', lvl: 1, dupes: 0 }], foes: [{ id: 'virgola', lvl: 1 }, { id: 'asterisco', lvl: 1 }], gloss: [{ k: 'ult', v: 60 }] }, T, 9, { tuto: true, noFlee: true }); if (r.win) break; }
  save().step = 'meet_bodo'; commit();
}
// ------------------------------------------------ Vicolo
let stale = false;
async function toHub(word = '') {
  const build = async () => {
    ui?.unmount(); stage.drop(); hub = undefined; const S = save(), P: Parameters<typeof Hub.make>[2] = [{ id: 'bodo', fig: 'bodo', x: -1.9, z: 5.2 }, { id: 'alda', fig: 'alda', x: 1.9, z: 1.6, flip: true }, { id: 'caslon', fig: 'caslon', x: -2.1, z: -5.6 }, { id: 'nerina', fig: 'npc_nerina', x: -3.1, z: 1.9 }, { id: 'tullio', fig: 'npc_tullio', x: 3.2, z: 3.2, flip: true }, { id: 'livia', fig: 'npc_livia', x: 3.2, z: 7, flip: true }, { id: 'pia', fig: 'npc_pia', x: -1, z: -1.6 }, { id: 'osvaldo', fig: 'npc_osvaldo', x: -3.3, z: -2.4 }, { id: 'gatto', fig: 'npc_gatto', x: 1.7, z: -4.3 }];
    const ex = Object.keys(S.chars).filter(c => !['rigo', 'alda', 'bodo', 'caslon'].includes(c) && c !== S.team[0]), r = rng(gameDay() * 7 + S.runs); for (const [x, z] of [[-3.3, 7.6], [2.9, -1.4]]) if (ex.length) { const c = ex.splice(Math.floor(r() * ex.length), 1)[0]; P.push({ id: c, fig: c, x, z, flip: x > 0 }); }
    const list = P.filter(p => p.id !== S.team[0] && !(p.id === 'alda' && S.team[0] === 'alda')); hub = await Hub.make(stage, S.team[0], list); stale = false; stage.set(hub); spots(list.map(l => l.id)); refresh(); music('hub'); await warmStudio();
  }; await (word ? loading(word, build) : wipe(build));
  const L = login(); if (L) await stampLogin(L); if (save().step === 'meet_bodo' && !save().tuto.includes('hub')) { save().tuto.push('hub'); commit(); toast('Drag to walk. Tap whoever you want to meet.'); }
}
const npcName = (id: string) => CHAR[id]?.name ?? NPCS.find(n => n.id === id)!.name.split(',')[0];
function spots(ids: string[]) {
  const h = hub!, S: Spot[] = []; for (const id of ids) { const a = h.npc.get(id)!; S.push({ id, label: npcName(id), icon: undefined, x: a.p.x, z: a.p.z + (id === 'nerina' ? 0 : 0), r: 1.35, h: a.h, actor: a, act: () => void meet(id) }); }
  S.push({ id: 'rotativa', label: 'The Press', icon: 'press', x: 0, z: -7.2, r: 1.5, h: 3, far: 9, act: () => gacha() }, { id: 'portale', label: 'The Margin', icon: 'gate', x: 4.0, z: -3.5, r: 1.3, h: 3.2, far: 8, act: () => void portal() }); if (done('meet_caslon')) for (const e of EVIDENCE) if (HOME_AT[e.id]) { const [x, z, t] = HOME_AT[e.id]; S.push(spotOf(h, e, x, z, t, () => {}, 1.7)); } h.spots = S;
}
function refresh() {
  if (!hub) return; const st = STEPS[step()]; for (const s of hub.spots) { s.hot = s.id === st.at; s.icon = s.id === st.at ? 'quest' : { rotativa: 'press', portale: 'gate', nerina: 'bag', tullio: 'dress', livia: 'quest' }[s.id]; }
  const n = newsCount() + claimable().length, x = el(`<div style="display:contents"><button class="goal"><small>${esc(st.chapter)}</small><b>${esc(st.goal)}</b></button><button class="mbtn" aria-label="Menu">${icon('menu')}${n ? '<i></i>' : ''}</button></div>`);
  tap($('.goal', x), () => { const t = hub?.spots.find(s => s.id === st.at); if (t) hub!.goTo(t); else openJournalR(); }); tap($('.mbtn', x), () => openMenu(menu, { gacha: done('meet_caslon') })); ui?.unmount(); ui = new RoamUI(hub, [x]); ui.mount();
}
const openJournalR = () => { openJournal(); later(); };
/** Quando si chiude l'ultima schermata il Vicolo si aggiorna (squadra, costumi, notifiche). */
function later() { const h = hub; if (!h) return; h.locked = true; const iv = setInterval(() => { if (depth()) return; clearInterval(iv); h.locked = false; if (hub === h) { if (stale) void toHub(); else refresh(); if (save().step === 'first_pull' && (save().pity.evento?.total ?? 0) > 0) void afterPull(); } }, 120); }
function menu(k: string) { ({ journal: openJournal, roster: () => openRoster(new URLSearchParams(location.search).has('ch') ? { id: new URLSearchParams(location.search).get('ch')! } : {}), team: openTeam, gacha: () => gacha(), atelier: () => atelier(), shop: openShop, options: () => openOptions(() => stage.size(true)) } as Record<string, () => void>)[k]?.(); later(); }
function gacha() { if (!done('meet_caslon')) { void small('caslon', 'Please do not touch the lever yet. The Press takes as much as it gives. Come and talk to me first.'); return; } save().pity.evento ??= newPity(); openGacha(() => music('hub')); later(); }
function atelier() { openAtelier(() => music('hub'), () => { openRoster({ id: save().team[0], tab: 'costumi' }); }); later(); }
async function small(who: string | readonly Line[], t = '', choices?: string[]) { const h = hub!; h.locked = true; h.zoomT = 0.74; const c = await talk({ bg: 'hub', lines: typeof who === 'string' ? [[who, 'neutral', t]] : who }, { world: true, choices }); h.zoomT = 1; h.locked = false; return c; }
async function afterPull() { setStep('brief'); await small('caslon', 'There. Behind you, someone has just started breathing again. Let them rest before you ask them anything. Alda wants to see you: she has found something in the Index.'); }
async function meet(id: string) {
  const S = save(), h = hub!; if (h.locked) return; h.locked = true; const full = async (sc: string) => { await scene(sc); if (!S.seen.includes(sc)) S.seen.push(sc); h.locked = false; };
  if (id === 'bodo' && S.step === 'meet_bodo') { await full('hub1'); join('bodo'); setStep('meet_caslon'); toast(`${icon('star')} Bodo joins the party`, 'gold'); sfx('r4'); return; }
  if (id === 'caslon' && S.step === 'meet_caslon') { await full('caslon1'); setStep('first_pull'); return; }
  if (id === 'alda' && S.step === 'brief') { await full('missione1'); setStep('run1'); return; }
  if (id === 'alda' && S.step === 'debrief') { await full('ritorno1'); setStep('boss'); return; }
  h.locked = false; const n = NPCS.find(x => x.id === id), t = TALK[id] ?? { say: [CHAR[id].quote], chat: [] }, early = S.step === 'meet_bodo' || (id === 'caslon' && !done('meet_caslon'));
  let L: readonly Line[] = [[id, 'neutral', early && FIRST[id] ? FIRST[id] : t.say[talkN++ % t.say.length]]]; if (!early && S.team[0] === 'rigo') { const i = t.chat.findIndex((_, i) => !S.seen.includes(`c_${id}${i}`)); if (i >= 0) { L = t.chat[i]; S.seen.push(`c_${id}${i}`); commit(); } }
  const role = n?.role, c = await small(L, undefined, role ? [role === 'shop' ? 'Show me' : role === 'atelier' ? 'Enter the Atelier' : 'Read the Gazette', 'Leave'] : undefined);
  if (c === 0) { if (role === 'shop') menu('shop'); else if (role === 'atelier') atelier(); else openJournalR(); }
}
// ------------------------------------------------ partenze
async function portal() {
  const S = save(); if (!done('brief')) { void small(done('meet_bodo') ? 'alda' : 'bodo', 'Not through there, not yet. People used to go down without telling anyone, and we never saw them again. Hear us out first, and then we will go together.'); return; }
  const h = hub!; if (h.locked) return; h.locked = true; const lv = Math.round(S.team.reduce((a, t) => a + S.chars[t].lvl, 0) / S.team.length), boss = S.step === 'boss', first = S.step === 'run1', m = await new Promise<Mode | undefined>(r => {
    const s = sheet($('#top'), `<h2>The Margin</h2><p>Party: <b>${S.team.map(t => esc(CHAR[t].name)).join(', ')}</b>, average level <b>${lv}</b>.</p>${first ? '<button class="btn red" data-m="run1">First descent · 4 rooms</button>' : `${boss || done('boss') ? `<p>${boss ? 'Minio waits at the bottom. Recommended: <b>level 5</b> or higher, with the right Glosses.' : 'Minio is back in his chair. Gilded names do not come off easily.'}</p><button class="btn red" data-m="boss">The Struck District · Minio</button><div style="height:.24rem"></div>` : ''}<button class="btn ${boss ? 'bone' : 'red'}" data-m="free">Open descent · 6 rooms</button>`}<div style="height:.24rem"></div><button class="btn ink" data-m="team">Change party</button>`); let ok = false; const fin = (x?: Mode) => { if (!ok) { ok = true; s.close(); r(x); } };
    s.el.querySelectorAll<HTMLElement>('[data-m]').forEach(b => tap(b, () => { if (b.dataset.m === 'team') { fin(); menu('team'); } else fin(b.dataset.m as Mode); })); const iv = setInterval(() => { if (!s.el.isConnected) { clearInterval(iv); fin(); } }, 150);
  });
  if (!m) { if (!depth()) h.locked = false; return; } ui?.unmount(); hub = undefined; const res = await new Run(stage, m).go();
  if (res === 'win' && m === 'run1' && S.step === 'run1') S.step = 'debrief'; if (res === 'win' && m === 'boss' && S.step === 'boss') S.step = 'free'; commit(); await toHub('Galley Alley'); if (res === 'lose') void small('bodo', 'Easy, you are home. I carried you up. Get some rest, use your Drafts to grow stronger, and we will try again when you can stand.');
}
async function stampLogin(L: { n: number; piombini: number }) { sfx('r4'); const s = screen(`<div class="veil" style="z-index:0"></div><div class="lgn"><div class="lh">${ransom('Signed copy', { cls: 'pop', bare: 0 })}</div><p class="el">Day ${L.n} of 7. Tomorrow: ${DAILY.login[L.n % 7]} Sorts.</p><div class="week">${DAILY.login.map((v, i) => `<div class="${i < L.n ? 'on' : ''} ${i === L.n - 1 ? 'now' : ''}"><small>${i + 1}</small>${icon('sort')}<b>${v}</b></div>`).join('')}</div><button class="btn red">Take ${icon('sort')} ${L.piombini}</button></div>`, 'dlg', { back: () => r0?.() }); s.el.querySelector('.back')?.remove(); let r0: (() => void) | undefined; await new Promise<void>(r => { r0 = r; tap($('.btn', s.el), () => r(), 'coin'); }); s.close(); await wait(200); }
