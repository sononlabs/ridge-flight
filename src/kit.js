// 블렌더로 만든 모델 읽기(tools/models). 휴대폰은 삼각형을 줄인 판을 받는다.
import * as THREE from 'three'; import { PHONE } from './profile.js';
const items = {}, made = {}; export const LITE = PHONE && new URLSearchParams(location.search).get('kit') !== 'hi';
// 점 하나 16바이트: 자리 3×int16, 법선 3×int8, 재질, 그늘, 모서리, 밝기 차이
export async function loadKit(...sets) { await Promise.all(sets.map(async s => { const r = await fetch(new URL(`../data/${s}-${LITE ? 'lo' : 'hi'}.bin`, import.meta.url), { cache: 'no-cache' }); if (!r.ok) throw new Error(s + ' 모델 ' + r.status); add(await r.arrayBuffer()); })); }
export function add(b) { const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); for (const k in h) items[k] = [b, 4 + n, h[k]]; return Object.keys(h); }
export function part(name) { if (made[name]) return made[name]; const [b, o, [nv, ni, at, ia, k]] = items[name], d = new DataView(b, o + at), P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), M = new Uint8Array(nv * 4), O = new Uint8Array(nv * 4);
  for (let i = 0, q = 0; i < nv; i++, q += 16) { for (let c = 0; c < 3; c++) { P[i * 3 + c] = d.getInt16(q + c * 2, true) * k; N[i * 4 + c] = d.getInt8(q + 6 + c); O[i * 4 + c] = d.getUint8(q + 10 + c); } M[i * 4] = d.getUint8(q + 9); }
  const g = new THREE.BufferGeometry(), at4 = (n, a, size, norm) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(a, 4), size, 0, norm)); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); at4('normal', N, 3, true); at4('aMat', M, 1, false); at4('aO', O, 3, true);
  g.setIndex(new THREE.BufferAttribute(nv > 65535 ? new Uint32Array(b.slice(o + ia, o + ia + ni * 4)) : new Uint16Array(b.slice(o + ia, o + ia + ni * 2)), 1)); g.computeBoundingSphere(); return made[name] = g; }
// 도장: 재질 번호와 구워 둔 그늘로 색을 정한다. 가까이서 보이는 외판 선과 때는 PC에서만 그린다.
// 0 도장 1 어두운 금속 2 유리 3 빛 4 밝은 금속 5 보조 도장 6 짙은 도장 7 깊은 틈 8 표식
export const PAINT = /* glsl */`
void paint(int id,vec3 L,vec3 N,vec3 o,float s,vec3 ca,vec3 cb,inout vec3 a,inout float r,inout float m,inout vec3 e){
  a=ca;r=.52;m=.12;if(id==5)a=cb;else if(id==6)a=ca*vec3(.36,.38,.42);else if(id==8)a=mix(vec3(.78),ca,.18);else if(id==1){a=vec3(.085,.088,.095);m=.75;r=.42;}else if(id==2){a=vec3(.012,.02,.03);m=0.;r=.07;}else if(id==4){a=mix(ca,vec3(.5,.51,.53),.72);m=.6;r=.36;}else if(id==7){a=vec3(.018);m=0.;r=.85;}
  if(id==3){a=vec3(.03);r=.6;return;} if(id==2)return; float pt=id==1||id==4||id==7?0.:1.;
  a*=.8+.4*mix(.5,o.z,pt*.8+.2);
  ${'/*FINE*/'}
  a=mix(a,mix(a*1.5+.05,vec3(.55,.55,.54),.35),o.y*.75);r=mix(r,.34,o.y*.6);}`;
export const FINE = /* glsl */`{ vec3 A=abs(N);vec2 u=(A.y>.55?L.xz:A.x>.5?L.zy:L.xy)/s;if(A.y<=.55&&A.x<=.5)u=u.yx;float k=clamp(1.-length(fwidth(L))/s*7.,0.,1.);
  float row=floor(u.x/1.3);vec2 g=vec2(u.x/1.3,u.y/(1.7+.9*h11(row+3.))+h11(row*3.1)*3.),f=fract(g),ci=floor(g);float ph=h12(ci);vec2 q=min(f,1.-f)*vec2(1.3,2.);float gv=(1.-smoothstep(.014,.034,min(q.x,q.y)))*k*pt;
  vec2 b=abs(f-.5)-vec2(.24,.2);gv=max(gv,step(.72,ph)*(1.-smoothstep(.014,.034,abs(max(b.x,b.y))))*k*pt);
  float gr=fbm(vec2(u.x*1.9,L.z/s*.36)),st=vn(vec2(u.x*9.,L.z/s*.5));a*=.93+.14*(ph-.5)*pt;a*=mix(1.,.62,smoothstep(.46,.8,gr)*smoothstep(.35,.8,st));a*=1.-.58*gv;r=clamp(r+(gr-.5)*.3+gv*.25,.2,.95); }`;
export const paint = () => PAINT.replace('/*FINE*/', LITE ? '' : FINE);
// 비행 모드 묶음(내 기체·상대·발사대·미사일)은 켜자마자 받기 시작한다. 격납고 그림도 이것을 기다린다.
export const jetsReady = loadKit('jet');
// 여러 부분을 한 그물로 합치고 부분 번호를 aK에 적는다
export function merge(names) { const gs = names.map(part), nv = gs.reduce((t, g) => t + g.attributes.position.count, 0), ni = gs.reduce((t, g) => t + g.index.count, 0), out = new THREE.BufferGeometry(), I = new Uint32Array(ni), K = new Uint8Array(nv * 4); let v = 0, q = 0;
  gs.forEach((g, k) => { const n = g.attributes.position.count; for (let i = 0; i < n; i++) K[(v + i) * 4] = k; g.index.array.forEach((x, i) => { I[q + i] = x + v; }); v += n; q += g.index.count; });
  const join = (T, get, size) => { const a = new T(nv * size); let o = 0; for (const g of gs) { const s = get(g); a.set(s, o); o += s.length; } return a; }, at4 = (n, a, size, norm) => out.setAttribute(n, new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(a, 4), size, 0, norm));
  out.setAttribute('position', new THREE.BufferAttribute(join(Float32Array, g => g.attributes.position.array, 3), 3)); at4('normal', join(Int8Array, g => g.attributes.normal.data.array, 4), 3, true); at4('aMat', join(Uint8Array, g => g.attributes.aMat.data.array, 4), 1, false); at4('aO', join(Uint8Array, g => g.attributes.aO.data.array, 4), 3, true); at4('aK', K, 1, false); out.setIndex(new THREE.BufferAttribute(I, 1)); return out; }
