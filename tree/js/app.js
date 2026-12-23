/* Views. Read-only for now. MODE is the hook for the later edit mode:
   views render through helpers that can add edit controls when MODE === 'edit'. */
const MODE = 'view';
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const S = Store;
const pHref = p => '#/person/' + S.idKey(p.id);
const ref = p => 'REF. ' + S.idKey(p.id);

function mini(p, extra) {
  if (p && p.private) return `<a class="minicard unk" href="${pHref(p)}"><div class="k">${esc(extra || 'Person')}</div><div class="nm">Private</div></a>`;
  if (!p) return '<div class="minicard unk"><div class="nm">Unknown</div><div class="k">not recorded</div></div>';
  const b = S.ev(p, 'BIRT');
  return `<a class="minicard" href="${pHref(p)}"><div class="k">${esc(extra || '')}${extra ? ' · ' : ''}<span class="mono">${esc(S.idKey(p.id))}</span></div>
    <div class="nm">${esc(S.name(p))}</div><div class="dates">${esc(S.span(p))}${b && b.place ? ' · ' + esc(b.place.split(',')[0]) : ''}</div></a>`;
}
const sortByBirth = a => a.slice().sort((x, y) => (x.birth_year || 9999) - (y.birth_year || 9999));
function evRows(list) {
  return list.slice().sort((a, b) => (a.year || 9999) - (b.year || 9999)).map(e =>
    `<tr><td class="k">${esc(S.EV[e.type] || e.type)}</td><td class="d">${esc(e.date)}</td><td>${esc(e.place)}${e.desc ? (e.place ? ' — ' : '') + esc(e.desc.split('\n')[0]) : ''}</td></tr>`).join('');
}

/* ---------- views ---------- */
function home() {
  const ppl = S.all(), sn = S.surnames();
  const top = Object.entries(sn).filter(([k]) => !k.startsWith('(')).sort((a, b) => b[1].length - a[1].length).slice(0, 12);
  const yrs = ppl.map(p => p.birth_year).filter(Boolean);
  const root = S.person('@I1@');
  const side = q => { if (!q) return []; const g = [S.parents(q).father, S.parents(q).mother].filter(x => x && !x.private); return g.length ? g : (q.private ? [] : [q]); };
  const par = root ? S.parents(root) : {};
  const lines = [['Father\u2019s parents', side(par.father)], ['Mother\u2019s parents', side(par.mother)]].filter(l => l[1].length);
  const pl = Object.keys(S.places()).length;
  return `<div class="hero">
    <div class="card slate"><div class="head"><span class="k">Sheet 1</span><span class="k">Index</span></div><div class="body">
      <h2 style="font-size:2rem;margin:4px 0 8px">The Graham, Dawes, Clark<br>and related families</h2>
      <p>A working record of ${ppl.length} people across ${yrs.length ? Math.round((Math.max(...yrs) - Math.min(...yrs)) / 25) : 0} or so generations, from ${Math.min(...yrs)} to the present, mostly in England, Scotland and New Zealand.</p>
      <p>Begin with the four grandparents, or search by name or place above.</p>
      ${lines.map(([lab, ps]) => `<p><span class="k">${lab}</span><br>${ps.map(q => `<a href="${pHref(q)}">${esc(S.name(q))}</a> <span class="dates">${esc(S.span(q))}</span>`).join(' &amp; ')}</p>`).join('')}
      ${root ? `<p><a href="#/chart/${S.idKey(root.id)}">Both lines on one chart \u2192</a></p>` : ''}</div></div>
    <div><div class="section" style="margin-top:0"><h2>Survey summary</h2>
      <div class="stat"><span>People</span><span>${ppl.length}</span></div>
      <div class="stat"><span>Families</span><span>${document.body.dataset.fams}</span></div>
      <div class="stat"><span>Places named</span><span>${pl}</span></div>
      <div class="stat"><span>Earliest birth recorded</span><span>${Math.min(...yrs)}</span></div>
      <p style="margin-top:8px"><a href="#/records">Records: oldest, furthest back, longest-lived and more →</a></p></div>
      <div class="section"><h2>Principal surnames</h2>
      ${top.map(([k, v]) => `<div class="stat"><a href="#/surname/${encodeURIComponent(k)}">${esc(k)}</a><span>${v.length}</span></div>`).join('')}
      <p style="margin-top:8px"><a href="#/surnames">All surnames →</a></p></div></div></div>`;
}

