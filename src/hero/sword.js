// The traveller's sword: a plain broad blade, ground by hand, with a shallow channel down the middle.
import * as THREE from 'three/webgpu';
import { starLib, starShape3, starMaterial } from './material.js';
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
  { // many short lengths, so that the edge can carry its nicks
    const at = (y) => { let i = 0; while (i < L.length - 2 && y > L[i + 1][0]) i++; const p = L[i], q = L[i + 1], u = (y - p[0]) / (q[0] - p[0]); return p.map((x, k) => x + (q[k] - x) * u); }, rows = []; let s = 977; const R = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }, N = 150, bite = [[], []]; for (let i = 0; i < 30; i++) bite[i % 2].push([0.16 + R() * 0.74, 0.0006 + R() ** 3 * 0.0026, 0.0022 + R() * 0.0040]);
    for (let i = 0; i <= N; i++) { const [y, w, t, f] = at(0.075 + (BLADE - 0.075) * (i / N)), S = section(w, t, f); for (const g of [0, 1]) { let n0 = 0.0004 * R(); for (const [by, bd, bw] of bite[g]) n0 = Math.max(n0, bd * Math.max(0, 1 - Math.abs(y - by) / bw)); S[g ? 5 : 0][0] -= (g ? -1 : 1) * Math.min(n0, w * 0.5); } rows.push([y, S]); } loft(rows, 0); }
  const oct = (rx, rz, m = 10) => Array.from({ length: m }, (_, i) => { const q = -(i / m) * Math.PI * 2; return [Math.cos(q) * rx, Math.sin(q) * rz]; });
  // guard with drooping ends, grip bound in leather, wheel pommel
  for (const s of [-1, 1]) { const C = 14, st = [[0, 0.0175, 0.0120], [0.18, 0.0135, 0.0105], [0.45, 0.0102, 0.0090], [0.72, 0.0082, 0.0078], [0.90, 0.0086, 0.0080], [0.97, 0.0088, 0.0080], [1.015, 0.0070, 0.0062], [1.035, 0.0036, 0.0032], [1.04, 0.0001, 0.0001]], base = n; // tapering arms that end in worn knobs
    st.forEach(([f, ry, rz], j) => { const nx = [0.1, 0.12, 0.07, 0, 0, 0.3, 0.7, 1, 1][j] * s; for (let i = 0; i < C; i++) { const q = (i / C) * Math.PI * 2, y = Math.cos(q), z = Math.sin(q), l = Math.hypot(1, nx); pos.push(s * f * 0.118, 0.062 + f * f * 0.030 + y * ry, z * rz); nor.push(nx / l * (j === 8 ? 9 : 1), y / l, z / l); kind.push(1); n++; } });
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
  if (k > 0.5) { return vec4f(mix(vec3f(0.235, 0.222, 0.208), vec3f(0.120, 0.098, 0.080), smoothstep(0.30, 0.80, fine1.g)) * (0.85 + 0.3 * fine1.b), 0.36 + 0.34 * fine1.g); }
  var c = mix(vec3f(0.33, 0.345, 0.365), vec3f(0.47, 0.48, 0.50), b.g); c = mix(c, vec3f(0.20, 0.175, 0.155), smoothstep(0.50, 0.78, a.g) * 0.6); c = mix(c, vec3f(0.13, 0.12, 0.115), smoothstep(0.009, 0.004, abs(p.x)) * 0.45); c = mix(c, vec3f(0.75), smoothstep(0.70, 0.80, scr) * 0.35);
  c = mix(c, vec3f(0.115, 0.085, 0.062), smoothstep(0.55, 0.80, fine1.b * 0.5 + a.g * 0.5) * 0.55); let edge = smoothstep(0.015, 0.024, abs(p.x));
  return vec4f(mix(c, vec3f(0.86, 0.90, 0.95), edge * 0.45), 0.33 + 0.18 * a.b + 0.10 * scr - edge * 0.06);
}`)({ p, k, noi, s: sampler(noi) }).toVar();
  const st = float(0); void starLib;
  m.colorNode = mix(c.xyz, vec3(0.72, 0.73, 0.76), st.mul(0.9)).mul(st.mul(st.oneMinus()).mul(3).oneMinus()); m.roughnessNode = mix(c.w, float(0.2), st); m.metalnessNode = k.greaterThan(1.5).select(0, 0.96); m.emissiveNode = vec3(1, 0.55, 0.2).mul(heat).add(vec3(1, 0.96, 0.86).mul(st).mul(glint).mul(7)); m.userData.heat = heat;
  const mesh = new THREE.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.frustumCulled = false;
  const sm = starMaterial(noise, glint), sg = starShape3(0.0205, 0.0052); for (const s of [0, 1]) { const x = new THREE.Mesh(sg, sm); x.position.set(0, 0.0660, s ? -0.0150 : 0.0150); x.rotation.set(0, s * Math.PI, Math.PI); x.castShadow = x.receiveShadow = true; x.frustumCulled = false; mesh.add(x); }
  return mesh;
}
void float; void normalize; void transformNormalToView; void normalLocal; void transformNormal;
