// The Long Game - the teacher page: rooms, strategies, running a tournament.

import { teacherApp } from './firebase.js?v=20261216-175958';
import { validate, parsePasted, fromStored } from './validate.js?v=20261216-175958';
import { readback } from './readback.js?v=20261216-175958';
import { runTournament, FORMATS, toEntries } from './tournament.js?v=20261216-175958';
import { renderResults } from './results.js?v=20261216-175958';
import { DEFAULTS } from './engine.js?v=20261216-175958';
import { lock } from './lock.js?v=20261216-175958';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fb = teacherApp();

let rooms = [];
let room = null;          // the room open now
let subs = [];            // its strategies, parsed and checked
let unwatch = null;
let mode = 'room';        // 'room', or 'all' for every strategy ever built
let all = null;           // every strategy, once loaded
const ticked = new Set(); // the ids picked from it
let running = false;

lock(() => $('#unlocked').classList.remove('hidden'));

// ---------------------------------------------------------------------------
// Sign in
// ---------------------------------------------------------------------------

$('#sign-in').onclick = () => fb.signIn().catch(e => {
  $('#sign-in-msg').textContent = 'Sign in did not work: ' + (e.code || e.message);
});
$('#sign-out').onclick = () => fb.signOut();

fb.onAuth(async user => {
  $('#signed-out').classList.toggle('hidden', !!user);
  $('#signed-in').classList.toggle('hidden', !user);
  if (unwatch) { unwatch(); unwatch = null; }
  // A different account must never see the last one's strategies.
  all = null;
  ticked.clear();
  $('#all-list').innerHTML = '';
  $('#results').classList.add('hidden');
  setMode('room');
  if (!user) return;
  await loadRooms(localStorage.getItem('longgame.teacherRoom'));
});

// ---------------------------------------------------------------------------
// Rooms
// ---------------------------------------------------------------------------

async function loadRooms(select) {
  try {
    rooms = await fb.myRooms();
  } catch (e) {
    rooms = [];
    $('#room-pick').innerHTML = `<option>Could not load rooms (${esc(e.code || e.message)})</option>`;
    return;
  }
  const pick = $('#room-pick');
  pick.innerHTML = rooms.length
    ? rooms.map(r => `<option value="${r.code}">${esc(r.title || 'Untitled')} · ${r.code}</option>`).join('')
    : '<option value="">No rooms yet: make one below</option>';
  const code = rooms.find(r => r.code === select) ? select : rooms[0]?.code;
  if (code) { pick.value = code; openRoom(code); }
}

$('#room-pick').onchange = e => e.target.value && openRoom(e.target.value);

$('#room-new').onclick = async () => {
  const btn = $('#room-new');
  btn.disabled = true;
  try {
    const code = await fb.createRoom($('#room-title').value.trim());
    $('#room-title').value = '';
    await loadRooms(code);
  } catch (e) {
    alertBox('#room-state', 'Could not make a room: ' + (e.code || e.message));
  } finally { btn.disabled = false; }
};