/* ---------- front and back ----------
   A person listed here opens on a front page that tells their story, kept as plain HTML in fronts/ID.html.
   The back, at #/person/ID/back, is the ordinary person page. Everyone else has only the ordinary page. */
const FRONTS = ['I256', 'I15', 'I62', 'I63', 'I6', 'I5'], FRONTS_V = '20261223b';
const hasFront = key => FRONTS.includes(key);
const sideTabs = (key, on) => `<nav class="sides-tabs" aria-label="Two sides of this page">${[['', 'Front', 'the story'], ['/back', 'Back', 'the full record']].map(([u, t, s]) =>
  (on === t ? `<b aria-current="page">${t}<small>${s}</small></b>` : `<a href="#/person/${esc(key)}${u}">${t}<small>${s}</small></a>`)).join('')}</nav>`;
function frontView(key) {
  return `${sideTabs(key, 'Front')}<article class="front">
    <div class="fr-ai"><b>AI generated</b> The wording is by AI and hasn't been checked by a person. The numbers lead to the sources. <a href="#/ai">What is AI and what isn't →</a></div>
    <div data-front="${esc(key)}"><p class="empty" style="padding:20px 30px">Loading…</p></div>
    <p class="fr-turn"><a href="#/person/${esc(key)}/back">Turn over: every date, document and finding →</a></p></article>`;
}
async function mountFront() {
  const box = document.querySelector('[data-front]'); if (!box) return;
  try { const r = await fetch(`fronts/${box.dataset.front}.html?v=${FRONTS_V}`); if (!r.ok) throw r.status; box.innerHTML = await r.text(); }
  catch (_) { box.innerHTML = '<p class="empty" style="padding:20px 30px">Could not load the story. The back of the page has the full record.</p>'; }
}
// Footnote links point at places on this page, so keep them away from the router, which owns the address after the #.
document.addEventListener('click', e => {
  const l = e.target.closest && e.target.closest('.front a[href^="#n"], .front a[href^="#r"]'); if (!l) return;
  const t = document.getElementById(l.getAttribute('href').slice(1)); if (!t) return;
  e.preventDefault(); document.querySelectorAll('.front .lit').forEach(x => x.classList.remove('lit')); t.classList.add('lit');
  t.scrollIntoView({ block: 'center' }); if (!t.matches('a')) t.tabIndex = -1; t.focus({ preventScroll: true });
});
const backNav = p => `<p class="backnav"><span class="k">On this side</span> &nbsp; ${[['parents', 'Family'], S.attachments(p.id).length && ['papers', 'Pictures and documents'], S.ai(p.id) && ['ai-research', 'AI research']].filter(Boolean)
  .map(([id, t]) => `<a href="#" data-goto="${id}">${t} ↓</a>`).join('')}</p>`;

