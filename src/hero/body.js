// The one who came up the valley. A traveller's kit that has seen weather: striped linen, stitched leather over it, steel where it counts,
// ridged helm with a nose guard, a red scarf wound over mouth and neck, and the long red cape (cape.js).
export const JOINTS = {
  root: [0, 0, 0], pelvis: [0, 0.97, 0], spine: [0, 1.09, -0.005], chest: [0, 1.25, -0.012], neck: [0, 1.475, -0.005], head: [0, 1.555, 0.012],
  clavL: [0.035, 1.425, 0], armL: [0.185, 1.42, -0.012], foreL: [0.292, 1.165, -0.03], handL: [0.375, 0.93, 0.022],
  thighL: [0.093, 0.945, 0], shinL: [0.112, 0.515, 0.012], footL: [0.122, 0.09, -0.02], toeL: [0.134, 0.03, 0.125],
};
export const PARENTS = { root: null, pelvis: 'root', spine: 'pelvis', chest: 'spine', neck: 'chest', head: 'neck', clavL: 'chest', armL: 'clavL', foreL: 'armL', handL: 'foreL', thighL: 'pelvis', shinL: 'thighL', footL: 'shinL', toeL: 'footL' };
// fingers: rest half open, so that glove leather never touches itself while it is sculpted. index, middle, ring, little
const turnTo = (p, len, deg) => { const q = (deg * Math.PI) / 180; return [p[0] - Math.sin(q) * len, p[1] - Math.cos(q) * len, p[2]]; };
export const FINGERS = [['i', 0.0605, 0.96, 0.001], ['m', 0.0400, 1.04, -0.001], ['r', 0.0195, 0.97, 0.0005], ['p', 0.0000, 0.82, 0.004]].map(([n, z, l, up]) => { const a = [0.388, 0.8425 + up, z], b = turnTo(a, 0.040 * l, 30), c = turnTo(b, 0.0265 * l, 64), d = turnTo(c, 0.0195 * l, 84); return { n, a, b, c, d }; });
for (const f of FINGERS) { JOINTS[f.n + '1L'] = f.a; JOINTS[f.n + '2L'] = f.b; JOINTS[f.n + '3L'] = f.c; PARENTS[f.n + '1L'] = 'handL'; PARENTS[f.n + '2L'] = f.n + '1L'; PARENTS[f.n + '3L'] = f.n + '2L'; }
JOINTS.t1L = [0.383, 0.905, 0.050]; JOINTS.t2L = [0.368, 0.902, 0.074]; JOINTS.t3L = [0.343, 0.897, 0.078]; PARENTS.t1L = 'handL'; PARENTS.t2L = 't1L'; PARENTS.t3L = 't2L';
// long in the leg: everything under the belt is stretched, everything over it moves up as it is
export const UP = 0.0485, LEG = 1.05; for (const n of Object.keys(JOINTS)) if (n !== 'root') { const p = JOINTS[n]; JOINTS[n] = /^(thigh|shin|foot|toe)/.test(n) ? [p[0], p[1] * LEG, p[2]] : [p[0], p[1] + UP, p[2]]; }
for (const n of Object.keys(JOINTS).filter((k) => k.endsWith('L'))) { const r = n.slice(0, -1) + 'R', p = JOINTS[n], q = PARENTS[n]; JOINTS[r] = [-p[0], p[1], p[2]]; PARENTS[r] = q.endsWith('L') ? q.slice(0, -1) + 'R' : q; }
export const BONES = Object.keys(JOINTS);
/** What a part is made of. */
export const M = { dark: 0, coat: 1, leather: 2, iron: 3, scarf: 4, wool: 5, brass: 6, eye: 7, skin: 8, strap: 9, iron2: 10 };

