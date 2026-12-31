// Keeps the New Zealand side of From the track working with no signal. Only registered once a New Zealand route is opened.
// Page and data: the network first, the saved copy when there is none. Map code and fonts: the saved copy first, as their addresses never change.
// Map squares: only those along an opened route are saved (zoom 4 to 11), so it never fills the phone.
const C = 'fromthetrack-1', T = 'fromthetrack-tiles', FIXED = /unpkg\.com|fonts\.(googleapis|gstatic)\.com|openfreemap\.org\/fonts/;
addEventListener('install', () => skipWaiting());
addEventListener('activate', e => e.waitUntil(clients.claim()));
const net = async (r, ms) => { const c = await caches.open(C); try { const a = await Promise.race([fetch(r), new Promise((_, no) => setTimeout(no, ms))]); if (a.ok) c.put(r.mode === 'navigate' ? new URL(r.url).pathname : r, a.clone()); return a; } catch (e) { return await c.match(r.mode === 'navigate' ? new URL(r.url).pathname : r) || fetch(r); } };
addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (u.origin === location.origin) { if (u.pathname.startsWith('/fromthetrack/') || u.pathname === '/geocornsmall.png') e.respondWith(net(r, 8000)); return; }
  if (FIXED.test(u.href)) return e.respondWith(caches.open(C).then(async c => await c.match(u.href) || fetch(r).then(a => { if (a.ok) c.put(u.href, a.clone()); return a; })));
  if (u.href === 'https://tiles.openfreemap.org/planet') return e.respondWith(net(r, 8000));
  if (/openfreemap\.org\/planet\//.test(u.href)) e.respondWith(caches.open(T).then(async c => await c.match(u.href) || fetch(r)));
});
addEventListener('message', e => { if (e.data?.keep) e.waitUntil(save(e.data)); });
async function save({keep, tiles}) {
  const c = await caches.open(C);
  await Promise.all(keep.map(async u => { try { const k = new URL(u).pathname.endsWith('/') ? new URL(u).pathname : u; if (FIXED.test(u) && await c.match(u)) return; const a = await fetch(u); if (a.ok) await c.put(k, a); } catch (e) {} }));
  if (!tiles.length) return;
  try {
    const j = await fetch('https://tiles.openfreemap.org/planet'); await c.put('https://tiles.openfreemap.org/planet', j.clone()); const url = (await j.json()).tiles[0], t = await caches.open(T), base = url.split('{z}')[0];
    for (const [f, r] of ['Noto Sans Regular', 'Noto Sans Bold'].flatMap(f => ['0-255', '256-511'].map(r => [f, r]))) { const u = `https://tiles.openfreemap.org/fonts/${encodeURIComponent(f)}/${r}.pbf`; if (!await c.match(u)) { const a = await fetch(u); if (a.ok) await c.put(u, a); } }
    const have = new Set((await t.keys()).map(k => k.url)), want = tiles.map(k => { const [z, x, y] = k.split('/'); return url.replace('{z}', z).replace('{x}', x).replace('{y}', y); }).filter(u => !have.has(u));
    for (let i = 0; i < want.length; i += 6) await Promise.all(want.slice(i, i + 6).map(async u => { const a = await fetch(u); if (a.ok) await t.put(u, a); }));
    for (const u of have) if (!u.startsWith(base)) await t.delete(u); // squares from an older map, now replaced
  } catch (e) {}
}
