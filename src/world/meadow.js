// The meadow: every blade is placed by the graphics card. The processor only says which squares of ground are in view.
// Three lots of blades lie over one another: thick near you, thinner to forty metres, tufts to a hundred and thirty.
import * as THREE from 'three/webgpu';
import { wgslFn, texture, sampler, attribute, varying, vec3, vec4, float, storage, instanceIndex, positionWorld, transformNormalToView, normalize, cameraPosition, uniform, uniformArray, dot, max, pow, smoothstep, mix, uint } from 'three/tsl';
import { BladeMaterial } from '../lib/shading.js';
import { LAYER } from '../lib/globals.js';
import { view } from '../core/view.js';
import { SUN, ENV } from './sun_env.js';

export const meadowTint = wgslFn(/* wgsl */`
// the greens of the meadow at a place. Ground and blades both ask here, so far grass melts into the hill behind it
fn meadowTint(xz: vec2f, noi: texture_2d<f32>, s: sampler) -> vec3f {
  let turned = vec2f(xz.x + xz.y * 2.0, xz.x * 2.0 - xz.y);
  let tA = textureSampleLevel(noi, s, turned / 420.0, 0.0);
  let n256 = textureSampleLevel(noi, s, xz / 256.0, 0.0);
  let n32 = textureSampleLevel(noi, s, xz / 37.0, 0.0);
  var g = mix(vec3f(0.168, 0.232, 0.040), vec3f(0.092, 0.158, 0.028), smoothstep(0.35, 0.7, tA.r));
  g = mix(g, vec3f(0.262, 0.250, 0.074), smoothstep(0.50, 0.78, n256.g * 0.6 + tA.g * 0.4) * 0.65);
  return mix(g, vec3f(0.056, 0.110, 0.026), smoothstep(0.55, 0.8, n32.r) * 0.5);
}
`);

const common = wgslFn(/* wgsl */`
fn h2(p: vec2f) -> vec4f { // four numbers for a blade, always the same for the same place
  var q = vec4u(bitcast<u32>(p.x), bitcast<u32>(p.y), bitcast<u32>(p.x + p.y * 1.37), 77u);
  q = q * 1664525u + 1013904223u; q.x += q.y * q.w; q.y += q.z * q.x; q.z += q.x * q.y; q.w += q.y * q.z; q ^= q >> vec4u(16u);
  q.x += q.y * q.w; q.y += q.z * q.x; q.z += q.x * q.y; q.w += q.y * q.z;
  return vec4f(q >> vec4u(8u)) / 16777216.0;
}
fn gusts(xz: vec2f, t: f32, noi: texture_2d<f32>, s: sampler) -> f32 {
  let d = vec2f(0.86, 0.51) * t;
  let a = textureSampleLevel(noi, s, (xz - d * 6.5) / 96.0, 0.0).g; let b = textureSampleLevel(noi, s, (xz - d * 9.0) / 27.0 + vec2f(0.37, 0.61), 0.0).g;
  return clamp((a * 0.72 + b * 0.28 - 0.36) * 2.7, 0.0, 1.0);
}
// push of a blow: rings of air running outward. w: place, age, power
fn blast(xz: vec2f, w: array<vec4f, 4>) -> vec2f {
  var o = vec2f(0.0);
  for (var i = 0; i < 4; i++) {
    let d = xz - w[i].xy; let l = length(d); let r = w[i].z * 26.0; let e = (l - r) / 3.2;
    o += d / max(l, 0.1) * exp(-e * e) * w[i].w * exp(-l / 22.0) * step(0.001, w[i].z);
  }
  return o;
}
`);

