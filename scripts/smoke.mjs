// Real input against a running server. Parts run on their own so they can go in parallel:
//   node scripts/smoke.mjs mouse|touch|keys|perf [url]
import { chromium } from 'playwright-core';
const part = process.argv[2] ?? 'mouse', url = process.argv[3] ?? 'http://localhost:5261/';
const touch = part === 'touch';
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', ...(part === 'perf' ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : [])] });
const c = await b.newContext({ viewport: touch ? { width: 390, height: 844 } : { width: 1440, height: 900 }, deviceScaleFactor: touch || part === 'perf' ? 2 : 1, hasTouch: touch, isMobile: touch, reducedMotion: part === 'keys' ? 'reduce' : 'no-preference' });
const p = await c.newPage(), errs = []; let bad = 0;
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && errs.push(m.text())); p.on('pageerror', (e) => errs.push(e.message)); p.on('requestfailed', (r) => errs.push('failed ' + r.url()));
const ok = (v, t) => { console.log(v ? 'ok  ' : 'FAIL', t); if (!v) bad++; };
await p.goto(url); await p.waitForSelector('html.ready', { timeout: 30000 }); await p.waitForTimeout(500);
const pos = async (n) => { const r = await p.locator(`#marks button[data-n="${n}"]`).evaluate((e) => { const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }); return r; };
const h2 = () => p.locator('#panel h2').textContent({ timeout: 1500 }).catch(() => null);
const pressed = (id) => p.locator(`#folds button[data-id="${id}"]`).getAttribute('aria-pressed');
const noon = () => p.evaluate(() => +document.documentElement.dataset.noon);
const NAMES = ['Justice', 'Perplexity', 'Cowardice', 'Fear', 'Anger', 'Idleness', 'Grief and envy', 'Excess of appetite', 'Simple ignorance', 'Compound ignorance'];
// inner balance point on screen, from the rim and centre (perspective is close to linear here; aim, don't measure)
const inner = async (n) => { const a = await pos(n), o = await pos(0); return [o[0] + (a[0] - o[0]) * .54, o[1] + (a[1] - o[1]) * .54]; };
const cdp = touch ? await c.newCDPSession(p) : null;
async function drag(a, z, steps = 14) {
  if (touch) {
    const s = (type, q) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [{ x: q[0], y: q[1] }] : [] });
    await s('touchStart', a); for (let i = 1; i <= steps; i++) { await s('touchMove', [a[0] + (z[0] - a[0]) * i / steps, a[1] + (z[1] - a[1]) * i / steps]); await p.waitForTimeout(12); } await s('touchEnd');
  } else { await p.mouse.move(...a); await p.mouse.down(); for (let i = 1; i <= steps; i++) { await p.mouse.move(a[0] + (z[0] - a[0]) * i / steps, a[1] + (z[1] - a[1]) * i / steps); await p.waitForTimeout(12); } await p.mouse.up(); }
}
const tap = (q) => (touch ? p.touchscreen.tap(...q) : p.mouse.click(...q));

