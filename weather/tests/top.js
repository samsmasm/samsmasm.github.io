// Checks the top of the page (city now, next 12 hours, your places, 7 days) and the model cards,
// with a fake Open-Meteo (tests/fake.js) and with Open-Meteo unreachable. Run: node top.js
const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');
const { fake } = require('./fake');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

let fails = 0;
function check(name, cond, info) { console.log((cond ? 'ok   ' : 'FAIL ') + name + (info ? '  [' + info + ']' : '')); if (!cond) fails++; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function load(mode, store) {
  const dom = new JSDOM(html, {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.test/weather/',
    beforeParse(win) {
      Object.keys(store || {}).forEach((k) => win.localStorage.setItem(k, store[k]));
      win.fetch = (url) => mode === 'live'
        ? Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(fake(String(url))) })
        : Promise.reject(new Error('offline'));
      win.addEventListener('error', (e) => { console.log('PAGE ERROR', e.message); fails++; });
    }
  });
  await wait(mode === 'live' ? 600 : 7000); // offline: let the retries run out
  return dom;
}
const bad = (t) => /NaN|undefined|Infinity/.test(t);

(async () => {
  // 1. live: Ho Chi Minh City at the top
  let dom = await load('live', { wbr: JSON.stringify({ city: 'ho-chi-minh-city', places: ['auckland', 'london'] }) });
  let w = dom.window, d = w.document, q = (s) => d.querySelector(s), qa = (s) => Array.from(d.querySelectorAll(s));
  const top = q('#glance').textContent.replace(/\s+/g, ' ');
  check('top names the city', q('#gName').textContent === 'Ho Chi Minh City');
  check('top has a temperature and feels like', /\d+°C/.test(q('.gnow .num').textContent) && /\d+°/.test(q('.gnow .feel').textContent), q('.gnow').textContent.replace(/\s+/g, ' '));
  check('top: no NaN/undefined', !bad(top), top.slice(0, 200));
  check('top: 6 facts', qa('#glance .facts > div').length === 6);
  check('top: 12-hour strip with 12 temperatures', q('#glance .strip12').querySelectorAll('.t12').length === 12);
  check('top: 12-hour strip has temperature and feels like lines', q('#glance .strip12').querySelectorAll('polyline').length === 2);
  check('hours: three graphs to swipe, days labelled every 3 hours', qa('#swipe .strip12').length === 3 && qa('#swipe .strip12')[1].querySelectorAll('.t12').length === 8 && qa('[data-hrs]').length === 3, qa('[data-hrs]').map((b) => b.textContent).join());
  check('agreement: a statement for temperature and rain', qa('.agrow').length === 2 && qa('.agrow b').every((b) => /: models (agree|mostly agree|partly disagree|disagree)$/.test(b.textContent)), qa('.agrow').map((r) => r.textContent).join(' | '));
  const hv = [1, 2, 3, 4, 5, 6, 7, 8].map((r) => qa('.mtable tbody tr')[r]), gp = (c) => { const v = hv.map((r) => +r.children[c].textContent), m = v.reduce((a, b) => a + b) / 8; return v.reduce((a, b) => a + Math.abs(b - m), 0) / 8; };
  check('agreement: gap matches the table', Math.abs((gp(1) + gp(2)) / 2 - parseFloat(q('.agrow p span').textContent.match(/[\d.]+/)[0])) < 0.11);
  check('top: live status line', /8 models · updated/.test(q('.gstat').textContent), q('.gstat').textContent);
  check('top: today low to high, no tomorrow line (7 days has it)', /Today [\d.]+° to [\d.]+°/.test(top) && !/Tomorrow:/.test(top));
  check('order: city, now, 7 days, models', qa('#citybar, #glance, #week, #models, #fcBox, #extras, #notes').map((n) => n.id).join() === 'citybar,glance,week,models,fcBox,extras,notes');
  check('city list closed at first', q('#cityPanel').hidden);
  q('#cityBtn').click();
  check('tap the name: list opens', !q('#cityPanel').hidden && q('#cityBtn').getAttribute('aria-expanded') === 'true');
  check('no verdict words at the top', !/agree closely|treat the middle|Best|Hardest|Severe|muggy/i.test(top));
  const rows = qa('#prows .prow');
  check('places: two rows', rows.length === 2, rows.map((r) => r.textContent.replace(/\s+/g, ' ')).join(' | '));
  check('places: no NaN', !bad(q('#prows').textContent));
  const wk = q('#week').textContent;
  check('week: 7 days', qa('#week .wd').length === 7, qa('#week .wd').map((n) => n.textContent).join(','));
  check('week: no NaN', !bad(wk) && !bad(q('#week').innerHTML));
  check('week: later days have fewer models', /\/7 ·/.test(wk) && /\/8 ·/.test(wk));
  check('no negative rain', !/[-−]0\.\d/.test(wk) && !/[-−]0\.\d/.test(q('#fcBox').textContent));
  check('model table: average, 8 models, spread', qa('.mtable tbody tr').length === 10 && /^Average/.test(q('.mtable tbody tr').textContent));
  const cell = (r, c) => +qa('.mtable tbody tr')[r].children[c].textContent;
  const highs = [1, 2, 3, 4, 5, 6, 7, 8].map((r) => cell(r, 1));
  check('model table: average is the mean of the models', Math.abs(highs.reduce((a, b) => a + b, 0) / 8 - cell(0, 1)) < 0.11, highs.join());
  check('model table: spread is highest minus lowest', Math.abs(Math.max(...highs) - Math.min(...highs) - cell(9, 1)) < 0.11);
  check('table and 7 days agree', q('#week .wrow').textContent.includes(Math.round(cell(0, 1)) + '°'));
  const fcText = q('#fcBox').textContent;
  check('model cards live, no example label', !/Example/.test(fcText));
  check('model cards: no heat level or best/hardest', !/Heat level|Best|Hardest/.test(fcText));
  check('model cards: no NaN', !bad(fcText));
  check('city table not loaded while folded', q('#extras').open === false && /Example data/.test(q('#status').textContent));

  // tap a saved place: it moves to the top
  rows[0].click(); await wait(400);
  check('choosing a city closes the list', q('#cityPanel').hidden);
  check('tap Auckland: top shows it', q('#gName').textContent === 'Auckland' && /Auckland/.test(q('#mWhere').textContent));
  check('Auckland row marked current', q('#prows .prow[aria-current="true"]').getAttribute('data-id') === 'auckland');
  // save toggle
  q('#saveBtn').click();
  check('unsave Auckland', qa('#prows .prow').length === 1 && q('#saveBtn').textContent === '☆ Save');
  q('#saveBtn').click();
  // the city table loads once opened
  q('#extras').open = true; q('#extras').dispatchEvent(new w.Event('toggle')); await wait(800);
  check('opening the table loads it', /Live/.test(q('#status').textContent), q('#status').textContent);
  check('no guessing game, no wet bulb section, no page header text',
    !q('#gameBtn') && !q('#guessCard') && !q('#detail') && !q('header') && !/Guess|Each model's own forecast is further down/.test(d.body.textContent));
  check('wet bulb is a fact tile and a table column', /Wet bulb/.test(q('#glance .facts').textContent) && /Wet bulb/i.test(q('#lhead').textContent));
  // finder
  const f = q('#find'); f.value = 'hanoi'; f.dispatchEvent(new w.Event('input', { bubbles: true }));
  q('#findList button').click(); await wait(400);
  check('finder puts Hanoi at the top', q('#gName').textContent === 'Hanoi');
  // any city: not in the 152, found by name
  f.value = 'ballarat'; f.dispatchEvent(new w.Event('input', { bubbles: true })); await wait(900);
  const hit = qa('#findList button').find((b) => /Ballarat/.test(b.textContent));
  check('search finds a city outside the list', !!hit, q('#findList').textContent);
  hit.click(); await wait(700);
  check('searched city goes to the top with live figures', q('#gName').textContent === 'Ballarat' && !!q('.gnow') && !bad(q('#glance').textContent), q('#glance').textContent.replace(/\s+/g, ' ').slice(0, 100));
  q('#saveBtn').click();
  check('searched city can be saved', qa('#prows .prow').some((r) => /Ballarat/.test(r.textContent)));
  check('searched city kept for next visit', /ballarat/i.test(w.localStorage.getItem('wx-custom') || ''));
  const saved = w.localStorage.getItem('wx-glance');
  check('figures kept for saved places', saved && JSON.parse(saved).auckland && JSON.parse(saved).london, saved && Object.keys(JSON.parse(saved)).join(','));
  // other days in the model cards
  q('#fcBox [data-fcday="2"]').click();
  check('model cards day 3: no NaN', !bad(q('#fcBox').textContent));
  // a later day from the 7-day list: figures only, no charts
  qa('#week .wrow')[5].click();
  check('day 6 from the 7-day list: table, fewer models, no charts', qa('.mtable tbody tr').length === 9 && qa('#fcBox svg').length === 0 && !bad(q('#fcBox').textContent));
  q('[data-diff="1"]').click();
  check('difference view: signed figures', /[+−]\d/.test(q('.mtable').textContent));
  qa('#week .wrow')[0].click(); q('.mpick').click();
  check('tap a model: followed in table and charts', qa('.mtable tr.dim').length === 7 && qa('svg .ml.on').length === 1);
  const keep = {}; for (let i = 0; i < w.localStorage.length; i++) { const k = w.localStorage.key(i); keep[k] = w.localStorage.getItem(k); }
  w.close();

  // 2. offline with no saved figures: no example values anywhere at the top
  dom = await load('offline', { wbr: JSON.stringify({ city: 'da-nang' }) });
  d = dom.window.document; q = (s) => d.querySelector(s);
  check('offline, nothing kept: says so', /Could not reach Open-Meteo/.test(q('#glance').textContent), q('#glance').textContent.replace(/\s+/g, ' ').slice(0, 120));
  check('offline: no numbers at the top', !q('.gnow'));
  check('offline: model cards say could not load', /Could not load the models/.test(q('#fcBox').textContent));
  dom.window.close();

  // 3. offline with saved figures from run 1: shown, with their age
  dom = await load('offline', keep);
  d = dom.window.document; q = (s) => d.querySelector(s);
  check('offline, kept: last city shown', /Ballarat/.test(q('#gName').textContent) && !!q('.gnow'));
  check('offline, kept: marked as old', /Figures from .* ago|just now/.test(q('.gstat').textContent), q('.gstat').textContent);
  check('offline, kept: saved rows shown faded', d.querySelectorAll('#prows .prow.stale').length === 3);
  dom.window.close();

  console.log(fails ? fails + ' failed' : 'all passed');
  process.exit(fails ? 1 : 0);
})();
