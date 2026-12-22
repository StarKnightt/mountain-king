// What the fight leaves on the ground. Two maps over the middle 128 m:
//   trample  which way the grass is pressed, slowly standing up again
//   scar     torn earth, cracks and the height of the lip; these stay
import * as THREE from 'three/webgpu';
import { wgslFn, texture, sampler, uv, uniform, uniformArray, float, int } from 'three/tsl';
import { makePass, runPass, makeTarget } from '../core/gpu.js';

export const MARKS = 128, MAXT = 12, MAXS = 8;

const press = wgslFn(/* wgsl */`
fn press(uv: vec2f, old: texture_2d<f32>, s: sampler, a: array<vec4f, 12>, b: array<vec4f, 12>, n: i32, keep: f32) -> vec4f {
  // a: from xz, to xz.  b: reach, strength, direction (0 = away from the line), 0
  let p = (vec2f(uv.x, 1.0 - uv.y) - 0.5) * 128.0;
  var v = textureSampleLevel(old, s, vec2f(uv.x, 1.0 - uv.y), 0.0);
  v = vec4f(v.xyz * keep, v.w);
  for (var i = 0; i < n; i++) {
    let q0 = a[i].xy; let q1 = a[i].zw; let ab = q1 - q0;
    let t = clamp(dot(p - q0, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0);
    let d = p - (q0 + ab * t); let l = length(d);
    let w = smoothstep(b[i].x, b[i].x * 0.45, l) * b[i].y;
    if (w > 0.001) {
      var dir = d / max(l, 0.02);
      if (b[i].z > 0.5) { dir = normalize(dir * 0.5 + normalize(ab + vec2f(1e-4, 0.0))); }
      let k = clamp(w, 0.0, 1.0);
      v = vec4f(mix(v.xy, dir * k, k), max(v.z, k), v.w);
    }
  }
  return v;
}
`);

const nets = wgslFn(/* wgsl */`
fn netsAnchor() -> f32 { return 0.0; }
fn hs(p: vec2f) -> vec2f { let q = vec2f(dot(p, vec2f(127.1, 311.7)), dot(p, vec2f(269.5, 183.3))); return fract(sin(q) * 43758.5453); }
// distance to the edges between cells: a net of cracks
fn net(p: vec2f) -> f32 {
  let n = floor(p); let f = fract(p); var mg = vec2f(0.0); var mr = vec2f(0.0); var md = 8.0;
  for (var j = -1; j <= 1; j++) { for (var i = -1; i <= 1; i++) { let g = vec2f(f32(i), f32(j)); let r = g + hs(n + g) - f; let d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } } }
  md = 8.0;
  for (var j = -2; j <= 2; j++) { for (var i = -2; i <= 2; i++) { let g = mg + vec2f(f32(i), f32(j)); let r = g + hs(n + g) - f; if (dot(mr - r, mr - r) > 1e-5) { md = min(md, dot(0.5 * (mr + r), normalize(r - mr))); } } }
  return md;
}
`);
const tear = wgslFn(/* wgsl */`
fn tear(uv: vec2f, old: texture_2d<f32>, s: sampler, noi: texture_2d<f32>, ns: sampler, a: array<vec4f, 8>, b: array<vec4f, 8>, n: i32) -> vec4f {
  // a: from xz, to xz.  b: radius of the wound, reach of the cracks, strength, seed
  let p = (vec2f(uv.x, 1.0 - uv.y) - 0.5) * 128.0;
  var v = textureSampleLevel(old, s, vec2f(uv.x, 1.0 - uv.y), 0.0);
  let j1 = textureSampleLevel(noi, ns, p / 5.0, 0.0); let j2 = textureSampleLevel(noi, ns, p / 1.3, 0.0);
  for (var i = 0; i < n; i++) {
    let q0 = a[i].xy; let q1 = a[i].zw; let ab = q1 - q0;
    let t = clamp(dot(p - q0, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0);
    let c = q0 + ab * t; let d = p - c; let l = length(d);
    let R = b[i].x; let F = b[i].y;
    if (l > F + 1.0) { continue; }
    let e = l + (j1.g - 0.5) * R * 1.5 + (j2.b - 0.5) * 0.35;
    let soil = smoothstep(R * 1.12, R * 0.72, e) * b[i].z;
    // cracks run outward: cells stretched along the way from the blow
    let ang = atan2(d.y, d.x); let seed = b[i].w;
    let jag = (j1.b - 0.5) * 0.5 + (j2.g - 0.5) * 0.18;
    let spokes = 9.0 + floor(fract(seed * 7.3) * 5.0);
    let sa = (ang / 6.28318530718 + jag * 0.16) * spokes + seed * 13.0;
    let id = floor(sa); let far = F * (0.45 + 0.55 * fract(sin(id * 91.3 + seed * 17.0) * 4375.5));
    let wide = mix(0.17, 0.02, smoothstep(R * 0.4, far, l));
    let line = abs(fract(sa) - 0.5) * 6.28318530718 * l / spokes;
    var cr = smoothstep(wide, wide * 0.35, line) * step(l, far) * smoothstep(R * 0.2, R * 0.6, l);
    let w2 = 0.075 * (1.0 - smoothstep(R * 0.5, F * 0.75, l));
    cr = max(cr, smoothstep(w2, w2 * 0.3, net(p * 0.85 + jag * 0.9 + seed) ) * step(0.012, w2));
    let bowl = -smoothstep(R, 0.0, l) * 0.42 + smoothstep(R * 0.7, R, l) * smoothstep(R * 1.7, R * 1.05, l) * 0.3;
    v = vec4f(max(v.x, soil), max(v.y, cr * b[i].z), clamp(v.z + bowl * b[i].z, 0.0, 1.0), 1.0);
  }
  return v;
}
`, [nets]);

