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
const openBuilder = async () => { if ((await page.getAttribute('#builder', 'open')) === null) await page.click('#builder > summary'); };
const snap = async (n) => { if (shots) await page.screenshot({ path: `${shots}/${n}.png`, fullPage: true }); };
const url = base + '/reports2/';

await page.goto(url); await page.evaluate(() => localStorage.clear()); await page.goto(url);
if (!(await page.textContent('h1')).includes('Report comments')) fail('welcome heading');
const quote = await page.textContent('.quote');
if (!quote.includes('Maya') || !/\bHer\b/.test(quote)) fail('example should be Maya, she/her: ' + quote);
if (!/well-reasoned thinking and a willingness to take risks with ideas/.test(quote)) fail('example should show Analytical and Bold thinking: ' + quote);
if (!(await page.textContent('.example')).includes('Bold thinking')) fail('Bold thinking chip missing');
if (!(await page.textContent('#nav')).includes('Backup')) fail('Backup missing from menu');
if ((await page.$$('.compare figure')).length !== 2) fail('comment bank vs blended picture missing');
if ((await page.$$('.compare .page')).length !== 2) fail('picture pages missing');
await snap('1-welcome');

await page.click('[data-action=startSample]');
await page.waitForSelector('#detail .preview textarea');
// On a 13-inch MacBook Air browser window (about 1470 x 830) every tick button and the comment fit without scrolling
await page.setViewportSize({ width: 1470, height: 830 });
const lowest = await page.evaluate(() => Math.max(...[...document.querySelectorAll('#detail .chip, #detail .preview textarea')].map(e => e.getBoundingClientRect().bottom)));
if (lowest > 830) fail('students page needs scrolling at 1470x830: lowest element at ' + Math.round(lowest));
await snap('2b-students-macbook');
await page.setViewportSize({ width: 1200, height: 900 });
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
await page.fill('#cpre-SAMPLE', 'This term we studied markets.');
if (!(await page.textContent('#cnt-alex_rivera_sample_a')).includes('with the preamble')) fail('preamble count missing');
await snap('4-comments');

// Class step, add students by pasting plain names
await page.click('.mast nav [data-step=class]');
await page.fill('#paste', 'Sarah Smith F\nTom Jones');
await page.fill('#defcls', 'ECON');
await page.fill('#defblock', 'B');
await page.click('[data-action=addStudents]');
if (!(await page.textContent('#app')).includes('made-up students were removed')) fail('sample not replaced by real class');
await snap('5-class');

// Bank editor: add a category and an option, check validation updates
await page.click('[data-action=copyBankFor]');
await page.waitForSelector('#bankcheck');
const nCats = (await page.$$('.cat')).length;
await page.click('[data-action=addCat]');
if ((await page.$$('.cat')).length !== nCats + 1) fail('category not added');
await snap('6-editor');
await page.click('[data-action=closeBank]');

// Saving: one status bar. No backup yet -> download -> up to date -> change -> warns -> restore works
let status = await page.textContent('#status');
if (!/Saved in this browser/.test(status) || !/No backup file yet/.test(status)) fail('status bar before backup: ' + status);
const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#status [data-action=backup]')]);
const backupPath = (process.env.TMPDIR || '/tmp') + '/rcg2-smoke-backup.json';
await dl.saveAs(backupPath);
if (!/up to date/.test(await page.textContent('#status'))) fail('status after backup');
await page.click('.mast nav [data-step=students]');
await page.click('#list .item >> text=Sarah');
await page.click('#detail .chip[data-cat=effort]:not([aria-pressed=true])');
if (!/due/i.test(await page.textContent('#nav [data-action=backup]'))) fail('menu should show backup due after a change');

// Add your own choice while ticking
await page.click('[data-action=openOwn][data-ocat=strengths]');
await page.click('[data-action=saveOwn]');
if (!(await page.textContent('#detail')).includes('Give the choice a short button label')) fail('empty own choice should be refused');
await page.fill('#own-label', 'Resilient');
await page.fill('#own-text', 'resilience under pressure.');
await page.click('[data-action=saveOwn]');
const own = page.locator('#detail .chip[data-cat=strengths]', { hasText: 'Resilient' });
if ((await own.getAttribute('aria-pressed')) !== 'true') fail('own choice should be ticked');
if (!(await page.inputValue('#detail textarea')).includes('resilience under pressure')) fail('own wording missing from comment: ' + await page.inputValue('#detail textarea'));

// Restore from the backup file puts the earlier state back (no Resilient choice)
await page.click('.mast nav [data-step=class]');
if (!/Changes since your last backup/.test(await page.textContent('#status'))) fail('class page status should warn after a change');
await page.setInputFiles('#status input[type=file]', backupPath);
await page.waitForSelector('text=Backup restored');
await page.click('.mast nav [data-step=students]');
await page.click('#list .item >> text=Sarah');
if (await page.locator('#detail .chip', { hasText: 'Resilient' }).count()) fail('restore did not roll back');
if (/due/i.test(await page.textContent('#nav [data-action=backup]'))) fail('backup should not be due right after restore');

// Old (version 2) bank: loads, and the understanding x effort pairing wording is editable
await page.click('.mast nav [data-step=class]');
const oldBank = { class_codes: ['OLD'], meta: { subject_label: 'Old Econ', skills_phrase: 'x' },
  opening: { quiet: { default: '[NAME] is quiet.' }, group: { default: '[NAME] works in groups.' }, social: { default: '[NAME] is social.' } },
  opening_double: { 'group+quiet': '[NAME] is quiet and works in groups.' },
  performance: { strong: { diligent: '[THEIR_CAP] understanding is strong and diligent.' } },
  qual_phrases: { analytical: 'analytical depth' }, progress_note: '[THEIR_CAP] progress is strong.',
  next_steps: { read: 'reading widely' }, predicted_grade: { high: '[NAME] is predicted high.' } };
