// The fight itself: one warrior, one mountain, and what their blows do to each other and to the ground.
import * as THREE from 'three/webgpu';
import { King } from '../giant/king.js';
import { Fx, Trail } from './fx.js';
import { Eye } from './camera.js';
import { angle } from '../hero/hero.js';
import { LAYER } from '../lib/globals.js';

const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), d = V(), e = V(), UP = new THREE.Vector3(0, 1, 0), R = Math.random;
const clamp = (x, l, h) => Math.min(h, Math.max(l, x)), lerp = (x, y, t) => x + (y - x) * t, ss = (l, h, x) => { const t = clamp((x - l) / (h - l), 0, 1); return t * t * (3 - 2 * t); };

export class Fight {
  constructor(world, camera) {
    this.world = world; this.heightAt = world.land.heightAt; this.camera = camera; const H = this.heightAt;
    this.king = new King({ heightAt: H, skin: world.skin, seeds: world.kingSeeds, plateW: world.kingPlateW, sword: world.sword }); world.pose = this.king.pose;
    this.hero = world.hero; this.crust = world.crust; this.fx = new Fx({ noise: world.textures.noise, heightAt: H }); this.eye = new Eye(camera, H);
    this.steel = new Trail({ color: [0.80, 0.90, 1.0], inner: 0.84, life: 0.12, bright: 1.1 }); this.slab = new Trail({ color: [1.0, 0.90, 0.72], inner: 0.80, life: 0.17, bright: 0.55 });
    world.scene.add(this.fx.group, this.steel.mesh, this.slab.mesh);
    this.near = {}; this.sw = [V(), V()]; this.old = [V(), V()]; this.hs = [0.35, 0.68, 1].map(() => ({ p: V(), o: V() })); this.sounds = []; this.on = null;
    this.crust.onLand = (p, v) => { if (this.sub++ % 2 === 0) { this.fx.crumble(p, UP, 0.7 + v * 0.06); this.world.marks.press(p.x, p.z, p.x + 0.1, p.z, 1.6, 0.9); } };
    world.rubble.onHit = (B, v) => { if (B.size > 0.3 && this.sub++ % 2 === 0) this.fx.crumble(B.p, UP, clamp(B.size * v * 0.10, 0.2, 1.4)); };
    this.reset();
  }
  reset() {
    this.t = 0; this.stop = 0; this.slow = 1; this.slowFor = 0; this.sub = 0; this.life = 0; this.open = 0; this.lifeTo = 0; this.openTo = 0; this.rumble = 0; this.hits = 0; this.hitBy = null; this.shedding = 0; this.wide = 0;
    this.king.place(0, -14, 0, 'wake'); this.king.act.rate = 0; this.crust.reset(); this.crust.mesh.visible = this.world.crustTurf.group.visible = true; this.hero.place(1.2, 12.5, Math.PI); this.eye.first = true; this.world.marks.clear(); this.king.blade(...this.sw); this.old[0].copy(this.sw[0]); this.old[1].copy(this.sw[1]);
  }
  sound(name, p, power = 1) { this.on?.(name, p, power); }
  hold(s) { this.stop = Math.max(this.stop, s); }
  /** Little stones that come loose whenever he moves. */
  loosen(n, power = 1) {
    const K = this.king; for (let i = 0; i < n; i++) { const k = Math.floor(R() * K.nPlates), P = K.plates[k]; if (P.p.y < 5) continue; K.platePlace(k, a); b.set((R() - 0.5) * 1.6, 0.4 * power, (R() - 0.5) * 1.6 + 0.3); this.fx.burst(1, 4, a, 0.5, UP, 1.2 * power, 1.4, 1.7, 0.075, { drag: 0.15, weight: 1, spin: 8 }); this.fx.burst(0, 1, a, 0.4, UP, 0.6, 1, 1.6, 0.4, { drag: 1.5, weight: 0.12, grow: 1.8 }); if (R() < 0.5) this.world.rubble.add(R() < 0.5 ? 'lump' : 'shard', { p: a, size: 0.10 + R() * 0.16, v: b, w: c.set(R() * 6 - 3, R() * 6 - 3, R() * 6 - 3), fresh: 0.4 }); }
  }
  kingEvent = (n, v) => {
    const K = this.king, W = this.world, H = this.heightAt, near = Math.max(2, Math.hypot(K.pose.x - this.hero.pos.x, K.pose.z - this.hero.pos.z)), far = clamp(1.25 - near / 40, 0.35, 1);
    this.sound('king-' + n, K.pose, v?.power ?? v ?? 1);
    if (n === 'rumble') { this.rumble = 0.42; this.crust.shake = 1; for (let i = 0; i < 12; i++) { const t = this.crust.bits[Math.floor(R() * this.crust.n)]; this.fx.crumble(t.p, UP, 0.7); } }
    if (n === 'eyes') { this.openTo = 1; this.lifeTo = 0.75; }
    if (n === 'crack') { this.wide = 0.22; this.rumble = 0.5; this.eye.shake(0.5); this.crust.mat.userData.u.heat.value = 0.9; for (const t of this.crust.bits) if (R() < 0.7) { this.fx.crumble(a.copy(t.p), UP, 0.9); } W.meadow.gust(K.pose.x, K.pose.z, 0.7); }
    if (n === 'shed') { this.eye.shake(0.45); this.crust.shed(v, (t) => { this.fx.crumble(t.p, b.copy(t.p).sub(a.set(K.pose.x, t.p.y - 2, K.pose.z)).normalize(), 1.5); }); this.loosen(10, 1.4); }
    if (n === 'step') { const f = K.feet[v.foot]; this.fx.footfall(f.p, 1.1 * v.power); W.marks.cut(f.p.x, f.p.z, f.p.x + 0.1, f.p.z + 0.1, 0.95, 2.4 * v.power, 0.7); W.marks.press(f.p.x, f.p.z, f.p.x + 0.1, f.p.z, 3.2, 1); W.meadow.gust(f.p.x, f.p.z, 0.45 * v.power); this.eye.shake(0.52 * v.power * far); this.loosen(4); }
    if (n === 'tear') { K.blade(a, b); for (let i = 0; i < 8; i++) this.fx.burst(5, 8, c.lerpVectors(a, b, i / 7), 0.7, UP, 4.5, 0.8, 1.2, 0.09, { drag: 0.3, weight: 1, spin: 8 }); this.fx.slam(a.x, a.z, b.x, b.z); W.marks.cut(a.x, a.z, b.x, b.z, 0.75, 1.8, 0.8); this.eye.shake(0.4); }
    if (n === 'roar') { this.lifeTo = 1.25; W.meadow.gust(K.pose.x, K.pose.z, 1.5); this.rumble = 0.75; this.rumbleFor = 1.5; this.loosen(16, 1.4); this.fx.ring(K.pose, 44, 3.5, 13, 1.1, 2.4); }
    if (n === 'heave') this.loosen(6); if (n === 'swing') { this.loosen(4, 1.6); }
    if (n === 'slam') { K.blade(a, b); d.copy(b).sub(a); d.y = 0; const L = d.length(); d.normalize(); const x0 = b.x - d.x * L * 0.62, z0 = b.z - d.z * L * 0.62; W.marks.cut(x0, z0, b.x, b.z, 1.05, 4.6, 1); W.marks.press(x0, z0, b.x, b.z, 4.6, 1); this.fx.slam(x0, z0, b.x, b.z); W.meadow.gust((x0 + b.x) / 2, (z0 + b.z) / 2, 1.3); this.eye.shake(lerp(0.65, 1, far)); this.eye.push(UP, 9 * far); this.hold(0.05); this.loosen(8, 1.5);
      for (let i = 0; i < 12; i++) { const u = R(), s = R() < 0.5 ? -1 : 1; e.set(lerp(x0, b.x, u), 0, lerp(z0, b.z, u)); e.y = H(e.x, e.z) + 0.25; W.rubble.add(['lump', 'slab', 'shard'][i % 3], { p: e, size: 0.12 + R() ** 2 * 0.28, fresh: 0.7, v: c.set(-d.z * s * (1.5 + R() * 4) + (R() - 0.5) * 2, 3 + R() * 4.5, d.x * s * (1.5 + R() * 4) + (R() - 0.5) * 2), w: new THREE.Vector3(R() * 10 - 5, R() * 10 - 5, R() * 10 - 5) }); } this.topple(x0, z0, b.x, b.z); }
    if (n === 'pull') { K.blade(a, b); this.fx.burst(5, 40, c.lerpVectors(a, b, 0.75), 2.2, UP, 4, 0.9, 1.1, 0.08, { drag: 0.3, weight: 1, spin: 8 }); this.eye.shake(0.2); }
    if (n === 'parried') { this.loosen(14, 1.8); this.eye.shake(0.75); } if (n === 'hurt') { this.loosen(12, 1.6); this.lifeTo = 1.5; }
    if (n === 'done') { this.brain?.done?.(v); this.lifeTo = 1; }
  };
  /** Old columns do not stand up to him. */
  topple(x0, z0, x1, z1) {
    for (const C of this.world.columns) { if (C.down) continue; const dx = x1 - x0, dz = z1 - z0, t = clamp(((C.x - x0) * dx + (C.z - z0) * dz) / (dx * dx + dz * dz), 0, 1); if (Math.hypot(x0 + dx * t - C.x, z0 + dz * t - C.z) < 2.0) this.fell(C, a.set(dx, 0, dz).normalize()); }
  }
  fell(C, dir) { C.down = true; C.parts.forEach((B, i) => { if (i === 0) return; const k = i / C.parts.length; this.world.rubble.wake(B, new THREE.Vector3(dir.x * (1.5 + k * 4.5) + R() - 0.5, 0.6 + k * 1.4, dir.z * (1.5 + k * 4.5) + R() - 0.5), new THREE.Vector3(dir.z * (0.8 + k), R() - 0.5, -dir.x * (0.8 + k))); }); if (C.beam) { this.world.rubble.wake(C.beam, new THREE.Vector3(dir.x * 3, 0.5, dir.z * 3), new THREE.Vector3(R(), 0, R())); } this.fx.crumble(a.set(C.x, C.top * 0.6, C.z), UP, 2.4); this.fx.ring({ x: C.x, z: C.z }, 18, 1, 4, 0.9, 1.8); this.eye.shake(0.4); this.sound('column', C, 1); }
  heroEvent = (n, v) => { const h = this.hero.pos; this.sound('hero-' + n, h, v ?? 1); if (n === 'step') { this.fx.burst(2, 5, a.copy(h).setY(h.y + 0.1), 0.3, UP, 1.7, 1, 0.9, 0.05, { drag: 1.6, weight: 0.4, spin: 6 }); this.fx.burst(0, 2, a, 0.2, UP, 0.7, 1, 0.8, 0.22, { drag: 2, weight: 0, grow: 1.6 }); } if (n === 'roll') { this.fx.burst(2, 16, a.copy(h).setY(h.y + 0.15), 0.5, UP, 2.4, 1.1, 1.1, 0.06, { drag: 1.6, weight: 0.35, spin: 6 }); this.fx.burst(0, 4, a, 0.4, UP, 0.8, 1, 1.0, 0.3, { drag: 2, weight: 0, grow: 1.6 }); } };

