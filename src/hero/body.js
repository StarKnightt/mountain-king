// The one who came up the valley. A traveller's kit that has seen weather: quilted coat, leather over it, iron where it counts, a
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
const H = { head: 1 }, C = { chest: 1 }, S = { spine: 1 }, P = { pelvis: 1 }, CS = { chest: 0.55, spine: 0.45 }, SP = { spine: 0.45, pelvis: 0.55 };
const one = [], left = [], legs = [], hand = [], face = [], faceL = [];
const flip = (s) => { // the right side
  const o = { ...s }, mx = (v) => [-v[0], v[1], v[2]];
  for (const k of ['c', 'a', 'b']) if (o[k] && !(k === 'b' && o.t !== 'cone')) o[k] = mx(o[k]);
  if (o.q) o.q = [o.q[0], -o.q[1], -o.q[2]];
  o.w = Object.fromEntries(Object.entries(o.w).map(([b, x]) => [b.endsWith('L') ? b.slice(0, -1) + 'R' : b, x])); return o;
};
// ---------------------------------------------------------------- trunk
one.push(
  cone([0, 1.36, -0.012], [0, 1.12, -0.002], 0.150, 0.118, CS, M.coat, { f: [1, 0.70], k: 0.05 }),
  cone([0, 1.14, 0], [0, 0.95, 0], 0.120, 0.150, SP, M.coat, { f: [1, 0.74], k: 0.05 }),
  ell([0, 1.40, -0.03], [0.17, 0.07, 0.085], C, M.coat, { k: 0.04 }),
  // leather coat of plates, laced at the side
  cone([0, 1.365, -0.01], [0, 1.15, 0.0], 0.158, 0.128, CS, M.leather, { f: [1, 0.74], k: 0.012 }),
  ell([0, 1.335, 0.066], [0.122, 0.085, 0.046], C, M.leather, { k: 0.05 }),
  // the cloak comes over both shoulders and is held under the throat by the star
  ...[1, -1].flatMap((g) => { const w = { chest: 0.85, [g > 0 ? 'clavL' : 'clavR']: 0.15 }; return [cone([g * 0.140, 1.470, 0.030], [g * 0.082, 1.432, 0.096], 0.026, 0.020, w, M.scarf, { k: 0.006 }), cone([g * 0.082, 1.432, 0.096], [g * 0.012, 1.392, 0.111], 0.019, 0.012, C, M.scarf, { k: 0.008 })]; }),
  ring([0, 1.155, 0], 0.1335, [0.007, 0.010], S, M.strap, { f: [1, 0.74] }), ring([0, 1.235, 0], 0.1455, [0.006, 0.008], CS, M.strap, { f: [1, 0.76] }),
  // belts
  ring([0, 1.045, 0.002], 0.1385, [0.010, 0.024], SP, M.strap, { f: [1, 0.77], rr: 0.005 }), ring([0, 1.0, 0.004], 0.1535, [0.008, 0.017], P, M.leather, { f: [1, 0.78], q: [4, 0, 9] }),
  box([0, 1.045, 0.114], [0.026, 0.030, 0.007], SP, M.brass, { rr: 0.005 }), { t: 'box', op: 's', c: [0, 1.045, 0.120], b: [0.014, 0.017, 0.01], rr: 0.003, k: 0.003, w: P }, box([0, 1.045, 0.118], [0.004, 0.022, 0.004], SP, M.brass, { rr: 0.002 }),
  // over one shoulder
  ring([0.012, 1.262, -0.004], 0.1655, [0.006, 0.019], CS, M.strap, { f: [1.02, 0.73], q: [0, 0, -43], rr: 0.004 }),
  box([-0.043, 1.215, 0.114], [0.017, 0.021, 0.006], CS, M.brass, { q: [0, -16, -43], rr: 0.004 }),
  // pouch and knife behind
  box([-0.142, 0.965, 0.052], [0.026, 0.040, 0.036], P, M.leather, { q: [0, 24, 5], rr: 0.012 }), box([-0.150, 0.985, 0.056], [0.029, 0.017, 0.040], P, M.strap, { q: [0, 24, 5], rr: 0.008 }),
  box([0.055, 0.985, -0.142], [0.105, 0.017, 0.012], P, M.strap, { q: [0, 6, 14], rr: 0.007 }), cone([-0.05, 0.955, -0.140], [-0.125, 0.937, -0.128], 0.013, 0.015, P, M.leather), ell([-0.134, 0.934, -0.126], [0.013, 0.018, 0.015], P, M.brass),
);
// ---------------------------------------------------------------- coat tails, split for walking
legs.push(
  cone([0.055, 0.98, 0.012], [0.112, 0.70, 0.022], 0.120, 0.146, { thighL: 0.72, pelvis: 0.28 }, M.coat, { f: [0.92, 0.94], k: 0.03 }),
  ring([0.112, 0.705, 0.022], 0.136, [0.0085, 0.010], { thighL: 0.74, pelvis: 0.26 }, M.strap, { f: [0.94, 0.96], q: [-2, 0, 10], k: 0.006 }),
  { t: 'box', op: 's', c: [0.151, 0.55, 0.02], b: [0.162, 0.146, 0.24], rr: 0.004, k: 0.008, w: P },
);
// ---------------------------------------------------------------- legs
legs.push(
  cone([0.093, 0.93, 0], [0.112, 0.53, 0.012], 0.082, 0.057, { thighL: 1 }, M.wool, { k: 0.03 }), ell([0.104, 0.74, 0.03], [0.060, 0.15, 0.056], { thighL: 1 }, M.wool, { k: 0.04 }),
  cone([0.112, 0.515, 0.010], [0.121, 0.13, -0.018], 0.056, 0.042, { shinL: 1 }, M.leather, { k: 0.02 }), ell([0.118, 0.385, -0.034], [0.050, 0.105, 0.046], { shinL: 1 }, M.leather, { k: 0.03 }),
  // knee cap and shin plate of iron
  ell([0.112, 0.522, 0.040], [0.050, 0.056, 0.036], { shinL: 0.55, thighL: 0.45 }, M.iron, { k: 0.008 }), box([0.112, 0.522, 0.074], [0.007, 0.046, 0.008], { shinL: 0.55, thighL: 0.45 }, M.iron, { k: 0.01 }),
  box([0.117, 0.33, 0.034], [0.037, 0.135, 0.022], { shinL: 1 }, M.iron, { q: [5, 0, -1], rr: 0.018, k: 0.008, taper: -0.18 }), box([0.117, 0.33, 0.059], [0.005, 0.13, 0.006], { shinL: 1 }, M.iron, { q: [5, 0, -1], k: 0.012 }),
  ring([0.115, 0.43, 0.002], 0.055, [0.004, 0.009], { shinL: 1 }, M.strap, { f: [1, 1.03] }), ring([0.119, 0.235, -0.012], 0.049, [0.004, 0.009], { shinL: 1 }, M.strap, { f: [1, 1.05] }),
  // boot, turned down at the top
  ring([0.114, 0.475, 0.004], 0.058, [0.008, 0.018], { shinL: 1 }, M.leather, { f: [1, 1], rr: 0.007, k: 0.01 }),
  ell([0.122, 0.095, -0.022], [0.043, 0.062, 0.052], { footL: 1 }, M.leather, { k: 0.03 }), cone([0.123, 0.055, -0.03], [0.133, 0.043, 0.10], 0.042, 0.037, { footL: 1 }, M.leather, { f: [1.02, 0.9], k: 0.03 }),
  ell([0.136, 0.038, 0.135], [0.043, 0.032, 0.058], { toeL: 1 }, M.leather, { k: 0.02 }),
  box([0.128, 0.008, 0.045], [0.043, 0.009, 0.10], { footL: 1 }, M.strap, { rr: 0.007, k: 0.004 }), ell([0.136, 0.009, 0.138], [0.046, 0.010, 0.060], { toeL: 1 }, M.strap, { k: 0.004 }), box([0.122, 0.010, -0.045], [0.036, 0.014, 0.034], { footL: 1 }, M.strap, { rr: 0.008, k: 0.004 }),
  ring([0.123, 0.082, -0.004], 0.052, [0.004, 0.008], { footL: 1 }, M.strap, { f: [0.9, 1.05], q: [38, 0, 0] }),
);
// ---------------------------------------------------------------- arms
left.push(
  cone([0.18, 1.41, -0.012], [0.288, 1.175, -0.028], 0.057, 0.044, { armL: 1 }, M.coat, { k: 0.03 }), ell([0.186, 1.425, -0.012], [0.063, 0.058, 0.064], { armL: 0.6, clavL: 0.4 }, M.coat, { k: 0.03 }),
  ring([0.262, 1.235, -0.024], 0.0475, [0.005, 0.010], { armL: 1 }, M.strap, { q: [-4, 0, 24] }),
  cone([0.292, 1.165, -0.03], [0.367, 0.955, 0.016], 0.048, 0.034, { foreL: 1 }, M.leather, { k: 0.02 }), ell([0.304, 1.13, -0.028], [0.045, 0.060, 0.047], { foreL: 1 }, M.coat, { k: 0.015 }),
  // splints on the forearm
  box([0.353, 1.055, -0.012], [0.007, 0.082, 0.016], { foreL: 1 }, M.iron, { q: [-12, 0, 19.6], rr: 0.005 }), box([0.342, 1.05, 0.026], [0.014, 0.080, 0.007], { foreL: 1 }, M.iron, { q: [-12, -28, 19.6], rr: 0.005 }), box([0.330, 1.055, -0.047], [0.014, 0.080, 0.007], { foreL: 1 }, M.iron, { q: [-12, 26, 19.6], rr: 0.005 }),
  ring([0.313, 1.105, -0.018], 0.049, [0.005, 0.008], { foreL: 1 }, M.strap, { q: [-12, 0, 19.6] }), ring([0.349, 1.005, 0.005], 0.041, [0.005, 0.008], { foreL: 1 }, M.strap, { q: [-12, 0, 19.6] }),
  // two buckles on the bracer
  ...[[0.356, 1.105, 0.012, 8], [0.383, 1.005, 0.030, 8]].map(([x, y, z, t]) => box([x - 0.006, y, z + 0.002], [0.0045, 0.0095, 0.0095], { foreL: 1 }, M.brass, { q: [-12, -38, 19.6 + t * 0], rr: 0.002, k: 0.002 })),
);
// ---------------------------------------------------------------- hands: leather gloves, every finger its own
hand.push(
  cone([0.368, 0.950, 0.016], [0.383, 0.905, 0.028], 0.0290, 0.0265, { handL: 0.85, foreL: 0.15 }, M.leather, { f: [0.86, 1.05], k: 0.012 }), ell([0.3665, 0.956, 0.0155], [0.0365, 0.030, 0.0365], { handL: 0.5, foreL: 0.5 }, M.leather, { k: 0.010 }),
  box([0.3905, 0.882, 0.0305], [0.0125, 0.0395, 0.0405], { handL: 1 }, M.leather, { rr: 0.0115, k: 0.012, taper: -0.05 }),
  ell([0.3815, 0.900, 0.050], [0.0145, 0.027, 0.0185], { handL: 0.7, t1L: 0.3 }, M.leather, { k: 0.012 }), ell([0.3825, 0.884, 0.004], [0.0125, 0.030, 0.0135], { handL: 1 }, M.leather, { k: 0.010 }),
  ...FINGERS.flatMap((f, i) => { const dn = (p) => [p[0], p[1] - UP, p[2]], q = f.n, [a, b, c, d] = [f.a, f.b, f.c, f.d]; void dn; const r = [1, 1.03, 0.98, 0.88][i]; return [
    ell([a[0] + 0.0035, a[1] + 0.001, a[2]], [0.0125 * r, 0.0125 * r, 0.0112 * r], { handL: 0.6, [q + '1L']: 0.4 }, M.leather, { k: 0.007 }),
    cone(a, b, 0.0108 * r, 0.0098 * r, { [q + '1L']: 1 }, M.leather, { k: 0.0035 }), cone(b, c, 0.0099 * r, 0.0092 * r, { [q + '2L']: 1 }, M.leather, { k: 0.0025 }), cone(c, d, 0.0092 * r, 0.0080 * r, { [q + '3L']: 1 }, M.leather, { k: 0.0025 }),
    ell([b[0] + 0.0012, b[1] - 0.0008, b[2]], [0.0106 * r, 0.0106 * r, 0.0102 * r], { [q + '1L']: 0.5, [q + '2L']: 0.5 }, M.leather, { k: 0.003 })]; }),
  cone([0.383, 0.905, 0.050], [0.368, 0.902, 0.074], 0.0165, 0.0135, { t1L: 1 }, M.leather, { k: 0.008 }), cone([0.368, 0.902, 0.074], [0.343, 0.897, 0.078], 0.0128, 0.0112, { t2L: 1 }, M.leather, { k: 0.003 }), cone([0.343, 0.897, 0.078], [0.325, 0.878, 0.070], 0.0112, 0.0092, { t3L: 1 }, M.leather, { k: 0.0025 }),
  // cuff, and a plate on the back of the hand
  ring([0.3640, 0.966, 0.0135], 0.0375, [0.0045, 0.009], { handL: 0.2, foreL: 0.8 }, M.strap, { q: [-12, 0, 18], rr: 0.003 }), box([0.4060, 0.955, 0.022], [0.0035, 0.0085, 0.008], { handL: 0.2, foreL: 0.8 }, M.brass, { q: [-12, 0, 18], rr: 0.0015, k: 0.0015 }),
  box([0.4045, 0.888, 0.0305], [0.0035, 0.026, 0.0315], { handL: 1 }, M.iron, { rr: 0.003, k: 0.002, taper: 0.12 }), ell([0.4085, 0.905, 0.0505], [0.0025, 0.0028, 0.0028], { handL: 1 }, M.brass, { k: 0.001 }), ell([0.4085, 0.905, 0.0105], [0.0025, 0.0028, 0.0028], { handL: 1 }, M.brass, { k: 0.001 }),
);
// the left shoulder carries three plates of iron, the right one of leather
const plates = [
  ell([0.193, 1.450, -0.012], [0.073, 0.042, 0.080], { armL: 0.45, clavL: 0.55 }, M.iron, { q: [0, 0, -28], k: 0.004 }),
  ell([0.226, 1.402, -0.014], [0.057, 0.037, 0.078], { armL: 0.75, clavL: 0.25 }, M.iron2, { q: [0, 0, -44], k: 0.003 }),
  ell([0.250, 1.352, -0.017], [0.049, 0.032, 0.072], { armL: 1 }, M.iron, { q: [0, 0, -54], k: 0.003 }),
  ring([0.176, 1.470, -0.012], 0.060, [0.006, 0.006], { armL: 0.3, clavL: 0.7 }, M.brass, { q: [0, 0, -28], f: [1, 1.25] }),
];
const right = [
  ell([-0.196, 1.440, -0.012], [0.074, 0.052, 0.078], { armR: 0.55, clavR: 0.45 }, M.leather, { q: [0, 0, 32], k: 0.004 }), ell([-0.226, 1.388, -0.014], [0.055, 0.050, 0.070], { armR: 1 }, M.leather, { q: [0, 0, 50], k: 0.003 }),
  ell([-0.262, 1.412, -0.012], [0.010, 0.012, 0.012], { armR: 0.8, clavR: 0.2 }, M.brass, { k: 0.002 }),
];
// ---------------------------------------------------------------- head
const wrap = [
  // the scarf, wound twice, one turn over the mouth
  ell([0, 1.553, 0.066], [0.066, 0.034, 0.056], { head: 0.8, neck: 0.2 }, M.scarf, { k: 0.02, q: [8, 0, 0] }), ring([0, 1.538, 0.018], 0.078, [0.018, 0.022], { head: 0.6, neck: 0.4 }, M.scarf, { f: [1, 1.14], q: [10, 0, 4], rr: 0.016, k: 0.010 }),
  ring([0, 1.500, 0.006], 0.092, [0.026, 0.024], { neck: 0.4, chest: 0.6 }, M.scarf, { f: [1.05, 1.0], q: [9, 0, -8], rr: 0.022, k: 0.008 }), ring([0, 1.470, 0.004], 0.104, [0.024, 0.020], { chest: 1 }, M.scarf, { f: [1.10, 0.92], q: [12, 0, 7], rr: 0.018, k: 0.008 }), ell([0.050, 1.462, 0.092], [0.036, 0.028, 0.024], { neck: 0.2, chest: 0.8 }, M.scarf, { q: [0, 20, 24], k: 0.010 }),
];
face.push(
  // helm: a low dome with a raised comb, open for the face, neck guard of three lames
  { t: 'ell', c: [0, 1.684, 0.004], r: [0.1015, 0.110, 0.119], w: H, m: M.iron, k: 0.006 }, { t: 'box', op: 's', c: [0, 1.560, 0.06], b: [0.2, 0.098, 0.24], rr: 0.004, k: 0.004, w: H },
  ring([0, 1.636, -0.010], 0.1025, [0.0032, 0.030], H, M.iron2, { f: [0.98, 1.08], q: [-7, 0, 0], k: 0.002, rr: 0.002 }), ring([0, 1.598, -0.016], 0.108, [0.0032, 0.025], H, M.iron, { f: [0.98, 1.08], q: [-11, 0, 0], k: 0.002, rr: 0.002 }), ring([0, 1.563, -0.026], 0.115, [0.0032, 0.022], H, M.iron2, { f: [0.98, 1.08], q: [-15, 0, 0], k: 0.002, rr: 0.002 }),
  { t: 'box', op: 's', c: [0, 1.59, 0.105], b: [0.092, 0.078, 0.095], rr: 0.012, k: 0.003, w: H },
  ring([0, 1.664, 0.004], 0.1048, [0.0042, 0.0115], H, M.brass, { f: [0.985, 1.145], rr: 0.0025, k: 0.002 }),
  box([0, 1.780, 0.052], [0.0060, 0.024, 0.042], H, M.iron2, { q: [24, 0, 0], rr: 0.003, k: 0.010, taper: 0.4 }), box([0, 1.795, 0.0], [0.0065, 0.030, 0.040], H, M.iron2, { rr: 0.003, k: 0.010, taper: 0.45 }), box([0, 1.775, -0.055], [0.0060, 0.022, 0.040], H, M.iron2, { q: [-28, 0, 0], rr: 0.003, k: 0.010, taper: 0.4 }),
  // the skull, cheekbones, brow, the bridge of the nose
  ell([0, 1.630, 0.012], [0.0690, 0.100, 0.088], H, M.skin, { k: 0.008 }), ell([0, 1.585, 0.030], [0.0560, 0.060, 0.070], H, M.skin, { k: 0.016 }), cone([0, 1.46, -0.006], [0, 1.57, 0.005], 0.056, 0.054, { neck: 1 }, M.skin),
  box([0, 1.6485, 0.0925], [0.046, 0.0066, 0.0125], H, M.skin, { q: [14, 0, 0], k: 0.014, rr: 0.006 }), ell([0, 1.618, 0.0975], [0.0085, 0.030, 0.0165], H, M.skin, { k: 0.012 }), ell([0, 1.598, 0.112], [0.0125, 0.012, 0.0125], H, M.skin, { k: 0.010 }), ell([0.0095, 1.594, 0.106], [0.0080, 0.0080, 0.0095], H, M.skin, { k: 0.006 }), ell([-0.0095, 1.594, 0.106], [0.0080, 0.0080, 0.0095], H, M.skin, { k: 0.006 }),
  box([0, 1.627, 0.1305], [0.0058, 0.040, 0.0030], H, M.iron, { q: [-7, 0, 0], rr: 0.0018, k: 0.003 }), box([0, 1.594, 0.1345], [0.0100, 0.0095, 0.0032], H, M.iron, { q: [-4, 0, 0], rr: 0.0025, k: 0.005 }),
);
faceL.push(
  ell([0.0435, 1.6035, 0.0700], [0.0225, 0.0105, 0.0180], H, M.skin, { q: [0, 24, -10], k: 0.014 }),
  // the socket and the slit the eye looks out of
  { t: 'ell', op: 's', c: [0.0318, 1.6272, 0.1040], r: [0.0205, 0.0080, 0.0185], q: [0, 20, -5], k: 0.0035, w: H },
  ell([0.0325, 1.6163, 0.0905], [0.0165, 0.0036, 0.0085], H, M.skin, { q: [0, 18, -5], k: 0.006 }), ell([0.0330, 1.6402, 0.0935], [0.0190, 0.0046, 0.0095], H, M.skin, { q: [0, 18, -7], k: 0.005 }),
  box([0.0845, 1.600, 0.038], [0.0042, 0.050, 0.045], H, M.iron2, { q: [4, 19, 4], rr: 0.003, k: 0.002, taper: 0.22 }), ell([0.0925, 1.632, 0.026], [0.0045, 0.0050, 0.0050], H, M.brass, { k: 0.0015 }), ell([0.0880, 1.572, 0.050], [0.0040, 0.0040, 0.0040], H, M.brass, { k: 0.0015 }),
);
/** The head is a little smaller than its helm would like: about its own neck. */
const HS = 0.925, PIV = [0, 1.49, 0], shift = (v, f) => [v[0], v[1] * (f ? LEG : 1) + (f ? 0 : UP), v[2]];
export const inHead = (v) => [v[0] * HS, (v[1] - PIV[1]) * HS + PIV[1] + UP, v[2] * HS];
const move = (s, f) => { const o = { ...s }; for (const k of ['c', 'a', 'b']) if (o[k] && !(k === 'b' && o.t !== 'cone')) o[k] = f(o[k]); return o; };
const small = (s) => { const o = move(s, inHead); for (const k of ['r', 'b']) if (Array.isArray(o[k]) && !(k === 'b' && o.t === 'cone')) o[k] = o[k].map((x) => x * HS); for (const k of ['ra', 'rb', 'R', 'rr']) if (o[k] !== undefined) o[k] *= HS; return o; };
const both = (l) => [...l, ...l.map(flip)], up = (l) => l.map((s) => move(s, (v) => shift(v, false)));
export const EYE = inHead([0.0312, 1.6272, 0.0797]), EYE_R = 0.0142;
export const STAR = [0, 1.394 + UP, 0.1290];
const cutsBrass = (s) => s.op === 's' && Array.isArray(s.b) && s.b[0] < 0.03, big = (s) => s.m !== M.brass && !cutsBrass(s);
/** Four sculpts on one skeleton: what is looked at closely is made of finer clay. */
export const PARTS = {
  body: { solids: [...up(one).filter(big), ...both(legs.map((s) => move(s, (v) => shift(v, true)))), ...up(both(left)).filter(big), ...up(plates).filter(big), ...up(right).filter(big)], box: [-0.44, -0.02, -0.24, 0.44, 1.58, 0.24], voxel: 0.86, soft: 0.018 },
  trim: { solids: [...up(one), ...up(both(left)), ...up(plates), ...up(right)].filter((s) => !big(s)).map((s) => ({ ...s, k: Math.min(s.k ?? 0.003, 0.0025) })), box: [-0.44, 0.9, -0.24, 0.44, 1.58, 0.24], voxel: 0.40, soft: 0.004 },
  head: { solids: [...both([...faceL]).map(small), ...face.map(small), ...up(wrap)], box: [-0.150, 1.46, -0.160, 0.150, 1.89, 0.160], voxel: 0.42, soft: 0.014 },
  hands: { solids: both(hand).map((s) => move(s, (v) => shift(v, false))), box: [-0.430, 0.80, -0.03, 0.430, 1.035, 0.115], voxel: 0.40, soft: 0.0035 },
};
export const STYLE = { kind: 'cloth', soft: 0.018, occ: 0.075, normalEps: 0.6,
  // depth, how close together round the body and up it
  folds: { [M.scarf]: [0.0055, 13, 34], [M.coat]: [0.0030, 17, 9], [M.wool]: [0.0040, 20, 14], [M.leather]: [0.0012, 26, 26] } };
export const GRIP = [-0.3635, 0.866 + UP, 0.030];      // middle of the right fist
export const GRIP_L = [0.3635, 0.866 + UP, 0.030];
