// 그래픽 기법 12개를 단계별로 끼운다.
import { FRAG } from './terrain.js'; import { JETFRAG } from './jets.js'; import { CITYFRAG } from './citybuild.js'; import { makeTextures } from './textures.js';
import { NOISE } from './glsl.js'; import { MAP as PICKED } from './course.js';
const SNOW = PICKED === 3 ? '.24,.46' : '.60,.74'; // 구름바다의 봉우리는 가파른 면에도 눈이 붙는다
/* ───────── 1단계 재질: 절차적 노이즈 · 노멀 매핑 · 러프니스 맵 ───────── */
const BUMP = /* glsl */`vec3 bumpN(vec3 n,vec3 p,float h){vec3 a=dFdx(p),b=dFdy(p);float x=dFdx(h),y=dFdy(h);vec3 r1=cross(b,n),r2=cross(n,a);float det=dot(a,r1);vec3 g=sign(det)*(x*r1+y*r2);return normalize(abs(det)*n-g+1e-9*n);}\n`;
FRAG.ground = /* glsl */`
struct Gr{vec3 c;vec3 n;float r;float ao;float sss;float wet;};
struct Ly{vec4 c;vec4 n;};
Ly ly(vec2 u,float l,vec2 dx,vec2 dy){Ly o;vec2 v=mat2(.84,.54,-.54,.84)*u*.213+.37;mat2 R=mat2(.84,.54,-.54,.84)*.213;o.c=mix(textureGrad(uTexC,vec3(u,l),dx,dy),textureGrad(uTexC,vec3(v,l),R*dx,R*dy),.42);o.n=mix(textureGrad(uTexN,vec3(u,l),dx,dy),textureGrad(uTexN,vec3(v,l),R*dx,R*dy),.42);o.c.rgb*=o.c.rgb;o.n.xy=o.n.xy*2.-1.;return o;}
Gr ground(vec3 p,vec3 N,float d,vec4 nm){ Gr g; g.n=N;g.r=.9;g.ao=1.;g.sss=0.;g.wet=0.;
  if(uE[3]<.5){g.c=vec3(.09,.45,.07);if(nm.a>.5&&abs(p.x)<1400.)g.c=vec3(.05,.3,.6);if(p.y<2.)g.c=vec3(.1,.35,.1);return g;}
  float s=N.y,k=fbm(p.xz*.0075),k2=vn(p.xz*.031+7.);
  float a0=smoothstep(.70,.82,s+(k-.5)*.22);                                    // 완만한 곳
  float wf=a0*(abs(p.x)<1500.?smoothstep(.12,.75,textureLod(uForest,vec2(p.x/3072.+.5,-p.z/12288.),0.).r+(k2-.5)*.25):smoothstep(.40,.62,k)*smoothstep(450.,380.,p.y+k*60.));     // 숲 바닥
  float wt=smoothstep(.60,.72,s+(k2-.5)*.1)*smoothstep(.90,.78,s)*smoothstep(.36,.6,nm.z*.6+k*.55); // 바위 밑 돌밭
  float ws=smoothstep(520.,690.,p.y+(k-.5)*260.)*smoothstep(${SNOW},s+(k2-.5)*.12);
  float shore=(1.-smoothstep(2.,9.,p.y+k2*3.))+smoothstep(.12,.36,nm.a)*(1.-smoothstep(.44,.5,nm.a));
  float w[5];w[0]=a0*(1.-wf);w[1]=1.-a0;w[2]=max(wt*.9,clamp(shore,0.,1.));w[3]=wf;w[4]=ws*1.6;
  if(uG[1]<.5){ // 노이즈 그림 없이 고른 색만
    g.c=(vec3(.17,.21,.05)*w[0]+vec3(.21,.2,.19)*w[1]+vec3(.23,.21,.19)*w[2]+vec3(.06,.07,.025)*w[3]+vec3(.8,.85,.92)*w[4])/(w[0]+w[1]+w[2]+w[3]+w[4]);
    if(nm.a>.5){g.c=vec3(.012,.05,.05);g.r=.12;g.wet=1.;}return g;}
  vec2 ux=dFdx(p.xz),uy=dFdy(p.xz);vec2 zx=dFdx(p.zy),zy=dFdy(p.zy),xx=dFdx(p.xy),xy=dFdy(p.xy);
  float top=0.;float hh[5];Ly L[5];
  for(int i=0;i<5;i++){hh[i]=-1.;if(w[i]<.01)continue;float l=float(i),t=i==0?1./26.:i==1?1./58.:i==2?1./24.:i==3?1./28.:1./46.;
    if(i==1){vec3 b=pow(abs(N),vec3(4.));b/=b.x+b.y+b.z;L[i].c=vec4(0.);L[i].n=vec4(0.);vec3 nn=vec3(0.);
      if(b.x>.02){Ly q=ly(p.zy*t,l,zx*t,zy*t);L[i].c+=q.c*b.x;nn+=vec3(0.,q.n.y,q.n.x)*b.x;L[i].n.zw+=q.n.zw*b.x;}
      if(b.z>.02){Ly q=ly(p.xy*t,l,xx*t,xy*t);L[i].c+=q.c*b.z;nn+=vec3(q.n.x,q.n.y,0.)*b.z;L[i].n.zw+=q.n.zw*b.z;}
      if(b.y>.02){Ly q=ly(p.xz*t,l,ux*t,uy*t);L[i].c+=q.c*b.y;nn+=vec3(q.n.x,0.,q.n.y)*b.y;L[i].n.zw+=q.n.zw*b.y;}
      // 큰 바위 결: 멀리서도 절벽이 천처럼 보이지 않게
      float T=1./410.;vec4 mz=textureGrad(uTexN,vec3(p.zy*T,1.),zx*T,zy*T),mx=textureGrad(uTexN,vec3(p.xy*T,1.),xx*T,xy*T);mz.xy=mz.xy*2.-1.;mx.xy=mx.xy*2.-1.;float bx=b.x/(b.x+b.z+.001);nn+=(vec3(0.,mz.y,mz.x)*bx+vec3(mx.x,mx.y,0.)*(1.-bx))*.85;float mo=mix(mx.w,mz.w,bx);L[i].c.rgb*=mix(.55,1.15,mo);
      L[i].c.rgb*=.8+.4*vn(vec2(p.y*.055+k*5.,k2*2.));${MAP === 2 ? 'L[i].c.rgb*=mix(vec3(1.75,1.12,.74),vec3(1.62,1.36,1.06),smoothstep(.35,.65,vn(vec2(p.y*.021+k*1.5,3.))));' : ''}g.n=nn;}
    else L[i]=ly(p.xz*t,l,ux*t,uy*t);
    hh[i]=w[i]+L[i].c.a*.55;top=max(top,hh[i]);}
  vec3 c=vec3(0.),nn=vec3(0.);float r=0.,ao=0.,q=0.;vec3 rockN=g.n;
  for(int i=0;i<5;i++){if(hh[i]<0.)continue;float b=max(hh[i]-top+.16,0.);q+=b;c+=L[i].c.rgb*b;r+=L[i].n.z*b;ao+=L[i].n.w*b;nn+=(i==1?rockN:vec3(L[i].n.x,0.,L[i].n.y)*(i==4?.5:1.))*b;}
  c/=q;r/=q;ao/=q;nn/=q;g.sss=w[0]*(1.-ws)*step(w[2],.5);
  g.c=c*(.78+.5*k)*mix(vec3(1.),vec3(1.08,1.,.82),k2*.6);
  float fd=smoothstep(3600.,500.,d);
  g.n=uG[2]>.5?normalize(N+nn*mix(.35,1.,fd)*(uG[2]>.5?1.05:0.)):N; g.ao=mix(1.,ao,mix(.5,1.,fd)); g.r=uG[3]>.5?r:.85;
  float wet=(1.-smoothstep(.4,2.6,p.y))+smoothstep(.36,.47,nm.a);wet=clamp(wet,0.,1.);g.c*=mix(1.,.45,wet);if(uG[3]>.5)g.r=mix(g.r,.28,wet);
  if(nm.a>.5){ g.wet=1.;float dp=smoothstep(.5,.62,nm.a);vec2 f=p.xz*.35+vec2(0.,-uTime*2.2);float wv=vn(f*vec2(1.6,.7));g.c=mix(vec3(.10,.12,.075),vec3(.012,.055,.05),dp);g.r=.09;g.ao=1.;vec2 e=vec2(vn(f+vec2(.4,0.))-vn(f-vec2(.4,0.)),vn(f+vec2(0.,.4))-vn(f-vec2(0.,.4)));g.n=normalize(vec3(-e.x*.12*uG[2]*fd,1.,-e.y*.12*uG[2]*fd));g.c+=.16*smoothstep(.8,.93,wv)*(1.-dp);g.sss=0.; }
  return g; }
`;
JETFRAG.surf = BUMP + /* glsl */`
void surf(inout vec3 a,inout vec3 n,inout float r,inout float m,inout float ao){ int id=int(vM+.5); if(id==3||id==7)return; vec3 L=vL,A=abs(vLN); vec2 u=A.y>.55?L.xz:A.x>.5?L.yz:L.xy; float lodk=clamp(1.-length(fwidth(L))*9.,0.,1.);
  if(id==2){ float f=smoothstep(.05,.02,abs(abs(fract(L.z*.42)-.5)-.48))*lodk;a=mix(a,vec3(.1),f);r=mix(r,.5,f);return; }
  // 외판: 줄마다 어긋난 이음매, 나사, 점검창
  float row=floor(u.y/1.15);vec2 g=vec2(u.x/(.8+.5*h11(row+uId*7.))+h11(row*3.1)*3.,u.y/1.15);vec2 f=fract(g),ci=floor(g);float ph=h12(ci+uId*13.);vec2 e=min(f,1.-f)*vec2(.95,1.15);float w=.012;float gv=1.-smoothstep(w,w+.014,min(e.x,e.y));
  float sub=step(.62,ph);vec2 b=abs(f-.5)-vec2(.2,.17);float bd=abs(max(b.x,b.y));gv=max(gv,sub*(1.-smoothstep(.012,.028,bd)));
  vec2 rv=fract(u*9.)-.5;float riv=smoothstep(.12,.06,length(rv))*step(min(e.x,e.y),.085)*step(.03,min(e.x,e.y));
  float grime=fbm(vec2(u.x*2.6,L.z*.42)+uId*9.),st=vn(vec2(u.x*13.,L.z*.55+uId*5.));
  if(uG[1]>.5){a*=.9+.16*(ph-.5)*(1.-uDull);a*=mix(1.,.58,smoothstep(.45,.78,grime)*smoothstep(.35,.8,st)*(id==1?1.:.85));a*=1.-.62*gv*lodk;float wear=smoothstep(.66,.74,fbm(u*5.+uId))*smoothstep(.08,.0,min(e.x,e.y))*lodk;a=mix(a,vec3(.5,.5,.48),wear*(1.-uDull)*.6);
    if(id==1){float he=smoothstep(6.8,8.6,L.z);a=mix(a,mix(vec3(.12,.1,.16),vec3(.2,.12,.06),vn(vec2(L.z*7.,1.))),he*.7);} }
  if(uG[2]>.5&&id!=1)n=bumpN(n,vP,(-gv*.016+riv*.006+(ph-.5)*.002)*lodk);
  if(uG[3]>.5)r=clamp(r+(ph-.5)*.18+(grime-.5)*.34+gv*.3,.2,.9);
  ao*=1.-.4*gv*lodk; }
`;
CITYFRAG.surf = BUMP + /* glsl */`
void bump(inout vec3 n,inout float r,inout float ao,vec2 uv,vec3 t,float fam,float d){ float k=clamp(1.-d/420.,0.,1.);if(k<=0.)return; float h;
  if(fam>.5&&fam<1.5){vec2 b=uv/vec2(.52,.2);b.x+=.5*mod(floor(b.y),2.);vec2 f=fract(b);float mo=min(min(f.x,1.-f.x)*.52,min(f.y,1.-f.y)*.2);float aa=length(fwidth(uv));k*=clamp(1.-aa*7.,0.,1.);h=smoothstep(0.,.02,mo)*.02+h12(floor(b))*.008;if(uG[3]>.5)r=mix(r,.72+.25*h12(floor(b)),k);}
  else{vec2 b=uv/vec2(2.125,1.1875),f=fract(b);float mo=min(min(f.x,1.-f.x)*2.1,min(f.y,1.-f.y)*1.19);h=smoothstep(0.,.035,mo)*.03+fbm(uv*3.)*.012;if(uG[3]>.5)r=mix(r,(fam<.5?.32:.5)+.35*fbm(uv*1.3)+.1*h12(floor(b)),k);}
  if(uG[2]>.5)n=bumpN(n,vP,h*k); }
`;

