// The king's movements. Times in seconds, channels as in pose.js. Weight first: hips lead, the back follows, arms come after,
// the blade last. Every blow is slow to rise, stands still for a breath, and falls fast.
import { Clip } from '../core/clip.js';
import { REST } from './pose.js';

const lead = { hx: 0.06, hy: 0.05, hz: 0.07, hp: 0.05, hw: 0.08, hr: 0.05, sp: 0.03, sw: 0.04, sr: 0.03, np: -0.04, nw: -0.03, bp: -0.02, by: -0.02, jaw: 0 };
const clip = (keys, events = [], o = {}) => Object.assign(new Clip({ keys, base: REST, lead, events, ...o }), o);
const FEET = ['lx', 'ly', 'lz', 'lw', 'lp', 'rx', 'ry', 'rz', 'rw', 'rp'];
export { FEET };

/** Under the hill: down on one knee, bowed over both fists, the sword lying in the turf before him. */
export const SLEEP = {
  hx: 0.1, hy: -3.0, hz: -0.6, hp: 34, hw: 0, hr: 0, sp: 46, sw: 0, sr: 0, np: 14, nw: 0, jaw: 0,
  luL: 6, fwL: 16, luR: 6, fwR: 16,
  azL: 20, elL: -60, rL: 0.8, azR: 20, elR: -60, rR: 0.8, ebL: 20, ebR: 20,
  gL: 1, gxL: 3.7, gyL: 1.0, gzL: 2.9, gR: 1, gxR: -3.7, gyR: 1.15, gzR: 3.0, fL: 1, fR: 1,
  bp: -4, by: -10, er: 80, tip: 1, ty: 0.1,
  lx: 1.9, ly: 0, lz: -3.3, lw: 4, lp: 52, rx: -2.3, ry: 0, rz: 1.7, rw: -14, rp: 0, knL: 16, knR: -16,
};
const HOLD = { bp: REST.bp, by: REST.by, er: REST.er, tip: 1, ty: REST.ty };

