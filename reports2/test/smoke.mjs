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
await page.addInitScript((b) => { window.RCG_GIS_SRC = b + '/reports2/test/fake/gsi.js'; window.RCG_GOOGLE_CLIENT_ID = 'test-client.apps.googleusercontent.com'; window.RCG_SYNC_MS = 200; }, base);
// A pretend Google Drive: records what the app sends and answers like the real API.
const drive = { files: {}, docs: [], auth: [] };
await page.route('https://www.googleapis.com/**', async (route) => {
  const req = route.request(), u = new URL(req.url()), body = req.postData() || '';
  drive.auth.push(req.headers()['authorization']);
  const meta = body ? JSON.parse(body.split('\r\n\r\n')[1].split('\r\n--')[0]) : null;
  const media = body ? body.split('\r\n\r\n').slice(2).join('\r\n\r\n').replace(/\r\n--[^\r\n]*--$/, '') : '';
  const json = (o) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
  if (req.method() === 'POST' && u.pathname === '/upload/drive/v3/files') {
    if (meta.mimeType === 'application/vnd.google-apps.document') { drive.docs.push({ meta, media }); return json({ id: 'doc1', webViewLink: 'https://docs.google.com/document/d/doc1/edit' }); }
    drive.files.f1 = { meta, media, modifiedTime: new Date().toISOString() }; return json({ id: 'f1', modifiedTime: drive.files.f1.modifiedTime });
  }
  if (req.method() === 'PATCH' && u.pathname === '/upload/drive/v3/files/f1') { drive.files.f1.media = media; drive.files.f1.modifiedTime = new Date().toISOString(); return json({ id: 'f1' }); }
  if (req.method() === 'GET' && u.pathname === '/drive/v3/about') return json({ user: { emailAddress: 'teacher@example.com' } });
  if (req.method() === 'GET' && u.pathname === '/drive/v3/files') return json({ files: Object.entries(drive.files).map(([id, f]) => ({ id, name: f.meta.name, modifiedTime: f.modifiedTime })) });
  if (req.method() === 'GET' && u.pathname === '/drive/v3/files/f1') return route.fulfill({ status: 200, contentType: 'application/json', body: drive.files.f1.media });
  return route.fulfill({ status: 404, body: 'not found' });
});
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
if (!/due/i.test(await page.textContent('#nav [data-action=backupMenu]'))) fail('menu should show backup due after a change');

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
if (/due/i.test(await page.textContent('#nav [data-action=backupMenu]'))) fail('backup should not be due right after restore');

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
await page.locator('.cat', { hasText: 'Old Econ' }).filter({ hasText: /\d+ categories/ }).locator('[data-action=explore]').click();
await page.waitForSelector('text=Understanding + Effort');
const pairBox = page.locator('textarea[data-xbind="pairs.0.texts.strong+diligent"]');
if (!(await pairBox.inputValue()).includes('understanding is strong and diligent')) fail('pair wording not shown');
await pairBox.fill('[THEIR_CAP] understanding is strong; [NAME] works hard.');
if (!(await page.textContent('#xq-0-strong\\+diligent')).includes('Her understanding is strong; Alex works hard.')) fail('pair preview should update as you type');
if (/problem/.test(await page.textContent('.xtop'))) fail('converted bank should have no problems: ' + await page.textContent('.xtop'));
await page.click('.mast nav [data-step=class]');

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

// Unsubmitted typing survives switching tabs; each tab has an address; Back moves between tabs
await page.click('.mast nav [data-step=class]');
await page.fill('#paste', 'Draft Person F');
await page.click('.mast nav [data-step=students]');
if ((await page.evaluate(() => location.hash)) !== '#students') fail('students tab should be at #students');
await page.goBack();
await page.waitForFunction(() => document.body.dataset.step === 'class');
if ((await page.evaluate(() => location.hash)) !== '#class') fail('Back should return to #class');
if ((await page.inputValue('#paste')) !== 'Draft Person F') fail('typed student list should survive switching tabs');
await page.goForward();
await page.waitForFunction(() => document.body.dataset.step === 'students');
await page.click('.mast nav [data-step=class]');
await page.fill('#paste', '');

