// The light of this one morning. The sun does not move, so its numbers are compiled straight into the shaders.
import * as THREE from 'three/webgpu';
import { wgslFn } from 'three/tsl';
import { SUN } from './sun.js';

export { SUN };
export const SUN_V = new THREE.Vector3(...SUN);

export const ENV = {
  sunCol: [6.3, 5.15, 3.75],       // light that arrives, warm
  zenith: [0.052, 0.17, 0.46],
  mid: [0.17, 0.43, 0.83],
  horizon: [0.62, 0.80, 0.98],
  glow: [1.0, 0.86, 0.66],
};
const v3 = (a) => `vec3f(${a.map((x) => Number(x).toFixed(6)).join(', ')})`;

export const skyLib = wgslFn(/* wgsl */`
fn skyAnchor() -> f32 { return 0.0; }
const SUN = ${v3(SUN)};
const SUNCOL = ${v3(ENV.sunCol)};
const ZEN = ${v3(ENV.zenith)};
const MIDS = ${v3(ENV.mid)};
const HOR = ${v3(ENV.horizon)};
const GLOW = ${v3(ENV.glow)};
// Clean mountain air: deep blue overhead, pale and bright low down, warm on the side of the sun.
fn atmos(d: vec3f) -> vec3f {
  let h = clamp(d.y, 0.0, 1.0);
  let mu = max(dot(d, SUN), 0.0);
  let side = clamp(dot(normalize(d.xz + vec2f(1e-5, 0.0)), normalize(SUN.xz)) * 0.5 + 0.5, 0.0, 1.0);
  var col = mix(ZEN, MIDS, pow(1.0 - h, 2.8));
  let low = mix(HOR * vec3f(0.88, 0.95, 1.0), HOR * vec3f(1.30, 1.12, 0.94), side * side);
  col = mix(col, low, pow(1.0 - h, 8.0) * 0.9);
  col += GLOW * (pow(mu, 4.0) * 0.07 + pow(mu, 24.0) * 0.2 + pow(mu, 180.0) * 0.7);
  return col;
}
fn domeUV(d: vec3f) -> vec2f {
  let az = atan2(d.x, -d.z) / 6.28318530718 + 0.5;
  let el = asin(clamp(d.y, 0.0, 1.0));
  return vec2f(az, sqrt(el / 1.57079632679));
}
fn aerial(col: vec3f, cam: vec3f, wp: vec3f) -> vec3f {
  let v = wp - cam;
  let dist = length(v);
  let d = v / max(dist, 1e-3);
  // thin high air, plus a little morning moisture that lies low in the valley far off
  let thin = max(dist - 70.0, 0.0) * 0.000085;
  let low = exp(-max(wp.y - 4.0, 0.0) / 95.0) * smoothstep(140.0, 1500.0, dist) * 0.42;
  let T = exp(-(thin + low) * vec3f(0.72, 1.0, 1.42));
  let haze = atmos(normalize(vec3f(d.x, max(d.y, 0.0) * 0.4 + 0.02, d.z)));
  return col * T + haze * (1.0 - T) * 0.86;
}
`);
