// The fight is reckoned 120 times a second, whatever the screen does. A picture falls somewhere between two of those steps,
// and is drawn there: bodies, cloak, stones and eye are set between the last two states, and put back before the next step.
import * as THREE from 'three/webgpu';

import { view } from './view.js';

export const STEP = 1 / 120;
const ONE = new THREE.Vector3(1, 1, 1), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();

/** A skeleton and the sword in its hand. */
class Body {
  constructor(pose) { this.pose = pose; this.n = pose.rig.names.length + 1; this.was = new Float64Array(this.n * 7); this.is = new Float64Array(this.n * 7); }
  take(to) { const r = this.pose.rig, S = this.pose.sword; for (let i = 0, o = 0; i < this.n; i++, o += 7) { const p = r.wp[i] ?? S.p, q = r.wq[i] ?? S.q; to[o] = p.x; to[o + 1] = p.y; to[o + 2] = p.z; to[o + 3] = q.x; to[o + 4] = q.y; to[o + 5] = q.z; to[o + 6] = q.w; } }
  set(k) {
    const r = this.pose.rig, S = this.pose.sword, A = this.was, B = this.is; if (Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) > 0.6) k = 1;   // put somewhere else: there is nothing in between
    for (let i = 0, o = 0; i < this.n; i++, o += 7) { const p = r.wp[i] ?? S.p, q = r.wq[i] ?? S.q; if (k === 1) { p.set(B[o], B[o + 1], B[o + 2]); q.set(B[o + 3], B[o + 4], B[o + 5], B[o + 6]); continue; }
      p.set(A[o] + (B[o] - A[o]) * k, A[o + 1] + (B[o + 1] - A[o + 1]) * k, A[o + 2] + (B[o + 2] - A[o + 2]) * k); const s = A[o + 3] * B[o + 3] + A[o + 4] * B[o + 4] + A[o + 5] * B[o + 5] + A[o + 6] * B[o + 6] < 0 ? -1 : 1, j = 1 - k; q.set(A[o + 3] * j + B[o + 3] * k * s, A[o + 4] * j + B[o + 4] * k * s, A[o + 5] * j + B[o + 5] * k * s, A[o + 6] * j + B[o + 6] * k * s).normalize(); }
    return k;
  }
}

export class Between {
  constructor(fight, world, camera) {
    this.f = fight; this.w = world; this.c = camera; this.king = new Body(fight.king.pose); this.hero = new Body(fight.hero.pose); this.moved = false; const n = fight.hero.cape.p.length; this.cape = [new Float32Array(n), new Float32Array(n)];
    this.eye = [0, 1].map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 50, t: 0, now: 0, cover: 0, near: 0, wide: 1 })); this.m = new THREE.Matrix4(); this.skins = [fight.king.skin.data, fight.hero.skin.data].map((d) => [d, new Float32Array(d.length)]); fight.hero.cape.unseen = true;
  }
  /** Everything as it really stands, before it is reckoned on. */
  back() { if (!this.moved) return; this.moved = false; this.king.set(1); this.hero.set(1); for (const [d, k] of this.skins) d.set(k); const E = this.eye[1], C = this.c; C.position.copy(E.p); C.quaternion.copy(E.q); C.fov = E.fov; C.updateProjectionMatrix(); C.updateMatrixWorld(); }
  look(i, t) { const E = this.eye[i], C = this.c; E.p.copy(C.position); E.q.copy(C.quaternion); E.fov = C.fov; E.t = this.f.t; E.now = t; E.cover = this.f.eye.cover; E.near = this.f.eye.near; E.wide = this.f.eye.wide ?? 1; }
  before(t) { this.king.take(this.king.was); this.hero.take(this.hero.was); this.cape[0].set(this.f.hero.cape.shown); this.look(0, t); }
  after(t) { this.king.take(this.king.is); this.hero.take(this.hero.is); this.cape[1].set(this.f.hero.cape.shown); this.look(1, t); for (const [d, k] of this.skins) k.set(d); }
  /** After something was put in its place without a step: both states are this one. */
  both(t) { this.before(t); this.after(t); }
  /** k 0..1: where between the last two steps this picture is. Returns the world's time there. */
  show(k) {
    const F = this.f, K = F.king, h = F.hero, [A, B] = this.eye, C = this.c; this.moved = true;
    this.king.set(k); K.pose.rig.skin(K.skin.data); K.skin.attr.needsUpdate = true; K.swordMesh.matrix.compose(K.pose.sword.p, K.pose.sword.q, ONE); K.swordMesh.matrixWorldNeedsUpdate = true;
    const j = this.hero.set(k), c = h.cape, [u, v] = this.cape; for (let i = 0; i < c.shown.length; i++) c.shown[i] = u[i] + (v[i] - u[i]) * j; h.place2(); c.draw(); c.shown.set(v);
    F.crust.show(k); this.w.rubble.show(k);
    // over a cut there is nothing in between
    const cut = A.p.distanceToSquared(B.p) > 0.8 || A.q.angleTo(B.q) > 0.30 || Math.abs(A.fov - B.fov) > 3, e = cut ? 1 : k; C.position.lerpVectors(A.p, B.p, e); C.quaternion.copy(qa.copy(A.q).slerp(qb.copy(B.q), e)); C.fov = A.fov + (B.fov - A.fov) * e; C.updateProjectionMatrix(); C.updateMatrixWorld();
    view.eye.value.copy(C.position); view.to.value.copy(h.pose.rig.joint('chest')); view.near.value = B.near; view.wide.value = B.wide; view.k.value = B.near * (cut ? B.cover : A.cover + (B.cover - A.cover) * k);
    F.trails(A.t + (B.t - A.t) * k); return A.now + (B.now - A.now) * k;
  }
}
