import * as THREE from 'three'; import { mat, U } from './glsl.js'; import { models } from './jetmodel.js'; import { jets, HIST } from './sim.js'; import { ME, model } from './planes.js';
export const JETFRAG = { surf: `void surf(inout vec3 alb,inout vec3 n,inout float r,inout float m,inout float ao){}`, extra: '' };
export const BODYV = /* glsl */`in float aMat;in vec3 aO;out vec3 vP,vN,vL,vLN,vO;out float vM;void main(){vL=position;vLN=normal;vO=aO;vM=aMat;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`;
export const groups = []; const col = c => new THREE.Color(c);
export function makeJets(scene, casters) { models(model(ME.i)).forEach((m, i) => { const g = new THREE.Group(), jet = { g, m, wings: [] };
  const u = { uC0: { value: col(m.col[0]) }, uC1: { value: col(m.col[1]) }, uC2: { value: col(m.col[2]) }, uBurn: { value: .3 }, uDull: { value: m.dull || 0 }, uId: { value: i || idOf() } }; jet.u = u;
  const M = mat({ uniforms: u, vertexShader: BODYV, fragmentShader: `in vec3 vP,vN,vL,vLN,vO;in float vM;uniform vec3 uC0,uC1,uC2;uniform float uBurn,uDull,uId;` + JETFRAG.surf + /* glsl */`
   void main(){if(vP.y<uClipY)discard;vec3 n=normalize(vN),v=normalize(cameraPosition-vP);int id=int(vM+.5);vec3 a=uC0;float r=mix(.38,.62,uDull),m=mix(.55,.1,uDull),ao=vO.x;vec3 e=vec3(0.);
    if(id==5)a=uC1;if(id==6)a=uC0*.42;if(id==8)a=uC2;if(id==7){a=vec3(.014);m=0.;r=.8;}if(id==1){a=vec3(.11,.1,.1);m=.9;r=.42;}if(id==2){a=vec3(.02,.025,.03);m=0.;r=.06;}if(id==4){a=mix(a,vec3(.55),.4);}if(id==3){a=vec3(.03);m=0.;r=.8;if(abs(vL.x)>2.3||vL.y>2.6)e=vL.x>1.?vec3(.4,5.,1.2):vL.x<-1.?vec3(6.,.35,.2):vec3(4.);else if(vL.z>3.5)e=vec3(3.,.62,.16)*(.12+uBurn*1.3);}else{a=mix(a,mix(a*1.5+.04,vec3(.5),.35),vO.y*.6);r=mix(r,.32,vO.y*.5);}
    if(uE[5]<.5){m=0.;a=mix(a,vec3(dot(a,vec3(.33))),.3);}
    surf(a,n,r,m,ao);vec3 c=lit(a,n,v,r,m,ao,sunVis(vP,n),0.)+e;${'/*RIM*/'}O=vec4(air(c,vP),0.);}`.replace('/*RIM*/', JETFRAG.extra) });
  const add = (geo, par) => { const o = new THREE.Mesh(geo, M); o.frustumCulled = false; par.add(o); casters?.push(o); return o; };
  jet.body = add(m.body, g); if (!i) { jet.fold = [1, -1].map(() => { const p = new THREE.Group(); add(NONE, p); g.add(p); return p; }); wingsOf(jet); } else if (m.wings) m.wings.forEach((w, k) => { const p = new THREE.Group(), q = k ? -1 : 1; p.position.set(m.pivot[0]*q, m.pivot[1], m.pivot[2]); add(w, p); g.add(p); jet.wings.push(p); });
  m.noz.forEach(z => g.add(flame(z, u, m))); scene.add(g); groups.push(jet); }); }
// 내 기체 바꾸기: 같은 그물에 모양만 갈아 끼워 그림자와 효과가 그대로 따라온다.
const NONE = new THREE.BufferGeometry(); NONE.setAttribute('position', new THREE.Float32BufferAttribute([], 3)); const idOf = () => ME.i ? 6 + ME.i : 0;
function wingsOf(J) { const m = J.m; J.fold.forEach((p, k) => { p.children[0].geometry = m.wings ? m.wings[k] : NONE; if (m.wings) p.position.set(m.pivot[0] * (k ? -1 : 1), m.pivot[1], m.pivot[2]); }); J.wings = m.wings ? J.fold : []; }
export function refit() { const J = groups[0], m = J.m = model(ME.i), u = J.u; J.body.geometry = m.body; wingsOf(J); ['uC0', 'uC1', 'uC2'].forEach((k, i) => u[k].value.set(m.col[i])); u.uDull.value = m.dull || 0; u.uId.value = idOf();
  for (const f of J.g.children.filter(o => o.userData.fx)) { J.g.remove(f); f.material.dispose(); } m.noz.forEach(z => J.g.add(flame(z, u, m))); jets[0].hist.length = 0; }
