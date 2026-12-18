// Hunt - Firebase setup and helpers shared by the student and teacher pages.
//
// Uses the coldwar-d8109 Firebase project, like Checkin, Lineup and The Long
// Game. Hunt keeps its data in its own top level collections (huntRooms,
// huntKeys, huntOwners). Its rules are the "Hunt" block in
// ../checkin/firestore.rules. See CLAUDE.md.

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import { getAuth, signInAnonymously } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';

export * from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';

const firebaseConfig = {
  apiKey: "AIzaSyDMlxhx94WHh-nVOyLPDEfEIY-ohGX7KRY",
  authDomain: "coldwar-d8109.firebaseapp.com",
  projectId: "coldwar-d8109",
  storageBucket: "coldwar-d8109.firebasestorage.app",
  messagingSenderId: "329049097500",
  appId: "1:329049097500:web:fd7184fb4c0ba011db66d9"
};

// A separately named app, so a Google sign-in for Checkin on the same browser
// is never used here. Everyone is an anonymous account, kept between visits,
// so a reload carries on as the same team.
const app = initializeApp(firebaseConfig, 'hunt');
export const auth = getAuth(app);
export const db = getFirestore(app);
export const ready = auth.authStateReady()
  .then(() => auth.currentUser || signInAnonymously(auth).then(c => c.user));

// Capitals and extra spaces never matter.
export function norm(s) {
  return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
}

// Room names: lower case letters, numbers and dashes.
export function cleanRoom(s) {
  return String(s || '').toLowerCase().trim()
    .replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
}

export async function sha(s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

// What a photo stores in place of its word.
export function answerHash(room, pid, word) {
  return sha('hunt|' + room + '|' + pid + '|' + norm(word));
}

// The secret a PIN turns into. Only someone who knows the PIN can name it.
export function pinKey(room, pin) {
  return sha('huntpin|' + room + '|' + String(pin).trim());
}

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function randomId(n = 10) {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const r = crypto.getRandomValues(new Uint8Array(n));
  return [...r].map(x => a[x % a.length]).join('');
}

export function studentLink(room) {
  return location.origin + location.pathname.replace(/[^/]*$/, '') + '#' + room;
}

export function minutes(ms) {
  const m = Math.max(0, Math.round(ms / 60000));
  if (m < 60) return m + ' min';
  return Math.floor(m / 60) + ' h ' + (m % 60) + ' min';
}

export function clock(d) {
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Backup answers (classrooms): letters and numbers only, so "B 204" = "b204".
export function normPlace(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}
export function splitPlaces(s) {
  const seen = new Set();
  return String(s || '').split(/[,;\n]/).map(x => x.trim())
    .filter(x => normPlace(x) && !seen.has(normPlace(x)) && seen.add(normPlace(x))).slice(0, 6);
}

// Sentences: words only, punctuation ignored.
export function normSentence(s) {
  return String(s || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}
export function sentenceHash(room, s) {
  return sha('huntsent|' + room + '|' + normSentence(s));
}

// The word is locked with each accepted classroom as the key, so only the
// right classroom unlocks it, and the phone never holds the word otherwise.
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function placeKey(room, pid, place) {
  const raw = await crypto.subtle.digest('SHA-256',
    new TextEncoder().encode('huntbk|' + room + '|' + pid + '|' + normPlace(place)));
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
export async function sealBackup(room, pid, placesText, word) {
  const out = [];
  if (!norm(word)) return out;
  for (const p of splitPlaces(placesText)) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv },
      await placeKey(room, pid, p), new TextEncoder().encode(word));
    out.push(b64(iv) + '.' + b64(ct));
  }
  return out;
}
export async function openBackup(room, pid, place, sealed) {
  if (!normPlace(place)) return null;
  const key = await placeKey(room, pid, place);
  for (const s of sealed || []) {
    const [iv, ct] = s.split('.');
    try {
      const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, key, unb64(ct));
      return new TextDecoder().decode(pt);
    } catch { /* not this one */ }
  }
  return null;
}

// When the hunt ends (epoch ms), or 0 for no end. With a start time the
// teacher gives a length in minutes; without one, an end time.
export function endOf(info) {
  const start = Number.isInteger(info.startAt) ? info.startAt : 0;
  const len = Number.isInteger(info.lengthMin) ? info.lengthMin : 0;
  if (start && len > 0) return start + len * 60000;
  return Number.isInteger(info.endAt) ? info.endAt : 0;
}
export function countdown(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(sec).padStart(2, '0');
}