/** Place and shape of one blade. */
const bladePos = wgslFn(/* wgsl */`
fn bladePos(tile: vec4f, id: u32, v: vec2f, lot4: vec4f, cam: vec3f, t: f32, near: texture_2d<f32>, noi: texture_2d<f32>, s: sampler, ns: sampler, tram: texture_2d<f32>, ts: sampler, scar: texture_2d<f32>, w: array<vec4f, 4>, to: vec4f) -> vec3f {
  // lot4: blades per side of a square, reach, width, height
  let per = u32(lot4.x); let cell = tile.z / lot4.x; let g = vec2f(f32(id % per), f32(id / per));
  let base = tile.xy + g * cell; let h = h2(base + vec2f(lot4.y, tile.z)); let h1 = h2(base + 91.7);
  let xz = base + h.xy * cell;
  let dist = length(xz - cam.xz);
  let nr = textureSampleLevel(near, s, xz / 220.0 + 0.5, 0.0);
  let far1 = 1.0 - smoothstep(lot4.y * 0.62, lot4.y * 0.97, dist + (h.z - 0.5) * lot4.y * 0.3);
  let clump = textureSampleLevel(noi, ns, xz / 13.0, 0.0); let patch1 = textureSampleLevel(noi, ns, xz / 71.0, 0.0);
  let sc = textureSampleLevel(scar, ts, xz / 128.0 + 0.5, 0.0);
  let inside = step(max(abs(xz.x), abs(xz.y)), 63.0);
  let torn = max(smoothstep(0.2, 0.55, sc.r), smoothstep(0.3, 0.6, sc.g)) * inside;
  let grow = smoothstep(0.18 + h.w * 0.5, 0.42 + h.w * 0.5, nr.y) * (1.0 - torn) * far1;
  var H = lot4.w * (0.42 + 0.85 * clump.g * clump.r * 2.0 + 0.35 * h1.x) * (0.55 + 0.75 * smoothstep(0.3, 0.75, patch1.g)) * mix(0.60, 1.15, smoothstep(30.0, 56.0, length(xz))) * grow;
  { let ab = to.xz - cam.xz; let q = clamp(dot(xz - cam.xz, ab) / max(dot(ab, ab), 0.01), 0.0, 1.0); let off = length(xz - cam.xz - ab * q); let clear1 = mix(cam.y, to.y - 0.75, q) - nr.x - 0.06; H = mix(H, min(H, max(clear1, 0.10)), to.w * (1.0 - smoothstep(0.35, 0.80, off)) * step(0.02, q) * (1.0 - smoothstep(0.80, 0.95, q))); }
  if (H < 0.03) { return vec3f(xz.x, -50.0, xz.y); }
  let yaw = h.w * 6.2831853; let side = vec2f(cos(yaw), sin(yaw)); let face = vec2f(-side.y, side.x);
  let tr = textureSampleLevel(tram, ts, xz / 128.0 + 0.5, 0.0) * inside;
  let gu = gusts(xz, t, noi, ns);
  let fl = sin(t * (3.0 + h1.y * 2.2) + h1.x * 40.0) * 0.045 * (0.5 + gu);
  let sw = sin(dot(xz, vec2f(0.86, 0.51)) * 0.5 - t * 2.6 + h1.x * 2.0) * 0.07;
  // lean is an angle: own habit, wind, a blow, and being trodden on
  var lean = face * (0.16 + 0.42 * h1.z) + vec2f(0.86, 0.51) * (gu * 0.62 + sw + fl) + blast(xz, w) * 1.5;
  lean = mix(lean, tr.xy * 1.45 + face * 0.12, clamp(tr.z * 1.1, 0.0, 1.0));
  let a = min(length(lean), 1.42); let dir = lean / max(length(lean), 1e-3);
  // bend grows along the blade like a bow
  let u = v.x; let th = a * (0.35 + 0.65 * u); let len = u * H;
  let out1 = len * sin(th * 0.82); let up = len * cos(th * 0.82) + 0.012;
  let wide = lot4.z * (0.7 + 0.6 * h1.w) * mix(1.0, 2.3, smoothstep(4.0, lot4.y, dist)) * pow(1.0 - u, 0.62) * (0.6 + 0.4 * smoothstep(0.0, 0.25, u));
  let p = xz + dir * out1 + side * v.y * wide;
  return vec3f(p.x, nr.x - 0.03 + up, p.y);
}
`, [common]);

