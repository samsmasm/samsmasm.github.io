// Three sheets: where each child is up to, and which three sheets to offer.
// No page code in here, so node can test it (test/levels.js). See CLAUDE.md.
'use strict';

// ---------- the path of every activity ----------
// One list per activity, easiest first. y = NZ school year, c = the settings Sums needs
// for that step, t = what it is, for the parent report. A step with `kinds` left out
// uses every kind that year has (stepCfg in shell.js). Years follow sums/CURRICULUM.md.
// n: how many questions this activity has whatever the usual number is.
const T = (...a) => a;                                   // times tables
const PATH = {
  howmany: [{ y: 0, c: { yr: 0 }, t: 'dice, fingers, things to 10' }, { y: 1, c: { yr: 1, kinds: ['frame'], max: 10 }, t: 'ten frame to 10' }, { y: 1, c: { yr: 1, kinds: ['frame', 'groups'], max: 10 }, t: 'ten frame and two dice' }, { y: 2, c: { yr: 1, kinds: ['frame', 'groups'], max: 20 }, t: 'two ten frames, to 20' }],
  bonds: [{ y: 0, c: { yr: 0 }, t: 'to 5' }, { y: 1, c: { yr: 1, max: 10 }, t: 'to 10' }, { y: 2, c: { yr: 1, max: 20 }, t: 'to 20' }, { y: 3, c: { yr: 1, max: 100 }, t: 'to 100' }],
  teens: [{ y: 1, c: {}, t: '11 to 19 as ten and some more' }],
  make10: [{ y: 1, c: {}, t: 'how many more to make 10' }],
  splat: [{ y: 0, c: { yr: 0 }, t: 'totals to 5' }, { y: 1, c: { yr: 1 }, t: 'totals 6 to 20' }, { y: 2, c: { yr: 2 }, t: 'to 30, equal groups hidden' }, { y: 3, c: { yr: 3 }, t: 'what makes 100' }],

  seq: [{ y: 0, c: { yr: 0 }, t: 'before and after, to 10' }, { y: 1, c: { yr: 1 }, t: 'in 1s, 2s, 10s' }, { y: 2, c: { yr: 2 }, t: 'in 3s, 5s, to 120' }, { y: 3, c: { yr: 3 }, t: 'in 4s, 8s, 100s, growing' }, { y: 4, c: { yr: 4 }, t: 'in 7s, 25s, 1,000s, doubling' }, { y: 5, c: { yr: 5 }, t: 'big steps, decimals, below 0' }, { y: 6, c: { yr: 6 }, t: 'up and down through 0' }],
  nline: [{ y: 0, c: { yr: 0 }, t: 'one missing, to 20' }, { y: 3, c: { yr: 3, steps: [2, 5, 10] }, t: 'marks in 2s, 5s, 10s' }, { y: 4, c: { yr: 3, steps: [25, 50, 100, 1000] }, t: 'marks in 25s to 1,000s' }],
  pv: [{ y: 2, c: { kinds: ['blocks'], max: 99 }, t: 'tens and ones blocks' }, { y: 3, c: { kinds: ['blocks', 'expanded', 'more'], max: 999 }, t: 'to 999' }, { y: 4, c: { kinds: ['blocks', 'expanded', 'more'], max: 9999 }, t: 'to 9,999' }, { y: 5, c: { kinds: ['expanded', 'more'], max: 999999 }, t: 'to 999,999' }],
  round: [{ y: 2, c: { yr: 2, kinds: ['line'] }, t: 'nearest 10, to 120' }, { y: 3, c: { yr: 3 }, t: 'nearest 10 or 100' }, { y: 4, c: { yr: 4 }, t: 'nearest 1,000, and tenths' }, { y: 5, c: { yr: 5 }, t: 'nearest 100,000, and hundredths' }],
  cmp: [{ y: 0, c: { yr: 0 }, t: 'heaps of things to 10' }, { y: 1, c: { yr: 1 }, t: 'dots, and numbers to 20' }, { y: 2, c: { yr: 2 }, t: 'numbers to 120, with < = >' }, { y: 3, c: { yr: 3 }, t: 'to 1,000, and simple fractions' }, { y: 4, c: { yr: 4 }, t: 'to 10,000, and fractions' }, { y: 5, c: { yr: 5 }, t: 'to 999,999, and decimals' }, { y: 6, c: { yr: 6 }, t: 'fractions, decimals and percent' }],

  addsub: [{ y: 0, c: { yr: 0, ops: ['+', '-'] }, t: 'with things, to 5' }, { y: 1, c: { yr: 1, ops: ['+'] }, t: 'adding within 20' }, { y: 1, c: { yr: 1, ops: ['+', '-'] }, t: 'adding and taking away within 20' }, { y: 2, c: { yr: 2, ops: ['+', '-'] }, t: 'within 100' }, { y: 3, c: { yr: 3, ops: ['+', '-'] }, t: 'within 1,000' }, { y: 4, c: { yr: 4, ops: ['+', '-'] }, t: 'four digits' }, { y: 5, c: { yr: 5, ops: ['+', '-'] }, t: 'six digits, and hundredths' }],
  dbl: [{ y: 1, c: { yr: 1 }, t: 'to 10, with dots' }, { y: 2, c: { yr: 2 }, t: 'to 20' }, { y: 3, c: { yr: 3 }, t: 'two digits' }, { y: 4, c: { yr: 4 }, t: 'three digits' }],
  story: [{ y: 1, c: { yr: 1 }, n: 4, t: 'within 20' }, { y: 2, c: { yr: 2 }, n: 4, t: 'within 100, two steps' }, { y: 3, c: { yr: 3 }, n: 4, t: 'within 1,000' }, { y: 4, c: { yr: 4 }, n: 4, t: 'within 10,000' }, { y: 6, c: { yr: 6 }, n: 4, t: 'what to do with remainders' }],
  bal: [{ y: 1, c: { yr: 1 }, t: 'one digit, on a see-saw' }, { y: 2, c: { yr: 2 }, t: 'to 100' }, { y: 3, c: { yr: 3 }, t: 'to 1,000, all four signs' }, { y: 4, c: { yr: 4 }, t: 'both sides to work out' }, { y: 5, c: { yr: 5 }, t: 'six digits' }],
  tf: [{ y: 1, c: { yr: 1 }, t: 'one digit, with dots' }, { y: 2, c: { yr: 2 }, t: 'to 120, and 2, 5, 10 tables' }, { y: 3, c: { yr: 3 }, t: 'to 1,000, all four signs' }, { y: 4, c: { yr: 4 }, t: 'four digits, all tables' }, { y: 5, c: { yr: 5 }, t: 'decimals and fractions' }, { y: 6, c: { yr: 6 }, t: 'brackets and squares' }],

  muldiv: [{ y: 1, c: { yr: 1, ops: ['*'] }, t: 'equal groups, to 20' }, { y: 1, c: { yr: 1, ops: ['*', '/'] }, t: 'groups and sharing, to 20' }, { y: 2, c: { yr: 2, ops: ['*', '/'] }, t: '2, 5 and 10 tables' }, { y: 3, c: { yr: 3, ops: ['*', '/'] }, t: '3, 4 and 8 tables too' }, { y: 4, c: { yr: 4, ops: ['*', '/'] }, t: 'all tables, bigger numbers' }, { y: 5, c: { yr: 5, ops: ['*', '/'] }, t: 'two digits × two digits, remainders' }, { y: 6, c: { yr: 6, ops: ['*', '/'] }, t: 'long multiplying and dividing' }],
  arrays: [{ y: 2, c: { pa: [2, 3], pb: [2, 3, 4, 5] }, t: 'small rows of dots' }, { y: 3, c: { pa: [2, 3, 4, 5], pb: [2, 3, 4, 5, 6, 7, 8, 9] }, t: 'to 5 rows of 9' }],
  tbond: [{ y: 2, c: { tables: T(2, 5, 10), upto: 10, kinds: ['bonds'] }, t: '2, 5 and 10 tables' }, { y: 3, c: { tables: T(2, 3, 4, 5, 8, 10), upto: 10, kinds: ['bonds'] }, t: '3, 4 and 8 tables too' }, { y: 4, c: { tables: T(2, 3, 4, 5, 6, 7, 8, 9, 10), upto: 10, kinds: ['bonds'] }, t: 'all tables to 10' }, { y: 5, c: { tables: T(2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12), upto: 12, kinds: ['bonds'] }, t: 'all tables to 12' }, { y: 6, c: { kinds: ['sq'] }, t: 'squares and cubes' }],
  tgrid: [{ y: 3, c: { tables: T(2, 3, 4, 5, 8, 10), upto: 10, count: 12 }, t: '12 numbers, easier tables' }, { y: 4, c: { tables: T(2, 3, 4, 5, 6, 7, 8, 9, 10), upto: 10, count: 24 }, t: '24 numbers, tables to 10' }, { y: 5, c: { tables: T(2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12), upto: 12, count: 24 }, t: '24 numbers, tables to 12' }],
  order: [{ y: 6, c: { yr: 6 }, t: 'brackets and squares' }],

  parts: [{ y: 1, c: { yr: 1 }, t: 'a half and a quarter' }, { y: 2, c: { yr: 2 }, t: 'thirds, and the whole from a part' }],
  frac: [{ y: 2, c: { kinds: ['shapes'], parts: [2, 3, 4] }, t: 'shaded halves, thirds, quarters' }, { y: 3, c: { kinds: ['shapes', 'line', 'add1'], parts: [2, 3, 4, 5, 6, 8] }, t: 'on a line, adding within 1' }, { y: 4, c: { kinds: ['line', 'past', 'add'], parts: [2, 3, 4, 5, 6, 8] }, t: 'past 1, adding and taking away' }, { y: 5, c: { kinds: ['past', 'diff'], parts: [2, 3, 4, 5, 6, 8, 10, 12] }, t: 'adding different fractions' }, { y: 6, c: { kinds: ['diff', 'simp', 'mixed'], parts: [2, 3, 4, 5, 6, 8, 10, 12] }, t: 'simplest form, mixed numbers' }],
  fof: [{ y: 3, c: { yr: 3 }, t: 'a third of 15' }, { y: 4, c: { yr: 4 }, t: 'a third of 300' }, { y: 5, c: { yr: 5 }, t: 'two thirds of 24, and percent' }, { y: 6, c: { yr: 6 }, t: 'bigger numbers, 1% to 75%' }],
  dec: [{ y: 4, c: { yr: 4 }, t: 'tenths' }, { y: 5, c: { yr: 5 }, t: 'hundredths' }, { y: 6, c: { yr: 6 }, t: 'thousandths' }],

  clock: [{ y: 1, c: { yr: 1 }, t: "o'clock" }, { y: 2, c: { yr: 2 }, t: 'quarter past and half past' }, { y: 3, c: { yr: 3 }, t: 'five minutes, a.m. and p.m.' }, { y: 4, c: { yr: 4 }, t: 'any minute' }, { y: 5, c: { yr: 5 }, t: '24-hour time, how long' }, { y: 6, c: { yr: 6 }, t: 'across the hour, timetables' }],
  money: [{ y: 1, c: { yr: 1, kinds: ['count', 'coin'] }, t: 'which coin, dollars to $10' }, { y: 2, c: { yr: 2, kinds: ['count', 'make'] }, t: 'coins or notes' }, { y: 3, c: { yr: 3 }, t: 'dollars and cents, change' }, { y: 4, c: { yr: 4 }, t: 'buying several things' }, { y: 5, c: { yr: 5 }, t: 'prices like $3.45' }, { y: 6, c: { yr: 6 }, t: 'sale prices, 25% off' }],
  ruler: [{ y: 0, c: { yr: 0 }, t: 'which is longer' }, { y: 1, c: { yr: 1 }, t: 'measuring in blocks' }, { y: 2, c: { yr: 2 }, t: 'cm, grams, mL' }, { y: 3, c: { yr: 3 }, t: 'marks between numbers, kg, L' }, { y: 4, c: { yr: 4 }, t: 'millimetres, kg and g, °C' }],
  area: [{ y: 3, c: { kinds: ['squares', 'perim'], max: 10 }, t: 'counting squares, perimeter' }, { y: 4, c: { kinds: ['area', 'perim', 'side', 'odd', 'cubes'], max: 12 }, t: 'rectangles, odd shapes, cubes' }, { y: 5, c: { kinds: ['lperim', 'same', 'layers'], max: 12 }, t: 'L-shapes, layers of cubes' }, { y: 6, c: { kinds: ['lperim', 'tri', 'vol'], max: 12 }, t: 'triangles and volume' }],
  units: [{ y: 4, c: { yr: 4 }, t: 'time' }, { y: 5, c: { yr: 5 }, t: 'length' }, { y: 6, c: { yr: 6 }, t: 'kg and g, L and mL' }],
  angle: [{ y: 4, c: { yr: 4 }, t: 'right angles and turns' }, { y: 5, c: { yr: 5 }, t: 'names, and measuring' }, { y: 6, c: { yr: 6 }, t: 'to 360°, missing angles' }],

  shape: [{ y: 0, c: { yr: 0 }, t: 'names of four shapes' }, { y: 1, c: { yr: 1 }, t: 'names and sides' }, { y: 2, c: { yr: 2 }, t: 'to 6 sides, and 3D' }, { y: 3, c: { yr: 3 }, t: 'to 10 sides, symmetry' }, { y: 4, c: { yr: 4 }, t: 'right angles, flip, slide, turn' }, { y: 5, c: { yr: 5 }, t: 'parallel sides, prisms, nets' }, { y: 6, c: { yr: 6 }, t: 'four-sided shapes, inside angles' }],
  pat: [{ y: 0, c: { yr: 0 }, t: 'two taking turns' }, { y: 1, c: { yr: 1 }, t: 'repeats of three' }, { y: 2, c: { yr: 2 }, t: 'which part repeats, the 10th one' }],
  mirror: [{ y: 3, c: { yr: 3 }, n: 4, t: 'an upright mirror line' }, { y: 4, c: { yr: 4 }, n: 4, t: 'a line across or corner to corner' }, { y: 6, c: { yr: 6 }, n: 4, t: 'two moves' }],
  turn: [{ y: 2, c: { yr: 2 }, t: 'quarter, half and full turns' }],
  map: [{ y: 2, c: { yr: 2 }, n: 4, t: 'steps and turns' }, { y: 3, c: { yr: 3 }, n: 4, t: 'north, south, east, west' }, { y: 4, c: { yr: 4 }, n: 4, t: 'grid references' }, { y: 5, c: { yr: 5 }, n: 4, t: 'compass moves' }],
  plot: [{ y: 6, c: { yr: 6 }, n: 4, t: 'x and y points, rules' }],

  graph: [{ y: 1, c: { yr: 1 }, t: 'picture graphs' }, { y: 2, c: { yr: 2 }, t: 'tally charts, dot plots' }, { y: 3, c: { yr: 3 }, t: 'bar graphs' }, { y: 4, c: { yr: 4 }, t: 'dot plots' }, { y: 5, c: { yr: 5 }, t: 'grouped bars, tables' }, { y: 6, c: { yr: 6 }, t: 'line graphs, mean and range' }],
  chance: [{ y: 5, c: { yr: 5 }, t: 'likely and unlikely' }, { y: 6, c: { yr: 6 }, t: 'chance as a fraction' }],
};
// set up by hand on the keypads, so they have no levels
const OWN = ['sums', 'missing'];
const DRAWERS = [
  { name: 'Counting', pic: 'howmany', acts: ['howmany', 'bonds', 'teens', 'make10', 'splat'] },
  { name: 'Numbers', pic: 'pv', acts: ['seq', 'nline', 'pv', 'round', 'cmp'] },
  { name: 'Adding', pic: 'addsub', acts: ['addsub', 'dbl', 'story', 'bal', 'tf', 'sums', 'missing'] },
  { name: 'Times and sharing', pic: 'arrays', acts: ['muldiv', 'arrays', 'tbond', 'tgrid', 'order'] },
  { name: 'Fractions and decimals', pic: 'frac', acts: ['parts', 'frac', 'fof', 'dec'] },
  { name: 'Measuring', pic: 'clock', acts: ['clock', 'money', 'ruler', 'area', 'units', 'angle'] },
  { name: 'Shapes and space', pic: 'shape', acts: ['shape', 'pat', 'mirror', 'turn', 'map', 'plot'] },
  { name: 'Graphs and chance', pic: 'graph', acts: ['graph', 'chance'] },
];
const drawerOf = a => DRAWERS.findIndex(d => d.acts.includes(a));
const TOP_YEAR = 6;

