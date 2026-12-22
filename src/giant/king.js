// The king as a creature: he stands, walks, turns, strikes, is hurt. pose.js shapes him, clips.js says how he moves; this decides
// where his weight is and keeps his feet where they were put down.
import * as THREE from 'three/webgpu';
import { KingPose, REST } from './pose.js';
import { CLIPS } from './clips.js';

const D = Math.PI / 180, clamp = (x, l, h) => Math.min(h, Math.max(l, x)), lerp = (a, b, t) => a + (b - a) * t, ss = (l, h, x) => { const t = clamp((x - l) / (h - l), 0, 1); return t * t * (3 - 2 * t); };
const angle = (x) => Math.atan2(Math.sin(x), Math.cos(x)), KEYS = Object.keys(REST), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1);
/** The parts of him that can be struck, as thick lines between joints (rest places), with their radius. */
const LIMBS = [
  ['shinL', [1.72, 3.6, 0.2], [1.8, 0.9, 0], 0.95], ['shinR', [-1.72, 3.6, 0.2], [-1.8, 0.9, 0], 0.95], ['footL', [1.9, 0.5, -0.6], [2.1, 0.4, 1.7], 0.62], ['footR', [-1.9, 0.5, -0.6], [-2.1, 0.4, 1.7], 0.62],
  ['thighL', [1.4, 6.4, 0], [1.72, 3.7, 0.2], 1.15], ['thighR', [-1.4, 6.4, 0], [-1.72, 3.7, 0.2], 1.15], ['foreL', [4.15, 7.8, -0.3], [4.8, 5.3, 0.15], 0.95], ['foreR', [-4.15, 7.8, -0.3], [-4.8, 5.3, 0.15], 0.95],
  ['handL', [4.93, 5.0, 0.3], [4.95, 3.3, 0.6], 0.72], ['handR', [-4.93, 5.0, 0.3], [-4.95, 3.3, 0.6], 0.72], ['armL', [3.2, 10.6, -0.2], [4.1, 8.0, -0.3], 1.05], ['armR', [-3.2, 10.6, -0.2], [-4.1, 8.0, -0.3], 1.05],
  ['chest', [0, 10.6, 0], [0, 8.4, 0], 2.1], ['pelvis', [0, 7.6, 0], [0, 6.4, 0], 1.7], ['head', [0, 13.6, 1.2], [0, 12.4, 1.5], 1.15],
];

