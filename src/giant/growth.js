// What has grown on him while he slept: turf on back and shoulders, a few pines, and a thread of water off his shoulder blade.
import * as THREE from 'three/webgpu';
import { attribute, varying, vec3, vec4, float, Fn, wgslFn, texture, sampler, normalize, transformNormalToView, positionWorld, mix, smoothstep, uniform, pow, storage } from 'three/tsl';
import { BladeMaterial } from '../lib/shading.js';
import { yields } from '../core/view.js';
import { grow, barkMaterial, leafMaterial, leafTexture, SPECIES } from '../lib/trees.js';
import { ENV } from '../world/env.js';

const rnd = (s) => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
const blade = wgslFn(/* wgsl */`
fn tuft(root: vec3f, n0: vec3f, v: vec2f, h: vec4f, t: f32) -> vec3f {
  // springs from the stone, then turns up to the light, hanging a little
  let up = normalize(n0 * 0.75 + vec3f(0.0, 0.75, 0.0)); let yaw = h.x * 6.2831853;
  var side = normalize(cross(up, vec3f(cos(yaw), 0.13, sin(yaw)))); let face = cross(side, up);
  let w = sin(t * (2.0 + h.y) + root.x * 1.3 + root.z * 0.9) * 0.10 + 0.12 + sin(t * 5.1 + h.x * 40.0) * 0.04;
  let lean = face * (0.25 + 0.55 * h.y) + vec3f(0.86, -0.3, 0.51) * w;
  let u = v.x; let H = h.z;
  return root + (up * u + lean * u * u * 0.8 - vec3f(0.0, 0.22, 0.0) * u * u * u) * H + side * v.y * 0.034 * h.w * pow(1.0 - u, 0.6);
}
`);

