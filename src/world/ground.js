// The shape of the ground where the fight happens, as plain functions, so feet, grass, water and stones all agree on it.
import { noise3 } from '../sdf/sdf.js';
import { smoothstep as ss, lerp } from '../lib/core.js';

const n2 = (x, y, s) => noise3(x, y, s * 17.3 + 0.5) * 1.5;
const fbm = (x, y, oct, s) => { let sum = 0, amp = 0.5, f = 1; for (let o = 0; o < oct; o++) { sum += amp * n2(x * f, y * f, s + o); f *= 2.03; amp *= 0.5; } return sum; };

export const ARENA = 46;               // metres from the middle to where the fight ends
export const WATER = -0.34;            // level of the river
/** The river's middle line. */
export const riverX = (z) => 29 + 5.5 * Math.sin(z * 0.034 + 0.9) + 2.4 * Math.sin(z * 0.083 + 2.1) + Math.max(0, Math.abs(z) - 60) * 0.16;
export function riverDist(x, z) {
  // distance across the flow, corrected for the slant of the line
  const s = (riverX(z + 0.5) - riverX(z - 0.5));
  return Math.abs(x - riverX(z)) / Math.sqrt(1 + s * s);
}
const half = (z) => 4.6 + 1.3 * Math.sin(z * 0.11 + 1.7) + 0.7 * Math.sin(z * 0.27);

/** Metres above the middle of the arena. */
export function nearHeight(x, z) {
  const d = riverDist(x, z) - half(z);                      // below 0 in the bed
  const r = Math.hypot(x, z);
  let h = fbm(x / 34, z / 34, 3, 61) * 0.75 + fbm(x / 7.5, z / 7.5, 2, 71) * 0.13;
  h = h * 0.8 + 0.12;
  h += ss(50, 150, r) * (fbm(x / 60, z / 60, 3, 83) * 5 + 2.2);
  const bank = ss(-1.2, 3.4, d);
  const bed = -0.82 + 0.34 * ss(-3.4, 0.4, d) + fbm(x / 3.1, z / 3.1, 3, 91) * 0.42;
  return lerp(bed, h, bank);
}
/** 1 where grass wants to grow, 0 in the river and on its stones. */
export function growth(x, z) {
  const d = riverDist(x, z) - half(z) + fbm(x / 2.3, z / 2.3, 2, 33) * 1.6;
  const bare = ss(0.30, 0.52, fbm(x / 11, z / 11, 3, 40) + 0.12 * n2(x / 1.1, z / 1.1, 44));   // worn places
  return ss(0.6, 2.6, d) * (1 - bare * 0.85);
}
export { fbm, n2 };
