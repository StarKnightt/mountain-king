// Cloth, leather, iron and skin, told apart by the number each part was sculpted with. Wear follows the shape: edges are
// rubbed bright, hollows keep the dirt.
import * as THREE from 'three/webgpu';
import { attribute, varying, vec3, vec4, float, Fn, wgslFn, texture, sampler, normalize, transformNormalToView, uniform, smoothstep, positionWorld, mix } from 'three/tsl';
import { ThinMaterial } from '../lib/shading.js';
import { UP, inHead } from './body.js';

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
    if (p.y > 1.16 && p.y < 1.45 && ax < 0.16) { o = max(o, stitch(ax - (0.066 + 0.22 * (p.y - 1.30)), p.y)); o = max(o, stitch(p.y - 1.176, p.x + p.z)); if (p.z < 0.0) { o = max(o, stitch(p.x, p.y)); } }
    if (p.y > 0.96 && p.y < 1.04 && ax < 0.17) { let y = p.y - 1.0 - p.x * 0.158 + p.z * 0.07; o = max(o, stitch(abs(y) - 0.0125, p.x - p.z)); }
    if (ax > 0.28 && p.y > 0.95 && p.y < 1.16) { o = max(o, stitch(p.z + 0.046 - (1.165 - p.y) * 0.21, p.y)); }                       // up the outside of the bracer
    if (ax > 0.387 && p.y < 0.93) { o = max(o, stitch(abs(fract((p.z + 0.0002) / 0.0205) - 0.5) * 0.0205 - 0.0098, p.y)); }              // between the bones of the hand
    if (p.x < -0.17 && p.y > 1.34) { o = max(o, stitch(p.y - 1.392 - (p.x + 0.2) * 0.75, p.z)); }
    if (p.y < 0.50 && ax < 0.2) { if (p.z < 0.0) { o = max(o, stitch(ax - 0.118, p.y)); } o = max(o, stitch(p.z - 0.082 - p.y * 0.3, p.x * step(p.y, 0.09))) * step(0.02, p.y); }
  }
  if (m == 9 && ax < 0.17) { if (p.y > 1.01 && p.y < 1.08) { o = max(o, stitch(abs(p.y - 1.045) - 0.0185, p.x - p.z * 0.9)); } let q = p.y - 1.262 + (p.x - 0.012) * 0.932; if (p.y > 1.10) { o = max(o, stitch(abs(q) * 0.73 - 0.0145, p.x - p.y)); } }
  return o;
}
`);
const cloth = wgslFn(/* wgsl */`
fn heroCol(p: vec3f, n: vec3f, info: vec4f, a: vec4f, b: vec4f, c: vec4f, k: vec4f) -> vec4f {
  // rgb and roughness; a, b, c are noise at three sizes. info: open, edge, -, material. k: scratches, dent, stitch, sewn line
  let m = i32(info.w + 0.5); var col = vec3f(0.02); var r = 0.9; let occ = info.x;
  let ridge = smoothstep(0.60, 0.92, info.y + (b.g - 0.5) * 0.22); let crease = smoothstep(0.44, 0.16, info.y);
  let dirt = smoothstep(0.80, 0.0, p.y) * (0.4 + 0.6 * a.g); let grime = clamp(crease * 0.9 + (1.0 - smoothstep(0.20, 0.72, occ)) * 0.8, 0.0, 1.0) * (0.55 + 0.45 * b.g);
  if (m == 1) { col = mix(vec3f(0.225, 0.190, 0.140), vec3f(0.150, 0.124, 0.090), a.r * 0.7 + b.g * 0.3); let q = abs(fract((p.x + p.z * 0.35) * 26.0) - 0.5); col *= 0.80 + 0.20 * smoothstep(0.02, 0.18, q); let st = smoothstep(0.045, 0.015, q) * step(0.45, fract(p.y / 0.0075)); col = mix(col, vec3f(0.30, 0.25, 0.18), st * 0.35); col = mix(col, vec3f(0.095, 0.072, 0.048), smoothstep(0.55, 0.80, a.g * 0.6 + b.b * 0.4) * 0.45); r = 0.95; }
  if (m == 2 || m == 9) {
    let dark = select(vec3f(0.056, 0.027, 0.014), vec3f(0.036, 0.020, 0.012), m == 9); let warm = select(vec3f(0.122, 0.062, 0.031), vec3f(0.078, 0.044, 0.025), m == 9);
    col = mix(dark, warm, clamp(a.g * 0.55 + b.r * 0.45, 0.0, 1.0)); col *= 0.70 + 0.30 * smoothstep(0.28, 0.55, c.b);
    let rub = clamp(ridge * 0.85 + smoothstep(0.66, 0.80, b.b * 0.6 + a.r * 0.4) * 0.35 * occ, 0.0, 1.0); col = mix(col, vec3f(0.235, 0.146, 0.085), rub * (0.45 + 0.4 * c.g)); col = mix(col, vec3f(0.26, 0.17, 0.105), k.x * 0.55);
    r = 0.50 + 0.20 * b.g + 0.12 * rub - 0.05 * c.b; col = mix(col, col * 0.42, k.w * 0.75); col = mix(col, vec3f(0.36, 0.28, 0.18), k.z); r = mix(r, 0.9, k.z);
  }
  if (m == 3 || m == 10) {
    col = mix(vec3f(0.225, 0.226, 0.236), vec3f(0.305, 0.300, 0.296), a.r); if (m == 10) { col *= 0.80; }
    let stain = smoothstep(0.50, 0.78, a.b * 0.6 + b.g * 0.4); col = mix(col, vec3f(0.120, 0.102, 0.090), stain * 0.62); let rust = smoothstep(0.60, 0.74, b.r * 0.55 + a.g * 0.45) * (1.0 - ridge); col = mix(col, vec3f(0.200, 0.092, 0.042), rust * 0.62);
    r = 0.40 + 0.20 * a.g + 0.12 * stain + 0.18 * rust; col = mix(col, vec3f(0.60, 0.585, 0.565), clamp(ridge * 0.80 + k.x * 0.62, 0.0, 1.0)); r = mix(r, 0.30, clamp(ridge * 0.8 + k.x * 0.4, 0.0, 1.0)); col *= 1.0 - 0.24 * k.y; r += 0.07 * k.y;
    col = mix(col, vec3f(0.050, 0.040, 0.030), grime * 0.80); r = mix(r, 0.86, grime * 0.8);
  }
  if (m == 4) { col = mix(vec3f(0.30, 0.016, 0.011), vec3f(0.17, 0.008, 0.008), a.g); r = 0.96; }
  if (m == 5) { col = mix(vec3f(0.080, 0.072, 0.066), vec3f(0.046, 0.043, 0.045), a.g); r = 0.96; }
  if (m == 6) { col = mix(vec3f(0.40, 0.235, 0.080), vec3f(0.18, 0.100, 0.042), clamp(b.g * 0.9 + grime * 0.8 - 0.1, 0.0, 1.0)); col = mix(col, vec3f(0.62, 0.42, 0.18), clamp(ridge * 0.55 + k.x * 0.4, 0.0, 1.0)); r = 0.50 + 0.22 * c.g + 0.3 * grime; }
  if (m == 8) {
    // weathered skin: blood close under it at the cheeks and the nose, thinner and cooler round the eyes, a strip of old dirt
    let q = vec3f(abs(p.x), p.y, p.z); let E = ${f3(inHead([0.0315, 1.6272, 0.098]))}; let de = length((q - E) * vec3f(0.80, 1.35, 0.6));
    col = mix(vec3f(0.400, 0.222, 0.146), vec3f(0.350, 0.180, 0.114), b.g * 0.7 + a.r * 0.3);
    let red = smoothstep(0.026, 0.004, length(q - ${f3(inHead([0.042, 1.602, 0.09]))})) + smoothstep(0.022, 0.004, length(q - ${f3(inHead([0, 1.598, 0.122]))})) * 0.9; col = mix(col, vec3f(0.460, 0.165, 0.105), clamp(red, 0.0, 1.0) * 0.50);
    col = mix(col, vec3f(0.205, 0.098, 0.078), smoothstep(0.024, 0.009, de) * 0.55); col *= 0.88 + 0.20 * smoothstep(0.35, 0.65, c.g); col = mix(col, vec3f(0.20, 0.105, 0.065), smoothstep(0.66, 0.74, c.r * 0.6 + b.b * 0.4) * 0.15);
    col = mix(col, vec3f(0.15, 0.095, 0.062), smoothstep(0.56, 0.76, a.b * 0.5 + b.b * 0.5) * 0.45); r = 0.46 + 0.16 * b.g;
    // the brows, hair by hair
    let B0 = ${f3(inHead([0.0135, 1.644, 0.1]))}; let B1 = ${f3(inHead([0.0315, 1.6505, 0.1]))}; let B2 = ${f3(inHead([0.052, 1.644, 0.1]))}; let u = clamp((q.x - B0.x) / (B2.x - B0.x), 0.0, 1.0);
    let mid = mix(mix(B0.y, B1.y, smoothstep(0.0, 0.55, u)), B2.y, smoothstep(0.45, 1.0, u)); let th = 0.0052 * (1.0 - 0.50 * u); let hair = 0.72 + 0.28 * sin((q.x * 0.9 + (q.y - mid) * 1.5) * 2300.0 + c.r * 14.0 + b.r * 9.0);
    let brow = smoothstep(th, th * 0.35, abs(q.y - mid + (c.g - 0.5) * 0.002)) * smoothstep(B0.x - 0.002, B0.x + 0.003, q.x) * smoothstep(B2.x + 0.002, B2.x - 0.004, q.x) * step(0.05, p.z); col = mix(col, vec3f(0.030, 0.017, 0.010), brow * (0.72 + 0.28 * hair)); r = mix(r, 0.7, brow);
  }
  if (m == 0) { col = vec3f(0.035, 0.022, 0.016); }
  col = mix(col, vec3f(0.150, 0.105, 0.066), dirt * 0.50); if (m != 3 && m != 10 && m != 4) { col *= 1.0 - 0.40 * grime; } col *= 0.42 + 0.58 * smoothstep(0.0, 0.70, occ); r = mix(r, 0.95, dirt * 0.55);
  return vec4f(col, clamp(r, 0.10, 1.0));
}
fn heroNor(p: vec3f, n: vec3f, m0: f32, a: vec4f, b: vec4f, c: vec4f, d: vec4f, k: vec4f) -> vec3f {
  let m = i32(m0 + 0.5); var o = n;
  if (m == 1) { let q = fract((p.x + p.z * 0.35) * 26.0) - 0.5; o += vec3f(sign(q) * smoothstep(0.02, 0.0, abs(q) - 0.10) * -0.35 * (0.5 - abs(q)) * 2.0, 0.0, 0.0); o += weave(p, n, 430.0) * 0.08 + (b.xyz - 0.5) * 0.45; }
  if (m == 4 || m == 5) { o += weave(p, n, 330.0) * 0.09 + (a.xyz - 0.5) * 0.7; }
  if (m == 2 || m == 9) { o += (b.xyz - 0.5) * 0.38 + (c.xyz - 0.5) * 0.44 + d.xyz * 0.22; o -= n * 0.0; o += vec3f(0.0, 0.0, 0.0) + (c.zxy - 0.5) * 0.25 * k.w; }
  if (m == 3 || m == 10) { o += (b.xyz - 0.5) * 0.16 + (c.xyz - 0.5) * 0.08 + (a.xyz - 0.5) * 0.14 + d.xyz * 0.46 + (b.zxy - 0.5) * k.x * 0.35; }
  if (m == 6) { o += (b.xyz - 0.5) * 0.22 + d.xyz * 0.16; }
  if (m == 8) { o += (c.xyz - 0.5) * 0.24 + (b.xyz - 0.5) * 0.10; }
  return normalize(o);
}
`, [tri]);

export function heroMaterial({ skin, noise }) {
  const m = new ThinMaterial(), pos = attribute('position', 'vec3'), nor = attribute('normal', 'vec3'), info = attribute('aInfo', 'vec4');
  // mood: brows down, brows up in the middle, lower lids up, wide. glint: his star answers the light
  const M = skin.matrix(attribute('aBone', 'uvec4'), attribute('aWeight', 'vec4')), u = { flash: uniform(0), mood: uniform(new THREE.Vector4()), glint: uniform(0) };
  const face = wgslFn(/* wgsl */`