export class Marks {
  constructor(renderer, noise) {
    this.renderer = renderer;
    const mk = (size, type, lin = true) => { const t = makeTarget(size, size, { type, mips: false }); t.texture.minFilter = t.texture.magFilter = lin ? THREE.LinearFilter : THREE.NearestFilter; t.texture.wrapS = t.texture.wrapT = THREE.ClampToEdgeWrapping; return t; };
    this.T = [mk(512, THREE.HalfFloatType), mk(512, THREE.HalfFloatType)];
    this.S = [mk(2048, THREE.UnsignedByteType), mk(2048, THREE.UnsignedByteType)];
    // the shared nodes everybody reads; .value is swapped after every pass
    this.trample = texture(this.T[0].texture); this.scar = texture(this.S[0].texture);
    const v4 = (n) => Array.from({ length: n }, () => new THREE.Vector4());
    this.ta = v4(MAXT); this.tb = v4(MAXT); this.sa = v4(MAXS); this.sb = v4(MAXS);
    this.nT = uniform(0, 'int'); this.nS = uniform(0, 'int'); this.keep = uniform(1);
    this.oldT = texture(this.T[0].texture); this.oldS = texture(this.S[0].texture);
    this.passT = makePass(press({ uv: uv(), old: this.oldT, s: sampler(this.oldT), a: uniformArray(this.ta), b: uniformArray(this.tb), n: this.nT, keep: this.keep }));
    const noi = texture(noise);
    this.passS = makePass(tear({ uv: uv(), old: this.oldS, s: sampler(this.oldS), noi, ns: sampler(noi), a: uniformArray(this.sa), b: uniformArray(this.sb), n: this.nS }));
    this.clear();
  }
  clear() {
    this.pend = []; this.cuts = []; this.iT = this.iS = 0;
    const r = this.renderer, was = r.getRenderTarget(), col = r.getClearColor(new THREE.Color()).clone(), al = r.getClearAlpha();
    for (const [list, c] of [[this.T, 0x000000], [this.S, 0x000080]]) for (const t of list) { r.setRenderTarget(t); r.setClearColor(new THREE.Color().setRGB(0, 0, c ? 0.5 : 0, THREE.LinearSRGBColorSpace), 0); r.clear(); }
    r.setRenderTarget(was); r.setClearColor(col, al);
  }
  /** Presses the grass flat between two places. along: true lays it the way of travel. */
  press(x0, z0, x1, z1, reach, strength = 1, along = false) { if (this.pend.length < MAXT) this.pend.push([x0, z0, x1, z1, reach, strength, along ? 1 : 0]); }
  /** Opens the ground between two places: radius of bare earth, reach of the cracks. */
  cut(x0, z0, x1, z1, radius, cracks, strength = 1) { this.cuts.push([x0, z0, x1, z1, radius, cracks, strength, Math.random() * 10]); }
  update(dt) {
    const n = this.pend.length;
    this.pend.forEach((p, i) => { this.ta[i].set(p[0], p[1], p[2], p[3]); this.tb[i].set(p[4], p[5], p[6], 0); });
    this.nT.value = n; this.keep.value = Math.exp(-dt / 14); this.pend.length = 0;
    this.oldT.value = this.T[this.iT].texture; this.iT ^= 1;
    runPass(this.renderer, this.passT, this.T[this.iT]); this.trample.value = this.T[this.iT].texture;
    if (this.cuts.length) {
      const c = this.cuts.splice(0, MAXS);
      c.forEach((p, i) => { this.sa[i].set(p[0], p[1], p[2], p[3]); this.sb[i].set(p[4], p[5], p[6], p[7]); });
      this.nS.value = c.length; this.oldS.value = this.S[this.iS].texture; this.iS ^= 1;
      runPass(this.renderer, this.passS, this.S[this.iS]); this.scar.value = this.S[this.iS].texture;
    }
    this.renderer.setRenderTarget(null);
  }
}
void float; void int;
