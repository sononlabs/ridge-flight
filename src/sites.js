// 지상 요격 발사대: 발사 차량과 레이더 차량. 앞에서 다가오는 기체 쪽을 보고 서 있다.
import * as THREE from 'three'; import { mat } from './glsl.js'; import { L, cx, SITES } from './course.js'; import { jets } from './sim.js'; import { landY } from './terrain.js';
export const siteS = i => { const a = SITES[i][0]; return a + Math.round((jets[0].s - a) / L) * L; };
export const siteLap = i => Math.round((siteS(i) - SITES[i][0]) / L);
const SC = 1.5, gx = i => cx(SITES[i][0]) + SITES[i][1], gy = i => landY(gx(i), SITES[i][0]);
export const muzzle = (i, o) => o.set(gx(i) + 3 * SC, gy(i) + 7.6 * SC, -siteS(i) + 1.5 * SC);
// 조준할 수 있는 표적. 부서지면 그 경기 동안 잔해로 남는다.
export const posts = SITES.map((_, i) => ({ site: i, name: '발사대', pos: new THREE.Vector3(), out: false }));
const meshes = [];
function model() { const P = [], N = [], C = [], K = []; const put = (g, col, k = 0) => { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position.array, n = g.attributes.normal.array; for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); C.push(...col); K.push(k); } };
  const box = (w, h, d, x, y, z, col, k, rx = 0) => put(new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z), col, k), G = [.115, .13, .07], G2 = [.08, .092, .052], D = [.022, .023, .025], M = [.3, .3, .29];
  put(new THREE.CylinderGeometry(12.5, 14, 2, 40).translate(0, -.6, 0), [.33, .32, .3], 3);
  const truck = x => { box(2.9, .7, 10.6, x, 1.95, 0, G2); box(2.9, 1.9, 2.3, x, 3.2, 4.2, G); box(2.6, .8, .1, x, 3.65, 5.38, D); for (const s of [-1, 1]) { box(.1, .7, 1.2, x + s * 1.46, 3.65, 4.4, D); for (const z of [-4, -2.5, 1.4, 4]) put(new THREE.CylinderGeometry(.78, .78, .65, 16).rotateZ(Math.PI / 2).translate(x + s * 1.3, 1.18, z), D); } };
  truck(3); box(2.4, 1, 3, 3, 2.8, -2.6, G2); const a = -.98, u = new THREE.Vector3(0, Math.sin(-a), Math.cos(a)); // 발사관 네 개
  for (const x of [-.72, .72]) for (const y of [-.72, .72]) { const c = new THREE.Vector3(3 + x, 5.3 + y * Math.cos(a), -1 - y * Math.sin(-a)); box(1.26, 1.26, 6.6, c.x, c.y, c.z, G, 0, a); c.addScaledVector(u, 3.32); box(1, 1, .1, c.x, c.y, c.z, M, 0, a); }
  box(.35, 3, .35, 3.9, 3.8, -.4, G2, 0, .5); box(.35, 3, .35, 2.1, 3.8, -.4, G2, 0, .5);
  truck(-4.5); box(2.6, 2, 4.4, -4.5, 3.3, -2, G); box(.7, 2.4, .7, -4.5, 5.4, -2, G2); box(5, 2.7, .5, -4.5, 7.6, -2, G, 1, -.16); box(4.6, 2.3, .1, -4.5, 7.65, -1.7, M, 1, -.16); box(.4, .4, .4, -4.5, 4.4, 4.2, [1, .05, .02], 2);
  for (const [x, z] of [[-10.5, 6], [10.5, 6], [-10.5, -6], [10.5, -6]]) box(2.6, 1.4, 1, x, 1, z, [.2, .17, .11]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); return g; }
export function makeSites(scene) { const g = model(), mk = () => mat({ uniforms: { uDead: { value: 0 } }, vertexShader: `in vec3 aC;in float aK;out vec3 vP,vN,vC,vL;out float vK;uniform float uDead;void main(){vec3 p=position,n=normal;if(uDead<.5&&aK>.5&&aK<1.5){float a=uTime*1.4;mat2 R=mat2(cos(a),-sin(a),sin(a),cos(a));p.xz=R*(p.xz-vec2(-4.5,-2.))+vec2(-4.5,-2.);n.xz=R*n.xz;}if(uDead>.5&&aK<2.5&&p.y>1.){float h=p.y-1.;p.y=1.+h*.5;p.x+=h*.24*sign(p.x);p.z-=h*.2;p+=(vec3(h13(floor(p*.7)),h13(floor(p*.7)+7.),h13(floor(p*.7)+13.))-.5)*.7;}vC=aC;vK=aK;vL=p;vN=n;vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `in vec3 vP,vN,vC,vL;in float vK;uniform float uDead;float bx(vec2 p,vec2 b){vec2 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,q.y),0.);}void main(){if(vP.y<uClipY)discard;vec3 v=normalize(cameraPosition-vP),n=normalize(vN),a=vC;float ao=mix(.45,1.,smoothstep(0.,4.,vL.y));
    if(vK>2.5){float d=min(bx(vL.xz-vec2(3.,0.),vec2(1.6,5.4)),bx(vL.xz-vec2(-4.5,0.),vec2(1.6,5.4)));ao=mix(.3,1.,smoothstep(-.6,2.2,d));a*=.75+.4*fbm(vL.xz*.5);}else a*=.8+.4*step(.52,fbm(vL.xz*.45+vL.y*.3));
    vec3 c=lit(a,n,v,.75,0.,ao,sunVis(vP,n)*mix(ao,1.,.4),0.);if(uDead>.5){float q=fbm(vL.xz*.8+vL.y),r=vK>2.5?smoothstep(12.,3.,length(vL.xz)+q*5.):1.;c*=mix(1.,.13,r);if(vK<2.5)c+=vec3(5.,1.1,.12)*smoothstep(.6,.74,q)*(.6+.4*sin(uTime*5.+q*30.));}else if(vK>1.5&&vK<2.5)c=vec3(14.,.7,.2)*step(.5,fract(uTime*1.6));O=vec4(air(c,vP),1.);}` });
  SITES.forEach(() => { const o = new THREE.Mesh(g, mk()); o.scale.setScalar(SC); o.frustumCulled = false; scene.add(o); meshes.push(o); }); }
export function syncSites(base) { meshes.forEach((o, i) => { const S = siteS(i); o.visible = Math.abs(S - jets[0].s) < 4200; o.position.set(gx(i), gy(i), -S + base); o.material.uniforms.uDead.value = posts[i].out ? 1 : 0; }); }
