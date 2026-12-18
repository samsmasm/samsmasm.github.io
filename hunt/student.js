// Hunt - the student page. index.html#room joins a room.
//
// Flow: name the team, find every photo's hidden word (or, near the end, unlock
// a missing one by naming its nearest classroom), then unscramble the words into
// the teacher's sentence. Then the win screen.
import {
  db, ready, norm, cleanRoom, endOf, countdown, answerHash, sentenceHash, normSentence, openBackup, esc, minutes,
  doc, getDoc, setDoc, updateDoc, onSnapshot, collection, serverTimestamp
} from './hunt.js?v=20261218-073309';

const $ = id => document.getElementById(id);
const SECTIONS = ['loading', 'join', 'nope', 'naming', 'game'];
const waitMs = () => 1000 * (Number.isInteger(info.backupWait) ? info.backupWait : 20);

let room = '';
let user = null;
let tref = null;
let team = null;            // this phone's team doc
let info = {};              // the room doc: order, sentenceHash, backupAt
let order = [];
const photos = new Map();   // pid -> { img, clue, hash, backup }
let ok = new Set();         // pids with the right word
let sentOk = false;         // sentence solved (or none set)
let current = -1;
let won = false;
let unsubs = [];
let tiles = [];             // unscramble: [{ id, w }]
let built = [];             // tile ids in the order tapped
let tilesFor = '';
let photosUnsub = null;
let wasOver = false;
let board = null;            // the public leaderboard
let preview = false;         // #room/preview: the teacher's look, nothing saved
let skipWait = false;
const prizes = new Map();

let shown = '';
function show(id) {
  shown = id;
  for (const s of SECTIONS) $(s).hidden = s !== id;
  renderPrizes();
}

// Prizes show before the hunt: while naming the team and during the countdown.
function renderPrizes() {
  const list = [...prizes.values()].sort((a, b) => a.n - b.n);
  const before = shown === 'naming' || (shown === 'game' && !started());
  $('prizes').hidden = !list.length || !before;
  if ($('prizes').hidden) return;
  $('prizeGrid').innerHTML = list.map(p => `<figure class="prize">
      <img src="${p.img}" alt="">
      <figcaption>${esc(p.label || '')}</figcaption>
    </figure>`).join('');
}

function fail(e) {
  console.error(e);
  $('loading').hidden = false;
  $('loading').innerHTML = '<div class="msg bad">Could not reach the hunt. Check the wifi and reload the page.</div>';
  for (const s of SECTIONS) if (s !== 'loading') $(s).hidden = true;
}

async function start() {
  unsubs.forEach(u => u()); unsubs = [];
  closeViewer(); $('win').hidden = true; won = false;
  photos.clear(); order = []; info = {}; ok = new Set(); team = null; sentOk = false;
  tiles = []; built = []; tilesFor = '';
  if (photosUnsub) { photosUnsub(); photosUnsub = null; }
  prizes.clear(); $('prizeGrid').innerHTML = ''; $('prizes').hidden = true;

  const [rawRoom, flag] = decodeURIComponent(location.hash.slice(1)).split('/');
  room = cleanRoom(rawRoom);
  preview = flag === 'preview';
  skipWait = false;
  $('previewBar').hidden = !preview || !room;
  if (!room) {
    $('roomSub').textContent = 'Photo scavenger hunt';
    show('join');
    return;
  }
  $('roomSub').textContent = 'Room: ' + room;
  document.title = 'Hunt: ' + room;
  show('loading');

  try {
    user = await ready;
    const snap = await getDoc(doc(db, 'huntRooms', room));
    if (!snap.exists()) { $('nopeName').textContent = room; show('nope'); return; }
  } catch (e) { fail(e); return; }

  unsubs.push(onSnapshot(collection(db, 'huntRooms', room, 'prizes'), qs => {
    qs.docChanges().forEach(ch => {
      if (ch.type === 'removed') prizes.delete(ch.doc.id);
      else prizes.set(ch.doc.id, ch.doc.data());
    });
    renderPrizes();
  }, err => console.warn(err)));

  if (preview) { tref = null; show('naming'); return; }
  tref = doc(db, 'huntRooms', room, 'teams', user.uid);
  let first = true;
  unsubs.push(onSnapshot(tref, s => {
    if (!s.exists()) {
      team = null; won = false;
      $('win').hidden = true; closeViewer();
      show('naming');
      return;
    }
    const fresh = s.data();
    const pending = team ? team.words : {};
    const pendingB = team ? (team.backup || {}) : {};
    team = {
      ...fresh,
      words: { ...pending, ...fresh.words },
      backup: { ...pendingB, ...(fresh.backup || {}) },
      sentence: (team && team.sentence) || fresh.sentence || ''
    };
    if (first) { first = false; watchRoom(); }
    $('teamLabel').textContent = team.name;
    refresh();
    show('game');
  }, fail));
}

