// 편대 요격의 그림: 적 기체, 탄, 떨어지는 잔해, 카메라. 규칙은 core.js에 있다.
import * as THREE from 'three'; import { mat } from '../glsl.js'; import { B } from '../jetmodel.js'; import { L, cx } from '../course.js'; import { landY } from '../terrain.js'; import { jets } from '../sim.js'; import { groups, syncJets, record } from '../jets.js'; import { add } from '../swarm.js'; import { PHONE } from '../profile.js';
import { S, FOES, SCROLL, LEN } from './core.js';
export const Y = 125; // 싸움이 벌어지는 높이(m)
// 배경 위를 지나는 길: 코스를 넓게 고른 선. 급하게 옆으로 흐르지 않는다.
const memo = new Map(), node = i => { let v = memo.get(i); if (v === undefined) { v = 0; for (let k = -8; k <= 8; k++) v += cx(i * 100 + k * 70); memo.set(i, v /= 17); } return v; };
export const road = s => { const q = s / 100, i = Math.floor(q), t = q - i, a = node(i - 1), b = node(i), c = node(i + 1), d = node(i + 2); return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); };
const both = f => { f(1); f(-1); };
// 정찰기: 가는 몸통에 곧은 날개. 위에서 보면 십자 모양
function scout() { const b = new B(); b.loft([[-5.4,0,0,.05,.05,2],[-4.6,0,0,.62,.6,2],[-2,0,.05,.85,.85,2.2],[2.4,0,.05,.5,.52,2],[5,0,.05,.22,.24,2]], 0, { n: 16, k: 3 }); b.loft([[-2.9,0,.7,.05,.05,2],[-1.6,0,.75,.42,.42,2],[0,0,.6,.1,.1,2]], 2, { n: 12, k: 3 });
  both(q => { b.wing([[.5*q,0,-2.1],[.5*q,0,.6],.34],[[5.9*q,.25,-1.2],[5.9*q,.25,.35],.12],0); b.wing([[4.1*q,.2,-1.62],[4.1*q,.2,.62],.3],[[5.95*q,.27,-1.3],[5.95*q,.27,.45],.2],5); b.wing([[.2*q,.1,3.7],[.2*q,.1,5.1],.16],[[2.1*q,.1,4.1],[2.1*q,.1,5],.07],5); });
  b.wing([[0,.2,3.4],[0,.2,5.1],.16],[[.001,1.7,4.4],[.001,1.7,5.2],.07],5); b.nozzle(0,.05,4.7,.3,.5); return b.geo(); }
// 전투기: 앞으로 꺾인 두꺼운 날개와 쌍발. 위에서 보면 갈고리 모양
function fighter() { const b = new B(); b.loft([[-7.4,0,0,.05,.05,2],[-6,0,.05,.6,.55,2],[-3,0,.2,1.15,1,2.3],[2,0,.15,1.35,.8,2.6],[5.6,0,0,.9,.3,2.4]], 0, { n: 20, k: 3 }); b.loft([[-4.6,0,.95,.05,.05,2],[-2.8,0,1.1,.6,.55,2],[-.8,0,.95,.15,.12,2]], 2, { n: 12, k: 3 });
  both(q => { b.wing([[1*q,.05,-1.8],[1*q,.05,3.4],.6],[[5*q,.05,1],[5*q,.05,4],.36],0); b.wing([[4.9*q,.05,.9],[4.9*q,.05,4],.38],[[7.4*q,.15,-3.6],[7.4*q,.15,-1.8],.12],5); b.loft([[-1.6,2.1*q,-.1,.62,.62,3],[1,2.1*q,-.05,.8,.75,2.4],[5.4,2*q,0,.62,.6,2]], 0, { n: 16, k: 3, front: 3 }); b.nozzle(2*q,0,5.2,.6,1); b.wing([[1.9*q,.5,3],[1.9*q,.5,5.8],.2],[[2.9*q,2.6,4.9],[2.9*q,2.6,6.2],.08],5); });
  return b.geo(); }
