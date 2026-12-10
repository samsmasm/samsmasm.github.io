// Stand-in for Google's sign-in library (accounts.google.com/gsi/client), used only by test/smoke.mjs.
// Hands back a fake access token at once and records the scope that was asked for.
window.google = { accounts: { oauth2: {
  initTokenClient(cfg) {
    window.__rcgScopes = cfg.scope;
    return { requestAccessToken() { setTimeout(() => cfg.callback({ access_token: 'fake-token' }), 0); } };
  },
  revoke(token, done) { if (done) done(); }
} } };
