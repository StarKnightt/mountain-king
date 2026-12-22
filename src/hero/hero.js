// The warrior in the world: how you walk, run, strike and turn a blow aside.
import * as THREE from 'three/webgpu';
import { sculpt } from '../sdf/build.js';
import { PARTS, BONES, STYLE, EYE, EYE_R, STAR, BROW_STAR } from './body.js';
import { Skin } from '../giant/stone.js';
import { heroMaterial, Features } from './material.js';
import { heroSword, BLADE } from './sword.js';
import { Cloth, capeMaterial } from './cape.js';
import { Hair } from './hair.js';
import { HeroPose, REST, CALM } from './pose.js';
import { CLIPS } from './clips.js';
import { stride, foot, body } from './gait.js';

const ONE = new THREE.Vector3(1, 1, 1), a = new THREE.Vector3(), b = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), D = Math.PI / 180;
const lerp = (x, y, t) => x + (y - x) * t, clamp = (x, l, h) => Math.min(h, Math.max(l, x)), ss = (l, h, x) => { const t = clamp((x - l) / (h - l), 0, 1); return t * t * (3 - 2 * t); };
export const angle = (x) => Math.atan2(Math.sin(x), Math.cos(x));
const GOES = ['yaw', 'ph', 'speed', 'lean', 'gait', 't', 'calm', 'guard', 'breath', 'sag', 'turning', 'spin', 'held', 'steps', 'going', 'glance', 'over', 'sees', 'mix', 'blendTime', 'glint'];
const KEYS = Object.keys(REST), GUARD = {}, UPPER = ['sp', 'sw', 'nw', 'np', 'azR', 'elR', 'rR', 'bp', 'by', 'er', 'brace', 'azL', 'elL', 'rL'];

const F0 = {}, BODY = {};

