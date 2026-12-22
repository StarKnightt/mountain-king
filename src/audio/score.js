// Writes down everything the fight would sound like, frame by frame, and plays it back into a file. The film is drawn far slower
// than it runs, so its sound cannot be recorded live.
import { Sound } from './sound.js';
import { mood, placed } from './ears.js';

export class Score {
  constructor(camera) { this.camera = camera; this.frames = []; this.now = null; }
  /** Something happened at p (same call as Ears.hear). */
  hear(name, p, v) { const own = /^hero|^hit|^parry|^guard|^hurt|^fallen|^dodge|^over|^grab/.test(name), W = placed(this.camera, p); (this.now ??= []).push({ name, v: typeof v === 'number' ? v : 1, pan: W.pan, k: own ? 1 : 0.25 + 1.05 * W.near }); }
  /** After every step. at: seconds from the start of the recording; t: the world's own clock */
  frame(fight, duel, t, at) { this.frames.push({ at, ...mood(fight, duel, this.camera, t), cues: this.now }); this.now = null; }
  async render({ rate = 48000, fadeOut = 0 } = {}) {
    const long = this.frames.at(-1).at + 1 / 60, ctx = new OfflineAudioContext(2, Math.ceil(long * rate), rate), out = ctx.createGain(), s = new Sound(ctx, out); out.connect(ctx.destination); if (fadeOut) { out.gain.setValueAtTime(1, long - fadeOut); out.gain.linearRampToValueAtTime(0, long); }
    // handed over half a second at a time: with a whole fight in the graph at once it would take for ever
    let i = 0; const feed = (until) => { while (i < this.frames.length && this.frames[i].at < until) { const f = this.frames[i++], at = f.at + 0.004; for (const c of f.cues ?? []) { s.cue(c.name, at, c.v, c.pan, c.k); if (c.name === 'plunge') s.amen(at); } s.set(f.S, at); s.play(f.music, at, at + 0.25); } };
    feed(0.6); for (let t = 0.5; t < long - 0.1; t += 0.5) ctx.suspend(t).then(() => { feed(t + 0.6); ctx.resume(); });
    return wav(await ctx.startRendering());
  }
}
/** 16-bit stereo */
function wav(b) {
  const n = b.length, L = b.getChannelData(0), Rr = b.getChannelData(1), v = new DataView(new ArrayBuffer(44 + n * 4)), text = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  text(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); text(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, b.sampleRate, true); v.setUint32(28, b.sampleRate * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); text(36, 'data'); v.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, Rr[i])) * 32767, true); } return v.buffer;
}
