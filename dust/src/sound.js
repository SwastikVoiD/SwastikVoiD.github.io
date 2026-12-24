// Wind made from filtered noise. It thins out as the air does; in space only a low hum is left. Off until asked for.
export function makeSound(btn) {
  let ctx, wind, bp, hum, master, on = false;
  const build = () => {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); const len = ctx.sampleRate * 4, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); let b = 0; for (let i = 0; i < len; i++) { b = b * .97 + (Math.random() * 2 - 1) * .03; d[i] = b * 6; } for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[len - 4000 + i] * (1 - k); } }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.loopEnd = (len - 4000) / ctx.sampleRate; bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = .7; wind = ctx.createGain(); wind.gain.value = 0;
    hum = ctx.createGain(); hum.gain.value = 0; [55, 82.6, 110.4].forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.value = [.5, .25, .1][i]; o.connect(g).connect(hum); o.start(); });
    master = ctx.createGain(); master.gain.value = 0; src.connect(bp).connect(wind).connect(master); hum.connect(master); master.connect(ctx.destination); src.start();
  };
  btn?.addEventListener('click', () => { if (!ctx) build(); on = !on; ctx.resume(); master.gain.setTargetAtTime(on ? .55 : 0, ctx.currentTime, .3); btn.setAttribute('aria-pressed', on); btn.textContent = on ? 'Sound on' : 'Sound off'; });
  return { update(e, vel, t) { if (!on) return; const now = ctx.currentTime, air = 1 - Math.min(1, e.stars * 1.1), fly = Math.sin(Math.PI * t); wind.gain.setTargetAtTime(.1 + air * .4 + fly * .55 + Math.min(.5, Math.abs(vel) * .3), now, .12); bp.frequency.setTargetAtTime(180 + air * 420 + fly * 900 + Math.abs(vel) * 380, now, .15); hum.gain.setTargetAtTime((1 - air) * .16, now, .5); } };
}
