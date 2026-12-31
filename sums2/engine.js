// Made by sums2/build.js from ../sums. Do not edit: change /sums or sums2/src, then run it again.
'use strict';
const $ = s => document.querySelector(s);
const SIGN = { '+': '+', '-': '−', '*': '×', '/': '÷' };
const OP_ORDER = ['+', '-', '*', '/'];
const ONE_TO_NINE = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const ALL_DIGITS = [0, ...ONE_TO_NINE];
// NZ school years 0–8 (Sam: ask the year, never the age). `year` is hers (saved on
// the player, up one every 1 January); `view` is the year page home is showing
// (‹ › or swipe). Activities list ages [5] / [8] / [5, 8], meaning the younger
// tile set (Years 0–2, read aloud) and the older set (Year 3 up).
const YEARS = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const group = () => year <= 2 ? 5 : 8;
const reads = () => year <= 2;                   // cards and screens read aloud
const yearsOf = a => { const o = (ACTS[a].options || []).find(o => o.key === 'yr'); return o ? o.values.map(v => Array.isArray(v) ? v[0] : v) : []; };
const maxYear = a => Math.max(0, ...yearsOf(a));
// the nearest year an activity has to w; a tie goes to the lower year (Years 1 and 4 only: 2 → 1, 3 → 4)
const nearestOf = (ys, w) => ys.reduce((b, y) => Math.abs(y - w) < Math.abs(b - w) || (Math.abs(y - w) === Math.abs(b - w) && y < b) ? y : b);
const suggestedYear = a => nearestOf(yearsOf(a), view);
// year pages: every year some activity has. An activity with its own `pages` list is
// on exactly those (Number bonds: Years 0 to 3, How many?: 0 to 2); one with a
// Year row is on exactly its own years; one without is on the pages of its tile set
// (younger: Years 1–2, older: 3 up), and the original Sums is on every one of those.
// Year 0 (the first six months of school) shows only what is made for it.
const pageYears = () => [...new Set(Object.keys(ACTS).flatMap(yearsOf))].sort((x, y) => x - y);
const onPage = (a, v) => ACTS[a].pages ? ACTS[a].pages.includes(v) : maxYear(a) ? yearsOf(a).includes(v) : v > 0 && ACTS[a].ages.includes(v <= 2 ? 5 : 8);
// 1 January: everyone goes up a year (Sam). `yy` is the calendar year her year is for.
function rollYears(list, now = new Date()) {
  const cy = now.getFullYear();
  let changed = false;
  for (const p of list) {
    // names from before years were ages: 5 → Year 1, 8 → Year 4
    if (p.year == null && p.age) { p.year = Math.min(8, Math.max(0, p.age - 4)); p.yy = cy; delete p.age; changed = true; }
    if (p.year != null && p.yy < cy) { p.year = Math.min(13, p.year + cy - p.yy); p.yy = cy; changed = true; }
  }
  return changed;
}
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
};
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const rnd = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const pickOne = arr => arr[rnd(0, arr.length - 1)];
const range = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

// read aloud (the 5-year-old can't read yet)
function say(text) {
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = 0.9; speechSynthesis.speak(u); } catch (e) {}
}

// ---------- numbers ----------
// A "line" is one of the two numbers: { d: digits, p: picked digits }.
// d = 1 means a single digit chosen from p (the keypad); d = 2..4 means any
// number with that many digits.
const lineOf = (d, p) => typeof d === 'object' ? d : { d, p: p || ALL_DIGITS };
const num = L => L.d === 1 ? pickOne(L.p) : rnd(10 ** (L.d - 1), 10 ** L.d - 1);
// For ÷ the second number is the divisor and the answer comes from the first
// number's choices (keypad), or the first number sets the dividend's digits.
function makeQ(op, A, B) {
  A = lineOf(A); B = lineOf(B);
  let a, b;
  if (op === '+') { a = num(A); b = num(B); return { a, b, op, ans: a + b }; }
  if (op === '*') { a = num(A); b = num(B); return { a, b, op, ans: a * b }; }
  if (op === '-') {
    for (let t = 0; t < 20; t++) { a = num(A); b = num(B); if (a >= b) break; }
    if (b > a) [a, b] = [b, a];
    return { a, b, op, ans: a - b };
  }
  if (B.d === 1) { const nz = B.p.filter(x => x > 0); if (!nz.length) return null; b = pickOne(nz); }
  else b = rnd(10 ** (B.d - 1), 10 ** B.d - 1);
  if (A.d === 1) { const q = num(A); return { a: b * q, b, op, ans: q }; }
  const alo = 10 ** (A.d - 1), ahi = 10 ** A.d - 1;
  let qlo = Math.max(2, Math.ceil(alo / b)), qhi = Math.floor(ahi / b);
  if (qlo > qhi) { qlo = Math.min(qlo, 9); qhi = Math.max(qlo, Math.min(qhi, 9)); if (qhi < qlo) qhi = qlo; }
  const q = rnd(qlo, qhi);
  return { a: b * q, b, op, ans: q };
}
const cfgA = c => lineOf(c.a, c.pa), cfgB = c => lineOf(c.b, c.pb);
// signs that can actually make a question (÷ needs a non-zero divisor)
const usableOps = c => c.ops.filter(op => op !== '/' || cfgB(c).d > 1 || cfgB(c).p.some(x => x > 0));

function digitsLabel(ds) { // [0,1,2,3,5,7] -> "0–3, 5, 7"
  const out = [];
  for (let i = 0; i < ds.length; i++) {
    let j = i; while (j + 1 < ds.length && ds[j + 1] === ds[j] + 1) j++;
    out.push(j - i >= 2 ? `${ds[i]}–${ds[j]}` : j > i ? `${ds[i]}, ${ds[j]}` : `${ds[i]}`);
    i = j;
  }
  return out.join(', ');
}
// sums key: signs | first | second | count, where a keypad line is "1:" + its digits
function kpKey(c) {
  const part = L => L.d === 1 ? '1:' + [...L.p].sort((x, y) => x - y).join('') : String(L.d);
  return OP_ORDER.filter(o => c.ops.includes(o)).join('') + '|' + part(cfgA(c)) + '|' + part(cfgB(c)) + '|' + c.n;
}
function kpLabel(k) {
  const [ops, a, b, n] = k.split('|');
  const part = p => p.includes(':') ? digitsLabel([...p.split(':')[1]].map(Number)) : p === '1' ? '1-digit' : `${p}-digit`;
  return `${[...ops].map(o => SIGN[o]).join(' ')} · ${part(a)} and ${part(b)} · ${n} questions`;
}

// ---------- activities ----------
// Each activity: which ages see it, its starting settings, how to make a
// question, the setup it uses, what to say aloud, and its tile picture.
const frameSvg = (dots, empty) => `<svg viewBox="-1 -1 52 22">${frameInner(dots, empty)}</svg>`;
const frameInner = (dots, empty) => {
  let s = `<rect x="0" y="0" width="50" height="20" fill="none" stroke="currentColor" stroke-width="1"/>`;
  for (let i = 1; i < 5; i++) s += `<line x1="${i * 10}" y1="0" x2="${i * 10}" y2="20" stroke="currentColor" stroke-width=".7"/>`;
  s += `<line x1="0" y1="10" x2="50" y2="10" stroke="currentColor" stroke-width=".7"/>`;
  for (let i = 0; i < 10; i++) {
    const x = (i % 5) * 10 + 5, y = Math.floor(i / 5) * 10 + 5;
    if (i < dots) s += `<circle cx="${x}" cy="${y}" r="3.5" fill="currentColor"/>`;
    else if (empty) s += `<circle cx="${x}" cy="${y}" r="3.3" fill="none" stroke="currentColor" stroke-width=".6" stroke-dasharray="1.4 1.1"/>`;
  }
  return s;
};
// How many?, Groups: two dice patterns side by side, each its own block colour
const PIPS = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]] };
const clustersSvg = (parts, cols) => {
  // each part on its own die (a thin rounded square), so the two parts never run together
  let s = '';
  parts.forEach((n, j) => {
    const x0 = j * 40;
    s += `<rect x="${x0}" y="0" width="30" height="30" rx="5" fill="none" stroke="#111" stroke-width=".8"/>`;
    PIPS[n].forEach(([cx, cy]) => { s += `<circle cx="${x0 + 6.5 + cx * 8.5}" cy="${6.5 + cy * 8.5}" r="3.5" fill="${BLOCK[cols[j]]}" stroke="#111" stroke-width=".6"/>`; });
  });
  return `<svg viewBox="-1 -1 72 32" style="width:5.6em;height:2.5em">${s}</svg>`;
};
// How many?, first six months of school (G1): one dice pattern or one hand (1 to 5,
// to see without counting), and 3 to 10 things scattered about to count one by one.
const dieSvg = n => `<svg ${emBox([-1, -1, 32, 32], 0.085)}><rect x="0" y="0" width="30" height="30" rx="5" fill="#fff" stroke="${INK}" stroke-width="1"/>${
  PIPS[n].map(([x, y]) => `<circle cx="${6.5 + x * 8.5}" cy="${6.5 + y * 8.5}" r="3.3" fill="${INK}"/>`).join('')}</svg>`;
// a left hand seen from the palm, thumb on the left: 1 is the pointing finger, then the next ones along, 5 adds the thumb.
// Fingers that are down are short knuckles. Every part is drawn thick in ink, then a little thinner in white, so they join up.
const HAND = { up: [[[13, 25], [11, 7]], [[20, 24], [20, 3]], [[27, 25], [29, 6]], [[33, 28], [37, 13]]], down: [[[13, 25], [13, 23]], [[20, 24], [20, 22]], [[27, 25], [27, 23]], [[33, 28], [33, 26]]] };
function handSvg(n) {
  const line = ([[a, b], [c, d]], cls) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}"${cls ? ` class="${cls}"` : ''}/>`;
  const parts = [0, 1, 2, 3].map(i => i < Math.min(n, 4) ? line(HAND.up[i], 'up') : line(HAND.down[i])).join('') + (n === 5 ? line([[13, 37], [2, 26]], 'up') : '');
  const palm = '<rect x="12.5" y="26" width="21" height="17" rx="5"/>';
  return `<svg ${emBox([-4, -2, 48, 51], 0.056)} stroke-linecap="round" stroke-linejoin="round"><g stroke="${INK}" fill="${INK}" stroke-width="7.6">${parts}${palm}</g><g class="skin" stroke="#fff" fill="#fff" stroke-width="5.6">${parts}${palm}</g>${
    n < 5 ? `<path d="M10.5 36Q17 31 23 35" fill="none" stroke="${INK}" stroke-width="1"/>` : ''}</svg>`; // the thumb folded over the palm
}
const COUNT_THINGS = {
  stars: '<polygon points="0,-5 1.5,-1.7 5,-1.4 2.3,1 3.2,4.6 0,2.7 -3.2,4.6 -2.3,1 -5,-1.4 -1.5,-1.7" fill="#f2c230"/>',
  fish: '<path d="M2 0L5.2 -3V3Z" fill="#3f74d6"/><ellipse cx="-1" cy="0" rx="4.2" ry="2.9" fill="#3f74d6"/><circle cx="-3" cy="-.7" r=".55" fill="#111" stroke="none"/>',
  apples: '<path d="M0 -2.6C-2 -4.4 -4.6 -3 -4.5 0C-4.4 3 -2 5.2 0 4.2C2 5.2 4.4 3 4.5 0C4.6 -3 2 -4.4 0 -2.6Z" fill="#e04b4b"/><path d="M0 -2.6Q0 -4.2 1.3 -5.2" fill="none"/>',
  balls: '<circle r="4.4" fill="#3aa255"/><path d="M-4 -1.8Q0 1 4 -1.8" fill="none"/>',
};
const scatterSvg = q => `<svg ${emBox([0, 0, 80, 42], 0.08)}>${q.at.map(([x, y]) => `<g class="thing" transform="translate(${x} ${y})" stroke="${INK}" stroke-width=".7" stroke-linejoin="round">${COUNT_THINGS[q.thing]}</g>`).join('')}</svg>`;
function countQ(form) {
  if (form !== 'things') { const n = rnd(1, 5); return { kind: 'frame', form, dots: n, say: form === 'dice' ? 'How many dots?' : 'How many fingers?', ans: n }; }
  const n = rnd(3, 10), thing = pickOne(Object.keys(COUNT_THINGS));
  let at = [];
  while (at.length < n) { // drop them one at a time, never touching; start again if they get stuck
    let p = null;
    for (let t = 0; t < 60 && !p; t++) { const x = rnd(6, 74), y = rnd(6, 36); if (at.every(([a, b]) => Math.hypot(a - x, b - y) >= 12.5)) p = [x, y]; }
    if (p) at.push(p); else at = [];
  }
  return { kind: 'frame', form, dots: n, thing, at, id: `things${n}`, say: `How many ${thing}?`, ans: n };
}
// Add and take away, Year 0 (G1b): facts to 5 as things, no signs (number sentences come
// later). Join: two bags. Take away: a row with the last few faded and crossed out.
function joinQ(op) {
  const thing = pickOne(Object.keys(COUNT_THINGS)), n = k => `${k} ${k === 1 && thing !== 'fish' ? thing.slice(0, -1) : thing}`;
  const w = rnd(2, 5), b = rnd(1, w - 1), a = w - b;
  return op === '+' ? { kind: 'frame', form: 'join', a, b, thing, id: `${a}+${b}`, say: `${n(a)} and ${b} more. How many altogether?`, ans: w }
    : { kind: 'frame', form: 'take', a: w, b, thing, id: `${w}-${b}`, say: `${n(w)}. ${b} ${b === 1 ? 'goes' : 'go'} away. How many are left?`, ans: a };
}
function joinSvg(q) {
  const it = (x, y, gone) => `<g class="thing${gone ? ' gone' : ''}" transform="translate(${x} ${y})" stroke="${INK}" stroke-width=".7" stroke-linejoin="round"><g${gone ? ' opacity=".35"' : ''}>${COUNT_THINGS[q.thing]}</g>${gone ? '<path d="M-5 5L5 -5" stroke-width="1.3" stroke-linecap="round"/>' : ''}</g>`;
  if (q.form === 'take') return `<svg ${emBox([0, 0, q.a * 13 + 2, 16], 0.095)}>${range(0, q.a - 1).map(i => it(7.5 + i * 13, 8, i >= q.a - q.b)).join('')}</svg>`;
  const bag = (x, k) => `<rect class="bag" x="${x}" y="1" width="${k * 13 + 3}" height="17" rx="4" fill="none" stroke="${INK}" stroke-width=".9"/>${range(0, k - 1).map(i => it(x + 8 + i * 13, 9.5)).join('')}`;
  return `<svg ${emBox([0, 0, (q.a + q.b) * 13 + 14, 19], 0.085)}>${bag(1, q.a)}${bag(q.a * 13 + 10, q.b)}</svg>`;
}
// Number patterns, Year 0 (G1b): the number just after or just before, to 10, in a row of three boxes; she writes in the empty one
function boxesQ() {
  const after = Math.random() < 0.5, ans = after ? rnd(3, 10) : rnd(1, 8), terms = after ? [ans - 2, ans - 1, ans] : [ans, ans + 1, ans + 2];
  return { kind: 'bond', form: 'boxes', terms, hide: after ? 2 : 0, say: after ? `What comes after ${ans - 1}?` : `What comes before ${ans + 1}?`, ans };
}
const boxesSvg = q => `<svg ${emBox([-1, -1, 74, 26], 0.1)} fill="none" stroke="currentColor">${q.terms.map((v, i) => `<rect x="${i * 24}" y="0" width="24" height="24" fill="#fff" stroke-width="1.1"${i === q.hide ? ' class="hole"' : ''}/>${
  i === q.hide ? '' : `<text x="${i * 24 + 12}" y="12" text-anchor="middle" dominant-baseline="central" font-size="13" font-weight="700" fill="currentColor" stroke="none" font-family="system-ui, sans-serif">${v}</text>`}`).join('')}</svg>`;
// Number lines, Year 0 (G1b): 0 to 10 or 10 to 20, every number written but one (a dashed box)
function line0Q() {
  const start = pickOne([0, 10]), k = rnd(1, 9);
  return { kind: 'nline', yr: 0, start, k, say: `What number is missing? ${start + k - 1}, what, ${start + k + 1}.`, ans: start + k };
}
const line0Svg = q => `<svg ${emBox([0, 0, 122, 26], 0.1)} fill="none" stroke="currentColor"><path d="M6 6H116" stroke-width="1.1"/>${range(0, 10).map(i => {
  const x = 6 + i * 11;
  return `<path d="M${x} 2V10" stroke-width="1"/>` + (i === q.k ? `<rect class="gap" x="${x - 5}" y="12.5" width="10" height="11.5" rx="1" stroke-width=".8" stroke-dasharray="2 1.5"/>`
    : `<text x="${x}" y="18.5" text-anchor="middle" dominant-baseline="central" font-size="${q.start ? 6.7 : 7.6}" font-weight="700" fill="currentColor" stroke="none" font-family="system-ui, sans-serif">${q.start + i}</text>`);
}).join('')}</svg>`;
// number bond: the whole in the top circle, joined to the two parts below; the
// hidden one is an empty circle (class "hole") she writes in
const bondSvg = q => {
  const C = { w: [30, 11], p: [12, 41], q2: [48, 41] };
  let s = `<svg viewBox="0 -1 60 54" fill="none" stroke="currentColor"><line x1="30" y1="11" x2="12" y2="41" stroke-width="1"/><line x1="30" y1="11" x2="48" y2="41" stroke-width="1"/>`;
  for (const k of ['w', 'p', 'q2']) {
    const [x, y] = C[k];
    s += `<circle cx="${x}" cy="${y}" r="10" fill="white" stroke-width="1.1"${k === q.hide ? ' class="hole"' : ''}/>`;
    if (k !== q.hide && q.pips) s += PIPS[q[k]].map(([a, b]) => `<circle class="pip" cx="${x + (a - 1) * 4.6}" cy="${y + (b - 1) * 4.6}" r="1.8" fill="currentColor" stroke="none"/>`).join('');
    else if (k !== q.hide) s += `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="${String(q[k]).length > 2 ? 8.5 : 11}" font-weight="700" fill="currentColor" stroke="none" font-family="system-ui, sans-serif">${q[k]}</text>`;
  }
  return s + '</svg>';
};
// rectangle for Area: side lengths written on (top and right), "?" on a hidden
// side, a grid of unit squares for counting. s = em per unit of length.
function areaSvg(q) {
  if (q.mode === 'odd') return oddSvg(q);
  if (q.mode === 'cubes' || q.mode === 'layers') return cubesSvg(q);
  if (q.mode === 'lperim') return lshapeSvg(q);
  if (q.mode === 'tri') return triSvg(q);
  if (q.mode === 'vol') return volSvg(q);
  const { w, h } = q, s = Math.min(0.42, 5.2 / Math.max(w, h)), u = 10;
  const fs = 7.2 / s; // label font, in viewBox units, about 0.72em on screen
  const L = 1.5 * fs, T = 1.4 * fs, R = 2.2 * fs, B = 4;
  let o = `<svg viewBox="${-L} ${-T} ${w * u + L + R} ${h * u + T + B}" style="width:${(w * u + L + R) * s / u}em;height:${(h * u + T + B) * s / u}em" fill="none" stroke="currentColor">`;
  if (q.mode === 'squares') {
    for (let i = 1; i < w; i++) o += `<line x1="${i * u}" y1="0" x2="${i * u}" y2="${h * u}" stroke-width="${0.06 * fs}"/>`;
    for (let j = 1; j < h; j++) o += `<line x1="0" y1="${j * u}" x2="${w * u}" y2="${j * u}" stroke-width="${0.06 * fs}"/>`;
  }
  o += `<rect x="0" y="0" width="${w * u}" height="${h * u}" stroke-width="${0.12 * fs}"/>`;
  const txt = (x, y, t, a = 'middle') => `<text x="${x}" y="${y}" text-anchor="${a}" dominant-baseline="central" font-size="${fs}" font-weight="700" fill="currentColor" stroke="none" font-family="system-ui, sans-serif">${t}</text>`;
  if (q.mode !== 'squares') {
    o += txt(w * u / 2, -0.75 * fs, q.hide === 'w' ? '?' : w);
    o += txt(w * u + 0.5 * fs, h * u / 2, q.hide === 'h' ? '?' : h, 'start');
  }
  return o + '</svg>';
}
// Area, Odd shapes (Year 4): whole squares grown from one cell inside a 7 × 5
// grid, plus half squares (cut corner to corner) each sharing a whole side
// with the shape. Always an even number of halves, so the answer is whole.
const ODD_W = 7, ODD_H = 5;
function oddQ() {
  for (;;) {
    const n = rnd(3, 9), cells = new Set([`${rnd(1, ODD_W - 2)},${rnd(1, ODD_H - 2)}`]);
    const nbs = k => { const [x, y] = k.split(',').map(Number); return [[x + 1, y, 'l'], [x - 1, y, 'r'], [x, y + 1, 't'], [x, y - 1, 'b']]; };
    while (cells.size < n) {
      const [x, y] = pickOne(nbs(pickOne([...cells])));
      if (x >= 1 && x <= ODD_W - 2 && y >= 1 && y <= ODD_H - 2) cells.add(`${x},${y}`);
    }
    // half squares: an empty neighbour cell, the triangle on the side it shares with the shape
    const halves = pickOne([2, 2, 4, 4, 6]), used = new Set(), tris = [];
    for (const [x, y, side] of shuffled([...cells].flatMap(nbs))) {
      const k = `${x},${y}`;
      if (tris.length === halves || cells.has(k) || used.has(k)) continue;
      used.add(k);
      const a = rnd(0, 1), P = {
        l: [[x, y], [x, y + 1], [x + 1, y + a]], r: [[x + 1, y], [x + 1, y + 1], [x, y + a]],
        t: [[x, y], [x + 1, y], [x + a, y + 1]], b: [[x, y + 1], [x + 1, y + 1], [x + a, y]],
      }[side];
      tris.push(P);
    }
    if (tris.length < halves) continue;
    return { kind: 'area', mode: 'odd', sq: [...cells].map(k => k.split(',').map(Number)), tris, col: pickOne(Object.keys(BLOCK)), cap: 'How many squares?', ans: n + halves / 2 };
  }
}
function oddSvg(q) {
  const u = 10, f = BLOCK[q.col];
  let s = q.sq.map(([x, y]) => `<rect x="${x * u}" y="${y * u}" width="${u}" height="${u}" fill="${f}" stroke="${f}" stroke-width=".4"/>`).join('')
    + q.tris.map(P => `<polygon points="${P.map(([x, y]) => `${x * u},${y * u}`).join(' ')}" fill="${f}" stroke="${f}" stroke-width=".4" stroke-linejoin="round"/>`).join('');
  for (let i = 0; i <= ODD_W; i++) s += `<line x1="${i * u}" y1="0" x2="${i * u}" y2="${ODD_H * u}" stroke="${INK}" stroke-width=".45" stroke-opacity=".55"/>`;
  for (let j = 0; j <= ODD_H; j++) s += `<line x1="0" y1="${j * u}" x2="${ODD_W * u}" y2="${j * u}" stroke="${INK}" stroke-width=".45" stroke-opacity=".55"/>`;
  return `<svg ${emBox([-1, -1, ODD_W * u + 2, ODD_H * u + 2], 0.075)}>${s}</svg>`;
}
// Area, Cubes (Year 4): a cuboid of small cubes drawn at an angle, every cube
// edge on the three faces she can see. Up to 4 across, 3 deep, 3 high.
function cubesQ() {
  let w, d, h;
  do { w = rnd(2, 4); d = rnd(2, 3); h = rnd(1, 3); } while (w * d * h < 6);
  return { kind: 'area', mode: 'cubes', w, d, h, col: pickOne(Object.keys(BLOCK)), cap: 'How many cubes?', ans: w * d * h };
}
// a colour mixed toward white (t > 0) or black (t < 0)
const tint = (hex, t) => '#' + [1, 3, 5].map(i => { const c = parseInt(hex.slice(i, i + 2), 16), v = t > 0 ? c + (255 - c) * t : c * (1 + t); return Math.round(v).toString(16).padStart(2, '0'); }).join('');
// q.gap (Cube layers, Year 5): each layer drawn as its own slab, a gap between them, bottom first
const CUBE_GAP = 4.5;
function cubesSvg(q) {
  const { w, d, h } = q, u = 10, dx = 5.5, dy = 4, D = d * dy, f = BLOCK[q.col];
  const pt = (x, y) => `${x},${y}`, ln = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const slab = (oy, h) => { // a cuboid h cubes high, the back of its top face at y = oy
    let s = `<g transform="translate(0 ${oy})"><rect x="0" y="${D}" width="${w * u}" height="${h * u}" fill="${f}"/>`
      + `<polygon points="${[pt(0, D), pt(w * u, D), pt(w * u + d * dx, 0), pt(d * dx, 0)].join(' ')}" fill="${tint(f, 0.45)}"/>`
      + `<polygon points="${[pt(w * u, D), pt(w * u + d * dx, 0), pt(w * u + d * dx, h * u), pt(w * u, D + h * u)].join(' ')}" fill="${tint(f, -0.25)}"/>`;
    s += `<g stroke="${INK}" stroke-width=".7" stroke-linecap="round">`;
    for (let i = 0; i <= w; i++) s += ln(i * u, D, i * u, D + h * u) + ln(i * u, D, i * u + d * dx, 0); // front uprights, top front-to-back
    for (let k = 0; k <= h; k++) s += ln(0, D + k * u, w * u, D + k * u) + ln(w * u, D + k * u, w * u + d * dx, k * u); // front across, side front-to-back
    for (let j = 1; j <= d; j++) s += ln(j * dx, D - j * dy, w * u + j * dx, D - j * dy) + ln(w * u + j * dx, D - j * dy, w * u + j * dx, D - j * dy + h * u); // top across, side uprights
    return s + '</g></g>';
  };
  if (!q.gap) return `<svg ${emBox([-1.5, -1.5, w * u + d * dx + 3, D + h * u + 3], 0.072)}>${slab(0, h)}</svg>`;
  let s = '';
  for (let i = h - 1; i >= 0; i--) s += slab(i * (u + CUBE_GAP), 1);
  const H = D + h * u + (h - 1) * CUBE_GAP;
  return `<svg ${emBox([-1.5, -1.5, w * u + d * dx + 3, H + 3], 0.062)}>${s}</svg>`;
}
// Area, Cube layers (Year 5): bigger cuboids, each layer drawn a little apart, so
// she can count one layer and times it by the layers
function layersQ() {
  let w, d, h;
  do { w = rnd(3, 5); d = rnd(2, 4); h = rnd(2, 4); } while (w * d * h < 16);
  return { kind: 'area', mode: 'layers', w, d, h, gap: true, col: pickOne(Object.keys(BLOCK)), cap: 'How many cubes?', ans: w * d * h };
}
// Area, Triangle (Year 6, F2a): a right-angled triangle, half its rectangle. Either on
// a grid with the rectangle dashed round it (count or halve), or with the two short
// sides labelled in cm. Base × height is always even, so the area is whole.
function triQ() {
  const grid = Math.random() < 0.5;
  let w, h;
  do { w = rnd(2, grid ? 8 : 12); h = rnd(2, grid ? 6 : 12); } while (w * h % 2 || w * h < 6 || Math.max(w, h) > 4 * Math.min(w, h));
  return {
    kind: 'area', mode: 'tri', grid, w, h, fx: Math.random() < 0.5, fy: Math.random() < 0.5, col: pickOne(Object.keys(BLOCK)), cap: grid ? 'How many squares?' : 'Area in cm²?', ans: w * h / 2,
    say: grid ? 'How many squares does the triangle cover?' : `A triangle with a right angle. The sides beside it are ${w} centimetres and ${h} centimetres. What is its area, in square centimetres?`,
  };
}
function triSvg(q) {
  const { w, h, grid } = q, u = 10, W = w * u, H = h * u, s = grid ? Math.min(0.75, 4.6 / (h + 2), 6.5 / (w + 2)) : Math.min(0.5, 4.6 / Math.max(w, h)), fs = 7.2 / s; // s: em for each unit, fs: a 0.72em label
  const X = x => q.fx ? W - x : x, Y = y => q.fy ? H - y : y; // the right angle: bottom left, flipped by fx and fy
  let o = '';
  if (grid) {
    for (let i = 0; i <= w + 2; i++) o += `<line x1="${(i - 1) * u}" y1="${-u}" x2="${(i - 1) * u}" y2="${H + u}" stroke="${INK}" stroke-width=".5" stroke-opacity=".35"/>`;
    for (let j = 0; j <= h + 2; j++) o += `<line x1="${-u}" y1="${(j - 1) * u}" x2="${W + u}" y2="${(j - 1) * u}" stroke="${INK}" stroke-width=".5" stroke-opacity=".35"/>`;
  }
  o += `<polygon points="${X(0)},${Y(0)} ${X(0)},${Y(H)} ${X(W)},${Y(H)}" fill="${tint(BLOCK[q.col], 0.45)}" ${grid ? 'fill-opacity=".75" ' : ''}stroke="${INK}" stroke-width="${0.12 * 7.2 / s}" stroke-linejoin="round"/>`;
  if (grid) {
    o += `<path d="M${X(0)} ${Y(0)}H${X(W)}V${Y(H)}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-dasharray="4 3"/>`;
    return `<svg ${emBox([-u - 1, -u - 1, W + 2 * u + 2, H + 2 * u + 2], s / u)}>${o}</svg>`;
  }
  const m = 0.55 * fs, sx = q.fx ? -1 : 1, sy = q.fy ? 1 : -1; // the square corner mark
  o += `<path d="M${X(0) + sx * m} ${Y(H)}v${sy * m}h${-sx * m}" fill="none" stroke="${INK}" stroke-width="${0.08 * fs}"/>`;
  o += svgText(W / 2, q.fy ? -0.75 * fs : H + 0.75 * fs, `${w} cm`, fs) + svgText(X(0) - sx * 0.45 * fs, H / 2, `${h} cm`, fs, q.fx ? 'start' : 'end');
  const thin = Math.max(0.3 * fs, 1.9 * fs - W / 2), L = q.fx ? thin : 3.7 * fs, R = q.fx ? 3.7 * fs : thin, T = q.fy ? 1.3 * fs : 0.3 * fs, B = q.fy ? 0.3 * fs : 1.3 * fs;
  return `<svg ${emBox([-L, -T, W + L + R, H + T + B], s / u)}>${o}</svg>`;
}
// Area, Volume (Year 6, F2a): a box with its three side lengths and no cubes drawn;
// length × width × height, 500 cm³ at most. About one in five is a cube.
function volQ() {
  let w, d, h;
  if (Math.random() < 0.2) w = d = h = rnd(2, 6);
  else do { w = rnd(2, 10); d = rnd(2, 10); h = rnd(2, 10); } while (w * d * h > 500 || w * d * h < 12 || Math.max(w, d, h) > 4 * Math.min(w, d, h));
  return { kind: 'area', mode: 'vol', w, d, h, col: pickOne(Object.keys(BLOCK)), cap: 'Volume in cm³?', ans: w * d * h, say: `A box ${w} centimetres long, ${d} centimetres wide and ${h} centimetres high. What is its volume, in cubic centimetres?` };
}
function volSvg(q) {
  const { w, d, h } = q, u = 10, dx = d * 5.5, dy = d * 4, W = w * u, H = h * u, f = BLOCK[q.col];
  const s = Math.min(0.7, 4.4 / Math.max((W + dx) / u, (H + dy) / u)), fs = 7.2 / s, P = a => a.map(p => p.join()).join(' ');
  const face = (pts, fill) => `<polygon points="${P(pts)}" fill="${fill}" stroke="${INK}" stroke-width="${0.1 * fs}" stroke-linejoin="round"/>`;
  const o = face([[0, dy], [W, dy], [W, dy + H], [0, dy + H]], f) + face([[0, dy], [W, dy], [W + dx, 0], [dx, 0]], tint(f, 0.45)) + face([[W, dy], [W + dx, 0], [W + dx, H], [W, dy + H]], tint(f, -0.25))
    + svgText(W / 2, dy + H + 0.75 * fs, `${w} cm`, fs) + svgText(-0.4 * fs, dy + H / 2, `${h} cm`, fs, 'end') + svgText(W + dx / 2 + 0.4 * fs, H + dy / 2 + 0.55 * fs, `${d} cm`, fs, 'start');
  const L = 3.6 * fs, R = Math.max(0.3 * fs, 4 * fs - dx / 2), B = 1.35 * fs;
  return `<svg ${emBox([-L, -0.2 * fs, W + dx + L + R, H + dy + 0.2 * fs + B], s / u)}>${o}</svg>`;
}
// Area, L-shapes (Year 5): a rectangle with one corner cut away (an L), two
// opposite corners (a step) or two corners on one side (a T); every side labelled
// and at least 2 long. Turned and flipped at random. Perimeter is the sum of the sides.
function lshapeQ() {
  for (;;) {
    const W = rnd(7, 12), H = rnd(6, 9), type = pickOne(['L', 'L', 'step', 'T']);
    const a = rnd(3, W - 3), b = rnd(3, H - 3);
    let pts;
    if (type === 'L') pts = [[0, 0], [W - a, 0], [W - a, b], [W, b], [W, H], [0, H]];
    else if (type === 'step') { // top right and bottom left cut, never meeting
      const c = rnd(3, W - 3), e = rnd(3, H - 3);
      if (W - a <= c && H - e <= b) continue;
      pts = [[0, 0], [W - a, 0], [W - a, b], [W, b], [W, H], [c, H], [c, H - e], [0, H - e]];
    } else { // top left and top right cut, the middle at least 3 wide
      const c = rnd(3, W - 3), e = rnd(3, H - 3);
      if (W - a - c < 3) continue;
      pts = [[0, e], [c, e], [c, 0], [W - a, 0], [W - a, b], [W, b], [W, H], [0, H]];
    }
    let [w, h] = [W, H];
    if (Math.random() < 0.5) pts = pts.map(([x, y]) => [w - x, y]);
    if (Math.random() < 0.5) pts = pts.map(([x, y]) => [x, h - y]);
    if (Math.random() < 0.5) { pts = pts.map(([x, y]) => [y, x]); [w, h] = [h, w]; }
    const sides = pts.map((p, i) => { const q = pts[(i + 1) % pts.length]; return Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]); });
    if (Math.min(...sides) < 3) continue; // labels at an inner corner need room (2 made them overlap)
    return { kind: 'area', mode: 'lperim', w, h, pts, type, col: pickOne(Object.keys(BLOCK)), cap: 'Perimeter?', ans: sides.reduce((x, y) => x + y, 0) };
  }
}
function lshapeSvg(q) {
  const { w, h, pts } = q, s = Math.min(0.5, 6 / Math.max(w, h)), u = 10, fs = 6.2 / s;
  const M = 1.9 * fs, T = 1.3 * fs; // room for a two-digit label outside every side
  const area2 = pts.reduce((t, p, i) => { const q2 = pts[(i + 1) % pts.length]; return t + p[0] * q2[1] - q2[0] * p[1]; }, 0), sg = area2 > 0 ? 1 : -1;
  let o = `<svg viewBox="${-M} ${-T} ${w * u + 2 * M} ${h * u + 2 * T}" style="width:${(w * u + 2 * M) * s / u}em;height:${(h * u + 2 * T) * s / u}em">`;
  o += `<polygon points="${pts.map(([x, y]) => `${x * u},${y * u}`).join(' ')}" fill="${tint(BLOCK[q.col], 0.55)}" stroke="${INK}" stroke-width="${0.12 * fs}" stroke-linejoin="round"/>`;
  // an inner corner turns the other way from the shape; the two labels beside one are nudged apart
  const n = pts.length, inner = pts.map((p, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    return Math.sign((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) === -sg;
  });
  pts.forEach((p, i) => {
    const q2 = pts[(i + 1) % n], len = Math.abs(q2[0] - p[0]) + Math.abs(q2[1] - p[1]);
    const dx = Math.sign(q2[0] - p[0]), dy = Math.sign(q2[1] - p[1]), k = 0.35 * fs * ((inner[i] ? 1 : 0) - (inner[(i + 1) % n] ? 1 : 0));
    const mx = (p[0] + q2[0]) / 2 * u + dx * k, my = (p[1] + q2[1]) / 2 * u + dy * k;
    const nx = dy * sg, ny = -dx * sg; // outward (y runs down the page)
    if (nx) o += `<text x="${mx + nx * 0.4 * fs}" y="${my}" text-anchor="${nx > 0 ? 'start' : 'end'}" dominant-baseline="central" font-size="${fs}" font-weight="700" fill="currentColor" font-family="system-ui, sans-serif">${len}</text>`;
    else o += `<text x="${mx}" y="${my + ny * 0.68 * fs}" text-anchor="middle" dominant-baseline="central" font-size="${fs}" font-weight="700" fill="currentColor" font-family="system-ui, sans-serif">${len}</text>`;
  });
  return o + '</svg>';
}
// Area, Same area (Year 5, a tap card): a rectangle on a grid, and three more as
// tiles; one has the same area and a different perimeter. The wrong ones: the same
// rectangle turned (same area, same perimeter), the same perimeter with a different
// area, or one row more or less. Sides up to 8 so the squares can be counted on a tile.
const SAME_AREAS = { 6: [[1, 6], [2, 3]], 8: [[1, 8], [2, 4]], 12: [[2, 6], [3, 4]], 16: [[2, 8], [4, 4]], 24: [[3, 8], [4, 6]] };
function gridRectSvg(w, h, col, em, box = 8) {
  const u = 10, x0 = (box - w) * u / 2, y0 = (box - h) * u / 2;
  let s = `<rect x="${x0}" y="${y0}" width="${w * u}" height="${h * u}" fill="${BLOCK[col]}"/>`;
  for (let i = 0; i <= w; i++) s += `<line x1="${x0 + i * u}" y1="${y0}" x2="${x0 + i * u}" y2="${y0 + h * u}" stroke="${INK}" stroke-width="${i % w ? 1 : 2}"/>`;
  for (let j = 0; j <= h; j++) s += `<line x1="${x0}" y1="${y0 + j * u}" x2="${x0 + w * u}" y2="${y0 + j * u}" stroke="${INK}" stroke-width="${j % h ? 1 : 2}"/>`;
  return `<svg viewBox="-1 -1 ${box * u + 2} ${box * u + 2}"${em ? ` style="width:${em}em;height:${em}em"` : ''}>${s}</svg>`;
}
function sameQ() {
  const A = +pickOne(Object.keys(SAME_AREAS)), [shown, other] = shuffled(SAME_AREAS[A]);
  const per = ([w, h]) => 2 * (w + h), turnR = ([w, h]) => [h, w], orient = r => Math.random() < 0.5 ? r : turnR(r);
  const S = orient(shown), R = orient(other), key = r => r.join('x');
  // wrong ones: never the same area with a new perimeter (that would be right too)
  const pool = [];
  if (S[0] !== S[1]) pool.push(['turned', turnR(S)]);
  for (let w = 1; w <= 8; w++) for (let h = 1; h <= 8; h++) if (w * h !== A && per([w, h]) === per(S)) pool.push(['perim', [w, h]]);
  for (const r of [[S[0], S[1] + 1], [S[0], S[1] - 1], [S[0] + 1, S[1]], [S[0] - 1, S[1]]]) if (r[0] >= 1 && r[1] >= 1 && r[0] <= 8 && r[1] <= 8 && r[0] * r[1] !== A) pool.push(['near', r]);
  const wrong = [], used = new Set([key(R), key(turnR(R))]);
  for (const kind of shuffled(['turned', 'perim', 'near'])) {
    const c = shuffled(pool.filter(p => p[0] === kind && !used.has(key(p[1])) && !used.has(key(turnR(p[1])))));
    if (c.length && wrong.length < 2) { wrong.push(c[0][1]); used.add(key(c[0][1])); used.add(key(turnR(c[0][1]))); }
  }
  for (const p of shuffled(pool)) if (wrong.length < 2 && !used.has(key(p[1]))) { wrong.push(p[1]); used.add(key(p[1])); used.add(key(turnR(p[1]))); }
  const rects = shuffled([R, ...wrong]), col = pickOne(Object.keys(BLOCK));
  const tiles = rects.map(r => ({ html: gridRectSvg(r[0], r[1], col), label: key(r), say: 'this one' }));
  // three short lines, so the words stay big on a phone's narrow card
  const top = `<span class="tpic"><span class="tw" style="font-size:1em">Same area,<br>different<br>perimeter?</span>${gridRectSvg(S[0], S[1], col, 3.6)}</span>`;
  return { kind: 'tap', form: 'same', shown: S, rects, top, tc: 5.6, th: 7, topf: 0.6, big: true, tiles, right: rects.indexOf(R), say: 'Which one has the same area as this, but a different perimeter?', ans: key(R) };
}
// fraction pictures: a bar or a circle cut into d equal parts with n shaded,
// or a 0-to-1 number line cut into d with an arrow at n
const SHADE = '#9a9a9a';
// Past 1 (q.wholes = 2): two bars stacked, two circles side by side, or a
// 0-to-2 line; shaded parts are numbered across both wholes (the first d, then the next d).
function fracSvg(q) {
  const { n, d } = q, W = q.wholes || 1;
  if (q.shape === 'bar') {
    let o = `<svg viewBox="-1 -1 62 ${W * 17 - 1}" style="width:6.2em;height:${(W * 17 - 1) / 10}em" stroke="currentColor">`;
    for (let b = 0; b < W; b++) {
      for (let i = 0; i < d; i++) o += `<rect x="${i * 60 / d}" y="${b * 17}" width="${60 / d}" height="14" fill="${q.shaded.includes(b * d + i) ? SHADE : 'white'}" stroke-width=".7"/>`;
      o += `<rect x="0" y="${b * 17}" width="60" height="14" fill="none" stroke-width="1.1"/>`;
    }
    return o + '</svg>';
  }
  if (q.shape === 'circle') {
    let o = `<svg viewBox="-16 -16 ${W * 34 - 2} 32" style="width:${(W * 34 - 2) / 10}em;height:3.2em" stroke="currentColor" stroke-linejoin="round">`;
    for (let b = 0; b < W; b++) {
      const cx = b * 34, P = a => `${(cx + 15 * Math.cos(a)).toFixed(2)} ${(15 * Math.sin(a)).toFixed(2)}`;
      for (let i = 0; i < d; i++) {
        const a0 = -Math.PI / 2 + 2 * Math.PI * i / d, a1 = a0 + 2 * Math.PI / d;
        o += `<path d="M${cx} 0L${P(a0)}A15 15 0 0 1 ${P(a1)}z" fill="${q.shaded.includes(b * d + i) ? SHADE : 'white'}" stroke-width=".6"/>`;
      }
      o += `<circle cx="${cx}" r="15" fill="none" stroke-width="1"/>`;
    }
    return o + '</svg>';
  }
  const T = d * W; // parts along the whole line
  let o = `<svg viewBox="0 0 120 40" fill="none" stroke="currentColor" style="width:10em;height:3.33em"><line x1="10" y1="22" x2="110" y2="22" stroke-width="1.2"/>`;
  for (let i = 0; i <= T; i++) { const x = 10 + 100 * i / T, e = i % d === 0; o += `<line x1="${x}" y1="${e ? 16 : 18}" x2="${x}" y2="${e ? 28 : 26}" stroke-width="${e ? 1.2 : .9}"/>`; }
  const ax = 10 + 100 * n / T;
  o += `<path d="M${ax} 2v12" stroke-width="1.4"/><path d="M${ax - 3.2} 10.5 L${ax} 15.5 L${ax + 3.2} 10.5z" fill="currentColor" stroke="none"/>`;
  const lab = (x, v) => `<text x="${x}" y="38" text-anchor="middle" font-size="8.5" font-weight="700" fill="currentColor" stroke="none" font-family="system-ui, sans-serif">${v}</text>`;
  return o + range(0, W).map(w => lab(10 + 100 * w / W, w)).join('') + '</svg>';
}
// a small bar cut into d with the first n shaded, w em wide (over each fraction in a sum)
// a small bar for n/d. With sub (Add different): cut into sub thin parts, the d parts marked by thicker lines
const fracMini = (n, d, w, sub = d) => `<svg viewBox="-1 -1 62 16" style="width:${w}em;height:${(w * 16 / 62).toFixed(2)}em" stroke="currentColor">${range(0, sub - 1).map(i => `<rect x="${i * 60 / sub}" y="0" width="${60 / sub}" height="14" fill="${i < n * sub / d ? SHADE : 'white'}" stroke-width="${sub === d ? .7 : .4}"/>`).join('')}${sub === d ? '' : range(1, d - 1).map(i => `<line x1="${i * 60 / d}" y1="0" x2="${i * 60 / d}" y2="14" stroke-width="1.1"/>`).join('')}<rect x="0" y="0" width="60" height="14" fill="none" stroke-width="1.1"/></svg>`;
const frHtml = (n, d) => `<span class="fr"><span>${n}</span><span>${d}</span></span>`;
// Fractions: one question of the chosen kinds. Shapes and Number line are less
// than one; Past 1 is between one and two ("write it as one fraction": 9/8);
// Add has two or three fractions with the same bottom number (a total may pass
// one whole), or one take away another.
function fracQ(c) {
  const d = pickOne(c.parts), kind = pickOne(c.kinds);
  if (kind === 'diff') return fracDiffQ(c.parts);
  if (kind === 'simp') return fracSimpQ(c.parts);
  if (kind === 'mixed') return fracMixedQ(c.parts);
  if (kind === 'add1') { // Year 3 (E1c): the same, but the answer stays below one whole (1/8 + 2/8 + 3/8)
    const ds = c.parts.filter(x => x >= 3);
    const d = pickOne(ds.length ? ds : [4, 8]);
    let terms, op = '+', n;
    if (Math.random() < 1 / 3) { const a = rnd(2, d - 1); terms = [a, rnd(1, a - 1)]; op = '−'; n = terms[0] - terms[1]; }
    else { // pick the total first (below one whole), then cut it into two or three parts
      const k = d >= 4 && Math.random() < 0.35 ? 3 : 2;
      n = rnd(k, d - 1);
      const cuts = shuffled(range(1, n - 1)).slice(0, k - 1).sort((x, y) => x - y);
      terms = [...cuts, n].map((v, i, a) => v - (i ? a[i - 1] : 0));
    }
    return { kind: 'frac', form: 'add', within: true, terms, op, n, d, ans: `${n}/${d}`, say: terms.map(x => `${x} over ${d}`).join(op === '+' ? ' plus ' : ' take away ') };
  }
  if (kind === 'add') {
    for (let t = 0; t < 100; t++) {
      let terms, op = '+', n;
      if (d > 2 && Math.random() < 1 / 3) { const a = rnd(2, d - 1), b = rnd(1, a - 1); terms = [a, b]; op = '−'; n = a - b; }
      else { terms = Array.from({ length: Math.random() < 0.35 ? 3 : 2 }, () => rnd(1, d - 1)); n = terms.reduce((x, y) => x + y); }
      if (n % d === 0) continue; // a whole number: nothing to write as a fraction
      return { kind: 'frac', form: 'add', terms, op, n, d, ans: `${n}/${d}`, say: terms.map(x => `${x} over ${d}`).join(op === '+' ? ' plus ' : ' take away ') };
    }
    return { kind: 'frac', form: 'add', terms: [1, 1, 1], op: '+', n: 3, d: 2, ans: '3/2', say: '1 over 2 plus 1 over 2 plus 1 over 2' };
  }
  const past = kind === 'past', W = past ? 2 : 1;
  const n = past ? rnd(d + 1, 2 * d - 1) : rnd(1, d - 1);
  const shape = kind === 'line' || (past && Math.random() < 1 / 3) ? 'line' : pickOne(['bar', 'circle']);
  let shaded = range(0, n - 1);
  if (shape === 'bar' && Math.random() < 0.35) { // scattered parts, so she counts parts, not just the length
    const lo = past ? d : 0, k = n - lo;
    shaded = [...range(0, lo - 1), ...range(lo, lo + d - 1).sort(() => Math.random() - 0.5).slice(0, k)];
  }
  const q = { kind: 'frac', shape, n, d, shaded, ans: `${n}/${d}` };
  if (past) Object.assign(q, { wholes: 2, cap: 'Write it as one fraction' });
  return q;
}
// Add different (Year 5 idea): one bottom number a multiple of the other
// (2/3 + 1/9). Both pictures are cut into the bigger bottom number's parts, the
// smaller one's parts marked by thicker lines. Totals may pass one whole; never
// a whole number. About a third take away. Equal fractions count, as always.
const DIFF_PAIRS = [[2, 4], [2, 6], [2, 8], [2, 10], [2, 12], [3, 6], [3, 9], [3, 12], [4, 8], [4, 12], [5, 10], [6, 12]];
function fracDiffQ(parts) {
  const ok = DIFF_PAIRS.filter(([a, b]) => parts.includes(a) && parts.includes(b)), pairs = ok.length ? ok : DIFF_PAIRS;
  for (let t = 0; t < 100; t++) {
    const [d, D] = pickOne(pairs), a = rnd(1, d - 1), b = rnd(1, D - 1);
    let terms = [a, b], ds = [d, D];
    const minus = Math.random() < 0.45; // some take-aways come out below 0 and are skipped: about a third are left
    if (Math.random() < 0.4) { terms = [b, a]; ds = [D, d]; } // the bigger bottom number first, sometimes
    const [x, y] = terms.map((v, i) => v * D / ds[i]), n = minus ? x - y : x + y;
    if (n <= 0 || n % D === 0) continue;
    const op = minus ? '−' : '+';
    return { kind: 'frac', form: 'add', diff: true, terms, ds, op, n, d: D, ans: `${n}/${D}`, say: terms.map((v, i) => `${v} over ${ds[i]}`).join(minus ? ' take away ' : ' plus ') };
  }
  return { kind: 'frac', form: 'add', diff: true, terms: [2, 1], ds: [3, 9], op: '+', n: 7, d: 9, ans: '7/9', say: '2 over 3 plus 1 over 9' };
}
// Simplest form (Year 6, F1d): 18/24 = 3/4, written in its simplest form. Parts
// are the bottom number of the answer, times 2 to 6 (never over 40). Here equal
// fractions do not count (q.exact): 9/12 is not finished.
const gcdOf = (a, b) => b ? gcdOf(b, a % b) : a;
function fracSimpQ(parts) {
  const d = pickOne(parts), n = pickOne(range(1, d - 1).filter(x => gcdOf(x, d) === 1));
  const k = pickOne([2, 3, 4, 5, 6].filter(x => x * d <= 40));
  return { kind: 'frac', form: 'simp', exact: true, from: [n * k, d * k], n, d, cap: 'Simplest form', ans: `${n}/${d}`, say: `${n * k} over ${d * k}. Write it in its simplest form.` };
}
// Mixed numbers (Year 6, F1d): half are "2 3/4 =" to write as one fraction, half
// a sum with at least one mixed number (1 1/2 + 3/4, about a third take away),
// one bottom number a multiple of the other as in Add different. The answer is
// one fraction, never whole; equal fractions count. q.mix: [wholes, top, bottom].
const mixSay = ([w, n, d]) => (w ? `${w} and ` : '') + `${n} over ${d}`;
const mixHtml = ([w, n, d]) => w ? `<span class="mix">${w}${frHtml(n, d)}</span>` : frHtml(n, d);
function fracMixedQ(parts) {
  const proper = d => pickOne(range(1, d - 1).filter(x => gcdOf(x, d) === 1));
  const base = { kind: 'frac', form: 'mixed', cap: 'Write it as one fraction' };
  if (Math.random() < 0.5) {
    const d = pickOne(parts), w = rnd(1, 4), n = proper(d);
    return { ...base, mix: [[w, n, d]], n: w * d + n, d, ans: `${w * d + n}/${d}`, say: `${mixSay([w, n, d])}. Write it as one fraction.` };
  }
  const ok = DIFF_PAIRS.filter(([a, b]) => parts.includes(a) && parts.includes(b)), pairs = ok.length ? ok : DIFF_PAIRS;
  for (let t = 0; t < 100; t++) {
    const [d, D] = pickOne(pairs), ds = Math.random() < 0.5 ? [d, D] : [D, d], minus = Math.random() < 0.4;
    const ws = pickOne(minus ? [[1, 0], [2, 0], [2, 1]] : [[1, 0], [2, 0], [0, 1], [0, 2], [1, 1]]);
    const mix = ds.map((v, i) => [ws[i], proper(v), v]), [x, y] = mix.map(([w, n, v]) => (w * v + n) * D / v), n = minus ? x - y : x + y;
    if (n <= 0 || n % D === 0) continue;
    return { ...base, mix, op: minus ? '−' : '+', n, d: D, ans: `${n}/${D}`, say: `${mix.map(mixSay).join(minus ? ' take away ' : ' plus ')}. Write it as one fraction.` };
  }
  return { ...base, mix: [[1, 1, 2], [0, 3, 4]], op: '+', n: 9, d: 4, ans: '9/4', say: '1 and 1 over 2 plus 3 over 4. Write it as one fraction.' };
}
// array: r rows × c columns of dots, 10 units a dot
const arraySvg = (r, c) => {
  let s = `<svg viewBox="0 0 ${c * 10} ${r * 10}" style="width:${c * 0.55}em;height:${r * 0.55}em">`;
  for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) s += `<circle cx="${j * 10 + 5}" cy="${i * 10 + 5}" r="3.4" fill="currentColor"/>`;
  return s + '</svg>';
};
// base-ten blocks: hundreds squares (up to 3 a row), tens sticks, ones cubes (3 a row)
// With thousands (k): big cubes, 3 a row, beside the hundreds, and the tens and
// ones on a row underneath, so the picture stays about as wide as it is tall.
function pvLayout(h, t, o, k = 0) {
  const hW = h ? Math.min(h, 3) * 11.5 - 1.5 : 0, hH = h ? Math.ceil(h / 3) * 11.5 - 1.5 : 0;
  const tW = t ? t * 3 - 1 : 0, oW = o ? Math.min(o, 3) * 2.8 - 0.6 : 0, lowH = Math.max(t ? 10 : 0, Math.ceil(o / 3) * 2.8);
  if (!k) {
    const tX = hW + (h ? 3 : 0), oX = tX + tW + (t ? 3 : 0);
    return { hX: 0, tX, lowY: 0, oX, W: oX + oW, H: Math.max(hH, t || o ? 10 : 0, lowH) };
  }
  const kW = Math.min(k, 3) * 14.5 - 1.5, topH = Math.max(Math.ceil(k / 3) * 14.5 - 1.5, hH);
  const oX = tW + (t ? 3 : 0);
  return { hX: kW + 3, tX: 0, lowY: topH + 3, oX, W: Math.max(kW + (h ? 3 + hW : 0), oX + oW), H: topH + (lowH ? 3 + lowH : 0) };
}
function pvInner(h, t, o, k = 0) {
  const L = pvLayout(h, t, o, k), st = 'fill="white" stroke="currentColor"';
  let s = '';
  for (let i = 0; i < k; i++) { // a thousand: a cube, its front face a hundred square
    const x = (i % 3) * 14.5, y = Math.floor(i / 3) * 14.5 + 3;
    s += `<path d="M${x} ${y}l3 -3h10l-3 3zM${x + 10} ${y}l3 -3v10l-3 3z" ${st} stroke-width=".6" stroke-linejoin="round"/>`;
    for (let g = 1; g < 10; g++) s += `<path d="M${x + g} ${y}l3 -3M${x + 10} ${y + g}l3 -3" stroke="currentColor" stroke-width=".18"/>`;
    s += `<rect x="${x}" y="${y}" width="10" height="10" ${st} stroke-width=".6"/>`;
    for (let g = 1; g < 10; g++) s += `<path d="M${x + g} ${y}v10M${x} ${y + g}h10" stroke="currentColor" stroke-width=".18"/>`;
  }
  for (let i = 0; i < h; i++) {
    const x = L.hX + (i % 3) * 11.5, y = Math.floor(i / 3) * 11.5;
    s += `<rect x="${x}" y="${y}" width="10" height="10" ${st} stroke-width=".6"/>`;
    for (let g = 1; g < 10; g++) s += `<path d="M${x + g} ${y}v10M${x} ${y + g}h10" stroke="currentColor" stroke-width=".18"/>`;
  }
  for (let i = 0; i < t; i++) {
    const x = L.tX + i * 3, y = L.lowY;
    s += `<rect x="${x}" y="${y}" width="2" height="10" ${st} stroke-width=".5"/>`;
    for (let g = 1; g < 10; g++) s += `<path d="M${x} ${y + g}h2" stroke="currentColor" stroke-width=".18"/>`;
  }
  for (let i = 0; i < o; i++) s += `<rect x="${L.oX + (i % 3) * 2.8}" y="${L.lowY + Math.floor(i / 3) * 2.8}" width="2.2" height="2.2" ${st} stroke-width=".45"/>`;
  return s;
}
const PV_EM = 0.13; // em per block unit (a ones cube is ~2 units)
const pvSvg = (h, t, o, k = 0) => { const L = pvLayout(h, t, o, k); return `<svg viewBox="-.5 -.5 ${L.W + 1} ${L.H + 1}" style="width:${(L.W + 1) * PV_EM}em;height:${(L.H + 1) * PV_EM}em">${pvInner(h, t, o, k)}</svg>`; };
// number line: 10 steps, ends labelled, an arrow down to tick k
const nlineSvg = q => {
  let s = `<svg viewBox="-4 0 128 40" fill="none" stroke="currentColor" style="width:10.67em;height:3.33em"><line x1="10" y1="22" x2="110" y2="22" stroke-width="1.2"/>`; // room for a five-digit label at each end
  for (let i = 0; i <= 10; i++) { const x = 10 + i * 10, e = i === 0 || i === 10; s += `<line x1="${x}" y1="${e ? 16 : 18}" x2="${x}" y2="${e ? 28 : 26}" stroke-width="${e ? 1.2 : .9}"/>`; }
  const ax = 10 + q.k * 10;
  s += `<path d="M${ax} 2v12" stroke-width="1.4"/><path d="M${ax - 3.2} 10.5 L${ax} 15.5 L${ax + 3.2} 10.5z" fill="currentColor" stroke="none"/>`;
  const lab = (x, v) => `<text x="${x}" y="38" text-anchor="middle" font-size="8.5" font-weight="700" fill="currentColor" stroke="none" font-family="system-ui, sans-serif">${v}</text>`;
  return s + lab(10, q.start) + lab(110, q.start + 10 * q.step) + '</svg>';
};
// clock face: 1 to 12, hour ticks (minute ticks too from Year 3), hour and minute hands
function clockSvg(q, em = 4.4) {
  const P = (r, a) => `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`;
  let s = `<svg viewBox="-50 -50 100 100" style="width:${em}em;height:${em}em" fill="none" stroke="currentColor"><circle r="47" stroke-width="2.6"/>`;
  for (let i = 0; i < 60; i++) {
    const big = i % 5 === 0; if (!big && !q.ticks) continue;
    const a = i * Math.PI / 30;
    s += `<path d="M${P(big ? 40 : 43, a)}L${P(46, a)}" stroke-width="${big ? 2.2 : 1}"/>`;
  }
  const hand = (deg, len, w) => `<path d="M0 0L${P(len, deg * Math.PI / 180)}" stroke-width="${w}" stroke-linecap="round"/>`;
  s += hand((q.h % 12) * 30 + q.m * 0.5, 22, 5.5) + hand(q.m * 6, 37, 3);
  // numbers on top of the hands, with a white edge, so a hand never hides one
  for (let h = 1; h <= 12; h++) {
    const [x, y] = P(31, h * Math.PI / 6).split(' ');
    s += `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="12" font-weight="700" fill="currentColor" stroke="white" stroke-width="3" paint-order="stroke" font-family="system-ui, sans-serif">${h}</text>`;
  }
  return s + '<circle r="3.6" fill="currentColor" stroke="none"/></svg>';
}
// Clocks, Match (Year 1, B2): a face on the hour, three digital clocks to tap.
// The wrong ones are the hour either side, and 12:00 (where the long hand points).
// Year 2 (D1a) adds quarter past and half past: the wrong ones are the hour
// after (the short hand is past h, not at the next number) and the number the
// long hand points at read as minutes (3:06 for half past 3), or the two hands swapped (6:15).
// A tile reads like a digital clock ("3 30", "3 oh 6"), so its words never give the answer away.
const DIGI_TILE = (h, m = 0) => ({ html: `<span class="dig">${h}:${pad2(m)}</span>`, label: `${h}:${pad2(m)}`, say: m ? `${h} ${m < 10 ? 'oh ' + m : m}` : `${h} o'clock` });
// Year 3 (E1d): any 5-minute time (minute ticks on the face); the traps are the hour after,
// and the long hand's number read as minutes (3:05 for 3:25), past and to mixed up
// (3:20 for 3:40), or the hands swapped.
function clockMatch3Q() {
  const wrap = k => (k + 11) % 12 + 1;
  for (;;) {
    const h = rnd(1, 12), m = rnd(1, 11) * 5, right = [h, m];
    const long = [[h, m / 5], m !== 30 ? [h, 60 - m] : null, h * 5 < 60 && m / 5 !== h ? [m / 5, h * 5] : null].filter(x => x && !(x[0] === h && x[1] === m));
    const opts = shuffled([right, [wrap(h + 1), m], pickOne(long)]);
    if (new Set(opts.map(o => o.join(':'))).size < 3) continue;
    return { kind: 'tap', form: 'match', yr: 3, h, m, top: clockSvg({ h, m, ticks: true }, 4.4), tc: 4.4, th: 4.4, topf: 0.66, tiles: opts.map(o => DIGI_TILE(...o)), right: opts.indexOf(right), say: 'Which clock shows the same time?', ans: `${h}:${pad2(m)}` };
  }
}
// a.m. or p.m. (Year 3, E1d): a digital time, a small sun or moon and what is happening
// ("breakfast"); tap a.m. or p.m. The sun or moon never decides it (asleep at 2:00 is a.m.
// under a moon, dinner at 6:00 is p.m. under the sun); about half are each.
const AMPM_EVENTS = [['wake up', 6, 7, 0], ['breakfast', 7, 8, 0], ['school starts', 8, 9, 0], ['morning tea', 10, 10, 0], ['fast asleep', 1, 4, 0],
  ['lunch', 12, 12, 1], ['home from school', 3, 4, 1], ['play at the park', 4, 5, 1], ['dinner', 6, 7, 1], ['bedtime', 7, 8, 1]];
const AMPM_TILES = [{ html: 'a.m.', label: 'a.m.', say: 'A M' }, { html: 'p.m.', label: 'p.m.', say: 'P M' }];
function skySvg(sun, em = 1.3) {
  const s = `<svg viewBox="-12 -12 24 24" style="width:${em}em;height:${em}em">`;
  if (!sun) return s + '<path d="M3 -9.5A9.5 9.5 0 1 0 9.5 3A7.5 7.5 0 0 1 3 -9.5Z" fill="#c9cbd3" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>';
  let r = '';
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, c = Math.cos(a), d = Math.sin(a); r += `<path d="M${(7.5 * c).toFixed(2)} ${(7.5 * d).toFixed(2)}L${(10.8 * c).toFixed(2)} ${(10.8 * d).toFixed(2)}"/>`; }
  return s + `<g stroke="currentColor" stroke-width="1.6" stroke-linecap="round">${r}</g><circle r="5.4" fill="${BLOCK.yellow}" stroke="currentColor" stroke-width="1.2"/></svg>`;
}
function ampmQ() {
  const [what, lo, hi, pm] = pickOne(AMPM_EVENTS), h = rnd(lo, hi), m = rnd(0, 11) * 5, H = h % 12 + (pm ? 12 : 0), sun = H >= 6 && H < 19;
  const t = `${h}:${pad2(m)}`, Say = what[0].toUpperCase() + what.slice(1);
  return { kind: 'tap', form: 'ampm', yr: 3, h, m, pm: !!pm, what, sun,
    top: `<span class="amp"><span class="amr">${skySvg(sun)}<span class="amt">${t}</span></span><span class="amw">${what}</span></span>`,
    tc: Math.max(4.4, what.length * 0.42), th: 2.1, topf: 0.5, tcls: 'ampm', tiles: AMPM_TILES, right: pm ? 1 : 0, quiet: true,
    say: `${Say} at ${DIGI_TILE(h, m).say}. Is it A M or P M?`, ans: pm ? 'p.m.' : 'a.m.' };
}
// which years a Clocks Kind changes (Words is in Year 1 keys too, as it always was)
const clockKindIn = (k, yr) => k === 'table' ? yr === 6 : yr === 6 ? k === 'long' : k === 'match' ? yr <= 3 : k === 'ampm' ? yr === 3 : k === 'long' ? yr >= 5 : true;
function clockMatchQ(yr = 1) {
  if (yr === 3) return clockMatch3Q();
  const wrap = k => (k + 11) % 12 + 1;
  const m = yr === 2 ? pickOne([0, 15, 30, 30]) : 0;
  if (m) {
    for (;;) {
      const h = rnd(1, 12), long = [m / 5 === h ? null : [h, m / 5], [m / 5, h * 5 < 60 ? h * 5 : null]].filter(x => x && x[1] !== null && !(x[0] === h && x[1] === m));
      if (!long.length) continue;
      const opts = shuffled([[h, m], [wrap(h + 1), m], pickOne(long)]);
      if (new Set(opts.map(o => o.join(':'))).size < 3) continue;
      return { kind: 'tap', form: 'match', yr, h, m, top: clockSvg({ h, m }, 4.4), tc: 4.4, th: 4.4, topf: 0.66, tiles: opts.map(o => DIGI_TILE(...o)), right: opts.findIndex(o => o[0] === h && o[1] === m), say: 'Which clock shows the same time?', ans: `${h}:${pad2(m)}` };
    }
  }
  const h = rnd(1, 12), near = [wrap(h - 1), wrap(h + 1)];
  const opts = shuffled([h, ...(h === 12 ? near : [12, pickOne(near.filter(k => k !== 12))])]);
  return { kind: 'tap', form: 'match', yr, h, m: 0, top: clockSvg({ h, m: 0 }, 4.4), tc: 4.4, th: 4.4, topf: 0.66, tiles: opts.map(k => DIGI_TILE(k)), right: opts.indexOf(h), say: 'Which clock shows the same time?', ans: `${h}:00` };
}
// Clocks, Year 5 (C3a): 24-hour time. A face or words with the part of the day
// ("quarter past 3 in the afternoon" → 15 : 15). Never "to 12" in the morning (that is midday).
const DAY_PARTS = [['in the morning', 5, 11, 0], ['in the afternoon', 1, 5, 12], ['in the evening', 6, 10, 12]];
const pad2 = n => String(n).padStart(2, '0');
function clock24Q(words) {
  for (;;) {
    const [period, lo, hi, add] = pickOne(DAY_PARTS), h = rnd(lo, hi), m = rnd(0, 59);
    if (h === 11 && m > 30) continue;
    const H = h + add, w = words ? timeWords(h, m) : null;
    return { kind: 'clock', h, m, words: w, period, ticks: true, two: true, parts: [H, m], ans: `${H}:${pad2(m)}`,
      say: `${w ? `${w} ${period}` : `What time is it ${period}?`} Write it in 24-hour time.` };
  }
}
// How long? (Year 5): two times, a.m. / p.m. or 24-hour, 1 to 4 hours and some
// minutes apart (5-minute times, never a whole number of hours), the same day.
const ampm = (H, m) => `${H % 12 || 12}:${pad2(m)} ${H < 12 ? 'a.m.' : 'p.m.'}`;
const sayTime = (H, m, am) => am ? `${H % 12 || 12} ${m ? (m < 10 ? 'oh ' + m : m) : "o'clock"} ${H < 12 ? 'a m' : 'p m'}` : `${H} ${m ? (m < 10 ? 'oh ' + m : m) : 'hundred'}`;
function clockLongQ() {
  const am = Math.random() < 0.5, h = rnd(1, 4), m = rnd(1, 11) * 5, len = h * 60 + m;
  const start = rnd(am ? 7 * 12 : 6 * 12, am ? 17 * 12 : 18 * 12) * 5, end = start + len; // in minutes after midnight, ending by 22:55
  const t = x => am ? ampm(Math.floor(x / 60), x % 60) : `${pad2(Math.floor(x / 60))}:${pad2(x % 60)}`, s = x => sayTime(Math.floor(x / 60), x % 60, am);
  return { kind: 'unit', form: 'long', times: [t(start), t(end)], u1: 'h', u2: 'min', two: true, parts: [h, m], ans: `${h} h ${m} min`, say: `How long is it from ${s(start)} to ${s(end)}?` };
}
// How long?, Year 6 (F2b): minutes only, always across the hour (2:53 p.m. to 3:28 p.m.), any minute
function clockAcrossQ() {
  const am = Math.random() < 0.5, before = rnd(3, 35), after = rnd(3, 59 - before), hr = rnd(am ? 8 : 7, am ? 17 : 21) * 60, a = hr - before, b = hr + after;
  const t = x => am ? ampm(Math.floor(x / 60), x % 60) : `${pad2(Math.floor(x / 60))}:${pad2(x % 60)}`, s = x => sayTime(Math.floor(x / 60), x % 60, am);
  return { kind: 'unit', form: 'long', yr: 6, times: [t(a), t(b)], unit: 'min', ans: before + after, say: `How many minutes is it from ${s(a)} to ${s(b)}?` };
}
// Timetable (Year 6, F2b): three stops down, three buses across. How many minutes from
// one stop to another on one bus; the buses don't all take the same time, and the
// trip asked is across the hour two times in three.
const BUS_STOPS = ['Town', 'School', 'Pool', 'Park', 'Library', 'Beach', 'Zoo', 'Shops'], NTH = ['1st', '2nd', '3rd'], NTH_SAY = ['first', 'second', 'third'];
function timetableQ() {
  const stops = distinctPick(3, 0, BUS_STOPS.length - 1).map(i => BUS_STOPS[i]);
  for (let t = 0; ; t++) {
    const t0 = rnd(7 * 60, 17 * 60), times = range(0, 2).map(i => { const a = t0 + i * 40 + rnd(-6, 6), b = a + rnd(8, 28); return [a, b, b + rnd(8, 28)]; });
    const bus = rnd(0, 2), [i, j] = pickOne([[0, 1], [1, 2], [0, 2]]), a = times[bus][i], b = times[bus][j];
    if (times.some((x, k) => times.some((y, l) => l !== k && y[j] - y[i] === b - a && k === bus))) continue; // the other buses take a different time
    if (Math.floor(a / 60) === Math.floor(b / 60) && Math.random() < 0.67 && t < 60) continue;
    return { kind: 'graph', type: 'bus', stops, times, bus, i, j, cap: `${stops[i]} to ${stops[j]},<br>${NTH[bus]} bus. How long?`, capLen: 19, unit: 'min', say: `How many minutes from ${stops[i]} to ${stops[j]} on the ${NTH_SAY[bus]} bus?`, ans: b - a };
  }
}
function timeWords(h, m) {
  const nx = h % 12 + 1, mins = k => k % 5 ? `${k} minute${k > 1 ? 's' : ''}` : String(k);
  if (m === 0) return `${h} o'clock`;
  if (m === 15) return `quarter past ${h}`;
  if (m === 30) return `half past ${h}`;
  if (m === 45) return `quarter to ${nx}`;
  return m < 30 ? `${mins(m)} past ${h}` : `${mins(60 - m)} to ${nx}`;
}
// NZ money in cents. Coins drawn to their real sizes (gold ones grey); notes as
// labelled rectangles. Up to 96 units a row, 0.07 em a unit.
const COIN = { 10: [8.2, '10c'], 20: [8.7, '20c'], 50: [9.9, '50c'], 100: [9.2, '$1'], 200: [10.6, '$2'] };
const MONEY_EM = 0.07;
const isNote = v => v >= 500;
const itemW = v => isNote(v) ? 30 : COIN[v][0] * 2, itemH = v => isNote(v) ? 15 : COIN[v][0] * 2;
const mtext = (x, y, t, fs) => `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="${fs}" font-weight="700" fill="currentColor" stroke="none" font-family="system-ui, sans-serif">${t}</text>`;
function moneyItem(v, x, cy) {
  if (isNote(v)) return `<rect x="${x}" y="${cy - 7.5}" width="30" height="15" rx="1.5" fill="white" stroke-width="1.2"/><rect x="${x + 2}" y="${cy - 5.5}" width="26" height="11" rx=".8" stroke-width=".4"/>` + mtext(x + 15, cy, '$' + v / 100, 8.5);
  const [r, t] = COIN[v];
  return `<circle cx="${x + r}" cy="${cy}" r="${r}" fill="${v >= 100 ? '#dcdcdc' : 'white'}" stroke-width="1.2"/>` + mtext(x + r, cy, t, v >= 100 ? 7.5 : 6.5);
}
function moneySvg(items) {
  const rows = [[]];
  let w = 0;
  for (const v of items) {
    if (rows[rows.length - 1].length && w + 3 + itemW(v) > 96) { rows.push([]); w = 0; }
    w += (rows[rows.length - 1].length ? 3 : 0) + itemW(v); rows[rows.length - 1].push(v);
  }
  let s = '', y = 0, W = 0;
  for (const row of rows) {
    const h = Math.max(...row.map(itemH));
    let x = 0;
    for (const v of row) { s += moneyItem(v, x, y + h / 2); x += itemW(v) + 3; }
    W = Math.max(W, x - 3); y += h + 3;
  }
  const H = y - 3;
  return `<svg viewBox="-1 -1 ${W + 2} ${H + 2}" style="width:${((W + 2) * MONEY_EM).toFixed(3)}em;height:${((H + 2) * MONEY_EM).toFixed(3)}em" fill="none" stroke="currentColor">${s}</svg>`;
}
// change: a price tag ("costs") and the note she pays with ("you pay")
function changeSvg(q) {
  const TAG = `<path d="M7 0H36V22H7L0 11Z" fill="white" stroke-width="1.2" stroke-linejoin="round"/><circle cx="6" cy="11" r="1.8" stroke-width=".8"/>`;
  if (q.tags || q.ctags) { // two or three different things: a row of price tags, and under it the note she pays with
    const tags = q.ctags ? q.ctags.map(c => '$' + hund(c)) : q.tags.map(d => '$' + d), n = tags.length, W = n * 36 + (n - 1) * 5, H = q.pay ? 45 : 22;
    let s = tags.map((t, i) => `<g transform="translate(${i * 41} 0)">${TAG}${mtext(21.5, 11, t, t.length > 5 ? 7.6 : t.length > 4 ? 8.6 : 9.5)}</g>`).join('');
    if (q.pay) s += moneyItem(q.pay, W / 2 - 30, 36.5) + mtext(W / 2 + 16, 36.5, 'you pay', 6);
    return `<svg viewBox="-1 -1 ${W + 2} ${H + 2}" style="width:${((W + 2) * MONEY_EM).toFixed(3)}em;height:${((H + 2) * MONEY_EM).toFixed(3)}em" fill="none" stroke="currentColor">${s}</svg>`;
  }
  if (q.sale) { // the sticker: a rounded box beside the tag
    return `<svg viewBox="-1 -1 80 24" style="width:${(80 * MONEY_EM).toFixed(3)}em;height:${(24 * MONEY_EM).toFixed(3)}em" fill="none" stroke="currentColor">${TAG}${mtext(21.5, 11, '$' + q.price / 100, 9)}<rect x="41" y="2" width="37" height="18" rx="4" fill="#dcdcdc" stroke-width="1.2"/>${mtext(59.5, 11, q.sale + '% off', 8)}</svg>`;
  }
  const tag = q.qty ? q.each * 100 : q.price, d = Math.floor(tag / 100), c = tag % 100; // buying several: the tag shows one
  let s = TAG;
  s += c ? mtext(21.5, 6.5, '$' + d, 8) + mtext(21.5, 15.5, c + 'c', 8) : mtext(21.5, 11, '$' + d, 9.5);
  s += moneyItem(q.pay, 44, 11);
  s += mtext(18, 28.5, q.qty ? 'each' : 'costs', 6) + mtext(59, 28.5, 'you pay', 6);
  return `<svg viewBox="-1 -1 77 34" style="width:${(77 * MONEY_EM).toFixed(3)}em;height:${(34 * MONEY_EM).toFixed(3)}em" fill="none" stroke="currentColor">${s}</svg>`;
}
// Sale (Money, Year 6, F1d): the price tag and a "25% off" sticker, "How much off?" or
// "What do you pay?". A sheet is pairs next to each other: the same tag, first how
// much off, then what she pays. Whole dollars, $20 to $500; no percent comes round
// again until all five have been used.
const SALE_PCTS = [10, 20, 25, 50, 75];
function salePair(p) {
  const step = { 10: 10, 20: 5, 25: 4, 50: 2, 75: 4 }[p]; // the smallest price that keeps the answer whole
  let d; do d = Math.random() < 0.7 ? rnd(2, 50) * 10 : rnd(20, 200); while (d % step);
  return [false, true].map(pays => moneyQ({ change: true, sale: p, pays, price: d * 100, unit: '$' }, d * (pays ? 100 - p : p)));
}
function saleSheet(n) {
  const out = [], seen = new Set();
  let ps = [];
  while (out.length < n) {
    if (!ps.length) ps = shuffled(SALE_PCTS);
    const pr = salePair(ps[0]);
    if (seen.has(pr[0].price)) continue; // a new price for every pair
    seen.add(pr[0].price); ps.shift(); out.push(...pr);
  }
  return out.slice(0, n);
}
const moneyWords = v => { const d = Math.floor(v / 100), c = v % 100; return [d ? `${d} dollar${d > 1 ? 's' : ''}` : '', c ? `${c} cents` : ''].filter(Boolean).join(' and '); };
const sumOf = a => a.reduce((x, y) => x + y, 0);
const byValue = a => [...a].sort((x, y) => y - x);
// one "How much?" question for a year: { items, unit } where unit is
// '$' (whole dollars), 'c' (cents) or '$c' (dollars and cents, two blanks)
function moneyCount(yr) {
  if (yr === 5) return { ...moneyCount(4), unit: '$.' }; // Year 4's coins and notes, written "$ __ . __"
  for (let t = 0; t < 60; t++) {
    if (yr === 1) { // whole dollars up to $10
      const items = Array.from({ length: rnd(1, 3) }, () => pickOne([100, 200, 500, 1000]));
      if (sumOf(items) <= 1000) return { items: byValue(items), unit: '$' };
    } else if (yr === 2) { // coins only or notes only: a group of like ones, or a mix
      const type = pickOne(['like', 'like', 'cents', 'dollars', 'notes']);
      let items;
      if (type === 'like') { const v = pickOne([10, 20, 50, 100, 200, 500, 1000, 2000]); items = Array(rnd(2, { 10: 8, 20: 5, 50: 2, 100: 8, 200: 5, 500: 5, 1000: 5, 2000: 4 }[v])).fill(v); }
      else if (type === 'cents') items = Array.from({ length: rnd(2, 4) }, () => pickOne([10, 20, 50]));
      else if (type === 'dollars') items = Array.from({ length: rnd(2, 5) }, () => pickOne([100, 200]));
      else items = Array.from({ length: rnd(2, 4) }, () => pickOne([500, 1000, 2000, 5000]));
      const s = sumOf(items), cents = items[0] < 100;
      if ((cents && s <= 100) || (!cents && s <= 10000)) return { items: byValue(items), unit: cents ? 'c' : '$' };
    } else if (yr === 4) { // bigger notes and more coins; the cents can add up past a dollar
      const ds = Array.from({ length: rnd(1, 3) }, () => pickOne([500, 1000, 2000, 5000, 100, 200]));
      const cs = Array.from({ length: rnd(2, 4) }, () => pickOne([10, 20, 50]));
      const items = byValue([...ds, ...cs]);
      if (sumOf(items) % 100) return { items: Math.random() < 0.3 ? items.sort(() => Math.random() - 0.5) : items, unit: '$c' };
    } else { // dollars and cents together
      const ds = Array.from({ length: rnd(1, 3) }, () => pickOne([100, 200, 500, 1000]));
      const cs = Array.from({ length: rnd(1, 3) }, () => pickOne([10, 20, 50]));
      if (sumOf(cs) < 100) {
        let items = byValue([...ds, ...cs]);
        if (Math.random() < 0.3) items = items.sort(() => Math.random() - 0.5); // sometimes out of order, so she sorts them herself
        return { items, unit: '$c' };
      }
    }
  }
  return { items: [100], unit: '$' };
}
// one "Change?" question: { price, pay, unit } (cents)
function moneyChange(yr) {
  if (yr === 1) { const pay = pickOne([500, 1000]); return { pay, price: rnd(1, pay / 100 - 1) * 100, unit: '$' }; }
  if (yr === 2) {
    const pay = pickOne([2000, 5000, 10000]);
    const price = pay === 10000 ? rnd(1, 19) * 500 : rnd(pay === 2000 ? 1 : 5, pay / 100 - 1) * 100;
    return { pay, price, unit: '$' };
  }
  if (yr === 4) { // whole-dollar shopping, paid with the smallest note that covers it
    const note = price => [1000, 2000, 5000, 10000].find(n => n > price);
    if (Math.random() < 0.5) { // several of one thing
      const qty = rnd(2, 5), each = rnd(2, 9), price = qty * each * 100;
      return { pay: note(price), price, qty, each, unit: '$' };
    }
    // two or three different things: the total, or the change
    const tags = distinctPick(rnd(2, 3), 2, 15), price = sumOf(tags) * 100;
    return Math.random() < 0.4 ? { tags, price, total: true, unit: '$' } : { tags, price, pay: note(price), unit: '$' };
  }
  if (yr === 5) { // prices with a point ($3.45): two or three things, the total or the change from the next note up ($10, $20, $50)
    for (let t = 0; t < 100; t++) {
      const ctags = Array.from({ length: rnd(2, 3) }, () => rnd(1, 19) * 100 + rnd(1, 99)), price = sumOf(ctags);
      if (price % 100 === 0 || price >= 5000 || new Set(ctags).size < ctags.length) continue;
      return Math.random() < 0.4 ? { ctags, price, total: true, unit: '$.' } : { ctags, price, pay: [1000, 2000, 5000].find(n => n > price), unit: '$.' };
    }
  }
  const pay = pickOne([500, 1000, 2000]);
  return { pay, price: rnd(1, pay / 100 - 1) * 100 + rnd(1, 9) * 10, unit: '$c' };
}
// Make it (Money, Year 4, A7): "Make $5 and 80c". Every coin and note is a tile;
// each tap drops one into the tray above (tap one in the tray to take it out). The
// total is never shown; any way that adds up is right.
const TRAY_MAX = 12, MAKE_YRS = [2, 3, 4], MAKE_V =[10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];
const MAKE_TILES = MAKE_V.map(v => ({ html: `<span style="font-size:${isNote(v) ? 0.8 : 1.1}em;line-height:0">${moneySvg([v])}</span>`, label: v < 100 ? v + 'c' : '$' + v / 100, say: moneyWords(v), v }));
function makeItQ() {
  let target, right;
  for (let t = 0; t < 50; t++) {
    target = rnd(1, 49) * 100 + (Math.random() < 0.25 ? 0 : rnd(1, 9) * 10);
    right = []; let left = target;
    for (let i = MAKE_V.length - 1; i >= 0; i--) while (left >= MAKE_V[i]) { right.push(i); left -= MAKE_V[i]; }
    if (right.length <= 8) break;
  }
  const d = Math.floor(target / 100), c = target % 100, words = `Make $${d}${c ? ` and ${c}c` : ''}`;
  return { kind: 'tap', form: 'make', tray: true, target, top: words, tc: Math.max(words.length * 0.55, 7.6), th: 1.3 + 2.6, topf: 0.55, tiles: MAKE_TILES, cells: 5, right, say: `Make ${moneyWords(target)}.`, ans: `$${d}${c ? ` and ${c}c` : ''}` };
}
// Year 2 (D2b): coins only ("Make 70c", 30c to 90c) or notes only ("Make $35", $15 to $95 in fives),
// never an amount that is one coin or note; the tiles are just those five
function makeIt2Q() {
  const coins = Math.random() < 0.5, tiles = coins ? MAKE_TILES.slice(0, 5) : MAKE_TILES.slice(5), vs = tiles.map(t => t.v);
  let target;
  do target = coins ? rnd(3, 9) * 10 : rnd(3, 19) * 500; while (vs.includes(target));
  const right = []; let left = target;
  for (let i = vs.length - 1; i >= 0; i--) while (left >= vs[i]) { right.push(i); left -= vs[i]; }
  const words = coins ? `Make ${target}c` : `Make $${target / 100}`;
  return { kind: 'tap', form: 'make', yr: 2, tray: true, target, top: words, tc: Math.max(words.length * 0.55, 7.6), th: 1.3 + 2.6, topf: 0.55, tiles, cells: 5, right, say: `Make ${moneyWords(target)}.`, ans: coins ? target + 'c' : '$' + target / 100 };
}
// Year 3 (E1d): whole dollars, $6 to $199, with the $1 and $2 coins and all five notes
// (seven tiles, four across); never one coin or note, and a way to make it in 8 or fewer
function makeIt3Q() {
  const tiles = MAKE_TILES.slice(3), vs = tiles.map(t => t.v);
  let target, right;
  for (;;) {
    target = rnd(6, 199) * 100;
    if (vs.includes(target)) continue;
    right = []; let left = target;
    for (let i = vs.length - 1; i >= 0; i--) while (left >= vs[i]) { right.push(i); left -= vs[i]; }
    if (right.length <= 8) break;
  }
  const words = `Make $${target / 100}`;
  return { kind: 'tap', form: 'make', yr: 3, tray: true, target, top: words, tc: 7.6, th: 1.3 + 2.6, topf: 0.55, tiles, cells: 4, right, say: `Make ${moneyWords(target)}.`, ans: words.slice(5) };
}
function moneyQ(q, total) {
  if (q.unit === '$c') { const d = Math.floor(total / 100), c = total % 100; return { ...q, kind: 'money', two: true, parts: [d, c], ans: `$${d} and ${c}c` }; }
  if (q.unit === '$.') { const d = Math.floor(total / 100), c = total % 100; return { ...q, kind: 'money', two: true, dp: 2, parts: [d, c], ans: `$${d}.${String(c).padStart(2, '0')}` }; }
  return { ...q, kind: 'money', ans: q.unit === '$' ? total / 100 : total };
}
// ---- year-set sums: horizontal "7 + 5 = ___" in Years 1–2, stacked from
// Year 3 (column methods start in Year 3). Division is always printed across:
// the long-division bracket is a Year 5 written method (it stays in Sums).
function asQ(op, a, b, yr) {
  const ans = { '+': a + b, '-': a - b, '*': a * b, '/': a / b }[op];
  if (yr <= 2 || op === '/') return { kind: 'expr', text: `${a} ${SIGN[op]} ${b}`, say: `${a} ${WORD[op]} ${b}`, ans };
  return { kind: 'col', a, b, op, ans };
}
function addSubQ(op, yr) {
  if (yr === 0) return joinQ(op);
  for (let t = 0; t < 50; t++) {
    let a, b;
    if (yr === 1) { // within 20
      if (op === '+') { a = rnd(0, 10); b = rnd(0, 10); if (Math.random() < 0.2) [a, b] = [10, rnd(1, 9)]; }
      else { a = rnd(1, 20); b = rnd(0, Math.min(a, 10)); }
    } else if (yr === 2) { // facts to 20, then within 100 (32 + 2, 32 + 20); D1a: three one-digit numbers (7 + 3 + 6), tens facts (70 + 20), 100 + n (to 120)
      const k = pickOne(op === '+' ? ['fact', 'ones', 'tens', 'three', 'tenf', 'hund'] : ['fact', 'ones', 'tens', 'tenf', 'hund']);
      if (k === 'three') {
        const n = [rnd(2, 9), rnd(2, 9), rnd(1, 9)], text = n.join(' + ');
        return { kind: 'expr', text, say: n.join(' plus '), ans: sumOf(n) };
      }
      if (op === '+') {
        if (k === 'fact') { a = rnd(2, 10); b = rnd(2, 10); } else if (k === 'ones') { a = rnd(10, 89); b = rnd(1, 9); } else if (k === 'tens') { a = rnd(10, 80); b = rnd(1, 9) * 10; }
        else if (k === 'tenf') { a = rnd(1, 9) * 10; b = rnd(1, 9) * 10; }
        else { a = 100; b = rnd(1, 20); if (Math.random() < 0.4) [a, b] = [b, a]; }
        if (a + b > (k === 'hund' ? 120 : 100)) continue;
      } else {
        if (k === 'fact') { a = rnd(11, 20); b = rnd(2, 9); } else if (k === 'ones') { a = rnd(11, 99); b = rnd(1, 9); } else if (k === 'tens') { a = rnd(20, 99); b = rnd(1, Math.floor(a / 10)) * 10; }
        else if (k === 'tenf') { a = rnd(2, 10) * 10; b = rnd(1, a / 10 - 1) * 10; }
        else { a = 100 + rnd(1, 20); b = Math.random() < 0.5 ? 100 : a - 100; } // 107 − 100, 107 − 7
      }
    } else { // Year 3 within 1,000, Year 4 four digits, Year 5 five and six digits (or hundredths, across)
      if (yr === 5 && Math.random() < 0.35) return hundredthsQ(op);
      // Year 3 (E1b): a third are hundreds facts printed across (700 + 200, 900 − 300; 7 + 2 = 9 so 700 + 200 = 900)
      if (yr === 3 && Math.random() < 1 / 3) {
        const x = op === '+' ? rnd(1, 9) : rnd(2, 10), y = op === '+' ? rnd(1, 10 - x) : rnd(1, x - 1);
        if (op === '+' && x + y > 10) continue;
        return { kind: 'expr', text: `${x * 100} ${SIGN[op]} ${y * 100}`, say: `${x * 100} ${WORD[op]} ${y * 100}`, hund: true, ans: op === '+' ? (x + y) * 100 : (x - y) * 100 };
      }
      const big = yr === 3 ? [100, 999] : yr === 4 ? [1000, 9999] : [10000, 999999];
      a = rnd(...big); b = pickOne(yr === 3 ? [rnd(1, 9), rnd(10, 99), rnd(100, 999)] : yr === 4 ? [rnd(10, 99), rnd(100, 999), rnd(1000, 9999)] : [rnd(100, 9999), rnd(1000, 99999), rnd(10000, 999999)]);
      if (op === '+' && a + b > big[1]) continue;
      if (op === '-' && b > a) [a, b] = [b, a];
    }
    return asQ(op, a, b, yr);
  }
  return asQ(op, 5, 3, yr);
}
// Year 5: two decimal places, printed across ("1.31 + 0.22"), answered in two
// blanks round a printed point (q.dp = 2: 1.05 must be written 05 after the point).
// Values in hundredths; every number shown has a hundredths digit, the answer is never whole.
const hund = v => `${Math.floor(v / 100)}.${String(v % 100).padStart(2, '0')}`;
function hundredthsQ(op) {
  for (let t = 0; t < 50; t++) {
    let a = rnd(101, 999), b = rnd(11, Math.random() < 0.5 ? 99 : 999);
    if (a % 10 === 0 || b % 10 === 0) continue;
    if (op === '-' && b > a) [a, b] = [b, a];
    const s = op === '+' ? a + b : a - b;
    if (s % 100 === 0 || a === b) continue;
    const text = `${hund(a)} ${SIGN[op]} ${hund(b)}`;
    return decTwo(s, { form: 'expr', text, say: `${hund(a)} ${WORD[op]} ${hund(b)}`, dp: 2, parts: [Math.floor(s / 100), s % 100], ans: hund(s) });
  }
  return decTwo(153, { form: 'expr', text: '1.31 + 0.22', say: '1.31 plus 0.22', dp: 2, parts: [1, 53], ans: '1.53' });
}
// Year 5 division: the long-division bracket (its proper home) with a
// remainder, answered "__ r __" above the bar; about one in four comes out exact
// (she writes 0 after the r, or leaves it empty). Tables facts to 12, or up to
// four digits divided by one digit.
// Year 6 (big): always five digits divided by one digit (10000 to 99999).
function remQ(big) {
  const tbl = !big && Math.random() < 0.35;
  const d = tbl ? rnd(3, 12) : rnd(2, 9);
  const k = tbl ? rnd(2, 12) : big ? rnd(Math.ceil(10000 / d), Math.floor((99999 - d + 1) / d)) : rnd(11, Math.floor(9999 / d) - 1);
  const r = Math.random() < 0.25 ? 0 : rnd(1, d - 1), a = d * k + r;
  return { kind: 'div', a, b: d, op: '/', two: true, rem: true, parts: [k, r], ans: `${k} r ${r}` };
}
// Times bonds, Squares and cubes (Year 6): 7² = ___ (squares to 144), ☐² = 49,
// 3³ = ___ (cubes to 125). 1 is left out (1² and 1³ teach nothing).
function sqQ() {
  const f = pickOne(['sq', 'sq', 'root', 'root', 'cube']);
  if (f === 'cube') { const n = rnd(2, 5); return { kind: 'expr', sq: f, text: `${n}³`, say: `${n} cubed`, ans: n ** 3 }; }
  const n = rnd(2, 12);
  return f === 'sq' ? { kind: 'expr', sq: f, text: `${n}²`, say: `${n} squared`, ans: n * n }
    : { kind: 'bal', sq: f, text: `☐² = ${n * n}`, say: `What squared is ${n * n}?`, ans: n };
}
// Year 1 has no × or ÷ signs (those come in Year 2): pictures instead.
// Groups: g bags of k dots, how many altogether? Sharing: g·k dots shared
// between g empty bags, how many in each? Totals within 20.
function groupsQ(op) {
  let g, k;
  do { g = rnd(2, 5); k = rnd(2, 6); } while (g * k > 20);
  return op === '*'
    ? { kind: 'mgrp', form: 'groups', g, k, cap: `${g} bags of ${k}`, say: `${g} bags of ${k}. How many altogether?`, ans: g * k }
    : { kind: 'mgrp', form: 'share', g, k, cap: `${g * k} shared by ${g}`, say: `${g * k} shared between ${g}. How many in each?`, ans: k };
}
// a bag: a box with rounded corners; k dots inside in rows of two (an odd last one in the middle)
function bagSvg(x, y, k) {
  let s = `<rect x="${x}" y="${y}" width="22" height="32" rx="4" fill="none" stroke="currentColor" stroke-width="1"/>`;
  for (let i = 0; i < k; i++) {
    const row = Math.floor(i / 2), alone = i === k - 1 && k % 2;
    s += `<circle cx="${x + (alone ? 11 : i % 2 ? 15.5 : 6.5)}" cy="${y + 6 + row * 10}" r="3.5" fill="currentColor"/>`;
  }
  return s;
}
function groupsSvg(q) {
  const bagsW = q.g * 22 + (q.g - 1) * 6;
  if (q.form === 'groups') {
    let s = ''; for (let i = 0; i < q.g; i++) s += bagSvg(i * 28, 0, q.k);
    return `<svg ${emBox([-1, -1, bagsW + 2, 34], 0.05)}>${s}</svg>`;
  }
  // sharing: the dots in rows of ten (a small gap after five) above the empty bags
  const n = q.g * q.k, rows = Math.ceil(n / 10), dotsW = Math.min(n, 10) * 10 + (n > 5 ? 3 : 0), W = Math.max(dotsW, bagsW);
  let s = '';
  for (let i = 0; i < n; i++) { const c = i % 10; s += `<circle cx="${(W - dotsW) / 2 + 5 + c * 10 + (c >= 5 ? 3 : 0)}" cy="${5 + Math.floor(i / 10) * 10}" r="3.5" fill="currentColor"/>`; }
  const y0 = rows * 10 + 6;
  for (let i = 0; i < q.g; i++) s += bagSvg((W - bagsW) / 2 + i * 28, y0, 0);
  return `<svg ${emBox([-1, -1, W + 2, y0 + 34], 0.05)}>${s}</svg>`;
}
function mulDivQ(op, yr) {
  if (yr === 1) return groupsQ(op);
  // Year 6: any number × a two-digit number (542 × 12, stacked), five digits ÷ one digit with a remainder
  if (yr === 6) return op === '/' ? remQ(true) : asQ('*', Math.random() < 0.6 ? rnd(101, 999) : rnd(1001, 9999), rnd(11, 99), yr);
  if (yr === 5) { // tables to 12, four digits × one digit, two digits × two digits (stacked, room for two working rows); ÷ with remainders
    if (op === '/') return remQ();
    const k = pickOne(['table', 'big', 'two']);
    if (k === 'table') return asQ('*', rnd(2, 12), rnd(2, 12), yr);
    if (k === 'big') return asQ('*', rnd(1000, 9999), rnd(2, 9), yr);
    return asQ('*', rnd(12, 99), rnd(11, 99), yr);
  }
  const tables = { 2: [2, 5, 10], 3: [2, 3, 4, 5, 8, 10], 4: range(2, 10) }[yr];
  const t = pickOne(tables);
  let k = rnd(op === '*' && yr === 2 ? 0 : 1, 10);
  if (op === '*') {
    // from Year 3, sometimes a bigger number times a one-digit number (2 × 23, 4 × 125)
    if (yr >= 3 && Math.random() < 0.35) return asQ('*', yr === 3 ? rnd(11, 99) : rnd(11, 999), rnd(2, 9), yr);
    return yr <= 2 && Math.random() < 0.5 ? asQ('*', t, k, yr) : asQ('*', k, t, yr);
  }
  // from Year 3, sometimes a bigger number divided by a one-digit number (65 ÷ 5)
  if (yr >= 3 && Math.random() < 0.35) { const d = rnd(2, 9); k = rnd(11, Math.floor((yr === 3 ? 99 : 999) / d)); return asQ('/', d * k, d, yr); }
  return asQ('/', t * k, t, yr);
}
// ---- number patterns: five terms, one hidden
// Year 5: 11s and 12s, 1,000s to 100,000s, decimal steps (two blanks round a
// printed point), and counting back through 0 (a negative answer prints its
// minus sign before the line: she writes the size; the reader can't read a minus).
const negTxt = v => v < 0 ? `−${-v}` : String(v);
function seq5Q() {
  const k = pickOne(['times', 'big', 'dec', 'neg']);
  if (k === 'dec') { // in tenths: 3, 4.5, 6, 7.5; the hidden term always has tenths
    const step = pickOne([2, 3, 4, 5, 12, 15, 25]), start = rnd(0, 40);
    let terms = range(0, 4).map(i => start + i * step);
    if (Math.random() < 0.3) terms = terms.reverse();
    const hides = range(0, 4).filter(i => terms[i] % 10);
    if (!hides.length) return seq5Q();
    const hide = pickOne(hides), v = terms[hide];
    return decTwo(v, { form: 'seq', terms: terms.map(tenths), hide, say: terms.map((x, i) => i === hide ? 'what' : tenths(x)).join(', ') + '?' });
  }
  let step, start;
  if (k === 'times') { step = pickOne([11, 12]); start = rnd(0, 8) * step; }
  else if (k === 'big') { step = pickOne([1000, 10000, 100000]); start = step === 100000 ? rnd(0, 5) * 100000 + rnd(0, 99) * 1000 : rnd(0, 999999 - 4 * step); }
  else { step = pickOne([1, 2, 3, 5, 10, 25]); start = rnd(1, 3) * step + (step >= 5 ? 0 : rnd(0, step - 1)); } // back through zero
  // counting back: start is under 4 steps, so the last term is below 0
  let terms = range(0, 4).map(i => k === 'neg' ? start - i * step : start + i * step);
  if (k !== 'neg' && Math.random() < 0.35) terms = terms.reverse();
  // counting back through 0: the hidden term is one of the last two (often below 0)
  const hide = k === 'neg' ? pickOne([3, 4, 4]) : rnd(0, 4), ans = terms[hide];
  return { kind: 'seq', terms, hide, ans, neg: ans < 0, say: terms.map((v, i) => i === hide ? 'what' : v < 0 ? `minus ${-v}` : v).join(', ') + '?' };
}
// Year 6 (F1c): counting with negative numbers. Below 0 all the way (−6, −8, −10, or
// −14, −12, −10 forwards), or across 0 going up (−7, −4, −1, 2, 5) or down; any term can
// be hidden. As in Year 5 a negative answer prints its minus before the line.
function seq6Q() {
  const k = pickOne(['below', 'up', 'down']), step = pickOne([1, 2, 2, 3, 4, 5, 10]);
  let terms;
  if (k === 'below') {
    const s = step >= 5 ? -rnd(1, step === 10 ? 2 : 4) * step : -rnd(1, 12); // the term nearest 0 (never past −60)
    terms = range(0, 4).map(i => s - i * step);
    if (Math.random() < 0.5) terms = terms.reverse(); // forwards, up towards 0
  } else {
    const s = -(rnd(1, 3) * step + (step >= 5 ? 0 : rnd(0, step - 1))); // below 0, and 4 steps on is above 0
    terms = range(0, 4).map(i => s + i * step);
    if (k === 'down') terms = terms.reverse();
  }
  const hide = rnd(0, 4), ans = terms[hide];
  return { kind: 'seq', yr: 6, type: k, terms, hide, ans, neg: ans < 0, say: terms.map((v, i) => i === hide ? 'what' : v < 0 ? `minus ${-v}` : v).join(', ') + '?' };
}
function seqQ(yr) {
  if (yr === 0) return boxesQ();
  if (yr === 6) return seq6Q();
  if (yr === 5) return seq5Q();
  for (let t = 0; t < 60; t++) {
    let step, start, max;
    if (yr === 1) { max = 100; step = pickOne([1, 1, 1, 2, 10]); start = step === 1 ? rnd(0, 30) : step === 2 ? rnd(0, 15) * 2 : rnd(0, 5) * 10; }
    else if (yr === 2) { max = 120; step = pickOne([1, 2, 3, 5, 10]); start = step === 3 ? rnd(0, 30) * 3 : step === 1 ? rnd(85, 115) : rnd(0, 100); } // 1s: across 100 to 120, new in Year 2
    else if (yr === 4) {
      max = 10000;
      const k = pickOne(['times', 'times', 'big', 'mult']);
      if (k === 'mult') { // growing by multiplying: 3, 6, 12, 24...
        const r = pickOne([2, 2, 3]), st = rnd(1, r === 2 ? 9 : 4);
        let terms = range(0, 4).map(i => st * r ** i);
        const hide = rnd(1, 4);
        return { kind: 'seq', terms, hide, ans: terms[hide], mult: r, say: terms.map((v, i) => i === hide ? 'what' : v).join(', ') + '?' };
      }
      if (k === 'times') { step = pickOne([6, 7, 9, 25, 50]); start = rnd(0, 8) * step; }
      else { step = pickOne([10, 100, 1000]); start = rnd(0, 10000 - 4 * step); }
    } else {
      max = 1000;
      const k = pickOne(['times', 'times', 'big', 'grow']);
      if (k === 'times') { step = pickOne([2, 3, 4, 5, 8]); start = rnd(0, 8) * step; }
      else if (k === 'big') { step = pickOne([10, 100]); start = rnd(0, step === 10 ? 950 : 500); }
      else { step = rnd(3, 12); start = rnd(1, 40); } // a growing pattern: add the same each time
    }
    let terms = range(0, 4).map(i => start + i * step);
    if (terms[4] > max) continue;
    if (Math.random() < (yr === 1 ? 0.25 : 0.35)) terms = terms.reverse(); // counting back
    const hide = yr === 1 && Math.random() < 0.7 ? 4 : rnd(0, 4);
    return { kind: 'seq', terms, hide, ans: terms[hide], say: terms.map((v, i) => i === hide ? 'what' : v).join(', ') + '?' };
  }
  return { kind: 'seq', terms: [1, 2, 3, 4, 5], hide: 4, ans: 5, say: '1, 2, 3, 4, what?' };
}
// ---- doubles and halves: Year 1 has dots (n | n more, or 2n split down the middle)
function halvesSvg(n, emptyRight) {
  const rows = Math.ceil(n / 2), H = rows * 10, E = 0.09;
  let s = `<svg viewBox="-1 -1 54 ${H + 2}" style="width:${(54 * E).toFixed(2)}em;height:${((H + 2) * E).toFixed(2)}em">`;
  for (let i = 0; i < n; i++) {
    const x = 5 + (i % 2) * 10, y = 5 + Math.floor(i / 2) * 10;
    s += `<circle cx="${x}" cy="${y}" r="3.6" fill="currentColor"/>`;
    s += emptyRight ? `<circle cx="${x + 32}" cy="${y}" r="3.3" fill="none" stroke="currentColor" stroke-width=".7" stroke-dasharray="1.4 1.1"/>` : `<circle cx="${x + 32}" cy="${y}" r="3.6" fill="currentColor"/>`;
  }
  return s + `<line x1="26" y1="-1" x2="26" y2="${H + 1}" stroke="currentColor" stroke-width="1" stroke-dasharray="2.5 2"/></svg>`;
}
function dblQ(yr, kinds) {
  const dbl = pickOne(kinds) === 'double';
  const n = yr === 1 ? rnd(1, 5) : yr === 2 ? rnd(2, 10) : yr === 3 ? (Math.random() < 0.5 ? rnd(2, 9) * 10 : rnd(11, 49))
    : Math.random() < 0.5 ? rnd(11, 99) * 5 : rnd(51, 499); // Year 4: three digits (double 125, half of 360)
  const cap = dbl ? `double ${n}` : `half of ${2 * n}`, ans = dbl ? 2 * n : n;
  return yr === 1 ? { kind: 'dpic', n, dbl, cap, say: cap, ans } : { kind: 'expr', text: cap, say: cap, ans };
}
// ---- story sums: short word problems about animals, read aloud at age 5
const CRITTERS = [['Ty the cat', 'cats', 'fish', 'eats'], ['A dog', 'dogs', 'bones', 'buries'], ['A bird', 'birds', 'seeds', 'eats'], ['A frog', 'frogs', 'flies', 'eats'],
  ['A squirrel', 'squirrels', 'nuts', 'hides'], ['A rabbit', 'rabbits', 'carrots', 'eats'], ['A monkey', 'monkeys', 'bananas', 'eats'], ['A hen', 'hens', 'eggs', 'gives away']];
const STORY_KIND = { add: 'addsub', sub: 'addsub', compare: 'addsub', need: 'addsub', two: 'addsub', groups: 'muldiv', share: 'muldiv', recipe: 'muldiv', scale: 'muldiv', up: 'muldiv', down: 'muldiv', left: 'muldiv' };
// Year 6 remainder stories, where the story decides what to do with the remainder:
// up (everyone must fit: one more), down (only full ones count), left (the remainder itself).
// Each is (S, things, n, k) => [text, unit]; n always comes before k in the words.
const REM_STORIES = {
  up: [
    (S, th, n, k) => [`${n} children are going on a trip. A van holds ${k} children. How many vans do they need?`, 'vans'],
    (S, th, n, k) => [`${n} people want to cross a river. A boat holds ${k} people. How many trips does the boat make?`, 'trips'],
    (S, th, n, k) => [`${S} has ${n} ${th}. A box holds ${k}. How many boxes does it need for all of them?`, 'boxes'],
  ],
  down: [
    (S, th, n, k) => [`${S} has ${n} ${th}. It puts ${k} in each box. How many boxes are full?`, 'boxes'],
    (S, th, n, k) => [`A ribbon is ${n} cm long. Each bow needs ${k} cm. How many bows can be made?`, 'bows'],
    (S, th, n, k) => [`${S} has ${n} dollars. A ticket costs ${k} dollars. How many tickets can it buy?`, 'tickets'],
  ],
  left: [(S, th, n, k) => [`${S} has ${n} ${th}. It puts ${k} in each bag. How many are left over?`, th]],
};
// Year 4 recipe stories: [thing made (one, many), ingredient, unit]
const BAKES = [['cake', 'cakes'], ['pizza', 'pizzas'], ['loaf of bread', 'loaves of bread']];
const BATCHES = ['muffins', 'pancakes', 'cookies', 'biscuits'];
const INGREDIENTS = [['flour', 'grams'], ['sugar', 'grams'], ['butter', 'grams'], ['milk', 'mL'], ['water', 'mL']];
function storyQ(y, kinds) {
  // Year 6: + − stories as Year 4 (within 10,000); × ÷ are remainder stories
  const yr = y === 6 ? 4 : y;
  const pool = (y === 6 ? ['add', 'sub', 'compare', 'need', 'two', 'up', 'down', 'left', 'up', 'down'] : yr === 1 ? ['add', 'sub', 'groups', 'share'] : yr === 4 ? ['add', 'sub', 'compare', 'need', 'two', 'groups', 'share', 'recipe', 'scale']
    : ['add', 'sub', 'compare', 'need', 'two', 'groups', 'share']).filter(x => kinds.includes(STORY_KIND[x]));
  for (let t = 0; t < 60; t++) {
    const [S, many, th, verb] = pickOne(CRITTERS), type = pickOne(pool);
    if (REM_STORIES[type]) { // never comes out exact, so the story has to decide
      const k = rnd(3, 12), q = rnd(4, 25), r = rnd(1, k - 1), n = k * q + r;
      const [text, unit] = pickOne(REM_STORIES[type])(S, th, n, k);
      const ans = type === 'up' ? q + 1 : type === 'down' ? q : r;
      if (ans < 2) continue;
      return { kind: 'story', type, text, unit, say: text, ans };
    }
    const lo = [0, 3, 10, 100, 1000][yr], hi = [0, 20, 100, 1000, 10000][yr];
    let text, ans, a, b, c;
    if (type === 'add') { a = rnd(lo, hi - 2); b = rnd(1, Math.min(hi - a, yr === 1 ? 10 : hi)); text = `${S} has ${a} ${th}. It finds ${b} more. How many ${th} now?`; ans = a + b; }
    else if (type === 'sub') { a = rnd(Math.max(lo, 4), hi); b = rnd(1, a - 2); text = `${S} has ${a} ${th}. It ${verb} ${b}. How many ${th} are left?`; ans = a - b; }
    else if (type === 'compare') { a = rnd(Math.max(lo, 4), hi); b = rnd(1, a - 2); text = `${S} has ${a} ${th}. Its friend has ${b} ${th}. How many more does it have?`; ans = a - b; }
    else if (type === 'need') { c = rnd(lo + 3, hi); a = rnd(1, c - 2); text = `${S} has ${a} ${th}. It wants ${c}. How many more does it need?`; ans = c - a; }
    else if (type === 'two') { // two steps: within 20 in Year 2, 100 in Year 3, 1,000 in Year 4
      const top = [0, 0, 20, 100, 1000][yr];
      a = rnd(3, top - 5); b = rnd(1, top - a); c = rnd(1, a + b - 2);
      text = `${S} has ${a} ${th}. It finds ${b} more, then ${verb} ${c}. How many ${th} now?`; ans = a + b - c;
    } else if (type === 'recipe' || type === 'scale') { // Year 4 recipes: double, halve, × 3, × 4
      const [ing, unit] = pickOne(INGREDIENTS);
      if (type === 'recipe') {
        const [one, many] = pickOne(BAKES), per = pickOne([25, 50, 75, 100, 125, 150, 200, 250, 300, 400, 500]), k = rnd(2, 4);
        text = `A ${one} needs ${per} ${unit} of ${ing}. ${S} makes ${k} ${many}. How many ${unit}?`; ans = per * k;
      } else {
        const m = pickOne([6, 8, 10, 12]), f = pickOne([0.5, 2, 3, 4]), amt = pickOne([100, 120, 200, 240, 300, 400, 500, 600]), what = pickOne(BATCHES);
        text = `A recipe for ${m} ${what} needs ${amt} ${unit} of ${ing}. ${S} makes ${m * f} ${what}. How many ${unit}?`; ans = amt * f;
      }
      return { kind: 'story', type, text, unit, say: text.replace(/mL/g, 'millilitres'), ans };
    } else {
      // Year 4: all tables, and sometimes a bigger group (6 bags of 24)
      const big = yr === 4 && Math.random() < 0.35;
      const g = big ? rnd(11, 30) : pickOne(yr === 4 ? range(2, 10) : yr === 3 ? [2, 3, 4, 5, 8, 10] : [2, 5, 10]);
      const k = big ? rnd(2, 9) : rnd(2, yr === 1 ? Math.floor(20 / g) : 10);
      if (type === 'groups') { text = `There are ${k} bags with ${g} ${th} in each. How many ${th}?`; ans = k * g; }
      else { text = `${g * k} ${th} are shared equally by ${k} ${many}. How many ${th} does each get?`; ans = g; }
    }
    if (ans < 2 || !Number.isInteger(ans)) continue;
    return { kind: 'story', type, text, unit: th, say: text, ans };
  }
  return { kind: 'story', type: 'add', text: 'A dog has 3 bones. It finds 2 more. How many bones now?', unit: 'bones', say: 'A dog has 3 bones. It finds 2 more. How many bones now?', ans: 5 };
}
// ---- Graphs, Shapes, Rulers: plain pictures with block colours where colour
// does a job (graph categories are colours, so a non-reader can match them)
const BLOCK = { red: '#e04b4b', blue: '#3f74d6', green: '#3aa255', yellow: '#f2c230', purple: '#8c55c9' };
const INK = '#111';
const svgText = (x, y, t, fs, anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}" dominant-baseline="central" font-size="${fs}" font-weight="700" fill="${INK}" font-family="system-ui, sans-serif">${t}</text>`;
// a colour in a question: a circle when she is counting circles (Sam), else a square
const swatch = (nm, round) => `<span class="sw${round ? ' round' : ''}" style="background:${BLOCK[nm]}"></span>`;
const emBox = (vb, E) => { const [, , w, h] = vb; return `viewBox="${vb.join(' ')}" style="width:${(w * E).toFixed(2)}em;height:${(h * E).toFixed(2)}em"`; };
const shuffled = a => [...a].sort(() => Math.random() - 0.5);
const distinctPick = (k, lo, hi) => shuffled(range(lo, hi)).slice(0, k);

// Graphs. Year 1 picture graph (dots in columns), Year 2 tally chart or
// picture graph, Year 3 bar graph with a scale in 2s, 5s or 10s.
// Year 4: a dot plot of a number (pets, books read) from 0 to 6
const DOT_TOPICS = [
  { name: 'Pets', one: v => `How many have ${v} ${v === 1 ? 'pet' : 'pets'}?`, mode: 'Most common number of pets?', max: 'Most pets anyone has?', min: 'Fewest pets anyone has?' },
  { name: 'Books read', one: v => `How many read ${v} ${v === 1 ? 'book' : 'books'}?`, mode: 'Most common number of books?', max: 'Most books anyone read?', min: 'Fewest books anyone read?' },
];
// The values run from lo to hi (dots at both ends). The tallest stack is never
// at the biggest value, so "the most pets anyone has" (a value) and "the most
// common number of pets" (how many had it) have different answers.
function dotPlotQ() {
  const ti = rnd(0, DOT_TOPICS.length - 1), T = DOT_TOPICS[ti];
  for (let t = 0; t < 80; t++) {
    const lo = rnd(0, 2), hi = rnd(4, 6);
    const counts = range(0, 6).map(v => v < lo || v > hi ? 0 : v === lo || v === hi ? rnd(1, 7) : rnd(0, 7));
    const mx = Math.max(...counts);
    if (counts.filter(n => n === mx).length > 1 || sumOf(counts) < 8 || counts.indexOf(mx) === hi) continue; // one clear most common
    const ask = pickOne(['one', 'one', 'mode', 'all', 'max', 'min', 'range']), q = { kind: 'graph', type: 'dot', topic: ti, counts, ask, of: [] };
    if (ask === 'one') { const v = rnd(0, 6); return { ...q, v, cap: T.one(v), say: T.one(v), ans: counts[v] }; }
    if (ask === 'mode') return { ...q, cap: T.mode, say: T.mode, ans: counts.indexOf(mx) };
    if (ask === 'max') return { ...q, cap: T.max, say: T.max, ans: hi };
    if (ask === 'min') return { ...q, cap: T.min, say: T.min, ans: lo };
    if (ask === 'range') return { ...q, cap: 'How spread out?<br>Biggest take away smallest', capLen: 26, say: 'How spread out is it? Take the smallest number away from the biggest.', ans: hi - lo };
    return { ...q, cap: 'How many altogether?', say: 'How many dots altogether?', ans: sumOf(counts) };
  }
  return dotPlotQ();
}
// Year 5 (C4a): a clustered bar graph (three days, two colours side by side, a key)
// or a grouped table (long jump or throw in bands, how many in each)
const CBAR_TOPICS = [['cats', 'dogs'], ['apples', 'pears'], ['buses', 'cars'], ['boys', 'girls']];
const CBAR_DAYS = [['Mon', 'Monday'], ['Tue', 'Tuesday'], ['Wed', 'Wednesday'], ['Thu', 'Thursday'], ['Fri', 'Friday']];
const GTAB_TOPICS = [
  { name: 'Long jump (m)', w: 1, verb: 'jumped', unit: 'm', unitSay: 'metres' },
  { name: 'Throw (m)', w: 5, verb: 'threw', unit: 'm', unitSay: 'metres' },
];
const gtabBand = (w, i) => `${i * w} – ${i * w + w - 1}.99`;
function graph5Q() {
  if (Math.random() < 0.4) { // grouped table: four bands, how many below a cut, at or above it, or altogether
    const T = GTAB_TOPICS[rnd(0, 1)], counts = range(0, 3).map(() => rnd(1, 9)), ask = pickOne(['less', 'less', 'more', 'all']);
    const q = { kind: 'graph', type: 'gtab', topic: GTAB_TOPICS.indexOf(T), counts, ask, of: [] };
    if (ask === 'all') return { ...q, cap: `How many ${T.verb}<br>altogether?`, capLen: 16, say: `How many ${T.verb} altogether?`, ans: sumOf(counts) };
    const cut = rnd(1, 3), v = cut * T.w;
    if (ask === 'less') return { ...q, cut, cap: `How many ${T.verb}<br>less than ${v} ${T.unit}?`, capLen: 16, say: `How many ${T.verb} less than ${v} ${T.unitSay}?`, ans: sumOf(counts.slice(0, cut)) };
    return { ...q, cut, cap: `How many ${T.verb}<br>${v} ${T.unit} or more?`, capLen: 16, say: `How many ${T.verb} ${v} ${T.unitSay} or more?`, ans: sumOf(counts.slice(cut)) };
  }
  // clustered bars: two colours for each of three days in a row, a scale in 2s, 5s or 10s
  const words = pickOne(CBAR_TOPICS), [ca, cb] = shuffled(Object.keys(BLOCK)).slice(0, 2), d0 = rnd(0, 2), days = CBAR_DAYS.slice(d0, d0 + 3);
  const step = pickOne([2, 5, 10]), ask = pickOne(['more', 'all', 'which']);
  for (let t = 0; t < 200; t++) {
    const groups = days.map(() => [rnd(1, 6) * step, rnd(1, 6) * step]);
    if (groups.some(([a, b]) => a === b)) continue;
    const q = { kind: 'graph', type: 'cbar', step, keys: [{ nm: ca, w: words[0] }, { nm: cb, w: words[1] }], days: days.map(d => d[0]), groups, ask };
    if (ask === 'which') { // exactly one day with more of one colour than the other
      const ia = rnd(0, 1), ib = 1 - ia, hits = groups.map((g, i) => g[ia] > g[ib] ? i : -1).filter(i => i >= 0);
      if (hits.length !== 1) continue;
      const A = q.keys[ia], B = q.keys[ib], right = hits[0], svg = graphSvg(q), [, pw, ph] = svg.match(/width:([\d.]+)em;height:([\d.]+)em/).map(Number);
      // the words beside the graph (three short lines), so the graph can be big
      const tw = `Which day<br>has more<br>${swatch(A.nm)} than ${swatch(B.nm)}?`;
      return {
        ...q, kind: 'tap', form: 'graph', of: [A.nm, B.nm], top: `<span class="tpic" style="flex-direction:row;gap:.4em"><span class="tw" style="text-align:left">${tw}</span>${svg}</span>`,
        tc: pw + 4.4, th: ph, topf: 0.6, right,
        tiles: days.map(([d, full]) => ({ html: `<span style="font-size:.6em">${d}</span>`, label: d, say: full })),
        say: `Which day has more ${A.w} than ${B.w}?`, ans: days[right][0],
      };
    }
    if (ask === 'all') { const i = rnd(0, 1), K = q.keys[i]; return { ...q, of: [K.nm], cap: `How many ${swatch(K.nm)}<br>altogether?`, capLen: 12, say: `How many ${K.w} altogether?`, ans: sumOf(groups.map(g => g[i])) }; }
    const gi = rnd(0, 2), [a, b] = groups[gi], big = a > b ? 0 : 1, A = q.keys[big], B = q.keys[1 - big];
    return { ...q, gi, of: [A.nm, B.nm], cap: `${days[gi][0]}: how many more<br>${swatch(A.nm)} than ${swatch(B.nm)}?`, capLen: 18, say: `On ${days[gi][1]}, how many more ${A.w} than ${B.w}?`, ans: Math.abs(a - b) };
  }
  return graph5Q();
}
// Year 6 (F2d). Graphs: a line graph over Monday to Friday, read a day, "How much did it
// change from Monday to Friday?" (always the size of the change) or tap the trend.
// Mean and range: four to six numbers on a strip, the mean always whole.
const LINE_TOPICS = [
  { name: 'Carrots, 1 kg ($)', unit: 'dollars', what: 'price', step: [1], say: 'dollars' },
  { name: 'Midday temperature (°C)', unit: '°C', what: 'temperature', step: [2, 5], say: 'degrees' },
  { name: 'Visitors to the zoo', unit: '', what: 'number', step: [5, 10, 20], say: 'visitors' },
];
const DAY5 = CBAR_DAYS.slice(0, 5), TREND_TILES = [['going up', 'going<br>up'], ['going down', 'going<br>down'], ['no trend', 'no<br>trend']].map(([w, h]) => ({ html: h, label: w, say: w }));
function lineVals(trend) { // five heights, 1 to 7 squares
  for (;;) {
    const v = range(0, 4).map(() => rnd(1, 7)), d = range(1, 4).map(i => v[i] - v[i - 1]);
    if (trend === 2 ? d.every(x => x) && d.slice(1).every((x, i) => Math.sign(x) !== Math.sign(d[i])) && Math.abs(v[4] - v[0]) <= 1 : trend === 1 ? d.every(x => x < 0) : d.every(x => x > 0)) return v;
  }
}
function graph6Q(kinds) {
  const ks = (kinds || []).filter(k => k === 'graph' || k === 'mean');
  if (pickOne(ks.length ? ks : ['graph', 'mean']) === 'mean') {
    const ask = pickOne(['mean', 'mean', 'range']);
    let nums; do nums = range(1, rnd(4, 6)).map(() => rnd(1, 20)); while (sumOf(nums) % nums.length || new Set(nums).size < 3);
    return { kind: 'graph', type: 'strip', nums, ask, cap: `What is the ${ask}?`, say: `${nums.join(', ')}. What is the ${ask}?`, ans: ask === 'mean' ? sumOf(nums) / nums.length : Math.max(...nums) - Math.min(...nums) };
  }
  const topic = rnd(0, LINE_TOPICS.length - 1), T = LINE_TOPICS[topic], step = pickOne(T.step), ask = pickOne(['read', 'change', 'change', 'trend']), trend = rnd(0, 2);
  const vals = ask === 'trend' ? lineVals(trend) : range(0, 4).map(() => rnd(1, 7)), q = { kind: 'graph', type: 'line', topic, step, vals, ask };
  if (ask === 'trend') {
    const svg = graphSvg(q), [, pw, ph] = svg.match(/width:([\d.]+)em;height:([\d.]+)em/).map(Number);
    return { ...q, kind: 'tap', form: 'graph', top: `<span class="tpic">${svg}</span>`, tc: pw, th: ph, topf: 0.62, wrap: 3, tiles: TREND_TILES, right: trend, say: `Look at the ${T.what} from Monday to Friday. Which is it?`, ans: TREND_TILES[trend].label };
  }
  if (ask === 'read') { const i = rnd(0, 4); return { ...q, i, unit: T.unit, cap: `How ${topic === 1 ? 'warm' : topic === 0 ? 'much' : 'many'} on ${DAY5[i][0]}?`, say: `What was the ${T.what} on ${DAY5[i][1]}, in ${T.say}?`, ans: vals[i] * step }; }
  let i, j; do { i = rnd(0, 3); j = Math.random() < 0.6 ? 4 : rnd(i + 1, 4); } while (j <= i);
  if (vals[i] === vals[j]) vals[j] += vals[j] < 7 ? 1 : -1;
  return { ...q, i, j, unit: T.unit, cap: `How much did it change<br>from ${DAY5[i][0]} to ${DAY5[j][0]}?`, capLen: 23, say: `How much did the ${T.what} change from ${DAY5[i][1]} to ${DAY5[j][1]}, in ${T.say}?`, ans: Math.abs(vals[i] - vals[j]) * step };
}
function graph6Svg(q) {
  const line = (x1, y1, x2, y2, w = 0.6, c = INK) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}"/>`;
  if (q.type === 'line') {
    const DX = 19, DY = 9, H = 7 * DY, W = 4 * DX + 12, X = i => 6 + i * DX, Y = v => H - v * DY;
    let s = svgText(W / 2 - 4, -8, LINE_TOPICS[q.topic].name, 7.8);
    for (let v = 0; v <= 7; v++) s += line(0, Y(v), W, Y(v), v ? 0.4 : 1, v ? '#aaa' : INK) + svgText(-3, Y(v), v * q.step, 7.8, 'end');
    s += line(0, 0, 0, H, 1);
    DAY5.forEach((d, i) => { s += line(X(i), H, X(i), H + 2.5, 1) + svgText(X(i), H + 8.5, d[0], 7.8); });
    s += `<polyline points="${q.vals.map((v, i) => `${X(i)},${Y(v)}`).join(' ')}" fill="none" stroke="${BLOCK.blue}" stroke-width="2" stroke-linejoin="round"/>` + q.vals.map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="2.6" fill="${BLOCK.blue}" stroke="${INK}" stroke-width=".7"/>`).join('');
    return `<svg ${emBox([-18, -13, W + 20, H + 27], 0.074)}>${s}</svg>`;
  }
  if (q.type === 'strip') {
    const w = 15, W = q.nums.length * w;
    return `<svg ${emBox([-1, -1, W + 2, 16], 0.085)}><rect x="0" y="0" width="${W}" height="14" fill="#fff" stroke="${INK}" stroke-width=".9"/>${q.nums.map((n, i) => (i ? line(i * w, 0, i * w, 14) : '') + svgText((i + 0.5) * w, 7.3, n, 8.5)).join('')}</svg>`;
  }
  if (q.type === 'out') return `<svg ${emBox([-31, -31, 62, 62], 0.065)}>${chanceThing(q.thing, q.n)}</svg>`;
  if (q.type === 'xy') { // the rule's table: x over y
    const w = 16, h = 13, W = 6 * w;
    let s = `<rect x="0" y="0" width="${w}" height="${2 * h}" fill="#eee"/>` + svgText(w / 2, h / 2, 'x', 8.5) + svgText(w / 2, h * 1.5, 'y', 8.5);
    q.ys.forEach((y, i) => { s += line((i + 1) * w, 0, (i + 1) * w, 2 * h) + svgText((i + 1.5) * w, h / 2, i, 8.5) + (i === q.empty ? '' : svgText((i + 1.5) * w, h * 1.5, i === q.hide ? '?' : y, i === q.hide ? 10 : 8.5)); });
    return `<svg ${emBox([-1, -1, W + 2, 2 * h + 2], 0.078)}>${s}${line(0, h, W, h)}<rect x="0" y="0" width="${W}" height="${2 * h}" fill="none" stroke="${INK}" stroke-width=".9"/></svg>`;
  }
  // bus timetable: stops down, buses across
  const w0 = 32, w = 25, h = 13, W = w0 + 3 * w, H = 4 * h, tm = x => `${Math.floor(x / 60)}:${pad2(x % 60)}`;
  let s = `<rect x="0" y="0" width="${W}" height="${h}" fill="#eee"/>` + svgText(w0 / 2, h / 2, 'Bus', 7);
  NTH.forEach((t, b) => { s += line(w0 + b * w, 0, w0 + b * w, H) + svgText(w0 + (b + 0.5) * w, h / 2, t, 7); });
  q.stops.forEach((t, r) => { s += line(0, (r + 1) * h, W, (r + 1) * h) + svgText(3, (r + 1.5) * h, t, 7.2, 'start') + q.times.map((c, b) => svgText(w0 + (b + 0.5) * w, (r + 1.5) * h, tm(c[r]), 7.6)).join(''); });
  return `<svg ${emBox([-1, -1, W + 2, H + 2], 0.076)}>${s}<rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="${INK}" stroke-width=".9"/></svg>`;
}
function graphQ(yr, kinds) {
  if (yr >= 6) return graph6Q(kinds);
  if (yr === 5) return graph5Q();
  if (yr === 4) return dotPlotQ();
  const names = shuffled(Object.keys(BLOCK)).slice(0, yr === 1 ? 3 : 4);
  let type, step = 1, counts;
  if (yr === 1) { // a picture graph in columns; "how many ●?" written, or tap the colour with the most / least
    const cs = distinctPick(3, 1, 8), cats = names.map((nm, i) => ({ nm, n: cs[i] }));
    const ask = pickOne(['one', 'one', 'most', 'least']);
    if (ask === 'one') { const c = pickOne(cats); return { kind: 'graph', type: 'col', step, cats, ask, of: [c.nm], cap: `How many ${swatch(c.nm, true)}?`, capLen: 11, say: `How many ${c.nm}?`, ans: c.n }; }
    return graphTapQ('col', cats, ask);
  }
  // Year 2 (D1b): a tally chart, a picture graph, or a dot plot of the colours (dots stacked over each square)
  if (yr === 2) { type = pickOne(['tally', 'pic', 'cdot']); counts = type === 'tally' ? distinctPick(4, 2, 20) : distinctPick(4, 1, 10); }
  else { type = 'bar'; step = pickOne([2, 5, 10]); counts = distinctPick(4, 1, 6).map(x => x * step); }
  const cats = names.map((nm, i) => ({ nm, n: counts[i] }));
  // Years 2 and 3 (E2a): about 2 in 5 are a tap card, the colour with the most / least
  const ask = pickOne(yr === 2 ? ['one', 'more', 'more', 'most', 'least'] : ['one', 'more', 'all', 'most', 'least']);
  if (ask === 'most' || ask === 'least') return graphTapQ(type, cats, ask, step);
  const q = { kind: 'graph', type, step, cats, ask }, round = type === 'pic';
  if (ask === 'one') { const c = pickOne(cats); return { ...q, of: [c.nm], cap: `How many ${swatch(c.nm, round)}?`, capLen: 11, say: `How many ${c.nm}?`, ans: c.n }; }
  if (ask === 'more') {
    const [a, b] = shuffled(cats).slice(0, 2).sort((x, y) => y.n - x.n);
    return { ...q, of: [a.nm, b.nm], cap: `How many more ${swatch(a.nm, round)} than ${swatch(b.nm, round)}?`, capLen: 22, say: `How many more ${a.nm} than ${b.nm}?`, ans: a.n - b.n };
  }
  return { ...q, of: [], cap: 'How many altogether?', capLen: 20, say: 'How many altogether?', ans: sumOf(counts) };
}
// "Which has the most?" / "least?" over the graph (Years 1 to 3): tap its colour square
function graphTapQ(type, cats, ask, step = 1) {
  const ns = cats.map(c => c.n), right = ns.indexOf((ask === 'most' ? Math.max : Math.min)(...ns));
  const svg = graphSvg({ type, cats, step }), [, pw, ph] = svg.match(/width:([\d.]+)em;height:([\d.]+)em/).map(Number), words = `Which has the ${ask}?`;
  return {
    kind: 'tap', form: 'graph', type, step, cats, ask, of: [], top: `<span class="tpic"><span class="tw">${words}</span>${svg}</span>`,
    tc: Math.max(pw, words.length * 0.45), th: ph + 0.9, topf: 0.66, tiles: GRAPH_TILES(cats), right, say: words, ans: cats[right].nm,
  };
}
// tap the colour: tiles are the graph's colour squares, spoken by colour name
const GRAPH_TILES =cats => cats.map(c => ({ html: `<span class="tsw" style="background:${BLOCK[c.nm]}"></span>`, label: c.nm, say: c.nm }));
function graphSvg(q) {
  if (['line', 'strip', 'xy', 'bus', 'out'].includes(q.type)) return graph6Svg(q);
  const C = q.cats, sw = (x, y, nm, s = 10) => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="1.2" fill="${BLOCK[nm]}" stroke="${INK}" stroke-width=".7"/>`;
  if (q.type === 'gtab') { // a table: the band, then how many, ruled like a printed table
    const T = GTAB_TOPICS[q.topic], RH = 12, W1 = 52, W2 = 36, W = W1 + W2, H = RH * (q.counts.length + 1);
    let s = `<rect x="0" y="0" width="${W}" height="${RH}" fill="#eee"/>` + svgText(W1 / 2, RH / 2, T.name, 6.5) + svgText(W1 + W2 / 2, RH / 2, 'How many', 6.5);
    q.counts.forEach((n, i) => { const y = RH * (i + 1.5); s += svgText(W1 / 2, y, gtabBand(T.w, i), 7) + svgText(W1 + W2 / 2, y, n, 7.5); });
    for (let i = 1; i <= q.counts.length; i++) s += `<line x1="0" y1="${RH * i}" x2="${W}" y2="${RH * i}" stroke="${INK}" stroke-width=".6"/>`;
    s += `<line x1="${W1}" y1="0" x2="${W1}" y2="${H}" stroke="${INK}" stroke-width=".6"/><rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="${INK}" stroke-width="1"/>`;
    return `<svg ${emBox([-1, -1, W + 2, H + 2], 0.075)}>${s}</svg>`;
  }
  if (q.type === 'cbar') { // clustered bars: a pair for each day, the key above
    const top = 6 * q.step, PH = 60, uy = PH / top, ax = 16, BW = 10, GS = 28, W = ax + 5 + q.days.length * GS;
    let s = '';
    for (let v = 0; v <= top; v += q.step) {
      const y = PH - v * uy;
      if (v) s += `<line x1="${ax}" y1="${y}" x2="${W}" y2="${y}" stroke="#cfcfcf" stroke-width=".6"/>`;
      s += svgText(ax - 3, y, v, 6.5, 'end');
    }
    q.groups.forEach((g, i) => {
      const x = ax + 5 + i * GS;
      g.forEach((n, j) => { s += `<rect x="${x + j * BW}" y="${PH - n * uy}" width="${BW}" height="${n * uy}" fill="${BLOCK[q.keys[j].nm]}" stroke="${INK}" stroke-width=".8"/>`; });
      s += svgText(x + BW, PH + 6, q.days[i], 6.5);
    });
    s += `<path d="M${ax} -2V${PH}H${W}" fill="none" stroke="${INK}" stroke-width="1"/>`;
    let kx = ax + 2; // the key: a square and its word for each colour
    q.keys.forEach(k => { s += sw(kx, -17, k.nm, 7) + svgText(kx + 9, -13.5, k.w, 6.5, 'start'); kx += 12 + k.w.length * 3.8; });
    return `<svg ${emBox([0, -19, W + 2, PH + 31], 0.06)}>${s}</svg>`;
  }
  if (q.type === 'dot') { // dots stacked over a 0–6 number line, the topic under it
    const top = Math.max(...q.counts), base = top * 10 + 2;
    let s = `<line x1="0" y1="${base}" x2="${7 * 16}" y2="${base}" stroke="${INK}" stroke-width="1"/>`;
    q.counts.forEach((n, v) => {
      const x = 8 + v * 16;
      s += `<line x1="${x}" y1="${base}" x2="${x}" y2="${base + 3}" stroke="${INK}" stroke-width="1"/>` + svgText(x, base + 9, v, 7.5);
      for (let k = 0; k < n; k++) s += `<circle cx="${x}" cy="${base - 5 - k * 10}" r="4.2" fill="${BLOCK.blue}" stroke="${INK}" stroke-width=".7"/>`;
    });
    s += svgText(7 * 8, base + 19, DOT_TOPICS[q.topic].name, 7.5);
    return `<svg ${emBox([-2, -1, 7 * 16 + 4, base + 26], 0.05)}>${s}</svg>`;
  }
  if (q.type === 'col') { // Year 1: a column of same-size circles for each colour, standing on a line, its square under it
    const top = Math.max(...C.map(c => c.n)), B = top * 11 + 1, W = 20 + (C.length - 1) * 18;
    let s = `<line x1="0" y1="${B}" x2="${W}" y2="${B}" stroke="${INK}" stroke-width="1"/>`;
    C.forEach((c, i) => {
      const x = 10 + i * 18;
      for (let k = 0; k < c.n; k++) s += `<circle cx="${x}" cy="${B - 6 - k * 11}" r="5" fill="${BLOCK[c.nm]}" stroke="${INK}" stroke-width=".7"/>`;
      s += sw(x - 5, B + 3, c.nm);
    });
    return `<svg ${emBox([-1, -1, W + 2, B + 15], 0.04)}>${s}</svg>`;
  }
  if (q.type === 'cdot') { // Year 2: a dot plot of the colours, plain dots stacked over each colour's square
    const top = Math.max(...C.map(c => c.n)), B = top * 9 + 1, W = 20 + (C.length - 1) * 18;
    let s = `<line x1="0" y1="${B}" x2="${W}" y2="${B}" stroke="${INK}" stroke-width="1"/>`;
    C.forEach((c, i) => {
      const x = 10 + i * 18;
      for (let k = 0; k < c.n; k++) s += `<circle cx="${x}" cy="${B - 5 - k * 9}" r="3.4" fill="${INK}"/>`;
      s += sw(x - 5, B + 3, c.nm);
    });
    return `<svg ${emBox([-1, -1, W + 2, B + 15], 0.04)}>${s}</svg>`;
  }
  if (q.type === 'pic') { // a row of dots for each colour, lined up from a start line
    let s = `<line x1="15.5" y1="0" x2="15.5" y2="${C.length * 14}" stroke="${INK}" stroke-width="1"/>`;
    C.forEach((c, i) => {
      const y = i * 14 + 7;
      s += sw(0, y - 5, c.nm);
      for (let k = 0; k < c.n; k++) s += `<circle cx="${23 + k * 12}" cy="${y}" r="5" fill="${BLOCK[c.nm]}" stroke="${INK}" stroke-width=".7"/>`;
    });
    return `<svg ${emBox([-1, -1, 23 + 10 * 12, C.length * 14 + 2], 0.05)}>${s}</svg>`;
  }
  if (q.type === 'tally') { // a row of tally marks for each colour, bundles of five
    let s = '';
    C.forEach((c, i) => {
      const y = i * 17;
      s += sw(0, y + 3, c.nm);
      for (let k = 0; k < c.n; k++) {
        const g = Math.floor(k / 5), j = k % 5, x0 = 18 + g * 24;
        s += j < 4 ? `<line x1="${x0 + j * 4}" y1="${y + 2}" x2="${x0 + j * 4}" y2="${y + 15}" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/>`
          : `<line x1="${x0 - 2.5}" y1="${y + 13}" x2="${x0 + 14.5}" y2="${y + 4}" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/>`;
      }
    });
    return `<svg ${emBox([-1, -1, 116, C.length * 17 + 2], 0.055)}>${s}</svg>`;
  }
  // bar graph: scale every step, light grid, coloured bars, squares underneath
  const top = 6 * q.step, PH = 60, uy = PH / top, ax = 16, W = ax + 6 + C.length * 20;
  let s = '';
  for (let v = 0; v <= top; v += q.step) {
    const y = PH - v * uy;
    if (v) s += `<line x1="${ax}" y1="${y}" x2="${W}" y2="${y}" stroke="#cfcfcf" stroke-width=".6"/>`;
    s += svgText(ax - 3, y, v, 6.5, 'end');
  }
  C.forEach((c, i) => {
    const x = ax + 6 + i * 20;
    s += `<rect x="${x}" y="${PH - c.n * uy}" width="13" height="${c.n * uy}" fill="${BLOCK[c.nm]}" stroke="${INK}" stroke-width=".8"/>`;
    s += sw(x + 2, PH + 4, c.nm, 9);
  });
  s += `<path d="M${ax} -2V${PH}H${W}" fill="none" stroke="${INK}" stroke-width="1"/>`;
  return `<svg ${emBox([0, -6, W + 2, PH + 22], 0.06)}>${s}</svg>`;
}

// Shapes: count sides, corners, faces, edges, or lines of symmetry
const SOLIDS = { cube: { faces: 6, edges: 12, corners: 8 }, cuboid: { faces: 6, edges: 12, corners: 8 }, pyramid: { faces: 5, edges: 8, corners: 5 }, prism: { faces: 5, edges: 9, corners: 6 },
  pentprism: { faces: 7, edges: 15, corners: 10 }, hexprism: { faces: 8, edges: 18, corners: 12 } }; // the last two are Year 5 only (shape5Q)
const turn = (pts, deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return pts.map(([x, y]) => [x * c - y * s, x * s + y * c]); };
const regular = (n, r = 40) => range(0, n - 1).map(i => [r * Math.sin(2 * Math.PI * i / n), -r * Math.cos(2 * Math.PI * i / n)]);
// a convex polygon with every corner clearly a corner (turns of at least 18°)
function irregular(n) {
  for (let t = 0; t < 80; t++) {
    const st = 2 * Math.PI / n, pts = range(0, n - 1).map(i => { const a = i * st + (Math.random() - 0.5) * st * 0.6, r = 30 + Math.random() * 13; return [r * Math.sin(a), -r * Math.cos(a)]; });
    const turns = range(0, n - 1).map(i => {
      const [a, b, c] = [pts[i], pts[(i + 1) % n], pts[(i + 2) % n]];
      let d = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
      while (d <= -Math.PI) d += 2 * Math.PI; while (d > Math.PI) d -= 2 * Math.PI;
      return d;
    });
    // every corner turns the same way (convex) and none is nearly straight
    const ok = turns.every(d => d > 0.32) || turns.every(d => d < -0.32);
    if (ok) return pts;
  }
  return regular(n);
}
function flatPts(name) {
  if (name === 'square') return [[-30, -30], [30, -30], [30, 30], [-30, 30]];
  if (name === 'rect') { const w = 40, h = rnd(16, 26); return [[-w, -h], [w, -h], [w, h], [-w, h]]; }
  if (name === 'iso') { const w = rnd(18, 26); return [[0, -40], [w, 32], [-w, 32]]; }
  if (name === 'tri') { // any triangle with no very thin corner
    for (let t = 0; t < 50; t++) {
      const a = shuffled(range(0, 11)).slice(0, 3).sort((x, y) => x - y).map(k => k * Math.PI / 6 + Math.random() * 0.3);
      const gaps = [a[1] - a[0], a[2] - a[1], 2 * Math.PI - a[2] + a[0]];
      if (Math.min(...gaps) > 1.3) return a.map(x => [42 * Math.sin(x), -42 * Math.cos(x)]);
    }
    return regular(3);
  }
}
// shrink a shape that reaches past 42 from the middle, so it fits its box
const fitPts = pts => { const r = Math.max(...pts.map(p => Math.hypot(...p))); return r > 42 ? pts.map(([x, y]) => [x * 42 / r, y * 42 / r]) : pts; };
const shapeKindIn = (k, yr) => yr === 0 ? k === 'name' : k === 'flat' ? true : k === 'solid' ? yr >= 2 && yr <= 5 : k === 'name' ? yr <= 3 || yr === 6 : k === 'moves' ? yr === 4 : yr === 5;
function shapeQ(yr, kinds) {
  if (yr === 0) return name0Q();
  if (yr >= 6) return shape6Q(kinds);
  if (yr === 5) return shape5Q(kinds); // parallel, right angles, prisms, nets (C3c)
  // Moves is Year 4 only (a tap card); below Year 4, or not picked, it is a written card
  if (yr === 4) kinds = kinds.filter(k => shapeKindIn(k, yr)); // so Moves gets its full share
  if (yr === 4 && kinds.includes('moves') && Math.random() < 1 / kinds.length) return movesQ();
  // Name is Years 1 to 3 (a tap card), an equal share with the written kinds that are on (3D isn't in Year 1)
  if (yr <= 3 && kinds.includes('name')) {
    const others = kinds.filter(k => k === 'flat' || (k === 'solid' && yr >= 2)).length;
    if (!others || Math.random() < 1 / (others + 1)) return yr === 1 ? nameQ() : yr === 2 ? name2Q() : name3Q();
  }
  kinds = kinds.filter(k => k !== 'moves' && k !== 'name');
  if (!kinds.length) kinds = ['flat'];
  const fill = pickOne(Object.keys(BLOCK));
  const solid = yr >= 2 && kinds.includes('solid') && (!kinds.includes('flat') || Math.random() < 0.35);
  if (solid) {
    const s = pickOne(['cube', 'cuboid', 'pyramid', 'prism']), ask = pickOne(yr === 2 ? ['faces', 'corners'] : ['faces', 'corners', 'edges']);
    return { kind: 'shape', solid: s, fill, ask, cap: `How many ${ask}?`, say: `How many ${ask}?`, ans: SOLIDS[s][ask] };
  }
  if (yr === 4 && Math.random() < 0.25) { // right angles (no corner marks: she has to spot them)
    const [pts0, n] = pickOne([[flatPts('square'), 4], [flatPts('rect'), 4], [[[-30, -30], [-30, 30], [30, 30]], 1], [[[-30, -30], [10, -30], [30, 30], [-30, 30]], 2]]);
    return { kind: 'shape', pts: fitPts(turn(pts0, rnd(0, 11) * 30)), fill, ask: 'right', cap: 'How many right angles?', say: 'How many right angles?', ans: n };
  }
  if (yr >= 3 && Math.random() < 0.3) { // lines of symmetry
    const [nm, lines] = pickOne(yr === 3 ? [['square', 4], ['rect', 2], ['iso', 1], ['reg3', 3], ['reg5', 5], ['reg6', 6], ['reg8', 8]]
      : [['square', 4], ['rect', 2], ['iso', 1], ['reg5', 5], ['reg7', 7], ['reg8', 8], ['reg9', 9], ['reg10', 10], ['reg12', 12]]);
    const pts = fitPts(turn(nm.startsWith('reg') ? regular(+nm.slice(3)) : flatPts(nm), rnd(0, 3) * 30));
    return { kind: 'shape', pts, fill, ask: 'sym', cap: 'How many lines of symmetry?', say: 'How many lines of symmetry?', ans: lines };
  }
  let pts;
  if (yr === 1) pts = turn(flatPts(pickOne(['tri', 'square', 'rect'])), pickOne([0, 0, 0, 20, 45]));
  else {
    const n = yr === 2 ? pickOne([3, 4, 4, 5, 6]) : yr === 3 ? rnd(3, 10) : rnd(3, 12);
    pts = n === 3 ? flatPts('tri') : n === 4 && Math.random() < 0.5 ? flatPts(pickOne(['square', 'rect'])) : n >= 7 || Math.random() < 0.4 ? regular(n) : irregular(n);
    pts = turn(pts, rnd(0, 11) * 30);
  }
  const ask = pickOne(['sides', 'corners']);
  pts = fitPts(pts);
  return { kind: 'shape', pts, fill, ask, cap: `How many ${ask}?`, say: `How many ${ask}?`, ans: pts.length };
}
function shapeSvg(q) {
  if (q.angs) return insideSvg(q);
  const E = 0.048, f = BLOCK[q.fill];
  if (!q.solid) return `<svg ${emBox([-46, -46, 92, 92], E)}><polygon points="${q.pts.map(v => v.map(z => z.toFixed(1)).join(',')).join(' ')}" fill="${f}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
  return `<svg ${emBox([-46, -46, 92, 92], E)}>${solidBody(q.solid, f)}</svg>`;
}

// Rulers: Year 1 counts blocks under a pencil, Year 2 a cm ruler from 0,
// Year 3 a pencil that may not start at 0 (half-cm marks too)
const RULER_KINDS = { 0: ['longer'], 1: ['pencil', 'longer'], 2: ['pencil', 'scales', 'jug'], 3: ['pencil', 'scales', 'jug'], 4: ['pencil', 'scales', 'thermo'] };
function rulerQ(yr, kinds = ['pencil']) {
  // a Kind that doesn't fit the year is ignored: each year picks among its own kinds that are on
  const own = kinds.filter(k => (RULER_KINDS[yr] || ['pencil']).includes(k)), k = pickOne(own.length ? own : ['pencil']);
  if (yr === 0) return longerQ(0);
  if (yr === 4 && k === 'thermo') return thermoQ();
  if (k === 'scales') return yr === 4 ? scales4Q() : yr === 3 ? scales3Q() : scalesQ();
  if (k === 'jug') return yr === 3 ? jug3Q() : jugQ();
  // Which is longer? is a Year 1 tap card (pencils, then towers); half the cards when Pencil is on too
  if (yr === 1 && kinds.includes('longer') && (!kinds.includes('pencil') || Math.random() < 0.5)) return longerQ();
  const col = pickOne(['red', 'blue', 'green', 'yellow', 'purple']);
  if (yr === 1) { const e = rnd(2, 9); return { kind: 'ruler', yr, s: 0, e, col, unit: 'blocks', cap: 'How long?', say: 'How many blocks long is the pencil?', ans: e }; }
  if (yr === 4) { // millimetres on a 6 cm ruler (long enough to see each mm on a card), sometimes not from 0
    const s = pickOne([0, 0, 10]), e = rnd(s + 15, 60);
    return { kind: 'ruler', yr, s, e, col, unit: 'mm', cap: 'How long?', say: 'How long is the pencil, in millimetres?', ans: e - s };
  }
  let s = 0, e; // a 10 cm ruler in Year 2, 12 cm in Year 3 (big enough to read on a card)
  if (yr === 3 && Math.random() < 0.65) { s = rnd(1, 6); e = rnd(s + 2, 12); } else e = rnd(2, yr === 2 ? 10 : 12);
  return { kind: 'ruler', yr, s, e, col, unit: 'cm', cap: 'How long?', say: 'How long is the pencil?', ans: e - s };
}
// Thermometer (Rulers, Year 4): 0 to 40 °C, labels every 10, marks every 1 or
// every 2; never on a labelled 10
function thermoQ() {
  const step = pickOne([1, 2]); let t;
  do t = rnd(1, 39); while (t % 10 === 0 || t % step);
  return { kind: 'ruler', yr: 4, thermo: true, t, step, cap: 'How warm?', unit: '°C', say: 'How warm is it, in degrees?', ans: t };
}
function thermoSvg(q) {
  const k = 1.5, y = c => (40 - c) * k, red = BLOCK.red; // 1.5 units a degree; 0 °C at y = 60
  let s = `<circle cx="0" cy="70" r="7" fill="${red}" stroke="${INK}" stroke-width=".8"/>`
    + `<path d="M-3 63.8V-1A3 3 0 0 1 3 -1V63.8" fill="#fff" stroke="${INK}" stroke-width=".8"/>`
    + `<rect x="-1.6" y="${y(q.t)}" width="3.2" height="${68 - y(q.t)}" fill="${red}"/>`;
  for (let c = 0; c <= 40; c += q.step) {
    const len = c % 10 === 0 ? 6 : c % 5 === 0 ? 4.5 : 3;
    s += `<line x1="4" y1="${y(c)}" x2="${4 + len}" y2="${y(c)}" stroke="${INK}" stroke-width="${c % 10 ? .4 : .7}"/>`;
    if (c % 10 === 0) s += svgText(12.5, y(c), c, 6.5, 'start');
  }
  return `<svg ${emBox([-9, -6, 35, 84], 0.062)}>${s}</svg>`;
}
// Scales and Jug (Rulers, Year 2, D2c): ten steps of 2, 5 or 10, every mark
// numbered; the pointer or the water is always on a numbered mark, never 0 or the top
const MEASURE_STEPS = [2, 5, 10];
function scalesQ() {
  const step = pickOne(MEASURE_STEPS), v = step * rnd(1, 9);
  return { kind: 'ruler', yr: 2, dial: true, step, v, cap: 'How heavy?', unit: 'g', say: 'How heavy is it, in grams?', ans: v };
}
function jugQ() {
  const step = pickOne(MEASURE_STEPS), v = step * rnd(1, 9);
  return { kind: 'ruler', yr: 2, jug: true, step, v, cap: 'How much?', unit: 'mL', say: 'How much water is in the jug, in millilitres?', ans: v };
}
// Year 3 (E2a): kilograms and litres, marks between the numbers. [numbered every,
// a mark every, top]; the reading is on a mark, 3 in 4 between two numbers, never 0 or the top
// (numbers every 2 up to 20 were too crowded to read on a card)
const MEASURE3 = { scales: [[2, 1, 10], [5, 1, 20], [10, 2, 50]], jug: [[2, 1, 10], [5, 1, 20]] };
function measure3(sets) {
  const [num, step, max] = pickOne(sets), between = Math.random() < 0.75;
  let v;
  do v = step * rnd(1, max / step - 1); while ((v % num !== 0) !== between);
  return { yr: 3, num, step, max, v, ans: v };
}
const scales3Q = () => ({ kind: 'ruler', dial: true, ...measure3(MEASURE3.scales), cap: 'How heavy?', unit: 'kg', say: 'How heavy is it, in kilograms?' });
const jug3Q = () => ({ kind: 'ruler', jug: true, ...measure3(MEASURE3.jug), cap: 'How much?', unit: 'L', say: 'How much water is in the jug, in litres?' });
// Year 4: kilograms and grams ("2 kg 300 g", two blanks). The dial is in grams, numbered
// in kg; [a mark every, top]. Always past 1 kg and between two numbers, so both blanks are needed
const SCALES4 = [[100, 2000], [100, 3000], [200, 5000], [250, 4000]];
function scales4Q() {
  const [step, max] = pickOne(SCALES4); let v;
  do v = step * rnd(1000 / step + 1, max / step - 1); while (v % 1000 === 0);
  const kg = Math.floor(v / 1000), g = v % 1000;
  return { kind: 'ruler', yr: 4, dial: true, num: 1000, step, max, v, unit: 'kg', two: true, u1: 'kg', u2: 'g', parts: [kg, g], cap: 'How heavy?', say: 'How heavy is it, in kilograms and grams?', ans: `${kg} kg ${g} g` };
}
// a round dial: 0 at the top, clockwise round 300°, a red pointer; a parcel on the pan.
// Year 2 numbers every mark (ten steps); Years 3 and 4 have q.num and q.max, unnumbered marks shorter (Year 4: the half kilogram in between)
function scalesSvg(q) {
  const R = 37, max = q.max || q.step * 10, num = q.num || q.step, at = (v, r) => { const a = v / max * 300 * Math.PI / 180; return [r * Math.sin(a), -r * Math.cos(a)].map(z => +z.toFixed(2)); };
  let s = `<rect x="-26" y="-58" width="52" height="5" rx="2" fill="#fff" stroke="${INK}" stroke-width=".8"/><rect x="-3" y="-53" width="6" height="7" fill="#fff" stroke="${INK}" stroke-width=".8"/>`
    + `<rect x="-14" y="-72" width="28" height="14" rx="1.5" fill="#f3dcb0" stroke="${INK}" stroke-width=".8"/><line x1="0" y1="-72" x2="0" y2="-58" stroke="${INK}" stroke-width=".6"/>`
    + `<rect x="-46" y="-46" width="92" height="92" rx="12" fill="#e6e6e6" stroke="${INK}" stroke-width=".9"/><circle r="${R + 4}" fill="#fff" stroke="${INK}" stroke-width=".8"/>`;
  let nums = ''; // the numbers sit over the pointer with a white edge, so it never hides one
  for (let v = 0; v <= max; v += q.step) {
    const big = v % num === 0, [x1, y1] = at(v, R + 2), [x2, y2] = at(v, big ? R - 4 : q.yr === 4 && v % 500 === 0 ? R - 2.5 : R - 1), [tx, ty] = at(v, R - 12);
    s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="${big ? .9 : .6}"/>`;
    if (big) nums += svgText(tx, ty, q.yr === 4 ? v / 1000 : v, 8).replace('<text ', '<text stroke="#fff" stroke-width="2.4" paint-order="stroke" ');
  }
  const [px, py] = at(q.v, R - 1); // the unit goes above the middle: the pointer is never between 0 and the top number
  s += `<line x1="0" y1="0" x2="${px}" y2="${py}" stroke="${BLOCK.red}" stroke-width="2" stroke-linecap="round"/><circle r="3" fill="${INK}"/>` + nums + svgText(0, -13, q.unit || 'g', 8);
  return `<svg ${emBox([-48, -74, 96, 122], 0.05)}>${s}</svg>`;
}
// a measuring jug: straight sides, a spout and a handle, a mark and a number at
// every step, flat blue water up to a mark
function jugSvg(q) {
  const max = q.max || q.step * 10, num = q.num || q.step, k = 80 / (max / q.step), H = 80, y = v => H - v / q.step * k, top = -10, wl = y(q.v);
  let s = `<path d="M24 ${top + 6}H30A8 8 0 0 1 38 ${top + 14}V${H - 22}A8 8 0 0 1 30 ${H - 14}H24" fill="none" stroke="${INK}" stroke-width="3.2"/>`
    + `<rect x="-24" y="${wl}" width="48" height="${H - wl}" fill="${tint(BLOCK.blue, 0.55)}"/><line x1="-24" y1="${wl}" x2="24" y2="${wl}" stroke="${BLOCK.blue}" stroke-width="1.2"/>`
    + `<path d="M-30 ${top - 4}L-24 ${top + 4}V${H}H24V${top}H-24" fill="none" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/>`;
  for (let v = q.step; v <= max; v += q.step) {
    if (v % num) { s += `<line x1="-24" y1="${y(v)}" x2="-19" y2="${y(v)}" stroke="${INK}" stroke-width=".55"/>`; continue; } // Year 3: a mark between the numbers
    s += `<line x1="-24" y1="${y(v)}" x2="-16" y2="${y(v)}" stroke="${INK}" stroke-width=".8"/>` + svgText(-13.5, y(v), v, 7.5, 'start');
  }
  return `<svg ${emBox([-32, top - 6, 74, H - top + 8], 0.06)}>${s}</svg>`;
}
function rulerSvg(q) {
  if (q.thermo) return thermoSvg(q);
  if (q.dial) return scalesSvg(q);
  if (q.jug) return jugSvg(q);
  if (q.yr === 4) { // in mm: 1.6 units a mm, marks every mm, longer every 5 mm, numbers every cm
    const um = 1.6, x0 = q.s * um, x1 = q.e * um, N = 60;
    let s = `<rect x="${x0}" y="0" width="${x1 - x0 - 7}" height="9" fill="${BLOCK[q.col]}" stroke="${INK}" stroke-width=".8"/>`
      + `<polygon points="${x1 - 7},0 ${x1},4.5 ${x1 - 7},9" fill="#f3dcb0" stroke="${INK}" stroke-width=".8" stroke-linejoin="round"/><polygon points="${x1 - 2.4},3.3 ${x1},4.5 ${x1 - 2.4},5.7" fill="${INK}"/>`;
    for (const x of [x0, x1]) s += `<line x1="${x}" y1="9" x2="${x}" y2="15" stroke="${INK}" stroke-width=".5" stroke-dasharray="1.5 1.2"/>`;
    s += `<rect x="-5" y="15" width="${N * um + 10}" height="19" rx="1.5" fill="#f7efcf" stroke="${INK}" stroke-width=".8"/>`;
    for (let i = 0; i <= N; i++) {
      const len = i % 10 === 0 ? 6.5 : i % 5 === 0 ? 4.5 : 3;
      s += `<line x1="${i * um}" y1="15" x2="${i * um}" y2="${15 + len}" stroke="${INK}" stroke-width="${i % 10 ? .35 : .7}"/>`;
      if (i % 10 === 0) s += svgText(i * um, 28, i / 10, 6.5);
    }
    return `<svg ${emBox([-7, -2, N * um + 14, 38], 0.07)}>${s}</svg>`; // drawn bigger: every mm has to be visible
  }
  const u = 10, x0 = q.s * u, x1 = q.e * u, N = { 1: 10, 2: 10, 3: 12 }[q.yr];
  let s = `<rect x="${x0}" y="0" width="${x1 - x0 - 7}" height="9" fill="${BLOCK[q.col]}" stroke="${INK}" stroke-width=".8"/>`
    + `<polygon points="${x1 - 7},0 ${x1},4.5 ${x1 - 7},9" fill="#f3dcb0" stroke="${INK}" stroke-width=".8" stroke-linejoin="round"/><polygon points="${x1 - 2.4},3.3 ${x1},4.5 ${x1 - 2.4},5.7" fill="${INK}"/>`;
  // dashed guides down from both ends
  for (const x of [x0, x1]) s += `<line x1="${x}" y1="9" x2="${x}" y2="15" stroke="${INK}" stroke-width=".6" stroke-dasharray="1.5 1.2"/>`;
  if (q.yr === 1) {
    for (let i = 0; i < N; i++) s += `<rect x="${i * u}" y="15" width="${u}" height="${u}" fill="${i % 2 ? '#ffffff' : '#a9c6ef'}" stroke="${INK}" stroke-width=".7"/>`;
    return `<svg ${emBox([-2, -2, N * u + 4, 29], 0.05)}>${s}</svg>`;
  }
  s += `<rect x="-5" y="15" width="${N * u + 10}" height="19" rx="1.5" fill="#f7efcf" stroke="${INK}" stroke-width=".8"/>`;
  for (let i = 0; i <= N; i++) {
    s += `<line x1="${i * u}" y1="15" x2="${i * u}" y2="21.5" stroke="${INK}" stroke-width=".7"/>` + svgText(i * u, 27.5, i, 7);
    if (q.yr === 3 && i < N) s += `<line x1="${i * u + u / 2}" y1="15" x2="${i * u + u / 2}" y2="18.5" stroke="${INK}" stroke-width=".5"/>`;
  }
  return `<svg ${emBox([-7, -2, N * u + 14, 38], 0.05)}>${s}</svg>`;
}
// ---- tap cards: a question with tiles to tap instead of a line to write on.
// A tap question is { kind: 'tap', top (html), tc / th (the top's width and
// height in em), tiles: [{ html, label, say }], right: index (or indices with
// multi), say }. Options: multi (several tiles can be on; all and only the right
// ones must be chosen) and cells (tiles as a grid of small squares, that many across).
const signWords = s => s.replace(/\+/g, 'plus').replace(/−/g, 'take away').replace(/×/g, 'times').replace(/÷/g, 'divided by').replace(/=/g, 'equals');
const TF_TILES = [{ html: '✓', label: '✓', say: 'true' }, { html: '✗', label: '✗', say: 'not true' }];
const CMP_TILES = [{ html: '&lt;', label: '<', say: 'is less than' }, { html: '=', label: '=', say: 'equals' }, { html: '&gt;', label: '>', say: 'is more than' }];
const swapDigits = n => { const d = [...String(n)], i = rnd(0, d.length - 2); [d[i], d[i + 1]] = [d[i + 1], d[i]]; return +d.join(''); };
// True or false: a number sentence that is right about half the time. Wrong
// ones are near misses: out by 1, 10 or 100, two digits swapped, a times-table
// neighbour, or a place out when multiplying or dividing by 10.
// Year 1 (B2): one-digit + and − that make v (1 to 10), as [a, '+', b] or [a, '−', b]
const oneDigitEx = v => {
  if (v >= 2 && (v > 8 || Math.random() < 0.5)) { const a = rnd(1, v - 1); return [a, '+', v - a]; }
  const b = rnd(1, 9 - v); return [v + b, '−', b];
};
// dots under one side of a Year 1 sentence: in pairs (easy to count), a gap
// between the two parts of a sum, the ones taken away crossed out
const sideDotsSvg = s => {
  const P = 10, r = 3.4, groups = s.length === 1 ? [[s[0], 0]] : s[1] === '+' ? [[s[0], 0], [s[2], 0]] : [[s[0], s[2]]];
  let x = 0, out = '';
  groups.forEach(([n, cross], j) => {
    if (j) x += 6;
    for (let i = 0; i < n; i++) {
      const cx = x + Math.floor(i / 2) * P + r, cy = (i % 2) * P + r;
      // taken away: a hollow dot with one slash through it
      out += i >= n - cross ? `<circle cx="${cx}" cy="${cy}" r="${r - 0.5}" fill="none" stroke="currentColor" stroke-width="1"/><path d="M${cx - 4.6} ${cy + 4.6}L${cx + 4.6} ${cy - 4.6}" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>`
        : `<circle cx="${cx}" cy="${cy}" r="${r}" fill="currentColor"/>`;
    }
    x += Math.ceil(n / 2) * P;
  });
  const w = x - (P - 2 * r), u = 0.055; // em a unit
  return { svg: `<svg viewBox="-5 -5 ${w + 10} ${P + 2 * r + 10}" style="width:${((w + 10) * u).toFixed(2)}em;height:${((P + 2 * r + 10) * u).toFixed(2)}em">${out}</svg>`, w: (w + 10) * u };
};
// True or false, Year 1: one-digit + and − within 10 (3 + 4 = 8, 7 − 5 = 6 − 4),
// sometimes the sum on the right (8 = 3 + 4). Wrong ones are out by 1. Dots
// under each side on about half the cards.
function tf1Q() {
  for (let t = 0; t < 200; t++) {
    const truth = Math.random() < 0.5, both = Math.random() < 0.4, v = rnd(1, 10);
    const L = oneDigitEx(v), w = truth ? v : v + pickOne([-1, 1]);
    if (w < 1 || w > 10) continue;
    let R = both ? oneDigitEx(w) : [w];
    if (R.join(' ') === L.join(' ')) continue;
    let A = L, B = R;
    if (!both && Math.random() < 0.2) [A, B] = [R, L]; // 8 = 3 + 4
    const lhs = A.join(' '), rhs = B.join(' '), text = `${lhs} = ${rhs}`, dots = Math.random() < 0.5;
    const q = { kind: 'tap', yr: 1, text, top: text, tc: text.length * 0.56, tiles: TF_TILES, right: truth ? 0 : 1, truth, dots, say: `${signWords(text)}. True?`, ans: truth ? '✓' : '✗' };
    if (dots) { // each side over its dots
      const a = sideDotsSvg(A), b = sideDotsSvg(B);
      q.top = `<span class="tfd"><span class="tfc">${lhs}${a.svg}</span><span>=</span><span class="tfc">${rhs}${b.svg}</span></span>`;
      q.tc = Math.max(lhs.length * 0.56, a.w) + Math.max(rhs.length * 0.56, b.w) + 1.4; q.th = 1.1 + 1.45; q.topf = 0.55;
    }
    return q;
  }
  return { kind: 'tap', yr: 1, text: '3 + 4 = 7', top: '3 + 4 = 7', tc: 5, tiles: TF_TILES, right: 0, truth: true, dots: false, say: '3 plus 4 equals 7. True?', ans: '✓' };
}
// ---- Year 5 (C2) for True or false and More or less: two sides, each
// { t (text), h (html), s (spoken), v: [top, bottom] } so fractions and decimals compare exactly.
const S5 = (t, v, h, s) => ({ t, v, h: h || t, s: s || signWords(t) });
const dpTxt = (h, dp) => (h / 100).toFixed(dp); // hundredths as a decimal: 45 → 0.45 (dp 2), 50 → 0.5 (dp 1)
const D5 = (h, dp) => S5(dpTxt(h, dp), [h, 100]);
const F5 = (a, b) => S5(`${a}/${b}`, [a, b], frHtml(a, b), `${a} over ${b}`);
const cmpV = (a, b) => Math.sign(a.v[0] * b.v[1] - b.v[0] * a.v[1]); // −1 less, 0 equal, 1 more
// kinds: num (six digits, often the same digits moved), calc (a six-digit sum and a number),
// sum (both sides to work out: 2456 × 2 and 1228 × 4, 4500 + 2700 and 4700 + 2500),
// dec (0.12 and 0.2; 0.5 and 0.50), decsum (0.4 + 0.25 and 0.65), frac (2/3 and 6/9, 2/3 and 5/9).
// same: equal sides; otherwise close but not equal. null when this try didn't work out.
function pair5(kind, same) {
  const N = n => S5(String(n), [n, 1]);
  if (kind === 'num') {
    const a = rnd(100000, 999999);
    let b = a;
    if (!same) {
      if (Math.random() < 0.6) { const d = [...String(a)], [i, j] = distinctPick(2, 0, 5); [d[i], d[j]] = [d[j], d[i]]; b = +d.join(''); }
      else b = a + pickOne([-1, 1]) * pickOne([1, 10, 100, 1000, 10000, 100000]);
      if (b === a || b < 100000 || b > 999999) return null;
    }
    return [N(a), N(b)];
  }
  if (kind === 'calc') {
    let a = rnd(10000, 999999), b = pickOne([rnd(1000, 99999), rnd(10000, 999999)]);
    const op = pickOne(['+', '−']);
    if (op === '+' && a + b > 999999) return null;
    if (op === '−' && b > a) [a, b] = [b, a];
    const v = op === '+' ? a + b : a - b, w = same ? v : Math.random() < 0.3 ? swapDigits(v) : v + pickOne([-1, 1]) * pickOne([1, 10, 100, 1000, 10000]);
    if (w < 1 || (!same && w === v) || String(w).length !== String(v).length) return null;
    return [S5(`${a} ${op} ${b}`, [v, 1]), N(w)];
  }
  if (kind === 'sum') {
    if (Math.random() < 0.5) { // halve one number, double the other
      const h = rnd(501, 4999), m = pickOne([2, 3, 4, 5]), g = same ? h : h + pickOne([-10, -1, 1, 10]);
      return [S5(`${2 * h} × ${m}`, [2 * h * m, 1]), S5(`${g} × ${2 * m}`, [g * 2 * m, 1])];
    }
    // give and take
    const a = rnd(11, 89) * 100, b = rnd(11, 89) * 100, k = rnd(1, 9) * 100 * pickOne([1, -1]), d = b - k + (same ? 0 : pickOne([-1, 1]) * pickOne([10, 100]));
    if (a + k < 100 || d < 100) return null;
    return [S5(`${a} + ${b}`, [a + b, 1]), S5(`${a + k} + ${d}`, [a + k + d, 1])];
  }
  if (kind === 'dec') {
    const w = rnd(0, 2) * 100;
    if (same || Math.random() < 0.2) { const k = rnd(1, 9); return [D5(w + k * 10, 1), D5(w + (same ? k * 10 : k), 2)]; } // 0.5 and 0.50, or 0.5 and 0.05
    const p = w + rnd(1, 99), r = w + rnd(1, 9) * 10; // two places against one: 0.12 and 0.2
    if (p % 10 === 0) return null;
    return [D5(p, 2), D5(r, 1)];
  }
  if (kind === 'decsum') { // wrong ones are a place out (0.4 + 0.25 = 0.29), or 0.1 or 0.01 out
    const a = rnd(0, 1) * 100 + rnd(1, 9) * 10, b = rnd(0, 1) * 100 + rnd(1, 99), op = pickOne(['+', '−']);
    if (b % 10 === 0) return null;
    const [x, xd, y, yd] = Math.random() < 0.5 ? [a, 1, b, 2] : [b, 2, a, 1];
    if (op === '−' && x <= y) return null;
    const v = op === '+' ? x + y : x - y, slip = op === '+' && a < 100 ? a / 10 + b : null;
    const w = same ? v : slip !== null && Math.random() < 0.4 ? slip : v + pickOne([-1, 1]) * pickOne([1, 10]);
    if (w <= 0 || (!same && w === v) || w % 10 === 0) return null;
    return [S5(`${dpTxt(x, xd)} ${op} ${dpTxt(y, yd)}`, [v, 100]), D5(w, 2)];
  }
  // frac: one bottom number a multiple of the other
  const d = rnd(2, 6), k = pickOne([2, 3, 4].filter(x => d * x <= 12)), e = d * k, n = rnd(1, d - 1);
  const m = same ? n * k : Math.random() < 0.6 ? n * k + pickOne([-1, 1]) : rnd(1, e - 1);
  if (m < 1 || m >= e || (!same && m === n * k)) return null;
  return Math.random() < 0.5 ? [F5(n, d), F5(m, e)] : [F5(m, e), F5(n, d)];
}
const SIGN_WORD = { '<': 'is less than', '>': 'is more than', '=': 'equals' };
// True or false, Year 5: about half true. Decimals and fractions are sometimes
// compared with < or > (0.12 > 0.2); everything else is "=". Long sentences take two lines.
function tf5Q() {
  for (let t = 0; t < 300; t++) {
    const truth = Math.random() < 0.5, type = pickOne(['calc', 'sum', 'dec', 'decsum', 'frac']);
    const eq = !['dec', 'frac'].includes(type) || Math.random() < 0.4;
    const p = pair5(type, eq && truth);
    if (!p) continue;
    let [L, R] = p, sign = '=';
    const rel = cmpV(L, R);
    if (!eq) { if (!rel) continue; sign = (rel < 0) === truth ? '<' : '>'; }
    if (Math.random() < (type === 'calc' ? 0.2 : 0.5)) { [L, R] = [R, L]; sign = { '<': '>', '>': '<', '=': '=' }[sign]; }
    const r2 = cmpV(L, R);
    if (truth !== (sign === '=' ? r2 === 0 : sign === '<' ? r2 < 0 : r2 > 0)) continue;
    const text = `${L.t} ${sign} ${R.t}`, sg = sign === '<' ? '&lt;' : sign === '>' ? '&gt;' : '=', frac = type === 'frac', two = !frac && text.length > 18;
    const q = { kind: 'tap', yr: 5, type, sign, text, tiles: TF_TILES, right: truth ? 0 : 1, truth, say: `${L.s} ${SIGN_WORD[sign]} ${R.s}. True?`, ans: truth ? '✓' : '✗' };
    // fractions and two-line sentences take more of the card (topf), or they print small
    if (frac) Object.assign(q, { top: `${L.h} ${sg} ${R.h}`, tc: 5.2, th: 2.3, topf: 0.55 });
    else if (two) Object.assign(q, { top: `${L.t}<br>${sg} ${R.t}`, tc: Math.max(L.t.length, R.t.length + 2) * 0.56, th: 2.6, topf: 0.55 });
    else Object.assign(q, { top: `${L.t} ${sg} ${R.t}`, tc: text.length * 0.56 });
    return q;
  }
  return { kind: 'tap', yr: 5, type: 'frac', sign: '=', text: '2/3 = 6/9', top: `${frHtml(2, 3)} = ${frHtml(6, 9)}`, tc: 5.2, th: 2.3, tiles: TF_TILES, right: 0, truth: true, say: '2 over 3 equals 6 over 9. True?', ans: '✓' };
}
// Two numbers to 120 that are easy to mix up: digits swapped (16 and 61), a
// ten or a one apart, a hundred and its ones (104 and 14), or any two. Never equal.
function near120() {
  for (;;) {
    const a = rnd(1, 120), r = Math.random();
    let b;
    if (r < 0.35) { if (a < 12 || a > 98 || a % 10 === 0 || a % 11 === 0) continue; b = swapDigits(a); }
    else if (r < 0.65) b = a + pickOne([-10, -1, 1, 10]);
    else if (r < 0.75) { if (a < 101) continue; b = a - 100 + pickOne([0, 10]); }
    else b = rnd(1, 120);
    if (b < 1 || b > 120 || b === a) continue;
    return Math.random() < 0.5 ? [a, b] : [b, a];
  }
}
// True or false, Year 2 (D1a): half the cards compare two numbers to 120 with
// < or > (16 > 60), half are the 2, 5 and 10 tables: adding the same number
// again as times (2 + 2 + 2 = 3 × 2; wrong ones one too many or too few), or a
// plain fact (5 × 4 = 20; wrong ones a table neighbour). About half true.
// Sentences over 18 characters go on two lines, breaking before the "=".
function tf2Q() {
  const truth = Math.random() < 0.5;
  if (Math.random() < 0.5) {
    const [a, b] = near120(), sign = (a < b) === truth ? '<' : '>', text = `${a} ${sign} ${b}`;
    return { kind: 'tap', yr: 2, type: 'cmp', sign, text, top: text.replace(sign, sign === '<' ? '&lt;' : '&gt;'), tc: text.length * 0.56, tiles: TF_TILES, right: truth ? 0 : 1, truth, say: `${a} ${SIGN_WORD[sign]} ${b}. True?`, ans: truth ? '✓' : '✗' };
  }
  const t = pickOne([2, 5, 10]), k = rnd(2, t === 2 ? 5 : 4);
  let lhs, rhs;
  if (Math.random() < 0.6) { // 2 + 2 + 2 = 3 × 2
    const add = Array(k).fill(t).join(' + '), j = truth ? k : k + pickOne([-1, 1]);
    lhs = add; rhs = Math.random() < 0.5 ? `${j} × ${t}` : `${t} × ${j}`;
  } else {
    const a = rnd(1, 10), v = a * t, w = truth ? v : v + pickOne([-t, t]);
    if (w < 1) return tf2Q();
    lhs = Math.random() < 0.5 ? `${a} × ${t}` : `${t} × ${a}`; rhs = String(w);
  }
  if (Math.random() < 0.3) [lhs, rhs] = [rhs, lhs];
  const text = `${lhs} = ${rhs}`, two = text.length > 18;
  const q = { kind: 'tap', yr: 2, type: 'tables', sign: '=', text, tiles: TF_TILES, right: truth ? 0 : 1, truth, say: `${signWords(text)}. True?`, ans: truth ? '✓' : '✗' };
  if (two) Object.assign(q, { top: `${lhs}<br>= ${rhs}`, tc: Math.max(lhs.length, rhs.length + 2) * 0.56, th: 2.6, topf: 0.55 });
  else Object.assign(q, { top: text, tc: text.length * 0.56 });
  return q;
}
// Two numbers to 1,000 that are easy to mix up (E1a): digits moved (313 and 331),
// 1, 10 or 100 apart, the same hundreds (313 and 330), a zero dropped (405 and 45),
// or any two. Never equal.
function near1000() {
  for (;;) {
    const a = rnd(100, 999), r = Math.random();
    let b;
    if (r < 0.35) { const d = [...String(a)], [i, j] = distinctPick(2, 0, 2); [d[i], d[j]] = [d[j], d[i]]; if (d[0] === '0') continue; b = +d.join(''); }
    else if (r < 0.65) b = a + pickOne([-100, -10, -1, 1, 10, 100]);
    else if (r < 0.8) b = a - a % 100 + rnd(0, 99);
    else if (r < 0.88) { const s = String(a); if (s[1] !== '0') continue; b = +(s[0] + s[2]); }
    else b = rnd(1, 1000);
    if (b < 1 || b > 1000 || b === a) continue;
    return Math.random() < 0.5 ? [a, b] : [b, a];
  }
}
// Year 3 tables (2, 3, 4, 5, 8, 10): [a, op, b] with × or ÷, exact
const TABLES3 = [2, 3, 4, 5, 8, 10];
const fact3 = () => { const t = pickOne(TABLES3), k = rnd(2, 10), [x, y] = Math.random() < 0.5 ? [k, t] : [t, k]; return Math.random() < 0.5 ? [x, '×', y] : [x * y, '÷', y]; };
// v as a + or − of small numbers (5 − 2, 1 + 3), or null
const smallEx = v => { if (Math.random() < 0.5 && v >= 2) { const c = rnd(1, v - 1); return [c, '+', v - c]; } const d = rnd(1, 9); return [v + d, '−', d]; };
// True or false, Year 3 (E1a): half compare two numbers to 1,000 with < or >
// (313 < 330), half number sentences with all four signs: + and − within
// 1,000 (329 + 80 = 409), the 2, 3, 4, 5, 8, 10 tables (24 ÷ 3 = 8), and a fact
// against a small sum (12 ÷ 3 = 5 − 2). Wrong ones are out by 1, 10 or 100,
// two digits swapped, or a table neighbour. About half true.
function tf3Q() {
  for (let t = 0; t < 300; t++) {
    const truth = Math.random() < 0.5;
    if (Math.random() < 0.5) {
      const [a, b] = near1000(), sign = (a < b) === truth ? '<' : '>', text = `${a} ${sign} ${b}`;
      return { kind: 'tap', yr: 3, type: 'cmp', sign, text, top: text.replace(sign, sign === '<' ? '&lt;' : '&gt;'), tc: text.length * 0.56, tiles: TF_TILES, right: truth ? 0 : 1, truth, say: `${a} ${SIGN_WORD[sign]} ${b}. True?`, ans: truth ? '✓' : '✗' };
    }
    const type = pickOne(['addsub', 'addsub', 'tables', 'both']);
    let L, v, wrong, R;
    if (type === 'addsub') { // 329 + 3, 329 + 80, 329 − 200, 137 + 54
      const a = rnd(100, 999), b = pickOne([rnd(2, 9), rnd(1, 9) * 10, rnd(1, 9) * 100, rnd(11, 99)]), op = pickOne(['+', '−']);
      if (op === '+' ? a + b > 1000 : b >= a) continue;
      L = [a, op, b]; v = sideVal(L);
      wrong = Math.random() < 0.25 ? swapDigits(v) : v + pickOne([-1, 1]) * pickOne([1, 10, 100]);
      if (String(wrong).length !== String(v).length) continue;
    } else {
      L = fact3(); v = sideVal(L);
      const t3 = L[1] === '×' ? (TABLES3.includes(L[2]) ? L[2] : L[0]) : 0;
      wrong = L[1] === '×' && Math.random() < 0.6 ? v + pickOne([-t3, t3]) : v + pickOne([-1, 1]);
    }
    const w = truth ? v : wrong;
    if (w < 1 || w > 1000 || (!truth && w === v)) continue; // a swap of two same digits changes nothing
    R = type === 'both' ? smallEx(w) : [w];
    if (type === 'both' && R.some(x => [L[0], L[2]].includes(x))) continue; // the same number on both sides
    let lhs = L.join(' '), rhs = R.join(' ');
    if (Math.random() < 0.3) [lhs, rhs] = [rhs, lhs];
    const text = `${lhs} = ${rhs}`, two = text.length > 18;
    const q = { kind: 'tap', yr: 3, type, sign: '=', text, tiles: TF_TILES, right: truth ? 0 : 1, truth, say: `${signWords(text)}. True?`, ans: truth ? '✓' : '✗' };
    if (two) Object.assign(q, { top: `${lhs}<br>= ${rhs}`, tc: Math.max(lhs.length, rhs.length + 2) * 0.56, th: 2.6, topf: 0.55 });
    else Object.assign(q, { top: text, tc: text.length * 0.56 });
    return q;
  }
  return { kind: 'tap', yr: 3, type: 'cmp', sign: '<', text: '313 < 330', top: '313 &lt; 330', tc: 5, tiles: TF_TILES, right: 0, truth: true, say: '313 is less than 330. True?', ans: '✓' };
}
function tfQ(yr) {
  if (yr === 1) return tf1Q();
  if (yr === 2) return tf2Q();
  if (yr === 3) return tf3Q();
  if (yr === 5) return tf5Q();
  if (yr === 6) return tf6Q();
  for (let t = 0; t < 200; t++) {
    const truth = Math.random() < 0.5, type = pickOne(['addsub', 'addsub', 'tables', 'tables', 'ten', 'both']);
    let lhs, v, rhs, rv; // each side as printed, and what it comes to
    if (type === 'both') { // something to work out on both sides: 6 × 4 = 12 × 2, 36 + 17 = 33 + 20
      if (Math.random() < 0.5) {
        const a = rnd(2, 6), b = pickOne([4, 6, 8, 10]), d = b / 2 + (truth ? 0 : pickOne([-1, 1]));
        lhs = `${a} × ${b}`; v = a * b; rhs = `${2 * a} × ${d}`; rv = 2 * a * d;
      } else {
        const a = rnd(12, 79), b = rnd(12, 79), k = rnd(1, 9), d = b - k + (truth ? 0 : pickOne([-10, -1, 1, 10]));
        lhs = `${a} + ${b}`; v = a + b; rhs = `${a + k} + ${d}`; rv = a + k + d;
      }
      if (Math.random() < 0.5) [lhs, v, rhs, rv] = [rhs, rv, lhs, v];
    } else {
      let wrong;
      if (type === 'addsub') { // four digits
        let a = rnd(1000, 9999), b = rnd(100, 9999);
        if (Math.random() < 0.5) { if (a + b > 9999) continue; lhs = `${a} + ${b}`; v = a + b; }
        else { if (b > a) [a, b] = [b, a]; lhs = `${a} − ${b}`; v = a - b; }
        wrong = Math.random() < 0.3 ? swapDigits(v) : v + pickOne([-1, 1]) * pickOne([1, 10, 100]);
        if (String(wrong).length !== String(v).length) continue; // a swap that put 0 in front, or a step past a place
      } else if (type === 'tables') {
        const a = rnd(2, 12), b = rnd(2, 10);
        lhs = Math.random() < 0.5 ? `${a} × ${b}` : `${b} × ${a}`; v = a * b;
        wrong = pickOne([a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b, v + 1, v - 1, v + 10, v - 10]);
      } else { // × 10 and ÷ 10
        const k = pickOne([rnd(2, 99), rnd(11, 99) * 10]);
        if (Math.random() < 0.5) { lhs = `${k * 10} ÷ 10`; v = k; } else { lhs = `${k} × 10`; v = k * 10; }
        wrong = pickOne([v * 10, v % 10 ? v + 10 : v / 10, v + 1, v - 1, v + 10]);
      }
      rv = truth ? v : wrong; rhs = String(rv);
    }
    if (rv < 1 || rv > 9999 || v > 9999 || !Number.isInteger(rv) || truth !== (v === rv)) continue;
    const text = `${lhs} = ${rhs}`;
    return { kind: 'tap', text, top: text, tc: text.length * 0.56, tiles: TF_TILES, right: truth ? 0 : 1, truth, say: `${signWords(text)}. True?`, ans: truth ? '✓' : '✗' };
  }
  return { kind: 'tap', text: '6 × 4 = 24', top: '6 × 4 = 24', tc: 5.6, tiles: TF_TILES, right: 0, truth: true, say: '6 times 4 equals 24. True?', ans: '✓' };
}
// ---------- Order (Year 6, F1a): brackets, then squares, then × ÷, then + −, left to right ----------
// evalOrder works a sum out the way the curriculum says; NaN if a division is
// not exact or a take away goes below 0 on the way (so nothing needs fractions).
function evalOrder(s) {
  const tk = s.match(/\d+|[-+−×÷()²]/g) || [];
  let i = 0, bad = false;
  const atom = () => { const t = tk[i++]; if (t === '(') { const v = expr(); i++; return v; } return +t; };
  const power = () => { let v = atom(); while (tk[i] === '²') { i++; v *= v; } return v; };
  const term = () => { let v = power(); while (tk[i] === '×' || tk[i] === '÷') { const op = tk[i++], w = power(); if (op === '×') v *= w; else { if (!w || v % w) bad = true; v /= w; } } return v; };
  const expr = () => { let v = term(); while (tk[i] === '+' || tk[i] === '−') { const op = tk[i++], w = term(); v = op === '+' ? v + w : v - w; if (v < 0) bad = true; } return v; };
  const v = expr();
  return bad || i !== tk.length ? NaN : v;
}
// spoken: "bracket 3 plus 4 close bracket times 2", "5 plus 3 squared"
const orderWords = s => signWords(s.replace(/\(/g, 'bracket ').replace(/\)/g, ' close bracket').replace(/²/g, ' squared'));
// Two sums that differ only in their brackets, [plain, with brackets] (or the
// other way round for the squared ones). Both answers whole, 1 to 200, different.
const ORDER_T = [
  (a, b, c) => [`${a} + ${b} × ${c}`, `(${a} + ${b}) × ${c}`],
  (a, b, c) => [`${a} × ${b} + ${c}`, `${a} × (${b} + ${c})`],
  (a, b, c) => [`${a * 3} − ${b} × ${c}`, `(${a * 3} − ${b}) × ${c}`],
  (a, b, c) => [`${a} × ${b} − ${c}`, `${a} × (${b} − ${c})`],
  (a, b, c) => [`${a * 4} − ${b * c} ÷ ${c}`, `(${a * 4} − ${b * c}) ÷ ${c}`],
  (a, b, c) => [`${a * 2} + ${b * c} ÷ ${c}`, `(${a * 2} + ${b * c}) ÷ ${c}`],
  (a, b, c) => [`${a * 3} − ${b} + ${c}`, `${a * 3} − (${b} + ${c})`],
  (a, b, c) => [`${a * b * c} ÷ ${b} × ${c}`, `${a * b * c} ÷ (${b} × ${c})`],
  (a, b) => [`${a} + ${b}²`, `(${a} + ${b})²`],
  (a, b) => [`${a} × ${b}²`, `(${a} × ${b})²`],
  (a, b, c) => [`(${a} + ${b})² − ${c * 2}`, `${a} + ${b}² − ${c * 2}`],
];
function orderPair(t = rnd(0, ORDER_T.length - 1)) {
  for (let k = 0; k < 400; k++) {
    const [x, y] = ORDER_T[t](rnd(1, 10), rnd(2, 9), rnd(2, 6)), u = evalOrder(x), v = evalOrder(y);
    if (!Number.isInteger(u) || !Number.isInteger(v) || u < 1 || v < 1 || u > 200 || v > 200 || u === v) continue;
    return [{ kind: 'expr', text: x, say: orderWords(x), t, ans: u }, { kind: 'expr', text: y, say: orderWords(y), t, ans: v }];
  }
  return [{ kind: 'expr', text: '3 + 4 × 2', say: orderWords('3 + 4 × 2'), t: 0, ans: 11 }, { kind: 'expr', text: '(3 + 4) × 2', say: orderWords('(3 + 4) × 2'), t: 0, ans: 14 }];
}
const orderQ = () => pickOne(orderPair());
// a sheet is pairs side by side, each pair a different kind of sum where it can be
function orderSheet(n) {
  const kinds = shuffled(range(0, ORDER_T.length - 1)), out = [], seen = new Set();
  for (let p = 0; out.length < n && p < 200; p++) {
    const pr = orderPair(kinds[(out.length / 2) % kinds.length]);
    if (pr.some(q => seen.has(q.text))) continue;
    pr.forEach(q => seen.add(q.text));
    out.push(...(Math.random() < 0.5 ? pr : pr.reverse()));
  }
  return out.slice(0, n);
}
// True or false, Year 6 (F1a): an Order sum against a number (its answer, the
// answer with the brackets read wrong, or one or two off) or against a short
// sum of its own (8 × 7 ≤ 8 × 5 + 4²), with =, ≤, ≥ and sometimes < or >.
// "≤" is true when both sides are equal. About half true.
const SIGN6_WORD = { ...SIGN_WORD, '≤': 'is less than or equal to', '≥': 'is more than or equal to' };
const FLIP6 = { '<': '>', '>': '<', '≤': '≥', '≥': '≤', '=': '=' }; // the sides swapped
const NEG6 = { '<': '≥', '>': '≤', '≤': '>', '≥': '<' }; // the opposite
function side6(w) { // a short sum that comes to w: 7 × 8, 8 × 5 + 4², 23 + 19
  const fs = [];
  for (let a = 2; a <= 12; a++) if (w % a === 0 && w / a >= 2 && w / a <= 12) fs.push(`${a} × ${w / a}`);
  for (let c = 2; c <= 5; c++) { const r = w - c * c; for (let a = 2; a <= 9; a++) if (r > 0 && r % a === 0 && r / a >= 2 && r / a <= 9) fs.push(`${a} × ${r / a} + ${c}²`); }
  if (w > 10) { const x = rnd(2, w - 2); fs.push(`${x} + ${w - x}`); }
  return fs.length ? pickOne(fs) : null;
}
function tf6Q() {
  for (let t = 0; t < 400; t++) {
    const truth = Math.random() < 0.5, pr = orderPair(), i = rnd(0, 1), e = pr[i], v = e.ans, u = pr[1 - i].ans;
    const type = Math.random() < 0.6 ? 'num' : 'both';
    const w = pickOne([v, v, u, v + pickOne([-2, -1, 1, 2])]);
    if (w < 1) continue;
    const R = type === 'num' ? String(w) : side6(w);
    if (!R || evalOrder(R) !== w) continue;
    const r = Math.random();
    let sign = r < 0.6 ? pickOne(['≤', '≥']) : r < 0.85 ? '=' : pickOne(['<', '>']);
    const holds = { '=': v === w, '≤': v <= w, '≥': v >= w, '<': v < w, '>': v > w }[sign];
    if (holds !== truth) { if (sign === '=') continue; sign = NEG6[sign]; } // ≤ that is false becomes > that is true, and so on

    let lhs = e.text, rhs = R;
    if (Math.random() < 0.4) { [lhs, rhs] = [rhs, lhs]; sign = FLIP6[sign]; }
    const text = `${lhs} ${sign} ${rhs}`, sg = sign === '<' ? '&lt;' : sign === '>' ? '&gt;' : sign;
    const q = { kind: 'tap', yr: 6, type, sign, text, tiles: TF_TILES, right: truth ? 0 : 1, truth, say: `${orderWords(lhs)} ${SIGN6_WORD[sign]} ${orderWords(rhs)}. True?`, ans: truth ? '✓' : '✗' };
    if (text.length > 18) Object.assign(q, { top: `${lhs}<br>${sg} ${rhs}`, tc: Math.max(lhs.length, rhs.length + 2) * 0.56, th: 2.6, topf: 0.55 });
    else Object.assign(q, { top: `${lhs} ${sg} ${rhs}`, tc: text.length * 0.56 });
    return q;
  }
  return { kind: 'tap', yr: 6, type: 'both', sign: '≤', text: '8 × 7 ≤ 8 × 5 + 4²', top: '8 × 7 ≤ 8 × 5 + 4²', tc: 10, tiles: TF_TILES, right: 0, truth: true, say: `${orderWords('8 × 7')} ${SIGN6_WORD['≤']} ${orderWords('8 × 5 + 4²')}. True?`, ans: '✓' };
}
// More or less: two things with an empty box between them, tiles < = >.
// About one in five is equal. Numbers often share their digits (4071, 4701).
const TIMES_PAIRS = range(2, 10).flatMap(a => range(a, 10).map(b => [a, b]));
// Fractions: the same bottom number (3/8 and 5/8), the same top number (1/3
// and 1/5), or tenths against a decimal (3/10 and 0.5; 1/2 and 0.5). Only the
// decimals can be equal.
function cmpFracQ() {
  for (let t = 0; t < 100; t++) {
    const type = Math.random();
    let L, R; // [top, bottom] or [tenths] for a decimal
    if (type < 0.4) { const b = pickOne([3, 4, 5, 6, 8, 10, 12]), [a, c] = distinctPick(2, 1, b - 1); L = [a, b]; R = [c, b]; }
    else if (type < 0.7) { const a = Math.random() < 0.6 ? 1 : rnd(2, 3), [b, d] = distinctPick(2, a + 1, 12); L = [a, b]; R = [a, d]; }
    else {
      L = Math.random() < 0.25 ? [1, 2] : [rnd(1, 9), 10];
      const v = L[0] * 10 / L[1];
      R = [Math.random() < 0.4 ? v : pickOne(range(1, 9).filter(k => k !== v))];
    }
    if (Math.random() < 0.5) [L, R] = [R, L];
    // compare a/b with c/d as a·d against c·b (a decimal k is k/10)
    const fr = x => x.length === 2 ? x : [x[0], 10];
    const [a, b] = fr(L), [c, d] = fr(R), right = a * d < c * b ? 0 : a * d === c * b ? 1 : 2;
    const txt = x => x.length === 2 ? `${x[0]}/${x[1]}` : `0.${x[0]}`, html = x => x.length === 2 ? frHtml(...x) : `0.${x[0]}`;
    const words = x => x.length === 2 ? `${x[0]} over ${x[1]}` : `0.${x[0]}`;
    return { kind: 'tap', l: txt(L), r: txt(R), top: `${html(L)} <span class="bx"></span> ${html(R)}`, tc: 5, th: 2.3, tiles: CMP_TILES, right, say: `${words(L)}, and ${words(R)}. Which sign goes in the box?`, ans: CMP_TILES[right].label };
  }
}
// a heap of 1 to 10 dots, scattered over a 4 × 4 grid with a little wobble, so she has to count
const heapSvg = n => {
  const cells = shuffled(range(0, 15)).slice(0, n), j = () => (Math.random() * 3 - 1.5).toFixed(1);
  const dots = cells.map(c => `<circle cx="${(c % 4) * 10 + 5}" cy="${Math.floor(c / 4) * 10 + 5}" r="3.4" transform="translate(${j()} ${j()})"/>`).join('');
  return `<svg viewBox="-1 -1 42 42" style="width:1.5em;height:1.5em" fill="currentColor">${dots}</svg>`;
};
// Year 0 (G1c): the heaps are stars, fish, apples or balls, the same things in both; "more", "fewer" or the same
const thingHeapSvg = (n, thing) => {
  const j = () => (Math.random() * 1.6 - 0.8).toFixed(1);
  return `<svg viewBox="-1 -1 42 42" style="width:1.5em;height:1.5em">${shuffled(range(0, 15)).slice(0, n).map(c => `<g class="thing" transform="translate(${(c % 4) * 10 + 5} ${Math.floor(c / 4) * 10 + 5}) translate(${j()} ${j()}) scale(.7)" stroke="${INK}" stroke-width=".8" stroke-linejoin="round">${COUNT_THINGS[thing]}</g>`).join('')}</svg>`;
};
function cmp0Q() {
  const same = Math.random() < 0.2, more = Math.random() < 0.5, thing = pickOne(Object.keys(COUNT_THINGS)), a = rnd(1, 10);
  let b = a;
  while (!same && b === a) b = rnd(1, 10);
  const word = more ? 'more' : 'fewer', top = `Which has ${word}?`, right = a === b ? 1 : (a > b) === more ? 0 : 2;
  const tiles = [{ html: thingHeapSvg(a, thing), label: 'left', say: 'this one' }, SAME_TILE, { html: thingHeapSvg(b, thing), label: 'right', say: 'this one' }];
  return { kind: 'tap', yr: 0, form: 'things', l: String(a), r: String(b), more, thing, top, tc: top.length * 0.5, tiles, right, quiet: true, big: true, topf: 0.3, say: `Which has ${word} ${thing}? Or are they the same?`, ans: tiles[right].label };
}
const SAME_TILE = { html: '<span class="tsm">same</span>', label: 'same', say: 'the same' };
// More or less, Year 1 (B2): two heaps of dots (1 to 10) or two numbers (to 20),
// "Which has more?" or "fewer?"; the tiles are the two heaps (or numbers) and
// "same" between them. No < > signs (Year 2). About one in five the same.
function cmp1Q(kinds) {
  for (let t = 0; t < 100; t++) {
    const dots = pickOne(kinds) === 'dots', same = Math.random() < 0.2, more = Math.random() < 0.5, top = dots ? 10 : 20;
    let a = rnd(1, top), b;
    if (same) b = a;
    else if (!dots && a > 10 && Math.random() < 0.3) b = a - 10; // 14 and 4
    else b = Math.random() < 0.7 ? a + pickOne([-3, -2, -1, 1, 2, 3]) : rnd(1, top);
    if (b < 1 || b > top || (!same && a === b)) continue;
    if (Math.random() < 0.5) [a, b] = [b, a];
    const right = a === b ? 1 : (a > b) === more ? 0 : 2, word = dots ? (more ? 'more' : 'fewer') : (more ? 'more' : 'less');
    const tiles = dots ? [{ html: heapSvg(a), label: 'left', say: 'this one' }, SAME_TILE, { html: heapSvg(b), label: 'right', say: 'this one' }]
      : [{ html: String(a), label: String(a), say: String(a) }, SAME_TILE, { html: String(b), label: String(b), say: String(b) }];
    const top_ = dots ? `Which has ${word}?` : `Which is ${word}?`;
    return {
      kind: 'tap', yr: 1, form: dots ? 'heaps' : 'nums', l: String(a), r: String(b), more, top: top_, tc: top_.length * 0.5, tiles, right, quiet: true, big: true, topf: 0.3,
      say: dots ? `Which has ${word} dots? Or are they the same?` : `Which is ${word}, ${a} or ${b}? Or are they the same?`, ans: tiles[right].label,
    };
  }
  return { kind: 'tap', yr: 1, form: 'nums', l: '12', r: '15', more: true, top: 'Which is more?', tc: 7, tiles: [{ html: '12', label: '12', say: '12' }, SAME_TILE, { html: '15', label: '15', say: '15' }], right: 2, quiet: true, say: 'Which is more, 12 or 15? Or are they the same?', ans: '15' };
}
// More or less, Year 2 (D1a): numbers to 120 with the signs < = > (16 and 61,
// 104 and 14, a ten apart); about one in five the same. Numbers only.
function cmp2Q() {
  const [l, r] = Math.random() < 0.2 ? (n => [n, n])(rnd(1, 120)) : near120(), right = l < r ? 0 : l === r ? 1 : 2;
  return { kind: 'tap', yr: 2, l: String(l), r: String(r), top: `${l} <span class="bx"></span> ${r}`, tc: (String(l).length + String(r).length + 3) * 0.56, tiles: CMP_TILES, right, say: `${l}, and ${r}. Which sign goes in the box?`, ans: CMP_TILES[right].label };
}
// More or less, Year 3 (E1a): Numbers to 1,000 (near1000), or Sums: two close
// facts from the 2, 3, 4, 5, 8, 10 tables (4 × 6 and 3 × 8, 24 ÷ 3 and 5 × 2), or
// hundreds and tens (300 + 40 and 350 − 10). About one in five the same.
const FACTS3 = TABLES3.flatMap(t => range(2, 10).flatMap(k => [[k, '×', t], [k * t, '÷', t]]));
// Fractions, Year 3 (E1c): two unit fractions to twelfths (1/12 and 1/6) or the
// same bottom number (3/8 and 5/8), each over a small bar the same length with its
// parts shaded, so she can see which is bigger. Never equal.
function cmpFrac3Q() {
  let L, R;
  if (Math.random() < 0.5) { const [b, d] = distinctPick(2, 2, 12); L = [1, b]; R = [1, d]; }
  else { const b = pickOne([3, 4, 5, 6, 8, 10, 12]), [a, c] = distinctPick(2, 1, b - 1); L = [a, b]; R = [c, b]; }
  const right = L[0] * R[1] < R[0] * L[1] ? 0 : 2;
  const side = x => `<span class="tfc">${frHtml(...x)}${fracMini(x[0], x[1], 3)}</span>`;
  return {
    kind: 'tap', yr: 3, type: 'frac', l: `${L[0]}/${L[1]}`, r: `${R[0]}/${R[1]}`, top: `<span class="tfd">${side(L)}<span class="bx" style="margin-top:.6em"></span>${side(R)}</span>`,
    tc: 7.6, th: 3.3, topf: 0.66, tiles: CMP_TILES, right, say: `${L[0]} over ${L[1]}, and ${R[0]} over ${R[1]}. Which sign goes in the box?`, ans: CMP_TILES[right].label,
  };
}
function cmp3Q(kinds) {
  kinds = kinds.filter(x => ['num', 'sum', 'frac'].includes(x)); if (!kinds.length) kinds = ['num'];
  for (let t = 0; t < 200; t++) {
    const kind = pickOne(kinds), same = Math.random() < 0.2;
    if (kind === 'frac') return cmpFrac3Q();
    let l, r, lv, rv;
    if (kind === 'num') {
      [lv, rv] = same ? (n => [n, n])(rnd(100, 999)) : near1000(); l = String(lv); r = String(rv);
    } else if (Math.random() < 0.5) { // two table facts, close together
      const A = pickOne(FACTS3), a = sideVal(A), near = FACTS3.filter(B => B[0] !== A[0] && !(A[1] === '×' && B[1] === '×' && B[0] === A[2]) && (same ? sideVal(B) === a : sideVal(B) !== a && Math.abs(sideVal(B) - a) <= 6));
      if (!near.length) continue;
      const B = pickOne(near), flip = s => s[1] === '×' && Math.random() < 0.5 ? [s[2], '×', s[0]] : s;
      l = flip(A).join(' '); lv = a; r = flip(B).join(' '); rv = sideVal(B);
    } else { // hundreds and tens: 300 + 40 and 350 − 10
      const x = rnd(1, 9) * 100, y = rnd(1, 9) * 10, k = pickOne([10, 20, 50]);
      lv = x + y; l = `${x} + ${y}`;
      rv = same ? lv : lv + pickOne([-1, 1]) * pickOne([10, 10, 1, 100]);
      if (rv - k < 10 || rv + k > 1000) continue;
      r = Math.random() < 0.5 ? `${rv + k} − ${k}` : `${rv - k} + ${k}`;
    }
    if (kind !== 'num' && l === r) continue;
    if (Math.random() < 0.5) [l, lv, r, rv] = [r, rv, l, lv];
    const right = lv < rv ? 0 : lv === rv ? 1 : 2;
    return { kind: 'tap', yr: 3, type: kind, l, r, top: `${l} <span class="bx"></span> ${r}`, tc: (l.length + r.length + 3) * 0.56, tiles: CMP_TILES, right, say: `${signWords(l)}, and ${signWords(r)}. Which sign goes in the box?`, ans: CMP_TILES[right].label };
  }
  return { kind: 'tap', yr: 3, type: 'num', l: '313', r: '330', top: '313 <span class="bx"></span> 330', tc: 5, tiles: CMP_TILES, right: 0, say: '313, and 330. Which sign goes in the box?', ans: '<' };
}
// More or less, Year 6 (F1d): the same amount written two ways: a fraction, a decimal
// or a percent on each side, never the same way twice (3/4 and 0.7, 31% and 0.31).
// Fractions are ones she should know (halves, quarters, fifths, tenths) or hundredths.
// About one in four equal; often the trap is the same digits (1/4 and 0.14, 0.4 and 4%).
const FR6 = [[1, 2], [1, 4], [3, 4], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 10], [3, 10], [7, 10], [9, 10]];
function cmp6Q() {
  const P6 = v => S5(`${v}%`, [v, 100], null, `${v} percent`), dec = v => D5(v, v % 10 ? 2 : 1); // v in hundredths
  for (;;) {
    const forms = distinctPick(2, 0, 2).sort((x, y) => x - y), same = Math.random() < 0.25; // 0 fraction, 1 decimal, 2 percent
    let L, v, traps;
    if (forms[0] === 0) {
      const [n, d] = Math.random() < 0.75 ? pickOne(FR6) : [rnd(1, 99), 100];
      if (d === 100 && n % 10 === 0) continue;
      L = F5(n, d); v = n * 100 / d;
      traps = d === 100 ? [n % 10 * 10 + Math.floor(n / 10), n < 10 ? n * 10 : n - 10] : d === 10 ? [n] : [n * 10 + d, d * 10]; // 3/10 and 3%, 1/4 and 14% or 0.4
    } else {
      v = rnd(1, 99); L = dec(v);
      traps = v % 10 === 0 ? [v / 10] : v < 10 ? [v * 10] : [v % 10 * 10 + Math.floor(v / 10)]; // 0.4 and 4%, 0.07 and 70%, 0.31 and 13%
    }
    const w = same ? v : Math.random() < 0.4 ? pickOne(traps) : v + pickOne([-1, 1]) * pickOne([1, 2, 5, 10]);
    if (w < 1 || w > 99 || (!same && w === v)) continue;
    let R = forms[1] === 1 ? dec(w) : P6(w);
    if (Math.random() < 0.5) [L, R] = [R, L];
    const c = cmpV(L, R), right = c < 0 ? 0 : c === 0 ? 1 : 2;
    return {
      kind: 'tap', yr: 6, type: 'mix', l: L.t, r: R.t, top: `${L.h} <span class="bx"></span> ${R.h}`, tc: 5.6, ...(forms[0] === 0 ? { th: 2.3, topf: 0.55 } : {}),
      tiles: CMP_TILES, right, say: `${L.s}, and ${R.s}. Which sign goes in the box?`, ans: CMP_TILES[right].label,
    };
  }
}
// the kinds each year has (Year 6 is always its one mix)
const CMP_KINDS = { 0: ['dots'], 1: ['dots', 'num'], 2: ['num'], 3: ['num', 'sum', 'frac'], 4: ['num', 'sum', 'frac'], 5: ['num', 'sum', 'dec', 'frac'] };
function cmpQ(yr, kinds) {
  if (yr === 0) return cmp0Q();
  if (yr === 1) { const k = kinds.filter(x => x === 'dots' || x === 'num'); return cmp1Q(k.length ? k : ['dots']); }
  if (yr === 2) return cmp2Q();
  if (yr === 3) return cmp3Q(kinds);
  if (yr === 5) return cmp5Q(kinds);
  if (yr === 6) return cmp6Q();
  kinds = kinds.filter(x => ['num', 'sum', 'frac'].includes(x)); if (!kinds.length) kinds = ['num'];
  for (let t = 0; t < 200; t++) {
    const kind = pickOne(kinds), same = Math.random() < 0.2;
    let l, r, lv, rv;
    if (kind === 'frac') return cmpFracQ();
    if (kind === 'num') { // numbers to 10,000
      lv = rnd(1000, 9999);
      if (same) rv = lv;
      else if (Math.random() < 0.6) { const d = [...String(lv)], [i, j] = distinctPick(2, 0, 3); [d[i], d[j]] = [d[j], d[i]]; rv = +d.join(''); }
      else rv = lv + pickOne([-1, 1]) * pickOne([1, 10, 100, 1000]);
      if (rv < 1000 || rv > 10000 || (!same && rv === lv)) continue;
      l = String(lv); r = String(rv);
    } else if (Math.random() < 0.5) { // two times-table facts, close together
      const [a, b] = pickOne(TIMES_PAIRS), near = TIMES_PAIRS.filter(([c, d]) => (c !== a || d !== b) && (same ? c * d === a * b : c * d !== a * b && Math.abs(c * d - a * b) <= 12));
      if (!near.length) continue;
      const [c, d] = pickOne(near), flip = p => Math.random() < 0.5 ? p : [p[1], p[0]];
      l = flip([a, b]).join(' × '); lv = a * b; r = flip([c, d]).join(' × '); rv = c * d;
    } else { // thousands and hundreds: 3000 + 400 and 3500 − 100
      const x = rnd(1, 9) * 1000, y = rnd(1, 9) * 100, k = pickOne([100, 200, 500]);
      lv = x + y; l = `${x} + ${y}`;
      rv = same ? lv : lv + pickOne([-1, 1]) * pickOne([100, 100, 10, 1000]);
      if (rv - k < 100 || rv + k > 10000) continue;
      r = Math.random() < 0.5 ? `${rv + k} − ${k}` : `${rv - k} + ${k}`;
    }
    if (kind !== 'num' && l === r) continue; // the same sum printed on both sides
    if (Math.random() < 0.5) [l, lv, r, rv] = [r, rv, l, lv];
    const right = lv < rv ? 0 : lv === rv ? 1 : 2;
    return { kind: 'tap', l, r, top: `${l} <span class="bx"></span> ${r}`, tc: (l.length + r.length + 3) * 0.56, tiles: CMP_TILES, right, say: `${signWords(l)}, and ${signWords(r)}. Which sign goes in the box?`, ans: CMP_TILES[right].label };
  }
  return { kind: 'tap', l: '4071', r: '4701', top: '4071 <span class="bx"></span> 4701', tc: 6.2, tiles: CMP_TILES, right: 0, say: '4071, and 4701. Which sign goes in the box?', ans: '<' };
}
// More or less, Year 5 (C2): six-digit numbers, both sides to work out, decimals
// to two places, fractions where one bottom number is a multiple of the other.
// About one in five equal.
function cmp5Q(kinds) {
  kinds = kinds.filter(x => ['num', 'sum', 'dec', 'frac'].includes(x)); if (!kinds.length) kinds = ['num'];
  for (let t = 0; t < 200; t++) {
    const kind = pickOne(kinds), p = pair5(kind, Math.random() < 0.2);
    if (!p) continue;
    const [L, R] = Math.random() < 0.5 ? p : [p[1], p[0]], c = cmpV(L, R), right = c < 0 ? 0 : c === 0 ? 1 : 2;
    if (L.t === R.t && kind !== 'num') continue; // the same sum printed on both sides
    return {
      kind: 'tap', yr: 5, type: kind, l: L.t, r: R.t, top: `${L.h} <span class="bx"></span> ${R.h}`, tc: kind === 'frac' ? 5 : (L.t.length + R.t.length + 3) * 0.56, ...(kind === 'frac' ? { th: 2.3, topf: 0.55 } : {}),
      tiles: CMP_TILES, right, say: `${L.s}, and ${R.s}. Which sign goes in the box?`, ans: CMP_TILES[right].label,
    };
  }
  return { kind: 'tap', yr: 5, type: 'dec', l: '0.12', r: '0.2', top: '0.12 <span class="bx"></span> 0.2', tc: 5.6, tiles: CMP_TILES, right: 0, say: '0.12, and 0.2. Which sign goes in the box?', ans: '<' };
}
// Balance: an equation with one box, often something to work out on both
// sides (36 + 17 = ☐ + 20). Always exactly one whole-number answer.
const BAL_OP = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b, '÷': (a, b) => a / b };
const sideVal = s => s.length === 1 ? s[0] : BAL_OP[s[1]](s[0], s[2]);
// Year 1 (B2): one-digit + and − on both sides (2 + 5 = 3 + ☐, 7 − ☐ = 4 + 1),
// both sides 2 to 10, drawn over a level see-saw
function bal1Q() {
  for (let t = 0; t < 200; t++) {
    const v = rnd(2, 10), L = oneDigitEx(v), R = oneDigitEx(v);
    if (L[0] === R[0] || L[2] === R[2] || L[0] === R[2] || L[2] === R[0]) continue; // the same number on both sides gives it away
    const [S, i] = pickOne([[L, 0], [L, 2], [R, 0], [R, 2]]), ans = S[i];
    const side = s => (s === S ? s.map((x, j) => j === i ? '☐' : x) : s).join(' ');
    const text = `${side(L)} = ${side(R)}`;
    return { kind: 'bal', yr: 1, saw: true, text, ans, say: signWords(text).replace('equals', 'is the same as').replace('☐', 'what') + '?' };
  }
  return { kind: 'bal', yr: 1, saw: true, text: '2 + 5 = 3 + ☐', ans: 4, say: '2 plus 5 is the same as 3 plus what?' };
}
// Year 2 (D1a): + and − on both sides with numbers close together (18 + ☐ = 17 + 6,
// 15 − ☐ = 14 − 3), and the 2, 5, 10 tables with one side a number (☐ × 5 = 20,
// 6 ÷ ☐ = 2); the box is always on a side with a sign. Numbers to 100, over
// the same level see-saw as Year 1.
function bal2Q() {
  for (let t = 0; t < 200; t++) {
    let L, R;
    if (Math.random() < 0.55) {
      const op = pickOne(['+', '+', '−']), a = rnd(11, 40), c = a + pickOne([-3, -2, -1, 1, 2, 3]), d = rnd(2, 9);
      L = [a, op, op === '+' ? c + d - a : a - c + d]; R = [c, op, d]; // a + x = c + d, a − x = c − d
    } else {
      const s = pickOne([2, 5, 10]), o = rnd(2, 10), [x, y] = Math.random() < 0.5 ? [o, s] : [s, o];
      L = Math.random() < 0.5 ? [x, '×', y] : [x * y, '÷', y]; R = [sideVal(L)];
    }
    const slots = R.length === 1 ? [[L, 0], [L, 2]] : [[L, 0], [L, 2], [R, 0], [R, 2]];
    const [S, i] = pickOne(slots), ans = S[i];
    const nums = [...L, ...R].filter(x => typeof x === 'number');
    if (nums.some(x => !Number.isInteger(x) || x < 1 || x > 100) || sideVal(L) !== sideVal(R) || sideVal(L) < 1) continue;
    if (R.length === 3 && (L[0] === R[0] || L[2] === R[2] || L[0] === R[2] || L[2] === R[0])) continue; // the same number on both sides gives it away
    if (Math.random() < 0.5) [L, R] = [R, L];
    const side = s => (s === S ? s.map((x, j) => j === i ? '☐' : x) : s).join(' ');
    const text = `${side(L)} = ${side(R)}`;
    return { kind: 'bal', yr: 2, saw: true, text, ans, say: signWords(text).replace('equals', 'is the same as').replace('☐', 'what') + '?' };
  }
  return { kind: 'bal', yr: 2, saw: true, text: '18 + ☐ = 17 + 6', ans: 5, say: '18 plus what is the same as 17 plus 6?' };
}
// Year 3 (E1a): numbers to 1,000 and all four signs. A three-digit + or − against
// a number (217 − ☐ = 105), a 2, 3, 4, 5, 8, 10 table fact (☐ ÷ 3 = 8), close
// numbers on both sides (329 + ☐ = 331 + 40), and a fact against a small sum
// (12 ÷ 3 = 5 − ☐). No see-saw (Year 4 has none either).
function bal3Q() {
  for (let t = 0; t < 200; t++) {
    const type = pickOne(['one', 'one', 'fact', 'both', 'mix']);
    let L, R;
    if (type === 'one') { const a = rnd(100, 999); L = [a, pickOne(['+', '−']), pickOne([rnd(2, 9), rnd(1, 9) * 10, rnd(1, 9) * 100, rnd(11, 99)])]; R = [sideVal(L)]; }
    else if (type === 'fact') { L = fact3(); R = [sideVal(L)]; }
    else if (type === 'both') {
      const op = pickOne(['+', '+', '−']), a = rnd(100, 900), c = a + pickOne([-3, -2, -1, 1, 2, 3, -20, -10, 10, 20]), d = rnd(2, 99);
      L = [a, op, op === '+' ? c + d - a : a - c + d]; R = [c, op, d];
    } else { L = fact3(); R = smallEx(sideVal(L)); }
    const slots = R.length === 1 ? [[L, 0], [L, 2]] : [[L, 0], [L, 2], [R, 0], [R, 2]];
    const [S, i] = pickOne(slots), ans = S[i];
    const nums = [...L, ...R].filter(x => typeof x === 'number');
    if (nums.some(x => !Number.isInteger(x) || x < 1 || x > 1000) || sideVal(L) !== sideVal(R) || sideVal(L) < 1) continue;
    if (R.length === 3 && (L[0] === R[0] || L[2] === R[2] || L[0] === R[2] || L[2] === R[0])) continue; // the same number on both sides gives it away
    if (Math.random() < 0.5) [L, R] = [R, L];
    const side = s => (s === S ? s.map((x, j) => j === i ? '☐' : x) : s).join(' ');
    const text = `${side(L)} = ${side(R)}`;
    return { kind: 'bal', yr: 3, type, text, ans, say: signWords(text).replace('equals', 'is the same as').replace('☐', 'what') + '?' };
  }
  return { kind: 'bal', yr: 3, type: 'one', text: '217 − ☐ = 105', ans: 112, say: '217 take away what is the same as 105?' };
}
function balQ(yr) {
  if (yr === 1) return bal1Q();
  if (yr === 2) return bal2Q();
  if (yr === 3) return bal3Q();
  const max = yr === 5 ? 999999 : 9999;
  for (let t = 0; t < 200; t++) {
    const type = yr === 5 ? pickOne(['place', 'place', 'place', 'hund', 'hund', 'thou', 'tens']) : pickOne(['one', 'one', 'ten', 'add', 'add', 'mul', 'sub', 'mix']);
    let L, R;
    if (type === 'place') { // Year 5: 999999 − ☐ = 899999: one digit of a six-digit number changes
      const a = rnd(100000, 999999), k = rnd(0, 5), dk = Math.floor(a / 10 ** k) % 10, op = pickOne(['+', '−']);
      if (op === '−' ? dk < 1 : dk > 8) continue;
      const x = (op === '−' ? rnd(1, dk) : rnd(1, 9 - dk)) * 10 ** k;
      L = [a, op, x]; R = [sideVal(L)];
    } else if (type === 'hund') { // Year 5: ☐ × 100 = 4500, 36000 ÷ ☐ = 360, 45 × ☐ = 45000
      const p = pickOne([10, 100, 1000]), k = rnd(2, 999);
      L = Math.random() < 0.5 ? [k, '×', p] : [k * p, '÷', p]; R = [sideVal(L)];
    } else if (type === 'thou') { // Year 5: 45000 + 27000 = ☐ + 30000
      const a = rnd(11, 89) * 1000, b = rnd(11, 89) * 1000, c = Math.random() < 0.5 ? rnd(1, 9) * 10000 : a + pickOne([-3, -2, -1, 1, 2, 3]) * 1000;
      L = [a, '+', b]; R = [c, '+', a + b - c];
    } else if (type === 'tens') { // Year 5: 60 × 80 = ☐ × 40 (a times-table fact with tens)
      const [a, b] = pickOne(TIMES12), other = TIMES12.filter(([c, d]) => c * d === a * b && c !== a && c !== b);
      if (!other.length) continue;
      const [c, d] = pickOne(other);
      L = [a * 10, '×', b * 10]; R = Math.random() < 0.5 ? [c * 10, '×', d * 10] : [d * 10, '×', c * 10];
    } else if (type === 'one') { // 4200 − ☐ = 4001: four digits, the other side a plain number
      const a = Math.random() < 0.5 ? rnd(11, 99) * 100 : rnd(1000, 9999), op = pickOne(['+', '−']);
      L = [a, op, rnd(2, 999)]; R = [sideVal(L)];
    } else if (type === 'ten') { // ☐ ÷ 10 = 12, ☐ × 10 = 450, 7 × ☐ = 56
      const k = rnd(2, 99), d = rnd(2, 10);
      L = pickOne([[k * 10, '÷', 10], [k, '×', 10], [rnd(2, 12), '×', rnd(2, 10)], [rnd(2, 10) * d, '÷', d]]); R = [sideVal(L)];
    } else if (type === 'add') { // 36 + 17 = ☐ + 20
      const a = rnd(12, 79), b = rnd(12, 79), c = Math.random() < 0.5 ? rnd(1, 9) * 10 : a + pickOne([-3, -2, -1, 1, 2, 3]);
      L = [a, '+', b]; R = [c, '+', a + b - c];
    } else if (type === 'mul') { // 6 × 8 = ☐ × 4
      const [a, b] = pickOne(TIMES12), other = TIMES12.filter(([c, d]) => c * d === a * b && c !== a && c !== b);
      if (!other.length) continue;
      const [c, d] = pickOne(other);
      L = Math.random() < 0.5 ? [a, '×', b] : [b, '×', a]; R = Math.random() < 0.5 ? [c, '×', d] : [d, '×', c];
    } else if (type === 'sub') { // 64 − 25 = ☐ − 30
      const a = rnd(30, 99), b = rnd(10, a - 5), c = a - b + rnd(1, 9) * 10;
      L = [a, '−', b]; R = [c, '−', c - (a - b)];
    } else { // 250 + ☐ = 300 + 75
      const a = rnd(1, 9) * 50, c = rnd(1, 9) * 100, d = rnd(5, 95);
      L = [a, '+', c + d - a]; R = [c, '+', d];
    }
    // which number is the box: one of the four when both sides have a sum, else on the sum side
    const slots = R.length === 1 ? [[L, 0], [L, 2]] : [[L, 0], [L, 2], [R, 0], [R, 2]];
    const [S, i] = pickOne(slots), ans = S[i];
    const nums = [...L, ...R].filter(x => typeof x === 'number');
    if (nums.some(x => !Number.isInteger(x) || x < 1 || x > max) || sideVal(L) !== sideVal(R)) continue;
    if (R.length === 3 && (L[0] === R[0] || L[2] === R[2] || L[0] === R[2] || L[2] === R[0])) continue; // the same number on both sides gives it away
    if (Math.random() < 0.5) [L, R] = [R, L];
    const side = s => (s === S ? s.map((x, j) => j === i ? '☐' : x) : s).join(' ');
    const text = `${side(L)} = ${side(R)}`;
    return { kind: 'bal', ...(yr === 5 ? { yr } : {}), text, ans, say: signWords(text).replace('equals', 'is the same as').replace('☐', 'what') + '?' };
  }
  return yr === 5 ? { kind: 'bal', yr, text: '999999 − ☐ = 899999', ans: 100000, say: '999999 take away what is the same as 899999?' }
    : { kind: 'bal', text: '36 + 17 = ☐ + 20', ans: 33, say: '36 plus 17 is the same as what plus 20?' };
}
const TIMES12 = range(2, 12).flatMap(a => range(a, 12).map(b => [a, b]));
// Rounding to the nearest 10, 100 or 1,000 (numbers to 10,000), or tenths to
// the nearest whole number. The number line kind is never exactly halfway;
// Just numbers can be, and halfway rounds up.
// Year 5 (C2): six-digit numbers to the nearest 1,000, 10,000 or 100,000 (the
// answer never reaches a million), tenths or hundredths to the nearest whole
// number, and dollars and cents to the nearest dollar ("$" printed before the line).
function round5Q(line) {
  for (let t = 0; t < 100; t++) {
    const ty = pickOne([1000, 10000, 100000, 't', 'h', '$']);
    let shown, lo, frac, u = 1, word = 'whole number', pre = '';
    if (typeof ty === 'number') {
      u = ty; word = String(u);
      const n = rnd(100000, 1000000 - u / 2 - 1);
      if (n % u === 0) continue;
      lo = Math.floor(n / u) * u; frac = (n - lo) / u; shown = String(n);
    } else if (ty === 't') { const n = rnd(1, 999); if (n % 10 === 0) continue; lo = Math.floor(n / 10); frac = (n % 10) / 10; shown = (n / 10).toFixed(1); }
    else { // hundredths, or cents
      const n = ty === '$' ? rnd(101, 9999) : rnd(1, 9999);
      if (n % 10 === 0 && ty === 'h') continue; // two places
      if (n % 100 === 0) continue;
      lo = Math.floor(n / 100); frac = (n % 100) / 100; shown = (n / 100).toFixed(2);
      if (ty === '$') { shown = '$' + shown; word = 'dollar'; pre = '$'; }
    }
    if (line && frac === 0.5) continue;
    const hi = lo + u, q = { yr: 5, n: shown, lo, hi, pos: frac, cap: `to the nearest ${word}`, say: `Round ${shown} to the nearest ${word}.`, ans: frac >= 0.5 ? hi : lo };
    if (pre) q.pre = pre;
    return { kind: line ? 'rline' : 'rnum', ...q };
  }
  return { kind: 'rnum', yr: 5, n: '3.47', lo: 3, hi: 4, pos: 0.47, cap: 'to the nearest whole number', say: 'Round 3.47 to the nearest whole number.', ans: 3 };
}
function roundQ(yr, kinds) {
  if (yr === 5) return round5Q(pickOne(kinds) === 'line');
  for (let t = 0; t < 100; t++) {
    // Year 2 (D1b): nearest 10, numbers to 120; Year 3 (E1a): nearest 10 or 100, numbers to 1,000
    const line = pickOne(kinds) === 'line', u = yr === 2 ? 10 : yr === 3 ? pickOne([10, 100]) : pickOne([10, 100, 1000, 1]);
    let shown, lo, frac;
    if (yr === 2) { const n = rnd(11, 119); if (n % 10 === 0) continue; lo = n - n % 10; frac = (n % 10) / 10; shown = String(n); }
    else if (yr === 3) { const n = rnd(u + 1, 999); if (n % u === 0) continue; lo = n - n % u; frac = (n % u) / u; shown = String(n); }
    else if (u === 1){ const n10 = rnd(1, 99); if (n10 % 10 === 0) continue; lo = Math.floor(n10 / 10); frac = (n10 % 10) / 10; shown = (n10 / 10).toFixed(1); }
    else { const n = rnd(u + 1, 9999); if (n % u === 0) continue; lo = Math.floor(n / u) * u; frac = (n - lo) / u; shown = String(n); }
    if (line && frac === 0.5) continue;
    const hi = lo + u, word = u === 1 ? 'whole number' : String(u);
    const q = { n: shown, lo, hi, pos: frac, cap: `to the nearest ${word}`, say: `Round ${shown} to the nearest ${word}.`, ans: frac >= 0.5 ? hi : lo };
    return line ? { kind: 'rline', ...q } : { kind: 'rnum', ...q };
  }
  return { kind: 'rnum', n: '3472', lo: 3400, hi: 3500, pos: 0.72, cap: 'to the nearest 100', say: 'Round 3472 to the nearest 100.', ans: 3500 };
}
// a number line between the two answers it could round to, the number on an arrow
const rlineSvg = q => {
  // six-digit labels (Year 5) need a little more room at each end
  const pad = Math.max(String(q.n).length, String(q.hi).length) >= 6 ? 8 : 0, W = 128 + 2 * pad;
  let s = `<svg viewBox="${-4 - pad} -16 ${W} 56" fill="none" stroke="currentColor" style="width:${(W / 12).toFixed(2)}em;height:4.67em"><line x1="10" y1="22" x2="110" y2="22" stroke-width="1.2"/>`;
  for (let i = 0; i <= 10; i++) { const x = 10 + i * 10, e = i === 0 || i === 10; s += `<line x1="${x}" y1="${e ? 16 : 18}" x2="${x}" y2="${e ? 28 : 26}" stroke-width="${e ? 1.2 : .9}"/>`; }
  const ax = 10 + q.pos * 100, lx = Math.min(Math.max(ax, 14), 106);
  s += `<path d="M${ax} 4v10" stroke-width="1.4"/><path d="M${ax - 3.2} 10.5 L${ax} 15.5 L${ax + 3.2} 10.5z" fill="currentColor" stroke="none"/>`;
  const lab = (x, y, v) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="8.5" font-weight="700" fill="currentColor" stroke="none" font-family="system-ui, sans-serif">${v}</text>`;
  const p = q.pre || '';
  return s + lab(lx, -3, q.n) + lab(10, 38, p + q.lo) + lab(110, 38, p + q.hi) + '</svg>';
};
// Decimals, Year 4: tenths. A decimal answer is two blanks round a printed
// point (q.two, q.dp = 1): parts [ones, tenths]. A whole answer (0.7 × 10) is
// an ordinary "= ___" card. Values are kept in tenths (13 = 1.3) so they stay exact.
const tenths = v => (v / 10).toFixed(1);
const DEC_KINDS = ['pic', 'line', 'addsub', 'ten'];
const decTwo = (v, q) => ({ kind: 'dec', two: true, dp: 1, parts: [Math.floor(v / 10), v % 10], v, ans: tenths(v), ...q });
function decQ(yr, kinds) {
  const kind = pickOne(kinds);
  if (yr === 6) return dec6Q(kind);
  if (yr === 5) return dec5Q(kind);
  if (kind === 'pic') {
    if (Math.random() < 0.25) { // the fraction link: 3/10 = 0.3, 1/2 = 0.5
      const [n, d] = Math.random() < 0.3 ? [1, 2] : [rnd(1, 9), 10];
      return decTwo(n * 10 / d, { form: 'frac', n, d, say: `${n} over ${d}. Write it as a decimal.` });
    }
    return decTwo(rnd(0, 2) * 10 + rnd(1, 9), { form: 'bars' }); // full bars are ones, then some tenths
  }
  if (kind === 'line') { const v = pickOne([...range(1, 9), ...range(11, 19)]); return decTwo(v, { form: 'line' }); }
  if (kind === 'addsub') { // 1.3 + 0.2, 2.5 − 0.4; crossing a whole about a third of the time (0.8 + 0.5)
    const cross = Math.random() < 1 / 3;
    for (let t = 0; t < 300; t++) {
      const op = pickOne(['+', '−']), a = rnd(0, 8) * 10 + rnd(1, 9), b = (Math.random() < 0.7 ? 0 : rnd(1, 2)) * 10 + rnd(1, 9);
      const r = op === '+' ? a + b : a - b;
      if (r <= 0 || r % 10 === 0 || r > 99 || (op === '+' ? a % 10 + b % 10 > 10 : a % 10 < b % 10) !== cross) continue;
      const text = `${tenths(a)} ${op} ${tenths(b)}`;
      return decTwo(r, { form: 'expr', text, say: signWords(text) });
    }
    return decTwo(15, { form: 'expr', text: '1.3 + 0.2', say: '1.3 plus 0.2' });
  }
  // × and ÷ by 10: 7 ÷ 10 = 0.7, 23 ÷ 10 = 2.3 (two blanks); 0.7 × 10 = 7 (one blank)
  let k = rnd(1, 99); while (k % 10 === 0) k = rnd(1, 99);
  if (Math.random() < 0.5) return decTwo(k, { form: 'expr', text: `${k} ÷ 10`, say: `${k} divided by 10` });
  return { kind: 'expr', text: `${tenths(k)} × 10`, say: `${tenths(k)} times 10`, ans: k };
}
// Decimals, Year 5: hundredths. Values kept in hundredths (147 = 1.47); every
// decimal answer is two blanks with q.dp = 2 (0.05 is 05 after the point; 0.3
// may be written 3 or 30). Picture: a hundred square (one full square per one);
// the fraction link 1/4, 3/4, 1/2, 37/100. Number line: one tenth cut into
// hundredths, both ends labelled (a 0-to-1 line in hundredths is too crowded to
// read on a card). Add and take away to two places, sometimes a tenth with a
// hundredth (0.4 + 0.25). × and ÷ by 10 and 100.
const dstr = v => (v / 100).toFixed(2).replace(/\.?0+$/, ''); // 30 → "0.3", 5 → "0.05", 100 → "1"
const hTwo = (v, q) => ({ kind: 'dec', yr: 5, two: true, dp: 2, parts: [Math.floor(v / 100), v % 100], v, ans: dstr(v), ...q });
function dec5Q(kind) {
  if (kind === 'pic') {
    if (Math.random() < 0.25) { // the fraction link
      const [n, d] = pickOne([[1, 4], [3, 4], [1, 2], [1, 4], [3, 4], [rnd(1, 9) * 10 + rnd(1, 9) - 10 * (Math.random() < 0.2), 100]]); // n/100: 1 to 99, never a whole tenth
      return hTwo(n * 100 / d, { form: 'frac', n, d, say: `${n} over ${d}. Write it as a decimal.` });
    }
    let v = rnd(1, 99); if (v % 10 === 0 && Math.random() < 0.6) v += rnd(1, 9);
    return hTwo((Math.random() < 0.25 ? 100 : 0) + v, { form: 'grid' });
  }
  if (kind === 'line') { // between t/10 and (t+1)/10, never on an end
    const t = rnd(0, 19), v = t * 10 + rnd(1, 9);
    return hTwo(v, { form: 'hline', lo: t * 10 });
  }
  if (kind === 'addsub') {
    for (let t = 0; t < 300; t++) {
      const op = pickOne(['+', '−']), mix = Math.random() < 0.35; // a tenth with a hundredth: 0.4 + 0.25
      let a = rnd(11, 899), b = mix ? rnd(1, 9) * 10 : rnd(11, Math.random() < 0.5 ? 99 : 499);
      if (a % 10 === 0 || (!mix && b % 10 === 0)) continue;
      if (Math.random() < 0.5) [a, b] = [b, a];
      if (op === '−' && b >= a) [a, b] = [b, a];
      const r = op === '+' ? a + b : a - b;
      if (r <= 0 || r % 100 === 0) continue;
      const text = `${dstr(a)} ${op} ${dstr(b)}`;
      return hTwo(r, { form: 'expr', text, say: signWords(text) });
    }
    return hTwo(65, { form: 'expr', text: '0.4 + 0.25', say: '0.4 plus 0.25' });
  }
  // × and ÷ by 10 and 100: 23 ÷ 10 = 2.3, 7 ÷ 100 = 0.07, 0.47 × 10 = 4.7, 0.4 × 100 = 40 (one blank)
  for (let t = 0; t < 100; t++) {
    const by = pickOne([10, 100]);
    if (Math.random() < 0.5) {
      const N = rnd(1, 999), v = N * 100 / by;
      if (N % 10 === 0) continue;
      return hTwo(v, { form: 'expr', text: `${N} ÷ ${by}`, say: `${N} divided by ${by}` });
    }
    const v = rnd(1, 999); // the number shown, in hundredths
    if (v % 100 === 0 || v * by / 100 > 9999) continue;
    const r = v * by; // the answer, in hundredths
    const text = `${dstr(v)} × ${by}`, say = `${dstr(v)} times ${by}`;
    if (r % 100 === 0) return { kind: 'expr', text, say, ans: r / 100 };
    return hTwo(r, { form: 'expr', text, say });
  }
  return hTwo(23 * 10, { form: 'expr', text: '23 ÷ 10', say: '23 divided by 10' });
}
// Decimals, Year 6 (F1c): thousandths. Values kept in thousandths (1235 = 1.235);
// every decimal answer is two blanks with q.dp = 3 (0.005 is 005 after the point;
// 0.25 may be written 25 or 250). A thousandth is too small to draw on a card, so
// Picture is the fraction link (2/5, 3/4, 45/1000) or expanded form (3 + 0.4 + 0.007).
// Number line: one hundredth cut into thousandths. Add and take away to three
// places (some a tenth or hundredth with a thousandth); × and ÷ by 10, 100, 1,000.
const tstr = v => (v / 1000).toFixed(3).replace(/\.?0+$/, ''); // 5 → "0.005", 250 → "0.25"
const kTwo = (v, q) => ({ kind: 'dec', yr: 6, two: true, dp: 3, parts: [Math.floor(v / 1000), v % 1000], v, ans: tstr(v), ...q });
function dec6Q(kind) {
  for (let t = 0; t < 300; t++) {
    if (kind === 'pic') {
      if (Math.random() < 0.5) { // the fraction link
        const f = pickOne(['fifth', 'quarter', 'th', 'th', 'h']);
        let n, d;
        if (f === 'fifth') [n, d] = [rnd(1, 4), 5];
        else if (f === 'quarter') [n, d] = pickOne([[1, 4], [3, 4], [1, 2]]);
        else if (f === 'h') { [n, d] = [rnd(1, 99), 100]; if (n % 10 === 0) continue; }
        else { [n, d] = [rnd(1, 999), 1000]; if (n % 10 === 0) continue; }
        return kTwo(n * 1000 / d, { form: 'frac', n, d, say: `${n} over ${d}. Write it as a decimal.` });
      }
      // expanded form: a thousandths part and one or two of ones, tenths, hundredths (zero parts left out)
      const ds = [rnd(1, 9), rnd(1, 9), rnd(1, 9)], keep = Math.random() < 0.5 ? 1 : 2, on = [0, 1, 2].sort(() => Math.random() - 0.5).slice(0, keep);
      const th = rnd(1, 9), place = [1000, 100, 10], parts = [0, 1, 2].filter(i => on.includes(i)).map(i => ds[i] * place[i]).concat(th);
      if (Math.random() < 1 / 3) parts.sort(() => Math.random() - 0.5); // shuffled about a third of the time
      const text = parts.map(tstr).join(' + ');
      return kTwo(sumOf(parts), { form: 'expr', text, say: signWords(text) });
    }
    if (kind === 'line') { // between t/100 and (t+1)/100, never on an end
      const h = rnd(1, 199);
      return kTwo(h * 10 + rnd(1, 9), { form: 'hline', lo: h * 10 });
    }
    if (kind === 'addsub') {
      const op = pickOne(['+', '−']), mix = Math.random() < 0.35; // a tenth or a hundredth with a thousandth: 0.4 + 0.125
      let a = rnd(11, 8999), b = mix ? (Math.random() < 0.5 ? rnd(1, 9) * 100 : rnd(1, 99) * 10) : rnd(11, Math.random() < 0.5 ? 999 : 4999);
      if (a % 10 === 0 || (!mix && b % 10 === 0)) continue;
      if (Math.random() < 0.5) [a, b] = [b, a];
      if (op === '−' && b >= a) [a, b] = [b, a];
      const r = op === '+' ? a + b : a - b;
      if (r <= 0 || r % 1000 === 0) continue;
      const text = `${tstr(a)} ${op} ${tstr(b)}`;
      return kTwo(r, { form: 'expr', text, say: signWords(text) });
    }
    // × and ÷ by 10, 100, 1,000: 7 ÷ 1000 = 0.007, 3.5 ÷ 100 = 0.035, 0.045 × 100 = 4.5, 0.007 × 1000 = 7 (one blank)
    const by = pickOne([10, 100, 1000]);
    if (Math.random() < 0.5) {
      const x = Math.random() < 0.5 ? rnd(1, 9999) * 1000 : Math.random() < 0.5 ? rnd(1, 999) * 100 : rnd(1, 999) * 10; // the number shown, in thousandths
      if (x % 10000 === 0 || x % by || (x / by) % 1000 === 0) continue; // never a round number, the answer to three places and never whole
      return kTwo(x / by, { form: 'expr', text: `${tstr(x)} ÷ ${by}`, say: `${tstr(x)} divided by ${by}` });
    }
    const v = rnd(1, 9999); // the number shown, in thousandths
    if (v % 1000 === 0 || v * by / 1000 > 9999) continue;
    const r = v * by, text = `${tstr(v)} × ${by}`, say = `${tstr(v)} times ${by}`;
    if (r % 1000 === 0) return { kind: 'expr', text, say, ans: r / 1000 };
    return kTwo(r, { form: 'expr', text, say });
  }
  return kTwo(35, { form: 'expr', text: '3.5 ÷ 100', say: '3.5 divided by 100' });
}
// a hundred square for each whole one, then one with v % 100 shaded, a column of ten at a time
function decGridSvg(v) {
  const full = Math.floor(v / 100), part = v % 100, nb = full + (part ? 1 : 0), u = 3.2, S = 10 * u, gap = 4;
  let s = '';
  for (let b = 0; b < nb; b++) {
    const x0 = b * (S + gap) + (nb === 1 ? (S + gap) / 2 : 0), k = b < full ? 100 : part; // one square sits in the middle
    for (let i = 0; i < 100; i++) { const c = Math.floor(i / 10), r = i % 10; s += `<rect x="${x0 + c * u}" y="${r * u}" width="${u}" height="${u}" fill="${i < k ? SHADE : 'white'}" stroke-width=".3"/>`; }
    s += `<rect x="${x0}" y="0" width="${S}" height="${S}" fill="none" stroke-width="1"/>`;
  }
  const W = 2 * S + gap; // always the room of two squares, so every card prints the same size
  return `<svg viewBox="-1 -1 ${W + 2} ${S + 2}" style="width:${((W + 2) / 9).toFixed(2)}em;height:${((S + 2) / 9).toFixed(2)}em" stroke="currentColor">${s}</svg>`;
}
// one tenth cut into hundredths: both ends labelled, the middle a bit longer, an arrow at the number
function decHLineSvg(q) {
  let s = `<svg viewBox="-4 0 128 40" fill="none" stroke="currentColor" style="width:10.67em;height:3.33em"><line x1="10" y1="22" x2="110" y2="22" stroke-width="1.2"/>`;
  for (let i = 0; i <= 10; i++) {
    const x = 10 + i * 10, e = i === 0 || i === 10, h = i === 5;
    s += `<line x1="${x}" y1="${e ? 15 : h ? 17 : 18.5}" x2="${x}" y2="${e ? 29 : h ? 27 : 25.5}" stroke-width="${e ? 1.2 : .8}"/>`;
  }
  const ax = 10 + (q.v - q.lo) * 10;
  s += `<path d="M${ax} 2v12" stroke-width="1.4"/><path d="M${ax - 3.2} 10.5 L${ax} 15.5 L${ax + 3.2} 10.5z" fill="currentColor" stroke="none"/>`;
  const lab = (x, t) => `<text x="${x}" y="38" text-anchor="middle" font-size="8.5" font-weight="700" fill="currentColor" stroke="none" font-family="system-ui, sans-serif">${t}</text>`;
  const [u, f] = q.dp === 3 ? [1000, 2] : [100, 1]; // Year 6: a hundredth cut into thousandths (0.23 to 0.24)
  return s + lab(10, (q.lo / u).toFixed(f)) + lab(110, ((q.lo + 10) / u).toFixed(f)) + '</svg>';
}
// bars cut into ten: full bars for the ones, then one bar with some tenths shaded.
// Always drawn in the room of three bars, so every card prints the same size.
function decBarsSvg(v) {
  const full = Math.floor(v / 10), part = v % 10, nb = full + (part ? 1 : 0), y0 = (33 - (nb * 9 + (nb - 1) * 3)) / 2;
  let s = '';
  for (let b = 0; b < nb; b++) {
    const y = y0 + b * 12, k = b < full ? 10 : part;
    for (let i = 0; i < 10; i++) s += `<rect x="${i * 6}" y="${y}" width="6" height="9" fill="${i < k ? SHADE : 'white'}" stroke-width=".6"/>`;
    s += `<rect x="0" y="${y}" width="60" height="9" fill="none" stroke-width="1.1"/>`;
  }
  return `<svg viewBox="-1 -1 62 35" style="width:6.2em;height:3.5em" stroke="currentColor">${s}</svg>`;
}
// a 0-to-2 number line in tenths, only the whole numbers labelled, an arrow at the number
function decLineSvg(v) {
  let s = `<svg viewBox="-4 0 128 40" fill="none" stroke="currentColor" style="width:10.67em;height:3.33em"><line x1="10" y1="22" x2="110" y2="22" stroke-width="1.2"/>`;
  for (let i = 0; i <= 20; i++) {
    const x = 10 + i * 5, e = i % 10 === 0, h = i % 5 === 0;
    s += `<line x1="${x}" y1="${e ? 15 : h ? 17 : 18.5}" x2="${x}" y2="${e ? 29 : h ? 27 : 25.5}" stroke-width="${e ? 1.2 : .8}"/>`;
  }
  const ax = 10 + v * 5;
  s += `<path d="M${ax} 2v12" stroke-width="1.4"/><path d="M${ax - 3.2} 10.5 L${ax} 15.5 L${ax + 3.2} 10.5z" fill="currentColor" stroke="none"/>`;
  const lab = (x, t) => `<text x="${x}" y="38" text-anchor="middle" font-size="8.5" font-weight="700" fill="currentColor" stroke="none" font-family="system-ui, sans-serif">${t}</text>`;
  return s + lab(10, 0) + lab(60, 1) + lab(110, 2) + '</svg>';
}
// Fractions of a number, Year 4 (the bar model): a bar cut into d equal boxes
// under a brace for the whole. Part: the whole is on the brace and the first
// box is "?" (1/4 of 28). Whole: the first box holds the number and the brace
// is "?" (1/4 of the set is 7). Unit fractions, 2 to 10; tables to 10, or round
// numbers (1/3 of 300) with the whole at most 1,000.
const DEN_WORD = { 2: 'half', 3: 'third', 4: 'quarter', 5: 'fifth', 6: 'sixth', 7: 'seventh', 8: 'eighth', 9: 'ninth', 10: 'tenth' };
// round numbers keep to two digits in the narrow boxes (6 parts and up)
const fofK = d => Math.random() < 0.3 ? pickOne([...range(1, 9).map(x => x * 10), ...range(1, 9).map(x => x * 100)].filter(v => v * d <= 1000 && (d < 6 || v < 100))) : rnd(2, 10);
// Year 5: non-unit fractions (2/3 of 24: a second brace under the first two
// boxes holds the "?"), the whole from a part (2/5 of a set is 8), and Percent
// (10%, 25%, 50% of a number, or the whole from 25% or 50%) on the same bar.
const FOF_KINDS = ['part', 'whole', 'pct'];
// Year 6 (F1d): the same bars with bigger numbers (2/3 of 240, 3/4 of the set is
// 90), the whole at most 1,000; Percent is 1%, 10%, 20%, 25%, 50% and 75%, and
// the whole from any of them but 1% ("75% is 24. 100% is ?"). For 1% the first
// tenth is drawn again underneath, bigger and cut into ten.
const fofK6 = d => pickOne((Math.random() < 0.6 ? range(2, 25).map(x => x * 10) : range(6, 25)).filter(v => v * d <= 1000));
function fof6Q(kind) {
  if (kind === 'pct') {
    const p = pickOne([1, 10, 20, 25, 50, 75]), n = p === 75 ? 3 : 1, d = 100 * n / p, part = p === 1 || Math.random() < 0.5;
    const k = p === 1 ? rnd(2, 10) : fofK6(d), whole = k * d, base = { kind: 'fof', yr: 6, pct: p, part, n, d, whole, k };
    return part
      ? { ...base, ans: n * k, say: `What is ${p} percent of ${whole}?` }
      : { ...base, ans: whole, say: `${p} percent is ${n * k}. What is 100 percent?` };
  }
  let d, n; do { d = rnd(3, 10); n = rnd(2, d - 1); } while (gcdOf(n, d) > 1);
  const k = fofK6(d), whole = k * d, a = `${n} ${DEN_WORD[d]}s`, part = kind === 'part';
  return { kind: 'fof', yr: 6, part, n, d, whole, k, ans: part ? n * k : whole, say: part ? `What is ${a} of ${whole}?` : `${a} of a set is ${n * k}. How many in the set?` };
}
function fofQ(yr, kinds) {
  const ks = kinds.filter(k => yr >= 5 || k !== 'pct'), kind = pickOne(ks.length ? ks : ['part', 'whole']);
  if (yr === 6) return fof6Q(kind);
  if (kind === 'pct') {
    const p = pickOne([10, 25, 50]), d = 100 / p, part = p === 10 || Math.random() < 0.5, k = fofK(d), whole = k * d;
    return part
      ? { kind: 'fof', pct: p, part, n: 1, d, whole, k, ans: k, say: `What is ${p} percent of ${whole}?` }
      : { kind: 'fof', pct: p, part, n: 1, d, whole, k, ans: whole, say: `${p} percent of a set is ${k}. How many in the set?` };
  }
  const part = kind === 'part';
  if (yr === 5) {
    const gcd = (x, y) => y ? gcd(y, x % y) : x;
    let d, n; do { d = rnd(3, 10); n = rnd(2, d - 1); } while (gcd(n, d) > 1); // in lowest terms: 2/3, never 4/6
    const k = fofK(d), whole = k * d, a = `${n} ${DEN_WORD[d]}s`;
    return part
      ? { kind: 'fof', part, n, d, whole, k, ans: n * k, say: `What is ${a} of ${whole}?` }
      : { kind: 'fof', part, n, d, whole, k, ans: whole, say: `${a} of a set is ${n * k}. How many in the set?` };
  }
  // Year 3 (E1c): small tables only, so halves, thirds, quarters, fifths, eighths, tenths of up to 10 each
  const d = yr === 3 ? pickOne(TABLES3) : rnd(2, 10), k = yr === 3 ? rnd(2, 10) : fofK(d);
  const whole = k * d, a =`${d === 8 ? 'an' : 'a'} ${DEN_WORD[d]}`;
  return part
    ? { kind: 'fof', part, d, whole, k, ans: k, say: `What is ${a} of ${whole}?` }
    : { kind: 'fof', part, d, whole, k, ans: whole, say: `${a[0].toUpperCase() + a.slice(1)} of a set is ${k}. How many in the set?` };
}
function fofSvg(q) {
  const one = q.pct === 1, D = one ? 10 : q.d; // 1%: ten boxes, then the first one cut into ten
  const n = q.n || 1, W = 90, bw = W / D, y0 = 16, h = 12, m = W / 2, t = (x, y, v, fs) => `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="${fs}" font-weight="700" fill="currentColor" stroke="none" font-family="system-ui, sans-serif">${v}</text>`;
  const H = y0 + h + 2 + (n > 1 || one ? 15 : 0); // room for the brace under the first n boxes
  let s = `<svg viewBox="-2 -1 ${W + 4} ${H}" style="width:${(W + 4) / 10}em;height:${H / 10}em" fill="none" stroke="currentColor">`;
  s += `<path d="M0 15Q0 12 3 12H${m - 3}Q${m} 12 ${m} 9Q${m} 12 ${m + 3} 12H${W - 3}Q${W} 12 ${W} 15" stroke-width="1" stroke-linejoin="round"/>` + t(m, 3.5, q.part ? q.whole : '?', 7.5);
  for (let i = 0; i < D; i++) s += `<rect x="${i * bw}" y="${y0}" width="${bw}" height="${h}" fill="white" stroke-width=".7"/>`;
  s += `<rect x="0" y="${y0}" width="${W}" height="${h}" stroke-width="1.1"/>`;
  if (one) { // under the bar, the first tenth drawn bigger and cut into ten: one strip is 1%
    const y = y0 + h + 5, w = 6;
    s += `<path d="M0 ${y0 + h}V${y}M${bw} ${y0 + h}L${w * 10} ${y}" stroke-width=".6" stroke-dasharray="1.6 1.2"/>`;
    for (let i = 0; i < 10; i++) s += `<rect x="${i * w}" y="${y}" width="${w}" height="9" fill="white" stroke-width=".7"/>`;
    return s + t(w / 2, y + 4.7, '?', 7) + '</svg>';
  }
  if (n > 1) { // a brace under the first n boxes: "?" or the part
    const r = n * bw, c = r / 2, y = y0 + h + 1;
    return s + `<path d="M0 ${y}Q0 ${y + 3} 3 ${y + 3}H${c - 3}Q${c} ${y + 3} ${c} ${y + 6}Q${c} ${y + 3} ${c + 3} ${y + 3}H${r - 3}Q${r} ${y + 3} ${r} ${y}" stroke-width="1" stroke-linejoin="round"/>` + t(c, y + 10.5, q.part ? '?' : n * q.k, 7.5) + '</svg>';
  }
  const v = String(q.part ? '?' : q.k);
  return s + t(bw / 2, y0 + h / 2, v, Math.min(7.5, bw * 0.85 / (v.length * 0.6))) + '</svg>';
}
// Change units, Year 4: time. "3 weeks" then "= ___ days"; mixed ones are two
// blanks round a printed unit ("100 minutes" then "= __ h __ min"), or the
// other way ("1 h 20 min" then "= ___ min"). Always whole numbers.
const UNIT_TIME = [ // [big, small, how many small in one big, big from..to]
  ['weeks', 'days', 7, 2, 9], ['days', 'hours', 24, 2, 5], ['minutes', 'seconds', 60, 2, 10],
  ['hours', 'minutes', 60, 2, 5], ['years', 'months', 12, 2, 5],
];
const UNIT_SHORT = { hours: 'h', minutes: 'min', seconds: 's' };
const UNIT_SAY = { h: 'hours', min: 'minutes', s: 'seconds' };
const unitWords = t => t.replace(/(\d+) (h|min|s)\b/g, (_, n, u) => `${n} ${+n === 1 ? UNIT_SAY[u].slice(0, -1) : UNIT_SAY[u]}`); // "1 hour 40 minutes"
// Year 5 (C3a): length. m and cm (with decimals: 2 m 35 cm = 2.35 m, 180 cm =
// 1.8 m, 2.05 m = 205 cm), km and m (2500 m = 2 km 500 m), cm and mm (4.5 cm =
// 45 mm). A decimal answer is two blanks round a printed point (q.dp).
const LEN_UNITS = [['m', 'cm', 100], ['km', 'm', 1000], ['cm', 'mm', 10]];
const LEN_SAY = { km: 'kilometres', m: 'metres', cm: 'centimetres', mm: 'millimetres' };
const lenWords = t => t.replace(/(\d+(?:\.\d+)?) (km|m|cm|mm)\b/g, (_, n, u) => `${n} ${n === '1' ? LEN_SAY[u].slice(0, -1) : LEN_SAY[u]}`);
function units5Q() {
  const [B, S, k] = pickOne(LEN_UNITS), dp = String(k).length - 1, a = rnd(1, 9);
  const b = k === 10 ? rnd(1, 9) : k === 100 ? rnd(1, 99) : Math.random() < 0.6 ? rnd(1, 9) * 100 : rnd(1, 99) * 10;
  const v = a * k + b, dec = `${a}.${String(b).padStart(dp, '0').replace(/0+$/, '')}`;
  const form = pickOne(k === 1000 ? ['whole', 'small', 'mixed'] : ['whole', 'small', 'mixed', 'todec', 'mixdec', 'fromdec']);
  const one = (text, unit, ans) => ({ kind: 'unit', text, unit, ans, say: `${lenWords(text)}. How many ${LEN_SAY[unit]}?` });
  const pt = (text) => ({ kind: 'unit', text, unit: B, two: true, dp, parts: [a, b], ans: dec, say: `${lenWords(text)}. How many ${LEN_SAY[B]}? Use a decimal point.` });
  if (form === 'whole') return Math.random() < 0.5 ? one(`${a} ${B}`, S, a * k) : one(`${a * k} ${S}`, B, a);
  if (form === 'small') return one(`${a} ${B} ${b} ${S}`, S, v);
  if (form === 'mixed') return { kind: 'unit', text: `${v} ${S}`, u1: B, u2: S, two: true, parts: [a, b], ans: `${a} ${B} ${b} ${S}`, say: `${lenWords(`${v} ${S}`)}. How many ${LEN_SAY[B]} and ${LEN_SAY[S]}?` };
  if (form === 'todec') return pt(`${v} ${S}`);
  if (form === 'mixdec') return pt(`${a} ${B} ${b} ${S}`);
  return one(`${dec} ${B}`, S, v);
}
// Year 6 (F2a): g and kg, mL and L, a thousand to one. Mixed units joined into a decimal
// (10 kg 500 g = 10.5 kg, 3 L 40 mL = 3.04 L), a big number of small units as a decimal
// (1250 g = 1.25 kg), and back to the small unit (2.4 L = 2400 mL). A decimal answer is
// two blanks with q.dp = 3: 1.05 needs its 0, 10.500 is as good as 10.5.
const UNIT6_SAY = { kg: 'kilograms', g: 'grams', L: 'litres', mL: 'millilitres' };
const unit6Words = t => t.replace(/(\d+(?:\.\d+)?) (kg|g|mL|L)\b/g, (_, n, u) => `${n} ${n === '1' ? UNIT6_SAY[u].slice(0, -1) : UNIT6_SAY[u]}`);
function units6Q() {
  const [B, S] = pickOne([['kg', 'g'], ['L', 'mL']]), a = rnd(1, 12), t = Math.random();
  const b = t < 0.45 ? rnd(1, 9) * 100 : t < 0.7 ? rnd(1, 19) * 50 : t < 0.85 ? rnd(1, 9) * 10 : rnd(1, 99) * 10; // 500, 250, 40, 370
  const v = a * 1000 + b, dec = tstr(v), form = pickOne(['join', 'join', 'todec', 'fromdec', 'small']);
  if (form === 'join' || form === 'todec') {
    const text = form === 'join' ? `${a} ${B} ${b} ${S}` : `${v} ${S}`;
    return { kind: 'unit', yr: 6, text, unit: B, two: true, dp: 3, parts: [a, b], ans: dec, say: `${unit6Words(text)}. How many ${UNIT6_SAY[B]}? Use a decimal point.` };
  }
  const text = form === 'small' ? `${a} ${B} ${b} ${S}` : `${dec} ${B}`;
  return { kind: 'unit', yr: 6, text, unit: S, ans: v, say: `${unit6Words(text)}. How many ${UNIT6_SAY[S]}?` };
}
function unitsQ(yr) {
  if (yr >= 6) return units6Q();
  if (yr === 5) return units5Q();
  if (Math.random() < 1 / 3) { // mixed: 100 minutes = 1 h 40 min, or back again
    const [big, small] = pickOne([['hours', 'minutes'], ['minutes', 'seconds']]), B = UNIT_SHORT[big], S = UNIT_SHORT[small];
    let m = rnd(61, 299); while (m % 60 === 0) m = rnd(61, 299);
    const a = Math.floor(m / 60), b = m % 60;
    if (Math.random() < 0.5) return { kind: 'unit', text: `${m} ${small}`, u1: B, u2: S, two: true, parts: [a, b], ans: `${a} ${B} ${b} ${S}`, say: `${m} ${small}. How many ${big} and ${small}?` };
    const text = `${a} ${B} ${b} ${S}`;
    return { kind: 'unit', text, unit: small, ans: m, say: `${unitWords(text)}. How many ${small}?` };
  }
  const [big, small, k, lo, hi] = pickOne(UNIT_TIME), n = rnd(lo, hi);
  return Math.random() < 0.5
    ? { kind: 'unit', text: `${n} ${big}`, unit: small, ans: n * k, say: `${n} ${big}. How many ${small}?` }
    : { kind: 'unit', text: `${n * k} ${small}`, unit: big, ans: n, say: `${n * k} ${small}. How many ${big}?` };
}
// Angles, Year 4. Size: an angle (two arms and a small arc), smaller than a
// right angle, a right angle, or bigger; never within 12° of 90 unless it is
// exactly 90. Degrees: a quarter, half or full turn (or a right angle) with
// tiles 90°, 180°, 360°.
const ANGLE_INK = 'stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round"';
// two arms from the vertex, the first at r0 degrees, the second a degrees on (anticlockwise)
function angleSvg(a, r0, em, opts = {}) {
  const L = 40, rad = d => d * Math.PI / 180, P = d => [L * Math.cos(rad(d)), -L * Math.sin(rad(d))];
  const r = 11, p1 = P(r0), p2 = P(r0 + a), xs = [0, p1[0], p2[0]], ys = [0, p1[1], p2[1]];
  // the arc is in the box too (a straight or reflex angle's arc sticks out past the arms)
  for (let t = 0; t <= a; t += 10) { xs.push(r * Math.cos(rad(r0 + t))); ys.push(-r * Math.sin(rad(r0 + t))); }
  const pad = 6, x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad, w = Math.max(...xs) - x0 + pad, h = Math.max(...ys) - y0 + pad, S = Math.max(w, h);
  const vb = [x0 - (S - w) / 2, y0 - (S - h) / 2, S, S].map(v => +v.toFixed(1)).join(' ');
  const q1 = [r * Math.cos(rad(r0)), -r * Math.sin(rad(r0))], q2 = [r * Math.cos(rad(r0 + a)), -r * Math.sin(rad(r0 + a))];
  const f = v => v.toFixed(1);
  const mark = opts.square // the right-angle mark: a small square in the corner
    ? (() => { const s = 9, u = [s * Math.cos(rad(r0)), -s * Math.sin(rad(r0))], v = [s * Math.cos(rad(r0 + 90)), -s * Math.sin(rad(r0 + 90))]; return `<path d="M${f(u[0])} ${f(u[1])}L${f(u[0] + v[0])} ${f(u[1] + v[1])}L${f(v[0])} ${f(v[1])}" stroke-width="2.5"/>`; })()
    : `<path d="M${f(q1[0])} ${f(q1[1])}A${r} ${r} 0 ${a > 180 ? 1 : 0} 0 ${f(q2[0])} ${f(q2[1])}" stroke-width="2.5"/>`;
  return `<svg viewBox="${vb}" style="width:${em}em;height:${em}em" ${ANGLE_INK}><path d="M${f(p1[0])} ${f(p1[1])}L0 0L${f(p2[0])} ${f(p2[1])}" stroke-width="${opts.thin ? 3.5 : 3}"/>${mark}</svg>`;
}
const ANGLE_TILES = [
  { html: angleSvg(40, 0, 1.5, { thin: 1 }), label: 'smaller', say: 'smaller than a right angle' },
  { html: angleSvg(90, 0, 1.5, { thin: 1, square: 1 }), label: 'right angle', say: 'a right angle' },
  { html: angleSvg(140, 0, 1.5, { thin: 1 }), label: 'bigger', say: 'bigger than a right angle' },
];
const DEG_TILES = [90, 180, 360].map(d => ({ html: `<span style="font-size:.66em">${d}°</span>`, label: `${d}°`, say: `${d} degrees` }));
// a turn drawn as an arrow round a dot: a quarter, a half, or all the way
// (turnArc: just the arc and its arrowhead, clockwise from the top, radius 14)
function turnArc(f) {
  // clockwise from the top: the point a degrees round is (r sin a, −r cos a)
  const r = 14, a = (f * 360 - (f === 1 ? 24 : 0)) * Math.PI / 180, end = [r * Math.sin(a), -r * Math.cos(a)];
  const big = f > 0.5 ? 1 : 0, T = [Math.cos(a), Math.sin(a)], N = [-Math.sin(a), Math.cos(a)], h = 6; // arrowhead along the way it turns
  const tip = end, b1 = [tip[0] - h * T[0] + 0.6 * h * N[0], tip[1] - h * T[1] + 0.6 * h * N[1]], b2 = [tip[0] - h * T[0] - 0.6 * h * N[0], tip[1] - h * T[1] - 0.6 * h * N[1]];
  const fx = v => v.toFixed(1);
  return `<path d="M0 -${r}A${r} ${r} 0 ${big} 1 ${fx(end[0])} ${fx(end[1])}" stroke-width="2.6"/><path d="M${fx(b1[0])} ${fx(b1[1])}L${fx(tip[0])} ${fx(tip[1])}L${fx(b2[0])} ${fx(b2[1])}z" fill="currentColor" stroke-width="1"/>`;
}
// acw: the same turn the other way (mirrored)
function turnSvg(f, em = 3, acw = false) {
  return `<svg viewBox="-19 -19 38 38" style="width:${em}em;height:${em}em" ${ANGLE_INK}><circle cx="0" cy="0" r="2.2" fill="currentColor" stroke="none"/><path d="M0 0V-14" stroke-width="1.5" stroke-dasharray="2 2"/><g${acw ? ' transform="scale(-1 1)"' : ''}>${turnArc(f)}</g></svg>`;
}
const TURNS = [['quarter turn', 0.25, 0], ['half turn', 0.5, 1], ['full turn', 1, 2], ['right angle', 0, 0]];
// ---- Turns (Year 2, D2d): an arrow turns on the spot a quarter, half,
// three-quarter or full turn, clockwise or anticlockwise. "Which turn was it?":
// the arrow before and after, the four turns as tiles, each an arc going the way
// it turned (so a quarter clockwise and a three-quarter clockwise look different).
// "Where does it point now?": the arrow with its turn drawn from its tip, the four
// ways an arrow can point as tiles. A quarter of each turn; tiles say their names.
const TURN_AMTS = [['quarter turn', 0.25], ['half turn', 0.5], ['three-quarter turn', 0.75], ['full turn', 1]];
const DIR_WORDS = ['up', 'right', 'down', 'left'];
// an arrow through the middle, pointing d quarter turns clockwise from up; ring: a faint circle round it
const ARROW = '<path d="M0 7V-4" stroke-width="2.8"/><path d="M-4.6 -2.6L0 -9L4.6 -2.6Z" fill="currentColor" stroke-width="1"/>';
const arrowSvg = (d, em, ring) => `<svg viewBox="-12 -12 24 24" style="width:${em}em;height:${em}em" ${ANGLE_INK}>${ring ? '<circle r="11" stroke="#bbb" stroke-width="1"/>' : ''}<g transform="rotate(${d * 90})">${ARROW}</g></svg>`;
// the arrow and its turn: the arc starts at the arrow's tip and goes round f of the way
const spinBody = (d, f, acw) => `<g transform="rotate(${d * 90})"><g${acw ? ' transform="scale(-1 1)"' : ''}>${turnArc(f)}</g><path d="M0 5V-8" stroke-width="2.8"/><path d="M-4 -6L0 -11.5L4 -6Z" fill="currentColor" stroke-width="1"/></g>`;
const spinSvg = (d, f, acw, em) => `<svg viewBox="-19 -19 38 38" style="width:${em}em;height:${em}em" ${ANGLE_INK}>${spinBody(d, f, acw)}</svg>`;
const THEN = `<svg viewBox="0 0 16 10" style="width:.8em;height:.5em" ${ANGLE_INK}><path d="M1 5H14M10 1.5L14 5L10 8.5" stroke="#999" stroke-width="1.8"/></svg>`;
function turnsQ() {
  const k = rnd(0, 3), [w, f] = TURN_AMTS[k], acw = Math.random() < 0.5, s = rnd(0, 3), e = (s + (acw ? 3 : 1) * (k + 1)) % 4, way = acw ? 'anticlockwise' : 'clockwise';
  if (Math.random() < 0.5) {
    const tiles = TURN_AMTS.map(([w2, f2]) => ({ html: turnSvg(f2, 1.3, acw), label: w2, say: w2 }));
    return { kind: 'tap', form: 'which', s, e, f, acw, top: arrowSvg(s, 2.4, 1) + THEN + arrowSvg(e, 2.4, 1), tc: 6.2, th: 2.4, topf: 0.5, tiles, right: k, say: `The arrow turned ${way}. Which turn was it?`, ans: w };
  }
  const tiles = DIR_WORDS.map((dw, d) => ({ html: arrowSvg(d, 1.3), label: dw, say: `pointing ${dw}` }));
  return { kind: 'tap', form: 'where', s, e, f, acw, top: spinSvg(s, f, acw, 3.2), tc: 4, th: 3.2, topf: 0.5, tiles, right: e, say: `The arrow makes a ${w} ${way}. Where does it point now?`, ans: DIR_WORDS[e] };
}
// Year 5 (C3a): Name (tap the word: acute, right, obtuse, straight, reflex) and
// Measure (a half-circle protractor over the angle, one arm on its zero line,
// write the degrees: multiples of 5 to 180). A year uses only its own kinds.
const ANGLE_KINDS = { 4: ['size', 'deg'], 5: ['name', 'measure'], 6: ['measure', 'missing'] };
const ANGLE_NAMES = ['acute', 'right', 'obtuse', 'straight', 'reflex'];
const NAME_TILES = ANGLE_NAMES.map(w => ({ html: w, label: w, say: w }));
// the protractor: radius 50, marks every 5° (longer every 10°), labels every 10°
// outside the edge. q.a is the angle; q.left puts the zero on the left.
function protSvg(q) {
  if (q.rays) return raysSvg(q);
  if (q.full) return protFullSvg(q);
  const rad = d => d * Math.PI / 180, f = v => v.toFixed(1), P = (r, d) => `${f(r * Math.cos(rad(d)))} ${f(-r * Math.sin(rad(d)))}`, G = '#8a8a8a';
  let s = `<path d="M-50 0A50 50 0 0 1 50 0Z" fill="none" stroke="${G}" stroke-width=".8"/>`;
  for (let d = 0; d <= 180; d += 5) s += `<path d="M${P(d % 10 ? 45.5 : 42, d)}L${P(50, d)}" stroke="${G}" stroke-width="${d % 10 ? .5 : .8}"/>`;
  // labels a little out from the edge, not bold, so 90, 100 and 110 stay apart at the top
  for (let d = 0; d <= 180; d += 10) { const [x, y] = P(58.5, d).split(' '); s += svgText(+x, +y, q.left ? 180 - d : d, 5.6).replace('font-weight="700"', 'font-weight="500"'); }
  const dir = q.left ? 180 - q.a : q.a, zero = q.left ? 180 : 0, r = 9;
  s += `<path d="M${P(50, zero)}L0 0L${P(50, dir)}" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  s += `<path d="M${P(r, Math.min(zero, dir))}A${r} ${r} 0 0 0 ${P(r, Math.max(zero, dir))}" stroke="currentColor" stroke-width="1.4" fill="none"/>`;
  return `<svg ${emBox([-66, -66, 132, 72], 0.085)}>${s}</svg>`;
}
// Measure, Year 6 (F2b): a full circle, 0 on the right and round anticlockwise to 360,
// marks every 5°, numbers every 30°; the arc goes the way it is measured
function protFullSvg(q) {
  const rad = d => d * Math.PI / 180, f = v => v.toFixed(1), P = (r, d) => `${f(r * Math.cos(rad(d)))} ${f(-r * Math.sin(rad(d)))}`, G = '#8a8a8a', r = 11;
  let s = `<circle r="50" fill="none" stroke="${G}" stroke-width=".8"/>`;
  for (let d = 0; d < 360; d += 5) s += `<path d="M${P(d % 30 === 0 ? 40 : d % 10 ? 46 : 43, d)}L${P(50, d)}" stroke="${G}" stroke-width="${d % 10 ? .6 : 1}"/>`;
  for (let d = 0; d < 360; d += 30) { const [x, y] = P(59, d).split(' '); s += svgText(+x, +y, d, 8).replace('font-weight="700"', 'font-weight="600"'); }
  s += `<path d="M${P(50, 0)}L0 0L${P(50, q.a)}" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<path d="M${P(r, 0)}A${r} ${r} 0 ${q.a > 180 ? 1 : 0} 0 ${P(r, q.a)}" stroke="currentColor" stroke-width="1.6" fill="none"/>`;
  return `<svg ${emBox([-68, -65, 136, 130], 0.052)}>${s}</svg>`;
}
// Missing angle (Year 6, F2b): angles on a straight line (180), round a point (360), or two
// lines crossing (the opposite one is equal, the one beside makes 180). q.rays: the
// directions in order; q.lab: the angle after each ray, "?" the one asked, null not labelled.
function missingQ() {
  const type = pickOne(['line', 'line', 'point', 'point', 'cross']), five = (lo, hi) => rnd(lo / 5, hi / 5) * 5;
  for (;;) {
    let parts, lab, r0, ans;
    if (type === 'line') {
      const a = five(40, 140), b = five(40, 100);
      parts = Math.random() < 0.5 ? [a, 180 - a] : [a, b, 180 - a - b]; r0 = 0;
    } else if (type === 'point') {
      const a = five(60, 170), b = five(60, 170);
      parts = [a, b, 360 - a - b]; r0 = rnd(0, 71) * 5;
      if (Math.random() < 0.35) { const c = five(50, 120); parts = [a, b, c, 360 - a - b - c]; }
    } else { const a = five(40, 140); if (a === 90) continue; parts = [a, 180 - a, a, 180 - a]; r0 = rnd(0, 35) * 5; }
    if (Math.min(...parts) < 40 || Math.max(...parts) > 175) continue;
    if (type === 'cross') { const g = rnd(0, 3), k = (g + pickOne([1, 2, 3])) % 4; lab = parts.map((v, i) => i === g ? v : i === k ? '?' : null); ans = parts[k]; }
    else { const k = rnd(0, parts.length - 1); lab = parts.map((v, i) => i === k ? '?' : v); ans = parts[k]; }
    const known = lab.filter(v => typeof v === 'number').map(v => `${v} degrees`).join(', ');
    let d = r0; const rays = parts.map(v => { const x = d; d += v; return x; }); if (type === 'line') rays.push(180);
    return { kind: 'prot', form: 'missing', type, rays, lab, parts, cap: 'Missing angle?', unit: '°', ans, say: `${{ line: 'Angles on a straight line', point: 'Angles round a point', cross: 'Two straight lines cross' }[type]}: ${known}. What is the missing angle, in degrees?` };
  }
}
function raysSvg(q) {
  const rad = d => d * Math.PI / 180, f = v => v.toFixed(1), X = (r, d) => r * Math.cos(rad(d)), Y = (r, d) => -r * Math.sin(rad(d)), P = (r, d) => `${f(X(r, d))} ${f(Y(r, d))}`;
  let s = q.rays.map(d => `<path d="M0 0L${P(46, d)}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`).join('') + '<circle r="1.8" fill="currentColor"/>';
  q.lab.forEach((v, i) => {
    if (v === null) return;
    const a = q.parts[i], d0 = q.rays[i], mid = d0 + a / 2, r = v === '?' ? 12 : 9, R = a < 60 ? 33 : a < 90 ? 28 : 24;
    s += `<path d="M${P(r, d0)}A${r} ${r} 0 0 0 ${P(r, d0 + a)}" stroke="currentColor" stroke-width="1.2" fill="none"/>` + svgText(+f(X(R, mid)), +f(Y(R, mid)), v === '?' ? '?' : `${v}°`, v === '?' ? 12 : 9.5);
  });
  return `<svg ${emBox(q.type === 'line' ? [-49, -49, 98, 53] : [-49, -49, 98, 98], q.type === 'line' ? 0.075 : 0.06)}>${s}</svg>`;
}
function angleQ(yr, kinds) {
  const own = ANGLE_KINDS[yr] || ANGLE_KINDS[4], ks = kinds.filter(k => own.includes(k)), kind = pickOne(ks.length ? ks : own);
  if (kind === 'name') {
    const w = pickOne(['acute', 'acute', 'right', 'obtuse', 'obtuse', 'straight', 'reflex', 'reflex']);
    const a = { acute: rnd(20, 75), right: 90, obtuse: rnd(105, 165), straight: 180, reflex: rnd(200, 340) }[w];
    return { kind: 'tap', form: 'name', a, top: angleSvg(a, rnd(0, 359), 4), tc: 4, th: 4, topf: 0.5, wrap: 3, tiles: NAME_TILES, right: ANGLE_NAMES.indexOf(w), say: 'What kind of angle is it?', ans: w };
  }
  if (kind === 'missing') return missingQ();
  if (kind === 'measure' && yr === 6) { // most of them past a half turn
    let a; do a = Math.random() < 0.7 ? rnd(37, 70) * 5 : rnd(4, 35) * 5; while (a % 90 === 0);
    return { kind: 'prot', full: true, a, cap: 'How many degrees?', unit: '°', ans: a, say: 'How many degrees is the angle?' };
  }
  if (kind === 'measure') {
    const a = rnd(2, 36) * 5;
    return { kind: 'prot', a, left: Math.random() < 0.5, cap: 'How many degrees?', unit: '°', ans: a, say: 'How many degrees is the angle?' };
  }
  if (kind === 'deg') {
    const [w, f, right] = pickOne(TURNS), pic = f ? turnSvg(f) : angleSvg(90, rnd(0, 3) * 90, 3, { square: 1 });
    return { kind: 'tap', form: 'deg', w, top: `<span class="tpic">${pic}<span class="tw">${w}</span></span>`, tc: 6, th: 4.2, topf: 0.55, tiles: DEG_TILES, right, say: `A ${w} is how many degrees?`, ans: DEG_TILES[right].label };
  }
  const right = rnd(0, 2), a = [rnd(20, 77), 90, rnd(103, 165)][right];
  // turned any way, so the right angle is not always square to the page
  return { kind: 'tap', form: 'size', a, top: angleSvg(a, rnd(0, 359), 4), tc: 4, th: 4, topf: 0.55, tiles: ANGLE_TILES, right, say: 'Is it smaller than a right angle, a right angle, or bigger?', ans: ANGLE_TILES[right].label };
}
// ---- Map (Year 4, A7): a 5 × 5 grid, letters A–E along the bottom, numbers 1–5
// up the side, three or four block-colour shapes in cells (every shape and every
// colour different, so "the red circle" is one thing). A reference is letter then
// number: C4 is column C, row 4 from the bottom.
const MAP_L = 'ABCDE';
const mapRef = (x, y) => MAP_L[x] + y; // x 0–4, y 1–5
const MAP_SHAPES = ['circle', 'square', 'triangle', 'diamond'];
// one shape drawn in a box s wide with its top left at (x, y)
function mapThing(nm, col, x, y, s) {
  // the counting things (stars, fish, apples, balls) come in their own colours
  if (COUNT_THINGS[nm]) return `<g class="thing" transform="translate(${x + s / 2} ${y + s / 2}) scale(${+(s * 0.085).toFixed(3)})" stroke="${INK}" stroke-width=".7" stroke-linejoin="round">${COUNT_THINGS[nm]}</g>`;
  const c = x + s / 2, m = y + s / 2, r = s * 0.36, st = `fill="${BLOCK[col]}" stroke="${INK}" stroke-width="${(s * 0.06).toFixed(2)}" stroke-linejoin="round"`, f = v => +v.toFixed(2);
  if (nm === 'circle') return `<circle cx="${f(c)}" cy="${f(m)}" r="${f(r)}" ${st}/>`;
  if (nm === 'square') return `<rect x="${f(c - r * 0.9)}" y="${f(m - r * 0.9)}" width="${f(r * 1.8)}" height="${f(r * 1.8)}" ${st}/>`;
  if (nm === 'triangle') return `<polygon points="${f(c)},${f(m - r)} ${f(c + r * 1.05)},${f(m + r * 0.8)} ${f(c - r * 1.05)},${f(m + r * 0.8)}" ${st}/>`;
  return `<polygon points="${f(c)},${f(m - r * 1.1)} ${f(c + r * 0.85)},${f(m)} ${f(c)},${f(m + r * 1.1)} ${f(c - r * 0.85)},${f(m)}" ${st}/>`;
}
const thingSvg = (t, em) => `<svg viewBox="0 0 10 10" style="width:${em}em;height:${em}em">${mapThing(t.nm, t.col, 0, 0, 10)}</svg>`;
// the whole map as one picture (for "Where is ...?"): cells 10 wide, labels in a 7 wide margin
function mapSvg(things) {
  let s = '';
  for (let i = 0; i <= 5; i++) s += `<line x1="${7 + i * 10}" y1="0" x2="${7 + i * 10}" y2="50" stroke="${INK}" stroke-width=".5"/><line x1="7" y1="${i * 10}" x2="57" y2="${i * 10}" stroke="${INK}" stroke-width=".5"/>`;
  for (let i = 0; i < 5; i++) s += svgText(12 + i * 10, 54.5, MAP_L[i], 5.5) + svgText(3, 5 + i * 10, 5 - i, 5.5);
  for (const t of things) s += mapThing(t.nm, t.col, 7 + t.x * 10, (5 - t.y) * 10, 10);
  return `<svg ${emBox([0, -1, 58, 59], 0.075)}>${s}</svg>`;
}
// Map, Year 5 (C3b): "Start at B2. Go 2 north, 3 east." on the empty grid, a
// compass rose by the words; tap where she finishes. One move up or down and one
// across, in either order, each 1 to 4 squares, staying on the map.
const COMPASS = `<svg viewBox="-13 -13 26 26" style="width:1.9em;height:1.9em;flex:none"><path d="M0 -6.5V6.5M-6.5 0H6.5" stroke="${INK}" stroke-width="1.1"/><path d="M0 -8L-2.6 -3H2.6Z" fill="${INK}"/>`
  + svgText(0, -10.6, 'N', 5) + svgText(10.4, 0, 'E', 5) + svgText(0, 10.6, 'S', 5) + svgText(-10.4, 0, 'W', 5) + '</svg>';
const COMPASS_V = { north: [0, 1], south: [0, -1], east: [1, 0], west: [-1, 0] };
function mapGoQ() {
  for (;;) {
    const x0 = rnd(0, 4), y0 = rnd(1, 5), up = pickOne(['north', 'south']), across = pickOne(['east', 'west']), nu = rnd(1, 4), na = rnd(1, 4);
    const x = x0 + COMPASS_V[across][0] * na, y = y0 + COMPASS_V[up][1] * nu;
    if (x < 0 || x > 4 || y < 1 || y > 5) continue;
    const moves = Math.random() < 0.5 ? [[nu, up], [na, across]] : [[na, across], [nu, up]], start = mapRef(x0, y0), ref = mapRef(x, y);
    const tiles = [];
    for (let r = 5; r >= 1; r--) for (let c = 0; c < 5; c++) tiles.push({ html: '', label: mapRef(c, r), say: `${MAP_L[c]} ${r}` });
    const go = moves.map(([n, d]) => `${n} ${d}`);
    return {
      kind: 'tap', form: 'go', yr: 5, start, moves, top: `${COMPASS}<span class="tw" style="text-align:left">Start at ${start}.<br>Go ${go.join(', ')}.</span>`, tc: 9, th: 2.1,
      tiles, right: (5 - y) * 5 + x, cells: 5, axes: { x: [...MAP_L], y: [5, 4, 3, 2, 1] }, say: `Start at ${start[0]} ${start[1]}. Go ${go.join(', then ')}. Tap where you finish.`, ans: ref,
    };
  }
}
// Map, Year 2 (D2d): a plain 5 × 5 grid (no letters or numbers, those are Year 4)
// with an arrow in the square she starts on, pointing the way she faces.
// "Forward 3, turn right, forward 2": steps forward, a quarter turn right or left
// (a half turn about one in five), steps forward; tap where she finishes. Both
// legs stay on the map, and she never finishes where she started.
const DIR_V = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // up, right, down, left (y counts up)
const WALK_T = { right: [1, 'turn right', 'make a quarter turn right'], left: [3, 'turn left', 'make a quarter turn left'], half: [2, 'half turn', 'make a half turn'] };
const steps = n => `${n} step${n > 1 ? 's' : ''}`;
function mapWalkQ() {
  for (;;) {
    const x0 = rnd(0, 4), y0 = rnd(1, 5), d0 = rnd(0, 3), a = rnd(1, 4), b = rnd(1, 4), t = Math.random() < 0.2 ? 'half' : pickOne(['right', 'left']);
    const d1 = (d0 + WALK_T[t][0]) % 4, x1 = x0 + DIR_V[d0][0] * a, y1 = y0 + DIR_V[d0][1] * a, x = x1 + DIR_V[d1][0] * b, y = y1 + DIR_V[d1][1] * b;
    if ([x1, x].some(v => v < 0 || v > 4) || [y1, y].some(v => v < 1 || v > 5) || (x === x0 && y === y0)) continue;
    const tiles = [];
    for (let r = 5; r >= 1; r--) for (let c = 0; c < 5; c++) tiles.push({ html: c === x0 && r === y0 ? arrowSvg(d0, 1.5) : '', label: mapRef(c, r), say: 'this one' });
    return {
      kind: 'tap', form: 'walk', yr: 2, start: mapRef(x0, y0), d0, moves: [a, t, b],
      top: `<span class="tw" style="text-align:left">Forward ${a}, ${WALK_T[t][1]},<br>forward ${b}.</span>`, tc: 9, th: 2.1,
      tiles, right: (5 - y) * 5 + x, cells: 5, tcls: 'walk', say: `Start at the arrow. Go ${steps(a)} forward, ${WALK_T[t][2]}, then go ${steps(b)} forward. Tap where you finish.`, ans: mapRef(x, y),
    };
  }
}
// Map, Year 3 (E2c): north, south, east, west on the plain grid (no letters or
// numbers, like Year 2), a dot in the square she starts on and a compass rose by the
// words. One move (a third of the time) or one up or down and one across, in either
// order, 1 to 3 squares each (shorter than Year 5), staying on the map.
const START_DOT = `<svg viewBox="0 0 10 10" style="width:1em;height:1em"><circle cx="5" cy="5" r="3.4" fill="${INK}"/></svg>`;
function mapNsewQ() {
  for (;;) {
    const x0 = rnd(0, 4), y0 = rnd(1, 5), up = pickOne(['north', 'south']), across = pickOne(['east', 'west']), nu = rnd(1, 3), na = rnd(1, 3);
    const one = Math.random() < 1 / 3 ? pickOne(['up', 'across']) : '';
    const moves = one === 'up' ? [[nu, up]] : one === 'across' ? [[na, across]] : Math.random() < 0.5 ? [[nu, up], [na, across]] : [[na, across], [nu, up]];
    let x = x0, y = y0;
    for (const [n, d] of moves) { x += COMPASS_V[d][0] * n; y += COMPASS_V[d][1] * n; }
    if (x < 0 || x > 4 || y < 1 || y > 5) continue;
    const tiles = [];
    for (let r = 5; r >= 1; r--) for (let c = 0; c < 5; c++) tiles.push({ html: c === x0 && r === y0 ? START_DOT : '', label: mapRef(c, r), say: 'this one' });
    const go = moves.map(([n, d]) => `${n} ${d}`);
    return {
      kind: 'tap', form: 'nsew', yr: 3, start: mapRef(x0, y0), moves, top: `${COMPASS}<span class="tw" style="text-align:left">Go ${go.join(',<br>')}.</span>`, tc: 6.4, th: 2.1,
      tiles, right: (5 - y) * 5 + x, cells: 5, tcls: 'walk', say: `Start at the dot. Go ${go.join(', then ')}. Tap where you finish.`, ans: mapRef(x, y),
    };
  }
}
function mapQ(yr, kinds) {
  if (yr === 5) return mapGoQ();
  if (yr === 3) return mapNsewQ();
  if (yr === 2) return mapWalkQ();
  const cells = shuffled(range(0, 24)).slice(0, rnd(3, 4)), nms = shuffled(MAP_SHAPES), cols = shuffled(Object.keys(BLOCK));
  const things = cells.map((k, i) => ({ nm: nms[i], col: cols[i], x: k % 5, y: Math.floor(k / 5) + 1 }));
  if (pickOne(kinds) === 'where') {
    const t = pickOne(things), ref = mapRef(t.x, t.y);
    // near misses: the letter and number the wrong way round, one column out, one row out
    const near = [[t.y - 1, t.x + 1], [t.x - 1, t.y], [t.x + 1, t.y], [t.x, t.y - 1], [t.x, t.y + 1], [t.x - 1, t.y - 1], [t.x + 1, t.y + 1]]
      .filter(([x, y]) => x >= 0 && x <= 4 && y >= 1 && y <= 5).map(([x, y]) => mapRef(x, y)).filter(r => r !== ref);
    const wrong = [...new Set(near)];
    const refs = shuffled([ref, ...(wrong[0] === mapRef(t.y - 1, t.x + 1) ? [wrong[0], ...shuffled(wrong.slice(1))] : shuffled(wrong)).slice(0, 3)]);
    const tiles = refs.map(r => ({ html: `<span style="font-size:.8em">${r}</span>`, label: r, say: `${r[0]} ${r[1]}` }));
    return { kind: 'tap', form: 'where', things, thing: t, top: `<span class="tpic">${mapSvg(things)}<span class="tw twl">Where is ${thingSvg(t, 0.9)}?</span></span>`, tc: 4.4, th: 5.5, topf: 0.7, tiles, right: refs.indexOf(ref), say: `Where is the ${t.col} ${t.nm}?`, ans: ref };
  }
  // "Tap C4": the map itself is the tiles (top row first), any cell can be asked
  const x = rnd(0, 4), y = rnd(1, 5), ref = mapRef(x, y);
  const tiles = [];
  for (let r = 5; r >= 1; r--) for (let c = 0; c < 5; c++) {
    const t = things.find(u => u.x === c && u.y === r);
    tiles.push({ html: t ? thingSvg(t, 1.3) : '', label: mapRef(c, r), say: `${MAP_L[c]} ${r}` });
  }
  return { kind: 'tap', form: 'tap', things, top: `Tap ${ref}`, tc: 3.2, tiles, right: (5 - y) * 5 + x, cells: 5, axes: { x: [...MAP_L], y: [5, 4, 3, 2, 1] }, say: `Tap ${MAP_L[x]} ${y}.`, ans: ref };
}
// ---- Mirror (Year 3, E2b): a 6 × 6 grid with a dashed mirror line down the
// middle and a shape of 3 to 6 joined squares in one block colour on the left; she
// taps the squares on the right that finish the mirror picture (q.multi: all of
// them and no others). The left half can't be tapped (tile.off). A shape whose
// slide across would look the same as its mirror picture is never asked, so
// copying it across is always wrong. Labels are "row,column" from the top left.
const MIRROR_N = 6;
function mirrorQ() {
  const N = MIRROR_N, h = N / 2;
  for (;;) {
    const k = rnd(3, 6), cells = new Set([`${rnd(0, N - 1)},${rnd(0, h - 1)}`]);
    while (cells.size < k) {
      const [r, c] = pickOne([...cells]).split(',').map(Number), [dr, dc] = pickOne([[0, 1], [0, -1], [1, 0], [-1, 0]]);
      if (r + dr >= 0 && r + dr < N && c + dc >= 0 && c + dc < h) cells.add(`${r + dr},${c + dc}`);
    }
    const left = [...cells].map(s => s.split(',').map(Number)), byNum = (a, b) => a - b;
    const right = left.map(([r, c]) => r * N + N - 1 - c).sort(byNum), slide = left.map(([r, c]) => r * N + c + h).sort(byNum);
    if (right.join() === slide.join()) continue;
    const on = left.map(([r, c]) => r * N + c).sort(byNum);
    const tiles = range(0, N * N - 1).map(i => {
      const r = Math.floor(i / N), c = i % N;
      return c < h ? { html: '', label: '', off: true, cls: on.includes(i) ? 'off on' : 'off' } : { html: '', label: `${r + 1},${c + 1}`, say: 'this one' };
    });
    return {
      kind: 'tap', form: 'mirror', yr: 3, multi: true, quiet: true, on, top: '<span class="tw">Finish the<br>mirror picture.</span>', tc: 7.4, th: 2.1,
      tiles, right, cells: N, tcls: 'mirror', say: 'Tap the squares that finish the mirror picture.', ans: right.map(i => tiles[i].label).join(' '),
    };
  }
}
// Years 4 and 6 use the same grid. A move takes [row, column] to where it lands.
const GRID_MOVE = {
  v: ([r, c]) => [r, MIRROR_N - 1 - c], h: ([r, c]) => [MIRROR_N - 1 - r, c],               // flip over the upright line, the line across
  d: ([r, c]) => [c, r], u: ([r, c]) => [MIRROR_N - 1 - c, MIRROR_N - 1 - r],               // flip over the diagonal: down to the right, up to the right
  cw: ([r, c]) => [c, MIRROR_N - 1 - r], acw: ([r, c]) => [MIRROR_N - 1 - c, r],            // a quarter turn about the middle of the grid
};
const cellIds = cs => cs.map(([r, c]) => r * MIRROR_N + c).sort((a, b) => a - b);
// k joined squares, all of them where `inside` allows
function joinedCells(k, inside) {
  const N = MIRROR_N, free = range(0, N * N - 1).map(i => [Math.floor(i / N), i % N]).filter(inside);
  const cells = new Set([pickOne(free).join()]);
  for (let t = 0; cells.size < k && t < 200; t++) {
    const [r, c] = pickOne([...cells]).split(',').map(Number), [dr, dc] = pickOne([[0, 1], [0, -1], [1, 0], [-1, 0]]), to = [r + dr, c + dc];
    if (free.some(f => f.join() === to.join())) cells.add(to.join());
  }
  return [...cells].map(s => s.split(',').map(Number));
}
// the same shape the same way round, wherever it is: copying the shape would then be right
const sameWay = (a, b) => cellIds(normCells(a)).join() === cellIds(normCells(b)).join();
const mirrorTiles = off => range(0, MIRROR_N * MIRROR_N - 1).map(i => off(i) || { html: '', label: `${Math.floor(i / MIRROR_N) + 1},${i % MIRROR_N + 1}`, say: 'this one' });
// Year 4: the mirror line goes across, or corner to corner (d down to the right, u
// up to the right), with 4 to 7 squares on either side of it. The squares a diagonal
// line runs through are left empty and can't be tapped. Copying the shape without
// flipping it is always wrong.
function mirror4Q(line = pickOne(['h', 'd', 'u'])) {
  const N = MIRROR_N, side = Math.random() < 0.5 ? 1 : -1;
  const at = ([r, c]) => Math.sign(line === 'h' ? r - (N - 1) / 2 : line === 'd' ? r - c : r + c - (N - 1)); // which side of the line; 0 is on it
  for (;;) {
    const shape = joinedCells(rnd(4, 7), x => at(x) === side), to = shape.map(GRID_MOVE[line]);
    if (shape.length < 4 || sameWay(shape, to)) continue;
    const on = cellIds(shape), right = cellIds(to);
    const tiles = mirrorTiles(i => at([Math.floor(i / N), i % N]) !== -side && { html: '', label: '', off: true, cls: on.includes(i) ? 'off on' : 'off' });
    return {
      kind: 'tap', form: 'mirror', yr: 4, line, multi: true, quiet: true, on, top: '<span class="tw">Finish the<br>mirror picture.</span>', tc: 7.4, th: 2.1,
      tiles, right, cells: N, tcls: `mirror m${line}`, say: 'Tap the squares that finish the mirror picture.', ans: right.map(i => tiles[i].label).join(' '),
    };
  }
}
// Year 6: two moves, one after the other; she taps where the shape finishes. The
// shape (3 to 5 squares) starts in one quarter of the grid. flips: over one line,
// then the other; flipslide and slideflip: one line and 1 to 3 squares; turnflip: a
// quarter turn about the dot in the middle, then over the line. Doing only one of the
// moves, or copying the shape without flipping or turning it, is always wrong, and
// the shape never finishes on a square it started on (those can't be tapped).
const TWO_MOVES = ['flips', 'flipslide', 'slideflip', 'turnflip'];
const SLIDE_V = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };
function mirror6Q(two = pickOne(TWO_MOVES)) {
  const N = MIRROR_N, h = N / 2;
  for (;;) {
    const qr = rnd(0, 1), qc = rnd(0, 1), line = pickOne(['v', 'h']), dir = pickOne(Object.keys(SLIDE_V)), n = rnd(1, 3), t = pickOne(['cw', 'acw']);
    const shape = joinedCells(rnd(3, 5), ([r, c]) => Math.floor(r / h) === qr && Math.floor(c / h) === qc);
    const flip = GRID_MOVE[line], slide = ([r, c]) => [r + SLIDE_V[dir][0] * n, c + SLIDE_V[dir][1] * n];
    const [m1, m2] = { flips: [GRID_MOVE.v, GRID_MOVE.h], flipslide: [flip, slide], slideflip: [slide, flip], turnflip: [GRID_MOVE[t], flip] }[two];
    const mid = shape.map(m1), end = mid.map(m2), inGrid = cs => cs.every(x => x.every(v => v >= 0 && v < N));
    if (!inGrid(mid) || !inGrid(end) || sameWay(shape, end)) continue;
    // a shape lying across the line is hard to flip in the head: after a slide it is still all on one side
    if (two === 'slideflip' && new Set(mid.map(x => x[line === 'v' ? 1 : 0] < h)).size > 1) continue;
    const on = cellIds(shape), right = cellIds(end);
    if (right.some(i => on.includes(i)) || right.join() === cellIds(mid).join() || right.join() === cellIds(shape.map(m2)).join()) continue;
    const words = {
      flips: ['Flip over one line,', 'then over the other.'], flipslide: ['Flip over the line,', `then slide ${n} ${dir}.`],
      slideflip: [`Slide ${n} ${dir},`, 'then flip over the line.'], turnflip: [`Turn 90° ${t === 'cw' ? 'clockwise' : 'anticlockwise'},`, 'then flip over the line.'],
    }[two];
    const tiles = mirrorTiles(i => on.includes(i) && { html: '', label: '', off: true, cls: 'off on' });
    return {
      kind: 'tap', form: 'mirror', yr: 6, combo: two, line: two === 'flips' ? 'vh' : line, multi: true, quiet: true, on, top: `<span class="tw">${words.join('<br>')}</span>`, tc: 10.6, th: 2.1,
      tiles, right, cells: N, tcls: `mirror two${two === 'flips' ? ' mvh' : line === 'h' ? ' mh' : ''}${two === 'turnflip' ? ' mdot' : ''}`,
      say: `${words.join(' ').replace(/90° (\w+)/, '90 degrees $1 around the dot')} Tap the squares where the shape finishes.`, ans: right.map(i => tiles[i].label).join(' '),
    };
  }
}
// a sheet of Year 4 or 6 has every kind of line or pair of moves, in any order: half
// of Year 4 across and half diagonal, Year 6 one of each before any comes twice
function mirrorSheet(c) {
  if (c.yr === 3) return null;
  const kinds = [];
  while (kinds.length < c.n) kinds.push(...(c.yr === 4 ? ['h', 'd', 'h', 'u'] : shuffled(TWO_MOVES)));
  const seen = new Set();
  return shuffled(kinds.slice(0, c.n)).map(k => {
    for (;;) { const q = c.yr === 4 ? mirror4Q(k) : mirror6Q(k), id = q.on + q.top + q.right; if (!seen.has(id)) { seen.add(id); return q; } }
  });
}
// ---- Shapes, Moves (Year 4, A7): an L shape of four squares and the same shape
// after one move, to its right. The L has no symmetry, so a flip never looks like a
// turn and a turn never looks like a slide. No mirror line or turning dot: one
// would only appear with its own move and give the answer away.
const L_CELLS = [[0, 0], [0, 1], [0, 2], [1, 2]];
const normCells = cs => { const mx = Math.min(...cs.map(c => c[0])), my = Math.min(...cs.map(c => c[1])); return cs.map(([x, y]) => [x - mx, y - my]); };
const rotCells = (cs, k) => { let r = cs; for (let i = 0; i < k; i++) r = r.map(([x, y]) => [-y, x]); return normCells(r); }; // k quarter turns clockwise
const flipCells = cs => normCells(cs.map(([x, y]) => [-x, y])); // across an upright mirror
const MOVE_ICON = {
  flip: `<path d="M9 5L2 12L9 19Z" fill="currentColor"/><path d="M15 5L22 12L15 19Z"/><path d="M12 2V22" stroke-dasharray="2 2"/>`,
  slide: `<rect x="1.5" y="8" width="7" height="7" fill="currentColor"/><path d="M11 11.5H22M18 7.5L22 11.5L18 15.5"/>`,
  turn: `<path d="M5 15A8 8 0 1 1 13 20"/><path d="M9 17L13 20L9 23" stroke-linejoin="round"/>`,
};
const MOVE_TILES = ['flip', 'slide', 'turn'].map(m => ({ html: `<span class="tpic"><svg viewBox="0 0 24 24" style="width:.95em;height:.95em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">${MOVE_ICON[m]}</svg><span class="tw" style="font-size:.5em">${m}</span></span>`, label: m, say: m }));
function movesQ() {
  const a = rotCells(L_CELLS, rnd(0, 3)), right = rnd(0, 2), move = ['flip', 'slide', 'turn'][right];
  const b = move === 'flip' ? flipCells(a) : move === 'slide' ? a : rotCells(a, pickOne([1, 2, 3]));
  const q = { kind: 'tap', form: 'moves', move, a, b, col: pickOne(Object.keys(BLOCK)), tc: 6.7, th: 2.6, topf: 0.55, tiles: MOVE_TILES, right, say: 'The shape moved. Was it a flip, a slide or a turn?', ans: move };
  q.top = movesSvg(q);
  return q;
}
// both shapes on a faint grid, the first in full colour, the moved one lighter, an arrow between
function movesSvg(q) {
  const U = 10, wA = Math.max(...q.a.map(c => c[0])) + 1, hA = Math.max(...q.a.map(c => c[1])) + 1, wB = Math.max(...q.b.map(c => c[0])) + 1, hB = Math.max(...q.b.map(c => c[1])) + 1;
  const H = Math.max(hA, hB), xB = wA + 2, W = xB + wB, oy = (h) => H - h; // both sit on the bottom line
  let s = '';
  for (let x = 0; x <= W; x++) s += `<line x1="${x * U}" y1="0" x2="${x * U}" y2="${H * U}" stroke="#d6d6d6" stroke-width=".5"/>`;
  for (let y = 0; y <= H; y++) s += `<line x1="0" y1="${y * U}" x2="${W * U}" y2="${y * U}" stroke="#d6d6d6" stroke-width=".5"/>`;
  const sq = (cs, x0, y0, fill) => cs.map(([x, y]) => `<rect x="${(x0 + x) * U}" y="${(y0 + y) * U}" width="${U}" height="${U}" fill="${fill}" stroke="${INK}" stroke-width="1"/>`).join('');
  s += sq(q.a, 0, oy(hA), BLOCK[q.col]) + sq(q.b, xB, oy(hB), tint(BLOCK[q.col], 0.55));
  const ay = H * U / 2, ax = (wA + 0.3) * U;
  s += `<path d="M${ax} ${ay}H${ax + 1.4 * U}M${ax + 1.4 * U - 3} ${ay - 3}L${ax + 1.4 * U} ${ay}L${ax + 1.4 * U - 3} ${ay + 3}" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<svg ${emBox([-1, -1, W * U + 2, H * U + 2], 0.08)}>${s}</svg>`;
}
// ---- Shapes, Name (Year 1, B3): "Tap the triangle". Four tiles, each a shape in
// its own size, colour and turn. Flat: triangle, circle, rectangle, square. Solid:
// cube, cylinder, sphere, with one flat look-alike among them (a circle beside a
// sphere, a square beside a cube). Asked for a rectangle, no square is shown (a
// square is a rectangle too); asked for a square, rectangles are fair wrong ones.
// Tiles say "this one" when tapped, so tapping round never names the answer.
const NAME_FLAT = ['triangle', 'circle', 'rectangle', 'square'], NAME_SOLID = ['cube', 'cylinder', 'sphere'];
// a solid drawn in a box from -46 to 46: cube and cuboid, pyramid, prism (Shapes 3D), cylinder, sphere (Name)
function solidBody(nm, f, sw = 1.8) {
  const line = (a, b, dash) => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${INK}" stroke-width="${sw}" stroke-linecap="round"${dash ? ' stroke-dasharray="3 3"' : ''}/>`;
  const poly = (p, op = 1) => `<polygon points="${p.map(v => v.map(z => z.toFixed(1)).join(',')).join(' ')}" fill="${f}" fill-opacity="${op}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  const off = ([x, y], d) => [x + d[0], y + d[1]];
  let s = '';
  if (nm === 'cube' || nm === 'cuboid') { // front face, top and right faces, hidden edges dashed
    const [w, h] = nm === 'cube' ? [44, 44] : [58, 30], d = [18, -18], x0 = -38, y0 = 34 - h;
    const F = [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]], B = F.map(p => off(p, d));
    s += line(B[3], B[0], 1) + line(B[3], B[2], 1) + line(B[3], F[3], 1);
    s += poly([F[0], F[1], B[1], B[0]], 0.6) + poly([F[1], F[2], B[2], B[1]], 0.8) + poly(F);
  } else if (nm === 'pyramid') {
    const A = [-38, 30], Bp = [14, 30], C = [36, 10], D = [-16, 10], P = [-2, -40];
    s += line(A, D, 1) + line(D, C, 1) + line(D, P, 1);
    s += poly([A, Bp, P]) + poly([Bp, C, P], 0.75);
  } else if (nm === 'prism') {
    const T = [[-40, 32], [12, 32], [-14, -10]], d = [24, -18], U = T.map(p => off(p, d));
    s += line(U[0], U[1], 1) + line(U[0], T[0], 1) + line(U[0], U[2], 1);
    s += poly([T[1], U[1], U[2], T[2]], 0.75) + poly(T);
  } else if (nm === 'pentprism' || nm === 'hexprism') { // Year 5: the end face to the front, going back up and to the right
    const n = nm === 'pentprism' ? 5 : 6, [cx, cy, d] = n === 5 ? [-8, 10, [13, -18]] : [-10, 8, [21, -12]];
    const T = turn(regular(n, 27), n === 6 ? 30 : 0).map(([x, y]) => [+(x + cx).toFixed(1), +(y + cy).toFixed(1)]), U = T.map(p => off(p, d).map(z => +z.toFixed(1)));
    // a side face shows when it faces the way the prism goes back
    const vis = T.map((p, i) => {
      const q = T[(i + 1) % n], e = [q[0] - p[0], q[1] - p[1]], m = [(p[0] + q[0]) / 2 - cx, (p[1] + q[1]) / 2 - cy];
      let nr = [e[1], -e[0]]; if (nr[0] * m[0] + nr[1] * m[1] < 0) nr = [-nr[0], -nr[1]];
      return nr[0] * d[0] + nr[1] * d[1] > 0;
    });
    T.forEach((p, i) => { if (!vis[i]) s += line(U[i], U[(i + 1) % n], 1); if (!vis[i] && !vis[(i + n - 1) % n]) s += line(T[i], U[i], 1); });
    T.forEach((p, i) => { if (vis[i]) s += poly([T[i], T[(i + 1) % n], U[(i + 1) % n], U[i]], 0.75); });
    s += poly(T);
  } else if (nm === 'cylinder') { // upright: the side, a lighter top, the back of the bottom dashed
    const st = `stroke="${INK}" stroke-width="${sw}"`;
    s += `<path d="M-26 -28V30A26 9 0 0 0 26 30V-28Z" fill="${f}" ${st} stroke-linejoin="round"/>`
      + `<path d="M-26 30A26 9 0 0 1 26 30" fill="none" ${st} stroke-dasharray="3 3"/>`
      + `<ellipse cx="0" cy="-28" rx="26" ry="9" fill="${tint(f, 0.4)}" ${st}/>`;
  } else if (nm === 'cone') { // upright, point at the top, the back of the bottom dashed (Name Year 2)
    const st = `stroke="${INK}" stroke-width="${sw}"`;
    s += `<path d="M0 -40L-30 28A30 10 0 0 0 30 28Z" fill="${f}" ${st} stroke-linejoin="round"/>`
      + `<path d="M-30 28A30 10 0 0 1 30 28" fill="none" ${st} stroke-dasharray="3 3"/>`;
  } else { // sphere: a ball with its middle line, the back half dashed
    const st = `fill="none" stroke="${INK}" stroke-width="${sw * 0.7}"`;
    s += `<circle cx="0" cy="0" r="38" fill="${f}" stroke="${INK}" stroke-width="${sw}"/>`
      + `<path d="M-38 0A38 12 0 0 0 38 0" ${st}/><path d="M-38 0A38 12 0 0 1 38 0" ${st} stroke-dasharray="3 3"/>`;
  }
  return s;
}
function nameShapeSvg(nm, f, size, rot, reg) {
  const sw = 3 / size; // the same line on every tile, however big the shape
  let s;
  const st = `fill="${f}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"`;
  if (nm === 'circle') s = `<circle cx="0" cy="0" r="38" fill="${f}" stroke="${INK}" stroke-width="${sw}"/>`;
  else if (reg) s = `<polygon points="${turn(regular(POLY_N[nm], 42), rot).map(v => v.map(z => z.toFixed(1)).join(',')).join(' ')}" ${st}/>`; // Year 3: regular polygons only
  else if (NAME_SOLID2.includes(nm)) s = `<g transform="scale(${rot % 2 ? -1 : 1} 1)">${solidBody(nm, f, sw)}</g>`;
  // Year 2: an oval never close to a circle, a semicircle any way round, pentagons and hexagons regular or not
  else if (nm === 'oval') s = `<ellipse cx="0" cy="0" rx="40" ry="${rnd(20, 26)}" transform="rotate(${rot})" ${st}/>`;
  else if (nm === 'semicircle') s = `<path d="M-38 16A38 38 0 0 1 38 16Z" transform="rotate(${rot})" ${st}/>`;
  else if (nm === 'pentagon' || nm === 'hexagon') {
    const n = nm === 'pentagon' ? 5 : 6, pts = fitPts(turn(Math.random() < 0.4 ? irregular(n) : regular(n), rot));
    s = `<polygon points="${pts.map(v => v.map(z => z.toFixed(1)).join(',')).join(' ')}" ${st}/>`;
  } else {
    const h = rnd(14, 24); // a rectangle at least 5 : 3, never close to a square
    const pts = fitPts(turn(nm === 'triangle' ? flatPts('tri') : nm === 'square' ? flatPts('square') : [[-40, -h], [40, -h], [40, h], [-40, h]], rot));
    s =`<polygon points="${pts.map(v => v.map(z => z.toFixed(1)).join(',')).join(' ')}" fill="${f}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  }
  return `<svg viewBox="-46 -46 92 92" style="width:1.5em;height:1.5em"><g transform="scale(${size})">${s}</g></svg>`;
}
function nameQ() {
  const solid = Math.random() < 0.4, nm = pickOne(solid ? NAME_SOLID : NAME_FLAT);
  let wrong;
  if (solid) wrong = [...NAME_SOLID.filter(x => x !== nm), nm === 'sphere' ? 'circle' : nm === 'cube' ? 'square' : pickOne(['circle', 'rectangle'])];
  else if (nm === 'rectangle') wrong = ['triangle', 'circle', pickOne(['triangle', 'circle'])];
  else if (nm === 'square') wrong = ['rectangle', 'triangle', pickOne(['circle', 'rectangle'])];
  else wrong = NAME_FLAT.filter(x => x !== nm);
  return nameTiles(nm, wrong);
}
// Year 0 (G1c): the four flat shapes only, three tiles
function name0Q() {
  const nm = pickOne(NAME_FLAT);
  return nameTiles(nm, shuffled(NAME_FLAT.filter(x => x !== nm && !(nm === 'rectangle' && x === 'square'))).slice(0, 2));
}
// ---- Name, Year 2 (D2a): oval, semicircle, pentagon, hexagon; cuboid, pyramid, cone
// (asked 3 times in 4), with the Year 1 shapes. One wrong tile is the near one (an oval
// by a circle, a pentagon by a hexagon, a cone by a pyramid), and a solid has one flat
// look-alike. A square is a rectangle and a cube is a cuboid, so neither is shown when
// the other is asked.
const NAME_FLAT2 = [...NAME_FLAT, 'oval', 'semicircle', 'pentagon', 'hexagon'], NAME_SOLID2 = [...NAME_SOLID, 'cuboid', 'pyramid', 'cone'];
const NAME_NEW2 = ['oval', 'semicircle', 'pentagon', 'hexagon', 'cuboid', 'pyramid', 'cone'];
const NAME_NEAR = { oval: 'circle', circle: 'oval', semicircle: 'circle', pentagon: 'hexagon', hexagon: 'pentagon', triangle: 'pentagon', square: 'rectangle', rectangle: 'oval', cube: 'cuboid', cuboid: 'cylinder', cone: 'pyramid', pyramid: 'cone', cylinder: 'cone', sphere: 'cylinder' };
const NAME_FLATLIKE = { cube: 'square', cuboid: 'rectangle', cone: 'triangle', pyramid: 'triangle', cylinder: 'rectangle', sphere: 'circle' };
const NAME_ALSO = { rectangle: 'square', cuboid: 'cube' };
function name2Q() {
  const nm = Math.random() < 0.75 ? pickOne(NAME_NEW2) : pickOne([...NAME_FLAT, ...NAME_SOLID]);
  const solid = NAME_SOLID2.includes(nm);
  const pool = (solid ? NAME_SOLID2 : NAME_FLAT2).filter(x => x !== nm && x !== NAME_ALSO[nm] && x !== NAME_NEAR[nm]);
  const wrong = [NAME_NEAR[nm], ...shuffled(pool).slice(0, solid ? 1 : 2)];
  if (solid) wrong.push(NAME_FLATLIKE[nm]);
  return nameTiles(nm, wrong);
}
// ---- Name, Year 3 (E2c): regular polygons to 10 sides, by name. Every tile is
// regular (an irregular hexagon is a hexagon too, so it could never be a wrong one);
// the wrong ones are the shapes with one side more and one fewer, and one other.
// Sizes stay big (0.8 to 1) so nine and ten sides can be counted.
const POLY_N = { triangle: 3, square: 4, pentagon: 5, hexagon: 6, heptagon: 7, octagon: 8, nonagon: 9, decagon: 10 };
const POLY_NAMES = Object.keys(POLY_N), NAME_NEW3 = ['heptagon', 'octagon', 'nonagon', 'decagon'];
function name3Q() {
  const nm = Math.random() < 0.6 ? pickOne(NAME_NEW3) : pickOne(POLY_NAMES.slice(0, 4)), n = POLY_N[nm];
  const near = POLY_NAMES.filter(x => Math.abs(POLY_N[x] - n) === 1);
  const wrong = [...near, ...shuffled(POLY_NAMES.filter(x => x !== nm && !near.includes(x))).slice(0, 3 - near.length)];
  return nameTiles(nm, wrong, true);
}
function nameTiles(nm, wrong, reg) {
  const names = shuffled([nm, ...wrong]), cols = shuffled(Object.keys(BLOCK)), sizes = shuffled(reg ? [0.8, 0.86, 0.93, 1] : [0.62, 0.74, 0.87, 1]);
  const tiles = names.map((x, i) => {
    // squares and rectangles sometimes turned a little; triangles, pentagons, hexagons, ovals any way up
    const rot = reg ? rnd(0, 35) * 10 : ['triangle', 'pentagon', 'hexagon', 'oval'].includes(x) ? rnd(0, 11) * 30 : x === 'square' || x === 'rectangle' ? pickOne([0, 0, 15, 30, 45, 90])
      : x === 'semicircle' ? rnd(0, 3) * 90 + pickOne([0, 0, 20, -20]) : rnd(0, 1);
    return { html: nameShapeSvg(x, BLOCK[cols[i]], sizes[i], rot, reg), label: x, say: 'this one' };
  });
  const top = `Tap the ${nm}`;
  return { kind: 'tap', form: 'name', nm, names, top, tc: top.length * 0.5, tiles, right: names.indexOf(nm), quiet: true, big: true, topf: 0.3, say: `Tap the ${nm}.`, ans: nm };
}
// ---- Shapes, Year 5 (C3c). Flat: "How many pairs of parallel sides?" and "How many
// right angles?" on quadrilaterals and hexagons (no corner marks), and tap cards
// "Which two lines are parallel?" / "perpendicular?". 3D adds pentagonal and
// hexagonal prisms. Nets (tap): a solid on top, three nets as tiles, one right.
// The shapes are hand-made so that no two sides are nearly parallel and no corner is
// nearly square (the test checks every one is at least 15° clear). The L hexagon has
// three sides each way, so it is only asked for right angles.
const SHAPES5 = {
  square: [[-30, -30], [30, -30], [30, 30], [-30, 30]],
  rectangle: [[-40, -22], [40, -22], [40, 22], [-40, 22]],
  parallelogram: [[-40, 20], [20, 20], [40, -20], [-20, -20]],
  rhombus: [[0, -40], [25, 0], [0, 40], [-25, 0]],
  trapezium: [[-40, 25], [40, 25], [20, -20], [-25, -20]],
  'right trapezium': [[-35, 25], [35, 25], [10, -20], [-35, -20]],
  kite: [[0, -40], [22, -18], [0, 40], [-22, -18]],
  quadrilateral: [[8, -32], [28, -16], [4, 42], [-36, -17]],
  hexagon: regular(6),
  'L hexagon': [[-30, -35], [-5, -35], [-5, 5], [30, 5], [30, 35], [-30, 35]],
  'house hexagon': [[-30, 30], [30, 30], [30, 0], [15, -25], [-15, -25], [-30, 0]],
  'hexagon, one pair': [[-8, -36], [30, -24], [34, 21], [7, 40], [-39, 9], [-33, -18]],
  'hexagon, no pairs': [[7, -39], [24, -24], [33, 8], [7, 36], [-33, 17], [-33, -14]],
};
// right-angle questions lean towards the shapes that have some
const RIGHT5 = ['square', 'rectangle', 'right trapezium', 'right trapezium', 'L hexagon', 'L hexagon', 'house hexagon', 'house hexagon', 'kite', 'parallelogram', 'hexagon', 'trapezium', 'quadrilateral'];
// each side's direction in degrees, 0 to 180 (a side and its reverse are the same)
const sideDirs = P => P.map((p, i) => { const q = P[(i + 1) % P.length]; return ((Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI) % 180 + 180) % 180; });
const dirGap = (a, b) => { const d = Math.abs(a - b) % 180; return Math.min(d, 180 - d); };
const parPairs = P => { const D = sideDirs(P); let n = 0; D.forEach((a, i) => D.forEach((b, j) => { if (j > i && dirGap(a, b) < 1) n++; })); return n; };
// the inside angle at every corner (a corner that points in, as in an L, is over 180)
function cornerAngles(P) {
  const n = P.length, area2 = P.reduce((s, v, i) => { const w = P[(i + 1) % n]; return s + v[0] * w[1] - w[0] * v[1]; }, 0);
  return P.map((b, i) => {
    const a = P[(i + n - 1) % n], c = P[(i + 1) % n], u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]];
    const ang = Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])) * 180 / Math.PI;
    const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    return Math.sign(cross) === Math.sign(area2) ? ang : 360 - ang;
  });
}
const rightCount = P => cornerAngles(P).filter(a => Math.abs(a - 90) < 1).length;
const SHAPE5_KINDS = ['flat', 'solid', 'nets'];
// ---- Shapes Year 6 (F2c). Name: "Tap every rhombus" (q.multi) among six quadrilaterals;
// a square counts as a rhombus, a rectangle and a parallelogram. Squares and rhombuses are
// left out of a kite card (they are kites too, by some books). Flat: how many times a shape
// fits on itself in a full turn, or the missing angle inside a triangle or quadrilateral.
const QUAD_IS = {
  square: ['square'], rectangle: ['rectangle', 'square'], rhombus: ['rhombus', 'square'], parallelogram: ['parallelogram', 'rhombus', 'rectangle', 'square'],
  kite: ['kite'], trapezium: ['trapezium', 'right trapezium'],
};
const QUAD_ALL = ['square', 'rectangle', 'rhombus', 'parallelogram', 'kite', 'trapezium', 'right trapezium', 'quadrilateral'];
function quadQ() {
  const nm = pickOne(['rhombus', 'rhombus', 'rectangle', 'parallelogram', 'kite', 'trapezium', 'square']), yes = QUAD_IS[nm];
  const no = QUAD_ALL.filter(x => !yes.includes(x) && !(nm === 'kite' && ['square', 'rhombus'].includes(x)));
  const k = nm === 'parallelogram' ? rnd(2, 4) : rnd(2, 3), got = [...shuffled(yes).slice(0, k)];
  while (got.length < k) got.push(pickOne(yes)); // two kites, turned differently
  const wrong = shuffled(no).slice(0, 6 - k); while (wrong.length < 6 - k) wrong.push(pickOne(no));
  const names = shuffled([...got, ...wrong]), cols = Object.keys(BLOCK), c0 = rnd(0, 4), turns = shuffled(range(0, 11)).slice(0, 6);
  const tiles = names.map((x, i) => {
    const pts = turn(SHAPES5[x], turns[i] * 30 + (x === 'square' ? 15 : 0)), r = 42 / Math.max(...pts.map(p => Math.hypot(...p))) * pickOne([0.85, 1]);
    return { html: `<svg viewBox="-46 -46 92 92" style="width:1.65em;height:1.65em"><polygon points="${pts.map(p => p.map(z => (z * r).toFixed(1)).join()).join(' ')}" fill="${BLOCK[cols[(c0 + i) % 5]]}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/></svg>`, label: x, say: 'this one' };
  });
  const right = names.map((x, i) => yes.includes(x) ? i : -1).filter(i => i >= 0), top = `Tap every ${nm}`;
  return { kind: 'tap', form: 'quad', yr: 6, multi: true, quiet: true, nm, names, top, tc: top.length * 0.5, topf: 0.28, tcls: 'quads', tiles, right, say: `Tap every ${nm}. There is more than one.`, ans: right.map(i => names[i]).join(' ') };
}
// how many turns of less than or exactly 360° put the shape back on itself
function turnOrder(pts) {
  const on = Q => Q.every(p => pts.some(v => Math.hypot(v[0] - p[0], v[1] - p[1]) < 0.5));
  for (let n = 12; n > 1; n--) if (on(turn(pts, 360 / n))) return n;
  return 1;
}
const mid0 = P => { const cx = sumOf(P.map(p => p[0])) / P.length, cy = sumOf(P.map(p => p[1])) / P.length; return P.map(([x, y]) => [x - cx, y - cy]); };
const TURN_SHAPES = [() => SHAPES5.square, () => SHAPES5.rectangle, () => SHAPES5.parallelogram, () => SHAPES5.rhombus, () => SHAPES5.kite, () => regular(3), () => regular(5), () => regular(6), () => regular(8),
  () => regular(10).map(([x, y], i) => i % 2 ? [x * 0.45, y * 0.45] : [x, y]), // a five-pointed star
  () => [[-13, -40], [13, -40], [13, -13], [40, -13], [40, 13], [13, 13], [13, 40], [-13, 40], [-13, 13], [-40, 13], [-40, -13], [-13, -13]], // a plus
  () => [[-35, -30], [10, -30], [10, 5], [35, 5], [35, 30], [-10, 30], [-10, -5], [-35, -5]]]; // a Z
function turnSymQ() {
  const pts = fitPts(turn(mid0(pickOne(TURN_SHAPES)()), rnd(0, 11) * 30));
  return { kind: 'shape', yr: 6, pts, fill: pickOne(Object.keys(BLOCK)), ask: 'turnsym', cap: 'How many times does it<br>fit in a full turn?', capLen: 23, say: 'Turn the shape all the way round. How many times does it fit on itself in a full turn?', ans: turnOrder(pts) };
}
// a triangle or quadrilateral with every angle a multiple of 5, drawn true, all but one labelled
function insideQ() {
  const S = d => Math.sin(d * Math.PI / 180), C = d => Math.cos(d * Math.PI / 180), five = (lo, hi) => rnd(lo / 5, hi / 5) * 5;
  for (;;) {
    let A, P;
    if (Math.random() < 0.5) {
      const a = five(35, 100), b = five(35, 100), c = 180 - a - b;
      if (c < 35 || c > 110) continue;
      A = [a, b, c]; const len = S(b) / S(c); // the side from the first corner to the third
      P = [[0, 0], [1, 0], [len * C(a), -len * S(a)]];
    } else {
      const a = five(60, 125), b = five(60, 125), d = five(60, 125), c = 360 - a - b - d;
      if (c < 60 || c > 125 || new Set([a, b, c, d]).size < 3) continue;
      const m = rnd(6, 12) / 10, D = [m * C(a), -m * S(a)]; // corners in order: a, b, c, d
      // from D the side turns by d; from B by b: where the two meet is c
      const u = [C(a + 180 + d), -S(a + 180 + d)], v = [-C(b), -S(b)], det = u[0] * -v[1] + v[0] * u[1];
      const t = ((1 - D[0]) * -v[1] + v[0] * (0 - D[1])) / det, C1 = [D[0] + t * u[0], D[1] + t * u[1]], side = Math.hypot(C1[0] - 1, C1[1]);
      if (!(t > 0.5 && t < 1.8 && side > 0.5 && side < 1.8) || (1 - C1[0]) * v[0] + (0 - C1[1]) * v[1] > 0) continue;
      A = [a, b, c, d]; P = [[0, 0], [1, 0], C1, D];
    }
    if (cornerAngles(P).some((x, i) => Math.abs(x - A[i]) > 0.5)) continue;
    P = turn(P, rnd(0, 11) * 30);
    const xs = P.map(p => p[0]), ys = P.map(p => p[1]), k = 88 / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)), ox = (Math.max(...xs) + Math.min(...xs)) / 2, oy = (Math.max(...ys) + Math.min(...ys)) / 2;
    const h = rnd(0, A.length - 1), known = A.filter((_, i) => i !== h);
    return { kind: 'shape', yr: 6, pts: P.map(([x, y]) => [(x - ox) * k, (y - oy) * k]), fill: pickOne(Object.keys(BLOCK)), ask: 'inside', angs: A, hide: h, unit: '°', cap: 'Missing angle?', say: `A ${A.length === 3 ? 'triangle' : 'shape with four sides'} has angles of ${known.map(x => `${x} degrees`).join(', ')}. What is the missing angle, in degrees?`, ans: A[h] };
  }
}
function insideSvg(q) {
  const n = q.pts.length;
  let s = `<polygon points="${q.pts.map(v => v.map(z => z.toFixed(1)).join(',')).join(' ')}" fill="${tint(BLOCK[q.fill], 0.6)}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`;
  q.pts.forEach((p, i) => { // the label sits inside its corner, further in when the corner is sharp
    const u = [q.pts[(i + n - 1) % n], q.pts[(i + 1) % n]].map(o => { const l = Math.hypot(o[0] - p[0], o[1] - p[1]); return [(o[0] - p[0]) / l, (o[1] - p[1]) / l]; });
    const b = [u[0][0] + u[1][0], u[0][1] + u[1][1]], l = Math.hypot(...b), r = Math.min(32, (q.angs[i] < 100 || i === q.hide ? 8.5 : 12) / Math.sin(q.angs[i] * Math.PI / 360) + 2);
    s += svgText(+(p[0] + b[0] / l * r).toFixed(1), +(p[1] + b[1] / l * r).toFixed(1), i === q.hide ? '?' : `${q.angs[i]}°`, i === q.hide ? 11 : 8.5);
  });
  return `<svg ${emBox([-46, -46, 92, 92], 0.068)}>${s}</svg>`;
}
function shape6Q(kinds) {
  const ks = kinds.filter(k => k === 'flat' || k === 'name'), kind = pickOne(ks.length ? ks : ['flat', 'name']);
  return kind === 'name' ? quadQ() : Math.random() < 0.5 ? turnSymQ() : insideQ();
}
// ---- Plot (new, Year 6, F2c): graph paper with x and y from 0 to 8 (9 lines each way is
// what a finger can hit on a card), a tile on every crossing. Points: "Tap (3, 2)", one in
// four on an axis, never the same number twice. Rules: a rule in words, then either a table
// with a "?" to write, or the four points for x = 0 to 3 to tap (q.multi).
const PLOT_N = 8, PLOT_KINDS = ['point', 'rule'];
const plotTiles = range(0, PLOT_N).flatMap(r => range(0, PLOT_N).map(x => ({ html: '', label: `(${x}, ${PLOT_N - r})`, say: 'this one', cls: `${x ? '' : 'x0 '}${r === PLOT_N ? 'y0' : ''}`.trim() })));
const plotAt = (x, y) => (PLOT_N - y) * (PLOT_N + 1) + x;
const PLOT_BASE = { kind: 'tap', yr: 6, quiet: true, cells: PLOT_N + 1, tcls: 'plot', tiles: plotTiles, axes: { x: range(0, PLOT_N), y: range(0, PLOT_N).reverse() } };
function plotQ(kinds) {
  const ks = kinds.filter(k => PLOT_KINDS.includes(k));
  if (pickOne(ks.length ? ks : PLOT_KINDS) === 'point') {
    let x = rnd(1, PLOT_N), y; do y = rnd(1, PLOT_N); while (y === x);
    if (Math.random() < 0.25) { if (Math.random() < 0.5) x = 0; else y = 0; }
    return { ...PLOT_BASE, form: 'point', x, y, top: `Tap (${x}, ${y})`, tc: 5, topf: 0.2, right: plotAt(x, y), say: `Tap the point ${x}, ${y}.`, ans: `(${x}, ${y})` };
  }
  if (Math.random() < 0.5) { // the table: x 0 to 4, "?" the value asked, one more left empty
    const s = rnd(0, 10), k = rnd(2, 9), ys = range(0, 4).map(i => s + k * i), [h, e] = distinctPick(2, 1, 4);
    return { kind: 'graph', type: 'xy', ys, hide: h, empty: e, s, k, cap: `Start at ${s},<br>add ${k} each time`, capLen: 16, say: `The rule is start at ${s}, and add ${k} each time. What is y when x is ${h}?`, ans: ys[h] };
  }
  const [s, k] = pickOne([[0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [0, 2], [0, 2], [1, 2], [1, 2], [2, 2], [2, 2]]), right = range(0, 3).map(x => plotAt(x, s + k * x)).sort((a, b) => a - b);
  return { ...PLOT_BASE, form: 'rule', multi: true, s, k, top: `<span class="tw">Start at ${s}, add ${k} each time.<br>Tap the points for x = 0, 1, 2, 3.</span>`, tc: 12, th: 1.9, topf: 0.2, right, say: `Start at ${s} when x is 0, and add ${k} each time. Tap the four points for x equals 0, 1, 2 and 3.`, ans: right.map(i => plotTiles[i].label).join(' ') };
}
function shape5Q(kinds) {
  const ks = kinds.filter(k => SHAPE5_KINDS.includes(k)), kind = pickOne(ks.length ? ks : SHAPE5_KINDS), fill = pickOne(Object.keys(BLOCK));
  if (kind === 'nets') return netQ();
  if (kind === 'solid') { // half the cards are the new prisms
    const s = Math.random() < 0.5 ? pickOne(['pentprism', 'hexprism']) : pickOne(['cube', 'cuboid', 'pyramid', 'prism']), ask = pickOne(['faces', 'corners', 'edges']);
    return { kind: 'shape', solid: s, fill, ask, cap: `How many ${ask}?`, say: `How many ${ask}?`, ans: SOLIDS[s][ask] };
  }
  const r = Math.random();
  if (r < 0.3) return linesQ(pickOne(['par', 'perp']));
  const par = r < 0.65, nm = par ? pickOne(Object.keys(SHAPES5).filter(k => k !== 'L hexagon')) : pickOne(RIGHT5);
  const pts = fitPts(turn(SHAPES5[nm], rnd(0, 11) * 30));
  return par ? { kind: 'shape', nm, pts, fill, ask: 'par', cap: 'How many pairs of<br>parallel sides?', capLen: 17, say: 'How many pairs of parallel sides?', ans: parPairs(pts) }
    : { kind: 'shape', nm, pts, fill, ask: 'right', cap: 'How many right angles?', say: 'How many right angles?', ans: rightCount(pts) };
}
// two lines in a small box, turned any way. form: 'par' (parallel), 'near' (a
// side-step apart but a turned by a, never touching), 'cross', 'T' or 'L' (meeting at a)
function linePairSvg(form, a, base) {
  const rad = d => d * Math.PI / 180, u = [Math.cos(rad(base)), Math.sin(rad(base))], v = [Math.cos(rad(base + a)), Math.sin(rad(base + a))], nr = [-u[1], u[0]];
  const at = (p, w, k) => [p[0] + w[0] * k, p[1] + w[1] * k];
  let segs;
  if (form === 'par' || form === 'near') {
    const s = rnd(-4, 4), c1 = at([0, 0], nr, 8), c2 = at(at([0, 0], nr, -8), u, s), w = form === 'par' ? u : v;
    segs = [[at(c1, u, -17), at(c1, u, 17)], [at(c2, w, -17), at(c2, w, 17)]];
  } else if (form === 'cross') segs = [[at([0, 0], u, -19), at([0, 0], u, 19)], [at([0, 0], v, -19), at([0, 0], v, 19)]];
  else if (form === 'T') { const c = at([0, 0], v, -10); segs = [[at(c, u, -19), at(c, u, 19)], [c, at(c, v, 24)]]; }
  else { const c = at(at([0, 0], u, -11), v, -11); segs = [[c, at(c, u, 26)], [c, at(c, v, 26)]]; }
  const f = x => x.toFixed(1);
  return `<svg viewBox="-28 -28 56 56" style="width:1.5em;height:1.5em" ${ANGLE_INK}>${segs.map(([p, q]) => `<line x1="${f(p[0])}" y1="${f(p[1])}" x2="${f(q[0])}" y2="${f(q[1])}" stroke-width="3.6"/>`).join('')}</svg>`;
}
// "Which two lines are parallel?": a parallel pair, a pair a little turned, and a pair
// that meets. "...perpendicular?": a pair meeting square, one meeting at 55–72° or
// 108–125°, and a parallel pair or another that meets at the wrong angle.
function linesQ(type) {
  const meet = () => pickOne(['cross', 'T', 'L']), off = () => pickOne([rnd(55, 72), rnd(108, 125)]), base = () => rnd(0, 179);
  let right, wrong;
  if (type === 'par') { right = { form: 'par', a: 0 }; wrong = [{ form: 'near', a: pickOne([-1, 1]) * rnd(15, 25) }, { form: meet(), a: pickOne([90, rnd(40, 75), rnd(105, 140)]) }]; }
  else { right = { form: meet(), a: 90 }; wrong = [{ form: meet(), a: off() }, Math.random() < 0.5 ? { form: 'par', a: 0 } : { form: meet(), a: off() }]; }
  const pairs = shuffled([right, ...wrong]), word = type === 'par' ? 'parallel' : 'perpendicular';
  const tiles = pairs.map((p, i) => ({ html: linePairSvg(p.form, p.a, base()), label: 'ABC'[i], say: 'this one' }));
  return { kind: 'tap', form: 'lines', type, pairs, top: `Which two lines<br>are ${word}?`, tc: 8.2, th: 2.6, topf: 0.45, big: true, tiles, right: pairs.indexOf(right), quiet: true, say: `Which two lines are ${word}?`, ans: 'ABC'[pairs.indexOf(right)] };
}
// ---- Nets (Year 5): which net folds into the solid on top? A small hand-made set.
// Grid nets (cube, cuboid) are cells [column, row]; a cuboid's columns and rows have
// their own widths and heights. The test folds every grid net to check its label.
const NET_L = 1.9, NET_W = 0.85, NET_H = 1; // the cuboid: front L × H, W deep
const CUBE_NETS = {
  ok: [[[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]], [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [0, 2]], [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]],
    [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [3, 2]], [[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [2, 2]], [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [2, 2]],
    [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2]], [[0, 0], [1, 0], [2, 0], [2, 1], [3, 1], [4, 1]], [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [1, 2]]],
  // traps: two flaps that fold onto the same face, a 2 × 3 block, five in a row
  bad: [[[0, 0], [2, 0], [0, 1], [1, 1], [2, 1], [3, 1]], [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [3, 1]], [[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [3, 0]],
    [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]], [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [1, 1]]],
};
const CUBOID_CROSS = { cw: [NET_W, NET_L, NET_W], rh: [NET_W, NET_H, NET_W, NET_H] }, CUBOID_STRIP = { cw: [NET_L, NET_W, NET_L, NET_W], rh: [NET_W, NET_H, NET_W] };
const CUBOID_NETS = {
  ok: [{ cells: [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [1, 3]], ...CUBOID_CROSS }, { cells: [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [2, 2]], ...CUBOID_STRIP }],
  bad: [{ cells: [[1, 0], [0, 1], [1, 1], [1, 2], [1, 3], [0, 3]], ...CUBOID_CROSS }, { cells: [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [2, 0]], ...CUBOID_STRIP }],
};
const gridNet = (cells, cw, rh) => ({ g: 'grid', cells, cw: cw || range(0, Math.max(...cells.map(c => c[0]))).map(() => 1), rh: rh || range(0, Math.max(...cells.map(c => c[1]))).map(() => 1) });
// a triangular prism: three rectangles in a row, triangles on top (up) or under (down) of them
const prismNet = tris => ({ g: 'prism', tris });
const prismOk = () => prismNet([[rnd(0, 2), 'up'], [rnd(0, 2), 'down']]);
const pyrNet = sides => ({ g: 'pyr', sides });
const cylNet = circles => ({ g: 'cyl', circles }); // [[where along 0..1, 'up' | 'down']]
function netSvg(net, f) {
  const U = 20, fill = tint(f, 0.4), st = `fill="${fill}" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"`, xs = [], ys = [];
  const poly = P => { P.forEach(([x, y]) => { xs.push(x * U); ys.push(y * U); }); return `<polygon points="${P.map(([x, y]) => `${(x * U).toFixed(1)},${(y * U).toFixed(1)}`).join(' ')}" ${st}/>`; };
  const rect = (x, y, w, h) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
  let s = '';
  if (net.g === 'grid') {
    const cx = [0], cy = [0];
    net.cw.forEach((w, i) => cx.push(cx[i] + w)); net.rh.forEach((h, i) => cy.push(cy[i] + h));
    s = net.cells.map(([c, r]) => rect(cx[c], cy[r], net.cw[c], net.rh[r])).join('');
  } else if (net.g === 'prism') {
    const w = 1, h = 1.7, t = 0.866;
    s = [0, 1, 2].map(i => rect(i * w, 0, w, h)).join('') + net.tris.map(([i, d]) => poly(d === 'up' ? [[i * w, 0], [(i + 1) * w, 0], [(i + 0.5) * w, -t]] : [[i * w, h], [(i + 1) * w, h], [(i + 0.5) * w, h + t]])).join('');
  } else if (net.g === 'pyr') {
    const t = 0.9, tri = { 0: [[0, 0], [1, 0], [0.5, -t]], 1: [[1, 0], [1, 1], [1 + t, 0.5]], 2: [[1, 1], [0, 1], [0.5, 1 + t]], 3: [[0, 1], [0, 0], [-t, 0.5]] };
    s = rect(0, 0, 1, 1) + net.sides.map(k => poly(tri[k])).join('');
  } else { // cylinder: a rectangle as wide as the circle goes round, circles touching it
    const r = 0.36, W = 2 * Math.PI * r, H = 1.3;
    s = rect(0, 0, W, H) + net.circles.map(([p, d]) => { const x = r + p * (W - 2 * r), y = d === 'up' ? -r : H + r; xs.push((x - r) * U, (x + r) * U); ys.push((y - r) * U, (y + r) * U); return `<circle cx="${(x * U).toFixed(1)}" cy="${(y * U).toFixed(1)}" r="${(r * U).toFixed(1)}" ${st}/>`; }).join('');
  }
  const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, S = Math.max(w, h) + 4;
  return `<svg viewBox="${(x0 - (S - w) / 2).toFixed(1)} ${(y0 - (S - h) / 2).toFixed(1)} ${S.toFixed(1)} ${S.toFixed(1)}">${s}</svg>`;
}
const NET_SOLIDS = ['cube', 'cube', 'cuboid', 'prism', 'pyramid', 'cylinder'];
function netQ() {
  const solid = pickOne(NET_SOLIDS), col = pickOne(Object.keys(BLOCK));
  const g = c => gridNet(c.cells || c, c.cw, c.rh);
  let right, wrong;
  if (solid === 'cube') { right = g(pickOne(CUBE_NETS.ok)); wrong = shuffled(CUBE_NETS.bad).slice(0, 2).map(g); }
  else if (solid === 'cuboid') { right = g(pickOne(CUBOID_NETS.ok)); wrong = shuffled([...CUBOID_NETS.bad, pickOne(CUBE_NETS.ok)]).slice(0, 2).map(g); }
  else if (solid === 'prism') { const i = rnd(0, 2), j = (i + rnd(1, 2)) % 3; right = prismOk(); wrong = [Math.random() < 0.6 ? prismNet([[i, 'up'], [j, 'up']]) : prismNet([[i, pickOne(['up', 'down'])]]), pyrNet([0, 1, 2, 3])]; }
  else if (solid === 'pyramid') { right = pyrNet([0, 1, 2, 3]); wrong = [pyrNet(shuffled([0, 1, 2, 3]).slice(0, 3).sort()), Math.random() < 0.5 ? prismOk() : g(pickOne(CUBE_NETS.ok))]; }
  else { const d = pickOne(['up', 'down']); right = cylNet([[Math.random(), 'up'], [Math.random(), 'down']]); wrong = [cylNet([[Math.random() * 0.1, d], [0.9 + Math.random() * 0.1, d]]), cylNet([[Math.random(), pickOne(['up', 'down'])]])]; }
  const nets = shuffled([right, ...wrong]), r = nets.indexOf(right);
  const tiles = nets.map((n, i) => ({ html: netSvg(n, BLOCK[col]), label: 'ABC'[i], say: 'this one' }));
  // the solid beside the words, so it can be big
  const top = `<span style="display:flex;align-items:center;gap:.3em"><svg viewBox="-46 -46 92 92" style="width:3.4em;height:3.4em">${solidBody(solid, BLOCK[col])}</svg><span class="tw" style="text-align:left">Which net<br>makes this?</span></span>`;
  return { kind: 'tap', form: 'net', of: solid, nets, top, tc: 8.8, th: 3.4, topf: 0.5, big: true, tiles, right: r, quiet: true, say: 'Which net folds into this shape?', ans: 'ABC'[r] };
}
// ---- Picture patterns (Year 1, B3): a row of 7 to 9 shapes repeating a unit of
// three, with one gap (never in the first three, so the unit is always there to
// see). The tiles are the three parts. Some change shape only, some colour only,
// some both.
const PAT_SHAPES = ['circle', 'square', 'triangle', 'diamond'], PAT_EM = 0.1;
function patQ() {
  const type = pickOne(['shape', 'colour', 'both']), nms = shuffled(PAT_SHAPES), cols = shuffled(Object.keys(BLOCK));
  const unit = [0, 1, 2].map(i => ({ nm: type === 'colour' ? nms[0] : nms[i], col: type === 'shape' ? cols[0] : cols[i] }));
  const len = rnd(7, 9), gap = rnd(3, len - 1), row = range(0, len - 1).map(i => unit[i % 3]);
  const word = t => type === 'colour' ? t.col : type === 'shape' ? t.nm : `${t.col} ${t.nm}`;
  const order = shuffled([0, 1, 2]);
  const tiles = order.map(i => ({ html: thingSvg(unit[i], 1.4), label: word(unit[i]), say: word(unit[i]) }));
  return { kind: 'tap', form: 'pat', type, unit, len, gap, top: patSvg(row, gap), tc: len * 12 * PAT_EM, th: 12 * PAT_EM, topf: 0.4, big: true, tiles, right: order.indexOf(gap % 3), say: 'What is missing?', ans: word(unit[gap % 3]) };
}
// ---- Picture patterns, Year 0 (G1c): two parts taking turns (star, fish, star, fish), 6 to
// 8 long, the gap never in the first two. Half are things, the rest shapes or colours. A
// third tile is something that isn't in the row, so it is never a coin toss.
function pat0Q() {
  const type = pickOne(['thing', 'thing', 'shape', 'colour']), nms = shuffled(type === 'thing' ? Object.keys(COUNT_THINGS) : PAT_SHAPES), cols = shuffled(Object.keys(BLOCK));
  const parts = [0, 1, 2].map(i => ({ nm: type === 'colour' ? nms[0] : nms[i], col: type === 'colour' ? cols[i] : cols[0] }));
  const len = rnd(6, 8), gap = rnd(2, len - 1), row = range(0, len - 1).map(i => parts[i % 2]);
  const word = t => type === 'colour' ? t.col : type === 'thing' && t.nm !== 'fish' ? t.nm.slice(0, -1) : t.nm;
  const order = shuffled([0, 1, 2]), tiles = order.map(i => ({ html: thingSvg(parts[i], 1.4), label: word(parts[i]), say: word(parts[i]) }));
  return { kind: 'tap', form: 'pat', yr: 0, type, unit: parts.slice(0, 2), len, gap, top: patSvg(row, gap), tc: len * 12 * PAT_EM, th: 12 * PAT_EM, topf: 0.4, big: true, tiles, right: order.indexOf(gap % 2), say: 'What is missing?', ans: word(parts[gap % 2]) };
}
// ---- Picture patterns, Year 2 (D2a). Half "Which part repeats?": the row with no gap,
// three short rows as tiles, one the part that repeats; the others are the start of the
// row a bit too short or too long, never a part that also repeats (two copies of it).
// Units can repeat a shape (ABB, ABCB). Half "What will the 10th one be?": the first six
// numbered, then "…" and a dashed box with the place asked (8th to 12th) under it; tiles
// are the shapes in the pattern. The words are only spoken.
const PAT2_UNITS = ['ab', 'abb', 'aab', 'abc', 'abcb', 'abac', 'aabb', 'abbc', 'abcd'];
const repeatsAs = (row, c) => row.every((t, i) => t === c[i % c.length]);
function pat2Q() {
  const type = pickOne(['shape', 'colour', 'both']), nms = shuffled(PAT_SHAPES), cols = shuffled(Object.keys(BLOCK));
  const things = [0, 1, 2, 3].map(i => ({ nm: type === 'colour' ? nms[0] : nms[i], col: type === 'shape' ? cols[0] : cols[i] }));
  const word = t => type === 'colour' ? t.col : type === 'shape' ? t.nm : `${t.col} ${t.nm}`;
  const ids = u => u.split('').map(ch => ch.charCodeAt(0) - 97);
  if (Math.random() < 0.5) { // the Nth one
    const u = pickOne(['ab', 'abc', 'abc', 'abb', 'aab']), U = ids(u), k = U.length, p = rnd(8, 12), ans = U[(p - 1) % k];
    const order = shuffled([...new Set(U)]);
    const tiles = order.map(i => ({ html: thingSvg(things[i], 1.4), label: word(things[i]), say: word(things[i]) }));
    const row = range(0, 5).map(i => things[U[i % k]]);
    return { kind: 'tap', form: 'pat', ask: 'nth', type, unit: u, p, top: patNthSvg(row, p), tc: 97 * PAT_EM, th: 20 * PAT_EM, topf: 0.4, big: true, tiles, right: order.indexOf(ans), say: `What will the ${p}th one be?`, ans: word(things[ans]) };
  }
  const u = pickOne(PAT2_UNITS), U = ids(u), k = U.length, len = Math.min(10, 2 * k + rnd(2, 3)), row = range(0, len - 1).map(i => U[i % k]);
  const seen = new Set([u]), pool = [];
  for (const c of [...range(2, 5).map(n => row.slice(0, n)), [...U, U[k - 1]], [U[0], ...U]]) {
    const s = c.map(i => 'abcd'[i]).join('');
    if (c.length >= 2 && c.length <= 5 && c.length !== k && !seen.has(s) && !repeatsAs(row, c)) { seen.add(s); pool.push(c); }
  }
  const cands = shuffled([U, ...shuffled(pool).slice(0, 2)]);
  const tiles = cands.map(c => ({ html: patRowSvg(c.map(i => things[i])), label: c.map(i => 'abcd'[i]).join(''), say: 'this one' }));
  return { kind: 'tap', form: 'pat', ask: 'unit', type, unit: u, len, top: patSvg(row.map(i => things[i]), -1), tc: len * 12 * PAT_EM, th: 12 * PAT_EM, topf: 0.27, tcls: 'prow', quiet: true, tiles, right: cands.indexOf(U), say: 'Which part repeats?', ans: u };
}
// a short row of shapes for a tile (as tall as a Year 1 tile's shape)
const patRowSvg = row => `<svg ${emBox([-1, -1, row.length * 12, 12], 1.4 / 12)}>${row.map((t, i) => mapThing(t.nm, t.col, i * 12, 0, 10)).join('')}</svg>`;
// six numbered shapes, three dots, then a dashed box with "?" and the place asked under it
function patNthSvg(row, p) {
  const num = (x, t, b) => `<text x="${x}" y="18" text-anchor="middle" font-size="5.5"${b ? ' font-weight="700"' : ''} fill="${INK}">${t}</text>`;
  let s = row.map((t, i) => mapThing(t.nm, t.col, i * 12, 0, 10) + num(i * 12 + 5, i + 1)).join('');
  s += [0, 1, 2].map(j => `<circle cx="${73 + j * 3}" cy="5" r=".8" fill="${INK}"/>`).join('');
  s += `<rect x="84.6" y="0.6" width="8.8" height="8.8" rx="1" fill="none" stroke="${INK}" stroke-width=".6" stroke-dasharray="1.6 1.2"/><text x="89" y="7.2" text-anchor="middle" font-size="6.5" font-weight="700" fill="${INK}">?</text>` + num(89, p, true);
  return `<svg ${emBox([-1, -1, 97, 20], PAT_EM)}>${s}</svg>`;
}
// the row: each shape in a box 10 wide, 2 apart; the gap is a dashed box
function patSvg(row, gap) {
  const s = row.map((t, i) => i === gap ? `<rect x="${i * 12 + 0.6}" y="0.6" width="8.8" height="8.8" rx="1" fill="none" stroke="${INK}" stroke-width=".6" stroke-dasharray="1.6 1.2"/>` : mapThing(t.nm, t.col, i * 12, 0, 10)).join('');
  return `<svg ${emBox([-1, -1, row.length * 12, 12], PAT_EM)}>${s}</svg>`;
}
// ---- Splat (Year 1, B4): the total as a big numeral, then ten frames of dots with
// one flat grey blot over some of them: "8 altogether. How many are hiding?" The
// dots she can see sit in ten-frame places, so she knows how many without counting.
// The blot covers the last few dots of one row, so it is always one blot and the
// dots beside it stay whole. Totals 6 to 20, half of them within 10 (one frame).
function splatQ(yr = 1) {
  if (yr === 0) { // G1b: totals 2 to 5 in one row of five, at least one dot showing
    const total = rnd(2, 5), hid = rnd(1, total - 1);
    return { kind: 'splat', yr: 0, total, hid, row: 0, from: total - hid, say: `${total} altogether. How many are hiding?`, ans: hid };
  }
  if (yr === 2) return splat2Q();
  if (yr === 3) return splat3Q();
  const total = Math.random() < 0.5 ? rnd(6, 10) : rnd(11, 20), last = total > 10 ? total - 10 : total;
  const row = last > 5 ? 1 : 0, inRow = last - row * 5, hid = rnd(1, inRow);
  return { kind: 'splat', total, hid, row, from: last - hid, say: `${total} altogether. How many are hiding?`, ans: hid };
}
// Year 2 (D1b): totals 11 to 30, two or three blots hiding the same number each,
// "14 altogether, 4 showing. How many under one?" One blot to a ten frame (two in
// one frame would touch and look like one), each over 2 to 5 dots of one row.
const splatFill = (total, row) => Math.max(0, Math.min(5, total - 5 * row));
function splat2Q() {
  for (let t = 0; t < 300; t++) {
    const b = Math.random() < 0.6 ? 2 : 3, total = rnd(b === 3 ? 21 : 11, 30), frames = Math.ceil(total / 10), k = rnd(2, 5);
    if (frames < b || total - b * k < 2) continue;
    const fs = shuffled(range(0, frames - 1)).slice(0, b).sort((x, y) => x - y), blots = [];
    for (const f of fs) {
      const rows = [0, 1].filter(r => splatFill(total, 2 * f + r) >= k);
      if (!rows.length) break;
      const r = pickOne(rows);
      blots.push({ f, r, s: rnd(0, splatFill(total, 2 * f + r) - k) });
    }
    if (blots.length < b) continue;
    // lobes of a blot on a frame's bottom row and one on the next frame's top row would meet in the gap
    if (blots.some((B, i) => i && B.f === blots[i - 1].f + 1 && B.r === 0 && blots[i - 1].r === 1)) continue;
    const showing = total - b * k;
    return { kind: 'splat', yr: 2, total, showing, k, blots, say: `${total} altogether. ${showing} showing. The same number under each blot. How many under one?`, ans: k };
  }
  return { kind: 'splat', yr: 2, total: 14, showing: 4, k: 5, blots: [{ f: 0, r: 0, s: 0 }, { f: 1, r: 0, s: 0 }], say: '14 altogether. 4 showing. The same number under each blot. How many under one?', ans: 5 };
}
// Year 3 (E1b): complements to 100. A hundred square, the first dots showing in
// reading order and one blot over the rest: "100 altogether, 34 showing". A third
// of the cards are tens (30 showing); 10 to 90 showing, so the bottom row is always under the blot.
function splat3Q() {
  const showing = Math.random() < 1 / 3 ? rnd(1, 9) * 10 : pickOne(range(11, 89).filter(n => n % 10)), hid = 100 - showing;
  return { kind: 'splat', yr: 3, total: 100, showing, hid, say: `100 altogether. ${showing} showing. How many are hiding?`, ans: hid };
}
// Number bonds, Up to 100 (E1b): complements to 100. The whole is 100 three times in
// four, else a tens number (30 to 90); 2 in 5 cards split into tens (30 and 70, `tens`,
// first on the sheet), the rest into any two numbers (34 and 66). No part is 0.
function bond100Q() {
  const w = Math.random() < 0.75 ? 100 : rnd(3, 9) * 10, tens = Math.random() < 0.4;
  const p = tens ? rnd(1, w / 10 - 1) * 10 : pickOne(range(1, w - 1).filter(n => n % 10)), q2 = w - p, hide = pickOne(['w', 'p', 'q2']);
  return { kind: 'bond', w, p, q2, hide, tens, ans: { w, p, q2 }[hide] };
}
// the hundred square: 10 rows of 10 dots in cells 10 wide, a thicker line down the
// middle (fives, as in a ten frame). The blot follows the cell edges round the hidden
// dots (a thick round-joined edge, so the corners are soft), with lobes outside the square.
function hundredSvg(q) {
  const r = Math.floor(q.showing / 10), c = q.showing % 10;
  let s = `<rect x="0" y="0" width="100" height="100" fill="none" stroke="${INK}" stroke-width=".8"/>`;
  for (let i = 1; i < 10; i++) s += `<line x1="${i * 10}" y1="0" x2="${i * 10}" y2="100" stroke="${INK}" stroke-width="${i === 5 ? 0.8 : 0.3}"/><line x1="0" y1="${i * 10}" x2="100" y2="${i * 10}" stroke="${INK}" stroke-width=".3"/>`;
  for (let i = 0; i < 100; i++) s += `<circle cx="${(i % 10) * 10 + 5}" cy="${Math.floor(i / 10) * 10 + 5}" r="3.2" fill="currentColor"/>`;
  const pts = c ? [[c * 10, r * 10], [100, r * 10], [100, 100], [0, 100], [0, r * 10 + 10], [c * 10, r * 10 + 10]] : [[0, r * 10], [100, r * 10], [100, 100], [0, 100]];
  const top = c ? r + 1 : r, mid = (top * 10 + 100) / 2; // the rows wholly under the blot
  const lobes = [[30 + (q.showing % 4) * 12, 101.8, 3.2], [101.8, mid, 2.6], [8, 102, 1.8], [-1.6, Math.min(mid + 10, 95), 1.6]];
  s += `<g fill="${SHADE}" class="blot"><path d="M${pts.map(p => p.join(' ')).join('L')}Z" stroke="${SHADE}" stroke-width="1.6" stroke-linejoin="round"/>`
    + lobes.map(([x, y, rr]) => `<circle class="lobe" cx="${x}" cy="${y}" r="${rr}"/>`).join('') + '</g>';
  return `<svg ${emBox([-4, -2, 108, 108], 0.068)} stroke="none">${s}</svg>`;
}
function splatSvg(q) {
  if (q.yr === 3) return hundredSvg(q);
  const frames = Math.ceil(q.total / 10), H = q.yr === 0 ? 10 : 20 + 26 * (frames - 1), E = frames > 2 ? 0.085 : 0.1;
  let s = '';
  if (q.yr === 0) {
    s = `<rect x="0" y="0" width="50" height="10" fill="none" stroke="currentColor" stroke-width="1"/><path d="M10 0V10M20 0V10M30 0V10M40 0V10" stroke="currentColor" stroke-width=".7"/>`
      + range(0, q.total - 1).map(i => `<circle cx="${i * 10 + 5}" cy="5" r="3.5" fill="currentColor"/>`).join('');
  } else for (let f = 0; f < frames; f++) s += `<g transform="translate(0 ${f * 26})">${frameInner(f < frames - 1 ? 10 : q.total - 10 * (frames - 1))}</g>`;
  // Year 1: one blot over the last dots of a row in the last frame
  const blots = q.blots || [{ f: frames - 1, r: q.row, s: q.from % 5 }], k = q.k || q.hid;
  // a blot: a thick stroke through the hidden cells, round at both ends, a few lobes, two on the outer edge
  for (const B of blots) {
    const cy = B.f * 26 + B.r * 10 + 5, x0 = B.s * 10 + 5, x1 = x0 + (k - 1) * 10, out = B.r ? 1 : -1;
    const lobes = [[x0 - 4.8, cy + out * 6.4], [(x0 + x1) / 2 + 1, cy + out * 7.6], [x1 + 4.6, cy + out * 6.9]].map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${[1.5, 2.4, 1.1][i]}" fill="${SHADE}"/>`).join('');
    s += `<g fill="${SHADE}"><path d="M${x0} ${cy}H${x1}" stroke="${SHADE}" stroke-width="10.4" stroke-linecap="round" fill="none"/>`
      + `<circle cx="${x0 - 0.2}" cy="${cy + 0.4}" r="5.9"/><circle cx="${x1 + 0.2}" cy="${cy - 0.4}" r="5.9"/>${lobes}</g>`;
  }
  return `<svg ${emBox([-2, -6, 54, H + 12], E)} stroke="none">${s}</svg>`;
}
// ---- Halves and quarters (Year 1, B4). Tap: "Which one shows a half?" among three
// shapes, one cut into equal parts with one shaded; the others are cut unequally or
// into a different number of equal parts. Written: "Half of 8", "A quarter of 12",
// dots in groups with a dashed sharing line (answers within 10).
const CUT_N = 72, discPts = r => range(0, CUT_N - 1).map(i => [r * Math.cos(2 * Math.PI * i / CUT_N), r * Math.sin(2 * Math.PI * i / CUT_N)]);
// a convex polygon cut by a line (through p, along angle a degrees): both sides
function cutPoly(poly, p, a) {
  const nx = -Math.sin(a * Math.PI / 180), ny = Math.cos(a * Math.PI / 180), d = v => (v[0] - p[0]) * nx + (v[1] - p[1]) * ny;
  const side = sgn => {
    const out = [];
    poly.forEach((v, i) => {
      const w = poly[(i + 1) % poly.length], dv = d(v) * sgn, dw = d(w) * sgn;
      if (dv >= 0) out.push(v);
      if ((dv > 0 && dw < 0) || (dv < 0 && dw > 0)) { const t = dv / (dv - dw); out.push([v[0] + (w[0] - v[0]) * t, v[1] + (w[1] - v[1]) * t]); }
    });
    return out;
  };
  return [side(1), side(-1)];
}
const cutAll = (polys, p, a) => polys.flatMap(P => cutPoly(P, p, a)).filter(P => P.length >= 3 && polyArea(P) > 1); // a line that misses a piece leaves an empty side
const polyArea = P => Math.abs(P.reduce((s, v, i) => { const w = P[(i + 1) % P.length]; return s + v[0] * w[1] - w[0] * v[1]; }, 0)) / 2;
const SHAPE_BASE = { circle: () => discPts(38), square: () => [[-38, -38], [38, -38], [38, 38], [-38, 38]], rect: () => [[-42, -26], [42, -26], [42, 26], [-42, 26]] };
// parts: how many parts, equal or not. Lines are cut across the shape; the parts come back as polygons.
// extent: how far the shape reaches either side of a line at angle a (so an off-centre cut is a fixed share of it)
const cutExtent = (shape, a) => shape === 'circle' ? 38 : shape === 'square' ? (a % 90 ? 53.7 : 38) : (a % 180 === 0 ? 26 : 42);
const lineAt = (a, off) => [[-Math.sin(a * Math.PI / 180) * off, Math.cos(a * Math.PI / 180) * off], a];
function cutParts(shape, n, equal) {
  const lines = [];
  if (n === 2) {
    const a = shape === 'circle' ? rnd(0, 11) * 15 : pickOne(shape === 'square' ? [0, 90, 45, 135] : [0, 90]);
    lines.push(lineAt(a, equal ? 0 : pickOne([-1, 1]) * 0.42 * cutExtent(shape, a)));
  } else if (n === 3) { // strips (square and rectangle only: a circle has no equal thirds from straight cuts)
    const a = pickOne([0, 90]), e = cutExtent(shape, a), s = pickOne([-1, 1]);
    // unequal: strips 0.4, 0.65 and 0.95 of the half-width (Year 2 "a third" traps)
    if (equal) lines.push(lineAt(a, -e / 3), lineAt(a, e / 3)); else lines.push(lineAt(a, -0.6 * s * e), lineAt(a, 0.05 * s * e));
  } else if (equal) { // a cross through the middle
    const a = shape === 'circle' ? rnd(0, 5) * 15 : pickOne(shape === 'square' ? [0, 45] : [0]);
    lines.push(lineAt(a, 0), lineAt(a + 90, 0));
  } else if (shape === 'circle') { // sectors of 62 and 118 degrees
    const a = rnd(0, 5) * 15; lines.push(lineAt(a, 0), lineAt(a + 62, 0));
  } else { // a cross off the middle: four different rectangles
    const cx = pickOne([-1, 1]) * 0.38 * cutExtent(shape, 90), cy = pickOne([-1, 1]) * 0.38 * cutExtent(shape, 0);
    lines.push(lineAt(0, cy), lineAt(90, cx));
  }
  return lines.reduce((ps, [p, a]) => cutAll(ps, p, a), [SHAPE_BASE[shape]()]);
}
// does a set of parts look equal? (every part within 6% of the mean)
const partsEqual = ps => { const A = ps.map(polyArea), m = sumOf(A) / A.length; return A.every(a => Math.abs(a - m) < 0.06 * m); };
function cutSvg(shape, n, equal, col) {
  let ps;
  for (let t = 0; t < 40; t++) { ps = cutParts(shape, n, equal); if (partsEqual(ps) === equal && ps.length === n) break; }
  // shade one part: an unequal cut shades the small one or the big one
  const A = ps.map(polyArea), pick = equal ? rnd(0, n - 1) : (Math.random() < 0.5 ? A.indexOf(Math.min(...A)) : A.indexOf(Math.max(...A)));
  const path = P => P.map(v => v.map(z => z.toFixed(1)).join(',')).join(' ');
  return `<svg viewBox="-46 -46 92 92" style="width:1.5em;height:1.5em" stroke="${INK}" stroke-width="3" stroke-linejoin="round">${ps.map((P, i) => `<polygon points="${path(P)}" fill="${i === pick ? BLOCK[col] : '#fff'}"/>`).join('')}</svg>`;
}
// Year 2 (D2b) mixes in thirds, "Which one is the same?" (2/4 and 1/2) and "Which coloured part is biggest?"
function partsQ(yr = 1) {
  if (yr === 2) { const r = Math.random(); if (r < 0.3) return sameFracQ(); if (r < 0.6) return biggerFracQ(); }
  const want = yr === 2 ? pickOne([2, 3, 4]) : pickOne([2, 4]), word = FRAC_WORD[want];
  const wrong = { 2: [[2, false], [4, true], [3, true]], 3: [[3, false], [2, true], [4, true]], 4: [[4, false], [2, true], [3, true]] }[want];
  const kinds = [[want, true], ...shuffled(wrong).slice(0, 2)], order = shuffled([0, 1, 2]);
  const shapes = shuffled(['circle', 'square', 'rect']);
  const ci = shapes.indexOf('circle'); // a circle has no thirds from straight cuts: give it a kind that is not thirds
  if (kinds[order[ci]][0] === 3) { const j = order.findIndex(k => kinds[k][0] !== 3); [shapes[ci], shapes[j]] = [shapes[j], shapes[ci]]; }
  const cols = shuffled(Object.keys(BLOCK));
  const tiles = order.map((k, i) => ({ html: cutSvg(shapes[i], kinds[k][0], kinds[k][1], cols[i]), label: k === 0 ? 'right' : `${kinds[k][0]}${kinds[k][1] ? ' equal' : ' unequal'}`, say: 'this one' }));
  const top = `Which one shows ${word}?`;
  return { kind: 'tap', form: 'parts', want, shapes, top, tc: top.length * 0.5, tiles, right: order.indexOf(0), quiet: true, big: true, topf: 0.3, say: `${top[0].toUpperCase()}${top.slice(1)}`, ans: 'right' };
}
// Year 2 adds thirds ("A third of 12", three groups in a row) and, half the time, the whole
// from a part ("Half is 5": one group of dots, the other groups dashed and empty; write the total)
const SHARE_WORD = { 2: 'Half', 3: 'A third', 4: 'A quarter' };
function shareQ(yr = 1) {
  if (yr === 2 && Math.random() < 0.5) {
    const g = pickOne([2, 4]), k = g === 2 ? rnd(2, 10) : rnd(2, 5), cap = `${SHARE_WORD[g]} is ${k}`;
    return { kind: 'share', whole: true, g, k, cap, say: `${cap}. How many altogether?`, ans: g * k };
  }
  const g = yr === 2 ? pickOne([2, 3, 4]) : pickOne([2, 4]), k = g === 2 ? rnd(1, 10) : g === 3 ? rnd(1, 6) : rnd(1, 5), n = g * k, cap = `${SHARE_WORD[g]} of ${n}`;
  return { kind: 'share', g, k, cap, say: `${cap}.`, ans: k };
}
function shareSvg(q) {
  const cols = Math.min(q.k, 5), rows = Math.ceil(q.k / 5), w = 8 * cols, h = 8 * rows, gap = 14;
  const gc = q.g === 4 ? 2 : q.g, gr = q.g === 4 ? 2 : 1, wide = gc * w + (gc - 1) * gap, tall = gr * h + (gr - 1) * gap;
  let s = '';
  for (let j = 0; j < q.g; j++) {
    const gx = (j % gc) * (w + gap), gy = Math.floor(j / gc) * (h + gap);
    if (q.whole && j) { // the other parts: the same size, dashed and empty
      s += `<rect class="hid" x="${gx - 1}" y="${gy - 1}" width="${w + 2}" height="${h + 2}" rx="2" fill="none" stroke="currentColor" stroke-width=".8" stroke-dasharray="2 1.6"/><text x="${gx + w / 2}" y="${gy + h / 2}" font-size="6.5" text-anchor="middle" dominant-baseline="central" fill="currentColor" stroke="none">?</text>`;
      continue;
    }
    for (let i = 0; i < q.k; i++) s += `<circle cx="${gx + 4 + (i % 5) * 8}" cy="${gy + 4 + Math.floor(i / 5) * 8}" r="3" fill="currentColor"/>`;
  }
  const dash = `stroke="currentColor" stroke-width="1" stroke-dasharray="2.5 2"`;
  for (let i = 1; i < gc; i++) s += `<line x1="${i * (w + gap) - gap / 2}" y1="-3" x2="${i * (w + gap) - gap / 2}" y2="${tall + 3}" ${dash}/>`;
  if (gr === 2) s += `<line x1="-3" y1="${h + gap / 2}" x2="${wide + 3}" y2="${h + gap / 2}" ${dash}/>`;
  return `<svg ${emBox([-3, -3, wide + 6, tall + 6], 0.07)}>${s}</svg>`;
}
// Equal cuts with some parts coloured, for "Which one is the same?" and "Which coloured part is biggest?".
// strips: the cuts all run one way (halves, thirds and quarters side by side); otherwise quarters are a cross.
const FRAC_WORD = { 2: 'a half', 3: 'a third', 4: 'a quarter' };
function fracCut(shape, n, a, strips) {
  const e = cutExtent(shape, a), lines = n === 2 ? [lineAt(a, 0)] : n === 3 ? [lineAt(a, -e / 3), lineAt(a, e / 3)]
    : strips ? [lineAt(a, -e / 2), lineAt(a, 0), lineAt(a, e / 2)] : [lineAt(a, 0), lineAt(a + 90, 0)];
  const ps = lines.reduce((ps, [p, b]) => cutAll(ps, p, b), [SHAPE_BASE[shape]()]);
  // in order round the middle (or along the strips), so the coloured parts sit together
  const mid = P => [sumOf(P.map(v => v[0])) / P.length, sumOf(P.map(v => v[1])) / P.length], nx = -Math.sin(a * Math.PI / 180), ny = Math.cos(a * Math.PI / 180);
  const key = P => { const [x, y] = mid(P); return strips || n === 3 ? x * nx + y * ny : Math.atan2(y, x); };
  return ps.map(P => [key(P), P]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
}
const fracPicSvg = (ps, k, col, em = 1.5) => `<svg viewBox="-46 -46 92 92" style="width:${em}em;height:${em}em" stroke="${INK}" stroke-width="3" stroke-linejoin="round">${ps.map((P, i) => `<polygon points="${P.map(v => v.map(z => z.toFixed(1)).join(',')).join(' ')}" fill="${i < k ? BLOCK[col] : '#fff'}"/>`).join('')}</svg>`;
const fracAngle = (shape, n) => shape === 'circle' ? rnd(0, 11) * 15 : n === 3 || shape === 'rect' ? pickOne([0, 90]) : pickOne([0, 45, 90]);
// "Which one is the same?": a shape with 1/2 or 2/4 coloured beside the words; tiles are the same shape
// with 2/4 (or 1/2), and two of 1/4, 3/4, 1/3 (no thirds of a circle). Tiles say "this one".
function sameFracQ() {
  const shape = pickOne(['circle', 'square', 'rect']), col = pickOne(Object.keys(BLOCK)), half = Math.random() < 0.5;
  const [sn, sk] = half ? [2, 1] : [4, 2], want = half ? [4, 2] : [2, 1];
  const wrong = shuffled([[4, 1], [4, 3], ...(shape === 'circle' ? [] : [[3, 1]])]).slice(0, 2), all = shuffled([want, ...wrong]);
  const pic = ([n, k], em) => fracPicSvg(fracCut(shape, n, fracAngle(shape, n)), k, col, em);
  const tiles = all.map(f => ({ html: pic(f), label: `${f[1]}/${f[0]}`, say: 'this one' }));
  const top = `<span style="display:flex;align-items:center;gap:.4em">${pic([sn, sk], 2.8)}<span class="tw" style="text-align:left">Which one<br>is the same?</span></span>`;
  return { kind: 'tap', form: 'same', shape, shown: [sn, sk], top, tc: 8.6, th: 2.8, topf: 0.45, big: true, tiles, right: all.indexOf(want), quiet: true,
    say: `${half ? 'Half is' : 'Two quarters are'} coloured. Which one has the same amount coloured?`, ans: `${want[1]}/${want[0]}` };
}
// "Which coloured part is biggest?" (or smallest): one shape cut into halves, thirds and quarters the same
// way, one part coloured in each; each tile says its name ("a third")
function biggerFracQ() {
  const shape = pickOne(['square', 'rect']), col = pickOne(Object.keys(BLOCK)), a = pickOne([0, 90]), most = Math.random() < 0.5, ns = shuffled([2, 3, 4]), want = most ? 2 : 4;
  const tiles = ns.map(n => ({ html: fracPicSvg(fracCut(shape, n, a, true), 1, col), label: '1/' + n, say: FRAC_WORD[n] }));
  const word = most ? 'biggest' : 'smallest';
  return { kind: 'tap', form: 'bigger', shape, most, top: `Which coloured part<br>is ${word}?`, tc: 10, th: 2.6, topf: 0.4, big: true, tiles, right: ns.indexOf(want), say: `Which coloured part is ${word}?`, ans: '1/' + want };
}
// ---- Money, Which coin? (Year 1, B4): "Tap the 50 cent coin". Three or four coins
// (or the three notes) at their real relative sizes; each tile says "this one".
const COIN_V = [10, 20, 50, 100, 200], NOTE_V = [500, 1000, 2000];
const coinWord = v => v < 100 ? `${v} cent` : `${v / 100} dollar`;
function coinQ() {
  const note = Math.random() < 0.35, pool = note ? NOTE_V : COIN_V, v = pickOne(pool);
  const vs = shuffled([v, ...shuffled(pool.filter(x => x !== v)).slice(0, note ? 2 : rnd(2, 3))]);
  const kind = note ? 'note' : 'coin', top = `Tap the ${v < 100 ? v + 'c' : '$' + v / 100} ${kind}`;
  const tiles = vs.map(x => ({ html: `<span style="font-size:${note ? 0.64 : 0.9}em;line-height:0">${moneySvg([x])}</span>`, label: x < 100 ? x + 'c' : '$' + x / 100, say: 'this one', v: x }));
  return { kind: 'tap', form: 'coin', v, top, tc: top.length * 0.5, tiles, right: vs.indexOf(v), quiet: true, big: true, topf: 0.3, say: `Tap the ${coinWord(v)} ${kind}.`, ans: tiles[vs.indexOf(v)].label };
}
// ---- Rulers, Which is longer? (Year 1, B4). Two or three pencils that do not start
// at the same place, on a faint block grid: tap the colour of the longest or the
// shortest. Then two towers of blocks: which is taller, which is shorter.
// Year 0 (G1c): always two, both pencils from the same line and no blocks behind, so she only has to look.
const longerQ = (yr = 1) => Math.random() < 0.65 ? pencilsQ(yr) : towersQ();
function pencilsQ(yr = 1) {
  const n = yr === 0 ? 2 : rnd(2, 3), most = Math.random() < 0.5, cols = shuffled(Object.keys(BLOCK)).slice(0, n);
  let ls;
  for (let t = 0; t < 80; t++) { ls = distinctPick(n, 3, 12); const so = [...ls].sort((a, b) => a - b); if (so.every((x, i) => !i || x - so[i - 1] >= 2)) break; }
  const want = (most ? Math.max : Math.min)(...ls), right = ls.indexOf(want);
  let ss = ls.map(() => 0);
  // most of the time the end is a trap: the longest does not reach furthest, the shortest does not stop soonest
  const trap = Math.random() < 0.6;
  for (let t = 0; yr && t < 80; t++) {
    ss = distinctPick(n, 0, 5);
    const ends = ls.map((l, i) => ss[i] + l), eq = most ? ends.indexOf(Math.max(...ends)) : ends.indexOf(Math.min(...ends));
    if (new Set(ends).size === n && ((eq !== right) === trap)) break;
  }
  const words = n === 2 ? `Which is ${most ? 'longer' : 'shorter'}?` : `Tap the ${most ? 'longest' : 'shortest'}`;
  const svg = pencilsSvg(ls, ss, cols, yr === 0), [, pw, ph] = svg.match(/width:([\d.]+)em;height:([\d.]+)em/).map(Number);
  return {
    kind: 'tap', form: 'long', most, ls, ss, cols, top: `<span class="tpic"><span class="tw">${words}</span>${svg}</span>`,
    tc: Math.max(pw, words.length * 0.45), th: ph + 0.9, topf: 0.66, tiles: cols.map(c => ({ html: `<span class="tsw" style="background:${BLOCK[c]}"></span>`, label: c, say: c })), right, say: words, ans: cols[right],
  };
}
function pencilsSvg(ls, ss, cols, bare) {
  const u = 10, W = Math.max(...ls.map((l, i) => ss[i] + l)) * u, H = ls.length * 13 + 2;
  let s = '';
  if (bare) s += `<path class="start" d="M0 -1V${H + 1}" stroke="${INK}" stroke-width="1.2"/>`;
  else for (let b = 0; b <= W / u; b++) s += `<line x1="${b * u}" y1="0" x2="${b * u}" y2="${H}" stroke="#c9c9c9" stroke-width=".5"/>`;
  ls.forEach((l, i) => {
    const x0 = ss[i] * u, x1 = x0 + l * u, y = 2 + i * 13;
    s += `<rect x="${x0}" y="${y}" width="${x1 - x0 - 7}" height="9" fill="${BLOCK[cols[i]]}" stroke="${INK}" stroke-width=".8"/>`
      + `<polygon points="${x1 - 7},${y} ${x1},${y + 4.5} ${x1 - 7},${y + 9}" fill="#f3dcb0" stroke="${INK}" stroke-width=".8" stroke-linejoin="round"/><polygon points="${x1 - 2.4},${y + 3.3} ${x1},${y + 4.5} ${x1 - 2.4},${y + 5.7}" fill="${INK}"/>`;
  });
  return `<svg ${emBox([-2, -2, W + 4, H + 4], 0.06)}>${s}</svg>`;
}
function towersQ() {
  const tall = Math.random() < 0.5, cols = shuffled(Object.keys(BLOCK)).slice(0, 2), hs = distinctPick(2, 2, 8);
  while (Math.abs(hs[0] - hs[1]) < 2) hs[1] = rnd(2, 8);
  const right = hs.indexOf((tall ? Math.max : Math.min)(...hs)), words = `Which is ${tall ? 'taller' : 'shorter'}?`;
  const svg = towersSvg(hs, cols), [, pw, ph] = svg.match(/width:([\d.]+)em;height:([\d.]+)em/).map(Number);
  return {
    kind: 'tap', form: 'tower', tall, hs, cols, top: `<span class="tpic"><span class="tw">${words}</span>${svg}</span>`,
    tc: Math.max(pw, words.length * 0.45), th: ph + 0.9, topf: 0.66, tiles: cols.map(c => ({ html: `<span class="tsw" style="background:${BLOCK[c]}"></span>`, label: c, say: c })), right, say: words, ans: cols[right],
  };
}
// two towers of equal blocks side by side on one floor; the shorter is not always on the left
function towersSvg(hs, cols) {
  const b = 9, gap = 12, H = Math.max(...hs) * b;
  let s = '';
  hs.forEach((n, t) => { for (let i = 0; i < n; i++) s += `<rect x="${t * (b + gap)}" y="${H - (i + 1) * b}" width="${b}" height="${b}" fill="${BLOCK[cols[t]]}" stroke="${INK}" stroke-width=".8"/>`; });
  s += `<line x1="-4" y1="${H}" x2="${b * 2 + gap + 4}" y2="${H}" stroke="${INK}" stroke-width="1"/>`;
  return `<svg ${emBox([-5, -1, b * 2 + gap + 10, H + 3], 0.065)}>${s}</svg>`;
}
// ---- Chance (C4b, Year 5): a bag of counters in block colours; a picked one is
// put back. Kind Words: "Picking ● is..." with five word tiles (impossible,
// unlikely, even chance, likely, certain). Kind Line: the same on a 0 to 1 line
// with five marks to tap. Kind Try it: "Pick 20" really picks 20 times at random
// (never staged), a tally fills, then "Which came up most?" about what happened;
// a tie for most means any of the tied colours is right (q.any).
const CHANCE_WORDS = ['impossible', 'unlikely', 'even chance', 'likely', 'certain'];
const CHANCE_KINDS = ['words', 'line', 'try'];
// Year 6 (F2d). Chance as a fraction (frac card, any equal fraction counts): a spinner in equal
// slices ("Chance of red?"), a die ("Chance of more than 4?"), or two chances given and the
// third to find (they add up to 1). Outcomes: how many for a coin, a die or a numbered spinner.
const CHANCE6_KINDS = ['frac', 'out'];
function chanceThing(thing, n, cols) {
  if (thing === 'coin') return `<circle r="24" fill="#d9b64a" stroke="${INK}" stroke-width="1.6"/><circle r="19.5" fill="none" stroke="${INK}" stroke-width=".8"/>` + svgText(0, 0.5, 'heads', 9.5);
  if (thing === 'die') return `<rect x="-22" y="-22" width="44" height="44" rx="7" fill="#fff" stroke="${INK}" stroke-width="1.8"/>` + PIPS[5].map(([x, y]) => `<circle cx="${(x - 1) * 12}" cy="${(y - 1) * 12}" r="4" fill="${INK}"/>`).join('');
  const P = (r, k) => `${(r * Math.sin(2 * Math.PI * k / n)).toFixed(1)} ${(-r * Math.cos(2 * Math.PI * k / n)).toFixed(1)}`; // clockwise from the top
  return range(0, n - 1).map(k => `<path d="M0 0L${P(29, k)}A29 29 0 0 1 ${P(29, k + 1)}Z" fill="${cols ? BLOCK[cols[k]] : '#fff'}" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>`).join('')
    + (cols ? '' : range(0, n - 1).map(k => { const [x, y] = P(21, k + 0.5).split(' '); return svgText(+x, +y, k + 1, n > 8 ? 8 : 9.5); }).join(''))
    + `<g transform="rotate(${180 / n})"><path d="M-3 0L0 -14L3 0Z" fill="${INK}"/></g><circle r="3.4" fill="${INK}"/>`; // the pointer, over the first slice
}
function chance6Q(kinds) {
  const ks = kinds.filter(k => CHANCE6_KINDS.includes(k));
  if (pickOne(ks.length ? ks : ['frac', 'frac', 'out']) === 'out') {
    const thing = pickOne(['coin', 'die', 'spin', 'spin', 'spin', 'spin']), n = { coin: 2, die: 6 }[thing] || rnd(3, 10);
    return { kind: 'graph', type: 'out', thing, n, cap: 'How many outcomes?', say: `You ${{ coin: 'toss a coin', die: 'roll a die', spin: 'spin the spinner' }[thing]}. How many different outcomes can there be?`, ans: n };
  }
  const base = { kind: 'frac', form: 'chance', yr: 6 }, r = Math.random();
  if (r < 0.5) { // the spinner
    const d = pickOne([3, 4, 5, 6, 6, 8, 8, 10]), nms = shuffled(Object.keys(BLOCK)).slice(0, d < 4 ? 2 : 3);
    let ns; do ns = nms.map(() => rnd(1, d - 1)); while (sumOf(ns) !== d);
    const cols = shuffled(nms.flatMap((c, i) => Array(ns[i]).fill(c))), i = rnd(0, nms.length - 1);
    return { ...base, type: 'spin', cols, n: ns[i], d, cap: `Chance of ${nms[i]}?`, say: `Spin the spinner. What is the chance of ${nms[i]}, as a fraction?`, ans: `${ns[i]}/${d}` };
  }
  if (r < 0.72) { // the die
    const k = rnd(2, 5), [w, n] = pickOne([[`a ${rnd(1, 6)}`, 1], ['an even number', 3], ['an odd number', 3], [`more than ${k}`, 6 - k], [`less than ${k}`, k - 1]]);
    return { ...base, type: 'die', n, d: 6, cap: `Chance of ${w}?`, say: `Roll a die. What is the chance of ${w}, as a fraction?`, ans: `${n}/6` };
  }
  const N = pickOne([4, 6, 8, 10, 12]), nms = shuffled(Object.keys(BLOCK)).slice(0, 3); // two chances given, the rest is the third
  let ns; do ns = nms.map(() => rnd(1, N - 2)); while (sumOf(ns) !== N);
  const f = ns.map(x => { const g = gcdOf(x, N); return [x / g, N / g]; }), fw = ([a, b]) => `${a} over ${b}`;
  return { ...base, type: 'rest', nms, f, n: f[2][0], d: f[2][1], cap: `Chance of ${nms[2]}?`, say: `The chance of ${nms[0]} is ${fw(f[0])}, and of ${nms[1]} is ${fw(f[1])}. Every other time it is ${nms[2]}. What is the chance of ${nms[2]}?`, ans: f[2].join('/') };
}
const CHANCE_TILES = CHANCE_WORDS.map(w => ({ html: w.replace(' ', '<br>'), label: w, say: w }));
const TICK = '<span class="tick"></span>';
const CHANCE_LINE = [
  { html: '0', label: '0', say: '0' }, { html: TICK, label: 'below 1/2', say: 'between 0 and a half' },
  { html: `<span style="font-size:.6em">${frHtml(1, 2)}</span>`, label: '1/2', say: 'a half' },
  { html: TICK, label: 'above 1/2', say: 'between a half and 1' }, { html: '1', label: '1', say: '1' },
];
// counters settle from the bottom of the bag up: rows of 3, 4, 4, 4 (15 at most)
const BAG_SPOTS = [[21, 53], [30, 53], [39, 53], ...[45, 36, 27].flatMap(y => [16.5, 25.5, 34.5, 43.5].map(x => [x, y]))];
const bagBody = cols => `<path d="M15 17C1 30 2 59 30 59C58 59 59 30 45 17" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`
  + `<path d="M15 17Q30 13 45 17M17 15L13 4L22 8L30 3L38 8L47 4L43 15" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>`
  + cols.map((c, i) => `<circle cx="${BAG_SPOTS[i][0]}" cy="${BAG_SPOTS[i][1]}" r="4.2" fill="${BLOCK[c]}" stroke="${INK}" stroke-width=".8"/>`).join('');
const chanceBagSvg = (cols, E = 0.055) => `<svg ${emBox([0, 0, 60, 61], E)}>${bagBody(cols)}</svg>`;
// a tally for each colour in the bag (room for 20 in one row: four gates of five)
function tallySvg(bag, got) {
  const RH = 11, W = 14 + 4 * 15;
  let s = '';
  bag.forEach(([nm], r) => {
    const y = r * RH + 1.5, n = got ? got[r] : 0;
    s += `<circle cx="5" cy="${y + 4}" r="3.8" fill="${BLOCK[nm]}" stroke="${INK}" stroke-width=".7"/>`;
    for (let i = 0; i < n; i++) {
      const gx = 14 + Math.floor(i / 5) * 15, j = i % 5;
      s += j < 4 ? `<line x1="${gx + j * 3}" y1="${y}" x2="${gx + j * 3}" y2="${y + 8}"/>` : `<line x1="${gx - 1.5}" y1="${y + 7}" x2="${gx + 10.5}" y2="${y + 1}"/>`;
    }
  });
  return `<svg ${emBox([0, 0, W, bag.length * RH], 0.055)}><g stroke="${INK}" stroke-width="1.2" stroke-linecap="round">${s}</g></svg>`;
}
// a bag where picking the asked colour is CHANCE_WORDS[want]; unlikely and likely
// are clearly off half (at least one counter either side of it)
function chanceBag(want) {
  const cs = shuffled(Object.keys(BLOCK)), ask = cs[0];
  for (;;) {
    const N = rnd(4, 12);
    const k = want === 0 ? 0 : want === 4 ? N : want === 2 ? N / 2 : want === 1 ? rnd(1, Math.floor((N - 2) / 2)) : rnd(Math.ceil((N + 2) / 2), N - 1);
    if (!Number.isInteger(k) || k < 0 || k > N || (want === 1 && 2 * k > N - 2) || (want === 3 && (2 * k < N + 2 || k === N))) continue;
    const r = N - k, bag = k ? [[ask, k]] : [];
    if (r) { // the rest in one or two other colours (impossible: always two or three colours, none of them the asked one)
      const two = r >= 2 && (k === 0 || Math.random() < 0.5), a = two ? rnd(1, r - 1) : r;
      bag.push([cs[1], a]); if (two) bag.push([cs[2], r - a]);
    }
    return { ask, bag, N, k, cols: shuffled(bag.flatMap(([nm, n]) => Array(n).fill(nm))) };
  }
}
const chanceWord = (k, N) => k === 0 ? 0 : k === N ? 4 : 2 * k === N ? 2 : 2 * k < N ? 1 : 3;
const CHANCE_TRY_SAY = 'Press Pick 20. Each time, one counter is picked and put back. Which colour came up most?';
function chanceQ(kinds) {
  const kind = pickOne(kinds.filter(k => CHANCE_KINDS.includes(k)).length ? kinds.filter(k => CHANCE_KINDS.includes(k)) : CHANCE_KINDS);
  if (kind === 'try') {
    // two or three colours, different amounts, 5 to 12 counters
    const cs = shuffled(Object.keys(BLOCK)).slice(0, rnd(2, 3));
    let ns; do ns = cs.map(() => rnd(1, 7)); while (new Set(ns).size < ns.length || sumOf(ns) < 5 || sumOf(ns) > 12);
    const bag = cs.map((nm, i) => [nm, ns[i]]);
    return {
      kind: 'tap', chance: true, form: 'try', bag, cols: shuffled(bag.flatMap(([nm, n]) => Array(n).fill(nm))), got: null, done: false,
      tc: 7.9, th: 4.4, topf: 0.6, tcls: 'wait', any: true, right: [],
      tiles: cs.map(nm => ({ html: `<span class="tsw" style="background:${BLOCK[nm]};border-radius:50%"></span>`, label: nm, say: nm })),
      say: CHANCE_TRY_SAY, ans: '',
    };
  }
  const want = pickOne([0, 1, 1, 2, 2, 3, 3, 4]), B = chanceBag(want);
  const q = { kind: 'tap', chance: true, form: kind, ask: B.ask, bag: B.bag, cols: B.cols, k: B.k, N: B.N, right: want, ans: kind === 'words' ? CHANCE_WORDS[want] : CHANCE_LINE[want].label };
  if (kind === 'words') return { ...q, tc: 7.4, th: 3.4, topf: 0.5, wrap: 3, tcls: 'words5', tiles: CHANCE_TILES, say: `Picking a ${B.ask} counter is what?` };
  return { ...q, tc: 7.8, th: 3.4, topf: 0.55, tcls: 'nline', tiles: CHANCE_LINE, say: `Where on the line from 0 to 1 is picking a ${B.ask} counter?` };
}
// the question part of a Chance card (Try it shows the tally so far)
function chanceTop(q) {
  const ask = q.ask && swatch(q.ask, true), bag = chanceBagSvg(q.cols);
  if (q.form === 'words') return `<span class="tpic" style="flex-direction:row;gap:.5em">${bag}<span class="tw" style="text-align:left">Picking<br>${ask} is...</span></span>`;
  if (q.form === 'line') return `<span class="tpic" style="flex-direction:row;gap:.5em">${bag}<span class="tw" style="text-align:left">Picking ${ask}:<br>where on<br>the line?</span></span>`;
  // the bag, beside it the tally with the button under it, then the question
  return `<span class="tpic"><span class="tpic" style="flex-direction:row;gap:.4em">${bag}<span class="tpic"><span class="tally">${tallySvg(q.bag, q.got)}</span>`
    + `<button class="pick20"${q.got ? ' disabled' : ''}>${q.done ? 'Picked 20' : 'Pick 20'}</button></span></span><span class="tw">Which came up most?</span></span>`;
}
// Try it: 20 real picks, one at a time (all at once with reduced motion, or for the tests)
function chancePick(c, instant) {
  const q = c.q; if (q.got) return;
  if (sheetStart === null) sheetStart = Date.now();
  const pool = q.bag.flatMap(([nm, n]) => Array(n).fill(nm)), names = q.bag.map(b => b[0]);
  q.got = names.map(() => 0);
  c.el.querySelector('.pick20').disabled = true;
  instant = instant || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let i = 0;
  const step = () => {
    q.got[names.indexOf(pool[Math.floor(Math.random() * pool.length)])]++;
    c.el.querySelector('.tally').innerHTML = tallySvg(q.bag, q.got);
    if (++i < 20) return instant ? step() : setTimeout(step, 90);
    const mx = Math.max(...q.got);
    q.right = q.got.map((n, j) => n === mx ? j : -1).filter(j => j >= 0);
    q.ans = q.right.map(j => names[j]).join(' or ');
    q.done = true; q.tcls = '';
    c.el.querySelector('.pick20').textContent = 'Picked 20';
    c.el.querySelector('.tiles').classList.remove('wait');
  };
  step();
}
const textSvg = lines =>`<svg viewBox="0 0 120 70"><text x="60" y="${lines.length > 1 ? 30 : 46}" text-anchor="middle" font-size="${lines.length > 1 ? 26 : 30}" font-weight="700" fill="currentColor" font-family="system-ui, sans-serif">${lines[0]}</text>${lines[1] ? `<text x="60" y="60" text-anchor="middle" font-size="26" font-weight="700" fill="currentColor" font-family="system-ui, sans-serif">${lines[1]}</text>` : ''}</svg>`;

const notYear0 = (v, c) => c.yr !== 0; // rows Year 0 has no use for
const ACTS = {
  sums: {
    name: 'Sums', ages: [5, 8], setup: 'keypad', say: 'Work out the answers.', counts: [6, 12, 20],
    pic: `<svg viewBox="0 0 120 84" font-family="system-ui, sans-serif" font-weight="700" fill="currentColor"><text x="78" y="28" text-anchor="end" font-size="26">23</text><text x="78" y="56" text-anchor="end" font-size="26">+ 14</text><line x1="36" y1="64" x2="80" y2="64" stroke="currentColor" stroke-width="3"/></svg>`,
    defaults: age => age === 5
      ? { ops: ['+'], a: 1, b: 1, pa: range(0, 5), pb: range(0, 5), n: 6 }
      : { ops: ['+', '-', '*'], a: 2, b: 1, pa: ALL_DIGITS, pb: ALL_DIGITS, n: 12 },
    make: c => { const q = makeQ(pickOne(usableOps(c)), cfgA(c), cfgB(c)); q.kind = q.op === '/' ? 'div' : 'col'; return q; },
    key: c => kpKey(c),               // no prefix: keeps the records made before activities existed
    label: k => 'Sums · ' + kpLabel(k),
  },
  // Sums set by year (Sam's request): no keypad, the year chooses the numbers.
  // The original Sums above stays as it was, for making your own.
  addsub: {
    name: 'Add and take away', ages: [5, 8], setup: 'opts', say: 'Work out the answers.',
    pic: textSvg(['7 + 5', '12 − 4']),
    options: [
      { key: 'yr', label: 'Year', values: [[0, '0 · things, to 5'], [1, '1 · within 20'], [2, '2 · within 100'], [3, '3 · within 1,000'], [4, '4 · four digits'], [5, '5 · six digits, hundredths']] },
      { key: 'ops', label: 'Signs', multi: true, values: [['+', '+'], ['-', '−']] },
    ],
    defaults: age => age === 5 ? { yr: 1, ops: ['+'], n: 6 } : { yr: 3, ops: ['+', '-'], n: 12 },
    sheetSay: c => c.yr === 0 ? 'How many?' : 'Work out the answers.',
    make: c => addSubQ(pickOne(c.ops), c.yr),
    key: c => `addsub~${c.yr}|${OP_ORDER.filter(o => c.ops.includes(o)).join('')}|${c.n}`,
    label: k => { const [y, o, n] = k.split('|'); return `Add and take away · Year ${y} · ${[...o].map(x => SIGN[x]).join(' ')} · ${n} questions`; },
  },
  muldiv: {
    name: 'Times and divide', ages: [5, 8], setup: 'opts', say: 'Work out the answers.',
    pic: textSvg(['3 × 4', '12 ÷ 3']),
    options: [
      { key: 'yr', label: 'Year', values: [[1, '1 · groups to 20'], [2, '2 · 2s, 5s, 10s'], [3, '3 · 3s, 4s, 8s too'], [4, '4 · all tables, bigger'], [5, '5 · to 12s, 2 digits × 2, remainders'], [6, '6 · any × 2 digits, 5 digits ÷']] },
      { key: 'ops', label: 'Signs', multi: true, values: [['*', '×'], ['/', '÷']] },
    ],
    defaults: age => age === 5 ? { yr: 1, ops: ['*'], n: 6 } : { yr: 3, ops: ['*', '/'], n: 12 },
    make: c => mulDivQ(pickOne(c.ops), c.yr),
    key: c => `muldiv~${c.yr}|${OP_ORDER.filter(o => c.ops.includes(o)).join('')}|${c.n}`,
    label: k => { const [y, o, n] = k.split('|'); return `Times and divide · Year ${y} · ${[...o].map(x => SIGN[x]).join(' ')} · ${n} questions`; },
  },
  missing: {
    name: 'Missing number', ages: [8], setup: 'keypad', say: 'What number is missing?', counts: [6, 12, 20],
    pic: `<svg viewBox="0 0 120 84" font-family="system-ui, sans-serif" font-weight="700" fill="currentColor"><text x="8" y="52" font-size="26">4 +</text><rect x="52" y="30" width="22" height="26" fill="none" stroke="currentColor" stroke-width="3" rx="2"/><text x="80" y="52" font-size="26">= 9</text></svg>`,
    defaults: () => ({ ops: ['+', '-'], a: 2, b: 1, pa: ALL_DIGITS, pb: ALL_DIGITS, n: 12 }),
    // hide one of the two numbers; never one where any number would do (0 × ☐ = 0)
    make: c => {
      let q;
      for (let t = 0; t < 40; t++) {
        q = makeQ(pickOne(usableOps(c)), cfgA(c), cfgB(c));
        const hide = Math.random() < 0.5 ? 'a' : 'b', shown = hide === 'a' ? q.b : q.a;
        if (q.op === '*' && shown === 0) continue;
        if (q.op === '/' && hide === 'b' && q.a === 0) continue;
        return { kind: 'miss', a: q.a, b: q.b, op: q.op, c: q.ans, hide, ans: q[hide] };
      }
      return { kind: 'miss', a: q.a, b: q.b, op: q.op, c: q.ans, hide: 'a', ans: q.a };
    },
    key: c => 'missing~' + kpKey(c),
    label: k => 'Missing number · ' + kpLabel(k),
  },
  howmany: {
    // Year 0 (G1): dice, fingers and scattered things mixed; the Kind and Up to rows are for the years after
    name: 'How many?', ages: [5], pages: [0, 1, 2], setup: 'opts', say: 'How many dots?',
    options: [
      { key: 'yr', label: 'Year', values: [[0, '0 · dice, fingers, things to count'], [1, '1 · ten frames, two dice', 'Years 1 and 2']] },
      { key: 'kinds', label: 'Kind', multi: true, values: [['frame', 'Ten frame'], ['groups', 'Groups']], fits: notYear0 },
      { key: 'max', label: 'Up to', values: [5, 10, 20], fits: notYear0 },
    ],
    pic: frameSvg(7, false),
    defaults: () => ({ kinds: ['frame', 'groups'], max: 10, n: 6 }),
    make: c => {
      if (c.yr === 0) return countQ(pickOne(['dice', 'hand', 'things']));
      // Groups (up to 10 even when "Up to" is 20): two dice patterns in two colours, so she sees the parts in the whole
      if (pickOne(c.kinds || ['frame']) === 'groups') {
        const top = Math.min(c.max, 10); let a, b;
        do { a = rnd(1, 6); b = rnd(1, 6); } while (a + b > top);
        return { kind: 'frame', parts: [a, b], cols: shuffled(Object.keys(BLOCK)).slice(0, 2), ans: a + b };
      }
      const v = rnd(1, c.max); return { kind: 'frame', dots: v, frames: c.max > 10 ? 2 : 1, empty: false, ans: v };
    },
    sheetSay: c => c.yr === 0 ? 'How many?' : 'How many dots?', // not everything is dots
    // ten frames only keeps the key it had before Groups
    key: c => { if (c.yr === 0) return `howmany~y0|${c.n}`; const k = ['frame', 'groups'].filter(x => (c.kinds || ['frame']).includes(x)); return `howmany~${c.max}|${c.n}${k.join() === 'frame' ? '' : '|' + k.join()}`; },
    label: k => { const [m, n, kinds] = k.split('|'); if (m === 'y0') return `How many? · Year 0 · ${n} questions`; return `How many? · ${kinds ? kinds.split(',').map(x => x === 'frame' ? 'ten frame' : 'groups').join(', ') + ' · ' : ''}up to ${m} · ${n} questions`; },
  },
  bonds: {
    // Up to 100 (E1b): complements to 100 for Year 3, so it is on the Year 1 to 3 pages. Year 0 (G1): within 5, half as dice dots, half as numbers
    name: 'Number bonds', ages: [5, 8], pages: [0, 1, 2, 3], setup: 'opts', say: 'What number goes in the empty circle?',
    options: [
      { key: 'yr', label: 'Year', values: [[0, '0 · dots and numbers, to 5'], [1, '1 · to 10, 20 or 100', 'Years 1 to 3']] },
      { key: 'max', label: 'Up to', values: [5, 10, 20, 100], fits: notYear0 },
    ],
    pic: bondSvg({ w: 5, p: 2, q2: 3, hide: 'q2' }),
    defaults: g => g === 5 ? { max: 10, n: 6 } : { max: 100, n: 12 },
    // a whole split into two parts; one of the three circles is empty (the whole a third of the time)
    make: c => {
      if (c.yr === 0) { // no part of 0: an empty circle is the one to fill in
        const w = rnd(2, 5), p = rnd(1, w - 1), q2 = w - p, hide = pickOne(['w', 'p', 'q2']);
        return { kind: 'bond', pips: Math.random() < 0.5, w, p, q2, hide, ans: { w, p, q2 }[hide] };
      }
      if (c.max === 100) return bond100Q();
      // a part of 0 only now and then (plain random gave it on half the cards)
      const w = rnd(2, c.max), p = Math.random() < 0.1 ? pickOne([0, w]) : rnd(1, w - 1), q2 = w - p;
      const hide = pickOne(['w', 'p', 'q2']);
      return { kind: 'bond', w, p, q2, hide, ans: { w, p, q2 }[hide] };
    },
    // Up to 100: the tens cards (30 and 70) come first on the sheet, then any number (34 and 66)
    order: qs => [...qs.filter(q => q.tens), ...qs.filter(q => !q.tens)],
    key: c => `bonds~${c.yr === 0 ? 'y0' : c.max}|${c.n}`,
    label: k => { const [m, n] = k.split('|'); return `Number bonds · ${m === 'y0' ? 'Year 0' : 'up to ' + m} · ${n} questions`; },
  },
  teens: {
    name: 'Teen numbers', ages: [5], setup: 'none', say: 'Ten, and some more. How many dots?',
    pic: `<svg viewBox="-2 -2 112 92"><g transform="scale(2.1)">${frameInner(10, false)}</g><g transform="translate(0 46) scale(2.1)">${frameInner(4, false)}</g></svg>`,
    defaults: () => ({ n: 6 }),
    make: () => { const k = rnd(1, 9); return { kind: 'frame', dots: 10 + k, frames: 2, empty: false, ans: 10 + k }; },
    key: c => `teens~${c.n}`,
    label: k => `Teen numbers · ${k} questions`,
  },
  make10: {
    name: 'Make 10', ages: [5], setup: 'none', say: 'How many more dots to make ten?',
    pic: frameSvg(6, true),
    defaults: () => ({ n: 6 }),
    make: () => { const k = rnd(1, 9); return { kind: 'frame', dots: k, frames: 1, empty: true, ans: 10 - k }; },
    key: c => `make10~${c.n}`,
    label: k => `Make 10 · ${k} questions`,
  },
  arrays: {
    name: 'Arrays', ages: [8], setup: 'grid', say: 'How many dots?',
    pic: arraySvg(3, 5),
    defaults: () => ({ a: 1, b: 1, pa: [2, 3, 4, 5], pb: range(2, 9), n: 12 }),
    // rows × columns of dots; 0 rows or columns is skipped
    make: c => {
      const r = pickOne(c.pa.filter(x => x > 0)), k = pickOne(c.pb.filter(x => x > 0));
      return { kind: 'array', r, c: k, ans: r * k };
    },
    blocked: c => !c.pa.some(x => x > 0) || !c.pb.some(x => x > 0) ? 'Choose at least one number other than 0 for rows and for columns.' : '',
    key: c => `arrays~${[...c.pa].sort().join('')}|${[...c.pb].sort().join('')}|${c.n}`,
    label: k => { const [r, c, n] = k.split('|'); const L = s => digitsLabel([...s].map(Number)); return `Arrays · ${L(r)} rows · ${L(c)} columns · ${n} questions`; },
  },
  pv: {
    name: 'Place value', ages: [8], setup: 'opts', say: 'What number is it?',
    pic: pvSvg(1, 3, 4),
    options: [
      { key: 'kinds', label: 'Kind', multi: true, values: [['blocks', 'Blocks'], ['expanded', '300 + 40 + 7'], ['more', '10 more, 10 less']], fits: (k, c) => k !== 'blocks' || c.max <= 9999, note: c => c.max > 9999 ? 'Blocks only go up to 9,999.' : '' },
      { key: 'max', label: 'Up to', values: [99, 999, [9999, '9,999'], [999999, '999,999']] },
    ],
    // Up to 999,999 (Year 5) has no blocks (too many to draw): expanded form and more / less only
    blocked: c => c.max > 9999 && c.kinds.every(k => k === 'blocks') ? 'Blocks only go up to 9,999. Choose another kind too.' : '',
    defaults: () => ({ kinds: ['blocks', 'expanded', 'more'], max: 999, n: 12 }),
    make: c => {
      const kinds = c.max > 9999 ? c.kinds.filter(k => k !== 'blocks') : c.kinds, kind = pickOne(kinds.length ? kinds : ['expanded']);
      if (kind === 'more') {
        const amt = pickOne(c.max > 9999 ? [1000, 10000, 100000] : c.max > 999 ? [1, 10, 100, 1000] : c.max > 99 ? [1, 10, 100] : [1, 10]), more = Math.random() < 0.5;
        const v = more ? rnd(0, c.max - amt) : rnd(amt, c.max);
        return { kind: 'expr', text: `${amt} ${more ? 'more' : 'less'} than ${v}`, ans: more ? v + amt : v - amt };
      }
      if (c.max > 9999) { // six digits: 400000 + 20000 + 3000 + 500 + 7, zero parts left out, sometimes shuffled
        const v = rnd(100000, 999999);
        let parts = String(v).split('').map((d, i) => +d * 10 ** (5 - i)).filter(x => x > 0);
        if (Math.random() < 0.35) parts = parts.sort(() => Math.random() - 0.5);
        return { kind: 'expr', text: parts.join(' + '), ans: v };
      }
      const v = rnd(c.max > 999 ? 1000 : c.max > 99 ? 100 : 10, c.max), k = Math.floor(v / 1000), h = Math.floor(v / 100) % 10, t = Math.floor(v / 10) % 10, o = v % 10;
      if (kind === 'blocks') return { kind: 'pv', k, h, t, o, ans: v }; // k: thousands, drawn as big cubes
      // expanded form, zero parts left out, sometimes shuffled so she can't just copy the digits
      let parts = [k * 1000, h * 100, t * 10, o].filter(x => x > 0);
      if (parts.length > 1 && Math.random() < 0.35) parts = parts.sort(() => Math.random() - 0.5);
      return { kind: 'expr', text: parts.join(' + '), ans: v };
    },
    key: c => `pv~${['blocks', 'expanded', 'more'].filter(k => c.kinds.includes(k)).join(',')}|${c.max}|${c.n}`,
    label: k => { const [kinds, m, n] = k.split('|'); return `Place value · ${kinds.split(',').join(', ')} · up to ${m} · ${n} questions`; },
  },
  nline: {
    // Year 0 (G1b): the one missing number; the rest have no years of their own, so they share a button
    name: 'Number lines', ages: [8], pages: [0, 3, 4, 5, 6], setup: 'opts', say: 'What number is the arrow pointing to?',
    sheetSay: c => c.yr === 0 ? 'What number is missing?' : 'What number is the arrow pointing to?',
    pic: nlineSvg({ start: 0, step: 10, k: 6 }),
    options: [
      { key: 'yr', label: 'Year', values: [[0, '0 · one missing, to 20'], [3, '3 · counting in 2s to 1000s', 'Years 3 to 6']] },
      { key: 'steps', label: 'Counting in', multi: true, values: [[1, '1s'], [2, '2s'], [5, '5s'], [10, '10s'], [25, '25s'], [50, '50s'], [100, '100s'], [1000, '1000s']], fits: notYear0 },
    ],
    defaults: g => ({ steps: [2, 5, 10], n: g === 5 ? 6 : 12 }),
    // 10 steps, only the two ends labelled, an arrow at one of the ticks in between; never past 10,000
    make: c => {
      if (c.yr === 0) return line0Q();
      const step = pickOne(c.steps), start = rnd(0, Math.min(9, Math.floor(1000 / step) - 1)) * step * 10, k = rnd(1, 9);
      return { kind: 'nline', start, step, k, ans: start + k * step };
    },
    key: c => c.yr === 0 ? `nline~y0|${c.n}` : `nline~${[...c.steps].sort((x, y) => x - y).join(',')}|${c.n}`,
    label: k => { const [s, n] = k.split('|'); if (s === 'y0') return `Number lines · Year 0 · ${n} questions`; return `Number lines · in ${s.split(',').map(x => x + 's').join(', ')} · ${n} questions`; },
  },
  area: {
    name: 'Area', ages: [8], setup: 'opts', say: 'Work out the area or the perimeter.',
    pic: areaSvg({ w: 5, h: 3, mode: 'squares' }),
    options: [
      { key: 'kinds', label: 'Kind', multi: true, values: [['squares', 'Count squares'], ['area', 'Area'], ['perim', 'Perimeter'], ['side', 'Missing side'], ['odd', 'Odd shapes'], ['cubes', 'Cubes'], ['lperim', 'L-shapes (Year 5)'], ['same', 'Same area (Year 5)'], ['layers', 'Cube layers (Year 5)'], ['tri', 'Triangle (Year 6)'], ['vol', 'Volume (Year 6)']] },
      { key: 'max', label: 'Sides up to', values: [5, 10, 12] },
    ],
    // no Year row: a player in Year 6 up starts on the Year 5 and 6 kinds (F2a), as in Fractions
    defaults: () => ({ kinds: year >= 6 ? ['lperim', 'tri', 'vol'] : ['area', 'perim', 'side', 'odd', 'cubes'], max: 12, n: 12 }),
    // the caption says what to find; counting squares keeps sides to 10 ("Sides up to" leaves the Year 4 to 6 kinds alone)
    make: c => {
      const mode = pickOne(c.kinds), top = mode === 'squares' ? Math.min(c.max, 10) : c.max;
      if (mode === 'odd') return oddQ();
      if (mode === 'cubes') return cubesQ();
      if (mode === 'layers') return layersQ();
      if (mode === 'lperim') return lshapeQ();
      if (mode === 'same') return sameQ();
      if (mode === 'tri') return triQ();
      if (mode === 'vol') return volQ();
      const w = rnd(2, top), h = rnd(2, top);
      if (mode === 'side') { const hide = pickOne(['w', 'h']); return { kind: 'area', mode, w, h, hide, cap: `Area ${w * h}`, ans: hide === 'w' ? w : h }; }
      if (mode === 'perim') return { kind: 'area', mode, w, h, cap: 'Perimeter?', ans: 2 * (w + h) };
      return { kind: 'area', mode, w, h, cap: mode === 'squares' ? 'How many squares?' : 'Area?', ans: w * h };
    },
    key: c => `area~${['squares', 'area', 'perim', 'side', 'odd', 'cubes', 'lperim', 'same', 'layers', 'tri', 'vol'].filter(k => c.kinds.includes(k)).join(',')}|${c.max}|${c.n}`,
    label: k => {
      const [kinds, m, n] = k.split('|'), nm = { squares: 'count squares', area: 'area', perim: 'perimeter', side: 'missing side', odd: 'odd shapes', cubes: 'cubes', lperim: 'L-shapes', same: 'same area', layers: 'cube layers', tri: 'triangle', vol: 'volume' };
      return `Area · ${kinds.split(',').map(x => nm[x]).join(', ')} · sides up to ${m} · ${n} questions`;
    },
  },
  tbond: {
    name: 'Times bonds', ages: [8], setup: 'opts', say: 'What number goes in the empty circle?',
    pic: bondSvg({ w: 24, p: 4, q2: 6, hide: 'q2' }),
    options: [
      { key: 'tables', label: 'Times tables', multi: true, values: range(2, 12) },
      { key: 'upto', label: 'Up to', values: [[10, '× 10'], [12, '× 12']] },
      { key: 'kinds', label: 'Kind', multi: true, values: [['bonds', 'Times bonds'], ['sq', 'Squares and cubes (Year 6)']] },
    ],
    defaults: () => ({ tables: range(2, 12), upto: 12, kinds: ['bonds'], n: 12 }),
    // the product on top, the two factors below; one is empty. A missing
    // factor is a division (24 is 4 times what?).
    make: c => {
      const kinds = c.kinds || ['bonds'];
      if (kinds.includes('sq') && (!kinds.includes('bonds') || Math.random() < 0.5)) return sqQ();
      let p = pickOne(c.tables), q2 = rnd(2, c.upto);
      if (Math.random() < 0.5) [p, q2] = [q2, p];
      const w = p * q2, hide = pickOne(['w', 'p', 'q2']);
      return { kind: 'bond', times: true, w, p, q2, hide, ans: { w, p, q2 }[hide] };
    },
    // Times bonds alone keeps the old key; with Squares and cubes the kinds go on the end
    key: c => { const ks = ['bonds', 'sq'].filter(k => (c.kinds || ['bonds']).includes(k)).join(','); return `tbond~${[...c.tables].sort((x, y) => x - y).join(',')}|${c.upto}|${c.n}${ks === 'bonds' ? '' : '|' + ks}`; },
    label: k => {
      const [t, u, n, ks = 'bonds'] = k.split('|');
      return ['Times bonds', ...(ks.includes('bonds') ? [digitsLabelNums(t.split(',').map(Number)), `up to × ${u}`] : []), ...(ks.includes('sq') ? ['squares and cubes'] : []), `${n} questions`].join(' · ');
    },
  },
  frac: {
    name: 'Fractions', ages: [8], setup: 'opts', say: 'What fraction is it?',
    pic: fracSvg({ shape: 'circle', n: 3, d: 4, shaded: [0, 1, 2] }),
    options: [
      { key: 'kinds', label: 'Kind', multi: true, values: [['shapes', 'Shaded shapes'], ['line', 'Number line'], ['past', 'Past 1'], ['add1', 'Add within 1 (Year 3)'], ['add', 'Add and take away'], ['diff', 'Add different (Year 5)'], ['simp', 'Simplest form (Year 6)'], ['mixed', 'Mixed numbers (Year 6)']] },
      { key: 'parts', label: 'Parts', multi: true, values: [2, 3, 4, 5, 6, 8, 10, 12] },
    ],
    // no Year row: a player in Year 3 (or below) starts on Add within 1 instead of Past 1 and Add (E1c), Year 6 up on the Year 5 and 6 kinds (F1d)
    defaults: () => ({ kinds: year >= 6 ? ['diff', 'simp', 'mixed'] : year <= 3 ? ['shapes', 'line', 'add1'] : ['shapes', 'line', 'past', 'add'], parts: [2, 3, 4, 6, 8], n: 12 }),
    make: fracQ,
    key: c => `frac~${['shapes', 'line', 'past', 'add1', 'add', 'diff', 'simp', 'mixed'].filter(k => c.kinds.includes(k)).join(',')}|${[...c.parts].sort((x, y) => x - y).join(',')}|${c.n}`,
    label: k => { const [kinds, p, n] = k.split('|'); return `Fractions · ${kinds.split(',').map(x => ({ past: 'past 1', add1: '+ − within 1', add: '+ −', diff: 'add different', simp: 'simplest form', mixed: 'mixed numbers' })[x] || x).join(', ')} · ${p.split(',').join(', ')} parts · ${n} questions`; },
  },
  fof: {
    name: 'Fractions of a number', ages: [8], setup: 'opts', say: 'Work out the missing number.',
    pic: fofSvg({ d: 4, part: true, whole: 28, k: 7 }),
    options: [
      { key: 'yr', label: 'Year', values: [[3, '3 · 1/3 of 15'], [4, '4 · 1/3 of 300'],[5, '5 · 2/3 of 24, percent'], [6, '6 · 2/3 of 240, 1% to 75%']] },
      { key: 'kinds', label: 'Kind', multi: true, values: [['part', 'Find the part'], ['whole', 'Find the whole'], ['pct', 'Percent (Year 5 up)']], fits: (k, c) => k !== 'pct' || c.yr >= 5 },
    ],
    defaults: () => ({ yr: 4, kinds: ['part', 'whole', 'pct'], n: 12 }),
    make: c => fofQ(c.yr, c.kinds),
    // Percent is Years 5 and 6 only, so Years 3 and 4 leave it out of the record key
    key: c => `fof~${c.yr}|${FOF_KINDS.filter(k => c.kinds.includes(k) && (k !== 'pct' || c.yr >= 5)).join(',') || 'part,whole'}|${c.n}`,
    label: k => { const [y, kinds, n] = k.split('|'); return `Fractions of a number · Year ${y} · ${kinds.replace('pct', 'percent').split(',').join(', ')} · ${n} questions`; },
  },
  // Clocks and Money go up through the years (NZ curriculum, sums/CURRICULUM.md)
  splat: { // a blot hides some of the dots: total on top, how many are hiding?
    // ages stays [5]: with a Year row the pages come from the years (Year 3 since E1b)
    name: 'Splat', ages: [5], setup: 'opts', say: 'How many are hiding?',
    pic: `<svg viewBox="0 0 120 84"><rect x="12" y="22" width="96" height="40" fill="none" stroke="${INK}" stroke-width="3"/>${[1, 2, 3, 4].map(i => `<line x1="${12 + i * 19.2}" y1="22" x2="${12 + i * 19.2}" y2="62" stroke="${INK}" stroke-width="1.5"/>`).join('')}<line x1="12" y1="42" x2="108" y2="42" stroke="${INK}" stroke-width="1.5"/>${[0, 1, 2].map(i => `<circle cx="${21.6 + i * 19.2}" cy="32" r="6.5" fill="${INK}"/>`).join('')}<path d="M62 52H98" stroke="${SHADE}" stroke-width="19" stroke-linecap="round"/><circle cx="80" cy="45" r="4" fill="${SHADE}"/></svg>`,
    options: [{ key: 'yr', label: 'Year', values: [[0, '0 · totals to 5'], [1, '1 · totals 6 to 20'], [2, '2 · to 30, two or three blots'], [3, '3 · 100 altogether']] }],
    defaults: g => ({ yr: g === 5 ? 1 : 3, n: 6 }),
    make: c => splatQ(c.yr),
    key: c => `splat~${c.yr}|${c.n}`,
    label: k => { const [y, n] = k.split('|'); return `Splat · Year ${y} · ${n} questions`; },
  },
  clock: {
    name: 'Clocks', ages: [5, 8], setup: 'opts', say: 'What time is it?',
    pic: clockSvg({ h: 10, m: 10 }),
    options: [
      { key: 'yr', label: 'Year', values: [[1, "1 · o'clock"], [2, '2 · quarter past, half past'], [3, '3 · 5 minutes'], [4, '4 · any minute'], [5, '5 · 24-hour, how long'], [6, '6 · across the hour, timetables']] },
      { key: 'kinds', label: 'Kind', multi: true, values: [['face', 'Clock'], ['words', 'Words (Year 2 up)'], ['match', 'Match (Years 1–3)'], ['ampm', 'a.m. or p.m. (Year 3)'], ['long', 'How long? (Year 5 up)'], ['table', 'Timetable (Year 6)']], fits: (k, c) => clockKindIn(k, c.yr) && (k !== 'words' || c.yr > 1) },
    ],
    defaults: age => age === 5 ? { yr: 1, kinds: ['face', 'match'], n: 6 } : { yr: 3, kinds: ['face', 'words', 'ampm', 'long', 'table'], n: 12 },
    // Year 1: on the hour, write the hour before "o'clock", or Match (tap the
    // digital clock). Then "h : mm": Year 2 o'clock, quarter past and half past
    // ("quarter to" is Year 3), 5 minutes (minute ticks on), any minute. Words
    // from Year 2; Match in Years 1 to 3, a.m. or p.m. in Year 3. Year 5: face and words in 24-hour time, and How long? ("__ h __ min").
    make: c => {
      if (c.yr === 6) { const own = ['long', 'table'].filter(k => c.kinds.includes(k)); return pickOne(own.length ? own : ['long', 'table']) === 'long' ? clockAcrossQ() : timetableQ(); }
      const yr = c.yr, h = rnd(1, 12), kinds = c.kinds.filter(k => (k !== 'words' || yr > 1) && clockKindIn(k, yr)), k = pickOne(kinds.length ? kinds : ['face']);
      if (k === 'match') return clockMatchQ(yr);
      if (k === 'ampm') return ampmQ();
      if (k === 'long') return clockLongQ();
      if (yr >= 5) return clock24Q(k === 'words');
      const m = yr === 1 ? 0 : yr === 2 ? pickOne([0, 15, 30, 30]) : yr === 3 ? rnd(0, 11) * 5 : rnd(0, 59);
      const words = k === 'words' ? timeWords(h, m) : null;
      if (yr === 1) return { kind: 'clock', h, m, ans: h };
      return { kind: 'clock', h, m, words, ticks: yr >= 3, two: true, parts: [h, m], ans: `${h}:${String(m).padStart(2, '0')}` };
    },
    // a kind that doesn't change that year is left out of the record key
    key: c => `clock~${c.yr}|${['face', 'words', 'match', 'ampm', 'long', 'table'].filter(k => c.kinds.includes(k) && clockKindIn(k, c.yr)).join(',') || (c.yr === 6 ? 'long,table' : 'face')}|${c.n}`,
    label: k => { const [y, kinds, n] = k.split('|'); return `Clocks · Year ${y} · ${kinds.replace('face', 'clock').replace('ampm', 'a.m. or p.m.').replace('long', 'how long?').replace('table', 'timetable').split(',').join(', ')} · ${n} questions`; },
  },
  money: {
    name: 'Money', ages: [5, 8], setup: 'opts', say: 'How much money?',
    pic: moneySvg([200, 100, 50, 20]),
    options: [
      { key: 'yr', label: 'Year', values: [[1, '1 · dollars to $10'], [2, '2 · coins or notes'], [3, '3 · dollars and cents'], [4, '4 · bigger amounts, buying several'], [5, '5 · $3.45, with a point'], [6, '6 · sale prices, 25% off']] },
      { key: 'kinds', label: 'Kind', multi: true, values: [['count', 'How much?'], ['change', 'Change'], ['coin', 'Which coin? (Year 1)'], ['make', 'Make it (Years 2 to 4)'], ['sale', 'Sale (Year 6)']], fits: (k, c) => c.yr === 6 ? k === 'sale' : k === 'make' ? MAKE_YRS.includes(c.yr) : k === 'coin' ? c.yr === 1 : k !== 'sale' },
    ],
    defaults: age => age === 5 ? { yr: 1, kinds: ['count', 'coin', 'make'], n: 6 } : { yr: 3, kinds: ['count', 'change', 'make', 'sale'], n: 12 },
    sheet: c => c.yr === 6 ? saleSheet(c.n) : null, // Year 6 is Sale only, in pairs
    make: c => {
      if (c.yr === 6) return pickOne(salePair(pickOne(SALE_PCTS)));
      // Make it is Years 2 to 4 (a tap card with a tray) and Which coin? Year 1 only (a tap card); elsewhere they are left out
      const kinds = c.kinds.filter(k => k !== 'sale' && (k !== 'make' || MAKE_YRS.includes(c.yr)) && (k !== 'coin' || c.yr === 1)), k = pickOne(kinds.length ? kinds : ['count']);
      if (k === 'make') return c.yr === 2 ? makeIt2Q() : c.yr === 3 ? makeIt3Q() : makeItQ();
      if (k === 'coin') return coinQ();
      if (k === 'change') { const q = moneyChange(c.yr); return moneyQ({ ...q, change: true }, q.total ? q.price : q.pay - q.price); }
      const q = moneyCount(c.yr);
      return moneyQ(q, sumOf(q.items));
    },
    // Make it only changes Years 2 to 4 and Which coin? only Year 1, so the other years leave them out of the record key; Year 6 is always Sale
    key: c => `money~${c.yr}|${c.yr === 6 ? 'sale' : ['count', 'change', 'coin', 'make'].filter(k => c.kinds.includes(k) && (k !== 'make' || MAKE_YRS.includes(c.yr)) && (k !== 'coin' || c.yr === 1)).join(',') || 'count'}|${c.n}`,
    label: k => { const [y, kinds, n] = k.split('|'); return `Money · Year ${y} · ${kinds.replace('count', 'how much').replace('coin', 'which coin').replace('make', 'make it').split(',').join(', ')} · ${n} questions`; },
  },
  seq: {
    name: 'Number patterns', ages: [5, 8], setup: 'opts', say: 'What number is missing?',
    pic: textSvg(['2, 4, 6, ?']),
    options: [{ key: 'yr', label: 'Year', values: [[0, '0 · before and after, to 10'], [1, '1 · 1s, 2s, 10s'], [2, '2 · 3s, 5s, to 120'], [3, '3 · 4s, 8s, 100s, growing'], [4, '4 · 7s, 25s, 1000s, doubling'], [5, '5 · 12s, 100,000s, decimals, below 0'], [6, '6 · below 0, up and down']] }],
    defaults: age => ({ yr: age === 5 ? 1 : 3, n: age === 5 ? 6 : 12 }),
    make: c => seqQ(c.yr),
    key: c => `seq~${c.yr}|${c.n}`,
    label: k => { const [y, n] = k.split('|'); return `Number patterns · Year ${y} · ${n} questions`; },
  },
  pat: { // a tap card: the row of shapes with a gap, the three parts as tiles
    name: 'Picture patterns', ages: [5], setup: 'opts', say: 'What is missing? Tap it.',
    pic: `<svg viewBox="0 0 120 84">${mapThing('circle', 'red', 2, 30, 22) + mapThing('square', 'blue', 26, 30, 22) + mapThing('triangle', 'yellow', 50, 30, 22) + mapThing('circle', 'red', 74, 30, 22)}<rect x="99" y="31.5" width="19" height="19" rx="2" fill="none" stroke="${INK}" stroke-width="1.6" stroke-dasharray="3.5 2.5"/></svg>`,
    options: [{ key: 'yr', label: 'Year', values: [[0, '0 · two taking turns'], [1, '1 · repeats of three'], [2, '2 · which part repeats, the 10th one']] }],
    defaults: () => ({ yr: 1, n: 6 }),
    make: c => c.yr === 0 ? pat0Q() : c.yr === 2 ? pat2Q() : patQ(),
    key: c => `pat~${c.yr}|${c.n}`,
    label: k => { const [y, n] = k.split('|'); return `Picture patterns · Year ${y} · ${n} questions`; },
  },
  dbl: {
    name: 'Doubles and halves', ages: [5, 8], setup: 'opts', say: 'Double it, or halve it.',
    pic: halvesSvg(4, true),
    options: [
      { key: 'yr', label: 'Year', values: [[1, '1 · to 10, with dots'], [2, '2 · to 20'], [3, '3 · two digits'], [4, '4 · three digits']] },
      { key: 'kinds', label: 'Kind', multi: true, values: [['double', 'Double'], ['half', 'Half']] },
    ],
    defaults: age => ({ yr: age === 5 ? 1 : 3, kinds: ['double', 'half'], n: age === 5 ? 6 : 12 }),
    make: c => dblQ(c.yr, c.kinds),
    key: c => `dbl~${c.yr}|${['double', 'half'].filter(k => c.kinds.includes(k)).join(',')}|${c.n}`,
    label: k => { const [y, kinds, n] = k.split('|'); return `Doubles and halves · Year ${y} · ${kinds.replace('double', 'doubles').replace('half', 'halves').split(',').join(', ')} · ${n} questions`; },
  },
  parts: { // halves and quarters: tap the shape cut fairly, or write half / a quarter of a number of dots
    name: 'Halves and quarters', ages: [5], setup: 'opts', say: 'Halves and quarters.',
    pic: `<svg viewBox="0 0 120 84"><circle cx="34" cy="42" r="28" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M34 14A28 28 0 0 1 34 70Z" fill="${BLOCK.blue}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><rect x="72" y="14" width="42" height="56" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M72 42H114M93 14V70" stroke="${INK}" stroke-width="3"/><rect x="72" y="14" width="21" height="28" fill="${BLOCK.yellow}" stroke="${INK}" stroke-width="3"/></svg>`,
    options: [
      { key: 'yr', label: 'Year', values: [[1, '1 · half and quarter'], [2, '2 · thirds, the same, the whole']] },
      { key: 'kinds', label: 'Kind', multi: true, values: [['tap', 'Which one?'], ['write', 'Half of a number']] },
    ],
    defaults: () => ({ yr: 1, kinds: ['tap', 'write'], n: 6 }),
    make: c => pickOne(c.kinds) === 'tap' ? partsQ(c.yr) : shareQ(c.yr),
    key: c => `parts~${c.yr}|${['tap', 'write'].filter(k => c.kinds.includes(k)).join(',')}|${c.n}`,
    label: k => { const [y, kinds, n] = k.split('|'); return `Halves and quarters · Year ${y} · ${kinds.replace('tap', 'which one').replace('write', 'half of a number').split(',').join(', ')} · ${n} questions`; },
  },
  story: {
    name: 'Story sums', ages: [5, 8], setup: 'opts', say: 'Listen to the story, then write the answer.', counts: [4, 6],
    pic: `<svg viewBox="0 0 120 84" fill="currentColor">${[[20, 30], [52, 30], [84, 30], [36, 60], [68, 60]].map(([x, y]) => `<path d="M${x} ${y}q9 -9 18 0q-9 9 -18 0z M${x + 18} ${y}l8 -6v12z"/><circle cx="${x + 5}" cy="${y - 1.5}" r="1.4" fill="white"/>`).join('')}</svg>`,
    options: [
      { key: 'yr', label: 'Year', values: [[1, '1 · within 20'], [2, '2 · within 100, two steps'], [3, '3 · within 1,000'], [4, '4 · within 10,000'], [6, '6 · remainders: round up or down']] },
      { key: 'kinds', label: 'Kind', multi: true, values: [['addsub', '+ and −'], ['muldiv', '× and ÷']] },
    ],
    defaults: age => ({ yr: age === 5 ? 1 : 3, kinds: ['addsub', 'muldiv'], n: 6 }),
    make: c => storyQ(c.yr, c.kinds),
    key: c => `story~${c.yr}|${['addsub', 'muldiv'].filter(k => c.kinds.includes(k)).join(',')}|${c.n}`,
    label: k => { const [y, kinds, n] = k.split('|'); return `Story sums · Year ${y} · ${kinds.replace('addsub', '+ −').replace('muldiv', '× ÷').split(',').join(', ')} · ${n} questions`; },
  },
  graph: {
    name: 'Graphs', ages: [5, 8], setup: 'opts', say: 'Look at the graph and answer the question.',
    pic: graphSvg({ type: 'bar', step: 2, cats: [{ nm: 'red', n: 8 }, { nm: 'blue', n: 4 }, { nm: 'green', n: 10 }, { nm: 'yellow', n: 6 }] }),
    options: [{ key: 'yr', label: 'Year', values: [[1, '1 · picture graphs'], [2, '2 · tally charts, dot plots'], [3, '3 · bar graphs'], [4, '4 · dot plots'], [5, '5 · grouped bars, tables'], [6, '6 · line graphs, mean and range']] },
      { key: 'kinds', label: 'Kind', multi: true, values: [['graph', 'Graphs'], ['mean', 'Mean and range (Year 6)']], fits: (k, c) => c.yr === 6 }],
    defaults: age => ({ yr: age === 5 ? 1 : 3, kinds: ['graph', 'mean'], n: age === 5 ? 6 : 12 }),
    make: c => graphQ(c.yr, c.kinds),
    // the Kind row only changes Year 6, so only Year 6 has it in its record key
    key: c => `graph~${c.yr}|${c.yr === 6 ? (['graph', 'mean'].filter(k => (c.kinds || []).includes(k)).join(',') || 'graph,mean') + '|' : ''}${c.n}`,
    label: k => { const p = k.split('|'), n = p.pop(); return `Graphs · Year ${p[0]}${p[1] ? ' · ' + p[1].replace('graph', 'line graphs').replace('mean', 'mean and range').split(',').join(', ') : ''} · ${n} questions`; },
  },
  shape: {
    name: 'Shapes', ages: [5, 8], setup: 'opts', say: 'Count them and write how many.',
    sheetSay: c => c.yr === 0 ? 'Listen for the shape, then tap it.' : 'Count them and write how many.',
    pic: `<svg viewBox="0 0 120 84"><polygon points="8,74 52,74 30,30" fill="${BLOCK.yellow}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><rect x="62" y="34" width="40" height="40" fill="${BLOCK.blue}" stroke="${INK}" stroke-width="3"/></svg>`,
    options: [
      { key: 'yr', label: 'Year', values: [[0, '0 · names'], [1, '1 · triangles, squares, names'], [2, '2 · up to 6 sides, 3D, names'], [3, '3 · up to 10 sides, symmetry, names'], [4, '4 · up to 12 sides, right angles'], [5, '5 · parallel, prisms, nets'], [6, '6 · four-sided shapes, turns, angles']] },
      { key: 'kinds', label: 'Kind', multi: true, values: [['flat', 'Flat'], ['solid', '3D (Year 2 up)'], ['name', 'Name (Years 1–3, 6)'], ['moves', 'Moves (Year 4)'], ['nets', 'Nets (Year 5)']], fits: (k, c) => shapeKindIn(k, c.yr) },
    ],
    defaults: age => ({ yr: age === 5 ? 1 : 3, kinds: age === 5 ? ['flat', 'solid', 'name'] : ['flat', 'solid', 'name', 'moves', 'nets'], n: age === 5 ? 6 : 12 }),
    make: c => shapeQ(c.yr, c.kinds),
    // Moves only changes Year 4, Name only Years 1–3 and Nets only Year 5, so the other years leave them out of the record key
    key: c => c.yr === 0 ? `shape~0|name|${c.n}` : c.yr === 6 ? `shape~6|${['flat', 'name'].filter(k => c.kinds.includes(k)).join(',') || 'flat,name'}|${c.n}` : `shape~${c.yr}|${['flat', 'solid', 'name', 'moves', 'nets'].filter(k => c.kinds.includes(k) && (k !== 'moves' || c.yr === 4) && (k !== 'name' || c.yr <= 3) && (k !== 'nets' || c.yr === 5)).join(',') || 'flat'}|${c.n}`,
    label: k => { const [y, kinds, n] = k.split('|'); return `Shapes · Year ${y} · ${kinds.replace('solid', '3D').split(',').join(', ')} · ${n} questions`; },
  },
  ruler: {
    name: 'Rulers', ages: [5, 8], setup: 'opts', say: 'How long is the pencil?',
    sheetSay: c => c.yr === 0 ? 'Which one? Tap its colour.' : 'How long is the pencil?',
    pic: rulerSvg({ yr: 2, s: 0, e: 9, col: 'red' }),
    options: [
      { key: 'yr', label: 'Year', values: [[0, '0 · which is longer'], [1, '1 · blocks'], [2, '2 · cm, grams, mL'], [3, '3 · cm not from 0, kg, L'], [4, '4 · millimetres, kg and g, °C']] },
      { key: 'kinds', label: 'Kind', multi: true, values: [['pencil', 'Pencil'], ['longer', 'Which is longer? (Years 0 and 1)'], ['scales', 'Scales (Years 2–4)'], ['jug', 'Jug (Years 2–3)'], ['thermo', 'Thermometer (Year 4)']], fits: (k, c) => (RULER_KINDS[c.yr] || []).includes(k) },
    ],
    defaults: age => ({ yr: age === 5 ? 1 : 3, kinds: age === 5 ? ['pencil', 'longer', 'scales', 'jug'] : ['pencil', 'scales', 'jug', 'thermo'], n: age === 5 ? 6 : 12 }),
    make: c => rulerQ(c.yr, c.kinds),
    // the Kind only changes the years that have it; Pencil alone keeps the old record key (Years 1 to 3)
    key: c => {
      if (c.yr === 4) return `ruler~4|${RULER_KINDS[4].filter(k => c.kinds.includes(k)).join(',')}|${c.n}`;
      if (c.yr === 2 || c.yr === 3) { const k2 = RULER_KINDS[c.yr].filter(k => c.kinds.includes(k)); return k2.length && k2.join() !== 'pencil' ? `ruler~${c.yr}|${k2.join(',')}|${c.n}` : `ruler~${c.yr}|${c.n}`; }
      const k1 = c.yr === 1 ? ['pencil', 'longer'].filter(k => c.kinds.includes(k)) : ['pencil'];
      return k1.join() === 'pencil' || !k1.length ? `ruler~${c.yr}|${c.n}` : `ruler~1|${k1.join(',')}|${c.n}`;
    },
    label: k => {
      const p = k.split('|'), [y, n] = [p[0], p[p.length - 1]];
      return `Rulers · Year ${y}${p.length === 3 ? ' · ' + p[1].replace('thermo', 'thermometer').replace('longer', 'which is longer').split(',').join(', ') : ''} · ${n} questions`;
    },
  },
  // tap cards (no writing): tiles under the question, marked with Mark like the rest
  tf: {
    name: 'True or false', ages: [5, 8], setup: 'opts', say: 'Is it true? Tap the tick or the cross.',
    pic: `<svg viewBox="0 0 120 84" font-family="system-ui, sans-serif" font-weight="700" fill="currentColor"><text x="60" y="30" text-anchor="middle" font-size="24">6 × 4 = 25</text><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="24" y="44" width="30" height="30" rx="5"/><rect x="66" y="44" width="30" height="30" rx="5"/><path d="M31 60l6 6l10 -13M74 52l14 14M88 52l-14 14"/></g></svg>`,
    options: [{ key: 'yr', label: 'Year', values: [[1, '1 · one digit, with dots'], [2, '2 · to 120, 2s 5s 10s'], [3, '3 · to 1,000, + − × ÷'], [4, '4 · four digits, tables, × 10'], [5, '5 · six digits, decimals, fractions'], [6, '6 · brackets, squares, ≤ ≥']] }],
    defaults: age => age === 5 ? { yr: 1, n: 6 } : { yr: 4, n: 12 },
    make: c => tfQ(c.yr),
    key: c => `tf~${c.yr}|${c.n}`,
    label: k => { const [y, n] = k.split('|'); return `True or false · Year ${y} · ${n} questions`; },
  },
  order: { // Year 6: brackets first; a sheet is pairs that differ only in their brackets
    name: 'Order', ages: [8], setup: 'opts', say: 'Brackets first, then squares, then times and divide, then add and take away.',
    pic: `<svg viewBox="0 0 120 70" font-family="system-ui, sans-serif" font-weight="700" fill="currentColor" text-anchor="middle" font-size="21"><text x="60" y="28">2 + 3 × 4</text><text x="60" y="58">(2 + 3) × 4</text></svg>`,
    options: [{ key: 'yr', label: 'Year', values: [[6, '6 · brackets, squares']] }],
    defaults: () => ({ yr: 6, n: 12 }),
    make: () => orderQ(),
    sheet: c => orderSheet(c.n),
    key: c => `order~${c.yr}|${c.n}`,
    label: k => { const [y, n] = k.split('|'); return `Order · Year ${y} · ${n} questions`; },
  },
  cmp: {
    name: 'More or less', ages: [5, 8], setup: 'opts', say: 'More, less, or the same? Tap your answer.',
    pic: `<svg viewBox="0 0 120 84" font-family="system-ui, sans-serif" font-weight="700" fill="currentColor"><text x="34" y="34" text-anchor="middle" font-size="24">47</text><rect x="50" y="14" width="22" height="24" rx="2" fill="none" stroke="currentColor" stroke-width="3"/><text x="90" y="34" text-anchor="middle" font-size="24">74</text><text x="60" y="72" text-anchor="middle" font-size="24">&lt;  =  &gt;</text></svg>`,
    options: [
      { key: 'yr', label: 'Year', values: [[0, '0 · heaps of things, to 10'], [1, '1 · dots, numbers to 20'], [2, '2 · numbers to 120, < = >'], [3, '3 · to 1,000, 1/6 and 1/12'], [4, '4 · to 10,000, fractions'], [5, '5 · to 999,999, decimals'], [6, '6 · 3/4, 0.7 and 70%']] },
      { key: 'kinds', label: 'Kind', multi: true, values: [['dots', 'Dots (Year 1)'], ['num', 'Numbers'], ['sum', 'Sums (Year 3 up)'], ['dec', 'Decimals (Year 5)'], ['frac', 'Fractions (Year 3 up)']], fits: (k, c) => (CMP_KINDS[c.yr] || []).includes(k) },
    ],
    defaults: age => age === 5 ? { yr: 1, kinds: ['dots', 'num'], n: 6 } : { yr: 4, kinds: ['num', 'sum', 'dec', 'frac'], n: 12 },
    make: c => cmpQ(c.yr, c.kinds),
    // only the kinds that year has go in the record key (Year 1 dots and numbers, Year 2 numbers, Year 4 numbers, sums, fractions, Year 5 decimals too, Year 6 always its one mix)
    key: c => { if (c.yr === 0) return `cmp~0|things|${c.n}`; if (c.yr === 6) return `cmp~6|mix|${c.n}`; const has = c.yr === 1 ? ['dots', 'num'] : c.yr === 2 ? ['num'] : c.yr === 3 ? ['num', 'sum', 'frac'] : c.yr === 5 ? ['num', 'sum', 'dec', 'frac'] : ['num', 'sum', 'frac'], k = has.filter(x => c.kinds.includes(x)); return `cmp~${c.yr}|${(k.length ? k : [has[0]]).join(',')}|${c.n}`; },
    label: k => { const [y, kinds, n] = k.split('|'); return `More or less · Year ${y} · ${kinds.split(',').map(x => ({ things: 'things', dots: 'dots', num: 'numbers', sum: 'sums', dec: 'decimals', frac: 'fractions', mix: 'fractions, decimals, percent' })[x]).join(', ')} · ${n} questions`; },
  },
  bal: {
    name: 'Balance', ages: [5, 8], setup: 'opts', say: 'Both sides are the same. What number goes in the box?',
    pic: `<svg viewBox="0 0 120 84" font-family="system-ui, sans-serif" font-weight="700" fill="currentColor"><text x="60" y="32" text-anchor="middle" font-size="24">6 × 4 =</text><text x="66" y="66" text-anchor="end" font-size="24">12 ×</text><rect x="72" y="46" width="20" height="24" rx="2" fill="none" stroke="currentColor" stroke-width="3"/></svg>`,
    options: [{ key: 'yr', label: 'Year', values: [[1, '1 · one digit, see-saw'], [2, '2 · to 100, 2s 5s 10s'], [3, '3 · to 1,000, + − × ÷'], [4, '4 · both sides, to 10,000'], [5, '5 · six digits, × 100']] }],
    defaults: age => age === 5 ? { yr: 1, n: 6 } : { yr: 4, n: 12 },
    make: c => balQ(c.yr),
    key: c => `bal~${c.yr}|${c.n}`,
    label: k => { const [y, n] = k.split('|'); return `Balance · Year ${y} · ${n} questions`; },
  },
  round: {
    name: 'Rounding', ages: [5, 8], setup: 'opts', say: 'Round the number.',
    pic: rlineSvg({ n: 47, lo: 40, hi: 50, pos: 0.7 }),
    options: [
      { key: 'yr', label: 'Year', values: [[2, '2 · nearest 10, to 120'], [3, '3 · nearest 10 or 100'], [4, '4 · 10s, 100s, 1000s, tenths'], [5, '5 · 100,000s, hundredths, dollars']] },
      { key: 'kinds', label: 'Kind', multi: true, values: [['line', 'Number line'], ['num', 'Just numbers']] },
    ],
    defaults: age => age === 5 ? { yr: 2, kinds: ['line'], n: 6 } : { yr: 4, kinds: ['line', 'num'], n: 12 },
    make: c => roundQ(c.yr, c.kinds),
    key: c => `round~${c.yr}|${['line', 'num'].filter(k => c.kinds.includes(k)).join(',')}|${c.n}`,
    label: k => { const [y, kinds, n] = k.split('|'); return `Rounding · Year ${y} · ${kinds.split(',').map(x => ({ line: 'number line', num: 'just numbers' })[x]).join(', ')} · ${n} questions`; },
  },
  dec: {
    name: 'Decimals', ages: [8], setup: 'opts', say: 'Write the decimal.',
    pic: decBarsSvg(13),
    options: [
      { key: 'yr', label: 'Year', values: [[4, '4 · tenths'], [5, '5 · hundredths'], [6, '6 · thousandths']] },
      { key: 'kinds', label: 'Kind', multi: true, values: [['pic', 'Picture or fraction'], ['line', 'Number line'], ['addsub', 'Add and take away'], ['ten', '× and ÷ by 10 (100 in Year 5, 1000 in Year 6)']] },
    ],
    defaults: () => ({ yr: 4, kinds: ['pic', 'line', 'addsub', 'ten'], n: 12 }),
    make: c => decQ(c.yr, c.kinds),
    key: c => `dec~${c.yr}|${DEC_KINDS.filter(k => c.kinds.includes(k)).join(',')}|${c.n}`,
    label: k => { const [y, kinds, n] = k.split('|'); return `Decimals · Year ${y} · ${kinds.split(',').map(x => ({ pic: y === '6' ? 'fraction, parts' : 'picture', line: 'number line', addsub: '+ −', ten: y === '6' ? '× ÷ 10, 100, 1000' : y === '5' ? '× ÷ 10, 100' : '× ÷ 10' })[x]).join(', ')} · ${n} questions`; },
  },
  units: {
    name: 'Change units', ages: [8], setup: 'opts', say: 'Change it to the other unit.',
    pic: textSvg(['1 h =', '60 min']),
    options: [{ key: 'yr', label: 'Year', values: [[4, '4 · time'], [5, '5 · length'], [6, '6 · kg and g, L and mL']] }],
    defaults: () => ({ yr: 4, n: 12 }),
    make: c => unitsQ(c.yr),
    key: c => `units~${c.yr}|${c.n}`,
    label: k => { const [y, n] = k.split('|'); return `Change units · Year ${y} · ${n} questions`; },
  },
  angle: {
    name: 'Angles', ages: [8], setup: 'opts', say: 'Compare the angle with a right angle, or choose the degrees. Tap it.',
    pic: `<svg viewBox="0 0 120 84" ${ANGLE_INK}><path d="M100 72H26L70 14" stroke-width="5"/><path d="M48 72A22 22 0 0 0 39.3 54.5" stroke-width="3.5"/></svg>`,
    options: [
      { key: 'yr', label: 'Year', values: [[4, '4 · right angles, turns'], [5, '5 · names, measure'], [6, '6 · to 360°, missing angles']] },
      { key: 'kinds', label: 'Kind', multi: true, values: [['size', 'Right angle? (Year 4)'], ['deg', 'Degrees (Year 4)'], ['name', 'Name (Year 5)'], ['measure', 'Measure (Year 5 up)'], ['missing', 'Missing angle (Year 6)']], fits: (k, c) => (ANGLE_KINDS[c.yr] || []).includes(k) },
    ],
    defaults: () => ({ yr: 4, kinds: ['size', 'deg', 'name', 'measure', 'missing'], n: 12 }),
    make: c => angleQ(c.yr, c.kinds),
    // a year keeps only its own kinds in the key (none chosen: all of them)
    key: c => { const own = ANGLE_KINDS[c.yr] || ANGLE_KINDS[4]; return `angle~${c.yr}|${own.filter(k => c.kinds.includes(k)).join(',') || own.join(',')}|${c.n}`; },
    label: k => { const [y, kinds, n] = k.split('|'); return `Angles · Year ${y} · ${kinds.split(',').map(x => ({ size: 'right angle?', deg: 'degrees', name: 'names', measure: 'measure', missing: 'missing angle' })[x]).join(', ')} · ${n} questions`; },
  },
  turn: { // a tap card: which turn was it, or where does the arrow point now
    name: 'Turns', ages: [5], setup: 'opts', say: 'Which turn was it? Tap it.',
    pic: `<svg viewBox="-28 -19.5 56 39" ${ANGLE_INK}>${spinBody(1, 0.75, false)}</svg>`,
    options: [{ key: 'yr', label: 'Year', values: [[2, '2 · quarter, half, full turns']] }],
    defaults: () => ({ yr: 2, n: 6 }),
    make: () => turnsQ(),
    key: c => `turn~${c.yr}|${c.n}`,
    label: k => { const [y, n] = k.split('|'); return `Turns · Year ${y} · ${n} questions`; },
  },
  map: {
    // 4 or 6: a tappable 5 × 5 grid doesn't fit 12 to a screen; on a phone the cards are taller and the sheet scrolls
    name: 'Map', ages: [5, 8], setup: 'opts', say: 'Find the place on the map. Tap it.', counts: [4, 6], tall: true,
    pic: (() => {
      let s = `<svg viewBox="0 0 120 84"><g stroke="${INK}" stroke-width="1.2">`;
      for (let i = 0; i <= 4; i++) s += `<line x1="${30 + i * 16}" y1="4" x2="${30 + i * 16}" y2="68"/><line x1="30" y1="${4 + i * 16}" x2="94" y2="${4 + i * 16}"/>`;
      s += '</g>' + mapThing('circle', 'red', 46, 20, 16) + mapThing('triangle', 'blue', 78, 52, 16) + mapThing('square', 'yellow', 30, 36, 16);
      for (let i = 0; i < 4; i++) s += svgText(38 + i * 16, 77, 'ABCD'[i], 10) + svgText(22, 12 + i * 16, 4 - i, 10);
      return s + '</svg>';
    })(),
    options: [
      { key: 'yr', label: 'Year', values: [[2, '2 · steps and turns'], [3, '3 · north, south, east, west'], [4, '4 · grid references'], [5, '5 · compass moves']] },
      { key: 'kinds', label: 'Kind', multi: true, values: [['tap', 'Tap C4 (Year 4)'], ['where', 'Where is it? (Year 4)']], fits: (k, c) => c.yr === 4 },
    ],
    defaults: age => ({ yr: age === 5 ? 2 : 4, kinds: ['tap', 'where'], n: 6 }),
    make: c => mapQ(c.yr, c.kinds),
    // Years 2, 3 and 5 have one kind each, whatever the Kind row says
    key: c => `map~${c.yr}|${({ 2: 'walk', 3: 'nsew', 5: 'go' })[c.yr] || ['tap', 'where'].filter(k => c.kinds.includes(k)).join(',')}|${c.n}`,
    label: k => { const [y, kinds, n] = k.split('|'); return `Map · Year ${y} · ${kinds.split(',').map(x => ({ tap: 'tap C4', where: 'where is it?', go: 'compass moves', walk: 'steps and turns', nsew: 'north, south, east, west' })[x]).join(', ')} · ${n} questions`; },
  },
  plot: { // graph paper to tap: 4 or 6 like Map, one card across on a phone (wide)
    name: 'Plot', ages: [8], setup: 'opts', say: 'Find the point. Go across first, then up.', counts: [4, 6], tall: true, wide: true,
    pic: (() => {
      let s = `<svg viewBox="0 0 120 84"><g stroke="#999" stroke-width="1">`;
      for (let i = 1; i <= 5; i++) s += `<line x1="${30 + i * 13}" y1="6" x2="${30 + i * 13}" y2="76"/><line x1="26" y1="${72 - i * 13}" x2="99" y2="${72 - i * 13}"/>`;
      s += `</g><path d="M30 4V76M26 72H101" stroke="${INK}" stroke-width="3" fill="none"/>`;
      for (const [x, y] of [[0, 1], [1, 2], [2, 3], [3, 4]]) s += `<circle cx="${30 + x * 13}" cy="${72 - y * 13}" r="4.2" fill="${BLOCK.blue}" stroke="${INK}" stroke-width="1.2"/>`;
      return s + '</svg>';
    })(),
    options: [
      { key: 'yr', label: 'Year', values: [[6, '6 · x and y, rules']] },
      { key: 'kinds', label: 'Kind', multi: true, values: [['point', 'Points'], ['rule', 'Rules']] },
    ],
    defaults: () => ({ yr: 6, kinds: [...PLOT_KINDS], n: 4 }),
    make: c => plotQ(c.kinds),
    key: c => `plot~${c.yr}|${PLOT_KINDS.filter(k => c.kinds.includes(k)).join(',') || PLOT_KINDS.join(',')}|${c.n}`,
    label: k => { const [y, kinds, n] = k.split('|'); return `Plot · Year ${y} · ${kinds.replace('point', 'points').replace('rule', 'rules').split(',').join(', ')} · ${n} questions`; },
  },
  mirror: { // a tap card: finish the mirror picture on a 6 × 6 grid (4 or 6, like Map: a tappable grid doesn't fit 12)
    name: 'Mirror', ages: [8], setup: 'opts', say: 'Finish the mirror picture. Tap the squares.', counts: [4, 6], tall: true,
    pic: (() => { // the shape on the left, the mirror picture half done on the right
      const on = [[1, 1], [1, 2], [2, 2], [3, 0], [3, 1], [3, 2], [1, 3], [1, 4], [2, 3], [3, 3]];
      let s = '<svg viewBox="0 0 120 84">';
      for (const [r, c] of on) s += `<rect x="${24 + c * 12}" y="${6 + r * 12}" width="12" height="12" fill="${BLOCK.blue}"/>`;
      s += `<g stroke="${INK}" stroke-width="1.2">`;
      for (let i = 0; i <= 6; i++) s += `<line x1="${24 + i * 12}" y1="6" x2="${24 + i * 12}" y2="78"/><line x1="24" y1="${6 + i * 12}" x2="96" y2="${6 + i * 12}"/>`;
      return s + `</g><line x1="60" y1="1" x2="60" y2="83" stroke="${INK}" stroke-width="3" stroke-dasharray="5 4"/></svg>`;
    })(),
    options: [{ key: 'yr', label: 'Year', values: [[3, '3 · upright mirror line'], [4, '4 · line across or diagonal'], [6, '6 · two moves']] }],
    defaults: () => ({ yr: 3, n: 4 }),
    make: c => c.yr === 6 ? mirror6Q() : c.yr === 4 ? mirror4Q() : mirrorQ(),
    sheet: mirrorSheet,
    key: c => `mirror~${c.yr}|${c.n}`,
    label: k => { const [y, n] = k.split('|'); return `Mirror · Year ${y} · ${n} questions`; },
  },
  chance: {
    name: 'Chance', ages: [8], setup: 'opts', say: 'How likely is it? Tap it.',
    pic: `<svg viewBox="-30 -11 120 84">${bagBody(['red', 'blue', 'red', 'yellow', 'red', 'blue', 'red'])}</svg>`,
    options: [
      { key: 'yr', label: 'Year', values: [[5, '5 · likely, unlikely'], [6, '6 · as a fraction, spinners']] },
      { key: 'kinds', label: 'Kind', multi: true, values: [['words', 'Words (Year 5)'], ['line', '0 to 1 line (Year 5)'], ['try', 'Try it (Year 5)'], ['frac', 'Fraction (Year 6)'], ['out', 'Outcomes (Year 6)']], fits: (k, c) => (c.yr === 6 ? CHANCE6_KINDS : CHANCE_KINDS).includes(k) },
    ],
    defaults: () => ({ yr: 5, kinds: [...CHANCE_KINDS, ...CHANCE6_KINDS], n: 6 }),
    make: c => c.yr === 6 ? chance6Q(c.kinds) : chanceQ(c.kinds),
    key: c => { const own = c.yr === 6 ? CHANCE6_KINDS : CHANCE_KINDS; return `chance~${c.yr}|${own.filter(k => c.kinds.includes(k)).join(',') || own.join(',')}|${c.n}`; },
    label: k => { const [y, kinds, n] = k.split('|'); return `Chance · Year ${y} · ${kinds.split(',').map(x => ({ words: 'words', line: '0 to 1 line', try: 'try it', frac: 'fraction', out: 'outcomes' })[x]).join(', ')} · ${n} questions`; },
  },
  tgrid: {
    name: 'Times grid', ages: [8], setup: 'opts', grid: true, noCount: true, say: 'Drag the number to its place on the grid.',
    pic: (() => { // a little half-filled triangle grid
      let s = '<svg viewBox="-1 -1 62 62" fill="none" stroke="currentColor">';
      for (let r = 0; r < 6; r++) for (let c = r; c < 6; c++) s += `<rect x="${c * 10}" y="${r * 10}" width="10" height="10" stroke-width=".8"${(r + c) % 3 === 0 ? ' fill="currentColor"' : ''}/>`;
      return s + '</svg>';
    })(),
    options: [
      { key: 'tables', label: 'Times tables', multi: true, values: range(1, 12) },
      { key: 'upto', label: 'Grid up to', values: [[10, '10 × 10'], [12, '12 × 12']] },
      { key: 'count', label: 'Numbers', values: [[12, '12'], [24, '24'], [0, 'Whole grid']] },
    ],
    defaults: () => ({ tables: range(2, 12), upto: 12, count: 24, n: 24 }),
    key: c => `tgrid~${[...c.tables].sort((x, y) => x - y).join(',')}|${c.upto}|${c.count}`,
    label: k => { const [t, u, n] = k.split('|'); return `Times grid · ${digitsLabelNums(t.split(',').map(Number))} · ${u} × ${u} · ${+n ? n + ' numbers' : 'whole grid'}`; },
  },
};
// [2,3,4,5,9,12] -> "2–5, 9, 12" for numbers that may have two digits
function digitsLabelNums(ns) { return digitsLabel([...ns].sort((x, y) => x - y)); }
function labelFor(k) {
  const i = k.indexOf('~');
  return i < 0 ? ACTS.sums.label(k) : ACTS[k.slice(0, i)] ? ACTS[k.slice(0, i)].label(k.slice(i + 1)) : k;
}

// ---------- players ----------
// Everyone (guest, picks a year each time) plus named players, each with a year.
let players = store.get('sums2-players', []);
if (rollYears(players)) store.set('sums2-players', players);
let current = null, year = null, view = null, act = null;
const allPlayers = () => [{ id: 'guest', name: 'Everyone' }, ...players];
const player = id => allPlayers().find(p => p.id === id) || { id: 'guest', name: 'Everyone' };
const recKey = id => 'sums2-rec-' + id;
const loadRec = id => store.get(recKey(id), { best: {}, history: [] });

// settings per player, per activity (Everyone also per year)
const cfgStoreKey = a => `sums2-cfg-${current}${current === 'guest' ? '-y' + year : ''}-${a}`;
// Kinds that only some years (or sizes) have: an option's `fits(value, cfg)`. The setup
// shows only those, so everything ticked is really asked. If none of the ticked ones
// fit (Scales alone, then Year 4), all of that year's kinds are ticked.
const optVals = o => o.values.map(v => Array.isArray(v) ? v[0] : v);
const fitting = (o, c) => o.fits ? optVals(o).filter(v => o.fits(v, c)) : optVals(o);
function fitOpts(a, c) {
  for (const o of ACTS[a].options || []) {
    if (!o.fits || !o.multi) continue; // a single choice (Up to) is only hidden where a year doesn't use it
    const own = fitting(o, c), cur = c[o.key] || [];
    if (!cur.some(v => own.includes(v))) c[o.key] = [...cur, ...own];
  }
  return c;
}
function loadCfg(a) {
  const d = ACTS[a].defaults(group());
  if (maxYear(a)) d.yr = suggestedYear(a); // start at the year page she is on
  // (the one-device settings from before names existed are NOT used: they
  // belonged to whoever used it last, and gave the 8-year-old her sister's)
  const s = store.get(cfgStoreKey(a), null);
  const c = { ...d, ...(s || {}) };
  for (const k of ['pa', 'pb']) if (k in d && (!Array.isArray(c[k]) || !c[k].length)) c[k] = d[k];
  if (c.ops) c.ops = [...c.ops];
  // a saved count this activity no longer offers (20, from before) goes to the nearest one it has
  const cs = countsOf(a);
  if (!ACTS[a].noCount && !cs.includes(c.n)) c.n = cs.reduce((b, x) => Math.abs(x - c.n) < Math.abs(b - c.n) ? x : b);
  return fitOpts(a, c);
}
// how many questions an activity offers (Sam: 20 is too many almost everywhere)
const countsOf = a => ACTS[a].counts || [6, 12];
function fmtTime(ms) { const s = Math.round(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function fmtDate(t) { return new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); }

function saveResult(key, ms, first, n) {
  const r = loadRec(current);
  const prev = r.best[key];
  const isBest = !prev || ms < prev.ms;
  r.best[key] = { ms: isBest ? ms : prev.ms, count: (prev ? prev.count : 0) + 1, t: Date.now() };
  const t = Date.now();
  r.history.unshift({ k: key, ms, first, n, t });
  r.history = r.history.slice(0, 100);
  store.set(recKey(current), r);
  return { isBest, best: r.best[key].ms, hadPrev: !!prev, first, t, player: current };
}

// ---------- screens ----------
let screen = 'names';
function show(s) {
  if (s !== screen) { scrollTo(0, 0); hideDone(); }
  screen = s;
  for (const id of ['names', 'year', 'home', 'setup', 'me', 'grid']) $('#' + id + 'S').hidden = id !== s;
  $('#sheet').hidden = s !== 'sheet';
  const play = s === 'sheet' || s === 'grid';
  document.body.classList.toggle('lock', play);
  // on the grid, Mark only appears (as "New grid") once it is finished
  const vis = { backBtn: s !== 'names', setupBtn: play, sayBtn: play || s === 'home' || s === 'year', workBtn: s === 'sheet', markBtn: s === 'sheet' || (s === 'grid' && G && G.done), score: play, meBtn: s === 'home' };
  for (const id in vis) $('#' + id).hidden = !vis[id];
  applyWorking();
  const p = current ? player(current) : null;
  $('#title').textContent = { names: 'Sums', year: p ? p.name : '', home: p ? `${p.name} · Year ${year}` : '', setup: act && p ? `${p.name} · ${ACTS[act].name}` : '', me: p ? p.name : '', sheet: act ? ACTS[act].name : '', grid: act ? ACTS[act].name : '' }[s];
  $('#title').className = play ? 'sheetTitle' : '';
  $('#backBtn').textContent = { year: '‹ Names', home: '‹ Names', setup: '‹ Back', me: '‹ Back', sheet: '‹ Home', grid: '‹ Home' }[s] || '‹ Back';
}
$('#backBtn').onclick = () => {
  if (screen === 'year' || screen === 'home') goNames();
  else if (screen === 'setup') setupFrom === 'sheet' && sheetAct === act && (playScreen === 'grid' ? G : cards.length) ? show(playScreen) : goHome();
  else goHome();
};
$('#sayBtn').onclick = () => {
  if (screen === 'sheet') say(sheetSay());
  else if (screen === 'home') say(`Year ${view}. What do you want to do today? ` + ACTS_FOR().map(a => ACTS[a].name).join('. '));
  else if (screen === 'year') say('What year are you in?');
};

// names
function goNames() {
  current = null; year = null; view = null;
  // a new person never lands on the last person's sheet
  for (const k of cards) ro.unobserve(k.work);
  cards = []; sheetAct = null; $('#sheet').innerHTML = ''; G = null;
  $('#nameTiles').innerHTML = allPlayers().map(p =>
    `<button class="tile person" data-id="${esc(p.id)}"><span class="nm">${esc(p.name)}</span><span class="sub">${p.id === 'guest' ? 'any year' : p.year != null ? 'Year ' + p.year : ''}</span></button>`).join('')
    + `<button class="tile add" id="addTile"><span class="nm">+ Add a name</span></button>`;
  $('#addRow').hidden = true;
  $('#linkHint').hidden = !LINK;
  if (LINK) $('#linkHint').textContent = `Next: ${ACTS[LINK.act].name}${LINK.over.yr ? ', Year ' + LINK.over.yr : ''}. Pick who is trying it.`;
  show('names');
}
$('#nameTiles').addEventListener('click', e => {
  const t = e.target.closest('.tile'); if (!t) return;
  if (t.id === 'addTile') { $('#addRow').hidden = false; $('#newName').focus(); return; }
  current = t.dataset.id;
  const p = player(current);
  if (current !== 'guest' && p.year != null) { setYear(p.year); goHome(); }
  // a link from /sums/review/ with a year: Everyone gets that year, no need to ask
  else if (current === 'guest' && LINK && LINK.over.yr) { setYear(LINK.over.yr); goHome(); }
  else goYear();
});
function addPlayer() {
  const name = $('#newName').value.trim().slice(0, 20); if (!name) return;
  const p = { id: Date.now().toString(36), name };
  players.push(p); store.set('sums2-players', players);
  $('#newName').value = '';
  current = p.id; goYear();
}
$('#addBtn').onclick = addPlayer;
$('#newName').addEventListener('keydown', e => { if (e.key === 'Enter') addPlayer(); });

// year at school
const yearTiles = () => YEARS.map(y => `<button class="tile" data-year="${y}" aria-pressed="${y === year}"><span class="sub">Year</span><span class="nm">${y}</span></button>`).join('');
function goYear() { $('#yearTiles').innerHTML = yearTiles(); show('year'); say('What year are you in?'); }
// her year, and home opens on that year's page (or the nearest one built)
function setYear(y, save) {
  year = y; view = nearestOf(pageYears(), y);
  if (save && current !== 'guest') { const p = players.find(x => x.id === current); if (p) { p.year = y; p.yy = new Date().getFullYear(); store.set('sums2-players', players); } }
}
$('#yearTiles').addEventListener('click', e => { const t = e.target.closest('[data-year]'); if (!t) return; setYear(+t.dataset.year, true); goHome(); });

// home: one page per year, her own first; ‹ › or a swipe goes to the next year down or up
const ACTS_FOR = () => Object.keys(ACTS).filter(a => onPage(a, view));
function goHome() {
  if (LINK) return openLink();
  drawHome();
  show('home');
  if (reads()) say(view === year ? 'What do you want to do today?' : `Year ${view}. What do you want to do today?`);
}
function drawHome() {
  const r = loadRec(current), ys = pageYears(), i = ys.indexOf(view);
  $('#yView').textContent = 'Year ' + view;
  $('#yPrev').disabled = i <= 0; $('#yNext').disabled = i >= ys.length - 1;
  $('#yDots').innerHTML = ys.map(y => `<i class="${y === view ? 'on' : ''}"></i>`).join('');
  $('#yMine').textContent = view === year ? 'your year' : year > ys[ys.length - 1] && view === ys[ys.length - 1] ? `the highest so far (you're in Year ${year})` : year < ys[0] && view === ys[0] ? `you're in Year ${year}` : '';
  $('#actTiles').innerHTML = ACTS_FOR().map(a => {
    const c = loadCfg(a); if (maxYear(a)) { c.yr = suggestedYear(a); fitOpts(a, c); }   // best time at this page's year
    const best = r.best[ACTS[a].key(c)];
    return `<button class="tile" data-act="${a}"><span class="pic">${ACTS[a].pic}</span><span class="nm">${ACTS[a].name}</span><span class="sub">${best ? 'Best ' + fmtTime(best.ms) : ''}</span></button>`;
  }).join('');
}
function turnPage(d) {
  const ys = pageYears(), i = ys.indexOf(view) + d;
  if (i < 0 || i >= ys.length) return;
  view = ys[i]; drawHome(); scrollTo(0, 0);
  if (reads()) say('Year ' + view);
}
$('#yPrev').onclick = () => turnPage(-1);
$('#yNext').onclick = () => turnPage(1);
// swipe: a mostly sideways drag of 60 px or more anywhere on home
(() => {
  let sx = null, sy = 0;
  const h = $('#homeS');
  h.addEventListener('touchstart', e => { if (e.touches.length === 1) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } else sx = null; }, { passive: true });
  h.addEventListener('touchend', e => {
    if (sx == null) return;
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; sx = null;
    if (Math.abs(dx) >= 60 && Math.abs(dx) > 2 * Math.abs(dy)) turnPage(dx < 0 ? 1 : -1);
  });
})();
$('#actTiles').addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t) return;
  act = t.dataset.act;
  // anything with choices asks first, with her own last choices ready to go,
  // except the year: the page's year wins (saved when she presses Start)
  if (ACTS[act].setup !== 'none') {
    goSetup();
    if (maxYear(act) && draft.yr !== suggestedYear(act)) { draft.yr = suggestedYear(act); syncOpts(); }
    if (reads()) say('Choose, then press Start.');
    return;
  }
  buildSheet(loadCfg(act));
  show('sheet');
  if (reads()) say(sheetSay());
});

// records, year, remove
let confirmShownAt = 0, pending = null;
function goMe() {
  const p = player(current), r = loadRec(current);
  pending = null;
  $('#meYears').innerHTML = yearTiles();
  $('#meYearNote').textContent = current === 'guest' ? '' : '(goes up by itself every 1 January)';
  $('#recTitle').textContent = `Best times for ${p.name}`;
  const best = Object.entries(r.best).sort((x, y) => y[1].t - x[1].t);
  $('#records').innerHTML = best.length
    ? `<table><tr><th>Sheet</th><th>Best</th><th>Done</th><th></th></tr>${best.map(([k, v]) =>
        `<tr><td>${esc(labelFor(k))}</td><td class="t">${fmtTime(v.ms)}</td><td>${v.count}×</td><td><button class="del" data-k="${esc(k)}">Delete</button></td></tr>`).join('')}</table>`
    : '<p class="empty">No finished sheets yet. A sheet counts when every answer is right.</p>';
  $('#history').innerHTML = r.history.length
    ? `<table><tr><th>Day</th><th>Sheet</th><th>Time</th><th>First try</th><th></th></tr>${r.history.slice(0, 15).map(h =>
        `<tr><td>${fmtDate(h.t)}</td><td>${esc(labelFor(h.k))}</td><td class="t">${fmtTime(h.ms)}</td><td>${h.first}/${h.n}</td><td><button class="del" data-t="${h.t}">Delete</button></td></tr>`).join('')}</table>`
    : '<p class="empty">Nothing yet.</p>';
  const rm = $('#removeBtn');
  rm.hidden = current === 'guest'; rm.dataset.armed = ''; rm.textContent = `Remove ${p.name}`;
  $('#confirmBox').hidden = true;
  show('me');
}
$('#meBtn').onclick = goMe;
$('#meYears').addEventListener('click', e => { const t = e.target.closest('[data-year]'); if (!t) return; setYear(+t.dataset.year, true); goHome(); });
// Removing anything (a person, a sheet's records, one sheet): the first tap turns
// that button into "Keep", and the real confirm appears far away at the top of
// the page, ignoring taps for half a second, so a double tap can't remove anything.
function cancelArm() {
  for (const b of document.querySelectorAll('#meS [data-armed="1"]')) { b.dataset.armed = ''; b.textContent = b.dataset.was; }
  pending = null; $('#confirmBox').hidden = true;
}
function arm(btn, keep, confirmText, action) {
  if (btn.dataset.armed) { cancelArm(); return; } // "Keep": cancel
  cancelArm();
  btn.dataset.armed = '1'; btn.dataset.was = btn.textContent; btn.textContent = keep;
  pending = action;
  $('#confirmRemoveBtn').textContent = confirmText;
  $('#confirmBox').hidden = false; confirmShownAt = Date.now();
  scrollTo(0, 0);
}
$('#confirmRemoveBtn').onclick = () => {
  if (Date.now() - confirmShownAt < 500 || !pending) return;
  const f = pending; pending = null; f();
};
$('#removeBtn').onclick = () => {
  const name = player(current).name;
  arm($('#removeBtn'), `Keep ${name}`, `Tap here to remove ${name} and their records`, () => {
    players = players.filter(p => p.id !== current); store.set('sums2-players', players);
    try { localStorage.removeItem(recKey(current)); } catch (e) {}
    for (const a in ACTS) try { localStorage.removeItem(`sums2-cfg-${current}-${a}`); } catch (e) {}
    goNames();
  });
};
// Sam: someone else did a sheet on her name. Delete one sheet (its best time
// is worked out again from what is left), or all of one kind of sheet.
function deleteSheet(t) {
  const r = loadRec(current), h = r.history.find(x => x.t === t); if (!h) return;
  r.history = r.history.filter(x => x !== h);
  const b = r.best[h.k];
  if (b) {
    const rest = r.history.filter(x => x.k === h.k);
    b.count = Math.max(0, b.count - 1);
    if (!b.count || (b.ms === h.ms && !rest.length)) delete r.best[h.k];
    else if (b.ms === h.ms) b.ms = Math.min(...rest.map(x => x.ms));
  }
  store.set(recKey(current), r);
}
function deleteKind(k) {
  const r = loadRec(current);
  delete r.best[k]; r.history = r.history.filter(x => x.k !== k);
  store.set(recKey(current), r);
}
$('#meS').addEventListener('click', e => {
  const b = e.target.closest('.del'); if (!b) return;
  const name = player(current).name, r = loadRec(current);
  if (b.dataset.t) {
    const h = r.history.find(x => x.t === +b.dataset.t); if (!h) return;
    arm(b, 'Keep', `Tap here to delete ${labelFor(h.k)} (${fmtTime(h.ms)}, ${fmtDate(h.t)}) from ${name}`, () => { deleteSheet(h.t); goMe(); });
  } else {
    const k = b.dataset.k;
    arm(b, 'Keep', `Tap here to delete every ${labelFor(k)} from ${name}`, () => { deleteKind(k); goMe(); });
  }
});

// ---------- setup ----------
// The setup page is laid out like a sum: first number's keypad on top, signs
// beside the second number's keypad, a line, then how many and Start.
let draft = null, setupFrom = 'home';
const KEYS = [7, 8, 9, 4, 5, 6, 1, 2, 3, 0];
for (const kp of document.querySelectorAll('.kp')) {
  kp.innerHTML = KEYS.map(k => `<button data-k="${k}">${k}</button>`).join('') + '<button data-k="all" class="allk">All</button>';
}
function goSetup(from = 'home') {
  setupFrom = from;
  draft = loadCfg(act);
  const kind = ACTS[act].setup;
  $('#kpBlock').hidden = kind !== 'keypad' && kind !== 'grid';
  $('#kpBlock').dataset.mode = kind;
  $('#labA').textContent = kind === 'grid' ? 'Rows' : 'First number';
  $('#labB').textContent = kind === 'grid' ? 'Columns' : 'Second number';
  // simple choices (Up to, Kind, Counting in...) as rows of buttons
  // the Year row marks the year of the page she came from (a green dot), and says so
  const sug = maxYear(act) ? suggestedYear(act) : 0, want = view;
  $('#optBlock').innerHTML = (ACTS[act].options || []).map(o =>
    `<div class="set"><div class="lab">${o.label}</div><div class="opts" data-key="${o.key}"${o.multi ? ' data-multi="1"' : ''}>${
      o.values.map(v => {
        const [val, txt] = Array.isArray(v) ? v : [v, v];
        // Year buttons: "Year 1" on its own line, the example under it (Sam: the 1 looked like part of the example)
        if (o.key === 'yr') return `<button data-v="${val}" class="yrb${val === sug ? ' sug' : ''}"><span class="yn">${v[2] || `Year ${val}`}</span><span class="yx">${String(txt).split(' · ').slice(1).join(' · ')}</span></button>`;
        return `<button data-v="${val}">${txt}</button>`;
      }).join('')}</div>${
      o.key === 'yr' ? `<p class="hint sughint">${want === year ? 'Your year' : 'From the page for'}: Year ${want}${want === sug || onPage(act, want) ? '' : ` (Year ${sug} is the ${want > sug && sug === maxYear(act) ? 'highest' : want < sug && sug === Math.min(...yearsOf(act)) ? 'lowest' : 'nearest'} here so far)`}</p>` : ''}</div>`).join('');
  $('#nOpts').parentElement.hidden = !!ACTS[act].noCount; // the grid sets its own count
  $('#nOpts').innerHTML = countsOf(act).map(v => `<button data-v="${v}">${v}</button>`).join('');
  $('#setupHint').textContent = kind === 'keypad' ? 'Takeaways never go below zero. Division always comes out exactly: you divide by the second number.' : '';
  syncOpts();
  show('setup');
}
$('#setupBtn').onclick = () => goSetup('sheet');
// option values are numbers where they look like numbers ("10" → 10, "blocks" stays)
const optVal = v => /^\d+$/.test(v) ? +v : v;
function syncOpts() {
  fitOpts(act, draft);
  if (draft.ops) for (const b of $('#opsOpts').children) b.setAttribute('aria-pressed', draft.ops.includes(b.dataset.v));
  for (const g of document.querySelectorAll('#optBlock .opts')) {
    const cur = draft[g.dataset.key];
    for (const b of g.children) b.setAttribute('aria-pressed', Array.isArray(cur) ? cur.includes(optVal(b.dataset.v)) : cur === optVal(b.dataset.v));
    const o = ACTS[act].options.find(o => o.key === g.dataset.key);
    if (!o.fits) continue;
    const own = fitting(o, draft), note = o.note ? o.note(draft) : '';
    for (const b of g.children) b.hidden = !own.includes(optVal(b.dataset.v));
    g.parentElement.hidden = own.length < 2; // nothing to choose
    let p = g.parentElement.querySelector('.fitnote');
    if (!p) { p = document.createElement('p'); p.className = 'hint fitnote'; g.after(p); }
    p.textContent = note; p.hidden = !note;
  }
  if (draft.pa) {
    for (const line of ['a', 'b']) {
      const d = draft[line], p = draft['p' + line];
      for (const k of document.querySelectorAll(`.kp[data-line="${line}"] [data-k]`))
        k.setAttribute('aria-pressed', d === 1 && (k.dataset.k === 'all' ? p.length === 10 : p.includes(+k.dataset.k)));
      for (const k of document.querySelectorAll(`.big[data-line="${line}"] [data-d]`))
        k.setAttribute('aria-pressed', +k.dataset.d === d);
    }
  }
  for (const b of $('#nOpts').children) b.setAttribute('aria-pressed', +b.dataset.v === draft.n);
  renderPreview();
}
$('#opsOpts').addEventListener('click', e => {
  const v = e.target.dataset && e.target.dataset.v; if (!v) return;
  const i = draft.ops.indexOf(v);
  if (i >= 0) { if (draft.ops.length > 1) draft.ops.splice(i, 1); }
  else draft.ops.push(v);
  syncOpts();
});
$('#nOpts').addEventListener('click', e => { const v = e.target.dataset && e.target.dataset.v; if (!v) return; draft.n = +v; syncOpts(); });
// multi-choice rows toggle (at least one stays on); single-choice rows pick one
$('#optBlock').addEventListener('click', e => {
  const b = e.target.closest('[data-v]'); if (!b) return;
  const g = b.parentElement, key = g.dataset.key, v = optVal(b.dataset.v);
  if (g.dataset.multi) {
    const cur = draft[key];
    // at least one that shows stays on (one that doesn't fit this year may be ticked but hidden)
    const own = fitting(ACTS[act].options.find(o => o.key === key), draft);
    if (cur.includes(v)) { if (cur.filter(x => own.includes(x)).length > 1) draft[key] = cur.filter(x => x !== v); }
    else draft[key] = [...cur, v];
  } else draft[key] = v;
  syncOpts();
});
for (const big of document.querySelectorAll('.big')) big.addEventListener('click', e => {
  const d = e.target.closest('[data-d]'); if (!d) return;
  draft[big.dataset.line] = +d.dataset.d; syncOpts();
});
// keypad: tap to toggle a digit, or drag across keys to set them all the same way
function setKey(line, k, on) {
  const pk = 'p' + line;
  if (k === 'all') { draft[line] = 1; draft[pk] = [...ALL_DIGITS]; return; }
  k = +k;
  if (draft[line] !== 1) { draft[line] = 1; draft[pk] = [k]; return; } // fresh pick
  const has = draft[pk].includes(k);
  if (on && !has) draft[pk] = [...draft[pk], k].sort((x, y) => x - y);
  if (!on && has && draft[pk].length > 1) draft[pk] = draft[pk].filter(x => x !== k);
}
for (const kp of document.querySelectorAll('.kp')) {
  let sweep = null;
  const keyAt = e => { const el = document.elementFromPoint(e.clientX, e.clientY); const k = el && el.closest('[data-k]'); return k && kp.contains(k) ? k : null; };
  kp.addEventListener('pointerdown', e => {
    const k = keyAt(e); if (!k) return;
    e.preventDefault();
    const line = kp.dataset.line;
    const on = !(draft[line] === 1 && k.dataset.k !== 'all' && draft['p' + line].includes(+k.dataset.k));
    sweep = { line, on, done: new Set([k.dataset.k]) };
    setKey(line, k.dataset.k, on); syncOpts();
  });
  kp.addEventListener('pointermove', e => {
    if (!sweep) return;
    const k = keyAt(e);
    if (!k || k.dataset.k === 'all' || sweep.done.has(k.dataset.k)) return;
    sweep.done.add(k.dataset.k); setKey(sweep.line, k.dataset.k, sweep.on); syncOpts();
  });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) kp.addEventListener(ev, () => { sweep = null; });
}
// a few sample questions in the printed style
function renderPreview() {
  const box = $('#preview'), blocked = ACTS[act].blocked ? ACTS[act].blocked(draft) : '';
  const ok = !blocked && (!draft.ops || usableOps(draft).length > 0);
  $('#warn').textContent = blocked || (draft.ops && usableOps(draft).length < draft.ops.length ? 'To divide, choose a second number other than 0.' : '');
  $('#newBtn').disabled = !ok;
  $('#howBtn').hidden = !howForSheet(act, draft);
  $('#previewLab').hidden = !ACTS[act].make;
  if (!ok || !ACTS[act].make) { box.innerHTML = ''; return; }
  const seen = new Set(), qs = [];
  for (let t = 0; t < 40 && qs.length < 4; t++) {
    const q = ACTS[act].make(draft), id = qId(q);
    if (!seen.has(id)) { seen.add(id); qs.push(q); }
  }
  box.innerHTML = qs.map(q => {
    const m = qMarkup(q), style = Object.entries(m.vars).map(([k, v]) => `${k}:${v}`).join(';');
    return `<div class="mini"><div class="qv ${m.cls}" style="${style}">${m.html}</div></div>`;
  }).join('');
}
$('#preview').addEventListener('click', renderPreview);
$('#newBtn').onclick = () => {
  store.set(cfgStoreKey(act), draft);
  if (ACTS[act].grid) { show('grid'); startGrid(loadCfg(act)); }
  else { buildSheet(loadCfg(act)); show('sheet'); }
  if (reads()) say(sheetSay());
};

// ---------- the printed question ----------
// + − × stacked with a line (space above for carrying, answer under the line);
// ÷ as a long-division bracket (answer on the bar); missing number as an
// equation with a box and a line to write on; ten frames with a line under.
// --h / --c are the height / width the layout needs, in em.
const sheetSay = () => cfg && ACTS[act].sheetSay ? ACTS[act].sheetSay(cfg) : ACTS[act].say; // spoken when a sheet opens
const qId = q => q.id || JSON.stringify({ ...q, ans: undefined });
function qMarkup(q) {
  const len = n => String(n).length;
  if (q.kind === 'div') {
    const brk = `<span class="dv">${q.b}</span><span class="dd"><svg class="br" viewBox="0 0 10 40" preserveAspectRatio="none"><path d="M1 0 Q 13 20 1 40" fill="none" stroke="currentColor" stroke-width="2.6" vector-effect="non-scaling-stroke" style="stroke-width:.07em"/></svg>${q.a}</span>`;
    if (!q.rem) return { cls: 'div', html: brk, vars: { '--h': 5.2, '--c': (len(q.a) + len(q.b)) * 0.62 + 2.4 } };
    // Year 5: "__ r __" on the bar, the answer's lines sized for its number of digits so they give nothing away beyond the dividend
    const qd = len(q.a);
    return {
      cls: 'div rem', anchor: '.sep',
      html: `<div class="rq"><span class="ln" style="width:${(qd * 0.62 + 0.5).toFixed(2)}em"></span><span class="sep">r</span><span class="ln" style="width:${(len(q.b) * 0.62 + 0.9).toFixed(2)}em"></span></div><div class="dvr">${brk}</div>`,
      vars: { '--h': 6.4, '--c': Math.max((qd + len(q.b)) * 0.62 + 2.4, qd * 0.62 + len(q.b) * 0.62 + 2.6) + 0.4 },
    };
  }
  if (q.kind === 'miss') {
    const box = '<span class="bx"></span>';
    const A = q.hide === 'a' ? box : q.a, B = q.hide === 'b' ? box : q.b;
    return {
      cls: 'miss',
      html: `<div class="eq">${A} ${SIGN[q.op]} ${B} = ${q.c}</div><div class="al">${box}<span>=</span><span class="wl"></span></div>`,
      // line length from the longest number shown, so it doesn't hint at the answer's size
      vars: { '--d': Math.max(len(q.a), len(q.b), len(q.c)), '--h': 5.4, '--c': (len(q.a) + len(q.b) + len(q.c)) * 0.62 + 5 },
    };
  }
  if (q.kind === 'bond' && q.form === 'boxes') return { cls: 'bond', html: boxesSvg(q), vars: { '--h': 4.2, '--c': 8.4 } };
  if (q.kind === 'bond') return { cls: 'bond', html: bondSvg(q), vars: { '--h': 6.4, '--c': 6.8 } };
  // pictures with the answer written anywhere below them (like ten frames)
  if (q.kind === 'array') return { cls: 'frame', html: arraySvg(q.r, q.c), vars: { '--h': q.r * 0.55 + 3.3, '--c': Math.max(q.c * 0.55, 4) + 1.4 } };
  // tap card: the question, then a row (or a grid) of tiles to tap
  if (q.kind === 'tap') {
    const n = q.tiles.length, across = q.cells || q.wrap || n, rows = Math.ceil(n / across); // q.wrap: word tiles in rows of that many (Angles names)
    const btn = (t, i) => `<button class="tt${t.cls ? ' ' + t.cls : ''}" data-i="${i}" aria-pressed="false">${t.html}</button>`; // t.cls: Mirror's given half
    // q.axes (Map): a label before each row and a row of labels under the grid; the labels take 0.6 of a tile
    const grid = !q.axes ? q.tiles.map(btn).join('')
      : q.tiles.map((t, i) => (i % across ? '' : `<span class="ax ay">${q.axes.y[i / across]}</span>`) + btn(t, i)).join('') + `<span class="ax"></span>` + q.axes.x.map(l => `<span class="ax axx">${l}</span>`).join('');
    const size = q.axes ? `--n:${across + 0.5};--rows:${rows + 0.5};grid-template-columns:auto repeat(${across}, auto)` : `--n:${across};--rows:${rows}`;
    return {
      cls: 'tap', anchor: '.tiles',
      html: `<div class="tq">${q.chance ? chanceTop(q) : q.top}</div>${q.tray ? '<div class="tray"></div>' : ''}<div class="tiles${q.cells ? ' cells' : ''}${q.wrap ? ' wrap' : ''}${q.axes ? ' axes' : ''}${q.tray ? ' coins' : ''}${q.big ? ' bigt' : ''}${q.tcls ? ' ' + q.tcls : ''}" style="${size}">${grid}</div>`,
      // the tiles take their size from the card (see the CSS); the words keep to the top 45% (30% over a grid)
      // (q.topf: a picture question may take more of the card, as Angles does)
      vars: { '--h': ((q.th || 1.3) + 1.9) / (q.topf || (q.cells ? 0.3 : 0.45)), '--c': Math.max(q.tc || 0, 4) + 1.4 },
    };
  }
  if (q.kind === 'pv') {
    const L = pvLayout(q.h, q.t, q.o, q.k || 0);
    return { cls: 'frame', html: pvSvg(q.h, q.t, q.o, q.k || 0), vars: { '--h': (L.H + 1) * PV_EM + 3.3, '--c': Math.max((L.W + 1) * PV_EM, 4) + 1.4 } };
  }
  if (q.kind === 'nline' && q.yr === 0) return { cls: 'frame', html: line0Svg(q), vars: { '--h': 2.6 + 3.3, '--c': 12.8 } };
  if (q.kind === 'nline') return { cls: 'frame', html: nlineSvg(q), vars: { '--h': 3.33 + 3.3, '--c': 11.7 } };
  if (q.kind === 'area') {
    // caption (what to find), then the rectangle; answer below it
    const svg = areaSvg(q), [, wEm, hEm] = svg.match(/width:([\d.]+)em;height:([\d.]+)em/).map(Number);
    return { cls: 'frame', html: `<div class="cap">${q.cap}</div>${svg}`, vars: { '--h': hEm + 1.1 + 3.2, '--c': Math.max(wEm, 5, q.cap.length * 0.44) + 1.2 } };
  }
  if (q.kind === 'frac') {
    if (q.form === 'add') { // each fraction with its picture over it, signs between, then the answer bar
      const k = q.terms.length, w = k === 3 ? 2.4 : 3.2;
      const ds = q.ds || q.terms.map(() => q.d); // Add different: each its own bottom number, pictures cut to the bigger
      const row = q.terms.map((x, i) => `<span class="ft">${fracMini(x, ds[i], w, q.d)}${frHtml(x, ds[i])}</span>`).join(`<span class="op">${q.op}</span>`) + '<span class="op">=</span>';
      return { cls: 'frac', html: `<div class="fsum">${row}</div><div class="fbar"></div>`, vars: { '--h': w * 16 / 62 + 1.95 + 0.5 + 1.9 + 2.3, '--c': k * w + (k + 0.3) * 0.95 + 1.4 } };
    }
    if (q.form === 'simp' || q.form === 'mixed') { // Year 6: no picture, the fraction or sum big, "=", then the answer bar
      const row = q.from ? frHtml(...q.from) : q.mix.map(mixHtml).join(`<span class="op">${q.op}</span>`);
      const rw = q.from ? 1.4 : sumOf(q.mix.map(([w, , d]) => (w ? 0.7 : 0) + (d > 9 ? 1.4 : 0.8))) + (q.op ? 1.2 : 0);
      return { cls: 'frac', html: `<div class="cap">${q.cap}</div><div class="fsum">${row}<span class="op">=</span></div><div class="fbar"></div>`, vars: { '--h': 1.15 + 2.2 + 0.5 + 1.9 + 2.3, '--c': Math.max(rw + 1.2, q.cap.length * 0.42, 4) + 1.4 } };
    }
    if (q.form === 'chance') { // Chance, Year 6: the spinner or die, or the chances given, then the answer bar
      const rest = q.type === 'rest', pic = rest ? `<div class="fsum" style="gap:.35em">${q.nms.map((c, i) => `${swatch(c)}${i < 2 ? frHtml(...q.f[i]) : '<span class="op">?</span>'}`).join(' ')}</div>` : `<svg ${emBox([-31, -31, 62, 62], 0.058)}>${chanceThing(q.type, q.d, q.cols)}</svg>`;
      return { cls: 'frac', html: `<div class="cap">${q.cap}</div>${pic}<div class="fbar"></div>`, vars: { '--h': 1.15 + (rest ? 2.2 : 3.6) + 0.5 + 1.9 + 2.3, '--c': Math.max(rest ? 7.4 : 3.6, q.cap.length * 0.42, 4) + 1.4 } };
    }
    // the picture, then a short printed bar: top number above it, bottom number below
    const svg = fracSvg(q), [, wEm, hEm] = svg.match(/width:([\d.]+)em;height:([\d.]+)em/).map(Number);
    const cap = q.cap ? `<div class="cap">${q.cap}</div>` : '';
    return { cls: 'frac', html: `${cap}${svg}<div class="fbar"></div>`, vars: { '--h': hEm + (cap ? 1.15 : 0) + 0.5 + 1.9 + 2.3, '--c': Math.max(wEm, q.cap ? q.cap.length * 0.42 : 0, 4) + 1.4 } };
  }
  if (q.kind === 'fof') { // what to find, then the bar model; answer anywhere below
    const n = q.n || 1, f = q.pct ? `${q.pct}%` : frHtml(n, q.d), svg = fofSvg(q), ph = +svg.match(/height:([\d.]+)em/)[1];
    const cap = q.part ? `${f} of ${q.whole}` : q.pct && q.yr === 6 ? `${f} is ${n * q.k}. 100% is ?` : `${f} of the set is ${n * q.k}`;
    return { cls: 'frame', html: `<div class="cap">${cap}</div>${svg}`, vars: { '--h': 1.75 + 0.35 + ph + 3.2, '--c': 9.4 + 1.4 } };
  }
  // clocks and money: a picture (or the time in words), then the blank(s) to
  // write on: "__ o'clock", "__ : __", "$ __", "__ c" or "$ __ and __ c"
  if (q.kind === 'clock' || q.kind === 'money') {
    let pic, cap = '', capW = 0;
    if (q.kind === 'clock') {
      // Year 5: "24-hour time" above, the part of the day under the words, or above the face too
      pic = q.words ? `<div class="words">${q.period ? `<span>${q.words}<br>${q.period}</span>` : q.words}</div>` : clockSvg(q);
      if (q.period) { const c2 = q.words ? '24-hour time' : `${q.period}<br>24-hour time`; cap = `<div class="cap">${c2}</div>`; capW = Math.max(...c2.split('<br>').map(l => l.length)) * 0.42; }
    }
    else if (q.change) {
      const txt = q.sale ? (q.pays ? 'What do you pay?' : 'How much off?') : q.qty ? `Buy ${q.qty}. Change?` : q.total ? 'How much altogether?' : q.tags || q.ctags ? 'Buy them all. Change?' : 'Change?';
      cap = `<div class="cap">${txt}</div>`; capW = (q.sale ? 16 : txt.length) * 0.42; pic = changeSvg(q); // a sale pair prints at one size
    }
    else pic = moneySvg(q.items);
    const sz = pic.match(/width:([\d.]+)em;height:([\d.]+)em/);
    // words get the same room as a clock face, so every card prints the same size
    const [pw, ph] = sz ? [+sz[1], +sz[2]] : [Math.max(Math.max(q.words.length, (q.period || '').length) * 0.56, 4.4), 3.2];
    const capH = cap ? 1.1 + (cap.split('<br>').length - 1) * 0.85 : 0;
    const ln = '<span class="ln"></span>', u = t => `<span class="u">${t}</span>`;
    const [row, rw] = q.kind === 'clock'
      ? (q.two ? [ln + '<span class="sep">:</span>' + ln, 4.6] : [ln + u("o'clock"), 5.2])
      : q.unit === '$c' ? [u('$') + ln + '<span class="sep">and</span>' + ln + u('c'), 7.4]
      : q.unit === '$.' ? [u('$') + ln + '<span class="sep pt">.</span>' + ln, 5.6]
      : q.sale ? [u('$') + '<span class="ln w"></span>', 3.4] // room for three digits
      : q.unit === '$' ? [u('$') + ln, 2.8] : [ln + u('c'), 2.8];
    return { cls: 'pic2', html: `${cap}${pic}<div class="ans">${row}</div>`, anchor: q.two ? '.sep' : '.ln', vars: { '--h': ph + capH + 3.3, '--c': Math.max(pw, rw, capW) + 1.2 } };
  }
  // decimals: bars, a number line, a fraction or a sum, then "__ . __" round a printed point
  if (q.kind === 'dec') {
    let top, pw, ph = 3.2;
    if (q.form === 'bars' || q.form === 'line' || q.form === 'grid' || q.form === 'hline') {
      top = { bars: decBarsSvg, line: decLineSvg, grid: decGridSvg }[q.form]?.(q.v) || decHLineSvg(q);
      [, pw, ph] = top.match(/width:([\d.]+)em;height:([\d.]+)em/).map(Number);
    } else if (q.form === 'seq') { // a decimal pattern (Year 5): the hidden term is a box, then "☐ = __ . __"
      const txt = q.terms.join(', ');
      top = `<div class="words">${q.terms.map((v, i) => i === q.hide ? '<span class="bx"></span>' : v).join(', ')}</div>`;
      pw = txt.length * 0.56;
    } else {
      top = `<div class="words">${q.form === 'frac' ? `<span class="fr"><span>${q.n}</span><span>${q.d}</span></span>` : q.text}</div>`;
      pw = q.form === 'frac' ? (q.d === 1000 ? 2.9 : q.d === 100 ? 2.4 : 2) : q.text.length * 0.56;
    }
    // three places (Year 6): a longer line after the point
    const eq = q.form === 'frac' || q.form === 'expr' || q.form === 'seq', ln = '<span class="ln"></span>', ln2 = q.dp === 3 ? '<span class="ln w"></span>' : ln, more = q.dp === 3 ? 0.6 : 0;
    return {
      cls: 'pic2', anchor: '.sep',
      html: `${top}<div class="ans">${q.form === 'seq' ? '<span class="bx"></span>' : ''}${eq ? '<span class="u">=</span>' : ''}${ln}<span class="sep pt">.</span>${ln2}</div>`,
      vars: { '--h': ph + 3.3, '--c': Math.max(pw, (eq ? 5.6 + (q.form === 'seq' ? 1.2 : 0) : 4.9) + more) + 1.2 },
    };
  }
  // change units: "3 weeks", then "= ___ days", or two blanks "= __ h __ min"
  if (q.kind === 'unit') {
    const ln = '<span class="ln"></span>', u = t => `<span class="u">${t}</span>`;
    const eq = q.times ? '' : u('='); // How long? has no "="
    const [row, rw] = q.dp // Year 5: "= __ . __ m"; Year 6: a longer blank for three places
      ? [eq + ln + '<span class="sep pt">.</span>' + (q.dp === 3 ? '<span class="ln w"></span>' : ln) + u(q.unit), 0.6 + 1.9 * 2 + (q.dp === 3 ? 0.6 : 0) + 0.5 + q.unit.length * 0.45 + 0.45]
      : q.two
      ? [eq + ln + `<span class="sep">${q.u1}</span>` + ln + u(q.u2), 0.6 + 1.9 * 2 + (q.u1.length + 0.5) * 0.45 + q.u2.length * 0.45 + 0.6]
      : [eq + '<span class="ln w"></span>' + u(q.unit), 0.6 + 2.5 + q.unit.length * 0.45 + 0.45];
    // How long? (Clocks, Year 5): the question, then the two times on two lines
    const lines = q.times ? [`from ${q.times[0]}`, `to ${q.times[1]}`] : [q.text];
    const top = q.times ? `<div class="cap">How long?</div><div class="eq" style="text-align:center">${lines.join('<br>')}</div>` : `<div class="eq">${q.text}</div>`;
    return {
      cls: 'pic2', anchor: q.two ? '.sep' : '.ln',
      html: `${top}<div class="ans">${row}</div>`,
      vars: { '--h': (q.times ? 1.1 + 2.5 : 1.25) + 3.3, '--c': Math.max(...lines.map(l => l.length * 0.56), rw) + 1.2 },
    };
  }
  // graphs, shapes, rulers: the question, the picture, then "___" (and a unit)
  if (q.kind === 'graph' || q.kind === 'shape' || q.kind === 'ruler' || q.kind === 'prot') {
    const pic = { graph: graphSvg, shape: shapeSvg, ruler: rulerSvg, prot: protSvg }[q.kind](q);
    const [, pw, ph] = pic.match(/width:([\d.]+)em;height:([\d.]+)em/).map(Number);
    const capLen = q.capLen || q.cap.length, capLines = q.cap.split('<br>').length; // a long question takes two lines
    const ans = `<div class="ans"><span class="ln w"></span>${q.unit ? `<span class="u">${q.unit}</span>` : ''}</div>`;
    // Year 4 scales: "__ kg __ g" is too wide to go beside the dial
    if (q.two) return {
      cls: 'pic2', anchor: '.sep',
      html: `<div class="cap">${q.cap}</div>${pic}<div class="ans"><span class="ln"></span><span class="sep">${q.u1}</span><span class="ln w"></span><span class="u">${q.u2}</span></div>`, // grams have three digits
      vars: { '--h': ph + 1.1 + 3.3, '--c': Math.max(pw, 7) + 1.2 },
    };
    // the upright thermometer and the jug are tall and thin, the scales' dial tall too: the answer goes beside, so the picture can be bigger
    if (q.thermo || q.jug || q.dial) return { cls: 'pic2', anchor: '.ln', html: `<div class="cap">${q.cap}</div><div class="side">${pic}${ans}</div>`, vars: { '--h': ph + 1.1 + 0.4, '--c': pw + 0.7 + 3.6 + 1.2 } };
    return {
      cls: 'pic2', anchor: '.ln',
      html: `<div class="cap">${q.cap}</div>${pic}<div class="ans"><span class="ln w"></span>${q.unit ? `<span class="u">${q.unit}</span>` : ''}</div>`,
      vars: { '--h': ph + 1.1 + (capLines - 1) * 0.85 + 3.3, '--c': Math.max(pw, capLen * 0.44, 3.5) + 1.2 },
    };
  }
  // number pattern: the hidden term is a box, then "☐ = ___" like a missing number
  if (q.kind === 'seq') {
    const box = '<span class="bx"></span>', all = q.terms.join(', ').length, shown = q.terms.map((v, i) => i === q.hide ? box : negTxt(v));
    // six-digit terms (Year 5) are too small on one line: three terms, then two
    const two = all > 26, chars = two ? Math.max(q.terms.slice(0, 3).join(', ').length + 1, q.terms.slice(3).join(', ').length) : all;
    // below 0 (Year 5): the minus sign is printed before the line, she writes the size
    return {
      cls: 'miss',
      html: `<div class="eq">${two ? shown.slice(0, 3).join(', ') + ',<br>' + shown.slice(3).join(', ') : shown.join(', ')}</div><div class="al">${box}<span>=</span>${q.neg ? '<span>−</span>' : ''}<span class="wl"></span></div>`,
      vars: { '--d': Math.max(...q.terms.map(len)), '--h': two ? 6.5 : 5.4, '--c': chars * 0.56 + 1.6 },
    };
  }
  // balance: the equation with its box, then "☐ = ___"
  if (q.kind === 'bal') {
    const box = '<span class="bx"></span>', w = q.text.length * 0.5;
    // a long Year 5 equation (45000 + 27000 = ☐ + 30000) is too small on one line: break after "="
    if (q.text.length > 20 && !q.saw) {
      const [l, r] = q.text.split(' = ');
      return {
        cls: 'miss',
        html: `<div class="eq">${l.replace('☐', box)} =<br>${r.replace('☐', box)}</div><div class="al">${box}<span>=</span><span class="wl"></span></div>`,
        vars: { '--d': Math.max(...q.text.split(' ').map(s => /^\d+$/.test(s) ? s.length : 1)), '--h': 6.65, '--c': Math.max(l.length + 2, r.length) * 0.56 + 1.6 },
      };
    }
    // Year 1: a level see-saw under the equation, the two sides over its two ends
    const saw = q.saw ? `<svg class="saw" viewBox="0 0 ${w * 20} 16" style="width:${w}em;height:.8em"><line x1="3" y1="3" x2="${w * 20 - 3}" y2="3" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M${w * 10} 4.5L${w * 10 - 8} 15H${w * 10 + 8}z" fill="currentColor"/></svg>` : '';
    return {
      cls: 'miss',
      html: `<div class="eq">${q.text.replace('☐', box)}</div>${saw}<div class="al"${q.saw ? ' style="margin-top:1.1em"' : ''}>${box}<span>=</span><span class="wl"></span></div>`,
      vars: { '--d': Math.max(...q.text.split(' ').map(s => /^\d+$/.test(s) ? s.length : 1)), '--h': 5.4, '--c': q.text.length * 0.56 + 1.6 },
    };
  }
  // rounding: the number, "to the nearest 100", then a line; or a number line with an arrow, answer below
  if (q.kind === 'rnum') return {
    cls: 'miss',
    html: `<div class="eq">${q.n}</div><div class="cap">${q.cap}</div><div class="al">${q.pre ? `<span>${q.pre}</span>` : ''}<span class="wl"></span></div>`,
    vars: { '--d': Math.max(len(q.n), 2), '--h': 6.2, '--c': Math.max(len(q.n) * 0.62, q.cap.length * 0.34) + 1.6 },
  };
  if (q.kind === 'rline') { const svg = rlineSvg(q); return { cls: 'frame', html: `<div class="cap">${q.cap}</div>${svg}`, vars: { '--h': 4.67 + 1.1 + 3.2, '--c': +svg.match(/width:([\d.]+)em/)[1] + 1.23 } }; }
  // story sum: the words wrap, then "___ fish"
  if (q.kind === 'story') {
    // lines as the words wrap (about 16 characters a line), not just the length: long words wrap early
    let lines = 1, cur = 0;
    for (const w of q.text.split(' ')) { if (cur && cur + 1 + w.length > 16) { lines++; cur = w.length; } else cur += (cur ? 1 : 0) + w.length; }
    return {
      cls: 'story', anchor: '.wl',
      html: `<div class="st">${q.text}</div><div class="al"><span class="wl"></span><span class="u">${q.unit}</span></div>`,
      vars: { '--d': Math.max(2, len(q.ans)), '--h': lines * 1.2 + 3.3, '--c': 10.4 },
    };
  }
  // Splat: the total as a big numeral, ten frames with a blot over some dots; answer anywhere below
  if (q.kind === 'splat') {
    const svg = splatSvg(q), [, wEm, hEm] = svg.match(/width:([\d.]+)em;height:([\d.]+)em/).map(Number);
    // Years 2 and 3: "4 showing" on a second line
    const more = q.yr >= 2 ? `<br><b>${q.showing}</b> showing` : '';
    return { cls: 'frame', html: `<div class="cap"><b>${q.total}</b> altogether${more}</div>${svg}`, vars: { '--h': hEm + 2.3 + (more ? 1.7 : 0) + 3.2, '--c': Math.max(wEm, 6.4) + 1.2 } };
  }
  // Half of 8, A quarter of 12: the dots in groups with a dashed sharing line; answer anywhere below
  if (q.kind === 'share') {
    const svg = shareSvg(q), [, wEm, hEm] = svg.match(/width:([\d.]+)em;height:([\d.]+)em/).map(Number);
    // Year 2 "Half is 5": a second line asks for the whole
    const more = q.whole ? '.<br>Altogether?' : '';
    return { cls: 'frame', html: `<div class="cap">${q.cap}${more}</div>${svg}`, vars: { '--h': hEm + 1.1 + (more ? 1.2 : 0) + 3.2, '--c': Math.max(wEm, q.cap.length * 0.44, more ? 5.2 : 0) + 1.2 } };
  }
  // doubles and halves in Year 1: the words, then dots, answer anywhere below
  if (q.kind === 'dpic') {
    const svg = halvesSvg(q.n, q.dbl), [, wEm, hEm] = svg.match(/width:([\d.]+)em;height:([\d.]+)em/).map(Number);
    return { cls: 'frame', html: `<div class="cap">${q.cap}</div>${svg}`, vars: { '--h': hEm + 1.1 + 3.2, '--c': Math.max(wEm, 5) + 1.2 } };
  }
  // a line of words or numbers, then "= ___" to write on
  if (q.kind === 'expr') {
    // six-digit expanded form (Place value, Year 5) is too small on one line: split at the middle "+"
    const ps = q.text.split(' + '), two = q.text.length > 26 && ps.length > 2, h = Math.ceil(ps.length / 2);
    const lines = two ? [ps.slice(0, h).join(' + '), '+ ' + ps.slice(h).join(' + ')] : [q.text];
    return {
      cls: 'miss',
      html: `<div class="eq">${lines.join('<br>')}</div><div class="al"><span>=</span><span class="wl"></span></div>`,
      vars: { '--d': 3, '--h': two ? 6.5 : 5.4, '--c': Math.max(...lines.map(l => l.length)) * 0.56 + 1.6 },
    };
  }
  // Year 1 times and divide: the words, then bags of dots (or dots and empty bags); answer anywhere below
  if (q.kind === 'mgrp') {
    const svg = groupsSvg(q), [, wEm, hEm] = svg.match(/width:([\d.]+)em;height:([\d.]+)em/).map(Number);
    return { cls: 'frame', html: `<div class="cap">${q.cap}</div>${svg}`, vars: { '--h': hEm + 1.1 + 3.2, '--c': Math.max(wEm, q.cap.length * 0.44) + 1.2 } };
  }
  // How many?, Groups: two dice-style clusters in two colours, no ten frame
  if (q.kind === 'frame' && q.parts) return { cls: 'frame', html: clustersSvg(q.parts, q.cols), vars: { '--h': 2.5 + 3.2, '--c': 7 } };
  if (q.kind === 'frame' && q.form) {
    const svg = q.form === 'dice' ? dieSvg(q.dots) : q.form === 'hand' ? handSvg(q.dots) : q.form === 'things' ? scatterSvg(q) : joinSvg(q), [, w, h] = svg.match(/width:([\d.]+)em;height:([\d.]+)em/).map(Number);
    return { cls: 'frame', html: svg, vars: { '--h': h + 3.2, '--c': Math.max(7, w + 0.6) } };
  }
  if (q.kind === 'frame') {
    const svgs = q.frames === 2 ? frameSvg(Math.min(q.dots, 10), false) + frameSvg(Math.max(0, q.dots - 10), false) : frameSvg(q.dots, q.empty);
    // no line under the frames (Sam): she writes anywhere below them
    return { cls: 'frame', html: svgs, vars: { '--h': q.frames * 2.45 + 3.2, '--c': 7 } };
  }
  const d = Math.max(len(q.a), len(q.b), len(q.ans));
  const below = q.op === '*' && len(q.b) > 1 ? 1.1 * (len(q.b) + 1) + 0.3 : 1.7;
  return {
    cls: 'col',
    html: `<div class="row"><span></span><span>${q.a}</span></div><div class="row"><span>${SIGN[q.op]}</span><span>${q.b}</span></div><div class="rule"></div>`,
    vars: { '--d': d, '--h': 3.6 + below, '--c': (d + 1.2) * 0.62 + 1.6 },
  };
}
// what the card's speaker says
const WORD = { '+': 'plus', '-': 'take away', '*': 'times', '/': 'divided by' };
function cardSay(q) {
  if (q.kind === 'tap') return q.cells || q.quiet ? q.say : `${q.say} ${q.tiles.map(t => t.say || t.label).join(', ')}.`; // the question, then each tile in order (not every square of a grid)
  if (q.say) return q.say; // questions that carry their own words (patterns, stories, doubles, year sums)
  if (q.kind === 'col' || q.kind === 'div') return `${q.a} ${WORD[q.op]} ${q.b}`;
  if (q.kind === 'miss') return `${q.hide === 'a' ? 'what' : q.a} ${WORD[q.op]} ${q.hide === 'b' ? 'what' : q.b} makes ${q.c}?`;
  if (q.kind === 'bond') return q.hide === 'w' ? `${q.p} and ${q.q2} make what?` : `${q.w} is ${q.hide === 'p' ? q.q2 : q.p} and what?`;
  if (q.kind === 'clock') return q.words ? `${q.words}. Write the time.` : "What time is it?";
  if (q.kind === 'money') return !q.change ? 'How much money?'
    : q.sale ? `It costs ${moneyWords(q.price)}, with ${q.sale} percent off. ${q.pays ? 'What do you pay?' : 'How much off?'}`
    : q.qty ? `You buy ${q.qty}, at ${moneyWords(q.each * 100)} each. You pay ${moneyWords(q.pay)}. How much change?`
    : q.tags || q.ctags ? `You buy things that cost ${(q.ctags || q.tags.map(d => d * 100)).map(moneyWords).join(', ')}. ${q.total ? 'How much altogether?' : `You pay ${moneyWords(q.pay)}. How much change?`}`
    : `It costs ${moneyWords(q.price)}. You pay ${moneyWords(q.pay)}. How much change?`;
  return ACTS[act].say;
}
function layout(c) {
  const qv = c.el.querySelector('.qv'), m = qMarkup(c.q);
  qv.className = 'qv ' + m.cls; qv.innerHTML = m.html;
  for (const k in m.vars) qv.style.setProperty(k, m.vars[k]);
  c.pick = []; c.el.classList.toggle('tapc', c.q.kind === 'tap'); // tap cards: tiles, no writing
  c.anchorEl = m.anchor ? qv.querySelector(m.anchor)
    : m.cls === 'frame' ? qv.lastElementChild // bottom of the last ten frame
    : qv.querySelector({ div: '.dd', miss: '.wl', bond: '.hole', frac: '.fbar' }[m.cls] || '.rule');
}

// ---------- cards and writing ----------
let cards = [], cfg = null, sheetAct = null, sheetKey = '', sheetStart = null, sheetDone = false;
let playScreen = 'sheet', G = null; // G: the times grid in play
let penSeen = false; // once a stylus is used, ignore fingers and palms
const ro = new ResizeObserver(entries => { for (const en of entries) en.target._card && sizeCanvas(en.target._card); });

function makeSheet(c) {
  const whole = ACTS[act].sheet?.(c); // the activity makes its whole sheet (Order, and Money's Sale: pairs)
  if (whole) return whole;
  const seen = new Set(), qs = [];
  for (let i = 0; i < c.n; i++) {
    let q;
    for (let t = 0; t < 30; t++) { q = ACTS[act].make(c); if (!seen.has(qId(q))) break; }
    seen.add(qId(q)); qs.push(q);
  }
  return ACTS[act].order ? ACTS[act].order(qs) : qs;
}
function buildSheet(c) {
  cfg = c; sheetAct = act; playScreen = 'sheet';
  const sheet = $('#sheet');
  for (const k of cards) ro.unobserve(k.work);
  sheet.innerHTML = ''; sheet.dataset.n = c.n; sheet.scrollTop = 0;
  sheet.classList.toggle('tall', !!ACTS[act].tall); // Map: a 5 × 5 grid needs taller cards on a phone
  sheet.classList.toggle('wide', !!ACTS[act].wide); // Plot: 9 lines across need the whole width of a phone
  sheetKey = ACTS[act].key(c); sheetStart = null; sheetDone = false; lastResult = null;
  W.strokes = []; drawWork(); // a fresh working area for each sheet
  hideDone();
  sheet.hidden = false; // measured while laying out
  cards = makeSheet(c).map(q => {
    const el = $('#cardT').content.firstElementChild.cloneNode(true);
    const k = { q, el, work: el.querySelector('.work'), cv: el.querySelector('canvas'), strokes: [], tries: 0, first: null, timer: 0, ax: 0, ay: 0, F: 20 };
    layout(k);
    k.work._card = k;
    wirePad(k);
    // ages 4–6: every card has a speaker that reads that card's question
    const cs = el.querySelector('.cardsay');
    if (reads()) cs.onclick = () => say(cardSay(k.q)); else cs.remove();
    const how = howFor(q), sm = el.querySelector('.showme'); // only where one of the animations is about this very thing
    sm.hidden = !how; sm.onclick = () => openHow(how, q);
    el.querySelector('.undo').onclick = () => { k.strokes.pop(); draw(k); scheduleRead(k, 0); };
    el.querySelector('.clear').onclick = () => { k.strokes = []; draw(k); showRead(k, ''); };
    el.querySelector('.retry').onclick = () => {
      if (k.q.kind === 'tap') { k.pick = []; paintTap(k); showRead(k, ''); setState(k, 'writing'); return; } // clears the choice
      // keep the working, take away only the answer that was read
      const used = new Set(answerStrokes(k));
      k.strokes = k.strokes.filter(s => !used.has(s));
      draw(k); showRead(k, ''); setState(k, 'writing');
    };
    // She only finds out her first answer was right once she has the right
    // answer, so the claim is offered after a later try is marked right.
    el.querySelector('.override').onclick = () => {
      k.first = true; k.el.dataset.claim = '';
      k.el.querySelector('.read').innerHTML = `${k.q.ans} <span class="fixed">· right first time</span>`;
      updateScore();
    };
    sheet.appendChild(el); ro.observe(k.work);
    return k;
  });
  updateScore();
}

// Strokes are stored relative to the question: origin at the right end of the
// answer line (or the division bar), in units of the printed font size. So the
// writing stays lined up with the numbers when the screen rotates.
// where the anchor is now, and the printed font size
function measure(c) {
  const r = c.work.getBoundingClientRect(), ar = c.anchorEl.getBoundingClientRect();
  const F = parseFloat(getComputedStyle(c.el.querySelector('.qv')).fontSize) || 20;
  let ax, ay;
  if (c.q.kind === 'bond') { ax = (ar.left + ar.right) / 2 - r.left; ay = (ar.top + ar.bottom) / 2 - r.top; } // centre of the empty circle
  else if (c.q.two) { ax = (ar.left + ar.right) / 2 - r.left; ay = c.el.querySelector('.qv .ln').getBoundingClientRect().bottom - r.top; } // middle of ":" or "and", on the lines
  else { ax = ar.right - r.left; ay = (c.q.kind === 'div' ? ar.top : ar.bottom) - r.top; }
  return { r, F, ax, ay };
}
function sizeCanvas(c) {
  const dpr = window.devicePixelRatio || 1, m = measure(c);
  if (!m.r.width) return;
  c.w = m.r.width; c.h = m.r.height; c.F = m.F; c.ax = m.ax; c.ay = m.ay;
  c.cv.width = Math.round(m.r.width * dpr); c.cv.height = Math.round(m.r.height * dpr);
  draw(c);
}
// Measured again at every pen-down (Sam's device read nothing on Fractions,
// Clocks and Money, which all depend on where the printed lines are): if the
// card moved without a resize, her earlier strokes are kept where she wrote them.
function remeasure(c) {
  const m = measure(c);
  if (!m.r.width || (Math.abs(m.ax - c.ax) < 0.5 && Math.abs(m.ay - c.ay) < 0.5 && Math.abs(m.F - c.F) < 0.05)) return;
  for (const s of c.strokes) for (const p of s) { p[0] = (p[0] * c.F + c.ax - m.ax) / m.F; p[1] = (p[1] * c.F + c.ay - m.ay) / m.F; }
  sizeCanvas(c);
}
function draw(c) {
  if (!c.w) return;
  const g = c.cv.getContext('2d'), dpr = window.devicePixelRatio || 1, F = c.F;
  const X = x => c.ax + x * F, Y = y => c.ay + y * F;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, c.w, c.h);
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#111'; g.fillStyle = '#111';
  g.lineWidth = Math.max(2.5, F * 0.085);
  for (const s of c.strokes) {
    if (s.length === 1) { g.beginPath(); g.arc(X(s[0][0]), Y(s[0][1]), g.lineWidth / 2, 0, 7); g.fill(); continue; }
    g.beginPath(); g.moveTo(X(s[0][0]), Y(s[0][1]));
    for (let i = 1; i < s.length; i++) g.lineTo(X(s[i][0]), Y(s[i][1]));
    g.stroke();
  }
}
const paintTap = c => {
  if (c.q.tray) { // the tray shows what she has put in, biggest first, never the total
    const order = c.pick.map((i, k) => [i, k]).sort((a, b) => c.q.tiles[b[0]].v - c.q.tiles[a[0]].v);
    c.el.querySelector('.tray').innerHTML = order.map(([i, k]) => `<button class="tri" data-k="${k}">${moneySvg([c.q.tiles[i].v])}</button>`).join('');
    return;
  }
  for (const b of c.el.querySelectorAll('.tt')) b.setAttribute('aria-pressed', c.pick.includes(+b.dataset.i));
};
function wirePad(c) {
  let active = null, cur = null;
  const pt = e => { const r = c.work.getBoundingClientRect(); return [(e.clientX - r.left - c.ax) / c.F, (e.clientY - r.top - c.ay) / c.F]; };
  // tap cards: tapping a tile chooses it (another tap moves the choice; with
  // multi each tile turns on and off). Nothing is marked until Mark.
  c.work.addEventListener('click', e => {
    if (c.q.kind !== 'tap' || c.el.dataset.state !== 'writing') return;
    const tr = e.target.closest('.tri'); // tray (Money, Make it): tapping one in the tray takes it out
    if (tr && c.q.tray) { c.pick.splice(+tr.dataset.k, 1); paintTap(c); return; }
    if (e.target.closest('.pick20')) { chancePick(c); return; } // Chance, Try it: the 20 picks
    const t = e.target.closest('.tt');
    if (!t || (c.q.form === 'try' && !c.q.done)) return; // Try it: the tiles wait for the picks
    const i = +t.dataset.i;
    if (c.q.tiles[i].off) return; // Mirror: the given half can't be tapped
    if (sheetStart === null) sheetStart = Date.now();
    if (c.q.tray) { if (c.pick.length < TRAY_MAX) c.pick.push(i); paintTap(c); return; } // each tap drops one more in; nothing said, nothing added up
    c.pick = !c.q.multi ? [i] : c.pick.includes(i) ? c.pick.filter(x => x !== i) : [...c.pick, i];
    paintTap(c);
    if (reads()) say(c.q.tiles[i].say || c.q.tiles[i].label); // ages 4–6: a choice says what it is
  });
  c.work.addEventListener('pointerdown', e => {
    if (c.q.kind === 'tap') return;
    if (e.pointerType === 'pen') penSeen = true;
    if (penSeen && e.pointerType === 'touch') return;
    if (active !== null || c.el.dataset.state !== 'writing') return;
    e.preventDefault();
    if (sheetStart === null) sheetStart = Date.now();
    remeasure(c);
    active = e.pointerId; c.work.setPointerCapture(e.pointerId);
    cur = [pt(e)]; c.strokes.push(cur); clearTimeout(c.timer); draw(c);
  });
  c.work.addEventListener('pointermove', e => {
    if (e.pointerId !== active) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of (evs.length ? evs : [e])) cur.push(pt(ev));
    draw(c);
  });
  const end = e => {
    if (e.pointerId !== active) return;
    active = null; cur = null;
    scheduleRead(c, 500);
  };
  c.work.addEventListener('pointerup', end);
  c.work.addEventListener('pointercancel', end);
}

// ---------- working area ----------
// Sam: a plain page to work things out, opened from "Working" in the header:
// the bottom third in portrait, the right third in landscape; Hide collapses it.
// Nothing on it is read or marked. It empties with each new sheet. Strokes are
// kept in pixels from its top-left corner.
const W = { strokes: [], open: store.get('sums2-working', false), w: 0, h: 0 };
function applyWorking() {
  const on = W.open && screen === 'sheet';
  $('#workPanel').hidden = !on;
  document.body.classList.toggle('working', on);
  $('#workBtn').setAttribute('aria-pressed', on);
  if (on) requestAnimationFrame(sizeWork);
}
function setWorking(open) { W.open = open; store.set('sums2-working', open); applyWorking(); }
function sizeWork() {
  const cv = $('#wCanvas'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  if (!r.width) return;
  W.w = r.width; W.h = r.height;
  cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
  drawWork();
}
function drawWork() {
  const cv = $('#wCanvas'), g = cv.getContext('2d'), dpr = window.devicePixelRatio || 1;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W.w, W.h);
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = '#111'; g.lineWidth = 3;
  for (const s of W.strokes) {
    if (s.length === 1) { g.beginPath(); g.arc(s[0][0], s[0][1], 1.5, 0, 7); g.fill(); continue; }
    g.beginPath(); g.moveTo(s[0][0], s[0][1]);
    for (let i = 1; i < s.length; i++) g.lineTo(s[i][0], s[i][1]);
    g.stroke();
  }
}
$('#workBtn').onclick = () => setWorking(!W.open);
$('#wHide').onclick = () => setWorking(false);
$('#wUndo').onclick = () => { W.strokes.pop(); drawWork(); };
$('#wClear').onclick = () => { W.strokes = []; drawWork(); };
new ResizeObserver(() => { if (!$('#workPanel').hidden) sizeWork(); }).observe($('#wCanvas'));
(() => {
  const cv = $('#wCanvas');
  let active = null, cur = null;
  const pt = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => {
    if (e.pointerType === 'pen') penSeen = true;
    if ((penSeen && e.pointerType === 'touch') || active !== null) return;
    e.preventDefault();
    active = e.pointerId; cv.setPointerCapture(e.pointerId);
    cur = [pt(e)]; W.strokes.push(cur); drawWork();
  });
  cv.addEventListener('pointermove', e => {
    if (e.pointerId !== active) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of (evs.length ? evs : [e])) cur.push(pt(ev));
    drawWork();
  });
  const end = e => { if (e.pointerId === active) { active = null; cur = null; } };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
})();

// Which strokes are the answer? Below the line for + − × and ten frames, above
// the bar for ÷, on the line (or in the box) for missing numbers. Ruled lines are ignored, and
// if there are several rows (long multiplication working) only the row
// nearest the bottom counts.
function inZone(kind, cx, cy) {
  if (kind === 'bond') return Math.hypot(cx, cy) < 1.9; // in (or spilling out of) the empty circle, radius 1
  if (kind === 'div') return cy < 0;
  // on the line, in the box in the sum, or a bit low under the line: all of it
  // is hers (the bottom row wins if there is more than one)
  if (['miss', 'expr', 'clock', 'money', 'seq', 'story', 'graph', 'shape', 'ruler', 'prot', 'bal', 'rnum', 'unit'].includes(kind)) return true;
  return cy > 0;
}
// Any card with writing on it gets marked (Sam): if nothing is in the answer
// place, read whatever she wrote rather than skipping the card.
function answerStrokes(c) {
  if (c.q.kind === 'frac') return fracParts(c).flat();
  if (c.q.two) return twoParts(c).flat();
  const all = [], items = [];
  for (const s of c.strokes) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [x, y] of s) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (x1 - x0 > 1.4 && y1 - y0 < (x1 - x0) * 0.25) continue; // a ruled line
    const it = { s, y0, y1 };
    all.push(it);
    if (inZone(c.q.kind, (x0 + x1) / 2, (y0 + y1) / 2)) items.push(it);
  }
  if (!items.length) items.push(...all);
  items.sort((p, q) => p.y0 - q.y0);
  const rows = [];
  for (const it of items) {
    const r = rows[rows.length - 1];
    if (r && it.y0 < r.y1 - 0.05) { r.y1 = Math.max(r.y1, it.y1); r.s.push(it.s); }
    else rows.push({ y1: it.y1, s: [it.s] });
  }
  return rows.length ? rows[rows.length - 1].s : [];
}
// Fractions have two answers: the top number above the printed bar and the
// bottom number below it. Writing high up on the picture (counting marks) is ignored.
// Sam found it missed real writing, so it is forgiving: a big top number may
// reach up into the picture (only marks entirely on the picture are ignored),
// and if everything ends up on one side of the printed bar it looks for her own
// way of writing it: her own fraction line, a slash ("3/4" across), or two
// numbers stacked with a gap. Returns [top, bottom, her line or slash].
function fracParts(c) {
  const items = [], lines = [], high = [];
  for (const s of c.strokes) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [x, y] of s) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const it = { s, x0, x1, y0, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
    if (x1 - x0 > 1.4 && y1 - y0 < (x1 - x0) * 0.25) { lines.push(it); continue; } // a line she drew
    (y1 < -1.9 ? high : items).push(it); // entirely up on the picture: counting marks, unless...
  }
  // ...it is part of a big digit: it lines up with writing that reaches down out of the picture
  for (const it of high) if (items.some(i => i.y0 < -1.9 && i.x0 < it.x1 && it.x0 < i.x1)) items.push(it);
  if (!items.length) items.push(...high); // never ignore all her writing
  const S = a => a.map(i => i.s);
  const top = items.filter(i => i.cy < 0), bot = items.filter(i => i.cy >= 0);
  if ((top.length && bot.length) || items.length < 2) return [S(top), S(bot), []];
  // 1. her own fraction line with writing above and below it
  for (const L of lines.sort((p, q) => (q.x1 - q.x0) - (p.x1 - p.x0))) {
    const ly = L.cy, up = items.filter(i => i.cy < ly), dn = items.filter(i => i.cy >= ly);
    if (up.length && dn.length) return [S(up), S(dn), [L.s]];
  }
  // 2. two rows, one above the other, with a clear gap between
  const byY = [...items].sort((p, q) => p.cy - q.cy);
  let best = null;
  for (let k = 1; k < byY.length; k++) {
    const gap = Math.min(...byY.slice(k).map(i => i.y0)) - Math.max(...byY.slice(0, k).map(i => i.y1));
    if (gap > 0.15 && (!best || gap > best.gap)) best = { gap, k };
  }
  if (best) return [S(byY.slice(0, best.k)), S(byY.slice(best.k)), []];
  // 3. a slash: a straight stroke leaning right (bottom-left to top-right), writing on both sides
  const h = Math.max(...items.map(i => i.y1 - i.y0));
  for (const it of items) {
    const w = it.x1 - it.x0, ht = it.y1 - it.y0, a = it.s[0], b = it.s[it.s.length - 1];
    if (ht < 0.5 * h || w < 0.2 * ht || w > 1.3 * ht || (b[0] - a[0]) * (b[1] - a[1]) >= 0) continue;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]); // straight: every point near the line from start to end
    if (it.s.some(([x, y]) => Math.abs((b[0] - a[0]) * (a[1] - y) - (a[0] - x) * (b[1] - a[1])) / len > 0.12 * len)) continue;
    const rest = items.filter(i => i !== it), l = rest.filter(i => i.cx < it.cx), r = rest.filter(i => i.cx >= it.cx);
    if (l.length && r.length) return [S(l), S(r), [it.s]];
  }
  return [S(top), S(bot), []];
}
// Strokes grouped into digits (strokes that overlap side to side are one
// digit), left to right: { s: [strokes], x0, x1, y0, y1, cx, h }
function digitClusters(items) {
  const cl = [];
  for (const it of [...items].sort((p, q) => p.x0 - q.x0)) {
    const k = cl.find(g => Math.min(g.x1, it.x1) - Math.max(g.x0, it.x0) > 0.3 * Math.min(g.x1 - g.x0, it.x1 - it.x0, 1e9) || (it.x0 >= g.x0 && it.x1 <= g.x1));
    if (k) { k.s.push(it.s); k.x0 = Math.min(k.x0, it.x0); k.x1 = Math.max(k.x1, it.x1); k.y0 = Math.min(k.y0, it.y0); k.y1 = Math.max(k.y1, it.y1); }
    else cl.push({ s: [it.s], x0: it.x0, x1: it.x1, y0: it.y0, y1: it.y1 });
  }
  for (const g of cl) { g.cx = (g.x0 + g.x1) / 2; g.h = g.y1 - g.y0; }
  return cl.sort((p, q) => p.cx - q.cx);
}
const strokeBox = s => {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y] of s) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return { s, x0, x1, y0, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
};
const median = a => { const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
// money: a "$" before the dollars is taller than her digits, a "c" after the
// cents is smaller; drop them when there are digits beside them
function dropMoneySigns(cl, first, last) {
  if (first && cl.length > 1 && cl[0].h > 1.25 * median(cl.slice(1).map(g => g.h))) cl = cl.slice(1);
  if (last && cl.length > 1 && cl[cl.length - 1].h < 0.7 * median(cl.slice(0, -1).map(g => g.h))) cl = cl.slice(0, -1);
  return cl;
}
// Two blanks ("3 : 15", "$2 and 50 c"): the first number left of the ":" or
// "and", the second right of it. Sam found real writing was missed, so it is
// forgiving: dots (her own colon or point) are not digits, writing up on the
// picture is ignored unless it lines up with a digit below, and if both numbers
// end up on one side it splits them by her own colon or point, or else takes
// the last two digits as the minutes / cents. Returns [first, second, dots].
function twoParts(c) {
  const items = [], high = [], dots = [];
  for (const s of c.strokes) {
    const it = strokeBox(s), w = it.x1 - it.x0, h = it.y1 - it.y0;
    if (w > 1.4 && h < w * 0.25) continue; // a line she drew
    if (Math.max(w, h) < 0.3) { dots.push(it); continue; } // a dot: her colon or point
    (it.y1 < -2.4 ? high : items).push(it); // on the clock or the coins...
  }
  for (const it of high) if (items.some(i => i.y0 < -2.4 && i.x0 < it.x1 && it.x0 < i.x1)) items.push(it); // ...unless part of a big digit
  // long division with a remainder: working under the bar is not the answer
  if (c.q.rem) { const low = items.filter(i => i.cy > 0.3); if (low.length < items.length) items.splice(0, items.length, ...items.filter(i => i.cy <= 0.3)); }
  if (!items.length) items.push(...high); // never ignore all her writing
  if (!items.length && dots.length) items.push(...dots.splice(0)); // tiny writing is still writing
  const cl = digitClusters(items), money = c.q.kind === 'money';
  let left = cl.filter(g => g.cx < 0), right = cl.filter(g => g.cx >= 0);
  // a remainder of 0 can be left out: everything left of the "r" is the answer
  // and ".47" (nothing before the point, no more digits after it than places) stays as written
  if ((!left.length || !right.length) && cl.length >= 2 && !(c.q.rem && !right.length) && !(c.q.dp && !left.length && right.length <= c.q.dp)) {
    const dx = dots.length ? dots.reduce((a, d) => a + d.cx, 0) / dots.length : null;
    if (dx !== null && cl.some(g => g.cx < dx) && cl.some(g => g.cx > dx)) { left = cl.filter(g => g.cx < dx); right = cl.filter(g => g.cx > dx); }
    else {
      const all = money ? dropMoneySigns(cl, true, !c.q.dp) : cl;
      const k = c.q.dp ? Math.max(1, all.length - c.q.dp) : all.length >= 3 ? all.length - 2 : 1; // decimals: the last digit(s) are after the point
      left = all.slice(0, k); right = all.slice(k);
    }
  }
  if (money) { left = dropMoneySigns(left, true, false); right = dropMoneySigns(right, false, !c.q.dp); } // "$ __ . __" has no "c" after it
  const flat = gs => gs.flatMap(g => g.s);
  return [flat(left), flat(right), dots.map(d => d.s)];
}
// Read a card and check it: { text shown under the card, ok, backwards digits }
function readAnswer(c) {
  if (c.q.tray) { // Money, Make it: any coins and notes that add up to it
    const total = sumOf(c.pick.map(i => c.q.tiles[i].v));
    return { text: c.pick.map(i => c.q.tiles[i].label).join(' '), ok: c.pick.length > 0 && total === c.q.target, backwards: [] };
  }
  if (c.q.kind === 'tap') { // the chosen tile (with multi: all the right ones and no others)
    const want = [].concat(c.q.right), p = [...c.pick].sort((x, y) => x - y);
    // q.any (Chance, Try it): a tie for most, so any one of the right tiles is right
    const ok = c.q.any ? p.length === 1 && want.includes(p[0]) : p.length === want.length && want.every(i => p.includes(i));
    return { text: p.map(i => c.q.tiles[i].label).join(' '), ok, backwards: [] };
  }
  if (c.q.two) {
    const [l, r] = twoParts(c);
    if (!l.length && !r.length) return { text: '', ok: false, backwards: [] };
    const a = SumsDigits.readNumber(l, 1.1), b = SumsDigits.readNumber(r, 1.1), bw = [...a.backwards, ...b.backwards];
    if (c.q.dp) { // decimals: after the point, digits keep their places (1.05 is not 1.5) but trailing zeros don't matter (0.5 = 0.50); ".7" is 0.7
      const want = String(c.q.parts[1]).padStart(c.q.dp, '0').replace(/0+$/, '');
      const ok = b.text !== '' && b.text.replace(/0+$/, '') === want && (a.text === '' ? c.q.parts[0] === 0 : +a.text === c.q.parts[0]);
      return { text: `${c.q.kind === 'money' ? '$' : ''}${a.text}.${b.text || '?'}`, ok, backwards: bw };
    }
    // a remainder of 0 may be left empty
    const ok = a.text !== '' && (b.text !== '' ? +b.text === c.q.parts[1] : c.q.rem && c.q.parts[1] === 0) && +a.text === c.q.parts[0];
    const A = a.text || '?', B = b.text || '?';
    if (c.q.rem) return { text: b.text ? `${A} r ${B}` : A, ok, backwards: bw };
    const text = c.q.kind === 'clock' ? `${A}:${b.text ? B.padStart(2, '0') : B}` : c.q.u1 ? `${A} ${c.q.u1} ${B} ${c.q.u2}` : `$${A} and ${B}c`;
    return { text, ok, backwards: bw };
  }
  if (c.q.kind === 'frac') {
    const [t, b] = fracParts(c);
    if (!t.length && !b.length) return { text: '', ok: false, backwards: [] };
    const rn = SumsDigits.readNumber(t, 1.1), rd = SumsDigits.readNumber(b, 1.1);
    const N = +rn.text, D = +rd.text;
    // any equal fraction counts: 1/2 for two quarters shaded (not in Simplest form)
    const ok = rn.text !== '' && rd.text !== '' && D > 0 && N * c.q.d === c.q.n * D && (!c.q.exact || D === c.q.d);
    return { text: `${rn.text || '?'}/${rd.text || '?'}`, ok, backwards: [...rn.backwards, ...rd.backwards] };
  }
  let strokes = answerStrokes(c);
  if (c.q.kind === 'clock' || c.q.kind === 'money') {
    // single blanks on clocks and money: no dots ("3:00"), no "$" or "c"
    let its = strokes.map(strokeBox).filter(it => Math.max(it.x1 - it.x0, it.y1 - it.y0) >= 0.3);
    if (!its.length) its = strokes.map(strokeBox); // never ignore all her writing
    let cl = digitClusters(its);
    if (c.q.kind === 'money') cl = dropMoneySigns(cl, true, true);
    strokes = cl.flatMap(g => g.s);
  }
  const r = SumsDigits.readNumber(strokes, 1.1);
  let text = r.text;
  if (c.q.kind === 'clock' && /^\d{1,2}00$/.test(text)) text = text.slice(0, -2); // "3:00" written for 3 o'clock
  if (c.q.neg) return { text: text && `−${text}`, ok: text !== '' && -text === c.q.ans, backwards: r.backwards }; // the minus is printed
  return { text, ok: text !== '' && +text === c.q.ans, backwards: r.backwards };
}
function read(c) { return readAnswer(c).text; }
// if reading ever fails, say so on the card instead of showing nothing
function safeRead(c) { try { return read(c); } catch (e) { return `? (${e.name}: ${String(e.message).slice(0, 40)})`; } }
function scheduleRead(c, ms) { clearTimeout(c.timer); c.timer = setTimeout(() => showRead(c, safeRead(c)), ms); }
function showRead(c, t) { c.el.querySelector('.read').textContent = t; }
function setState(c, s) { c.el.dataset.state = s; c.el.querySelector('.mark').textContent = s === 'right' ? '✓' : s === 'wrong' ? '✗' : ''; }

// ---------- marking ----------
let lastResult = null;
function mark() {
  if (sheetDone) { buildSheet(cfg); return; }
  const backwards = new Set();
  for (const c of cards) {
    if (c.el.dataset.state !== 'writing') continue;
    clearTimeout(c.timer);
    let r;
    try { r = readAnswer(c); } catch (e) { showRead(c, safeRead(c)); continue; }
    const t = r.text, tap = c.q.kind === 'tap';
    showRead(c, tap ? '' : t); // a tapped tile shows on the card itself
    if (!t) continue;
    c.tries++;
    const ok = r.ok;
    if (c.tries === 1) { c.first = ok; c.firstRead = t; }
    setState(c, ok ? 'right' : 'wrong');
    let note = '';
    // (nothing is read on a tap card, so it gets no "I was right the first time")
    if (ok && c.first === false && !tap) { c.el.dataset.claim = '1'; note += ` · first read ${c.firstRead}`; }
    // a backwards digit still counts: show it mirrored next to the right way round
    if (ok && r.backwards.length) {
      const ds = [...new Set(r.backwards)];
      ds.forEach(d => backwards.add(d));
      note += ' · ' + ds.map(d => `<span class="flipd">${d}</span>→${d}`).join(' ');
    }
    if (note) c.el.querySelector('.read').innerHTML = `${t} <span class="fixed">${note}</span>`;
  }
  if (backwards.size && reads()) {
    const ds = [...backwards];
    say(`Well done. Watch out, your ${ds.join(' and your ')} ${ds.length > 1 ? 'are' : 'is'} backwards.`);
  }
  updateScore();
}
function updateScore() {
  const done = cards.filter(c => c.first !== null).length;
  const right = cards.filter(c => c.first === true).length;
  const all = cards.length > 0 && cards.every(c => c.el.dataset.state === 'right');
  if (all && !sheetDone) {
    sheetDone = true;
    const ms = Date.now() - (sheetStart || Date.now());
    lastResult = { ms, ...saveResult(sheetKey, ms, right, cards.length) };
    queueDone(lastResult, right, cards.length);
  } else if (sheetDone && lastResult && lastResult.first !== right) {
    // "I was right the first time" tapped after the sheet was finished
    const r = loadRec(lastResult.player), h = r.history.find(x => x.t === lastResult.t);
    if (h) { h.first = right; store.set(recKey(lastResult.player), r); }
    lastResult.first = right;
  }
  let html = done ? `<span class="wide">First try </span><b>${right}</b>/${cards.length}` : '';
  if (sheetDone && lastResult) {
    const L = lastResult;
    html += ` · <b>${fmtTime(L.ms)}</b>` + (L.isBest && L.hadPrev ? ' New best!' : L.isBest ? '' : ` <span class="wide">(best ${fmtTime(L.best)})</span>`);
  }
  $('#score').innerHTML = html;
  $('#markBtn').textContent = sheetDone ? 'New sheet' : 'Mark';
}
$('#markBtn').onclick = () => screen === 'grid' ? startGrid(cfg) : mark();

// ---------- times grid ----------
// 1..N across the top and down the side; only one triangle of cells (row ≤
// column), so 6 × 7 and 7 × 6 are the same cell. A number appears; she drags
// it (or taps a cell) to where it goes. Any empty cell with that product counts
// (12 fits 2 × 6, 3 × 4 and 1 × 12). Cells outside her chosen tables are grey.
function startGrid(c) {
  cfg = c; sheetAct = act; playScreen = 'grid';
  hideDone();
  sheetKey = ACTS[act].key(c);
  const N = c.upto, inTables = (r, k) => c.tables.includes(r) || c.tables.includes(k);
  const box = $('#tGrid');
  let html = '<div class="gh">×</div>';
  for (let k = 1; k <= N; k++) html += `<div class="gh" data-col="${k}">${k}</div>`;
  for (let r = 1; r <= N; r++) {
    html += `<div class="gh" data-row="${r}">${r}</div>`;
    for (let k = 1; k <= N; k++) {
      if (k < r) html += '<div></div>';
      else html += `<div class="gc${inTables(r, k) ? '' : ' off'}" data-r="${r}" data-c="${k}"></div>`;
    }
  }
  box.innerHTML = html;
  box.style.setProperty('--n', N + 1);
  const open = [...box.querySelectorAll('.gc:not(.off)')];
  G = { N, total: c.count ? Math.min(c.count, open.length) : open.length, placed: 0, first: 0, tries: 0, value: 0, start: null, done: false };
  $('#gTile').hidden = false; $('#gHint').hidden = false;
  sizeGrid(); nextNumber(); updateGridScore();
  show('grid');
}
// cells as big as the screen allows, tile beside (landscape) or above (portrait)
function sizeGrid() {
  if (!G) return;
  const p = $('#gridS'), portrait = innerHeight > innerWidth;
  const w = p.clientWidth - 24 - (portrait ? 0 : 130), h = p.clientHeight - 24 - (portrait ? 110 : 0);
  $('#tGrid').style.setProperty('--cell', Math.max(18, Math.floor(Math.min(w, h) / (G.N + 1))) + 'px');
}
addEventListener('resize', () => { if (screen === 'grid') sizeGrid(); });
function nextNumber() {
  const empty = [...document.querySelectorAll('#tGrid .gc:not(.off):not(.done)')];
  if (G.placed >= G.total || !empty.length) return finishGrid();
  const t = pickOne(empty);
  G.value = +t.dataset.r * +t.dataset.c; G.tries = 0;
  $('#gTile').textContent = G.value;
}
function updateGridScore() {
  $('#gCount').textContent = `${G.placed} of ${G.total}`;
  let html = G.placed ? `<span class="wide">First try </span><b>${G.first}</b>/${G.total}` : '';
  if (G.done && G.result) {
    const L = G.result;
    html += ` · <b>${fmtTime(L.ms)}</b>` + (L.isBest && L.hadPrev ? ' New best!' : L.isBest ? '' : ` <span class="wide">(best ${fmtTime(L.best)})</span>`);
  }
  $('#score').innerHTML = html;
}
function dropOn(cell) {
  if (!G || G.done || !cell || !cell.classList.contains('gc') || cell.classList.contains('off') || cell.classList.contains('done')) return false;
  if (G.start === null) G.start = Date.now();
  if (+cell.dataset.r * +cell.dataset.c === G.value) {
    cell.textContent = G.value; cell.classList.add('done');
    if (G.tries === 0) G.first++;
    G.placed++; updateGridScore(); nextNumber();
    return true;
  }
  G.tries++;
  cell.classList.add('bad'); setTimeout(() => cell.classList.remove('bad'), 600);
  return false;
}
function finishGrid() {
  G.done = true;
  const ms = Date.now() - (G.start || Date.now());
  G.result = { ms, ...saveResult(sheetKey, ms, G.first, G.total) };
  $('#gTile').hidden = true; $('#gHint').hidden = true;
  $('#markBtn').textContent = 'New grid';
  updateGridScore(); show('grid');
  queueDone(G.result, G.first, G.total);
}

// ---------- finished: a kapow and an obvious next step (Sam) ----------
// Shown a moment after the last card turns green, over the sheet (the header
// stays usable). Another sheet / Harder: Year N (where there is one) / Choose
// something else, and "Look at my sheet" to close it and see the marks.
let doneTimer = 0;
function queueDone(res, first, n) {
  clearTimeout(doneTimer);
  const forAct = act, forPlay = playScreen;
  doneTimer = setTimeout(() => { if (act === forAct && screen === forPlay) showDone(res, first, n); }, 700);
}
function showDone(res, first, n) {
  const perfect = first === n;
  $('#dTitle').textContent = perfect ? 'Perfect!' : 'All done!';
  $('#dStats').innerHTML = `<div class="dTime">${fmtTime(res.ms)}</div>`
    + `<div>First try <b>${first}</b> of ${n}</div>`
    + (res.isBest && res.hadPrev ? '<div class="dBest">New best!</div>' : !res.isBest ? `<div class="faint">Best ${fmtTime(res.best)}</div>` : '');
  // a jump of more than two years (Number lines, 0 to 3) is not offered
  const up = (cfg && yearsOf(act).filter(y => y > cfg.yr && y - cfg.yr < 3).sort((a, b) => a - b)[0]) || 0; // the next year it has (Years 1 and 4 only: 1 → 4)
  $('#dUp').hidden = !up; $('#dUp').dataset.yr = up; $('#dUp').textContent = `Harder: Year ${up}`;
  $('#dAgain').textContent = playScreen === 'grid' ? 'Another grid' : 'Another sheet';
  // a little burst of block colours from behind the tick
  $('#dBurst').innerHTML = range(0, 11).map(i => {
    const a = i * Math.PI / 6, d = 70 + (i % 3) * 18;
    return `<i style="--x:${(Math.cos(a) * d).toFixed(0)}px;--y:${(Math.sin(a) * d).toFixed(0)}px;background:${Object.values(BLOCK)[i % 5]};border-radius:${i % 2 ? '50%' : '2px'}"></i>`;
  }).join('');
  $('#doneS').hidden = false;
  if (reads()) say(perfect ? 'Perfect! Well done.' : 'All done! Well done.');
}
const hideDone = () => { clearTimeout(doneTimer); $('#doneS').hidden = true; };
$('#dAgain').onclick = () => { hideDone(); if (playScreen === 'grid') startGrid(cfg); else { buildSheet(cfg); show('sheet'); } };
$('#dUp').onclick = () => {
  const c = { ...loadCfg(act), yr: +$('#dUp').dataset.yr };
  store.set(cfgStoreKey(act), c); hideDone();
  if (ACTS[act].grid) startGrid(loadCfg(act)); else { buildSheet(loadCfg(act)); show('sheet'); }
};
$('#dHome').onclick = () => { hideDone(); goHome(); };
$('#dLook').onclick = hideDone;
// tap a cell
$('#tGrid').addEventListener('click', e => dropOn(e.target.closest('.gc')));
// drag the tile; the row and column under it light up
(() => {
  const tile = $('#gTile');
  let drag = null, hover = null;
  const light = cell => {
    for (const el of document.querySelectorAll('#tGrid .lit, #tGrid .hover')) el.classList.remove('lit', 'hover');
    hover = cell && cell.classList.contains('gc') && !cell.classList.contains('off') ? cell : null;
    if (!hover) return;
    hover.classList.add('hover');
    for (const el of document.querySelectorAll(`#tGrid [data-row="${hover.dataset.r}"], #tGrid [data-col="${hover.dataset.c}"]`)) el.classList.add('lit');
  };
  tile.addEventListener('pointerdown', e => {
    if (!G || G.done) return;
    e.preventDefault();
    if (G.start === null) G.start = Date.now();
    const r = tile.getBoundingClientRect();
    drag = { id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top };
    tile.setPointerCapture(e.pointerId);
    tile.classList.add('dragging');
    tile.style.left = r.left + 'px'; tile.style.top = r.top + 'px';
  });
  tile.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    tile.style.left = (e.clientX - drag.dx) + 'px'; tile.style.top = (e.clientY - drag.dy) + 'px';
    const el = document.elementFromPoint(e.clientX, e.clientY);
    light(el && el.closest('.gc'));
  });
  const end = e => {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    tile.classList.remove('dragging'); tile.style.left = tile.style.top = '';
    const target = hover; light(null);
    if (target) dropOn(target);
  };
  tile.addEventListener('pointerup', end);
  tile.addEventListener('pointercancel', end);
})();

// ---------- links from /sums/review/ ----------
// ?act=ruler&yr=4&kinds=thermo opens that activity's setup with those choices picked
// (not saved until Start), after a name is chosen. Unknown keys and values are ignored.
let LINK = (() => {
  const p = new URLSearchParams(location.search), a = p.get('act');
  if (!a || !Object.hasOwn(ACTS, a)) return null;
  const over = {};
  for (const [k, v] of p) if (k !== 'act') over[k] = v.includes(',') || k === 'kinds' ? v.split(',').map(optVal) : optVal(v);
  return { act: a, over };
})();
function openLink() {
  const L = LINK; LINK = null;
  try { history.replaceState(null, '', location.pathname); } catch (e) {}
  act = L.act;
  if (pageYears().includes(L.over.yr)) view = L.over.yr;
  if (ACTS[act].setup === 'none') { buildSheet(loadCfg(act)); show('sheet'); if (reads()) say(sheetSay()); return; }
  goSetup();
  for (const o of ACTS[act].options || []) {
    if (!(o.key in L.over)) continue;
    const ok = o.values.map(v => Array.isArray(v) ? v[0] : v), want = [].concat(L.over[o.key]).filter(v => ok.includes(v));
    if (want.length) draft[o.key] = o.multi ? want : want[0];
  }
  if (countsOf(act).includes(L.over.n)) draft.n = L.over.n;
  syncOpts();
  if (reads()) say('Choose, then press Start.');
}

// ---------- what a problem report sends (report.js) ----------
// No names: year, activity, settings, and on a sheet each card's question, what was read and the writing.
window.sumsReportContext = () => {
  const round = s => s.map(p => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100]);
  const playing = screen === 'sheet' || screen === 'grid';
  const out = { where: `Sums2: ${screen}${act && screen !== 'home' && screen !== 'names' ? ' · ' + ACTS[act].name : ''}`, screen, year, view, act };
  if (screen === 'setup' && draft) out.settings = draft;
  if (playing) out.settings = cfg;
  if (screen === 'sheet') out.cards = cards.map((k, i) => ({
    n: i + 1, q: k.q, state: k.el.dataset.state, read: k.el.querySelector('.read').textContent, tries: k.tries, first: k.first,
    pick: k.pick, strokes: k.q.kind === 'tap' ? undefined : k.strokes.map(round),
  }));
  if (screen === 'grid' && G) out.grid = G;
  return out;
};

// ---------- "Show me": short animations of how it works ----------
// After Sam's own "Double one, halve the other": a few steps, each waiting for her to tap
// (Next, or anywhere on the page). × and ÷ have several methods to switch between. Offered on a card that was marked wrong, on the setup
// page, and in sums2 under a sheet that is new to her. ALWAYS other numbers than the
// card's, with another answer, so the answer is still never shown.
//
// A scene is { eq, caps, box, items, rot?, ms? }. Each item is a bit of svg with one
// state per step in k: { x, y, o (opacity), f (fill), at: [from, to] (its part of the
// step's time; ax and ay for one direction only) }; null means "as before". Everything between steps is worked out, so
// Back plays the same thing the other way.
const HOW_NAME = { split: 'Split it up', near: 'Use a nearby ten', half: 'Double and halve', share: 'Share it out', divs: 'Split it up', ten: 'Make ten first', carry: 'Make a new ten', brk: 'Break up a ten', bal: 'Keep it balanced',
  count: 'Count up', back: 'Back to ten first', twice: 'Double it', clk: 'Count in fives', hop: 'Hop up', rnd: 'Which is nearer?', by10: 'Slide the digits', frof: 'Share into parts' };
const howText = (x, y, t, fs = 1.5, k = [{}], more = '') => ({ s: `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="${fs}" font-weight="700" ${more}>${t}</text>`, k });
const howDot = (x, y) => `<circle cx="${x}" cy="${y}" r=".39"/>`;
const howCube = (x, y) => `<rect x="${x + 0.05}" y="${y + 0.05}" width=".9" height=".9" rx=".1"/>`;
const howBlock = (x0, y0, n, rows) => range(0, rows - 1).flatMap(r => range(0, n - 1).map(c => howDot(x0 + c + 0.5, y0 + r + 0.5))).join('');
const OFF = { o: 0 }, ON = { o: 1 }, BLUE = { f: BLOCK.blue };
const HOW = {
  // R rows of C: cut C at `cut`, work out each part, put them back together
  split({ R, C }) {
    const cut = C > 10 ? C - C % 10 : 5, B = C - cut, G = 0.9, dots = (x0, n) => howBlock(x0, 0, n, R);
    return {
      eq: s => [[`${R} × ${C}`, 1], [` = ${R * cut} + ${R * B} = ${R * C}`, s >= 4]],
      caps: [`Here are ${R} rows of ${C} dots. How many dots is that?`, `Cut it into two easier parts. ${C} is ${cut} and ${B}.`, `${R} rows of ${cut} is ${R * cut}.`, `${R} rows of ${B} is ${R * B}.`, `Put them back together. ${R * cut} + ${R * B} = ${R * C}. So ${R} × ${C} is ${R * C}!`],
      box: [-2, -2.1, C + G + 2.6, R + 4.6],
      items: [
        { s: dots(0, cut), k: [ON, null, null, { o: 0.22 }, ON] },
        { s: dots(cut, B), k: [ON, { x: G, ...BLUE }, { o: 0.22 }, ON, { x: 0 }] },
        { s: `<line x1="${cut + G / 2}" x2="${cut + G / 2}" y1="-.7" y2="${R + 0.7}" stroke="${INK}" stroke-width=".12" stroke-dasharray=".35 .25"/>`, k: [OFF, ON, null, null, OFF] },
        howText(-1.1, R / 2, R), howText(C / 2, -1.1, C, 1.5, [ON, OFF]),
        howText(cut / 2, -1.1, cut, 1.5, [OFF, ON]), howText(cut + B / 2, -1.1, B, 1.5, [{ o: 0, ...BLUE }, { o: 1, x: G }, null, null, { x: 0 }]),
        howText(cut / 2, R + 1.1, R * cut, 1.7, [OFF, null, ON]), howText(cut + B / 2, R + 1.1, R * B, 1.7, [{ o: 0, x: G, ...BLUE }, null, null, ON, { x: 0 }]),
        howText((cut * 2 + C) / 4, R + 1.1, '+', 1.5, [OFF, null, null, null, ON]),
      ],
    };
  },
  // 4 × 19: do 4 × 20, then take the extra ones off
  near({ R, C }) {
    const T = Math.ceil(C / 10) * 10, d = T - C;
    return {
      eq: s => [[`${R} × ${C}`, 1], [` = ${R * T} − ${R * d} = ${R * C}`, s >= 4]],
      caps: [`Here are ${R} rows of ${C}. ${C} is nearly ${T}.`, `Pretend it is ${T}. Put ${d} more in every row.`, `${R} rows of ${T} is ${R * T}. That one is easier.`, `But we put in ${R * d} extra: ${R} rows of ${d}. Take them away again.`, `${R * T} − ${R * d} = ${R * C}. So ${R} × ${C} is ${R * C}!`],
      box: [-2, -2.1, T + 2.6, R + 4.6],
      items: [{ s: howBlock(0, 0, C, R), k: [ON] },
        { s: howBlock(C, 0, d, R), k: [{ o: 0, y: -1.5, ...BLUE }, { o: 1, y: 0 }, null, { o: 0.15 }, null] },
        howText(-1.1, R / 2, R), howText(C / 2, -1.1, C, 1.5, [ON, OFF, null, null, ON]), howText(T / 2, -1.1, T, 1.5, [OFF, ON, null, null, OFF]),
        howText(T / 2 - 2.6, R + 1.1, R * T, 1.7, [OFF, null, ON]), howText(T / 2 + 2.6, R + 1.1, `− ${R * d}`, 1.7, [{ o: 0, ...BLUE }, null, null, ON])],
    };
  },
  // Sam's: twice as many rows, half as long
  half({ R, C }) {
    const B = C / 2, G = 0.9;
    return {
      eq: s => [[`${R} × ${C}`, 1], [` = ${2 * R} × ${B} = ${R * C}`, s >= 3]],
      caps: [`Here are ${R} rows of ${C} dots. How many dots is that?`, `Cut the block down the middle. Half of ${C} is ${B}.`, 'Slide one half underneath. No dots added, no dots taken away!', `Now it’s ${2 * R} rows of ${B}, which is ${R * C}. So ${R} × ${C} is ${R * C} too!`],
      box: [-2.2, -2.1, C + G + 2.8, 2 * R + G + 2.5], ms: [0, 900, 2400, 900],
      items: [
        { s: `<rect x="${B + G}" y="0" width="${B}" height="${R}" rx=".4" fill="none" stroke="${INK}" stroke-width=".08" stroke-dasharray=".3 .3"/>`, k: [OFF, null, { o: 0.4 }] },
        { s: `<line x1="${B + G / 2}" x2="${B + G / 2}" y1="-.7" y2="${R + 0.7}" stroke="${INK}" stroke-width=".12" stroke-dasharray=".35 .25"/>`, k: [OFF, ON, OFF] },
        { s: howBlock(0, 0, B, R), k: [ON] },
        { s: howBlock(B, 0, B, R), k: [{}, { x: G, ...BLUE }, { x: -B, y: R + G, ay: [0, 0.5], ax: [0.5, 1] }, { y: R }] },
        howText(-1.2, R / 2, R, 1.5, [ON, null, null, OFF]), howText(-1.2, R * 1.5 + G, R, 1.5, [{ o: 0, ...BLUE }, null, { o: 1, at: [0.7, 1] }, OFF]), howText(-1.2, R, 2 * R, 1.5, [OFF, null, null, ON]),
        howText(C / 2, -1.1, C, 1.5, [ON, OFF]), howText(B / 2, -1.1, B, 1.5, [OFF, ON]), howText(B * 1.5 + G, -1.1, B, 1.5, [{ o: 0, ...BLUE }, ON, OFF]),
      ],
    };
  },
  // n dealt out to d bags; r are left when they don't go round
  share({ n, d, r = 0, bag }) {
    const k = (n - r) / d, W = 3, GAP = 0.7, bags = d * W + (d - 1) * GAP, wide = Math.max(bags, Math.min(n, 10)), rows = Math.ceil(n / 10), y0 = rows + 1, bh = Math.ceil(k / 2) * 1.15 + 0.5;
    const X = b => (wide - bags) / 2 + b * (W + GAP), x0 = (wide - Math.min(n, 10)) / 2, words = bag ? `${n} shared by ${d}` : `${n} ÷ ${d}`;
    const items = range(0, d - 1).map(b => ({ s: `<rect x="${X(b)}" y="${y0}" width="${W}" height="${bh}" rx=".5" fill="none" stroke="${INK}" stroke-width=".09"/>`, k: [ON] }));
    range(0, n - 1).forEach(i => {
      const from = { x: x0 + i % 10 + 0.5, y: Math.floor(i / 10) + 0.5 };
      if (i >= n - r) return items.push({ s: howDot(0, 0), k: [from, null, null, BLUE] });
      const round = Math.floor(i / d), to = { x: X(i % d) + (round % 2 ? 2.1 : 0.9), y: y0 + 0.8 + Math.floor(round / 2) * 1.15 }, m = round ? i - d : i, w = 0.6 / (round ? n - r - d : d);
      items.push({ s: howDot(0, 0), k: round ? [from, null, { ...to, at: [m * w, m * w + 0.4] }] : [from, { ...to, ...BLUE, at: [m * w, m * w + 0.4] }, { f: INK }] });
    });
    range(0, d - 1).forEach(b => items.push(howText(X(b) + W / 2, y0 + bh + 1, k, 1.4, [OFF, null, null, ON])));
    return {
      eq: s => [[words, 1], [` ${bag ? 'is' : '='} ${k}${r ? ` r ${r}` : ''}`, s >= 3]],
      caps: [`Share ${n} between ${d} bags, so every bag gets the same.`, 'Give each bag one.', r ? 'Keep going round, until there aren’t enough for every bag.' : 'Keep going round, one each, until they are all gone.', r ? `Every bag has ${k}, and ${r} ${r === 1 ? 'is' : 'are'} left over. So ${words} is ${k}, remainder ${r}!` : `Every bag has ${k}. So ${words} is ${k}!`],
      box: [-0.4, -0.3, wide + 0.8, y0 + bh + 2.3], ms: [0, 1400, 2600, 600], items,
    };
  },
  // 65 ÷ 5: ten in each row first, then share what is left
  divs({ n, d }) {
    const k = n / d, B = k - 10, G = 0.9, more = d * B;
    return {
      eq: s => [[`${n} ÷ ${d}`, 1], [` = 10 + ${B} = ${k}`, s >= 3]],
      caps: [`Here are ${n} dots in ${d} equal rows. How many are in each row?`, `Start with 10 in each row. ${d} rows of 10 is ${d * 10}.`, `${n} − ${d * 10} = ${more}, so ${more} are left. ${more} ÷ ${d} = ${B}, so that’s ${B} more in each row.`, `10 and ${B} is ${k}. So ${n} ÷ ${d} is ${k}!`],
      box: [-2, -2.1, k + G + 2.6, d + 4.6],
      items: [{ s: howBlock(0, 0, 10, d), k: [ON, null, { o: 0.22 }, ON] }, { s: howBlock(10, 0, B, d), k: [ON, { o: 0.22, x: G, ...BLUE }, ON, { x: 0 }] },
        howText(-1.1, d / 2, d), howText(k / 2, -1.1, '?', 1.5, [ON, OFF]), howText(5, -1.1, 10, 1.5, [OFF, ON]), howText(10 + B / 2, -1.1, B, 1.5, [{ o: 0, x: G, ...BLUE }, null, ON, { x: 0 }]),
        howText((10 + B / 2 + 5) / 2, -1.1, '+', 1.3, [OFF, null, null, ON]),
        howText(5, d + 1.1, d * 10, 1.7, [OFF, ON]), howText(10 + B / 2, d + 1.1, more, 1.7, [{ o: 0, x: G, ...BLUE }, null, ON, { x: 0 }])],
    };
  },
  // a + b past a ten (a may have a full ten already): fill a's frame from b
  ten({ a, b }) {
    const u = a % 10, t = 10 - u, r = b - t, full = (a - u) / 10, X = i => i * 6.2;
    const at = (f, i) => [X(f) + i % 5 + 0.5, Math.floor(i / 5) + 0.5];
    const frame = f => { let s = `<rect x="${X(f)}" y="0" width="5" height="2"/><path d="M${X(f)} 1h5`; for (let i = 1; i < 5; i++) s += `M${X(f) + i} 0v2`; return { s: `<g fill="none" stroke="${INK}" stroke-width=".07">${s}"/></g>`, k: [ON] }; };
    const items = range(0, full + 1).map(frame), top = full * 10 + 10;
    for (let f = 0; f < full; f++) items.push({ s: range(0, 9).map(i => howDot(...at(f, i))).join(''), k: [ON] }, howText(X(f) + 2.5, -0.9, 10, 1.3));
    items.push({ s: range(0, u - 1).map(i => howDot(...at(full, i))).join(''), k: [ON] });
    items.push({ s: range(u, 9).map(i => { const [x, y] = at(full, i); return `<circle cx="${x}" cy="${y}" r=".34" fill="none" stroke="${BLOCK.blue}" stroke-width=".08" stroke-dasharray=".2 .15"/>`; }).join(''), k: [OFF, ON, OFF] });
    range(0, b - 1).forEach(i => { // the last t of them go across, one after another
      const [x, y] = at(full + 1, i), j = i - r, [X2, Y2] = j >= 0 ? at(full, u + j) : [x, y], w = 0.55 / t;
      items.push({ s: howDot(0, 0), k: [{ x, y, ...BLUE }, null, { x: X2, y: Y2, at: j >= 0 ? [j * w, j * w + 0.45 + w / 2] : undefined }] });
    });
    items.push(howText(X(full) + 2.5, -0.9, u, 1.3, [ON, null, OFF]), howText(X(full) + 2.5, -0.9, 10, 1.3, [OFF, null, ON]),
      howText(X(full + 1) + 2.5, -0.9, b, 1.3, [{ ...BLUE }, null, OFF]), howText(X(full + 1) + 2.5, -0.9, r, 1.3, [{ o: 0, ...BLUE }, null, ON]));
    return {
      eq: s => [[`${a} + ${b}`, 1], [` = ${top} + ${r} = ${a + b}`, s >= 3]],
      caps: [`Here is ${a}, and here is ${b} more. How many altogether?`, `How many more to fill this ten? It needs ${t}.`, `Slide ${t} across. Now the ten is full, and ${r} ${r === 1 ? 'is' : 'are'} left.`, `${top} and ${r} more makes ${a + b}. So ${a} + ${b} is ${a + b}!`],
      box: [-0.4, -1.9, X(full + 1) + 5.8, 4.3], ms: [0, 700, 2000, 700], items,
    };
  },
  // two-digit + in columns, with blocks: ten ones become a ten
  carry({ a, b }) {
    const ta = Math.floor(a / 10), u = a % 10, tb = Math.floor(b / 10), v = b % 10, s1 = u + v, left = s1 - 10, H = howMat;
    const items = [...H.base(a, b, '+')];
    range(0, ta + tb - 1).forEach(i => items.push(H.stick(i < ta ? H.ty(i) : H.ty(i) + 0.6)));
    const y3 = H.ty(ta + tb) + 1.2, v0 = Math.ceil(u / 5) * 1.25 + 0.6;
    range(0, s1 - 1).forEach(i => {
      const [x, y] = i < u ? H.one(i) : [H.one(i - u)[0], H.one(i - u)[1] + v0];
      items.push({ s: howCube(0, 0), k: i < 10 ? [{ x, y }, { ...BLUE }, { x: H.TX + i, y: y3 }] : [{ x, y }] });
    });
    items.push(howText(H.DT, 0.75, 1, 1.4, [{ o: 0, ...BLUE }, null, { o: 1, at: [0.6, 1] }]), howText(H.DO, H.Y[2], left, 2.3, [OFF, null, { o: 1, at: [0.6, 1] }]), howText(H.DT, H.Y[2], ta + tb + 1, 2.3, [OFF, null, null, ON]));
    return {
      eq: s => [[`${a} + ${b}`, 1], [` = ${a + b}`, s >= 3]],
      caps: [`${a} + ${b}. Start with the ones: ${u} and ${v}.`, `${u} and ${v} make ${s1}. That’s enough ones to make a ten.`, `Ten ones make 1 ten, so it moves to the tens. ${left} ${left === 1 ? 'one stays' : 'ones stay'} behind.`, `Now the tens: ${ta} and ${tb} and the new 1 make ${ta + tb + 1}. So ${a} + ${b} is ${a + b}!`],
      box: [0, -0.4, 26.4, Math.max(9.6, y3 + 1.4)], ms: [0, 700, 2200, 700], items,
    };
  },
  // two-digit − in columns: not enough ones, so one ten is broken up
  brk({ a, b }) {
    const ta = Math.floor(a / 10), u = a % 10, tb = Math.floor(b / 10), v = b % 10, now = 10 + u, H = howMat, gone = { o: 0.13 };
    const items = [...H.base(a, b, '−')];
    range(0, ta - 2).forEach(i => items.push({ ...H.stick(H.ty(i)), k: [{}, null, null, null, i >= ta - 1 - tb ? gone : {}] }));
    range(0, 9).forEach(i => { const [x, y] = H.one(u + i); items.push({ s: howCube(0, 0), k: [{ x: H.TX + i, y: H.ty(ta - 1) }, { ...BLUE }, { x, y }, u + i >= now - v ? gone : {}] }); });
    range(0, u - 1).forEach(i => { const [x, y] = H.one(i); items.push({ s: howCube(x, y), k: [{}, null, null, i >= now - v ? gone : {}] }); });
    const late = [OFF, null, { o: 1, at: [0.5, 1] }], blueLate = [{ o: 0, ...BLUE }, null, { o: 1, at: [0.5, 1] }];
    items.push({ s: `<line x1="${H.DT - 0.75}" y1="${H.Y[0] + 0.85}" x2="${H.DT + 0.6}" y2="${H.Y[0] - 0.75}" stroke="${INK}" stroke-width=".16"/>`, k: late },
      howText(H.DT, 0.75, ta - 1, 1.4, blueLate), howText(H.DO - 0.95, H.Y[0] - 0.5, 1, 1.3, blueLate),
      howText(H.DO, H.Y[2], now - v, 2.3, [OFF, null, null, ON]), howText(H.DT, H.Y[2], ta - 1 - tb, 2.3, [OFF, null, null, null, ON]));
    const tens = n => `${n} ${n === 1 ? 'ten' : 'tens'}`;
    return {
      eq: s => [[`${a} − ${b}`, 1], [` = ${a - b}`, s >= 4]],
      caps: [`${a} − ${b}. Start with the ones. There ${u === 1 ? 'is' : 'are'} only ${u}, so we can’t take ${v} away.`, 'Get more ones by breaking up one of the tens.', `One ten is ten ones. Now there are ${tens(ta - 1)} and ${now} ones.`, `${now} take away ${v} leaves ${now - v}.`, `${tens(ta - 1)} take away ${tens(tb)} leaves ${ta - 1 - tb}. So ${a} − ${b} is ${a - b}!`],
      box: [0, -0.4, 26.4, Math.max(9.6, H.ty(ta - 1) + 2)], ms: [0, 700, 2200, 900, 900], items,
    };
  },
  // a + b = c + ☐ on a see-saw: what one number gains, the other loses
  bal({ a, b, c }) {
    const m = c - a, r = b - m, items = [], X = { a: -8.6, b: -4.6, c: 2.6, d: 6.6 };
    const at = (x0, i) => [x0 + i % 2, -1.2 - Math.floor(i / 2)], add = (x0, i, k) => { const [x, y] = at(x0, i); items.push({ plank: 1, s: howCube(0, 0), k: [{ x, y, ...k[0] }, ...k.slice(1)] }); };
    range(0, a - 1).forEach(i => add(X.a, i, [{}]));
    range(0, b - 1).forEach(i => { const j = i - r, [x, y] = at(X.a, a + j); add(X.b, i, [BLUE, j >= 0 ? { x, y, at: [(m - 1 - j) * 0.15, 0.6 + (m - 1 - j) * 0.15] } : null]); });
    range(0, c - 1).forEach(i => add(X.c, i, [{}]));
    range(0, r - 1).forEach(i => { const [x, y] = at(X.d, i); add(X.d, i, [{ o: 0, y: y - 3, ...BLUE }, null, { o: 1, x, y, at: [0, 0.6] }]); });
    const lab = (x, t, k) => ({ ...howText(x + 1, 1.05, t, 1.5, k), plank: 1 }), BO = { o: 0, ...BLUE };
    items.push(lab(X.a, a, [ON, OFF]), lab(X.a, c, [OFF, ON]), lab(X.b, b, [BLUE, OFF]), lab(X.b, r, [BO, ON]), lab((X.a + X.b) / 2, '+', [ON]), lab((X.c + X.d) / 2, '+', [ON]),
      lab(X.c, c, [ON]), lab(X.d, r, [BO, null, ON]),
      { plank: 1, s: `<rect x="${X.d + 0.25}" y=".3" width="1.5" height="1.5" rx=".12" fill="none" stroke="${INK}" stroke-width=".12"/>`, k: [ON] },
      { plank: 1, s: `<rect x="-9.4" y="-.2" width="18.8" height=".28"/>`, k: [ON] }, { s: `<path d="M0 .1l1.5 2.900h-3z"/>`, k: [ON] });
    return {
      eq: s => [[`${a} + ${b} = ${c} + `, 1], [s >= 2 ? r : '☐', 1]],
      caps: [`${a} + ${b} is on this side. ${c} and something is on the other. What makes it balance?`, `${c} is ${m} more than ${a}. So slide ${m} across. Now this side is ${c} and ${r}.`, `The other side needs ${r} too. Now it balances!`, `The first number went up by ${m}, so the second one goes down by ${m}. ${a} + ${b} = ${c} + ${r}.`],
      box: [-9.8, -7.4, 19.6, 10.6], rot: [-6, -6, 0, 0], ms: [0, 1500, 1500, 500], items,
    };
  },
  // R rows (or bags) of C, one more each step
  count({ R, C, bag }) {
    const items = [], thing = bag ? 'bag' : 'row', H1 = 1.35;
    range(0, R - 1).forEach(r => {
      const lit = k => range(0, R).map(i => i === 0 || i === r + 1 ? k(i) : null);
      if (bag) items.push({ s: `<rect x="-.25" y="${r * H1 - 0.08}" width="${C + 0.5}" height="1.16" rx=".35" fill="none" stroke="${INK}" stroke-width=".07"/>`, k: [ON] });
      items.push({ s: howBlock(0, r * H1, C, 1), k: lit(i => i ? ON : { o: 0.2 }) });
      items.push(howText(C + 1.5, r * H1 + 0.5, C * (r + 1), 1.2, range(0, R).map(i => i === 0 ? { o: 0, ...BLUE } : i === r + 1 ? ON : i === r + 2 ? { f: INK } : null)));
    });
    return {
      eq: s => [[bag ? `${R} bags of ${C}` : `${R} × ${C}`, 1], [` ${bag ? 'is' : '='} ${R * C}`, s >= R]],
      caps: [`Here are ${R} ${thing}s of ${C}. Count them one ${thing} at a time.`, ...range(1, R).map(i => (i === 1 ? `One ${thing} is ${C}.` : `${C * (i - 1)} and ${C} more is ${C * i}.`) + (i === R ? ` So ${bag ? `${R} bags of ${C}` : `${R} × ${C}`} is ${R * C}!` : ''))],
      box: [-0.6, -0.4, C + 3.4, R * H1 + 0.5], ms: Array(R + 1).fill(600), items,
    };
  },
  // a − b past a ten (a may be in the twenties): back to the ten first, then the rest
  back({ a, b }) {
    const u = a % 10, r = b - u, full = (a - u) / 10, top = full * 10, items = [], X = i => i * 6.2, y1 = 3.6;
    const at = (f, i) => [X(f) + i % 5 + 0.5, Math.floor(i / 5) + 0.5];
    for (let f = 0; f <= full; f++) {
      let s = `<rect x="${X(f)}" y="0" width="5" height="2"/><path d="M${X(f)} 1h5`; for (let i = 1; i < 5; i++) s += `M${X(f) + i} 0v2`;
      items.push({ s: `<g fill="none" stroke="${INK}" stroke-width=".07">${s}"/></g>`, k: [ON] });
    }
    // j: which one it is of those taken away, 0 first
    const away = (x, y, j, step) => { const w = 0.5 / (step === 1 ? u : r), i = step === 1 ? j : j - u, to = { x: j + 0.5 + (j >= u ? 0.5 : 0), y: y1 + 0.5, ...BLUE, at: [i * w, i * w + 0.5] }; items.push({ s: howDot(0, 0), k: step === 1 ? [{ x, y }, to] : [{ x, y }, null, to] }); };
    for (let f = 0; f < full - 1; f++) items.push({ s: range(0, 9).map(i => howDot(...at(f, i))).join(''), k: [ON] });
    range(0, 9 - r).forEach(i => { const [x, y] = at(full - 1, i); items.push({ s: howDot(x, y), k: [ON] }); });
    range(0, r - 1).forEach(j => { const [x, y] = at(full - 1, 9 - j); away(x, y, u + j, 2); });
    range(0, u - 1).forEach(j => { const [x, y] = at(full, u - 1 - j); away(x, y, j, 1); });
    for (let f = 0; f < full - 1; f++) items.push(howText(X(f) + 2.5, -0.9, 10, 1.3));
    items.push(howText(X(full - 1) + 2.5, -0.9, 10, 1.3, [ON, null, OFF]), howText(X(full - 1) + 2.5, -0.9, 10 - r, 1.3, [OFF, null, ON]), howText(X(full) + 2.5, -0.9, u, 1.3, [ON, OFF]),
      howText(u / 2, y1 + 1.8, `− ${u}`, 1.3, [{ o: 0, ...BLUE }, ON]), howText(u + 0.5 + r / 2, y1 + 1.8, `− ${r}`, 1.3, [{ o: 0, ...BLUE }, null, ON]));
    return {
      eq: s => [[`${a} − ${b}`, 1], [` = ${top} − ${r} = ${a - b}`, s >= 3]],
      caps: [`Here is ${a}. We want to take away ${b}.`, `Take away ${u} first. That gets us back to ${top}.`, `We need to take away ${b}, and we have taken ${u}. So take ${r} more.`, `${top} take away ${r} is ${a - b}. So ${a} − ${b} is ${a - b}!`],
      box: [-0.8, -1.9, Math.max(X(full) + 5, 10) + 1.4, 8.2], ms: [0, 1400, 1400, 500], items,
    };
  },
  // double C: the same again underneath; over ten, the tens and the ones on their own
  twice({ C }) {
    const cut = C - C % 10, B = C % 10, G = cut ? 0.9 : 0, items = [], P = [[0, cut], [cut, B]].filter(p => p[1]);
    P.forEach(([x, n], i) => { const g = i || !cut ? G : 0; // i: 0 tens, 1 ones
      const dim = i || !cut ? [null, null, { o: 1, x: g }, { o: 0.22 }, { o: 1 }, { x: 0 }] : [null, null, null, null, { o: 0.22 }, { o: 1 }];
      items.push({ s: howBlock(x, 0, n, 1), k: cut ? [ON, ...dim.slice(1)] : [ON] }, { s: howBlock(x, 1.1, n, 1), k: [{ o: 0, y: 1.6, ...BLUE }, { o: 1, y: 0 }, ...(cut ? dim.slice(2) : [])] }); });
    if (!cut) {
      items.push(howText(C + 1.2, 0.5, C, 1.2), howText(C + 1.2, 1.6, C, 1.2, [{ o: 0, ...BLUE }, ON]));
      return { eq: s => [[`double ${C}`, 1], [` = ${C} + ${C} = ${2 * C}`, s >= 2]], caps: [`Here is ${C}. Let’s double it.`, 'Doubling means the same again. Put another row underneath.', `${C} and ${C} is ${2 * C}. So double ${C} is ${2 * C}!`], box: [-1, -0.9, C + 3.2, 4], items };
    }
    items.push({ s: `<line x1="${cut + G / 2}" x2="${cut + G / 2}" y1="-.6" y2="2.7" stroke="${INK}" stroke-width=".12" stroke-dasharray=".35 .25"/>`, k: [OFF, null, ON, null, null, OFF] },
      howText(C / 2, -1.1, C, 1.5, [ON, null, OFF]), howText(cut / 2, -1.1, cut, 1.5, [OFF, null, ON]), howText(cut + B / 2, -1.1, B, 1.5, [OFF, null, { o: 1, x: G }, null, null, { x: 0 }]),
      howText(cut / 2, 3.3, 2 * cut, 1.7, [OFF, null, null, ON]), howText(cut + B / 2, 3.3, 2 * B, 1.7, [{ o: 0, x: G }, null, null, null, ON, { x: 0 }]), howText((cut * 2 + C) / 4, 3.3, '+', 1.4, [OFF, null, null, null, null, ON]));
    return {
      eq: s => [[`double ${C}`, 1], [` = ${2 * cut} + ${2 * B} = ${2 * C}`, s >= 5]],
      caps: [`Here is ${C}. Let’s double it.`, 'Doubling means the same again. Put another row underneath.', `Cut it into two easier parts. ${C} is ${cut} and ${B}.`, `Double ${cut} is ${2 * cut}.`, `Double ${B} is ${2 * B}.`, `${2 * cut} and ${2 * B} is ${2 * C}. So double ${C} is ${2 * C}!`],
      box: [-0.6, -2.1, C + G + 1.2, 6.6], items,
    };
  },
  // read a clock: the hour from the short hand, then count round in fives
  clk({ h, m }) {
    const f = m - m % 5, e = m % 5, next = h % 12 + 1, P = (r, d) => [r * Math.sin(d * Math.PI / 180), -r * Math.cos(d * Math.PI / 180)], items = [], end = e ? 4 : 3;
    let t = ''; for (let i = 0; i < 60; i++) { const [x, y] = P(5, i * 6), [X, Y] = P(i % 5 ? 4.75 : 4.55, i * 6); t += `M${x.toFixed(2)} ${y.toFixed(2)}L${X.toFixed(2)} ${Y.toFixed(2)}`; }
    items.push({ s: `<g fill="none" stroke="${INK}"><circle r="5" stroke-width=".16"/><path d="${t}" stroke-width=".07"/></g>`, k: [ON] });
    range(1, 12).forEach(i => items.push(howText(...P(3.95, i * 30), i, 0.95, [i === h || i === next ? {} : ON, i === h ? BLUE : null, i === h ? { f: INK } : null])));
    const hand = (len, w, d, k) => ({ s: `<g transform="rotate(${d})"><rect x="${-w / 2}" y="${-len}" width="${w}" height="${len + 0.5}" rx="${w / 2}"/></g>`, k });
    items.push(hand(2.4, 0.42, (h % 12) * 30 + m / 2, [ON, BLUE, { f: INK }]), hand(3.3, 0.24, m * 6, [ON, null, BLUE, ...(e ? [null] : []), { f: INK }]), { s: '<circle r=".34"/>', k: [ON] });
    const w = 0.7 / (f / 5 || 1);
    range(1, f / 5).forEach(i => items.push(howText(...P(5.85, i * 30), i * 5, 0.95, [{ o: 0, ...BLUE }, null, { o: 1, at: [(i - 1) * w, (i - 1) * w + 0.3] }])));
    if (e) { const [x, y] = P(5.6, m * 6); items.push({ s: `<circle cx="${x}" cy="${y}" r=".2"/>`, k: [{ o: 0, ...BLUE }, null, null, ON] }); }
    const mm = String(m).padStart(2, '0');
    return {
      eq: s => [[s >= 1 ? `${h} : ` : '☐ : ', 1], [s >= end ? mm : '☐', 1]],
      caps: ['What time is it? Look at the short hand first.', `The short hand has gone past ${h}, but it isn’t at ${next} yet. So the hour is ${h}.`,
        f ? `Now the long hand. Start at the top and count round in fives. ${range(1, f / 5).map(i => i * 5).join(', ')}.` : 'Now the long hand. It is not at the first 5 yet.', ...(e ? [`Now count on the little lines. ${range(f + 1, m).join(', ')}.`] : []),
        `The long hand says ${m} ${m === 1 ? 'minute' : 'minutes'}. So the time is ${h}:${mm}!`],
      box: [-6.7, -6.6, 13.4, 13.2], ms: [0, 700, Math.max(900, f / 5 * 380), 700, 600], items,
    };
  },
  // a + ☐ = c on an empty number line: up to the next ten, along the tens, then the rest
  hop({ a, c }) {
    const h1 = 10 - a % 10, tens = c - c % 10 - a - h1, hops = [h1, tens, c % 10].filter(x => x > 0), items = [], at = [a], xs = [0];
    hops.forEach(v => { at.push(at[at.length - 1] + v); xs.push(xs[xs.length - 1] + (v >= 10 ? 5.5 : 3.5)); });
    const W = xs[xs.length - 1], n = hops.length;
    items.push({ s: `<path d="M-1 0H${W + 1}" stroke="${INK}" stroke-width=".14"/>`, k: [ON] });
    const when = i => range(0, n + 1).map(s => s === 0 ? { o: 0 } : s === i ? { o: 1 } : null);
    at.forEach((v, i) => items.push({ s: `<path d="M${xs[i]} -.35V.35" stroke="${INK}" stroke-width=".14"/>`, k: i && i < n ? when(i) : [ON] }, howText(xs[i], 1.3, v, 1.3, i && i < n ? when(i) : [ON])));
    hops.forEach((v, i) => { const x = xs[i], X = xs[i + 1], r = (X - x) / 2;
      items.push({ s: `<path d="M${x} -.3A${r} ${r * 0.75} 0 0 1 ${X} -.3" fill="none" stroke="${BLOCK.blue}" stroke-width=".16"/>`, k: when(i + 1) }, howText(x + r, -r * 0.75 - 1.2, `+ ${v}`, 1.2, when(i + 1).map((k, s) => s === 0 ? { o: 0, ...BLUE } : k))); });
    items.push({ s: '<circle r=".34"/>', k: range(0, n + 1).map(s => s === 0 ? { x: 0, y: 0, ...BLUE } : s <= n ? { x: xs[s] } : null) });
    const tot = c - a;
    return {
      eq: s => [[`${a} + `, 1], [s > n ? tot : '☐', 1], [` = ${c}`, 1]],
      caps: [`${a} and how many more makes ${c}? Let’s hop from ${a} to ${c}.`, ...hops.map((v, i) => i === 0 ? `First hop to the next ten. ${a} and ${v} more is ${at[1]}.` : v >= 10 && v % 10 === 0 ? `Now a big hop of ${v}. That gets to ${at[i + 1]}.` : `Then ${v} more gets to ${c}.`), `Add up the hops: ${hops.join(' + ')} = ${tot}. So ${a} + ${tot} = ${c}!`],
      box: [-1.8, -4.6, W + 3.6, 7], items,
    };
  },
  // round n: which end is it nearer to?
  rnd({ n, unit }) {
    const lo = Math.floor(n / unit) * unit, hi = lo + unit, mid = lo + unit / 2, W = 20, x = (n - lo) / unit * W, up = n >= mid, to = up ? hi : lo, half = n === mid;
    let t = `M0 0H${W}`; for (let i = 0; i <= 10; i++) t += `M${i * 2} ${i % 10 ? -0.35 : -0.7}V${i % 10 ? 0.35 : 0.7}`;
    return {
      eq: s => [[`${n} rounds to `, 1], [s >= 3 ? to : '☐', 1]],
      caps: [`${n} is between ${lo} and ${hi}. Which one is it nearer to?`, `Halfway is ${mid}.`, half ? `${n} is exactly halfway. When it’s halfway, we always go up.` : `${n} is ${up ? 'past' : 'before'} halfway, so it’s nearer to ${to}.`, `So ${n} rounds to ${to}!`],
      box: [-2.2, -4.4, W + 4.4, 7.6], ms: [0, 700, 900, 1500],
      items: [{ s: `<path d="${t}" fill="none" stroke="${INK}" stroke-width=".14" stroke-linecap="round"/>`, k: [ON] },
        howText(0, 1.9, lo, 1.5, [ON, null, null, up ? null : BLUE]), howText(W, 1.9, hi, 1.5, [ON, null, null, up ? BLUE : null]),
        { s: `<line x1="${W / 2}" x2="${W / 2}" y1="-2.300" y2="1" stroke="${INK}" stroke-width=".12" stroke-dasharray=".35 .25"/>`, k: [OFF, ON] }, howText(W / 2, 1.9, mid, 1.2, [OFF, ON]),
        { s: `<path d="M${x} 0H${up ? W : 0}" stroke="${BLOCK.blue}" stroke-width=".34" opacity=".55"/>`, k: [OFF, null, ON] },
        howText(0, -3.4, n, 1.5, [{ x, ...BLUE }]), { s: `<path d="M0 -.5l-.55 -1.300h1.100z"/>`, k: [{ x, y: 0, ...BLUE }] }, { s: '<circle r=".42"/>', k: [{ x, ...BLUE }, null, null, { x: up ? W : 0 }] }],
    };
  },
  // × and ÷ by 10 or 100: the digits slide along, the point stays still. ds: the digits, k: places
  by10({ ds, k, op }) {
    const w = 3, n = ds.length, p = 10 ** k, small = +(ds[0] + '.' + ds.slice(1).join('')), large = +(small * p).toFixed(3), from = op === '×' ? small : large, to = op === '×' ? large : small;
    // columns from the biggest place to the smallest; the ones sit at column k
    const cols = [...(k === 2 ? ['Hundreds'] : []), 'Tens', 'Ones', 'Tenths', ...(n > 2 ? ['Hundredths'] : [])], X = c => c * w + (c > k ? 0.8 : 0) + w / 2, W = cols.length * w + 0.8, dx = c => X(c) - w / 2, px = dx(k + 1) - 0.4;
    const word = k === 1 ? 'one place' : 'two places', side = op === '×' ? 'left' : 'right';
    const items = [];
    cols.forEach((c, i) => items.push({ s: `<rect x="${dx(i)}" y="0" width="${w}" height="3.6" fill="none" stroke="#bbb" stroke-width=".07"/>`, k: [ON] }, howText(X(i), -0.7, c, k === 2 ? 0.52 : 0.62)));
    items.push({ s: `<circle cx="${px}" cy="2.75" r=".24"/>`, k: [ON] });
    ds.forEach((d, i) => { const a = X(i + k), b = X(i); items.push(howText(0, 1.85, d, 2.6, op === '×' ? [{ x: a }, BLUE, { x: b }, { f: INK }] : [{ x: b }, BLUE, { x: a }, { f: INK }])); });
    return {
      eq: s => [[`${from} ${op} ${p}`, 1], [` = ${to}`, s >= 3]],
      caps: [`Here is ${from}. Each digit sits in its own place.`, op === '×' ? `Times ${p} makes every digit worth ${p} times more.` : `Dividing by ${p} makes every digit worth ${p} times less.`, `So every digit slides ${word} to the ${side}. The point doesn’t move!`, `Now it says ${to}. So ${from} ${op} ${p} is ${to}!`],
      box: [-0.5, -1.6, W + 1, 5.8], ms: [0, 500, k === 2 ? 2400 : 1700, 500], items,
    };
  },
  // m parts out of p of w: share it into p equal parts, then take m of them
  frof({ w, p, m, bag }) {
    const k = w / p, D = DEN_WORD[p], Ds = p === 2 ? 'halves' : D + 's', name = m === 1 ? `a ${D}` : `${m} ${Ds}`, Name = m === 1 ? `A ${D}` : name;
    const B = 3, GAP = 0.6, bars = p * B + (p - 1) * GAP, per = Math.min(w, 10), wide = Math.max(bars, per), rows = Math.ceil(w / 10), y0 = rows + 1, bh = Math.ceil(k / 2) * 1.15 + 0.5, X = b => (wide - bars) / 2 + b * (B + GAP), x0 = (wide - per) / 2;
    const items = [], last = m > 1 ? 3 : 2, q = 0.6 / w;
    range(0, p - 1).forEach(b => items.push({ s: `<rect x="${X(b)}" y="${y0}" width="${B}" height="${bh}" rx=".2" fill="none" stroke="${INK}" stroke-width=".09"/>`, k: [OFF, ON] }));
    range(0, m - 1).forEach(b => items.push({ s: `<rect x="${X(b) - 0.14}" y="${y0 - 0.14}" width="${B + 0.28}" height="${bh + 0.28}" rx=".3" fill="none" stroke="${BLOCK.blue}" stroke-width=".22"/>`, k: last === 3 ? [OFF, null, null, ON] : [OFF, null, ON] }));
    range(0, w - 1).forEach(i => { const b = i % p, r = Math.floor(i / p), blue = b < m ? BLUE : null; items.push({ s: howDot(0, 0), k: [{ x: x0 + i % 10 + 0.5, y: Math.floor(i / 10) + 0.5 }, { x: X(b) + (r % 2 ? 2.1 : 0.9), y: y0 + 0.8 + Math.floor(r / 2) * 1.15, at: [i * q, i * q + 0.4] }, last === 2 ? blue : null, last === 3 ? blue : null] }); });
    range(0, p - 1).forEach(b => items.push(howText(X(b) + B / 2, y0 + bh + 1, k, 1.4, [OFF, null, ON, last === 3 && b < m ? BLUE : null])));
    const sum = Array(m).fill(k).join(' + ');
    return {
      eq: s => [[`${name} of ${w}`, 1], [` ${bag ? 'is' : '='} ${m * k}`, s >= last]],
      caps: [`Here are ${w} dots. What is ${name} of ${w}?`, `${Ds[0].toUpperCase() + Ds.slice(1)} means ${p} equal parts. So share the ${w} into ${p} parts.`, m === 1 ? `Each part has ${k}. ${Name} is one of the parts, so ${name} of ${w} is ${k}!` : `Each part has ${k}. That’s a ${D}.`, ...(m > 1 ? [`We want ${m} of the parts: ${sum} = ${m * k}. So ${name} of ${w} is ${m * k}!`] : [])],
      box: [-0.5, -0.3, wide + 1, y0 + bh + 2.3], ms: [0, 2200, 700, 700], items,
    };
  },
};
// the columns sum on the left and the tens and ones beside it (carry and brk)
const howMat = {
  DT: 2.9, DO: 5.1, Y: [2.7, 5.1, 8], TX: 8.6, OX: 20.2,
  ty: i => 1.6 + i * 1.2, one: i => [howMat.OX + (i % 5) * 1.2, 1.6 + Math.floor(i / 5) * 1.25],
  stick: y => ({ s: range(0, 9).map(i => howCube(howMat.TX + i, y)).join(''), k: [{}] }),
  base: (a, b, sign) => {
    const M = howMat, d = (n, y) => [howText(M.DT, y, Math.floor(n / 10), 2.3), howText(M.DO, y, n % 10, 2.3)];
    return [...d(a, M.Y[0]), ...d(b, M.Y[1]), howText(0.9, M.Y[1], sign, 2), { s: `<path d="M.2 6.500h6.200" stroke="${INK}" stroke-width=".16"/>`, k: [{}] },
      howText(M.TX + 5, 0.6, 'Tens', 1.1), howText(M.OX + 2.9, 0.6, 'Ones', 1.1), { s: `<path d="M19.400 .1V9" stroke="#bbb" stroke-width=".08"/>`, k: [{}] }];
  },
};
// numbers for one. h: { big (a two-digit number, or a ten in front), bag (Year 1: no signs), rem }
const howTimes = h => ({ R: rnd(3, 6), C: h.big ? pickOne([12, 13, 14, 15, 16, 17, 18, 19, 23, 24, 26, 28]) : rnd(6, 9) });
const howShare = h => { const d = rnd(h.rem ? 3 : 2, 5), k = rnd(3, Math.min(6, Math.floor((h.bag ? 20 : 24) / d))), r = h.rem ? rnd(1, d - 1) : 0; return { n: d * k + r, d, r, bag: h.bag }; };
const howNums = {
  count: h => { let R, C; do { R = rnd(3, 5); C = h.bag ? rnd(2, 5) : pickOne(h.big ? [6, 7, 8, 9] : [2, 3, 5, 10]); } while (h.bag && R * C > 20); return { R, C, bag: h.bag }; },
  back: h => { const u = rnd(1, 6), b = rnd(u + 1, 9); return { a: u + (h.big ? pickOne([10, 20]) : 10), b }; },
  twice: h => ({ C: h.big ? pickOne([12, 13, 14, 15, 16, 17, 18, 23, 24, 26]) : rnd(3, 9) }),
  clk: h => ({ h: rnd(1, 12), m: h.by === 15 ? pickOne([15, 30, 45]) : h.by === 1 ? rnd(2, 11) * 5 + rnd(1, 4) : rnd(2, 11) * 5 }),
  hop: h => { const a = h.big ? rnd(2, 6) * 10 + rnd(2, 9) : rnd(6, 9); return { a, c: Math.floor(a / 10) * 10 + (h.big ? pickOne([10, 20, 30]) : 10) + rnd(1, 8) }; },
  rnd: h => { const unit = h.unit || 10, lo = rnd(2, 8) * unit; return { n: lo + (h.half ? 5 : pickOne([1, 2, 3, 4, 6, 7, 8, 9])) * unit / 10, unit }; },
  by10: h => ({ ds: shuffled([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, h.k === 2 ? 3 : 2), k: h.k || 1, op: h.op || pickOne(['×', '÷']) }),
  frof: h => { const p = h.bag ? rnd(2, 4) : rnd(3, 5), k = rnd(2, p > 4 ? 4 : 5); return { w: p * k, p, m: h.many ? rnd(2, p - 1) : 1, bag: h.bag }; },
  split: howTimes, near: howTimes, half: howTimes,
  share: howShare,
  divs: () => { const d = rnd(3, 6), k = rnd(12, 16); return { n: d * k, d }; },
  ten: h => { const u = rnd(6, 9), b = rnd(11 - u, 9); return { a: u + (h.big ? 10 : 0), b }; },
  carry: () => { const ta = rnd(1, 3), tb = rnd(1, 5 - ta), u = rnd(3, 9); return { a: ta * 10 + u, b: tb * 10 + rnd(11 - u, 9) }; },
  brk: () => { const ta = rnd(3, 5), u = rnd(1, 6); return { a: ta * 10 + u, b: rnd(1, ta - 2) * 10 + rnd(u + 1, 9) }; },
  bal: () => { let m, a, b; do { m = rnd(1, 3); a = rnd(4, 10 - m); b = rnd(m + 1, 9); } while (b === a || b === a + m); return { a, b, c: a + m }; }, // never the same number twice
};
// can this method show these numbers? (switching method keeps them if so)
const howFits = {
  split: n => n.C > 5 && n.C % 10 > 0, near: n => n.C % 10 >= 7, half: n => n.C % 2 === 0,
  count: n => n.C <= 10 && n.R <= 5,
  ten: n => n.b < 10 && n.a < 20 && n.a % 10 + n.b > 10, back: n => n.b < 10 && n.a > 10 && n.a < 30 && n.a % 10 > 0 && n.a % 10 < n.b,
  carry: n => n.a > 9 && n.b > 9 && n.a % 10 + n.b % 10 > 10 && Math.floor(n.a / 10) + Math.floor(n.b / 10) <= 5, brk: n => n.b > 9 && n.a < 60 && n.a % 10 > 0 && n.a % 10 < n.b % 10 && n.a - n.b > 10,
  share: n => n.n <= 28 && n.d <= 5, divs: n => n.n / n.d > 10 && !n.r,
};
const TIMES_HOW = ['count', 'split', 'near', 'half'], DIV_HOW = ['share', 'divs'];
const howFit = (id, n) => (TIMES_HOW.includes(id) ? !!n.R : DIV_HOW.includes(id) ? !!n.d : true) && (!howFits[id] || howFits[id](n));
const HOW_ANS = { back: n => n.a - n.b, twice: n => 2 * n.C, clk: n => `${n.h}:${String(n.m).padStart(2, '0')}`, hop: n => n.c - n.a, rnd: n => Math.floor(n.n / n.unit + 0.5) * n.unit, by10: n => { const v = +(n.ds[0] + '.' + n.ds.slice(1).join('')); return n.op === '×' ? +(v * 10 ** n.k).toFixed(3) : v; }, frof: n => n.w / n.p * n.m };
const howAns = (id, n) => HOW_ANS[id] ? HOW_ANS[id](n) : n.R ? n.R * n.C : n.d ? Math.floor(n.n / n.d) : id === 'brk' ? n.a - n.b : id === 'bal' ? n.b - (n.c - n.a) : n.a + n.b;
// numbers that share no answer with the card, and are not the last ones shown
function howOk(id, n, q, last) {
  if (!howFit(id, n) || (last && JSON.stringify(n) === JSON.stringify(last))) return false;
  if (!q) return true;
  const card = [q.a, q.b, q.r, q.c, q.g, q.k, q.g * q.k || 0, +q.n || 0, q.d, q.whole, q.h, q.m, q.total, q.showing, ...(String(q.text || '').match(/\d+/g) || []).map(Number)].filter(x => x > 0);
  const shown = HOW_ANS[id] ? id === 'by10' ? [] : Object.values(n).filter(x => typeof x === 'number') : n.R ? [n.R, n.C] : n.d ? [n.n, n.d] : id === 'bal' ? [n.a, n.b, n.c] : [n.a, n.b], a = howAns(id, n);
  return String(a) !== String(q.ans) && !(q.rem && a === q.parts[0]) && !(id === 'bal' && n.a + n.b === q.ans) && !(shown.length && shown.every(x => card.includes(x)));
}
function howPick(h, id, last) {
  const got = [];
  for (let t = 0; t < 400 && got.length < 30; t++) { const n = howNums[id](h); if (howOk(id, n, h.q, last)) got.push(n); }
  // the first ones shown suit most of the methods, so she can see them on the same sum
  if (!last && got.length) { const f = n => h.ids.filter(i => howFit(i, n)).length, best = Math.max(...got.map(f)); return pickOne(got.filter(n => f(n) === best)); }
  return got[0] || howNums[id](h);
}
// which ones help with this card? { ids, big... } or null: only where it really is that idea
const past10 = (a, b, op) => { let c = 0; while (a || b) { const x = a % 10, y = b % 10; if (op === '+' ? x + y + c > 9 : x - y - c < 0) return true; a = Math.floor(a / 10); b = Math.floor(b / 10); } return false; };
// × by one digit: the methods that suit these two numbers, the best one first
function howForTimes(a, b, yr) {
  const lo = Math.min(a, b), hi = Math.max(a, b), big = hi > 10, ids = [];
  if (lo < 2 || lo > 9) return null;
  if (yr <= 2) return hi <= 10 ? { ids: ['count'] } : null;
  if (yr === 3 && !big) ids.push('count');
  if (hi < 100 && hi % 10 === 9) ids.push('near');
  if (hi > 5 && hi % 10) ids.push('split');
  if (hi < 100 && hi % 10 === 8) ids.push('near');
  if (yr >= 4 && hi > 5 && hi < 100 && hi % 2 === 0 && hi !== 10) ids.push('half');
  return ids.length ? { ids, big } : null;
}
const howForDiv = (n, d) => d < 2 || n / d < 2 ? null : { ids: n / d > 10 ? ['share', 'divs'] : ['share'] };
const howForBack = (a, b) => b < 10 && a > 10 && a < 100 && a % 10 > 0 && a % 10 < b ? { ids: ['back'], big: a > 19 } : null;
const howForHop = (a, c) => a > 0 && a % 10 && c <= 1000 && Math.floor(a / 10) < Math.floor(c / 10) ? { ids: ['hop'], big: c > 20 } : null; // only past a ten
function howFor(q, yr = (cfg && cfg.yr) || year) {
  if (q.kind === 'mgrp') return { ids: [q.form === 'share' ? 'share' : 'count'], bag: true };
  if (q.kind === 'div') return q.rem ? { ids: ['share', 'divs'], rem: true } : howForDiv(q.a, q.b);
  if (q.kind === 'col') {
    if (q.op === '*') return howForTimes(q.a, q.b, Math.max(3, yr));
    if (q.op === '+' && q.a < 10 && q.b < 10) return q.a + q.b > 10 ? { ids: ['ten'] } : null;
    if (q.op === '-' && q.b < 10 && q.a < 100) return howForBack(q.a, q.b);
    if (q.op === '-' && q.a < 20) return null;
    return past10(q.a, q.b, q.op) ? { ids: [q.op === '+' ? 'carry' : 'brk'] } : null;
  }
  if (q.kind === 'array') return howForTimes(q.r, q.c, Math.max(3, yr));
  if (q.kind === 'expr' || (q.kind === 'dec' && q.form === 'expr')) { // 6.4 × 10, 88 ÷ 10: only where there is a point, before or after
    const m = /^([\d.]+) ([×÷]) (100?)$/.exec(q.text); if (m && (m[1].includes('.') || (m[2] === '÷' && m[1] % m[3]))) return { ids: ['by10'], k: m[3].length - 1, op: m[2] };
    const d = /^double (\d+)$/.exec(q.text); if (d) return +d[1] > 1 ? { ids: ['twice'], big: +d[1] > 9 } : null;
  }
  if (q.kind === 'dpic') return q.dbl ? { ids: ['twice'] } : null;
  if (q.kind === 'clock') return q.m && !q.words ? { ids: ['clk'], by: q.m % 5 ? 1 : yr <= 2 ? 15 : 5 } : null;
  if (q.kind === 'miss') return q.op === '+' ? howForHop(q.hide === 'a' ? q.b : q.a, q.c) : null;
  if (q.kind === 'splat') return q.hid && q.showing ? howForHop(q.showing, q.total) : null;
  if (q.kind === 'story' && q.type === 'need') { const m = q.text.match(/\d+/g).map(Number); return m.length === 2 ? howForHop(Math.min(...m), Math.max(...m)) : null; }
  if (q.kind === 'rline' || q.kind === 'rnum') { const u = q.hi - q.lo; return { ids: ['rnd'], unit: u < 10 ? 10 : Math.min(u, 1000), half: q.pos === 0.5 }; }
  if (q.kind === 'fof') return q.part && !q.pct ? { ids: ['frof'], many: q.n > 1 } : null;
  if (q.kind === 'share') return q.whole ? null : { ids: ['frof'], bag: true };
  if (q.kind === 'expr' && !q.two) {
    const m = /^(\d+) ([−+×÷]) (\d+)$/.exec(q.text); if (!m) return null;
    const a = +m[1], b = +m[3];
    if (m[2] === '×') return howForTimes(a, b, yr);
    if (m[2] === '÷') return howForDiv(a, b);
    if (m[2] === '−') return howForBack(a, b);
    return Math.min(a, b) < 10 && Math.max(a, b) < 100 && a % 10 + b % 10 > 10 ? { ids: ['ten'], big: Math.max(a, b) > 9 } : null;
  }
  if (q.kind === 'bal') return /^[\d☐]+ \+ [\d☐]+ = [\d☐]+ \+ [\d☐]+$/.test(q.text) ? { ids: ['bal'] } : null;
  return null;
}
// and with a whole sheet of these settings?
function howForSheet(a, c) {
  if (!c) return null;
  const has = o => (c.ops || []).includes(o);
  if (a === 'addsub' && c.yr > 0) return c.yr <= 2 ? { ids: [...(has('+') ? ['ten'] : []), ...(has('-') ? ['back'] : [])], big: c.yr === 2 } : { ids: [...(has('+') ? ['carry'] : []), ...(has('-') ? ['brk'] : [])] };
  if (a === 'muldiv' && c.yr <= 5) {
    const y = c.yr, t = !has('*') ? [] : y <= 2 ? ['count'] : y === 3 ? ['count', 'split', 'near'] : ['split', 'near', 'half'];
    const v = !has('/') ? [] : y <= 2 ? ['share'] : ['share', 'divs']; // Sam: share it out opens first, it's the easier one
    if (!t.length && !v.length) return null;
    return { ids: [...v, ...t], big: y >= 4, bag: y === 1, rem: y === 5 };
  }
  if (a === 'arrays') return c.pb.some(x => x > 5) ? { ids: ['split', 'near'] } : { ids: ['count'] };
  if (a === 'bal' && c.yr <= 4) return { ids: ['bal'] };
  const kind = k => (c.kinds || []).includes(k);
  if (a === 'missing' && has('+')) return { ids: ['hop'], big: c.a > 1 };
  if (a === 'splat' && c.yr === 3) return { ids: ['hop'], big: true };
  if (a === 'dbl' && kind('double')) return { ids: ['twice'], big: c.yr > 2 };
  if (a === 'clock' && c.yr > 1 && kind('face')) return { ids: ['clk'], by: c.yr === 2 ? 15 : c.yr === 3 ? 5 : 1 };
  if (a === 'round') return { ids: ['rnd'], unit: c.yr === 2 ? 10 : 100 };
  if (a === 'dec' && kind('ten')) return { ids: ['by10'], k: c.yr === 4 ? 1 : 2 };
  if (a === 'fof' && kind('part')) return { ids: ['frof'], many: c.yr > 4 };
  if (a === 'parts' && kind('write')) return { ids: ['frof'], bag: true };
  return null;
}

// the page it plays on. H: what is showing now
let H = null;
const howStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const rgb = h => h.length === 4 ? [1, 2, 3].map(i => parseInt(h[i] + h[i], 16)) : [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); // INK is #111
const ease = x => x * x * (3 - 2 * x), clamp1 = x => Math.max(0, Math.min(1, x));
function openHow(h, q = null) {
  if (!h) return;
  H = { ...h, q, run: 0, busy: performance.now() + 400, t0: Date.now() };
  $('#showS').classList.toggle('little', reads());
  $('#showX').textContent = q || screen === 'sheet' ? '‹ Back to my sheet' : '‹ Back';
  const both = h.ids.some(i => TIMES_HOW.includes(i)) && h.ids.some(i => DIV_HOW.includes(i));
  $('#showT').hidden = h.ids.length > 1; $('#showTabs').hidden = h.ids.length < 2;
  $('#showTabs').innerHTML = h.ids.map(i => `<button data-how="${i}">${both ? (TIMES_HOW.includes(i) ? '× ' : '÷ ') : ''}${HOW_NAME[i]}</button>`).join('');
  $('#showS').hidden = false;
  setHow(h.ids[0]);
}
// another method: on the same sum when it suits
function setHow(id) {
  const keep = H.nums && howOk(id, H.nums, H.q) ? H.nums : null;
  H.id = id; $('#showT').textContent = HOW_NAME[id];
  for (const b of $('#showTabs').children) b.setAttribute('aria-pressed', b.dataset.how === id);
  newHow(keep || howPick(H, id));
}
function newHow(nums) {
  H.nums = nums;
  const S = H.scene = HOW[H.id](H.nums), n = S.caps.length;
  for (const it of S.items) { // fill in every step's state from the one before
    let was = { x: 0, y: 0, o: 1, f: INK };
    it.st = range(0, n - 1).map(i => { was = { ...was, at: undefined, ax: undefined, ay: undefined, ...(it.k[i] || {}) }; return was; });
  }
  const g = it => `<g class="hi">${it.s}</g>`;
  const pic = $('#showPic');
  pic.setAttribute('viewBox', S.box.join(' '));
  pic.innerHTML = S.items.filter(i => !i.plank).map(g).join('') + `<g id="showPlank">${S.items.filter(i => i.plank).map(g).join('')}</g>`;
  const els = pic.querySelectorAll('.hi');
  [...S.items.filter(i => !i.plank), ...S.items.filter(i => i.plank)].forEach((it, i) => { it.el = els[i]; });
  playHow();
}
function drawHow(p) {
  const S = H.scene, i = Math.min(Math.floor(p), S.caps.length - 1), j = Math.min(i + 1, S.caps.length - 1), t = p - i;
  H.p = p;
  for (const it of S.items) {
    const a = it.st[i], b = it.st[j], part = ([lo, hi] = [0, 1]) => ease(clamp1((t - lo) / (hi - lo))), e = part(b.at), mix = (x, y, k = e) => x + (y - x) * k;
    it.el.setAttribute('transform', `translate(${mix(a.x, b.x, b.ax ? part(b.ax) : e).toFixed(3)} ${mix(a.y, b.y, b.ay ? part(b.ay) : e).toFixed(3)})`);
    it.el.setAttribute('opacity', mix(a.o, b.o).toFixed(3));
    const A = rgb(a.f), B = rgb(b.f);
    it.el.setAttribute('fill', `rgb(${A.map((v, k) => Math.round(mix(v, B[k]))).join(',')})`);
  }
  if (S.rot) { const e = ease(clamp1((t - 0.5) / 0.5)); $('#showPlank').setAttribute('transform', `rotate(${(S.rot[i] + (S.rot[j] - S.rot[i]) * e).toFixed(2)})`); }
}
const howSay = () => { if (reads()) say(signWords(H.scene.caps[H.step])); };
function stepHow(s) {
  const h = H, S = h.scene, id = ++h.run, from = h.p, last = S.caps.length - 1, ms = Math.abs(s - from) * ((S.ms || [])[Math.max(s, Math.ceil(from))] || 1100);
  h.step = s;
  $('#showEq').innerHTML = S.eq(s).map(([t, on]) => on ? `<span>${t}</span>` : '').join('');
  $('#showCap').textContent = S.caps[s];
  $('#showBack').disabled = s === 0; $('#showNext').disabled = s === last;
  $('#showTip').textContent = s === last ? '' : 'or tap anywhere';
  howSay();
  if (howStill() || !ms) return drawHow(s);
  const t0 = performance.now(); h.busy = Math.max(h.busy, t0 + ms);
  requestAnimationFrame(function f(t) {
    if (H !== h || h.run !== id) return;
    const k = clamp1((t - t0) / ms); drawHow(from + (s - from) * k);
    if (k < 1) requestAnimationFrame(f);
  });
}
// one step on, when she asks (Sam: so they take each step in). A tap while things are
// still moving does nothing, so quick tapping can't skip a step.
function nextHow() {
  if (!H || performance.now() < H.busy || H.step >= H.scene.caps.length - 1) return;
  H.busy = performance.now() + 400;
  stepHow(H.step + 1);
}
function playHow() { H.p = 0; drawHow(0); stepHow(0); }
function closeHow() {
  if (!H) return;
  H.run++;
  if (sheetStart && !sheetDone) sheetStart += Date.now() - H.t0; // watching is not part of her time
  H = null; $('#showS').hidden = true;
  try { speechSynthesis.cancel(); } catch (e) {}
}
$('#showX').onclick = closeHow;
$('#showS').onclick = e => { if (!e.target.closest('button') || e.target.closest('#showNext')) nextHow(); }; // Next, or anywhere that isn't another button
$('#showBack').onclick = () => { H.busy = 0; stepHow(Math.max(0, H.step - 1)); };
$('#showPlay').onclick = playHow;
$('#showNew').onclick = () => newHow(howPick(H, H.id, H.nums));
$('#showTabs').onclick = e => { const b = e.target.closest('[data-how]'); if (b) setHow(b.dataset.how); };
$('#showSay').onclick = howSay;
$('#howBtn').onclick = () => openHow(howForSheet(act, draft));
addEventListener('keydown', e => { if (e.key === 'Escape') closeHow(); });
addEventListener('popstate', closeHow);