/* ───────── 2단계 빛과 그림자: AO · 부드러운 태양 그림자 · SSS · 프레넬 림 ───────── */
import * as THREE from 'three'; import { chunks, U, mat, common } from './glsl.js'; import { TREEFRAG, TREEV, TREEP, treeChunks } from './trees.js'; import { gfx, on } from './switches.js'; import { POST, DEPTH } from './post.js'; import { pass, QV } from './sky.js'; import { BODYV } from './jets.js'; import { landAux } from './terrain.js';
// 5. 산 그늘(지도) + 가까운 물체의 그림자 지도 두 장. 흩뿌린 여덟 점으로 가장자리를 번지게 한다.
chunks.SHADOW = /* glsl */`
float cas(sampler2DShadow m,mat4 M,vec3 p,float rad,out float in0){vec4 q=M*vec4(p,1.);vec3 u=q.xyz*.5+.5;vec2 b=min(u.xy,1.-u.xy);in0=u.z<1.?smoothstep(0.,.06,min(b.x,b.y)):0.;if(in0<=0.)return 1.;
  float a=ign(gl_FragCoord.xy)*6.283,s=0.;for(int i=0;i<8;i++){float r=sqrt((float(i)+.5)/8.)*rad,t=float(i)*2.39996+a;s+=texture(m,vec3(u.xy+vec2(cos(t),sin(t))*r,u.z));}return s/8.;}
float sunVis(vec3 p,vec3 n){float s=uE[6]>.5?shade(p):1.;if(uG[5]<.5)return s;float a,b;vec3 q=p+n*.12;float c0=cas(uSh0,uShM0,q,.0016,a);float c1=a<1.?cas(uSh1,uShM1,p+n*.7,.0011,b):1.;if(a>=1.)b=0.;return s*mix(mix(1.,c1,b),c0,a);}
`;
// 6. 얇은 잎과 눈은 빛이 뚫고 나온다. sss = 얼마나 비치는지
chunks.LIGHT = chunks.LIGHT.replace('return c; }', /* glsl */`
  if(uG[6]>.5&&sss>0.){float back=pow(max(dot(-v,uSun),0.),3.);float wrap=max((dot(n,uSun)+.55)/1.55,0.)-nl*.8;vec3 tint=pow(max(alb,vec3(1e-3)),vec3(.72))*vec3(1.05,1.12,.55);c+=uSunCol*vis*sss*tint*(max(wrap,0.)*.42+back*(1.15-.5*nl));}
  return c; }
// 9. 프레넬 림: 기체 가장자리에만 하늘빛과 역광을 얹는다
vec3 rim(vec3 n,vec3 v,float vis,float k){float f=pow(1.-max(dot(n,v),0.),3.2);vec3 s=skyAt(normalize(n+vec3(0.,.25,0.)),4.);return (s*.9+uSunCol*vis*.55*pow(max(dot(-v,uSun)*.5+.5,0.),3.))*f*k*.5*uG[9];}
`);
TREEFRAG.body = /* glsl */`vec3 a=uG[1]>.5?mix(vec3(.018,.038,.012),vec3(.062,.098,.026),vT*(.5+.5*h12(floor(gl_FragCoord.xy*.5)+.5)*.6+.2))*(.7+.6*vR):vec3(.04,.075,.02);float d0=length(cameraPosition-vP);n=normalize(n+(vec3(vn3(vP*2.3),vn3(vP*2.3+9.),vn3(vP*2.3+19.))-.5)*1.3*uG[2]*smoothstep(500.,120.,d0));
 vec3 c=lit(a,n,v,uG[3]>.5?.78+.2*vR:.95,0.,uG[4]>.5?mix(.18,1.,vT*vT):.8,sunVis(vP,n),vT*.75);`;
