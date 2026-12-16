// Stands in for js/firebase.js in the browser tests (swapped in by request
// interception in browser.js). Same exports, no network. Writes are recorded
// on window.__sent so the tests can read them back.

import * as K from './classics.js';

export const MAX_SUBMISSIONS = 5;
export const MAX_JSON = 8000;
export function cleanHandle(h) {
  return String(h || '').replace(/[^A-Za-z0-9 _.-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);
}
export function cleanCode(c) {
  return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

const rooms = {
  CLASS1: { title: '10B', open: true, public: false },
  OPEN1: { title: 'The Open', open: true, public: true },
  SHUT1: { title: 'Last term', open: false, public: true }
};
const stored = K.all.map((s, i) => ({ id: 'u' + String(i).padStart(2, '0') + '_1', handle: 'player' + i, name: s.name, schemaVersion: 1, json: JSON.stringify(s) }));
window.__sent = [];

export async function roomInfo(code) { return rooms[code] || null; }
export async function submitStrategy(code, strategy, handle) {
  window.__sent.push({ code, name: strategy.name, handle });
  return 1;
}
export async function publicRooms() {
  return Object.entries(rooms).filter(([, r]) => r.public).map(([code, r]) => ({ code, ...r }));
}
export async function publicStrategies() { return stored; }
export async function publicStandings(code) {
  if (code !== 'OPEN1') return null;
  // Not a real run: just an order, so "top 20" has something to use.
  return {
    rounds: 100, seed: 'open', selfPlay: true, format: 'roundRobin',
    updatedAt: { toDate: () => new Date('2026-11-01') },
    ranking: stored.map((s, k) => ({ id: s.id, name: s.name, handle: s.handle, total: 1000 + k, average: 2 + k / 10, coopRate: 0.5 }))
  };
}
// Signed out, unless a test sets fakeTeacher: then signed in with no rooms and
// a library holding each classic twice over (built, then the same one sent).
let claimed = false;
export function teacherApp() {
  const on = localStorage.getItem('fakeTeacher');
  const at = n => ({ toDate: () => new Date(2026, 11, n) });
  return {
    onAuth: cb => { cb(on ? { uid: 't' } : null); }, signIn: async () => {}, signOut: async () => {},
    async myRooms() { return []; },
    async libraryOwner() { return claimed ? 'me' : 'nobody'; },
    async claimLibrary() { claimed = true; },
    async allStrategies() {
      const row = (s, i, from, handle) => ({ id: `${from}:${i}`, uid: 'u' + i, handle, name: s.name, schemaVersion: 1, json: JSON.stringify(s), createdAt: at(i + 1) });
      const v2 = { ...K.titForTat, fallback: { do: 'defect' } };
      return {
        list: [...K.all.map((s, i) => row(s, i, 'built', '')), ...K.all.map((s, i) => row(s, i, 'class', 'Student ' + i)),
          { ...row(K.titForTat, 0, 'code', 'Student 0'), uid: undefined },
          { ...row(v2, K.all.indexOf(K.titForTat), 'built2', 'Student ' + K.all.indexOf(K.titForTat)), createdAt: at(28) },
          { id: 'built:bad', uid: 'x', handle: 'Broken', name: 'Broken', json: '{' }],
        missed: ['share codes']
      };
    }
  };
}

window.__recorded = {};
export async function recordStrategy(key, strategy, designer) { window.__recorded[key] = { name: strategy.name, designer }; }

// ---- class mode (host.html, play.html) ----
export function cleanDesigner(h) {
  return String(h || '').replace(/[^A-Za-z0-9 _.'-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 30);
}
const classRooms = { CLS01: { title: 'Trial', open: true } };
const classEntries = {
  CLS01: [...K.all, ...K.all].map((s, i) => ({
    id: 'c' + String(i).padStart(2, '0'), designer: 'Student ' + i, handle: 'Student ' + i,
    name: i < K.all.length ? s.name : s.name + ' II', schemaVersion: 1, json: JSON.stringify(s)
  }))
};
const shared = { ABC234: { designer: 'Mia', name: 'Pavlov copy', schemaVersion: 1, json: JSON.stringify(K.pavlov) } };
window.__class = { sent: [], shared: [], removed: [], watchers: [] };

export const classApi = {
  async createRoom(title) { classRooms.NEW01 = { title, open: true }; classEntries.NEW01 = []; return 'NEW01'; },
  async roomInfo(code) { return classRooms[code] || null; },
  async setOpen(code, open) { classRooms[code].open = open; },
  async submit(code, strategy, designer) { window.__class.sent.push({ code, name: strategy.name, designer }); },
  async myEntry() { return null; },
  async watchEntries(code, cb) {
    const fire = () => cb((classEntries[code] || []).map(e => ({ ...e })));
    window.__class.watchers.push(fire);
    fire();
    return () => {};
  },
  async removeEntry(code, id) {
    classEntries[code] = classEntries[code].filter(e => e.id !== id);
    window.__class.removed.push(id);
    window.__class.watchers.forEach(f => f());
  },
  async share(strategy, designer) { window.__class.shared.push({ name: strategy.name, designer }); return 'QRS567'; },
  async fetchShared(code) { return shared[code] || null; }
};
