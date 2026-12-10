// Stand-in for Firebase's firebase-auth.js, used only by test/smoke.mjs. Signs in at once as a fake teacher.
export function getAuth(app) { return { app }; }
export class GoogleAuthProvider {
  constructor() { this.scopes = []; }
  addScope(s) { this.scopes.push(s); window.__rcgScopes = this.scopes; }
  setCustomParameters(p) { this.params = p; }
  static credentialFromResult() { return { accessToken: 'fake-token' }; }
}
export async function signInWithPopup() { return { user: { email: 'teacher@example.com' } }; }
export async function signOut() {}
