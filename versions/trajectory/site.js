(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce) document.querySelectorAll('.plot .pt').forEach((p, i) => { p.style.animationDelay = (0.2 + i * 0.05) + 's'; });
  /* readout follows the mark under the pointer or focus */
  const ro = document.querySelector('.readout');
  if (ro) {
    const def = ro.innerHTML;
    document.querySelectorAll('.plot .pt').forEach((p) => {
      const show = () => { const t = document.getElementById('d-' + p.dataset.slug); ro.innerHTML = `<div class="ro-draw">${t ? t.innerHTML : ''}</div><b>${p.dataset.t}</b><span>${p.dataset.s}</span>`; ro.classList.toggle('bad', p.classList.contains('fail')); };
      const hide = () => { ro.innerHTML = def; ro.classList.remove('bad'); };
      p.addEventListener('pointerenter', show); p.addEventListener('focus', show);
      p.addEventListener('pointerleave', hide); p.addEventListener('blur', hide);
    });
  }
  /* sortable telemetry */
  document.querySelectorAll('table.tele').forEach((t) => {
    const ths = t.querySelectorAll('th');
    ths.forEach((th, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = th.textContent; th.textContent = ''; th.appendChild(b);
      let dir = 1;
      b.addEventListener('click', () => {
        const rows = [...t.tBodies[0].rows];
        rows.sort((a, c) => a.cells[i].textContent.localeCompare(c.cells[i].textContent, undefined, { numeric: true }) * dir);
        dir = -dir; rows.forEach((r) => t.tBodies[0].appendChild(r));
        ths.forEach((x) => x.removeAttribute('aria-sort')); th.setAttribute('aria-sort', dir < 0 ? 'ascending' : 'descending');
      });
    });
  });
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const a = document.querySelector(`[data-key="${e.key}"]`); if (a) location.href = a.href;
  });
})();
