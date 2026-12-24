// Una spedizione nel Margine: catena di stanze generate, scelte ai cancelli, Glosse, vita persistente.
import * as THREE from 'three';
import type { Stage } from './gfx/stage';
import { Kit } from './gfx/toon';
import { Room, THEMES, type Foe, type RoomKind } from './world/room';
import { RoamUI } from './world/roamui';
import { BattleView, results } from './battle/view';
import { GLOSSES, type Gloss } from './data/story';
import { REWARD, CUR, type Cur } from './data/economy';
import { commit, save } from './core/save';
import { eventOn } from './core/clock';
import { track } from './core/quests';
import { pick, rng, type Rng } from './core/rng';
import { $, $$, astrolabe, el, esc, icon, ransom, tap, toast, wait, wipe } from './ui/dom';
import { screen } from './ui/nav';
import { face } from './ui/portrait';
import { scene, talk } from './ui/dialog';
import { buzz, music, sfx } from './core/audio';

export type Mode = 'run1' | 'free' | 'boss';
const KIND: Record<RoomKind | 'exit', { name: string; icon: string; col: string }> = { fight: { name: 'Scontro', icon: 'sword', col: '#e5342b' }, elite: { name: 'Élite', icon: 'skull', col: '#8a3fc4' }, boss: { name: 'Minio', icon: 'crown', col: '#e3b04b' }, event: { name: 'Incontro', icon: 'talk', col: '#3b66e8' }, shop: { name: 'Bancarella', icon: 'bag', col: '#219c84' }, rest: { name: 'Riposo', icon: 'heart', col: '#7fd0c0' }, exit: { name: 'Torna al Vicolo', icon: 'gate', col: '#f4ead6' } };
interface Ev0 { who: string; fig: string; text: string; ch: [string, string][] }
/** Incontri: piccole storie con una scelta. L'effetto è una chiave letta da `resolve`. */
const EVENTS: Ev0[] = [
  { who: 'pia', fig: 'npc_pia', text: 'Shh! Sto cercando una parola che mi è caduta qui. Comincia per "m" e finisce con qualcuno che ti abbraccia. Mi aiuti?', ch: [['Cerca con lei', 'gloss'], ['Dalle una moneta', 'pay200:gloss2'], ['Riportala a casa', 'heal25']] },
  { who: 'osvaldo', fig: 'npc_osvaldo', text: 'C\'è un baule, là sotto. L\'ho sentito bussare. Trent\'anni di servizio mi dicono di non aprirlo. Trent\'anni di noia mi dicono il contrario.', ch: [['Aprilo', 'risk'], ['Ascolta il vecchio', 'carta150']] },
  { who: 'gatto', fig: 'npc_gatto', text: 'Il gatto è seduto su un foglio. Sul foglio c\'è scritto il tuo nome, due volte. Una è barrata.', ch: [['Prendi il foglio', 'hurt15:gloss2'], ['Siediti accanto', 'heal30']] },
  { who: 'livia', fig: 'npc_livia', text: 'Ho trovato un registro di prima del Vuoto. Posso leggerti una pagina, ma le pagine vecchie si prendono sempre qualcosa.', ch: [['Leggi', 'hurt20:gloss3'], ['Vendilo a Nerina', 'carta300'], ['Rimettilo a posto', 'energia']] },
];
export class Run {
  hp: Record<string, number> = {}; gloss: Gloss[] = []; i = 0; room!: Room; ui!: RoamUI; loot: Record<Cur, number> = { piombini: 0, pigmento: 0, carta: 0, bozze: 0 }; seed: number; r: Rng; path: RoomKind[] = []; private end?: (r: 'win' | 'lose' | 'quit') => void; private stats = { dmg: 0, wins: 0 }; private busy = false; private theme: number;
  readonly len: number; readonly team: string[]; readonly lvl: number;
  constructor(private stage: Stage, private mode: Mode) { this.seed = Math.floor(Math.random() * 1e9); this.r = rng(this.seed); this.team = save().team.slice(0, 3); for (const t of this.team) this.hp[t] = 1; this.len = mode === 'run1' ? 4 : mode === 'boss' ? 4 : 6; const L = this.team.map(t => save().chars[t].lvl); this.lvl = L.reduce((a, b) => a + b, 0) / L.length; this.theme = mode === 'run1' ? 0 : mode === 'boss' ? 3 : save().runs % 3; }
  private foeLvl() { return this.mode === 'run1' ? 1 + Math.floor(this.i / 2) : this.mode === 'boss' ? Math.min(6, Math.max(3, Math.round(this.lvl))) : Math.max(1, Math.round(this.lvl * 0.88 + this.i * 0.45)); }
  async go(): Promise<'win' | 'lose' | 'quit'> {
    const done = new Promise<'win' | 'lose' | 'quit'>(r => (this.end = r)); await this.enter('fight'); const res = await done; this.ui.unmount(); save().runs++; const d2 = eventOn('doppio');
    if (res === 'win') { const first = this.mode === 'run1' ? REWARD.runFirst : REWARD.runClear; this.give({ piombini: first, pigmento: 40 }); track('run'); save().best = Math.max(save().best, Math.round(this.lvl)); }
    commit(); const rows: [string, string, string][] = (Object.keys(this.loot) as Cur[]).filter(k => this.loot[k]).map(k => [CUR[k].icon, CUR[k].name + (k === 'piombini' && d2 ? ' (evento ×2)' : ''), '+' + this.loot[k]]); rows.push(['sword', 'Danni inflitti', this.stats.dmg.toLocaleString('it-IT')]);
    if (res !== 'quit' || rows.length > 1) { sfx(res === 'win' ? 'win' : 'lose'); await results(res === 'win', { hero: this.team[0], title: res === 'win' ? 'Pagina salvata' : res === 'quit' ? 'Ritirata' : 'Cancellati', rows, buttons: ['Torna al Vicolo'] }); } return res;
  }
  give(o: Partial<Record<Cur, number>>, quiet = true) { for (const k in o) { const c = k as Cur, v = (o[c] ?? 0) * (c === 'piombini' && eventOn('doppio') ? 2 : c === 'pigmento' && eventOn('pigmento') ? 2 : 1); this.loot[c] += v; save().cur[c] += v; if (!quiet && v) toast(`${icon(CUR[c].icon)} ${CUR[c].name} +${v}`, 'gold'); } commit(); }
  // ------------------------------------------------ stanze
  private async enter(kind: RoomKind) {
    await wipe(async () => {
      this.ui?.unmount(); this.path[this.i] = kind; const th = THEMES[(this.theme + (this.i >= 3 && this.mode === 'free' ? 1 : 0)) % 4], sd = this.seed + this.i * 977, room = this.room = await Room.make(this.stage, this.team[0], sd, kind, th); music('margine'); const R = rng(sd + 5);
      if (kind === 'fight' || kind === 'elite') { const G = this.groups(kind, R); for (const g of G) { const [x, z] = room.spawnPoint(R); await room.addFoe(g, x, z, g.some(k => k === 'capolettera' || k === 'legame')); } const [x, z] = room.spawnPoint(R); this.chest(room, x, z); }
      else if (kind === 'boss') await room.addFoe(['minio'], 0, -5.4, true);
      else { const [x, z] = room.near(room.gates[1].x, room.end + 4.2); if (kind === 'event') { const e = pick(R, EVENTS), a = await room.addActor(e.fig, x, z, e.who === 'gatto' ? 0.9 : e.who === 'pia' ? 1.4 : 1.9); const sp = { id: 'ev', label: 'Ascolta', icon: 'talk', x, z, r: 1.3, h: a.h, actor: a, hot: true, act: () => void this.event(e, sp) }; room.spots.push(sp); room.solid.push({ x, z, r: 0.4 }); } else this.prop(room, kind, x, z); }
      if (kind !== 'fight' && kind !== 'elite' && kind !== 'boss') this.open(); else this.shut(room);
      room.onTouch = (f, a) => void this.fight(f, a); this.stage.set(room); this.hud();
    }, this.i === 0 ? (this.mode === 'boss' ? 'Distretto Cancellato' : 'Nel Margine') : KIND[kind].name);
    if (this.i === 0 && !save().tuto.includes('roam')) { save().tuto.push('roam'); commit(); await wait(300); this.tip('Trascina per muoverti. Uno swipe veloce è uno scatto: se colpisci un Refuso scattando, attacchi per primo.'); }
  }
  private tip(t: string) { const e = el(`<div style="position:absolute;left:.5rem;right:.5rem;bottom:calc(var(--sb) + 2.2rem);pointer-events:none;z-index:6"><div class="row" style="font-size:.46rem">${esc(t)}</div></div>`); this.ui.el.append(e); setTimeout(() => e.remove(), 7000); }
  private groups(k: RoomKind, r: Rng): string[][] {
    const n = ['virgola', 'asterisco', 'parentesi', 'barrato']; if (this.mode === 'run1') return this.i === 0 ? [['virgola', 'virgola'], ['asterisco', 'virgola']] : k === 'elite' ? [['capolettera', 'virgola']] : [['parentesi', 'asterisco'], ['barrato', 'virgola']];
    if (k === 'elite') return [[pick(r, ['capolettera', 'legame']), pick(r, n), ...(this.i > 3 ? [pick(r, n)] : [])]]; return Array.from({ length: 2 }, () => Array.from({ length: Math.min(4, 2 + (r() < 0.35 + this.i * 0.09 ? 1 : 0) + (this.i > 3 && r() < 0.25 ? 1 : 0)) }, () => pick(r, n)));
  }
  private chest(room: Room, x: number, z: number) { const c = room.addChest(x, z), s = { id: 'chest', label: 'Forziere', icon: 'star', x, z, r: 1.15, h: 0.7, far: 4, act: () => { if (c.open) return; c.open = true; room.spots = room.spots.filter(q => q !== s); room.scene.remove(c.mesh); room.fx.impact(new THREE.Vector3(x, 0.6, z), '#e3b04b', 1); room.fx.spray('page', new THREE.Vector3(x, 0.6, z), '#f4ead6', 10, 5, { s0: 0.5 }); sfx('coin'); buzz('medium'); this.give(REWARD.chest, false); } }; room.spots.push(s); room.solid.push({ x, z, r: 0.45 }); }
  private prop(room: Room, kind: RoomKind, x: number, z: number) {
    const k = new Kit(); if (kind === 'rest') { for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; k.box(x + Math.sin(a) * 0.6, 0, z + Math.cos(a) * 0.6, 0.34, 0.2, 0.26, ['#5a3f78', '#e3b04b', '#2c8c7a'][i % 3], { rotY: a, line: 0.03 }); } k.cyl(x, 0.1, z, 0.42, 0, 1.1, '#e5342b', { seg: 7 }); k.cyl(x, 0.12, z + 0.05, 0.24, 0, 0.75, '#ffe14a', { seg: 7, line: 0 }); } else { k.box(x, 0, z, 2.2, 0.9, 0.9, '#7c5238', { front: 'typecase', rep: [2, 1], top: 'wood' }); for (const q of [-1, 1]) k.box(x + q, 0.9, z + 0.3, 0.1, 1.7, 0.1, '#3b2a50'); k.box(x, 2.5, z + 0.1, 2.7, 0.14, 1.5, '#219c84', { rotX: 0.3, top: 'hatch', topRep: [3, 1] }); }
    room.scene.add(k.build()); room.solid.push({ x, z, r: kind === 'rest' ? 0.7 : 1.1 }); const s = { id: kind, label: kind === 'rest' ? 'Fermati al fuoco' : 'Bancarella di Glosse', icon: KIND[kind].icon, x, z, r: 2, h: kind === 'rest' ? 1.2 : 2.6, hot: true, act: () => void (kind === 'rest' ? this.rest(s) : this.market(s)) }; room.spots.push(s);
  }
  private shut(room: Room) { room.spots.push({ id: 'lock', label: 'Elimina i Refusi', icon: 'lock', x: room.gates[1].x, z: room.gates[1].z, r: 1.4, h: 1.4, tone: 'dk', act: () => sfx('no') }); }
  /** Apre i cancelli: ogni porta mostra cosa c'è dopo. */
  private open() {
    const room = this.room, last = this.i >= this.len - 1; room.cleared = true; room.spots = room.spots.filter(s => s.id !== 'lock'); let ks: (RoomKind | 'exit')[];
    if (last) ks = ['exit']; else if (this.mode === 'run1') ks = [(['fight', 'event', 'fight', 'elite'] as const)[this.i + 1]]; else if (this.i === this.len - 2) ks = [this.mode === 'boss' ? 'boss' : 'elite']; else { const pool: RoomKind[] = this.i === this.len - 3 ? ['rest', 'shop', 'event', 'fight'] : ['fight', 'fight', 'elite', 'event', 'shop', 'rest']; const n = this.r() < 0.5 ? 3 : 2; const S = new Set<RoomKind>(); while (S.size < n) S.add(pick(this.r, pool)); ks = [...S]; }
    const at = ks.length === 1 ? [1] : ks.length === 2 ? [0, 2] : [0, 1, 2]; ks.forEach((k, j) => { const g = room.gates[at[j]], K = KIND[k], b = new Kit(); for (const q of [-0.6, 0.6]) b.box(g.x + q, 0, g.z, 0.24, 2, 0.24, '#f4ead6', { front: 'text', rep: [1, 3] }); b.box(g.x, 2, g.z, 1.7, 0.34, 0.4, K.col, { front: 'glyphs', rep: [2, 1] }); b.box(g.x, 0.02, g.z, 1, 1.95, 0.05, '#120d14', { line: 0 }); room.scene.add(b.build()); room.fx.add('ring', new THREE.Vector3(g.x, 0.1, g.z), K.col, { s0: 0.5, s1: 4, d: 0.8, flat: true }); room.spots.push({ id: 'gate' + j, label: K.name, icon: K.icon, x: g.x, z: g.z + 0.5, r: 0.8, h: 2.3, hot: true, far: 9, act: () => { if (this.busy) return; this.busy = true; if (k === 'exit') { this.end?.('win'); return; } this.i++; void this.enter(k).then(() => (this.busy = false)); } }); });
    this.busy = false; sfx('shield');
  }
  private hud() {
    const pips = Array.from({ length: this.len }, (_, k) => `<i class="${k === this.i ? 'on' : k < this.i ? 'ok' : ''}">${k <= this.i ? icon(KIND[this.path[k]].icon) : ''}</i>`).join(''), x = el(`<div style="display:contents"><div class="goal"><small>Spedizione</small><b>${this.room.cleared ? 'Scegli una porta' : this.path[this.i] === 'boss' ? 'Affronta Minio' : 'Ripulisci la stanza'}</b></div><div class="rooms">${pips}</div><div class="party"></div><div class="gbtn"><button class="btn bone gl">Glosse ${this.gloss.length}</button><button class="btn ink ex">Ritirata</button></div></div>`);
    for (const id of this.team) { const d = el(`<div class="${this.hp[id] > 0 ? '' : 'ko'}"><i><b style="transform:scaleX(${Math.max(0, this.hp[id])})"></b></i></div>`); d.prepend(face(id, 128)); $('.party', x).append(d); }
    tap($('.gl', x), () => this.showGloss()); tap($('.ex', x), async () => { this.room.locked = true; const c = await talk({ bg: 'margin', lines: [[this.team[0], 'neutral', 'Torniamo indietro? Quello che abbiamo raccolto resta nostro.']] }, { world: true, choices: ['Continua', 'Torna al Vicolo'] }); this.room.locked = false; if (c === 1) this.end?.('quit'); }); this.ui?.unmount(); this.ui = new RoamUI(this.room, [x]); this.ui.mount();
  }
  private refresh() { this.hud(); }
  private showGloss() { this.room.locked = true; const s = screen(`<div class="body">${this.gloss.length ? this.gloss.map((g, i) => `<div class="row" style="--i:${i};margin-bottom:.16rem"><span class="tag ${g.r === 3 ? 'gold' : g.r === 2 ? 'red' : ''}">${'I'.repeat(g.r)}</span><span><span class="ab">${esc(g.name)}</span><br>${esc(g.text)}</span></div>`).join('') : '<p class="el">Nessuna Glossa, per ora. Le trovi ripulendo le stanze.</p>'}</div>`, 'dots', { title: 'Glosse', back: true, onClose: () => (this.room.locked = false) }); void s; }
  // ------------------------------------------------ combattimento
  private async fight(f: Foe, amb: 'us' | 'them' | '') {
    if (this.busy || this.room.locked) return; this.busy = true; const room = this.room, boss = f.ids[0] === 'minio'; room.locked = true; room.move.set(0, 0); room.zoomT = 0.72; sfx('charge'); buzz('heavy'); room.fx.impact(f.actor.p.clone().setY(1), '#e5342b', 1.6);
    if (boss && !save().seen.includes('preboss')) { await wait(350); await scene('preboss'); save().seen.push('preboss'); commit(); }
    let view!: BattleView; const lv = this.foeLvl(), alive = this.team.filter(t => this.hp[t] > 0);
    await wipe(async () => { this.ui.unmount(); view = new BattleView(this.stage, { team: alive.map(id => ({ id, lvl: save().chars[id].lvl, dupes: save().chars[id].dupes, hp: this.hp[id] })), foes: f.ids.map(id => ({ id, lvl: lv })), gloss: this.gloss, ambush: amb === 'us', ambushed: amb === 'them' && this.r() < 0.5 }, room.theme, this.seed + this.i, { boss, tuto: save().runs === 0 && this.i === 0 && this.stats.wins === 0 }); await view.load(); this.stage.set(view, true); }, boss ? 'Minio' : '');
    const R = await view.start(); alive.forEach((id, k) => (this.hp[id] = R.hp[k])); this.stats.dmg += R.stats.dmg; track('break', R.stats.breaks); track('ult', R.stats.ults);
    if (!R.win) { if (R.quit) for (const id of alive) this.hp[id] = Math.max(this.hp[id], 0.05); this.end?.(R.quit ? 'quit' : 'lose'); return; }
    this.stats.wins++; track('win'); const rw = boss ? REWARD.boss : f.elite ? REWARD.elite : REWARD.fight; for (const id of this.team) if (this.hp[id] <= 0) this.hp[id] = 0.15; const hl = this.gloss.filter(g => g.k === 'heal').reduce((a, g) => a + g.v, 0); for (const id of this.team) this.hp[id] = Math.min(1, this.hp[id] + hl);
    await wipe(() => { room.enter(); this.stage.set(room); room.removeFoe(f); room.zoomT = 1; music('margine'); this.refresh(); }); this.give(rw, false);
    if (boss) { if (!save().seen.includes('postboss')) { await wait(300); await scene('postboss'); save().seen.push('postboss'); } room.locked = false; this.busy = false; this.end?.('win'); return; }
    if (!room.foes.length) { await wait(1100); await this.offer(f.elite ? 2 : 1); this.open(); this.refresh(); } room.locked = false; this.busy = false;
  }
  /** Scelta di una Glossa fra tre: si sfoglia con lo swipe, si strappa verso l'alto (o si tocca). */
  private async offer(min = 1, n = 3): Promise<void> {
    const own = new Set(this.gloss.map(g => g.id)), pool = GLOSSES.filter(g => !own.has(g.id)); if (!pool.length) return; const L: Gloss[] = []; for (let q = 0; q < 200 && L.length < Math.min(n, pool.length); q++) { const g = pick(this.r, pool); if (L.includes(g)) continue; const w = g.r === 1 ? (min > 1 ? 0.35 : 1) : g.r === 2 ? 0.6 : min > 1 ? 0.4 : 0.14; if (this.r() < w || q > 150) L.push(g); }
    const s = screen(`${astrolabe('GLOSSA·NOTA·MARGINE·VOCE·')}<div class="gls">${L.map((g, i) => `<button class="glc r${g.r}" style="--i:${i}"><div class="in"><span class="tag ${g.r === 3 ? 'gold' : g.r === 2 ? 'red' : ''}">${['', 'Comune', 'Rara', 'Miniata'][g.r]}</span><h3 style="font-size:${Math.min(0.78, 8.3 / g.name.length).toFixed(2)}rem">${ransom(g.name, { bare: 0.5 })}</h3><p>${esc(g.text)}</p><em>annotata da ${esc(g.author)}</em></div></button>`).join('')}</div>`, 'glo dark', { title: 'Glosse' }); sfx('page');
    const g = await new Promise<Gloss>(r => $$('.glc', s.el).forEach((b, i) => tap(b, () => { b.classList.add('got'); r(L[i]); }, 'enter'))); this.gloss.push(g); sfx('buff'); buzz('success'); await wait(420); s.close(); this.refresh();
  }
  private async event(e: Ev0, sp: { id: string }) { const room = this.room; room.locked = true; const c = await talk({ bg: 'margin', lines: [[e.who, 'neutral', e.text]] }, { world: true, choices: e.ch.map(x => x[0]) }); room.spots = room.spots.filter(s => s.id !== sp.id); await this.resolve(e.ch[c][1]); room.locked = false; }
  private heal(v: number) { for (const id of this.team) this.hp[id] = Math.min(1, Math.max(0.05, this.hp[id] + v)); this.refresh(); }
  private async resolve(k: string) {
    for (const c of k.split(':')) {
      const n = +(c.match(/\d+/)?.[0] ?? 0); if (c.startsWith('gloss')) await this.offer(n || 1); else if (c.startsWith('heal')) { this.heal(n / 100); sfx('heal'); toast(`La squadra recupera il ${n}% dei PV`); } else if (c.startsWith('hurt')) { this.heal(-n / 100); sfx('hit'); this.room.shake = 1; toast(`La squadra perde il ${n}% dei PV`, 'red'); }
      else if (c.startsWith('carta')) this.give({ carta: n }, false); else if (c.startsWith('pay')) { if (save().cur.carta < n) { toast('Non hai abbastanza Carta', 'red'); return; } save().cur.carta -= n; commit(); } else if (c === 'energia') { this.gloss.push({ ...GLOSSES.find(g => g.id === 'g8')!, id: 'g8b' + this.i }); toast('Ottieni: Orecchia (+25 energia iniziale)', 'gold'); this.refresh(); }
      else if (c === 'risk') { if (this.r() < 0.6) { toast('Dentro c\'era solo buio. E piombo.', 'gold'); this.give({ piombini: 20, carta: 200 }, false); } else { this.heal(-0.2); this.room.shake = 1; sfx('hit'); toast('Il baule morde.', 'red'); await this.offer(2); } }
    }
  }
  private async rest(sp: { id: string }) { const room = this.room; room.locked = true; const c = await talk({ bg: 'margin', lines: [[this.team[Math.min(2, this.team.length - 1)], 'smile', 'Un fuoco che non brucia la carta. Sediamoci, cinque minuti. Il mondo finirà lo stesso anche dopo.']] }, { world: true, choices: ['Riposa: +45% PV', 'Rileggi gli appunti: una Glossa'] }); room.spots = room.spots.filter(s => s.id !== sp.id); await this.resolve(c === 0 ? 'heal45' : 'gloss1'); room.locked = false; }
  private async market(sp: { id: string }) {
    const room = this.room; room.locked = true; const price = 450; const c = await talk({ bg: 'margin', lines: [['nerina', 'smirk', `Glosse usate, quasi nuove. Le ho cancellate solo a metà. ${price} di Carta e scegli tu.`]] }, { world: true, choices: [`Compra (${price} Carta)`, 'Un\'altra volta'] });
    if (c === 0) { if (save().cur.carta < price) toast('Non hai abbastanza Carta', 'red'); else { save().cur.carta -= price; commit(); sfx('coin'); room.spots = room.spots.filter(s => s.id !== sp.id); await this.offer(2); } } room.locked = false;
  }
}
