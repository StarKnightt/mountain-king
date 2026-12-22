// Dust, chips, sparks, torn grass and spray. The card moves them; a particle is written once, when it is born.
import * as THREE from 'three/webgpu';
import { attribute, varying, storage, instanceIndex, wgslFn, texture, sampler, uniform, vec3, vec4, cameraPosition, cameraViewMatrix, cameraProjectionMatrix, positionWorld } from 'three/tsl';
import { skyLib } from '../world/env.js';
import { LAYER } from '../lib/globals.js';
import { view } from '../core/view.js';

export const KIND = { dust: 0, chip: 1, grass: 2, drop: 3, mist: 4, soil: 5, spark: 6, ember: 7, petal: 8 };
const N = 3600, V = () => new THREE.Vector3(), R = Math.random;
const move = wgslFn(/* wgsl */`
fn fxPos(a: vec4f, b: vec4f, c: vec4f, d: vec4f, q0: vec2f, t: f32, cam: vec3f) -> vec3f {
  var q = q0;
  // a: place, born; b: speed, life; c: size, kind, seed, ground; d: drag, weight, growth, spin
  let age = t - a.w; let u = age / b.w;
  if (age < 0.0 || u >= 1.0) { return vec3f(0.0, -999.0, 0.0); }
  let k = d.x; let e1 = (1.0 - exp(-k * age)) / k;
  // speed dies away in the air, weight pulls to a falling speed
  let vt = -9.81 * d.y / k;
  var p = a.xyz + (b.xyz - vec3f(0.0, vt, 0.0)) * e1 + vec3f(0.0, vt, 0.0) * age;
  let kind = c.y; var size = c.x * (1.0 + d.z * (1.0 - exp(-2.4 * u)));
  let soft = kind < 0.5 || abs(kind - 4.0) < 0.5;
  if (soft) { q *= vec2f(1.25 + 0.5 * fract(c.z * 17.0), 1.0); size *= 1.15; p += vec3f(0.86, 0.10, 0.51) * age * 0.8 + vec3f(sin(c.z * 40.0 + age * 1.3), 0.0, cos(c.z * 57.0 + age * 1.1)) * 0.14 * age; p.y = max(p.y, c.w + size * 0.22); }
  else if (abs(kind - 2.0) < 0.5 || abs(kind - 8.0) < 0.5) { p += vec3f(0.86, 0.0, 0.51) * age * 1.1 + vec3f(sin(age * 5.0 + c.z * 30.0), 0.0, cos(age * 4.3 + c.z * 50.0)) * 0.12; p.y = max(p.y, c.w + 0.05); }
  else { p.y = max(p.y, c.w + 0.02); }
  if (!soft) { size *= smoothstep(1.4, 3.2, length(p - cam)); }
  let vdir = normalize(p - cam); let side = normalize(cross(vdir, vec3f(0.0, 1.0, 0.0))); let up = cross(side, vdir);
  if ((kind > 5.5 && kind < 6.5) || abs(kind - 3.0) < 0.5) { // drawn out along the way it flies
    let v = (b.xyz - vec3f(0.0, vt, 0.0)) * exp(-k * age) + vec3f(0.0, vt, 0.0); let sp = length(v); let dir = v / max(sp, 0.01); let s2 = normalize(cross(dir, vdir));
    let len = size + min(sp, 30.0) * select(0.014, 0.020, kind > 5.5); let w = size * select(0.5, 0.32, kind > 5.5) * (1.0 - u * 0.7);
    return p + dir * q.y * len + s2 * q.x * w;
  }
  if (kind > 6.5 && kind < 7.5) { size *= 1.0 - u; }
  let an = c.z * 6.2831 + d.w * age; let r = vec2f(q.x * cos(an) - q.y * sin(an), q.x * sin(an) + q.y * cos(an));
  if ((!soft && kind < 5.5) || kind > 7.5) { let tilt = 0.35 + 0.65 * abs(sin(age * d.w * 1.3 + c.z * 9.0)); return p + (side * r.x + up * r.y * tilt) * size; }
  return p + (side * r.x + up * r.y) * size;
}
`);
const paint = wgslFn(/* wgsl */`
fn fxCol(q: vec2f, u: f32, kind: f32, seed: f32, wp: vec3f, cam: vec3f, noi: texture_2d<f32>, s: sampler, h: f32, to: vec4f) -> vec4f {
  let l = length(q); let d = normalize(wp - cam); let up = max(1.0 - l * l, 0.0);
  let n1 = textureSampleLevel(noi, s, q * 0.16 + vec2f(seed * 7.1, seed * 3.7 + u * 0.10), 0.0); let n2 = textureSampleLevel(noi, s, q * 0.42 + vec2f(seed * 2.3 - u * 0.1, seed * 9.1), 0.0);
  let side = normalize(cross(d, vec3f(0.0, 1.0, 0.0))); let vv = cross(side, d);
  let nrm = normalize(side * (q.x + (n1.g - 0.5) * 1.1) + vv * (q.y + (n2.g - 0.5) * 1.1) - d * (0.35 + up));
  let sun = clamp(dot(nrm, SUN) * 0.6 + 0.42, 0.0, 1.0); let through = pow(max(dot(d, SUN), 0.0), 5.0);
  if (kind < 0.5 || (kind > 3.5 && kind < 4.5)) {
    let mist = step(3.5, kind);
    // torn by the wind: space is bent first, so no edge is a circle, and what is thin goes first
    let w0 = textureSampleLevel(noi, s, q * 0.055 + vec2f(seed * 5.3, seed * 8.9 - u * 0.05), 1.0).rg - 0.5; let qq = q + w0 * 1.9; let lq = length(qq * vec2f(0.86 + 0.5 * seed, 1.15 - 0.35 * seed));
    let t0 = textureSampleLevel(noi, s, qq * 0.095 + vec2f(seed * 7.1 + u * 0.03, seed * 3.7), 1.5).g; let t1 = textureSampleLevel(noi, s, qq * 0.24 + vec2f(seed * 2.3, seed * 9.1 - u * 0.06), 2.0).b;
    let body = t0 * 0.95 + t1 * 0.35 - lq * lq * 0.52 - 0.22 - u * 0.36;
    let a = smoothstep(0.0, 0.60, body) * (1.0 - smoothstep(0.45, 0.98, l)) * smoothstep(0.0, 0.07, u) * (1.0 - smoothstep(0.30, 1.0, u)) * smoothstep(-0.1, 1.1, h) * 1.35;
    let tone = mix(mix(vec3f(0.43, 0.35, 0.25), vec3f(0.56, 0.485, 0.375), n1.r), vec3f(0.86, 0.92, 0.98), mist);
    let c = tone * (SUNCOL * (sun * 0.25 + through * 0.32) + vec3f(0.25, 0.36, 0.52) * 0.62);
    // the warrior is never lost in it: what drifts between the eye and him thins out, and so does what comes near the lens
    let ray = to.xyz - cam; let L = max(length(ray), 0.1); let rn = ray / L; let along = dot(wp - cam, rn); let off = length(wp - cam - rn * along); let clear1 = to.w * (1.0 - smoothstep(0.9, 3.0, off)) * step(0.0, along) * (1.0 - smoothstep(L - 0.6, L + 0.5, along));
    let top = 0.82 + 0.40 * smoothstep(-0.3, 0.9, q.y + (n1.g - 0.5) * 0.8);   // lit from above, warm and darker below
    return vec4f(c * top, min(a, 1.0) * mix(0.62, 0.42, mist) * smoothstep(1.5, mix(5.0, 9.0, to.w), length(wp - cam)) * (1.0 - 0.80 * clear1));
  }
  if (kind < 1.5) { let e = max(abs(q.x * (1.1 + seed) + q.y * 0.5), abs(q.y - q.x * 0.35)) + (n1.g - 0.5) * 0.7; return vec4f(mix(vec3f(0.15, 0.135, 0.12), vec3f(0.31, 0.275, 0.23), seed) * (0.6 + 0.8 * n2.b) * (SUNCOL * sun * 0.26 + vec3f(0.14, 0.20, 0.30)), step(e, 0.72)); }
  if (kind < 2.5) { return vec4f(mix(vec3f(0.09, 0.15, 0.03), vec3f(0.26, 0.26, 0.07), seed) * (SUNCOL * (sun * 0.3 + through * 0.3) + vec3f(0.12, 0.18, 0.24)), step(abs(q.x), 0.16 * (1.0 - abs(q.y)))); }
  if (kind < 3.5) { return vec4f((vec3f(0.50, 0.66, 0.80) * 0.55 + SUNCOL * (0.08 + through * 0.4)), smoothstep(1.0, 0.2, l) * 0.8 * (1.0 - u * u)); }
  if (kind < 5.5) { let e = length(q * vec2f(1.0, 1.25 + 0.3 * seed)) + (n1.g - 0.5) * 0.55 + (n2.g - 0.5) * 0.22; return vec4f(mix(vec3f(0.105, 0.066, 0.038), vec3f(0.215, 0.145, 0.088), seed) * (0.75 + 0.5 * n2.b) * (SUNCOL * sun * 0.30 + vec3f(0.12, 0.17, 0.25)), smoothstep(0.86, 0.58, e)); }
  if (kind < 6.5) { let a = pow(max(1.0 - abs(q.x), 0.0), 1.5) * smoothstep(1.0, 0.5, abs(q.y)); return vec4f(mix(vec3f(1.0, 0.62, 0.25), vec3f(1.0, 0.20, 0.02), smoothstep(0.05, 0.6, u)) * 9.0 * (1.0 - u) * a, a); }
  if (kind < 7.5) { let a = exp(-l * l * 5.0); return vec4f(vec3f(1.0, 0.50, 0.13) * 9.0 * a * (0.6 + 0.4 * sin(seed * 60.0 + u * 30.0)), a); }
  let pc = select(vec3f(0.80, 0.55, 0.06), select(vec3f(0.62, 0.10, 0.34), vec3f(0.80, 0.78, 0.70), seed > 0.66), seed > 0.33);
  return vec4f(pc * (SUNCOL * (sun * 0.26 + through * 0.2) + vec3f(0.15, 0.2, 0.28)), step(length(q * vec2f(1.5, 1.0)), 0.6));
}
`, [skyLib]);

