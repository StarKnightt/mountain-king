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
    [0.95, { hy: -0.5, hz: -0.95, hp: -3, hw: -22, sp: -6, sw: -20, np: 14, two: 1, azR: 2, elR: 40, rR: 0.7, bp: 112, by: 2, luR: 8, luL: 8, azL: 6, elL: 40, rL: 0.72, fL: 1 }],
    // the breath at the top
    [1.35, { hy: -0.32, hz: -1.25, hp: -6, hw: -24, sp: -16, sw: -18, np: 24, azR: -4, elR: 66, rR: 0.74, bp: 142, by: 0, luR: 12, luL: 12, ry: 0, rz: -0.9, rp: 0 }],
    [1.54, { hy: -0.25, hz: -0.8, hw: -18, sp: -18, sw: -12, elR: 70, bp: 148, ry: 1.0, rz: 1.0, rp: 12 }],
    [1.67, { ry: 0, rz: 3.0, rp: 0, hy: -0.95, hz: 0.25, hw: -4 }],
    // hips drop, back folds, arms come over, the blade arrives last
    [1.76, { hy: -1.6, hz: 0.95, hp: 22, hw: 2, sp: 26, sw: 4, np: -8, azR: -8, elR: 14, rR: 0.93, bp: 72, by: 0, luR: 0, luL: 0, tip: 0 }],
    [1.88, { hy: -2.15, hz: 1.3, hp: 29, sp: 46, elR: -20, rR: 0.92, bp: -18, tip: 1, ty: -0.25 }],
    [2.1, { hy: -2.45, hp: 31, sp: 51, np: -16, elR: -24, ty: -0.55 }],
    [2.8, { hy: -2.25, sp: 48, np: -20, two: 1, tip: 1, ty: -0.5 }],
    // the blade is stuck: a tug, and out it comes
    [3.2, { hy: -1.7, hz: 0.3, sp: 38, two: 0.9, ty: -0.2, by: 0 }],
    [3.65, { hy: -0.9, hz: 0.2, hp: 10, sp: 20, np: 0, two: 0, azR: 28, elR: -46, rR: 0.82, ty: 1.4, by: -14, fL: 0.5 }],
    [4.4, { ...REST, rz: 3.0 }],
  ], [[0.1, 'heave', 0.6], [1.56, 'swing'], [1.67, 'step', { foot: 'R', power: 1.0 }], [1.88, 'slam', { near: 5, far: 15 }], [3.2, 'pull']], { active: [1.66, 1.92] }),

  // ------------------------------------------------------------ one hand, wide and flat, from his right to his left
  sweep: clip([
    [0, { ...HOLD }],
    [0.5, { hy: -1.1, hx: -0.4, hw: -26, sw: -26, sp: 20, azR: 56, elR: -16, rR: 0.82, tip: 0.2, bp: 4, by: -72, er: 70, np: 6, nw: 26 }],
    [1.05, { hy: -1.35, hx: -0.75, hw: -40, sw: -40, sp: 24, sr: 6, azR: 74, elR: -8, rR: 0.86, tip: 0, bp: 10, by: -150, er: 90, nw: 40, azL: 10, elL: -40, luR: 4 }],
    [1.32, { hy: -1.42, hw: -43, sw: -43, azR: 78, rR: 0.87, by: -158, bp: 11 }],
    [1.58, { hy: -2.1, hx: -0.1, hw: -8, sw: -18, sp: 36, azR: 56, elR: -28, rR: 0.95, by: -92, bp: -14, tip: 0.85, ty: 0.9, nw: 14 }],
    [1.74, { hw: 14, sw: 14, hy: -2.3, sp: 41, azR: 24, elR: -37, rR: 0.97, by: -14, hx: 0.5, nw: 0, tip: 1, ty: 0.75 }],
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
    [1.02, { ry: 0, rz: -4.3, rx: -2.7, rp: 18, hz: -2.2, hy: -1.5, sp: 8, hp: 8, azL: 60, elL: -16, bp: 0, by: -120, elR: -14, np: 8, tip: 0, lz: 0.9, ly: 0 }],
    [1.18, { ly: 0.8, lz: -0.2, lp: 14 }],
    [1.38, { ly: 0, lz: -0.9, lp: 0, rp: 50, hz: -2.5, hy: -2.95, sp: 38, hp: 22, np: 20, tip: 1, ty: 0.2, bp: -14, elR: -34, azR: 66, jaw: 8, gL: 1, gxL: 3.5, gyL: 0.95, gzL: 1.4, fL: 0.4 }],
    [1.55, { hy: -3.1, sp: 43, np: 26 }],
    // he hangs there, breathing, wide open; the head comes up last
    [2.1, { hy: -2.95, sp: 40, np: 22 }],
    [2.75, { hy: -3.05, sp: 42, np: 20, jaw: 8, by: -96, er: 60, gL: 1 }],
    [3.2, { hy: -2.1, hz: -2.2, sp: 28, np: -6, jaw: 0, ty: 0.6, gL: 0, azL: 48, elL: -46, fL: 0.35, rp: 26 }],
    [4.2, { ...REST, rz: -3.4, rx: -2.6, lz: -0.9, hz: -2.0 }],
  ], [[0, 'parried'], [1.02, 'step', { foot: 'R', power: 1.3 }], [1.38, 'step', { foot: 'L', power: 0.9 }], [1.42, 'groan']]),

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

  // ------------------------------------------------------------ two steps, two cuts: down from the right, then back flat from the left
  combo: clip([
    [0, { ...HOLD }],
    [0.45, { hy: -0.95, hx: 0.3, hw: -22, sw: -26, sp: 10, azR: 52, elR: 6, rR: 0.78, tip: 0, bp: 62, by: -60, er: 40, np: 6, nw: 18 }],
    [0.84, { hy: -0.6, hx: 0.6, hz: -0.4, hw: -30, sw: -34, sp: -4, azR: 50, elR: 36, rR: 0.8, bp: 106, by: -62, er: 35, ry: 0.5, rz: -0.6, rp: 14, azL: 50, elL: -40 }],
    [1.06, { ry: 1.0, rz: 1.5, rp: 0, hz: 0.3 }],
    [1.20, { hy: -2.1, hx: 0.1, hz: 1.2, hw: 2, sw: 4, sp: 38, azR: 18, elR: -26, rR: 0.96, bp: -4, by: -14, er: 55, ry: 0, rz: 2.9, tip: 0.9, ty: 0.8, nw: 0 }],
    [1.34, { hy: -2.2, hz: 1.5, hw: 20, sw: 26, sp: 39, azR: -18, elR: -34, rR: 0.9, bp: -8, by: 58, er: 70, tip: 1, ty: 0.8 }],
    [1.62, { hx: -0.4, hz: 1.8, hw: 30, sw: 38, azR: -30, elR: -16, rR: 0.8, by: 112, er: 80, tip: 0.4, ty: 1.8, bp: 8, sp: 22, ly: 0, lz: 0.9, lp: 14 }],
    [1.90, { hx: -0.5, hz: 2.2, hw: 34, sw: 42, by: 124, er: 84, ly: 1.0, lz: 2.6, lp: 0, hy: -1.2 }],
    [2.08, { ly: 0, lz: 4.9, hx: 0, hz: 3.3, hw: 8, sw: 12, azR: 4, elR: -33, rR: 0.95, by: 36, tip: 1, ty: 0.8, hy: -2.2, sp: 39 }],
    [2.26, { hw: -18, sw: -22, azR: 44, elR: -18, rR: 0.95, by: -50, tip: 0.8, ty: 1.4 }],
    [2.56, { hw: -28, sw: -32, azR: 62, by: -104, tip: 0, bp: 8, hy: -1.4, sp: 22 }],
    [3.1, { hw: -24, sw: -27, by: -96, hy: -1.3 }],
    [4.0, { ...REST, lz: 4.9, rz: 2.9, hz: 3.7 }],
  ], [[0.1, 'heave', 0.6], [0.98, 'swing'], [1.20, 'step', { foot: 'R', power: 1.0 }], [1.94, 'swing'], [2.08, 'step', { foot: 'L', power: 1.0 }]], { active: [1.04, 2.40], hits: [[1.04, 1.38], [1.94, 2.40]] }),

  // ------------------------------------------------------------ the foot comes up, waits, and the ground rings
  stomp: clip([
    [0, { ...HOLD }],
    [0.5, { hx: 0.7, hy: -0.6, hr: 4, sr: -6, ry: 0.6, rz: -0.6, rp: 16, azL: 60, elL: -30, tip: 1 }],
    [1.02, { hx: 1.05, hy: -0.15, hz: -0.35, hp: -6, sp: -8, sr: -9, ry: 3.3, rz: 1.5, rx: -2.1, rp: -10, np: 24, azL: 76, elL: -8, rL: 0.95, fL: 0.1, azR: 48, elR: -44 }],
    [1.30, { ry: 3.7, hy: -0.08, hz: -0.4 }],
    [1.46, { ry: 0, rz: 1.9, rp: 0, hy: -1.8, hz: 0.55, hx: -0.15, sp: 28, hp: 15, hr: -3, sr: 4, np: 4, azL: 54, elL: -36 }],
    [1.72, { hy: -2.15, sp: 33 }],
    [2.3, { hy: -1.6, sp: 26 }],
    [3.1, { ...REST, rz: 1.9, hz: 0.6 }],
  ], [[0.1, 'heave', 0.5], [1.32, 'swing'], [1.46, 'stomp', { foot: 'R', power: 1.7 }]], { active: [1.40, 1.50], hits: [] }),

  // ------------------------------------------------------------ two long steps back: whoever clings to his feet stands in the open
  back: clip([
    [0, { ...HOLD }],
    [0.28, { hy: -1.3, hz: 0.2, sp: 24, np: -6 }],
    [0.50, { ly: 1.0, lz: -1.4, lp: 18, hz: -0.9, hy: -0.9, sp: 10 }],
    [0.74, { ly: 0, lz: -3.6, lp: 0, hz: -2.1, hy: -1.5, sp: 14, hr: 3 }],
    [0.96, { ry: 1.0, rz: -3.9, rp: 18, hz: -3.4, hy: -0.95, hr: 0 }],
    [1.22, { ry: 0, rz: -6.0, rp: 0, hz: -4.6, hy: -1.5, sp: 18 }],
    [1.75, { ...REST, lz: -3.6, rz: -6.0, hz: -4.8 }],
  ], [[0.05, 'heave', 0.4], [0.74, 'step', { foot: 'L', power: 1.0 }], [1.22, 'step', { foot: 'R', power: 1.1 }]], { hits: [] }),

  // ------------------------------------------------------------ an open hand, low over the grass
  grab: clip([
    [0, { ...HOLD }],
    [0.5, { hy: -1.0, hz: -0.3, hw: 14, sw: 18, sp: 8, azL: 70, elL: -6, rL: 0.9, fL: 0, np: 10, wcL: -20 }],
    [0.95, { hy: -0.9, hz: -0.65, hw: 20, sw: 27, sp: 0, azL: 80, elL: 14, rL: 0.96 }],
    [1.18, { hy: -0.95, hw: 21, sw: 28 }],
    [1.31, { ly: 0.9, lz: 2.4, lp: 8 }],
    [1.44, { ly: 0, lz: 3.2, lp: 0, hy: -2.95, hz: 1.9, hp: 31, hw: -10, sw: -16, sp: 47, gL: 1, gxL: 0.6, gyL: 1.5, gzL: 7.2, fL: 0.05, wcL: -30, np: -22 }],
    [1.62, { fL: 0.85, hy: -3.05 }],
    [2.0, { hy: -2.8, fL: 1 }],
    [2.6, { gL: 0, azL: 40, elL: -40, rL: 0.86, hy: -1.3, sp: 22, hp: 10, hw: 0, sw: 0, fL: 0.6, wcL: 0, np: 4, hz: 1.7 }],
    [3.3, { ...REST, lz: 3.2, hz: 1.1 }],
  ], [[0.1, 'heave', 0.5], [1.24, 'swing'], [1.44, 'step', { foot: 'L', power: 1.0 }]], { active: [1.30, 1.66], hits: [], aims: 1.16 }),
  // caught: up to his eyes, a long look, and away with you
  squeeze: clip([
    [0, { hy: -2.6, hz: 1.0, hp: 26, hw: -10, sw: -16, sp: 44, gL: 1, gxL: 0.6, gyL: 1.5, gzL: 7.2, fL: 0.85, np: -22 }],
    [0.7, { gL: 0, azL: 6, elL: 2, rL: 0.80, hy: -1.0, hz: 0, hp: 6, sp: 12, hw: 4, sw: 4, fL: 1, np: 8 }],
    [1.5, { azL: 4, elL: 4, rL: 0.76, sp: 10, np: 12 }],
    [1.95, { hw: 22, sw: 28, azL: 66, elL: 18, rL: 0.9, sp: 2, hz: -0.5 }],
    [2.20, { hw: -10, sw: -16, azL: 4, elL: 0, rL: 1, fL: 0.1, sp: 26, hz: 0.6 }],
    [2.5, { sw: -26, azL: -14, elL: -34, sp: 30 }],
    [3.4, { ...REST }],
  ], [[1.0, 'crush'], [2.12, 'fling']], { hits: [] }),

  // ------------------------------------------------------------ a rock out of the meadow
  throw: clip([
    [0, { ...HOLD }],
    [0.62, { hy: -2.7, hz: 0.5, hp: 26, sp: 46, hw: 10, sw: 6, gL: 1, gxL: 3.7, gyL: 1.2, gzL: 4.0, fL: 0.1, np: -10 }],
    [0.92, { fL: 0.75, hy: -2.75 }],
    [1.5, { gL: 0, hy: -0.7, hz: -0.5, hp: 0, sp: -4, hw: 26, sw: 30, azL: 66, elL: 40, rL: 0.62, np: 16, nw: -20 }],
    [1.88, { hw: 30, sw: 35, hz: -0.85, elL: 50, sp: -8, ry: 0, rz: -0.9 }],
    [2.02, { ry: 0.8, rz: 0.6, sw: 12, hw: 8 }],
    [2.12, { ry: 0, rz: 1.8, hw: -8, sw: -14, sp: 26, hp: 10, hz: 0.95, hy: -1.3, azL: 8, elL: 24, rL: 1, fL: 0.05, nw: 0 }],
    [2.36, { sw: -26, elL: -34, azL: -12, sp: 34, hy: -1.6 }],
    [3.2, { ...REST, rz: 1.8, hz: 0.6 }],
  ], [[0.1, 'heave', 0.4], [0.80, 'lift'], [2.05, 'throw'], [2.12, 'step', { foot: 'R', power: 0.8 }]], { active: [2.0, 2.1], hits: [] }),

  // ------------------------------------------------------------ the mountain leaves the ground
  leap: clip([
    [0, { ...HOLD }],
    [0.55, { hy: -2.7, hz: -0.5, hp: 24, sp: 44, np: -4, azL: 116, elL: -36, rL: 0.9, azR: 98, elR: -42, tip: 0, bp: 8, by: -92 }],
    [0.90, { hy: -3.15, sp: 49, np: -10, hp: 28 }],
    // the hips leave first, the toes last
    [1.03, { hy: -0.6, hz: 0.5, sp: 18, hp: 14, lp: 36, rp: 36, azL: 70, elL: -20 }],
    [1.10, { hy: 0.6, hz: 0.6, sp: 0, hp: 4, lp: 48, rp: 48, ly: 0.3, ry: 0.4, azL: 36, elL: 16, elR: 30, azR: 12, bp: 84, by: -10, np: 2 }],
    // one knee high, the other leg behind him
    [1.48, { hy: 4.6, hz: 0, ly: 6.3, ry: 4.3, lz: 2.5, rz: -3.1, lp: 10, rp: 62, sp: -16, hp: -8, azL: 6, elL: 40, two: 1, azR: 0, elR: 62, rR: 0.74, bp: 140, by: 0, np: 20 }],
    [1.80, { hy: 2.9, ly: 3.3, ry: 2.7, lz: 2.3, rz: -1.8, lp: 0, rp: 24, sp: -16, elR: 68, bp: 146 }],
    [2.00, { hy: -1.2, ly: 0, ry: 0, lz: 1.8, rz: -0.6, lp: 0, rp: 0, sp: 24, hp: 14, elR: 14, rR: 0.93, bp: 64, lx: 2.7, rx: -2.7 }],
    [2.13, { hy: -2.7, hz: 0.7, sp: 46, hp: 24, elR: -22, bp: -18, tip: 1, ty: -0.2, np: -12 }],
    [2.35, { hy: -2.95, sp: 50, ty: -0.5 }],
    [3.0, { hy: -2.6, sp: 46, two: 1 }],
    [3.45, { hy: -1.6, two: 0.8, sp: 34, ty: -0.1 }],
    [3.9, { hy: -0.9, sp: 20, hp: 10, np: 0, two: 0, azR: 28, elR: -46, rR: 0.82, ty: 1.4, by: -14 }],
    [4.6, { ...REST, lz: 1.8, rz: -0.6, hz: 0.5 }],
  ], [[0.1, 'heave', 1], [1.04, 'jump'], [1.95, 'swing'], [2.00, 'land', { power: 2 }], [2.13, 'slam', {}], [3.45, 'pull']], { active: [1.94, 2.17], hits: [[1.98, 2.17]], fly: [1.04, 2.00] }),

  // ------------------------------------------------------------ half of him is gone: the armour bursts and what was inside comes out
  burst: clip([
    [0, { ...HOLD }],
    [0.35, { hy: -1.9, hz: -0.4, sp: 40, np: 20, azL: 12, elL: -36, rL: 0.66, hw: 8, hr: 4, sr: -6, fL: 0.6 }],
    [1.1, { hy: -2.5, sp: 52, np: 26, azL: 2, elL: -44, rL: 0.56, hr: 0, sr: 0 }],
    [2.1, { hy: -2.6, sp: 54, np: 28 }],
    [2.50, { hy: 0.05, hz: -0.6, hp: -8, sp: -20, np: -18, jaw: 28, azL: 82, elL: 14, rL: 1, fL: 0.05, azR: 80, elR: 10, rR: 0.92, bp: 34, by: -92, tip: 0, luL: 12, luR: 12 }],
    [3.6, { jaw: 24, np: -14, sp: -17 }],
    [4.6, { ...REST }],
  ], [[0, 'hurt'], [1.1, 'rumble2'], [2.46, 'burst'], [2.6, 'roar']], { hits: [] }),

  // ------------------------------------------------------------ nearly done for, and angrier than ever (only on the mountain's own way)
  rage: clip([
    [0, { ...HOLD }],
    [0.45, { hy: -1.9, hz: -0.4, sp: 42, np: 22, azL: 16, elL: -40, rL: 0.66, fL: 0.8, sr: -4 }],
    [0.85, { hy: -2.2, sp: 48, np: 24 }],
    [1.15, { hy: -0.2, hz: -0.5, hp: -6, sp: -16, np: -16, jaw: 28, azL: 78, elL: 8, rL: 0.98, fL: 0.05, azR: 70, elR: -6, rR: 0.9, bp: 24, by: -84, tip: 0, luL: 10, luR: 10 }],
    [1.95, { jaw: 22, np: -12, sp: -13 }],
    [2.7, { ...REST }],
  ], [[0.05, 'heave', 1], [0.5, 'rumble2'], [1.12, 'roar']], { hits: [] }),

  // ------------------------------------------------------------ the last one: a knee, a fist, the long stone laid on the grass before you
  kneel: clip([
    [0, { ...HOLD }],
    [0.4, { hy: -1.4, hz: -0.4, hr: 5, sr: -8, sp: 24, np: 16, azL: 66, elL: -30, jaw: 10 }],
    [0.75, { ry: 0.8, rz: -2.4, hy: -1.9 }],
    [1.05, { ry: 0, rz: -3.3, rp: 50, hy: -3.0, hz: 0.1, hp: 24, hr: 0, sr: 0, sp: 40, np: 8, lz: 1.9, lx: 2.4 }],
    [1.5, { gR: 1, gxR: -2.0, gyR: 1.75, gzR: 6.0, bp: -4, by: 8, er: 90, tip: 1, ty: 0.32, gL: 1, gxL: 4.1, gyL: 0.95, gzL: 3.6, fL: 0.9, hy: -3.15, sp: 46, rR: 1 }],
    [2.4, { hy: -3.05, sp: 45, np: 4, jaw: 6 }],
    [4.4, { hy: -3.15, sp: 47 }],
    [6.4, { hy: -3.05, sp: 45 }],
    [8.4, { hy: -3.15, sp: 47 }],
    [9.6, { hy: -3.0, sp: 44, gR: 1, gL: 1 }],
    [10.6, { hy: -1.6, sp: 22, gR: 0, gL: 0, ty: 0.8, rz: -3.3 }],
    [11.6, { ...REST, rz: -2.2, lz: 1.9 }],
  ], [[0, 'hurt'], [1.05, 'step', { foot: 'R', power: 1.6 }], [1.5, 'groan'], [10.0, 'heave', 1]], { hits: [], until: 9.6 }),

  // ------------------------------------------------------------ the light goes out of the crown. He puts the sword down, lies down, and is a hill
  rest: clip([
    [0, { hy: -3.1, hz: 0.1, hp: 24, sp: 46, np: 4, gR: 1, gxR: -2.0, gyR: 1.75, gzR: 6.0, bp: -4, by: 8, er: 90, tip: 1, ty: 0.32, gL: 1, gxL: 4.1, gyL: 0.95, gzL: 3.6, fL: 0.9, ry: 0, rz: -3.3, rp: 50, lz: 1.9, lx: 2.4, fR: 1 }],
    [0.07, { np: 26, sp: 52, hy: -3.3, luL: 10, luR: 10 }],
    [0.32, { np: 22, sp: 50 }],
    [0.72, { np: -24, sp: 37, jaw: 18, hy: -2.9, luL: 0, luR: 0 }],
    [1.1, { np: -20, sp: 39 }],
    [1.9, { np: 6, sp: 46, jaw: 0, hy: -3.1 }],
    [3.2, { fR: 0.05, np: 14 }],
    [4.6, { gxR: -3.4, gzR: 5.2, gyR: 0.8, hy: -3.4, sp: 50 }],
    [5.6, { ly: 0.3, lz: -1.0, lp: 40, hy: -3.7, hz: 0.6 }],
    [6.8, { ly: 0, lz: -3.2, lp: 58, hy: -4.5, hz: 0.6, hp: 46, sp: 56, np: 18, gyL: 0.7, gzL: 5.4, gxL: 3.2, fL: 0.3, gzR: 5.6, gxR: -3.2, gyR: 0.6 }],
    [8.6, { hy: -5.15, hp: 56, sp: 60, np: 26, nw: 14, hr: 3 }],
    [11, { hy: -5.2 }],
  ], [[0, 'wound'], [3.1, 'laydown'], [6.8, 'step', { foot: 'L', power: 1.2 }], [8.2, 'settle']], { hits: [], stay: true }),
};
CLIPS.smash.side = 1.7; /* the slab comes down over his right shoulder, not over his nose */ CLIPS.smash.hits = [[1.66, 1.92]]; CLIPS.sweep.hits = [[1.5, 1.98]];
for (const [n, c] of Object.entries(CLIPS)) c.name = n;
