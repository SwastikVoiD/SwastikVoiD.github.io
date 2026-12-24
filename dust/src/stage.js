// The room: cold mist, a machinist's rotary table with a lit seam, a row of lamps, and words too far away to read.
import * as THREE from 'three';
import { GLSL_NOISE, rng } from './noise.js';
export const MIST = /* glsl */`
vec3 mist(vec3 d, float t){ float h=d.y; vec3 c=mix(vec3(.215,.238,.285),vec3(.07,.08,.102),smoothstep(-.02,.42,h)); c=mix(c,vec3(.085,.096,.12),smoothstep(0.,-.35,h));
  float side=smoothstep(-.9,.9,d.x); c*=.72+.62*side; c+=vec3(.05,.056,.068)*exp(-abs(h-.01)*13.); return c; }`;
export function makeStage(scene, tier) {
  const U = { uTime: { value: 0 }, uFloor: { value: 1 }, uTurn: { value: 0 }, uRing: { value: 0 }, uAmp: { value: 0 }, uY: { value: -1.85 }, uShade: { value: 1 }, uSX: { value: 1.2 }, uP: { value: new THREE.Vector3(0, 0, 99) }, uSeam: { value: 1 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(120, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: U, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform float uTime; ${GLSL_NOISE} ${MIST} void main(){ vec3 n=normalize(d); vec3 c=mist(n,uTime); float f=fbm(n*vec3(2.2,6.,2.2)+vec3(uTime*.012,0.,uTime*.008)); c*=.74+.58*f; float s=fbm3(n*vec3(1.4,22.,1.4)+vec3(uTime*.03,2.,0.)); c+=vec3(.05,.056,.066)*smoothstep(.5,.85,s)*smoothstep(-.05,.1,n.y)*.8; gl_FragColor=vec4(c,1.); }` })); dome.renderOrder = -30; dome.frustumCulled = false; scene.add(dome);
  // table: steps, grooves, a lit seam, degree marks and T-slots
const prof = [[0, 0], [1.9, 0], [1.92, -.02], [1.96, -.02], [1.98, 0], [2.86, 0], [2.9, -.03], [2.9, -.34], [2.96, -.34], [4.86, -.34], [4.92, -.37], [4.92, -.7], [5.0, -.7], [7.9, -.7], [7.98, -.74], [7.98, -1.16], [8.1, -1.16], [16, -1.16]];
  const tg = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 220).toNonIndexed(); tg.computeVertexNormals();
  const table = new THREE.Mesh(tg, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: U, vertexShader: 'varying vec3 vP,vW,vN; uniform float uY; void main(){ vP=position; vec4 w=modelMatrix*vec4(position,1.); w.y+=uY; vW=w.xyz; vN=normalize(normal); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vP,vW,vN; uniform float uTime,uFloor,uTurn,uRing,uAmp,uShade,uSX,uSeam; uniform vec3 uP; ${GLSL_NOISE} ${MIST}
      void main(){ vec3 v=vW-cameraPosition; float d=length(v); v/=d; float r=length(vP.xz),a=atan(vP.z,vP.x)+uTurn; vec3 n=normalize(vN); if(n.y<-.2) n=-n; vec2 q=vec2(cos(a),sin(a))*r;
        float g=fbm(vec3(q*1.7,1.)),g2=fbm3(vec3(q*11.,4.)),br=vn(vec3(r*70.,a*3.,2.)); float al=.52+.5*g+.22*(g2-.45)+.16*(br-.5);
        float deg=a/6.28318*360., w=fwidth(deg); float m1=1.-smoothstep(0.,w*1.2,abs(fract(deg)-.5)*1.-0.*w), t1=smoothstep(w*1.6,0.,abs(fract(deg+.5)-.5)), t10=smoothstep(w*2.2,0.,abs(fract(deg/10.+.5)-.5)*10.);
        float tick=t1*step(2.68,r)*step(r,2.78)+t10*step(2.54,r)*step(r,2.78); float slot=0.; for(int i=0;i<6;i++){ float b=a-float(i)*1.047198; slot=max(slot,smoothstep(.05,.035,abs(sin(b))*r)*step(0.,cos(b))*step(.75,r)*step(r,1.9)); }
        float up=clamp(n.y,0.,1.); vec3 c=vec3(.085,.096,.118)*al*(.45+.95*up); vec3 R=reflect(v,n); float lamp=0.; for(int i=0;i<3;i++){ float z=-2.-float(i)*3.; vec3 h=vW+R*((5.2-vW.y)/max(R.y,.02)); lamp+=exp(-pow((h.z-z)*1.1,2.))*smoothstep(7.,3.,abs(h.x))*step(.02,R.y); } c+=vec3(.2,.225,.27)*lamp*up*(.35+.5*g2);
        c*=1.-.62*slot; c+=vec3(.36,.4,.47)*tick*.75;
        float sh=exp(-dot(vP.xz/vec2(uSX,.95),vP.xz/vec2(uSX,.95))*.75)*uShade; c*=1.-.74*sh*up;
        float s1=smoothstep(.012,0.,abs(r-2.9)-.004)*smoothstep(-.05,-.09,vP.y),s2=smoothstep(.012,0.,abs(r-4.92)-.004)*smoothstep(-.39,-.44,vP.y),s3=smoothstep(.012,0.,abs(r-7.98)-.004)*smoothstep(-.77,-.83,vP.y); float lit=(s1+s2*1.1+s3)*uSeam; c+=vec3(.78,.9,1.)*lit*1.25;
        float near=step(2.9,r)*exp(-(r-2.9)*2.6)*.4+step(4.92,r)*exp(-(r-4.92)*2.)*.36+step(7.98,r)*exp(-(r-7.98)*1.6)*.3; c+=vec3(.62,.72,.86)*near*uSeam;
        c+=vec3(.7,.85,1.)*exp(-pow((r-uRing)*2.6,2.))*uAmp*.34; vec3 pl=vW-uP; c+=vec3(.3,.34,.4)*exp(-dot(pl,pl)*1.4)*.25;
        float f=1.-exp(-pow(d*.062,2.)); c=mix(c,mist(normalize(vec3(v.x,.012,v.z)),uTime)*(.9),clamp(f,0.,1.)); gl_FragColor=vec4(c,uFloor*smoothstep(16.,12.,r)); }` })); table.renderOrder = -28; table.frustumCulled = false; scene.add(table);
  // lamps overhead
  const lamps = new THREE.Group(); scene.add(lamps); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(10 - i * 1.2, .55), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: U, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; uniform float uFloor; void main(){ float a=smoothstep(0.,.12,u.x)*smoothstep(1.,.88,u.x)*smoothstep(0.,.3,u.y)*smoothstep(1.,.7,u.y); gl_FragColor=vec4(vec3(.8,.89,1.02),a*uFloor*.85); }' })); m.rotation.x = Math.PI / 2; m.position.set(0, 3.3 + i * .4, -3.2 - i * 3.6); m.renderOrder = -27; lamps.add(m); }
  // ghost words, out of focus
  const words = new THREE.Group(); scene.add(words); const R = rng(6), L = ['Tolerance 0.05', 'Do not scale drawing', 'Rev C', 'Clamp before start', 'Index 30 deg', 'Try again', 'As built', 'Section A-A'];
  L.forEach((t, i) => { const c = document.createElement('canvas'); c.width = 768; c.height = 128; const g = c.getContext('2d'); g.filter = 'blur(7px)'; g.font = '400 62px "Martian Mono",monospace'; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(t, 26, 64, 716); const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: .085, depthWrite: false })); m.position.set((i % 4 - 1.5) * 5.2 + R() * 2, -.4 + (i % 3) * 1.55 + R() * .5, -9 - R() * 5); m.userData = { x: m.position.x, v: .05 + R() * .08 }; m.renderOrder = -29; words.add(m); });
  // slow motes near the lens
  return { U, dome, lamps, words, update(time) { words.children.forEach((m) => { m.position.x = ((m.userData.x + time * m.userData.v + 13) % 26 + 26) % 26 - 13; }); } };
}
