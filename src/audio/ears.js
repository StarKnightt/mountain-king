// Listens to the fight: turns what happens and how things stand into calls on the instrument.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (l, h, x) => { const t = clamp((x - l) / (h - l)); return t * t * (3 - 2 * t); };

/** Loudness and side of a place, heard from the eye. */
export function placed(camera, p) { const m = camera.matrixWorld.elements, dx = p.x - m[12], dy = (p.y ?? 0) - m[13], dz = p.z - m[14], d = Math.hypot(dx, dy, dz); return { near: 1 / (1 + (d / 26) ** 1.5), pan: clamp((dx * m[0] + dy * m[1] + dz * m[2]) / Math.max(d, 3), -1, 1) * 0.8 }; }

/** What goes on by itself just now. */
export function mood(fight, duel, camera, t) {
  const M = duel.mode, K = fight.king, A = K.act?.name, wakeT = A === 'wake' ? K.act.t : 0, u = duel.at + (M === 'won' ? 12 : 0), after = M === 'rest' || M === 'won', asleep = M === 'menu' || M === 'valley', b = K.pose.rig.joint('chest'), W = placed(camera, b), R = placed(camera, { x: 29, y: 0, z: camera.position.z });
  const birds = asleep ? 1 : after ? ss(7, 13, u) : 0, wind = asleep ? 1 : M === 'wake' ? 0.75 : after ? 0.5 + 0.5 * ss(4, 10, u) : M === 'lost' ? 1 : 0.55, up = !asleep && !(M === 'wake' && wakeT < 5);
  const S = { time: t, wind, birds, river: 0.35 + 1.1 * R.near ** 1.5, fall: up ? W.near * (after ? 0.5 * (1 - ss(2, 4.5, u)) : 0.8) : 0, fallPan: W.pan, quake: clamp(fight.rumble * 1.3 + (M === 'wake' ? 0.45 * ss(0, 1.2, wakeT) * (1 - ss(8.5, 11, wakeT)) : 0), 0, 1), grind: M === 'wake' ? 0.5 * ss(1.5, 3, wakeT) * (1 - ss(6.5, 8, wakeT)) : K.act ? 0.14 * W.near : 0.05 * W.near, drone: M === 'fight' ? 0.75 : M === 'wake' ? ss(0.5, 9, wakeT) : /kneel|climb|finish/.test(M) && !after ? 0.8 : M === 'lost' ? 0.6 * (1 - ss(1, 6, duel.at)) : 0 };
  const music = { on: M === 'fight' || M === 'kneel' || M === 'climb' || (M === 'wake' && wakeT > 10.4), hold: M === 'kneel' || M === 'climb', phase: fight.phase, heat: fight.phase === 2 ? 0.86 + 0.14 * clamp((30 - fight.stone) / 30) : 0.12 + 0.62 * clamp((100 - fight.stone) / 46) }; return { S, music };
}

export class Ears {
  constructor(sound, camera) { this.sound = sound; this.camera = camera; }
  /** Something happened at p. */
  hear(name, p, v, at) { const own = /^hero|^heart|^hit|^parry|^guard|^hurt|^fallen|^dodge|^over|^grab/.test(name), W = placed(this.camera, p); const k = own ? 1 : 0.25 + 1.05 * W.near, pw = typeof v === 'number' ? v : 1; this.sound.cue(name, at, pw, W.pan, k); if (name === 'plunge') this.sound.amen(at); }
  update(fight, duel, t, at, ahead = 0.25) { const { S, music } = mood(fight, duel, this.camera, t); this.sound.set(S, at); this.sound.play(music, at, at + ahead); }
}
