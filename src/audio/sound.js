// Everything heard, made from noise and a few oscillators: air, water, stone, steel, drums and low voices.
// One instrument played two ways: live while fighting, or laid out ahead for the film (offline).
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const rng = (seed) => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const kept = new Map(), once = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key); }, hz = (m) => 440 * 2 ** ((m - 69) / 12);

export class Sound {
  constructor(ctx, output = ctx.destination) {
    this.ctx = ctx; this.rand = rng(8123); const rate = ctx.sampleRate, limiter = ctx.createDynamicsCompressor(); limiter.threshold.value = -9; limiter.knee.value = 10; limiter.ratio.value = 7; limiter.attack.value = 0.003; limiter.release.value = 0.22;
    this.master = this.gain(0.9); const soft = ctx.createWaveShaper(), curve = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 1.6, a = Math.abs(x); curve[i] = Math.sign(x) * (a < 0.55 ? a : 0.55 + 0.31 * Math.tanh((a - 0.55) / 0.31)); } soft.curve = curve; const into = this.gain(1 / 1.6); this.master.connect(this.gain(0.56)).connect(this.filter('highpass', 34, 0.9)).connect(this.shelf(70, -4)).connect(limiter).connect(into).connect(soft).connect(output);
    this.fx = this.gain(1); this.music = this.gain(0.7); this.air = this.gain(1); for (const b of [this.fx, this.music, this.air]) b.connect(this.master);
    // the valley answers: a long soft echo off the far walls
    const hall = ctx.createConvolver(); hall.buffer = once('hall' + rate, () => this.valley(4.4)); this.hall = this.gain(1); this.wet = this.gain(0.55); this.hall.connect(hall).connect(this.wet).connect(this.master);
    this.white = once('w' + rate, () => this.noise('white')); this.pink = once('p' + rate, () => this.noise('pink')); this.brown = once('b' + rate, () => this.noise('brown')); this.gravel = once('g' + rate, () => this.stones());
    this.wind = this.layer(this.pink, [['bandpass', 420, 0.6]], -0.25); this.wind2 = this.layer(this.pink, [['bandpass', 1500, 0.8]], 0.45); this.leaves = this.layer(this.white, [['bandpass', 5200, 0.5]], 0.1); this.river = this.layer(this.pink, [['bandpass', 1050, 0.4]], 0.5); this.fall = this.layer(this.white, [['bandpass', 2300, 0.35]], 0); this.quake = this.layer(this.brown, [['lowpass', 72, 0.8]], 0); this.grind = this.layer(this.gravel, [['lowpass', 900, 0.6]], 0, 0.3);
    // a low held note under the fight, two strings of it
    this.drone = this.gain(0); this.droneTone = this.filter('lowpass', 190, 0.8); for (const [m, d, g] of [[26, -4, 0.22], [38, 5, 0.34], [38, -5, 0.30], [45, -3, 0.18]]) { const o = ctx.createOscillator(), v = this.gain(g); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = d; o.connect(v).connect(this.droneTone); o.start(); } this.droneTone.connect(this.drone).connect(this.music);
    // the mouths of the choir: every voice goes through these
    this.choir = this.gain(1); this.voices = this.gain(1); for (const [f, q, g] of [[320, 5, 1.0], [640, 7, 0.62], [1040, 9, 0.26], [2500, 9, 0.07]]) { const b = this.filter('bandpass', f, q), v = this.gain(g); this.voices.connect(b).connect(v).connect(this.choir); } this.choir.connect(this.music); const cs = this.gain(0.9); this.choir.connect(cs).connect(this.hall);
    this.step = 0; this.next = null; this.birdAt = 0;
  }
  gain(v) { const g = this.ctx.createGain(); g.gain.value = v; return g; }
  shelf(f, db) { const b = this.filter('lowshelf', f); b.gain.value = db; return b; }
  filter(type, f, q = 0.7) { const b = this.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
  noise(kind) {
    const rate = this.ctx.sampleRate, buf = this.ctx.createBuffer(2, rate * 6, rate); for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); let a = 0, b = 0, e = 0, l = 0; for (let i = 0; i < d.length; i++) { const w = this.rand() * 2 - 1; if (kind === 'white') d[i] = w * 0.5; else if (kind === 'pink') { a = 0.99765 * a + w * 0.099046; b = 0.963 * b + w * 0.2965164; e = 0.57 * e + w * 1.0526913; d[i] = (a + b + e + w * 0.1848) * 0.16; } else { l = (l + 0.02 * w) / 1.02; d[i] = l * 3.2; } } this.seal(d, rate >> 2); } return buf;
  }
  seal(d, n) { for (let i = 0; i < n; i++) { const f = i / n; d[i] = d[i] * f + d[d.length - n + i] * (1 - f); } }
  /** stones knocking and rolling over each other */
  stones() {
    const rate = this.ctx.sampleRate, long = rate * 6, buf = this.ctx.createBuffer(2, long, rate), L = buf.getChannelData(0), Rr = buf.getChannelData(1); let at = 0;
    while (at < long - rate * 0.2) { const loud = 0.12 + 0.88 * this.rand() ** 3, f = 130 + this.rand() ** 2 * 1500, fall = 0.006 + this.rand() * 0.026, pan = this.rand(); let low = 0; for (let k = 0; k < rate * 0.12; k++) { const t = k / rate; low += ((this.rand() * 2 - 1) - low) * 0.4; const s = loud * Math.exp(-t / fall) * (Math.sin(6.283 * f * t) * 0.55 + Math.sin(6.283 * f * 1.73 * t) * 0.3 + low * 0.9); L[at + k] += s * (1 - pan * 0.7); Rr[at + k] += s * (0.3 + pan * 0.7); } at += Math.floor((0.004 + this.rand() ** 2 * 0.055) * rate); } return buf;
  }
  valley(seconds) { const rate = this.ctx.sampleRate, buf = this.ctx.createBuffer(2, Math.floor(rate * seconds), rate); for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); let low = 0, l2 = 0; for (let i = 0; i < d.length; i++) { const u = i / d.length, k = 0.5 * (1 - u) ** 2 + 0.04; low += ((this.rand() * 2 - 1) - low) * k; l2 += (low - l2) * 0.6; const t = i / rate; d[i] = l2 * (1 - u) ** 3.2 * 0.42 * Math.min(1, t * 24); } for (const [t, g] of [[0.31, 0.5], [0.47, 0.34], [0.83, 0.2]]) { const o = Math.floor((t + c * 0.017) * rate), n = Math.floor(0.09 * rate); let q = 0; for (let k = 0; k < n; k++) { q += ((this.rand() * 2 - 1) - q) * 0.2; d[o + k] += q * g * Math.sin((Math.PI * k) / n) * 0.35; } } } return buf; }
  layer(buffer, filters, pan = 0, hall = 0) { const src = this.ctx.createBufferSource(); src.buffer = buffer; src.loop = true; src.loopEnd = buffer.duration - 0.3; let node = src; const made = filters.map(([t, f, q]) => { const b = this.filter(t, f, q); node.connect(b); node = b; return b; }), level = this.gain(0), p = this.ctx.createStereoPanner(); p.pan.value = pan; node.connect(level).connect(p).connect(this.air); if (hall) { const g = this.gain(hall); p.connect(g).connect(this.hall); } src.start(0, this.rand() * 4); return { level: level.gain, tone: made[0].frequency, pan: p.pan }; }
  move(param, v, at, glide) { const sent = this.sent ??= new Map(), was = sent.get(param); if (was !== undefined && Math.abs(v - was) < Math.max(Math.abs(was) * 0.012, 0.0003)) return; sent.set(param, v); param.setTargetAtTime(v, at, glide); }

  /** Levels of everything that goes on by itself. S: { time, wind, river, fall, fallPan, quake, grind, drone, birds } */
  set(S, at, glide = 0.12) {
    const to = (p, v, g = glide) => this.move(p, v, at, g), t = S.time, gust = 0.6 + 0.4 * Math.sin(t * 0.37) * Math.sin(t * 0.23 + 1.3) + 0.18 * Math.sin(t * 1.1);
    to(this.wind.level, 0.30 * S.wind * gust, 0.3); to(this.wind.tone, 330 + 190 * gust, 0.4); to(this.wind2.level, 0.075 * S.wind * gust * gust, 0.3); to(this.leaves.level, 0.040 * S.wind * gust, 0.3); to(this.river.level, 0.20 * S.river, 0.3); to(this.fall.level, 0.20 * S.fall, 0.15); to(this.fall.pan, S.fallPan ?? 0, 0.2); to(this.quake.level, 0.85 * S.quake, 0.08); to(this.grind.level, 0.8 * S.grind, 0.08); to(this.drone.gain, 0.20 * S.drone, 0.7); to(this.droneTone.frequency, 150 + 260 * S.drone, 0.7);
    if (S.birds > 0.05 && t > this.birdAt) { this.birdAt = t + 0.5 + this.rand() * 2.6 / S.birds; this.bird(at, 0.055 * S.birds * (0.4 + this.rand() * 0.6), this.rand() * 1.8 - 0.9); }
  }
  // ---------------------------------------------------------------- building stones
  puff(buffer, at, { type = 'bandpass', f = 1000, f2 = f, q = 0.7, up = 0.004, long = 0.4, loud = 0.5, pan = 0, hall = 0.25, rate = 1, bus = this.fx }) { if (bus === this.fx) loud *= this.near ?? 1; const g = this.gain(0), b = this.filter(type, f, q), p = this.ctx.createStereoPanner(), s = this.ctx.createBufferSource(); s.buffer = buffer; s.playbackRate.value = rate; s.start(at, this.rand() * Math.max(0.1, buffer.duration - long * rate - 0.3), long * rate + 0.1); b.frequency.setValueAtTime(f, at); b.frequency.exponentialRampToValueAtTime(f2, at + long); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + up); g.gain.exponentialRampToValueAtTime(0.0004, at + Math.max(long, up + 0.02)); p.pan.value = clamp(pan, -1, 1); s.connect(b).connect(g).connect(p).connect(bus); if (hall) { const h = this.gain(hall); p.connect(h).connect(this.hall); } }
  tone(at, { f = 100, f2 = f, long = 0.5, loud = 0.5, up = 0.003, type = 'sine', pan = 0, hall = 0.2, bus = this.fx, bend = long }) { if (bus === this.fx) loud *= this.near ?? 1; const o = this.ctx.createOscillator(), g = this.gain(0), p = this.ctx.createStereoPanner(); o.type = type; o.frequency.setValueAtTime(f, at); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, at + bend); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + up); g.gain.exponentialRampToValueAtTime(0.0004, at + long); p.pan.value = clamp(pan, -1, 1); o.connect(g).connect(p).connect(bus); if (hall) { const h = this.gain(hall); p.connect(h).connect(this.hall); } o.start(at); o.stop(at + long + 0.03); }
  /** weight meeting earth */
  thud(at, loud, pan, size = 1) { this.tone(at, { f: 92 / size ** 0.4, f2: 27, bend: 0.22 * size, long: 0.75 * size, loud: 1.15 * loud, pan: pan * 0.4, hall: 0.35 }); this.puff(this.brown, at, { type: 'lowpass', f: 420, f2: 60, long: 0.8 * size, loud: 1.5 * loud, pan: pan * 0.5, hall: 0.45 }); this.puff(this.pink, at, { f: 1700, f2: 500, long: 0.10, loud: 0.55 * loud, pan }); }
  crumble(at, loud, pan, long = 1.1, rate = 1) { this.puff(this.gravel, at, { type: 'lowpass', f: 3600, f2: 700, up: 0.03, long, loud: 0.9 * loud, pan, rate, hall: 0.35 }); }
  /** steel: a few partials that never agree */
  steel(at, loud, pan, f = 1150, long = 1.2) { for (const [k, g, d] of [[1, 0.5, 1], [2.32, 0.42, 0.72], [3.87, 0.34, 0.5], [5.41, 0.22, 0.34], [7.6, 0.14, 0.2]]) this.tone(at, { f: f * k * (1 + (this.rand() - 0.5) * 0.012), long: long * d, loud: 0.17 * g * loud, pan, up: 0.001, hall: 0.5 }); this.puff(this.white, at, { type: 'highpass', f: 4200, long: 0.05, loud: 0.5 * loud, pan }); }
  whoosh(at, loud, pan, f = 700, long = 0.3, buffer = this.pink) { this.puff(buffer, at, { f: f * 0.5, f2: f * 1.7, q: 1.0, up: long * 0.45, long, loud, pan, hall: 0.12 }); }
  /** his voice: a mountain does not have a throat, it has caves */
  voice(at, loud, pan, long = 2.2, f = 46) { const whole = loud; loud *= this.near ?? 1; const g = this.gain(0), out = this.gain(1), p = this.ctx.createStereoPanner(), h = this.gain(0.9); p.pan.value = pan * 0.5; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + long * 0.22); g.gain.setValueAtTime(loud, at + long * 0.55); g.gain.exponentialRampToValueAtTime(0.0005, at + long); for (const [d, k] of [[0, 1], [9, 1.01], [-11, 1.498], [4, 0.5]]) { const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.detune.value = d; o.frequency.setValueAtTime(f * k * 0.86, at); o.frequency.linearRampToValueAtTime(f * k * 1.16, at + long * 0.3); o.frequency.exponentialRampToValueAtTime(f * k * 0.66, at + long); o.connect(g); o.start(at); o.stop(at + long + 0.05); } const n = this.ctx.createBufferSource(), ng = this.gain(2.6); n.buffer = this.brown; n.start(at, this.rand() * 2, long + 0.1); n.connect(ng).connect(g); for (const [c, q, v, c2] of [[150, 3, 1.5, 210], [360, 5, 0.95, 520], [820, 6, 0.30, 640]]) { const b = this.filter('bandpass', c, q), bv = this.gain(v); b.frequency.setValueAtTime(c, at); b.frequency.linearRampToValueAtTime(c2, at + long * 0.35); b.frequency.linearRampToValueAtTime(c * 0.8, at + long); g.connect(b).connect(bv).connect(out); } out.connect(p).connect(this.fx); p.connect(h).connect(this.hall); this.crumble(at + long * 0.2, 0.35 * whole, pan, long * 0.8, 0.7); }
  bird(at, loud, pan) { const kind = Math.floor(this.rand() * 3), n = kind === 0 ? 2 + Math.floor(this.rand() * 4) : kind === 1 ? 1 : 5 + Math.floor(this.rand() * 6), base = 2600 + this.rand() * 2200; let t = at; for (let i = 0; i < n; i++) { const long = kind === 2 ? 0.05 : 0.09 + this.rand() * 0.12, f = base * (kind === 2 ? 1 + (i % 2) * 0.12 : 1 + this.rand() * 0.24); this.tone(t, { f, f2: f * (kind === 1 ? 0.72 : 1.18 - this.rand() * 0.34), long, up: 0.012, loud: loud * (0.6 + this.rand() * 0.4), pan, hall: 0.7, bus: this.air }); t += long + 0.03 + this.rand() * (kind === 2 ? 0.02 : 0.11); } }

  /** One thing that happens once. */
  cue(n, at, v = 1, pan = 0, near = 1) { this.near = near; this.make(n, at, v, pan); this.near = 1; }
  make(n, at, v, pan) {
    const r = () => this.rand(), power = typeof v === 'number' ? v : 1;
    switch (n) {
      case 'king-step': this.thud(at, 0.72 * power, pan, 1.1); this.crumble(at + 0.05, 0.30 * power, pan, 0.9); break;
      case 'king-stomp': this.thud(at, 1.3, pan, 1.6); this.crumble(at + 0.04, 0.8, pan, 1.6); break;
      case 'king-land': this.thud(at, 1.5, pan, 1.9); this.crumble(at + 0.05, 1, pan, 2.2); break;
      case 'king-slam': this.thud(at, 1.35, pan, 1.5); this.puff(this.pink, at, { f: 900, f2: 240, long: 0.5, loud: 1.0, pan }); this.crumble(at + 0.03, 1.0, pan, 1.7); for (const f of [212, 339, 506]) this.tone(at, { f, f2: f * 0.97, long: 0.35, loud: 0.12, pan }); break;
      case 'king-heave': this.crumble(at, 0.42 * (0.6 + power * 0.4), pan, 1.3, 0.62); this.voice(at + 0.05, 0.20, pan, 1.1, 41); break;
      case 'king-swing': this.whoosh(at, 1.15, pan, 210, 0.62, this.brown); this.whoosh(at + 0.03, 0.55, pan, 520, 0.46); break;
      case 'king-roar': this.voice(at, 0.72, pan, 2.9, 47); this.voice(at + 0.05, 0.4, -pan, 2.7, 70); break;
      case 'king-groan': this.voice(at, 0.34, pan, 1.7, 38); break;
      case 'king-hurt': case 'king-wound': this.voice(at, 0.52, pan, 1.5, 58); this.crumble(at, 0.8, pan, 1.5); break;
      case 'king-rumble': case 'king-rumble2': this.voice(at, 0.22, 0, 2.6, 32); this.crumble(at, 0.6, 0, 2.2, 0.6); break;
      case 'king-crack': this.puff(this.white, at, { f: 2600, f2: 500, long: 0.16, loud: 0.8, pan, hall: 0.7 }); this.thud(at, 0.9, pan, 1.2); this.crumble(at + 0.04, 0.9, pan, 1.8); break;
      case 'king-shed': this.crumble(at, 0.95, pan, 2.4, 0.85); this.thud(at + 0.35, 0.5, pan, 1); this.thud(at + 0.7 + r() * 0.2, 0.4, -pan, 0.8); break;
      case 'king-tear': case 'king-pull': this.crumble(at, 0.6, pan, 1.2, 0.8); this.puff(this.pink, at, { f: 380, f2: 900, up: 0.2, long: 0.7, loud: 0.45, pan }); break;
      case 'king-jump': this.thud(at, 0.9, pan, 1.2); this.whoosh(at + 0.05, 0.9, pan, 180, 0.9, this.brown); this.voice(at, 0.34, pan, 1.1, 52); break;
      case 'king-lift': this.crumble(at, 0.8, pan, 1.0, 0.7); break;
      case 'king-laydown': this.thud(at, 0.7, pan, 1.6); this.crumble(at, 0.35, pan, 1.5, 0.6); break;
      case 'king-settle': this.thud(at, 0.6, pan, 2.0); this.crumble(at, 0.45, pan, 3.2, 0.55); this.voice(at + 0.1, 0.18, pan, 3.4, 31); break;
      case 'king-crush': this.crumble(at, 0.5, pan, 0.4); this.puff(this.pink, at, { f: 500, f2: 200, long: 0.25, loud: 0.5, pan }); break;
      case 'wave': this.puff(this.brown, at, { type: 'lowpass', f: 300, f2: 90, up: 0.1, long: 1.9, loud: 1.5, pan }); this.crumble(at + 0.05, 0.7, pan, 1.9, 1.2); break;
      case 'throw': this.whoosh(at, 1.0, pan, 260, 0.8, this.brown); break; case 'boulder': this.thud(at, 1.0, pan, 1.1); this.crumble(at, 0.9, pan, 1.3); break; case 'column': this.crumble(at, 1, pan, 2.6, 0.8); for (let i = 0; i < 4; i++) this.thud(at + 0.35 + i * 0.22 + r() * 0.1, 0.55, pan + r() * 0.4 - 0.2, 0.8); break;
      case 'burst': this.puff(this.white, at, { f: 1800, f2: 300, long: 0.5, loud: 1.1, pan, hall: 0.8 }); this.thud(at, 1.6, pan, 2); this.crumble(at, 1.2, pan, 3); this.crumble(at + 0.2, 0.8, -pan, 2.4, 0.7); for (const [m, d] of [[50, 0], [57, 0.05], [62, 0.1], [69, 0.16]]) this.tone(at + d, { f: hz(m), long: 3.4, loud: 0.13, up: 0.06, hall: 1 }); break;
      case 'hit': this.steel(at, 0.62 * power, pan, 1500 + r() * 500, 0.34); this.thud(at, 0.42 * power, pan, 0.55); this.puff(this.pink, at, { f: 1500, f2: 420, long: 0.13, loud: 0.75 * power, pan }); this.crumble(at + 0.02, 0.36 * power, pan, 0.6, 1.35); break;
      case 'parry': this.steel(at, 1.9, pan, 1046, 3.0); this.steel(at + 0.004, 0.9, pan, 1568, 2.2); this.thud(at, 1.25, pan, 1.5); this.puff(this.pink, at, { f: 2600, f2: 600, long: 0.24, loud: 1.1, pan, hall: 0.8 }); this.tone(at, { f: 523, f2: 519, long: 2.6, loud: 0.09, hall: 1 }); this.duck(at, 0.35, 0.9); break;
      case 'guard': this.steel(at, 0.85, pan, 620, 0.5); this.thud(at, 0.75, pan, 0.8); this.puff(this.pink, at, { f: 800, f2: 260, long: 0.22, loud: 0.9, pan }); break;
      case 'hurt': case 'grab': this.thud(at, 0.95, 0, 0.8); this.puff(this.pink, at, { f: 620, f2: 200, long: 0.24, loud: 1.0, pan }); this.steel(at + 0.02, 0.22, pan, 780, 0.2); this.breath(at + 0.05, 0.34, 0.24, 1); this.duck(at, 0.6, 0.5); break;
      case 'fallen': this.thud(at, 1.1, 0, 1.4); this.breath(at + 0.1, 0.4, 0.7, 0); this.tone(at, { f: hz(26), long: 4.5, loud: 0.7, up: 0.02, hall: 0.8 }); break; case 'fling': this.whoosh(at, 0.8, pan, 420, 0.6); break;
      case 'dodge': this.whoosh(at, 0.42, pan, 520, 0.34); break; case 'over': this.whoosh(at, 0.36, pan, 640, 0.3); break;
      case 'hero-whoosh': this.whoosh(at, 0.34 * power, pan, 1250, 0.20 + 0.05 * power, this.white); this.whoosh(at, 0.30 * power, pan, 520, 0.24); if (power > 1.3) this.breath(at - 0.0, 0.16, 0.18, 1); break;
      case 'hero-step': this.puff(this.pink, at, { f: 420, f2: 210, long: 0.09, loud: 0.17 * power, pan, hall: 0.03 }); this.puff(this.white, at + 0.01, { f: 3800, f2: 2600, long: 0.12, up: 0.02, loud: 0.05 * power, pan, hall: 0 }); if (r() < 0.5) this.puff(this.white, at + 0.02, { f: 6200, q: 6, long: 0.04, loud: 0.05, pan, hall: 0 }); break;
      case 'hero-wade': this.puff(this.white, at, { f: 900, f2: 2400, up: 0.03, long: 0.26, loud: 0.20 * power, pan, hall: 0.06 }); this.puff(this.pink, at + 0.02, { f: 520, f2: 260, up: 0.02, long: 0.20, loud: 0.22 * power, pan, hall: 0.03 }); this.puff(this.white, at + 0.09 + r() * 0.05, { f: 4200, f2: 2600, q: 2, long: 0.22, loud: 0.05 * power, pan, hall: 0.05 }); break;
      case 'hero-roll': this.puff(this.pink, at, { f: 520, f2: 240, up: 0.05, long: 0.36, loud: 0.42, pan, hall: 0.05 }); this.puff(this.white, at, { f: 3200, f2: 1900, up: 0.08, long: 0.34, loud: 0.10, pan, hall: 0 }); this.steel(at + 0.05, 0.08, pan, 2400, 0.08); break;
      case 'hero-land': case 'hero-knee': case 'hero-fall': { const k = n === 'hero-fall' ? 1 : 0.6; this.puff(this.brown, at, { type: 'lowpass', f: 380, f2: 90, long: 0.28, loud: 1.0 * k, pan, hall: 0.05 }); this.puff(this.white, at, { f: 3000, long: 0.18, loud: 0.10 * k, pan, hall: 0 }); this.steel(at + 0.01, 0.13 * k, pan, 1900, 0.10); break; }
      case 'hero-jump': this.whoosh(at, 0.22, pan, 700, 0.25); this.breath(at, 0.12, 0.12, 1); break; case 'hero-breathe': this.breath(at, 0.30, 0.55, 0); break; case 'hero-heal': for (const [m, d] of [[62, 0], [69, 0.09], [74, 0.18]]) this.tone(at + d, { f: hz(m), long: 1.3, loud: 0.075, up: 0.03, pan, hall: 0.9 }); break;
      case 'heart': for (const [d, l] of [[0, 1], [0.17, 0.62]]) this.tone(at + d, { f: 62, f2: 40, bend: 0.09, long: 0.20, up: 0.012, loud: 0.42 * power * l, hall: 0.04 }); break;
      case 'plunge': this.steel(at, 1.7, pan, 784, 3.4); this.thud(at, 1.6, pan, 2.2); this.puff(this.white, at, { f: 1500, f2: 300, long: 0.8, loud: 1.0, pan, hall: 1 }); this.crumble(at, 1.1, pan, 2.8, 0.8); break;
    }
  }
  breath(at, loud, long, out) { this.puff(this.white, at, { f: out ? 1300 : 900, f2: out ? 700 : 1700, q: 1.4, up: out ? 0.015 : long * 0.5, long, loud, hall: 0.05 }); this.puff(this.pink, at, { f: 480, f2: 360, q: 2.4, up: 0.02, long: long * 0.8, loud: loud * (out ? 0.9 : 0.3), hall: 0.05 }); }
  duck(at, to, back) { const g = this.music.gain; g.cancelScheduledValues(at); g.setTargetAtTime(0.7 * to, at, 0.02); g.setTargetAtTime(0.7, at + 0.12, back * 0.5); }

  // ---------------------------------------------------------------- drums and voices
  drum(at, kind, loud, pan = 0) {
    const bus = this.music; if (kind === 'big') { this.tone(at, { f: 104, f2: 43, bend: 0.12, long: 0.95, loud: 0.95 * loud, pan, hall: 0.4, bus }); this.puff(this.pink, at, { f: 300, f2: 120, long: 0.13, loud: 0.6 * loud, pan, hall: 0.3, bus }); this.puff(this.white, at, { f: 2100, long: 0.02, loud: 0.22 * loud, pan, bus }); }
    else if (kind === 'mid') { this.tone(at, { f: 172, f2: 92, bend: 0.09, long: 0.42, loud: 0.5 * loud, pan, hall: 0.35, bus }); this.puff(this.pink, at, { f: 620, f2: 260, long: 0.08, loud: 0.34 * loud, pan, hall: 0.25, bus }); }
    else if (kind === 'rim') { this.puff(this.white, at, { f: 1750, q: 4, long: 0.045, loud: 0.26 * loud, pan, hall: 0.3, bus }); this.tone(at, { f: 820, f2: 690, long: 0.04, loud: 0.08 * loud, pan, hall: 0.3, bus }); }
  }
  /** a chord sung low, all breath and no words */
  sing(at, notes, long, loud, up = 0.9) { for (const m of notes) for (const d of [-9, 7]) { const o = this.ctx.createOscillator(), v = this.ctx.createOscillator(), vg = this.gain(3.2 + this.rand() * 2), g = this.gain(0), pan = this.ctx.createStereoPanner(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = d + (this.rand() - 0.5) * 7; v.frequency.value = 4.3 + this.rand() * 1.1; v.connect(vg).connect(o.detune); const l = (loud * 0.30) / Math.sqrt(notes.length); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(l, at + up); g.gain.setValueAtTime(l, at + Math.max(up, long - 0.5)); g.gain.linearRampToValueAtTime(0, at + long + 0.9); pan.pan.value = clamp((m - 55) / 26, -0.6, 0.6); o.connect(g).connect(pan).connect(this.voices); for (const q of [o, v]) { q.start(at); q.stop(at + long + 1); } } }
  /** a horn like wind over a cave */
  horn(at, m, long, loud) { const o = this.ctx.createOscillator(), o2 = this.ctx.createOscillator(), f = this.filter('lowpass', 180, 1.2), g = this.gain(0), h = this.gain(0.7); o.type = o2.type = 'sawtooth'; o.frequency.value = hz(m); o2.frequency.value = hz(m) * 1.004; f.frequency.setValueAtTime(140, at); f.frequency.linearRampToValueAtTime(820, at + long * 0.45); f.frequency.linearRampToValueAtTime(200, at + long); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud * 0.24, at + long * 0.3); g.gain.linearRampToValueAtTime(0, at + long); o.connect(f); o2.connect(f); f.connect(g).connect(this.music); g.connect(h).connect(this.hall); for (const q of [o, o2]) { q.start(at); q.stop(at + long + 0.05); } }
  /** Writes the score up to a moment. M: { on, heat 0..1, phase, hold } hold: one held chord, no beat */
  play(M, now, until) {
    if (!M.on) { this.next = null; return; } if (this.next === null || this.next < now - 0.5) { this.next = now + 0.06; this.step = 0; }
    const CH = [[38, 50, 57, 62], [38, 50, 57, 65], [34, 46, 58, 62], [36, 48, 55, 64], [38, 50, 57, 62], [31, 43, 58, 62], [33, 45, 57, 61], [33, 45, 57, 64]];
    while (this.next < until) {
      const s = this.step % 16, bar = Math.floor(this.step / 16), fast = M.phase === 2, beat = 60 / (fast ? 104 : 84) / 4, at = this.next + (this.rand() - 0.5) * 0.008, e = M.heat, chord = CH[bar % 8], acc = 0.86 + this.rand() * 0.2;
      if (M.hold) { if (s === 0 && bar % 2 === 0) this.sing(at, [38, 45, 50, 57, 62, 65], beat * 32, 0.95, 1.6); if (s === 0 || s === 3) this.drum(at, 'big', 0.36); }
      else {
        const big = fast ? [1, 0, 0, .7, 0, 0, .9, 0, 1, 0, 0, .7, 0, .5, .8, 0] : [1, 0, 0, 0, 0, 0, .72, 0, 0, 0, .8, 0, 0, 0, 0, 0], mid = fast ? [0, 0, .6, 0, .8, 0, 0, .5, 0, .5, .7, 0, .9, 0, .5, .8] : [0, 0, 0, .5, 0, 0, 0, 0, .6, 0, 0, 0, .8, 0, .5, .6];
        if (big[s]) this.drum(at, 'big', big[s] * acc * (0.55 + 0.45 * e)); if (mid[s] && e > 0.18) this.drum(at, 'mid', mid[s] * acc * (0.30 + 0.62 * e), s % 4 < 2 ? -0.35 : 0.35); if (e > 0.45 && (fast || s % 2 === 0)) this.drum(at, 'rim', (s % 4 === 0 ? 0.9 : 0.45) * acc * e, 0.2);
        if (bar % 4 === 3 && s > 11 && e > 0.3) this.drum(at + beat * 0.5, 'mid', 0.6 * e, 0.4);
        if (s === 0) { const long = beat * 16; if (e > 0.3) this.sing(at, fast ? [...chord, chord[3] + 12 - (chord[3] > 63 ? 12 : 0), chord[2] + 12] : chord, long, 0.35 + 0.65 * e); else if (bar % 2 === 0) this.sing(at, chord.slice(0, 2), long * 2, 0.40 + e); if (fast && bar % 2 === 0) this.horn(at, chord[0] + 12, long * 0.9, 0.9); if (e > 0.6 && bar % 4 === 2) this.horn(at + beat * 8, chord[0] + 19, long * 0.5, 0.7); }
      }
      this.next += beat; this.step++;
    }
  }
  /** the one bright chord, when it is over */
  amen(at) { this.next = null; this.sing(at + 0.35, [38, 50, 57, 62, 66, 69], 5.6, 1.15, 1.4); this.horn(at + 0.4, 50, 5.2, 0.7); }
}
