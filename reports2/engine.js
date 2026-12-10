/* Report comments v2: engine. Pure functions, no DOM, so it can be tested in Node.
 *
 * Bank format (version 3): a bank is a list of CATEGORIES, each with OPTIONS.
 * The teacher can add, remove and reorder categories per class. See BANK-SPEC.md.
 */
(function (root) {
  'use strict';

  var PRON = {
    M: { sub: 'he',   obj: 'him',  pos: 'his',   capSub: 'He',   capObj: 'Him',  capPos: 'His'   },
    F: { sub: 'she',  obj: 'her',  pos: 'her',   capSub: 'She',  capObj: 'Her',  capPos: 'Her'   },
    N: { sub: 'they', obj: 'them', pos: 'their', capSub: 'They', capObj: 'Them', capPos: 'Their' }
  };

  var KNOWN_TOKENS = ['NAME', 'THEIR', 'THEIR_CAP', 'THEY', 'THEY_CAP', 'THEM', 'SUBJECT_SKILLS'];
  var MODES = ['sentences', 'list', 'first'];

  // Verb agreement. Banks are often written for "they" ("[THEY_CAP] are building..."), which reads as "She are" for
  // he and she. For singular pronouns, fix the verb straight after [THEY]/[THEY_CAP] (allowing one adverb between):
  // be/have/do and their short and negative forms, plus common report verbs, which get the third-person -s.
  // Verbs spelled the same in past and present (read, set, put) are left alone: unchanged, they still read as past tense.
  var IRREG = { are: 'is', were: 'was', have: 'has', do: 'does', "aren't": "isn't", "weren't": "wasn't", "haven't": "hasn't", "don't": "doesn't" };
  var REG = ('need show work bring take make approach engage contribute demonstrate understand find seem appear enjoy ask want try ' +
    'continue manage tend use produce write think participate struggle respond communicate apply explain analyze analyse evaluate ' +
    'benefit learn develop build keep give offer remain stay grow handle connect express listen lead help prefer focus prepare ' +
    'complete deliver present research reflect review revise speak study practice practise plan organize organise argue ' +
    'revisit check persevere persist collaborate question interpret compare discuss debate extend link judge support aim hope ' +
    'care love like look move start choose see know feel rely value meet join share draw solve calculate structure').split(' ');
  var ADV = '(?:also|now|often|always|still|usually|sometimes|already|clearly|generally|consistently|really|regularly|increasingly|readily|genuinely|then)';
  function thirdPerson(v) {
    if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ies';
    if (/(s|sh|ch|x|z|o)$/.test(v)) return v + 'es';
    return v + 's';
  }
  function agree(t, p) {
    if (p.sub === 'they') return t;
    // A second verb joined by "and" in the same sentence as a pronoun subject ("[THEY_CAP] are focused and are improving").
    t = t.replace(/[^.!?]*\[(?:THEY|THEY_CAP)\][^.!?]*[.!?]?/g, function (sentence) {
      return sentence.replace(/(\band\s+(?:also\s+)?)(are|were|have)\b/g, function (m, pre, v) { return pre + IRREG[v]; });
    });
    var re = new RegExp('\\[(THEY|THEY_CAP)\\](\\s+' + ADV + ')?(\\s+)([A-Za-z\']+)', 'g');
    t = t.replace(re, function (m, tok, adv, sp, v) {
      var lv = v.toLowerCase(), out = null;
      if (IRREG[lv]) out = IRREG[lv];
      else if (REG.indexOf(lv) >= 0) out = thirdPerson(lv);
      if (!out) return m;
      if (v[0] !== v[0].toLowerCase()) out = out[0].toUpperCase() + out.slice(1);
      return '[' + tok + ']' + (adv || '') + sp + out;
    });
    return t.replace(/\[(THEY|THEY_CAP)\]'re\b/g, "[$1]'s").replace(/\[(THEY|THEY_CAP)\]'ve\b/g, "[$1]'s");
  }

  function applyTokens(t, name, p, sk) {
    return agree(String(t || ''), p)
      .replace(/\[NAME\]/g, name)
      .replace(/\[THEIR_CAP\]/g, p.capPos)
      .replace(/\[THEY_CAP\]/g, p.capSub)
      .replace(/\[THEIR\]/g, p.pos)
      .replace(/\[THEY\]/g, p.sub)
      .replace(/\[THEM\]/g, p.obj)
      .replace(/\[SUBJECT_SKILLS\]/g, sk || 'core skills');
  }

  function comboKey(ids) { return ids.slice().sort().join('+'); }

  function joinList(items) {
    if (items.length === 1) return items[0];
    if (items.length === 2) return items[0] + (/\band\b/.test(items[0]) ? ', and ' : ' and ') + items[1];
    return items.slice(0, -1).join(', ') + ', and ' + items[items.length - 1];
  }

  function slug(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'x';
  }

  // ── Normalise: fill defaults so the rest of the code can trust the shape ──
  function normaliseBank(b) {
    var out = JSON.parse(JSON.stringify(b || {}));
    out.meta = out.meta || {};
    out.meta.subject_label = out.meta.subject_label || 'Untitled bank';
    out.meta.skills_phrase = out.meta.skills_phrase || '';
    out.meta.max_chars = Number(out.meta.max_chars) > 0 ? Number(out.meta.max_chars) : 500;
    out.meta.version = '3';
    out.class_codes = Array.isArray(out.class_codes) ? out.class_codes : [];
    out.categories = Array.isArray(out.categories) ? out.categories : [];
    out.pairs = (Array.isArray(out.pairs) ? out.pairs : []).filter(function (pr) { return pr && Array.isArray(pr.cats) && pr.cats.length === 2; });
    out.pairs.forEach(function (pr) { pr.texts = pr.texts || {}; });
    var seenCat = {};
    out.categories.forEach(function (c, i) {
      c.label = c.label || ('Category ' + (i + 1));
      var id = c.id || slug(c.label);
      while (seenCat[id]) id += '_';
      c.id = id; seenCat[id] = true;
      c.select = c.select === 'one' ? 'one' : 'many';
      if (c.select === 'many') c.max = Number(c.max) > 0 ? Number(c.max) : 3;
      c.mode = MODES.indexOf(c.mode) >= 0 ? c.mode : 'sentences';
      c.lead = c.lead || '';
      c.tail = c.tail || '';
      c.drop = (c.drop === null || c.drop === undefined || c.drop === '') ? null : Number(c.drop);
      c.combos = c.combos || {};
      c.options = Array.isArray(c.options) ? c.options : [];
      var seenOpt = {};
      c.options.forEach(function (o, j) {
        o.label = o.label || ('Option ' + (j + 1));
        var oid = o.id || slug(o.label);
        while (seenOpt[oid]) oid += '_';
        o.id = oid; seenOpt[oid] = true;
        o.text = o.text || '';
      });
    });
    return out;
  }

  // ── Validate: plain-English problems ──────────────────────────────────────
  function validateBank(bank) {
    var errors = [], warnings = [];
    if (!bank || !Array.isArray(bank.categories) || !bank.categories.length) {
      errors.push('The bank has no categories yet. Add at least one.');
      return { errors: errors, warnings: warnings };
    }
    bank.categories.forEach(function (c) {
      var where = '"' + c.label + '"';
      if (!c.options.length) {
        if (c.custom) warnings.push('Category ' + where + ' has no choices yet. Add them while ticking in step 2, with "+ Add your own choice".');
        else errors.push('Category ' + where + ' has no options.');
        return;
      }
      c.options.forEach(function (o) {
        var w = 'Option "' + o.label + '" in ' + where;
        var inPair = (bank.pairs || []).some(function (pr) { return pr.cats.indexOf(c.id) >= 0; });
        if (!String(o.text).trim()) { if (!inPair) errors.push(w + ' has no wording yet.'); return; }
        var m, re = /\[([A-Za-z_]+)\]/g;
        while ((m = re.exec(o.text))) {
          if (KNOWN_TOKENS.indexOf(m[1]) < 0) errors.push(w + ' uses [' + m[1] + '], which is not a known placeholder.');
        }
        var t = o.text.trim();
        if (/^\[(THEIR|THEY|THEM)\]/.test(t) && (c.mode !== 'list')) warnings.push(w + ' starts a sentence with [' + RegExp.$1 + ']. Use [' + RegExp.$1 + '_CAP] at the start of a sentence.');
        if (c.mode !== 'list' && !/[.!?]$/.test(t)) warnings.push(w + ' does not end with a full stop.');
        if (c.mode === 'list' && /[.!?]$/.test(t)) warnings.push(w + ' ends with a full stop, but it is joined into a longer sentence.');
        if (/\u2014/.test(t)) warnings.push(w + ' contains a long dash (em dash). Commas or semicolons read more naturally.');
      });
      if (c.mode === 'list' && !c.lead.trim()) warnings.push(where + ' joins choices into one sentence but has no lead-in words (for example "[NAME] would benefit from").');
    });
    return { errors: errors, warnings: warnings };
  }

  // ── Assemble parts from a set of picks ────────────────────────────────────
  function optionsFor(cat, ids) {
    // always in the order the options are listed, so wording is stable
    return cat.options.filter(function (o) { return ids.indexOf(o.id) >= 0; });
  }

  function categoryText(cat, ids, ctx) {
    var opts = optionsFor(cat, ids);
    if (!opts.length) return '';
    var T = function (s) { return applyTokens(s, ctx.name, ctx.p, ctx.sk); };
    if (opts.length > 1) {
      var combo = cat.combos && cat.combos[comboKey(opts.map(function (o) { return o.id; }))];
      if (combo) return T(combo);
    }
    if (cat.mode === 'first') return T(opts[0].text);
    if (cat.mode === 'list') {
      var items = opts.map(function (o) { return T(o.text); });
      return (cat.lead ? T(cat.lead) + ' ' : '') + joinList(items) + T(cat.tail || '') + '.';
    }
    return opts.map(function (o) { return T(o.text); }).join(' ');
  }

  function assemble(bank, picks, ctx) {
    var parts = bank.categories.map(function (cat) {
      var ids = picks[cat.id] || [];
      return { catId: cat.id, label: cat.label, ids: ids, text: categoryText(cat, ids, ctx) };
    });
    // Combined wording for two categories at once (used when converting old banks)
    (bank.pairs || []).forEach(function (pr) {
      var a = parts.filter(function (x) { return x.catId === pr.cats[0]; })[0];
      var b = parts.filter(function (x) { return x.catId === pr.cats[1]; })[0];
      if (!a || !b || a.ids.length !== 1 || b.ids.length !== 1) return;
      var txt = pr.texts && pr.texts[a.ids[0] + '+' + b.ids[0]];
      if (!txt) return;
      a.text = applyTokens(txt, ctx.name, ctx.p, ctx.sk);
      b.text = '';
    });
    return parts.filter(function (x) { return x.text; });
  }

  function joinParts(parts) { return parts.map(function (x) { return x.text; }).join(' '); }

  function clonePicks(picks) {
    var o = {};
    Object.keys(picks || {}).forEach(function (k) { o[k] = (picks[k] || []).slice(); });
    return o;
  }

  // generate(student, bank, {trim}) -> {comment, parts, dropped, max}
  function generate(student, bank, opts) {
    opts = opts || {};
    var p = PRON[student.gender] || PRON.N;
    var ctx = { name: student.first, p: p, sk: bank.meta && bank.meta.skills_phrase };
    var max = (bank.meta && bank.meta.max_chars) || 500;
    var picks = clonePicks(student.picks);
    var parts = assemble(bank, picks, ctx);
    var comment = joinParts(parts);
    var dropped = [];

    if (opts.trim && comment.length > max) {
      var byId = {};
      bank.categories.forEach(function (c) { byId[c.id] = c; });
      // Phase A: shrink list categories to one item, highest drop number first
      var guard = 200;
      while (comment.length > max && guard-- > 0) {
        var shrink = bank.categories.filter(function (c) {
          return c.drop !== null && c.mode === 'list' && optionsFor(c, picks[c.id] || []).length > 1;
        }).sort(function (a, b) { return b.drop - a.drop; })[0];
        if (!shrink) break;
        var have = optionsFor(shrink, picks[shrink.id]);
        var last = have[have.length - 1];
        picks[shrink.id] = picks[shrink.id].filter(function (id) { return id !== last.id; });
        dropped.push(shrink.label + ': ' + last.label);
        comment = joinParts(assemble(bank, picks, ctx));
      }
      // Phase B: remove whole categories, highest drop number first
      guard = 200;
      while (comment.length > max && guard-- > 0) {
        var gone = bank.categories.filter(function (c) {
          return c.drop !== null && (picks[c.id] || []).length;
        }).sort(function (a, b) { return b.drop - a.drop; })[0];
        if (!gone) break;
        picks[gone.id] = [];
        dropped.push(gone.label);
        comment = joinParts(assemble(bank, picks, ctx));
      }
      if (comment.length > max) {
        var sub = comment.slice(0, max);
        var dot = sub.lastIndexOf('.');
        comment = dot > 0 ? sub.slice(0, dot + 1) : sub;
        dropped.push('end of comment (cut at the limit)');
      }
      parts = assemble(bank, picks, ctx);
    }
    return { comment: comment, parts: parts, dropped: dropped, max: max };
  }

  // Longest comment this bank could produce, roughly (sample name of 7 letters)
  function longestPossible(bank) {
    var ctx = { name: 'Charlie', p: PRON.N, sk: bank.meta && bank.meta.skills_phrase };
    var total = 0, n = 0;
    bank.categories.forEach(function (c) {
      if (!c.options.length) return;
      var m = c.select === 'one' ? 1 : Math.min(c.max || 3, c.options.length);
      if (c.mode === 'first') m = 1;
      var ranked = c.options.map(function (o) {
        return { id: o.id, len: categoryText(c, [o.id], ctx).length };
      }).sort(function (a, b) { return b.len - a.len; }).slice(0, m);
      var len = categoryText(c, ranked.map(function (r) { return r.id; }), ctx).length;
      if (len) { total += len; n++; }
    });
    return total + Math.max(0, n - 1);
  }

  // Longest "typical" comment: one choice in every category, and two in the one category where a
  // second choice adds the most. This is the length the AI prompt asks a bank to stay under.
  function typicalLength(bank) {
    var ctx = { name: 'Charlie', p: PRON.N, sk: bank.meta && bank.meta.skills_phrase };
    var total = 0, n = 0, extra = 0;
    bank.categories.forEach(function (c) {
      if (!c.options.length) return;
      var ranked = c.options.map(function (o) { return { id: o.id, len: categoryText(c, [o.id], ctx).length }; })
        .sort(function (a, b) { return b.len - a.len; });
      var one = ranked[0].len;
      if (one) { total += one; n++; }
      if (c.select === 'many' && c.mode !== 'first' && ranked.length > 1) {
        extra = Math.max(extra, categoryText(c, [ranked[0].id, ranked[1].id], ctx).length - one);
      }
    });
    return total + Math.max(0, n - 1) + extra;
  }

  // ── Students ──────────────────────────────────────────────────────────────
  function normGender(g) {
    var s = String(g || '').trim().toLowerCase();
    if (/^(m|male|boy|he)/.test(s)) return 'M';
    if (/^(f|female|girl|she)/.test(s)) return 'F';
    return 'N';
  }

  function studentId(first, last, cls, block) {
    return [first, last, cls, block].join('_').toLowerCase().replace(/\s+/g, '_');
  }

  function splitRow(line) {
    var out = [], cur = '', q = false;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      if (q) {
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') q = false;
        else cur += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',' || ch === '\t') { out.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    out.push(cur.trim());
    return out;
  }

  // Accepts: "Sarah Smith F" lines (gender letter optional), or columns pasted from a sheet or CSV
  // (First, Last, Class, Block, Gender). defaultClass and defaultBlock fill in what a line leaves out.
  function parseStudents(text, defaultClass, defaultBlock) {
    var lines = String(text || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    var rows = [], skipped = 0;
    var dc = String(defaultClass || '').trim() || 'CLASS';
    var db = String(defaultBlock || '').trim();
    lines.forEach(function (line, idx) {
      var cells = splitRow(line);
      if (idx === 0 && /^(first\s*name|first|given|name)$/i.test(cells[0])) return; // header
      var first, last, cls, block, gender;
      if (cells.length === 1) {
        var bits = cells[0].split(/\s+/);
        gender = 'N';
        if (bits.length > 1 && /^[MFN]$/i.test(bits[bits.length - 1])) gender = bits.pop();
        first = bits.shift(); last = bits.join(' ');
        cls = dc; block = db;
      } else {
        first = cells[0]; last = cells[1] || '';
        cls = cells[2] || dc; block = cells[3] || db; gender = cells[4];
      }
      if (!first) { skipped++; return; }
      cls = cls.toUpperCase(); block = block.toUpperCase();
      rows.push({
        id: studentId(first, last, cls, block),
        first: first, last: last, cls: cls, block: block, gender: normGender(gender)
      });
    });
    return { students: rows, skipped: skipped };
  }

  // ── Convert an old (version 2) bank into the category format ──────────────
  var V2_LABELS = {
    disposition: { quiet: 'Quietly engaged', group: 'Group learner', social: 'Social / distractible' },
    performance: { strong: 'Strong performer', solid: 'Solid / developing', capable: 'Capable but inconsistent', building: 'Building foundations' },
    workEthic: { diligent: 'Diligent and self-directed', consistent: 'Consistent effort', needs_prompt: 'Needs encouragement', inconsistent: 'Inconsistent effort' },
    qualities: { analytical: 'Analytical', original: 'Original thinker', bold: 'Bold in thinking', critical: 'Critical approach', passionate: 'Passionate / deeply interested', focused_questions: 'Asks focused questions', focused_questions_long: 'Asks focused questions (long)' },
    nextSteps: { read: 'Read widely', focus: 'Sustained focus in class', prep: 'Consistent class preparation', assessment: 'Understand assessment demands', questions: 'Ask questions and clarify', support: 'Seek teacher support', collab: 'Widen collaboration', verbal: 'Build verbal confidence', structure: 'Structure arguments', current: 'Engage with current events' },
    grade: { very_high: 'Very high', high: 'High', medium: 'Medium', low: 'Low' }
  };

  function isV2(b) { return !!(b && b.opening && b.performance && !b.categories); }

  function convertV2(old) {
    var cats = [], pairs = [];
    var opt = function (map, src, skipEmpty) {
      return Object.keys(map).filter(function (k) { return !skipEmpty || (src && src[k]); })
        .map(function (k) { return { id: k, label: map[k], text: '' }; });
    };
    // Approach in class
    var disp = opt(V2_LABELS.disposition);
    disp.forEach(function (o) { o.text = (old.opening && old.opening[o.id] && old.opening[o.id].default) || ''; });
    var combos = {};
    Object.keys(old.opening_double || {}).forEach(function (k) {
      combos[k.split('+').sort().join('+')] = old.opening_double[k];
    });
    cats.push({ id: 'disposition', label: 'Approach in class', select: 'many', max: 2, mode: 'first', combos: combos, drop: null, options: disp });
    // Understanding and effort, with the old 4 x 4 wording kept as combined wording
    var perf = opt(V2_LABELS.performance), eth = opt(V2_LABELS.workEthic);
    var ptexts = {};
    Object.keys(old.performance || {}).forEach(function (pk) {
      Object.keys(old.performance[pk] || {}).forEach(function (ek) { ptexts[pk + '+' + ek] = old.performance[pk][ek]; });
    });
    cats.push({ id: 'performance', label: 'Understanding', select: 'one', mode: 'sentences', drop: null, options: perf.map(function (o) { o.text = ''; return o; }) });
    cats.push({ id: 'workEthic', label: 'Effort', select: 'one', mode: 'sentences', drop: null, options: eth.map(function (o) { o.text = ''; return o; }) });
    pairs.push({ cats: ['performance', 'workEthic'], texts: ptexts });
    // Qualities
    var q = opt(V2_LABELS.qualities, old.qual_phrases, true);
    q.forEach(function (o) { o.text = old.qual_phrases[o.id]; });
    cats.push({ id: 'qualities', label: 'Standout qualities', select: 'many', max: 3, mode: 'list', lead: '[THEIR_CAP] work shows', tail: ', enriching [THEIR] engagement with the subject', drop: 4, options: q });
    // Next steps
    var s = opt(V2_LABELS.nextSteps, old.next_steps, true);
    s.forEach(function (o) { o.text = old.next_steps[o.id]; });
    cats.push({ id: 'nextSteps', label: 'Next steps', select: 'many', max: 3, mode: 'list', lead: '[NAME] would benefit from', drop: 2, options: s });
    // Progress
    if (old.progress_note) {
      cats.push({ id: 'progress', label: 'Progress', select: 'one', mode: 'sentences', drop: 3, options: [{ id: 'strong_progress', label: 'Strong progress / resilience', text: old.progress_note }] });
    }
    // Predicted grade
    if (old.predicted_grade) {
      var g = opt(V2_LABELS.grade, old.predicted_grade, true);
      g.forEach(function (o) { o.text = old.predicted_grade[o.id]; });
      cats.push({ id: 'predictedGrade', label: 'Predicted grade', select: 'one', mode: 'sentences', drop: null, options: g });
    }
    // Performance and effort options need some wording of their own if used alone
    cats.forEach(function (c) {
      if (c.id === 'performance' || c.id === 'workEthic') {
        c.options.forEach(function (o) { o.text = o.text || ''; });
      }
    });
    return {
      class_codes: old.class_codes || [],
      meta: { subject_label: (old.meta && old.meta.subject_label) || 'Imported bank', skills_phrase: (old.meta && old.meta.skills_phrase) || '', max_chars: 500, version: '3' },
      categories: cats,
      pairs: pairs
    };
  }

  root.RCG = {
    PRON: PRON, KNOWN_TOKENS: KNOWN_TOKENS, MODES: MODES,
    applyTokens: applyTokens, normaliseBank: normaliseBank, validateBank: validateBank,
    generate: generate, longestPossible: longestPossible, typicalLength: typicalLength, categoryText: categoryText,
    parseStudents: parseStudents, studentId: studentId, normGender: normGender,
    isV2: isV2, convertV2: convertV2, slug: slug, comboKey: comboKey
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.RCG;
})(typeof window !== 'undefined' ? window : globalThis);
