import * as THREE from 'three'; import { mat, U } from './glsl.js'; import { TUN0, TUN1, TUN_R, TUN_Y, CITY0, CITY1, CITY_Y, TOWER_S, TOWER_R, GAP, L } from './course.js'; import { on } from './switches.js';
export const V0 = `out vec3 vP,vN;out vec2 vUv;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
const group = new THREE.Group(), toy = new THREE.Group(), wfc = new THREE.Group();
export function makeCity(scene) { scene.add(group); group.add(toy, wfc);
  const len = TUN1 - TUN0 + 44, tg = new THREE.CylinderGeometry(TUN_R, TUN_R, len, 72, 1, true).rotateX(Math.PI / 2);
  const tm = mat({ side: THREE.BackSide, vertexShader: `out vec3 vP,vL;void main(){vL=position;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: /* glsl */`in vec3 vP,vL;void main(){float a=atan(vL.x,vL.y),z=vL.z;vec3 n=normalize(vec3(-vL.xy,0.)),v=normalize(cameraPosition-vP);float rib=smoothstep(.42,.47,abs(fract(z/24.)-.5)),pl=smoothstep(.02,.05,abs(fract(a*6./PI)-.5))*smoothstep(.02,.05,abs(fract(z/12.)-.5));
    vec3 al=mix(vec3(.2,.15,.12),vec3(.1,.1,.105),rib)*(.65+.5*fbm(vec2(a*14.,z*.12)))*mix(.5,1.,pl);float st=0.;for(int i=0;i<4;i++){float c=-1.95+float(i)*1.3;st+=smoothstep(.035,.02,abs(a-c))*step(.12,abs(fract(z/24.)-.5));}
    float en=exp(-min(z+${len / 2}.,${len / 2}.-z)/70.);vec3 c=al*(vec3(1.,.8,.58)*(.5+.35*max(cos(a*2.4),0.))+ambient(n)*en*1.2)+vec3(6.,4.6,2.9)*st;if(uE[4]<.5)c=vec3(.5)+st;O=vec4(air(c,vP),1.);}` });
  const tube = new THREE.Mesh(tg, tm); tube.position.set(0, TUN_Y, -(TUN0 + TUN1) / 2); tube.frustumCulled = false; group.add(tube);
  const rg = new THREE.RingGeometry(TUN_R, TUN_R + 7, 72), cyl = new THREE.CylinderGeometry(TUN_R + 7, TUN_R + 7, 14, 72, 1, true).rotateX(Math.PI / 2), cm = mat({ side: THREE.DoubleSide, vertexShader: V0, fragmentShader: `in vec3 vP,vN;in vec2 vUv;void main(){vec3 n=normalize(gl_FrontFacing?vN:-vN),v=normalize(cameraPosition-vP);float a=atan(vP.x,vP.y-${TUN_Y}.);vec3 al=vec3(.3,.29,.28)*(.7+.4*fbm(vP.xy*.3))*mix(.6,1.,smoothstep(.02,.05,abs(fract(a*4.)-.5)));O=vec4(air(lit(al,n,v,.85,0.,1.,sunVis(vP,n),0.),vP),1.);}` });
  for (const s of [TUN0 - 20, TUN1 + 20]) { const r = new THREE.Mesh(rg, cm); r.position.set(0, TUN_Y, -s + (s < 6000 ? 7 : -7)); if (s > 6000) r.rotation.y = Math.PI; const c = new THREE.Mesh(cyl, cm); c.position.set(0, TUN_Y, -s); group.add(r, c); }
  // 장난감 도시: 회색 상자 줄
  const bx = [], P = [], N = [], UV = [], R = k => { const x = Math.sin(k * 12.9898) * 43758.5453; return x - Math.floor(x); }; let id = 0;
  const box = (x, y, z, w, h, d) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), p = g.attributes.position.array, n = g.attributes.normal.array; for (let i = 0; i < p.length; i += 3) { P.push(p[i] + x, p[i+1] + y + h/2, p[i+2] + z); N.push(n[i], n[i+1], n[i+2]); UV.push(0, 0); } };
  for (let s = CITY0 + 40; s < TOWER_S - 80; s += 56) for (const q of [-1, 1]) for (let r = 0; r < 4; r++) { id++; box(q * (51 + 22 + r * 62), CITY_Y, -s, 44, 90 + R(id) * 120 + r * 34, 44); }
  const fg = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['uv', UV, 2]]) fg.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
  const gm = mat({ vertexShader: V0, fragmentShader: `in vec3 vP,vN;in vec2 vUv;void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vP);O=vec4(air(lit(vec3(.42),n,v,.8,0.,1.,sunVis(vP,n),0.),vP),1.);}` });
  toy.add(new THREE.Mesh(fg, gm)); const fl = new THREE.Mesh(new THREE.BoxGeometry(690, 2, CITY1 - CITY0), gm); fl.position.set(0, CITY_Y - 1, -(CITY0 + CITY1) / 2); toy.add(fl);
  for (const q of [-1, 1]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(TOWER_R, TOWER_R, 320, 48), gm); t.position.set(q * (TOWER_R + GAP / 2), CITY_Y + 160, -TOWER_S); toy.add(t); }
  group.traverse(o => o.frustumCulled = false); return group; }
export function syncCity(ps) { group.position.z = -Math.round((ps - 7300) / L) * L; group.updateMatrixWorld(true); toy.visible = !on(10) || !wfc.children.length; wfc.visible = !toy.visible; group.visible = true; }
export { group as cityGroup, wfc as wfcGroup };
