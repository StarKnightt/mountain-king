// Cloth, leather, iron and skin, told apart by the number each part was sculpted with. Wear follows the shape: edges are
// rubbed bright, hollows keep the dirt.
import * as THREE from 'three/webgpu';
import { attribute, varying, vec3, vec4, float, Fn, wgslFn, texture, sampler, normalize, transformNormalToView, uniform, smoothstep, positionWorld, mix } from 'three/tsl';
import { ThinMaterial } from '../lib/shading.js';
import { UP, inHead, Y0, Z0, PLATE, SLIT, CUT } from './body.js';

const f3 = (v) => `vec3f(${v.map((x) => x.toFixed(5)).join(', ')})`;
/** His sign, drawn by code: eight points, four long and four short, the one that points at the ground longest of all. */
export const starLib = wgslFn(/* wgsl */`
fn starShape(q: vec2f, r: f32) -> f32 {
  // 1 inside, falling to 0 outside; q in the plane of the star, r the length of a long point
  let e = 0.78539816; let a = atan2(q.x, q.y); let k = round(a / e); let b = a - k * e; let l = length(q) / r;
  let t = l * cos(b); let w = abs(l * sin(b)); let odd = abs(k) % 2.0; let down = step(3.5, abs(k));
  let L = mix(1.0, 0.56, odd) + down * 0.42; let half1 = 0.200 * (1.0 - t / L);
  return smoothstep(-0.035, 0.035, half1 - w) * step(t, L);
}
`);
const tri = wgslFn(/* wgsl */`
fn hTri(p: vec3f, n: vec3f, tex: texture_2d<f32>, s: sampler, scale: f32) -> vec4f {
  var w = pow(abs(n), vec3f(4.0)); w /= (w.x + w.y + w.z); let q = p / scale;
  return textureSample(tex, s, q.zy) * w.x + textureSample(tex, s, q.xz + 0.37) * w.y + textureSample(tex, s, q.xy + 0.71) * w.z;
}
fn hh3(p: vec3f) -> vec4f { let q = vec4f(dot(p, vec3f(127.1, 311.7, 74.7)), dot(p, vec3f(269.5, 183.3, 246.1)), dot(p, vec3f(113.5, 271.9, 124.6)), dot(p, vec3f(41.3, 97.1, 331.7))); return fract(sin(q) * 43758.5453); }
fn weave(p: vec3f, n: vec3f, f: f32) -> vec3f { // threads over and under; bends the normal. fades before it can shimmer
  let a = p.x + p.z * 0.6; let b = p.y;
  let u = a * f; let v = b * f; let k = sin(u * 6.2831) * sin(v * 6.2831);
  let e = clamp(1.0 - (fwidth(u) + fwidth(v)) * 2.6, 0.0, 1.0);
  return vec3f(cos(u * 6.2831) * sin(v * 6.2831), sin(u * 6.2831) * cos(v * 6.2831), k) * e;
}
// blows it has taken: shallow bowls, here and there. xyz bends the normal, w is how deep
fn dents(p: vec3f, cell: f32) -> vec4f {
  let g = floor(p / cell - 0.5); var o = vec4f(0.0);
  for (var i = 0; i < 8; i++) { let c = g + vec3f(f32(i & 1), f32((i >> 1) & 1), f32(i >> 2)); let h = hh3(c); if (h.w < 0.52) { continue; }
    let d = p - (c + 0.2 + h.xyz * 0.6) * cell; let r = cell * (0.16 + 0.26 * fract(h.w * 17.0)); let l = length(d) / r; if (l < 1.0) { let k = (1.0 - l * l); o += vec4f(d / r * k * 1.5, k * k); } }
  return o;
}
// fine lines drawn by grit and by other steel, in a few directions. each layer only in places
fn scratches(p: vec3f, n: vec3f, tex: texture_2d<f32>, s: sampler) -> f32 {
  let a = abs(n); var q = p.xy; if (a.x > a.y && a.x > a.z) { q = p.zy; } else if (a.y > a.z) { q = p.xz; }
  var o = 0.0; var dir = vec2f(0.94, 0.34);
  for (var i = 0; i < 4; i++) { let f = f32(i); let u = dot(q, dir); let v = dot(q, vec2f(-dir.y, dir.x));
    let t = textureSample(tex, s, vec2f(u * (1.6 + f), v * (34.0 + 9.0 * f)) + f * 0.29).b; let where1 = textureSample(tex, s, q * (2.1 + f * 0.7) + f * 0.41).g; let e = clamp(1.0 - fwidth(v) * 900.0, 0.0, 1.0);
    o = max(o, smoothstep(0.70, 0.82, t) * smoothstep(0.42, 0.62, where1) * e); dir = vec2f(dir.x * -0.36 - dir.y * 0.93, dir.x * 0.93 - dir.y * 0.36); }
  return o;
}
// a row of stitches: d metres off the seam, along metres along it
fn stitch(d: f32, along: f32) -> vec2f { let k = abs(fract(along / 0.0072) - 0.5) * 2.0; let e = clamp(1.0 - fwidth(along) * 260.0, 0.0, 1.0); return vec2f(smoothstep(0.0013, 0.0006, abs(d)) * smoothstep(0.78, 0.60, k), smoothstep(0.0042, 0.0008, abs(d))) * e; }
fn seams(p0: vec3f, m: i32) -> vec2f {
  // where the leather is sewn, in the body as it was sculpted
  let p = p0 - vec3f(0.0, ${UP}, 0.0); let ax = abs(p.x); var o = vec2f(0.0);
  if (m == 2) {
    if (p.y > 1.07 && p.y < 1.45 && ax < 0.19) { o = max(o, stitch(ax - (0.062 + 0.24 * (p.y - 1.30)), p.y)); o = max(o, stitch(abs(p.y - 1.146) - 0.0165, p.x + p.z)); if (p.y > 1.21) { o = max(o, stitch(p.y - 1.395 + ax * 0.35, p.x - p.z)); o = max(o, stitch(ax - 0.0150, p.y)); } if (p.z < 0.0) { o = max(o, stitch(p.x, p.y)); } }
    if (p.y < 1.00 && p.y > 0.70) { let fl = p.y - 0.752 + ax * 0.10; o = max(o, stitch(fl, p.x * 1.4 - p.z)); o = max(o, stitch(p.x - sign(p.x) * 0.052, p.y) * step(0.05, p.z)); }
    
    if (ax > 0.28 && p.y > 0.95 && p.y < 1.16) { o = max(o, stitch(p.z + 0.046 - (1.165 - p.y) * 0.21, p.y)); }                       // up the outside of the bracer
    if (ax > 0.387 && p.y < 0.93) { o = max(o, stitch(abs(fract((p.z + 0.0002) / 0.0205) - 0.5) * 0.0205 - 0.0098, p.y)); }              // between the bones of the hand
    if (p.x < -0.17 && p.y > 1.34) { o = max(o, stitch(p.y - 1.392 - (p.x + 0.2) * 0.75, p.z)); }
    if (p.y < 0.50 && ax < 0.2) { if (p.z < 0.0) { o = max(o, stitch(ax - 0.118, p.y)); } o = max(o, stitch(p.z - 0.082 - p.y * 0.3, p.x * step(p.y, 0.09))) * step(0.02, p.y); }
  }
  if (m == 9 && ax < 0.17) { o = max(o, stitch(abs(p.y - 1.062) - 0.0145, p.x - p.z * 0.9)); o = max(o, stitch(abs(p.y - 1.000 + p.x * 0.158 + p.z * 0.087) - 0.0125, p.x - p.z * 0.9)); let q = p.y - 1.268 + (p.x - 0.008) * 0.932; if (p.y > 1.10) { o = max(o, stitch(abs(q) * 0.73 - 0.0125, p.x - p.y)); } o = max(o, stitch(abs(p.y - 1.196) - 0.0170, p.x + p.z)); if (p.z > 0.05 && p.y > 1.21) { o = max(o, stitch(ax - 0.0062, p.y)); } }
  return o;
}
`);
const cloth = wgslFn(/* wgsl */`
fn heroCol(p: vec3f, n: vec3f, info: vec4f, a: vec4f, b: vec4f, c: vec4f, k: vec4f) -> vec4f {
  // rgb and roughness; a, b, c are noise at three sizes. info: open, edge, -, material. k: scratches, dent, stitch, sewn line
  let m = i32(info.w + 0.5); var col = vec3f(0.02); var r = 0.9; let occ = info.x;
  let ridge = smoothstep(0.60, 0.92, info.y + (b.g - 0.5) * 0.22); let crease = smoothstep(0.44, 0.16, info.y);
  let dirt = smoothstep(0.62, 0.0, p.y) * (0.4 + 0.6 * a.g); let grime = clamp(crease * 0.9 + (1.0 - smoothstep(0.20, 0.72, occ)) * 0.8, 0.0, 1.0) * (0.55 + 0.45 * b.g);
  if (m == 1) { col = mix(vec3f(0.310, 0.255, 0.188), vec3f(0.250, 0.200, 0.142), b.g * 0.5 + c.g * 0.5); let sk = p.y < 1.03; let along = dot(vec2f(abs(p.x) - 0.180, p.y - 1.4585), vec2f(0.427, -0.904)); let across = dot(vec2f(abs(p.x) - 0.180, p.y - 1.4585), vec2f(0.904, 0.427)); let an = select(atan2(p.z + 0.012 + along * 0.05, across) * 3.0 + (b.g - 0.5) * 0.25, atan2(abs(p.x) - 0.085, p.z - 0.016) * 7.0, sk); let q = abs(fract(an) - 0.5); let q2 = abs(fract(an + 0.13) - 0.5); let e = clamp(1.0 - fwidth(an) * 5.0, 0.0, 1.0); let hue = select(vec3f(0.105, 0.066, 0.042), vec3f(0.190, 0.040, 0.030), abs(fract(floor(an) * 0.5)) > 0.25); col = mix(col, hue, (smoothstep(0.105, 0.070, q) * 0.80 + smoothstep(0.034, 0.016, q2) * 0.55) * e * (0.70 + 0.30 * c.g)); col = mix(col, vec3f(0.215, 0.165, 0.110), smoothstep(0.35, 0.85, c.g * 0.5 + b.b * 0.5) * 0.30); col *= 0.62 + 0.48 * smoothstep(0.15, 0.75, info.y); if (sk) { col = mix(col, vec3f(0.165, 0.112, 0.070), smoothstep(0.86, 0.64, p.y + (c.g - 0.5) * 0.05) * 0.55); } r = 0.95; }
  if (m == 2 || m == 9) {
    let dark = select(vec3f(0.0300, 0.0165, 0.0105), vec3f(0.0220, 0.0120, 0.0080), m == 9); let warm = select(vec3f(0.0640, 0.0350, 0.0215), vec3f(0.0560, 0.0285, 0.0170), m == 9);
    col = mix(dark, warm, clamp(0.32 + a.g * 0.10 + b.r * 0.10 + c.r * 0.40, 0.0, 1.0)) * 1.05; col *= 0.70 + 0.30 * smoothstep(0.28, 0.55, c.b);
    let rub = clamp(ridge * 0.85 + smoothstep(0.58, 0.72, c.b) * 0.16 * occ, 0.0, 1.0); col = mix(col, vec3f(0.150, 0.092, 0.056), rub * (0.45 + 0.4 * c.g)); col = mix(col, vec3f(0.26, 0.17, 0.105), k.x * 0.55);
    r = 0.50 + 0.20 * b.g + 0.12 * rub - 0.05 * c.b; col = mix(col, col * 0.42, k.w * 0.75); col = mix(col, vec3f(0.175, 0.122, 0.074), k.z * 0.85); r = mix(r, 0.9, k.z);
  }
  if (m == 3 || m == 10) {
    col = mix(vec3f(0.112, 0.108, 0.106), vec3f(0.205, 0.196, 0.188), b.r * 0.5 + c.r * 0.5); if (m == 10) { col *= 0.84; }
    let stain = smoothstep(0.50, 0.78, a.b * 0.6 + b.g * 0.4); col = mix(col, vec3f(0.098, 0.080, 0.066), stain * 0.60); col *= 0.66 + 0.60 * c.g; col = mix(col, vec3f(0.066, 0.044, 0.032), smoothstep(0.56, 0.66, c.r * 0.6 + b.g * 0.4) * 0.65); let rust = smoothstep(0.60, 0.74, b.r * 0.55 + a.g * 0.45) * (1.0 - ridge); col = mix(col, vec3f(0.200, 0.092, 0.042), rust * 0.62);
    r = 0.56 + 0.16 * b.g + 0.13 * stain + 0.18 * rust; col = mix(col, vec3f(0.36, 0.345, 0.325), clamp(ridge * 0.70 + k.x * 0.95, 0.0, 1.0)); r = mix(r, 0.34, clamp(ridge * 0.8 + k.x * 0.4, 0.0, 1.0)); col *= 1.0 - 0.24 * k.y; r += 0.07 * k.y;
    col = mix(col, vec3f(0.070, 0.055, 0.042), grime * 0.55); r = mix(r, 0.86, grime * 0.6);
  }
  if (m == 4) { col = mix(vec3f(0.350, 0.017, 0.012), vec3f(0.215, 0.010, 0.009), a.g); col *= 0.84 + 0.22 * smoothstep(0.30, 0.68, c.g); col *= 0.52 + 0.60 * smoothstep(0.12, 0.72, info.y + (b.g - 0.5) * 0.2); col = mix(col, vec3f(0.400, 0.062, 0.042), smoothstep(0.62, 1.0, info.y) * 0.28); r = 0.96; }
  if (m == 5) { col = mix(vec3f(0.072, 0.063, 0.056), vec3f(0.054, 0.047, 0.043), a.g) * (0.66 + 0.46 * smoothstep(0.2, 0.75, info.y)) * (0.88 + 0.24 * c.g); r = 0.97; }
  if (m == 6) { col = mix(vec3f(0.190, 0.158, 0.122), vec3f(0.080, 0.060, 0.042), clamp(b.g * 0.9 + grime * 0.8 - 0.1, 0.0, 1.0)); col = mix(col, vec3f(0.40, 0.350, 0.285), clamp(ridge * 0.55 + k.x * 0.4, 0.0, 1.0)); r = 0.50 + 0.22 * c.g + 0.3 * grime; }
  if ((m == 3 || m == 10) && p.y > 1.54) { // the helm: dark in the slit and the holes, bare metal on the lips of the old cut
    let w = p - vec3f(0.0, ${Y0.toFixed(5)}, ${Z0.toFixed(5)}); let q = vec3f(abs(w.x), w.y, w.z); let deep = min(${PLATE.front[3]} - dot(q, vec3f(${PLATE.front.slice(0, 3).join(', ')})), ${PLATE.side[3]} - dot(q, vec3f(${PLATE.side.slice(0, 3).join(', ')})));
    let away = abs(w.y - (${SLIT.y} + ${SLIT.dip} * (w.z - (${SLIT.z})))); let round = length(vec2f(w.x, (w.z - (${SLIT.z})) / ${SLIT.f}));
    let slit = smoothstep(${SLIT.h} - 0.0002, ${SLIT.h} - 0.0012, away) * smoothstep(0.0830, 0.0790, round) * step(-0.03, w.z); let hole = smoothstep(0.0012, 0.0032, deep) * step(0.030, w.x) * step(0.024, w.z) * step(w.y, -0.030) * step(-0.075, w.y);
    var cd = 1.0; ${CUT.slice(1).map((c2, i) => `{ let a0 = vec2f(${CUT[i].slice(0, 2).join(', ')}); let ba = vec2f(${c2.slice(0, 2).join(', ')}) - a0; let t0 = clamp(dot(w.xy - a0, ba) / dot(ba, ba), 0.0, 1.0); cd = min(cd, length(w.xy - a0 - ba * t0) - mix(${CUT[i][2]}, ${c2[2]}, t0)); }`).join(' ')}
    if (w.z > 0.03) { cd += (c.g - 0.5) * 0.0010; col = mix(col, vec3f(0.44, 0.41, 0.37), smoothstep(0.0016, 0.0002, cd) * smoothstep(-0.0010, 0.0, cd) * (0.4 + 0.6 * c.r)); col = mix(col, vec3f(0.050, 0.028, 0.020), smoothstep(0.0, -0.0009, cd) * 0.9); }
    let gone = max(slit, hole); col = mix(col, vec3f(0.0020), gone); r = mix(r, 1.0, gone);
  }
  if (m == 0 && p.y > 1.52) { return vec4f(0.004, 0.003, 0.003, 1.0); }
  if (m == 0) { col = vec3f(0.035, 0.022, 0.016); }
  let mud = smoothstep(0.26, 0.04, p.y + (a.g - 0.5) * 0.22 + (b.b - 0.5) * 0.12) * step(p.y, 0.5); col = mix(col, mix(vec3f(0.105, 0.070, 0.038), vec3f(0.185, 0.135, 0.075), c.g), mud * 0.85); r = mix(r, 0.96, mud);
  col = mix(col, vec3f(0.150, 0.105, 0.066), dirt * 0.50); if (m != 3 && m != 10 && m != 4) { col *= 1.0 - 0.40 * grime; } col *= select(0.42 + 0.58 * smoothstep(0.0, 0.70, occ), 0.74 + 0.26 * occ, m == 3 || m == 10); r = mix(r, 0.95, dirt * 0.55);
  return vec4f(col, clamp(r, 0.10, 1.0));
}
fn heroNor(p: vec3f, n: vec3f, m0: f32, a: vec4f, b: vec4f, c: vec4f, d: vec4f, k: vec4f) -> vec3f {
  let m = i32(m0 + 0.5); var o = n;
  if (m == 1) { let q = fract((p.x + p.z * 0.35) * 26.0) - 0.5; o += vec3f(sign(q) * smoothstep(0.02, 0.0, abs(q) - 0.10) * -0.35 * (0.5 - abs(q)) * 2.0, 0.0, 0.0); o += weave(p, n, 430.0) * 0.08 + (b.xyz - 0.5) * 0.45; }
  if (m == 4) { o += weave(p, n, 210.0) * 0.34 + (hh3(floor(p / 0.0016)).xyz - 0.5) * 0.30 * clamp(1.0 - length(fwidth(p)) * 700.0, 0.0, 1.0); }
  if (m == 4 || m == 5) { o += weave(p, n, 330.0) * 0.16 + (a.xyz - 0.5) * 0.7 + (b.xyz - 0.5) * 0.35 + (c.xyz - 0.5) * 0.40; }
  if (m == 2 || m == 9) { o += (b.xyz - 0.5) * 0.38 + (c.xyz - 0.5) * 0.44 + d.xyz * 0.22; o -= n * 0.0; o += vec3f(0.0, 0.0, 0.0) + (c.zxy - 0.5) * 0.25 * k.w; }
  if (m == 3 || m == 10) { o += (b.xyz - 0.5) * 0.34 + (c.xyz - 0.5) * 0.16 + (a.xyz - 0.5) * 0.14 + (c.zxy - 0.5) * 0.20 + d.xyz * 0.62 + (b.zxy - 0.5) * k.x * 0.35; }
  if (m == 6) { o += (b.xyz - 0.5) * 0.22 + d.xyz * 0.16; }
  return normalize(o);
}
`, [tri]);

