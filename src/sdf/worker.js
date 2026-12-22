import { Mesher, plantSeeds } from './mesher.js';
let M = null;
onmessage = ({ data }) => {
  if (data.seeds === 'plant') return postMessage({ id: data.id, ...plantSeeds(data.model) });
  if (data.model) { M = new Mesher(data.model); M.plateW = data.plateW; return; }
  const r = M.block(...data.at, data.N, data.v);
  postMessage({ id: data.id, r }, r ? [r.P.buffer, r.N.buffer, r.W.buffer, r.B.buffer, r.A.buffer, r.I.buffer] : []);
};
