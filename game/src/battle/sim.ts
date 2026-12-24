// Regole di battaglia pure (nessuna grafica): ordine d'azione, Punti Firma, Tenacia/Rottura, energia.
import { CHAR, ELEMENTS, type CharData, type Eff, type Element, type Move } from '../data/characters';
import { ENEMIES, ENEMY_LVL_ATK, ENEMY_LVL_HP, type EnemyData, type EnemyMove } from '../data/enemies';
import { LEVEL } from '../data/economy';
import type { GlossK } from '../data/story';
import type { Rng } from '../core/rng';

export interface Buff { k: string; v: number; turns: number; src: string; el?: Element }
export interface Unit {
  uid: string; id: string; name: string; side: 0 | 1; slot: number; el: Element; lvl: number; ch?: CharData; en?: EnemyData;
  hp: number; maxHp: number; shield: number; atk: number; def: number; spd: number; crit: number; energy: number; maxEnergy: number;
  tough: number; maxTough: number; broken: boolean; av: number; buffs: Buff[]; frozen: boolean; charging: boolean; dead: boolean; turns: number;
}
export type Ev =
  | { t: 'turn'; u: string } | { t: 'act'; u: string; move: string; kind: 'basic' | 'skill' | 'ult' | 'follow' | 'enemy'; anim: string; targets: string[]; all: boolean }
  | { t: 'hit'; u: string; from: string; dmg: number; crit: boolean; weak: boolean; el: Element; last: boolean; shield: number; tough: number } | { t: 'break'; u: string; el: Element }
  | { t: 'dot'; u: string; dmg: number; el: Element } | { t: 'heal'; u: string; v: number } | { t: 'shield'; u: string; v: number } | { t: 'buff'; u: string; k: string; v: number }
  | { t: 'energy'; u: string } | { t: 'sp'; v: number } | { t: 'ko'; u: string } | { t: 'revive'; u: string } | { t: 'skip'; u: string; why: string } | { t: 'charge'; u: string; move: string }
  | { t: 'recover'; u: string } | { t: 'end'; win: boolean };
export interface Setup { free?: boolean; team: { id: string; lvl: number; dupes: number; hp?: number }[]; foes: { id: string; lvl: number }[]; gloss?: { k: GlossK; v: number }[]; ambush?: boolean; ambushed?: boolean }

export function charStats(c: CharData, lvl: number, dupes: number) { const m = (1 + LEVEL.growth * (lvl - 1)) * (1 + LEVEL.dupe * dupes); return { hp: Math.round(c.base.hp * m), atk: Math.round(c.base.atk * m), def: Math.round(c.base.def * m), spd: c.base.spd, crit: c.base.crit }; }

