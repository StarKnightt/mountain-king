// Lets the machine fight one whole fight without pictures, renders its sound to a file and measures it.
//   node tools/audio-check.mjs [--nobuild]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { build } from 'vite';
import { serve, launch, assertGPU, watchPage, bye } from './lib/browser.mjs';

const out = path.resolve('.shots'); fs.mkdirSync(out, { recursive: true }); if (!process.argv.includes('--nobuild')) await build({ logLevel: 'error', mode: 'test' });
const base = await serve(path.resolve('dist')), browser = await launch(), page = await browser.newPage({ viewport: { width: 320, height: 180 } }), errors = watchPage(page, {});
await page.goto(`${base}/?hud=0&hold=1&check=1&q=low`); await assertGPU(page); await page.waitForFunction(() => window.__mk?.ready || window.__mkError, null, { timeout: 240000 }); const fail = await page.evaluate(() => window.__mkError); if (fail) await bye(1, fail);
const got = await page.evaluate(async () => {
  const m = window.__mk, S = m.listen(); let last = 0; for (let i = 0; i < 60 * 260; i++) { m.step(1 / 60, false); if (i % 30 === 0) await m.done(); if (m.play.check.mode === 'won') { if (++last > 60 * 8) break; } if (m.play.check.mode === 'lost' && ++last > 60 * 8) break; }
  const t0 = performance.now(), bytes = await S.render(); console.log('[render] ' + ((performance.now() - t0) / 1000).toFixed(1) + ' s'); const x = 0; void x; const b64 = await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(new Blob([bytes])); });
  return { b64, seconds: S.frames.at(-1).at, log: m.play.check.log.filter((l) => /^(valley|wake|fight|burst|kneel|climb|finish|rest|won|lost|parried blade)$/.test(l[1])) };
});
const wav = path.join(out, 'sound.wav'); fs.writeFileSync(wav, Buffer.from(got.b64, 'base64')); console.log(`[audio] ${got.seconds.toFixed(1)} s`, JSON.stringify(got.log)); if (errors.length) await bye(1, errors.join('\n'));
const whole = spawnSync('ffmpeg', ['-i', wav, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr; console.log(whole.slice(whole.lastIndexOf('Summary:')).trim()); const rows = [];
for (let t = 0; t < got.seconds; t += 5) { const r = spawnSync('ffmpeg', ['-ss', String(t), '-t', '5', '-i', wav, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr; rows.push(`${t}: ${r.match(/mean_volume: (\S+)/)?.[1]}/${r.match(/max_volume: (\S+)/)?.[1]}`); } console.log('seconds: mean/max dB\n' + rows.join('  '));
execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', wav, '-lavfi', 'showspectrumpic=s=1800x600:legend=1:scale=log:fscale=log', path.join(out, 'sound.png')]); await bye(0);
