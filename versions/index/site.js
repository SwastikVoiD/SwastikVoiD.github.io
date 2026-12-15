(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const ghost = document.querySelector('.follow');
  const rows = document.querySelectorAll('.ix-row');
  if (ghost && fine && rows.length) {
    let x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y, run = false;
    const tick = () => {
      x += (tx - x) * (reduce ? 1 : .16); y += (ty - y) * (reduce ? 1 : .16);
      ghost.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      run = Math.abs(tx - x) + Math.abs(ty - y) > .4; if (run) requestAnimationFrame(tick);
    };
    addEventListener('pointermove', (e) => { tx = e.clientX + 36; ty = e.clientY + 28; if (!run) { run = true; requestAnimationFrame(tick); } }, { passive: true });
    rows.forEach((r) => {
      const on = () => {
        ghost.innerHTML = r.querySelector('template').innerHTML;
        ghost.classList.add('on'); document.body.dataset.field = r.dataset.field;
      };
      r.addEventListener('pointerenter', on);
      r.addEventListener('pointerleave', () => { ghost.classList.remove('on'); delete document.body.dataset.field; });
    });
  }
  document.querySelectorAll('.ix-filter button').forEach((b, _, all) => b.addEventListener('click', () => {
    all.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    rows.forEach((r) => { const f = r.classList.contains('is-fail'); r.hidden = b.dataset.f === 'worked' ? f : b.dataset.f === 'failed' ? !f : false; });
  }));
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const a = document.querySelector(`[data-key="${e.key}"]`); if (a) location.href = a.href;
  });
})();