FRAG.main0 = FRAG.main; FRAG.main = FRAG.main.replace('vec3 c=lit(', /* glsl */`if(uG[4]>.5){float bake=texture(uNearA,nuv(p.xz)).r;g.ao*=mix(bake,1.,k);g.ao*=1.-.35*texture(uForest,vec2(p.x/3072.+.5,-p.z/12288.)).r*(1.-k);} vec3 c=lit(`);
JETFRAG.extra = 'c+=rim(n,v,sunVis(vP,n),id==3?0.:id==2?1.4:1.);';
// 지형 AO: 여덟 방향으로 하늘이 얼마나 가려지는지 미리 재 둔다(시작할 때 GPU로 한 번)
function bakeAO(r) { const rt = new THREE.WebGLRenderTarget(512, 2048, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapT: THREE.RepeatWrapping });
  const m = mat({ depthTest: false, depthWrite: false, vertexShader: QV, fragmentShader: `in vec2 vUv;void main(){vec2 p=vec2((vUv.x-.5)*3072.,-vUv.y*12288.);float h=landH(p)+1.,s=0.;for(int a=0;a<12;a++){float t=float(a)*.5236;vec2 d=vec2(cos(t),sin(t));float m=0.;for(int i=1;i<14;i++){float l=5.*pow(1.38,float(i));m=max(m,(landH(p+d*l)-h)/l);}s+=1.-m/sqrt(1.+m*m);}O=vec4(vec3(pow(s/12.,1.35)),1.);}` }); U.uNearA.value = null; pass(r, m, rt); U.uNearA.value = rt.texture; return rt; }
