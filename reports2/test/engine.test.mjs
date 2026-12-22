// Engine tests (no browser). Run: node test/engine.test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
globalThis.window = globalThis;
const E = require('../engine.js');
// Wording-specific tests use a fixed copy of the old placeholder bank, so they do not break when the live bank changes.
const bank = E.normaliseBank(JSON.parse(readFileSync(new URL('./fixture-bank.json', import.meta.url), 'utf8')));
assert.deepEqual(E.validateBank(bank).errors, []);

// the live bundled bank (bank.js) must be valid, keep the ids the front page relies on, and have no em dashes
new Function(readFileSync(new URL('../bank.js', import.meta.url), 'utf8'))();
for (const raw of globalThis.RCG_BUNDLED_BANKS) {
  const live = E.normaliseBank(raw);
  assert.deepEqual(E.validateBank(live).errors, [], 'live bank errors');
  assert.ok(!/\u2014/.test(JSON.stringify(raw)), 'live bank has an em dash');
}
const live0 = E.normaliseBank(globalThis.RCG_BUNDLED_BANKS[0]);
const need = { approach: ['quiet'], understanding: ['secure'], effort: ['prompting'], strengths: ['analytical', 'bold'], steps: ['read', 'prep'], outlook: ['high'] };
for (const [cat, ids] of Object.entries(need)) {
  const c = live0.categories.find(x => x.id === cat); assert.ok(c, 'live bank missing category ' + cat);
  for (const id of ids) assert.ok(c.options.some(o => o.id === id), 'live bank missing ' + cat + '.' + id);
}

// pronouns and tokens
const st = { first: 'Sam', gender: 'F', picks: { understanding: ['strong'] } };
assert.match(E.generate(st, bank).comment, /^Her understanding is strong and her skills/);
st.gender = 'M'; assert.match(E.generate(st, bank).comment, /^His understanding/);
st.gender = 'N'; assert.match(E.generate(st, bank).comment, /^Their understanding/);

// verb agreement after [THEY]/[THEY_CAP] for he and she; untouched for they
const P = E.PRON, AG = (x, g) => E.applyTokens(x, 'Sam', P[g], 'core skills');
assert.equal(AG('[THEY_CAP] are establishing core foundations.', 'F'), 'She is establishing core foundations.');
assert.equal(AG('[THEY_CAP] are establishing core foundations.', 'N'), 'They are establishing core foundations.');
assert.equal(AG('[THEY_CAP] have also grown.', 'M'), 'He has also grown.');
assert.equal(AG('[THEY_CAP] also need support.', 'F'), 'She also needs support.');
assert.equal(AG('While it is clear, [THEY] study hard and [THEY] approach tasks well.', 'M'), 'While it is clear, he studies hard and he approaches tasks well.');
assert.equal(AG("[THEY_CAP] don't give up, and [THEY]'re keen.", 'F'), "She doesn't give up, and she's keen.");
assert.equal(AG('[THEY_CAP] were careful and [THEY] would benefit from more.', 'M'), 'He was careful and he would benefit from more.');
assert.equal(AG('[THEY_CAP] showed real growth.', 'F'), 'She showed real growth.');
assert.equal(AG('[THEY_CAP] are focused and are improving. Peers and teachers are pleased.', 'F'), 'She is focused and is improving. Peers and teachers are pleased.');
assert.equal(AG('[THEY_CAP] are focused and are improving.', 'N'), 'They are focused and are improving.');

// list join, serial comma
const L = { first: 'Al', gender: 'N', picks: { steps: ['read', 'prep', 'questions'] } };
assert.match(E.generate(L, bank).comment, /benefit from reading more widely around the topics studied, preparing consistently before each class, and asking questions/);

// combo wording for two picks, and "first" mode
const A = { first: 'Al', gender: 'N', picks: { approach: ['group', 'quiet'] } };
assert.match(E.generate(A, bank).comment, /quiet focus on their own and contributes well/);
const A2 = { first: 'Al', gender: 'N', picks: { approach: ['social', 'group'] } };
assert.match(E.generate(A2, bank).comment, /engages enthusiastically in group work/); // first in list order wins

// nothing ticked gives an empty comment
assert.equal(E.generate({ first: 'Al', gender: 'N', picks: {} }, bank).comment, '');