fn heroFace(p: vec3f, mood: vec4f) -> vec3f {
  let q = vec3f(abs(p.x), p.y, p.z); if (p.y < 1.60 || p.z < 0.03 || q.x > 0.075) { return p; } var o = p; let s = sign(p.x);
  let wb = exp(-dot(q - ${f3(inHead([0.03, 1.649, 0.104]))}, q - ${f3(inHead([0.03, 1.649, 0.104]))}) / 0.00026); let wi = exp(-dot(q - ${f3(inHead([0.012, 1.647, 0.106]))}, q - ${f3(inHead([0.012, 1.647, 0.106]))}) / 0.00011); let wc = exp(-dot(q - ${f3(inHead([0.036, 1.612, 0.092]))}, q - ${f3(inHead([0.036, 1.612, 0.092]))}) / 0.00016);
  o.y += wb * (-0.0042 * mood.x + 0.0030 * mood.w) + wi * (-0.0030 * mood.x + 0.0046 * mood.y) + wc * 0.0046 * mood.z; o.x -= s * wi * 0.0022 * (mood.x + mood.y); o.z += wb * 0.0016 * mood.x + wc * 0.0014 * mood.z; return o;
}`)({ p: pos, mood: u.mood });
  m.positionNode = Fn(() => M.toVar().mul(vec4(face, 1)).xyz)();
  const c0 = varying(M.element(0).xyz), c1 = varying(M.element(1).xyz), c2 = varying(M.element(2).xyz);
  const P = varying(pos), N = normalize(varying(nor)).toVar(), I = varying(info.xy);
  const near = wgslFn(`fn heroPart(a: vec4f, b: vec4f, c: vec4f) -> vec2f {
    var d = array<f32, 12>(a.x, a.y, a.z, a.w, b.x, b.y, b.z, b.w, c.x, c.y, c.z, c.w); var m = 0; var d1 = 9.0; var d2 = 9.0;
    for (var i = 0; i < 12; i++) { if (d[i] < d1) { d2 = d1; d1 = d[i]; m = i; } else { d2 = min(d2, d[i]); } }
    return vec2f(f32(m), d2 - d1); }`)({ a: varying(attribute('aMa', 'vec4')), b: varying(attribute('aMb', 'vec4')), c: varying(attribute('aMc', 'vec4')) }).toVar(), id = near.x;
  const rim = smoothstep(0.0, 0.07, near.y);                // a dark line where two things meet
  const noi = texture(noise), s = sampler(noi), a = tri({ p: P, n: N, tex: noi, s, scale: float(0.9) }).toVar(), b = tri({ p: P, n: N, tex: noi, s, scale: float(0.23) }).toVar(), c = tri({ p: P, n: N, tex: noi, s, scale: float(0.06) }).toVar();
  const wear = wgslFn('fn heroWear(p: vec3f, n: vec3f, m0: f32, d: vec4f, tex: texture_2d<f32>, s: sampler) -> vec4f { let m = i32(m0 + 0.5); return vec4f(scratches(p, n, tex, s) * select(0.0, select(1.0, 0.55, m == 2 || m == 9), m == 3 || m == 10 || m == 6 || m == 2 || m == 9), clamp(d.w, 0.0, 1.0), seams(p, m)); }', [tri]);
  const dent = wgslFn('fn heroDent(p: vec3f) -> vec4f { return dents(p, 0.046) + dents(p.zxy + 3.1, 0.021).yzxw * 0.55; }', [tri])({ p: P }).toVar(), k = wear({ p: P, n: N, m0: id, d: dent, tex: noi, s }).toVar();
  const col = cloth({ p: P, n: N, info: vec4(I.x, I.y, 0, id), a, b, c, k }).toVar();
  // the star cut into the brow of the helm
  const cut = wgslFn(`fn heroStar(p: vec3f, m0: f32) -> f32 { let C = ${f3(inHead([0, 1.7035, 0.12]))}; if (p.z < 0.06 || m0 > 6.5 || m0 < 2.5) { return 0.0; } return starShape(vec2f(p.x, (p.y - C.y) * 1.12), 0.0150); }`, [starLib])({ p: P, m0: id }).toVar();
  const nf = wgslFn('fn heroN2(p: vec3f, n: vec3f, m0: f32, a: vec4f, b: vec4f, c: vec4f, d: vec4f, k: vec4f) -> vec3f { return heroNor(p, n, m0, a, b, c, d, k); }', [cloth]);
  const bent = nf({ p: P, n: N, m0: id, a, b, c, d: dent, k }).toVar(), is = (q) => id.sub(q).abs().lessThan(0.5), edge = cut.mul(cut.oneMinus()).mul(4);
  m.colorNode = mix(col.xyz.mul(rim.mul(0.7).add(0.3)), vec3(0.70, 0.71, 0.74), cut.mul(0.85)).mul(edge.mul(0.75).oneMinus()); m.roughnessNode = mix(col.w, float(0.24), cut);
  m.metalnessNode = is(3).or(is(6)).or(is(10)).select(0.92, 0);
  const world = (v) => normalize(c0.mul(v.x).add(c1.mul(v.y)).add(c2.mul(v.z)));
  m.normalNode = transformNormalToView(world(bent));
  m.receivedShadowPositionNode = positionWorld.add(world(N).mul(0.014));     // the shadow is asked for a little off the skin: no steps on what turns from the sun
  m.aoNode = I.x.mul(0.8).add(0.2);
  m.emissiveNode = vec3(1, 0.9, 0.7).mul(u.flash).add(vec3(1, 0.96, 0.86).mul(cut).mul(u.glint).mul(7));
  m.thin = { transmit: is(8).select(vec3(0.022, 0.006, 0.004), is(4).select(vec3(0.045, 0.002, 0.0015), vec3(0))), wrap: 0.9, specular: is(8).select(0.42, is(4).select(0.2, 1)), skySheen: is(8).select(0.6, is(4).select(0.4, 1)) };
  m.userData.u = u;
  return m;
}

/** Eyes, lids and the star at his throat. All of it rides on the skeleton as stiff little pieces. */
export class Features {
  constructor({ eye, eyeR, star, noise, glint, time }) {
    this.group = new THREE.Group(); this.eye = eye; this.r = eyeR; this.starAt = star; this.shut = 0; this.next = 2; this.t = 0; this.open = 0.85; this.gaze = new THREE.Vector2();
    const p = varying(attribute('position', 'vec3')), noi = texture(noise), ball = new THREE.SphereGeometry(1, 36, 26), em = new THREE.MeshStandardNodeMaterial({ metalness: 0 });
    const col = wgslFn(/* wgsl */`
