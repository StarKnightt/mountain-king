// The hill that has settled over him: one shell of turf and stone in forty pieces, each a bone of its own. When he wakes the
// pieces crack apart, light comes up between them, and they slide off him one after another and lie where they fall.
import * as THREE from 'three/webgpu';
import { sculpt } from '../sdf/build.js';
import { Skin, stoneMaterial } from './stone.js';

const W = { b: 1 }, e = (c, r, k = 0.7, q) => ({ t: 'ell', c, r, k, q, w: W }), bx = (c, b, q, k = 0.35) => ({ t: 'box', c, b, rr: 0.35, k, q, w: W });
/** In the frame of the sleeping king, ground at 0. */
const HILL = {
  bones: ['b'],
  solids: [
    e([0, 0.6, -2.6], [7.4, 4.4, 5.4], 1.2), e([0.3, 3.4, -2.4], [4.9, 4.3, 4.0], 1.2), e([-0.2, 6.3, -1.0], [3.9, 2.5, 2.9], 1.0),
    e([4.3, 2.4, 0.8], [2.4, 3.6, 2.7], 0.8), e([-4.3, 2.4, 0.8], [2.4, 3.7, 2.8], 0.8),
    e([0, 0.3, 2.6], [5.8, 2.6, 2.9], 1.0), bx([2.7, 5.6, 0.4], [1.3, 1.1, 1.2], [10, 20, -16]), bx([-3.2, 6.0, 0.0], [1.4, 1.2, 1.3], [0, -30, 14]),
    bx([5.6, 1.2, -1.4], [1.3, 1.6, 1.7], [4, 20, 8]), bx([-5.8, 1.4, -1.0], [1.2, 1.8, 1.5], [0, 35, -8]), bx([-2.0, 1.4, 4.3], [1.2, 1.2, 1.0], [-12, 24, 0]), bx([2.3, 1.1, 4.4], [1.3, 1.0, 1.0], [-8, -20, 6]),
    e([0, -0.4, 0], [9.6, 1.5, 8.4], 1.6),
    // the face is left free
    { t: 'ell', op: 's', c: [0, 6.6, 4.1], r: [1.9, 3.0, 2.7], k: 0.6, w: W },
  ],
  style: { kind: 'rock', reach: 0.8, soft: 0.4, stiff: 1, spacing: 2.7, plate: 1.0, layer: 0.7, groove: 0.16, big: 0.34, mid: 0.13, small: 0.04, shelf: 0.16, fine: [], joints: [], occ: 1.4 },
  box: [-10.4, -0.8, -9.4, 10.4, 10.4, 8.6],
};
const a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1);

