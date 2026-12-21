// Hunt - the teacher page. teach.html#room opens a room.
import {
  db, ready, norm, cleanRoom, endOf, countdown, answerHash, pinKey, sealBackup, splitPlaces, sentenceHash, normSentence, esc, randomId, studentLink, minutes, clock,
  doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, onSnapshot, collection, writeBatch,
  serverTimestamp, arrayUnion, arrayRemove, deleteField
} from './hunt.js?v=20261218-081716';

const $ = id => document.getElementById(id);
const SECTIONS = ['loading', 'gate', 'pin', 'room'];
const MAX_PHOTOS = 60;
const RECENT = 'hunt-rooms';

let room = '';
let user = null;
let pinMode = 'open';
let answers = {};            // pid -> word (owner only)
let backups = {};            // pid -> classroom text as typed (owner only)
let sentence = '';           // final sentence (owner only)
let info = {};               // the room doc
let order = [];
const photos = new Map();    // pid -> photo doc
const teams = new Map();     // uid -> team doc
const cards = new Map();     // pid -> card element
const prizes = new Map();    // prize id -> { img, label, n }
const prizeCards = new Map();
const timers = {};
const saved = new Set();     // pids saved since this page opened
let unsubs = [];

const roomRef = () => doc(db, 'huntRooms', room);
const photoRef = pid => doc(db, 'huntRooms', room, 'photos', pid);
const secretRef = () => doc(db, 'huntRooms', room, 'secret', 'answers');
const ownerRef = () => doc(db, 'huntOwners', room + '__' + user.uid);

function show(id) {
  for (const s of SECTIONS) $(s).hidden = s !== id;
  $('otherRoom').hidden = id !== 'room';
}

function recent() {
  try { return JSON.parse(localStorage.getItem(RECENT) || '[]'); } catch { return []; }
}
function remember(r, keep = true) {
  try {
    const list = recent().filter(x => x !== r);
    if (keep) list.unshift(r);
    localStorage.setItem(RECENT, JSON.stringify(list.slice(0, 8)));
  } catch { /* private mode */ }
}

// ---------- getting in ----------
async function start() {
  unsubs.forEach(u => u()); unsubs = [];
  lastPublished = ''; photos.clear(); teams.clear(); cards.clear(); prizes.clear(); prizeCards.clear(); $('prizeList').innerHTML = ''; answers = {}; backups = {}; sentence = ''; info = {}; order = [];
  $('phList').innerHTML = ''; $('board').innerHTML = ''; $('progress').innerHTML = '';

  room = cleanRoom(decodeURIComponent(location.hash.slice(1)));
  if (!room) {
    $('roomSub').textContent = 'Teacher';
    const r = recent();
    $('recent').innerHTML = r.length
      ? '<span class="label">Your hunts on this phone</span><div class="row">' +
        r.map(x => `<a class="btn secondary" href="#${esc(x)}">${esc(x)}</a>`).join('') + '</div>'
      : '';
    show('gate');
    return;
  }
  $('roomSub').textContent = 'Teacher: ' + room;
  document.title = 'Hunt teacher: ' + room;
  show('loading');

  try {
    user = await ready;
    const snap = await getDoc(roomRef());
    if (!snap.exists()) { pinMode = 'create'; showPin(); return; }
    // Owners are the only ones who can read the answers.
    const sec = await getDoc(secretRef()).catch(() => null);
    if (sec && sec.exists()) { loadSecret(sec.data()); enter(); return; }
    pinMode = 'open'; showPin();
  } catch (e) {
    console.error(e);
    $('loading').hidden = false;
    $('loading').innerHTML = '<div class="msg bad">Could not reach the hunt. Check the wifi and reload.</div>';
  }
}

function showPin() {
  const create = pinMode === 'create';
  $('pinTitle').textContent = (create ? 'Create ' : 'Open ') + '"' + room + '"';
  $('pinHelp').textContent = create
    ? 'Choose a PIN of at least 4 characters. You need it to open this hunt on another phone. Students never see it.'
    : 'This hunt already exists. Type its PIN to open it on this phone.';
  $('pinGo').textContent = create ? 'Create hunt' : 'Open hunt';
  $('pinInput').value = '';
  $('pinMsg').innerHTML = '';
  show('pin');
  $('pinInput').focus();
}

async function pinSubmit() {
  const pin = $('pinInput').value.trim();
  if (pin.length < 4) { $('pinMsg').innerHTML = '<div class="msg bad">Use at least 4 characters.</div>'; return; }
  $('pinGo').disabled = true;
  $('pinMsg').innerHTML = '';
  const key = await pinKey(room, pin);
  try {
    if (pinMode === 'create') {
      const b = writeBatch(db);
      b.set(doc(db, 'huntKeys', key), { room, createdAt: serverTimestamp() });
      b.set(ownerRef(), { room, uid: user.uid, key });
      b.set(roomRef(), { title: room, order: [], createdAt: serverTimestamp() });
      b.set(secretRef(), { answers: {}, backups: {}, sentence: '' });
      await b.commit();
      loadSecret({});
    } else {
      await setDoc(ownerRef(), { room, uid: user.uid, key });
      const sec = await getDoc(secretRef());
      loadSecret(sec.exists() ? sec.data() : {});
    }
    enter();
  } catch (e) {
    console.error(e);
    $('pinMsg').innerHTML = pinMode === 'create'
      ? '<div class="msg bad">Could not create it. Someone may have just taken that name. Go back and try again.</div>'
      : '<div class="msg bad">Wrong PIN.</div>';
  }
  $('pinGo').disabled = false;
}

