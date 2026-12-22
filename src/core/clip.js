// Movement written as key poses. Between keys every number follows a smooth curve that never overshoots: it rests at its
// extremes and runs straight through the keys on the way. Channels may lead or lag, so a blow starts in the hips.

export class Clip {
  /** keys: [[time, { channel: value }], ...], values stay until changed. base: value of every channel at rest. */
  constructor({ keys, base, lead = {}, events = [], loop = false }) {
    this.length = keys[keys.length - 1][0];
    this.names = Object.keys(base); this.base = base; this.lead = lead; this.loop = loop;
    this.events = [...events].sort((a, b) => a[0] - b[0]);
    this.tracks = {};
    for (const n of this.names) {
      const t = [], v = [];
      for (const [time, k] of keys) if (n in k) { t.push(time); v.push(k[n]); }
      if (!t.length) continue;
      if (t[0] > 0) { t.unshift(0); v.unshift(base[n]); }
      const m = new Array(t.length).fill(0);
      for (let i = 1; i < t.length - 1; i++) {
        const a = (v[i] - v[i - 1]) / (t[i] - t[i - 1]), b = (v[i + 1] - v[i]) / (t[i + 1] - t[i]);
        if (a * b > 0) { const w1 = 2 * (t[i + 1] - t[i]) + (t[i] - t[i - 1]), w2 = (t[i + 1] - t[i]) + 2 * (t[i] - t[i - 1]); m[i] = (w1 + w2) / (w1 / a + w2 / b); }
      }
      this.tracks[n] = { t, v, m };
    }
  }
  sample(time, out) {
    for (const n of this.names) {
      const k = this.tracks[n];
      if (!k) { out[n] = this.base[n]; continue; }
      const { t, v, m } = k, x = Math.min(this.length, Math.max(0, time + (this.lead[n] ?? 0)));
      let i = t.length - 2;
      if (x >= t[t.length - 1]) { out[n] = v[v.length - 1]; continue; }
      if (x <= t[0]) { out[n] = v[0]; continue; }
      while (x < t[i]) i--;
      const h = t[i + 1] - t[i], s = (x - t[i]) / h, s2 = s * s, s3 = s2 * s;
      out[n] = v[i] * (2 * s3 - 3 * s2 + 1) + m[i] * h * (s3 - 2 * s2 + s) + v[i + 1] * (3 * s2 - 2 * s3) + m[i + 1] * h * (s3 - s2);
    }
    return out;
  }
  /** Calls fn for every event in (from, to]. */
  between(from, to, fn) { for (const e of this.events) if (e[0] > from && e[0] <= to) fn(e[1], e[2], e[0]); }
}
