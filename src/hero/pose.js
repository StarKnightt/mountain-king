// The warrior's body from numbers, in the same language as the king's. Feet are given as places in the world.
import * as THREE from 'three/webgpu';
import { Rig } from '../core/rig.js';
import { JOINTS, PARENTS, GRIP, GRIP_L, FINGERS } from './body.js';

const D = Math.PI / 180;
/** Standing ready: left foot forward, blade low across the front. */
export const REST = {
  mz: 0, mx: 0, lift: 0,                                  // travel from where the movement began, and height off the ground
  hx: 0, hy: -0.055, hz: 0.0, hp: 3, hw: -14, hr: 0,
  sp: 4, sw: -8, sr: 0, np: -3, nw: 20, nr: 0,
  luL: 0, fwL: 4, luR: 0, fwR: 6,
  azL: 26, elL: -58, rL: 0.80, ebL: 0, azR: 14, elR: -48, rR: 0.76, ebR: 0, inL: 0, inR: 0,   // in: how close to the ribs the elbow goes
  wcL: -8, wsL: 0, wrL: 0,
  two: 0, brace: 0,                                       // left hand on the grip, left palm under the blade
  bp: 24, by: 16, er: 20, sl: 0,                          // sl: the blade turns with the chest and not with the ground plan
  lx: 0.13, ly: 0, lz: 0.24, lw: 6, lp: 0, rx: -0.15, ry: 0, rz: -0.24, rw: -42, rp: 0, knL: 0, knR: 0,
  fL: 0.42, fR: 1,                                        // fingers: 0 open, 1 closed round a grip
  tuck: 0, knees: 0,                                      // feet carried by the hips (a roll, a jump), and how high the knees come with it
};
/** At rest: tall, weight on one leg, the blade hanging along the thigh. Nothing to prove. */
export const CALM = { ...REST, hx: -0.036, hy: -0.010, hz: 0, hp: -1, hw: 6, hr: 3.4, sp: -4, sw: -4, sr: -4.2, np: 1, nw: 0, nr: 0, luL: -2, luR: -2, fwL: -2, fwR: -2, azL: 15, elL: -80, rL: 0.955, ebL: 6, azR: 17, elR: -79, rR: 0.955, ebR: 4, wcL: -6, bp: -58, by: -9, er: 10, lx: 0.150, lz: 0.085, lw: 20, rx: -0.100, rz: -0.035, rw: -12, fL: 0.30 };
const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion(), e = new THREE.Euler();
const a = v(), b = v(), c = v(), d = v(), t = v(), qa = q(), qb = q(), q0 = q(), M4 = new THREE.Matrix4();
const rot = (out, x, y, z) => out.setFromEuler(e.set(x * D, y * D, z * D, 'YXZ'));
const IN = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0))), OUT = IN.clone().invert();

