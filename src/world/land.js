// Ground and mountains in one sheet: rings round the middle of the arena, a hand wide at your feet, a street wide on the peaks.
import * as THREE from 'three/webgpu';
import { wgslFn, texture, sampler, positionWorld, cameraPosition, attribute, transformNormalToView, vec3, float, normalize, positionLocal, dot, pow, max, diffuseColor, Fn, vec2, smoothstep } from 'three/tsl';
import LandWorker from './land.worker.js?worker&inline';
import { SunlitGroundMaterial } from '../lib/groundlight.js';
import { smoothstep as ss, lerp } from '../lib/core.js';
import { nearHeight, growth, riverDist } from './ground.js';
import { SUN } from './sun.js';
import { meadowTint } from './meadow.js';
import { config } from '../config.js';

const SIZE = 18000, N = 1024;
export const NEAR = 220;               // metres covered by the near map

const groundCol = wgslFn(/* wgsl */`
fn groundCol(wp: vec3f, cam: vec3f, nn: vec3f, far: texture_2d<f32>, near: texture_2d<f32>, noi: texture_2d<f32>, s: sampler, scar: texture_2d<f32>) -> vec4f {
  let xz = wp.xz;
  let r = length(xz);
  let dist = length(wp - cam);
  let inf = textureSampleLevel(far, s, xz / 18000.0 + 0.5, 0.0);
  let n32 = textureSample(noi, s, xz / 37.0);
  let n8 = textureSample(noi, s, xz / 9.0);
  let n2 = textureSample(noi, s, xz / 2.3);
  let turned = vec2f(xz.x + xz.y * 2.0, xz.x * 2.0 - xz.y);
  let tA = textureSample(noi, s, turned / 420.0);
  let tB = textureSample(noi, s, turned / 2600.0);
  let nr = textureSample(near, s, xz / 220.0 + 0.5);
  let isNear = 1.0 - smoothstep(80.0, 105.0, r);
  var grow = mix(1.0, nr.y, isNear);
  let wet = nr.z * isNear;

  // meadow: three greens and some straw, in drifts
  var g = meadowTint(xz, noi, s);
  let lod = smoothstep(20.0, 260.0, dist);
  g *= 0.72 + 0.56 * mix(n8.g * 0.5 + n2.b * 0.5, tB.b, lod);
  // close by, this is what lies between the blades: old stalks and shade
  let under = vec3f(0.070, 0.082, 0.026) * (0.55 + n2.g * 0.9);
  g = mix(under, g, smoothstep(9.0, 60.0, dist));

  // bare earth and the stones of the river, where the turf leaves them open
  let shut = smoothstep(0.12, 0.6, grow + (n2.b - 0.5) * 0.4); var c = g;
  if (shut < 0.999) {
  var soil = mix(vec3f(0.155, 0.108, 0.066), vec3f(0.235, 0.180, 0.118), n2.r) * (0.62 + 0.7 * n8.b);
  let peb = textureSample(noi, s, xz / 5.1).a;
  let peb2 = textureSample(noi, s, xz / 2.05 + 0.3).a;
  let stone = mix(vec3f(0.26, 0.245, 0.22), vec3f(0.40, 0.37, 0.32), fract(n8.r * 7.0)) * (0.45 + 0.9 * smoothstep(0.75, 0.15, min(peb, peb2)));
  soil = mix(soil, stone, clamp(wet * 1.3 + smoothstep(0.6, 0.8, n8.r) * 0.35, 0.0, 1.0));
  soil *= 1.0 - 0.38 * smoothstep(0.45, 0.95, wet);
  c = mix(soil, g, shut); }

  // the mountains: turf, then forest in the lower folds, bare rock where it is steep, snow on what holds it
  let h = wp.y;
  let steep = 1.0 - nn.y;
  let mt = smoothstep(120.0, 420.0, r);
  if (mt > 0.0) {
    let hz = textureSample(noi, s, xz / 900.0);
    let fine = textureSample(noi, s, vec2f(xz.x + xz.y, h * 1.7) / 330.0);
    let fine2 = textureSample(noi, s, vec2f(xz.x - xz.y, h * 1.4) / 95.0);
    let band = textureSample(noi, s, vec2f((xz.x + xz.y) / 1900.0, h / 210.0)).g;
    var rock = mix(vec3f(0.205, 0.185, 0.165), vec3f(0.35, 0.315, 0.27), band) * (0.5 + 0.55 * fine.g + 0.45 * fine2.b);
    rock = mix(rock, vec3f(0.12, 0.13, 0.15), smoothstep(0.55, 0.75, fine.r) * 0.5);
    let edge = (fine.b - 0.5) * 0.12 + (hz.g - 0.5) * 0.18;
    let isRock = smoothstep(0.205, 0.275, steep + edge + (fine2.r - 0.5) * 0.10 + smoothstep(420.0, 900.0, h) * 0.12);
    // woods: closed canopy with clearings, thinning out toward the tree line
    let wood = smoothstep(0.46, 0.56, hz.r * 0.55 + tA.g * 0.45 + smoothstep(20.0, 120.0, h) * 0.10 - smoothstep(330.0, 560.0, h + hz.g * 160.0) * 0.8 - (1.0 - smoothstep(6.0, 45.0, h)) * 0.6);
    let crowns = 0.45 + 1.0 * n32.a * (0.6 + 0.8 * n8.g);
    let canopy = mix(vec3f(0.020, 0.040, 0.016), vec3f(0.050, 0.078, 0.022), tB.g) * crowns;
    // on the open turf: worn paths of paler grass, low bushes and grey stones, all small
    let open1 = 1.0 - smoothstep(500.0, 1500.0, dist); let bush = smoothstep(0.30, 0.16, n32.a + (hz.r - 0.5) * 0.5) * smoothstep(0.40, 0.60, fine2.g); let stones1 = smoothstep(0.10, 0.05, n8.a) * smoothstep(0.52, 0.66, fine2.b);
    var gm = g * (0.80 + 0.45 * fine2.g); gm = mix(gm, vec3f(0.036, 0.062, 0.020) * (0.6 + 0.9 * n8.g), bush * 0.85 * open1); gm = mix(gm, vec3f(0.33, 0.31, 0.27), stones1 * 0.7 * open1);
    var m = mix(gm, canopy, wood * (1.0 - isRock * 0.8));
    m = mix(m, rock, isRock * (1.0 - wood * 0.35));
    let snowLine = 760.0 + (hz.g - 0.5) * 420.0 + (fine.r - 0.5) * 260.0;
    let snow = smoothstep(snowLine - 60.0, snowLine + 130.0, h) * (1.0 - smoothstep(0.30, 0.52, steep + (fine.b - 0.5) * 0.24 - smoothstep(900.0, 2100.0, h) * 0.12));
    m = mix(m, vec3f(0.80, 0.83, 0.88), snow);
    c = mix(c, m, mt);
    c *= mix(1.0, 0.45 + 0.55 * inf.a, mt);
  }

  // what the fight has done to it
  let inside = step(max(abs(xz.x), abs(xz.y)), 63.5); if (inside < 0.5) { return vec4f(c, grow); }
  let sc = scarSoft(scar, s, xz + (vec2f(n2.g, n2.b) - 0.5) * 0.16); if (max(sc.r, sc.g) < 0.004) { return vec4f(c, grow); }
  let crumb = textureSample(noi, s, xz / 0.61); let torn0 = sc.r * inside; let torn = smoothstep(0.20, 0.66, torn0 + ((n2.b - 0.5) * 0.45 + (crumb.g - 0.5) * 0.22) * smoothstep(0.02, 0.2, torn0));
  var fresh = mix(vec3f(0.150, 0.094, 0.052), vec3f(0.262, 0.178, 0.104), n2.g * 0.6 + crumb.g * 0.4) * (0.74 + 0.60 * n8.b);
  // turned over: small stones, and pale roots torn out of the turf
  let pb = textureSample(noi, s, xz / 1.15 + 0.17).a; fresh = mix(fresh, vec3f(0.33, 0.295, 0.245) * (0.7 + 0.6 * crumb.r), smoothstep(0.22, 0.13, pb) * step(0.52, n8.r + crumb.b * 0.12) * 0.9);
  let rt = abs(textureSample(noi, s, vec2f(xz.x * 0.9 + xz.y * 0.5, xz.y * 0.9 - xz.x * 0.5) / vec2f(0.85, 2.4)).g - 0.5); fresh = mix(fresh, vec3f(0.36, 0.275, 0.170), smoothstep(0.016, 0.006, rt) * smoothstep(0.45, 0.65, n8.g) * 0.7 * (1.0 - smoothstep(12.0, 26.0, dist)));
  // round the wound the turf is strewn with earth
  c = mix(c, fresh * 0.92, smoothstep(0.02, 0.40, torn0) * smoothstep(0.40, 0.62, crumb.b) * 0.75); c = mix(c, fresh, torn);
  let crack = sc.g * inside;
  c = mix(c, vec3f(0.050, 0.031, 0.018) * (0.7 + 0.6 * n2.g), 0.88 * smoothstep(0.26, 0.70, crack));
  let gr = grow * (1.0 - torn) * (1.0 - smoothstep(0.25, 0.6, crack));
  return vec4f(c, gr);
}
// the map of wounds, read smoothly: no steps from one of its points to the next
fn scarSoft(t: texture_2d<f32>, s: sampler, xz: vec2f) -> vec4f {
  let p = (xz / 128.0 + 0.5) * 2048.0 - 0.5; let i = floor(p); let f = p - i; let w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0; let w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0; let w3 = f * f * f / 6.0; let w2 = 1.0 - w0 - w1 - w3;
  let g0 = w0 + w1; let g1 = w2 + w3; let h0 = (i - 0.5 + w1 / g0) / 2048.0; let h1 = (i + 1.5 + w3 / g1) / 2048.0;
  return (textureSampleLevel(t, s, h0, 0.0) * g0.x + textureSampleLevel(t, s, vec2f(h1.x, h0.y), 0.0) * g1.x) * g0.y + (textureSampleLevel(t, s, vec2f(h0.x, h1.y), 0.0) * g0.x + textureSampleLevel(t, s, h1, 0.0) * g1.x) * g1.y;
}
`, [meadowTint]);