export class Growth {
  constructor({ geometry, skin, time, wind, amount = 1, mound = false }) {
    this.group = new THREE.Group(); this.skin = skin; this.bloom = uniform(0);
    const P = geometry.getAttribute('position').array, N = geometry.getAttribute('normal').array, B = geometry.getAttribute('aBone').array, W = geometry.getAttribute('aWeight').array, I = geometry.getAttribute('aInfo').array, r = rnd(77), n = P.length / 3;
    const mossy = (i) => {
      if (mound) return I[i * 4 + 1] > 0.4 ? 0 : Math.max(0, Math.min(1, (N[i * 3 + 1] - 0.42) * 2.4)) * Math.min(1, P[i * 3 + 1] * 0.8);
      const y = P[i * 3 + 1], z = P[i * 3 + 2], up = N[i * 3 + 1] * 0.86 - N[i * 3 + 2] * 0.5;
      if (y > 14.4 || y < 5.5 || I[i * 4 + 1] > 0.3 || (z > 0.9 && y < 14)) return 0;
      const hill = Math.min(1, Math.max(0, (y - 10.4) / 1.6)) + Math.min(1, Math.max(0, (-0.2 - z) / 1.2)) * 0.8;
      return Math.max(0, Math.min(1, (up - 0.62 + hill * 0.36) * 2.6)) * Math.min(1, hill * 1.4);
    };
    const want = Math.round(15000 * amount), pick = []; let guard = 0;
    while (pick.length < want && guard++ < want * 60) { const i = Math.floor(r() * n), m = mossy(i); if (m > 0.05 && r() < m * m) pick.push(i); }
    const root = new Float32Array(pick.length * 4), nor = new Float32Array(pick.length * 3), bon = new Uint8Array(pick.length * 4), wgt = new Uint8Array(pick.length * 4), h = new Float32Array(pick.length * 4);
    pick.forEach((i, k) => {
      for (let q = 0; q < 3; q++) { root[k * 4 + q] = P[i * 3 + q] + (r() - 0.5) * 0.08 * (q !== 1); nor[k * 3 + q] = N[i * 3 + q]; }
      root[k * 4 + 3] = I[i * 4 + 2]; for (let q = 0; q < 4; q++) { bon[k * 4 + q] = B[i * 4 + q]; wgt[k * 4 + q] = W[i * 4 + q]; }
      h.set([r(), r(), (0.16 + 0.34 * r() ** 1.5) * (0.6 + 0.5 * mossy(i)), 0.7 + 0.7 * r()], k * 4);
    });
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -0.5, 0, 0, 0.5, 0, 0.4, -0.5, 0, 0.4, 0.5, 0, 0.75, -0.5, 0, 0.75, 0.5, 0, 1, 0, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]);
    g.setAttribute('aRoot', new THREE.InstancedBufferAttribute(root, 4)); g.setAttribute('aNor', new THREE.InstancedBufferAttribute(nor, 3)); g.setAttribute('aBn', new THREE.InstancedBufferAttribute(bon, 4)); g.setAttribute('aWt', new THREE.InstancedBufferAttribute(wgt, 4, true)); g.setAttribute('aH', new THREE.InstancedBufferAttribute(h, 4)); g.instanceCount = pick.length; this.detail = (k) => { g.instanceCount = Math.round(pick.length * k); };
    const m = new BladeMaterial({ side: THREE.DoubleSide }), v = attribute('position', 'vec3'), hh = attribute('aH', 'vec4'), rt = attribute('aRoot', 'vec4'), M = skin.matrix(attribute('aBn', 'uvec4'), attribute('aWt', 'vec4'));
    const wn = varying(vec3());
    m.positionNode = Fn(() => {
      const mm = M.toVar(), nn = normalize(mm.mul(vec4(attribute('aNor', 'vec3'), 0)).xyz).toVar(); wn.assign(nn);
      const keep = skin.plateState.element(rt.w.max(0).toUint()).lessThan(0.5).select(1, 0);
      return blade({ root: mm.mul(vec4(rt.xyz, 1)).xyz, n0: nn, v: v.xy, h: vec4(hh.xy, hh.z.mul(keep), hh.w), t: time });
    })();
    const u = varying(v.x), id = varying(hh.y), base = mix(vec3(0.105, 0.165, 0.030), vec3(0.24, 0.235, 0.075), id.mul(id));
    m.colorNode = base.mul(mix(float(0.42), float(1.25), u));
    m.normalNode = transformNormalToView(normalize(wn.add(vec3(0, 0.7, 0))));
    m.thin = { transmit: base.mul(vec3(1.5, 1.2, 0.45)).mul(u).mul(0.5), wrap: 0.3, sky: vec3(...ENV.mid).mul(0.36) };
    m.receivedShadowPositionNode = positionWorld.add(vec3(0, 0.06, 0));
    yields(m); this.turf = new THREE.Mesh(g, m); this.turf.frustumCulled = false; this.turf.receiveShadow = true; this.group.add(this.turf);

    this.wreath = () => {}; if (mound) return;
    // flowers that open on him when it is over: on everything that will face the sky once he lies on his chest
    { const some = 2600, n2 = 6400, spot = [], more = rnd(78); let tries = 0; while (spot.length < n2 && tries++ < n2 * 80) { const r0 = spot.length < some ? r : more, i = Math.floor(r0() * n), u = N[i * 3 + 1] * 0.55 - N[i * 3 + 2] * 0.85; if (I[i * 4 + 1] > 0.3 || P[i * 3 + 1] < 2.2 || P[i * 3 + 1] > 14.6 || u < 0.25 || r0() > u) continue; spot.push(i); }
      const fr = new Float32Array(spot.length * 4), fn = new Float32Array(spot.length * 3), fb = new Uint8Array(spot.length * 4), fw = new Uint8Array(spot.length * 4); spot.forEach((i, k) => { for (let q = 0; q < 3; q++) { fr[k * 4 + q] = P[i * 3 + q]; fn[k * 3 + q] = N[i * 3 + q]; } fr[k * 4 + 3] = (k < some ? r : more)(); for (let q = 0; q < 4; q++) { fb[k * 4 + q] = B[i * 4 + q]; fw[k * 4 + q] = W[i * 4 + q]; } });
      const p = [], ix = []; for (let j = 0; j < 6; j++) { const a0 = (j / 6) * Math.PI * 2, c = (x, y, z) => { p.push(x, y, z); return p.length / 3 - 1; }, cs = Math.cos(a0), sn = Math.sin(a0), o = c(0, 1, 0), l = c(cs * 0.55 - sn * 0.24, 1.16, sn * 0.55 + cs * 0.24), t2 = c(cs, 1.10, sn), q2 = c(cs * 0.55 + sn * 0.24, 1.16, sn * 0.55 - cs * 0.24); ix.push(o, l, t2, o, t2, q2); } { const c = (x, y, z) => { p.push(x, y, z); return p.length / 3 - 1; }, s0 = c(-0.05, 0, 0), s1 = c(0.05, 0, 0), s2 = c(0, 1, 0); ix.push(s0, s1, s2); }
      const fg = new THREE.InstancedBufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); fg.setIndex(ix); fg.setAttribute('aRoot', new THREE.InstancedBufferAttribute(fr, 4)); fg.setAttribute('aNor', new THREE.InstancedBufferAttribute(fn, 3)); fg.setAttribute('aBn', new THREE.InstancedBufferAttribute(fb, 4)); fg.setAttribute('aWt', new THREE.InstancedBufferAttribute(fw, 4, true)); fg.instanceCount = Math.min(some, spot.length); /* the whole of them only for a warrior he never touched */ this.wreath = (all) => { fg.instanceCount = all ? spot.length : Math.min(some, spot.length); };
      const fm = new BladeMaterial({ side: THREE.DoubleSide }), fv = attribute('position', 'vec3'), rr = attribute('aRoot', 'vec4'), FM = skin.matrix(attribute('aBn', 'uvec4'), attribute('aWt', 'vec4')), idv = varying(rr.w), hv = varying(fv.y), rv = varying(fv.xz.length()), gw = smoothstep(0, 1, this.bloom.mul(1.7).sub(rr.w.mul(0.7)));
      fm.positionNode = Fn(() => { const mm = FM.toVar(), base = mm.mul(vec4(rr.xyz, 1)).xyz, nn = normalize(mm.mul(vec4(attribute('aNor', 'vec3'), 0)).xyz.mul(0.35).add(vec3(0, 0.8, 0))).toVar(), s1 = normalize(vec3(nn.y, nn.x.negate(), 0.01)).toVar(), s2 = vec3(s1.y.mul(nn.z).sub(s1.z.mul(nn.y)), s1.z.mul(nn.x).sub(s1.x.mul(nn.z)), s1.x.mul(nn.y).sub(s1.y.mul(nn.x))), size = rr.w.mul(0.07).add(0.09).mul(gw); return base.add(s1.mul(fv.x).add(s2.mul(fv.z)).mul(size)).add(nn.mul(fv.y.mul(0.34).mul(gw))); })();
      const hue = mix(mix(vec3(0.72, 0.17, 0.40), vec3(0.80, 0.60, 0.10), smoothstep(0.32, 0.34, idv)), mix(vec3(0.36, 0.34, 0.72), vec3(0.82, 0.80, 0.74), smoothstep(0.82, 0.84, idv)), smoothstep(0.60, 0.62, idv));
      fm.colorNode = mix(vec3(0.06, 0.12, 0.02), mix(vec3(0.75, 0.55, 0.08), hue, smoothstep(0.15, 0.3, rv)), smoothstep(0.97, 0.99, hv)); fm.normalNode = transformNormalToView(vec3(0, 1, 0)); fm.thin = { transmit: hue.mul(0.25), wrap: 0.4, sky: vec3(...ENV.mid).mul(0.36) }; this.flowers = new THREE.Mesh(fg, fm); this.flowers.frustumCulled = false; this.flowers.receiveShadow = true; this.group.add(this.flowers); }
    // pines: each stands on one spot of rock
    const spots = [[2.6, 12.4, -0.5, 1.9], [3.3, 12.3, -0.2, 1.35], [1.75, 12.3, -1.15, 2.5], [-3.1, 12.4, -0.5, 1.55], [-1.7, 12.2, -1.3, 2.1], [-2.35, 12.3, -0.9, 1.2], [0.7, 11.9, -1.9, 1.7], [-0.9, 11.2, -2.1, 1.3], [1.7, 10.4, -2.2, 1.1]];
    const spec = { ...SPECIES.spruce, radius: 0.5, leaf: 0x4a6a34, leafDry: 0x74823e }, atm = { uniforms: { sunDir: vec3(...ENV.sunCol).normalize() } };
    const map = leafTexture('conifer', 5), bark = barkMaterial(spec), leaf = leafMaterial(spec, map, atm, wind); yields(bark); yields(leaf);
    this.pines = spots.map(([x, y, z, size]) => {
      let best = -1, bd = 1e9; for (let i = 0; i < n; i += 3) { const d = (P[i * 3] - x) ** 2 + (P[i * 3 + 1] - y) ** 2 * 0.4 + (P[i * 3 + 2] - z) ** 2 - N[i * 3 + 1] * 0.5; if (d < bd && I[i * 4 + 1] < 0.2) { bd = d; best = i; } }
      return { i: best, size, p: new THREE.Vector3(P[best * 3], P[best * 3 + 1] - 0.12, P[best * 3 + 2]), plate: I[best * 4 + 2], b: [0, 1, 2, 3].map((q) => B[best * 4 + q]), w: [0, 1, 2, 3].map((q) => W[best * 4 + q] / 255), yaw: r() * 6.28, sway: new THREE.Vector2(), sv: new THREE.Vector2(), last: new THREE.Vector3(), lv: new THREE.Vector3() };
    });
    this.trees = [];
    for (let k = 0; k < 3; k++) { const { trunk, leaves } = grow(spec, 41 + k * 7, 1), list = this.pines.filter((_, i) => i % 3 === k); for (const [geo, mat] of [[trunk, bark], [leaves, leaf]]) { const im = new THREE.InstancedMesh(geo, mat, list.length); im.frustumCulled = false; im.castShadow = im.receiveShadow = true; im.userData.list = list; this.trees.push(im); this.group.add(im); } }

    // the waterfall: water keeps the speed it had when it left him
    this.n = 44; this.life = 1.95; const wp = new Float32Array((this.n + 1) * 2 * 3), wu = new Float32Array((this.n + 1) * 2 * 2), wi = [];
    for (let i = 0; i <= this.n; i++) { wu.set([0, i / this.n, 1, i / this.n], i * 4); if (i < this.n) { const a = i * 2; wi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const wg = new THREE.BufferGeometry(); this.wa = new THREE.BufferAttribute(wp, 3); this.wa.setUsage(THREE.DynamicDrawUsage); wg.setAttribute('position', this.wa); wg.setAttribute('uv', new THREE.BufferAttribute(wu, 2)); wg.setIndex(wi);
    const wm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }); this.flow = uniform(1); this.wt = time;
    this.wm = wm; this.fall = new THREE.Mesh(wg, wm); this.fall.frustumCulled = false; this.fall.renderOrder = 6; this.group.add(this.fall);
    this.hist = []; this.src = { p: new THREE.Vector3(3.05, 11.35, -1.75), bone: 'chest' }; this.thin = 1;
  }
  paintFall(noise) {
    const noi = texture(noise), f = wgslFn(/* wgsl */`
fn veil(uv: vec2f, t: f32, noi: texture_2d<f32>, s: sampler, flow: f32) -> vec4f {
  // threads that pull apart as they fall
  let y = uv.y; let v = pow(y, 0.6) * 1.6 - t * 1.05;
  let a = textureSample(noi, s, vec2f(uv.x * 0.30 + 0.1, v * 0.42)).g; let b = textureSample(noi, s, vec2f(uv.x * 0.80 + 0.6, v * 0.95)).b; let c = textureSample(noi, s, vec2f(uv.x * 0.9, v * 0.22)).b;
  let edge = 1.0 - pow(abs(uv.x * 2.0 - 1.0), 2.2);
  let th = mix(0.20, 0.47, y);
  let k = smoothstep(th, th + 0.24, a * 0.4 + b * 0.3 + c * 0.3 + (edge - 0.7) * 0.22) * edge;
  let col = vec3f(0.62, 0.80, 0.98) * 0.62 + vec3f(6.3, 5.15, 3.75) * 0.13 * (0.4 + b);
  return vec4f(col, clamp(k * mix(1.0, 0.72, y) * flow, 0.0, 1.0) * smoothstep(0.0, 0.04, y) * smoothstep(1.0, 0.86, y));
}`)({ uv: attribute('uv', 'vec2'), t: this.wt, noi, s: sampler(noi), flow: this.flow });
    this.wm.userData.thin = uniform(1); this.wm.colorNode = f.xyz.max(0); this.wm.opacityNode = f.w.mul(this.wm.userData.thin);
  }
  /** After the king has moved. */
  update(rig, dt, camera, heightAt, now) {
    const D = this.skin.data, a = _a, b = _b, m = _m, q = _q, s = _s;
    for (const t of this.pines) {
      const e = m.elements; e.fill(0); for (let k = 0; k < 4; k++) for (let j = 0; j < 16; j++) e[j] += D[t.b[k] * 16 + j] * t.w[k];
      a.copy(t.p).applyMatrix4(m); m.extractRotation(m); q.setFromRotationMatrix(m);
      // the trunk lags behind the shoulder
      if (dt > 0 && dt < 0.1) { b.copy(a).sub(t.last).divideScalar(dt); const ax = b.x - t.lv.x, az = b.z - t.lv.z; t.lv.copy(b); t.sv.x += (-ax * 0.09 - t.sway.x * 90 * dt * 0.6 - t.sv.x * 3.2 * dt); t.sv.y += (-az * 0.09 - t.sway.y * 90 * dt * 0.6 - t.sv.y * 3.2 * dt); t.sway.addScaledVector(t.sv, dt * 0.35); t.sway.clampLength(0, 0.4); }
      t.last.copy(a); q.premultiply(_q2.setFromEuler(_e.set(t.sway.y, 0, -t.sway.x))).multiply(_q2.setFromAxisAngle(_y, t.yaw));
      const gone = t.plate >= 0 && this.skin.plates[t.plate] > 0.5; t.m ??= new THREE.Matrix4(); t.m.compose(a, q, s.set(t.size * 1.35, gone ? 0.0001 : t.size, t.size * 1.35));
    }
    for (const im of this.trees) { im.userData.list.forEach((t, i) => im.setMatrixAt(i, t.m)); im.instanceMatrix.needsUpdate = true; }
    // water
    const S = rig.point(this.src.bone, this.src.p.x, this.src.p.y, this.src.p.z, _c.clone()), h = this.hist, back = _d.set(0.12, 0.1, -1).applyQuaternion(rig.turn(this.src.bone));
    const was = h[0], rush = was && dt > 0 ? S.distanceTo(was.p) / Math.max(now - was.t, 1e-3) : 0; this.fast = rush > 2.3 ? 0.35 : (this.fast ?? 0) - dt; this.thin += ((this.fast > 0 ? 0 : 1) - this.thin) * (1 - Math.exp(-Math.min(dt, 0.1) * (this.fast > 0 ? 18 : 1.6))); if (this.thin < 0.06) h.length = 0;   // while he moves fast it is only spray
    if (this.wm.userData.thin) this.wm.userData.thin.value = this.thin; const prev = h[0]; if (prev && Math.abs(now - prev.t) > 0.25) h.length = 0;
    const vel = h.length && dt > 0 ? a.copy(S).sub(h[0].p).divideScalar(Math.max(now - h[0].t, 1e-3)).clampLength(0, 9).clone() : new THREE.Vector3();
    h.unshift({ t: now, p: S.clone(), v: vel.multiplyScalar(0.22).addScaledVector(back, 1.0) }); while (h.length > 2 && now - h[h.length - 1].t > this.life + 0.2) h.pop();
    let k = 0; const arr = this.wa.array; let floor = false;
    for (let i = 0; i <= this.n; i++) {
      const age = (i / this.n) * this.life; while (k < h.length - 1 && now - h[k].t < age) k++;
      const e = h[k], tt = age; a.copy(e.p).addScaledVector(e.v, tt); a.y -= 4.4 * tt * tt; const g = heightAt(a.x, a.z) + 0.05; if (a.y < g) { a.y = g; floor = true; }
      (this.path ??= Array.from({ length: this.n + 1 }, () => new THREE.Vector3()))[i].copy(a);
    }
    for (let k = 0; k < 6; k++) { let px = this.path[0].x, py = this.path[0].y, pz = this.path[0].z; for (let i = 1; i < this.n; i++) { const p = this.path[i], d = this.path[i + 1], x = p.x, y = p.y, z = p.z; p.set((px + 2 * x + d.x) / 4, (py + 2 * y + d.y) / 4, (pz + 2 * z + d.z) / 4); px = x; py = y; pz = z; } }   // water has no corners
    let sx = 0, sy = 0, sz = 0;
    for (let i = 0; i <= this.n; i++) {
      const p = this.path[i], u = this.path[Math.max(0, i - 2)], d = this.path[Math.min(this.n, i + 2)]; b.copy(d).sub(u); const run = b.length(), drop = Math.max(0, u.y - d.y); if (run < 1e-4) b.set(0, -1, 0); else b.divideScalar(run); s.copy(b).cross(a.copy(camera.position).sub(p)).normalize(); if (i && s.x * sx + s.y * sy + s.z * sz < 0) s.negate();
      if (i) { s.x = sx + (s.x - sx) * 0.4; s.y = sy + (s.y - sy) * 0.4; s.z = sz + (s.z - sz) * 0.4; s.normalize(); } sx = s.x; sy = s.y; sz = s.z;
      const calm = Math.min(1, Math.max(0.02, (drop / Math.max(run, 1e-3) - 0.30) / 0.55)), w = (0.34 + 0.78 * Math.sqrt(i / this.n)) * calm; arr.set([p.x - sx * w, Math.max(p.y - sy * w, p.y - 0.4), p.z - sz * w, p.x + sx * w, p.y + sy * w, p.z + sz * w], i * 6);
    }
    a.copy(this.path[this.n]);
    this.foot = floor ? a.clone() : null; this.wa.needsUpdate = true;
  }
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _y = new THREE.Vector3(0, 1, 0);
void smoothstep; void pow; void storage;

