/* Reading map for /econ, /bm and /thenandnow. Shared by all three.
   Usage: <div class="rd" data-src="/econ/reading.json" data-accent="#145c34" data-label="Topic"></div>
          <script src="/reading/reading.js?v=..."></script>   (bump v after any change: Cloudflare caches this file)
   The JSON is written by the vault's "Publish portal reading lists" Action (see reading/CLAUDE.md). Never hand-edit it.

   Design (Sam, 2026-12-21, from a ChatGPT critique):
   - Curriculum first: each unit is a fixed lane, in syllabus order, holding its topics as chips. A chip shows how
     many articles it has. No article cards are shown until a topic is chosen.
   - Choosing a topic opens its articles as cards directly under that topic's lane. Each article appears once.
   - Connections are the point: curved lines run from every card to every topic it covers, bright to the chosen
     topic and muted to the others, drawn with a short animation. Clicking a line, a lit chip or a card's
     "also connects to" tag moves to that topic, so students can follow the links across the course.
   - Cards are ordered so each sits as near as it can to the topics it connects to.
   - "Browse all" at the bottom lists every article once, for anyone who wants the plain list.
   - A pair (item with `p`) is one "Read together" card: its own sentence, then each article in order.
   ?topic=3.2 in the address opens one topic. Text only, no innerHTML. */
