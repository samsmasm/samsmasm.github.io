// Stand-in for Firebase's firebase-app.js, used only by test/smoke.mjs (via window.RCG_FIREBASE_BASE).
export function initializeApp(config, name) { return { config, name }; }