// ---------- the room ----------
function loadSecret(d) {
  answers = d.answers || {};
  backups = d.backups || {};
  sentence = d.sentence || '';
  $('sentence').value = sentence;
}

function enter() {
  remember(room);
  show('room');
  const url = studentLink(room);
  $('link').textContent = url.replace(/^https?:\/\//, '');
  $('openLink').href = url;
  $('previewLink').href = url + '/preview';
  $('shareLink').hidden = !navigator.share;
  drawQr($('qr'), url);

  unsubs.push(onSnapshot(roomRef(), s => {
    if (!s.exists()) return;
    info = s.data();
    order = info.order || [];
    showStart();
    if (document.activeElement !== $('backupWait')) $('backupWait').value = Number.isInteger(info.backupWait) ? info.backupWait : 20;
    if (document.activeElement !== $('backupAt')) $('backupAt').value = Number.isInteger(info.backupAt) ? info.backupAt : 2;
    renderPhotos(); renderBoard();
  }));
  unsubs.push(onSnapshot(collection(db, 'huntRooms', room, 'photos'), qs => {
    qs.docChanges().forEach(ch => {
      if (ch.type === 'removed') photos.delete(ch.doc.id);
      else photos.set(ch.doc.id, ch.doc.data());
    });
    renderPhotos(); renderBoard();
  }));
  unsubs.push(onSnapshot(collection(db, 'huntRooms', room, 'prizes'), qs => {
    qs.docChanges().forEach(ch => {
      if (ch.type === 'removed') prizes.delete(ch.doc.id);
      else prizes.set(ch.doc.id, ch.doc.data());
    });
    renderPrizes();
  }));
  unsubs.push(onSnapshot(collection(db, 'huntRooms', room, 'teams'), qs => {
    qs.docChanges().forEach(ch => {
      if (ch.type === 'removed') teams.delete(ch.doc.id);
      else teams.set(ch.doc.id, ch.doc.data());
    });
    renderBoard();
  }));
}

function drawQr(el, url) {
  if (!window.qrcode) { el.hidden = true; return; }
  const q = window.qrcode(0, 'M');
  q.addData(url); q.make();
  el.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
}

function livePhotos() {
  return order.filter(pid => photos.has(pid));
}

// ---------- photos ----------
function makeCard(pid) {
  const el = document.createElement('div');
  el.className = 'ph';
  el.dataset.pid = pid;
  el.innerHTML = `
    <div class="thumb">
      <img alt="">
      <span class="num"></span>
      <div class="tools">
        <button class="secondary" data-act="up" aria-label="Move up">&uarr;</button>
        <button class="secondary" data-act="down" aria-label="Move down">&darr;</button>
      </div>
      <div class="tools"><button class="danger" data-act="del">Delete</button></div>
    </div>
    <div class="fields">
      <div>
        <label class="label">Hidden word</label>
        <input class="w" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="60" placeholder="The word they must find">
      </div>
      <div>
        <label class="label">Backup: nearest classroom</label>
        <input class="b" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="120" placeholder="e.g. B204 (add others with commas)">
      </div>
      <div>
        <label class="label">Clue or instruction (optional)</label>
        <textarea class="c" rows="2" maxlength="600" placeholder="e.g. Look at the sign above this spot. What is its third word?"></textarea>
      </div>
      <div class="state"></div>
    </div>`;
  el.querySelector('.w').value = answers[pid] || '';
  el.querySelector('.c').value = (photos.get(pid) || {}).clue || '';
  el.querySelector('.b').value = backups[pid] || '';
  el.querySelector('.b').addEventListener('input', () => queueSave(pid));
  el.querySelector('.w').addEventListener('input', () => queueSave(pid));
  el.querySelector('.c').addEventListener('input', () => queueSave(pid));
  return el;
}

function renderPhotos() {
  const list = livePhotos();
  const box = $('phList');
  for (const [pid, el] of cards) if (!list.includes(pid)) { el.remove(); cards.delete(pid); }
  list.forEach((pid, i) => {
    let el = cards.get(pid);
    if (!el) { el = makeCard(pid); cards.set(pid, el); }
    const img = el.querySelector('img');
    if (img.getAttribute('src') !== photos.get(pid).img) img.src = photos.get(pid).img;
    el.querySelector('.num').textContent = i + 1;
    el.querySelector('[data-act=up]').disabled = i === 0;
    el.querySelector('[data-act=down]').disabled = i === list.length - 1;
    if (box.children[i] !== el) box.insertBefore(el, box.children[i] || null);
    markCard(pid);
  });
  $('photoCount').textContent = list.length ? '(' + list.length + ')' : '';
  sentenceCheck();
  const missing = list.filter(pid => !norm(answers[pid])).length;
  $('warn').innerHTML = missing
    ? `<div class="msg bad">${missing === 1 ? '1 photo has' : missing + ' photos have'} no hidden word yet. Teams cannot finish until every photo has one.</div>`
    : '';
}

function markCard(pid, text) {
  const el = cards.get(pid);
  if (!el) return;
  const st = el.querySelector('.state');
  const hasWord = !!norm(el.querySelector('.w').value);
  el.classList.toggle('missing', !hasWord);
  if (text) { st.textContent = text; st.className = 'state'; return; }
  if (timers[pid]) return;
  st.textContent = hasWord ? (saved.has(pid) ? 'Saved' : '') : 'Needs a hidden word';
  st.className = 'state' + (hasWord ? '' : ' warn');
}

function queueSave(pid) {
  clearTimeout(timers[pid]);
  markCard(pid, 'Saving...');
  timers[pid] = setTimeout(() => save(pid), 700);
}

async function save(pid) {
  const el = cards.get(pid);
  if (!el) return;
  const word = el.querySelector('.w').value.replace(/\s+/g, ' ').trim();
  const clue = el.querySelector('.c').value.slice(0, 600);
  const place = el.querySelector('.b').value.trim().slice(0, 120);
  try {
    const hash = norm(word) ? await answerHash(room, pid, word) : '';
    const backup = await sealBackup(room, pid, place, word);
    await updateDoc(photoRef(pid), { clue, hash, backup });
    await updateDoc(secretRef(), { ['answers.' + pid]: word, ['backups.' + pid]: place });
    answers[pid] = word;
    backups[pid] = place;
    delete timers[pid];
    saved.add(pid);
    renderPhotos(); renderBoard();
  } catch (e) {
    console.error(e);
    delete timers[pid];
    markCard(pid, 'Not saved. Check the wifi and type again.');
  }
}

$('phList').addEventListener('click', async e => {
  const b = e.target.closest('button[data-act]');
  if (!b) return;
  const pid = b.closest('.ph').dataset.pid;
  const list = livePhotos();
  const i = list.indexOf(pid);
  if (b.dataset.act === 'up' || b.dataset.act === 'down') {
    const j = b.dataset.act === 'up' ? i - 1 : i + 1;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    order = list; renderPhotos();
    await updateDoc(roomRef(), { order: list }).catch(console.error);
  }
  if (b.dataset.act === 'del') {
    if (!confirm('Delete photo ' + (i + 1) + '?')) return;
    try {
      await updateDoc(roomRef(), { order: arrayRemove(pid) });
      await deleteDoc(photoRef(pid));
      await updateDoc(secretRef(), { ['answers.' + pid]: deleteField(), ['backups.' + pid]: deleteField() });
      delete answers[pid]; delete backups[pid];
    } catch (err) { console.error(err); alert('Could not delete it. Check the wifi.'); }
  }
});

// Say why an upload failed, in plain words.
function whyFailed(e) {
  if (e && e.code === 'permission-denied') {
    return 'The database refused it: the rules in the Firebase console are older than this page. Paste in the latest checkin/firestore.rules and press Publish.';
  }
  if (e && /decode|load|EncodingError/i.test(String(e.name) + ' ' + String(e.message))) {
    return 'This phone could not open that photo. Try taking it again, or choose a JPEG.';
  }
  if (e && /too big/i.test(String(e.message))) return 'That photo is too big even after shrinking.';
  return 'Check the wifi and try again. (' + esc((e && (e.code || e.message)) || 'unknown error') + ')';
}

// Shrink a photo on the phone: at most 1280px on the long side, JPEG, under ~650 KB.
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    let max = 1280, q = 0.72, data = '';
    for (let tries = 0; tries < 8; tries++) {
      const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.round(img.naturalWidth * s), h = Math.round(img.naturalHeight * s);
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      data = c.toDataURL('image/jpeg', q);
      if (data.length < 650000) return data;
      if (q > 0.55) q -= 0.08; else max = Math.round(max * 0.8);
    }
    if (data.length < 900000) return data;
    throw new Error('Photo still too big after shrinking');
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function addFiles(files) {
  const list = [...files].filter(f => !f.type || f.type.startsWith('image/'));
  if (!list.length) return;
  const room0 = room;
  let added = 0, failed = 0, lastAdded = null, why = '';
  for (let k = 0; k < list.length; k++) {
    if (room !== room0) return;
    if (livePhotos().length >= MAX_PHOTOS) { failed += list.length - k; break; }
    $('progress').innerHTML = `<div class="msg ok">Adding photo ${k + 1} of ${list.length}...</div>`;
    try {
      const img = await shrink(list[k]);
      const pid = randomId(10);
      await setDoc(photoRef(pid), { img, clue: '', hash: '', n: Date.now(), backup: [] });
      await updateDoc(roomRef(), { order: arrayUnion(pid) });
      added++;
      lastAdded = pid;
    } catch (e) {
      console.error(e);
      failed++;
      why = whyFailed(e);
    }
  }
  $('progress').innerHTML =
    (added ? `<div class="msg ok">Added ${added} photo${added === 1 ? '' : 's'}. Now type the hidden word for each one.</div>` : '') +
    (failed ? `<div class="msg bad">${failed} photo${failed === 1 ? '' : 's'} could not be added${livePhotos().length >= MAX_PHOTOS ? ` (the limit is ${MAX_PHOTOS})` : ''}. ${why || 'Try again, or use a different photo.'}</div>` : '');
  return lastAdded;
}

$('files').addEventListener('change', e => {
  addFiles(e.target.files);
  e.target.value = '';
});

// Camera: one photo, then straight to its word box.
$('camera').addEventListener('change', async e => {
  const files = [...e.target.files];
  e.target.value = '';
  const pid = await addFiles(files);
  if (!pid) return;
  for (let tries = 0; tries < 20 && !cards.get(pid); tries++) await new Promise(r => setTimeout(r, 150));
  const el = cards.get(pid);
  if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.querySelector('.w').focus(); }
});