export class Fx {
  constructor({ noise, heightAt }) {
    this.heightAt = heightAt; this.amount = 1; this.owed = 0; this.now = uniform(0); this.group = new THREE.Group(); this.pools = {};
    for (const [name, add] of [['soft', false], ['hot', true]]) {
      const n = add ? 1400 : N, data = new Float32Array(n * 16), attr = new THREE.StorageBufferAttribute(data, 4), buf = storage(attr, 'vec4', n * 4).toReadOnly(), i = instanceIndex.mul(4);
      for (let k = 0; k < n; k++) data[k * 16 + 3] = -99, data[k * 16 + 7] = 0.01;
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
      const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }), q = attribute('position', 'vec3').xy, a = buf.element(i), b = buf.element(i.add(1)), c = buf.element(i.add(2)), d = buf.element(i.add(3));
      const P = move({ a, b, c, d, q0: q, t: this.now, cam: cameraPosition }); m.positionNode = P;
      const noi = texture(noise), h = varying(P.y.sub(c.w).div(c.x.mul(0.8).add(0.05))), col = paint({ q: varying(q), u: varying(this.now.sub(a.w).div(b.w)), kind: varying(c.y), seed: varying(c.z), wp: positionWorld, cam: cameraPosition, noi, s: sampler(noi), h, to: vec4(view.to, view.near) }).toVar();
      m.colorNode = col.xyz; m.opacityNode = col.w; if (add) m.fog = false;
      const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = add ? 21 : 20; mesh.layers.set(LAYER.NO_REFLECT); mesh.name = 'fx-' + name; this.group.add(mesh); this.pools[name] = { n, data, attr, i: 0, last: -9, mesh };
    }
    void vec3; void vec4; void cameraViewMatrix; void cameraProjectionMatrix;
  }
  add(kind, p, v, life, size, { drag = 1, weight = 1, grow = 0, spin = 0, ground = null } = {}) {
    if (this.amount < 1) { this.owed += this.amount; if (this.owed < 1) return; this.owed--; }
    const P = kind === 6 || kind === 7 ? this.pools.hot : this.pools.soft, o = P.i * 16; P.i = (P.i + 1) % P.n;
    P.data.set([p.x, p.y, p.z, this.now.value, v.x, v.y, v.z, life, size, kind, R(), ground ?? this.heightAt(p.x, p.z), drag, weight, grow, spin], o); P.attr.needsUpdate = true;
  }
  burst(kind, n, p, spread, dir, speed, cone, life, size, o) {
    const a = _a, b = _b; for (let i = 0; i < n; i++) { a.set(R() - 0.5, R() - 0.5, R() - 0.5).normalize(); b.copy(dir).addScaledVector(a, cone).normalize().multiplyScalar(speed * (0.35 + R() * 0.9)); a.multiplyScalar(spread * R()).add(p); if (o?.flat) a.y = p.y; this.add(kind, a, b, life * (0.6 + R() * 0.7), size * (0.55 + R() * 0.9), { ...o, spin: (o?.spin ?? 1) * (R() - 0.5) * 2 }); }
  }
  /** A ring of dust rolling outward along the ground. */
  ring(p, n, r, speed, size, life) { const a = _a, b = _b; for (let i = 0; i < n; i++) { const an = (i / n) * 6.283 + R() * 0.3, c = Math.cos(an), s = Math.sin(an); a.set(p.x + c * r, 0, p.z + s * r); a.y = this.heightAt(a.x, a.z) + 0.2; b.set(c * speed * (0.7 + R() * 0.6), 0.7 + R() * 1.6, s * speed * (0.7 + R() * 0.6)); this.add(0, a, b, life * (0.7 + R() * 0.6), size * (0.7 + R() * 0.7), { drag: 2.6, weight: 0.0, grow: 2.2, spin: (R() - 0.5) * 0.7 }); } }
  // ---- what happens
  footfall(p, power) { this.ring(p, Math.round(16 * power), 1.1, 5 * power, 0.75, 1.7); this.burst(5, 14 * power, p, 1.2, UP, 4 * power, 0.9, 1.1, 0.06, { drag: 0.4, weight: 1, spin: 5 }); this.burst(2, 26 * power, p, 1.6, UP, 3.6 * power, 1.1, 1.8, 0.10, { drag: 1.6, weight: 0.32, spin: 6 }); }
  slam(x0, z0, x1, z1) {
    const p = _c, d = _d, L = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / L, nz = (x1 - x0) / L;
    for (let i = 0; i < 46; i++) { const u = R() ** 0.7, s = R() < 0.5 ? -1 : 1; p.set(x0 + (x1 - x0) * u, 0, z0 + (z1 - z0) * u); p.y = this.heightAt(p.x, p.z) + 0.2; d.set(nx * s * (3 + R() * 8), 1.5 + R() * 6, nz * s * (3 + R() * 8)); this.add(0, p, d, 1.6 + R() * 1.7, 0.7 + R() * 0.9, { drag: 2.4, weight: 0.05, grow: 2.3, spin: (R() - 0.5) * 0.8 }); }
    for (let i = 0; i < 170; i++) { const u = R(), s = R() < 0.5 ? -1 : 1; p.set(x0 + (x1 - x0) * u, 0, z0 + (z1 - z0) * u); p.y = this.heightAt(p.x, p.z) + 0.1; d.set(nx * s * R() * 5 + (R() - 0.5) * 3, 3 + R() * 9, nz * s * R() * 5 + (R() - 0.5) * 3); const k = i % 5; this.add(k < 2 ? 5 : k === 2 ? 1 : 2, p, d, 1.2 + R() * 1.1, k < 2 ? 0.05 + R() * 0.12 : k === 2 ? 0.03 + R() * 0.07 : 0.11, { drag: k > 2 ? 1.5 : 0.25, weight: k > 2 ? 0.4 : 1, spin: (R() - 0.5) * 16 }); }
    for (let i = 0; i < 14; i++) { p.set(x0 + (x1 - x0) * R(), 0, z0 + (z1 - z0) * R()); p.y = this.heightAt(p.x, p.z) + 0.3; d.set((R() - 0.5) * 6, 3 + R() * 4, (R() - 0.5) * 6); this.add(8, p, d, 2.4 + R(), 0.045, { drag: 1.8, weight: 0.22, spin: 6 }); }
  }
  /** Steel on stone. n: away from the stone, along: the way the blade goes. */
  strike(p, n, along, power) {
    const d = _e.copy(n).multiplyScalar(0.7).addScaledVector(along, 0.8).normalize();
    this.burst(6, Math.round(26 * power), p, 0.05, d, 9 * power, 0.75, 0.42, 0.030, { drag: 1.6, weight: 0.8 }); this.burst(1, Math.round(16 * power), p, 0.12, d, 5.5 * power, 0.8, 0.9, 0.034, { drag: 0.5, weight: 1, spin: 12 });
    this.burst(0, Math.round(3 * power), p, 0.10, d, 2.6, 0.8, 0.6, 0.12, { drag: 3, weight: 0.0, grow: 2.6 }); this.burst(7, Math.round(7 * power), p, 0.15, n, 1.6, 1.0, 1.0, 0.035, { drag: 1.2, weight: -0.08 });
  }
  parry(p, dir) { this.burst(6, 120, p, 0.06, dir, 15, 1.2, 0.6, 0.040, { drag: 1.7, weight: 0.7 }); this.burst(6, 40, p, 0.06, UP, 9, 1.4, 0.9, 0.032, { drag: 0.9, weight: 0.9 }); this.burst(1, 26, p, 0.2, dir, 8, 1.1, 1.0, 0.05, { drag: 0.5, weight: 1, spin: 14 }); this.burst(0, 5, p, 0.3, dir, 4, 1.1, 0.8, 0.22, { drag: 3, weight: 0, grow: 2.6 }); }
  crumble(p, n, power) { this.burst(1, Math.round(18 * power), p, 0.5 * power, n, 3.4, 1.0, 1.3, 0.07, { drag: 0.3, weight: 1, spin: 10 }); this.burst(0, Math.round(7 * power), p, 0.5 * power, n, 1.8, 1.0, 1.3, 0.45, { drag: 2.4, weight: 0.1, grow: 2.2 }); }
  splash(p, power) { this.burst(3, Math.round(60 * power), p, 0.5 * power, UP, 6.5 * power, 0.7, 0.95, 0.045, { drag: 0.5, weight: 1 }); this.burst(4, Math.round(9 * power), p, 0.6 * power, UP, 2.4, 0.9, 1.3, 0.5 * power, { drag: 2.2, weight: 0.12, grow: 1.8 }); }
  /** The clock starts again: nothing may be left hanging in the air. */
  clear() { for (const P of Object.values(this.pools)) { for (let k = 0; k < P.n; k++) { P.data[k * 16 + 3] = -99; P.data[k * 16 + 7] = 0.01; } P.attr.needsUpdate = true; } }
  update(time) { this.now.value = time; }
}
const _a = V(), _b = V(), _c = V(), _d = V(), _e = V(), UP = new THREE.Vector3(0, 1, 0);

