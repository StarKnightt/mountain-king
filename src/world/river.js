// The river: shallow, quick and clear, over stones. It mirrors the mountains from a picture taken once from its middle.
import * as THREE from 'three/webgpu';
import { wgslFn, texture, sampler, cubeTexture, attribute, varying, positionWorld, cameraPosition, vec3, float, uniformArray, reflect, normalize } from 'three/tsl';
import { riverX, WATER } from './ground.js';
import { skyLib } from './env.js';
import { LAYER } from '../lib/globals.js';

const surf = wgslFn(/* wgsl */`
fn riverN(xz: vec2f, st: vec2f, t: f32, slo: texture_2d<f32>, s: sampler, rip: array<vec4f, 8>, legs: array<vec4f, 2>, fast: f32) -> vec4f {
  // st: along and across the flow, in metres. Returns slope xz, churn, 0
  let a = textureSample(slo, s, vec2f(st.y / 3.1, (st.x - t * 1.5) / 5.3)).xy - 0.5;
  let b = textureSample(slo, s, vec2f(st.y / 1.15 + 0.4, (st.x - t * 2.1) / 1.9)).xy - 0.5;
  let c = textureSample(slo, s, vec2f(st.y / 0.45 + 0.2, (st.x - t * 1.2) / 0.6)).xy - 0.5;
  let d = textureSample(slo, s, vec2f(st.y / 8.0, st.x / 11.0)).xy - 0.5;      // standing humps over the stones
  var n = a * 0.42 + b * 0.40 * fast + c * 0.16 + d * 0.5;
  var churn = 0.0;
  for (var i = 0; i < 8; i++) {
    if (rip[i].z <= 0.0) { continue; }
    let q = xz - rip[i].xy; let l = length(q); let r = rip[i].z * 2.6;
    let w = exp(-pow((l - r) / 0.5, 2.0)) * rip[i].w * exp(-rip[i].z * 1.4);
    n += q / max(l, 0.05) * sin((l - r) * 9.0) * w; churn += w * 0.42;
  }
  // two legs stand in it: the water climbs against them and breaks white behind
  for (var i = 0; i < 2; i++) { let q = xz - legs[i].xy; let l = length(q); let w = legs[i].z * legs[i].w; churn += legs[i].z * (0.35 + 0.65 * legs[i].w) * exp(-pow((l - 0.13) / 0.085, 2.0)) * 1.5 + w * exp(-l * 4.5) * 0.25; n += q / max(l, 0.04) * sin(l * 26.0 - t * 15.0) * exp(-l * 3.2) * w * 0.9; }
  return vec4f(n, churn, 0.0);
}
`);
const paint = wgslFn(/* wgsl */`
fn riverCol(wp: vec3f, cam: vec3f, n: vec3f, st: vec2f, depth: f32, t: f32, churn: f32, shade: f32, refl: vec3f, noi: texture_2d<f32>, s: sampler) -> vec4f {
  let v = normalize(cam - wp);
  let ci = max(dot(n, v), 0.0);
  let F = 0.02 + 0.98 * pow(1.0 - ci, 5.0);
  // clear over the shallows, bottle green where it is deep
  let T = exp(-max(depth, 0.0) * vec3f(2.2, 0.85, 0.95) / max(v.y, 0.3));
  let body = vec3f(0.050, 0.135, 0.112) * (0.7 + 0.9 * shade);
  let h = normalize(v + SUN);
  let spec = pow(max(dot(n, h), 0.0), 420.0) * 22.0 + pow(max(dot(n, h), 0.0), 60.0) * 0.35;
  // white water: streaks drawn out along the flow, at the banks and where it runs over stones
  let f1 = textureSample(noi, s, vec2f(st.y / 2.2, (st.x - t * 1.7) / 7.0)).g; let f2 = textureSample(noi, s, vec2f(st.y / 0.8, (st.x - t * 1.7) / 2.4)).b;
  let edge = smoothstep(0.16, 0.02, depth);
  let foam = clamp(smoothstep(0.62, 0.82, f1 * 0.6 + f2 * 0.4 + edge * 0.22 + churn * 0.5) , 0.0, 1.0) * smoothstep(0.0, 0.03, depth);
  let op = clamp(1.0 - (T.x + T.y + T.z) / 3.0, 0.0, 1.0);
  let a = clamp(op * (1.0 - F) + F + foam, 0.0, 1.0) * smoothstep(0.0, 0.05, depth);
  var c = body * op * (1.0 - F) + refl * F;
  c += SUNCOL * spec * shade * 0.5 * F * 6.0;
  c = mix(c, SUNCOL * 0.17 * (0.35 + shade) + vec3f(0.20, 0.27, 0.36), foam * 0.85);
  return vec4f(c / max(a, 0.02), a);
}
`, [skyLib]);

export class River {
  constructor({ renderer, scene, land, textures, time }) {
    this.ripples = Array.from({ length: 8 }, () => new THREE.Vector4()); this.next = 0; this.legs = [new THREE.Vector4(), new THREE.Vector4()];
    const nz = 300, nx = 26, L = 330, pos = [], st = [], dep = [], idx = []; let along = 0;
    for (let j = 0; j <= nz; j++) {
      const z = (j / nz - 0.5) * L, x0 = riverX(z), sl = riverX(z + 0.5) - riverX(z - 0.5), k = 1 / Math.hypot(1, sl); if (j) along += (L / nz) / k;
      for (let i = 0; i <= nx; i++) { const o = (i / nx - 0.5) * 17, x = x0 + o * k, zz = z - o * sl * k; pos.push(x, WATER, zz); st.push(along, o); dep.push(WATER - land.heightAt(x, zz)); }
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aSt', new THREE.Float32BufferAttribute(st, 2)); g.setAttribute('aDepth', new THREE.Float32BufferAttribute(dep, 1)); g.setIndex(idx);
    // the picture it mirrors
    const rt = new THREE.CubeRenderTarget(1024, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.eye = new THREE.CubeCamera(1, 14000, rt); this.eye.position.set(riverX(0), 2.2, 0);
    this.shoot = () => { this.eye.update(renderer, scene); };
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    const s2 = varying(attribute('aSt', 'vec2')), d = varying(attribute('aDepth', 'float')), slo = texture(textures.normal), noi = texture(textures.noise);
    const N = surf({ xz: positionWorld.xz, st: s2, t: time, slo, s: sampler(slo), rip: uniformArray(this.ripples), legs: uniformArray(this.legs), fast: float(1) }).toVar();
    const n = normalize(vec3(N.x.mul(0.42), 1, N.y.mul(0.42))).toVar(), r = reflect(positionWorld.sub(cameraPosition).normalize(), n).toVar();
    const refl = cubeTexture(rt.texture, vec3(r.x, r.y.abs().max(0.012), r.z), 1.2).rgb;
    const c = paint({ wp: positionWorld, cam: cameraPosition, n, st: s2, depth: d.sub(N.x.mul(0.03)), t: time, churn: N.z, shade: float(1), refl, noi, s: sampler(noi) }).toVar();
    m.colorNode = c.xyz; m.opacityNode = c.w;
    this.mesh = new THREE.Mesh(g, m); this.mesh.layers.set(LAYER.NO_REFLECT); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.mesh.name = 'river';
  }
  ripple(x, z, power = 1) { this.ripples[this.next].set(x, z, 0.02, power); this.next = (this.next + 1) % 8; }
  update(dt) { for (const r of this.ripples) if (r.z > 0) { r.z += dt; if (r.z > 3) r.set(0, 0, 0, 0); } }
}