// trimming never removes "never drop" categories, and respects the limit
const all = { first: 'Alexandra', gender: 'N', picks: { approach: ['quiet'], understanding: ['strong'], effort: ['varies'], strengths: ['analytical', 'original', 'bold'], steps: ['read', 'prep', 'questions'], progress: ['strong_progress'], outlook: ['high'] } };
const full = E.generate(all, bank); assert.ok(full.comment.length > 500);
const cut = E.generate(all, bank, { trim: true });
assert.ok(cut.comment.length <= 500, 'trimmed length ' + cut.comment.length);
assert.match(cut.comment, /on track for a high result\.$/); // outlook (drop null) survives
assert.ok(cut.dropped.length > 0);
const tight = JSON.parse(JSON.stringify(bank)); tight.meta.max_chars = 150;
const t2 = E.generate(all, tight, { trim: true }); assert.ok(t2.comment.length <= 150);

// validation catches plain-English problems
const bad = E.normaliseBank({ categories: [{ label: 'X', select: 'one', options: [{ label: 'a', text: '[THEY] do [FOO]' }, { label: 'b', text: '' }] }, { label: 'Empty', options: [] }] });
const bv = E.validateBank(bad);
assert.ok(bv.errors.some(e => /\[FOO\]/.test(e)));
assert.ok(bv.errors.some(e => /no wording/.test(e)));
assert.ok(bv.errors.some(e => /no options/.test(e)));
assert.ok(bv.warnings.some(e => /_CAP/.test(e)));

// longest possible length is sensible
const lp = E.longestPossible(bank); assert.ok(lp > 300 && lp < 1500, 'longest ' + lp);

// student parsing: names only, header + CSV, tab separated, quotes
let r = E.parseStudents('Sarah Smith\nTom van der Berg\n', 'econ');
assert.equal(r.students.length, 2); assert.equal(r.students[1].last, 'van der Berg'); assert.equal(r.students[0].cls, 'ECON'); assert.equal(r.students[0].gender, 'N');
r = E.parseStudents('FirstName,LastName,Class,Block,Gender\nSarah,Smith,econ,A,F\n"Jo","O\'Neil",econ,B,male', '');
assert.equal(r.students.length, 2); assert.equal(r.students[0].id, 'sarah_smith_econ_a'); assert.equal(r.students[1].gender, 'M');
r = E.parseStudents('Ana\tLopez\tBUS\t1\tF', ''); assert.equal(r.students[0].cls, 'BUS');

// gender letter at the end of a line, and default class and block
r = E.parseStudents('Sarah Smith F\nSam Marley n\nTom van der Berg', 'econ', 'b');
assert.equal(r.students[0].gender, 'F'); assert.equal(r.students[1].gender, 'N'); assert.equal(r.students[2].last, 'van der Berg');
assert.equal(r.students[0].cls, 'ECON'); assert.equal(r.students[0].block, 'B'); assert.equal(r.students[0].id, 'sarah_smith_econ_b');
r = E.parseStudents('Jo Bloggs M', '', ''); assert.equal(r.students[0].cls, 'CLASS'); assert.equal(r.students[0].gender, 'M');

// typical length: one choice per category plus the best second choice; never more than the longest possible
const typ = E.typicalLength(bank); assert.ok(typ > 200 && typ <= E.longestPossible(bank), 'typical ' + typ);

// a custom category with no choices yet is a warning, not an error
const cust = E.normaliseBank({ categories: [{ label: 'Homework', custom: 'ECON', options: [] }] });
const cv = E.validateBank(cust); assert.equal(cv.errors.length, 0); assert.ok(cv.warnings.some(w => /no choices yet/.test(w)));

// conversion from the old (version 2) bank format keeps the 4 x 4 wording and the double-opening wording
const old = { class_codes: ['ECON'], meta: { subject_label: 'Old Econ', skills_phrase: 'economic analysis' },
  opening: { quiet: { default: '[NAME] is quiet.' }, group: { default: '[NAME] is a group learner.' }, social: { default: '[NAME] is social.' } },
  opening_double: { 'group+quiet': '[NAME] is quiet and works well in groups.' },
  performance: { strong: { diligent: '[THEIR_CAP] understanding is strong and diligent.' } },
  qual_phrases: { analytical: 'analytical depth' }, progress_note: '[THEIR_CAP] progress is strong.',
  next_steps: { read: 'reading widely', focus: '' }, predicted_grade: { high: '[NAME] is predicted high.' } };
assert.ok(E.isV2(old));
const nb = E.normaliseBank(E.convertV2(old));
assert.deepEqual(E.validateBank(nb).errors, []);
const oc = E.generate({ first: 'Zed', gender: 'M', picks: { disposition: ['quiet', 'group'], performance: ['strong'], workEthic: ['diligent'], nextSteps: ['read'], predictedGrade: ['high'] } }, nb).comment;
assert.equal(oc, 'Zed is quiet and works well in groups. His understanding is strong and diligent. The next focus for Zed is reading widely. Zed is predicted high.');

