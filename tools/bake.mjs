// 물방울로 산을 깎고(수력 침식) 높이·물길을 data/ 에 저장한다.  node tools/bake.mjs
import { writeFileSync } from 'node:fs';
import { hill, keepOpen } from '../src/hills.js';
import { L, cx, smooth } from '../src/course.js'; import { make, log } from './erode.mjs';
const W = 512, H = 2048, C = 6, FW = 640, FH = 512, FC = 24;
const near = make(hill, W, H, C, 1500000, true), flat = make(hill, W, H, C, 0, false), far = make(hill, FW, FH, FC, 260000, true); log('지형 셋');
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