function openRoom(code) {
  room = rooms.find(r => r.code === code);
  localStorage.setItem('longgame.teacherRoom', code);
  $('#room-panel').classList.remove('hidden');
  $('#subs-panel').classList.remove('hidden');
  $('#run-panel').classList.remove('hidden');
  if (mode === 'room') $('#results').classList.add('hidden');
  $('#room-code').textContent = code;
  const link = new URL(`build.html?room=${code}`, location.href).href.replace(/^https?:\/\//, '');
  $('#room-link').textContent = link;
  paintOpen();
  if (!$('#t-seed').value) $('#t-seed').value = newSeed();
  if (unwatch) unwatch();
  unwatch = fb.watchStrategies(code, list => { subs = list.map(fromStored); paintSubs(); },
    e => { $('#subs').innerHTML = `<p class="errors small">Could not load strategies: ${esc(e.code || e.message)}</p>`; });
  loadRuns();
}

function paintOpen() {
  $('#room-open').textContent = room.open ? 'Close to new strategies' : 'Open to new strategies';
  $('#room-state').textContent = room.open ? 'Open: students can send.' : 'Closed: nothing new can arrive.';
  $('#room-public').textContent = room.public ? 'Make it private' : 'Make it a public competition';
  $('#room-public-state').textContent = room.public ? 'Public: listed on the Compete page.' : 'Private: not listed anywhere.';
}

// Going public shows every strategy already sent, so it takes two clicks.
$('#room-public').onclick = async () => {
  const b = $('#room-public');
  if (!room.public && !b.dataset.armed) {
    b.dataset.armed = '1';
    b.textContent = `Click again: all ${subs.length} strategies become public`;
    setTimeout(() => { delete b.dataset.armed; paintOpen(); }, 5000);
    return;
  }
  delete b.dataset.armed;
  try {
    await fb.setPublic(room.code, !room.public);
    room.public = !room.public;
    paintOpen();
  } catch (e) { alertBox('#room-public-state', 'Could not change it: ' + (e.code || e.message)); }
};
$('#room-open').onclick = async () => {
  try {
    await fb.setOpen(room.code, !room.open);
    room.open = !room.open;
    paintOpen();
  } catch (e) { alertBox('#room-state', 'Could not change it: ' + (e.code || e.message)); }
};

function alertBox(sel, text) { $(sel).textContent = text; }

// ---------------------------------------------------------------------------
// Strategies
// ---------------------------------------------------------------------------


function paintSubs() {
  const ok = subs.filter(s => !s.errors.length);
  $('#subs-count').textContent = `${ok.length} ready${subs.length > ok.length ? `, ${subs.length - ok.length} with problems` : ''}`;
  paintRun();
  const sorted = [...subs].sort((a, b) => (b.at || 0) - (a.at || 0));
  $('#subs').innerHTML = sorted.length ? sorted.map(s => `<details class="item">
      <summary><span>${esc(s.name)}</span> <span class="muted small" style="font-weight:400">by ${esc(s.handle)}</span>${s.errors.length ? ' <span class="small" style="color:var(--bad)">has problems</span>' : ''}</summary>
      ${s.errors.length ? `<div class="errors small"><ul>${s.errors.map(e => `<li>${esc(e)}</li>`).join('')}</ul></div>` : readbackSmall(s.strategy)}
      <button class="btn quiet small" data-remove="${s.id}">Remove</button>
    </details>`).join('') : '<p class="muted small">Nothing yet. Give students the code.</p>';
  $('#subs').querySelectorAll('[data-remove]').forEach(b => b.onclick = () => {
    if (b.dataset.armed) {
      fb.removeStrategy(room.code, b.dataset.remove).catch(e => { b.textContent = 'Could not remove: ' + (e.code || e.message); });
      return;
    }
    b.dataset.armed = '1';
    b.textContent = 'Click again to remove for good';
  });
}

function readbackSmall(s) {
  const r = readback(s);
  return `<div class="small readback">${s.description ? `<p><em>${esc(s.description)}</em></p>` : ''}
    ${s.approximations ? `<p class="note">AI note: ${esc(s.approximations)}</p>` : ''}
    <p>${esc(r.first)}</p>${r.rules.length ? `<ol>${r.rules.map(x => `<li>${esc(x.text)}</li>`).join('')}</ol>` : ''}<p>${esc(r.fallback)}</p>
    ${r.extras.map(e => `<p>${esc(e)}</p>`).join('')}</div>`;
}

$('#add-btn').onclick = async () => {
  const msg = $('#add-msg');
  const p = parsePasted($('#add-json').value);
  if (p.error) { msg.innerHTML = `<span style="color:var(--bad)">${esc(p.error)}</span>`; return; }
  const v = validate(p.value);
  if (!v.ok) { msg.innerHTML = `<span style="color:var(--bad)">${v.errors.map(esc).join('<br>')}</span>`; return; }
  try {
    await fb.addStrategy(room.code, p.value, $('#add-handle').value);
    $('#add-json').value = '';
    msg.textContent = 'Added.';
  } catch (e) { msg.textContent = 'Could not add: ' + (e.code || e.message); }
};

// ---------------------------------------------------------------------------
// All strategies: everything ever built, tick any to play.
// ---------------------------------------------------------------------------

function setMode(m) {
  mode = m;
  document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === m)));
  $('#all-side').classList.toggle('hidden', m !== 'all');
  $('#room-side').classList.toggle('hidden', m !== 'room');
  $('#runs-box').classList.toggle('hidden', m !== 'room');
  $('#run-panel').classList.toggle('hidden', m === 'room' ? !room : !all);
  if (!$('#t-seed').value) $('#t-seed').value = newSeed();
  paintRun();
}
document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => {
  if (running || b.dataset.mode === mode) return;
  $('#results').classList.add('hidden');
  $('#t-progress').classList.add('hidden');
  setMode(b.dataset.mode);
  if (mode === 'all' && !all) loadAll();
});
$('#all-reload').onclick = () => loadAll();

