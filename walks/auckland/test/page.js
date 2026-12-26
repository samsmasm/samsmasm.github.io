/* Opens the Auckland map at phone and desktop size and uses it:  node walks/auckland/test/page.js
   Map tiles are replaced by a plain background. Screenshots go to /tmp/auckland. */
const { execSync } = require('child_process'), http = require('http'), fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const root = path.resolve(__dirname, '../../..'), out = '/tmp/auckland'; fs.mkdirSync(out, { recursive: true });
const types = { '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
let bad = 0; const ok = (t, ...x) => { if (!t) bad++; console.log(t ? 'ok  ' : 'FAIL', ...x); };
const server = http.createServer((q, r) => { let p = root + decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, async () => {
  const url = `http://localhost:${server.address().port}/walks/auckland/`, b = await pw.chromium.launch({ args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all([['phone', 375, 740], ['desktop', 1280, 800]].map(async ([size, width, height]) => {
    const c = await b.newContext({ viewport: { width, height }, geolocation: { latitude: -36.8325, longitude: 174.7958 }, permissions: ['geolocation'] }), p = await c.newPage(), errors = [];
    p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load/.test(m.text()) && errors.push(m.text()));
    await p.route(/openfreemap/, r => r.fulfill({ json: { version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#eef0ea' } }] } }));
    await p.route(/wikimedia/, r => r.abort());
    const say = (t, ...x) => ok(t, size, ...x), shot = n => p.screenshot({ path: `${out}/${size}-${n}.png` });
    const sane = async n => { const r = await p.evaluate(() => { const x = document.querySelector('#panel'); return [document.documentElement.scrollWidth > innerWidth || x.scrollWidth > x.clientWidth, /undefined|\[object|NaN/.test(document.body.innerText)]; }); if (r[0] || r[1]) say(false, n, r[0] ? 'too wide' : '', r[1] ? 'shows undefined' : ''); };
    const walked = () => p.waitForFunction(() => auckland.walk && document.querySelector('#result h3, #result .sum'), null, { timeout: 20000 });
    await p.goto(url); await p.waitForFunction(() => window.auckland?.map?.isStyleLoaded()); await p.waitForTimeout(400); await shot('1-start'); await sane('start');
    const total = await p.evaluate(() => auckland.events.length);
    const onMap = await p.evaluate(() => { let n = 0; for (const e of document.querySelectorAll('.pin')) n += e.classList.contains('many') ? +e.innerText : 1; return n; });
    say(onMap === total, 'every event is on the map:', onMap);
    if (size === 'phone') await p.click('summary'); await p.click('[data-t="war"]'); await p.click('[data-p="2"]');
    const f = await p.evaluate(() => [document.querySelectorAll('.stops li').length, auckland.events.filter(e => e.tags.includes('war') && e.year >= 1840 && e.year < 1870).length, document.querySelector('#count').textContent]);
    say(f[0] === f[1] && f[0] > 0, 'filter war, 1840 to 1869:', f[2]); await shot('2-filter');
    await p.click('[data-clear]'); say((await p.locator('.stops li').count()) === total, 'clearing brings them all back');
    let cites = 0; for (const id of await p.evaluate(() => auckland.events.map(e => e.id))) { await p.evaluate(i => { location.hash = 'e=' + i; }, id); await p.waitForTimeout(25); await sane(id); const n = await p.locator('.cite a').count(); cites += n; if (!n) say(false, id, 'has no source'); }
    say(cites > 150, 'every event opens,', cites, 'source links');
    await p.evaluate(() => { location.hash = 'e=mechanicsbay'; }); await p.waitForTimeout(1100); await shot('3-event');
    await p.click('#all'); await p.waitForTimeout(200); await p.click('[data-walk="new"]'); await p.waitForTimeout(200); await shot('4-new');
    await p.click('[data-here]'); await walked(); await p.waitForTimeout(1200); await shot('5-walk'); await sane('walk');
    let w = await p.evaluate(() => [auckland.walk.stops.length, auckland.walk.metres, document.querySelectorAll('.pin.stop').length, auckland.map.getSource('route')._data?.features?.length ?? auckland.map.getSource('route').serialize().data.features.length]);
    say(w[0] > 5 && w[1] <= 5000 && w[2] === w[0] && w[3] === w[0] + 1, 'walk from where I am:', w[0], 'places,', Math.round(w[1]), 'm');
    const before = w[0]; await p.evaluate(() => { const l = document.querySelector('#len'); l.value = 9; l.dispatchEvent(new Event('input', { bubbles: true })); }); await p.waitForTimeout(500); await walked();
    w = await p.evaluate(() => [auckland.walk.stops.length, auckland.walk.metres]); say(w[0] > before && w[1] <= 9000, 'longer walk:', w[0], 'places,', Math.round(w[1]), 'm');
    await p.click('[data-loop="0"]'); await p.waitForTimeout(100); await walked(); const one = await p.evaluate(() => [auckland.walk.stops.length, auckland.walk.legs.length]); say(one[0] >= w[0] && one[0] === one[1], 'ending anywhere:', one[0], 'places');
    await p.locator('#result .go').click(); await p.waitForTimeout(900); await shot('6-stop'); await p.click('#next'); await p.waitForTimeout(200);
    say(/^Stop 2 of/.test(await p.locator('.when').innerText()), 'next stop'); await sane('stop');
    const link = await p.evaluate(() => location.href), q = await c.newPage(); await q.route(/openfreemap/, r => r.abort()); await q.goto(link); await q.waitForFunction(() => window.auckland?.walk?.stops).catch(() => {});
    say(await q.evaluate(() => auckland.walk?.stops.length) === one[0], 'the link gives the same walk'); await q.close();
    await p.click('#all'); await p.waitForTimeout(900); const box = await p.locator('#map').boundingBox(); await p.mouse.click(box.x + 40, box.y + box.height - 40); await p.waitForTimeout(400);
    say((await p.evaluate(() => location.href)) !== link, 'tapping the map moves the start');
    await p.evaluate(() => { location.hash = 'w=-36.60,174.45,1,1'; }); await p.waitForTimeout(300); await walked(); say(/no street|No places/.test(await p.locator('#result').innerText()), 'nowhere near:', (await p.locator('#result .sum').innerText())); 
    say(!errors.length, 'no errors', errors.slice(0, 3).join('; ')); await c.close();
  }));
  await b.close(); server.close(); process.exit(bad ? 1 : 0);
});