export class Battle {
  units: Unit[] = []; sp = 3; readonly maxSp = 5; ev: Ev[] = []; active?: Unit; over = false; win = false; stats = { breaks: 0, ults: 0, dmg: 0, turns: 0, crits: 0 };
  private basics = 0; private saved = false; private g: Partial<Record<GlossK, number>> = {}; /** test edition: ultimates never run dry */ readonly free: boolean; private spent = new Set<string>();
  constructor(set: Setup, private r: Rng) { this.free = !!set.free;
    for (const x of set.gloss ?? []) this.g[x.k] = (this.g[x.k] ?? 0) + x.v;
    const G = this.g;
    set.team.forEach((t, i) => {
      const c = CHAR[t.id], s = charStats(c, t.lvl, t.dupes), max = Math.round(s.hp * (1 + (G.hp ?? 0)));
      this.units.push({ uid: 'a' + i, id: c.id, name: c.name, side: 0, slot: i, el: c.el, lvl: t.lvl, ch: c, hp: Math.max(1, Math.round(max * (t.hp ?? 1))), maxHp: max, shield: Math.round(max * (G.shield ?? 0)), atk: s.atk * (1 + (G.atk ?? 0)), def: s.def, spd: s.spd * (1 + (G.spd ?? 0)), crit: s.crit + (G.crit ?? 0), energy: set.free ? c.energy : Math.min(c.energy, c.energy * 0.3 + (G.ult ?? 0)), maxEnergy: c.energy, tough: 0, maxTough: 0, broken: false, av: 0, buffs: [], frozen: false, charging: false, dead: false, turns: 0 });
    });
    set.foes.forEach((e, i) => {
      const d = ENEMIES[e.id], hp = Math.round(d.hp * (1 + ENEMY_LVL_HP * (e.lvl - 1)));
      this.units.push({ uid: 'b' + i, id: d.id, name: d.name, side: 1, slot: i, el: d.el, lvl: e.lvl, en: d, hp, maxHp: hp, shield: 0, atk: d.atk * (1 + ENEMY_LVL_ATK * (e.lvl - 1)), def: d.def * (1 + 0.09 * (e.lvl - 1)), spd: d.spd, crit: 0.05, energy: 0, maxEnergy: 0, tough: d.tough * (1 - Math.min(0.8, G.first ?? 0)), maxTough: d.tough, broken: false, av: 0, buffs: [], frozen: false, charging: false, dead: false, turns: 0 });
    });
    this.sp = Math.min(this.maxSp, 3 + (G.sp ?? 0));
    for (const u of this.units) u.av = (10000 / this.spd(u)) * (0.94 + this.r() * 0.12) * (set.ambush && u.side === 0 ? 0.35 : set.ambushed && u.side === 1 ? 0.35 : 1);
    if (set.ambush) for (const f of this.foes()) f.tough = Math.max(1, f.tough - 10);
    const op = this.team().find(u => u.ch?.passive.k === 'opening'); if (op) for (const u of this.team()) this.gain(u, op.ch!.passive.v);
  }
  get(uid: string) { return this.units.find(u => u.uid === uid)!; }
  team = () => this.units.filter(u => u.side === 0 && !u.dead);
  foes = () => this.units.filter(u => u.side === 1 && !u.dead);
  sum(u: Unit, k: string) { let s = 0; for (const b of u.buffs) if (b.k === k) s += b.v; return s; }
  spd(u: Unit) { return u.spd * Math.max(0.4, 1 + this.sum(u, 'spd')); }
  private passive(u: Unit, k: string) { return u.ch?.passive.k === k ? u.ch.passive.v : 0; }
  private out(): Ev[] { const e = this.ev; this.ev = []; return e; }
  /** Anteprima della linea d'azione: chi muove, in ordine. */
  order(n = 7): Unit[] {
    const l = this.units.filter(u => !u.dead).map(u => ({ u, av: u === this.active ? 0 : u.av })), o: Unit[] = [];
    while (o.length < n && l.length) { l.sort((a, b) => a.av - b.av); const x = l[0]; o.push(x.u); x.av += 10000 / this.spd(x.u); }
    return o;
  }
  /** Avanza fino al prossimo turno. Se tocca a un nemico, agisce da solo. */
  next(): Ev[] {
    if (this.over) return this.out();
    const u = this.units.filter(x => !x.dead).sort((a, b) => a.av - b.av || a.side - b.side)[0], dt = u.av;
    for (const x of this.units) if (!x.dead) x.av -= dt;
    this.active = u; this.spent.delete(u.uid); this.stats.turns++; u.turns++; this.ev.push({ t: 'turn', u: u.uid });
    for (const b of [...u.buffs]) if (b.k === 'dot' && !u.dead) { const d = Math.max(1, Math.round(b.v * (1 + (u.side === 1 ? this.g.dot ?? 0 : 0)))); this.ev.push({ t: 'dot', u: u.uid, dmg: d, el: b.el ?? 'nerofumo' }); this.lose(u, d); }
    if (u.dead) { this.finish(u); return this.out(); }
    if (u.broken) { u.broken = false; u.tough = u.maxTough; this.ev.push({ t: 'recover', u: u.uid }); }
    if (u.frozen) { u.frozen = false; this.ev.push({ t: 'skip', u: u.uid, why: 'Frozen' }); this.finish(u); u.av *= 0.5; return this.out(); }
    if (u.side === 1) { this.enemy(u); this.finish(u); }
    return this.out();
  }
  private finish(u: Unit) {
    if (u.side === 0 && !u.dead) { const s = this.passive(u, 'suture'); if (s) { const w = this.team().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]; if (w && w.hp < w.maxHp) this.heal(w, w.maxHp * s); } }
    for (const b of u.buffs) b.turns--;
    u.buffs = u.buffs.filter(b => b.turns > 0);
    u.av = 10000 / this.spd(u); if (this.active === u) this.active = undefined; this.check();
  }
  can(kind: 'basic' | 'skill' | 'ult', u = this.active) { return !!u && !u.dead && u.side === 0 && (kind === 'basic' || (kind === 'skill' ? this.sp > 0 : u.energy >= u.maxEnergy)); }
  act(kind: 'basic' | 'skill', target: string): Ev[] {
    const u = this.active; if (!u || u.side !== 0 || !this.can(kind)) return [];
    const m = u.ch![kind]; this.sp = Math.max(0, Math.min(this.maxSp, this.sp + (kind === 'basic' ? 1 : -1))); this.ev.push({ t: 'sp', v: this.sp });
    if (kind === 'basic') { this.basics++; const t = this.team().find(x => x.ch?.passive.k === 'spGen'); if (t && this.basics % t.ch!.passive.v === 0) { this.sp = Math.min(this.maxSp, this.sp + 1); this.ev.push({ t: 'sp', v: this.sp }); } }
    const kills = this.perform(u, m, kind, target); this.gain(u, kind === 'basic' ? 20 : 30);
    if (kind === 'skill' && !this.over) { const e = this.team().find(x => x !== u && x.ch?.passive.k === 'reprint'); if (e && this.foes().length && this.r() < 0.4) this.follow(e, this.targetFoe(target), e.ch!.passive.v); }
    this.finish(u); if (kills && !u.dead && this.passive(u, 'encore')) u.av = 0;
    return this.out();
  }
  /** Mossa finale ("Firma"): si può interrompere qualunque turno, come in HSR. */
  ult(uid: string, target: string): Ev[] {
    const u = this.get(uid); if (this.over || u.dead || u.energy < u.maxEnergy) return [];
    u.energy = this.free ? u.maxEnergy : 5; this.spent.add(uid); this.stats.ults++; this.ev.push({ t: 'energy', u: uid }); this.perform(u, u.ch!.ult, 'ult', target); this.check(); return this.out();
  }
  private targetFoe(uid: string) { const t = this.units.find(x => x.uid === uid); return t && t.side === 1 && !t.dead ? t : this.foes()[0]; }
  private perform(u: Unit, m: Move, kind: 'basic' | 'skill' | 'ult', target: string): number {
    const f = this.foes(), main = this.targetFoe(target);
    let tg: Unit[] = [];
    if (m.target === 'foe') tg = [main]; else if (m.target === 'blast') { const i = f.indexOf(main); tg = [main, f[i - 1], f[i + 1]].filter(Boolean); } else if (m.target === 'foes') tg = f;
    else if (m.target === 'ally') { const a = this.units.find(x => x.uid === target && x.side === 0 && !x.dead); tg = [a ?? this.team().sort((p, q) => p.hp / p.maxHp - q.hp / q.maxHp)[0]]; } else if (m.target === 'team') tg = this.team(); else tg = [u];
    this.ev.push({ t: 'act', u: u.uid, move: m.name, kind, anim: m.anim, targets: tg.map(x => x.uid), all: tg.length > 1 });
    let kills = 0;
    if (m.mult > 0) { const h = m.hits ?? 1; for (let i = 0; i < h; i++) for (const t of tg) if (!t.dead) { this.strike(u, t, (t === main || m.target === 'foes' ? m.mult : m.side ?? m.mult) / h, m.tough / h * (t === main || m.target === 'foes' ? 1 : 0.5), i === h - 1); if (t.dead) { kills++; this.gain(u, 10); } } }
    for (const e of m.eff ?? []) this.effect(u, e, tg, m);
    return kills;
  }
  private follow(u: Unit, t: Unit | undefined, mult: number) { if (!t || u.dead || t.dead) return; this.ev.push({ t: 'act', u: u.uid, move: u.ch!.passive.name, kind: 'follow', anim: u.ch!.basic.anim, targets: [t.uid], all: false }); this.strike(u, t, mult, 5, true); this.gain(u, 5); }
  private strike(a: Unit, d: Unit, mult: number, tough: number, last: boolean) {
    const cr = this.r() < a.crit + this.sum(a, 'crit'), weak = !!d.en?.weak.includes(a.el), atk = a.atk * Math.max(0.2, 1 + this.sum(a, 'atk'));
    const def = Math.max(0, d.def * (1 + this.sum(d, 'def')) * (d.broken && 1 || 1)), dm = 1 - def / (def + 60 + 10 * a.lvl);
    let k = 1 + this.sum(a, 'dmg') + this.sum(d, 'vuln');
    if (a.side === 0) {
      const debuffed = d.buffs.some(b => b.k === 'dot' || b.k === 'vuln' || b.v < 0) || d.broken, an = this.team().find(x => x.ch?.passive.k === 'analysis'); if (an && debuffed) k += an.ch!.passive.v;
      k += this.passive(a, 'grit') * (1 - a.hp / a.maxHp); if (d.hp < d.maxHp / 2) k += this.passive(a, 'execute'); if (d.buffs.some(b => b.k === 'dot')) k += this.passive(a, 'dotHunter');
      if (cr) k += this.passive(a, 'verse'); if (this.g.low && a.hp < a.maxHp / 2) k += this.g.low;
    }
    const dmg = Math.max(1, Math.round(atk * mult * dm * k * (cr ? 1.6 : 1) * (d.side === 1 ? (weak ? 1.2 : 0.85) * (d.broken ? 1.25 : 1) : 1) * (0.96 + this.r() * 0.08)));
    let sh = 0; if (d.shield > 0) { sh = Math.min(d.shield, dmg); d.shield -= sh; }
    let tl = 0; if (d.side === 1 && !d.broken && tough > 0) { tl = tough * (weak ? 1 : 0.35) * (1 + (this.g.brk ?? 0)); d.tough = Math.max(0, d.tough - tl); }
    this.ev.push({ t: 'hit', u: d.uid, from: a.uid, dmg, crit: cr, weak, el: a.el, last, shield: sh, tough: d.tough }); if (a.side === 0) { this.stats.dmg += dmg; if (cr) this.stats.crits++; }
    this.lose(d, dmg - sh); if (d.side === 0 && !d.dead) this.gain(d, 6);
    const dr = this.passive(a, 'drain'); if (dr) this.heal(a, dmg * dr);
    if (!d.dead && d.side === 1 && !d.broken && d.tough <= 0) this.breakFoe(a, d);
  }
  private breakFoe(a: Unit, d: Unit) {
    d.broken = true; d.charging = false; this.stats.breaks++; this.ev.push({ t: 'break', u: d.uid, el: a.el }); d.av += (10000 / this.spd(d)) * 0.25;
    const v = a.atk * 0.55; const dot = () => d.buffs.push({ k: 'dot', v, turns: 2, src: a.uid, el: a.el });
    if (ELEMENTS[a.el].dot) dot(); else if (a.el === 'cobalto') d.frozen = true; else if (a.el === 'porpora') d.av += (10000 / this.spd(d)) * 0.35; else d.buffs.push({ k: 'def', v: -0.3, turns: 2, src: a.uid });
    const bonus = Math.round(a.atk * (0.8 + d.maxTough / 80)); this.ev.push({ t: 'hit', u: d.uid, from: a.uid, dmg: bonus, crit: false, weak: true, el: a.el, last: true, shield: 0, tough: 0 }); this.stats.dmg += bonus; this.lose(d, bonus);
    const c = this.team().find(x => x.ch?.passive.k === 'breakFollow' && x !== a); if (c && !d.dead) this.follow(c, d, c.ch!.passive.v);
  }
  private lose(u: Unit, v: number) {
    if (u.dead) return; u.hp = Math.max(0, u.hp - v); if (u.hp > 0) return;
    if (u.side === 0 && !this.saved) { const s = this.team().find(x => x.ch?.passive.k === 'lastPage'); if (s) { this.saved = true; u.hp = Math.round(u.maxHp * s.ch!.passive.v); this.ev.push({ t: 'revive', u: u.uid }); return; } }
    u.dead = true; u.buffs = []; u.shield = 0; this.ev.push({ t: 'ko', u: u.uid });
    if (u.side === 1) for (const x of this.team()) { const g = this.passive(x, 'gravedigger'); if (g) this.gain(x, g); }
  }
  private heal(u: Unit, v: number) { if (u.dead) return; v = Math.round(Math.min(v, u.maxHp - u.hp)); if (v <= 0) return; u.hp += v; this.ev.push({ t: 'heal', u: u.uid, v }); }
  private gain(u: Unit, v: number) { if (u.side !== 0 || u.dead) return; u.energy = Math.min(u.maxEnergy, u.energy + v); this.ev.push({ t: 'energy', u: u.uid }); }
  private buff(t: Unit, b: Buff) { const o = t.buffs.find(x => x.k === b.k && x.src === b.src && Math.sign(x.v) === Math.sign(b.v)); if (o) { o.v = b.v; o.turns = b.turns; } else t.buffs.push(b); this.ev.push({ t: 'buff', u: t.uid, k: b.k, v: b.v }); }
  private effect(u: Unit, e: Eff, tg: Unit[], m?: Move) {
    const own = u.side === 0 ? this.team() : this.foes(), src = u.uid;
    if (e.k === 'sp') { this.sp = Math.min(this.maxSp, this.sp + e.v); this.ev.push({ t: 'sp', v: this.sp }); return; }
    const T = e.on === 'self' ? [u] : e.on === 'team' ? own : tg.filter(x => !x.dead);
    for (const t of T) {
      if ('chance' in e && e.chance !== undefined && this.r() > e.chance) continue;
      const extra = t === this.active || t === u ? 1 : 0; // chi è di turno consuma subito una durata
      switch (e.k) {
        case 'heal': this.heal(t, u.maxHp * e.v + (m?.heal ?? 0) * u.atk); break;
        case 'shield': t.shield = Math.max(t.shield, Math.round(u.maxHp * e.v)); this.ev.push({ t: 'shield', u: t.uid, v: t.shield }); break;
        case 'energy': this.gain(t, e.v); break;
        case 'advance': if (t !== u) { t.av = Math.max(0, t.av - (10000 / this.spd(t)) * e.v); this.ev.push({ t: 'buff', u: t.uid, k: 'advance', v: 1 }); } break;
        case 'delay': t.av += (10000 / this.spd(t)) * e.v; this.ev.push({ t: 'buff', u: t.uid, k: 'delay', v: -1 }); break;
        case 'freeze': if (!t.en?.boss) { t.frozen = true; this.ev.push({ t: 'buff', u: t.uid, k: 'freeze', v: -1 }); } break;
        case 'cleanse': t.buffs = t.buffs.filter(b => b.v > 0 && b.k !== 'dot'); break;
        case 'dot': this.buff(t, { k: 'dot', v: u.atk * e.v, turns: e.turns, src, el: u.el }); break;
        default: this.buff(t, { k: e.k, v: e.v, turns: e.turns + (e.k === 'taunt' ? 1 : extra), src });
      }
    }
  }
  private enemy(u: Unit) {
    const d = u.en!, T = this.team(); if (!T.length) return;
    let m: EnemyMove; const ch = d.moves.find(x => x.charge);
    if (ch && u.charging) { m = ch; u.charging = false; } else if (ch && u.turns % 4 === 3) { u.charging = true; this.ev.push({ t: 'charge', u: u.uid, move: ch.name }); return; }
    else { const L = d.moves.filter(x => x.w > 0), s = L.reduce((a, x) => a + x.w, 0); let x = this.r() * s; m = L.find(y => (x -= y.w) < 0) ?? L[0]; }
    const ta = T.filter(t => this.sum(t, 'taunt') > 0), main = ta.length ? ta[0] : T[Math.floor(this.r() * T.length)], tg = m.target === 'all' ? T : [main];
    this.ev.push({ t: 'act', u: u.uid, move: m.name, kind: 'enemy', anim: 'mobAtk', targets: tg.map(x => x.uid), all: m.target === 'all' });
    for (const t of tg) this.strike(u, t, m.mult, 0, true);
    for (const e of m.eff ?? []) this.effect(u, e, tg);
    for (const t of tg) { const c = this.passive(t, 'counter'); if (c && !t.dead && !u.dead && this.r() < 0.6) this.follow(t, u, c); }
  }
  private check() { if (this.over) return; const f = !this.foes().length, a = !this.team().length; if (f || a) { this.over = true; this.win = f; this.active = undefined; this.ev.push({ t: 'end', win: f }); } }
  /** IA della modalità automatica (e dei test di bilanciamento). */
  suggest(): { ult?: string; kind: 'basic' | 'skill'; target: string } {
    const f = this.foes(), T = this.team(), u = this.active!, foeFor = (x: Unit) => [...f].sort((a, b) => Number(b.en!.weak.includes(x.el)) - Number(a.en!.weak.includes(x.el)) || a.hp - b.hp)[0]?.uid;
    const carry = [...T].filter(x => x !== u).sort((a, b) => Number(b.ch!.role === 'bulino' || b.ch!.role === 'torchio') - Number(a.ch!.role === 'bulino' || a.ch!.role === 'torchio'))[0] ?? u, weakAlly = [...T].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    const ready = T.find(x => x.energy >= x.maxEnergy && !(this.free && this.spent.has(x.uid))); // endless energy: auto still signs once per turn of each character
    const tf = (x: Unit, m: Move) => m.target === 'ally' ? (m.eff?.some(e => e.k === 'heal') ? weakAlly.uid : (x === u ? carry.uid : u.uid)) : m.target === 'team' || m.target === 'self' ? x.uid : foeFor(x);
    if (ready) return { ult: ready.uid, kind: 'basic', target: tf(ready, ready.ch!.ult) };
    const s = u.ch!.skill, heals = s.eff?.some(e => e.k === 'heal'), sh = s.eff?.some(e => e.k === 'shield'), dps = u.ch!.role === 'bulino' || u.ch!.role === 'torchio';
    const want = heals ? weakAlly.hp < weakAlly.maxHp * 0.65 : sh ? T.every(x => x.shield <= 0) : dps ? true : this.sp >= 3;
    const kind = want && this.sp > 0 ? 'skill' : 'basic'; return { kind, target: tf(u, u.ch![kind]) };
  }
}
