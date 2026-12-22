import * as THREE from 'three/webgpu';
import { config } from './config.js';
import { createRenderer, createPost } from './core/renderer.js';
import { World } from './world.js';
import { LAYER } from './lib/globals.js';
import { Duel } from './fight/duel.js';
import { Auto } from './fight/auto.js';
import { createUI, showFallback, hideAll } from './ui/ui.js';
import { runGame } from './ui/game.js';
import { Score } from './audio/score.js';

const canvas = document.getElementById('view');
const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.12, 14000);

camera.layers.enable(LAYER.NO_REFLECT);

async function main() {
  const bare = !config.hud || config.params.has('check'), ui = bare ? null : createUI(); if (bare) hideAll();
  if (!navigator.gpu || !(await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }))) { showFallback(); return; }
  const renderer = await createRenderer({ canvas, exposure: 0.88 });
  const world = new World(renderer, camera);
  await world.build((f, label) => { ui?.loading(f * 0.94, label); if (bare) console.log(`[load] ${Math.round(f * 100)}% ${label} ${Math.round(performance.now())}`); });
  const post = createPost({ renderer, scene: world.scene, camera, bloom: { strength: 0.16, radius: 0.6, threshold: 1.6 }, grade: { saturation: 0.95, contrast: 1.10 } });
  let ease = 1;   // below 1 when this machine cannot hold sixty
  const resize = () => {
    let w = innerWidth * Math.min(devicePixelRatio, config.maxDpr), h = innerHeight * Math.min(devicePixelRatio, config.maxDpr);
    const k = Math.min(1, Math.sqrt(config.maxPixels / (w * h))) * ease;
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
  window.__mk.ready = false;
  const play = { fight: null, check: null, t: 0 };
  /** One frame of the piece, in fixed or real steps. */
  const step = (dt, show = true) => { const F = play.fight, d = F.update(dt); play.check.film(dt); play.t += d; world.lighting.cameraChanged(); if (show) draw(play.t, d); else world.update(play.t, d); if (play.score) { play.score.frame(F, play.check, play.t, play.heard); play.heard += dt; } };
  /** From here on every step is also written down as sound. */
  const listen = () => { play.score = new Score(camera); play.heard = 0; play.fight.on = (n, p, v) => play.score.hear(n, p, v); return play.score; };
  const begin = ({ intro = true, pilot = null, quiet = false } = {}) => { if (!play.fight) { play.fight = world.begin(); world.marks.cut(0, 0, 1, 1, 1, 1); world.marks.update(0); }   // the torn-earth pass is built now, not at the first step
    play.fight.reset({ awake: !intro }); play.check = new Duel(play.fight, { pilot: pilot ?? new Auto({ skill: 1 }), intro, quiet }); if (!quiet || play.t > 1e4) play.t = 0; };
  /** A fight without pictures, as fast as the machine can think: how hard is he? */
  const sim = ({ skill = 0.7, max = 420 } = {}) => { begin({ intro: false, pilot: new Auto({ skill }) }); const F = play.fight, C = play.check; let t = 0; while (t < max && !['lost', 'climb'].includes(C.mode)) { F.update(1 / 60); world.rubble.update(1 / 60); t += 1 / 60; } return { end: C.mode, t: +F.t.toFixed(0), hp: Math.round(F.hp), stone: Math.round(F.stone), ...C.count, by: C.log.filter((l) => /HURT/.test(l[1])).map((l) => l[1].slice(5)).join(' '), moves: C.log.map((l) => l[1]).filter((n) => /^(smash|sweep|combo|stomp|grab|throw|leap)$/.test(n)).length }; };
  Object.assign(window.__mk, { play, step, begin, sim, listen }); if (config.params.has('check')) begin();
  else if (!config.params.has('hold')) { ui?.loading(0.96, 'warm'); await warm(); }
  place([0, 1.8, 34, 0, 6, -20, 50]);
  // fixed cameras for the world-check tool
  const looks = { valley: [[2.1, 1.4, 17.1, 0.2, 5.2, -14, 50], 0], river: [[20, 2.2, 14, 34, 1.2, -16, 50], 0], gate: [[-1, 1.7, 22, -4, 3.4, 40, 50], 0], awake: [[3.2, 1.0, 13.5, 0.5, 6.6, -14, 52], 13.2], fight: [null, 20.55] };
  window.__worldTaste = { ready: true, cameras: Object.keys(looks), async setCamera(n) { const [p, at] = looks[n]; live = false; begin(); for (let i = 0; i < Math.max(2, at * 60); i++) { step(1 / 60, false); if (i % 20 === 0) await done(); } if (p) place(p); for (let i = 0; i < 3; i++) { draw(play.t + i / 60, 1 / 60); await done(); } }, setTimeScale() { live = true; } };
  /** Draws one of everything behind the loader, so that no picture has to wait for a shader later. */
  async function warm() {
    begin({ intro: true }); const F = play.fight, V = THREE.Vector3; for (let i = 0; i < 3; i++) { step(1 / 60); await done(); } begin({ intro: false }); world.growth.bloom.value = 1; const up = new V(0, 1, 0), p = new V(0, 2, 4);
    for (let k = 0; k < 8; k++) F.fx.burst(k, 3, p, 1, up, 2, 1, 1, 0.1, {}); F.fx.strike(p, up, up, 1); F.fx.parry(p, up); F.fx.ring(p, 6, 1, 3, 1, 1); F.king.play('smash'); F.king.act.t = 1.55; F.hero.play('cut1', 0); F.hero.act.t = 0.2; for (const n of Object.keys(world.rubble.kinds)) world.rubble.add(n, { p, size: 0.2, glow: 1, fresh: 1 }); for (let i = 0; i < 8; i++) { step(1 / 60); await done(); } F.shedArmour(); for (let i = 0; i < 4; i++) { step(1 / 60); await done(); }
    begin({ quiet: true }); for (let i = 0; i < 2; i++) { step(1 / 60); await done(); }
  }
  let game = null; if (ui) { ui.loading(1, 'done'); await new Promise((r) => setTimeout(r, 900)); game = runGame({ ui, canvas, api: { begin, step, play, camera, world } }); Object.assign(window.__mk, { game, ui }); } else if (!config.params.has('hold') && !config.params.has('check')) begin();
  window.__mk.ready = true;
  // the resolution gives way before the frame rate does
  let slow = 0, calm = 0; const pace = (ms) => { if (ms > 19.5) { slow += ms; calm = 0; } else { slow = Math.max(0, slow - ms * 0.6); calm += ms; } if (slow > 1600 && ease > 0.62) { ease = Math.max(0.6, ease * 0.87); slow = 0; resize(); console.log('[pace] resolution', ease.toFixed(2)); } };
  let last = performance.now(), t = 0;
  renderer.setAnimationLoop(() => { const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; if (!live) return; if (game) { if (game.mode === 'play') pace(dt * 1000); return game.frame(dt); } if (play.check) step(dt); else { t += dt; draw(t, dt); } });
}
main().catch((e) => { console.error(e); window.__mkError = String(e.stack || e); });