async function loadAll() {
  const msg = $('#all-msg');
  msg.textContent = 'Loading...';
  try {
    const owner = await fb.libraryOwner();
    if (owner === 'other') { msg.innerHTML = '<p class="note" style="margin:10px 0 0">All strategies belongs to another Google account. Sign in with that one to see it.</p>'; return; }
    if (owner === 'nobody') {
      msg.innerHTML = `<p style="margin:10px 0">Everything students build is kept here, for one Google account only. Choose the account you will always use: it cannot be changed on this page.</p>
        <button class="btn primary" id="all-claim">Use this account</button>`;
      $('#all-claim').onclick = async () => {
        $('#all-claim').disabled = true;
        try { await fb.claimLibrary(); } catch (e) { msg.textContent = libraryError(e); return; }
        loadAll();
      };
      return;
    }
    const { list, missed } = await fb.allStrategies();
    all = merge(list);
    for (const id of [...ticked]) if (!all.some(s => s.id === id)) ticked.delete(id);
    msg.innerHTML = missed.length ? `<p class="errors" style="margin:10px 0 0">Could not load: ${missed.map(esc).join(', ')}. The rest is below.</p>` : '';
    $('#all-tools').classList.remove('hidden');
    paintAll();
    if (mode === 'all') setMode('all');
  } catch (e) { msg.textContent = libraryError(e); }
}
const libraryError = e => e.code === 'permission-denied'
  ? 'Firebase said no. The new rules (marker dilemmaLibrary) probably need pasting into the Firebase console. See SETUP.md.'
  : 'Could not load: ' + (e.code || e.message);

// The same strategy can arrive several times: kept when built, then sent to a
// room, then shared. One student's identical strategy is listed once, with a
// name if any copy has one. A share code does not say whose it is, so it is
// dropped when the same strategy is already listed.
function merge(list) {
  const found = new Map();
  const seen = new Set();
  for (const d of [...list].sort((a, b) => a.id.startsWith('code:') - b.id.startsWith('code:'))) {
    const s = { ...fromStored(d), handle: d.handle };
    if (!d.uid && seen.has(d.json)) continue;
    seen.add(d.json);
    const key = `${d.uid || d.id}|${d.json}`;
    const had = found.get(key);
    if (!had) { found.set(key, s); continue; }
    had.handle ||= s.handle;
    if (s.at && (!had.at || s.at < had.at)) had.at = s.at;
  }
  const out = [...found.values()].sort((a, b) => (b.at || 0) - (a.at || 0));
  // Versions of one strategy share a name, so number them, oldest first.
  const count = {};
  for (const s of [...out].reverse()) {
    s.handle ||= 'no name';
    const k = `${s.name}|${s.handle}`;
    count[k] = (count[k] || 0) + 1;
    if (count[k] > 1) s.name += ` #${count[k]}`;
  }
  return out;
}

const shown = () => {
  const q = $('#all-find').value.trim().toLowerCase();
  return all.filter(s => !q || `${s.name} ${s.handle}`.toLowerCase().includes(q));
};