// 4. 화면 공간 AO: 반 해상도로 재고, 깊이가 다른 곳은 섞지 않으며 키운다
const AO = { rt: null, rt2: null, u: { uAO: { value: null } } };
POST.resizers = [(w, h) => { for (const k of ['rt', 'rt2']) { AO[k]?.dispose(); AO[k] = new THREE.WebGLRenderTarget(w >> 1, h >> 1, { depthBuffer: false, format: THREE.RGFormat, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); } }]; POST.resize = (w, h) => POST.resizers.forEach(f => f(w, h));
let aoM, aoB; const bd = { value: new THREE.Vector2() };
const WHITE = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); WHITE.needsUpdate = true;
POST.pre.push((r, cam, D) => { if (!gfx(4) || !Q.ao) { AO.u.uAO.value = WHITE; return; } const P = `in vec2 vUv;uniform sampler2D uDep,uSrc;uniform mat4 uInvP,uInvV;uniform vec2 uD;` + DEPTH + `vec3 vp(vec2 u){vec4 p=uInvP*vec4(vec3(u,textureLod(uDep,u,0.).r)*2.-1.,1.);return p.xyz/p.w;}`;
  aoM ||= mat({ depthTest: false, depthWrite: false, uniforms: { ...D }, vertexShader: QV, fragmentShader: P + /* glsl */`void main(){vec3 p=vp(vUv);float z=-p.z;if(z>1500.){O=vec4(1.,z,0.,1.);return;}vec2 e=1.5/uRes;vec3 a=vp(vUv+vec2(e.x,0.))-p,b=p-vp(vUv-vec2(e.x,0.)),c=vp(vUv+vec2(0.,e.y))-p,d=p-vp(vUv-vec2(0.,e.y));vec3 n=cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d);n/=max(length(n),1e-7);
   float R=mix(.9,9.,smoothstep(20.,260.,z)),s=0.,rp=min(R/z*uRes.y*.8/uRes.y,.12),j=ign(gl_FragCoord.xy);for(int i=0;i<12;i++){float t=(float(i)+j)*2.39996,q=(float(i)+.6)/12.;vec2 o=vec2(cos(t)*uRes.y/uRes.x,sin(t))*q*rp;vec3 w=vp(vUv+o)-p;float l=dot(w,w);s+=max(dot(w,n)-.012*z*.12-.02,0.)/(l+.02*R*R)*smoothstep(R*R*2.2,R*R*.3,l)*R;}
   float k=clamp(1.-s/12.*1.55,0.,1.);if(!(k>=0.&&k<=1.))k=1.;O=vec4(mix(k,1.,smoothstep(700.,1500.,z)),z,0.,1.);}` });
  aoB ||= mat({ depthTest: false, depthWrite: false, uniforms: { ...D, uSrc: { value: null }, uD: bd }, vertexShader: QV, fragmentShader: P + `void main(){vec2 c=texture(uSrc,vUv).rg;float s=0.,w=0.;for(int i=-3;i<=3;i++){vec2 q=texture(uSrc,vUv+uD*float(i)).rg;float k=exp(-float(i*i)*.16)*max(0.,1.-abs(q.g-c.g)/(c.g*.03+.2));s+=q.r*k;w+=k;}O=vec4(s/max(w,1e-4),c.g,0.,1.);}` });
  pass(r, aoM, AO.rt); for (const [s, d, x, y] of [[AO.rt, AO.rt2, 1, 0], [AO.rt2, AO.rt, 0, 1]]) { aoB.uniforms.uSrc.value = s.texture; bd.value.set(x / s.width, y / s.height); pass(r, aoB, d); } AO.u.uAO.value = AO.rt.texture; });