await openBuilder();
await page.fill('#bankpaste', JSON.stringify(oldBank));
await page.click('[data-action=addBankPaste]');
await page.click('summary:has-text("Comment banks")');
await page.locator('.cat', { hasText: 'Old Econ' }).filter({ hasText: /\d+ categories/ }).locator('[data-action=editBank]').click();
await page.waitForSelector('text=Combined wording: Understanding + Effort');
const pairBox = page.locator('textarea[data-bind="pairs.0.texts.strong+diligent"]');
if (!(await pairBox.inputValue()).includes('understanding is strong and diligent')) fail('pair wording not shown');
await pairBox.fill('[THEIR_CAP] understanding is strong; [NAME] works hard.');
if (/Fix:/.test(await page.textContent('#bankcheck'))) fail('converted bank should have no errors: ' + await page.textContent('#bankcheck'));
await page.click('[data-action=closeBank]');

// New bank from the default set has the default categories ready to edit
await page.click('summary:has-text("Comment banks")');
await page.click('[data-action=newBank][data-kind=default]');
await page.waitForSelector('#bankcheck');
if ((await page.locator('.cat strong', { hasText: /^\d+\. / }).count()) < 6) fail('default set should bring its categories');
await page.click('[data-action=closeBank]');

// Menu Save and Backup
await page.click('#nav [data-action=saveNow]');
if ((await page.textContent('#nav [data-action=saveNow]')) !== 'Saved') fail('Save button should confirm');
await page.click('.mast nav [data-step=students]');
await page.click('#list .item >> text=Sarah');
if ((await page.getAttribute('#detail [data-action=setGender][data-g=F]', 'aria-pressed')) !== 'true') fail('Sarah should be she/her from the F');
if (!(await page.textContent('#detail')).includes('block B')) fail('block B from the block box');

// Bank builder: choose categories and types, the prompt lists exactly those, the reply decides the buttons
await page.click('.mast nav [data-step=class]');
await openBuilder();
const strengths = page.locator('.bcat', { hasText: 'Standout qualities' });
await strengths.locator('label.btype', { hasText: 'Reflective' }).locator('input').uncheck();
await strengths.locator('input[type=text]').fill('Leadership');
await strengths.locator('[data-action=bAddType]').click();
await page.locator('.bcat', { hasText: 'Progress' }).locator('input[type=checkbox]').first().uncheck();
await page.fill('#bnewcat', 'Homework');
await page.selectOption('#bnewsel', 'one');
await page.fill('#bnewtypes', 'Always done, Usually done');
await page.click('[data-action=bAddCat]');
if (!(await page.getAttribute('#builder', 'open') !== null)) fail('builder should stay open');
const prompt = await page.textContent('#promptText');
if (!prompt.includes('"label": "Leadership"')) fail('prompt missing added type');
if (prompt.includes('"Reflective"')) fail('prompt should not include unticked type');
if (prompt.includes('"id": "progress"')) fail('prompt should not include unticked category');
if (!prompt.includes('"label": "Homework"') || !prompt.includes('"id": "always_done"')) fail('prompt missing custom category');
// Pretend to be the chatbot: fill in every text and paste the reply back for ECON
const skel = JSON.parse(prompt.slice(prompt.indexOf('{\n')));
skel.meta.subject_label = 'Built Bank'; skel.meta.skills_phrase = 'core skills';
for (const c of skel.categories) for (const o of c.options) o.text = c.mode === 'list' ? 'showing ' + o.label.toLowerCase() : '[NAME] shows ' + o.label.toLowerCase() + '.';
await page.fill('#bankpaste', 'Here you go:\n```json\n' + JSON.stringify(skel) + '\n```');
await page.click('[data-action=addBankPaste]');
if (!(await page.textContent('#app')).includes('Now used by ECON')) fail('built bank should be assigned to ECON');
await page.click('.mast nav [data-step=students]');
await page.click('#list .item >> text=Sarah');
const det = await page.textContent('#detail');
if (!det.includes('Leadership') || !det.includes('Always done')) fail('buttons should come from the pasted bank');
if (det.includes('Reflective') || /Progress\s*choose one/.test(det)) fail('unticked type or category should not be a button');
await page.locator('#detail .chip', { hasText: 'Always done' }).click();
if (!(await page.inputValue('#detail textarea')).includes('Sarah shows always done.')) fail('built bank wording missing from comment');

// Pasting a chatbot reply with extra text and code fences around the JSON
await page.click('.mast nav [data-step=class]');
await openBuilder();
await page.fill('#bankpaste', 'Here is your bank:\n```json\n' + JSON.stringify({ meta: { subject_label: 'Pasted Bank' }, categories: [{ label: 'Effort', select: 'one', options: [{ label: 'Good', text: '[NAME] works well.' }] }] }) + '\n```\nLet me know!');
await page.click('[data-action=addBankPaste]');
if (!(await page.textContent('#app')).includes('Added: Pasted Bank')) fail('fenced chatbot reply should import');

// Made-up students: 60 in 6 classes
await page.click('[data-action=fillRandom]');
if (!(await page.textContent('#app')).includes('Added 60 made-up students')) fail('random names message');
await page.click('.mast nav [data-step=students]');
if ((await page.locator('#list .item').count()) !== 62) fail('expected 60 made-up + 2 real students, got ' + await page.locator('#list .item').count());
if ((await page.locator('#list .group').count()) !== 7) fail('expected 6 made-up class groups + ECON B');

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
