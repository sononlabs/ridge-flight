// 물방울로 산을 깎고(수력 침식) 높이·물길을 data/ 에 저장한다.  node tools/bake.mjs
import { writeFileSync } from 'node:fs';
import { hill, keepOpen } from '../src/hills.js';
import { L, cx, wrap, smooth } from '../src/course.js';
const t0 = Date.now(), log = m => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', m);
let seed = 7; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function make(W, H, cell, drops, detail) {
  const h = new Float32Array(W * H), X = i => (i + .5 - W / 2) * cell, S = j => (j + .5) * cell;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) h[j * W + i] = hill(X(i), S(j), detail);
  const flow = new Float32Array(W * H); if (!drops) return { h, flow, X, S };
  const base = h.slice(), g = [0, 0, 0];
  const at = (x, y) => { const i = x | 0, j = y | 0, u = x - i, v = y - j, a = h[j*W+i], b = h[j*W+i+1], k = ((j + 1) % H) * W + i, c = h[k], d = h[k+1];
    g[0] = (b-a)*(1-v)+(d-c)*v; g[1] = (c-a)*(1-u)+(d-b)*u; g[2] = (a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v; };
  for (let n = 0; n < drops; n++) {
    let x = 1 + rnd() * (W - 3), y = rnd() * H, dx = 0, dy = 0, v = 1, w = 1, sed = 0;
    for (let k = 0; k < 90; k++) {
      if (y >= H) y -= H; if (y < 0) y += H; if (y >= H) y = 0;
      const i = x | 0, j = y | 0, u = x - i, f = y - j; at(x, y); const h0 = g[2]; if (h0 < -8) break;
      dx = dx * .08 - g[0] * .92; dy = dy * .08 - g[1] * .92; const l = Math.hypot(dx, dy); if (l < 1e-5) break; dx /= l; dy /= l;
      const nx = x + dx; let ny = y + dy; if (nx < 1 || nx > W - 3) break; if (ny >= H) ny -= H; if (ny < 0) ny += H; if (ny >= H) ny = 0;
      at(nx, ny); const dh = g[2] - h0, cap = Math.max(-dh / cell, .012) * v * w * cell * 1.5;
      const jj = (j + 1) % H, a = j*W+i, c = jj*W+i; flow[a] += w;
      if (sed > cap || dh > 0) { const q = dh > 0 ? Math.min(dh, sed) : (sed - cap) * .3; sed -= q; h[a] += q*(1-u)*(1-f); h[a+1] += q*u*(1-f); h[c] += q*(1-u)*f; h[c+1] += q*u*f; }
      else { const q = Math.min((cap - sed) * .3, -dh) * .8; sed += q; h[a] -= q*(1-u)*(1-f); h[a+1] -= q*u*(1-f); h[c] -= q*(1-u)*f; h[c+1] -= q*u*f; }
      v = Math.min(6, Math.sqrt(Math.max(0, v * v - dh * .8))); w *= .985; x = nx; y = ny;
    }
  }
  log('빗방울 ' + drops);
  // 열 침식: 바늘처럼 솟은 점만 정리
  for (let p = 0; p < 2; p++) for (let j = 0; j < H; j++) for (let i = 1; i < W - 1; i++) { const k = j*W+i, m = (h[k-1] + h[k+1] + h[((j+1)%H)*W+i] + h[((j+H-1)%H)*W+i]) / 4; if (Math.abs(h[k] - m) > cell * .5) h[k] += (m - h[k]) * .5; }
  // 넓은 모양은 되돌리고, 가파른 면은 층층이 부순다
  const R = Math.round(140 / cell), blur = src => { let a = src; for (const ax of [0, 1]) { const o = new Float32Array(W * H); if (ax) for (let i = 0; i < W; i++) { let t = 0; for (let k = -R; k <= R; k++) t += a[((k + H) % H) * W + i]; for (let j = 0; j < H; j++) { o[j*W+i] = t / (2*R+1); t += a[((j+R+1)%H)*W+i] - a[((j-R+H)%H)*W+i]; } }
    else for (let j = 0; j < H; j++) { const c = q => a[j*W + Math.min(W-1, Math.max(0, q))]; let t = 0; for (let k = -R; k <= R; k++) t += c(k); for (let i = 0; i < W; i++) { o[j*W+i] = t / (2*R+1); t += c(i+R+1) - c(i-R); } } a = o; } return a; };
  const diff = blur(base.map((v, k) => v - h[k]));
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j*W+i; h[k] += diff[k] * .9; }
  const src = h.slice();
  for (let j = 0; j < H; j++) for (let i = 1; i < W - 1; i++) { const k = j*W+i, sl = Math.hypot(src[k+1]-src[k-1], src[((j+1)%H)*W+i]-src[((j+H-1)%H)*W+i]) / (2*cell), st = 34, y = src[k] + Math.sin(X(i)*.013)*9 + Math.sin(S(j)*.011)*9, f = y/st - Math.floor(y/st), q = smooth(.25, .8, f) - f; h[k] += q * st * .62 * smooth(.75, 1.5, sl); }
  return { h, flow, X, S };
}
const W = 512, H = 2048, C = 6, FW = 640, FH = 512, FC = 24;
const near = make(W, H, C, 1500000, true), flat = make(W, H, C, 0, false), far = make(FW, FH, FC, 260000, true); log('지형 셋');
for (const m of [near, flat]) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) m.h[j*W+i] = keepOpen(m.X(i), m.S(j), m.h[j*W+i]);
for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) far.h[j*FW+i] = keepOpen(far.X(i), far.S(j), far.h[j*FW+i]);
// 강: 물이 많이 지난 낮은 곳을 잇는 한 줄 (동적 계획법), 바다 쪽 해안 10560 → 호수 3680
const lg = near.flow.map(v => Math.log1p(v)); let mx = 0; for (const v of lg) mx = Math.max(mx, v);
const j0 = Math.floor(10270 / C), N = Math.floor((L - 10270 + 3700) / C), cost = [], from = [];
for (let n = 0; n < N; n++) { const j = (j0 + n) % H, c = new Float64Array(W).fill(1e18), f = new Int16Array(W), s = near.S(j), mid = cx(s);
  for (let i = 2; i < W - 2; i++) { const d = Math.abs(near.X(i) - mid - Math.sin(s / 260) * 45), pen = d * d * .0009 + Math.max(0, near.h[j*W+i]) * .5 - lg[j*W+i] / mx * 9 + (Math.abs(s - 3400) < 330 && d > 20 ? 1e4 : 0);
    if (!n) { c[i] = pen; continue; } for (let k = -2; k <= 2; k++) { const v = cost[n-1][i+k] + Math.abs(k) * 1.2; if (v < c[i]) { c[i] = v; f[i] = k; } } c[i] += pen; } cost.push(c); from.push(f); }
