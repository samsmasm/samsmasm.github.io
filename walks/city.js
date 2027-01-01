/* A city page: events.json as pins, filters, the planned walks, and (where there is a graph/) a walk maker, route.js. Needs maplibregl.
   What is open lives in the address, so it can be shared and Back works:
   #e=<event>  t=<tag,tag>  a=<area,area>  p=<period,period>  s=1 (best stories only)  w=<lat,lon,km,loop> (a walk)  w=new (choosing a start) */
(async () => {
  const $ = s => document.querySelector(s), body = $('#body'), panel = $('#panel'), nav = $('nav');
  const V = document.currentScript?.dataset.v || $('script[data-v]').dataset.v;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const link = (u, t) => /^https?:/.test(u || '') ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t);
  const src = c => c?.length ? `<span class="cite">${c.length > 1 ? 'Sources' : 'Source'}: ${c.map(x => link(x[1], x[0])).join('; ')}</span>` : '';
  const P = p => `<p>${esc(p.t)}${src(p.c)}</p>`;
  const km = m => m >= 1000 ? (m / 1000).toFixed(1) + ' km' : Math.max(10, Math.round(m / 10) * 10) + ' m';
  const time = m => { const n = Math.max(1, Math.round(m / 75)); return n < 60 ? n + ' min' : Math.floor(n / 60) + ' h' + (n % 60 ? ' ' + n % 60 + ' min' : ''); };      // 4.5 km an hour
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let events, city;
  try { const r = await fetch('events.json?v=' + V); if (!r.ok) throw 0; ({ events, city } = await r.json()); }
  catch { body.innerHTML = '<p>The places could not be loaded. Check your connection and reload the page.</p>'; return; }
  const byId = Object.fromEntries(events.map(e => [e.id, e])), stand = e => e.stand || [e.lat, e.lon], placed = e => e.lat != null;
  const onMap = events.filter(placed), lost = events.filter(e => !placed(e)), mixed = events.some(e => e.checked) && events.some(e => !e.checked) && !!city.warning;

  const PERIODS = city.periods || [], AREAS = [...new Set(events.map(e => e.area).filter(Boolean))].sort();
  const MIN = 5, count = {};                                        // a tag needs this many events to be a filter
  for (const e of events) for (const t of e.tags ||= []) count[t] = (count[t] || 0) + 1;
  const NOT_THEMES = new Set(['grim content', 'gone', 'disputed']);
  const TAGS = Object.keys(count).filter(t => count[t] >= MIN && !NOT_THEMES.has(t)).sort((a, b) => count[b] - count[a]);
  const cap = s => s[0].toUpperCase() + s.slice(1);

  /* The address */
  const read = () => {
    const q = new URLSearchParams(location.hash.slice(1)), list = k => (q.get(k) || '').split(',').filter(Boolean), w = q.get('w'), n = (w || '').split(',').map(Number);
    return { e: byId[q.get('e')] || null, t: list('t').filter(x => TAGS.includes(x)), a: list('a').filter(x => AREAS.includes(x)), p: list('p').filter(x => PERIODS.some(y => y[0] === x)), s: q.get('s') === '1',
      w: !city.maker ? null : w === 'new' ? 'new' : n.length === 4 && n.every(Number.isFinite) ? { lat: n[0], lon: n[1], km: Math.min(15, Math.max(1, n[2])), loop: !!n[3] } : null };
  };
  let S = read(), drawn = null;                                      // drawn: the finished walk, {key, stops, legs, metres, near}
  const hash = s => [s.t.length && 't=' + s.t.map(encodeURIComponent).join(','), s.a.length && 'a=' + s.a.map(encodeURIComponent).join(','), s.p.length && 'p=' + s.p.join(','), s.s && 's=1', s.w && 'w=' + (s.w === 'new' ? 'new' : [s.w.lat.toFixed(5), s.w.lon.toFixed(5), s.w.km, +s.w.loop].join(',')), s.e && 'e=' + s.e.id].filter(Boolean).join('&');
  const set = (change, replace) => {
    const h = '#' + hash({ ...S, ...change }); if (h === (location.hash || '#')) return;
    if (replace) { history.replaceState(null, '', h); show(); } else location.hash = h;
  };
  const fits = (e, s, skip) => (skip === 't' || !s.t.length || s.t.some(t => e.tags.includes(t))) && (skip === 'p' || !s.p.length || s.p.some(k => { const p = PERIODS.find(x => x[0] === k); return e.year >= p[2] && e.year <= p[3]; })) && (skip === 'a' || !s.a.length || s.a.includes(e.area)) && (!s.s || e.star);
  const shown = () => onMap.filter(e => fits(e, S)), some = () => S.t.length || S.a.length || S.p.length || S.s;

  /* The panel */
  const dot = e => `<span class="dot${e.star ? ' star' : ''}${e.kind === 'exact' ? '' : ' loose'}"></span>`;
  const row = (e, n) => `<li><button data-e="${esc(e.id)}">${n ? `<span class="num"><b>${n}</b></span>` : dot(e)}<span><strong>${esc(e.title)}</strong><small>${esc(e.when)}${mixed && e.checked ? '. Checked' : ''}</small></span></button></li>`;
  const pick = (kind, v, label, on, n) => `<button class="pick" data-${kind}="${esc(v)}" aria-pressed="${on}">${esc(label)}${n === undefined ? '' : `<small>${n}</small>`}</button>`;
  const set_ = (name, inner) => inner && `<fieldset><legend>${name}</legend><div class="picks">${inner}</div></fieldset>`;
  const filters = () => set_('What', TAGS.map(t => pick('t', t, cap(t), S.t.includes(t), onMap.filter(e => fits(e, S, 't') && e.tags.includes(t)).length)).join(''))
      + set_('Where', AREAS.map(a => pick('a', a, a, S.a.includes(a), onMap.filter(e => fits(e, S, 'a') && e.area === a).length)).join(''))
      + set_('When', PERIODS.map(p => pick('p', p[0], p[1], S.p.includes(p[0]), onMap.filter(e => fits(e, S, 'p') && e.year >= p[2] && e.year <= p[3]).length)).join(''))
      + set_('How many', pick('s', '', 'Everything', !S.s) + pick('s', '1', 'Best stories only', S.s));
  const clear = () => some() ? '<button class="plain" data-clear>Clear the filters</button>' : '';
  const folded = (label, on) => `<details${on ? ' open' : ''}><summary>${esc(label)}</summary>${filters()}${clear()}</details>`;
  const plans = () => `<details class="plans"><summary>Planned walks (${city.walks.length})</summary><ul class="stops">${city.walks.map(w => `<li><a href="${esc(w.href)}"><strong>${esc(w.title)}</strong><small>${esc(w.about)}</small><small>${esc(w.how)}</small></a></li>`).join('')}</ul></details>`;
  function overview() {
    const l = shown(), one = onMap.some(e => e.star) && onMap.some(e => !e.star), gone = lost.filter(e => fits(e, S));
    body.innerHTML = `<div class="cover"><h2>${esc(city.name)}</h2><p>${onMap.length} places where something happened. Tap a dot, or just start walking.</p></div>
      ${city.warning ? `<p class="unsure"><strong>Not checked yet.</strong> ${esc(city.warning)}</p>` : ''}
      ${city.maker ? '<button class="go" data-walk="new">Make a walk</button>' : ''}
      ${plans()}
      ${TAGS.length ? folded('Filters', some()) : ''}
      <h3 id="count" role="status">${l.length === onMap.length ? `All ${l.length} places` : l.length ? `${l.length} of ${onMap.length} places` : 'Nothing matches'}</h3>
      <ol class="stops">${l.map(e => row(e)).join('')}</ol>
      ${gone.length ? `<h3>No exact place yet</h3><p class="fine">These are not on the map, because we don't know the spot.</p><ul class="stops lost">${gone.map(e => row(e)).join('')}</ul>` : ''}
      <h3>Reading the map</h3>
      <ul class="key">${one ? '<li><span class="dot star"></span>One of the best stories</li><li><span class="dot"></span>Another place</li>' : ''}<li><span class="dot loose"></span>Dashed: an area or a likely stretch, not an exact spot</li></ul>
      <h3>About this map</h3>
      ${city.about.map(t => `<p class="fine">${esc(t)}</p>`).join('')}`;
  }
  const where = () => S.w === 'new'
    ? `<div class="where waiting"><p><strong>Where do you want to start?</strong></p><p>Tap the map, or use where you are now.</p><p><button class="pick" data-here>Use where I am</button></p><p id="note" role="alert"></p></div>`
    : `<div class="where"><p>Your start is marked <strong>S</strong> on the map. Tap the map to move it.</p><div class="pair"><button class="pick" data-here>Use where I am</button></div><p id="note" role="alert"></p></div>`;
  let want = { km: 5, loop: true };                                  // remembered until a start is chosen
  function maker() {
    const w = S.w === 'new' ? want : S.w, l = shown();
    body.innerHTML = `<div class="cover"><h2>Make a walk</h2>${S.w === 'new' ? '<p>Choose a start and a length. The walk passes as many stories as it can. Some spots have more than one.</p>' : ''}</div>
      ${where()}
      <div class="long"><label class="label" for="len">How far</label><output for="len"></output><input id="len" type="range" min="1" max="15" step="0.5" value="${w.km}"></div>
      <fieldset><legend>Where it ends</legend><div class="picks">${pick('loop', '1', 'Back at the start', w.loop)}${pick('loop', '0', 'Anywhere', !w.loop)}</div></fieldset>
      <div id="result" role="status"></div>
      ${folded(`Choose what the walk includes (${l.length} of ${onMap.length})`, some())}
      <button class="plain" data-walk="">Back to the whole map</button>`;
    sayLength(w.km); result();
  }
  const sayLength = k => { const o = $('.long output'); if (o) o.textContent = `${k} km, about ${time(k * 1000)}`; };
  function result() {
    const box = $('#result'); if (!box) return;
    if (S.w === 'new') { box.innerHTML = ''; return; }
    if (!drawn) { box.innerHTML = '<p class="sum">Finding the best walk…</p>'; return; }
    if (drawn.error) { box.innerHTML = `<p class="sum">${{ far: 'There is no street or path near that start.', load: 'The streets could not be loaded.' }[drawn.error]}</p><p>${drawn.error === 'far' ? 'Tap the map somewhere else in Auckland.' : 'Check your connection and move the slider to try again.'}</p>`; return; }
    if (!drawn.stops.length) { box.innerHTML = `<p class="sum">No places within ${S.w.km} km of walking.</p><p>Try a longer walk, a start nearer some pins${some() ? ', or fewer filters' : ''}.</p>`; return; }
    const n = drawn.stops.length;
    box.innerHTML = `<h3>Your walk</h3><p class="sum">${n} ${n === 1 ? 'story' : 'stories'}, ${km(drawn.metres)}</p><p>About ${time(drawn.metres)} of walking, plus time to stop and read. ${n < drawn.near ? `There are ${drawn.near} near enough to reach, but not all in one walk this long.` : 'That is every one near enough to reach.'}</p>
      <button class="go" data-e="${esc(drawn.stops[0].id)}">Start the walk</button>
      <ol class="stops">${drawn.stops.map((e, i) => row(e, i + 1)).join('')}</ol>
      <p class="fine">The route follows streets and paths on OpenStreetMap. It doesn't know about hills, closed gates or roadworks, and it never takes a ferry. Take care crossing roads.</p>
      <button class="plain" data-copy>Copy a link to this walk</button><br>`;
  }
  const photo = p => `<figure><a href="${esc(p.page)}" target="_blank" rel="noopener"><img src="${esc(p.thumb)}" alt="${esc(p.alt || p.caption)}" loading="lazy"></a><figcaption>${esc(p.caption)} ${esc(p.author)}, ${link(p.licence_url, p.licence)}, ${link(p.page, 'Wikimedia Commons')}.</figcaption></figure>`;
  const inWalk = e => drawn?.stops ? drawn.stops.indexOf(e) : -1;
  function event(e) {
    const i = inWalk(e), ph = e.photos || [], leg = i >= 0 && drawn.legs[i + 1], next = i >= 0 && drawn.stops[i + 1];
    body.innerHTML = `<p class="when">${i >= 0 ? `Stop ${i + 1} of ${drawn.stops.length}. ` : ''}${esc(e.when)}</p><h2>${esc(e.title)}</h2>
      ${city.warning && !e.checked ? '<p class="unsure"><strong>Not checked yet.</strong> This is a first note from the sources below. The facts and the spot could be wrong.</p>' : ''}
      <dl class="names"><dt>Where</dt><dd>${esc(e.place)}</dd>${e.now ? `<dt>Today</dt><dd>${esc(e.now)}</dd>` : ''}</dl>
      ${ph.slice(0, 1).map(photo).join('')}${e.story.map(P).join('')}
      ${e.events?.length ? `<h3>What happened here</h3><ul class="events">${e.events.map(x => `<li><b>${esc(x[0])}</b><span>${esc(x[1].t)}${src(x[1].c)}</span></li>`).join('')}</ul>` : ''}
      ${e.look ? `<h3>When you are there</h3>${P(e.look)}` : ''}
      ${ph.length > 1 ? `<h3>More pictures</h3>${ph.slice(1).map(photo).join('')}` : ''}
      ${e.doubt ? `<h3>Not certain</h3><p>${esc(e.doubt)}</p>` : ''}
      <p class="tags">${[...e.tags.map(cap), e.area].filter(Boolean).map(esc).join(', ')}</p>
      ${next ? `<p class="next"><strong>Next: ${esc(next.title)}</strong><br>${km(leg.m)}, about ${time(leg.m)} on foot.</p>` : leg ? `<p class="next"><strong>Then back to your start</strong><br>${km(leg.m)}, about ${time(leg.m)} on foot.</p>` : ''}
      ${!city.maker || !placed(e) || S.w && S.w !== 'new' ? '' : `<button class="go" data-from="${esc(e.id)}" style="margin-top:12px">Start a walk here</button>`}`;
  }

  /* The map */
  const around = pts => pts.reduce((b, [la, lo]) => [[Math.min(b[0][0], lo), Math.min(b[0][1], la)], [Math.max(b[1][0], lo), Math.max(b[1][1], la)]], [[180, 90], [-180, -90]]);
  let map, ready = false, pins = [];
  const line = l => ({ type: 'FeatureCollection', features: l.map(c => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: c.map(q => [q[1], q[0]]) } })) });
  try {
    map = new maplibregl.Map({ container: 'map', style: 'https://tiles.openfreemap.org/styles/positron', bounds: city.bounds || around(onMap.map(e => [e.lat, e.lon])), fitBoundsOptions: { padding: city.bounds ? 20 : 36 }, maxZoom: 19, attributionControl: false, dragRotate: false, pitchWithRotate: false });
    map.touchZoomRotate.disableRotation();
    map.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: '<a href="https://openfreemap.org">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/">OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }));
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.addControl(new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: true, showAccuracyCircle: true }), 'top-right');
    map.on('load', () => {
      $('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');
      for (const [id, paint] of [['route', { 'line-color': '#000', 'line-width': 4 }], ['stretch', { 'line-color': '#000', 'line-width': 4, 'line-dasharray': [1, 1.5] }]]) {
        map.addSource(id, { type: 'geojson', data: line([]) }); map.addLayer({ id, type: 'line', source: id, layout: { 'line-join': 'round', 'line-cap': id === 'route' ? 'round' : 'butt' }, paint });
      }
      ready = true; lines();
    });
    map.on('moveend', draw);
    map.on('click', ev => { if (S.w && !S.e) startAt(ev.lngLat.lat, ev.lngLat.lng); });
  } catch (err) { console.error(err); map = null; $('#map').innerHTML = '<p class="maperr">The map cannot be shown in this browser. You can still read every event, and start a walk from any of them.</p>'; }
  function pin(lat, lon, cls, inner, label, on, offset = [0, 0]) {
    const el = document.createElement('button'); el.className = 'pin ' + cls; el.innerHTML = inner; el.setAttribute('aria-label', label); el.onclick = ev => { ev.stopPropagation(); on(); };
    pins.push(new maplibregl.Marker({ element: el, offset }).setLngLat([lon, lat]).addTo(map)); return el;
  }
  /* Several events can share one spot. Close up, or as stops of a walk, they stand in a ring around it so that each can be tapped */
  function ring(list, at) {
    const spots = [], out = new Map();
    for (const e of list) { const q = at(e), s = spots.find(s => Math.hypot(s.x - q.x, s.y - q.y) < 12); s ? s.l.push(e) : spots.push({ x: q.x, y: q.y, l: [e] }); }
    for (const { l } of spots) if (l.length > 1) { const r = Math.max(17, l.length * 5.5); l.forEach((e, i) => { const a = 2 * Math.PI * i / l.length - Math.PI / 2; out.set(e, [Math.round(r * Math.cos(a)), Math.round(r * Math.sin(a))]); }); }
    return e => out.get(e);
  }
  /* Pins that would overlap become one numbered pin; tapping it zooms in until they part */
  function draw() {
    if (!map) return;
    for (const m of pins) m.remove(); pins = [];
    const walk = drawn?.stops || [], rest = (S.e && placed(S.e) && !shown().includes(S.e) ? [...shown(), S.e] : shown()).filter(e => !walk.includes(e));
    const at = e => map.project([e.lon, e.lat]), z = map.getZoom(), tiny = z < 15 && !walk.length, near = z >= 17.5 ? 0 : tiny ? 13 : 26, groups = [];      // far out, small dots, so that as many as possible show
    for (const e of [...rest].sort((a, b) => (b === S.e) - (a === S.e))) {
      const q = at(e), g = !walk.length && e !== S.e && groups.find(g => g.l[0] !== S.e && Math.hypot(g.x - q.x, g.y - q.y) < near);
      g ? g.l.push(e) : groups.push({ x: q.x, y: q.y, l: [e] });
    }
    const apart = near ? () => undefined : ring(groups.map(g => g.l[0]), at), step = ring(walk, e => { const [la, lo] = stand(e); return map.project([lo, la]); });
    for (const { l } of groups) {
      if (l.length === 1) { const e = l[0]; pin(e.lat, e.lon, walk.length ? 'off' : tiny ? 'tiny' : '', dot(e), e.title, () => set({ e }), apart(e)).setAttribute('aria-current', String(e === S.e)); continue; }
      const la = l.map(e => e.lat), lo = l.map(e => e.lon), a = v => v.reduce((x, y) => x + y) / v.length;
      pin(a(la), a(lo), tiny ? 'many tiny' : 'many', `<span class="num many">${l.length}</span>`, `${l.length} events here. Zoom in.`, () => map.fitBounds([[Math.min(...lo), Math.min(...la)], [Math.max(...lo), Math.max(...la)]], { padding: 70, maxZoom: Math.min(18, map.getZoom() + 6), duration: still ? 0 : 500 }));
    }
    walk.forEach((e, i) => pin(...stand(e), 'stop', `<span class="num">${i + 1}</span>`, `Stop ${i + 1}: ${e.title}`, () => set({ e }), step(e)).setAttribute('aria-current', String(e === S.e)));
    if (S.w && S.w !== 'new') pin(S.w.lat, S.w.lon, '', '<span class="num start">S</span>', 'Your start', () => set({ e: null })).dataset.start = '';
  }
  function lines() {
    if (!ready) return;
    map.getSource('route').setData(line((drawn?.legs || []).map(l => l.line)));
    map.getSource('stretch').setData(line(S.e?.line ? [S.e.line] : []));
  }
  const fit = (pts, o) => map && pts.length && map.fitBounds(around(pts), { padding: 48, maxZoom: 16, duration: still ? 0 : 700, ...o });

  /* Making the walk */
  let index, streets, job = 0;
  async function load(lat, lon, reach) {
    index ||= await fetch('graph/index.json?v=' + V).then(r => { if (!r.ok) throw 0; return r.json(); }).catch(e => { index = null; throw e; });
    streets ||= { g: new WalkMaker.Streets(-36.9, index.tile, index.unit), done: new Set() };
    const need = WalkMaker.tilesNear(lat, lon, reach, index.tile, new Set(index.tiles)).filter(t => !streets.done.has(t.join('_')));
    await Promise.all(need.map(async ([x, y]) => { const r = await fetch(`graph/${x}_${y}.bin?v=${V}`); if (!r.ok) throw 0; const b = new Uint8Array(await r.arrayBuffer()), k = x + '_' + y; if (!streets.done.has(k)) { streets.done.add(k); streets.g.add(b, x, y); } }));
    return streets.g;
  }
  const key = () => S.w && S.w !== 'new' ? hash({ ...S, e: null }) : '';
  async function make() {
    const k = key(), me = ++job, w = S.w; drawn = null; draw(); lines(); result();
    let r; const list = shown();
    try {
      const g = await load(w.lat, w.lon, w.km * 1000 / (w.loop ? 2 : 1) + 300); await new Promise(f => setTimeout(f, 30));   // let the page say it is busy
      if (me !== job) return;
      r = WalkMaker.plan(g, w, list.map(e => { const [lat, lon] = stand(e); return { lat, lon, star: e.star }; }), w.km * 1000, w.loop);
    } catch (e) { if (e) console.error(e); r = { error: 'load' }; }
    if (me !== job) return;
    drawn = r.error ? { key: k, error: r.error } : { ...r, key: k, stops: r.stops.map(i => list[i]) };
    show(true);
    if (!S.e && drawn.stops?.length) fit([[w.lat, w.lon], ...drawn.legs.flatMap(l => l.line)]);
  }
  const startAt = (lat, lon) => set({ w: { ...(S.w && S.w !== 'new' ? S.w : want), lat, lon }, e: null });
  function here(button) {
    const say = t => { const n = $('#note'); if (n) n.textContent = t; };
    if (!navigator.geolocation) return say('This browser cannot tell where you are. Tap the map instead.');
    button.disabled = true; say('Finding where you are…');
    navigator.geolocation.getCurrentPosition(p => {
      const { latitude: a, longitude: o } = p.coords; button.disabled = false;
      if (a < -37.32 || a > -36.42 || o < 174.42 || o > 175.12) return say('You are outside Auckland. Tap the map to choose a start.');
      startAt(a, o);
    }, () => { button.disabled = false; say('Your phone or browser did not share where you are. Tap the map instead.'); }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  }

  /* Showing what the address says */
  let last = {};
  function show(same) {
    const old = last; S = read(); last = S;
    if (key() !== (drawn?.key ?? '')) { if (S.w && S.w !== 'new') { if (!same) make(); } else { job++; drawn = null; } }
    const view = S.e ? 'e' : S.w ? 'w' : 'o', was = old.e ? 'e' : old.w ? 'w' : 'o', top = panel.scrollTop, focus = document.activeElement?.closest?.('.pick, #len');
    const again = focus && (focus.id ? '#' + focus.id : [...focus.attributes].filter(a => a.name.startsWith('data-')).map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join(''));
    const steady = view === 'w' && was === 'w' && S.w !== 'new' && old.w && old.w !== 'new' && $('#result') && ['t', 'a', 'p', 's'].every(k => String(S[k]) === String(old[k]));
    if (steady) { result(); for (const b of body.querySelectorAll('[data-loop]')) b.setAttribute('aria-pressed', String((b.dataset.loop === '1') === S.w.loop)); }      // leave the slider alone while it is being dragged
    else S.e ? event(S.e) : S.w ? maker() : overview();
    if (view === was && S.e === old.e && 'w' in old) { panel.scrollTop = top; if (again) $(again)?.focus({ preventScroll: true }); } else panel.scrollTop = 0;
    const i = S.e ? inWalk(S.e) : -1; nav.hidden = !S.e;
    $('#all').textContent = S.w && S.w !== 'new' ? 'The walk' : 'All places';
    $('#prev').hidden = $('#next').hidden = i < 0; $('#prev').disabled = i <= 0; $('#next').disabled = i < 0 || i === drawn.stops.length - 1;
    document.body.classList.toggle('picking', !!S.w && !S.e); document.body.classList.toggle('whole', view === 'o'); if (view !== was || !('w' in old)) map?.resize();
    document.title = (S.e ? S.e.title + ' · ' : S.w ? 'Make a walk · ' : '') + city.name + ': what happened here';
    draw(); lines();
    if (map && S.e && S.e !== old.e) !placed(S.e) ? 0 : S.e.line ? fit(S.e.line) : map.easeTo({ center: [(i < 0 ? S.e.lon : stand(S.e)[1]), (i < 0 ? S.e.lat : stand(S.e)[0])], zoom: Math.max(map.getZoom(), 15.5), duration: still ? 0 : 700 });
    else if (map && view === 'o' && was === 'o' && [S.t, S.a, S.p, S.s].join('|') !== [old.t, old.a, old.p, old.s].join('|')) {
      const l = shown(), b = map.getBounds(); if (l.length && !l.some(e => b.contains([e.lon, e.lat]))) fit(l.map(e => [e.lat, e.lon]));
    }
  }
  const flip = (l, v) => l.includes(v) ? l.filter(x => x !== v) : [...l, v];
  document.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b || !panel.contains(b)) return; const d = b.dataset;
    if ('e' in d) set({ e: byId[d.e] });
    else if ('t' in d) set({ t: flip(S.t, d.t) }, true);
    else if ('a' in d) set({ a: flip(S.a, d.a) }, true);
    else if ('p' in d) set({ p: flip(S.p, d.p) }, true);
    else if ('s' in d) set({ s: d.s === '1' }, true);
    else if ('clear' in d) set({ t: [], a: [], p: [], s: false }, true);
    else if ('walk' in d) set({ w: d.walk || null, e: null });
    else if ('from' in d) startAt(...stand(byId[d.from]));
    else if ('here' in d) here(b);
    else if ('loop' in d) { const loop = d.loop === '1'; if (S.w === 'new') { want.loop = loop; maker(); $(`[data-loop="${d.loop}"]`).focus({ preventScroll: true }); } else set({ w: { ...S.w, loop } }, true); }
    else if ('copy' in d) (navigator.clipboard ? navigator.clipboard.writeText(location.href) : Promise.reject()).then(() => { b.textContent = 'Copied'; }, () => { b.textContent = 'Copy the address of this page instead'; });
  });
  let wait;
  body.addEventListener('input', ev => {
    if (ev.target.id !== 'len') return; const v = +ev.target.value; want.km = v; sayLength(v); clearTimeout(wait);
    if (S.w !== 'new') wait = setTimeout(() => S.w && S.w !== 'new' && set({ w: { ...S.w, km: v } }, true), 250);
  });
  $('#all').onclick = () => set({ e: null });
  $('#prev').onclick = () => set({ e: drawn.stops[inWalk(S.e) - 1] });
  $('#next').onclick = () => set({ e: drawn.stops[inWalk(S.e) + 1] });
  addEventListener('hashchange', () => show());
  show();
  window.city = { map, events, get walk() { return drawn; }, get state() { return S; } };
})();
