// 지상 요격 발사대: 발사 차량과 레이더 차량. 앞에서 다가오는 기체 쪽을 보고 서 있다. 모양은 tools/models/planes.py에서 만든다.
import * as THREE from 'three'; import { mat } from './glsl.js'; import { L, cx, SITES } from './course.js'; import { jets } from './sim.js'; import { landY } from './terrain.js'; import { merge, paint } from './kit.js';
export const siteS = i => { const a = SITES[i][0]; return a + Math.round((jets[0].s - a) / L) * L; };
export const siteLap = i => Math.round((siteS(i) - SITES[i][0]) / L);
const SC = 1.5, gx = i => cx(SITES[i][0]) + SITES[i][1], gy = i => landY(gx(i), SITES[i][0]);
export const muzzle = (i, o) => o.set(gx(i) + 3 * SC, gy(i) + 7.6 * SC, -siteS(i) + 1.5 * SC);
// 조준할 수 있는 표적. 부서지면 그 경기 동안 잔해로 남는다.
export const posts = SITES.map((_, i) => ({ site: i, name: '발사대', pos: new THREE.Vector3(), out: false }));
const meshes = [];
// 부분 번호 aK: 0 바닥, 1 발사 차량, 2 레이더 차량, 3 도는 레이더판(축 -4.5, -2)
export function makeSites(scene) { const g = merge(['base', 'launcher', 'radar', 'dish']), mk = () => mat({ uniforms: { uDead: { value: 0 } }, vertexShader: `in float aMat,aK;in vec3 aO;out vec3 vP,vN,vL,vQ,vO;flat out float vM,vK;uniform float uDead;void main(){vec3 p=position,n=normal;vQ=p;if(uDead<.5&&aK>2.5){float a=uTime*1.4;mat2 R=mat2(cos(a),-sin(a),sin(a),cos(a));p.xz=R*(p.xz-vec2(-4.5,-2.))+vec2(-4.5,-2.);n.xz=R*n.xz;}if(uDead>.5&&aK>.5&&p.y>1.){float h=p.y-1.;p.y=1.+h*.5;p.x+=h*.24*sign(p.x);p.z-=h*.2;p+=(vec3(h13(floor(p*.7)),h13(floor(p*.7)+7.),h13(floor(p*.7)+13.))-.5)*.7;}vO=aO;vM=aMat;vK=aK;vL=p;vN=n;vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `in vec3 vP,vN,vL,vQ,vO;flat in float vM,vK;uniform float uDead;${paint()}float bx(vec2 p,vec2 b){vec2 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,q.y),0.);}void main(){if(vP.y<uClipY)discard;vec3 v=normalize(cameraPosition-vP),n=normalize(vN),a,e=vec3(0.);float ao=vO.x,r,m;int id=int(vM+.5);bool fl=vK<.5;
    paint(id,vQ,n,vO,1.6,fl?vec3(.33,.32,.3):vec3(.115,.13,.07),fl?vec3(.24,.2,.13):vec3(.2,.17,.11),a,r,m,e);if(fl){float d=min(bx(vL.xz-vec2(3.,0.),vec2(1.6,5.4)),bx(vL.xz-vec2(-4.5,0.),vec2(1.6,5.4)));ao*=mix(.3,1.,smoothstep(-.6,2.2,d));}else a*=.8+.4*step(.52,fbm(vQ.xz*.45+vQ.y*.3));
    vec3 c=lit(a,n,v,max(r,.5),m*.5,ao,sunVis(vP,n)*mix(ao,1.,.5),0.);if(uDead>.5){float q=fbm(vL.xz*.8+vL.y),r=fl?smoothstep(12.,3.,length(vL.xz)+q*5.):1.;c*=mix(1.,.13,r);if(!fl)c+=vec3(5.,1.1,.12)*smoothstep(.6,.74,q)*(.6+.4*sin(uTime*5.+q*30.));}else if(id==3)c=vQ.y>4.1?vec3(14.,.7,.2)*step(.5,fract(uTime*1.6)):vec3(7.,6.,4.2);O=vec4(air(c,vP),1.);}` });
  SITES.forEach(() => { const o = new THREE.Mesh(g, mk()); o.scale.setScalar(SC); o.frustumCulled = false; scene.add(o); meshes.push(o); }); }
export function syncSites(base) { meshes.forEach((o, i) => { const S = siteS(i); o.visible = Math.abs(S - jets[0].s) < 4200; o.position.set(gx(i), gy(i), -S + base); o.material.uniforms.uDead.value = posts[i].out ? 1 : 0; }); }
