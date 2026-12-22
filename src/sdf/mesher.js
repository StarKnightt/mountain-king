// Turns a sculpted shape into a mesh, one block at a time (surface nets). Runs in workers.
//
// style.kind 'rock': the smooth body is broken into plates along seeds (one seed, one plate). Every plate hangs on the
// skeleton as one stiff piece, the deep seams between them stretch, so the stone moves like armour and not like rubber.
import { compile, dist, dist1, cull, cullNear, weigh, noise3, facets, hash, sstep, last } from './sdf.js';

const lerp = (a, b, t) => a + (b - a) * t;

export class Mesher {
  constructor({ solids, bones, style, seeds, seedN }) {
    this.seedN = seedN;
    this.S = compile(solids, bones);
    this.style = { kind: 'plain', soft: 0.08, ...style };
    this.seeds = seeds;   // Float32Array x, y, z, spacing
    this.list = new Int32Array(this.S.n);
    this.near = new Int32Array(this.S.n);
    this.acc = new Float32Array(this.S.nb);
    this.acc2 = new Float32Array(this.S.nb);
    this.sl = new Int32Array(seeds ? seeds.length / 4 : 0);
    this.info = { groove: 0, plate: -1, seam: 9 };
  }

  /** 1 on the body, less where the sculptor asked for finer work (face, hands). */
  fine(x, y, z) {
    let a = 1;
    for (const s of this.style.fine ?? []) a = Math.min(a, lerp(s.a, 1, sstep(s.r * 0.6, s.r * 1.25, Math.hypot(x - s.c[0], y - s.c[1], z - s.c[2]))));
    return a;
  }