Object.assign(POST.uniforms, AO.u); POST.decl += `uniform sampler2D uAO;`;
POST.apply += `{float z=textureLod(uDep,vUv,0.).r;if(uG[4]>.5&&z<1.){float a=texture(uAO,vUv).r;float l=dot(c,vec3(.3,.6,.1));c*=mix(a,1.,smoothstep(.5,2.6,l)*.85);}}`;
// 그림자 지도: 가까운 곳(120m)과 먼 곳(560m)
const sh = { s: new THREE.Scene(), c: [], rt: [] };
function initShadow(ctx) { for (const [i, n] of [[0, Q.shadow], [1, Q.shadow]]) { const d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; const rt = new THREE.WebGLRenderTarget(n, n, { depthTexture: d, colorSpace: THREE.NoColorSpace, format: THREE.RedFormat }); sh.rt.push(rt); sh.c.push(new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 3000)); U['uSh' + i].value = d; ctx.r.setRenderTarget(rt); ctx.r.clear(); }
  const fs = `void main(){O=vec4(1.);}`, jm = mat({ side: THREE.DoubleSide, vertexShader: BODYV, fragmentShader: fs }); sh.jets = ctx.casters.map(o => { const m = new THREE.Mesh(o.geometry, jm); m.frustumCulled = false; m.matrixAutoUpdate = false; m.userData.o = o; sh.s.add(m); return m; });
  const base = mat({ side: THREE.DoubleSide, uniforms: { uOff: { value: 0 } }, vertexShader: TREEV + TREEP + `void main(){gl_Position=projectionMatrix*viewMatrix*vec4(tp(),1.);}`, fragmentShader: fs });
  sh.trees = treeChunks.map(o => { const m = new THREE.Mesh(o.userData.gF, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, vertexShader: base.vertexShader, fragmentShader: base.fragmentShader })); m.material.uniforms = { ...U, uOff: o.material.uniforms.uOff }; m.frustumCulled = false; m.userData.o = o; sh.s.add(m); return m; });
  for (const o of archMeshes) { const m = new THREE.Mesh(o.geometry, mat({ side: THREE.DoubleSide, vertexShader: `void main(){gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`, fragmentShader: fs })); m.frustumCulled = false; m.userData.a = o; sh.s.add(m); (sh.arch ||= []).push(m); } if (!ctx.city) return; const sm = ctx.city.mat, M = mat({ vertexShader: sm.vertexShader.slice(sm.vertexShader.lastIndexOf('in vec4 aI')), fragmentShader: fs }); sh.bush = ctx.city.bushes.map(o => { const m = new THREE.Mesh(o.userData.gF, M); m.frustumCulled = false; m.matrixAutoUpdate = false; m.userData.o = o; sh.s.add(m); return m; }); }
