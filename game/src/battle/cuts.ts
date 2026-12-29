import type { Cut } from './cut';
/** Pre-rendered Ultimates. Seconds are those of the finished film (tools/cut.sh), positions are % of the screen. */
export const CUTS: Record<string, Cut> = {
  // He aims at the mark, crosses the page as a single stroke, and what he breaks is the page itself.
  rigo: { file: 'cut/rigo.webm', end: 8.1, flash: '#e5342b',
    beats: [
      { at: 1.2, d: 0.8, word: 'grrrk', x: 26, y: 14, size: 1.5, rot: -9, cls: 'ink' },
      { at: 2.46, d: 0.46, word: 'fwssh', x: 36, y: 50, size: 2.1, rot: -57, cls: 'ink' },
      { at: 3.05, d: 0.42, word: 'thk', x: 74, y: 70, size: 1.9, rot: 8, cls: 'red' },
      { at: 3.55, d: 0.38, word: 'thk', x: 27, y: 23, size: 2.4, rot: -10, cls: 'red' },
      { at: 3.96, d: 0.4, word: 'thunk', x: 56, y: 74, size: 3, rot: -5, cls: 'red' },
      { at: 5.02, d: 0.6, word: 'tk.', x: 50, y: 76, size: 1.2, cls: 'ink' },
      { at: 5.82, d: 0.86, word: 'kraaak', x: 50, y: 27, size: 3.2, rot: -9 },
      { name: true, at: 6.7, d: 1.6, y: 15 },
    ],
    hits: [{ at: 0.12, buzz: 'light' }, { at: 2.45, buzz: 'medium', shake: 0.08 }, { at: 3.05, buzz: 'medium', shake: 0.14 }, { at: 3.55, buzz: 'medium', shake: 0.18 }, { at: 3.96, buzz: 'heavy', shake: 0.28 }, { at: 5.02, buzz: 'light' }, { at: 5.83, buzz: 'heavy', shake: 0.4 }, { at: 6.7, buzz: 'medium' }] },
};
