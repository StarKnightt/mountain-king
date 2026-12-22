import * as THREE from 'three/webgpu';
import { config } from './config.js';
import { createRenderer, createPost } from './core/renderer.js';
import { World } from './world.js';

const canvas = document.getElementById('view');
const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.12, 14000);

async function main() {
  const renderer = await createRenderer({ canvas, exposure: 0.62 });
  const world = new World(renderer, camera);
  await world.build((f, label) => console.log(`[load] ${Math.round(f * 100)}% ${label} ${Math.round(performance.now())}`));
  const post = createPost({ renderer, scene: world.scene, camera, bloom: { strength: 0.16, radius: 0.6, threshold: 1.6 }, grade: { saturation: 1.04, contrast: 1.03 } });
  const resize = () => {
    let w = innerWidth * Math.min(devicePixelRatio, config.maxDpr), h = innerHeight * Math.min(devicePixelRatio, config.maxDpr);
    const k = Math.min(1, Math.sqrt(config.maxPixels / (w * h)));
    renderer.setPixelRatio(1);
    renderer.setSize(Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k)), false);
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    world.lighting.cameraChanged();
  };
  resize(); addEventListener('resize', resize);
  const done = () => renderer.backend.device.queue.onSubmittedWorkDone();
  const place = (p) => { camera.position.set(p[0], p[1], p[2]); camera.fov = p[6] ?? 50; camera.updateProjectionMatrix(); camera.lookAt(p[3], p[4], p[5]); camera.updateMatrixWorld(); world.lighting.cameraChanged(); };
  const draw = (t, dt) => { world.update(t, dt); world.lighting.beforeRender(); post.render(); };
  let live = !config.params.has('hold');
  window.__mk = {
    THREE, renderer, world, post, camera, ready: true,
    async still(t, pose) { live = false; for (let i = 2; i >= 0; i--) { place(pose); draw(t - i / 60, 1 / 60); await done(); } },
    async bench(t, pose, n = 90) {
      live = false; place(pose); const fl = []; let at = t;
      const run = async (k) => { for (let i = 0; i < k; i++, at += 1 / 60) { draw(at, 1 / 60); fl.push(done()); if (fl.length > 2) await fl.shift(); } await Promise.all(fl.splice(0)); };
      await run(20); const s = performance.now(); await run(n); return (performance.now() - s) / n;
    },
    place, draw, done,
  };
  place([0, 1.8, 34, 0, 6, -20, 50]);
  let last = performance.now(), t = 0;
  renderer.setAnimationLoop(() => { const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; if (live) { t += dt; draw(t, dt); } });
}
main().catch((e) => { console.error(e); window.__mkError = String(e.stack || e); });
