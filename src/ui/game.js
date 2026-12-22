// What the page is doing: the quiet valley behind the main menu, the fight, and the screens that lie over it.
import { Player } from '../fight/player.js';
import { Auto } from '../fight/auto.js';
import { Sound } from '../audio/sound.js';
import { Ears } from '../audio/ears.js';

const KEEP = 'mountain-king', load = () => { try { return JSON.parse(localStorage.getItem(KEEP)) ?? {}; } catch { return {}; } }, save = (o) => { try { localStorage.setItem(KEEP, JSON.stringify(o)); } catch {} };
const key = (k, pad, on) => `<kbd>${on ? pad : k}</kbd> `;

export function runGame({ ui, canvas, api }) {
  const down = new Set(), still = () => { for (const c of down) hands.hold(c); };   // what the fingers are on, whatever the page is showing: a key held through a scene or a pause still counts after it
  const hands = new Player(), kept = load(); let mode = 'start', from = 'start', actx = null, out = null, ears = null, muted = false, tries = 0, skipped = 0, overAt = 0, had = false, stop = false, bank = 0, told = {}, seen = {}; const knows = (kept.knows = { parry: 0, cut: 0, jump: 0, roll: 0, heal: 0, ...kept.knows }), learnt = (n) => { if (mode === 'play' && ++knows[n] <= 2) save(kept); };
  if (kept.time && !kept.best) { kept.best = { knight: { time: kept.time, parries: 0 } }; kept.open = true; } kept.best ??= {}; kept.way = ['calm', 'knight', 'mountain'].includes(kept.way) ? kept.way : 'knight'; ui.effects(kept.effects !== false);
  const F = () => api.play.fight, D = () => api.play.check, playing = () => mode === 'play' || mode === 'watch';
  // ---- sound
  const wakeSound = () => { if (actx && actx.state !== 'running' && actx.state !== 'closed' && !document.hidden) actx.resume().catch(() => {}); };
  // a page without sound (none allowed, no device) is still a fight
  const audio = (wake = true) => { if (!actx) try { actx = new AudioContext({ latencyHint: 'interactive' }); out = actx.createGain(); out.gain.value = muted ? 0 : 1; out.connect(actx.destination); ears = new Ears(new Sound(actx, out), api.camera); } catch (e) { console.warn('[sound] none:', e?.message); ears = null; actx = null; out = null; } if (wake) wakeSound(); }; for (const e of ['pointerdown', 'keydown']) addEventListener(e, wakeSound, true);
  const hush = (q, glide = 0.12) => ears?.sound.master.gain.setTargetAtTime(q ? 0 : 0.9, actx.currentTime, glide), mute = () => { muted = !muted; out?.gain.setTargetAtTime(muted ? 0 : 1, actx.currentTime, 0.04); ui.muted(muted); };
  // ---- the mouse belongs to the fight while it lasts; Esc gives it back
  const locked = () => document.pointerLockElement === canvas, free = () => { if (locked()) document.exitPointerLock(); }, grab = (again = true) => { const missed = () => { if (again) setTimeout(() => { if (mode === 'play' && !locked()) grab(false); }, 1400); }; try { canvas.requestPointerLock()?.catch?.(missed); } catch { missed(); } };

  function begin({ intro, watch = false, way = watch ? 'knight' : kept.way }) {
    audio(); hush(false, 0.05); hands.letGo(); told = {}; seen = {}; ui.say(''); const carry = intro && D()?.mode === 'menu' ? D().from : null; api.begin({ intro, pilot: watch ? new Auto({ skill: 0.97 }) : hands, keep: !!carry, way }); ui.ready(D().law.heals); if (!watch) still(); if (carry) D().from = carry;
    F().on = (n, p, v) => { api.play.notes?.heard(api.play.k, n); ears?.hear(n, p, v, actx.currentTime + 0.004); if (n === 'hit') ui.struck(); if (n === 'hurt' || n === 'grab') ui.hurt(); if (n === 'over') learnt('jump'); if (n === 'parry') learnt('parry'); if (n === 'hit' && /reel|stagger/.test(F().king.act?.name ?? '')) learnt('cut'); if (n === 'hero-heal') learnt('heal'); if (n === 'hero-roll' && F().king.act?.name === 'grab') learnt('roll'); };
    D().onMode = (m) => { if (m === 'over') lost(); }; mode = watch ? 'watch' : 'play'; if (watch) free(); else { tries++; grab(); } ui.show(mode); ui.hud(F(), intro);
  }
  const fight = () => { from = 'start'; mode = 'ways'; ui.ways(kept, kept.open); ui.show('ways', ['calm', 'knight', 'mountain'].indexOf(kept.way)); }, take = (way) => { kept.way = way; save(kept); begin({ intro: true }); }, more = () => begin({ intro: true }), again = () => begin({ intro: false }), watch = () => begin({ intro: true, watch: true });
  function home() { mode = 'start'; free(); hands.letGo(); hush(false, 0.3); api.begin({ quiet: true }); F().on = null; tries = 0; ui.best(kept.best, kept.stone ?? 100); ui.show('start'); }
  function pause() { if (mode !== 'play') return; mode = 'paused'; stop = true; free(); hands.letGo(); hush(true); ui.show('paused'); }
  function resume() { if (mode !== 'paused') return; mode = 'play'; audio(); hush(false); grab(); still(); ui.show('play'); }
  const controls = () => { from = mode; mode = 'controls'; ui.show('controls'); }, back = () => { const at = mode === 'ways' ? 0 : 2; mode = from; ui.show(from, at); };
  function lost() { if (mode === 'watch') return begin({ intro: false, watch: true }); if (mode !== 'play') return; mode = 'lost'; overAt = performance.now(); free(); hands.letGo(); const s = F().stone / (F().phase === 2 ? 1 : 1), best = kept.stone ?? 100; ui.lost({ stone: s, best }); if (s < best) { kept.stone = s; save(kept); } setTimeout(() => { if (mode === 'lost') ui.show('lost'); }, 1000); }
  function won() { if (!playing()) return; const mine = mode === 'play', n = D().count, way = D().name, was = kept.best[way], first = mine && !(was?.time < n.time), whole = n.taken === 0, opened = mine && !kept.open; mode = 'won'; overAt = performance.now(); free(); hands.letGo(); if (mine) { kept.best[way] = { time: Math.min(was?.time ?? 1e9, n.time), parries: Math.max(was?.parries ?? 0, n.parries) }; kept.open = true; save(kept); } ui.won({ time: n.time, parries: n.parries, tries: mine ? tries : 1, first, way, whole, opened }); tries = 0; setTimeout(() => { if (mode === 'won') ui.show('won'); }, 3300); }
  // ---- how fine the picture is
  const picture = () => { const P = api.picture, all = ['auto', 'low', 'medium', 'high'], p = all[(all.indexOf(P.now()) + 1) % 4], same = P.set(p); ui.picture(p, !same); stop = true; }; ui.picture(api.picture.now(), false);
  /** What a fight is worth keeping when the graphics card goes away in the middle of it. */
  const keep = () => { const f = F(); return (mode === 'play' || mode === 'paused') && D()?.mode === 'fight' ? { stone: f.stone, phase: f.phase, hp: f.hp, heals: f.heals, tries, way: D().name } : null; };
  function carryOn(k) { begin({ intro: false, way: k.way }); const f = F(); if (k.phase === 2) f.shedArmour(); Object.assign(f, { stone: k.stone, hp: Math.max(25, k.hp), heals: k.heals }); tries = k.tries ?? 1; ui.hud(f, false); pause(); }
  const skip = () => { if (playing() && /valley|wake/.test(D().mode)) { const w = mode === 'watch'; tries = Math.max(0, tries - (w ? 0 : 1)); begin({ intro: false, watch: w }); return true; } return false; };
  if (import.meta.env.MODE === 'test') ui.notes(() => api.play.notes.save(), () => api.play.notes.any);
  const effects = () => { kept.effects = kept.effects === false; save(kept); ui.effects(kept.effects); };
  ui.bind({ fight, more, way: take, effects, watch, again, home, resume, controls, back, mute, picture });

  // ---- keys, mouse, pad
  const MOVES = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }, early = () => (mode === 'lost' && performance.now() - overAt < 900) || (mode === 'won' && performance.now() - overAt < 3000);
  addEventListener('keydown', (e) => {
    if (HOLDS(e.code)) down.add(e.code);
    if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'KeyM' && !e.repeat) return mute(); if (import.meta.env.MODE === 'test' && e.code === 'KeyG' && !e.repeat && playing() && api.play.notes.mark()) return ui.noted(); const go = e.code === 'Enter' || e.code === 'Space';
    if (playing()) { if (e.code === 'Escape') return mode === 'watch' ? home() : pause(); if (e.code === 'Tab') return e.preventDefault(); if (e.code === 'Enter' && !e.repeat && skip()) return; if (mode === 'play' && (HOLDS(e.code) || PRESSES(e.code))) { e.preventDefault(); if (!e.repeat) hands.key(e.code, true); } return; }
    if (early() || (e.repeat && go)) return e.preventDefault(); if (MOVES[e.code]) { e.preventDefault(); ui.move(MOVES[e.code]); } else if (go && !ui.chosen) { e.preventDefault(); ui.choose(); } else if (e.code === 'Escape') { if (mode === 'paused') resume(); else if (mode === 'controls' || mode === 'ways') back(); else if (mode !== 'start') home(); }
  });
  const HOLDS = (c) => /^(Key[WASDK]|Arrow.*|Shift.*)$/.test(c), PRESSES = (c) => /^(Space|Key[FELJRK])$/.test(c);
  addEventListener('keyup', (e) => { down.delete(e.code); hands.key(e.code, false); }); addEventListener('mousedown', (e) => { if (e.button === 2) down.add('rmb'); }, true); canvas.addEventListener('mousedown', (e) => { if (mode !== 'play') return; e.preventDefault(); if (!locked()) grab(); hands.button(e.button, true); }); addEventListener('mouseup', (e) => { if (e.button === 2) { down.delete('rmb'); hands.button(2, false); } }); addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('mousemove', (e) => { if (mode === 'play' && locked()) hands.mouse(e.movementX, e.movementY); }); document.addEventListener('pointerlockchange', () => { if (locked()) { had = true; if (mode !== 'play') free(); } else if (had) { had = false; pause(); } });
  addEventListener('blur', () => { down.clear(); hands.letGo(); pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { hands.letGo(); pause(); actx?.suspend().catch(() => {}); } else wakeSound(); });
  function pad() { const b = hands.poll(); if (!b.length) return; if (mode === 'play') { if (b.includes(9)) return pause(); if (b.includes(0) && skip()) return; hands.pressed(b); } else if (mode === 'watch') { if (b.includes(1) || b.includes(9)) home(); } else if (!early()) { if (b.includes('up') || b.includes(12)) ui.move(-1); if (b.includes('down') || b.includes(13)) ui.move(1); if (b.includes(0)) ui.choose(); else if (b.includes(1) || b.includes(9)) { if (mode === 'paused') resume(); else if (mode === 'controls' || mode === 'ways') back(); else if (mode !== 'start') home(); } } }

  /** One line of help, only while it is of use. */
  function hint() {
    const f = F(), d = D(), A = f.king.act, p = hands.onPad, n = A?.name; if (mode === 'watch') return ''; if (d.mode === 'kneel') return d.may ? key('left click', 'X', p) + 'climb his sword arm' : 'he is down. run to his sword'; if (d.mode !== 'fight') return ''; if (A && seen.A !== A) { seen.A = A; seen[n] = (seen[n] ?? 0) + 1; }
    if ((n === 'stomp' || n === 'leap' || f.waves.some((w) => !w.hit)) && knows.jump < 2) { // the key is named when it is time to press it, not before
      let due = 9; for (const w of f.waves) if (!w.hit) due = Math.min(due, (Math.hypot(f.hero.pos.x - w.x, f.hero.pos.z - w.z) - w.r) / w.speed); if (n === 'stomp' && A.t < 1.46) { const q = f.king.feet.R.p, l = Math.hypot(f.hero.pos.x - q.x, f.hero.pos.z - q.z); if (l < 3.4) return 'get away from his foot'; due = (1.46 - A.t) / (A.rate ?? 1) + (l - 1.2) / 13; }
      if (due < 0.72 && due > 0.02) return key('F', 'A', p) + '<b>jump now</b>'; if (n === 'stomp' && A.t < 1.46) return 'he stamps. wait for the ring'; } if (/smash|sweep|combo/.test(n) && A.t < 2.1 && knows.parry < 2 && (seen.smash ?? 0) + (seen.sweep ?? 0) + (seen.combo ?? 0) < 7) return key('right click', 'LB', p) + 'as his sword reaches you'; if (/reel|stagger/.test(n) && knows.cut < 2 && A.t < 1.8) return key('left click', 'X', p) + 'cut him while he is off balance'; if (n === 'grab' && A.t < 1.6 && seen.grab < 3 && knows.roll < 2) return key('space', 'B', p) + 'roll away from his hand'; if (f.hp < 45 && f.hero.ready && !/knock|flung|held/.test(f.hero.act?.name ?? '') && f.heals === d.law.heals && knows.heal < 2) return key('R', 'd-pad', p) + 'heal'; return '';
  }
  // ---- every frame
  const frame = (dt) => {
    pad(); const shown = mode === 'controls' || mode === 'ways' ? from : mode;
    if (playing()) { api.step(dt); const d = D(); if (d?.mode === 'won' && d.at > 0.9) won(); else if (d) { const quiet = /valley|wake/.test(d.mode), end = /climb|finish|rest|won/.test(d.mode); const P = ui.hud(F(), quiet || end, dt); if (P.thump && ears) ears.hear('heart', F().hero.pos, 0.6 + 0.4 * P.near, actx.currentTime + 0.004); ui.say(end || quiet ? '' : hint()); ui.skip(quiet && d.at > 1 ? key('enter', 'A', hands.onPad) + 'skip' : mode === 'watch' && !end && !quiet ? '<kbd>esc</kbd> main menu' : ''); } }
    else if (shown === 'start' || shown === 'won') { bank += dt; if (bank > (api.weak() ? 0.030 : 0.0145)) { api.step(bank); bank = 0; } }                         // sixty pictures a second are enough for wind in the grass; the menu keeps the rest of the machine
    else if (shown === 'lost' && performance.now() - overAt < 1500) api.step(dt * 0.5);
    else if (stop) { stop = false; api.step(0); }                                                                                       // behind the pause nothing is drawn: the last picture stands
    if (ears && shown !== 'paused') ears.update(F(), D(), api.play.t, actx.currentTime + 0.01); skipped = 0;
  };
  audio(false);   // built while the loader still stands, silent until the first click
  void skipped; addEventListener('resize', () => { stop = true; }); home(); return { keep, back: carryOn, frame, fight, watch, again, home, pause, resume, hands, get mode() { return mode; }, get ears() { return ears; } };
}