function personView(key) {
  const p = S.person(S.keyId(key)); if (!p) return notFound();
  if (p.private) return `<div class="card slate"><div class="head"><span class="k">${esc(ref(p))}</span><span class="k">Private</span></div><div class="body"><h1 class="person-name">Private</h1><p class="empty">Details of this person are kept private.</p></div></div><div class="section"><h2>Parents</h2><div class="cols">${mini(S.parents(p).father, 'Father')}${mini(S.parents(p).mother, 'Mother')}</div></div>`;
  const b = S.ev(p, 'BIRT'), d = S.ev(p, 'DEAT'), bu = S.ev(p, 'BURI');
  const par = S.parents(p), sibs = sortByBirth(S.siblings(p)), un = S.unions(p);
  const fact = (lab, e) => e ? `<tr><td class="k">${lab}</td><td class="d">${esc(e.date)}</td><td>${esc(e.place)}</td></tr>` : '';
  // Marriages sit between Born and Died, one row each, with the partner named. Undated ones show only
  // beside a dated one, so a second marriage to a known partner is not hidden. Remove ${married} below to take them off the top.
  const wed = un.filter(u => !(u.spouse && u.spouse.private)).map(u => ({ e: S.ev(u.fam, 'MARR'), sp: u.spouse })).filter(m => m.e && (m.e.date || m.sp))
    .sort((x, y) => (x.e.year || 9999) - (y.e.year || 9999));
  const married = wed.some(m => m.e.date) ? wed.map(({ e, sp }) => `<tr><td class="k">Married</td><td class="d">${e.date ? esc(e.date) : '<span class="empty">no date</span>'}</td><td>${
    [sp ? `<a href="${pHref(sp)}">${esc(S.name(sp))}</a>` : '', esc(e.place)].filter(Boolean).join(', ')}</td></tr>`).join('') : '';
  const rest = p.events.filter(e => !['BIRT', 'DEAT', 'BURI'].includes(e.type));
  const famEvents = un.map(u => u.fam.events.map(e => ({ ...e, _with: u.spouse }))).flat();
  return `${hasFront(key) ? sideTabs(key, 'Back') : ''}<div class="card ${p.sex === 'F' ? 'rust' : p.sex === 'M' ? 'olive' : 'slate'}">
    <div class="head"><span class="k">${esc(ref(p))}</span><span class="k">${p.sex === 'F' ? 'Female' : p.sex === 'M' ? 'Male' : 'Sex not recorded'}</span></div>
    <div class="body"><h1 class="person-name">${esc(S.name(p))}</h1><div class="dates">${esc(S.span(p))}</div>
      <table class="ledger" style="margin-top:10px">${fact('Born', b)}${married}${fact('Died', d)}${fact('Buried', bu)}</table>
      ${hasFront(key) ? backNav(p) : S.ai(p.id) ? '<p class="aijump"><a href="#" data-goto="ai-research">AI research on this person ↓</a></p>' : ''}
      ${S.aiTopics(p.id).map(t => `<p class="aijump"><a href="#/ai/${esc(t.slug)}">AI research: ${esc(t.title)} →</a></p>`).join('')}</div></div>
    <div class="section" id="parents"><h2>Parents</h2><div class="cols">${mini(par.father, 'Father')}${mini(par.mother, 'Mother')}</div>
      <p style="margin-top:10px"><a href="#/chart/${esc(key)}">Family chart →</a></p></div>
    ${sibs.length ? `<div class="section"><h2>Siblings</h2><div class="cols">${sibs.map(s => mini(s)).join('')}</div></div>` : ''}
    ${un.length ? `<div class="section"><h2>${un.length > 1 ? 'Partners and children' : 'Partner and children'}</h2>${un.map(u => `
      <div style="margin-bottom:18px"><div class="cols">${mini(u.spouse, 'Partner')}</div>
      ${u.fam.events.length ? `<table class="ledger" style="margin-top:8px">${evRows(u.fam.events)}</table>` : ''}
      ${u.children.length ? `<div class="cols" style="margin-top:10px">${sortByBirth(u.children).map(c => mini(c, 'Child')).join('')}</div>` : ''}</div>`).join('')}</div>` : ''}
    ${rest.length ? `<div class="section"><h2>Other recorded events</h2><table class="ledger">${evRows(rest)}</table></div>` : ''}
    ${p.notes.length ? `<div class="section"><h2>Notes</h2>${p.notes.map(n => `<div class="note">${esc(n)}</div>`).join('')}</div>` : ''}
    ${Records.forPerson(p)}
    ${attView(p)}
    ${p.media.length ? `<div class="section"><h2>Attached documents</h2>${p.media.map(m => `<details class="att"><summary>${esc(m.file)}</summary><div class="inner">${m.note ? esc(m.note) : '<span class="empty">No transcription yet. Image display comes in a later stage.</span>'}</div></details>`).join('')}</div>` : ''}
    ${aiView(p)}`;
}

