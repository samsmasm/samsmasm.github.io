// The page in a real browser: node sums2/test/browser.js <url>
// Uses Playwright where there is one, or the puppeteer-core the other unisam tests share.
const fs = require('fs'), path = require('path'), URL = process.argv[2];
// the pretend handwriting comes from the /sums tests
const src = fs.readFileSync(path.join(__dirname, '../../sums/test/browser.js'), 'utf8');
const HELPERS = src.slice(src.indexOf('const HELPERS = ') + 16, src.indexOf('const fakeSpeech')).trim().replace(/;$/, '');
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
(async () => {
  let b, p; const size = { width: 1180, height: 820 };
  try { b = await require('playwright').chromium.launch(); p = await (await b.newContext({ viewport: size, hasTouch: true })).newPage(); }
  catch (e) { b = await require(process.env.HOME + '/.cache/sw-test/node_modules/puppeteer-core').launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] }); p = await b.newPage(); await p.setViewport({ ...size, hasTouch: true }); }
  p.on('pageerror', e => ok(false, 'page error: ' + e.message));
  const open = async () => { await p.goto(URL); await p.evaluate(`(${HELPERS})(); window.go = s => GO[s.split(':')[0]](...s.split(':').slice(1)); window.waitMs = n => new Promise(r => setTimeout(r, n));
    // write every answer; wrong: how many to get wrong first
    window.solve = async (wrong = 0) => { cards.forEach((c, k) => { if (k < wrong) { if (c.q.kind === 'tap') { c.pick = [c.q.opts ? 0 : 0]; paintTap(c); } else writeNum(c, 1); if (c.first === null) c.first = false; } writeNum(c, c.q.ans); }); mark(); await waitMs(900); };`); };
  await open();
  // two children and their scores in /sums
  await p.evaluate(() => { const t = Date.now() - 864e5;
    localStorage.setItem('sums-players', JSON.stringify([{ id: 'a1', name: 'Test A', year: 3, yy: new Date().getFullYear() }, { id: 'b1', name: 'Test B', year: 1, yy: new Date().getFullYear() }]));
    localStorage.setItem('sums-rec-a1', JSON.stringify({ best: {}, history: [{ k: 'fof~3|a|6', t, n: 6, first: 3, ms: 9e4 }, { k: '1:123|+|1:123|12', t: t + 1, n: 12, first: 10, ms: 9e4 }] })); localStorage.setItem('sums-cfg-clock', '{"n":6}'); });
  const theirs = () => p.evaluate(() => JSON.stringify(Object.keys(localStorage).filter(k => k.startsWith('sums-')).sort().map(k => [k, localStorage[k]])));
  const before = await theirs(); await open();
  ok(await p.evaluate(() => players.length === 2 && loadP('a1').log.length === 2 && loadP('a1').base.fof), 'names and scores come over from /sums');
  await open(); ok(await p.evaluate(() => loadP('a1').log.length === 2), 'and only once');

  // every step of every activity: makes a sheet, keeps in the folder, and the right answers mark right
  const bad = await p.evaluate(async () => { const out = []; go('who:a1');
    for (const a in PATH) for (let i = 0; i < PATH[a].length; i++) { try {
      if (ACTS[a].grid) { startSheet(a, i, { fresh: true }); if (!G || $('#gridS').hidden) out.push(a + i + ' no grid'); G = null; continue; }
      startSheet(a, i, { fresh: true }); if (!cards.length) out.push(a + i + ' empty');
      for (const c of cards) if (qMarkup(JSON.parse(JSON.stringify(c.q))).html !== qMarkup(c.q).html) { out.push(a + i + ' question changes when saved'); break; }
      for (const c of cards) c.first = null;
    } catch (e) { out.push(a + i + ' ' + e.message); } } S = null; cards.forEach(c => { c.strokes = []; }); go('names'); return out; });
  ok(!bad.length, 'every step makes a sheet ' + bad.slice(0, 6).join('; '));

  // a day: slot, done, easier, all three
  let r = await p.evaluate(async () => { go('who:a1'); const d = P.day; d.slots[0] = { r: 'know', a: 'muldiv', i: 2 }; d.slots[1] = { r: 'work', a: 'fof', i: startStep('fof', 3) }; go('today'); go('slot:0'); await waitMs(200); await solve(); return { done: !$('#doneS').hidden, t: $('#dTitle').textContent, one: !!P.day.slots[0].id, first: P.log.at(-1).first, n: P.log.at(-1).n }; });
  ok(r.done && r.one && r.first === r.n, 'a finished sheet fills its place: ' + JSON.stringify(r));
  r = await p.evaluate(async () => { $('#doneS [data-f=next]').click(); await waitMs(50); const h = $('#app h1').textContent; go('swap:1'); const a = P.day.slots[1].a; app.querySelector('.alts button').click(); return { h, swapped: P.day.slots[1].a !== a, skip: !!P.skip[a] }; });
  ok(r.h === 'One done, two to go' && r.swapped && r.skip, 'then two to go, and one can be swapped');
  r = await p.evaluate(async () => { go('drawer:1'); startSheet('round', 2); await waitMs(200); await solve(); const pick = P.day.slots[2]; return { pick: pick.a, id: !!pick.id, left: left() }; });
  ok(r.pick === 'round' && r.id && r.left === 1, 'one out of the drawers counts as the one they choose');
  r = await p.evaluate(async () => { hideDone(); startSheet('muldiv', 2, { fresh: true }); await waitMs(200); cards[0].strokes = numStrokes(1, 0, 0); const id = S.id; $('#lvUp').click(); const held = S.id === id; $('#lvUp').click(); const up = S.i === 3; cards.slice(0, 3).forEach(c => writeNum(c, c.q.ans)); await waitMs(200); mark(); const sid = S.id; $('#backBtn').click(); const part = P.log.at(-1); await waitMs(100); startSheet('muldiv', 3); const back = S.id === sid && cards[0].strokes.length > 0; await solve(); const all = P.log.filter(e => e.id === sid); return { held, up, part: part.part, back, once: all.length === 1 && !all[0].part, left: left() }; });
  ok(r.held && r.up, 'a bit harder asks twice when there is writing, then goes up');
  ok(r.part && r.back && r.once, 'a sheet left half done is remembered, picked up again, and counted once ' + JSON.stringify(r));
  r = await p.evaluate(async () => { $('#doneS [data-f=next]').click(); await waitMs(400); const done = where; go('folder'); await waitMs(500); const thumbsN = app.querySelectorAll('.thumb .card').length; app.querySelector('.thumb').click(); await waitMs(400); const cs = views.filter(c => c.strokes.length || (c.pick && c.pick.length)).length; return { done, thumbsN, cs, n: views.length }; });
  ok(r.done === 'alldone' && r.thumbsN >= 3 && r.cs === r.n && r.n > 0, 'three done, and the folder shows the handwriting ' + JSON.stringify(r));

  // level goes up by itself and the report says so
  r = await p.evaluate(async () => { const i = startStep('fof', 3); for (let k = 0; k < 2; k++) { startSheet('fof', i, { fresh: true }); await waitMs(200); await solve(); hideDone(); } return { i, at: follow(P, 'fof', 3).i, log: P.log.filter(e => e.a === 'fof').map(e => e.first + '/' + e.n) }; });
  ok(r.at === r.i + 1, 'two good sheets move the level up ' + JSON.stringify(r));
  r = await p.evaluate(async () => { go('today'); go('lock'); for (const k of '1234') go('key:' + k); const no = where === 'lock'; for (const k of '0987') go('key:' + k); await waitMs(300); const t = app.textContent; go('skill:clock'); go('setlevel:clock:1'); const set = R.base.clock.i === 1 && P.base.clock.i === 1; go('focus:clock'); const f = P.focus[0]; go('names'); go('child:a1'); return { no, rep: /Year 3/.test(t) && /right first time/.test(t), set, f, shut: where === 'names' }; });
  ok(r.no && r.rep && r.set && r.f === 'clock' && r.shut, 'the report needs 0987, sets a level, and locks again ' + JSON.stringify(r));
  r = await p.evaluate(async () => { const n = localStorage.length; go('who:guest'); go('gyear:4'); startSheet('muldiv', 4); await waitMs(200); await solve(); hideDone(); go('names'); return localStorage.length === n && !localStorage['sums2-p-guest']; });
  ok(r, 'Everyone keeps nothing');
  r = await p.evaluate(async () => { unlocked = true; go('settings'); $('#kidName').value = 'Test C'; go('kidadd'); const add = players.length === 3; go('kidgone:b1'); go('kidgone:b1'); await waitMs(300); return { add, gone: !players.some(x => x.id === 'b1') }; });
  await open(); ok(r.add && r.gone && await p.evaluate(() => !players.some(x => x.id === 'b1') && loadP('a1').log.length > 5), 'a child can be added and removed, and stays removed');
  ok(await theirs() === before, 'nothing saved by /sums has changed');

  // how it works: offered under a sheet that is new, not once it has been done; and where a sheet is chosen
  r = await p.evaluate(async () => { go('who:a1'); P.log = P.log.filter(e => e.a !== 'bal'); startSheet('bal', 1, { fresh: true }); await waitMs(200); const isNewHere = !$('#lvHow').hidden; $('#lvHow').click(); const open = !$('#showS').hidden; closeHow(); await solve(); hideDone(); startSheet('bal', 1, { fresh: true }); const later = $('#lvHow').hidden; startSheet('clock', 1, { fresh: true }); const none = $('#lvHow').hidden; S = null; cards.forEach(c => { c.strokes = []; }); go('take:addsub:4'); app.querySelector('.seehow').click(); const take = !$('#showS').hidden; closeHow(); return { isNewHere, open, later, none, take }; });
  ok(Object.values(r).every(Boolean), 'how it works: under a new sheet and where one is chosen ' + JSON.stringify(r));

  // little ones: the first tap says it, the second does it
  r = await p.evaluate(async () => { players[0].year = 1; go('who:a1'); go('else'); const x = app.querySelector('.alt'); x.click(); const still = where === 'else' && x.classList.contains('armed') && screen === 'app'; x.click(); return still && screen !== 'app'; });
  ok(r, 'Years 0 to 2: one tap names it, two open it');
  for (const [w, h] of [[1180, 820], [820, 1180], [390, 844]]) {
    if (p.setViewportSize) await p.setViewportSize({ width: w, height: h }); else await p.setViewport({ width: w, height: h });
    const wide = await p.evaluate(async () => { const out = []; unlocked = true; for (const y of [1, 3]) { players[0].year = y; go('who:a1'); for (const g of ['today', 'swap:2', 'else', 'chest', 'drawer:4', 'take:clock:2', 'folder', 'child:a1', 'skill:fof', 'map', 'settings', 'names']) { if (g === 'swap:2') P.day.slots[2] = { r: 'pick', a: 'map', i: 1 }; go(g); await waitMs(60); if (document.documentElement.scrollWidth > innerWidth) out.push(y + g); } } return out; });
    ok(!wide.length, `${w} by ${h}: nothing runs off the side ${wide}`);
  }
  await b.close(); console.log(fails ? `${fails} failed` : 'all good'); process.exit(fails ? 1 : 0);
})();
