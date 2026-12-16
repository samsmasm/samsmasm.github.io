// The Long Game - host a class: room, round robin, top 8 knockout, animated games.
// Meant for the teacher's projector. The password is only a screen lock.

import { classApi, cleanCode } from './firebase.js?v=20261216-181716';
import { fromStored } from './validate.js?v=20261216-181716';
import { runTournament, toEntries, seedField, playKnockoutGame, QUARTERS } from './tournament.js?v=20261216-181716';
import { DEFAULTS } from './engine.js?v=20261216-181716';
import { randomAnswers, compile } from './builder.js?v=20261216-181716';
import { lock } from './lock.js?v=20261216-181716';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ROOM_KEY = 'longgame.hostRoom';

let code = null;
let subs = [];
let unwatch = null;
let result = null;     // the round robin
let field = [];        // the top 8, seed order
let games = {};        // stage -> played game
let seedWord = '';

const STAGES = [
  { id: 'QF1', title: 'Quarter-final 1', col: 0 }, { id: 'QF2', title: 'Quarter-final 2', col: 0 },
  { id: 'QF3', title: 'Quarter-final 3', col: 0 }, { id: 'QF4', title: 'Quarter-final 4', col: 0 },
  { id: 'SF1', title: 'Semi-final 1', col: 1 }, { id: 'SF2', title: 'Semi-final 2', col: 1 },
  { id: 'TP', title: 'Third place', col: 2 }, { id: 'F', title: 'Final', col: 3 }
];

// ---------------------------------------------------------------------------
// Screen lock
// ---------------------------------------------------------------------------

lock(() => {
  $('#room').classList.remove('hidden');
  const saved = localStorage.getItem(ROOM_KEY);
  if (saved) enterRoom(saved).catch(() => {});
});

// ---------------------------------------------------------------------------
// The room
// ---------------------------------------------------------------------------

const roomMsg = t => { $('#room-msg').textContent = t; };
const rulesHint = e => e && e.code === 'permission-denied'
  ? 'Firebase said no. The new rules (marker dilemmaClass) probably need pasting into the Firebase console. See SETUP.md.'
  : 'That did not work: ' + (e.code || e.message);

$('#room-make').onclick = async () => {
  const b = $('#room-make'); b.disabled = true;
  try { await enterRoom(await classApi.createRoom($('#room-title').value.trim())); }
  catch (e) { roomMsg(rulesHint(e)); }
  finally { b.disabled = false; }
};
$('#room-reuse').onclick = async () => {
  const c = cleanCode($('#room-old').value);
  try { await enterRoom(c); } catch (e) { roomMsg(e.message === 'none' ? `There is no room ${c}.` : rulesHint(e)); }
};

async function enterRoom(c) {
  const info = await classApi.roomInfo(c);
  if (!info) throw new Error('none');
  code = c;
  localStorage.setItem(ROOM_KEY, c);
  $('#room-none').classList.add('hidden');
  $('#room-live').classList.remove('hidden');
  $('#code').textContent = c;
  $('#link').textContent = new URL(`play.html?room=${c}`, location.href).href.replace(/^https?:\/\//, '');
  $('#room-title-show').textContent = info.title || '';
  paintOpen(info.open);
  if (unwatch) unwatch();
  unwatch = await classApi.watchEntries(c, list => { subs = list.map(fromStored); paintEntries(); },
    e => { $('#entries').innerHTML = `<p class="small" style="color:var(--bad)">${esc(rulesHint(e))}</p>`; });
}

let isOpen = true;
function paintOpen(open) {
  isOpen = open;
  $('#open-toggle').textContent = open ? 'Close the room' : 'Open the room again';
  $('#entries-note').textContent = open ? 'Open: students can send or replace their entry.' : 'Closed: entries are frozen.';
}
$('#open-toggle').onclick = async () => {
  try { await classApi.setOpen(code, !isOpen); paintOpen(!isOpen); } catch (e) { $('#entries-note').textContent = rulesHint(e); }
};

function paintEntries() {
  const ok = subs.filter(s => !s.errors.length);
  $('#count').textContent = ok.length;
  $('#run').disabled = ok.length < 2;
  $('#run-note').textContent = ok.length < 2 ? 'Needs at least 2 entries.' : `${ok.length} entries${ok.length < 8 ? ' (the knockout needs 8)' : ''}`;
  const sorted = [...subs].sort((a, b) => a.name.localeCompare(b.name));
  $('#entries').innerHTML = sorted.map(s => `<div class="entry${s.errors.length ? ' bad' : ''}">
      <div><div class="en">${esc(s.name)}</div><div class="small muted">${esc(s.handle)}${s.errors.length ? ' · has problems, left out' : ''}</div></div>
      <button class="btn quiet small" data-remove="${esc(s.id)}">Delete</button></div>`).join('')
    || '<p class="muted small">Nothing yet. Put the code on the board.</p>';
  $('#entries').querySelectorAll('[data-remove]').forEach(b => b.onclick = async () => {
    if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Sure?'; setTimeout(() => { delete b.dataset.armed; b.textContent = 'Delete'; }, 3000); return; }
    try { await classApi.removeEntry(code, b.dataset.remove); } catch (e) { b.textContent = 'Failed'; }
  });
}

function fullscreen() { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); }
$('#fs').onclick = $('#fs2').onclick = fullscreen;

