// Vista della battaglia: arena 3D + interfaccia modellata su Honkai: Star Rail, rifatta in verticale.
import * as THREE from 'three';
import type { Stage, View } from '../gfx/stage';
import { Actor, skinOf } from '../gfx/actor';
import { Fx, type FxKind } from '../gfx/fx';
import { Blackout, END, OPEN, Tear } from '../gfx/tear';
import { U } from '../gfx/toon';
import { arena, lampsAt, mood, type Lamp, type Theme } from '../world/set';
import { auraStand } from '../world/roam';
import { inkColor } from '../art/cosmetics';
import { clipOf } from '../chara/anim';
import { FILMS } from './ult';
import { prepare, project as roll } from './film';
import { CUTS } from './cuts';
import { FLY, lay, load, page, show, slam, warmUp, type Cut, type Loaded } from './cut';
import { Battle, type Ev, type Setup, type Unit } from './sim';
import { ELEMENTS, moveDesc, type Element, type Move } from '../data/characters';
import { $, $$, astrolabe, banner, el, elIcon, esc, hold, icon, ransom, readMs, tap, toast, wait, type Banner } from '../ui/dom';
import { screen, sheet } from '../ui/nav';
import { face, Portrait } from '../ui/portrait';
import { mute, buzz, music, sfx, voice, type Cue } from '../core/audio';
import { DOSSIER } from '../data/dossier';
import { commit, endless, save } from '../core/save';
import { secure } from '../core/rng';

const V = THREE.Vector3, rnd = (a = 1) => (Math.random() - 0.5) * a;
const ALLY: [number, number][][] = [[], [[-0.8, 1.6]], [[-1.2, 1.4], [0.35, 2.3]], [[-1.55, 1.2], [-0.35, 2.15], [0.95, 2.8]]];
const FOE: [number, number][][] = [[], [[0.6, -1.9]], [[-0.55, -2.2], [1.35, -1.4]], [[-1.35, -2.5], [0.35, -1.9], [1.95, -1.3]], [[-1.9, -2.7], [-0.55, -2.3], [0.8, -1.8], [2.15, -1.3]]];
const FH: Record<string, number> = { capolettera: 2.7, legame: 2.35, minio: 4.3 };
const ELFX: Record<Element, FxKind> = { cinabro: 'drop', cobalto: 'shard', zolfo: 'line', verderame: 'page', porpora: 'glyph', biacca: 'cross', nerofumo: 'splat' };
interface Vu { u: Unit; a: Actor; home: THREE.Vector3; h: number; bar?: HTMLElement; col: string; aura?: { seed: number; rarity: number }; ac: { t: number; a: number; r: number } }
export interface Result { win: boolean; hp: number[]; stats: Battle['stats']; quit?: boolean; /** still on screen: whoever brings the next scene lets it go */ word?: Banner }

