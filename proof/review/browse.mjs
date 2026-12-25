// Opens a page in a real browser, does the steps in order from a fresh copy of the page, and prints what is visible.
// Usage: node browse.mjs <url> <steps.json> [name for screenshots]
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const [url, file, name = 'shot'] = process.argv.slice(2);
if (!/^http:\/\/127\.0\.0\.1:\d+\/$/.test(url)) { console.error('Only the screen under review can be opened.'); process.exit(2); }
const steps = JSON.parse(readFileSync(file, 'utf8'));
const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', locale: 'en-GB', timezoneId: 'UTC' });
await context.route((u) => u.hostname !== '127.0.0.1', (r) => { console.log(`! the page tried to open ${r.request().url()}`); return r.fulfill({ status: 200, contentType: 'text/html', body: 'blocked' }); });
const page = await context.newPage();
page.setDefaultTimeout(5000);
await page.goto(url); await page.waitForTimeout(300);
const focus = () => page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return 'focus: page'; const r = e.getBoundingClientRect(); const label = e.getAttribute('aria-label') || (e.labels && e.labels[0]?.innerText) || e.innerText || ''; return `focus: ${e.getAttribute('role') || e.tagName.toLowerCase()} "${label.replace(/\s+/g, ' ').slice(0, 80)}" at ${Math.round(r.x)},${Math.round(r.y)}`; });
let n = 0;
for (const step of steps) {
  const [what, a, b, c] = step;
  try {
    const target = () => page.getByRole(a, { name: b, exact: false }).nth(c ?? 0);
    if (what === 'mode') for (const [k, v] of [['Theme', a], ['Density', b]]) { const s = page.getByRole('button', { name: new RegExp(`^${k}:`) }).first(); if (!(await s.innerText()).toLowerCase().includes(v)) await s.click(); }
    else if (what === 'click') await target().click();
    else if (what === 'clickText') await page.getByText(a, { exact: false }).nth(b ?? 0).click();
    else if (what === 'fill') await page.getByLabel(a, { exact: false }).nth(c ?? 0).fill(b);
    else if (what === 'select') await page.getByLabel(a, { exact: false }).nth(c ?? 0).selectOption({ label: b });
    else if (what === 'press') for (let i = 0; i < (b ?? 1); i++) { await page.keyboard.press(a); await page.waitForTimeout(60); console.log(`${a}: ${await focus()}`); }
    else if (what === 'type') await page.keyboard.type(a);
    else if (what === 'wait') await page.waitForTimeout(Math.min(a, 5000));
    else if (what === 'focus') console.log(await focus());
    else if (what === 'shot') { const path = `${name}-${++n}.png`; await page.screenshot({ path, fullPage: a === 'full' }); console.log(`saved ${path}`); }
    else if (what === 'text') console.log(await page.locator('body').ariaSnapshot());
    else throw new Error(`unknown step ${what}`);
    if (!['shot', 'text', 'focus', 'press'].includes(what)) console.log(`ok ${JSON.stringify(step)}`);
    await page.waitForTimeout(120);
  } catch (e) { console.log(`FAILED ${JSON.stringify(step)}: ${e.message.split('\n')[0]}`); }
}
await browser.close();
