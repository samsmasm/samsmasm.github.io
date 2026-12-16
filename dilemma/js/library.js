// The Long Game - keeps a copy of every strategy built, for the teacher page's
// "All strategies". Quiet on failure: a student never sees an error, and
// anything that did not get through is tried again by backfill() next visit.

import { recordStrategy, cleanDesigner } from './firebase.js?v=20261216-175958';
import { loadMine } from './mine.js?v=20261216-175958';
import { hashString } from './engine.js?v=20261216-175958';

const KEY = 'longgame.recorded';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
export const hash = s => hashString(JSON.stringify(s)).toString(36);

export const knownDesigner = () =>
  cleanDesigner(localStorage.getItem('longgame.designer') || localStorage.getItem('longgame.handle') || '');

// key names the copy: the same key again replaces it. Returns true if it is stored.
export async function record(key, strategy, designer = knownDesigner()) {
  const h = hash(strategy);
  const mark = `${h}|${designer}`;
  if (load()[key] === mark) return true;
  try {
    await recordStrategy(key, strategy, designer);
    const seen = load();
    seen[key] = mark;
    seen['h' + h] ??= mark;
    localStorage.setItem(KEY, JSON.stringify(seen));
    return true;
  } catch { return false; }
}

export const recordByContent = (strategy, designer) => record('h' + hash(strategy), strategy, designer);

// Strategies of their own saved on this device before copies were kept, or
// while offline.
export async function backfill() {
  for (const m of loadMine()) {
    if (m.from === 'friend' || load()['h' + hash(m.strategy)]) continue;
    if (!await recordByContent(m.strategy, m.designer ? cleanDesigner(m.designer) : undefined)) return;
  }
}
