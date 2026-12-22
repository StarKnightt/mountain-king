// Build, open the page on the 4060, and save stills.
//   node tools/shot.mjs --name x --cams "px,py,pz,tx,ty,tz,fov;..." [--t 5] [--size 1920x1080] [--bench] [--nobuild] [--js "code run first"]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { build } from 'vite';
import { serve, launch, assertGPU, watchPage, bye } from './lib/browser.mjs';

try { os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); } catch {}
const arg = (name, def) => { const i = process.argv.indexOf('--' + name); if (i < 0) return def; const v = process.argv[i + 1]; return v === undefined || v.startsWith('--') ? true : v; };
const [width, height] = String(arg('size', '1280x720')).split('x').map(Number), name = arg('name', 'shot'), out = path.resolve('.shots');
fs.mkdirSync(out, { recursive: true });
if (!arg('nobuild', false)) await build({ logLevel: 'error', mode: 'test' });
const base = await serve(path.resolve('dist')), browser = await launch(), page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
const errors = watchPage(page, { echo: !!arg('log', false) });
await page.goto(`${base}/?hud=0&hold=1&${arg('query', '')}`);
await assertGPU(page);
await page.waitForFunction(() => window.__mk?.ready || window.__mkError, null, { timeout: 240000 });
const fail = await page.evaluate(() => window.__mkError);
if (fail) await bye(1, fail);
const js = arg('js', null) ? fs.existsSync(String(arg('js'))) ? fs.readFileSync(String(arg('js')), 'utf8') : String(arg('js')) : null;
if (js) console.log('[js]', JSON.stringify(await page.evaluate(`(async () => { ${js} })()`)));
const files = [];
// --strip clip:from:to:n   the king's clip in n frames from the first camera
if (arg('strip', null)) {
  const [clip, from, to, n] = String(arg('strip')).split(':'), pose = String(arg('cams')).split(';')[0].split(',').map(Number);
  for (let i = 0; i < Number(n); i++) {
    const t = Number(from) + ((Number(to) - Number(from)) * i) / (Number(n) - 1);
    await page.evaluate(([c, t, p]) => { window.__mk.world.scrub(c, t); return window.__mk.still(5, p); }, [clip, t, pose]);
    const file = path.join(out, `${name}-${files.length}.png`); await page.screenshot({ path: file }); files.push(file);
  }
}
// --hero "plan":from:to:n   the warrior following a plan (js: (t, hero) => ({...})), camera moves along
if (arg('hero', null)) {
  const [from, to, n] = String(arg('span', '0:1:12')).split(':').map(Number), pose = String(arg('cams')).split(';')[0].split(',').map(Number);
  for (let i = 0; i < n; i++) {
    const t = from + ((to - from) * i) / (n - 1);
    await page.evaluate(([t, p, plan]) => { const h = window.__mk.world; h.heroRun(t, (0, eval)(plan)); const o = h.hero.pos; return window.__mk.still(5, [p[0] + o.x, p[1] + o.y, p[2] + o.z, p[3] + o.x, p[4] + o.y, p[5] + o.z, p[6]]); }, [t, pose, String(arg('hero'))]);
    const file = path.join(out, `${name}-${files.length}.png`); await page.screenshot({ path: file }); files.push(file);
  }
}
if (!arg('strip', null) && !arg('hero', null)) for (const [i, c] of String(arg('cams', '')).split(';').filter(Boolean).entries()) for (const t of String(arg('t', '5')).split(',').map(Number)) {
  const pose = c.split(',').map(Number);
  await page.evaluate(([t, p]) => window.__mk.still(t, p), [t, pose]);
  const file = path.join(out, `${name}-${files.length}.png`);
  await page.screenshot({ path: file }); files.push(file);
  if (arg('bench', false)) console.log(`[bench] ${i}: ${(await page.evaluate(([t, p]) => window.__mk.bench(t, p), [t, pose])).toFixed(1)} ms`);
  if (errors.length) break;
}
if (files.length > 1) {
  const cols = Number(arg('cols', files.length <= 4 ? 2 : 3)), w = Number(arg('w', 960)), h = Math.round((w * height) / width);
  execFileSync('ffmpeg', ['-y', '-v', 'error', ...files.flatMap((f) => ['-i', f]), '-filter_complex', `${files.map((_, i) => `[${i}:v]scale=${w}:${h}[v${i}]`).join(';')};${files.map((_, i) => `[v${i}]`).join('')}xstack=inputs=${files.length}:layout=${files.map((_, i) => `${(i % cols) * w}_${Math.floor(i / cols) * h}`).join('|')}:fill=black`, '-frames:v', '1', '-q:v', '2', path.join(out, `${name}-sheet.jpg`)]);
}
if (errors.length) { console.log('ERRORS:\n' + [...new Set(errors)].slice(0, 4).join('\n---\n').slice(0, 4000)); await bye(1); }
await bye(0);
