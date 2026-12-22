// The king as he was made: his bones and the masses of stone that hang on them. Standing at rest, 15 metres, facing +z.
// His left is +x. Everything on the left is mirrored to the right.

const J = {
  root: [0, 0, 0], pelvis: [0, 6.55, 0], spine: [0, 7.75, -0.05], chest: [0, 9.35, -0.2], neck: [0, 11.4, 0.7], head: [0, 12.0, 1.35], jaw: [0, 12.25, 1.7],
  clavL: [0.75, 11.2, -0.15], armL: [2.95, 10.95, -0.2], foreL: [4.15, 7.85, -0.4], handL: [4.85, 4.95, 0.25],
  aL1: [4.98, 3.95, 0.86], aL2: [5.02, 3.42, 0.98], bL1: [5.02, 3.82, 0.36], bL2: [5.06, 3.25, 0.44], cL1: [4.98, 3.92, -0.12], cL2: [5.02, 3.42, -0.10], tL1: [4.62, 4.55, 0.98], tL2: [4.48, 4.02, 1.32],
  thighL: [1.25, 6.25, 0], shinL: [1.75, 3.45, 0.28], footL: [1.95, 0.95, -0.15], toeL: [2.1, 0.42, 1.05],
};
const PARENT = {
  root: null, pelvis: 'root', spine: 'pelvis', chest: 'spine', neck: 'chest', head: 'neck', jaw: 'head',
  clavL: 'chest', armL: 'clavL', foreL: 'armL', handL: 'foreL', aL1: 'handL', aL2: 'aL1', bL1: 'handL', bL2: 'bL1', cL1: 'handL', cL2: 'cL1', tL1: 'handL', tL2: 'tL1',
  thighL: 'pelvis', shinL: 'thighL', footL: 'shinL', toeL: 'footL',
};
const flip = (s) => s.replace(/L(\d?)$/, 'R$1');
export const JOINTS = {}, PARENTS = {};
for (const k of Object.keys(J)) { JOINTS[k] = J[k]; PARENTS[k] = PARENT[k]; }
for (const k of Object.keys(J)) if (/L\d?$/.test(k)) { JOINTS[flip(k)] = [-J[k][0], J[k][1], J[k][2]]; PARENTS[flip(k)] = flip(PARENT[k]); }
export const BONES = Object.keys(JOINTS);

const ell = (c, r, w, o = {}) => ({ t: 'ell', c, r, w, ...o });
const box = (c, b, w, o = {}) => ({ t: 'box', c, b, w, ...o });
const cone = (a, b, ra, rb, w, o = {}) => ({ t: 'cone', a, b, ra, rb, w, ...o });

/** The same solid on the other side. */
function mirror(s) {
  const m = (v) => v && [-v[0], v[1], v[2]], o = { ...s, w: {} };
  for (const k of Object.keys(s.w ?? {})) o.w[flip(k)] = s.w[k];
  if (s.c) o.c = m(s.c);
  if (s.a) { o.a = m(s.a); o.b = m(s.b); if (s.up) o.up = m(s.up); }
  if (s.q) o.q = [s.q[0], -s.q[1], -s.q[2]];
  return o;
}

