import { expect, it } from 'vitest';
import { fresh, load, parse, pay, save } from '../src/core/save';
it('endless funds: on for existing saves, nothing refused, real balance untouched; off, the economy is back', () => {
  const old = JSON.parse(JSON.stringify(fresh(5))); delete old.set.endless; expect(parse(JSON.stringify(old))!.set.endless).toBe(true);
  (globalThis as any).window ??= {}; load(); const c = { ...save().cur };
  expect(pay({ piombini: 1e9, carta: 1e9, bozze: 1e9, pigmento: 1e9 })).toBe(true); expect(save().cur).toEqual(c);
  save().set.endless = false; expect(pay({ carta: c.carta, bozze: c.bozze + 1 })).toBe(false); expect(save().cur).toEqual(c);
  expect(pay({ carta: 80, bozze: 1 })).toBe(true); expect(save().cur.carta).toBe(c.carta - 80);
});
