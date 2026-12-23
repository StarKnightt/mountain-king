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
import { Between, STEP } from './core/between.js';
import { seed, aside } from './core/chance.js';
import { Notes, row } from './core/notes.js';
import { Player } from './fight/player.js';
import { Pace, STEPS, strength } from './core/pace.js';

const canvas = document.getElementById('view');
const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.12, 14000);

camera.layers.enable(LAYER.NO_REFLECT);

/** What the page keeps while it loads itself again after the graphics card was taken away. */
const LOST = 'mountain-king:lost', session = { get() { try { return JSON.parse(sessionStorage.getItem(LOST)) ?? null; } catch { return null; } }, set(o) { try { o ? sessionStorage.setItem(LOST, JSON.stringify(o)) : sessionStorage.removeItem(LOST); } catch {} } };

async function main() {
  const bare = !config.hud || config.params.has('check'), phone = matchMedia('(pointer: coarse) and (hover: none)').matches; if (!bare && phone) return showFallback('phone');
  const ui = bare ? null : createUI(); if (bare) hideAll(); await new Promise((r) => setTimeout(r, 30));   // the loader is on the screen before the work begins
  if (!navigator.gpu || !(await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }))) return showFallback('webgpu');
  const before = session.get(); let onLost = () => {};
  const renderer = await createRenderer({ canvas, exposure: 0.88, onLost: (i) => onLost(i) }), info = renderer.backend.device.adapterInfo ?? {}, card = [info.vendor, info.architecture, info.device].join(' ');
  let gone = false; onLost = (i) => { if (gone || i?.reason === 'destroyed') return; gone = true; const n = before && Date.now() - before.at < 180000 ? before.n + 1 : 1; session.set({ at: Date.now(), n, fight: window.__mk?.game?.keep() ?? null }); console.warn('[gpu] lost:', i?.message ?? i?.reason ?? ''); if (bare) { window.__mkError = 'device lost'; return; } showFallback(n > 2 ? 'lostagain' : 'lost'); if (n <= 2) setTimeout(() => location.reload(), 1400); };
  // how strong is this card? the answer decides which world is built
  const ms = config.forced ? null : await strength(renderer.backend.device); if (ms !== null) { console.log(`[pace] ${card}: the sum took ${ms.toFixed(2)} ms`); }
  if (config.picture === 'auto') { const k = config.kept, mine = k.card === card, was = (t) => (mine && k.tier === t && !(k.step > 4) ? 1.4 : 1); let tier = ms < 12.5 * was('high') ? 'high' : ms < 24 * was('medium') ? 'medium' : 'low';   /* what went well last time is kept when the card is only a little busier today */ if (mine && k.tier && k.step >= 9) tier = k.tier === 'high' ? 'medium' : 'low'; config.use(tier); }
  const world = new World(renderer, camera);
  await world.build((f, label) => { ui?.loading(f * 0.90, label); if (bare) console.log(`[load] ${Math.round(f * 100)}% ${label} ${Math.round(performance.now())}`); });
  const post = createPost({ renderer, scene: world.scene, camera, samples: config.samples, bloom: { strength: 0.16, radius: 0.6, threshold: 1.6 }, grade: { saturation: 0.95, contrast: 1.10 } });
  const resize = () => {
    const w = innerWidth * Math.min(devicePixelRatio, config.maxDpr), h = innerHeight * Math.min(devicePixelRatio, config.maxDpr), k = Math.min(1, Math.sqrt(config.maxPixels / Math.max(1, w * h)));   // a big screen is not drawn at its full size
    renderer.setPixelRatio(1); renderer.setSize(Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k)), false);
    camera.aspect = Math.max(1, innerWidth) / Math.max(1, innerHeight); camera.updateProjectionMatrix(); world.lighting.cameraChanged(); pace?.forgive(1);
  };
  let pace = null, wait = 0; resize(); addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(resize, 90); });
  // the picture gives way before the frame rate does
  const auto = config.picture === 'auto';
  pace = new Pace({ slow: config.slow, on: auto || (config.tier === 'low' && !config.params.has('hold')), step: Number(config.params.get('step') ?? config.start), apply: (S, n) => { world.detail(S); post.detail(S); if (auto || config.picture === 'low') config.keep({ card, tier: config.tier, step: n }); }, say: (way, n, ms) => console.log(`[pace] ${way} to step ${n} (${ms.toFixed(1)} ms)`) });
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
  const play = { fight: null, check: null, t: 0, k: 0, acc: 0, seen: 0, between: null, notes: import.meta.env.MODE === 'test' ? new Notes(() => ({ tier: config.tier, card, size: [innerWidth, innerHeight, devicePixelRatio], pace: pace.step })) : null };
  /** One step of the fight, always as long as the last. last: a picture follows, so its two sides are kept. */
  const tick = (last) => {
    const F = play.fight, D = play.check, W = play.between; if (last) { W.before(play.t); world.rubble.before(); } play.k++; play.hands?.step(STEP);
    const d = F.update(STEP); play.check.film(STEP); world.rubble.update(d); play.t += d; if (last) W.after(play.t); if (import.meta.env.MODE === 'test') { play.notes.step(play.k, F, D); play.onTick?.(play.k, F, D); }
  };
  /** One picture, dt seconds after the last one: as many steps as fit, and the rest is drawn between the last two. */
  const step = (dt, show = true) => {
    const W = play.between; play.acc += dt; const n = Math.floor(play.acc / STEP + 1e-6); play.acc = Math.max(0, play.acc - n * STEP); if (n) { W.back(); const D = play.check; for (let i = 0; i < n && play.check === D; i++) tick(i === n - 1); }
    if (show) { const t = W.show(Math.min(1, play.acc / STEP)); world.lighting.cameraChanged(); draw(t, Math.max(0, t - play.seen)); play.seen = t; } else { world.update(play.t, Math.max(0, play.t - play.seen)); play.seen = play.t; }
    if (play.score) { play.score.frame(play.fight, play.check, play.t, play.heard); play.heard += dt; }
  };
  /** From here on every step is also written down as sound. */
  const listen = () => { play.score = new Score(camera); play.heard = 0; play.fight.on = (n, p, v) => play.score.hear(n, p, v); return play.score; };
  const begin = ({ intro = true, pilot = null, quiet = false, keep = false, once = (Math.random() * 4294967296) >>> 0, from = null, way = 'knight' } = {}) => {
    if (!play.fight) { play.fight = world.begin(); play.between = new Between(play.fight, world, camera); world.marks.cut(0, 0, 1, 1, 1, 1); world.marks.update(0); }   // the torn-earth pass is built now, not at the first step
    const F = play.fight; play.between.back(); seed(once); keep &&= !!play.check; const went = keep ? F.hero.state() : null; F.reset({ awake: !intro, keep }); if (from) F.hero.resume(from); play.check = new Duel(F, { pilot: pilot ?? new Auto({ skill: 1 }), intro, quiet, way }); play.hands = pilot?.step ? pilot : null; if (play.hands) { play.hands.clock = 0; play.hands.note = play.notes ? (q) => play.notes.keys(play.k, q) : null; }
    if (bare && !quiet) play.t = play.seen = 0; play.k = 0; play.acc = 0; if (play.notes) play.hands ? play.notes.start({ seed: once, way, intro, from: went, dust: world.rubble.amount }) : play.notes.close();
    F.update(0); play.check.film(0); play.between.both(play.t);
  };
  /** The same fight once more, from its notes: { seed, intro, from, keys }. */
  const again = (rec) => { const P = new Player(); begin({ intro: rec.intro, pilot: P, once: rec.seed, from: rec.from, way: rec.way }); if (rec.dust !== undefined) world.rubble.amount = rec.dust; const at = new Map(rec.keys.map(([k, ...e]) => [k, e])), go = P.step.bind(P); P.step = (h) => { const e = at.get(play.k); P.queue = e ? e.map((x) => [...x]) : []; go(h); }; };
  /** A fight without pictures, as fast as the machine can think: how hard is he? */
  const sim = ({ skill = 0.7, max = 420, pilot = null, once, way } = {}) => { begin({ intro: false, pilot: pilot ?? new Auto({ skill }), once, way }); const F = play.fight, C = play.check; let t = 0; while (t < max && !['lost', 'climb'].includes(C.mode)) { tick(false); t += STEP; } return { end: C.mode, t: +F.t.toFixed(0), hp: Math.round(F.hp), stone: Math.round(F.stone), ...C.count, by: C.log.filter((l) => /HURT/.test(l[1])).map((l) => l[1].slice(5)).join(' '), moves: C.log.map((l) => l[1]).filter((n) => /^(smash|sweep|combo|stomp|grab|throw|leap)$/.test(n)).length }; };
  Object.assign(window.__mk, { play, step, tick, begin, sim, listen, pace, config, STEPS, strength, ...(import.meta.env.MODE === 'test' ? { again, row, seed, aside, Player, Auto, between: () => play.between } : {}) }); if (config.params.has('check')) begin();
  else if (!config.params.has('hold')) { ui?.loading(0.91, 'warm'); await warm(); if (ui) await ui.rehearse(); if (pace.on) await trial(); }
  place([0, 1.8, 34, 0, 6, -20, 50]);
  // fixed cameras for the world-check tool
  const looks = { valley: [[2.1, 1.4, 17.1, 0.2, 5.2, -14, 50], 0], river: [[20, 2.2, 14, 34, 1.2, -16, 50], 0], gate: [[-1, 1.7, 22, -4, 3.4, 40, 50], 0], awake: [[3.2, 1.0, 13.5, 0.5, 6.6, -14, 52], 13.2], fight: [null, 20.55] };
  window.__worldTaste = { ready: true, cameras: Object.keys(looks), async setCamera(n) { const [p, at] = looks[n]; live = false; begin(); for (let i = 0; i < Math.max(2, at * 60); i++) { step(1 / 60, false); if (i % 20 === 0) await done(); } if (p) place(p); for (let i = 0; i < 3; i++) { draw(play.t + i / 60, 1 / 60); await done(); } }, setTimeScale() { live = true; } };
  /** Draws one of everything behind the loader, so that no picture has to wait for a shader later. */
  async function warm() {
    begin({ intro: true }); const F = play.fight, V = THREE.Vector3; for (let i = 0; i < 3; i++) { step(1 / 60); await done(); } begin({ intro: false }); world.growth.bloom.value = 1; const up = new V(0, 1, 0), p = new V(0, 2, 4);
    for (let k = 0; k < 8; k++) F.fx.burst(k, 3, p, 1, up, 2, 1, 1, 0.1, {}); F.fx.strike(p, up, up, 1); F.fx.parry(p, up); F.fx.ring(p, 6, 1, 3, 1, 1); F.king.play('smash'); F.king.act.t = 1.55; F.hero.play('cut1', 0); F.hero.act.t = 0.2; for (const n of Object.keys(world.rubble.kinds)) world.rubble.add(n, { p, size: 0.2, glow: 1, fresh: 1 }); for (let i = 0; i < 8; i++) { world.rubble.all = i < 4 ? 1 : 0; /* both bodies of every stone */ step(1 / 60); await done(); } world.rubble.all = undefined; F.shedArmour(); for (let i = 0; i < 4; i++) { step(1 / 60); await done(); }
    begin({ quiet: true }); for (let i = 0; i < 2; i++) { step(1 / 60); await done(); }
  }
  /** The first seconds, behind the loader: a real place in the fight, drawn as fast as it goes. */
  async function trial() {
    begin({ intro: false }); for (let k = 0; k < 9; k++) {
      ui?.loading(0.96 + k * 0.004, 'warm'); const fl = []; step(1 / 60); await done(); let s = 0, cpu = 0; for (let i = 0; i < 16; i++) { if (i === 4) { s = performance.now(); cpu = 0; } const c0 = performance.now(); step(1 / 60); cpu += performance.now() - c0; fl.push(done()); if (fl.length > 2) await fl.shift(); } await Promise.all(fl); const ms = (performance.now() - s) / 12; cpu /= 12; const s1 = performance.now(); draw(play.t, 0); await done(); const card1 = performance.now() - s1; console.log(`[pace] trial at step ${pace.step}: ${ms.toFixed(1)} ms, of it thinking ${cpu.toFixed(1)}`); if (cpu > config.slow * 0.75 && card1 - cpu * 0.5 < config.slow * 0.8) { pace.spare(); break; }
      if (ms < config.slow * 0.80 || pace.step >= STEPS.length - 1) break; pace.set(pace.step + (ms > config.slow * 2 ? 3 : ms > config.slow * 1.3 ? 2 : 1));
    } begin({ quiet: true });
  }
  let game = null; if (ui) { ui.loading(1, 'done'); await new Promise((r) => setTimeout(r, 900)); game = runGame({ ui, canvas, api: { begin, step, play, camera, world, weak: () => config.tier === 'low' || pace.step > 4, picture: { now: () => config.picture, built: config.tier, set(p) { config.picture = p; config.keep({ picture: p, step: 0 }); const same = p === 'auto' ? auto : p === config.tier; pace.on = p === 'auto' || p === 'low'; pace.set({ low: config.tier === 'low' ? (pace.on && config.kept.step > 0 ? config.kept.step : 0) : 9, medium: config.tier === 'high' ? 3 : 0, high: 0, auto: pace.step }[p]); return same; } } } }); if (before?.fight && Date.now() - before.at < 60000) game.back(before.fight); if (before && Date.now() - before.at > 180000) session.set(null); Object.assign(window.__mk, { game, ui }); } else if (!config.params.has('hold') && !config.params.has('check')) begin();
  window.__mk.ready = true;
  let last = performance.now(), t = 0, asked = 0, flying = 0;
  /* Never more than two pictures on their way to the card. A fast screen asks for more than any card can draw; heaped up, they come late and unevenly. */
  const sent = (heard) => { const s = performance.now(); flying++; done().then(() => { flying--; if (heard) pace.heard(performance.now() - s); }, () => { flying--; }); };
  document.addEventListener('visibilitychange', () => pace.forgive(1.2));
  renderer.setAnimationLoop((stamp) => { if (gone) return; const now = stamp ?? performance.now(); if (game && flying > 1 && now - last < 250) return; const began = performance.now(), ms = Math.max(0, now - last), dt = Math.min(0.1, ms / 1000); last = now; if (!live) return; if (import.meta.env.MODE === 'test') play.notes.frame(play.k, ms);
    if (game) { game.frame(dt); if (game.mode === 'play' || game.mode === 'watch') { pace.frame(ms, performance.now() - began); } else pace.forgive(0.3); sent(asked++ % 12 === 0); window.__mk.drawn?.(now); return; }
    if (play.check) step(dt); else { t += dt; draw(t, dt); } });
}
main().catch((e) => { console.error(e); window.__mkError = String(e.stack || e); if (config.hud) showFallback(/no-webgpu/.test(e?.message) ? 'webgpu' : 'broken'); });
