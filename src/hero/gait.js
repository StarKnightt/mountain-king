// How a heavy man gets about: walking, running, flat out, and the short careful steps with the face to the enemy.
// Four movements of their own, not one played faster. Joint places and times follow measured running (ground contact shorter
// with speed, the knee giving under the weight, the heel coming up behind), written as a few keys.
import { Clip } from '../core/clip.js';

const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, l, h) => Math.min(h, Math.max(l, x)), ss = (l, h, x) => { const t = clamp((x - l) / (h - l), 0, 1); return t * t * (3 - 2 * t); };
const row = (t, x) => { let i = 0; while (i < t.length - 2 && x > t[i + 1][0]) i++; const [a, b] = [t[i], t[i + 1]], k = clamp((x - a[0]) / (b[0] - a[0]), 0, 1); return a.map((v, j) => lerp(v, b[j], k)); };
//                 speed, metres in one stride, share of it on the ground, how much of the ground share lies before the hips, half the width of the track
const FORWARD = [[0, 0.50, 0.68, 0.45, 0.115], [0.6, 0.90, 0.66, 0.44, 0.120], [1.9, 1.60, 0.60, 0.42, 0.120], [3.4, 2.35, 0.40, 0.38, 0.100], [5.3, 3.15, 0.28, 0.35, 0.098], [7.8, 4.00, 0.22, 0.31, 0.088]];
/** The foot in the air. x: 0 where it left the ground, 1 where it comes down; y: height of the sole; p: heel up in degrees */
const swing = (keys) => new Clip({ base: { x: 0, y: 0, p: 0 }, keys: keys.map(([t, x, y, p]) => [t, { x, y, p }]) });
const WALK = swing([[0, 0, 0, 36], [0.12, 0.02, 0.050, 46], [0.35, 0.32, 0.105, 32], [0.60, 0.72, 0.075, 4], [0.85, 1.03, 0.055, -15], [1, 1, 0, -15]]);
const RUN = swing([[0, 0, 0, 48], [0.14, -0.17, 0.16, 74], [0.34, 0.08, 0.40, 84], [0.54, 0.56, 0.39, 54], [0.71, 0.98, 0.26, 18], [0.87, 1.13, 0.11, -5], [1, 1, 0, -7]]);
const FLAT = swing([[0, 0, 0, 54], [0.14, -0.15, 0.20, 82], [0.32, 0.12, 0.50, 94], [0.51, 0.62, 0.52, 62], [0.69, 1.10, 0.37, 22], [0.86, 1.22, 0.15, 0], [1, 1, 0, -2]]);
const STEP = swing([[0, 0, 0, 10], [0.2, 0.08, 0.055, 14], [0.5, 0.52, 0.085, 6], [0.8, 0.96, 0.045, 0], [1, 1, 0, 0]]);
const A = {}, B = {}, C = {}, D = {};

