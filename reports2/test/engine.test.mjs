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
assert.equal(oc, 'Zed is quiet and works well in groups. His understanding is strong and diligent. Zed would benefit from reading widely. Zed is predicted high.');

console.log('ENGINE OK');
