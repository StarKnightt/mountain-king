// The skin of stone: one tiling square, made on the GPU at load. xy = slope, z = height, w = slow variation.
import * as THREE from 'three/webgpu';
import { wgslFn, screenCoordinate, texture, uniform } from 'three/tsl';
import { makePass, runPass, makeTarget } from './gpu.js';

const lib = wgslFn(/* wgsl */`
fn rh(c: vec2f, per: f32) -> vec3f {
  let w = c - floor(c / per) * per;
  var q = fract(vec3f(w.xyx) * vec3f(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xxy + q.yzz) * q.zyx);
}
fn rv(uv: vec2f, per: f32) -> f32 {
  let p = uv * per; let i = floor(p); let f = fract(p);
  let u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(rh(i, per).x, rh(i + vec2f(1.0, 0.0), per).x, u.x), mix(rh(i + vec2f(0.0, 1.0), per).x, rh(i + vec2f(1.0, 1.0), per).x, u.x), u.y);
}
fn rfbm(uv: vec2f, per: f32, oct: i32) -> f32 {
  var s = 0.0; var a = 0.5; var p = per;
  for (var i = 0; i < oct; i++) { s += a * rv(uv + f32(i) * 0.137, p); p *= 2.0; a *= 0.5; }
  return s;
}
// broken faces: cells with their own tilt. x = height, y = distance to the edge of the cell
fn rcell(uv: vec2f, per: f32) -> vec2f {
  let p = uv * per; let i = floor(p); let f = p - i;
  var d1 = 9.0; var best = vec2f(0.0); var bi = vec2f(0.0);
  for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) {
    let c = vec2f(f32(x), f32(y)); let r = c + rh(i + c, per).xy * 0.86 - f; let d = dot(r, r);
    if (d < d1) { d1 = d; best = r; bi = i + c; }
  } }
  var e = 9.0;
  for (var y = -2; y <= 2; y++) { for (var x = -2; x <= 2; x++) {
    let c = vec2f(f32(x), f32(y)); let r = c + rh(i + c, per).xy * 0.86 - f;
    let dd = r - best;
    if (dot(dd, dd) > 1e-5) { e = min(e, dot(0.5 * (best + r), normalize(dd))); }
  } }
  let h = rh(bi + 17.0, per);
  return vec2f(dot(best, h.xy - 0.5) * 1.1 + (h.z - 0.5) * 0.5, e);
}
`);
const height = wgslFn(/* wgsl */`
fn rockHeight(p: vec2f, size: f32) -> vec4f {
  let uv = p / size;
  let sway = vec2f(rfbm(uv, 6.0, 4), rfbm(uv + 0.4, 6.0, 4)) - 0.47;
  let q = uv + sway * 0.05;
  let a = rcell(q, 5.0);
  let b = rcell(q + 0.21, 13.0);
  let c = rcell(q + 0.57, 34.0);
  let f = rfbm(uv, 16.0, 6);
  let g = rfbm(uv + 0.3, 64.0, 4);
  // thin bedding lines
  let bed = rv(vec2f(q.x * 0.25, q.y + sway.y * 0.06), 40.0) * 0.6 + rv(vec2f(q.x * 0.25, q.y + sway.y * 0.05) + 0.5, 92.0) * 0.4;
  let mask = smoothstep(0.35, 0.65, rfbm(uv + 0.8, 5.0, 3));
  var h = a.x * 0.55 + b.x * 0.34 * mix(0.5, 1.0, mask) + c.x * 0.13 + (f - 0.5) * 0.55 + (g - 0.5) * 0.24 + (bed - 0.5) * 0.30 * (1.0 - mask * 0.7);
  h -= 0.20 * (1.0 - smoothstep(0.0, 0.05, a.y)) * smoothstep(0.42, 0.55, rfbm(uv + 0.11, 7.0, 3));
  h -= 0.11 * (1.0 - smoothstep(0.0, 0.09, b.y)) * mask;
  // pits
  h -= 0.13 * smoothstep(0.66, 0.80, rfbm(uv + 0.63, 48.0, 3));
  return vec4f(h * 0.5 + 0.5, rfbm(uv + 0.9, 4.0, 5), a.y, 1.0);
}
`, [lib]);
const slope = wgslFn(/* wgsl */`
fn rockSlope(p: vec2f, size: f32, src: texture_2d<f32>, k: f32) -> vec4f {
  let i = vec2i(p); let m = i32(size) - 1;
  let l = textureLoad(src, vec2i((i.x - 1) & m, i.y), 0).x; let r = textureLoad(src, vec2i((i.x + 1) & m, i.y), 0).x;
  let d = textureLoad(src, vec2i(i.x, (i.y - 1) & m), 0).x; let u = textureLoad(src, vec2i(i.x, (i.y + 1) & m), 0).x;
  let c = textureLoad(src, i, 0);
  return vec4f(clamp(vec2f(l - r, d - u) * k, vec2f(-1.0), vec2f(1.0)) * 0.5 + 0.5, c.x, c.y);
}
`);

export function makeRockTexture(renderer, size = 1024) {
  const h = makeTarget(size, size, { wrap: THREE.RepeatWrapping, filter: THREE.NearestFilter });
  runPass(renderer, makePass(height({ p: screenCoordinate.xy, size: uniform(size) })), h);
  const out = makeTarget(size, size, { wrap: THREE.RepeatWrapping, mips: true, aniso: 8, type: THREE.UnsignedByteType });
  runPass(renderer, makePass(slope({ p: screenCoordinate.xy, size: uniform(size), src: texture(h.texture), k: uniform(9) })), out);
  renderer.setRenderTarget(null);
  return out.texture;
}
