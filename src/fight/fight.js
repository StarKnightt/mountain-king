// The fight itself: one warrior, one mountain, and what their blows do to each other and to the ground.
import * as THREE from 'three/webgpu';
import { King } from '../giant/king.js';
import { Fx, Trail } from './fx.js';
import { Eye } from './camera.js';
import { angle } from '../hero/hero.js';
import { LAYER } from '../lib/globals.js';
import { R } from '../core/chance.js';
import { WATER } from '../world/ground.js';
import { WAYS } from './duel.js';

const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), d = V(), e = V(), UP = new THREE.Vector3(0, 1, 0);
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
    this.hero.fell = (f, v) => this.stepped(f.p, v); this.reset();
  }
  /** His foot comes down: on turf, or into the river. */
  stepped(p, v) {
    if (this.t - (this.trod ?? -1) < 0.12 && this.t >= this.trod) return; this.trod = this.t;   // starting and stopping he may set both feet down at once: that is one sound
    const deep = WATER - this.heightAt(p.x, p.z), k = clamp(v / 7, 0.15, 1.1); if (this.aloft) return this.sound('hero-step', p, 0.3 + 0.4 * k);
    if (deep > 0.03) { a.set(p.x, WATER + 0.02, p.z); this.fx.splash(a, 0.16 + 0.26 * k); this.world.river.ripple(p.x, p.z, 0.5 + 0.6 * k); this.sound('hero-wade', a, 0.4 + 0.6 * k); return; }
    this.sound('hero-step', p, 0.25 + 0.5 * k); if (v > 3) { a.copy(p); a.y += 0.06; this.fx.burst(2, 3, a, 0.15, UP, 1.6, 1, 0.8, 0.05, { drag: 1.6, weight: 0.4, spin: 6 }); if (v > 6) this.fx.burst(5, 3, a, 0.12, UP, 2.2, 0.8, 0.7, 0.022, { drag: 0.4, weight: 1, spin: 6 }); }
  }
  /** awake: he stands already. keep: the warrior goes on from where he is (out of the menu into the valley) */
  reset({ awake = false, keep = false } = {}) {
    this.missile = null; this.wet = this.wetTo = 0; this.fx.clear(); this.steel.pts.length = this.slab.pts.length = 0; this.world.rubble.restore(); for (const C of this.world.columns) C.down = false; this.rumbleFor = 0; this.flash = 0; this.hero.stand?.(null); this.eye.rise = 0;
    this.t = 0; this.beat = 0; this.touch = null; this.closest = 9; this.stop = 0; this.slow = 1; this.slowFor = 0; this.sub = 0; this.life = 0; this.open = 0; this.lifeTo = 0; this.openTo = 0; this.rumble = 0; this.hits = 0; this.over = false; this.aloft = false; this.hitBy = null; this.shedding = 0; this.wide = 0;
    this.world.growth.flow.value = 1; this.hp = 100; this.heals = 3; this.stone = 100; this.balance = 0; this.turnedCount = 0; this.phase = 1; this.waves = []; this.pending = null; this.sinceHurt = 9; this.heat = this.heatTo = 0.22; this.dropMissile(); this.held = null; this.king.pose.free = null; this.world.growth.bloom.value = 0; this.world.growth.wreath(false); this.world.green.value = 0; this.hero.mood && Object.assign(this.hero.mood, { hurt: 0, tired: 0, glad: 0, fierce: 0, spent: 0 });
    if (awake) { this.king.place(0, -14, 0); this.crust.reset(); this.crust.mesh.visible = this.world.crustTurf.group.visible = false; this.life = this.lifeTo = 1; this.open = this.openTo = 1; }
    else { this.king.place(0, -14, 0, 'wake'); this.king.act.rate = 0; this.crust.reset(); this.crust.mesh.visible = this.world.crustTurf.group.visible = true; } if (!keep) this.hero.place(1.2, awake ? 7 : 12.5, Math.PI); this.eye.fresh(); this.world.marks.clear(); this.king.blade(...this.sw); this.old[0].copy(this.sw[0]); this.old[1].copy(this.sw[1]);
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
    if (n === 'step') { const f = K.feet[v.foot]; if (WATER - H(f.p.x, f.p.z) > 0.05) { a.copy(f.p).setY(WATER); this.fx.splash(a, 1.5 * v.power); W.river.ripple(a.x, a.z, 2); } this.fx.footfall(f.p, 1.1 * v.power); W.marks.cut(f.p.x, f.p.z, f.p.x + 0.1, f.p.z + 0.1, 0.95, 2.4 * v.power, 0.7); W.marks.press(f.p.x, f.p.z, f.p.x + 0.1, f.p.z, 3.2, 1); W.meadow.gust(f.p.x, f.p.z, 0.45 * v.power); this.eye.shake(0.52 * v.power * far); this.loosen(4); }
    if (n === 'tear') { K.blade(a, b); for (let i = 0; i < 8; i++) this.fx.burst(5, 8, c.lerpVectors(a, b, i / 7), 0.7, UP, 4.5, 0.8, 1.2, 0.09, { drag: 0.3, weight: 1, spin: 8 }); this.fx.slam(a.x, a.z, b.x, b.z); W.marks.cut(a.x, a.z, b.x, b.z, 0.75, 1.8, 0.8); this.eye.shake(0.4); }
    if (n === 'roar') { this.lifeTo = 1.25; W.meadow.gust(K.pose.x, K.pose.z, 1.5); this.rumble = 0.75; this.rumbleFor = 1.5; this.loosen(16, 1.4); this.fx.ring(K.pose, 44, 3.5, 13, 1.1, 2.4); }
    if (n === 'heave') this.loosen(6); if (n === 'swing') { this.loosen(4, 1.6); }
    if (n === 'slam') { K.blade(a, b); d.copy(b).sub(a); d.y = 0; const L = d.length(); d.normalize(); const x0 = b.x - d.x * L * 0.62, z0 = b.z - d.z * L * 0.62; W.marks.cut(x0, z0, b.x, b.z, 1.05, 4.6, 1); W.marks.press(x0, z0, b.x, b.z, 4.6, 1); this.fx.slam(x0, z0, b.x, b.z); W.meadow.gust((x0 + b.x) / 2, (z0 + b.z) / 2, 1.3); this.eye.shake(lerp(0.65, 1, far)); this.eye.push(UP, 9 * far); this.hold(0.05); this.loosen(8, 1.5);
      for (let i = 0; i < 12; i++) { const u = R(), s = R() < 0.5 ? -1 : 1; e.set(lerp(x0, b.x, u), 0, lerp(z0, b.z, u)); e.y = H(e.x, e.z) + 0.25; W.rubble.add(['lump', 'slab', 'shard'][i % 3], { p: e, size: 0.12 + R() ** 2 * 0.28, fresh: 0.7, v: c.set(-d.z * s * (1.5 + R() * 4) + (R() - 0.5) * 2, 3 + R() * 4.5, d.x * s * (1.5 + R() * 4) + (R() - 0.5) * 2), w: new THREE.Vector3(R() * 10 - 5, R() * 10 - 5, R() * 10 - 5) }); } this.topple(x0, z0, b.x, b.z); }
    if (n === 'pull') { K.blade(a, b); this.fx.burst(5, 40, c.lerpVectors(a, b, 0.75), 2.2, UP, 4, 0.9, 1.1, 0.08, { drag: 0.3, weight: 1, spin: 8 }); this.eye.shake(0.2); }
    if (n === 'parried') { this.loosen(14, 1.8); this.eye.shake(0.75); } if (n === 'hurt') { this.loosen(12, 1.6); this.lifeTo = 1.5; }
    if (n === 'stomp') { const f = K.feet[v.foot].p; this.fx.footfall(f, 2.1); W.marks.cut(f.x, f.z, f.x + 0.1, f.z + 0.1, 1.5, 4.2, 1); W.marks.press(f.x, f.z, f.x + 0.1, f.z, 6, 1); W.meadow.gust(f.x, f.z, 1.4); this.eye.shake(lerp(0.6, 0.95, far)); this.eye.push(UP, 8 * far); this.hold(0.05); this.loosen(10, 1.6); this.wave(f, 13, 26, 27); if (this.flat(f, 2.6)) { this.waves[this.waves.length - 1].hit = true; this.meets('stomp', 38, f); } }
    if (n === 'jump') { this.loosen(12, 1.8); this.eye.shake(0.4 * far); for (const f of Object.values(K.feet)) this.fx.footfall(f.p, 1.5); W.meadow.gust(K.pose.x, K.pose.z, 1.2); }
    if (n === 'land') { for (const f of Object.values(K.feet)) { this.fx.footfall(f.p, 2.0); W.marks.cut(f.p.x, f.p.z, f.p.x + 0.1, f.p.z + 0.1, 1.3, 4, 1); } W.marks.press(K.pose.x, K.pose.z, K.pose.x + 0.1, K.pose.z, 8, 1); W.meadow.gust(K.pose.x, K.pose.z, 1.8); this.eye.shake(1); this.eye.push(UP, 11 * far); this.hold(0.06); this.loosen(16, 1.8); this.wave(K.pose, 12, 18, 24); if (this.flat(K.pose, 3.6)) { this.waves[this.waves.length - 1].hit = true; this.meets('leap', 40, K.pose); } }
    if (n === 'lift') { K.pose.rig.point('handL', 4.95, 3.7, 0.7, a); this.missile = { B: W.rubble.add('boulder', { p: a, size: 1.05, loose: true, fresh: 0.25 }), state: 'hand', t: 0 }; this.fx.burst(5, 50, a, 1.4, UP, 5, 0.8, 1.2, 0.09, { drag: 0.3, weight: 1, spin: 8 }); this.fx.burst(0, 8, a, 1.0, UP, 2, 1, 1.5, 0.6, { drag: 2, weight: 0.04, grow: 2 }); W.marks.cut(a.x, a.z, a.x + 0.1, a.z + 0.1, 1.2, 2.5, 1); this.eye.shake(0.3 * far); }
    if (n === 'throw') this.launch();
    if (n === 'crush') this.bruise(14 * this.way.hit); if (n === 'fling') this.letGo();
    if (n === 'rumble2') { this.rumble = 0.35; this.rumbleFor = 1.3; this.loosen(20, 1.2); this.heatTo = 1.3; }
    if (n === 'burst') this.shedArmour();
    if (n === 'wound') { this.eye.shake(0.7); this.loosen(14, 1.4); } if (n === 'laydown') { K.pose.free = { p: K.pose.sword.p.clone(), q: K.pose.sword.q.clone() }; K.blade(a, b); for (let i = 0; i < 6; i++) this.fx.burst(0, 3, c.lerpVectors(a, b, i / 5), 0.6, UP, 1.4, 1, 1.6, 0.5, { drag: 2, weight: 0.03, grow: 2 }); this.eye.shake(0.35 * far); }
    if (n === 'settle') { this.fx.ring(K.pose, 40, 4.5, 5, 1.1, 2.6); this.eye.shake(0.55 * far); this.loosen(10, 0.8); W.meadow.gust(K.pose.x, K.pose.z, 0.9); }
    if (n === 'done') { this.brain?.done?.(v); this.lifeTo = 1; }
  };
  /** Is the warrior on the ground, this close to a place? */
  flat(p, r) { const h = this.hero.pos; return Math.hypot(h.x - p.x, h.z - p.z) < r && (this.hero.ch.lift ?? 0) < 0.45; }
  /** The ground carries the blow outward. */
  wave(p, speed, max, dmg) { this.waves.push({ x: p.x, z: p.z, r: 1.2, speed, max, dmg, hit: false, puff: 0 }); this.sound('wave', p, 1); }
  waving(dt) {
    const h = this.hero.pos, W = this.world; for (const w of this.waves) {
      const r0 = w.r; w.r += w.speed * dt; const fade = 1 - w.r / w.max, D = Math.hypot(h.x - w.x, h.z - w.z);
      if (!w.hit && D >= r0 - 0.4 && D <= w.r + 0.4) { w.hit = true; if ((this.hero.ch.lift ?? 0) < 0.22) this.meets('wave', w.dmg, w); else { this.sound('over', h, 1); this.brain?.over?.(); } }
      w.puff += dt; const n = Math.round(dt * 60 * (10 + w.r * 1.1)); for (let i = 0; i < n; i++) { const an = R() * 6.283, x = w.x + Math.cos(an) * w.r, z = w.z + Math.sin(an) * w.r, y = this.heightAt(x, z), up = (2.6 + R() * 3.0) * (0.45 + 0.55 * fade); a.set(x, y + 0.05, z); b.set(Math.cos(an) * w.speed * 0.30, up, Math.sin(an) * w.speed * 0.30); const k = i % 7; if (k === 0) this.fx.add(0, a, b.multiplyScalar(0.55), 0.9 + R() * 0.5, 0.42, { drag: 2.4, weight: 0.03, grow: 1.9, spin: R() - 0.5 }); else this.fx.add(k < 4 ? 5 : 2, a, b, 0.65 + R() * 0.4, k < 4 ? 0.05 + R() * 0.10 : 0.12, { drag: k < 4 ? 0.3 : 1.5, weight: k < 4 ? 1 : 0.5, spin: R() * 12 - 6 }); }
      if (w.puff > 0.05) { w.puff = 0; for (let i = 0; i < 10; i++) { const an = (i / 10) * 6.283 + w.r; W.marks.press(w.x + Math.cos(an) * w.r, w.z + Math.sin(an) * w.r, w.x + Math.cos(an + 0.5) * w.r, w.z + Math.sin(an + 0.5) * w.r, 1.0, 0.8, true); } }
    } this.waves = this.waves.filter((w) => w.r < w.max);
  }
  /** The rock leaves his hand and comes for the place where the warrior will be. */
  launch() {
    const M = this.missile; if (!M || M.state !== 'hand') return; const h = this.hero, v = d.set(Math.sin(h.yaw), 0, Math.cos(h.yaw)).multiplyScalar(h.speed || 0), D = M.B.p.distanceTo(h.pos), T = clamp(D / 21, 0.55, 1.15); a.copy(h.pos).addScaledVector(v, T * 0.55); a.y = this.heightAt(a.x, a.z) + 1.0; b.copy(a).sub(M.B.p).divideScalar(T); b.y += 4.905 * T;
    M.B.half = M.B.K.half.map((x) => x * M.B.size); M.B.v.copy(b); M.B.w.set(R() * 6 - 3, R() * 4 - 2, R() * 6 - 3); M.B.awake = true; M.B.held = false; M.B.still = 0; M.B.hits = 0; M.state = 'air'; M.t = 0; M.T = T; this.sound('throw', M.B.p, 1);
  }
  carrying(dt) {
    const M = this.missile; if (!M) return; M.t += dt; const B = M.B;
    if (M.state === 'hand') { this.king.pose.rig.point('handL', 4.95, 3.55, 0.75, B.p); B.awake = false; B.held = true; this.world.rubble.put(B); if (!this.king.act || this.king.act.name !== 'throw') this.dropMissile(); return; }
    for (let i = 0; i < this.beats; i++) if (R() < 0.7) this.fx.add(0, B.p, a.set(R() - 0.5, R() - 0.5, R() - 0.5), 0.9, 0.35, { drag: 2, weight: 0.04, grow: 1.6 });
    if (M.state === 'air') { const h = this.hero.pos; a.set(h.x, h.y + 1 + (this.hero.ch.lift ?? 0), h.z); if (B.p.distanceTo(a) < 1.75 && !M.done) { M.done = true; this.meets('boulder', 34, B.p); }
      if (B.hits > 0 || !B.awake) { M.state = 'down'; M.t = 0; const g = this.heightAt(B.p.x, B.p.z); a.set(B.p.x, g + 0.2, B.p.z); this.fx.footfall(a, 1.7); this.world.marks.cut(a.x - B.v.x * 0.05, a.z - B.v.z * 0.05, a.x + B.v.x * 0.06, a.z + B.v.z * 0.06, 1.1, 2.6, 1); this.eye.shake(0.5); this.sound('boulder', a, 1); this.topple(a.x, a.z, a.x + B.v.x * 0.3, a.z + B.v.z * 0.3); } }
    else if (M.t > 1.2) this.missile = null;
  }
  dropMissile() { const M = this.missile; if (M?.state === 'hand') { M.B.v.set(0, 0, 0); M.B.awake = true; M.B.held = false; } this.missile = null; }
  /** Two halves, one to each side of him. */
  split() {
    const M = this.missile; if (!M) return; const B = M.B; B.gone = true; B.awake = false; this.world.rubble.put(B); const v = B.v.clone(), s = V().crossVectors(v, UP).normalize(); for (let i = 0; i < 9; i++) { const g = i % 2 ? 1 : -1; this.world.rubble.add(['lump', 'slab', 'shard'][i % 3], { p: a.copy(B.p).addScaledVector(s, g * 0.4), size: 0.3 + R() * 0.4, fresh: 0.9, v: b.copy(v).multiplyScalar(0.35 + R() * 0.2).addScaledVector(s, g * (3 + R() * 4)).setY(2 + R() * 3), w: new THREE.Vector3(R() * 12 - 6, R() * 12 - 6, R() * 12 - 6) }); } this.fx.crumble(B.p, UP, 2.4); this.missile = null;
  }
  get way() { return this.brain?.law ?? WAYS.knight; }
  /** Something has reached the warrior. There is a last blink in which a turned blade or a roll still counts. */
  meets(kind, dmg, from) { dmg *= this.way.hit; if (this.held || this.hp <= 0 || this.brain?.safe) return; if (this.pending) return; this.pending = { kind, dmg, t: 0.055, from: { x: from.x, z: from.z }, touch: this.touch ? this.touch.clone() : this.hero.pos.clone().setY(this.hero.pos.y + 1), A: this.king.act }; this.settle(0); }
  settle(dt) {
    const P = this.pending; if (!P) return; const h = this.hero, A = h.act; P.t -= dt;
    if (A?.c.safe && A.t >= A.c.safe[0] && A.t <= A.c.safe[1]) { this.pending = null; if (A.name === 'roll') { this.sound('dodge', h.pos, 1); this.brain?.dodged?.(P.kind); } return; }
    if (A?.name === 'parry' && A.t <= (A.window ?? this.way.window) + 0.02 && /blade|leap|boulder/.test(P.kind)) { this.pending = null; if (P.kind === 'boulder') { this.turnedRock(); return; } return this.turned(P.touch); }
    if (P.t > 0) return; this.pending = null; const guard = (this.hero.guard > 0.5 || A?.name === 'parry' || A?.name === 'guarded') && P.kind !== 'grab';
    if (guard) { const yaw = Math.atan2(P.from.x - h.pos.x, P.from.z - h.pos.z); h.play('guarded', yaw); this.bruise(P.dmg * (P.kind === 'wave' ? 0.5 : 0.32), true); this.hold(0.08); this.eye.shake(0.55); const q = h.along(0.5, V()); this.fx.strike(q, a.set(P.from.x - h.pos.x, 1, P.from.z - h.pos.z).normalize(), UP, 1.6); this.sound('guard', q, 1); return; }
    this.hurt(P.kind, P.dmg, P.from);
  }
  /** Takes strength away without moving him. */
  bruise(x, soft = false) { if (this.over) return; this.hp -= x; this.sinceHurt = 0; this.hero.mood.hurt = Math.max(this.hero.mood.hurt, soft ? 0.5 : 1); this.stat?.('taken', x); if (this.hp <= 0) this.fallen(); }
  hurt(kind, dmg, from) {
    const h = this.hero; this.log?.push([+this.t.toFixed(2), 'HURT ' + kind]); this.hold(0.09); this.eye.shake(0.7); a.set(h.pos.x - from.x, 0, h.pos.z - from.z).normalize(); this.eye.push(a, 5); this.fx.burst(0, 5, b.copy(h.pos).setY(h.pos.y + 0.8), 0.4, UP, 2, 1.2, 0.9, 0.35, { drag: 2, weight: 0.04, grow: 1.8 }); this.fx.burst(1, 10, b, 0.3, UP, 5, 1, 0.9, 0.03, { drag: 0.5, weight: 1, spin: 9 }); this.sound('hurt', h.pos, dmg / 30);
    this.brain?.hurt?.(kind); this.hp -= dmg; this.sinceHurt = 0; h.mood.hurt = 1; if (this.hp <= 0) return this.fallen(); h.play(dmg >= 24 ? 'knock' : 'hit', Math.atan2(from.x - h.pos.x, from.z - h.pos.z));
  }
  fallen() { if (this.over) return; this.hp = 0; this.over = true; if (this.held) { this.held = null; this.cast('dropped', 5); } else if (this.hero.act?.name !== 'dropped') this.hero.play('fall'); this.slowly(0.35, 1.1); this.sound('fallen', this.hero.pos, 1); this.brain?.lost?.(); }
  /** The left hand closes. */
  grabbing() {
    const K = this.king, A = K.act; if (this.held || this.over || A?.name !== 'grab' || A.t < 1.36 || A.t > 1.64 || this.brain?.safe) return; K.pose.rig.point('handL', 4.95, 3.7, 0.7, a); const h = this.hero, H = h.act; if (H?.c.safe && H.t >= H.c.safe[0] && H.t <= H.c.safe[1]) return;
    if (Math.hypot(a.x - h.pos.x, a.z - h.pos.z) < 1.75 && a.y - h.pos.y < 3.4) { this.held = true; K.play('squeeze'); const p0 = h.pos.clone(); h.play('held', h.yaw, { path: (t) => { K.pose.rig.point('handL', 4.55, 3.75, 0.75, e); e.y -= 1.0; return t < 0.14 ? e.lerpVectors(p0, d.copy(e), ss(0, 0.14, t)) : e; } }); this.eye.shake(0.5); this.hold(0.06); this.log?.push([+this.t.toFixed(2), 'HURT grab']); this.brain?.hurt?.('grab'); this.sound('grab', h.pos, 1); this.bruise(8 * this.way.hit); }
  }
  letGo() { if (!this.held) return; this.held = null; if (this.over) return; this.sound('fling', this.hero.pos, 1); const x = 16 * this.way.hit; this.cast(this.hp > x ? 'flung' : 'dropped', 11); this.bruise(x); }
  /** Out of his hand, through the air, onto the grass. */
  cast(name, r) { const h = this.hero, K = this.king, p0 = h.pos.clone(), yaw = K.pose.yaw, p1 = V().set(p0.x + Math.sin(yaw) * r, 0, p0.z + Math.cos(yaw) * r); p1.y = this.heightAt(p1.x, p1.z); const T = 0.76, vy = (p1.y - p0.y + 4.905 * T * T) / T, o = V(); h.play(name, yaw, { path: (t) => (t < T ? o.set(lerp(p0.x, p1.x, t / T), p0.y + vy * t - 4.905 * t * t, lerp(p0.z, p1.z, t / T)) : null) }); }
  /** What he wore for a thousand years comes off at once. */
  shedArmour() {
    const K = this.king; this.phase = 2; this.heatTo = 1; this.heat = 1.6; this.lifeTo = 1.4; this.eye.shake(1); this.hold(0.08); let n = 0; for (let i = 0; i < K.nPlates; i++) { const P = K.plates[i]; if (P.broken || P.p.y < 1.2 || P.p.y > 11.6) continue; if (R() > (P.p.z > 0 ? 0.46 : 0.22)) continue; P.broken = true; this.world.skin.plates[i] = 1; K.platePlace(i, a); b.set(a.x - K.pose.x, 1.5, a.z - K.pose.z).normalize(); this.fx.crumble(a, b, 0.9); if (n++ < 26) this.world.rubble.add(['slab', 'lump', 'shard'][n % 3], { p: a.addScaledVector(b, 0.5), size: 0.28 + R() * 0.45, glow: 0.7, fresh: 0.7, v: c.copy(b).multiplyScalar(4 + R() * 7).setY(2 + R() * 6), w: new THREE.Vector3(R() * 10 - 5, R() * 10 - 5, R() * 10 - 5) }); }
    this.world.skin.plateAttr.needsUpdate = true; this.fx.ring(K.pose, 50, 3, 15, 1.2, 2.2); K.pose.rig.point('chest', 0, 9.6, 1.6, a); this.fx.burst(7, 90, a, 2.4, UP, 6, 1.4, 2.2, 0.06, { drag: 1.0, weight: -0.05 }); this.sound('burst', a, 1); this.brain?.burst?.();
  }
  turnedRock() { const q = this.hero.along(0.6, V()); this.split(); this.fx.parry(q, a.set(0, 1, 0)); this.hero.glint = 1; this.hero.play('turned', this.hero.yaw); this.hold(0.10); this.slowly(0.5, 0.35); this.eye.shake(0.6); this.sound('parry', q, 0.8); this.brain?.parried?.('boulder'); }
  /** Old columns do not stand up to him. */
  topple(x0, z0, x1, z1) {
    for (const C of this.world.columns) { if (C.down) continue; const dx = x1 - x0, dz = z1 - z0, t = clamp(((C.x - x0) * dx + (C.z - z0) * dz) / (dx * dx + dz * dz), 0, 1); if (Math.hypot(x0 + dx * t - C.x, z0 + dz * t - C.z) < 2.0) this.fell(C, a.set(dx, 0, dz).normalize()); }
  }
  /** Nor can he walk or swing through one. */
  brush() {
    const K = this.king; if (K.act?.name === 'wake' || this.life < 0.5) return; const S = this.solids(); for (const C of this.world.columns) { if (C.down || Math.hypot(C.x - K.pose.x, C.z - K.pose.z) > 19) continue;
      out: for (const L of S) for (let i = 0; i <= 6; i++) { c.copy(L.a).lerp(L.b, i / 6); if (c.y - L.r < C.top && Math.hypot(c.x - C.x, c.z - C.z) < L.r + 0.75) { a.set(C.x - K.pose.x, 0, C.z - K.pose.z).normalize(); this.fell(C, a.clone()); break out; } } }
  }
  fell(C, dir) { C.down = true; C.parts.forEach((B, i) => { if (i === 0) return; const k = i / C.parts.length; this.world.rubble.wake(B, new THREE.Vector3(dir.x * (1.5 + k * 4.5) + R() - 0.5, 0.6 + k * 1.4, dir.z * (1.5 + k * 4.5) + R() - 0.5), new THREE.Vector3(dir.z * (0.8 + k), R() - 0.5, -dir.x * (0.8 + k))); }); if (C.beam) { this.world.rubble.wake(C.beam, new THREE.Vector3(dir.x * 3, 0.5, dir.z * 3), new THREE.Vector3(R(), 0, R())); } this.fx.crumble(a.set(C.x, C.top * 0.6, C.z), UP, 2.4); this.fx.ring({ x: C.x, z: C.z }, 18, 1, 4, 0.9, 1.8); this.eye.shake(0.4); this.sound('column', C, 1); }
  heroEvent = (n, v) => { const h = this.hero.pos; if (n === 'plunge') return this.brain?.plunge?.(this); if (n === 'heal') { this.heals--; this.hp = Math.min(100, this.hp + this.way.heal); this.hero.glint = 0.45; } if (n === 'land' || n === 'fall' || n === 'knee') { this.fx.burst(2, 12, a.copy(h).setY(h.y + 0.12), 0.4, UP, 2, 1.1, 1, 0.06, { drag: 1.6, weight: 0.35, spin: 6 }); this.fx.burst(0, 4, a, 0.4, UP, 0.9, 1, 1, 0.3, { drag: 2, weight: 0, grow: 1.6 }); if (n === 'fall') { this.eye.shake(0.3); this.world.marks.press(h.x, h.z, h.x + 0.3, h.z, 1.3, 1); } } this.sound('hero-' + n, h, v ?? 1); if (n === 'step') { this.fx.burst(2, 5, a.copy(h).setY(h.y + 0.1), 0.3, UP, 1.7, 1, 0.9, 0.05, { drag: 1.6, weight: 0.4, spin: 6 }); this.fx.burst(0, 2, a, 0.2, UP, 0.7, 1, 0.8, 0.22, { drag: 2, weight: 0, grow: 1.6 }); } if (n === 'roll') { this.fx.burst(2, 16, a.copy(h).setY(h.y + 0.15), 0.5, UP, 2.4, 1.1, 1.1, 0.06, { drag: 1.6, weight: 0.35, spin: 6 }); this.fx.burst(0, 4, a, 0.4, UP, 0.8, 1, 1.0, 0.3, { drag: 2, weight: 0, grow: 1.6 }); } };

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
    const open = /reel|stagger|burst/.test(K.act?.name ?? ''); this.brain?.struck?.(power, open);
  }
  /** His blade, or whatever part of him is the weapon, against the warrior. */
  threat() {
    const K = this.king, A = K.act, S = this.sw, O = this.old; O[0].copy(S[0]); O[1].copy(S[1]); K.blade(S[0], S[1]); if (!A?.c.active) return; const [t0, t1] = A.c.active;
    if (A.t > t0 - 0.12 && A.t < t1 + 0.14) this.slab.push(S[0], S[1], this.t);
    // the grass goes down under it, and dust is drawn along
    if (A.t > t0 && A.t < t1) { a.copy(S[1]); const h = a.y - this.heightAt(a.x, a.z); if (h < 2.6) { this.world.marks.press(O[1].x, O[1].z, S[1].x, S[1].z, 3.4, 1, true); for (let i = 0; i < 2 * this.beats; i++) { b.lerpVectors(S[0], S[1], 0.72 + R() * 0.28); b.y = this.heightAt(b.x, b.z) + 0.2; c.copy(S[1]).sub(O[1]).multiplyScalar(4).setY(1.5 + R() * 2).clampLength(0, 9); this.fx.add(0, b, c, 0.9 + R() * 0.6, 0.30 + R() * 0.25, { drag: 2.6, weight: 0.03, grow: 2, spin: R() - 0.5 }); this.fx.add(2, b, c, 1.3, 0.1, { drag: 1.5, weight: 0.4, spin: 8 }); } } }
    const w = A.c.hits ?? [], i = w.findIndex(([x, y]) => A.t >= x && A.t <= y); if (i < 0 || (A.done ??= 0) & (1 << i)) return;
    for (let k = 1; k <= 8; k++) { a.lerpVectors(O[0], S[0], k / 8); b.lerpVectors(O[1], S[1], k / 8); const q = this.toHero(a, b); this.closest = Math.min(this.closest ?? 9, q); if (q < 1.3) { A.done |= 1 << i; this.contact?.(A.name, i, A.t); this.meets('blade', { smash: 46, sweep: 37, combo: 31, leap: 42 }[A.name] ?? 34, { x: lerp(this.king.pose.x, this.touch.x, 0.6), z: lerp(this.king.pose.z, this.touch.z, 0.6) }); return; } }
  }
  /** Distance of the segment (p, q) from the warrior; leaves the nearest place in e. */
  toHero(p, q) { const h = this.hero.pos, up = this.hero.ch.lift ?? 0; let best = 1e9; for (const y of [0.4, 1.0, 1.6]) { c.set(h.x, h.y + y + up, h.z); d.copy(q).sub(p); const t = clamp(e.copy(c).sub(p).dot(d) / d.lengthSq(), 0, 1); const L = d.multiplyScalar(t).add(p).distanceTo(c); if (L < best) { best = L; this.touch = (this.touch ?? V()).copy(d).lerp(c, 0.7); } } e.copy(this.touch); return best; }
  /** A perfect parry: the whole swing goes into the ground through one small person. */
  turned(p) {
    const K = this.king; const q = this.hero.along(0.55, V()); a.copy(q).sub(p).setY(0.4).normalize(); this.fx.parry(q, a.set(K.pose.x - q.x, 3, K.pose.z - q.z).normalize()); this.hero.play('turned', Math.atan2(K.pose.x - this.hero.pos.x, K.pose.z - this.hero.pos.z)); this.hero.glint = 1; this.turnedCount++; K.play('reel'); this.hold(0.17); this.slowly(0.42, 0.55); this.eye.shake(0.9); this.eye.push(b.set(this.hero.pos.x - K.pose.x, 0, this.hero.pos.z - K.pose.z).normalize(), 7); this.fx.ring(this.hero.pos, 14, 1.0, 9, 0.26, 0.9); this.world.marks.press(q.x, q.z, q.x + 0.1, q.z, 3.6, 1); { const y = this.hero.act.yaw, bx = -Math.sin(y), bz = -Math.cos(y); for (const f of ['L', 'R']) { const p1 = this.hero.feet[f].p; this.world.marks.cut(p1.x, p1.z, p1.x + bx * 0.95, p1.z + bz * 0.95, 0.13, 0, 0.8); } }   // his heels plough the turf
    this.world.meadow.gust(q.x, q.z, 1.0); this.sound('parry', q, 1); this.brain?.parried?.('blade');
  }
  /** The river on him: white water round his legs, wet leather, drops from the hem for a while. */
  soak(dt) {
    const h = this.hero, r = this.world.river, deep = this.aloft ? 0 : Math.max(0, WATER - this.heightAt(h.pos.x, h.pos.z)); h.wade = clamp(deep / 0.5, 0, 1); if (deep > 0.02) { this.wetTo = Math.max(this.wetTo ?? 0, deep + 0.10 + 0.02 * h.speed); this.wet = Math.min(1, (this.wet ?? 0) + dt * 4); } else this.wet = Math.max(0, (this.wet ?? 0) - dt / 14); if (!this.wet) this.wetTo = 0; h.u.wet.value.set(this.wetTo ?? 0, this.wet ?? 0);
    ['L', 'R'].forEach((s, i) => { const f = h.feet[s].p, d = this.aloft ? 0 : WATER - this.heightAt(f.x, f.z), q = d > 0.02 && f.y < WATER ? 1 : 0, L = r.legs[i]; L.x = f.x; L.y = f.z; L.z = lerp(L.z, q, 1 - Math.exp(-dt * 14)); L.w = clamp(h.speed / 3, 0.25, 1); });
    if (this.wet > 0.1 && this.beats && Math.random() < 0.35 * this.wet * (h.speed > 1 ? 1 : 0.4)) { const C = h.cape, k = ((C.rows - 1) * C.cols + Math.floor(Math.random() * C.cols)) * 3; this.fx.add(3, b.set(C.shown[k], C.shown[k + 1], C.shown[k + 2]), c.copy(h.vel).multiplyScalar(0.5).setY(-0.3), 0.6, 0.016, { drag: 0.4, weight: 1 }); }
  }
  slowly(rate, time) { this.slow = rate; this.slowFor = time; }
  /** Nobody walks through him or through a column. */
  bounds(dt = 1 / 60) {
    if (this.held || this.aloft || this.hero.act?.path) return; const h = this.hero.pos; let px = 0, pz = 0, kx = 0, kz = 0; const push = (dx, dz) => { px += dx; pz += dz; }, move = (dx, dz) => { h.x += dx; h.z += dz; if (this.hero.act) { this.hero.act.start.x += dx; this.hero.act.start.z += dz; for (const P of Object.values(this.hero.act.plant)) { P.p.x += dx; P.p.z += dz; } } };
    for (const y of [0.5, 1.2]) { const n = this.king.near(a.set(h.x, h.y + y, h.z), this.near); if (n.d < 0.42) { b.copy(n.n).setY(0); const l = b.length(); if (l > 0.1) { kx += (b.x / l) * (0.42 - n.d); kz += (b.z / l) * (0.42 - n.d); } } }
    { const S = (this.shove ??= { x: 0, z: 0 }), l = Math.hypot(kx, kz), q = l > 0.092 ? 0.092 / l : 1, k = 1 - Math.exp(-dt * 45); S.x += (kx * q - S.x) * k; S.z += (kz * q - S.z) * k; if (l > 0 || Math.hypot(S.x, S.z) > 0.004) push(S.x, S.z); }   // between two of his limbs one is not shaken to and fro
    for (const C of this.world.columns) if (!C.down) { const dx = h.x - C.x, dz = h.z - C.z, l = Math.hypot(dx, dz); if (l < 1.65) push((dx / l) * (1.65 - l), (dz / l) * (1.65 - l)); } const r = Math.hypot(h.x, h.z); if (r > 45) push(-h.x * (1 - 45 / r), -h.z * (1 - 45 / r)); const l = Math.hypot(px, pz), most = 11 * dt + 0.001; if (l > 1e-6) { const q = Math.min(1, most / l); move(px * q, pz * q); } h.y = Math.max(h.y, this.heightAt(h.x, h.z));
  }
  /** One step of real time. brain gives what everybody wants. */
  update(real) {
    this.beat = (this.beat ?? 0) + real * 60 + 1e-9; this.beats = Math.floor(this.beat); this.beat -= this.beats; this.real = real;   // what is thrown out a little at a time keeps sixty to the second at every frame rate
    let dt = real; if (this.slowFor > 0) { this.slowFor -= real; dt *= lerp(1, this.slow, clamp(this.slowFor / 0.18, 0, 1)); } if (this.stop > 0) { this.stop -= real; dt *= 0.04; }
    this.fx.update(this.t); this.t += dt; this.steel.live = this.slab.live = false; const K = this.king, W = this.world, want = this.brain?.think(dt, this) ?? {}, hero = this.hero;
    if (this.rumbleFor > 0) { this.rumbleFor -= dt; if (this.rumbleFor <= 0) this.rumble = 0; } if (this.rumble > 0) this.eye.trauma = Math.max(this.eye.trauma, this.rumble); if (K.act?.name === 'wake' && K.act.t > 6) this.rumble = this.rumbleFor > 0 ? this.rumble : 0;
    K.update(dt, { target: want.target ?? null, walk: want.walk ?? 0, look: want.look ?? null, events: this.kingEvent });
    hero.update(dt, { move: want.move ?? [0, 0], run: want.run ?? 1, face: want.face ?? null, look: want.heroLook ?? null, guard: !!want.guard, calm: want.calm ?? 0, wind: W.breeze, time: this.t, events: this.heroEvent }); this.bounds(dt);
    this.soak(dt); this.sinceHurt += dt; const M = hero.mood, low = 1 - this.hp / 100; M.tired = lerp(M.tired, this.over ? 1 : clamp(low * 1.15 - 0.25, 0, 0.85), 1 - Math.exp(-dt * 1.5)); if (want.fierce !== undefined) M.fierce = lerp(M.fierce, want.fierce, 1 - Math.exp(-dt * 3)); M.glad = lerp(M.glad, want.glad ?? 0, 1 - Math.exp(-dt * 1.5)); M.spent = want.spent ?? 0;
    this.heat = lerp(this.heat, this.heatTo, 1 - Math.exp(-dt * 1.2)); for (const m of [W.king, W.core, W.sockets]) m.material.userData.u.heat.value = this.heat;
    this.brush(); this.strikes(); this.threat(); this.grabbing(); this.carrying(dt); this.waving(dt); this.settle(dt); const A = hero.act; if (A?.c.active && A.t > A.c.active[0] - 0.015 && A.t < A.c.active[1] + 0.02) this.steel.push(hero.along(0, a), hero.along(1, b), this.t);
    this.crust.wide = lerp(this.crust.wide, this.wide, 1 - Math.exp(-dt * 7)); this.crust.update(dt, this.t);
    this.life = lerp(this.life, this.lifeTo, 1 - Math.exp(-dt * 1.7)); this.open = clamp(this.open + Math.sign(this.openTo - this.open) * dt / 0.9, 0, 1); W.eyes.open = ss(0, 1, this.open); W.eyes.fire.value = 0.3 + 0.7 * this.life; W.life.value = this.life; this.flash = Math.max(0, (this.flash ?? 0) - dt * 5);
    if (this.beats) W.marks.press(hero.pos.x, hero.pos.z, hero.pos.x + 0.05, hero.pos.z, 0.62, 0.55); if (this.beats) for (const f of Object.values(K.feet)) if (f.p.y - this.heightAt(f.p.x, f.p.z) < 0.4) W.marks.press(f.p.x, f.p.z, f.p.x + 0.05, f.p.z, 1.9, 1);
    this.fx.update(this.t); this.dt = dt; return dt;
  }
  /** The light the edges leave in the air, at the time of the picture. */
  trails(t) { this.fx.update(t); this.king.blade(c, d); this.slab.update(t, c, d); this.steel.update(t, this.hero.along(0, a), this.hero.along(1, b)); }
  /** What the eye must not have between itself and the warrior: his legs, his arms, his sword. */
  /** Loose stone big enough to stand between the eye and the warrior, as short thick lines. */
  boulders() { const h = this.hero.pos, out = (this.loose ??= []); out.length = 0; for (const B of this.world.rubble.bodies) { if (B.gone || B.reach < 0.75 || B.tag && !B.tag.down) continue; const dx = B.p.x - h.x, dz = B.p.z - h.z; if (dx * dx + dz * dz > 170) continue; const L = (B.line ??= { a: B.p, b: new THREE.Vector3(), r: 0 }); L.b.copy(B.p); L.b.y += 0.05; L.r = B.reach * 0.72; L.v = B.awake ? B.v : null; out.push(L); } return out; }
  /** The blade while it is a threat: whatever it covers, it is never drawn see-through then. */
  striking() { const A = this.king.act, a = A?.c.active; if (A?.name === 'reel' && A.t < 0.7) return this.lines?.[this.lines.length - 1] ?? null; return a && /smash|sweep|combo|leap/.test(A.name) && A.t > a[0] - 0.45 && A.t < a[1] + 0.35 ? this.lines?.[this.lines.length - 1] ?? null : null; }
  /** The same without the arm that holds him. */
  trunk() { return (this.core ??= this.king.limbs.filter((L) => !/^(hand|fore|arm)L/.test(L.bone))); }
  solids() { this.lines ??= [...this.king.limbs, { a: new THREE.Vector3(), b: new THREE.Vector3(), r: 0.75, wide: 1.35 }]; const L = this.lines[this.lines.length - 1]; this.king.blade(L.a, L.b); return this.lines; }
  top() { return this.king.pose.rig.point('head', 0, 15.6, 1, a).y; }
}
void angle; void LAYER;
