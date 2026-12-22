// The memory of where a child is up to: node sums2/test/levels.js
const L = require('../src/levels.js'), DAY = 864e5, now = Date.now();
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const P = (log, more = {}) => ({ base: {}, skip: {}, focus: [], log: log.map(([a, i, first, n, d = 1], k) => ({ id: 's' + k, a, i, first, n, ms: 1, t: now - d * DAY + k })), ...more });
const A = 'fof', s0 = L.startStep(A, 3), at = (...log) => L.follow(P(log), A, 3).i;
ok(L.PATH[A][s0].y === 3, 'a skill starts at the child’s year');
ok(at([A, s0, 6, 6]) === s0, 'one short sheet moves nothing');
ok(at([A, s0, 6, 6], [A, s0, 5, 6]) === s0 + 1, 'two sheets, 11 of 12: up');
ok(at([A, s0, 12, 12]) === s0 + 1, 'one sheet of 12 is enough');
ok(at([A, s0, 5, 6], [A, s0, 4, 6]) === s0, 'nine of 12: stay');
const C = 'clock', c0 = L.startStep(C, 3);
ok(L.follow(P([[C, c0, 3, 6], [C, c0, 3, 6]]), C, 3).i === c0 - 1, 'six of 12: down, below their year');
ok(at([A, s0 + 2, 6, 6]) === s0 + 2, 'chose a much harder one and could do it: stays there');
ok(at([A, s0 + 1, 2, 6]) === s0, 'tried a harder one and found it hard: nothing changes');
ok(L.follow(P([[A, s0, 6, 6], [A, s0, 6, 6]], { base: { [A]: { i: s0, t: now } } }), A, 3).i === s0, 'a level set by a grown-up holds');
for (let y = 0; y <= 8; y++) for (let k = 0; k < 40; k++) {
  const c = L.chooseThree(P([]), y, now), all = [c.know, c.work, ...c.pick], Y = Math.min(y, 6);
  if (new Set(all.map(x => x.a)).size !== 5 || all.some(x => !L.PATH[x.a][x.i]) || all.some(x => Math.abs(L.PATH[x.a][x.i].y - Y) > 2)) { ok(false, `Year ${y}: three sensible sheets ${JSON.stringify(c)}`); break; }
}
ok(L.chooseThree(P([], { focus: ['angle'] }), 6, now).work.a === 'angle' && L.chooseThree(P([], { focus: ['fof'] }), 3, now).work.a === 'fof', '“Practise this more” is the one to work on');
const r = L.report(P([[A, s0, 6, 6], [A, s0, 6, 6], [C, c0, 2, 6], [C, c0, 2, 6]]), 3, now);
ok(r.ahead === 1 && r.below === 1 && r.week.n === 24 && r.week.first === 16, 'the report counts above, below and right first time');
ok(L.stepFromKey('clock~4|face|12') && L.PATH.clock[L.stepFromKey('clock~4|face|12').i].y === 4 && !L.stepFromKey('1:12|+|1:12|6'), 'old /sums scores find their level');
process.exit(fails ? 1 : 0);
