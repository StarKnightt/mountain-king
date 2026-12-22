// One recorded fight, drawn at 199, 60 and 30 pictures a second and with uneven frames of 6 to 40 ms: does every picture lie on the
// path the fight really took, and does anything jump on the way? Writes stills/check/steady.png.
//   node tools/steady.mjs notes.json [--from 5] [--long 14] [--nobuild]
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'vite';
import { serve, launch, assertGPU, watchPage, bye } from './lib/browser.mjs';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1] ?? true; }, rec = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).fights[0], FROM = +arg('from', 5), LONG = +arg('long', 14);
if (!process.argv.includes('--nobuild')) await build({ logLevel: 'error', mode: 'test' });
const base = await serve(path.resolve('dist')), browser = await launch({ free: true }), page = await browser.newPage({ viewport: { width: 480, height: 270 } }), errors = watchPage(page, {}); await page.goto(base + '/?hud=0&hold=1&check=1&q=low'); await assertGPU(page); await page.waitForFunction(() => window.__mk?.ready || window.__mkError, null, { timeout: 240000 }); const fail = await page.evaluate(() => window.__mkError); if (fail) await bye(1, fail);
const R = await page.evaluate(async ({ rec, FROM, LONG }) => {
  const m = window.__mk, V = m.THREE.Vector3, F = () => m.play.fight, take = () => { const h = F().hero, K = F().king, c = h.cape.shown, e = c.length - 3; return [...m.camera.position.toArray(), ...h.pose.rig.joint('chest').toArray(), ...K.pose.rig.joint('handR').toArray(), ...h.pose.rig.joint('footL').toArray()]; }; void V;
  const what = ['eye', 'warrior', 'his hand', 'foot'], N = 12; const run = async (next, ref) => {
    m.again(rec); const out = []; if (ref) { out.push(take()); m.play.onTick = () => out.push(take()); while (m.play.k < (FROM + LONG) * 120 + 4) m.tick(false); m.play.onTick = null; return out; }
    let t = 0, i = 0; while (t < FROM) { m.step(1 / 60, false); t += 1 / 60; } const fl = []; while (t < FROM + LONG) { const dt = next(i++); m.step(dt, true); t += dt; const at = m.play.k - 1 + m.play.acc * 120; out.push([dt, at, ...take()]); fl.push(m.done()); if (fl.length > 2) await fl.shift(); } await Promise.all(fl); return out; };
  let a = 7; const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }, ref = await run(null, true), res = {};
  for (const [n, f] of [['199 fps', () => 1 / 199], ['60 fps', () => 1 / 60], ['30 fps', () => 1 / 30], ['uneven, 6 to 40 ms', () => 0.006 + rnd() * 0.034]]) {
    const o = await run(f), off = [0, 0, 0, 0], curve = [], jump = [0, 0, 0, 0]; let last = null; for (const [dt, at, ...p] of o) { const i = Math.floor(at + 1e-6), k = at - i, A = ref[i], B = ref[Math.min(i + 1, ref.length - 1)]; if (!A || !B) continue; const row = [at / 120]; for (let j = 0; j < 4; j++) { const q = [0, 1, 2].map((x) => A[j * 3 + x] + (B[j * 3 + x] - A[j * 3 + x]) * k), big = Math.hypot(...[0, 1, 2].map((x) => B[j * 3 + x] - A[j * 3 + x])) > 0.6, d = Math.hypot(...[0, 1, 2].map((x) => p[j * 3 + x] - q[x])); if (!big && d > off[j]) off[j] = d; const v = last ? Math.hypot(...[0, 1, 2].map((x) => p[j * 3 + x] - last[j * 3 + x])) / dt : 0; row.push(v); } last = p; curve.push(row); }
    res[n] = { frames: o.length, off, curve }; void jump; }
  return { res, what };
}, { rec, FROM, LONG });
for (const [n, r] of Object.entries(R.res)) console.log(n.padEnd(20), r.frames + ' pictures, farthest from the true path: ' + R.what.map((w, i) => w + ' ' + (r.off[i] * 1000).toFixed(1) + ' mm').join(', '));
const W = 1500, H = 210, top = [22, 14, 40, 14], colors = ['#d0452b', '#2b62c4', '#8a6a2e', '#2f8a57'], names = Object.keys(R.res); let y = 0, svg = ''; const text = (x, yy, s, c = '#333', z = 15) => (svg += `<text x="${x}" y="${yy}" font-family="Segoe UI" font-size="${z}" fill="${c}">${s}</text>`);
for (const n of names) { y += 34; text(60, y - 8, n + ': speed of what is drawn, picture to picture (m/s)', '#111', 17); svg += `<rect x="60" y="${y}" width="${W}" height="${H}" fill="#fff" stroke="#ccc"/>`; for (let j = 0; j < 4; j++) { const pts = R.res[n].curve.slice(1).map((r) => `${(60 + ((r[0] - FROM) / LONG) * W).toFixed(1)},${(y + H - Math.min(1, r[j + 1] / top[j]) * H).toFixed(1)}`).join(' '); svg += `<polyline points="${pts}" fill="none" stroke="${colors[j]}" stroke-width="1.3" opacity="0.85"/>`; } y += H; }
R.what.forEach((w, j) => { svg += `<rect x="${60 + j * 260}" y="${y + 16}" width="22" height="5" fill="${colors[j]}"/>`; text(90 + j * 260, y + 24, `${w} (full height ${top[j]} m/s)`); });
await page.setViewportSize({ width: W + 100, height: y + 40 }); await page.setContent(`<body style="margin:0;background:#f6f4ef"><svg width="${W + 100}" height="${y + 40}">${svg}</svg>`); fs.mkdirSync('stills/check', { recursive: true }); await page.screenshot({ path: 'stills/check/steady.png' }); console.log('stills/check/steady.png'); if (errors.length) console.log('ERRORS', errors.slice(0, 3).join('\n')); await bye(0);
