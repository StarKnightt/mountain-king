// Cloth, leather and iron, told apart by the number each part was sculpted with.
import * as THREE from 'three/webgpu';
import { attribute, varying, vec3, vec4, float, Fn, wgslFn, texture, sampler, normalize, transformNormalToView, uniform, smoothstep } from 'three/tsl';

const tri = wgslFn(/* wgsl */`
fn hTri(p: vec3f, n: vec3f, tex: texture_2d<f32>, s: sampler, scale: f32) -> vec4f {
  var w = pow(abs(n), vec3f(4.0)); w /= (w.x + w.y + w.z); let q = p / scale;
  return textureSample(tex, s, q.zy) * w.x + textureSample(tex, s, q.xz + 0.37) * w.y + textureSample(tex, s, q.xy + 0.71) * w.z;
}
fn weave(p: vec3f, n: vec3f, f: f32) -> vec3f { // threads over and under; bends the normal. fades before it can shimmer
  let a = p.x + p.z * 0.6; let b = p.y;
  let u = a * f; let v = b * f; let k = sin(u * 6.2831) * sin(v * 6.2831);
  let e = clamp(1.0 - (fwidth(u) + fwidth(v)) * 2.6, 0.0, 1.0);
  return vec3f(cos(u * 6.2831) * sin(v * 6.2831), sin(u * 6.2831) * cos(v * 6.2831), k) * e;
}
`);
const cloth = wgslFn(/* wgsl */`
fn heroCol(p: vec3f, n: vec3f, info: vec4f, a: vec4f, b: vec4f, c: vec4f) -> vec4f {
  // rgb and roughness; a, b, c are noise at three sizes
  let m = i32(info.w + 0.5); var col = vec3f(0.02); var r = 0.9; let occ = info.x;
  let worn = smoothstep(0.62, 0.95, occ); let dirt = smoothstep(0.75, 0.0, p.y) * (0.4 + 0.6 * a.g);
  if (m == 1) { col = mix(vec3f(0.30, 0.255, 0.185), vec3f(0.215, 0.180, 0.130), a.r); let q = abs(fract((p.x + p.z * 0.35) * 26.0) - 0.5); col *= 0.62 + 0.38 * smoothstep(0.02, 0.16, q); r = 0.95; }
  if (m == 2) { col = mix(vec3f(0.070, 0.034, 0.018), vec3f(0.128, 0.066, 0.034), a.g * 0.8 + c.g * 0.25); col *= 0.72 + 0.28 * smoothstep(0.30, 0.52, c.b); col = mix(col, vec3f(0.20, 0.118, 0.066), worn * smoothstep(0.5, 0.85, b.g) * 0.45); r = 0.58 + 0.22 * b.g; }
  if (m == 9) { col = mix(vec3f(0.055, 0.032, 0.020), vec3f(0.100, 0.060, 0.035), b.g); r = 0.6; }
  if (m == 3 || m == 10) { col = mix(vec3f(0.250, 0.250, 0.256), vec3f(0.310, 0.305, 0.300), a.r); if (m == 10) { col *= 0.82; } col = mix(col, vec3f(0.20, 0.17, 0.15), smoothstep(0.52, 0.80, a.b * 0.75 + b.g * 0.25) * 0.55 + (1.0 - smoothstep(0.35, 0.8, occ)) * 0.4); col = mix(col, vec3f(0.24, 0.115, 0.055), smoothstep(0.62, 0.78, a.r * 0.6 + b.r * 0.4) * 0.45); col = mix(col, vec3f(0.56, 0.54, 0.51), worn * 0.45); r = 0.40 + 0.20 * a.g + 0.06 * c.b - 0.10 * worn; }
  if (m == 4) { col = mix(vec3f(0.30, 0.016, 0.011), vec3f(0.17, 0.008, 0.008), a.g); r = 0.96; }
  if (m == 5) { col = mix(vec3f(0.095, 0.085, 0.078), vec3f(0.055, 0.052, 0.055), a.g); r = 0.96; }
  if (m == 6) { col = mix(vec3f(0.62, 0.40, 0.15), vec3f(0.36, 0.21, 0.08), b.g); r = 0.42 + 0.2 * c.g; }
  if (m == 7) { let q = vec2f(abs(p.x) - 0.031, p.y - 1.627); let d = length(q); col = mix(vec3f(0.62, 0.58, 0.54), vec3f(0.055, 0.12, 0.16), smoothstep(0.0066, 0.0056, d)); col = mix(col, vec3f(0.004), smoothstep(0.0030, 0.0024, d)); r = 0.08; }
  if (m == 8) { col = mix(vec3f(0.40, 0.225, 0.150), vec3f(0.33, 0.165, 0.108), b.g); r = 0.62; }
  if (m == 0) { col = vec3f(0.035, 0.022, 0.016); }
  if (m != 7) { col = mix(col, vec3f(0.17, 0.12, 0.075), dirt * 0.45); col *= 0.35 + 0.65 * smoothstep(0.0, 0.75, occ); r = mix(r, 0.95, dirt * 0.5); }
  return vec4f(col, clamp(r, 0.06, 1.0));
}
fn heroNor(p: vec3f, n: vec3f, m0: f32, a: vec4f, b: vec4f, c: vec4f) -> vec3f {
  let m = i32(m0 + 0.5); var o = n;
  if (m == 1) { let q = fract((p.x + p.z * 0.35) * 26.0) - 0.5; o += vec3f(sign(q) * smoothstep(0.02, 0.0, abs(q) - 0.10) * -0.35 * (0.5 - abs(q)) * 2.0, 0.0, 0.0); o += weave(p, n, 220.0) * 0.16 + (b.xyz - 0.5) * 0.35; }
  if (m == 4 || m == 5) { o += weave(p, n, 170.0) * 0.18 + (a.xyz - 0.5) * 0.7; }
  if (m == 2 || m == 9) { o += (b.xyz - 0.5) * 0.30 + (c.xyz - 0.5) * 0.36; }
  if (m == 3 || m == 6 || m == 10) { o += (b.xyz - 0.5) * 0.20 + (c.xyz - 0.5) * 0.05 + (a.xyz - 0.5) * 0.16; }
  return normalize(o);
}
`, [tri]);