  /** The warrior's edge against the stone. */
  strikes() {
    const A = this.hero.act, live = A?.c.active && A.t >= A.c.active[0] && A.t <= A.c.active[1]; for (let i = 0; i < 3; i++) { const s = this.hs[i]; s.o.copy(s.p); this.hero.along([0.35, 0.68, 1][i], s.p); }
    if (!live || A.hit) return; let best = null;
    for (const s of this.hs) for (let k = 1; k <= 4; k++) { a.lerpVectors(s.o, s.p, k / 4); const n = this.king.near(a, this.near); if (n.d < 0.22 && (!best || n.d < best.d)) best = { d: n.d, p: n.p.clone(), n: n.n.clone(), limb: n.limb, dir: b.copy(s.p).sub(s.o).normalize().clone() }; }
    if (best) { A.hit = true; this.struck(best, A.c.power ?? 1); }
  }
  struck({ p, n, dir }, power) {
    const K = this.king; this.hits++; this.fx.strike(p, n, dir, power); K.flinch(p, c.copy(n).multiplyScalar(-1).addScaledVector(dir, 0.5).normalize(), 0.45 * power); this.hold(0.055 + 0.045 * power); this.eye.shake(0.20 + 0.14 * power); this.eye.push(a.copy(dir).multiplyScalar(-1), 2.6 * power); this.flash = 0.5; this.sound('hit', p, power);
    const q = K.chip(p, 1.5 + power * 0.5); if (q) { const m = q.p.clone().sub(p); this.fx.crumble(q.p, n, 0.16 * power); const cnt = power > 1.4 ? 4 : 2; for (let i = 0; i < cnt; i++) this.world.rubble.add(['slab', 'lump', 'shard'][Math.floor(R() * 3)], { p: a.copy(q.p).addScaledVector(n, 0.4).add(b.set(R() - 0.5, R() - 0.3, R() - 0.5).multiplyScalar(0.7)), size: 0.13 + R() * 0.15 * power, glow: 0.8, fresh: 0.7, v: c.copy(n).multiplyScalar(2.0 + R() * 2.4).add(b.set((R() - 0.5) * 2.4, 1.8 + R() * 2.2, (R() - 0.5) * 2.4)), w: new THREE.Vector3(R() * 12 - 6, R() * 12 - 6, R() * 12 - 6) }); void m; }
    this.brain?.struck?.(power);
  }
  /** His blade, or whatever part of him is the weapon, against the warrior. */
  threat() {
    const K = this.king, A = K.act, S = this.sw, O = this.old; O[0].copy(S[0]); O[1].copy(S[1]); K.blade(S[0], S[1]); if (!A?.c.active) return; const [t0, t1] = A.c.active;
    if (A.t > t0 - 0.12 && A.t < t1 + 0.14) this.slab.push(S[0], S[1], this.t);
    // the grass goes down under it, and dust is drawn along
    if (A.t > t0 && A.t < t1) { a.copy(S[1]); const h = a.y - this.heightAt(a.x, a.z); if (h < 2.6) { this.world.marks.press(O[1].x, O[1].z, S[1].x, S[1].z, 3.4, 1, true); for (let i = 0; i < 2; i++) { b.lerpVectors(S[0], S[1], 0.72 + R() * 0.28); b.y = this.heightAt(b.x, b.z) + 0.2; c.copy(S[1]).sub(O[1]).multiplyScalar(4).setY(1.5 + R() * 2).clampLength(0, 9); this.fx.add(0, b, c, 0.9 + R() * 0.6, 0.30 + R() * 0.25, { drag: 2.6, weight: 0.03, grow: 2, spin: R() - 0.5 }); this.fx.add(2, b, c, 1.3, 0.1, { drag: 1.5, weight: 0.4, spin: 8 }); } } }
    if (A.t < t0 || A.t > t1 || this.hitBy === A) return; const h = this.hero.pos, act = this.hero.act;
    for (let k = 1; k <= 8; k++) { a.lerpVectors(O[0], S[0], k / 8); b.lerpVectors(O[1], S[1], k / 8); const q = this.toHero(a, b); this.closest = Math.min(this.closest ?? 9, q); if (q < 0.95) { this.hitBy = A; if (act?.name === 'roll' && act.t >= act.c.safe[0] && act.t <= act.c.safe[1]) return; if (act?.name === 'parry' && act.t <= act.c.window[1] && A.name !== 'smash') return this.turned(e); this.brain?.hurt?.(A.name); return; } }
  }
  /** Distance of the segment (p, q) from the warrior; leaves the nearest place in e. */
  toHero(p, q) { const h = this.hero.pos; let best = 1e9; for (const y of [0.4, 1.0, 1.6]) { c.set(h.x, h.y + y, h.z); d.copy(q).sub(p); const t = clamp(e.copy(c).sub(p).dot(d) / d.lengthSq(), 0, 1); const L = d.multiplyScalar(t).add(p).distanceTo(c); if (L < best) { best = L; this.touch = (this.touch ?? V()).copy(d).lerp(c, 0.7); } } e.copy(this.touch); return best; }
  /** A perfect parry: the whole swing goes into the ground through one small person. */
  turned(p) {
    const K = this.king; const q = this.hero.along(0.55, V()); a.copy(q).sub(p).setY(0.4).normalize(); this.fx.parry(q, a.set(K.pose.x - q.x, 3, K.pose.z - q.z).normalize()); this.hero.play('turned', Math.atan2(K.pose.x - this.hero.pos.x, K.pose.z - this.hero.pos.z)); K.play('reel'); this.hold(0.17); this.slowly(0.42, 0.55); this.eye.shake(0.9); this.eye.push(b.set(this.hero.pos.x - K.pose.x, 0, this.hero.pos.z - K.pose.z).normalize(), 7); this.fx.ring(this.hero.pos, 14, 1.0, 9, 0.26, 0.9); this.world.marks.press(q.x, q.z, q.x + 0.1, q.z, 3.6, 1); this.world.meadow.gust(q.x, q.z, 1.0); this.sound('parry', q, 1); this.brain?.parried?.();
  }
  slowly(rate, time) { this.slow = rate; this.slowFor = time; }
  /** Nobody walks through him or through a column. */
  bounds() {
    const h = this.hero.pos; const push = (dx, dz) => { h.x += dx; h.z += dz; if (this.hero.act) { this.hero.act.start.x += dx; this.hero.act.start.z += dz; for (const P of Object.values(this.hero.act.plant)) { P.p.x += dx; P.p.z += dz; } } };
    for (const y of [0.5, 1.2]) { const n = this.king.near(a.set(h.x, h.y + y, h.z), this.near); if (n.d < 0.42) { b.copy(n.n).setY(0); const l = b.length(); if (l > 0.1) push((b.x / l) * (0.42 - n.d), (b.z / l) * (0.42 - n.d)); } }
    for (const C of this.world.columns) if (!C.down) { const dx = h.x - C.x, dz = h.z - C.z, l = Math.hypot(dx, dz); if (l < 1.65) push((dx / l) * (1.65 - l), (dz / l) * (1.65 - l)); } const r = Math.hypot(h.x, h.z); if (r > 45) push(-h.x * (1 - 45 / r), -h.z * (1 - 45 / r)); h.y = Math.max(h.y, this.heightAt(h.x, h.z));
  }
  /** One step of real time. brain gives what everybody wants. */
  update(real) {
    let dt = real; if (this.slowFor > 0) { this.slowFor -= real; dt *= lerp(1, this.slow, clamp(this.slowFor / 0.18, 0, 1)); } if (this.stop > 0) { this.stop -= real; dt *= 0.04; }
    this.t += dt; const K = this.king, W = this.world, want = this.brain?.think(dt, this) ?? {}, hero = this.hero;
    if (this.rumbleFor > 0) { this.rumbleFor -= dt; if (this.rumbleFor <= 0) this.rumble = 0; } if (this.rumble > 0) this.eye.trauma = Math.max(this.eye.trauma, this.rumble); if (K.act?.name === 'wake' && K.act.t > 6) this.rumble = this.rumbleFor > 0 ? this.rumble : 0;
    K.update(dt, { target: want.target ?? null, walk: want.walk ?? 0, look: want.look ?? null, events: this.kingEvent });
    hero.update(dt, { move: want.move ?? [0, 0], run: want.run ?? 1, face: want.face ?? null, look: want.heroLook ?? null, wind: W.breeze, time: this.t, events: this.heroEvent }); this.bounds();
    this.strikes(); this.threat(); const A = hero.act; if (A?.c.active && A.t > A.c.active[0] - 0.015 && A.t < A.c.active[1] + 0.02) this.steel.push(hero.along(0, a), hero.along(1, b), this.t);
    this.crust.wide = lerp(this.crust.wide, this.wide, 1 - Math.exp(-dt * 7)); this.crust.update(dt, this.t);
    this.life = lerp(this.life, this.lifeTo, 1 - Math.exp(-dt * 1.7)); this.open = clamp(this.open + Math.sign(this.openTo - this.open) * dt / 0.9, 0, 1); W.eyes.open = ss(0, 1, this.open); W.eyes.fire.value = 0.3 + 0.7 * this.life; W.life.value = this.life; this.flash = Math.max(0, (this.flash ?? 0) - dt * 5);
    W.marks.press(hero.pos.x, hero.pos.z, hero.pos.x + 0.05, hero.pos.z, 0.62, 0.55); for (const f of Object.values(K.feet)) if (f.p.y - this.heightAt(f.p.x, f.p.z) < 0.4) W.marks.press(f.p.x, f.p.z, f.p.x + 0.05, f.p.z, 1.9, 1);
    this.steel.update(this.t); this.slab.update(this.t); this.fx.update(this.t); this.dt = dt; return dt;
  }
  /** What the eye must not have between itself and the warrior: his legs, his arms, his sword. */
  solids() { this.lines ??= [...this.king.limbs, { a: new THREE.Vector3(), b: new THREE.Vector3(), r: 0.75 }]; const L = this.lines[this.lines.length - 1]; this.king.blade(L.a, L.b); return this.lines; }
  top() { return this.king.pose.rig.point('head', 0, 15.6, 1, a).y; }
}
void angle; void LAYER;
