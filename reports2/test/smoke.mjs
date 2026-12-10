// Smoke test: clicks through the whole flow in headless Chromium and fails on any console error.
// Usage: node test/smoke.mjs <base url, default http://localhost:8123> [screenshot dir]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // needs playwright resolvable (NODE_PATH or local install)
const base = process.argv[2] || 'http://localhost:8123';
const shots = process.argv[3] || null;
const errors = [];
const fail = (m) => { console.error('FAIL: ' + m); process.exitCode = 1; };
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 } });
const page = await ctx.newPage();
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
const snap = async (n) => { if (shots) await page.screenshot({ path: `${shots}/${n}.png`, fullPage: true }); };
const url = base + '/reports2/';

await page.goto(url); await page.evaluate(() => localStorage.clear()); await page.goto(url);
if (!(await page.textContent('h1')).includes('Report comments')) fail('welcome heading');
if (!(await page.textContent('.quote')).includes('Alex')) fail('example comment missing');
await snap('1-welcome');

await page.click('[data-action=startSample]');
await page.waitForSelector('#detail .preview textarea');
let ta = await page.inputValue('#detail textarea');
if (!ta.includes('Alex')) fail('sample comment should mention Alex, got: ' + ta);
await snap('2-students');

// tick another chip and check the live comment changes
const before = await page.inputValue('#detail textarea');
await page.click('#detail .chip[data-cat=effort]:not([aria-pressed=true])');
const after = await page.inputValue('#detail textarea');
if (before === after) fail('comment did not change after ticking a chip');

// edit, then tick: stale notice must appear
await page.fill('#detail textarea', 'My own words about Alex.');
await page.click('#detail .chip[data-cat=understanding]:not([aria-pressed=true])');
if (!(await page.textContent('#detail')).includes('You edited this comment')) fail('stale-edit notice missing');
await page.click('[data-action=keepEdit]');
if ((await page.inputValue('#detail textarea')) !== 'My own words about Alex.') fail('edit was lost');
await page.click('[data-action=regen]');

// untouched student with no ticks: pick things, over-limit then shorten
await page.click('#list .item >> text=Jordan');
for (const cat of ['approach','understanding','effort','strengths','steps','progress','outlook']) {
  const n = (await page.$$(`#detail .chip[data-cat=${cat}]`)).length;
  for (let i = 0; i < Math.min(3, n); i++) await page.locator(`#detail .chip[data-cat=${cat}]`).nth(i).click();
}
const long = await page.inputValue('#detail textarea');
if (long.length <= 500) fail('expected an over-limit comment, got ' + long.length);
await page.click('[data-action=shorten]');
const short = await page.inputValue('#detail textarea');
if (short.length > 500 || short.length < 100) fail('shorten gave ' + short.length);
await snap('3-shortened');

await page.click('[data-action=go][data-step=comments]');
await page.waitForSelector('.ccard');
if ((await page.$$('.ccard')).length !== 6) fail('expected 6 comment cards');
await snap('4-comments');

// Class step, add students by pasting plain names
await page.click('.mast nav [data-step=class]');
await page.fill('#paste', 'Sarah Smith\nTom Jones');
await page.fill('#defcls', 'ECON');
await page.click('[data-action=addStudents]');
if (!(await page.textContent('#app')).includes('The sample class was removed')) fail('sample not replaced by real class');
await snap('5-class');

// Bank editor: add a category and an option, check validation updates
await page.click('[data-action=copyBankFor]');
await page.waitForSelector('#bankcheck');
const nCats = (await page.$$('.cat')).length;
await page.click('[data-action=addCat]');
if ((await page.$$('.cat')).length !== nCats + 1) fail('category not added');
await snap('6-editor');
await page.click('[data-action=closeBank]');

// Reload keeps state
await page.reload();
await page.click('.mast nav [data-step=students]');
if (!(await page.textContent('#list')).includes('Sarah')) fail('state lost on reload');

// Phone width
await page.setViewportSize({ width: 390, height: 800 });
await snap('7-phone-students');
await page.click('.mast nav [data-step=welcome]');
await snap('8-phone-welcome');

if (errors.length) { errors.forEach(e => console.error(e)); process.exitCode = 1; }
await browser.close();
console.log(process.exitCode ? 'SMOKE FAILED' : 'SMOKE OK');