const mid = [], left = [];
// ---------------------------------------------------------------- trunk
mid.push(
  ell([0, 10.05, -0.2], [2.35, 1.95, 1.62], { chest: 1 }, { k: 0.6 }),
  ell([0, 8.1, 0.0], [1.72, 1.55, 1.28], { spine: 1 }, { k: 0.7 }),
  ell([0, 6.75, -0.05], [1.95, 1.05, 1.36], { pelvis: 1 }, { k: 0.5 }),
  // the hump of the back is a hillside: trees grow here
  ell([0, 11.15, -1.05], [2.55, 1.35, 1.35], { chest: 1 }, { k: 0.7 }),
  ell([0, 9.4, -1.25], [1.5, 1.8, 0.75], { chest: 0.7, spine: 0.3 }, { k: 0.5 }),
  // neck, thick as a tower and set forward
  cone([0, 10.7, 0.1], [0, 12.2, 1.15], 1.3, 0.95, { neck: 1 }, { k: 0.5 }),
  // breastbone ridge and the hollow of the throat
  box([0, 10.2, 1.42], [0.22, 0.95, 0.24], { chest: 1 }, { rr: 0.12, k: 0.25, q: [6, 0, 0] }),
);
left.push(
  // chest slabs
  box([1.24, 10.35, 1.3], [1.22, 0.86, 0.6], { chest: 0.92, clavL: 0.08 }, { rr: 0.34, k: 0.16, q: [-9, 14, 8] }),
  ell([1.0, 9.5, 1.05], [0.95, 0.3, 0.5], { chest: 1 }, { k: 0.14, q: [10, 12, -10] }),
  // belly, stacked blocks
  box([0.55, 8.92, 1.22], [0.5, 0.33, 0.36], { chest: 0.45, spine: 0.55 }, { rr: 0.15, k: 0.12, q: [-3, 8, 2] }),
  box([0.54, 8.16, 1.26], [0.5, 0.33, 0.36], { spine: 1 }, { rr: 0.15, k: 0.12, q: [0, 8, -1] }),
  box([0.5, 7.4, 1.18], [0.46, 0.35, 0.36], { spine: 0.55, pelvis: 0.45 }, { rr: 0.15, k: 0.12, q: [5, 8, -3] }),
  // flanks
  ell([1.45, 8.3, 0.42], [0.5, 1.05, 0.82], { spine: 0.8, chest: 0.2 }, { k: 0.3, q: [0, 0, -10] }),
  ell([1.72, 9.55, 0.5], [0.55, 0.9, 0.85], { chest: 1 }, { k: 0.3, q: [0, 0, 18] }),
  ell([2.12, 9.6, -0.5], [0.85, 1.75, 1.05], { chest: 0.85, clavL: 0.15 }, { k: 0.45, q: [0, 0, 14] }),
  // yoke of the shoulders, running up to the neck
  cone([2.7, 11.45, -0.35], [0.5, 12.15, 0.1], 0.95, 1.02, { clavL: 0.55, chest: 0.45 }, { k: 0.5 }),
  cone([0.4, 11.0, 1.15], [2.6, 11.35, 0.6], 0.26, 0.34, { clavL: 0.7, chest: 0.3 }, { k: 0.25 }),
  ell([1.35, 10.6, -1.45], [1.05, 1.2, 0.62], { chest: 0.8, clavL: 0.2 }, { k: 0.35, q: [0, 0, 20] }),
  // hips
  ell([1.15, 6.55, -0.95], [0.95, 1.0, 0.72], { pelvis: 0.7, thighL: 0.3 }, { k: 0.35 }),
  ell([1.65, 6.9, 0.25], [0.62, 0.68, 0.95], { pelvis: 1 }, { k: 0.3 }),
  // slabs that hang from the hips like a king's belt
  box([0.62, 6.02, 1.32], [0.44, 0.95, 0.17], { pelvis: 0.8, thighL: 0.2 }, { rr: 0.07, k: 0.07, q: [-7, 8, 3], taper: -0.12 }),
  box([1.52, 6.0, 1.12], [0.44, 0.84, 0.17], { pelvis: 0.55, thighL: 0.45 }, { rr: 0.07, k: 0.07, q: [-9, 34, 8], taper: -0.12 }),
  box([2.12, 6.05, 0.42], [0.17, 0.78, 0.5], { pelvis: 0.5, thighL: 0.5 }, { rr: 0.07, k: 0.07, q: [0, 8, 13], taper: -0.1 }),
  box([2.05, 6.1, -0.55], [0.17, 0.74, 0.46], { pelvis: 0.5, thighL: 0.5 }, { rr: 0.07, k: 0.07, q: [6, -14, 13], taper: -0.1 }),
);
mid.push(
  box([0, 6.92, 1.22], [0.85, 0.24, 0.32], { pelvis: 1 }, { rr: 0.1, k: 0.1, q: [-4, 0, 0] }),
  box([0, 5.85, 1.42], [0.36, 1.15, 0.15], { pelvis: 0.9, spine: 0.1 }, { rr: 0.06, k: 0.06, q: [-5, 0, 1.5], taper: -0.15 }),
);
// ---------------------------------------------------------------- legs, like two crags
left.push(
  cone([1.22, 6.35, 0], [1.72, 3.6, 0.22], 1.28, 0.95, { thighL: 1 }, { k: 0.35 }),
  ell([1.3, 5.15, 0.75], [0.76, 1.4, 0.7], { thighL: 1 }, { k: 0.25, q: [6, 0, 9] }),
  ell([2.2, 5.0, 0.3], [0.62, 1.45, 0.9], { thighL: 1 }, { k: 0.25, q: [3, 0, 8] }),
  ell([1.5, 4.9, -0.65], [0.72, 1.4, 0.62], { thighL: 1 }, { k: 0.3, q: [4, 0, 9] }),
  // the knee is one thick cap
  box([1.76, 3.55, 1.0], [0.66, 0.68, 0.36], { shinL: 0.55, thighL: 0.45 }, { rr: 0.2, k: 0.15, q: [-6, 6, 4], taper: 0.12 }),
  cone([1.75, 3.35, 0.22], [1.94, 1.0, -0.1], 0.98, 0.72, { shinL: 1 }, { k: 0.3 }),
  ell([1.85, 2.55, -0.42], [0.72, 1.0, 0.62], { shinL: 1 }, { k: 0.3, q: [-6, 0, 5] }),
  box([1.86, 2.2, 0.68], [0.34, 1.1, 0.26], { shinL: 1 }, { rr: 0.12, k: 0.2, q: [7, 0, 4], taper: 0.15 }),
  // skirts of rock over the ankles
  cone([1.92, 1.45, 0.0], [1.98, 0.75, 0.05], 0.72, 0.96, { shinL: 0.6, footL: 0.4 }, { k: 0.22 }),
  box([2.02, 0.42, 0.42], [1.0, 0.46, 1.3], { footL: 1 }, { rr: 0.22, k: 0.28, q: [0, 7, 0], taper: 0.22 }),
  ell([1.97, 0.52, -0.62], [0.72, 0.55, 0.62], { footL: 1 }, { k: 0.3 }),
  box([1.62, 0.34, 1.78], [0.35, 0.34, 0.55], { toeL: 1 }, { rr: 0.15, k: 0.1, q: [4, 4, 0], taper: 0.18 }),
  box([2.2, 0.32, 1.8], [0.29, 0.31, 0.5], { toeL: 1 }, { rr: 0.14, k: 0.1, q: [4, 9, 0], taper: 0.18 }),
  box([2.68, 0.29, 1.58], [0.25, 0.28, 0.46], { toeL: 1 }, { rr: 0.12, k: 0.1, q: [4, 15, 0], taper: 0.18 }),
);
// ---------------------------------------------------------------- arms: long, and heaviest below the elbow
left.push(
  ell([3.2, 10.75, -0.15], [1.42, 1.5, 1.5], { armL: 0.75, clavL: 0.25 }, { k: 0.22, q: [0, 0, 12] }),
  box([3.35, 11.75, -0.25], [1.05, 0.5, 1.2], { armL: 0.55, clavL: 0.45 }, { rr: 0.36, k: 0.2, q: [4, 6, -31] }),
  box([3.95, 10.75, -0.1], [0.45, 0.85, 1.05], { armL: 0.9, clavL: 0.1 }, { rr: 0.25, k: 0.12, q: [0, 4, 4] }),
  cone([3.05, 10.8, -0.2], [4.1, 8.0, -0.38], 0.95, 0.74, { armL: 1 }, { k: 0.35 }),
  ell([3.55, 9.25, 0.42], [0.66, 1.1, 0.62], { armL: 1 }, { k: 0.25, q: [4, 0, 20] }),
  ell([3.85, 9.3, -0.85], [0.7, 1.2, 0.62], { armL: 1 }, { k: 0.25, q: [6, 0, 20] }),
  box([4.22, 7.85, -0.92], [0.46, 0.5, 0.36], { foreL: 0.6, armL: 0.4 }, { rr: 0.18, k: 0.18, q: [10, 0, 14] }),
  cone([4.15, 7.8, -0.35], [4.8, 5.25, 0.18], 1.0, 0.72, { foreL: 1 }, { k: 0.3 }),
  ell([4.7, 7.05, -0.12], [0.82, 1.25, 0.95], { foreL: 1 }, { k: 0.28, q: [-10, 0, 14] }),
  ell([4.08, 6.95, 0.15], [0.7, 1.2, 0.8], { foreL: 1 }, { k: 0.28, q: [-10, 0, 14] }),
  // a broken cuff of slabs at the wrist
  box([5.32, 5.95, 0.02], [0.2, 0.92, 0.72], { foreL: 1 }, { rr: 0.08, k: 0.08, q: [-10, 0, 9], taper: -0.15 }),
  box([4.68, 5.9, 0.95], [0.6, 0.86, 0.18], { foreL: 1 }, { rr: 0.08, k: 0.08, q: [-16, 12, 12], taper: -0.15 }),
  // hand
  box([4.95, 4.42, 0.36], [0.42, 0.76, 0.92], { handL: 1 }, { rr: 0.2, k: 0.2, q: [-8, 0, 6] }),
  cone(J.aL1, J.aL2, 0.31, 0.27, { aL1: 1 }, { k: 0.1 }), cone(J.aL2, [5.0, 2.98, 1.08], 0.27, 0.2, { aL2: 1 }, { k: 0.09 }),
  cone(J.bL1, J.bL2, 0.33, 0.29, { bL1: 1 }, { k: 0.1 }), cone(J.bL2, [5.05, 2.76, 0.52], 0.29, 0.21, { bL2: 1 }, { k: 0.09 }),
  cone(J.cL1, J.cL2, 0.31, 0.27, { cL1: 1 }, { k: 0.1 }), cone(J.cL2, [5.02, 2.98, -0.06], 0.27, 0.19, { cL2: 1 }, { k: 0.09 }),
  cone([4.78, 4.6, 0.75], J.tL2, 0.36, 0.29, { tL1: 1 }, { k: 0.14 }), cone(J.tL2, [4.44, 3.62, 1.5], 0.29, 0.2, { tL2: 1 }, { k: 0.09 }),
);
// ---------------------------------------------------------------- head
const H = { head: 1 };
const headFrom = mid.length, headFromL = left.length;
mid.push(
  ell([0, 13.3, 1.05], [0.98, 1.12, 1.08], H, { k: 0.35 }),
  box([0, 12.95, 1.55], [0.74, 0.62, 0.52], H, { rr: 0.22, k: 0.2 }),
  // brow: one heavy ledge
  box([0, 13.68, 2.02], [0.94, 0.17, 0.32], H, { rr: 0.09, k: 0.14, q: [16, 0, 0] }),
  box([0, 14.02, 1.72], [0.8, 0.3, 0.42], H, { rr: 0.16, k: 0.22, q: [-20, 0, 0] }),
  // nose, a wedge
  box([0, 13.20, 2.06], [0.145, 0.42, 0.20], H, { rr: 0.06, k: 0.12, q: [-13, 0, 0], taper: -0.34 }),
  box([0, 12.86, 2.10], [0.185, 0.085, 0.13], H, { rr: 0.06, k: 0.1, q: [-8, 0, 0] }),
  // jaw
  box([0, 12.18, 1.6], [0.66, 0.36, 0.56], { jaw: 1 }, { rr: 0.2, k: 0.12, taper: -0.1 }),
  box([0, 12.4, 2.08], [0.4, 0.085, 0.13], { jaw: 1 }, { rr: 0.05, k: 0.07 }),
  // the beard starts as one mass that grows out of the jaw
  ell([0, 11.98, 1.72], [0.66, 0.46, 0.50], { jaw: 1 }, { k: 0.22 }),
  { t: 'box', op: 's', c: [0, 12.54, 2.18], b: [0.46, 0.035, 0.3], rr: 0.03, k: 0.05, w: H },
);
left.push(
  box([0.55, 13.70, 1.98], [0.45, 0.17, 0.40], H, { rr: 0.07, k: 0.08, q: [16, 16, 13] }),
  ell([0.64, 13.0, 1.68], [0.34, 0.24, 0.4], H, { k: 0.12, q: [0, 24, -14] }),
  box([0.88, 12.75, 1.05], [0.2, 0.62, 0.56], H, { rr: 0.12, k: 0.15, q: [0, 0, 6] }),
  { t: 'ell', op: 's', c: [0.40, 13.33, 2.12], r: [0.34, 0.20, 0.50], q: [6, 10, 9], k: 0.08, w: H },
  // moustache, two long tongues of slate
  cone([0.1, 12.66, 2.3], [0.62, 12.2, 2.02], 0.13, 0.05, H, { k: 0.07, f: [1, 0.8] }),
);
// beard: a hanging front of basalt columns
const beard = [[0, 11.02, 2.12, 0.2], [0.27, 11.18, 2.08, 0.19], [-0.27, 11.22, 2.09, 0.19], [0.5, 11.42, 1.92, 0.18], [-0.52, 11.38, 1.92, 0.18], [0.7, 11.72, 1.66, 0.17], [-0.72, 11.75, 1.66, 0.17], [0.14, 11.36, 1.9, 0.19], [-0.15, 11.4, 1.9, 0.19], [0.4, 11.62, 1.72, 0.18], [-0.4, 11.6, 1.72, 0.18], [0.84, 11.92, 1.36, 0.17], [-0.86, 11.98, 1.36, 0.17], [0.90, 12.16, 1.08, 0.15], [-0.90, 12.12, 1.08, 0.15], [0.60, 11.62, 1.42, 0.18], [-0.60, 11.66, 1.42, 0.18], [0.2, 11.55, 1.45, 0.2], [-0.2, 11.5, 1.45, 0.2]];
for (const [x, y, z, r] of beard) mid.push({ t: 'spire', c: [x * 0.92, 12.35, z * 0.93 + 0.04], h: 12.35 - y, r: r * 1.06, tip: 0.40, n: 5, q: [180 - 4 + x * 2, x * 40, x * -7], k: 0.085, w: { jaw: 1 } });
// the crown: a ring of broken peaks grown out of the skull. One has snapped
const peaks = [[0, 2.15, 0.44, 3], [38, 1.25, 0.36, 7], [72, 1.95, 0.42, 9], [112, 1.05, 0.36, 12], [150, 1.6, 0.42, 14], [195, 1.35, 0.4, 14], [236, 1.75, 0.4, 12], [272, 0.72, 0.42, 9], [300, 1.72, 0.4, 9], [331, 1.02, 0.34, 6]];
for (const [deg, h, r, lean] of peaks) {
  const a = (deg * Math.PI) / 180, x = Math.sin(a), z = Math.cos(a);
  mid.push({ t: 'spire', c: [x * 0.86, 13.72 + (z > 0 ? 0.16 : 0), 0.98 + z * 0.86], h: h + 0.3, r, tip: h < 0.8 ? 0.72 : 0.13, n: 5, flat: 1, q: [z * lean, deg, -x * lean], k: 0.16, w: H });
}
// a low ring that ties the peaks together
for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; mid.push(ell([Math.sin(a) * 0.86, 13.95, 0.98 + Math.cos(a) * 0.86], [0.36, 0.26, 0.36], H, { k: 0.18 })); }

