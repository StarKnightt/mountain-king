// How hard is he? Lets the machine fight him many times without pictures.   node tools/sim.mjs --skills 0.45,0.7,1 --n 6 [--nobuild]
import path from 'node:path';
import { build } from 'vite';
import { serve, launch, assertGPU, watchPage, bye } from './lib/browser.mjs';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1] ?? true; };
if (!process.argv.includes('--nobuild')) await build({ logLevel: 'error', mode: 'test' });
const base = await serve(path.resolve('dist')), browser = await launch(), page = await browser.newPage({ viewport: { width: 640, height: 360 } }), errors = watchPage(page, {});
await page.goto(`${base}/?hud=0&hold=1&q=low`); await assertGPU(page); await page.waitForFunction(() => window.__mk?.ready || window.__mkError, null, { timeout: 240000 }); const fail = await page.evaluate(() => window.__mkError); if (fail) await bye(1, fail);
for (const skill of String(arg('skills', '0.45,0.7,1')).split(',').map(Number)) { const r = []; for (let i = 0; i < Number(arg('n', 5)); i++) { const x = await page.evaluate(([s, way]) => window.__mk.sim({ skill: s, way }), [skill, String(arg('way', 'knight'))]); r.push(x); if (process.argv.includes('--log')) console.log(JSON.stringify(x)); } const won = r.filter((x) => x.end === 'climb'); console.log(`skill ${skill}: won ${won.length}/${r.length}, seconds ${r.map((x) => x.t).join(' ')}, stone left ${r.map((x) => x.stone).join(' ')}, parries ${r.map((x) => x.parries).join(' ')}, hits ${r.map((x) => x.hits).join(' ')}`); }
if (errors.length) { console.log('ERRORS\n' + [...new Set(errors)].slice(0, 5).join('\n')); await bye(1); } await bye(0);
