// 여섯 기체를 코드로 만든다. 기수 -z, 오른쪽 +x, 위 +y. 재질 번호: 0 도장 1 노즐 금속 2 캐노피 3 노즐 속 4 날개 앞전/금속 5 보조 도장
import * as THREE from 'three';
class B { constructor() { this.p = []; this.n = []; this.m = []; }
  tri(a, b, c, m, na, nb, nc) { if (!na) { const u = new THREE.Vector3(b[0]-a[0], b[1]-a[1], b[2]-a[2]), v = new THREE.Vector3(c[0]-a[0], c[1]-a[1], c[2]-a[2]); u.cross(v); if (u.lengthSq() < 1e-12) return; u.normalize(); na = nb = nc = [u.x, u.y, u.z]; }
    this.p.push(...a, ...b, ...c); this.n.push(...na, ...nb, ...nc); this.m.push(m, m, m); }
  // 단면을 이어 만든 몸통. st: [z, x, y, 반폭, 반높이, 각짐(2=타원)]
  loft(st, m, o = {}) { const N = o.n || 28, P = [], V = [];
    const fine = []; for (let i = 0; i < st.length - 1; i++) { const a = st[Math.max(0, i-1)], b = st[i], c = st[i+1], d = st[Math.min(st.length-1, i+2)], K = o.k || 5; for (let k = 0; k < K; k++) { const t = k / K; fine.push(b.map((_, q) => { const A = b[q], C = c[q]; if (o.lin) return A + (C-A)*t; const m0 = i ? (c[q]-a[q])/2 : C-A, m1 = i < st.length-2 ? (d[q]-b[q])/2 : C-A, t2 = t*t, t3 = t2*t; return (2*t3-3*t2+1)*A+(t3-2*t2+t)*m0+(-2*t3+3*t2)*C+(t3-t2)*m1; })); } } fine.push(st.at(-1));
    for (const [z, x, y, rx, ry, e] of fine) { const r = []; for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = 2 / Math.max(1.4, e); r.push([x + Math.sign(c) * Math.abs(c) ** q * Math.max(rx, 0), y + Math.sign(s) * Math.abs(s) ** q * Math.max(ry, 0), z]); } P.push(r); }
    const M = P.length; for (let i = 0; i < M; i++) V.push(P[i].map((p, k) => { const a = P[Math.min(M-1, i+1)][k], b = P[Math.max(0, i-1)][k], c = P[i][(k+1)%N], d = P[i][(k+N-1)%N]; const u = new THREE.Vector3(c[0]-d[0], c[1]-d[1], c[2]-d[2]).cross(new THREE.Vector3(a[0]-b[0], a[1]-b[1], a[2]-b[2])); if (u.lengthSq() < 1e-10) return [0, 0, i ? 1 : -1]; u.normalize(); return [u.x, u.y, u.z]; }));
    for (let i = 0; i < M - 1; i++) for (let k = 0; k < N; k++) { const q = (k+1)%N, mm = typeof m === 'function' ? m(P[i][k], P[i][q]) : m; this.tri(P[i][k], P[i][q], P[i+1][k], mm, V[i][k], V[i][q], V[i+1][k]); this.tri(P[i][q], P[i+1][q], P[i+1][k], mm, V[i][q], V[i+1][q], V[i+1][k]); }
    const cap = (r, m2, f) => { const c = [0, 1, 2].map(q => r.reduce((t, p) => t + p[q], 0) / N); for (let k = 0; k < N; k++) f ? this.tri(c, r[k], r[(k+1)%N], m2) : this.tri(c, r[(k+1)%N], r[k], m2); };
    if (o.front !== undefined) cap(P[0], o.front, false); if (o.back !== undefined) cap(P[M-1], o.back, true); return this; }
  // 날개판: 뿌리와 끝의 [앞전점, 뒷전점, 두께]
  wing(r, t, m, o = {}) { const K = 9, sec = ([l, e, th], up) => { const d = [e[0]-l[0], e[1]-l[1], e[2]-l[2]], out = []; for (let k = 0; k < K; k++) { const u = (k / (K-1)) ** 1.6, h = th * 2.6 * Math.sqrt(u) * (1 - u) ** .9 * .5; out.push([l[0]+d[0]*u+up[0]*h, l[1]+d[1]*u+up[1]*h, l[2]+d[2]*u+up[2]*h]); } return out; };
    const s = new THREE.Vector3(t[0][0]-r[0][0], t[0][1]-r[0][1], 0).normalize(), up = [-s.y, s.x, 0], dn = [s.y, -s.x, 0], flip = o.flip ? -1 : 1, S = 6;
    for (const sg of [up, dn]) { const rows = []; for (let j = 0; j <= S; j++) { const f = j / S, mix = (a, b) => a.map((v, i) => v + (b[i] - v) * f); rows.push(sec([mix(r[0], t[0]), mix(r[1], t[1]), r[2] + (t[2]-r[2]) * f], sg)); }
      const nn = rows.map((R, j) => R.map((p, k) => { const a = R[Math.min(K-1,k+1)], b = R[Math.max(0,k-1)], c = rows[Math.min(S,j+1)][k], d = rows[Math.max(0,j-1)][k]; const u = new THREE.Vector3(a[0]-b[0],a[1]-b[1],a[2]-b[2]).cross(new THREE.Vector3(c[0]-d[0],c[1]-d[1],c[2]-d[2])); u.normalize(); if (u.x*sg[0]+u.y*sg[1] < 0) u.negate(); return [u.x,u.y,u.z]; }));
      for (let j = 0; j < S; j++) for (let k = 0; k < K-1; k++) { const q = k === 0 ? 4 : m, A = [rows[j][k], nn[j][k]], Bq = [rows[j][k+1], nn[j][k+1]], C = [rows[j+1][k], nn[j+1][k]], D = [rows[j+1][k+1], nn[j+1][k+1]]; const f = (sg === up) === (s.x >= 0);
        const T = (a, b, c) => this.tri(a[0], b[0], c[0], q, a[1], b[1], c[1]); if (f) { T(A, Bq, C); T(Bq, D, C); } else { T(A, C, Bq); T(Bq, C, D); } } }
    const a = sec(t, up), b = sec(t, dn); for (let k = 0; k < K-1; k++) { this.tri(a[k], a[k+1], b[k], m); this.tri(b[k], a[k+1], b[k+1], m); this.tri(a[k+1], a[k], b[k], m); this.tri(a[k+1], b[k], b[k+1], m); } return this; }
  nozzle(x, y, z, r, len = 1.5, ry = r) { this.loft([[z-.1,x,y,r*1.08,ry*1.08,2],[z+len*.5,x,y,r*1.06,ry*1.06,2],[z+len,x,y,r*.86,ry*.86,2]], 1, { n: 24, k: 3 }); // 바깥 꽃잎과 안쪽 통
    const N = 24; for (let k = 0; k < N; k++) { const a = k/N*6.28318, b = (k+1)/N*6.28318, P = (t, f, q) => [x+Math.cos(t)*r*f, y+Math.sin(t)*ry*f, q], A = P(a,.86,z+len), C = P(b,.86,z+len), D = P(a,.7,z+.25), F = P(b,.7,z+.25); this.tri(A, C, D, 3); this.tri(C, F, D, 3); this.tri([x,y,z+.25], D, F, 3); } return this; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('aMat', new THREE.Float32BufferAttribute(this.m, 1));
    // 틈 그늘: 몸통 가까이 파인 곳을 정점마다 어림한다
    g.computeBoundingSphere(); return g; } }
