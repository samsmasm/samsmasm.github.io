/* Case Bank app. Vanilla JS, no build step. Reads window.CASEBANK and window.CaseEmbed. */
(function () {
  "use strict";
  var D = window.CASEBANK;
  var E = window.CaseEmbed;
  var esc = E.esc;
  var ROLES = ["success", "limit", "alt"];
  var KEY = "exhibita.v1";

  /* ---------- saved progress (this browser only) ---------- */
  var st = load();
  function load() {
    var base = { s: {}, w: {}, level: "HL", big: false };
    try {
      var j = JSON.parse(localStorage.getItem(KEY));
      if (j && j.s) return Object.assign(base, j);
    } catch (e) {}
    return base;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function gs(id) { return st.s[id] || 0; } /* 0 not started, 1 read or watched, 2 can use */

  /* ---------- lookups ---------- */
  var topicById = {}, exById = {}, qById = {};
  D.topics.forEach(function (t) { topicById[t.id] = t; });
  D.examples.forEach(function (e) { exById[e.id] = e; });
  D.questions.forEach(function (q) { qById[q.id] = q; });

  function vis(x) { return x.level !== "HL" || st.level === "HL"; }
  function visTopics() { return D.topics.filter(vis); }
  function visExamples() { return D.examples.filter(vis); }

  function items(topicId, role) {
    var out = [];
    visExamples().forEach(function (ex) {
      ex.serves.forEach(function (s) {
        if (s.topic === topicId && s.role === role) out.push({ ex: ex, angle: s.angle });
      });
    });
    return out;
  }
  function roleStatus(topicId, role) {
    var it = items(topicId, role);
    if (!it.length) return "none";
    if (it.some(function (i) { return gs(i.ex.id) === 2; })) return "done";
    if (it.some(function (i) { return gs(i.ex.id) === 1; })) return "started";
    return "todo";
  }
  function topicSummary(t) {
    var rs = ROLES.map(function (r) { return roleStatus(t.id, r); });
    return { rs: rs, done: rs.filter(function (x) { return x === "done"; }).length, complete: rs.every(function (x) { return x === "done"; }) };
  }

  var STATUS_TEXT = { done: "covered", started: "in progress", todo: "not yet", none: "no example in bank yet" };

  function chip(role, status) {
    var r = D.roles[role];
    var mark = status === "done" ? "&#10003; " : status === "started" ? "&#8230; " : "";
    return '<span class="chip role-' + role + ' st-' + status + '" title="' + esc(r.label + ": " + STATUS_TEXT[status]) + '">' +
      '<b>' + r.letter + '</b> ' + mark + esc(r.label) + '<span class="sr"> (' + STATUS_TEXT[status] + ')</span></span>';
  }
  function chipRow(t) {
    return '<div class="chips">' + ROLES.map(function (r) { return chip(r, roleStatus(t.id, r)); }).join("") + "</div>";
  }
  function tierBadge(n) { return '<span class="badge tier-' + n + '">Tier ' + n + "</span>"; }
  function hlBadge(x) { return x.level === "HL" ? '<span class="badge hl">HL</span>' : ""; }
  function bullets(list) { return "<ul>" + list.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>"; }

  function stateControl(id) {
    var v = gs(id);
    var opts = [[0, "Not started"], [1, "Read or watched"], [2, "I can use this"]];
    return '<div class="seg" role="group" aria-label="Your progress on this example">' +
      opts.map(function (o) {
        return '<button type="button" data-action="set" data-id="' + esc(id) + '" data-v="' + o[0] + '" aria-pressed="' + (v === o[0]) + '" class="seg-' + o[0] + '">' + o[1] + "</button>";
      }).join("") + "</div>";
  }
  function stateDot(id) {
    var v = gs(id);
    var txt = ["Not started", "Read or watched", "Can use"][v];
    return '<span class="dot d' + v + '" title="' + txt + '"><span class="sr">' + txt + "</span></span>";
  }

  /* ---------- suggestions: which example fills the most gaps ---------- */
  function suggestions(n) {
    var list = [];
    visExamples().forEach(function (e) {
      if (gs(e.id) === 2) return;
      var seen = {}, score = 0, gaps = 0;
      e.serves.forEach(function (s) {
        var t = topicById[s.topic];
        if (!t || !vis(t)) return;
        var k = s.topic + "|" + s.role;
        if (seen[k]) return;
        seen[k] = 1;
        if (roleStatus(s.topic, s.role) !== "done") { score += t.tier === 1 ? 3 : t.tier === 2 ? 2 : 1; gaps++; }
      });
      if (e.tier === "anchor") score += 1;
      if (score > 0) list.push({ e: e, score: score, gaps: gaps });
    });
    list.sort(function (a, b) { return b.score - a.score; });
    return list.slice(0, n);
  }

  /* ---------- views ---------- */
  function exCard(e) {
    var topics = {};
    e.serves.forEach(function (s) { topics[s.topic] = 1; });
    return '<a class="card ex-card" href="#ex-' + esc(e.id) + '">' +
      '<div class="card-top">' + stateDot(e.id) + '<span class="badge ' + e.tier + '">' + (e.tier === "anchor" ? "Anchor" : "Supporting") + "</span>" + hlBadge(e) + "</div>" +
      "<h3>" + esc(e.title) + "</h3>" +
      '<p class="meta">' + esc(e.place) + " &middot; " + esc(e.period) + "</p>" +
      '<p class="meta">Serves ' + Object.keys(topics).length + " topics</p></a>";
  }

  function viewHome() {
    var ts = visTopics();
    function cov(tier) {
      var list = ts.filter(function (t) { return t.tier === tier; });
      var done = 0, total = list.length * 3;
      list.forEach(function (t) { done += topicSummary(t).done; });
      return { done: done, total: total, topics: list.length, full: list.filter(function (t) { return topicSummary(t).complete; }).length };
    }
    var c1 = cov(1), c2 = cov(2);
    var anchors = visExamples().filter(function (e) { return e.tier === "anchor"; });
    var anchorsDone = anchors.filter(function (e) { return gs(e.id) === 2; }).length;
    function bar(label, c) {
      var pct = c.total ? Math.round(100 * c.done / c.total) : 0;
      return '<div class="meter"><div class="meter-head"><span>' + label + "</span><span>" + c.done + " of " + c.total + " slots &middot; " + c.full + " of " + c.topics + ' topics fully covered</span></div>' +
        '<div class="bar" role="img" aria-label="' + pct + ' percent"><i style="width:' + pct + '%"></i></div></div>';
    }
    var sug = suggestions(3);
    var sugHtml = sug.length ? sug.map(function (x) {
      return '<a class="card task-card" href="#ex-' + esc(x.e.id) + '"><span class="badge ' + x.e.tier + '">' + (x.e.tier === "anchor" ? "Anchor" : "Supporting") + "</span><h3>" + esc(x.e.title) + '</h3><p class="meta">Fills ' + x.gaps + " gap" + (x.gaps === 1 ? "" : "s") + "</p></a>";
    }).join("") : '<p class="note">Nothing left to suggest. Every slot with an example is covered.</p>';

    var gapTopics = ts.filter(function (t) { return t.tier === 1 && !topicSummary(t).complete; }).slice(0, 8);
    return '<section class="panel info"><h1>What is this?</h1>' +
      bullets([
        "Part (b) questions reward real-world examples that are developed through the answer",
        "You cannot learn 80 cases, so learn a few that each do several jobs",
        "Tick an example when you can use it, and the topics it covers fill in automatically",
        "Each topic needs three kinds of case: one that worked, one that fell short, one alternative"
      ]) + "</section>" +
      '<section class="panel"><h2>Your coverage</h2>' + bar("Tier 1 topics (most likely)", c1) + bar("Tier 2 topics (regular)", c2) +
      '<p class="meta">Anchor examples you can use: ' + anchorsDone + " of " + anchors.length + "</p></section>" +
      '<section class="panel task"><h2>Learn next</h2><p class="meta">These fill the most gaps in your coverage.</p><div class="grid3">' + sugHtml + "</div></section>" +
      '<section class="panel"><h2>Tier 1 topics still open</h2>' +
      (gapTopics.length ? gapTopics.map(function (t) {
        return '<a class="row" href="#topic-' + esc(t.id) + '"><span>' + esc(t.name) + hlBadge(t) + "</span>" + chipRow(t) + "</a>";
      }).join("") : '<p class="note">All Tier 1 topics are covered.</p>') + "</section>";
  }

  function viewExamples() {
    var anchors = visExamples().filter(function (e) { return e.tier === "anchor"; });
    var supp = visExamples().filter(function (e) { return e.tier !== "anchor"; });
    return "<h1>Examples</h1>" +
      '<section class="panel"><h2>Anchor examples</h2><p class="meta">Learn these properly. Each one serves three or more topics.</p><div class="grid3">' + anchors.map(exCard).join("") + "</div></section>" +
      '<section class="panel"><h2>Supporting examples</h2><p class="meta">Learn these lightly. Each fills a specific gap, often the failure case or the alternative.</p><div class="grid3">' + supp.map(exCard).join("") + "</div></section>";
  }

  function resourcesHtml(e) {
    var list = e.resources && e.resources.length ? e.resources : [];
    var html = "";
    if (!list.length) {
      list = [{ type: "video", url: "" }, { type: "article", url: "" }, { type: "data", url: "" }];
    }
    html += '<div class="res-grid">' + list.map(function (r) {
      return '<article class="res"><header><span class="badge res-' + esc(r.type) + '">' + esc(E.TYPE_LABEL[r.type] || "Read") + "</span> <strong>" + esc(r.title || "") + "</strong>" +
        (r.note ? ' <span class="meta">' + esc(r.note) + "</span>" : "") + "</header>" + E.render(r) + "</article>";
    }).join("") + "</div>";
    return html;
  }

  function useRows(e) {
    return e.serves.map(function (s) {
      var t = topicById[s.topic];
      if (!t) return "";
      var r = D.roles[s.role];
      return "<tr><td><a href=\"#topic-" + esc(t.id) + "\">" + esc(t.name) + "</a>" + hlBadge(t) + '</td><td><span class="chip role-' + s.role + ' st-todo"><b>' + r.letter + "</b> " + esc(r.label) + "</span></td><td>" + esc(s.angle) + "</td></tr>";
    }).join("");
  }
  function useTable(e) {
    return '<div class="table-wrap"><table class="use"><thead><tr><th>Topic</th><th>Role</th><th>Angle</th></tr></thead><tbody>' + useRows(e) + "</tbody></table></div>";
  }
  function dataList(e) {
    return "<ul>" + e.data.map(function (d) {
      return "<li>" + esc(d.t) + (d.src ? ' <span class="meta">(' + (d.url ? '<a href="' + esc(d.url) + '" target="_blank" rel="noopener">' + esc(d.src) + "</a>" : esc(d.src)) + ")</span>" : ' <span class="needs-src">needs source</span>') + "</li>";
    }).join("") + "</ul>";
  }
  function furtherHtml(e) {
    return e.overview ? '<p class="further"><strong>For a top-band answer:</strong> ' + esc(e.overview.further) + "</p>" : "";
  }
  function overviewText(e) {
    return e.overview ? e.overview.text.map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("") : "";
  }
  function overviewHtml(e) { return overviewText(e) + furtherHtml(e); }

  /* ---------- new case page: Know this, Check yourself, Use it, Go deeper. Used when a case has "know" ---------- */
  function claimHtml(c, blank) {
    return esc(c).replace(/\{(.+?)\}/g, blank ? '<span class="blank"><span class="sr">blank</span></span>' : "<strong>$1</strong>");
  }
  function repeat(n, f) { var h = ""; for (var i = 0; i < n; i++) h += f(i); return h; }
  /* one figure as a small graphic: bars, squares or people. blank hides the number and the graphic for the check */
  function figCard(c, blank) {
    function num(t) { return blank ? claimHtml("{x}", true) : "<b>" + esc(t) + "</b>"; }
    var g = "";
    if (c.bars) g = '<div class="bars">' + c.bars.map(function (b) {
      return "<span>" + esc(b[0]) + '</span><i class="track' + (c.max === 100 ? " whole" : "") + '"><i style="width:' + (100 * b[1] / c.max) + '%"></i></i>' + (b[2] ? num(b[2]) : "<b></b>");
    }).join("") + "</div>";
    if (c.squares) g = '<div class="squares" aria-hidden="true" style="--n:' + (c.squares[1] === 52 ? 13 : 20) + ";max-width:" + (c.squares[1] === 52 ? 170 : 260) + 'px">' + repeat(c.squares[1], function (i) { return i < c.squares[0] ? '<i class="on"></i>' : "<i></i>"; }) + "</div>";
    if (c.people) g = '<div class="people" aria-hidden="true">' + repeat(c.people[1], function (i) {
      return '<svg viewBox="0 0 20 40"' + (i < c.people[0] ? ' class="on"' : "") + '><circle cx="10" cy="7" r="6"/><path d="M2 40V22a8 7 0 0 1 16 0V40z"/></svg>';
    }) + "</div>";
    return '<li class="fig' + (blank ? " hid" : "") + '"><p class="fig-label">' + esc(c.label) + "</p>" +
      (c.num ? '<p class="fig-num">' + num(c.num) + " <span>" + esc(c.of) + "</span></p>" : "") +
      '<div class="viz">' + g + (c.key ? '<p class="meta">' + esc(c.key) + "</p>" : "") + '</div><p class="so">' + esc(c.so) + "</p></li>";
  }
  function flowHtml(k) {
    if (k.comic) return '<ol class="comic">' + k.comic.map(function (c) {
      return '<li><img src="' + esc(c[0]) + '" alt="' + esc(c[1]) + '" width="303" height="505"><p>' + esc(c[2]) + "</p></li>";
    }).join("") + '</ol><p class="meta credit">Comic made with Gemini. The economist is fictional.</p>';
    return '<ol class="flow' + (k.compare ? " compare" : "") + '">' + k.flow.map(function (f) { return "<li><strong>" + esc(f[0]) + "</strong><span>" + esc(f[1]) + "</span></li>"; }).join("") + "</ol>";
  }
  function fold(title, note, body) {
    return '<details class="fold"><summary><span>' + esc(title) + '</span> <span class="meta">' + esc(note) + "</span></summary><div>" + body + "</div></details>";
  }
  function plural(n, word) { return n + " " + word + (n === 1 ? "" : "s"); }
  function resourceNote(list) {
    var mins = 0;
    list.forEach(function (r) { var m = r.type === "video" && /(\d+) min/.exec(r.note || ""); if (m) mins += +m[1]; });
    return plural(list.length, "resource") + (mins ? ", " + mins + " min of video" : "");
  }
  function checkIntro(e) {
    return '<p>Can you remember the ' + e.know.claims.length + ' figures? This hides them above, then asks for them one at a time.</p>' +
      '<div class="btn-row"><button type="button" class="btn" data-action="recall" data-id="' + esc(e.id) + '">Hide the figures and test me</button></div>';
  }
  function questionLink(qid) {
    return '<p class="q"><a href="#' + esc(qid) + '">' + esc(qById[qid].text) + "</a></p>";
  }

  function viewCase(e) {
    var k = e.know, u = e.use, res = e.resources, n = {};
    e.serves.forEach(function (s) { n[s.topic] = 1; });
    var best = k.best.filter(function (id) { return vis(topicById[id]); });
    var rest = k.start == null ? res : res.filter(function (r, i) { return i !== k.start; });
    return '<a class="back" href="#examples">&larr; All examples</a>' +
      '<div class="card-top"><span class="badge ' + e.tier + '">' + (e.tier === "anchor" ? "Anchor" : "Supporting") + "</span>" + hlBadge(e) + "</div>" +
      "<h1>" + esc(e.title) + "</h1>" +
      '<p class="meta">' + esc(e.place) + " &middot; " + esc(e.period) + "</p>" +
      '<p class="meta time">' + esc(k.time) + ". Go deeper is optional.</p>" +
      '<section class="panel info know" id="know"><h2>Know this</h2>' + flowHtml(k) +
        '<ul class="figs">' + k.claims.map(function (c) { return figCard(c); }).join("") + "</ul>" +
        '<button type="button" class="btn ghost unhide" data-action="recall-stop">Show the figures again</button>' +
        '<p class="best"><strong>Best for:</strong> ' + best.map(function (id) { return '<a href="#topic-' + esc(id) + '">' + esc(topicById[id].name) + "</a>"; }).join("; ") + "</p>" +
        '<p class="meta">Figures are rounded for learning. The exact ones and their sources are under "More data".</p></section>' +
      '<section class="panel reflect"><h2>Check yourself</h2><div id="recall" tabindex="-1">' + checkIntro(e) + "</div></section>" +
      '<section class="panel deeper">' + fold("A fuller overview", e.overview ? plural(e.overview.text.length, "short paragraph") : plural(e.what.length, "key point"), e.overview ? overviewText(e) : bullets(e.what)) + "</section>" +
      (u ? '<section class="panel task"><h2>Use it</h2><p>Here is the case in one paragraph, for this question:</p>' + questionLink(u.question) +
        '<div class="duo">' + ExhibitDiagram(u.diagram, esc(u.caption)) + '<div class="para">' + u.para.map(function (p) { return "<p><b>" + esc(p[0]) + "</b><span>" + esc(p[1]) + "</span></p>"; }).join("") + "</div></div>" +
        '<p class="further"><strong>What is missing?</strong> ' + esc(u.missing) + "</p>" +
        '<h3 class="own">Now write your own</h3>' + questionLink(u.own.question) + '<p><label for="own">' + esc(u.own.prompt) + "</label></p>" +
        '<textarea id="own" rows="8" data-write="' + esc(e.id) + '">' + esc((st.w && st.w[e.id]) || "") + "</textarea>" +
        '<p class="meta">Saved in this browser only.</p>' +
        "<details><summary>Stuck? Show a hint</summary><p>" + esc(u.own.hint) + "</p>" + ExhibitDiagram(u.own.diagram, esc(u.own.caption)) + "</details></section>" : "") +
      (k.start != null ? '<section class="panel task"><h2>See why it happens</h2><div class="duo">' + ExhibitDiagram(k.diagram, esc(k.caption)) + resourcesHtml({ resources: [res[k.start]] }) + "</div></section>" : "") +
      '<section class="panel"><h2>Where are you with this case?</h2>' + stateControl(e.id) + "</section>" +
      '<section class="panel deeper"><h2>Go deeper</h2><p class="meta">Optional. Open what you need, for stronger evaluation or a different question.</p>' +
        fold(k.start == null ? "Watch and read" : "More to watch and read", resourceNote(rest), furtherHtml(e) + resourcesHtml({ resources: rest })) +
        fold("More data", plural(e.data.length, "sourced fact"), dataList(e)) +
        fold("Every way to use it", plural(Object.keys(n).length, "topic") + ", " + plural(e.serves.length, "angle"), useTable(e)) +
        fold("One more question", "and what you might include", '<p class="q">' + esc(e.check.q) + "</p><details><summary>What you might include</summary><p>" + esc(e.check.a) + "</p></details>") +
      "</section>";
  }

  /* recall check: one claim at a time, with the figures in Know this hidden until the end */
  var rc = null;
  function maskKnow(e, on) {
    document.getElementById("view").classList.toggle("testing", on); /* also hides the worked paragraph */
    document.querySelector("#know .figs").innerHTML = e.know.claims.map(function (c) { return figCard(c, on); }).join("");
  }
  function drawRecall() {
    var e = exById[rc.id], cs = e.know.claims, box = document.getElementById("recall"), html;
    if (rc.i >= cs.length) {
      var missed = cs.filter(function (c, i) { return !rc.got[i]; });
      maskKnow(e, false);
      html = '<p class="q">You remembered ' + (cs.length - missed.length) + " of " + cs.length + ".</p>" +
        (missed.length ? "<p>Read " + (missed.length === 1 ? "this one" : "these") + " again, then have another go:</p><ul>" + missed.map(function (c) { return "<li>" + claimHtml(c.t) + "</li>"; }).join("") + "</ul>"
          : "<p>Come back in about a week and see if they have stuck.</p>") +
        '<div class="btn-row"><button type="button" class="btn' + (missed.length ? "" : " ghost") + '" data-action="recall" data-id="' + esc(rc.id) + '">Test me again</button></div>';
    } else {
      html = '<p class="meta">Figure ' + (rc.i + 1) + " of " + cs.length + '. Say it or write it down before you look.</p><p class="q">' + claimHtml(cs[rc.i].t, !rc.shown) + "</p>" +
        '<div class="btn-row">' + (rc.shown
          ? '<button type="button" class="btn" data-action="recall-mark" data-v="1">I had it</button><button type="button" class="btn ghost" data-action="recall-mark" data-v="0">Not quite</button>'
          : '<button type="button" class="btn" data-action="recall-show">Show the answer</button>') + "</div>" +
        '<p><button type="button" class="linklike" data-action="recall-stop">Stop and show the figures again</button></p>';
    }
    box.innerHTML = html;
    box.focus({ preventScroll: true });
  }

  function viewExample(id) {
    var e = exById[id];
    if (!e) return notFound();
    if (e.know) return viewCase(e);
    var unv = e.verified ? "" : '<span class="badge draft" title="Figures need a source before this goes to students">Draft: check figures</span>';
    return '<a class="back" href="#examples">&larr; All examples</a>' +
      '<div class="card-top"><span class="badge ' + e.tier + '">' + (e.tier === "anchor" ? "Anchor" : "Supporting") + "</span>" + hlBadge(e) + unv + "</div>" +
      "<h1>" + esc(e.title) + "</h1>" +
      '<p class="meta">' + esc(e.place) + " &middot; " + esc(e.period) + "</p>" +
      stateControl(e.id) +
      (e.overview ? '<section class="panel overview"><h2>The short version</h2>' + overviewHtml(e) + "</section>" : "") +
      '<section class="panel info"><h2>What happened</h2>' + bullets(e.what) + "</section>" +
      '<section class="panel info"><h2>Key data</h2>' + dataList(e) + "</section>" +
      '<section class="panel"><h2>Use it for</h2><p class="meta">The same case argues different things in different questions.</p>' + useTable(e) + "</section>" +
      '<section class="panel task"><h2>Learn it</h2><p class="meta">Watch or read, then try the check below.</p>' + resourcesHtml(e) + "</section>" +
      '<section class="panel reflect"><h2>Check yourself</h2><p class="q">' + esc(e.check.q) + "</p>" +
      "<details><summary>Show a model answer</summary><p>" + esc(e.check.a) + "</p></details>" +
      '<div class="btn-row"><button type="button" class="btn" data-action="set" data-id="' + esc(e.id) + '" data-v="2">I could answer that</button>' +
      '<button type="button" class="btn ghost" data-action="set" data-id="' + esc(e.id) + '" data-v="1">Not yet</button></div></section>';
  }

  function roleColumn(t, role) {
    var it = items(t.id, role);
    var r = D.roles[role];
    var body = it.length ? it.map(function (i) {
      return '<a class="mini" href="#ex-' + esc(i.ex.id) + '">' + stateDot(i.ex.id) + "<span><strong>" + esc(i.ex.title) + "</strong><br><span class=\"meta\">" + esc(i.angle) + "</span></span></a>";
    }).join("") : '<p class="note">No example in the bank yet.</p>';
    return '<div class="col"><h3>' + chip(role, roleStatus(t.id, role)) + "</h3>" + body + "</div>";
  }

  function viewTopics() {
    var out = "<h1>Topics</h1>";
    [2, 3, 4].forEach(function (u) {
      var list = visTopics().filter(function (t) { return t.unit === u; }).sort(function (a, b) { return a.tier - b.tier; });
      out += '<section class="panel"><h2>' + esc(D.units[u]) + "</h2>" + list.map(function (t) {
        return '<a class="row" href="#topic-' + esc(t.id) + '"><span>' + tierBadge(t.tier) + " " + esc(t.name) + hlBadge(t) + "</span>" + chipRow(t) + "</a>";
      }).join("") + "</section>";
    });
    return out;
  }

  function viewTopic(id) {
    var t = topicById[id];
    if (!t) return notFound();
    return '<a class="back" href="#topics">&larr; All topics</a><div class="card-top">' + tierBadge(t.tier) + hlBadge(t) + "</div><h1>" + esc(t.name) + "</h1>" +
      '<p class="meta">' + esc(D.units[t.unit]) + ". Aim for one case that worked, one that fell short, and one alternative.</p>" +
      '<div class="cols">' + ROLES.map(function (r) { return roleColumn(t, r); }).join("") + "</div>";
  }

  function viewGrid() {
    var topics = visTopics().sort(function (a, b) { return a.unit - b.unit || a.tier - b.tier; });
    var exs = visExamples().sort(function (a, b) { return (a.tier === "anchor" ? 0 : 1) - (b.tier === "anchor" ? 0 : 1); });
    var head = '<tr><th class="corner">Example</th>' + topics.map(function (t) {
      return '<th class="colhead"><a href="#topic-' + esc(t.id) + '"><span>' + esc(t.name) + "</span></a><em>T" + t.tier + "</em></th>";
    }).join("") + "</tr>";
    var rows = exs.map(function (e, i) {
      var cells = topics.map(function (t) {
        var rs = {};
        e.serves.forEach(function (s) { if (s.topic === t.id) rs[s.role] = s.angle; });
        var keys = ROLES.filter(function (r) { return rs[r]; });
        if (!keys.length) return "<td></td>";
        var v = gs(e.id);
        var tip = keys.map(function (r) { return D.roles[r].label + ": " + rs[r]; }).join(" | ");
        return '<td><a class="cell s' + v + '" href="#ex-' + esc(e.id) + '" title="' + esc(tip) + '">' + keys.map(function (r) { return '<b class="r-' + r + '">' + D.roles[r].letter + "</b>"; }).join("") + "</a></td>";
      }).join("");
      var sep = i > 0 && e.tier !== "anchor" && exs[i - 1].tier === "anchor" ? ' class="sep"' : "";
      return "<tr" + sep + '><th class="rowhead"><a href="#ex-' + esc(e.id) + '">' + stateDot(e.id) + " " + esc(e.title) + "</a></th>" + cells + "</tr>";
    }).join("");
    return "<h1>Coverage grid</h1>" +
      '<p class="meta">S = success case, L = failure or limit, A = alternative or contrast. Solid means you can use it. Outlined means not yet.</p>' +
      '<div class="grid-wrap"><table class="matrix"><thead>' + head + "</thead><tbody>" + rows + "</tbody></table></div>";
  }

  function viewPractise() {
    var qs = D.questions.filter(vis);
    return "<h1>Practise</h1>" +
      '<section class="panel task"><p class="meta">Pick a question. The page shows which topics it touches and whether you have an example ready for each job. These prompts are written in IB style and are not IB originals.</p>' +
      qs.map(function (q) {
        return '<a class="row q-row" href="#' + esc(q.id) + '"><span>' + esc(q.text) + "</span></a>";
      }).join("") + "</section>";
  }

  function viewQuestion(id) {
    var q = qById[id];
    if (!q) return notFound();
    var body = q.topics.map(function (tid) {
      var t = topicById[tid];
      if (!t || !vis(t)) return "";
      var cols = ROLES.map(function (r) {
        var it = items(t.id, r);
        var usable = it.filter(function (i) { return gs(i.ex.id) === 2; });
        var inner;
        if (usable.length) {
          inner = usable.map(function (i) { return '<a class="mini" href="#ex-' + esc(i.ex.id) + '"><span><strong>' + esc(i.ex.title) + '</strong><br><span class="meta">' + esc(i.angle) + "</span></span></a>"; }).join("");
        } else if (it.length) {
          var n = it[0];
          inner = '<p class="gap">You have nothing ready here. Try <a href="#ex-' + esc(n.ex.id) + '">' + esc(n.ex.title) + "</a>.</p>";
        } else {
          inner = '<p class="note">No example in the bank yet.</p>';
        }
        return '<div class="col"><h3>' + chip(r, roleStatus(t.id, r)) + "</h3>" + inner + "</div>";
      }).join("");
      return '<section class="panel"><h2><a href="#topic-' + esc(t.id) + '">' + esc(t.name) + '</a></h2><div class="cols">' + cols + "</div></section>";
    }).join("");
    return '<a class="back" href="#practise">&larr; All questions</a>' +
      '<section class="panel reflect"><p class="q">' + esc(q.text) + '</p><p class="meta">Before you write: choose your examples and decide the angle for each.</p></section>' + body;
  }

  function notFound() { return '<p class="note">That page does not exist. <a href="#dashboard">Back to the start</a>.</p>'; }

  /* ---------- routing: plain hash names only ---------- */
  function route() {
    var h = (location.hash || "").replace(/^#/, "") || "dashboard";
    var html, tab = "dashboard";
    if (h === "dashboard") html = viewHome();
    else if (h === "examples") { html = viewExamples(); tab = "examples"; }
    else if (h.indexOf("ex-") === 0) { html = viewExample(h.slice(3)); tab = "examples"; }
    else if (h === "topics") { html = viewTopics(); tab = "topics"; }
    else if (h.indexOf("topic-") === 0) { html = viewTopic(h.slice(6)); tab = "topics"; }
    else if (h === "grid") { html = viewGrid(); tab = "grid"; }
    else if (h === "practise") { html = viewPractise(); tab = "practise"; }
    else if (h.indexOf("q-") === 0) { html = viewQuestion(h); tab = "practise"; }
    else html = notFound();
    document.getElementById("view").innerHTML = html;
    document.getElementById("view").classList.remove("testing");
    document.querySelectorAll("nav a").forEach(function (a) {
      a.setAttribute("aria-current", a.dataset.tab === tab ? "page" : "false");
    });
    document.body.classList.toggle("big", !!st.big);
    document.getElementById("level").value = st.level;
    document.getElementById("big").checked = !!st.big;
  }
  var lastScroll = 0;
  function rerender() { lastScroll = window.scrollY; route(); window.scrollTo(0, lastScroll); }

  /* ---------- events ---------- */
  var resetArmed = false;
  document.addEventListener("click", function (ev) {
    var el = ev.target.closest("[data-action]");
    if (!el) return;
    var a = el.dataset.action;
    if (a === "set") {
      st.s[el.dataset.id] = parseInt(el.dataset.v, 10);
      save();
      /* on a case page only the buttons change, so playing videos and open sections stay as they are */
      document.querySelectorAll('.seg [data-action="set"]').forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.dataset.id === el.dataset.id && +b.dataset.v === gs(b.dataset.id)));
      });
    } else if (a === "recall") {
      rc = { id: el.dataset.id, i: 0, shown: false, got: [] };
      maskKnow(exById[rc.id], true); drawRecall();
    } else if (a === "recall-stop") {
      var box = document.getElementById("recall");
      maskKnow(exById[rc.id], false);
      box.innerHTML = checkIntro(exById[rc.id]);
      box.focus({ preventScroll: true });
      rc = null;
    } else if (a === "recall-show") {
      rc.shown = true; drawRecall();
    } else if (a === "recall-mark") {
      rc.got[rc.i] = el.dataset.v === "1"; rc.i++; rc.shown = false; drawRecall();
    } else if (a === "load-embed") {
      var f = document.createElement("iframe");
      f.src = el.dataset.src; f.title = el.dataset.title || "Embedded resource";
      f.loading = "lazy"; f.allowFullscreen = true;
      f.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
      f.setAttribute("allow", "accelerometer; encrypted-media; picture-in-picture; fullscreen");
      el.replaceWith(f);
    } else if (a === "reset") {
      if (!resetArmed) { resetArmed = true; el.textContent = "Click again to clear all progress and writing"; return; }
      st.s = {}; st.w = {}; resetArmed = false; save(); el.textContent = "Reset progress"; rerender();
    }
  });
  document.getElementById("level").addEventListener("change", function (e) { st.level = e.target.value; save(); rerender(); });
  document.getElementById("big").addEventListener("change", function (e) { st.big = e.target.checked; save(); document.body.classList.toggle("big", st.big); });
  document.addEventListener("input", function (e) {
    var id = e.target.dataset && e.target.dataset.write;
    if (id) { st.w = st.w || {}; st.w[id] = e.target.value; save(); }
  });
  window.addEventListener("hashchange", function () { route(); window.scrollTo(0, 0); });

  document.getElementById("site-title").textContent = D.meta.title;
  document.getElementById("site-sub").textContent = D.meta.subtitle;
  document.getElementById("version").textContent = "v" + D.meta.version;
  route();
})();