if (part === 'mouse' || part === 'touch') {
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]) { await tap(await pos(n)); await p.waitForTimeout(60); ok(await h2() === NAMES[n], `${touch ? 'tap' : 'click'} ${n} → ${await h2()}`); }
  for (const [id, v] of [[9, 'Wisdom'], [3, 'Courage'], [6, 'Temperance']]) {
    const from = await pos(id), to = await inner(id);
    await drag(from, to); await p.waitForTimeout(1100);
    ok(await pressed(id) === 'true', `drag folds ${v}`);
    const at = await pos(id), d = Math.hypot(at[0] - to[0], at[1] - to[1]); ok(d < 14, `  stone rests at the balance point (${d.toFixed(1)} px off aim)`);
    if (id !== 6) ok(await h2() === v, `  panel says ${v}`);
    if (id === 9) { ok(await noon() === 0, '  one virtue does not open the centre'); }
  }
  await p.waitForTimeout(4800); ok(await noon() === 1, 'three in balance → noon'); ok(await h2() === 'Justice', 'panel turns to Justice');
  await p.screenshot({ path: `capture/smoke-${part}-noon.png` });
  await drag(await pos(3), [2 * (await pos(3))[0] - (await pos(0))[0], 2 * (await pos(3))[1] - (await pos(0))[1]]); await p.waitForTimeout(2600);
  ok(await pressed(3) === 'false' && await noon() === 0, 'dragging courage back out closes the centre'); ok(await h2() === 'Fear', 'panel says Fear');
  // a short nudge must not fold a leaf
  const f = await pos(3), o = await pos(0); await drag(f, [f[0] + (o[0] - f[0]) * .07, f[1] + (o[1] - f[1]) * .07], 6); await p.waitForTimeout(400); ok(await pressed(3) === 'false', 'a nudge springs back');
  // orbit on empty table, then Reset
  const w = await pos(1), start = touch ? [300, 95] : [860, 120]; await drag(start, [start[0] - 90, start[1] + 40]); await p.waitForTimeout(700); const w2 = await pos(1); ok(Math.hypot(w[0] - w2[0], w[1] - w2[1]) > 15, 'dragging the table orbits');
  await p.click('#reset'); await p.waitForTimeout(1800); const w3 = await pos(1); ok(Math.hypot(w[0] - w3[0], w[1] - w3[1]) < 2.5, 'Reset returns the view'); ok(await pressed(9) === 'false', 'Reset unfolds');
  await p.click('#line'); await p.waitForTimeout(2500); ok(await p.locator('.digits span.on').count() === 1, 'line shows its digit'); const seen = new Set(); for (let i = 0; i < 18; i++) { seen.add(await p.locator('.digits span.on').textContent()); await p.waitForTimeout(400); } ok(seen.size >= 2, `digits advance (${[...seen].join('')})`);
  await p.click('#line'); ok(await p.locator('#line').getAttribute('aria-pressed') === 'false', 'line stops');
  if (touch) { const r = await p.evaluate(() => ({ x: document.documentElement.scrollWidth, small: [...document.querySelectorAll('#controls button')].filter((e) => e.getBoundingClientRect().height < 44).length, clip: [...document.querySelectorAll('#side button')].filter((e) => { const q = e.getBoundingClientRect(); return q.right > innerWidth || q.left < 0 || q.bottom > innerHeight; }).length })); ok(r.x <= 390 && !r.small && !r.clip, 'phone: no overflow, 44 px targets'); }
}
if (part === 'keys') {
  for (const n of [4, 9]) { await p.keyboard.press(String(n)); ok(await h2() === NAMES[n], `key ${n}`); }
  await p.focus('#panel button.main'); await p.keyboard.press('Enter'); await p.waitForTimeout(200); ok(await h2() === 'Wisdom', 'Enter folds from the panel'); ok(await p.evaluate(() => document.activeElement.id) === 'panel', 'focus is not lost');
  for (const id of [3, 6]) { await p.focus(`#folds button[data-id="${id}"]`); await p.keyboard.press('Space'); } await p.waitForTimeout(500); ok(await noon() === 1, 'reduced motion: noon arrives without the animation');
  await p.focus('#marks button[data-n="5"]'); await p.keyboard.press('Enter'); ok(await h2() === 'Idleness', 'points are reachable by Tab');
  await p.keyboard.press('Escape'); ok(await p.locator('#panel .lead').count() === 1, 'Escape returns to the opening');
  await p.click('#open-about'); ok(await p.locator('#about h2').isVisible(), 'About opens'); ok(await p.locator('#about tbody tr').count() === 3, 'nine points as a table'); await p.screenshot({ path: 'capture/smoke-about.png' });
  await p.keyboard.press('Escape'); ok(!(await p.locator('#about').isVisible()), 'Escape closes About');
  for (const [w, h] of [[844, 390], [768, 1024], [1024, 768], [320, 640], [1920, 1080]]) {
    await p.setViewportSize({ width: w, height: h }); await p.keyboard.press('9'); await p.waitForTimeout(250);
    const r = await p.evaluate(() => { const s = document.querySelector('#side').getBoundingClientRect(), row = s.left < 4, ms = [...document.querySelectorAll('#marks button')].map((e) => { const q = e.getBoundingClientRect(); return [q.x + 24, q.y + 24]; }); const pn = document.querySelector('#panel'), ct = document.querySelector('#controls').getBoundingClientRect(); return { off: ms.filter(([x, y]) => x < 0 || y < 0 || (row ? y > s.top : x > s.left) || x > innerWidth || y > innerHeight).length, cut: ct.bottom > innerHeight + 1 || ct.right > innerWidth + 1, panel: pn.clientHeight }; });
    ok(!r.off && !r.cut && r.panel > 90, `${w}×${h}: figure clear of the text ${JSON.stringify(r)}`); await p.screenshot({ path: `capture/size-${w}.png` });
  }
}
if (part === 'perf') {
  const fps = () => p.evaluate(() => new Promise((r) => { let n = 0; const t = performance.now(); const f = () => { n++; const d = performance.now() - t; d > 4000 ? r(Math.round(n / d * 1000)) : requestAnimationFrame(f); }; f(); }));
  console.log('uncapped fps, candle, 2880×1800:', await fps()); for (const id of [9, 3, 6]) await p.click(`#folds button[data-id="${id}"]`); await p.waitForTimeout(6500); console.log('uncapped fps, noon:', await fps());
}
ok(!errs.length, `no console errors ${errs.slice(0, 3).join(' | ').slice(0, 700)}`);
await b.close(); process.exit(bad ? 1 : 0);
