// Renderer and post: WebGPU on the discrete GPU, 4x MSAA, ACES tone mapping, bloom only on real light, and
// a light colour grade applied after tone mapping. Fog lives in the atmosphere (scene.fogNode), not here.
// MIT. From The Golden Line (sonnet-next), generalised.
import * as THREE from 'three/webgpu';
import {
  pass, uniform, vec2, vec3, vec4, float, luminance, smoothstep, mix, min, max, renderOutput, Fn, If, pow, screenUV,
} from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';

/**
 * Creates the WebGPU renderer and refuses to run on anything else: a silent WebGL2 fallback looks different
 * and runs slower, so it is reported as an error instead. Logs the adapter once.
 */
export async function createRenderer({ canvas, trackTimestamp = false, exposure = 1, onLost = null } = {}) {
  const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) throw new Error('no-webgpu');
  const requiredLimits = {};
  for (const [key, want] of [['maxSampledTexturesPerShaderStage', 24], ['maxStorageBuffersPerShaderStage', 8], ['maxBufferSize', 512 * 1048576], ['maxStorageBufferBindingSize', 256 * 1048576]]) requiredLimits[key] = Math.min(want, adapter.limits[key]);
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, powerPreference: 'high-performance', trackTimestamp, requiredLimits });
  await renderer.init();
  if (renderer.backend.isWebGPUBackend !== true) {
    renderer.dispose();
    throw new Error('no-webgpu');
  }
  if (onLost) renderer.onDeviceLost = (i) => { renderer._isDeviceLost = true; onLost(i); };
  const info = renderer.backend.device?.adapterInfo;
  console.log(`[gpu] adapter ${info?.vendor ?? 'unknown'} ${info?.architecture ?? ''} ${info?.description ?? ''}`.trim());
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  return renderer;
}

const _size = new THREE.Vector2();
// Bloom at rest: only HDR values well above white bloom (the sun core, lamps, glints), and only a little.
const BLOOM = { strength: 0.2, radius: 0.55, threshold: 1.35 };
// The grade is gentle by design. It finishes a picture that is already right; it cannot rescue a wrong one.
const GRADE = {
  saturation: 1.0,     // 1 = unchanged
  contrast: 1.0,       // around mid grey, in display space
  lift: [0, 0, 0],     // added to the shadows (try a little blue: [0.004, 0.008, 0.02])
  gain: [1, 1, 1],     // multiplies the highlights (try a little warmth: [1.02, 1.0, 0.97])
};

/**
 * The post chain: scene (4x MSAA) → bloom on light sources → tone mapping and sRGB → colour grade.
 * Everything is a uniform, so it can be tuned live (`post.grade.saturation.value = 0.95`).
 */
export function createPost({ renderer, scene, camera, samples = 4, bloom: bloomOptions = {}, grade: gradeOptions = {} }) {
  const scenePass = pass(scene, camera, { samples });
  const color = scenePass.getTextureNode('output');
  // drawn smaller than it is shown: the edges are drawn together again, but never past what stands next to them, so nothing rings
  const texel = uniform(new THREE.Vector2()), crisp = uniform(0), tame = (c) => c.rgb.div(max(c.r, max(c.g, c.b)).add(1));
  const seen = Fn(() => {
    const out = color.sample(screenUV).toVar();
    If(crisp.greaterThan(0), () => {
      const c = tame(out).toVar(), n = tame(color.sample(screenUV.add(vec2(0, texel.y)))).toVar(), s = tame(color.sample(screenUV.sub(vec2(0, texel.y)))).toVar(), e = tame(color.sample(screenUV.add(vec2(texel.x, 0)))).toVar(), w = tame(color.sample(screenUV.sub(vec2(texel.x, 0)))).toVar();
      const k = c.add(c.sub(n.add(s).add(e).add(w).mul(0.25)).mul(crisp)).clamp(min(c, min(min(n, s), min(e, w))), max(c, max(max(n, s), max(e, w)))).toVar();
      out.assign(vec4(k.div(max(float(1).sub(max(k.r, max(k.g, k.b))), 0.004)), out.a));
    });
    return out;
  })().toVar();
  const rest = { ...BLOOM, ...bloomOptions };
  const glow = bloom(color, rest.strength, rest.radius, rest.threshold);   // threshold is linear HDR
  // Caps how much one pixel may give to the bloom, so a few white-hot pixels never blossom into discs.
  const cap = uniform(rest.cap ?? 40);
  glow.highPassFn = ({ input, threshold, smoothWidth }) => {
    const v = luminance(input.rgb);
    const keep = min(float(1), cap.div(max(v, 1e-4)));
    return mix(vec4(0), vec4(input.rgb.mul(keep), input.a), smoothstep(threshold, threshold.add(smoothWidth), v));
  };

  const g = { ...GRADE, ...gradeOptions };
  const grade = {
    saturation: uniform(g.saturation),
    contrast: uniform(g.contrast),
    lift: uniform(new THREE.Vector3(...g.lift)),
    gain: uniform(new THREE.Vector3(...g.gain)),
  };
  // Tone map first, then grade in display space, the way a colourist works on a finished image.
  const finish = (input) => { const mapped = renderOutput(input); return Fn(() => {
    const c = mapped.rgb.toVar();
    const shadows = pow(float(1).sub(luminance(c)).clamp(0, 1), 2);
    c.assign(c.mul(mix(vec3(1), vec3(grade.gain), luminance(c).clamp(0, 1))).add(vec3(grade.lift).mul(shadows)));
    c.assign(c.sub(0.5).mul(grade.contrast).add(0.5));
    c.assign(mix(vec3(luminance(c)), c, grade.saturation));
    return vec4(c.max(0), mapped.a);
  })(); };
  // two ways to the screen, both built while loading: with the glow round bright things, and without
  const make = (node) => { const p = new THREE.RenderPipeline(renderer); p.outputColorTransform = false; p.outputNode = finish(node); return p; };
  const pipeline = make(seen.add(glow)), plain = make(seen); let glows = true;

  return {
    pipeline,
    scenePass,
    bloom: glow,
    grade,
    /** Back to the resting bloom, or a stronger one for a dazzling moment (0..1). */
    setGlare(amount = 0) {
      glow.strength.value = rest.strength + amount * 0.4;
      glow.radius.value = rest.radius + amount * 0.38;
      glow.threshold.value = rest.threshold - amount * 0.68;
    },
    /** Share of the shown size that is really drawn, and whether bright things glow. */
    detail({ res = 1, extra = 1 }) { scenePass.setResolutionScale(res); this.res = res; crisp.value = res < 0.999 ? 0.5 + (1 - res) * 1.6 : 0; glows = !!extra; },
    render: () => { const z = renderer.getDrawingBufferSize(_size), k = scenePass.getResolutionScale(); texel.value.set(1 / Math.max(1, Math.floor(z.x * k)), 1 / Math.max(1, Math.floor(z.y * k))); (glows ? pipeline : plain).render(); },
  };
}