// the whole head sits low between the shoulders, a little larger than nature would have it
const S = 1.13, at = [0, 12.6, 1.05], to = [0, 12.15, 1.42];
const put = (v) => v.map((x, i) => (x - at[i]) * S + to[i]);
for (const s of [...mid.slice(headFrom), ...left.slice(headFromL)]) {
  if (s.c) s.c = put(s.c);
  if (s.a) { s.a = put(s.a); s.b = put(s.b); s.ra *= S; s.rb *= S; }
  for (const k of ['r', 'b']) if (Array.isArray(s[k]) && !s.a) s[k] = s[k].map((x) => x * S);
  if (s.t === 'spire') { s.r *= S; s.h *= S; }
  if (s.rr) s.rr *= S;
}
export const SOLIDS = [...mid, ...left, ...left.map(mirror)];

/** Boulders in the sockets: when he stretches, one sees more stone and never the sky. Each turns half as far as the limb it carries. */
const ball = [];
for (const g of [1, -1]) { const S0 = g > 0 ? 'L' : 'R', at1 = (n, r, w0, w1, dz = 0) => ball.push(ell([J[n + 'L'][0] * g, J[n + 'L'][1], J[n + 'L'][2] + dz], r, { [w0]: 0.5, [w1]: 0.5 }, { k: 0.02 }));
  at1('hand', [0.60, 0.72, 0.68], 'fore' + S0, 'hand' + S0); at1('fore', [0.92, 0.98, 0.94], 'arm' + S0, 'fore' + S0); at1('arm', [1.22, 1.22, 1.22], 'clav' + S0, 'arm' + S0); at1('thigh', [1.12, 1.15, 1.15], 'pelvis', 'thigh' + S0); at1('shin', [0.90, 0.98, 0.94], 'thigh' + S0, 'shin' + S0, 0.05); at1('foot', [0.72, 0.68, 0.76], 'shin' + S0, 'foot' + S0); }
