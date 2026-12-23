// The whole meeting, from the quiet valley to the quiet valley: who does what when, how the mountain thinks, where the eye is.
import * as THREE from 'three/webgpu';
import { angle } from '../hero/hero.js';
import { HEART } from '../giant/body.js';
import { R } from '../core/chance.js';
import { between } from './camera.js';
const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), UP = new THREE.Vector3(0, 1, 0);
const lerp = (x, y, t) => x + (y - x) * t, clamp = (x, l, h) => Math.min(h, Math.max(l, x)), ss = (l, h, x) => { const t = clamp((x - l) / (h - l), 0, 1); return t * t * (3 - 2 * t); };
export const WAKE = 4.2;                        // when he begins to stir
/** How the numbers stand. Everything the fairness of the fight rests on is here. */
export const RULES = { cut: 0.92, open: 1.35, parry: 2.0, rock: 1.0, poise: 17, knees: 6, kneelAt: 14, gap: [1.0, 0.55], rate: [1, 1.15], walk: [2.7, 3.5] };
/** Three ways to meet him. rate: how fast he moves, gap: seconds between his blows (first and second half), hit: weight of his blows,
 *  window: seconds in which a parry counts, closed: what a cut is worth while he stands firm, late: how often he holds a blow back,
 *  feint: how often a blow turns into another, chain: how often the next one follows without a pause */
export const WAYS = {
  calm: { rate: [0.82, 0.94], gap: [1.5, 0.9], hit: 0.6, window: 0.36, heals: 5, heal: 55, closed: 1.1, open: 1.35, poise: 13, knees: 5, late: 0, feint: 0, chain: 0, rage: false },
  knight: { rate: RULES.rate, gap: RULES.gap, hit: 1, window: 0.25, heals: 3, heal: 42, closed: 1, open: RULES.open, poise: RULES.poise, knees: RULES.knees, late: 0, feint: 0, chain: 0, rage: false },
  mountain: { rate: [1.10, 1.24], gap: [0.55, 0.20], hit: 1.15, window: 0.16, heals: 2, heal: 34, closed: 0.42, open: 1.5, poise: 34, knees: 7, late: 0.38, feint: 0.22, chain: 0.5, rage: true },
};
/** Where in a blow he can hold it back (the swing is heard after it), and where the next one can follow. */
const LATE = { smash: 1.46, sweep: 1.36, combo: 1.84 }, CHAIN = { smash: 3.3, sweep: 2.65, stomp: 2.3, combo: 3.0 }, RAGE = 24;
/** What he likes to do at which distance: [name, from, to, weight, phase from which he does it] */
const LIKES = [['smash', 6, 13.5, 3, 1], ['sweep', 6.5, 13, 3, 1], ['combo', 8, 16.5, 2.6, 1], ['stomp', 0, 9, 1.4, 1], ['grab', 5, 9.5, 1.7, 1], ['throw', 14, 60, 2.6, 1], ['leap', 13, 34, 2.2, 1], ['stomp', 0, 5, 3.5, 1], ['leap', 8, 14, 0.9, 2], ['combo', 5, 9, 1.4, 2]];

