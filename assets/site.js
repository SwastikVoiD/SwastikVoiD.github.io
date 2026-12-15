(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* Room transitions: remember where the visitor clicked so the next room opens from there. */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || a.origin !== location.origin) return;
    try {
      sessionStorage.setItem('vt', JSON.stringify([e.clientX, e.clientY]));
      // the object that should fly to the next page: the one clicked, or the one this page shows
      const own = a.closest('.work, .hung')?.querySelector('[data-obj]')
        || (document.body.classList.contains('exhibit-page') && !a.closest('.ex-nav') ? document.querySelector('.ex-object [data-obj]') : null);
      sessionStorage.setItem('vto', own ? own.dataset.obj : '');
    } catch (_) {}
  }, { capture: true });
  const named = (slug) => slug && document.querySelector(`[data-obj="${CSS.escape(slug)}"]`);
  addEventListener('pageswap', (e) => {
    if (!e.viewTransition) return;
    try {
      const n = named(sessionStorage.getItem('vto'));
      if (n) { n.style.viewTransitionName = 'obj'; e.viewTransition.finished.finally(() => { n.style.viewTransitionName = ''; }); }
    } catch (_) {}
  });
  addEventListener('pagereveal', (e) => {
    if (!e.viewTransition) return;
    try {
      const p = JSON.parse(sessionStorage.getItem('vt') || 'null');
      if (p && (p[0] || p[1])) { root.style.setProperty('--vx', p[0] + 'px'); root.style.setProperty('--vy', p[1] + 'px'); }
      else { root.style.setProperty('--vx', '50%'); root.style.setProperty('--vy', '30%'); }
      sessionStorage.removeItem('vt');
      const n = named(sessionStorage.getItem('vto'));
      sessionStorage.removeItem('vto');
      if (n) { n.style.viewTransitionName = 'obj'; e.viewTransition.finished.finally(() => { n.style.viewTransitionName = ''; }); }
    } catch (_) {}
  });

  /* Foyer: the wall text comes up once. */
  const foyer = document.body.classList.contains('foyer-page');
  if (foyer) requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('lit')));

  /* Gallery lights: frames light up as they come into view. */
  const works = document.querySelectorAll('.hang .work');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((es) => es.forEach((x) => {
      if (x.isIntersecting) { x.target.classList.add('lit'); io.unobserve(x.target); }
    }), { rootMargin: '0px 0px -12% 0px', threshold: .15 });
    works.forEach((w) => io.observe(w));
  } else works.forEach((w) => w.classList.add('lit'));

  /* Spotlight on dark walls, mouse only. */
  const spot = document.querySelector('.spot');
  if (spot && fine && !reduce && getComputedStyle(spot).display !== 'none') {
    let x = -2000, y = -2000, tx = x, ty = y, run = false;
    const tick = () => {
      x += (tx - x) * .14; y += (ty - y) * .14;
      spot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      run = Math.abs(tx - x) + Math.abs(ty - y) > .5;
      if (run) requestAnimationFrame(tick);
    };
    addEventListener('pointermove', (e) => {
      tx = e.clientX; ty = e.clientY;
      if (x < -1000) { x = tx; y = ty; }
      if (!run) { run = true; requestAnimationFrame(tick); }
    }, { passive: true });
  }

  /* Floor plan and guide light each other up. */
  const rooms = document.querySelectorAll('[data-plan], [data-plan-link]');
  const set = (k, on) => document.querySelectorAll(`[data-plan="${k}"], [data-plan-link="${k}"]`).forEach((n) => n.classList.toggle('on', on));
  rooms.forEach((n) => {
    const k = n.dataset.plan || n.dataset.planLink;
    if (k === 'foyer') return;
    n.addEventListener('pointerenter', () => set(k, true));
    n.addEventListener('pointerleave', () => set(k, false));
    n.addEventListener('focus', () => set(k, true));
    n.addEventListener('blur', () => set(k, false));
  });

  /* Filters in the Gallery of Trying. */
  const chips = document.querySelectorAll('.chip');
  chips.forEach((c) => c.addEventListener('click', () => {
    const k = c.dataset.kind;
    const apply = () => {
      chips.forEach((b) => b.setAttribute('aria-pressed', String(b === c)));
      works.forEach((w) => { w.hidden = !(k === 'All' || w.dataset.kind === k); w.classList.add('lit'); });
    };
    if (document.startViewTransition && !reduce) {
      works.forEach((w) => { w.style.viewTransitionName = 'w-' + [...works].indexOf(w); });
      const t = document.startViewTransition(apply);
      t.finished.finally(() => works.forEach((w) => { w.style.viewTransitionName = ''; }));
    } else apply();
  }));

  /* Rooms menu on phones. */
  const btn = document.querySelector('.map-btn');
  const sheet = document.getElementById('map-sheet');
  if (btn && sheet) {
    const close = () => { sheet.hidden = true; btn.setAttribute('aria-expanded', 'false'); btn.textContent = 'Rooms'; document.body.classList.remove('menu-open'); };
    btn.addEventListener('click', () => {
      const open = sheet.hidden;
      if (!open) return close();
      sheet.hidden = false; btn.setAttribute('aria-expanded', 'true'); btn.textContent = 'Close'; document.body.classList.add('menu-open');
      sheet.querySelector('a')?.focus();
    });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) { close(); btn.focus(); } });
  }

  /* Arrow keys walk between objects on an object page. */
  if (document.body.classList.contains('exhibit-page')) {
    addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || /input|textarea|select/i.test(e.target.tagName)) return;
      const a = document.querySelector(`.ex-nav a[data-key="${e.key}"]`);
      if (a) location.href = a.href;
    });
  }
})();