export class King {
  constructor({ heightAt, skin, seeds, plateW, sword }) {
    this.heightAt = heightAt; this.pose = new KingPose(heightAt); this.skin = skin; this.swordMesh = sword; this.ch = { ...REST }; this.out = {}; this.from = { ...REST }; this.mix = 1; this.blendTime = 0.3;
    const n = this.nPlates = seeds.length / 4, nb = this.pose.rig.names.length; this.plates = Array.from({ length: n }, (_, i) => { const w = Array.from({ length: nb }, (_, j) => [j, plateW[i * nb + j]]).sort((x, y) => y[1] - x[1]).slice(0, 3); return { p: new THREE.Vector3(seeds[i * 4], seeds[i * 4 + 1], seeds[i * 4 + 2]), size: seeds[i * 4 + 3], w, broken: false }; });
    this.limbs = LIMBS.map(([bone, p0, p1, r]) => ({ bone, p0, p1, r, a: new THREE.Vector3(), b: new THREE.Vector3() }));
    this.place(0, -14, 0);
  }
  place(x, z, yaw, clip = null) {
    const P = this.pose; P.x = x; P.z = z; P.yaw = yaw; this.act = null; this.t = 0; this.ph = 0; this.speed = 0; this.gait = 0; this.carry = { x: 0, z: 0 }; this.idleT = 0; this.turning = false; this.out = {}; this.jolt = { sp: 0, sw: 0, sr: 0, hx: 0, hz: 0, hy: 0, np: 0 }; this.joltV = { sp: 0, sw: 0, sr: 0, hx: 0, hz: 0, hy: 0, np: 0 }; this.mix = 1;
    const k = clip ? CLIPS[clip].sample(0, {}) : REST; Object.assign(this.ch, k); this.feet = {};
    for (const [s, g] of [['L', 'l'], ['R', 'r']]) { const p = this.spot(k[g + 'x'], k[g + 'z']); p.y += k[g + 'y']; this.feet[s] = P.feet[s] = { p, yaw: yaw + k[g + 'w'] * D, pitch: k[g + 'p'] * D, on: true, from: new THREE.Vector3(), fy: 0 }; }
    for (const p of this.plates) p.broken = false; this.skin.plates.fill(0); this.skin.plateAttr.needsUpdate = true; this.lookShare = 0; if (clip) this.play(clip, { cut: true }); this.solve(0);
  }
  spot(x, z, out = new THREE.Vector3()) { this.pose.toWorld(x, 0, z, out); out.y = this.heightAt(out.x, out.z); return out; }
  play(name, { cut = false, aim = null, rate = 1 } = {}) {
    const C = CLIPS[name]; Object.assign(this.from, this.ch); this.mix = cut ? 1 : 0; this.blendTime = name === 'reel' || name === 'stagger' || name === 'squeeze' ? 0.12 : name === 'rest' ? 0.3 : 0.4;
    this.act = { c: C, name, t: 0, rate, first: C.sample(0, {}), aim, plant: { L: this.planted('L'), R: this.planted('R') } };
    // where the key poses expect the feet against where they are: his hips stay over his real feet
    this.gait = 0; this.speed = 0; for (const f of Object.values(this.feet)) f.on = true;
    // a foot that a cut-off movement left far out is brought back under him while he winds up, one after the other
    if (!cut) for (const [s, g] of [['L', 'l'], ['R', 'r']]) { const A = this.act, q0 = A.plant[s], w = this.spot(A.first[g + 'x'], A.first[g + 'z'], b), x = w.x - q0.p.x, z = w.z - q0.p.z, l = Math.hypot(x, z), room = 0.9; if (l > room + 0.25) A.fix = { ...A.fix, [s]: { x: x * (1 - room / l), z: z * (1 - room / l), l: l - room, yaw: angle(this.pose.yaw + A.first[g + 'w'] * D - q0.yaw) } }; }
  }
  /** The next movement straight out of this one: his place is brought over his feet first, as at the end of a movement. */
  follow(name, o) { const m = this.act ? this.over() : [0, 0, 0]; this.play(name, o); this.from.hx += m[0]; this.from.hz += m[1]; this.from.hy += m[2]; }
  /** A foot that is in the air as he begins something is set down from there, not dropped. */
  planted(s) { const f = this.feet[s]; return { p: f.p.clone(), yaw: f.yaw, pitch: f.pitch, up: f.on && !this.act ? 0 : Math.max(0, f.p.y - this.heightAt(f.p.x, f.p.z)) }; }
  /** target: { x, z } to face; walk: speed wanted toward it. */
  update(dt, { target = null, walk = 0, look = null, events = () => {} } = {}) {
    this.t += dt; const P = this.pose, ch = this.out;
    for (const k in this.jolt) { this.joltV[k] += (-this.jolt[k] * 95 - this.joltV[k] * 9) * dt; this.jolt[k] += this.joltV[k] * dt; }
    if (this.act) this.acting(dt, target, events); else this.standing(dt, target, walk, events);
    if (this.mix < 1) { this.mix = Math.min(1, this.mix + dt / this.blendTime); const k = this.mix * this.mix * (3 - 2 * this.mix); for (const n of KEYS) { let f = this.from[n]; if (n === 'by') { while (f - ch[n] > 180) f -= 360; while (f - ch[n] < -180) f += 360; } this.ch[n] = lerp(f, ch[n], k); } } else Object.assign(this.ch, ch);
    P.look = look; const want = look ? (this.act ? (this.act.name === 'wake' ? ss(11, 12.2, this.act.t) : /reel|stagger|burst|kneel/.test(this.act.name) ? 0.15 : this.act.name === 'rest' ? 0 : 0.55) : 1) : 0; P.lookShare = this.lookShare = lerp(this.lookShare, want, 1 - Math.exp(-dt * 2.5));
    this.solve(dt);
  }
  solve() {
    const ch = this.ch, keep = {}; for (const k in this.jolt) { keep[k] = ch[k]; ch[k] += this.jolt[k]; } this.pose.apply(ch, 'world'); for (const k in keep) ch[k] = keep[k];
    this.pose.rig.skin(this.skin.data); this.skin.attr.needsUpdate = true; const S = this.pose.sword; this.swordMesh.matrix.compose(S.p, S.q, ONE); this.swordMesh.matrixWorldNeedsUpdate = true;
    for (const L of this.limbs) { this.pose.rig.point(L.bone, ...L.p0, L.a); this.pose.rig.point(L.bone, ...L.p1, L.b); }
  }
  acting(dt, target, events) {
    const A = this.act, P = this.pose, t0 = A.t, H = A.hold, held = H && H.left > 0 && A.t >= H.at; if (held) H.left -= dt; A.t += dt * A.rate * (held ? 0.04 : 1); /* a blow held back: he hangs there, the blade in the air */ const ch = A.c.sample(Math.min(A.t, A.c.length), this.out);
    // he follows you while he raises it, then he is committed
    if (target && A.c.active && A.t < A.c.active[0] - 0.18) { const D0 = Math.hypot(target.x - P.x, target.z - P.z), d = angle(Math.atan2(target.x - P.x, target.z - P.z) + Math.asin(clamp((A.c.side ?? 0) / Math.max(D0, 4), -0.5, 0.5)) - P.yaw), rate = 0.9 * ss(0, 0.4, A.t); P.yaw += clamp(d, -rate * dt, rate * dt); }
    if (A.c.aims && target) { const dx = target.x - P.x, dz = target.z - P.z, s0 = Math.sin(P.yaw), k0 = Math.cos(P.yaw), lx = dx * k0 - dz * s0, lz = dx * s0 + dz * k0, l = Math.hypot(lx, lz) || 1, r = clamp(l, 4.6, 8.6); if (A.t < A.c.aims || !A.hand) A.hand = [clamp((lx / l) * r, -3.4, 4.6), Math.max(3.2, (lz / l) * r)]; ch.gxL = A.hand[0]; ch.gzL = A.hand[1]; }
    if (A.c.fly && A.goal) { const [f1, f2] = A.c.fly, u = clamp((A.t - f1) / (f2 - f1), 0, 1), w = clamp((t0 - f1) / (f2 - f1), 0, 1), e = u - w, dx = (A.goal.x) * e, dz = (A.goal.z) * e; P.x += dx; P.z += dz; for (const f of ['L', 'R']) { A.plant[f].p.x += dx; A.plant[f].p.z += dz; } }
    const s = Math.sin(P.yaw), k = Math.cos(P.yaw);
    for (const [f0, g] of [['L', 'l'], ['R', 'r']]) { const f = this.feet[f0], q0 = A.plant[f0], X = A.fix?.[f0]; let up = 0; if (X) { const from = f0 === 'L' ? 0.02 : 0.30, u = ss(from, from + 0.36, A.t), was = X.u ?? 0; q0.p.x += X.x * (u - was); q0.p.z += X.z * (u - was); q0.yaw += X.yaw * (u - was); X.u = u; up = Math.sin(Math.PI * u) * Math.min(1.1, 0.25 + X.l * 0.22); if (u >= 1 && !X.down) { X.down = true; if (X.l > 0.8) events('step', { foot: f0, power: 0.6 }, this); } } const dx = ch[g + 'x'] - A.first[g + 'x'], dz = ch[g + 'z'] - A.first[g + 'z']; f.p.set(q0.p.x + dx * k + dz * s, 0, q0.p.z - dx * s + dz * k); f.p.y = this.heightAt(f.p.x, f.p.z) + ch[g + 'y'] + up + q0.up * (1 - ss(0, 0.42, A.t)); f.yaw = q0.yaw + (ch[g + 'w'] - A.first[g + 'w']) * D; f.pitch = lerp(q0.pitch, ch[g + 'p'] * D, ss(0, 0.3, A.t)); }
    A.c.between(t0, A.t, (n, v) => events(n, v, this)); if (A.t >= A.c.length && !A.c.stay) this.finish(events);
  }
  /** His place is brought over his feet. Gives what the hips have to be told so that nothing is seen of it. */
  over() {
    const P = this.pose, L = this.feet.L.p, R = this.feet.R.p, s = Math.sin(P.yaw), k = Math.cos(P.yaw), mx = (L.x + R.x) / 2 + 0.05 * k, mz = (L.z + R.z) / 2, dx = P.x - mx, dz = P.z - mz; const lx = dx * k - dz * s, lz = dx * s + dz * k;
    const drop = this.heightAt(P.x, P.z) - this.heightAt(mx, mz); P.x = mx; P.z = mz; return [lx, lz, drop];
  }
  finish(events) {
    const m = this.over(); Object.assign(this.from, this.ch); this.from.hx += m[0]; this.from.hz += m[1]; this.from.hy += m[2]; this.mix = 0; this.blendTime = 0.7; const n = this.act.name; this.act = null; this.ph = 0; this.gait = 0; this.idleT = 0; events('done', n, this);
  }
  standing(dt, target, walk, events) {
    const P = this.pose, ch = Object.assign(this.out, CLIPS.idle.sample((this.idleT = ((this.idleT ?? 0) + dt) % CLIPS.idle.length), {})); let err = 0, dist = 0;
    if (target) { const dx = target.x - P.x, dz = target.z - P.z; dist = Math.hypot(dx, dz); err = angle(Math.atan2(dx, dz) - P.yaw); }
    const go = walk > 0 && Math.abs(err) < 1.0, stand = Object.entries(this.feet).some(([s, f]) => { const g = s === 'L' ? 'l' : 'r', w = this.spot(REST[g + 'x'], REST[g + 'z'], a); return Math.hypot(w.x - f.p.x, w.z - f.p.z) > 0.8; });
    if (!this.turning && (Math.abs(err) > 0.42 || stand)) this.turning = true; if (this.turning && Math.abs(err) < 0.08 && !stand && this.speed < 0.1) this.turning = false;
    this.speed = lerp(this.speed, go ? walk : 0, 1 - Math.exp(-dt * 1.8)); const active = go || this.speed > 0.12 || this.turning; void dist;
    this.gait = clamp(this.gait + (active ? dt / 0.5 : -dt / 0.7), 0, 1); const cyc = lerp(2.3, 2.0, clamp(this.speed / 3, 0, 1)), S = this.speed * cyc, d = 0.60; if (this.gait > 0) this.ph = (this.ph + dt / cyc) % 1;
    P.yaw += clamp(err, -0.75 * dt, 0.75 * dt) * this.gait * (this.turning || go ? 1 : 0); P.x += Math.sin(P.yaw) * this.speed * dt; P.z += Math.cos(P.yaw) * this.speed * dt;
    for (const [s, g, o] of [['L', 'l', 0], ['R', 'r', 0.5]]) {
      const f = this.feet[s], ph = (this.ph + o) % 1, move = ss(0.25, 0.75, this.speed);
      if (ph < d) { if (!f.on) { f.on = true; f.p.y = this.heightAt(f.p.x, f.p.z); if (f.went > 0.5) events('step', { foot: s, power: 0.7 + 0.3 * move }, this); } const u = ph / d; f.pitch = move * (u < 0.1 ? lerp(-9, 0, u / 0.1) : u > 0.72 ? lerp(0, 26, ((u - 0.72) / 0.28) ** 1.6) : 0) * D; }
      else {
        const u = (ph - d) / (1 - d), x = REST[g + 'x'], z = lerp(REST[g + 'z'], 0, move) + S * d * 0.5, w = this.spot(x, z, a);
        if (f.on) { const off = Math.hypot(w.x - f.p.x, w.z - f.p.z); if (off < 0.35 && move < 0.3) continue; f.on = false; f.from.copy(f.p); f.fy = f.yaw; f.went = off; f.u0 = Math.min(u, 0.8); }
        // the foot is dragged up, swung through, and let fall
        const uu = clamp((u - (f.u0 ?? 0)) / (1 - (f.u0 ?? 0)), 0, 1), e = ss(0.12, 0.88, uu), h = Math.sin(Math.PI * uu ** 0.85) ** 1.2 * clamp(0.35 + f.went * 0.22, 0.4, 1.25); f.p.lerpVectors(f.from, w, e); f.p.y = this.heightAt(f.p.x, f.p.z) + h; f.yaw = f.fy + angle(P.yaw + REST[g + 'w'] * D - f.fy) * e; f.pitch = lerp(26 * move, -9 * move, ss(0.1, 0.9, u)) * D;
      }
    }
    // the weight goes over to the foot that stays
    const w = this.ph * Math.PI * 2, k = this.gait * (this.turning && this.speed < 0.4 ? 0.7 : 1), sw = Math.cos(w - 1.9); ch.hx += sw * 0.62 * k; ch.hr += -sw * 4.5 * k; ch.sr += sw * 6 * k; ch.hy += (-0.28 + Math.cos((w - 1.0) * 2) * -0.17) * k; ch.hw += Math.cos(w) * 7 * k * clamp(this.speed / 2, 0, 1); ch.sw += -Math.cos(w) * 11 * k * clamp(this.speed / 2, 0.2, 1); ch.sp += 4 * k; ch.elL += Math.cos(w) * -16 * k; ch.elR += Math.cos(w) * 7 * k; ch.ty += 0.5 * k;
  }
  /** A blow lands on him: the body gives, a little, and comes back. dir in the world. */
  flinch(p, dir, power) { const P = this.pose, s = Math.sin(P.yaw), k = Math.cos(P.yaw), lx = dir.x * k - dir.z * s, lz = dir.x * s + dir.z * k, V = this.joltV; V.hx += lx * 3.2 * power; V.hz += lz * 3.0 * power; V.sr += -lx * 42 * power; V.sp += lz < 0 ? -46 * power : 40 * power; V.hy -= 2.2 * power; V.np += 50 * power; void p; }
  /** Nearest point on his body: { d, p, n, limb }. */
  near(x, out = {}) {
    out.d = 1e9; for (const L of this.limbs) { b.copy(L.b).sub(L.a); const t = clamp(c.copy(x).sub(L.a).dot(b) / b.lengthSq(), 0, 1); c.copy(L.a).addScaledVector(b, t); const d = c.distanceTo(x) - L.r; if (d < out.d) { out.d = d; out.limb = L; out.n = (out.n ??= new THREE.Vector3()).copy(x).sub(c).normalize(); out.p = (out.p ??= new THREE.Vector3()).copy(c).addScaledVector(out.n, L.r); } } return out;
  }
  platePlace(i, out) { const p = this.plates[i], S = this.skin.data; out.set(0, 0, 0); for (const [j, w] of p.w) { m.fromArray(S, j * 16); out.addScaledVector(a.copy(p.p).applyMatrix4(m), w); } let sum = 0; for (const [, w] of p.w) sum += w; return out.divideScalar(sum); }
  /** Breaks the plate nearest to a place. Returns { p, n, size } or null. */
  chip(x, reach = 2.2) {
    let best = -1, bd = reach; for (let i = 0; i < this.nPlates; i++) { if (this.plates[i].broken) continue; this.platePlace(i, c); const d = c.distanceTo(x); if (d < bd) { bd = d; best = i; } } if (best < 0) return null;
    this.plates[best].broken = true; this.skin.plates[best] = 1; this.skin.plateAttr.needsUpdate = true; return { p: this.platePlace(best, new THREE.Vector3()), size: this.plates[best].size, i: best };
  }
  /** The sword: from guard to point. */
  blade(p0, p1) { const S = this.pose.sword; p0.set(0, 1.6, 0).applyQuaternion(S.q).add(S.p); p1.set(0, 11.1, 0).applyQuaternion(S.q).add(S.p); }
}
void q;