/* ---------- AI research: always last on the page, in its own marked box, never mixed with the family's records ---------- */
const srcLinks = l => l.map(s => s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>` : esc(s.label)).join('; ');
function aiView(p) {
  const r = S.ai(p.id), m = S.aiMeta(); if (!r) return '';
  const topics = [...new Set(r.findings.map(f => f.topic))];
  return `<div class="ai" id="ai-research">
    <div class="aihead"><span>AI generated</span><span>Not checked by a person</span></div>
    <div class="aibody"><h2>AI research</h2>
      <p class="aiabout">Found and written by ${esc(m.made_by)}, ${esc(m.run)}. It is kept apart from the family's own records above, and may be wrong. <a href="#/ai">What is AI and what isn't →</a></p>
      <p class="aisum">${esc(r.summary)}</p>
      ${topics.map(t => `<h3>${esc(t)}</h3><table class="ledger">${r.findings.filter(f => f.topic === t).map(f =>
        `<tr><td class="d">${esc(f.date)}</td><td>${esc(f.text)}<div class="aisrc"><span title="${esc(m.confidence[f.confidence])}">${esc(f.confidence)}</span> · ${srcLinks(f.sources)} · <span class="mono">${esc(f.id)}</span></div></td></tr>`).join('')}</table>`).join('')}
      ${r.differences.length ? `<h3>Where this differs from the family's records</h3><table class="ledger">${r.differences.map(d =>
        `<tr><td class="d">${esc(d.field)}</td><td><span class="k">Family record</span> ${esc(d.tree)}<br><span class="k">AI found</span> ${esc(d.found)}<div class="aisrc">${srcLinks(d.sources)} · <span class="mono">${esc(d.id)}</span></div></td></tr>`).join('')}</table>` : ''}
      ${(r.documents || []).length ? `<h3>Documents found</h3>${r.documents.map(d => `<div class="aidoc"><p>${esc(d.title)} <span class="aisrc">· ${srcLinks([d.source])}${d.note ? ` · ${esc(d.note)}` : ''}</span></p>
        ${d.pages.length ? `<div class="gallery">${d.pages.map(g => `<figure><a href="aidocs/${esc(g.file)}" target="_blank"><img loading="lazy" src="aidocs/${esc(g.file)}" alt="${esc(d.title)}: ${esc(g.caption)}"></a><figcaption>${esc(g.caption)}</figcaption></figure>`).join('')}</div>` : ''}</div>`).join('')}
      <p class="aisrc">Copies are from Archives New Zealand, and the English probate index (Open Government Licence). The links go to the full files. The pages are originals, but the AI chose and described them.</p>` : ''}
      ${r.still_to_find.length ? `<h3>Notes and still to find</h3><ul>${r.still_to_find.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}</div></div>`;
}
/* A subject page, such as land, that covers several people. Same dashed box as the person pages. */
function aiTopic(slug) {
  const t = S.aiTopics().find(x => x.slug === slug), m = S.aiMeta(); if (!t) return notFound();
  const sure = c => c ? `<span title="${esc(m.confidence[c])}">${esc(c)}</span>` : 'background';
  return `<div class="ai" style="margin-top:0">
    <div class="aihead"><span>AI generated</span><span>Not checked by a person</span></div>
    <div class="aibody"><h2>${esc(t.title)}</h2>
      <p class="aiabout">Found and written by ${esc(m.made_by)}, ${esc(m.run)}. It is kept apart from the family's own records, and may be wrong. <a href="#/ai">What is AI and what isn't →</a></p>
      <p class="aisum">${esc(t.summary)}</p>
      <h3>The holdings</h3><table class="ledger">${t.holdings.map(h => `<tr><td class="d">${esc(h.when)}</td><td><b>${esc(h.land)}</b><br>${esc(h.family)}<br><span class="k">From</span> ${esc(h.whom)}<div class="aisrc">${sure(h.sure)}</div></td></tr>`).join('')}</table>
      ${t.sections.map(s => `<h3>${esc(s.heading)}</h3>${s.intro ? `<p>${esc(s.intro)}</p>` : ''}<table class="ledger">${s.findings.map(f =>
        `<tr><td class="d">${esc(f.date)}</td><td>${esc(f.text)}<div class="aisrc">${sure(f.confidence)} · ${srcLinks(f.sources)} · <span class="mono">${esc(f.id)}</span></div></td></tr>`).join('')}</table>`).join('')}
      <h3>Still to find</h3><ul>${t.still_to_find.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>
    <div class="section"><h2>People</h2><div class="cols">${t.people.map(S.person).filter(p => p && !p.private).map(p => mini(p)).join('')}</div></div>`;
}
function aiPage() {
  const m = S.aiMeta(); if (!m) return notFound();
  return `<div class="section" style="margin-top:0"><h2>What is AI and what isn't</h2>
      <table class="ledger">
      <tr><td class="k">Family's own</td><td>Names, dates, events, relationships and notes in the tree. The photographs, scans and documents.</td></tr>
      <tr><td class="k">AI</td><td>Anything in a dashed box headed "AI generated". The stories on the front of a person's page. Transcripts marked "AI transcript". The red notes marked "AI note", and the matching of pictures and documents to people.</td></tr>
      <tr><td class="k">Machine</td><td>Transcripts marked "Machine transcript" were made by text-recognition software. Handwriting often comes out garbled, so trust the picture.</td></tr>
      <tr><td class="k">Mixed</td><td>Place names were tidied and put on the map with AI help, from the places in the family's records.</td></tr></table></div>
    <div class="section"><h2>How sure is it?</h2><table class="ledger">${Object.entries(m.confidence).map(([k, v]) => `<tr><td class="k">${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table>
      <p>Where AI research disagrees with the family's records, the records are left alone and the difference is listed.</p></div>
    ${S.aiTopics().length ? `<div class="section"><h2>Subjects with AI research</h2>${S.aiTopics().map(t => `<p><a href="#/ai/${esc(t.slug)}">${esc(t.title)} →</a></p>`).join('')}</div>` : ''}
    <div class="section"><h2>People with AI research</h2>${S.aiGenerations().map(([n, list]) =>
      `<h3 class="region" style="margin-top:28px">${n === null ? 'Other relatives' : `Generation ${n}`}</h3><div class="cols">${list.map(p => mini(p)).join('')}</div>`).join('')}</div>`;
}

const ROLE = { subject: '', sender: 'Written by', recipient: 'Sent to', mentioned: 'Mentioned', place: 'Place' };
function attView(p) {
  const L = S.attachments(p.id); if (!L.length) return '';
  const pics = L.filter(a => a.kind === 'pic'), docs = L.filter(a => a.kind === 'text');
  const cap = a => `${ROLE[a.role] || ''}${a.conf === 'low' ? ' (uncertain)' : ''}`.trim();
  const flag = a => a.note ? `<div class="attnote">AI note: ${esc(a.note)}</div>` : '';
  const by = a => ({ ai: 'AI transcript', ocr: 'Machine transcript' })[S.transcriptBy(a.file)] || '';
  return `<div class="section" id="papers"><h2>Pictures and documents</h2>
    ${pics.length ? `<div class="gallery">${pics.map(a => `<figure><a href="${S.mediaUrl(a)}" target="_blank"><img loading="lazy" src="${S.mediaUrl(a)}" alt="${esc(a.title)}"></a><figcaption>${esc(a.title)}${cap(a) ? ` <span class="k">${esc(cap(a))}</span>` : ''}${flag(a)}</figcaption></figure>`).join('')}</div>` : ''}
    ${docs.map(a => `<details class="att" data-src="${S.mediaUrl(a)}"><summary>${esc(a.title)}${cap(a) ? ` <span class="k">${esc(cap(a))}</span>` : ''}${by(a) ? ` <span class="by">${by(a)}</span>` : ''}</summary><div class="inner">${flag(a)}<span class="empty">Loading…</span></div></details>`).join('')}</div>`;
}
document.addEventListener('toggle', async e => {
  const d = e.target; if (!d.matches || !d.matches('details.att[data-src]') || !d.open || d.dataset.done) return;
  d.dataset.done = 1; const box = d.querySelector('.inner'), nt = box.querySelector('.attnote');
  try { const t = await (await fetch(d.dataset.src)).text(); box.innerHTML = (nt ? nt.outerHTML : '') + '<pre class="ocr">' + esc(t) + '</pre>'; }
  catch (_) { box.innerHTML += 'Could not load.'; }
}, true);

const trunc = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;

function surnamesView() {
  const m = S.surnames(), keys = Object.keys(m).sort((a, b) => a.localeCompare(b));
  const letters = [...new Set(keys.map(k => k[0].toUpperCase()))];
  return `<div class="section" style="margin-top:0"><h2>Surnames</h2><div class="letters">${letters.map(l => `<a href="#" data-jump="${l}">${l}</a>`).join('')}</div>
    <div class="list-split">${keys.map(k => `<div id="s-${esc(k[0].toUpperCase())}-${esc(k)}"><a href="#/surname/${encodeURIComponent(k)}">${esc(k)}</a><span>${m[k].length}</span></div>`).join('')}</div></div>`;
}
function surnameView(s) {
  const list = sortByBirth(S.surnames()[s] || []);
  return `<div class="section" style="margin-top:0"><h2>${esc(s)} — ${list.length} ${list.length === 1 ? 'person' : 'people'}</h2><div class="cols wide">${list.map(p => mini(p)).join('')}</div></div>`;
}
/* place hierarchy: country, then region (the level under the country), then the place */
function placeGroup(pl) {
  const ch = S.placeChain(pl);
  if (!ch.length) return { country: pl.split(',').pop().trim() || '(none)', region: '' };
  const country = ch[0][1].name, own = ch[ch.length - 1][1];
  const region = ch.length >= 3 ? ch[1][0] : ch.length === 2 && own.precision !== 'place' ? ch[1][0] : '';
  return { country, region };
}
const venues = evs => [...new Set(evs.map(e => e.place_detail).filter(Boolean))];
function placesView() {
  const m = S.places(), by = {};
  for (const [pl, v] of Object.entries(m)) {
    const g = placeGroup(pl), c = (by[g.country] = by[g.country] || {});
    (c[g.region] = c[g.region] || []).push([pl, v.people.size, venues([...v.people.values()].flat())]);
  }
  const nPl = c => Object.values(c).reduce((s, a) => s + a.length, 0);
  const row = ([pl, n, vs]) => `<div><span><a href="#/place/${encodeURIComponent(pl)}">${esc(pl.split(', ')[0])}</a>${pl === placeGroup(pl).region ? ' <span class="venue">(region only)</span>' : ''}${vs.length ? ` <span class="venue">${esc(vs.join('; '))}</span>` : ''}</span><span>${n}</span></div>`;
  return `<div class="section" style="margin-top:0"><h2>Places</h2><p class="k">Grouped by country, then region. Numbers are people with an event there. <a href="#/map">See them on the map →</a></p>` +
    Object.entries(by).sort((a, b) => nPl(b[1]) - nPl(a[1])).map(([c, regs]) =>
    `<details open class="att"><summary>${esc(c)} <span class="k">· ${nPl(regs)} places</span></summary><div class="inner">${Object.entries(regs)
      .sort((a, b) => (a[0] ? 1 : 0) - (b[0] ? 1 : 0) || a[0].localeCompare(b[0])).map(([r, arr]) =>
      `${r ? `<h3 class="region"><a href="#/place/${encodeURIComponent(r)}">${esc(r.split(', ')[0])}</a></h3>` : ''}<div class="list-split">${arr.sort((a, b) => a[0].localeCompare(b[0])).map(row).join('')}</div>`).join('')}</div></details>`).join('') + '</div>';
}
function placeView(pl) {
  const m = S.places(), v = m[pl], info = S.placeInfo(pl);
  const within = Object.keys(m).filter(k => k !== pl && k.endsWith(', ' + pl)).sort();
  if (!v && !within.length) return notFound();
  const crumbs = S.placeChain(pl).slice(0, -1).map(([n, i]) => `<a href="#/place/${encodeURIComponent(n)}">${esc(i.name)}</a>`).reverse().join(', ');
  const rows = v ? [...v.people.entries()].map(([id, evs]) => [S.person(id), evs]).sort((a, b) => (a[0].birth_year || 9999) - (b[0].birth_year || 9999)) : [];
  const note = !info ? '' : info.lat == null || info.precision === 'country' ? 'Not on the map' : info.uncertain ? 'Position on the map is uncertain and needs review' : info.approx ? 'Approximate position on the map' : info.precision === 'region' ? 'Mapped as a region' : '';
  return `<div class="section" style="margin-top:0"><h2>${esc(info ? info.name : pl)}${crumbs ? ` <span class="crumbs">· ${crumbs}</span>` : ''}</h2>
    <p class="k">${TreeMap.has(pl) ? `<a href="#/map/${encodeURIComponent(pl)}">Show on the map →</a> ` : ''}${note ? esc(note) + ' · ' : ''}<a href="#/places">All places</a></p>
    ${rows.length ? `<table class="ledger">${rows.map(([p, evs]) =>
    `<tr><td class="k">${evs.map(e => S.EV[e.type] || e.type).join(', ')}</td><td class="d">${esc(evs.map(e => e.date).filter(Boolean).join('; '))}</td><td><a href="${pHref(p)}">${esc(S.name(p))}</a> <span class="dates">${esc(S.span(p))}</span>${venues(evs).length ? `<div class="venue">${esc(venues(evs).join('; '))}</div>` : ''}</td></tr>`).join('')}</table>` : ''}
    ${within.length ? `<div class="section"><h2>Places within</h2><div class="list-split">${within.map(k => `<div><a href="#/place/${encodeURIComponent(k)}">${esc(k.slice(0, -pl.length - 2))}</a><span>${m[k].people.size}</span></div>`).join('')}</div></div>` : ''}</div>`;
}
function searchView(q) {
  const r = S.search(q);
  return `<div class="section" style="margin-top:0"><h2>${r.length} result${r.length === 1 ? '' : 's'} for “${esc(q)}”</h2><div class="cols wide">${r.slice(0, 120).map(p => mini(p)).join('') || '<p class="empty">Nothing matches. Try fewer words, or just a surname.</p>'}</div></div>`;
}
const notFound = () => '<p class="empty">That page is not on this sheet.</p>';

/* ---------- router ---------- */
function route() {
  const h = decodeURIComponent((location.hash || '#/').slice(2)), [a, b, c] = h.split('/');
  let html;
  if (!a) html = home();
  else if (a === 'person') html = hasFront(b) && c !== 'back' ? frontView(b) : personView(b);
  else if (a === 'chart') html = TreeChart.view(b || 'I1');
  else if (a === 'surnames') html = surnamesView();
  else if (a === 'surname') html = surnameView(b);
  else if (a === 'places') html = placesView();
  else if (a === 'place') html = placeView(h.slice(6));
  else if (a === 'search') html = searchView(h.slice(7));
  else if (a === 'map') html = TreeMap.view();
  else if (a === 'records') html = Records.view();
  else if (a === 'ai') html = b ? aiTopic(b) : aiPage();
  else if (a === 'given') html = Records.givenView(b);
  else html = notFound();
  TreeMap.unmount(); TreeChart.unmount();
  $('#view').innerHTML = html;
  document.body.classList.toggle('wide', a === 'map');
  if (a === 'map') TreeMap.mount(h.slice(4) || null);
  if (a === 'chart') TreeChart.mount();
  mountFront();
  document.querySelectorAll('nav.legend a').forEach(l => l.classList.toggle('on', l.getAttribute('href') === '#/' + (a || '')));
  const pn = a === 'person' && S.person(S.keyId(b));
  document.title = pn ? S.name(pn) + ' · Family tree' : 'Family tree';
  window.scrollTo(0, 0);
  const rec = a === 'records' && b && document.getElementById('rec-' + b); if (rec) rec.scrollIntoView({ block: 'start' });
  document.querySelectorAll('[data-goto]').forEach(l => l.onclick = e => { e.preventDefault(); const t = document.getElementById(l.dataset.goto); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  document.querySelectorAll('[data-jump]').forEach(l => l.onclick = e => { e.preventDefault(); const t = document.querySelector(`[id^="s-${l.dataset.jump}-"]`); t && t.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
}
async function boot() {
  try {
    const local = ['localhost', '127.0.0.1'].includes(location.hostname);
    let D; try { if (!local) throw 0; D = await S.load('data/tree.full.json'); } catch (_) { D = await S.load('data/tree.json'); }
    document.body.dataset.fams = Object.keys(D.families).length;
    $('#gen').textContent = 'Compiled ' + D.meta.generated.slice(0, 10) + ' from ' + D.meta.source;
    $('#mode').textContent = D.meta.variant === 'full' ? 'Local full copy, includes private people' : 'Read-only view, private details withheld';
    $('#q').form.onsubmit = e => { e.preventDefault(); const q = $('#q').value.trim(); if (q) location.hash = '#/search/' + encodeURIComponent(q); };
    window.addEventListener('hashchange', route); route();
  } catch (e) { $('#view').innerHTML = '<p class="empty">Could not load the tree data. If you opened this file directly, serve the folder instead (see README).</p>'; console.error(e); }
}
boot();
