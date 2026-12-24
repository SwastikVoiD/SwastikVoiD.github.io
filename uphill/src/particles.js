// One set of grains for the whole site. They are simulated on the GPU: each grain is pulled towards its place in the
// current object, thrown along a path when you scroll to the next, and pushed around by the pointer.
import * as THREE from 'three';
import { GLSL_NOISE, rng } from './noise.js';

export function makeGrains(renderer, scene, size) {
  const N = size * size;
  const type = renderer.extensions.has('EXT_color_buffer_float') && !/iPhone|iPad/.test(navigator.userAgent) ? THREE.FloatType : THREE.HalfFloatType;
  const rt = () => new THREE.WebGLRenderTarget(size, size, { type, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, stencilBuffer: false, count: 2 });
  let A = rt(), B = rt();
  const tex = (d) => { const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
  const R = rng(99), rnd = new Float32Array(N * 4); for (let i = 0; i < rnd.length; i++) rnd[i] = R();
  const uni = { tPos: { value: null }, tVel: { value: null }, tA: { value: null }, tB: { value: null }, tR: { value: tex(rnd) }, uT: { value: 0 }, uMA: { value: new THREE.Matrix4() }, uMB: { value: new THREE.Matrix4() },
    uDt: { value: .016 }, uTime: { value: 0 }, uMode: { value: 0 }, uP: { value: new THREE.Vector3(0, 0, 99) }, uPV: { value: new THREE.Vector3() }, uKick: { value: 0 }, uLoose: { value: 0 }, uInit: { value: 1 }, uCalm: { value: 1 } };
  const sim = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: uni,
    vertexShader: 'in vec3 position; in vec2 uv; out vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `precision highp float; in vec2 vUv; layout(location=0) out vec4 oP; layout(location=1) out vec4 oV;
      uniform sampler2D tPos,tVel,tA,tB,tR; uniform mat4 uMA,uMB; uniform float uT,uDt,uTime,uMode,uKick,uLoose,uInit,uCalm; uniform vec3 uP,uPV;
      ${GLSL_NOISE}
      vec3 flow(vec3 p){ float e=.35; float t=uTime*.12; vec3 a=vec3(vn(p+t),vn(p+vec3(31.,7.,2.)-t),vn(p+vec3(5.,53.,11.)+t));
        vec3 dx=vec3(vn(p+vec3(e,0,0)+t),vn(p+vec3(31.+e,7.,2.)-t),vn(p+vec3(5.+e,53.,11.)+t))-a, dy=vec3(vn(p+vec3(0,e,0)+t),vn(p+vec3(31.,7.+e,2.)-t),vn(p+vec3(5.,53.+e,11.)+t))-a, dz=vec3(vn(p+vec3(0,0,e)+t),vn(p+vec3(31.,7.,2.+e)-t),vn(p+vec3(5.,53.,11.+e)+t))-a;
        return vec3(dy.z-dz.y,dz.x-dx.z,dx.y-dy.x)/e; }
      void main(){
        vec4 r=texture(tR,vUv), a=texture(tA,vUv), b=texture(tB,vUv), P=texture(tPos,vUv), V=texture(tVel,vUv);
        vec3 pa=(uMA*vec4(a.xyz,1.)).xyz, pb=(uMB*vec4(b.xyz,1.)).xyz;
        // each grain leaves on its own cue; the front runs across the object
        float cue=clamp(r.x*.42+(pa.x*.05+.12)*step(uMode,1.5),0.,.55); float t=smoothstep(cue,cue+.45,uT);
        float s=sin(3.14159*t);
        vec3 tg=mix(pa,pb,t); vec3 q=mix(pa,pb,.5)*.55+r.xyz*.4;
        vec3 f=flow(q*1.15+(r.xyz-.5)*.7);
        if(uMode<.5){ tg+=s*(vec3(2.6*(r.y-.25),.9*r.z+.2,1.7*(r.w-.5))+f*1.5); }                                             // wind, uphill
        else if(uMode<1.5){ float an=s*(2.6+r.y*2.4); float c=cos(an),k=sin(an); tg.xz=mat2(c,-k,k,c)*tg.xz*(1.+s*(.5+r.z*.9)); tg.y+=s*(r.w-.5)*2.6; tg+=f*s*.8; } // vortex
        else if(uMode<2.5){ vec3 d=normalize(pa+(r.xyz-.5)*.9+1e-3); tg+=d*s*(1.+r.w*3.4)+f*s*.7; tg.z+=s*r.y*2.2; }          // burst
        else if(uMode<3.5){ tg+=s*vec3(f.x*1.6,1.6+r.y*3.4,f.z*1.6); }                                                          // lift
        else { tg+=s*vec3((r.y-.5)*1.4+f.x*.6,3.2-r.z*6.8,(r.w-.5)*1.4); }                                                       // fall
        float air=step(.955,r.w);                                                                                                // a few grains always stay in the air
        vec3 dust=vec3((fract(r.x+uTime*.006*(r.z+.3))-.5)*11.,(r.y-.5)*6.5,(r.z-.62)*9.)+f*.6; tg=mix(tg,dust,air);
        tg+=(f*.8+(r.yzw-.5)*.5)*uLoose*(.1+.5*r.x*r.x*r.x);
        vec3 p=P.xyz, v=V.xyz;
        if(uInit>.5){ vec3 d=normalize(r.xyz-.5); p=vec3((r.x-.5)*13.,(r.y-.5)*8.-1.,(r.z-.5)*9.); v=vec3(0.); }
        float k=mix(17.,44.,r.y); vec3 acc=(tg-p)*k-v*(k*.24+1.2);
        vec3 d=p-uP; d.z*=.35; float e=exp(-dot(d,d)*3.2); acc+=uPV*e*(26.+22.*r.x)+normalize(d+1e-4)*e*length(uPV)*8.+f*e*length(uPV)*10.;
        acc+=f*uKick*(5.+r.z*9.);
        v+=acc*uDt; v*=.996; float sp=length(v); if(sp>26.) v*=26./sp; p+=v*uDt;
        oP=vec4(p,mix(a.w,b.w,t)); oV=vec4(v,s);
      }` });
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadScene = new THREE.Scene(); const qm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sim); qm.frustumCulled = false; quadScene.add(qm);

  const g = new THREE.BufferGeometry(), uv = new Float32Array(N * 3); for (let i = 0; i < N; i++) uv.set([(i % size + .5) / size, (Math.floor(i / size) + .5) / size, R()], i * 3);
  g.setAttribute('position', new THREE.BufferAttribute(uv, 3));
  const dU = { tPos: { value: null }, tVel: { value: null }, tR: uni.tR, uPx: { value: 1 }, uSize: { value: 1 }, uDark: { value: new THREE.Color() }, uLight: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uAdd: { value: 0 }, uShow: { value: 1 }, uAlpha: { value: 1 }, uFocus: { value: 7 } };
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: dU,
    vertexShader: `uniform sampler2D tPos,tVel,tR; uniform float uPx,uSize,uShow,uFocus; uniform vec3 uDark,uLight,uGlow; varying vec3 vC; varying float vA; varying float vB;
      void main(){ vec4 p=texture2D(tPos,position.xy), v=texture2D(tVel,position.xy), r=texture2D(tR,position.xy); float sp=length(v.xyz);
        float air=step(.955,r.w); float show=max(step(position.z,uShow),air);
        vec3 c=mix(uDark,uLight,clamp(p.w*(.75+.5*r.y),0.,1.2)); float hot=smoothstep(1.5,11.,sp); vC=mix(c,uGlow*1.5,hot*.8);
        vec4 m=modelViewMatrix*vec4(p.xyz,1.); float dz=abs(-m.z-uFocus); float blur=smoothstep(2.4,6.5,dz);          // out-of-focus grains get big and faint
        float sz=uSize*(.55+.9*r.z*r.z+.25*hot)*(1.+blur*3.2); vB=blur; float px=sz*uPx/max(-m.z,.4);
        vA=show*(.9-.1*r.x)*mix(1.,.11,blur)*mix(1.,.55,air)*smoothstep(.5,1.6,-m.z); vA*=min(1.,px*px/1.4);
        gl_Position=show>.5?projectionMatrix*m:vec4(2.,2.,2.,1.); gl_PointSize=clamp(px,1.2,70.); }`,
    fragmentShader: 'uniform float uAdd,uAlpha; varying vec3 vC; varying float vA; varying float vB; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=vA*uAlpha*mix(smoothstep(1.,.35,r),smoothstep(1.,.75,r),vB); if(a<.004) discard; gl_FragColor=vec4(vC*a,a*(1.-uAdd)); }' });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);

  return { N, uni, simScene: quadScene, simCam: quadCam, draw: dU, pts, tex,
    step(dt) {
      uni.uDt.value = dt; uni.tPos.value = A.textures[0]; uni.tVel.value = A.textures[1];
      const old = renderer.getRenderTarget(); renderer.setRenderTarget(B); renderer.render(quadScene, quadCam); renderer.setRenderTarget(old);
      [A, B] = [B, A]; uni.uInit.value = 0; dU.tPos.value = A.textures[0]; dU.tVel.value = A.textures[1];
    },
    reset() { uni.uInit.value = 1; } };
}
