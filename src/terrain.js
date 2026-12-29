import * as THREE from 'three'; import { Q } from './profile.js';
import { U, mat } from './glsl.js';
import { on } from './switches.js';
import { quad, pass, QV } from './sky.js';
import { CLOUD, CREST } from './clouds3.js'; import { MAP, wrap, TUN0, TUN1, TUN_R, TUN_Y } from './course.js';
const W = 512, H = 2048, FW = 640, FH = 512, LINEAR = { a: null };
let near, flat, far, aux, tex = {};
// 받은 만큼 진행률을 알린다(네 파일 합계 약 6.9MB)
const TOTAL = 2097152 * 3 + 655360; let gotB = 0; const get = async n => { const r = await fetch(new URL('../data/' + n, import.meta.url)); if (!r.ok) throw new Error(n + ' ' + r.status); if (!r.body) return new Uint8Array(await r.arrayBuffer());
  const q = [], rd = r.body.getReader(); let len = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; q.push(value); len += value.length; gotB += value.length; window.__load?.(.16 + .5 * Math.min(1, gotB / TOTAL)); } const o = new Uint8Array(len); let at = 0; for (const c of q) { o.set(c, at); at += c.length; } return o; };
const dec = b => Float32Array.from(new Uint16Array(b.buffer), v => v / 40 - 100);
// 32비트 실수 그림을 부드럽게 읽지 못하는 기기(일부 휴대폰)는 16비트로 바꿔 담는다. ?half=1 로 시험한다.
const F32 = !new URLSearchParams(location.search).has('half') && !!document.createElement('canvas').getContext('webgl2')?.getExtension('OES_texture_float_linear');
const T = (d, w, h, f, t, mip) => { if (t === THREE.FloatType && !F32) { d = Uint16Array.from(d, v => THREE.DataUtils.toHalfFloat(v)); t = THREE.HalfFloatType; }  const x = new THREE.DataTexture(d, w, h, f, t); x.wrapT = THREE.RepeatWrapping; x.magFilter = THREE.LinearFilter; x.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; x.generateMipmaps = !!mip; x.anisotropy = mip ? 8 : 1; x.needsUpdate = true; return x; };
function normals(h, w, H, c, ax) { const o = new Uint8Array(w * H * 4); for (let j = 0; j < H; j++) for (let i = 0; i < w; i++) { const k = j*w+i, a = h[j*w+Math.max(0,i-1)], b = h[j*w+Math.min(w-1,i+1)], d = h[((j+H-1)%H)*w+i], e = h[((j+1)%H)*w+i];
  const x = (a-b)/(2*c), z = (e-d)/(2*c), l = 1/Math.hypot(x, 1, z); o[k*4] = (x*l*.5+.5)*255; o[k*4+1] = (z*l*.5+.5)*255; if (ax) { o[k*4+2] = ax[k*2]; o[k*4+3] = ax[k*2+1]; } } return o; }
