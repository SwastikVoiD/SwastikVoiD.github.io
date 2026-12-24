// The room: near dark, a machinist's rotary table in black glass with a blue seam, a row of lamps, and words too far away to read.
import * as THREE from 'three';
import { GLSL_NOISE, rng } from './noise.js';
export const MIST = /* glsl */`
vec3 mist(vec3 d, float t){ float h=d.y; float side=smoothstep(-1.,.9,d.x); vec3 c=mix(vec3(.0009,.0034,.0125),vec3(.0002,.0005,.0016),smoothstep(-.01,.24,h)); c=mix(c,vec3(.0002,.0005,.0018),smoothstep(0.,-.2,h)); c*=.25+1.5*side*side; c+=vec3(.0012,.0065,.027)*exp(-abs(h-.012)*30.)*(.2+1.1*side); return c; }`;
export function makeStage(scene, tier) {
  const U = { uTime: { value: 0 }, uFloor: { value: 1 }, uTurn: { value: 0 }, uRing: { value: 0 }, uAmp: { value: 0 }, uY: { value: -1.85 }, uShade: { value: 1 }, uSX: { value: 1.2 }, uP: { value: new THREE.Vector3(0, 0, 99) }, uSeam: { value: 1 }, uMir: { value: tier.mirror ? 1 : 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(120, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: U, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform float uTime; ${GLSL_NOISE} ${MIST} void main(){ vec3 n=normalize(d); vec3 c=mist(n,uTime); float f=fbm(n*vec3(2.2,6.,2.2)+vec3(uTime*.012,0.,uTime*.008)); c*=.35+1.35*f; float s=fbm3(n*vec3(1.4,22.,1.4)+vec3(uTime*.03,2.,0.)); c+=vec3(.0008,.003,.011)*smoothstep(.5,.85,s)*smoothstep(-.05,.1,n.y)*.8; gl_FragColor=vec4(c,1.); }` })); dome.renderOrder = -30; dome.frustumCulled = false; scene.add(dome);
  // table: steps, grooves, a lit seam, degree marks and T-slots
const prof = [[0, 0], [1.9, 0], [1.92, -.02], [1.96, -.02], [1.98, 0], [2.86, 0], [2.9, -.03], [2.9, -.34], [2.96, -.34], [4.86, -.34], [4.92, -.37], [4.92, -.7], [5.0, -.7], [7.9, -.7], [7.98, -.74], [7.98, -1.16], [8.1, -1.16], [16, -1.16]];
  const tg = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 220).toNonIndexed(); tg.computeVertexNormals();
  const table = new THREE.Mesh(tg, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: U, vertexShader: 'varying vec3 vP,vW,vN; uniform float uY; void main(){ vP=position; vec4 w=modelMatrix*vec4(position,1.); w.y+=uY; vW=w.xyz; vN=normalize(normal); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vP,vW,vN; uniform float uMir,uTime,uFloor,uTurn,uRing,uAmp,uShade,uSX,uSeam; uniform vec3 uP; ${GLSL_NOISE} ${MIST}
      void main(){ vec3 v=vW-cameraPosition; float d=length(v); v/=d; vec3 gn=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(gn,v)>0.) gn=-gn; if(gn.y<.35&&dot(gn.xz,vP.xz)<0.) discard; float r=length(vP.xz),a=atan(vP.z,vP.x)+uTurn; vec3 n=normalize(vN); if(n.y<-.2) n=-n; vec2 q=vec2(cos(a),sin(a))*r;
        float g=fbm(vec3(q*1.7,1.)),g2=fbm3(vec3(q*11.,4.)),br=vn(vec3(r*70.,a*3.,2.)); float al=.52+.5*g+.22*(g2-.45)+.16*(br-.5);
        float deg=a/6.28318*360., w=fwidth(deg); float m1=1.-smoothstep(0.,w*1.2,abs(fract(deg)-.5)*1.-0.*w), t1=smoothstep(w*1.6,0.,abs(fract(deg+.5)-.5)), t10=smoothstep(w*2.2,0.,abs(fract(deg/10.+.5)-.5)*10.);
        float tick=t1*step(2.68,r)*step(r,2.78)+t10*step(2.54,r)*step(r,2.78); float slot=0.; for(int i=0;i<6;i++){ float b=a-float(i)*1.047198; slot=max(slot,smoothstep(.05,.035,abs(sin(b))*r)*step(0.,cos(b))*step(.75,r)*step(r,1.9)); }
        float up=clamp(n.y,0.,1.); vec3 c=vec3(.0026,.0046,.0105)*al*(.5+.9*up); vec3 R=reflect(v,n); float lamp=0.; for(int i=0;i<3;i++){ float z=-2.-float(i)*3.; vec3 h=vW+R*((5.2-vW.y)/max(R.y,.02)); lamp+=exp(-pow((h.z-z)*1.1,2.))*smoothstep(7.,3.,abs(h.x))*step(.02,R.y); } c+=vec3(.05,.12,.32)*lamp*up*(.3+.6*g2); float fre=pow(1.-max(dot(n,-v),0.),4.); c+=vec3(.006,.02,.062)*fre*up;
        c*=1.-.62*slot; c+=vec3(.2,.36,.74)*tick*.6;
        float sh=exp(-dot(vP.xz/vec2(uSX,.95),vP.xz/vec2(uSX,.95))*.75)*uShade; c*=1.-.74*sh*up;
        float s1=smoothstep(.012,0.,abs(r-2.9)-.004)*smoothstep(-.05,-.09,vP.y),s2=smoothstep(.012,0.,abs(r-4.92)-.004)*smoothstep(-.39,-.44,vP.y),s3=smoothstep(.012,0.,abs(r-7.98)-.004)*smoothstep(-.77,-.83,vP.y); float lit=(s1+s2*1.1+s3)*uSeam; float yy=r<4.?-.07-vP.y:r<7.?-.42-vP.y:-.8-vP.y; float tube=exp(-max(yy,0.)*22.),wash=exp(-max(yy,0.)*6.); c+=(vec3(.62,.95,1.3)*tube*.95+vec3(.015,.13,.85)*wash)*lit;
        float near=step(2.9,r)*exp(-(r-2.9)*2.6)*.4+step(4.92,r)*exp(-(r-4.92)*2.)*.36+step(7.98,r)*exp(-(r-7.98)*1.6)*.3; c+=vec3(.006,.055,.31)*near*uSeam*.62;
        float rq=(r-uRing)*2.6; c+=vec3(.1,.35,1.1)*exp(-rq*rq)*uAmp*.4; vec3 pl=vW-uP; c+=vec3(.02,.06,.2)*exp(-dot(pl,pl)*1.4)*.5;
        float f=1.-exp(-pow(d*.062,2.)); c=mix(c,mist(normalize(vec3(v.x,.012,v.z)),uTime),clamp(f,0.,1.)); c=mix(mist(v,uTime)*.92,c,uFloor); float mir=uMir*step(r,2.86)*step(-.02,vP.y)*up; float see=mir*(.3+.6*fre)*(1.-tick*.6)*(.75+.5*g); gl_FragColor=vec4(c,smoothstep(16.,12.,r)*(1.-see)); }` })); table.renderOrder = -28; const pre = new THREE.Mesh(tg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, colorWrite: false, transparent: true, uniforms: U, vertexShader: table.material.vertexShader, fragmentShader: 'void main(){ gl_FragColor=vec4(0.); }' })); pre.frustumCulled = false; pre.renderOrder = -28.05; scene.add(pre); table.frustumCulled = false; scene.add(table);
  // lamps overhead
  const lamps = new THREE.Group(); scene.add(lamps); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(10 - i * 1.2, .55), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: U, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; uniform float uFloor; void main(){ float a=smoothstep(0.,.12,u.x)*smoothstep(1.,.88,u.x)*smoothstep(0.,.3,u.y)*smoothstep(1.,.7,u.y); gl_FragColor=vec4(vec3(.32,.62,1.35),a*uFloor); }' })); m.rotation.x = Math.PI / 2; m.position.set(0, 3.3 + i * .4, -3.2 - i * 3.6); m.renderOrder = -27; lamps.add(m); }
  // ghost words, out of focus
  const words = new THREE.Group(); scene.add(words); const R = rng(6), L = ['Tolerance 0.05', 'Do not scale drawing', 'Rev C', 'Clamp before start', 'Index 30 deg', 'Try again', 'As built', 'Section A-A'];
  L.forEach((t, i) => { const c = document.createElement('canvas'); c.width = 768; c.height = 128; const g = c.getContext('2d'); g.filter = 'blur(7px)'; g.font = '400 62px "Martian Mono",monospace'; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(t, 26, 64, 716); const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, color: 0x4f8cff, opacity: .05, depthWrite: false })); m.position.set((i % 4 - 1.5) * 5.2 + R() * 2, -.4 + (i % 3) * 1.55 + R() * .5, -9 - R() * 5); m.userData = { x: m.position.x, v: .05 + R() * .08 }; m.renderOrder = -29; words.add(m); });
  // slow motes near the lens
  return { U, dome, lamps, words, update(time) { words.children.forEach((m) => { m.position.x = ((m.userData.x + time * m.userData.v + 13) % 26 + 26) % 26 - 13; }); } };
}

