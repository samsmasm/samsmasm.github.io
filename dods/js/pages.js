// Lay the diary out once and cut it into its original pages at the page markers.
// Returns { order: [5, 6, ...], pages: { 5: DocumentFragment, ... }, lead: DocumentFragment (title page lines) }.
// Characters are never changed: this only arranges the html made by tools/parse_diary.py.
export function buildPages(D) {
  const flow = document.createElement('div');
  for (const b of D.blocks) {
    if (b.type === 'page') {
      const m = b.text.match(/(\d+)/);
      const pb = document.createElement('span'); pb.className = 'pb'; pb.dataset.page = m[1];
      flow.appendChild(pb);
      // a note attached to the page number itself ("[P. 5][1]") stays at the top of the page
      if (b.html.includes('class="fn"')) {
        const t = document.createElement('div'); t.innerHTML = b.html;
        const p = document.createElement('p'); p.className = 'pgnote'; p.append(...t.querySelectorAll('sup.fn'));
        flow.appendChild(p);
      }
      continue;
    }
    const p = document.createElement('p');
    p.className = b.type; p.dataset.block = b.i;
    if (b.entry) p.dataset.entry = b.entry;
    if (b.type === 'heading') p.classList.add('heading-sam');
    if (b.type === 'rule') p.innerHTML = '<span class="dods-line" role="img" aria-label="A short line drawn by Dods"></span>';
    else p.innerHTML = b.html;
    flow.appendChild(p);
  }
  const pages = {}, order = [];
  let prev = null, lead = null;
  for (const pb of [...flow.querySelectorAll('.pb')]) {
    const r = document.createRange();
    r.setStart(flow, 0); r.setEndBefore(pb);
    const frag = r.extractContents();
    if (prev !== null) { if (pages[prev]) pages[prev].append(frag); else { pages[prev] = frag; order.push(prev); } }
    else lead = frag;
    prev = Number(pb.dataset.page);
    pb.remove();
    const first = flow.firstElementChild;
    if (first && first.tagName === 'P' && first.classList.contains('para')) first.classList.add('cont');
  }
  const rest = document.createDocumentFragment(); rest.append(...flow.childNodes);
  if (pages[prev]) pages[prev].append(rest); else { pages[prev] = rest; order.push(prev); }
  // drop paragraphs left empty by a cut
  for (const k of order) pages[k].querySelectorAll('p').forEach(p => { if (!p.textContent.trim() && !p.querySelector('.dods-line, sup')) p.remove(); });
  return { pages, order, lead };
}

// Split page 86 at the "[Thoughts on moving]" heading: the farming notes are on two unnumbered pages after it.
export function splitFarming(frag) {
  const tmp = document.createElement('div'); tmp.append(frag);
  const ps = [...tmp.children];
  const i = ps.findIndex(p => /Thoughts on moving/.test(p.textContent));
  if (i < 0) return [tmp, null];
  const tail = document.createElement('div'); ps.slice(i).forEach(p => tail.append(p));
  return [tmp, tail];
}

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
export function fmtRange(a, b) {
  if (!a) return '';
  const [ya, ma, da] = a.split('-').map(Number);
  if (!b || a === b) return `${da} ${MONTHS[ma-1]} ${ya}`;
  const [yb, mb, db] = b.split('-').map(Number);
  if (ya === yb && ma === mb) return `${da} to ${db} ${MONTHS[ma-1]} ${ya}`;
  if (ya === yb) return `${da} ${MONTHS[ma-1]} to ${db} ${MONTHS[mb-1]} ${ya}`;
  return `${da} ${MONTHS[ma-1]} ${ya} to ${db} ${MONTHS[mb-1]} ${yb}`;
}
export function pageDates(D, p) {
  const pg = D.pages.find(x => x.page === p); if (!pg) return '';
  const es = pg.entries.map(id => D.entries.find(e => e.id === id)).filter(e => e && e.date_start);
  if (!es.length) return '';
  const s = es.map(e => e.date_start).sort()[0];
  const t = es.map(e => e.date_end || e.date_start).sort().slice(-1)[0];
  return fmtRange(s, t);
}

// Sam's intro without the lines meant only for the Word file (comment instructions, phone and email).
export function introHtml(intro) {
  return intro.filter(x => !(x.type === 'heading') &&
      !(x.type === 'para' && /Ctrl\+Alt\+M|Contact me through/i.test(x.html)))
    .map(x => x.type === 'list' ? `<ul>${x.items.map(i => `<li>${i}</li>`).join('')}</ul>` : `<p>${x.html}</p>`).join('');
}

export function noteHtml(f) {
  return f.html.replace(/(Transcription note|Claude(?:'|’)s note|Claude note)/, '<span class="kind">$1</span>');
}
