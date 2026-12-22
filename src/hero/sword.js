// The traveller's sword: a plain broad blade, ground by hand, with a shallow channel down the middle.
import * as THREE from 'three/webgpu';
import { starLib } from './material.js';
import { attribute, mix, varying, vec3, float, wgslFn, texture, sampler, uniform, normalize, transformNormalToView, normalLocal, transformNormal } from 'three/tsl';
export const BLADE = 0.98;      // from the fist to the point

export function heroSword(noise, glint = uniform(0)) {
  const pos = [], nor = [], kind = [], idx = []; let n = 0; const v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  /** Skin over rings of points, flat faces. rings: [y, [[x, z], ...]] */
  const loft = (rings, k, close = true) => {
    for (let j = 0; j < rings.length - 1; j++) { const [y0, r0] = rings[j], [y1, r1] = rings[j + 1], m = r0.length; for (let i = 0; i < (close ? m : m - 1); i++) { const p = [r0[i], r0[(i + 1) % m], r1[(i + 1) % m], r1[i]], y = [y0, y0, y1, y1]; const P = p.map((q, e) => [q[0], y[e], q[1]]); a.set(P[1][0] - P[0][0], 0, P[1][2] - P[0][2]); b.set(P[3][0] - P[0][0], y1 - y0, P[3][2] - P[0][2]); v.crossVectors(b, a); if (v.lengthSq() < 1e-14) { a.set(P[2][0] - P[3][0], 0, P[2][2] - P[3][2]); v.crossVectors(b, a); } v.normalize(); for (const q of P) { pos.push(...q); nor.push(v.x, v.y, v.z); kind.push(k); } idx.push(n, n + 2, n + 1, n, n + 3, n + 2); n += 4; } }
  };
  const section = (w, t, f) => [[w, 0], [w * 0.45, t], [w * 0.22, t - f], [-w * 0.22, t - f], [-w * 0.45, t], [-w, 0], [-w * 0.45, -t], [-w * 0.22, -t + f], [w * 0.22, -t + f], [w * 0.45, -t]];
  const L = [[0.075, 0.0275, 0.0042, 0.0014], [0.35, 0.0262, 0.0038, 0.0014], [0.66, 0.0245, 0.0033, 0.0010], [0.80, 0.0232, 0.0030, 0.0], [0.90, 0.0190, 0.0025, 0.0], [0.955, 0.0105, 0.0018, 0.0], [BLADE, 0.0006, 0.0004, 0.0]];
  loft(L.map(([y, w, t, f]) => [y, section(w, t, f)]), 0);
  const oct = (rx, rz, m = 10) => Array.from({ length: m }, (_, i) => { const q = -(i / m) * Math.PI * 2; return [Math.cos(q) * rx, Math.sin(q) * rz]; });
  // guard with drooping ends, grip bound in leather, wheel pommel
  for (const s of [-1, 1]) { const C = 14, st = [[0, 0.0120, 0.0115], [0.25, 0.0098, 0.0094], [0.62, 0.0080, 0.0076], [0.80, 0.0082, 0.0078], [0.86, 0.0116, 0.0108], [0.93, 0.0128, 0.0120], [0.99, 0.0108, 0.0100], [1.025, 0.0060, 0.0055], [1.03, 0.0001, 0.0001]], base = n; // tapering arms that end in worn knobs
    st.forEach(([f, ry, rz], j) => { const nx = [0, 0.05, 0, -0.35, -0.5, 0, 0.5, 0.9, 1][j] * s; for (let i = 0; i < C; i++) { const q = (i / C) * Math.PI * 2, y = Math.cos(q), z = Math.sin(q), l = Math.hypot(1, nx); pos.push(s * f * 0.106, 0.066 + f * f * 0.016 + y * ry, z * rz); nor.push(nx / l * (j === 8 ? 9 : 1), y / l, z / l); kind.push(1); n++; } });
    for (let j = 0; j < st.length - 1; j++) for (let i = 0; i < C; i++) { const k = (i + 1) % C, A = base + j * C, B = A + C; if (s > 0) idx.push(A + i, B + k, B + i, A + i, A + k, B + k); else idx.push(A + i, B + i, B + k, A + i, B + k, A + k); } }
  // a boss in the middle of the guard, both sides, to carry his sign
  for (const s of [-1, 1]) { const C = 28, c = [0, 0.069, s * 0.0155], base = n; pos.push(...c); nor.push(0, 0, s); kind.push(1); n++; for (const [r, z, nz] of [[0.0155, 0.0155, 1], [0.0168, 0.0142, 0.7], [0.0172, 0.004, 0.02]]) for (let i = 0; i < C; i++) { const q = (i / C) * Math.PI * 2, x = Math.cos(q), y = Math.sin(q), l = Math.hypot(1 - nz, nz); pos.push(x * r, 0.069 + y * r, s * z); nor.push((x * (1 - nz)) / l, (y * (1 - nz)) / l, (s * nz) / l); kind.push(1); n++; } for (let i = 0; i < C; i++) { const j = (i + 1) % C, A = base + 1; idx.push(base, A + i, A + j); for (const o of [0, C]) idx.push(A + o + i, A + o + C + i, A + o + j, A + o + j, A + o + C + i, A + o + C + j); } }
  const grip = []; for (let i = 0; i <= 16; i++) { const f = i / 16; grip.push([0.058 - f * 0.150, oct(0.0148 + 0.0012 * Math.sin(f * 50) + 0.002 * Math.sin(f * Math.PI), 0.0118 + 0.001 * Math.sin(f * 50))]); } loft(grip.reverse(), 2);
  loft([[-0.142, oct(0.004, 0.003)], [-0.138, oct(0.018, 0.010)], [-0.120, oct(0.027, 0.0125)], [-0.102, oct(0.018, 0.011)], [-0.092, oct(0.010, 0.009)]], 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1)); g.setIndex(idx);
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide }), p = varying(attribute('position', 'vec3')), k = varying(attribute('aKind', 'float')), noi = texture(noise), heat = uniform(0);
  const c = wgslFn(/* wgsl */`
fn swordCol(p: vec3f, k: f32, noi: texture_2d<f32>, s: sampler) -> vec4f {
  let a = textureSample(noi, s, vec2f(p.x * 3.0 + p.z, p.y * 0.55)); let b = textureSample(noi, s, vec2f(p.x * 30.0, p.y * 1.6)); let scr = textureSample(noi, s, vec2f(p.x * 5.0 + p.y * 2.0, p.y * 18.0)).b;
  let fine1 = textureSample(noi, s, vec2f(p.x * 9.0 + p.z * 7.0, p.y * 8.0));
  if (k > 1.5) { let w = abs(fract((p.y + atan2(p.z, p.x) * 0.0022) / 0.0125) - 0.5) * 2.0; return vec4f(mix(vec3f(0.045, 0.024, 0.014), vec3f(0.135, 0.075, 0.040), fine1.g * 0.6 + a.g * 0.3) * mix(0.22, 1.0, smoothstep(1.0, 0.72, w)), 0.62 + 0.2 * fine1.b); }
  if (k > 0.5) { return vec4f(mix(vec3f(0.36, 0.34, 0.325), vec3f(0.115, 0.088, 0.070), smoothstep(0.42, 0.72, fine1.g)) * (0.75 + 0.5 * fine1.b), 0.36 + 0.34 * fine1.g); }
  var c = mix(vec3f(0.33, 0.345, 0.365), vec3f(0.47, 0.48, 0.50), b.g); c = mix(c, vec3f(0.20, 0.175, 0.155), smoothstep(0.50, 0.78, a.g) * 0.6); c = mix(c, vec3f(0.13, 0.12, 0.115), smoothstep(0.009, 0.004, abs(p.x)) * 0.45); c = mix(c, vec3f(0.75), smoothstep(0.70, 0.80, scr) * 0.35);
  let edge = smoothstep(0.013, 0.024, abs(p.x));
  return vec4f(mix(c, vec3f(0.86, 0.90, 0.95), edge * 0.6), 0.29 + 0.18 * a.b + 0.10 * scr - edge * 0.06);
}`)({ p, k, noi, s: sampler(noi) }).toVar();
  const st = wgslFn('fn guardStar(p: vec3f, k: f32) -> f32 { if (k < 0.5 || k > 1.5 || abs(p.z) < 0.0145 || p.y < 0.04) { return 0.0; } return starShape(vec2f(p.x, -(p.y - 0.071)), 0.0112); }', [starLib])({ p, k }).toVar();
  m.colorNode = mix(c.xyz, vec3(0.72, 0.73, 0.76), st.mul(0.9)).mul(st.mul(st.oneMinus()).mul(3).oneMinus()); m.roughnessNode = mix(c.w, float(0.2), st); m.metalnessNode = k.greaterThan(1.5).select(0, 0.96); m.emissiveNode = vec3(1, 0.55, 0.2).mul(heat).add(vec3(1, 0.96, 0.86).mul(st).mul(glint).mul(7)); m.userData.heat = heat;
  const mesh = new THREE.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.frustumCulled = false;
  return mesh;
}
void float; void normalize; void transformNormalToView; void normalLocal; void transformNormal;
