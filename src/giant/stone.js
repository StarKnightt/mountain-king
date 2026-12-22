// How living stone looks: layered rock, lichen, moss on what faces the sky, and gold light deep in the seams.
import { yields } from '../core/view.js';
import { config } from '../config.js';
import * as THREE from 'three/webgpu';
import { wgslFn, texture, sampler, attribute, varying, Fn, vec3, vec4, float, storage, uniform, transformNormalToView, normalize, mat3, modelWorldMatrix, cross, dFdx, dFdy, Discard, positionWorld, cameraPosition, dot, smoothstep, mix } from 'three/tsl';

/** Bone matrices and the state of every plate, shared by everything that rides on the giant. */
export class Skin {
  constructor(bones, plates = 0) {
    this.count = bones;
    this.data = new Float32Array(bones * 16);
    for (let i = 0; i < bones; i++) for (let k = 0; k < 4; k++) this.data[i * 16 + k * 5] = 1;
    this.attr = new THREE.StorageBufferAttribute(this.data, 16);
    this.mats = storage(this.attr, 'mat4', bones).toReadOnly();
    this.plates = new Float32Array(Math.max(4, plates));
    this.plateAttr = new THREE.StorageBufferAttribute(this.plates, 1);
    this.plateState = storage(this.plateAttr, 'float', this.plates.length).toReadOnly();
  }
  /** Blended bone matrix for a vertex. */
  matrix(bone, weight) {
    const m = this.mats;
    return m.element(bone.x).mul(weight.x).add(m.element(bone.y).mul(weight.y)).add(m.element(bone.z).mul(weight.z)).add(m.element(bone.w).mul(weight.w));
  }
}

// on a small chip the sides that hardly count are not looked up
const detail = wgslFn(((code) => (config.lite ? code.replace(/pow\(abs\(n\), vec3f\([45]\.0\)\)/g, 'max(pow(abs(n), vec3f(5.0)) - 0.06, vec3f(0.0))').replace(/let (a|b|c) = (textureSample\([^;]+\));/g, (_, v, look) => `var ${v} = vec4f(0.5); if (w.${{ a: 'x', b: 'y', c: 'z' }[v]} > 0.0) { ${v} = ${look}; }`).replace(/return (textureSample\([^;]+?\)) \* w\.x \+ (textureSample\([^;]+?\)) \* w\.y \+ (textureSample\([^;]+?\)) \* w\.z;/, (_, a, b, c) => `var o = vec4f(0.0); if (w.x > 0.0) { o += ${a} * w.x; } if (w.y > 0.0) { o += ${b} * w.y; } if (w.z > 0.0) { o += ${c} * w.z; } return o;`) : code))(/* wgsl */`
fn triRock(p: vec3f, n: vec3f, tex: texture_2d<f32>, s: sampler, scale: f32) -> vec4f {
  // returns the bent normal and the height
  var w = pow(abs(n), vec3f(5.0)); w /= (w.x + w.y + w.z);
  let q = p / scale;
  let a = textureSample(tex, s, q.zy); let b = textureSample(tex, s, q.xz + 0.37); let c = textureSample(tex, s, q.xy + 0.71);
  let na = vec3f(0.0, a.y * 2.0 - 1.0, a.x * 2.0 - 1.0); let nb = vec3f(b.x * 2.0 - 1.0, 0.0, b.y * 2.0 - 1.0); let nc = vec3f(c.x * 2.0 - 1.0, c.y * 2.0 - 1.0, 0.0);
  return vec4f(na * w.x + nb * w.y + nc * w.z, a.z * w.x + b.z * w.y + c.z * w.z);
}
fn triSoft(p: vec3f, n: vec3f, tex: texture_2d<f32>, s: sampler, scale: f32) -> vec4f {
  var w = pow(abs(n), vec3f(4.0)); w /= (w.x + w.y + w.z);
  let q = p / scale;
  return textureSample(tex, s, q.zy) * w.x + textureSample(tex, s, q.xz + 0.37) * w.y + textureSample(tex, s, q.xy + 0.71) * w.z;
}
`));

