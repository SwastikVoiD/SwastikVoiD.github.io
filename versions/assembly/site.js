(() => {
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const a = document.querySelector(`[data-key="${e.key}"]`); if (a) location.href = a.href;
  });
  /* fallback explode for browsers without scroll-driven animations */
  if (!CSS.supports('animation-timeline: view()') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const svg = document.querySelector('.exploded');
    if (!svg) return;
    const parts = svg.querySelectorAll('.mv');
    const f = () => {
      const r = svg.getBoundingClientRect();
      const t = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height * .2)));
      parts.forEach((p, i) => { p.style.transform = `translateY(${(i - 2.5) * 22 * t}px)`; });
    };
    addEventListener('scroll', f, { passive: true }); f();
  }
})();
