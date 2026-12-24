// The room: black, with a faint pool of light where the object stands. Nothing else, so the object is all there is to look at.
import * as THREE from 'three';
import { GLSL_NOISE } from './noise.js';
export const FLOOR = -1.86;
export function makeStage(scene) {
  const U = { uTime: { value: 0 }, uPool: { value: 1 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(120, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: U, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform float uTime; ${GLSL_NOISE} void main(){ vec3 n=normalize(d); float f=fbm(n*vec3(1.6,3.,1.6)+vec3(uTime*.008,0.,0.)); float h=exp(-pow((n.y-.02)*4.2,2.)); gl_FragColor=vec4(vec3(.0006,.0013,.0032)*h*(.35+1.3*f)*(.4+.6*smoothstep(-.6,1.,n.x))+vec3(.00012,.0002,.0004),1.); }` })); dome.renderOrder = -30; dome.frustumCulled = false; scene.add(dome);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U, vertexShader: 'varying vec2 u; void main(){ u=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 u; uniform float uPool,uTime; ${GLSL_NOISE} void main(){ float r=length(u*vec2(1.,1.25)); float g=.75+.5*fbm(vec3(u*.9,2.)); gl_FragColor=vec4(vec3(.0014,.0030,.0074)*exp(-r*r*.075)*g*uPool,1.); }` })); pool.rotation.x = -Math.PI / 2; pool.position.y = FLOOR; pool.renderOrder = -29; scene.add(pool);
  return { U, dome, pool };
}
