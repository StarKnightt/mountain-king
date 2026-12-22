// Red wool on a frame of points: falls, swings, wraps round the legs, lifts in the wind and in the air of a blow.
import * as THREE from 'three/webgpu';
import { attribute, varying, vec3, vec4, float, wgslFn, texture, sampler, normalize, transformNormalToView, positionWorld, faceDirection } from 'three/tsl';
import { ThinMaterial } from '../lib/shading.js';

const a = new THREE.Vector3(), b = new THREE.Vector3();
export class Cloth {
  /** cols x rows points; pin(i, u) gives the resting place of the top row, bone it hangs on; size: width top, width bottom, length */
  constructor({ cols, rows, pins, bone, width, length, drag = 1.1, heavy = 1, tail = false, holds = [], lay = null }) {
    Object.assign(this, { cols, rows, pins, bone, drag, heavy, tail, holds, lay, long: length }); const n = this.n = cols * rows;
    this.p = new Float32Array(n * 3); this.o = new Float32Array(n * 3); this.p0 = new Float32Array(n * 3); this.shown = new Float32Array(n * 3); this.c = [];
    const w = (r) => width[0] + (width[1] - width[0]) * (r / (rows - 1)) ** 0.8, id = (i, r) => r * cols + i, L = length / (rows - 1);
    for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
      if (i < cols - 1) this.c.push(id(i, r), id(i + 1, r), w(r) / (cols - 1), 1);
      if (r < rows - 1) { this.c.push(id(i, r), id(i, r + 1), L, 1); if (i < cols - 1) { const dd = Math.hypot(w(r) / (cols - 1), L); this.c.push(id(i, r), id(i + 1, r + 1), dd, 0.45, id(i + 1, r), id(i, r + 1), dd, 0.45); } }
      if (r < rows - 2) this.c.push(id(i, r), id(i, r + 2), L * 2, 0.10); if (i < cols - 2) this.c.push(id(i, r), id(i + 2, r), (w(r) / (cols - 1)) * 2, 0.05);
    }
    // drawn finer than it is reckoned
    const S = this.fine = 3, C = this.fc = (cols - 1) * S + 1, R = this.fr = (rows - 1) * S + 1, uv = [], idx = [];
    for (let r = 0; r < R; r++) for (let i = 0; i < C; i++) uv.push(i / (C - 1), r / (R - 1));
    for (let r = 0; r < R - 1; r++) for (let i = 0; i < C - 1; i++) { const q = r * C + i; idx.push(q, q + C, q + 1, q + 1, q + C, q + C + 1); }
    // folds pressed into the wool where it is gathered; they run down it and lose themselves
    this.fold = new Float32Array(C * R); for (let r = 0; r < R; r++) for (let i = 0; i < C; i++) { const u = i / (C - 1), v = r / (R - 1), k = Math.min(1, Math.min(u, 1 - u) * 14); this.fold[r * C + i] = tail ? 0 : k * (Math.sin(u * 61 + Math.sin(v * 3.1 + u * 9) * 1.3) * 0.0165 * (0.55 + 0.45 * Math.sin(u * 17 + 1)) * (1 - 0.35 * v) + Math.sin(u * 127 + v * 4 + Math.sin(u * 23) * 2) * 0.0050 * (1 - 0.6 * v)); }
    this.geo = new THREE.BufferGeometry(); this.pa = new THREE.BufferAttribute(new Float32Array(C * R * 3), 3); this.na = new THREE.BufferAttribute(new Float32Array(C * R * 3), 3); this.pa.setUsage(THREE.DynamicDrawUsage); this.na.setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('position', this.pa); this.geo.setAttribute('normal', this.na); this.geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); this.geo.setIndex(idx); this.ready = false; this.acc = 0; this.air = new THREE.Vector3();
  }
  hang(rig) {
    for (let i = 0; i < this.cols; i++) { const q = this.pins[i]; rig.point(this.bone, q[0], q[1], q[2], a); this.pinned ??= new Float32Array(this.cols * 3); this.pinned.set([a.x, a.y, a.z], i * 3); }
  }
  /** Puts it straight down his back, or as laid, and lets it fall into place. */
  settle(rig, heightAt) {
    if (this.lay) { this.hang(rig); for (let r = 0; r < this.rows; r++) for (let i = 0; i < this.cols; i++) { const q = this.lay(i / (this.cols - 1), r / (this.rows - 1), this.pins[i]); rig.point(this.bone, q[0], q[1], q[2], a); this.p.set([a.x, a.y, a.z], (r * this.cols + i) * 3); } this.o.set(this.p); this.ready = true; this.fresh = 70; return; }
    this.hang(rig); const f = b.set(0, 0, -1).applyQuaternion(rig.rot); let y = 0;
    for (let r = 0; r < this.rows; r++) for (let i = 0; i < this.cols; i++) { const o = (r * this.cols + i) * 3, u = r / (this.rows - 1); y = this.pinned[i * 3 + 1] - u * this.long * 0.97; this.p[o] = this.pinned[i * 3] * 1 + f.x * (0.10 + u * 0.25); this.p[o + 1] = y; this.p[o + 2] = this.pinned[i * 3 + 2] + f.z * (0.10 + u * 0.25); }
    this.o.set(this.p); this.ready = true; void heightAt;
  }
  /** He has been set down somewhere else: the cloth comes with him as it hangs. */
  along(rig) { const t = new THREE.Quaternion().copy(rig.rot).multiply(this.root.q.clone().invert()); for (const A of [this.p, this.o]) for (let q = 0; q < A.length; q += 3) { a.set(A[q], A[q + 1], A[q + 2]).sub(this.root.p).applyQuaternion(t).add(rig.pos); A[q] = a.x; A[q + 1] = a.y; A[q + 2] = a.z; } }
  update(dt, rig, bodies, wind, time, heightAt) {
    const first = !this.ready; if (first) this.settle(rig, heightAt);
    const last = this.pinned.slice(); this.hang(rig); const far = Math.hypot(this.pinned[0] - last[0], this.pinned[1] - last[1], this.pinned[2] - last[2]); if (far > 1.2) { if (this.root && !first) this.along(rig); else this.settle(rig, heightAt); } (this.root ??= { p: new THREE.Vector3(), q: new THREE.Quaternion() }).p.copy(rig.pos); this.root.q.copy(rig.rot);
    this.at ??= new Float32Array(this.holds.length * 3); this.holds.forEach((h, k) => { rig.point(h.bone, h.p[0], h.p[1], h.p[2], a); this.at.set([a.x, a.y, a.z], k * 3); });
    if (this.fresh) { const n = Math.min(this.fresh, this.laid ? 4 : this.fresh); this.fresh -= n; this.laid = true;   // only while loading all of it at once: later it settles over a few steps
      for (let k = 0; k < n; k++) { this.step(1 / 120, bodies, wind, time, heightAt); if (k % 3 === 0) for (let q = this.cols * 3; q < this.p.length; q++) this.o[q] = this.p[q] - (this.p[q] - this.o[q]) * 0.6; } }
    // its own clock: when time runs slow a step of the fight is less than a step of the cloth. what is shown lies between its last two
    if (first || far > 1.2) { this.hung = this.pinned.slice(); this.hung0 = this.pinned.slice(); this.p0.set(this.p); this.acc = 0; }
    this.acc = Math.min(this.acc + dt, 0.05); const h = 1 / 120, steps = Math.floor(this.acc / h + 1e-6), now = this.pinned.slice(), old = this.hung; this.acc = Math.max(0, this.acc - steps * h);
    for (let s = 1; s <= steps; s++) { const k = s / steps; if (s === steps) { this.p0.set(this.p); this.hung0.set(this.pinned); } for (let i = 0; i < now.length; i++) this.pinned[i] = old[i] + (now[i] - old[i]) * k; this.carry(old, now, steps); this.step(h, bodies, wind, time + s * h, heightAt); }
    this.pinned.set(now); if (steps) { this.hung.set(now); for (let i = 0; i < this.cols * 3; i++) this.p[i] = now[i]; }
    const u = Math.min(1, this.acc / h), m = this.cols * 3; for (let e = 0; e < 3; e++) { let d = 0; for (let i = e; i < m; i += 3) d += now[i] - (this.hung0[i] + (this.hung[i] - this.hung0[i]) * u); d /= this.cols; for (let q = e; q < this.p.length; q += 3) this.shown[q] = q < m ? now[q] : this.p0[q] + (this.p[q] - this.p0[q]) * u + d; }
    if (!this.unseen) this.draw();
  }
  /** The air close behind him goes along with him: the cloth takes over part of his own movement. */
  carry(old, now, steps) { const m = this.cols; for (let e = 0; e < 3; e++) { let d = 0; for (let i = 0; i < m; i++) d += now[i * 3 + e] - old[i * 3 + e]; d *= (this.tail ? 0.45 : 0.62) / m / steps; for (let q = m * 3 + e; q < this.p.length; q += 3) { this.p[q] += d; this.o[q] += d; } } }
  step(h, bodies, wind, time, heightAt) {
    const { p, o, cols, rows, n } = this, g = -9.81 * h * h, dr = Math.exp(-h * this.drag);
    for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
      const k = r * cols + i, q = k * 3; if (r === 0) { for (let e = 0; e < 3; e++) { o[q + e] = p[q + e]; p[q + e] = this.pinned[q + e]; } continue; }
      const vx = p[q] - o[q], vy = p[q + 1] - o[q + 1], vz = p[q + 2] - o[q + 2]; o[q] = p[q]; o[q + 1] = p[q + 1]; o[q + 2] = p[q + 2];
      // air pushes on the face of the cloth, unevenly
      const l = i > 0 ? k - 1 : k, m = i < cols - 1 ? k + 1 : k, u = k - cols, d = r < rows - 1 ? k + cols : k;
      const ax = p[m * 3] - p[l * 3], ay = p[m * 3 + 1] - p[l * 3 + 1], az = p[m * 3 + 2] - p[l * 3 + 2], bx = p[d * 3] - p[u * 3], by = p[d * 3 + 1] - p[u * 3 + 1], bz = p[d * 3 + 2] - p[u * 3 + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      const tw = 0.55 + 0.45 * Math.sin(time * 2.3 + p[q] * 3.1 + p[q + 1] * 4.0) + 0.35 * Math.sin(time * 5.9 + p[q + 1] * 9 + p[q + 2] * 5);
      const wx = wind.x * tw + this.air.x - vx / h, wy = wind.y * tw + this.air.y - vy / h, wz = wind.z * tw + this.air.z - vz / h, push = (wx * nx + wy * ny + wz * nz) * (this.tail ? 5.5 : 2.7) / this.heavy;
      p[q] += vx * dr + nx * push * h * h; p[q + 1] += vy * dr + g + ny * push * h * h; p[q + 2] += vz * dr + nz * push * h * h;
    }
    const c = this.c;
    for (let it = 0; it < 7; it++) {
      for (let k = 0; k < c.length; k += 4) {
        const i = c[k] * 3, j = c[k + 1] * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6; let f = ((l - c[k + 2]) / l) * c[k + 3];
        if (c[k + 3] < 0.2 && l > c[k + 2]) continue; const pi = c[k] < cols ? 0 : 1, pj = c[k + 1] < cols ? 0 : 1, w = pi + pj; if (!w) continue; f /= w;
        p[i] += dx * f * pi; p[i + 1] += dy * f * pi; p[i + 2] += dz * f * pi; p[j] -= dx * f * pj; p[j + 1] -= dy * f * pj; p[j + 2] -= dz * f * pj;
      }
      for (let k = 0; k < this.holds.length; k++) { const h = this.holds[k], q = h.k * 3; for (let e = 0; e < 3; e++) p[q + e] += (this.at[k * 3 + e] - p[q + e]) * h.s; }
      if (it % 3 === 2 || it === 6) for (let k = cols; k < n; k++) {
        const q = k * 3;
        for (const B of bodies) { // capsules: a, b, radius
          const ex = B.b.x - B.a.x, ey = B.b.y - B.a.y, ez = B.b.z - B.a.z, fx = p[q] - B.a.x, fy = p[q + 1] - B.a.y, fz = p[q + 2] - B.a.z, t = Math.min(1, Math.max(0, (fx * ex + fy * ey + fz * ez) / (ex * ex + ey * ey + ez * ez + 1e-9)));
          const gx = fx - ex * t, gy = fy - ey * t, gz = fz - ez * t, l2 = gx * gx + gy * gy + gz * gz; if (l2 < B.r * B.r) { const l = Math.sqrt(l2) || 1e-6, m = (B.r - l) / l; p[q] += gx * m; p[q + 1] += gy * m; p[q + 2] += gz * m; o[q] += (p[q] - o[q]) * 0.12; o[q + 2] += (p[q + 2] - o[q + 2]) * 0.12; }
        }
      }
    }
    for (let k = cols; k < n; k++) { const q = k * 3, y = this.floor ?? (this.floor = heightAt(p[q], p[q + 2])); void y; const fl = this.ground + 0.03; if (p[q + 1] < fl) { p[q + 1] = fl; o[q] = p[q] - (p[q] - o[q]) * 0.4; o[q + 2] = p[q + 2] - (p[q + 2] - o[q + 2]) * 0.4; } }
  }
  draw() {
    const { shown: p, cols, rows, fine: S, fc: C, fr: R } = this, P = this.pa.array, N = this.na.array;
    const at = (i, r, e) => p[(Math.min(rows - 1, Math.max(0, r)) * cols + Math.min(cols - 1, Math.max(0, i))) * 3 + e], cr = (y0, y1, y2, y3, t) => { const t2 = t * t, t3 = t2 * t; return 0.5 * (2 * y1 + (y2 - y0) * t + (2 * y0 - 5 * y1 + 4 * y2 - y3) * t2 + (3 * y1 - y0 - 3 * y2 + y3) * t3); };
    for (let r = 0; r < R; r++) for (let i = 0; i < C; i++) {
      const gi = Math.floor(i / S), gr = Math.floor(r / S), hi = i % S, hr = r % S, o = (r * C + i) * 3;
      for (let e = 0; e < 3; e++) { const row = (rr) => (hi ? cr(at(gi - 1, rr, e), at(gi, rr, e), at(gi + 1, rr, e), at(gi + 2, rr, e), hi / S) : at(gi, rr, e)); P[o + e] = hr ? cr(row(gr - 1), row(gr), row(gr + 1), row(gr + 2), hr / S) : row(gr); }
    }
    this.normals(C, R, P, N); if (!this.tail) { for (let k = 0; k < this.fold.length; k++) { const f = this.fold[k], o = k * 3; P[o] += N[o] * f; P[o + 1] += N[o + 1] * f; P[o + 2] += N[o + 2] * f; } this.normals(C, R, P, N); }
    this.pa.needsUpdate = this.na.needsUpdate = true;
  }
  normals(C, R, P, N) {
    for (let r = 0; r < R; r++) for (let i = 0; i < C; i++) {
      const l = (r * C + Math.max(0, i - 1)) * 3, m = (r * C + Math.min(C - 1, i + 1)) * 3, u = (Math.max(0, r - 1) * C + i) * 3, d = (Math.min(R - 1, r + 1) * C + i) * 3, o = (r * C + i) * 3;
      const ax = P[m] - P[l], ay = P[m + 1] - P[l + 1], az = P[m + 2] - P[l + 2], bx = P[d] - P[u], by = P[d + 1] - P[u + 1], bz = P[d + 2] - P[u + 2]; let nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax; const q = Math.hypot(nx, ny, nz) || 1; N[o] = nx / q; N[o + 1] = ny / q; N[o + 2] = nz / q;
    }
  }
}
export function capeMaterial({ noise, sun, trim = 1 }) {
  const m = new ThinMaterial({ side: THREE.DoubleSide, roughness: 0.92, metalness: 0 }), uv = varying(attribute('uv', 'vec2')), noi = texture(noise), n = normalize(varying(attribute('normal', 'vec3')));
  const f = wgslFn(/* wgsl */`
fn capeCol(uv: vec2f, noi: texture_2d<f32>, s: sampler, trim: f32) -> vec4f {
  let a = textureSample(noi, s, uv * vec2f(0.7, 0.9)); let b = textureSample(noi, s, uv * vec2f(4.0, 5.0)); let c = textureSample(noi, s, uv * vec2f(14.0, 16.0));
  var col = mix(vec3f(0.330, 0.016, 0.011), vec3f(0.205, 0.009, 0.008), a.g);
  col *= 0.80 + 0.36 * b.b + 0.10 * (c.g - 0.5);
  col *= 0.90 + 0.16 * smoothstep(0.35, 0.65, textureSample(noi, s, uv * vec2f(60.0, 1.6)).g);
  let fo = sin(uv.x * 61.0 + sin(uv.y * 3.1 + uv.x * 9.0) * 1.3) * (0.55 + 0.45 * sin(uv.x * 17.0 + 1.0)); col *= 0.50 + 0.72 * smoothstep(-0.95, 0.75, fo); let fo2 = sin(uv.x * 127.0 + uv.y * 4.0 + sin(uv.x * 23.0) * 2.0); col *= 0.84 + 0.22 * smoothstep(-0.8, 0.8, fo2);
  // coarse wool: thread over thread, and thicker threads here and there
  let tw = vec2f(uv.x * mix(0.80, 1.75, uv.y), uv.y * 1.24) * 420.0; let tf = clamp(1.0 - (fwidth(tw.x) + fwidth(tw.y)) * 0.9, 0.0, 1.0); let thread = sin((tw.x + tw.y) * 3.14159) * 0.5 + 0.5; col *= mix(0.88, 0.66 + 0.44 * thread + 0.24 * (c.r - 0.5), tf); let slub = textureSample(noi, s, uv * vec2f(5.0, 90.0)).b; col *= 0.88 + 0.24 * smoothstep(0.35, 0.70, slub);
  // rubbed pale along the folds that stand out, and at the edges
  let worn = smoothstep(0.55, 1.0, fo) * smoothstep(0.42, 0.70, b.g) * 0.42 + smoothstep(0.030, 0.0, min(uv.x, 1.0 - uv.x)) * 0.35; col = mix(col, vec3f(0.400, 0.062, 0.042), worn);
  // a woven border, half worn off: along the hem and up both open edges. measured in metres
  let W = mix(0.80, 1.75, pow(uv.y, 0.8)); let H = 1.24; let eh = (1.0 - uv.y) * H - 0.045; let ex = min(uv.x, 1.0 - uv.x) * W - 0.012; let side = ex < eh; let d = min(ex, eh); let along = select(uv.x * W, uv.y * H, side);
  let zig = abs(fract(along / 0.052) - 0.5) * 2.0; let z1 = 0.014 + zig * 0.026; let on = smoothstep(0.0036, 0.0018, abs(d - z1)) + smoothstep(0.0024, 0.0010, abs(d - 0.0045)) * 0.9 + smoothstep(0.0022, 0.0008, abs(d - 0.050)) * 0.7; let thr = 0.72 + 0.28 * sin(along * 2600.0);
  col = mix(col, vec3f(0.560, 0.360, 0.115) * thr, clamp(on, 0.0, 1.0) * smoothstep(0.26, 0.48, b.g + 0.14) * trim * 0.92);
  // mud at the hem
  col = mix(col, vec3f(0.15, 0.085, 0.05), smoothstep(0.82, 1.06, uv.y + (a.b - 0.5) * 0.3) * 0.50 * trim);
  // torn: long rips from the hem, threads, a few holes
  let rip = textureSample(noi, s, vec2f(uv.x * 5.0, 0.31)).g; let teeth = textureSample(noi, s, vec2f(uv.x * 34.0, uv.y * 0.6)).b; let hem = 1.0 - (0.006 + 0.16 * pow(smoothstep(0.42, 0.78, rip), 1.5) + 0.060 * teeth * teeth + 0.050 * pow(textureSample(noi, s, vec2f(uv.x * 118.0, uv.y * 0.35 + 0.4)).g, 2.0) + 0.016 * c.b) * trim; var hole = 0.0; for (var i = 0; i < 6; i++) { let f = f32(i); let hq = vec2f(fract(f * 0.377 + 0.19), 0.66 + 0.22 * fract(f * 0.618)); let hd = (uv - hq) * vec2f(110.0, 34.0) * (0.8 + 0.5 * fract(f * 0.71)); hole = max(hole, step(length(hd) + (c.g - 0.5) * 0.9, 0.42)); } hole *= trim; let sidecut = 0.0015 + 0.004 * c.g;
  return vec4f(col, step(uv.y, hem) * (1.0 - hole) * step(sidecut, min(uv.x, 1.0 - uv.x)));
}
fn capeNor(uv: vec2f, n: vec3f, noi: texture_2d<f32>, s: sampler) -> vec3f { let a = textureSample(noi, s, uv * vec2f(3.0, 2.0)).xyz - 0.5; let c = textureSample(noi, s, uv * vec2f(22.0, 26.0)).xyz - 0.5; let tw = vec2f(uv.x * mix(0.80, 1.75, uv.y), uv.y * 1.24) * 420.0; let tf = clamp(1.0 - (fwidth(tw.x) + fwidth(tw.y)) * 0.9, 0.0, 1.0); return normalize(n + a * 0.42 + c * 0.40 + vec3f(cos((tw.x + tw.y) * 3.14159), 0.4 * sin(tw.y * 3.14159), 0.0) * 0.20 * tf); }
`);
  const c = f({ uv, noi, s: sampler(noi), trim: float(trim) }).toVar(), g = wgslFn('fn capeN2(uv: vec2f, n: vec3f, noi: texture_2d<f32>, s: sampler) -> vec3f { return capeNor(uv, n, noi, s); }', [f]);
  m.colorNode = vec4(c.xyz, c.w); m.alphaTest = 0.5; m.normalNode = transformNormalToView(g({ uv, n, noi, s: sampler(noi) })).mul(faceDirection);
  m.thin = { transmit: c.xyz.mul(vec3(1.3, 0.6, 0.45)).mul(0.30), wrap: 0.9, skySheen: 0.5, fill: 2.7 }; m.shadowSide = THREE.DoubleSide; void sun; void positionWorld; void b;
  return m;
}
