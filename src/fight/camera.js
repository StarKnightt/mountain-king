// The eye: low behind the warrior, far enough back that both fit, and never inside a stone.
import * as THREE from 'three/webgpu';
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), clamp = (x, l, h) => Math.min(h, Math.max(l, x)), lerp = (x, y, t) => x + (y - x) * t;
const noise = (t, s) => Math.sin(t * 1.0 + s * 12.9) * 0.5 + Math.sin(t * 2.3 + s * 4.1) * 0.3 + Math.sin(t * 4.1 + s * 7.7) * 0.2;

/** How near the line p-q comes to the thick line L. */
export const between = (px, py, pz, qx, qy, qz, L) => {
  const ux = qx - px, uy = qy - py, uz = qz - pz, vx = L.b.x - L.a.x, vy = L.b.y - L.a.y, vz = L.b.z - L.a.z, wx = px - L.a.x, wy = py - L.a.y, wz = pz - L.a.z, A = ux * ux + uy * uy + uz * uz, B = ux * vx + uy * vy + uz * vz, C = vx * vx + vy * vy + vz * vz, D = ux * wx + uy * wy + uz * wz, E = vx * wx + vy * wy + vz * wz, M = A * C - B * B;
  let u = M > 1e-6 ? clamp((B * E - C * D) / M, 0, 1) : 0; const v = clamp((B * u + E) / Math.max(C, 1e-6), 0, 1); u = clamp((B * v - D) / Math.max(A, 1e-6), 0, 1);
  return Math.hypot(wx + ux * u - vx * v, wy + uy * u - vy * v, wz + uz * u - vz * v);
};
export class Eye {
  constructor(camera, heightAt) { this.camera = camera; this.heightAt = heightAt; this.p = new THREE.Vector3(); this.t = new THREE.Vector3(); this.fov = 55; this.trauma = 0; this.kick = new THREE.Vector3(); this.kickV = new THREE.Vector3(); this.first = true; this.time = 0; this.side = 1; this.turn = 0; this.rise = 0; this.cover = 0; this.near = 0; this.reach = 1; this.posts = []; this.all = []; }
  /** Nothing left of the last fight: no shaking, no half finished turn. */
  fresh() { this.first = true; this.turn = this.rise = this.trauma = this.time = 0; this.side = 1; this.cover = this.near = this.felt = 0; this.reach = 1; this.swing = this.d = this.dodge = this.way = this.pace = undefined; this.ox = this.oz = 0; this.kick.set(0, 0, 0); this.kickV.set(0, 0, 0); }
  shake(x) { this.trauma = Math.min(1, this.trauma + x); }
  push(dir, power) { this.kickV.addScaledVector(dir, power); }
  /** hero: place of the warrior, king: { x, z, top }, blocks: columns to keep out of, stones: big loose ones, seen over or gone round */
  follow(dt, hero, king, blocks = [], stones = [], avoid = null, blade = null) {
    this.blade = blade;
    this.posts.length = 0; for (const o of blocks) if (!o.down) this.posts.push(o.line ??= { a: new THREE.Vector3(o.x, this.heightAt(o.x, o.z), o.z), b: new THREE.Vector3(o.x, o.top, o.z), r: 0.95 }); const all = this.all; all.length = 0; if (avoid) all.push(...avoid); all.push(...stones, ...this.posts);
    a.set(king.x - hero.x, 0, king.z - hero.z); const D = Math.max(a.length(), 0.01);
    // it turns after him, but never whips round when he leaps over your head
    { const to = Math.atan2(a.x, a.z); if (this.first) this.way = to; const d = Math.atan2(Math.sin(to - this.way), Math.cos(to - this.way)), most = 3.0 * clamp((D - 1.5) / 5, 0.12, 1) * dt; this.way += clamp(d * (1 - Math.exp(-dt * 12)), -most, most); a.set(Math.sin(this.way), 0, Math.cos(this.way)); } this.swing = lerp(this.swing ?? 0, clamp((9 - D) / 5, 0, 1) * 0.42 * this.side + (king.blow ? -0.34 : 0) + this.clear(hero, a, D, all), this.first ? 1 : 1 - Math.exp(-dt * (this.cover > 0.3 ? 5 : 3.2))); const an = this.way + this.turn + this.swing; a.set(Math.sin(an), 0, Math.cos(an));
    const close = clamp((11 - D) / 7, 0, 1), h = lerp(1.75, 0.95, close), fov = lerp(56, 68, close), most = lerp(13, 9.2, close) * (king.quick ? 1.35 : 1), room = (fov * lerp(0.86, 0.93, close) * Math.PI) / 180; let d = lerp(5.2, 4.6, close); const H = king.head ? clamp((king.head.x - hero.x) * Math.sin(an) + (king.head.z - hero.z) * Math.cos(an), -3, 60) : D; for (; d < most; d += 0.2) { const up = Math.atan2(king.top - hero.y - h, Math.max(H + d, 1)), dn = Math.atan2(-h, d); if (up - dn < room) break; }
    this.d = lerp(this.d ?? d, d, 1 - Math.exp(-dt * (king.quick && d > this.d ? 6 : 2.2))); const rx = Math.cos(an), rz = -Math.sin(an), off = 1.25 * this.side;
    b.set(hero.x - a.x * this.d - rx * off, 0, hero.z - a.z * this.d - rz * off);
    // something stands in the way that does not move: come in front of it, while the turn round it is made
    { const ey = hero.y + h, hy = hero.y + 1.25, full = Math.hypot(b.x - hero.x, b.z - hero.z); let near = 1; for (const L of [...this.posts, ...stones]) { if (L.v || between(hero.x, hy, hero.z, b.x, ey, b.z, L) > L.r + 0.25) continue; for (let u = 0.2; u < near; u += 0.05) { const x = hero.x + (b.x - hero.x) * u, y = hy + (ey - hy) * u, z = hero.z + (b.z - hero.z) * u; if (between(x, y, z, x, y + 0.01, z, L) < L.r + 0.25) { near = u; break; } } }
      const want = near < 1 && near * full > 2.1 ? near : 1; this.reach = this.first ? want : lerp(this.reach, want, 1 - Math.exp(-dt * (want < this.reach ? 9 : 1.8))); b.x = hero.x + (b.x - hero.x) * this.reach; b.z = hero.z + (b.z - hero.z) * this.reach; }
    // a stone in the air: step out of its way
    let ox = 0, oz = 0; for (const o of stones) { if (!o.v || o.v.lengthSq() < 30) continue; const V = o.v, wx = this.p.x - o.a.x, wy = this.p.y - o.a.y, wz = this.p.z - o.a.z, t = clamp((wx * V.x + wy * V.y + wz * V.z) / V.lengthSq(), 0, 0.9); let mx = wx - V.x * t, mz = wz - V.z * t; const my = wy - V.y * t, l = Math.hypot(mx, my, mz), need = o.r + 1.9; if (l > need || t <= 0) continue; const vl = Math.hypot(V.x, V.z) || 1, s = Math.sign(mx * V.z - mz * V.x) || 1; ox += (V.z / vl) * s * (need - l) * 1.7; oz -= (V.x / vl) * s * (need - l) * 1.7; }
    { const q = this.first ? 1 : 1 - Math.exp(-dt * (Math.hypot(ox, oz) > 0.01 ? 10 : 2.5)); this.ox = lerp(this.ox ?? 0, ox, q); this.oz = lerp(this.oz ?? 0, oz, q); b.x += this.ox; b.z += this.oz; }
    for (const o of blocks) { if (o.down) continue; const dx = b.x - o.x, dz = b.z - o.z, l = Math.hypot(dx, dz), R = o.r + 0.9; if (l < R) { b.x = o.x + (dx / l) * R; b.z = o.z + (dz / l) * R; } }
    b.y = Math.max(this.heightAt(b.x, b.z) + 0.7, hero.y + h); for (const o of stones) { const l = Math.hypot(b.x - o.a.x, b.z - o.a.z), R = o.r + 0.75; if (l < R) b.y = Math.max(b.y, o.a.y + Math.sqrt(R * R - l * l)); }
    const kh = king.head ?? king, up = Math.atan2(king.top - b.y, Math.max(1.5, Math.hypot(kh.x - b.x, kh.z - b.z))), dn = Math.atan2(hero.y - 0.15 - b.y, this.d), mid = clamp((up + dn) / 2, -0.3, 0.95);
    c.set(lerp(hero.x, king.x, 0.45) - b.x, 0, lerp(hero.z, king.z, 0.45) - b.z).normalize(); const look = c.multiplyScalar(10); look.y = Math.tan(clamp(mid + this.rise, -0.7, 1.15)) * 10; look.add(b);
    const cutTo = this.first; this.old ??= new THREE.Vector3(); this.old.copy(this.p); const k = this.first ? 1 : 1 - Math.exp(-dt * 6.5), k2 = this.first ? 1 : 1 - Math.exp(-dt * 7.5); if (cutTo) this.p.copy(b); else { // round the warrior, never straight through him
      const ax = this.p.x - hero.x, az = this.p.z - hero.z, bx = b.x - hero.x, bz = b.z - hero.z, ra = Math.hypot(ax, az), rb = Math.hypot(bx, bz), wa = Math.atan2(ax, az), dw = Math.atan2(Math.sin(Math.atan2(bx, bz) - wa), Math.cos(Math.atan2(bx, bz) - wa)), w = wa + dw * k, r = lerp(ra, rb, k); this.p.set(hero.x + Math.sin(w) * r, lerp(this.p.y, b.y, k), hero.z + Math.cos(w) * r); }
    this.t.lerp(look, k2); this.fov = lerp(this.fov, fov, k2); this.first = false; for (const o of this.posts) { const dx = this.p.x - o.a.x, dz = this.p.z - o.a.z, l = Math.hypot(dx, dz) || 0.01, R = o.r + 0.45; if (l < R && this.p.y < o.b.y + 0.4) { this.p.x = o.a.x + (dx / l) * R; this.p.z = o.a.z + (dz / l) * R; } } { const S = (this.aside ??= new THREE.Vector3()); let sx = 0, sy = 0, sz = 0; if (avoid) for (const L of avoid) { const ux = L.b.x - L.a.x, uy = L.b.y - L.a.y, uz = L.b.z - L.a.z, u = clamp(((this.p.x - L.a.x) * ux + (this.p.y - L.a.y) * uy + (this.p.z - L.a.z) * uz) / (ux * ux + uy * uy + uz * uz), 0, 1), x = this.p.x - L.a.x - ux * u, y = this.p.y - L.a.y - uy * u, z = this.p.z - L.a.z - uz * u, l = Math.hypot(x, y, z) || 1, q = Math.min((L.r + 0.65 - l) * 14, 10); if (q > 0) { sx += (x / l) * q; sy += (Math.abs(y) / l) * q; sz += (z / l) * q; } }
      const q = 1 - Math.exp(-dt * 22); if (cutTo) S.set(0, 0, 0); S.x += (sx - S.x) * q; S.y += (sy - S.y) * q; S.z += (sz - S.z) * q; this.p.addScaledVector(S, dt); }
    // whatever pushes it, it glides: never faster than a quick dolly
    if (!cutTo) { const l = this.p.distanceTo(this.old), far = this.old.distanceTo(b); this.pace = Math.min(15 + 5 * Math.max(0, far - 7), (this.pace ?? 15) + 90 * dt); const most = this.pace * dt; if (l > most) this.p.lerpVectors(this.old, this.p, most / l); }
    this.near = 1; this.hidden(dt, hero, all); this.p.y = Math.max(this.p.y, this.heightAt(this.p.x, this.p.z) + 0.6); this.cutKeep = cutTo; this.keep(hero, dt); this.apply(dt);
  }
  /** Whatever the mountain does, the warrior stays in the picture. */
  keep(hero, dt) {
    c.copy(this.t).sub(this.p); const yaw = Math.atan2(c.x, c.z), pitch = Math.atan2(c.y, Math.hypot(c.x, c.z)), hv = (this.fov * Math.PI) / 360, hh = Math.atan(Math.tan(hv) * this.camera.aspect), hx = hero.x - this.p.x, hz = hero.z - this.p.z, l = Math.hypot(hx, hz), dy = Math.atan2(Math.sin(Math.atan2(hx, hz) - yaw), Math.cos(Math.atan2(hx, hz) - yaw)), low = Math.atan2(hero.y + 0.25 - this.p.y, l) - pitch, high = Math.atan2(hero.y + 1.9 - this.p.y, l) - pitch;
    const ey = dy - clamp(dy, -hh * 0.72, hh * 0.72), ep = low < -hv * 0.76 ? low + hv * 0.76 : high > hv * 0.85 ? high - hv * 0.85 : 0; if (!ey && !ep) return; const most = this.cutKeep ? 9 : (5.5 + 14 * Math.max(0, Math.hypot(ey, ep) - 0.25)) * dt, y2 = yaw + clamp(ey, -most, most), p2 = clamp(pitch + clamp(ep, -most, most), -1.3, 1.3); this.t.set(this.p.x + Math.sin(y2) * Math.cos(p2) * 10, this.p.y + Math.sin(p2) * 10, this.p.z + Math.cos(y2) * Math.cos(p2) * 10);
  }
  /** How much of him is behind something: what is in the way thins out at once and comes back slowly. */
  hidden(dt, hero, all) { let n = 0, m = 0; for (const y of [0.45, 1.05, 1.6]) { const x = hero.x + (this.p.x - hero.x) * 0.07, z = hero.z + (this.p.z - hero.z) * 0.07; const by = (L) => between(this.p.x, this.p.y, this.p.z, x, hero.y + y, z, L) < (L.wide ?? L.r) * 1.02; if (all.some((L) => L !== this.blade && by(L))) n++; else if (this.blade && by(this.blade)) m++; } this.behind = (n + m) / 3; const want = n > 1 ? 1 : n ? 0.7 : m ? 1 : 0; this.wide = lerp(this.wide ?? 1, n || !m ? 1 : 0.46, 1 - Math.exp(-dt * 14));   // a blade that covers him opens only as far as he is wide
     this.cover = lerp(this.cover, want, 1 - Math.exp(-dt * (want > this.cover ? 20 : 4.5))); }
  /** Which way to step so that neither his leg nor his sword stands between the eye and the warrior. avoid: thick lines { a, b, r }. */
  clear(hero, dir, D, avoid) {
    if (!avoid) return 0; const base = Math.atan2(dir.x, dir.z) + this.turn + clamp((9 - D) / 5, 0, 1) * 0.42 * this.side, d = this.d ?? 6; let best = 0, bc = 1e9;
    for (const o of [0, 0.3, -0.3, 0.62, -0.62, 0.95, -0.95]) { const an = base + o, ex = hero.x - Math.sin(an) * d - Math.cos(an) * 1.25 * this.side, ez = hero.z - Math.cos(an) * d + Math.sin(an) * 1.25 * this.side, ey = hero.y + 1.3; let cost = Math.abs(o) * 0.7 + Math.abs(o - (this.dodge ?? 0)) * 0.5;
      for (const L of avoid) for (let i = 0; i <= 5; i++) { const t = i / 5.6, x = ex + (hero.x - ex) * t, y = ey + (hero.y + 1.1 - ey) * t, z = ez + (hero.z - ez) * t, bx = L.b.x - L.a.x, by = L.b.y - L.a.y, bz = L.b.z - L.a.z, k = clamp(((x - L.a.x) * bx + (y - L.a.y) * by + (z - L.a.z) * bz) / (bx * bx + by * by + bz * bz), 0, 1), q = Math.hypot(x - L.a.x - bx * k, y - L.a.y - by * k, z - L.a.z - bz * k) - L.r; if (q < 0.5) cost += (0.5 - q) * 1.6; }
      if (cost < bc) { bc = cost; best = o; } }
    return (this.dodge = best);
  }
  /** A shot of its own. */
  shot(dt, p, t, fov, cover = 0) { this.cover = cover; this.near = cover ? 1 : 0; this.wide = cover ? 0.8 : 1; this.p.copy(p); this.t.copy(t); this.fov = fov; this.apply(dt); }
  apply(dt) {
    this.time += dt; this.trauma = Math.max(0, this.trauma - dt * 1.15); this.felt = Math.min(this.trauma, (this.felt ?? 0) + dt * 26); const s = this.felt * this.felt, w = this.time * 17; this.kickV.addScaledVector(this.kick, -260 * dt); this.kickV.multiplyScalar(Math.exp(-dt * 17)); this.kick.addScaledVector(this.kickV, dt);
    const C = this.camera; C.position.copy(this.p).add(this.kick); C.position.x += noise(w, 1) * s * 0.22; C.position.y += noise(w, 2) * s * 0.26; C.fov = this.fov; C.updateProjectionMatrix(); C.lookAt(this.t); C.rotateZ(noise(w, 3) * s * 0.035); C.rotateX(noise(w, 4) * s * 0.022); C.updateMatrixWorld();
  }
}