function watchRoom() {
  unsubs.push(onSnapshot(doc(db, 'huntRooms', room, 'public', 'board'), s => {
    board = s.exists() ? s.data() : null;
    renderBoard();
  }, err => console.warn(err)));
  unsubs.push(onSnapshot(doc(db, 'huntRooms', room), s => {
    info = s.exists() ? s.data() : {};
    order = info.order || [];
    watchPhotos();
    refresh();
  }, fail));
}

// The photos are only readable from the start time on.
function tickClock() {
  const end = endOf(info);
  if (!end) return;
  const over = ended();
  const left = end - Date.now();
  $('timeLeft').textContent = over ? "Time's up" : countdown(left) + ' left';
  $('timeLeft').classList.toggle('soon', !over && left < 5 * 60000);
  $('timeLeft').classList.toggle('done', over);
}
function ended() {
  const end = endOf(info);
  return !!end && end <= Date.now();
}
function started() {
  if (skipWait) return true;
  return !Number.isInteger(info.startAt) || info.startAt <= Date.now();
}
function watchPhotos() {
  if (photosUnsub || !started() || !team) return;
  photosUnsub = onSnapshot(collection(db, 'huntRooms', room, 'photos'), qs => {
    qs.docChanges().forEach(ch => {
      if (ch.type === 'removed') photos.delete(ch.doc.id);
      else photos.set(ch.doc.id, ch.doc.data());
    });
    refresh();
  }, err => {
    // Usually this phone's clock is a little ahead of the start time. Try again.
    console.warn(err);
    if (photosUnsub) photosUnsub();
    photosUnsub = null;
    photos.clear();
    setTimeout(watchPhotos, 3000);
  });
}
setInterval(() => {
  if (!team || !room) return;
  if (!started()) { render(); return; }
  if (endOf(info)) {
    const over = ended();
    if (over !== wasOver) { wasOver = over; render(); }
    else tickClock();
  }
  if (!photosUnsub) { watchPhotos(); render(); }
}, 1000);

const backupAt = () => (Number.isInteger(info.backupAt) ? info.backupAt : 2);

// Re-check words and sentence (the teacher can change them mid-hunt).
let checking = 0;
async function refresh() {
  if (!team) return;
  const mine = ++checking;
  const next = new Set();
  for (const pid of order) {
    const p = photos.get(pid);
    const w = team.words && team.words[pid];
    if (p && w && p.hash && await answerHash(room, pid, w) === p.hash) next.add(pid);
  }
  const sent = !info.sentenceHash ||
    (!!team.sentence && await sentenceHash(room, team.sentence) === info.sentenceHash);
  if (mine !== checking) return;
  ok = next;
  sentOk = sent;
  render();
}

function visible() {
  return order.filter(pid => photos.has(pid));
}