  /** Outward push of the rock at a point (added to the smooth body). */
  rock(x, y, z, sn) {
    const st = this.style, a = this.fine(x, y, z), S = this.seeds, info = this.info;
    // jagged seams: bend space before asking which plate this is
    const wa = 0.2 * (0.3 + 0.7 * a), wx = noise3(x * 0.9, y * 0.9, z * 0.9) * wa * 1.5 + noise3(x * 3.1, y * 3.1, z * 3.1) * wa * 0.45;
    const wy = noise3(x * 0.9 + 31, y * 0.9, z * 0.9) * wa * 1.5 + noise3(x * 3.1 + 31, y * 3.1, z * 3.1) * wa * 0.45;
    const wz = noise3(x * 0.9, y * 0.9 + 57, z * 0.9) * wa * 1.5 + noise3(x * 3.1, y * 3.1 + 57, z * 3.1) * wa * 0.45;
    const px = x + wx, py = y + wy, pz = z + wz;
    let b1 = 1e9, i1 = -1;
    for (let j = 0; j < sn; j++) {
      const o = this.sl[j] * 4, dx = px - S[o], dy = (py - S[o + 1]) * 0.86, dz = pz - S[o + 2], d = (dx * dx + dy * dy + dz * dz) / (S[o + 3] * S[o + 3]);
      if (d < b1) { b1 = d; i1 = this.sl[j]; }
    }
    let seam = 9, h = 0; info.cut = -9;
    if (i1 >= 0) {
      const o = i1 * 4, ax = S[o], ay = S[o + 1], az = S[o + 2], sp = S[o + 3];
      for (let j = 0; j < sn; j++) {
        const q = this.sl[j];
        if (q === i1) continue;
        const p = q * 4, ex = S[p] - ax, ey = S[p + 1] - ay, ez = S[p + 2] - az, l = Math.sqrt(ex * ex + ey * ey + ez * ez), t = sp / (sp + S[p + 3]);
        const m = ((ax + ex * t - px) * ex + (ay + ey * t - py) * ey + (az + ez * t - pz) * ez) / l;
        if (m < seam) seam = m;
      }
      // every plate is its own slab: a little higher or lower, a little tilted
      const lift = (hash(i1, 11) - 0.4) * 0.16, tx = hash(i1, 1) - 0.5, ty = hash(i1, 2) - 0.72, tz = hash(i1, 3) - 0.5;
      h += (lift + ((px - ax) * tx + (py - ay) * ty + (pz - az) * tz) * 0.26 / Math.max(sp, 0.6)) * st.plate * a;
      info.plate = i1;
      // struck flat: two faces to every plate, one square on, one leaning
      const kp = st.keep ? sstep(st.keep.r * 0.75, st.keep.r, Math.hypot(ax - st.keep.c[0], ay - st.keep.c[1], az - st.keep.c[2])) : 1;
      if (this.seedN && st.chisel && kp > 0.02) { const q = i1 * 3, N = this.seedN, k = kp * st.chisel * (0.35 + 0.65 * a) * Math.min(1, sp / 1.2); h += k; let nx = N[q] + (hash(i1, 21) - 0.5) * 0.42, ny = N[q + 1] + (hash(i1, 22) - 0.5) * 0.42, nz = N[q + 2] + (hash(i1, 23) - 0.5) * 0.42, l = Math.hypot(nx, ny, nz); const rough = facets(x * 2.3, y * 2.3, z * 2.3, 9) * 0.045 * a + noise3(x * 6, y * 7, z * 6) * 0.012; const c1 = ((x - ax) * nx + (y - ay) * ny + (z - az) * nz) / l - k * (0.35 + 0.5 * hash(i1, 24)) - rough; nx = N[q] + (hash(i1, 25) - 0.5) * 1.7; ny = N[q + 1] + (hash(i1, 26) - 0.35) * 1.7; nz = N[q + 2] + (hash(i1, 27) - 0.5) * 1.7; l = Math.hypot(nx, ny, nz) || 1; const c2 = ((x - ax) * nx + (y - ay) * ny + (z - az) * nz) / l - k * 0.6 - sp * 0.20 - rough; info.cut = Math.max(c1, c2); }
    }
    // most seams are hairlines. They open where he bends, and here and there along old cracks
    let open = sstep(0.02, 0.34, noise3(x * 0.42 + 9, y * 0.42, z * 0.42 + 3)) * 0.8;
    for (const j of st.joints ?? []) open = Math.max(open, 1 - sstep(j.r * 0.45, j.r, Math.hypot(x - j.c[0], y - j.c[1], z - j.c[2])));
    open *= sstep(0.25, 0.6, a);
    const gw = lerp(0.035, 0.105, open) * (1 + noise3(x * 2.1, y * 2.1, z * 2.1) * 0.9);
    const groove = (1 - sstep(gw * 0.3, gw * 1.3, seam)) * lerp(0.28, 1, open) * sstep(0.12, 0.4, a);
    info.groove = groove; info.seam = seam;
    // layers laid down long ago, slightly tipped, some standing proud of others
    const ly = (y + x * 0.13 - z * 0.08 + noise3(x * 0.35, y * 0.2, z * 0.35) * 0.8 + noise3(x * 1.7, y * 0.7, z * 1.7) * 0.09) / st.layer;
    const li = Math.floor(ly), lf = ly - li, l0 = hash(li, 77), l1 = hash(li + 1, 77);
    const shelf = lerp(l0, l1, sstep(0.82, 1.0, lf)) - 0.5 + (0.5 - lf) * 0.18;
    const big = facets(x * 0.62, y * 0.62, z * 0.62, 3), mid = facets(x * 1.7 + 5, y * 1.9, z * 1.7, 17), small = facets(x * 4.6, y * 5.2 + 2, z * 4.6, 41);
    h += a * (big * st.big + mid * st.mid + small * st.small + shelf * st.shelf + noise3(x * 7, y * 9, z * 7) * 0.012);
    h -= groove * st.groove;
    if (st.flute) { // a column: shallow channels, worn away here and there
      const an = Math.atan2(z, x), w = sstep(-0.25, 0.25, noise3(x * 0.8, y * 0.9, z * 0.8) + 0.12);
      h -= st.flute * Math.sqrt(Math.abs(Math.sin(an * 9))) * w * sstep(st.fluteTo, st.fluteTo - 0.06, Math.abs(y));
    }
    return h;
  }

  /** Hanging cloth: space itself is pressed into folds, so a thin skirt stays as thick as it was. */
  warp(x, y, z) { const q = this.style.pleat, g = x < 0 ? -1 : 1, lx = x - g * q.x, lz = z - q.z, r = Math.hypot(lx, lz), an = Math.atan2(lx * g, lz), k = sstep(q.y0, q.y1, y) * sstep(0.080, 0.110, r) * sstep(q.y2, q.y2 + 0.03, y), s = q.a * k * (0.5 - 0.5 * Math.cos(an * q.n + noise3(an * 1.3 + g * 5, y * 3.5, g * 3) * 3.0)) / Math.max(r, 0.02); return [x + lx * s, y, z + lz * s]; }
  /** Full distance at a point. */
  at(x, y, z, n, sn) {
    const st = this.style; if (st.pleat && y < st.pleat.y0 && y > st.pleat.y2) { const w = this.warp(x, y, z); x = w[0]; z = w[2]; } const d = dist(this.S, this.list, n, x, y, z);
    if (st.kind === 'rock') { if (d > st.reach || d < -st.reach) return d; const h = this.rock(x, y, z, sn); return Math.max(d - h, this.info.cut + this.info.groove * st.groove) * 0.8; }
    if (st.wrinkle) return d - st.wrinkle * (noise3(x * 9, y * 5, z * 9) + 0.5 * noise3(x * 22, y * 12, z * 22));
    if (st.folds && d < 0.03 && d > -0.03 && last.id >= 0) { const w = st.folds[this.S.mat[last.id]]; if (w) { const q = noise3(x * w[1], y * w[2], z * w[1]) + 0.55 * noise3(x * w[1] * 2.1 + 7, y * w[2] * 1.9, z * w[1] * 2.1); return d - w[0] * Math.max(-0.45, 1 - Math.abs(q) * 2.6); } }
    return d + (st.inset ?? 0);
  }