const look = wgslFn(/* wgsl */`
fn stoneLook(p: vec3f, n: vec3f, up: f32, info: vec4f, d1: vec4f, d2: vec4f, s1: vec4f, s2: vec4f, mossy: f32, broke: f32, tone: vec3f, turf: f32, green: f32) -> vec4f {
  // info: open sky, seam, plate, material
  let sky = info.x;
  let seam = info.y;
  // the layers, as they were laid down
  let ly = (p.y + p.x * 0.13 - p.z * 0.08 + (s1.r - 0.5) * 1.5 + (s2.g - 0.5) * 0.12) / 0.46;
  let li = floor(ly);
  let h0 = fract(sin(li * 127.1) * 43758.5453); let h1 = fract(sin((li + 1.0) * 127.1) * 43758.5453);
  let band = mix(h0, h1, smoothstep(0.75, 1.0, fract(ly)));
  var c = mix(vec3f(0.27, 0.245, 0.215), vec3f(0.46, 0.405, 0.335), smoothstep(0.1, 0.9, band));
  c = mix(c, vec3f(0.43, 0.315, 0.205), smoothstep(0.80, 0.93, band) * 0.6);
  c = mix(c, vec3f(0.165, 0.168, 0.182), smoothstep(0.20, 0.06, band) * 0.6);
  // each plate has weathered in its own way
  let ph = fract(sin(info.z * 91.7 + 3.1) * 43758.5453);
  c *= 0.80 + 0.40 * ph;
  c *= tone * mix(1.0, 0.84, step(0.9, mossy));
  // grain and hollows
  let h = d1.w * 0.6 + d2.w * 0.4;
  c *= 0.42 + 1.12 * h;
  c *= mix(vec3f(0.92, 0.97, 1.05), vec3f(1.08, 1.0, 0.90), s2.r);
  // rain has run down the faces
  let streak = smoothstep(0.52, 0.72, s1.a * 0.5 + s2.a * 0.5) * (1.0 - abs(n.y));
  c *= 1.0 - 0.34 * streak;
  // fresh breaks are paler and warmer than the old skin
  c = mix(c, vec3f(0.30, 0.245, 0.19) * (0.45 + 0.9 * h), broke * 0.7);
  // lichen, crusts of pale green and rust
  let li1 = smoothstep(0.60, 0.68, s2.b * 0.55 + s1.g * 0.45) * smoothstep(0.35, 0.8, sky) * (1.0 - broke);
  c = mix(c, vec3f(0.36, 0.385, 0.255) * (0.65 + 0.6 * h), li1 * 0.55);
  let li2 = smoothstep(0.655, 0.70, s2.r * 0.5 + s1.b * 0.5) * smoothstep(0.4, 0.9, sky) * (1.0 - broke);
  c = mix(c, vec3f(0.50, 0.29, 0.075) * (0.6 + 0.7 * h), li2 * 0.6);
  // moss and turf on everything that looks up, thickest where he is most like a hill
  // he is a hill from behind and above, and bare rock in front
  let hill = select(1.0, clamp(smoothstep(10.6, 12.2, p.y) + smoothstep(0.1, -1.2, p.z) * 0.8, 0.0, 1.0) * step(0.9, mossy) + (1.0 - step(0.9, mossy)) * 0.5, turf < 0.5);
  let face = smoothstep(1.35, 1.8, p.z) * smoothstep(10.6, 11.2, p.y) * step(0.9, mossy) * (1.0 - turf);
  let want = green * (0.55 + 0.5 * s2.g) - face * 1.5 * (1.0 - green) + up * 0.75 + n.y * 0.25 + (s1.g - 0.5) * 0.9 + (s2.b - 0.5) * 0.5 + (h - 0.5) * 0.25;
  var moss = smoothstep(0.80 - hill * 0.55, 1.02 - hill * 0.52, want) * (1.0 - broke * (1.0 - green)) * (1.0 - smoothstep(0.55, 0.95, seam));
  moss *= step(0.001, mossy);
  let mc = mix(vec3f(0.050, 0.082, 0.016), vec3f(0.155, 0.195, 0.036), smoothstep(0.25, 0.75, s2.g * 0.6 + d2.w * 0.4)) * (0.55 + 0.9 * d2.w);
  c = mix(c, mc, moss);
  c *= mix(0.62, 1.0, smoothstep(0.0, 0.7, sky));
  c *= 1.0 - 0.52 * smoothstep(0.2, 0.9, seam);
  return vec4f(c, moss);
}
`);

