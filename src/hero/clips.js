// The warrior's strokes. Every cut begins in the back foot and the hips; the hand is the last to know.
import { Clip } from '../core/clip.js';
import { REST } from './pose.js';
const lead = { hw: 0.035, hx: 0.03, hz: 0.03, hy: 0.02, sw: 0.018, sp: 0.012, bp: -0.012, by: -0.012 };
const clip = (keys, events = [], o = {}) => Object.assign(new Clip({ keys, base: REST, lead, events, ...o }), o);

export const CLIPS = {
  // from the right shoulder down across
  cut1: clip([
    [0, {}],
    [0.13, { hw: -40, sw: -34, hz: -0.07, hx: -0.03, hy: -0.10, sp: 2, azR: 58, elR: 22, rR: 0.70, bp: 118, by: -38, er: 40, azL: 8, elL: -22, rL: 0.80, nw: 52, rp: 0 }],
    [0.19, { hw: -42, sw: -38, bp: 126, by: -44, lz: 0.24, ly: 0.05, mz: 0.05 }],
    [0.285, { hw: 8, sw: 10, hz: 0.12, hy: -0.15, sp: 16, azR: 14, elR: -6, rR: 0.97, bp: 8, by: 2, er: 52, lz: 0.66, ly: 0, rp: 22, nw: 0, mz: 0.42 }],
    [0.36, { hw: 28, sw: 34, hz: 0.16, hy: -0.17, sp: 20, azR: -30, elR: -34, rR: 0.86, bp: -26, by: 74, er: 60, azL: 58, elL: -50, rL: 0.7, rp: 34, nw: -34, mz: 0.55 }],
    [0.50, { hw: 32, sw: 38, azR: -36, elR: -38, bp: -30, by: 92, mz: 0.60 }],
    [0.78, { ...REST, mz: 0.62, lz: 0.82, rz: 0.36 }],
  ], [[0.2, 'whoosh', 1], [0.27, 'step']], { active: [0.215, 0.36], next: 0.36, power: 1 }),
  // back the other way, rising
  cut2: clip([
    [0, { hw: 30, sw: 36, hz: 0.10, hy: -0.15, sp: 18, azR: -34, elR: -38, rR: 0.82, bp: -30, by: 88, er: 60, azL: 50, elL: -50, nw: -36, lz: 0.24, rz: -0.24, rp: 20 }],
    [0.13, { hw: 40, sw: 42, hz: 0.02, hy: -0.18, azR: -40, elR: -30, rR: 0.72, bp: -22, by: 128, er: -120, azL: 30, elL: -40, ry: 0.05, rp: 10, nw: -48 }],
    [0.245, { hw: -4, sw: -4, hz: 0.14, hy: -0.12, sp: 8, azR: 10, elR: 2, rR: 0.97, bp: 6, by: 4, er: -112, rz: 0.42, ry: 0, rp: 0, rw: -10, lp: 26, nw: 4, mz: 0.44 }],
    [0.32, { hw: -34, sw: -36, hz: 0.12, hy: -0.08, sp: 0, azR: 74, elR: 20, rR: 0.92, bp: 40, by: -84, er: -110, azL: 60, elL: -58, nw: 46, lp: 34, mz: 0.54 }],
    [0.46, { hw: -40, sw: -40, azR: 80, elR: 26, bp: 52, by: -100, mz: 0.58 }],
    [0.76, { ...REST, mz: 0.60, rz: 0.36, lz: 0.84 }],
  ], [[0.16, 'whoosh', 1.1], [0.24, 'step']], { active: [0.18, 0.32], next: 0.33, power: 1.1 }),
  // both hands, over the top, with everything behind it
  cut3: clip([
    [0, { hw: -36, sw: -38, azR: 78, elR: 24, rR: 0.9, bp: 50, by: -96, er: -90, nw: 46, hz: 0.06 }],
    [0.17, { hw: -20, sw: -22, sp: -14, hp: -4, hz: -0.10, hy: -0.04, azR: 8, elR: 62, rR: 0.66, bp: 138, by: -8, er: 0, two: 1, nw: 26, np: 6, ly: 0.16, lz: 0.42, lp: 8, mz: 0.12, lift: 0.0 }],
    [0.25, { sp: -18, elR: 66, bp: 146, lift: 0.10, ly: 0.20, rp: 40, mz: 0.42 }],
    [0.345, { hw: 6, sw: 6, sp: 30, hp: 14, hz: 0.12, hy: -0.22, azR: 0, elR: -8, rR: 0.95, bp: 2, by: 0, ly: 0, lz: 0.62, lp: 0, lift: 0, rp: 30, nw: 0, np: -16, mz: 1.02 }],
    [0.42, { hw: 12, sw: 10, sp: 42, hy: -0.32, elR: -44, rR: 0.90, bp: -42, by: 6, np: -26, mz: 1.12 }],
    [0.62, { sp: 40, hy: -0.31, elR: -46, bp: -44, two: 1, mz: 1.15 }],
    [1.0, { ...REST, mz: 1.18, lz: 1.42, rz: 0.94 }],
  ], [[0.27, 'whoosh', 1.4], [0.345, 'step', 1]], { active: [0.28, 0.42], next: 0.60, power: 1.6 }),
  // the blade thrown up across his path, left palm behind the steel
  parry: clip([
    [0, {}],
    [0.07, { hy: -0.17, hw: 4, sw: 4, hz: 0.02, sp: 6, azR: 34, elR: 10, rR: 0.62, bp: 14, by: 82, er: 0, brace: 1, azL: 24, elL: 14, rL: 0.7, nw: 0, np: -10 }],
    [0.32, { hy: -0.19, brace: 1, elR: 12, bp: 15 }],
    [0.62, { ...REST }],
  ], [], { window: [0.0, 0.25] }),
  // it worked: the weight goes through him into the ground and back out along the blade
  turned: clip([
    [0, { hy: -0.20, hw: 4, sw: 4, sp: 8, azR: 34, elR: 12, rR: 0.60, bp: 14, by: 82, er: 0, brace: 1, azL: 24, elL: 14, rL: 0.7, nw: 0, np: -10 }],
    [0.06, { hy: -0.36, hz: -0.10, sp: 20, elR: 2, rR: 0.50, bp: 4, mz: -0.35, lp: -8 }],
    [0.20, { hy: -0.10, hz: 0.06, hw: -20, sw: -30, sp: -8, azR: 66, elR: 44, rR: 0.95, bp: 70, by: -40, er: -90, brace: 0, azL: 58, elL: -20, rL: 0.92, np: 0, mz: -0.75, lp: 0 }],
    [0.42, { hw: -26, sw: -34, azR: 72, elR: 40, bp: 58, by: -62, mz: -0.85, hy: -0.09 }],
    [0.80, { ...REST, mz: -0.88, lz: -0.64, rz: -1.12 }],
  ], [[0, 'turned']], { next: 0.34 }),
  roll: clip([
    [0, { hy: -0.12, hw: 0, sw: 0, nw: 0, hp: 10, sl: 0 }],
    [0.08, { hy: -0.38, hp: 46, sp: 34, np: 24, tuck: 0.35, azR: 16, elR: -34, rR: 0.62, azL: 12, elL: -22, rL: 0.7, bp: 20, by: 70, sl: 1, mz: 0.55, hz: 0.1 }],
    [0.20, { hy: -0.62, hp: 150, sp: 62, tuck: 1, mz: 1.65, lift: 0 }],
    [0.32, { hy: -0.66, hp: 262, sp: 60, tuck: 1, mz: 2.75 }],
    [0.43, { hy: -0.44, hp: 345, sp: 40, np: 0, tuck: 0.6, mz: 3.45, hz: 0 }],
    [0.52, { hy: -0.26, hp: 372, sp: 22, np: -6, tuck: 0, mz: 3.85, sl: 0.2, by: 30, bp: 10, azR: 20, elR: -46, rR: 0.74 }],
    [0.68, { ...REST, hp: 365, mz: 4.05 }],
  ], [[0.12, 'roll'], [0.46, 'step']], { safe: [0.02, 0.40], next: 0.50 }),
};
for (const [n, c] of Object.entries(CLIPS)) c.name = n;
