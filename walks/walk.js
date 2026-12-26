/* Walk engine: draws any walk.json (see walks/CLAUDE.md for the format). Needs maplibregl. */
(async () => {
  const $ = s => document.querySelector(s), body = $('#body'), panel = $('#panel');
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const link = (u, t) => /^https?:/.test(u || '') ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t);
  const V = document.currentScript?.dataset.v || document.querySelector('script[data-walk]').dataset.v;
  let W;
  try { const r = await fetch('walk.json?v=' + V); if (!r.ok) throw 0; W = await r.json(); }
  catch { body.innerHTML = '<p>The walk could not be loaded. Check your connection and reload the page.</p>'; return; }
  const all = W.stops.concat(W.extras), pins = {};
  const km = m => m >= 1000 ? (m / 1000).toFixed(1) + ' km' : Math.round(m / 10) * 10 + ' m';
  const ride = W.mode === 'ride', pace = ride ? 300 : 75;      // metres a minute: 18 km/h on a motorbike in traffic, 4.5 km/h on foot
  const mins = m => Math.max(1, Math.round(m / pace));
  /* Every piece of text is {t, c}: the words, then its sources as [label, address] */
  const src = c => c.length ? `<span class="cite">${c.length > 1 ? 'Sources' : 'Source'}: ${c.map(x => link(x[1], x[0])).join('; ')}</span>` : '';
  const P = (p, k = '') => `<p${k}>${esc(p.t)}${src(p.c)}</p>`;

  /* Panel */
  const row = (s, i, side) => `<li><button data-go="${esc(s.id)}"><span class="num${side ? ' side' : ''}">${side ? '·' : i + 1}</span><span><strong>${esc(s.title)}</strong><small>${esc(s.when)}</small></span></button></li>`;
  const photo = p => `<figure><a href="${esc(p.page)}" target="_blank" rel="noopener"><img src="${esc(p.thumb)}" alt="${esc(p.alt || p.caption)}" loading="lazy"></a><figcaption>${esc(p.caption)} ${esc(p.author)}, ${link(p.licence_url, p.licence)}, ${link(p.page, 'Wikimedia Commons')}.</figcaption></figure>`;
  function overview() {
    body.innerHTML = `<h2>${esc(W.title)}</h2>${W.intro.map(p => P(p)).join('')}
      <p><strong>${W.stops.length} stops, ${km(W.total_m)}, about ${W.time}.</strong></p>
      <button class="go" data-go="${esc(W.stops[0].id)}">${ride ? 'Start the ride' : 'Start the walk'}</button>
      <h3>Stops</h3><ol class="stops">${W.stops.map((s, i) => row(s, i)).join('')}</ol>
      ${W.extras.length ? `<h3>Not on the route</h3><ul class="stops">${W.extras.map(s => row(s, 0, 1)).join('')}</ul>` : ''}
      <h3>About this ${ride ? 'ride' : 'walk'}</h3>${W.about.map(p => P(p, ' class="fine"')).join('')}
      <h3>All sources</h3>
      <p class="fine all">${W.sources.map(s => link(s.url, s.title)).join('<br>')}</p>`;
  }
  function stop(s) {
    const i = W.stops.indexOf(s), nx = W.stops[i + 1];
    body.innerHTML = `<p class="when">${i >= 0 ? `Stop ${i + 1} of ${W.stops.length}` : 'Not on the route'}</p><h2>${esc(s.title)}</h2>
      <dl class="names">${s.then ? `<dt>${esc(W.then_label || 'Then')}</dt><dd>${esc(s.then.t)}${src(s.then.c)}</dd>` : ''}<dt>Today</dt><dd>${esc(s.now.t)}${src(s.now.c)}</dd></dl>
      ${s.photos.slice(0, 1).map(photo).join('')}
      ${s.story.map(p => P(p)).join('')}
      ${s.events.length ? `<h3>What happened here</h3><ul class="events">${s.events.map(e => `<li><b>${esc(e[0])}</b><span>${esc(e[1].t)}${src(e[1].c)}</span></li>`).join('')}</ul>` : ''}
      ${s.look ? `<h3>When you are there</h3>${P(s.look)}` : ''}
      ${s.photos.length > 1 ? `<h3>More pictures</h3>${s.photos.slice(1).map(photo).join('')}` : ''}
      ${s.doubt ? `<h3>Not certain</h3>${P(s.doubt)}` : ''}
      ${i >= 0 && nx ? `<p class="next"><strong>Next: ${esc(nx.title)}</strong><br>${km(s.next_m)}, about ${mins(s.next_m)} min ${ride ? 'riding' : 'on foot'}.${s.way ? ' ' + esc(s.way) : ''}</p>` : ''}`;
  }

  /* Map */
  let map;
  try {
    map = new maplibregl.Map({ container: 'map', style: 'https://tiles.openfreemap.org/styles/positron', bounds: W.bounds, fitBoundsOptions: { padding: 44 }, attributionControl: false, dragRotate: false, pitchWithRotate: false });
    map.touchZoomRotate.disableRotation();
    map.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: '<a href="https://openfreemap.org">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/">OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }));
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.addControl(new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: true, showAccuracyCircle: true }), 'top-right');
    map.on('load', () => {
      document.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');   // start folded: phones have little map to spare
      const line = (id, coords, paint) => {
        map.addSource(id, { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: coords.map(c => [c[1], c[0]]) } } });
        map.addLayer({ id, type: 'line', source: id, layout: { 'line-join': 'round', 'line-cap': 'round' }, paint });
      };
      if (W.extension?.length) line('extension', W.extension, { 'line-color': '#7a2d0a', 'line-width': 3, 'line-dasharray': [1, 2] });
      line('route', W.route, { 'line-color': '#7a2d0a', 'line-width': 5, 'line-opacity': .85 });
    });
    for (const s of all) {
      if (s.lat == null) continue;                               // listed, but no reliable position
      const i = W.stops.indexOf(s), el = document.createElement('button');
      el.className = 'pin'; el.dataset.go = s.id;
      el.innerHTML = `<span class="num${i < 0 ? ' side' : ''}">${i < 0 ? '·' : i + 1}</span>`;
      new maplibregl.Marker({ element: el }).setLngLat([s.lon, s.lat]).addTo(map);
      el.setAttribute('aria-label', (i < 0 ? '' : `Stop ${i + 1}: `) + s.title);
      pins[s.id] = el;
    }
  } catch (e) { console.error(e); $('#map').innerHTML = '<p class="maperr">The map cannot be shown in this browser. You can still read every stop.</p>'; }

  /* Which stop is open lives in the address, so a stop can be shared and Back works */
  const cur = () => all.find(s => s.id === decodeURIComponent(location.hash.slice(1)));
  const go = id => { location.hash = id; };
  function show() {
    const s = cur(), i = W.stops.indexOf(s);
    for (const k in pins) pins[k].setAttribute('aria-current', String(k === s?.id));
    s ? stop(s) : overview();
    $('nav').hidden = !s; panel.scrollTop = 0;
    $('#prev').disabled = i <= 0; $('#next').disabled = i < 0 || i === W.stops.length - 1;
    document.title = (s ? s.title + ' · ' : '') + W.title;
    if (map && !(s && s.lat == null)) s ? map.easeTo({ center: [s.lon, s.lat], zoom: Math.max(map.getZoom(), ride ? 15 : 16), duration: matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 700 }) : map.fitBounds(W.bounds, { padding: 44, duration: 0 });
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
  $('#prev').onclick = () => go(W.stops[W.stops.indexOf(cur()) - 1].id);
  $('#next').onclick = () => go(W.stops[W.stops.indexOf(cur()) + 1].id);
  $('#all').onclick = () => go('');
  addEventListener('hashchange', show);
  show();
  window.walk = { map, W };
})();
