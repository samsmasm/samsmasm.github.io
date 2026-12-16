// The Long Game - the teacher password, shared by host.html and teacher.html.
// Only a screen lock: it is readable in this file. What protects the data is
// the Firestore rules. Unlocking one page unlocks both until the tab closes.

const PASSWORD = '0987';
const KEY = 'longgame.host';

export function lock(onOpen) {
  const $ = s => document.querySelector(s);
  const open = () => { $('#gate').classList.add('hidden'); onOpen(); };
  const attempt = () => {
    if ($('#pw').value.trim() === PASSWORD) { sessionStorage.setItem(KEY, '1'); open(); }
    else $('#pw-msg').textContent = 'That is not the password.';
  };
  $('#pw-go').onclick = attempt;
  $('#pw').addEventListener('keydown', e => { if (e.key === 'Enter') attempt(); });
  if (sessionStorage.getItem(KEY) === '1') open();
  else { $('#gate').classList.remove('hidden'); $('#pw').focus(); }
}
