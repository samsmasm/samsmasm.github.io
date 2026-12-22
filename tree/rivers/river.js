/* Family rivers. Draws the river down the left of the page, fills in each "How we know this" list
   from ../data/ai_research.json (so it always matches the AI research pages), and sets up the small maps.
   The stories themselves are plain HTML and read fine without this file. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- the river ---------- */
  const river = document.querySelector('.river');
  function draw() {
    const old = river.querySelector('svg.water'); if (old) old.remove();
    const css = getComputedStyle(document.documentElement), num = k => parseFloat(css.getPropertyValue(k));
    const w0 = num('--river-start'), w1 = num('--river-end'), gut = parseFloat(getComputedStyle(river).paddingLeft), H = river.offsetHeight;
    const cx = gut * .46, sway = gut * .13, top = river.getBoundingClientRect().top;
    const x = y => cx + sway * Math.sin(y / 170) + sway * .5 * Math.sin(y / 67);
    const reaches = [...river.querySelectorAll('.reach')].map(el => ({ el, y: el.querySelector('h3').getBoundingClientRect().top - top + 18 }));
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'water'); svg.setAttribute('aria-hidden', 'true');
    const add = (tag, cls, at) => { const e = document.createElementNS(NS, tag); e.setAttribute('class', cls); for (const k in at) e.setAttribute(k, at[k]); svg.append(e); };
    const dry = reaches.filter(r => r.el.classList.contains('faint')), start = dry.length ? (reaches[dry.length] || reaches[0]).y - 30 : 0;
    const line = (a, b) => { let d = ''; for (let y = a; y <= b; y += 8) d += (d ? 'L' : 'M') + x(y).toFixed(1) + ' ' + y.toFixed(0); return d; };
    if (start > 0) add('path', 'dry', { d: line(0, start) });
    const wide = y => w0 + (w1 - w0) * Math.pow((y - start) / (H - start), .8), L = [], R = [];
    for (let y = start; y <= H; y += 8) { const h = wide(y) / 2; L.push((x(y) - h).toFixed(1) + ' ' + y.toFixed(0)); R.unshift((x(y) + h).toFixed(1) + ' ' + y.toFixed(0)); }
    add('path', 'flow', { d: 'M' + L.concat(R).join('L') + 'Z' });
    reaches.filter(r => r.el.classList.contains('joins')).forEach(({ y }) => {
      const e = y - 6; add('path', 'feed', { d: `M0 ${e - 84}C${cx * .1} ${e - 40} ${x(e) - 4} ${e - 50} ${x(e)} ${e}`, 'stroke-width': Math.max(3, wide(e) * .5) });
    });
    reaches.forEach(({ y }) => add('circle', 'stop', { cx: x(y), cy: y, r: gut > 60 ? 7 : 5 }));
    river.prepend(svg);
  }
  if (river) { draw(); let t; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(draw, 80); }).observe(river); }

  /* ---------- how we know this ---------- */
  const lists = document.querySelectorAll('details.how[data-f]');
  if (lists.length) fetch('../data/ai_research.json').then(r => r.json()).then(R => {
    const by = {};
    Object.values(R.people).forEach(p => { p.findings.forEach(f => by[f.id] = f); (p.differences || []).forEach(d => by[d.id] = { ...d, date: d.field, text: d.found }); });
    (R.topics || []).forEach(t => t.sections.forEach(s => s.findings.forEach(f => by[f.id] = f)));
    lists.forEach(el => {
      const rows = el.dataset.f.split(' ').map(id => by[id]).filter(Boolean).map(f => `<tr><td>${esc(f.date)}</td><td>${esc(f.text)}<div class="aisrc">${
        f.confidence ? `<span title="${esc(R.meta.confidence[f.confidence])}">${esc(f.confidence)}</span> · ` : ''}${f.sources.map(s => s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>` : esc(s.label)).join('; ')} · <span class="mono">${esc(f.id)}</span></div></td></tr>`);
      if (rows.length) el.insertAdjacentHTML('beforeend', `<table class="ledger">${rows.join('')}</table>`); else if (!el.querySelector('p')) el.remove();
    });
  }).catch(() => lists.forEach(el => el.insertAdjacentHTML('beforeend', '<p>The sources could not be loaded. They are on each person\u2019s page in the full tree.</p>')));

  /* ---------- small maps: data sits in the page, in <script type="application/json" id="maps"> ---------- */
  const md = document.getElementById('maps'); if (!md) return;
  const LIB = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/';
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = LIB + 'leaflet.min.css';
  document.head.prepend(css);   // first, so tree.css can restyle it
  const js = document.createElement('script'); js.src = LIB + 'leaflet.min.js';
  js.onerror = () => document.querySelector('.plates').remove();
  js.onload = () => Object.entries(JSON.parse(md.textContent)).forEach(([id, m]) => {
    const map = L.map(id, { scrollWheelZoom: false, zoomSnap: .25, attributionControl: true, zoomControl: false });
    L.control.zoom({ position: 'bottomleft' }).addTo(map);
    map.attributionControl.setPrefix(false);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', { maxZoom: 16,
      attribution: 'Tiles &copy; <a href="https://www.esri.com/">Esri</a>, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
    map.fitBounds(m.places.map(p => p.at), { padding: [30, 30] });
    if (m.line) L.polyline(m.places.map(p => p.at), { color: '#9b4a2a', weight: 2, dashArray: '5 6' }).addTo(map);
    m.places.forEach(p => L.marker(p.at, { title: p.name, icon: L.divIcon({ className: 'pin pinno' + (p.approx ? ' approx' : ''), html: `<span>${p.n}</span>`, iconSize: [24, 24] }) })
      .bindPopup(`<b>${esc(p.name)}</b><br>${esc(p.note)}${p.approx ? '<br><i>Position approximate</i>' : ''}<br><a href="#s${p.n}">Go to story ${p.n}</a>`).addTo(map));
  });
  document.head.append(js);
})();
