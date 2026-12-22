// A short piece of the fight played by itself: he wakes, stands, strikes; the warrior rolls aside, cuts three times, he staggers;
// he sweeps, and the blow is turned. Everything in it goes through the same rules as the real fight.
import * as THREE from 'three/webgpu';
import { angle } from '../hero/hero.js';
const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), lerp = (x, y, t) => x + (y - x) * t, clamp = (x, l, h) => Math.min(h, Math.max(l, x)), ss = (l, h, x) => { const t = clamp((x - l) / (h - l), 0, 1); return t * t * (3 - 2 * t); };
export const WAKE = 4.2;                        // when he begins to stir

export class Check {
  constructor(fight) { this.f = fight; this.stage = 'valley'; this.n = 0; this.log = []; this.look = V(); this.hlook = V(); this.at = 0; this.p = V(); this.q = V(); fight.brain = this; this.o = V(); }
  go(stage) { this.stage = stage; this.at = 0; this.n = 0; this.log.push([+this.f.t.toFixed(2), stage]); }
  struck() { this.n++; this.log.push([+this.f.t.toFixed(2), 'hit ' + this.n]); if (this.n === 3) { this.f.king.play('stagger'); this.go('stagger'); } }
  parried() { this.log.push([+this.f.t.toFixed(2), 'parried']); this.go('reel'); }
  hurt(n) { this.log.push([+this.f.t.toFixed(2), 'HURT ' + n]); }
  done(n) { if (n === 'sweep') this.log.push('closest ' + this.f.closest?.toFixed(2)); this.log.push([+this.f.t.toFixed(2), 'done ' + n]); if (n === 'wake') this.go('meet'); else if (n === 'stagger') this.go('again'); else if (n === 'smash' && this.stage !== 'stagger') this.go('meet'); else if (n === 'reel') this.go('end'); }
  think(dt, f) {
    this.at += dt; const K = f.king, h = f.hero, P = K.pose, to = a.set(P.x - h.pos.x, 0, P.z - h.pos.z), D = to.length(); to.divideScalar(D); const face = Math.atan2(to.x, to.z), W = {};
    K.pose.rig.point('head', 0, 13, 2, this.hlook); this.look.set(h.pos.x, h.pos.y + 1.2, h.pos.z); W.heroLook = this.hlook; W.face = face; W.target = h.pos; W.look = this.look;
    const S = this.stage, s = this.at;
    if (S === 'valley') { W.target = null; W.look = null; W.move = s < 3.0 ? [to.x, to.z] : [0, 0]; W.run = 0; if (s > WAKE) { K.act.rate = 1; this.go('wake'); } }
    else if (S === 'wake') { const t = K.act?.t ?? 0; if (t < 9) W.target = null; if (t > 5.0 && t < 6.6) { W.move = [-to.x * 0.9, -to.z * 0.9]; W.run = 0; } if (t > 10.9) { W.move = [to.x, to.z]; W.run = 1; if (D < 15) W.move = [0, 0]; } }
    else if (S === 'meet') { W.walk = D > 13 ? 2.6 : 0; if (D > 12.2) { W.move = [to.x, to.z]; W.run = 1; } if (D < 13.4 && s > 0.35) { K.play('smash'); this.go('smash'); } }
    else if (S === 'smash') {
      const t = K.act?.name === 'smash' ? K.act.t : 9; if (t < 1.5) { const side = [to.z, -to.x]; W.move = [side[0] * 0.55, side[1] * 0.55]; W.run = 0; }
      if (t > 1.50 && !this.rolled) { this.rolled = true; h.play('roll', face - 1.02); }
      // in past the buried blade, to the leg in front
      if (this.rolled && !h.busy && t > 1.9) { const F = K.feet.R.p; let dx = F.x + 0.0 - h.pos.x, dz = F.z - h.pos.z; const l = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz); if (l > 2.55 && !this.combo) { W.move = [dx / l, dz / l]; W.run = 2; } else { this.combo ??= 0; if (this.combo < 3) { h.play(['cut1', 'cut2', 'cut3'][this.combo++], yaw); } } W.heroLook = null; }
    }
    else if (S === 'stagger') { if (!h.act && s > 0.9 && D < 10.5) { W.move = [-to.x, -to.z]; W.run = 1; } }
    else if (S === 'again') { this.combo = undefined; if (D < 11.2) { W.move = [-to.x, -to.z]; W.run = 0; } if (D > 11.8) { W.move = [to.x, to.z]; W.run = 0; } if (s > 0.5 && D > 10.6) { K.play('sweep'); this.go('sweep'); } }
    else if (S === 'sweep') { const t = K.act?.t ?? 9; if (t < 1.35 && D > 11.6) { W.move = [to.x * 0.7, to.z * 0.7]; W.run = 0; } if (t > 1.585 && !this.up) { this.up = true; h.play('parry', face); } }
    return W;
  }
  /** Where the eye is. */
  film(dt) {
    const f = this.f, E = f.eye, K = f.king, h = f.hero.pos, H = K.pose.rig.joint('head'), S = this.stage, t = K.act?.name === 'wake' ? K.act.t : 0;
    if (S === 'valley' || (S === 'wake' && t < 0.75)) { const s = f.t; this.p.set(h.x + 0.9 - s * 0.05, h.y + 1.15 + s * 0.02, h.z + 4.6); this.q.set(0.2, 5.2, -14); E.shot(dt, this.p, this.q, 50); this.cut = 0; return; }
    if (S === 'wake' && t < 3.35) { const u = (t - 0.75) / 2.6; K.pose.rig.point('head', 0, 13.1, 1.6, this.q); this.p.set(this.q.x + 2.5 - u * 0.5, this.q.y - 0.7 - u * 0.3, this.q.z + 7.2 - u * 1.2); E.shot(dt, this.p, this.q, 38); this.cut = 1; return; }
    if (S === 'wake' && t < 9.9) { const u = (t - 3.35) / 6.5; this.p.set(h.x + 3.3 - u * 0.8, h.y + 0.85, h.z + 5.2 - u * 0.6); this.o.set(lerp(P0(h.x, K.pose.x), K.pose.x, 0.3), 0, K.pose.z); const top = f.top(); this.top = this.cut === 1 ? top : lerp(this.top, top, 1 - Math.exp(-dt * 2)); this.q.set(this.o.x, Math.max(3.8, this.top * 0.50), this.o.z); E.shot(dt, this.p, this.q, 52); this.cut = 2; return; }
    if (this.cut !== 3) { this.cut = 3; E.first = true; E.side = 1; } this.high = lerp(this.high ?? 15, Math.max(8, f.top()), 1 - Math.exp(-dt * 1.5)); E.follow(dt, h, { x: K.pose.x, z: K.pose.z, top: this.high }, f.world.columns, null, f.solids()); void b; void c; void ss; void angle;
  }
}
const P0 = (x, y) => (x + y) / 2;
