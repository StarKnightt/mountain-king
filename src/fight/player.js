// The person at the desk: keyboard and mouse or a gamepad, turned into what the warrior is asked to do.
const clamp = (x, l, h) => Math.min(h, Math.max(l, x));
const HOLD = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'sprint', ShiftRight: 'sprint', KeyK: 'guard' };
const PRESS = { Space: 'roll', KeyF: 'jump', KeyE: 'heavy', KeyL: 'heavy', KeyJ: 'light', KeyR: 'heal', KeyK: 'parry' };
const PAD = { 0: 'jump', 1: 'roll', 2: 'light', 5: 'light', 3: 'heavy', 7: 'heavy', 4: 'parry', 12: 'heal', 13: 'heal' };
const KEEP = 260;   // ms a press waits for its turn

export class Player {
  constructor() { this.held = new Set(); this.asked = {}; this.dx = this.dy = 0; this.still = 9; this.pad = null; this.was = []; this.stick = [0, 0]; this.used = {}; this.onPad = false; }
  ask(n) { this.asked[n] = performance.now(); this.used[n] = (this.used[n] ?? 0) + 1; }
  take(n) { const t = this.asked[n]; if (t === undefined) return false; delete this.asked[n]; return performance.now() - t < KEEP; }
  /** true when the key means something here */
  key(code, down) { const h = HOLD[code], p = PRESS[code]; if (!h && !p) return false; this.onPad = false; if (down) { if (h) this.held.add(code); if (p) this.ask(p); } else this.held.delete(code); return true; }
  button(b, down) { this.onPad = false; if (b === 2) { if (down) { this.held.add('rmb'); this.ask('parry'); } else this.held.delete('rmb'); } else if (down) this.ask(b === 0 ? 'light' : 'heavy'); }
  mouse(x, y) { this.dx += clamp(x, -160, 160); this.dy += clamp(y, -160, 160); }
  letGo() { this.held.clear(); this.asked = {}; this.dx = this.dy = 0; }
  /** Reads the pad once a frame. Gives the buttons that have just gone down, for the menus. */
  poll() {
    const P = [...(navigator.getGamepads?.() ?? [])].find((p) => p?.connected && p.mapping === 'standard'), out = []; this.pad = P ?? null; if (!P) { this.was = []; return out; }
    P.buttons.forEach((b, i) => { if (b.pressed && !this.was[i]) out.push(i); this.was[i] = b.pressed; }); const y = P.axes[1]; const dir = Math.abs(y) > 0.6 ? Math.sign(y) : 0; if (dir && dir !== this.dir) out.push(dir < 0 ? 'up' : 'down'); this.dir = dir; if (out.length) this.onPad = true; return out;
  }
  pressed(list) { for (const i of list) if (PAD[i]) this.ask(PAD[i]); }
  intent(f, duel, dt) {
    const H = this.held, on = (n) => [...H].some((k) => HOLD[k] === n), I = {}; let x = (on('right') ? 1 : 0) - (on('left') ? 1 : 0), y = (on('up') ? 1 : 0) - (on('down') ? 1 : 0), sprint = on('sprint'), guard = on('guard') || H.has('rmb'), lx = this.dx * 0.0023, ly = this.dy * 0.0019; this.dx = this.dy = 0;
    const P = this.pad; if (P) { const dead = (a, b) => { const m = Math.hypot(a, b); return m < 0.16 ? [0, 0] : [(a / m) * Math.min(1, (m - 0.16) / 0.78), (b / m) * Math.min(1, (m - 0.16) / 0.78)]; }, [px, py] = dead(P.axes[0], P.axes[1]), [qx, qy] = dead(P.axes[2] ?? 0, P.axes[3] ?? 0); x += px; y -= py; lx += qx * dt * 2.6; ly += qy * dt * 1.8; if (P.buttons[6]?.value > 0.4 || P.buttons[10]?.pressed) sprint = true; if (P.buttons[4]?.pressed) guard = true; }
    const E = f.eye, m = f.camera.matrixWorld.elements, l = Math.hypot(m[8], m[10]) || 1, fx = -m[8] / l, fz = -m[10] / l, n = Math.hypot(x, y), k = n > 1 ? 1 / n : 1;
    I.move = n > 0.05 ? [(fx * y - fz * x) * k, (fz * y + fx * x) * k] : [0, 0]; I.sprint = sprint && n > 0.3; I.walk = n > 0.05 && n < 0.5; I.guard = guard;
    // the eye may be turned, and finds its own way back once the hand rests
    if (Math.abs(lx) + Math.abs(ly) > 1e-4) this.still = 0; else this.still += dt; E.turn = clamp(E.turn - lx, -1.5, 1.5); E.rise = clamp(E.rise - ly, -0.42, 0.55); if (this.still > 1.1) { const q = Math.exp(-dt * 1.7); E.turn *= q; E.rise *= q; }
    for (const a of ['parry', 'roll', 'jump', 'heavy', 'light', 'heal']) if (this.take(a)) I[a] = true; return I;
  }
}
