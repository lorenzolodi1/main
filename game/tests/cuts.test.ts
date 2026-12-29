import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CHAR } from '../src/data/characters';
import { CUTS } from '../src/battle/cuts';

describe('filmed Ultimates', () => {
  for (const [id, c] of Object.entries(CUTS)) it(id, () => {
    const f = resolve(import.meta.dirname, '../packs', c.file);
    expect(CHAR[id]).toBeTruthy(); expect(existsSync(f)).toBe(true); expect(statSync(f).size).toBeLessThan(6e6);
    expect(c.end).toBeGreaterThan(5); expect(c.end).toBeLessThan(9);
    for (const b of c.beats) { expect(b.at).toBeLessThan(c.end); expect(b.d).toBeGreaterThan(0.3); }
    for (const h of c.hits) expect(h.at).toBeLessThan(c.end);
    expect(c.beats.filter(b => 'name' in b).length).toBe(1);
  });
});