// a glass bell jar. It is drawn after everything else and bends the picture behind it, more towards its edge, blue a little more than red.
export function makeJar() {
  const R = 2.24, y0 = -1.7, pts = [[R, y0], [R + .05, y0], [R + .05, y0 + .07], [R, y0 + .09]]; for (let i = 0; i <= 10; i++) pts.push([R, y0 + .1 + i / 10 * 2.25]); for (let i = 1; i <= 26; i++) { const a = i / 26 * Math.PI / 2; pts.push([Math.max(.001, R * Math.cos(a)), y0 + 2.35 + Math.sin(a) * 1.72]); }
  const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 160), knob = new THREE.SphereGeometry(.15, 40, 28); knob.translate(0, y0 + 2.35 + 1.72 + .13, 0);
  const U = { tDiffuse: { value: null }, uOn: { value: 0 }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.FrontSide, vertexShader: 'varying vec3 vN,vW,vV; varying vec4 vS; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vV=normalize(mat3(viewMatrix)*mat3(modelMatrix)*normal); vS=projectionMatrix*viewMatrix*w; gl_Position=vS; }',
    fragmentShader: `varying vec3 vN,vW,vV; varying vec4 vS; uniform sampler2D tDiffuse; uniform float uOn,uTime; ${GLSL_NOISE}
      float bar(float x,float a,float b){ return smoothstep(a,a+.05,x)*smoothstep(b,b-.05,x); }
      void main(){ vec2 uv=vS.xy/vS.w*.5+.5; vec3 n=normalize(vN),v=normalize(vW-cameraPosition),q=normalize(vV); float ndv=abs(dot(n,v)),e=1.-ndv; float wob=(vn(vW*1.7)-.5)*.004+(vn(vW*vec3(.7,5.,.7)+3.)-.5)*.003;
        float bend=.01+.11*pow(e,2.6)+.07*pow(e,8.); vec2 o=-q.xy*bend+wob; vec3 c; vec2 so=o*.045; if(length(so)>.0035) so*=.0035/length(so); vec3 c0=texture2D(tDiffuse,uv+o).rgb,cb=texture2D(tDiffuse,uv+o+so).rgb,cr=texture2D(tDiffuse,uv+o-so).rgb; c=vec3(mix(c0.r,cr.r,.2),c0.g,mix(c0.b,max(c0.b,cb.b),.5));
        vec3 R=reflect(v,n); float az=atan(R.x,R.z); float F=.035+.9*pow(e,4.5);                                         // tall soft boxes and the lamps, seen in the glass
        float sb=bar(az,-1.28,-1.02)*bar(R.y,-.5,.62)+.5*bar(az,.92,1.02)*bar(R.y,-.55,.7)+.25*bar(az,1.1,1.13)*bar(R.y,-.55,.7); float lp=smoothstep(.72,.8,R.y)*(.5+.5*sin(R.z*26.))*.5; float grn=smoothstep(-.35,-.75,R.y);
        c*=1.-.30*pow(e,3.); c+=vec3(.55,.76,1.25)*sb*(.10+F*.8)+vec3(.35,.6,1.2)*lp*(.08+F)+vec3(.02,.12,.55)*grn*(.12+F); c+=vec3(.06,.2,.62)*pow(e,5.)*.75; float lip=smoothstep(.12,.0,abs(vW.y+1.7)); c+=vec3(.08,.28,.9)*lip*(.12+e)*.6;
        gl_FragColor=vec4(c,uOn); }` });
  const jar = new THREE.Group(); jar.add(new THREE.Mesh(g, m), new THREE.Mesh(knob, m)); jar.children.forEach((x) => { x.frustumCulled = false; }); const scene = new THREE.Scene(); scene.add(jar); return { scene, jar, U };
}
