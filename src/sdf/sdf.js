// Sculpting with distance fields. A shape is a list of simple solids melted into each other; everything solid in this world
// (the giant, its sword, the warrior, the ruins, the loose rock) is sculpted this way and turned into a mesh at load.
//
// A solid is a plain object:
//   { t: 'ell', c, r, q? }                 ellipsoid, half sizes r
//   { t: 'box', c, b, rr, q? }             box with rounded edges, half sizes b
//   { t: 'cone', a, b, ra, rb, f? }        limb from a to b, radii ra and rb, f = [x, z] squash in its own frame
//   { t: 'spire', c, h, r, tip, q?, n? }   n-sided spike standing on c, height h
//   { t: 'tub', c, r, h, rr?, q? }         upright cylinder, half height h, rounded rim rr
//   { t: 'ring', c, R, b, f?, rr?, q? }     band round y: middle radius R, half sizes b = [through, up], f = [x, z] stretch
//   op: 'u' (melt in, default) or 's' (carve out), k: how soft the seam is, w: { bone: share }, m: material number

const T = { ell: 0, box: 1, cone: 2, spire: 3, tub: 4, ring: 5 };

/** Rotation from Euler angles in degrees (x, then y, then z), as rows of the inverse. */
export function rows(e = [0, 0, 0]) {
  const [x, y, z] = e.map((v) => (v * Math.PI) / 180);
  const cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z);
  // R = Rz * Ry * Rx, returned transposed (world to local)
  return [
    cz * cy, sz * cy, -sy,
    cz * sy * sx - sz * cx, sz * sy * sx + cz * cx, cy * sx,
    cz * sy * cx + sz * sx, sz * sy * cx - cz * sx, cy * cx,
  ];
}

const STRIDE = 24;

/** Packs the solids into flat arrays. bones: names in skeleton order. */
export function compile(solids, bones) {
  const n = solids.length, f = new Float64Array(n * STRIDE), type = new Uint8Array(n), carve = new Uint8Array(n), mat = new Uint8Array(n);
  const wIdx = new Int16Array(n * 3).fill(-1), wVal = new Float32Array(n * 3);
  solids.forEach((s, i) => {
    const o = i * STRIDE;
    type[i] = T[s.t];
    carve[i] = s.op === 's' ? 1 : 0;
    mat[i] = s.m ?? 0;
    f[o] = s.k ?? 0.3;
    let c, R, rad;
    if (s.t === 'cone') {
      // local frame: y runs from a to b
      const d = [s.b[0] - s.a[0], s.b[1] - s.a[1], s.b[2] - s.a[2]], L = Math.hypot(...d) || 1e-6, y = d.map((v) => v / L);
      let ref = s.up ?? (Math.abs(y[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]);
      const dot = ref[0] * y[0] + ref[1] * y[1] + ref[2] * y[2];
      let z = ref.map((v, k) => v - y[k] * dot);
      const zl = Math.hypot(...z); z = z.map((v) => v / zl);
      const x = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]];
      R = [...x, ...y, ...z];
      c = s.a;
      f[o + 13] = L; f[o + 14] = s.ra; f[o + 15] = s.rb;
      f[o + 16] = 1 / (s.f?.[0] ?? 1); f[o + 17] = 1 / (s.f?.[1] ?? 1);
      const b = (s.ra - s.rb) / L; f[o + 18] = b; f[o + 19] = Math.sqrt(Math.max(1 - b * b, 1e-6));
      f[o + 20] = Math.min(1, s.f?.[0] ?? 1, s.f?.[1] ?? 1);
      const mx = Math.max(1, s.f?.[0] ?? 1, s.f?.[1] ?? 1), mr = Math.max(s.ra, s.rb) * mx;
      f[o + 21] = s.a[0] + d[0] / 2; f[o + 22] = s.a[1] + d[1] / 2; f[o + 23] = s.a[2] + d[2] / 2;
      rad = L / 2 + mr;
    } else {
      R = rows(s.q);
      c = s.c;
      if (s.t === 'ell') { f[o + 13] = s.r[0]; f[o + 14] = s.r[1]; f[o + 15] = s.r[2]; rad = Math.max(...s.r); }
      if (s.t === 'box') { const rr = s.rr ?? 0.1; f[o + 13] = s.b[0] - rr; f[o + 14] = s.b[1] - rr; f[o + 15] = s.b[2] - rr; f[o + 16] = rr; f[o + 17] = s.taper ?? 0; f[o + 18] = s.b[1]; rad = Math.hypot(...s.b); }
      if (s.t === 'tub') { const rr = s.rr ?? 0.03; f[o + 13] = s.r - rr; f[o + 14] = s.h - rr; f[o + 15] = rr; rad = Math.hypot(s.r, s.h); }
      if (s.t === 'ring') { const rr = s.rr ?? 0.004, fx = s.f?.[0] ?? 1, fz = s.f?.[1] ?? 1; f[o + 13] = s.R; f[o + 14] = s.b[0] - rr; f[o + 15] = s.b[1] - rr; f[o + 16] = 1 / fx; f[o + 17] = 1 / fz; f[o + 18] = rr; f[o + 19] = Math.min(fx, fz, 1); rad = (s.R + s.b[0]) * Math.max(fx, fz) + s.b[1]; }
      if (s.t === 'spire') { f[o + 13] = s.h; f[o + 14] = s.r; f[o + 15] = s.tip ?? 0.1; f[o + 16] = s.n ?? 5; f[o + 17] = s.flat ?? 1; rad = s.h + s.r * 1.5; }
      f[o + 21] = c[0]; f[o + 22] = c[1]; f[o + 23] = c[2];
    }
    f[o + 1] = c[0]; f[o + 2] = c[1]; f[o + 3] = c[2];
    for (let k = 0; k < 9; k++) f[o + 4 + k] = R[k];
    f[o + 20] = s.t === 'cone' ? f[o + 20] : rad;
    solids[i].rad = rad;
    let j = 0;
    for (const [b, w] of Object.entries(s.w ?? {})) if (j < 3) { const id = bones.indexOf(b); if (id < 0) throw new Error('no bone ' + b); wIdx[i * 3 + j] = id; wVal[i * 3 + j++] = w; }
  });
  const rads = Float64Array.from(solids, (s) => s.rad);
  return { n, f, type, carve, mat, wIdx, wVal, rads, nb: bones.length };
}