const both = f => { f(1); f(-1); };
const canopy = (b, z, y, l, w, h) => b.loft([[z-l*.55,0,y,.05,.05,2],[z-l*.3,0,y+.05,w*.75,h*.62,2],[z,0,y+.06,w,h,2],[z+l*.35,0,y+.04,w*.85,h*.72,2],[z+l*.7,0,y,.1,.08,2]], 2, { n: 20 });
function player() { const b = new B(); // 가변익 쌍발기
  b.loft([[-10.2,0,.05,.03,.03,2],[-9.2,0,.08,.36,.34,2],[-7.6,0,.16,.68,.7,2],[-5.6,0,.28,.82,.92,2.2],[-3.4,0,.3,.9,.98,2.4],[-1,0,.22,1.05,.86,2.6],[2,0,.12,1.3,.6,2.6],[5.2,0,.02,1.15,.32,2.4],[7.9,0,-.02,.7,.08,2.2]], p => p[1] < -.05 ? 5 : 0, { n: 36 });
  canopy(b, -5.5, 1.02, 4.6, .56, .74);
  both(q => { b.loft([[-3.9,1.62*q,-.18,.66,.82,5],[-3.2,1.64*q,-.18,.7,.86,4.4],[-1,1.62*q,-.2,.78,.86,3],[2.6,1.6*q,-.12,.84,.84,2.2],[5.6,1.58*q,-.05,.82,.82,2],[7.1,1.56*q,-.02,.74,.74,2]], p => p[1] < -.45 ? 5 : 0, { n: 30, front: 3 });
    b.nozzle(1.56*q, -.02, 7.05, .72, 1.5);
    b.wing([[.7*q,.38,-5],[.7*q,.3,4.6],.5],[[2.95*q,.3,-1.5],[2.95*q,.28,3.4],.3],0);
    b.wing([[1.9*q,-.05,5],[1.9*q,-.05,8.1],.2],[[4.9*q,-.12,7.6],[4.9*q,-.12,8.8],.07],0);
    b.wing([[1.55*q,.6,3.6],[1.55*q,.6,7.4],.2],[[2.05*q,3.25,6.3],[2.05*q,3.25,8],.07],0);
    b.wing([[1.5*q,-.7,5],[1.5*q,-.7,6.8],.12],[[1.8*q,-1.4,5.9],[1.8*q,-1.4,6.8],.05],5); });
  const w = q => new B().wing([[-.5*q,0,-2.1],[-.5*q,0,2.5],.46],[[7*q,-.12,.1],[7*q,-.12,2],.14],0).geo();
  return { body: b.geo(), wings: [w(1), w(-1)], pivot: [2.7, .3, .9], tips: [[9.7,.18,2.6],[-9.7,.18,2.6]], noz: [[1.56,-.02,8.5,.72],[-1.56,-.02,8.5,.72]], col: ['#8f979f','#b9bfc4','#d8482c'] }; }