// ---------- final sentence ----------
function sentenceCheck() {
  const words = livePhotos().map(pid => normSentence(answers[pid])).filter(Boolean)
    .join(' ').split(' ').filter(Boolean);
  const said = normSentence($('sentence').value).split(' ').filter(Boolean);
  if (!said.length) { $('sentenceWarn').innerHTML = ''; return; }
  const left = [...said];
  const missing = [];
  for (const w of words) { const i = left.indexOf(w); if (i < 0) missing.push(w); else left.splice(i, 1); }
  const parts = [];
  if (missing.length) parts.push('Hidden words not in the sentence: <strong>' + esc(missing.join(', ')) + '</strong>.');
  if (left.length) parts.push('Not hidden words: <strong>' + esc(left.join(', ')) + '</strong>. Teams only get tiles for hidden words, so they could never make it.');
  $('sentenceWarn').innerHTML = parts.length ? '<div class="msg bad">' + parts.join(' ') + '</div>' : '<div class="msg ok">Uses every hidden word once.</div>';
}

let sentenceTimer = null;
$('sentence').addEventListener('input', () => {
  $('sentenceState').textContent = 'Saving...';
  sentenceCheck();
  clearTimeout(sentenceTimer);
  sentenceTimer = setTimeout(async () => {
    const s = $('sentence').value.trim().slice(0, 600);
    try {
      const h = normSentence(s) ? await sentenceHash(room, s) : '';
      await updateDoc(secretRef(), { sentence: s });
      await updateDoc(roomRef(), { sentenceHash: h });
      sentence = s;
      $('sentenceState').textContent = 'Saved';
      renderBoard();
    } catch (err) {
      console.error(err);
      $('sentenceState').textContent = 'Not saved. Check the wifi and type again.';
    }
  }, 700);
});