function render() {
  const wait = !started();
  renderPrizes();
  $('waiting').hidden = !wait;
  for (const id of ['grid', 'howto', 'bar', 'final']) if (wait) $(id).hidden = true;
  $('grid').hidden = wait; $('bar').hidden = wait;
  $('previewSkip').hidden = !(preview && wait);
  if (wait) {
    closeViewer();
    const s = info.startAt - Date.now();
    const sec = Math.ceil(s / 1000);
    const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), x = sec % 60;
    $('waitLeft').textContent = (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0');
    const len = Number.isInteger(info.lengthMin) ? info.lengthMin : 0;
    const end = endOf(info);
    $('waitAt').textContent = 'The hunt starts at ' + new Date(info.startAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) +
      (len ? ' and lasts ' + len + ' minutes.' : end ? ' and ends at ' + new Date(end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '.' : '.');
    $('timeLeft').hidden = true; $('over').hidden = true;
    $('countLabel').textContent = '';
    $('emptyNote').hidden = true;
    return;
  }
  const list = visible();
  const n = list.length;
  const f = list.filter(pid => ok.has(pid)).length;
  const allWords = n > 0 && f === n;
  $('countLabel').textContent = allWords && !sentOk ? 'All words found' : f + ' of ' + n + ' found';
  const bar = $('bar');
  bar.firstElementChild.style.width = (n ? (100 * f / n) : 0) + '%';
  bar.classList.toggle('done', allWords);
  $('emptyNote').hidden = n > 0;
  $('howto').hidden = allWords;

  $('grid').innerHTML = list.map((pid, i) => {
    const p = photos.get(pid);
    const found = ok.has(pid);
    return `<button class="tile${found ? ' found' : ''}" data-i="${i}" aria-label="Photo ${i + 1}${found ? ', found' : ''}">
      <img src="${p.img}" alt="" loading="lazy">
      <span class="num">${i + 1}</span>
      ${p.clue && !found ? '<span class="hasclue">Clue</span>' : ''}
      ${found ? `<span class="foundword">&#10003; ${esc(team.words[pid])}</span>` : ''}
    </button>`;
  }).join('');

  if (!$('viewer').hidden) fillViewer();

  // Final step.
  // Time left, and the end.
  const end = endOf(info);
  const over = ended();
  $('timeLeft').hidden = !end || (allWords && sentOk);
  wasOver = over;
  tickClock();
  $('over').hidden = !over || (allWords && sentOk);
  if (over) $('overText').textContent = 'Your team found ' + f + ' of ' + n + ' words.';
  $('howto').hidden = allWords || over;

  const unscramble = allWords && !sentOk && !over;
  $('final').hidden = !unscramble;
  if (unscramble) {
    const key = list.map(pid => pid + '=' + team.words[pid]).join('|');
    if (key !== tilesFor) {
      tilesFor = key;
      tiles = shuffle(list.map((pid, i) => ({ id: i, w: norm(team.words[pid]) })));
      built = [];
      $('fMsg').innerHTML = '';
      setTimeout(() => $('final').scrollIntoView({ behavior: 'smooth', block: 'start' }), 200);
    }
    drawTiles();
  }

  const done = allWords && sentOk;
  if (done && !won) { won = true; showWin(); }
  if (!done) { won = false; $('win').hidden = true; }
}

function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function drawTiles() {
  const byId = new Map(tiles.map(t => [t.id, t]));
  $('built').innerHTML = built.map(id =>
    `<button class="wt" data-out="${id}">${esc(byId.get(id).w)}</button>`).join('');
  $('pool').innerHTML = tiles.filter(t => !built.includes(t.id)).map(t =>
    `<button class="wt" data-in="${t.id}">${esc(t.w)}</button>`).join('');
}

async function checkSentence() {
  if (ended()) { render(); return; }
  if (built.length < tiles.length) {
    $('fMsg').innerHTML = '<div class="msg bad">Use every word.</div>';
    return;
  }
  const byId = new Map(tiles.map(t => [t.id, t]));
  const s = built.map(id => byId.get(id).w).join(' ');
  if (await sentenceHash(room, s) !== info.sentenceHash) {
    $('fMsg').innerHTML = '<div class="msg bad">Not quite. Try another order.</div>';
    const b = $('built');
    b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
    return;
  }
  team.sentence = s;
  sentOk = true;
  if (tref) updateDoc(tref, { sentence: s, updatedAt: serverTimestamp(), doneAt: serverTimestamp() })
    .catch(err => {
      console.error(err);
      $('fMsg').innerHTML = '<div class="msg bad">Right, but it did not save. Check the wifi and press Check again.</div>';
    });
  render();
}

// ---------- one photo ----------
function openViewer(i) {
  current = i;
  $('viewer').hidden = false;
  document.body.style.overflow = 'hidden';
  $('vMsg').innerHTML = '';
  $('bMsg').innerHTML = '';
  $('vWord').value = '';
  $('bPlace').value = '';
  $('vPhoto').classList.remove('full');
  fillViewer();
  $('viewer').scrollTop = 0;
}

function lockLeft(pid) {
  let until = 0;
  try { until = +sessionStorage.getItem('huntlock:' + room + ':' + pid) || 0; } catch { /* */ }
  return Math.max(0, until - Date.now());
}

let lockTimer = null;
function fillViewer() {
  const list = visible();
  if (!list.length) { closeViewer(); return; }
  if (current >= list.length) current = list.length - 1;
  const pid = list[current];
  const p = photos.get(pid);
  $('vTitle').textContent = 'Photo ' + (current + 1) + ' of ' + list.length;
  if ($('vImg').getAttribute('src') !== p.img) $('vImg').src = p.img;
  $('vClue').hidden = !p.clue;
  $('vClue').textContent = p.clue || '';
  const found = ok.has(pid);
  $('vAsk').hidden = found || ended();
  if (found) {
    $('vMsg').innerHTML = `<div class="msg ok">&#10003; Found: <strong>${esc(team.words[pid])}</strong>` +
      (team.backup && team.backup[pid] ? ' (from the classroom)' : '') + '</div>';
  }

  // Backup: only near the end, and only if this photo has one.
  const left = list.length - list.filter(x => ok.has(x)).length;
  const hasBackup = !found && p.backup && p.backup.length;
  const open = hasBackup && left <= backupAt() && !ended();
  $('vBackup').hidden = !open;
  $('vLater').hidden = !(hasBackup && !open);
  if (hasBackup && !open) {
    $('vLater').textContent = 'Word gone missing? When you have ' + backupAt() +
      ' or fewer photos left to find, a backup question opens here.';
  }
  clearInterval(lockTimer);
  if (open) {
    const tickLock = () => {
      const ms = lockLeft(pid);
      $('bGo').disabled = ms > 0;
      if (ms > 0) $('bGo').textContent = 'Wait ' + Math.ceil(ms / 1000) + 's';
      else { $('bGo').textContent = 'Reveal'; clearInterval(lockTimer); }
    };
    tickLock();
    if (lockLeft(pid)) lockTimer = setInterval(tickLock, 500);
  }
}

function closeViewer() {
  $('viewer').hidden = true;
  document.body.style.overflow = '';
  current = -1;
  clearInterval(lockTimer);
}

function step(d) {
  const n = visible().length;
  if (!n) return;
  openViewer((current + d + n) % n);
}

// A word is right: show it now, then tell Firestore.
function record(pid, w, viaBackup) {
  const list = visible();
  team.words = { ...team.words, [pid]: w };
  if (viaBackup) team.backup = { ...(team.backup || {}), [pid]: true };
  ok.add(pid);
  const allWords = list.every(x => ok.has(x));
  const finished = allWords && !info.sentenceHash;
  const change = {
    ['words.' + pid]: w,
    updatedAt: serverTimestamp(),
    doneAt: finished ? (team.doneAt || serverTimestamp()) : null
  };
  if (viaBackup) change['backup.' + pid] = true;
  if (tref) updateDoc(tref, change).catch(err => {
    console.error(err);
    $('vMsg').innerHTML = '<div class="msg bad">Right, but it did not save. Check the wifi and try again.</div>';
  });
  setTimeout(() => { if (current >= 0 && visible()[current] === pid) closeViewer(); render(); }, viaBackup ? 2200 : 900);
}

async function check(e) {
  e.preventDefault();
  if (ended()) { $('vMsg').innerHTML = '<div class="msg bad">Time\'s up. No more words.</div>'; return; }
  const pid = visible()[current];
  const p = photos.get(pid);
  const w = norm($('vWord').value);
  if (!w) { $('vWord').focus(); return; }
  if (!p.hash) {
    $('vMsg').innerHTML = '<div class="msg bad">This photo is not ready yet. Try another one.</div>';
    return;
  }
  if (await answerHash(room, pid, w) !== p.hash) {
    $('vMsg').innerHTML = '<div class="msg bad">Not that word. Check the spelling, or look again.</div>';
    const f = $('vForm');
    f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake');
    return;
  }
  $('vWord').blur();
  $('vMsg').innerHTML = '<div class="msg ok"><strong>Found it!</strong></div>';
  record(pid, w, false);
}

async function reveal(e) {
  e.preventDefault();
  if (ended()) { $('bMsg').innerHTML = '<div class="msg bad">Time\'s up. No more words.</div>'; return; }
  const pid = visible()[current];
  const p = photos.get(pid);
  const place = $('bPlace').value;
  if (!place.trim() || lockLeft(pid)) return;
  const word = await openBackup(room, pid, place, p.backup);
  if (!word) {
    try { sessionStorage.setItem('huntlock:' + room + ':' + pid, String(Date.now() + waitMs())); } catch { /* */ }
    $('bMsg').innerHTML = '<div class="msg bad">That is not the nearest classroom.</div>';
    fillViewer();
    return;
  }
  $('bPlace').blur();
  $('bMsg').innerHTML = '';
  $('vMsg').innerHTML = `<div class="msg ok">Right classroom. The word is <strong>${esc(norm(word))}</strong></div>`;
  record(pid, norm(word), true);
}

// ---------- win ----------
function showWin() {
  closeViewer();
  const list = visible();
  const joined = team.joinedAt && team.joinedAt.toMillis ? team.joinedAt.toMillis() : 0;
  const start = Math.max(joined, Number.isInteger(info.startAt) ? info.startAt : 0) || null;
  const end = team.doneAt && team.doneAt.toMillis ? team.doneAt.toMillis() : Date.now();
  $('winTeam').textContent = team.name;
  $('winMeta').textContent = 'All ' + list.length + ' found' + (start ? ' in ' + minutes(end - start) : '');
  if (info.sentenceHash && team.sentence) {
    $('winSentence').hidden = false;
    $('winSentence').textContent = '"' + normSentence(team.sentence) + '"';
    $('winWords').innerHTML = '';
  } else {
    $('winSentence').hidden = true;
    $('winWords').innerHTML = list.map(pid => `<span>${esc(team.words[pid])}</span>`).join('');
  }
  $('win').hidden = false;
  confetti();
}

function confetti() {
  const c = $('confetti');
  const ctx = c.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cols = ['#f4a629', '#ffffff', '#d9eee6', '#c9d2ea', '#ffcf73'];
  const bits = Array.from({ length: 140 }, () => ({
    x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * .6,
    w: 6 + Math.random() * 6, h: 8 + Math.random() * 8,
    vy: 2 + Math.random() * 3, vx: -1 + Math.random() * 2,
    r: Math.random() * 6, vr: -.2 + Math.random() * .4,
    c: cols[Math.floor(Math.random() * cols.length)]
  }));
  const t0 = performance.now();
  (function frame(t) {
    if ($('win').hidden) return;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const b of bits) {
      b.x += b.vx; b.y += b.vy; b.r += b.vr;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r);
      ctx.fillStyle = b.c; ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
      ctx.restore();
    }
    if (t - t0 < 6000) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, innerWidth, innerHeight);
  })(t0);
}

