// The warrior in the world: how you walk, run, strike and turn a blow aside.
import * as THREE from 'three/webgpu';
import { sculpt } from '../sdf/build.js';
import { PARTS, BONES, STYLE, EYE, EYE_R, STAR } from './body.js';
import { Skin } from '../giant/stone.js';
import { heroMaterial, Features } from './material.js';
import { heroSword, BLADE } from './sword.js';
import { Cloth, capeMaterial } from './cape.js';
import { HeroPose, REST, CALM } from './pose.js';
import { CLIPS } from './clips.js';

const ONE = new THREE.Vector3(1, 1, 1), a = new THREE.Vector3(), b = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), D = Math.PI / 180;
const lerp = (x, y, t) => x + (y - x) * t, clamp = (x, l, h) => Math.min(h, Math.max(l, x)), ss = (l, h, x) => { const t = clamp((x - l) / (h - l), 0, 1); return t * t * (3 - 2 * t); };
export const angle = (x) => Math.atan2(Math.sin(x), Math.cos(x));
const KEYS = Object.keys(REST);

/** Foot over one stride: ph 0..1, on the ground for the first share d. Returns [forward -0.5..0.5 of the ground share, height, pitch deg]. */
function stride(ph, d, run) {
  if (ph < d) { const u = ph / d; return [0.5 - u, 0, u < 0.12 ? lerp(-14 + run * 8, 0, u / 0.12) : u > 0.62 ? lerp(0, 40 + run * 14, ((u - 0.62) / 0.38) ** 1.5) : 0]; }
  const u = (ph - d) / (1 - d), k = u * u * (3 - 2 * u), h = Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 1.1;
  return [-0.5 + k, h * lerp(0.13, 0.34, run) * (1 + 0.5 * run * Math.sin(Math.PI * u * 2) * (u < 0.5 ? 1 : 0.6)), lerp(40 + run * 24, -14 + run * 8, ss(0.15, 0.95, u))];
}

export class Hero {
  constructor({ heightAt, noise, sun }) { this.heightAt = heightAt; this.noise = noise; this.sun = sun; this.group = new THREE.Group(); this.pose = new HeroPose(heightAt); this.out = {}; this.ch = { ...REST }; this.from = { ...REST }; this.mix = 1; }
  async make(voxel) {
    this.skin = new Skin(BONES.length); this.mat = heroMaterial({ skin: this.skin, noise: this.noise }); this.u = this.mat.userData.u; this.mesh = new THREE.Group();
    for (const [name, P] of Object.entries(PARTS)) { const R = await sculpt({ name: 'hero-' + name, solids: P.solids, bones: BONES, style: { ...STYLE, soft: P.soft }, box: P.box, voxel: voxel * P.voxel, cells: 24 }), m = new THREE.Mesh(R.geometry, this.mat); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; this.mesh.add(m); }
    this.features = new Features({ eye: EYE, eyeR: EYE_R, star: STAR, noise: this.noise, glint: this.u.glint }); this.group.add(this.features.group); this.mood = { hurt: 0, tired: 0, glad: 0, fierce: 0 }; this.glint = 0;
    this.blade = heroSword(this.noise, this.u.glint);
    const cols = 15, pins = Array.from({ length: cols }, (_, i) => { const u = (i / (cols - 1)) * 2 - 1; return [u * 0.166, 1.5225 - Math.abs(u) ** 3 * 0.014, 0.016 - 0.100 * Math.sqrt(1 - u * u * 0.86) + (i % 2 ? 0.013 : -0.013)]; });
    this.cape = new Cloth({ cols, rows: 21, pins, bone: 'chest', width: [0.62, 1.42], length: 1.20, drag: 2.4 }); this.capeMesh = new THREE.Mesh(this.cape.geo, capeMaterial({ noise: this.noise, sun: this.sun }));
    this.tail = new Cloth({ cols: 4, rows: 13, pins: [0, 1, 2, 3].map((i) => [0.030 + i * 0.013, 1.5635 - i * 0.016, -0.128 + i * 0.004]), bone: 'chest', width: [0.055, 0.12], length: 0.78, tail: true, drag: 0.8 }); this.tailMesh = new THREE.Mesh(this.tail.geo, capeMaterial({ noise: this.noise, trim: 0 }));
    for (const m of [this.capeMesh, this.tailMesh]) { m.frustumCulled = false; m.castShadow = m.receiveShadow = true; }
    this.group.add(this.mesh, this.blade, this.capeMesh, this.tailMesh); this.bodies = [['spine', 'neck', 0.142], ['pelvis', 'spine', 0.168], ['thighL', 'shinL', 0.105], ['thighR', 'shinR', 0.105], ['shinL', 'footL', 0.072], ['shinR', 'footR', 0.072], ['armL', 'foreL', 0.078], ['armR', 'foreR', 0.078], ['foreL', 'handL', 0.058], ['foreR', 'handR', 0.058], ['neck', 'head', 0.11]].map(([x, y, r]) => ({ x, y, r: r + 0.022, a: new THREE.Vector3(), b: new THREE.Vector3() }));
    this.place(0, 30, Math.PI);
  }
  place(x, z, yaw) {
    this.pos = new THREE.Vector3(x, this.heightAt(x, z), z); this.yaw = yaw; this.vel = new THREE.Vector3(); this.ph = 0; this.speed = 0; this.act = null; this.lean = 0; this.sprint = 0; this.gait = 0; this.vy = 0; this.t = 0; this.calm = this.calmTo ?? 0;
    const F = (g) => ({ p: this.spot(REST[g + 'x'], REST[g + 'z']), yaw: yaw + REST[g + 'w'] * D, pitch: 0, on: true, from: new THREE.Vector3(), fy: 0, lift: 0 }); this.feet = { L: F('l'), R: F('r') }; this.ch = { ...REST }; this.mix = 1; if (this.cape) this.cape.ready = this.tail.ready = false; this.blend = 0;
  }
  spot(x, z, yaw = this.yaw, o = this.pos, out = new THREE.Vector3()) { const s = Math.sin(yaw), c = Math.cos(yaw); out.set(o.x + x * c + z * s, 0, o.z - x * s + z * c); out.y = this.heightAt(out.x, out.z); return out; }
  /** Starts a movement. yaw: which way it goes. */
  play(name, yaw = this.yaw) {
    const c = CLIPS[name]; Object.assign(this.from, this.ch); this.mix = 0; this.blendTime = name === 'parry' || name === 'turned' ? 0.05 : name === 'roll' ? 0.07 : 0.09;
    const first = c.sample(0, {}); this.act = { c, name, t: 0, start: this.pos.clone(), yaw0: this.yaw, yaw, first, plant: { L: { p: this.feet.L.p.clone(), yaw: this.feet.L.yaw }, R: { p: this.feet.R.p.clone(), yaw: this.feet.R.yaw } }, swept: [] }; this.feet.L.on = this.feet.R.on = true; this.speed = 0;
  }
  get busy() { return this.act && this.act.t < (this.act.c.next ?? this.act.c.length); }