fn eyeCol(p: vec3f, noi: texture_2d<f32>, s: sampler) -> vec4f {
  let r = length(p.xy); let a = atan2(p.y, p.x); let f = textureSampleLevel(noi, s, vec2f(a * 0.9, r * 0.35), 0.0); let v = textureSampleLevel(noi, s, p.xy * 0.9 + 0.3, 0.0);
  var c = mix(vec3f(0.46, 0.415, 0.375), vec3f(0.36, 0.18, 0.145), smoothstep(0.60, 0.95, r) * 0.8 + smoothstep(0.62, 0.72, v.b) * 0.25);
  let iris = mix(vec3f(0.050, 0.095, 0.120), vec3f(0.190, 0.270, 0.285), smoothstep(0.30, 0.75, f.g) * smoothstep(0.47, 0.20, r)); let ring1 = mix(iris, vec3f(0.012, 0.022, 0.028), smoothstep(0.42, 0.52, r));
  let gold1 = mix(ring1, vec3f(0.23, 0.15, 0.06), smoothstep(0.26, 0.18, r) * 0.55); let k = step(0.0, p.z); c = mix(c, gold1, smoothstep(0.545, 0.515, r) * k); c = mix(c, vec3f(0.003), smoothstep(0.185, 0.160, r) * k);
  return vec4f(c, 0.07);
}`)({ p, noi, s: sampler(noi) }).toVar(); em.colorNode = col.xyz; em.roughnessNode = col.w;
    const lm = new ThinMaterial({ side: THREE.DoubleSide }), n2 = texture(noise, p.xy.mul(0.23)), lash = smoothstep(0.11, 0.03, p.y);
    lm.colorNode = mix(mix(vec3(0.345, 0.180, 0.118), vec3(0.265, 0.128, 0.090), n2.g), vec3(0.020, 0.011, 0.008), lash.mul(0.92)); lm.roughnessNode = float(0.5).add(lash.mul(0.3)); lm.thin = { transmit: vec3(0.03, 0.007, 0.004), wrap: 0.9, specular: 0.5, skySheen: 0.5 };
    const half = new THREE.SphereGeometry(1, 30, 12, 0, Math.PI * 2, 0, Math.PI * 0.5); this.eyes = [];
    for (const g of [1, -1]) { const o = new THREE.Group(), b = new THREE.Mesh(ball, em), hi = new THREE.Mesh(half, lm), lo = new THREE.Mesh(half, lm); b.scale.setScalar(eyeR); hi.scale.setScalar(eyeR * 1.055); lo.scale.setScalar(eyeR * 1.045); o.add(b, hi, lo); o.matrixAutoUpdate = false; for (const x of [b, hi, lo]) x.receiveShadow = true; this.group.add(o); this.eyes.push({ o, b, hi, lo, g }); }
    // the clasp: eight cut points of old silver on a dark ring
    const pts = [], idx = [], nr = []; const ray = (i) => (i % 2 ? 0.56 : 1) + (i === 4 ? 0.42 : 0), R = 0.0270, V = (x, y, z) => new THREE.Vector3(x, y, z), tip = [], val = []; for (let i = 0; i < 8; i++) { const q = (i / 8) * Math.PI * 2, w = q + Math.PI / 8; tip.push(V(Math.sin(q) * R * ray(i), Math.cos(q) * R * ray(i), 0)); val.push(V(Math.sin(w) * R * 0.27, Math.cos(w) * R * 0.27, 0.0008)); }
    const top = V(0, 0, 0.0062), face = (x, y, z) => { const n = y.clone().sub(x).cross(z.clone().sub(x)).normalize(); if (n.z < 0) { [y, z] = [z, y]; n.negate(); } for (const q of [x, y, z]) { pts.push(q.x, q.y, q.z); nr.push(n.x, n.y, n.z); idx.push(idx.length); } }; for (let i = 0; i < 8; i++) { face(top, tip[i], val[i]); face(top, tip[i], val[(i + 7) % 8]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); g.setIndex(idx);
    const sm = new THREE.MeshStandardNodeMaterial({ metalness: 0.95, side: THREE.DoubleSide }), sn = texture(noise, p.xy.mul(9)); sm.colorNode = mix(vec3(0.62, 0.62, 0.64), vec3(0.24, 0.215, 0.19), smoothstep(0.42, 0.75, sn.g).mul(0.7)); sm.roughnessNode = sn.b.mul(0.25).add(0.22); sm.emissiveNode = vec3(1, 0.96, 0.86).mul(glint).mul(6.0);
    const rm = new THREE.MeshStandardNodeMaterial({ metalness: 0.9 }), rn = texture(noise, p.xy.mul(5)); rm.colorNode = mix(vec3(0.22, 0.135, 0.055), vec3(0.46, 0.30, 0.125), rn.g); rm.roughness = 0.46;
    this.star = new THREE.Group(); const st = new THREE.Mesh(g, sm), ringG = new THREE.TorusGeometry(0.0158, 0.0019, 10, 40), rg = new THREE.Mesh(ringG, rm), back = new THREE.Mesh(new THREE.CylinderGeometry(0.0150, 0.0160, 0.0050, 32).rotateX(Math.PI / 2), new THREE.MeshStandardNodeMaterial({ color: 0x1a0d08, roughness: 0.8 })); st.position.z = 0.0028; back.position.z = -0.0024; this.star.add(st, rg, back); this.star.traverse((x) => { x.castShadow = x.receiveShadow = true; }); this.star.matrixAutoUpdate = false; this.group.add(this.star); void time;
  }
  /** look: a place in the world or null. lid: how wide, 0 shut to 1; low: lower lid raised 0..1 */
  update(dt, rig, look, { lid = 0.85, low = 0.2 } = {}) {
    this.t += dt; if (this.t > this.next) { this.next = this.t + (Math.random() < 0.18 ? 0.28 : 1.6 + Math.random() * 3.4); this.blink = 0; } if (this.blink !== undefined) { this.blink += dt; const b = this.blink / 0.17; this.shut = b >= 1 ? 0 : Math.sin(Math.PI * Math.min(1, b)) ** 0.7; if (b >= 1) this.blink = undefined; }
    const k = 1 - Math.exp(-dt * 10); this.open += (lid - this.open) * k; this.low = (this.low ?? 0.2) + (low - (this.low ?? 0.2)) * k; const q = rig.turn('head'), op = this.open * (1 - this.shut);
    rig.point('head', 0, this.eye[1], this.eye[2], _a); if (look) { _b.copy(look).sub(_a).applyQuaternion(_q.copy(q).invert()).normalize(); const y = Math.max(-0.44, Math.min(0.44, Math.atan2(_b.x, Math.max(_b.z, 0.05)))), x = Math.max(-0.30, Math.min(0.46, Math.asin(_b.y))); _g.set(y, x); } else _g.set(0, 0);
    if (this.t > (this.dartAt ?? 0)) { this.dartAt = this.t + 0.4 + Math.random() * 1.7; this.dart = [(Math.random() - 0.5) * 0.07, (Math.random() - 0.5) * 0.045]; } _g.x += this.dart?.[0] ?? 0; _g.y += this.dart?.[1] ?? 0; this.gaze.lerp(_g, 1 - Math.exp(-dt * 26));
    for (const e of this.eyes) { rig.point('head', this.eye[0] * e.g, this.eye[1], this.eye[2], _a); e.o.matrix.compose(_a, q, _s.set(1, 1, 1)); e.o.matrixWorldNeedsUpdate = true; e.b.rotation.set(-this.gaze.y, this.gaze.x - e.g * 0.01, 0, 'YXZ');
      const up = -this.gaze.y * 0.6; e.hi.rotation.set(0.24 * (1 - op) + op * (-0.27 + up), 0, e.g * -0.05); e.lo.rotation.set(Math.PI + 0.10 * (1 - op) + op * (0.27 - this.low * 0.26 + up * 0.4), 0, e.g * 0.05); }
    rig.point('chest', ...this.starAt, _a); _q2.setFromEuler(_e.set(-0.16, 0, 0)); this.star.matrix.compose(_a, _q.copy(rig.turn('chest')).multiply(_q2), _s.set(1, 1, 1)); this.star.matrixWorldNeedsUpdate = true;
  }
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _g = new THREE.Vector2();
