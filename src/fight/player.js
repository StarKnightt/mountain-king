// The person at the desk: keyboard and mouse or a gamepad, turned into what the warrior is asked to do.
const clamp = (x, l, h) => Math.min(h, Math.max(l, x));
const HOLD = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'sprint', ShiftRight: 'sprint', KeyK: 'guard' };
const PRESS = { Space: 'roll', KeyF: 'jump', KeyE: 'heavy', KeyL: 'heavy', KeyJ: 'light', KeyR: 'heal', KeyK: 'parry' };
const PAD = { 0: 'jump', 1: 'roll', 2: 'light', 5: 'light', 3: 'heavy', 7: 'heavy', 4: 'parry', 12: 'heal', 13: 'heal' };
const KEEP = 0.26;   // seconds a press waits for its turn

export class Player {
  constructor() { this.held = new Set(); this.asked = {}; this.dx = this.dy = 0; this.still = 9; this.pad = null; this.was = []; this.stick = [0, 0]; this.used = {}; this.onPad = false; this.clock = 0; this.queue = []; this.mx = this.my = 0; this.axes = null; this.note = null; }
  ask(n) { this.asked[n] = this.clock; this.used[n] = (this.used[n] ?? 0) + 1; }
  take(n) { const t = this.asked[n]; if (t === undefined) return false; delete this.asked[n]; return this.clock - t < KEEP; }
  /** true when the key means something here */
  key(code, down) { if (!HOLD[code] && !PRESS[code]) return false; this.onPad = false; this.queue.push(['k', code, down ? 1 : 0]); return true; }
  button(b, down) { this.onPad = false; this.queue.push(['b', b, down ? 1 : 0]); }
  /** Browsers now and then report one wild leap of a locked mouse in the middle of a slow movement. That one is dropped. */
  mouse(x, y) { const n = Math.hypot(x, y); if (n > 160 && (this.fast ?? 0) < 30) { this.fast = n > 600 ? 0 : 31; return; } this.fast = n; this.mx += clamp(x, -400, 400); this.my += clamp(y, -400, 400); }
  /** A key that was already down when the fight took the hands back. */
  hold(code) { if (HOLD[code] || code === 'rmb') this.queue.push(['h', code]); }
  letGo() { this.queue.push(['x']); this.mx = this.my = 0; }
  /** What has come in since the last step takes hold now, in the order it came. */
  step(h) {
    this.clock += h; if (this.mx || this.my) { this.queue.push(['m', this.mx, this.my]); this.mx = this.my = 0; } if (!this.queue.length) return; this.note?.(this.queue); for (const e of this.queue) this.take1(e); this.queue = [];
  }
  take1([w, a, b]) {
    if (w === 'k') { if (b) { if (HOLD[a]) this.held.add(a); if (PRESS[a]) this.ask(PRESS[a]); } else this.held.delete(a); }
    else if (w === 'b') { if (a === 2) { if (b) { this.held.add('rmb'); this.ask('parry'); } else this.held.delete('rmb'); } else if (b) this.ask(a === 0 ? 'light' : 'heavy'); }
    else if (w === 'm') { this.dx += a; this.dy += b; } else if (w === 'h') this.held.add(a); else if (w === 'a') this.ask(a); else if (w === 'p') this.axes = a; else if (w === 'x') { this.held.clear(); this.asked = {}; this.dx = this.dy = 0; }
  }
  /** Reads the pad once a frame. Gives the buttons that have just gone down, for the menus. */
  poll() {
    const P = [...(navigator.getGamepads?.() ?? [])].find((p) => p?.connected && p.mapping === 'standard'), out = []; this.pad = P ?? null; if (!P) { this.was = []; if (this.sent) { this.sent = null; this.queue.push(['p', null]); } return out; }
    const r = (x) => Math.round((x ?? 0) * 500) / 500, st = [r(P.axes[0]), r(P.axes[1]), r(P.axes[2]), r(P.axes[3]), P.buttons[6]?.value > 0.4 || P.buttons[10]?.pressed ? 1 : 0, P.buttons[4]?.pressed ? 1 : 0]; if (st.join() !== this.sent) { this.sent = st.join(); this.queue.push(['p', st]); }
    P.buttons.forEach((b, i) => { if (b.pressed && !this.was[i]) out.push(i); this.was[i] = b.pressed; }); const y = P.axes[1]; const dir = Math.abs(y) > 0.6 ? Math.sign(y) : 0; if (dir && dir !== this.dir) out.push(dir < 0 ? 'up' : 'down'); this.dir = dir; if (out.length) this.onPad = true; return out;
  }
  pressed(list) { for (const i of list) if (PAD[i]) this.queue.push(['a', PAD[i]]); }
  intent(f, duel, dt) {
    const H = this.held, on = (n) => [...H].some((k) => HOLD[k] === n), I = {}; let x = (on('right') ? 1 : 0) - (on('left') ? 1 : 0), y = (on('up') ? 1 : 0) - (on('down') ? 1 : 0), sprint = on('sprint'), guard = on('guard') || H.has('rmb'), lx = this.dx * 0.0023, ly = this.dy * 0.0019; this.dx = this.dy = 0;
    const P = this.axes; if (P) { const dead = (a, b) => { const m = Math.hypot(a, b); return m < 0.16 ? [0, 0] : [(a / m) * Math.min(1, (m - 0.16) / 0.78), (b / m) * Math.min(1, (m - 0.16) / 0.78)]; }, [px, py] = dead(P[0], P[1]), [qx, qy] = dead(P[2], P[3]); x += px; y -= py; lx += qx * dt * 2.6; ly += qy * dt * 1.8; if (P[4]) sprint = true; if (P[5]) guard = true; }
    const E = f.eye, m = f.camera.matrixWorld.elements, l = Math.hypot(m[8], m[10]) || 1, fx = -m[8] / l, fz = -m[10] / l, n = Math.hypot(x, y), k = n > 1 ? 1 / n : 1;
    I.move = n > 0.05 ? [(fx * y - fz * x) * k, (fz * y + fx * x) * k] : [0, 0]; I.sprint = sprint && n > 0.3; I.walk = n > 0.05 && n < 0.5; I.guard = guard;
    // the eye may be turned, and finds its own way back once the hand rests
    if (Math.abs(lx) + Math.abs(ly) > 1e-4) this.still = 0; else this.still += dt; E.turn = clamp(E.turn - lx, -1.5, 1.5); E.rise = clamp(E.rise - ly, -0.42, 0.55); if (this.still > 1.1) { const q = Math.exp(-dt * 1.7); E.turn *= q; E.rise *= q; }
    for (const a of ['parry', 'roll', 'jump', 'heavy', 'light', 'heal']) if (this.take(a)) I[a] = true; return I;
  }
}