// ---------- leaderboard (names and scores only, published by the teacher's page) ----------
function ago(ms) {
  const m = Math.round((Date.now() - ms) / 60000);
  return m < 1 ? 'just now' : m === 1 ? '1 minute ago' : m + ' minutes ago';
}
function renderBoard() {
  if ($('paneBoard').hidden) return;
  const rows = (board && board.rows) || [];
  const n = (board && board.n) || 0;
  const me = user && user.uid;
  $('sBoardNote').textContent = !board ? 'The leaderboard appears once your teacher opens it.'
    : !rows.length ? 'No teams yet.'
    : 'Updated ' + ago(board.updatedAt && board.updatedAt.toMillis ? board.updatedAt.toMillis() : Date.now()) + '.';
  $('sBoard').innerHTML = rows.map((r, i) => {
    const mine = !preview && r.id === me;
    const status = r.done ? 'Finished' + (r.finish ? ' at ' + new Date(r.finish).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '')
      : r.unscrambling ? 'Unscrambling the sentence' : '';
    return `<li class="${i === 0 && r.got ? 'first ' : ''}${r.done ? 'done ' : ''}${mine ? 'mine' : ''}">
      <span class="rank">${i + 1}</span>
      <span class="tname">${r.done ? '&#10003; ' : ''}${esc(r.name)}${mine ? ' (you)' : ''}</span>
      <span class="score">${r.got} / ${n}</span>
      <div class="bar${r.done ? ' done' : ''}"><span style="width:${n ? 100 * r.got / n : 0}%"></span></div>
      ${status ? `<span class="when">${status}</span>` : ''}
    </li>`;
  }).join('');
}
setInterval(renderBoard, 30000);

