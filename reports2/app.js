/* Report comments v2: the interface. Engine is in engine.js, banks in bank.js. */
(function () {
  'use strict';
  var E = window.RCG;
  var KEY = 'rcg2_state_v1';
  var S;
  var UI = { listFilter: 'all', classFilter: 'all', commentFilter: 'all', editBank: null, msg: null, armed: null, armT: null };

  // ── Small helpers ──────────────────────────────────────────────────────────
  function uid(p) { return p + Math.random().toString(36).slice(2, 9); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function hash(str) { var h = 5381; for (var i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return String(h); }
  function plural(n, a, b) { return n + ' ' + (n === 1 ? a : b); }

  function fresh() { return { v: 1, step: null, students: [], banks: [], classes: {}, selected: null, lastBackup: null, savedAt: null, dirty: false }; }
  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return s; } catch (e) { /* fall through */ }
    return fresh();
  }
  function save(clean) {
    S.savedAt = Date.now();
    if (!clean) S.dirty = true;
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { UI.msg = { t: 'bad', m: 'This browser would not let me save (storage full or blocked). Download a backup now so you do not lose work.' }; }
    renderStatus(); if ($('#nav')) renderNav();
  }

  // One place that says what is saved and what is backed up.
  function renderStatus() {
    var el = $('#status'); if (!el) return;
    if (S.step !== 'class') { el.hidden = true; el.innerHTML = ''; return; }
    if (!S.students.length && !S.lastBackup) {
      if (S.step !== 'class') { el.hidden = true; el.innerHTML = ''; return; }
      el.hidden = false;
      el.innerHTML = '<span class="muted">Moving from another computer or browser?</span><span class="row"><label class="btn ghost small" style="cursor:pointer">Restore from backup<input type="file" accept=".json" data-onchange="restoreFile" hidden></label></span>';
      return;
    }
    var day = function (t) { return new Date(t).toLocaleDateString([], { day: 'numeric', month: 'short' }); };
    var time = S.savedAt ? new Date(S.savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
    var state, cls;
    if (!S.lastBackup) { state = 'No backup file yet'; cls = 'warn'; }
    else if (S.dirty) { state = 'Changes since your last backup file (' + day(S.lastBackup) + ')'; cls = 'warn'; }
    else { state = 'Backup file is up to date (' + day(S.lastBackup) + ')'; cls = 'ok'; }
    el.hidden = false;
    el.innerHTML = '<span><b>Saved</b> in this browser' + (time ? ' at ' + time : '') + '</span>' +
      '<span class="sb ' + cls + '">' + state + '</span>' +
      '<span class="row"><button type="button" class="btn small ' + (cls === 'ok' ? 'ghost' : 'step') + '" style="--step:var(--masthead)" data-action="backup" title="Saves a file to your computer, as a safety copy">Download backup</button>' +
      '<label class="btn ghost small" style="cursor:pointer" title="Load a backup file you downloaded earlier">Restore from backup<input type="file" accept=".json" data-onchange="restoreFile" hidden></label></span>';
  }

  function contentHash(b) { return hash(JSON.stringify({ m: b.meta, c: b.categories, p: b.pairs, k: b.class_codes })); }
  function seedBanks() {
    (window.RCG_BUNDLED_BANKS || []).forEach(function (raw) {
      var key = hash(JSON.stringify(raw));
      if (S.banks.some(function (x) { return x.bundledKey === key; })) return;
      var n = E.normaliseBank(raw);
      // An earlier copy of the same bundled bank that nobody has edited is updated in place (same id, so classes keep it).
      var old = S.banks.filter(function (x) {
        return x.bundledKey && (x.meta.subject_label === n.meta.subject_label || x.meta.subject_label === 'Sample bank (placeholder)') && (!x.seedHash || x.seedHash === contentHash(x));
      })[0];
      if (old) { n.id = old.id; S.banks[S.banks.indexOf(old)] = n; }
      else { n.id = uid('b_'); S.banks.push(n); }
      n.bundledKey = key; n.seedHash = contentHash(n);
    });
  }
  function defaultBank() { return S.banks.filter(function (b) { return b.bundledKey; })[0] || S.banks[0]; }

  // ── Classes, banks, students ───────────────────────────────────────────────
  function up(s) { return String(s || '').toUpperCase().trim(); }
  function ensureClass(code) {
    if (!S.classes[code]) {
      var b = S.banks.filter(function (x) { return x.class_codes.map(up).indexOf(code) >= 0; })[0] || S.banks[0];
      S.classes[code] = { bankId: b ? b.id : null, preamble: '', hidden: [] };
      S.classes[code].hidden = othersCustom(b, code);
    }
    if (!S.classes[code].hidden) S.classes[code].hidden = [];
    return S.classes[code];
  }
  // Custom categories belong to the class that added them; other classes sharing the bank start with them hidden.
  function othersCustom(bank, code) {
    return bank ? bank.categories.filter(function (c) { return c.custom && c.custom !== code; }).map(function (c) { return c.id; }) : [];
  }
  function bankFor(code) {
    var c = ensureClass(code);
    return S.banks.filter(function (b) { return b.id === c.bankId; })[0] || S.banks[0];
  }
  // The bank as this class sees it: categories ticked off under Advanced are left out.
  function classBank(code) {
    var b = bankFor(code), hid = ensureClass(code).hidden;
    if (!b || !hid.length) return b;
    var v = {}; for (var k in b) v[k] = b[k];
    v.categories = b.categories.filter(function (c) { return hid.indexOf(c.id) < 0; });
    return v;
  }
  function bankById(id) { return S.banks.filter(function (b) { return b.id === id; })[0]; }
  function classCodes() {
    var seen = {}, out = [];
    S.students.forEach(function (s) { if (!seen[s.cls]) { seen[s.cls] = 1; out.push(s.cls); } });
    return out.sort();
  }
  function studentById(id) { return S.students.filter(function (s) { return s.id === id; })[0]; }
  function sortedStudents(list) {
    return list.slice().sort(function (a, b) {
      return (a.cls + '|' + a.block + '|' + a.last + '|' + a.first).localeCompare(b.cls + '|' + b.block + '|' + b.last + '|' + b.first);
    });
  }
  function hasPicks(st) { return Object.keys(st.picks || {}).some(function (k) { return (st.picks[k] || []).length; }); }
  function genFor(st) { return E.generate(st, classBank(st.cls)); }
  function textFor(st) {
    if (st.useEdited && st.edited != null) return st.edited;
    return genFor(st).comment;
  }
  function preambleFor(st) { return (ensureClass(st.cls).preamble || '').trim(); }
  function fullText(st) { var p = preambleFor(st), t = textFor(st); return p ? (t ? p + ' ' + t : p) : t; }
  function hasComment(st) { return !!textFor(st).trim(); }

  function samplePicks(bank, i) {
    var picks = {};
    bank.categories.forEach(function (c, idx) {
      var n = c.options.length;
      if (!n) return;
      if (n === 1 && (i + idx) % 2) return;
      var count = (c.select === 'one' || c.mode === 'first') ? 1 : Math.min(2, n);
      var ids = [];
      for (var k = 0; k < count; k++) ids.push(c.options[(i + idx + k) % n].id);
      if (c.mode === 'first' && c.select === 'many') ids = [c.options[(i + idx) % n].id];
      picks[c.id] = ids;
    });
    return picks;
  }

  // ── Armed (two-click) buttons, instead of pop-up dialogs ──────────────────
  function confirmClick(btn, key) {
    if (UI.armed === key) { UI.armed = null; return true; }
    UI.armed = key; btn.dataset.orig = btn.textContent;
    btn.textContent = 'Click again to confirm'; btn.classList.add('armed');
    clearTimeout(UI.armT);
    UI.armT = setTimeout(function () {
      UI.armed = null;
      if (btn.isConnected) { btn.textContent = btn.dataset.orig; btn.classList.remove('armed'); }
    }, 4000);
    return false;
  }

  function download(name, text, type) {
    var blob = new Blob([text], { type: type || 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (res) {
      var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) { /* ignore */ }
      ta.remove(); res();
    });
  }
  function flash(btn, text) {
    if (!btn) return;
    var o = btn.dataset.o || btn.textContent; btn.dataset.o = o; btn.textContent = text;
    setTimeout(function () { if (btn.isConnected) btn.textContent = o; }, 1400);
  }
  function csvCell(v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }

  // ── Counts ─────────────────────────────────────────────────────────────────
  function countHTML(text, pre, bank) {
    var max = bank.meta.max_chars, soft = Math.round(max * 0.8), len = text.length;
    var cls = len > max ? 'over' : len > soft ? 'near' : 'fine';
    var word = len > max ? 'over by ' + (len - max) : len > soft ? 'close to the limit' : 'within the limit';
    var extra = pre ? ' (' + (len + pre.length + 1) + ' with the preamble)' : '';
    return '<span class="count"><b class="' + cls + '">' + len + '</b> of ' + max + ' characters, ' + word + extra + '</span>' +
      '<div class="bar ' + (cls === 'fine' ? '' : cls) + '"><i style="width:' + Math.min(100, len / max * 100) + '%"></i></div>';
  }
  function updateCounts(id) {
    var st = studentById(id); if (!st) return;
    var el = document.getElementById('cnt-' + id);
    if (el) el.innerHTML = countHTML(textFor(st), preambleFor(st), bankFor(st.cls));
  }

  // ── Views ──────────────────────────────────────────────────────────────────
  function stepHead(n, title, text) {
    return '<div class="stephead"><div class="big">' + n + '</div><div><h2>' + esc(title) + '</h2><p>' + esc(text) + '</p></div></div>';
  }
  function msgHTML() {
    var m = UI.msg; UI.msg = null;
    return m ? '<div class="notice ' + (m.t || '') + '" role="status">' + esc(m.m) + '</div>' : '';
  }

  function renderNav() {
    var items = [['welcome', '', 'How it works'], ['class', '1', 'Class'], ['students', '2', 'Students'], ['comments', '3', 'Comments']];
    $('#nav').innerHTML = items.map(function (it) {
      return '<button type="button" data-action="go" data-step="' + it[0] + '"' + (S.step === it[0] ? ' aria-current="step"' : '') + '>' +
        (it[1] ? '<span class="n">' + it[1] + '</span>' : '') + esc(it[2]) + '</button>';
    }).join('') + '<span class="navsep" aria-hidden="true"></span>' +
      '<button type="button" data-action="saveNow" title="' + esc('Everything saves automatically in this browser' + (S.savedAt ? ' (last saved ' + new Date(S.savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ')' : '')) + '">Save</button>' +
      '<button type="button" data-action="backup" title="Download a backup file to your computer, as a safety copy">Backup' +
      (S.students.length && (S.dirty || !S.lastBackup) ? '<span class="due">due</span>' : '') + '</button>';
  }

  // Welcome / pitch ------------------------------------------------------------
  function iconList() { return '<svg width="54" height="54" viewBox="0 0 54 54" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><circle cx="11" cy="12" r="4"/><circle cx="11" cy="27" r="4"/><circle cx="11" cy="42" r="4"/><path d="M22 12h26M22 27h26M22 42h20"/></g></svg>'; }
  function iconTicks() { return '<svg width="54" height="54" viewBox="0 0 54 54" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="6" width="20" height="14" rx="3"/><rect x="28" y="6" width="22" height="14" rx="3"/><rect x="4" y="34" width="24" height="14" rx="3"/><path d="M9 13l4 4 7-8M33 13l4 4 8-8"/></g></svg>'; }
  function iconDoc() { return '<svg width="54" height="54" viewBox="0 0 54 54" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4h22l10 10v36H12z"/><path d="M34 4v10h10M19 26h18M19 34h18M19 42h11"/></g></svg>'; }

  // The pitch picture: a comment bank stacks fixed blocks; here the choices blend into each other.
  var HUES = { R: '#b3402f', B: '#2f5fa8', G: '#2b7a4b', A: '#d99a1e', P: '#7a4aa0' };
  function lineBlend(parts, width) {
    // parts: [[hueKey, from%, to%], ...] solid until `to`, then a soft blend into the next hue
    var stops = [];
    parts.forEach(function (p, i) {
      stops.push(HUES[p[0]] + ' ' + (i === 0 ? 0 : p[1]) + '%');
      stops.push(HUES[p[0]] + ' ' + p[2] + '%');
    });
    return '<i class="pline" style="width:' + (width || 100) + '%;background:linear-gradient(90deg,' + stops.join(',') + ')"></i>';
  }
  function compareHTML() {
    var block = function (key, label, lines) {
      var h = '<div class="blk"><b class="blabel" style="background:' + HUES[key] + '">' + label + '</b><div class="blines">';
      for (var i = 0; i < lines.length; i++) h += '<i class="pline" style="width:' + lines[i] + '%;background:' + HUES[key] + '"></i>';
      return h + '</div></div>';
    };
    var old = block('R', 'A', [100, 78]) + block('B', 'B', [100, 92]) + block('G', 'C', [100, 100, 52]);
    // Green is the last block (C) in the comment bank, but here it opens the paragraph as a short clause
    // and returns later; red is split across two places; the order is shuffled.
    var blended =
      lineBlend([['G', 0, 15], ['R', 30, 54], ['B', 74, 100]]) +
      lineBlend([['B', 0, 30], ['A', 52, 100]]) +
      lineBlend([['A', 0, 38], ['P', 60, 100]]) +
      lineBlend([['P', 0, 30], ['G', 52, 100]]) +
      lineBlend([['G', 0, 38], ['R', 62, 100]]) +
      lineBlend([['R', 0, 28], ['A', 50, 100]], 90) +
      lineBlend([['A', 0, 100]], 46);
    var key = function (k, t) { return '<span class="k"><b style="background:' + HUES[k] + '"></b>' + t + '</span>'; };
    return '<div class="card"><h3>Not a comment bank</h3>' +
      '<p class="muted">A comment bank gives you blocks in a fixed order, and the joins show. Here your choices blend into each other and can move: an idea might open the paragraph as a short clause, then return later as a full sentence.</p>' +
      '<div class="compare">' +
      '<figure role="img" aria-label="A comment bank: three separate solid blocks, A, B and C, stacked in a fixed order with hard edges.">' +
      '<figcaption><strong>A comment bank</strong><span class="small muted">Block A, then B, then C. Same order every time.</span></figcaption>' +
      '<div class="page">' + old + '</div></figure>' +
      '<figure role="img" aria-label="This tool: the same five ideas blended into each other across the paragraph and in a different order. The last block of the comment bank opens the paragraph as a short clause, and the first idea is split across two places.">' +
      '<figcaption><strong>This tool</strong><span class="small muted">Choices flow into each other and move around, so it reads like you wrote it.</span></figcaption>' +
      '<div class="page">' + blended + '</div></figure></div>' +
      '<div class="keys">' + key('R', 'Approach in class') + key('B', 'Understanding') + key('G', 'Effort') + key('A', 'Strengths') + key('P', 'Next steps') + '</div></div>';
  }

  // The front-page example: fixed ticks, so it always shows Analytical and Bold thinking.
  var EXAMPLE = { approach: ['quiet'], understanding: ['secure'], effort: ['prompting'], strengths: ['analytical', 'bold'], steps: ['read', 'prep'], outlook: ['high'] };
  function examplePicks(bank) {
    var picks = {}, hits = 0;
    bank.categories.forEach(function (c) {
      var want = (EXAMPLE[c.id] || []).filter(function (id) { return c.options.some(function (o) { return o.id === id; }); });
      if (want.length) { picks[c.id] = want; hits++; }
    });
    return hits >= 3 ? picks : samplePicks(bank, 0);
  }

  function viewWelcome() {
    var bank = defaultBank();
    var ex = { first: 'Maya', gender: 'F', picks: bank ? examplePicks(bank) : {} };
    var res = bank ? E.generate(ex, bank) : { comment: '' };
    var chips = '';
    if (bank) {
      chips = bank.categories.filter(function (c) { return (ex.picks[c.id] || []).length; }).map(function (c) {
        return '<div class="cat-head"><strong>' + esc(c.label) + '</strong></div><div class="chips">' +
          c.options.filter(function (o) { return ex.picks[c.id].indexOf(o.id) >= 0; }).map(function (o) {
            return '<span class="chip static" aria-pressed="true">' + esc(o.label) + '</span>';
          }).join('') + '</div>';
      }).join('');
    }
    var cont = S.students.length ? '<button class="btn ghost" data-action="go" data-step="students">Continue with my class (' + plural(S.students.length, 'student', 'students') + ')</button>' : '';
    return '<section class="hero"><h1>Report comments in minutes, not evenings</h1>' +
      '<p>Tick a few things that are true about each student. Get a finished comment in your own wording, ready to edit and paste.</p>' +
      '<p class="privacy">Student names never leave this browser.</p>' +
      '<div class="cta"><button class="btn step" style="--step:var(--s2)" data-action="startSample">Try it with a sample class</button>' +
      '<button class="btn ghost" data-action="startOwn">Start with my own class</button>' + cont + '</div></section>' +
      compareHTML() +
      '<div class="three">' +
      '<div class="card"><div class="num">1</div>' + iconList() + '<h3>Add your class</h3><p>Paste a list of names from a spreadsheet or a document. That is all you need to begin.</p></div>' +
      '<div class="card"><div class="num">2</div>' + iconTicks() + '<h3>Tick what is true</h3><p>A few taps per student. The comment builds itself as you go, so you can see what each tick does.</p></div>' +
      '<div class="card"><div class="num">3</div>' + iconDoc() + '<h3>Check, edit, copy</h3><p>Every comment is editable, with a length check against your limit, and copies out in one click.</p></div></div>' +
      '<div class="card"><h3>What you tick, and what you get</h3><div class="example"><div>' + chips + '</div>' +
      '<div><div class="label">Maya, sample comment</div><div class="quote">' + esc(res.comment) + '</div></div></div>' +
      '<p class="small muted" style="margin:10px 0 0">The wording above comes from the default set. You can edit any of it, write your own choices and categories for each class, or load a bank of your own.</p></div>';
  }

  // Step 1: class ---------------------------------------------------------------
  function viewClass() {
    if (UI.editBank && bankById(UI.editBank)) return viewBankEditor();
    UI.editBank = null;
    var codes = classCodes();
    var html = msgHTML() + stepHead('1', 'Class', 'Add your students, and choose the wording each class will use.');

    html += '<div class="card"><h3>Who is in your class?</h3>' +
      '<div class="grid2"><div><label for="defcls" class="f">Class</label><input id="defcls" type="text" placeholder="e.g. ECON"></div>' +
      '<div><label for="defblock" class="f">Block</label><input id="defblock" type="text" placeholder="e.g. A"></div></div>' +
      '<p class="small muted" style="margin-top:4px">Both can be left empty. They apply to every student you paste below.</p>' +
      '<label for="paste" class="f">Students, one per line: first name, last name, then M, F or N</label>' +
      '<p class="small muted" style="margin:0 0 6px">M is he/him, F is she/her and N is they/them. Leave the letter off and the student gets they/them, which you can change in step 2.</p>' +
      '<textarea id="paste" placeholder="Sarah Smith F&#10;Sam Marley N&#10;Tom Jones M" aria-label="Students"></textarea>' +
      '<div class="row" style="margin-top:10px"><button class="btn step" data-action="addStudents">Add these students</button>' +
      '<label class="btn ghost" style="cursor:pointer">Upload a CSV file<input type="file" accept=".csv,.txt" data-onchange="csvFile" hidden></label>' +
      '<button class="btn ghost" data-action="fillRandom">Fill with made-up students to try it</button></div>' +
      '<details style="margin-top:10px"><summary>Pasting from a spreadsheet</summary>' +
      '<p class="small">Copy the cells and paste them in. Columns, in this order: <code>First, Last, Class, Block, Gender</code>. A header row is fine. Any class or block left blank uses the boxes above.</p></details></div>';

    if (S.students.length) {
      html += '<div class="card"><h3>Your classes</h3><p class="muted">Each class starts with a default set of categories and wording. Edit any of it, write your own choices (here, or while ticking in step 2), or start a bank of your own.</p>';
      codes.forEach(function (code) {
        var c = ensureClass(code), n = S.students.filter(function (s) { return s.cls === code; }).length;
        html += '<div class="cat"><div class="row spread"><strong>' + esc(code) + '</strong><span class="muted">' + plural(n, 'student', 'students') + '</span></div>' +
          '<div class="grid2"><div><label class="f" for="bk-' + esc(code) + '">Wording for this class</label>' +
          '<select id="bk-' + esc(code) + '" data-onchange="setBank" data-cls="' + esc(code) + '">' +
          S.banks.map(function (b) { return '<option value="' + esc(b.id) + '"' + (b.id === c.bankId ? ' selected' : '') + '>' + esc(b.meta.subject_label) + '</option>'; }).join('') +
          '</select><div class="row" style="margin-top:8px"><button class="btn ghost small" data-action="editBank" data-id="' + esc(c.bankId) + '">Edit categories and wording</button>' +
          '<button class="btn ghost small" data-action="copyBankFor" data-cls="' + esc(code) + '">Make a separate copy for this class</button></div></div>' +
          '<div><label class="f" for="pre-' + esc(code) + '">Preamble for this class</label>' +
          '<textarea id="pre-' + esc(code) + '" data-bindcls="' + esc(code) + '" style="min-height:70px" placeholder="Goes before every comment in this class, for example a sentence or two on what the course covered this term.">' + esc(c.preamble) + '</textarea></div></div>' +
          '<div class="row end"><button class="btn danger small" data-action="removeClass" data-cls="' + esc(code) + '">Remove this class</button></div></div>';
      });
      html += '</div>';
    }

    html += '<details class="card"><summary>Comment banks (' + S.banks.length + ')</summary><p class="muted">A bank is a set of categories and sentences. You can build and edit them here, load one from a file, or have an AI chatbot write one for you.</p>';
    S.banks.forEach(function (b) {
      var used = codes.filter(function (c) { return ensureClass(c).bankId === b.id; });
      html += '<div class="cat"><div class="row spread"><div><strong>' + esc(b.meta.subject_label) + '</strong><br><span class="small muted">' +
        plural(b.categories.length, 'category', 'categories') + (used.length ? ', used by ' + esc(used.join(', ')) : ', not used by a class') +
        '</span></div><div class="row"><button class="btn ghost small" data-action="editBank" data-id="' + esc(b.id) + '">Edit</button>' +
        '<button class="btn ghost small" data-action="downloadBank" data-id="' + esc(b.id) + '">Download</button>' +
        (S.banks.length > 1 ? '<button class="btn danger small" data-action="deleteBank" data-id="' + esc(b.id) + '">Delete</button>' : '') + '</div></div></div>';
    });
    html += '<div class="row"><button class="btn ghost" data-action="newBank" data-kind="default">New bank from the default set</button>' +
      '<label class="btn ghost" style="cursor:pointer">Load a bank file<input type="file" accept=".json,.txt" data-onchange="bankFile" hidden></label></div></details>';

    html += builderHTML(codes);

    html += '<div class="row end"><button class="btn step" data-action="go" data-step="students"' + (S.students.length ? '' : ' disabled') + '>Next: tick traits for each student</button></div>';
    return html;
  }

  // Bank editor (flexible categories) -------------------------------------------
  function viewBankEditor() {
    var b = bankById(UI.editBank);
    var html = msgHTML() + '<div class="row spread" style="margin-bottom:10px"><button class="btn ghost" data-action="closeBank">Back to class setup</button>' +
      '<div class="row"><button class="btn ghost" data-action="downloadBank" data-id="' + esc(b.id) + '">Download this bank</button></div></div>' +
      '<h2 style="color:var(--s1)">Edit categories and wording</h2>' +
      '<p class="muted">Each category is a group of choices you tick for a student, such as "Effort" or "Next steps". Add your own, rename them, reorder them, or delete the ones you do not need. This only changes the bank, never your students.</p>';
    html += '<div class="card"><div class="grid2"><div><label class="f" for="b-name">Bank name</label><input id="b-name" type="text" data-bind="meta.subject_label" value="' + esc(b.meta.subject_label) + '"></div>' +
      '<div><label class="f" for="b-skills">Skills phrase (fills in <code>[SUBJECT_SKILLS]</code>)</label><input id="b-skills" type="text" data-bind="meta.skills_phrase" value="' + esc(b.meta.skills_phrase) + '"></div>' +
      '<div><label class="f" for="b-max">Character limit for a comment</label><input id="b-max" type="number" min="100" step="10" data-bind="meta.max_chars" data-type="number" value="' + esc(b.meta.max_chars) + '"></div>' +
      '<div><label class="f" for="b-codes">Class names that use this bank automatically</label><input id="b-codes" type="text" data-bind="class_codes" data-type="codes" value="' + esc(b.class_codes.join(', ')) + '" placeholder="e.g. ECON, BUS"></div></div></div>';
    html += '<div class="card" id="bankcheck"></div>';
    b.categories.forEach(function (c, i) { html += catEditorHTML(b, c, i); });
    html += '<div class="row" style="margin-bottom:14px"><button class="btn step" style="--step:var(--s1)" data-action="addCat">Add a category</button></div>' + pairsEditorHTML(b) +
      '<p class="small muted">Placeholders you can use in wording: <code>[NAME]</code> <code>[THEY]</code> <code>[THEY_CAP]</code> <code>[THEIR]</code> <code>[THEIR_CAP]</code> <code>[THEM]</code> <code>[SUBJECT_SKILLS]</code>. Use the <code>_CAP</code> forms at the start of a sentence.</p>';
    return html;
  }

  // Wording for two categories at once, e.g. one sentence for each Understanding + Effort pairing.
  function pairsEditorHTML(b) {
    var h = '';
    (b.pairs || []).forEach(function (pr, pi) {
      var A = b.categories.filter(function (c) { return c.id === pr.cats[0]; })[0];
      var B = b.categories.filter(function (c) { return c.id === pr.cats[1]; })[0];
      if (!A || !B) return;
      h += '<div class="cat"><div class="row spread"><strong>Combined wording: ' + esc(A.label) + ' + ' + esc(B.label) + '</strong>' +
        '<button class="btn danger small" data-action="delPair" data-i="' + pi + '">Remove combined wording</button></div>' +
        '<p class="small muted">When one choice is ticked in each of these two categories, the sentence below is used instead of their separate wording. Leave a box empty to use the separate wording for that pairing.</p>';
      A.options.forEach(function (a) {
        B.options.forEach(function (o) {
          var key = a.id + '+' + o.id;
          h += '<div class="optrow"><div>' + esc(a.label) + ' + ' + esc(o.label) + '</div>' +
            '<textarea aria-label="Wording for ' + esc(a.label + ' and ' + o.label) + '" data-bind="pairs.' + pi + '.texts.' + esc(key) + '">' + esc(pr.texts[key] || '') + '</textarea><span></span></div>';
        });
      });
      h += '</div>';
    });
    var ones = b.categories.filter(function (c) { return c.select === 'one'; });
    if (ones.length >= 2) {
      var opts = function (sel) { return ones.map(function (c, i) { return '<option value="' + esc(c.id) + '"' + (i === sel ? ' selected' : '') + '>' + esc(c.label) + '</option>'; }).join(''); };
      h += '<div class="cat"><strong>Write wording for a pairing</strong><p class="small muted">Useful when two things read better as one sentence, for example a different sentence for each pairing of understanding and effort. Only categories where you tick one choice can be paired.</p>' +
        '<div class="row"><select id="pairA" class="inline" aria-label="First category">' + opts(0) + '</select><span>with</span><select id="pairB" class="inline" aria-label="Second category">' + opts(1) + '</select>' +
        '<button class="btn ghost small" data-action="addPair">Add</button></div></div>';
    }
    return h;
  }

  function dropBucket(d) { return d === null || d === undefined ? '' : (d >= 7 ? '9' : d >= 4 ? '6' : '3'); }
  function catEditorHTML(b, c, i) {
    var p = 'categories.' + i + '.';
    var h = '<div class="cat"><div class="row spread"><strong>' + (i + 1) + '. ' + esc(c.label) + '</strong><div class="row">' +
      '<button class="btn ghost small" data-action="moveCat" data-i="' + i + '" data-d="-1"' + (i === 0 ? ' disabled' : '') + ' aria-label="Move up">Up</button>' +
      '<button class="btn ghost small" data-action="moveCat" data-i="' + i + '" data-d="1"' + (i === b.categories.length - 1 ? ' disabled' : '') + ' aria-label="Move down">Down</button>' +
      '<button class="btn danger small" data-action="delCat" data-i="' + i + '">Delete category</button></div></div>';
    h += '<div class="grid2"><div><label class="f">Category name</label><input type="text" data-bind="' + p + 'label" value="' + esc(c.label) + '"></div>' +
      '<div><label class="f">How many can you tick?</label><select data-bind="' + p + 'select" data-rerender="1"><option value="one"' + (c.select === 'one' ? ' selected' : '') + '>Just one</option><option value="many"' + (c.select === 'many' ? ' selected' : '') + '>Several</option></select></div>';
    if (c.select === 'many') h += '<div><label class="f">Most you can tick</label><input type="number" min="1" max="10" data-type="number" data-bind="' + p + 'max" value="' + esc(c.max) + '"></div>';
    h += '<div><label class="f">When several are ticked</label><select data-bind="' + p + 'mode" data-rerender="1">' +
      '<option value="sentences"' + (c.mode === 'sentences' ? ' selected' : '') + '>Each choice is its own sentence</option>' +
      '<option value="list"' + (c.mode === 'list' ? ' selected' : '') + '>Join them in one sentence, as a list</option>' +
      '<option value="first"' + (c.mode === 'first' ? ' selected' : '') + '>Use only the first one in the list</option></select></div>';
    if (c.mode === 'list') h += '<div><label class="f">Sentence starts with</label><input type="text" data-bind="' + p + 'lead" value="' + esc(c.lead) + '" placeholder="[NAME] would benefit from"></div>' +
      '<div><label class="f">Sentence ends with (before the full stop)</label><input type="text" data-bind="' + p + 'tail" value="' + esc(c.tail) + '" placeholder="optional"></div>';
    h += '<div><label class="f">If the comment is too long</label><select data-bind="' + p + 'drop" data-type="drop">' +
      [['', 'Never remove this'], ['9', 'Remove this first'], ['6', 'Remove this next'], ['3', 'Remove this last']].map(function (o) {
        return '<option value="' + o[0] + '"' + (dropBucket(c.drop) === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select></div></div>';
    h += '<div class="label" style="margin-top:10px">Choices and wording</div>';
    c.options.forEach(function (o, j) {
      var q = p + 'options.' + j + '.';
      h += '<div class="optrow"><input type="text" aria-label="Button label" data-bind="' + q + 'label" value="' + esc(o.label) + '">' +
        '<textarea aria-label="Wording" data-bind="' + q + 'text">' + esc(o.text) + '</textarea>' +
        '<button class="btn danger small" data-action="delOpt" data-i="' + i + '" data-j="' + j + '" aria-label="Delete choice">Delete</button></div>';
    });
    h += '<button class="btn ghost small" data-action="addOpt" data-i="' + i + '">Add a choice</button></div>';
    return h;
  }

  function renderBankCheck() {
    var el = $('#bankcheck'); if (!el || !UI.editBank) return;
    var b = bankById(UI.editBank); if (!b) return;
    var v = E.validateBank(b), pk = {};
    var demo = { first: 'Alex', gender: 'N', picks: samplePicks(b, 0) };
    var h = '<h3>Check</h3>';
    if (!v.errors.length && !v.warnings.length) h += '<div class="notice ok">No problems found.</div>';
    v.errors.forEach(function (m) { h += '<div class="notice bad">Fix: ' + esc(m) + '</div>'; });
    v.warnings.forEach(function (m) { h += '<div class="notice warn">Check: ' + esc(m) + '</div>'; });
    if (!v.errors.length) {
      var longest = E.longestPossible(b), typical = E.typicalLength(b), r = E.generate(demo, b), lim = b.meta.max_chars;
      h += '<p class="small">A typical comment (one choice in every category, two in one) comes to about <b>' + typical + '</b> characters at most. ' +
        (typical > lim ? '<b style="color:var(--bad)">That is over the ' + lim + ' limit</b>, so shorten some wording or untick categories you do not need.' : 'That is within the ' + lim + ' limit.') +
        ' With everything ticked it could reach about ' + longest + ', and "Shorten to fit" handles that.</p>' +
        '<div class="label">Sample comment</div><div class="notice" style="background:var(--surface-2)">' + esc(r.comment || 'Add some wording to see a sample.') + '</div>';
    }
    el.innerHTML = h;
  }

  // Step 2: students -----------------------------------------------------------
  function visibleStudents() {
    return sortedStudents(S.students).filter(function (s) {
      if (UI.classFilter !== 'all' && s.cls !== UI.classFilter) return false;
      if (UI.listFilter === 'todo') return !hasComment(s);
      if (UI.listFilter === 'done') return hasComment(s);
      if (UI.listFilter === 'flag') return s.review;
      return true;
    });
  }

  function viewStudents() {
    var html = msgHTML() + stepHead('2', 'Students', 'Pick a student, then tick what is true. The comment builds as you go.');
    if (!S.students.length) {
      return html + '<div class="notice warn">No students yet. <button class="btn small step" data-action="go" data-step="class">Add your class first</button></div>';
    }
    var codes = classCodes(), pill = function (grp, val, label, cur) {
      return '<button type="button" data-action="setFilter" data-grp="' + grp + '" data-val="' + val + '" aria-pressed="' + (cur === val) + '">' + esc(label) + '</button>';
    };
    var f = '<div class="filters">' + (codes.length > 1 ? pill('classFilter', 'all', 'All classes', UI.classFilter) + codes.map(function (c) { return pill('classFilter', c, c, UI.classFilter); }).join('') : '') + '</div>' +
      '<div class="filters">' + pill('listFilter', 'all', 'All', UI.listFilter) + pill('listFilter', 'todo', 'To do', UI.listFilter) + pill('listFilter', 'done', 'Done', UI.listFilter) + pill('listFilter', 'flag', 'Flagged', UI.listFilter) + '</div>';
    html += '<div class="split"><div>' + f + '<div class="list" id="list" role="list"></div></div><div id="detail"></div></div>' +
      '<div class="row spread" style="margin-top:16px"><button class="btn ghost" data-action="go" data-step="class">Back</button><button class="btn step" data-action="go" data-step="comments">Next: review all comments</button></div>';
    return html;
  }

  function renderList() {
    var el = $('#list'); if (!el) return;
    var keep = el.scrollTop, last = '', h = '';
    var vis = visibleStudents();
    if (!vis.length) h = '<div class="item muted">No students match this filter.</div>';
    vis.forEach(function (s) {
      var g = s.cls + (s.block ? ' · ' + s.block : '');
      if (g !== last) { h += '<div class="group">' + esc(g) + '</div>'; last = g; }
      var done = hasComment(s);
      h += '<button type="button" class="item" data-action="selectStudent" data-id="' + esc(s.id) + '"' + (s.id === S.selected ? ' aria-current="true"' : '') + '>' +
        esc(s.first + ' ' + s.last) + '<span class="st' + (done ? ' done' : '') + '">' + (s.review ? 'Flagged ' : '') + (done ? 'Done' : 'To do') + '</span></button>';
    });
    el.innerHTML = h; el.scrollTop = keep;
  }

  function ownFormHTML(c, bank) {
    var d = UI.ownDraft || { label: '', text: '' };
    var hint = c.mode === 'list' ? 'A phrase that carries on from "' + (c.lead || '...') + '", for example: reading more widely. No full stop.'
      : 'A full sentence that starts with [NAME] or [THEIR_CAP] and ends with a full stop. Placeholders: [NAME] [THEY] [THEIR] [THEM] (and the _CAP forms at the start of a sentence).';
    var users = Object.keys(S.classes).filter(function (k) { return S.classes[k].bankId === bank.id && S.students.some(function (s) { return s.cls === k; }); });
    return '<div class="ownform"><label class="f" for="own-label" style="margin-top:0">Button label (a few words)</label>' +
      '<input id="own-label" type="text" maxlength="40" value="' + esc(d.label) + '">' +
      '<label class="f" for="own-text">Wording</label><textarea id="own-text">' + esc(d.text) + '</textarea>' +
      '<p class="small muted" style="margin:4px 0">' + esc(hint) + '</p>' +
      '<p class="small muted" style="margin:4px 0">It is added to "' + esc(bank.meta.subject_label) + '", so it is there for every student in ' + esc(users.join(', ') || 'this class') + '.</p>' +
      (UI.ownErr ? '<div class="notice bad" style="margin:6px 0">' + esc(UI.ownErr) + '</div>' : '') +
      '<div class="row"><button type="button" class="btn step small" data-action="saveOwn">Add and tick it</button><button type="button" class="btn ghost small" data-action="cancelOwn">Cancel</button></div></div>';
  }

  function renderDetail() {
    var el = $('#detail'); if (!el) return;
    var st = studentById(S.selected);
    if (!st) { el.innerHTML = '<div class="card muted">Choose a student from the list.</div>'; return; }
    var bank = classBank(st.cls), gen = genFor(st);
    var vis = visibleStudents(), idx = vis.indexOf(st), nxt = vis[idx + 1];
    var gb = function (g, l) { return '<button type="button" class="chip" data-action="setGender" data-g="' + g + '" aria-pressed="' + (st.gender === g) + '">' + l + '</button>'; };
    var h = '<div class="card dhead"><div class="row spread"><div><h3 style="margin:0">' + esc(st.first + ' ' + st.last) + '</h3><span class="muted small">' + esc(st.cls + (st.block ? ' · block ' + st.block : '') + ' · ' + bank.meta.subject_label) + '</span></div>' +
      '<div class="row"><span class="small muted">Pronouns</span>' + gb('M', 'he/him') + gb('F', 'she/her') + gb('N', 'they/them') +
      '<button type="button" class="chip" data-action="flag" data-id="' + esc(st.id) + '" aria-pressed="' + !!st.review + '">Flag to review</button></div></div></div>';
    h += '<div class="dcols"><div><div class="card chipcard"><div class="chipgrid">';
    bank.categories.forEach(function (c) {
      var picks = st.picks[c.id] || [];
      h += '<div class="catblock' + (UI.addOwn === c.id ? ' wide' : '') + '"><div class="cat-head"><strong>' + esc(c.label) + '</strong><span class="small muted">' + (c.select === 'one' ? 'choose one' : 'up to ' + c.max) + '</span></div><div class="chips">' +
        c.options.map(function (o) {
          return '<button type="button" class="chip" data-action="pick" data-cat="' + esc(c.id) + '" data-opt="' + esc(o.id) + '" aria-pressed="' + (picks.indexOf(o.id) >= 0) + '">' + esc(o.label) + '</button>';
        }).join('') + (UI.addOwn === c.id ? '' : '<button type="button" class="chip add" data-action="openOwn" data-ocat="' + esc(c.id) + '" title="Write your own choice for ' + esc(c.label) + '">+ Your own</button>') + '</div>' +
        (UI.addOwn === c.id ? ownFormHTML(c, bank) : '') + '</div>';
    });
    h += '</div></div></div>';
    var stale = st.useEdited && st.editedFrom != null && st.editedFrom !== gen.comment;
    h += '<div class="preview"><div class="row spread"><strong>Comment for ' + esc(st.first) + '</strong><div class="row">' +
      (gen.comment.length > bank.meta.max_chars ? '<button class="btn small step" data-action="shorten" data-id="' + esc(st.id) + '">Shorten to fit</button>' : '') +
      (st.useEdited ? '<button class="btn ghost small" data-action="regen" data-id="' + esc(st.id) + '">Use generated comment</button>' : '') +
      '<button class="btn ghost small" data-action="copyOne" data-id="' + esc(st.id) + '">Copy</button></div></div>';
    if (stale) h += '<div class="notice warn" style="margin-top:8px">You edited this comment, and the ticks have changed since. <button class="btn small step" data-action="regen" data-id="' + esc(st.id) + '">Use the new generated comment</button> <button class="btn ghost small" data-action="keepEdit" data-id="' + esc(st.id) + '">Keep my edit</button></div>';
    var pre = preambleFor(st);
    if (pre) h += '<div class="small muted" style="margin-top:6px"><b>Preamble</b> (goes before this comment when you copy): ' + esc(pre) + '</div>';
    h += '<textarea data-ta="' + esc(st.id) + '" aria-label="Comment for ' + esc(st.first) + '" placeholder="Tick something above and the comment appears here. You can also type your own.">' + esc(textFor(st)) + '</textarea>' +
      '<div id="cnt-' + esc(st.id) + '">' + countHTML(textFor(st), pre, bank) + '</div>' +
      '<div class="row spread" style="margin-top:8px"><span class="small muted">Typing here keeps your edit. Changing ticks afterwards asks before replacing it.</span>' +
      (nxt ? '<button class="btn step small" data-action="selectStudent" data-id="' + esc(nxt.id) + '">Next student</button>' : '') + '</div></div></div>';
    el.innerHTML = h;
  }

  // Step 3: comments -------------------------------------------------------------
  function viewComments() {
    var html = msgHTML() + stepHead('3', 'Comments', 'Read through, tweak the wording, then copy or download.');
    if (!S.students.length) return html + '<div class="notice warn">No students yet. <button class="btn small step" data-action="go" data-step="class">Add your class first</button></div>';
    var list = sortedStudents(S.students).filter(function (s) {
      if (UI.classFilter !== 'all' && s.cls !== UI.classFilter) return false;
      if (UI.commentFilter === 'todo') return !hasComment(s);
      if (UI.commentFilter === 'flag') return s.review;
      if (UI.commentFilter === 'over') return textFor(s).length > bankFor(s.cls).meta.max_chars;
      return true;
    });
    var done = S.students.filter(hasComment).length;
    var codes = classCodes();
    var pill = function (grp, val, label, cur) { return '<button type="button" data-action="setFilter" data-grp="' + grp + '" data-val="' + val + '" aria-pressed="' + (cur === val) + '">' + esc(label) + '</button>'; };
    html += '<div class="row spread"><p style="margin:0"><b>' + done + '</b> of ' + S.students.length + ' students have a comment.</p><div class="row">' +
      '<button class="btn step" data-action="copyAll">Copy all</button><button class="btn ghost" data-action="downloadCsv">Download CSV</button></div></div>' +
      '<div class="filters" style="margin-top:10px">' + (codes.length > 1 ? pill('classFilter', 'all', 'All classes', UI.classFilter) + codes.map(function (c) { return pill('classFilter', c, c, UI.classFilter); }).join('') + '<span style="width:12px"></span>' : '') +
      pill('commentFilter', 'all', 'All', UI.commentFilter) + pill('commentFilter', 'todo', 'No comment yet', UI.commentFilter) + pill('commentFilter', 'flag', 'Flagged', UI.commentFilter) + pill('commentFilter', 'over', 'Over the limit', UI.commentFilter) + '</div>';
    if (!list.length) html += '<div class="notice">No students match this filter.</div>';
    var lastCls = null;
    list.forEach(function (st) {
      if (st.cls !== lastCls) {
        lastCls = st.cls;
        html += '<div class="card prebox"><label class="f" for="cpre-' + esc(st.cls) + '" style="margin-top:0">Preamble for ' + esc(st.cls) + '</label>' +
          '<textarea id="cpre-' + esc(st.cls) + '" data-bindcls="' + esc(st.cls) + '" style="min-height:60px" placeholder="Goes before every comment in this class when you copy or download.">' + esc(ensureClass(st.cls).preamble) + '</textarea></div>';
      }
      var bank = bankFor(st.cls), pre = preambleFor(st), has = hasComment(st);
      html += '<div class="ccard' + (st.review ? ' flag' : '') + (has ? '' : ' empty') + '"><div class="row spread"><strong>' + esc(st.first + ' ' + st.last) + '</strong>' +
        '<span class="muted small">' + esc(st.cls + (st.block ? ' · ' + st.block : '')) + '</span></div>' +
        '<textarea data-ta="' + esc(st.id) + '" aria-label="Comment for ' + esc(st.first + ' ' + st.last) + '" placeholder="No comment yet. Go to step 2 to tick traits, or type one here.">' + esc(textFor(st)) + '</textarea>' +
        '<div id="cnt-' + esc(st.id) + '">' + countHTML(textFor(st), pre, bank) + '</div>' +
        '<div class="row" style="margin-top:8px"><button class="btn ghost small" data-action="copyOne" data-id="' + esc(st.id) + '">Copy</button>' +
        '<button class="btn ghost small" data-action="editTraits" data-id="' + esc(st.id) + '">Edit ticks</button>' +
        '<button class="chip" style="padding:3px 10px" data-action="flag" data-id="' + esc(st.id) + '" aria-pressed="' + !!st.review + '">Flag to review</button></div></div>';
    });
    html += '<div class="row spread" style="margin-top:16px"><button class="btn ghost" data-action="go" data-step="students">Back</button></div>';
    return html;
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  function render() {
    if (!S.step) S.step = S.students.length ? 'students' : 'welcome';
    document.body.dataset.step = S.step;
    renderNav(); renderStatus();
    var app = $('#app'), html;
    if (S.step === 'class') html = viewClass();
    else if (S.step === 'students') html = viewStudents();
    else if (S.step === 'comments') html = viewComments();
    else html = msgHTML() + viewWelcome();
    app.innerHTML = html;
    if (S.step === 'students') {
      if (S.students.length && !studentById(S.selected)) S.selected = (visibleStudents()[0] || sortedStudents(S.students)[0] || {}).id || null;
      renderList(); renderDetail();
    }
    if (S.step === 'class' && UI.editBank) renderBankCheck();
  }
  function go(step) { S.step = step; UI.editBank = null; save(true); render(); window.scrollTo(0, 0); }

  // ── Actions ────────────────────────────────────────────────────────────────
  function addStudentsFrom(text, defcls, defblock) {
    var r = E.parseStudents(text, defcls, defblock);
    if (!r.students.length) { UI.msg = { t: 'warn', m: 'I could not find any names in that. Paste one name per line, for example "Sarah Smith".' }; return; }
    var hadSample = S.students.some(function (s) { return s.sample; });
    if (hadSample) S.students = S.students.filter(function (s) { return !s.sample; });
    var added = 0, kept = 0;
    r.students.forEach(function (n) {
      var ex = studentById(n.id);
      if (ex) { ex.gender = n.gender; kept++; }
      else { n.picks = {}; n.edited = null; n.editedFrom = null; n.useEdited = false; n.review = false; S.students.push(n); added++; }
      ensureClass(n.cls);
    });
    UI.msg = { t: 'ok', m: 'Added ' + plural(added, 'student', 'students') + (kept ? ' (' + kept + ' already in the list, ticks kept)' : '') + (hadSample ? '. The made-up students were removed.' : '.') };
  }

  function importBanks(text, assign) {
    var parsed, t = String(text || '').replace(/```[a-zA-Z]*/g, '').trim();
    var a = t.search(/[\[{]/), z = Math.max(t.lastIndexOf(']'), t.lastIndexOf('}'));
    if (a >= 0 && z > a) t = t.slice(a, z + 1);
    try { parsed = JSON.parse(t); } catch (e) { UI.msg = { t: 'bad', m: 'That does not look like the chatbot\'s reply. Copy its whole reply: the part that matters starts with [ or {.' }; return; }
    var arr = Array.isArray(parsed) ? parsed : [parsed], names = [], converted = 0, skipped = 0;
    arr.forEach(function (entry) {
      var src = entry;
      if (E.isV2(entry)) { src = E.convertV2(entry); converted++; }
      else if (!entry || !Array.isArray(entry.categories)) { skipped++; return; }
      var n = E.normaliseBank(src); n.id = uid('b_');
      S.banks.push(n); names.push(n.meta.subject_label);
      n.class_codes.map(up).concat(assign || []).forEach(function (code) { if (S.classes[code]) S.classes[code].bankId = n.id; });
    });
    if (!names.length) { UI.msg = { t: 'bad', m: 'I could not find any banks in that file.' }; return; }
    UI.msg = { t: converted ? 'warn' : 'ok', m: 'Added: ' + names.join(', ') + '.' + (converted ? ' ' + plural(converted, 'bank was', 'banks were') + ' converted from the old format. The old quality-specific opening sentences are not carried over; open Edit to check the result.' : '') + (skipped ? ' ' + skipped + ' entries were skipped.' : '') };
  }

  // ── Bank builder: choose categories and comment types, then an AI chatbot writes the wording ──
  function builderFrom(bank) {
    return { subject: '', target: 500, cats: (bank ? bank.categories : []).filter(function (c) { return !c.custom; }).map(function (c) {
      return { id: c.id, label: c.label, select: c.select, max: c.max, mode: c.mode, drop: c.drop, lead: c.lead || '', tail: c.tail || '', on: true, custom: false,
        types: c.options.map(function (o) { return { id: o.id, label: o.label, on: true, custom: false }; }) };
    }) };
  }
  function builder() { if (!S.builder || !S.builder.cats) S.builder = builderFrom(defaultBank()); return S.builder; }
  function freshId(label, taken) { var id = E.slug(label), base = id, n = 2; while (taken.indexOf(id) >= 0) id = base + '_' + n++; return id; }
  function builderCats() {
    return builder().cats.filter(function (c) { return c.on && c.types.some(function (t) { return t.on; }); });
  }
  function builderSkeleton() {
    var B = builder(), target = Number(B.target) > 0 ? Math.round(Number(B.target)) : 500;
    var cats = builderCats().map(function (c) {
      var types = c.types.filter(function (t) { return t.on; });
      var o = { id: c.id, label: c.label, select: c.select };
      if (c.select === 'many') o.max = Math.min(c.max || 3, types.length);
      o.mode = c.mode; o.drop = c.drop;
      if (c.mode === 'list') { o.lead = c.lead || '[NAME] would benefit from'; if (c.tail) o.tail = c.tail; }
      if (c.mode === 'first' && c.select === 'many') o.combos = {};
      o.options = types.map(function (t) { return { id: t.id, label: t.label, text: '' }; });
      return o;
    });
    var bank = { class_codes: [], meta: { version: '3', subject_label: B.subject || '', skills_phrase: '', max_chars: target }, categories: cats };
    var ids = cats.map(function (c) { return c.id; });
    if (ids.indexOf('understanding') >= 0 && ids.indexOf('effort') >= 0) bank.pairs = [{ cats: ['understanding', 'effort'], texts: {} }];
    return bank;
  }
  function builderPrompt() {
    var B = builder(), sk = builderSkeleton(), target = sk.meta.max_chars;
    var firstMany = sk.categories.filter(function (c) { return c.combos; }).map(function (c) { return '"' + c.label + '"'; });
    return 'I am a teacher writing end-of-term report comments. Please write the wording for my comment bank.\n\n' +
      (B.subject ? 'Subject: ' + B.subject + '.' : 'First ask me which subject this is for.') +
      ' Also ask me for the skills students develop in it (4 to 8 words, used for [SUBJECT_SKILLS]), and offer to match my style if I paste two or three of my own past report comments.\n\n' +
      'Fill in the JSON below. Write the "text" for every option, and fill in "subject_label" and "skills_phrase". ' +
      'Keep every category, option, id, label and setting exactly as given: do not add, remove, rename or reorder anything. You may reword "lead" and "tail" to suit the style.\n\n' +
      'How the text is used:\n' +
      '- mode "sentences": each ticked option is its own full sentence.\n' +
      '- mode "list": options are short phrases joined into one sentence after "lead" (and before "tail"), for example "[NAME] would benefit from reading widely and preparing before each class." List phrases have no full stop.\n' +
      '- mode "first": only one option is used, so each is a full sentence.\n' +
      (firstMany.length ? '- For ' + firstMany.join(', ') + ', also fill "combos": one sentence for each pair of options ticked together, keyed by the two ids in alphabetical order joined with + (for example "group+quiet").\n' : '') +
      (sk.pairs ? '- Fill "pairs": one sentence for every combination of an Understanding option and an Effort option, keyed "understandingId+effortId" (for example "strong+consistent"). It is used instead of the two separate sentences.\n' : '') +
      '\nLength: a typical comment has one option ticked in every category and two options ticked in one category. That typical comment must be no longer than ' + target +
      ' characters, including the student\'s name. Aim for about ' + Math.round(target * 0.9) + ', and check the longest options against this before you finish.\n\n' +
      'Placeholders: [NAME] [THEY] [THEY_CAP] [THEIR] [THEIR_CAP] [THEM] [SUBJECT_SKILLS]. Students may be he, she or they, so never write he, she, his or her. ' +
      'Every sentence starts with [NAME] or a _CAP placeholder (never [THEIR], [THEY] or [THEM]) and ends with a full stop.\n\n' +
      'Style: warm and strengths-based; frame weaknesses as next steps, never "is distracted" or "needs to try harder". Across a whole comment the name should appear 2 or 3 times, and consecutive sentences should not both start with the name. No em dashes: use commas, semicolons or new sentences.\n\n' +
      'Output only the completed JSON in one code block.\n\n' + JSON.stringify(sk, null, 2);
  }
  function builderHTML(codes) {
    var B = builder(), h = '';
    h += '<details class="card" id="builder"' + (UI.builderOpen ? ' open' : '') + '><summary>Make a comment bank with an AI chatbot</summary>' +
      '<p class="muted">Choose the categories, and the types of comment in each. The chatbot writes wording for exactly these, and when you paste its reply back, the buttons in step 2 come from what it wrote.</p><ol class="steps">';
    h += '<li><div class="grid2"><div><label class="f" for="b-subject">Subject <span class="small muted">(optional)</span></label><input id="b-subject" type="text" data-onchange="bSet" data-k="subject" value="' + esc(B.subject) + '" placeholder="e.g. IB Economics"></div>' +
      '<div><label class="f" for="b-target">Longest a typical comment should be (characters)</label><input id="b-target" type="number" min="150" step="10" data-onchange="bSet" data-k="target" value="' + esc(B.target) + '"></div></div>' +
      '<p class="small muted" style="margin:4px 0 0">A typical comment has one choice ticked in every category, and two in one category.</p></li>';
    h += '<li><b>Choose the categories and comment types.</b> <span class="small muted">Untick what you do not want; add your own types or categories.</span><div class="bcats">';
    B.cats.forEach(function (c, i) {
      h += '<div class="bcat' + (c.on ? '' : ' off') + '"><div class="row spread"><label class="check"><input type="checkbox" data-onchange="bToggleCat" data-i="' + i + '"' + (c.on ? ' checked' : '') + '> <strong>' + esc(c.label) + '</strong>' +
        ' <span class="small muted">' + (c.select === 'one' ? 'tick one' : 'tick up to ' + (c.max || 3)) + '</span></label>' +
        (c.custom ? '<button type="button" class="btn danger small" data-action="bDelCat" data-i="' + i + '">Remove</button>' : '') + '</div><div class="btypes">';
      c.types.forEach(function (t, j) {
        h += '<label class="btype"><input type="checkbox" data-onchange="bToggleType" data-i="' + i + '" data-j="' + j + '"' + (t.on ? ' checked' : '') + (c.on ? '' : ' disabled') + '> ' + esc(t.label) +
          (t.custom ? ' <button type="button" class="linkish" data-action="bDelType" data-i="' + i + '" data-j="' + j + '" aria-label="Remove ' + esc(t.label) + '">remove</button>' : '') + '</label>';
      });
      h += '</div><div class="row" style="margin-top:4px"><input type="text" class="inline" style="width:240px" id="bnew-' + i + '" placeholder="Add a type, e.g. Leadership" aria-label="New comment type for ' + esc(c.label) + '"' + (c.on ? '' : ' disabled') + '>' +
        '<button type="button" class="btn ghost small" data-action="bAddType" data-i="' + i + '"' + (c.on ? '' : ' disabled') + '>Add</button></div></div>';
    });
    h += '<div class="bcat"><strong>Your own category</strong><div class="row" style="margin-top:6px">' +
      '<input type="text" class="inline" style="width:200px" id="bnewcat" placeholder="e.g. Homework" aria-label="Category name">' +
      '<select id="bnewsel" class="inline" style="width:auto" aria-label="How many can be ticked"><option value="one">Tick one</option><option value="many">Tick several</option></select>' +
      '<input type="text" class="inline" style="width:300px" id="bnewtypes" placeholder="Types, separated by commas: Always done, Usually done" aria-label="Comment types">' +
      '<button type="button" class="btn ghost small" data-action="bAddCat">Add category</button></div></div>';
    h += '</div><div class="row" style="margin-top:6px"><button type="button" class="btn ghost small" data-action="bReset">Reset to the default set</button></div></li>';
    h += '<li><b>Copy the prompt and paste it into an AI chatbot</b> (Claude, ChatGPT, Gemini or another), then answer its questions.' +
      '<div class="row" style="margin-top:6px"><button type="button" class="btn step small" style="--step:var(--s1)" data-action="copyPrompt">Copy the prompt</button>' +
      '<span class="small muted" id="b-summary">' + builderSummary() + '</span></div>' +
      '<details style="margin-top:6px"><summary class="small">See the prompt</summary><pre id="promptText" class="prompt">' + esc(builderPrompt()) + '</pre></details></li>';
    h += '<li><b>Copy the chatbot\'s whole reply and paste it here.</b> <span class="small muted">It is a block of code (JSON) that starts with { or [. A little extra text around it is fine.</span>' +
      '<textarea id="bankpaste" style="min-height:80px;margin-top:6px" aria-label="The chatbot\'s reply"></textarea>' +
      (codes.length ? '<div class="row small" style="margin-top:6px"><span>Use it for:</span>' + codes.map(function (c) {
        return '<label class="check"><input type="checkbox" name="assign" value="' + esc(c) + '" checked> ' + esc(c) + '</label>';
      }).join('') + '</div>' : '') +
      '<button class="btn step small" style="--step:var(--s1);margin-top:6px" data-action="addBankPaste">Add this bank</button></li></ol></details>';
    return h;
  }
  function builderSummary() {
    var cats = builderCats(), n = cats.reduce(function (a, c) { return a + c.types.filter(function (t) { return t.on; }).length; }, 0);
    return plural(cats.length, 'category', 'categories') + ', ' + plural(n, 'comment type', 'comment types');
  }
  function refreshPrompt() {
    var p = $('#promptText'); if (p) p.textContent = builderPrompt();
    var m = $('#b-summary'); if (m) m.textContent = builderSummary();
  }

  function togglePick(st, catId, optId) {
    var bank = bankFor(st.cls), cat = bank.categories.filter(function (c) { return c.id === catId; })[0]; if (!cat) return;
    var arr = (st.picks[catId] || []).slice(), at = arr.indexOf(optId);
    if (at >= 0) arr.splice(at, 1);
    else if (cat.select === 'one') arr = [optId];
    else { arr.push(optId); while (arr.length > cat.max) arr.shift(); }
    st.picks[catId] = arr;
  }

  function newCategory() {
    return { id: uid('c_'), label: 'New category', select: 'many', max: 2, mode: 'sentences', lead: '', tail: '', drop: null, combos: {},
      options: [{ id: uid('o_'), label: 'First choice', text: '[NAME] ...' }] };
  }

  var actions = {
    go: function (t) { go(t.dataset.step); },
    startSample: function () {
      S.students = S.students.filter(function (s) { return !s.sample; });
      var bank = S.banks[0], names = [['Alex', 'Rivera', 'N'], ['Maya', 'Chen', 'F'], ['Noah', 'Patel', 'M'], ['Priya', 'Nair', 'F'], ['Tomas', 'Silva', 'M'], ['Jordan', 'Lee', 'N']];
      ensureClass('SAMPLE');
      names.forEach(function (n, i) {
        S.students.push({ id: E.studentId(n[0], n[1], 'SAMPLE', 'A'), first: n[0], last: n[1], cls: 'SAMPLE', block: 'A', gender: n[2],
          picks: i < 4 ? samplePicks(bankFor('SAMPLE'), i) : {}, edited: null, editedFrom: null, useEdited: false, review: false, sample: true });
      });
      UI.classFilter = 'all'; UI.listFilter = 'all';
      S.selected = E.studentId('Alex', 'Rivera', 'SAMPLE', 'A'); go('students');
    },
    saveNow: function () {
      save(true);
      var b = $('#nav [data-action=saveNow]'); flash(b, 'Saved');
    },
    fillRandom: function () {
      S.students = S.students.filter(function (s) { return !s.sample; });
      var F = ['Amelia', 'Hana', 'Linh', 'Priya', 'Sofia', 'Chloe', 'Mei', 'Aisha', 'Zara', 'Isla', 'Yuna', 'Mia', 'Ananya', 'Grace', 'Leila', 'Thao', 'Ruby', 'Ines', 'Freya', 'Nadia'];
      var M = ['Liam', 'Minh', 'Arjun', 'Lucas', 'Kenji', 'Omar', 'Ethan', 'Mateo', 'Noah', 'Ravi', 'Jun', 'Felix', 'Daniel', 'Khoa', 'Hugo', 'Samuel', 'Theo', 'Ali', 'Oscar', 'Leo'];
      var N = ['Alex', 'Jordan', 'Sky', 'Riley', 'Quinn', 'Sam', 'Rowan', 'Kai'];
      var L = ['Nguyen', 'Tran', 'Smith', 'Patel', 'Kim', 'Garcia', 'Chen', 'Muller', 'Okafor', 'Rossi', 'Tanaka', 'Silva', 'Haddad', 'Novak', 'Le', 'Brown', 'Singh', 'Park', 'Dubois', 'Jensen', 'Wong', 'Ahmed', 'Costa', 'Lee', 'Walker', 'Ito', 'Pham', 'Kowalski', 'Moreau', 'Hassan'];
      var pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
      var classes = [['ENG', 'A'], ['ENG', 'B'], ['MATH', 'C'], ['MATH', 'D'], ['SCI', 'E'], ['SCI', 'F']], added = 0;
      classes.forEach(function (cb) {
        var seen = {};
        while (Object.keys(seen).length < 10) {
          var r = Math.random(), g = r < 0.45 ? 'F' : r < 0.9 ? 'M' : 'N';
          var first = pick(g === 'F' ? F : g === 'M' ? M : N), last = pick(L), id = E.studentId(first, last, cb[0], cb[1]);
          if (seen[id] || studentById(id)) continue;
          seen[id] = 1;
          S.students.push({ id: id, first: first, last: last, cls: cb[0], block: cb[1], gender: g, picks: {}, edited: null, editedFrom: null, useEdited: false, review: false, sample: true });
          added++;
        }
        ensureClass(cb[0]);
      });
      UI.classFilter = 'all'; UI.listFilter = 'all'; S.selected = null;
      UI.msg = { t: 'ok', m: 'Added ' + added + ' made-up students: English, Maths and Science, two classes each, in blocks A to F. Adding your own students later removes them.' };
      save(); render();
    },
    startOwn: function () {
      S.students = S.students.filter(function (s) { return !s.sample; });
      go('class');
    },
    addStudents: function () {
      addStudentsFrom($('#paste').value, $('#defcls').value, $('#defblock').value);
      save(); render();
    },
    setBank: function (t) { var c = ensureClass(t.dataset.cls); c.bankId = t.value; c.hidden = othersCustom(bankById(t.value), t.dataset.cls); save(); render(); },
    editBank: function (t) { UI.editBank = t.dataset.id; render(); window.scrollTo(0, 0); },
    closeBank: function () { UI.editBank = null; render(); },
    copyBankFor: function (t) {
      var code = t.dataset.cls, src = bankFor(code), n = JSON.parse(JSON.stringify(src));
      n.id = uid('b_'); delete n.bundledKey; delete n.seedHash; n.meta.subject_label = src.meta.subject_label + ' (' + code + ')'; n.class_codes = [code];
      S.banks.push(n); ensureClass(code).bankId = n.id; UI.editBank = n.id;
      UI.msg = { t: 'ok', m: 'Made a separate copy for ' + code + '. Changes here only affect that class.' }; save(); render();
    },
    newBank: function () {
      var src = defaultBank(), base = JSON.parse(JSON.stringify(src));
      delete base.bundledKey; delete base.seedHash; base.meta.subject_label = 'My bank'; base.class_codes = [];
      base.categories = base.categories.filter(function (c) { return !c.custom; });
      var n = E.normaliseBank(base); n.id = uid('b_');
      S.banks.push(n); UI.editBank = n.id; save(); render(); window.scrollTo(0, 0);
    },
    downloadBank: function (t) {
      var b = bankById(t.dataset.id), out = JSON.parse(JSON.stringify(b)); delete out.id; delete out.bundledKey;
      download(E.slug(b.meta.subject_label) + '-bank.json', JSON.stringify(out, null, 2));
    },
    deleteBank: function (t) {
      if (!confirmClick(t, 'delbank' + t.dataset.id)) return;
      var id = t.dataset.id; S.banks = S.banks.filter(function (b) { return b.id !== id; });
      Object.keys(S.classes).forEach(function (k) { if (S.classes[k].bankId === id) S.classes[k].bankId = S.banks[0].id; });
      save(); render();
    },
    addBankPaste: function () {
      var assign = [].slice.call(document.querySelectorAll('input[name=assign]:checked')).map(function (x) { return x.value; });
      importBanks($('#bankpaste').value, assign); UI.builderOpen = true;
      if (assign.length && UI.msg && UI.msg.t !== 'bad') UI.msg.m += ' Now used by ' + assign.join(', ') + '.';
      save(); render();
    },
    copyPrompt: function (t) {
      if (!builderCats().length) { UI.msg = { t: 'warn', m: 'Tick at least one category and comment type first.' }; UI.builderOpen = true; render(); return; }
      copyText(builderPrompt()).then(function () { flash(t, 'Copied'); }, function () { flash(t, 'Could not copy: open "See the prompt" and copy it from there'); });
    },
    bAddType: function (t) {
      var c = builder().cats[+t.dataset.i], inp = $('#bnew-' + t.dataset.i), names = (inp ? inp.value : '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
      UI.builderOpen = true;
      if (!names.length) { UI.msg = { t: 'warn', m: 'Type the name of the comment type first, for example Leadership.' }; render(); return; }
      names.forEach(function (nm) { c.types.push({ id: freshId(nm, c.types.map(function (x) { return x.id; })), label: nm, on: true, custom: true }); });
      save(); render(); var nx = $('#bnew-' + t.dataset.i); if (nx) nx.focus();
    },
    bDelType: function (t) { builder().cats[+t.dataset.i].types.splice(+t.dataset.j, 1); UI.builderOpen = true; save(); render(); },
    bAddCat: function () {
      var B = builder(), name = $('#bnewcat').value.trim(), sel = $('#bnewsel').value;
      var types = $('#bnewtypes').value.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
      UI.builderOpen = true;
      if (!name || !types.length) { UI.msg = { t: 'warn', m: 'Give the new category a name and at least one comment type, separated by commas.' }; render(); return; }
      var ids = [];
      var c = { id: freshId(name, B.cats.map(function (x) { return x.id; })), label: name, select: sel, max: 2, mode: 'sentences', drop: 6, lead: '', tail: '', on: true, custom: true,
        types: types.map(function (nm) { var id = freshId(nm, ids); ids.push(id); return { id: id, label: nm, on: true, custom: true }; }) };
      B.cats.push(c); save(); render();
    },
    bDelCat: function (t) {
      if (!confirmClick(t, 'bdelcat' + t.dataset.i)) return;
      builder().cats.splice(+t.dataset.i, 1); UI.builderOpen = true; save(); render();
    },
    bReset: function (t) {
      if (!confirmClick(t, 'breset')) return;
      S.builder = builderFrom(defaultBank()); UI.builderOpen = true; save(); render();
    },
    backup: function () {
      S.lastBackup = Date.now(); S.dirty = false; save(true);
      download('report-comments-backup-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify({ app: 'rcg2', v: 1, state: S }, null, 2));
    },
    removeClass: function (t) {
      if (!confirmClick(t, 'rmcls' + t.dataset.cls)) return;
      S.students = S.students.filter(function (s) { return s.cls !== t.dataset.cls; }); save(); render();
    },
    setFilter: function (t) { UI[t.dataset.grp] = t.dataset.val; render(); },
    openOwn: function (t) {
      UI.addOwn = t.dataset.ocat; UI.ownErr = null; UI.ownDraft = null; renderDetail();
      var l = $('#own-label'); if (l) l.focus();
    },
    cancelOwn: function () { UI.addOwn = null; UI.ownErr = null; UI.ownDraft = null; renderDetail(); },
    saveOwn: function () {
      var st = studentById(S.selected); if (!st) return;
      var bank = bankFor(st.cls), cat = bank.categories.filter(function (c) { return c.id === UI.addOwn; })[0]; if (!cat) return;
      var label = $('#own-label').value.trim(), text = $('#own-text').value.trim();
      UI.ownDraft = { label: label, text: text };
      var bad = null, m, re = /\[([A-Za-z_]+)\]/g;
      if (!label || !text) bad = 'Give the choice a short button label and its wording.';
      while (!bad && (m = re.exec(text))) { if (E.KNOWN_TOKENS.indexOf(m[1]) < 0) bad = '[' + m[1] + '] is not a placeholder I know. Use [NAME], [THEY], [THEIR], [THEM] or the _CAP forms.'; }
      if (bad) { UI.ownErr = bad; renderDetail(); return; }
      text = cat.mode === 'list' ? text.replace(/[.!?]+$/, '') : (/[.!?]$/.test(text) ? text : text + '.');
      var id = uid('o_'); cat.options.push({ id: id, label: label, text: text });
      togglePick(st, cat.id, id);
      UI.addOwn = null; UI.ownErr = null; UI.ownDraft = null; save(); renderList(); renderDetail();
    },
    selectStudent: function (t) { S.selected = t.dataset.id; UI.addOwn = null; UI.ownErr = null; UI.ownDraft = null; save(true); renderList(); renderDetail(); },
    editTraits: function (t) { S.selected = t.dataset.id; UI.classFilter = 'all'; UI.listFilter = 'all'; go('students'); },
    pick: function (t) {
      var st = studentById(S.selected); if (!st) return;
      togglePick(st, t.dataset.cat, t.dataset.opt); save(); renderList(); renderDetail();
    },
    setGender: function (t) { var st = studentById(S.selected); if (!st) return; st.gender = t.dataset.g; save(); renderDetail(); },
    flag: function (t) {
      var st = studentById(t.dataset.id); if (!st) return; st.review = !st.review; save();
      if (S.step === 'students') { renderList(); renderDetail(); } else render();
    },
    shorten: function (t) {
      var st = studentById(t.dataset.id), gen = genFor(st), r = E.generate(st, classBank(st.cls), { trim: true });
      st.edited = r.comment; st.editedFrom = gen.comment; st.useEdited = true; save(); renderList(); renderDetail();
      UI.msg = null;
      var d = $('#detail'); if (d && r.dropped.length) d.insertAdjacentHTML('afterbegin', '<div class="notice warn">Shortened by removing: ' + esc(r.dropped.join('; ')) + '.</div>');
    },
    regen: function (t) {
      var st = studentById(t.dataset.id); st.edited = null; st.editedFrom = null; st.useEdited = false; save();
      if (S.step === 'students') { renderList(); renderDetail(); } else render();
    },
    keepEdit: function (t) { var st = studentById(t.dataset.id); st.editedFrom = genFor(st).comment; save(); renderDetail(); },
    copyOne: function (t) { var st = studentById(t.dataset.id); copyText(fullText(st)).then(function () { flash(t, 'Copied'); }); },
    copyAll: function (t) {
      var rows = sortedStudents(S.students).filter(hasComment).map(function (s) { return s.first + ' ' + s.last + '\t' + fullText(s).replace(/\s+/g, ' '); });
      copyText(rows.join('\n')).then(function () { flash(t, 'Copied ' + rows.length); });
    },
    downloadCsv: function () {
      var rows = [['First name', 'Last name', 'Class', 'Block', 'Comment', 'Characters', 'Comment with preamble']];
      sortedStudents(S.students).forEach(function (s) { var c = textFor(s); rows.push([s.first, s.last, s.cls, s.block, c, c.length, fullText(s)]); });
      download('report-comments.csv', rows.map(function (r) { return r.map(csvCell).join(','); }).join('\n'), 'text/csv');
    },
    // bank editor
    addPair: function () {
      var b = bankById(UI.editBank), a = $('#pairA').value, c = $('#pairB').value;
      if (a === c) { UI.msg = { t: 'warn', m: 'Pick two different categories.' }; render(); return; }
      if ((b.pairs || []).some(function (p) { return p.cats[0] === a && p.cats[1] === c; })) { UI.msg = { t: 'warn', m: 'That pairing already has a section above.' }; render(); return; }
      b.pairs = b.pairs || []; b.pairs.push({ cats: [a, c], texts: {} }); save(); render();
    },
    delPair: function (t) {
      if (!confirmClick(t, 'delpair' + t.dataset.i)) return;
      bankById(UI.editBank).pairs.splice(+t.dataset.i, 1); save(); render();
    },
    addCat: function () { bankById(UI.editBank).categories.push(newCategory()); save(); render(); window.scrollTo(0, document.body.scrollHeight); },
    delCat: function (t) {
      if (!confirmClick(t, 'delcat' + t.dataset.i)) return;
      bankById(UI.editBank).categories.splice(+t.dataset.i, 1); save(); render();
    },
    moveCat: function (t) {
      var cs = bankById(UI.editBank).categories, i = +t.dataset.i, j = i + (+t.dataset.d);
      if (j < 0 || j >= cs.length) return; var x = cs[i]; cs[i] = cs[j]; cs[j] = x; save(); render();
    },
    addOpt: function (t) {
      bankById(UI.editBank).categories[+t.dataset.i].options.push({ id: uid('o_'), label: 'New choice', text: '' }); save(); render();
    },
    delOpt: function (t) {
      bankById(UI.editBank).categories[+t.dataset.i].options.splice(+t.dataset.j, 1); save(); render();
    }
  };

  var changes = {
    setBank: actions.setBank,
    bSet: function (t) { builder()[t.dataset.k] = t.dataset.k === 'target' ? (Number(t.value) || 500) : t.value.trim(); save(); refreshPrompt(); },
    bToggleCat: function (t) { builder().cats[+t.dataset.i].on = t.checked; UI.builderOpen = true; save(); render(); },
    bToggleType: function (t) { builder().cats[+t.dataset.i].types[+t.dataset.j].on = t.checked; save(); refreshPrompt(); },
    csvFile: function (t) {
      var f = t.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () { addStudentsFrom(String(r.result), $('#defcls') ? $('#defcls').value : '', $('#defblock') ? $('#defblock').value : ''); save(); render(); };
      r.readAsText(f);
    },
    bankFile: function (t) {
      var f = t.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () { importBanks(String(r.result)); save(); render(); };
      r.readAsText(f);
    },
    restoreFile: function (t) {
      var f = t.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        var restored = false;
        try {
          var o = JSON.parse(String(r.result));
          if (!o || o.app !== 'rcg2' || !o.state || !o.state.students) throw new Error('bad');
          S = o.state; seedBanks(); S.dirty = false; S.lastBackup = S.lastBackup || Date.now(); restored = true; UI.msg = { t: 'ok', m: 'Backup restored.' };
        } catch (e) { UI.msg = { t: 'bad', m: 'That file is not a backup from this tool, so nothing was changed.' }; }
        save(restored); render();
      };
      r.readAsText(f);
    }
  };

  // ── Wiring ─────────────────────────────────────────────────────────────────
  function setPath(obj, path, val) {
    var k = path.split('.'), o = obj;
    for (var i = 0; i < k.length - 1; i++) o = o[k[i]];
    o[k[k.length - 1]] = val;
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-action]');
    if (!t || t.tagName === 'INPUT' || t.disabled) return;
    if (e.target.closest('a[data-action]')) e.preventDefault();
    var fn = actions[t.dataset.action]; if (fn) fn(t, e);
  });

  document.addEventListener('toggle', function (e) { if (e.target && e.target.id === 'builder') UI.builderOpen = e.target.open; }, true);

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset && t.dataset.onchange) { changes[t.dataset.onchange](t, e); return; }
    if (t.dataset && t.dataset.bind) { applyBind(t, true); }
  });

  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.dataset.ta) {
      var st = studentById(t.dataset.ta); if (!st) return;
      if (!st.useEdited || st.editedFrom == null) st.editedFrom = genFor(st).comment;
      st.edited = t.value; st.useEdited = true; save(); updateCounts(st.id);
      if (S.step === 'students') renderList();
    } else if (t.dataset.bindcls) {
      ensureClass(t.dataset.bindcls).preamble = t.value; save();
      S.students.forEach(function (x) { if (x.cls === t.dataset.bindcls) updateCounts(x.id); });
    } else if (t.dataset.bind && t.tagName !== 'SELECT') {
      applyBind(t, false);
    }
  });

  function applyBind(t, fromChange) {
    var b = bankById(UI.editBank); if (!b) return;
    var v = t.value, type = t.dataset.type;
    if (type === 'number') { v = Number(v); if (!(v > 0)) return; }
    else if (type === 'codes') v = v.split(',').map(up).filter(Boolean);
    else if (type === 'drop') v = v === '' ? null : Number(v);
    setPath(b, t.dataset.bind, v);
    save();
    if (fromChange && t.dataset.rerender) { var y = window.scrollY; render(); window.scrollTo(0, y); }
    else renderBankCheck();
  }

  // ── Start ──────────────────────────────────────────────────────────────────
  S = load();
  seedBanks();
  // Choosing categories moved from each class into the bank builder, so no class hides categories any more.
  Object.keys(S.classes).forEach(function (k) { S.classes[k].hidden = []; });
  S.students.forEach(function (s) { ensureClass(s.cls); });
  render();
})();