const gold = wgslFn(/* wgsl */`
fn stoneGold(p: vec3f, info: vec4f, s1: vec4f, s2: vec4f, heat: f32, broke: f32, time: f32, heart: vec3f, inner: f32, torn: f32) -> vec3f {
  // light runs through the deepest seams, nearest the heart first
  let near = exp(-max(length((p - vec3f(0.0, 9.9, 0.4)) * vec3f(0.62, 0.42, 1.0)) - 0.4, 0.0) * 0.55);
  let vein = smoothstep(0.62 - near * 0.36 - heat * 0.34, 0.86 - near * 0.30 - heat * 0.34, s1.g * 0.62 + s1.r * 0.38);
  let deep = smoothstep(0.45, 1.0, info.y);
  let pulse = 0.82 + 0.18 * sin(time * 1.7 - length(p - vec3f(0.0, 10.0, 0.0)) * 0.9);
  let limb = 0.22 + 0.78 * near;   // it is brightest about the heart and dies away toward hands and feet
  var e = deep * deep * vein * (0.10 + heat * 1.45 * limb) * pulse;
  // where armour has gone, the light shows through the raw rock itself
  let vb = abs(s2.g * 0.55 + s1.b * 0.45 - 0.5); let raw1 = (1.0 - smoothstep(0.0, 0.022, vb)) + 0.12 * (1.0 - smoothstep(0.0, 0.080, vb));
  let where1 = smoothstep(0.50, 0.64, s1.g * 0.6 + s1.r * 0.4 + near * 0.10); e += broke * (raw1 * where1 * 0.50 + deep * deep * vein * 0.55) * (0.35 + heat * 0.95) * pulse * limb;
  // inside him: dark rock with fine burning veins
  let v1 = 1.0 - smoothstep(0.0, 0.050, abs(s1.g - 0.5 + (s2.g - 0.5) * 0.22)); let v2 = 1.0 - smoothstep(0.0, 0.032, abs(s2.r - 0.47));
  let patch1 = smoothstep(0.46, 0.66, s1.g * 0.6 + s1.b * 0.4 + near * 0.10 + heat * 0.16);
  e = mix(e, (v1 * v1 * 0.7 + v2 * 0.2 * heat) * patch1 * (0.10 + near * 0.35 + heat * 1.25 * (0.35 + 0.65 * limb)) * pulse, inner);
  // between two plates pulled apart: the light he keeps, dim and even, brightest along the veins
  e += torn * (0.05 + (v1 * v1 * 0.8 + v2 * 0.2) * patch1) * (0.12 + heat * 0.30 * limb) * pulse;
  let core = exp(-dot(p - heart, p - heart) * 3.0) * heat;
  e += core * 2.0;
  // old light, the colour of a low sun through honey
  return mix(vec3f(0.84, 0.385, 0.100), vec3f(1.0, 0.565, 0.175), clamp(e * 0.6, 0.0, 1.0)) * min(e, 1.15) * mix(1.5, 1.85, clamp(heat, 0.0, 1.0));
}
`);

