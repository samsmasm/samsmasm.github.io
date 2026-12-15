'use strict';
// Print a Map (unisam.nz/printamap). Read CLAUDE.md in this folder first.
// Data: OpenFreeMap vector tiles (OpenMapTiles schema) at z14, decoded in the browser.
// Everything on the sheet is laid out in millimetres of paper.

const $ = id => document.getElementById(id);
const QS = new URLSearchParams(location.search);
const TILEJSON = QS.get('tilejson') || 'https://tiles.openfreemap.org/planet';
const CARTO_KEY = 'cb1_4itu_1_620672c638e620b7bde4db87';
const TZ = 14, EXT = 4096, WORLD = Math.pow(2, TZ) * EXT;
const MAX_TILES = 90;
const FONT = "'Be Vietnam Pro', 'Noto Sans', sans-serif";
const SVGNS = 'http://www.w3.org/2000/svg';

// ---------------------------------------------------------------- state (saved in the URL)
const DEF = {
  v: 1, c: [10.7295, 106.7215], sc: 8000, pp: 'A3', or: 'L', t: '',
  bw: 0, lp: 0, ln: 'local', ab: 1, gr: 1, grc: 8, grr: 6, ins: 0, ic: 'br',
  lm: { m: 'auto', n: 16, k: [], h: [] }, // landmark mode auto|mix|manual, how many auto, keep ids, hide ids
  wk: [],      // walkable: [lat, lon] points on the chosen road pieces
  wkAll: 0,    // walkable taps mark the whole street
  nh: [],      // street types whose names are left off (OMT classes, see NAME_TYPES)
  pins: [],    // [lat, lon, text]
  rt: [],      // route waypoints [lat, lon]
  ren: {},     // street renames: original name -> text
  lab: {},     // label edits: key -> [dx, dy, hidden]
  made: 0,     // 1 once the map has been made (opens straight in the preview)
  id: '',      // this map's id in My maps (browser storage)
};
let S = JSON.parse(JSON.stringify(DEF));
function loadState() {
  const m = location.hash.match(/s=([^&]+)/);
  if (!m || !window.LZString) return;
  try {
    const o = JSON.parse(LZString.decompressFromEncodedURIComponent(m[1]));
    if (o && o.v === 1) S = Object.assign(JSON.parse(JSON.stringify(DEF)), o, { lm: Object.assign({}, DEF.lm, o.lm || {}) });
  } catch (e) { console.warn('bad link', e); }
}
let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 250);
}
function saveNow() {
  clearTimeout(saveTimer);
  if (window.LZString) history.replaceState(null, '', location.pathname + location.search + '#s=' + LZString.compressToEncodedURIComponent(JSON.stringify(S)));
  if (S.made) storeMap();
}

// ---------------------------------------------------------------- My maps (kept in this browser)
// localStorage 'printamap.maps' = { id: { s: state, t: last saved (ms) } }. Every made map is saved
// as it changes. Changing paper, orientation or scale on a made map keeps the old one and edits a copy.
const LS_MAPS = 'printamap.maps';
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function readMaps() { try { return JSON.parse(localStorage.getItem(LS_MAPS)) || {}; } catch (e) { return {}; } }
function writeMaps(m) { try { localStorage.setItem(LS_MAPS, JSON.stringify(m)); return true; } catch (e) { setStatus('This browser would not save the map (storage full or blocked). Use Copy link instead.', true); return false; } }
function storeMap() {
  if (!S.id) S.id = newId();
  const m = readMaps(); m[S.id] = { s: S, t: Date.now() };
  writeMaps(m); renderMyMaps();
}
const PAPER_NAME = { A4: 'A4', A3: 'A3', '2A3': '2 × A3' };
const describe = s => (PAPER_NAME[s.pp] || s.pp) + ' ' + (s.or === 'P' ? 'portrait' : 'landscape') + ', 1:' + Number(s.sc).toLocaleString('en');
let delArm = null;
function renderMyMaps() {
  const el = $('mymaps'); if (!el) return;
  const m = readMaps(), ids = Object.keys(m).sort((a, b) => m[b].t - m[a].t);
  if (!ids.length) { el.innerHTML = '<p class="note">Maps you make are kept here, in this browser.</p>'; return; }
  const d = t => { const x = new Date(t); return x.getDate() + '/' + (x.getMonth() + 1) + ' ' + String(x.getHours()).padStart(2, '0') + ':' + String(x.getMinutes()).padStart(2, '0'); };
  el.innerHTML = ids.map(id => {
    const s = m[id].s, cur = id === S.id;
    return `<div class="mm${cur ? ' cur' : ''}"><div class="mmt"><b>${esc(s.t || 'Street map')}</b>${cur ? ' <span class="tag">editing</span>' : ''}<br><span class="note">${esc(describe(s))} · ${d(m[id].t)}</span></div>` +
      `<div class="mmb">${cur ? '' : `<button class="btn" data-open="${id}">Open</button>`}<button class="btn" data-copy="${id}">Copy</button><button class="btn" data-del="${id}">${delArm === id ? 'Sure?' : 'Delete'}</button></div></div>`;
  }).join('');
  el.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openMap(b.dataset.open));
  el.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => { const mm = readMaps(), src = mm[b.dataset.copy]; if (!src) return; const s2 = JSON.parse(JSON.stringify(src.s)); s2.id = newId(); s2.t = (s2.t || 'Street map') + ' (copy)'; mm[s2.id] = { s: s2, t: Date.now() }; writeMaps(mm); renderMyMaps(); });
  el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
    const id = b.dataset.del;
    if (delArm !== id) { delArm = id; renderMyMaps(); setTimeout(() => { if (delArm === id) { delArm = null; renderMyMaps(); } }, 4000); return; }
    delArm = null; const mm = readMaps(); delete mm[id]; writeMaps(mm);
    if (id === S.id) { S.id = ''; S.made = 0; saveNow(); showPicker(); }
    renderMyMaps();
  });
}
function applyState(s) {
  S = Object.assign(JSON.parse(JSON.stringify(DEF)), JSON.parse(JSON.stringify(s)));
  S.lm = Object.assign({}, DEF.lm, S.lm || {});
  P = null; editKey = null; selPin = null;
  syncControls(); drawFrame(true);
}
function openMap(id) {
  const m = readMaps(); if (!m[id]) return;
  saveNow();
  applyState(m[id].s);
  saveNow();
  if (S.made) make(); else showPicker();
  renderMyMaps();
}
function newMap() {
  saveNow();
  const c = S.c;
  applyState(DEF); S.c = c; S.id = '';
  saveNow(); showPicker(); renderMyMaps();
}
// Paper, orientation or scale changed on a made map: keep the old map and edit a copy at the new size.
// Pins, route, walkable roads, landmarks, renames and hidden labels carry over (they are tied to places).
// Moved label positions do not, because every label is laid out afresh on the new sheet.
let afterMsg = '';
function forkFor(key, value) {
  if (!S.made) { S[key] = value; return false; }
  const before = describe(S);
  saveNow();
  const s2 = JSON.parse(JSON.stringify(S));
  s2[key] = value; s2.id = newId();
  const lab = {}; for (const [k, e] of Object.entries(s2.lab || {})) if (e[2]) lab[k] = [0, 0, 1];
  s2.lab = lab;
  S = s2; editKey = null;
  saveNow();
  afterMsg = 'Kept the ' + before + ' version in My maps. You are now editing a copy at ' + describe(S) + '.';
  setStatus(afterMsg);
  return true;
}

// ---------------------------------------------------------------- projection helpers
const gX = lon => (lon + 180) / 360 * WORLD;
const gY = lat => (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * WORLD;
const gLon = x => x / WORLD * 360 - 180;
const gLat = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / WORLD))) * 180 / Math.PI;
const mPerUnit = lat => 40075016.686 * Math.cos(lat * Math.PI / 180) / WORLD;
const r5 = v => Math.round(v * 1e5) / 1e5;

// ---------------------------------------------------------------- sheet layout (mm)
const PAPER = { A4: [297, 210], A3: [420, 297] };
const MARGIN = 7, OVERLAP = 12;
function layout() {
  const lp = S.lp ? 1.25 : 1;
  const two = S.pp === '2A3';
  let pw, ph, tiles = [], W, H;
  if (!two) {
    [pw, ph] = PAPER[S.pp]; if (S.or === 'P') [pw, ph] = [ph, pw];
    W = pw - 2 * MARGIN; H = ph - 2 * MARGIN;
    tiles.push({ x: 0, y: 0, w: W, h: H });
  } else if (S.or === 'L') { // two portrait A3 sheets side by side
    pw = 297; ph = 420;
    const cw = pw - 2 * MARGIN, ch = ph - 2 * MARGIN;
    W = 2 * cw - OVERLAP; H = ch;
    tiles.push({ x: 0, y: 0, w: cw, h: ch, cut: 'v', at: cw - OVERLAP / 2 }, { x: cw - OVERLAP, y: 0, w: cw, h: ch });
  } else { // two landscape A3 sheets, one above the other
    pw = 420; ph = 297;
    const cw = pw - 2 * MARGIN, ch = ph - 2 * MARGIN;
    W = cw; H = 2 * ch - OVERLAP;
    tiles.push({ x: 0, y: 0, w: cw, h: ch, cut: 'h', at: ch - OVERLAP / 2 }, { x: 0, y: ch - OVERLAP, w: cw, h: ch });
  }
  const head = 11 * lp, foot = 12 * lp, band = S.gr ? 5.5 * lp : 0;
  const map = { x: band, y: head + band, w: W - 2 * band, h: H - head - foot - 2 * band };
  return { pw, ph, W, H, tiles, head, foot, band, map, lp };
}
function frame(L) {
  L = L || layout();
  const lat = S.c[0], k = mPerUnit(lat) * 1000 / S.sc; // mm per global unit
  const cx = gX(S.c[1]), cy = gY(lat);
  return { k, cx, cy, hx: L.map.w / 2 / k, hy: L.map.h / 2 / k, L };
}

// ---------------------------------------------------------------- vector tiles
let tileUrl = null, dataDate = '';
const tileCache = new Map(); // 'z/x/y' -> processed data
function tilesFor(x0, y0, x1, y1, z) {
  const T = EXT * Math.pow(2, TZ - z), keys = [];
  for (let x = Math.floor(x0 / T); x <= Math.floor(x1 / T); x++)
    for (let y = Math.floor(y0 / T); y <= Math.floor(y1 / T); y++) keys.push(z + '/' + x + '/' + y);
  return keys;
}
async function loadTiles(keys, progress) {
  if (!tileUrl) {
    const res = await fetch(TILEJSON);
    if (!res.ok) throw new Error('map data index HTTP ' + res.status);
    tileUrl = (await res.json()).tiles[0];
    const m = tileUrl.match(/(\d{4})(\d{2})(\d{2})_\d/);
    if (m) dataDate = m[1] + '-' + m[2] + '-' + m[3];
  }
  const todo = keys.filter(k => !tileCache.has(k));
  let done = 0;
  progress && progress(0, todo.length);
  const one = async key => {
    const [z, x, y] = key.split('/').map(Number);
    const url = tileUrl.replace('{z}', z).replace('{x}', x).replace('{y}', y);
    for (let attempt = 0; ; attempt++) {
      try {
        const res = await fetch(url);
        if (res.status === 204 || res.status === 404) { tileCache.set(key, emptyTile()); break; }
        if (!res.ok) throw new Error('HTTP ' + res.status);
        tileCache.set(key, processTile(await res.arrayBuffer(), z, x, y));
        break;
      } catch (err) { if (attempt >= 2) throw err; await new Promise(r => setTimeout(r, 700 * (attempt + 1))); }
    }
    progress && progress(++done, todo.length);
  };
  const q = todo.slice();
  await Promise.all(Array.from({ length: Math.min(6, q.length) }, async () => { while (q.length) await one(q.shift()); }));
}

// Minimal Mapbox Vector Tile decoder. Returns { layerName: { extent, features: [{ id, type, props, rings }] } }
const WANT = new Set(['transportation', 'transportation_name', 'water', 'waterway', 'park', 'landcover', 'landuse', 'poi', 'place']);
function decodeMVT(buf) {
  const b = new Uint8Array(buf);
  let p = 0;
  const varint = () => { let r = 0, s = 0, c; do { c = b[p++]; r += (c & 0x7f) * Math.pow(2, s); s += 7; } while (c & 0x80); return r; };
  const skip = t => { if (t === 0) varint(); else if (t === 1) p += 8; else if (t === 2) p += varint(); else if (t === 5) p += 4; };
  const td = new TextDecoder();
  const str = end => td.decode(b.subarray(p, end));
  const out = {};
  while (p < b.length) {
    const tag = varint();
    if (tag >> 3 !== 3 || (tag & 7) !== 2) { skip(tag & 7); continue; }
    const lend = varint() + p;
    let name = null, keys = [], vals = [], feats = [], extent = 4096;
    while (p < lend) {
      const t = varint(), f = t >> 3;
      if (f === 1) { const l = varint(); name = str(p + l); p += l; }
      else if (f === 3) { const l = varint(); keys.push(str(p + l)); p += l; }
      else if (f === 4) {
        const vend = varint() + p; let v = null;
        while (p < vend) {
          const vt = varint(), vf = vt >> 3;
          if (vf === 1) { const l = varint(); v = str(p + l); p += l; }
          else if (vf === 2) { v = new DataView(b.buffer, b.byteOffset + p, 4).getFloat32(0, true); p += 4; }
          else if (vf === 3) { v = new DataView(b.buffer, b.byteOffset + p, 8).getFloat64(0, true); p += 8; }
          else if (vf === 4 || vf === 5) v = varint();
          else if (vf === 6) { const n = varint(); v = (n / 2) % 1 ? -(n + 1) / 2 : n / 2; }
          else if (vf === 7) v = !!varint();
          else skip(vt & 7);
        }
        vals.push(v);
      }
      else if (f === 2) { const l = varint(); feats.push([p, p + l]); p += l; }
      else if (f === 5) extent = varint();
      else skip(t & 7);
    }
    p = lend;
    if (!WANT.has(name)) continue;
    const L = out[name] = { extent, features: [] };
    for (const [fs, fe] of feats) {
      p = fs;
      let id = null, type = 0, tags = [], geom = [];
      while (p < fe) {
        const t = varint(), f = t >> 3;
        if (f === 1) id = varint();
        else if (f === 2) { const e = varint() + p; while (p < e) tags.push(varint()); }
        else if (f === 3) type = varint();
        else if (f === 4) { const e = varint() + p; while (p < e) geom.push(varint()); }
        else skip(t & 7);
      }
      const props = {};
      for (let i = 0; i < tags.length; i += 2) props[keys[tags[i]]] = vals[tags[i + 1]];
      const rings = []; let x = 0, y = 0, cur = null;
      for (let i = 0; i < geom.length;) {
        const cmd = geom[i] & 7, cnt = geom[i++] >> 3;
        if (cmd === 7) continue;
        for (let k = 0; k < cnt; k++) {
          const dx = geom[i++], dy = geom[i++];
          x += (dx >>> 1) ^ -(dx & 1); y += (dy >>> 1) ^ -(dy & 1);
          if (cmd === 1) { cur = [[x, y]]; rings.push(cur); } else cur.push([x, y]);
        }
      }
      L.features.push({ id, type, props, rings });
    }
    p = lend;
  }
  return out;
}
const emptyTile = () => ({ roads: [], names: [], waterways: [], areas: [], pois: [], places: [] });