  /** move: wanted direction in the world (x, z) with length 0..1; run: 0 walk, 1 run, 2 sprint; face: where to look when still */
  update(dt, { move = [0, 0], run = 1, face = null, look = null, wind, time, events = null, still = false, calm = 0 }) {
    if (dt > 0) this.t += dt; const P = this.pose, ch = this.out; this.calm = lerp(this.calm ?? 0, this.act ? 0 : calm, 1 - Math.exp(-dt * (calm > this.calm ? 2.2 : 6))); this.eyesAt = look;
    if (this.act) this.acting(dt, events); else this.walking(dt, move, run, face, still);
    // ease out of whatever came before
    if (this.mix < 1) { this.mix = Math.min(1, this.mix + dt / this.blendTime); const k = this.mix * this.mix * (3 - 2 * this.mix); for (const n of KEYS) if (n !== 'mz' && n !== 'mx') { let f = this.from[n]; if (n === 'hp' && f - ch.hp > 180) f -= 360; if (n === 'by' || n === 'er') { while (f - ch[n] > 180) f -= 360; while (f - ch[n] < -180) f += 360; } this.ch[n] = lerp(f, ch[n], k); } } else Object.assign(this.ch, ch);
    P.p.copy(this.pos); P.yaw = this.yaw; P.look = look; P.lookShare = look && this.ch.tuck < 0.05 ? lerp(P.lookShare, this.act ? 0.35 : 0.8, 1 - Math.exp(-dt * 8)) : 0;
    P.apply(this.ch, this.feet); this.dress(dt, wind, time);
  }
  acting(dt, events) {
    const A = this.act, t0 = A.t; A.t += dt; const c = A.c, ch = c.sample(Math.min(A.t, c.length), this.out); c.between(t0, A.t, (n, v) => events?.(n, v, this));
    const turn = angle(A.yaw - A.yaw0); this.yaw = A.yaw0 + turn * ss(0, 0.10, A.t);
    this.spot(ch.mx, ch.mz, A.yaw, A.start, this.pos);
    for (const s of ['L', 'R']) { // feet move by as much as the movement says from where they stood, and are drawn to their proper place only while they are off the ground
      const g = s === 'L' ? 'l' : 'r', f = this.feet[s], w = this.spot(ch[g + 'x'], ch[g + 'z'], A.yaw, A.start, a), q = A.plant[s], h = ch[g + 'y'], dx = ch[g + 'x'] - A.first[g + 'x'], dz = ch[g + 'z'] - A.first[g + 'z'], moved = clamp(Math.hypot(dx, dz) * 5, 0, 1), fit = Math.max(moved, ss(0, 0.16, A.t) * 0.999);
      b.copy(q.p); f.p.copy(b).lerp(w, fit); f.p.y = this.heightAt(f.p.x, f.p.z) + h + Math.sin(Math.PI * clamp(fit, 0, 1)) * Math.min(0.08, b.distanceTo(w) * 0.25); f.yaw = q.yaw + angle(A.yaw + ch[g + 'w'] * D - q.yaw) * fit; f.pitch = ch[g + 'p'] * D;
    }
    if (A.t >= c.length) this.end();
  }
  end() { if (!this.act) return; Object.assign(this.from, this.ch); if (this.from.hp > 180) this.from.hp -= 360; this.mix = 0; this.blendTime = 0.16; this.act = null; this.ph = 0; for (const f of Object.values(this.feet)) { f.on = true; f.pitch = 0; } }
  walking(dt, move, run, face) {
    const ch = this.out, cm = this.calm * this.calm * (3 - 2 * this.calm), own = (n) => lerp(REST[n], CALM[n], cm), m = Math.hypot(move[0], move[1]), top = [1.9, 5.3, 7.8][run] * Math.min(1, m); for (const n of KEYS) ch[n] = own(n); this.speed = lerp(this.speed, top, 1 - Math.exp(-dt * (top > this.speed ? 7 : 11))); if (this.speed < 0.05 && !top) this.speed = 0;
    const want = m > 0.1 ? Math.atan2(move[0], move[1]) : face; let spin = 0; if (want !== null) { const d = angle(want - this.yaw), rate = m > 0.1 ? 13 : 5; spin = d * (1 - Math.exp(-dt * rate)); if (m > 0.1 || Math.abs(d) > 0.35 || this.turning) { this.yaw += spin; this.turning = Math.abs(d) > 0.06; } else spin = 0; }
    this.lean = lerp(this.lean, clamp((dt > 0 ? spin / dt : 0) * this.speed * 1.1, -16, 16), 1 - Math.exp(-dt * 8));
    this.pos.x += Math.sin(this.yaw) * this.speed * dt; this.pos.z += Math.cos(this.yaw) * this.speed * dt; this.pos.y = this.heightAt(this.pos.x, this.pos.z);
    const k = ss(0.15, 1.6, this.speed), r = ss(1.9, 5.0, this.speed), sp = ss(5.4, 7.6, this.speed), S = lerp(lerp(1.35, 2.55, r), 3.25, sp), d = lerp(lerp(0.60, 0.36, r), 0.30, sp); this.gait = k;
    if (k > 0.01) this.ph = (this.ph + (this.speed * dt) / S) % 1; else this.ph = 0;
    for (const s of ['L', 'R']) {
      const f = this.feet[s], g = s === 'L' ? 'l' : 'r', side = s === 'L' ? 1 : -1, ph = (this.ph + (s === 'L' ? 0 : 0.5)) % 1, [z, y, pit] = stride(ph, d, r);
      if (k > 0.02) {
        const wide = lerp(0.10, 0.055, r) * side, zz = z * S * d + lerp(0.02, 0.10, r), ground = ph < d;
        if (ground) { if (!f.on) { f.on = true; this.spot(wide, zz, this.yaw, this.pos, f.p); f.yaw = this.yaw + side * 5 * D; this.fell?.(f, this.speed); } }     // planted: it does not move until it leaves
        else { if (f.on) { f.on = false; f.from.copy(f.p); f.fy = f.yaw; } const u = (ph - d) / (1 - d), land = this.spot(wide, zz, this.yaw, this.pos, a), keep = 1 - ss(0, 0.45, u); f.p.copy(land).lerp(f.from, keep * 0.55); f.p.y = this.heightAt(f.p.x, f.p.z) + y; f.yaw = f.fy + angle(this.yaw + side * 5 * D - f.fy) * ss(0, 0.6, u); }
        f.pitch = pit * D; f.step = 0;
      } else { // standing: a foot that is far from where it belongs takes a small step
        const w = this.spot(own(g + 'x'), own(g + 'z'), this.yaw, this.pos, a), wy = this.yaw + own(g + 'w') * D, off = Math.hypot(f.p.x - w.x, f.p.z - w.z), other = this.feet[s === 'L' ? 'R' : 'L'];
        if (!f.step && (off > 0.10 || Math.abs(angle(f.yaw - wy)) > 0.35 || !f.on) && !other.step) { f.step = 1e-4; f.from.copy(f.p); f.fy = f.yaw; f.on = true; }
        if (f.step) { f.step = Math.min(1, f.step + dt / 0.22); const u = ss(0, 1, f.step); f.p.lerpVectors(f.from, w, u); f.p.y = this.heightAt(f.p.x, f.p.z) + Math.sin(Math.PI * u) * 0.07; f.yaw = f.fy + angle(wy - f.fy) * u; f.pitch = Math.sin(Math.PI * u) * 0.3; if (f.step >= 1) { f.step = 0; f.pitch = 0; } }
      }
    }
    // breathing, and the running body
    const pant = this.mood?.tired ?? 0, br = Math.sin((this.breath = (this.breath ?? 0) + dt * (1.75 + pant * 2.6))), w = this.ph * Math.PI * 2; ch.sp += br * (1.1 + pant * 1.6) + pant * 6; ch.np -= pant * 5 + br * 0.6; ch.hy += br * 0.0035 - pant * 0.02; ch.luL += br * (0.8 + pant); ch.luR += br * (0.8 + pant); ch.elR += br * 0.9; ch.elL += br * 1.1; ch.bp += br * 0.8;
    if (this.calm > 0.3) { ch.hx += Math.sin(this.t * 0.43) * 0.008 * this.calm; ch.nw += Math.sin(this.t * 0.31) * 5 * this.calm; }
    if (k > 0.01) {
      const sn = Math.sin(w), cs = Math.cos(w), arm = lerp(16, 44, r) + sp * 10, R = {
        hy: lerp(-0.045, -0.085, r) - sp * 0.02 + Math.cos(w * 2 + lerp(0.3, 2.6, r)) * lerp(0.018, 0.034, r), hx: Math.cos(w - 0.9) * lerp(0.022, 0.012, r), hz: 0, hp: lerp(4, 13, r) + sp * 7, hw: cs * lerp(7, 13, r), hr: Math.sin(w + 0.5) * lerp(3, 4, r) - this.lean * 0.45,
        sp: lerp(4, 13, r) + sp * 5, sw: -cs * lerp(11, 24, r), sr: -this.lean * 0.35 - Math.sin(w + 0.5) * 3, np: -4 - sp * 4, nw: cs * 7, nr: 0,
        azL: 16 - 8 * r, elL: lerp(-84, -76, r) - cs * arm, rL: lerp(0.93, 0.70, r), azR: lerp(20, 34, r), elR: lerp(-80, -84, r) + cs * arm * 0.55, rR: lerp(0.90, 0.86, r), ebL: 0, ebR: 0, luL: 2, luR: 2, fwL: 0, fwR: -4, wcL: -10,
        bp: lerp(-24, -16, r) + sn * 5, by: lerp(-20, -138, ss(0.1, 0.7, r)), er: 0, sl: 0.25 * r, two: 0, brace: 0, tuck: 0, lift: 0,
      };
      for (const n in R) ch[n] = lerp(ch[n], R[n], k);
    }
  }
  dress(dt, wind, time) {
    const r = this.pose.rig; this.feel(dt, r); r.skin(this.skin.data); this.skin.attr.needsUpdate = true; this.blade.matrix.compose(this.pose.sword.p, this.pose.sword.q, ONE); this.blade.matrixWorldNeedsUpdate = true;
    for (const B of this.bodies) { B.a.copy(r.joint(B.x)); B.b.copy(r.joint(B.y)); } for (const c of [this.cape, this.tail]) { c.ground = this.heightAt(this.pos.x, this.pos.z); c.update(dt, r, this.bodies, wind, time, this.heightAt); }
  }
  /** What shows in his face: brows, lids, where he looks. */
  feel(dt, r) {
    const M = this.mood, k = 1 - Math.exp(-dt * 7), u = this.u.mood.value, down = clamp(M.fierce * 0.75 + M.hurt * 1.1 - M.glad * 0.6, -0.3, 1.2), worry = clamp(M.tired * 0.9 + M.hurt * 0.5 + M.glad * 0.15, 0, 1), cheek = clamp(M.hurt * 1.0 + M.glad * 0.9 + M.fierce * 0.35, 0, 1.2);
    u.x += (down - u.x) * k; u.y += (worry - u.y) * k; u.z += (cheek - u.z) * k; u.w += (clamp(M.glad * 0.6 - M.fierce * 0.2, 0, 1) - u.w) * k; this.features.update(dt, r, this.eyesAt, { lid: clamp(0.86 - M.hurt * 0.62 - M.tired * 0.30 - M.glad * 0.12 - M.fierce * 0.10, 0.12, 1), low: cheek });
    M.hurt = Math.max(0, M.hurt - dt * 1.3); this.glint = Math.max(0, this.glint - dt * 2.6); this.u.glint.value = this.glint * this.glint;
  }
  /** Point of the blade, share 0 (guard) .. 1 (tip). */
  along(s, out) { return out.set(0, 0.07 + (BLADE - 0.07) * s, 0).applyQuaternion(this.pose.sword.q).add(this.pose.sword.p); }
}
void UP;
