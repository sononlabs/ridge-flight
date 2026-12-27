import * as THREE from 'three';
import { E, G } from './switches.js';
// 모든 셰이더가 함께 쓰는 유니폼
export const U = {
  uTime: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, 1, 1) }, uExposure: { value: 1 }, uDusk: { value: 0 }, uMist: { value: 0 },
  uE: { value: E }, uG: { value: G }, uSky: { value: null }, uNearH: { value: null }, uNearN: { value: null }, uNearA: { value: null }, uFarH: { value: null }, uFarN: { value: null },
  uShade: { value: null }, uShadeRect: { value: new THREE.Vector4(0, 0, 1, 1) }, uForest: { value: null }, uTexC: { value: null }, uTexN: { value: null },
  uSh0: { value: null }, uSh1: { value: null }, uShM0: { value: new THREE.Matrix4() }, uShM1: { value: new THREE.Matrix4() }, uClipY: { value: -1e5 }, uRes: { value: new THREE.Vector2(1, 1) }, uKt: { value: 0 },
};
export const NOISE = /* glsl */`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec2 p){float a=.5,t=0.;for(int i=0;i<5;i++){t+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return t;}
float fbm3(vec3 p){float a=.5,t=0.;for(int i=0;i<4;i++){t+=a*vn3(p);p=p*2.03+7.1;a*=.5;}return t;}
`;
export const COMMON = /* glsl */`
precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler2DShadow;
#define PI 3.14159265
uniform float uKt,uTime,uExposure,uDusk,uMist,uClipY; uniform vec3 uSun,uSunCol; uniform float uE[13],uG[13];
uniform sampler2D uSky,uNearH,uNearN,uNearA,uFarH,uFarN,uShade,uForest; uniform vec4 uShadeRect; uniform vec2 uRes;
uniform sampler2DShadow uSh0,uSh1; uniform mat4 uShM0,uShM1;
${NOISE}
vec2 nuv(vec2 p){return vec2(p.x/3072.+.5,-p.y/12288.);}
vec2 fuv(vec2 p){return vec2(p.x/15360.+.5,-p.y/12288.);}
float farK(float x){return smoothstep(1300.,1490.,abs(x));}
float landH(vec2 p){float k=farK(p.x);float h=0.;if(k<1.)h=textureLod(uNearH,nuv(p),0.).r;if(k>0.)h=mix(h,textureLod(uFarH,fuv(p),0.).r,k);return h;}
vec2 skyUV(vec3 d){float e=asin(clamp(d.y,-1.,1.))/(PI*.5);return vec2(atan(d.x,-d.z)/(2.*PI)+.5,.5+.5*sign(e)*sqrt(abs(e)));}
vec3 skyAt(vec3 d,float lod){return textureLod(uSky,skyUV(d),lod).rgb;}
// 거리에 따라 빛이 흩어져 푸르게 옅어지는 공기
vec3 air(vec3 c,vec3 wp){ if(uE[4]<.5)return c; vec3 v=wp-cameraPosition;float d=length(v);v/=d;
  float hs=900.,dens=(abs(v.y)>.001)?(exp(-max(cameraPosition.y,0.)/hs)-exp(-max(wp.y,0.)/hs))/(v.y/hs)/d:exp(-cameraPosition.y/hs);
  vec3 b=vec3(5.8,13.5,33.1)*1e-6*4.6+vec3(1.,.95,.9)*2.6e-5; vec3 T=exp(-b*d*clamp(dens,0.,1.2));
  vec3 s=skyAt(normalize(vec3(v.x,max(v.y,.0)+.05,v.z)),3.);
  return c*T+s*(1.-T)*.9; }
// 산 그늘: 지형이 드리우는 그림자의 높이를 담은 지도. 가린 산이 멀수록 가장자리가 넓게 번진다.
float shade(vec3 p){ vec2 q=(p.xz-uShadeRect.xy)/uShadeRect.zw; vec2 b=min(q,1.-q); if(min(b.x,b.y)<=0.)return 1.;
  vec2 t=textureLod(uShade,q,0.).rg; float w=3.+t.g*.035; return mix(1.,smoothstep(-w,w,p.y+3.-t.r),smoothstep(0.,.05,min(b.x,b.y))); }
// 밝은 색을 0~1/uKt 사이로 눌러 저장한다. 계단을 펴는 평균이 눌린 값에서 일어나 해나 창 옆 가장자리도 매끈하다. dec가 되돌린다.
float mx3(vec3 c){return max(c.r,max(c.g,c.b));}
vec3 enc(vec3 c){c=max(c,vec3(0.));return c/(1.+uKt*mx3(c));}
vec3 dec(vec3 c){return c/max(1.-uKt*mx3(c),.015);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
/*SHADOW*/
/*LIGHT*/
`;
// 단계별 조각. 끼우지 않으면 기본형이 쓰인다.
export const SHADOW0 = `float sunVis(vec3 p,vec3 n){return uE[6]>.5?shade(p):1.;}`;
export const LIGHT0 = /* glsl */`
vec3 ambient(vec3 n){ if(uE[5]<.5)return mix(vec3(.42,.46,.52),vec3(.6,.42,.42),uDusk*uE[4])*(.75+.25*n.y); return skyAt(n,6.)*1.05+vec3(.02); }
vec3 lit(vec3 alb,vec3 n,vec3 v,float rough,float metal,float ao,float vis,float sss){
  float nl=max(dot(n,uSun),0.);vec3 F0=mix(vec3(.04),alb,metal);vec3 c=alb*(1.-metal)*(uSunCol*nl*vis/PI*3.1+ambient(n)*ao);
  if(uE[5]>.5){vec3 h=normalize(v+uSun);float a=rough*rough,nh=max(dot(n,h),0.),nv=max(dot(n,v),.02),vh=max(dot(v,h),0.);float d=nh*nh*(a*a-1.)+1.;float D=a*a/(PI*d*d);
    float k=(rough+1.)*(rough+1.)/8.;float Vv=1./(4.*(nl*(1.-k)+k)*(nv*(1.-k)+k));vec3 F=F0+(1.-F0)*pow(1.-vh,5.);c+=uSunCol*nl*vis*min(D*Vv,40.)*F;
    vec3 Fr=F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-nv,5.);vec3 r=reflect(-v,n);c+=skyAt(r,rough*6.5)*Fr*ao;}
  return c; }
`;
export const chunks = { SHADOW: SHADOW0, LIGHT: LIGHT0 };
export const common = () => COMMON.replace('/*SHADOW*/', chunks.SHADOW).replace('/*LIGHT*/', chunks.LIGHT);
export function mat(o) {
  // 화면 전체를 도는 처리(depthTest: false)가 아니면 장면 재질이다. 더하는 빛은 눌린 만큼 배경을 덜어 합이 넘치지 않게 한다.
  if (o.depthTest !== false) o = { ...o, fragmentShader: o.fragmentShader.replace('void main(){', 'void shade0(){') + `\nvoid main(){shade0();O.rgb=enc(O.rgb);${o.blending === THREE.CustomBlending && o.blendSrc === THREE.OneFactor ? 'O.a=max(O.a,uKt*mx3(O.rgb));' : ''}}` };
  const c = common(), strip = c.replace(/^[^\n]*\n(?=precision)/, '');
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, ...o, uniforms: { ...U, ...(o.uniforms || {}) }, vertexShader: COMMON.replace('/*SHADOW*/', '').replace('/*LIGHT*/', '') + o.vertexShader, fragmentShader: strip + 'layout(location=0) out vec4 O;\n' + o.fragmentShader });
}