ball.push(ell([0, 7.35, 0.05], [1.72, 1.0, 1.22], { pelvis: 0.5, spine: 0.5 }, { k: 0.3 }), ell([0, 8.75, 0.05], [1.80, 1.0, 1.28], { spine: 0.5, chest: 0.5 }, { k: 0.3 }), ell([0, 11.45, 0.55], [1.05, 0.95, 0.95], { chest: 0.5, neck: 0.5 }, { k: 0.3 }), ell([0, 12.05, 1.05], [0.82, 0.75, 0.80], { neck: 0.5, head: 0.5 }, { k: 0.3 }));
export const SOCKETS = ball;
/** Where the work is finer: r = reach, a = how rough the rock may get, s = size of the plates. */
const fine = [{ c: put([0, 12.9, 1.6]), r: 1.95, a: 0.14, s: 0.8 }, { c: put([0, 14.9, 1.0]), r: 1.6, a: 0.3, s: 0.8 }, { c: [2.1, 0.4, 1.2], r: 1.5, a: 0.55, s: 0.9 }, { c: [-2.1, 0.4, 1.2], r: 1.5, a: 0.55, s: 0.9 }, { c: [4.95, 4.0, 0.5], r: 1.7, a: 0.3, s: 0.62 }, { c: [-4.95, 4.0, 0.5], r: 1.7, a: 0.3, s: 0.62 }];
/** Where he bends: here the seams stand open. */
const joints = [];
for (const [n, r] of [['armL', 1.5], ['foreL', 1.25], ['handL', 0.9], ['thighL', 1.5], ['shinL', 1.3], ['footL', 1.1]]) joints.push({ c: J[n], r }, { c: [-J[n][0], J[n][1], J[n][2]], r });
joints.push({ c: [0, 7.4, 0], r: 1.9 }, { c: [0, 11.3, 0.4], r: 1.3 });
export const STYLE = { kind: 'rock', reach: 0.5, soft: 0.3, stiff: 1.6, spacing: 1.75, plate: 0.8, layer: 0.5, groove: 0.17, big: 0.10, mid: 0.07, small: 0.030, shelf: 0.08, chisel: 0.20, keep: { c: put([0, 15.1, 1.0]), r: 1.75 }, fine, joints, occ: 1 };
export const BOX = [-6.6, -0.5, -3.2, 6.6, 17.4, 4.4];
export const EYES = [put([0.40, 13.32, 1.9]), put([-0.40, 13.32, 1.9])];
export const HEART = put([0, 14.3, 0.98]);       // the light in the crown