const KIND = { scout: { geo: scout, n: 40, col: ['#e2733a', '#fff6e6'] }, fighter: { geo: fighter, n: 24, col: ['#a3282c', '#ffc23d'] } }, packs = {}, MAX = 260; let shotsMesh, iP, iD; const wrecks = [];
export function build(scene) { for (const [k, o] of Object.entries(KIND)) { const g = o.geo(), f = new THREE.InstancedBufferAttribute(new Float32Array(o.n), 1); f.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aF', f);
    const m = new THREE.InstancedMesh(g, mat({ side: THREE.DoubleSide, uniforms: { uA: { value: new THREE.Color(o.col[0]) }, uB: { value: new THREE.Color(o.col[1]) } }, vertexShader: `in float aMat,aF;out vec3 vP,vN;out float vM,vF;out vec3 vL;void main(){vM=aMat;vF=aF;vL=position;vec4 w=instanceMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(instanceMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `in vec3 vP,vN,vL;in float vM,vF;uniform vec3 uA,uB;void main(){if(vP.y<uClipY)discard;vec3 v=normalize(cameraPosition-vP),n=normalize(vN);if(!gl_FrontFacing)n=-n;int id=int(vM+.5);vec3 a=uA,e=vec3(0.);float r=.5,m=.1;if(id==5)a=uB;if(id==1){a=vec3(.1);m=.8;}if(id==2){a=vec3(.02,.025,.03);r=.08;}if(id==3){a=vec3(.03);e=vec3(4.,1.1,.25);}if(id==4)a=mix(a,vec3(.6),.4);
        float k=max(vF,0.),b=max(-vF,0.);vec3 c=lit(a,n,v,r,m,1.,1.,0.)+a*.18+e;c=mix(c,vec3(5.,4.2,3.2),k*.75);c*=1.-b*.8;c+=vec3(3.,.5,.06)*b*smoothstep(.5,.8,vn3(vL*.9));O=vec4(air(c,vP),0.);}` }), o.n); m.frustumCulled = false; m.count = 0; scene.add(m); packs[k] = { m, f }; }
  const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0], 3)); q.setIndex([0,1,2,0,2,3]); q.setAttribute('iP', iP = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3)); q.setAttribute('iD', iD = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4)); iP.setUsage(THREE.DynamicDrawUsage); iD.setUsage(THREE.DynamicDrawUsage); q.instanceCount = 0;
  // 종류: 0 내 탄 · 1 적탄 · 2 총구 불꽃 · 3 판정점 · 4 적의 발사 예고. 깊이만 앞으로 당겨 기체에 가리지 않는다.
  shotsMesh = new THREE.Mesh(q, mat({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `in vec3 iP;in vec4 iD;out vec2 vU;flat out vec2 vK;void main(){vU=position.xy;vK=iD.zw;vec3 v=normalize(cameraPosition-iP),a=vec3(iD.x,0.,iD.y),s=normalize(cross(a,v)),u=iD.z<.5?a:normalize(cross(v,s));vec2 z=iD.z<.5?vec2(.85,3.1):iD.z<1.5?vec2(2.05):iD.z<2.5?vec2(1.7+iD.w):iD.z<3.5?vec2(1.15):vec2(1.2+iD.w*2.8);vec3 p=iP+s*vU.x*z.x+u*vU.y*z.y;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);vec4 n=projectionMatrix*(viewMatrix*vec4(p,1.)+vec4(0.,0.,7.,0.));gl_Position.z=n.z/n.w*gl_Position.w;}`,
    fragmentShader: `in vec2 vU;flat in vec2 vK;void main(){float r=length(vU),a=0.;vec3 c=vec3(0.);
      if(vK.x<.5){vec2 q=vec2(vU.x,max(abs(vU.y+.12)-.45,0.)*1.75);float d=length(q);a=smoothstep(1.,.62,d);c=mix(vec3(.02,.32,.75),vec3(1.5,3.6,5.2),smoothstep(.72,.3,d))*a;}
      else if(vK.x<1.5){a=smoothstep(1.,.93,r);c=mix(vec3(.02,0.,.004),vec3(5.,.34,.16),smoothstep(.8,.7,r));c=mix(c,vec3(6.5,4.6,3.),smoothstep(.42,.26,r))*a;}
      else if(vK.x<2.5){float g=pow(max(1.-r,0.),2.);c=vec3(1.6,3.,4.4)*g;a=g*.4;}
      else if(vK.x<3.5){a=smoothstep(1.,.86,r);c=mix(vec3(.01,.02,.03),vec3(1.2,4.6,2.2),smoothstep(.74,.6,r))*a;}
      else{float g=pow(max(1.-r,0.),1.6)*vK.y;c=vec3(6.,.9,.2)*g;a=g*.5;}
      if(a<.004)discard;O=vec4(c,a);}` })); shotsMesh.frustumCulled = false; shotsMesh.renderOrder = 24; scene.add(shotsMesh); }
// ── 터짐과 잔해 ──
const v = new THREE.Vector3(), rnd = k => (Math.random() - .5) * k, few = PHONE ? .5 : 1; let kick = 0;
const put = (u, w, o = v) => o.set(road(S.s) + u, Y, -(S.s + w));
export function burst(u, w, z) { put(u, w); const p = v.clone(); for (let i = 0; i < 11 * few * z; i++) add(v.copy(p).add({ x: rnd(7) * z, y: rnd(4), z: rnd(7) * z }), .35 + Math.random() * .5, (2.4 + Math.random() * 3.2) * z, 2, new THREE.Vector3(rnd(46) * z, rnd(30), rnd(46) * z - SCROLL * .75)); for (let i = 0; i < 5 * few * z; i++) add(p, .7 + Math.random() * .7, (1.8 + Math.random() * 1.8) * z, 0, new THREE.Vector3(rnd(26), 6 + rnd(16), rnd(26) - SCROLL * .5)); }
export const spark = (u, w) => { for (let i = 0; i < 2; i++) add(put(u + rnd(2), w), .13 + Math.random() * .1, .9 + Math.random() * .6, 2, new THREE.Vector3(rnd(70), rnd(30), rnd(50) + 20 - SCROLL)); };
export const jolt = k => { kick = Math.max(kick, k); };
// 격추된 적은 앞으로 가던 힘을 안고 실제 땅과 물로 떨어진다
export function wreck(f) { const o = { kind: f.kind, p: put(f.u, f.w, new THREE.Vector3()), v: new THREE.Vector3((f.u - f.pu) * 42 + rnd(16), 12 + Math.random() * 10, -SCROLL * .86 - (f.w - f.pw) * 42), r: new THREE.Vector3(rnd(5), 0, rnd(13)), e: new THREE.Euler(0, f.yaw, -f.bank, 'YXZ'), t: 0 }; o.o = o.p.clone(); wrecks.push(o); if (wrecks.length > 14) wrecks.shift(); }
export function stepView(dt) { kick = Math.max(0, kick - dt * 2.6);
  for (const o of wrecks) { o.t += dt; o.o.copy(o.p); o.v.y -= 88 * dt; o.v.x *= 1 - dt * .5; o.v.z *= 1 - dt * .25; o.p.addScaledVector(o.v, dt); o.e.x += o.r.x * dt; o.e.z += o.r.z * dt; if (Math.random() < .8 * few + .1) add(o.p, .7 + Math.random() * .5, 1.7 + Math.random() * 1.2, Math.random() < .45 ? 2 : 0, new THREE.Vector3(rnd(8), rnd(8), rnd(8) - SCROLL * .4));
    const g = Math.max(0, landY(o.p.x, -o.p.z)), wet = landY(o.p.x, -o.p.z) < -.5; if (o.p.y <= g + 1) { o.done = true; o.p.y = g + 2; for (let i = 0; i < 14 * few; i++) add(o.p, .7 + Math.random() * .8, 4 + Math.random() * 5, wet ? 0 : 2, new THREE.Vector3(rnd(30), 14 + Math.random() * (wet ? 60 : 32), rnd(30))); for (let i = 0; i < 6 * few; i++) add(o.p, 1.6 + Math.random(), 5 + Math.random() * 4, 0, new THREE.Vector3(rnd(16), 12 + Math.random() * 14, rnd(16))); } }
  for (let i = wrecks.length; i--;) if (wrecks[i].done) wrecks.splice(i, 1); }
export const clearView = () => { wrecks.length = 0; kick = 0; };
// ── 내 기체를 놀이판 자리에 놓는다 ──
const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), qx = new THREE.Quaternion(), qz = new THREE.Quaternion(); let old = null, cur = null;
export function pose(m, dt) { const j = jets[0]; put(m.u, m.w, j.pos); j.q.setFromAxisAngle(X, Math.max(-.16, Math.min(.2, -m.vw * .0016))).multiply(qz.setFromAxisAngle(Z, -m.bank - m.spin)); Object.assign(j, { s: S.s + m.w, burn: Math.min(1, .3 + Math.max(0, m.vw) * .006), g: 1.8 + Math.abs(m.bank) * 3, mach: .6, sweep: 0, dead: m.dead > 0 ? 1 : 0, safe: m.safe }); if (m.dead <= 0) record(); else j.hist.length = 0; old = cur; cur = { p: j.pos.clone(), q: j.q.clone(), s: S.s, u: m.u }; if (!old || old.p.distanceTo(cur.p) > 30) old = cur; }
// ── 카메라 ──
const fit = a => { const t = Math.max(0, Math.min(1, (a - .5) / 1.1)), m = (x, y) => x + (y - x) * t; return { H: m(168, 106), C: m(86, 95), tilt: m(22, 30.5) * Math.PI / 180, fov: m(52, 62), pan: m(.34, .2) }; };
export const halfOf = a => 44 + 31 * Math.max(0, Math.min(1, (a - .5) / 1.1));
const P0 = new THREE.Vector3(), T0 = new THREE.Vector3(), P1 = new THREE.Vector3(), T1 = new THREE.Vector3(), pp = new THREE.Vector3(), pq = new THREE.Quaternion(), M4 = new THREE.Matrix4(), one = new THREE.Vector3(1.24, 1.24, 1.24), eu = new THREE.Euler(0, 0, 0, 'YXZ'); let panU = 0;
// top: 0 옆에서 따라가는 대기 시점, 1 내려다보는 전투 시점
export function show(cam, k, top, t) { const s = old.s + (cur.s - old.s) * k, b = Math.floor(s / L) * L, x0 = road(s), u = old.u + (cur.u - old.u) * k, lerp = (a, b) => a + (b - a) * k; panU += (u - panU) * .12; const f = fit(cam.aspect), up = cam.aspect < 1 ? 1.5 : 1;
  P1.set(x0 + panU * f.pan, Y + f.H, -(s - f.C) + b); T1.copy(P1).add(pp.set(0, -Math.cos(f.tilt), -Math.sin(f.tilt)).multiplyScalar(f.H));
  pp.lerpVectors(old.p, cur.p, k); pp.z += b; const a = .55 + Math.sin(t * .16) * .22; P0.set(pp.x + Math.sin(a) * 32 * up, pp.y + 8.5 + Math.sin(t * .23) * 2, pp.z + Math.cos(a) * 32 * up); T0.copy(pp); T0.x -= cam.aspect > 1.2 ? 1.5 : 0; T0.y += cam.aspect < 1 ? 1 : 0;
  const e = top * top * (3 - 2 * top); cam.position.lerpVectors(P0, P1, e); T0.lerp(T1, e); if (kick > .01) { cam.position.x += rnd(3.4) * kick; cam.position.z += rnd(3.4) * kick; } cam.up.set(0, 1, 0); cam.fov = (cam.aspect < 1 ? 60 : 46) * (1 - e) + f.fov * e; cam.updateProjectionMatrix(); cam.lookAt(T0); cam.updateMatrixWorld();
  const j = jets[0]; j.pos.copy(pp); j.pos.z -= b; pq.slerpQuaternions(old.q, cur.q, k); j.q.copy(pq); syncJets(b); j.pos.copy(cur.p); j.q.copy(cur.q);
  // 적과 잔해
  const n = { scout: 0, fighter: 0 }, set = (kind, p, F) => { const K = packs[kind], i = n[kind]; if (i >= KIND[kind].n) return; K.m.setMatrixAt(i, M4.compose(p, pq, one)); K.f.setX(i, F); n[kind]++; };
  if (top > 0) for (const o of S.foes) if (o.age > 0) { pq.setFromEuler(eu.set(0, o.yaw, -o.bank)); set(o.kind, pp.set(x0 + lerp(o.pu, o.u), Y, -(s + lerp(o.pw, o.w)) + b), o.flash); }
  for (const o of wrecks) { pq.setFromEuler(o.e); pp.lerpVectors(o.o, o.p, k); pp.z += b; set(o.kind, pp, -Math.min(1, .3 + o.t)); }
  for (const q in packs) { const K = packs[q]; K.m.count = n[q]; K.m.instanceMatrix.needsUpdate = K.f.needsUpdate = true; }
  // 탄
  let i = 0; const dot = (u, w, dx, dy, kind, z) => { if (i >= MAX) return; iP.setXYZ(i, x0 + u, Y, -(s + w) + b); iD.setXYZW(i, dx, -dy, kind, z); i++; };
  if (S.me && top > .5) { const m = S.me; for (const o of S.mine) dot(lerp(o.pu, o.u), lerp(o.pw, o.w), 0, 1, 0, 0); for (const o of S.foes) if (o.warn > 0) dot(lerp(o.pu, o.u), lerp(o.pw, o.w) - 8, 0, 1, 4, o.warn); for (const o of S.foe) dot(lerp(o.pu, o.u), lerp(o.pw, o.w), 0, 1, 1, 0);
    if (S.on && m.dead <= 0) { const U = lerp(m.pu, m.u), W = lerp(m.pw, m.w); if (m.gun > .055) for (const q of [-1, 1]) dot(U + q * 2.3, W + 7.5, 0, 1, 2, 0); dot(U, W, 0, 1, 3, 0); } }
  shotsMesh.geometry.instanceCount = i; iP.needsUpdate = iD.needsUpdate = true; return b; }