document.querySelector('.stabs').addEventListener('click', e => {
  const b = e.target.closest('button[data-stab]');
  if (!b) return;
  document.querySelectorAll('.stabs button').forEach(x => x.classList.toggle('on', x === b));
  $('paneHunt').hidden = b.dataset.stab !== 'hunt';
  $('paneBoard').hidden = b.dataset.stab !== 'board';
  renderBoard();
});

// ---------- events ----------
$('joinGo').onclick = () => {
  const r = cleanRoom($('joinRoom').value);
  if (r) location.hash = r;
};
$('joinRoom').addEventListener('keydown', e => { if (e.key === 'Enter') $('joinGo').click(); });
$('nopeBack').onclick = () => { location.hash = ''; };

$('teamGo').onclick = async () => {
  const name = $('teamName').value.replace(/\s+/g, ' ').trim().slice(0, 30);
  if (!name) { $('teamName').focus(); return; }
  if (preview) {
    team = { name, words: {}, backup: {}, sentence: '', joinedAt: null, doneAt: null };
    $('teamLabel').textContent = name;
    watchRoom();
    show('game');
    refresh();
    return;
  }
  $('teamGo').disabled = true;
  $('nameMsg').innerHTML = '';
  try {
    await setDoc(tref, {
      name, words: {}, backup: {}, sentence: '',
      joinedAt: serverTimestamp(), updatedAt: serverTimestamp(), doneAt: null
    });
  } catch (e) {
    console.error(e);
    $('nameMsg').innerHTML = '<div class="msg bad">Could not start. Check the wifi and try again.</div>';
  }
  $('teamGo').disabled = false;
};
$('teamName').addEventListener('keydown', e => { if (e.key === 'Enter') $('teamGo').click(); });

$('grid').addEventListener('click', e => {
  const t = e.target.closest('.tile');
  if (t) openViewer(+t.dataset.i);
});
$('pool').addEventListener('click', e => {
  const b = e.target.closest('[data-in]');
  if (!b) return;
  built.push(+b.dataset.in); $('fMsg').innerHTML = ''; drawTiles();
});
$('built').addEventListener('click', e => {
  const b = e.target.closest('[data-out]');
  if (!b) return;
  built = built.filter(id => id !== +b.dataset.out); $('fMsg').innerHTML = ''; drawTiles();
});
$('fClear').onclick = () => { built = []; $('fMsg').innerHTML = ''; drawTiles(); };
$('fCheck').onclick = checkSentence;

$('vBack').onclick = closeViewer;
$('vPrev').onclick = () => step(-1);
$('vNext').onclick = () => step(1);
$('vPhoto').onclick = () => $('vPhoto').classList.toggle('full');
$('vForm').addEventListener('submit', check);
$('bForm').addEventListener('submit', reveal);
$('winBack').onclick = () => { $('win').hidden = true; };

$('previewSkip').onclick = () => { skipWait = true; watchPhotos(); render(); };
addEventListener('hashchange', start);
start();
