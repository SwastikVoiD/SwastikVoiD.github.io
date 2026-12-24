// Turns a model into grains. Every grain knows which part it belongs to, so when the part moves the grain goes with it.
// a grain: position on its part + part number; and direction, brightness, and what kind of light it gives (glossy, plain, glowing).
import * as THREE from 'three';
import { rng } from './noise.js';
export const ROWS = 192;
const V = () => new THREE.Vector3(), G1 = .8191725134, G2 = .6710436067, G3 = .5497004779;
export function* bake(model, N, seed) {
  const pos = new Float32Array(N * 4), nor = new Uint8Array(N * 4), nodes = [model.track || model.group], R = rng(seed), g = model.group; g.updateMatrixWorld(true);
  const inv = nodes[0].matrixWorld.clone().invert(), toRoot = [new THREE.Matrix4()], a = V(), b = V(), c = V(), n = V(), M = new THREE.Matrix4(), I = new THREE.Matrix4();
  const put = (i, x, y, z, node, nx, ny, nz, tone, w) => { pos[i * 4] = x; pos[i * 4 + 1] = y; pos[i * 4 + 2] = z; pos[i * 4 + 3] = node; const s = Math.abs(nx) + Math.abs(ny) + Math.abs(nz) || 1; let ox = nx / s, oy = ny / s; if (nz < 0) { const t = (1 - Math.abs(oy)) * (ox < 0 ? -1 : 1); oy = (1 - Math.abs(ox)) * (oy < 0 ? -1 : 1); ox = t; } nor[i * 4] = Math.round((ox * .5 + .5) * 255); nor[i * 4 + 1] = Math.round((oy * .5 + .5) * 255); nor[i * 4 + 2] = Math.min(255, Math.max(0, tone * 128)); nor[i * 4 + 3] = w; };
  let at = 0; const st = model.stream, nSt = st ? Math.floor(N * st.share) : 0;
  for (let i = 0; i < nSt; i++) { const k = i % st.p.length, q = Math.sqrt(st.inner * st.inner + R() * (1 - st.inner * st.inner)); put(at++, R(), R() * Math.PI * 2, q, 200 + k, 0, 0, 1, .45 + R() * .7, 150); }
  if (model.extra || model.points) { const f = model.extra || model.points, m = model.extra ? Math.floor((N - nSt) * (model.share ?? 1)) : N - nSt, p = f(m), s = model.stride || 4; yield; for (let i = 0; i < m; i++) { const k = i * s; s === 8 ? put(at++, p[k], p[k + 1], p[k + 2], 0, p[k + 4], p[k + 5], p[k + 6], p[k + 3], p[k + 7]) : put(at++, p[k], p[k + 1], p[k + 2], 0, 0, 0, 1, p[k + 3], model.glow && p[k + 3] > model.glow ? 200 + Math.round(55 * Math.min(1, p[k + 3] - .3)) : 120); } yield; }
  const left = N - at, F = [], L = []; let fT = 0, lT = 0;
  if (left > 0) {
    const list = []; (model.only || g).traverse((o) => { if (o.isMesh && !o.userData.skip) list.push(o); });
    for (const o of list) {
      const P = o.geometry.attributes.position, idx = o.geometry.index, tris = idx ? idx.count / 3 : P.count / 3, cdf = new Float32Array(tris), base = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), sc = Math.cbrt(Math.abs(base.determinant())), ix = (t, k) => (idx ? idx.getX(t * 3 + k) : t * 3 + k); let sum = 0, k2 = 1;
      const id = nodes.length < ROWS ? nodes.push(o) - 1 : ROWS - 1; toRoot[id] = base; const cnt = o.isInstancedMesh ? o.count : 1; if (o.isInstancedMesh) { o.getMatrixAt(0, I); k2 = Math.cbrt(Math.abs(I.determinant())); } const mt = o.material.userData;
      for (let t = 0; t < tris; t++) { a.fromBufferAttribute(P, ix(t, 0)); b.fromBufferAttribute(P, ix(t, 1)); c.fromBufferAttribute(P, ix(t, 2)); sum += b.sub(a).cross(c.sub(a)).length() * .5; cdf[t] = sum; }
      const area = sum * sc * sc * k2 * k2 * cnt, w = Math.pow(area, .86) * (.3 + mt.tone); F.push({ o, P, ix, cdf, sum, id, cnt, mt, lo: fT, w, area }); fT += w;
      if (!mt.noEdge && tris < 26000) { const E = new THREE.EdgesGeometry(o.geometry, 24).attributes.position, m = E.count / 2; if (m) { const cd = new Float32Array(m); let s = 0; for (let t = 0; t < m; t++) { a.fromBufferAttribute(E, t * 2); b.fromBufferAttribute(E, t * 2 + 1); s += a.distanceTo(b); cd[t] = s; } const w2 = Math.pow(s * sc * k2 * cnt, .8) * (.55 + mt.tone * .6); L.push({ o, E, cdf: cd, sum: s, id, cnt, mt, lo: lT, w: w2 }); lT += w2; } }
      yield;
    }
    const nL = lT ? Math.floor(left * (model.edges ?? .16)) : 0, find = (A, v) => { let lo = 0, hi = A.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (A[m].lo + A[m].w < v) lo = m + 1; else hi = m; } return A[lo]; }, seg = (cd, v) => { let lo = 0, hi = cd.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cd[m] < v) lo = m + 1; else hi = m; } return lo; };
    const from = at;
    for (let i = 0; i < nL; i++) {
      const v = ((i * G1 + .5) % 1) * lT, S = find(L, v), y = Math.min(.999999, (v - S.lo) / S.w) * S.cnt, inst = Math.floor(y), t = seg(S.cdf, (y - inst) * S.sum); a.fromBufferAttribute(S.E, t * 2); b.fromBufferAttribute(S.E, t * 2 + 1); a.lerp(b, R()); if (S.o.isInstancedMesh) { S.o.getMatrixAt(inst, I); a.applyMatrix4(I); }
      put(at++, a.x, a.y, a.z, S.id, 0, 0, 1, .42 + S.mt.tone * .75, 160); if (i % 6000 === 0) yield;
    }
    for (let i = 0; at < N; i++) {
      const v = ((i * G1 + .5) % 1) * fT, S = find(F, v), y = Math.min(.999999, (v - S.lo) / S.w) * S.cnt, inst = Math.floor(y), t = seg(S.cdf, (y - inst) * S.sum); a.fromBufferAttribute(S.P, S.ix(t, 0)); b.fromBufferAttribute(S.P, S.ix(t, 1)); c.fromBufferAttribute(S.P, S.ix(t, 2));
      let p = (i * G2 + R() * .1) % 1, q = (i * G3 + R() * .1) % 1; if (p + q > 1) { p = 1 - p; q = 1 - q; } b.sub(a); c.sub(a); n.crossVectors(b, c).normalize(); a.addScaledVector(b, p).addScaledVector(c, q); if (S.o.isInstancedMesh) { S.o.getMatrixAt(inst, I); a.applyMatrix4(I); n.transformDirection(I); }
      let tone = S.mt.tone, glow = 0; if (S.mt.paint) { const r = S.mt.paint(a); tone *= r[0]; glow = r[1]; }
      put(at++, a.x, a.y, a.z, S.id, n.x, n.y, n.z, glow ? .5 + tone * .5 : tone, glow ? 200 + Math.round(glow * 55) : Math.round(Math.min(.99, S.mt.gloss) * 99)); if (i % 5000 === 0) yield;
    }
    // where matter is: used to darken corners and to cast soft shadows, once, into the grains themselves
    const K = 48, box = new THREE.Box3(), q = V(), occ = new Float32Array(K * K * K), rp = new Float32Array((N - from) * 3);
    for (let i = from; i < N; i++) { q.set(pos[i * 4], pos[i * 4 + 1], pos[i * 4 + 2]).applyMatrix4(toRoot[pos[i * 4 + 3]]); rp.set([q.x, q.y, q.z], (i - from) * 3); box.expandByPoint(q); if (i % 9000 === 0) yield; }
    box.expandByScalar(.06); const sz = box.getSize(V()), mn = box.min, cell = (x, y, z) => { const X = (x - mn.x) / sz.x * K | 0, Y = (y - mn.y) / sz.y * K | 0, Z = (z - mn.z) / sz.z * K | 0; return X < 0 || Y < 0 || Z < 0 || X >= K || Y >= K || Z >= K ? -1 : X + K * (Y + K * Z); };
    for (let i = 0; i < rp.length; i += 3) occ[cell(rp[i], rp[i + 1], rp[i + 2])]++; const th = (N - from) / 26000, has = (x, y, z) => { const k = cell(x, y, z); return k < 0 ? 0 : Math.min(1, occ[k] / th); }; yield;
    const l = V().set(-.52, .74, .42).normalize(), step = Math.max(sz.x, sz.y, sz.z) / K, d2 = new THREE.Matrix3();
    for (let i = from + nL; i < N; i++) {
      const w = nor[i * 4 + 3]; if (w >= 200) continue; const id = pos[i * 4 + 3], k = (i - from) * 3; let ox = nor[i * 4] / 127.5 - 1, oy = nor[i * 4 + 1] / 127.5 - 1, oz = 1 - Math.abs(ox) - Math.abs(oy); if (oz < 0) { const t = (1 - Math.abs(oy)) * (ox < 0 ? -1 : 1); oy = (1 - Math.abs(ox)) * (oy < 0 ? -1 : 1); ox = t; } q.set(ox, oy, oz).transformDirection(toRoot[id]);
      let o = 0, s = 0; for (const [m, f] of [[2.2, .5], [4, .35], [7, .25]]) o += has(rp[k] + q.x * step * m, rp[k + 1] + q.y * step * m, rp[k + 2] + q.z * step * m) * f; for (let e = 0; e < 9; e++) { const m = 2.4 + e * 1.5; s = Math.max(s, has(rp[k] + q.x * step * 1.5 + l.x * step * m, rp[k + 1] + q.y * step * 1.5 + l.y * step * m, rp[k + 2] + q.z * step * 1.5 + l.z * step * m) * (1 - e * .06)); }
      nor[i * 4 + 2] *= (1 - .72 * o) * (1 - .5 * s); if (i % 4000 === 0) yield;
    }
  }
  // extent along the direction it is built in
  const ax = model.ax === 'r' ? null : model.ax || [0, 1, 0], q = V(); let lo = 1e9, hi = -1e9; for (let i = nSt; i < N; i += 3) { q.set(pos[i * 4], pos[i * 4 + 1], pos[i * 4 + 2]).applyMatrix4(toRoot[pos[i * 4 + 3]] || toRoot[0]); const v = ax ? q.x * ax[0] + q.y * ax[1] + q.z * ax[2] : q.length(); if (v < lo) lo = v; if (v > hi) hi = v; }
  let area = 0; F.forEach((f) => { area += f.area; }); return { pos, nor, nodes, lo, hi, area: (model.area || area || 9) / Math.max(.2, 1 - (st ? st.share : 0) - (model.only || !left ? 0 : left / N * (lT ? (model.edges ?? .16) : 0))) };
}