/** Colour (rgb) and how far down in the shade of the others (a). */
const bladeCol = wgslFn(/* wgsl */`
fn bladeCol(tile: vec4f, id: u32, v: vec2f, lot4: vec4f, noi: texture_2d<f32>, ns: sampler, t: f32) -> vec4f {
  let per = u32(lot4.x); let cell = tile.z / lot4.x; let g = vec2f(f32(id % per), f32(id / per));
  let base = tile.xy + g * cell; let h = h2(base + vec2f(lot4.y, tile.z)); let h1 = h2(base + 91.7);
  let xz = base + h.xy * cell;
  var c = meadowTint(xz, noi, ns);
  let dry = step(0.86, h1.w) * 0.7 + 0.25 * smoothstep(0.55, 0.8, textureSampleLevel(noi, ns, xz / 13.0, 0.0).b);
  c = mix(c, vec3f(0.36, 0.30, 0.12), dry);
  c *= 0.78 + 0.5 * h1.y;
  let u = v.x;
  c = mix(c * vec3f(0.34, 0.40, 0.42), c * mix(vec3f(1.0), vec3f(1.42, 1.28, 1.05), u), smoothstep(0.0, 0.62, u));
  // gusts turn the pale undersides up
  c *= 1.0 + 0.35 * gusts(xz, t, noi, ns) * u;
  return vec4f(c, mix(0.30, 1.0, smoothstep(0.0, 0.75, u)));
}
`, [common, meadowTint]);

