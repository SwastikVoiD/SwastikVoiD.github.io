import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { BUILD, samplePoints } from './models.js';
import { ENV, blend, makeWorld } from './world.js';
import { makeGrains } from './particles.js';
import { makeSound } from './sound.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const root = document.documentElement, params = new URLSearchParams(location.search), TEST = params.has('test');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const secs = $$('.scene'), n = secs.length;

// ------------------------------------------------------------------ page parts that work without 3D
const sheet = $('#sheet'), menu = $('#menu'), body = $('#sheet-body');
let tops = [], jumpTo = (i) => { scrollTo({ top: tops[i], behavior: calm ? 'auto' : 'smooth' }); };
const measure = () => { tops = secs.map((s) => s.offsetTop); };
measure(); addEventListener('resize', measure); addEventListener('load', measure);
let open = -1, detail = 0;
function openSheet(i) {
  const more = $('.more', secs[i]); if (!more) return;
  open = i; body.innerHTML = more.innerHTML; body.scrollTop = 0; if (!sheet.open) sheet.showModal(); root.classList.add('reading');
  const list = secs.map((s, k) => ($('.more', s) ? k : -1)).filter((k) => k >= 0), at = list.indexOf(i);
  [['#prev', -1], ['#next', 1]].forEach(([q, d]) => { const t = list[(at + d + list.length) % list.length], b = $(q); b.dataset.i = t; $('span', b).textContent = $('h2', secs[t]).textContent; });
}
$$('[data-open]').forEach((b) => b.addEventListener('click', () => openSheet(secs.indexOf(b.closest('.scene')))));
$$('#prev,#next').forEach((b) => b.addEventListener('click', () => { const i = +b.dataset.i; jumpTo(i); openSheet(i); }));
sheet.addEventListener('close', () => { root.classList.remove('reading'); open = -1; });
$('#sheet-close').addEventListener('click', () => sheet.close());
$('#menu-open').addEventListener('click', () => menu.showModal());
$('#menu-close').addEventListener('click', () => menu.close());
menu.addEventListener('click', (e) => { const a = e.target.closest('a[data-to]'); if (!a) return; e.preventDefault(); menu.close(); go(a.dataset.to); });
const go = (id) => { const i = secs.findIndex((s) => s.id === id); if (i >= 0) { jumpTo(i); history.replaceState(null, '', '#' + id); } };
$$('[data-go]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); go(a.dataset.go); }));

// the hill at the bottom: a map of the climb and the fall. The stone on it is you.
const hill = $('#hill'), hs = secs.map((s) => +s.dataset.h);
const hy = (x) => { const k = clamp(Math.floor(x), 0, n - 2); return hs[k] + (hs[k + 1] - hs[k]) * ease(x - k); };
{ let d = ''; for (let i = 0; i <= 240; i++) { const x = (i / 240) * (n - 1); d += `${i ? 'L' : 'M'}${(x / (n - 1) * 100).toFixed(2)} ${(100 - hy(x) * 100).toFixed(2)}`; }
  $('svg', hill).innerHTML = `<path d="${d}" vector-effect="non-scaling-stroke"/>`;
  secs.forEach((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.style.left = i / (n - 1) * 100 + '%'; b.style.top = 100 - hs[i] * 100 + '%'; b.innerHTML = `<span>${s.dataset.name}</span>`; b.addEventListener('click', () => jumpTo(i)); hill.append(b); }); }
const dot = $('#stone'), alt = $('#alt'), ticks = $$('button', hill);
let shown = -1;
function ui(P) {
  const k = clamp(Math.round(P - .12), 0, n - 1);
  dot.style.left = P / (n - 1) * 100 + '%'; dot.style.top = 100 - hy(P) * 100 + '%'; dot.style.setProperty('--r', P * 220 * (P > n - 1 - secs.filter((s) => s.dataset.fall).length ? -1 : 1) + 'deg');
  secs.forEach((s, i) => s.classList.toggle('on', P > i - .13 && P < i + .41));
  if (k !== shown) { shown = k; alt.textContent = secs[k].dataset.alt; ticks.forEach((b, i) => b.toggleAttribute('aria-current', i === k)); root.dataset.scene = secs[k].dataset.shape; }
}
const scrollP = () => { const y = scrollY + 1; let k = 0; while (k < n - 2 && y >= tops[k + 1]) k++; return clamp(k + (y - tops[k]) / Math.max(1, tops[k + 1] - tops[k]), 0, n - 1); };

// ------------------------------------------------------------------ 3D
function start() {
  const canvas = $('#gl'), mobile = matchMedia('(max-width: 820px)').matches || matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'), gpu = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
  const weak = /SwiftShader|llvmpipe|Basic Render|Mali-4|Adreno \(TM\) [345]|Intel.*(HD|UHD) Graphics/i.test(gpu);
  const lv = params.has('q') ? +params.get('q') : mobile ? 1 : weak ? 1 : 2;
  const tier = [{ size: 128, terrain: 90, tufts: 8, dpr: 1, msaa: 0, shadow: 0 }, { size: 176, terrain: 130, tufts: 10, dpr: 1.5, msaa: 2, shadow: 0 }, { size: 320, terrain: 220, tufts: 16, dpr: 1.75, msaa: 4, shadow: 1024 }][lv];
  renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.shadowMap.enabled = !!tier.shadow; renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, .1, 700);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .03).texture;
  const key = new THREE.DirectionalLight(0xffffff, 3), rim = new THREE.DirectionalLight(0xffffff, 2), hemi = new THREE.HemisphereLight(0xffffff, 0x222222, .6);
  scene.add(key, rim, hemi, key.target, rim.target);
  if (tier.shadow) { key.castShadow = true; key.shadow.mapSize.set(tier.shadow, tier.shadow); const c = key.shadow.camera; c.left = c.bottom = -2.8; c.right = c.top = 2.8; c.near = 2; c.far = 18; key.shadow.bias = -.0006; key.shadow.normalBias = .025; }
  const world = makeWorld(scene, tier), grains = makeGrains(renderer, scene, tier.size);

  // objects are built when needed, nearest first, so the page opens fast
  const items = secs.map((s, i) => ({ name: s.dataset.shape, i, env: ENV[s.dataset.shape], ready: false }));
  const uTime = { value: 0 };
  function make(it) {
    if (it.ready) return it; it.ready = true;
    const u = { uDis: { value: 0 }, uGlow: { value: it.env.glow.clone() }, uTime }; it.u = u;
    const m = BUILD[it.name](u), h = new THREE.Group(); it.model = m; it.holder = h; h.add(m.group); h.scale.setScalar(m.scale || 1); h.updateMatrixWorld(true);
    it.tex = grains.tex(samplePoints(m, grains.N, 11 + it.i));
    if (tier.shadow) h.traverse((o) => { if (o.isMesh && !o.userData.skip) { o.castShadow = o.receiveShadow = true; } });
    h.traverse((o) => { if (o.isInstancedMesh) o.frustumCulled = false; });
    h.visible = false; scene.add(h); it.spin = 0; it.track = m.track || m.group; return it;
  }

  // post: bloom, then one pass for lens effects, tone and grain
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: tier.msaa });
  const comp = new EffectComposer(renderer, target); comp.addPass(new RenderPass(scene, cam));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .3, .75, 1.02); comp.addPass(bloom);
  const lens = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uV: { value: 0 }, uTime: { value: 0 }, uC: { value: new THREE.Vector2(.5, .5) }, uFade: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 v; uniform sampler2D tDiffuse; uniform float uV,uTime,uFade; uniform vec2 uC;
      vec3 tone(vec3 c){ float x=min(c.r,min(c.g,c.b)); float o=x<.08?x-6.25*x*x:.04; c-=o; float p=max(c.r,max(c.g,c.b)); if(p<.76) return c; float d=.24; float q=1.-d*d/(p+d-.76); c*=q/p; float g=1.-1./(.15*(p-q)+1.); return mix(c,vec3(q),g); }
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec2 d=v-uC; float r=dot(d,d); float k=.0012+abs(uV)*.03; vec3 c=vec3(0.); float w=0.;
        if(abs(uV)>.012){ for(int i=0;i<8;i++){ float s=(float(i)+h(v+uTime))/8.; vec2 o=d*r*uV*s*1.1; c+=vec3(texture2D(tDiffuse,v-o-d*k*r*2.).r,texture2D(tDiffuse,v-o).g,texture2D(tDiffuse,v-o+d*k*r*2.).b); w+=1.; } c/=w; }
        else c=vec3(texture2D(tDiffuse,v-d*k*r*2.).r,texture2D(tDiffuse,v).g,texture2D(tDiffuse,v+d*k*r*2.).b);
        c*=1.-.42*smoothstep(.12,.75,dot(v-.5,v-.5)*1.5); c=tone(c*1.06); c=mix(c,c*c*(3.-2.*c),.22); c*=uFade;
        c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); c+=(h(v*917.+fract(uTime))-.5)*.028; gl_FragColor=vec4(c,1.); }` });
  comp.addPass(lens);

  let W = 1, H = 1, dpr = 1, dprCap = tier.dpr;
  function resize() { W = innerWidth; H = innerHeight; dpr = TEST ? 1 : Math.min(devicePixelRatio || 1, dprCap); renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); comp.setPixelRatio(dpr); comp.setSize(W, H); bloom.setSize(W * dpr / 2, H * dpr / 2); cam.aspect = W / H; world.uPR.value = dpr; }
  resize(); addEventListener('resize', resize);

  // pointer: position, speed, and drag to turn
  const ptr = { x: 0, y: 0, sx: 0, sy: 0, lx: 0, ly: 0, on: false, drag: false, turn: 0, tilt: 0, vt: 0, w: new THREE.Vector3(0, 0, 99), v: new THREE.Vector3() };
  addEventListener('pointermove', (e) => { ptr.x = e.clientX / W * 2 - 1; ptr.y = -(e.clientY / H * 2 - 1); ptr.on = true; if (ptr.drag) { ptr.vt = (e.clientX - ptr.cx) * .009; ptr.turn += ptr.vt; ptr.tilt = clamp(ptr.tilt + (e.clientY - ptr.cy) * .004, -.6, .6); ptr.cx = e.clientX; ptr.cy = e.clientY; } }, { passive: true });
  addEventListener('pointerdown', (e) => { if (e.target.closest('a,button,#sheet-body,#menu,p,h1,h2,li')) return; ptr.drag = true; ptr.cx = e.clientX; ptr.cy = e.clientY; root.classList.add('drag'); });
  const up = () => { ptr.drag = false; root.classList.remove('drag'); }; addEventListener('pointerup', up); addEventListener('pointercancel', up);

  // if you stop halfway through the dust, it finishes falling into place
  let idleT = 0, touching = false; addEventListener('touchstart', () => { touching = true; }, { passive: true }); addEventListener('touchend', () => { touching = false; settle(); }, { passive: true });
  const settle = () => { clearTimeout(idleT); if (calm || TEST) return; idleT = setTimeout(() => { const y = scrollP(), k = Math.floor(y), f = y - k; if (touching || jump || open >= 0 || menu.open || f < .42 || f > .985) return; scrollTo({ top: f < .55 ? tops[k] : tops[k + 1], behavior: 'smooth' }); }, 650); };
  addEventListener('scroll', settle, { passive: true });
  const sound = makeSound($('#sound'));
  let P = scrollP(), vel = 0, jump = null, time = 0, intro = TEST ? 1 : 0, lift = 0, travel = 0; const e = {}, ray = new THREE.Raycaster(), plane = new THREE.Plane(), pt = new THREE.Vector3(), nd = new THREE.Vector2(), look = { x: 0, y: 0, d: 0 };
  const nearest = () => { const k = Math.floor(P), f = P - k; return clamp(f < .66 ? k : k + 1, 0, n - 1); };
  jumpTo = (i) => { const a = jump ? jump.b : nearest(); if (a === i && !jump) { scrollTo({ top: tops[i] }); return; } make(items[i]); jump = { a, b: i, s: 0 }; root.style.scrollBehavior = 'auto'; scrollTo({ top: tops[i], behavior: 'instant' }); P = i; ui(P); };

  function frame(dt, sub = 1) {
    time += dt; uTime.value = time; if (intro < 1) intro = Math.min(1, intro + dt / 2.3);
    const tp = scrollP(), old = P; if (!jump) { const d = tp - P; P = Math.abs(d) > 2.5 ? tp : P + d * (calm ? 1 : 1 - Math.exp(-dt * 6.5)); if (Math.abs(d) < 1e-4) P = tp; }
    vel += (clamp((P - old) / Math.max(dt, .001), -4, 4) - vel) * .18;
    // which two objects are on stage, and how far between them
    let a, b, t, out, inn, et, f;
    if (jump) { jump.s = Math.min(1, jump.s + dt / 1.75); a = jump.a; b = jump.b; f = jump.s; t = clamp((f - .1) / .7); out = 1 - ease(f / .2); inn = ease((f - .74) / .26); et = ease(f); if (jump.s >= 1) jump = null; }
    else { a = clamp(Math.floor(P), 0, n - 1); b = Math.min(n - 1, a + 1); f = P - a; t = clamp((f - .38) / .5); out = 1 - ease((f - .3) / .17); inn = ease((f - .8) / .19); et = ease((f - .22) / .72); }
    const IA = make(items[a]), IB = make(items[b]);
    blend(e, IA.env, IB.env, et);
    travel += (P - old) * 7 + dt * .06; lift += (P - old) * .55 + dt * .004;

    // camera
    const reading = open >= 0 ? 1 : 0; detail += (reading - detail) * (1 - Math.exp(-dt * 5)); ptr.sx += (ptr.x - ptr.sx) * .06; ptr.sy += (ptr.y - ptr.sy) * .06;
    const px = calm ? 0 : ptr.sx, py = calm ? 0 : ptr.sy, arc = calm ? 0 : Math.sin(Math.PI * clamp(et));
    const az = e.az + px * .1 + arc * .22 * (b % 2 ? 1 : -1), el = e.el + py * -.05 + arc * .05, tall = W / H < .8, dist = e.dist * (tall ? 1.8 : 1 + Math.max(0, 1.72 - W / H) * .6) * (1 + .1 * arc - .1 * detail) * (1 + (1 - ease(intro)) * .25);
    cam.position.set(Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist); cam.lookAt(0, 0, 0);
    cam.fov = 35 + Math.min(9, Math.abs(vel) * 3.2) * (calm ? 0 : 1); 
    const side = (i) => ({ left: -1, right: 1, mid: 0 })[secs[i].dataset.obj || 'right'];
    const lx = tall ? 0 : (side(a) + (side(b) - side(a)) * et) * .215 * (1 - detail) - .2 * detail, ly = tall ? .17 + .06 * detail : 0;
    look.x += (lx - look.x) * (TEST ? 1 : .12); look.y += (ly - look.y) * (TEST ? 1 : .12);
    cam.setViewOffset(W, H, -look.x * W, look.y * H, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    lens.uniforms.uC.value.set(.5 + look.x, .5 + look.y);

    // light
    key.position.set(e.sun.x * 3.2 + 1.6, 4.6, 5).applyAxisAngle(THREE.Object3D.DEFAULT_UP, az); key.color.copy(e.keyC); key.intensity = e.key * .56;
    rim.position.copy(e.sun).multiplyScalar(8).setY(Math.max(1.2, e.sun.y * 8) + .6); rim.color.copy(e.sunC); rim.intensity = e.rim * .95 * e.sunI;
    hemi.color.copy(e.fill); hemi.groundColor.copy(e.gnd); hemi.intensity = .5; scene.environmentIntensity = e.env;
    world.update(e, cam, time, travel, lift);

    // objects
    if (!ptr.drag) { ptr.vt *= .94; ptr.turn += ptr.vt; if (!reading) { ptr.turn *= .985; ptr.tilt *= .96; } }
    const k = jump ? b : nearest(); 
    items.forEach((it) => {
      if (!it.ready) return; let dis = 0; if (it.i === a) dis = out; if (it.i === b && b !== a) dis = Math.max(it.i === a ? out : 0, inn); if (a === b && it.i === a) dis = 1; if (it.i === 0) dis *= ease((intro - .55) / .45);
      it.u.uDis.value = dis; const near = it.i === a || it.i === b; it.dis = dis; it.holder.visible = dis > .002; if (!near) return;
      const stone = it.name === 'boulder' || it.name === 'stone3';
      it.spin += dt * (it.model.spin ?? (stone ? 0 : .0)) * (calm ? 0 : 1);
      it.holder.rotation.set(ptr.tilt * .6, it.spin + ptr.turn + (stone ? .4 : 0) + (calm ? 0 : Math.sin(time * .22 + it.i) * .1), 0);
      if (stone) { it.model.group.rotation.z = -travel * .55 * (it.name === 'stone3' ? -1 : 1) * .6; it.model.group.position.y = Math.abs(Math.sin(travel * 1.3)) * .015; }
      const local = jump ? (it.i === a ? .5 * f : -.5 * (1 - f)) : P - it.i;
      it.model.update?.(calm ? 0 : time, { px, py, dpx: calm ? 0 : clamp(ptr.sx - ptr.lx, -.2, .2), dpy: calm ? 0 : clamp(ptr.sy - ptr.ly, -.2, .2), local, vel, dt, cam });
      it.holder.updateMatrixWorld(true);
    });
    ptr.lx = ptr.sx; ptr.ly = ptr.sy;

    // grains
    const G = grains.uni; G.tA.value = IA.tex; G.tB.value = IB.tex; G.uMA.value.copy(IA.track.matrixWorld); G.uMB.value.copy(IB.track.matrixWorld); G.uT.value = a === b ? 0 : t; G.uMode.value = (P < tp || jump || TEST ? IB : IB).env.mode; G.uTime.value = time; G.uKick.value = Math.min(1.2, Math.abs(vel) * .35);
    const solid = Math.max(IA.model.ghost ? 0 : out, IB.model.ghost ? 0 : (b === a ? 1 : inn)) * (a === 0 && !jump ? ease((intro - .5) / .5) : 1), keep = Math.max(.07, (IA.model.keep || 0) * out, (IB.model.keep || 0) * inn);
    G.uLoose.value = solid;
    cam.getWorldDirection(plane.normal); plane.constant = 0; nd.set(ptr.x, ptr.y); ray.setFromCamera(nd, cam); if (ptr.on && !calm && ray.ray.intersectPlane(plane, pt)) { if (ptr.w.z > 90) ptr.w.copy(pt); ptr.v.copy(pt).sub(ptr.w).divideScalar(Math.max(dt, .004)).clampLength(0, 14); ptr.w.copy(pt); }
    G.uP.value.copy(ptr.w); G.uPV.value.lerp(ptr.v, .35); ptr.v.multiplyScalar(.6);
    const D = grains.draw; D.uDark.value.copy(e.pd); D.uLight.value.copy(e.pl); D.uGlow.value.copy(e.glow); D.uAdd.value = e.add; D.uFocus.value = dist; D.uShow.value += ((1 - solid) + solid * keep - D.uShow.value) * (TEST ? 1 : .14); D.uPx.value = H * dpr / (2 * Math.tan(cam.fov * Math.PI / 360)); D.uSize.value = [.03, .026, .0195][lv]; D.uAlpha.value = (calm ? (IA.model.ghost ? out : 0) + (IB.model.ghost ? inn : 0) : 1) * (e.add > .5 ? .72 - .3 * Math.sin(Math.PI * t) : 1);
    for (let i = 0; i < sub; i++) grains.step(Math.min(dt, 1 / 40) / sub);

    bloom.strength = e.bloom; lens.uniforms.uV.value = calm ? 0 : clamp(vel * .5 + (jump ? Math.sin(Math.PI * jump.s) * 1.1 : 0), -1.3, 1.3); lens.uniforms.uTime.value = time % 50; lens.uniforms.uFade.value = ease(intro * 2.2);
    sound.update(e, vel, t, dt);
  }
  const draw = () => comp.render();

  make(items[nearest()]); make(items[Math.min(n - 1, nearest() + 1)]);
  const order = items.slice().sort((x, y) => Math.abs(x.i - P) - Math.abs(y.i - P)); const idle = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 1200 }) : (f) => setTimeout(f, 60);
  const warm = () => { const it = order.find((x) => !x.ready); if (!it) return; make(it); it.holder.visible = true; it.u.uDis.value = .5; const c = renderer.compileAsync ? renderer.compileAsync(it.holder, cam, scene) : Promise.resolve(); it.holder.visible = false; c.finally(() => setTimeout(() => idle(warm), 120)); };

  window.__u = { items, make, grains, renderer, info: () => ({ gpu, lv, N: grains.N, calls: renderer.info.render.calls }), 
    shot(p, steps = 70, o = {}) { jump = null; P = p; scrollTo({ top: tops[Math.floor(p)] + (p % 1) * ((tops[Math.floor(p) + 1] || tops[n - 1]) - tops[Math.floor(p)]), behavior: 'instant' }); vel = 0; time = o.time ?? 3; intro = 1; if (o.vel) vel = o.vel; for (let i = 0; i < steps; i++) { const v = vel; frame(1 / 40); vel = o.vel ? v : 0; lens.uniforms.uV.value = o.vel ? clamp(v * .5, -1.3, 1.3) : 0; P = p; } ui(p); draw(); return true; } };
  if (TEST) { root.classList.add('gl', 'live'); ui(P); return; }
  root.classList.add('gl');
  let last = performance.now(), acc = 0, cnt = 0, tried = 0, ema = 0; ui(P);
  // compile everything on stage in the background, then lift the curtain
  const lensScene = new THREE.Scene(); lensScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lens.material));
  let lifted = false; const lift0 = () => { if (lifted) return; lifted = true; window.__u.ready = performance.now(); last = performance.now(); renderer.setAnimationLoop(tick); requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('live'))); setTimeout(() => idle(warm), 2600); };
  { let pp = P; const idleUi = () => { if (lifted) return; pp = scrollP(); P = pp; ui(pp); requestAnimationFrame(idleUi); }; idleUi(); }
  frame(.001, 0); 
  Promise.all([[scene, cam], [grains.simScene, grains.simCam], [lensScene, cam]].map(([s, c]) => (renderer.compileAsync ? renderer.compileAsync(s, c) : Promise.resolve()))).then(lift0, lift0);
  function tick(now) {
    const dt = clamp((now - last) / 1000, .001, .05), raw = now - last; last = now; if (document.hidden) return;
    frame(dt); draw(); ui(P);
    ema = ema ? ema * .95 + raw * .05 : raw; window.__u.ms = ema; if (raw < 200 && items.every((i) => i.ready)) { acc += raw; cnt++; }
    if (cnt === 90) { const ms = acc / 90; acc = cnt = 0; if (ms > 25 && tried < 4 && time > 4) { tried++; if (tried === 1) { dprCap = 1; resize(); } else if (tried === 2) { key.castShadow = false; grains.pts.geometry.setDrawRange(0, grains.N * .6 | 0); } else if (tried === 3) { bloom.enabled = false; } else { dprCap = .75; resize(); } } }
  }
  canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); root.classList.remove('gl'); root.classList.add('nogl'); });
}
let ok = true;
try { start(); } catch (err) { ok = false; console.error(err); root.classList.add('nogl'); }
if (!ok) { const f = () => { ui(scrollP()); requestAnimationFrame(f); }; f(); }
if (location.hash) requestAnimationFrame(() => { measure(); const i = secs.findIndex((s) => '#' + s.id === location.hash); if (i > 0) scrollTo({ top: tops[i], behavior: 'instant' }); });