// ---------- moving up and down ----------
// A child P is { id, base, log, day, skip, focus, n }. The log is every sheet, oldest first:
// { id, t, a, i (step), n, first, ms, part (left unfinished), old (from /sums) }.
// Where they are up to is worked out from the log each time, so deleting a sheet or
// "I was right the first time" puts the level right by itself.
const UP = 0.9, DOWN = 0.6, LONG = 12;
// the highest step made for this year or lower; the first one if they all come later
function startStep(a, year) {
  let i = 0;
  PATH[a].forEach((s, k) => { if (s.y <= year) i = k; });
  // two steps in the same year: begin with the first of them
  while (i > 0 && PATH[a][i - 1].y === PATH[a][i].y) i--;
  return i;
}
const rate = es => { const n = es.reduce((s, e) => s + e.n, 0); return n ? es.reduce((s, e) => s + e.first, 0) / n : null; };
// the newest sheets that say enough: one long one (12 questions) or two short ones
function enough(es) {
  const out = []; let n = 0;
  for (let k = es.length - 1; k >= 0 && out.length < 2 && n < LONG; k--) { out.unshift(es[k]); n += es[k].n; }
  return out.length === 2 || n >= LONG ? out : null;
}
// follow one activity through its sheets: { i, moves: [{ t, from, to }], here: sheets at this step since getting to it }
function follow(P, a, year) {
  const steps = PATH[a], b = P.base[a] || { i: startStep(a, year), t: 0 };
  let i = Math.min(b.i, steps.length - 1), here = [], easier = [];
  const moves = [], es = P.log.filter(e => e.a === a && e.i != null && e.t > b.t);
  const go = (to, t) => { moves.push({ t, from: i, to }); i = to; here = []; easier = []; };
  for (const e of es) {
    if (e.i === i) {
      here.push(e); easier = [];
      const w = enough(here); if (!w) continue;
      if (rate(w) >= UP && !w.some(x => x.part) && i < steps.length - 1) go(i + 1, e.t);
      else if (rate(w) < DOWN && i > 0) go(i - 1, e.t);
    } else if (e.i > i) {
      // chose a harder one and could do it: stay up there. Trying one and finding it hard changes nothing.
      easier = [];
      if (!e.part && e.n && e.first / e.n >= UP) { go(Math.min(e.i, steps.length - 1), e.t); here.push(e); }
    } else {
      // chose an easier one twice running and still needed it: that is the right place for now
      easier = easier.length && easier[0].i !== e.i ? [e] : [...easier, e];
      if (easier.length >= 2 && rate(easier.slice(-2)) < UP) { const keep = easier.slice(-2); go(e.i, e.t); here = keep; }
    }
  }
  // `all` keeps what came before a grown-up set the level, so the report still counts it
  return { i, moves, here, all: P.log.filter(e => e.a === a && e.i != null) };
}
// can do the top step of this activity well
const finished = (a, f) => { if (f.i !== PATH[a].length - 1) return false; const w = enough(f.here); return !!w && rate(w) >= UP; };

