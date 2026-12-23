// Loose stone: boulders in the grass, the drums of the old columns, and everything the fight breaks off.
// Each piece is a stiff box with eight corners as far as falling goes; what comes to rest stays where it lies.
import * as THREE from 'three/webgpu';
import { storage, attribute, varying, vec4 } from 'three/tsl';
import { sculpt } from '../sdf/build.js';
import { stoneMaterial, Skin } from '../giant/stone.js';
import { R } from '../core/chance.js';

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const a = V(), b = V(), c = V(), n = V(), rel = V(), dv = V(), q0 = Q(), q1 = Q(), m0 = new THREE.Matrix4(), s0 = V();
const rnd = (s) => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };

const W = { b: 1 }, rockStyle = { kind: 'rock', reach: 0.4, soft: 0.3, spacing: 1.6, plate: 0.35, layer: 0.34, groove: 0.03, big: 0.16, mid: 0.075, small: 0.03, shelf: 0.05, fine: [], occ: 0.4 };
const drum = { kind: 'rock', reach: 0.2, soft: 0.3, spacing: 4, plate: 0.0, layer: 0.6, groove: 0.0, big: 0.03, mid: 0.045, small: 0.02, shelf: 0.0, fine: [], occ: 0.4, flute: 0.055, fluteTo: 0.66 };
const cyl = (r, h, o = {}) => ({ t: 'cone', a: [0, -h, 0], b: [0, h, 0], ra: r, rb: r * 0.98, w: W, k: 0.05, ...o });
const box = (c0, b0, o = {}) => ({ t: 'box', c: c0, b: b0, rr: 0.05, k: 0.06, w: W, ...o });
const cut = (c0, b0, q) => ({ t: 'box', op: 's', c: c0, b: b0, rr: 0.05, k: 0.06, q, w: W });
/** What can lie about. half: the box used for falling. */
export const PIECES = {
  slab: { solids: [box([0, 0, 0], [0.95, 0.3, 0.7], { q: [4, 10, 3], taper: 0.2 }), box([0.3, 0.12, -0.1], [0.5, 0.3, 0.5], { q: [10, 40, 0] })], style: rockStyle, box: [-1.6, -0.9, -1.4, 1.6, 0.9, 1.4], voxel: 0.075, half: [0.9, 0.34, 0.7] },
  lump: { solids: [{ t: 'ell', c: [0, 0, 0], r: [0.82, 0.68, 0.74], w: W, k: 0.1 }, box([0.15, 0.1, 0.1], [0.55, 0.45, 0.5], { q: [20, 30, 10] })], style: rockStyle, box: [-1.4, -1.2, -1.4, 1.4, 1.2, 1.4], voxel: 0.075, half: [0.72, 0.6, 0.66] },
  shard: { solids: [box([0, 0, 0], [0.42, 0.9, 0.34], { q: [0, 20, 8], taper: 0.45 }), box([0.1, -0.5, 0], [0.5, 0.4, 0.42], { q: [8, 0, -10] })], style: rockStyle, box: [-1.2, -1.5, -1.2, 1.2, 1.5, 1.2], voxel: 0.075, half: [0.42, 0.85, 0.36] },
  boulder: { solids: [{ t: 'ell', c: [0, 0.1, 0], r: [1.25, 0.85, 1.05], w: W, k: 0.2 }, { t: 'ell', c: [0.55, -0.1, 0.3], r: [0.8, 0.6, 0.8], w: W, k: 0.25 }, box([-0.4, 0.1, -0.2], [0.7, 0.55, 0.6], { q: [10, 30, -14], rr: 0.2, k: 0.2 })], style: { ...rockStyle, big: 0.12, groove: 0.05, shelf: 0.08 }, box: [-2, -1.4, -1.8, 2, 1.6, 1.8], voxel: 0.07, half: [1.1, 0.75, 0.95] },
  drum: { solids: [box([0, 0, 0], [0.86, 0.72, 0.86], { rr: 0.84 })].map(() => ({ t: 'tub', c: [0, 0, 0], r: 0.86, h: 0.73, w: W, k: 0.03 })), style: drum, box: [-1.1, -0.95, -1.1, 1.1, 0.95, 1.1], voxel: 0.045, half: [0.62, 0.72, 0.62] },
  stump: { solids: [{ t: 'tub', c: [0, 0, 0], r: 0.86, h: 0.73, w: W, k: 0.03 }, cut([0.55, 0.95, 0.1], [1.2, 0.5, 1.4], [0, 25, -33]), cut([-0.8, 0.9, 0.6], [0.6, 0.4, 0.8], [20, 0, 24])], style: drum, box: [-1.1, -0.95, -1.1, 1.1, 0.95, 1.1], voxel: 0.045, half: [0.62, 0.6, 0.62] },
  plinth: { solids: [box([0, -0.12, 0], [1.2, 0.24, 1.2]), { t: 'tub', c: [0, 0.2, 0], r: 1.04, h: 0.16, w: W, k: 0.05 }], style: { ...drum, flute: 0 }, box: [-1.5, -0.6, -1.5, 1.5, 0.6, 1.5], voxel: 0.055, half: [1.2, 0.36, 1.2] },
  capital: { solids: [{ t: 'tub', c: [0, -0.24, 0], r: 0.92, h: 0.2, w: W, k: 0.05 }, box([0, 0.12, 0], [1.16, 0.2, 1.16]), box([0, 0.0, 0], [0.98, 0.12, 0.98], { q: [0, 45, 0], k: 0.12 })], style: { ...drum, flute: 0 }, box: [-1.6, -0.7, -1.6, 1.6, 0.6, 1.6], voxel: 0.055, half: [1.1, 0.4, 1.1] },
  lintel: { solids: [box([0, 0, 0], [2.7, 0.44, 0.62], { rr: 0.04 }), box([0, 0.34, 0], [2.78, 0.13, 0.76], { rr: 0.03 }), cut([2.6, 0.5, 0.5], [0.5, 0.5, 0.6], [10, 20, 30]), cut([-2.7, -0.4, -0.4], [0.4, 0.3, 0.6], [0, 30, 20])], style: { ...drum, flute: 0 }, box: [-3.1, -0.8, -1.1, 3.1, 0.8, 1.1], voxel: 0.07, half: [2.7, 0.46, 0.66] },
};

