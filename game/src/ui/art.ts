/** Painted figures. Pictures are cut by art2d/cut.py, close-ups for the tiles by tools/faces.py; `head` is where the face is, in 0..1 of the cut picture. */
export const ART: Record<string, { head: [number, number]; w: number; low?: number }> = { rigo: { head: [0.54, 0.115], w: 0.76 }, alda: { head: [0.632, 0.149], w: 0.79, low: 0.05 }, bodo: { head: [0.463, 0.132], w: 0.8, low: 0.04 } };