function paintAll() {
  const list = shown();
  $('#all-list').innerHTML = list.map(s => `<div class="item pick">
      <input type="checkbox" data-pick="${esc(s.id)}" aria-label="Play ${esc(s.name)}" ${ticked.has(s.id) ? 'checked' : ''} ${s.errors.length ? 'disabled' : ''}>
      <details><summary><span>${esc(s.name)}</span> <span class="muted small" style="font-weight:400">by ${esc(s.handle)}${s.at ? ', ' + s.at.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : ''}</span>${s.errors.length ? ' <span class="small" style="color:var(--bad)">has problems</span>' : ''}</summary>
      ${s.errors.length ? `<div class="errors small"><ul>${s.errors.map(e => `<li>${esc(e)}</li>`).join('')}</ul></div>` : readbackSmall(s.strategy)}</details>
    </div>`).join('') || `<p class="muted small">${all.length ? 'Nothing matches.' : 'Nothing built yet.'}</p>`;
  paintRun();
}
$('#all-list').addEventListener('change', e => {
  const id = e.target.dataset.pick;
  if (!id) return;
  if (e.target.checked) ticked.add(id); else ticked.delete(id);
  paintRun();
});
$('#all-find').oninput = paintAll;
$('#all-tick').onclick = () => { shown().forEach(s => { if (!s.errors.length) ticked.add(s.id); }); paintAll(); };
$('#all-clear').onclick = () => { ticked.clear(); paintAll(); };

// ---------------------------------------------------------------------------
// Running a tournament
// ---------------------------------------------------------------------------

// The strategies a run would use: the room's, or the ticked ones.
function ready() {
  return (mode === 'all' ? (all || []).filter(s => ticked.has(s.id)) : subs).filter(s => !s.errors.length);
}

function paintRun() {
  const n = ready().length;
  if (all) $('#all-count').textContent = `${ticked.size} of ${all.length} ticked`;
  $('#t-summary').textContent = n >= 2 ? `${n} strategies` : mode === 'all' ? 'Tick at least 2 strategies.' : 'Needs at least 2 strategies.';
  $('#t-run').disabled = running || n < 2;
}

$('#t-format').innerHTML = Object.entries(FORMATS).map(([k, f]) => `<option value="${k}" title="${esc(f.describe)}">${esc(f.label)}</option>`).join('');
$('#t-rounds').value = DEFAULTS.rounds;
$('#t-self').checked = DEFAULTS.selfPlay;

function newSeed() {
  const words = ['amber', 'river', 'falcon', 'maple', 'comet', 'harbor', 'cedar', 'lantern', 'quartz', 'willow'];
  return words[Math.floor(Math.random() * words.length)] + Math.floor(100 + Math.random() * 900);
}
$('#t-newseed').onclick = () => { $('#t-seed').value = newSeed(); };

function settings() {
  const rounds = Math.max(10, Math.min(1000, Math.round(+$('#t-rounds').value) || DEFAULTS.rounds));
  $('#t-rounds').value = rounds;
  const seed = $('#t-seed').value.trim() || newSeed();
  $('#t-seed').value = seed;
  return { rounds, seed, selfPlay: $('#t-self').checked, format: $('#t-format').value };
}

async function run(opts, onlyIds) {
  let pool = ready();
  if (onlyIds) pool = pool.filter(s => onlyIds.includes(s.id));
  const entries = toEntries(pool);
  if (entries.length < 2) { $('#t-summary').textContent = 'Needs at least 2 strategies.'; return; }

  running = true;
  paintRun();
  $('#t-progress').classList.remove('hidden');
  const bar = $('#t-progress .progress > div');
  const res = await runTournament(entries, opts, p => {
    bar.style.width = (100 * p.match / p.matches).toFixed(1) + '%';
    $('#t-progress-text').textContent = `Match ${p.match} of ${p.matches}, ${p.rounds} rounds each`;
  });
  running = false;
  paintRun();
  showResults(res);
  return res;
}

$('#t-run').onclick = async () => {
  const res = await run(settings());
  if (!res) return;
  // Saved runs belong to a room. The same ticks and seed repeat this one.
  if (mode === 'all') $('#t-progress-text').textContent = 'Done.';
  else saveRunButton(res);
};

