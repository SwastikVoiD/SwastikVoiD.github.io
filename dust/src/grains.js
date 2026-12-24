// The grains. Positions live on the graphics card: each one is tied to its place on a part, thrown along a path when the
// object changes, and pushed by the pointer. They are lit one by one, so the objects need no surface.
import * as THREE from 'three';
import { GLSL_NOISE, rng } from './noise.js';
import { ROWS } from './cloud.js';
export function makeGrains(renderer, scene, size) {
  const N = size * size, F = THREE.FloatType, NE = THREE.NearestFilter, type = renderer.extensions.has('EXT_color_buffer_float') ? F : THREE.HalfFloatType;
  const rt = () => new THREE.WebGLRenderTarget(size, size, { type, format: THREE.RGBAFormat, minFilter: NE, magFilter: NE, depthBuffer: false, stencilBuffer: false, count: 4 }); let A = rt(), B = rt();
  const tex = (d, t = F, w = size, h = size) => { const x = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, t); x.needsUpdate = true; return x; };
  const R = rng(99), rnd = new Float32Array(N * 4); for (let i = 0; i < rnd.length; i++) rnd[i] = R();
  const v4 = (n) => Array.from({ length: n }, () => new THREE.Vector4()), u = (value) => ({ value });
  const uni = { tPos: u(null), tVel: u(null), tTgt: u(null), tA: u(null), tB: u(null), tNA: u(null), tNB: u(null), tMA: u(null), tMB: u(null), tR: u(tex(rnd)), uStA: u(v4(24)), uStB: u(v4(24)), uSiA: u(new THREE.Vector4()), uSiB: u(new THREE.Vector4()), uIB: u(new THREE.Matrix4()),
    uT: u(0), uDt: u(.016), uTime: u(0), uMode: u(0), uP: u(new THREE.Vector3(0, 0, 99)), uPV: u(new THREE.Vector3()), uKick: u(0), uInit: u(1), uAx: u(new THREE.Vector4(0, 1, 0, 0)), uRg: u(new THREE.Vector2(-1, 2)), uDive: u(0), uPush: u(1) };
  const sim = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: uni, vertexShader: 'in vec3 position; void main(){ gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `precision highp float; precision highp sampler2D; layout(location=0) out vec4 oP; layout(location=1) out vec4 oV; layout(location=2) out vec4 oN; layout(location=3) out vec4 oT;
      uniform sampler2D tPos,tVel,tTgt,tA,tB,tNA,tNB,tMA,tMB,tR; uniform mat4 uIB; uniform vec4 uStA[24],uStB[24],uSiA,uSiB,uAx; uniform float uT,uDt,uTime,uMode,uKick,uInit,uDive,uPush; uniform vec2 uRg; uniform vec3 uP,uPV;
      ${GLSL_NOISE}
      vec3 flow(vec3 p){ float e=.35,t=uTime*.1; vec3 a=vec3(vn(p+t),vn(p+vec3(31.,7.,2.)-t),vn(p+vec3(5.,53.,11.)+t));
        vec3 dx=vec3(vn(p+vec3(e,0,0)+t),vn(p+vec3(31.+e,7.,2.)-t),vn(p+vec3(5.+e,53.,11.)+t))-a, dy=vec3(vn(p+vec3(0,e,0)+t),vn(p+vec3(31.,7.+e,2.)-t),vn(p+vec3(5.,53.+e,11.)+t))-a, dz=vec3(vn(p+vec3(0,0,e)+t),vn(p+vec3(31.,7.,2.+e)-t),vn(p+vec3(5.,53.,11.+e)+t))-a;
        return vec3(dy.z-dz.y,dz.x-dx.z,dx.y-dy.x)/e; }
      mat4 node(sampler2D m,float id){ int y=int(id+.5); return mat4(texelFetch(m,ivec2(0,y),0),texelFetch(m,ivec2(1,y),0),texelFetch(m,ivec2(2,y),0),texelFetch(m,ivec2(3,y),0)); }
      vec3 oct(vec2 e){ e=e*2.-1.; vec3 n=vec3(e,1.-abs(e.x)-abs(e.y)); if(n.z<0.) n.xy=(1.-abs(n.yx))*vec2(n.x<0.?-1.:1.,n.y<0.?-1.:1.); return normalize(n); }
      vec4 path(vec4 st[24],int k,float s,float an,float q){ float x=s*5.; int i=int(min(floor(x),4.)); float f=x-float(i); vec4 a=st[k*6+i],b=st[k*6+i+1],c=mix(a,b,f*f*(3.-2.*f)); c.xyz=mix(a.xyz,b.xyz,f); vec3 d=normalize(b.xyz-a.xyz+1e-5),u1=normalize(cross(d,abs(d.y)<.9?vec3(0,1,0):vec3(1,0,0))),w=cross(d,u1); an+=s*2.2; return vec4(c.xyz+(cos(an)*u1+sin(an)*w)*q*c.w,1.); }
      vec3 place(vec4 a,vec4 n,sampler2D tm,vec4 st[24],vec4 si,vec4 r,out vec3 wn,inout float tone,out float jump){
        jump=0.; if(a.w>199.){ float sp=si.x*(.7+.6*r.y); float s=fract(a.x+uTime*sp),s0=fract(a.x+(uTime-uDt)*sp); jump=step(s,s0); int k=int(a.w-199.5); wn=vec3(0.,0.,1.); tone*=si.y*sin(3.14159*pow(s,.8)); return (node(tm,0.)*path(st,k,s,a.y,a.z)).xyz; }
        mat4 m=node(tm,a.w); wn=normalize(mat3(m)*oct(n.xy)); return (m*vec4(a.xyz,1.)).xyz; }
      void main(){ ivec2 px=ivec2(gl_FragCoord.xy); vec4 r=texelFetch(tR,px,0),a=texelFetch(tA,px,0),b=texelFetch(tB,px,0),na=texelFetch(tNA,px,0),nb=texelFetch(tNB,px,0),P=texelFetch(tPos,px,0),V=texelFetch(tVel,px,0),O=texelFetch(tTgt,px,0);
        vec3 wa,wb; float ta=na.z,tb=nb.z,ja,jb; vec3 pa=place(a,na,tMA,uStA,uSiA,r,wa,ta,ja), pb=place(b,nb,tMB,uStB,uSiB,r,wb,tb,jb);
        // the new object is built along one direction; a grain sets off when its place comes up
        vec3 lb=(uIB*vec4(pb,1.)).xyz; float cb=clamp((mix(dot(lb,uAx.xyz),length(lb),uAx.w)-uRg.x)/uRg.y,0.,1.); float cue=cb*.44+r.x*.12,t=smoothstep(cue,cue+.4,uT),s=sin(3.14159*t);
        vec3 tg=mix(pa,pb,t),f=vec3(0.); float pd=length(uPV); vec3 d=P.xyz-uP; d.z*=.35; float e=exp(-dot(d,d)*3.2)*uPush;
        if(s>.002||e*pd>.02||uKick>.02) f=flow((mix(pa,pb,.5)*.55+r.xyz*.4)*1.15+(r.xyz-.5)*.7);
        if(uMode<.5) tg+=s*(vec3(2.6*(r.y-.25),.9*r.z+.2,1.7*(r.w-.5))+f*1.5);
        else if(uMode<1.5){ float an=s*(2.4+r.y*2.4),c=cos(an),k=sin(an); tg.xz=mat2(c,-k,k,c)*tg.xz*(1.+s*(.5+r.z*.9)); tg.y+=s*(r.w-.5)*2.4; tg+=f*s*.8; }
        else if(uMode<2.5){ vec3 q=normalize(pa+(r.xyz-.5)*.9+1e-3); tg+=q*s*(.8+r.w*3.)+f*s*.7; }
        else if(uMode<3.5) tg+=s*vec3(f.x*1.6,1.4+r.y*3.2,f.z*1.6);
        else tg+=s*vec3((r.y-.5)*1.4+f.x*.6,3.2-r.z*6.8,(r.w-.5)*1.4);
        tg.z+=uDive*s*(r.y*r.y*r.y*4.6-1.);
        vec3 p=P.xyz,v=V.xyz; float held=1.-smoothstep(0.,.05,s); p+=(tg-O.xyz)*held;                                                     // settled grains ride along with their part
        if(uInit>.5){ p=vec3((r.x-.5)*15.,(r.y-.5)*9.,(r.z-.55)*10.); v=vec3(0.); } float k=mix(16.,40.,r.y); vec3 acc=(tg-p)*k-v*(k*.24+1.2);
        acc+=uPV*e*(24.+22.*r.x)+normalize(d+1e-4)*e*pd*8.+f*(e*pd*10.+uKick*(4.+r.z*8.)); v+=acc*uDt; float sp=length(v); if(sp>26.) v*=26./sp; p+=v*uDt;
        if(uInit<.5&&mix(ja,jb,step(.5,t))>.5&&held>.5){ p=tg; v=vec3(0.); }
        vec3 wn=normalize(mix(wa,wb,t)+1e-4); oP=vec4(p,mix(ta,tb,t)); oV=vec4(v,s); oN=vec4(wn,t<.5?na.w:nb.w); oT=vec4(tg,t); }` });
  const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qs = new THREE.Scene(), qm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sim); qm.frustumCulled = false; qs.add(qm);
  const g = new THREE.BufferGeometry(), id = new Float32Array(N * 3); for (let i = 0; i < N; i++) id.set([i % size, Math.floor(i / size), R()], i * 3); g.setAttribute('position', new THREE.BufferAttribute(id, 3));
  const dU = { tPos: u(null), tVel: u(null), tNor: u(null), tR: uni.tR, uPx: u(1), uRad: u(.01), uMin: u(1.6), uFocus: u(7), uKey: u(new THREE.Vector3(-.5, .7, .5)), uRim: u(new THREE.Vector3(.6, .3, -.7)), uTorch: u(0), uP: uni.uP, uFrontA: u(1), uTime: uni.uTime, uAir: u(1), uMirror: u(0), uMY: u(-1.72) };
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: dU,
    vertexShader: `uniform sampler2D tPos,tVel,tNor,tR; uniform float uPx,uRad,uMin,uFocus,uTorch,uFrontA,uTime,uAir,uHeat; uniform vec3 uP; varying vec3 vN; varying vec4 vL; varying float vF,vS,vG,vCut; uniform float uMirror,uMY; ${GLSL_NOISE}
      void main(){ ivec2 c=ivec2(position.xy); vec4 p=texelFetch(tPos,c,0),v=texelFetch(tVel,c,0),n=texelFetch(tNor,c,0),r=texelFetch(tR,c,0); float air=step(.9992,position.z)*uAir;
        vec3 w=p.xyz; if(air>.5) w=vec3((fract(r.x+uTime*.004*(r.y+.3))-.5)*13.,(fract(r.y+uTime*.003*(r.z-.4))-.5)*7.,(r.z-.55)*11.);
        vec3 wr=w; vCut=0.; if(uMirror>.5){ wr.y=2.*uMY-w.y; float tt=(uMY-cameraPosition.y)/(wr.y-cameraPosition.y); vec3 h=mix(cameraPosition,wr,tt); if(length(h.xz)>2.84||w.y<uMY+.01||air>.5) vCut=1.; } vec4 m=modelViewMatrix*vec4(wr,1.); float z=max(-m.z,.05),k=n.w*255.; vG=k<100.?k/99.:.25; vec3 V=normalize(cameraPosition-w),N=n.xyz; if(dot(N,V)<0.) N=-N; float fl=v.w,sp=length(v.xyz);
        float glow=0.,flat1=0.; if(k>199.){ float e=(k-200.)/55.; glow=smoothstep(0.,.1,e-(1.-uFrontA))*(.7+.45*vn(w*6.+vec3(0.,-uTime*1.2,0.))); } else if(k>99.) flat1=k>155.?.35:.8;
        float pch=smoothstep(.46,.66,vn(w*1.5+vec3(uTime*.25,-uTime*.2,3.))); glow+=smoothstep(.15,.7,fl)*pch*smoothstep(.8,5.,sp)*.62+smoothstep(2.6,7.,sp)*(1.-fl)*.8; if(air>.5){ glow=.35; flat1=1.; N=V; }
        vec3 q=uP-w; float dd=dot(q,q); vN=normalize(mix(N,vec3(0.,.3,1.),fl*.35)); vL=vec4(clamp(p.w*2.,0.,2.),glow,flat1,uTorch*max(dot(N,normalize(q+V*.9)),0.)/(1.+dd*3.)); vF=1.-exp(-pow(max(z-2.,0.)*.045,2.));
        bool str=k>140.&&k<156.; float grow=str?clamp(p.w*5.,0.,1.):1.; if(str) vL.x=.95; float rad=uRad*grow*(k<6.?1.02:.72+.5*r.z)*(1.+.25*glow)*(air>.5?1.15:1.)*(k>140.&&k<156.?.62:1.)*mix(1.,.9,fl); float px=max(rad*2.*uPx/z,uMin*grow); vS=px; gl_Position=projectionMatrix*m; if(grow<.05||vCut>.5) gl_Position=vec4(2.,2.,2.,1.); gl_Position.z-=.0002*gl_Position.w; gl_PointSize=min(px,64.); }`,
    fragmentShader: `uniform vec3 uKey,uRim; varying vec3 vN; varying vec4 vL; varying float vF,vS,vG,vCut;
      vec3 room(vec3 d){ vec3 c=mix(vec3(.004,.013,.045),vec3(.001,.002,.006),smoothstep(0.,.4,d.y)); c+=vec3(.55,.8,1.3)*smoothstep(.80,.9,d.y)*(.35+.65*smoothstep(-.3,.6,sin(d.z*15.)))*1.5; c+=vec3(.02,.13,.62)*smoothstep(-.25,-.8,d.y); c+=vec3(.5,.74,1.2)*smoothstep(.93,.985,dot(d,normalize(vec3(-.8,.35,.55))))*1.6; c+=vec3(.12,.36,1.1)*smoothstep(.9,.98,dot(d,normalize(vec3(.95,.1,-.25)))); return c; }
      void main(){ if(vCut>.5) discard; vec2 q=gl_PointCoord*2.-1.; q.y=-q.y; float r=dot(q,q); if(r>1.) discard; vec3 b=vec3(q,sqrt(1.-r)); b=(vec4(b,0.)*viewMatrix).xyz; float k=smoothstep(1.6,5.,vS); vec3 N=normalize(vN*1.15+b*mix(.25,1.05,k)); vec3 V=(vec4(0.,0.,1.,0.)*viewMatrix).xyz;
        float tone=vL.x; float d1=max(dot(N,uKey),0.),d2=max(dot(N,uRim),0.),sky=.5+.5*N.y; float s=pow(max(dot(N,normalize(uKey+V)),0.),30.); float L=mix(d1*1.12+d2*.2+sky*.07,.6+.5*max(b.y,0.),vL.z); L*=.06+tone*.98; L+=vL.w*(.25+tone)*.7; L*=1.-.4*r*k; L=clamp(L,0.,1.3);
        vec3 c=mix(vec3(.0005,.0012,.0045),vec3(.011,.066,.33),smoothstep(0.,.44,L)); c=mix(c,vec3(.86,.95,1.03),smoothstep(.36,.76,L)); c+=vec3(.03,.16,.72)*d2*d2*(.25+tone)*.75; c+=vec3(.75,.88,1.1)*s*(.2+tone)*.55;
        vec3 G=normalize(mix(vN,b,.35+.55*k)),T=refract(-V,G,.68),R=reflect(-V,G); float F=.05+.95*pow(1.-max(dot(G,V),0.),4.); float gl=vG*(1.-vL.z);                    // glass and polish: what is behind, upside down, and what is in front
        c=mix(c,c*.5+room(-T*vec3(1.,-1.,1.))*(.35+.5*tone),gl*.45); c+=room(R)*F*gl*(.35+tone*.8)*(1.-.3*r);
        c=mix(c,vec3(.0008,.003,.012),vF); c+=mix(vec3(.05,.27,1.25),vec3(.75,.95,1.35),clamp(vL.y*.75-.12*r,0.,1.))*vL.y*(1.-.4*r); gl_FragColor=vec4(c,1.); }` }));
  pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
  const mm = pts.material.clone(); mm.uniforms = { ...dU, uMirror: u(1) }; const mir = new THREE.Points(g, mm); mir.frustumCulled = false; mir.renderOrder = -29.5; mir.visible = false; scene.add(mir);
  return { N, uni, draw: dU, pts, mir, tex, simScene: qs, simCam: qc, step(dt) { uni.uDt.value = dt; [uni.tPos.value, uni.tVel.value, , uni.tTgt.value] = A.textures; const o = renderer.getRenderTarget(); renderer.setRenderTarget(B); renderer.render(qs, qc); renderer.setRenderTarget(o); [A, B] = [B, A]; uni.uInit.value = 0; [dU.tPos.value, dU.tVel.value, dU.tNor.value] = A.textures; } };
}