export function heroMaterial({ skin, noise }) {
  const m = new ThinMaterial(), pos = attribute('position', 'vec3'), nor = attribute('normal', 'vec3'), info = attribute('aInfo', 'vec4');
  // glint: his star answers the light
  const M = skin.matrix(attribute('aBone', 'uvec4'), attribute('aWeight', 'vec4')), u = { flash: uniform(0), glint: uniform(0), wet: uniform(new THREE.Vector2()) };
  m.positionNode = Fn(() => M.toVar().mul(vec4(pos, 1)).xyz)();
  const c0 = varying(M.element(0).xyz), c1 = varying(M.element(1).xyz), c2 = varying(M.element(2).xyz);
  const P = varying(pos), N = normalize(varying(nor)).toVar(), I = varying(info.xy);
  const near = wgslFn(`fn heroPart(a: vec4f, b: vec4f, c: vec4f) -> vec2f {
    var d = array<f32, 12>(a.x, a.y, a.z, a.w, b.x, b.y, b.z, b.w, c.x, c.y, c.z, c.w); var m = 0; var d1 = 9.0; var d2 = 9.0;
    for (var i = 0; i < 12; i++) { if (d[i] < d1) { d1 = d[i]; m = i; } } let twin = select(select(-1, 3, m == 10), 10, m == 3); for (var i = 0; i < 12; i++) { if (i != m && i != twin) { d2 = min(d2, d[i]); } }
    return vec2f(f32(m), d2 - d1); }`)({ a: varying(attribute('aMa', 'vec4')), b: varying(attribute('aMb', 'vec4')), c: varying(attribute('aMc', 'vec4')) }).toVar(), id = near.x;
  const rim = smoothstep(0.0, 0.07, near.y);                // a dark line where two things meet
  const noi = texture(noise), s = sampler(noi), a = tri({ p: P, n: N, tex: noi, s, scale: float(0.9) }).toVar(), b = tri({ p: P, n: N, tex: noi, s, scale: float(0.23) }).toVar(), c = tri({ p: P, n: N, tex: noi, s, scale: float(0.06) }).toVar();
  const wear = wgslFn('fn heroWear(p: vec3f, n: vec3f, m0: f32, d: vec4f, tex: texture_2d<f32>, s: sampler) -> vec4f { let m = i32(m0 + 0.5); return vec4f(scratches(p, n, tex, s) * select(0.0, select(1.0, 0.55, m == 2 || m == 9), m == 3 || m == 10 || m == 6 || m == 2 || m == 9), clamp(d.w, 0.0, 1.0), seams(p, m)); }', [tri]);
  const dent = wgslFn('fn heroDent(p: vec3f) -> vec4f { return dents(p, 0.046) + dents(p.zxy + 3.1, 0.021).yzxw * 0.55; }', [tri])({ p: P }).toVar(), k = wear({ p: P, n: N, m0: id, d: dent, tex: noi, s }).toVar();
  const col = cloth({ p: P, n: N, info: vec4(I.x, I.y, 0, id), a, b, c, k }).toVar();
  const cut = float(0);
  const nf = wgslFn('fn heroN2(p: vec3f, n: vec3f, m0: f32, a: vec4f, b: vec4f, c: vec4f, d: vec4f, k: vec4f) -> vec3f { return heroNor(p, n, m0, a, b, c, d, k); }', [cloth]);
  const bent = nf({ p: P, n: N, m0: id, a, b, c, d: dent, k }).toVar(), is = (q) => id.sub(q).abs().lessThan(0.5), edge = float(0);
  const fray = wgslFn('fn heroFray(p: vec3f, m0: f32, tex: texture_2d<f32>, s: sampler) -> f32 { let an = atan2(abs(p.x) - 0.085, p.z - 0.016); let y = p.y / 1.05 - 0.644 - 0.0125 * sin(an * 3.0 + p.x * 9.0); let t = textureSample(tex, s, vec2f(an * 3.1, p.y * 0.5)).g; let t2 = textureSample(tex, s, vec2f(an * 0.35, 0.3)).b; return select(1.0, y - 0.030 * t * t - 0.050 * smoothstep(0.55, 0.8, t2), m0 > 0.5 && m0 < 1.5 && p.y < 0.80 && abs(p.x) < 0.30); }')({ p: P, m0: id, tex: noi, s });
  const wet = smoothstep(u.wet.x.add(0.05), u.wet.x.sub(0.05), P.y.add(b.g.sub(0.5).mul(0.10))).mul(u.wet.y).toVar();
  m.colorNode = mix(col.xyz.mul(wet.mul(-0.52).add(1)).mul(rim.mul(0.7).add(0.3)), vec3(0.70, 0.71, 0.74), cut.mul(0.85)).mul(edge.mul(0.75).oneMinus()); m.roughnessNode = mix(mix(col.w, float(0.24), cut), float(0.30), wet.mul(0.8));
  m.metalnessNode = is(3).or(is(6)).or(is(10)).select(0.74, 0);
  const world = (v) => normalize(c0.mul(v.x).add(c1.mul(v.y)).add(c2.mul(v.z)));
  m.normalNode = transformNormalToView(world(bent));
  m.receivedShadowPositionNode = positionWorld.add(world(N).mul(0.014));     // the shadow is asked for a little off the skin: no steps on what turns from the sun
  m.aoNode = I.x.mul(0.8).add(0.2);
  m.emissiveNode = vec3(1, 0.9, 0.7).mul(u.flash).add(vec3(1, 0.96, 0.86).mul(cut).mul(u.glint).mul(7));
  m.thin = { transmit: is(4).select(vec3(0.045, 0.002, 0.0015), vec3(0)), wrap: 0.9, specular: is(4).select(0.2, 1), skySheen: is(4).select(0.4, 1), fill: is(1).select(2.3, is(2).select(3.4, is(4).select(3.6, 3.0))) };
  m.maskNode = fray.greaterThan(0); m.userData.u = u;
  return m;
}