// Clip a line to the tile square (dropping the buffer the next tile covers). Points on the tile edge
// are flagged (1 vertical edge, 2 horizontal) so the routing graph can weld them across tiles.
function clipLine(line, k, ox, oy, T) {
  const pieces = []; let cur = null;
  for (let i = 1; i < line.length; i++) {
    const x0 = line[i - 1][0] * k, y0 = line[i - 1][1] * k, x1 = line[i][0] * k, y1 = line[i][1] * k;
    const dx = x1 - x0, dy = y1 - y0, P = [-dx, dx, -dy, dy], Q = [x0, T - x0, y0, T - y0];
    let t0 = 0, t1 = 1, ok = true;
    for (let j = 0; j < 4 && ok; j++) {
      if (P[j] === 0) { if (Q[j] < 0) ok = false; continue; }
      const r = Q[j] / P[j];
      if (P[j] < 0) { if (r > t1) ok = false; else if (r > t0) t0 = r; }
      else { if (r < t0) ok = false; else if (r < t1) t1 = r; }
    }
    if (!ok || t1 - t0 < 1e-9) { cur = null; continue; }
    const pt = t => {
      let x = t === 0 ? x0 : t === 1 ? x1 : x0 + dx * t, y = t === 0 ? y0 : t === 1 ? y1 : y0 + dy * t;
      if (Math.abs(x) < 1e-6) x = 0; else if (Math.abs(x - T) < 1e-6) x = T;
      if (Math.abs(y) < 1e-6) y = 0; else if (Math.abs(y - T) < 1e-6) y = T;
      return [ox + x, oy + y, x === 0 || x === T ? 1 : y === 0 || y === T ? 2 : 0];
    };
    if (!cur || t0 > 0) { cur = [pt(t0)]; pieces.push(cur); }
    cur.push(pt(t1));
    if (t1 < 1) cur = null;
  }
  return pieces;
}
function areaKind(layer, p) {
  if (layer === 'park') return 'park';
  if (layer === 'water') return 'water';
  if (layer === 'landcover') {
    if (p.class === 'wood') return 'wood';
    if (p.class === 'grass') return 'grass';
    if (p.class === 'farmland') return null;
    return null;
  }
  if (layer === 'landuse') {
    if (p.class === 'cemetery') return 'cem';
    if (p.class === 'pitch' || p.class === 'stadium' || p.class === 'playground') return 'grass';
    if (p.class === 'school' || p.class === 'university' || p.class === 'college' || p.class === 'hospital') return 'inst';
  }
  return null;
}
function processTile(buf, z, tx, ty) {
  const T = EXT * Math.pow(2, TZ - z), ox = tx * T, oy = ty * T;
  const d = decodeMVT(buf), out = emptyTile();
  const lay = (n, fn) => { const L = d[n]; if (L) for (const f of L.features) fn(f, T / L.extent, L.extent); };
  lay('transportation', (f, k) => {
    if (f.type !== 2) return;
    const pieces = []; for (const l of f.rings) pieces.push(...clipLine(l, k, ox, oy, T));
    if (pieces.length) out.roads.push({ p: f.props, pieces });
  });
  lay('transportation_name', (f, k) => {
    if (f.type !== 2 || !f.props.name) return;
    const pieces = []; for (const l of f.rings) pieces.push(...clipLine(l, k, ox, oy, T));
    if (pieces.length) out.names.push({ p: f.props, pieces });
  });
  lay('waterway', (f, k) => {
    if (f.type !== 2) return;
    const pieces = []; for (const l of f.rings) pieces.push(...clipLine(l, k, ox, oy, T));
    if (pieces.length) out.waterways.push({ p: f.props, pieces });
  });
  for (const n of ['water', 'park', 'landcover', 'landuse']) lay(n, (f, k) => {
    if (f.type !== 3) return;
    const kind = areaKind(n, f.props);
    if (!kind) return;
    out.areas.push({ kind, rings: f.rings.map(r => r.map(([x, y]) => [ox + x * k, oy + y * k])) });
  });
  lay('poi', (f, k, ext) => {
    if (f.type !== 1 || !f.props.name) return;
    for (const r of f.rings) for (const [x, y] of r) {
      if (x < 0 || y < 0 || x >= ext || y >= ext) continue; // the neighbouring tile has it
      out.pois.push({ id: f.id != null ? 'p' + f.id : 'q' + Math.round(ox + x * k) + '_' + Math.round(oy + y * k), p: f.props, gx: ox + x * k, gy: oy + y * k });
    }
  });
  lay('place', (f, k, ext) => {
    if (f.type !== 1 || !f.props.name) return;
    for (const r of f.rings) for (const [x, y] of r) {
      if (x < 0 || y < 0 || x >= ext || y >= ext) continue;
      out.places.push({ p: f.props, gx: ox + x * k, gy: oy + y * k });
    }
  });
  return out;
}

// ---------------------------------------------------------------- names
function nameOf(p) {
  const n = S.ln === 'en' ? (p['name:en'] || p.name_en || p.name) : p.name;
  return n || '';
}
function shorten(t) {
  if (!S.ab) return t;
  return t
    .replace(/^Đường\s+/i, '').replace(/^Duong\s+/i, '')
    .replace(/^Hẻm\s+/i, 'H. ')
    .replace(/\bStreet\b/g, 'St').replace(/\bRoad\b/g, 'Rd').replace(/\bAvenue\b/g, 'Ave').replace(/\bBoulevard\b/g, 'Blvd')
    .replace(/\bLane\b/g, 'Ln').replace(/\bDrive\b/g, 'Dr').replace(/\bPlace\b/g, 'Pl').replace(/\bTerrace\b/g, 'Tce')
    .replace(/\bCrescent\b/g, 'Cres').replace(/\bHighway\b/g, 'Hwy').replace(/\bAlley\b/g, 'Aly');
}
const labelText = orig => S.ren[orig] != null ? S.ren[orig] : shorten(orig);

// ---------------------------------------------------------------- road styles
const RANK = { motorway: 0, trunk: 1, primary: 2, secondary: 3, tertiary: 4, minor: 5, service: 6, track: 7, path: 8, water: 4.5 };
function roadClass(p) {
  const c = p.class;
  if (c === 'path') return p.subclass === 'pedestrian' ? 'minor' : 'path';
  if (c in RANK) return c;
  if (c === 'busway' || c === 'raceway') return 'service';
  if (c === 'rail' || c === 'transit') return p.subclass === 'rail' || c === 'rail' ? 'rail' : null;
  return null;
}
const WIDTH = { motorway: 2.4, trunk: 2.2, primary: 2.0, secondary: 1.75, tertiary: 1.5, minor: 1.1, service: .7, track: .6, path: .35 };
const LABEL_FS = { motorway: 3.5, trunk: 3.5, primary: 3.5, secondary: 3.3, tertiary: 3.1, minor: 2.8, service: 2.5, track: 2.4, path: 2.3, water: 3.0 };
const LABEL_WT = { motorway: 700, trunk: 700, primary: 700, secondary: 600, tertiary: 600, minor: 500, service: 500, track: 500, path: 500, water: 500 };
function palette() {
  return S.bw ? {
    paper: '#fff', casing: '#000', motorway: '#9a9a9a', trunk: '#a8a8a8', primary: '#b8b8b8', secondary: '#cfcfcf', tertiary: '#e4e4e4',
    minor: '#fff', service: '#fff', track: '#fff', path: '#000', park: 'url(#hatch)', wood: 'url(#hatch2)', grass: 'url(#hatch)', cem: 'url(#dots)', inst: 'none',
    water: '#d6d6d6', waterway: '#9a9a9a', walk: '#000', route: '#000', routeOp: .5, text: '#000', halo: '#fff', grid: '#000', gridOp: .35,
    pin: '#000', poi: () => '#000', waterText: '#333', rail: '#444'
  } : {
    paper: '#fdfdfb', casing: '#7a7468', motorway: '#e6936b', trunk: '#eea56f', primary: '#f5c16a', secondary: '#f9dc8c', tertiary: '#fff3c4',
    minor: '#fff', service: '#fff', track: '#fff', path: '#8a6640', park: '#cfe6b6', wood: '#b6d59c', grass: '#dcedc6', cem: '#d7dccc', inst: '#f3ebe3',
    water: '#a8d0ee', waterway: '#7fb3de', walk: '#1d5a33', route: '#d02c2c', routeOp: .72, text: '#1a1a1a', halo: '#fff', grid: '#3a4a7a', gridOp: .4,
    pin: '#b3261e', poi: g => GLYPH_COL[g] || '#37474f', waterText: '#1c5a8c', rail: '#555'
  };
}

// ---------------------------------------------------------------- landmarks
const GLYPH_NAME = { H: 'Hospital or clinic', '+': 'Pharmacy', S: 'Supermarket or shop', M: 'Market', $: 'Bank', E: 'School or college', W: 'Place of worship', L: 'Library', A: 'Sight or public building', C: 'Café', R: 'Restaurant', B: 'Bus station or stop', O: 'Post office', G: 'Park or garden', '*': 'Other' };
const GLYPH_COL = { H: '#c62828', '+': '#2e7d32', S: '#6a1b9a', M: '#6a1b9a', $: '#1565c0', E: '#e65100', W: '#5d4037', L: '#455a64', A: '#00695c', C: '#795548', R: '#795548', B: '#1565c0', O: '#ad1457', G: '#2e7d32', '*': '#37474f' };
function poiCat(p) {
  const c = p.class, s = p.subclass || '';
  if (c === 'hospital' || s === 'clinic' || s === 'doctors') return ['H', s === 'hospital' || c === 'hospital' ? 1 : 3];
  if (c === 'dentist') return ['H', 5];
  if (c === 'pharmacy' || s === 'chemist') return ['+', 2];
  if (s === 'marketplace' || c === 'marketplace') return ['M', 2];
  if (c === 'grocery' || s === 'supermarket' || s === 'convenience' || s === 'mall' || s === 'department_store') return ['S', s === 'convenience' ? 5 : 2];
  if (c === 'bank') return ['$', s === 'atm' ? 7 : 4];
  if (c === 'college' || c === 'school' || s === 'kindergarten' || s === 'university') return ['E', 4];
  if (c === 'place_of_worship') return ['W', 4];
  if (c === 'library') return ['L', 4];
  if (c === 'attraction' || c === 'museum' || c === 'art_gallery' || c === 'monument' || c === 'castle' || c === 'town_hall' || c === 'theatre' || c === 'cinema') return ['A', 3];
  if (c === 'cafe') return ['C', 6];
  if (c === 'restaurant' || c === 'fast_food' || c === 'bar' || c === 'beer' || c === 'ice_cream') return ['R', 6];
  if (c === 'bus' || c === 'railway') return ['B', s === 'bus_stop' ? 7 : 4];
  if (c === 'post') return ['O', 4];
  if (c === 'park' || s === 'garden') return ['G', 3];
  if (c === 'parking' || c === 'toilets' || c === 'fuel' || c === 'car' || c === 'atm') return null;
  if (c === 'shop' || /_store$|_shop$/.test(c) || c === 'clothing_store' || c === 'bakery') return ['S', 7];
  return ['*', 8];
}

// ---------------------------------------------------------------- prepared data for one area
let P = null; // { F, roads, names, waterways, areas, pois, places, tilesKey, graph }
async function prepare(status) {
  const F = frame();
  const pad = 0.04;
  const keys = tilesFor(F.cx - F.hx * (1 + pad), F.cy - F.hy * (1 + pad), F.cx + F.hx * (1 + pad), F.cy + F.hy * (1 + pad), 14);
  if (keys.length > MAX_TILES) throw new Error('That area is too big to load (' + keys.length + ' map tiles). Pick a closer scale or smaller paper.');
  await loadTiles(keys, (d, n) => status && status(n ? 'Loading map data ' + d + ' of ' + n + '…' : 'Laying out…'));
  const roads = [], nameParts = [], waterParts = [], areas = [], pois = new Map(), places = [];
  for (const k of keys) {
    const t = tileCache.get(k);
    roads.push(...t.roads); nameParts.push(...t.names); areas.push(...t.areas); places.push(...t.places);
    for (const w of t.waterways) if (w.p.name) waterParts.push(w);
    for (const q of t.pois) if (!pois.has(q.id)) pois.set(q.id, q);
    waterParts.push(...t.waterways.filter(w => !w.p.name).map(w => ({ p: w.p, pieces: w.pieces, unnamed: 1 })));
  }
  P = { F, keys, roads, nameParts, waterParts, areas, pois: [...pois.values()], places, graph: null, insetData: null };
  return P;
}

