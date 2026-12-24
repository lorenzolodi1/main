import type { Pose } from './figure';
export const STAND: Pose = { hips: { y: 12, r: 0.03 }, torso: { r: 0.05 }, head: { r: -0.05 }, legN: { r: 0.2 }, shinN: { r: 0.08 }, legF: { r: -0.26 }, shinF: { r: 0.2 }, armN: { r: 0.42 }, foreN: { r: -0.7 }, weapon: { r: 2.3 }, armF: { r: -0.3 }, foreF: { r: -0.62 }, off: { r: 0.75 } };
export const BUST: Pose = { torso: { r: 0.04 }, head: { r: -0.05 }, armN: { r: 0.14 }, foreN: { r: -0.1 }, armF: { r: -0.14 }, foreF: { r: -0.1 } };
