// The Long Game - tournaments.
//
// A format decides who plays whom. Only round robin exists in V1; another
// format (knockout, evolutionary) is a new entry in FORMATS returning pairs,
// with the scoring below left as it is.

import { playMatch, PAYOFFS, DEFAULTS, hashString } from './engine.js?v=20261216-172437';

export const FORMATS = {
  roundRobin: {
    label: 'Round robin',
    describe: 'Every strategy plays every other strategy once.',
    pairings(entries, opts) {
      const pairs = [];
      for (let i = 0; i < entries.length; i++) {
        for (let j = i; j < entries.length; j++) {
          if (i === j && !opts.selfPlay) continue;
          pairs.push([i, j]);
        }
      }
      return pairs;
    }
  }
};

// Turns checked strategies into tournament entries, sorted by id, so who
// plays as side A never depends on arrival order and any run replays exactly.
// The teacher page and the competitions page must both build entries here.
export function toEntries(list) {
  return list.map(s => ({ id: s.id, name: s.name, handle: s.handle, strategy: s.strategy }))
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

// The seed for one match depends only on the tournament seed and the two
// strategies, so adding a strategy never changes anyone else's matches.
export function matchSeed(seed, a, b) {
  return `${seed}|${a.id}|${b.id}`;
}

export function playPair(entries, i, j, opts) {
  const a = entries[i], b = entries[j];
  return playMatch(a.strategy, b.strategy, {
    rounds: opts.rounds, payoffs: opts.payoffs, seed: matchSeed(opts.seed, a, b), log: opts.log
  });
}

// entries: [{ id, name, handle, strategy }]
// Yields to the page now and then so the progress bar can draw.
export async function runTournament(entries, options = {}, onProgress = () => {}) {
  const opts = {
    rounds: DEFAULTS.rounds, seed: DEFAULTS.seed, selfPlay: DEFAULTS.selfPlay,
    payoffs: PAYOFFS, format: 'roundRobin', ...options
  };
  const pairs = FORMATS[opts.format].pairings(entries, opts);
  const n = entries.length;
  const R = opts.rounds;

  const table = entries.map((e, i) => ({
    index: i, id: e.id, name: e.name, handle: e.handle,
    total: 0, matches: 0, rounds: 0, cooperations: 0,
    perRound: new Float64Array(R)
  }));
  const h2h = Array.from({ length: n }, () => new Array(n).fill(null));
  const matches = [];

  let last = Date.now();
  for (let k = 0; k < pairs.length; k++) {
    const [i, j] = pairs[k];
    const m = playPair(entries, i, j, opts);
    const p = opts.payoffs;
    const self = i === j;
    // In self play only one copy's score counts, so playing yourself counts
    // as one match like any other.
    const sides = self ? [[i, m.movesA, m.movesB]] : [[i, m.movesA, m.movesB], [j, m.movesB, m.movesA]];
    for (const [who, mine, theirs] of sides) {
      const t = table[who];
      let score = 0;
      for (let r = 0; r < R; r++) {
        const pts = p[mine[r]][theirs[r]];
        t.perRound[r] += pts;
        score += pts;
        if (mine[r] === 'cooperate') t.cooperations++;
      }
      t.total += score;
      t.matches++;
      t.rounds += R;
    }
    h2h[i][j] = m.scoreA;
    h2h[j][i] = self ? m.scoreA : m.scoreB;
    matches.push({ i, j, scoreA: m.scoreA, scoreB: m.scoreB });

    if (Date.now() - last > 30) {
      onProgress({ match: k + 1, matches: pairs.length, rounds: R });
      await new Promise(res => setTimeout(res, 0));
      last = Date.now();
    }
  }
  onProgress({ match: pairs.length, matches: pairs.length, rounds: R });

  for (const t of table) {
    t.average = t.rounds ? t.total / t.rounds : 0;
    t.coopRate = t.rounds ? t.cooperations / t.rounds : 0;
    for (let r = 0; r < R; r++) t.perRound[r] = t.matches ? t.perRound[r] / t.matches : 0;
  }
  // Fewest years in jail wins.
  const ranking = [...table].sort((a, b) => a.total - b.total || a.name.localeCompare(b.name));
  ranking.forEach((t, k) => { t.rank = k + 1; });

  return { opts, entries, table, ranking, h2h, matches };
}


// ---------------------------------------------------------------------------
// The show: top eight and a World Cup style knockout.
// ---------------------------------------------------------------------------

// Who is in the knockout, in seed order. Ties on total years are broken by
// the years they got against each other (head to head, among those tied), then
// a seeded coin flip, so a run always comes out the same. `tie` says how.
export function seedField(res, seed = res.opts.seed, count = 8) {
  const sorted = [...res.ranking];
  const out = [];
  for (let i = 0; i < sorted.length;) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1].total === sorted[i].total) j++;
    const group = sorted.slice(i, j + 1);
    if (group.length === 1) out.push({ ...group[0], tie: null });
    else {
      const idx = group.map(t => t.index);
      const mini = t => idx.reduce((s, k) => (k === t.index ? s : s + (res.h2h[t.index][k] ?? 0)), 0);
      const coin = t => hashString(`${seed}|coin|${t.id}`);
      const scored = group.map(t => ({ t, m: mini(t) }));
      scored.sort((a, b) => a.m - b.m || coin(a.t) - coin(b.t));
      for (const { t, m } of scored) {
        const shared = scored.filter(x => x.m === m).length > 1;
        out.push({ ...t, tie: shared ? 'coin flip' : 'head to head' });
      }
    }
    i = j + 1;
  }
  return out.slice(0, count).map((t, k) => ({ entry: res.entries[t.index], seed: k + 1, total: t.total, tie: t.tie }));
}