const v = new THREE.Vector3(), f = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), bm = new THREE.Matrix4();
function renderShadow(ctx) { if (!gfx(5)) return; const { r, cam } = ctx; cam.getWorldDirection(f); f.y = 0; f.normalize(); const S = U.uSun.value; let i = 0; const keep = [U.uSh0.value, U.uSh1.value]; U.uSh0.value = U.uSh1.value = null;
  for (const m of sh.jets) { m.matrix.copy(m.userData.o.matrixWorld); m.matrixWorld.copy(m.matrix); } for (const m of sh.arch || []) { m.position.copy(m.userData.a.position); m.visible = m.userData.a.visible; } const town = sh.bush && on(10) && sh.bush[0].userData.o.parent.visible; if (town) for (const m of sh.bush) { m.matrix.copy(m.userData.o.matrixWorld); m.matrixWorld.copy(m.matrix); }
  for (const [R, ah] of [[70, 58], [560, 470]]) { const c = sh.c[i]; if (i && ctx.fr % Q.far && !ctx.fresh) { i++; continue; } c.left = c.bottom = -R; c.right = c.top = R; c.updateProjectionMatrix(); v.copy(cam.position).addScaledVector(f, ah); if (i) v.y -= 70; c.position.copy(v).addScaledVector(S, 1300); c.up.copy(up); c.lookAt(v); c.updateMatrixWorld(); // 그림자가 떨리지 않게 한 칸 단위로 움직인다
    const t = 2 * R / Q.shadow, q = v.clone().applyMatrix4(bm.copy(c.matrixWorld).setPosition(0, 0, 0).invert()); const dx = q.x - Math.round(q.x / t) * t, dy = q.y - Math.round(q.y / t) * t; c.position.addScaledVector(new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 0), -dx).addScaledVector(new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 1), -dy); c.updateMatrixWorld();
    for (const m of sh.trees) { const u = m.userData.o.userData; m.visible = on(3) && u.d < (i ? PHONE ? 900 : 1150 : 330); } for (const m of sh.bush || []) m.visible = town && m.userData.o.userData.d < (i ? PHONE ? 0 : 1150 : 260); sh.jets.forEach(m => m.visible = m.userData.o.visible && (function up(o) { return !o || o.visible && up(o.parent); })(m.userData.o.parent)); r.setRenderTarget(sh.rt[i]); r.clear(); r.render(sh.s, c); U['uShM' + i].value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); i++; }
  U.uSh0.value = keep[0]; U.uSh1.value = keep[1]; }
/* ───────── 3단계 물과 반사: 평면 반사 · 코스틱 ───────── */
import { Q, PHONE } from './profile.js'; import { WATER } from './water.js'; import { MAP, wrap } from './course.js'; import { archMeshes } from './arches.js'; import { wfcGroup } from './city.js'; import { jets } from './sim.js'; import { cullTrees } from './trees.js';
const RF = { rt: null, cam: new THREE.PerspectiveCamera(), u: { uRefl: { value: null }, uReflOn: { value: 0 } } }; WATER.uniforms = RF.u; WATER.decl = 'uniform sampler2D uRefl;uniform float uReflOn;';
WATER.refl = /* glsl */`float rk=mix(1.,3.4,smoothstep(80.,3000.,d));vec3 rf=skyAt(normalize(vec3(r.x,abs(r.y),r.z)),1.);
  if(uG[7]>.5&&uReflOn>.5){vec2 q=gl_FragCoord.xy/uRes;q.y=1.-q.y;q+=vec2(w.x*.55,-abs(w.y)*.9-w.y*.4)*mix(1.,.35,smoothstep(100.,2500.,d))*uG[2];vec3 a=textureLod(uRefl,clamp(q,.002,.998),rk-1.).rgb,b=textureLod(uRefl,clamp(q+vec2(0.,.012*rk*.4),.002,.998),rk-.5).rgb;rf=mix(dec(a),dec(b),.4);}`;
// 8. 코스틱: 얕은 바닥에서만. 물결이 모은 빛무늬를 굴절된 자리에 얹고 깊이만큼 붉은빛부터 잃는다
WATER.bed = /* glsl */`vec3 T=exp(-dep*(1./max(v.y,.25)+1.)*vec3(.34,.075,.055));vec2 bp=vP.xz-v.xz/max(v.y,.3)*dep*.75+w*dep*1.2;vec3 sand=vec3(.36,.31,.22)*(.7+.5*vn(bp*.35))*mix(1.,.6,vn(bp*.06));
  if(uG[8]>.5&&dep<14.&&d<1600.){float s=.11,c0=0.;vec2 q=bp*s;for(int i=0;i<2;i++){float t=uTime*(.55+.2*float(i));vec2 a=q+vec2(vn(q*1.3+t),vn(q*1.3+9.-t))*.9;float n=1.-abs(vn(a*1.7+t*.4)*2.-1.);c0+=pow(n,9.);q=q*1.7+4.;}sand*=1.+(c0*2.9-.55)*smoothstep(0.,1.2,dep)*exp(-dep*.16)*vis*smoothstep(1600.,500.,d);}
  vec3 bed=mix(vec3(.010,.042,.046),sand,T);`;
