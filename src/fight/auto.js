// Plays the warrior by itself: for the film, for the menu behind nothing, and to find out how hard the mountain is.
// skill 1 plays like somebody who has done it for years; 0.4 like a first evening.
import { R } from '../core/chance.js';
const clamp = (x, l, h) => Math.min(h, Math.max(l, x));
const gauss = () => { let s = 0; for (let i = 0; i < 6; i++) s += R(); return (s - 3) / 0.707; };
/** When, in the clip's own time, the blow arrives at somebody standing where one usually stands. */
export const ARRIVES = { smash: [1.79], sweep: [1.72], combo: [1.21, 2.06], leap: [1.97], grab: [1.44] };

export class Auto {
  constructor({ skill = 1, bold = null } = {}) { this.skill = skill; this.bold = bold ?? 0.45 + 0.5 * skill; this.jitter = 0.012 + (1 - skill) * 0.105; this.miss = (1 - skill) * 0.34; this.plan = null; this.side = 1; this.t = 0; }
  /** What to do about the blow that has just begun. */
  decide(A) {
    const n = A.name, S = this.skill, r = R(), P = { A, todo: [], wave: null }; for (const at of ARRIVES[n] ?? []) { let what = n === 'grab' ? 'roll' : n === 'leap' ? (r < 0.4 * S ? 'parry' : 'roll') : R() < 0.30 + 0.55 * S ? 'parry' : 'roll'; if (R() < this.miss) what = R() < 0.5 ? 'late' : 'none'; P.todo.push({ at, what, err: gauss() * this.jitter + (what === 'late' ? 0.16 : 0) }); } if (A.hold) P.fooled = R() > S * 1.04; return P;
  }
  intent(f, duel, dt) {
    this.t += dt; this.tick = (this.tick ?? 1) + (f.real ?? dt) * 60 + 1e-9; if (this.tick >= 1) { this.tick %= 1; this.r1 = this.r2 = null; }   // it makes up its mind sixty times a second, however many pictures there are
    const I = { move: [0, 0] }, K = f.king, h = f.hero, A = K.act, D = duel.D, to = [Math.sin(duel.face), Math.cos(duel.face)], side = [to[1] * this.side, -to[0] * this.side];
    if (duel.mode === 'kneel') { const P = duel.way(K), x = P[0].x * 0.8 + P[1].x * 0.2 - h.pos.x, z = P[0].z * 0.8 + P[1].z * 0.2 - h.pos.z, d = Math.hypot(x, z); if (d > 1.2 && !duel.may) { I.move = [x / d, z / d]; } if (duel.may && K.act.t > 2.3) I.light = true; return I; }
    if (A && this.plan?.A !== A) { this.plan = this.decide(A); if (R() < 0.4) this.side *= -1; } if (!A) this.plan = null; const P = this.plan, rate = A?.rate ?? 1; let danger = false;
    if (P) for (const T of P.todo) { if (T.done) continue; const left = (T.at - A.t) / rate + T.err + (A.hold?.left > 0 && T.at > A.hold.at && !P.fooled ? A.hold.left : 0); if (left < 0.85) danger = true; const lead = T.what === 'roll' ? 0.17 : 0.11; if (left <= lead) { T.done = true; if (T.what === 'parry' || T.what === 'late') I.parry = true; else if (T.what === 'roll') { I.roll = true; I.yaw = A.name === 'sweep' || (A.name === 'combo' && T.at > 2) ? duel.face + 0.3 * this.side : duel.face + 1.35 * this.side; } } }
    // rings and rocks
    if (A?.name === 'stomp' && P && !P.ring) { const foot = K.feet.R.p, near = Math.hypot(h.pos.x - foot.x, h.pos.z - foot.z), due = (1.46 - A.t) / rate + Math.max(0, near - 1.2) / 13; P.e ??= gauss() * this.jitter; if (due < 0.36 + P.e) { P.ring = true; if (R() > this.miss) I.jump = true; } }
    for (const w of f.waves) if (!w.hit && !w.done && !(P?.ring)) { const gap = (Math.hypot(h.pos.x - w.x, h.pos.z - w.z) - w.r) / w.speed; if (gap < 0.75 && gap > 0) danger = true; if (gap < 0.36 + (w.e ??= gauss() * this.jitter) && gap > 0) { w.done = true; if (R() > this.miss) I.jump = true; } }
    const M = f.missile; if (M?.state === 'air' && !M.seen) { danger = true; const left = M.T - M.t; if (left < 0.15 + (M.e ??= gauss() * this.jitter)) { M.seen = true; if (R() > this.miss) { if (R() < 0.35 * this.skill) I.parry = true; else { I.roll = true; I.yaw = duel.face + 1.5 * this.side; } } } }
    if (I.parry || I.roll || I.jump) return I;
    if (A?.name === 'stomp' && A.t < 1.46 && D < 6) { I.move = [-to[0], -to[1]]; I.sprint = true; return I; }
    const open = /reel|stagger/.test(A?.name ?? ''), last = ARRIVES[A?.name]?.at(-1), after = A && last && A.t > last + 0.12 && A.t < A.c.length - 0.55, busy = open ? A.t < A.c.length - 0.9 : after;
    if (!danger && f.hp < 52 && f.heals > 0 && (D > 9 || busy) && h.ready) { I.heal = true; return I; }
    if ((busy || (!A && duel.wait > 0.75 && (this.r1 ??= R()) < 0.9)) && !danger && f.sinceHurt > 0.7 && this.greedy(busy, open)) { // in, to the nearer leg
      let F = null, bd = 99; for (const g of ['L', 'R']) { const p = K.feet[g].p, d = Math.hypot(p.x - h.pos.x, p.z - h.pos.z); if (d < bd) { bd = d; F = p; } } const x = (F.x - h.pos.x) / bd, z = (F.z - h.pos.z) / bd; if (bd > 2.45) { I.move = [x, z]; I.sprint = bd > 4; } else if (h.ready || (h.act && h.act.t > (h.act.c.active?.[1] ?? 0) - 0.12)) { if (open && !this.heavied && this.skill > 0.6 && A.t < 1.9) { I.heavy = true; this.heavied = true; } else I.light = true; I.yaw = Math.atan2(x, z); } return I;
    }
    if (!open) this.heavied = false; const keep = 9.8; if (danger) { if (D > 12) I.move = [to[0] * 0.8, to[1] * 0.8]; return I; }
    if (D < keep - 1.8) { I.move = [-to[0] * 0.85 + side[0] * 0.5, -to[1] * 0.85 + side[1] * 0.5]; } else if (D > keep + 1.8) { I.move = to; I.sprint = D > 17; } else if (!A) { I.move = side; I.walk = true; } else { I.move = [side[0] * 0.8, side[1] * 0.8]; I.walk = true; }
    return I;
  }
  greedy(busy, open) { return open || (busy ? true : (this.r2 ??= R()) < this.bold); }
}
void clamp;
