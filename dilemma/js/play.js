// The Long Game - My strategies: saved on this device, play them off, share codes, send one entry.

import { loadMine, addMine, removeMine, updateMine } from './mine.js?v=20261216-175958';
import { classApi, cleanCode, cleanDesigner } from './firebase.js?v=20261216-175958';
import { validate, parsePasted, fromStored } from './validate.js?v=20261216-175958';
import { readback } from './readback.js?v=20261216-175958';
import { playMatch, DEFAULTS } from './engine.js?v=20261216-175958';
import { runTournament, toEntries } from './tournament.js?v=20261216-175958';
import { mountReplay } from './replay.js?v=20261216-175958';
import { recordByContent, backfill } from './library.js?v=20261216-175958';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ticked = new Set();

$('#designer').value = localStorage.getItem('longgame.designer') || localStorage.getItem('longgame.handle') || '';
$('#room').value = cleanCode(new URLSearchParams(location.search).get('room') || localStorage.getItem('longgame.classRoom') || '');

function label(m) { return m.name + (m.designer ? ` (${m.designer})` : ''); }

function paint() {
  const list = loadMine();
  for (const id of [...ticked]) if (!list.some(m => m.id === id)) ticked.delete(id);
  $('#mine').innerHTML = list.length ? list.map(m => `<div class="item" data-id="${m.id}" style="margin-bottom:10px">
      <div class="row" style="justify-content:space-between;gap:8px">
        <label style="display:inline-flex;gap:8px;align-items:center;cursor:pointer;font-weight:700"><input type="checkbox" data-tick="${m.id}" ${ticked.has(m.id) ? 'checked' : ''}> <span>${esc(m.name)}</span></label>
        <span class="row" style="gap:6px">
          ${m.from === 'friend' ? '' : `<button class="btn small" data-share="${m.id}">${m.shareCode ? 'Show my code' : 'Get a share code'}</button>`}
          <button class="btn quiet small" data-del="${m.id}">Remove</button>
        </span>
      </div>
      <div class="muted small">${m.from === 'friend' ? `from ${esc(m.designer || 'a friend')} (code ${esc(m.code)})` : (m.designer ? 'by ' + esc(m.designer) : 'mine')}</div>
      <div class="small" data-note="${m.id}" style="margin-top:4px">${m.shareCode ? shareText(m.shareCode) : ''}</div>
      <details style="margin-top:4px"><summary class="small">What it does</summary>${readbackSmall(m.strategy)}</details>
    </div>`).join('')
    : '<p class="muted small">Nothing saved yet. <a href="build.html">Build a strategy</a> and it saves here by itself.</p>';
  $('#send-pick').innerHTML = list.filter(m => m.from !== 'friend').map(m => `<option value="${m.id}">${esc(m.name)}</option>`).join('')
    || '<option value="">Nothing of yours is saved yet</option>';
  $('#send').disabled = !list.some(m => m.from !== 'friend');
  sync();

  document.querySelectorAll('[data-tick]').forEach(c => c.onchange = () => {
    c.checked ? ticked.add(c.dataset.tick) : ticked.delete(c.dataset.tick);
    sync();
  });
  document.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
    if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Sure?'; setTimeout(() => { delete b.dataset.armed; b.textContent = 'Remove'; }, 3000); return; }
    removeMine(b.dataset.del); paint();
  });
  document.querySelectorAll('[data-share]').forEach(b => b.onclick = async () => {
    const m = loadMine().find(x => x.id === b.dataset.share);
    const note = document.querySelector(`[data-note="${m.id}"]`);
    if (m.shareCode) { note.innerHTML = shareText(m.shareCode); return; }
    const designer = cleanDesigner($('#designer').value);
    if (!designer) { note.innerHTML = '<span style="color:var(--bad)">Type your name in "Send to my class" first, so friends see who made it.</span>'; return; }
    b.disabled = true;
    try {
      const code = await classApi.share(m.strategy, designer);
      updateMine(m.id, { shareCode: code, designer });
      localStorage.setItem('longgame.designer', designer);
      paint();
    } catch (e) {
      note.innerHTML = `<span style="color:var(--bad)">Could not make a code: ${esc(e.code || e.message)}</span>`;
      b.disabled = false;
    }
  });
}
const shareText = code => `Your share code is <strong style="letter-spacing:.15em;font-size:1.2rem">${esc(code)}</strong>. Anyone can type it in "Play a friend's strategy". Save your latest version again and get a new code to share changes.`;

function readbackSmall(s) {
  const r = readback(s);
  return `<div class="small readback">${s.description ? `<p><em>${esc(s.description)}</em></p>` : ''}
    <p>${esc(r.first)}</p>${r.rules.length ? `<ol>${r.rules.map(x => `<li>${esc(x.text)}</li>`).join('')}</ol>` : ''}<p>${esc(r.fallback)}</p>
    ${r.extras.map(e => `<p>${esc(e)}</p>`).join('')}</div>`;
}

function sync() {
  const n = loadMine().length;
  $('#play-two').disabled = ticked.size !== 2;
  $('#play-all').disabled = n < 2;
  $('#play-hint').textContent = ticked.size > 2 ? 'Tick exactly two to play them head to head.' : 'Tick two to play them head to head, or play everyone saved here.';
}

// ---------------------------------------------------------------------------
// Playing
// ---------------------------------------------------------------------------