// Join pieces of the same name end to end into chains (tiles cut every line at their edges)
function chains(pieces) {
  const left = pieces.map(p => p.map(q => [q[0], q[1]]));
  const out = [];
  const near = (a, b) => Math.abs(a[0] - b[0]) <= 3 && Math.abs(a[1] - b[1]) <= 3;
  while (left.length) {
    let c = left.pop(), grew = true;
    while (grew) {
      grew = false;
      for (let i = 0; i < left.length; i++) {
        const q = left[i], a = c[0], b = c[c.length - 1];
        if (near(b, q[0])) c = c.concat(q.slice(1));
        else if (near(b, q[q.length - 1])) c = c.concat(q.slice(0, -1).reverse());
        else if (near(a, q[q.length - 1])) c = q.slice(0, -1).concat(c);
        else if (near(a, q[0])) c = q.slice(1).reverse().concat(c);
        else continue;
        left.splice(i, 1); grew = true; break;
      }
    }
    out.push(c);
  }
  return out;
}

// ---------------------------------------------------------------- geometry in mm
let M = null; // map-space transform for the current render
function toMM(gx, gy) { return [(gx - M.cx) * M.k + M.w / 2, (gy - M.cy) * M.k + M.h / 2]; }
function fromMM(x, y) { const gx = (x - M.w / 2) / M.k + M.cx, gy = (y - M.h / 2) / M.k + M.cy; return [gLat(gy), gLon(gx)]; }
const llMM = (lat, lon) => toMM(gX(lon), gY(lat));
function polyLen(P) { let s = 0; for (let i = 1; i < P.length; i++) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return s; }
function cumLen(P) { const c = [0]; for (let i = 1; i < P.length; i++) c.push(c[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return c; }
function pointAt(P, cum, s) {
  let i = 1; while (i < P.length - 1 && cum[i] < s) i++;
  const t = (s - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1);
  return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t, i];
}
function subPath(P, cum, s0, s1) {
  const a = pointAt(P, cum, s0), b = pointAt(P, cum, s1), out = [[a[0], a[1]]];
  for (let i = a[2]; i < b[2]; i++) out.push(P[i]);
  out.push([b[0], b[1]]);
  return out;
}
function distSeg(x, y, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
  const t = L2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2)) : 0;
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
}
function distPoly(x, y, P) { let d = Infinity; for (let i = 1; i < P.length; i++) d = Math.min(d, distSeg(x, y, P[i - 1], P[i])); return d; }
const f2 = v => (Math.round(v * 100) / 100).toString();
function pathD(P) { let s = 'M' + f2(P[0][0]) + ' ' + f2(P[0][1]); for (let i = 1; i < P.length; i++) s += 'L' + f2(P[i][0]) + ' ' + f2(P[i][1]); return s; }
function chaikin(P, n) {
  for (let k = 0; k < n; k++) {
    const o = [P[0]];
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1];
      o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]);
    }
    o.push(P[P.length - 1]); P = o;
  }
  return P;
}
function simplifyMM(P, tol) { // drop points closer than tol
  const o = [P[0]];
  for (let i = 1; i < P.length - 1; i++) if (Math.hypot(P[i][0] - o[o.length - 1][0], P[i][1] - o[o.length - 1][1]) >= tol) o.push(P[i]);
  o.push(P[P.length - 1]); return o;
}

// collision index of circles (mm)
function Occ() {
  const cell = 4, g = new Map();
  const k = (i, j) => i + ',' + j;
  return {
    add(x, y, r) { const c = [x, y, r]; for (let i = Math.floor((x - r) / cell); i <= Math.floor((x + r) / cell); i++) for (let j = Math.floor((y - r) / cell); j <= Math.floor((y + r) / cell); j++) { const kk = k(i, j); (g.get(kk) || g.set(kk, []).get(kk)).push(c); } },
    hit(x, y, r) { for (let i = Math.floor((x - r) / cell); i <= Math.floor((x + r) / cell); i++) for (let j = Math.floor((y - r) / cell); j <= Math.floor((y + r) / cell); j++) for (const c of g.get(k(i, j)) || []) if (Math.hypot(c[0] - x, c[1] - y) < c[2] + r) return true; return false; },
    addPath(pts, r) { for (const q of pts) this.add(q[0], q[1], r); },
    hitPath(pts, r) { for (const q of pts) if (this.hit(q[0], q[1], r)) return true; return false; },
    addBox(x, y, w, h) { const r = Math.min(w, h) / 2; for (let t = 0; t <= w; t += r) this.add(x + Math.min(t, w - r), y + h / 2, r * 1.05); },
    hitBox(x, y, w, h) { const r = Math.min(w, h) / 2; for (let t = 0; t <= w; t += r) if (this.hit(x + Math.min(t, w - r), y + h / 2, r)) return true; return false; },
  };
}
function sampleAlong(P, step) {
  const cum = cumLen(P), L = cum[cum.length - 1], o = [];
  for (let s = 0; s <= L + 1e-6; s += step) { const q = pointAt(P, cum, Math.min(s, L)); o.push([q[0], q[1]]); }
  return o;
}

// text width (mm)
const mctx = document.createElement('canvas').getContext('2d');
function textW(t, fs, wt) { mctx.font = (wt || 500) + ' 100px ' + FONT; return mctx.measureText(t).width * fs / 100; }
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---------------------------------------------------------------- walkable matching
function walkSet() {
  // road pieces (index list) that are marked walkable
  const set = new Set();
  if (!S.wk.length) return set;
  const pts = S.wk.map(([la, lo]) => llMM(la, lo));
  const tol = .6; // mm on paper
  const occ = new Map(), cell = 5;
  pts.forEach((q, i) => { const kk = Math.floor(q[0] / cell) + ',' + Math.floor(q[1] / cell); (occ.get(kk) || occ.set(kk, []).get(kk)).push(q); });
  M.roadMM.forEach((r, i) => {
    if (!r) return;
    for (const piece of r.pts) {
      for (let j = 1; j < piece.length; j++) {
        const a = piece[j - 1], b = piece[j];
        for (let x = Math.floor((Math.min(a[0], b[0]) - tol) / cell); x <= Math.floor((Math.max(a[0], b[0]) + tol) / cell); x++)
          for (let y = Math.floor((Math.min(a[1], b[1]) - tol) / cell); y <= Math.floor((Math.max(a[1], b[1]) + tol) / cell); y++)
            for (const q of occ.get(x + ',' + y) || []) if (distSeg(q[0], q[1], a, b) <= tol) { set.add(i); return; }
      }
    }
  });
  return set;
}
function pieceMid(piece) { const cum = cumLen(piece), q = pointAt(piece, cum, cum[cum.length - 1] / 2); return [q[0], q[1]]; }

// ---------------------------------------------------------------- routing graph (walking)
function buildGraph() {
  if (P.graph) return P.graph;
  const X = [], Y = [], idx = new Map();
  const mpu = mPerUnit(S.c[0]);
  const node = ([gx, gy, edge]) => {
    let key;
    if (!edge) key = gx + ',' + gy;
    else {
      const fixed = edge === 1 ? gx : gy, r = Math.round(edge === 1 ? gy : gx), p = edge === 1 ? 'v' : 'h';
      for (let k = -2; k <= 2; k++) { const i = idx.get(p + fixed + ',' + (r + k)); if (i !== undefined) return i; }
      key = p + fixed + ',' + r;
    }
    let i = idx.get(key);
    if (i === undefined) { i = X.length; idx.set(key, i); X.push(gx * mpu); Y.push(gy * mpu); }
    return i;
  };
  const SA = [], SB = [], SR = []; // segments and the road index they came from
  P.roads.forEach((r, ri) => {
    const cls = roadClass(r.p);
    if (!cls || cls === 'rail' || cls === 'motorway') return;
    if (r.p.foot === 'no' || r.p.access === 'no' || r.p.access === 'private') return;
    if (r.p.subclass === 'corridor' || r.p.subclass === 'platform') return;
    const lvl = r.p.brunnel === 'bridge' || r.p.brunnel === 'tunnel' ? -1 : (r.p.layer || 0);
    for (const pc of r.pieces) {
      let a = node(pc[0]);
      for (let j = 1; j < pc.length; j++) { const b = node(pc[j]); if (a !== b) { SA.push(a); SB.push(b); SR.push(ri * 4 + (lvl < 0 ? 1 : 0)); } a = b; }
    }
  });
  // noding: split crossing segments (same level) and join dead ends within 3 m
  const NC = 25, ns = SA.length, grid = new Map();
  for (let i = 0; i < ns; i++) {
    const a = SA[i], b = SB[i];
    for (let gx = Math.floor(Math.min(X[a], X[b]) / NC); gx <= Math.floor(Math.max(X[a], X[b]) / NC); gx++)
      for (let gy = Math.floor(Math.min(Y[a], Y[b]) / NC); gy <= Math.floor(Math.max(Y[a], Y[b]) / NC); gy++) { const k = gx + ',' + gy; (grid.get(k) || grid.set(k, []).get(k)).push(i); }
  }
  const splits = new Map(), split = (s, t, v) => (splits.get(s) || splits.set(s, []).get(s)).push([t, v]);
  const tried = new Set();
  for (const list of grid.values()) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const s1 = list[i], s2 = list[j];
    if ((SR[s1] & 1) || (SR[s2] & 1)) continue;
    const a = SA[s1], b = SB[s1], c = SA[s2], d = SB[s2];
    if (a === c || a === d || b === c || b === d) continue;
    const key = s1 < s2 ? s1 * ns + s2 : s2 * ns + s1;
    if (tried.has(key)) continue; tried.add(key);
    const den = (X[a] - X[b]) * (Y[c] - Y[d]) - (Y[a] - Y[b]) * (X[c] - X[d]);
    if (!den) continue;
    const t = ((X[a] - X[c]) * (Y[c] - Y[d]) - (Y[a] - Y[c]) * (X[c] - X[d])) / den;
    const u = -((X[a] - X[b]) * (Y[a] - Y[c]) - (Y[a] - Y[b]) * (X[a] - X[c])) / den;
    if (t <= 1e-6 || t >= 1 - 1e-6 || u <= 1e-6 || u >= 1 - 1e-6) continue;
    const v = X.length; X.push(X[a] + (X[b] - X[a]) * t); Y.push(Y[a] + (Y[b] - Y[a]) * t);
    split(s1, t, v); split(s2, u, v);
  }
  const deg = new Int32Array(X.length);
  for (let i = 0; i < ns; i++) { deg[SA[i]]++; deg[SB[i]]++; }
  const extra = [];
  for (let v = 0; v < deg.length; v++) {
    if (deg[v] !== 1) continue;
    const gx = Math.floor(X[v] / NC), gy = Math.floor(Y[v] / NC);
    let best = 3, bs = -1, bt = 0;
    for (let i = gx - 1; i <= gx + 1; i++) for (let j = gy - 1; j <= gy + 1; j++) for (const si of grid.get(i + ',' + j) || []) {
      const a = SA[si], b = SB[si]; if (a === v || b === v) continue;
      const dx = X[b] - X[a], dy = Y[b] - Y[a], L2 = dx * dx + dy * dy;
      const t = L2 ? Math.max(0, Math.min(1, ((X[v] - X[a]) * dx + (Y[v] - Y[a]) * dy) / L2)) : 0;
      const dd = Math.hypot(X[v] - X[a] - t * dx, Y[v] - Y[a] - t * dy);
      if (dd < best) { best = dd; bs = si; bt = t; }
    }
    if (bs < 0) continue;
    const len = Math.hypot(X[SB[bs]] - X[SA[bs]], Y[SB[bs]] - Y[SA[bs]]);
    if (bt * len < .5) extra.push([v, SA[bs], SR[bs]]);
    else if ((1 - bt) * len < .5) extra.push([v, SB[bs], SR[bs]]);
    else split(bs, bt, v);
  }
  const adj = Array.from({ length: X.length }, () => []);
  const edge = (a, b, road) => { if (a === b) return; const l = Math.hypot(X[a] - X[b], Y[a] - Y[b]); adj[a].push([b, l, road]); adj[b].push([a, l, road]); };
  for (let i = 0; i < ns; i++) {
    const r = SR[i] >> 2, sp = splits.get(i);
    if (!sp) { edge(SA[i], SB[i], r); continue; }
    sp.sort((p, q) => p[0] - q[0]);
    let a = SA[i]; for (const [, v] of sp) { edge(a, v, r); a = v; } edge(a, SB[i], r);
  }
  for (const [a, b, r] of extra) edge(a, b, r >> 2);
  // largest component only
  const comp = new Int32Array(X.length).fill(-1); let best = -1, bestN = 0;
  for (let s = 0; s < X.length; s++) {
    if (comp[s] >= 0 || !adj[s].length) continue;
    const st = [s]; comp[s] = s; let n = 0;
    while (st.length) { const v = st.pop(); n++; for (const [w] of adj[v]) if (comp[w] < 0) { comp[w] = s; st.push(w); } }
    if (n > bestN) { bestN = n; best = s; }
  }
  P.graph = { X, Y, adj, comp, main: best, mpu };
  return P.graph;
}
function routeLL() {
  if (S.rt.length < 2) return null;
  const G = buildGraph(), mpu = G.mpu;
  const walk = walkSet(), anyWalk = S.wk.length > 0;
  const nearest = (lat, lon) => {
    const x = gX(lon) * mpu, y = gY(lat) * mpu; let bi = -1, bd = Infinity;
    for (let i = 0; i < G.X.length; i++) if (G.comp[i] === G.main) { const d = Math.hypot(G.X[i] - x, G.Y[i] - y); if (d < bd) { bd = d; bi = i; } }
    return bi;
  };
  const dijkstra = (s, t) => {
    // A* with a binary heap
    const dist = new Map([[s, 0]]), prev = new Map(), done = new Set();
    const hf = [], hn = [];
    const push = (f, v) => { let i = hf.length; hf.push(f); hn.push(v); while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= f) break; hf[i] = hf[p]; hn[i] = hn[p]; i = p; } hf[i] = f; hn[i] = v; };
    const pop = () => {
      const v = hn[0], lf = hf.pop(), ln = hn.pop();
      if (hf.length) {
        let i = 0;
        for (;;) { let c = 2 * i + 1; if (c >= hf.length) break; if (c + 1 < hf.length && hf[c + 1] < hf[c]) c++; if (hf[c] >= lf) break; hf[i] = hf[c]; hn[i] = hn[c]; i = c; }
        hf[i] = lf; hn[i] = ln;
      }
      return v;
    };
    const h = v => Math.hypot(G.X[v] - G.X[t], G.Y[v] - G.Y[t]);
    push(h(s), s);
    while (hf.length) {
      const v = pop();
      if (done.has(v)) continue; done.add(v);
      if (v === t) break;
      for (const [w, l, road] of G.adj[v]) {
        const nd = dist.get(v) + l * (anyWalk && !walk.has(road) ? 1.6 : 1);
        if (nd < (dist.has(w) ? dist.get(w) : Infinity)) { dist.set(w, nd); prev.set(w, v); push(nd + h(w), w); }
      }
    }
    if (!done.has(t)) return null;
    const path = [t]; while (path[path.length - 1] !== s) path.push(prev.get(path[path.length - 1]));
    return path.reverse();
  };
  const nodes = S.rt.map(([la, lo]) => nearest(la, lo));
  let all = [], len = 0;
  for (let i = 1; i < nodes.length; i++) {
    const p = dijkstra(nodes[i - 1], nodes[i]);
    if (!p) continue;
    for (let j = 1; j < p.length; j++) len += Math.hypot(G.X[p[j]] - G.X[p[j - 1]], G.Y[p[j]] - G.Y[p[j - 1]]);
    all = all.concat(all.length ? p.slice(1) : p);
  }
  if (all.length < 2) return null;
  // graph coordinates are global units times metres-per-unit at the map centre, so lengths are metres
  return { mm: all.map(v => toMM(G.X[v] / mpu, G.Y[v] / mpu)), metres: len };
}

