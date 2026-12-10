/*
  Resource embeds. Turns a resource { type, title, url, note } into HTML.
  - Empty url: a placeholder slot
  - YouTube, Vimeo, Google Slides: a click-to-load facade (nothing loads until clicked)
  - Direct .mp4/.webm and audio files: native players
  - Anything else: a link card
  Every embed also shows an "Open in new tab" link, which works even where iframes are blocked.
*/
(function (root) {
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  var TYPE_LABEL = { video: "Watch", article: "Read", data: "Data", audio: "Listen", slides: "Slides" };

  function parse(url) {
    if (!url) return { kind: "empty" };
    var u;
    try { u = new URL(url); } catch (e) { return { kind: "invalid" }; }
    if (u.protocol !== "https:" && u.protocol !== "http:") return { kind: "invalid" };
    var h = u.hostname.replace(/^www\./, "");

    if (h === "youtube.com" || h === "m.youtube.com" || h === "youtu.be" || h === "youtube-nocookie.com") {
      var id = null;
      if (h === "youtu.be") id = u.pathname.slice(1);
      else if (u.pathname === "/watch") id = u.searchParams.get("v");
      else {
        var m = u.pathname.match(/^\/(embed|shorts|live)\/([\w-]{11})/);
        if (m) id = m[2];
      }
      var t = parseInt(u.searchParams.get("t") || u.searchParams.get("start") || "0", 10) || 0;
      if (id && /^[\w-]{11}$/.test(id)) {
        return {
          kind: "iframe", provider: "YouTube", ratio: "16 / 9", open: url,
          src: "https://www.youtube-nocookie.com/embed/" + id + "?rel=0" + (t ? "&start=" + t : "")
        };
      }
    }
    if (h === "vimeo.com") {
      var vm = u.pathname.match(/^\/(\d+)/);
      if (vm) return { kind: "iframe", provider: "Vimeo", ratio: "16 / 9", open: url, src: "https://player.vimeo.com/video/" + vm[1] };
    }
    if (h === "docs.google.com") {
      var gm = u.pathname.match(/^\/presentation\/d\/([\w-]+)/);
      if (gm) return { kind: "iframe", provider: "Google Slides", ratio: "16 / 9", open: url, src: "https://docs.google.com/presentation/d/" + gm[1] + "/embed" };
    }
    if (/\.(mp4|webm)$/i.test(u.pathname)) return { kind: "video", src: url, open: url };
    if (/\.(mp3|m4a|ogg|wav)$/i.test(u.pathname)) return { kind: "audio", src: url, open: url };
    return { kind: "link", host: h, open: url };
  }

  function render(res) {
    var type = TYPE_LABEL[res.type] ? res.type : "article";
    var p = parse(res.url);
    var title = esc(res.title || "Untitled resource");

    if (p.kind === "empty" || p.kind === "invalid") {
      return '<div class="slot" data-type="' + type + '">' +
        '<span class="slot-label">' + TYPE_LABEL[type] + " slot</span>" +
        "<span>" + (p.kind === "invalid" ? "This link is not valid yet" : "Link to be added") + "</span></div>";
    }
    var open = '<a class="open-link" href="' + esc(p.open) + '" target="_blank" rel="noopener">Open in new tab</a>';

    if (p.kind === "iframe") {
      return '<div class="embed" style="aspect-ratio:' + p.ratio + '">' +
        '<button type="button" class="facade" data-action="load-embed" data-src="' + esc(p.src) + '" data-title="' + title + '">' +
        '<span class="play" aria-hidden="true"></span>' +
        '<span class="facade-text">Load ' + esc(p.provider) + " player</span></button></div>" + open;
    }
    if (p.kind === "video") {
      return '<video class="media" controls preload="metadata" src="' + esc(p.src) + '"></video>' + open;
    }
    if (p.kind === "audio") {
      return '<audio class="media" controls preload="none" src="' + esc(p.src) + '"></audio>' + open;
    }
    return '<a class="link-card" href="' + esc(p.open) + '" target="_blank" rel="noopener">' +
      '<span class="link-host">' + esc(p.host) + "</span><span>" + title + "</span></a>";
  }

  var api = { parse: parse, render: render, esc: esc, TYPE_LABEL: TYPE_LABEL };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.CaseEmbed = api;
})(typeof window !== "undefined" ? window : this);
