// Hunt - the student page. index.html#room joins a room.
import {
  db, ready, norm, cleanRoom, answerHash, esc, minutes,
  doc, getDoc, setDoc, updateDoc, onSnapshot, collection, serverTimestamp
} from './hunt.js?v=20261217-142145';

const $ = id => document.getElementById(id);
const SECTIONS = ['loading', 'join', 'nope', 'naming', 'game'];

let room = '';
let user = null;
let tref = null;
let team = null;            // this phone's team doc
let order = [];             // photo ids in the teacher's order
const photos = new Map();   // pid -> { img, clue, hash }
let ok = new Set();         // pids this team has the right word for
let current = -1;           // index in order of the open photo
let won = false;
let unsubs = [];

function show(id) {
  for (const s of SECTIONS) $(s).hidden = s !== id;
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
  photos.clear(); order = []; ok = new Set(); team = null;

  room = cleanRoom(decodeURIComponent(location.hash.slice(1)));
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

  tref = doc(db, 'huntRooms', room, 'teams', user.uid);
  let first = true;
  unsubs.push(onSnapshot(tref, s => {
    if (!s.exists()) {
      // New team, or the teacher cleared the teams.
      team = null; won = false;
      $('win').hidden = true; closeViewer();
      show('naming');
      return;
    }
    const fresh = s.data();
    // Keep words this phone found but has not heard back about yet.
    const pending = team ? team.words : {};
    team = { ...fresh, words: { ...pending, ...fresh.words } };
    if (first) { first = false; watchRoom(); }
    $('teamLabel').textContent = team.name;
    refresh();
    show('game');
  }, fail));
}

function watchRoom() {
  unsubs.push(onSnapshot(doc(db, 'huntRooms', room), s => {
    order = s.exists() ? (s.data().order || []) : [];
    refresh();
  }, fail));
  unsubs.push(onSnapshot(collection(db, 'huntRooms', room, 'photos'), qs => {
    qs.docChanges().forEach(ch => {
      if (ch.type === 'removed') photos.delete(ch.doc.id);
      else photos.set(ch.doc.id, ch.doc.data());
    });
    refresh();
  }, fail));
}

// Which found words still match (the teacher can change a word mid-hunt).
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
  if (mine !== checking) return;
  ok = next;
  render();
}

function visible() {
  return order.filter(pid => photos.has(pid));
}

function render() {
  const list = visible();
  const n = list.length;
  const f = list.filter(pid => ok.has(pid)).length;
  $('countLabel').textContent = f + ' of ' + n + ' found';
  const bar = $('bar');
  bar.firstElementChild.style.width = (n ? (100 * f / n) : 0) + '%';
  bar.classList.toggle('done', n > 0 && f === n);
  $('emptyNote').hidden = n > 0;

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

  const allDone = n > 0 && f === n;
  if (allDone && !won) { won = true; showWin(); }
  if (!allDone) { won = false; $('win').hidden = true; }
}

// ---------- one photo ----------
function openViewer(i) {
  current = i;
  $('viewer').hidden = false;
  document.body.style.overflow = 'hidden';
  $('vMsg').innerHTML = '';
  $('vWord').value = '';
  $('vPhoto').classList.remove('full');
  fillViewer();
  $('viewer').scrollTop = 0;
}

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
  $('vAsk').hidden = found;
  if (found) $('vMsg').innerHTML = `<div class="msg ok">&#10003; Found: <strong>${esc(team.words[pid])}</strong></div>`;
}

function closeViewer() {
  $('viewer').hidden = true;
  document.body.style.overflow = '';
  current = -1;
}

function step(d) {
  const n = visible().length;
  if (!n) return;
  openViewer((current + d + n) % n);
}

async function check(e) {
  e.preventDefault();
  const list = visible();
  const pid = list[current];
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

  // Right. Show it straight away, then tell Firestore.
  team.words = { ...team.words, [pid]: w };
  ok.add(pid);
  const allDone = list.every(x => ok.has(x));
  $('vWord').blur();
  $('vMsg').innerHTML = '<div class="msg ok"><strong>Found it!</strong></div>';
  updateDoc(tref, {
    ['words.' + pid]: w,
    updatedAt: serverTimestamp(),
    doneAt: allDone ? (team.doneAt || serverTimestamp()) : null
  }).catch(err => {
    console.error(err);
    $('vMsg').innerHTML = '<div class="msg bad">Right word, but it did not save. Check the wifi and try again.</div>';
  });
  setTimeout(() => { if (current >= 0 && visible()[current] === pid) closeViewer(); render(); }, 900);
}

// ---------- win ----------
function showWin() {
  closeViewer();
  const list = visible();
  const start = team.joinedAt && team.joinedAt.toMillis ? team.joinedAt.toMillis() : null;
  const end = team.doneAt && team.doneAt.toMillis ? team.doneAt.toMillis() : Date.now();
  $('winTeam').textContent = team.name;
  $('winMeta').textContent = 'All ' + list.length + ' found' + (start ? ' in ' + minutes(end - start) : '');
  $('winWords').innerHTML = list.map(pid => `<span>${esc(team.words[pid])}</span>`).join('');
  $('win').hidden = false;
  confetti();
}

function confetti() {
  const c = $('confetti');
  const ctx = c.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  ctx.scale(dpr, dpr);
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
  $('teamGo').disabled = true;
  $('nameMsg').innerHTML = '';
  try {
    await setDoc(tref, {
      name, words: {}, joinedAt: serverTimestamp(), updatedAt: serverTimestamp(), doneAt: null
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
$('vBack').onclick = closeViewer;
$('vPrev').onclick = () => step(-1);
$('vNext').onclick = () => step(1);
$('vPhoto').onclick = () => $('vPhoto').classList.toggle('full');
$('vForm').addEventListener('submit', check);
$('winBack').onclick = () => { $('win').hidden = true; };

addEventListener('hashchange', start);
start();