// 강에는 넣지 않는다: 비행 높이에서 화면의 0.2%만 바뀌어 비용만 든다.
POST.resizers.push((w, h) => { RF.rt?.dispose(); RF.rt = new THREE.WebGLRenderTarget(Math.max(8, w >> Math.max(1, Q.refl)), Math.max(8, h >> Math.max(1, Q.refl)), { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); });
const flip = new THREE.Matrix4().makeScale(1, -1, 1);
function renderReflection(ctx) { const s = wrap(jets[0].s), need = gfx(7) && on(5) && Q.refl > 0 && (ctx.warm || !ctx.down) && (MAP === 2 || MAP === 1 && (ctx.warm || (s > 2500 && s < 5720) || (s > 8300 && s < 10800))); RF.u.uReflOn.value = need ? 1 : 0; if (!need) return; ctx.warm = false; const { r, cam } = ctx, c = RF.cam; // 수면이 보이는 구간에서만, 절반 해상도로
  c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; c.matrixWorld.copy(flip).multiply(cam.matrixWorld).multiply(flip); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrixInverse.copy(cam.projectionMatrixInverse); c.position.setFromMatrixPosition(c.matrixWorld);
  U.uClipY.value = -.3; ctx.water.visible = false; RF.u.uRefl.value = null; cullTrees(c, PHONE ? 800 : 1500, 0); const town = PHONE && ctx.city && wfcGroup.visible; if (town) wfcGroup.visible = false; (ctx.thin || []).forEach(o => { o.userData.v = o.visible; o.visible = false; }); r.setRenderTarget(RF.rt); r.clear(); r.render(ctx.scene, c); RF.u.uRefl.value = RF.rt.texture; ctx.water.visible = true; if (town) wfcGroup.visible = true; (ctx.thin || []).forEach(o => o.visible = o.userData.v); U.uClipY.value = -1e5; }
/* ───────── 4단계 안개와 후처리: 볼류메트릭 포그 · 블룸 · ACES ───────── */
// 10. 화면의 1/3 크기로 안개 속을 걸으며, 해가 닿는 걸음마다 빛을 더한다. 산 그늘 지도가 빛줄기를 만든다.
const VF = { a: null, b: null, u: { uVol: { value: null } }, d: { value: new THREE.Vector2() } }; let vm, vb; const FN = { value: Q.fogN };
POST.resizers.push((w, h) => { for (const k of ['a', 'b']) { VF[k]?.dispose(); VF[k] = new THREE.WebGLRenderTarget(Math.ceil(w / Q.fog), Math.ceil(h / Q.fog), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); } });
POST.pre.push((r, cam, D) => { if (!gfx(10) || MAP === 3) return; const H = `in vec2 vUv;uniform sampler2D uDep,uSrc;uniform mat4 uInvP,uInvV;uniform vec2 uD;` + DEPTH;
  vm ||= mat({ depthTest: false, depthWrite: false, uniforms: { ...D, uN: FN }, vertexShader: QV, fragmentShader: H + /* glsl */`uniform int uN;
   float dens(vec3 p){float y=max(p.y,0.);float n=vn3(vec3(p.x*.0032,p.y*.007,p.z*.0032)+vec3(uTime*.02,0.,0.));return (exp(-y/95.)*1.15+exp(-y/420.)*.36)*(.45+1.1*n);}
   void main(){vec3 w=wpos(vUv,textureLod(uDep,vUv,0.).r),o=uInvV[3].xyz,d=w-o;float L=length(d);d/=L;L=min(L,4200.);float j=ign(gl_FragCoord.xy);vec3 s=vec3(0.);float T=1.;float mu=dot(d,uSun);
    float g=.74,ph=.18+.55*(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)*.25;vec3 sun=uSunCol*ph*1.35,amb=skyAt(vec3(0.,1.,0.),6.)*.32;float pt=0.;
    for(int i=0;i<uN;i++){float t=pow((float(i)+j)/float(uN),1.7)*L,dt=t-pt;pt=t;vec3 p=o+d*t;if(p.y<-2.)break;float k=dens(p)*uMist*3.1e-4;float v=uE[6]>.5?shade(p):.55;float a=1.-exp(-k*dt);s+=T*a*(sun*v+amb);T*=1.-a;}
    O=vec4(s,T);}` });
  vb ||= mat({ depthTest: false, depthWrite: false, uniforms: { ...D, uSrc: { value: null }, uD: VF.d }, vertexShader: QV, fragmentShader: H + `float ld(vec2 u){vec4 p=uInvP*vec4(0.,0.,textureLod(uDep,u,0.).r*2.-1.,1.);return min(-p.z/p.w,4200.);}void main(){float z=ld(vUv);vec4 s=vec4(0.);float w=0.;for(int i=-4;i<=4;i++){vec2 u=vUv+uD*float(i);float k=exp(-float(i*i)*.11)*max(1e-4,1.-abs(ld(u)-z)/(z*.12+4.));s+=texture(uSrc,u)*k;w+=k;}O=s/w;}` });
  FN.value = Q.fogN; pass(r, vm, VF.a); for (const [s, d, x, y] of [[VF.a, VF.b, 1, 0], [VF.b, VF.a, 0, 1]]) { vb.uniforms.uSrc.value = s.texture; VF.d.value.set(x / s.width, y / s.height); pass(r, vb, d); } VF.u.uVol.value = VF.a.texture; });
Object.assign(POST.uniforms, VF.u); POST.decl += `uniform sampler2D uVol;float ldz(vec2 u){vec4 p=uInvP*vec4(0.,0.,textureLod(uDep,u,0.).r*2.-1.,1.);return min(-p.z/p.w,4200.);}
vec4 upVol(vec2 u){vec2 S=vec2(textureSize(uVol,0)),q=u*S-.5,i=floor(q),f=q-i;float z=ldz(u);vec4 s=vec4(0.);float w=0.;for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 c=(i+vec2(x,y)+.5)/S;float k=(x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y)+.02;k*=1./(1.+pow(abs(ldz(c)-z)/(z*.04+1.5),2.));s+=textureLod(uVol,c,0.)*k;w+=k;}return s/max(w,1e-5);}`;
if (MAP !== 3) POST.apply += `if(uG[10]>.5){vec4 v=upVol(vUv);c=c*v.a+v.rgb;}`;
// 11. 블룸: 밝은 빛만 골라 점점 작은 그림으로 줄였다가 다시 키우며 번지게 한다
const BL = { rt: [], u: { uBloom: { value: null } } }; let bd1, bu1; const src = { value: null }, sz = { value: new THREE.Vector2() }, first = { value: 0 };
POST.resizers.push((w, h) => { BL.rt.forEach(t => t.dispose()); BL.rt = []; BL.n = Q.bloom; for (let k = 0; k < Q.bloom; k++) { w = Math.max(4, w >> 1); h = Math.max(4, h >> 1); BL.rt.push(new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })); } });
POST.pre.push((r, cam, D) => { if (!gfx(11)) return; const o = { depthTest: false, depthWrite: false, vertexShader: QV }, u = { uS: src, uZ: sz, uF: first };
  bd1 ||= mat({ ...o, uniforms: u, fragmentShader: `in vec2 vUv;uniform sampler2D uS;uniform vec2 uZ;uniform float uF;vec3 g(vec2 o){vec3 c=min(texture(uS,vUv+o*uZ).rgb,vec3(24.));if(uF>.5){float l=max(c.r,max(c.g,c.b))*uExposure;c*=smoothstep(1.05,3.2,l);c/=1.+.12*dot(c,vec3(.33));}return c;}void main(){vec3 c=g(vec2(0.))*.25+(g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.125+(g(vec2(-2.,0.))+g(vec2(2.,0.))+g(vec2(0.,-2.))+g(vec2(0.,2.)))*.0625;O=vec4(max(c,0.),1.);}` });
  bu1 ||= mat({ ...o, transparent: true, blending: THREE.AdditiveBlending, uniforms: u, fragmentShader: `in vec2 vUv;uniform sampler2D uS;uniform vec2 uZ;void main(){vec3 c=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)c+=texture(uS,vUv+vec2(x,y)*uZ).rgb*float((2-abs(x))*(2-abs(y)));O=vec4(c/16.*.85,1.);}` });
  let s = D.uCol.value, w = U.uRes.value.x, h = U.uRes.value.y; BL.rt.forEach((t, k) => { src.value = s; sz.value.set(1 / w, 1 / h); first.value = k ? 0 : 1; pass(r, bd1, t); s = t.texture; w = t.width; h = t.height; }); for (let k = BL.n - 1; k > 0; k--) { src.value = BL.rt[k].texture; sz.value.set(1 / BL.rt[k].width, 1 / BL.rt[k].height); pass(r, bu1, BL.rt[k-1]); } BL.u.uBloom.value = BL.rt[0].texture; });
Object.assign(POST.uniforms, BL.u); POST.decl += `uniform sampler2D uBloom;`; POST.apply += `if(uG[11]>.5)c+=texture(uBloom,vUv).rgb*.16;`;
// 12. ACES 필름 톤매핑(Stephen Hill 근사): 밝은 곳은 색을 잃지 않고 눕고, 어두운 곳은 눌린다
POST.decl += `vec3 aces(vec3 c){c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}`;
POST.tone = `c*=uE[4]>.5?uExposure:1.;c=max(c,0.);if(uG[12]>.5)c=aces(c*1.32);else c=clamp(c,0.,1.);vec2 vg=vUv-.5;c*=1.-dot(vg,vg)*.38*uG[12];`;
export async function stages(ctx, when) { if (when === 'before') { makeTextures(ctx.r); ctx.aoRT = bakeAO(ctx.r); ctx.fr = 0; return; } initShadow(ctx); ctx.others = [sh.s]; ctx.pre = [() => { ctx.fr++; renderShadow(ctx); renderReflection(ctx); }]; ctx.onToggle = () => { ctx.aoRT.dispose(); ctx.aoRT = bakeAO(ctx.r); }; }
