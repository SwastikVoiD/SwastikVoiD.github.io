(() => {
  /* the schematic draws itself in */
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) document.querySelectorAll('.scan .draw').forEach((s) => {
    s.querySelectorAll('path, rect, circle, ellipse, line, polyline').forEach((n, i) => {
      let L = 0; try { L = n.getTotalLength(); } catch (_) {}
      if (!L) return;
      const keep = getComputedStyle(n).strokeDasharray;
      n.style.strokeDasharray = `${L} ${L}`;
      n.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 1300, delay: 300 + i * 16, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'backwards' })
        .finished.then(() => { n.style.strokeDasharray = keep === 'none' ? '' : keep; });
    });
  });
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const a = document.querySelector(`[data-key="${e.key}"]`); if (a) location.href = a.href;
  });
  const cv = document.querySelector('.orrery'); if (!cv) return;
  const D = JSON.parse(document.getElementById('bodies').textContent);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ctx = cv.getContext('2d');
  const probe = document.querySelector('.probe');
  const links = new Map([...document.querySelectorAll('.index a')].map((a) => [a.dataset.slug, a]));
  let W, H, dpr, cx, cy, R;
  let tilt = 0.42, spin = 0, t0 = performance.now(), hover = null, hoverList = null;
  const nF = D.fields.length;
  // place bodies: each field ring, bodies spaced around it
  const rings = D.fields.map((f, i) => ({ f, r: 0.22 + i * 0.135, speed: 0.06 / Math.pow(1 + i * .5, 1.1) }));
  const byRing = {};
  D.bodies.forEach((b) => { (byRing[b.orbit] = byRing[b.orbit] || []).push(b); });
  Object.entries(byRing).forEach(([o, list]) => list.forEach((b, k) => { b.a0 = (k / list.length) * Math.PI * 2 + (+o) * .9; }));
  const debris = Array.from({ length: 220 }, (_, i) => ({ a: Math.random() * Math.PI * 2, r: 0.97 + Math.random() * .08, s: .5 + Math.random() }));
  const stars = Array.from({ length: 220 }, () => ({ x: Math.random(), y: Math.random(), m: Math.random() }));

  const size = () => {
    dpr = Math.min(devicePixelRatio || 1, 2); const r = cv.getBoundingClientRect();
    W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const wide = W > 900;
    const left = wide ? Math.min(400, W * .28) : 0, right = wide ? 280 : 0;
    cx = wide ? (left + W - right) / 2 : W / 2; cy = wide ? H * .56 : H * .5;
    R = Math.min((W - left - right) / 2 * (wide ? .98 : .9), (H * .42) / Math.max(tilt, .3), 620);
  };
  addEventListener('resize', size); size();

  const proj = (rad, ang) => ({ x: cx + Math.cos(ang) * rad * R, y: cy + Math.sin(ang) * rad * R * tilt, z: Math.sin(ang) });
  let pts = [];
  const draw = (now) => {
    const t = reduce ? 0 : (now - t0) / 1000;
    ctx.clearRect(0, 0, W, H);
    stars.forEach((s) => { ctx.fillStyle = `rgba(220,231,243,${.15 + .35 * s.m * (reduce ? 1 : (.6 + .4 * Math.sin(t * s.m * 2 + s.x * 9)))})`; ctx.fillRect(s.x * W, s.y * H, 1.2, 1.2); });
    // rings
    rings.forEach((rg, i) => {
      ctx.beginPath(); ctx.ellipse(cx, cy, rg.r * R, rg.r * R * tilt, 0, 0, Math.PI * 2);
      const hot = hover && hover.orbit === i;
      ctx.strokeStyle = hot ? 'rgba(127,211,255,.7)' : 'rgba(127,211,255,.18)'; ctx.lineWidth = hot ? 1.4 : 1; ctx.stroke();
      ctx.font = '11px "Share Tech Mono", monospace'; ctx.fillStyle = hot ? '#7FD3FF' : 'rgba(127,211,255,.55)';
      ctx.font = '10px "Share Tech Mono", monospace';
      if (W > 600) ctx.fillText(rg.f.toUpperCase(), cx - rg.r * R + 6, cy + (i % 2 ? 14 : -6));
    });
    // debris belt
    debris.forEach((d) => { const p = proj(d.r, d.a + spin + t * .01 * d.s); ctx.fillStyle = `rgba(255,106,77,${.18 + .3 * (p.z + 1) / 2})`; ctx.fillRect(p.x, p.y, 1.4, 1.4); });
    // the sun
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * .16);
    g.addColorStop(0, 'rgba(255,230,170,1)'); g.addColorStop(.25, 'rgba(255,210,122,.8)'); g.addColorStop(1, 'rgba(255,210,122,0)');
    // bodies, painted back to front
    pts = D.bodies.map((b) => {
      const rad = b.orbit < 0 ? 1.01 : rings[b.orbit].r;
      const sp = b.orbit < 0 ? 0.01 : rings[b.orbit].speed;
      const p = proj(rad, b.a0 + spin + t * sp);
      return { b, ...p };
    });
    const back = pts.filter((p) => p.z < 0), front = pts.filter((p) => p.z >= 0);
    const body = (p) => {
      const sc = .75 + .35 * (p.z + 1) / 2, hot = hover === p.b || hoverList === p.b.slug;
      const r = (p.b.fail ? 5 : p.b.done ? 7 : 6) * sc * (hot ? 1.5 : 1);
      if (p.b.fail) {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(t * .4 + p.b.a0); ctx.strokeStyle = '#FF6A4D'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-r, -r * .3); ctx.lineTo(r * .2, -r); ctx.lineTo(r, r * .4); ctx.lineTo(-r * .4, r); ctx.closePath(); ctx.stroke(); ctx.restore();
      } else {
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        if (p.b.done) { ctx.fillStyle = '#DCE7F3'; ctx.fill(); } else { ctx.fillStyle = '#060A17'; ctx.fill(); ctx.strokeStyle = '#7FD3FF'; ctx.lineWidth = 1.8; ctx.stroke(); }
      }
      if (hot) { ctx.beginPath(); ctx.arc(p.x, p.y, r + 7, 0, Math.PI * 2); ctx.strokeStyle = p.b.fail ? '#FF6A4D' : '#7FD3FF'; ctx.lineWidth = 1; ctx.stroke(); }
      p.r = Math.max(r, 12);
    };
    back.forEach(body);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * .16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFF1D0'; ctx.beginPath(); ctx.arc(cx, cy, R * .035, 0, Math.PI * 2); ctx.fill();
    front.forEach(body);
    if (hover) {
      const p = pts.find((q) => q.b === hover);
      if (p) { probe.style.transform = `translate(${Math.min(p.x + 18, W - 260)}px, ${p.y - 60}px)`; }
    }
    if (!reduce) requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);

  const show = (b) => {
    hover = b; probe.classList.toggle('on', !!b);
    links.forEach((a) => a.classList.toggle('hot', b && a.dataset.slug === b.slug));
    if (b) { probe.querySelector('b').textContent = b.t; probe.querySelector('span').textContent = `${b.fail ? 'Debris · failed' : D.fields[b.orbit]} · ${b.y} · ${b.s}`; probe.classList.toggle('bad', b.fail); }
    cv.style.cursor = b ? 'pointer' : '';
    if (reduce) draw(performance.now());
  };
  let drag = null;
  cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, spin, tilt, moved: false }; });
  addEventListener('pointerup', (e) => {
    if (drag && !drag.moved && hover) location.href = hover.url;
    drag = null; cv.classList.remove('drag');
  });
  cv.addEventListener('pointermove', (e) => {
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (drag && e.pointerType === 'mouse' && e.buttons) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) { drag.moved = true; cv.classList.add('drag'); }
      spin = drag.spin + dx * .005; tilt = Math.max(.12, Math.min(.85, drag.tilt + dy * .002));
      if (reduce) draw(performance.now()); return;
    }
    let best = null, bd = 1e9;
    pts.forEach((p) => { const d = Math.hypot(p.x - x, p.y - y); if (d < (p.r || 12) + 6 && d < bd) { bd = d; best = p.b; } });
    if (best !== hover) show(best);
  });
  cv.addEventListener('pointerleave', () => show(null));
  links.forEach((a, slug) => {
    a.addEventListener('pointerenter', () => { hoverList = slug; show(D.bodies.find((b) => b.slug === slug)); });
    a.addEventListener('pointerleave', () => { hoverList = null; show(null); });
    a.addEventListener('focus', () => { hoverList = slug; show(D.bodies.find((b) => b.slug === slug)); });
    a.addEventListener('blur', () => { hoverList = null; show(null); });
  });
})();