function show(title) {
  $('#result-panel').hidden = false;
  $('#result-title').textContent = title;
  $('#result-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

$('#play-two').onclick = () => {
  const [a, b] = loadMine().filter(m => ticked.has(m.id));
  const opts = { rounds: DEFAULTS.rounds, seed: `${a.id}|${b.id}`, log: true };
  const m = playMatch(a.strategy, b.strategy, opts);
  show(`${label(a)} v ${label(b)}`);
  const verdict = m.scoreA === m.scoreB ? 'Level.' : (m.scoreA < m.scoreB ? `${a.name} spends less time in jail.` : `${b.name} spends less time in jail.`);
  $('#result').innerHTML = `<div class="vs-row"><span class="who">${esc(a.name)}</span><span class="yrs">${m.scoreA} <small>years</small></span></div>
    <div class="vs-row"><span class="who">${esc(b.name)}</span><span class="yrs">${m.scoreB} <small>years</small></span></div>
    <p class="verdict">${esc(verdict)} Fewer years in jail is better.</p>`;
  mountReplay($('#replay'), { a: a.strategy, b: b.strategy, nameA: a.name, nameB: b.name, match: m });
};

$('#play-all').onclick = async () => {
  const list = loadMine();
  const entries = toEntries(list.map(m => ({ id: m.id, name: m.name, handle: m.designer || (m.from === 'friend' ? 'friend' : 'me'), strategy: m.strategy })));
  const res = await runTournament(entries, { rounds: DEFAULTS.rounds, seed: 'workshop', selfPlay: false });
  show(`Everyone plays everyone: ${list.length} strategies`);
  $('#replay').innerHTML = '';
  $('#result').innerHTML = `<table class="small" style="width:100%"><thead><tr><th>#</th><th>Strategy</th><th>Total years</th></tr></thead><tbody>${res.ranking.map((t, k) =>
    `<tr><td>${k + 1}</td><td>${esc(t.name)} <span class="muted">${esc(t.handle)}</span></td><td class="num">${t.total}</td></tr>`).join('')}</tbody></table>
    <p class="small muted">${DEFAULTS.rounds} rounds against each of the others. Fewest years in jail wins.</p>`;
};

// ---------------------------------------------------------------------------
// Friends' codes and pasting
// ---------------------------------------------------------------------------

$('#code-get').onclick = async () => {
  const code = cleanCode($('#code-in').value);
  const msg = $('#code-msg');
  if (code.length !== 6) { msg.innerHTML = '<span style="color:var(--bad)">A share code is six letters and numbers.</span>'; return; }
  try {
    const d = await classApi.fetchShared(code);
    if (!d) { msg.innerHTML = `<span style="color:var(--bad)">No strategy has the code ${esc(code)}.</span>`; return; }
    const s = fromStored({ ...d, id: code, handle: d.designer });
    if (s.errors.length) { msg.innerHTML = '<span style="color:var(--bad)">That strategy has problems, so it cannot be played.</span>'; return; }
    addMine(s.strategy, { from: 'friend', designer: d.designer, code });
    $('#code-in').value = '';
    msg.textContent = `Added ${s.name}${d.designer ? ' by ' + d.designer : ''}.`;
    paint();
  } catch (e) {
    msg.innerHTML = `<span style="color:var(--bad)">${e.code === 'permission-denied' ? 'Could not look that up. Ask your teacher to check the Firebase rules.' : 'Could not look that up: check your internet.'}</span>`;
  }
};

$('#paste-add').onclick = () => {
  const msg = $('#paste-msg');
  const p = parsePasted($('#paste').value);
  if (p.error) { msg.innerHTML = `<span style="color:var(--bad)">${esc(p.error)}</span>`; return; }
  const v = validate(p.value);
  if (!v.ok) { msg.innerHTML = `<span style="color:var(--bad)">${v.errors.map(esc).join('<br>')}</span>`; return; }
  addMine(p.value, { designer: cleanDesigner($('#designer').value) });
  recordByContent(p.value, cleanDesigner($('#designer').value));
  $('#paste').value = ''; msg.textContent = 'Added.';
  paint();
};

// ---------------------------------------------------------------------------
// Sending the one real entry
// ---------------------------------------------------------------------------

$('#send').onclick = async () => {
  const msg = $('#send-msg');
  const designer = cleanDesigner($('#designer').value);
  const room = cleanCode($('#room').value);
  const m = loadMine().find(x => x.id === $('#send-pick').value);
  if (!designer) { msg.innerHTML = '<div class="errors">Type your name first.</div>'; return; }
  if (room.length < 4) { msg.innerHTML = '<div class="errors">Type the room code your teacher gave you.</div>'; return; }
  if (!m) { msg.innerHTML = '<div class="errors">Pick a strategy to send.</div>'; return; }
  const v = validate(m.strategy);
  if (!v.ok) { msg.innerHTML = '<div class="errors">This strategy has problems. Fix it in the builder first.</div>'; return; }
  const b = $('#send'); b.disabled = true; b.textContent = 'Sending...';
  try {
    const info = await classApi.roomInfo(room);
    if (!info) throw new Error(`There is no room ${room}. Check the code with your teacher.`);
    if (!info.open) throw new Error('This room is closed. Entries are frozen.');
    await classApi.submit(room, m.strategy, designer);
    localStorage.setItem('longgame.designer', designer);
    localStorage.setItem('longgame.classRoom', room);
    msg.innerHTML = `<div class="good"><strong>Sent.</strong> "${esc(m.name)}" by ${esc(designer)} is your entry in room ${esc(room)}. You can send a different one until your teacher closes the room.</div>`;
  } catch (e) {
    const text = e.code === 'permission-denied' ? 'It would not accept it. The room may have just closed.' : (e.code ? 'Could not send: check your internet and try again.' : e.message);
    msg.innerHTML = `<div class="errors">${esc(text)}</div>`;
  } finally { b.disabled = false; b.textContent = 'Send my entry'; }
};

paint();
backfill();