export async function loadLand() {
  const [n, f, r, a] = await Promise.all(['near.bin','flat.bin','far.bin','extra.bin'].map(n => get(['', 'canyon-', 'sky-'][MAP - 1] + n))); near = dec(n); flat = dec(f); far = dec(r); aux = a;
  for (const [k, d] of [['near', near], ['flat', flat]]) { tex[k] = T(d, W, H, THREE.RedFormat, THREE.FloatType); tex[k + 'N'] = T(normals(d, W, H, 6, aux), W, H, THREE.RGBAFormat, THREE.UnsignedByteType, true); }
  U.uFarH.value = T(far, FW, FH, THREE.RedFormat, THREE.FloatType); U.uFarN.value = T(normals(far, FW, FH, 24), FW, FH, THREE.RGBAFormat, THREE.UnsignedByteType, true); applyLand();
}
export function applyLand() { const k = on(1) ? 'near' : 'flat'; U.uNearH.value = tex[k]; U.uNearN.value = tex[k + 'N']; }
const samp = (d, w, h, c, x, s) => { const u = Math.min(w - 1.001, Math.max(0, x / c + w / 2 - .5)), v = wrap(s) / c - .5 + h, i = u | 0, j = v | 0, a = u - i, b = v - j, p = (j % h) * w + i, q = ((j + 1) % h) * w + i; return (d[p]*(1-a)+d[p+1]*a)*(1-b)+(d[q]*(1-a)+d[q+1]*a)*b; };
// 가까운 지형과 먼 지형을 그림과 같은 폭(1300~1490m)에서 섞는다
export const landY = (x, s) => { const t = Math.min(1, Math.max(0, (Math.abs(x) - 1300) / 190)), k = t * t * (3 - 2 * t), a = k < 1 ? samp(on(1) ? near : flat, W, H, 6, x, s) : 0; return k ? a + (samp(far, FW, FH, 24, x, s) - a) * k : a; };
// 비행용 바닥: 터널 구간에서는 언덕이 아니라 터널 바닥을 본다
export const floorY = (x, s) => { const w = wrap(s); return w > TUN0 - 120 && w < TUN1 + 60 ? TUN_Y - TUN_R : landY(x, s); };
export const landAux = (x, s, c) => { const i = Math.round(x / 6 + W / 2 - .5), j = Math.floor(wrap(s) / 6) % H; return i < 0 || i >= W ? 0 : aux[(j * W + i) * 2 + c]; };
export const FRAG = { ground: /* glsl */`
struct Gr{vec3 c;vec3 n;float r;float ao;float sss;float wet;};
Gr ground(vec3 p,vec3 N,float d,vec4 nm){ Gr g; g.n=N;g.r=.9;g.ao=1.;g.sss=0.;g.wet=0.;
  if(uE[3]<.5){g.c=vec3(.09,.45,.07);if(nm.a>.5&&abs(p.x)<1400.)g.c=vec3(.05,.3,.6);if(p.y<2.)g.c=vec3(.1,.35,.1);return g;}
  float s=N.y,k=fbm(p.xz*.012);vec3 grass=vec3(.17,.23,.05),rock=vec3(.2,.19,.18),forest=vec3(.055,.075,.03),snow=vec3(.8,.84,.9);
  float wr=smoothstep(.84,.76,s+(k-.5)*.1),wf=smoothstep(.45,.6,k)*step(p.y,430.),ws=smoothstep(560.,680.,p.y+k*120.)*smoothstep(.62,.75,s);
  g.c=mix(mix(mix(grass,forest,wf),rock,wr),snow,ws);return g;}
` };
// 카메라가 바뀔 때마다 안 보이는 것을 끄는 함수들
export const culls = [];
export function terrain(scene) {
  const N = Q.grid, K = Q.rings, pos = [], sets = [0, N / 4 - 3].map(() => [[], [], [], []]); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) pos.push(i - N / 2, 0, j - N / 2);
  // 네 조각으로 나눠 보이는 쪽만 그린다. 두 번째 겹부터는 안쪽 겹이 덮는 가운데를 비워 둔다.
  sets.forEach((four, h) => { const e = h ? N / 4 - 3 : 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const X = i - N / 2, Z = j - N / 2; if (X >= -e && X < e && Z >= -e && Z < e) continue; const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; four[(X < 0 ? 0 : 1) + (Z < 0 ? 0 : 2)].push(...((i + j) % 2 ? [a, c, b, b, c, d] : [a, c, d, a, d, b])); } });
  const P = new THREE.Float32BufferAttribute(pos, 3), geo = sets.map(four => four.map(ix => new THREE.BufferGeometry().setAttribute('position', P).setIndex(ix))), rings = [], bits = [], box = new THREE.Box3();
  for (let k = 0; k < K; k++) {
    const u = { uRing: { value: new THREE.Vector4() }, uHole: { value: new THREE.Vector4(1, 1, 0, 0) }, uTun: { value: 0 } };
    const m = mat({ uniforms: { ...u, uTexC: U.uTexC, uTexN: U.uTexN }, vertexShader: /* glsl */`uniform vec4 uRing;out vec3 vP; 
      void main(){vec2 q=position.xz;vec2 w=uRing.xy+q*uRing.z;vec2 a=abs(w-cameraPosition.xz)/(uRing.z*${N / 2}.);float mo=smoothstep(.72,.94,max(a.x,a.y));
      vec2 odd=fract(q*.5)*2.;q-=odd*mo;w=uRing.xy+q*uRing.z;float h=landH(w);
      if(uE[2]<.5&&uRing.z<30.)h=landH(w);vP=vec3(w.x,h,w.y);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      fragmentShader: `in vec3 vP;uniform vec4 uHole;uniform float uTun;uniform sampler2DArray uTexC,uTexN;` + FRAG.ground + FRAG.main });
    rings.push(u); geo[k ? 1 : 0].forEach((g, q) => { const e = new THREE.Mesh(g, m); e.frustumCulled = false; e.renderOrder = 2; e.userData = { u, k, q }; scene.add(e); bits.push(e); });
  }
  culls.push(fr => { for (const e of bits) { const { u, k, q } = e.userData, R = u.uRing.value, h = R.z * N / 2 + R.z * 2; box.min.set(q & 1 ? R.x - R.z * 2 : R.x - h, -80, q & 2 ? R.y - R.z * 2 : R.y - h); box.max.set(q & 1 ? R.x + h : R.x + R.z * 2, 1600, q & 2 ? R.y + h : R.y + R.z * 2); e.visible = (on(2) || k < K - 1) && fr.intersectsBox(box); } });
  return cam => { let px, pz, ph = 0; for (let k = 0; k < K; k++) { const c = 2 * 2 ** k, u = rings[k], x = Math.round(cam.x / (2 * c)) * 2 * c, z = Math.round(cam.z / (2 * c)) * 2 * c; u.uRing.value.set(x, z, c, k);
    if (k) u.uHole.value.set(px - ph + c * .3, pz - ph + c * .3, px + ph - c * .3, pz + ph - c * .3); px = x; pz = z; ph = c * N / 2; u.uTun.value = Math.round((-cam.z - 6000) / 12288) * 12288; } };
}
FRAG.main = /* glsl */`
void main(){ vec3 p=vP; if(p.x>uHole.x&&p.x<uHole.z&&p.z>uHole.y&&p.z<uHole.w)discard; if(p.y<uClipY)discard;
  float s=-p.z-uTun; if(length(vec2(p.x,p.y-${TUN_Y}.))<${TUN_R + 4}.&&s>${TUN0 - 40}.&&s<${TUN1 + 40}.)discard;
  if(uE[2]<.5&&(abs(p.x)>1400.||length(p.xz-cameraPosition.xz)>5200.))discard;
  float k=farK(p.x);vec4 nm=texture(uNearN,nuv(p.xz));vec4 fm=texture(uFarN,fuv(p.xz));vec2 q=mix(nm.xy,fm.xy,k)*2.-1.;vec3 N=normalize(vec3(q.x,sqrt(max(1.-dot(q,q),.02)),q.y));if(k>.5)nm.a=0.;
  vec3 V=cameraPosition-p;float d=length(V);V/=d;Gr g=ground(p,N,d,nm);
  ${MAP === 3 ? `float under=smoothstep(${CLOUD - 170}.,${CLOUD + 60}.,p.y);g.ao*=.3+.7*under;` : 'const float under=1.;'}
  vec3 c=lit(g.c,g.n,V,g.r,0.,g.ao,sunVis(p,N)*under,g.sss);
  O=vec4(air(c,p),1.);}
`;
// 산 그늘 지도: 해 쪽으로 걸으며 가장 높은 그림자 선을 찾는다
export const shadeRT = new THREE.WebGLRenderTarget(640, 640, { type: F32 ? THREE.FloatType : THREE.HalfFloatType, format: THREE.RGFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
let sm; export function renderShade(r, x, z) {
  sm ||= mat({ depthTest: false, depthWrite: false, vertexShader: QV, fragmentShader: /* glsl */`in vec2 vUv;void main(){vec2 p=uShadeRect.xy+vUv*uShadeRect.zw;vec2 d=normalize(uSun.xz);float tn=uSun.y/length(uSun.xz);float m=-100.,b=0.,t=8.;
    for(int i=0;i<88;i++){float h=landH(p+d*t)-t*tn;if(h>m){m=h;b=t;}t+=10.+t*.028;if(${MAP === 3 ? CREST : 1100}.-t*tn<m)break;}O=vec4(m,b,0.,1.);}` });
  const S = 7000, q = S / 640 * 4; U.uShadeRect.value.set(Math.round((x - S / 2) / q) * q, Math.round((z - S * .82) / q) * q, S, S); U.uShade.value = null; pass(r, sm, shadeRT); U.uShade.value = shadeRT.texture;
}
export { near, flat, far };
