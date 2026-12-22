// The traveller's sword: a plain broad blade, ground by hand, with a shallow channel down the middle.
import * as THREE from 'three/webgpu';
import { attribute, varying, vec3, float, wgslFn, texture, sampler, uniform, normalize, transformNormalToView, normalLocal, transformNormal } from 'three/tsl';
export const BLADE = 0.98;      // from the fist to the point

export function heroSword(noise) {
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
  for (const s of [-1, 1]) { const g = []; for (let i = 0; i <= 5; i++) { const f = i / 5; g.push([f, 0.0125 - f * 0.003, 0.066 + f * f * 0.016]); } for (let i = 0; i < 5; i++) { const [f0, r0, y0] = g[i], [f1, r1, y1] = g[i + 1]; const x0 = s * f0 * 0.108, x1 = s * f1 * 0.108; const q = (x, y, r) => [[x, y - r, -r * 0.8], [x, y - r, r * 0.8], [x, y + r, r * 0.8], [x, y + r, -r * 0.8]]; const A = q(x0, y0, r0), B = q(x1, y1, r1); for (let e = 0; e < 4; e++) { const P = [A[e], A[(e + 1) % 4], B[(e + 1) % 4], B[e]]; a.fromArray(P[1]).sub(v.fromArray(P[0])); b.fromArray(P[3]).sub(v.fromArray(P[0])); const c = a.clone().cross(b).normalize().multiplyScalar(s); for (const z of P) { pos.push(...z); nor.push(c.x, c.y, c.z); kind.push(1); } if (s > 0) idx.push(n, n + 1, n + 2, n, n + 2, n + 3); else idx.push(n, n + 2, n + 1, n, n + 3, n + 2); n += 4; } } }
  const grip = []; for (let i = 0; i <= 16; i++) { const f = i / 16; grip.push([0.058 - f * 0.150, oct(0.0148 + 0.0012 * Math.sin(f * 50) + 0.002 * Math.sin(f * Math.PI), 0.0118 + 0.001 * Math.sin(f * 50))]); } loft(grip.reverse(), 2);
  loft([[-0.142, oct(0.004, 0.003)], [-0.138, oct(0.018, 0.010)], [-0.120, oct(0.027, 0.0125)], [-0.102, oct(0.018, 0.011)], [-0.092, oct(0.010, 0.009)]], 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1)); g.setIndex(idx);
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide }), p = varying(attribute('position', 'vec3')), k = varying(attribute('aKind', 'float')), noi = texture(noise), heat = uniform(0);
  const c = wgslFn(/* wgsl */`
fn swordCol(p: vec3f, k: f32, noi: texture_2d<f32>, s: sampler) -> vec4f {
  let a = textureSample(noi, s, vec2f(p.x * 3.0 + p.z, p.y * 0.55)); let b = textureSample(noi, s, vec2f(p.x * 30.0, p.y * 1.6)); let scr = textureSample(noi, s, vec2f(p.x * 5.0 + p.y * 2.0, p.y * 18.0)).b;
  if (k > 1.5) { return vec4f(mix(vec3f(0.07, 0.038, 0.022), vec3f(0.13, 0.075, 0.042), a.g), 0.7); }
  if (k > 0.5) { return vec4f(mix(vec3f(0.36, 0.33, 0.30), vec3f(0.17, 0.14, 0.12), smoothstep(0.4, 0.7, a.g)), 0.48); }
  var c = mix(vec3f(0.50, 0.54, 0.60), vec3f(0.64, 0.68, 0.74), b.g); c = mix(c, vec3f(0.36, 0.33, 0.31), smoothstep(0.55, 0.8, a.g) * 0.5);
  let edge = smoothstep(0.013, 0.024, abs(p.x));
  return vec4f(mix(c, vec3f(0.86, 0.90, 0.95), edge * 0.6), 0.24 + 0.16 * a.b + 0.08 * scr - edge * 0.06);
}`)({ p, k, noi, s: sampler(noi) }).toVar();
  m.colorNode = c.xyz; m.roughnessNode = c.w; m.metalnessNode = k.greaterThan(1.5).select(0, 0.96); m.emissiveNode = vec3(1, 0.55, 0.2).mul(heat); m.userData.heat = heat;
  const mesh = new THREE.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.frustumCulled = false;
  return mesh;
}
void float; void normalize; void transformNormalToView; void normalLocal; void transformNormal;