// ---------------------------------------------------------------------------
// Results
// ---------------------------------------------------------------------------

const panes = {};
document.querySelectorAll('[data-pane]').forEach(p => { panes[p.dataset.pane] = p; });
function showTab(name) {
  document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
  document.querySelectorAll('[data-pane]').forEach(p => p.classList.toggle('hidden', p.dataset.pane !== name));
}
document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => showTab(b.dataset.tab));
panes.openReplay = (i, j) => { showTab('replay'); panes.replay.pick(i, j); };

function showResults(res) {
  $('#results').classList.remove('hidden');
  renderResults(res, panes);
  showTab('board');
  $('#results').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ---------------------------------------------------------------------------
// Saved runs: settings plus strategy ids reproduce a run exactly.
// ---------------------------------------------------------------------------

function saveRunButton(res) {
  const p = $('#t-progress-text');
  const everyone = res.entries.length === subs.filter(s => !s.errors.length).length;
  p.innerHTML = `Done. <button class="btn small" id="t-save">Save this run</button>
    ${room.public && everyone ? '<button class="btn small" id="t-publish">Publish as official standings</button>' : ''}`;
  const pub = $('#t-publish');
  if (pub) pub.onclick = async () => {
    try {
      await fb.publishStandings(room.code, {
        rounds: res.opts.rounds, seed: res.opts.seed, selfPlay: res.opts.selfPlay, format: res.opts.format,
        ranking: res.ranking.map(t => ({
          id: t.id, name: t.name, handle: t.handle, total: t.total,
          average: Math.round(t.average * 1000) / 1000, coopRate: Math.round(t.coopRate * 1000) / 1000
        }))
      });
      p.textContent = 'Published. The Compete page now shows these standings.';
    } catch (e) { p.textContent = 'Could not publish: ' + (e.code || e.message); }
  };
  $('#t-save').onclick = async () => {
    try {
      await fb.saveRun(room.code, {
        rounds: res.opts.rounds, seed: res.opts.seed, selfPlay: res.opts.selfPlay, format: res.opts.format,
        ids: res.entries.map(e => e.id),
        top: res.ranking.slice(0, 50).map(t => ({ name: t.name, handle: t.handle, total: t.total }))
      });
      p.textContent = 'Saved.';
      loadRuns();
    } catch (e) { p.textContent = 'Could not save: ' + (e.code || e.message); }
  };
}

async function loadRuns() {
  const box = $('#runs');
  let runs = [];
  try { runs = await fb.listRuns(room.code); } catch (e) { box.innerHTML = `<p class="small muted">Could not load saved runs (${esc(e.code || e.message)}).</p>`; return; }
  box.innerHTML = runs.length ? `<table class="small"><tbody>${runs.map(r => `<tr>
      <td>${r.createdAt?.toDate?.().toLocaleString() || ''}</td>
      <td>${r.ids.length} strategies, ${r.rounds} rounds, seed "${esc(r.seed)}"</td>
      <td>${r.top?.[0] ? `Winner: ${esc(r.top[0].name)}` : ''}</td>
      <td><button class="btn small" data-load="${r.id}">Load</button></td></tr>`).join('')}</tbody></table>`
    : '<p class="small muted">None yet. Run a tournament, then save it.</p>';
  box.querySelectorAll('[data-load]').forEach(b => b.onclick = async () => {
    const r = runs.find(x => x.id === b.dataset.load);
    $('#t-rounds').value = r.rounds; $('#t-seed').value = r.seed; $('#t-self').checked = r.selfPlay;
    const missing = r.ids.filter(id => !subs.some(s => s.id === id && !s.errors.length));
    await run({ rounds: r.rounds, seed: r.seed, selfPlay: r.selfPlay, format: r.format || 'roundRobin' }, r.ids);
    if (missing.length) $('#t-progress-text').textContent = `${missing.length} strategies from that run have since been removed, so the results differ.`;
  });
}
