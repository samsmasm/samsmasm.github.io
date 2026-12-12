(function () {
  const path = window.location.pathname;
  const marker = '/moa26/';
  const at = path.indexOf(marker);
  const base = at >= 0 ? path.slice(0, at) + marker : '/moa26/';
  const current = at >= 0 ? path.slice(at + marker.length).replace(/index\.html$/, '').replace(/\/$/, '') : '';
  const pages = [
    { slug: 'today', label: '📅 Today' },
    { slug: '', label: '🗺 Project Map' },
    { slug: 'nineties', label: '📼 1990–2015 Intro' },
    { slug: 'sprint1', label: '🚀 Sprint 1: Launch' },
    { slug: 'sprint2', label: '🔎 Sprint 2: History' }
  ];
  const fun = [
    { label: '🎵 Music Playlists', href: '/moa/music/' },
    { label: '🎧 Gibbons', href: '/moa/gibbons/' },
    { label: '📖 Guestbook', href: '/moa/guestbook/' },
    { label: '🐱 Kitty Maze', href: 'https://unisam.nz/kittymaze/' },
    { label: '🔮 Mandelbrot', href: 'https://unisam.nz/mandelbrot-v2/' },
    { label: '🖥️ 90s Internet', href: 'https://www.webdesignmuseum.org/exhibitions/web-design-in-the-90s' },
    { label: '⛷️ SkiFree', href: 'https://archive.org/details/win3_SKIFREE' }
  ];

  function addLinks(target, items, activeSlug) {
    const list = document.createElement('ul');
    items.forEach(item => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = item.href || (item.slug === '' ? base : base + item.slug + '/');
      a.textContent = item.label;
      if (item.slug === activeSlug) a.className = 'active';
      if (item.href && !item.href.startsWith(base)) { a.target = '_blank'; a.rel = 'noopener'; }
      li.appendChild(a); list.appendChild(li);
    });
    target.appendChild(list);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const nav = document.getElementById('main-nav');
    const cool = document.getElementById('cool-links');
    if (nav) addLinks(nav, pages, current);
    if (cool) addLinks(cool, fun, '');
    const clock = document.getElementById('taskbar-clock');
    function tick() {
      if (!clock) return;
      const d = new Date();
      clock.textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    }
    tick(); setInterval(tick, 30000);
    // MOA logo from /moa: spins once on load, then once a minute (steps(8), like /moa). Click goes to the Project Map.
    const logo = document.querySelector('.site-logo');
    if (logo) {
      const img = document.createElement('img');
      img.src = base + 'moa.png';
      img.alt = 'MOA26: Modern Origin Archive, go to the Project Map';
      img.className = 'moa-logo';
      img.width = 140; img.height = 138;
      const spin = () => { img.classList.remove('spinning'); void img.offsetWidth; img.classList.add('spinning'); };
      spin(); setInterval(spin, 60000);
      img.addEventListener('click', () => { window.location.href = base; });
      logo.prepend(img);
    }
    const size = document.getElementById('text-size');
    if (size) {
      let fs = Number(localStorage.getItem('moa26-fontsize')) || 16;
      const apply = () => { document.documentElement.style.setProperty('--fs', fs + 'px'); size.textContent = fs + 'px'; };
      apply();
      document.getElementById('font-smaller')?.addEventListener('click', () => { fs = Math.max(12, fs - 1); localStorage.setItem('moa26-fontsize', fs); apply(); });
      document.getElementById('font-larger')?.addEventListener('click', () => { fs = Math.min(22, fs + 1); localStorage.setItem('moa26-fontsize', fs); apply(); });
    }
  });
})();