// old banks: the opening written for a quality is used, and that quality is not said again
old.opening.quiet.analytical = '[NAME] is quiet, with careful analytical thinking.';
old.qual_phrases.bold = 'a willingness to take risks';
const nb2 = E.normaliseBank(E.convertV2(old));
const v2c = E.generate({ first: 'Zed', gender: 'M', picks: { disposition: ['quiet'], qualities: ['analytical', 'bold'] } }, nb2).comment;
assert.equal(v2c, 'Zed is quiet, with careful analytical thinking. His work shows a willingness to take risks.');

// blending: qualities join the opening's short form, once each, for one approach or two
const say = (picks, o) => E.generate({ first: 'Tom', gender: 'M', picks }, live0, o).comment;
assert.equal(say({ approach: ['quiet'] }), 'Tom has been quiet and focused, thinking things through before sharing a view.');
assert.equal(say({ approach: ['quiet'], strengths: ['curious'] }), 'Tom has been quiet and focused, and has shown a habit of asking good questions.');
assert.match(say({ approach: ['quiet', 'group'], strengths: ['curious'] }), /concentrating alone, and has shown a habit of asking good questions\.$/);
assert.equal(say({ strengths: ['curious'] }), 'His work shows a habit of asking good questions.'); // no opening to join
const three = say({ approach: ['social'], strengths: ['analytical', 'bold', 'curious'] });
for (const w of ['well-reasoned', 'take risks', 'good questions']) assert.equal(three.split(w).length, 2, w + ' should appear once: ' + three);

// "would benefit from" is not said twice, and the same ticks always give the same comment
const np = { approach: ['social'], understanding: ['secure'], effort: ['prompting'], strengths: ['curious'], steps: ['read'] };
assert.equal(say(np).split('would benefit from').length, 2, say(np));
assert.equal(say(np), say(np));

// shortening keeps the quality in the opening until everything else that can go has gone
const small = JSON.parse(JSON.stringify(live0)); small.meta.max_chars = 300;
const sh = E.generate({ first: 'Tom', gender: 'M', picks: { ...np, strengths: ['curious', 'bold'], progress: ['strong_progress'], outlook: ['high'] } }, small, { trim: true });
assert.ok(sh.comment.length <= 300 && /has shown/.test(sh.comment), sh.comment);

// a bank with no blending set keeps the quality in its own sentence
const plainBank = JSON.parse(JSON.stringify(live0)); plainBank.categories.forEach(c => { delete c.blend_into; });
assert.match(E.generate({ first: 'Tom', gender: 'M', picks: { approach: ['quiet'], strengths: ['curious'] } }, plainBank).comment, /sharing a view\. His work shows a habit/);

