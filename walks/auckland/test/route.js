/* Checks the walk maker without a browser:  node walks/auckland/test/route.js */
const fs = require('fs'), path = require('path'), R = require('../route.js'), here = path.join(__dirname, '..');
const ix = JSON.parse(fs.readFileSync(here + '/graph/index.json')), events = JSON.parse(fs.readFileSync(here + '/events.json')).events, have = new Set(ix.tiles);
const places = events.map(e => ({ lat: (e.stand || [e.lat])[0], lon: (e.stand || [0, e.lon])[1], star: e.star }));
let bad = 0; const ok = (t, ...x) => { if (!t) bad++; console.log(t ? 'ok  ' : 'FAIL', ...x); };
const load = (lat, lon, m) => { const g = new R.Streets(lat, ix.tile, ix.unit); for (const [x, y] of R.tilesNear(lat, lon, m, ix.tile, have)) g.add(fs.readFileSync(`${here}/graph/${x}_${y}.bin`), x, y); return g; };
const line = (a, b) => Math.hypot((a[0] - b[0]) * 111320, (a[1] - b[1]) * 111320 * Math.cos(a[0] * Math.PI / 180));

/* every event can be reached from a street */
const all = load(-36.9, 174.8, 1e5);
events.forEach((e, i) => { const s = all.snap(places[i].lat, places[i].lon); if (!s || s.off > 100) ok(false, e.id, 'is', s ? Math.round(s.off) + ' m from a street or path' : 'not near any street'); });

/* walks from several starts: within the limit, joined up, no place twice */
for (const [name, lat, lon, km, loop] of [['Britomart', -36.8443, 174.7668, 5, 1], ['Britomart', -36.8443, 174.7668, 5, 0], ['Britomart', -36.8443, 174.7668, 15, 1], ['Devonport ferry', -36.8325, 174.7958, 3, 1], ['Devonport ferry', -36.8325, 174.7958, 8, 1], ['Devonport ferry', -36.8325, 174.7958, 15, 0], ['Ōkahu Bay', -36.8512, 174.8135, 8, 1], ['Māngere Bridge', -36.9412, 174.7840, 6, 1], ['Mission Bay', -36.8478, 174.8310, 1, 1]]) {
  const t = Date.now(), g = load(lat, lon, km * 1000 / (loop ? 2 : 1) + 300), r = R.plan(g, { lat, lon }, places, km * 1000, loop), ms = Date.now() - t;
  const pts = r.legs.flatMap(l => l.line), drawn = pts.slice(1).reduce((s, p, i) => s + line(pts[i], p), 0), jump = Math.max(0, ...pts.slice(1).map((p, i) => { const d = line(pts[i], p); return d; })), gaps = r.legs.slice(1).filter((l, i) => line(r.legs[i].line.at(-1), l.line[0]) > 2).length;
  const off = r.stops.reduce((s, i, n) => s + g.snap(places[i].lat, places[i].lon).off * (loop || n < r.stops.length - 1 ? 2 : 1), 0);
  ok(r.metres <= km * 1000 && new Set(r.stops).size === r.stops.length && !gaps && Math.abs(drawn + off - r.metres) < r.metres * .03 + 5, `${name} ${km} km ${loop ? 'loop' : 'one way'}: ${r.stops.length} of ${r.near} places, ${Math.round(r.metres)} m, drawn ${Math.round(drawn)} m, ${g.edges.length} streets, ${ms} ms`, r.stops.map(i => events[i].id).join(' '));
}

/* the quick method against trying everything: 11 places is exact, so pad with unreachable twins to force the quick one */
let same = 0, lost = 0; const N = 60; let seed = 3; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647;
for (let q = 0; q < N; q++) {
  const p = Array.from({ length: 12 }, () => [rnd() * 3000, rnd() * 3000]), D = p.map(a => p.map(b => Math.hypot(a[0] - b[0], a[1] - b[1]))), lim = 4000 + rnd() * 5000, loop = q % 2;
  const exact = R.choose(D, lim, loop);
  const E = [...D.map(r => [...r, r[0] + lim / 2 - 1]), [...D[0].map(v => v + lim / 2 - 1), 0]];               // a 12th place that uses up nearly the whole limit
  const quick = R.choose(E, lim, loop); quick.length === exact.length ? same++ : lost += exact.length - quick.length;
}
ok(same >= N * .97, `quick method matches trying everything in ${same} of ${N}, ${lost} places lost`);
process.exit(bad ? 1 : 0);
