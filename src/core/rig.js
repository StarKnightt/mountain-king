// A skeleton whose bones all rest unturned. Every rotation is therefore spoken in plain world axes of the standing figure:
// x tips forward, y turns left, z leans. Used by the king and by the warrior.
import * as THREE from 'three/webgpu';

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const t0 = V(), t1 = V(), t2 = V(), t3 = V(), t4 = V(), q0 = Q(), m0 = new THREE.Matrix4();
const X = V(), Y = V(), Z = V();

export class Rig {
  constructor(joints, parents) {
    this.names = Object.keys(joints);
    this.id = Object.fromEntries(this.names.map((n, i) => [n, i]));
    this.rest = this.names.map((n) => new THREE.Vector3(...joints[n]));
    this.parent = this.names.map((n) => (parents[n] === null ? -1 : this.id[parents[n]]));
    this.off = this.names.map((n, i) => (this.parent[i] < 0 ? this.rest[i].clone() : this.rest[i].clone().sub(this.rest[this.parent[i]])));
    this.q = this.names.map(Q);          // own rotation
    this.wq = this.names.map(Q);         // rotation in the world
    this.wp = this.names.map(V);         // joint in the world
    this.pos = new THREE.Vector3(); this.rot = new THREE.Quaternion();
    this.free = new Uint8Array(this.names.length);   // 1: wq was set by hand (ik), leave it
  }
  /** World places of all joints from the root down (parents come first in the list). */
  forward(from = 0) {
    for (let i = from; i < this.names.length; i++) {
      const p = this.parent[i];
      if (p < 0) { this.wq[i].copy(this.rot).multiply(this.q[i]); this.wp[i].copy(this.pos); continue; }
      this.wp[i].copy(this.off[i]).applyQuaternion(this.wq[p]).add(this.wp[p]);
      if (!this.free[i]) this.wq[i].copy(this.wq[p]).multiply(this.q[i]);
    }
  }
  joint(name) { return this.wp[this.id[name]]; }
  turn(name) { return this.wq[this.id[name]]; }
  /** Where a point of the resting figure is now. */
  point(name, x, y, z, out = V()) { const i = this.id[name], r = this.rest[i]; return out.set(x - r.x, y - r.y, z - r.z).applyQuaternion(this.wq[i]).add(this.wp[i]); }

  /**
   * Two bone reach: a -> b -> c, so that c lands on target, the middle joint pointing toward pole.
   * soft keeps the limb from snapping straight. Returns how far short it fell.
   */
  reach(a, b, c, target, pole, soft = 0.02) {
    const ia = this.id[a], ib = this.id[b], ic = this.id[c], A = this.wp[ia];
    const la = this.off[ib].length(), lb = this.off[ic].length();
    const d = t0.copy(target).sub(A), dist = d.length(), max = (la + lb) * (1 - soft * 0.25);
    // ease into full stretch
    let L = dist; const s = max * (1 - soft * 2);
    if (L > s) L = s + (max - s) * (1 - Math.exp(-(L - s) / (max - s)));
    L = Math.max(L, Math.abs(la - lb) * 1.02 + 0.001);
    d.normalize();
    const n = t1.copy(pole).addScaledVector(d, -pole.dot(d)); if (n.lengthSq() < 1e-6) n.set(0, 0, 1); n.normalize();
    const cos = Math.min(1, Math.max(-1, (la * la + L * L - lb * lb) / (2 * la * L))), sin = Math.sqrt(1 - cos * cos);
    const B = t2.copy(A).addScaledVector(d, la * cos).addScaledVector(n, la * sin), C = t3.copy(A).addScaledVector(d, L);
    this.wp[ib].copy(B); this.wp[ic].copy(C);
    if (this.swing?.[a]) {   // arms: turn by way of a comfortable middle place, so stone and cloth twist as little as they can
      const F = this.wq[this.parent[ia]], to = t4.copy(B).sub(A).applyQuaternion(q0.copy(F).invert()).normalize(), mid = this.swing[a];
      this.wq[ia].setFromUnitVectors(mid, to).multiply(q0.setFromUnitVectors(t0.copy(this.off[ib]).normalize(), mid)).premultiply(F);
      const U = this.wq[ia]; to.copy(C).sub(B).applyQuaternion(q0.copy(U).invert()).normalize();
      this.wq[ib].setFromUnitVectors(t0.copy(this.off[ic]).normalize(), to).premultiply(U);
    } else {
      this.aim(ia, this.off[ib], t4.copy(B).sub(A), n, a, b, c);
      this.aim(ib, this.off[ic], t4.copy(C).sub(B), n, a, b, c);
    }
    this.free[ia] = this.free[ib] = 1;
    return dist - L;
  }
  /** Turns bone i so its resting direction dir points along to, the bend side facing n. */
  aim(i, dir, to, n, a, b, c) {
    const bend = (this.bends ??= {})[a] ??= (() => {
      // resting side of the bend: the middle joint's offset from the straight line
      const A = this.rest[this.id[a]], B = this.rest[this.id[b]], C = this.rest[this.id[c]], u = C.clone().sub(A).normalize(), v = B.clone().sub(A);
      v.addScaledVector(u, -v.dot(u));
      const hint = this.hints?.[a]; if (hint) v.set(...hint); return v.normalize();
    })();
    basis(dir, bend, q0); q0.invert();
    basis(to, n, this.wq[i]); this.wq[i].multiply(q0);
  }
  /** Writes bone matrices (4x4, column major) for the skin. */
  skin(out) {
    for (let i = 0; i < this.names.length; i++) {
      const r = this.rest[i], q = this.wq[i], p = this.wp[i];
      m0.makeRotationFromQuaternion(q);
      t0.copy(r).applyQuaternion(q);
      m0.elements[12] = p.x - t0.x; m0.elements[13] = p.y - t0.y; m0.elements[14] = p.z - t0.z;
      out.set(m0.elements, i * 16);
    }
  }
}
/** Rotation whose y is along dir and whose z leans toward side. */
function basis(dir, side, out) {
  Y.copy(dir).normalize(); Z.copy(side).addScaledVector(Y, -side.dot(Y)); if (Z.lengthSq() < 1e-8) Z.set(0.01, 0.02, 1).addScaledVector(Y, -Y.z); Z.normalize(); X.crossVectors(Y, Z);
  return out.setFromRotationMatrix(m0.makeBasis(X, Y, Z));
}