const groundNor = wgslFn(/* wgsl */`
fn groundNor(wp: vec3f, cam: vec3f, n0: vec3f, far: texture_2d<f32>, slo: texture_2d<f32>, s: sampler, scar: texture_2d<f32>) -> vec3f {
  let xz = wp.xz;
  let r = length(xz);
  let dist = length(wp - cam);
  let inf = textureSample(far, s, xz / 18000.0 + 0.5);
  let mt = smoothstep(250.0, 700.0, r);
  var n = n0;
  let fn3 = vec3f(inf.x * 2.0 - 1.0, 0.0, inf.y * 2.0 - 1.0);
  let mn = vec3f(fn3.x, sqrt(max(1.0 - fn3.x * fn3.x - fn3.z * fn3.z, 0.02)), fn3.z);
  n = normalize(mix(n, mn, mt));
  let near = 1.0 - smoothstep(20.0, 120.0, dist);
  if (near > 0.0) { let a = textureSample(slo, s, xz / 6.0).xy - 0.5; let b = textureSample(slo, s, xz / 1.4).xy - 0.5; n += vec3f(a.x, 0.0, a.y) * 0.7 * near + vec3f(b.x, 0.0, b.y) * 0.8 * near * (1.0 - smoothstep(6.0, 30.0, dist)); }
  let rough = mt * (0.5 + 1.6 * smoothstep(0.08, 0.35, 1.0 - n.y));
  if (mt > 0.0) { let m1 = textureSample(slo, s, vec2f(xz.x + xz.y, xz.y - xz.x) / 700.0).xy - 0.5; let m2 = textureSample(slo, s, xz / 160.0).xy - 0.5; n += (vec3f(m1.x, 0.0, m1.y) * 1.1 + vec3f(m2.x, 0.0, m2.y) * 0.8 * (1.0 - smoothstep(1500.0, 5000.0, dist))) * rough; }
  // edges of cracks and gouges
  let e = 0.07 / 128.0;
  let uv = xz / 128.0 + 0.5;
  let inside = step(max(abs(xz.x), abs(xz.y)), 63.0) * (1.0 - smoothstep(20.0, 60.0, dist));
  if (inside < 0.001) { return normalize(n); }
  let h0 = textureSampleLevel(scar, s, uv, 0.0);
  let hx = textureSampleLevel(scar, s, uv + vec2f(e, 0.0), 0.0);
  let hz = textureSampleLevel(scar, s, uv + vec2f(0.0, e), 0.0);
  n += vec3f((hx.g - h0.g) * 1.6 - (hx.b - h0.b) * 2.2, 0.0, (hz.g - h0.g) * 1.6 - (hz.b - h0.b) * 2.2) * inside;
  return normalize(n);
}
`);