  seedsNear(x, y, z, r) {
    const S = this.seeds;
    if (!S) return 0;
    let n = 0;
    for (let i = 0; i < S.length / 4; i++) { const o = i * 4, m = r + S[o + 3] * 2.1, dx = S[o] - x, dy = S[o + 1] - y, dz = S[o + 2] - z; if (dx * dx + dy * dy + dz * dz < m * m) this.sl[n++] = i; }
    return n;
  }

  /** One block: origin (corner), cells per side N, cell size v. Returns arrays or null. */
  block(ox, oy, oz, N, v) {
    const S = this.S, st = this.style, half = (N * v) / 2, R = half * 1.7321, cx = ox + half, cy = oy + half, cz = oz + half;
    const cloth = st.kind === 'cloth', reach = st.kind === 'rock' ? st.reach : 0.035, melt = cloth ? (this.kmax ??= Math.max(...Array.from({ length: S.n }, (_, i) => S.f[i * 24]))) : 0;
    const n = cloth ? cullNear(S, cx, cy, cz, R, reach + v * 2 + melt * 2, this.list) : cull(S, cx, cy, cz, R, reach + (st.inset ?? 0) + v * 2, this.list); // blocks that share a border must agree on what melts there
    if (!n) return null;
    const mid = dist(S, this.list, n, cx, cy, cz);
    if (mid > R * 1.05 + reach + v || mid < -(R * 1.6 + reach + v)) return null;
    const sn = this.seedsNear(cx, cy, cz, R);
    const G = N + 2, G2 = G * G, g = new Float32Array(G * G2);      // samples at corners -0..N+1
    let any = false, all = true;
    for (let k = 0, q = 0; k < G; k++) for (let j = 0; j < G; j++) for (let i = 0; i < G; i++, q++) {
      const d = this.at(ox + i * v, oy + j * v, oz + k * v, n, sn);
      g[q] = d;
      if (d < 0) any = true; else all = false;
    }
    if (!any || all) return null;
    const cells = N + 1, idx = new Int32Array(cells * cells * cells).fill(-1), pos = [];
    for (let k = 0; k < cells; k++) for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) {
      const q = i + j * G + k * G2;
      let mask = 0;
      const c = [g[q], g[q + 1], g[q + G], g[q + G + 1], g[q + G2], g[q + G2 + 1], g[q + G2 + G], g[q + G2 + G + 1]];
      for (let b = 0; b < 8; b++) if (c[b] < 0) mask |= 1 << b;
      if (mask === 0 || mask === 255) continue;
      let sx = 0, sy = 0, sz = 0, cnt = 0;
      const edge = (a, b, ax, ay, az, dx, dy, dz) => { if ((c[a] < 0) !== (c[b] < 0)) { const t = c[a] / (c[a] - c[b]); sx += ax + dx * t; sy += ay + dy * t; sz += az + dz * t; cnt++; } };
      edge(0, 1, 0, 0, 0, 1, 0, 0); edge(2, 3, 0, 1, 0, 1, 0, 0); edge(4, 5, 0, 0, 1, 1, 0, 0); edge(6, 7, 0, 1, 1, 1, 0, 0);
      edge(0, 2, 0, 0, 0, 0, 1, 0); edge(1, 3, 1, 0, 0, 0, 1, 0); edge(4, 6, 0, 0, 1, 0, 1, 0); edge(5, 7, 1, 0, 1, 0, 1, 0);
      edge(0, 4, 0, 0, 0, 0, 0, 1); edge(1, 5, 1, 0, 0, 0, 0, 1); edge(2, 6, 0, 1, 0, 0, 0, 1); edge(3, 7, 1, 1, 0, 0, 0, 1);
      idx[i + j * cells + k * cells * cells] = pos.length / 3;
      pos.push(ox + (i + sx / cnt) * v, oy + (j + sy / cnt) * v, oz + (k + sz / cnt) * v);
    }
    // quads across every crossed edge this block owns (edges starting at corners 1..N)
    const tri = [], C2 = cells * cells;
    const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) tri.push(a, c, b, a, d, c); else tri.push(a, b, c, a, c, d); };
    for (let k = 1; k <= N; k++) for (let j = 1; j <= N; j++) for (let i = 1; i <= N; i++) {
      const q = i + j * G + k * G2, s = g[q] < 0, e = i + j * cells + k * C2;
      if (i <= N && s !== (g[q + 1] < 0)) quad(idx[e - cells - C2], idx[e - C2], idx[e], idx[e - cells], !s);
      if (j <= N && s !== (g[q + G] < 0)) quad(idx[e - 1 - C2], idx[e - 1], idx[e], idx[e - C2], !s);
      if (k <= N && s !== (g[q + G2] < 0)) quad(idx[e - 1 - cells], idx[e - cells], idx[e], idx[e - 1], !s);
    }
    if (!tri.length) return null;
    return this.dress(pos, tri, v, cx, cy, cz, R, n, sn);
  }

  /** Normals, shade in the hollows, bones and plates for every vertex. */
  dress(pos, tri, v, cx, cy, cz, R, n, sn) {
    const S = this.S, st = this.style, count = pos.length / 3;
    // drop vertices no triangle uses
    const used = new Int32Array(count).fill(-1); let m = 0;
    for (const t of tri) if (used[t] < 0) used[t] = m++;
    const P = new Float32Array(m * 3), Nn = new Float32Array(m * 3), W = new Uint8Array(m * 4), B = new Uint8Array(m * 4), A = new Float32Array(m * 4), M = new Uint8Array(m), K = st.kind === 'cloth' ? new Uint8Array(m * 12) : null;
    const e = v * (st.normalEps ?? 0.75), occ = st.occ ?? 1, far = st.kind === 'cloth' ? cullNear(S, cx, cy, cz, R, 2.6 * occ, this.near) : cull(S, cx, cy, cz, R, 2.6 * occ, this.near), nb = S.nb;
    for (let i = 0; i < count; i++) {
      const o = used[i];
      if (o < 0) continue;
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
      P[o * 3] = x; P[o * 3 + 1] = y; P[o * 3 + 2] = z;
      const a = this.at(x + e, y - e, z - e, n, sn), b = this.at(x - e, y - e, z + e, n, sn), c = this.at(x - e, y + e, z - e, n, sn), d = this.at(x + e, y + e, z + e, n, sn);
      let nx = a - b - c + d, ny = -a - b + c + d, nz = -a + b - c + d;
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      Nn[o * 3] = nx; Nn[o * 3 + 1] = ny; Nn[o * 3 + 2] = nz;
      // open sky seen from here
      let shade = 0, sum = 0;
      for (const [h, w] of [[0.12, 0.7], [0.35, 1], [0.9, 1], [2.1, 0.9]]) {
        const hh = h * occ, q = dist(S, this.near, far, x + nx * hh, y + ny * hh, z + nz * hh);
        shade += w * Math.min(1, Math.max(0, 1 - q / hh)); sum += w;
      }
      this.at(x, y, z, n, sn);
      const own = this.info, mat = last.id >= 0 ? S.mat[last.id] : 0;
      M[o] = mat;
      if (st.kind === 'cloth') weigh(S, this.near, far, x, y, z, st.soft, this.acc); else weigh(S, this.list, n, x, y, z, st.soft, this.acc);   // the wide list: neighbouring blocks must name the same bones, or the seam between them opens
      let gro = 0;
      if (st.kind === 'rock') {
        this.rock(x, y, z, sn);
        gro = own.groove;
        const pw = this.plateW;
        if (own.plate >= 0 && pw) for (let q = 0; q < nb; q++) this.acc[q] = lerp(pw[own.plate * nb + q], this.acc[q], gro);
      }
      let tot = 0;
      for (let s = 0; s < 4; s++) {
        let best = -1, bw = 0.012;
        for (let q = 0; q < nb; q++) if (this.acc[q] > bw) { bw = this.acc[q]; best = q; }
        if (best < 0) { this.acc2[s] = 0; B[o * 4 + s] = 0; continue; }
        B[o * 4 + s] = best; this.acc2[s] = bw; tot += bw; this.acc[best] = 0;
      }
      let left = 255;
      for (let s = 3; s > 0; s--) { const w = tot > 0 ? Math.round((this.acc2[s] / tot) * 255) : 0; W[o * 4 + s] = w; left -= w; }
      W[o * 4] = left;
      A[o * 4] = 1 - Math.min(1, (shade / sum) * (st.kind === 'rock' ? 1.05 : 1.25));
      if (st.kind === 'cloth') { const h = st.edge ?? 0.0045, q0 = dist(S, this.list, n, x, y, z), f = (a1, b1, c1) => dist(S, this.list, n, x + a1 * h, y + b1 * h, z + c1 * h); gro = Math.min(1, Math.max(0, 0.5 + ((f(1, -1, -1) + f(-1, -1, 1) + f(-1, 1, -1) + f(1, 1, 1)) / 4 - q0) * (2 / (h * h)) / 420)); }   // how sharp an edge this is: 0.5 flat, 1 a ridge, 0 a crease
      A[o * 4 + 1] = gro;
      A[o * 4 + 2] = own.plate;
      A[o * 4 + 3] = mat;
      if (st.kind === 'cloth') { // which two materials meet here and how far off the border is, so borders are drawn clean between vertices
        const best = this.best ??= new Float32Array(16); best.fill(9); const wp = st.pleat && y < st.pleat.y0 && y > st.pleat.y2 ? this.warp(x, y, z) : [x, y, z];
        for (let q = 0; q < n; q++) { const s = this.list[q], dd = dist1(S, s, wp[0], wp[1], wp[2]); if (S.carve[s]) { for (let e2 = 0; e2 < 12; e2++) if (best[e2] < -dd) best[e2] = -dd; continue; } if (dd < best[S.mat[s]]) best[S.mat[s]] = dd; }
        for (let q = 0; q < 12; q++) K[o * 12 + q] = Math.round(Math.min(1, Math.max(0, (best[q] + 0.006) / 0.036)) * 255);
      }
    }
    const I = Uint32Array.from(tri, (t) => used[t]);
    return { P, N: Nn, W, B, A, I, K };
  }
}

