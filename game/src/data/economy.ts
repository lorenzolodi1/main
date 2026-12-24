// TUTTI i numeri dell'economia stanno qui. Sono provvisori: si cambiano senza toccare il resto.
export const CUR = {
  piombini: { name: 'Sorts', icon: 'sort', desc: 'Lead type. It is what the Press eats.' },
  pigmento: { name: 'Pigment', icon: 'drop', desc: 'Ground colour. Tullio dyes garments with it.' },
  carta: { name: 'Paper', icon: 'sheet', desc: 'The coin of Colophon. Buys, and raises levels.' },
  bozze: { name: 'Drafts', icon: 'proof', desc: 'Pages of lives not used. Experience for characters.' },
} as const;
export type Cur = keyof typeof CUR;
export const GACHA = {
  cost: 160, costSkin: 60,
  rate5: 0.006, rate4: 0.051, soft5: 74, hard5: 90, step5: 0.06, hard4: 10, featured5: 0.5, featured4: 0.5, // = schema HSR
  skin: { leg: 0.02, epi: 0.12, rar: 0.36, hardLeg: 50 },
  dupeCarta: 800, dupeMaxPiombini: 80,
  standard5: ['moro', 'zefiro'], pool4: ['tito', 'brusca', 'lazzaro', 'gemma', 'orfeo', 'numa'],
  schedule: ['ottavia', 'caslon', 'sibilla', 'echo'], bannerDays: 10,
};
/** Test edition: every currency is endless by default. Set to false before release (it also hides the switch in Options). */
export const TEST_FUNDS = true;
export const START = { piombini: 1600, pigmento: 300, carta: 2000, bozze: 12 };
export const REWARD = { fight: { piombini: 12, carta: 160, bozze: 1 }, elite: { piombini: 30, carta: 350, bozze: 3 }, boss: { piombini: 80, carta: 900, bozze: 6 }, chest: { piombini: 10, carta: 120, bozze: 1 }, runFirst: 160, runClear: 60 };
export const LEVEL = { cap: 40, cost: (l: number) => ({ carta: 80 + l * 40, bozze: 1 + Math.floor(l / 6) }), growth: 0.09, dupe: 0.06 };
export const DAILY = { login: [60, 60, 80, 60, 80, 60, 160], quests: [
  { id: 'win', text: 'Win 3 battles', n: 3, piombini: 20, pigmento: 20 }, { id: 'break', text: 'Break 5 Errata', n: 5, piombini: 20, pigmento: 20 },
  { id: 'ult', text: 'Sign 4 times (ultimate)', n: 4, piombini: 20, pigmento: 20 }, { id: 'run', text: 'Complete a descent', n: 1, piombini: 40, pigmento: 40 } ] };
export const SHOP = [
  { id: 'bozze5', name: '5 Drafts', cur: 'carta' as Cur, price: 900, give: { bozze: 5 }, stock: 5 },
  { id: 'piomb60', name: '60 Sorts', cur: 'carta' as Cur, price: 2400, give: { piombini: 60 }, stock: 3 },
  { id: 'pig60', name: '60 Pigment', cur: 'carta' as Cur, price: 1500, give: { pigmento: 60 }, stock: 3 },
];
