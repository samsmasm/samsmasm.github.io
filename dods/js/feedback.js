// Feedback form for every page of the Dods site. Posts to the shared unisam.nz feedback inbox (app "dods").
// Usage: <div id="feedback"></div> then mountFeedback(document.getElementById('feedback'))
export function mountFeedback(el) {
  el.innerHTML = `
    <details class="fb">
      <summary>Suggest a correction or ask for something to be removed</summary>
      <form class="fb-form">
        <p class="fb-intro">Corrections to the transcription, a better reading of a word, something you know about a person or place, or a request to take something down: all welcome. Messages go to Sam Graham.</p>
        <label>What is it about?
          <select name="type">
            <option value="bug">A correction</option>
            <option value="other">Please remove something</option>
            <option value="idea">Something to add</option>
          </select></label>
        <label>Your message
          <textarea name="message" rows="5" required maxlength="4000"></textarea></label>
        <label>Your email, if you would like a reply (optional)
          <input name="email" type="email" autocomplete="email"></label>
        <input name="website" class="fb-hp" tabindex="-1" autocomplete="off" aria-hidden="true">
        <p class="fb-small">Also sent: the address of this page, so we know what you were reading.</p>
        <button class="btn boxed" type="submit">Send</button>
        <span class="fb-status" role="status"></span>
      </form>
    </details>`;
  const f = el.querySelector('form'), status = el.querySelector('.fb-status');
  f.addEventListener('submit', async ev => {
    ev.preventDefault();
    const d = new FormData(f);
    status.textContent = 'Sending…';
    try {
      const r = await fetch('/feedback/api/report', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ app: 'dods', type: d.get('type'), message: d.get('message'), email: d.get('email') || undefined,
          website: d.get('website'), meta: { page: location.pathname + location.hash } }),
      });
      if (!r.ok) throw new Error(r.status);
      f.reset(); status.textContent = 'Thank you, your message has been sent.';
    } catch (e) {
      status.textContent = 'Sorry, that did not send. Please try again later.';
    }
  });
}