// repeats: word families, and the default bank stays nearly free of them for one choice per category
assert.deepEqual(E.repeats(['Growing steadily, thanks to steady effort.'], 'Tom'), ['steadi']);
const [ap, un, ef, stg, sp, ou] = ['approach', 'understanding', 'effort', 'strengths', 'steps', 'outlook'].map(id => live0.categories.find(c => c.id === id).options.map(o => o.id));
let made = 0, rough = 0, startsSame = 0;
for (const a of ap) for (const u of un) for (const e of ef) for (const q of stg) for (const n of sp) {
  const c = say({ approach: [a], understanding: [u], effort: [e], strengths: [q], steps: [n], outlook: [ou[made % ou.length]] });
  const sents = c.split(/(?<=\.) /);
  made++; if (E.repeats(sents, 'Tom').length > 1) rough++;
  if (sents.some((x, i) => i && x.split(' ')[0] === sents[i - 1].split(' ')[0])) startsSame++;
  assert.ok(!/\[|\bthey\b|\bthem\b|  /.test(c.replace('secure them', '')), 'bad wording: ' + c);
}
assert.ok(rough / made < 0.02, 'comments with two or more repeated words: ' + rough + ' of ' + made);
assert.ok(startsSame / made < 0.02, 'neighbouring sentences starting the same: ' + startsSame + ' of ' + made);
assert.ok(E.repeatReport(live0).length < 6, 'default bank repeats: ' + JSON.stringify(E.repeatReport(live0)));

// ── two groups that swap places ─────────────────────────────────────────────
const lead = (first, gender, picks, l, b = live0) => E.generate({ first, gender, picks }, b, { lead: l }).comment;
const full1 = { approach: ['quiet'], understanding: ['secure'], effort: ['consistent'], strengths: ['curious'], steps: ['read'] };
assert.equal(E.naturalLead(live0), 'class');
assert.equal(lead('Maya', 'F', full1, 'class'), lead('Maya', 'F', full1), 'the bank order is the default');
assert.match(lead('Maya', 'F', full1, 'class'), /^Maya has been quiet and focused, and has shown .*effort.* Her understanding has been mostly secure.* (benefit from|focus for Maya is|build on this by) reading/);
assert.match(lead('Maya', 'F', full1, 'academic'), /^Maya's understanding has been mostly secure.* In class, she has been quiet and focused, and has shown .*effort.* reading more widely beyond the course\.$/);
// only the ticked parts matter: with nothing academic ticked, there is nothing to swap
assert.equal(lead('Maya', 'F', { approach: ['quiet'], steps: ['read'] }, 'academic'), lead('Maya', 'F', { approach: ['quiet'], steps: ['read'] }, 'class'));
// "they" gets plural verbs when the opening gives up the name, and a name gets a singular one
assert.match(lead('Ari', 'N', { ...full1, approach: ['group', 'quiet'] }, 'academic'), /In class, they have been comfortable .* and have shown a habit/);
const odd = JSON.parse(JSON.stringify(live0)); const opt = (b, c, o) => b.categories.find(x => x.id === c).options.find(x => x.id === o);
Object.assign(opt(odd, 'approach', 'quiet'), { text: '[NAME] is calm and contributes well.', short: '' });
Object.assign(opt(odd, 'understanding', 'secure'), { text: '[THEY_CAP] have a secure grasp of what [THEY] have studied.', alts: [] });
const oddN = lead('Ari', 'N', { approach: ['quiet'], understanding: ['secure'] }, 'academic', odd);
assert.equal(oddN, 'Ari has a secure grasp of what they have studied. In class, Ari is calm and contributes well.');
assert.equal(lead('Tom', 'M', { approach: ['quiet'], understanding: ['secure'] }, 'academic', odd), 'Tom has a secure grasp of what he has studied. In class, he is calm and contributes well.');
// a sentence covering both groups is not used when each has its own wording, and still is when they do not (old banks)
const two = E.normaliseBank({ categories: [{ id: 'understanding', select: 'one', label: 'Understanding', options: [{ id: 'a', label: 'A', text: 'U.' }] }, { id: 'effort', select: 'one', label: 'Effort', options: [{ id: 'b', label: 'B', text: 'E.' }] }], pairs: [{ cats: ['understanding', 'effort'], texts: { 'a+b': 'Both.' } }] });
assert.equal(lead('Al', 'N', { understanding: ['a'], effort: ['b'] }, 'class', two), 'E. U.');
two.categories[0].options[0].text = '';
assert.equal(lead('Al', 'N', { understanding: ['a'], effort: ['b'] }, 'academic', two), 'Both.');
// a bank with only one group is left in its own order
const solo = { ...live0, categories: live0.categories.filter(c => !['understanding', 'progress'].includes(c.id)) };
assert.equal(E.naturalLead(solo), null); assert.match(lead('Al', 'N', full1, 'academic', solo), /^Al has been/);

// a choice switched off stays in the comment of a student who has it ticked, but leaves the bank checks
const rested = JSON.parse(JSON.stringify(live0)); opt(rested, 'steps', 'read').off = true;
assert.equal(lead('Maya', 'F', full1, 'class', rested), lead('Maya', 'F', full1, 'class'));
assert.ok(!E.activeBank(rested).categories.find(c => c.id === 'steps').options.some(o => o.id === 'read'));

// both orders, every pronoun, every one-choice mix: named opening, next steps after both groups, few repeats, sound grammar
for (const l of ['class', 'academic']) {
  let n = 0, twice = 0, same = 0, long = 0;
  for (const a of ap) for (const u of un) for (const e of ef) for (const q of stg) for (const s of sp) {
    const g = 'MFN'[n % 3], c = lead('Tom', g, { approach: [a], understanding: [u], effort: [e], strengths: [q], steps: [s], outlook: [ou[n % ou.length]] }, l), sents = c.split(/(?<=\.) /);
    n++; if (E.repeats(sents, 'Tom').length > 1) twice++; if (c.length > 500) long++;
    if (sents.some((x, i) => i && x.split(' ')[0] === sents[i - 1].split(' ')[0])) same++;
    assert.match(c, /^Tom/, c); assert.ok(!/\[|  |\b[Tt]hey (has|is|was)\b|\b(he|she) (have|are|were)\b|Tom (have|are)\b/.test(c), 'bad wording: ' + c);
    const at = sents.findIndex(x => x.includes(E.applyTokens(opt(live0, 'steps', s).text, 'Tom', E.PRON[g]))); assert.equal(at, sents.length - 2, 'next steps should follow both groups: ' + c);
  }
  assert.ok(twice / n < 0.02 && same / n < 0.02 && long === 0, `${l}: repeats ${twice}, same start ${same}, over 500 ${long}, of ${n}`);
}

console.log('ENGINE OK');
