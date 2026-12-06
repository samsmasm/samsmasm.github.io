// Cut an excerpt out of a block's display html, keeping the transcription markup
// (uncertain words, struck words, page breaks, People links). `match` is the plain text to find:
// the quote with page markers and strike marks removed. Returns a DocumentFragment, or null if not found.
export function excerptFragment(blockHtml, match, { keepNotes = false } = {}) {
  const tmp = document.createElement('div');
  tmp.innerHTML = blockHtml;
  tmp.querySelectorAll('.sr-only, .anchor').forEach(n => n.remove());
  if (!keepNotes) tmp.querySelectorAll('sup.fn').forEach(n => n.remove());
  const plain = tmp.textContent;
  const start = plain.indexOf(match);
  if (start < 0) return null;
  const end = start + match.length;
  const walker = document.createTreeWalker(tmp, NodeFilter.SHOW_TEXT);
  let pos = 0, sN, sO, eN, eO;
  while (walker.nextNode()) {
    const n = walker.currentNode, len = n.textContent.length;
    if (sN === undefined && start < pos + len) { sN = n; sO = start - pos; }
    if (end <= pos + len) { eN = n; eO = end - pos; break; }
    pos += len;
  }
  const r = document.createRange();
  r.setStart(sN, sO); r.setEnd(eN, eO);
  const frag = r.cloneContents();
  // page-break marks are for the book; in a quotation they only get in the way
  frag.querySelectorAll('.pb').forEach(n => n.remove());
  return frag;
}