export function heroMaterial({ skin, noise }) {
  const m = new THREE.MeshStandardNodeMaterial(), pos = attribute('position', 'vec3'), nor = attribute('normal', 'vec3'), info = attribute('aInfo', 'vec4');
  const M = skin.matrix(attribute('aBone', 'uvec4'), attribute('aWeight', 'vec4')), u = { flash: uniform(0) };
  m.positionNode = Fn(() => M.toVar().mul(vec4(pos, 1)).xyz)();
  const c0 = varying(M.element(0).xyz), c1 = varying(M.element(1).xyz), c2 = varying(M.element(2).xyz);
  const P = varying(pos), N = normalize(varying(nor)).toVar(), I = varying(info.xy);
  const near = wgslFn(`fn heroPart(a: vec4f, b: vec4f, c: vec4f) -> vec2f {
    var d = array<f32, 12>(a.x, a.y, a.z, a.w, b.x, b.y, b.z, b.w, c.x, c.y, c.z, c.w); var m = 0; var d1 = 9.0; var d2 = 9.0;
    for (var i = 0; i < 12; i++) { if (d[i] < d1) { d2 = d1; d1 = d[i]; m = i; } else { d2 = min(d2, d[i]); } }
    return vec2f(f32(m), d2 - d1); }`)({ a: varying(attribute('aMa', 'vec4')), b: varying(attribute('aMb', 'vec4')), c: varying(attribute('aMc', 'vec4')) }).toVar(), id = near.x;
  const rim = smoothstep(0.0, 0.07, near.y);                // a dark line where two things meet
  const noi = texture(noise), s = sampler(noi), a = tri({ p: P, n: N, tex: noi, s, scale: float(0.9) }).toVar(), b = tri({ p: P, n: N, tex: noi, s, scale: float(0.23) }).toVar(), c = tri({ p: P, n: N, tex: noi, s, scale: float(0.06) }).toVar();
  const col = cloth({ p: P, n: N, info: vec4(I.x, 0, 0, id), a, b, c }).toVar();
  const nf = wgslFn('fn heroN2(p: vec3f, n: vec3f, m0: f32, a: vec4f, b: vec4f, c: vec4f) -> vec3f { return heroNor(p, n, m0, a, b, c); }', [cloth]);
  const bent = nf({ p: P, n: N, m0: id, a, b, c }).toVar();
  m.colorNode = col.xyz.mul(rim.mul(0.7).add(0.3)); m.roughnessNode = col.w;
  const is = (k) => id.sub(k).abs().lessThan(0.5);
  m.metalnessNode = is(3).or(is(6)).or(is(10)).select(0.92, 0);
  m.normalNode = transformNormalToView(normalize(c0.mul(bent.x).add(c1.mul(bent.y)).add(c2.mul(bent.z))));
  m.aoNode = I.x.mul(0.8).add(0.2);
  m.emissiveNode = vec3(1, 0.9, 0.7).mul(u.flash);
  m.userData.u = u;
  return m;
}
void Fn;