// ---------------------------------------------------------------- render
// Street types for the "Road names to show" list: OpenMapTiles class, then the OSM highway tags it covers
const NAME_TYPES = [
  ['motorway', 'Motorways', 'motorway'],
  ['trunk', 'Trunk roads', 'trunk'],
  ['primary', 'Primary roads', 'primary'],
  ['secondary', 'Secondary roads', 'secondary'],
  ['tertiary', 'Tertiary roads', 'tertiary'],
  ['minor', 'Residential and minor streets', 'residential, unclassified, living_street, pedestrian'],
  ['service', 'Service roads and alleys (hẻm)', 'service'],
  ['track', 'Tracks', 'track'],
  ['path', 'Footpaths and cycle paths', 'footway, path, cycleway, steps'],
  ['water', 'Rivers and canals', 'waterway'],
];
let nameCounts = {};
function renderNameTypes() {
  const el = $('nametypes'); if (!el) return;
  el.innerHTML = NAME_TYPES.map(([cls, label, osm]) => `<label class="c" title="OSM: ${esc(osm)}"><input type="checkbox" data-nt="${cls}"${S.nh.includes(cls) ? '' : ' checked'}> ${esc(label)} <span class="note">${nameCounts[cls] ? '(' + nameCounts[cls] + ')' : '(none here)'}</span></label>`).join('') +
    '<p class="note">Unticked types get no names on the map and are left out of the street index. Numbers are named streets on this map.</p>';
  el.querySelectorAll('[data-nt]').forEach(cb => cb.onchange = () => {
    const c = cb.dataset.nt;
    S.nh = S.nh.filter(x => x !== c); if (!cb.checked) S.nh.push(c);
    save(); rerender();
  });
}
let lastIndex = null; // data for the printed street index
function render() {
  if (!P) return;
  const L = layout(), F = frame(L), C = palette(), lp = L.lp, mp = L.map;
  M = { cx: F.cx, cy: F.cy, k: F.k, w: mp.w, h: mp.h };
  const inFrame = (x, y, m) => x >= m && y >= m && x <= mp.w - m && y <= mp.h - m;
  const out = [], labels = [], defs = [];
  const occ = Occ();
  // roads to mm (once per render)
  M.roadMM = P.roads.map(r => { const cls = roadClass(r.p); if (!cls) return null; return { cls, p: r.p, pts: r.pieces.map(pc => pc.map(q => toMM(q[0], q[1]))) }; });
  const walk = walkSet();

  // ---- areas
  const areaOrder = ['inst', 'cem', 'grass', 'park', 'wood', 'water'];
  const areaD = {};
  for (const a of P.areas) { let d = ''; for (const r of a.rings) { const m = r.map(q => toMM(q[0], q[1])); d += pathD(m) + 'Z'; } areaD[a.kind] = (areaD[a.kind] || '') + d; }
  out.push(`<rect x="0" y="0" width="${f2(mp.w)}" height="${f2(mp.h)}" fill="${C.paper}"/>`);
  for (const k of areaOrder) if (areaD[k] && C[k] !== 'none') {
    if (S.bw && k !== 'water') out.push(`<path d="${areaD[k]}" fill="#fff" fill-rule="evenodd"/>`);
    out.push(`<path d="${areaD[k]}" fill="${C[k]}" fill-rule="evenodd"/>`);
  }
  // waterways
  let wwd = '';
  for (const w of P.waterParts) for (const pc of w.pieces) wwd += pathD(pc.map(q => toMM(q[0], q[1])));
  if (wwd) out.push(`<path d="${wwd}" fill="none" stroke="${C.waterway}" stroke-width=".7" stroke-linecap="round" stroke-linejoin="round"/>`);

  // ---- roads
  const order = ['path', 'track', 'service', 'minor', 'tertiary', 'secondary', 'primary', 'trunk', 'motorway'];
  const byCls = {}, walkD = {}; let railD = '';
  M.roadMM.forEach((r, i) => {
    if (!r) return;
    let d = ''; for (const pc of r.pts) d += pathD(pc);
    if (r.cls === 'rail') { railD += d; return; }
    (byCls[r.cls] = byCls[r.cls] || { d: '', t: '' });
    if (r.p.brunnel === 'tunnel') byCls[r.cls].t += d; else byCls[r.cls].d += d;
    if (walk.has(i)) walkD[r.cls] = (walkD[r.cls] || '') + d;
  });
  if (railD) out.push(`<path d="${railD}" fill="none" stroke="${C.rail}" stroke-width=".7"/><path d="${railD}" fill="none" stroke="#fff" stroke-width=".35" stroke-dasharray="2 2"/>`);
  for (const c of order) if (walkD[c]) out.push(`<path d="${walkD[c]}" fill="none" stroke="${C.walk}" stroke-width="${f2(Math.max(WIDTH[c], .8) + 1.7)}" stroke-linecap="round" stroke-linejoin="round"/>`);
  for (const c of order) if (byCls[c] && c !== 'path') {
    const w = WIDTH[c];
    out.push(`<path d="${byCls[c].d}" fill="none" stroke="${C.casing}" stroke-width="${f2(w + .4)}" stroke-linecap="round" stroke-linejoin="round"/>`);
    if (byCls[c].t) out.push(`<path d="${byCls[c].t}" fill="none" stroke="${C.casing}" stroke-width="${f2(w + .4)}" stroke-dasharray="1 1" opacity=".6"/>`);
  }
  if (byCls.path) out.push(`<path d="${byCls.path.d}" fill="none" stroke="${C.path}" stroke-width="${WIDTH.path}" stroke-dasharray="1.2 .7" stroke-linecap="round"/>`);
  for (const c of order) if (byCls[c] && c !== 'path') {
    out.push(`<path d="${byCls[c].d}" fill="none" stroke="${C[c]}" stroke-width="${f2(WIDTH[c])}" stroke-linecap="round" stroke-linejoin="round"/>`);
    if (byCls[c].t) out.push(`<path d="${byCls[c].t}" fill="none" stroke="${C[c]}" stroke-width="${f2(WIDTH[c])}" opacity=".6"/>`);
  }

  // ---- grid lines
  const G = { on: !!S.gr, c: Math.max(2, Math.min(26, S.grc | 0)), r: Math.max(2, Math.min(30, S.grr | 0)) };
  const cellOf = (x, y) => String.fromCharCode(65 + Math.min(G.c - 1, Math.max(0, Math.floor(x / mp.w * G.c)))) + (1 + Math.min(G.r - 1, Math.max(0, Math.floor(y / mp.h * G.r))));
  if (G.on) {
    let d = '';
    for (let i = 1; i < G.c; i++) { const x = mp.w * i / G.c; d += `M${f2(x)} 0V${f2(mp.h)}`; }
    for (let j = 1; j < G.r; j++) { const y = mp.h * j / G.r; d += `M0 ${f2(y)}H${f2(mp.w)}`; }
    out.push(`<path d="${d}" stroke="${C.grid}" stroke-opacity="${C.gridOp}" stroke-width=".25" fill="none"/>`);
  }

  // ---- route
  let route = null;
  try { route = routeLL(); } catch (e) { console.warn(e); }
  if (route) {
    const d = pathD(route.mm);
    if (S.bw) out.push(`<path d="${d}" fill="none" stroke="#000" stroke-width="2.2" stroke-opacity=".35" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#000" stroke-width=".8" stroke-dasharray="3 1.5" stroke-linecap="round" stroke-linejoin="round"/>`);
    else out.push(`<path d="${d}" fill="none" stroke="${C.route}" stroke-width="2.2" stroke-opacity="${C.routeOp}" stroke-linecap="round" stroke-linejoin="round"/>`);
    const s = route.mm[0], e = route.mm[route.mm.length - 1];
    out.push(`<circle cx="${f2(s[0])}" cy="${f2(s[1])}" r="1.8" fill="#fff" stroke="${S.bw ? '#000' : C.route}" stroke-width=".7"/><circle cx="${f2(e[0])}" cy="${f2(e[1])}" r="1.8" fill="${S.bw ? '#000' : C.route}" stroke="#fff" stroke-width=".4"/>`);
    occ.add(s[0], s[1], 2); occ.add(e[0], e[1], 2);
  }
  // screen-only route waypoints
  const ui = [];
  if (mode === 'route') S.rt.forEach(([la, lo], i) => { const [x, y] = llMM(la, lo); ui.push(`<circle class="noprint" cx="${f2(x)}" cy="${f2(y)}" r="1.4" fill="#fff" stroke="#1e2a4a" stroke-width=".5"/><text class="noprint" x="${f2(x)}" y="${f2(y + .7)}" font-size="1.8" text-anchor="middle" font-family="${FONT}" font-weight="700" fill="#1e2a4a">${i + 1}</text>`); });

  // ---- inset (drawn later, but reserve its space now)
  let insetBox = null;
  if (S.ins) {
    const iw = (S.pp === 'A4' ? 46 : S.pp === 'A3' ? 58 : 72) * (lp > 1 ? 1.1 : 1), ih = iw * 0.72;
    const m = 2;
    const x = S.ic[1] === 'l' ? m : mp.w - iw - m, y = S.ic[0] === 't' ? m : mp.h - ih - m;
    insetBox = { x, y, w: iw, h: ih };
    for (let yy = y; yy <= y + ih; yy += 3) for (let xx = x; xx <= x + iw; xx += 3) occ.add(xx, yy, 2.2);
  }

  // ---- pins (first: never moved for other things)
  const pinsOut = [];
  const pinR = 2.3 * lp, pinFs = 3.4 * lp;
  S.pins.forEach(([la, lo, text], i) => {
    const [x, y] = llMM(la, lo);
    occ.add(x, y, pinR + .6);
    pinsOut.push({ i, x, y, text: text || 'Pin ' + (i + 1) });
  });
  pinsOut.forEach(pn => {
    const w = textW(pn.text, pinFs, 700) + 2.4, h = pinFs * 1.35;
    const cands = [[pn.x + pinR + 1, pn.y - h / 2], [pn.x - pinR - 1 - w, pn.y - h / 2], [pn.x - w / 2, pn.y - pinR - 1 - h], [pn.x - w / 2, pn.y + pinR + 1]];
    let best = cands[0];
    for (const c of cands) if (c[0] > 0 && c[1] > 0 && c[0] + w < mp.w && c[1] + h < mp.h && !occ.hitBox(c[0], c[1], w, h)) { best = c; break; }
    occ.addBox(best[0], best[1], w, h);
    pn.box = { x: best[0], y: best[1], w, h };
  });

  // ---- landmarks
  const cand = [];
  for (const q of P.pois) {
    const cat = poiCat(q.p); if (!cat) continue;
    const [x, y] = toMM(q.gx, q.gy);
    if (!inFrame(x, y, 1.5)) continue;
    cand.push({ id: q.id, name: nameOf(q.p), g: cat[0], pri: cat[1], rank: q.p.rank || 30, x, y, p: q.p });
  }
  P.cand = cand;
  const keep = new Set(S.lm.k), hide = new Set(S.lm.h);
  const symR = 1.7 * lp, poiFs = 2.6 * lp;
  const lmOut = [];
  const placePoi = (q, force) => {
    if (occ.hit(q.x, q.y, symR + .2) && !force) return false;
    const text = S.ren['poi:' + q.id] != null ? S.ren['poi:' + q.id] : q.name;
    const w = textW(text, poiFs, 500), h = poiFs * 1.05;
    const cands = [[q.x + symR + .7, q.y - h / 2], [q.x - symR - .7 - w, q.y - h / 2], [q.x - w / 2, q.y - symR - .5 - h], [q.x - w / 2, q.y + symR + .5]];
    let pos = null;
    for (const c of cands) if (c[0] > .5 && c[1] > .5 && c[0] + w < mp.w - .5 && c[1] + h < mp.h - .5 && !occ.hitBox(c[0], c[1], w, h)) { pos = c; break; }
    if (!pos && !force) return false;
    if (!pos) pos = cands[0];
    occ.add(q.x, q.y, symR + .3); occ.addBox(pos[0], pos[1], w, h);
    lmOut.push({ q, text, x: pos[0], y: pos[1], w, h });
    return true;
  };
  for (const q of cand) if (keep.has(q.id) && !hide.has(q.id)) placePoi(q, true);

  // ---- street labels
  const groups = new Map(); // name -> { cls, pieces }
  for (const n of P.nameParts) {
    const nm = nameOf(n.p); if (!nm) continue;
    const cls = roadClass(n.p) || 'minor'; if (cls === 'rail') continue;
    const g = groups.get(nm) || groups.set(nm, { name: nm, cls, pieces: [], water: false }).get(nm);
    if (RANK[cls] < RANK[g.cls]) g.cls = cls;
    g.pieces.push(...n.pieces);
  }
  for (const w of P.waterParts) {
    if (w.unnamed) continue;
    const nm = nameOf(w.p); if (!nm || groups.has(nm)) continue;
    groups.set(nm, { name: nm, cls: 'water', pieces: w.pieces.slice(), water: true });
  }
  const glist = []; nameCounts = {};
  for (const g of groups.values()) {
    const ch = chains(g.pieces).map(c => simplifyMM(c.map(q => toMM(q[0], q[1])), .4));
    // keep only chains that touch the map
    const inside = ch.filter(c => c.some(q => inFrame(q[0], q[1], 0)));
    if (!inside.length) continue;
    g.chains = inside.map(c => ({ P: c, cum: cumLen(c) })).sort((a, b) => b.cum[b.cum.length - 1] - a.cum[a.cum.length - 1]);
    g.len = g.chains.reduce((s, c) => s + c.cum[c.cum.length - 1], 0);
    nameCounts[g.cls] = (nameCounts[g.cls] || 0) + 1;
    if (S.nh.includes(g.cls)) continue; // this street type's names are switched off
    glist.push(g);
  }
  renderNameTypes();
  glist.sort((a, b) => RANK[a.cls] - RANK[b.cls] || b.len - a.len);
  const placed = [], unplaced = [];
  const tryPlace = (g, fs, maxN) => {
    const text = labelText(g.name), wt = LABEL_WT[g.cls];
    const w = textW(text, fs, wt);
    const R = Math.max(100, w * 4), rad = fs * .5, step = fs * .55;
    let count = 0; const centres = [];
    for (const c of g.chains) {
      const Lc = c.cum[c.cum.length - 1];
      if (Lc < w + 1.5) continue;
      const pos = [];
      for (let s = w / 2 + .8; s <= Lc - w / 2 - .8; s += Math.max(1.5, w / 4)) pos.push(s);
      pos.sort((a, b) => Math.abs(a - Lc / 2) - Math.abs(b - Lc / 2));
      for (const s of pos) {
        if (count >= maxN) break;
        let sub = subPath(c.P, c.cum, s - w / 2 - .4, s + w / 2 + .4);
        if (!sub.every(q => inFrame(q[0], q[1], 1))) continue;
        // bendiness
        const sm = simplifyMM(sub, fs * .6);
        let turn = 0, bad = false;
        for (let i = 1; i < sm.length - 1; i++) {
          const a1 = Math.atan2(sm[i][1] - sm[i - 1][1], sm[i][0] - sm[i - 1][0]), a2 = Math.atan2(sm[i + 1][1] - sm[i][1], sm[i + 1][0] - sm[i][0]);
          let da = Math.abs(a2 - a1); if (da > Math.PI) da = 2 * Math.PI - da;
          turn += da; if (da > .55) bad = true;
        }
        if (bad || turn > .9) continue;
        const mid = pointAt(c.P, c.cum, s);
        if (centres.some(q => Math.hypot(q[0] - mid[0], q[1] - mid[1]) < R)) continue;
        const samp = sampleAlong(sub, step);
        if (occ.hitPath(samp, rad)) continue;
        const a = sub[0], b = sub[sub.length - 1];
        if (b[0] < a[0] - .05 * w || (Math.abs(b[0] - a[0]) <= .05 * w && b[1] > a[1])) sub = sub.slice().reverse();
        occ.addPath(samp, rad);
        centres.push([mid[0], mid[1]]);
        placed.push({ g, text, fs, wt, pts: chaikin(sub, 2), key: 's:' + g.name + ':' + count });
        count++;
      }
      if (count >= maxN) break;
    }
    return count;
  };
  for (const g of glist) {
    const fs = LABEL_FS[g.cls] * lp;
    const maxN = g.cls === 'water' ? 3 : RANK[g.cls] <= 4 ? 6 : 3;
    let n = tryPlace(g, fs, maxN);
    if (!n && RANK[g.cls] >= 5) n = tryPlace(g, fs * .86, 1);
    if (!n && !g.water) unplaced.push(g);
  }

  // ---- automatic landmarks, where there is room
  if (S.lm.m !== 'manual') {
    const auto = cand.filter(q => !keep.has(q.id) && !hide.has(q.id)).sort((a, b) => a.pri - b.pri || a.rank - b.rank);
    let n = 0; const minD = 22 * (S.sc <= 5000 ? .8 : 1);
    for (const q of auto) {
      if (n >= S.lm.n) break;
      if (lmOut.some(o => Math.hypot(o.q.x - q.x, o.q.y - q.y) < minD && o.q.g === q.g)) continue;
      if (lmOut.some(o => Math.hypot(o.q.x - q.x, o.q.y - q.y) < minD / 3)) continue;
      if (placePoi(q, false)) n++;
    }
  }

  // ---- numbered streets (no room for the name): every road still gets identified
  unplaced.sort((a, b) => { const pa = a.chains[0].P[0], pb = b.chains[0].P[0]; return (pa[1] - pb[1]) || (pa[0] - pb[0]); });
  const numbered = [];
  const numFs = 2.3 * lp;
  unplaced.forEach((g, i) => {
    const num = String(i + 1), w = textW(num, numFs, 700) + 1.2, h = numFs * 1.25;
    let pos = null, fallback = null;
    for (const c of g.chains) {
      const Lc = c.cum[c.cum.length - 1];
      for (const f of [.5, .35, .65, .2, .8, .1, .9]) {
        const q = pointAt(c.P, c.cum, Lc * f);
        if (!inFrame(q[0], q[1], 2)) continue;
        if (!fallback) fallback = q;
        if (!occ.hitBox(q[0] - w / 2, q[1] - h / 2, w, h)) { pos = q; break; }
      }
      if (pos) break;
    }
    pos = pos || fallback;
    if (!pos) return;
    occ.addBox(pos[0] - w / 2, pos[1] - h / 2, w, h);
    numbered.push({ g, num, x: pos[0], y: pos[1], w, h, key: 'n:' + g.name });
  });

  // ---- write labels
  defs.length = 0;
  const lab = S.lab;
  const tr = key => { const e = lab[key]; return e ? { dx: e[0] || 0, dy: e[1] || 0, hide: !!e[2] } : { dx: 0, dy: 0, hide: false }; };
  const halo = (sw) => `stroke="${C.halo}" stroke-width="${sw}" stroke-linejoin="round" paint-order="stroke"`;
  placed.forEach((l, i) => {
    const t = tr(l.key); if (t.hide && mode !== 'labels') return;
    const id = 'lp' + i;
    defs.push(`<path id="${id}" d="${pathD(l.pts)}"/>`);
    const fill = l.g.water ? C.waterText : C.text;
    labels.push(`<g class="lab" data-key="${esc(l.key)}" data-name="${esc(l.g.name)}" transform="translate(${f2(t.dx)} ${f2(t.dy)})"${t.hide ? ' opacity=".25"' : ''}><text font-family="${FONT}" font-size="${f2(l.fs)}" font-weight="${l.wt}"${l.g.water ? ' font-style="italic"' : ''} fill="${fill}" ${halo(f2(l.fs * .28))} dy="${f2(l.fs * .35)}"><textPath href="#${id}" startOffset="50%" text-anchor="middle">${esc(l.text)}</textPath></text></g>`);
  });
  numbered.forEach(nb => {
    const t = tr(nb.key); if (t.hide && mode !== 'labels') return;
    labels.push(`<g class="lab" data-key="${esc(nb.key)}" data-name="${esc(nb.g.name)}" transform="translate(${f2(t.dx)} ${f2(t.dy)})"${t.hide ? ' opacity=".25"' : ''}><rect x="${f2(nb.x - nb.w / 2)}" y="${f2(nb.y - nb.h / 2)}" width="${f2(nb.w)}" height="${f2(nb.h)}" rx=".6" fill="#fff" stroke="#000" stroke-width=".2"/><text x="${f2(nb.x)}" y="${f2(nb.y + numFs * .36)}" font-family="${FONT}" font-size="${f2(numFs)}" font-weight="700" text-anchor="middle" fill="#000">${nb.num}</text></g>`);
  });
  const usedGlyphs = new Set();
  lmOut.forEach(o => {
    const q = o.q, key = 'p:' + q.id, t = tr(key);
    usedGlyphs.add(q.g);
    const col = C.poi(q.g);
    labels.push(`<g class="poi" data-id="${esc(q.id)}"><circle cx="${f2(q.x)}" cy="${f2(q.y)}" r="${f2(symR)}" fill="${col}" stroke="#fff" stroke-width=".3"/><text x="${f2(q.x)}" y="${f2(q.y + symR * .45)}" font-family="${FONT}" font-size="${f2(symR * 1.3)}" font-weight="700" text-anchor="middle" fill="#fff">${esc(q.g)}</text></g>`);
    if (t.hide && mode !== 'labels') return;
    labels.push(`<g class="lab" data-key="${esc(key)}" data-poi="${esc(q.id)}" transform="translate(${f2(t.dx)} ${f2(t.dy)})"${t.hide ? ' opacity=".25"' : ''}><text x="${f2(o.x)}" y="${f2(o.y + o.h * .78)}" font-family="${FONT}" font-size="${f2(poiFs)}" font-weight="500" fill="${S.bw ? '#000' : '#222'}" ${halo(f2(poiFs * .3))}>${esc(o.text)}</text></g>`);
  });
  pinsOut.forEach(pn => {
    const key = 'pin:' + pn.i, t = tr(key);
    labels.push(`<g class="pin" data-pin="${pn.i}"><circle cx="${f2(pn.x)}" cy="${f2(pn.y)}" r="${f2(pinR)}" fill="${C.pin}" stroke="#fff" stroke-width=".5"/><text x="${f2(pn.x)}" y="${f2(pn.y + pinR * .42)}" font-family="${FONT}" font-size="${f2(pinR * 1.15)}" font-weight="700" text-anchor="middle" fill="#fff">${pn.i + 1}</text></g>`);
    if (t.hide && mode !== 'labels') return;
    const b = pn.box;
    labels.push(`<g class="lab" data-key="${key}" data-pin="${pn.i}" transform="translate(${f2(t.dx)} ${f2(t.dy)})"${t.hide ? ' opacity=".25"' : ''}><rect x="${f2(b.x)}" y="${f2(b.y)}" width="${f2(b.w)}" height="${f2(b.h)}" rx=".8" fill="#fff" stroke="${C.pin}" stroke-width=".35"/><text x="${f2(b.x + 1.2)}" y="${f2(b.y + b.h * .74)}" font-family="${FONT}" font-size="${f2(pinFs)}" font-weight="700" fill="#000">${esc(pn.text)}</text></g>`);
  });
  // screen-only: every landmark candidate in landmark mode
  if (mode === 'lm') for (const q of cand) {
    const st = keep.has(q.id) ? 'k' : hide.has(q.id) ? 'h' : '';
    ui.push(`<circle class="noprint" cx="${f2(q.x)}" cy="${f2(q.y)}" r="${st ? 2.6 : 1.1}" fill="none" stroke="${st === 'k' ? '#18634f' : st === 'h' ? '#8a1c1c' : '#5b6680'}" stroke-width="${st ? .6 : .3}"/>`);
  }

  // ---- inset drawing
  let insetSvg = '';
  if (insetBox) insetSvg = renderInset(insetBox, C, F);

  // ---- assemble sheet
  const W = L.W, H = L.H, b = L.band;
  const parts = [];
  parts.push(`<rect width="${f2(W)}" height="${f2(H)}" fill="#fff"/>`);
  // header
  const title = S.t.trim() || 'Street map';
  const tfs = 6 * lp;
  parts.push(`<text x="0" y="${f2(tfs)}" font-family="${FONT}" font-size="${f2(tfs)}" font-weight="700" fill="#000">${esc(title)}</text>`);
  parts.push(`<text x="${f2(W)}" y="${f2(tfs)}" font-family="${FONT}" font-size="${f2(3 * lp)}" text-anchor="end" fill="#333">Scale 1:${S.sc.toLocaleString('en')}${G.on ? ' · grid squares ' + Math.round(mp.w / G.c * S.sc / 1000) + ' × ' + Math.round(mp.h / G.r * S.sc / 1000) + ' m' : ''}</text>`);
  // map
  parts.push(`<clipPath id="mapclip"><rect width="${f2(mp.w)}" height="${f2(mp.h)}"/></clipPath>`);
  parts.push(`<g id="mapg" transform="translate(${f2(mp.x)} ${f2(mp.y)})"><g clip-path="url(#mapclip)">${out.join('')}${insetSvg}${labels.join('')}${ui.join('')}</g><rect width="${f2(mp.w)}" height="${f2(mp.h)}" fill="none" stroke="#000" stroke-width=".5"/></g>`);
  // grid labels
  if (G.on) {
    const gfs = 3.2 * lp, gl = [];
    for (let i = 0; i < G.c; i++) {
      const x = mp.x + mp.w * (i + .5) / G.c, ch = String.fromCharCode(65 + i);
      gl.push(`<text x="${f2(x)}" y="${f2(mp.y - b / 2 + gfs * .36)}">${ch}</text><text x="${f2(x)}" y="${f2(mp.y + mp.h + b / 2 + gfs * .36)}">${ch}</text>`);
    }
    for (let j = 0; j < G.r; j++) {
      const y = mp.y + mp.h * (j + .5) / G.r + gfs * .36;
      gl.push(`<text x="${f2(b / 2)}" y="${f2(y)}">${j + 1}</text><text x="${f2(W - b / 2)}" y="${f2(y)}">${j + 1}</text>`);
    }
    parts.push(`<g font-family="${FONT}" font-size="${f2(gfs)}" font-weight="700" text-anchor="middle" fill="#000">${gl.join('')}</g>`);
  }
  // footer
  parts.push(footer(L, C, route, usedGlyphs, numbered.length, areaD));
  $('sheet').setAttribute('viewBox', `0 0 ${f2(W)} ${f2(H)}`);
  $('sheet').innerHTML = parts.join('');
  $('defsinner').innerHTML = defsPatterns() + defs.join('');
  sizeSheet();

  // street index data
  const streets = [];
  for (const g of glist) {
    if (g.water) continue;
    const cells = new Set();
    for (const c of g.chains) for (const q of sampleAlong(c.P, 2)) if (inFrame(q[0], q[1], 0)) cells.add(cellOf(q[0], q[1]));
    if (!cells.size) continue;
    const nb = numbered.find(n => n.g === g);
    streets.push({ name: labelText(g.name), cells: sortCells([...cells]), num: nb ? nb.num : '' });
  }
  lastIndex = {
    title, streets: streets.sort((a, b) => a.name.localeCompare(b.name, 'vi')),
    pins: pinsOut.map(p => ({ n: p.i + 1, text: p.text, cell: cellOf(p.x, p.y) })),
    lms: lmOut.map(o => ({ g: o.q.g, text: o.text, cell: cellOf(o.q.x, o.q.y) })).sort((a, b) => a.text.localeCompare(b.text, 'vi')),
    numbered: numbered.map(n => ({ num: n.num, name: labelText(n.g.name), cell: cellOf(n.x, n.y) })),
    route: route ? route.metres : 0, grid: G, glyphs: [...usedGlyphs],
  };
  if (mode === 'lm') renderModePanel();
}
function sortCells(cs) {
  return cs.sort((a, b) => a.charCodeAt(0) - b.charCodeAt(0) || (+a.slice(1)) - (+b.slice(1)));
}
function defsPatterns() {
  return `<pattern id="hatch" patternUnits="userSpaceOnUse" width="1.6" height="1.6" patternTransform="rotate(45)"><rect width="1.6" height="1.6" fill="#fff"/><line x1="0" y1="0" x2="0" y2="1.6" stroke="#000" stroke-width=".2"/></pattern>` +
    `<pattern id="hatch2" patternUnits="userSpaceOnUse" width="1.1" height="1.1" patternTransform="rotate(45)"><rect width="1.1" height="1.1" fill="#fff"/><line x1="0" y1="0" x2="0" y2="1.1" stroke="#000" stroke-width=".22"/></pattern>` +
    `<pattern id="dots" patternUnits="userSpaceOnUse" width="1.5" height="1.5"><rect width="1.5" height="1.5" fill="#fff"/><circle cx=".75" cy=".75" r=".22" fill="#000"/></pattern>`;
}
function niceScaleBar(scale, maxMM) {
  const opts = [50, 100, 200, 250, 500, 1000, 2000, 2500, 5000];
  let best = opts[0];
  for (const m of opts) if (m * 1000 / scale <= maxMM) best = m;
  return { m: best, mm: best * 1000 / scale };
}
function footer(L, C, route, glyphs, nNum, areaD) {
  const lp = L.lp, y0 = L.H - L.foot, fs = 2.7 * lp, out = [];
  const yy = y0 + 2.2 * lp + fs; // first legend row baseline
  let x = 0;
  const T = (t, xx, y, extra) => `<text x="${f2(xx)}" y="${f2(y)}" font-family="${FONT}" font-size="${f2(fs)}" fill="#000"${extra || ''}>${esc(t)}</text>`;
  const item = (svg, text) => { out.push(svg(x, yy - fs * .35)); x += 8 * lp; out.push(T(text, x, yy)); x += textW(text, fs, 400) + 5 * lp; };
  if (S.wk.length) item((x0, y) => `<line x1="${f2(x0)}" y1="${f2(y)}" x2="${f2(x0 + 6 * lp)}" y2="${f2(y)}" stroke="${C.walk}" stroke-width="2.7"/><line x1="${f2(x0)}" y1="${f2(y)}" x2="${f2(x0 + 6 * lp)}" y2="${f2(y)}" stroke="#fff" stroke-width="1.1"/>`, 'Good for walking');
  if (route) {
    const km = route.metres / 1000, mins = Math.round(route.metres / 4000 * 60);
    item((x0, y) => S.bw ? `<line x1="${f2(x0)}" y1="${f2(y)}" x2="${f2(x0 + 6 * lp)}" y2="${f2(y)}" stroke="#000" stroke-width=".8" stroke-dasharray="2 1"/>` : `<line x1="${f2(x0)}" y1="${f2(y)}" x2="${f2(x0 + 6 * lp)}" y2="${f2(y)}" stroke="${C.route}" stroke-width="2.2" stroke-opacity="${C.routeOp}"/>`,
      'Route ' + (km < 1 ? Math.round(route.metres / 10) * 10 + ' m' : km.toFixed(1) + ' km') + ', about ' + mins + ' min walk');
  }
  if (areaD.park || areaD.grass || areaD.wood) item((x0, y) => `<rect x="${f2(x0)}" y="${f2(y - 1.6)}" width="${f2(6 * lp)}" height="3.2" fill="${C.park}" stroke="#000" stroke-width=".15"/>`, 'Park');
  if (areaD.water) item((x0, y) => `<rect x="${f2(x0)}" y="${f2(y - 1.6)}" width="${f2(6 * lp)}" height="3.2" fill="${C.water}" stroke="#000" stroke-width=".15"/>`, 'Water');
  if (nNum) item((x0, y) => `<rect x="${f2(x0 + 1)}" y="${f2(y - 1.5)}" width="4" height="3" rx=".5" fill="#fff" stroke="#000" stroke-width=".2"/><text x="${f2(x0 + 3)}" y="${f2(y + .8)}" font-family="${FONT}" font-size="2.2" font-weight="700" text-anchor="middle">7</text>`, 'Street name in the index');
  // landmark key on a second row
  const order = Object.keys(GLYPH_NAME).filter(g => glyphs.has(g));
  let x2 = 0; const y2 = yy + fs * 1.45;
  for (const g of order) {
    const r = 1.4 * lp, col = C.poi(g);
    out.push(`<circle cx="${f2(x2 + r)}" cy="${f2(y2 - fs * .35)}" r="${f2(r)}" fill="${col}"/><text x="${f2(x2 + r)}" y="${f2(y2 - fs * .35 + r * .45)}" font-family="${FONT}" font-size="${f2(r * 1.3)}" font-weight="700" text-anchor="middle" fill="#fff">${esc(g)}</text>`);
    x2 += 2 * r + 1; out.push(T(GLYPH_NAME[g], x2, y2)); x2 += textW(GLYPH_NAME[g], fs, 400) + 4 * lp;
  }
  // scale bar and north arrow, bottom right
  const sb = niceScaleBar(S.sc, 50 * lp), xr = L.W - 9 * lp;
  const sx = xr - sb.mm - 4 * lp, sy = yy - fs * .4;
  out.push(`<rect x="${f2(sx)}" y="${f2(sy - .6)}" width="${f2(sb.mm / 2)}" height="1.2" fill="#000"/><rect x="${f2(sx + sb.mm / 2)}" y="${f2(sy - .6)}" width="${f2(sb.mm / 2)}" height="1.2" fill="#fff" stroke="#000" stroke-width=".25"/>`);
  out.push(T('0', sx, sy - 1.4, ' text-anchor="middle"') + T(sb.m >= 1000 ? sb.m / 1000 + ' km' : sb.m + ' m', sx + sb.mm, sy - 1.4, ' text-anchor="middle"'));
  const ax = L.W - 3.5 * lp, ay = yy - fs * .6;
  out.push(`<path d="M${f2(ax)} ${f2(ay - 4 * lp)}L${f2(ax + 1.8 * lp)} ${f2(ay + 1.2 * lp)}L${f2(ax)} ${f2(ay)}L${f2(ax - 1.8 * lp)} ${f2(ay + 1.2 * lp)}Z" fill="#000"/>`);
  out.push(`<text x="${f2(ax)}" y="${f2(ay + 4.2 * lp)}" font-family="${FONT}" font-size="${f2(2.6 * lp)}" font-weight="700" text-anchor="middle">N</text>`);
  // date stamp
  const d = new Date(), months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const stamp = 'Made ' + d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear() + (dataDate ? ' · map data ' + dataDate : '') + ' · © OpenStreetMap contributors, OpenMapTiles · unisam.nz/printamap';
  out.push(`<text x="${f2(L.W)}" y="${f2(L.H - .4)}" font-family="${FONT}" font-size="1.7" text-anchor="end" fill="#555">${esc(stamp)}</text>`);
  return out.join('');
}