function delta(o) { const b = new B(), L = o.l || 7.4; // 단발 삼각익 + 귀날개
  b.loft([[-L-1.2,0,0,.03,.03,2],[-L+.2,0,.05,.42,.42,2],[-L+2.6,0,.14,.72,.78,2.2],[-1,0,.1,.95,.95,2.4],[3,0,.05,.95,.88,2.2],[6.4,0,.02,.72,.72,2]], p => p[1] < -.2 ? 5 : 0, { n: 32 }); canopy(b, -L+3.4, .72, 3.6, .48, .62);
  both(q => { b.loft([[-2.6,.95*q,-.2,.38,.6,4],[-1,.98*q,-.2,.45,.66,3],[2.5,.8*q,-.1,.3,.5,2]], 0, { n: 20, front: 3 });
    b.wing([[.8*q,-.12,-2.6],[.8*q,-.12,5.6],.4],[[o.span*q,-.2,4.1],[o.span*q,-.2,5.5],.08],0); if (o.canard) b.wing([[.7*q,.35,-4],[.7*q,.35,-2.4],.14],[[2.6*q,.45,-2.6],[2.6*q,.45,-1.9],.05],5); });
  b.wing([[0,.7,2.2],[0,.7,6.4],.2],[[0.001,3.5,5.4],[0.001,3.5,6.9],.07],5); b.nozzle(0,.02,6.3,.68,1.4);
  return { body: b.geo(), tips: [[o.span,-.2,5.4],[-o.span,-.2,5.4]], noz: [[0,.02,7.7,.68]], col: o.col }; }