/** One thin clean arc left in the air by an edge. */
export class Trail {
  constructor({ color, inner = 0.6, life = 0.12, bright = 1, max = 26 }) {
    Object.assign(this, { inner, life, max }); this.pts = []; const g = this.geo = new THREE.BufferGeometry(); this.pa = new THREE.BufferAttribute(new Float32Array(max * 4 * 2 * 3), 3); this.ua = new THREE.BufferAttribute(new Float32Array(max * 4 * 2 * 2), 2); this.pa.setUsage(THREE.DynamicDrawUsage); this.ua.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.pa); g.setAttribute('uv', this.ua); const idx = []; for (let i = 0; i < max * 4 - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx); g.setDrawRange(0, 0);
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), u = attribute('uv', 'vec2'); m.fog = false; m.colorNode = vec3(...color).mul(bright); m.opacityNode = u.x.oneMinus().pow(1.6).mul(u.y.pow(3).mul(0.92).add(0.03)).mul(u.y.smoothstep(1.0, 0.965));
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 22; this.mesh.layers.set(LAYER.NO_REFLECT);
  }
  push(a, b, t) { this.live = true; const [P, Q] = this.pts; if (Q && t - Q.t < 0.0080) { P.a.copy(a).lerp(b, this.inner); P.b.copy(b); P.t = t; return; } this.pts.unshift({ a: a.clone().lerp(b, this.inner), b: b.clone(), t }); if (this.pts.length > this.max) this.pts.pop(); }
  /** a, b: the edge as it is drawn now, while it cuts */
  update(t, a = null, b = null) {
    if (a && this.live && this.pts.length) { const P = this.pts[0], k = [P.a.clone(), P.b.clone(), P.t]; P.a.copy(a).lerp(b, this.inner); P.b.copy(b); P.t = t; this.live = false; this.update(t); this.live = true; P.a.copy(k[0]); P.b.copy(k[1]); P.t = k[2]; return; }
    while (this.pts.length && t - this.pts[this.pts.length - 1].t > this.life) this.pts.pop(); const P = this.pts, n = P.length; let k = 0; if (n > 1) for (let i = 0; i < n - 1; i++) for (let s = 0; s < 4; s++) { const f = s / 4, p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(n - 1, i + 2)]; for (const [e, y] of [['a', 0], ['b', 1]]) { const o = k * 3; for (const [j, c] of [[0, 'x'], [1, 'y'], [2, 'z']]) { const a = p0[e][c], b = p1[e][c], d = p2[e][c], g = p3[e][c]; this.pa.array[o + j] = 0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - g) * f * f + (3 * b - a - 3 * d + g) * f * f * f); } this.ua.array[k * 2] = Math.min(1, (t - (p1.t + (p2.t - p1.t) * f)) / this.life); this.ua.array[k * 2 + 1] = y; k++; } }
    this.geo.setDrawRange(0, Math.max(0, (k / 2 - 1) * 6)); this.pa.needsUpdate = this.ua.needsUpdate = true;
  }
}
