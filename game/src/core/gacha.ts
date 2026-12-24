import { GACHA } from '../data/economy';
import type { Pity, Save, Skin } from './save';
import { pick, type Rng } from './rng';
export const newPity = (): Pity => ({ five: 0, four: 0, guar5: false, guar4: false, total: 0 });
/** Probabilità del 5★ alla prossima estrazione, dato quante ne hai già fatte a vuoto. */
export const rate5 = (since: number) => since + 1 >= GACHA.hard5 ? 1 : since + 1 < GACHA.soft5 ? GACHA.rate5 : Math.min(1, GACHA.rate5 + (since + 2 - GACHA.soft5) * GACHA.step5);
export interface Pull { id: string; stars: 3 | 4 | 5; featured: boolean }
export function pull(p: Pity, b: { five: string; four: string[] }, r: Rng): Pull {
  p.total++; const x = r(), r5 = rate5(p.five);
  if (x < r5) {
    p.five = 0; p.four++;
    const feat = p.guar5 || r() < GACHA.featured5; p.guar5 = !feat;
    return { id: feat ? b.five : pick(r, GACHA.standard5), stars: 5, featured: feat };
  }
  p.five++;
  if (p.four + 1 >= GACHA.hard4 || x < r5 + GACHA.rate4) {
    p.four = 0; const feat = p.guar4 || r() < GACHA.featured4; p.guar4 = !feat;
    return { id: pick(r, feat ? b.four : GACHA.pool4.filter(c => !b.four.includes(c))), stars: 4, featured: feat };
  }
  p.four++;
  return { id: pick(r, ['bozze', 'carta', 'pigmento']), stars: 3, featured: false };
}
export interface Grant extends Pull { isNew: boolean; dupe: number; bonus?: string }
export function grant(s: Save, p: Pull): Grant {
  if (p.stars === 3) {
    const n = p.id === 'bozze' ? 2 : p.id === 'carta' ? 250 : 15; s.cur[p.id as 'bozze'] += n;
    return { ...p, isNew: false, dupe: 0, bonus: `+${n}` };
  }
  const o = s.chars[p.id];
  if (!o) { s.chars[p.id] = { lvl: 1, dupes: 0, isNew: true }; return { ...p, isNew: true, dupe: 0 }; }
  if (o.dupes < 6) { o.dupes++; return { ...p, isNew: false, dupe: o.dupes }; }
  s.cur.carta += GACHA.dupeCarta; s.cur.piombini += GACHA.dupeMaxPiombini; return { ...p, isNew: false, dupe: 7, bonus: `+${GACHA.dupeMaxPiombini} Piombini` };
}
export function pullSkin(s: Save, r: Rng): Skin {
  const k = GACHA.skin; s.skinPity++; const x = r();
  const rarity = (s.skinPity >= k.hardLeg || x < k.leg ? 3 : x < k.leg + k.epi ? 2 : x < k.leg + k.epi + k.rar ? 1 : 0) as Skin['rarity'];
  if (rarity === 3) s.skinPity = 0;
  const y = r(), slot = y < 0.6 ? 'costume' : y < 0.8 ? 'aura' : 'inchiostro', seed = Math.floor(r() * 4294967295);
  const sk: Skin = { id: seed.toString(36) + s.skins.length.toString(36), seed, slot, rarity, ed: Math.floor(r() * 1e5) / 1e5 };
  s.skins.push(sk); return sk;
}
