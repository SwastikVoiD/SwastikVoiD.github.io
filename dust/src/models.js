// Every object on the site, modelled in code. Each builder returns { group, update? , points? }.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng, fbm, noise } from './noise.js';

const V2 = (x, y) => new THREE.Vector2(x, y);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI, TAU = PI * 2;

// ------------------------------------------------------------------ materials
// Nothing here is ever drawn. A surface only hides the grains behind it, and tells the grains on it how bright and how glossy they are.
function blocker(u, side) {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(.0034, .0048, .0082), side, polygonOffset: true, polygonOffsetFactor: 2.6, polygonOffsetUnits: 10 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTL; uniform mat4 uInv;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 q = position;
      #ifdef USE_INSTANCING
        q = (instanceMatrix * vec4(position,1.)).xyz;
      #endif
      vTL = (uInv * modelMatrix * vec4(q,1.)).xyz; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTL; uniform float uDis; uniform vec4 uAx; uniform vec2 uRg;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if (uDis < .999) { float c = clamp((mix(dot(vTL,uAx.xyz), length(vTL), uAx.w)-uRg.x)/uRg.y,0.,1.); if (c > uDis*1.04-.02) discard; }`);
  };
  m.customProgramCacheKey = () => 'block'; return m;
}
// rules for how a surface is painted: (point, random) -> [brightness, glow]
const sst = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, fr = (x) => x - Math.floor(x);
const seamD = (p, n, c, o) => Math.abs(p.x * n[0] + p.y * n[1] + p.z * n[2] - c + (fbm(p.x * 1.7 + o, p.y * 1.7 + o, p.z * 1.7, 4) - .47) * .95);
const PAINT = {
  cell: (p) => { const x = fr(p.x * 7.4), y = fr(p.y * 6), l = Math.min(x, 1 - x, y, 1 - y); return [l < .045 ? 3.4 : .55 + .5 * noise(Math.floor(p.x * 7.4) * 3.1, Math.floor(p.y * 6) * 5.7, 1), 0]; },
  die: (p) => { const x = fr(p.x * 26), y = fr(p.y * 26); return [Math.min(x, y) < .16 ? .4 : 1.5 + Math.sin(p.x * 9 + p.y * 7), 0]; },
  wax: (p) => { let d = Math.hypot(p.x, p.y); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; d = Math.min(d, Math.hypot(p.x - .6 * Math.cos(a), p.y - .6 * Math.sin(a))); } const e = 1 - (d + (fbm(p.x * 4, p.y * 4, p.z * 4) - .47) * .2) / .56; return [.55 + .5 * fbm(p.x * 9, p.y * 9, p.z * 9), Math.min(.98, Math.max(.02, e))]; },
  heat: (p) => { const h = sst(.1, -1.6, p.y); return [1, h > .35 ? Math.min(1, h * (.6 + .6 * noise(p.x * 6, p.y * 5, p.z * 6))) : 0]; },
  gl: (p) => { const l = fbm(p.x * 2.1 + 3, p.y * 2.1 + 3, p.z * 2.1 + 3, 5), c = fbm(p.x * 3, p.y * 5, p.z * 3, 4); return [c > .56 ? 2.6 : l > .5 ? 1.5 + (l - .5) * 4 : .16, 0]; },
  gril: (p) => { const n = Math.hypot(p.x, p.y, p.z), v = (p.y / n) * 20, w = Math.abs(fr(Math.atan2(p.z, p.x) * 15 + Math.floor(v) * .5) - .5), z = Math.abs(fr(v) - .5); return [Math.max(w, z) < .31 ? 0 : 1.2, 0]; },
  can: (p) => [1, noise(p.x * 16, p.y * 9, p.z * 16) > .6 ? 1 : 0],
  foil: (p) => [.35 + 1.5 * Math.pow(Math.abs(noise(p.x * 9, p.y * 9, p.z * 9) - .5) * 2, .8), 0],
  fib: (p) => [.55 + .75 * noise(p.x * 3, p.y * 90, p.z * 90), 0], fib2: (p) => [.5 + .7 * noise(p.x * 90, p.y * 90, p.z * 3), 0], brick: (p) => [.25 + 2.6 * Math.pow(noise(p.x * 40, p.y * 40, p.z * 40), 3), 0],
  cf: (p) => [(Math.floor(p.x * 26) + Math.floor(p.y * 26)) % 2 ? 1.5 : .8, 0],
  stone: (p) => [.32 + 1.15 * Math.pow(fbm(p.x * 3.2, p.y * 3.2, p.z * 3.2, 5), 1.4) * (.5 + noise(p.x * 26, p.y * 26, p.z * 26)), 0],
  seams: (p) => { const d = Math.min(seamD(p, [.86, .5, .1], .12, 9), seamD(p, [-.42, .8, .43], -.05, 4), seamD(p, [.2, -.55, .81], .35, 17)); return d < .02 ? [1, 1] : [(.32 + 1.15 * Math.pow(fbm(p.x * 3.2, p.y * 3.2, p.z * 3.2, 5), 1.4) * (.5 + noise(p.x * 26, p.y * 26, p.z * 26))) * (1 + 1.6 * Math.exp(-d * 16)), 0]; },
};
PAINT.heat2 = PAINT.heat;
function palette(u) {
  const std = (o, x) => { const m = blocker(u, o.side ?? THREE.FrontSide), c = new THREE.Color(o.color ?? 0x888888); m.userData = { tone: Math.pow(c.r * .27 + c.g * .67 + c.b * .06, .62), gloss: (o.metalness || 0) * .75 + (1 - (o.roughness ?? .6)) * .5, paint: x && PAINT[x.key] }; return m; };
  return { std, steel: std({ color: 0xb9bec4, metalness: 1, roughness: .32 }), alu: std({ color: 0x9a9da1, metalness: 1, roughness: .38 }), dark: std({ color: 0x2b2c2f, metalness: .85, roughness: .4 }), black: std({ color: 0x131315, metalness: .4, roughness: .5 }), copper: std({ color: 0x86888b, metalness: 1, roughness: .24 }), brass: std({ color: 0xe4e6e8, metalness: 1, roughness: .2 }), white: std({ color: 0xa2a4a7, metalness: .1, roughness: .5 }), orange: std({ color: 0x505358, metalness: .8, roughness: .3 }), rubber: std({ color: 0x1b1b1b, metalness: 0, roughness: .95 }) };
}

// ------------------------------------------------------------------ geometry helpers
const mesh = (g, m, p = [0, 0, 0], r = [0, 0, 0]) => { const o = new THREE.Mesh(g, m); o.position.set(...p); o.rotation.set(...r); return o; };
const cyl = (r, h, s = 48, r2 = r) => new THREE.CylinderGeometry(r2, r, h, s);
const box = (x, y, z, r = .03) => new RoundedBoxGeometry(x, y, z, 3, Math.min(r, x / 2.01, y / 2.01, z / 2.01));
const lathe = (pts, s = 96, a = 0, l = TAU) => new THREE.LatheGeometry(pts.map((p) => V2(...p)), s, a, l);
const tube = (pts, r, n = 40, s = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))), n, r, s);
const extrude = (shape, depth, bevel = .012) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 24 });
function inst(geo, mat, list) {
  const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D();
  list.forEach((t, i) => { o.position.set(...(t.p || [0, 0, 0])); o.rotation.set(...(t.r || [0, 0, 0]), t.o || 'XYZ'); o.scale.set(...(t.s || [1, 1, 1])); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.instanceMatrix.needsUpdate = true; return m;
}
const ring = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * TAU, i));
function capsuleShape(l, w1, w2, holes = []) {           // tapered link outline with round ends
  const s = new THREE.Shape();
  s.absarc(0, 0, w1, PI / 2, PI * 1.5, false); s.lineTo(l, -w2); s.absarc(l, 0, w2, -PI / 2, PI / 2, false); s.lineTo(0, w1);
  holes.forEach(([x, y, r]) => { const h = new THREE.Path(); h.absarc(x, y, r, 0, TAU, true); s.holes.push(h); });
  return s;
}
const G = (...kids) => { const g = new THREE.Group(); kids.forEach((k) => g.add(k)); return g; };

// ------------------------------------------------------------------ the stone
let rock;
function rockShape() {
  if (rock) return rock;
  const R = rng(7), planes = [];
  for (let i = 0; i < 26; i++) {
    const n = V3(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1).normalize();
    planes.push([n, 1.12 + R() * .36]);
  }
  let g = new THREE.IcosahedronGeometry(1, 56); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4);
  const p = g.attributes.position, d = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    let r = 1.62;
    for (const [n, k] of planes) { const c = n.dot(d); if (c > .05) { const q = k / c; const h = Math.max(0, .1 - Math.abs(r - q)) / .1; r = Math.min(r, q) - h * h * .025; } }
    r += (fbm(d.x * 2.2 + 5, d.y * 2.2, d.z * 2.2, 5) - .48) * .34 + (fbm(d.x * 9, d.y * 9 + 3, d.z * 9, 3) - .44) * .07;
    p.setXYZ(i, d.x * r * 1.08, d.y * r * .94, d.z * r);
  }
  g.computeVertexNormals();
  return (rock = g);
}
export function boulder(u, seams = 0) {
  const g = rockShape();
  const mat = palette(u).std({ color: 0x9a9a9a, roughness: .9 }, { key: seams ? 'seams' : 'stone' }); mat.userData.noEdge = true;
  const m = mesh(g, mat);
  return { group: G(m), track: m };
}

// ------------------------------------------------------------------ rover with arm
export function arm(u) {
  const M = palette(u), root = new THREE.Group(), body = new THREE.Group();
  body.add(mesh(box(2.3, .26, 1.15, .06), M.white, [0, 0, 0]));
  body.add(mesh(box(2.0, .1, .95, .04), M.dark, [0, .17, 0]));
  body.add(mesh(box(.5, .3, .62, .04), M.alu, [-.72, .36, 0]));
  body.add(inst(box(.42, .012, .62, .005), M.std({ color: 0x12203f, metalness: .6, roughness: .25 }), [{ p: [-.12, .235, 0] }, { p: [.33, .235, 0] }]));
  body.add(mesh(cyl(.03, .72), M.alu, [-.95, .7, -.36]), mesh(box(.3, .14, .16, .03), M.white, [-.95, 1.1, -.36]));
  body.add(inst(cyl(.045, .03, 24), M.black, [{ p: [-.87, 1.1, -.27], r: [PI / 2, 0, 0] }, { p: [-1.03, 1.1, -.27], r: [PI / 2, 0, 0] }]));
  // rocker arms and wheels
  const wheels = [];
  [-1, 1].forEach((s) => {
    body.add(mesh(tube([[-1.02, -.55, s * .78], [-.5, -.12, s * .72], [.2, -.18, s * .72]], .045), M.alu));
    body.add(mesh(tube([[.05, -.55, s * .78], [.35, -.2, s * .72], [1.02, -.55, s * .78]], .045), M.alu));
    [-1.02, .05, 1.02].forEach((x) => {
      const w = new THREE.Group(); w.position.set(x, -.58, s * .86);
      w.add(mesh(lathe([[.24, -.13], [.29, -.13], [.3, 0], [.29, .13], [.24, .13], [.24, -.13]], 48), M.rubber, [0, 0, 0], [PI / 2, 0, 0]));
      w.add(inst(box(.035, .03, .25, .008), M.rubber, ring(22, (a) => ({ p: [Math.cos(a) * .3, Math.sin(a) * .3, 0], r: [0, 0, a + PI / 2] }))));
      w.add(inst(box(.2, .035, .03, .01), M.alu, ring(6, (a) => ({ p: [Math.cos(a) * .14, Math.sin(a) * .14, 0], r: [0, 0, a] }))));
      w.add(mesh(cyl(.07, .2, 24), M.dark, [0, 0, 0], [PI / 2, 0, 0]));
      wheels.push(w); body.add(w);
    });
  });
  // arm: turntable, shoulder, elbow, wrist, gripper
  const j0 = new THREE.Group(); j0.position.set(.62, .24, 0); body.add(j0);
  j0.add(mesh(cyl(.24, .1), M.dark, [0, 0, 0]), mesh(cyl(.19, .16), M.alu, [0, .1, 0]));
  const j1 = new THREE.Group(); j1.position.set(0, .32, 0); j0.add(j1);
  j0.add(inst(box(.2, .34, .05, .02), M.orange, [{ p: [0, .24, .13] }, { p: [0, .24, -.13] }]));
  const L1 = .98, L2 = .84;
  const link = (l, w1, w2, d) => { const n = Math.floor(l / .22), h = []; for (let i = 1; i < n; i++) { const x = (i / n) * l; h.push([x, 0, (w1 + (w2 - w1) * (i / n)) * .52]); } return extrude(capsuleShape(l, w1, w2, h), d); };
  j1.add(mesh(link(L1, .13, .1, .035), M.orange, [0, 0, .06]), mesh(link(L1, .13, .1, .035), M.orange, [0, 0, -.095]));
  j1.add(mesh(cyl(.1, .36), M.dark, [0, 0, 0], [PI / 2, 0, 0]), mesh(tube([[.05, .09, 0], [.35, .16, 0], [.7, .12, 0], [L1, .07, 0]], .018), M.black));
  const j2 = new THREE.Group(); j2.position.set(L1, 0, 0); j1.add(j2);
  j2.add(mesh(cyl(.095, .3), M.dark, [0, 0, 0], [PI / 2, 0, 0]), mesh(link(L2, .1, .07, .05), M.white, [0, 0, -.025]));
  const j3 = new THREE.Group(); j3.position.set(L2, 0, 0); j2.add(j3);
  j3.add(mesh(cyl(.07, .2), M.dark, [0, 0, 0], [PI / 2, 0, 0]), mesh(cyl(.06, .18), M.alu, [.11, 0, 0], [0, 0, PI / 2]), mesh(box(.07, .2, .16, .02), M.dark, [.22, 0, 0]));
  const f = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(.25, s * .07, 0); g.add(mesh(box(.2, .035, .09, .012), M.alu, [.09, 0, 0]), mesh(box(.05, .05, .1, .015), M.rubber, [.18, -s * .012, 0])); j3.add(g); return g; });
  body.position.y = -.35; root.add(body);
  const st = { x: 1.2, y: 1.2 };
  const pose = (tx, ty, grip) => {                        // two-link inverse kinematics in the arm's plane
    const d = Math.min(L1 + L2 - .02, Math.max(.45, Math.hypot(tx, ty))), a = Math.atan2(ty, tx);
    const k = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)), e = Math.acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2));
    j1.rotation.z = a + k; j2.rotation.z = -(PI - e); j3.rotation.z = -(a + k) + (PI - e) - .5;
    f[0].position.y = -.05 - grip * .06; f[1].position.y = .05 + grip * .06;
  };
  pose(.75, .95, .5);
  return { group: root, update: (t, c) => {
    st.x += ((.62 + c.px * .75) - st.x) * .06; st.y += ((.85 + c.py * .7) - st.y) * .06;
    pose(st.x, st.y, .5 + .5 * Math.sin(t * 1.3)); j0.rotation.y = c.px * -.35 + Math.sin(t * .4) * .1;
    wheels.forEach((w) => { w.rotation.z = -(c.roll || 0) * 3; });
  } };
}

// ------------------------------------------------------------------ woven composite
export function weave(u) {
  const M = palette(u), root = new THREE.Group(), n = 15, L = 2.5, pitch = L / n, plies = [];
  const yarn = (phase) => { const pts = []; for (let i = 0; i <= n * 4; i++) { const x = -L / 2 + (i / (n * 4)) * L; pts.push([x, Math.sin((x / pitch) * PI + phase) * .034, 0]); } const g = tube(pts, .062, n * 6, 8); g.scale(1, .62, 1.12); return g; };
  const a = yarn(0), b = yarn(PI);
  const fibre = { key: 'fib', color: 'diffuseColor.rgb *= .62 + .62*vn(vec3(vOP.x*3., vOP.y*120., vOP.z*120.)) * (.7+.5*vn(vOP*6.));' };
  const fibre2 = { key: 'fib2', color: 'diffuseColor.rgb *= .62 + .62*vn(vec3(vOP.x*120., vOP.y*120., vOP.z*3.)) * (.7+.5*vn(vOP*6.));' };
  const m1 = M.std({ color: 0xc2c2c2, roughness: .72 }, fibre), m2 = M.std({ color: 0x9a9a9a, roughness: .72 }, fibre2);
  const brick = M.std({ color: 0x3a3a3a, roughness: .8 }, { key: 'brick', color: 'float sp=vn(vOP*70.); diffuseColor.rgb *= .55+.9*sp*vn(vOP*9.)+.2;' });
  for (let k = 0; k < 4; k++) {
    const ply = new THREE.Group();
    const at = (i) => -L / 2 + (i + .5) * pitch, A = [], B = [], C = [], D = [];
    for (let i = 0; i < n; i++) { (i % 2 ? A : B).push({ p: [0, 0, at(i)] }); (i % 2 ? D : C).push({ p: [at(i), 0, 0], r: [0, PI / 2, 0] }); }
    ply.add(inst(a, m1, A), inst(b, m1, B), inst(a, m2, C), inst(b, m2, D));
    if (k < 3) { const s = mesh(box(L * 1.0, .06, L * 1.0, .02), brick, [0, -.17, 0]); ply.add(s); ply.userData.s = s; }
    plies.push(ply); root.add(ply);
  }
  const set = (e) => plies.forEach((p, k) => { p.position.y = (1.5 - k) * (.2 + e * .42); if (p.userData.s) p.userData.s.position.y = -(.1 + e * .21); });
  set(.5); root.rotation.set(.12, 0, 0);
  return { group: root, scale: .86, update: (t, c) => set(.06 + c.ex * 1.25) };
}

// ------------------------------------------------------------------ static-fire chamber
export function chamber(u) {
  const M = palette(u), root = new THREE.Group(), ax = new THREE.Group(); ax.rotation.z = -PI / 2; root.add(ax); // local +y points out of the nozzle
  const cut = [PI * .02, PI * 1.5], inj = new THREE.Group(), mid = new THREE.Group(), slv = new THREE.Group(), exit = new THREE.Group(); ax.add(inj, mid, slv, exit);
  const L = (pts, m) => mesh(lathe(pts, 160, ...cut), m);
  // liner with a real converging-diverging inner wall
  const inner = [[.4, -1.05], [.4, .25], [.38, .38], [.33, .49], [.27, .58], [.2, .665], [.145, .72], [.13, .78], [.145, .86], [.2, 1.02], [.26, 1.2]];
  const outer = [[.33, 1.2], [.3, 1.05], [.27, .8], [.36, .58], [.47, .36], [.47, -1.05]];
  mid.add(L([...inner, ...outer, inner[0]], M.copper));
  mid.add(inst(box(.045, 1.25, .05, .008), M.copper, ring(40, (a) => ({ p: [Math.sin(a) * .49, -.42, Math.cos(a) * .49], r: [0, a, 0] })).filter((_, i) => i < 31)));
  mid.add(inst(new THREE.TorusGeometry(.478, .014, 10, 96), M.dark, [-.98, -.9, .3].map((y) => ({ p: [0, y, 0], r: [PI / 2, 0, 0] }))));
  slv.add(L([[.56, -1.02], [.64, -1.02], [.66, -1.0], [.66, .93], [.64, .95], [.56, .95], [.56, -1.02]], M.steel));
  const caps = (r1, r2, y1, y2, m) => [cut[0], cut[0] + cut[1]].map((a) => { const s = new THREE.Shape([V2(r1, y1), V2(r2, y1), V2(r2, y2), V2(r1, y2)]); const o = mesh(new THREE.ShapeGeometry(s), m); o.rotation.y = a - PI / 2; return o; });
  const sec = M.std({ color: 0xc9ccd0, metalness: .9, roughness: .5, side: THREE.DoubleSide }); caps(.56, .66, -1.02, .95, sec).forEach((o) => slv.add(o));
  const flange = (g, y, h, r = .86) => {
    const b = .02; g.add(mesh(lathe([[.4, y], [r - b, y], [r, y + b], [r, y + h - b], [r - b, y + h], [.4, y + h], [.4, y]], 160), M.alu));
    g.add(inst(new THREE.CylinderGeometry(.052, .052, h + .12, 6), M.dark, ring(12, (a) => ({ p: [Math.cos(a + .39) * (r - .1), y + h / 2, Math.sin(a + .39) * (r - .1)] }))));
    g.add(inst(cyl(.075, h + .02, 28), M.steel, ring(12, (a) => ({ p: [Math.cos(a + .39) * (r - .1), y + h / 2, Math.sin(a + .39) * (r - .1)] }))));
  };
  flange(exit, .95, .14, .84); exit.add(mesh(lathe([[.27, 1.08], [.36, 1.08], [.38, 1.1], [.38, 1.22], [.34, 1.24], [.27, 1.24]], 120), M.steel));
  flange(mid, -1.17, .15); flange(inj, -1.42, .13, .86);
  inj.add(mesh(lathe([[.001, -1.78], [.44, -1.78], [.5, -1.74], [.52, -1.68], [.52, -1.42]], 120), M.steel), mesh(cyl(.4, .16, 80), M.dark, [0, -1.84, 0]), inst(new THREE.CylinderGeometry(.03, .03, .08, 6), M.steel, ring(8, (a) => ({ p: [Math.cos(a) * .32, -1.94, Math.sin(a) * .32] }))));
  // injector face, seen once it is apart
  inj.add(mesh(cyl(.39, .06, 80), M.steel, [0, -1.3, 0]), inst(cyl(.018, .05, 12), M.black, [...ring(8, (a) => ({ p: [Math.cos(a) * .14, -1.27, Math.sin(a) * .14] })), ...ring(16, (a) => ({ p: [Math.cos(a) * .27, -1.27, Math.sin(a) * .27] }))]));
  const fit = (g, p, r) => g.add(mesh(new THREE.CylinderGeometry(.095, .095, .1, 6), M.dark, p, r));
  inj.add(mesh(tube([[.5, -1.6, 0], [.8, -1.61, .02], [.94, -1.7, .04], [1.0, -1.9, .05], [1.02, -2.25, .05]], .055, 70, 20), M.steel), mesh(tube([[0, -1.9, 0], [0, -2.1, 0], [.06, -2.26, 0], [.15, -2.5, 0]], .062, 50, 20), M.steel)); fit(inj, [.58, -1.6, 0], [0, 0, PI / 2]); fit(inj, [0, -1.99, 0], [0, 0, 0]);
  slv.add(mesh(tube([[-.62, .6, .1], [-.88, .61, .1], [-1.0, .5, .1], [-1.02, .2, .1], [-1.02, -.5, .1]], .045, 70, 18), M.steel), mesh(tube([[-.62, -.75, -.05], [-1.05, -.75, -.05], [-1.2, -.66, -.05], [-1.22, -.3, -.05]], .045, 60, 18), M.steel)); fit(slv, [-.7, .6, .1], [0, 0, PI / 2]); fit(slv, [-.7, -.75, -.05], [0, 0, PI / 2]);
  slv.add(inst(cyl(.045, .3, 28), M.brass, [-.6, -.1, .4].map((y) => ({ p: [-.2, y, -.72], r: [PI / 2, 0, 0] }))));
  // stand
  const stand = new THREE.Group(); root.add(stand);
  { const s = new THREE.Shape(); s.moveTo(-.34, -.5); s.lineTo(.34, -.5); s.lineTo(.2, .34); s.lineTo(-.2, .34); s.lineTo(-.34, -.5); const h = new THREE.Path(); h.moveTo(-.2, -.36); h.lineTo(0, .1); h.lineTo(.2, -.36); h.lineTo(-.2, -.36); s.holes.push(h); const g = extrude(s, .07, .01); [-1.27, .99].forEach((x) => stand.add(mesh(g, M.dark, [x, -1.12, 0], [0, PI / 2, 0]))); }
  stand.add(inst(box(3.1, .09, .12, .015), M.dark, [{ p: [-.1, -1.66, .27] }, { p: [-.1, -1.66, -.27] }]), inst(box(.12, .07, .66, .01), M.dark, [{ p: [-1.24, -1.63, 0] }, { p: [1.02, -1.63, 0] }, { p: [-.1, -1.63, 0] }]));
  root.position.x = 0;
  return { group: root, scale: .75, update: (t, c) => { const x = c.ex; inj.position.y = -x * .95; slv.position.y = x * 1.75; mid.position.y = -x * .1; exit.position.y = x * 2.15; stand.position.y = -Math.min(1, x * 2.4) * 4;  }, ax: [1, 0, 0], stream: { share: .07, speed: .42, inner: 0, p: [[-1.1, 0, 0, .36, .2, 0, 0, .34, .74, 0, 0, .12, 1.22, 0, 0, .25, 2.3, 0, 0, .3, 4.3, 0, 0, .62]] } };
}

// ------------------------------------------------------------------ phase-change store
export function pcm(u) {
  const M = palette(u), root = new THREE.Group(), H = 1.9, Ri = 1.0;
  const tubes = [[0, 0], ...ring(6, (a) => [Math.cos(a) * .6, Math.sin(a) * .6])];
  const s = new THREE.Shape(); const a0 = PI * .02, a1 = PI * 1.52; s.moveTo(0, 0); s.lineTo(Math.cos(a0) * Ri, Math.sin(a0) * Ri); s.absarc(0, 0, Ri, a0, a1, false); s.lineTo(0, 0);
  const uMelt = { value: .3 };
  const wax = M.std({ color: 0x77787a, roughness: .5, side: THREE.DoubleSide }, { key: 'wax', uniforms: { uMelt },
    head: `uniform float uMelt; float tubeD(vec2 p){ float d=length(p); for(int i=0;i<6;i++){float a=float(i)*1.0471976; d=min(d,length(p-.6*vec2(cos(a),sin(a))));} return d; }
      float gM;`,
    color: `{ float d=tubeD(vOP.xy); float n=(fbm3(vOP*4.+vec3(0,0,uTime*.12))-.44)*.2 + (vOP.z-.95)*.07; float f=.09+uMelt*.36+n; gM=smoothstep(f+.018,f-.018,d);
      float iso=smoothstep(.75,.95,sin(d*70.-uTime*.6)*.5+.5); diffuseColor.rgb=mix(diffuseColor.rgb*(.72+.4*fbm3(vOP*9.)),vec3(.42,.13,.02),gM); diffuseColor.rgb*=1.-iso*.12*(1.-gM); }`,
    emissive: `{ float d=tubeD(vOP.xy); float hot=gM*exp(-d*3.2); totalEmissiveRadiance += (vec3(1.,.34,.05)*hot*2.6 + vec3(1.,.6,.2)*gM*(1.-gM)*3.2)*(.8+.35*fbm3(vOP*5.-vec3(0,0,uTime*.4))); }` });
  const block = mesh(new THREE.ExtrudeGeometry(s, { depth: H, bevelEnabled: false, curveSegments: 64, steps: 1 }), wax, [0, -H / 2, 0], [-PI / 2, 0, 0]); root.add(block);
  const list = tubes.map(([x, y]) => ({ p: [x, 0, -y] }));
  root.add(inst(cyl(.085, H + .85, 32), M.copper, list));
  root.add(inst(new THREE.TorusGeometry(.095, .022, 10, 28), M.brass, tubes.map(([x, y]) => ({ p: [x, H / 2 + .3, -y], r: [PI / 2, 0, 0] }))));
  // shell opened to the same angle, plus end plates
  const la = PI / 2 + a0, ll = a1 - a0;
  const jac = mesh(lathe([[Ri + .02, -H / 2 - .02], [Ri + .09, -H / 2 - .02], [Ri + .09, H / 2], [Ri + .02, H / 2]], 140, la, ll), M.steel); root.add(jac);
  root.add(mesh(cyl(1.2, .1, 96), M.dark, [0, -H / 2 - .08, 0]), inst(new THREE.CylinderGeometry(.04, .04, .16, 6), M.steel, ring(16, (a) => ({ p: [Math.cos(a) * 1.13, -H / 2 - .06, Math.sin(a) * 1.13] }))));
  const lid = new THREE.Group(); root.add(lid); lid.add(mesh(lathe([[.001, 0], [.74, 0], [.78, .02], [.78, .09], [.74, .11], [.2, .13], [.13, .2], [.001, .2]], 140), M.steel, [0, H / 2 + .42, 0]), inst(new THREE.CylinderGeometry(.03, .03, .07, 6), M.dark, ring(12, (a) => ({ p: [Math.cos(a) * .68, H / 2 + .55, Math.sin(a) * .68] }))), mesh(tube([[0, H / 2 + .48, 0], [0, H / 2 + .74, 0], [.09, H / 2 + .87, 0], [.3, H / 2 + .92, 0], [.9, H / 2 + .92, 0]], .085, 80, 28), M.copper), mesh(lathe([[.085, 0], [.13, 0], [.13, .07], [.085, .07]], 48), M.steel, [.9, H / 2 + .92, 0], [0, 0, PI / 2]));
  root.rotation.set(.32, -.75, 0);
  return { group: root, scale: .9, update: (t, c) => { c.front(.42 + .3 * Math.sin(t * .4)); lid.position.y = c.ex * .85; const a = la + ll / 2; jac.position.set(Math.sin(a) * c.ex * .9, 0, Math.cos(a) * c.ex * .9); }, stream: { share: .05, speed: .22, inner: .8, p: [[2.0, H / 2 + .92, 0, .11, .9, H / 2 + .92, 0, .1, .2, H / 2 + .88, 0, .1, 0, H / 2 + .5, 0, .11, 0, 0, 0, .1, 0, -H / 2, 0, .1]] } };
}

// ------------------------------------------------------------------ quadcopter
export function quad(u) {
  const M = palette(u), root = new THREE.Group();
  const carbon = M.std({ color: 0x1b1d20, metalness: .4, roughness: .42 }, { key: 'cf', color: 'diffuseColor.rgb *= .6+.9*step(.5,fract((floor(vOP.x*26.)+floor(vOP.y*26.))*.5));' });
  const armS = capsuleShape(1.12, .13, .15, [[.38, 0, .05], [.58, 0, .045], [.78, 0, .04], [1.12, 0, .055]]);
  const props = [], arms = [], lid = new THREE.Group(), eye = new THREE.Group(), pcb = new THREE.Group(); root.add(lid, eye, pcb);
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], i) => {
    const a = Math.atan2(sz * .9, sx);
    const g = new THREE.Group(); g.rotation.y = -a; root.add(g);
    g.add(mesh(extrude(armS, .06, .008), carbon, [.18, .03, 0], [PI / 2, 0, 0]));
    arms.push([g, a]); const m = new THREE.Group(); m.position.set(1.3, .04, 0); g.add(m);
    m.add(mesh(cyl(.15, .05), M.dark, [0, .02, 0]), mesh(cyl(.135, .09, 48), M.copper, [0, .08, 0]), mesh(cyl(.165, .1, 48, .155), M.orange, [0, .15, 0]), mesh(cyl(.03, .12), M.steel, [0, .24, 0]));
    m.add(inst(box(.02, .08, .05, .004), M.black, ring(12, (b) => ({ p: [Math.cos(b) * .15, .08, Math.sin(b) * .15], r: [0, -b, 0] }))));
    const p = new THREE.Group(); p.position.y = .27; m.add(p); p.add(mesh(cyl(.05, .05), M.dark));
    const bl = new THREE.PlaneGeometry(.62, .15, 24, 6), q = bl.attributes.position;
    for (let k = 0; k < q.count; k++) { const x = q.getX(k) / .62 + .5, y = q.getY(k) / .15; const chord = (.055 + .105 * Math.sin(Math.min(1, x * 1.25) * PI * .82)) * (x > .93 ? 1 - (x - .93) * 9 : 1), tw = .72 - x * .5; const yy = y * chord; q.setXYZ(k, .04 + x * .6, yy * Math.sin(tw) + (1 - 4 * y * y) * .008, yy * Math.cos(tw) + x * x * -.04); }
    bl.computeVertexNormals();
    p.add(inst(bl, M.std({ color: 0xc4c6c8, roughness: .3, metalness: .4, side: THREE.DoubleSide }), ring(3, (b) => ({ r: [0, b, 0] }))));
props.push([p, i % 2 ? 1 : -1]);
  });
  const plate = new THREE.Shape(); plate.moveTo(-.55, -.2); plate.lineTo(.4, -.2); plate.lineTo(.62, -.12); plate.lineTo(.62, .12); plate.lineTo(.4, .2); plate.lineTo(-.55, .2); plate.lineTo(-.55, -.2);
  root.add(mesh(extrude(plate, .04, .006), carbon, [0, .08, 0], [PI / 2, 0, 0]), mesh(extrude(plate, .001, .0), carbon, [0, .08, 0], [PI / 2, 0, 0])); lid.add(mesh(extrude(plate, .035, .006), carbon, [0, .4, 0], [PI / 2, 0, 0]));
  root.add(inst(cyl(.025, .3, 16), M.orange, [[-.5, .16], [-.5, -.16], [0, .17], [0, -.17], [.5, .1], [.5, -.1]].map(([x, z]) => ({ p: [x, .22, z] }))));
  pcb.add(inst(box(.3, .02, .3, .005), M.std({ color: 0x3b3d40, roughness: .5 }), [{ p: [-.12, .13, 0] }, { p: [-.12, .2, 0] }, { p: [-.12, .27, 0] }]), inst(box(.06, .025, .06, .004), M.black, [[-.18, -.05], [-.05, .06], [-.2, .08], [-.06, -.08]].flatMap(([x, z]) => [.15, .22, .29].map((y) => ({ p: [x, y, z] }))))); lid.add(mesh(box(.68, .2, .3, .03), M.std({ color: 0x23262b, roughness: .7 }), [-.08, .52, 0]), mesh(box(.12, .23, .33, .01), M.orange, [-.08, .52, 0]));
  eye.add(mesh(box(.18, .19, .19, .03), M.black, [.6, .24, 0], [0, 0, .35]), mesh(cyl(.065, .1), M.dark, [.7, .28, 0], [0, 0, PI / 2 + .35 - PI]), mesh(new THREE.SphereGeometry(.055, 24, 16), M.std({ color: 0x1a2a4a, metalness: .9, roughness: .08 }), [.735, .295, 0]));
  root.add(mesh(tube([[-.55, .2, .1], [-.75, .35, .16], [-.85, .6, .2]], .012), M.black), mesh(tube([[-.55, .2, -.1], [-.75, .35, -.16], [-.85, .6, -.2]], .012), M.black));
  const st = { x: 0, z: 0 };
  return { group: root, scale: 1.02, update: (t, c) => {
    props.forEach(([p, d]) => { p.rotation.y = d * t * 26; });
    st.x += (c.py * .28 - st.x) * .05; st.z += (-c.px * .4 - st.z) * .05;
    root.rotation.set(.3 - st.x, 0, st.z + Math.sin(t * .9) * .03); root.position.y = Math.sin(t * 1.4) * .05; lid.position.y = c.ex * .75; pcb.position.y = c.ex * .32; eye.position.x = c.ex * .45; arms.forEach(([g, a]) => g.position.set(Math.cos(a) * c.ex * .35, -c.ex * .15, Math.sin(a) * c.ex * .35));
  }, ax: 'r', stream: { share: .035, speed: .5, inner: .55, p: [[1, .9], [-1, .9], [-1, -.9], [1, -.9]].map(([x, z]) => { const l = 1.3 / Math.hypot(x, z), X = x * l, Z = z * l; return [X, .75, Z, .7, X, .3, Z, .6, X, 0, Z, .5, X, -.6, Z, .46, X, -1.3, Z, .5, X, -2.3, Z, .72]; }) } };
}

// ------------------------------------------------------------------ cooled camera (generic layout on purpose)
export function camera(u) {
  const M = palette(u), root = new THREE.Group();
  const front = new THREE.Group(), mid = new THREE.Group(), back = new THREE.Group(); root.add(front, mid, back);
  const sq = new THREE.Shape(); const w = .82; sq.moveTo(-w + .15, -w); sq.lineTo(w - .15, -w); sq.lineTo(w, -w + .15); sq.lineTo(w, w - .15); sq.lineTo(w - .15, w); sq.lineTo(-w + .15, w); sq.lineTo(-w, w - .15); sq.lineTo(-w, -w + .15); sq.lineTo(-w + .15, -w);
  const hole = new THREE.Path(); hole.absarc(0, 0, .5, 0, TAU, true); sq.holes.push(hole);
  front.add(mesh(extrude(sq, .5, .02), M.dark, [0, 0, .1]));
  front.add(mesh(lathe([[.5, 0], [.66, 0], [.66, .16], [.62, .18], [.5, .18], [.5, 0]], 96), M.steel, [0, 0, .62], [PI / 2, 0, 0]));
  front.add(inst(cyl(.035, .06, 20), M.steel, ring(8, (a) => ({ p: [Math.cos(a) * .58, Math.sin(a) * .58, .8], r: [PI / 2, 0, 0] }))));
  front.add(mesh(lathe([[.665, 0], [.672, .02], [.672, .05], [.665, .07]], 96), M.orange, [0, 0, .66], [PI / 2, 0, 0]));
  // sensor: iridescent die in a ceramic carrier
  mid.add(mesh(box(.86, .86, .07, .02), M.white, [0, 0, .08]));
  mid.add(mesh(box(.62, .62, .03, .005), M.std({ color: 0x17324a, metalness: .85, roughness: .16 }, { key: 'die', color: `vec3 vd=normalize(vViewPosition); float th=vd.x*3.+vd.y*2.+vOP.x*1.5+vOP.y; diffuseColor.rgb=mix(diffuseColor.rgb,.5+.5*cos(6.283*(th+vec3(0.,.33,.67))),.55); diffuseColor.rgb*=.75+.25*step(.06,fract(vOP.x*22.))*step(.06,fract(vOP.y*22.));` }), [0, 0, .13]));
  mid.add(inst(box(.02, .008, .03, .002), M.brass, [...ring(88, (_, i) => { const s = Math.floor(i / 22), k = (i % 22) / 21 * .6 - .3; return s === 0 ? { p: [k, .37, .125], r: [0, 0, PI / 2] } : s === 1 ? { p: [k, -.37, .125], r: [0, 0, PI / 2] } : s === 2 ? { p: [.37, k, .125] } : { p: [-.37, k, .125] }; })]));
  mid.add(mesh(box(.8, .8, .06, .01), M.copper, [0, 0, -.02]), mesh(box(.86, .86, .03, .005), M.white, [0, 0, -.1]), mesh(box(.86, .86, .03, .005), M.white, [0, 0, -.27]));
  const legs = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) legs.push({ p: [-.36 + i * .09, -.36 + j * .09, -.185] });
  mid.add(inst(box(.05, .05, .14, .004), M.std({ color: 0x7b8086, metalness: .7, roughness: .5 }), legs));
  const fins = []; for (let i = 0; i < 21; i++) fins.push({ p: [-.78 + i * .078, 0, -.3] });
  back.add(mesh(box(1.66, 1.6, .1, .015), M.alu, [0, 0, 0]), inst(box(.022, 1.58, .52, .004), M.alu, fins));
  back.add(mesh(lathe([[.7, 0], [.76, 0], [.76, .2], [.7, .2], [.7, 0]], 96), M.dark, [0, 0, -.8], [PI / 2, 0, 0]));
  const fan = new THREE.Group(); fan.position.z = -.7; back.add(fan); const fb = new THREE.PlaneGeometry(.5, .3, 10, 4); fb.translate(.42, 0, 0); fb.rotateX(.7);
  fan.add(mesh(cyl(.17, .14), M.black, [0, 0, 0], [PI / 2, 0, 0]), inst(fb, M.std({ color: 0x15171a, roughness: .6, side: THREE.DoubleSide }), ring(7, (a) => ({ r: [0, 0, a] }))));
  const set = (e) => { front.position.z = .25 + e * .75; mid.position.z = .05; back.position.z = -.42 - e * .6; }; set(.6);
  root.rotation.y = -.72;
  return { group: root, ax: [0, 0, 1], scale: .92, update: (t, c) => { set(.0 + c.ex * 1.15); fan.rotation.z = t * 6; }, stream: { share: .05, speed: .3, inner: 0, p: [[0, 0, .2, .3, 0, 0, -.2, .4, 0, 0, -.7, .7, 0, 0, -1.1, .8, 0, 0, -1.8, .9, 0, 0, -3, 1.2]] } };
}

// ------------------------------------------------------------------ gas turbine
export function turbine(u) {
  const M = palette(u), root = new THREE.Group(), rotor = new THREE.Group(); root.add(rotor);
  const blade = (h, c, tw) => { const g = new THREE.PlaneGeometry(c, h, 6, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h + .5, x = p.getX(i) / c; const a = .45 + tw * y, cam = (1 - 4 * x * x) * c * .14, xx = p.getX(i); p.setXYZ(i, xx * Math.cos(a) - cam * Math.sin(a), y * h, xx * Math.sin(a) + cam * Math.cos(a)); } g.computeVertexNormals(); return g; };
  const row = (x, r0, r1, n, c, m, dir = 1, holder = rotor) => holder.add(inst(blade(r1 - r0, c, .55 * dir), m, ring(n, (a) => ({ p: [x, Math.cos(a) * r0, Math.sin(a) * r0], r: [a, 0, 0] }))));
  const bl = M.std({ color: 0xcfd3d7, metalness: 1, roughness: .26, side: THREE.DoubleSide }), hot = M.std({ color: 0x8d8f92, metalness: .95, roughness: .38, side: THREE.DoubleSide, emissive: 0xff4a12, emissiveIntensity: .1 });
  const X = (pts, m, a = 0, l = TAU) => { const o = mesh(lathe(pts, 120, a, l), m); o.rotation.z = -PI / 2; return o; };
  rotor.add(X([[.001, -1.72], [.1, -1.66], [.2, -1.5], [.26, -1.35], [.3, -1.0], [.42, -.35], [.42, -.1], [.2, -.05], [.2, .55], [.4, .6], [.4, 1.12], [.28, 1.3], [.12, 1.55], [.001, 1.6]], M.steel));
  row(-1.42, .24, .95, 22, .22, bl, 1.4);
  for (let i = 0; i < 8; i++) { const x = -1.12 + i * .125, r0 = .29 + i * .018; row(x, r0, .84 - i * .036, 34 + i * 3, .075, bl); }
  row(.68, .4, .74, 46, .11, hot, -1); row(.86, .4, .8, 42, .12, hot, -1); row(1.05, .39, .87, 38, .13, hot, -1);
  // combustor cans
  const can = lathe([[.001, -.28], [.06, -.27], [.1, -.2], [.1, .2], [.07, .3], [.05, .3]], 32);
  const glow = M.std({ color: 0x5b3a2a, metalness: .8, roughness: .45, emissive: 0xff5a14, emissiveIntensity: .8 }, { key: 'can', emissive: 'totalEmissiveRadiance *= .08+1.9*smoothstep(.55,.8,vn(vOP*vec3(16.,9.,16.)+uTime*.6));' });
  const cans = new THREE.Group(), shell = new THREE.Group(); root.add(cans, shell); cans.add(inst(can, glow, ring(10, (a) => ({ p: [.22, Math.cos(a) * .46, Math.sin(a) * .46], r: [0, 0, -PI / 2] }))));
  // casing, half open
  const cs = M.std({ color: 0x4a4c50, metalness: .85, roughness: .34, side: THREE.DoubleSide }), A = PI * .62, B = PI * 1.02;
  shell.add(X([[1.06, -1.78], [1.0, -1.72], [.98, -1.35], [.88, -1.15], [.62, -.12], [.7, 0], [.7, .5], [.78, .62], [.9, 1.1], [.92, 1.3], [.8, 1.75]], cs, A, B));
  shell.add(X([[1.06, -1.78], [1.1, -1.7], [1.03, -1.35], [.93, -1.14], [.68, -.13], [.75, 0], [.75, .5], [.83, .62], [.95, 1.1], [.97, 1.3], [.8, 1.75]], cs, A, B));
  [[-1.16, .98], [-.1, .78], [.58, .87], [1.3, 1.05]].forEach(([x, r]) => shell.add(X([[r - .1, x - .03], [r, x - .03], [r, x + .03], [r - .1, x + .03]], M.dark, A, B)));
  root.rotation.set(.1, -.5, 0);
  const h = { v: 0 };
  return { group: root, scale: .95, update: (t, c) => { h.v += (1.2 + Math.abs(c.vel) * 22 - h.v) * .05; rotor.rotation.x += h.v * c.dt; shell.position.set(0, c.ex * .55, -c.ex * 1.15); cans.scale.set(1, 1 + c.ex * .75, 1 + c.ex * .75); }, ax: [1, 0, 0], bead: .8, stream: { share: .05, speed: .16, inner: .5, p: [[-2.7, 0, 0, 1.1, -1.5, 0, 0, .95, -.1, 0, 0, .56, .5, 0, 0, .6, 1.15, 0, 0, .86, 3.0, 0, 0, .66]] } };
}

// ------------------------------------------------------------------ satellite with reaction wheels
export function satellite(u) {
  const M = palette(u), root = new THREE.Group(), bus = new THREE.Group(); root.add(bus);
  const foil = M.std({ color: 0xbfc1c4, metalness: 1, roughness: .24 }, { key: 'foil', normal: `{ vec3 q=vOP*9.; float e=.3; float n0=abs(vn(q)-.5); vec3 gN=vec3(abs(vn(q+vec3(e,0,0))-.5)-n0,abs(vn(q+vec3(0,e,0))-.5)-n0,abs(vn(q+vec3(0,0,e))-.5)-n0)/e; normal=normalize(normal-(viewMatrix*vec4(gN,0.)).xyz*.9);} ` });
  const S = .62, rail = [];
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => rail.push({ p: [a * S, 0, b * S], s: [1, 1, 1] }, { p: [0, a * .78, b * S], r: [0, 0, PI / 2], s: [1, S * 2 / 1.56, 1] }, { p: [a * S, b * .78, 0], r: [PI / 2, 0, 0], s: [1, S * 2 / 1.56, 1] }));
  bus.add(inst(box(.08, 1.6, .08, .012), M.alu, rail));
  const top = new THREE.Group(), bot = mesh(box(1.2, .04, 1.2, .01), foil, [0, -.78, 0]), bk = mesh(box(1.18, 1.5, .03, .01), foil, [0, 0, -S]); top.add(mesh(box(1.2, .04, 1.2, .01), foil, [0, .78, 0])); bus.add(top, bot, bk, mesh(box(1.18, .04, 1.18, .01), M.dark, [0, -.32, 0]));
  // four wheels on a pyramid
  const wheels = []; const wg = lathe([[.001, -.05], [.06, -.05], [.06, -.02], [.24, -.02], [.24, -.075], [.33, -.075], [.33, .075], [.24, .075], [.24, .02], [.06, .02], [.06, .05], [.001, .05]], 72);
  ring(4, (a) => { const h = new THREE.Group(); h.position.set(Math.cos(a + PI / 4) * .32, .12, Math.sin(a + PI / 4) * .32); h.rotation.order = 'YXZ'; h.rotation.y = -(a + PI / 4) + PI / 2; h.rotation.x = .95;
    const w = new THREE.Group(); w.add(mesh(wg, M.brass)); w.add(inst(box(.09, .16, .03, .005), M.dark, ring(6, (b) => ({ p: [Math.cos(b) * .285, 0, Math.sin(b) * .285], r: [0, -b, 0] })))); w.scale.setScalar(.92); h.add(w, mesh(cyl(.08, .24), M.dark)); wheels.push(w); bus.add(h); });
  bus.add(mesh(box(.5, .22, .4, .02), M.std({ color: 0x1c5a3a, roughness: .5 }), [-.2, -.55, .1]), mesh(box(.3, .3, .3, .02), M.steel, [.35, -.52, -.15]));
  const wings = [];
  // panels
  const cell = M.std({ color: 0x17191d, metalness: .85, roughness: .2, side: THREE.DoubleSide }, { key: 'cell', color: 'vec2 q=vec2(vOP.x*7.4,vOP.y*6.); vec2 fw=fwidth(q)*1.2+.03; vec2 gg=smoothstep(vec2(0.),fw,min(fract(q),1.-fract(q))); float gl=mix(.35,1.,gg.x*gg.y); float bus2=1.; diffuseColor.rgb=mix(vec3(.75,.77,.8),diffuseColor.rgb*(.8+.5*h31(vec3(floor(q),1.))),gl*bus2);' });
  [-1, 1].forEach((s) => { const w = new THREE.Group(); w.position.x = s * .7; bus.add(w); wings.push([w, s]); w.add(mesh(cyl(.03, .3), M.alu, [s * .1, 0, 0], [0, 0, PI / 2])); for (let k = 0; k < 2; k++) w.add(mesh(box(.82, 1.25, .025, .006), cell, [s * (.62 + k * .88), 0, 0]), mesh(box(.86, 1.29, .018, .005), M.alu, [s * (.62 + k * .88), 0, -.012])); w.rotation.x = -.35; });
  // dish + star tracker
  top.add(mesh(lathe([[.001, 0], [.15, .02], [.3, .085], [.42, .18], [.43, .19], [.3, .1], [.001, .012]], 72), M.white, [.12, .95, 0], [-.4, 0, .15]), mesh(cyl(.02, .3), M.alu, [.12, 1.02, .06], [-.4, 0, .15]), mesh(cyl(.09, .26, 32, .13), M.black, [-.4, .95, .25], [.5, 0, .3]));
  const st = { ax: 0, ay: 0, vx: 0, vy: 0 };
  return { group: root, track: bus, scale: .7, update: (t, c) => {               // the pointer knocks it; it steadies itself
    st.vx += (-9 * st.ax - 3.2 * st.vx) * c.dt + c.dpy * -2.4; st.vy += (-9 * st.ay - 3.2 * st.vy) * c.dt + c.dpx * 2.4;
    st.ax += st.vx * c.dt; st.ay += st.vy * c.dt;
    bus.rotation.set(.35 + st.ax, -.55 + st.ay + t * .03, .12 - st.vy * .05);
    wings.forEach(([w, s]) => { w.position.x = s * (.7 + c.ex * .75); }); top.position.y = c.ex * .8; bot.position.y = -.78 - c.ex * .55; bk.position.z = -S - c.ex * .9;
    const sp = 3 + Math.hypot(st.vx, st.vy) * 30; wheels.forEach((w, i) => { w.rotation.y += (i % 2 ? 1 : -1) * sp * c.dt; });
  }, ax: 'r' };
}

// ------------------------------------------------------------------ Orbit: a hub with things circling it
function icon(k) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 7; g.lineJoin = g.lineCap = 'round';
  const P = (d) => g.stroke(new Path2D(d));
  if (k === 0) P('M24 38h80v54H24zM24 40l40 32 40-32'); if (k === 1) P('M26 32h76v66H26zM26 52h76M46 22v18M82 22v18M46 68h4M64 68h4M82 68h4M46 82h4M64 82h4');
  if (k === 2) P('M64 60a17 17 0 1 0-.1 0zM32 100c2-22 16-30 32-30s30 8 32 30'); if (k === 3) P('M36 22h40l18 18v66H36zM74 22v20h20M50 60h30M50 74h30M50 88h20');
  if (k === 4) P('M28 98V70M52 98V48M76 98V60M100 98V30'); if (k === 5) P('M26 30h76v50H62L44 98V80H26zM46 48h36M46 62h22');
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
export function orbit(u) {
  const M = palette(u), root = new THREE.Group(), rings = [];
  const core = mesh(new THREE.IcosahedronGeometry(.42, 1), M.std({ color: 0x9db7ff, metalness: .9, roughness: .12, flatShading: true, emissive: 0x2a4bd0, emissiveIntensity: .5 })); root.add(core);
  root.add(mesh(new THREE.IcosahedronGeometry(.56, 1), new THREE.MeshBasicMaterial({ color: 0xbfd0ff, wireframe: true, transparent: true, opacity: .16 })));
  root.children[1].userData.skip = true;
  const cols = [0xd9603a, 0x2f9e88, 0xc8922a, 0x3f68c8, 0x8f55b0, 0xc83f62];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group(), r = .82 + i * .2; g.rotation.set(1.15 + Math.sin(i * 2.1) * .28, i * .7, Math.cos(i * 1.7) * .3); root.add(g);
    g.add(mesh(new THREE.TorusGeometry(r, .009, 8, 160), M.alu));
    const n = 1 + (i % 3 === 1 ? 1 : 0), sp = new THREE.Group(); g.add(sp);
    for (let k = 0; k < n; k++) { const a = i * 1.9 + k * PI, card = new THREE.Group(); card.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); card.userData.card = true;
      card.add(mesh(box(.3, .3, .045, .02), M.std({ color: cols[i], metalness: .1, roughness: .35 })));
      const f = new THREE.MeshBasicMaterial({ map: icon(i), transparent: true, depthWrite: false }), q = mesh(new THREE.PlaneGeometry(.22, .22), f, [0, 0, .026]); q.userData.skip = true; card.add(q); card.userData.f = f; sp.add(card); }
    rings.push([sp, (.32 - i * .035) * (i % 2 ? -1 : 1)]);
  }
  const q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  return { group: root, scale: .98, update: (t, c) => { core.rotation.y = t * .4; rings.forEach(([s, v]) => { s.rotation.z = t * v; s.parent.scale.setScalar(1 + c.ex * .35); s.children.forEach((card) => { s.getWorldQuaternion(q).invert(); c.cam.getWorldQuaternion(q2); card.quaternion.copy(q.multiply(q2)); card.userData.f.opacity = Math.max(0, u.uDis.value * 2 - 1); }); }); } };
}

// ------------------------------------------------------------------ hub and filaments (particles only)
export function hub(u) {
  const p0 = V3(0, 0, 0);
  const R = rng(21), fil = [];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + R() * .5, e = (R() - .5) * 1.1, d = V3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)); const L = 2.3 + R() * 1.7; const side = V3(R() - .5, R() - .5, R() - .5).cross(d).normalize(); fil.push([d, L, side, R() * 9, .6 + R() * .7]); }
  const points = (n) => { const out = new Float32Array(n * 4); const p = new THREE.Vector3();
    for (let i = 0; i < n; i++) { const c = R(); let sh;
      const gauss = () => (R() + R() + R() + R() - 2) / 1.0;
      if (c < .2) { const r = Math.pow(R(), 1.8) * .75; p.set(gauss(), gauss() * .7, gauss()).normalize().multiplyScalar(r); sh = 1.1 - r * .7; }
      else if (c < .9) { const f = fil[Math.floor(R() * 9)], s = Math.pow(R(), 1.35), w = .025 + s * .17; p.copy(f[0]).multiplyScalar(.15 + s * f[1]).addScaledVector(f[2], Math.sin(s * 2.6 * f[4] + f[3] * .2) * .55 * s); const k = noise(s * 7 + f[3], f[3], 1); p.x += gauss() * w * (.6 + k); p.y += gauss() * w * (.6 + k); p.z += gauss() * w * (.6 + k); sh = .95 - s * .72 + (k > .72 ? .35 : 0); }
      else { p.set(gauss(), gauss() * .6, gauss()).multiplyScalar(2.1); sh = .1 + R() * .12; }
      out.set([p.x, p.y, p.z, sh], i * 4); }
    return out; };
  const root = new THREE.Group();
  const star = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color: 0xffd9b8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); star.scale.setScalar(1.5); star.userData.skip = true; root.add(star);
  const st = fil.slice(0, 4).map((f) => { const o = []; for (let i = 0; i < 6; i++) { const s = 1 - i / 5; p0.copy(f[0]).multiplyScalar(.05 + s * f[1] * 1.15).addScaledVector(f[2], Math.sin(s * 2.6 * f[4] + f[3] * .2) * .55 * s); o.push(p0.x, p0.y, p0.z, .02 + s * .16); } return o; });
  return { group: root, points, ghost: true, bead: 1.6, glow: .8, stream: { share: .12, speed: .1, inner: 0, p: st }, ax: 'r', spin: .05, update: (t) => { const k = Math.max(0, u.uDis.value * 2 - 1); star.material.opacity = k * (.42 + .05 * Math.sin(t * 2)); } };
}
export function softDot() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.12, 'rgba(255,255,255,.55)'); r.addColorStop(.4, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }

// ------------------------------------------------------------------ the fall: what is left of the stone pours down onto a heap
export function fall() {
  const R = rng(5), wob = (a, r) => 1 + .10 * Math.sin(a * 3 + 1) + .06 * Math.sin(a * 7 + r * 5), H = 1.02, RR = 2.15, y0 = -1.84;
  const path = []; for (let i = 0; i < 6; i++) { const t = i / 5; path.push(.04 * Math.sin(t * 5), 4.4 - t * (4.4 - y0 - H + .06), 0, .05 + .10 * t * t + (i === 5 ? .16 : 0)); }
  return { group: new THREE.Group(), ghost: true, area: 11, stream: { p: [path], share: .16, inner: 0, speed: .42 }, stride: 8,
    extra: (n) => { const o = new Float32Array(n * 8); for (let i = 0; i < n; i++) { const a = R() * TAU, k = Math.sqrt(R()), far = R() < .06 ? 1 + R() * R() * .9 : 1, r = k * RR * wob(a, k) * far, q = r / RR, h = q < 1 ? H * (Math.pow(1 - q, 1.12) - .10 * Math.exp(-q * q * 60)) : 0, x = Math.cos(a) * r, z = Math.sin(a) * r, m = .55 + .35 * Math.sin(a * 9 + k * 3) * k * .5; let nx = Math.cos(a) * .46 + (R() - .5) * .5, ny = 1, nz = Math.sin(a) * .46 + (R() - .5) * .5; const l = Math.hypot(nx, ny, nz); o.set([x, y0 + h + R() * .012, z, m * (.7 + R() * .5), nx / l, ny / l, nz / l, 14], i * 8); } return o; } };
}

// ------------------------------------------------------------------ debris around a planet
export function debris(u) {
  const M = palette(u), R = rng(33), root = new THREE.Group(), frags = [];
  const point = (r0, r1) => { const z = R() * 2 - 1, a = R() * TAU, q = Math.sqrt(1 - z * z), r = r0 + R() * (r1 - r0); return [q * Math.cos(a) * r, z * r, q * Math.sin(a) * r]; };
  const geos = [[box(.2, .13, .012, .003), M.std({ color: 0x1a2c60, metalness: .7, roughness: .3 })], [cyl(.05, .17, 20), M.steel], [new THREE.CylinderGeometry(.035, .035, .04, 6), M.brass], [box(.12, .02, .05, .004), M.alu], [new THREE.IcosahedronGeometry(.06, 0), M.white]];
  geos.forEach(([g, m], i) => { const n = [16, 10, 30, 30, 18][i]; const im = inst(g, m, Array.from({ length: n }, () => ({ p: point(1.25, 1.85), r: [R() * 6, R() * 6, R() * 6], s: Array(3).fill(.55 + R() * .8) }))); const h = new THREE.Group(); h.add(im); h.rotation.set(R(), R(), R()); root.add(h); frags.push([h, .06 + R() * .12]); });
  const globe = mesh(new THREE.SphereGeometry(1, 96, 64), M.std({ color: 0x1a4a7a, roughness: .75 }, { key: 'gl', color: 'float l=smoothstep(.5,.56,fbm(vOP*2.1+3.)); float cl=smoothstep(.5,.75,fbm(vOP*vec3(3.,5.,3.)+uTime*.01)); diffuseColor.rgb=mix(mix(vec3(.02,.09,.2),vec3(.16,.17,.09),l),vec3(.85),cl*.85);', emissive: 'float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.); totalEmissiveRadiance+=vec3(.2,.5,1.)*fr*.9;' })); root.add(globe);
  const planes = Array.from({ length: 34 }, () => [V3(R() - .5, R() - .5, R() - .5).normalize(), 1.2 + R() * .75]);
  const points = (n) => { const o = new Float32Array(n * 4), p = V3(0, 0, 0), a = V3(0, 0, 0), b = V3(0, 0, 0); for (let i = 0; i < n; i++) { if (false) { const q = point(1.0, 1.01); o.set([...q, noise(q[0] * 3 + 9, q[1] * 3 + 9, q[2] * 3 + 9)], i * 4); } else { const [nn, r] = planes[Math.floor(Math.pow(R(), 1.4) * 34)]; a.set(nn.y, -nn.x, .1).normalize(); b.crossVectors(nn, a); const t = R() * TAU, rr = r + (R() - .5) * .07; p.copy(a).multiplyScalar(Math.cos(t) * rr).addScaledVector(b, Math.sin(t) * rr); o.set([p.x + (R() - .5) * .04, p.y + (R() - .5) * .04, p.z + (R() - .5) * .04, .55 + R() * .5], i * 4); } } return o; };
  return { group: root, ax: 'r', extra: points, share: .4, bead: 1.25, scale: .92, spin: .06, update: (t) => { frags.forEach(([h, v]) => { h.rotation.y = t * v; }); } };
}

// ------------------------------------------------------------------ the nozzle that could not be made
export function nozzle(u) {
  const M = palette(u), root = new THREE.Group();
  const prof = (y) => (y > .75 ? .5 : y > .15 ? .27 + .23 * ((v) => v * v * (3 - 2 * v))((y - .15) / .6) : .27 + .83 * Math.pow((.15 - y) / 1.75, .7));
  const pts = []; for (let i = 0; i <= 60; i++) { const y = 1.35 - (i / 60) * 2.95; pts.push([prof(y), y]); }
  const heat = { key: 'heat', emissive: 'float hy=smoothstep(-.1,-1.6,vOP.y); float fl=.75+.5*vn(vec3(vOP.xz*5.,vOP.y*4.+uTime*3.)); totalEmissiveRadiance+=mix(vec3(.9,.08,.0),vec3(1.,.55,.18),hy)*hy*hy*1.1*fl;' };
  const inc = M.std({ color: 0x77797c, metalness: .95, roughness: .38, side: THREE.DoubleSide }, heat);
  root.add(mesh(lathe(pts, 120), inc));
  const rib = tube(pts.filter((_, i) => i % 3 === 0).map(([r, y]) => [r + .012, y, 0]), .024, 70, 7);
  const heat2 = { key: 'heat2', emissive: 'float hy=smoothstep(-.1,-1.6,vOP.y); totalEmissiveRadiance+=mix(vec3(.9,.08,.0),vec3(1.,.5,.15),hy)*hy*hy*.9*(.75+.5*vn(vec3(vOP.xz*6.,vOP.y*4.+uTime*3.)));' };
  root.add(inst(rib, M.std({ color: 0xa2a4a7, metalness: 1, roughness: .32 }, heat2), ring(64, (a) => ({ r: [0, a, 0] }))));
  root.add(mesh(new THREE.TorusGeometry(.6, .085, 20, 96), M.steel, [0, 1.12, 0], [PI / 2, 0, 0]), mesh(new THREE.TorusGeometry(1.12, .05, 16, 120), M.std({ color: 0x8c8078, metalness: 1, roughness: .4 }, heat2), [0, -1.58, 0], [PI / 2, 0, 0]));
  root.add(mesh(lathe([[.5, 1.3], [.72, 1.3], [.72, 1.42], [.5, 1.42]], 96), M.steel), inst(new THREE.CylinderGeometry(.035, .035, .2, 6), M.dark, ring(14, (a) => ({ p: [Math.cos(a) * .65, 1.36, Math.sin(a) * .65] }))));
  root.add(mesh(tube([[.62, 1.12, 0], [.95, 1.2, 0], [1.05, 1.5, 0], [.9, 1.75, 0]], .07), M.steel));
  root.position.y = .1;
  return { group: G(root), track: root, scale: .9, update: (t, c) => { root.rotation.set(.5 + Math.sin(t * .35) * .2, t * .22, .35 + Math.sin(t * .27) * .18); }, stream: { share: .14, speed: .5, inner: .72, p: [[0, -3, 0, 1.0, 0, -1.6, 0, 1.3, 0, -.5, 0, 1.05, 0, .4, 0, .75, 0, 1.4, 0, .9, 0, 3.6, 0, 1.3]] } };
}

// ------------------------------------------------------------------ the microphone
export function mic(u) {
  const M = palette(u), root = new THREE.Group(), head = new THREE.Group(); root.add(head);
  const grille = M.std({ color: 0xc9ccd1, metalness: 1, roughness: .3, side: THREE.DoubleSide }, { key: 'gril', color: `vec3 nn=normalize(vOP); vec2 q=vec2(atan(nn.z,nn.x)*13.,nn.y*18.); vec2 w=abs(fract(q+vec2(floor(q.y)*.5,0.))-.5); float hole=smoothstep(.34,.26,max(w.x,w.y)); diffuseColor.rgb*=1.-hole*.93;`, normal: 'normal=normalize(normal+ (vn(vOP*60.)-.5)*.15);' });
  const s = new THREE.SphereGeometry(.46, 96, 72); s.scale(1, 1.12, 1); head.add(mesh(s, grille, [0, .72, 0]), mesh(new THREE.SphereGeometry(.42, 32, 24), M.black, [0, .72, 0]));
  head.add(mesh(lathe([[.47, .66], [.5, .66], [.5, .76], [.47, .76]], 96), M.steel));
  head.add(mesh(lathe([[.001, -1.35], [.17, -1.35], [.19, -1.3], [.2, -1.1], [.27, .1], [.38, .3], [.4, .38], [.36, .42]], 96), M.std({ color: 0x1c1e22, metalness: .5, roughness: .42 })));
  head.add(mesh(lathe([[.275, .08], [.29, .08], [.31, .16], [.295, .17]], 96), M.brass), mesh(box(.09, .24, .04, .02), M.steel, [0, -.25, .245], [-.06, 0, 0]));
  head.add(mesh(tube([[0, -1.35, 0], [0, -1.6, .02], [.1, -1.85, .1], [.35, -2.15, .05], [.2, -2.6, -.1], [.3, -3.2, 0]], .035, 60), M.rubber));
  head.rotation.set(.35, 0, -.42); head.position.y = .25;
  return { group: root, track: head, scale: .95, update: (t, c) => { head.rotation.z = -.42 + c.px * .12; head.rotation.x = .35 - c.py * .12; head.rotation.y = t * .15; } };
}

// ------------------------------------------------------------------ truss, not on the page yet
export function truss(u) {
  const M = palette(u), root = new THREE.Group(), n = 7, a = .52, L = n * a, nodes = [], st = [], up = V3(0, 1, 0), q = new THREE.Quaternion(), e = new THREE.Euler();
  const P = (i, k) => V3(-L / 2 + i * a, [-.5, -.5, .5, .5][k] * a * 1.15, [-.5, .5, .5, -.5][k] * a * 1.15);
  const add = (p1, p2, r = .022) => { const d = p2.clone().sub(p1), l = d.length(); q.setFromUnitVectors(up, d.normalize()); e.setFromQuaternion(q); st.push({ p: p1.clone().add(p2).multiplyScalar(.5).toArray(), r: [e.x, e.y, e.z], s: [r / .02, l, r / .02] }); };
  for (let i = 0; i <= n; i++) for (let k = 0; k < 4; k++) { nodes.push({ p: P(i, k).toArray() }); add(P(i, k), P(i, (k + 1) % 4)); if (i < n) { add(P(i, k), P(i + 1, k), .03); add(P(i, k), P(i + 1, (k + 1) % 4), .016); } }
  root.add(inst(cyl(.02, 1, 14), M.alu, st), inst(new THREE.IcosahedronGeometry(.06, 1), M.brass, nodes));
  root.rotation.set(.35, -.55, .3);
  return { group: G(root), scale: .9, spin: .08 };
}

// ------------------------------------------------------------------ RFID sorting arm
export function sorter(u) {
  const M = palette(u), root = new THREE.Group(), L1 = .86, L2 = .78;
  root.add(mesh(lathe([[.001, 0], [1.72, 0], [1.75, .02], [1.75, .08], [1.72, .1], [.001, .1]], 180), M.dark, [0, -1.2, 0]), mesh(lathe([[1.62, .101], [1.64, .101], [1.64, .106], [1.62, .106]], 180), M.steel, [0, -1.2, 0]));
  const bins = []; [-.95, 0, .95].forEach((a, i) => { const g = new THREE.Group(), r = 1.18; g.position.set(Math.cos(a) * r, -1.1, Math.sin(a) * r); g.rotation.y = -a; root.add(g); bins.push(a);
    [[.5, .3, .025, 0, .27], [.5, .3, .025, 0, -.27], [.025, .3, .54, .25, 0], [.025, .3, .54, -.25, 0]].forEach(([x, y, z, px, pz]) => g.add(mesh(box(x, y, z, .008), M.alu, [px, .15, pz])));
    const cubes = []; for (let k = 0; k < 2 + i; k++) cubes.push({ p: [((k % 2) - .5) * .2, .09 + Math.floor(k / 2) * .16, ((k >> 1) - .5) * .12], r: [0, k * .6, 0] }); g.add(inst(box(.15, .15, .15, .015), M.white, cubes)); });
  // reader: a pad with a square spiral antenna
  const pad = new THREE.Group(); pad.position.set(-1.1, -1.07, .35); pad.rotation.y = .3; root.add(pad); pad.add(mesh(box(.62, .06, .62, .02), M.black, [0, 0, 0]));
  const sp = []; for (let k = 0; k < 6; k++) { const r = .26 - k * .036; sp.push([-r, .036, -r], [r, .036, -r], [r, .036, r], [-r + .036, .036, r]); }
  { const segs = []; for (let i = 0; i < sp.length - 1; i++) { const a = V3(...sp[i]), b = V3(...sp[i + 1]), d = b.clone().sub(a); segs.push({ p: a.clone().add(b).multiplyScalar(.5).toArray(), r: [0, Math.atan2(-d.z, d.x), 0], s: [d.length() + .01, 1, 1] }); } pad.add(inst(box(1, .008, .012, .002), M.brass, segs)); }
  const j0 = new THREE.Group(); j0.position.set(0, -1.1, 0); root.add(j0);
  j0.add(mesh(lathe([[.001, 0], [.36, 0], [.38, .02], [.38, .1], [.3, .16], [.24, .3], [.001, .3]], 120), M.alu), inst(new THREE.CylinderGeometry(.03, .03, .05, 6), M.dark, ring(8, (a) => ({ p: [Math.cos(a) * .33, .13, Math.sin(a) * .33] }))));
  j0.add(inst(box(.24, .5, .05, .02), M.orange, [{ p: [0, .5, .15] }, { p: [0, .5, -.15] }]));
  const bar = (l, w1, w2, d) => { const n = Math.floor(l / .2), h = []; for (let i = 1; i < n; i++) { const x = (i / n) * l; h.push([x, 0, (w1 + (w2 - w1) * (i / n)) * .5]); } return extrude(capsuleShape(l, w1, w2, h), d); };
  const joint = (r, l) => G(mesh(cyl(r, l, 64), M.dark, [0, 0, 0], [PI / 2, 0, 0]), mesh(cyl(r * .72, l + .03, 64), M.steel, [0, 0, 0], [PI / 2, 0, 0]), inst(new THREE.CylinderGeometry(.012, .012, l + .05, 6), M.black, ring(6, (a) => ({ p: [Math.cos(a) * r * .52, Math.sin(a) * r * .52, 0], r: [PI / 2, 0, 0] }))));
  const j1 = new THREE.Group(); j1.position.set(0, .64, 0); j0.add(j1); j1.add(mesh(bar(L1, .12, .09, .035), M.alu, [0, 0, .075]), mesh(bar(L1, .12, .09, .035), M.alu, [0, 0, -.11]), joint(.11, .4));
  const j2 = new THREE.Group(); j2.position.set(L1, 0, 0); j1.add(j2); j2.add(mesh(bar(L2, .09, .06, .05), M.steel, [0, 0, -.025]), joint(.085, .28));
  const j3 = new THREE.Group(); j3.position.set(L2, 0, 0); j2.add(j3); j3.add(joint(.06, .18), mesh(cyl(.05, .16, 40), M.steel, [.1, 0, 0], [0, 0, PI / 2]), mesh(box(.06, .22, .14, .015), M.dark, [.19, 0, 0]), inst(box(.2, .025, .09, .008), M.alu, [{ p: [.3, .09, 0] }, { p: [.3, -.09, 0] }]), mesh(box(.15, .15, .15, .015), M.white, [.38, 0, 0]));
  const seq = [2.85, -.95, 2.85, 0, 2.85, .95];
  const pose = (tx, ty) => { const d = Math.min(L1 + L2 - .02, Math.hypot(tx, ty)), a = Math.atan2(ty, tx), k = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)), e = Math.acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2)); j1.rotation.z = a + k; j2.rotation.z = -(PI - e); j3.rotation.z = -(a + k) + (PI - e) - PI / 2; };
  pose(1.05, .35);
  return { group: root, scale: .88, update: (t) => { const s = t * .28, i = Math.floor(s) % 6, f = s % 1, e = (v) => v * v * (3 - 2 * v), m = e(Math.min(1, f * 1.5)); const A = seq[i], B = seq[(i + 1) % 6]; j0.rotation.y = -(A + (B - A) * m); const dip = Math.max(0, (f - .7) / .3), y = .45 - Math.sin(dip * PI) * .42; pose(1.14, y); } };
}

// ------------------------------------------------------------------ a hand made of light, and the small robot it drives
const HAND = [[0, -1.0], [-.34, -.72], [-.62, -.42], [-.84, -.14], [-1.0, .12], [-.3, .08], [-.38, .52], [-.42, .8], [-.45, 1.04], [-.04, .14], [-.05, .64], [-.06, .96], [-.06, 1.22], [.2, .08], [.25, .54], [.28, .82], [.3, 1.06], [.42, -.06], [.53, .28], [.6, .5], [.66, .7]];
const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [0, 9], [9, 10], [10, 11], [11, 12], [0, 13], [13, 14], [14, 15], [15, 16], [0, 17], [17, 18], [18, 19], [19, 20], [5, 9], [9, 13], [13, 17], [1, 5], [2, 5]];
export function hand(u) {
  const M = palette(u), root = new THREE.Group(), car = new THREE.Group(), R = rng(17), S = 1.18; car.position.set(0, -1.75, .35); root.add(car);
  const J = HAND.map(([x, y], i) => V3(x * S, y * S + .42, (i % 4 === 0 && i ? .12 : 0) + (i > 0 && i < 5 ? .16 : 0)));
  // robot
  const deck = new THREE.Shape(); deck.moveTo(-.55, -.3); deck.lineTo(.4, -.3); deck.quadraticCurveTo(.62, -.3, .62, 0); deck.quadraticCurveTo(.62, .3, .4, .3); deck.lineTo(-.55, .3); deck.lineTo(-.55, -.3);
  car.add(mesh(extrude(deck, .04, .008), M.alu, [0, .02, 0], [PI / 2, 0, 0]), mesh(extrude(deck, .03, .006), M.dark, [0, .24, 0], [PI / 2, 0, 0]), inst(cyl(.022, .22, 16), M.steel, [[-.48, .23], [-.48, -.23], [.35, .23], [.35, -.23]].map(([x, z]) => ({ p: [x, .12, z] }))));
  car.add(mesh(box(.5, .02, .28, .004), M.black, [-.1, .26, 0]), mesh(box(.24, .035, .18, .006), M.steel, [-.05, .285, 0]), inst(box(.012, .06, .012, .002), M.brass, ring(30, (_, i) => ({ p: [-.32 + (i % 15) * .032, .285, i < 15 ? .115 : -.115] }))), mesh(box(.3, .1, .2, .015), M.dark, [-.2, .08, 0]));
  const wh = []; [-1, 1].forEach((s) => { const w = new THREE.Group(); w.position.set(-.25, 0, s * .4); w.add(mesh(lathe([[.17, -.07], [.24, -.07], [.26, -.04], [.26, .04], [.24, .07], [.17, .07], [.17, -.07]], 72), M.rubber, [0, 0, 0], [PI / 2, 0, 0]), inst(box(.02, .02, .14, .004), M.rubber, ring(36, (a) => ({ p: [Math.cos(a) * .262, Math.sin(a) * .262, 0], r: [0, 0, a] }))), inst(box(.17, .03, .03, .008), M.steel, ring(5, (a) => ({ p: [Math.cos(a) * .095, Math.sin(a) * .095, 0], r: [0, 0, a] }))), mesh(cyl(.05, .12, 32), M.steel, [0, 0, 0], [PI / 2, 0, 0])); car.add(w); wh.push(w); });
  car.add(mesh(new THREE.SphereGeometry(.09, 40, 24), M.steel, [.42, -.14, 0]), mesh(lathe([[.1, 0], [.13, 0], [.13, .1], [.1, .1]], 48), M.dark, [.42, -.12, 0]));
  const skel = new THREE.Group(); root.add(skel); const lm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }), up = V3(0, 1, 0), q = new THREE.Quaternion(), e = new THREE.Euler();
  const nodes = inst(new THREE.SphereGeometry(.038, 20, 14), lm, J.map((p) => ({ p: p.toArray() }))), bones = inst(cyl(.007, 1, 8), lm, BONES.map(([a, b]) => { const d = J[b].clone().sub(J[a]), l = d.length(); q.setFromUnitVectors(up, d.normalize()); e.setFromQuaternion(q); return { p: J[a].clone().add(J[b]).multiplyScalar(.5).toArray(), r: [e.x, e.y, e.z], s: [1, l, 1] }; }));
  [nodes, bones].forEach((m) => { m.userData.skip = true; skel.add(m); });
  // flesh: tapered capsules, keeping only what is on the outside
  const rad = (i) => ([.3, .24, .17, .14, .11][i <= 4 ? i : 0] ?? .13) * S * (i === 0 ? .9 : 1), rr = (i) => (i <= 4 ? rad(i) : [.19, .135, .115, .095][(i - 5) % 4] * S);
  const caps = [...BONES, [0, 13], [1, 9], [1, 13]].map(([a, b]) => [J[a], J[b], rr(a), rr(b)]), pq = V3(), ab = V3();
  const sd = (p) => { let m = 9; for (const [a, b, r1, r2] of caps) { ab.copy(b).sub(a); const h = Math.min(1, Math.max(0, pq.copy(p).sub(a).dot(ab) / ab.lengthSq())); pq.copy(a).addScaledVector(ab, h); const dx = p.x - pq.x, dy = p.y - pq.y, dz = (p.z - pq.z) * 1.55; const d = Math.hypot(dx, dy, dz) - (r1 + (r2 - r1) * h); m = m === 9 ? d : -Math.log(Math.exp(-26 * m) + Math.exp(-26 * d)) / 26; } return m; };
  const points = (n) => { const o = new Float32Array(n * 4), nc = 0, p = V3(), g = V3(), l = V3(-.5, .6, .6).normalize();
    const bank = []; while (bank.length < 6000) { p.set((R() - .5) * 2.9, (R() - .5) * 3.3 + .4, (R() - .5) * 1.1); if (Math.abs(sd(p)) > .3) continue; for (let k = 0; k < 4; k++) { const d = sd(p), h = .004; g.set(sd(p.clone().setX(p.x + h)) - d, sd(p.clone().setY(p.y + h)) - d, sd(p.clone().setZ(p.z + h)) - d).normalize(); p.addScaledVector(g, -d); } bank.push([p.x, p.y, p.z, .16 + .95 * Math.pow(Math.max(0, g.dot(l)), 1.6) + .35 * Math.pow(1 - Math.abs(g.z), 3)]); }
    for (let i = nc; i < n; i++) { const b = bank[Math.floor(R() * bank.length)], j = .02; o.set([b[0] + (R() - .5) * j, b[1] + (R() - .5) * j, b[2] + (R() - .5) * j, b[3]], i * 4); } return o; };
  return { group: root, only: car, extra: points, share: .84, area: 10.5, scale: .9, update: (t, c) => { wh.forEach((w) => { w.rotation.z = -c.px * 5 - t * .6; }); car.rotation.y = .5 + c.px * .5 + Math.sin(t * .5) * .15; lm.opacity = Math.max(0, u.uDis.value * 3 - 2) * .9; } };
}

// ------------------------------------------------------------------ the sky over Vellore, with two constellations in their true places
const RD = PI / 180, sky3 = (ra, de, r = 1.9) => V3(Math.cos(de * RD) * Math.cos((ra - 122) * RD) * r, Math.sin(de * RD) * r, Math.cos(de * RD) * Math.sin((ra - 122) * RD) * r);
const ORI = [[88.79, 7.41], [81.28, 6.35], [85.19, -1.94], [84.05, -1.2], [83.0, -.3], [86.94, -9.67], [78.63, -8.2], [83.78, 9.93]], OL = [[0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [0, 7], [1, 7], [5, 6]];
const DIP = [[165.93, 61.75], [165.46, 56.38], [178.46, 53.69], [183.86, 57.03], [193.51, 55.96], [200.98, 54.93], [206.89, 49.31]], DL = [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]];
export function sky() {
  const R = rng(41), root = new THREE.Group();
  const points = (n) => { const o = new Float32Array(n * 4), p = V3(), q = V3(); const lines = [...OL.map(([a, b]) => [ORI[a], ORI[b]]), ...DL.map(([a, b]) => [DIP[a], DIP[b]])], st = [...ORI, ...DIP];
    for (let i = 0; i < n; i++) { const c = R(); let s = .5; const j = (k) => (R() + R() + R() - 1.5) * k;
      if (c < .34) { const k = Math.floor(R() * 12); p.copy(sky3(k * 30, R() * 180 - 90)); s = .13; } else if (c < .52) { const k = Math.floor(R() * 7) - 3; p.copy(sky3(R() * 360, k * 25)); s = .13; }
      else if (c < .6) { p.copy(sky3(R() * 360, 0)); s = .5; }
      else if (c < .68) { const [a, b] = lines[Math.floor(R() * lines.length)]; p.copy(sky3(...a)).lerp(q.copy(sky3(...b)), R()).setLength(1.9); s = .75; }
      else if (c < .78) { const k = st[Math.floor(R() * st.length)]; p.copy(sky3(...k)); const w = .028; p.x += j(w); p.y += j(w); p.z += j(w); s = 1.3; }
      else if (c < .9) { const k = Math.floor(R() * 420), z = rng(k * 7 + 3), a = z() * 360, d = Math.asin(z() * 2 - 1) / RD, w = .012 + z() * .02; p.copy(sky3(a, d)); p.x += j(w); p.y += j(w); p.z += j(w); s = .4 + z() * .8; }
      else { const a = R() * TAU, w = j(.32); p.set(Math.cos(a), w, Math.sin(a)).normalize().multiplyScalar(1.9).applyAxisAngle(V3(1, 0, .3).normalize(), 1.05); s = .16 + R() * .25; }
      o.set([p.x, p.y, p.z, s], i * 4); } return o; };
  root.rotation.z = .22; return { group: root, points, ghost: true, still: true, spin: .05, scale: 1.08 };
}

// ------------------------------------------------------------------ words made of beads, cut out of a thick plate
export function text(words) {
  const lines = words.split('|'), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), F = 200; const font = `600 ${F}px Tektur, sans-serif`; g.font = font;
  const w = Math.max(...lines.map((l) => g.measureText(l).width)), lh = F * .9; c.width = Math.ceil(w) + 20; c.height = Math.ceil(lh * lines.length + F * .3); g.font = font; g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; lines.forEach((l, i) => g.fillText(l, 10, F * .86 + i * lh));
  const d = g.getImageData(0, 0, c.width, c.height).data, on = (x, y) => (d[(y * c.width + x) * 4 + 3] > 128 ? 1 : 0), fill = [], edge = []; let y0 = 1e9, y1 = 0;
  for (let y = 2; y < c.height - 2; y++) for (let x = 2; x < c.width - 2; x++) if (on(x, y)) { fill.push(x, y); if (!(on(x - 1, y) && on(x + 1, y) && on(x, y - 1) && on(x, y + 1))) { let nx = 0, ny = 0; for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) if (!on(x + a, y + b)) { nx += a; ny -= b; } edge.push(x, y, nx, ny); } y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const cx = 10 + w / 2, cy = (y0 + y1) / 2, R = rng(8), D = .05, area = fill.length / 2 / (w * w) + edge.length / 4 / w * D;
  return { group: new THREE.Group(), fit: 1, area: area * 1.0, ax: [1, 0, 0], stride: 8, extra: (n) => { const o = new Float32Array(n * 8), ne = Math.floor(n * .3); for (let i = 0; i < n; i++) { if (i < ne) { const k = Math.floor(R() * edge.length / 4) * 4, z = -R() * D, l = Math.hypot(edge[k + 2], edge[k + 3]) || 1; o.set([(edge[k] + R() - .5 - cx) / w, -(edge[k + 1] + R() - .5 - cy) / w, z + D / 2, .82, edge[k + 2] / l, edge[k + 3] / l, z > -.004 ? 1 : .05, 40], i * 8); } else { const k = Math.floor(((i * .8191725134) % 1) * fill.length / 2) * 2; o.set([(fill[k] + R() - .5 - cx) / w, -(fill[k + 1] + R() - .5 - cy) / w, D / 2 + (R() - .5) * .003, .8 + .2 * R(), (R() - .5) * .3, (R() - .5) * .3, 1, 40], i * 8); } } return o; } };
}

export const tools = (u) => ({ M: palette(u), mesh, box, lathe, cyl });
export const MODELS = { sorter, hand, sky, boulder: (u) => boulder(u, 0), arm, weave, chamber, pcm, quad, camera, turbine, satellite, orbit, hub, fall, debris, nozzle, mic, truss, stone3: (u) => boulder(u, 3) };
