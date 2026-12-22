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
  const o = { ...s }, mx = (v) => [-v[0], v[1], v[2]];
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
  cone([0.18, 1.41, -0.012], [0.280, 1.190, -0.028], 0.0520, 0.0500, { armL: 1 }, M.coat, { k: 0.03 }), ell([0.182, 1.420, -0.012], [0.060, 0.056, 0.062], { armL: 0.6, clavL: 0.4 }, M.coat, { k: 0.03 }),
  ell([0.270, 1.225, -0.026], [0.0580, 0.062, 0.0590], { armL: 0.85, foreL: 0.15 }, M.coat, { q: [0, 0, 24], k: 0.02 }), ell([0.298, 1.160, -0.026], [0.0535, 0.038, 0.0545], { foreL: 0.7, armL: 0.3 }, M.coat, { q: [0, 0, 20], k: 0.015 }), ring([0.226, 1.310, -0.020], 0.0520, [0.0040, 0.0080], { armL: 1 }, M.scarf, { q: [-4, 0, 24], k: 0.002 }),
  cone([0.296, 1.150, -0.0275], [0.367, 0.955, 0.016], 0.0470, 0.0350, F, M.leather, { k: 0.008 }),
  ring([0.3010, 1.137, -0.0245], 0.0490, [0.0050, 0.0085], F, M.leather, { q: AQ, rr: 0.004, k: 0.003 }), ...[[1.100, 0.0475], [1.050, 0.0440], [1.000, 0.0400]].map(([y, R]) => { const t = (1.165 - y) / 0.21; return ring([0.292 + 0.075 * t, y, -0.03 + 0.046 * t], R, [0.0042, 0.0075], F, M.strap, { q: AQ, f: [1.10, 1.06], rr: 0.003, k: 0.002 }); }),
  // strips wound round the wrist
  ...[0.984, 0.966, 0.950].map((y, i) => { const t = (1.165 - y) / 0.21; return ring([0.292 + 0.075 * t, y, -0.03 + 0.046 * t], 0.0345 - i * 0.0012, [0.0045, 0.0085], { foreL: 0.75 - i * 0.2, handL: 0.25 + i * 0.2 }, M.leather, { q: [-12 + (i - 1) * 9, 0, 19.6 + (i - 1) * 6], rr: 0.004, k: 0.0025 }); }),
  ...[[0.3790, 1.095, 0.010], [0.3990, 1.030, 0.024]].map(([x, y, z]) => ell([x, y, z], [0.0040, 0.0040, 0.0040], F, M.brass, { k: 0.001 })),
);
// ---------------------------------------------------------------- hands: gloves cut off at the first joint, bare fingers, each its own
hand.push(
  cone([0.368, 0.950, 0.016], [0.383, 0.905, 0.028], 0.0275, 0.0245, { handL: 0.85, foreL: 0.15 }, M.leather, { f: [0.86, 1.05], k: 0.012 }), ell([0.3665, 0.956, 0.0155], [0.0350, 0.030, 0.0350], { handL: 0.5, foreL: 0.5 }, M.leather, { k: 0.010 }),
  box([0.3895, 0.882, 0.0305], [0.0108, 0.0385, 0.0390], { handL: 1 }, M.leather, { rr: 0.0100, k: 0.010, taper: -0.05 }),
  ell([0.3815, 0.900, 0.050], [0.0135, 0.026, 0.0170], { handL: 0.7, t1L: 0.3 }, M.leather, { k: 0.012 }), ell([0.3820, 0.884, 0.004], [0.0115, 0.029, 0.0125], { handL: 1 }, M.leather, { k: 0.010 }),
  ...FINGERS.flatMap((f, i) => { const q = f.n, [a, b, c, d] = [f.a, f.b, f.c, f.d], r = [1, 1.04, 0.98, 0.86][i], mid = (p, z, t) => p.map((v, k) => v + (z[k] - v) * t), g = mid(a, b, 0.80), nx = c[1] - d[1], ny = d[0] - c[0], nl = Math.hypot(nx, ny); return [
    ell([a[0] + 0.0042, a[1] + 0.002, a[2]], [0.0118 * r, 0.0122 * r, 0.0100 * r], { handL: 0.6, [q + '1L']: 0.4 }, M.leather, { k: 0.006 }),
    cone(a, g, 0.0104 * r, 0.0099 * r, { [q + '1L']: 1 }, M.leather, { k: 0.0025 }), cone(mid(a, b, 0.76), g, 0.0108 * r, 0.0108 * r, { [q + '1L']: 1 }, M.strap, { k: 0.0012 }),
    cone(mid(a, b, 0.6), b, 0.0088 * r, 0.0086 * r, { [q + '1L']: 1 }, M.skin, { k: 0.0015 }), cone(b, c, 0.0086 * r, 0.0079 * r, { [q + '2L']: 1 }, M.skin, { k: 0.0025 }), cone(c, d, 0.0079 * r, 0.0070 * r, { [q + '3L']: 1 }, M.skin, { k: 0.0025 }),
    ell([b[0] + 0.0012, b[1] - 0.0004, b[2]], [0.0092 * r, 0.0092 * r, 0.0089 * r], { [q + '1L']: 0.5, [q + '2L']: 0.5 }, M.skin, { k: 0.003 }), ell([c[0] + 0.0006, c[1] - 0.0008, c[2]], [0.0083 * r, 0.0080 * r, 0.0081 * r], { [q + '2L']: 0.5, [q + '3L']: 0.5 }, M.skin, { k: 0.002 }),
    ell([d[0] + (nx / nl) * 0.0052 * r, d[1] + (ny / nl) * 0.0052 * r, d[2]], [0.0052 * r, 0.0026 * r, 0.0050 * r], { [q + '3L']: 1 }, M.skin, { k: 0.0006, q: [0, 0, (Math.atan2(d[1] - c[1], d[0] - c[0]) * 180) / Math.PI] })]; }),
  cone([0.383, 0.905, 0.050], [0.368, 0.902, 0.074], 0.0155, 0.0128, { t1L: 1 }, M.leather, { k: 0.008 }), cone([0.372, 0.9028, 0.067], [0.368, 0.902, 0.074], 0.0134, 0.0132, { t1L: 1 }, M.strap, { k: 0.0012 }), cone([0.370, 0.9022, 0.071], [0.343, 0.897, 0.078], 0.0108, 0.0100, { t2L: 1 }, M.skin, { k: 0.002 }), cone([0.343, 0.897, 0.078], [0.325, 0.878, 0.070], 0.0101, 0.0084, { t3L: 1 }, M.skin, { k: 0.0025 }),
  ell([0.3640, 0.9665, 0.0135], [0.0395, 0.0085, 0.0395], { handL: 0.2, foreL: 0.8 }, M.strap, { q: [-12, 0, 18], k: 0.002 }),
);
// the left shoulder carries one plate of steel in three layers, rolled at the rim
const plates = [
  ell([0.262, 1.338, -0.018], [0.0510, 0.040, 0.0720], { armL: 1 }, M.iron2, { q: [0, 0, -56], k: 0.002 }), ell([0.236, 1.390, -0.015], [0.0640, 0.044, 0.0810], { armL: 0.8, clavL: 0.2 }, M.iron, { q: [0, 0, -46], k: 0.002 }),
  ell([0.196, 1.445, -0.012], [0.0820, 0.049, 0.0880], { armL: 0.45, clavL: 0.55 }, M.iron, { q: [0, 0, -30], k: 0.002 }), ell([0.196, 1.446, -0.012], [0.0850, 0.0520, 0.0060], { armL: 0.45, clavL: 0.55 }, M.iron, { q: [0, 0, -30], k: 0.010 }),
  ring([0.2175, 1.412, -0.013], 0.0660, [0.0042, 0.0042], { armL: 0.6, clavL: 0.4 }, M.iron2, { q: [0, 0, -34], f: [0.98, 1.22], rr: 0.004, k: 0.003 }), ...[[0.250, 1.432, 0.050], [0.262, 1.424, -0.012], [0.250, 1.430, -0.074]].map((c) => ell(c, [0.0042, 0.0042, 0.0042], { armL: 0.6, clavL: 0.4 }, M.brass, { k: 0.001 })),
];
// ---------------------------------------------------------------- head. its own measure: the eyes are at height 0, z 0 is the middle of the ear
export const Y0 = 1.6860, Z0 = 0.0060;
export const inHead = (v) => [v[0], v[1] + Y0, v[2] + Z0];
export const EYE = inHead([0.0303, 0, 0.0690]), EYE_R = 0.0122;
export const STAR = [-0.036, 1.4760, 0.1500], BROW_STAR = inHead([0, 0.0610, 0.0935]);
const skin = (l, k = 0.012, o = {}) => ({ ...l, m: M.skin, w: l.w ?? H, k, ...o }), E3 = (c, r, k, o) => skin({ t: 'ell', c, r }, k, o), C3 = (a, b, ra, rb, k, o) => skin({ t: 'cone', a, b, ra, rb }, k, o), pit = (s, k) => ({ ...s, op: 's', k, w: H });
const N1 = { neck: 0.7, head: 0.3 }, N2 = { neck: 0.7, chest: 0.3 };
const mid = [ // on the middle line
  E3([0, 0.028, -0.014], [0.0730, 0.0860, 0.0930], 0.012), E3([0, -0.010, 0.028], [0.0545, 0.0790, 0.0605], 0.028), E3([0, 0.040, 0.045], [0.0560, 0.0420, 0.0470], 0.020),
  E3([0, -0.0580, 0.0600], [0.0290, 0.0280, 0.0290], 0.024), E3([0, -0.1015, 0.0745], [0.0150, 0.0120, 0.0125], 0.016),
];
const midLate = [
  // nose: a straight bridge, a tip a little blunt
  C3([0, 0.0060, 0.0830], [0, -0.0310, 0.1000], 0.0072, 0.0080, 0.010), E3([0, -0.0355, 0.1015], [0.0080, 0.0068, 0.0084], 0.010),
  // mouth
  E3([0, -0.0690, 0.0800], [0.0200, 0.0130, 0.0110], 0.014), E3([0, -0.0752, 0.0858], [0.0140, 0.0040, 0.0060], 0.008), pit({ t: 'ell', c: [0, -0.0880, 0.0960], r: [0.0165, 0.0050, 0.0070] }, 0.010), pit({ t: 'cone', a: [0, -0.0520, 0.0995], b: [0, -0.0600, 0.0970], ra: 0.0022, rb: 0.0026 }, 0.005),
  // neck
  { t: 'cone', a: [0, -0.165, -0.022], b: [0, -0.050, -0.018], ra: 0.0500, rb: 0.0530, f: [1.02, 1.0], w: N1, m: M.skin, k: 0.012 }, { t: 'ell', c: [0, -0.1420, 0.0370], r: [0.0100, 0.0140, 0.0100], w: N1, m: M.skin, k: 0.014 },
];
const side = [
  C3([0.0430, -0.0650, 0.0100], [0.0130, -0.0995, 0.0675], 0.0125, 0.0105, 0.020), C3([0.0545, -0.0180, -0.0040], [0.0430, -0.0630, 0.0080], 0.0125, 0.0125, 0.024),
  E3([0.0395, -0.0235, 0.0530], [0.0155, 0.0085, 0.0150], 0.022, { q: [0, 32, -10] }), C3([0.0465, -0.0200, 0.0440], [0.0605, -0.0110, 0.0060], 0.0060, 0.0058, 0.020),
  // brow, and the hollow under it
  C3([0.0090, 0.0125, 0.0845], [0.0370, 0.0155, 0.0760], 0.0082, 0.0076, 0.009), C3([0.0370, 0.0155, 0.0760], [0.0545, 0.0065, 0.0520], 0.0076, 0.0066, 0.015), pit({ t: 'ell', c: [0.0298, -0.0010, 0.0900], r: [0.0180, 0.0105, 0.0140], q: [0, 18, -4] }, 0.012),
  pit({ t: 'ell', c: [0.0850, 0.0260, 0.0500], r: [0.0130, 0.0230, 0.0230] }, 0.026),
];
const sideLate = [
  // the lids: skin over the ball, open in a narrow almond, heavy above
  E3([0.0303, 0, 0.0690], [0.0156, 0.0150, 0.0150], 0.007), C3([0.0158, 0.0046, 0.0820], [0.0320, 0.0064, 0.0850], 0.0032, 0.0046, 0.004), C3([0.0320, 0.0064, 0.0850], [0.0485, -0.0012, 0.0720], 0.0046, 0.0038, 0.004), E3([0.0312, -0.0120, 0.0770], [0.0150, 0.0032, 0.0055], 0.012, { q: [0, 18, -4] }),
  pit({ t: 'ell', c: [0.0306, -0.0012, 0.0860], r: [0.0150, 0.0050, 0.0110], q: [0, 14, -4] }, 0.0016), pit({ t: 'ell', c: [0.0166, -0.0020, 0.0815], r: [0.0026, 0.0014, 0.0030] }, 0.0015),
  // wings of the nose, nostrils, the fold beside them
  E3([0.0106, -0.0390, 0.0915], [0.0056, 0.0056, 0.0084], 0.009), pit({ t: 'ell', c: [0.0066, -0.0452, 0.0975], r: [0.0040, 0.0032, 0.0056], q: [0, 14, 0] }, 0.0020), pit({ t: 'cone', a: [0.0185, -0.0400, 0.0905], b: [0.0290, -0.0600, 0.0815], ra: 0.0016, rb: 0.0012 }, 0.009),
  // upper lip in two low bows, corners pressed in
  E3([0.0066, -0.0662, 0.0866], [0.0120, 0.0030, 0.0056], 0.007, { q: [0, 14, -10] }), pit({ t: 'cone', a: [-0.001, -0.0702, 0.0960], b: [0.0215, -0.0712, 0.0850], ra: 0.0008, rb: 0.0008 }, 0.0024), pit({ t: 'ell', c: [0.0240, -0.0714, 0.0815], r: [0.0030, 0.0030, 0.0040] }, 0.006),
  // the cords of the neck, the ear
  { t: 'cone', a: [0.0560, -0.0560, -0.0200], b: [0.0140, -0.1650, 0.0240], ra: 0.0100, rb: 0.0070, w: N1, m: M.skin, k: 0.016 },
  E3([0.0745, -0.0130, -0.0060], [0.0060, 0.0290, 0.0165], 0.003, { q: [14, 14, -6] }), pit({ t: 'ell', c: [0.0810, -0.0110, -0.0030], r: [0.0045, 0.0180, 0.0085], q: [14, 14, -6] }, 0.004), E3([0.0765, -0.0170, 0.0030], [0.0040, 0.0070, 0.0040], 0.003),
];
const helm = [
  // a skull of steel, hollow, cut to a rim that falls toward the back
  { t: 'ell', c: [0, 0.0290, -0.0120], r: [0.0890, 0.1010, 0.1090], w: H, m: M.iron, k: 0.004 }, { t: 'ell', c: [0, 0.0290, -0.0120], r: [0.0034, 0.1050, 0.1130], w: H, m: M.iron2, k: 0.007 }, { t: 'ell', c: [0, 0.0290, -0.0120], r: [0.0925, 0.1040, 0.0030], w: H, m: M.iron2, k: 0.005 },
  { t: 'ell', op: 's', c: [0, 0.0270, -0.0120], r: [0.0830, 0.0950, 0.1030], w: H, k: 0.002 }, { t: 'box', op: 's', c: [0, -0.0990, -0.0400], b: [0.20, 0.1000, 0.24], q: [-15, 0, 0], rr: 0.002, k: 0.002, w: H },
  { t: 'ring', c: [0, 0.0085, -0.0130], R: 0.0880, b: [0.0036, 0.0085], f: [0.995, 1.232], q: [-15, 0, 0], rr: 0.0022, w: H, m: M.iron, k: 0.003 },
  // brow band and nose guard, one piece: it arches over each eye and runs to a short point
  ...[1, -1].map((g) => ({ t: 'cone', a: [g * 0.0050, 0.0170, 0.1005], b: [g * 0.0330, 0.0330, 0.0910], ra: 0.0062, rb: 0.0040, f: [1, 0.42], up: [0, 0, 1], w: H, m: M.iron, k: 0.008 })),
  { t: 'box', c: [0, 0.0020, 0.1045], b: [0.0078, 0.0260, 0.0026], q: [-9, 0, 0], rr: 0.0016, taper: -0.28, w: H, m: M.iron, k: 0.007 }, { t: 'box', c: [0, -0.0010, 0.1075], b: [0.0016, 0.0260, 0.0020], q: [-9, 0, 0], rr: 0.0010, w: H, m: M.iron, k: 0.005 },
  ...Array.from({ length: 14 }, (_, i) => { const q = ((i + 0.5) / 14) * Math.PI * 2, x = Math.sin(q) * 0.0915, z = Math.cos(q) * 0.1125, c = Math.cos(Math.PI / 12), s = Math.sin(Math.PI / 12); return Math.abs(x) < 0.03 && z > 0 ? null : { t: 'ell', c: [x, 0.0085 - z * s * -1, -0.0130 + z * c], r: [0.0030, 0.0030, 0.0030], w: H, m: M.iron2, k: 0.0010 }; }).filter(Boolean),
];
const wrap = [ cone([0, 1.4000, -0.004], [0, 1.4720, -0.006], 0.1080, 0.0700, C, M.scarf, { f: [1.06, 0.92], k: 0.012 }), // the collar of the cloak, wound round the neck, all of it under the chin
  ring([0, 1.4850, -0.004], 0.0790, [0.0190, 0.0175], { neck: 0.35, chest: 0.65 }, M.scarf, { f: [1.06, 1.08], q: [15, 0, 5], rr: 0.0160, k: 0.012 }), ring([0, 1.4560, 0.000], 0.1060, [0.0220, 0.0175], { chest: 0.9, neck: 0.1 }, M.scarf, { f: [1.10, 0.98], q: [17, 0, -8], rr: 0.0165, k: 0.014 }),
  ring([0, 1.4300, 0.004], 0.1240, [0.0215, 0.0160], C, M.scarf, { f: [1.14, 0.88], q: [17, 0, 7], rr: 0.0150, k: 0.014 }), ell([-0.030, 1.4300, 0.1040], [0.0400, 0.0230, 0.0190], C, M.scarf, { q: [0, -12, -22], k: 0.012 }), ell([0.050, 1.4420, 0.0900], [0.0420, 0.0200, 0.0200], C, M.scarf, { q: [0, 26, 18], k: 0.012 }),
];
const shift = (v, f) => [v[0], v[1] * (f ? LEG : 1) + (f ? 0 : UP), v[2]];
const move = (s, f) => { const o = { ...s }; for (const k of ['c', 'a', 'b']) if (o[k] && !(k === 'b' && o.t !== 'cone')) o[k] = f(o[k]); return o; };
const both = (l) => [...l, ...l.map(flip)], up = (l) => l.map((s) => move(s, (v) => shift(v, false))), toHead = (l) => l.map((s) => move(s, inHead));
const big = (s) => s.m !== M.brass;
/** Sculpts on one skeleton: what is looked at closely is made of finer clay. */
export const PARTS = {
  body: { solids: [...both(legs.map((s) => move(s, (v) => shift(v, true)))), ...up(both(left)).filter(big), ...up(one).filter(big), ...up(plates).filter(big)], box: [-0.44, -0.02, -0.24, 0.44, 1.58, 0.24], voxel: 0.80, soft: 0.016 },
  skirt: { solids: both(skirt.map((s) => move(s, (v) => shift(v, true)))), box: [-0.34, 0.60, -0.24, 0.34, 1.06, 0.24], voxel: 0.62, soft: 0.016 },
  trim: { solids: [...up(one), ...up(both(left)), ...both(legs.map((s) => move(s, (v) => shift(v, true)))), ...up(plates)].filter((s) => !big(s)).map((s) => ({ ...s, k: Math.min(s.k ?? 0.003, 0.0025) })), box: [-0.44, 0.05, -0.24, 0.44, 1.58, 0.24], voxel: 0.34, soft: 0.004 },
  head: { solids: [...toHead(helm), ...up(wrap)], box: [-0.170, 1.43, -0.170, 0.170, 1.84, 0.170], voxel: 0.42, soft: 0.014 },
  face: { solids: toHead([...mid, ...both(side), ...midLate, ...both(sideLate)]), box: [-0.092, 1.50, -0.125, 0.092, 1.81, 0.130], voxel: 0.27, soft: 0.012 },
  hands: { solids: both(hand).map((s) => move(s, (v) => shift(v, false))), box: [-0.430, 0.80, -0.03, 0.430, 1.035, 0.115], voxel: 0.34, soft: 0.0030 },
};
export const STYLE = { kind: 'cloth', soft: 0.018, occ: 0.075, normalEps: 0.6,
  // folds: depth, how close together round the body and up it. pleats: the linen under the belt
  folds: { [M.scarf]: [0.0070, 9, 30], [M.coat]: [0.0052, 15, 21], [M.wool]: [0.0062, 15, 17], [M.leather]: [0.0013, 26, 26] }, pleat: { m: M.coat, y0: 1.0 * LEG, y1: 0.72 * LEG, y2: 0.60 * LEG, a: 0.0190, n: 8, x: 0.070, z: 0.016 } };
export const GRIP = [-0.3635, 0.866 + UP, 0.030];      // middle of the right fist
export const GRIP_L = [0.3635, 0.866 + UP, 0.030];
void N2;
