// Plays the piece in fixed steps of 1/60 s on the 4060 and keeps the frames asked for.
//   node tools/film.mjs --name x --at 1,2.5,4 [--strip from:to:n] [--size 1920x1080] [--cols n] [--w px] [--nobuild]
//   node tools/film.mjs --name x --video "3:9,14:20"   an mp4 of those stretches, encoded with NVENC
//   node tools/film.mjs --fps 30   how long real frames take while the piece plays (seconds of it)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { build } from 'vite';
import { serve, launch, assertGPU, watchPage, onExit, bye } from './lib/browser.mjs';

try { os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); } catch {}
const arg = (name, def) => { const i = process.argv.indexOf('--' + name); if (i < 0) return def; const v = process.argv[i + 1]; return v === undefined || v.startsWith('--') ? true : v; };
const [width, height] = String(arg('size', '1920x1080')).split('x').map(Number), name = arg('name', 'film'), out = path.resolve('.shots'); fs.mkdirSync(out, { recursive: true });
if (!arg('nobuild', false)) await build({ logLevel: 'error', mode: 'test' });
const base = await serve(path.resolve('dist')), browser = await launch(), page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 }), errors = watchPage(page, { echo: !!arg('log', false) });
// the same seed always gives the same fight
await page.addInitScript((s0) => { let s = s0; window.__seed = (n) => { s = (Math.imul(s0 * 7919 + n, 2654435761) ^ 0x5bd1e995) | 0; }; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, Number(arg('seed', 1)));
await page.goto(`${base}/?hud=0&hold=1&check=1&${arg('query', '')}`); await assertGPU(page);
await page.waitForFunction(() => window.__mk?.ready || window.__mkError, null, { timeout: 240000 }); const fail = await page.evaluate(() => window.__mkError); if (fail) await bye(1, fail);
await page.evaluate(() => { window.__seed(-1); window.__mk.begin(); });
let js = arg('js', null); if (js && fs.existsSync(String(js))) js = fs.readFileSync(String(js), 'utf8'); if (js) console.log('[js]', JSON.stringify(await page.evaluate(`(async () => { ${js} })()`)));
const F = 60; let at = 0;
const to = async (t) => { const n = Math.round(t * F) - at; if (n > 0) { await page.evaluate(async ({ n, at }) => { const m = window.__mk, L = (window.__wall ??= []); for (let i = 0; i < n; i++) { window.__seed(at + i); m.step(1 / 60, true); const k = m.play.check.log; while (L.length < k.length) L.push([+((at + i + 1) / 60).toFixed(2), k[L.length][1]]); if (i % 20 === 0) await m.done(); } await m.done(); }, { n, at }); at += n; } if (errors.length) { console.log('ERRORS:\n' + [...new Set(errors)].slice(0, 4).join('\n---\n').slice(0, 4000)); await bye(1); } };
if (arg('fps', null)) {
  const secs = Number(arg('fps')) || 30, from = Number(arg('from', 0)); await to(from);
  const r = await page.evaluate(async (secs) => { const m = window.__mk, ms = [], cpu = [], fl = []; let last = performance.now(); for (let i = 0; i < secs * 60; i++) { const c0 = performance.now(); m.step(1 / 60); cpu.push(performance.now() - c0); fl.push(m.done()); if (fl.length > 2) await fl.shift(); const n = performance.now(); ms.push(n - last); last = n; } return { ms, cpu }; }, secs);
  const st = (x) => { const s = [...x].sort((a, b) => a - b), q = (p) => s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(1); return `mean ${(x.reduce((a, b) => a + b, 0) / x.length).toFixed(1)}  p50 ${q(0.5)}  p95 ${q(0.95)}  p99 ${q(0.99)}  max ${q(1)}`; };
  console.log(`[fps] ${width}x${height}, ${secs} s from ${from}: ms per frame, unlocked, two frames in flight as in a browser: ${st(r.ms)}\n[cpu] ${st(r.cpu)}\n[slowest] ${r.ms.map((v, i) => [v, from + i / 60]).sort((a, b) => b[0] - a[0]).slice(0, 8).map(([v, t]) => `${v.toFixed(0)}@${t.toFixed(1)}`).join(' ')}`);
}
if (arg('video', null)) {
  const file = path.resolve(String(arg('out', path.join(out, name + '.mp4')))); fs.mkdirSync(path.dirname(file), { recursive: true });
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '60', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'h264_nvenc', '-preset', 'p6', '-rc', 'vbr', '-cq', '19', '-b:v', '0', '-maxrate', '45M', '-bufsize', '90M', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] }); onExit(() => ff.kill()); const done = new Promise((r) => ff.on('close', r));
  for (const seg of String(arg('video')).split(',')) { const [f0, f1] = seg.split(':').map(Number); await to(f0); while (at < Math.round(f1 * F)) { await page.evaluate(async (n) => { window.__seed(n); window.__mk.step(1 / 60); await window.__mk.done(); }, at); at++; const buf = await page.screenshot({ type: 'jpeg', quality: 96 }); if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r)); } await to(at / F); console.log('[video]', seg); }
  ff.stdin.end(); console.log('[video] ffmpeg exit', await done, file);
}
let times = arg('at', null) ? String(arg('at')).split(',').map(Number) : []; if (arg('strip', null)) { const [a, b, n] = String(arg('strip')).split(':').map(Number); times = Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1)); }
const files = []; for (const t of times) { await to(t); const f = path.join(out, `${name}-${files.length}.png`); await page.screenshot({ path: f }); files.push(f); }
console.log('[log]', JSON.stringify(await page.evaluate(() => window.__wall ?? [])));   // in seconds of film: the fight's own clock stands still during hit stops
if (files.length > 1) { const cols = Number(arg('cols', files.length <= 4 ? 2 : 4)), w = Number(arg('w', 640)), h = Math.round((w * height) / width); execFileSync('ffmpeg', ['-y', '-v', 'error', ...files.flatMap((f) => ['-i', f]), '-filter_complex', `${files.map((_, i) => `[${i}:v]scale=${w}:${h}[v${i}]`).join(';')};${files.map((_, i) => `[v${i}]`).join('')}xstack=inputs=${files.length}:layout=${files.map((_, i) => `${(i % cols) * w}_${Math.floor(i / cols) * h}`).join('|')}:fill=black`, '-frames:v', '1', '-q:v', '2', path.join(out, `${name}-sheet.jpg`)]); }
await bye(0);
