// Nothing stands between the eye and the warrior: what does is drawn full of holes, softly, for as long as it is in the way.
// What comes closer to the eye than an arm's length thins out too, so that no stone ever flies through the picture.
import * as THREE from 'three/webgpu';
import { uniform, wgslFn, positionWorld, screenCoordinate, bool } from 'three/tsl';

/** eye, to: the eye and his chest, as drawn; k: how much is in the way (0..1); near: 1 while the eye follows him; wide: how wide the way is kept open. */
export const view = { eye: uniform(new THREE.Vector3()), to: uniform(new THREE.Vector3(0, 0, 1)), k: uniform(0), near: uniform(0), wide: uniform(1) };
const solid = wgslFn(/* wgsl */`
fn solidHere(p: vec3f, eye: vec3f, to: vec3f, k: f32, near: f32, px: vec2f, wide: f32) -> bool {
  let q = p - eye; var a = near * (1.0 - smoothstep(0.45, 1.20, length(q)));
  if (k > 0.004) {
    let d = to - eye; let L = max(length(d), 0.1); let n = d / L; let t = dot(q, n); var o = q - n * t; o.y *= 0.70;
    let R = mix(0.45, 1.20, clamp(t / L, 0.0, 1.0)) * wide;
    let end1 = mix(0.55, -0.85, smoothstep(0.5, 0.8, wide));   // a blade on his very neck is opened right up to him
    a = max(a, k * 0.96 * (1.0 - smoothstep(L + end1, L + end1 + 0.47, t)) * (1.0 - smoothstep(R * 0.80, R * 1.55, length(o))) * step(0.0, t));
  }
  return fract(52.9829189 * fract(dot(floor(px), vec2f(0.06711056, 0.00583715)))) >= a;
}`);
/** Makes a material step aside. Its shadow stays whole. */
export function yields(m) { m.maskNode = solid({ p: positionWorld, eye: view.eye, to: view.to, k: view.k, near: view.near, px: screenCoordinate.xy, wide: view.wide }); m.maskShadowNode = bool(true); return m; }
