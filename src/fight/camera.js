// The eye: low behind the warrior, far enough back that both fit, and never inside a stone.
import * as THREE from 'three/webgpu';
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), clamp = (x, l, h) => Math.min(h, Math.max(l, x)), lerp = (x, y, t) => x + (y - x) * t;
const noise = (t, s) => Math.sin(t * 1.0 + s * 12.9) * 0.5 + Math.sin(t * 2.3 + s * 4.1) * 0.3 + Math.sin(t * 4.1 + s * 7.7) * 0.2;

export class Eye {
  constructor(camera, heightAt) { this.camera = camera; this.heightAt = heightAt; this.p = new THREE.Vector3(); this.t = new THREE.Vector3(); this.fov = 55; this.trauma = 0; this.kick = new THREE.Vector3(); this.kickV = new THREE.Vector3(); this.first = true; this.time = 0; this.side = 1; this.turn = 0; this.rise = 0; }
  /** Nothing left of the last fight: no shaking, no half finished turn. */
  fresh() { this.first = true; this.turn = this.rise = this.trauma = this.time = 0; this.side = 1; this.swing = this.d = this.dodge = undefined; this.kick.set(0, 0, 0); this.kickV.set(0, 0, 0); }
  shake(x) { this.trauma = Math.min(1, this.trauma + x); }
  push(dir, power) { this.kickV.addScaledVector(dir, power); }
  /** hero: place of the warrior, king: { x, z, top }, blocks: columns to keep out of, stones: big loose ones, seen over or gone round */
  follow(dt, hero, king, blocks = [], stones = [], avoid = null) {
    a.set(king.x - hero.x, 0, king.z - hero.z); const D = Math.max(a.length(), 0.01); a.divideScalar(D); this.swing = lerp(this.swing ?? 0, clamp((9 - D) / 5, 0, 1) * 0.42 * this.side + this.clear(hero, a, D, avoid && [...avoid, ...stones]), this.first ? 1 : 1 - Math.exp(-dt * 3.2)); const an = Math.atan2(a.x, a.z) + this.turn + this.swing; a.set(Math.sin(an), 0, Math.cos(an));
    const close = clamp((11 - D) / 7, 0, 1), h = lerp(1.75, 0.95, close), fov = lerp(56, 68, close), most = lerp(13, 9.2, close), room = (fov * lerp(0.86, 0.93, close) * Math.PI) / 180; let d = lerp(5.2, 4.6, close); const H = king.head ? clamp((king.head.x - hero.x) * Math.sin(an) + (king.head.z - hero.z) * Math.cos(an), -3, 60) : D; for (; d < most; d += 0.2) { const up = Math.atan2(king.top - hero.y - h, Math.max(H + d, 1)), dn = Math.atan2(-h, d); if (up - dn < room) break; }
    this.d = lerp(this.d ?? d, d, 1 - Math.exp(-dt * 2.2)); const rx = Math.cos(an), rz = -Math.sin(an), off = 1.25 * this.side;
    b.set(hero.x - a.x * this.d - rx * off, 0, hero.z - a.z * this.d - rz * off);
    for (const o of blocks) { if (o.down) continue; const dx = b.x - o.x, dz = b.z - o.z, l = Math.hypot(dx, dz), R = o.r + 0.9; if (l < R) { b.x = o.x + (dx / l) * R; b.z = o.z + (dz / l) * R; } }
    b.y = Math.max(this.heightAt(b.x, b.z) + 0.7, hero.y + h); for (const o of stones) { const l = Math.hypot(b.x - o.a.x, b.z - o.a.z), R = o.r + 0.75; if (l < R) b.y = Math.max(b.y, o.a.y + Math.sqrt(R * R - l * l)); }
    const kh = king.head ?? king, up = Math.atan2(king.top - b.y, Math.max(1.5, Math.hypot(kh.x - b.x, kh.z - b.z))), dn = Math.atan2(hero.y - 0.15 - b.y, this.d), mid = clamp((up + dn) / 2, -0.3, 0.95);
    c.set(lerp(hero.x, king.x, 0.45) - b.x, 0, lerp(hero.z, king.z, 0.45) - b.z).normalize(); const look = c.multiplyScalar(10); look.y = Math.tan(clamp(mid + this.rise, -0.7, 1.15)) * 10; look.add(b);
    const k = this.first ? 1 : 1 - Math.exp(-dt * 6.5), k2 = this.first ? 1 : 1 - Math.exp(-dt * 7.5); this.p.lerp(b, k); this.t.lerp(look, k2); this.fov = lerp(this.fov, fov, k2); this.first = false; this.p.y = Math.max(this.p.y, this.heightAt(this.p.x, this.p.z) + 0.6); this.apply(dt);
  }
  /** Which way to step so that neither his leg nor his sword stands between the eye and the warrior. avoid: thick lines { a, b, r }. */
  clear(hero, dir, D, avoid) {
    if (!avoid) return 0; const base = Math.atan2(dir.x, dir.z) + this.turn + clamp((9 - D) / 5, 0, 1) * 0.42 * this.side, d = this.d ?? 6; let best = 0, bc = 1e9;
    for (const o of [0, 0.3, -0.3, 0.62, -0.62, 0.95, -0.95]) { const an = base + o, ex = hero.x - Math.sin(an) * d, ez = hero.z - Math.cos(an) * d, ey = hero.y + 1.3; let cost = Math.abs(o) * 0.7 + Math.abs(o - (this.dodge ?? 0)) * 0.5;
      for (const L of avoid) for (let i = 0; i <= 5; i++) { const t = i / 5.6, x = ex + (hero.x - ex) * t, y = ey + (hero.y + 1.1 - ey) * t, z = ez + (hero.z - ez) * t, bx = L.b.x - L.a.x, by = L.b.y - L.a.y, bz = L.b.z - L.a.z, k = clamp(((x - L.a.x) * bx + (y - L.a.y) * by + (z - L.a.z) * bz) / (bx * bx + by * by + bz * bz), 0, 1), q = Math.hypot(x - L.a.x - bx * k, y - L.a.y - by * k, z - L.a.z - bz * k) - L.r; if (q < 0.5) cost += (0.5 - q) * 1.6; }
      if (cost < bc) { bc = cost; best = o; } }
    return (this.dodge = best);
  }
  /** A shot of its own. */
  shot(dt, p, t, fov) { this.p.copy(p); this.t.copy(t); this.fov = fov; this.apply(dt); }
  apply(dt) {
    this.time += dt; this.trauma = Math.max(0, this.trauma - dt * 1.15); const s = this.trauma * this.trauma, w = this.time * 17; this.kickV.addScaledVector(this.kick, -260 * dt); this.kickV.multiplyScalar(Math.exp(-dt * 17)); this.kick.addScaledVector(this.kickV, dt);
    const C = this.camera; C.position.copy(this.p).add(this.kick); C.position.x += noise(w, 1) * s * 0.22; C.position.y += noise(w, 2) * s * 0.26; C.fov = this.fov; C.updateProjectionMatrix(); C.lookAt(this.t); C.rotateZ(noise(w, 3) * s * 0.035); C.rotateX(noise(w, 4) * s * 0.022); C.updateMatrixWorld();
  }
}