export class HeroPose {
  constructor(heightAt) {
    this.heightAt = heightAt; const r = this.rig = new Rig(JOINTS, PARENTS);
    r.hints = { thighL: [0.05, 0, 1], thighR: [-0.05, 0, 1] };
    r.swing = { armL: new THREE.Vector3(0.45, -0.25, 0.86).normalize(), armR: new THREE.Vector3(-0.45, -0.25, 0.86).normalize() };
    const len = (x, y) => r.rest[r.id[x]].distanceTo(r.rest[r.id[y]]); this.arm = len('armL', 'foreL') + len('foreL', 'handL');
    this.p = v(); this.yaw = 0; this.sword = { p: v(), q: q() }; this.grip = new THREE.Vector3(...GRIP); this.gripL = new THREE.Vector3(...GRIP_L);
    this.look = null; this.lookShare = 0;
  }
  /** p: channels, feet: { L: { p, yaw, pitch }, R } in the world. this.p is where the hips stand over the ground. */
  apply(p, feet) {
    const r = this.rig; r.free.fill(0); r.pos.copy(this.p); r.pos.y += p.lift; r.rot.setFromAxisAngle(a.set(0, 1, 0), this.yaw);
    const Q = (n, x, y, z) => rot(r.q[r.id[n]], x, y, z), pel = r.off[r.id.pelvis], home = r.rest[r.id.pelvis];
    pel.set(home.x + p.hx, home.y + p.hy, home.z + p.hz);
    const curl = Math.min(1, Math.max(0, (p.tuck - 0.25) / 0.5)), back = 1 - curl * curl * (3 - 2 * curl);   // rolled up, the back follows the hips; let go gradually, or the chest would jump
    Q('pelvis', p.hp, p.hw, p.hr); const lean = ((((p.hp + 180) % 360) + 360) % 360) - 180;   // after a somersault he stands at 365 degrees: for the back that is 5
    Q('spine', p.sp * 0.5 - lean * 0.35 * back, p.sw * 0.45, p.sr * 0.5); Q('chest', p.sp * 0.5, p.sw * 0.55, p.sr * 0.5);
    const up = (el) => Math.max(0, Math.min(1, (el + 20) / 110)) * 20;
    Q('neck', p.np * 0.5 - p.sp * 0.45, p.nw * 0.45, p.nr * 0.4); Q('head', p.np * 0.5 - p.sp * 0.3, p.nw * 0.55, p.nr * 0.6);
    Q('clavL', 0, -p.fwL, p.luL + up(p.elL)); Q('clavR', 0, p.fwR, -p.luR - up(p.elR));
    r.forward();
    if (this.look && this.lookShare > 0.01) { // eyes on him
      const h = r.joint('head'); a.set(0, 0, 1).applyQuaternion(r.turn('head')); c.copy(this.look).sub(h).normalize(); qa.setFromUnitVectors(a, c);
      const an = 2 * Math.acos(Math.min(1, Math.abs(qa.w))); qb.identity().slerp(qa, this.lookShare * Math.min(1, (62 * D) / Math.max(an, 1e-3)));
      q0.identity().slerp(qb, 0.4); r.turn('neck').premultiply(q0); r.free[r.id.neck] = 1; h.copy(r.off[r.id.head]).applyQuaternion(r.turn('neck')).add(r.joint('neck')); r.turn('head').premultiply(qb); r.free[r.id.head] = 1;
    }
    for (const s of ['L', 'R']) {
      const f = feet[s], g = s === 'L' ? 1 : -1, id = r.id['foot' + s];
      qa.setFromAxisAngle(b.set(0, 1, 0), f.yaw); qb.setFromAxisAngle(b.set(1, 0, 0), f.pitch); q0.copy(qa).multiply(qb);
      const pivot = c.set(0, 0, f.pitch > 0 ? 0.115 : -0.065); t.set(0, 0.09, -0.02).sub(pivot).applyQuaternion(qb).add(pivot).applyQuaternion(qa).add(f.p);
      if (p.tuck > 0) { d.set(0.1 * g, -0.50 + p.knees * (0.20 + g * 0.05), 0.24 + g * 0.05 + p.knees * 0.10).applyQuaternion(r.turn('pelvis')).add(r.joint('pelvis')); t.lerp(d, p.tuck); q0.slerp(qb.copy(r.turn('pelvis')).multiply(qa.setFromAxisAngle(b.set(1, 0, 0), 0.7)), p.tuck); }
      const kn = f.yaw + (p['kn' + s] ?? 0) * D; a.set(Math.sin(kn), 0.05, Math.cos(kn)); a.addScaledVector(b.set(0, 0, 1).applyQuaternion(r.turn('pelvis')), 0.8 * (1 - Math.min(1, p.tuck))); if (p.tuck > 0) a.lerp(b.set(0, 0.2, 1).applyQuaternion(r.turn('pelvis')), Math.min(1, p.tuck));
      r.reach('thigh' + s, 'shin' + s, 'foot' + s, t, a.clone(), 0.05); r.wq[id].copy(q0); r.free[id] = 1;
      r.q[r.id['toe' + s]].setFromAxisAngle(b.set(1, 0, 0), f.pitch > 0 ? -f.pitch * 0.8 * back : 0);
    }
    for (const s of ['R', 'L']) {
      const g = s === 'L' ? 1 : -1, sh = r.joint('arm' + s), qc = r.turn('chest'), az = p['az' + s] * D, el = p['el' + s] * D, R = p['r' + s] * this.arm, hand = r.id['hand' + s];
      a.set(Math.sin(az) * Math.cos(el) * g, Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(R).applyQuaternion(qc).add(sh);
      if (s === 'L') {
        if (p.two > 0) { b.set(0, -0.082, 0).applyQuaternion(this.sword.q).add(this.sword.p); q0.copy(this.sword.q).multiply(OUT); c.copy(this.gripL).sub(r.rest[hand]).applyQuaternion(q0); a.lerp(b.sub(c), p.two); }
        if (p.brace > 0) { b.set(0, 0.60, 0).applyQuaternion(this.sword.q).add(this.sword.p); c.set(0, -0.05, -0.03).applyQuaternion(qc); a.lerp(b.add(c), p.brace); }
      }
      { const n = p['in' + s] ?? 0; b.set((0.55 - 0.50 * n) * g, -0.62 + 0.10 * n, -0.62 - 0.25 * n).applyQuaternion(qc); } if (p['eb' + s]) b.applyAxisAngle(c.copy(a).sub(sh).normalize(), p['eb' + s] * D * g);
      r.reach('arm' + s, 'fore' + s, 'hand' + s, a, b, 0.05); r.free[hand] = 1;
      if (s === 'R') this.holdSword(p, hand);
      else {
        rot(qa, p.wcL, p.wsL, 0); qb.setFromAxisAngle(b.copy(r.off[hand]).normalize(), p.wrL * D); r.wq[hand].copy(r.turn('foreL')).multiply(qb).multiply(qa);
        if (p.two > 0) r.wq[hand].slerp(q0.copy(this.sword.q).multiply(OUT), p.two);
        if (p.brace > 0) { rot(qa, -70, 10, 0); r.wq[hand].slerp(qa.premultiply(qc), p.brace); }
      }
    }
    for (const s of ['L', 'R']) { // sculpted half open: from there they close round the grip or fall open
      const g = s === 'L' ? 1 : -1; let f = p['f' + s] ?? 1; if (s === 'L') { f = Math.max(f, p.two); f += (0.12 - f) * p.brace; } b.set(0, 0, 1);
      FINGERS.forEach((F, k) => { const slack = (1 - f) * (k - 1.2) * 0.07, t = f + slack; r.q[r.id[F.n + '1' + s]].setFromAxisAngle(b, -g * (t * 86 - 20) * D); r.q[r.id[F.n + '2' + s]].setFromAxisAngle(b, -g * (t * 72 - 24) * D); r.q[r.id[F.n + '3' + s]].setFromAxisAngle(b, -g * (t * 54 - 14) * D); });
      const o = 1 - f; rot(r.q[r.id['t1' + s]], 10 * o, -26 * o * g, 16 * o * g); rot(r.q[r.id['t2' + s]], 0, -18 * o * g, 22 * o * g); rot(r.q[r.id['t3' + s]], 0, -10 * o * g, 16 * o * g);
    }
    for (let i = 1; i < r.names.length; i++) { const pa = r.parent[i], own = r.free[i]; if (!(own && !/^(arm|thigh)/.test(r.names[i]))) r.wp[i].copy(r.off[i]).applyQuaternion(r.wq[pa]).add(r.wp[pa]); if (!own) r.wq[i].copy(r.wq[pa]).multiply(r.q[i]); }
    return this;
  }
  holdSword(p, hand) {
    const r = this.rig, S = this.sword, pitch = p.bp * D, yaw = p.by * D, er = p.er * D;
    const y = a.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)), ax = b.set(Math.cos(yaw) * Math.cos(er), Math.sin(er), -Math.sin(yaw) * Math.cos(er));
    const x = c.crossVectors(ax, y).normalize(), z = d.crossVectors(x, y); qa.setFromRotationMatrix(M4.makeBasis(x, y, z));
    q0.copy(r.rot); if (p.sl > 0) q0.slerp(r.turn('chest'), p.sl);
    S.q.copy(q0).multiply(qa); r.wq[hand].copy(S.q).multiply(OUT); S.p.copy(this.grip).sub(r.rest[hand]).applyQuaternion(r.wq[hand]).add(r.wp[hand]);
  }
}
