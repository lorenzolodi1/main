import type { Cut } from './cut';
/** Pre-rendered Ultimates. Seconds are those of the finished film (tools/cut.sh), positions are % of the screen. */
export const CUTS: Record<string, Cut> = {
  // He loads one thrust until the page itself trembles, looks up, and unwinds what was never a body.
  rigo: { file: 'cut/rigo.webm', end: 8.28, flash: '#e5342b',
    beats: [
      { at: 0.5, d: 0.85, word: 'shhhk', x: 25, y: 8, size: 1.5, rot: -9, cls: 'ink' },
      { at: 3.3, d: 0.54, word: 'fwssh', x: 36, y: 50, size: 2.1, rot: -57, cls: 'ink' },
      { at: 4.12, d: 0.7, word: 'thunk', x: 53, y: 75, size: 3.3, rot: -6, cls: 'red' },
      { at: 5.2, d: 0.6, word: 'tk.', x: 50, y: 82, size: 1.2, cls: 'ink' },
      { at: 6.02, d: 0.44, word: 'fshhhh', x: 50, y: 17, size: 1.9, rot: -5, cls: 'ink' },
      { at: 6.5, d: 0.52, word: 'kraaak', x: 49, y: 24, size: 3, rot: -9 },
      { name: true, at: 7.02, d: 1.4, y: 14 },
    ],
    hits: [{ at: 0.5, buzz: 'light', shake: 0.03 }, { at: 1.33, buzz: 'medium', shake: 0.08 }, { at: 2.29, buzz: 'light' }, { at: 3.29, buzz: 'medium', shake: 0.08 }, { at: 4.12, buzz: 'heavy', shake: 0.34 }, { at: 5.2, buzz: 'light' }, { at: 6.02, buzz: 'light', shake: 0.06 }, { at: 6.5, buzz: 'heavy', shake: 0.42 }, { at: 7.02, buzz: 'medium' }] },
};