export class Rubble {
  constructor({ rock, noise, time, heightAt }) { this.mat = { rock, noise, time }; this.heightAt = heightAt; this.amount = 1; this.owed = 0; this.kinds = {}; this.bodies = []; this.group = new THREE.Group(); this.onHit = null; }
  async make(rooms) {
    for (const [name, room] of Object.entries(rooms)) {
      const P = PIECES[name], form = (voxel) => sculpt({ name, solids: P.solids, bones: ['b'], style: P.style, box: P.box, voxel, cells: 20 }), { geometry } = await form(P.voxel), { geometry: plain } = await form(P.voxel * 2);   // from afar a quarter of the triangles is enough, and most of them lie far off
      const data = new Float32Array(room * 16), attr = new THREE.StorageBufferAttribute(data, 16), mats = storage(attr, 'mat4', room).toReadOnly();
      const look = new Float32Array(room * 4), lattr = new THREE.StorageBufferAttribute(look, 4), looks = storage(lattr, 'vec4', room).toReadOnly();   // glow, fresh, pale, id
      const old = P.style.flute !== undefined;
      const mat = stoneMaterial({
        skin: new Skin(1), ...this.mat, mossy: old ? 0.45 : 0.62, grew: [0, 1, 0], tone: old ? [1.36, 1.27, 1.12] : [0.95, 0.95, 0.95], skinned: false,
        rigid: (m, rest) => {
          const at = attribute('slot', 'uint'), M = mats.element(at), L = varying(looks.element(at));
          m.positionNode = M.mul(vec4(rest, 1)).xyz;
          return { c0: varying(M.element(0).xyz), c1: varying(M.element(1).xyz), c2: varying(M.element(2).xyz), broke: L.y, glow: L.x };
        },
      });
      const body = (from) => { const g = new THREE.InstancedBufferGeometry(); g.index = from.index; for (const k of ['position', 'normal', 'aInfo']) g.setAttribute(k, from.getAttribute(k)); g.instanceCount = 0; const slot = new THREE.InstancedBufferAttribute(new Uint32Array(room), 1); slot.setUsage(THREE.DynamicDrawUsage); g.setAttribute('slot', slot);
        const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.name = name; this.group.add(mesh); return g; }, g = body(geometry), far = body(plain);
      this.kinds[name] = { name, room, data, attr, look, lattr, g, far, away: new Uint8Array(room), shown: -1, half: P.half, count: 0, list: [], dirty: true };
    }
  }
  /** Puts a piece in the world. moving: it falls. loose: may be reused when there is no room. */
  add(kind, { p, q, size = 1, v = null, w = null, glow = 0, fresh = 0, loose = true, tag = null }) {
    if (!q) q0.set(R() - 0.5, R() - 0.5, R() - 0.5, R() - 0.5).normalize();
    if (this.amount < 1 && loose && v && size < 0.45) { this.owed += this.amount; if (this.owed < 1) return null; this.owed--; }
    const K = this.kinds[kind]; let B;
    if (K.count < K.room) { B = { K, id: K.count++, p: V(), q: Q(), v: V(), w: V(), p0: V(), q0: Q() }; K.list.push(B); this.bodies.push(B); }
    else { B = K.list.filter((x) => x.loose).sort((x, y) => x.born - y.born)[0]; if (!B) return null; }
    B.p.copy(p); if (q) B.q.copy(q); else B.q.copy(q0); B.tick = -9;
    B.size = size; B.loose = loose; B.born = (this.age = (this.age ?? 0) + 1); B.tag = tag; B.glow = glow; B.fresh = fresh; B.still = 0; B.hits = 0; B.gone = false;
    B.half = K.half.map((h) => h * size); B.r2 = (B.half[0] ** 2 + B.half[1] ** 2 + B.half[2] ** 2) * 0.36; B.reach = Math.hypot(...B.half);
    B.awake = !!v; B.v.set(0, 0, 0); B.w.set(0, 0, 0); if (v) B.v.copy(v); if (w) B.w.copy(w);
    this.put(B); return B;
  }
  put(B) {
    const K = B.K; m0.compose(B.p, B.q, s0.setScalar(B.gone ? 0.0001 : B.size)); K.data.set(m0.elements, B.id * 16);
    K.look[B.id * 4] = B.glow; K.look[B.id * 4 + 1] = B.fresh; K.dirty = true;
  }
  /** Before a step: where everything that moves is now. */
  before() { this.tick = (this.tick ?? 0) + 1; for (const B of this.bodies) if (B.awake || B.held) { B.p0.copy(B.p); B.q0.copy(B.q); B.tick = this.tick; } }
  /** Drawn between the last two steps. */
  show(k) {
    const last = this.late ?? []; this.late = []; for (const B of last) if (B.tick !== this.tick) this.put(B);
    for (const B of this.bodies) if (B.tick === this.tick && !B.gone) { a.copy(B.p); q1.copy(B.q); if (B.p0.distanceToSquared(a) < 1) { B.p.lerpVectors(B.p0, a, k); B.q.copy(B.q0).slerp(q1, k); this.put(B); B.p.copy(a); B.q.copy(q1); } else this.put(B); this.late.push(B); }
    this.flush();
  }
  flush() { for (const K of Object.values(this.kinds)) if (K.dirty) { K.attr.needsUpdate = K.lattr.needsUpdate = true; K.dirty = false; } }
  /** Which are close enough to the eye to be drawn in full. A stone that has changed over stays so for a few metres. */
  sort(eye) {
    for (const K of Object.values(this.kinds)) { let news = K.shown !== K.count; for (let i = 0; i < K.count; i++) { const B = K.list[i], d = Math.hypot(B.p.x - eye.x, B.p.y - eye.y, B.p.z - eye.z), w = 20 + 20 * B.size, x = this.all ?? (d > w + 3 ? 1 : d < w ? 0 : K.away[B.id]); if (x !== K.away[B.id]) { K.away[B.id] = x; news = true; } }
      if (!news) continue; const A = K.g.attributes.slot, Z = K.far.attributes.slot; let n = 0, m = 0; for (let i = 0; i < K.count; i++) if (K.away[i]) Z.array[m++] = i; else A.array[n++] = i; K.g.instanceCount = n; K.far.instanceCount = m; K.shown = K.count; A.needsUpdate = Z.needsUpdate = true; }
  }
  /** The valley as it was before the first blow, to come back to. */
  remember() { this.kept = this.bodies.map((B) => ({ B, p: B.p.clone(), q: B.q.clone(), size: B.size, glow: B.glow, fresh: B.fresh, loose: B.loose, born: B.born })); this.rooms = Object.values(this.kinds).map((K) => [K, K.count]); }
  restore() {
    this.age = 0; this.owed = 0; this.late = []; if (!this.kept) return this.remember();
    for (const [K, n] of this.rooms) { for (const B of K.list.slice(n)) { B.gone = true; B.awake = false; this.put(B); } K.count = n; K.list.length = n; K.dirty = true; }
    for (const { B, p, q, ...o } of this.kept) { Object.assign(B, o, { awake: false, gone: false, still: 0, hits: 0, held: false, tick: -9 }); B.p.copy(p); B.q.copy(q); B.v.set(0, 0, 0); B.w.set(0, 0, 0); B.half = B.K.half.map((h) => h * B.size); B.r2 = (B.half[0] ** 2 + B.half[1] ** 2 + B.half[2] ** 2) * 0.36; B.reach = Math.hypot(...B.half); this.put(B); }
    this.bodies = this.kept.map((k) => k.B);
  }
  wake(B, v, w) { B.awake = true; B.still = 0; if (v) B.v.add(v); if (w) B.w.add(w); }
  update(dt) {
    const steps = dt > 0.012 ? 2 : 1, h = Math.min(dt, 0.034) / steps;
    for (const B of this.bodies) {
      if (B.glow > 0.001 && B.awake === false) { B.glow = Math.max(0, B.glow - dt * 0.09); this.put(B); }
      if (!B.awake) continue;
      for (let s = 0; s < steps; s++) this.step(B, h);
      if (B.glow > 0) B.glow = Math.max(0, B.glow - dt * 0.12);
      this.put(B);
    }
  }
  step(B, h) {
    B.v.y -= 9.81 * h; B.p.addScaledVector(B.v, h);
    const wl = B.w.length(); if (wl > 1e-5) { q0.setFromAxisAngle(a.copy(B.w).divideScalar(wl), wl * h); B.q.premultiply(q0).normalize(); }
    const gy = this.heightAt(B.p.x, B.p.z);
    if (B.p.y - B.reach < gy + 0.3) {
      const e = 0.35; n.set(this.heightAt(B.p.x - e, B.p.z) - this.heightAt(B.p.x + e, B.p.z), 2 * e, this.heightAt(B.p.x, B.p.z - e) - this.heightAt(B.p.x, B.p.z + e)).normalize();
      let deep = 0, hard = 0;
      for (let i = 0; i < 8; i++) {
        rel.set(i & 1 ? B.half[0] : -B.half[0], i & 2 ? B.half[1] : -B.half[1], i & 4 ? B.half[2] : -B.half[2]).applyQuaternion(B.q);
        const pen = (gy - (rel.x * n.x + rel.z * n.z) / n.y) - (B.p.y + rel.y);
        if (pen <= 0) continue;
        deep = Math.max(deep, pen);
        dv.crossVectors(B.w, rel).add(B.v); const vn = dv.dot(n);
        if (vn < 0) {
          hard = Math.max(hard, -vn);
          c.crossVectors(rel, n); const jn = (-(1 + (vn < -2.5 ? 0.22 : 0)) * vn) / (1 + c.lengthSq() / B.r2) * 0.55;
          B.v.addScaledVector(n, jn); B.w.addScaledVector(c, jn / B.r2);
          // friction: turf grips
          a.copy(dv).addScaledVector(n, -vn); const vt = a.length();
          if (vt > 1e-4) { a.divideScalar(-vt); b.crossVectors(rel, a); const jt = Math.min(vt / (1 + b.lengthSq() / B.r2) * 0.55, jn * 0.85 + 0.02); B.v.addScaledVector(a, jt); B.w.addScaledVector(b, jt / B.r2); }
        }
      }
      if (deep > 0) {
        B.p.addScaledVector(n, Math.min(deep, 0.4) * 0.4); B.w.multiplyScalar(1 - 2.2 * h); B.v.multiplyScalar(1 - 1.2 * h);
        if (hard > 2.2 && this.onHit && B.hits++ < 3) this.onHit(B, hard);
        B.still = B.v.lengthSq() < 0.08 && B.w.lengthSq() < 0.14 ? B.still + h : 0;
        if (B.still > 0.4) { B.awake = false; B.p.y -= 0.03; }
      }
    }
    if (B.p.y < gy - 6) B.awake = false;
  }
}

