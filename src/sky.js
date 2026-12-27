import * as THREE from 'three';
import { U, mat } from './glsl.js';
export const quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0], 3)));
quad.frustumCulled = false; const qs = new THREE.Scene(), qc = new THREE.Camera(); qs.add(quad);
export function pass(r, m, rt, layer) { quad.material = m; r.setRenderTarget(rt, layer); r.render(qs, qc); }
export const QV = 'out vec2 vUv; void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const SCAT = /* glsl */`
const vec3 BR=vec3(5.8,13.5,33.1)*1e-6; const float BM=7e-6; const float RE=6360e3,RA=6420e3;
vec2 opt(vec3 p,vec3 d){float b=dot(p,d),c=dot(p,p)-RA*RA;float t=-b+sqrt(max(b*b-c,0.));vec2 o=vec2(0.);for(int i=0;i<6;i++){float h=length(p+d*t*(float(i)+.5)/6.)-RE;h=max(h,0.);o+=exp(-h/vec2(8000.,1200.));}return o*t/6.;}
vec3 scatter(vec3 d){ vec3 o=vec3(0,RE+300.,0);float b=dot(o,d);float t=-b+sqrt(b*b-dot(o,o)+RA*RA);float ds=t/20.;vec2 od=vec2(0.);vec3 R=vec3(0),M=vec3(0);
  for(int i=0;i<20;i++){vec3 p=o+d*ds*(float(i)+.5);float h=max(length(p)-RE,0.);vec2 q=exp(-h/vec2(8000.,1200.))*ds;od+=q;vec2 l=opt(p,uSun);vec3 T=exp(-BR*(od.x+l.x)-BM*1.1*(od.y+l.y)-vec3(.65,1.88,.085)*1e-6*(od.x+l.x)*.5);R+=T*q.x;M+=T*q.y;}
  float m=dot(d,uSun),g=.78;float pr=3./(16.*PI)*(1.+m*m),pm=3./(8.*PI)*((1.-g*g)*(1.+m*m))/((2.+g*g)*pow(1.+g*g-2.*g*m,1.5));
  return 15.*(R*BR*pr+M*BM*pm)+15.*.045*R*BR; }
`;
export const skyRT = new THREE.WebGLRenderTarget(512, 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, depthBuffer: false });
let m1; export const skyCam = new THREE.PerspectiveCamera();
export function renderSky(r) {
  m1 ||= mat({ depthTest: false, depthWrite: false, vertexShader: QV, fragmentShader: SCAT + /* glsl */`in vec2 vUv;
  void main(){ float a=(vUv.x-.5)*2.*PI,e=(vUv.y-.5)*2.;e=sign(e)*e*e*PI*.5;vec3 d=vec3(sin(a)*cos(e),sin(e),-cos(a)*cos(e));
    if(uE[4]<.5){O=vec4(d.y>0.?mix(vec3(.62,.82,.98),vec3(.2,.5,.92),sqrt(d.y)):vec3(.2,.42,.12),1.);return;}
    vec3 c=scatter(normalize(vec3(d.x,abs(d.y)+.004,d.z)));
    float du=uDusk;c=mix(c,c*vec3(1.15,.86,1.02)+vec3(.05,.018,.03)*exp(-abs(d.y)*3.),du); c=min(c,vec3(6.));
    if(d.y<0.)c=mix(c*.75,mix(vec3(.062,.068,.046),vec3(.05,.04,.045),du)*(uSunCol*max(uSun.y,.12)*1.1+.25),smoothstep(0.,-.12,d.y));
    O=vec4(c,1.);}` });
  U.uSky.value = null; pass(r, m1, skyRT); U.uSky.value = skyRT.texture;
}
export function dome() {
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0], 3));
  const m = mat({ depthWrite: false, depthFunc: THREE.LessEqualDepth, vertexShader: `out vec3 vD; void main(){vec4 p=inverse(projectionMatrix)*vec4(position.xy,1.,1.);vD=inverse(mat3(viewMatrix))*(p.xyz/p.w);gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader: /* glsl */`in vec3 vD; void main(){vec3 d=normalize(vD);vec3 c=skyAt(d,0.);
    if(uE[4]>.5){ if(d.y>.0){vec2 p=d.xz/(d.y+.12);p.y-=uTime*.004;vec2 q=mat2(.9,.43,-.43,.9)*p;float w=fbm(q*vec2(.55,1.9)+fbm(q*1.3)*1.4),f=smoothstep(.46,.86,w)*smoothstep(.015,.2,d.y);
        float mu=dot(d,uSun);c=mix(c,skyAt(normalize(vec3(d.x,.12,d.z)),3.)*.75+uSunCol*(.13+.5*pow(max(mu,0.),24.)),f*.62);}
      float m=dot(d,uSun);c+=uSunCol*(smoothstep(.99988,.99996,m)*34.+pow(max(m,0.),1400.)*2.2)*step(-.01,d.y);
    } else { // 장난감 하늘: 둥근 구름
      if(d.y>.02){vec2 p=d.xz/(d.y+.25)*2.2;vec2 i=floor(p);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 k=i+vec2(x,y);vec2 r=h22(k);if(r.x>.45)continue;vec2 o=p-k-.5-(r-.5)*.4;float s=min(min(length(o)-.16,length(o-vec2(.17,.02))-.11),length(o+vec2(.17,-.02))-.12);c=mix(c,vec3(1.),smoothstep(.01,-.01,s));}}}
    O=vec4(c,1.);}` });
  const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 5; return q;
}
// 해가 공기를 지나며 붉어지는 정도(자바스크립트에서 계산)
export function sunColor(dir, out, toy) { if (toy) return out.setRGB(1, 1, 1);
  const m = 1 / (dir[1] + .15 * Math.pow(93.885 - Math.acos(dir[1]) * 57.2958, -1.253)); const T = (b, z) => Math.exp(-(b * 8000 * 1.15 + 7e-6 * 1.1 * 1200 * 2 + z) * m);
  return out.setRGB(1.18 * T(5.8e-6, .005), 1.12 * T(13.5e-6, .014), 1.05 * T(33.1e-6, .001)).multiplyScalar(1.5); }
