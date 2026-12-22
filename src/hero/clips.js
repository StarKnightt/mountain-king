// The warrior's strokes. Every cut begins in the back foot and the hips; the hand is the last to know.
import { Clip } from '../core/clip.js';
import { REST } from './pose.js';
const lead = { hw: 0.035, hx: 0.03, hz: 0.03, hy: 0.02, sw: 0.018, sp: 0.012, bp: -0.012, by: -0.012 };
const clip = (keys, events = [], o = {}) => Object.assign(new Clip({ keys, base: REST, lead, events, ...o }), o);

export const CLIPS = {
  // from the right shoulder down across
  cut1: clip([
    [0, {}],
    [0.13, { hw: -46, sw: -40, hz: -0.07, hx: -0.04, hy: -0.13, sp: 4, sr: -5, azR: 74, elR: 8, rR: 0.72, bp: 92, by: -66, er: 44, azL: 8, elL: -22, rL: 0.80, nw: 52, rp: 0 }],
    [0.19, { hw: -48, sw: -43, bp: 100, by: -72, lz: 0.24, ly: 0.05, mz: 0.05 }],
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
  ], [], { window: [0.0, 0.25], next: 0.30 }),
  // it worked: the weight goes through him into the ground and back out along the blade
  turned: clip([
    [0, { hy: -0.20, hw: 4, sw: 4, sp: 8, azR: 34, elR: 12, rR: 0.60, bp: 14, by: 82, er: 0, brace: 1, azL: 24, elL: 14, rL: 0.7, nw: 0, np: -10 }],
    // driven back through the grass, one knee nearly down, then up out of the legs, and the blade takes him half round
    [0.06, { hy: -0.46, hz: -0.12, sp: 24, np: 10, nw: 24, elR: 0, rR: 0.48, bp: 4, two: 0.5, mz: -0.42, lz: -0.18, rz: -0.72, rp: 40, lp: -6 }],
    [0.13, { hy: -0.49, sp: 22, mz: -0.88, lz: -0.64, rz: -1.18 }],
    [0.23, { hy: -0.10, hz: 0.05, hw: -24, sw: -34, sp: -8, np: 0, nw: 0, two: 0, azR: 66, elR: 44, rR: 0.95, bp: 70, by: -40, er: -90, brace: 0, azL: 58, elL: -20, rL: 0.92, mz: -1.10, lz: -0.86, rz: -1.34, rp: 0, lp: 0 }],
    [0.36, { hw: -38, sw: -46, sp: 6, azR: 78, elR: 16, bp: 20, by: -92, azL: 44, elL: -34, mz: -1.18, hy: -0.13 }],
    [0.52, { hw: -20, sw: -22, sp: 10, azR: 50, elR: -26, bp: -16, by: -78, hy: -0.12 }],
    [0.80, { ...REST, mz: -1.2, lz: -0.96, rz: -1.44 }],
  ], [[0, 'turned']], { next: 0.34 }),
  roll: clip([
    [0, { hy: -0.12, hw: 0, sw: 0, nw: 0, hp: 10, sl: 0 }],
    [0.08, { hy: -0.38, hp: 46, sp: 34, np: 24, tuck: 0.35, azR: 16, elR: -34, rR: 0.62, azL: 12, elL: -22, rL: 0.7, bp: 20, by: 70, sl: 1, mz: 0.55, hz: 0.1 }],
    [0.14, { hy: -0.47, hp: 98, sp: 56, np: 34, tuck: 0.82, mz: 1.10 }],
    [0.20, { hy: -0.39, hp: 150, sp: 74, np: 40, tuck: 1, mz: 1.65, lift: 0 }],
    [0.26, { hy: -0.62, hp: 208, sp: 74, np: 36, tuck: 1, mz: 2.22 }],
    [0.32, { hy: -0.85, hp: 262, sp: 66, np: 24, tuck: 1, mz: 2.75 }],
    [0.375, { hy: -0.84, hp: 306, sp: 52, tuck: 0.9, mz: 3.12 }],
    [0.43, { hy: -0.56, hp: 345, sp: 40, np: 0, tuck: 0.6, mz: 3.45, hz: 0 }],
    [0.52, { hy: -0.26, hp: 372, sp: 22, np: -6, tuck: 0, mz: 3.85, sl: 0.2, by: 30, bp: 10, azR: 20, elR: -46, rR: 0.74 }],
    [0.68, { ...REST, hp: 365, mz: 4.05 }],
  ], [[0.12, 'roll'], [0.46, 'step']], { local: true, safe: [0.02, 0.42], next: 0.50 }),

  // everything from the ground up: a long wind, both hands, half a turn of the hips
  heavy: clip([
    [0, {}],
    [0.20, { hw: -44, sw: -38, hz: -0.16, hx: -0.05, hy: -0.18, sp: 8, azR: 64, elR: -4, rR: 0.70, bp: 152, by: -52, er: 58, azL: 20, elL: -30, nw: 54, lz: 0.30 }],
    [0.36, { hw: -46, sw: -30, hz: -0.14, hy: -0.27, sp: -10, sr: -6, azR: 12, elR: 64, rR: 0.72, two: 1, bp: 158, by: -40, er: 20, np: 6, nw: 44, lx: 0.24, lz: 0.42, lw: 10, rx: -0.26, rz: -0.36, rw: -58, mz: 0.06 }],
    [0.43, { sp: -13, elR: 68, bp: 164 }],
    [0.545, { two: 0.9, sr: 0, lx: 0.16, rx: -0.18, hw: 10, sw: 14, hz: 0.18, hy: -0.22, sp: 24, azR: 10, elR: -10, rR: 0.98, bp: 2, by: 2, er: 62, lz: 0.92, ly: 0, rp: 28, nw: 0, mz: 0.72 }],
    [0.65, { two: 0, hw: 36, sw: 44, hz: 0.22, hy: -0.25, sp: 26, azR: -38, elR: -30, rR: 0.86, bp: -16, by: 92, er: 66, azL: 66, elL: -46, rL: 0.8, rp: 38, nw: -40, mz: 0.92 }],
    [0.90, { hw: 40, sw: 48, by: 108, hy: -0.24, mz: 0.98 }],
    [1.30, { ...REST, mz: 1.0, lz: 1.22, rz: 0.76 }],
  ], [[0.43, 'whoosh', 1.7], [0.53, 'step', 1]], { active: [0.45, 0.65], next: 0.92, power: 2.3 }),
  // a blow taken on the steel
  guarded: clip([
    [0, { hy: -0.18, sp: 7, azR: 34, elR: 10, rR: 0.62, bp: 14, by: 82, er: 0, brace: 1, azL: 24, elL: 14, rL: 0.7, nw: 0, np: -8, hw: 4, sw: 4 }],
    [0.07, { hy: -0.38, hz: -0.08, sp: 24, elR: -14, azR: 16, rR: 0.56, bp: 4, by: 86, brace: 0, two: 1, mz: -0.45, np: -8, rx: -0.15, rz: 0.24, rw: -8, lx: 0.14, lz: -0.40, lw: 14, lp: 48 }],
    [0.34, { hy: -0.50, hz: -0.02, sp: 26, elR: -18, bp: 5, np: -14, lp: 58, mz: -1.0 }],
    [0.66, { hy: -0.18, sp: 7, azR: 34, elR: 10, rR: 0.62, bp: 14, two: 0, brace: 1, mz: -1.08, rz: -0.24, lz: 0.24, lp: 0 }],
  ], [[0.05, 'step']], { local: true, next: 0.34 }),
  // the left hand goes to the clasp at his throat; one long breath, and he stands up straight again
  heal: clip([
    [0, {}],
    [0.26, { azL: -14, elL: -12, rL: 0.50, ebL: 10, fL: 0.7, np: 14, sp: 12, hy: -0.10, bp: -34, by: -6, azR: 22, elR: -66, rR: 0.9, hw: -4, sw: -4 }],
    [0.62, { azL: -14, elL: -10, rL: 0.49, np: -16, sp: -6, hy: -0.02 }],
    [0.92, { np: -10, sp: -6, elL: -12 }],
    [1.15, { ...REST }],
  ], [[0.24, 'breathe'], [0.66, 'heal']], { next: 1.0 }),
  jump: clip([
    [0, { hy: -0.16, sp: 12 }],
    [0.085, { hy: -0.42, sp: 32, hp: 8, np: -14, azL: 118, elL: -44, rL: 0.9, azR: 92, elR: -48, bp: -20, by: -64 }],
    [0.15, { hy: 0.02, lift: 0.20, sp: -4, hp: 2, np: 0, azL: 40, elL: 4, azR: 44, elR: -14, lp: 40, rp: 46, mz: 0.26 }],
    [0.21, { hy: 0, lift: 0.45, sp: 6, tuck: 0.35, knees: 1, azL: 46, elL: 18, elR: -6, mz: 0.48 }],
    [0.42, { lift: 1.22, tuck: 0.96, sp: 30, hp: 10, np: -12, azL: 62, elL: 6, rL: 0.9, bp: -6, by: -70, mz: 1.45 }],
    [0.60, { lift: 0.55, tuck: 0.30, knees: 0, sp: 10, hp: 0, elL: 26, elR: 6, lp: 0, rp: 0, mz: 2.18 }],
    [0.72, { lift: 0, tuck: 0, hy: -0.38, sp: 30, np: -8, elL: -20, elR: -30, mz: 2.6 }],
    [0.96, { ...REST, mz: 2.75 }],
  ], [[0.1, 'jump'], [0.72, 'land']], { local: true, next: 0.80 }),
  hit: clip([
    [0, {}],
    [0.07, { hy: -0.20, hz: -0.14, hw: 26, sw: 24, sp: -14, np: 18, nw: 10, azR: 50, elR: -20, azL: 60, elL: -20, bp: 10, by: -40, mz: -0.3 }],
    [0.22, { hy: -0.26, sp: 16, np: 6, mz: -0.85 }],
    [0.55, { ...REST, mz: -1.05 }],
  ], [[0.2, 'step']], { local: true, next: 0.42, safe: [0, 0.55] }),
  // off his feet, onto his back, and up again
  knock: clip([
    [0, { hy: -0.1, sp: 10 }],
    [0.12, { lift: 0.55, hp: -34, sp: 14, tuck: 0.4, azL: 74, elL: 10, azR: 70, elR: 6, bp: 10, by: -60, sl: 1, np: 20, mz: -1.3 }],
    [0.34, { lift: 0.75, hp: -74, sp: 20, mz: -3.4 }],
    [0.54, { lift: 0, hy: -0.80, hp: -88, sp: 10, tuck: 0.35, np: 24, mz: -4.7 }],
    [0.72, { hy: -0.83, hp: -90, sp: 6, elL: -10, elR: -14, mz: -5.3 }],
    [1.12, { hy: -0.82, hp: -84, sp: 14, tuck: 0.5, mz: -5.4 }],
    [1.45, { hy: -0.58, hp: -14, sp: 44, tuck: 0.55, np: 0, azL: 26, elL: -70, azR: 30, elR: -60, sl: 0.3 }],
    [1.70, { hy: -0.36, hp: 14, sp: 30, tuck: 0 }],
    [2.0, { ...REST, mz: -5.4 }],
  ], [[0.52, 'fall'], [1.66, 'step']], { local: true, next: 1.78, safe: [0, 2.0] }),
  held: clip([
    [0, { tuck: 0.45, hy: 0, sp: 6, azL: 66, elL: -6, azR: 70, elR: -10, bp: -40, by: -50, sl: 1, np: -12, hp: -8 }],
    [0.35, { sp: 16, sw: 14, elL: -30, elR: 8, np: 10, hp: 4 }], [0.7, { sp: 2, sw: -14, elL: 6, elR: -28, np: -8, hp: -10 }],
    [1.05, { sp: 18, sw: 10, elL: -26, elR: 6, np: 12, hp: 4 }], [1.4, { sp: -4, sw: -10, np: -16, hp: -12 }], [3, { sp: 0 }],
  ], [], { local: true, stay: true, safe: [0, 9] }),
  flung: clip([
    [0, { tuck: 0.5, hp: -10, sp: 20, azL: 70, elL: 0, azR: 70, elR: 0, bp: 0, by: -60, sl: 1 }],
    [0.40, { hp: 160, sp: 40, tuck: 0.8 }],
    [0.78, { hp: 268, hy: -0.80, sp: 10, tuck: 0.35, np: 20 }],
    [1.3, { hp: 276, hy: -0.82, sp: 14, tuck: 0.5 }],
    [1.62, { hy: -0.58, hp: 346, sp: 44, tuck: 0.55, np: 0, azL: 26, elL: -70, azR: 30, elR: -60, sl: 0.3 }],
    [1.86, { hy: -0.36, hp: 374, sp: 30, tuck: 0 }],
    [2.15, { ...REST, hp: 363 }],
  ], [[0.76, 'fall'], [1.8, 'step']], { local: true, next: 1.95, safe: [0, 2.2] }),
  // thrown down dead: he lands on his back and stays there
  dropped: clip([
    [0, { tuck: 0.5, hp: -10, sp: 20, azL: 70, elL: 0, azR: 70, elR: 0, bp: 0, by: -60, sl: 1 }],
    [0.40, { hp: -60, sp: 26, tuck: 0.6 }],
    [0.78, { hp: -90, hy: -0.80, sp: 10, tuck: 0.30, np: 20 }],
    [1.10, { hp: -88, hy: -0.83, sp: 6, tuck: 0.12, np: 8, elL: -10, elR: -14 }],
    [1.90, { hp: -90, hy: -0.84, sp: 4, tuck: 0.05 }],
  ], [[0.76, 'fall']], { local: true, stay: true, safe: [0, 99] }),
  // the knees first, then the hand on the sword, then the grass
  fall: clip([
    [0, {}],
    [0.18, { hy: -0.24, sp: -8, np: 16, azR: 46, elR: -40, azL: 50, elL: -40, bp: -20 }],
    [0.62, { hy: -0.50, hz: -0.02, sp: 16, hp: 6, np: 10, rp: 56, rz: -0.42, lz: 0.22, bp: -62, by: 6, azR: 10, elR: -34, rR: 0.72, azL: 12, elL: -50, rL: 0.8 }],
    [1.35, { hy: -0.52, sp: 22, np: 22, elR: -36 }],
    [1.75, { hy: -0.56, sp: 30, hw: 14, hr: 12, bp: -30, by: 40, azR: 50, elR: -50, rR: 0.9 }],
    [2.15, { hy: -0.80, hp: 72, sp: 12, np: -6, hr: 6, hz: 0.34, azR: 70, elR: -4, rR: 0.95, bp: -4, by: 40, azL: 60, elL: 10, sl: 0, fR: 0.4, fL: 0.2, lz: -0.30, lp: 60, rp: 62, rz: -0.55 }],
    [2.45, { hy: -0.84, hp: 80, sp: 8 }],
  ], [[0.55, 'knee'], [2.12, 'fall']], { stay: true, safe: [0, 99] }),
  // off the shoulder, over the peaks of the crown, and down with both hands
  finish: clip([
    [0, { hy: -0.26, sp: 22, two: 1, azR: 10, elR: 10, rR: 0.7, bp: 90, by: 0 }],
    [0.26, { hy: -0.05, tuck: 0.85, knees: 1, sp: -12, hp: 6, elR: 58, rR: 0.72, bp: 128, two: 1, np: -14 }],
    [0.62, { tuck: 1, sp: -24, hp: 12, elR: 74, rR: 0.78, bp: 150, np: -10 }],
    [0.86, { tuck: 0.1, knees: 0, hy: -0.42, sp: 40, hp: 14, elR: -26, rR: 0.72, bp: -86, by: 0, np: -10 }],
    [1.02, { tuck: 0, hy: -0.52, sp: 46, elR: -34, rR: 0.68 }],
    [2.6, { hy: -0.50, sp: 42 }],
  ], [[0.05, 'jump'], [0.56, 'whoosh', 1.6], [0.88, 'plunge']], { local: true, stay: true, safe: [0, 99], arc: 0.88 }),
};
for (const [n, c] of Object.entries(CLIPS)) c.name = n;