/** The old ring: seven columns still standing after a fashion, a gate with its beam, and what has fallen since. */
export function buildRuins(rubble) {
  const r = rnd(4123), H = rubble.heightAt, P = V(), E = new THREE.Euler(), columns = [];
  const up = (x, z, drums, top, turn = 0) => {
    let y = H(x, z) + 0.12; const col = { x, z, r: 1.0, parts: [], top: 0, down: false };
    const put = (kind, h, o = {}) => { P.set(x + (r() - 0.5) * 0.05, y + h, z + (r() - 0.5) * 0.05); col.parts.push(rubble.add(kind, { p: P, q: Q().setFromEuler(E.set(0, o.turn ?? r() * 6.28, 0)), loose: false, tag: col })); };
    put('plinth', 0.36, { turn }); y += 0.72;
    for (let i = 0; i < drums; i++) { const last = i === drums - 1 && top === 'broken'; put(last ? 'stump' : 'drum', 0.72); y += 1.44; }
    if (top === 'capital') { put('capital', 0.42, { turn }); y += 0.74; }
    col.top = y; columns.push(col); return col;
  };
  // the gate you came in by
  const gz = 35, w = 2.35; up(-w - 4.6, gz, 4, 'capital'); up(-w - 4.6 + 4.7, gz + 0.2, 4, 'capital');
  P.set(-w - 2.25, columns[0].top + 0.42, gz + 0.1); columns[0].beam = columns[1].beam = rubble.add('lintel', { p: P, q: Q().setFromEuler(E.set(0, -0.03, 0.012)), loose: false, tag: columns[0] });
  up(15, 25, 4, 'broken'); up(-25, 17, 5, 'capital'); up(-31, -4, 3, 'broken'); up(-23, -25, 4, 'broken'); up(17, -27, 5, 'broken'); up(9.5, 38, 1, 'broken');
  const lie = (kind, x, z, e, sink = 0, size = 1) => { const y = H(x, z); P.set(x, y + 0.62 - sink, z); rubble.add(kind, { p: P, q: Q().setFromEuler(E.set(...e)), loose: false, size }); };
  lie('drum', 18.4, 27.2, [1.57, 0.4, 0.3], 0.02); lie('drum', 20.1, 24.6, [1.6, 1.3, 0], 0.1); lie('stump', -27.8, 19.4, [1.5, 2.2, 0.2], 0.1); lie('capital', -22.4, 20.6, [0.5, 0.4, 2.7], 0.25); lie('lintel', -33.5, -8.4, [0.12, 1.2, 0.05], 0.35);
  lie('drum', -20.5, -28.2, [1.5, 0.8, 0], 0.2); lie('drum', 12.0, 36.4, [1.6, 2.4, 0], 0.12); lie('stump', 7.0, 40.2, [1.4, 0.4, 0.3], 0.2);
  return columns;
}
/** Boulders dropped by the ice, a few big, most small, more along the river. */
export function scatterBoulders(rubble, growthAt, riverX) {
  const r = rnd(991), H = rubble.heightAt, E = new THREE.Euler(), P = V(); let k = 0;
  const put = (x, z, s) => { P.set(x, H(x, z) + s * (0.28 - r() * 0.3), z); rubble.add('boulder', { p: P, q: Q().setFromEuler(E.set((r() - 0.5) * 0.5, r() * 6.28, (r() - 0.5) * 0.5)), size: s, loose: false }); k++; };
  for (let i = 0; i < 46; i++) { const z = (r() - 0.5) * 150, x = riverX(z) + (r() < 0.5 ? -1 : 1) * (r() * 6.5); put(x, z, 0.22 + r() ** 3 * 1.1); }
  for (let i = 0; i < 60; i++) { const an = r() * 6.28, d = 30 + r() * 75; put(Math.cos(an) * d, Math.sin(an) * d, 0.25 + r() ** 2.5 * (d > 48 ? 2.6 : 0.6)); }
  void growthAt; return k;
}
void attribute;
