// node scripts/shot.mjs <name> [--w 1440 --h 900 --dpr 1] [--fold 9,3,6] [--js "code"] [--clip x,y,w,h] [--wait ms]
import { chromium } from 'playwright-core';
const a = process.argv.slice(2), o = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const c = await b.newContext({ viewport: { width: +o('w', 1440), height: +o('h', 900) }, deviceScaleFactor: +o('dpr', 1), hasTouch: a.includes('--touch'), isMobile: a.includes('--touch') });
const p = await c.newPage(); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 900))); p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
const t0 = Date.now(); await p.goto(o('url', 'http://localhost:5261/')); await p.waitForSelector('html.ready', { timeout: 30000 }); console.log('ready ms', Date.now() - t0);
if (o('fold')) for (const id of o('fold').split(',')) await p.click(`#folds button[data-id="${id}"]`);
if (o('js')) console.log(JSON.stringify(await p.evaluate(o('js'))));
await p.waitForTimeout(+o('wait', 3200));
const clip = o('clip')?.split(',').map(Number);
await p.screenshot({ path: `${process.env.OUT ?? 'capture'}/${a[0]}.png`, ...(clip && { clip: { x: clip[0], y: clip[1], width: clip[2], height: clip[3] } }) });
await b.close();
