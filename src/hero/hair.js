// Dark hair that comes out under the helm: locks laid over each other, each a curved ribbon of strands. They hang from the head,
// lag behind it, and stir in the wind.
import * as THREE from 'three/webgpu';
import { attribute, varying, vec3, vec4, float, Fn, uniform, texture, normalize, mix, smoothstep, transformNormalToView, faceDirection, sin, vec2, fract, abs } from 'three/tsl';
import { ThinMaterial } from '../lib/shading.js';
import { Y0, Z0 } from './body.js';

const a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1);
export class Hair {
  constructor({ noise }) {
    let s = 7331; const R = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    const pos = [], nor = [], uv = [], id = [], idx = []; let n = 0; const SEG = 11, put = ({ th, y, len, w, out, curl, inn, lift = 0, ph = R() * 6.28, f = 5.5 + R() * 4.5, off = 0, h = R(), flip = 0 }) => {
      const sn = Math.sin(th), cs = Math.cos(th), rx = 0.0765 + lift, rz = 0.0930 + lift, side = [cs, 0, -sn], o = [sn, 0, cs];
      for (let i = 0; i <= SEG; i++) { const t = i / SEG, wave = Math.sin(t * f + ph) * curl * t + off * (1 - 0.75 * t * t), away = 0.0015 + out * Math.sin(t * 2.6) - inn * t * t + Math.max(0, t - 0.62) * (curl * 1.5 + flip), wd = w * (0.55 + 0.75 * Math.sin(Math.min(1, t * 1.25 + 0.18) * Math.PI * 0.62)) * (1 - 0.80 * t ** 3); const cx = sn * rx + o[0] * away + side[0] * wave, cz = -0.0140 + cs * rz + o[2] * away + side[2] * wave, cy = y - len * t + Math.max(0, t - 0.75) * (curl * 0.9 + flip * 0.8);
        for (const g of [-1, 0, 1]) { const back = Math.abs(g) * w * 0.28; pos.push(cx + side[0] * wd * g - o[0] * back, cy, cz + side[2] * wd * g - o[2] * back); const nx = o[0] + side[0] * g * 0.75, nz = o[2] + side[2] * g * 0.75, l = Math.hypot(nx, 0.25, nz); nor.push(nx / l, 0.25 / l, nz / l); uv.push(g * 0.5 + 0.5, t); id.push(h); } if (i < SEG) for (const g of [0, 1]) { const k = n + g; idx.push(k, k + 3, k + 1, k + 1, k + 3, k + 4); } n += 3; } };
    const rim = (th) => { const z = Math.cos(th) * 0.11; return 0.0085 + z * 0.262; }, clump = (o, many, spread) => { const ph = R() * 6.28, f = 4.6 + R() * 3.4; for (let k = 0; k < many; k++) put({ ...o, off: (R() - 0.5) * spread, ph: ph + (R() - 0.5) * 0.9, f: f + (R() - 0.5) * 0.8, len: o.len * (0.78 + R() * 0.34), w: 0.00085 + R() * 0.00115, out: o.out + R() * 0.005, lift: (o.lift ?? 0) + R() * 0.003, h: R() }); };
    for (let i = 0; i < 150; i++) { const u = (i + R()) / 150, th = 1.16 + u * (Math.PI * 2 - 2.32), back = Math.max(0, -Math.cos(th)); put({ th, y: rim(th) + 0.010 - R() * 0.010, len: 0.040 + R() * 0.040 + back * 0.014, w: 0.0060 + R() * 0.0040, out: 0.001 + R() * 0.006, curl: 0.006 + R() * 0.008, inn: 0.010 + back * 0.018, lift: -0.003 }); }
    for (let i = 0; i < 96; i++) { const u = (i + R()) / 96, th = 1.04 + u * (Math.PI * 2 - 2.08), back = Math.max(0, -Math.cos(th)); clump({ th, y: rim(th) + 0.008, len: 0.050 + R() * 0.050 + back * 0.010, out: 0.003 + R() * 0.015, curl: 0.014 + R() * 0.020, inn: 0.004 + back * 0.014, flip: R() < 0.55 ? 0.016 + R() * 0.036 : 0 }, 8, 0.013); }
    // what has slipped out in front: over the temples and into the brow
    for (const g of [1, -1]) for (let i = 0; i < 11; i++) { const e = i / 10, th = g * (0.42 + e * 0.70 + R() * 0.05); clump({ th, y: rim(th) + 0.003, len: (0.020 + e * 0.034) * (0.75 + R() * 0.6), out: 0.005 + R() * 0.004, curl: 0.005 + R() * 0.008, inn: -0.002, lift: 0.001 }, 5, 0.008); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setAttribute('aId', new THREE.Float32BufferAttribute(id, 1)); G.setIndex(idx);
    const m = new ThinMaterial({ side: THREE.DoubleSide, metalness: 0 }), U = attribute('uv', 'vec2'), t = U.y, h = attribute('aId', 'float'), P = attribute('position', 'vec3'); this.sway = uniform(new THREE.Vector3()); this.time = uniform(0); this.wind = uniform(0);
    m.positionNode = Fn(() => { const k = t.mul(t).toVar(), w = sin(this.time.mul(3.1).add(h.mul(23)).add(P.x.mul(30))).mul(this.wind).mul(0.0045); return P.add(this.sway.mul(k).mul(h.mul(0.6).add(0.7))).add(vec3(w, w.mul(0.3), w.mul(0.7)).mul(k)); })();
    const vu = varying(U), vh = varying(h), noi = texture(noise, vec2(vu.x.mul(0.055).add(vh.mul(3.7)), vu.y.mul(0.035).add(vh))), strand = texture(noise, vec2(vu.x.mul(0.21).add(vh.mul(5.1)), vu.y.mul(0.02).add(vh)));
    const edge = abs(vu.x.sub(0.5)).mul(2), solid = smoothstep(1.02, 0.55, edge.add(vu.y.pow(3).mul(0.55))).add(strand.g.sub(0.5).mul(1.1)); m.colorNode = vec4(mix(vec3(0.0140, 0.0094, 0.0070), vec3(0.062, 0.0395, 0.0265), smoothstep(0.38, 0.70, strand.b).mul(0.75).add(noi.g.mul(0.2))).mul(smoothstep(0, 0.30, vu.y).mul(0.75).add(0.25)), solid); m.alphaTest = 0.42;
    m.roughnessNode = strand.r.mul(0.25).add(0.44); m.normalNode = transformNormalToView(normalize(varying(attribute('normal', 'vec3')).add(vec3(strand.b.sub(0.5).mul(1.1), noi.r.sub(0.5).mul(0.5), strand.g.sub(0.5).mul(1.1))))).mul(faceDirection); m.thin = { transmit: vec3(0.010, 0.0055, 0.0032), wrap: 0.5, specular: 0.40, skySheen: 0.12, fill: 3.0 }; void fract; void float;
    this.mesh = new THREE.Mesh(G, m); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.p = new THREE.Vector3(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3(); this.sv = new THREE.Vector3(); this.first = true;
  }
  update(dt, rig, wind, time) {
    rig.point('head', 0, Y0, Z0, a); q.copy(rig.turn('head')); this.mesh.matrix.compose(a, q, ONE); this.mesh.matrixWorldNeedsUpdate = true; this.time.value = time; this.wind.value = Math.min(1.6, 0.35 + (wind ? wind.length() * 0.22 : 0)); if (this.first || a.distanceTo(this.p) > 1) { this.p.copy(a); this.v.set(0, 0, 0); this.s.set(0, 0, 0); this.sv.set(0, 0, 0); this.first = false; }
    if (dt > 0) { b.copy(a).sub(this.p).divideScalar(dt); this.p.copy(a); const h = Math.min(dt, 1 / 30), n = 2; for (let i = 0; i < n; i++) { const e = h / n; this.sv.addScaledVector(this.s, -170 * e).multiplyScalar(Math.exp(-9 * e)).addScaledVector(a.copy(b).sub(this.v), -0.16 / n); if (wind) this.sv.addScaledVector(wind, 0.35 * e); this.s.addScaledVector(this.sv, e); } this.v.copy(b); this.s.clampLength(0, 0.030); }
    // what hangs keeps hanging when he bends
    q.invert(); a.set(0, -1, 0).applyQuaternion(q); a.y += 1; this.sway.value.copy(this.s).applyQuaternion(q).addScaledVector(a, 0.040);
  }
}
