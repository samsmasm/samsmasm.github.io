/* Reading lists for /econ, /bm and /thenandnow. Shared by all three.
   Usage: <div class="rd" data-src="/econ/reading.json" data-accent="#145c34" data-label="Topic"></div> then <script src="/reading/reading.js"></script>
   (data-label optional, default Topic). The JSON is written by the vault's "Publish portal reading lists" Action
   (see reading/CLAUDE.md). Never hand-edit it.

   Two views of the same items:
   1. A map. Each unit is a horizontal line with a dot for every topic. Each article appears once, as a node between
      the lines it connects to, joined to each of its topics. The order of the unit lines is chosen to make the
      connections as short as possible, and the gaps between lines grow to fit the articles placed there.
   2. A list below. Each article once: one sentence, the year, a link, and its topics as tags.
   Clicking a topic (dot, tag or menu) filters the list and lights up its articles; clicking an article lights up its
   links and its card. ?topic=3.2 in the address opens one topic. Text only, no innerHTML. */
(function () {
  var NS = "http://www.w3.org/2000/svg";
  var CSS =
    ".rd{--rd-accent:#145c34}" +
    ".rd-map{overflow-x:auto;margin:0 0 18px;border:1px solid var(--line,#e3e0d8);border-radius:12px;background:var(--surface,#fffdf8)}" +
    ".rd-map svg{display:block;min-width:720px;width:100%;height:auto}" +
    ".rd-map .rd-unit{font:700 13px 'Atkinson Hyperlegible',sans-serif;fill:var(--ink,#1e2a4a)}" +
    ".rd-map .rd-code{font:11px 'Atkinson Hyperlegible',sans-serif;fill:var(--muted,#5b6680)}" +
    ".rd-map .rd-yr{font:700 9px 'Atkinson Hyperlegible',sans-serif;fill:var(--rd-accent);pointer-events:none}" +
    ".rd-map .rd-edge{fill:none;stroke:var(--rd-accent);stroke-opacity:.28;stroke-width:1.5}" +
    ".rd-map .rd-edge.on{stroke-opacity:.95;stroke-width:2.5}" +
    ".rd-map .rd-edge.off{stroke-opacity:.07}" +
    ".rd-map .rd-dot{cursor:pointer}" +
    ".rd-map .rd-dot.empty{cursor:default}" +
    ".rd-map .rd-item{cursor:pointer}" +
    ".rd-map .rd-item.off{opacity:.25}" +
    ".rd-map g:focus-visible circle{stroke:var(--amber,#f4a629);stroke-width:4}" +
    ".rd-maphint{color:var(--muted,#5b6680);font-size:.9rem;margin:-10px 0 16px}" +
    ".rd label{display:block;font-weight:700;margin-bottom:6px}" +
    ".rd select{width:100%;font:inherit;padding:11px 12px;border:2px solid var(--masthead,#1e2a4a);border-radius:10px;background:#fff;color:var(--ink,#1e2a4a)}" +
    ".rd h3{font-family:Fraunces,Georgia,serif;font-size:1.1rem;margin:22px 0 10px;color:var(--rd-accent)}" +
    ".rd h3 small{font-family:inherit;font-weight:400;color:var(--muted,#5b6680);font-size:.9rem}" +
    ".rd ul{list-style:none;margin:0;padding:0}" +
    ".rd li{background:var(--surface,#fffdf8);border:1px solid var(--line,#e3e0d8);border-radius:12px;padding:12px 16px;margin-bottom:10px}" +
    ".rd li.sel{border:2px solid var(--rd-accent)}" +
    ".rd li p{margin:0}" +
    ".rd .rd-meta{margin-top:6px;color:var(--muted,#5b6680);font-size:.95rem}" +
    ".rd .rd-meta a{color:var(--rd-accent);margin-left:6px}" +
    ".rd .rd-tags{margin-top:8px;display:flex;flex-wrap:wrap;gap:6px}" +
    ".rd .rd-tags button{font:inherit;font-size:.85rem;padding:2px 9px;border:1px solid var(--rd-accent);border-radius:6px;background:transparent;color:var(--rd-accent);cursor:pointer}" +
    ".rd .rd-tags button.on{background:var(--rd-accent);color:#fff}" +
    ".rd .rd-note{color:var(--muted,#5b6680);font-size:.9rem;margin-top:22px}" +
    ".rd .rd-empty{color:var(--muted,#5b6680);margin-top:16px}" +
    ".rd .rd-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}";

  function el(tag, text, cls) {
    var e = document.createElement(tag);
    if (text != null) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  }
  function sv(tag, attrs, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }
  function host(url) {
    try { return new URL(url).hostname.replace(/^www\./, ""); } catch (e) { return "link"; }
  }
  function monthYear(iso) {
    var m = /^(\d{4})-(\d{2})-\d{2}$/.exec(iso || "");
    if (!m) return "";
    var names = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    return names[+m[2] - 1] + " " + m[1];
  }
  function tagText(t) { return /^\d/.test(t.code) ? t.code : t.name.split(" (")[0]; }
  function topicTitle(t) { return (/^\d/.test(t.code) ? t.code + " " : "") + t.name; }

  /* ---------- layout ---------- */
  var W = 1000, LEFT = 150, RIGHT = 24, R_ITEM = 15, ROW = 40, PAD = 18, LABEL_GAP = 26;

  function permutations(a) {
    if (a.length <= 1) return [a.slice()];
    var out = [];
    a.forEach(function (x, i) {
      var rest = a.slice(0, i).concat(a.slice(i + 1));
      permutations(rest).forEach(function (p) { out.push([x].concat(p)); });
    });
    return out;
  }

  function layout(units, topicPos, items, order) {
    var m = order.length, posOf = {};
    order.forEach(function (u, p) { posOf[u] = p; });
    // which gap each item sits in: gap g is between line g-1 and line g (0 = above the first line, m = below the last)
    var gaps = [];
    for (var g = 0; g <= m; g++) gaps.push([]);
    items.forEach(function (it) {
      var ps = it.units.map(function (u) { return posOf[u]; });
      var mean = ps.reduce(function (a, b) { return a + b; }, 0) / ps.length, gi;
      if (m === 1) gi = 0;
      else if (Math.min.apply(null, ps) === Math.max.apply(null, ps)) gi = ps[0] < m - 1 ? ps[0] + 1 : ps[0];
      else gi = Math.max(1, Math.min(m - 1, Math.round(mean + 0.5)));
      gaps[gi].push(it);
    });
    // pack each gap into rows by the mean x of its topics, nudging right to avoid overlaps
    var place = {}, heights = [];
    gaps.forEach(function (list, gi) {
      list.sort(function (a, b) { return a.ux - b.ux; });
      var rows = [];
      list.forEach(function (it) {
        var x = Math.max(LEFT + R_ITEM, Math.min(W - RIGHT - R_ITEM, it.ux)), r = -1;
        for (var k = 0; k < rows.length; k++) if (x - rows[k] >= 2 * R_ITEM + 6) { r = k; break; }
        if (r < 0 && rows.length < 3) { rows.push(-1e9); r = rows.length - 1; }
        if (r < 0) { r = 0; for (k = 1; k < rows.length; k++) if (rows[k] < rows[r]) r = k; x = rows[r] + 2 * R_ITEM + 6; }
        rows[r] = x;
        place[it.i] = { gap: gi, row: r, x: x };
      });
      heights.push(rows.length ? rows.length * ROW + 2 * PAD : (gi === 0 || gi === m ? 8 : 40));
    });
    // line y positions
    var y = 10, lineY = {}, gapTop = [];
    for (var g2 = 0; g2 <= m; g2++) {
      gapTop.push(y);
      y += heights[g2];
      if (g2 < m) { y += LABEL_GAP / 2; lineY[order[g2]] = y; y += LABEL_GAP; }
    }
    var H = y + (m === 1 ? 50 : 6), cost = 0;
    items.forEach(function (it) {
      var p = place[it.i];
      p.y = gapTop[p.gap] + PAD + p.row * ROW + ROW / 2;
      it.codes.forEach(function (c) {
        var tp = topicPos[c], dx = tp.x - p.x, dy = lineY[tp.unit] - p.y;
        cost += Math.sqrt(dx * dx + dy * dy);
      });
    });
    return { order: order, place: place, lineY: lineY, H: H, cost: cost };
  }

  function bestLayout(units, topicPos, items) {
    var natural = units.map(function (u, i) { return i; }), best = null;
    var perms = units.length <= 6 ? permutations(natural) : [natural];
    perms.forEach(function (p) {
      var L = layout(units, topicPos, items, p.map(function (i) { return units[i]; }));
      if (!best || L.cost < best.cost - 0.5) best = L;
    });
    return best;
  }

  /* ---------- render ---------- */
  function render(root, data) {
    var topics = data.topics || [];
    var items = (data.items || []).filter(function (i) { return /^https?:\/\//.test(i.u); });
    var word = root.dataset.label || "Topic";
    var byCode = {}, units = [], unitTopics = {};
    topics.forEach(function (t) {
      byCode[t.code] = t;
      if (!(t.unit in unitTopics)) { unitTopics[t.unit] = []; units.push(t.unit); }
      unitTopics[t.unit].push(t);
    });
    var counts = {};
    topics.forEach(function (t) { counts[t.code] = 0; });
    items.forEach(function (i) { i.t.forEach(function (c) { if (c in counts) counts[c]++; }); });

    root.textContent = "";
    if (!items.length) {
      root.appendChild(el("p", "Nothing here yet. Articles will appear here, sorted by " + word.toLowerCase() + ".", "rd-empty"));
      return;
    }

    // topic x positions, evenly along each unit line
    var topicPos = {};
    units.forEach(function (u) {
      var list = unitTopics[u], span = W - LEFT - RIGHT;
      list.forEach(function (t, k) { topicPos[t.code] = { x: LEFT + (k + 0.5) * span / list.length, unit: u }; });
    });
    var nodes = items.map(function (it, i) {
      var codes = it.t.filter(function (c) { return c in topicPos; });
      var xs = codes.map(function (c) { return topicPos[c].x; });
      var us = [];
      codes.forEach(function (c) { if (us.indexOf(topicPos[c].unit) < 0) us.push(topicPos[c].unit); });
      return { i: i, codes: codes, units: us, ux: xs.reduce(function (a, b) { return a + b; }, 0) / (xs.length || 1) };
    }).filter(function (n) { return n.codes.length; });
    var L = bestLayout(units, topicPos, nodes);

    var state = { topic: "", item: -1 };

    // map
    var map = el("div", null, "rd-map");
    var svg = sv("svg", { viewBox: "0 0 " + W + " " + Math.ceil(L.H), role: "group", "aria-label": "Map of articles and the " + word.toLowerCase() + "s they connect to" });
    map.appendChild(svg);
    var gEdges = sv("g", {}), gLines = sv("g", {}), gItems = sv("g", {});
    svg.appendChild(gEdges); svg.appendChild(gLines); svg.appendChild(gItems);

    var edgeEls = [], itemEls = {}, dotEls = {};
    units.forEach(function (u) {
      var y = L.lineY[u];
      gLines.appendChild(sv("line", { x1: LEFT - 8, x2: W - RIGHT, y1: y, y2: y, stroke: "#1e2a4a", "stroke-opacity": ".3", "stroke-width": 2 }));
      var name = units.length === 1 ? "" : u.replace(/^Unit (\d+) /, "$1 ");
      if (name) {
        // up to two lines, split at a space near the middle
        var tx = sv("text", { x: 8, y: y + 4, "class": "rd-unit" }), lines = [name];
        if (name.length > 18) { var cut = name.lastIndexOf(" ", 18); if (cut < 4) cut = name.indexOf(" ", 4); if (cut > 0) lines = [name.slice(0, cut), name.slice(cut + 1)]; }
        lines.forEach(function (s, k) { tx.appendChild(sv("tspan", { x: 8, dy: k ? 15 : (lines.length > 1 ? -4 : 0) }, s)); });
        gLines.appendChild(tx);
      }
      unitTopics[u].forEach(function (t) {
        var p = topicPos[t.code], has = counts[t.code] > 0;
        var g = sv("g", { "class": "rd-dot" + (has ? "" : " empty") });
        g.appendChild(sv("title", {}, topicTitle(t) + (has ? " (" + counts[t.code] + ")" : "")));
        g.appendChild(sv("circle", { cx: p.x, cy: y, r: has ? 6 : 4, fill: has ? "var(--rd-accent)" : "#fffdf8", stroke: has ? "var(--rd-accent)" : "#5b6680", "stroke-width": 1.5 }));
        if (units.length === 1) {
          // one long timeline: code, then the unit name, staggered so neighbours don't collide
          var k1 = unitTopics[u].indexOf(t), dy = 19 + (k1 % 2) * 28;
          var tl = sv("text", { x: p.x, y: y + dy, "text-anchor": "middle", "class": "rd-code" });
          tl.appendChild(sv("tspan", { x: p.x, "font-weight": 700 }, t.code));
          tl.appendChild(sv("tspan", { x: p.x, dy: 13 }, t.name));
          g.appendChild(tl);
        } else g.appendChild(sv("text", { x: p.x, y: y + 19, "text-anchor": "middle", "class": "rd-code" }, /^\d/.test(t.code) ? t.code.replace(/^\d+\./, ".") : "T"));
        if (has) {
          g.setAttribute("tabindex", "0"); g.setAttribute("role", "button");
          g.setAttribute("aria-label", topicTitle(t));
          g.addEventListener("click", function () { pickTopic(state.topic === t.code ? "" : t.code); });
          g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pickTopic(t.code); } });
        }
        dotEls[t.code] = g;
        gLines.appendChild(g);
      });
    });
    nodes.forEach(function (n) {
      var p = L.place[n.i], it = items[n.i];
      n.codes.forEach(function (c) {
        var tp = topicPos[c], ty = L.lineY[tp.unit], my = (p.y + ty) / 2;
        var path = sv("path", { d: "M" + p.x + "," + p.y + " C" + p.x + "," + my + " " + tp.x + "," + my + " " + tp.x + "," + ty, "class": "rd-edge" });
        path._item = n.i; path._code = c;
        edgeEls.push(path); gEdges.appendChild(path);
      });
      var g = sv("g", { "class": "rd-item", tabindex: "0", role: "button", "aria-label": it.s + " (" + it.y + ")" });
      g.appendChild(sv("title", {}, it.s + " (" + it.y + ")"));
      g.appendChild(sv("circle", { cx: p.x, cy: p.y, r: R_ITEM, fill: "#fffdf8", stroke: "var(--rd-accent)", "stroke-width": 2 }));
      g.appendChild(sv("text", { x: p.x, y: p.y + 3, "text-anchor": "middle", "class": "rd-yr" }, String(it.y)));
      g.addEventListener("click", function () { pickItem(state.item === n.i ? -1 : n.i, true); });
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pickItem(n.i, true); } });
      itemEls[n.i] = g; gItems.appendChild(g);
    });
    root.appendChild(map);
    root.appendChild(el("p", "Each circle is an article (its year inside), joined to every " + word.toLowerCase() + " it covers. Tap a dot or a circle.", "rd-maphint"));

    // menu
    var id = "rd-topic-" + Math.random().toString(36).slice(2, 7);
    var label = el("label", word); label.setAttribute("for", id);
    var sel = document.createElement("select"); sel.id = id;
    var all = el("option", "All " + word.toLowerCase() + "s (" + items.length + ")"); all.value = ""; sel.appendChild(all);
    units.forEach(function (u) {
      var used = unitTopics[u].filter(function (t) { return counts[t.code] > 0; });
      if (!used.length) return;
      var group = document.createElement("optgroup"); group.label = u;
      used.forEach(function (t) { var o = el("option", topicTitle(t) + " (" + counts[t.code] + ")"); o.value = t.code; group.appendChild(o); });
      sel.appendChild(group);
    });
    var out = el("div"); out.setAttribute("aria-live", "polite");
    root.appendChild(label); root.appendChild(sel); root.appendChild(out);
    var foot = el("p", (data.checked ? "Links last checked " + monthYear(data.checked) + ". " : "") + "Each link opens the original site in a new tab.", "rd-note");

    function highlight() {
      var inTopic = function (i) { return !state.topic || items[i].t.indexOf(state.topic) >= 0; };
      var any = state.topic || state.item >= 0;
      edgeEls.forEach(function (p) {
        var on = state.item >= 0 ? p._item === state.item : (state.topic ? p._code === state.topic : false);
        var off = any && !on && (state.item >= 0 || !inTopic(p._item) || state.topic);
        p.setAttribute("class", "rd-edge" + (on ? " on" : off ? " off" : ""));
      });
      for (var k in itemEls) {
        var i = +k, off = state.item >= 0 ? i !== state.item : !inTopic(i);
        itemEls[k].setAttribute("class", "rd-item" + (any && off ? " off" : ""));
      }
      for (var c in dotEls) {
        var dot = dotEls[c].querySelector("circle"), lit = c === state.topic || (state.item >= 0 && items[state.item].t.indexOf(c) >= 0);
        dot.setAttribute("r", counts[c] > 0 ? (lit ? 9 : 6) : 4);
      }
    }

    function draw() {
      out.textContent = "";
      var list = items.map(function (it, i) { return i; }).filter(function (i) { return !state.topic || items[i].t.indexOf(state.topic) >= 0; });
      var h = el("h3", state.topic ? topicTitle(byCode[state.topic]) + " " : "All articles ");
      h.appendChild(el("small", "(" + list.length + ")"));
      out.appendChild(h);
      var ul = document.createElement("ul");
      list.forEach(function (i) {
        var it = items[i], li = document.createElement("li");
        if (i === state.item) li.className = "sel";
        li.id = root._id + "-i" + i;
        li.appendChild(el("p", it.s));
        var meta = el("p", String(it.y), "rd-meta");
        var a = document.createElement("a");
        a.href = it.u; a.target = "_blank"; a.rel = "noopener noreferrer";
        a.appendChild(document.createTextNode("Read at " + host(it.u)));
        a.appendChild(el("span", " (opens in a new tab)", "rd-sr"));
        meta.appendChild(document.createTextNode(" \u00b7"));
        meta.appendChild(a);
        li.appendChild(meta);
        var tags = el("div", null, "rd-tags");
        it.t.forEach(function (c) {
          if (!byCode[c]) return;
          var b = el("button", tagText(byCode[c]), c === state.topic ? "on" : "");
          b.type = "button"; b.title = topicTitle(byCode[c]);
          b.setAttribute("aria-label", "Show " + word.toLowerCase() + " " + topicTitle(byCode[c]));
          b.addEventListener("click", function () { pickTopic(c); });
          tags.appendChild(b);
        });
        li.appendChild(tags);
        ul.appendChild(li);
      });
      out.appendChild(ul);
      out.appendChild(foot);
      highlight();
      try {
        var u = new URL(location.href);
        state.topic ? u.searchParams.set("topic", state.topic) : u.searchParams.delete("topic");
        history.replaceState(null, "", u.pathname + u.search + u.hash);
      } catch (e) {}
    }

    function pickTopic(c) { state.topic = c; state.item = -1; sel.value = c; draw(); }
    function pickItem(i, scroll) {
      state.item = i;
      if (i >= 0 && state.topic && items[i].t.indexOf(state.topic) < 0) { state.topic = ""; sel.value = ""; }
      draw();
      if (scroll && i >= 0) { var li = document.getElementById(root._id + "-i" + i); if (li) li.scrollIntoView({ behavior: "smooth", block: "nearest" }); }
    }

    root._id = "rd" + Math.random().toString(36).slice(2, 7);
    sel.addEventListener("change", function () { pickTopic(sel.value); });
    var start = new URLSearchParams(location.search).get("topic");
    if (start && byCode[start] && counts[start]) { state.topic = start; sel.value = start; }
    draw();
  }

  function init() {
    var s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s);
    Array.prototype.forEach.call(document.querySelectorAll(".rd[data-src]"), function (root) {
      if (root.dataset.accent) root.style.setProperty("--rd-accent", root.dataset.accent);
      root.textContent = "Loading\u2026";
      fetch(root.dataset.src, { cache: "no-cache" })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (d) { render(root, d); })
        .catch(function () { root.textContent = "The reading list could not be loaded. Try again in a minute."; });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