const ell = (c, r, w, m, o = {}) => ({ t: 'ell', c, r, w, m, k: 0.02, ...o });
const box = (c, b, w, m, o = {}) => ({ t: 'box', c, b, w, m, rr: Math.min(...b) * 0.6, k: 0.006, ...o });
const cone = (a, b, ra, rb, w, m, o = {}) => ({ t: 'cone', a, b, ra, rb, w, m, k: 0.02, ...o });
const ring = (c, R, b, w, m, o = {}) => ({ t: 'ring', c, R, b, w, m, k: 0.004, ...o });
const cut = (s) => ({ ...s, op: 's' });
const H = { head: 1 }, C = { chest: 1 }, S = { spine: 1 }, P = { pelvis: 1 }, CS = { chest: 0.55, spine: 0.45 }, SP = { spine: 0.45, pelvis: 0.55 }, TH = { thighL: 0.90, pelvis: 0.10 }, F = { foreL: 1 }, SH = { shinL: 1 };
const one = [], left = [], legs = [], hand = [], skirt = [];
const flip = (s) => { // the right side
  const o = { ...s, ...s.right }, mx = (v) => [-v[0], v[1], v[2]];
  for (const k of ['c', 'a', 'b']) if (o[k] && !(k === 'b' && o.t !== 'cone')) o[k] = mx(o[k]);
  if (o.q) o.q = [o.q[0], -o.q[1], -o.q[2]];
  o.w = Object.fromEntries(Object.entries(o.w).map(([b, x]) => [b.endsWith('L') ? b.slice(0, -1) + 'R' : b, x])); return o;
};
/** A buckle: a frame with a tongue. n: which way it looks (degrees round y), r: tilt in its own plane */
const buckle = (c, w, h, W, ry, rz) => { const q = [0, ry, rz], a = (ry * Math.PI) / 180, b = (rz * Math.PI) / 180, at = (x, y, z) => { const X = x * Math.cos(b) - y * Math.sin(b), Y = x * Math.sin(b) + y * Math.cos(b); return [c[0] + X * Math.cos(a) + z * Math.sin(a), c[1] + Y, c[2] - X * Math.sin(a) + z * Math.cos(a)]; }, o = { q, rr: 0.0022, k: 0.0015 }; return [box(at(0, h, 0), [w, 0.0028, 0.0032], W, M.brass, o), box(at(0, -h, 0), [w, 0.0028, 0.0032], W, M.brass, o), box(at(w, 0, 0), [0.0028, h, 0.0032], W, M.brass, o), box(at(-w, 0, 0), [0.0028, h, 0.0032], W, M.brass, o), box(at(0, 0, 0.002), [w, 0.0018, 0.0020], W, M.brass, { ...o, rr: 0.0015 })]; };
// ---------------------------------------------------------------- trunk: linen under stitched leather, narrow at the belt
one.push(
  cone([0, 1.315, -0.012], [0, 1.12, -0.002], 0.142, 0.106, CS, M.leather, { f: [1.02, 0.70], k: 0.05 }), cone([0, 1.14, 0], [0, 0.95, 0], 0.110, 0.142, SP, M.leather, { f: [1, 0.75], k: 0.05 }),
  ell([0, 1.405, -0.026], [0.165, 0.062, 0.080], C, M.leather, { k: 0.035 }), ell([0.062, 1.345, 0.046], [0.080, 0.062, 0.044], C, M.leather, { k: 0.05 }), ell([-0.062, 1.345, 0.046], [0.080, 0.062, 0.044], C, M.leather, { k: 0.05 }), ell([0, 1.290, 0.040], [0.105, 0.110, 0.050], CS, M.leather, { k: 0.04 }),
  ell([0.075, 1.340, -0.070], [0.075, 0.085, 0.036], C, M.leather, { k: 0.04 }), ell([-0.075, 1.340, -0.070], [0.075, 0.085, 0.036], C, M.leather, { k: 0.04 }),
  // the panels of the jerkin stand a little proud: a yoke, two broad bands under the ribs
  ring([0, 1.196, -0.004], 0.1290, [0.0050, 0.022], CS, M.strap, { f: [1.02, 0.735], k: 0.003 }), ring([0, 1.146, -0.002], 0.1215, [0.0050, 0.021], S, M.leather, { f: [1.01, 0.745], k: 0.003 }),
  box([0, 1.290, 0.1035], [0.0090, 0.085, 0.0045], CS, M.strap, { q: [-6, 0, 0], k: 0.003, rr: 0.003 }), ...[1.36, 1.33, 1.30, 1.27, 1.24].map((y) => ell([0.0, y, 0.1085 - (1.36 - y) * 0.075], [0.0036, 0.0036, 0.0030], CS, M.brass, { k: 0.001 })),
  // two belts, one straight, one let down over the hip
  ring([0, 1.062, 0.001], 0.1330, [0.0060, 0.0185], SP, M.strap, { f: [1.01, 0.79], rr: 0.004, k: 0.003 }), ring([0, 1.000, 0.004], 0.1560, [0.0060, 0.0165], P, M.strap, { f: [1.0, 0.80], q: [5, 0, -9], rr: 0.004, k: 0.003 }),
  ...buckle([-0.006, 1.062, 0.1125], 0.0200, 0.0215, SP, 0, 0), ...buckle([-0.030, 1.000, 0.1325], 0.0195, 0.0205, P, -12, -9),
  // the ends of the belts hang down
  box([0.070, 0.925, 0.1330], [0.0110, 0.090, 0.0030], { pelvis: 0.6, thighL: 0.4 }, M.strap, { q: [-4, 26, 3], rr: 0.0025, k: 0.002 }), box([0.077, 0.838, 0.1395], [0.0125, 0.012, 0.0042], { pelvis: 0.5, thighL: 0.5 }, M.brass, { q: [-4, 26, 3], rr: 0.003, k: 0.002 }),
  // over one shoulder
  ring([0.008, 1.268, -0.004], 0.1585, [0.0050, 0.0165], CS, M.strap, { f: [1.03, 0.765], q: [0, 0, -43], rr: 0.0035, k: 0.003 }), ...buckle([-0.040, 1.312, 0.1215], 0.0190, 0.0205, CS, -14, -43),
  // pouch on the right hip and a knife behind
  box([-0.118, 0.990, 0.101], [0.030, 0.033, 0.020], P, M.leather, { q: [0, -42, -4], rr: 0.012 }), box([-0.120, 1.010, 0.105], [0.032, 0.015, 0.022], P, M.strap, { q: [0, -42, -4], rr: 0.008, k: 0.002 }), ell([-0.136, 0.993, 0.1220], [0.0045, 0.0045, 0.0045], P, M.brass, { k: 0.001 }),
  box([0.055, 0.985, -0.138], [0.105, 0.015, 0.010], P, M.strap, { q: [0, 6, 14], rr: 0.007 }), cone([-0.05, 0.955, -0.136], [-0.125, 0.937, -0.124], 0.012, 0.014, P, M.leather), ell([-0.134, 0.934, -0.122], [0.013, 0.018, 0.015], P, M.brass),
);
// ---------------------------------------------------------------- the skirt: leather flaps over striped linen, open in the middle. hollow, so that legs walk in it
skirt.push(
  cone([0.054, 0.992, 0.010], [0.122, 0.780, 0.018], 0.1260, 0.1570, { thighL: 0.80, pelvis: 0.20 }, M.leather, { f: [0.94, 0.93], k: 0.002 }), cut({ t: 'cone', a: [0.052, 0.960, 0.010], b: [0.122, 0.60, 0.018], ra: 0.1080, rb: 0.1540, w: P, f: [0.94, 0.93], k: 0.002 }),
  cut({ t: 'box', c: [0.190, 0.560, 0.02], b: [0.186, 0.215, 0.30], q: [0, 0, -7], rr: 0.004, k: 0.003, w: P }), cut({ t: 'box', c: [0, 0.80, 0.16], b: [0.0420, 0.26, 0.13], taper: 0.50, rr: 0.003, k: 0.003, w: P }),
  cone([0.050, 0.985, 0.010], [0.108, 0.640, 0.020], 0.1130, 0.1560, TH, M.coat, { f: [0.94, 0.92], k: 0.002 }), cut({ t: 'cone', a: [0.050, 0.930, 0.012], b: [0.110, 0.540, 0.022], ra: 0.0990, rb: 0.1540, w: P, f: [0.94, 0.92], k: 0.003 }),
  cut({ t: 'box', c: [0.190, 0.520, 0.02], b: [0.192, 0.124, 0.30], q: [0, 0, 4], rr: 0.004, k: 0.003, w: P }), cut({ t: 'box', c: [0, 0.78, 0.16], b: [0.0110, 0.26, 0.13], taper: 0.60, rr: 0.003, k: 0.003, w: P }), cut({ t: 'box', c: [0, 1.150, 0], b: [0.30, 0.178, 0.30], rr: 0.004, k: 0.003, w: P }),
);
// ---------------------------------------------------------------- legs: greaves first, hollowed, then what is under them
legs.push(
  ell([0.117, 0.330, 0.012], [0.0560, 0.158, 0.0600], SH, M.iron, { k: 0.002 }), ell([0.117, 0.330, 0.013], [0.0055, 0.160, 0.0650], SH, M.iron, { k: 0.012 }),
  ell([0.112, 0.498, 0.018], [0.0600, 0.0500, 0.0600], { shinL: 0.8, thighL: 0.2 }, M.iron2, { k: 0.002 }), ell([0.112, 0.500, 0.020], [0.0060, 0.0515, 0.0640], { shinL: 0.8, thighL: 0.2 }, M.iron2, { k: 0.010 }), ring([0.112, 0.522, 0.016], 0.0560, [0.0040, 0.0045], { shinL: 0.8, thighL: 0.2 }, M.iron, { f: [1, 1.0], q: [-10, 0, 0], k: 0.002 }),
  cut({ t: 'box', c: [0.115, 0.38, -0.070], b: [0.075, 0.185, 0.072], rr: 0.004, k: 0.003, w: SH }), cut({ t: 'box', c: [0.112, 0.570, 0.02], b: [0.09, 0.030, 0.10], q: [-16, 0, 0], rr: 0.004, k: 0.003, w: SH }), cut({ t: 'box', c: [0.117, 0.165, 0.02], b: [0.09, 0.034, 0.10], rr: 0.004, k: 0.003, w: SH }),
  // wool, baggy over the knee, tucked into the boot
  cone([0.090, 0.93, 0], [0.110, 0.57, 0.012], 0.086, 0.062, { thighL: 1 }, M.wool, { k: 0.03 }), ell([0.110, 0.560, 0.006], [0.0660, 0.050, 0.0640], { thighL: 0.7, shinL: 0.3 }, M.wool, { k: 0.03 }), ell([0.106, 0.70, -0.012], [0.066, 0.14, 0.070], { thighL: 1 }, M.wool, { k: 0.04 }),
  cone([0.112, 0.515, 0.004], [0.121, 0.13, -0.018], 0.0535, 0.0430, SH, M.leather, { k: 0.012 }), ell([0.118, 0.385, -0.034], [0.049, 0.105, 0.044], SH, M.leather, { k: 0.03 }),
  ...[[0.430, 0.0555, 0.004], [0.318, 0.0530, -0.004], [0.222, 0.0480, -0.012]].flatMap(([y, R, z]) => [ring([0.1165, y, z], R, [0.0040, 0.0085], SH, M.strap, { f: [1.04, 1.10], rr: 0.003, k: 0.002 }), box([0.1165 + R * 1.05 + 0.002, y, z + 0.004], [0.0036, 0.0125, 0.0105], SH, M.brass, { rr: 0.002, k: 0.0015 })]),
  // the boot: loose leather sunk round the ankle, a strap, a heavy sole
  ring([0.121, 0.168, -0.014], 0.0400, [0.0125, 0.0150], SH, M.leather, { rr: 0.0115, q: [6, 0, 4], k: 0.010 }), ring([0.121, 0.132, -0.014], 0.0415, [0.0135, 0.0150], { shinL: 0.6, footL: 0.4 }, M.leather, { rr: 0.0125, q: [-5, 0, -5], k: 0.010 }),
  ell([0.122, 0.092, -0.020], [0.0450, 0.056, 0.055], { footL: 1 }, M.leather, { k: 0.025 }), cone([0.123, 0.060, -0.03], [0.134, 0.046, 0.10], 0.0440, 0.0385, { footL: 1 }, M.leather, { f: [1.03, 0.95], k: 0.03 }), ell([0.137, 0.042, 0.137], [0.0460, 0.0345, 0.060], { toeL: 1 }, M.leather, { k: 0.02 }),
  box([0.128, 0.0105, 0.045], [0.0460, 0.0105, 0.10], { footL: 1 }, M.strap, { rr: 0.006, k: 0.003 }), ell([0.137, 0.0105, 0.140], [0.0500, 0.0120, 0.064], { toeL: 1 }, M.strap, { k: 0.003 }), box([0.122, 0.012, -0.048], [0.0390, 0.0165, 0.036], { footL: 1 }, M.strap, { rr: 0.008, k: 0.003 }),
  ring([0.123, 0.084, -0.002], 0.0540, [0.0040, 0.0095], { footL: 1 }, M.strap, { f: [0.92, 1.06], q: [38, 0, 0], k: 0.002 }), box([0.1715, 0.088, 0.002], [0.0036, 0.0125, 0.0105], { footL: 1 }, M.brass, { q: [38, 0, 0], rr: 0.002, k: 0.0015 }),
);
// ---------------------------------------------------------------- arms: a steel plate on the bracer (hollowed first), full linen sleeves
const AQ = [-12, 0, 19.6];
left.push(
  cone([0.3105, 1.114, -0.0185], [0.3580, 0.980, 0.0105], 0.0560, 0.0455, F, M.iron, { k: 0.002 }), cone([0.3160, 1.113, -0.0185], [0.3630, 0.980, 0.0105], 0.0520, 0.0420, F, M.iron2, { f: [1.10, 0.16], k: 0.004 }), cut({ t: 'box', c: [0.2850, 1.050, 0.000], b: [0.0480, 0.110, 0.110], q: AQ, rr: 0.004, k: 0.003, w: F }),
  cone([0.18, 1.41, -0.012], [0.280, 1.190, -0.028], 0.0520, 0.0500, { armL: 1 }, M.coat, { k: 0.03 }), ell([0.182, 1.420, -0.012], [0.060, 0.056, 0.062], { armL: 0.6, clavL: 0.4 }, M.coat, { k: 0.03, right: { m: M.scarf, r: [0.057, 0.053, 0.058] } }),   // under the cloak on the right: the same red wool, wound round the shoulder
  ell([0.270, 1.225, -0.026], [0.0580, 0.062, 0.0590], { armL: 0.85, foreL: 0.15 }, M.coat, { q: [0, 0, 24], k: 0.02 }), ell([0.298, 1.160, -0.026], [0.0535, 0.038, 0.0545], { foreL: 0.7, armL: 0.3 }, M.coat, { q: [0, 0, 20], k: 0.015 }), ring([0.226, 1.310, -0.020], 0.0520, [0.0040, 0.0080], { armL: 1 }, M.scarf, { q: [-4, 0, 24], k: 0.002 }),
  cone([0.296, 1.150, -0.0275], [0.367, 0.955, 0.016], 0.0470, 0.0350, F, M.leather, { k: 0.008 }),
  ring([0.3010, 1.137, -0.0245], 0.0490, [0.0050, 0.0085], F, M.leather, { q: AQ, rr: 0.004, k: 0.003 }), ...[[1.100, 0.0475], [1.050, 0.0440], [1.000, 0.0400]].map(([y, R]) => { const t = (1.165 - y) / 0.21; return ring([0.292 + 0.075 * t, y, -0.03 + 0.046 * t], R, [0.0042, 0.0075], F, M.strap, { q: AQ, f: [1.10, 1.06], rr: 0.003, k: 0.002 }); }),
  // strips wound round the wrist
  ...[0.984, 0.966, 0.950].map((y, i) => { const t = (1.165 - y) / 0.21; return ring([0.292 + 0.075 * t, y, -0.03 + 0.046 * t], 0.0345 - i * 0.0012, [0.0045, 0.0085], { foreL: 0.75 - i * 0.2, handL: 0.25 + i * 0.2 }, M.leather, { q: [-12 + (i - 1) * 9, 0, 19.6 + (i - 1) * 6], rr: 0.004, k: 0.0025 }); }),
  ...[[0.3790, 1.095, 0.010], [0.3990, 1.030, 0.024]].map(([x, y, z]) => ell([x, y, z], [0.0040, 0.0040, 0.0040], F, M.brass, { k: 0.001 })),
);
// ---------------------------------------------------------------- hands: closed gloves, each finger its own
hand.push(
  cone([0.368, 0.950, 0.016], [0.383, 0.905, 0.028], 0.0275, 0.0245, { handL: 0.85, foreL: 0.15 }, M.leather, { f: [0.86, 1.05], k: 0.012 }), ell([0.3665, 0.956, 0.0155], [0.0350, 0.030, 0.0350], { handL: 0.5, foreL: 0.5 }, M.leather, { k: 0.010 }),
  box([0.3895, 0.882, 0.0305], [0.0108, 0.0385, 0.0390], { handL: 1 }, M.leather, { rr: 0.0100, k: 0.010, taper: -0.05 }),
  ell([0.3815, 0.900, 0.050], [0.0135, 0.026, 0.0170], { handL: 0.7, t1L: 0.3 }, M.leather, { k: 0.012 }), ell([0.3820, 0.884, 0.004], [0.0115, 0.029, 0.0125], { handL: 1 }, M.leather, { k: 0.010 }),
  ...FINGERS.flatMap((f, i) => { const q = f.n, [a, b, c, d] = [f.a, f.b, f.c, f.d], r = [1, 1.04, 0.98, 0.86][i], mid = (p, z, t) => p.map((v, k) => v + (z[k] - v) * t), g = mid(a, b, 0.80), nx = c[1] - d[1], ny = d[0] - c[0], nl = Math.hypot(nx, ny); return [
    ell([a[0] + 0.0042, a[1] + 0.002, a[2]], [0.0118 * r, 0.0122 * r, 0.0100 * r], { handL: 0.6, [q + '1L']: 0.4 }, M.leather, { k: 0.006 }),
    cone(a, g, 0.0104 * r, 0.0099 * r, { [q + '1L']: 1 }, M.leather, { k: 0.0025 }), cone(mid(a, b, 0.76), g, 0.0108 * r, 0.0108 * r, { [q + '1L']: 1 }, M.strap, { k: 0.0012 }),
    cone(mid(a, b, 0.6), b, 0.0088 * r, 0.0086 * r, { [q + '1L']: 1 }, M.leather, { k: 0.0015 }), cone(b, c, 0.0086 * r, 0.0079 * r, { [q + '2L']: 1 }, M.leather, { k: 0.0025 }), cone(c, d, 0.0079 * r, 0.0070 * r, { [q + '3L']: 1 }, M.leather, { k: 0.0025 }),
    ell([b[0] + 0.0012, b[1] - 0.0004, b[2]], [0.0092 * r, 0.0092 * r, 0.0089 * r], { [q + '1L']: 0.5, [q + '2L']: 0.5 }, M.leather, { k: 0.003 }), ell([c[0] + 0.0006, c[1] - 0.0008, c[2]], [0.0083 * r, 0.0080 * r, 0.0081 * r], { [q + '2L']: 0.5, [q + '3L']: 0.5 }, M.leather, { k: 0.002 }),
    ell([d[0] + (nx / nl) * 0.0052 * r, d[1] + (ny / nl) * 0.0052 * r, d[2]], [0.0052 * r, 0.0026 * r, 0.0050 * r], { [q + '3L']: 1 }, M.leather, { k: 0.0006, q: [0, 0, (Math.atan2(d[1] - c[1], d[0] - c[0]) * 180) / Math.PI] })]; }),
  cone([0.383, 0.905, 0.050], [0.368, 0.902, 0.074], 0.0155, 0.0128, { t1L: 1 }, M.leather, { k: 0.008 }), cone([0.372, 0.9028, 0.067], [0.368, 0.902, 0.074], 0.0134, 0.0132, { t1L: 1 }, M.strap, { k: 0.0012 }), cone([0.370, 0.9022, 0.071], [0.343, 0.897, 0.078], 0.0108, 0.0100, { t2L: 1 }, M.leather, { k: 0.002 }), cone([0.343, 0.897, 0.078], [0.325, 0.878, 0.070], 0.0101, 0.0084, { t3L: 1 }, M.leather, { k: 0.0025 }),
  ell([0.3640, 0.9665, 0.0135], [0.0395, 0.0085, 0.0395], { handL: 0.2, foreL: 0.8 }, M.strap, { q: [-12, 0, 18], k: 0.002 }),
);
// the left shoulder carries one plate of steel in three layers, rolled at the rim
const plates = [
  { t: 'tub', c: [0.2640, 1.3300, -0.0190], r: 0.0610, h: 0.0190, rr: 0.0030, q: [-4, 0, 27], w: { armL: 1 }, m: M.iron2, k: 0.0010 }, { t: 'tub', c: [0.2470, 1.3610, -0.0175], r: 0.0675, h: 0.0190, rr: 0.0030, q: [-4, 0, 33], w: { armL: 0.9, clavL: 0.1 }, m: M.iron, k: 0.0010 },
  ell([0.200, 1.4350, -0.0130], [0.0880, 0.0560, 0.0910], { armL: 0.45, clavL: 0.55 }, M.iron, { q: [0, 0, -33], k: 0.0010 }),
  ring([0.1910, 1.4205, -0.0130], 0.0855, [0.0034, 0.0036], { armL: 0.5, clavL: 0.5 }, M.iron2, { q: [0, 0, -33], f: [0.99, 1.030], rr: 0.0030, k: 0.0015 }), ...[-0.066, -0.022, 0.024, 0.052].map((z) => ell([0.2570 - Math.abs(z + 0.012) * 0.22, 1.4020 + Math.abs(z + 0.012) * 0.12, z], [0.0040, 0.0040, 0.0040], { armL: 0.6, clavL: 0.4 }, M.brass, { k: 0.001 })),
];
// ---------------------------------------------------------------- head. its own measure: the eyes are at height 0, z 0 is the middle of the ear
export const Y0 = 1.6860, Z0 = 0.0060;
export const inHead = (v) => [v[0], v[1] + Y0, v[2] + Z0];
export const EYE = inHead([0.0303, 0, 0.0490]), EYE_R = 0.0122;
export const STAR = [-0.036, 1.4760, 0.1500], BROW_STAR = inHead([0, 0.0450, 0.0955]);
const N1 = { neck: 0.7, head: 0.3 }, N2 = { neck: 0.7, chest: 0.3 };
// His helm: closed. A round skull with a riveted band that falls toward the back and a tail that flares over the neck; one narrow slit
// all across the front; under it a plate of four flat faces with a keel, drawn down to a point. Five holes to breathe low on his left,
// one old deep cut across the keel. PLATE: the faces, as distance from the middle and the way they look (right side, mirrored).
export const PLATE = { front: [0.6123, -0.1045, 0.7837, 0.0868], side: [0.9230, -0.0700, 0.3658, 0.0815] };
/** The slit: a ring round the skull, tipped back. y at the middle, slope, where its middle is, its stretch, half its height, how far out steel starts. */
export const SLIT = { y: -0.0171, dip: 0.1584, z: -0.0080, f: 1.24, h: 0.0040, r: 0.0815 };
const steel = (s, k, m = M.iron) => ({ ...s, w: H, m, k }), bite = (s, k) => ({ ...s, op: 's', w: H, k });
const plateAt = (x, y, out = 0) => { const a = Math.abs(x), z = Math.min(...[PLATE.front, PLATE.side].map(([nx, ny, nz, d]) => (d + out - ny * y - nx * a) / nz)); return [x, y, z]; };
const face4 = ([nx, ny, nz, d], w, slide, top) => { const yaw = Math.atan2(nx, nz), tilt = -Math.asin(ny), t = 0.05, m = d + t - ny * (top - 0.090); return bite({ t: 'box', c: [nx * m + Math.cos(yaw) * slide, ny * m + top - 0.090, nz * m - Math.sin(yaw) * slide], b: [w, 0.090, t], q: [(tilt * 180) / Math.PI, (yaw * 180) / Math.PI, 0], rr: 0.0008 }, 0.0012); };
const tip = (Math.atan(SLIT.dip) * 180) / Math.PI, band = (z) => SLIT.y + 0.0128 + SLIT.dip * (z - SLIT.z);
const faces = [face4(PLATE.front, 0.150, 0, 0.0020), face4(PLATE.side, 0.060, -0.030, -0.0020)];
const under = bite({ t: 'box', c: [0.02694, -0.2024, -0.0231], b: [0.25, 0.1000, 0.25], q: [13.33, 0, 16.07], rr: 0.001 }, 0.0012); // y = -0.1088 + 0.288 |x| - 0.2465 z
export const CUT = [[-0.0660, -0.0120, 0.0006], [-0.0460, -0.0240, 0.0020], [-0.0230, -0.0455, 0.0025], [0.0000, -0.0590, 0.0030], [0.0180, -0.0745, 0.0022], [0.0374, -0.0910, 0.0005]];
const helm = [
  steel({ t: 'ell', c: [0, -0.0060, -0.0080], r: [0.0850, 0.1165, 0.1070] }, 0.004), steel({ t: 'cone', a: [0, -0.0100, 0.0000], b: [0, -0.1050, 0.0060], ra: 0.0835, rb: 0.0720, f: [1, 1.24] }, 0.006),
  ...faces, ...faces.map(flip), steel({ t: 'ring', c: [0, -0.0060, -0.0080], R: 0.1160, b: [0.0050, 0.0021], f: [1, 0.920], q: [0, 0, 90], rr: 0.0018 }, 0.0040, M.iron2), steel({ t: 'cone', a: plateAt(0, 0.0060, -0.0010), b: plateAt(0, -0.1280, -0.0010), ra: 0.0022, rb: 0.0020 }, 0.004),   // crest and keel
  bite({ t: 'ring', c: [0, SLIT.y, SLIT.z], R: 0.0845, b: [0.0250, SLIT.h], f: [1, SLIT.f], q: [-tip, 0, 0], rr: 0.0008 }, 0.0008),
  // the back of the skull closes the slit behind the temples, the tail flares over the neck
  steel({ t: 'ell', c: [0, -0.0060, -0.0400], r: [0.0848, 0.1100, 0.0745] }, 0.003), steel({ t: 'cone', a: [0, -0.0250, -0.0480], b: [0, -0.0830, -0.0600], ra: 0.0790, rb: 0.0960, f: [1, 0.740] }, 0.014),
  under, flip(under), bite({ t: 'ell', c: [0, -0.1080, -0.0400], r: [0.0660, 0.0420, 0.0740] }, 0.002),
];
const helmLate = [
  // the band
  steel({ t: 'ring', c: [0, SLIT.y + 0.0128, SLIT.z], R: 0.0845, b: [0.0034, 0.0084], f: [1, 1.255], q: [-tip, 0, 0], rr: 0.0016 }, 0.0020), steel({ t: 'ring', c: [0, SLIT.y + 0.0060, SLIT.z], R: 0.0866, b: [0.0020, 0.0016], f: [1, 1.250], q: [-tip, 0, 0], rr: 0.0014 }, 0.0020, M.iron2),
  ...[[0.0393, -0.0542], [0.0500, -0.0458], [0.0604, -0.0396], [0.0576, -0.0562], [0.0480, -0.0652]].map(([x, y]) => { const p = plateAt(x, y), n = [0.70, -0.11, 0.70]; return bite({ t: 'cone', a: p.map((v, i) => v + n[i] * 0.006), b: p.map((v, i) => v - n[i] * 0.013), ra: 0.0031, rb: 0.0031 }, 0.0006); }),
  ...CUT.slice(1).map(([x, y, r], i) => bite({ t: 'cone', a: plateAt(CUT[i][0], CUT[i][1], 0.0006), b: plateAt(x, y, 0.0006), ra: CUT[i][2], rb: r }, 0.0005)),
  // dents in the skull
  ...[[0.050, 0.062, 0.050, 0.020, 0.0028], [-0.066, 0.040, 0.020, 0.024, 0.0026], [0.074, 0.030, -0.040, 0.026, 0.0030]].map(([x, y, z, r, deep]) => { const v = [x, y + 0.006, z + 0.008], e = [0.0850, 0.1165, 0.1070], l = Math.hypot(...v.map((q, i) => q / e[i])), n = v.map((q, i) => q / e[i] ** 2), nl = Math.hypot(...n), c = v.map((q, i) => q / l + (n[i] / nl) * (r - deep)); return bite({ t: 'ell', c: [c[0], c[1] - 0.006, c[2] - 0.008], r: [r, r, r] }, 0.006); }),
  ...[1, -1].flatMap((g) => [0.66, 1.08, 1.48, 1.88, 2.30, 2.76].map((th) => { const z = SLIT.z + Math.cos(th) * 0.1090; return steel({ t: 'ell', c: [g * Math.sin(th) * 0.0876, band(z) + 0.0010, z], r: [0.0036, 0.0036, 0.0036] }, 0.0006, M.brass); })),
  ...[1, -1].map((g) => steel({ t: 'ell', c: [g * 0.0800, -0.0640, -0.0290], r: [0.0030, 0.0030, 0.0030] }, 0.0006, M.brass)),
];
const NK = { neck: 0.7, chest: 0.3 };
const wrap = [ // the collar of the cloak, wound high round the neck, up against the helm
  ell([0, 1.4650, -0.0300], [0.1050, 0.0420, 0.0800], C, M.scarf, { k: 0.010 }), cone([0, 1.4000, -0.004], [0, 1.4740, -0.006], 0.1190, 0.1010, C, M.scarf, { f: [1.08, 1.00], k: 0.010 }), cone([0, 1.4700, -0.006], [0, 1.5200, -0.010], 0.0930, 0.0640, NK, M.scarf, { k: 0.010 }),
  ...[[1.5200, 0.0650, 0.0125, 8, 3, NK, -0.012, 1.10], [1.5060, 0.0760, 0.0140, 12, -5, NK, -0.010, 1.10], [1.4850, 0.0880, 0.0150, 14, 5, { neck: 0.35, chest: 0.65 }, -0.006, 1.06], [1.4640, 0.1010, 0.0150, 16, -6, { neck: 0.1, chest: 0.9 }, -0.002, 1.02], [1.4440, 0.1130, 0.0150, 17, 6, C, 0.002, 0.95], [1.4260, 0.1240, 0.0140, 17, -3, C, 0.004, 0.90]].map(([y, R, r, x, z, w, at, f]) => ring([0, y, at], R, [r, r * 0.90], w, M.scarf, { f: [1.08, f], q: [x, 0, z], rr: r * 0.86, k: 0.006 })),
  ell([-0.030, 1.4300, 0.1040], [0.0400, 0.0210, 0.0190], C, M.scarf, { q: [0, -12, -22], k: 0.008 }), ell([0.050, 1.4420, 0.0900], [0.0420, 0.0190, 0.0200], C, M.scarf, { q: [0, 26, 18], k: 0.008 }),
];
const shift = (v, f) => [v[0], v[1] * (f ? LEG : 1) + (f ? 0 : UP), v[2]];
const move = (s, f) => { const o = { ...s }; for (const k of ['c', 'a', 'b']) if (o[k] && !(k === 'b' && o.t !== 'cone')) o[k] = f(o[k]); return o; };
const both = (l) => [...l, ...l.map(flip)], up = (l) => l.map((s) => move(s, (v) => shift(v, false))), toHead = (l) => l.map((s) => move(s, inHead));
const big = (s) => s.m !== M.brass;
/** Sculpts on one skeleton: what is looked at closely is made of finer clay. */
export const PARTS = {
  body: { solids: [...both(legs.map((s) => move(s, (v) => shift(v, true)))), ...up(both(left)).filter(big), ...up(one).filter(big)], box: [-0.44, -0.02, -0.24, 0.44, 1.58, 0.24], voxel: 0.80, soft: 0.016 },
  skirt: { solids: both(skirt.map((s) => move(s, (v) => shift(v, true)))), box: [-0.34, 0.60, -0.24, 0.34, 1.06, 0.24], voxel: 0.62, soft: 0.016 },
  trim: { solids: [...up(one), ...up(both(left)), ...both(legs.map((s) => move(s, (v) => shift(v, true)))), ...up(plates)].filter((s) => !big(s)).map((s) => ({ ...s, k: Math.min(s.k ?? 0.003, 0.0025) })), box: [-0.44, 0.05, -0.24, 0.44, 1.58, 0.24], voxel: 0.34, soft: 0.004 },
  shoulder: { solids: up(plates).filter(big), box: [0.095, 1.325, -0.125, 0.350, 1.560, 0.100], voxel: 0.40, soft: 0.016 },
  wrap: { solids: up(wrap), box: [-0.180, 1.395, -0.180, 0.180, 1.67, 0.180], voxel: 0.42, soft: 0.014 },
  helm: { solids: toHead([...helm, ...helmLate]), box: [-0.110, 1.55, -0.140, 0.110, 1.86, 0.140], voxel: 0.27, soft: 0.010 },
  hands: { solids: both(hand).map((s) => move(s, (v) => shift(v, false))), box: [-0.430, 0.80, -0.03, 0.430, 1.035, 0.115], voxel: 0.34, soft: 0.0030 },
};
export const STYLE = { kind: 'cloth', soft: 0.018, occ: 0.075, normalEps: 0.6,
  // folds: depth, how close together round the body and up it. pleats: the linen under the belt
  folds: { [M.scarf]: [0.0070, 9, 30], [M.coat]: [0.0052, 15, 21], [M.wool]: [0.0062, 15, 17], [M.leather]: [0.0013, 26, 26] }, pleat: { m: M.coat, y0: 1.0 * LEG, y1: 0.72 * LEG, y2: 0.60 * LEG, a: 0.0190, n: 8, x: 0.070, z: 0.016 } };
export const GRIP = [-0.3635, 0.866 + UP, 0.030];      // middle of the right fist
export const GRIP_L = [0.3635, 0.866 + UP, 0.030];
void N2;
