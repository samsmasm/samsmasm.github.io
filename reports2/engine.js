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

  // Other versions of a sentence: a list of non-empty strings (a single string is accepted too).
  function cleanList(v) {
    return (Array.isArray(v) ? v : [v]).map(function (x) { return String(x || '').trim(); }).filter(Boolean);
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
    out.pairs.forEach(function (pr) {
      pr.texts = pr.texts || {};
      if (pr.alts) Object.keys(pr.alts).forEach(function (k) { pr.alts[k] = cleanList(pr.alts[k]); });
    });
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
      if (c.leads !== undefined) c.leads = cleanList(c.leads);
      if (c.blend_into && !out.categories.some(function (x) { return x && x.id === c.blend_into; })) delete c.blend_into;
      c.options = Array.isArray(c.options) ? c.options : [];
      var seenOpt = {};
      c.options.forEach(function (o, j) {
        o.label = o.label || ('Option ' + (j + 1));
        var oid = o.id || slug(o.label);
        while (seenOpt[oid]) oid += '_';
        o.id = oid; seenOpt[oid] = true;
        o.text = o.text || '';
        if (o.alts !== undefined) o.alts = cleanList(o.alts);
        if (o.short !== undefined) o.short = String(o.short || '').trim().replace(/[.,;]+$/, '');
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
        if (o.off) return;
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

  // ── Two groups that can swap places ───────────────────────────────────────
  // 'class' (effort and class disposition) and 'academic' (academic performance). Either group can lead a comment.
  // Everything else ('none', for example next steps and outlook) comes after both, unless the bank puts it before them.
  // A category's group is its own `group` setting, or is worked out from its name.
  function groupOf(cat, bank) {
    if (cat.group === 'class' || cat.group === 'academic' || cat.group === 'none') return cat.group;
    var host = cat.blend_into && bank && bank.categories.filter(function (c) { return c.id === cat.blend_into && c !== cat; })[0];
    if (host && !host.blend_into) return groupOf(host, bank);
    var n = (cat.id + ' ' + cat.label).toLowerCase().replace(/_/g, ' ');
    if (/next step|to develop|skill develop|target|outlook|predicted/.test(n)) return 'none';
    if (/understand|performance|academic|knowledge|attainment|achievement|progress|skill/.test(n)) return 'academic';
    if (/approach|disposition|effort|work ?ethic|attitude|behaviou?r|participat|engagement|homework|qualit|organi[sz]ation|collaborat|attendance/.test(n)) return 'class';
    return 'none';
  }
  // Which group the bank puts first, or null when it does not have both groups (so there is nothing to swap).
  function naturalLead(bank) {
    var g = bank.categories.map(function (c) { return groupOf(c, bank); });
    if (g.indexOf('class') < 0 || g.indexOf('academic') < 0) return null;
    return g.filter(function (x) { return x !== 'none'; })[0];
  }
  // The bank with its categories in the order the comment will use.
  function arrange(bank, lead) {
    var usual = naturalLead(bank), out = {}, first = null, g;
    if (!usual) return bank;
    lead = lead === 'class' || lead === 'academic' ? lead : usual;
    for (var k in bank) out[k] = bank[k];
    g = bank.categories.map(function (c, i) { var x = groupOf(c, bank); if (x !== 'none' && first === null) first = i; return x; });
    var take = function (want) { return bank.categories.filter(function (c, i) { return want(g[i], i); }); };
    var part = function (name) { return take(function (x) { return x === name; }); };
    var inOrder = function (a, b) {
      return take(function (x, i) { return x === 'none' && i < first; }).concat(part(a), part(b), take(function (x, i) { return x === 'none' && i > first; }));
    };
    var other = lead === 'class' ? 'academic' : 'class';
    out.categories = inOrder(lead, other);
    if (lead !== usual) out.usualOrder = inOrder(other, lead);
    return out;
  }
  // Combined wording that is in use. A sentence covering both groups would tie them together, so it is only used
  // for choices that have no wording of their own (banks from the older tool).
  function livePairs(bank) {
    var cat = function (id) { return bank.categories.filter(function (c) { return c.id === id; })[0]; };
    return (bank.pairs || []).map(function (pr) {
      var a = cat(pr.cats[0]), b = cat(pr.cats[1]);
      if (!a || !b) return null;
      var ga = groupOf(a, bank), gb = groupOf(b, bank);
      if (ga === gb || ga === 'none' || gb === 'none') return pr;
      var said = {}, texts = {}, any = false;
      [a, b].forEach(function (c, i) { c.options.forEach(function (o) { said[i + o.id] = !!String(o.text || '').trim(); }); });
      Object.keys(pr.texts || {}).forEach(function (k) {
        var ids = k.split('+');
        if (pr.texts[k] && !(said['0' + ids[0]] && said['1' + ids[1]])) { texts[k] = pr.texts[k]; any = true; }
      });
      return any ? { cats: pr.cats, texts: texts, alts: pr.alts } : null;
    }).filter(Boolean);
  }

  // When the groups swap, the sentence that now opens the comment needs the name, and the usual opening needs a pronoun.
  function withName(t) {
    var m = /\[(NAME|THEIR_CAP|THEY_CAP|THEIR|THEY|THEM)\]/.exec(t);
    if (!m || m[1] === 'NAME') return t;
    if (m[1] === 'THEM') return t.replace('[THEM]', '[NAME]');
    if (m[1].indexOf('THEIR') === 0) return t.replace(m[0], "[NAME]'s");
    // A name takes a singular verb ("Ari has"), up to the next pronoun in the sentence
    var rest = t.slice(m.index + m[0].length), cut = rest.search(/\[THEY|[.!?]/), end = cut < 0 ? rest.length : cut;
    return t.slice(0, m.index) + agree(m[0] + rest.slice(0, end), PRON.F).replace(m[0], '[NAME]') + rest.slice(end);
  }
  var PLURAL = { has: 'have', is: 'are', was: 'were', does: 'do' };
  REG.forEach(function (v) { PLURAL[thirdPerson(v)] = v; });
  function withPronoun(t, p, inClass) {
    if (/^\[NAME\]'s\s/.test(t)) return t.replace("[NAME]'s", '[THEIR_CAP]');
    var m = new RegExp('^\\[NAME\\]((?:\\s+' + ADV + ')?\\s+)([a-z]+)').exec(t);
    if (!m) return t;
    var end = t.search(/[.!?](\s|$)/), one = end < 0 ? t : t.slice(0, end), after = end < 0 ? '' : t.slice(end);
    var place = inClass && !/\b(class|classroom|classmates|lessons?)\b/i.test(one) ? 'In class, ' : '';
    if (p.sub !== 'they') return place + (place ? '[THEY]' : '[THEY_CAP]') + one.slice(6) + after;
    // "They" needs plural verbs. Where that is not safe to work out, the name stays.
    var rest = one.slice(m[0].length).replace(/(\band\s+(?:also\s+)?)(has|is|was)\b/g, function (x, pre, v) { return pre + PLURAL[v]; });
    var unsure = (/s$/.test(m[2]) && !PLURAL[m[2]]) || (rest.match(/\b(?:and|but)\s+(?:also\s+)?[a-z]+s\b/g) || []).some(function (x) { return PLURAL[x.split(/\s+/).pop()]; });
    if (unsure) return place + t;
    return place + (place ? '[THEY]' : '[THEY_CAP]') + m[1] + (PLURAL[m[2]] || m[2]) + rest + after;
  }
  function reword(cat, picked, fn) {
    var c = {}, map = function (o) { var r = {}; for (var k in o) r[k] = typeof o[k] === 'string' ? fn(o[k]) : o[k]; return r; };
    for (var k in cat) c[k] = cat[k];
    c.combos = map(cat.combos || {});
    c.lead = fn(cat.lead || ''); if (cat.leads) c.leads = cat.leads.map(fn);
    c.options = cat.options.map(function (o) {
      if (!picked || o.id !== picked.id || cat.mode === 'list') return o;
      var n = {}; for (var k in o) n[k] = o[k];
      n.text = fn(o.text); if (o.alts) n.alts = o.alts.map(fn); if (o.short) n.short = fn(o.short); if (o.blends) n.blends = map(o.blends);
      return n;
    });
    return c;
  }
  function fixOpenings(bank, picks, ctx) {
    if (!bank.usualOrder) return bank;
    var ticked = function (c) { return optionsFor(c, picks[c.id] || []).length; };
    var now = bank.categories.filter(ticked)[0], was = bank.usualOrder.filter(ticked)[0];
    if (!now || now.id === was.id) return bank;
    var toName = withName, inClass = groupOf(was, bank) === 'class';
    var toPronoun = function (t) { return withPronoun(t, ctx.p, inClass); };
    var out = {}; for (var k in bank) out[k] = bank[k];
    out.categories = bank.categories.map(function (c) {
      if (c.id !== now.id && c.id !== was.id) return c;
      return reword(c, optionsFor(c, picks[c.id])[0], c.id === now.id ? toName : toPronoun);
    });
    out.pairs = livePairs(bank).map(function (pr) {
      var fn = pr.cats.indexOf(now.id) >= 0 ? toName : pr.cats.indexOf(was.id) >= 0 ? toPronoun : null;
      if (!fn) return pr;
      var r = { cats: pr.cats, texts: {}, alts: {} };
      Object.keys(pr.texts).forEach(function (k) { r.texts[k] = fn(pr.texts[k]); r.alts[k] = ((pr.alts && pr.alts[k]) || []).map(fn); });
      return r;
    });
    return out;
  }
  // A bank without the choices that are switched off (for the bank checks; students who have one ticked keep it).
  function activeBank(bank) {
    if (!bank.categories.some(function (c) { return c.options.some(function (o) { return o.off; }); })) return bank;
    var out = {}; for (var k in bank) out[k] = bank[k];
    out.categories = bank.categories.map(function (c) {
      var n = {}; for (var k in c) n[k] = c[k];
      n.options = c.options.filter(function (o) { return !o.off; }); return n;
    });
    var on = function (id, oid) { return out.categories.some(function (c) { return c.id === id && c.options.some(function (o) { return o.id === oid; }); }); };
    out.pairs = (bank.pairs || []).map(function (pr) {
      var t = {}; Object.keys(pr.texts || {}).forEach(function (k) { var ids = k.split('+'); if (on(pr.cats[0], ids[0]) && on(pr.cats[1], ids[1])) t[k] = pr.texts[k]; });
      return { cats: pr.cats, texts: t, alts: pr.alts };
    });
    return out;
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

  // ── Repeats ───────────────────────────────────────────────────────────────
  // Words that carry no idea of their own, so repeating them is not noticed.
  var PLAIN = {};
  ('about after again also always another around because been before being both could does doing done down each even every from ' +
    'good have having here into just last like made make makes making many more most much must need needs next once only other over real same ' +
    'shown shows show some still such take takes taking than that their them then there these they this those through very well were what when ' +
    'where which while will with within would your year term').split(' ').forEach(function (w) { PLAIN[w] = 1; });
  // Rough word family: steady, steadier and steadily all become "steadi"; engage and engagement become "engag".
  function family(w) {
    return w.replace(/(ements?|ments?|ings?|ed|ly|ers?|es|e|s)$/, '').replace(/y$/, 'i').slice(0, 7);
  }
  var seenText = {}, seenCount = 0;
  function analyse(t) {
    var key = '$' + t;
    if (seenText[key]) return seenText[key];
    if (seenCount++ > 4000) { seenText = {}; seenCount = 0; }
    var words = t.toLowerCase().match(/[a-z']+/g) || [], fams = [], runs = [];
    words.forEach(function (w, i) {
      if (w.length > 3 && !PLAIN[w]) fams.push(family(w));
      if (i > 1) runs.push(words[i - 2] + ' ' + words[i - 1] + ' ' + w);
    });
    return (seenText[key] = { fams: fams, runs: runs, starts: t.split(/[.!?]\s+/).filter(Boolean).map(function (x) { return x.split(' ')[0]; }) });
  }
  // Word families used more than once in a set of sentences. The student's name does not count.
  function repeats(texts, name) {
    var n = {}, skip = family(String(name || '').toLowerCase());
    texts.forEach(function (t) { analyse(t).fams.forEach(function (f) { if (f !== skip) n[f] = (n[f] || 0) + 1; }); });
    return Object.keys(n).filter(function (f) { return n[f] > 1; });
  }
  // How repetitive a paragraph is: repeated words, repeated phrases, and neighbouring sentences that start the same way.
  function roughness(texts, ctx) {
    var score = repeats(texts, ctx.name).length * 3, runs = {}, prev = null, len = 0;
    texts.forEach(function (t) {
      var a = analyse(t); len += t.length + 1;
      a.runs.forEach(function (r) { if (runs[r]) score += 2; runs[r] = 1; });
      a.starts.forEach(function (w) { if (w === prev) score += 3; prev = w; });
    });
    return score + (ctx.max && len - 1 > ctx.max ? 20 + (len - 1 - ctx.max) / 10 : 0);
  }

  // ── Putting a comment together ────────────────────────────────────────────
  // Used when a bank's next-steps sentence has the usual lead and no other versions of its own.
  var STEP_LEADS = ['The next focus for [NAME] is', 'From here, [NAME] can build on this by'];
  function gerunds(opts) { return opts.every(function (o) { return /^[a-z]+ing\b/i.test(String(o.text).trim()); }); }
  function leadsOf(cat, opts) {
    if (cat.leads && cat.leads.length) return [cat.lead].concat(cat.leads);
    return cat.lead === '[NAME] would benefit from' && gerunds(opts) ? [cat.lead].concat(STEP_LEADS) : [cat.lead];
  }

  // Every way to word one category on its own, usual wording first.
  function versions(cat, ids, ctx) {
    var opts = optionsFor(cat, ids), main = categoryText(cat, ids, ctx);
    if (!main) return [];
    var T = function (s) { return applyTokens(s, ctx.name, ctx.p, ctx.sk); };
    if (opts.length > 1 && cat.combos && cat.combos[comboKey(opts.map(function (o) { return o.id; }))]) return [main];
    if (cat.mode === 'list') {
      var body = joinList(opts.map(function (o) { return T(o.text); })) + T(cat.tail || '') + '.';
      return leadsOf(cat, opts).map(function (l) { return (l ? T(l) + ' ' : '') + body; });
    }
    if (cat.mode === 'first' || opts.length === 1) return [main].concat((opts[0].alts || []).map(T));
    var out = [main];
    opts.forEach(function (o, i) {
      (o.alts || []).forEach(function (alt) { out.push(opts.map(function (x, j) { return T(i === j ? alt : x.text); }).join(' ')); });
    });
    return out;
  }

  // Ways to say a list category's choices (for example qualities) inside another category's sentence (the opening).
  // Each way is { text, rest }: the joined sentence, and the choices still to be said in their own sentence.
  function blends(into, intoIds, from, fromIds, ctx) {
    var a = optionsFor(into, intoIds), q = optionsFor(from, fromIds), out = [];
    if (!a.length || !q.length) return out;
    var T = function (s) { return applyTokens(s, ctx.name, ctx.p, ctx.sk); };
    var rest = function (used) { return q.filter(function (o) { return used.indexOf(o) < 0; }).map(function (o) { return o.id; }); };
    var combo = a.length > 1 && into.combos && into.combos[comboKey(a.map(function (o) { return o.id; }))];
    // Sentences written by hand for this approach and this quality (old banks have these)
    if (!combo && a[0].blends) {
      q.forEach(function (o) { if (!out.length && a[0].blends[o.id]) out.push({ text: T(a[0].blends[o.id]), rest: rest([o]) }); });
      if (out.length) return out;
    }
    var base = combo ? String(combo).trim().replace(/[.!]$/, '') : a[0].short;
    if (!base || !from.blend_join) return out;
    var join = function (used) {
      out.push({ text: T(base) + (/\band\b|,/.test(base) ? ', ' : ' ') + T(/^(In class, )?\[THEY(_CAP)?\]/.test(base) && ctx.p.sub === 'they' ? from.blend_join.replace(/\b(has|is|was)\b/, function (v) { return PLURAL[v]; }) : from.blend_join) + ' ' + joinList(used.map(function (o) { return T(o.text); })) + '.', rest: rest(used) });
    };
    if (q.length === 2) join(q);
    if (q.length > 2) join(q.slice(0, 2));
    q.forEach(function (o) { join([o]); });
    return out;
  }
  function blendsAt(bank, picks, ctx) {
    for (var i = 0; i < bank.categories.length; i++) {
      var from = bank.categories[i];
      if (!from.blend_into || from.mode !== 'list') continue;
      var into = bank.categories.filter(function (c) { return c.id === from.blend_into; })[0];
      if (!into) continue;
      var ways = blends(into, picks[into.id] || [], from, picks[from.id] || [], ctx);
      if (ways.length) return { from: from, into: into, ways: ways };
    }
    return null;
  }

  // One slot per category that has something to say, each with its possible versions.
  function slotsFor(bank, picks, ctx) {
    var slots = bank.categories.map(function (cat) {
      var ids = picks[cat.id] || [];
      return { catId: cat.id, label: cat.label, ids: ids, versions: versions(cat, ids, ctx) };
    });
    // Combined wording for two categories at once (for example understanding and effort)
    livePairs(bank).forEach(function (pr) {
      var a = slots.filter(function (x) { return x.catId === pr.cats[0]; })[0];
      var b = slots.filter(function (x) { return x.catId === pr.cats[1]; })[0];
      if (!a || !b || a.ids.length !== 1 || b.ids.length !== 1) return;
      var key = a.ids[0] + '+' + b.ids[0], txt = pr.texts && pr.texts[key];
      if (!txt) return;
      a.versions = [txt].concat((pr.alts && pr.alts[key]) || []).map(function (t) { return applyTokens(t, ctx.name, ctx.p, ctx.sk); });
      b.versions = [];
    });
    return slots;
  }

  // Pick one version per slot so the whole paragraph repeats as little as possible. The usual wording wins ties,
  // and nothing is random, so the same ticks always give the same comment.
  function smoothest(slots, ctx) {
    var live = slots.filter(function (s) { return s.versions.length; });
    var beam = [{ texts: [], cost: 0, score: 0 }];
    live.forEach(function (s) {
      var grown = [];
      beam.forEach(function (b) {
        s.versions.forEach(function (v, i) {
          var texts = b.texts.concat(v), cost = b.cost + (i ? 0.5 + i / 100 : 0);
          grown.push({ texts: texts, cost: cost, score: cost + roughness(texts, ctx) });
        });
      });
      grown.sort(function (x, y) { return x.score - y.score; });
      beam = grown.slice(0, 16);
    });
    return { score: beam[0].score, parts: live.map(function (s, i) { return { catId: s.catId, label: s.label, ids: s.ids, text: beam[0].texts[i] }; }) };
  }

  function assemble(bank, picks, ctx) {
    bank = fixOpenings(bank, picks, ctx);
    var slots = slotsFor(bank, picks, ctx), bl = blendsAt(bank, picks, ctx);
    if (!bl) return smoothest(slots, ctx).parts;
    var best = null;
    bl.ways.forEach(function (w, i) {
      var r = smoothest(slots.map(function (s) {
        if (s.catId === bl.into.id) return { catId: s.catId, label: s.label, ids: s.ids, versions: [w.text] };
        if (s.catId === bl.from.id) return { catId: s.catId, label: s.label, ids: w.rest, versions: versions(bl.from, w.rest, ctx) };
        return s;
      }), ctx);
      r.score += i * 0.6;
      if (!best || r.score < best.score) best = r;
    });
    return best.parts;
  }

  function joinParts(parts) { return parts.map(function (x) { return x.text; }).join(' '); }

  function clonePicks(picks) {
    var o = {};
    Object.keys(picks || {}).forEach(function (k) { o[k] = (picks[k] || []).slice(); });
    return o;
  }

  // generate(student, bank, {trim, lead}) -> {comment, parts, dropped, max}
  // lead: 'class' or 'academic' says which group opens the comment; left out, the bank's own order decides.
  function generate(student, bank, opts) {
    opts = opts || {};
    bank = arrange(bank, opts.lead);
    var p = PRON[student.gender] || PRON.N;
    var max = (bank.meta && bank.meta.max_chars) || 500;
    var ctx = { name: student.first, p: p, sk: bank.meta && bank.meta.skills_phrase, max: max };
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
      // Phase B: remove whole categories, highest drop number first. A quality said inside the opening goes last.
      guard = 200;
      while (comment.length > max && guard-- > 0) {
        var bl = blendsAt(bank, picks, ctx), kept = bl ? bl.from.id : null;
        var gone = bank.categories.filter(function (c) {
          return c.drop !== null && (picks[c.id] || []).length;
        }).sort(function (a, b) { return (a.id === kept) - (b.id === kept) || b.drop - a.drop; })[0];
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

  // Words that two choices share and that no other version of the wording avoids, so ticking both repeats the word.
  // Returns [{ word, choices: ['Effort: Consistent', ...] }], most widespread first.
  function repeatReport(bank) {
    bank = activeBank(bank);
    var ctx = { name: 'Charlie', p: PRON.N, sk: '' }, items = [], found = {};
    var add = function (cats, label, texts) { if (texts.length) items.push({ cats: cats, label: label, texts: texts }); };
    var paired = {};
    livePairs(bank).forEach(function (pr) {
      Object.keys(pr.texts).forEach(function (k) {
        if (!pr.texts[k]) return;
        var names = k.split('+').map(function (id, i) {
          var c = bank.categories.filter(function (x) { return x.id === pr.cats[i]; })[0];
          var o = c && c.options.filter(function (x) { return x.id === id; })[0];
          return o ? o.label : id;
        });
        pr.cats.forEach(function (id) { paired[id] = 1; });
        add(pr.cats, names.join(' + '), [pr.texts[k]].concat((pr.alts && pr.alts[k]) || []));
      });
    });
    bank.categories.forEach(function (c) {
      if (paired[c.id]) return;
      Object.keys(c.combos || {}).forEach(function (k) { if (c.combos[k]) add([c.id], c.label + ': ' + k.split('+').join(' and '), [c.combos[k]]); });
      c.options.forEach(function (o) { if (o.text) add([c.id], c.label + ': ' + o.label, [o.text].concat(o.alts || [])); });
    });
    var many = {}; bank.categories.forEach(function (c) { many[c.id] = c.select === 'many' && c.mode !== 'first'; });
    var clean = items.map(function (it) { return it.texts.map(function (t) { return applyTokens(t.replace(/\[SUBJECT_SKILLS\]/g, ''), ctx.name, ctx.p, ''); }); });
    var note = function (words, labels) {
      words.forEach(function (w) { found[w] = found[w] || []; labels.forEach(function (l) { if (found[w].indexOf(l) < 0) found[w].push(l); }); });
    };
    var common = function (ta, tb) { // words repeated in every pairing of versions
      var out = null;
      ta.forEach(function (a) { (tb || [null]).forEach(function (b) {
        var r = repeats(b === null ? [a] : [a, b], ctx.name);
        out = out ? out.filter(function (w) { return r.indexOf(w) >= 0; }) : r;
      }); });
      return out || [];
    };
    items.forEach(function (a, i) {
      note(common(clean[i], null), [a.label]);
      for (var j = i + 1; j < items.length; j++) {
        var same = a.cats[0] === items[j].cats[0];
        if (same && !many[a.cats[0]]) continue;
        note(common(clean[i], clean[j]), [a.label, items[j].label]);
      }
    });
    return Object.keys(found).map(function (f) {
      var word = f;
      clean.some(function (ts) { return ts.some(function (t) { return (t.toLowerCase().match(/[a-z']+/g) || []).some(function (w) { if (w.length > 3 && family(w) === f) { word = w; return true; } return false; }); }); });
      return { word: word, choices: found[f] };
    }).sort(function (a, b) { return b.choices.length - a.choices.length; });
  }

  // Longest wording in each part of a comment when one choice is ticked per category (sample name of 7 letters),
  // counting combined wording for two categories, and a quality joined into the opening, as the one sentence they become.
  function partLengths(bank) {
    bank = activeBank(bank);
    var ctx = { name: 'Charlie', p: PRON.N, sk: bank.meta && bank.meta.skills_phrase };
    var cats = bank.categories.filter(function (c) { return c.options.length; }), used = {}, parts = [];
    var most = function (list) { return list.reduce(function (m, n) { return Math.max(m, n); }, 0); };
    var one = function (c, o) { return categoryText(c, [o.id], ctx).length; };
    livePairs(bank).forEach(function (pr) {
      var a = cats.filter(function (c) { return c.id === pr.cats[0]; })[0], b = cats.filter(function (c) { return c.id === pr.cats[1]; })[0];
      if (!a || !b || used[a.id] || used[b.id]) return;
      used[a.id] = used[b.id] = 1;
      parts.push(most([].concat.apply([], a.options.map(function (x) {
        return b.options.map(function (y) {
          var t = pr.texts[x.id + '+' + y.id];
          return t ? applyTokens(t, ctx.name, ctx.p, ctx.sk).length : one(a, x) + one(b, y) + 1;
        });
      }))));
    });
    cats.forEach(function (c) {
      var into = c.blend_into && c.mode === 'list' && cats.filter(function (x) { return x.id === c.blend_into; })[0];
      if (!into || used[c.id] || used[into.id]) return;
      used[c.id] = used[into.id] = 1;
      parts.push(most([].concat.apply([], into.options.map(function (x) {
        return c.options.map(function (y) {
          var w = blends(into, [x.id], c, [y.id], ctx)[0];
          return w ? w.text.length : one(into, x) + one(c, y) + 1;
        });
      }))));
    });
    cats.forEach(function (c) { if (!used[c.id]) parts.push(most(c.options.map(function (o) { return one(c, o); }))); });
    return parts.filter(Boolean);
  }
  // Extra length from ticking up to n choices in a category instead of one
  function extraFor(c, n) {
    var ctx = { name: 'Charlie', p: PRON.N, sk: '' };
    if (c.select !== 'many' || c.mode === 'first' || c.options.length < 2) return 0;
    var ids = c.options.map(function (o) { return { id: o.id, len: categoryText(c, [o.id], ctx).length }; })
      .sort(function (a, b) { return b.len - a.len; }).slice(0, n).map(function (x) { return x.id; });
    return categoryText(c, ids, ctx).length - categoryText(c, ids.slice(0, 1), ctx).length;
  }
  function sum(list) { return list.reduce(function (a, n) { return a + n; }, 0); }

  // Longest comment this bank could produce in its usual wording, roughly
  function longestPossible(bank) {
    bank = activeBank(bank);
    var parts = partLengths(bank);
    return sum(parts) + Math.max(0, parts.length - 1) + sum(bank.categories.map(function (c) { return extraFor(c, Math.min(c.max || 3, c.options.length)); }));
  }

  // Longest "typical" comment: one choice in every category, and two in the one category where a
  // second choice adds the most. This is the length the AI prompt asks a bank to stay under.
  function typicalLength(bank) {
    bank = activeBank(bank);
    var parts = partLengths(bank);
    return sum(parts) + Math.max(0, parts.length - 1) + bank.categories.reduce(function (m, c) { return Math.max(m, extraFor(c, 2)); }, 0);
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
    disp.forEach(function (o) { o.text = (old.opening && old.opening[o.id] && old.opening[o.id].default) || '';
      // The old tool's openings for each quality ("quiet and analytical") carry over as hand-written blends
      Object.keys(V2_LABELS.qualities).forEach(function (q) {
        var t = old.opening && old.opening[o.id] && old.opening[o.id][q];
        if (t) { o.blends = o.blends || {}; o.blends[q] = t; }
      });
    });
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
    cats.push({ id: 'qualities', label: 'Standout qualities', select: 'many', max: 3, mode: 'list', lead: '[THEIR_CAP] work shows', blend_into: 'disposition', drop: 4, options: q });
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
    generate: generate, groupOf: groupOf, naturalLead: naturalLead, livePairs: livePairs, activeBank: activeBank, repeats: repeats, repeatReport: repeatReport, longestPossible: longestPossible, typicalLength: typicalLength, categoryText: categoryText,
    parseStudents: parseStudents, studentId: studentId, normGender: normGender,
    isV2: isV2, convertV2: convertV2, slug: slug, comboKey: comboKey
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.RCG;
})(typeof window !== 'undefined' ? window : globalThis);