export const CLIPS = {
  // ------------------------------------------------------------ the mountain stands up
  wake: clip([
    [0, SLEEP],
    [2.0, { hy: -3.0, hp: 34, sp: 46, np: 14, hz: -0.6 }],
    // the head comes up first, and the back opens like a breath
    [3.1, { np: -26, sp: 42, hp: 32, luL: 8, luR: 8 }],
    [3.9, { np: -34, sp: 30, hp: 28, hy: -2.85, hz: -0.9, sw: 0, rL: 0.8 }],
    // it leans on its fists and heaves
    [4.7, { np: -20, sp: 48, hp: 40, hy: -2.7, hz: 0.5, sr: -5, hr: -3, gL: 1, gR: 1, gyL: 1.0, er: 80, by: -10 }],
    [5.5, { np: -18, sp: 44, hp: 36, hy: -1.75, hz: 0.9, lz: -3.3, ly: 0, lp: 52, hx: -0.45, sr: -4 }],
    // the far leg comes through
    [6.05, { ly: 1.5, lz: -1.2, lp: 25, hy: -1.35, hx: -0.75, hz: 0.7, gL: 1, sp: 40, sw: 10 }],
    [6.6, { ly: 0, lz: 1.2, lp: 0, lx: 2.4, lw: 14, hy: -1.6, hx: 0.1, hz: 0.4, hr: 0, gL: 0.9, sp: 42, sw: 0, gyL: 1.2, er: 60, tip: 1 }],
    [6.85, { hy: -1.85, sp: 45, gL: 0.25 }],
    // up, dragging the sword out of the ground
    [7.7, { hy: -0.75, hz: 0.0, hp: 14, sp: 22, np: -4, gL: 0, gR: 0.75, gxR: -3.9, gyR: 2.9, gzR: 2.6, by: -14, er: 20, tip: 0.9, ty: -0.1, bp: 0, sw: -8, hw: -4, azL: 34, elL: -58, rL: 0.8, fL: 0.6 }],
    [8.6, { hy: 0.05, hz: -0.35, hp: -2, sp: -8, np: 2, sw: -16, hw: -9, gR: 0, azR: 52, elR: -14, rR: 0.84, tip: 0, bp: 38, by: -34, er: 0, luL: 8, luR: 8, azL: 52, elL: -50, rL: 0.88, fL: 0.2, ebL: 0, ebR: 0, rz: 1.7 }],
    [9.3, { hy: 0.1, hz: -0.4, sp: -14, np: -14, jaw: 0, sw: -12, bp: 62, by: -30, elR: 6, luL: 12, luR: 10 }],
    // he breathes out over the valley, then finds you
    [9.9, { jaw: 24, np: -8, sp: -6, sw: -4, azL: 62, elL: -40, luL: 10, bp: 66 }],
    [11.0, { jaw: 20, np: 6, sp: 4, hy: -0.2, bp: 58, elR: 0, tip: 0, by: -30 }],
    [11.8, { jaw: 0, np: 12, sp: 12, hy: -0.75, hz: 0, hp: 5, hw: 0, sw: 0, bp: -8, tip: 0.9, ty: 0.6, by: -24, azR: 34, elR: -50, luL: 2, luR: 2, azL: 30, elL: -62, rz: 1.7, ry: 0 }],
    [12.6, { ...REST, rz: 1.7, rx: -2.3, rw: -14, lx: 2.4, lz: 1.2 }],
  ], [
    [0.3, 'rumble', 0.25], [0.9, 'eyes'], [2.2, 'crack', 0.5], [3.0, 'shed', 0.35], [4.2, 'shed', 0.6], [5.2, 'shed', 1],
    [6.6, 'step', { foot: 'L', power: 1.25 }], [7.0, 'tear'], [8.4, 'shed', 0.4], [9.8, 'roar'],
  ]),

  // ------------------------------------------------------------ standing, breathing
  idle: clip([
    [0, { hy: -0.55, sp: 14, luL: 0, luR: 0, hx: 0 }],
    [1.9, { hy: -0.42, sp: 11, luL: 3, luR: 3, hx: 0.12, sr: 1 }],
    [3.9, { hy: -0.55, sp: 14, luL: 0, luR: 0, hx: 0, sr: 0 }],
    [5.8, { hy: -0.44, sp: 11.5, luL: 3, luR: 3, hx: -0.12, sr: -1 }],
    [7.8, { hy: -0.55, sp: 14, luL: 0, luR: 0, hx: 0, sr: 0 }],
  ], [], { loop: true }),

  // ------------------------------------------------------------ both hands, straight down
  smash: clip([
    [0, { ...HOLD }],
    [0.45, { hy: -1.0, hz: -0.3, hw: -12, sw: -14, sp: 18, azR: 30, elR: -22, rR: 0.72, tip: 0, bp: 38, by: -12 }],
    [0.95, { hy: -0.4, hz: -0.75, hp: -3, hw: -12, sp: -6, sw: -10, np: 14, two: 1, azR: 2, elR: 40, rR: 0.7, bp: 112, by: 2, luR: 8, luL: 8, azL: 6, elL: 40, rL: 0.72, fL: 1 }],
    // the breath at the top
    [1.35, { hy: -0.15, hz: -1.0, hp: -6, sp: -16, sw: -6, np: 24, azR: -4, elR: 66, rR: 0.74, bp: 142, by: 0, luR: 12, luL: 12, ry: 0, rz: -0.9, rp: 0 }],
    [1.54, { hy: -0.12, hz: -0.85, sp: -18, elR: 70, bp: 148, ry: 0.9, rz: 0.5, rp: 12 }],
    // hips drop, back folds, arms come over, the blade arrives last
    [1.76, { hy: -1.5, hz: 0.75, hp: 20, hw: 2, sp: 26, sw: 4, np: -8, azR: -8, elR: 14, rR: 0.93, bp: 72, by: 0, ry: 0, rz: 2.5, rp: 0, luR: 0, luL: 0, tip: 0 }],
    [1.88, { hy: -1.95, hz: 1.0, hp: 26, sp: 44, elR: -20, rR: 0.92, bp: -18, tip: 1, ty: -0.25 }],
    [2.1, { hy: -2.2, hp: 27, sp: 48, np: -16, elR: -24, ty: -0.55 }],
    [2.8, { hy: -2.05, sp: 46, np: -20, two: 1, tip: 1, ty: -0.5 }],
    // the blade is stuck: a tug, and out it comes
    [3.2, { hy: -1.7, hz: 0.3, sp: 38, two: 0.9, ty: -0.2, by: 0 }],
    [3.65, { hy: -0.9, hz: 0.2, hp: 10, sp: 20, np: 0, two: 0, azR: 28, elR: -46, rR: 0.82, ty: 1.4, by: -14, fL: 0.5 }],
    [4.4, { ...REST, rz: 2.5 }],
  ], [[0.1, 'heave', 0.6], [1.56, 'swing'], [1.76, 'step', { foot: 'R', power: 0.8 }], [1.88, 'slam', { near: 5, far: 15 }], [3.2, 'pull']], { active: [1.66, 1.92] }),

  // ------------------------------------------------------------ one hand, wide and flat, from his right to his left
  sweep: clip([
    [0, { ...HOLD }],
    [0.5, { hy: -1.1, hx: -0.4, hw: -26, sw: -26, sp: 20, azR: 56, elR: -16, rR: 0.82, tip: 0.2, bp: 4, by: -72, er: 70, np: 6, nw: 26 }],
    [1.05, { hy: -1.35, hx: -0.75, hw: -40, sw: -40, sp: 24, sr: 6, azR: 74, elR: -8, rR: 0.86, tip: 0, bp: 10, by: -150, er: 90, nw: 40, azL: 10, elL: -40, luR: 4 }],
    [1.32, { hy: -1.42, hw: -43, sw: -43, azR: 78, rR: 0.87, by: -158, bp: 11 }],
    [1.58, { hy: -1.6, hx: -0.1, hw: -8, sw: -18, sp: 28, azR: 56, elR: -22, rR: 0.95, by: -92, bp: -14, tip: 0.85, ty: 1.3, nw: 14 }],
    [1.74, { hw: 14, sw: 14, sp: 32, azR: 24, elR: -30, rR: 0.97, by: -14, hx: 0.5, nw: 0, tip: 1, ty: 1.1 }],
    [1.92, { hw: 28, sw: 34, azR: -16, elR: -24, rR: 0.92, by: 62, tip: 0.8, ty: 1.4, bp: -4, hx: 0.85, hy: -1.5, azL: 64, elL: -46 }],
    [2.25, { hw: 36, sw: 42, azR: -30, elR: -14, rR: 0.82, by: 118, tip: 0, bp: 12, sp: 22, sr: -4 }],
    [2.75, { hw: 32, sw: 36, sp: 20, by: 114, bp: 8, er: 90 }],
    [3.7, { ...REST }],
  ], [[0.1, 'heave', 0.5], [1.45, 'swing']], { active: [1.5, 1.98] }),

  // ------------------------------------------------------------ his blow is turned aside: the arm is thrown back and he goes with it
  reel: clip([
    [0, { hw: 12, sw: 12, sp: 30, hy: -1.5, hx: 0.4, azR: 24, elR: -28, rR: 0.97, bp: -10, by: -14, er: 90, tip: 1, ty: 1.2 }],
    [0.16, { hw: -8, sw: -22, sp: 10, azR: 56, elR: 0, rR: 0.92, tip: 0, bp: 26, by: -62, np: -8, hy: -1.1 }],
    [0.5, { hw: -26, sw: -44, sp: -14, sr: -9, hp: -6, hz: -0.9, hx: -0.5, azR: 80, elR: 22, rR: 0.9, bp: 54, by: -128, er: 80, np: -14, nw: 20, hy: -0.7, azL: 70, elL: 0, rL: 0.9, fL: 0.1, luL: 8, jaw: 14, ry: 0, rz: -0.9 }],
    [0.78, { ry: 1.0, rz: -2.6, hz: -1.7, sp: -18, bp: 40, by: -138 }],
    [1.05, { ry: 0, rz: -4.3, rx: -2.9, hz: -2.3, hy: -1.7, sp: 2, hp: 6, azL: 60, elL: -16, bp: 0, by: -120, elR: -14, np: 8, tip: 0 }],
    [1.35, { hy: -2.25, sp: 24, hp: 14, np: 14, tip: 1, ty: 0.2, bp: -14, elR: -34, azR: 66, jaw: 6 }],
    // he hangs there, breathing, wide open
    [2.6, { hy: -2.1, sp: 27, np: 10, jaw: 8, azL: 48, elL: -46, by: -96, er: 60 }],
    [3.3, { hy: -1.4, hz: -1.7, sp: 18, jaw: 0, ty: 0.6 }],
    [4.2, { ...REST, rz: -3.2, rx: -2.7, hz: -1.0 }],
  ], [[0, 'parried'], [1.05, 'step', { foot: 'R', power: 1.3 }], [1.3, 'groan']]),

  // ------------------------------------------------------------ enough small blows, and the leg gives
  stagger: clip([
    [0, { ...HOLD }],
    [0.18, { hy: -1.0, hx: 0.5, hr: 6, sr: -8, sp: 24, np: 18 }],
    [0.55, { hy: -1.9, hx: 0.75, hz: -0.4, hr: 9, sr: -13, sp: 30, sw: 16, hw: 8, np: 22, azL: 74, elL: -24, rL: 0.92, fL: 0.05, luL: 8, azR: 50, elR: -40, by: -52, er: 40, tip: 1, ty: 0.3, lz: 0.9, ly: 0, jaw: 10 }],
    [0.85, { ly: 0.9, lz: -0.9, lx: 2.8 }],
    [1.15, { ly: 0, lz: -2.8, lx: 3.1, hy: -2.35, hz: -1.4, hr: 2, sr: -5, sp: 26, azL: 60, elL: -40 }],
    [1.4, { hy: -2.6, sp: 34, np: 14 }],
    [2.7, { hy: -2.45, sp: 36, np: 12, jaw: 6, by: -48 }],
    [3.4, { hy: -1.5, sp: 20, jaw: 0, hz: -0.9 }],
    [4.2, { ...REST, lz: -1.8, lx: 2.9, hz: -0.5 }],
  ], [[0, 'hurt'], [1.15, 'step', { foot: 'L', power: 1.2 }], [1.4, 'groan']]),
};
for (const [n, c] of Object.entries(CLIPS)) c.name = n;