$('backupAt').addEventListener('change', async () => {
  const v = Math.max(0, Math.min(60, Math.round(+$('backupAt').value || 0)));
  $('backupAt').value = v;
  try { await updateDoc(roomRef(), { backupAt: v }); $('backupAtState').textContent = 'Saved'; }
  catch (err) { console.error(err); $('backupAtState').textContent = 'Not saved. Check the wifi.'; }
});

// ---------- prizes ----------
const placeName = i => (['1st', '2nd', '3rd'][i] || (i + 1) + 'th') + ' place';
function prizeList() {
  return [...prizes.entries()].sort((a, b) => a[1].n - b[1].n).map(([id]) => id);
}

function renderPrizes() {
  const list = prizeList();
  const box = $('prizeList');
  for (const [id, el] of prizeCards) if (!prizes.has(id)) { el.remove(); prizeCards.delete(id); }
  list.forEach((id, i) => {
    let el = prizeCards.get(id);
    if (!el) {
      el = document.createElement('div');
      el.className = 'ph';
      el.dataset.prize = id;
      el.innerHTML = `
        <div class="thumb">
          <img alt="">
          <div class="tools">
            <button class="secondary" data-pact="up" aria-label="Move up">&uarr;</button>
            <button class="secondary" data-pact="down" aria-label="Move down">&darr;</button>
          </div>
          <div class="tools"><button class="danger" data-pact="del">Delete</button></div>
        </div>
        <div class="fields">
          <div>
            <label class="label">What students see</label>
            <input class="pl" maxlength="120" autocomplete="off">
          </div>
          <div class="state"></div>
        </div>`;
      el.querySelector('.pl').value = prizes.get(id).label || '';
      el.querySelector('.pl').addEventListener('input', () => queuePrize(id));
      prizeCards.set(id, el);
    }
    const img = el.querySelector('img');
    if (img.getAttribute('src') !== prizes.get(id).img) img.src = prizes.get(id).img;
    el.querySelector('[data-pact=up]').disabled = i === 0;
    el.querySelector('[data-pact=down]').disabled = i === list.length - 1;
    if (box.children[i] !== el) box.insertBefore(el, box.children[i] || null);
  });
  $('prizeCount').textContent = list.length ? '(' + list.length + ')' : '';
}