export class Hero {
  constructor({ heightAt, noise, sun }) { this.heightAt = this.earth = heightAt; this.noise = noise; this.sun = sun; this.group = new THREE.Group(); this.pose = new HeroPose(heightAt); this.out = {}; this.ch = { ...REST }; this.from = { ...REST }; this.mix = 1; }
  async make(voxel, say = () => {}) {
    this.skin = new Skin(BONES.length); this.mat = heroMaterial({ skin: this.skin, noise: this.noise }); this.u = this.mat.userData.u; this.mesh = new THREE.Group();
    let made = 0; const all = Object.keys(PARTS).length; for (const [name, P] of Object.entries(PARTS)) { say(made++ / all); const R = await sculpt({ name: 'hero-' + name, solids: P.solids, bones: BONES, style: { ...STYLE, soft: P.soft }, box: P.box, voxel: voxel * P.voxel, cells: 24 }), m = new THREE.Mesh(R.geometry, this.mat); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; this.mesh.add(m); }
    this.features = new Features({ eye: EYE, eyeR: EYE_R, star: STAR, brow: BROW_STAR, noise: this.noise, glint: this.u.glint }); this.group.add(this.features.group); this.mood = { hurt: 0, tired: 0, glad: 0, fierce: 0 }; this.glint = 0;
    this.blade = heroSword(this.noise, this.u.glint);
    // the cloak: pinned from the star, round the right side of the neck and the back, to the left shoulder. Its front edge is thrown over the sword arm
    const cols = 27, rows = 23, long = 1.24, A0 = -16 * D, A1 = -246 * D, turn = (u) => A0 + (A1 - A0) * u, pins = Array.from({ length: cols }, (_, i) => { const q = turn(i / (cols - 1)), z = i % 2 ? 0.010 : -0.010; return [Math.sin(q) * (0.131 + z), 1.4965 - Math.cos(q) * 0.024, 0.004 + Math.cos(q) * (0.106 + z)]; });
    const lay = (u, v, p) => { const k = Math.min(1, v * 3.2), q = turn(u) * (1 - k) + (-88 - 118 * u) * D * k, side = Math.max(0, 1 - u * 1.6), over = Math.min(1, v * 5), out = 0.13 + (0.08 + 0.115 * side) * over + v * 0.17, y = p[1] + Math.sin(over * Math.PI * 0.6) * 0.045 * side - Math.max(0, v * long * 0.97 - (0.08 + 0.12 * side) * over); return v === 0 ? p : [Math.sin(q) * out, y, Math.cos(q) * out * 0.9]; };
    const over = [[-0.088, 1.4780, 0.1200, 'chest'], [-0.140, 1.4700, 0.0960, 'chest'], [-0.190, 1.4460, 0.0720, 'clavR'], [-0.232, 1.3960, 0.0530, 'armR'], [-0.268, 1.3400, 0.0400, 'armR'], [-0.300, 1.2850, 0.0200, 'armR'], [-0.328, 1.2380, -0.0080, 'armR']], holds = over.map(([x, y, z, bone], r) => ({ k: (r + 1) * cols, p: r < 2 ? [x, y, z] : [x - 0.014, y + 0.004, z + 0.012], bone, s: r < 3 ? 0.6 : 0.42 }));
    holds.push({ k: 2 * cols + 4, p: [-0.200, 1.5520, 0.0200], bone: 'clavR', s: 0.35 }, { k: 3 * cols + 5, p: [-0.266, 1.5050, 0.0000], bone: 'armR', s: 0.35 }, { k: 2 * cols - 1, p: [0.128, 1.4700, -0.082], bone: 'chest', s: 0.4 }, { k: 3 * cols - 1, p: [0.146, 1.4200, -0.100], bone: 'chest', s: 0.3 });
    this.cape = new Cloth({ cols, rows, pins, bone: 'chest', width: [0.80, 1.75], length: long, drag: 2.2, heavy: 1.15, holds, lay }); this.capeMesh = new THREE.Mesh(this.cape.geo, capeMaterial({ noise: this.noise, sun: this.sun })); this.capeMesh.frustumCulled = false; this.capeMesh.castShadow = this.capeMesh.receiveShadow = true;
    this.hair = new Hair({ noise: this.noise });
    this.group.add(this.mesh, this.blade, this.capeMesh, this.hair.mesh); this.bodies = [['spine', 'neck', 0.132], ['pelvis', 'spine', 0.160], ['thighL', 'shinL', 0.112], ['thighR', 'shinR', 0.112], ['shinL', 'footL', 0.072], ['shinR', 'footR', 0.072], ['clavL', 'armL', 0.066], ['clavR', 'armR', 0.100], ['armL', 'foreL', 0.066], ['armR', 'foreR', 0.082], ['foreL', 'handL', 0.054], ['foreR', 'handR', 0.050]].map(([x, y, r]) => ({ x, y, r: r + 0.020, a: new THREE.Vector3(), b: new THREE.Vector3() }));
    this.place(0, 30, Math.PI);
  }
  place(x, z, yaw) {
    this.pos = new THREE.Vector3(x, this.heightAt(x, z), z); this.yaw = yaw; this.vel = new THREE.Vector3(); this.ph = 0; this.speed = 0; this.act = null; this.lean = 0; this.sprint = 0; this.gait = 0; this.vy = 0; this.t = 0; this.breath = 0; this.sag = 0; this.turning = false; this.spin = 0; this.held = 0; this.steps = true; this.going = false; this.glance = 1.4; this.over = 1; this.sees = true; this.guard = 0; this.glint = 0; this.pose.lookShare = 0; this.out = {}; this.calm = this.calmTo ?? 0; this.guard = 0; this.earth ??= this.heightAt; this.stand(null); this.pos.y = this.heightAt(x, z);
    const F = (g) => ({ p: this.spot(REST[g + 'x'], REST[g + 'z']), yaw: yaw + REST[g + 'w'] * D, pitch: 0, on: true, from: new THREE.Vector3(), fy: 0, up: 0, u0: 0, step: 0 }); this.feet = { L: F('l'), R: F('r') }; this.ch = { ...REST }; this.mix = 1; if (this.cape) { this.cape.ready = false; this.hair.first = true; } this.blend = 0;
  }
  spot(x, z, yaw = this.yaw, o = this.pos, out = new THREE.Vector3()) { const s = Math.sin(yaw), c = Math.cos(yaw); out.set(o.x + x * c + z * s, 0, o.z - x * s + z * c); out.y = this.heightAt(out.x, out.z); return out; }
  /** All that decides how he goes on, as plain numbers, and back. */
  state() { const f = (g) => ({ ...g, p: g.p.toArray(), from: g.from.toArray() }); const o = {}; for (const k of GOES) o[k] = this[k]; return { ...o, pos: this.pos.toArray(), vel: this.vel.toArray(), look: this.pose.lookShare, ch: { ...this.ch }, last: { ...this.from }, out: { ...this.out }, mood: { ...this.mood }, feet: { L: f(this.feet.L), R: f(this.feet.R) } }; }
  resume(s) { for (const k of GOES) this[k] = s[k]; this.pos.fromArray(s.pos); this.vel.fromArray(s.vel); this.pose.lookShare = s.look; Object.assign(this.ch, s.ch); Object.assign(this.from, s.last); this.out = { ...s.out }; Object.assign(this.mood, s.mood); for (const g of ['L', 'R']) { const { p, from, ...o } = s.feet[g]; Object.assign(this.feet[g], o); this.feet[g].p.fromArray(p); this.feet[g].from.fromArray(from); } this.act = null; }
  /** What he stands on (the meadow, or a king's arm). */
  stand(fn) { this.heightAt = fn ?? (this.earth ??= this.heightAt); this.pose.heightAt = this.heightAt; }
  /** May something new begin? */
  get ready() { const A = this.act; return !A || (A.t >= (A.c.next ?? A.c.length) && !A.c.stay); }
  /** Starts a movement. yaw: which way it goes. */
  play(name, yaw = this.yaw, { k = 1, path = null } = {}) {
    const c = CLIPS[name]; Object.assign(this.from, this.ch); this.mix = 0; this.blendTime = /parry|turned|guarded/.test(name) ? 0.05 : /hit|held/.test(name) ? 0.07 : name === 'roll' ? 0.10 : 0.09;
    const first = c.sample(0, {}); this.act = { c, name, t: 0, start: this.pos.clone(), yaw0: this.yaw, yaw, k, path, first, plant: { L: this.planted('L'), R: this.planted('R') }, swept: [] }; this.feet.L.on = this.feet.R.on = true; this.speed = 0;
  }
  /** Where a foot is as a movement begins; one that is in the air comes down from there. */
  planted(s) { const f = this.feet[s]; return { p: f.p.clone(), yaw: f.yaw, pitch: f.pitch, up: Math.max(0, f.p.y - this.heightAt(f.p.x, f.p.z)) }; }
  get busy() { return this.act && this.act.t < (this.act.c.next ?? this.act.c.length); }