(function () {
  var NS = "http://www.w3.org/2000/svg";
  var CSS =
    ".rd{--rd-accent:#145c34;position:relative}" +
    ".rd-hint{color:var(--muted,#5b6680);margin:0 0 14px}" +
    ".rd-lanes{position:relative}" +
    ".rd-svg{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:visible;z-index:2}" +
    ".rd-svg path{fill:none;stroke:var(--rd-accent)}" +
    ".rd-svg path.main{stroke-width:2.6;stroke-opacity:.9}" +
    ".rd-svg path.side{stroke-width:1.6;stroke-opacity:.4;stroke-dasharray:5 5}" +
    ".rd-svg path.hit{stroke-width:14;stroke-opacity:0;pointer-events:stroke;cursor:pointer}" +
    ".rd-svg path.draw{transition:stroke-dashoffset .6s ease-out}" +
    ".rd-lane{position:relative;background:var(--surface,#fffdf8);border:1px solid var(--line,#e3e0d8);border-left:5px solid var(--rd-accent);border-radius:12px;padding:12px 14px 14px;margin:0 0 12px}" +
    ".rd-lane h3{position:relative;z-index:3;background:var(--surface,#fffdf8);margin:0 0 10px;font-family:Fraunces,Georgia,serif;font-size:1.05rem;color:var(--ink,#1e2a4a);display:flex;gap:10px;align-items:baseline}" +
    ".rd-lane h3 b{color:var(--rd-accent);font-variant-numeric:lining-nums}" +
    ".rd-chips{display:flex;flex-wrap:wrap;gap:7px}" +
    ".rd-chip{position:relative;z-index:3;font:inherit;font-size:.9rem;line-height:1.25;text-align:left;padding:6px 10px;border:1px solid var(--line,#e3e0d8);border-radius:8px;background:#fff;color:var(--ink,#1e2a4a);cursor:pointer;transition:background .3s,border-color .3s,color .3s}" +
    ".rd-chip .c{font-weight:700;margin-right:5px}" +
    ".rd-chip .n{display:inline-block;min-width:1.4em;margin-left:6px;padding:0 5px;border-radius:6px;background:var(--rd-accent);color:#fff;font-size:.78rem;text-align:center}" +
    ".rd-chip.empty{color:var(--muted,#5b6680);background:var(--surface,#fffdf8);border-style:dashed;cursor:default}" +
    ".rd-chip.has{border-color:var(--rd-accent)}" +
    ".rd-chip.linked{background:#eef3ef;background:color-mix(in srgb,var(--rd-accent) 12%,#fff);border-width:2px;padding:5px 9px}" +
    ".rd-chip.sel{background:var(--rd-accent);color:#fff}" +
    ".rd-chip.sel .n{background:#fff;color:var(--rd-accent)}" +
    ".rd-chip:focus-visible,.rd button:focus-visible,.rd a:focus-visible{outline:3px solid var(--amber,#f4a629);outline-offset:2px}" +
    ".rd-panel{position:relative;z-index:3;margin:-2px 0 16px;padding:6px 0 4px;opacity:0;transform:translateY(-8px);transition:opacity .45s ease,transform .45s ease}" +
    ".rd-panel.in{opacity:1;transform:none}" +
    ".rd-panel h4{position:relative;z-index:3;background:var(--bg,#f7f6f2);margin:0;font-size:.95rem;color:var(--muted,#5b6680);font-weight:700;display:flex;justify-content:space-between;gap:10px;align-items:baseline}" +
    ".rd-panel h4 button{font:inherit;font-size:.9rem;font-weight:400;border:0;background:none;color:var(--rd-accent);text-decoration:underline;cursor:pointer;padding:0}" +
    ".rd-cards{display:flex;flex-wrap:wrap;gap:12px;margin-top:40px}" +
    ".rd-card{flex:1 1 230px;max-width:340px;background:#fff;border:2px solid var(--rd-accent);border-radius:12px;padding:12px 14px}" +
    ".rd-card p{margin:0}" +
    ".rd-card .s{font-weight:700;line-height:1.35}" +
    ".rd-card .m{margin-top:6px;color:var(--muted,#5b6680);font-size:.93rem}" +
    ".rd-card .m a{color:var(--rd-accent);margin-left:4px}" +
    ".rd-card .also{margin-top:8px;font-size:.85rem;color:var(--muted,#5b6680)}" +
    ".rd-card .also button,.rd-all .tags button{font:inherit;font-size:.84rem;margin:5px 5px 0 0;padding:2px 8px;border:1px solid var(--rd-accent);border-radius:6px;background:transparent;color:var(--rd-accent);cursor:pointer;text-align:left}" +
    ".rd-card.pair{max-width:460px;flex-basis:300px}" +
    ".rd-card .tog,.rd-all .tog{display:inline-block;margin-bottom:6px;font-size:.78rem;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--rd-accent)}" +
    ".rd ol.mem{margin:10px 0 0;padding:0 0 0 1.4em}" +
    ".rd ol.mem li{margin:0 0 8px;padding:0;border:0;background:none;font-weight:400}" +
    ".rd ol.mem li p{margin:0}" +
    ".rd ol.mem .m{margin-top:2px}" +
    ".rd-all{margin-top:22px}" +
    ".rd-all summary{cursor:pointer;font-weight:700;color:var(--rd-accent)}" +
    ".rd-all ul{list-style:none;margin:12px 0 0;padding:0}" +
    ".rd-all li{background:var(--surface,#fffdf8);border:1px solid var(--line,#e3e0d8);border-radius:12px;padding:10px 14px;margin-bottom:8px}" +
    ".rd-all li p{margin:0}" +
    ".rd-all .m{margin-top:4px;color:var(--muted,#5b6680);font-size:.93rem}" +
    ".rd-all .m a{color:var(--rd-accent);margin-left:4px}" +
    ".rd-note{color:var(--muted,#5b6680);font-size:.9rem;margin-top:18px}" +
    ".rd-empty{color:var(--muted,#5b6680);margin-top:16px}" +
    ".rd-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}" +
    "@media (prefers-reduced-motion:reduce){.rd-panel,.rd-svg path.draw,.rd-chip{transition:none}}";

  function el(tag, text, cls) {
    var e = document.createElement(tag);
    if (text != null) e.textContent = text;
    if (cls) e.className = cls;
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
  function isNum(t) { return /^\d/.test(t.code); }
  function title(t) { return (isNum(t) ? t.code + " " : "") + t.name; }
  function shortTitle(t) { var s = title(t).replace(/ \(HL\)$/, ""); return s.length > 34 ? s.slice(0, 32) + "\u2026" : s; }
  function link(url) {
    var a = document.createElement("a");
    a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
    a.appendChild(document.createTextNode("Read at " + host(url)));
    a.appendChild(el("span", " (opens in a new tab)", "rd-sr"));
    return a;
  }

  /* The body of one card or list entry. A pair ("read together") shows its own sentence, then each article
     in reading order with its sentence, year and link. */
  function fill(box, it, headCls) {
    if (it.p && it.p.length) {
      box.appendChild(el("span", "Read together", "tog"));
      box.appendChild(el("p", it.s, headCls));
      box.appendChild(el("p", it.y0 && it.y0 !== it.y ? it.y0 + " and " + it.y : String(it.y), "m"));
      var ol = el("ol", null, "mem");
      it.p.forEach(function (m) {
        var li = el("li");
        li.appendChild(el("p", m.s));
        var meta = el("p", String(m.y) + " \u00b7", "m"); meta.appendChild(link(m.u)); li.appendChild(meta);
        ol.appendChild(li);
      });
      box.appendChild(ol);
    } else {
      box.appendChild(el("p", it.s, headCls));
      var meta2 = el("p", String(it.y) + " \u00b7", "m"); meta2.appendChild(link(it.u)); box.appendChild(meta2);
    }
  }

  function render(root, data) {
    var topics = data.topics || [];
    var items = (data.items || []).filter(function (i) { return /^https?:\/\//.test(i.u); });
    var word = (root.dataset.label || "Topic").toLowerCase();
    var reduce = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    var byCode = {}, units = [], unitTopics = {}, counts = {};
    topics.forEach(function (t) {
      byCode[t.code] = t; counts[t.code] = 0;
      if (!(t.unit in unitTopics)) { unitTopics[t.unit] = []; units.push(t.unit); }
      unitTopics[t.unit].push(t);
    });
    items.forEach(function (i) { i.t = i.t.filter(function (c) { return c in byCode; }); i.t.forEach(function (c) { counts[c]++; }); });

    root.textContent = "";
    if (!items.length) { root.appendChild(el("p", "Nothing here yet. Articles will appear here, sorted by " + word + ".", "rd-empty")); return; }

    root.appendChild(el("p", "Tap a " + word + " to see its reading. Lines show which other parts of the course each article connects to.", "rd-hint"));
    var lanesBox = el("div", null, "rd-lanes");
    var svg = document.createElementNS(NS, "svg"); svg.setAttribute("class", "rd-svg"); svg.setAttribute("aria-hidden", "true");
    lanesBox.appendChild(svg);
    root.appendChild(lanesBox);

    var chips = {}, laneEls = {};
    var state = { topic: "" }, panel = null, timers = [];

    units.forEach(function (u) {
      var lane = el("section", null, "rd-lane");
      var h = el("h3");
      var m = /^Unit (\d+) (.*)$/.exec(u);
      if (m) { h.appendChild(el("b", ("0" + m[1]).slice(-2))); h.appendChild(document.createTextNode(m[2])); }
      else h.appendChild(document.createTextNode(u));
      lane.appendChild(h);
      var row = el("div", null, "rd-chips");
      unitTopics[u].forEach(function (t) {
        var n = counts[t.code];
        var b = el("button", null, "rd-chip " + (n ? "has" : "empty"));
        b.type = "button";
        if (isNum(t)) b.appendChild(el("span", t.code, "c"));
        b.appendChild(document.createTextNode(t.name));
        if (n) { b.appendChild(el("span", String(n), "n")); b.setAttribute("aria-label", title(t) + ", " + n + " article" + (n > 1 ? "s" : "")); }
        else { b.setAttribute("aria-disabled", "true"); b.title = "No reading yet"; }
        b.addEventListener("click", function () { if (n) pick(state.topic === t.code ? "" : t.code); });
        chips[t.code] = b; row.appendChild(b);
      });
      lane.appendChild(row);
      laneEls[u] = lane;
      lanesBox.appendChild(lane);
    });

    function chipX(code) { var r = chips[code].getBoundingClientRect(); return r.left + r.width / 2; }

    function openPanel(code) {
      var t = byCode[code];
      // order cards by the mean horizontal position of every topic each one connects to
      var list = items.filter(function (i) { return i.t.indexOf(code) >= 0; }).map(function (it) {
        var xs = it.t.map(chipX);
        return { it: it, x: xs.reduce(function (a, b) { return a + b; }, 0) / xs.length };
      }).sort(function (a, b) { return a.x - b.x || b.it.y - a.it.y; }).map(function (o) { return o.it; });

      var p = el("div", null, "rd-panel");
      p.setAttribute("aria-live", "polite");
      var h = el("h4", list.length + " article" + (list.length > 1 ? "s" : "") + " on " + title(t));
      var close = el("button", "Close"); close.type = "button"; close.addEventListener("click", function () { pick(""); });
      h.appendChild(close); p.appendChild(h);
      var cards = el("div", null, "rd-cards");
      list.forEach(function (it) {
        var c = el("article", null, "rd-card" + (it.p ? " pair" : ""));
        c._item = it;
        fill(c, it, "s");
        var others = it.t.filter(function (x) { return x !== code; });
        if (others.length) {
          var also = el("div", null, "also");
          also.appendChild(el("div", "Also connects to:"));
          others.forEach(function (x) {
            var b = el("button", shortTitle(byCode[x])); b.type = "button"; b.title = title(byCode[x]);
            b.addEventListener("click", function () { pick(x); });
            also.appendChild(b);
          });
          c.appendChild(also);
        }
        cards.appendChild(c);
      });
      p.appendChild(cards);
      var lane = laneEls[t.unit];
      lane.parentNode.insertBefore(p, lane.nextSibling);
      p.getBoundingClientRect();
      p.classList.add("in");
      return p;
    }

    function clearLines() { while (svg.firstChild) svg.removeChild(svg.firstChild); }

    function drawLines(animate) {
      clearLines();
      if (!panel || !state.topic) return;
      var box = lanesBox.getBoundingClientRect();
      svg.setAttribute("viewBox", "0 0 " + box.width + " " + box.height);
      var paths = [];
      Array.prototype.forEach.call(panel.querySelectorAll(".rd-card"), function (card) {
        var cr = card.getBoundingClientRect();
        card._item.t.forEach(function (code) {
          var r = chips[code].getBoundingClientRect();
          var above = r.bottom <= cr.top + 2;
          var cx = r.left + r.width / 2 - box.left, cy = (above ? r.bottom : r.top) - box.top;
          var px = Math.max(cr.left + 16, Math.min(cr.right - 16, r.left + r.width / 2)) - box.left;
          var py = (above ? cr.top : cr.bottom) - box.top;
          var bend = Math.max(28, Math.abs(py - cy) * 0.45) * (above ? -1 : 1);
          var d = "M" + px + "," + py + " C" + px + "," + (py + bend) + " " + cx + "," + (cy - bend) + " " + cx + "," + cy;
          var main = code === state.topic;
          var vis = document.createElementNS(NS, "path");
          vis.setAttribute("d", d); vis.setAttribute("class", main ? "main" : "side");
          svg.appendChild(vis); paths.push(vis);
          if (!main) {
            var hit = document.createElementNS(NS, "path");
            hit.setAttribute("d", d); hit.setAttribute("class", "hit");
            var tip = document.createElementNS(NS, "title"); tip.textContent = "Go to " + title(byCode[code]);
            hit.appendChild(tip);
            hit.addEventListener("click", function () { pick(code); });
            svg.appendChild(hit);
          }
        });
      });
      if (animate && !reduce) {
        paths.forEach(function (p) {
          var len = Math.ceil(p.getTotalLength()), side = p.getAttribute("class") === "side";
          p.style.strokeDasharray = len + " " + len; p.style.strokeDashoffset = len;
          p.getBoundingClientRect();
          p.classList.add("draw"); p.style.strokeDashoffset = 0;
          timers.push(setTimeout(function () { p.classList.remove("draw"); p.style.strokeDasharray = side ? "5 5" : ""; p.style.strokeDashoffset = ""; }, 650));
        });
      }
    }

    function lightChips() {
      var linked = {};
      if (state.topic) items.forEach(function (i) { if (i.t.indexOf(state.topic) >= 0) i.t.forEach(function (c) { linked[c] = 1; }); });
      for (var c in chips) {
        var b = chips[c];
        b.className = (counts[c] ? "rd-chip has" : "rd-chip empty") + (c === state.topic ? " sel" : linked[c] ? " linked" : "");
        if (counts[c]) b.setAttribute("aria-pressed", c === state.topic ? "true" : "false");
      }
    }

    function later(fn, ms) { timers.push(setTimeout(fn, reduce ? 0 : ms)); }

    function pick(code) {
      state.topic = code;
      timers.forEach(clearTimeout); timers = [];
      clearLines();
      var hadPanel = !!panel;
      if (panel) { var old = panel; panel = null; old.classList.remove("in"); later(function () { if (old.parentNode) old.parentNode.removeChild(old); }, 280); }
      lightChips();
      if (code) {
        later(function () {
          panel = openPanel(code);
          later(function () { drawLines(true); }, 460);
        }, hadPanel ? 300 : 0);
        var lane = laneEls[byCode[code].unit], top = lane.getBoundingClientRect().top;
        if (top < 0 || top > innerHeight * 0.55) lane.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      }
      try {
        var u = new URL(location.href);
        code ? u.searchParams.set("topic", code) : u.searchParams.delete("topic");
        history.replaceState(null, "", u.pathname + u.search + u.hash);
      } catch (e) {}
    }

    var rz = 0;
    addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { drawLines(false); }, 120); });
    root.addEventListener("keydown", function (e) { if (e.key === "Escape" && state.topic) pick(""); });

    // browse all, each article once
    var all = el("details", null, "rd-all");
    all.appendChild(el("summary", "Browse all " + items.length + " articles"));
    var ul = el("ul");
    items.forEach(function (it) {
      var li = el("li");
      fill(li, it, "");
      var tags = el("div", null, "tags");
      it.t.forEach(function (c) {
        var b = el("button", shortTitle(byCode[c])); b.type = "button"; b.title = title(byCode[c]);
        b.addEventListener("click", function () { all.open = false; pick(c); });
        tags.appendChild(b);
      });
      li.appendChild(tags);
      ul.appendChild(li);
    });
    all.appendChild(ul);
    root.appendChild(all);
    root.appendChild(el("p", (data.checked ? "Links last checked " + monthYear(data.checked) + ". " : "") + "Each link opens the original site in a new tab.", "rd-note"));

    var start = new URLSearchParams(location.search).get("topic");
    if (start && counts[start]) pick(start); else lightChips();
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
