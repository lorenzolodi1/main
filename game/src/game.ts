// Regia: titolo → prologo → Vicolo ⇄ spedizioni. Qui si decide "cosa succede dopo".
import type { Stage } from './gfx/stage';
import { BattleView, results } from './battle/view';
import { THEMES } from './world/room';
import { Hub } from './world/hub';
import { RoamUI } from './world/roamui';
import type { Spot } from './world/roam';
import { Run, type Mode } from './run';
import { NPCS, STEPS } from './data/story';
import { CHAR } from './data/characters';
import { DAILY } from './data/economy';
import { commit, native, save } from './core/save';
import { login, claimable } from './core/quests';
import { newPity } from './core/gacha';
import { on } from './core/bus';
import { gameDay, today } from './core/clock';
import { rng } from './core/rng';
import { $, astrolabe, el, esc, icon, ransom, tap, toast, wait, wipe } from './ui/dom';
import { depth, screen, sheet } from './ui/nav';
import { Portrait } from './ui/portrait';
import { scene, talk } from './ui/dialog';
import { openGacha, openAtelier } from './ui/gacha';
import { newsCount, openJournal, openMenu, openOptions, openRoster, openShop, openTeam } from './ui/menu';
import { music, sfx, volumes } from './core/audio';

let stage: Stage, hub: Hub | undefined, ui: RoamUI | undefined, talkN = 0;
const at = (id: string) => STEPS.findIndex(s => s.id === id), step = () => STEPS.findIndex(s => s.id === save().step), done = (id: string) => step() > at(id);
const setStep = (id: string) => { save().step = id; commit(); refresh(); };
const join = (id: string) => { const s = save(); s.chars[id] ??= { lvl: 1, dupes: 0, isNew: true }; if (s.team.length < 3 && !s.team.includes(id)) s.team.push(id); commit(); };