// ---------- choosing the three ----------
const DAY = 864e5;
const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
// everything the choice needs to know about each activity
function survey(P, year, now) {
  const out = {};
  for (const a in PATH) {
    const f = follow(P, a, year), last = f.all[f.all.length - 1], y = PATH[a][f.i].y;
    out[a] = {
      a, i: f.i, y, f, played: f.all.length, last: last ? last.t : 0,
      rate: rate(f.here.slice(-3)), tries: f.here.length, done: finished(a, f),
      today: !!last && dayKey(last.t) === dayKey(now), skipped: (P.skip[a] || 0) > now - 5 * DAY,
      // close enough to their year to offer without being asked
      fits: f.all.length ? y >= year - 2 : y <= year && y >= year - 1,
    };
  }
  return out;
}
const shuffle = (list, rnd) => { const a = [...list]; for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
// { know, work, pick: [three] }, each { a, i }
function chooseThree(P, year, now, rnd = Math.random) {
  const yr = Math.min(year, TOP_YEAR), S = survey(P, yr, now), used = new Set();
  const all = shuffle(Object.values(S), rnd).filter(s => s.fits && !s.today);
  // a skipped one waits a few days, unless there is nothing else
  const from = (...lists) => { for (const l of lists) for (const skip of [false, true]) { const s = l.find(x => !used.has(x.a) && (skip || !x.skipped)); if (s) { used.add(s.a); return s; } } return null; };
  const oldest = l => [...l].sort((x, y) => Math.floor(x.last / DAY) - Math.floor(y.last / DAY));
  const near = all.filter(s => s.y >= yr - 1), fresh = near.filter(s => !s.played);

  // one to work on: what a parent asked for, then something started but not yet easy, then something new for their year
  const going = oldest(all.filter(s => s.played && !s.done && s.tries && s.rate < UP));
  const moved = all.filter(s => s.played && !s.tries);                         // just moved, nothing done there yet
  const newOnes = [...fresh.filter(s => s.y === yr), ...fresh];
  const focus = all.filter(s => (P.focus || []).includes(s.a));
  const wantNew = going.length < 3 && rnd() < 0.5;
  const work = from(focus, wantNew ? newOnes : going, moved, going, newOnes, all, Object.values(S));

  // one they know: done well before, longest ago first. Just moved up: the step before
  const well = oldest(all.filter(s => s.played && (s.tries ? s.rate >= 0.8 : s.i > 0)));
  const k = from(well, near.filter(s => s.y < yr || s.i > 0), near, all, Object.values(S));
  const back = k.i > 0 && ((!k.played && k.y >= yr) || (k.played && !k.tries && k.f.moves.length && k.f.moves[k.f.moves.length - 1].to > k.f.moves[k.f.moves.length - 1].from));
  const know = { a: k.a, i: back && PATH[k.a][k.i - 1].y >= yr - 2 ? k.i - 1 : k.i };

  // three to pick from, out of different drawers, longest since they were opened
  const pick = [], drawers = new Set([drawerOf(work.a), drawerOf(k.a)]);
  for (const strict of [true, false]) for (const s of [...oldest(all.filter(s => !s.skipped)), ...all, ...Object.values(S)]) {
    if (pick.length === 3) break;
    if (used.has(s.a) || (strict && drawers.has(drawerOf(s.a)))) continue;
    if (strict && !s.fits) continue;
    pick.push({ a: s.a, i: s.i }); used.add(s.a); drawers.add(drawerOf(s.a));
  }
  return { know, work: { a: work.a, i: work.i }, pick };
}
// other sheets to swap one for: up to k from the same drawer, up to k from the others
function swaps(P, year, now, a, busy, k = 3, rnd = Math.random) {
  const yr = Math.min(year, TOP_YEAR), S = Object.values(survey(P, yr, now)).filter(s => s.a !== a && !busy.includes(s.a) && (s.fits || (s.y <= yr + 1 && s.y >= yr - 2)));
  const list = shuffle(S, rnd).sort((x, y) => (x.today - y.today) || (x.skipped - y.skipped) || (Math.abs(x.y - yr) - Math.abs(y.y - yr)));
  const like = list.filter(s => drawerOf(s.a) === drawerOf(a)).slice(0, k), other = [], ds = new Set();
  for (const s of list) { const d = drawerOf(s.a); if (d === drawerOf(a) || ds.has(d) || other.length === k) continue; ds.add(d); other.push(s); }
  return { like: like.map(s => ({ a: s.a, i: s.i })), other: other.map(s => ({ a: s.a, i: s.i })) };
}

// ---------- the parent report ----------
// Against the child's own year: 'ahead', 'at', 'below' or 'new' (not tried)
function standing(P, a, year) {
  const yr = Math.min(year, TOP_YEAR), f = follow(P, a, yr), steps = PATH[a], y = steps[f.i].y;
  const own = steps.filter(s => s.y <= yr), want = own.length ? own[own.length - 1].y : null; // what this year asks of it
  const last5 = f.all.slice(-5), at = !f.all.length ? 'new' : want === null || y > want ? 'ahead' : y === want ? 'at' : 'below';
  const a3 = f.all.slice(-3), b3 = f.all.slice(-6, -3);
  let trend = null;                                             // only when both halves are at the same step
  if (b3.length >= 2 && [...a3, ...b3].every(e => e.i === a3[0].i)) { const d = rate(a3) - rate(b3); trend = d >= 0.1 ? 1 : d <= -0.1 ? -1 : 0; }
  return { a, i: f.i, y, want, at, f, sheets: f.all.length, last: f.all.length ? f.all[f.all.length - 1].t : 0, rate: rate(last5), trend, done: finished(a, f), sure: f.all.reduce((s, e) => s + e.n, 0) >= LONG };
}
function report(P, year, now) {
  const yr = Math.min(year, TOP_YEAR), skills = Object.keys(PATH).map(a => standing(P, a, yr)), played = skills.filter(s => s.sheets);
  const between = (from, to) => { const es = P.log.filter(e => e.t >= from && e.t < to); return { sheets: es.filter(e => !e.part).length, days: new Set(es.map(e => dayKey(e.t))).size, n: es.reduce((s, e) => s + e.n, 0), first: es.reduce((s, e) => s + e.first, 0), rate: rate(es), ms: es.reduce((s, e) => s + Math.min(e.ms || 0, 20 * 6e4), 0) }; };
  const byYear = {};
  for (const e of P.log) if (e.i != null && PATH[e.a]) { const y = PATH[e.a][Math.min(e.i, PATH[e.a].length - 1)].y, b = byYear[y] || (byYear[y] = { y, n: 0, first: 0, sheets: 0 }); b.n += e.n; b.first += e.first; b.sheets++; }
  const count = k => skills.filter(s => s.at === k).length;
  return {
    skills, played, week: between(now - 7 * DAY, now + 1), before: between(now - 14 * DAY, now - 7 * DAY), ever: between(0, now + 1),
    byYear: Object.values(byYear).sort((x, y) => x.y - y.y),
    ahead: count('ahead'), at: count('at'), below: count('below'),
    practise: played.filter(s => !s.done && s.rate < 0.8).sort((x, y) => (x.at === 'below' ? 0 : 1) - (y.at === 'below' ? 0 : 1) || x.rate - y.rate).slice(0, 3),
    well: played.filter(s => s.rate >= UP && s.at !== 'below').sort((x, y) => y.last - x.last).slice(0, 3),
    untried: skills.filter(s => !s.sheets && s.want === yr),
    moves: played.flatMap(s => s.f.moves.filter(m => m.t > now - 30 * DAY).map(m => ({ a: s.a, ...m }))).sort((x, y) => y.t - x.t),
  };
}

// ---------- bringing scores over from /sums (read only) ----------
// a record key like "clock~4|face|12" says which step it was, near enough
function stepFromKey(key) {
  const m = /^([a-z0-9]+)~(.*)$/.exec(key); if (!m || !PATH[m[1]]) return null;
  const a = m[1], r = m[2].split('|'), steps = PATH[a];
  const find = f => { const k = steps.findIndex(f); return k < 0 ? null : { a, i: k }; };
  if (r[0] === 'y0') return find(s => s.y === 0);
  if (a === 'howmany') return { a, i: +r[0] === 20 ? 3 : r[2] ? 2 : 1 };
  if (a === 'bonds') return { a, i: +r[0] >= 100 ? 3 : +r[0] === 20 ? 2 : 1 };
  if (a === 'teens' || a === 'make10') return { a, i: 0 };
  if (a === 'pv') return find(s => s.c.max === +r[1]);
  if (a === 'nline') return { a, i: Math.max(...r[0].split(',').map(Number)) > 10 ? 2 : 1 };
  if (a === 'arrays') return { a, i: Math.max(...r[0]) > 3 ? 1 : 0 };
  if (a === 'tbond') { if ((r[3] || '') === 'sq') return { a, i: 4 }; const ts = r[0].split(',').map(Number), k = steps.findIndex(s => s.c.tables && ts.every(t => s.c.tables.includes(t))); return { a, i: k < 0 ? 3 : k }; }
  if (a === 'tgrid') return { a, i: +r[1] === 12 ? 2 : +r[2] === 12 ? 0 : 1 };
  if (a === 'frac') { const ks = r[0].split(','), has = (...x) => x.some(k => ks.includes(k)); return { a, i: has('simp', 'mixed') ? 4 : has('diff') ? 3 : has('past', 'add') ? 2 : has('line', 'add1') ? 1 : 0 }; }
  if (a === 'area') { const ks = r[0].split(','), has = (...x) => x.some(k => ks.includes(k)); return { a, i: has('tri', 'vol') ? 3 : has('lperim', 'same', 'layers') ? 2 : has('area', 'side', 'odd', 'cubes') ? 1 : 0 }; }
  const y = +r[0]; if (r[0] === '' || Number.isNaN(y)) return null;
  // two steps in a year differ by their signs: both signs is the second one
  const own = steps.map((s, k) => k).filter(k => steps[k].c.yr === y); if (!own.length) return null;
  return { a, i: own.length > 1 && /[-/]/.test(r[1] || '') ? own[1] : own[0] };
}

if (typeof module !== 'undefined') module.exports = { PATH, OWN, DRAWERS, TOP_YEAR, startStep, follow, finished, chooseThree, swaps, survey, standing, report, stepFromKey, dayKey, drawerOf, rate, enough };