function twin(o) { const b = new B(); // 쌍발 쌍수직꼬리
  b.loft([[-8.6,0,0,.03,.03,2],[-7.4,0,.05,.42,.4,2],[-5,0,.2,.78,.86,2.2],[-1,0,.2,1.05,.84,2.6],[3,0,.1,1.2,.5,2.6],[6.8,0,0,.6,.12,2.2]], 0, { n: 32 }); canopy(b, -4.7, .86, 4, .5, .66);
  both(q => { b.loft([[-2.6,1.35*q,-.25,.55,.68,4.5],[0,1.35*q,-.22,.66,.72,3],[4,1.2*q,-.05,.7,.7,2],[6.2,1.1*q,0,.62,.62,2]], 5, { n: 26, front: 3 }); b.nozzle(1.1*q,0,6.1,.6,1.3);
    b.wing([[.8*q,.3,-6],[.8*q,.3,-1],.2],[[1.9*q,.26,-1.5],[1.9*q,.26,-.8],.06],0); b.wing([[1.2*q,.1,o.rl],[1.2*q,.1,o.rt],.36],[[o.span*q,0,o.tl],[o.span*q,0,o.tt],.09],0);
    b.wing([[1.5*q,0,4.8],[1.5*q,0,7.2],.16],[[4*q,-.05,6.8],[4*q,-.05,8],.05],0); b.wing([[1.35*q,.5,3],[1.35*q,.5,6.2],.18],[[2.2*q,3,5],[2.2*q,3,6.5],.06],5); });
  return { body: b.geo(), tips: [[o.span,0,o.tt-.1],[-o.span,0,o.tt-.1]], noz: [[1.1,0,7.4,.6],[-1.1,0,7.4,.6]], col: o.col }; }
function stealth() { const b = new B(); // 납작한 스텔스기, 네모 노즐
  b.loft([[-9.2,0,0,.03,.02,1.5],[-6.8,0,.06,.95,.42,1.5],[-3.4,0,.16,1.6,.76,1.6],[1,0,.12,2.1,.72,1.7],[5,0,.04,1.7,.42,1.9],[6.6,0,0,1.3,.24,2.6]], 0, { n: 28 }); canopy(b, -5, .5, 4.2, .5, .56);
  both(q => { b.wing([[1.2*q,.06,-3],[1.2*q,.06,5.4],.42],[[6.9*q,-.02,2.9],[6.9*q,-.02,4.1],.08],0); b.wing([[1.5*q,.25,3.2],[1.5*q,.25,6.2],.16],[[3.5*q,2.2,5.6],[3.5*q,2.2,6.9],.05],0); b.wing([[1.5*q,0,5],[1.5*q,0,7],.12],[[3.8*q,0,7],[3.8*q,0,7.8],.04],0); b.nozzle(.68*q,0,6.3,.52,.8,.2); });
  return { body: b.geo(), tips: [[6.9,-.02,4],[-6.9,-.02,4]], noz: [[.68,0,7.1,.4],[-.68,0,7.1,.4]], col: ['#24272c','#17191d','#24272c'], dull: 1 }; }
export const models = () => [player(), delta({ span: 5.2, canard: 1, col: ['#c2241d','#e9e4da','#f0ece4'] }), twin({ span: 6.7, rl: -1.6, rt: 4.6, tl: 1.8, tt: 3.8, col: ['#f0b01c','#3a3d42','#26282c'] }),
  stealth(), delta({ span: 4.9, canard: 0, l: 7.9, col: ['#3f7d4a','#cfd6cf','#e8e34a'] }), twin({ span: 6.9, rl: .4, rt: 5, tl: -2.4, tt: -.6, col: ['#e7eaee','#2d62b8','#2d62b8'] })];