/** Seeds for the plates: spread over the surface, closer together where the work is fine. */
export function plantSeeds({ solids, bones, style, box }) {
  const S = compile(solids, bones), all = Int32Array.from({ length: S.n }, (_, i) => i), M = new Mesher({ solids, bones, style });
  const pts = [], out = [];
  let s = 12345;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  for (let t = 0; t < 26000; t++) {
    let x = lerp(box[0], box[3], rnd()), y = lerp(box[1], box[4], rnd()), z = lerp(box[2], box[5], rnd());
    let d = dist(S, all, S.n, x, y, z);
    if (Math.abs(d) > 1.2) continue;
    for (let it = 0; it < 4; it++) {
      const e = 0.03, dx = dist(S, all, S.n, x + e, y, z) - d, dy = dist(S, all, S.n, x, y + e, z) - d, dz = dist(S, all, S.n, x, y, z + e) - d, l = Math.hypot(dx, dy, dz) || 1;
      x -= (dx / l) * d; y -= (dy / l) * d; z -= (dz / l) * d;
      d = dist(S, all, S.n, x, y, z);
    }
    if (Math.abs(d) > 0.05) continue;
    let sp = style.spacing * (0.72 + 0.7 * hash(t, 5));
    for (const f of style.fine ?? []) if (Math.hypot(x - f.c[0], y - f.c[1], z - f.c[2]) < f.r * 1.05) sp = Math.min(sp, f.s);
    let ok = true;
    for (const p of pts) if (Math.hypot(p[0] - x, p[1] - y, p[2] - z) < (p[3] + sp) * 0.5) { ok = false; break; }
    if (ok) { pts.push([x, y, z, sp]); out.push(x, y, z, sp); }
  }
  // what each plate hangs on: mostly one bone
  const nb = bones.length, w = new Float32Array(pts.length * nb), acc = new Float32Array(nb);
  pts.forEach((p, i) => {
    weigh(S, all, S.n, p[0], p[1], p[2], style.soft, acc);
    let sum = 0;
    for (let b = 0; b < nb; b++) { acc[b] = acc[b] ** (style.stiff ?? 2.2); sum += acc[b]; }
    for (let b = 0; b < nb; b++) w[i * nb + b] = acc[b] / sum;
  });
  void M;
  const nrm = new Float32Array(pts.length * 3); pts.forEach(([x, y, z], i) => { const e = 0.22, f = (a, b, c) => dist(S, all, S.n, a, b, c), dx = f(x + e, y, z) - f(x - e, y, z), dy = f(x, y + e, z) - f(x, y - e, z), dz = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(dx, dy, dz) || 1; nrm.set([dx / l, dy / l, dz / l], i * 3); });
  return { seeds: Float32Array.from(out), plateW: w, seedN: nrm };
}
export { compile, dist, dist1 };