/** Distance to solid i. */
export function dist1(S, i, X, Y, Z) {
  const f = S.f, o = i * STRIDE;
  const dx = X - f[o + 1], dy = Y - f[o + 2], dz = Z - f[o + 3];
  let x = f[o + 4] * dx + f[o + 5] * dy + f[o + 6] * dz;
  let y = f[o + 7] * dx + f[o + 8] * dy + f[o + 9] * dz;
  let z = f[o + 10] * dx + f[o + 11] * dy + f[o + 12] * dz;
  switch (S.type[i]) {
    case 0: {
      const a = f[o + 13], b = f[o + 14], c = f[o + 15];
      const u = x / a, v = y / b, w = z / c, k0 = Math.sqrt(u * u + v * v + w * w);
      const uu = u / a, vv = v / b, ww = w / c, k1 = Math.sqrt(uu * uu + vv * vv + ww * ww);
      return k1 < 1e-9 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1;
    }
    case 1: {
      const tp = f[o + 17];
      if (tp !== 0) { const g = 1 / (1 - tp * Math.min(1, Math.max(-1, y / f[o + 18]))); x *= g; z *= g; }
      const qx = Math.abs(x) - f[o + 13], qy = Math.abs(y) - f[o + 14], qz = Math.abs(z) - f[o + 15];
      const ax = qx > 0 ? qx : 0, ay = qy > 0 ? qy : 0, az = qz > 0 ? qz : 0;
      return Math.sqrt(ax * ax + ay * ay + az * az) + Math.min(Math.max(qx, qy, qz), 0) - f[o + 16];
    }
    case 2: {
      x *= f[o + 16]; z *= f[o + 17];
      const L = f[o + 13], ra = f[o + 14], rb = f[o + 15], b = f[o + 18], a = f[o + 19];
      const q = Math.sqrt(x * x + z * z), k = -b * q + a * y;
      let d;
      if (k < 0) d = Math.sqrt(q * q + y * y) - ra;
      else if (k > a * L) d = Math.sqrt(q * q + (y - L) * (y - L)) - rb;
      else d = q * a + y * b - ra;
      return d * f[o + 20];
    }
    case 4: {
      const qx = Math.sqrt(x * x + z * z) - f[o + 13], qy = Math.abs(y) - f[o + 14], ax = qx > 0 ? qx : 0, ay = qy > 0 ? qy : 0;
      return Math.sqrt(ax * ax + ay * ay) + Math.min(Math.max(qx, qy), 0) - f[o + 15];
    }
    case 5: {
      const ux = x * f[o + 16], uz = z * f[o + 17], q = Math.sqrt(ux * ux + uz * uz), g = q > 1e-6 ? Math.sqrt((ux * f[o + 16]) ** 2 + (uz * f[o + 17]) ** 2) / q : 1;
      const qx = Math.abs(q - f[o + 13]) / Math.max(g, 0.2) - f[o + 14], qy = Math.abs(y) - f[o + 15], ax = qx > 0 ? qx : 0, ay = qy > 0 ? qy : 0;
      return Math.sqrt(ax * ax + ay * ay) + Math.min(Math.max(qx, qy), 0) - f[o + 18];
    }
    default: {
      const h = f[o + 13], r = f[o + 14], tip = f[o + 15], n = f[o + 16];
      x *= f[o + 17];
      const u = Math.min(1, Math.max(0, y / h)), s = 1 + (tip - 1) * u;
      const an = Math.atan2(z, x), sec = (Math.PI * 2) / n, m = an - sec * Math.round(an / sec), l = Math.sqrt(x * x + z * z);
      const side = l * Math.cos(m) - r * s, cap = Math.max(y - h, -y);
      return Math.max(side * 0.93, cap);
    }
  }
}

