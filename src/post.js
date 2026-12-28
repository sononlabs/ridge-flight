import * as THREE from 'three'; import { mat, U } from './glsl.js'; import { pass, QV } from './sky.js'; import { Q } from './profile.js';
export let sceneRT; let comp, dev, devRT; const D = { uCol: { value: null }, uDep: { value: null }, uInvP: { value: new THREE.Matrix4() }, uInvV: { value: new THREE.Matrix4() } };
// 속도 흐림: 셔터가 열린 동안 카메라가 움직인 만큼 배경만 번진다. 화면 주사율과 상관없이 세기가 같다.
export const BLUR = { uMove: { value: new THREE.Matrix4() }, uBl: { value: 0 }, uDim: { value: 0 } };
export const POST = { decl: '', apply: '', pre: [], uniforms: {} };
export function sizePost(w, h, samples) { sceneRT?.dispose(); sceneRT = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }); devRT?.dispose(); devRT = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false }); U.uRes.value.set(w, h); POST.resize?.(w, h); }
export function post(r, cam, target = null) { D.uCol.value = sceneRT.texture; D.uDep.value = sceneRT.depthTexture; D.uInvP.value.copy(cam.projectionMatrixInverse); D.uInvV.value.copy(cam.matrixWorld);
  dev ||= mat({ depthTest: false, depthWrite: false, uniforms: { ...D, ...BLUR }, vertexShader: QV, fragmentShader: `in vec2 vUv;uniform sampler2D uCol,uDep;uniform mat4 uMove;uniform float uBl,uDim;void main(){vec4 s=textureLod(uCol,vUv,0.);vec3 c=dec(s.rgb);float m=smoothstep(.45,.95,s.a);
    if(uBl>.5&&m>0.){vec4 p=uMove*vec4(vec3(vUv,textureLod(uDep,vUv,0.).r)*2.-1.,1.);vec2 d=vUv-(p.xy/p.w*.5+.5);float l=length(d*uRes);if(l>.75){d*=min(1.,uRes.y*.045/l);vec3 a=min(c,vec3(24.));float w=1.,j=ign(gl_FragCoord.xy)-.5;for(int i=0;i<${Q.blur};i++){vec2 u=vUv+d*((float(i)+.5+j)/${Q.blur}.-.5);if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)continue;vec4 q=textureLod(uCol,u,0.);float k=smoothstep(.45,.95,q.a);a+=min(dec(q.rgb),vec3(24.))*k;w+=k;}c=mix(c,a/w,m*smoothstep(.75,2.,l));}}
    float dm=uDim*smoothstep(.2,.95,s.a);c=mix(c,vec3(dot(c,vec3(.3,.6,.1))),dm*.26)*(1.-dm*.24);O=vec4(c,1.);}` }); pass(r, dev, devRT); D.uCol.value = devRT.texture;
  for (const f of POST.pre) f(r, cam, D);
  comp ||= mat({ depthTest: false, depthWrite: false, uniforms: { ...D, ...POST.uniforms }, vertexShader: QV, fragmentShader: `in vec2 vUv;uniform sampler2D uCol,uDep;uniform mat4 uInvP,uInvV;` + DEPTH + POST.decl + `void main(){vec3 c=texture(uCol,vUv).rgb;float wd=0.;` + POST.apply + (POST.tone || `c*=uE[4]>.5?uExposure:1.;c=clamp(c,0.,1.);`) + `c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));c+=(ign(gl_FragCoord.xy)-.5)/255.;O=vec4(c,1.);}` });
  pass(r, comp, target); }
export const DEPTH = `vec3 wpos(vec2 uv,float z){vec4 p=uInvP*vec4(vec3(uv,z)*2.-1.,1.);return (uInvV*vec4(p.xyz/p.w,1.)).xyz;}\n`;
export { D as PD };
