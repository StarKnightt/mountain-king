// The warning of the warrior's own strength: under a third it glows and beats like a heart, near the end faster and brighter.
// It comes and goes softly, never more than twice a second, and calms down as soon as he has healed.
const clamp = (x, l = 0, h = 1) => Math.min(h, Math.max(l, x));
export const LOW = 0.35, LAST = 0.15;
export class Pulse {
  constructor({ calm = false } = {}) { this.calm = calm; this.quiet(); }   // calm: for those who asked for less movement: it glows and does not beat
  quiet() { this.k = this.near = this.ph = this.beat = 0; }
  /** share 0..1 of his strength. Gives { k: how much of a warning, near: how close to the end, beat: 0..1, thump: a beat begins now } */
  step(dt, share, on = true) {
    const low = on && share > 0 && share < LOW, last = low && share < LAST, to = (x, y, up, down) => x + (y - x) * (1 - Math.exp(-dt * (y > x ? up : down)));
    this.k = to(this.k, low ? 1 : 0, 3, 9); this.near = to(this.near, last ? 1 : 0, 3, 9); if (this.k < 0.004) this.k = 0; if (this.near < 0.004) this.near = 0;
    let thump = false; if (this.k) { this.ph += dt * (1.05 + 0.55 * this.near); if (this.ph >= 1) { this.ph %= 1; thump = low; } } else this.ph = 0.9;
    const b = 0.5 - 0.5 * Math.cos(2 * Math.PI * clamp(this.ph < 0.3 ? this.ph / 0.6 : 0.5 + (this.ph - 0.3) / 1.4)); this.beat = this.calm ? 0.6 : b; return Object.assign((this.out ??= {}), { k: this.k, near: this.near, beat: this.beat, thump });
  }
}
