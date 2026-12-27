import { expect, it } from 'vitest';
import { fresh, reset, save, skipOpening } from '../src/core/save';
it('browser copy: a new or half-done opening lands in the hub with the party; real progress and an erased save are left alone', () => {
  const a = fresh(5); expect(skipOpening(a, 9)).toBe(true); expect(a.step).toBe('run1'); expect(a.team).toEqual(['rigo', 'alda', 'bodo']); expect(a.login.day).toBe(9); expect(skipOpening(a, 9)).toBe(false);
  const b = fresh(5); b.step = 'meet_caslon'; b.chars.alda = { lvl: 7, dupes: 2 }; b.team = ['rigo', 'alda']; skipOpening(b, 9); expect(b.chars.alda.lvl).toBe(7); expect(b.team).toEqual(['rigo', 'alda', 'bodo']); expect(new Set(b.seen).size).toBe(b.seen.length);
  const c = fresh(5); c.step = 'boss'; expect(skipOpening(c, 9)).toBe(false); expect(c.step).toBe('boss');
  (globalThis as any).window ??= {}; reset(); expect(skipOpening(save(), 9)).toBe(false); expect(save().step).toBe('start');
});
