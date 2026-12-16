(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const a = document.querySelector(`[data-key="${e.key}"]`); if (a) location.href = a.href;
  });
  /* decode: letters scramble, then settle */
  const glyphs = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&*+<>/';
  const decode = (el, ms = 900) => {
    const final = el.dataset.text || el.textContent; if (reduce) { el.textContent = final; return; }
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / ms);
      el.textContent = [...final].map((c, i) => (c === ' ' || i / final.length < p) ? c : glyphs[(Math.random() * glyphs.length) | 0]).join('');
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  document.querySelectorAll('.decode').forEach((el) => decode(el, 1100));
  /* reconstruct the drawing: every line traces itself in */
  if (!reduce) document.querySelectorAll('.recon .draw').forEach((s) => {
    s.querySelectorAll('path, rect, circle, ellipse, line, polyline').forEach((n, i) => {
      let L = 0; try { L = n.getTotalLength(); } catch (_) {}
      if (!L) return;
      const keep = getComputedStyle(n).strokeDasharray;
      n.style.strokeDasharray = `${L} ${L}`;
      const a = n.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 1400, delay: i * 18, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'backwards' });
      a.finished.then(() => { n.style.strokeDasharray = keep === 'none' ? '' : keep; });
    });
    s.querySelectorAll('text').forEach((t) => t.animate([{ opacity: 0 }, { opacity: .9 }], { duration: 500, delay: 1100, fill: 'backwards' }));
  });

  /* waterfall */
  const cv = document.querySelector('.waterfall');
  const sigs = [...document.querySelectorAll('.sig')];
  let hot = -1;
  sigs.forEach((s, i) => {
    s.addEventListener('pointerenter', () => { hot = i; const t = s.querySelector('.tt'); if (!t.dataset.busy) { t.dataset.busy = 1; decode(t, 450); setTimeout(() => delete t.dataset.busy, 500); } });
    s.addEventListener('pointerleave', () => { hot = -1; });
  });
  if (!cv) return;
  const n = +cv.dataset.n, lost = new Set(cv.dataset.lost.split(',').map(Number));
  const strength = sigs.map((s) => +getComputedStyle(s.querySelector('.bar i')).getPropertyValue('--q').replace('%', '') / 100 || .6);
  const ctx = cv.getContext('2d');
  const BW = 480, BH = 160;
  const buf = document.createElement('canvas'); buf.width = BW; buf.height = BH;
  const b = buf.getContext('2d');
  const lut = Array.from({ length: 256 }, (_, i) => { // inferno-like colormap
    const x = i / 255;
    const stops = [[0, 11, 7, 18], [.25, 60, 12, 110], [.5, 190, 40, 120], [.72, 255, 90, 70], [.88, 255, 180, 50], [1, 255, 245, 190]];
    for (let k = 1; k < stops.length; k++) if (x <= stops[k][0]) {
      const [a0, r0, g0, b0] = stops[k - 1], [a1, r1, g1, b1] = stops[k]; const u = (x - a0) / (a1 - a0);
      return [r0 + (r1 - r0) * u, g0 + (g1 - g0) * u, b0 + (b1 - b0) * u];
    }
    return [255, 245, 190];
  });
  const xs = Array.from({ length: n }, (_, i) => Math.round(BW * (0.06 + 0.88 * (i + .5) / n)));
  let tick = 0;
  const row = () => {
    b.drawImage(buf, 0, 0, BW, BH - 1, 0, 1, BW, BH - 1);
    const line = b.createImageData(BW, 1), d = line.data;
    const v = new Float32Array(BW);
    for (let x = 0; x < BW; x++) v[x] = Math.random() * .22 + .05 * Math.sin(x * .05 + tick * .02);
    xs.forEach((x0, i) => {
      let a = strength[i] * (.75 + .25 * Math.sin(tick * .07 + i));
      if (lost.has(i)) a *= (Math.sin(tick * .05 + i * 3) > .3 ? .9 : .05);
      if (i === hot) a = 1.25;
      const drift = Math.round(Math.sin(tick * .01 + i) * 1.5);
      for (let k = -3; k <= 3; k++) { const x = x0 + k + drift; if (x >= 0 && x < BW) v[x] += a * Math.exp(-(k * k) / 2.2); }
    });
    for (let x = 0; x < BW; x++) { const c = lut[Math.max(0, Math.min(255, (v[x] * 230) | 0))]; d[x * 4] = c[0]; d[x * 4 + 1] = c[1]; d[x * 4 + 2] = c[2]; d[x * 4 + 3] = 255; }
    b.putImageData(line, 0, 0); tick++;
  };
  for (let i = 0; i < BH; i++) row();
  const paint = () => {
    const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    if (cv.width !== (r.width * dpr | 0)) { cv.width = r.width * dpr; cv.height = r.height * dpr; }
    ctx.imageSmoothingEnabled = true; ctx.drawImage(buf, 0, 0, cv.width, cv.height);
    if (hot >= 0) { const x = xs[hot] / BW * cv.width; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.setLineDash([4 * dpr, 6 * dpr]); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, cv.height); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = `${12 * dpr}px "Plex Mono", monospace`; ctx.fillStyle = '#fff'; ctx.fillText(`CH ${String(hot + 1).padStart(2, '0')}`, x + 8 * dpr, 20 * dpr); }
  };
  paint();
  if (!reduce) { let last = 0; const loop = (now) => { if (now - last > 40) { row(); paint(); last = now; } requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  else addEventListener('resize', paint);
})();