/** Material for anything made of this stone. */
export function stoneMaterial({ skin, rock, noise, mossy = 1, tone = [1, 1, 1], scale = 1, heart = [0, -99, 0], skinned = true, time, rigid = null, moving = false, core = false, grew = [0, 0.86, -0.5], bare = false, turf = false, life = null, green = null }) {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.9, metalness: 0 });
  const u = { heat: uniform(0.25), flash: uniform(0), life: life ?? uniform(1) };
  const rest = attribute('position', 'vec3'), rn = attribute('normal', 'vec3'), info = bare ? vec4(0.9, 0, 3, 0) : attribute('aInfo', 'vec4');
  const vRest = varying(rest, 'vRest'), vN = varying(rn, 'vRestN'), vInfo = core ? vec4(varying(info.x, 'vSky').mul(0.5).add(0.45), 0.12, 7, 0) : varying(info, 'vInfo');
  let c0, c1, c2, vBroke = float(0), glow = float(0);
  if (skinned) {
    const M = skin.matrix(attribute('aBone', 'uvec4'), attribute('aWeight', 'vec4'));
    const broke = skin.plateState.element(info.z.max(0).toUint());
    vBroke = varying(broke.mul(info.z.greaterThanEqual(0).select(1, 0)), 'vBroke');
    m.positionNode = Fn(() => {
      const mm = M.toVar();
      // a lost plate leaves the raw rock underneath, a hand's depth further in
      const p = rest.sub(rn.mul(broke.mul(0.2).mul(info.y.oneMinus())));
      return mm.mul(vec4(p, 1)).xyz;
    })();
    c0 = varying(M.element(0).xyz, 'vC0'); c1 = varying(M.element(1).xyz, 'vC1'); c2 = varying(M.element(2).xyz, 'vC2');
  } else if (rigid) {
    ({ c0, c1, c2, broke: vBroke, glow } = rigid(m, rest));
  } else if (moving) {
    c0 = modelWorldMatrix.element(0).xyz; c1 = modelWorldMatrix.element(1).xyz; c2 = modelWorldMatrix.element(2).xyz;
  } else { c0 = vec3(1, 0, 0); c1 = vec3(0, 1, 0); c2 = vec3(0, 0, 1); }
  const tex = texture(rock), noi = texture(noise), s = sampler(tex), sn = sampler(noi);
  const n0 = normalize(vN).toVar();
  const P = vRest.mul(scale);
  const tri = detail, d1 = tri({ p: P, n: n0, tex, s, scale: float(3.3) }).toVar(), d2 = tri({ p: P.zxy, n: n0.zxy, tex, s, scale: float(0.93) }).toVar();
  const soft = wgslFn('fn triSoft2(p: vec3f, n: vec3f, tex: texture_2d<f32>, s: sampler, scale: f32) -> vec4f { return triSoft(p, n, tex, s, scale); }', [detail]);
  const s1 = soft({ p: P, n: n0, tex: noi, s: sn, scale: float(11) }).toVar(), s2 = soft({ p: P, n: n0, tex: noi, s: sn, scale: float(2.7) }).toVar();
  // close to the lens the grain of the rock comes out: chips, pits and hair cracks
  const close = config.lite ? null : smoothstep(15, 4, positionWorld.distance(cameraPosition)).toVar(), d3 = close ? tri({ p: P.yzx, n: n0.yzx, tex, s, scale: float(0.27) }).toVar() : null;
  // the detail normal of d2 was looked up with its axes turned, turn it back
  let grained = n0.add(d1.xyz.mul(0.80)).add(vec3(d2.y, d2.z, d2.x).mul(0.60)); if (close) grained = grained.add(vec3(d3.z, d3.x, d3.y).mul(close).mul(0.62)); const bent = normalize(grained).toVar();
  const world = (v) => normalize(c0.mul(v.x).add(c1.mul(v.y)).add(c2.mul(v.z)));
  const wn0 = world(n0).toVar();
  const L = look({ p: P, n: n0, up: dot(n0, vec3(...grew)), info: vInfo, d1, d2, s1, s2, mossy: float(mossy), broke: vBroke, tone: vec3(...tone), turf: float(turf ? 1 : 0), green: green ?? float(0) }).toVar();
  const seen = close ? L.xyz.mul(mix(float(1), d3.w.mul(1.1).add(0.46), close.mul(0.85))) : L.xyz;
  // where two plates have been pulled apart one sees into him: dark rock and the light it keeps. torn right open, the skin is gone
  const pull = skinned && !core ? cross(dFdx(positionWorld), dFdy(positionWorld)).length().div(cross(dFdx(vRest), dFdy(vRest)).length().max(1e-9)) : float(1), bare1 = smoothstep(0.0, 0.02, vBroke), torn = skinned && !core ? smoothstep(mix(float(1.35), float(2.0), bare1), mix(float(1.9), float(2.8), bare1), pull) : float(0);
  m.colorNode = skinned && !core ? Fn(() => { Discard(pull.greaterThan(2.1).or(vBroke.greaterThan(0.5)));   // where a plate has gone one sees what was inside him
     return mix(seen, vec3(0.060, 0.047, 0.036).mul(d1.w.mul(0.9).add(0.5)), torn); })() : core ? seen.mul(vec3(0.60, 0.55, 0.48)) : seen;
  m.normalNode = transformNormalToView(world(normalize(bent.add(n0.mul(L.w.mul(1.4))))));
  m.roughnessNode = float(0.94).sub(d1.w.mul(0.14)).add(L.w.mul(0.06));
  m.aoNode = vInfo.x.mul(0.85).add(0.15).mul(float(1).sub(vInfo.y.mul(0.55)));
  m.emissiveNode = gold({ p: vRest, info: vInfo, s1, s2, heat: u.heat, broke: rigid ? vBroke.mul(glow).mul(0.45) : vBroke.mul(0.7), time, heart: vec3(...heart), inner: float(core ? 1 : 0), torn }).mul(u.life).add(vec3(1, 0.62, 0.25).mul(u.flash)).add(vec3(1, 0.50, 0.17).mul(glow).mul(s2.x.mul(1.5).pow(10)).mul(1.1));
  m.userData.u = u;
  return yields(m);
}
void mat3;
