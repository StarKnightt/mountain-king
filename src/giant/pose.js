// From a handful of numbers to the whole king: hips and back first, then the feet are set on the ground, then the arms swing
// from the chest, and the wrist turns the sword.
import * as THREE from 'three/webgpu';
import { Rig } from '../core/rig.js';
import { JOINTS, PARENTS } from './body.js';

const D = Math.PI / 180;
/** Every channel and its value when he stands at ease. Angles in degrees, lengths in metres. Forward is +z, his left +x. */
export const REST = {
  // hips: offset from standing, then pitch (forward), yaw (left), roll (to his right shoulder down +)
  hx: 0, hy: -0.55, hz: 0, hp: 6, hw: 0, hr: 0,
  // back: whole bend shared by belly and chest
  sp: 14, sw: 0, sr: 0, np: 4, nw: 0, nr: 0, jaw: 0,
  // shoulders: lift and push forward
  luL: 0, fwL: 4, luR: 0, fwR: 4,
  // arms from the chest: az outward, el up (past 90 = behind the head), r = how stretched, eb = elbow swing
  azL: 24, elL: -66, rL: 0.86, ebL: 0, azR: 30, elR: -56, rR: 0.82, ebR: 0,
  // left wrist: cock, side, roll about the forearm
  wcL: 0, wsL: 0, wrL: 0,
  // fingers: 0 open, 1 fist
  fL: 0.35, fR: 1,
  // hands held to a place on the ground plan (x, y, z) by share g
  gL: 0, gxL: 3, gyL: 1, gzL: 3, gR: 0, gxR: -3, gyR: 1, gzR: 3,
  // left hand joins the grip of the sword
  two: 0,
  // the blade: bp up from level (90 = straight up, 140 = over the shoulder), by toward his left, er the way the edge travels
  // (0 falling, 90 sweeping to his left, -90 to his right), tip: share by which the point is laid at height ty over the ground
  bp: -14, by: -20, er: 0, tip: 1, ty: 0.55,
  // feet: place, height, turned out, heel up (+) or toes up (-)
  lx: 2.25, ly: 0, lz: 0.9, lw: 14, lp: 0, rx: -2.35, ry: 0, rz: -0.9, rw: -22, rp: 0,
  knL: 10, knR: -14,
};

export const BLADE = 11.2;                               // metres from fist to point
const M4 = new THREE.Matrix4();
const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
const a = v(), b = v(), c = v(), d = v(), qa = q(), qb = q(), qc = q(), q0 = q();
const rot = (out, x, y, z) => out.setFromEuler(e.set(x * D, y * D, z * D, 'YXZ'));

export class KingPose {
  constructor(heightAt) {
    this.heightAt = heightAt;
    this.rig = new Rig(JOINTS, PARENTS);
    this.rig.hints = { armL: [0.25, -0.2, -1], armR: [-0.25, -0.2, -1], thighL: [0.1, 0, 1], thighR: [-0.1, 0, 1] };
    const r = this.rig, len = (x, y) => r.rest[r.id[x]].distanceTo(r.rest[r.id[y]]);
    this.arm = len('armL', 'foreL') + len('foreL', 'handL');
    this.x = 0; this.z = 0; this.yaw = 0;              // where he stands
    this.feet = { L: { p: v(), yaw: 0, pitch: 0 }, R: { p: v(), yaw: 0, pitch: 0 } };   // in the world
    this.sword = { p: v(), q: q() };
    this.aimQ = q();
    this.free = null;                                   // sword not in the hand: { p, q }
    this.grip = [new THREE.Vector3(-4.93, 4.12, 0.5)];  // middle of the right fist at rest
    this.gripL = new THREE.Vector3(4.93, 4.12, 0.5);
    this.shock = 0; this.shockV = 0;                    // body dropping onto its legs
    this.rig.swing = { armL: new THREE.Vector3(0.5, -0.1, 0.86).normalize(), armR: new THREE.Vector3(-0.5, -0.1, 0.86).normalize() };
    this.look = null; this.lookShare = 0;
  }
  /** A place given in his own frame, on the ground plan. */
  toWorld(x, y, z, out) { const s = Math.sin(this.yaw), k = Math.cos(this.yaw); return out.set(this.x + x * k + z * s, y, this.z - x * s + z * k); }