// ---------------------------------------------------------------- inset
let insetLoading = false;
function renderInset(box, C, F) {
  const groundW = F.hx * 2 * 5; // inset shows five map widths across
  const k = box.w / groundW;
  const zi = Math.max(8, Math.min(13, 14 - Math.ceil(Math.log2(groundW / (2.5 * EXT)))));
  const hx = box.w / 2 / k, hy = box.h / 2 / k;
  const keys = tilesFor(F.cx - hx, F.cy - hy, F.cx + hx, F.cy + hy, zi);
  const missing = keys.filter(kk => !tileCache.has(kk));
  if (missing.length) {
    if (!insetLoading) { insetLoading = true; loadTiles(keys).then(() => { insetLoading = false; render(); }).catch(() => { insetLoading = false; }); }
    return `<rect x="${f2(box.x)}" y="${f2(box.y)}" width="${f2(box.w)}" height="${f2(box.h)}" fill="#fff" stroke="#000" stroke-width=".4"/>`;
  }
  const T = (gx, gy) => [box.x + box.w / 2 + (gx - F.cx) * k, box.y + box.h / 2 + (gy - F.cy) * k];
  const o = [];
  o.push(`<rect x="${f2(box.x)}" y="${f2(box.y)}" width="${f2(box.w)}" height="${f2(box.h)}" fill="#fff"/>`);
  o.push(`<clipPath id="insclip"><rect x="${f2(box.x)}" y="${f2(box.y)}" width="${f2(box.w)}" height="${f2(box.h)}"/></clipPath><g clip-path="url(#insclip)">`);
  let wd = '', rd = { a: '', b: '' };
  const places = [];
  for (const kk of keys) {
    const t = tileCache.get(kk);
    for (const a of t.areas) if (a.kind === 'water') for (const r of a.rings) wd += pathD(r.map(q => T(q[0], q[1]))) + 'Z';
    for (const r of t.roads) {
      const c = roadClass(r.p); if (!c || RANK[c] > 4 || c === 'rail') continue;
      const lvl = RANK[c] <= 2 ? 'a' : 'b';
      for (const pc of r.pieces) rd[lvl] += pathD(pc.map(q => T(q[0], q[1])));
    }
    places.push(...t.places);
  }
  if (wd) o.push(`<path d="${wd}" fill="${C.water}" fill-rule="evenodd"/>`);
  if (rd.b) o.push(`<path d="${rd.b}" fill="none" stroke="#999" stroke-width=".3"/>`);
  if (rd.a) o.push(`<path d="${rd.a}" fill="none" stroke="#555" stroke-width=".55"/>`);
  // the main map's area
  const a = T(F.cx - F.hx, F.cy - F.hy), b2 = T(F.cx + F.hx, F.cy + F.hy);
  o.push(`<rect x="${f2(a[0])}" y="${f2(a[1])}" width="${f2(b2[0] - a[0])}" height="${f2(b2[1] - a[1])}" fill="${S.bw ? '#000' : C.route}" fill-opacity=".12" stroke="${S.bw ? '#000' : C.route}" stroke-width=".6"/>`);
  const occ = Occ(); occ.addBox(a[0], a[1], b2[0] - a[0], b2[1] - a[1]);
  const pr = { city: 0, town: 1, suburb: 2, quarter: 3, village: 3, neighbourhood: 4 };
  places.filter(p => p.p.class in pr).sort((p, q) => pr[p.p.class] - pr[q.p.class] || (p.p.rank || 99) - (q.p.rank || 99)).forEach(pl => {
    const [x, y] = T(pl.gx, pl.gy), t = nameOf(pl.p), fs = pl.p.class === 'city' ? 2.4 : 1.9, w = textW(t, fs, 600);
    if (x - w / 2 < box.x + 1 || x + w / 2 > box.x + box.w - 1 || y - fs < box.y + 1 || y > box.y + box.h - 1) return;
    if (occ.hitBox(x - w / 2, y - fs, w, fs * 1.1)) return;
    occ.addBox(x - w / 2, y - fs, w, fs * 1.1);
    o.push(`<text x="${f2(x)}" y="${f2(y)}" font-family="${FONT}" font-size="${fs}" font-weight="600" text-anchor="middle" fill="#333" stroke="#fff" stroke-width=".5" paint-order="stroke">${esc(t)}</text>`);
  });
  o.push(`</g><rect x="${f2(box.x)}" y="${f2(box.y)}" width="${f2(box.w)}" height="${f2(box.h)}" fill="none" stroke="#000" stroke-width=".4"/>`);
  return o.join('');
}

