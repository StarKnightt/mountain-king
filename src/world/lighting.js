// The one sun (cascaded shadow maps) and the sky fill. Every shadow, highlight and fog tint follows the same sun
// direction as the sky, because the direction comes from the atmosphere. Materials may set
// `userData.horizonNode`, a 0..1 factor for baked shadows of distant hills, applied on top of the cascades.
// MIT. From The Golden Line (sonnet-next).
import * as THREE from 'three/webgpu';
import { Fn, vec4, BasicShadowFilter } from 'three/tsl';
import { CSMShadowNode } from 'three/addons/csm/CSMShadowNode.js';
import { LAYER } from '../lib/globals.js';
import { SUN } from './sun.js';

/**
 * @param splits     far edge of each shadow cascade in metres (the last one is the shadow distance)
 * @param mapSize    shadow map size per cascade
 * @param plain      for small chips: one look into the shadow map per point, no blending between cascades
 * @param margin     how far behind the view the sun may cast from: at a low sun a tree casts ~10x its height
 */
export function createLighting({ scene, camera, renderer, splits = [14, 40, 110, 320], mapSize = 2048, margin = 260, plain = false }) {
  const SPLITS = [...splits]; let near0 = splits[0], turns = [1, 1, 2, 4];
  const MAX_FAR = splits[splits.length - 1];
  const sun = new THREE.DirectionalLight(0xffffff, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(mapSize, mapSize);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 1400;       // must exceed lightMargin + the depth of the widest cascade
  sun.shadow.bias = -0.000018;
  sun.shadow.normalBias = 0;
  sun.shadow.radius = 1.6;
  scene.add(sun, sun.target);
  sun.shadow.camera.layers.enable(LAYER.NO_REFLECT);

  const csm = new CSMShadowNode(sun, {
    cascades: SPLITS.length,
    maxFar: MAX_FAR,
    mode: 'custom',
    lightMargin: margin,
    customSplitsCallback: (count, near, far, target) => {
      for (const [i, split] of SPLITS.entries()) target.push(Math.min(1, (i === 0 ? near0 : split) / far));
    },
  });
  csm.fade = !plain;
  csm._init({ camera, renderer });    // pin the cascades to the one cinematic camera

  sun.shadow.shadowNode = Fn((builder) => {
    const horizon = builder.material.userData?.horizonNode;
    const cascaded = vec4(csm);
    return horizon ? cascaded.mul(vec4(horizon, horizon, horizon, 1)) : cascaded;
  })();

  csm.lights.forEach((light, i) => { light.shadow.autoUpdate = false; light.shadow.normalBias = [0.012, 0.03, 0.07, 0.18][i] ?? 0.18; });
  // Long low-sun shadows are cast from far off, so the cascades that carry them get a softer edge.
  csm.lights.forEach((light, i) => { light.shadow.radius = [1.6, 2.9, 2.4, 2.5][i] ?? 2.5; });

  if (plain) csm.lights.forEach((light) => { light.shadow.filterNode = BasicShadowFilter; });   // one look, smoothed by the card itself, instead of five

  const hemi = new THREE.HemisphereLight(0x9db8de, 0x8c6e48, 0.9);
  scene.add(hemi);
  return {
    sun,
    csm,
    hemi,
    apply({ sunColor, sky, ground, fill, env }) {
      sun.position.set(...SUN).multiplyScalar(600);
      sun.target.position.set(0, 0, 0);
      sun.color.setRGB(...sunColor); sun.intensity = 1;
      hemi.color.setRGB(...sky); hemi.groundColor.setRGB(...ground); hemi.intensity = fill;
      scene.environmentIntensity = env;
    },
    /** Once per frame, before rendering, so extra cameras (a water mirror) don't redraw the cascades. */
    beforeRender() {
      // the near ground every frame, the far ground in turns; after a cut all of it at once
      const cut = camera.position.distanceToSquared(this.eye ??= camera.position.clone().addScalar(99)) > 4; this.eye.copy(camera.position); const f = (this.frame = (this.frame ?? 0) + 1);
      csm.lights.forEach((light, i) => { light.shadow.needsUpdate = cut || f % turns[i] === (i === 3 ? 1 % turns[i] : 0); });
    },
    /** 0 as built, 1 and 2: coarser maps, a shorter reach, the far ground less often. */
    detail(n) {
      const size = Math.max(512, Math.round(mapSize * [1, 0.75, 0.5][n])), far = [1, 0.62, 0.42][n]; turns = [[1, 1, 2, 4], [1, 2, 4, 8], [1, 2, 6, 12]][n]; for (const [i, x] of splits.entries()) SPLITS[i] = i ? Math.max(x * far, SPLITS[i - 1] * 1.6) : x; csm.maxFar = SPLITS[SPLITS.length - 1];
      for (const l of csm.lights) l.shadow.mapSize.set(size, size); csm.updateFrustums(); this.eye?.addScalar(99);
    },
    /** How far the finest shadow has to reach: less when the eye is close to the warrior. In steps, so that it never swims. */
    closeness(d) { const w = d < 2.2 ? 3.4 : d < 3.6 && near0 < 5 ? 3.4 : d < 7.5 ? 10 : SPLITS[0]; if (w !== near0) { near0 = w; csm.updateFrustums(); this.eye?.addScalar(99); } },
    /** Call after the camera's fov, aspect or near/far change (a cut, a resize). */
    cameraChanged() {
      csm.updateFrustums();
    },
  };
}