// Two pastes with the Class box left empty become two classes, each keeping its own bank; a class can be renamed
await page.click('.mast nav [data-step=class]');
await page.fill('#defcls', ''); await page.fill('#defblock', '');
await page.fill('#paste', 'Gina Geo F'); await page.click('[data-action=addStudents]');
await page.fill('#defcls', ''); await page.fill('#paste', 'Bea Biz F'); await page.click('[data-action=addStudents]');
if (!(await page.textContent('#app')).includes('CLASS 2')) fail('second empty-class paste should make CLASS 2');
await page.fill('#rename-class_1', 'geo'); await page.click('[data-action=renameClass][data-cls="CLASS 1"]');
if (!(await page.textContent('#app')).includes('CLASS 1 is now called GEO')) fail('rename message');
await page.click('[data-action=copyBankFor][data-cls=GEO]'); await page.click('[data-action=closeBank]');
await page.click('.mast nav [data-step=students]');
await page.click('#list .item >> text=Bea');
await page.selectOption('#sbank', { label: 'Default set' });
await page.click('#list .item >> text=Gina');
if (!(await page.locator('#sbank option:checked').textContent()).includes('(GEO)')) fail('GEO should keep its own bank after CLASS 2 changes');
if (!(await page.textContent('#detail')).includes('GEO uses')) fail('students tab should name the class');
await page.click('.mast nav [data-step=class]');
await page.click('[data-action=removeClass][data-cls=GEO]'); await page.click('[data-action=removeClass][data-cls=GEO]');
await page.click('[data-action=removeClass][data-cls="CLASS 2"]'); await page.click('[data-action=removeClass][data-cls="CLASS 2"]');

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
await page.fill('#b-cls', 'econ'); await page.press('#b-cls', 'Tab');
if (!(await page.getAttribute('#builder', 'open') !== null)) fail('builder should stay open');
const prompt = await page.textContent('#promptText');
if (!prompt.includes('"label": "Leadership"')) fail('prompt missing added type');
if (prompt.includes('"Reflective"')) fail('prompt should not include unticked type');
if (prompt.includes('"id": "progress"')) fail('prompt should not include unticked category');
if (!prompt.includes('"label": "Homework"') || !prompt.includes('"id": "always_done"')) fail('prompt missing custom category');
if (!prompt.includes('my class "ECON"') || !/"class_codes": \[\s*"ECON"\s*\]/.test(prompt)) fail('prompt should carry the class');
if (!prompt.includes('"label": "Skill strengths"') || !prompt.includes('"label": "Skills to develop"')) fail('prompt missing the skill categories');
if (!prompt.includes('"label": "Drawing and explaining diagrams"')) fail('ECON class should get the IB skill list');
if ((await page.inputValue('#b-skills')) !== 'ib') fail('skill set should follow the ECON class');
if (/ask me for the skills/i.test(prompt)) fail('prompt should not ask for skills now that they are in the JSON');
if (!prompt.includes('the options are skills I have already chosen') || !prompt.includes('"[NAME] is now developing"')) fail('prompt should explain the skill categories');
if (!prompt.includes('"blend_into": "approach"') || !prompt.includes('"short": ""') || !prompt.includes('"alts": [')) fail('prompt should ask for short openings and other versions');
if (!prompt.includes('Avoid repeats')) fail('prompt should tell the chatbot to avoid repeats');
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
if (!(await page.locator('#sbank option:checked').textContent()).includes('Built Bank')) fail('students tab should show the class bank');
// Changing the bank on the students tab changes it on the class page too
const otherBank = await page.locator('#sbank option', { hasText: 'Default set' }).first().getAttribute('value');
await page.selectOption('#sbank', otherBank);
await page.click('.mast nav [data-step=class]');
if ((await page.inputValue('#bk-ECON')) !== otherBank) fail('class page should follow the students tab bank choice');
await page.selectOption('#bk-ECON', { label: 'Built Bank' });
await page.click('.mast nav [data-step=students]');
await page.click('#list .item >> text=Sarah');
if (!(await page.locator('#sbank option:checked').textContent()).includes('Built Bank')) fail('students tab should follow the class page bank choice');
await page.locator('#detail .chip', { hasText: 'Always done' }).click();
if (!(await page.inputValue('#detail textarea')).includes('Sarah shows always done.')) fail('built bank wording missing from comment');