  /** move: wanted direction in the world (x, z) with length 0..1; run: 0 walk, 1 run, 2 sprint; face: where to look when still */
  update(dt, { move = [0, 0], run = 1, face = null, look = null, wind, time, events = null, still = false, calm = 0, guard = false }) {
    if (dt > 0) this.t += dt; const P = this.pose, ch = this.out; this.calm = lerp(this.calm ?? 0, this.act ? 0 : calm, 1 - Math.exp(-dt * (calm > this.calm ? 2.2 : 6))); this.eyesAt = look; this.guard = clamp((this.guard ?? 0) + (guard && !this.act ? dt / 0.09 : -dt / 0.16), 0, 1);
    if (this.act) this.acting(dt, events); else this.walking(dt, move, run, face, still);
    // ease out of whatever came before
    if (this.mix < 1) { this.mix = Math.min(1, this.mix + dt / this.blendTime); const k = this.mix * this.mix * (3 - 2 * this.mix); for (const n of KEYS) if (n !== 'mz' && n !== 'mx') { let f = this.from[n]; if (n === 'hp' && f - ch.hp > 180) f -= 360; if (n === 'by' || n === 'er') { while (f - ch[n] > 180) f -= 360; while (f - ch[n] < -180) f += 360; } this.ch[n] = lerp(f, ch[n], k); } } else Object.assign(this.ch, ch);
    P.p.copy(this.pos); P.yaw = this.yaw; P.look = look; { const to = look ? Math.abs(angle(Math.atan2(look.x - this.pos.x, look.z - this.pos.z) - this.yaw)) : 9; this.sees = to < (this.sees ? 1.95 : 1.7); P.lookShare = lerp(P.lookShare, look && this.ch.tuck < 0.05 && this.sees ? (this.act ? 0.35 : 0.8) : 0, 1 - Math.exp(-dt * (this.ch.tuck < 0.05 ? 8 : 20))); }
    P.apply(this.ch, this.feet); this.dress(dt, wind, time);
  }
  acting(dt, events) {
    const A = this.act, t0 = A.t; A.t += dt; const c = A.c, ch = c.sample(Math.min(A.t, c.length), this.out); c.between(t0, A.t, (n, v) => events?.(n, v, this));
    const turn = angle(A.yaw - A.yaw0); this.yaw = A.yaw0 + turn * ss(0, 0.13, A.t);
    this.spot(ch.mx, ch.mz * (A.k ?? 1), A.yaw, A.start, this.pos); const P0 = A.path?.(A.t); if (P0) this.pos.copy(P0); else if (A.path) { A.path = null; if (A.last) { this.pos.set(A.last.x, this.heightAt(A.last.x, A.last.z), A.last.z); const w = this.spot(-ch.mx, -ch.mz * (A.k ?? 1), A.yaw, this.pos, a); A.start.set(w.x, w.y, w.z); } } if (P0) (A.last ??= new THREE.Vector3()).copy(P0);
    for (const s of ['L', 'R']) { // feet move by as much as the movement says from where they stood, and are drawn to their proper place only while they are off the ground
      const g = s === 'L' ? 'l' : 'r', f = this.feet[s], w = c.local ? this.spot(ch[g + 'x'], ch[g + 'z'], A.yaw, this.pos, a) : this.spot(ch[g + 'x'], ch[g + 'z'], A.yaw, A.start, a), q = A.plant[s], h = ch[g + 'y'], dx = ch[g + 'x'] - A.first[g + 'x'], dz = ch[g + 'z'] - A.first[g + 'z'], moved = clamp(Math.hypot(dx, dz) * 5, 0, 1), fit = c.local ? ss(0, 0.20, A.t) : Math.max(moved, ss(0, 0.16, A.t) * 0.999);
      b.copy(q.p); f.p.copy(b).lerp(w, fit); f.p.y = this.heightAt(f.p.x, f.p.z) + h + Math.sin(Math.PI * clamp(fit, 0, 1)) * Math.min(0.08, b.distanceTo(w) * 0.25) + q.up * (1 - ss(0, 0.16, A.t)); f.yaw = q.yaw + angle(A.yaw + ch[g + 'w'] * D - q.yaw) * fit; f.pitch = lerp(q.pitch, ch[g + 'p'] * D, ss(0, 0.10, A.t));
    }
    if (A.t >= c.length && !c.stay) this.end();
  }
  end() { if (!this.act) return; Object.assign(this.from, this.ch); if (this.from.hp > 180) this.from.hp -= 360; this.mix = 0; this.blendTime = 0.16; this.act = null; this.ph = 0; this.vel.set(0, 0, 0); this.spin = 0; this.going = false; for (const f of Object.values(this.feet)) { f.on = true; f.step = 0; } }
  /** Which way he means to go, and whether he keeps his face to the enemy while he does: short steps with the eyes on him first,
   *  or while he guards; held on, or at a sprint, he turns and runs. */
  heading(dt, move, run, face) {
    const m = Math.hypot(move[0], move[1]), go = m > 0.1 ? Math.atan2(move[0], move[1]) : null, away = go !== null && face !== null ? Math.abs(angle(go - face)) : 0, guard = this.guard > 0.3;
    if (go === null) { this.held = 0; if (this.speed < 0.4) this.steps = true; } else { if (!this.held && this.speed < 1.2) this.steps = face !== null && Math.abs(angle(this.yaw - face)) < 1.1; this.held += dt; if (run === 2 || (run === 1 && this.held > 0.34)) this.steps = false; if (run === 0 || guard) this.steps = face !== null; }
    const facing = this.steps && go !== null && (guard || away > 0.95);
    const top = facing ? (guard ? 1.9 : 2.15) * Math.min(1, m) : [1.9, 5.3, 7.8][run] * Math.min(1, m) * (guard ? 0.36 : 1), want = go === null || facing ? face : go, wade = this.wade ?? 0;
    // the turn: quick, but a body has weight, so it gathers way and is caught again
    let d = 0; if (want !== null) { d = angle(want - this.yaw); const still = go === null; if (still && Math.abs(d) < 0.35 && !this.turning) d = 0; else this.turning = Math.abs(d) > 0.06; const most = still ? 5 : 11.5; this.spin = lerp(this.spin ?? 0, clamp(d * (still ? 6 : 13), -most, most), 1 - Math.exp(-dt * 26)); } else this.spin = lerp(this.spin ?? 0, 0, 1 - Math.exp(-dt * 26));
    this.yaw += this.spin * dt;
    const off = go === null || facing ? 0 : Math.abs(angle(go - this.yaw)), sp = top * (1 - 0.55 * wade) * (0.40 + 0.60 * Math.max(0, Math.cos(off))), k = 1 - Math.exp(-dt * (sp > this.speed ? 7 : 11)); a.set(go === null ? 0 : Math.sin(go) * sp, 0, go === null ? 0 : Math.cos(go) * sp); this.vel.lerp(a, k); this.speed = Math.hypot(this.vel.x, this.vel.z); if (this.speed < 0.05 && !top) { this.speed = 0; this.vel.set(0, 0, 0); }
    this.lean = lerp(this.lean, clamp(this.spin * this.speed * 1.0, -15, 15), 1 - Math.exp(-dt * 8));
  }
  walking(dt, move, run, face) {
    const ch = this.out, cm = this.calm * this.calm * (3 - 2 * this.calm), own = (n) => lerp(REST[n], CALM[n], cm); for (const n of KEYS) ch[n] = own(n); this.heading(dt, move, run, face);
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; this.pos.y = this.heightAt(this.pos.x, this.pos.z);
    const v = this.speed, way = v > 0.02 ? Math.atan2(this.vel.x, this.vel.z) : this.yaw, k = ss(0.12, 1.3, v), G = stride(v, angle(way - this.yaw)); this.gait = k; this.G = G; const fx = Math.sin(way), fz = Math.cos(way);
    if (k > 0.02) { if (!this.going) { // off with the foot that is furthest behind
        const s = (g) => (this.feet[g].p.x - this.pos.x) * fx + (this.feet[g].p.z - this.pos.z) * fz; this.ph = s('L') < s('R') ? 0.5 + G.d - 0.5 + 0.001 : (0.5 + G.d) % 1 + 0.001; this.going = true; }
      this.ph = (this.ph + ((v * dt) / G.S) * (1 + 0.35 * Math.min(1, Math.abs(this.spin) / 8) * G.st)) % 1; } else { this.ph = 0; this.going = false; }
    const ease = 1 - Math.exp(-dt * 38);
    for (const s of ['L', 'R']) {
      const f = this.feet[s], g = s === 'L' ? 'l' : 'r', side = s === 'L' ? 1 : -1;
      if (k > 0.02) {
        foot((this.ph + (s === 'L' ? 0 : 0.5)) % 1, G, F0); const toe = this.yaw + side * lerp(7, 4, G.run) * D, at = (x) => { const u = (x - (1 - G.ahead)) * G.ground, w = G.wide * side; return this.spot(w, 0, this.yaw, this.pos, a).set(a.x + fx * u, 0, a.z + fz * u); }; f.step = 0;
        if (F0.on) { // planted: it does not move until it leaves. if he turns far over it, it turns on its ball
          if (!f.on) { f.on = true; at(1); const mx = a.x - f.p.x, mz = a.z - f.p.z, l = Math.hypot(mx, mz), q = Math.min(1, ((3 * v + 5) * dt) / Math.max(l, 1e-6)); f.p.x += mx * q; f.p.z += mz * q; f.p.y = Math.max(f.p.y, this.heightAt(f.p.x, f.p.z)); this.fell?.(f, v, s); this.touch = s; } const o = angle(f.yaw - toe); if (Math.abs(o) > 0.8) f.yaw = toe + Math.sign(o) * 0.8; const y = this.heightAt(f.p.x, f.p.z); f.p.y += (y - f.p.y) * (f.p.y > y ? ease : 1); }
        else { // it leaves from where it stands, whatever share of its way through the air is over
          const high = F0.y * Math.min(1, 0.35 + v * 0.45) * (1 + (this.wade ?? 0) * 0.15); if (f.on) { f.on = false; f.from.copy(f.p).sub(at(F0.x)); f.up = f.p.y - this.heightAt(f.p.x, f.p.z) - high; f.fy = f.yaw; f.u0 = F0.u; }
          const keep = 1 - ss(0, 0.62, (F0.u - f.u0) / Math.max(0.2, 1 - f.u0)); at(F0.x); a.x += f.from.x * keep; a.z += f.from.z * keep; const mx = a.x - f.p.x, mz = a.z - f.p.z, l = Math.hypot(mx, mz), most = (3 * v + 5) * dt, q = l > most ? most / l : 1; f.p.set(f.p.x + mx * q, 0, f.p.z + mz * q); f.p.y = this.heightAt(f.p.x, f.p.z) + Math.max(0, high + f.up * keep); f.yaw = f.fy + angle(toe - f.fy) * ss(0, 0.7, F0.u); }
        f.pitch += (F0.p * D * Math.min(1, 0.3 + v * 0.5) - f.pitch) * ease;
      } else { // standing: a foot that is far from where it belongs takes a small step
        const w = this.spot(own(g + 'x'), own(g + 'z'), this.yaw, this.pos, a), wy = this.yaw + own(g + 'w') * D, off = Math.hypot(f.p.x - w.x, f.p.z - w.z), other = this.feet[s === 'L' ? 'R' : 'L'], air = f.p.y - this.heightAt(f.p.x, f.p.z);
        if (!f.step && (off > 0.10 || Math.abs(angle(f.yaw - wy)) > 0.35 || !f.on || air > 0.01) && (!other.step || !f.on)) { f.step = 1e-4; f.from.copy(f.p); f.up = Math.max(0, air); f.fy = f.yaw; f.on = true; }
        if (f.step) { f.step = Math.min(1, f.step + dt / 0.24); const u = ss(0, 1, f.step); f.p.lerpVectors(f.from, w, u); f.p.y = this.heightAt(f.p.x, f.p.z) + Math.sin(Math.PI * u) * 0.065 + f.up * (1 - u); f.yaw = f.fy + angle(wy - f.fy) * u; if (f.step >= 1) f.step = 0; }
        f.pitch += ((f.step ? Math.sin(Math.PI * f.step) * 0.3 : 0) - f.pitch) * ease;
      }
    }
    if (this.guard > 0) { const G = CLIPS.guarded.sample(0, GUARD), g = this.guard * this.guard * (3 - 2 * this.guard); for (const n of UPPER) ch[n] = lerp(ch[n], G[n], g); ch.hy = lerp(ch.hy, -0.15, g); }
    // breathing
    const pant = this.mood?.tired ?? 0, br = Math.sin((this.breath = (this.breath ?? 0) + dt * (1.75 + pant * 2.6))); ch.sp += br * (1.1 + pant * 1.6) + pant * 6; ch.np -= pant * 5 + br * 0.6; ch.hy += br * 0.0035 - pant * 0.02; ch.luL += br * (0.8 + pant); ch.luR += br * (0.8 + pant); ch.elR += br * 0.9; ch.elL += br * 1.1; ch.bp += br * 0.8;
    // when it is over the weight comes off him: shoulders down, head down, one long breath after another
    const sag = this.sag = lerp(this.sag ?? 0, this.mood?.spent ?? 0, 1 - Math.exp(-dt * 0.9)); if (sag > 0.01) { const deep = Math.sin(this.breath * 0.55); ch.sp += sag * (10 + deep * 3.4); ch.np += sag * (15 - deep * 2.2); ch.hy -= sag * 0.030; ch.luL += sag * (-5 + deep * 3); ch.luR += sag * (-5 + deep * 3); ch.elL += sag * 8; ch.elR += sag * 8; }
    if (this.calm > 0.3) { ch.hx += Math.sin(this.t * 0.43) * 0.008 * this.calm; ch.nw += Math.sin(this.t * 0.31) * 5 * this.calm; }
    if (k > 0.01) { const R = body(this.ph, G, this.lean, BODY); for (const n in R) ch[n] = lerp(ch[n], R[n], this.guard > 0 && UPPER.includes(n) ? k * (1 - this.guard) : k); }
    // with the enemy at his back he looks over his shoulder now and then
    const behind = this.back = this.eyesAt ? angle(Math.atan2(this.eyesAt.x - this.pos.x, this.eyesAt.z - this.pos.z) - this.yaw) : 0; if (Math.abs(behind) > 1.9 && k > 0.5) { this.glance = (this.glance ?? 1.2) + dt; if (this.glance > 2.6) { this.glance = 0; this.over = Math.sign(behind); } } else if (!(this.glance < 1)) this.glance = 1.4; const gl = this.glance < 1 ? ss(0, 0.28, this.glance) * (1 - ss(0.68, 1, this.glance)) * (this.over ?? 1) : 0; if (gl) { ch.nw += gl * 62; ch.sw += gl * 15; ch.np -= Math.abs(gl) * 4; }
  }
  dress(dt, wind, time) {
    const r = this.pose.rig; this.feel(dt, r); r.skin(this.skin.data); this.skin.attr.needsUpdate = true; this.blade.matrix.compose(this.pose.sword.p, this.pose.sword.q, ONE); this.blade.matrixWorldNeedsUpdate = true;
    for (const B of this.bodies) { B.a.copy(r.joint(B.x)); B.b.copy(r.joint(B.y)); } const c = this.cape; c.ground = this.heightAt(this.pos.x, this.pos.z); c.update(dt, r, this.bodies, wind, time, this.heightAt); this.hair.update(dt, r, wind, time);
  }
  /** Sets everything that rides on the skeleton to where the skeleton is (drawing between two steps). */
  place2() { const r = this.pose.rig; r.skin(this.skin.data); this.skin.attr.needsUpdate = true; this.blade.matrix.compose(this.pose.sword.p, this.pose.sword.q, ONE); this.blade.matrixWorldNeedsUpdate = true; this.features.ride(r); this.hair.ride(r); }
  /** Where his eyes go, and his star. */
  feel(dt, r) {
    const M = this.mood; this.features.update(dt, r, this.eyesAt);
    M.hurt = Math.max(0, M.hurt - dt * 1.3); this.glint = Math.max(0, this.glint - dt * 2.6); this.u.glint.value = this.glint * this.glint;
  }
  /** Point of the blade, share 0 (guard) .. 1 (tip). */
  along(s, out) { return out.set(0, 0.07 + (BLADE - 0.07) * s, 0).applyQuaternion(this.pose.sword.q).add(this.pose.sword.p); }
}
void UP;
