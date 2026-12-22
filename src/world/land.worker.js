// Raises the mountains round the valley: folded ridges first, then half a million drops of rain cut the gullies.
import { noise3 } from '../sdf/sdf.js';
import { SUN } from './sun.js';

const n2 = (x, y, s) => noise3(x, y, s * 17.3 + 0.5) * 1.5;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

function ridged(x, y, oct, s) {
  let sum = 0, amp = 0.55, f = 1, prev = 1;
  for (let o = 0; o < oct; o++) { let v = 1 - Math.abs(n2(x * f, y * f, s + o)); v *= v; sum += v * amp * prev; prev = Math.min(1, v * 1.4); f *= 2.03; amp *= 0.5; }
  return sum;
}
const fbm = (x, y, oct, s) => { let sum = 0, amp = 0.5, f = 1; for (let o = 0; o < oct; o++) { sum += amp * n2(x * f, y * f, s + o); f *= 2.03; amp *= 0.5; } return sum; };

export const axis = (z) => fbm(z / 2600, 3.1, 2, 5) * 260 * ss(200, 1800, Math.abs(z));

function raw(x, z) {
  const wx = x + fbm(x / 900, z / 900, 3, 31) * 190, wz = z + fbm(x / 900, z / 900, 3, 47) * 190;
  const across = Math.abs(wx - axis(z)), left = wx < axis(z) ? 1 : 0;
  // the valley walls. The left one stays low enough to let the morning sun in
  const wall = Math.max(0, across - 130), tall = left ? 520 : 900;
  let h = tall * (1 - Math.exp(-Math.pow(wall / (left ? 1500 : 1150), 1.35))) ;
  const fold = ridged(wx / 1500, wz / 1500, 6, 1);
  h *= 0.55 + fold * 1.05;
  h += ss(150, 700, across) * fbm(x / 260, z / 260, 4, 11) * 70;
  // the head of the valley: a great white massif
  const back = ss(-900, -4300, z), peaks = ridged(wx / 2300 + 0.35, wz / 2300 + 0.8, 7, 3);
  const mass = Math.exp(-Math.pow((x + 350) / 3300, 2));
  h += back * (260 + peaks * 2350 * (0.45 + 0.55 * mass));
  // far ranges on the other side and all round
  const r = Math.hypot(x, z);
  h += ss(3200, 7000, r) * ridged(wx / 2700 + 4, wz / 2700, 6, 7) * 1500 * (z > 0 ? 0.85 : 0.6) * (left ? 0.72 : 1);
  h *= ss(100, 420, Math.max(across - 20, back * 600, ss(2500, 5000, z) * 700));
  return h;
}

onmessage = ({ data: { n, size } }) => {
  const H = new Float32Array(n * n), cell = size / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = raw((i + 0.5 - n / 2) * cell, (j + 0.5 - n / 2) * cell);
  postMessage({ p: 0.35 });

  // rain
  let s = 4242;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const drops = n * n * 0.42;
  for (let d = 0; d < drops; d++) {
    let x = rnd() * (n - 3) + 1, y = rnd() * (n - 3) + 1, dx = 0, dy = 0, v = 1, w = 1, c = 0;
    if (H[(y | 0) * n + (x | 0)] < 25) continue;
    for (let t = 0; t < 42; t++) {
      const xi = x | 0, yi = y | 0, fx = x - xi, fy = y - yi, q = yi * n + xi;
      const a = H[q], b = H[q + 1], e = H[q + n], f = H[q + n + 1];
      const gx = (b - a) * (1 - fy) + (f - e) * fy, gy = (e - a) * (1 - fx) + (f - b) * fx, h = a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + e * (1 - fx) * fy + f * fx * fy;
      dx = dx * 0.08 - gx * 0.92; dy = dy * 0.08 - gy * 0.92;
      const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const X = x + dx, Y = y + dy;
      if (X < 1 || Y < 1 || X >= n - 2 || Y >= n - 2) break;
      const Xi = X | 0, Yi = Y | 0, Fx = X - Xi, Fy = Y - Yi, Q = Yi * n + Xi;
      const h2 = H[Q] * (1 - Fx) * (1 - Fy) + H[Q + 1] * Fx * (1 - Fy) + H[Q + n] * (1 - Fx) * Fy + H[Q + n + 1] * Fx * Fy, dh = h2 - h;
      const cap = Math.max(-dh, 0.3) * v * w * 0.55;
      if (c > cap || dh > 0) {
        const dep = dh > 0 ? Math.min(dh, c) : (c - cap) * 0.12;
        c -= dep;
        H[q] += dep * (1 - fx) * (1 - fy); H[q + 1] += dep * fx * (1 - fy); H[q + n] += dep * (1 - fx) * fy; H[q + n + 1] += dep * fx * fy;
      } else {
        const er = Math.min((cap - c) * 0.32, -dh);
        c += er;
        H[q] -= er * (1 - fx) * (1 - fy); H[q + 1] -= er * fx * (1 - fy); H[q + n] -= er * (1 - fx) * fy; H[q + n + 1] -= er * fx * fy;
      }
      v = Math.sqrt(Math.max(v * v - dh * 0.06, 0.05)); v = Math.min(v, 4); w *= 0.965;
      x = X; y = Y;
    }
  }
  postMessage({ p: 0.7 });

  // where the sun reaches, and how much sky each place sees
  const info = new Uint8Array(n * n * 4), sl = Math.hypot(SUN[0], SUN[2]), sx = SUN[0] / sl, sz = SUN[2] / sl, tan = SUN[1] / sl;
  const at = (x, y) => H[Math.min(n - 1, Math.max(0, y | 0)) * n + Math.min(n - 1, Math.max(0, x | 0))];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const q = j * n + i, h = H[q];
    let vis = 1;
    for (let t = 2, k = 0; k < 30; k++, t += 1 + t * 0.12) {
      const over = at(i + sx * t, j + sz * t) - (h + tan * t * cell);
      vis = Math.min(vis, 0.5 - over / (t * cell * 0.035));
      if (vis <= 0) break;
    }
    let sky = 0;
    for (let a = 0; a < 6; a++) { const ca = Math.cos(a * 1.0472), sa = Math.sin(a * 1.0472); let m = 0; for (const t of [2, 5, 11, 22]) m = Math.max(m, (at(i + ca * t, j + sa * t) - h) / (t * cell)); sky += 1 - m / Math.sqrt(1 + m * m); }
    const gx = (at(i + 1, j) - at(i - 1, j)) / (2 * cell), gz = (at(i, j + 1) - at(i, j - 1)) / (2 * cell), l = 1 / Math.sqrt(1 + gx * gx + gz * gz);
    info[q * 4] = Math.round((-gx * l * 0.5 + 0.5) * 255); info[q * 4 + 1] = Math.round((-gz * l * 0.5 + 0.5) * 255);
    info[q * 4 + 2] = Math.round(Math.min(1, Math.max(0, vis)) * 255); info[q * 4 + 3] = Math.round((sky / 6) * 255);
  }
  postMessage({ H, info }, [H.buffer, info.buffer]);
};