// Pasting a chatbot reply with extra text and code fences around the JSON
await page.click('.mast nav [data-step=class]');
await openBuilder();
await page.fill('#bankpaste', 'Here is your bank:\n```json\n' + JSON.stringify({ meta: { subject_label: 'Pasted Bank' }, categories: [{ label: 'Effort', select: 'one', options: [{ label: 'Good', text: '[NAME] works well.' }] }] }) + '\n```\nLet me know!');
await page.click('[data-action=addBankPaste]');
if (!(await page.textContent('#app')).includes('Added: Pasted Bank')) fail('fenced chatbot reply should import');

// Order switch: a class default, flipped for one student, and flipped back
await page.fill('#defcls', 'SWAP'); await page.fill('#defblock', ''); await page.fill('#paste', 'Maya Lee F\nTim Ray M'); await page.click('[data-action=addStudents]');
await page.selectOption('#bk-SWAP', { label: 'Default set' });
await page.click('.mast nav [data-step=students]');
const tickAll = async (name) => { await page.click(`#list .item >> text=${name}`); for (const c of ['approach', 'effort', 'understanding', 'steps']) await page.locator(`#detail .chip[data-cat=${c}]`).first().click(); };
const said = () => page.inputValue('#detail textarea');
await tickAll('Maya'); await tickAll('Tim');
if (!(await said()).startsWith('Tim has been')) fail('class disposition should lead by default: ' + await said());
await page.click('#detail [data-action=setLead][data-lead=academic]');
if (!/^Tim's understanding .* In class, he has been|^Tim's understanding .* He has been/.test(await said())) fail('flipped order: ' + await said());
await snap('8-flipped');
await page.click('#list .item >> text=Maya');
if (!(await said()).startsWith('Maya has been')) fail('flipping Tim should leave Maya alone');
await page.click('.mast nav [data-step=class]'); await page.selectOption('#ld-SWAP', 'academic');
await page.click('.mast nav [data-step=students]'); await page.click('#list .item >> text=Maya');
if (!(await said()).startsWith("Maya's understanding")) fail('class default should apply to Maya');
await page.click('.mast nav [data-step=comments]');
const mayaCard = page.locator('.ccard', { hasText: 'Maya Lee' });
await mayaCard.locator('[data-action=setLead][data-lead=class]').click();
if (!(await mayaCard.locator('textarea').inputValue()).startsWith('Maya has been')) fail('the switch should work on the comments page');
await snap('9-comments-switch');