  /** p: channels. feet: 'keys' puts the feet where the channels say, 'world' leaves them where this.feet has them. */
  apply(p, feet = 'keys') {
    const r = this.rig, ground = this.heightAt(this.x, this.z);
    r.free.fill(0);
    r.pos.set(this.x, ground, this.z);
    r.rot.setFromAxisAngle(a.set(0, 1, 0), this.yaw);
    const Q = (n, x, y, z) => rot(r.q[r.id[n]], x, y, z);
    // the pelvis is carried between the feet
    const pel = r.off[r.id.pelvis], home = r.rest[r.id.pelvis];
    pel.set(home.x + p.hx, home.y + p.hy + this.shock, home.z + p.hz);
    Q('pelvis', p.hp, p.hw, p.hr);
    Q('spine', p.sp * 0.5 - p.hp * 0.5, p.sw * 0.45, p.sr * 0.5);
    Q('chest', p.sp * 0.5, p.sw * 0.55, p.sr * 0.5);
    Q('neck', p.np * 0.5 - p.sp * 0.42, p.nw * 0.4, p.nr * 0.4);
    Q('head', p.np * 0.5 - p.sp * 0.3, p.nw * 0.6, p.nr * 0.6);
    Q('jaw', p.jaw, 0, 0);
    const up = (el) => Math.max(0, Math.min(1, (el + 20) / 110)) * 24;
    Q('clavL', 0, -p.fwL, p.luL + up(p.elL)); Q('clavR', 0, p.fwR, -p.luR - up(p.elR));
    r.forward();
    // eyes follow you: the head turns further on its own
    if (this.look && this.lookShare > 0.001) this.gaze(p);

    for (const s of ['L', 'R']) {
      const k = s === 'L' ? 'l' : 'r', f = this.feet[s];
      if (feet === 'keys') { this.toWorld(p[k + 'x'], 0, p[k + 'z'], f.p); f.p.y = this.heightAt(f.p.x, f.p.z) + p[k + 'y']; f.yaw = this.yaw + p[k + 'w'] * D; f.pitch = p[k + 'p'] * D; }
      this.leg(s, f, p['kn' + s]);
    }
    const sgn = { L: 1, R: -1 };
    for (const s of ['R', 'L']) {
      const g = sgn[s], sh = r.joint('arm' + s), qc0 = r.turn('chest');
      const az = p['az' + s] * D, el = p['el' + s] * D, R = p['r' + s] * this.arm;
      a.set(Math.sin(az) * Math.cos(el) * g, Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(R).applyQuaternion(qc0).add(sh);
      const w = p['g' + s];
      if (w > 0) { this.toWorld(p['gx' + s], 0, p['gz' + s], b); b.y = this.heightAt(b.x, b.z) + p['gy' + s]; a.lerp(b, w); }
      if (s === 'L' && p.two > 0) { b.set(0, -1.35, 0).applyQuaternion(this.sword.q).add(this.sword.p); c.copy(this.gripL).sub(r.rest[r.id.handL]).applyQuaternion(r.turn('foreL')); a.lerp(b.sub(c), p.two); }
      // elbow hangs back and out, swung round the arm by eb
      b.set(0.62 * g, -0.45, -0.78).applyQuaternion(qc0);
      if (p['eb' + s]) b.applyAxisAngle(c.copy(a).sub(sh).normalize(), p['eb' + s] * D * g);
      r.reach('arm' + s, 'fore' + s, 'hand' + s, a, b);
      const hand = r.id['hand' + s];
      r.free[hand] = 1;
      if (s === 'L') { rot(qa, p.wcL, p.wsL, 0); qb.setFromAxisAngle(b.copy(r.off[hand]).normalize(), p.wrL * D); r.wq[hand].copy(r.turn('foreL')).multiply(qb).multiply(qa); }
      if (s === 'R') { this.holdSword(p); continue; }
      if (s === 'L' && p.two > 0.01) { // the fist closes round the grip
        qa.copy(this.sword.q).multiply(this.inHand().clone().invert()); r.wq[hand].slerp(qa, p.two);
      }
      if (w > 0.01 && p['f' + s] < 0.9) { // flat on the ground
        rot(qa, -78, 0, 0); qb.setFromAxisAngle(b.set(0, 1, 0), this.yaw).multiply(qa); r.wq[hand].slerp(qb, w * 0.85);
      }
    }
    // fingers and everything still hanging loose
    for (const s of ['L', 'R']) {
      const f = p['f' + s], g = sgn[s];
      for (const n of ['a', 'b', 'c']) { r.q[r.id[n + s + '1']].setFromAxisAngle(a.set(0, 0, 1), -g * f * 82 * D); r.q[r.id[n + s + '2']].setFromAxisAngle(a, -g * f * 88 * D); }
      r.q[r.id['t' + s + '1']].setFromAxisAngle(a.set(0.35, 0, 0.94).normalize(), -g * f * 58 * D); r.q[r.id['t' + s + '2']].setFromAxisAngle(a, -g * f * 48 * D);
    }
    this.keepLimbs();
    return this;
  }
  /** Places loose bones after the limbs were solved, without undoing them. */
  keepLimbs() {
    const r = this.rig;
    for (let i = 0; i < r.names.length; i++) {
      const pa = r.parent[i];
      if (pa < 0) continue;
      const own = r.free[i];
      // solved joints keep the places the solver gave them; the rest hang on their parents
      if (!(own && !/^(arm|thigh)/.test(r.names[i]))) r.wp[i].copy(r.off[i]).applyQuaternion(r.wq[pa]).add(r.wp[pa]);
      if (!own) r.wq[i].copy(r.wq[pa]).multiply(r.q[i]);
    }
  }
  gaze(p) {
    const r = this.rig, head = r.joint('head'), qn = r.turn('neck');
    r.point('head', 0, 13.0, 3, a).sub(r.point('head', 0, 13.0, 1.4, b)).normalize();   // where the face points
    c.copy(this.look).sub(b).normalize();
    qa.setFromUnitVectors(a, c);
    const ang = 2 * Math.acos(Math.min(1, Math.abs(qa.w))), lim = 46 * D;
    qb.identity().slerp(qa, this.lookShare * Math.min(1, lim / Math.max(ang, 1e-3)));
    // half in the neck, half in the head
    qc.identity().slerp(qb, 0.45);
    qn.premultiply(qc); r.free[r.id.neck] = 1;
    head.copy(r.off[r.id.head]).applyQuaternion(qn).add(r.joint('neck'));
    r.wq[r.id.head].premultiply(qb); r.free[r.id.head] = 1;
    // keep the crown up: no lolling
    void p;
  }
  leg(s, f, kn) {
    const r = this.rig, g = s === 'L' ? 1 : -1, foot = r.id['foot' + s];
    qa.setFromAxisAngle(b.set(0, 1, 0), f.yaw);
    // pitch happens about the ball of the foot (heel up) or the heel (toes up)
    const pivot = c.set(0, 0, f.pitch > 0 ? 1.15 : -0.95), ank = d.set(0, 0.95, 0);
    qb.setFromAxisAngle(b.set(1, 0, 0), f.pitch);
    ank.sub(pivot).applyQuaternion(qb).add(pivot).applyQuaternion(qa).add(f.p);
    // knees point where the feet do, a little outward
    a.set(Math.sin(f.yaw + kn * D * 0.4) , 0.05, Math.cos(f.yaw + kn * D * 0.4));
    const t = ank.clone(); void g;
    r.reach('thigh' + s, 'shin' + s, 'foot' + s, t, a.clone());
    r.wq[foot].copy(qa).multiply(qb); r.free[foot] = 1;
    const toe = r.id['toe' + s];
    r.q[toe].setFromAxisAngle(b.set(1, 0, 0), f.pitch > 0 ? -f.pitch * 0.9 : 0);
  }
  /** Turn of the sword against the bones of the right hand at rest: blade forward, edge down. */
  inHand() {
    if (!this._in) { const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0)); this._in = new THREE.Quaternion().setFromRotationMatrix(m); }
    return this._in;
  }
  /** The blade goes where the numbers say; the fist follows it, the arm follows the fist. */
  holdSword(p) {
    const r = this.rig, S = this.sword, hand = r.id.handR, w = r.wp[hand];
    let pitch = p.bp * D; const yaw = this.yaw + p.by * D;
    if (p.tip > 0) { // lay the point on the ground
      const gy = w.y + 0.2, reachF = Math.cos(pitch) * BLADE, tx = w.x + Math.sin(yaw) * reachF, tz = w.z + Math.cos(yaw) * reachF;
      const want = Math.asin(Math.max(-1, Math.min(1, (this.heightAt(tx, tz) + p.ty - gy) / BLADE)));
      pitch += (want - pitch) * p.tip;
    }
    const y = a.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    // edge = axis of the swing x blade
    const er = p.er * D, ax = b.set(Math.cos(yaw) * Math.cos(er), Math.sin(er), -Math.sin(yaw) * Math.cos(er));
    const x = c.crossVectors(ax, y).normalize(), z = d.crossVectors(x, y);
    this.aimQ.setFromRotationMatrix(M4.makeBasis(x, y, z));
    r.wq[hand].copy(this.aimQ).multiply(q0.copy(this.inHand()).invert());
    if (this.free) { S.p.copy(this.free.p); S.q.copy(this.free.q); return; }
    S.p.copy(this.grip[0]).sub(r.rest[hand]).applyQuaternion(r.wq[hand]).add(w);
    S.q.copy(this.aimQ);
  }
}
