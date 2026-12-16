// The Long Game - strategies saved in this browser ("My strategies").
// Strategies a student built, plus ones loaded from a friend's share code.

const KEY = 'longgame.mine';

export function loadMine() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(list) ? list.filter(m => m && m.strategy && m.id) : [];
  } catch { return []; }
}

function save(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* storage full or blocked */ }
}

// A strategy that is exactly the same as one already saved is not added twice;
// saving the same name again replaces the older one, so improving a strategy
// does not fill the list.
export function addMine(strategy, extra = {}) {
  const list = loadMine();
  const json = JSON.stringify(strategy);
  const same = list.find(m => JSON.stringify(m.strategy) === json && (m.from || 'me') === (extra.from || 'me'));
  if (same) return same;
  const item = {
    id: 'm' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36),
    name: String(strategy.name || 'Unnamed').slice(0, 40),
    designer: extra.designer || '',
    from: extra.from || 'me',
    code: extra.code || '',
    savedAt: Date.now(),
    strategy
  };
  const kept = extra.from === 'friend' ? list : list.filter(m => !(m.from !== 'friend' && m.name === item.name));
  kept.push(item);
  save(kept);
  return item;
}

// Saves under a fixed id, for the builder's autosave: the same id again
// replaces it. A share code points at the old version, so it is dropped.
export function putMine(id, strategy, extra = {}) {
  const list = loadMine();
  const name = String(strategy.name || 'Unnamed').slice(0, 40);
  const m = list.find(x => x.id === id);
  if (m) {
    if (JSON.stringify(m.strategy) !== JSON.stringify(strategy)) delete m.shareCode;
    Object.assign(m, { name, strategy, savedAt: Date.now() });
  } else list.push({ id, name, designer: extra.designer || '', from: 'me', code: '', savedAt: Date.now(), strategy });
  save(list);
}

export function updateMine(id, patch) {
  const list = loadMine();
  const m = list.find(x => x.id === id);
  if (m) Object.assign(m, patch);
  save(list);
}

export function removeMine(id) { save(loadMine().filter(m => m.id !== id)); }