let i = cost[N-1].indexOf(Math.min(...cost[N-1])); let rx = new Float64Array(N); for (let n = N - 1; n >= 0; n--) { rx[n] = near.X(i); i += from[n][i]; }
for (let p = 0; p < 3; p++) rx = rx.map((v, n) => { let t = 0, c = 0; for (let k = -12; k <= 12; k++) if (rx[n+k] !== undefined) { t += rx[n+k]; c++; } return t / c; });
let lev = new Float64Array(N); for (let n = 0; n < N; n++) { const j = (j0+n)%H, i = Math.round(rx[n]/C + W/2 - .5); lev[n] = near.h[j*W+i]; }
for (let p = 0; p < 3; p++) lev = lev.map((v, n) => { let t = 0, c = 0; for (let k = -25; k <= 25; k++) if (lev[n+k] !== undefined) { t += lev[n+k]; c++; } return t / c; });
const river = new Uint8Array(W * H);
for (let n = 0; n < N; n++) { const j = (j0+n)%H, sl = n ? (rx[Math.min(N-1,n+3)] - rx[Math.max(0,n-3)]) / (6*C) : 0, w = 10 + 4 * Math.sin(n * .031);
  for (let i = 0; i < W; i++) { const d = Math.abs(near.X(i) - rx[n]) / Math.hypot(1, sl) - w; if (d > 90) continue; const k = j*W+i, a = lev[n] - 2 + Math.max(0, d) * .06, t = 1 - smooth(2, 85, d);
    for (const m of [near, flat]) if (m === near || d < 60) m.h[k] += (Math.min(m.h[k], a) - m.h[k]) * t; if (d < 0) near.h[k] = flat.h[k] = lev[n] - 2; river[k] = Math.max(0, Math.min(255, 128 - d * 6)); } }
for (const m of [near, flat, far]) for (let k = 0; k < m.h.length; k++) { const v = m.h[k]; if (v < 0) m.h[k] = v > -12 ? v * .4 : -4.8 + (v + 12) * 1.15; } // 물가에 얕은 턱을 남긴다
const u16 = h => Buffer.from(Uint16Array.from(h, v => Math.round(Math.min(65535, Math.max(0, (v + 100) * 40)))).buffer), out = (n, b) => writeFileSync(new URL('../data/' + n, import.meta.url), b);
out('near.bin', u16(near.h)); out('flat.bin', u16(flat.h)); out('far.bin', u16(far.h));
const aux = new Uint8Array(W * H * 2); for (let k = 0; k < W * H; k++) { aux[k*2] = lg[k] / mx * 255; aux[k*2+1] = river[k]; } out('extra.bin', aux);
const stat = a => { let lo = 1e9, hi = -1e9; for (const v of a) { lo = Math.min(lo, v); hi = Math.max(hi, v); } return lo.toFixed(0) + '~' + hi.toFixed(0) + 'm'; }; log('완료 ' + [near.h, flat.h, far.h].map(stat).join(' '));