/** What one stride is like at this speed; rel: the way he goes against the way he faces. */
export function stride(v, rel) {
  const side = Math.abs(Math.sin(rel)), st = ss(0.75, 1.25, Math.abs(rel)), [, S0, d0, a0, w0] = row(FORWARD, v), reach = lerp(0.66, 0.50, side) * Math.min(1, Math.sqrt(v / 1.9)) + Math.max(0, v - 2.2) * 0.10, d = lerp(d0, 0.56, st), S = lerp(S0, Math.max(0.3, reach / 0.56), st);
  return { S, d, st, ground: S * d, ahead: lerp(a0, 0.5, st), wide: lerp(w0, 0.125 + 0.045 * side, st), run: ss(1.9, 4.4, v), flat: ss(5.5, 7.6, v), back: Math.cos(rel) };
}
/** Where a foot is at ph 0..1 of its stride: { on, x, y, p }. x 1..0 along the ground share, then through the air. */
export function foot(ph, G, out = {}) {
  const { d, run, flat, st, back } = G;
  if (ph < d) { const u = ph / d, land = lerp(lerp(-15, -7, run), -2, flat) * (1 - st) + st * -11 * back, off = lerp(lerp(lerp(36, 48, run), 54, flat), 10, st), from = lerp(lerp(0.55, 0.44, run), 0.72, st); out.on = true; out.x = 1 - u; out.y = 0; out.p = u < 0.14 ? land * (1 - ss(0, 0.14, u)) : u > from ? off * ((u - from) / (1 - from)) ** 1.5 : 0; return out; }
  const u = (ph - d) / (1 - d); WALK.sample(u, A); RUN.sample(u, B); FLAT.sample(u, C); STEP.sample(u, D); out.on = false; out.u = u; const land = -11 * back * ss(0.5, 1, u);
  for (const k of ['x', 'y', 'p']) out[k] = lerp(lerp(lerp(A[k], B[k], run), C[k], flat), k === 'p' ? D[k] + land : D[k], st); return out;
}
const arm = 0.532, deg = 180 / Math.PI, pass = (B0, M, F, q) => M.map((m, i) => m + ((F[i] - B0[i]) / 2) * q + ((F[i] + B0[i]) / 2 - m) * q * q), mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
/** Hand from the shoulder (outward, up, forward) as the angles the arm is spoken in. */
const reach = ([x, y, z]) => { const l = Math.hypot(x, y, z); return [Math.atan2(x, z) * deg, Math.asin(y / l) * deg, l / arm]; };
/** The body over the feet. ph: phase of the left foot, 0 as it lands. */
export function body(ph, G, lean, out = {}) {
  const { d, run, flat, st, back } = G, w = ph * Math.PI * 2, mid = w - Math.PI * 2 * d * 0.45, over = Math.cos(mid), sink = Math.cos(mid * 2), late = Math.cos(mid * 2 - 0.7), lead = Math.cos(w + 0.35), L = (a, b, c) => lerp(lerp(a, b, run), c, flat);
  const hw = -lead * L(7, 12, 16), hr = over * L(3.2, 4.6, 4.2) - lean * 0.45, hp = L(1.5, 7, 15), sp = L(2.0, 6.5, 13) + late * L(0.5, 2.4, 2.2), q = -Math.cos(w + 0.15);
  const [azL, elL, rL] = reach(mix3(pass([0.085, -0.475, -0.16], [0.085, -0.495, 0.02], [0.055, -0.455, 0.21], q), mix3(pass([0.090, -0.385, -0.045], [0.070, -0.325, 0.170], [-0.005, -0.170, 0.330], q), pass([0.100, -0.365, -0.115], [0.070, -0.310, 0.170], [-0.020, -0.085, 0.355], q), flat), run));
  const [azR, elR, rR] = reach(mix3([0.120, -0.470, 0.03 - q * 0.055], mix3([0.185, -0.415, -0.120 - q * 0.075], [0.205, -0.370, -0.215 - q * 0.070], flat), run));
  Object.assign(out, {
    hx: over * L(0.034, 0.022, 0.016), hy: L(0.004 + sink * 0.010, -0.070 - sink * 0.032, -0.078 - sink * 0.027), hz: 0, hp, hw, hr, sp, sw: lead * L(13, 25, 30), sr: -hr * 0.75 - lean * 0.30, np: -(hp * 0.65 + sp * 0.25), nw: 0, nr: 0,
    azL, elL, rL, azR, elR, rR, ebL: 0, ebR: 0, inL: L(0.55, 1, 1), inR: L(0.3, 0.5, 0.5), luL: 1 - late * L(0.8, 3.2, 3), luR: 1 - late * L(0.8, 3.2, 3), fwL: 0, fwR: -3, wcL: -6, fL: L(0.42, 0.72, 0.8),
    bp: L(-24, -15, -20) - late * L(1.5, 3.5, 3) - q * 3, by: lerp(-20, -142, ss(0.1, 0.7, run)), er: 0, sl: 0.2 * run, two: 0, brace: 0, tuck: 0, lift: 0,
  });
  // with the face to the enemy: low, the point up between them, hips turned a little the way he goes
  if (st > 0.001) { const T = { hx: over * 0.022, hy: -0.088 - sink * 0.014, hz: -0.02 * back, hp: 5, hw: -8 - lead * 4 * back, hr: over * 2.2, sp: 8 + late, sw: -4 + lead * 3 * back, sr: -over * 1.6, np: -6, nw: 12, nr: 0, azL: 27, elL: -46 + late * 1.5, rL: 0.74, azR: 14, elR: -42 + late * 1.5, rR: 0.74, inL: 0.3, inR: 0, luL: 0, luR: 0, fwL: 4, fwR: 6, wcL: -8, fL: 0.42, bp: 40 - late * 1.5, by: 14, er: 20, sl: 0 }; for (const n in T) out[n] = lerp(out[n], T[n], st); }
  return out;
}
