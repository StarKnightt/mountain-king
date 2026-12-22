// Hands sculpted shapes to a pool of workers and puts the pieces together.
import * as THREE from 'three/webgpu';
import MeshWorker from './worker.js?worker&inline';

const CORES = Math.max(2, Math.min(10, (navigator.hardwareConcurrency || 4) - 2));
let pool = null;
const start = () => (pool ??= Array.from({ length: CORES }, () => new MeshWorker()));
export function closePool() { pool?.forEach((w) => w.terminate()); pool = null; }

let queue = Promise.resolve();
/** Sculpts one model at a time over all workers. model: { solids, bones, style, box, voxel } */
export function sculpt(model, onProgress) {
  const job = queue.then(() => run(model, onProgress));
  queue = job.catch(() => {});
  return job;
}

async function run(model, onProgress = () => {}) {
  const ws = start(), t0 = performance.now(), { box, voxel: v } = model, N = model.cells ?? 26, size = N * v;
  let seeds = null, plateW = null, seedN = null;
  if (model.style?.kind === 'rock') {
    const r = await new Promise((ok, no) => { ws[0].onmessage = (e) => ok(e.data); ws[0].onerror = no; ws[0].postMessage({ seeds: 'plant', model: { ...model, seeds: undefined } }); });
    seeds = r.seeds; plateW = r.plateW; seedN = r.seedN;
  }
  for (const w of ws) w.postMessage({ model: { solids: model.solids, bones: model.bones, style: model.style, seeds, seedN }, plateW });
  const todo = [];
  for (let z = box[2]; z < box[5]; z += size) for (let y = box[1]; y < box[4]; y += size) for (let x = box[0]; x < box[3]; x += size) todo.push([x, y, z]);
  const parts = [];
  let next = 0, done = 0;
  await Promise.all(ws.map((w) => new Promise((ok, no) => {
    const give = () => { if (next >= todo.length) return ok(); const id = next++; w.postMessage({ id, at: todo[id], N, v }); };
    w.onmessage = ({ data }) => { if (data.r) parts.push([data.id, data.r]); if (++done % 24 === 0) onProgress(done / todo.length); give(); };
    w.onerror = no;
    give();
  })));
  parts.sort((a, b) => a[0] - b[0]);
  let nv = 0, ni = 0;
  for (const [, p] of parts) { nv += p.P.length / 3; ni += p.I.length; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), wgt = new Uint8Array(nv * 4), bon = new Uint8Array(nv * 4), att = new Float32Array(nv * 4), idx = new Uint32Array(ni), kinds = parts[0]?.[1].K ? new Uint8Array(nv * 12) : null;
  let ov = 0, oi = 0;
  for (const [, p] of parts) {
    pos.set(p.P, ov * 3); nor.set(p.N, ov * 3); wgt.set(p.W, ov * 4); bon.set(p.B, ov * 4); att.set(p.A, ov * 4); if (kinds) kinds.set(p.K, ov * 12);
    for (let i = 0; i < p.I.length; i++) idx[oi + i] = p.I[i] + ov;
    ov += p.P.length / 3; oi += p.I.length;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geometry.setAttribute('aWeight', new THREE.BufferAttribute(wgt, 4, true));
  geometry.setAttribute('aBone', new THREE.BufferAttribute(bon, 4));
  geometry.setAttribute('aInfo', new THREE.BufferAttribute(att, 4));   // open sky, seam, plate, material
  if (kinds) { const ib = new THREE.InterleavedBuffer(kinds, 12); ['aMa', 'aMb', 'aMc'].forEach((n, i) => geometry.setAttribute(n, new THREE.InterleavedBufferAttribute(ib, 4, i * 4, true))); }   // how far each material is from here
  geometry.setIndex(new THREE.BufferAttribute(idx, 1));
  geometry.computeBoundingSphere();
  console.log(`[sculpt] ${model.name}: ${(ni / 3000).toFixed(0)}k triangles, ${seeds ? seeds.length / 4 : 0} plates, ${Math.round(performance.now() - t0)} ms`);
  return { geometry, seeds, plateW };
}
