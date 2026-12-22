// Red wool on a frame of points: falls, swings, wraps round the legs, lifts in the wind and in the air of a blow.
import * as THREE from 'three/webgpu';
import { attribute, varying, vec3, vec4, float, wgslFn, texture, sampler, normalize, transformNormalToView, positionWorld, faceDirection } from 'three/tsl';
import { ThinMaterial } from '../lib/shading.js';

const a = new THREE.Vector3(), b = new THREE.Vector3();
export class Cloth {
  /** cols x rows points; pin(i, u) gives the resting place of the top row, bone it hangs on; size: width top, width bottom, length */
  constructor({ cols, rows, pins, bone, width, length, drag = 1.1, heavy = 1, tail = false }) {
    Object.assign(this, { cols, rows, pins, bone, drag, heavy, tail, long: length }); const n = this.n = cols * rows;
    this.p = new Float32Array(n * 3); this.o = new Float32Array(n * 3); this.c = [];
    const w = (r) => width[0] + (width[1] - width[0]) * (r / (rows - 1)) ** 0.8, id = (i, r) => r * cols + i, L = length / (rows - 1);
    for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
      if (i < cols - 1) this.c.push(id(i, r), id(i + 1, r), w(r) / (cols - 1), 1);
      if (r < rows - 1) { this.c.push(id(i, r), id(i, r + 1), L, 1); if (i < cols - 1) { const dd = Math.hypot(w(r) / (cols - 1), L); this.c.push(id(i, r), id(i + 1, r + 1), dd, 0.45, id(i + 1, r), id(i, r + 1), dd, 0.45); } }
      if (r < rows - 2) this.c.push(id(i, r), id(i, r + 2), L * 2, 0.10); if (i < cols - 2) this.c.push(id(i, r), id(i + 2, r), (w(r) / (cols - 1)) * 2, 0.05);
    }
    // drawn finer than it is reckoned
    const S = this.fine = 2, C = this.fc = (cols - 1) * S + 1, R = this.fr = (rows - 1) * S + 1, uv = [], idx = [];
    for (let r = 0; r < R; r++) for (let i = 0; i < C; i++) uv.push(i / (C - 1), r / (R - 1));
    for (let r = 0; r < R - 1; r++) for (let i = 0; i < C - 1; i++) { const q = r * C + i; idx.push(q, q + C, q + 1, q + 1, q + C, q + C + 1); }
    this.geo = new THREE.BufferGeometry(); this.pa = new THREE.BufferAttribute(new Float32Array(C * R * 3), 3); this.na = new THREE.BufferAttribute(new Float32Array(C * R * 3), 3); this.pa.setUsage(THREE.DynamicDrawUsage); this.na.setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('position', this.pa); this.geo.setAttribute('normal', this.na); this.geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); this.geo.setIndex(idx); this.ready = false; this.acc = 0; this.air = new THREE.Vector3();
  }
  hang(rig) {
    for (let i = 0; i < this.cols; i++) { const q = this.pins[i]; rig.point(this.bone, q[0], q[1], q[2], a); this.pinned ??= new Float32Array(this.cols * 3); this.pinned.set([a.x, a.y, a.z], i * 3); }
  }
  /** Puts it straight down his back. */
  settle(rig, heightAt) {
    this.hang(rig); const f = b.set(0, 0, -1).applyQuaternion(rig.rot); let y = 0;
    for (let r = 0; r < this.rows; r++) for (let i = 0; i < this.cols; i++) { const o = (r * this.cols + i) * 3, u = r / (this.rows - 1); y = this.pinned[i * 3 + 1] - u * this.long * 0.97; this.p[o] = this.pinned[i * 3] * 1 + f.x * (0.10 + u * 0.25); this.p[o + 1] = y; this.p[o + 2] = this.pinned[i * 3 + 2] + f.z * (0.10 + u * 0.25); }
    this.o.set(this.p); this.ready = true; void heightAt;
  }
  update(dt, rig, bodies, wind, time, heightAt) {
    if (!this.ready) this.settle(rig, heightAt);
    const old = this.pinned.slice(); this.hang(rig); const far = Math.hypot(this.pinned[0] - old[0], this.pinned[1] - old[1], this.pinned[2] - old[2]); if (far > 1.2) { this.settle(rig, heightAt); }
    this.acc = Math.min(this.acc + dt, 0.05); const h = 1 / 120, steps = Math.floor(this.acc / h); this.acc -= steps * h; const now = this.pinned.slice();
    for (let s = 1; s <= steps; s++) { const k = s / steps; for (let i = 0; i < now.length; i++) this.pinned[i] = old[i] + (now[i] - old[i]) * k; this.carry(old, now, steps); this.step(h, bodies, wind, time + s * h, heightAt); }
    this.pinned.set(now); for (let i = 0; i < this.cols; i++) for (let q = 0; q < 3; q++) this.p[i * 3 + q] = now[i * 3 + q];
    this.draw();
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
    const { p, cols, rows, fine: S, fc: C, fr: R } = this, P = this.pa.array, N = this.na.array;
    const at = (i, r, e) => p[(Math.min(rows - 1, Math.max(0, r)) * cols + Math.min(cols - 1, Math.max(0, i))) * 3 + e], cr = (y0, y1, y2, y3) => (-y0 + 9 * y1 + 9 * y2 - y3) / 16;
    for (let r = 0; r < R; r++) for (let i = 0; i < C; i++) {
      const gi = Math.floor(i / S), gr = Math.floor(r / S), hi = i % S, hr = r % S, o = (r * C + i) * 3;
      for (let e = 0; e < 3; e++) { const row = (rr) => (hi ? cr(at(gi - 1, rr, e), at(gi, rr, e), at(gi + 1, rr, e), at(gi + 2, rr, e)) : at(gi, rr, e)); P[o + e] = hr ? cr(row(gr - 1), row(gr), row(gr + 1), row(gr + 2)) : row(gr); }
    }
    for (let r = 0; r < R; r++) for (let i = 0; i < C; i++) {
      const l = (r * C + Math.max(0, i - 1)) * 3, m = (r * C + Math.min(C - 1, i + 1)) * 3, u = (Math.max(0, r - 1) * C + i) * 3, d = (Math.min(R - 1, r + 1) * C + i) * 3, o = (r * C + i) * 3;
      const ax = P[m] - P[l], ay = P[m + 1] - P[l + 1], az = P[m + 2] - P[l + 2], bx = P[d] - P[u], by = P[d + 1] - P[u + 1], bz = P[d + 2] - P[u + 2]; let nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax; const q = Math.hypot(nx, ny, nz) || 1; N[o] = nx / q; N[o + 1] = ny / q; N[o + 2] = nz / q;
    }
    this.pa.needsUpdate = this.na.needsUpdate = true;
  }
}
export function capeMaterial({ noise, sun, trim = 1 }) {
  const m = new ThinMaterial({ side: THREE.DoubleSide, roughness: 0.92, metalness: 0 }), uv = varying(attribute('uv', 'vec2')), noi = texture(noise), n = normalize(varying(attribute('normal', 'vec3')));
  const f = wgslFn(/* wgsl */`
fn capeCol(uv: vec2f, noi: texture_2d<f32>, s: sampler, trim: f32) -> vec4f {
  let a = textureSample(noi, s, uv * vec2f(0.7, 0.9)); let b = textureSample(noi, s, uv * vec2f(4.0, 5.0)); let c = textureSample(noi, s, uv * vec2f(14.0, 16.0));
  var col = mix(vec3f(0.265, 0.013, 0.009), vec3f(0.135, 0.006, 0.006), a.g);
  col *= 0.80 + 0.36 * b.b + 0.10 * (c.g - 0.5);
  // a woven border, half worn off
  let y = uv.y; let band = smoothstep(0.900, 0.905, y) * smoothstep(0.945, 0.940, y); let zig = abs(fract(uv.x * 26.0) - 0.5) * 2.0; let line1 = smoothstep(0.30, 0.18, abs((y - 0.922) / 0.019 - (zig * 1.3 - 0.65)));
  let edge = smoothstep(0.885, 0.888, y) * smoothstep(0.895, 0.892, y) + smoothstep(0.950, 0.953, y) * smoothstep(0.960, 0.957, y);
  col = mix(col, vec3f(0.62, 0.42, 0.16), clamp(band * line1 + edge, 0.0, 1.0) * smoothstep(0.30, 0.55, b.g + 0.15) * trim * 0.85);
  // mud at the hem
  col = mix(col, vec3f(0.15, 0.085, 0.05), smoothstep(0.80, 1.05, y + (a.b - 0.5) * 0.3) * 0.55 * trim);
  // frayed
  let hem = 1.0 - (0.018 + 0.05 * pow(b.g, 2.0) + 0.02 * c.b) * trim; return vec4f(col, step(y, hem));
}
fn capeNor(uv: vec2f, n: vec3f, noi: texture_2d<f32>, s: sampler) -> vec3f { let a = textureSample(noi, s, uv * vec2f(3.0, 2.0)).xyz - 0.5; let c = textureSample(noi, s, uv * vec2f(22.0, 26.0)).xyz - 0.5; return normalize(n + a * 0.30 + c * 0.24); }
`);
  const c = f({ uv, noi, s: sampler(noi), trim: float(trim) }).toVar(), g = wgslFn('fn capeN2(uv: vec2f, n: vec3f, noi: texture_2d<f32>, s: sampler) -> vec3f { return capeNor(uv, n, noi, s); }', [f]);
  m.colorNode = vec4(c.xyz, c.w); m.alphaTest = 0.5; m.normalNode = transformNormalToView(g({ uv, n, noi, s: sampler(noi) })).mul(faceDirection);
  m.thin = { transmit: c.xyz.mul(vec3(1.3, 0.6, 0.45)).mul(0.16), wrap: 0.4, skySheen: 0.5 }; m.shadowSide = THREE.DoubleSide; void sun; void positionWorld; void b;
  return m;
}
