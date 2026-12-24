// The place the objects pass through: a hillside at dawn, haze, cloud tops, orbit, a star-forming cloud, and the way back down.
import * as THREE from 'three';
import { GLSL_NOISE, rng } from './noise.js';

const C = (h) => new THREE.Color(h);
// Every scene has one entry. Neighbouring entries are blended while you scroll.
// g = terrain height (0 is touching the object's feet), sea = cloud deck height, earth = [height of the limb, on/off]
const E = (o) => ({ stars: 0, neb: 0, g: 0, gOn: 1, sea: -40, seaOn: 0, tuft: 0, earthY: -100, earthOn: 0, env: .5, key: 2.6, rim: 1.6, sunI: 1, add: 0, az: 0, el: .05, dist: 7.2, mode: 0, bloom: .3, ...o });
export const ENV = {
  boulder: E({ top: 0x27405a, hor: 0xe9a57e, gnd: 0x2b2730, sun: [.62, .1, -.78], sunC: 0xffb27a, keyC: 0xffc79a, fill: 0x5f7fa6, pd: 0x4d3a38, pl: 0xffd9b4, glow: 0xffa35c, env: .34, key: 3.4, rim: 3.2, dist: 7.6, el: .02, g: -1.35 }),
  arm: E({ top: 0x2f6388, hor: 0xe3b892, gnd: 0x3a3236, sun: [.7, .22, -.6], sunC: 0xffc490, keyC: 0xffd9b5, fill: 0x7d9cc0, pd: 0x6a4a3c, pl: 0xffe2c2, glow: 0xff9a4c, env: .55, key: 3.2, az: .55, el: .2, dist: 6.6, g: -1.24, mode: 0 }),
  weave: E({ top: 0x2d6a80, hor: 0xb9c7b4, gnd: 0x39403a, sun: [.5, .4, -.6], sunC: 0xf4e6c0, keyC: 0xffecd2, fill: 0x86a6c4, pd: 0x7a3a28, pl: 0xffe9c4, glow: 0xffb066, env: .32, key: 2.6, az: .5, el: .42, dist: 6.6, g: -2.6, mode: 1 }),
  chamber: E({ top: 0x17293e, hor: 0x9a6a5c, gnd: 0x1c1a20, sun: [-.75, .06, -.6], sunC: 0xff8a52, keyC: 0xffd2b0, fill: 0x46648c, pd: 0x4a2a22, pl: 0xffcfa0, glow: 0xff7a34, env: .5, key: 2.6, rim: 2.6, az: -.28, el: .1, dist: 6.6, g: -1.95, mode: 2, bloom: .5 }),
  pcm: E({ top: 0x0c1a33, hor: 0x33507a, gnd: 0x0d1420, sun: [-.5, .16, -.8], sunC: 0x8fb0e6, sunI: .55, keyC: 0xe8eeff, fill: 0x5a78a8, pd: 0x5a2c14, pl: 0xffc98a, glow: 0xff7b22, env: .5, key: 2.2, az: .2, el: .3, dist: 6.4, g: -3.4, mode: 1, bloom: .5 }),
  quad: E({ top: 0x174d80, hor: 0x86adc4, gnd: 0x4b5a58, sun: [.45, .6, -.5], sunC: 0xfff2d8, keyC: 0xfff4e2, fill: 0x9fc2e0, pd: 0x1f3a52, pl: 0xffffff, glow: 0xffffff, env: .5, key: 2.6, az: .35, el: .28, dist: 6.4, g: -11, tuft: .35, mode: 3, bloom: .2 }),
  camera: E({ top: 0x14305c, hor: 0x7f9ec4, gnd: 0x56708e, sun: [-.55, .18, -.8], sunC: 0xffd7b0, keyC: 0xfff0dc, fill: 0x88a8d8, pd: 0x20304c, pl: 0xe8f1ff, glow: 0x9fd0ff, env: .6, key: 2.8, az: .1, el: .1, dist: 6.8, g: -26, tuft: 1, sea: -14, seaOn: .6, stars: .15, mode: 1, bloom: .25 }),
  turbine: E({ top: 0x06173a, hor: 0x5488bd, gnd: 0x7fa0c0, sun: [.6, .28, -.7], sunC: 0xffe9cc, keyC: 0xfff3e4, fill: 0x8fb8f0, pd: 0x1c2c4a, pl: 0xffffff, glow: 0xffa56a, env: .34, key: 2.1, rim: 1.2, az: -.1, el: .12, dist: 6.8, gOn: 0, g: -40, sea: -3.2, seaOn: 1, stars: .25, mode: 0, bloom: .35 }),
  satellite: E({ top: 0x02050d, hor: 0x040a18, gnd: 0x02050d, sun: [-.8, .3, -.45], sunC: 0xffffff, keyC: 0xffffff, fill: 0x3a6ec0, pd: 0x23406e, pl: 0xeaf2ff, glow: 0x9cc8ff, env: .38, key: 4, rim: 2.4, az: 0, el: .06, dist: 6.6, gOn: 0, earthOn: 1, earthY: -1.9, stars: 1, add: .8, mode: 2 }),
  orbit: E({ top: 0x03040c, hor: 0x0a0d24, gnd: 0x03040c, sun: [.7, .35, -.5], sunC: 0xffffff, keyC: 0xf2f4ff, fill: 0x5468d8, pd: 0x2a3a86, pl: 0xf0f2ff, glow: 0xa9b8ff, env: .5, key: 3, az: 0, el: .12, dist: 6.8, gOn: 0, earthOn: 1, earthY: -9, stars: 1, neb: .12, add: .8, mode: 1 }),
  hub: E({ top: 0x04050e, hor: 0x0b0a1c, gnd: 0x05040d, sun: [0, .1, -1], sunC: 0x000000, sunI: 0, keyC: 0xffffff, fill: 0x5468d8, pd: 0x1b6f86, pl: 0xffb9a0, glow: 0xfff0dc, key: 1, az: .25, el: .34, dist: 7.0, gOn: 0, stars: 1, neb: 1, add: 1, mode: 1, bloom: .6 }),
  fall: E({ top: 0x05060f, hor: 0x24101a, gnd: 0x5a1f16, sun: [0, -.4, -1], sunC: 0xff6a3a, sunI: .6, keyC: 0xffffff, fill: 0xff7040, pd: 0x7a2413, pl: 0xffc79a, glow: 0xff7a3a, key: 1, az: 0, el: -.12, dist: 7.4, gOn: 0, stars: .9, neb: .25, add: 1, mode: 4, bloom: .55 }),
  debris: E({ top: 0x03040b, hor: 0x0a0c18, gnd: 0x03040b, sun: [-.9, .25, -.3], sunC: 0xffffff, keyC: 0xffffff, fill: 0x3a5ca8, pd: 0x8a2f1c, pl: 0xffd0a8, glow: 0xff8a50, env: .3, key: 4.2, az: .2, el: .22, dist: 6.4, gOn: 0, stars: 1, neb: .1, add: .9, mode: 4, bloom: .35 }),
  nozzle: E({ top: 0x0a1226, hor: 0xb4502c, gnd: 0xe08a4a, sun: [.3, -.12, -.9], sunC: 0xffa25a, keyC: 0xffd0a8, fill: 0xff7a3c, pd: 0xa8320f, pl: 0xffd9a0, glow: 0xffb060, env: .4, key: 2.4, rim: 3, az: 0, el: -.1, dist: 7, gOn: 0, sea: -9, seaOn: .8, stars: .5, add: .7, mode: 4, bloom: .6 }),
  mic: E({ top: 0x0c1019, hor: 0x2f2a33, gnd: 0x121116, sun: [.2, .8, -.4], sunC: 0xffe6c4, sunI: .3, keyC: 0xffe9cc, fill: 0x42506e, pd: 0x3c3230, pl: 0xffe6c4, glow: 0xffcf9a, env: .4, key: 4.4, rim: 2, az: .1, el: .04, dist: 6.6, g: -4, mode: 4, bloom: .35 }),
  stone3: E({ top: 0x1a2c44, hor: 0xd98f5c, gnd: 0x241f26, sun: [-.6, .07, -.8], sunC: 0xffa25c, keyC: 0xffc08a, fill: 0x56769e, pd: 0x4d3a38, pl: 0xffd9b4, glow: 0xffa35c, env: .32, key: 3.2, rim: 3, dist: 7.6, el: .02, g: -1.35, mode: 4, bloom: .45 }),
  truss: E({ top: 0x02050d, hor: 0x0a1020, gnd: 0x02050d, sun: [.8, .3, -.45], sunC: 0xffffff, keyC: 0xffffff, fill: 0x3a6ec0, pd: 0x23406e, pl: 0xeaf2ff, glow: 0xffc27a, env: .5, key: 4, rim: 2.4, el: .06, dist: 6.6, gOn: 0, earthOn: 1, earthY: -2.4, stars: 1, add: .8, mode: 1 }),
};
const COLS = ['top', 'hor', 'gnd', 'sunC', 'keyC', 'fill', 'pd', 'pl', 'glow'];
Object.values(ENV).forEach((e) => { COLS.forEach((k) => { e[k] = C(e[k]); }); e.sun = new THREE.Vector3(...e.sun).normalize(); });
const NUMS = ['stars', 'neb', 'g', 'gOn', 'sea', 'seaOn', 'tuft', 'earthY', 'earthOn', 'env', 'key', 'rim', 'sunI', 'add', 'az', 'el', 'dist', 'bloom'];
export function blend(out, a, b, t) {
  COLS.forEach((k) => { (out[k] ||= new THREE.Color()).copy(a[k]).lerp(b[k], t); });
  (out.sun ||= new THREE.Vector3()).copy(a.sun).lerp(b.sun, t).normalize();
  NUMS.forEach((k) => { out[k] = a[k] + (b[k] - a[k]) * t; });
  return out;
}

