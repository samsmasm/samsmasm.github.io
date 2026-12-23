/* Exhibit B: the Handout look on Exhibit A's cases. Vanilla JS, no build step.
   Everything factual comes from /exhibita/js/data.js. Definitions come from /definitions/data/economics.json. */
(function () {
  "use strict";
  var D = window.CASEBANK, E = window.CaseEmbed, esc = E.esc;
  var KEY = "exhibitb.v1"; /* never exhibita.v1: that is students' real progress */
  var STATE = ["Not started", "Read or watched", "I can use this"];
  var $ = function (id) { return document.getElementById(id); };
  var view = $("view"), tip = $("tip"), root = document.documentElement;

  /* phrase in the text, then the term it opens in the definitions list */
  var WORDS = [
    ["market-based supply-side policies", "Market-based supply-side policies"],
    ["balance of payments", "Balance of payments"],
    ["common access resources", "Common access resources"], ["shared resource", "Common access resources"],
    ["current account deficit", "Current account deficit"],
    ["foreign exchange reserves", "Foreign exchange reserves"], ["reserves", "Foreign exchange reserves"],
    ["devaluation", "Devaluation"], ["devalued", "Devaluation"], ["devalues", "Devaluation"],
    ["tariffs", "Tariff"], ["tariff", "Tariff"],
    ["deflation", "Deflation"], ["cost-push inflation", "Cost-push inflation"], ["quantitative easing", "Quantitative easing"], ["QE", "Quantitative easing"],
    ["monetary policy", "Monetary policy"], ["fiscal policy", "Fiscal policy"], ["fiscal stimulus", "Fiscal policy"], ["multiplier", "Keynesian multiplier"], ["aggregate demand", "Aggregate demand"], ["AD", "Aggregate demand"],
    ["foreign direct investment", "Foreign direct investment (FDI)"], ["FDI", "Foreign direct investment (FDI)"], ["minimum wage", "Minimum wage"], ["microfinance", "Microfinance"],
    ["abnormal profit", "Abnormal profit"], ["barriers to entry", "Barriers to entry"], ["economies of scale", "Economies of scale"], ["oligopoly", "Oligopoly"], ["indirect tax", "Indirect taxes"],
    ["maximum rent", "Price ceiling (maximum price)"], ["rent ceiling", "Price ceiling (maximum price)"], ["price ceiling", "Price ceiling (maximum price)"],
    ["minimum price", "Price floor (minimum price)"], ["price floor", "Price floor (minimum price)"],
    ["productivity", "Productivity"], ["welfare loss", "Welfare loss"],
    ["LRAS", "Long run aggregate supply (LRAS)"], ["productive capacity", "Productive capacity"], ["non-excludable", "Non-excludable"], ["rivalrous", "Rivalrous"],
    ["IMF", "International Monetary Fund (IMF)"]
  ];
  var defs = {};

  var st = { s: {}, w: {}, size: 100, lines: 0, letters: 0, dys: false, split: 52 };
  try { Object.assign(st, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }

  var topic = {}, cases = {}, question = {};
  D.topics.forEach(function (t) { topic[t.id] = t; });
  D.examples.forEach(function (e) { cases[e.id] = e; });
  D.questions.forEach(function (q) { question[q.id] = q; });
  function hl(x) { return x.level === "HL" ? " (HL)" : ""; }
  function many(n, word) { return n + " " + word + (n === 1 ? "" : "s"); }
  function times(n, f) { var h = ""; for (var i = 0; i < n; i++) h += f(i); return h; }
  function videoMinutes(list) {
    return list.reduce(function (sum, r) { var m = r.type === "video" && /(\d+) min/.exec(r.note || ""); return sum + (m ? +m[1] : 0); }, 0);
  }

  /* ---------- front page ---------- */
  function caseMinutes(e) {
    var m = /(\d+) minutes/.exec(e.know.time);
    return +m[1] + (e.know.start == null ? 0 : videoMinutes([e.resources[e.know.start]]));
  }
  function contents(list, letter) {
    return "<ol>" + list.map(function (e, i) {
      var note = st.s[e.id] ? ["", "Read", "Can use"][st.s[e.id]] : caseMinutes(e) + " min";
      return '<li><a href="#ex-' + esc(e.id) + '"><span class="id">' + letter + (i + 1) +
        '</span><span class="t">' + esc(e.title) + hl(e) + '</span><i></i><span class="m">' + note + "</span></a></li>";
    }).join("") + "</ol>";
  }
  function viewHome() {
    var anchors = D.examples.filter(function (e) { return e.tier === "anchor"; });
    var others = D.examples.filter(function (e) { return e.tier !== "anchor"; });
    return '<div class="home"><div class="cover"><h1>Real-world examples for Paper 1</h1>' +
      "<p>Part (b) answers need real cases. You can't learn eighty, so learn a few that each do several jobs.</p>" +
      "<p>For each one, know the story and three figures. Then write.</p></div>" +
      '<div class="list"><section><h2>Learn these six well</h2><p>Each one works for three or more topics.</p>' + contents(anchors, "A") + "</section>" +
      "<section><h2>Learn these lightly</h2><p>Each one fills a gap, often a policy that failed.</p>" + contents(others, "S") + "</section></div></div>";
  }

  /* ---------- the case ---------- */
  function claim(t, hide) {
    return esc(t).replace(/\{(.+?)\}/g, hide ? '<span class="blank"><span class="sr">blank</span></span>' : "<strong>$1</strong>");
  }
  function figure(c, hide) {
    function num(t) { return "<b>" + (hide ? claim("{x}", true) : esc(t)) + "</b>"; }
    var g = "";
    if (c.bars) g = '<div class="bars">' + c.bars.map(function (b) {
      return "<span>" + esc(b[0]) + '</span><span class="track' + (c.max === 100 ? " whole" : "") + '"><i style="width:' + (100 * b[1] / c.max) + '%"></i></span>' + (b[2] ? num(b[2]) : "<b></b>");
    }).join("") + "</div>";
    if (c.squares) g = '<div class="squares" aria-hidden="true" style="--n:' + ({ 52: 13, 27: 9 }[c.squares[1]] || 20) + '">' + times(c.squares[1], function (i) { return i < c.squares[0] ? '<i class="on"></i>' : "<i></i>"; }) + "</div>";
    if (c.people) g = '<div class="people" aria-hidden="true">' + times(c.people[1], function (i) {
      return '<svg viewBox="0 0 20 40"' + (i < c.people[0] ? ' class="on"' : "") + '><circle cx="10" cy="7" r="6"/><path d="M2 40V22a8 7 0 0 1 16 0V40z"/></svg>';
    }) + "</div>";
    return '<li class="fig' + (hide ? " hid" : "") + (g ? "" : " plain") + '"><div><p class="fig-label">' + esc(c.label) + "</p>" +
      (c.num ? '<p class="fig-num">' + num(c.num) + esc(c.of) + "</p>" : "") + '<p class="so">' + esc(c.so) + "</p></div>" +
      (g ? "<div>" + g + (c.key ? '<p class="key">' + esc(c.key) + "</p>" : "") + "</div>" : "") + "</li>";
  }
  function figures(e, hide) { return e.know.claims.map(function (c) { return figure(c, hide); }).join(""); }
  function story(k) {
    if (!k.comic) return '<ol class="flow">' + k.flow.map(function (f) { return "<li><b>" + esc(f[0]) + "</b>" + esc(f[1]) + "</li>"; }).join("") + "</ol>";
    return '<ol class="comic">' + k.comic.map(function (c) {
      return '<li><img src="/exhibita/' + esc(c[0]) + '" alt="' + esc(c[1]) + '" width="303" height="505"><p>' + esc(c[2]) + "</p></li>";
    }).join("") + '</ol><p class="credit">Comic made with Gemini. The characters are fictional.</p>';
  }
  function resources(list) {
    return '<ul class="res">' + list.map(function (r) {
      return "<li><p><b>" + esc(r.title) + "</b></p><p>" + esc(r.note) + "</p>" + E.render(r) + "</li>";
    }).join("") + "</ul>";
  }
  function row(title, note, body) {
    return '<details><summary><span class="s">' + esc(title) + "</span><small>" + esc(note) + "</small></summary><div>" + body + "</div></details>";
  }
  function caseHtml(e) {
    var k = e.know, used = {};
    var list = e.resources.filter(function (r, i) { return i !== k.start; }), mins = videoMinutes(list);
    e.serves.forEach(function (s) { used[s.topic] = 1; });
    var overview = e.overview ? e.overview.text.map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("")
      : '<ul class="points">' + e.what.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>";
    return "<p>" + esc(e.place) + ", " + esc(e.period) + "</p><h1>" + esc(e.title) + "</h1>" + story(k) +
      '<h2>Three figures to know</h2><ul class="figs">' + figures(e) + "</ul>" +
      '<p class="small" style="margin-top:.8em">Rounded for learning. The exact figures and their sources are under "More data". ' +
        '<button type="button" class="unhide under" data-action="recall-stop">Show the figures again</button></p>' +
      '<div class="rows">' +
        row("A fuller overview", e.overview ? many(e.overview.text.length, "paragraph") : many(e.what.length, "point"), overview) +
        row(k.start == null ? "Watch and read" : "More to watch and read", many(list.length, "resource") + (mins ? ", " + mins + " min of video" : ""),
          (e.overview ? "<p><b>For a top-band answer.</b> " + esc(e.overview.further) + "</p>" : "") + resources(list)) +
        row("More data", many(e.data.length, "sourced fact"), '<ul class="facts">' + e.data.map(function (d) {
          return "<li>" + esc(d.t) + ' <a href="' + esc(d.url) + '" target="_blank" rel="noopener">' + esc(d.src) + "</a></li>";
        }).join("") + "</ul>") +
        row("Every way to use it", many(Object.keys(used).length, "topic"), '<table class="uses"><thead><tr><th>Topic</th><th>How to use it</th></tr></thead><tbody>' + e.serves.map(function (s) {
          return "<tr><td>" + esc(topic[s.topic].name) + hl(topic[s.topic]) + "</td><td><b>" + esc(D.roles[s.role].label) + ".</b> " + esc(s.angle) + "</td></tr>";
        }).join("") + "</tbody></table>") + "</div>";
  }

  /* ---------- the questions and writing ---------- */
  function write(id, name, prompt, rows) {
    return '<p class="pause"><b>Stop and write</b><label for="' + name + '">' + esc(prompt) + "</label></p>" +
      '<textarea id="' + name + '" rows="' + rows + '" data-write="' + esc(id + ":" + name) + '">' + esc(st.w[id + ":" + name] || "") + "</textarea>";
  }
  function hint(title, body) { return '<details class="help"><summary><span class="s">' + title + "</span></summary><div>" + body + "</div></details>"; }
  function recallIntro(e) {
    return "<p>This hides the " + e.know.claims.length + " figures in the case, then asks for them one at a time.</p>" +
      '<div class="btns"><button type="button" class="big" data-action="recall" data-id="' + esc(e.id) + '">Hide the figures and test me</button></div>';
  }
  function workHtml(e) {
    var k = e.know, u = e.use, main = u && question[u.question], t = topic[main ? main.topics[0] : k.best[0]];
    var essay = !!main || /evaluate|discuss/i.test(e.check.q); /* some supporting cases have a short question instead */
    var saved = '<p class="small">Saved in this browser only.</p>';
    var steps = [["Remember the three figures", '<div id="recall" tabindex="-1">' + recallIntro(e) + "</div>"]];
    if (k.start != null) steps.push(["See why it happens", ExhibitDiagram(k.diagram, esc(k.caption)) + resources([e.resources[k.start]])]);
    if (u) steps.push(
      ["Read one paragraph, then find what is missing", '<div class="para">' + u.para.map(function (p) { return "<p><b>" + esc(p[0]) + "</b><span>" + esc(p[1]) + "</span></p>"; }).join("") + "</div>" + ExhibitDiagram(u.diagram, esc(u.caption)) +
        write(e.id, "missing", u.missing.replace('"More data" below', '"More data"').replace('"Know this"', '"Three figures to know"'), 4) + saved],
      ["Write your own paragraph", '<p class="q">' + esc(question[u.own.question].text) + "</p>" + write(e.id, "own", u.own.prompt, 9) + saved +
        hint("Show a hint", "<p>" + esc(u.own.hint) + "</p>" + ExhibitDiagram(u.own.diagram, esc(u.own.caption)))]);
    steps.push([u ? "Try one more question" : essay ? "Plan an answer" : "Write an answer", (u ? '<p class="q">' + esc(e.check.q) + "</p>" : "") +
      write(e.id, "check", !u && essay ? "Note the points you would make, and the evidence for each one." : "Answer in a few sentences, and use a figure from the case.", 6) + saved + hint("Show what you might include", "<p>" + esc(e.check.a) + "</p>")]);
    steps.push(["Say where you are with this case", '<div class="state" role="group" aria-label="Your progress">' + STATE.map(function (s, i) {
      return '<button type="button" data-action="state" data-id="' + esc(e.id) + '" data-v="' + i + '" aria-pressed="' + ((st.s[e.id] || 0) === i) + '">' + s + "</button>";
    }).join("") + "</div>"]);
    return '<p class="unit">' + esc(D.units[t.unit].replace(/^.*?: /, "")) + '</p><p class="topic">' + esc(t.name) + '</p><p class="code">' + (essay ? "Paper 1, part (b)" : "Short question") + "</p>" +
      '<h2 class="question">' + esc(main ? main.text : e.check.q) + "</h2>" +
      '<div class="rows" id="steps"><p class="steps"><button type="button" class="under" data-action="all">Open all</button></p>' + steps.map(function (s, i) {
        return '<details name="step"' + (i ? "" : " open") + '><summary><span class="n">' + (i + 1) + '</span><span class="s">' + s[0] + "</span></summary><div>" + s[1] + "</div></details>";
      }).join("") + "</div>";
  }
  function viewCase(e) {
    var split = !!e.use; /* two windows only where students write from the case, and only on wide screens (css) */
    return '<article class="' + (split ? "split" : "") + '"><section class="pane case" id="case" aria-label="The case"' + (split ? ' tabindex="0"' : "") + '><div class="in">' + caseHtml(e) + "</div></section>" +
      (split ? '<div class="bar" role="separator" aria-orientation="vertical" aria-label="Width of the case" tabindex="0" aria-valuemin="30" aria-valuemax="70" aria-valuenow="' + st.split + '"></div>' : "") +
      '<section class="pane work" id="work" aria-label="Questions"' + (split ? ' tabindex="0"' : "") + '><div class="in">' + workHtml(e) + "</div></section></article>";
  }

  /* recall check: one figure at a time, with the figures in the case hidden until the end */
  var rc = null;
  function mask(e, on) {
    view.classList.toggle("testing", on);
    var figs = view.querySelector(".figs");
    figs.innerHTML = figures(e, on);
    if (!on) markWords(figs);
  }
  function drawRecall() {
    var e = cases[rc.id], cs = e.know.claims, box = $("recall"), id = ' data-id="' + esc(rc.id) + '"', html;
    if (rc.i < cs.length) {
      html = "<p>Figure " + (rc.i + 1) + " of " + cs.length + '. Say it or write it down, then check.</p><p class="said">' + claim(cs[rc.i].t, !rc.shown) + '</p><div class="btns">' +
        (rc.shown ? '<button type="button" class="big" data-action="recall-mark" data-v="1">I had it</button><button type="button" class="big" data-action="recall-mark" data-v="0">Not yet</button>'
          : '<button type="button" class="big" data-action="recall-show">Show the figure</button>') + "</div>";
    } else {
      var missed = cs.filter(function (c, i) { return !rc.got[i]; });
      mask(e, false);
      html = '<p class="q">You remembered ' + (cs.length - missed.length) + " of " + cs.length + ".</p>" +
        (missed.length ? "<p>Read " + (missed.length === 1 ? "this one" : "these") + ' again, then have another go.</p><ul class="points">' + missed.map(function (c) { return "<li>" + claim(c.t) + "</li>"; }).join("") + "</ul>"
          : "<p>Come back in about a week and see if they have stuck.</p>") +
        '<div class="btns"><button type="button" class="big" data-action="recall"' + id + ">Test me again</button></div>";
      rc = null;
    }
    box.innerHTML = html;
    box.focus({ preventScroll: true });
  }

  /* ---------- key words: the first use in each part of the page ---------- */
  function markWords(box) {
    var words = WORDS.filter(function (w) { return defs[w[1]]; }), seen = {}, n, m;
    if (!words.length) return;
    var re = new RegExp("\\b(" + words.map(function (w) { return w[0]; }).join("|") + ")\\b", "gi");
    var walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    while ((n = walk.nextNode())) {
      if (n.parentElement.closest("a,button,summary,textarea,label,svg,h1,h2,h3,.q,.credit")) continue;
      re.lastIndex = 0;
      while ((m = re.exec(n.data))) {
        var term = words.find(function (w) { return w[0].toLowerCase() === m[0].toLowerCase(); })[1];
        if (seen[term]) continue;
        seen[term] = 1;
        var word = n.splitText(m.index), b = document.createElement("button");
        walk.currentNode = word.splitText(m[0].length);
        b.type = "button"; b.className = "word"; b.dataset.action = "word"; b.dataset.term = term;
        b.setAttribute("aria-expanded", "false");
        b.textContent = m[0];
        word.replaceWith(b);
        n = walk.currentNode; re.lastIndex = 0;
      }
    }
  }
  function closeTip() {
    if (tip.hidden) return;
    tip.hidden = true;
    var on = view.querySelector('.word[aria-expanded="true"]');
    if (on) on.setAttribute("aria-expanded", "false");
  }
  function openTip(b) {
    tip.innerHTML = "<b>" + esc(b.dataset.term) + "</b>" + esc(defs[b.dataset.term]);
    tip.hidden = false;
    b.setAttribute("aria-expanded", "true");
    var r = b.getBoundingClientRect(), t = tip.getBoundingClientRect();
    tip.style.left = Math.max(12, Math.min(r.left, innerWidth - t.width - 12)) + "px";
    tip.style.top = (r.bottom + 8 + t.height > innerHeight ? Math.max(60, r.top - t.height - 8) : r.bottom + 8) + "px";
  }

  /* ---------- reader's text settings ---------- */
  function applySettings() {
    root.style.setProperty("--size", st.size / 100);
    root.style.setProperty("--lines", 1.6 + st.lines * .2);
    root.style.setProperty("--letters", st.letters * .02 + "em");
    root.style.setProperty("--split", st.split + "%");
    root.classList.toggle("dys", st.dys);
    $("size-out").textContent = st.size + "%";
    $("lines-out").textContent = (1.6 + st.lines * .2).toFixed(1);
    $("letters-out").textContent = st.letters;
    [["size", st.size, 80, 200], ["lines", st.lines, -1, 4], ["letters", st.letters, 0, 5]].forEach(function (x) {
      var b = document.querySelectorAll('[data-action="' + x[0] + '"]');
      b[0].disabled = x[1] <= x[2]; b[1].disabled = x[1] >= x[3];
    });
    document.querySelectorAll('[data-action="font"]').forEach(function (b) { b.setAttribute("aria-pressed", String((b.dataset.v === "1") === !!st.dys)); });
  }
  function settings(open) { $("set").hidden = !open; $("set-button").setAttribute("aria-expanded", String(open)); }
  function setSplit(p) {
    st.split = Math.round(Math.max(30, Math.min(70, p)));
    root.style.setProperty("--split", st.split + "%");
    view.querySelector(".bar").setAttribute("aria-valuenow", st.split);
  }

  /* ---------- routing and events ---------- */
  function route() {
    var h = location.hash.slice(1), e = h.indexOf("ex-") === 0 && cases[h.slice(3)];
    rc = null;
    closeTip();
    view.classList.remove("testing");
    view.innerHTML = e ? viewCase(e) : viewHome();
    if (e) view.querySelectorAll(".case > .in, #steps > details > div").forEach(markWords);
    document.querySelectorAll(".jump").forEach(function (b) { b.hidden = !e; });
    $("back").textContent = e ? "All cases" : "Exhibit B";
    document.title = (e ? e.title + ", " : "") + "Exhibit B: IB Economics examples";
    window.scrollTo(0, 0);
  }

  document.addEventListener("click", function (ev) {
    var el = ev.target.closest("[data-action]"), a = el && el.dataset.action, wasOpen = a === "word" && el.getAttribute("aria-expanded") === "true";
    if (!ev.target.closest("#tip")) closeTip();
    if (!ev.target.closest("#set, #set-button")) settings(false);
    if (!a) return;
    var v = +el.dataset.v;
    if (a === "word") { if (!wasOpen) openTip(el); }
    else if (a === "settings") settings($("set").hidden);
    else if (a === "size") { st.size += 10 * v; applySettings(); save(); }
    else if (a === "lines" || a === "letters") { st[a] += v; applySettings(); save(); }
    else if (a === "font") { st.dys = v === 1; applySettings(); save(); }
    else if (a === "skip") { ev.preventDefault(); view.focus(); }
    else if (a === "jump") $(el.dataset.to).scrollIntoView();
    else if (a === "all") {
      var open = el.textContent === "Open all";
      view.querySelectorAll("#steps > details").forEach(function (d, i) {
        if (open) d.removeAttribute("name");
        d.open = open || i === 0;
        if (!open) d.setAttribute("name", "step");
      });
      el.textContent = open ? "Close all but the first" : "Open all";
    }
    else if (a === "state") {
      st.s[el.dataset.id] = v; save();
      el.parentNode.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b === el)); });
    }
    else if (a === "recall") { rc = { id: el.dataset.id, i: 0, shown: false, got: [] }; mask(cases[rc.id], true); drawRecall(); }
    else if (a === "recall-stop") {
      var e = cases[rc.id];
      rc = null; mask(e, false); $("recall").innerHTML = recallIntro(e);
    }
    else if (a === "recall-show") { rc.shown = true; drawRecall(); }
    else if (a === "recall-mark") { rc.got[rc.i++] = v === 1; rc.shown = false; drawRecall(); }
    else if (a === "load-embed") {
      var f = document.createElement("iframe");
      f.src = el.dataset.src; f.title = el.dataset.title; f.allowFullscreen = true;
      f.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
      f.setAttribute("allow", "accelerometer; encrypted-media; picture-in-picture; fullscreen");
      el.replaceWith(f);
    }
  });
  document.addEventListener("input", function (ev) {
    var id = ev.target.dataset.write;
    if (id) { st.w[id] = ev.target.value; save(); }
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") { closeTip(); settings(false); }
    if (ev.target.classList.contains("bar") && /^Arrow(Left|Right)$/.test(ev.key)) { ev.preventDefault(); setSplit(st.split + (ev.key === "ArrowLeft" ? -2 : 2)); save(); }
  });
  document.addEventListener("scroll", closeTip, true);
  document.addEventListener("pointerdown", function (ev) {
    var bar = ev.target;
    if (!bar.classList || !bar.classList.contains("bar")) return;
    ev.preventDefault();
    bar.setPointerCapture(ev.pointerId);
    bar.classList.add("drag");
    bar.onpointermove = function (m) { setSplit(100 * m.clientX / innerWidth); };
    bar.onpointerup = bar.onpointercancel = function () { bar.onpointermove = null; bar.classList.remove("drag"); save(); };
  });
  window.addEventListener("hashchange", route);

  applySettings();
  fetch("/definitions/data/economics.json").then(function (r) { return r.json(); }).then(function (list) {
    list.forEach(function (t) { defs[t.term] = t.p.join(" "); });
  }).catch(function () {}).then(route); /* without definitions the page still works, just with no key words */
})();