export class Duel {
  constructor(fight, { pilot, intro = true, quiet = false, way = 'knight' } = {}) {
    this.name = WAYS[way] ? way : 'knight'; this.law = WAYS[this.name]; fight.heals = this.law.heals; this.chain = this.turn = null; this.raged = false; this.wild = 0;
    this.f = fight; this.pilot = pilot; this.log = []; fight.log = this.log; fight.brain = this; this.look = V(); this.hlook = V(); this.p = V(); this.q = V(); this.o = V(); this.buf = null; this.at = 0; this.wait = 1.2; this.last = null; this.seen = {}; this.poise = 0; this.knees = 0; this.safe = false; this.count = { hits: 0, parries: 0, taken: 0 };
    this.go(quiet ? 'menu' : intro ? 'valley' : 'fight'); if (!intro) this.wait = 1.6;
  }
  go(m) { this.mode = m; this.at = 0; this.log.push([+this.f.t.toFixed(2), m]); this.onMode?.(m); }
  // ---------------------------------------------------------------- what happened
  wound(x) { const f = this.f; if (this.mode !== 'fight' || this.broke && f.phase === 1) return; f.stone = Math.max(0, f.stone - x); if (f.phase === 1 && f.stone <= 50) { f.stone = 50; this.want = 'burst'; } else if (f.phase === 2 && f.stone <= 0) this.want = 'kneel'; }
  struck(power, open) { this.count.hits++; this.poise += power * (open ? 0 : 1); this.wound(power * RULES.cut * (open ? this.law.open : this.law.closed)); const K = this.f.king; if (!this.want && this.poise > this.law.poise && !/reel|stagger|leap|squeeze|rage|burst|kneel|wake/.test(K.act?.name ?? '')) { this.poise = 0; K.play('stagger'); this.log.push([+this.f.t.toFixed(2), 'stagger']); } }
  parried(what) { this.count.parries++; this.log.push([+this.f.t.toFixed(2), 'parried ' + what]); if (what === 'boulder') return this.wound(RULES.rock); this.wound(RULES.parry); if (this.f.phase === 2) { this.knees++; if (this.knees >= this.law.knees || (this.f.stone <= RULES.kneelAt && this.knees >= 1)) this.want = 'kneel'; } }
  hurt() { this.count.taken++; }
  lost() { this.go('lost'); }
  burst() { this.log.push([+this.f.t.toFixed(2), 'burst']); }
  done(n) { this.log.push([+this.f.t.toFixed(2), 'done ' + n]); if (n === 'wake') { this.go('fight'); this.wait = 0.5; } if (n === 'burst') { this.safe = false; this.wait = 0.4; } if (n === 'rage') this.wild = this.f.t + 15; if (n === 'kneel' && this.mode === 'kneel') { this.f.stone = 10; this.knees = 4; this.want = null; this.go('fight'); } this.wait = Math.max(this.wait, 0) + (this.f.t < this.wild ? 0.05 : this.law.gap[this.f.phase - 1]) * (0.75 + R() * 0.6); if (n === 'reel' || n === 'stagger') this.wait = 0.35; }
  // ---------------------------------------------------------------- the mountain's mind
  mind(dt, f, D) {
    const K = f.king, h = f.hero.pos, W = this.W, off = Math.abs(angle(Math.atan2(h.x - K.pose.x, h.z - K.pose.z) - K.pose.yaw));
    if (this.broke && f.phase === 1 && K.act?.name !== 'burst') this.want = 'burst'; if (this.want && !/leap|squeeze|reel/.test(K.act?.name ?? '') || (this.want && K.act?.name === 'reel' && K.act.t > 1.2)) { const w = this.want; this.want = null; f.dropMissile(); if (w === 'burst') { K.play('burst'); this.broke = true; this.safe = true; this.burstAt = f.t; } else { K.play('kneel'); f.pending = null; this.safe = true; this.go('kneel'); } return; }
    if (this.law.rage && f.phase === 2 && !this.raged && f.stone <= RAGE && !this.want && (!K.act || K.act.t > (CHAIN[K.act.name] ?? 9))) { this.raged = true; this.turn = this.chain = null; f.dropMissile(); K.follow('rage'); this.log.push([+f.t.toFixed(2), 'rage']); return; }
    if (this.wild && f.t > this.wild) { this.wild = 0; f.heatTo = 1; }
    if (this.turn && K.act === this.turn.A && K.act.t >= this.turn.at) { const to = this.turn.to; this.turn = null; this.attack(to, true); this.log.push([+f.t.toFixed(2), 'feint']); return; }
    if (this.chain && K.act === this.chain.A && K.act.t >= this.chain.at && off < 0.75) { const to = this.chain.to; this.chain = null; const n = to ?? this.choose(D, f); if (n) { this.attack(n, true); this.log.push([+f.t.toFixed(2), 'chain']); return; } }
    if (K.act) return; this.wait -= dt; const want = f.phase === 1 ? 11 : 10; W.walk = D > want ? RULES.walk[f.phase - 1] : 0;
    this.hug = D < 5.8 ? (this.hug ?? 0) + dt : Math.max(0, (this.hug ?? 0) - dt * 2); if (this.wait < 0.25 && off < 0.75 && this.hug > 1.7 && this.last === 'stomp' && Math.hypot(K.pose.x, K.pose.z) < 30) { this.stamps = 0; this.hug = 0; K.play('back', { rate: this.law.rate[f.phase - 1] }); this.chain = { A: K.act, at: 1.42, to: R() < 0.6 ? 'sweep' : 'smash' }; this.last = 'back'; this.log.push([+f.t.toFixed(2), 'back']); return; }
    if (this.wait > 0) return; if (off > 0.75) { if (this.wait < -2.2 && D < 12) this.attack('stomp'); return; } /* whoever only runs round him is answered with the foot */ const n = this.choose(D, f); if (n) this.attack(n);
  }
  choose(D, f) {
    const pool = []; for (const [n, x, y, w, ph] of LIKES) if (D >= x && D <= y && f.phase >= ph) pool.push([n, w * (n === 'stomp' && this.before === 'stomp' ? 0.25 : 1) * (n === this.last ? 0.12 : n === this.before ? 0.5 : 1) * (this.seen[n] ? 1 : 2.2)]);
    if (!pool.length) return null; let s = R() * pool.reduce((t, p) => t + p[1], 0), pick = pool[0][0]; for (const [n, w] of pool) { s -= w; if (s <= 0) { pick = n; break; } } return pick;
  }
  /** on: straight out of the last one */
  attack(n, on = false) {
    const f = this.f, K = f.king, h = f.hero.pos, W = this.law, rate = W.rate[f.phase - 1] + (f.t < this.wild ? 0.08 : 0); if (on) K.follow(n, { rate }); else K.play(n, { rate }); const A = K.act; this.turn = this.chain = null;
    if (W.late) { if (LATE[n] && R() < W.late) A.hold = { at: LATE[n], left: 0.28 + R() * 0.42 }; else if (n === 'smash' && !on && R() < W.feint) { const D = Math.hypot(h.x - K.pose.x, h.z - K.pose.z); this.turn = { A, at: 1.22, to: D < 7 ? 'stomp' : R() < 0.6 ? 'sweep' : 'grab' }; } if (CHAIN[n] && !this.turn && R() < (f.t < this.wild ? 1 : W.chain)) this.chain = { A, at: CHAIN[n] }; }
    this.before = this.last; this.last = n; this.stamps = n === 'stomp' ? (this.stamps ?? 0) + 1 : 0; this.seen[n] = true; this.log.push([+f.t.toFixed(2), n]); if (n === 'leap') { const dx = h.x - K.pose.x, dz = h.z - K.pose.z, D = Math.hypot(dx, dz), go = Math.max(0, D - 7.5); const y = Math.atan2(dx, dz); let gx = (dx / D) * go + Math.cos(y) * 3.4, gz = (dz / D) * go - Math.sin(y) * 3.4; /* he lands beside you, his slab lands on you */ const r = Math.hypot(K.pose.x + gx, K.pose.z + gz); if (r > 34) { gx = ((K.pose.x + gx) * 34) / r - K.pose.x; gz = ((K.pose.z + gz) * 34) / r - K.pose.z; } K.act.goal = { x: gx, z: gz }; } }
  // ---------------------------------------------------------------- the warrior does what he is told, when his body can
  drive(I, f, dt, face) {
    const h = f.hero, A = h.act, W = this.W; if (f.over || f.held) return; W.move = I.move ?? [0, 0]; W.run = I.sprint ? 2 : I.walk ? 0 : 1; W.guard = !!I.guard;
    for (const n of ['parry', 'roll', 'jump', 'heavy', 'light', 'heal']) if (I[n]) { if (this.buf?.n === 'heal' && /light|heavy/.test(n)) break; this.buf = { n, t: n === 'heal' ? 2.6 : 0.24, yaw: I.yaw }; break; }
    const B = this.buf; if (!B) return; const left = A && !h.ready ? (A.c.next ?? A.c.length) - A.t : 9; if (left > 0.40) B.t -= dt; const m = Math.hypot(...W.move), dir = m > 0.2 ? Math.atan2(W.move[0], W.move[1]) : null, cut = /^cut|heavy/.test(A?.name ?? ''), free = h.ready, late = cut && A.t > A.c.active[1] + 0.02, early = cut && A.t < A.c.active[0] - 0.05, play = (n, yaw, o) => { h.play(n, yaw, o); this.buf = null; };
    if (B.n === 'parry') { if (free || late || early || (A?.name === 'parry' && A.t > 0.18)) { const again = f.t - (this.pressed ?? -9) < 0.5; this.pressed = f.t; play('parry', face); if (again) h.act.window = 0.09; } }
    else if (B.n === 'roll') { if (free || late || early || (A?.name === 'parry' && A.t > 0.10)) play('roll', B.yaw ?? dir ?? face + Math.PI); }
    else if (B.n === 'jump') { if (free || late) play('jump', dir ?? h.yaw, { k: dir === null ? 0.05 : 1 }); }
    else if (B.n === 'heavy') { if (free || late) play('heavy', this.toward(f, dir ?? face)); }
    else if (B.n === 'light') { const next = A?.name === 'cut1' ? 'cut2' : A?.name === 'cut2' ? 'cut3' : 'cut1'; if (free) play(cut && A.name !== 'heavy' && A.t < A.c.length ? next : 'cut1', this.toward(f, dir ?? face)); }
    else if (B.n === 'heal') { if (free && f.heals > 0 && f.hp < 100) { play('heal', h.yaw); } else if (f.heals <= 0 || f.hp >= 100) this.buf = null; }   // nothing to heal: the wish is forgotten, and stands in nobody's way
   
    if (B.t <= 0) this.buf = null;
  }
  /** A cut goes to the nearest part of him that is roughly where one is looking. */
  toward(f, yaw) { const h = f.hero.pos; let best = null, bc = 9; for (const L of f.king.limbs) { b.copy(L.b).sub(L.a); const t = clamp(c.set(h.x, h.y + 1, h.z).sub(L.a).dot(b) / b.lengthSq(), 0, 1); c.copy(L.a).addScaledVector(b, t); if (c.y - h.y > 3.2) continue; const d = Math.hypot(c.x - h.x, c.z - h.z) - L.r, y = Math.atan2(c.x - h.x, c.z - h.z), off = Math.abs(angle(y - yaw)); if (d > 4.5 || off > 1.5) continue; const cost = d + off * 1.2; if (cost < bc) { bc = cost; best = y; } } return best ?? yaw; }
  // ---------------------------------------------------------------- one step
  think(dt, f) {
    this.at += dt; const K = f.king, h = f.hero, P = K.pose, to = a.set(P.x - h.pos.x, 0, P.z - h.pos.z), D = Math.max(to.length(), 0.01); to.divideScalar(D); const tx = to.x, tz = to.z, face = Math.atan2(tx, tz), W = (this.W = {}), M = this.mode, s = this.at; this.D = D; this.face = face;
    P.rig.point('head', 0, 13, 2, this.hlook); this.look.set(h.pos.x, h.pos.y + 1.2, h.pos.z); W.heroLook = this.hlook; W.face = face; W.target = h.pos; W.look = this.look; W.fierce = 0.35;
    if (M === 'menu') { W.target = W.look = null; W.move = [0, 0]; W.calm = 1; W.fierce = 0; }
    else if (M === 'valley') { W.target = W.look = null; W.move = s < 3.0 ? [tx, tz] : [0, 0]; W.run = 0; W.calm = 1; W.fierce = 0; if (s > WAKE) { K.act.rate = 1; this.go('wake'); } }
    else if (M === 'wake') { const t = K.act?.t ?? 0; if (t < 9) W.target = null; W.fierce = 0.2; if (t > 5.0 && t < 6.6) { W.move = [-tx * 0.9, -tz * 0.9]; W.run = 0; } if (t > 10.9) { W.move = D < 15 ? [0, 0] : [tx, tz]; W.run = 1; } }
    else if (M === 'fight') { const I = this.pilot?.intent(f, this, dt) ?? {}; W.fierce = K.act && K.act.t < 2 ? 0.9 : 0.4; this.drive(I, f, dt, face); this.mind(dt, f, D); }
    else if (M === 'kneel') { const I = this.pilot?.intent(f, this, dt) ?? {}; this.drive({ ...I, light: false, heavy: false }, f, dt, face); const t = K.act?.name === 'kneel' ? K.act.t : 0; this.may = t > 1.7 && t < K.act?.c.until && this.near(f) < 5.5; if (this.may && (I.light || I.heavy || I.act)) this.climb(f); }
    else if (M === 'climb') this.climbing(f, W, dt);
    else if (M === 'finish') { W.heroLook = null; W.fierce = 1; }
    else if (M === 'rest' || M === 'won') { W.target = null; W.look = null; W.calm = 1; W.fierce = 0; W.spent = 1 - 0.75 * ss(7, 12, this.at + (M === 'won' ? 12 : 0)); W.glad = ss(3, 9, this.at + (M === 'won' ? 9 : 0)); W.face = face; W.heroLook = this.hlook; const u = this.at + (M === 'won' ? 12 : 0); f.world.growth.bloom.value = ss(6.5, 14, u); f.world.green.value = ss(5.5, 13, u) * 0.95; f.world.growth.flow.value = 1 - ss(2.0, 4.2, u); f.lifeTo = u > 1.5 ? 0 : 0.8; f.heatTo = 0; f.openTo = u > 4.5 ? 0 : 1; if (M === 'rest' && s > 12) this.go('won'); }
    else if (M === 'lost') { W.fierce = 0; W.look = this.look; if (s > 3.4 && !this.told) { this.told = true; this.onMode?.('over'); } }
    return W;
  }
  // ---------------------------------------------------------------- up the sword arm
  /** The way up, as he kneels now: along the flat of the blade, over the fist, the elbow, onto the shoulder. */
  way(K) { const r = K.pose.rig, W = (this.path ??= [V(), V(), V(), V(), V()]), S = K.pose.sword; W[0].set(0, 9.6, 0).applyQuaternion(S.q).add(S.p).y += 0.30; W[1].set(0, 1.6, 0).applyQuaternion(S.q).add(S.p).y += 0.42; W[2].copy(r.joint('handR')).y += 0.85; W[3].copy(r.joint('foreR')).y += 1.12; W[4].copy(r.joint('armR')).y += 1.55; return W; }
  near(f) { const W = this.way(f.king), h = f.hero.pos; b.copy(W[1]).sub(W[0]); const t = clamp(c.copy(h).sub(W[0]).dot(b) / b.lengthSq(), 0, 1); c.copy(W[0]).addScaledVector(b, t); return Math.hypot(c.x - h.x, c.z - h.z); }
  climb(f) { const h = f.hero; this.may = false; f.aloft = true; f.pending = null; this.buf = null; this.leg = 0; if (h.act) h.end(); f.king.act.t = Math.min(f.king.act.t, 3); this.go('climb'); this.earth = f.heightAt; const W = this.way(f.king); b.copy(W[1]).sub(W[0]); this.u0 = clamp(c.copy(h.pos).sub(W[0]).dot(b) / b.lengthSq(), 0, 0.55);
    const real = this.feel(f); h.stand((x, z) => { const P = this.path, g = this.earth(x, z), under = real(x, z); if (under !== null) return Math.max(g, under); let best = 1e9, y = g; for (let i = 0; i < 4; i++) { const p = P[i], q = P[i + 1], dx = q.x - p.x, dz = q.z - p.z, t = clamp(((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - p.x - dx * t, z - p.z - dz * t); if (d < best - 1e-4) { best = d; y = lerp(p.y, q.y, t); } } return best < 0.95 ? Math.max(g, y) : best < 1.6 ? Math.max(g, lerp(y, g, (best - 0.95) / 0.65)) : g; }); }
  climbing(f, W, dt) {
    const h = f.hero, P = this.way(f.king); f.king.act.t = Math.min(f.king.act.t, 6.2); W.look = null; W.heroLook = null; W.fierce = 1; void dt; if (h.act) return;
    if (this.leg === 0) { b.copy(P[0]).lerp(P[1], this.u0 + 0.10); const d = Math.hypot(b.x - h.pos.x, b.z - h.pos.z); W.move = [(b.x - h.pos.x) / d, (b.z - h.pos.z) / d]; W.run = 1; if (d < 0.7) this.leg = 1; return; }
    const T = P[this.leg], d = Math.hypot(T.x - h.pos.x, T.z - h.pos.z); W.move = [(T.x - h.pos.x) / Math.max(d, 0.01), (T.z - h.pos.z) / Math.max(d, 0.01)]; W.run = this.leg < 2 ? 2 : 1; if (d < (this.leg === 4 ? 0.9 : 0.55)) { if (this.leg < 4) this.leg++; else this.strike(f); }
  }
  strike(f) {
    const h = f.hero, K = f.king, p0 = h.pos.clone(), top = (o) => K.pose.rig.point('head', 0.0, HEART[1] + 0.72, HEART[2] + 0.62, o), o = V(), e = V(); top(e); const T = 0.88; f.king.act.t = 6.2;
    h.play('finish', Math.atan2(e.x - p0.x, e.z - p0.z), { path: (t) => { top(e); const u = clamp(t / T, 0, 1); o.lerpVectors(p0, e, u); o.y += Math.sin(Math.PI * u) * 2.3; return o; } }); this.go('finish'); f.slowly(0.55, 0.75);
  }
  /** Called by the fight when the blade goes in. */
  plunge(f) {
    const K = f.king, p = K.pose.rig.point('head', ...HEART, V()); f.hold(0.22); f.slowly(0.30, 1.5); f.eye.shake(1); f.fx.parry(p.clone().setY(p.y + 0.5), UP); f.fx.burst(7, 220, p, 0.5, UP, 11, 1.3, 2.6, 0.075, { drag: 0.9, weight: -0.04 }); f.fx.burst(6, 160, p, 0.3, UP, 17, 1.2, 1.1, 0.05, { drag: 1.0, weight: 0.5 }); f.heat = 2.4; f.heatTo = 0.6; f.lifeTo = 1.6; f.hero.glint = 1; f.stone = 0; f.sound('plunge', p, 1); K.play('rest'); this.plunged = f.t; this.count.time = f.t;
  }
  ground(f) { f.world.growth.wreath(this.count.taken === 0); const h = f.hero, K = f.king, y = K.pose.yaw + 0.42, r = 17.5; h.stand(null); f.aloft = false; h.place(K.pose.x + Math.sin(y) * r, K.pose.z + Math.cos(y) * r, y + Math.PI); h.calm = 1; this.go('rest'); this.f.eye.first = true; this.at = 2.0; }
  /** For the last picture: from which side nothing stands before the eye, now and while it draws back. Reckoned a little at a time while the last blow falls. */
  lookForWay(all = false) {
    const f = this.f, K = f.king, S = this.last9; if (S?.done) return S; const X = K.pose.x, Z = K.pose.z, y0 = K.pose.yaw + 0.42, hx = X + Math.sin(y0) * 17.5, hz = Z + Math.cos(y0) * 17.5, hy = f.heightAt(hx, hz);
    if (!S) { const things = []; for (const o of f.world.columns) if (!o.down && Math.hypot(o.x - hx, o.z - hz) < 26) { const g = f.heightAt(o.x, o.z); things.push(o.x, (g + o.top) / 2, o.z, 1.1, (o.top - g) / 2); } for (const B of f.world.rubble.bodies) if (!B.gone && B.reach > 0.45 && !(B.tag && !B.tag.down) && Math.hypot(B.p.x - hx, B.p.z - hz) < 24) things.push(B.p.x, B.p.y, B.p.z, B.reach, 0); this.last9 = { things, i: 0, cost: 1e9, side: 1, turn: 0 }; }
    const T = this.last9, ways = [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9], q4 = [0, 0.25, 0.5, 0.8], room = [2.4, 1.0, 0.6, 0.3], y1 = Math.atan2(hx - X, hz - Z);
    do { const turn = ways[T.i % 7], side = T.i < 7 ? 1 : -1, y = y1 + turn, ax = Math.sin(y), az = Math.cos(y), cx = az * side, cz = -ax * side; let cost = Math.abs(turn) * 0.6 + (side < 0 ? 0.1 : 0); T.i++;
      for (let u = 3; u < 40 && cost < T.cost; u += 3) { const w = ss(7, 26, u), ex = hx + ax * (4.6 + w * 8) + cx * (1.9 + w * 5), ez = hz + az * (4.6 + w * 8) + cz * (1.9 + w * 5), ey = f.heightAt(ex, ez) + 1.25 + w * 3.6;
        for (let j = 0; j < 4; j++) { const q = q4[j], px = ex + ((X + hx) / 2 - ex) * q, pz = ez + ((Z + hz) / 2 - ez) * q, py = ey + (hy + 2.5 - ey) * q; for (let k = 0; k < T.things.length; k += 5) { const need = T.things[k + 3] + room[j], dx = px - T.things[k]; if (dx > need || dx < -need) continue; const dz = pz - T.things[k + 2]; if (dz > need || dz < -need) continue; const dy = Math.max(0, Math.abs(py - T.things[k + 1]) - T.things[k + 4]), d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d < need) cost += (need - d) * (j ? 0.7 : 2); } } }
      if (cost < T.cost) { T.cost = cost; T.side = side; T.turn = turn; } } while (T.i < 14 && all); if (T.i >= 14) T.done = true; return T;
  }
  /** Where stone really is under his feet on the way up: the top of the blade, the fist and the arm, felt out once as he sets off. */
  feel(f) {
    const W = this.way(f.king), grid = new Map(), S = 0.22, D = f.world.skin.data, r = f.king.pose.rig, arm = new Set(r.names.map((n, i) => [n, i]).filter(([n]) => /R$/.test(n) && !/thigh|shin|foot|toe/.test(n)).map(([, i]) => i)); arm.add(r.id.chest);
    const line = (x, z) => { let bd = 1e9, y = 0; for (let i = 0; i < 4; i++) { const p = W[i], q = W[i + 1], dx = q.x - p.x, dz = q.z - p.z, t = clamp(((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - p.x - dx * t, z - p.z - dz * t); if (d < bd) { bd = d; y = lerp(p.y, q.y, t); } } return [bd, y]; };
    const drop = (x, y, z) => { const [d, ly] = line(x, z); if (d > 1.1 || y > ly + 2.6 || y < ly - 1.7) return; const k = Math.round(x / S) + ',' + Math.round(z / S), was = grid.get(k); if (was === undefined || y > was) grid.set(k, y); };
    { const g = f.world.sword.geometry.attributes.position, m = f.world.sword.matrix; for (let i = 0; i < g.count; i += 2) { b.fromBufferAttribute(g, i).applyMatrix4(m); drop(b.x, b.y, b.z); } }
    const G = f.world.king.geometry.attributes, P = G.position.array, B = G.aBone.array, Q = G.aWeight.array, big = G.aWeight.normalized ? 255 : 1; for (let i = 0; i < G.position.count; i += 2) { if (!arm.has(B[i * 4])) continue; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let X = 0, Y = 0, Z = 0; for (let k = 0; k < 4; k++) { const w = Q[i * 4 + k] / big; if (!w) continue; const o = B[i * 4 + k] * 16; X += w * (D[o] * x + D[o + 4] * y + D[o + 8] * z + D[o + 12]); Y += w * (D[o + 1] * x + D[o + 5] * y + D[o + 9] * z + D[o + 13]); Z += w * (D[o + 2] * x + D[o + 6] * y + D[o + 10] * z + D[o + 14]); } drop(X, Y, Z); }
    return (x, z) => { const i = Math.round(x / S), j = Math.round(z / S); let s = 0, w = 0; for (let p = -2; p <= 2; p++) for (let q = -2; q <= 2; q++) { const y = grid.get(i + p + ',' + (j + q)); if (y === undefined) continue; const e = Math.exp(-(((i + p) * S - x) ** 2 + ((j + q) * S - z) ** 2) / 0.09); s += y * e; w += e; } return w > 0.35 ? s / w + 0.02 : null; };
  }
  // ---------------------------------------------------------------- where the eye is
  film(dt) {
    const f = this.f, E = f.eye, K = f.king, h = f.hero.pos, M = this.mode, t = K.act?.name === 'wake' ? K.act.t : 0, r = K.pose.rig;
    if (M === 'menu') { const s = this.at; this.p.set(h.x + 2.9 + Math.sin(s * 0.11) * 0.35, h.y + 1.30 + Math.sin(s * 0.07) * 0.10, h.z + 5.4 + Math.cos(s * 0.09) * 0.3); this.q.set(-4.9, 4.3, -14); E.shot(dt, this.p, this.q, 46); this.from = { p: this.p.clone(), q: this.q.clone(), fov: 46 }; this.cut = 0; return; }
    if (M === 'valley' || (M === 'wake' && t < 0.75)) { const s = this.at + (M === 'wake' ? WAKE : 0), k = this.from ? ss(0, 2.9, s) : 1; this.p.set(h.x + 0.9 - s * 0.05, h.y + 1.15 + s * 0.02, h.z + 4.6); this.q.set(0.2, 5.2, -14); if (k < 1) { this.p.lerpVectors(this.from.p, this.p, k); this.q.lerpVectors(this.from.q, this.q, k); } E.shot(dt, this.p, this.q, this.from ? lerp(this.from.fov, 50, k) : 50); this.cut = 0; return; }
    if (M === 'wake' && t < 3.35) { const u = (t - 0.75) / 2.6; r.point('head', 0, 13.1, 1.6, this.q); this.p.set(this.q.x + 2.5 - u * 0.5, this.q.y - 0.7 - u * 0.3, this.q.z + 7.2 - u * 1.2); E.shot(dt, this.p, this.q, 38); this.cut = 1; return; }
    if (M === 'wake' && t < 9.9) { const u = (t - 3.35) / 6.5; this.p.set(h.x + 3.3 - u * 0.8, h.y + 0.85, h.z + 5.2 - u * 0.6); const x = lerp((h.x + K.pose.x) / 2, K.pose.x, 0.3), top = f.top(); this.top = this.cut === 1 ? top : lerp(this.top, top, 1 - Math.exp(-dt * 2)); this.q.set(x, Math.max(3.8, this.top * 0.50), K.pose.z); E.shot(dt, this.p, this.q, 52); this.cut = 2; return; }
    if (K.act?.name === 'burst' && K.act.t > 1.75 && K.act.t < 4.0) { const u = (K.act.t - 1.75) / 2.25, y = K.pose.yaw - 0.32; r.point('chest', 0, 10.4, 0, this.q); this.p.set(K.pose.x + Math.sin(y) * (16.5 - u * 2), 0, K.pose.z + Math.cos(y) * (16.5 - u * 2)); this.p.y = f.heightAt(this.p.x, this.p.z) + 1.5; this.q.y = lerp(this.q.y, 9.2, 0.6); E.shot(dt, this.p, this.q, 50); this.cut = 4; return; }
    if (M === 'climb') { // beside and behind him, the arm running away uphill
      const P = this.path ?? this.way(K), y = K.pose.yaw, sx = -Math.cos(y), sz = Math.sin(y); a.copy(P[4]).sub(P[0]).setY(0).normalize(); this.p.set(h.x - a.x * 4.6 + sx * 4.4, h.y + 1.7, h.z - a.z * 4.6 + sz * 4.4); this.p.y = Math.max(this.p.y, f.heightAt(this.p.x, this.p.z) + 0.8); r.point('head', 0, 13.4, 1.4, b); this.q.set(h.x, h.y + 1.3, h.z).lerp(b, 0.36);
      if (this.cut !== 5) { this.cut = 5; this.cp = (this.cp ?? V()).copy(this.p); this.cq = (this.cq ?? V()).copy(this.q); } this.cp.lerp(this.p, 1 - Math.exp(-dt * 5)); this.cq.lerp(this.q, 1 - Math.exp(-dt * 6)); E.shot(dt, this.cp, this.cq, 56); return; }
    if (M === 'finish') { if ((this.odd = !this.odd)) this.lookForWay(); const A = f.hero.act; r.point('head', ...HEART, b); const y = K.pose.yaw - 0.60, late = this.plunged !== undefined; if (this.cut !== 6) { this.cut = 6; this.zoom = 0; } this.zoom += dt; this.p.set(b.x + Math.sin(y) * (8.6 - this.zoom * 0.9), b.y + 1.0 + this.zoom * 0.35, b.z + Math.cos(y) * (8.6 - this.zoom * 0.9)); this.q.copy(b).lerp(a.set(h.x, h.y + 1.0, h.z), late ? 0.55 : 0.6); this.glass = lerp(this.glass ?? 0, late ? 1 : 0, 1 - Math.exp(-dt * 9)); E.shot(dt, this.p, this.q, 44, this.glass > 0.01 ? this.glass : 0); if (late && A && A.t > 1.75) this.ground(f); return; }
    if (M === 'rest' || M === 'won') { const u = this.at + (M === 'won' ? 12 : 0), E1 = this.lookForWay(true), y = Math.atan2(h.x - K.pose.x, h.z - K.pose.z) + E1.turn, away = ss(7, 26, u); a.set(Math.sin(y), 0, Math.cos(y)); const cx = Math.cos(y) * E1.side, cz = -Math.sin(y) * E1.side; this.p.set(h.x + a.x * (4.6 + away * 8) + cx * (1.9 + away * 5), 0, h.z + a.z * (4.6 + away * 8) + cz * (1.9 + away * 5)); this.p.y = f.heightAt(this.p.x, this.p.z) + 1.25 + away * 3.6; if (M === 'rest' && this.at < 2.2) this.rtop = f.top(); this.rtop = lerp(this.rtop ?? 8, Math.max(4.5, f.top()), 1 - Math.exp(-dt * 1.0)); this.q.set(lerp(h.x, K.pose.x, 0.7), lerp(this.rtop * 0.52, 5.2, away), lerp(h.z, K.pose.z, 0.7)); E.shot(dt, this.p, this.q, 50); this.cut = 7; return; }
    if (M === 'lost') { const s = this.at; if (this.cut !== 8) { this.cut = 8; this.ly = Math.atan2(h.x - K.pose.x, h.z - K.pose.z); this.lo = null; } if (s > 0.9 && this.lo === null) { let bc = 1e9; const walls = [...f.solids(), ...E.posts, ...f.boulders()]; for (const o of [0.5, -0.5, 0.95, -0.95, 1.5, -1.5, 2.2, -2.2, 3.0]) { const y0 = this.ly + o, ex = h.x + Math.sin(y0) * 4.6, ez = h.z + Math.cos(y0) * 4.6, ey = f.heightAt(ex, ez) + 0.8; let cost = Math.abs(o) * 0.35; for (const L of walls) { const d = between(ex, ey, ez, h.x, h.y + 0.5, h.z, L) - L.r; if (d < 0.5) cost += (0.5 - d) * 4; } if (cost < bc) { bc = cost; this.lo = o; } } } const y = this.ly + (this.lo ?? 0.5) + s * 0.05; if (s > 0.9) { this.p.set(h.x + Math.sin(y) * (4.0 + s * 0.25), 0, h.z + Math.cos(y) * (4.0 + s * 0.25)); this.p.y = f.heightAt(this.p.x, this.p.z) + 0.55 + s * 0.05; r.point('head', 0, 13, 1.6, b); this.q.set(h.x, h.y + 0.7, h.z).lerp(b, 0.42); const k = 1 - Math.exp(-dt * 2.4); E.p.lerp(this.p, k); E.t.lerp(this.q, k); E.shot(dt, a.copy(E.p), c.copy(E.t), lerp(E.fov, 58, k)); return; } }
    const cutTo3 = this.cut !== 3; if (cutTo3) { const cutTo = this.cut !== undefined && this.cut !== 8; this.cut = 3; if (cutTo) E.first = true; E.side = 1; } r.point('head', 0, 13.2, 1.5, this.o); const at = (this.seenAt ??= h.clone()), far = at.distanceTo(h), quick = (f.held ? 32 : 44) * dt; if (cutTo3 || far > 30 || !(f.held || /flung|dropped/.test(f.hero.act?.name ?? '') || far > 0.5) || far <= quick) at.copy(h); else at.lerp(h, quick / far); this.high = lerp(this.high ?? 15, Math.max(7, f.top()), 1 - Math.exp(-dt * (K.act?.name === 'leap' ? 12 : 4))); E.follow(dt, at, { x: K.pose.x, z: K.pose.z, top: this.high, head: this.o, blow: /smash|leap|combo/.test(K.act?.name ?? '') && K.act.t > 0.9 && K.act.t < (K.act.c.active?.[1] ?? 0) + 0.7 || (K.act?.name === 'reel' && K.act.t < 0.5), quick: K.act?.name === 'leap' && K.act.t > 0.7 && K.act.t < 2.3 }, f.world.columns, f.boulders(), f.held ? f.trunk() : f.solids(), f.striking());
  }
}