const prizeTimers = {};
function queuePrize(id) {
  const el = prizeCards.get(id);
  el.querySelector('.state').textContent = 'Saving...';
  clearTimeout(prizeTimers[id]);
  prizeTimers[id] = setTimeout(async () => {
    try {
      await updateDoc(doc(db, 'huntRooms', room, 'prizes', id), { label: el.querySelector('.pl').value.trim().slice(0, 120) });
      el.querySelector('.state').textContent = 'Saved';
    } catch (e) { console.error(e); el.querySelector('.state').textContent = 'Not saved. Check the wifi and type again.'; }
  }, 700);
}

$('prizeList').addEventListener('click', async e => {
  const b = e.target.closest('button[data-pact]');
  if (!b) return;
  const id = b.closest('.ph').dataset.prize;
  const list = prizeList();
  const i = list.indexOf(id);
  try {
    if (b.dataset.pact === 'del') {
      if (!confirm('Delete this prize?')) return;
      await deleteDoc(doc(db, 'huntRooms', room, 'prizes', id));
      return;
    }
    const j = b.dataset.pact === 'up' ? i - 1 : i + 1;
    if (j < 0 || j >= list.length) return;
    // Swap places and relabel default place names to match.
    const a = prizes.get(list[i]), c = prizes.get(list[j]);
    const relabel = (p, from, to) => p.label === placeName(from) ? placeName(to) : p.label;
    await updateDoc(doc(db, 'huntRooms', room, 'prizes', list[i]), { n: c.n, label: relabel(a, i, j) });
    await updateDoc(doc(db, 'huntRooms', room, 'prizes', list[j]), { n: a.n, label: relabel(c, j, i) });
    for (const k of [list[i], list[j]]) { const el = prizeCards.get(k); if (el) { el.remove(); prizeCards.delete(k); } }
    renderPrizes();
  } catch (err) { console.error(err); alert('Could not change it. Check the wifi.'); }
});

async function addPrizes(files) {
  const list = [...files].filter(f => !f.type || f.type.startsWith('image/'));
  let added = 0, failed = 0, why = '';
  for (let k = 0; k < list.length; k++) {
    if (prizes.size >= 12) { failed += list.length - k; break; }
    $('prizeProgress').innerHTML = `<div class="msg ok">Adding prize ${k + 1} of ${list.length}...</div>`;
    try {
      const img = await shrink(list[k]);
      const id = randomId(10);
      await setDoc(doc(db, 'huntRooms', room, 'prizes', id), { img, label: placeName(prizes.size), n: Date.now() });
      added++;
    } catch (e) { console.error(e); failed++; why = whyFailed(e); }
  }
  $('prizeProgress').innerHTML =
    (added ? `<div class="msg ok">Added ${added} prize${added === 1 ? '' : 's'}. Change the wording if you like, e.g. "1st place: a giant chocolate bar".</div>` : '') +
    (failed ? `<div class="msg bad">${failed} could not be added${prizes.size >= 12 ? ' (the limit is 12)' : ''}. ${why}</div>` : '');
}
$('prizeFiles').addEventListener('change', e => { const f = [...e.target.files]; e.target.value = ''; addPrizes(f); });
$('prizeCamera').addEventListener('change', e => { const f = [...e.target.files]; e.target.value = ''; addPrizes(f); });

$('backupWait').addEventListener('change', async () => {
  const v = Math.max(0, Math.min(600, Math.round(+$('backupWait').value || 0)));
  $('backupWait').value = v;
  try { await updateDoc(roomRef(), { backupWait: v }); $('backupAtState').textContent = 'Saved'; }
  catch (err) { console.error(err); $('backupAtState').textContent = 'Not saved. Check the wifi.'; }
});

// ---------- A3 paper backup ----------
// Content area of A3 portrait with 12 mm margins: 273 x 396 mm.
const SHEET_W = 273, SHEET_H = 396, GAP = 4, PER_PAGE = 20;

// Choose the column count that makes the photos biggest.
function bestGrid(n, gridH, aspect, clueRows) {
  let best = { cols: 1, size: 0 };
  for (let cols = 1; cols <= Math.min(n, 6); cols++) {
    const rows = Math.ceil(n / cols);
    const cw = (SHEET_W - GAP * (cols - 1)) / cols;
    const ch = (gridH - GAP * (rows - 1)) / rows;
    const imgH = ch - 4 - 12.5 - clueRows * 4.2;   // padding, word box, clue lines
    const imgW = cw - 4;
    if (imgH <= 10) continue;
    const w = Math.min(imgW, imgH * aspect);
    const area = w * (w / aspect);
    if (area > best.size) best = { cols, rows, size: area };
  }
  return best;
}