// ---------------------------------------------------------------- the sword: one slab out of the cliff, along +y from the grip
export const SWORD = {
  bones: ['sword'],
  solids: [
    // a long flagstone: flat faces, one edge knocked thin, the point broken off slantwise
    box([-0.12, 5.7, 0], [0.86, 4.6, 0.25], { sword: 1 }, { rr: 0.07, k: 0.1, taper: 0.07 }),
    box([0.62, 5.5, 0], [0.55, 4.35, 0.12], { sword: 1 }, { rr: 0.03, k: 0.16, q: [0, 0, 1.0] }),
    box([0.16, 10.3, 0], [0.6, 1.0, 0.17], { sword: 1 }, { rr: 0.04, k: 0.12, q: [0, 0, 27], taper: 0.5 }),
    box([-0.55, 9.6, 0], [0.42, 0.9, 0.2], { sword: 1 }, { rr: 0.05, k: 0.12, q: [0, 0, -8], taper: 0.3 }),
    // the guard is just where he stopped cutting
    box([0.1, 1.15, 0], [1.22, 0.34, 0.4], { sword: 1 }, { rr: 0.09, k: 0.1, q: [0, 0, 4], taper: 0.12 }),
    cone([0, 1.2, 0], [0, -1.95, 0], 0.33, 0.27, { sword: 1 }, { k: 0.12 }),
    box([0, -2.15, 0], [0.42, 0.34, 0.42], { sword: 1 }, { rr: 0.14, k: 0.1, q: [0, 20, 6] }),
    { t: 'box', op: 's', c: [-1.12, 7.5, 0], b: [0.3, 0.46, 0.6], rr: 0.05, q: [0, 0, 32], k: 0.05 },
    { t: 'box', op: 's', c: [1.3, 4.2, 0], b: [0.26, 0.3, 0.6], rr: 0.05, q: [0, 0, 48], k: 0.05 },
    { t: 'box', op: 's', c: [1.3, 6.4, 0], b: [0.2, 0.2, 0.6], rr: 0.04, q: [0, 0, 30], k: 0.05 },
    { t: 'box', op: 's', c: [1.3, 8.4, 0], b: [0.26, 0.3, 0.6], rr: 0.05, q: [0, 0, 40], k: 0.05 },
  ],
  style: { kind: 'rock', reach: 0.34, soft: 0.2, spacing: 2.2, plate: 0.15, layer: 0.55, groove: 0.05, big: 0.05, mid: 0.05, small: 0.028, shelf: 0.03, fine: [{ c: [0, -0.4, 0], r: 1.7, a: 0.35, s: 1.4 }], occ: 0.6 },
  box: [-1.8, -2.8, -0.9, 1.8, 12.0, 0.9],
};