/** His sign in steel: eight cut points, each with a ridge, the one that points at the ground longest. */
export function starShape3(R, h) {
  const pts = [], idx = [], nr = [], ray = (i) => (i % 2 ? 0.80 : 1) + (i % 4 === 0 ? 0.16 : 0), V = (x, y, z) => new THREE.Vector3(x, y, z), tip = [], val = [], low = []; for (let i = 0; i < 8; i++) { const q = (i / 8) * Math.PI * 2, w = q + Math.PI / 8; tip.push(V(Math.sin(q) * R * ray(i), Math.cos(q) * R * ray(i), h * 0.10)); val.push(V(Math.sin(w) * R * 0.24, Math.cos(w) * R * 0.24, h * 0.22)); }
  const top = V(0, 0, h), face = (x, y, z, out = false) => { const n = y.clone().sub(x).cross(z.clone().sub(x)).normalize(), c = x.clone().add(y).add(z); if (out ? n.x * c.x + n.y * c.y < 0 : n.z < 0) { [y, z] = [z, y]; n.negate(); } for (const q of [x, y, z]) { pts.push(q.x, q.y, q.z); nr.push(n.x, n.y, n.z); idx.push(idx.length); } }; const dn = (p) => V(p.x, p.y, -h * 0.35); void low;
  for (let i = 0; i < 8; i++) for (const v of [val[i], val[(i + 7) % 8]]) { face(top, tip[i], v); face(tip[i], v, dn(v), true); face(tip[i], dn(v), dn(tip[i]), true); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); g.setIndex(idx); return g;
}
export function starMaterial(noise, glint) {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0.80, side: THREE.DoubleSide }), p = varying(attribute('position', 'vec3')), a = texture(noise, p.xy.mul(7)), b = texture(noise, p.xy.mul(vec3(31, 4, 0).xy)); m.colorNode = mix(mix(vec3(0.62, 0.575, 0.50), vec3(0.24, 0.195, 0.15), smoothstep(0.42, 0.74, a.g).mul(0.75)), vec3(0.74, 0.70, 0.62), smoothstep(0.66, 0.78, b.b).mul(0.6)); m.roughnessNode = a.b.mul(0.25).add(0.27); m.emissiveNode = vec3(1, 0.96, 0.86).mul(glint).mul(5.0); return m;
}
/** Eyes, lids and the star at his throat. All of it rides on the skeleton as stiff little pieces. */
export class Features {
  constructor({ eye, eyeR, star, brow, noise, glint, time }) {
    this.group = new THREE.Group(); this.eye = eye; this.r = eyeR; this.starAt = star; this.shut = 0; this.next = 2; this.t = 0; this.open = 0.85; this.gaze = new THREE.Vector2();
    const p = varying(attribute('position', 'vec3')), noi = texture(noise), ball = new THREE.SphereGeometry(1, 36, 26), em = new THREE.MeshStandardNodeMaterial({ metalness: 0 });
    const col = wgslFn(/* wgsl */`
fn eyeCol(p: vec3f, noi: texture_2d<f32>, s: sampler) -> vec4f {
  let r = length(p.xy); let a = atan2(p.y, p.x); let f = textureSampleLevel(noi, s, vec2f(a * 0.9, r * 0.35), 0.0); let v = textureSampleLevel(noi, s, p.xy * 0.9 + 0.3, 0.0);
  var c = mix(vec3f(0.285, 0.252, 0.226), vec3f(0.150, 0.070, 0.056), smoothstep(0.55, 0.92, r) * 0.85 + smoothstep(0.62, 0.72, v.b) * 0.25);
  let iris = mix(vec3f(0.034, 0.038, 0.038), vec3f(0.118, 0.126, 0.116), smoothstep(0.30, 0.75, f.g) * smoothstep(0.47, 0.20, r)); let ring1 = mix(iris, vec3f(0.012, 0.022, 0.028), smoothstep(0.42, 0.52, r));
  let gold1 = mix(ring1, vec3f(0.150, 0.115, 0.070), smoothstep(0.27, 0.18, r) * 0.45); let k = step(0.0, p.z); c = mix(c, gold1, smoothstep(0.545, 0.515, r) * k); c = mix(c, vec3f(0.003), smoothstep(0.185, 0.160, r) * k);
  return vec4f(c * 0.025, 0.12);
}`)({ p, noi, s: sampler(noi) }).toVar(); em.colorNode = col.xyz; em.roughnessNode = col.w;
    this.eyes = [];
    for (const g of [1, -1]) { const o = new THREE.Group(), b = new THREE.Mesh(ball, em); b.scale.setScalar(eyeR); o.add(b); o.matrixAutoUpdate = false; b.receiveShadow = true; this.group.add(o); this.eyes.push({ o, b, g }); }
    const sm = starMaterial(noise, glint); this.star = new THREE.Mesh(starShape3(0.0400, 0.0120), sm); this.brow = new THREE.Mesh(starShape3(0.0262, 0.0066), sm); for (const x of [this.star, this.brow]) { x.castShadow = x.receiveShadow = true; x.matrixAutoUpdate = false; this.group.add(x); } this.browAt = brow; void time;
  }
  /** look: a place in the world or null */
  update(dt, rig, look) {
    this.t += dt; const q = rig.turn('head');
    rig.point('head', 0, this.eye[1], this.eye[2], _a); if (look) { _b.copy(look).sub(_a).applyQuaternion(_q.copy(q).invert()).normalize(); const y = Math.max(-0.44, Math.min(0.44, Math.atan2(_b.x, Math.max(_b.z, 0.05)))), x = Math.max(-0.30, Math.min(0.46, Math.asin(_b.y))); _g.set(y, x); } else _g.set(0, 0);
    if (this.t > (this.dartAt ?? 0)) { this.dartAt = this.t + 0.4 + Math.random() * 1.7; this.dart = [(Math.random() - 0.5) * 0.07, (Math.random() - 0.5) * 0.045]; } _g.x += this.dart?.[0] ?? 0; _g.y += this.dart?.[1] ?? 0; this.gaze.lerp(_g, 1 - Math.exp(-dt * 26));
    this.ride(rig);
  }
  ride(rig) {
    const q = rig.turn('head'); for (const e of this.eyes) { rig.point('head', this.eye[0] * e.g, this.eye[1], this.eye[2], _a); e.o.matrix.compose(_a, q, _s.set(1, 1, 1)); e.o.matrixWorldNeedsUpdate = true; e.b.rotation.set(-this.gaze.y, this.gaze.x - e.g * 0.01, 0, 'YXZ'); }
    rig.point('chest', ...this.starAt, _a); _q2.setFromEuler(_e.set(-0.34, -0.20, 0.06)); this.star.matrix.compose(_a, _q.copy(rig.turn('chest')).multiply(_q2), _s.set(1, 1, 1)); this.star.matrixWorldNeedsUpdate = true;
    rig.point('head', ...this.browAt, _a); _q2.setFromEuler(_e.set(-0.42, 0, 0)); this.brow.matrix.compose(_a, _q.copy(q).multiply(_q2), _s); this.brow.matrixWorldNeedsUpdate = true;
  }
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _g = new THREE.Vector2();
