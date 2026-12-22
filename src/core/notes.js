// Only in test builds: remembers a fight so that it can be told again exactly. The seed, every key with the step it came in,
// and for the last twelve seconds how both fighters, the eye and the frames were. G marks a moment.
const LONG = 1440, ROW = 4, r = (x, n = 1e4) => Math.round(x * n) / n;
export const COLUMNS = ['step', 't', 'mode', 'x', 'y', 'z', 'yaw', 'speed', 'act', 'actT', 'hp', 'guard', 'kx', 'kz', 'kyaw', 'kact', 'kactT', 'stone', 'phase', 'cx', 'cy', 'cz', 'qx', 'qy', 'qz', 'qw', 'fov', 'turn', 'rise'];
export const row = (k, F, D, E = F.eye) => { const h = F.hero, K = F.king, C = F.camera, q = C.quaternion; return [k, r(F.t), D.mode, r(h.pos.x), r(h.pos.y), r(h.pos.z), r(h.yaw), r(h.speed), h.act?.name ?? '', r(h.act?.t ?? 0), r(F.hp), r(h.guard), r(K.pose.x), r(K.pose.z), r(K.pose.yaw), K.act?.name ?? '', r(K.act?.t ?? 0), r(F.stone), F.phase, r(C.position.x), r(C.position.y), r(C.position.z), r(q.x), r(q.y), r(q.z), r(q.w), r(C.fov), r(E.turn), r(E.rise)]; };

export class Notes {
  constructor(about) { this.about = about; this.fights = []; this.rec = null; }
  start(o) { this.close(); this.rec = { ...o, keys: [], heard: [], marks: [] }; this.rows = []; this.ms = []; }
  /** Fights without a mark are forgotten. */
  close() { const A = this.rec; if (!A) return; for (const M of A.marks) M.rows ?? this.keep(M); if (A.marks.length) this.fights.push(A); this.rec = null; }
  keys(k, list) { this.rec?.keys.push([k, ...list.map((e) => [...e])]); }
  heard(k, n) { this.rec?.heard.push([k, n]); }
  frame(k, ms) { if (!this.rec) return; this.ms.push([k, r(ms, 100)]); if (this.ms.length > 3000) this.ms.splice(0, 500); }
  step(k, F, D) { const A = this.rec; if (!A) return; if (k % ROW === 0) { this.rows.push(row(k, F, D)); if (this.rows.length > LONG / ROW + 60) this.rows.shift(); } for (const M of A.marks) if (!M.rows && k >= M.step + 180) this.keep(M); this.k = k; }
  keep(M) { M.rows = this.rows.filter((x) => x[0] >= M.step - LONG); M.frames = this.ms.filter((x) => x[0] >= M.step - LONG); }
  mark() { if (!this.rec) return false; this.rec.marks.push({ step: this.k ?? 0 }); return true; }
  get any() { return this.fights.length > 0 || !!this.rec?.marks.length; }
  file() { const now = this.rec, open = now?.marks.length ? [{ ...now, marks: now.marks.map((M) => { const c = { ...M }; if (!c.rows) this.keep(c); return c; }) }] : []; return JSON.stringify({ kind: 'mountain-king glitch notes', v: 1, ...this.about(), columns: COLUMNS, fights: [...this.fights, ...open] }); }
  save() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([this.file()], { type: 'application/json' })); a.download = `glitch-notes-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
}