// Banks page: rest a button, reorder, and freshen into a copy that keeps the buttons
await page.click('.mast nav [data-step=banks]');
await page.locator('.filters [data-action=explore]', { hasText: /^Default set/ }).first().click();
const qi = await page.evaluate(() => [...document.querySelectorAll('section.xcat h3')].findIndex(h => h.textContent.startsWith('Next steps')));
const row = (j) => page.locator(`[data-action=xToggle][data-i="${qi}"][data-j="${j}"]`);
await row(0).click(); await row(1).click();
if ((await row(0).textContent()) !== 'Off') fail('button should be off');
await page.click(`[data-action=xMove][data-i="${qi}"][data-j="2"][data-d="-1"]`);
if ((await page.inputValue(`[data-xbind="categories.${qi}.options.1.label"]`)) !== 'Ask questions') fail('Up should move a choice');
await page.click('[data-action=freshOpen]');
await page.fill('#fresh-note', 'More exam preparation');
const fp = await page.textContent('#freshText');
if (!fp.includes('More exam preparation') || fp.includes('"id": "read"') || /Maya|Tim/.test(fp)) fail('freshen prompt: note in, resting buttons and names out');
await snap('10-banks-freshen');
const fj = JSON.parse(fp.slice(fp.indexOf('{\n')));
fj.categories.find(c => c.id === 'approach').options.forEach(o => { o.text = '[NAME] has been a calm start.'; o.short = '[NAME] has been a calm start'; });
fj.categories.find(c => c.id === 'effort').options.pop();
await page.fill('#fresh-reply', '```json\n' + JSON.stringify(fj) + '\n```'); await page.click('[data-action=freshAdd]');
const fmsg = await page.textContent('#app');
if (!/Added "Default set \(fresh \d{4}\)"/.test(fmsg) || !fmsg.includes('1 button was missing')) fail('freshen message');
if ((await row(0).textContent()) !== 'Off') fail('a rested button should stay off in the fresh copy');
await page.locator('.filters [data-action=explore]', { hasText: /^Default set \(SWAP|^Default set$/ }).first().click();
if ((await page.inputValue('[data-xbind="categories.0.options.0.text"]')).includes('calm start')) fail('the old bank must not change');
await page.click('.mast nav [data-step=students]'); await page.click('#list .item >> text=Maya');
if (!(await page.locator('#detail .chip[data-cat=steps]', { hasText: 'Read widely' }).count())) fail('a rested button stays for a student who has it ticked');
if (await page.locator('#detail .chip[data-cat=steps]', { hasText: 'Prepare for class' }).count()) fail('a rested button should leave step 2');
await page.click('.mast nav [data-step=banks]');
await page.locator('.filters [data-action=explore]', { hasText: /^Default set \(SWAP|^Default set$/ }).first().click();
await row(0).click(); await page.click(`[data-action=xToggle][data-i="${qi}"][data-j="2"]`);
await page.click('.mast nav [data-step=class]');
await page.click('[data-action=removeClass][data-cls=SWAP]'); await page.click('[data-action=removeClass][data-cls=SWAP]');

// Made-up students: 60 in 6 classes
await page.click('[data-action=fillRandom]');
if (!(await page.textContent('#app')).includes('Added 60 made-up students')) fail('random names message');
await page.click('.mast nav [data-step=students]');
if ((await page.locator('#list .item').count()) !== 62) fail('expected 60 made-up + 2 real students, got ' + await page.locator('#list .item').count());
if ((await page.locator('#list .group').count()) !== 7) fail('expected 6 made-up class groups + ECON B');

// FMW skill list
await page.click('.mast nav [data-step=class]'); await openBuilder();
await page.selectOption('#b-skills', 'fmw');
if (!(await page.textContent('#promptText')).includes('"label": "Evaluating sources"')) fail('FMW skill list missing from prompt');
if ((await page.textContent('#promptText')).includes('Drawing and explaining diagrams')) fail('IB skills should be replaced by FMW skills');

// Class page: a class on the default set gets a "Make a bank for this class" button that fills in the builder
await page.click('.mast nav [data-step=class]');
const engCard = page.locator('.cat', { hasText: '20 students' }).first();
await engCard.locator('[data-action=makeBankFor]').click();
if ((await page.inputValue('#b-cls')) !== (await engCard.locator('strong').first().textContent())) fail('make-a-bank should fill the class into the builder');

// Banks explorer: edit wording, see it read back, and the students page uses it
await page.click('.mast nav [data-step=banks]');
if ((await page.evaluate(() => document.body.dataset.step)) !== 'banks') fail('Banks menu item should open the explorer');
await page.locator('.filters [data-action=explore]', { hasText: /^Default set \(/ }).first().click();
const firstText = page.locator('textarea[data-xbind="categories.0.options.0.text"]');
await firstText.fill('[NAME] listens carefully and thinks before speaking.');
await page.fill('#x-name', 'Jo'); await page.click('[data-action=xG][data-g=M]');
if (!(await page.textContent('#xp-0-0')).includes('Jo listens carefully')) fail('explorer preview should read the edit with the sample name');
await page.fill('#x-q', 'listens');
if ((await page.locator('.xtable tbody tr:not([hidden])').count()) !== 1) fail('find should narrow to one row');

await page.fill('#x-q', '');
// Other versions of a sentence are edited one per line
const more = page.locator('textarea[data-xbind="categories.1.options.0.alts"]');
await more.evaluate(e => { e.closest('details').open = true; });
await more.fill('First other version.\n\nSecond other version.');
const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('rcg2_state_v1')).banks.flatMap(b => ((b.categories[1] || { options: [{}] }).options[0].alts || [])).filter(x => /other version/.test(x)));
if (kept.length !== 2) fail('other versions should save as a list: ' + JSON.stringify(kept));
if (!(await page.locator('.xshort').count())) fail('short form box missing for the opening');
await snap('9-banks');

// Google: sign in, save to Drive, restore from Drive, export a Google Doc
await page.click('#nav [data-action=backupMenu]');
await page.click('#status [data-action=gSignIn]');
await page.waitForSelector('text=Signed in as teacher@example.com');
await page.click('#status [data-action=gSave]');
await page.waitForSelector('text=Saved to your Google Drive');
if (!drive.files.f1 || drive.files.f1.meta.appProperties.rcg2 !== 'backup') fail('Drive backup should be tagged as this tool\'s');
if (!JSON.parse(drive.files.f1.media).state.students.length) fail('Drive backup should hold the students');
if (drive.auth.some(a => a !== 'Bearer fake-token')) fail('every Drive call should carry the Google token');
const scopes = await page.evaluate(() => window.__rcgScopes);
if (scopes !== 'https://www.googleapis.com/auth/drive.file') fail('only the drive.file scope should be asked for: ' + scopes);
if (await page.evaluate(() => Object.keys(localStorage).filter(k => k !== 'rcg2_state_v1').length)) fail('nothing but the app state should be in localStorage');
if (/token|teacher@example\.com/.test(await page.evaluate(() => localStorage.getItem('rcg2_state_v1')))) fail('no Google token or email should be saved');
if (/due/i.test(await page.textContent('#nav [data-action=backupMenu]'))) fail('backup not due after saving to Drive');
// While signed in, a change (here, bank wording) is copied to Drive by itself
await page.fill('textarea[data-xbind="categories.0.options.1.text"]', '[NAME] works generously with others in groups.');
await page.waitForFunction(() => !/due/i.test(document.querySelector('#nav [data-action=backupMenu]').textContent), null, { timeout: 5000 });
if (!drive.files.f1.media.includes('works generously with others in groups')) fail('bank change should be saved to Drive automatically');
if (!(await page.textContent('#status')).includes('Saved to Google Drive at')) fail('panel should say when it last saved to Drive');
await page.click('#nav [data-action=saveNow]');
await page.click('#status [data-action=gSave]');
await page.waitForSelector('text=Saved to your Google Drive');
if (Object.keys(drive.files).length !== 1) fail('second save should update the same Drive file, not make a new one');
await page.click('#status [data-action=gList]');
await page.click('#status [data-action=gRestore]');
await page.waitForSelector('text=Restored from your Google Drive backup');
await page.click('#status [data-action=backupMenu]');
await page.click('.mast nav [data-step=comments]');
await page.click('[data-action=gExportDoc]');
await page.waitForSelector('text=Your Google Doc is ready');
if (drive.docs.length !== 1 || !drive.docs[0].media.includes('Sarah Smith')) fail('Google Doc export should contain the comments');
if (!(await page.getAttribute('a[href*="docs.google.com"]', 'href')).includes('doc1')) fail('Doc link missing');

// Reload keeps state
await page.reload();
await page.click('.mast nav [data-step=students]');
if (!(await page.textContent('#list')).includes('Sarah')) fail('state lost on reload');

// Opening an address goes straight to that tab
await page.goto(url + '#comments');
if ((await page.evaluate(() => document.body.dataset.step)) !== 'comments') fail('#comments should open the comments tab');

// Phone width
await page.setViewportSize({ width: 390, height: 800 });
await snap('7-phone-students');
await page.click('.mast nav [data-step=welcome]');
await snap('8-phone-welcome');

if (errors.length) { errors.forEach(e => console.error(e)); process.exitCode = 1; }
await browser.close();
console.log(process.exitCode ? 'SMOKE FAILED' : 'SMOKE OK');