// ---------------------------------------------------------------------------
// Round robin
// ---------------------------------------------------------------------------

function newSeed() {
  const words = ['amber', 'river', 'falcon', 'maple', 'comet', 'harbor', 'cedar', 'lantern', 'quartz', 'willow'];
  return words[Math.floor(Math.random() * words.length)] + Math.floor(100 + Math.random() * 900);
}

$('#run').onclick = async () => {
  $('#run').disabled = $('#test-run').disabled = true;
  try { await classApi.setOpen(code, false); paintOpen(false); } catch { /* still runs on what is here */ }
  $('#progress').classList.remove('hidden');
  const bar = $('#progress .progress > div');
  await roundRobin(subs.filter(s => !s.errors.length), p => {
    bar.style.width = (100 * p.match / p.matches).toFixed(1) + '%';
    $('#progress-text').textContent = `Match ${p.match} of ${p.matches}`;
  });
};

// Test mode: a whole tournament with made-up strategies, so the teacher can
// see what one looks like. Nothing is sent or saved, and a real room and its
// entries are left alone.
const TEST_SIZE = 24;
$('#test-run').onclick = async () => {
  $('#run').disabled = $('#test-run').disabled = true;
  const made = new Map();
  while (made.size < TEST_SIZE) {
    const strategy = compile(randomAnswers());
    if (made.has(strategy.name)) continue;
    const n = made.size + 1;
    made.set(strategy.name, { id: `test${String(n).padStart(2, '0')}`, name: strategy.name, handle: `Student ${n}`, strategy });
  }
  await roundRobin([...made.values()], p => { $('#test-note').textContent = `Match ${p.match} of ${p.matches}`; }, true);
  $('#test-note').textContent = 'Press again for 24 new ones. Nothing is saved.';
};

async function roundRobin(list, onProgress, isTest = false) {
  const seed = newSeed();
  const res = await runTournament(toEntries(list), { rounds: DEFAULTS.rounds, seed, selfPlay: false }, onProgress);
  seedWord = seed;
  result = res;
  field = seedField(result, seedWord, 8);
  games = {};
  $('#test-badge').classList.toggle('hidden', !isTest);
  $('#test-run').disabled = false;
  paintEntries();
  showBoard();
}

function showBoard() {
  $('#room').classList.add('hidden'); $('#stage').classList.add('hidden');
  $('#show').classList.remove('hidden');
  $('#board-view').classList.remove('hidden'); $('#bracket-view').classList.add('hidden');
  $('#show-title').textContent = 'Round robin: fewest years in jail';
  const seedOf = new Map(field.map(f => [f.entry.id, f.seed]));
  const ties = field.filter(f => f.tie);
  $('#board').innerHTML = result.ranking.map((t, k) => `<div class="brow${seedOf.has(t.id) ? ' in' : ''}">
      <span class="rk">${k + 1}</span><span><span class="nm">${esc(t.name)}</span> <span class="by">${esc(t.handle)}</span></span>
      <span class="yr">${t.total} yrs</span></div>`).join('');
  $('#to-bracket').disabled = field.length < 8;
  $('#tie-note').textContent = field.length < 8
    ? `The knockout needs 8 entries; there are ${result.entries.length}.`
    : ties.length ? 'Ties were settled by head to head, then a seeded coin flip.' : '';
}
$('#show-back').onclick = () => { $('#show').classList.add('hidden'); $('#room').classList.remove('hidden'); };
$('#to-board').onclick = showBoard;
$('#to-bracket').onclick = showBracket;