// Quarter-finals, as seed numbers: 1 v 8, 4 v 5, 2 v 7, 3 v 6, so the top
// seeds cannot meet before the semi-finals. Semi-final 1 is the winners of
// quarters 1 and 2, semi-final 2 of quarters 3 and 4.
export const QUARTERS = [[1, 8], [4, 5], [2, 7], [3, 6]];

// One knockout game. x and y are { entry, seed }. 100 rounds (or whatever the
// round robin used) on total years; if level, ten more rounds, and if still
// level ten more (totals are cumulative); then the higher seed (lower number)
// goes through, and only if the seeds were equal, a seeded coin flip.
// The whole 120 rounds are played so the page can show only what it needs.
export function playKnockoutGame(x, y, ctx) {
  const rounds = ctx.rounds ?? DEFAULTS.rounds;
  const m = playMatch(x.entry.strategy, y.entry.strategy, {
    rounds, extra: 20, payoffs: ctx.payoffs ?? PAYOFFS, log: true,
    seed: `${ctx.seed}|ko|${ctx.stage}|${x.entry.id}|${y.entry.id}`
  });
  const checkpoints = [rounds, rounds + 10, rounds + 20];
  let winner = null, decided = null, ended = rounds + 20;
  for (let k = 0; k < checkpoints.length; k++) {
    const r = m.log[checkpoints[k] - 1];
    if (r.totalA !== r.totalB) {
      winner = r.totalA < r.totalB ? x : y;
      decided = k === 0 ? 'rounds' : `extra${k}`;
      ended = checkpoints[k];
      break;
    }
  }
  if (!winner) {
    if (x.seed !== y.seed) { winner = x.seed < y.seed ? x : y; decided = 'seed'; }
    else { winner = hashString(`${ctx.seed}|ko|${ctx.stage}|flip`) % 2 ? x : y; decided = 'coin'; }
  }
  const loser = winner === x ? y : x;
  const last = m.log[ended - 1];
  return { x, y, winner, loser, decided, ended, rounds, match: m, totalX: last.totalA, totalY: last.totalB };
}