const flowerPos = wgslFn(/* wgsl */`
fn flowerPos(tile: vec4f, id: u32, p0: vec3f, kind: vec2f, lot4: vec4f, cam: vec3f, t: f32, near: texture_2d<f32>, noi: texture_2d<f32>, s: sampler, ns: sampler, tram: texture_2d<f32>, ts: sampler, scar: texture_2d<f32>, w: array<vec4f, 4>) -> vec3f {
  let per = u32(lot4.x); let cell = tile.z / lot4.x; let g = vec2f(f32(id % per), f32(id / per));
  let base = tile.xy + g * cell; let h = h2(base + 17.3); let h1 = h2(base + 53.1);
  let xz = base + h.xy * cell; let dist = length(xz - cam.xz);
  let nr = textureSampleLevel(near, s, xz / 220.0 + 0.5, 0.0);
  let drift = textureSampleLevel(noi, ns, xz / 41.0 + 0.13, 0.0); let small = textureSampleLevel(noi, ns, xz / 9.0, 0.0);
  let here = smoothstep(0.46, 0.66, drift.r * 0.6 + small.g * 0.4) * 0.85 + 0.09;
  let sc = textureSampleLevel(scar, ts, xz / 128.0 + 0.5, 0.0); let inside = step(max(abs(xz.x), abs(xz.y)), 63.0);
  let far1 = 1.0 - smoothstep(lot4.y * 0.7, lot4.y * 0.98, dist + (h.z - 0.5) * lot4.y * 0.3);
  let ok = step(h.w, here) * step(0.5, nr.y) * far1 * (1.0 - step(0.3, max(sc.r, sc.g) * inside));
  if (ok < 0.05) { return vec3f(xz.x, -50.0, xz.y); }
  let H = (0.26 + 0.32 * h1.x) * ok;
  let tr = textureSampleLevel(tram, ts, xz / 128.0 + 0.5, 0.0) * inside;
  let gu = gusts(xz, t, noi, ns);
  var lean = vec2f(h1.y - 0.5, h1.z - 0.5) * 0.5 + vec2f(0.86, 0.51) * (gu * 0.5 + sin(t * 2.4 + h1.x * 30.0) * 0.06) + blast(xz, w) * 1.4;
  lean = mix(lean, tr.xy * 1.4, clamp(tr.z, 0.0, 1.0));
  let a = min(length(lean), 1.35); let dir = lean / max(length(lean), 1e-3);
  let big = mix(1.0, lot4.z, smoothstep(6.0, lot4.y, dist)) * (0.75 + 0.5 * h1.w);
  let root = vec3f(xz.x, nr.x - 0.02, xz.y);
  let ax = vec3f(dir.x * sin(a), cos(a), dir.y * sin(a));
  if (kind.x < 0.5) { let u = p0.y; let th = a * u; return root + vec3f(dir.x * sin(th), cos(th), dir.y * sin(th)) * H * u + vec3f(p0.x * 0.006 * big, 0.0, p0.x * 0.004 * big); }
  // the head looks up and a little to the sun
  let n = normalize(ax + vec3f(-0.45, 0.25, 0.25)); let tx = normalize(cross(n, vec3f(0.3, 0.1, 1.0))); let tz = cross(tx, n);
  let yaw = h1.w * 6.28; let q = vec2f(p0.x * cos(yaw) - p0.z * sin(yaw), p0.x * sin(yaw) + p0.z * cos(yaw));
  let type1 = floor(textureSampleLevel(noi, ns, xz / 63.0 + 0.4, 0.0).g * 6.0 + h1.y * 1.1);
  let cup = select(0.25, 1.3, fract(type1 * 0.5) > 0.25);
  let r = 0.052 * big * lot4.w;
  return root + vec3f(dir.x * sin(a), cos(a), dir.y * sin(a)) * H + (tx * q.x + tz * q.y + n * p0.y * cup) * r;
}
fn flowerCol(tile: vec4f, id: u32, kind: vec2f, lot4: vec4f, noi: texture_2d<f32>, ns: sampler) -> vec4f {
  let per = u32(lot4.x); let cell = tile.z / lot4.x; let g = vec2f(f32(id % per), f32(id / per));
  let base = tile.xy + g * cell; let h = h2(base + 17.3); let h1 = h2(base + 53.1); let xz = base + h.xy * cell;
  if (kind.x < 0.5) { return vec4f(0.09, 0.15, 0.035, 0.5); }
  let type1 = floor(textureSampleLevel(noi, ns, xz / 63.0 + 0.4, 0.0).g * 6.0 + h1.y * 1.1);
  var c = vec3f(0.86, 0.80, 0.68); var eye = vec3f(0.80, 0.42, 0.03);                       // ox-eye
  if (type1 == 1.0) { c = vec3f(0.88, 0.52, 0.03); eye = vec3f(0.62, 0.26, 0.02); }         // arnica
  if (type1 == 2.0) { c = vec3f(0.86, 0.60, 0.05); eye = vec3f(0.80, 0.50, 0.03); }         // buttercup
  if (type1 == 3.0) { c = vec3f(0.62, 0.10, 0.34); eye = vec3f(0.75, 0.50, 0.35); }         // campion
  if (type1 == 4.0) { c = vec3f(0.20, 0.17, 0.72); eye = vec3f(0.65, 0.60, 0.80); }         // bellflower
  if (type1 >= 5.0) { c = vec3f(0.80, 0.09, 0.035); eye = vec3f(0.08, 0.02, 0.02); }        // poppy
  c *= 0.8 + 0.4 * h1.z;
  return vec4f(mix(eye, c, smoothstep(0.25, 0.42, kind.y)), 1.0);
}
`, [common]);

function bladeGeo(seg) {
  const v = [], idx = [];
  for (let i = 0; i < seg; i++) v.push(i / seg, -0.5, 0, i / seg, 0.5, 0);
  v.push(1, 0, 0);
  for (let i = 0; i < seg - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const t = (seg - 1) * 2; idx.push(t, t + 1, t + 2);
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx);
  return g;
}
function flowerGeo(near) {
  const p = [], k = [], idx = []; let n = 0;
  if (near) { for (let i = 0; i <= 3; i++) { p.push(-1, i / 3, 0, 1, i / 3, 0); k.push(0, 0, 0, 0); if (i < 3) idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); n += 2; } }
  const petals = near ? 9 : 5, c = n; p.push(0, 0.02, 0); k.push(1, 0); n++;
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2, w = (Math.PI / petals) * (near ? 0.86 : 0.8);
    const pt = (r, b, y) => { p.push(Math.cos(a + b) * r, y, Math.sin(a + b) * r); k.push(1, r); return n++; };
    const a0 = pt(0.34, -w, 0.05), a1 = pt(0.34, w, 0.05);
    idx.push(c, a1, a0);
    if (near) { const b0 = pt(0.92, -w * 0.8, 0.30), b1 = pt(0.92, w * 0.8, 0.30), t = pt(1.05, 0, 0.34); idx.push(a0, a1, b0, a1, b1, b0, b0, b1, t); }
    else { const b0 = pt(0.80, -w * 0.82, 0.22), b1 = pt(0.80, w * 0.82, 0.22), t = pt(1.08, 0, 0.27); idx.push(a0, a1, b0, a1, b1, b0, b0, b1, t); }
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aKind', new THREE.Float32BufferAttribute(k, 2)); g.setIndex(idx);
  return g;
}