// ---------------------------------------------------------------------------
// Bracket
// ---------------------------------------------------------------------------

const bySeed = n => field.find(f => f.seed === n);
const winnerOf = id => games[id]?.winner;
const loserOf = id => games[id]?.loser;

function participants(id) {
  switch (id) {
    case 'QF1': return [bySeed(QUARTERS[0][0]), bySeed(QUARTERS[0][1])];
    case 'QF2': return [bySeed(QUARTERS[1][0]), bySeed(QUARTERS[1][1])];
    case 'QF3': return [bySeed(QUARTERS[2][0]), bySeed(QUARTERS[2][1])];
    case 'QF4': return [bySeed(QUARTERS[3][0]), bySeed(QUARTERS[3][1])];
    case 'SF1': return [winnerOf('QF1'), winnerOf('QF2')];
    case 'SF2': return [winnerOf('QF3'), winnerOf('QF4')];
    case 'TP': return [loserOf('SF1'), loserOf('SF2')];
    case 'F': return [winnerOf('SF1'), winnerOf('SF2')];
  }
}
const nextStage = () => STAGES.find(s => !games[s.id]);

function howText(g) {
  return ({
    rounds: '', extra1: 'After 10 extra rounds.', extra2: 'After 20 extra rounds.',
    seed: 'Still level after 20 extra rounds, so the higher seed goes through.', coin: 'Still level, so a coin flip decided it.'
  })[g.decided];
}