/** Eyes: amber lit from inside, deep in the sockets, with lids of stone. */
export class Eyes {
  constructor({ places, time, lid }) {
    this.open = 0; this.group = new THREE.Group(); this.fire = uniform(1); this.places = places; this.eyes = [];
    const g = new THREE.SphereGeometry(1, 40, 28), m = new THREE.MeshBasicNodeMaterial(), p = attribute('position', 'vec3');
    m.colorNode = wgslFn(/* wgsl */`
fn iris(p: vec3f, t: f32, fire: f32) -> vec3f {
  let r = length(p.xy); let a = atan2(p.y, p.x);
  // an ember behind a slit: fire at the middle, falling to dark stone at the rim
  let rays = 0.62 + 0.22 * sin(a * 17.0 + sin(a * 5.0) * 2.0) + 0.16 * sin(a * 37.0 + r * 9.0);
  let pupil = smoothstep(0.05, 0.13, length(p.xy * vec2f(1.0, 0.34)));
  let body = smoothstep(0.66, 0.22, r);
  let hot = mix(vec3f(0.95, 0.36, 0.07), vec3f(1.0, 0.66, 0.24), smoothstep(0.55, 0.15, r));
  return hot * (0.15 + rays) * mix(0.10, 1.0, pupil) * body * (3.6 + 0.4 * sin(t * 2.3)) * fire + vec3f(0.016, 0.006, 0.002);
}`)({ p: varying(p), t: time, fire: this.fire });
    for (const c of places) {
      const o = new THREE.Group(); const ball = new THREE.Mesh(g, m); ball.scale.setScalar(0.33); o.add(ball);
      const half = new THREE.SphereGeometry(0.375, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), hi = new THREE.Mesh(half, lid), lo = new THREE.Mesh(half, lid); o.add(hi, lo); hi.castShadow = lo.castShadow = false; hi.receiveShadow = lo.receiveShadow = true;
      o.matrixAutoUpdate = false; this.group.add(o); this.eyes.push({ o, ball, hi, lo, c });
    }
  }
  update(rig, look) {
    const q = rig.turn('head');
    for (const e of this.eyes) {
      rig.point('head', e.c[0], e.c[1], e.c[2] - 0.22, _a); e.o.matrix.compose(_a, q, _s.set(1, 1, 1));
      if (look) { _b.copy(look).sub(_a).applyQuaternion(_q.copy(q).invert()).normalize(); e.ball.rotation.set(-Math.max(-0.5, Math.min(0.42, Math.asin(_b.y))), Math.max(-0.5, Math.min(0.5, Math.atan2(_b.x, _b.z))), 0); }
      // lids meet a little below the middle; open, the upper one keeps a frown
      const f = THREE.MathUtils.lerp; e.hi.rotation.set(f(0.16, -0.12, this.open), 0, e.c[0] > 0 ? 0.24 : -0.24); e.lo.rotation.set(Math.PI + f(0.18, 0.42, this.open), 0, 0);
    }
  }
}
