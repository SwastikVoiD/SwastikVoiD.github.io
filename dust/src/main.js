import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { MODELS, text, tools } from './models.js';
import { sheet, screen, wall } from './panels.js';
import { bake, ROWS } from './cloud.js';
import { makeStage, makeJar } from './stage.js';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { makeGrains } from './grains.js';
import { makeSound } from './sound.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, ease2 = (t) => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); };
const root = document.documentElement, params = new URLSearchParams(location.search), TEST = params.has('test'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tall = () => innerWidth / innerHeight < .8;
let gl = null;                                    // the 3D side, once it has started

// ------------------------------------------------------------------ a view = one page: its scenes and where they sit
const V = { secs: [], tops: [], S: [], n: 0, list: false };
const nums = (s, d) => { const a = (s || '').split(',').map(Number); return d.map((x, i) => (Number.isFinite(a[i]) && s ? a[i] : x)); };
const JAR = /^(boulder|stone3|satellite|camera|pcm|weave|arm|sorter|mic|orbit|truss)$/;
function readScene(el) {
  const d = el.dataset, shape = tall() && d.shapeTall ? d.shapeTall : d.shape, shot = nums(d.shot, [0, .08, 7, 0, 0, 0, 0]);
  return { el, shape, shot, shot2: d.shot2 ? nums(d.shot2, shot) : shot, side: d.obj === 'left' ? -1 : d.obj === 'mid' ? 0 : el.classList.contains('flow') ? 1.7 : 1, ex: +(d.ex || 0), x: +(d.x || 0), floor: +(d.floor ?? 1), mode: +(d.mode ?? 1), lift: +(d.lift || 0), seam: +(d.seam ?? 1), jar: d.jar ? +d.jar : JAR.test(shape) ? 1 : 0, h: +(d.h || 0), marks: $$('.marks li', el).map((li) => ({ li, p: new THREE.Vector3(...nums(li.dataset.p, [0, 0, 0])), d: nums(li.dataset.d, [60, -40]) })) };
}
function measure() { V.tops = V.secs.map((s) => s.getBoundingClientRect().top + scrollY); }
function readView() { V.secs = $$('#view .scene'); V.S = V.secs.map(readScene); V.n = V.secs.length; V.list = !!$('#view .index'); measure(); buildHill(); bindIndex(); decodeAll(); }
const scrollP = () => { if (V.n < 2) return 0; const y = scrollY + 1; let k = 0; while (k < V.n - 2 && y >= V.tops[k + 1]) k++; return clamp(k + (y - V.tops[k]) / Math.max(1, V.tops[k + 1] - V.tops[k]), 0, V.n - 1); };
addEventListener('resize', measure);

// small labels resolve out of noise when they appear
const GL = '=-+/\\|<>:.#';
function decode(el) { if (calm || el._d) return; const t = el.dataset.t ??= el.textContent; let i = 0; clearInterval(el._t); el._t = setInterval(() => { i += Math.max(1, t.length / 22); el.textContent = t.slice(0, i) + [...t.slice(i, i + 7)].map((c) => (c === ' ' ? ' ' : GL[Math.random() * GL.length | 0])).join(''); if (i >= t.length) { clearInterval(el._t); el.textContent = t; } }, 28); }
function decodeAll() { $$('#view .mono').forEach((el) => { el.dataset.t ??= el.textContent; }); }

// home only: the hill, a map of the climb and the fall
let hy = null; const hill = $('#hill'), dot = $('#stone');
function buildHill() {
  const on = V.S.some((s) => s.h > 0); root.classList.toggle('has-hill', on); hy = null; $$('button', hill).forEach((b) => b.remove()); if (!on) return;
  const hs = V.S.map((s) => s.h), n = V.n; hy = (x) => { const k = clamp(Math.floor(x), 0, n - 2); return mix(hs[k], hs[k + 1], ease(x - k)); };
  let d = ''; for (let i = 0; i <= 200; i++) { const x = i / 200 * (n - 1); d += `${i ? 'L' : 'M'}${(x / (n - 1) * 100).toFixed(2)} ${(100 - hy(x) * 100).toFixed(2)}`; } $('svg', hill).innerHTML = `<path d="${d}" vector-effect="non-scaling-stroke"/>`;
  V.S.forEach((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.style.left = i / (n - 1) * 100 + '%'; b.style.top = 100 - s.h * 100 + '%'; b.innerHTML = `<span>${s.el.dataset.name}</span>`; b.addEventListener('click', () => jumpTo(i)); hill.append(b); });
}
let jumpTo = (i) => scrollTo({ top: V.tops[i], behavior: calm ? 'auto' : 'smooth' });
function ui(P) {
  if (hy) { dot.style.left = P / (V.n - 1) * 100 + '%'; dot.style.top = 100 - hy(P) * 100 + '%'; dot.style.setProperty('--r', P * 240 + 'deg'); }
  $('#bar').style.transform = `scaleX(${V.n > 1 ? P / (V.n - 1) : 0})`;
  V.secs.forEach((s, i) => { const on = !leaving && P > i - .13 && P < i + (s.classList.contains('flow') || i === V.n - 1 ? 9 : .42); if (on !== s.classList.contains('on')) { s.classList.toggle('on', on); if (on) $$('.mono', s).forEach(decode); } });
}

// ------------------------------------------------------------------ pages: links swap the words while the dust carries on
let leaving = false, busy = 0; const INLINE = !!$('template[data-view]'), store = new Map(), scrolls = new Map();
const keyOf = (u) => (INLINE ? (u.hash.slice(1) || 'home') : u.pathname);
async function fetchView(u) {
  const k = keyOf(u); if (store.has(k)) return store.get(k);
  if (INLINE) { const t = $(`template[data-view="${CSS.escape(k)}"]`) || $('template[data-view="home"]'); const v = { html: t.innerHTML, title: t.dataset.title, name: t.dataset.view }; store.set(k, v); return v; }
  const r = await fetch(u.pathname); if (!r.ok) throw new Error(r.status); const doc = new DOMParser().parseFromString(await r.text(), 'text/html'), m = $('#view', doc); if (!m) throw new Error('not part of this site');
  const v = { html: m.innerHTML, title: doc.title, name: m.dataset.view }; store.set(k, v); return v;
}
function mark() { const here = INLINE ? '#' + (location.hash.slice(1) || 'home') : location.pathname; $$('header nav a').forEach((a) => { const h = INLINE ? a.hash : a.pathname; a.toggleAttribute('aria-current', h === here || !!(a.dataset.root && !INLINE && here.startsWith(h))); }); }
async function goTo(u, push = true, y = 0) {
  const id = ++busy; let v; root.classList.add('moving'); leaving = true; ui(-9);
  try { [v] = await Promise.all([fetchView(u), new Promise((r) => setTimeout(r, calm ? 0 : 240))]); } catch { location.href = u.href; return; }
  if (id !== busy) return; if (push) { scrolls.set(keyOf(new URL(location.href)), scrollY); history.pushState({}, '', u.href); }
  const el = $('#view'); el.innerHTML = v.html; el.dataset.view = v.name; root.dataset.view = v.name; document.title = v.title; mark();
  const a = !INLINE && u.hash ? document.getElementById(u.hash.slice(1)) : null; scrollTo({ top: a ? a.getBoundingClientRect().top + scrollY : y, behavior: 'instant' });
  readView(); gl?.enter(); setTimeout(() => { if (id !== busy) return; leaving = false; root.classList.remove('moving'); const h = $('#view h1, #view h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } if (!gl) ui(scrollP()); }, gl && !calm ? 720 : 0);
}
const inside = (a) => { if (a.target || a.hasAttribute('download') || a.origin !== location.origin) return false; return INLINE ? a.getAttribute('href').startsWith('#') && !!$(`template[data-view="${CSS.escape(a.hash.slice(1) || 'home')}"]`) : a.pathname.startsWith(BASE); };
const BASE = root.dataset.base || '/';
document.addEventListener('click', (e) => { const a = e.target.closest('a[href]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button || !inside(a)) return; const u = new URL(a.href); if (!INLINE && u.pathname === location.pathname && u.hash) return; e.preventDefault(); menu.open && menu.close(); if (keyOf(u) === keyOf(new URL(location.href))) { V.n && jumpTo(0); return; } goTo(u); });
document.addEventListener('pointerover', (e) => { const a = e.target.closest?.('a[href]'); if (a && !INLINE && inside(a)) fetchView(new URL(a.href)).catch(() => {}); });
history.scrollRestoration = 'manual'; addEventListener('popstate', () => { const u = new URL(location.href); goTo(u, false, scrolls.get(keyOf(u)) || 0); });
const menu = $('#menu'); $('#menu-open').addEventListener('click', () => menu.showModal()); $('#menu-close').addEventListener('click', () => menu.close());

// the index page: pointing at a title makes the dust build that object
let picked = -1;
function bindIndex() {
  picked = -1; const rows = $$('#view .index a'); if (!rows.length) return;
  const pick = (i) => { if (i === picked) return; picked = i; rows.forEach((r, k) => r.classList.toggle('sel', k === i)); const d = rows[i].dataset; V.S[0] = { ...V.S[0], shape: d.shape, jar: JAR.test(d.shape) ? 1 : 0, shot: nums(d.shot, [.4, .16, 7.4, 0, 0, 0, 0]), shot2: null }; V.S[0].shot2 = V.S[0].shot; gl?.show(V.S[0]); };
  rows.forEach((r, i) => { r.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && pick(i)); r.addEventListener('focus', () => pick(i)); });
  const near = () => { if (!V.list || !rows[0].isConnected) return; const c = innerHeight * (tall() ? .72 : .5); let b = 0, m = 1e9; rows.forEach((r, i) => { const q = r.getBoundingClientRect(), z = Math.abs(q.top + q.height / 2 - c); if (z < m) { m = z; b = i; } }); pick(b); };
  let t = 0; addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(near, 60); }, { passive: true }); picked = 0; rows[0].classList.add('sel'); V.S[0].shape = rows[0].dataset.shape; V.S[0].jar = JAR.test(V.S[0].shape) ? 1 : 0;
}

// ------------------------------------------------------------------ 3D
function start() {
  const canvas = $('#gl'), mobile = matchMedia('(max-width: 820px)').matches || matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }), ctx = renderer.getContext(), info = ctx.getExtension('WEBGL_debug_renderer_info'), gpu = info ? ctx.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
  const weak = /SwiftShader|llvmpipe|Basic Render|Mali-4|Adreno \(TM\) [345]|Intel.*(HD|UHD) Graphics/i.test(gpu), lv = params.has('q') ? +params.get('q') : mobile || weak ? 1 : 2;
  const tier = [{ size: 180, dpr: 1, mirror: true }, { size: 290, dpr: 1.5, mirror: false }, { size: 470, dpr: 1.75, mirror: true }][lv];
  renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setClearColor(0x000000, 1);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .08, 260), stage = makeStage(scene, tier), grains = makeGrains(renderer, scene, tier.size), items = new Map();
  const still = { px: 0, py: 0, dpx: 0, dpy: 0, vel: 0, dt: 0, ex: 0, cam, front() {} };

  // building an object takes a moment, so it is done in small slices unless it is needed right now
  const jobs = new Map();
  function* build(name) {
    const u = { uDis: { value: 0 }, uInv: { value: new THREE.Matrix4() }, uAx: { value: new THREE.Vector4(0, 1, 0, 0) }, uRg: { value: new THREE.Vector2(-1, 2) } }, [kind, arg] = name.split(':');
    const m = kind === 'text' ? text(arg) : kind === 'news' ? sheet(arg) : kind === 'screen' ? screen(arg, tools(u)) : kind === 'papers' ? wall() : MODELS[name](u), h = new THREE.Group(); h.add(m.group); h.scale.setScalar(m.scale || 1); m.update?.(0, still); h.updateMatrixWorld(true); yield;
    const c = yield* bake(m, grains.N, 11 + name.length), md = new Float32Array(4 * 4 * ROWS), it = { name, model: m, holder: h, u, nodes: c.nodes, tex: grains.tex(c.pos), nor: grains.tex(c.nor, THREE.UnsignedByteType), md, mt: grains.tex(md, THREE.FloatType, 4, ROWS), area: c.area, track: m.track || m.group, spin: 0, front: 1 };
    u.uAx.value.set(...(m.ax === 'r' ? [0, 0, 0, 1] : [...(m.ax || [0, 1, 0]), 0])); u.uRg.value.set(c.lo, Math.max(.01, c.hi - c.lo)); it.st = m.stream ? m.stream.p.flatMap((p) => Array.from({ length: 6 }, (_, i) => p.slice(i * 4, i * 4 + 4))) : null;
    h.traverse((o) => { if (o.isMesh) { o.renderOrder = -20; o.frustumCulled = false; } if (o.isSprite || o.material?.wireframe || (o.isMesh && o.userData.skip && o.material.colorWrite)) o.visible = false; }); h.visible = false; scene.add(h); items.set(name, it); jobs.delete(name); return it;
  }
  const make = (name) => { if (items.has(name)) return items.get(name); const g = jobs.get(name) || build(name); let r; do r = g.next(); while (!r.done); return r.value; };
  const slice = (name, ms = 5) => { if (items.has(name)) return true; let g = jobs.get(name); if (!g) jobs.set(name, g = build(name)); const t = performance.now(); let r; do r = g.next(); while (!r.done && performance.now() - t < ms); return r.done; };
  function upload(it) { it.nodes.forEach((o, i) => o.matrixWorld.toArray(it.md, i * 16)); it.mt.needsUpdate = true; }
  const setStream = (it, arr, info, on) => { const st = it.st; if (st) st.forEach((v, i) => arr[i].set(...v)); info.set(it.model.stream?.speed || 0, on, 0, 0); };

  const comp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 0 })); comp.addPass(new RenderPass(scene, cam));
  const glass = makeJar(); class JarPass extends Pass { constructor() { super(); this.q = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null } }, vertexShader: 'varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v; uniform sampler2D t; void main(){ gl_FragColor=texture2D(t,v); }' })); }
    render(r, w, rd) { this.q.material.uniforms.t.value = rd.texture; r.setRenderTarget(w); this.q.render(r); glass.U.tDiffuse.value = rd.texture; const a = r.autoClear; r.autoClear = false; r.render(glass.scene, cam); r.autoClear = a; } }
  const jarPass = new JarPass(); comp.addPass(jarPass);
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .2, .36, .7); comp.addPass(bloom);
  const lens = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uV: { value: 0 }, uTime: { value: 0 }, uC: { value: new THREE.Vector2(.5, .5) }, uFade: { value: 0 }, uFlash: { value: 0 }, uWave: { value: new THREE.Vector2(0, 0) }, uAsp: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 v; uniform sampler2D tDiffuse; uniform float uV,uTime,uFade,uFlash; uniform vec2 uC,uWave; uniform float uAsp; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec2 v0=v; vec2 dd=(v-uC)*vec2(uAsp,1.); float rr=length(dd); float wq=(rr-uWave.x)*9.; float wv=exp(-wq*wq)*uWave.y; vec2 v=v0-normalize(dd+1e-5)/vec2(uAsp,1.)*wv*sin((rr-uWave.x)*34.)*.035; vec2 d=v-uC; float r=dot(d,d); vec3 c=vec3(0.); float ca=.0035*r+abs(uV)*.006; if(abs(uV)>.012){ for(int i=0;i<9;i++){ float s=(float(i)+h(v+uTime))/9.; vec2 o=d*r*uV*s*1.1; c+=vec3(texture2D(tDiffuse,v-o-d*ca).r,texture2D(tDiffuse,v-o).g,texture2D(tDiffuse,v-o+d*ca).b); } c/=9.; } else c=vec3(texture2D(tDiffuse,v-d*ca).r,texture2D(tDiffuse,v).g,texture2D(tDiffuse,v+d*ca).b);
        c*=1.-.3*smoothstep(.12,.75,dot(v-.5,v-.5)*1.5); c*=1.+uFlash; c=c/(1.+max(max(c.r,max(c.g,c.b))-.72,0.)*.75); { float l=max(c.r,max(c.g,c.b)); c*=mix(.12,1.,smoothstep(.0,.075,l)); } c=mix(vec3(.0002,.0004,.001),c,uFade); c+=vec3(.02,.09,.35)*wv*.10; c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); c+=(h(v*917.+fract(uTime))-.5)*.02; gl_FragColor=vec4(c,1.); }` }); comp.addPass(lens);

  let W = 1, H = 1, dpr = 1, cap = tier.dpr; const resize = () => { W = innerWidth; H = innerHeight; dpr = TEST ? 1 : Math.min(devicePixelRatio || 1, cap); renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); comp.setPixelRatio(dpr); comp.setSize(W, H); bloom.setSize(W * dpr / 2, H * dpr / 2); cam.aspect = W / H; lens.uniforms.uAsp.value = W / H; }; resize(); addEventListener('resize', resize);
  const ptr = { x: 0, y: 0, sx: 0, sy: 0, lx: 0, ly: 0, on: false, drag: false, turn: 0, tilt: 0, vt: 0, w: new THREE.Vector3(0, 0, 99), v: new THREE.Vector3() };
  addEventListener('pointermove', (e) => { ptr.x = e.clientX / W * 2 - 1; ptr.y = -(e.clientY / H * 2 - 1); ptr.on = true; if (ptr.drag) { ptr.vt = (e.clientX - ptr.cx) * .008; ptr.turn += ptr.vt; ptr.tilt = clamp(ptr.tilt + (e.clientY - ptr.cy) * .004, -.6, .6); ptr.cx = e.clientX; ptr.cy = e.clientY; } }, { passive: true });
  addEventListener('pointerdown', (e) => { if (e.target.closest('a,button,dialog,p,h1,h2,li')) return; ptr.drag = true; ptr.cx = e.clientX; ptr.cy = e.clientY; root.classList.add('drag'); }); const up = () => { ptr.drag = false; root.classList.remove('drag'); }; addEventListener('pointerup', up); addEventListener('pointercancel', up);

  const sound = makeSound($('#sound')); let P = 0, vel = 0, jump = null, time = 0, intro = TEST ? 1 : 0, travel = 0, detailX = 0, lx = 0, ly = 0, ringT = 9, flash = 0, lastB = null, sweep = 0, jarY = 1, S2off = false;
  const C = new Float32Array(7), ray = new THREE.Raycaster(), plane = new THREE.Plane(), pt = new THREE.Vector3(), nd = new THREE.Vector2(), tgt = new THREE.Vector3(), tmp = new THREE.Vector3(), lines = $('#lines');
  const shotAt = (s, loc) => { const k = ease(clamp((loc + .1) / .55)); return s.shot.map((v, i) => mix(v, s.shot2[i], k)); };
  const freeze = () => { const s = current(); return { ...s, shot: [...C], shot2: [...C] }; };
  const current = () => (jump ? jump.b : V.S[clamp(P - Math.floor(P) < .6 ? Math.floor(P) : Math.floor(P) + 1, 0, V.n - 1)] || V.S[0]);
  let stay = null;                                 // what is on stage while a page is being swapped
  const begin = (b, len) => { const a = stay || freeze(); stay = null; make(b.shape); jump = { a, b, s: 0, len }; };
  gl = { items, make, grains, renderer, info: () => ({ gpu, lv, N: grains.N }), hold() { stay = freeze(); }, enter() { P = scrollP(); const k = clamp(Math.round(P), 0, V.n - 1); begin(V.S[k], 2.1); warmSoon(); }, show(s) { stay ??= freeze(); begin(s, 1.25); } };
  jumpTo = (i) => { if (Math.abs(P - i) < .02 && !jump) return; const a = freeze(); scrollTo({ top: V.tops[i], behavior: 'instant' }); P = i; stay = a; begin(V.S[i], 2); ui(P); };

  function frame(dt) {
    time += dt; if (intro < 1) intro = Math.min(1, intro + dt / 2.8); const tp = scrollP(), old = P; if (!jump) { const d = tp - P; P = Math.abs(d) > 2.5 || calm ? tp : P + d * (1 - Math.exp(-dt * 5.2)); if (Math.abs(d) < 1e-4) P = tp; } else P = tp;
    vel += (clamp((P - old) / Math.max(dt, .001), -3, 3) * (jump ? 0 : 1) - vel) * .16;
    let A, B, f, la, lb; if (jump) { jump.s = Math.min(1, jump.s + dt / jump.len * (calm ? 9 : 1)); A = jump.a; B = jump.b; f = jump.s; la = 0; lb = 0; if (jump.s >= 1) jump = null; } else { const k = clamp(Math.floor(P), 0, V.n - 1); A = V.S[k]; B = V.S[Math.min(V.n - 1, k + 1)]; f = P - k; la = f; lb = f - 1; if (A === B) f = 0; }
    const IA = make(A.shape), IB = make(B.shape), morph = IA !== IB, J = !!jump || la === 0 && lb === 0 && A !== B, T = clamp(J ? (f - .02) / .96 : (f - .3) / .64), et = J ? ease2(f) : ease2((f - .26) / .7), arc = calm ? 0 : Math.sin(Math.PI * et) * (morph ? 1 : .0);
    if (B !== lastB) { lastB = B; }
    // camera: each scene has a start and an end shot; between objects it dives through the dust
    const sa = J ? A.shot : shotAt(A, la), sb = J ? B.shot : shotAt(B, lb); for (let i = 0; i < 7; i++) C[i] = mix(sa[i], sb[i], et);
    const ex0 = mix(A.ex, B.ex, et); ptr.sx += (ptr.x - ptr.sx) * .05; ptr.sy += (ptr.y - ptr.sy) * .05; const px = calm ? 0 : ptr.sx, py = calm ? 0 : ptr.sy, asp = W / H, tl = asp < .8, dir = B.mode % 2 ? 1 : -1;
    const az = C[0] + px * .09 + arc * .5 * dir + (calm ? 0 : Math.sin(time * .13) * .025), el = C[1] + py * -.045 + arc * .1, zoom = tl ? 1.72 : 1 + Math.max(0, 1.7 - asp) * .55, wide = clamp((C[2] - 4.6) / 1.6) * (1 - clamp((C[2] - 7.8) / 2) * .75), dist = C[2] * (1 + .26 * wide) * mix(zoom, 1, clamp((3.6 - C[2]) / 2)) * (1 - arc * .3) * (tl ? 1 + .32 * ex0 : 1) * (1 + (1 - ease2(intro)) * .5);
    tgt.set(C[3], C[4] - .34 * wide * (tl ? .4 : 1), C[5]).multiplyScalar(1 - arc * .4); cam.position.set(Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist).add(tgt); cam.up.set(0, 1, 0); cam.lookAt(tgt); cam.rotateZ(C[6] + arc * .16 * dir); cam.fov = 32 + arc * 9 + Math.min(5, Math.abs(vel) * 2);
    const sx = mix(A.side, B.side, et); lx += ((tl ? 0 : sx * (V.list ? .2 : .125)) - lx) * (TEST ? 1 : .1); const lift = mix(A.lift, B.lift, et); ly += ((tl ? (A.side || B.side ? .17 * Math.abs(sx) : 0) + lift * 1.6 : lift) - ly) * (TEST ? 1 : .1); cam.setViewOffset(W, H, -lx * W, ly * H, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); lens.uniforms.uC.value.set(.5 + lx, .5 + ly);

    // objects: only their hiding surfaces are drawn; the grains do the rest
    if (!ptr.drag) { ptr.vt *= .94; ptr.turn = ptr.turn * .988 + ptr.vt; ptr.tilt *= .97; }
    const da = morph ? 1 - ease(T / .1) : 1, db = morph ? clamp((T - .56) / .42) : 1, ex = mix(A.ex, B.ex, et);
    items.forEach((it) => { const dis = it === IB ? db : it === IA ? da : 0; it.u.uDis.value = dis; it.holder.visible = dis > .002 && intro > .9 || TEST && dis > .002; if (it !== IA && it !== IB) return;
      const m = it.model; it.spin += dt * (m.spin || 0) * (calm ? 0 : 1); const stone = it.name === 'boulder' || it.name === 'stone3';
      if (m.fit) { const vw = 2 * Math.tan(16 * Math.PI / 180) * 8.8 * zoom * asp; it.holder.scale.setScalar(vw * (tl ? .86 : .72)); it.holder.position.y = tl ? .5 : .12; it.holder.rotation.set(-py * .05, px * .07, 0); it.fitS = vw; }
      else { it.holder.rotation.set(ptr.tilt * .6, it.spin + ptr.turn + (calm ? 0 : Math.sin(time * .2) * .05), 0); if (stone) m.group.children[0].rotation.z = -travel * .3 * (it.name === 'stone3' ? -1 : 1); }
      const e = !morph ? ex : it === IA ? A.ex : B.ex; it.ex = (it.ex ?? e) + (e - (it.ex ?? e)) * (TEST ? 1 : .09);
      m.update?.(calm ? 0 : time, { px, py, dpx: calm ? 0 : clamp(ptr.sx - ptr.lx, -.2, .2), dpy: calm ? 0 : clamp(ptr.sy - ptr.ly, -.2, .2), vel: vel + (jump ? .4 : 0), dt, ex: it.ex, cam, roll: travel, front: (v) => { it.front += (v - it.front) * .06; } }); it.holder.updateMatrixWorld(true); it.u.uInv.value.copy(it.track.matrixWorld).invert(); upload(it); });
    ptr.lx = ptr.sx; ptr.ly = ptr.sy; travel += (P - old) * 3 * (jump ? 0 : 1) + dt * .05 + (jump ? dt * 1.6 * Math.sin(Math.PI * f) : 0);

    // the grains
    const G = grains.uni; G.tA.value = IA.tex; G.tB.value = IB.tex; G.tNA.value = IA.nor; G.tNB.value = IB.nor; G.tMA.value = IA.mt; G.tMB.value = IB.mt; G.uIB.value.copy(IB.u.uInv.value); setStream(IA, G.uStA.value, G.uSiA.value, 1 - (IA.ex || 0)); setStream(IB, G.uStB.value, G.uSiB.value, 1 - (IB.ex || 0));
    G.uT.value = morph ? T : 0; G.uAx.value.copy(IB.u.uAx.value); G.uRg.value.copy(IB.u.uRg.value); G.uMode.value = B.mode; G.uDive.value = calm ? 0 : arc; G.uTime.value = time; G.uKick.value = Math.min(.6, Math.max(0, Math.abs(vel) - .6) * .2);
    cam.getWorldDirection(plane.normal); plane.constant = 0; nd.set(ptr.x, ptr.y); ray.setFromCamera(nd, cam); if (ptr.on && !calm && ray.ray.intersectPlane(plane, pt)) { if (ptr.w.z > 90) ptr.w.copy(pt); ptr.v.copy(pt).sub(ptr.w).divideScalar(Math.max(dt, .004)).clampLength(0, 9); ptr.w.copy(pt); tmp.copy(pt).addScaledVector(plane.normal, -1.1); }
    G.uP.value.copy(ptr.w); G.uPV.value.lerp(ptr.v, .3); ptr.v.multiplyScalar(.6); G.uPush.value = ptr.drag ? 0 : dist < 5 ? .45 : .8; stage.U.uP.value.copy(ptr.w);
    const D = grains.draw, px1 = H * dpr / (2 * Math.tan(cam.fov * Math.PI / 360)), sweep = (1 - ease(morph ? T : 1)) * 2.4 + Math.sin(time * .17) * .18;
    D.uKey.value.set(-.52, .74, .42).applyAxisAngle(THREE.Object3D.DEFAULT_UP, az * .55 + Math.sin(time * .11) * .15).normalize(); D.uRim.value.set(Math.cos(sweep + .55) * .9, .35, -Math.sin(sweep + .75)).applyAxisAngle(THREE.Object3D.DEFAULT_UP, az).normalize(); D.uTorch.value += ((ptr.on ? .7 : 0) - D.uTorch.value) * .04;
    // beads are sized so that together they just cover the surface they stand for
    const rad = (it) => { const m = it.model, sc = m.fit ? it.holder.scale.x : m.scale || 1; return .86 * sc * Math.sqrt(it.area / grains.N) * (m.bead || 1); };
    D.uRad.value = Math.min(.034, mix(rad(IA), rad(IB), morph ? ease((T - .3) / .5) : 0)); D.uPx.value = px1; D.uMin.value = 1.5 * Math.max(1, dpr * .85); D.uFrontA.value = morph && T < .5 || !morph ? IA.front : IB.front; D.uAir.value = calm ? 0 : 1; grains.step(Math.min(dt, 1 / 40));

    // the room
    const S = stage.U; S.uTime.value = time; S.uTurn.value = -(IB.spin || 0) - ptr.turn - travel * .12; S.uFloor.value = mix(A.floor, B.floor, et); stage.dome.position.copy(cam.position); stage.update(calm ? 0 : time); const rt = morph ? clamp((T - .5) / .5) : 1; S.uRing.value = rt * 10; S.uAmp.value = morph && T > .5 ? (1 - rt) * 1.6 : 0; S.uShade.value = morph ? 1 - .75 * Math.sin(Math.PI * T) : 1; S.uSeam.value = (.85 + .15 * Math.sin(time * .5)) * mix(A.seam, B.seam, et) + arc * .5;
    flash = morph && !calm ? Math.exp(-Math.pow((T - .97) * 26, 2)) * .12 : 0; lens.uniforms.uFlash.value = flash; bloom.strength = .2 + arc * .16; lens.uniforms.uWave.value.set(rt * 1.15, morph && T > .5 && !calm ? (1 - rt) * 1.1 : 0);
    // the jar comes down over a finished object and lifts away before it opens or changes
    const js = (s) => (s.jar && s.ex < .05 && s.shot[2] > 5.4 ? 1 : 0), jw = morph ? (T < .5 ? js(A) * (1 - ease(T / .16)) : js(B) * ease((T - .84) / .16)) : mix(js(A), js(B), et); jarY += ((1 - jw) - jarY) * (TEST ? 1 : .07); glass.jar.position.y = jarY * 5.2; jarPass.enabled = jarY < .985 && intro > .98 && !calm; glass.U.uOn.value = 1; glass.U.uTime.value = time;
    grains.mir.visible = tier.mirror && !S2off; lens.uniforms.uV.value = calm ? 0 : clamp(vel * .35 + arc * (jump ? .5 : .3), -.8, .8); lens.uniforms.uTime.value = time % 50; lens.uniforms.uFade.value = ease(intro * 1.8); sound.update({ stars: 1 - S.uFloor.value * .7 }, vel + arc, T, dt);

    // callouts pinned to parts
    let path = ''; const near = !jump && !leaving; V.S.forEach((s, i) => { if (!s.marks.length) return; const on = near && Math.abs(P - i - .12) < .34 && root.classList.contains('live') | TEST; const it = items.get(s.shape); s.marks.forEach((m) => { m.li.classList.toggle('show', !!on); if (!on || !it) return; tmp.copy(m.p); it.track.localToWorld(tmp).project(cam); const x = (tmp.x * .5 + .5) * W, y = (-.5 * tmp.y + .5) * H, k = tl ? .55 : 1, ex = clamp(x + m.d[0] * k, 14, W - 14), ey = clamp(y + m.d[1] * k, 70, H - 40), r = m.d[0] >= 0; m.li.style.transform = `translate(${ex.toFixed(1)}px,${ey.toFixed(1)}px) translate(${r ? '0' : '-100%'},-135%)`; const bx = ex - (r ? 1 : -1) * Math.min(26, Math.abs(ex - x) * .5), lw = m.li.offsetWidth; path += `M${x.toFixed(1)} ${y.toFixed(1)}L${bx.toFixed(1)} ${ey.toFixed(1)}L${(ex + (r ? lw : -lw)).toFixed(1)} ${ey.toFixed(1)}M${(x - 2.5).toFixed(1)} ${y.toFixed(1)}a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0`; }); }); if (path !== frame.p) { frame.p = path; lines.setAttribute('d', path || 'M0 0'); }
  }
  const draw = () => comp.render(), idle = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 1500 }) : (f) => setTimeout(f, 60);
  let warming = 0; const warmSoon = () => { clearTimeout(warming); warming = setTimeout(() => idle(warm), 2600); };
  const warm = () => { const want = [...V.S.map((s) => s.shape), ...$$('#view [data-shape]').map((a) => a.dataset.shape)].find((s) => s && !items.has(s)); if (!want) { window.__u.done = true; return; } if (jump) return warmSoon(); slice(want, 4); setTimeout(warm, 12); };
  addEventListener('scroll', () => settle(), { passive: true }); let idleT = 0, touching = false; addEventListener('touchstart', () => { touching = true; }, { passive: true }); addEventListener('touchend', () => { touching = false; settle(); }, { passive: true });
  const settle = () => { clearTimeout(idleT); if (calm || TEST || V.list) return; idleT = setTimeout(() => { const y = scrollP(), k = Math.floor(y), q = y - k; if (touching || jump || menu.open || leaving || q < .44 || q > .985 || !V.secs[k + 1] || V.secs[k].classList.contains('flow')) return; scrollTo({ top: q < .55 ? V.tops[k] : V.tops[k + 1], behavior: 'smooth' }); }, 700); };

  window.__u = Object.assign(gl, { shot(p, steps = 60, o = {}) { jump = null; stay = null; intro = 1; P = p; time = o.time ?? 4; const k = Math.floor(p), y = V.tops[k] + (p % 1) * ((V.tops[k + 1] ?? V.tops[k]) - V.tops[k]); scrollTo({ top: y, behavior: 'instant' }); for (let i = 0; i < steps; i++) { frame(1 / 40); vel = 0; P = p; } ui(p); draw(); return V.n; }, jumpShot(from, to, s, steps = 50) { jump = null; P = from; frame(1 / 40); begin(V.S[to], 1e6); jump.s = 0; const j = jump; for (let i = 0; i < steps; i++) { j.s = s * (i + 1) / steps; frame(1 / 40); } draw(); jump = null; }, V });
  P = scrollP(); make(V.S[clamp(Math.floor(P), 0, V.n - 1)].shape); make(V.S[Math.min(V.n - 1, Math.floor(P) + 1)].shape);
  if (TEST) { root.classList.add('gl', 'live'); ui(P); return; }
  root.classList.add('gl'); let last = performance.now(), acc = 0, cnt = 0, tried = 0, ema = 0, lifted = false; frame(.001);
  const lensScene = new THREE.Scene(); lensScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lens.material));
  const lift = () => { if (lifted) return; lifted = true; window.__u.ready = performance.now(); last = performance.now(); renderer.setAnimationLoop(tick); requestAnimationFrame(() => requestAnimationFrame(() => { root.classList.add('live'); $$('#view .on .mono').forEach(decode); })); warmSoon(); };
  Promise.all([[scene, cam], [grains.simScene, grains.simCam], [lensScene, cam]].map(([s, c]) => (renderer.compileAsync ? renderer.compileAsync(s, c) : Promise.resolve()))).then(lift, lift);
  function tick(now) { const raw = now - last, dt = clamp(raw / 1000, .001, .05); last = now; if (document.hidden) return; frame(dt); draw(); ui(P); ema = ema ? ema * .95 + raw * .05 : raw; window.__u.ms = ema; if (raw < 200 && window.__u.done) { acc += raw; cnt++; }
    if (cnt === 90) { const ms = acc / 90; acc = cnt = 0; if (ms > 24 && tried < 4) { tried++; if (tried === 1) { cap = 1; S2off = true; resize(); } else if (tried === 2) { grains.pts.geometry.setDrawRange(0, grains.N * .6 | 0); } else if (tried === 3) bloom.enabled = false; else { cap = .75; resize(); } } } }
  canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); root.classList.remove('gl', 'live'); root.classList.add('nogl'); });
}
async function boot() {
  if (INLINE) { const v = await fetchView(new URL(location.href)); $('#view').innerHTML = v.html; $('#view').dataset.view = v.name; document.title = v.title; } root.dataset.view = $('#view').dataset.view; mark(); readView();
  try { await Promise.race([Promise.all([document.fonts.load('500 200px Tektur', 'SwastikPatnaik'), document.fonts.load('400 20px Lexend', 'a'), ...['800 90px "Playfair Display"', '400 90px UnifrakturMaguntia', '500 20px "Martian Mono"'].map((f) => document.fonts.load(f, 'The Uphill Gazette'))]), new Promise((r) => setTimeout(r, 3500))]); } catch { /* fall back to a system face */ } measure();
  if (location.hash && !INLINE) { const a = document.getElementById(location.hash.slice(1)); if (a) scrollTo({ top: a.getBoundingClientRect().top + scrollY, behavior: 'instant' }); }
  try { start(); } catch (err) { console.error(err); gl = null; root.classList.add('nogl'); const f = () => { ui(scrollP()); requestAnimationFrame(f); }; f(); }
}
boot();
