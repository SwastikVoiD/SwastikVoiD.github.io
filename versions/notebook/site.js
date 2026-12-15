(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fails = document.querySelectorAll('.entry.failed');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('struck'); io.unobserve(x.target); } }), { threshold: .35 });
    fails.forEach((f) => io.observe(f));
  } else fails.forEach((f) => f.classList.add('struck'));
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const a = document.querySelector(`[data-key="${e.key}"]`);
    if (a) location.href = a.href;
  });
})();