export class BattleView implements View {
  scene: THREE.Scene; cam = new THREE.PerspectiveCamera(50, 0.5, 0.3, 90); fx = new Fx(); sim: Battle; v = new Map<string, Vu>(); ui: HTMLElement;
  private cp = new V(0, 7, 16); private ct = new V(0, 1, 0); private tp = new V(); private tt = new V(); private rate = 5; shake = 0; private target = ''; private ally = ''; private pick: 'basic' | 'skill' = 'basic'; private act?: (r: { kind: 'basic' | 'skill' }) => void; private ultQ: string[] = []; private paused = false; private solo?: Set<string>; private quit = false; private drift = 0; private bossId?: string; private hudT = 0; private tears: Tear[] = []; private cracks: Tear[] = []; private dark = new Blackout(U.dot);
  /** The kick of an Ultimate: a shove along the cut, a twist, a lens that jumps in and comes back. */ private kick = { v: 0, t: 0, z: 0, x: 1, y: 0 };
  constructor(private stage: Stage, private set: Setup, private theme: Theme, seed: number, private o: { tuto?: boolean; boss?: boolean; noFlee?: boolean } = {}) {
    this.sim = new Battle({ ...set, free: endless() }, secure); this.scene = arena(theme, seed, o.boss); this.scene.add(this.fx.mesh); this.ui = el('<div class="bt"></div>');
  }
  static async run(stage: Stage, set: Setup, theme: Theme, seed: number, o: { tuto?: boolean; boss?: boolean; noFlee?: boolean } = {}): Promise<Result> {
    const b = new BattleView(stage, set, theme, seed, o); await b.load(); const r = await b.start(); await r.word?.out(); return r;
  }
  async load() {
    const T = this.sim.units.filter(u => u.side === 0), F = this.sim.units.filter(u => u.side === 1);
    const mk = async (u: Unit, i: number, pos: [number, number][]) => { const a = await Actor.make(u.id, { base: u.side ? 'mob' : 'idle', h: FH[u.id] }), h = a.h, p = pos[i] ?? pos[pos.length - 1]; if (!u.side) { a.mood = 'angry'; } a.trailCol = u.side ? '#d81f26' : ELEMENTS[u.el].fx; a.addTrail(this.scene); const home = new V(p[0], 0, p[1]); a.p.copy(home); this.scene.add(a.group); a.facing(u.side ? -0.35 : 2.25, true); const ink = u.side ? undefined : skinOf(u.id, 'ink'); this.v.set(u.uid, { u, a, home, h, col: ink ? inkColor(ink.seed) : ELEMENTS[u.el].fx, aura: u.side ? undefined : skinOf(u.id, 'aura'), ac: { t: i * 1.7, a: i * 0.04, r: i * 0.4 } }); };
    await Promise.all([...T.map((u, i) => mk(u, i, ALLY[T.length])), ...F.map((u, i) => mk(u, i, FOE[Math.min(4, F.length)]))]);
    const map = await Tear.load(); if (map) for (let i = 0; i < Math.min(4, F.length); i++) { const t = new Tear(map); this.tears.push(t); this.scene.add(t.mesh); } if (map) for (let i = 0; i < 4; i++) { const t = new Tear(map); this.cracks.push(t); this.scene.add(t.mesh); } this.scene.add(this.dark.mesh);
    for (const u of T) if (CUTS[u.id]) { void page(CUTS[u.id]); setTimeout(() => warmUp(CUTS[u.id]), 1200); }
    this.target = F[0].uid; this.ally = T[0].uid; this.bossId = F.find(f => f.en?.boss)?.uid; this.wide(); this.cp.copy(this.tp).add(new V(3, 6, 5)); this.ct.copy(this.tt);
  }
  private light() { mood(this.theme); lampsAt(this.scene.userData.lamps as Lamp[]); U.fogR.value.set(this.theme.fog[0] + 2, this.theme.fog[1] + 6); }
  // ------------------------------------------------ camera
  private get tall() { return Math.max(0, 0.56 - this.cam.aspect) * 9; }
  private cset(p: [number, number, number], t: [number, number, number], rate = 5) { this.tp.set(...p); this.tt.set(...t); const d = this.tp.clone().sub(this.tt).multiplyScalar(this.tall * 0.08); this.tp.add(d); this.rate = rate; }
  wide(rate = 4) { this.bossId ? this.cset([-1.9, 3.1, 10.8], [0.25, 1.05, -1.2], rate) : this.cset([-1.7, 3.5, 9.4], [0.15, 0.35, -0.7], rate); }
  private onAlly(w: Vu) { const b = !!this.bossId; this.cset([w.home.x * 0.6 - 1.55, b ? 2.5 : 2.7, w.home.z * 0.5 + 7.0 + (b ? 1.6 : 0)], [w.home.x * 0.28 + 0.3, b ? 1.2 : 0.55, -0.8], 5); }
  private between(a: Vu, b: Vu, k = 1) { void a; const s = b.home.x > 1 ? 1 : -1; this.cset([b.home.x - 0.55 + s * 1.7 * k, 1.5 * k, b.home.z + 5.4 * k], [b.home.x - 0.5, b.h > 3 ? 1.35 : 0.62, b.home.z], 9); }
  /** Looking around, for the pleasure of it: a slow, heavy drag turns the camera about the middle of the field, never past the heroes' side, and it drifts home by itself. */
  private lk = { yaw: 0, pit: 0, y: 0, p: 0, w: 1, rest: 9 }; private op = new V(); private ot = new V(); private mid = new V();
  private look(dt: number) {
    const o = this.lk; if (!this.swipe?.drag) { o.rest += dt; if (o.rest > 2.6) { const k = Math.exp(-0.55 * dt); o.yaw *= k; o.pit *= k; } } const k = 1 - Math.exp(-2.1 * dt); o.y += (o.yaw - o.y) * k; o.p += (o.pit - o.p) * k; o.w += ((this.act || this.swipe?.drag ? 1 : 0.35) - o.w) * (1 - Math.exp(-3 * dt));
    let n = 0; this.mid.set(0, 0, 0); for (const x of this.v.values()) { this.mid.add(x.home); n++; } this.mid.multiplyScalar(1 / Math.max(1, n));
  }
  private orbit(p: THREE.Vector3) { const o = this.lk, a = o.y * o.w, c = Math.cos(a), s = Math.sin(a), x = p.x - this.mid.x, z = p.z - this.mid.z; p.x = this.mid.x + x * c + z * s; p.z = this.mid.z + z * c - x * s; p.y += o.p * o.w * Math.max(0, z) * 0.16; return p; }
  update(dt: number) {
    const q = 1 - Math.exp(-this.rate * dt); this.cp.lerp(this.tp, q); this.ct.lerp(this.tt, q); this.shake = Math.max(0, this.shake - dt * 3.2); this.drift += dt; const s = save().set.calm ? 0 : this.shake * 0.35, w = Math.sin(this.drift * 0.5) * 0.12; this.look(dt);
    const P = this.orbit(this.op.copy(this.cp)), L = this.orbit(this.ot.copy(this.ct)); this.cam.position.set(P.x + w + rnd(s), P.y + rnd(s), P.z); this.cam.lookAt(L.x + rnd(s * 0.4), L.y, L.z);
    const K = this.kick; if (K.v > 0.004 || Math.abs(K.z) > 0.004) { K.t += dt; K.v *= Math.exp(-4.6 * dt); K.z += ((K.v > 0.004 && K.z > 0 ? 0 : K.z) - K.z) * (1 - Math.exp(-5.5 * dt)); const o = Math.cos(K.t * 44) * K.v; this.cam.translateX(o * K.x * 0.3); this.cam.translateY(o * K.y * 0.3 + Math.sin(K.t * 61) * K.v * 0.1); this.cam.rotateZ(Math.cos(K.t * 31) * K.v * 0.045); const f = 50 - 11 * K.z; if (this.cam.fov !== f) { this.cam.fov = f; this.cam.updateProjectionMatrix(); } } else if (this.cam.fov !== 50) { K.v = K.z = 0; this.cam.fov = 50; this.cam.updateProjectionMatrix(); }
    this.cam.updateMatrixWorld(); U.hero.value.copy(this.v.get(this.ally)?.a.p ?? this.ct);
    for (const x of this.v.values()) { const al = x.a.u.alpha; al.value += ((this.solo && !this.solo.has(x.u.uid) && x.u.side === 0 ? 0 : 1) - al.value) * (1 - Math.exp(-14 * dt)); x.a.group.visible = al.value > 0.4 && (x.a.u.gone.value as number) < 1; x.a.update(dt); if (x.aura && !x.u.dead && x.a.group.visible) auraStand(this.fx, x.a.p, x.aura, x.ac, dt, x.h, this.sim.active === x.u); if (x.u.frozen && Math.random() < dt * 6) this.fx.add('shard', x.a.p.clone().add(new V(rnd(1.2), Math.random() * x.h, 0.2)), '#8fb6ff', { s0: 0.4, s1: 0.1, d: 0.6 }); for (const b of x.u.buffs) if (b.k === 'dot' && Math.random() < dt * 4) this.fx.add(ELFX[b.el ?? 'nerofumo'], x.a.p.clone().add(new V(rnd(1), Math.random() * x.h, 0.2)), ELEMENTS[b.el ?? 'nerofumo'].fx, { s0: 0.1, s1: 0.3, d: 0.7, v: [0, 1, 0] }); }
    for (const t of this.tears) t.update(dt); for (const t of this.cracks) t.update(dt); this.dark.update(dt); this.fx.update(dt, this.cam); if ((this.hudT += dt) > 0) { this.hudT = 0; this.place(); }
  }
  focus(): [THREE.Vector3, number] { return [this.fc.set(0.1, 0.8, -0.2), 5.6]; } private fc = new V(); private tv = new V();
  dispose() { for (const x of this.v.values()) x.a.dispose(); this.scene.traverse(o => (o as THREE.Mesh).geometry?.dispose?.()); }
  // ------------------------------------------------ interfaccia
  private build() {
    const T = this.sim.units.filter(u => u.side === 0), F = this.sim.units.filter(u => u.side === 1), boss = F.find(f => f.en?.boss);
    this.ui.innerHTML = `<div class="order"></div><div class="sys"><button class="au">AUTO</button><button class="x2">×1</button><button class="pa" aria-label="Pause">❚❚</button></div>
      ${boss ? `<div class="boss" data-u="${boss.uid}"><b>${esc(boss.name)}</b><div class="bar"><i></i><u></u></div><div class="bar tg"><u></u></div></div>` : ''}<div class="ret"><svg viewBox="0 0 100 100" fill="none" stroke="#120d14" stroke-width="12"><path id="rp" d="M50 4L62 22H38ZM96 50L78 62V38ZM50 96L38 78H62ZM4 50L22 38V62Z" fill="#e5342b" stroke-width="7" paint-order="stroke"/><circle cx="50" cy="50" r="33" stroke-width="7"/><circle cx="50" cy="50" r="33" stroke="#f4ead6" stroke-width="3" stroke-dasharray="14 9"/></svg></div>
      <div class="sp"></div><div class="hint"><span></span></div><div class="acts hid"><button class="mv" data-k="basic"></button><button class="mv" data-k="skill"></button></div>
      <div class="cards">${T.map(u => `<button class="card" data-u="${u.uid}" aria-label="${u.name}"><div class="sh"></div><div class="f"></div><div class="p"></div><div class="en"></div><div class="st"></div><span class="n"></span><div class="hp"><i></i><u></u><s></s></div><div class="ut">SIGN</div></button>`).join('')}</div>`;
    $('#hud').replaceChildren(this.ui);
    for (const u of T) { const c = this.card(u.uid); $('.p', c).append(face(u.id, 180)); $('.p', c).style.background = `radial-gradient(circle,#120d1455 27%,transparent 30%) 0 0/.16rem .16rem,${ELEMENTS[u.el].col}`; $('.en', c).innerHTML = `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="#120d14"/><circle class="er" cx="20" cy="20" r="13.5" fill="none" stroke="${ELEMENTS[u.el].fx}" stroke-width="6" stroke-dasharray="84.8" transform="rotate(-90 20 20)"/><g transform="translate(10.5 10.5) scale(.59)">${elIcon(u.el)}</g></svg>`; hold(c, () => this.info(this.sim.get(u.uid))); tap(c, () => this.onCard(u.uid)); }
    for (const f of F) { const b = el(`<div class="ebar"><div class="wk">${f.en!.weak.map(elIcon).join('')}</div>${f === boss ? '' : '<div class="bar tg"><u></u></div><div class="bar"><i></i><u></u></div>'}<div class="st"></div></div>`); this.v.get(f.uid)!.bar = b; this.ui.prepend(b); }
    $$('.mv', this.ui).forEach(b => tap(b, () => this.onMove(b.dataset.k as 'basic'), null));
    const x2 = $('.x2', this.ui), au = $('.au', this.ui), syn = () => { const s = save().set; x2.textContent = '×' + s.speed; x2.classList.toggle('on', s.speed === 2); au.classList.toggle('on', s.auto); this.stage.timeScale = s.speed === 2 ? 1.7 : 1; }; syn();
    tap(x2, () => { save().set.speed = save().set.speed === 2 ? 1 : 2; commit(); syn(); }); tap(au, () => { save().set.auto = !save().set.auto; commit(); syn(); if (save().set.auto && this.act) this.auto(); }); tap($('.pa', this.ui), () => this.pause());
    this.sync(); this.order();
  }
  private card = (uid: string) => $(`.card[data-u="${uid}"]`, this.ui);
  private pause() {
    this.paused = true; this.stage.paused = true; const s = screen(`<div class="veil" style="z-index:0"></div><div style="left:1rem;right:1rem;top:32%;display:flex;flex-direction:column;gap:.35rem;z-index:2"><div style="font-size:1.5rem;color:#f4ead6;margin-bottom:.3rem">${ransom('Pause', { cls: 'pop' })}</div><button class="btn red a">Resume</button>${this.o.noFlee ? '' : '<button class="btn bone b">Abandon the battle</button>'}</div>`, 'dlg', { back: () => off() });
    s.el.querySelector('.back')?.remove(); const off = () => { this.paused = false; this.stage.paused = false; s.close(); }; tap(s.el.querySelector('.a'), off); tap(s.el.querySelector('.b'), () => { off(); this.quit = true; this.act?.({ kind: 'basic' }); });
  }
  private place() {
    for (const x of this.v.values()) if (x.bar) { const p = this.stage.project(x.a.bone('C_Head', this.tv).setY(x.a.p.y + x.h + (x.u.en?.boss ? 0.1 : 0.22))); x.bar.style.transform = `translate(${p.x.toFixed(1)}px,${x.u.en?.boss ? `max(${p.y.toFixed(1)}px,calc(var(--st) + 3.3rem))` : p.y.toFixed(1) + 'px'}) translateY(-100%)`; }
    const t = this.v.get(this.target), r = $('.ret', this.ui); if (t && r) { const p = this.stage.project(t.a.bone('C_Chest', this.tv)); r.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; r.style.opacity = this.act && !t.u.dead && this.wantsFoe() ? '1' : '0'; }
  }
  private wantsFoe() { const u = this.sim.active; return !!u && ['foe', 'blast', 'foes'].includes(u.ch?.[this.pick].target ?? ''); }
  /** Porta l'HUD allo stato della simulazione. */
  private sync() {
    if (this.sim.active?.side !== 0) $('.cards', this.ui).classList.remove('turn');
    for (const x of this.v.values()) {
      const u = x.u, k = Math.max(0, u.hp / u.maxHp), bar = u.side ? (u.en!.boss ? $('.boss', this.ui) : x.bar!) : this.card(u.uid);
      if (u.side) { const [tg, hp] = u.en!.boss ? [$('.tg', bar), $('.bar', bar)] : [$('.tg', bar), $$('.bar', bar)[1]]; for (const e of hp.children) (e as HTMLElement).style.transform = `scaleX(${k})`; ($('u', tg)).style.transform = `scaleX(${u.broken ? 0 : u.tough / u.maxTough})`; x.bar!.style.opacity = u.dead ? '0' : '1'; x.bar!.classList.toggle('brk', u.broken); $('.st', x.bar!).innerHTML = chips(u); }
      else { $('.hp i', bar).style.transform = `scaleX(${k})`; const g = $('.hp u', bar); g.style.transform = `scaleX(${k})`; g.classList.toggle('lo', k < 0.3); $('.hp s', bar).style.transform = `scaleX(${Math.min(1, u.shield / u.maxHp)})`; $('.n', bar).textContent = String(Math.ceil(u.hp)); $('.er', bar).setAttribute('stroke-dashoffset', String(84.8 * (1 - u.energy / u.maxEnergy))); bar.classList.toggle('rdy', u.energy >= u.maxEnergy && !u.dead && !this.ultQ.includes(u.uid)); bar.classList.toggle('ko', u.dead); bar.classList.toggle('act', this.sim.active === u); if (this.sim.active === u) bar.parentElement!.classList.add('turn'); $('.st', bar).innerHTML = chips(u); }
    }
    const sp = $('.sp', this.ui); if (sp.childElementCount !== this.sim.maxSp + 1) sp.innerHTML = '<i></i>'.repeat(this.sim.maxSp) + '<b></b>'; [...sp.children].forEach((e, i) => e.classList.toggle('on', i < this.sim.sp)); $('b', sp).textContent = `${this.sim.sp}/${this.sim.maxSp}`;
  }
  private orderKey = '';
  private order() { const o = this.sim.order(6), k = o.map(u => u.uid).join(); if (k === this.orderKey) return; this.orderKey = k; const h = $('.order', this.ui); h.replaceChildren(...o.map(u => { const d = el(`<div class="${u.side ? 'f' : ''}"></div>`); d.append(face(u.id, 90)); return d; })); h.animate([{ transform: 'translateY(.5rem)' }, { transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.12,.9,.2,1.1)' }); }
  // ------------------------------------------------ input
  private onCard(uid: string) {
    const u = this.sim.get(uid); if (u.dead) return;
    if (this.act && this.sim.active!.ch![this.pick].target === 'ally' && (!(u.energy >= u.maxEnergy) || (this.sim.free && uid !== this.ally))) { this.ally = uid; this.picks(); return; }
    if (u.energy >= u.maxEnergy && !this.ultQ.includes(uid)) { this.ultQ.push(uid); this.sync(); this.act?.({ kind: 'basic' }); } else if (u.energy < u.maxEnergy && !document.querySelector('#toasts .toast')) toast('Hold a portrait to read what they can do');
  }
  /** One card of notes at a time; while it is up the fight waits, and any touch, anywhere, only puts it away. */
  private panel(html: string) {
    if ($('.sheet', this.ui)) return; this.stage.paused = true; const s = sheet(this.ui, html), veil = $('.veil', this.ui); let down = false; this.swipe = undefined; veil.addEventListener('click', c => { if (!down) { c.stopImmediatePropagation(); c.preventDefault(); } }, true); // the tap that opened it must not close it
    for (const e of [veil, s.el]) { e.addEventListener('pointerdown', () => { down = true; }); e.addEventListener('pointercancel', () => { down = false; }); e.addEventListener('pointerup', () => { if (!down) return; const eat = (c: Event) => { c.stopImmediatePropagation(); c.preventDefault(); }; addEventListener('click', eat, true); setTimeout(() => removeEventListener('click', eat, true), 320); sfx('back'); s.close(); }); }
    const iv = setInterval(() => { if (!s.el.isConnected || !this.ui.isConnected) { clearInterval(iv); this.stage.paused = this.paused; } }, 60);
  }
  private info(u: Unit) { this.panel(`<h2>${esc(u.name)}</h2>${u.ch ? (['basic', 'skill', 'ult'] as const).map(k => `<p><b class="an">${u.ch![k].name}</b><br>${esc(moveDesc(u.ch![k]))}</p>`).join('') + `<p><b class="an">${u.ch.passive.name}</b><br>${esc(u.ch.passive.desc)}</p>` : ''}`); }
  private onMove(k: 'basic' | 'skill') { if (!this.act) return; if (k === 'skill' && !this.sim.can('skill')) { sfx('no'); const e = $('.sp', this.ui); e.animate([{ transform: 'none' }, { transform: 'translateX(.15rem)' }, { transform: 'translateX(-.15rem)' }, { transform: 'none' }], 200); return; } if (this.pick === k) { sfx('enter'); buzz('medium'); this.act({ kind: k }); } else { this.pick = k; sfx('tap'); buzz(); this.moves(); } }
  private picks() { const m = this.sim.active?.ch?.[this.pick].target; $$('.card', this.ui).forEach(c => c.classList.toggle('pick', !!this.act && (m === 'team' || (m === 'ally' && c.dataset.u === this.ally)))); }
  private moves() {
    const u = this.sim.active; if (!u?.ch) return; const E = ELEMENTS[u.el];
    $$('.mv', this.ui).forEach(b => { const k = b.dataset.k as 'basic' | 'skill', m = u.ch![k]; b.innerHTML = `<span class="c">${k === 'basic' ? '+1' : '−1'}</span><small>${k === 'basic' ? 'Basic' : 'Skill'}</small><b>${esc(m.name)}</b>`; b.classList.toggle('sel', this.pick === k); b.classList.toggle('no', k === 'skill' && this.sim.sp < 1); b.style.setProperty('--ec', E.col); b.style.setProperty('--et', u.el === 'biacca' || u.el === 'zolfo' ? '#120d14' : '#fff'); });
    $('.hint span', this.ui).textContent = moveDesc(u.ch[this.pick]); this.picks();
  }
  private swipe?: { x: number; y: number; id: number; yaw: number; pit: number; drag?: boolean }; private onDown = (e: PointerEvent) => { if (!this.swipe) this.swipe = { x: e.clientX, y: e.clientY, id: e.pointerId, yaw: this.lk.yaw, pit: this.lk.pit }; };
  private onMovePt = (e: PointerEvent) => {
    const s = this.swipe; if (!s || s.id !== e.pointerId || this.stage.paused) return; const dx = e.clientX - s.x, dy = e.clientY - s.y; if (!s.drag && Math.hypot(dx, dy) < 12) return; s.drag = true;
    const soft = (v: number, m: number) => m * Math.tanh(v / m), W = this.stage.canvas.clientWidth || 390; this.lk.rest = 0; this.lk.yaw = soft(s.yaw - dx / W * 0.95, 0.8); this.lk.pit = Math.max(-0.35, soft(s.pit + dy / W * 1.3, 1)); // the edges of the arc push back
  };
  private onLost = () => { this.swipe = undefined; };
  private onUp = (e: PointerEvent) => {
    const s = this.swipe; this.swipe = undefined; if (!s || s.drag || !this.act) return; const f = this.sim.foes();
    const b = this.stage.canvas.getBoundingClientRect(); let best = '', bd = 80; for (const u of f) { const x = this.v.get(u.uid)!, p = this.stage.project(x.a.bone('C_Chest', this.tv)), d = Math.hypot(e.clientX - b.left - p.x, e.clientY - b.top - p.y); if (d < bd) { bd = d; best = u.uid; } } if (best) { if (best === this.target) this.foeInfo(best); else this.aim(best); }
  };
  private aim(uid: string) { this.target = uid; sfx('tap'); buzz(); const r = $('.ret svg', this.ui); r.animate([{ scale: 2 }, { scale: 1 }], { duration: 200 }); }
  private foeInfo(uid: string) { const u = this.sim.get(uid), d = u.en!; this.panel(`<h2>${esc(d.name)} <span class="tag red">Lv. ${u.lvl}</span></h2><p class="el">${esc(d.lore)}</p><p>Weak to ${d.weak.map(w => `${elIcon(w)} ${ELEMENTS[w].name}`).join(' &nbsp; ')}</p><p>HP ${Math.ceil(u.hp)} / ${u.maxHp} · Toughness ${Math.ceil(u.tough)} / ${u.maxTough}</p>`); }
  // ------------------------------------------------ ciclo
  private ms = (n: number) => new Promise<void>(r => { let left = n; let t0 = performance.now(); const f = (t: number) => { const d = Math.min(60, t - t0); t0 = t; if (!this.stage.paused) left -= d * this.stage.timeScale; left <= 0 ? r() : requestAnimationFrame(f); }; requestAnimationFrame(f); });
  async start(): Promise<Result> {
    this.stage.set(this, true); this.light(); this.build(); music(this.o.boss ? 'boss' : 'battle'); const w = $('#world'); w.addEventListener('pointerdown', this.onDown); w.addEventListener('pointerup', this.onUp); w.addEventListener('pointermove', this.onMovePt); w.addEventListener('pointercancel', this.onLost);
    for (const x of this.v.values()) { const d = x.u.side ? 1 : -1; x.a.p.x += d * 5; x.a.anim.play(x.u.side ? 'mobAtk' : 'dash'); void this.glide(x, x.home, 260); }
    this.big(this.set.ambush ? 'Ambush' : this.set.ambushed ? 'Ambushed' : this.o.boss ? 'First Reader' : 'They rise'); sfx('enter'); await this.ms(1100);
    const S = this.sim; let guard = 0;
    while (!S.over && !this.quit && guard++ < 900) {
      await this.doUlts(); if (S.over) break; const prev = S.next(); this.sync(); this.order(); await this.play(prev);
      const u = S.active; if (!u || u.side || S.over) { await this.ms(u?.side ? 0 : 60); continue; }
      const x = this.v.get(u.uid)!; this.onAlly(x); sfx('turn'); this.pick = 'basic'; if (S.get(this.target).dead) this.target = S.foes()[0].uid; if (!S.team().some(a => a.uid === this.ally) || this.ally === u.uid) this.ally = [...S.team()].sort((a, b) => (a === u ? 2 : a.hp / a.maxHp) - (b === u ? 2 : b.hp / b.maxHp))[0].uid;
      let done = false;
      while (!done && !S.over && !this.quit) {
        await this.doUlts(); if (S.over) break; if (S.active !== u) break; if (S.get(this.target).dead) this.target = S.foes()[0]?.uid; this.sync(); this.order();
        const kind = await this.choose(u); if (this.quit) break; if (this.ultQ.length) continue; done = true;
        const m = u.ch![kind]; this.sync(); const evs = S.act(kind, m.target === 'ally' ? this.ally : this.target); await this.play(evs); this.order();
      }
    }
    w.removeEventListener('pointerdown', this.onDown); w.removeEventListener('pointerup', this.onUp); w.removeEventListener('pointermove', this.onMovePt); w.removeEventListener('pointercancel', this.onLost); this.stage.timeScale = 1; const win = S.win && !this.quit; this.ui.classList.add('end'); $('.acts', this.ui).classList.add('hid'); let word: Banner | undefined;
    if (win) { for (const u of S.team()) this.v.get(u.uid)!.a.anim.rest('win'); const m = this.v.get(S.team()[Math.floor(S.team().length / 2)].uid)!; this.cset([m.home.x - 0.6, 2.2, m.home.z + 6.4], [m.home.x, 1.1, m.home.z], 4); sfx('win'); buzz('success'); $$('.bigw,.call', this.ui).forEach(e => e.remove()); word = banner('Laid to rest'); await this.ms(1250); } else if (!this.quit) { sfx('lose'); await this.ms(700); }
    this.ui.remove(); return { win, hp: S.units.filter(u => u.side === 0).map(u => u.dead ? 0 : u.hp / u.maxHp), stats: S.stats, quit: this.quit, word };
  }
  private auto() { const g = this.sim.suggest(); if (g.ult) { this.ultQ.push(g.ult); const m = this.sim.get(g.ult).ch!.ult; if (m.target === 'ally') this.ally = g.target; else if (m.target !== 'team') this.target = g.target; this.act?.({ kind: 'basic' }); return; } const m = this.sim.active!.ch![g.kind]; if (m.target === 'ally') this.ally = g.target; else if (m.target !== 'team' && m.target !== 'self') this.target = g.target; this.pick = g.kind; this.moves(); void this.ms(260).then(() => this.act?.({ kind: g.kind })); }
  private choose(u: Unit): Promise<'basic' | 'skill'> {
    return new Promise(r => { const a = $('.acts', this.ui); this.act = x => { this.act = undefined; a.classList.add('hid'); this.hintOn(false); this.picks(); this.lesson(''); r(x.kind); }; this.moves(); a.classList.remove('hid'); this.hintOn(true); if (save().set.auto) this.auto(); else if (this.o.tuto) this.tutorial(u); });
  }
  private hintOn(v: boolean) { $('.hint', this.ui).style.opacity = v ? '1' : '0'; }
  private tutorial(u: Unit) { const n = this.sim.stats.turns; const s = u.energy >= u.maxEnergy ? 'The portrait is burning. Tap it, then sign across the screen.' : n < 3 ? 'Tap the lit key to strike. The other spends a Signature Point and cuts deeper.' : 'The marks above an enemy are its weaknesses. Empty the white bar to break it.'; this.lesson(s); }
  private lesson(t: string) { $('.les', this.ui)?.remove(); if (t) this.ui.append(el(`<div class="les" style="position:absolute;left:2rem;right:.4rem;top:calc(var(--st) + 1.7rem);pointer-events:none"><div class="row" style="font-size:.42rem">${t}</div></div>`)); }
  private async doUlts() { while (this.ultQ.length && !this.sim.over) { const id = this.ultQ.shift()!, u = this.sim.get(id); if (u.dead || u.energy < u.maxEnergy) continue; if (this.sim.get(this.target).dead) this.target = this.sim.foes()[0]?.uid; const m = u.ch!.ult, top = $('#top'), calm = save().set.calm, cut = calm ? undefined : CUTS[u.id], tape = cut && wait(FLY + 60).then(() => load(cut)), film = calm ? undefined : FILMS[u.id]; let reel = film && !cut ? prepare(u.id, film, top) : undefined; mute(true); const set = await this.sign(u, cut, tape); const shot = await tape; if (shot) { this.ui.style.visibility = 'hidden'; if (!cut!.beats.some(b => 'say' in b)) setTimeout(() => this.say(u.id, 'ult'), 250); this.stage.paused = true; await show(cut!, shot, m.name, top, ELEMENTS[u.el].col, u.id, set, async () => { this.ui.style.visibility = ''; this.stand(m); this.stage.paused = this.paused; await this.stage.settle(4, 450); }); } else if (cut && film) reel = prepare(u.id, film, top); if (reel) { this.ui.style.visibility = 'hidden'; const R = await reel; this.stand(m); setTimeout(() => this.say(u.id, 'ult'), 300); await roll(this.stage, R, this, top); this.light(); this.ui.style.visibility = ''; } if (!shot && !reel) this.stand(m); mute(false); const evs = this.sim.ult(id, m.target === 'ally' ? this.ally : this.target); await this.play(evs.slice(Math.max(0, evs.findIndex(e => e.t === 'act')))); /* what comes before only spends the energy: showing it would give the wounds away */ this.sync(); this.order(); } }
  /** La "Firma": cut-in a tutto schermo, il giocatore firma con uno swipe. */
  private async sign(u: Unit, cut?: Cut, tape?: Promise<Loaded | undefined>): Promise<HTMLElement | undefined> {
    const c = u.ch!, E = ELEMENTS[u.el], skipIt = save().set.auto || save().set.calm; this.stage.paused = true; const calm = save().set.calm, card = $('.p', this.card(u.uid)).getBoundingClientRect(), all = $('#app').getBoundingClientRect(), veil = el('<div class="ultveil"></div>');
    const P = cut && await Promise.race([page(cut), wait(500).then(() => undefined)]), film = P && lay(cut!, P, $('#top'), E.col); // filmed: he signs on the first frame of the film itself
    const p = film ? undefined : new Portrait('bust', 'por'), o = el(`<div class="ult${film ? ' film' : ''}" style="--ec:${E.col}">${film ? '' : '<div class="rays"></div><div class="band"></div>'}<div class="nm" style="font-size:${Math.min(1.25, 13 / c.ult.name.length).toFixed(2)}rem">${ransom(c.ult.name, { cls: 'pop', bare: 0 })}<div class="q"><span>${esc(c.quote)}</span></div></div><div class="sg"><span class="x">✕</span><div class="ln"></div><i class="fg"></i><div class="fn">${esc(c.name)}</div><div class="hnt">Sign with your finger</div></div><svg class="trail"><path fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`);
    if (p) { o.querySelector('.band')!.after(p.cv); void p.set(c.id, { expr: 'shout' }); } o.style.zIndex = '30'; if (calm) { sfx('ult'); buzz('heavy'); $('#top').append(o); } else {
      sfx('page'); sfx('ult', 1, 1, Math.max(0, 1 - FLY / 1000)); buzz('light'); $('#top').append(veil); if (film) $('#top').append(film.box); else $('#top').append(o); // the swell of the sound is cut so that its blow falls on the landing
      await slam(film?.box ?? o, card, all); buzz('heavy'); if (film) $('#top').append(o); veil.remove(); const hit = film?.box ?? o; hit.animate([0, 1, 2, 3, 4].map(i => ({ translate: `${((i % 2 ? 1 : -1) * 0.16 * (1 - i / 4)).toFixed(3)}rem ${((i % 2 ? -1 : 1) * 0.22 * (1 - i / 4)).toFixed(3)}rem` })), { duration: 190 }); }
    const path = $('path', o) as unknown as SVGPathElement; let d = '', len = 0, lx = 0, ly = 0, x0 = 0, y0 = 0, on = false; const R = $('#app').getBoundingClientRect();
    await new Promise<void>(r => { let ok = false; const fin = () => { if (!ok) { ok = true; r(); } }; o.onpointerdown = e => { on = true; x0 = lx = e.clientX; y0 = ly = e.clientY; d = `M${lx - R.left} ${ly - R.top}`; len = 0; }; o.onpointermove = e => { if (!on) return; len += Math.hypot(e.clientX - lx, e.clientY - ly); lx = e.clientX; ly = e.clientY; d += `L${lx - R.left} ${ly - R.top}`; path.setAttribute('d', d); if (len > R.width * 0.42) { on = false; fin(); } }; o.onpointerup = () => { on = false; if (len > 60) fin(); }; setTimeout(fin, skipIt ? 1150 : 3000); });
    o.classList.add('signed'); sfx('sign'); buzz('heavy'); await wait(skipIt ? 260 : film ? 360 : 480);
    const L = film && await tape; if (L) { o.classList.add('gone'); sfx('rip'); await film!.open(L, Math.hypot(lx - x0, ly - y0) > 40 ? Math.atan2(ly - y0, lx - x0) : 0.12); this.stage.paused = this.paused; o.remove(); return film!.box; } film?.box.remove();
    o.append(el('<div class="flashw"></div>')); o.classList.add('off'); this.stage.paused = this.paused; await wait(150); p?.stop(); o.remove(); return undefined;
  }
  // ------------------------------------------------ riproduzione eventi
  private glide(x: Vu, to: THREE.Vector3, ms: number) { const a = x.a.p.clone(); return new Promise<void>(r => { let t = 0; const f = () => { if (!this.stage.paused) t += 16.7 * this.stage.timeScale; const k = Math.min(1, t / ms), e = 1 - Math.pow(1 - k, 3); x.a.p.lerpVectors(a, to, e); x.a.p.y = Math.sin(k * Math.PI) * 0.35; k < 1 ? requestAnimationFrame(f) : (x.a.p.y = to.y, r()); }; f(); }); }
  private big(w: string) { const d = readMs(w); $$('.bigw', this.ui).forEach(e => e.remove()); this.ui.append(el(`<div class="bigw" style="--d:${d}ms;font-size:${Math.min(1.9, 11.5 / w.length).toFixed(2)}rem">${ransom(w, { bare: 0 })}</div>`)); const e = this.ui.lastElementChild!; setTimeout(() => e.remove(), d); }
  /** Spoken in Japanese, written in English. Plain blows and wounds go without a caption. */
  private say(id: string, cue: Cue) { voice(id, cue); const l = DOSSIER[id]?.voice[cue]; if (!l || cue === 'basic' || cue === 'hurt') return; const d = readMs(l[1], cue === 'ult' ? 3000 : 2400), e = el(`<div class="subt c-${cue}" style="--d:${d}ms"><span>${esc(l[1])}</span></div>`), top = $('#top'); for (const o of $$('.subt')) top.removeChild(o); top.append(e); setTimeout(() => { if (e.isConnected) top.removeChild(e); }, d); }
  private call(name: string, foe: boolean) { $$('.call', this.ui).forEach(e => e.remove()); const e = el(`<div class="call ${foe ? 'f' : ''}"><div>${esc(name)}</div></div>`); this.ui.append(e); setTimeout(() => e.remove(), 1700); }
  private num(x: Vu, t: string, cls = '', col = '', at?: THREE.Vector3) { const p = this.stage.project(at ?? x.a.bone('C_Head', this.tv).add(new V(rnd(0.7), 0.1 - Math.random() * 0.5, 0.4))), e = el(`<div class="dmg ${cls}" style="--x:${p.x.toFixed(0)}px;--y:${p.y.toFixed(0)}px;${col ? `color:${col}` : ''}">${t}</div>`); this.ui.append(e); setTimeout(() => e.remove(), cls === 'tx' ? 1500 : 1050); }
  private async play(evs: Ev[]) {
    let i = 0; while (i < evs.length) { const e = evs[i]; if (e.t === 'act' && e.kind === 'ult' && !this.v.get(e.u)!.u.side) { let j = i + 1; while (j < evs.length && !['turn', 'end'].includes(evs[j].t)) j++; await this.verdict(e, evs.slice(i + 1, j)); i = j; } else if (e.t === 'act') { let j = i + 1; while (j < evs.length && !['act', 'turn', 'end'].includes(evs[j].t)) j++; await this.action(e, evs.slice(i + 1, j)); i = j; } else { await this.one(e); i++; } }
    this.sync();
  }
  /** Who an Ultimate is about to fall on, before the rules have spoken. */
  private struck(m: Move): Vu[] { const f = this.sim.foes(), k = Math.max(0, f.findIndex(x => x.uid === this.target)); return (m.target === 'foe' ? [f[k]] : m.target === 'blast' ? [f[k], f[k - 1], f[k + 1]] : m.target === 'foes' ? f : []).filter(Boolean).map(x => this.v.get(x.uid)!); }
  /** Under the last flash of the film: nobody stands in front of those who are about to be struck out, and the camera is already there. */
  private stand(m: Move) {
    const f = this.struck(m); if (f.length) { this.solo = new Set(); for (const x of this.v.values()) if (!x.u.side) (x.a.u.alpha as { value: number }).value = 0; const X = f.map(x => x.home.x), l = Math.min(...X), r = Math.max(...X), h = Math.max(...f.map(x => x.h)), z = f.reduce((n, x) => n + x.home.z, 0) / f.length, d = Math.max(3.3 * h, (r - l + 1.5) * 2.2), c = (l + r) / 2; this.cset([c - d * 0.14, 0.9 + d * 0.15, z + d], [c, h * 0.4, z], 7); } else this.wide(6);
    this.cp.copy(this.tp); this.ct.copy(this.tt);
  }
  /** The film has already dealt the blow: here it only shows. A red tear across each foe, one number, and whoever cast it is not on stage. */
  private async verdict(e: Extract<Ev, { t: 'act' }>, all: Ev[]) {
    type Act = Extract<Ev, { t: 'act' }>; const G: { act: Act; rest: Ev[] }[] = [{ act: e, rest: [] }]; let g = G[0]; // a companion's answer to a break comes in the middle of our blows: each to their own
    for (const x of all) { if (x.t === 'act') { G.push(g = { act: x, rest: [] }); continue; } if (x.t === 'hit') g = [...G].reverse().find(q => q.act.u === x.from) ?? g; g.rest.push(x); }
    const a = this.v.get(e.u)!, calm = save().set.calm, ours = (x: Ev) => !('u' in x) || !this.v.get(x.u)?.u.side, foes = e.targets.map(t => this.v.get(t)!).filter(x => x?.u.side), hits = G[0].rest.filter(x => x.t === 'hit'), of = (f: Vu) => hits.filter(h => h.u === f.u.uid), hurt = foes.filter(f => of(f).length);
    if (hurt.length) {
      const over = (n: number) => { for (const f of hurt) f.a.group.traverse(o => { o.renderOrder += n; }); }; if (!calm) { over(11); this.update(0); /* the camera has just been put there: measure from where it is */ const far = Math.max(...hurt.map(f => -this.tv.copy(f.home).applyMatrix4(this.cam.matrixWorldInverse).z)) + 1.1, c = this.cam; this.dark.dim(0.66, Math.min(0.999, (c.far + c.near) / (c.far - c.near) - 2 * c.far * c.near / ((c.far - c.near) * far))); }
      await this.ms(150); const wide = hurt.length > 1 ? 1.6 : 1.62;
      await Promise.all(hurt.map(async (f, i) => {
        await this.ms(i * 90); const at = f.a.bone('C_Chest', new V()), T = this.tears[i], tilt = 0.17 + rnd(0.06), dead = G[0].rest.some(x => x.t === 'ko' && x.u === f.u.uid);
        sfx('slash', 0.8); if (T) T.start(this.cam, at, 0.36 * f.h, Math.min(7.6, f.h * wide), tilt, f.a.u, calm ? 0 : 0.11 * f.h, dead); await this.ms(OPEN * 1000); this.wound(f, of(f), at, tilt, !T, hurt.length > 1); if (!calm) this.shatter(f, at, tilt, hurt.length > 1, i);
      }));
      if (!calm) { // two impact frames while time stands still: white on black, then black on red. Then the dark breaks up and the field comes back
        const s = this.stage.timeScale, m = hurt[0].a.bone('C_Chest', new V()).project(this.cam), ink = (a: string, b: string) => this.dark.frame(a, b, hurt.length > 1 ? 0.5 : m.x * 0.5 + 0.5, m.y * 0.5 + 0.5, this.cam.aspect); this.stage.timeScale = 0.05;
        ink('#120d14', '#f4ead6'); for (const f of hurt) f.a.flash('#ffffff', 1); await wait(65); ink('#e5342b', '#120d14'); for (const f of hurt) f.a.flash('#120d14', 1); await wait(75); ink('#120d14', '#e5342b'); this.dark.go(); this.stage.timeScale = s; }
      const t0 = performance.now(); if (!calm) void this.bleed(hurt);
      await this.ms(570); const kos: Promise<void>[] = []; for (const x of G[0].rest) if (!ours(x) && x.t !== 'hit') { if (x.t === 'ko') kos.push(this.one(x, true)); else if (!('u' in x && this.v.get(x.u)?.u.dead)) await this.one(x, true); } await Promise.all(kos);
      await this.ms(Math.max(0, (END - OPEN) * 1000 - (performance.now() - t0) * this.stage.timeScale)); if (!calm) over(-11); this.solo = undefined; this.wide(6);
    } else { this.solo = undefined; sfx('buff'); this.fx.add('ring', a.home.clone().setY(0.1), a.col, { s0: 0.6, s1: 4, d: 0.6, flat: true }); }
    const mine = G[0].rest.filter(ours); if (mine.some(x => 'u' in x)) { await this.ms(hurt.length ? 260 : 120); for (const x of mine) await this.one(x, true); await this.ms(300); }
    for (const q of G.slice(1)) if (!q.act.targets.every(t => this.v.get(t)?.a.u.gone.value)) await this.action(q.act, q.rest);
    this.sync();
  }
  /** Everything that flies when it opens: thin cuts that crack out of the first, ink, letters and paper thrown at the lens, a wave on the ground, the whole screen shoved along the line. */
  private shatter(d: Vu, at: THREE.Vector3, tilt: number, many: boolean, i: number) {
    const k = d.h / 1.75, Q = this.cam.quaternion, R = new V(1, 0, 0).applyQuaternion(Q), U2 = new V(0, 1, 0).applyQuaternion(Q), F = new V(0, 0, 1).applyQuaternion(Q), c = Math.cos(tilt), s = Math.sin(tilt), along = (u: number, o: number, f = 0.5) => at.clone().addScaledVector(R, u * c - o * s).addScaledVector(U2, u * s + o * c).addScaledVector(F, f * d.h * 0.6), fly = (x: number, y: number, z: number): [number, number, number] => [R.x * x + U2.x * y + F.x * z, R.y * x + U2.y * y + F.y * z, R.z * x + U2.z * y + F.z * z];
    this.kick = { v: many ? 0.75 : 1, t: 0, z: many ? 0.5 : 1, x: c, y: s }; this.shake = Math.max(this.shake, many ? 1.2 : 1.6);
    this.ui.animate([0, 1, 2, 3, 4, 5, 6].map(n => ({ translate: `${((n % 2 ? 1 : -1) * 0.34 * (1 - n / 6)).toFixed(3)}rem ${((n % 2 ? -1 : 1) * 0.1 * (1 - n / 6)).toFixed(3)}rem` })), { duration: 340 });
    for (const [n, a, w, o] of (many ? [[i, -0.17, 0.62, -0.24]] : [[0, 0.13, 0.95, 0.24], [1, -0.16, 1.05, -0.24], [2, 0.2, 0.6, -0.44], [3, -0.08, 0.55, 0.44]]) as [number, number, number, number][]) void this.ms(20 + n % 4 * (many ? 0 : 46)).then(() => this.cracks[n % 4]?.start(this.cam, along(rnd(0.5) * k, o * d.h), 0.3 * d.h, w * d.h * 1.35, tilt + a + rnd(0.08), undefined, 0, false, true));
    const N = many ? 16 : 40; for (let j = 0; j < N; j++) { const u = rnd(2.4) * k, o = j % 2 ? 1 : -1, v = 2.5 + Math.random() * 5, q = j % 8; this.fx.add(q < 3 ? 'drop' : q < 5 ? 'shard' : q < 7 ? 'glyph' : 'page', along(u, o * 0.12 * k), q < 2 ? '#120d14' : q < 4 ? '#e5342b' : q === 4 ? '#ffffff' : q === 5 ? '#e5342b' : '#f4ead6', { s0: (0.14 + Math.random() * 0.26) * k, s1: 0.04, d: 0.5 + Math.random() * 0.55, g: -10, r: Math.random() * 6, vr: rnd(20), v: fly(u * 3.2, o * v, Math.random() * 3) }); }
    for (let j = 0; j < (many ? 2 : 5); j++) { const o = j % 2 ? 1 : -1; this.fx.add('page', along(o * (0.7 + Math.random() * 0.6) * k, rnd(1) * k), '#f4ead6', { s0: 0.2 * k, s1: 0.42 * k, d: 0.5 + Math.random() * 0.2, g: -3, r: Math.random() * 6, vr: rnd(16), fade: false, v: fly(o * (1.4 + Math.random() * 2), rnd(5), 8 + Math.random() * 3) }); } // these pass right by the lens
    for (let j = 0; j < (many ? 3 : 6); j++) this.fx.add('line', along(rnd(3) * k, (j % 2 ? 1 : -1) * (0.42 + Math.random() * 0.6) * k), j % 3 ? '#f4ead6' : '#e5342b', { s0: (1.2 + Math.random() * 1.6) * k, s1: 0.4, d: 0.22 + Math.random() * 0.14, r: tilt + rnd(0.12), v: fly((j % 2 ? 1 : -1) * 13 * c, (j % 2 ? 1 : -1) * 13 * s, 0) });
    const G = d.home.clone().setY(0.07); this.fx.add('ring', G, '#f4ead6', { s0: 0.6 * k, s1: 6.5 * k, d: 0.5, flat: true }); this.fx.add('ring', G, '#e5342b', { s0: 0.3 * k, s1: 4.6 * k, d: 0.62, flat: true });
  }
  /** While it stays open, it runs: red drops down, letters and embers up. */
  private async bleed(L: Vu[]) { const at = L.map(f => f.a.bone('C_Chest', new V())), n = L.length > 1 ? 1 : 3; for (let i = 0; i < 13; i++) { await this.ms(42); L.forEach((f, j) => { const k = f.h / 1.75; for (let q = 0; q < n; q++) { const u = i % 3 === q % 3; this.fx.add(u ? (q ? 'glyph' : 'cross') : 'drop', at[j].clone().add(new V(rnd(2) * k, rnd(0.2), 0.5 * k)), u ? (i % 2 ? '#e5342b' : '#f4ead6') : '#e5342b', { s0: (0.1 + Math.random() * 0.12) * k, s1: 0, d: 0.6 + Math.random() * 0.4, g: u ? 1.5 : -8, r: u ? Math.random() * 6 : 0, vr: u ? rnd(8) : 0, v: [rnd(1.2), u ? 1.2 + Math.random() * 1.4 : 0.2, 0.3] }); } }); } }
  /** The tear opens: that is the moment it hurts. Everything the Ultimate did to this foe, in one figure. */
  private wound(d: Vu, h: Extract<Ev, { t: 'hit' }>[], at: THREE.Vector3, tilt: number, bare: boolean, many: boolean) {
    const crit = h.some(x => x.crit), sum = h.reduce((n, x) => n + x.dmg, 0), k = d.h / 1.75; d.a.flash('#ffffff', 1); if (d.a.anim.clip !== 'ko') d.a.anim.play('mobHit'); if (bare) this.fx.slash(at, '#e5342b', tilt, 4 * k);
    const R = new V(1, 0, 0).applyQuaternion(this.cam.quaternion), U2 = new V(0, 1, 0).applyQuaternion(this.cam.quaternion), F = new V(0, 0, 1).applyQuaternion(this.cam.quaternion), c = Math.cos(tilt), s = Math.sin(tilt);
    for (let i = 0; i < 16; i++) { const u = rnd(2) * k, o = i % 2 ? 1 : -1, v = 1.6 + Math.random() * 3; this.fx.add(i % 5 === 0 ? 'page' : i % 5 < 3 ? 'drop' : 'shard', at.clone().addScaledVector(R, u * c).addScaledVector(U2, u * s + o * 0.1).addScaledVector(F, 0.45 * d.h), i % 5 === 0 ? '#f4ead6' : i % 5 < 3 ? '#120d14' : '#e5342b', { s0: (0.12 + Math.random() * 0.2) * k, s1: 0, d: 0.45 + Math.random() * 0.35, g: -8, r: Math.random() * 6, vr: rnd(16), v: [R.x * u * 2.4 + F.x, o * v, R.z * u * 2.4 + F.z] }); }
    this.shake = Math.max(this.shake, 1.1); sfx('rip'); sfx('crit'); buzz('heavy'); this.num(d, sum + (crit ? '!' : ''), 'cr' + (many ? '' : ' ut'), crit ? '#ffe14a' : '#fff', at.clone().addScaledVector(U2, (many ? 0.36 : 0.42) * d.h).addScaledVector(R, 0.12 * d.h)); this.sync();
  }
  private async action(e: Extract<Ev, { t: 'act' }>, rest: Ev[]) {
    const a = this.v.get(e.u)!, u = a.u, foes = e.targets.map(t => this.v.get(t)!).filter(Boolean), main = foes[0], off = main && main.u.side !== u.side, ranged = e.anim === 'cast' || (e.all && e.kind === 'ult'), dir = u.side ? -1 : 1, clip = e.anim, C = clipOf(u.id, clip), D = C.dur * 1000, calm = save().set.calm;
    if (!u.side && !(e.kind === 'ult' && !calm)) this.say(u.id, e.kind as Cue);
    if (e.kind === 'ult') { /* the film already said it */ } else if (e.kind !== 'basic') this.call(e.move, u.side === 1); else sfx('turn');
    const big = e.kind === 'ult', self = !off; if (off && !u.side) this.solo = new Set([e.u]);
    if (self) { this.onAlly(a); } else if (e.all) { u.side ? this.wide(6) : this.cset([-2.6, 3.6, 8.6], [0.7, 0.8, -2], 7); } else u.side ? this.cset([main.home.x - 2.4, 3.2, main.home.z + 7], [main.home.x + 0.4, 0.9, main.home.z - 1.4], 7) : this.between(a, main, (big ? 0.9 : 1) * (main.h > 3 ? 1.95 : 1));
    if (off && !ranged) { const to = e.all ? new V(0.2 * dir, 0, u.side ? 0.6 : -0.9) : main.home.clone().add(new V(-dir * (1.15 + (main.h > 3 ? 0.7 : 0)), 0, 0.35 * dir)); if (!u.side) { a.a.anim.play('dash'); sfx('dash'); for (let k = 0; k < 5; k++) this.fx.add('line', a.a.p.clone().add(new V(rnd(), 0.4 + Math.random() * 1.4, 0.2)), k % 2 ? a.col : '#120d14', { s0: 1.8, s1: 0.3, d: 0.3, r: 0.5 }); } await this.glide(a, to, u.side ? 200 : 150); }
    a.a.anim.play(clip); if (ranged && !self) for (let k = 0; k < 10; k++) this.fx.add(ELFX[u.el], a.a.p.clone().add(new V(rnd(1.6), Math.random() * 2.2, 0.2)), a.col, { s0: 0.1, s1: 0.5, d: 0.45, v: [0, 1.6, 0], r: Math.random() * 6 });
    await this.ms((C.hit ?? D * 0.00038) * 1000); if (off && !ranged) sfx('slash');
    const hits = rest.filter(x => x.t === 'hit').length; let seen = 0, chain = 0;
    if (off && ranged) for (const f of foes) { this.fx.add('ring', f.home.clone().setY(0.08), a.col, { s0: 0.5, s1: 3.4, d: 0.5, flat: true }); for (let k = 0; k < 5; k++) this.fx.add(ELFX[u.el], f.home.clone().add(new V(rnd(1.4), 2.6 + Math.random(), 0.2)), a.col, { s0: 0.7, s1: 0.3, d: 0.3, v: [0, -7, 0], r: Math.random() * 6 }); }
    const group = foes.length > 1; for (const x of rest) {
      if (x.t === 'hit') { this.hit(x, a, big, clip); seen++; chain++; if (group && chain % foes.length) continue; if (!calm && (x.crit || big)) { const ts = this.stage.timeScale; this.stage.timeScale = 0.06; await wait(big ? 70 : 55); this.stage.timeScale = ts; } if (seen < hits) await this.ms(group ? 130 : 105); } else await this.one(x, true);
    }
    this.sync(); if (self) { this.fx.add('ring', a.home.clone().setY(0.1), a.col, { s0: 0.6, s1: 4, d: 0.6, flat: true }); }
    await this.ms(self ? 420 : big ? 420 : 240); if (off && !ranged && !u.dead) { await this.glide(a, a.home, 190); } else if (!u.dead) a.a.p.copy(a.home); this.solo = undefined; if (u.side || this.sim.active?.uid !== u.uid) this.wide(6);
  }
  private hit(x: Extract<Ev, { t: 'hit' }>, a: Vu, big: boolean, clip: string) {
    const d = this.v.get(x.u)!, col = d.u.side ? a.col : '#e5342b', at = d.a.bone('C_Chest', new V()).add(new V(rnd(0.3), rnd(0.3), 0.3)); d.a.flash('#ffffff', 1); if (!d.u.dead && d.a.anim.clip !== 'ko') d.a.anim.play(d.u.side ? 'mobHit' : 'hit');
    this.fx.impact(at, col, (x.crit ? 1.35 : 1) * (big ? 1.3 : 0.95)); if (clip === 'slash' || clip === 'thrust') this.fx.slash(at, col, clip === 'thrust' ? 0.4 + rnd(0.5) : rnd(2.4), 2.4 + (big ? 1 : 0)); if (clip === 'smash') this.fx.add('ring', d.a.p.clone().setY(0.08), '#120d14', { s0: 0.6, s1: 4, d: 0.36, flat: true }); this.fx.spray(ELFX[x.el], at, col, 5, 4, { s0: 0.24 });
    if (!d.u.side && x.last && (x.crit || d.u.hp < d.u.maxHp * 0.35 || Math.random() < 0.45)) voice(d.u.id, 'hurt'); this.shake = Math.max(this.shake, big ? 1 : x.crit ? 0.8 : 0.45); sfx(x.crit ? 'crit' : 'hit'); if (x.last) buzz(x.crit || big ? 'heavy' : 'medium'); this.num(d, x.dmg + (x.crit ? '!' : ''), x.crit ? 'cr' : x.weak || !d.u.side ? '' : 'sm', d.u.side ? (x.crit ? '#ffe14a' : x.weak ? '#fff' : '#cfc3cf') : '#ff8a7a'); this.syncOne(d, x.tough);
  }
  private syncOne(d: Vu, tough: number) { void tough; void d; this.sync(); }
  private async one(e: Ev, inAct = false) {
    const x = 'u' in e ? this.v.get(e.u) : undefined;
    switch (e.t) {
      case 'dot': this.num(x!, String(e.dmg), 'sm', ELEMENTS[e.el].fx); x!.a.flash(ELEMENTS[e.el].fx, 0.8); this.fx.spray(ELFX[e.el], x!.a.p.clone().setY(x!.h / 2), ELEMENTS[e.el].fx, 7, 3); sfx('debuff'); this.sync(); await this.ms(320); break;
      case 'break': { this.big('Break'); sfx('break'); buzz('heavy'); this.shake = 1.2; const at = x!.a.p.clone().setY(x!.h / 2); this.fx.spray('shard', at, '#ffffff', 16, 9, { s0: 0.5 }); this.fx.add('ring', at, ELEMENTS[e.el].fx, { s0: 0.5, s1: 7, d: 0.5 }); this.fx.add('burst', at, '#120d14', { s0: 1, s1: 5, d: 0.28 }); x!.a.anim.rest('mobBreak'); x!.a.anim.play('mobBreak'); if (!save().set.calm) { const t = this.stage.timeScale; this.stage.timeScale = 0.05; await wait(110); this.stage.timeScale = t; } await this.ms(240); break; }
      case 'recover': x!.a.anim.rest('mob'); this.num(x!, 'Rises again', 'tx'); this.sync(); await this.ms(200); break;
      case 'heal': this.num(x!, '+' + e.v, 'he'); for (let i = 0; i < 6; i++) this.fx.add('cross', x!.a.p.clone().add(new V(rnd(1.2), Math.random() * 1.6, 0.3)), '#8df08d', { s0: 0.1, s1: 0.5, d: 0.6, v: [0, 1.4, 0] }); sfx('heal'); this.sync(); await this.ms(inAct ? 70 : 220); break;
      case 'shield': this.num(x!, 'Shield', 'tx', '#8fd8ff'); this.fx.add('ring', x!.a.p.clone().setY(1), '#8fd8ff', { s0: 0.4, s1: 3, d: 0.5 }); sfx('shield'); this.sync(); await this.ms(70); break;
      case 'buff': { const g = e.v > 0 && e.k !== 'vuln' && e.k !== 'dot'; this.num(x!, BN[e.k]?.[g ? 0 : 1] ?? e.k, 'tx', g ? '#ffe14a' : '#e0a3ff'); this.fx.add(g ? 'line' : 'splat', x!.a.p.clone().add(new V(0, 1, 0.3)), g ? '#ffe14a' : '#8a3fc4', { s0: 0.3, s1: 1.6, d: 0.4, r: 1.57 }); sfx(g ? 'buff' : 'debuff'); await this.ms(60); break; }
      case 'ko': { const v = x!; this.sync(); sfx('ko'); if (v.u.side) { v.a.flash('#ffffff', 1); this.fx.spray('glyph', v.a.p.clone().setY(v.h / 2), '#120d14', 12, 6, { s0: 0.6, g: -3 }); this.fx.spray('page', v.a.p.clone().setY(v.h / 2), '#f4ead6', 7, 5, { s0: 0.6, g: -3 }); const g = v.a.u.gone as { value: number }; const f = () => { g.value = Math.min(1, g.value + 0.045); g.value < 1 ? requestAnimationFrame(f) : (v.a.group.visible = false); }; f(); } else { v.a.anim.play('ko'); } await this.ms(180); break; }
      case 'revive': this.big('Not like this'); x!.a.flash('#c06bff', 1); sfx('heal'); this.sync(); await this.ms(420); break;
      case 'skip': this.num(x!, e.why, 'tx', '#8fb6ff'); this.fx.spray('shard', x!.a.p.clone().setY(1), '#8fb6ff', 10, 5); sfx('break'); await this.ms(420); break;
      case 'charge': { this.call(e.move + '…', true); sfx('charge'); this.cset([x!.home.x - 1.8, 2.4, x!.home.z + 8], [x!.home.x, x!.h * 0.55, x!.home.z], 4); for (let i = 0; i < 26; i++) { const q = Math.random() * 6.28; this.fx.add('glyph', x!.home.clone().add(new V(Math.cos(q) * 3, 2 + Math.sin(q) * 2.4, 0.4)), i % 2 ? '#e3b04b' : '#e5342b', { s0: 0.7, s1: 0.1, d: 0.9, v: [-Math.cos(q) * 3, -Math.sin(q) * 2.4, 0] }); await this.ms(30); } this.num(x!, 'Break it before its next turn!', 'tx', '#ffe14a'); await this.ms(500); this.wide(); break; }
      case 'sp': case 'energy': this.sync(); break;
    }
  }
}
const BN: Record<string, [string, string]> = { atk: ['Attack ↑', 'Attack ↓'], def: ['Defence ↑', 'Defence ↓'], spd: ['Speed ↑', 'Speed ↓'], crit: ['Critical ↑', 'Critical ↓'], dmg: ['Damage ↑', 'Damage ↓'], vuln: ['Exposed', 'Exposed'], dot: ['Damage over time', 'Damage over time'], advance: ['Your turn', ''], delay: ['', 'Delayed'], freeze: ['', 'Frozen'], taunt: ['Taunt', ''] };
const SH: Record<string, string> = { atk: 'ATK', def: 'DEF', spd: 'SPD', crit: 'CRT', dmg: 'DMG', vuln: 'EXP', taunt: 'TNT', dot: 'DOT', freeze: 'FRZ' };
const chips = (u: Unit) => { const m = new Map<string, number>(); for (const b of u.buffs) m.set(b.k, (m.get(b.k) ?? 0) + (b.k === 'vuln' || b.k === 'dot' ? -1 : b.v)); return [...m].slice(0, 3).map(([k, v]) => `<b class="${v < 0 ? 'd' : ''}">${SH[k] ?? k}${k === 'dot' || k === 'vuln' || k === 'taunt' ? '' : v > 0 ? '↑' : '↓'}</b>`).join(''); };
/** Schermata di fine battaglia. */
export async function results(win: boolean, o: { hero: string; title?: string; rows: [string, string, string][]; buttons?: string[] }): Promise<number> {
  const s = screen(`${astrolabe()}<div class="slab"></div><div class="h">${ransom(o.title ?? (win ? 'It Is Quiet' : 'Struck Out'), { cls: 'pop', bare: 0.1 })}</div><div class="inf">${o.rows.map((r, i) => `<div class="row" style="--i:${i}">${icon(r[0])}${esc(r[1])}<b>${esc(r[2])}</b></div>`).join('')}</div><div class="bot">${(o.buttons ?? ['Continue']).map((b, i) => `<button class="btn ${i ? 'bone' : win ? 'red' : 'gold'}">${b}</button>`).join('')}</div>`, 'res dots ' + (win ? '' : 'lose'));
  const p = new Portrait('bust', 'por'); s.el.querySelector('.slab')!.after(p.cv); void p.set(o.hero, { expr: win ? 'smirk' : 'hurt' });
  const i = await new Promise<number>(r => $$('.bot .btn', s.el).forEach((b, k) => tap(b, () => r(k)))); p.stop(); s.close(); return i;
}
