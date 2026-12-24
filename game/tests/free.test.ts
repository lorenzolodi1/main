import { expect, it } from 'vitest';
import { Battle } from '../src/battle/sim';
import { rng } from '../src/core/rng';
const team = ['rigo', 'alda', 'bodo'].map(id => ({ id, lvl: 5, dupes: 0 })), foes = [{ id: 'minio', lvl: 60 }];
it('endless ultimates: ready from the start and after each use; off, energy is spent', () => {
  for (const free of [true, false]) { const b = new Battle({ team, foes, free }, rng(4)), u = b.units[0]; expect(u.energy >= u.maxEnergy).toBe(free); u.energy = u.maxEnergy; for (let i = 0; i < 3; i++) expect(b.ult(u.uid, 'b0').length > 0, `${free} ${i}`).toBe(free || i === 0); }
});
it('endless ultimates: auto battle still takes its turns', () => {
  const b = new Battle({ team, foes, free: true }, rng(5)); for (const u of b.units) u.hp = u.maxHp = 1e9; let ults = 0, acts = 0; for (let g = 0; g < 60 && !b.over; g++) { b.next(); let k = 0; while (!b.over && b.active?.side === 0) { const s = b.suggest(); if (s.ult) { b.ult(s.ult, s.target); ults++; expect(++k).toBeLessThan(4); } else { b.act(s.kind, s.target); acts++; break; } } }
  expect(acts).toBeGreaterThan(5); expect(ults).toBeGreaterThan(3); expect(ults).toBeLessThanOrEqual(acts + 3);
});