export class Land {
  async raise(onProgress = () => {}) {
    const w = new LandWorker();
    const { H, info } = await new Promise((ok, no) => { w.onmessage = ({ data }) => (data.H ? ok(data) : onProgress(data.p)); w.onerror = no; w.postMessage({ n: N, size: SIZE }); });
    w.terminate();
    this.H = H;
    const t = new THREE.DataTexture(info, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = config.lite ? 2 : 8; t.needsUpdate = true;
    this.farMap = t;
    // near map: height, growth, how wet; read by grass, water and dust
    const M = 640, near = new Uint16Array(M * M * 4), hf = THREE.DataUtils.toHalfFloat;
    for (let j = 0, q = 0; j < M; j++) for (let i = 0; i < M; i++, q += 4) {
      const x = ((i + 0.5) / M - 0.5) * NEAR, z = ((j + 0.5) / M - 0.5) * NEAR;
      near[q] = hf(this.heightAt(x, z)); near[q + 1] = hf(growth(x, z)); near[q + 2] = hf(1 - ss(1.2, 4.2, riverDist(x, z) - 3.4)); near[q + 3] = hf(1);
    }
    this.nearMap = new THREE.DataTexture(near, M, M, THREE.RGBAFormat, THREE.HalfFloatType);
    this.nearMap.magFilter = this.nearMap.minFilter = THREE.LinearFilter; this.nearMap.needsUpdate = true;
  }

  far(x, z) {
    const n = N, u = (x / SIZE + 0.5) * n - 0.5, v = (z / SIZE + 0.5) * n - 0.5, i = Math.min(n - 2, Math.max(0, Math.floor(u))), j = Math.min(n - 2, Math.max(0, Math.floor(v))), fx = u - i, fy = v - j, q = j * n + i, H = this.H;
    return lerp(lerp(H[q], H[q + 1], fx), lerp(H[q + n], H[q + n + 1], fx), fy);
  }
  heightAt = (x, z) => {
    const r = Math.hypot(x, z);
    if (r < 90) return nearHeight(x, z);
    return lerp(nearHeight(x, z), this.far(x, z), ss(110, 420, r));
  };
  normalAt(x, z, out = new THREE.Vector3(), e = 0.4) {
    const h = this.heightAt;
    return out.set(h(x - e, z) - h(x + e, z), 2 * e, h(x, z - e) - h(x, z + e)).normalize();
  }

  mesh({ textures, scar }) {
    const seg = config.lite ? 576 : 1152, fine = config.lite ? 0.6 : 0.34, wider = config.lite ? 0.028 : 0.0165, radii = [0];
    for (let r = 0.3; r < 8800; ) { radii.push(r); r += r < 58 ? fine : fine + (r - 58) * wider; }
    const rows = radii.length, pos = new Float32Array(rows * (seg + 1) * 3), nor = new Float32Array(pos.length), idx = new Uint32Array((rows - 1) * seg * 6);
    const v = new THREE.Vector3();
    for (let j = 0, o = 0; j < rows; j++) for (let i = 0; i <= seg; i++, o += 3) {
      const a = (i / seg) * Math.PI * 2, x = Math.cos(a) * radii[j], z = Math.sin(a) * radii[j];
      pos[o] = x; pos[o + 1] = this.heightAt(x, z); pos[o + 2] = z;
      if (radii[j] < 900) { this.normalAt(x, z, v, Math.max(0.3, radii[j] * 0.006)); nor[o] = v.x; nor[o + 1] = v.y; nor[o + 2] = v.z; } else nor[o + 1] = 1;
    }
    for (let j = 0, k = 0; j < rows - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; idx[k++] = a; idx[k++] = a + 1; idx[k++] = b; idx[k++] = a + 1; idx[k++] = b + 1; idx[k++] = b; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));

    const m = new SunlitGroundMaterial({ roughness: 1, metalness: 0 });
    const far = texture(this.farMap), near = texture(this.nearMap), noi = texture(textures.noise), slo = texture(textures.normal), sc = scar;
    const n0 = normalize(attribute('normal', 'vec3'));
    const nn = groundNor({ wp: positionWorld, cam: cameraPosition, n0, far, slo, s: sampler(noi), scar: sc }).toVar();
    const col = groundCol({ wp: positionWorld, cam: cameraPosition, nn, far, near, noi, s: sampler(noi), scar: sc }).toVar();
    m.colorNode = col.xyz;
    m.normalNode = transformNormalToView(nn);
    m.roughnessNode = float(1);
    // grass stands up and catches the low sun on its sides
    const isGrass = col.w.mul(smoothstep(700, 200, positionWorld.xz.length()));
    m.sunlit.lift = isGrass.mul(0.34).add(0.06);
    m.sunlit.specular = float(0.08);
    const toEye = normalize(cameraPosition.sub(positionWorld));
    m.sunlit.glow = diffuseColor.rgb.mul(pow(max(dot(toEye.negate(), vec3(...SUN)), 0), 4).mul(isGrass).mul(0.12));
    m.userData.horizonNode = smoothstep(0.15, 0.85, far.sample(positionWorld.xz.div(SIZE).add(0.5)).z).max(smoothstep(500, 260, positionWorld.xz.length()));
    const mesh = new THREE.Mesh(g, m);
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.name = 'land';
    return mesh;
  }
}
void Fn; void vec2; void positionLocal;
