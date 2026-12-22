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
    if (!clean) scheduleDriveSync();
  }

  // One place that says what is saved and what is backed up.
  function renderStatus() {
    var el = $('#status'); if (!el) return;
    if (UI.backupOpen) { el.hidden = false; el.className = 'statusbar panel'; el.innerHTML = backupPanelHTML(); return; }
    el.className = 'statusbar';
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
      '<label class="btn ghost small" style="cursor:pointer" title="Load a backup file you downloaded earlier">Restore from backup<input type="file" accept=".json" data-onchange="restoreFile" hidden></label>' +
      '<button type="button" class="btn ghost small" data-action="backupMenu" title="Keep everything in your own Google Drive, saved automatically">Google Drive</button></span>';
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
  // Which group opens a comment: the student's own choice, then the class's, then the bank's order. Null: nothing to swap.
  var LEADS = { 'class': 'Effort and class', academic: 'Academic' };
  function classLead(code) { var b = classBank(code), n = b && E.naturalLead(b); return n && (ensureClass(code).lead || n); }
  function leadFor(st) { var c = classLead(st.cls); return c && (st.lead || c); }
  function genFor(st, opts) { return E.generate(st, classBank(st.cls), { lead: leadFor(st), trim: !!(opts && opts.trim) }); }
  function leadSwitch(st) {
    var now = leadFor(st); if (!now) return '';
    return '<div class="row small leadrow" role="group" aria-label="What comes first for ' + esc(st.first) + '"><span class="muted">Comes first</span>' + Object.keys(LEADS).map(function (k) {
      return '<button type="button" class="chip" data-action="setLead" data-id="' + esc(st.id) + '" data-lead="' + k + '" aria-pressed="' + (now === k) + '">' + LEADS[k] + '</button>';
    }).join('') + '</div>';
  }
  function textFor(st) {
    if (st.useEdited && st.edited != null) return st.edited;
    return genFor(st).comment;
  }
  function preambleFor(st) { return (ensureClass(st.cls).preamble || '').trim(); }
  function fullText(st) { var p = preambleFor(st), t = textFor(st); return p ? (t ? p + ' ' + t : p) : t; }
  function hasComment(st) { return !!textFor(st).trim(); }

  function samplePicks(bank, i) {
    bank = E.activeBank(bank);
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
    var items = [['welcome', '', 'How it works'], ['class', '1', 'Class'], ['students', '2', 'Students'], ['comments', '3', 'Comments'], ['banks', '', 'Banks']];
    $('#nav').innerHTML = items.map(function (it) {
      return '<button type="button" data-action="go" data-step="' + it[0] + '"' + (S.step === it[0] ? ' aria-current="step"' : '') + '>' +
        (it[1] ? '<span class="n">' + it[1] + '</span>' : '') + esc(it[2]) + '</button>';
    }).join('') + '<span class="navsep" aria-hidden="true"></span>' +
      '<button type="button" data-action="saveNow" title="' + esc('Everything saves automatically in this browser' + (S.savedAt ? ' (last saved ' + new Date(S.savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ')' : '')) + '">Save</button>' +
      '<button type="button" data-action="backupMenu" aria-expanded="' + !!UI.backupOpen + '" title="Back up to this computer or to Google Drive">Backup' +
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
      '<p class="privacy">Student names stay in this browser, unless you choose to back up to your own Google Drive.</p>' +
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
    var html = msgHTML() + stepHead('1', 'Class', 'Add your students, then give each class its own comment bank.');

    html += '<div class="card"><h3>Who is in your class?</h3>' +
      '<div class="grid2"><div><label for="defcls" class="f">Class</label><input id="defcls" type="text" placeholder="e.g. ECON"></div>' +
      '<div><label for="defblock" class="f">Block</label><input id="defblock" type="text" placeholder="e.g. A"></div></div>' +
      '<p class="small muted" style="margin-top:4px">They apply to every student you paste below. Each class has its own comment bank, so give each class its own name. Left empty, the class is named CLASS 1, CLASS 2 and so on.</p>' +
      '<label for="paste" class="f">Students, one per line: first name, last name, then M, F or N</label>' +
      '<p class="small muted" style="margin:0 0 6px">M is he/him, F is she/her and N is they/them. Leave the letter off and the student gets they/them, which you can change in step 2.</p>' +
      '<textarea id="paste" placeholder="Sarah Smith F&#10;Sam Marley N&#10;Tom Jones M" aria-label="Students"></textarea>' +
      '<div class="row" style="margin-top:10px"><button class="btn step" data-action="addStudents">Add these students</button>' +
      '<label class="btn ghost" style="cursor:pointer">Upload a CSV file<input type="file" accept=".csv,.txt" data-onchange="csvFile" hidden></label>' +
      '<button class="btn ghost" data-action="fillRandom">Fill with made-up students to try it</button></div>' +
      '<details style="margin-top:10px"><summary>Pasting from a spreadsheet</summary>' +
      '<p class="small">Copy the cells and paste them in. Columns, in this order: <code>First, Last, Class, Block, Gender</code>. A header row is fine. Any class or block left blank uses the boxes above.</p></details></div>';

    if (S.students.length) {
      var onDefault = codes.filter(function (c) { var b = bankFor(c); return b && b.bundledKey; });
      html += '<div class="card"><h3>Your classes</h3><p class="muted">Each class needs its own comment bank: the wording behind its buttons. Every class starts on the default set until you make one.</p>' +
        (onDefault.length ? '<div class="notice warn">Still on the default set: <b>' + esc(onDefault.join(', ')) + '</b>. Use "Make a bank for this class" on each one.</div>' : '<div class="notice ok">Every class has its own bank.</div>');
      codes.forEach(function (code) {
        var c = ensureClass(code), n = S.students.filter(function (s) { return s.cls === code; }).length;
        var cb = bankFor(code), isDefault = cb && cb.bundledKey;
        html += '<div class="cat"><div class="row spread"><strong>' + esc(code) + '</strong><span class="muted">' + plural(n, 'student', 'students') + '</span></div>' +
          '<div class="row" style="margin:4px 0 2px">' + (isDefault
            ? '<span class="tagline warn">On the default set</span><button class="btn step small" style="--step:var(--s1)" data-action="makeBankFor" data-cls="' + esc(code) + '">Make a bank for this class</button>'
            : '<span class="tagline ok">Own bank: ' + esc(cb.meta.subject_label) + '</span>') + '</div>' +
          '<div class="grid2"><div><label class="f" for="bk-' + esc(code) + '">Comment bank</label>' +
          '<select id="bk-' + esc(code) + '" data-onchange="setBank" data-cls="' + esc(code) + '">' +
          S.banks.map(function (b) { return '<option value="' + esc(b.id) + '"' + (b.id === c.bankId ? ' selected' : '') + '>' + esc(b.meta.subject_label) + '</option>'; }).join('') +
          '</select><div class="row" style="margin-top:8px"><button class="btn ghost small" data-action="explore" data-id="' + esc(c.bankId) + '">See and edit the wording</button>' +
          '<button class="btn ghost small" data-action="copyBankFor" data-cls="' + esc(code) + '">' + (isDefault ? 'Copy the default set to edit' : 'Make a separate copy') + '</button></div></div>' +
          (classLead(code) ? '<div><label class="f" for="ld-' + esc(code) + '">What comes first in each comment</label><select id="ld-' + esc(code) + '" data-onchange="setClassLead" data-cls="' + esc(code) + '">' +
            [['class', 'Effort and class disposition'], ['academic', 'Academic performance']].map(function (o) { return '<option value="' + o[0] + '"' + (classLead(code) === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') +
            '</select><p class="small muted" style="margin:4px 0 0">You can flip it for any one student in step 2 or 3.</p></div>' : '') +
          '<div><label class="f" for="pre-' + esc(code) + '">Preamble for this class</label>' +
          '<textarea id="pre-' + esc(code) + '" data-bindcls="' + esc(code) + '" style="min-height:70px" placeholder="Goes before every comment in this class, for example a sentence or two on what the course covered this term.">' + esc(c.preamble) + '</textarea></div></div>' +
          '<div class="row spread" style="margin-top:8px"><div class="row"><input type="text" class="inline" style="width:160px" id="rename-' + esc(E.slug(code)) + '" placeholder="New name" aria-label="New name for ' + esc(code) + '">' +
          '<button class="btn ghost small" data-action="renameClass" data-cls="' + esc(code) + '">Rename class</button></div>' +
          '<button class="btn danger small" data-action="removeClass" data-cls="' + esc(code) + '">Remove this class</button></div></div>';
      });
      html += '</div>';
    }

    html += '<details class="card"><summary>Comment banks (' + S.banks.length + ')</summary><p class="muted">Banks hold the wording behind the buttons. Each class uses one.</p>';
    S.banks.forEach(function (b) {
      var used = codes.filter(function (c) { return ensureClass(c).bankId === b.id; });
      html += '<div class="cat"><div class="row spread"><div><strong>' + esc(b.meta.subject_label) + '</strong><br><span class="small muted">' +
        plural(b.categories.length, 'category', 'categories') + (used.length ? ', used by ' + esc(used.join(', ')) : ', not used by a class') +
        '</span></div><div class="row"><button class="btn ghost small" data-action="explore" data-id="' + esc(b.id) + '">See and edit</button>' +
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
        (pairUsed(b, pr) ? '' : '<div class="notice">Not used at the moment. These two are in different parts of the comment, so each says its own sentence and they can swap places.</div>') +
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

  // A list category (for example Standout qualities) can be said inside another category's sentence, usually the opening.
  function blendSettingHTML(b, c, p) {
    var hosts = b.categories.filter(function (x) { return x.id !== c.id && x.mode === 'first'; });
    if (!hosts.length) return '';
    return '<div><label class="f">Join these into the sentence for</label><select data-bind="' + p + 'blend_into" data-rerender="1"><option value="">Keep in their own sentence</option>' +
      hosts.map(function (x) { return '<option value="' + esc(x.id) + '"' + (c.blend_into === x.id ? ' selected' : '') + '>' + esc(x.label) + '</option>'; }).join('') + '</select></div>' +
      (c.blend_into ? '<div><label class="f">Words that join them</label><input type="text" data-bind="' + p + 'blend_join" value="' + esc(c.blend_join || '') + '" placeholder="and has shown"></div>' : '');
  }
  // Words that can turn up twice in one comment, with the choices that cause it
  function repeatNoteHTML(b) {
    var r = E.repeatReport(b);
    if (!r.length) return '<div class="notice ok">No repeated words: any mix of ticks can avoid saying the same word twice.</div>';
    return '<details class="repeats"><summary>' + plural(r.length, 'word', 'words') + ' could appear twice in a comment</summary>' +
      '<p class="small muted">These choices share a word, and no other version of their wording avoids it. Reword one of them, or add another version under it on the Banks page. The odd repeat is fine.</p><ul class="small">' +
      r.slice(0, 15).map(function (x) { return '<li><b>' + esc(x.word) + '</b>: ' + esc(x.choices.slice(0, 6).join('; ')) + (x.choices.length > 6 ? ' and ' + (x.choices.length - 6) + ' more' : '') + '</li>'; }).join('') +
      (r.length > 15 ? '<li>and ' + (r.length - 15) + ' more words</li>' : '') + '</ul></details>';
  }

  function groupOfId(b, id) { var c = b.categories.filter(function (x) { return x.id === id; })[0]; return c ? E.groupOf(c, b) : 'none'; }
  // Combined wording across the two parts that swap places is only used where a choice has no wording of its own.
  function pairUsed(b, pr) { return E.livePairs(b).some(function (x) { return x.cats[0] === pr.cats[0] && x.cats[1] === pr.cats[1]; }); }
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
      '<div><label class="f">Sentence ends with (before the full stop)</label><input type="text" data-bind="' + p + 'tail" value="' + esc(c.tail) + '" placeholder="optional"></div>' + blendSettingHTML(b, c, p);
    h += '<div><label class="f">Which part of the comment is it?</label><select data-bind="' + p + 'group" data-rerender="1">' +
      [['class', 'Effort and class disposition'], ['academic', 'Academic performance'], ['none', 'Neither: comes after both']].map(function (o) {
        return '<option value="' + o[0] + '"' + (E.groupOf(c, b) === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select></div>';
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
    h += repeatNoteHTML(b);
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
    var h = '<div class="card dhead"><div class="row spread"><div><h3 style="margin:0">' + esc(st.first + ' ' + st.last) + '</h3><span class="muted small">' + esc(st.cls + (st.block ? ' · block ' + st.block : '')) + '</span>' +
      '<div class="row small" style="margin-top:4px;gap:6px"><label for="sbank"><b>' + esc(st.cls) + '</b> uses</label><select id="sbank" class="inline" style="width:auto;padding:3px 6px" data-onchange="setBank" data-cls="' + esc(st.cls) + '">' +
      S.banks.map(function (b) { return '<option value="' + esc(b.id) + '"' + (b.id === bank.id ? ' selected' : '') + '>' + esc(b.meta.subject_label) + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="row"><span class="small muted">Pronouns</span>' + gb('M', 'he/him') + gb('F', 'she/her') + gb('N', 'they/them') +
      '<button type="button" class="chip" data-action="flag" data-id="' + esc(st.id) + '" aria-pressed="' + !!st.review + '">Flag to review</button></div></div></div>';
    h += '<div class="dcols"><div><div class="card chipcard"><div class="chipgrid">';
    bank.categories.forEach(function (c) {
      var picks = st.picks[c.id] || [], shown = c.options.filter(function (o) { return !o.off || picks.indexOf(o.id) >= 0; });
      if (!shown.length && c.options.length) return; // every choice is switched off on the Banks page
      h += '<div class="catblock' + (UI.addOwn === c.id ? ' wide' : '') + '"><div class="cat-head"><strong>' + esc(c.label) + '</strong><span class="small muted">' + (c.select === 'one' ? 'choose one' : 'up to ' + c.max) + '</span></div><div class="chips">' +
        shown.map(function (o) {
          return '<button type="button" class="chip" data-action="pick" data-cat="' + esc(c.id) + '" data-opt="' + esc(o.id) + '" aria-pressed="' + (picks.indexOf(o.id) >= 0) + '"' + (o.off ? ' title="Switched off on the Banks page. It stays here while it is ticked."' : '') + '>' + esc(o.label) + '</button>';
        }).join('') + (UI.addOwn === c.id ? '' : '<button type="button" class="chip add" data-action="openOwn" data-ocat="' + esc(c.id) + '" title="Write your own choice for ' + esc(c.label) + '">+ Your own</button>') + '</div>' +
        (UI.addOwn === c.id ? ownFormHTML(c, bank) : '') + '</div>';
    });
    h += '</div></div></div>';
    var stale = st.useEdited && st.editedFrom != null && st.editedFrom !== gen.comment;
    h += '<div class="preview"><div class="row spread"><strong>Comment for ' + esc(st.first) + '</strong><div class="row">' +
      (gen.comment.length > bank.meta.max_chars ? '<button class="btn small step" data-action="shorten" data-id="' + esc(st.id) + '">Shorten to fit</button>' : '') +
      (st.useEdited ? '<button class="btn ghost small" data-action="regen" data-id="' + esc(st.id) + '">Use generated comment</button>' : '') +
      '<button class="btn ghost small" data-action="copyOne" data-id="' + esc(st.id) + '">Copy</button></div></div>';
    h += leadSwitch(st);
    if (stale) h += '<div class="notice warn" style="margin-top:8px">You edited this comment, and the ticks, order or wording have changed since. <button class="btn small step" data-action="regen" data-id="' + esc(st.id) + '">Use the new generated comment</button> <button class="btn ghost small" data-action="keepEdit" data-id="' + esc(st.id) + '">Keep my edit</button></div>';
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
      '<button class="btn step" data-action="copyAll">Copy all</button><button class="btn ghost" data-action="downloadCsv">Download CSV</button>' +
      '<button class="btn ghost" data-action="gExportDoc">Export to Google Doc</button></div></div>' +
      (UI.docLink ? '<div class="notice ok" style="margin-top:10px">Your Google Doc is ready: <a href="' + esc(UI.docLink) + '" target="_blank" rel="noopener">open it in Google Docs</a>.</div>' : '') +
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
        '<div id="cnt-' + esc(st.id) + '">' + countHTML(textFor(st), pre, bank) + '</div>' + (has && !st.useEdited ? leadSwitch(st) : '') +
        '<div class="row" style="margin-top:8px"><button class="btn ghost small" data-action="copyOne" data-id="' + esc(st.id) + '">Copy</button>' +
        '<button class="btn ghost small" data-action="editTraits" data-id="' + esc(st.id) + '">Edit ticks</button>' +
        '<button class="chip" style="padding:3px 10px" data-action="flag" data-id="' + esc(st.id) + '" aria-pressed="' + !!st.review + '">Flag to review</button></div></div>';
    });
    html += '<div class="row spread" style="margin-top:16px"><button class="btn ghost" data-action="go" data-step="students">Back</button></div>';
    return html;
  }

  // ── Banks: see and edit every bank's wording, like the old Templates tab ──
  function exploreBank() {
    var b = bankById(UI.exploreBank);
    if (!b) { var codes = classCodes(); b = (codes.length && bankFor(codes[0])) || defaultBank(); UI.exploreBank = b ? b.id : null; }
    return b;
  }
  function xSample() { return { first: UI.xName || 'Alex', p: E.PRON[UI.xG || 'F'] }; }
  function xRead(cat, text, whole) {
    var x = xSample(), b = exploreBank(), sk = b && b.meta.skills_phrase;
    if (!String(text || '').trim()) return '<span class="muted">(no wording yet)</span>';
    var t = (!whole && cat && cat.mode === 'list') ? (cat.lead ? cat.lead + ' ' : '') + text + (cat.tail || '') + '.' : text;
    return esc(E.applyTokens(t, x.first, x.p, sk));
  }
  // Extra wording under a choice: other versions of the sentence, and the short form a quality joins on to
  function xLines(b, path, list, label) {
    list = list || [];
    return '<details class="xmore"><summary class="small">Other versions (' + list.length + ')</summary><textarea data-type="lines" data-xbind="' + esc(path) + '" data-bank="' + esc(b.id) + '" aria-label="' + esc(label) + '" placeholder="One per line. The tool picks the version that repeats least.">' + esc(list.join('\n')) + '</textarea></details>';
  }
  function xExtras(b, c, o, p) {
    var h = '';
    if (b.categories.some(function (x) { return x.blend_into === c.id && x.mode === 'list'; })) {
      h += '<label class="small muted xshort">Short form, for joining a quality on (no full stop)<input type="text" data-xbind="' + p + 'short" data-bank="' + esc(b.id) + '" value="' + esc(o.short || '') + '" placeholder="[NAME] has been quiet and focused"></label>';
      Object.keys(o.blends || {}).forEach(function (q) {
        h += '<label class="small muted xshort">With ' + esc(q.replace(/_/g, ' ')) + '<textarea data-xbind="' + p + 'blends.' + esc(q) + '" data-bank="' + esc(b.id) + '">' + esc(o.blends[q]) + '</textarea></label>';
      });
    }
    return c.mode === 'list' ? h : h + xLines(b, p + 'alts', o.alts, 'Other versions for ' + o.label);
  }
  function viewBanks() {
    var b = exploreBank(), codes = classCodes();
    var html = msgHTML() + stepHead('', 'Banks', 'See and edit the wording behind every button. Changes save as you type.');
    if (!b) return html + '<div class="notice">No banks yet.</div>';
    html += '<div class="filters">' + S.banks.map(function (x) {
      var used = codes.filter(function (c) { return ensureClass(c).bankId === x.id; });
      return '<button type="button" data-action="explore" data-id="' + esc(x.id) + '" aria-pressed="' + (x.id === b.id) + '">' + esc(x.meta.subject_label) + (used.length ? ' (' + esc(used.join(', ')) + ')' : '') + '</button>';
    }).join('') + '</div>';
    var v = E.validateBank(b), typical = E.typicalLength(b), lim = b.meta.max_chars;
    html += '<div class="card xtop"><div class="row spread"><div><h3 style="margin:0">' + esc(b.meta.subject_label) + '</h3><span class="small muted">' +
      plural(b.categories.length, 'category', 'categories') + '. Typical comment up to about ' + typical + ' characters, limit ' + lim + '.' +
      (typical > lim ? ' <b style="color:var(--bad)">Over the limit.</b>' : '') +
      (v.errors.length ? ' <b style="color:var(--bad)">' + plural(v.errors.length, 'problem', 'problems') + ' to fix.</b>' : '') +
      (v.warnings.length ? ' ' + plural(v.warnings.length, 'thing', 'things') + ' to check.' : '') + '</span></div>' +
      '<div class="row"><button class="btn step small" data-action="freshOpen">Freshen the wording</button><button class="btn ghost small" data-action="editBank" data-id="' + esc(b.id) + '">Settings and order</button>' +
      '<button class="btn ghost small" data-action="downloadBank" data-id="' + esc(b.id) + '">Download</button></div></div>' +
      '<div class="row" style="margin-top:8px"><label class="small" for="x-name">Read it as</label><input id="x-name" type="text" class="inline" style="width:120px" value="' + esc(UI.xName || 'Alex') + '">' +
      ['M', 'F', 'N'].map(function (g) { return '<button type="button" class="chip" data-action="xG" data-g="' + g + '" aria-pressed="' + ((UI.xG || 'F') === g) + '">' + { M: 'he', F: 'she', N: 'they' }[g] + '</button>'; }).join('') +
      '<input id="x-q" type="search" class="inline" style="width:220px;margin-left:auto" placeholder="Find wording" aria-label="Find wording"></div>' +
      '<p class="small muted" style="margin:8px 0 0">Switch a button <b>Off</b> to rest it: it leaves step 2 but keeps its wording for another year. Students who already have it ticked keep it.</p>' + repeatNoteHTML(b) + '</div>' + freshHTML(b);
    b.categories.forEach(function (c, i) {
      var how = (c.select === 'one' ? 'tick one' : 'tick up to ' + c.max) + ', ' + (c.mode === 'list' ? 'joined after "' + c.lead + '"' : c.mode === 'first' ? 'first ticked is used' : 'each its own sentence');
      html += '<section class="xcat"><h3>' + esc(c.label) + ' <span class="small muted">' + esc(how) + '</span></h3>' + (c.mode === 'list' ? '<div class="xlead">' + xLines(b, 'categories.' + i + '.leads', c.leads, 'Other ways to start the sentence for ' + c.label).replace('Other versions (', 'Other ways to start the sentence (') + '</div>' : '') + '<table class="xtable"><thead><tr><th>Button</th><th>Wording</th><th>How it reads</th><th></th></tr></thead><tbody>';
      c.options.forEach(function (o, j) {
        var p = 'categories.' + i + '.options.' + j + '.';
        html += '<tr class="' + (o.off ? 'xoff' : '') + '" data-q="' + esc((o.label + ' ' + o.text).toLowerCase()) + '"><td><input type="text" data-xbind="' + p + 'label" data-bank="' + esc(b.id) + '" value="' + esc(o.label) + '" aria-label="Button label">' +
          '<button type="button" class="chip xon" data-action="xToggle" data-i="' + i + '" data-j="' + j + '" aria-pressed="' + !o.off + '" aria-label="' + esc(o.label) + ': show this button when ticking">' + (o.off ? 'Off' : 'On') + '</button></td>' +
          '<td><textarea data-xbind="' + p + 'text" data-bank="' + esc(b.id) + '" data-ci="' + i + '" data-prev="xp-' + i + '-' + j + '" aria-label="Wording for ' + esc(o.label) + '">' + esc(o.text) + '</textarea>' + xExtras(b, c, o, p) + '</td>' +
          '<td class="xprev" id="xp-' + i + '-' + j + '">' + xRead(c, o.text) + '</td>' +
          '<td class="xacts"><button class="btn ghost small" data-action="xMove" data-i="' + i + '" data-j="' + j + '" data-d="-1"' + (j ? '' : ' disabled') + ' aria-label="Move ' + esc(o.label) + ' up">Up</button>' +
          '<button class="btn ghost small" data-action="xMove" data-i="' + i + '" data-j="' + j + '" data-d="1"' + (j < c.options.length - 1 ? '' : ' disabled') + ' aria-label="Move ' + esc(o.label) + ' down">Down</button>' +
          '<button class="btn danger small" data-action="xDelOpt" data-i="' + i + '" data-j="' + j + '" aria-label="Delete ' + esc(o.label) + '">Delete</button></td></tr>';
      });
      Object.keys(c.combos || {}).forEach(function (k) {
        var names = k.split('+').map(function (id) { var o = c.options.filter(function (x) { return x.id === id; })[0]; return o ? o.label : id; });
        html += '<tr class="xcombo" data-q="' + esc((names.join(' ') + ' ' + c.combos[k]).toLowerCase()) + '"><td>' + esc(names.join(' + ')) + '<br><span class="small muted">ticked together</span></td>' +
          '<td><textarea data-xbind="categories.' + i + '.combos.' + esc(k) + '" data-bank="' + esc(b.id) + '" data-whole="1" data-prev="xc-' + i + '-' + esc(k) + '">' + esc(c.combos[k]) + '</textarea></td>' +
          '<td class="xprev" id="xc-' + i + '-' + esc(k) + '">' + xRead(null, c.combos[k], true) + '</td><td></td></tr>';
      });
      html += '</tbody></table><button class="btn ghost small" data-action="xAddOpt" data-i="' + i + '">+ Add a choice</button></section>';
    });
    (b.pairs || []).forEach(function (pr, pi) {
      var A = b.categories.filter(function (c) { return c.id === pr.cats[0]; })[0], B = b.categories.filter(function (c) { return c.id === pr.cats[1]; })[0];
      if (!A || !B) return;
      if (!pairUsed(b, pr)) {
        html += '<div class="notice">This bank also has combined wording for ' + esc(A.label) + ' + ' + esc(B.label) + '. It is not used now, because the two parts of a comment can swap places and each says its own sentence. It is kept under "Settings and order".</div>';
        return;
      }
      html += '<section class="xcat"><h3>' + esc(A.label) + ' + ' + esc(B.label) + ' <span class="small muted">one sentence used instead of both, when one of each is ticked</span></h3><table class="xtable"><thead><tr><th>Pairing</th><th>Wording</th><th>How it reads</th><th></th></tr></thead><tbody>';
      A.options.forEach(function (a) {
        B.options.forEach(function (o) {
          var k = a.id + '+' + o.id, tx = pr.texts[k] || '';
          html += '<tr data-q="' + esc((a.label + ' ' + o.label + ' ' + tx).toLowerCase()) + '"><td>' + esc(a.label + ' + ' + o.label) + '</td>' +
            '<td><textarea data-xbind="pairs.' + pi + '.texts.' + esc(k) + '" data-bank="' + esc(b.id) + '" data-whole="1" data-prev="xq-' + pi + '-' + esc(k) + '">' + esc(tx) + '</textarea>' + xLines(b, 'pairs.' + pi + '.alts.' + k, pr.alts && pr.alts[k], 'Other versions for ' + a.label + ' and ' + o.label) + '</td>' +
            '<td class="xprev" id="xq-' + pi + '-' + esc(k) + '">' + (tx ? xRead(null, tx, true) : '<span class="muted">(empty: uses the two separate sentences)</span>') + '</td><td></td></tr>';
        });
      });
      html += '</tbody></table></section>';
    });
    return html;
  }
  // Redraw the Banks page after a button press without losing the reader's place, their search or the keyboard focus
  function xRedraw(focus) {
    var y = window.scrollY, q = ($('#x-q') || {}).value;
    render(); window.scrollTo(0, y);
    if (q) { $('#x-q').value = q; xFilter(q); }
    var el = $(focus); if (el && el.disabled) el = el.parentNode.querySelector('button:not([disabled])');
    if (el) el.focus({ preventScroll: true });
  }
  function xFilter(q) {
    q = q.trim().toLowerCase();
    [].forEach.call(document.querySelectorAll('.xtable tbody tr'), function (tr) { tr.hidden = !!q && tr.dataset.q.indexOf(q) < 0; });
  }

  // ── Freshen: new wording for the same buttons, written by a chatbot into a copy of the bank ──
  function freshSource(b) {
    b = E.activeBank(b);
    var live = E.livePairs(b), out = { meta: { subject_label: b.meta.subject_label, skills_phrase: b.meta.skills_phrase, max_chars: b.meta.max_chars }, categories: [] };
    out.categories = b.categories.filter(function (c) { return c.options.length; }).map(function (c) {
      var n = { id: c.id, label: c.label, mode: c.mode };
      ['lead', 'leads', 'tail', 'blend_into', 'blend_join'].forEach(function (k) { if (c[k] && c[k].length) n[k] = c[k]; });
      var on = function (key) { return key.split('+').every(function (id) { return c.options.some(function (o) { return o.id === id; }); }); };
      Object.keys(c.combos || {}).filter(on).forEach(function (k) { n.combos = n.combos || {}; n.combos[k] = c.combos[k]; });
      n.options = c.options.map(function (o) {
        var x = { id: o.id, label: o.label, text: o.text };
        if (o.short) x.short = o.short; if (o.alts && o.alts.length) x.alts = o.alts; if (o.blends) x.blends = o.blends;
        return x;
      });
      return n;
    });
    if (live.length) out.pairs = live;
    return out;
  }
  function freshPrompt(b, note) {
    note = String(note || '').trim();
    return 'I am a teacher. Below is the comment bank I use for school report comments. Please write fresh wording for it, so this year\'s comments do not read like last year\'s.\n\n' +
      (note ? 'What I want to change this time: ' + note + '\n\n' : '') +
      'Keep every id, label, mode, key and setting exactly as it is, and do not add, remove or reorder anything. Change only the wording: "text", "short", "alts", "lead", "leads", "tail", "blend_join", and the sentences inside "combos", "blends" and "pairs". ' +
      'Each new version must mean the same as the old one and suit its label, in the same warm, plain style, but use a different sentence shape and different key words. Do not just swap in synonyms.\n\n' +
      'How the wording is used:\n' +
      '- mode "sentences" and "first": each "text" is a full sentence ending in a full stop. mode "list": each "text" is a short phrase with no full stop, and must read correctly after "lead" and after each of "leads".\n' +
      '- "short" is the "text" cut to its first clause, with no full stop. A phrase from another category is joined on to it with "blend_join", so every "short" + "blend_join" + phrase must read as one correct sentence.\n' +
      '- "alts" and "leads" are other versions with the same meaning. The tool picks whichever repeats least in each comment.\n' +
      '- Start every sentence as the old one starts: with [NAME] if it began with [NAME], otherwise not with [NAME].\n' +
      '- Sentences from different categories sit side by side and can change order, so give each category its own words, and never refer to another sentence ("this", "also", "as well").\n' +
      '- Keep each sentence about as long as it is now. A whole comment must stay under ' + b.meta.max_chars + ' characters.\n\n' +
      'Placeholders: [NAME] [THEY] [THEY_CAP] [THEIR] [THEIR_CAP] [THEM] [SUBJECT_SKILLS]. Use the _CAP forms at the start of a sentence. Students may be he, she or they, so never write he, she, his or her. ' +
      'After [THEY] or [THEY_CAP], use verbs that read correctly for all three: "can", "would", or the past tense, never "are", "have" or a present-tense verb like "needs". Use the past tense or "has been" for how the student has been. No em dashes. US spelling.\n\n' +
      'Output only the completed JSON in one code block.\n\n' + JSON.stringify(freshSource(b), null, 2);
  }
  // Puts the reply's wording into a copy of the bank, matched by id. Buttons, settings and switched-off choices stay as they are.
  function freshMerge(b, text) {
    var got = parseReply(text); if (Array.isArray(got)) got = got[0];
    if (!got || !Array.isArray(got.categories)) return null;
    var n = JSON.parse(JSON.stringify(b)), changed = 0, missed = 0;
    var str = function (to, from, k) { if (to[k] && typeof from[k] === 'string' && from[k].trim()) to[k] = from[k].trim(); };
    var map = function (to, from) { Object.keys(to || {}).forEach(function (k) { if (from) str(to, from, k); }); };
    var list = function (to, from, k) { if (Array.isArray(from[k]) && from[k].some(function (x) { return typeof x === 'string' && x.trim(); })) to[k] = from[k].filter(function (x) { return typeof x === 'string' && x.trim(); }); };
    var byId = function (arr, id) { return (Array.isArray(arr) ? arr : []).filter(function (x) { return x && x.id === id; })[0]; };
    n.categories.forEach(function (c) {
      var g = byId(got.categories, c.id);
      if (g) { ['lead', 'tail', 'blend_join'].forEach(function (k) { str(c, g, k); }); list(c, g, 'leads'); map(c.combos, g.combos); }
      c.options.forEach(function (o) {
        if (o.off) return;
        var x = g && byId(g.options, o.id), was = o.text;
        if (!x) { missed++; return; }
        str(o, x, 'text'); str(o, x, 'short'); if (o.text !== was) { delete o.alts; changed++; } list(o, x, 'alts'); map(o.blends, x.blends);
      });
    });
    (n.pairs || []).forEach(function (pr) {
      var g = (Array.isArray(got.pairs) ? got.pairs : []).filter(function (x) { return x && x.cats && String(x.cats) === String(pr.cats); })[0]; if (!g || !g.texts) return;
      Object.keys(pr.texts).forEach(function (k) { var was = pr.texts[k]; str(pr.texts, g.texts, k); if (pr.texts[k] !== was) { changed++; if (pr.alts) delete pr.alts[k]; if (g.alts && g.alts[k]) { pr.alts = pr.alts || {}; list(pr.alts, g.alts, k); } } });
    });
    var names = S.banks.map(function (x) { return x.meta.subject_label; }), base = b.meta.subject_label + ' (fresh ' + new Date().getFullYear() + ')', name = base, i = 2;
    while (names.indexOf(name) >= 0) name = base + ' ' + i++;
    n.meta.subject_label = name; n.class_codes = []; delete n.bundledKey; delete n.seedHash;
    n = E.normaliseBank(n); n.id = uid('b_');
    return { bank: n, changed: changed, missed: missed };
  }
  function freshHTML(b) {
    if (!UI.fresh) return '';
    return '<div class="card" id="fresh"><h3>Freshen the wording</h3><p class="muted">A chatbot rewrites the wording behind the buttons that are on. The buttons stay the same, and the new wording goes into a copy, so this bank is not changed. No student names are sent.</p><ol class="steps">' +
      '<li><label class="f" for="fresh-note" style="margin-top:0">What do you want to change this time? (optional)</label><textarea id="fresh-note" style="min-height:60px" placeholder="For example: more on exam preparation this year, and warmer openings."></textarea></li>' +
      '<li><b>Copy the prompt and paste it into an AI chatbot.</b><div class="row" style="margin-top:6px"><button type="button" class="btn step small" data-action="freshCopy">Copy the prompt</button></div>' +
      '<details style="margin-top:6px"><summary class="small">See the prompt</summary><pre class="prompt" id="freshText">' + esc(freshPrompt(b, (S.drafts || {})['fresh-note'])) + '</pre></details></li>' +
      '<li><b>Paste its whole reply here.</b><textarea id="fresh-reply" style="min-height:80px;margin-top:6px" aria-label="The chatbot\'s reply"></textarea>' +
      '<div class="row" style="margin-top:6px"><button type="button" class="btn step small" data-action="freshAdd">Add as a new bank</button><button type="button" class="btn ghost small" data-action="freshOpen">Close</button></div></li></ol></div>';
  }
  function xRefreshAll() {
    var b = exploreBank(); if (!b) return;
    [].forEach.call(document.querySelectorAll('[data-prev]'), function (t) {
      var el = document.getElementById(t.dataset.prev); if (!el) return;
      var cat = t.dataset.ci != null ? b.categories[+t.dataset.ci] : null;
      el.innerHTML = xRead(cat, t.value, !!t.dataset.whole);
    });
  }

  // ── Drafts and addresses ──────────────────────────────────────────────────
  // Unsubmitted typing is kept as a draft (S.drafts, by element id), so switching tabs or a redraw never wipes it.
  // Boxes that already save themselves (bank wording, comments, preambles, builder settings) are left alone.
  function isDraftable(el) {
    return !!(el && el.id && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !/^(file|checkbox|radio|search)$/.test(el.type) &&
      !el.dataset.bind && !el.dataset.xbind && !el.dataset.ta && !el.dataset.bindcls && !el.dataset.onchange &&
      el.id !== 'x-name' && el.id.indexOf('own-') !== 0);
  }
  function keepDraft(el) { S.drafts = S.drafts || {}; if (el.value) S.drafts[el.id] = el.value; else delete S.drafts[el.id]; save(true); }
  function dropDraft() { if (!S.drafts) return; for (var i = 0; i < arguments.length; i++) delete S.drafts[arguments[i]]; }
  function restoreDrafts() {
    var d = S.drafts || {};
    Object.keys(d).forEach(function (id) { var el = document.getElementById(id); if (el && isDraftable(el) && !el.value) el.value = d[id]; });
  }
  // Each tab has its own address (#class, #students, #comments, #banks, #welcome), so Back and Forward move between tabs.
  var STEPS = ['welcome', 'class', 'students', 'comments', 'banks'];
  function syncHash(push) {
    var h = '#' + S.step; if (location.hash === h) return;
    try { if (push) history.pushState(null, '', h); else history.replaceState(null, '', h); } catch (e) { /* file:// and sandboxed previews */ }
  }
  function fromHash() {
    var h = location.hash.slice(1);
    if (STEPS.indexOf(h) < 0 || (h === S.step && !UI.editBank)) return;
    S.step = h; UI.editBank = null; save(true); render(); window.scrollTo(0, 0);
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
    else if (S.step === 'banks') html = viewBanks();
    else html = msgHTML() + viewWelcome();
    app.innerHTML = html;
    if (S.step === 'comments' && S.students.some(hasComment)) loadGoogle(); // so the sign-in pop-up opens straight from the click
    if (S.step === 'students') {
      if (S.students.length && !studentById(S.selected)) S.selected = (visibleStudents()[0] || sortedStudents(S.students)[0] || {}).id || null;
      renderList(); renderDetail();
    }
    if (S.step === 'class' && UI.editBank) renderBankCheck();
    restoreDrafts();
  }
  function go(step) { S.step = step; UI.editBank = null; save(true); syncHash(true); render(); window.scrollTo(0, 0); }

  // ── Actions ────────────────────────────────────────────────────────────────
  // A left-empty Class box gets a name no class is using yet (CLASS 1, CLASS 2...), so two pastes never merge by accident.
  function freshClassName() {
    var used = classCodes(), n = 1;
    while (used.indexOf('CLASS ' + n) >= 0) n++;
    return 'CLASS ' + n;
  }
  function addStudentsFrom(text, defcls, defblock) {
    var autoName = !String(defcls || '').trim() ? freshClassName() : null;
    var r = E.parseStudents(text, autoName || defcls, defblock);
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
    var autoUsed = autoName && r.students.some(function (x) { return x.cls === up(autoName); });
    UI.msg = { t: 'ok', m: 'Added ' + plural(added, 'student', 'students') + (kept ? ' (' + kept + ' already in the list, ticks kept)' : '') + (hadSample ? '. The made-up students were removed.' : '.') +
      (autoUsed ? ' They are in a class called ' + up(autoName) + ', because the Class box was empty. Rename it under "Your classes".' : '') };
  }

  // The JSON in a chatbot's reply, with or without code fences and chat around it; null if there is none.
  function parseReply(text) {
    var t = String(text || '').replace(/```[a-zA-Z]*/g, '').trim();
    var a = t.search(/[\[{]/), z = Math.max(t.lastIndexOf(']'), t.lastIndexOf('}'));
    if (a >= 0 && z > a) t = t.slice(a, z + 1);
    try { return JSON.parse(t); } catch (e) { return null; }
  }
  function importBanks(text) {
    var parsed = parseReply(text);
    if (!parsed) { UI.msg = { t: 'bad', m: 'That does not look like the chatbot\'s reply. Copy its whole reply: the part that matters starts with [ or {.' }; return; }
    var arr = Array.isArray(parsed) ? parsed : [parsed], names = [], converted = 0, skipped = 0, used = [];
    arr.forEach(function (entry) {
      var src = entry;
      if (E.isV2(entry)) { src = E.convertV2(entry); converted++; }
      else if (!entry || !Array.isArray(entry.categories)) { skipped++; return; }
      var n = E.normaliseBank(src); n.id = uid('b_');
      S.banks.push(n); names.push(n.meta.subject_label);
      n.class_codes.map(up).forEach(function (code) { if (S.classes[code]) { S.classes[code].bankId = n.id; used.push(code); } });
    });
    if (!names.length) { UI.msg = { t: 'bad', m: 'I could not find any banks in that file.' }; return; }
    UI.msg = { t: converted ? 'warn' : 'ok', m: 'Added: ' + names.join(', ') + '.' + (converted ? ' ' + plural(converted, 'bank was', 'banks were') + ' converted from the old format. Its opening sentences for each quality came across too; open Banks to check the result.' : '') + (skipped ? ' ' + skipped + ' entries were skipped.' : '') +
      (used.length ? ' Now used by ' + used.join(', ') + '.' : ' Choose which class uses it under "Your classes".') };
  }

  // ── Bank builder: choose categories and comment types, then an AI chatbot writes the wording ──
  // Skill lists for the two skill categories. FMW comes from Sam's FMW skills sequencing work (/fmwskills,
  // skills-overview.md threads); IB Economics and Business Management share one list. US spelling, as in Sam's reports.
  var SKILL_SETS = {
    ib: { label: 'IB Economics and Business Management', types: ['Precise definitions', 'Drawing and explaining diagrams', 'Step-by-step reasoning', 'Applying theory to cases', 'Using data and evidence', 'Explaining why evidence matters', 'Real-world examples', 'Calculations', 'Evaluation and judgment', 'Answering the question asked', 'Structuring extended responses', 'Time management in exams', 'Independent research (IA)'] },
    fmw: { label: 'FMW (Grade 9 history)', types: ['Finding evidence', 'Evaluating sources', 'Analyzing images and media', 'Multiple perspectives', 'Cause and consequence', 'Chronology', 'Building an argument', 'Designing research questions', 'Citing sources', 'Communicating ideas', 'Reflecting on own work', 'Managing a project', 'Using AI tools responsibly'] },
    general: { label: 'General', types: ['Research', 'Writing', 'Discussion', 'Problem-solving', 'Organization', 'Using feedback'] }
  };
  function guessSkillSet(cls) {
    cls = up(cls);
    if (/FMW|HIST/.test(cls)) return 'fmw';
    if (/ECON|BUS|BM|IB/.test(cls)) return 'ib';
    return null;
  }
  function skillTypes(set, keepCustom) {
    var ids = [];
    return SKILL_SETS[set].types.map(function (l) { var id = freshId(l, ids); ids.push(id); return { id: id, label: l, on: true, custom: false }; })
      .concat((keepCustom || []).filter(function (t) { return t.custom; }));
  }
  // Adds "Skill strengths" (after Standout qualities) and "Skills to develop" (before Next steps) if missing.
  function ensureSkillCats(B) {
    B.skillSet = B.skillSet || guessSkillSet(B.cls || '') || 'ib';
    var has = function (id) { return B.cats.some(function (c) { return c.id === id; }); };
    var at = function (id) { for (var i = 0; i < B.cats.length; i++) if (B.cats[i].id === id) return i; return -1; };
    if (!has('skill_strengths')) {
      var i1 = at('strengths'); i1 = i1 < 0 ? B.cats.length : i1 + 1;
      B.cats.splice(i1, 0, { id: 'skill_strengths', label: 'Skill strengths', select: 'many', max: 2, mode: 'list', drop: 7, lead: '[THEIR_CAP] strongest skills include', tail: '', on: true, custom: false, skills: true, types: skillTypes(B.skillSet) });
    }
    if (!has('skill_develop')) {
      var i2 = at('steps'); i2 = i2 < 0 ? B.cats.length : i2;
      B.cats.splice(i2, 0, { id: 'skill_develop', label: 'Skills to develop', select: 'many', max: 2, mode: 'list', drop: 5, lead: '[NAME] is now developing', tail: '', on: true, custom: false, skills: true, types: skillTypes(B.skillSet) });
    }
    return B;
  }
  function setSkillSet(B, set) {
    B.skillSet = set;
    B.cats.forEach(function (c) { if (c.skills) c.types = skillTypes(set, c.types); });
  }
  function builderFrom(bank) {
    return { cls: '', target: 500, cats: (bank ? bank.categories : []).filter(function (c) { return !c.custom; }).map(function (c) {
      return { id: c.id, label: c.label, select: c.select, max: c.max, mode: c.mode, drop: c.drop, lead: c.lead || '', tail: c.tail || '', on: true, custom: false,
        types: c.options.filter(function (o) { return !o.off; }).map(function (o) { return { id: o.id, label: o.label, on: true, custom: false }; }) };
    }) };
  }
  function builder() { if (!S.builder || !S.builder.cats) S.builder = builderFrom(defaultBank()); return ensureSkillCats(S.builder); }
  function freshId(label, taken) { var id = E.slug(label), base = id, n = 2; while (taken.indexOf(id) >= 0) id = base + '_' + n++; return id; }
  function builderCats() {
    return builder().cats.filter(function (c) { return c.on && c.types.some(function (t) { return t.on; }); });
  }
  function builderSkeleton() {
    var B = builder(), target = Number(B.target) > 0 ? Math.round(Number(B.target)) : 500;
    var chosen = builderCats(), opener = chosen.filter(function (c) { return c.mode === 'first'; })[0];
    var blended = chosen.some(function (c) { return c.id === 'strengths' && c.mode === 'list'; });
    var cats = chosen.map(function (c) {
      var types = c.types.filter(function (t) { return t.on; });
      var o = { id: c.id, label: c.label, select: c.select };
      if (c.select === 'many') o.max = Math.min(c.max || 3, types.length);
      o.mode = c.mode; o.drop = c.drop; o.group = E.groupOf(c, { categories: chosen });
      if (c.mode === 'list') {
        o.lead = c.lead || '[NAME] would benefit from'; if (c.tail) o.tail = c.tail;
        if (opener && c.id === 'strengths') { o.blend_into = opener.id; o.blend_join = 'and has shown'; }
        else o.leads = ['', ''];
      }
      if (c.mode === 'first' && c.select === 'many') o.combos = {};
      o.options = types.map(function (t) {
        var x = { id: t.id, label: t.label, text: '' };
        if (blended && opener && c.id === opener.id) x.short = '';
        if (c.mode === 'sentences') x.alts = [''];
        return x;
      });
      return o;
    });
    var cls = up(B.cls || B.subject || '');
    var bank = { class_codes: cls ? [cls] : [], meta: { version: '3', subject_label: '', skills_phrase: '', max_chars: target }, categories: cats };
    return bank;
  }
  function builderPrompt() {
    var B = builder(), sk = builderSkeleton(), target = sk.meta.max_chars;
    var firstMany = sk.categories.filter(function (c) { return c.combos; }).map(function (c) { return '"' + c.label + '"'; });
    var opener = sk.categories.filter(function (c) { return c.mode === 'first'; })[0];
    var skillCats = sk.categories.filter(function (c) { return c.id === 'skill_strengths' || c.id === 'skill_develop'; });
    var joined = sk.categories.filter(function (c) { return c.blend_into; })[0];
    var opening = joined && sk.categories.filter(function (c) { return c.id === joined.blend_into; })[0];
    var skillNote = '';
    if (skillCats.length) {
      var ex = skillCats[0].options.slice(0, 2).map(function (o) { return '"' + o.label + '"'; }).join(' and ');
      skillNote = '- ' + skillCats.map(function (c) { return '"' + c.label + '"'; }).join(' and ') + ': the options are skills I have already chosen (for example ' + ex + '). ' +
        'For each, write a short phrase that names the skill in this subject\'s terms, so it reads naturally after the lead' +
        (skillCats.length > 1 ? ' ("' + skillCats.map(function (c) { return c.lead; }).join('" and "') + '")' : ' ("' + skillCats[0].lead + '")') +
        '. Strengths are things done well; skills to develop are framed as growth, not weakness. Keep each phrase to 3 to 8 words.\n';
    }
    return 'I am a teacher writing end-of-term report comments. Please write the wording for my comment bank.\n\n' +
      (up(B.cls || B.subject) ? 'This bank is for my class "' + up(B.cls || B.subject) + '". If that is a code rather than a subject name, ask me what the subject is first.' : 'First ask me which subject this is for.') +
      ' Then offer to match my style if I paste two or three of my own past report comments. Ask me nothing else: everything else you need is below.\n\n' +
      'Fill in the JSON below. Write the wording for every option, and fill in "subject_label" (the subject name) and "skills_phrase" (4 to 8 words on the skills this subject builds, for example "economic analysis and evaluation"; it fills [SUBJECT_SKILLS]). ' +
      'Keep every category, option, id, label, class code and setting exactly as given: do not add, remove, rename or reorder anything. You may reword "lead" and "tail" to suit the style.\n\n' +
      'How the text is used:\n' +
      '- mode "sentences": each ticked option is its own full sentence.\n' +
      '- mode "list": options are short phrases joined into one sentence after "lead" (and before "tail"), for example "[NAME] would benefit from reading widely and preparing before each class." List phrases have no full stop.\n' +
      '- mode "first": only one option is used, so each is a full sentence.\n' +
      skillNote +
      (firstMany.length ? '- For ' + firstMany.join(', ') + ', also fill "combos": one sentence for each pair of options ticked together, keyed by the two ids in alphabetical order joined with + (for example "group+quiet").\n' : '') +
      '- Order: a comment has two parts, effort and class disposition ("group": "class") and academic performance ("group": "academic"). Either part can come first, so no sentence may refer to another one ("this", "also", "as well"). ' +
        (opener ? 'Start every sentence in "' + opener.label + '" with "[NAME] has" or "[NAME] was". ' : '') + 'In the academic part, start with [THEIR_CAP] or [THEY_CAP], not [NAME].\n' +
      (joined ? '- "short" in "' + opening.label + '": the same idea as "text" cut to its first clause, with no full stop, for example "[NAME] has been quiet and focused". The tool joins a choice from "' + joined.label + '" on to it with "blend_join", giving "[NAME] has been quiet and focused, and has shown careful thinking." ' +
        'Reword "blend_join" if needed so every "short" + "blend_join" + "' + joined.label + '" phrase reads as one correct sentence in the same tense.\n' : '') +
      '- "alts" and "leads": other versions with the same meaning as "text" and "lead", but built from different words and, where you can, starting with a different word. The tool picks whichever version repeats least in each comment. Fill every one. The phrases in a list must read correctly after its "lead" and after each of its "leads".\n' +
      '\nAvoid repeats. The sentences from different categories sit side by side in one comment, so:\n' +
      '- Give each category its own words. Do not reuse a key word or its family (steady, steadier, steadily) in two categories, or twice in one sentence. Words to watch: ideas, work, class, effort, progress, understanding, engage, consistent, confidence, help.\n' +
      '- Do not make the same point in two categories, for example enthusiasm in both the opening and a quality.\n' +
      '- Use "would benefit from" in one category only.\n' +
      '- No filler endings such as "This will help [THEM] improve" or "enriching [THEIR] engagement with the subject".\n' +
      '- Before you finish, build three sample comments with different choices, look for repeated words, and fix the wording that caused them. Do not show me the samples.\n' +
      '\nLength: a typical comment has one option ticked in every category and two options ticked in one category. That typical comment must be no longer than ' + target +
      ' characters, including the student\'s name. Aim for about ' + Math.round(target * 0.9) + ', and check the longest options against this before you finish.\n\n' +
      'Placeholders: [NAME] [THEY] [THEY_CAP] [THEIR] [THEIR_CAP] [THEM] [SUBJECT_SKILLS]. Students may be he, she or they, so never write he, she, his or her. ' +
      'Every sentence starts with [NAME] or a _CAP placeholder (never [THEIR], [THEY] or [THEM]) and ends with a full stop. ' +
      'After [THEY] or [THEY_CAP], use verbs that read correctly for he, she and they alike: "will", "can", "would", or the past tense ("[THEY_CAP] showed"), never "are", "have" or a present-tense verb like "needs".\n\n' +
      'Style: warm and strengths-based; frame weaknesses as next steps, never "is distracted" or "needs to try harder". Across a whole comment the name should appear 2 or 3 times, and consecutive sentences should not both start with the name. Use US spelling (for example "analyze", "organize"). No em dashes: use commas, semicolons or new sentences.\n\n' +
      'Output only the completed JSON in one code block.\n\n' + JSON.stringify(sk, null, 2);
  }
  function builderHTML(codes) {
    var B = builder(), h = '';
    h += '<details class="card" id="builder"' + (UI.builderOpen ? ' open' : '') + '><summary>Make a comment bank with an AI chatbot</summary>' +
      '<p class="muted">Choose the categories, and the types of comment in each. The chatbot writes wording for exactly these, and when you paste its reply back, the buttons in step 2 come from what it wrote.</p><ol class="steps">';
    h += '<li><div class="grid2"><div><label class="f" for="b-cls">Class</label><input id="b-cls" type="text" list="b-cls-list" data-onchange="bSet" data-k="cls" value="' + esc(B.cls || B.subject || '') + '" placeholder="e.g. ECON">' +
      '<datalist id="b-cls-list">' + codes.map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist>' +
      '<p class="small muted" style="margin:4px 0 0">This class uses the bank when you paste it back.</p></div>' +
      '<div><label class="f" for="b-target">Longest a typical comment should be (characters)</label><input id="b-target" type="number" min="150" step="10" data-onchange="bSet" data-k="target" value="' + esc(B.target) + '"></div></div>' +
      '<p class="small muted" style="margin:4px 0 0">A typical comment has one choice ticked in every category, and two in one category.</p>' +
      '<div class="row" style="margin-top:8px"><label class="f" for="b-skills" style="margin:0">Skills for</label><select id="b-skills" class="inline" style="width:auto" data-onchange="bSkillSet">' +
      Object.keys(SKILL_SETS).map(function (k) { return '<option value="' + k + '"' + (B.skillSet === k ? ' selected' : '') + '>' + esc(SKILL_SETS[k].label) + '</option>'; }).join('') +
      '</select><span class="small muted">fills "Skill strengths" and "Skills to develop"</span></div></li>';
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

  // ── Google: sign in, back up to Drive, export to a Google Doc ──────────────
  // Google Identity Services (accounts.google.com/gsi/client), not Firebase: nothing is recorded on any server of Sam's.
  // The access token lives in memory only. Scope drive.file: the app can see only files it created itself.
  // CLIENT_ID is the OAuth web client ID from Google Cloud (Sam's project), with https://unisam.nz as an authorised
  // JavaScript origin. It is public, not a secret. Until it is filled in, sign-in says it is not set up yet.
  var CLIENT_ID = window.RCG_GOOGLE_CLIENT_ID || '';
  var SCOPE = 'https://www.googleapis.com/auth/drive.file';
  var G = { lib: null, token: null, tokenAt: 0, email: null, busy: false, files: null };
  var DRIVE = 'https://www.googleapis.com';
  function loadGoogle() {
    if (G.lib) return G.lib;
    G.lib = new Promise(function (res, rej) {
      if (window.google && google.accounts && google.accounts.oauth2) return res();
      var sc = document.createElement('script');
      sc.src = window.RCG_GIS_SRC || 'https://accounts.google.com/gsi/client'; sc.async = true;
      sc.onload = function () { res(); }; sc.onerror = function () { rej(new Error('Failed to fetch')); };
      document.head.appendChild(sc);
    });
    G.lib.catch(function () { G.lib = null; });
    return G.lib;
  }
  function gSignIn() {
    if (!CLIENT_ID) return Promise.reject({ code: 'no-client' });
    return loadGoogle().then(function () {
      return new Promise(function (res, rej) {
        var tc = google.accounts.oauth2.initTokenClient({
          client_id: CLIENT_ID, scope: SCOPE,
          callback: function (r) {
            if (r && r.access_token) { G.token = r.access_token; G.tokenAt = Date.now(); res(); }
            else rej({ code: (r && r.error) || 'denied' });
          },
          error_callback: function (e) { rej({ code: (e && e.type) || 'popup_failed_to_open' }); }
        });
        tc.requestAccessToken({ prompt: G.email ? '' : 'select_account' });
      });
    }).then(function () {
      return gFetch(DRIVE + '/drive/v3/about?fields=user(emailAddress)').then(function (r) { return r.json(); })
        .then(function (j) { G.email = (j.user && j.user.emailAddress) || 'your Google account'; }, function () { G.email = 'your Google account'; });
    });
  }
  function gReady() { return (G.token && Date.now() - G.tokenAt < 50 * 60 * 1000) ? Promise.resolve() : gSignIn(); }
  function gFetch(url, opts) {
    opts = opts || {}; opts.headers = opts.headers || {}; opts.headers.Authorization = 'Bearer ' + G.token;
    return fetch(url, opts).then(function (r) {
      if (r.status === 401) { G.token = null; throw new Error('expired'); }
      if (!r.ok) return r.text().then(function (t) { var e = new Error('drive ' + r.status); e.body = t; e.status = r.status; throw e; });
      return r;
    });
  }
  function multipart(meta, body, type) {
    var bd = 'rcg2' + Math.random().toString(36).slice(2);
    return { type: 'multipart/related; boundary=' + bd,
      body: '--' + bd + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(meta) + '\r\n--' + bd + '\r\nContent-Type: ' + type + '\r\n\r\n' + body + '\r\n--' + bd + '--' };
  }
  function gErr(e) {
    var code = (e && e.code) || '', m = (e && e.message) || '';
    if (code === 'no-client') return 'Google sign-in is not switched on for this site yet.';
    if (code === 'popup_failed_to_open') return 'Your browser blocked the Google sign-in window. Allow pop-ups for this site and try again.';
    if (code === 'popup_closed') return 'Sign-in was cancelled.';
    if (code === 'access_denied') return 'Google sign-in was not allowed, so nothing was saved to Google.';
    if (code === 'invalid_client' || code === 'idpiframe_initialization_failed') return 'Google sign-in is not set up for this web address yet.';
    if (m === 'expired') return 'Your Google sign-in timed out. Try again and sign in when asked.';
    if (m === 'not-a-backup') return 'That Drive file is not a backup from this tool, so nothing was changed.';
    if (e && e.status === 403) return 'Google Drive refused the request. Drive may not be switched on for this app yet, or your school account may not allow it.';
    if (/Failed to fetch|import/i.test(m)) return 'Could not reach Google. Check your connection and try again.';
    return 'Something went wrong with Google' + (code || (e && e.status) ? ' (' + (code || e.status) + ')' : '') + '.';
  }
  function gRun(btn, work, after) {
    if (G.busy) return; G.busy = true; if (btn) btn.textContent = 'Working...';
    var p; try { p = gReady().then(work); } catch (e) { p = Promise.reject(e); }
    p.then(function (m) { if (m) UI.msg = { t: 'ok', m: m }; }, function (e) { UI.msg = { t: 'bad', m: gErr(e) }; })
      .then(function () { G.busy = false; if (after) after(); save(true); render(); });
  }
  function backupJSON() { return JSON.stringify({ app: 'rcg2', v: 1, state: S }, null, 2); }
  // While signed in, every change is copied to the Drive backup a few seconds later (unless switched off).
  // The sign-in lasts about an hour; after that, changes stay in this browser until the teacher signs in again.
  var SYNC_MS = window.RCG_SYNC_MS || 8000, syncT = null;
  function tokenLive() { return !!G.token && Date.now() - G.tokenAt < 50 * 60 * 1000; }
  function scheduleDriveSync() {
    if (!tokenLive() || S.autoDrive === false) return;
    clearTimeout(syncT);
    syncT = setTimeout(function () {
      if (!tokenLive()) return;
      if (G.busy) { scheduleDriveSync(); return; }
      G.busy = true;
      driveSave().then(function () { G.lastSync = Date.now(); G.syncErr = null; }, function (e) { G.syncErr = gErr(e); })
        .then(function () { G.busy = false; save(true); });
    }, SYNC_MS);
  }
  function driveSave() {
    var meta = { name: 'Report comments backup.json', mimeType: 'application/json', appProperties: { rcg2: 'backup' } };
    var create = function () {
      var mp = multipart(meta, backupJSON(), 'application/json');
      return gFetch(DRIVE + '/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime', { method: 'POST', headers: { 'Content-Type': mp.type }, body: mp.body });
    };
    var p;
    if (S.driveFileId) {
      var mp = multipart({ name: meta.name }, backupJSON(), 'application/json');
      p = gFetch(DRIVE + '/upload/drive/v3/files/' + encodeURIComponent(S.driveFileId) + '?uploadType=multipart&fields=id,modifiedTime', { method: 'PATCH', headers: { 'Content-Type': mp.type }, body: mp.body })
        .catch(function (e) { if (e.status === 404) return create(); throw e; });
    } else p = create();
    return p.then(function (r) { return r.json(); }).then(function (f) {
      S.driveFileId = f.id; S.lastBackup = Date.now(); S.dirty = false; S.lastDriveSave = Date.now();
      return 'Saved to your Google Drive as "Report comments backup.json".';
    });
  }
  function driveList() {
    var q = encodeURIComponent("appProperties has { key='rcg2' and value='backup' } and trashed=false");
    return gFetch(DRIVE + '/drive/v3/files?q=' + q + '&orderBy=modifiedTime%20desc&pageSize=10&fields=files(id,name,modifiedTime)')
      .then(function (r) { return r.json(); }).then(function (j) {
        G.files = j.files || [];
        return G.files.length ? '' : 'There are no backups from this tool in your Google Drive yet.';
      });
  }
  function driveRestore(id) {
    return gFetch(DRIVE + '/drive/v3/files/' + encodeURIComponent(id) + '?alt=media').then(function (r) { return r.json(); }).then(function (o) {
      if (!restoreState(o)) throw new Error('not-a-backup');
      S.driveFileId = id;
      return 'Restored from your Google Drive backup.';
    });
  }
  function restoreState(o) {
    if (!o || o.app !== 'rcg2' || !o.state || !o.state.students) return false;
    S = o.state; seedBanks(); Object.keys(S.classes).forEach(function (k) { S.classes[k].hidden = []; });
    S.dirty = false; S.lastBackup = S.lastBackup || Date.now();
    return true;
  }
  function docHTML() {
    var out = '<h1>Report comments</h1><p>' + esc(new Date().toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })) + '</p>', last = '';
    sortedStudents(S.students).filter(hasComment).forEach(function (st) {
      var g = st.cls + (st.block ? ' block ' + st.block : '');
      if (g !== last) { out += '<h2>' + esc(g) + '</h2>'; last = g; }
      out += '<p><b>' + esc(st.first + ' ' + st.last) + '</b></p><p>' + esc(fullText(st)) + '</p>';
    });
    return '<html><head><meta charset="utf-8"></head><body>' + out + '</body></html>';
  }
  function exportDoc() {
    var meta = { name: 'Report comments ' + new Date().toISOString().slice(0, 10), mimeType: 'application/vnd.google-apps.document' };
    var mp = multipart(meta, docHTML(), 'text/html; charset=UTF-8');
    return gFetch(DRIVE + '/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink', { method: 'POST', headers: { 'Content-Type': mp.type }, body: mp.body })
      .then(function (r) { return r.json(); }).then(function (f) {
        UI.docLink = f.webViewLink || ('https://docs.google.com/document/d/' + f.id + '/edit');
        return 'Exported ' + plural(S.students.filter(hasComment).length, 'comment', 'comments') + ' to a new Google Doc in your Drive.';
      });
  }
  function backupPanelHTML() {
    var day = function (t) { return new Date(t).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };
    var state = !S.lastBackup ? 'No backup yet.' : S.dirty ? 'Changes since your last backup (' + day(S.lastBackup) + ').' : 'Backed up ' + day(S.lastBackup) + '.';
    var h = '<div class="bpanel"><div class="bphead"><b>Backup</b> <span class="muted">Your work saves itself in this browser. ' + esc(state) + '</span>' +
      '<button type="button" class="btn ghost small" data-action="backupMenu">Close</button></div><div class="bpcols">' +
      '<div><h3>This computer</h3><p class="small muted">A backup file in your Downloads folder.</p><div class="row">' +
      '<button type="button" class="btn step small" style="--step:var(--masthead)" data-action="backup">Download backup file</button>' +
      '<label class="btn ghost small" style="cursor:pointer">Restore from a file<input type="file" accept=".json" data-onchange="restoreFile" hidden></label></div></div>' +
      '<div><h3>Google Drive</h3>';
    if (!G.email) {
      h += '<p class="small muted">Saves a backup file to your own Google Drive, so you can pick up on another computer. This tool can only see files it made.</p>' +
        '<button type="button" class="btn ghost small" data-action="gSignIn">Sign in with Google</button>';
    } else {
      var tm = function (t) { return new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); };
      h += '<p class="small muted">Signed in as ' + esc(G.email) + '. <button type="button" class="linkish" data-action="gSignOut">Sign out</button></p>' +
        (tokenLive() ? '' : '<div class="notice warn small">Your Google sign-in has timed out, so changes are only in this browser. <button type="button" class="btn small ghost" data-action="gSignIn">Sign in again</button></div>') +
        '<label class="check small" style="margin-bottom:6px"><input type="checkbox" data-onchange="autoDrive"' + (S.autoDrive === false ? '' : ' checked') + '> Save to Google Drive automatically after each change</label>' +
        (G.syncErr ? '<div class="notice bad small">' + esc(G.syncErr) + '</div>' : (G.lastSync ? '<p class="small" style="color:var(--ok);margin:0 0 6px"><b>Saved to Google Drive at ' + tm(G.lastSync) + '</b></p>' : '')) +
        '<div class="row">' +
        '<button type="button" class="btn step small" style="--step:var(--masthead)" data-action="gSave">Save to Google Drive</button>' +
        '<button type="button" class="btn ghost small" data-action="gList">Restore from Google Drive</button></div>';
      if (G.files && G.files.length) h += '<ul class="dlist">' + G.files.map(function (f) {
        return '<li>' + esc(f.name) + ', ' + esc(day(Date.parse(f.modifiedTime))) + ' <button type="button" class="btn ghost small" data-action="gRestore" data-id="' + esc(f.id) + '">Restore this</button></li>';
      }).join('') + '</ul>';
    }
    return h + '</div></div></div>';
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
    backupMenu: function () { UI.backupOpen = !UI.backupOpen; if (UI.backupOpen) loadGoogle(); renderNav(); renderStatus(); },
    gSignIn: function (t) { gRun(t, function () { return 'Signed in to Google as ' + G.email + '. Changes now save to your Drive automatically.'; }, function () { if (S.dirty || !S.driveFileId) { S.dirty = true; scheduleDriveSync(); } }); },
    gSignOut: function () {
      if (G.token && window.google && google.accounts && google.accounts.oauth2) google.accounts.oauth2.revoke(G.token, function () {});
      G.token = null; G.email = null; G.files = null;
      render();
    },
    gSave: function (t) { gRun(t, driveSave); },
    gList: function (t) { gRun(t, driveList); },
    gRestore: function (t) { var id = t.dataset.id; gRun(t, function () { return driveRestore(id); }, function () { G.files = null; }); },
    gExportDoc: function (t) {
      if (!S.students.some(hasComment)) { UI.msg = { t: 'warn', m: 'There are no comments to export yet.' }; render(); return; }
      UI.docLink = null; gRun(t, exportDoc);
    },
    explore: function (t) { UI.exploreBank = t.dataset.id; go('banks'); },
    xG: function (t) { UI.xG = t.dataset.g; [].forEach.call(document.querySelectorAll('[data-action=xG]'), function (b) { b.setAttribute('aria-pressed', b.dataset.g === UI.xG); }); xRefreshAll(); },
    xAddOpt: function (t) { exploreBank().categories[+t.dataset.i].options.push({ id: uid('o_'), label: 'New choice', text: '' }); save(); render(); },
    xToggle: function (t) {
      var o = exploreBank().categories[+t.dataset.i].options[+t.dataset.j];
      if (o.off) delete o.off; else o.off = true;
      save(); xRedraw('[data-action=xToggle][data-i="' + t.dataset.i + '"][data-j="' + t.dataset.j + '"]');
    },
    xMove: function (t) {
      var os = exploreBank().categories[+t.dataset.i].options, i = +t.dataset.j, j = i + (+t.dataset.d);
      if (j < 0 || j >= os.length) return; var x = os[i]; os[i] = os[j]; os[j] = x;
      save(); xRedraw('[data-action=xMove][data-i="' + t.dataset.i + '"][data-j="' + j + '"][data-d="' + t.dataset.d + '"]');
    },
    freshOpen: function () { UI.fresh = !UI.fresh; render(); },
    freshCopy: function (t) {
      copyText(freshPrompt(exploreBank(), ($('#fresh-note') || {}).value)).then(function () { flash(t, 'Copied'); }, function () { flash(t, 'Could not copy: open "See the prompt" and copy it from there'); });
    },
    freshAdd: function () {
      var b = exploreBank(), r = freshMerge(b, $('#fresh-reply').value);
      if (!r) { UI.msg = { t: 'bad', m: 'That does not look like the chatbot\'s reply. Copy its whole reply: the part that matters starts with {.' }; render(); window.scrollTo(0, 0); return; }
      if (!r.changed) { UI.msg = { t: 'bad', m: 'I could not match that reply to this bank, so nothing was added. Check that it came from this bank\'s prompt.' }; render(); window.scrollTo(0, 0); return; }
      S.banks.push(r.bank); UI.exploreBank = r.bank.id; UI.fresh = false; dropDraft('fresh-reply', 'fresh-note');
      UI.msg = { t: r.missed ? 'warn' : 'ok', m: 'Added "' + r.bank.meta.subject_label + '" beside the old one, with the same buttons. ' + (r.missed ? plural(r.missed, 'button was', 'buttons were') + ' missing from the reply and kept the old wording. ' : '') + 'Read it through below, then choose it for a class in step 1. Ticks carry over.' };
      save(); render(); window.scrollTo(0, 0);
    },
    xDelOpt: function (t) {
      var b = exploreBank(), cat = b.categories[+t.dataset.i], o = cat.options[+t.dataset.j];
      var n = S.students.filter(function (s) { return bankFor(s.cls) === b && (s.picks[cat.id] || []).indexOf(o.id) >= 0; }).length;
      if (!confirmClick(t, 'xdel' + t.dataset.i + '_' + t.dataset.j)) { if (n) t.textContent = 'Ticked for ' + plural(n, 'student', 'students') + ', whose comments would lose it. Click again to delete, or switch it off instead'; return; }
      exploreBank().categories[+t.dataset.i].options.splice(+t.dataset.j, 1); save(); render();
    },
    makeBankFor: function (t) {
      var code = t.dataset.cls, B = builder();
      B.cls = code; delete B.subject; if (guessSkillSet(code)) setSkillSet(B, guessSkillSet(code)); UI.builderOpen = true; save(); render();
      var el = $('#builder'); if (el) el.scrollIntoView({ block: 'start' });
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
      if (UI.msg && UI.msg.t === 'ok') dropDraft('paste');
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
    addBankPaste: function () { importBanks($('#bankpaste').value); if (UI.msg && UI.msg.t !== 'bad') dropDraft('bankpaste'); UI.builderOpen = true; save(); render(); },
    copyPrompt: function (t) {
      if (!builderCats().length) { UI.msg = { t: 'warn', m: 'Tick at least one category and comment type first.' }; UI.builderOpen = true; render(); return; }
      copyText(builderPrompt()).then(function () { flash(t, 'Copied'); }, function () { flash(t, 'Could not copy: open "See the prompt" and copy it from there'); });
    },
    bAddType: function (t) {
      var c = builder().cats[+t.dataset.i], inp = $('#bnew-' + t.dataset.i), names = (inp ? inp.value : '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
      UI.builderOpen = true;
      if (!names.length) { UI.msg = { t: 'warn', m: 'Type the name of the comment type first, for example Leadership.' }; render(); return; }
      names.forEach(function (nm) { c.types.push({ id: freshId(nm, c.types.map(function (x) { return x.id; })), label: nm, on: true, custom: true }); });
      dropDraft('bnew-' + t.dataset.i); save(); render(); var nx = $('#bnew-' + t.dataset.i); if (nx) nx.focus();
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
      B.cats.push(c); dropDraft('bnewcat', 'bnewtypes', 'bnewsel'); save(); render();
    },
    bDelCat: function (t) {
      if (!confirmClick(t, 'bdelcat' + t.dataset.i)) return;
      builder().cats.splice(+t.dataset.i, 1); UI.builderOpen = true; save(); render();
    },
    bReset: function (t) {
      if (!confirmClick(t, 'breset')) return;
      var keepCls = builder().cls; S.builder = ensureSkillCats(builderFrom(defaultBank())); S.builder.cls = keepCls || ''; if (keepCls && guessSkillSet(keepCls)) setSkillSet(S.builder, guessSkillSet(keepCls)); UI.builderOpen = true; save(); render();
    },
    backup: function () {
      S.lastBackup = Date.now(); S.dirty = false; save(true);
      download('report-comments-backup-' + new Date().toISOString().slice(0, 10) + '.json', backupJSON());
    },
    renameClass: function (t) {
      var old = t.dataset.cls, inp = document.getElementById('rename-' + E.slug(old)), nu = up(inp ? inp.value : '');
      if (!nu) { UI.msg = { t: 'warn', m: 'Type the new name for ' + old + ' first.' }; render(); return; }
      if (nu === old) return;
      if (classCodes().indexOf(nu) >= 0) { UI.msg = { t: 'warn', m: nu + ' is already a class. Pick a name no other class uses.' }; render(); return; }
      S.students.forEach(function (st) {
        if (st.cls !== old) return;
        var wasSel = S.selected === st.id;
        st.cls = nu; st.id = E.studentId(st.first, st.last, nu, st.block);
        if (wasSel) S.selected = st.id;
      });
      S.classes[nu] = S.classes[old]; delete S.classes[old];
      dropDraft('rename-' + E.slug(old));
      UI.msg = { t: 'ok', m: old + ' is now called ' + nu + '. Its students, ticks, comments, bank and preamble came with it.' };
      save(); render();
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
    setLead: function (t) {
      var st = studentById(t.dataset.id); if (!st) return;
      if (t.dataset.lead === classLead(st.cls)) delete st.lead; else st.lead = t.dataset.lead; // matching the class means following it
      save();
      if (S.step === 'students') renderDetail(); else { var y = window.scrollY; render(); window.scrollTo(0, y); }
    },
    flag: function (t) {
      var st = studentById(t.dataset.id); if (!st) return; st.review = !st.review; save();
      if (S.step === 'students') { renderList(); renderDetail(); } else render();
    },
    shorten: function (t) {
      var st = studentById(t.dataset.id), gen = genFor(st), r = genFor(st, { trim: true });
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
      var ga = groupOfId(b, a), gc = groupOfId(b, c);
      if (ga !== gc && ga !== 'none' && gc !== 'none') { UI.msg = { t: 'warn', m: 'Those two are in different parts of the comment, which can swap places, so they cannot share a sentence.' }; render(); return; }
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
    setClassLead: function (t) {
      ensureClass(t.dataset.cls).lead = t.value;
      S.students.forEach(function (s) { if (s.cls === t.dataset.cls && s.lead === t.value) delete s.lead; });
      save(); render();
    },
    autoDrive: function (t) { S.autoDrive = t.checked; save(true); if (t.checked && S.dirty) scheduleDriveSync(); },
    bSet: function (t) { var B = builder(); B[t.dataset.k] = t.dataset.k === 'target' ? (Number(t.value) || 500) : (t.dataset.k === 'cls' ? up(t.value) : t.value.trim()); if (t.dataset.k === 'cls') { delete B.subject; var g = guessSkillSet(B.cls); if (g && g !== B.skillSet) { setSkillSet(B, g); save(); render(); return; } } save(); refreshPrompt(); },
    bSkillSet: function (t) { setSkillSet(builder(), t.value); UI.builderOpen = true; save(); render(); },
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
          if (!restoreState(JSON.parse(String(r.result)))) throw new Error('bad');
          restored = true; UI.msg = { t: 'ok', m: 'Backup restored.' };
        } catch (e) { UI.msg = { t: 'bad', m: 'That file is not a backup from this tool, so nothing was changed.' }; }
        save(restored); render();
      };
      r.readAsText(f);
    }
  };

  // ── Wiring ─────────────────────────────────────────────────────────────────
  function toLines(v) { return String(v || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
  function setPath(obj, path, val) {
    var k = path.split('.'), o = obj;
    for (var i = 0; i < k.length - 1; i++) { if (o[k[i]] == null) o[k[i]] = {}; o = o[k[i]]; }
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
    if (t.tagName === 'SELECT' && isDraftable(t)) { keepDraft(t); return; }
    if (t.dataset && t.dataset.onchange) { changes[t.dataset.onchange](t, e); return; }
    if (t.dataset && t.dataset.bind) { applyBind(t, true); }
  });

  window.addEventListener('popstate', fromHash);
  window.addEventListener('hashchange', fromHash);

  document.addEventListener('input', function (e) {
    var t = e.target;
    if (isDraftable(t)) { keepDraft(t); if (t.id === 'fresh-note' && $('#freshText')) $('#freshText').textContent = freshPrompt(exploreBank(), t.value); return; }
    if (t.dataset.ta) {
      var st = studentById(t.dataset.ta); if (!st) return;
      if (!st.useEdited || st.editedFrom == null) st.editedFrom = genFor(st).comment;
      st.edited = t.value; st.useEdited = true; save(); updateCounts(st.id);
      if (S.step === 'students') renderList();
    } else if (t.dataset.xbind) {
      var xb = bankById(t.dataset.bank); if (!xb) return;
      setPath(xb, t.dataset.xbind, t.dataset.type === 'lines' ? toLines(t.value) : t.value); save();
      var row = t.closest('tr'); if (row) row.dataset.q = (row.cells[0].textContent + ' ' + [].map.call(row.querySelectorAll('input,textarea'), function (x) { return x.value; }).join(' ')).toLowerCase();
      if (t.dataset.prev) { var pe = document.getElementById(t.dataset.prev); if (pe) pe.innerHTML = xRead(t.dataset.ci != null ? xb.categories[+t.dataset.ci] : null, t.value, !!t.dataset.whole); }
    } else if (t.id === 'x-name') {
      UI.xName = t.value.trim() || 'Alex'; xRefreshAll();
    } else if (t.id === 'x-q') {
      xFilter(t.value);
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
    else if (type === 'lines') v = toLines(v);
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
  if (STEPS.indexOf(location.hash.slice(1)) >= 0) S.step = location.hash.slice(1);
  render();
  syncHash(false);
})();