// ---------------------------------------------------------------- preview sizing and zoom
const PXMM = 96 / 25.4;
let zoom = 0; // 0 = fit
let calib = 1;
try { calib = +localStorage.getItem('printamap.calib') || 1; } catch (e) { }
function sizeSheet() {
  const L = layout(), box = $('preview');
  let pxPerMM;
  if (zoom === 'real') pxPerMM = PXMM * calib;
  else if (!zoom) pxPerMM = Math.min((box.clientWidth - 48) / L.W, (box.clientHeight - 48) / L.H);
  else pxPerMM = zoom;
  $('sheet').setAttribute('width', Math.round(L.W * pxPerMM));
  $('sheet').setAttribute('height', Math.round(L.H * pxPerMM));
  $('zreal').classList.toggle('on', zoom === 'real');
  curPx = pxPerMM;
}
let curPx = 2;
$('zin').onclick = () => { zoom = curPx * 1.4; sizeSheet(); };
$('zout').onclick = () => { zoom = curPx / 1.4; sizeSheet(); };
$('zfit').onclick = () => { zoom = 0; sizeSheet(); };
$('zreal').onclick = () => {
  let asked = false; try { asked = !!localStorage.getItem('printamap.calib'); } catch (e) { }
  if (!asked || zoom === 'real') { openCalib(); return; } // a second press re-checks the size
  zoom = 'real'; sizeSheet();
};
function openCalib() {
  $('calibr').value = calib;
  // resize the card itself (not a CSS transform), so it never covers the slider or buttons
  const upd = () => { const v = +$('calibr').value, c = $('calib').querySelector('.card'); c.style.width = (85.6 * v) + 'mm'; c.style.height = (53.98 * v) + 'mm'; };
  $('calibr').oninput = upd; upd();
  $('calib').classList.add('on');
}
$('calibok').onclick = () => {
  calib = +$('calibr').value;
  try { localStorage.setItem('printamap.calib', calib); } catch (e) { }
  $('calib').classList.remove('on'); zoom = 'real'; sizeSheet();
};
$('calibreset').onclick = () => { $('calibr').value = 1; $('calibr').oninput(); };
$('calibcancel').onclick = () => $('calib').classList.remove('on');
window.addEventListener('resize', () => { if (!zoom) sizeSheet(); });