async function printSheet() {
  const list = livePhotos();
  if (!list.length) { alert('Add some photos first.'); return; }
  const hasSentence = !!normSentence(sentence);
  const imgs = list.map(pid => photos.get(pid).img);
  const aspects = await Promise.all(imgs.map(src => new Promise(res => {
    const im = new Image();
    im.onload = () => res(im.naturalWidth / im.naturalHeight || 4 / 3);
    im.onerror = () => res(4 / 3);
    im.src = src;
  })));
  const aspect = aspects.reduce((a, b) => a + b, 0) / aspects.length;
  const anyClue = list.some(pid => (photos.get(pid).clue || '').trim());
  const anyBackup = list.some(pid => (photos.get(pid).backup || []).length);

  const pages = [];
  const nPages = Math.ceil(list.length / PER_PAGE);
  const per = Math.ceil(list.length / nPages);
  for (let k = 0; k < list.length; k += per) pages.push(list.slice(k, k + per).map(pid => list.indexOf(pid)));

  const how = 'Find each place in the school. Under each photo, write the hidden word you find there.' +
    (anyClue ? ' Some photos have a clue: follow it.' : '') +
    (anyBackup ? ' If a word has gone, write the classroom it is nearest instead and ask your teacher.' : '') +
    (hasSentence ? ' When you have every word, unscramble them into the sentence at the bottom.' : '') +
    ' Bring the sheet back to your teacher.';

  $('sheet').innerHTML = pages.map((idx, pi) => {
    const last = pi === pages.length - 1;
    const headH = pi === 0 ? 46 : 22;
    const sentH = last && hasSentence ? 44 : 0;
    const g = bestGrid(idx.length, SHEET_H - headH - sentH, aspect, anyClue ? 2 : 0);
    const cells = idx.map(i => {
      const p = photos.get(list[i]);
      return `<div class="sheet-cell">
        <div class="sheet-img"><img src="${p.img}" alt=""><span class="sheet-num">${i + 1}</span></div>
        ${anyClue ? `<div class="sheet-clue">${esc(p.clue || '')}</div>` : ''}
        <div class="sheet-word">Word ${i + 1}${(p.backup || []).length ? '<span class="backup">or nearest classroom</span>' : ''}</div>
      </div>`;
    }).join('');
    return `<section class="sheet-page">
      <div class="sheet-head"><h1>Hunt${pages.length > 1 ? ` <small style="font-size:6mm">page ${pi + 1} of ${pages.length}</small>` : ''}</h1>
        <div class="team">Team: <span></span></div></div>
      ${pi === 0 ? `<p class="sheet-how">${esc(how)}</p>` : ''}
      <div class="sheet-grid" style="grid-template-columns:repeat(${g.cols},1fr);grid-template-rows:repeat(${g.rows},1fr)">${cells}</div>
      ${last && hasSentence ? '<div class="sheet-sentence"><strong>The sentence</strong><div class="line"></div><div class="line"></div></div>' : ''}
    </section>`;
  }).join('');

  await Promise.all([...$('sheet').querySelectorAll('img')].map(im => im.decode().catch(() => {})));
  window.print();
}
$('printA3').onclick = printSheet;

// ---------- leaderboard ----------
function ms(ts) { return ts && ts.toMillis ? ts.toMillis() : null; }

function ago(t) {
  const m = Math.round((Date.now() - t) / 60000);
  return m < 1 ? 'just now' : m + ' min ago';
}

function boardRows() {
  const live = livePhotos();
  const n = live.length;
  const rows = [...teams.entries()].map(([id, t]) => {
    const words = t.words || {};
    const marks = live.map(pid => {
      const w = norm(words[pid]);
      const a = norm(answers[pid]);
      if (w && a && w === a) return (t.backup || {})[pid] ? 'b' : 'y';
      return w ? 'w' : '';
    });
    const got = marks.filter(m => m === 'y' || m === 'b').length;
    const allWords = n > 0 && got === n;
    const needSentence = !!normSentence(sentence);
    const solved = !needSentence || normSentence(t.sentence) === normSentence(sentence);
    const done = allWords && solved;
    const last = ms(t.updatedAt) || ms(t.joinedAt) || Date.now();
    const finish = done ? (ms(t.doneAt) || last) : null;
    return { id, t, marks, got, done, last, finish, allWords };
  });
  rows.sort((a, b) =>
    (b.got - a.got) ||
    (b.done - a.done) ||
    (a.done && b.done ? a.finish - b.finish : 0) ||
    (a.last - b.last));
  return { rows, n };
}

function startMs(t) {
  return Math.max(ms(t.joinedAt) || 0, Number.isInteger(info.startAt) ? info.startAt : 0) || null;
}

function renderBoard() {
  const { rows, n } = boardRows();

  $('teamCount').textContent = rows.length ? '(' + rows.length + ')' : '';
  $('boardNote').textContent = rows.length
    ? 'Live. Ranked by words found, then who finished first. Green: found. Amber: unlocked with the classroom. Pink: a wrong word.'
    : 'No teams yet. Teams appear here as soon as they name themselves.';

  $('board').innerHTML = rows.map((r, i) => {
    const joined = startMs(r.t);
    const when = r.done
      ? `Finished ${clock(new Date(r.finish))}${joined ? ', took ' + minutes(r.finish - joined) : ''}`
      : r.allWords ? 'All words found, unscrambling the sentence'
      : (r.got ? 'Last find ' + ago(r.last) : (joined ? 'Joined ' + clock(new Date(joined)) : ''));
    return `<li class="${i === 0 && r.got ? 'first ' : ''}${r.done ? 'done' : ''}">
      <span class="rank">${i + 1}</span>
      <span class="tname">${r.done ? '&#10003; ' : ''}${esc(r.t.name)}</span>
      <span class="score">${r.got} / ${n}</span>
      <div class="bar${r.done ? ' done' : ''}"><span style="width:${n ? 100 * r.got / n : 0}%"></span></div>
      <div class="dots">${r.marks.map((m, k) => `<i class="${m}" title="Photo ${k + 1}">${k + 1}</i>`).join('')}</div>
      <span class="when">${when}</span>
      <button class="quiet x" data-team="${esc(r.id)}">Remove</button>
    </li>`;
  }).join('');
  renderBig();
  publishBoard(rows, n);
}