export async function boot(st: Stage) {
  stage = st; const q = new URLSearchParams(location.search);
  on('quest', x => toast(`${icon('quest')} ${esc(x.text)}: fatto`, 'gold')); on('skin', () => { stale = true; }); on('team', () => { stale = true; });
  if (import.meta.env.DEV && q.has('dev')) { const s = save(); for (const c of Object.keys(CHAR)) s.chars[c] ??= { lvl: 5, dupes: 1 }; s.team = (q.get('team') ?? 'rigo,alda,bodo').split(','); s.step = q.get('step') ?? 'free'; s.cur = { piombini: 9999, pigmento: 9999, carta: 9999, bozze: 99 }; s.tuto = ['roam']; s.login = { day: today(), n: 3 }; }
  $('#boot').remove(); native('ready');
  if (q.get('dlg')) await scene(q.get('dlg')!);
  if (q.get('bt')) { const r = await BattleView.run(stage, { team: q.get('team')!.split(',').map(id => ({ id, lvl: 5, dupes: 0 })), foes: q.get('bt')!.split(',').map(id => ({ id, lvl: 2 })) }, THEMES[+(q.get('t') ?? 0)], 3, { boss: q.get('bt') === 'minio' }); await results(r.win, { hero: 'rigo', rows: [['sort', 'Piombini', '+12']] }); return; }
  if (!q.has('nt')) await title();
  if (save().step === 'start') await prologue(); await toHub('Il Vicolo'); if (q.get('open')) menu(q.get('open')!);
}
async function title() {
  const T = save().team, s = screen(`${astrolabe()}<div class="slab2"></div><div class="slab"></div><div class="logo">${ransom('Errata', { cls: 'pop', bare: 0 })}</div><div class="sub">Chi non ha un nome, se lo scrive.</div><div class="go">${ransom('Tocca', { bare: 1 })}</div><div class="ver">${esc(window.__ERRATA_BOOT__?.build ?? 'web')} · giorno ${gameDay() + 1}</div>`, 'title dots', { back: false });
  const p = new Portrait('bust', 'hero'); s.el.querySelector('.slab')!.after(p.cv); void p.set(T[0], { expr: 'smirk' }); await new Promise<void>(r => s.el.addEventListener('click', () => r(), { once: true })); music('title'); sfx('enter'); volumes(); p.setExpr('shout'); await wait(380); p.stop(); s.close();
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
  await wipe(async () => {
    ui?.unmount(); const S = save(), P: Parameters<typeof Hub.make>[2] = [{ id: 'bodo', fig: 'bodo', x: -1.9, z: 5.2, h: 2.05 }, { id: 'alda', fig: 'alda', x: 1.9, z: 1.6, flip: true }, { id: 'caslon', fig: 'caslon', x: -2.1, z: -5.6 }, { id: 'nerina', fig: 'npc_nerina', x: -3.1, z: 1.9 }, { id: 'tullio', fig: 'npc_tullio', x: 3.2, z: 3.2, flip: true }, { id: 'livia', fig: 'npc_livia', x: 3.2, z: 7, flip: true }, { id: 'pia', fig: 'npc_pia', x: -1, z: -1.6, h: 1.4 }, { id: 'osvaldo', fig: 'npc_osvaldo', x: -3.3, z: -2.4 }, { id: 'gatto', fig: 'npc_gatto', x: 1.7, z: -4.3, h: 0.85, base: 'mob' }];
    const ex = Object.keys(S.chars).filter(c => !['rigo', 'alda', 'bodo', 'caslon'].includes(c) && c !== S.team[0]), r = rng(gameDay() * 7 + S.runs); for (const [x, z] of [[-3.3, 7.6], [2.9, -1.4]]) if (ex.length) { const c = ex.splice(Math.floor(r() * ex.length), 1)[0]; P.push({ id: c, fig: c, x, z, h: CHAR[c].age < 14 ? 1.5 : 1.95, flip: x > 0 }); }
    const list = P.filter(p => p.id !== S.team[0] && !(p.id === 'alda' && S.team[0] === 'alda')); hub = await Hub.make(stage, S.team[0], list); stale = false; stage.set(hub); spots(list.map(l => l.id)); refresh(); music('hub');
  }, word);
  const L = login(); if (L) await stampLogin(L); if (save().step === 'meet_bodo' && !save().tuto.includes('hub')) { save().tuto.push('hub'); commit(); toast('Trascina per camminare, tocca chi vuoi incontrare'); }
}
const npcName = (id: string) => CHAR[id]?.name ?? NPCS.find(n => n.id === id)!.name.split(',')[0];
function spots(ids: string[]) {
  const h = hub!, S: Spot[] = []; for (const id of ids) { const a = h.npc.get(id)!; S.push({ id, label: npcName(id), icon: undefined, x: a.p.x, z: a.p.z + (id === 'nerina' ? 0 : 0), r: 1.35, h: a.h, actor: a, act: () => void meet(id) }); }
  S.push({ id: 'rotativa', label: 'Rotativa', icon: 'press', x: 0, z: -7.2, r: 1.5, h: 3, far: 9, act: () => gacha() }, { id: 'portale', label: 'Margine', icon: 'gate', x: 4.0, z: -3.5, r: 1.3, h: 3.2, far: 8, act: () => void portal() }); h.spots = S;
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
function gacha() { if (!done('meet_caslon')) { void small('caslon', 'Non toccare. Prima si chiede il permesso. Poi si paga. Poi, forse, si tocca.'); return; } save().pity.evento ??= newPity(); openGacha(() => music('hub')); later(); }
function atelier() { openAtelier(() => music('hub'), () => { openRoster({ id: save().team[0], tab: 'costumi' }); }); later(); }
async function small(who: string, t: string, choices?: string[]) { const h = hub!; h.locked = true; h.zoomT = 0.74; const c = await talk({ bg: 'hub', lines: [[who, 'neutral', t]] }, { world: true, choices }); h.zoomT = 1; h.locked = false; return c; }
async function afterPull() { setStep('brief'); await small('caslon', 'Visto? Qualcuno, da qualche parte, ha appena ripreso fiato. Ora vai da Alda: ha un piano, e di solito i suoi piani funzionano. È irritante.'); }
async function meet(id: string) {
  const S = save(), h = hub!; if (h.locked) return; h.locked = true; const full = async (sc: string) => { await scene(sc); if (!S.seen.includes(sc)) S.seen.push(sc); h.locked = false; };
  if (id === 'bodo' && S.step === 'meet_bodo') { await full('hub1'); join('bodo'); setStep('meet_caslon'); toast(`${icon('star')} Bodo si unisce alla squadra`, 'gold'); sfx('r4'); return; }
  if (id === 'caslon' && S.step === 'meet_caslon') { await full('caslon1'); setStep('first_pull'); return; }
  if (id === 'alda' && S.step === 'brief') { await full('missione1'); setStep('run1'); return; }
  if (id === 'alda' && S.step === 'debrief') { await full('ritorno1'); setStep('boss'); return; }
  h.locked = false; const n = NPCS.find(x => x.id === id), T: Record<string, string[]> = { bodo: ['Ho messo su la zuppa. Se torni tardi la trovi fredda, ma la trovi.', 'Quando bussano piano, apro. Quando bussano forte, apro io.'], alda: ['Oggi ho letto sei pagine dell\'Indice. Qui dovrei sentirmi stanca.', 'Se vedi una Virgola da sola, fermati. Dopo c\'è sempre qualcosa.'], caslon: ['Il nero non è un colore. È una decisione.', 'I Punti Firma sono di tutti. Chi li spreca paga il caffè.'] };
  const L = n?.talk ?? T[id] ?? [CHAR[id].quote], line = L[talkN++ % L.length], role = n?.role, c = await small(id, line, role ? [role === 'shop' ? 'Vediamo cosa vendi' : role === 'atelier' ? 'Entra nell\'Atelier' : 'Leggi il Giornale', 'Ci vediamo'] : undefined);
  if (c === 0) { if (role === 'shop') menu('shop'); else if (role === 'atelier') atelier(); else openJournalR(); }
}
// ------------------------------------------------ partenze
async function portal() {
  const S = save(); if (!done('brief')) { void small(done('meet_bodo') ? 'alda' : 'bodo', 'Il Margine non è una passeggiata. Prima finiamo di parlare.'); return; }
  const h = hub!; if (h.locked) return; h.locked = true; const lv = Math.round(S.team.reduce((a, t) => a + S.chars[t].lvl, 0) / S.team.length), boss = S.step === 'boss', first = S.step === 'run1', m = await new Promise<Mode | undefined>(r => {
    const s = sheet($('#top'), `<h2>Il Margine</h2><p>Squadra: <b>${S.team.map(t => esc(CHAR[t].name)).join(', ')}</b>, livello medio <b>${lv}</b>.</p>${first ? '<button class="btn red" data-m="run1">Prima spedizione · 4 stanze</button>' : `${boss || done('boss') ? `<p>${boss ? 'Minio ti aspetta in fondo. Consigliato: <b>livello 5</b> o più, con le Glosse giuste.' : 'Minio è tornato al suo posto. I nomi d\'oro si cancellano a fatica.'}</p><button class="btn red" data-m="boss">Distretto Cancellato · Minio</button><div style="height:.24rem"></div>` : ''}<button class="btn ${boss ? 'bone' : 'red'}" data-m="free">Spedizione libera · 6 stanze</button>`}<div style="height:.24rem"></div><button class="btn ink" data-m="team">Cambia squadra</button>`); let ok = false; const fin = (x?: Mode) => { if (!ok) { ok = true; s.close(); r(x); } };
    s.el.querySelectorAll<HTMLElement>('[data-m]').forEach(b => tap(b, () => { if (b.dataset.m === 'team') { fin(); menu('team'); } else fin(b.dataset.m as Mode); })); const iv = setInterval(() => { if (!s.el.isConnected) { clearInterval(iv); fin(); } }, 150);
  });
  if (!m) { if (!depth()) h.locked = false; return; } ui?.unmount(); hub = undefined; const res = await new Run(stage, m).go();
  if (res === 'win' && m === 'run1' && S.step === 'run1') S.step = 'debrief'; if (res === 'win' && m === 'boss' && S.step === 'boss') S.step = 'free'; commit(); await toHub('Il Vicolo'); if (res === 'lose') void small('bodo', 'Respira. Siete tutti qui, questo conta. Con qualche Bozza salite di livello, poi si riprova.');
}
async function stampLogin(L: { n: number; piombini: number }) { sfx('r4'); const s = screen(`<div class="veil" style="z-index:0"></div><div class="lgn"><div class="lh">${ransom('Copia firmata', { cls: 'pop', bare: 0 })}</div><p class="el">Giorno ${L.n} di 7. Domani: ${DAILY.login[L.n % 7]} Piombini.</p><div class="week">${DAILY.login.map((v, i) => `<div class="${i < L.n ? 'on' : ''} ${i === L.n - 1 ? 'now' : ''}"><small>${i + 1}</small>${icon('sort')}<b>${v}</b></div>`).join('')}</div><button class="btn red">Ritira ${icon('sort')} ${L.piombini}</button></div>`, 'dlg', { back: () => r0?.() }); s.el.querySelector('.back')?.remove(); let r0: (() => void) | undefined; await new Promise<void>(r => { r0 = r; tap($('.btn', s.el), () => r(), 'coin'); }); s.close(); await wait(200); }