// ---------------------------------------------------------------- picker (choose the area)
let lmap = null, frameRect = null;
function initPicker() {
  if (!window.L || lmap) return;
  lmap = window.L.map('picker', { zoomControl: true }).setView(S.c, 15);
  window.L.tileLayer('https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=' + CARTO_KEY, {
    maxZoom: 20, maxNativeZoom: 18, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors © <a href="https://carto.com/">CARTO</a>'
  }).addTo(lmap);
  frameRect = window.L.rectangle([[0, 0], [0, 0]], { color: '#1e2a4a', weight: 2, fillOpacity: .06, interactive: false }).addTo(lmap);
  lmap.on('move', () => { const c = lmap.getCenter(); S.c = [r5(c.lat), r5(c.lng)]; drawFrame(); });
  lmap.on('moveend', () => { save(); if ($('picker').style.display !== 'none') setView('area'); });
  drawFrame(true);
}
function drawFrame(fit) {
  const F = frame();
  if (frameRect) frameRect.setBounds([[gLat(F.cy + F.hy), gLon(F.cx - F.hx)], [gLat(F.cy - F.hy), gLon(F.cx + F.hx)]]);
  const wm = F.hx * 2 * mPerUnit(S.c[0]), hm = F.hy * 2 * mPerUnit(S.c[0]);
  $('coverage').textContent = 'The map covers about ' + (wm / 1000).toFixed(1) + ' × ' + (hm / 1000).toFixed(1) + ' km. Move the picker map to put the area inside the box.';
  if (fit && lmap && frameRect) {
    const fb = frameRect.getBounds(), vb = lmap.getBounds();
    if (!vb.contains(fb)) lmap.fitBounds(fb.pad(.15), { animate: false });
  }
}
$('search').addEventListener('keydown', async e => {
  if (e.key !== 'Enter' || !lmap) return;
  const q = e.target.value.trim(); if (!q) return;
  setStatus('Searching…');
  try {
    const res = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(q));
    const r = await res.json();
    if (!r.length) { setStatus('Nothing found for that.', true); return; }
    lmap.setView([+r[0].lat, +r[0].lon], 15); setStatus('');
  } catch (err) { setStatus('Search failed: ' + err.message, true); }
});

// Two views: choosing the area (picker) and editing the map (preview). The tabs at the top of the
// work area and the buttons in section 1 switch between them. Going back to the map without moving
// the area reuses the loaded data; a moved area (or new paper or scale) reloads it.
const areaSig = () => JSON.stringify([S.c, S.sc, S.pp, S.or, S.lp, S.gr]);
let preparedSig = '';
function setView(v) {
  const map = v === 'map';
  $('picker').style.display = map ? 'none' : '';
  $('preview').classList.toggle('on', map); $('zoombar').classList.toggle('on', map);
  $('tabarea').classList.toggle('on', !map); $('tabmap').classList.toggle('on', map);
  $('tabmap').disabled = !S.made;
  $('make').style.display = map ? 'none' : '';
  $('make').textContent = S.made ? (P && preparedSig === areaSig() ? 'Back to the map' : 'Update the map') : 'Make this map';
  $('area').style.display = map ? '' : 'none';
  $('searchrow').style.display = map ? 'none' : '';
  ['looksec', 'toolsec', 'printsec'].forEach(id => $(id).style.opacity = map ? 1 : .5);
}
function showPicker() {
  setMode('');
  setView('area');
  initPicker(); if (lmap) { lmap.invalidateSize(); lmap.setView(S.c, lmap.getZoom()); }
  drawFrame(true);
}
async function make() {
  if (P && preparedSig === areaSig()) { setView('map'); render(); setStatus(''); return; }
  setStatus('Loading map data…');
  $('make').disabled = true;
  try {
    await Promise.all(['500', '600', '700'].map(w => document.fonts.load(w + ' 12px "Be Vietnam Pro"'))).catch(() => { });
    await prepare(t => setStatus(t));
    preparedSig = areaSig();
    S.made = 1; saveNow();
    setView('map');
    render(); setStatus(afterMsg); afterMsg = '';
  } catch (err) { console.error(err); setStatus(err.message, true); }
  $('make').disabled = false;
}
$('make').onclick = make;
$('area').onclick = showPicker;
$('tabarea').onclick = showPicker;
$('tabmap').onclick = () => { if (S.made) make(); };
function setStatus(t, bad) { $('status').textContent = t; $('status').classList.toggle('bad', !!bad); }

// ---------------------------------------------------------------- controls
function bindControls() {
  const set = (id, key, conv, after) => {
    const el = $(id);
    bound.push([el, key]);
    el.addEventListener(el.type === 'text' ? 'input' : 'change', () => {
      S[key] = el.type === 'checkbox' ? (el.checked ? 1 : 0) : conv ? conv(el.value) : el.value;
      save(); after ? after() : rerender();
    });
  };
  const areaChanged = () => { drawFrame(true); if ($('preview').classList.contains('on')) { P = null; refreshArea(); } else setView('area'); };
  set('title', 't', null, () => { rerender(); renderMyMaps(); });
  for (const [id, key, conv] of [['paper', 'pp', null], ['orient', 'or', null], ['scale', 'sc', Number]]) {
    $(id).addEventListener('change', () => {
      const v = conv ? conv($(id).value) : $(id).value;
      if (v === S[key]) return;
      const forked = forkFor(key, v);
      save(); areaChanged();
      if (forked) renderMyMaps();
    });
  }
  set('bw', 'bw', Number); set('lp', 'lp', null, areaChanged); set('ln', 'ln'); set('ab', 'ab');
  set('gr', 'gr', null, areaChanged); set('grc', 'grc', Number); set('grr', 'grr', Number);
  set('ins', 'ins'); set('ic', 'ic');
  $('gr').addEventListener('change', showRows); $('ins').addEventListener('change', showRows);
  $('newmap').onclick = newMap;
  syncControls();
}
const bound = [];
function showRows() { $('grrow').style.display = S.gr ? '' : 'none'; $('icrow').style.display = S.ins ? '' : 'none'; }
// Scale choices: every 1,000 from 1:2,000 to 1:20,000, plus the map's own scale if it is in between
// (older maps were made at 1:7,500 or 1:12,500).
function scaleOptions() {
  const list = []; for (let v = 2000; v <= 20000; v += 1000) list.push(v);
  if (!list.includes(+S.sc)) list.push(+S.sc);
  list.sort((a, b) => a - b);
  $('scale').innerHTML = list.map(v => `<option value="${v}">1:${v.toLocaleString('en')}${v === 2000 ? ' (very close)' : v === 20000 ? ' (wide)' : ''}</option>`).join('');
}
function syncControls() {
  scaleOptions();
  for (const [el, key] of bound) { if (el.type === 'checkbox') el.checked = !!S[key]; else el.value = S[key]; }
  $('paper').value = S.pp; $('orient').value = S.or; $('scale').value = S.sc;
  showRows();
}
let rrTimer = null;
function rerender() { clearTimeout(rrTimer); rrTimer = setTimeout(() => { if (P) render(); }, 60); }
async function refreshArea() {
  // the paper, scale or margins changed: reload for the new frame if the preview is showing
  if ($('preview').classList.contains('on')) {
    try { await prepare(t => setStatus(t)); preparedSig = areaSig(); render(); setStatus(afterMsg); afterMsg = ''; } catch (err) { setStatus(err.message, true); }
  }
}

// ---------------------------------------------------------------- modes and clicks on the sheet
let mode = '';
const HINTS = {
  walk: 'Tap a road to mark it good for walking. Tap again to unmark.',
  pins: 'Tap the map to add a pin. Drag a pin to move it.',
  route: 'Tap the map to add route points in order.',
  lm: 'Tap a landmark circle: keep it, hide it, or back to automatic.',
  labels: 'Drag a label to move it. Tap it to rename or hide it.',
};
document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => setMode(mode === b.dataset.mode ? '' : b.dataset.mode));
function setMode(m) {
  mode = m;
  document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === m && m !== ''));
  $('hint').textContent = HINTS[m] || ''; $('hint').classList.toggle('on', !!HINTS[m] && $('preview').classList.contains('on'));
  renderModePanel(); if (P) render();
}
function mapPoint(ev) {
  const svg = $('sheet'), pt = svg.createSVGPoint();
  pt.x = ev.clientX; pt.y = ev.clientY;
  const q = pt.matrixTransform(svg.getScreenCTM().inverse()), mp = layout().map;
  return [q.x - mp.x, q.y - mp.y];
}
let drag = null;
$('sheet').addEventListener('pointerdown', ev => {
  if (!P || !mode) return;
  const [x, y] = mapPoint(ev);
  if (mode === 'labels') {
    const g = ev.target.closest('.lab'); if (!g) return;
    const key = g.dataset.key, e = S.lab[key] || [0, 0, 0];
    drag = { kind: 'lab', key, g, x0: x, y0: y, dx: e[0], dy: e[1], moved: false };
  } else if (mode === 'pins') {
    const g = ev.target.closest('.pin');
    if (g) drag = { kind: 'pin', i: +g.dataset.pin, x0: x, y0: y, moved: false };
  }
  if (drag) { $('sheet').setPointerCapture(ev.pointerId); ev.preventDefault(); }
});
$('sheet').addEventListener('pointermove', ev => {
  if (!drag) return;
  const [x, y] = mapPoint(ev), dx = x - drag.x0, dy = y - drag.y0;
  if (Math.hypot(dx, dy) > .6) drag.moved = true;
  if (!drag.moved) return;
  if (drag.kind === 'lab') drag.g.setAttribute('transform', `translate(${f2(drag.dx + dx)} ${f2(drag.dy + dy)})`);
  else { const g = $('sheet').querySelector(`.pin[data-pin="${drag.i}"]`); if (g) g.setAttribute('transform', `translate(${f2(dx)} ${f2(dy)})`); }
});
$('sheet').addEventListener('pointerup', ev => {
  const [x, y] = mapPoint(ev);
  if (drag) {
    const d = drag; drag = null;
    if (d.moved) {
      const dx = x - d.x0, dy = y - d.y0;
      if (d.kind === 'lab') { const e = S.lab[d.key] || [0, 0, 0]; S.lab[d.key] = [r2(d.dx + dx), r2(d.dy + dy), e[2] || 0]; }
      else { const [px, py] = llMM(S.pins[d.i][0], S.pins[d.i][1]); const ll = fromMM(px + dx, py + dy); S.pins[d.i][0] = r5(ll[0]); S.pins[d.i][1] = r5(ll[1]); }
      save(); render(); renderModePanel(); return;
    }
    if (d.kind === 'lab') { editLabel(d.key); return; }
    if (d.kind === 'pin') { selPin = d.i; renderModePanel(); return; }
  }
  if (!P || !mode) return;
  const mp = layout().map;
  if (x < 0 || y < 0 || x > mp.w || y > mp.h) return;
  if (mode === 'walk') toggleWalk(x, y);
  else if (mode === 'pins') { const ll = fromMM(x, y); S.pins.push([r5(ll[0]), r5(ll[1]), 'Pin ' + (S.pins.length + 1)]); selPin = S.pins.length - 1; save(); render(); renderModePanel(true); }
  else if (mode === 'route') { const ll = fromMM(x, y); S.rt.push([r5(ll[0]), r5(ll[1])]); save(); render(); renderModePanel(); }
  else if (mode === 'lm') clickLandmark(x, y);
});
const r2 = v => Math.round(v * 100) / 100;