// 노즐 뒤 불꽃: 원통 안을 걸으며 빛을 더한다. 끄면 주황 원뿔.
const FG = new THREE.CylinderGeometry(1, 1, 1, 16, 1).rotateX(Math.PI / 2).translate(0, 0, .5);
function flame([x, y, z, r], u, m) { const M = mat({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, side: THREE.BackSide, uniforms: { uBurn: u.uBurn, uSlot: { value: m.dull ? .45 : 1 } },
  vertexShader: `out vec3 vL;flat out vec3 vC;uniform float uBurn;void main(){vec3 p=position*vec3(2.1,2.1,26.);vL=p;vC=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);}`,
  fragmentShader: /* glsl */`in vec3 vL;flat in vec3 vC;uniform float uBurn,uSlot;void main(){vec3 d=normalize(vL-vC);float B=length(vL-vC);vec3 c=vec3(0.);
   float a=dot(d.xy,d.xy),b=dot(vC.xy,d.xy),q=b*b-a*(dot(vC.xy,vC.xy)-4.4);float t0=q>0.?(-b-sqrt(q))/a:0.;float tz=(0.-vC.z)/d.z;if(d.z>0.)t0=max(t0,tz);else B=min(B,tz);t0=max(t0,0.);
   float L=mix(5.,22.,uBurn);if(uE[8]<.5){L*=.42;for(int i=0;i<16;i++){vec3 p=vC+d*mix(t0,B,(float(i)+.5)/16.);if(p.z>0.&&length(p.xy)<.8*(1.-p.z/L))c=vec3(1.4,.5,.06);}O=vec4(c,0.);return;}
   float dt=(B-t0)/44.,j=ign(gl_FragCoord.xy);for(int i=0;i<44;i++){vec3 p=vC+d*(t0+dt*(float(i)+j));float z=p.z;if(z<0.||z>L)continue;float f=z/L,R=mix(.82,.22,pow(f,.8));float rr=length(p.xy*vec2(uSlot,1.));
     float fl=.8+.2*vn(vec2(z*.8-uTime*70.,uTime*9.));float e=exp(-rr*rr/(R*R)*2.6)*(1.-f)*(1.-f*.4)*fl;vec3 k=mix(vec3(1.5,.42,.1),mix(vec3(.24,.2,1.1),vec3(.5,.16,1.),f),smoothstep(.0,1.7,z));
     float n=floor(z/2.),w=fract(z/2.)-.5;float sh=exp(-w*w*46.)*exp(-rr*rr/(R*R*.32))*pow(.86,n)*step(.9,z)*step(n,8.5);c+=(k*e*.55+vec3(1.05,.92,1.25)*sh*5.*smoothstep(.1,.5,uBurn+.12)*(1.-f))*dt;}
   O=vec4(c*(.45+uBurn)*air(vec3(1.),cameraPosition+vec3(1.)),0.);}` });
  const o = new THREE.Mesh(FG, M); o.position.set(x, y, z - .15); o.scale.setScalar(r); o.frustumCulled = false; o.renderOrder = 20; o.userData.fx = 1; return o; }
const v = new THREE.Vector3(), wq = new THREE.Quaternion(), YA = new THREE.Vector3(0, 1, 0);
export function tip(i, k, out) { const J = groups[i], t = J.m.tips[k]; out.set(...t); if (J.wings.length) { const p = J.m.pivot, q = k ? -1 : 1; out.set((t[0]*q - p[0]) * q, 0, t[2] - p[2]).applyAxisAngle(YA, -q * jets[i].sweep * .82).add(v.set(p[0]*q, p[1] - .12, p[2])); } return out.multiplyScalar(jets[i].z || 1).applyQuaternion(jets[i].q).add(jets[i].pos); }
export function record() { jets.forEach((j, i) => { if (j.out) return; const h = j.hist.length >= HIST ? j.hist.pop() : { a: new THREE.Vector3(), b: new THREE.Vector3() }; tip(i, 0, h.a); tip(i, 1, h.b); h.g = j.g; j.hist.unshift(h); }); }
export function syncJets(base) { jets.forEach((j, i) => { const J = groups[i]; const gone = j.out || j.dead > 0 || (j.safe > 0 && j.safe * 6 % 1 > .6); J.g.visible = !gone; if (gone) return; J.g.position.copy(j.pos); J.g.position.z += base; J.g.quaternion.copy(j.q); if (j.z) J.g.scale.setScalar(j.z); J.u.uBurn.value = j.burn; J.wings.forEach((w, k) => w.rotation.y = (k ? 1 : -1) * j.sweep * .82); J.g.updateMatrixWorld(true); }); }
