/* Opens every walk, every city page and the front page at phone and desktop size. From the repo root:
     node walks/tools/test.js            all walks
     node walks/tools/test.js hoian      one walk
   Needs Playwright (npm i -g playwright). Map tiles and photos are left out, so this checks the page, not them.
   Screenshots go to /tmp/walks. Exits with an error if anything is wrong. */
const { execSync } = require('child_process'), http = require('http'), fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const root = path.resolve(__dirname, '../..'), out = '/tmp/walks';
fs.mkdirSync(out, { recursive: true });
const walks = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(root + '/walks').filter(d => fs.existsSync(`${root}/walks/${d}/walk.json`));
const types = { '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
let failed = false;
const say = (ok, ...x) => { if (!ok) failed = true; console.log(ok ? 'ok  ' : 'FAIL', ...x); };
const server = http.createServer((q, r) => {
  let p = root + decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(b); });
}).listen(0, async () => {
  const base = `http://localhost:${server.address().port}/walks/`, chrome = '/usr/bin/google-chrome';
  const b = await pw.chromium.launch({ executablePath: fs.existsSync(chrome) ? chrome : undefined, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [size, width, height] of [['phone', 375, 740], ['desktop', 1280, 800]]) {
    for (const w of walks) {
      const p = await b.newPage({ viewport: { width, height } }), bad = [];
      p.on('pageerror', e => bad.push(e.message));
      await p.route(/openfreemap/, r => r.fulfill({ json: { version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#eef0ea' } }] } }));
      await p.route(/wikimedia/, r => r.abort());
      await p.goto(base + w + '/'); await p.waitForTimeout(2000);
      await p.screenshot({ path: `${out}/${w}-${size}-start.png` });
      const stops = await p.evaluate(() => walk.W.stops.map(s => s.id)), all = await p.evaluate(() => walk.W.stops.concat(walk.W.extras).map(s => s.id));
      let cites = 0;
      for (const id of all) {
        await p.evaluate(i => { location.hash = i; }, id); await p.waitForTimeout(60);
        const r = await p.evaluate(() => { const x = document.querySelector('#panel'); return { wide: document.documentElement.scrollWidth > innerWidth || x.scrollWidth > x.clientWidth, junk: /undefined|\[object/.test(document.body.innerText), cites: document.querySelectorAll('.cite a').length }; });
        cites += r.cites;
        if (r.wide) bad.push(id + ' is too wide'); if (r.junk) bad.push(id + ' shows undefined'); if (!r.cites) bad.push(id + ' has no source');
      }
      const last = stops[stops.length - 1];
      await p.evaluate(() => { location.hash = ''; }); await p.waitForTimeout(600);
      await p.locator(`.pin[data-go="${last}"]`).click({ timeout: 4000 }).catch(() => bad.push('the last pin cannot be clicked'));
      await p.waitForTimeout(1200);
      if (await p.evaluate(() => location.hash) !== '#' + last) bad.push('clicking a pin does not open it');
      if (!await p.evaluate(() => !!walk.map.getLayer('route'))) bad.push('no route line');
      await p.screenshot({ path: `${out}/${w}-${size}-stop.png` });
      say(!bad.length, w, size, `${all.length} places, ${cites} source links`, bad.join('; ')); await p.close();
    }
    const cities = process.argv.length > 2 ? [] : fs.readdirSync(root + '/walks').filter(d => fs.existsSync(`${root}/walks/${d}/events.json`));
    for (const c of cities) {
      const p = await b.newPage({ viewport: { width, height } }), bad = []; p.on('pageerror', e => bad.push(e.message));
      await p.route(/openfreemap/, r => r.fulfill({ json: { version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#eef0ea' } }] } }));
      await p.route(/wikimedia/, r => r.abort());
      await p.goto(base + c + '/'); await p.waitForFunction(() => window.city?.map?.isStyleLoaded()); await p.waitForTimeout(500);
      await p.screenshot({ path: `${out}/${c}-${size}-start.png` });
      const [want, got, plans] = await p.evaluate(() => [city.events.filter(e => e.lat != null).length, [...document.querySelectorAll('.pin')].reduce((n, e) => n + (e.classList.contains('many') ? +e.innerText : 1), 0), document.querySelectorAll('.plans a').length]);
      if (want !== got) bad.push(`${got} of ${want} places on the map`); if (!plans) bad.push('no planned walks');
      const r = await p.evaluate(async () => { const bad = []; for (const e of city.events) { location.hash = 'e=' + e.id; await new Promise(f => setTimeout(f, 30)); const x = document.querySelector('#panel');
        if (x.scrollWidth > x.clientWidth || document.documentElement.scrollWidth > innerWidth) bad.push(e.id + ' is too wide'); if (/undefined|\[object|NaN/.test(document.body.innerText)) bad.push(e.id + ' shows undefined');
        if (!document.querySelector('.cite a')) bad.push(e.id + ' has no source'); if (document.querySelector('#body h2').textContent !== e.title) bad.push(e.id + ' does not open'); } return bad; });
      await p.waitForTimeout(900); await p.screenshot({ path: `${out}/${c}-${size}-place.png` });
      bad.push(...r); say(!bad.length, c, size, `${want} dots, ${plans} planned`, bad.slice(0, 6).join('; ')); await p.close();
    }
    const p = await b.newPage({ viewport: { width, height } });
    await p.goto(base); await p.waitForTimeout(600);
    await p.screenshot({ path: `${out}/front-${size}.png`, fullPage: true });
    const links = await p.evaluate(() => [...document.querySelectorAll('.cities a')].map(a => a.getAttribute('href').replace('/', '')));
    say(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && links.length > 0 && cities.every(c => links.includes(c)), 'front page', size, 'lists', links.join(', ')); await p.close();
  }
  await b.close(); server.close(); process.exit(failed ? 1 : 0);
});