// Publish names and scores (never words) for the students' Leaderboard tab.
let lastPublished = '';
let publishTimer = null;
function publishBoard(rows, n) {
  const pub = rows.map(r => ({
    id: r.id, name: r.t.name, got: r.got, done: r.done,
    unscrambling: r.allWords && !r.done, finish: r.done ? Math.round(r.finish) : 0
  }));
  const key = JSON.stringify([pub, n]);
  if (key === lastPublished) return;
  clearTimeout(publishTimer);
  publishTimer = setTimeout(async () => {
    try {
      await setDoc(doc(db, 'huntRooms', room, 'public', 'board'), { rows: pub, n, updatedAt: serverTimestamp() });
      lastPublished = key;
    } catch (e) { console.warn('board not published', e); }
  }, 1500);
}

// ---------- big screen ----------
function renderBig() {
  if ($('big').hidden) return;
  const { rows, n } = boardRows();
  const start = Number.isInteger(info.startAt) ? info.startAt : 0;
  const wait = start - Date.now();
  $('bigSub').textContent = 'unisam.nz/hunt/#' + room;
  const end = endOf(info);
  $('bigClock').textContent = wait > 0 ? 'Starts in ' + countdown(wait)
    : end && end <= Date.now() ? "Time's up"
    : end ? countdown(end - Date.now()) + ' left'
    : clock(new Date());
  $('bigEmpty').textContent = rows.length ? '' : 'Waiting for teams to join...';
  const shown = rows.slice(0, 16);
  $('big').style.setProperty('--rows', Math.max(shown.length, 5));
  $('bigList').innerHTML = shown.map((r, i) => {
    const status = r.done
      ? 'Finished ' + clock(new Date(r.finish))
      : r.allWords ? 'Unscrambling' : '';
    return `<li class="${r.done ? 'done ' : ''}${i < 3 && r.got ? 'top' : ''}">
      <span class="big-rank">${i + 1}</span>
      <span class="big-name">${esc(r.t.name)}</span>
      <span class="big-bar"><span style="width:${n ? 100 * r.got / n : 0}%"></span></span>
      <span class="big-score">${r.done ? '&#10003;' : r.got + '/' + n}</span>
      <span class="big-status">${status}</span>
    </li>`;
  }).join('');
}


$('bigGo').onclick = () => {
  $('big').hidden = false;
  document.body.style.overflow = 'hidden';
  renderBig();
  const el = $('big');
  if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
  else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
};
function closeBig() {
  $('big').hidden = true;
  document.body.style.overflow = '';
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
$('bigX').onclick = closeBig;
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && !$('big').hidden) closeBig(); });
setInterval(renderBig, 1000);

// ---------- start time ----------
function toLocalInput(msVal) {
  const d = new Date(msVal);
  const p = x => String(x).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes());
}
// A failed save stays on screen (the status lines refresh every second).
const errorUntil = {};
function timeError(id, err) {
  console.error(err);
  errorUntil[id] = Date.now() + 30000;
  $(id).innerHTML = '<div class="msg bad">Not saved. ' + whyFailed(err) + '</div>';
  showStart();
}
function setState(id, text) {
  if ((errorUntil[id] || 0) > Date.now()) return;
  $(id).textContent = text;
}

function showStart() {
  const s = Number.isInteger(info.startAt) ? info.startAt : 0;
  if (document.activeElement !== $('startAt')) $('startAt').value = s ? toLocalInput(s) : '';
  setState('startState', !s ? 'No start time: teams can start as soon as they join.'
    : s > Date.now() ? 'Starts ' + new Date(s).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' }) + ', in ' + countdown(s - Date.now())
    : 'Started at ' + clock(new Date(s)) + '.');
  // With a start time: a length in minutes. Without: an end time.
  $('lengthRow').hidden = !s;
  $('endRow').hidden = !!s;
  const len = Number.isInteger(info.lengthMin) ? info.lengthMin : 0;
  if (document.activeElement !== $('lengthMin')) $('lengthMin').value = s && len ? len : '';
  const e = Number.isInteger(info.endAt) ? info.endAt : 0;
  if (document.activeElement !== $('endAt')) $('endAt').value = !s && e ? toLocalInput(e) : '';
  const end = endOf(info);
  setState('endState', !end ? 'No end time: the hunt runs until you stop it.'
    : end > Date.now() ? 'Ends at ' + clock(new Date(end)) + (end - Date.now() < 86400000 ? ', in ' + countdown(end - Date.now()) : '') + '.'
    : 'Ended at ' + clock(new Date(end)) + '. Teams can no longer enter words.');
}
setInterval(() => { if (!$('room').hidden) showStart(); }, 1000);