export class Crust {
  async make({ rock, noise, time, voxel, heightAt, x, z, yaw }) {
    this.heightAt = heightAt; const R = await sculpt({ name: 'crust', ...HILL, voxel });
    const seeds = R.seeds, n = this.n = seeds.length / 4, info = R.geometry.getAttribute('aInfo').array, bone = R.geometry.getAttribute('aBone').array, wgt = R.geometry.getAttribute('aWeight').array;
    for (let i = 0; i < info.length / 4; i++) { const p = Math.max(0, info[i * 4 + 2]); bone.set([p, 0, 0, 0], i * 4); wgt.set([255, 0, 0, 0], i * 4); }
    this.skin = new Skin(n, n);
    const mat = stoneMaterial({ skin: this.skin, rock, noise, time, mossy: 1.0, grew: [0, 1, 0], turf: true }); mat.side = THREE.DoubleSide; mat.shadowSide = THREE.DoubleSide; this.mat = mat;
    this.mesh = new THREE.Mesh(R.geometry, mat); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.geometry = R.geometry;
    this.base = new THREE.Vector3(x, heightAt(x, z), z); this.turn = new THREE.Quaternion().setFromAxisAngle(b.set(0, 1, 0), yaw);
    this.bits = Array.from({ length: n }, (_, i) => ({ c: new THREE.Vector3(seeds[i * 4], seeds[i * 4 + 1], seeds[i * 4 + 2]), p: new THREE.Vector3(), q: new THREE.Quaternion(), v: new THREE.Vector3(), w: new THREE.Vector3(), free: 0, rest: false }));
    this.reset();
  }
  reset() { this.wide = 0; this.shake = 0; for (const t of this.bits) { t.p.copy(t.c).applyQuaternion(this.turn).add(this.base); t.q.copy(this.turn); t.free = 0; t.rest = false; t.sunk = 0; } this.done = false; this.write(); this.mesh.visible = true; this.mat.userData.u.heat.value = 0; }
  write() { for (let i = 0; i < this.n; i++) { const t = this.bits[i]; a.copy(t.c).applyQuaternion(t.q); m.compose(b.copy(t.p).sub(a), t.q, ONE); this.skin.data.set(m.elements, i * 16); } this.skin.attr.needsUpdate = true; }
  /** Lets go of a share of the pieces, the highest first. */
  shed(share, out) {
    const left = this.bits.filter((t) => !t.free).sort((x, y) => y.c.y - x.c.y), n = Math.ceil(left.length * share);
    left.slice(0, n).forEach((t, i) => { t.wait = Math.random() * 0.5 + i * 0.012; t.free = 1; out?.(t); });
  }
  update(dt, time) {
    if (this.done || dt <= 0) return;
    let busy = false;
    for (const t of this.bits) {
      if (!t.free) { // still held: it only trembles and lifts a little as he breathes under it
        a.copy(t.c).applyQuaternion(this.turn).add(this.base); b.copy(t.c); b.y -= 2.5; b.normalize().multiplyScalar(this.wide * (0.5 + (t.c.y > 1 ? 0.5 : 0))).applyQuaternion(this.turn);
        t.p.copy(a).add(b); if (this.shake > 0) { const k = this.shake * 0.03; t.p.x += Math.sin(time * 61 + t.c.x * 9) * k; t.p.y += Math.sin(time * 73 + t.c.z * 7) * k; t.p.z += Math.sin(time * 67 + t.c.y * 5) * k; } busy = true; continue;
      }
      if (t.rest) { if (t.sunk < 1) { t.sunk = Math.min(1, t.sunk + dt / 5); t.p.y -= (dt / 5) * 3.6; busy = true; } continue; } busy = true;   // earth goes back to earth
      if (t.wait > 0) { t.wait -= dt; if (t.wait <= 0) { b.copy(t.c); b.y = 0; b.normalize().applyQuaternion(this.turn); t.v.copy(b).multiplyScalar(2.6 + Math.random() * 3.2); t.v.y = 0.6 + Math.random() * 1.4; t.w.set(b.z, 0, -b.x).multiplyScalar(0.5 + Math.random() * 1.1); t.w.y = (Math.random() - 0.5) * 0.6; } continue; }
      t.v.y -= 9.81 * dt; t.p.addScaledVector(t.v, dt);
      const wl = t.w.length(); if (wl > 1e-4) { q.setFromAxisAngle(a.copy(t.w).divideScalar(wl), wl * dt); t.q.premultiply(q).normalize(); }
      // rides down over what is left of the hill, and lands on the turf
      const g = this.heightAt(t.p.x, t.p.z) - 0.1;
      if (t.p.y < g + 0.25) { if (t.v.y < -2.5 && this.onLand) this.onLand(t.p, -t.v.y); t.p.y = Math.max(t.p.y, g); t.v.y *= -0.12; const f = Math.exp(-dt * 4.5); t.v.x *= f; t.v.z *= f; t.w.multiplyScalar(Math.exp(-dt * 5)); t.lie = (t.lie ?? 0) + dt; if (t.lie > 1.1) { t.rest = true; } }
      else t.lie = 0;
    }
    this.write(); if (!busy) this.done = true;
  }
}
