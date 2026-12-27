import * as THREE from 'three'; import { mat, U } from './glsl.js';
export const WATER = { decl: '', refl: `vec3 rf=skyAt(normalize(vec3(r.x,abs(r.y),r.z)),1.);`, bed: `vec3 bed=vec3(.012,.05,.055);` };
export function makeWater(scene) { const g = new THREE.PlaneGeometry(26000, 26000).rotateX(-Math.PI / 2);
  const o = new THREE.Mesh(g, mat({ uniforms: WATER.uniforms || {}, vertexShader: `out vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `in vec3 vP;` + WATER.decl + /* glsl */`
    vec2 wv(vec2 p,float d){vec2 g=vec2(0.);float a=.05;p*=.09;if(uG[2]<.5)return g;for(int i=0;i<5;i++){float e=.35;float t=uTime*(.7+float(i)*.35);vec2 q=p+vec2(t*.5,-t*.8);float n=vn(q);g+=a*vec2(vn(q+vec2(e,0))-n,vn(q+vec2(0,e))-n)/e*exp(-d*.00016*pow(2.,float(i)));p=mat2(.8,.6,-.6,.8)*p*2.1+5.;a*=.92;}return g;}
    void main(){vec3 v=cameraPosition-vP;float d=length(v);v/=d; if(uE[5]<.5&&uE[4]<.5){O=vec4(.12,.42,.78,1.);return;}
     float dep=max(-landH(vP.xz),0.);vec2 w=wv(vP.xz,d);vec3 n=normalize(vec3(-w.x,1.,-w.y));float vis=sunVis(vP,vec3(0,1,0));vec3 r=reflect(-v,n);float f=.02+.98*pow(1.-max(dot(n,v),0.),5.);
     ${WATER.refl}
     ${WATER.bed}
     vec3 c=mix(bed*(uSunCol*max(uSun.y,.05)*vis+ambient(vec3(0,1,0))),rf,clamp(f,0.,1.));
     vec3 h=normalize(v+uSun);float a=mix(.045,.13,smoothstep(100.,4000.,d));a*=a;float nh=max(dot(n,h),0.),q=nh*nh*(a*a-1.)+1.;c+=uSunCol*vis*min(a*a/(PI*q*q)*(.02+.98*pow(1.-max(dot(v,h),0.),5.))*.25/max(max(dot(n,v),.08),uSun.y),14.);
     float foam=smoothstep(1.3,0.,dep+vn(vP.xz*.3+uTime*.3)*.7)*vn(vP.xz*1.3);c=mix(c,(uSunCol*vis*.3+ambient(vec3(0,1,0)))*.8,foam*.5);
     O=vec4(air(c,vP),1.);}` })); o.frustumCulled = false; o.renderOrder = 3; scene.add(o); return o; }
