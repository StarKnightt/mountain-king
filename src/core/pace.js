// Finds the speed of the machine it runs on. First a short sum on the graphics card says how strong it is and which world to
// build; then, all through the fight, the picture gives way step by step before the frame rate does, and comes back slowly.
/** Each step adds to those above it. What the eye notices least goes first. */
export const STEPS = [
  {}, { res: 0.87 }, { res: 0.75 }, { res: 0.65 }, { res: 0.55 },     // the size of the picture, sharpened again afterwards
  { shadow: 1 }, { shadow: 2 },                                        // how fine and how far shadows are
  { grass: 0.6 }, { grass: 0.34 },                                     // blades and flowers
  { dust: 0.6 }, { dust: 0.35 },                                       // dust, chips and loose stones
  { trees: 1 }, { trees: 2 },                                          // the woods on the far slopes
  { extra: 0 },                                                        // the glow round bright things, the mirror in the river
];
const ALL = { res: 1, shadow: 0, grass: 1, dust: 1, trees: 0, extra: 1 };
const LEAN = { shadow: 2, dust: 0.35, trees: 2, extra: 0 };
export const at = (n) => Object.assign({}, ALL, ...STEPS.slice(0, n + 1));

const SUM = `@group(0) @binding(0) var<storage, read_write> o: array<f32>;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id: vec3u) { var v = vec4f(f32(id.x) * 0.001, 0.3, 0.7, 1.1); for (var i = 0; i < 220; i++) { v = fract(v.yzwx * 1.37 + v * vec4f(0.71, 1.13, 0.37, 0.91) + 0.1) + sqrt(abs(v)) * 0.01; } o[id.x & 1023u] = v.x + v.y; }`;
/** Milliseconds this card needs for a fixed sum. An RTX 4060 takes seven to nine, the small chip inside a Ryzen 7600X ninety-six. */
export async function strength(device) {
  const buf = device.createBuffer({ size: 4096, usage: 128 }), pipe = await device.createComputePipelineAsync({ layout: 'auto', compute: { module: device.createShaderModule({ code: SUM }), entryPoint: 'main' } }), bind = device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: buf } }] });
  const go = async (n) => { const e = device.createCommandEncoder(), p = e.beginComputePass(); p.setPipeline(pipe); p.setBindGroup(0, bind); if (n) p.dispatchWorkgroups(n); p.end(); const t = performance.now(); device.queue.submit([e.finish()]); await device.queue.onSubmittedWorkDone(); return performance.now() - t; };
  let best = 1e9, idle = 1e9, same = 0; const t0 = performance.now(); for (let i = 0; i < 60 && (i < 4 || (performance.now() - t0 < 700 && same < 12)); i++) { const x = await go(60000); same = x < best * 0.97 ? 0 : same + 1; best = Math.min(best, x); if (i < 8) idle = Math.min(idle, await go(0)); }   // a card at rest needs a moment to wake, and another program may hold it for a while
  buf.destroy(); return Math.max(0.05, best - idle);
}

export class Pace {
  /** apply(state, step) changes the picture. slow: ms a frame may take. on: does it watch at all */
  constructor({ apply, slow, on = true, step = 0, say = () => {} }) { Object.assign(this, { apply, slow, on, say }); this.step = -1; this.top = 0; this.over = this.easy = 0; this.short = 0; this.rest = 0; this.fell = 0; this.card = 0; this.waits = 14; this.lean = false; this.set(step); }
  set(n) { n = Math.max(0, Math.min(STEPS.length - 1, n)); if (n === this.step) return; this.step = n; this.apply(this.lean ? { ...at(n), ...LEAN } : at(n), n); this.over = this.easy = 0; this.rest = 0.7; }
  /** For a slow processor: what costs it time goes, the sharpness and the grass stay. */
  spare() { this.lean = true; const n = this.step; this.step = -1; this.set(n); this.say('spares the processor at', n, (this.cpu ?? 0)); }
  /** Is it the thinking that takes the time, and not the drawing? */
  thinks(cpu = this.cpu ?? 0, card = this.card) { return cpu > this.slow * 0.9 || (cpu > this.slow * 0.75 && card > 0 && card < this.slow * 0.7); }
  /** Something else held the page up: a hidden tab, a new size, a change of scene. Not the picture's fault. */
  forgive(s = 0.6) { this.rest = Math.max(this.rest, s); this.over = 0; }
  /** ms: what the card needed for one frame, asked now and then */
  heard(ms) { this.card = this.card ? this.card + (ms - this.card) * 0.25 : ms; }
  /** Once a frame while the fight runs. ms since the last one, cpu: ms of it spent thinking */
  frame(ms, cpu = 0) {
    if (!this.on) return; if (this.rest > 0) { this.rest -= ms / 1000; return; } if (ms > 400) return this.forgive();
    this.short = this.short ? Math.min(this.short * 1.0004, Math.max(ms, 4)) : ms; this.cpu = (this.cpu ?? cpu) + (cpu - (this.cpu ?? cpu)) * 0.05;
    // the card is idle and the processor is what holds the frame up: a poorer picture would not make it faster
    if (this.thinks()) { if (this.lean) { this.over = 0; return; } this.over += Math.min(ms, 80); if (this.over > 500) this.spare(); return; }
    // too slow for half a second: down. one long frame alone is not slowness
    if (ms > this.slow) { this.over += Math.min(ms, 80); this.easy = 0; } else { this.over = Math.max(0, this.over - ms * 1.5); this.easy += ms / 1000; }
    if (this.over > 500 && this.step < STEPS.length - 1) { const back = this.fell && performance.now() - this.fell < 90000 && this.step === this.last; if (back) { this.top = this.step + 1; } const far = ms > this.slow * 1.7 ? 2 : 1; this.set(this.step + far); this.say('down', this.step, ms); return; }
    // fast for a long time, and the card has time to spare: up by one. where it failed before it does not go again
    if (this.easy > this.waits && this.step > this.top && this.card > 0 && this.card < this.slow * 0.52 && this.cpu < this.slow * 0.6) { this.set(this.step - 1); this.fell = performance.now(); this.last = this.step; this.waits = Math.min(60, this.waits * 1.5); this.say('up', this.step, this.card); }
  }
}