const out = { d: 0, id: 0 };
/** Distance to the whole shape, melting only the solids in list (count n). out.id is the solid nearest the surface. */
export function dist(S, list, n, X, Y, Z) {
  let d = 1e3, id = -1, near = 1e3;
  const f = S.f;
  for (let j = 0; j < n; j++) {
    const i = list[j], k = f[i * STRIDE], e = dist1(S, i, X, Y, Z);
    if (S.carve[i]) {
      const h = Math.max(k - Math.abs(-d - e), 0) / k;   // smooth max(d, -e)
      d = Math.max(d, -e) + h * h * k * 0.25;
    } else {
      if (e < near) { near = e; id = i; }
      if (d > 900) { d = e; continue; }
      const h = Math.max(k - Math.abs(d - e), 0) / k;
      d = Math.min(d, e) - h * h * k * 0.25;
    }
  }
  out.d = d; out.id = id;
  return d;
}
export const last = out;

/** Solids that can matter within `band` of a ball. */
export function cull(S, x, y, z, r, band, list) {
  let n = 0;
  for (let i = 0; i < S.n; i++) {
    const o = i * STRIDE, dx = x - S.f[o + 21], dy = y - S.f[o + 22], dz = z - S.f[o + 23], m = S.rads[i] + r + band + S.f[o];
    if (dx * dx + dy * dy + dz * dz < m * m) list[n++] = i;
  }
  return n;
}

/** The same for flat and squashed solids, whose distance runs short: asked at the middle of the ball, it can fall by little more than r inside it. */
export function cullNear(S, x, y, z, r, band, list) { let n = 0; for (let i = 0; i < S.n; i++) if (dist1(S, i, x, y, z) < r * 1.5 + band) list[n++] = i; return n; }

/** How much each bone holds this point: solids share it by how near they are. Fills acc (length nb). */
export function weigh(S, list, n, X, Y, Z, soft, acc) {
  acc.fill(0);
  let lo = 1e9;
  for (let j = 0; j < n; j++) { const i = list[j]; if (S.carve[i] || S.wIdx[i * 3] < 0) continue; const e = dist1(S, i, X, Y, Z); if (e < lo) lo = e; }
  let sum = 0;
  for (let j = 0; j < n; j++) {
    const i = list[j];
    if (S.carve[i] || S.wIdx[i * 3] < 0) continue;
    const g = Math.exp(-(dist1(S, i, X, Y, Z) - lo) / soft);
    if (g < 0.004) continue;
    for (let q = 0; q < 3; q++) { const b = S.wIdx[i * 3 + q]; if (b >= 0) { const w = g * S.wVal[i * 3 + q]; acc[b] += w; sum += w; } }
  }
  if (sum > 0) for (let b = 0; b < acc.length; b++) acc[b] /= sum;
}

// ---------------------------------------------------------------- noise
const P = new Uint8Array(512);
{
  let s = 90210;
  const a = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  for (let i = 0; i < 512; i++) P[i] = a[i & 255];
}
const G = [1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1, 0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1];
const gd = (h, x, y, z) => { const g = (h % 12) * 3; return G[g] * x + G[g + 1] * y + G[g + 2] * z; };
/** Gradient noise, about -0.7..0.7 */
export function noise3(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  x -= X; y -= Y; z -= Z;
  const xi = X & 255, yi = Y & 255, zi = Z & 255;
  const u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10), w = z * z * z * (z * (z * 6 - 15) + 10);
  const A = P[xi] + yi, AA = P[A] + zi, AB = P[A + 1] + zi, B = P[xi + 1] + yi, BA = P[B] + zi, BB = P[B + 1] + zi;
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(gd(P[AA], x, y, z), gd(P[BA], x - 1, y, z), u), l(gd(P[AB], x, y - 1, z), gd(P[BB], x - 1, y - 1, z), u), v),
    l(l(gd(P[AA + 1], x, y, z - 1), gd(P[BA + 1], x - 1, y, z - 1), u), l(gd(P[AB + 1], x, y - 1, z - 1), gd(P[BB + 1], x - 1, y - 1, z - 1), u), v), w);
}
export const hash = (a, b = 0, c = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

/** Broken faces: space falls into cells, and each cell is cut by its own tilted plane. About -0.5..0.5 */
export function facets(x, y, z, seed) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  let best = 9, bx = 0, by = 0, bz = 0, bi = 0, bj = 0, bk = 0;
  for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const a = X + i, b = Y + j, c = Z + k;
    const dx = a + hash(a, b, c + seed) - x, dy = b + hash(a + 57, b, c + seed) - y, dz = c + hash(a, b + 91, c + seed) - z;
    const d = dx * dx + dy * dy + dz * dz;
    if (d < best) { best = d; bx = dx; by = dy; bz = dz; bi = a; bj = b; bk = c; }
  }
  const nx = hash(bi, bj + 7, bk + seed) - 0.5, ny = hash(bi + 13, bj, bk + seed) - 0.5, nz = hash(bi, bj, bk + 29 + seed) - 0.5;
  return (bx * nx + by * ny + bz * nz) * 1.3 + (hash(bi + 3, bj + 5, bk + seed) - 0.5) * 0.55;
}
export const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