function nearestRoad(x, y, maxD) {
  let best = -1, bd = maxD;
  M.roadMM.forEach((r, i) => {
    if (!r || r.cls === 'rail') return;
    for (const pc of r.pts) { const d = distPoly(x, y, pc); if (d < bd) { bd = d; best = i; } }
  });
  return best;
}
function toggleWalk(x, y) {
  const ri = nearestRoad(x, y, 2.5); if (ri < 0) return;
  const walk = walkSet(), on = !walk.has(ri);
  let targets = [ri];
  if (S.wkAll) {
    // every road piece lying along the nearest named street
    let bestG = null, bd = 3;
    for (const n of P.nameParts) for (const pc of n.pieces) { const d = distPoly(x, y, pc.map(q => toMM(q[0], q[1]))); if (d < bd) { bd = d; bestG = nameOf(n.p); } }
    if (bestG) {
      const lines = P.nameParts.filter(n => nameOf(n.p) === bestG).flatMap(n => n.pieces.map(pc => pc.map(q => toMM(q[0], q[1]))));
      targets = [];
      M.roadMM.forEach((r, i) => { if (!r) return; for (const pc of r.pts) { const m = pieceMid(pc); if (lines.some(l => distPoly(m[0], m[1], l) < 1)) { targets.push(i); break; } } });
      if (!targets.includes(ri)) targets.push(ri);
    }
  }
  for (const t of targets) {
    const r = M.roadMM[t];
    if (on) { for (const pc of r.pts) { const m = pieceMid(pc), ll = fromMM(m[0], m[1]); S.wk.push([r5(ll[0]), r5(ll[1])]); } }
    else S.wk = S.wk.filter(([la, lo]) => { const [px, py] = llMM(la, lo); return !r.pts.some(pc => distPoly(px, py, pc) <= .6); });
  }
  save(); render(); renderModePanel();
}
function clickLandmark(x, y) {
  let best = null, bd = 3;
  for (const q of P.cand || []) { const d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = q; } }
  if (!best) return;
  const k = new Set(S.lm.k), h = new Set(S.lm.h);
  if (k.has(best.id)) { k.delete(best.id); h.add(best.id); }
  else if (h.has(best.id)) h.delete(best.id);
  else k.add(best.id);
  S.lm.k = [...k]; S.lm.h = [...h];
  save(); render();
}
function editLabel(key) {
  editKey = key; renderModePanel();
}
let editKey = null, selPin = null;

// mode panel (sidebar)
function renderModePanel(focusPin) {
  const el = $('modepanel');
  if (mode === 'walk') {
    el.innerHTML = `<label class="c"><input type="checkbox" id="wkall"${S.wkAll ? ' checked' : ''}> A tap marks the whole street</label><p class="note">${S.wk.length ? 'Marked roads print bold.' : 'Nothing marked yet.'}</p><div class="row"><button class="btn" id="wkclear">Clear all</button></div>`;
    $('wkall').onchange = e => { S.wkAll = e.target.checked ? 1 : 0; save(); };
    $('wkclear').onclick = () => { S.wk = []; save(); render(); renderModePanel(); };
  } else if (mode === 'pins') {
    el.innerHTML = S.pins.length ? S.pins.map((p, i) => `<div class="item"><span class="glyph" style="background:#b3261e">${i + 1}</span><input type="text" data-pin="${i}" value="${esc(p[2])}"><button class="x" data-del="${i}" title="Remove">×</button></div>`).join('') : '<p class="note">Tap the map to add a pin, then type its name here (for example Home, Doctor).</p>';
    el.querySelectorAll('input[data-pin]').forEach(inp => inp.oninput = () => { S.pins[+inp.dataset.pin][2] = inp.value; save(); rerender(); });
    el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { S.pins.splice(+b.dataset.del, 1); for (const k of Object.keys(S.lab)) if (k.startsWith('pin:')) delete S.lab[k]; save(); render(); renderModePanel(); });
    if (focusPin && selPin != null) { const inp = el.querySelector(`input[data-pin="${selPin}"]`); if (inp) { inp.focus(); inp.select(); } }
  } else if (mode === 'route') {
    const len = lastIndex && lastIndex.route;
    el.innerHTML = `<p class="note">${S.rt.length} route point${S.rt.length === 1 ? '' : 's'}${len ? ', ' + (len / 1000).toFixed(2) + ' km' : ''}. ${S.wk.length ? 'The route prefers roads marked walkable.' : ''}</p><div class="row"><button class="btn" id="rtundo">Undo last point</button><button class="btn" id="rtclear">Clear route</button></div>`;
    $('rtundo').onclick = () => { S.rt.pop(); save(); render(); renderModePanel(); };
    $('rtclear').onclick = () => { S.rt = []; save(); render(); renderModePanel(); };
  } else if (mode === 'lm') {
    const cand = (P && P.cand) || [];
    const k = new Set(S.lm.k), h = new Set(S.lm.h);
    const prev = $('lmfilter') ? $('lmfilter').value : '';
    el.innerHTML = `<label class="f">Choose <select id="lmm"><option value="auto">Automatic, plus kept</option><option value="manual">Only kept ones</option></select></label>
      <label class="f">How many automatic <input type="number" id="lmn" min="0" max="80" value="${S.lm.n}"></label>
      <input type="text" class="wide" id="lmfilter" placeholder="Filter landmarks" value="${esc(prev)}">
      <div id="lmlist"></div>`;
    $('lmm').value = S.lm.m;
    $('lmm').onchange = e => { S.lm.m = e.target.value; save(); render(); };
    $('lmn').onchange = e => { S.lm.n = Math.max(0, Math.min(80, +e.target.value | 0)); save(); render(); };
    const list = () => {
      const f = $('lmfilter').value.toLowerCase();
      const rows = cand.filter(q => !f || q.name.toLowerCase().includes(f)).sort((a, b) => a.g.localeCompare(b.g) || a.name.localeCompare(b.name, 'vi')).slice(0, 300);
      $('lmlist').innerHTML = rows.map(q => `<div class="item"><span class="glyph" style="background:${GLYPH_COL[q.g]}">${esc(q.g)}</span><span class="nm" title="${esc(q.name)}">${esc(q.name)}</span><select data-id="${esc(q.id)}"><option value="">Auto</option><option value="k"${k.has(q.id) ? ' selected' : ''}>Keep</option><option value="h"${h.has(q.id) ? ' selected' : ''}>Hide</option></select></div>`).join('') || '<p class="note">No named places in this area.</p>';
      $('lmlist').querySelectorAll('select').forEach(s => s.onchange = () => {
        const id = s.dataset.id; S.lm.k = S.lm.k.filter(x => x !== id); S.lm.h = S.lm.h.filter(x => x !== id);
        if (s.value === 'k') S.lm.k.push(id); if (s.value === 'h') S.lm.h.push(id);
        save(); render();
      });
    };
    $('lmfilter').oninput = list; list();
  } else if (mode === 'labels') {
    if (!editKey) { el.innerHTML = '<p class="note">Tap a label on the map to rename or hide it. Drag to move it.</p><div class="row"><button class="btn" id="labreset">Reset all label positions</button></div>'; $('labreset').onclick = () => { S.lab = {}; save(); render(); }; return; }
    const g = $('sheet').querySelector(`.lab[data-key="${CSS.escape(editKey)}"]`);
    const name = g && g.dataset.name, poi = g && g.dataset.poi, pin = g && g.dataset.pin;
    const e = S.lab[editKey] || [0, 0, 0];
    let renameKey = null, cur = '';
    if (name) { renameKey = name; cur = labelText(name); }
    else if (poi) { renameKey = 'poi:' + poi; const q = (P.cand || []).find(c => c.id === poi); cur = S.ren[renameKey] != null ? S.ren[renameKey] : q ? q.name : ''; }
    el.innerHTML = (pin != null ? `<p class="note">Pin labels are renamed in Pins.</p>` : `<label class="f" style="display:block">Text<br><input type="text" class="wide" id="labtext" value="${esc(cur)}"></label>${name ? `<p class="note">Changes every label of “${esc(name)}”.</p>` : ''}`) +
      `<label class="c"><input type="checkbox" id="labhide"${e[2] ? ' checked' : ''}> Hide this label</label><div class="row"><button class="btn" id="labpos">Put it back</button>${renameKey ? '<button class="btn" id="labname">Original name</button>' : ''}<button class="btn" id="labdone">Done</button></div>`;
    if ($('labtext')) $('labtext').oninput = ev => { S.ren[renameKey] = ev.target.value; save(); rerender(); };
    $('labhide').onchange = ev => { const x = S.lab[editKey] || [0, 0, 0]; S.lab[editKey] = [x[0], x[1], ev.target.checked ? 1 : 0]; save(); render(); };
    $('labpos').onclick = () => { const x = S.lab[editKey]; if (x) { if (x[2]) S.lab[editKey] = [0, 0, 1]; else delete S.lab[editKey]; } save(); render(); };
    if ($('labname')) $('labname').onclick = () => { delete S.ren[renameKey]; save(); render(); renderModePanel(); };
    $('labdone').onclick = () => { editKey = null; renderModePanel(); };
  } else el.innerHTML = '';
}

// ---------------------------------------------------------------- printing
function cleanClone() {
  const g = document.createElementNS(SVGNS, 'g');
  g.innerHTML = $('sheet').innerHTML;
  g.querySelectorAll('.noprint').forEach(n => n.remove());
  g.querySelectorAll('[opacity=".25"]').forEach(n => n.remove()); // hidden labels shown faintly in label mode
  return g;
}
function printMap() {
  if (!P) return;
  const L = layout(), root = $('printroot');
  root.innerHTML = '';
  const g = cleanClone();
  L.tiles.forEach((t, i) => {
    const page = document.createElement('div'); page.className = 'page';
    page.style.width = t.w + 'mm'; page.style.height = (t.h - .3) + 'mm';
    const svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', `${t.x} ${t.y} ${t.w} ${t.h}`);
    svg.setAttribute('width', t.w + 'mm'); svg.setAttribute('height', t.h + 'mm');
    const c = g.cloneNode(true);
    // ids must be unique per page: clip paths are re-made with a suffix
    c.querySelectorAll('[id]').forEach(n => { const old = n.id; n.id = old + '_' + i; c.querySelectorAll(`[clip-path="url(#${old})"]`).forEach(m => m.setAttribute('clip-path', `url(#${old}_${i})`)); });
    svg.appendChild(c);
    if (L.tiles.length > 1) {
      const o = [];
      if (t.cut === 'v') o.push(`<line x1="${t.at}" y1="0" x2="${t.at}" y2="${t.h}" stroke="#000" stroke-width=".3" stroke-dasharray="3 2"/><text x="${t.at - 1}" y="3" font-size="2.2" font-family="${FONT}" text-anchor="end">Sheet 1: trim on the dashed line ✂</text>`);
      if (t.cut === 'h') o.push(`<line x1="0" y1="${t.at}" x2="${t.w}" y2="${t.at}" stroke="#000" stroke-width=".3" stroke-dasharray="3 2"/><text x="2" y="${t.at - 1}" font-size="2.2" font-family="${FONT}">Sheet 1: trim on the dashed line ✂</text>`);
      if (i === 1) o.push(`<text x="${t.x + 2}" y="${t.y + 3}" font-size="2.2" font-family="${FONT}">Sheet 2: lay sheet 1 over this edge</text>`);
      const og = document.createElementNS(SVGNS, 'g'); og.innerHTML = o.join(''); svg.appendChild(og);
    }
    page.appendChild(svg); root.appendChild(page);
  });
  const [pw, ph] = [L.pw, L.ph];
  $('pagestyle').textContent = `@media print{@page{size:${pw}mm ${ph}mm;margin:${MARGIN}mm}}`;
  document.body.className = 'pmap';
  setTimeout(() => window.print(), 50);
}
function printIndex() {
  if (!lastIndex) return;
  const I = lastIndex, lpCls = S.lp ? ' lp' : '';
  const e = (n, g) => `<div class="e"><span class="n">${n}</span><span class="g">${g}</span></div>`;
  let h = `<div class="ix${lpCls}"><h1>${esc(I.title)}: street index</h1><div class="meta">${I.grid.on ? 'Columns A to ' + String.fromCharCode(64 + I.grid.c) + ' across the top, rows 1 to ' + I.grid.r + ' down the side. ' : ''}Numbers in boxes mark streets whose names did not fit on the map.</div>`;
  if (I.pins.length) h += `<h2>Places</h2><div class="cols">${I.pins.map(p => e(`<span class="num">${p.n}</span>${esc(p.text)}`, I.grid.on ? p.cell : '')).join('')}</div>`;
  if (I.numbered.length) h += `<h2>Numbered streets</h2><div class="cols">${I.numbered.map(n => e(`<span class="num">${n.num}</span>${esc(n.name)}`, I.grid.on ? n.cell : '')).join('')}</div>`;
  h += `<h2>Streets</h2><div class="cols">${I.streets.map(s => e(esc(s.name) + (s.num ? ` <b>(${s.num})</b>` : ''), I.grid.on ? s.cells.join(', ') : '')).join('')}</div>`;
  if (I.lms.length) h += `<h2>Landmarks</h2><div class="cols">${I.lms.map(l => e(`<span class="num">${esc(l.g)}</span>${esc(l.text)}`, I.grid.on ? l.cell : '')).join('')}</div>`;
  h += '</div>';
  $('indexroot').innerHTML = h;
  $('pagestyle').textContent = '@media print{@page{size:210mm 297mm;margin:12mm}}';
  document.body.className = 'pindex';
  setTimeout(() => window.print(), 50);
}
window.addEventListener('afterprint', () => { document.body.className = ''; $('printroot').innerHTML = ''; });
$('printmap').onclick = printMap;
$('printindex').onclick = printIndex;
$('copylink').onclick = async () => {
  save(); await new Promise(r => setTimeout(r, 300));
  try { await navigator.clipboard.writeText(location.href); setStatus('Link copied.'); } catch (e) { setStatus('Copy the address bar to save this map.'); }
};

// ---------------------------------------------------------------- start
loadState();
if (S.made && !S.id) S.id = newId();
bindControls();
renderMyMaps();
if (S.made) make(); else showPicker();
if (S.made) initPicker();
window.__pam = { get S() { return S; }, render, get P() { return P; }, layout, make, setMode, toggleWalk, fromMM, toMM, roadClass };
