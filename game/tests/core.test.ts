import { describe, expect, it } from 'vitest';
import { Battle, type Setup } from '../src/battle/sim';
import { rng } from '../src/core/rng';
import { newPity, pull, rate5 } from '../src/core/gacha';
import { fresh, parse } from '../src/core/save';
import { CHARS } from '../src/data/characters';
import { SCENES, RELEASES } from '../src/data/story';
import { GACHA } from '../src/data/economy';

export function auto(set: Setup, seed: number) {
  const b = new Battle(set, rng(seed)); let g = 0;
  while (!b.over && g++ < 900) { b.next(); let k = 0; while (!b.over && b.active?.side === 0 && k++ < 8) { const s = b.suggest(); if (s.ult) b.ult(s.ult, s.target); else { b.act(s.kind, s.target); break; } } }
  return b;
}
const T = (ids: string[], lvl: number) => ids.map(id => ({ id, lvl, dupes: 0 }));
const rate = (set: Setup, n = 120) => { let w = 0, t = 0; for (let i = 0; i < n; i++) { const b = auto(set, i + 1); if (b.win) w++; t += b.stats.turns; } return { win: w / n, turns: t / n }; };

describe('battaglia', () => {
  it('termina sempre e senza valori rotti, con ogni personaggio', () => {
    for (const c of CHARS) for (let s = 1; s < 25; s++) {
      const b = auto({ team: T([...new Set([c.id, 'alda', 'bodo', 'rigo'])].slice(0, 3), 6), foes: [{ id: 'virgola', lvl: 5 }, { id: 'legame', lvl: 5 }, { id: 'asterisco', lvl: 5 }] }, s);
      expect(b.over).toBe(true);
      for (const u of b.units) { expect(Number.isFinite(u.hp)).toBe(true); expect(u.hp).toBeLessThanOrEqual(u.maxHp); expect(u.energy).toBeLessThanOrEqual(u.maxEnergy); }
      expect(b.sp).toBeGreaterThanOrEqual(0); expect(b.sp).toBeLessThanOrEqual(5);
    }
  });
  it('curva di difficoltà del capitolo I', () => {
    const base = ['rigo', 'alda', 'bodo'];
    const r = {
      tutorial: rate({ team: T(['rigo'], 1), foes: [{ id: 'virgola', lvl: 1 }] }),
      normale: rate({ team: T(base, 2), foes: [{ id: 'virgola', lvl: 2 }, { id: 'asterisco', lvl: 2 }, { id: 'virgola', lvl: 2 }] }),
      elite: rate({ team: T(base, 4), foes: [{ id: 'capolettera', lvl: 4 }, { id: 'virgola', lvl: 4 }] }),
      boss: rate({ team: T(base, 6), foes: [{ id: 'minio', lvl: 6 }] }), bossSotto: rate({ team: T(base, 2), foes: [{ id: 'minio', lvl: 6 }] }),
    };
    console.table(r);
    expect(r.tutorial.win).toBeGreaterThan(0.97); expect(r.normale.win).toBeGreaterThan(0.95); expect(r.elite.win).toBeGreaterThan(0.9); expect(r.boss.win).toBeGreaterThan(0.6); expect(r.bossSotto.win).toBeLessThan(0.5);
    expect(r.normale.turns).toBeLessThan(30);
  });
  it('la Rottura fa saltare la carica del boss', () => { const b = new Battle({ team: T(['rigo'], 30), foes: [{ id: 'minio', lvl: 1 }] }, rng(3)); const m = b.units[1]; m.charging = true; m.tough = 1; m.hp = m.maxHp = 1e6; while (b.active?.side !== 0) b.next(); m.charging = true; m.tough = 1; m.broken = false; b.act('basic', m.uid); expect(m.broken).toBe(true); expect(m.charging).toBe(false); });
});
describe('rotativa', () => {
  it('rispetta garanzie e tasso consolidato', () => {
    const r = rng(7), p = newPity(); let five = 0, feat = 0, since = 0, max = 0, four = 0, s4 = 0, max4 = 0, lost = false; const N = 200000, b = { five: 'ottavia', four: ['tito', 'brusca'] };
    for (let i = 0; i < N; i++) { const x = pull(p, b, r); since++; s4++; if (x.stars === 5) { five++; if (x.featured) feat++; if (lost) expect(x.featured).toBe(true); lost = !x.featured; max = Math.max(max, since); since = 0; } if (x.stars >= 4) { if (x.stars === 4) four++; max4 = Math.max(max4, s4); s4 = 0; } }
    expect(max).toBeLessThanOrEqual(GACHA.hard5); expect(max4).toBeLessThanOrEqual(11); expect(five / N).toBeGreaterThan(0.0145); expect(five / N).toBeLessThan(0.0175); expect(feat / five).toBeGreaterThan(0.63); expect(four / N).toBeGreaterThan(0.12);
    console.log('5★ reale', ((five / N) * 100).toFixed(2) + '%', '4★', ((four / N) * 100).toFixed(2) + '%');
  });
  it('curva morbida monotona', () => { for (let i = 0; i < 89; i++) expect(rate5(i + 1)).toBeGreaterThanOrEqual(rate5(i)); expect(rate5(89)).toBe(1); });
});
describe('dati', () => {
  it('15 personaggi, 9 M e 6 F, storia collegata', () => { expect(CHARS.length).toBe(15); expect(CHARS.filter(c => c.g === 'M').length).toBe(9); for (const r of RELEASES) if (r.scene) expect(SCENES[r.scene], r.scene).toBeTruthy(); });
  it('salvataggi: roundtrip e file corrotti', () => { const s = fresh(5); s.cur.carta = 42; expect(parse(JSON.stringify(s))!.cur.carta).toBe(42); expect(parse('{rotto')).toBeNull(); expect(parse(null)).toBeNull(); });
});
