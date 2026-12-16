(() => {
  /* the schematic draws itself in */
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) document.querySelectorAll('.scope .draw').forEach((s) => {
    s.querySelectorAll('path, rect, circle, ellipse, line, polyline').forEach((n, i) => {
      let L = 0; try { L = n.getTotalLength(); } catch (_) {}
      if (!L) return;
      const keep = getComputedStyle(n).strokeDasharray;
      n.style.strokeDasharray = `${L} ${L}`;
      n.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 1300, delay: 500 + i * 16, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'backwards' })
        .finished.then(() => { n.style.strokeDasharray = keep === 'none' ? '' : keep; });
    });
  });
  const out = document.querySelector('.out');
  const lines = out.querySelectorAll('.ln');
  let k = 0, b = 0;
  lines.forEach((l) => { if (l.closest('.bootlog')) l.style.setProperty('--k', b++); else l.style.setProperty('--k', k++); });
  let booted = false;
  try { booted = sessionStorage.getItem('sdp-boot') === '1'; sessionStorage.setItem('sdp-boot', '1'); } catch (_) {}
  if (booted) out.classList.remove('boot');
  requestAnimationFrame(() => out.classList.add('on'));
  const skip = () => lines.forEach((l) => { l.style.animation = 'none'; l.style.opacity = 1; });
  addEventListener('keydown', skip, { once: true }); addEventListener('pointerdown', skip, { once: true });

  const clock = document.querySelector('.clock');
  const tick = () => { const d = new Date(); clock.textContent = d.toISOString().slice(0, 19).replace('T', ' ') + ' UTC'; };
  if (clock) { tick(); setInterval(tick, 1000); }

  const R = JSON.parse(document.getElementById('routes').textContent);
  const form = document.querySelector('.cmd'), input = form.querySelector('input'), reply = form.querySelector('.reply');
  const say = (t) => { reply.textContent = t; };
  const go = (u) => { say('Opening...'); location.href = u; };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = input.value.trim().toLowerCase(); input.value = '';
    const [c, ...rest] = raw.split(/\s+/); const arg = rest.join(' ');
    if (!c) return;
    if (c === 'help' || c === '?') return say('1 LOGS · 2 INCIDENTS · 3 TRANSMISSIONS · 4 DOSSIER · 5 MAIL · OPEN <number or ID> · BACK · HOME');
    if (['1', 'log', 'logs', 'missions'].includes(c)) return go(R['1']);
    if (['2', 'incidents', 'failures'].includes(c)) return go(R['2']);
    if (['3', 'transmissions', 'notes'].includes(c)) return go(R['3']);
    if (['4', 'dossier', 'whoami', 'about'].includes(c)) return go(R['4']);
    if (['5', 'mail', 'contact'].includes(c)) return go(R.mail);
    if (c === 'home' || c === 'menu') return go(R.home);
    if (c === 'back') return history.back();
    if (c === 'open') {
      const n = String(parseInt(arg, 10));
      if (R.records[n]) return go(R.records[n]);
      if (R.ids[arg]) return go(R.ids[arg]);
      return say(`No record "${arg.toUpperCase()}". Records run 1 to ${Object.keys(R.records).length}.`);
    }
    if (R.records[String(parseInt(c, 10))] && /^\d+$/.test(c)) return go(R.records[String(parseInt(c, 10))]);
    say(`Command "${c.toUpperCase()}" not recognised. Type HELP.`);
  });
  addEventListener('keydown', (e) => {
    if (e.target === input || e.metaKey || e.ctrlKey || e.altKey) return;
    const a = document.querySelector(`[data-key="${e.key}"]`); if (a) { location.href = a.href; return; }
    if (e.key.length === 1 && /[a-z0-9?]/i.test(e.key)) input.focus();
  });
})();
