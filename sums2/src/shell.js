// Three sheets: every screen except the sheet itself (that is engine.js, from /sums).
// Uses the engine's own names: ACTS, players, current, year, act, cfg, cards, G, say...
// and swaps a few of its functions for ones that know about the day's three sheets.
'use strict';

// ---------- saved things (every name starts sums2-) ----------
const FIRST_CODE = '0987';                         // grown-ups' code until it is changed on their page
const code = () => store.get('sums2-code', FIRST_CODE);
const blank = id => ({ id, base: {}, log: [], day: null, skip: {}, focus: [], n: 6 });
const pKey = id => 'sums2-p-' + id;
const loadP = id => ({ ...blank(id), ...store.get(pKey(id), {}) });
const saveP = p => { if (p && p.id !== 'guest') store.set(pKey(p.id), p); };   // Everyone: nothing is kept
let P = null;                                      // the child who is here now
const yr6 = () => Math.min(year, TOP_YEAR);
const young = () => reads();                       // Years 0 to 2: spoken, big, no reading

// finished sheets with their handwriting: IndexedDB (localStorage is too small)
const Sheets = (() => {
  const mem = new Map();
  let db = null;
  const open = () => db || (db = new Promise((res, rej) => {
    const r = indexedDB.open('sums2', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('sheets', { keyPath: 'id' }).createIndex('p', 'p');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const run = (mode, f) => open().then(d => new Promise((res, rej) => {
    const q = f(d.transaction('sheets', mode).objectStore('sheets'));
    q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
  }));
  return {
    put: s => run('readwrite', o => o.put(s)).catch(() => { mem.set(s.id, s); }),
    get: id => run('readonly', o => o.get(id)).catch(() => null).then(s => s || mem.get(id) || null),
    of: p => run('readonly', o => o.index('p').getAll(p)).catch(() => []).then(l => [...l, ...[...mem.values()].filter(s => s.p === p)].sort((a, b) => b.t - a.t)),
    del: id => { mem.delete(id); return run('readwrite', o => o.delete(id)).catch(() => {}); },
  };
})();

// Names and scores from /sums are read, never written: a child there turns up here with
// what they have done so far, and sheets done over there keep counting.
function bringOver() {
  let theirs = []; try { theirs = JSON.parse(localStorage.getItem('sums-players')) || []; } catch (e) {}
  const gone = store.get('sums2-gone', []);
  for (const p of theirs) {
    if (!p || !p.id || gone.includes(p.id)) continue;
    if (!players.some(x => x.id === p.id)) {
      const y = p.year != null ? p.year : p.age ? Math.min(8, Math.max(0, p.age - 4)) : 1;
      players.push({ id: p.id, name: p.name, year: y, yy: p.yy || new Date().getFullYear() });
      rollYears(players); store.set('sums2-players', players);
    }
    let rec = null; try { rec = JSON.parse(localStorage.getItem('sums-rec-' + p.id)); } catch (e) {}
    if (!rec || !Array.isArray(rec.history)) continue;
    const q = loadP(p.id), have = new Set(q.log.map(e => e.id)), dead = new Set(q.dead || []), me = players.find(x => x.id === p.id);
    let added = 0;
    for (const h of rec.history) {
      const id = 'o' + h.t; if (have.has(id) || dead.has(id) || !h.n) continue;
      const s = stepFromKey(h.k), a = s ? s.a : h.k.includes('~') ? h.k.split('~')[0] : 'sums';
      if (!ACTS[a]) continue;
      if (s && !q.base[a]) q.base[a] = { i: startStep(a, Math.min(me.year, TOP_YEAR)), t: 0 };
      q.log.push({ id, t: h.t, a, i: s ? s.i : null, n: h.n, first: h.first, ms: h.ms, old: 1 }); added++;
    }
    if (added) { q.log.sort((x, y) => x.t - y.t); saveP(q); }
  }
}

// ---------- small pieces ----------
const app = $('#app');
const icon = {
  play: '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M16 4l-9 8 9 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  go: '<svg viewBox="0 0 24 24"><path d="M8 4l9 8-9 8" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  tick: '<svg viewBox="0 0 24 24"><path d="M4 13l5 6L20 5" fill="none" stroke="#1d6b35" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  say: '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M15 9q2 3 0 6M18 6.500q4 5.500 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  swap: '<svg viewBox="0 0 24 24"><path d="M4 9h14l-4-4M20 15H6l4 4" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chest: '<svg viewBox="0 0 80 72"><g fill="#fff" stroke="#111" stroke-width="3"><rect x="4" y="3" width="72" height="66"/><path d="M4 25h72M4 47h72"/></g><path d="M33 14h14M33 36h14M33 58h14" stroke="#111" stroke-width="4" stroke-linecap="round"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M3 5h6v5h6v5h6v5" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M3 20v-5h6v-5h6V5h6" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"/></svg>',
};
const ic = (k, c = '') => `<span class="ic ${c}" aria-hidden="true">${icon[k]}</span>`;
const nameOf = a => ACTS[a].name;
const btn = (label, go, cls = '', more = '') => `<button class="b ${cls}" data-go="${go}" ${more}>${label}</button>`;
const bar = (title, right = '', back = '', backTo = 'today') => `<div class="top">${back !== null && back !== '' ? `<button class="bk" data-go="${backTo}" aria-label="Back to ${esc(back === ' ' ? 'the last page' : back)}">${ic('back')}${back === ' ' ? '' : `<span>${back}</span>`}</button>` : ''}<h1>${title}</h1><div class="right">${right}</div></div>`;
const speech = (words, attrs = '') => `<div class="speech"><button class="sayb" data-go="again" aria-label="Say it again">${ic('say')}</button><span ${attrs}>${esc(words)}</span></div>`;
const chestBtn = (go, words = 'Open the drawers') => `<button class="chest" data-go="${go}" ${young() ? `aria-label="${words}"` : ''}>${ic('chest', 'big')}${young() ? '' : words}</button>`;

// the settings for one step of an activity
function stepCfg(a, i, over = {}) {
  const s = PATH[a][i], c = { ...ACTS[a].defaults(group()), ...s.c };
  const o = (ACTS[a].options || []).find(x => x.key === 'kinds');
  if (o && !s.c.kinds) c.kinds = fitting(o, c);
  if (!ACTS[a].noCount) { const cs = countsOf(a), want = s.n || (P && P.n) || 6; c.n = cs.reduce((b, x) => Math.abs(x - want) < Math.abs(b - want) ? x : b); }
  Object.assign(c, over);
  return fitOpts(a, c);
}
// a real question, printed small: z is how much smaller than on the sheet
function question(q, z = 1) {
  const m = qMarkup(q);
  return `<span class="pv" aria-hidden="true" style="--z:${z}"><span class="in card"><span class="qv ${m.cls}" style="${Object.entries(m.vars).map(([k, v]) => `${k}:${v}`).join(';')}">${m.html}</span></span></span>`.replace(/<button/g, '<span').replace(/<\/button>/g, '</span>');
}
const samples = (a, c, k) => { const out = [], seen = new Set(); for (let t = 0; t < 40 && out.length < k; t++) { const q = ACTS[a].make(c), id = qId(q); if (!seen.has(id)) { seen.add(id); out.push(q); } } return out; };
function peek(a, i, z = 1, k = 1) {
  if (!ACTS[a].make) return `<span class="pv pic" aria-hidden="true">${ACTS[a].pic}</span>`;
  return samples(a, i == null ? loadCfg(a) : stepCfg(a, i), k).map(q => question(q, z)).join('');
}

// ---------- moving between pages ----------
let where = null, words = '', armed = null, backTo = null;
function page(name, html, { say: s = '', back = null, keep = false } = {}) {
  where = name; words = s; armed = null; backTo = back;
  dropViews();
  app.innerHTML = html; app.className = 'p-' + name + (P && young() ? ' young' : '');
  show('app');
  if (!keep) scrollTo(0, 0);
  if (s) say(s);
}
const GO = {};                                     // what each button does: data-go="name:first:second"
function go(s) { const [k, ...r] = s.split(':'); GO[k](...r); }
app.addEventListener('click', e => {
  const b = e.target.closest('[data-go]'); if (!b || b.disabled) return;
  // for children who can't read, the first tap says what it is and the second opens it
  if (b.dataset.say && P && young() && armed !== b) {
    if (armed) armed.classList.remove('armed');
    armed = b; b.classList.add('armed'); say(b.dataset.say); return;
  }
  go(b.dataset.go);
});
GO.again = () => say(words);
// the tablet's own back button goes back a page here, not out of the site
addEventListener('popstate', () => {
  if (where === 'names' && screen === 'app') { history.back(); return; }
  history.pushState(1, '');
  if (screen !== 'app') $('#backBtn').click(); else go(backTo || 'names');
});

// ---------- who is here ----------
GO.names = () => {
  leaveSheet(); S = null; P = null; current = null; year = null; view = null; unlocked = false;
  for (const k of cards) ro.unobserve(k.work);
  cards = []; sheetAct = null; $('#sheet').innerHTML = ''; G = null;
  const tile = (id, nm, sub, k) => `<button class="paper person r${k % 3}" data-go="who:${esc(id)}"><b>${esc(nm)}</b>${sub ? `<span>${sub}</span>` : ''}</button>`;
  page('names', bar('', btn('Grown-ups', 'lock', 'quiet')) + `<h2 class="ask">Who is here?</h2><div class="people">${players.map((p, k) => tile(p.id, p.name, '', k)).join('')}${tile('guest', 'Everyone', 'No name, nothing kept', players.length)}${players.length ? '' : `<button class="paper person add" data-go="lock:add"><b>+ Add a child</b><span>For a grown-up</span></button>`}</div>`);
};
GO.who = id => {
  current = id; const p = player(id);
  if (id === 'guest') return GO.askyear();
  P = loadP(id); setYear(p.year == null ? 1 : p.year); GO.today();
};
GO.askyear = () => {
  current = 'guest';
  page('year', bar('', '', 'Names', 'names') + `<h2 class="ask">What year are you in?</h2><div class="years">${range(0, TOP_YEAR).map(y => `<button class="paper" data-go="gyear:${y}"><span>Year</span><b>${y}</b></button>`).join('')}</div>`, { say: 'What year are you in?', back: 'names' });
};
GO.gyear = y => { P = blank('guest'); setYear(+y); GO.today(); };

// ---------- today's three ----------
// day = { d, slots: [{ r: 'know' | 'work' | 'pick', a, i, id (when done) }], opts: [three to pick from] }
function today() {
  const now = Date.now();
  if (!P.day || P.day.d !== dayKey(now)) {
    const c = chooseThree(P, year, now);
    P.day = { d: dayKey(now), slots: [{ r: 'know', ...c.know }, { r: 'work', ...c.work }, { r: 'pick', ...(young() ? c.pick[0] : {}) }], opts: c.pick };
    saveP(P);
  }
  return P.day;
}
const left = () => today().slots.filter(s => !s.id).length;
const busy = () => { const d = today(); return [...d.slots.map(s => s.a), ...(d.slots[2].a ? [] : d.opts.map(o => o.a))].filter(Boolean); };
const started = s => S && !sheetDone && S.a === s.a && S.i === s.i && hasWork();
const TAG = { know: 'One you know', work: 'One to work on', pick: 'You choose' };
const LEFT = ['', 'One to go', 'Two to go'];

function slotCard(s, k) {
  if (s.id) return `<div class="slot"><button class="paper sheet done r${k}" data-go="${P.id === 'guest' ? 'today' : 'old:' + s.id}" aria-label="${esc(nameOf(s.a))}, done">${ic('tick', 'huge')}<b>${nameOf(s.a)}</b><span>${young() ? '' : P.id === 'guest' ? 'Done.' : 'Done. It’s in your folder.'}</span></button><span class="under"></span></div>`;
  if (young()) return `<div class="slot"><button class="paper sheet y r${k}" data-go="slot:${k}" aria-label="${esc(nameOf(s.a))}"><b>${nameOf(s.a)}</b><span class="q one">${peek(s.a, s.i)}</span><span class="goB">${ic('go')}</span></button></div>`;
  if (s.r === 'pick' && !s.a) return `<div class="slot"><div class="paper sheet choose r2"><span class="tag">${TAG.pick}</span><b>Pick any one</b><div class="opts3">${today().opts.map((o, j) => `<button data-go="opt:${j}"><span class="q">${peek(o.a, o.i, 0.55)}</span><span>${nameOf(o.a)}</span></button>`).join('')}</div></div><span class="under">${chestBtn('chest')}</span></div>`;
  return `<div class="slot"><button class="paper sheet r${k}" data-go="slot:${k}"><span class="tag${s.r === 'work' ? ' hot' : ''}">${TAG[s.r]}</span><b>${nameOf(s.a)}</b><span class="q two">${peek(s.a, s.i, 1, 2)}</span>${started(s) ? '<span class="carry">Carry on</span>' : ''}</button><span class="under">${s.r === 'pick' ? chestBtn('chest') : `<button class="swap" data-go="swap:${k}">${ic('swap')}Swap this one</button>`}</span></div>`;
}
GO.today = () => {
  leaveSheet(); if (!P) return GO.names();
  const d = today(), n = left(), nm = P.id === 'guest' ? '' : esc(player(P.id).name);
  if (!n) return GO.alldone();
  const right = (P.id === 'guest' || young() && !P.log.some(e => !e.old) ? '' : btn('My folder', 'folder', young() ? 'quiet' : '')) + btn(nm ? `Not ${nm}?` : 'Names', 'names', 'quiet') + btn('Grown-ups', 'lock', 'quiet');
  const three = `<div class="three">${d.slots.map(slotCard).join('')}</div>`;
  if (young()) {
    const s = n === 3 ? 'Here are three sheets. Tap the one you want. If you want something else, tap the drawers.' : `${n === 2 ? 'Two' : 'One'} to go. Tap the one you want, or tap the drawers.`;
    return page('today', bar('', right) + three + `<div class="foot2">${speech(s)}${chestBtn('else')}</div>`, { say: s, back: 'names' });
  }
  const head = n === 3 ? `Three sheets for today${nm ? ', ' + nm : ''}` : n === 2 ? 'One done, two to go' : 'Two done, one to go';
  page('today', bar(head, right) + `<p class="lead">${n === 3 ? 'Do them in any order. If you don’t fancy one, swap it. Or open the drawers and find your own.' : 'Stop for a bit if you like. The rest will wait.'}</p>` + three, { back: 'names' });
};
GO.slot = k => { const s = today().slots[k]; startSheet(s.a, s.i, { slot: +k }); };
GO.opt = j => { const o = today().opts[j]; startSheet(o.a, o.i, { slot: 2 }); };

// something instead of one of the three
GO.swap = k => {
  const s = today().slots[k], w = swaps(P, year, Date.now(), s.a, busy());
  const row = (t, l) => l.length ? `<h2>${t}</h2><div class="alts">${l.map(o => `<button class="paper alt" data-go="swapto:${k}:${o.a}:${o.i}"><span class="q">${peek(o.a, o.i, 0.8)}</span><b>${nameOf(o.a)}</b></button>`).join('')}</div>` : '';
  page('swap', bar('What would you like instead?', '', 'Today') + `<div class="swapw"><div class="mine"><div class="paper r0"><b>${nameOf(s.a)}</b><span class="q">${peek(s.a, s.i)}</span></div><p>It goes back in the drawer. You can do it another day.</p>${btn('Keep this one', 'today')}${chestBtn('chest')}</div><div class="rest">${row('A bit like it', w.like)}${row('Something different', w.other)}</div></div>`, { back: 'today' });
};
GO.swapto = (k, a, i) => { const s = today().slots[k]; P.skip[s.a] = Date.now(); s.a = a; s.i = +i; saveP(P); GO.today(); };
// the same for a child who can't read: six pictures, then the drawers
GO.else = () => {
  const w = swaps(P, year, Date.now(), today().slots.find(s => !s.id)?.a || 'howmany', busy(), 7), l = [...w.other, ...w.like].slice(0, 6);
  const s = 'Tap one to hear what it is. Tap it again to do it. Or tap the drawers.';
  page('else', bar('', '', ' ') + `<div class="six">${l.map(o => `<button class="paper alt" data-go="take:${o.a}:${o.i}" data-say="${esc(nameOf(o.a))}"><span class="q">${peek(o.a, o.i, 0.8)}</span><b>${nameOf(o.a)}</b></button>`).join('')}</div><div class="foot2">${speech(s)}${chestBtn('chest')}</div>`, { say: s, back: 'today' });
};

// ---------- the drawers ----------
GO.chest = () => {
  leaveSheet();
  const s = 'These are the drawers. Tap one to hear what is inside. Tap it again to open it.';
  const open = left() > 0;
  page('chest', bar(young() ? '' : 'The drawers', P.id !== 'guest' && !young() ? btn('My folder', 'folder') : '', young() ? ' ' : 'Today')
    + (young() ? '' : `<p class="lead">Everything is in here.${open ? ' Any sheet you take out counts as one of today’s three.' : ''}</p>`)
    + `<div class="cabinet">${DRAWERS.map((d, k) => `<button data-go="drawer:${k}" data-say="${esc(d.name)}"><span class="dp">${ACTS[d.pic].pic}</span><span class="dn"><b>${d.name}</b>${young() ? '' : `<span>${d.acts.map(nameOf).join(', ')}</span>`}</span><i></i></button>`).join('')}</div>`
    + (young() ? `<div class="foot2">${speech(s)}</div>` : ''), { say: young() ? s : '', back: 'today' });
};
GO.drawer = k => {
  k = +k; const D = DRAWERS[k];
  const group = a => {
    if (OWN.includes(a)) return `<div class="grp"><b>${nameOf(a)}</b><div class="steps"><button data-go="own:${a}" data-say="${esc(nameOf(a))}">${peek(a, null, 0.55)}</button></div></div>`;
    const f = follow(P, a, yr6()), here = f.all.length ? f.i : -1;
    return `<div class="grp"><b>${nameOf(a)}</b><div class="steps">${PATH[a].map((s, i) => `<button data-go="take:${a}:${i}" data-say="${esc(nameOf(a))}" class="${i === here ? 'here' : ''}" aria-label="${esc(nameOf(a))}, ${i + 1} of ${PATH[a].length}${i === here ? ', where you are' : ''}">${peek(a, i, 0.55)}</button>`).join('')}</div></div>`;
  };
  const s = `${D.name}. Tap one to hear what it is. Tap it again to do it.`;
  page('drawer', bar(young() ? '' : 'The drawers', '', young() ? ' ' : 'Today', young() ? 'chest' : 'today')
    + `<div class="tabs">${DRAWERS.map((d, j) => `<button data-go="drawer:${j}" ${j === k ? 'aria-current="true"' : ''}><span>${ACTS[d.pic].pic}</span>${d.name}</button>`).join('')}</div>`
    + `<div class="inside"><div class="ends"><span>Easier</span><i></i><span>Harder</span></div>${D.acts.map(group).join('')}</div>`
    + (young() ? `<div class="foot2">${speech(s)}</div>` : ''), { say: young() ? s : '', back: 'chest' });
  const cur = app.querySelector('.tabs [aria-current]'); if (cur) cur.parentElement.scrollLeft = cur.offsetLeft - 40;
  for (const st of app.querySelectorAll('.steps')) { const h = st.querySelector('.here'); if (h) st.scrollLeft = h.offsetLeft - st.offsetLeft - 60; }
};
// Sums and Missing number: the keypad page from /sums, a sheet she makes herself
GO.own = a => { act = a; goSetup('home'); if (young()) say('Choose, then press Start.'); };

// taking one out: real questions, then what kind, how hard, how many
let O = null;
GO.take = (a, i) => { if (young()) return startSheet(a, +i); O = { a, i: +i, over: {} }; drawTake(); };
function drawTake(keep) {
  const { a, i } = O, c = O.c = stepCfg(a, i, O.over), steps = PATH[a], A = ACTS[a];
  const kinds = ['kinds', 'ops'].map(key => {
    const o = (A.options || []).find(x => x.key === key); if (!o) return '';
    const own = steps[i].c[key] || fitting(o, c); if (own.length < 2) return '';
    return `<h2>${key === 'ops' ? 'Which signs?' : 'What kind?'}</h2><div class="picks">${own.map(v => { const L = o.values.map(x => Array.isArray(x) ? x : [x, x]).find(x => x[0] === v)[1]; return `<button data-go="kind:${key}:${v}" aria-pressed="${c[key].includes(v)}">${String(L).replace(/\s*\([^)]*Year[^)]*\)|\s*\(100 in.*\)/, '')}</button>`; }).join('')}</div>`;
  }).join('');
  page('take', bar(nameOf(a), '', 'The drawers', 'drawer:' + drawerOf(a)) + `<div class="takew"><button class="paper what" data-go="more"><b>This is what you get</b><span class="q4">${A.make ? samples(a, c, 4).map(q => question(q)).join('') : peek(a, i)}</span>${A.make ? '<span>Tap for different ones.</span>' : ''}</button><div class="how">${kinds}`
    + (steps.length > 1 ? `<h2>How hard?</h2><div class="picks"><button data-go="hard:-1" ${i ? '' : 'disabled'}>${ic('down')}Easier</button><button aria-pressed="true" data-go="more">This one</button><button data-go="hard:1" ${i < steps.length - 1 ? '' : 'disabled'}>${ic('up')}Harder</button></div>` : '')
    + (A.noCount ? '' : `<h2>How many?</h2><div class="picks">${countsOf(a).map(n => `<button data-go="many:${n}" aria-pressed="${n === c.n}">${n}</button>`).join('')}</div>`)
    + btn('Start', 'begin', 'main') + (howForSheet(a, c) ? btn(ic('play') + 'See how it works', 'how', 'quiet seehow') : '') + `</div></div>`, { back: 'drawer:' + drawerOf(a), keep });
}
GO.more = () => drawTake(true);
GO.hard = d => { O.i += +d; const n = O.over.n; O.over = n ? { n } : {}; drawTake(true); };
GO.many = n => { O.over.n = +n; if ([6, 12].includes(+n) && String(countsOf(O.a)) === '6,12') { P.n = +n; saveP(P); } drawTake(true); };
GO.kind = (key, v) => {
  const cur = O.c[key], own = PATH[O.a][O.i].c[key] || fitting(ACTS[O.a].options.find(o => o.key === key), O.c), on = cur.filter(x => own.includes(x));
  if (on.includes(v)) { if (on.length > 1) O.over[key] = on.filter(x => x !== v); } else O.over[key] = [...on, v];
  drawTake(true);
};
GO.how = () => openHow(howForSheet(O.a, O.c));
GO.begin = () => startSheet(O.a, O.i, { over: O.over });

// ---------- a sheet ----------
// S = the sheet in hand: { id, a, i (step; null for the keypad ones), slot, over }
let S = null;
const hasWork = () => playScreen === 'grid' ? !!(G && !G.done && G.placed) : cards.some(c => c.strokes.length || c.pick.length || c.first !== null);
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function startSheet(a, i, { slot = null, over = {}, fresh = false } = {}) {
  if (!fresh && S && S.a === a && S.i === i && !sheetDone && !(G && G.done) && hasWork() && !Object.keys(over).length) { act = a; if (slot != null) S.slot = slot; return show(playScreen); }
  leaveSheet();
  act = a; S = { id: newId(), a, i, slot, over };
  const c = i == null ? loadCfg(a) : stepCfg(a, i, over);
  if (ACTS[a].grid) startGrid(c); else { G = null; buildSheet(c); show('sheet'); }
  if (young()) say(sheetSay());
}
// put a sheet in the log (again, if it is already there)
function record(e) {
  if (!P) return;
  P.log = P.log.filter(x => x.id !== e.id); P.log.push(e); P.log.sort((x, y) => x.t - y.t); P.log = P.log.slice(-5000);
  if (e.i != null && !P.base[e.a]) P.base[e.a] = { i: startStep(e.a, yr6()), t: 0 };
  saveP(P);
}
const tidy = s => s.map(p => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100]);
function keepSheet(e) {
  if (!P || P.id === 'guest') return;
  const list = playScreen === 'grid' ? [] : cards.map(k => ({ q: k.q, s: k.strokes.map(tidy), pick: k.pick, first: k.first, was: k.first === false ? k.firstRead : undefined, state: k.el.dataset.state }));
  Sheets.put({ ...e, p: P.id, n0: cfg.n, tall: !!ACTS[e.a].tall, cards: list });
  // ask the browser not to throw the folder away when space is short
  if (navigator.storage && navigator.storage.persist && !store.get('sums2-asked', 0)) { store.set('sums2-asked', 1); navigator.storage.persist().catch(() => {}); }
}
// leaving one unfinished: what was tried still says something about the level
function leaveSheet() {
  if (!S || !P || sheetDone || playScreen === 'grid') return;
  const tried = cards.filter(c => c.first !== null);
  if (tried.length < 3) return;
  const e = { id: S.id, t: Date.now(), a: S.a, i: S.i, n: tried.length, first: tried.filter(c => c.first).length, ms: sheetStart ? Date.now() - sheetStart : 0, part: 1 };
  const had = P.log.find(x => x.id === S.id);
  if (had && had.n === e.n && had.first === e.first) return;
  record(e); keepSheet(e);
}
addEventListener('pagehide', leaveSheet);

const engineSave = saveResult;
saveResult = function (key, ms, first, n) {
  const res = current === 'guest' ? { isBest: true, best: ms, hadPrev: false, first, t: Date.now(), player: current } : engineSave(key, ms, first, n);
  if (!S || S.a !== act) S = { id: newId(), a: act, i: null, slot: null, over: {} };
  const e = { id: S.id, t: res.t, a: S.a, i: S.i, n, first, ms };
  record(e); S.saved = e;
  // it counts as one of the three: the one it was, or the first still waiting ("You choose" first)
  const d = today(), order = [S.slot, 2, 0, 1].filter(k => k != null), k = order.find(k => !d.slots[k].id);
  if (k != null) { Object.assign(d.slots[k], { a: S.a, i: S.i, id: S.id }); saveP(P); }
  return res;
};
const engineScore = updateScore;
updateScore = function () {
  engineScore();
  if (!sheetDone) { $('#markBtn').textContent = 'Mark'; return; }
  $('#markBtn').textContent = 'Next'; $('#workBtn').hidden = true;
  // finished, or "I was right the first time" tapped afterwards
  if (S && S.saved && P) {
    const right = cards.filter(c => c.first === true).length;
    if (S.saved.first !== right) { S.saved.first = right; record(S.saved); }
    keepSheet(S.saved);
  }
};
$('#markBtn').onclick = () => { if (screen === 'grid' ? G && G.done : sheetDone) return finish(); if (screen === 'sheet') mark(); };

// a bit easier, a bit harder: under every sheet, on past their own year both ways
let sure = 0;
const isNew = (a, i) => !!P && !P.log.some(e => e.a === a && e.i === i && !e.part && e.id !== (S && S.id));
$('#lvHow').onclick = () => openHow(howForSheet(S.a, cfg));
function levelBar() {
  const on = (screen === 'sheet' || screen === 'grid') && S && S.i != null && PATH[S.a].length > 1;
  $('#lvl').hidden = !on; document.body.classList.toggle('lvl', !!on);
  if (!on) return;
  sure = 0;
  $('#lvDown').innerHTML = ic('down') + 'A bit easier'; $('#lvDown').disabled = S.i <= 0;
  // new to her: how it works, if there is an animation of it (openHow, from /sums)
  $('#lvHow').hidden = !(isNew(S.a, S.i) && howForSheet(S.a, cfg)); $('#lvHow').innerHTML = ic('play') + 'See how it works';
  $('#lvUp').innerHTML = ic('up') + 'A bit harder'; $('#lvUp').disabled = S.i >= PATH[S.a].length - 1;
}
function level(d, b) {
  // writing is never thrown away by one tap
  if (!sheetDone && !(G && G.done) && hasWork() && sure !== d) {
    levelBar(); sure = d; b.innerHTML = 'Tap again for a new sheet';
    if (young()) say(d < 0 ? 'Tap again for an easier one.' : 'Tap again for a harder one.');
    return;
  }
  const { a, i, slot } = S; hideDone(); startSheet(a, i + d, { slot, fresh: true });
}
$('#lvDown').onclick = e => level(-1, e.currentTarget);
$('#lvUp').onclick = e => level(1, e.currentTarget);

// the engine's screens (sheet, grid, setup) and ours (app)
show = function (s) {
  if (s !== screen) { scrollTo(0, 0); hideDone(); }
  screen = s;
  const mine = s === 'app', play = s === 'sheet' || s === 'grid';
  app.hidden = !mine; document.querySelector('header').hidden = mine;
  for (const id of ['names', 'year', 'home', 'setup', 'me', 'grid']) $('#' + id + 'S').hidden = id !== s;
  $('#sheet').hidden = s !== 'sheet';
  document.body.classList.toggle('lock', play); document.body.classList.toggle('front', mine);
  const vis = { backBtn: !mine, setupBtn: false, sayBtn: play, workBtn: s === 'sheet' && !sheetDone, markBtn: s === 'sheet' || (s === 'grid' && G && G.done), score: play, meBtn: false };
  for (const id in vis) $('#' + id).hidden = !vis[id];
  applyWorking();
  if (mine) { levelBar(); return; }
  if (s === 'grid' && G && G.done) $('#markBtn').textContent = 'Next';
  $('#backBtn').textContent = s === 'setup' ? '‹ Back' : '‹ Today';
  const d = today(), k = S && S.slot != null ? S.slot : d.slots.findIndex(x => !x.id);
  $('#title').innerHTML = s === 'setup' ? `${esc(nameOf(act))}: make your own` : `${young() ? '' : `<span class="sq">${d.slots.map((x, j) => `<i class="${x.id ? 'd' : ''}${j === k && !sheetDone ? ' on' : ''}">${j + 1}</i>`).join('')}</span>`}${esc(nameOf(act))}`;
  $('#title').className = play ? 'sheetTitle' : '';
  levelBar();
};
$('#backBtn').onclick = () => { if (screen === 'setup') GO.drawer(drawerOf(act)); else GO.today(); };
$('#sayBtn').onclick = () => say(sheetSay());
$('#newBtn').onclick = () => { store.set(cfgStoreKey(act), draft); startSheet(act, null, { fresh: true }); };

// ---------- finished ----------
const num1 = n => ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'][n] || String(n);
function finish() {
  const e = S && S.saved; if (!e) return;
  const n = left(), all = e.first === e.n, fixed = e.n - e.first, firstEver = P.log.filter(x => x.a === e.a).length === 1;
  const title = all ? 'All right first time' : 'All done';
  const line = !all && playScreen !== 'grid' ? `You fixed ${fixed === 1 ? 'one' : num1(fixed).toLowerCase()} and got them all right.` : firstEver ? 'That was a new one for you.' : '';
  const can = S.i != null, down = can && S.i > 0 && e.first / e.n < 0.6, up = can && !down && S.i < PATH[S.a].length - 1;
  const main = n ? (young() ? 'Next' : `Next sheet<small>${LEFT[n]}</small>`) : 'Finished';
  $('#doneS').innerHTML = `<div class="dCard"><div class="dTick">${icon.tick}</div><div id="dTitle">${title}</div>${line ? `<p>${line}</p>` : ''}<div class="dBtns"><button class="primary" data-f="next">${main}</button><button data-f="again">Another like this</button>${up ? `<button data-f="up">${ic('up')}A bit harder</button>` : ''}${down ? `<button data-f="down">${ic('down')}A bit easier</button>` : ''}</div><button id="dLook" data-f="look">Look at my sheet</button></div>`;
  $('#doneS').hidden = false;
  if (young()) say(`${all ? 'All right first time!' : 'All done.'} ${n ? 'Tap the black button for the next one.' : 'That is your three sheets.'}`);
}
showDone = finish;
$('#doneS').addEventListener('click', ev => {
  const b = ev.target.closest('[data-f]'); if (!b) return;
  hideDone();
  const f = b.dataset.f, { a, i, over } = S;
  if (f === 'next') GO.today();
  else if (f === 'again') startSheet(a, i, { over, fresh: true });
  else if (f === 'up') startSheet(a, i + 1, { fresh: true });
  else if (f === 'down') startSheet(a, i - 1, { fresh: true });
});

GO.alldone = async () => {
  const d = today(), es = d.slots.map(s => P.log.find(e => e.id === s.id)).filter(Boolean);
  const fresh = es.find(e => P.log.filter(x => x.a === e.a).length === 1), first = es.reduce((s, e) => s + e.first, 0), n = es.reduce((s, e) => s + e.n, 0);
  const guest = P.id === 'guest', line = (guest ? '' : 'They’re in your folder. ') + (fresh ? `${nameOf(fresh.a)} was new today.` : first === n ? `All ${n} right the first time.` : `${first} of ${n} right the first time.`);
  const s = `That's today's three. ${fresh ? nameOf(fresh.a) + ' was new today. ' : ''}See you next time!`;
  page('alldone', bar('', guest ? '' : btn('My folder', 'folder')) + `<div class="donew"><div class="pile">${d.slots.map((x, k) => `<button class="paper thumb r${k}" data-go="${guest ? 'alldone' : 'old:' + x.id}"><span class="tt1"><b>${nameOf(x.a)}</b>${ic('tick')}</span><span class="q" data-thumb="${x.id}">${guest || ACTS[x.a].grid ? `<span class="pv pic">${ACTS[x.a].pic}</span>` : ''}</span></button>`).join('')}</div><div class="end"><h2>That’s today’s three.</h2>${young() ? '' : `<p>${line}</p>`}${btn(young() ? 'Finish' : 'Finish for today', 'names', 'main')}${btn('Take one more sheet', young() ? 'else' : 'chest', 'quiet')}</div></div>${young() ? `<div class="foot2">${speech(s)}</div>` : ''}`, { say: young() ? s : '', back: 'names' });
  thumbs();
};

// ---------- the folder: old sheets as they were written ----------
let views = [];                                    // cards on show, watched for their size
function dropViews() { for (const v of views) ro.unobserve(v.work); views = []; }
function oldCard(k, box, small) {
  const el = $('#cardT').content.firstElementChild.cloneNode(true), c = { q: k.q, el, work: el.querySelector('.work'), cv: el.querySelector('canvas'), strokes: k.s || [], F: 20, ax: 0, ay: 0 };
  for (const b of el.querySelectorAll('.foot button')) b.remove();
  layout(c); c.pick = k.pick || []; if (k.q.kind === 'tap') paintTap(c);
  for (const b of el.querySelectorAll('button')) b.disabled = true;
  if (small) el.querySelector('.foot').remove();
  else {
    setState(c, k.state === 'wrong' ? 'wrong' : k.first == null ? 'writing' : 'right');
    if (k.first === false) el.querySelector('.read').textContent = k.state === 'right' ? (k.q.kind === 'tap' ? 'second try' : `first ${k.was || 'try different'}`) : '';
  }
  c.work._card = c; box.appendChild(el); ro.observe(c.work); views.push(c);
}
async function thumbs() {
  const here = where;
  for (const t of [...app.querySelectorAll('[data-thumb]')]) {
    const s = await Sheets.get(t.dataset.thumb); if (where !== here || !t.isConnected) return;
    if (t.firstChild) continue;
    if (s && s.cards.length) for (const k of s.cards.slice(0, s.cards[0].q.kind === 'tap' ? 1 : +t.dataset.k || 2)) oldCard(k, t, true);
    else if (s) t.innerHTML = `<span class="pv pic">${ACTS[s.a].pic}</span>`;
  }
}
let folderMany = 15;
GO.folder = async more => {
  leaveSheet(); if (!P) return GO.names();
  folderMany = more ? folderMany + 30 : 15;
  const me = P.id, all = (await Sheets.of(me)).filter(s => !s.part && ACTS[s.a]); if (!P || P.id !== me) return;
  const now = Date.now(), d0 = new Date(); d0.setHours(0, 0, 0, 0);
  const week = d0.getTime() - ((d0.getDay() + 6) % 7) * DAY;               // weeks start on Monday
  const cap = s => new Date(s.t).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  const thumb = (s, k) => `<button class="paper thumb r${k % 3}" data-go="old:${s.id}"><b>${nameOf(s.a)}</b><span class="q" data-k="1" data-thumb="${s.id}"></span><small>${cap(s)}</small></button>`;
  const show1 = all.slice(0, folderMany), sets = [['This week', s => s.t >= week], ['Last week', s => s.t < week && s.t >= week - 7 * DAY], ['Before that', s => s.t < week - 7 * DAY]];
  // the same thing a while ago and now, when there is a gap worth seeing
  let pair = null;
  for (const s of all) { const old = [...all].reverse().find(o => o.a === s.a && s.t - o.t >= 14 * DAY && o.cards.length); if (old && s.cards.length && (!pair || s.t - old.t > pair[0].t - pair[1].t)) pair = [s, old]; }
  page('folder', bar(P.id === 'guest' ? 'Folder' : `${esc(player(P.id).name)}’s folder`, '', 'Today')
    + (all.length ? `<div class="folderw"><div class="weeks">${sets.map(([t, f]) => { const l = show1.filter(f); return l.length ? `<h2>${t}</h2><div class="thumbs">${l.map(thumb).join('')}</div>` : ''; }).join('')}${all.length > folderMany ? btn('Show more', 'folder:1') : ''}</div>${pair ? `<div class="then"><h2>You, a while ago</h2>${thumb(pair[1], 1).replace('data-k="1"', 'data-k="2"')}<h2>You, now</h2>${thumb(pair[0], 1).replace('data-k="1"', 'data-k="2"')}</div>` : ''}</div>`
      : `<p class="lead">Nothing here yet. Every sheet you finish goes in, just as you wrote it.</p>`), { back: 'today', keep: !!more, say: young() ? 'This is your folder. Here are the sheets you have done.' : '' });
  thumbs();
};
let oldFrom = 'folder';
GO.old = async (id, from = where === 'alldone' ? 'today' : where === 'today' ? 'today' : 'folder') => {
  const s = await Sheets.get(id); if (!s) return;
  oldFrom = from;
  const child = unlocked && from === 'child', log = child ? R.log : P.log, e = log.find(x => x.id === id) || s;
  const same = log.filter(x => x.a === s.a && x.i === s.i && x.n === s.n && !x.part && x.ms), best = Math.min(...same.map(x => x.ms));
  const mins = ms => { const t = Math.round(ms / 1000), m = Math.floor(t / 60); return m ? `${m} minute${m > 1 ? 's' : ''}${t % 60 ? ' ' + t % 60 : ''}` : `${t} seconds`; };
  page('old', bar(nameOf(s.a), '', child ? 'Report' : from === 'today' ? 'Today' : 'My folder', child ? 'child:' + R.id : from)
    + `<div class="oldw"><div class="paper front"><div class="ocards${s.tall ? ' tall' : ''}" id="ocards">${s.cards.length ? '' : `<span class="pv pic">${ACTS[s.a].pic}</span>`}</div></div><div class="paper backp"><b>On the back</b><p>${new Date(s.t).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p><p>${e.first} of ${e.n} right the first time${e.part ? ' (not finished)' : ''}</p>${e.part ? '' : `<p>It took ${mins(e.ms)}.</p>${same.length > 1 ? `<p>${e.ms <= best ? 'The quickest like this so far.' : `The quickest like this took ${mins(best)}.`}</p>` : ''}`}`
    + (child ? btn('Someone else did this: delete it', `delsheet:${id}`, 'quiet') : S || P ? btn('Do one like this', s.i == null ? 'own:' + s.a : `like:${s.a}:${s.i}`, 'main') : '') + `</div></div>`, { back: child ? 'child:' + R.id : from });
  for (const k of s.cards) oldCard(k, $('#ocards'));
};
GO.like = (a, i) => startSheet(a, +i, { fresh: true });

// ---------- grown-ups: a code, then the report ----------
// The code keeps children out. It is not security: anyone who can read the page's code can get past it.
let unlocked = false, typed = '', after = '', R = null;
GO.lock = (next = '') => {
  leaveSheet(); typed = ''; after = next;
  if (unlocked) return enter();
  page('lock', bar('Grown-ups', '', P ? 'Today' : 'Names', P ? 'today' : 'names') + `<div class="paper lockw"><h2 id="lockMsg">What’s the code?</h2><div class="dots" aria-hidden="true">${'<i></i>'.repeat(4)}</div><div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<button data-go="key:${k}">${k}</button>`).join('')}<span></span><button data-go="key:0">0</button><button data-go="key:x" aria-label="Rub out">${ic('back')}</button></div></div>`, { back: P ? 'today' : 'names' });
};
function enter() {
  if (after === 'add' || !players.length) return GO.settings();
  GO.child(P && P.id !== 'guest' ? P.id : players[0].id);
}
GO.key = k => {
  if (k === 'x') typed = typed.slice(0, -1); else if (typed.length < 4) typed += k;
  $('#lockMsg').textContent = 'What’s the code?';
  if (typed.length === 4) { if (typed === code()) { unlocked = true; return enter(); } typed = ''; $('#lockMsg').textContent = 'Not that one. Try again.'; }
  app.querySelectorAll('.dots i').forEach((d, j) => d.classList.toggle('on', j < typed.length));
};
addEventListener('keydown', e => { if (where === 'lock' && screen === 'app') { if (/^\d$/.test(e.key)) GO.key(e.key); else if (e.key === 'Backspace') GO.key('x'); } });

const pct = r => r == null ? '–' : Math.round(r * 100) + '%';
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const ago = t => { const d = Math.round((new Date(dayKey(Date.now())) - new Date(dayKey(t))) / DAY); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 7 ? `${d} days ago` : new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); };
const stepName = (a, i) => `Year ${PATH[a][i].y}${PATH[a][i].t ? ': ' + PATH[a][i].t : ''}`;
const againstYear = (s, y) => ({ ahead: `Above Year ${y}`, at: `At Year ${y}`, below: `Below Year ${y}`, new: 'Not tried yet' })[s.at];
const TREND = { '1': 'Going up', '0': 'Steady', '-1': 'Going down' };
const yearOf = id => { const y = player(id).year; return y == null ? 1 : y; };
const guard = () => { if (unlocked) return true; GO.names(); return false; };
const tabs = (id, set) => `<div class="tabs kids">${players.map(p => `<button data-go="child:${esc(p.id)}" ${p.id === id ? 'aria-current="true"' : ''}>${esc(p.name)}</button>`).join('')}<button data-go="settings" ${set ? 'aria-current="true"' : ''}>Settings</button></div>`;
const listed = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];

GO.child = async (id, keep) => {
  if (!guard()) return;
  if (!players.some(p => p.id === id)) return GO.settings();
  R = P && P.id === id ? P : loadP(id);
  const nm = esc(player(id).name), realY = yearOf(id), y = Math.min(realY, TOP_YEAR), r = report(R, y, Date.now()), w = r.week, b = r.before;
  const tried = r.played.length;
  const head = !tried ? `${nm} hasn’t done a sheet yet.` : `${nm} is in Year ${realY}. Of the ${plural(tried, 'skill')} they’ve tried, ${listed([r.ahead ? `${r.ahead} ${r.ahead === 1 ? 'is' : 'are'} above Year ${y}` : '', r.at ? `${r.at} ${r.at === 1 ? 'is' : 'are'} at Year ${y}` : '', r.below ? `${r.below} ${r.below === 1 ? 'is' : 'are'} below it` : ''].filter(Boolean))}.`;
  const stat = (n, l, s = '') => `<div class="stat"><b>${n}</b><span>${l}</span>${s ? `<small>${s}</small>` : ''}</div>`;
  const order = { below: 0, at: 1, ahead: 2 };
  const rows = [...r.played].sort((p, q) => order[p.at] - order[q.at] || (p.rate - q.rate)).map(s => `<button class="srow" data-go="skill:${s.a}"><b>${nameOf(s.a)}${(R.focus || []).includes(s.a) ? ' <em>practising more</em>' : ''}</b><span>${stepName(s.a, s.i)}</span><span class="vs ${s.at}">${againstYear(s, y)}</span><span class="meter"><i style="width:${Math.round(s.rate * 100)}%"></i></span><span class="n">${pct(s.rate)}</span><span class="tr">${s.trend == null ? (s.sure ? '' : 'Early days') : TREND[s.trend]}</span><span class="when">${plural(s.sheets, 'sheet')}, ${ago(s.last)}</span></button>`).join('');
  const li = (l, f, none) => l.length ? `<ul>${l.map(s => `<li><button class="lk" data-go="skill:${s.a}">${nameOf(s.a)}</button>: ${f(s)}</li>`).join('')}</ul>` : `<p>${none}</p>`;
  page('child', bar('For grown-ups', btn('Done', 'names', 'main')) + tabs(id) + `<div class="rep">
    <p class="headline">${head}</p>
    ${realY > TOP_YEAR ? `<p>The sheets stop at Year ${TOP_YEAR}, so everything here is compared with that.</p>` : ''}
    <div class="stats">${stat(w.days, w.days === 1 ? 'day this week' : 'days this week', `${b.days} the week before`)}${stat(w.sheets, w.sheets === 1 ? 'sheet finished' : 'sheets finished', `${b.sheets} the week before`)}${stat(w.n, 'questions', w.ms ? `about ${plural(Math.max(1, Math.round(w.ms / 6e4)), 'minute')}` : '')}${stat(pct(w.rate), 'right first time', b.rate == null ? '' : `${pct(b.rate)} the week before`)}</div>
    <p class="note">“This week” is the last seven days. “Right first time” leaves out answers fixed on a second try.</p>
    ${tried ? `<div class="cols"><section><h2>Practise next</h2>${li(r.practise, s => `${pct(s.rate)} right first time at Year ${s.y}`, 'Nothing stands out.')}</section><section><h2>Going well</h2>${li(r.well, s => `${pct(s.rate)} right first time at Year ${s.y}`, 'Nothing at 90% yet.')}</section><section><h2>Moved lately</h2>${r.moves.length ? `<ul>${r.moves.slice(0, 4).map(m => `<li><button class="lk" data-go="skill:${m.a}">${nameOf(m.a)}</button>: ${m.to > m.from ? 'up' : 'down'} to ${stepName(m.a, m.to)}, ${ago(m.t)}</li>`).join('')}</ul>` : '<p>No moves in the last month.</p>'}</section></div>
    <h2>Each skill against Year ${y}</h2><p class="note">Tap one to see its levels or change where they are. The percentage is right first time over their last five sheets.</p><div class="rows">${rows}</div>
    <h2>By school year</h2><div class="byy">${r.byYear.map(v => `<div><b>Year ${v.y} work${v.y === y ? ' (their year)' : ''}</b><span class="meter"><i style="width:${Math.round(v.first / v.n * 100)}%"></i></span><span>${v.first} of ${v.n} right first time (${pct(v.first / v.n)})</span></div>`).join('')}</div>` : ''}
    <h2>Not tried yet from Year ${y}</h2>${r.untried.length ? `<p>${listed(r.untried.map(s => `<button class="lk" data-go="skill:${s.a}">${nameOf(s.a)}</button>`))}.</p>` : `<p>They’ve tried something from every Year ${y} skill.</p>`}
    <p>${btn('See every skill in every year', 'map')}</p>
    <h2>Their latest sheets</h2><div class="thumbs" id="latest"></div>
    <p class="note">This report only knows about sheets done on this device${R.log.some(e => e.old) ? ', including the ones from the old Sums page (those have scores but no handwriting)' : ''}.</p></div>`, { back: 'names', keep });
  const list = (await Sheets.of(id)).filter(s => ACTS[s.a]).slice(0, 12), box = $('#latest'); if (!box) return;
  box.innerHTML = list.length ? list.map((s, k) => { const e = R.log.find(x => x.id === s.id) || s; return `<button class="paper thumb r${k % 3}" data-go="old:${s.id}:child"><b>${nameOf(s.a)}</b><span class="q" data-k="1" data-thumb="${s.id}"></span><small>${e.first} of ${e.n}${e.part ? ', not finished' : ''}, ${ago(s.t)}</small></button>`; }).join('') : '<p>None yet. Finished sheets are kept here as they were written.</p>';
  thumbs();
};

// one skill: its levels, what was done at each, and where a grown-up can step in
GO.skill = a => {
  if (!guard() || !R) return;
  const y = Math.min(yearOf(R.id), TOP_YEAR), s = standing(R, a, y), foc = (R.focus || []).includes(a);
  page('skill', bar(nameOf(a), '', 'Report', 'child:' + R.id) + `<div class="rep"><p class="headline">${s.sheets ? `${esc(player(R.id).name)} is working at ${stepName(a, s.i)}. ${pct(s.rate)} right first time over the last ${s.sheets < 5 ? plural(s.sheets, 'sheet') : '5 sheets'}.` : `${esc(player(R.id).name)} hasn’t tried this yet. It would start at ${stepName(a, s.i)}.`}</p>
    <p>${btn(foc ? 'Stop practising this more' : 'Practise this more', 'focus:' + a, foc ? '' : 'main')} <span class="note">${foc ? 'It comes up as “One to work on” until it’s easy.' : 'Makes it “One to work on” until it’s easy.'}</span></p>
    <h2>Levels, easier to harder</h2><div class="lvls">${PATH[a].map((p, i) => { const es = s.f.all.filter(e => e.i === i), r = rate(es); return `<div class="paper lvl1${i === s.i ? ' here' : ''}"><b>${stepName(a, i)}</b><span class="q">${peek(a, i, 0.7)}</span><small>${es.length ? `${plural(es.length, 'sheet')}, ${pct(r)} right first time` : 'Not done yet'}</small>${i === s.i ? '<strong>Working here</strong>' : btn('Move to here', `setlevel:${a}:${i}`)}</div>`; }).join('')}</div>
    ${s.f.moves.length ? `<h2>How they moved</h2><ul>${[...s.f.moves].reverse().slice(0, 8).map(m => `<li>${m.to > m.from ? 'Up' : 'Down'} to ${stepName(a, m.to)}, ${ago(m.t)}</li>`).join('')}</ul>` : ''}
    <p class="note">They move up after two sheets with nine in ten right first time, and down after two with fewer than six in ten. Children can always pick an easier or harder sheet themselves.</p></div>`, { back: 'child:' + R.id });
};
GO.focus = a => { R.focus = (R.focus || []).includes(a) ? R.focus.filter(x => x !== a) : [...(R.focus || []), a]; replan(); GO.skill(a); };
GO.setlevel = (a, i) => { R.base[a] = { i: +i, t: Date.now() }; replan(); GO.skill(a); };
// a change here shows today, unless they have already begun
function replan() { if (R.day && !R.day.slots.some(s => s.id)) R.day = null; saveP(R); }

GO.map = () => {
  if (!guard() || !R) return;
  const y = Math.min(yearOf(R.id), TOP_YEAR);
  const cell = (a, v) => {
    const f = follow(R, a, y), ks = PATH[a].map((s, i) => i).filter(i => PATH[a][i].y === v); if (!ks.length) return '<td class="no"></td>';
    const es = f.all.filter(e => ks.includes(e.i)), here = f.all.length && ks.includes(f.i), good = es.length && rate(es.slice(-2)) >= UP;
    return `<td class="${here ? 'here' : ''}">${here ? 'Here' : good ? `<span class="ok">${icon.tick}</span><span class="sr">Done well</span>` : es.length ? 'Tried' : '·'}</td>`;
  };
  page('map', bar('Every skill, every year', '', 'Report', 'child:' + R.id) + `<div class="rep"><p class="note">A tick means nine in ten right first time there. A dot is something they haven’t done. A blank means there is no sheet for that year.</p><div class="scroll"><table class="map"><thead><tr><th>Skill</th>${range(0, TOP_YEAR).map(v => `<th class="${v === y ? 'my' : ''}">Year ${v}</th>`).join('')}</tr></thead>${DRAWERS.map(d => `<tbody><tr><th colspan="${TOP_YEAR + 2}" class="dr">${d.name}</th></tr>${d.acts.filter(a => PATH[a]).map(a => `<tr><th><button class="lk" data-go="skill:${a}">${nameOf(a)}</button></th>${range(0, TOP_YEAR).map(v => cell(a, v)).join('')}</tr>`).join('')}</tbody>`).join('')}</table></div></div>`, { back: 'child:' + R.id });
};

GO.delsheet = async id => {
  const b = app.querySelector('[data-go^="delsheet"]');
  if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'Tap again to delete it for good'; return; }
  R.log = R.log.filter(e => e.id !== id);
  if (R.day) for (const s of R.day.slots) if (s.id === id) delete s.id;
  saveP(R); await Sheets.del(id); GO.child(R.id);
};

// children, their years, the code
GO.settings = () => {
  if (!guard()) return;
  const years = (sel, go) => `<div class="picks yrs">${range(0, 8).map(y => `<button data-go="${go}:${y}" aria-pressed="${y === sel}">${y}</button>`).join('')}</div>`;
  page('settings', bar('For grown-ups', btn('Done', 'names', 'main')) + tabs('', true) + `<div class="rep"><h2>Children</h2>${players.map(p => `<div class="kid"><b>${esc(p.name)}</b><span>School year</span>${years(p.year, 'kidyear:' + esc(p.id))}<button class="lk" data-go="kidgone:${esc(p.id)}">Remove ${esc(p.name)}</button></div>`).join('') || '<p>No one yet.</p>'}
    <div class="kid new"><b>Add a child</b><input id="kidName" placeholder="Name" maxlength="20" autocomplete="off" aria-label="Name"><span>School year</span>${years(newYear, 'newyear')}${btn('Add', 'kidadd', 'main')}</div>
    <p class="note">Everyone goes up a year on 1 January. Changing the year here doesn’t lose anything they’ve done.</p>
    <h2>Code</h2><div class="kid"><span>Four numbers</span><input id="newCode" inputmode="numeric" maxlength="4" value="${esc(code())}" autocomplete="off" aria-label="Code">${btn('Save', 'codesave')}<span id="codeMsg" role="status"></span></div>
    <p class="note">The code stops children wandering in. It isn’t strong security.</p></div>`, { back: 'names', keep: where === 'settings' });
};
let newYear = 1;
GO.newyear = y => { const n = $('#kidName').value; newYear = +y; GO.settings(); $('#kidName').value = n; };
GO.kidadd = () => {
  const name = $('#kidName').value.trim().slice(0, 20); if (!name) return $('#kidName').focus();
  players.push({ id: newId(), name, year: newYear, yy: new Date().getFullYear() }); store.set('sums2-players', players); GO.settings();
};
GO.kidyear = (id, y) => {
  const p = players.find(x => x.id === id); p.year = +y; p.yy = new Date().getFullYear(); store.set('sums2-players', players);
  R = P && P.id === id ? P : loadP(id); replan(); if (current === id) setYear(+y); GO.settings();
};
GO.kidgone = async id => {
  const b = app.querySelector(`[data-go="kidgone:${id}"]`), nm = player(id).name;
  if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = `Tap again to remove ${nm} and all their sheets`; return; }
  players.splice(players.findIndex(x => x.id === id), 1); store.set('sums2-players', players);
  store.set('sums2-gone', [...store.get('sums2-gone', []), id]);
  for (const k of [pKey(id), 'sums2-rec-' + id]) localStorage.removeItem(k);
  if (P && P.id === id) { P = null; current = null; S = null; } R = null;
  for (const s of await Sheets.of(id)) await Sheets.del(s.id);
  GO.settings();
};
GO.codesave = () => { const v = $('#newCode').value.trim(), ok = /^\d{4}$/.test(v); if (ok) store.set('sums2-code', v); $('#codeMsg').textContent = ok ? 'Saved.' : 'It needs four numbers.'; };

// ---------- begin ----------
{ // nothing here may ever write to /sums' own saved names
  const set = store.set;
  store.set = (k, v) => { if (!String(k).startsWith('sums2')) throw new Error('not ours to write: ' + k); set.call(store, k, v); };
}
LINK = null;
bringOver();
history.pushState(1, '');
GO.names();
