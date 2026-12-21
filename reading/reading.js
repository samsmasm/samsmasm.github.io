/* Reading list for the /econ and /bm portals. Shared by both.
   Usage: <div class="rd" data-src="/econ/reading.json" data-accent="#145c34" data-label="Topic"></div> (data-label optional, default Topic) then <script src="/reading/reading.js"></script>
   The JSON is written by the vault's "Publish portal reading lists" Action (see reading/CLAUDE.md). Never hand-edit it.
   Each item shows one sentence, the year and a link. A topic menu filters it; ?topic=3.2 in the address opens one topic. */
(function () {
  var CSS =
    ".rd{--rd-accent:#145c34}" +
    ".rd label{display:block;font-weight:700;margin-bottom:6px}" +
    ".rd select{width:100%;font:inherit;padding:11px 12px;border:2px solid var(--masthead,#1e2a4a);border-radius:10px;background:#fff;color:var(--ink,#1e2a4a)}" +
    ".rd h3{font-family:Fraunces,Georgia,serif;font-size:1.1rem;margin:26px 0 10px;color:var(--rd-accent)}" +
    ".rd h3 small{font-family:inherit;font-weight:400;color:var(--muted,#5b6680);font-size:.9rem}" +
    ".rd ul{list-style:none;margin:0;padding:0}" +
    ".rd li{background:var(--surface,#fffdf8);border:1px solid var(--line,#e3e0d8);border-radius:12px;padding:12px 16px;margin-bottom:10px}" +
    ".rd li p{margin:0}" +
    ".rd .rd-meta{margin-top:6px;color:var(--muted,#5b6680);font-size:.95rem}" +
    ".rd .rd-meta a{color:var(--rd-accent);margin-left:6px}" +
    ".rd .rd-note{color:var(--muted,#5b6680);font-size:.9rem;margin-top:22px}" +
    ".rd .rd-empty{color:var(--muted,#5b6680);margin-top:16px}" +
    ".rd .rd-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}";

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

  function render(root, data) {
    var topics = data.topics || [], items = (data.items || []).filter(function (i) { return /^https?:\/\//.test(i.u); });
    var byCode = {}, counts = {};
    topics.forEach(function (t) { byCode[t.code] = t; counts[t.code] = 0; });
    items.forEach(function (i) { i.t.forEach(function (c) { if (c in counts) counts[c]++; }); });

    root.textContent = "";
    if (!items.length) {
      root.appendChild(el("p", "Nothing here yet. Articles will appear here, sorted by topic.", "rd-empty"));
      return;
    }

    var id = "rd-topic-" + Math.random().toString(36).slice(2, 7);
    var word = root.dataset.label || "Topic";
    var label = el("label", word); label.setAttribute("for", id);
    var sel = document.createElement("select"); sel.id = id;
    var all = el("option", "All " + word.toLowerCase() + "s (" + items.length + ")"); all.value = ""; sel.appendChild(all);
    var group = null, lastUnit = null;
    topics.forEach(function (t) {
      if (t.unit !== lastUnit) { group = document.createElement("optgroup"); group.label = t.unit; sel.appendChild(group); lastUnit = t.unit; }
      var o = el("option", (/^\d/.test(t.code) ? t.code + " " : "") + t.name + " (" + counts[t.code] + ")"); o.value = t.code; group.appendChild(o);
    });
    var out = el("div"); out.setAttribute("aria-live", "polite");
    root.appendChild(label); root.appendChild(sel); root.appendChild(out);

    var note = "";
    if (data.checked) note = "Links last checked " + monthYear(data.checked) + ". ";
    var foot = el("p", note + "Each link opens the original site in a new tab.", "rd-note");

    function draw() {
      var want = sel.value, shown = want ? [byCode[want]] : topics;
      out.textContent = "";
      shown.forEach(function (t) {
        var list = items.filter(function (i) { return i.t.indexOf(t.code) >= 0; });
        if (!list.length) return;
        var h = el("h3", (/^\d/.test(t.code) ? t.code + " " : "") + t.name + " ");
        h.appendChild(el("small", "(" + list.length + ")"));
        out.appendChild(h);
        var ul = document.createElement("ul");
        list.forEach(function (i) {
          var li = document.createElement("li");
          li.appendChild(el("p", i.s));
          var meta = el("p", String(i.y), "rd-meta");
          var a = document.createElement("a");
          a.href = i.u; a.target = "_blank"; a.rel = "noopener noreferrer";
          a.appendChild(document.createTextNode("Read at " + host(i.u)));
          a.appendChild(el("span", " (opens in a new tab)", "rd-sr"));
          meta.appendChild(document.createTextNode(" \u00b7"));
          meta.appendChild(a);
          li.appendChild(meta);
          ul.appendChild(li);
        });
        out.appendChild(ul);
      });
      out.appendChild(foot);
      try {
        var u = new URL(location.href);
        want ? u.searchParams.set("topic", want) : u.searchParams.delete("topic");
        history.replaceState(null, "", u.pathname + u.search + u.hash);
      } catch (e) {}
    }

    sel.addEventListener("change", draw);
    var start = new URLSearchParams(location.search).get("topic");
    if (start && byCode[start]) sel.value = start;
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