export function makeWorld(scene, tier) {
  const U = { uTop: { value: C(0) }, uHor: { value: C(0) }, uGnd: { value: C(0) }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: C(0) }, uSunI: { value: 1 }, uNeb: { value: 0 }, uTime: { value: 0 }, uTravel: { value: 0 }, uKey: { value: C(0xffffff) } };
  const SKY = /* glsl */`uniform vec3 uTop,uHor,uGnd,uSun,uSunC; uniform float uSunI;
    vec3 sky(vec3 d){ float h=d.y; vec3 c=mix(uHor,uTop,pow(smoothstep(-.005,.27,h),.85)); c=mix(c,uGnd,smoothstep(0.,-.3,h));
      float s=max(dot(d,uSun),0.); c+=uSunC*uSunI*(pow(s,6.)*.16+pow(s,40.)*.26+pow(s,900.)*2.2); return c; }`;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: U,
    vertexShader: 'varying vec3 d; void main(){d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d; uniform float uNeb,uTime; ${GLSL_NOISE} ${SKY}
      void main(){ vec3 n=normalize(d); vec3 c=sky(n);
        if(uNeb>.01){ vec3 q=n*2.3+vec3(0.,uTime*.006,0.); float w=fbm(q+3.); float a=fbm(q*1.6+w*1.7); float b=fbm(q*1.1-w*1.3+7.);
          c+=uNeb*(vec3(.75,.2,.16)*pow(smoothstep(.36,.78,a),2.)*.55+vec3(.05,.34,.42)*pow(smoothstep(.34,.76,b),2.)*.6)*smoothstep(.2,.55,w); }
        gl_FragColor=vec4(c,1.); }` }));
  dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);

  // stars
  const R = rng(3), n = 2600, sp = new Float32Array(n * 3), ss = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const z = R() * 2 - 1, a = R() * 6.283, q = Math.sqrt(1 - z * z); sp.set([q * Math.cos(a) * 200, z * 200, q * Math.sin(a) * 200], i * 3); ss.set([Math.pow(R(), 7), R()], i * 2); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('aS', new THREE.BufferAttribute(ss, 2));
  const uStars = { value: 0 }, uPR = { value: 1 };
  const stars = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uStars, uPR, uTime: U.uTime },
    vertexShader: 'attribute vec2 aS; varying vec3 vC; uniform float uStars,uPR,uTime; void main(){ float tw=.8+.2*sin(uTime*(1.+aS.y*3.)+aS.y*40.); vC=mix(vec3(1.,.82,.66),vec3(.72,.84,1.),aS.y)*(.25+aS.x*1.5)*uStars*tw; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=(1.1+aS.x*2.6)*uPR; }',
    fragmentShader: 'varying vec3 vC; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(vC*smoothstep(.5,.1,r),1.); }' }));
  stars.frustumCulled = false; stars.renderOrder = -9; scene.add(stars);

  // hillside: the ground slides under you along its own slope, so the climb never ends
  const seg = tier.terrain, tg = new THREE.PlaneGeometry(1, 1, seg, seg); tg.rotateX(-Math.PI / 2);
  { const p = tg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) * 2, z = p.getZ(i) * 2; p.setXYZ(i, Math.sign(x) * Math.pow(Math.abs(x), 2.1) * 170, 0, 9 - Math.pow((1 - z) / 2, 2.4) * 200); } }
  const uG = { value: 0 }, uGO = { value: 1 };
  const terrain = new THREE.Mesh(tg, new THREE.ShaderMaterial({ transparent: true, uniforms: { ...U, uG, uGO },
    vertexShader: `uniform float uTravel,uG; varying vec3 vW; varying vec3 vN; varying float vH; ${GLSL_NOISE}
      const float SL=.2;
      float hgt(vec2 p){ vec2 q=p+vec2(uTravel,0.); float far=smoothstep(14.,120.,-p.y+abs(p.x)*.4);
        float near=smoothstep(1.2,9.,length(p-vec2(0.,1.5)));
        float r=1.-abs(vn(vec3(q*.022,2.))*2.-1.); float r2=1.-abs(vn(vec3(q*.06,5.))*2.-1.);
        return p.x*SL*(1.-far*.7) + (fbm(vec3(q*.42,1.))-.47)*(.35+near*1.5) + far*(r*r*24.+r2*r*9.-7.); }
      void main(){ vec3 p=position; float e=.06+length(p.xz)*.006; float h=hgt(p.xz); vN=normalize(vec3(h-hgt(p.xz+vec2(e,0.)),e,h-hgt(p.xz+vec2(0.,e)))); p.y=h+uG; vH=h; vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec3 vW; varying vec3 vN; varying float vH; uniform float uTravel,uGO; uniform vec3 uKey; ${GLSL_NOISE} ${SKY}
      void main(){ vec3 v=vW-cameraPosition; float d=length(v); v/=d; vec2 q=vW.xz+vec2(uTravel,0.);
        float g=vn(vec3(q*16.,1.))*.6+vn(vec3(q*52.,3.))*.4; float m=fbm3(vec3(q*.9,4.)); float det=exp(-d*.07);
        vec3 nn=normalize(vN+det*vec3(vn(vec3(q*9.,1.))-.5,0.,vn(vec3(q*9.,8.))-.5)*.9);
        vec3 al=mix(vec3(.13,.1,.095),vec3(.33,.25,.19),m)*(.7+.6*g*det);
        al=mix(al,vec3(.16,.17,.1),smoothstep(.5,.62,vn(vec3(q*2.4,9.)))*.6*det);
        float li=max(dot(nn,normalize(uSun+vec3(0.,.12,0.))),0.); vec3 c=al*(uSunC*uSunI*li*3.2+uTop*1.1*(nn.y*.5+.5)+uHor*.35);
        float ao=smoothstep(.2,2.1,length((vW.xz-vec2(.0,.0))*vec2(1.,1.2))+max(0.,-uTravel*0.)); c*=mix(1.,.45+.55*ao,step(.9,uGO)*smoothstep(-3.,-1.4,vW.y-vH));
        vec3 fd=normalize(vec3(v.x,max(v.y,.015),v.z)); float f=1.-exp(-pow(d*.021,1.35)); c=mix(c,sky(fd),clamp(f,0.,1.));
        gl_FragColor=vec4(c,uGO); }` }));
  terrain.frustumCulled = false; terrain.renderOrder = -7; scene.add(terrain);

  // cloud deck
  const uSea = { value: -10 }, uSO = { value: 0 };
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(600, 400, 1, 1).rotateX(-Math.PI / 2).translate(0, 0, -190), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uSea, uSO },
    vertexShader: 'uniform float uSea; varying vec3 vW; void main(){ vec3 p=position; p.y=uSea; vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader: `varying vec3 vW; uniform float uSO,uTime,uTravel; ${GLSL_NOISE} ${SKY}
      void main(){ vec3 v=vW-cameraPosition; float d=length(v); v/=d; vec2 q=vW.xz*.09+vec2(uTravel*.12+uTime*.02,0.);
        float a=fbm(vec3(q,uTime*.015)); float b=fbm(vec3(q+uSun.xz*.35,uTime*.015)); float den=smoothstep(.3,.62,a);
        float li=clamp((a-b)*3.2+.55,0.,1.); vec3 c=mix(uTop*.8+uHor*.45,uHor*.75+uSunC*.6,li); c+=uSunC*.25*pow(max(dot(v,uSun),0.),8.);
        float f=1.-exp(-d*.016); c=mix(c,sky(normalize(vec3(v.x,.02,v.z))),f); gl_FragColor=vec4(c,uSO*max(den*.95,f)*smoothstep(1.,8.,d)); }` }));
  deck.frustumCulled = false; deck.renderOrder = -6; scene.add(deck);

  // loose cloud tufts that slip past the camera
  const tn = tier.tufts, tgx = new THREE.InstancedBufferGeometry(); const pl = new THREE.PlaneGeometry(1, 1); tgx.index = pl.index; tgx.attributes.position = pl.attributes.position; tgx.attributes.uv = pl.attributes.uv;
  const to = new Float32Array(tn * 4); for (let i = 0; i < tn; i++) to.set([(R() - .5) * 34, R(), -4 - R() * 26, 5 + R() * 9], i * 4); tgx.setAttribute('aO', new THREE.InstancedBufferAttribute(to, 4)); tgx.instanceCount = tn;
  const uT = { value: 0 }, uLift = { value: 0 };
  const tufts = new THREE.Mesh(tgx, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uT, uLift },
    vertexShader: 'attribute vec4 aO; uniform float uLift,uTime; varying vec2 vU; varying float vS; varying float vA; void main(){ vU=uv-.5; vS=aO.y*40.; float y=fract(aO.y-uLift); vA=smoothstep(0.,.2,y)*smoothstep(1.,.8,y); vec4 m=viewMatrix*vec4(aO.x+sin(uTime*.05+vS)*1.,(y-.5)*22.,aO.z,1.); m.xy+=position.xy*vec2(1.7,1.)*aO.w; vA*=smoothstep(2.,7.,-m.z); gl_Position=projectionMatrix*m; }',
    fragmentShader: `varying vec2 vU; varying float vS; varying float vA; uniform float uT,uTime; ${GLSL_NOISE} uniform vec3 uHor,uSunC,uTop;
      void main(){ float r=length(vU)*2.; float n=fbm(vec3(vU*4.5+vS,uTime*.03)); float a=smoothstep(1.,.15,r+(n-.5)*1.5); float l=smoothstep(-.4,.5,vU.y+(n-.5)*.9);
        gl_FragColor=vec4(mix(uTop*.6+uHor*.6,uHor*.7+uSunC*.5,l),a*uT*vA*.62); }` }));
  tufts.frustumCulled = false; tufts.renderOrder = -5; scene.add(tufts);

  // the planet, seen from above
  const earth = new THREE.Group(), ER = 60; const uEO = { value: 0 };
  const eu = { ...U, uEO };
  const ball = new THREE.Mesh(new THREE.SphereGeometry(ER, 160, 100), new THREE.ShaderMaterial({ transparent: true, uniforms: eu, vertexShader: 'varying vec3 vN; varying vec3 vW; void main(){vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vN; varying vec3 vW; uniform float uEO,uTime; uniform vec3 uSun; ${GLSL_NOISE}
      void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vW); float a=uTime*.004; vec3 q=vec3(n.x*cos(a)-n.y*sin(a)*0.+n.z*sin(a),n.y,-n.x*sin(a)+n.z*cos(a))*11.;
        float w=fbm(q*.55); float land=smoothstep(.49,.54,fbm(q*.5+9.)+.06*(w-.5)); float cl=smoothstep(.46,.74,fbm(q*vec3(1.,1.6,1.)*1.1+w*2.2));
        vec3 c=mix(vec3(.012,.05,.13),mix(vec3(.12,.13,.06),vec3(.26,.19,.11),fbm3(q*2.)),land); float l=dot(n,normalize(uSun+vec3(0.,.55,.35))); float day=smoothstep(-.12,.45,l);
        vec3 h=normalize(normalize(uSun+vec3(0.,.3,0.))+v); c+=(1.-land)*(1.-cl)*pow(max(dot(n,h),0.),60.)*.7; c=mix(c,vec3(.86,.9,.95),cl*.88)*(day*1.25+.012);
        float fr=pow(1.-max(dot(n,v),0.),3.2); c+=vec3(.16,.42,1.)*fr*(day*1.5+.06); gl_FragColor=vec4(c,uEO); }` }));
  const air = new THREE.Mesh(new THREE.SphereGeometry(ER * 1.022, 160, 100), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: eu, vertexShader: 'varying vec3 vN; varying vec3 vW; void main(){vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: 'varying vec3 vN; varying vec3 vW; uniform float uEO; uniform vec3 uSun; void main(){ vec3 v=normalize(cameraPosition-vW); float f=clamp(-dot(normalize(vN),v),0.,1.); float r=pow(f*3.4,3.); float d=smoothstep(-.25,.5,dot(normalize(vN),normalize(uSun+vec3(0.,.55,.35)))); gl_FragColor=vec4(vec3(.22,.5,1.)*min(r,1.6)*(d+.05)*.85*uEO,1.); }' }));
  earth.add(ball, air); ball.renderOrder = -8; air.renderOrder = -8; scene.add(earth);

  return { U, uPR, update(e, cam, time, travel, lift) {
    U.uTop.value.copy(e.top); U.uHor.value.copy(e.hor); U.uGnd.value.copy(e.gnd); U.uSun.value.copy(e.sun); U.uSunC.value.copy(e.sunC); U.uSunI.value = e.sunI; U.uNeb.value = e.neb; U.uTime.value = time; U.uTravel.value = travel; U.uKey.value.copy(e.keyC);
    dome.position.copy(cam.position); stars.position.copy(cam.position); uStars.value = e.stars; stars.visible = e.stars > .01;
    uG.value = e.g; uGO.value = e.gOn; terrain.visible = e.gOn > .01 && e.g > -60;
    uSea.value = e.sea; uSO.value = e.seaOn; deck.visible = e.seaOn > .01;
    uT.value = e.tuft; uLift.value = lift; tufts.visible = e.tuft > .01;
    uEO.value = e.earthOn; earth.visible = e.earthOn > .01; earth.position.set(0, e.earthY - ER, -26);
  } };
}
