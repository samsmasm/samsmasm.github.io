/* The walk maker: finds the walk of a given length that passes the most places. No page code here, so test/route.js can run it.
   Streets come from graph/*.bin, made by walks/tools/graph.py (the tile format is described there). */
(function (root) {
  const RAD = Math.PI / 180, M = 111320;

  class Streets {
    constructor(lat, tile, unit) {
      this.k = M * Math.cos(lat * RAD); this.tile = tile; this.unit = unit;
      this.node = new Map(); this.adj = []; this.edges = [];           // edge: {p: [x, y, ...] in units, d: [metres along], len, a, b}
    }
    id(x, y) { const key = x * 1e8 + y; let n = this.node.get(key); if (n === undefined) { n = this.adj.length; this.node.set(key, n); this.adj.push([]); } return n; }
    add(bytes, tx, ty) {
      const kx = this.k * this.unit, ky = M * this.unit; let i = 0;
      const num = () => { let n = 0, f = 1, b; do { b = bytes[i++]; n += (b & 127) * f; f *= 128; } while (b > 127); return n; }, step = () => { const n = num(); return n % 2 ? -(n + 1) / 2 : n / 2; };
      let ox = Math.round(tx * this.tile / this.unit), oy = Math.round(ty * this.tile / this.unit);
      while (i < bytes.length) {
        const n = num(), p = [], d = [0]; let x = ox, y = oy;
        for (let j = 0; j < n; j++) {
          x += step(); y += step(); p.push(x, y);
          if (j) d.push(d[j - 1] + Math.hypot((x - p[2 * j - 2]) * kx, (y - p[2 * j - 1]) * ky)); else { ox = x; oy = y; }
        }
        const e = { p, d, len: d[n - 1], a: this.id(p[0], p[1]), b: this.id(p[2 * n - 2], p[2 * n - 1]) }, at = this.edges.push(e) - 1;
        this.adj[e.a].push(at); if (e.b !== e.a) this.adj[e.b].push(at);
      }
    }
    /* The nearest point on any street: {e, at: metres from its a end, off: metres from the place, x, y} */
    snap(lat, lon, max = 250) {
      const kx = this.k * this.unit, ky = M * this.unit, X = lon / this.unit, Y = lat / this.unit; let best = null, bd = max;
      for (let e = 0; e < this.edges.length; e++) {
        const { p, d } = this.edges[e];
        for (let j = 0; j + 3 < p.length; j += 2) {
          const ax = (p[j] - X) * kx, ay = (p[j + 1] - Y) * ky, bx = (p[j + 2] - X) * kx, by = (p[j + 3] - Y) * ky;
          if (Math.min(ax, bx) > bd || Math.max(ax, bx) < -bd || Math.min(ay, by) > bd || Math.max(ay, by) < -bd) continue;
          const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L)) : 0, off = Math.hypot(ax + t * dx, ay + t * dy);
          if (off < bd) { bd = off; best = { e, at: d[j / 2] + t * Math.sqrt(L), off, x: p[j] + t * (p[j + 2] - p[j]), y: p[j + 1] + t * (p[j + 3] - p[j + 1]) }; }
        }
      }
      return best;
    }
    /* Shortest distances from one snapped point, up to a limit. Dijkstra with a binary heap. */
    from(s, limit) {
      const n = this.adj.length, dist = new Float64Array(n).fill(Infinity), via = new Int32Array(n).fill(-1), hk = [], hv = [];
      const push = (k, v) => { let i = hk.length; hk.push(k); hv.push(v); while (i) { const q = (i - 1) >> 1; if (hk[q] <= k) break; hk[i] = hk[q]; hv[i] = hv[q]; i = q; } hk[i] = k; hv[i] = v; };
      const pop = () => {
        const k = hk[0], v = hv[0], lk = hk.pop(), lv = hv.pop(), z = hk.length;
        if (z) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= z) break; if (c + 1 < z && hk[c + 1] < hk[c]) c++; if (hk[c] >= lk) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; } hk[i] = lk; hv[i] = lv; }
        return [k, v];
      };
      const E = this.edges[s.e], see = (v, d, e) => { if (d < dist[v] && d <= limit) { dist[v] = d; via[v] = e; push(d, v); } };
      see(E.a, s.at, -1); see(E.b, E.len - s.at, -1);
      while (hk.length) { const [d, v] = pop(); if (d > dist[v]) continue; for (const e of this.adj[v]) { const q = this.edges[e]; see(q.a === v ? q.b : q.a, d + q.len, e); } }
      return { s, dist, via };
    }
    /* Metres from the source of f to another snapped point, and which end of its street you arrive by */
    reach(f, t) {
      const E = this.edges[t.e], a = f.dist[E.a] + t.at, b = f.dist[E.b] + E.len - t.at, off = f.s.off + t.off;
      const direct = f.s.e === t.e ? Math.abs(f.s.at - t.at) : Infinity;
      return direct <= a && direct <= b ? [direct + off, 'direct'] : a <= b ? [a + off, 'a'] : [b + off, 'b'];
    }
    piece(e, from, to) {                                              // part of a street, between two distances along it
      const { p, d } = this.edges[e], lo = Math.min(from, to), hi = Math.max(from, to), out = [];
      const at = m => { let j = 1; while (j < d.length - 1 && d[j] < m) j++; const t = (m - d[j - 1]) / (d[j] - d[j - 1] || 1); return [p[2 * j - 2] + t * (p[2 * j] - p[2 * j - 2]), p[2 * j - 1] + t * (p[2 * j + 1] - p[2 * j - 1])]; };
      out.push(at(lo)); for (let j = 0; j < d.length; j++) if (d[j] > lo && d[j] < hi) out.push([p[2 * j], p[2 * j + 1]]); out.push(at(hi));
      return from > to ? out.reverse() : out;
    }
    path(f, t) {                                                      // the line walked, as [lat, lon]
      const [, how] = this.reach(f, t), T = this.edges[t.e], S = this.edges[f.s.e]; let line = [];
      if (how === 'direct') line = this.piece(t.e, f.s.at, t.at);
      else {
        let v = T[how]; const parts = [this.piece(t.e, how === 'a' ? 0 : T.len, t.at)];
        while (f.via[v] >= 0) { const e = f.via[v], q = this.edges[e], forward = q.b === v; parts.push(this.piece(e, forward ? 0 : q.len, forward ? q.len : 0)); v = forward ? q.a : q.b; }
        const byA = S.a === v && Math.abs(f.dist[v] - f.s.at) < 1e-6; parts.push(this.piece(f.s.e, f.s.at, byA ? 0 : S.len));
        for (const q of parts.reverse()) line.push(...q);
      }
      return line.map(q => [q[1] * this.unit, q[0] * this.unit]);
    }
  }

  /* Which places, and in what order? D is a table of metres with the start at 0. Returns the order that visits the most places
     within the limit; of those, the most starred ones; of those, the shortest. Up to 11 places it tries everything. */
  function choose(D, limit, loop, bonus = []) {
    const n = D.length - 1, back = i => loop ? D[i][0] : 0, near = [];
    for (let i = 1; i <= n; i++) if (D[0][i] + back(i) <= limit) near.push(i);
    const length = o => { let m = 0, p = 0; for (const i of o) { m += D[p][i]; p = i; } return o.length ? m + back(p) : 0; };
    const worth = o => o.reduce((s, i) => s + 1 + (bonus[i] ? 1 / 1024 : 0), 0);
    const better = (a, b) => a.w > b.w + 1e-9 || (a.w > b.w - 1e-9 && a.m < b.m - .01);
    if (!near.length) return [];
    if (near.length <= 11) {
      const c = near.length, F = 1 << c, cost = new Float64Array(F * c).fill(Infinity), prev = new Int8Array(F * c).fill(-1); let best = { w: 0, m: 0, o: [] }, end = null;
      for (let i = 0; i < c; i++) cost[(1 << i) * c + i] = D[0][near[i]];
      for (let s = 1; s < F; s++) {
        let w = 0; for (let i = 0; i < c; i++) if (s >> i & 1) w += 1 + (bonus[near[i]] ? 1 / 1024 : 0);
        for (let i = 0; i < c; i++) {
          const m = cost[s * c + i]; if (m > limit) continue;
          const all = m + back(near[i]); if (all <= limit && better({ w, m: all }, best)) { best = { w, m: all }; end = [s, i]; }
          for (let j = 0; j < c; j++) if (!(s >> j & 1)) { const q = (s | 1 << j) * c + j, v = m + D[near[i]][near[j]]; if (v < cost[q]) { cost[q] = v; prev[q] = i; } }
        }
      }
      const o = []; if (end) { let [s, i] = end; while (i >= 0) { o.push(near[i]); const p = prev[s * c + i]; s ^= 1 << i; i = p; } }
      return o.reverse();
    }
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;      // the same question always gives the same walk
    const gap = (o, at) => at < 0 ? 0 : o[at];
    const shorten = o => {
      for (let on = true; on;) {
        on = false;
        for (let i = 0; i < o.length - 1; i++) for (let j = i + 1; j < o.length; j++) {                  // turn a stretch round
          const a = gap(o, i - 1), end = j === o.length - 1, z = end ? null : o[j + 1];
          const was = D[a][o[i]] + (end ? back(o[j]) : D[o[j]][z]), now = D[a][o[j]] + (end ? back(o[i]) : D[o[i]][z]);
          if (now < was - .01) { for (let x = i, y = j; x < y; x++, y--) [o[x], o[y]] = [o[y], o[x]]; on = true; }
        }
        for (let i = 0; i < o.length; i++) {                                                             // move one place
          const base = length(o), v = o[i], r = o.filter((_, x) => x !== i); let bm = base - .01, at = -1;
          for (let x = 0; x <= r.length; x++) { const m = length([...r.slice(0, x), v, ...r.slice(x)]); if (m < bm) { bm = m; at = x; } }
          if (at >= 0) { o = [...r.slice(0, at), v, ...r.slice(at)]; on = true; }
        }
      }
      return o;
    };
    const fill = (o, noise) => {
      for (;;) {
        const room = limit - length(o); let bs = Infinity, bi, bx;
        for (const v of near) {
          if (o.includes(v)) continue;
          for (let x = 0; x <= o.length; x++) {
            const a = gap(o, x - 1), last = x === o.length, add = D[a][v] + (last ? back(v) - (o.length ? back(a) : 0) : D[v][o[x]] - D[a][o[x]]);
            if (add > room) continue;
            const s = (add + 20) * (1 + noise * rnd()) - (bonus[v] ? 1 : 0); if (s < bs) { bs = s; bi = v; bx = x; }
          }
        }
        if (bi === undefined) return o; o = [...o.slice(0, bx), bi, ...o.slice(bx)]; bi = undefined;
      }
    };
    const score = o => ({ o, w: worth(o), m: length(o) });
    const improve = (o, noise) => { for (let c = -1; c !== o.length;) { c = o.length; o = fill(shorten(o), noise); } return shorten(o); };
    let best = score(improve([], 0)), now = best;
    for (let t = 0; t < 900; t++) {
      let o;
      if (t % 60 === 59) o = improve(fill([], 3), 1);                                                    // now and then, start again
      else { const z = now.o.length, cut = 1 + Math.floor(rnd() * Math.max(1, z * .5)), i = Math.floor(rnd() * z); o = improve(now.o.filter((_, x) => (x - i + z) % z >= cut), 1.5); }
      const s = score(o); if (better(s, now) || t % 60 === 59 || (s.w > now.w - .9 && rnd() < .15)) now = s; if (better(s, best)) { best = s; now = s; }
    }
    return best.o;
  }

  /* start: {lat, lon}. places: [{lat, lon, star}]. Gives {stops: [index], legs: [{m, line}], metres, near} or {error}. */
  function plan(streets, start, places, limit, loop) {
    const s = streets.snap(start.lat, start.lon, 400); if (!s) return { error: 'far' };
    s.off = 0;                                                       // the walk begins on the street
    const some = places.map((p, i) => ({ i, p, at: streets.snap(p.lat, p.lon) })).filter(x => x.at), first = streets.from(s, limit);
    const near = some.filter(x => streets.reach(first, x.at)[0] * (loop ? 2 : 1) <= limit);
    const F = [first, ...near.map(x => streets.from(x.at, limit))], T = [s, ...near.map(x => x.at)], D = F.map((f, i) => T.map((t, j) => i === j ? 0 : streets.reach(f, t)[0]));
    const o = choose(D, limit, loop, [false, ...near.map(x => !!x.p.star)]), legs = []; let p = 0;
    for (const v of loop && o.length ? [...o, 0] : o) { legs.push({ m: D[p][v], line: streets.path(F[p], T[v]) }); p = v; }
    return { stops: o.map(v => near[v - 1].i), legs, metres: legs.reduce((a, l) => a + l.m, 0), near: near.length };
  }

  /* Tiles that a walk of this reach could touch */
  function tilesNear(lat, lon, metres, size, have) {
    const dy = metres / M, dx = dy / Math.cos(lat * RAD), out = [];
    for (let x = Math.floor((lon - dx) / size); x <= Math.floor((lon + dx) / size); x++) for (let y = Math.floor((lat - dy) / size); y <= Math.floor((lat + dy) / size); y++) if (have.has(x + '_' + y)) out.push([x, y]);
    return out;
  }
  const api = { Streets, choose, plan, tilesNear };
  if (typeof module !== 'undefined') module.exports = api; else root.WalkMaker = api;
})(this);