$('startAt').addEventListener('change', async () => {
  const v = $('startAt').value;
  const msVal = v ? new Date(v).getTime() : 0;
  try {
    await updateDoc(roomRef(), { startAt: msVal ? Math.round(msVal) : deleteField() });
  } catch (err) { timeError('startState', err); }
});
$('lengthMin').addEventListener('change', async () => {
  const v = Math.max(0, Math.min(1440, Math.round(+$('lengthMin').value || 0)));
  try { await updateDoc(roomRef(), { lengthMin: v ? v : deleteField(), endAt: deleteField() }); errorUntil.endState = 0; }
  catch (err) { timeError('endState', err); }
});
$('endAt').addEventListener('change', async () => {
  const v = $('endAt').value;
  const msVal = v ? Math.round(new Date(v).getTime()) : 0;
  try { await updateDoc(roomRef(), { endAt: msVal ? msVal : deleteField(), lengthMin: deleteField() }); errorUntil.endState = 0; }
  catch (err) { timeError('endState', err); }
});
$('noEnd').onclick = async () => {
  try { await updateDoc(roomRef(), { endAt: deleteField(), lengthMin: deleteField() }); }
  catch (err) { timeError('endState', err); }
};
$('startNow').onclick = async () => {
  // A real start time, so a length in minutes counts from now.
  try { await updateDoc(roomRef(), { startAt: Date.now() }); }
  catch (err) { timeError('startState', err); }
};
setInterval(() => { if (!$('room').hidden) renderBoard(); }, 30000);

$('board').addEventListener('click', async e => {
  const b = e.target.closest('button[data-team]');
  if (!b) return;
  const t = teams.get(b.dataset.team);
  if (!confirm('Remove team "' + (t ? t.name : '') + '"? Their progress is lost.')) return;
  await deleteDoc(doc(db, 'huntRooms', room, 'teams', b.dataset.team)).catch(console.error);
});

// ---------- more ----------
$('clearTeams').onclick = async () => {
  if (!confirm('Clear all ' + teams.size + ' teams and their progress?')) return;
  try {
    const qs = await getDocs(collection(db, 'huntRooms', room, 'teams'));
    await Promise.all(qs.docs.map(d => deleteDoc(d.ref)));
  } catch (e) { console.error(e); alert('Could not clear them all. Check the wifi and try again.'); }
};

$('deleteRoom').onclick = async () => {
  const typed = prompt('This deletes the hunt for good. Type the room name to confirm: ' + room);
  if (cleanRoom(typed) !== room) return;
  const r = room;
  try {
    unsubs.forEach(u => u()); unsubs = [];
    const own = await getDoc(ownerRef());
    const key = own.exists() ? own.data().key : null;
    for (const sub of ['photos', 'teams', 'prizes', 'public']) {
      const qs = await getDocs(collection(db, 'huntRooms', r, sub));
      for (const d of qs.docs) await deleteDoc(d.ref);
    }
    await deleteDoc(secretRef());
    await deleteDoc(roomRef());
    if (key) await deleteDoc(doc(db, 'huntKeys', key));
    await deleteDoc(ownerRef());
    remember(r, false);
    location.hash = '';
  } catch (e) {
    console.error(e);
    alert('Could not delete everything. Reload and try again.');
  }
};

// ---------- events ----------
$('gateRoom').addEventListener('input', () => {
  const r = cleanRoom($('gateRoom').value);
  $('gatePreview').textContent = r ? 'Student link: unisam.nz/hunt/#' + r : '';
});
$('gateGo').onclick = () => {
  const r = cleanRoom($('gateRoom').value);
  if (r.length < 2) { $('gateRoom').focus(); return; }
  location.hash = r;
};
$('gateRoom').addEventListener('keydown', e => { if (e.key === 'Enter') $('gateGo').click(); });
$('pinGo').onclick = pinSubmit;
$('pinInput').addEventListener('keydown', e => { if (e.key === 'Enter') pinSubmit(); });
$('pinBack').onclick = () => { location.hash = ''; };

$('copyLink').onclick = async () => {
  try { await navigator.clipboard.writeText(studentLink(room)); $('copyLink').textContent = 'Copied'; }
  catch { prompt('Copy this link', studentLink(room)); }
  setTimeout(() => { $('copyLink').textContent = 'Copy'; }, 1500);
};
$('shareLink').onclick = () => navigator.share({ title: 'Hunt', url: studentLink(room) }).catch(() => {});
$('qr').onclick = () => {
  drawQr($('qrBigCode'), studentLink(room));
  $('qrBigLink').textContent = 'unisam.nz/hunt/#' + room;
  $('qrBig').hidden = false;
};
$('qrBig').onclick = () => { $('qrBig').hidden = true; };

document.querySelector('.tabs').addEventListener('click', e => {
  const b = e.target.closest('button[data-tab]');
  if (!b) return;
  document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('[data-pane]').forEach(p => { p.hidden = p.dataset.pane !== b.dataset.tab; });
});

addEventListener('hashchange', start);
start();