/** A step that visits every blade of a square once, in no visible order. */
const gcd = (a, b) => (b ? gcd(b, a % b) : a), coprime = (n) => { let k = Math.max(1, Math.round(n * 0.618)); while (gcd(k, n) !== 1) k++; return k; };

export class Meadow {
  constructor({ land, textures, marks, time, amount = 1 }) {
    this.group = new THREE.Group(); this.lots = [];
    this.air = Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0)); this.nextAir = 0;
    const near = texture(land.nearMap), noi = texture(textures.noise), s = sampler(near), ns = sampler(noi), tram = marks.trample, ts = sampler(tram), scar = marks.scar, w = uniformArray(this.air);
    const cam = this.cam = uniform(new THREE.Vector3());
    const lot = (geo, tile, per, reach, width, height, flowers) => {
      const most = Math.ceil((Math.PI * (reach + tile) ** 2) / (tile * tile) * 0.62) + 24;
      const data = new Float32Array(most * 4), attr = new THREE.StorageBufferAttribute(data, 4), tiles = storage(attr, 'vec4', most).toReadOnly();
      const n = per * per, some = uniform(n, 'uint'), stride = uint(coprime(n)), T = tiles.element(instanceIndex.div(some)), id = instanceIndex.mod(some).mul(stride).mod(n), thick = uniform(1), lot4 = flowers ? vec4(per, reach, width, height) : vec4(per, reach, thick.mul(width), height), v = attribute('position', 'vec3');
      const m = new BladeMaterial({ side: THREE.DoubleSide });
      let col, u;
      if (flowers) {
        const kind = attribute('aKind', 'vec2');
        m.positionNode = flowerPos({ tile: T, id, p0: v, kind, lot4, cam, t: time, near, noi, s, ns, tram, ts, scar, w });
        const f = wgslFn('fn flowerCol2(tile: vec4f, id: u32, kind: vec2f, lot4: vec4f, noi: texture_2d<f32>, ns: sampler) -> vec4f { return flowerCol(tile, id, kind, lot4, noi, ns); }', [flowerPos]);
        col = varying(f({ tile: T, id, kind, lot4, noi, ns })); u = float(0.9);
        m.normalNode = transformNormalToView(vec3(-0.25, 0.95, 0.12));
        m.colorNode = col.xyz;
        m.thin = { transmit: col.xyz.mul(0.35), wrap: 0.3, sky: vec3(...ENV.mid).mul(0.42) };
      } else {
        m.positionNode = bladePos({ tile: T, id, v: v.xy, lot4, cam, t: time, near, noi, s, ns, tram, ts, scar, w, to: vec4(view.to, view.near) });
        col = varying(bladeCol({ tile: T, id, v: v.xy, lot4, noi, ns, t: time })); u = varying(v.x);
        // the field is lit as one rough surface: mostly up, a little toward where each blade leans
        const hh = varying(wgslFn('fn bn(tile: vec4f, id: u32, lot4: vec4f) -> vec3f { let per = u32(lot4.x); let b = tile.xy + vec2f(f32(id % per), f32(id / per)) * tile.z / lot4.x; let h = h2(b + vec2f(lot4.y, tile.z)); let y = h.w * 6.2831853; return normalize(vec3f(-sin(y) * 0.55, 1.0, cos(y) * 0.55)); }', [common])({ tile: T, id, lot4 }));
        m.normalNode = transformNormalToView(normalize(hh));
        m.colorNode = col.xyz;
        const into = pow(max(dot(normalize(positionWorld.sub(cameraPosition)), vec3(...SUN)), 0), 4);
        m.thin = {
          transmit: col.xyz.mul(vec3(1.5, 1.2, 0.45)).mul(pow(u, 1.6)).mul(0.55), wrap: 0.3, depth: mix(float(0.34), float(1), smoothstep(0.05, 0.75, u)),
          sky: vec3(...ENV.mid).mul(0.40), rim: col.xyz.mul(vec3(1.6, 1.25, 0.5)).mul(into).mul(pow(u, 2.5)).mul(0.3),
        };
        m.aoNode = col.w;
      }
      m.receivedShadowPositionNode = positionWorld.add(vec3(0, 0.05, 0));
      geo.instanceCount = 0;
      const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.layers.set(LAYER.NO_REFLECT); mesh.name = flowers ? 'flowers' : 'grass';
      this.group.add(mesh); this.lots.push({ geo, tile, reach, n, all: n, some, thick, flowers, max: most, data, attr, mesh });
    };
    const q = Math.sqrt(amount);
    lot(bladeGeo(5), 3, Math.round(37 * q), 15, 0.0125, 0.62);
    lot(bladeGeo(3), 5, Math.round(30 * q), 44, 0.018, 0.60);
    lot(bladeGeo(2), 12, Math.round(25 * q), 135, 0.045, 0.62);
    lot(flowerGeo(true), 4, amount < 0.6 ? 10 : 11, amount < 0.6 ? 16 : 20, 1.5, 1, true);
    lot(flowerGeo(false), 10, amount < 0.6 ? 10 : 13, amount < 0.6 ? 80 : 110, amount < 0.6 ? 3.0 : 2.6, 1, true);
    this.box = new THREE.Box3(); this.fr = new THREE.Frustum(); this.m4 = new THREE.Matrix4();
  }
  /** Share of the blades that is drawn. The rest grow a little broader, so the field stays closed. */
  detail(k) { for (const L of this.lots) { L.n = Math.max(1, Math.round(L.all * k)); L.some.value = L.n; L.thick.value = Math.min(1.7, k ** -0.55); } }
  /** A ring of air from a blow. */
  gust(x, z, power) { this.air[this.nextAir].set(x, z, 0.002, power); this.nextAir = (this.nextAir + 1) % 4; }
  update(camera, dt) {
    for (const a of this.air) if (a.z > 0) { a.z += dt; a.w *= Math.exp(-dt * 1.1); if (a.z > 3) a.set(0, 0, 0, 0); }
    camera.updateMatrixWorld();
    this.fr.setFromProjectionMatrix(this.m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem);
    const cx = camera.position.x, cz = camera.position.z; this.cam.value.copy(camera.position);
    for (const L of this.lots) {
      const { tile, reach } = L, i0 = Math.floor((cx - reach) / tile), i1 = Math.floor((cx + reach) / tile), j0 = Math.floor((cz - reach) / tile), j1 = Math.floor((cz + reach) / tile); let k = 0;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1 && k < L.max; i++) {
        const x = i * tile, z = j * tile, dx = Math.max(x - cx, 0, cx - x - tile), dz = Math.max(z - cz, 0, cz - z - tile);
        if (dx * dx + dz * dz > reach * reach || Math.abs(x + tile / 2) > 108 || Math.abs(z + tile / 2) > 108) continue;
        this.box.min.set(x - 0.8, -3, z - 0.8); this.box.max.set(x + tile + 0.8, 6, z + tile + 0.8);
        if (!this.fr.intersectsBox(this.box)) continue;
        L.data[k * 4] = x; L.data[k * 4 + 1] = z; L.data[k * 4 + 2] = tile; k++;
      }
      L.geo.instanceCount = k * L.n; L.mesh.visible = k > 0; L.attr.needsUpdate = true;
    }
  }
}