function showBracket() {
  document.body.classList.remove('staged');
  $('#show').classList.remove('hidden'); $('#stage').classList.add('hidden');
  $('#board-view').classList.add('hidden'); $('#bracket-view').classList.remove('hidden');
  $('#show-title').textContent = 'The knockout';
  const next = nextStage();
  const cols = [['Quarter-finals'], ['Semi-finals'], ['Third place'], ['Final']];
  $('#bracket').innerHTML = cols.map((c, ci) => `<div class="bcol"><h3>${c[0]}</h3>${STAGES.filter(s => s.col === ci).map(s => {
    const [x, y] = participants(s.id);
    const g = games[s.id];
    const line = (p, seedless) => p
      ? `<span><span class="sd">#${p.seed}</span> ${esc(p.entry.name)} <span class="muted small">${esc(p.entry.handle)}</span></span>`
      : '<span class="tbd">to be decided</span>';
    const cls = q => g ? (g.winner === q ? ' win' : ' lose') : '';
    const yrs = q => g ? `<span class="num">${q === g.x ? g.totalX : g.totalY}</span>` : '';
    return `<div class="game${next && next.id === s.id ? ' next' : ''}"><div class="label" style="margin-bottom:4px">${s.title}</div>
      <div class="p${x ? cls(x) : ''}">${line(x)}${x ? yrs(x) : ''}</div>
      <div class="p${y ? cls(y) : ''}">${line(y)}${y ? yrs(y) : ''}</div>
      ${g && howText(g) ? `<div class="how">${howText(g)}</div>` : ''}</div>`;
  }).join('')}</div>`).join('');

  const champ = $('#champ');
  if (!next) {
    const f = games.F, tp = games.TP;
    $('#play-next').classList.add('hidden');
    champ.classList.remove('hidden');
    champ.innerHTML = `<div class="label">Champion</div><div class="trophy">${esc(f.winner.entry.name)}</div>
      <div class="muted">by ${esc(f.winner.entry.handle)}</div>
      <p style="margin-top:14px">Second: <strong>${esc(f.loser.entry.name)}</strong> (${esc(f.loser.entry.handle)}) · Third: <strong>${esc(tp.winner.entry.name)}</strong> (${esc(tp.winner.entry.handle)})</p>`;
  } else {
    champ.classList.add('hidden');
    $('#play-next').classList.remove('hidden');
    $('#play-next').textContent = `Play ${next.title.toLowerCase()}`;
  }
}

// ---------------------------------------------------------------------------
// One game, tile by tile
// ---------------------------------------------------------------------------

let speed = 1;
let timer = null;
let skipping = false;

document.querySelectorAll('[data-speed]').forEach(b => b.onclick = () => {
  speed = +b.dataset.speed;
  document.querySelectorAll('[data-speed]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
});

$('#play-next').onclick = () => playStage(nextStage());
$('#st-done').onclick = showBracket;
$('#st-skip').onclick = () => { skipping = true; };

function playStage(stage) {
  const [x, y] = participants(stage.id);
  const g = playKnockoutGame(x, y, { seed: seedWord, stage: stage.id, rounds: result.opts.rounds });
  $('#show').classList.add('hidden');
  $('#stage').classList.remove('hidden');
  document.body.classList.add('staged');
  $('#st-label').textContent = stage.title;
  $('#st-sub').textContent = `#${x.seed} ${x.entry.name} v #${y.seed} ${y.entry.name}`;
  $('#st-round').textContent = '0';
  $('#st-banner').classList.add('hidden');
  $('#st-done').classList.add('hidden');
  const sides = { x: $('[data-side="x"]'), y: $('[data-side="y"]') };
  for (const [k, p] of [['x', x], ['y', y]]) {
    sides[k].querySelector('[data-n]').textContent = p.entry.name;
    sides[k].querySelector('[data-by]').textContent = 'by ' + p.entry.handle;
    sides[k].querySelector('[data-y]').textContent = '0';
    sides[k].querySelector('[data-tiles]').innerHTML = '';
  }
  skipping = false;
  let r = 0;
  const R = g.rounds;
  const paint = () => {
    const row = g.match.log[r];
    r++;
    for (const [k, mv, total] of [['x', row.a.move, row.totalA], ['y', row.b.move, row.totalB]]) {
      const i = document.createElement('i');
      i.textContent = mv === 'cooperate' ? 'C' : 'D';
      i.className = (mv === 'defect' ? 'd' : '') + (r > R ? ' x' : '');
      sides[k].querySelector('[data-tiles]').append(i);
      sides[k].querySelector('[data-y]').textContent = total;
    }
    $('#st-round').textContent = r > R ? `${R} + ${r - R}` : r;
  };
  const finish = () => {
    while (r < g.ended) paint();
    const w = g.winner.entry, l = g.loser;
    const wy = g.winner === g.x ? g.totalX : g.totalY, ly = g.winner === g.x ? g.totalY : g.totalX;
    const banner = $('#st-banner');
    banner.classList.remove('hidden', 'level');
    banner.innerHTML = `<strong>${esc(w.name)}</strong> goes ${stage.id === 'F' ? 'all the way' : 'through'}: ${wy} years to ${ly}. ${howText(g)}`;
    games[stage.id] = g;
    $('#st-done').classList.remove('hidden');
    $('#st-done').textContent = nextStage() ? 'Back to the bracket' : 'Crown the champion';
  };
  const step = () => {
    if (skipping) return finish();
    if (r >= g.ended) return finish();
    paint();
    const justFinished = r >= g.ended;
    if (justFinished) return setTimeout(finish, 400);
    // Level after a full block: say so and pause before the extra rounds.
    if ([R, R + 10].includes(r)) {
      const banner = $('#st-banner');
      banner.classList.remove('hidden'); banner.classList.add('level');
      banner.textContent = `Level on ${g.match.log[r - 1].totalA} years each. ${r === R ? 'Ten more rounds.' : 'Ten more rounds again.'}`;
      timer = setTimeout(() => { banner.classList.add('hidden'); timer = setTimeout(step, 200 / speed); }, 1800 / Math.min(speed, 2));
      return;
    }
    timer = setTimeout(step, 200 / speed);
  };
  clearTimeout(timer);
  timer = setTimeout(step, 600);
}
