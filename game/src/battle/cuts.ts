import type { Cut } from './cut';
/** Pre-rendered Ultimates. Seconds are those of the finished film (tools/cut.sh), positions are % of the screen. */
export const CUTS: Record<string, Cut> = {
  // He loads one thrust until the page itself trembles, looks up, and throws his whole body down the line.
  rigo: { file: 'cut/rigo.webm', end: 6.54, flash: '#e5342b',
    beats: [
      { at: 0.16, d: 1.11, say: 'I\u2019m taking my name\u2014', from: 0, to: 1.04 },
      { at: 0.4, d: 0.8, word: 'shhhk', x: 25, y: 9, size: 1.5, rot: -9, cls: 'ink' },
      { at: 1.3, d: 0.9, say: 'back.', from: 1.1, to: 2.02, big: true, alone: true },
      { at: 2.32, d: 0.36, word: 'fwssh', x: 34, y: 38, size: 2.1, rot: -57, cls: 'ink' },
      { at: 2.96, d: 0.44, word: 'thunk', x: 37, y: 13, size: 2.5, rot: -8, cls: 'red' },
      { at: 3.46, d: 0.45, word: 'tk.', x: 50, y: 82, size: 1.2, cls: 'ink' },
      { at: 4.54, d: 0.5, word: 'kraaak', x: 49, y: 24, size: 3, rot: -9 },
      { name: true, at: 5.0, d: 1.7, y: 14 },
    ],
    hits: [{ at: 0.4, buzz: 'light', shake: 0.03 }, { at: 0.95, buzz: 'medium', shake: 0.08 }, { at: 1.64, buzz: 'light' }, { at: 2.33, buzz: 'medium', shake: 0.12 }, { at: 2.83, buzz: 'heavy', shake: 0.36 }, { at: 3.42, buzz: 'medium', shake: 0.08 }, { at: 4.37, buzz: 'heavy', shake: 0.46 }, { at: 5.0, buzz: 'medium' }] },
};
