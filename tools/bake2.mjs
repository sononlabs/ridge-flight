// 칼날 협곡 지형을 굽는다 → data/canyon-*.bin   MAP=2 node tools/bake2.mjs
import { writeFileSync } from 'node:fs'; import { MAP, cx, SITES, wrap, smooth, L } from '../src/course.js'; import { hill, keepOpen } from '../src/hills2.js'; import { make, log } from './erode.mjs';
if (MAP !== 2) throw new Error('환경 변수 MAP=2 로 실행하세요');
const W = 512, H = 2048, C = 6, FW = 640, FH = 512, FC = 24, near = make(hill, W, H, C, 700000, true), flat = make(hill, W, H, C, 0, false), far = make(hill, FW, FH, FC, 200000, true); log('지형 셋');
for (const m of [near, flat]) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) m.h[j*W+i] = keepOpen(m.X(i), m.S(j), m.h[j*W+i], m === near);
// 발사대 자리는 평평하게
for (const m of [near, flat]) for (const [s0, o] of SITES) { const X = cx(s0) + o, at = m.h[Math.floor(s0 / C) * W + Math.round(X / C + W / 2 - .5)], y = Math.max(6, at); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let g = Math.abs(m.S(j) - s0); g = Math.min(g, L - g); if (g > 60) continue; const p = Math.hypot(g, m.X(i) - X); if (p < 44) m.h[j*W+i] += (y - m.h[j*W+i]) * (1 - smooth(24, 44, p)); } }
const u16 = h => Buffer.from(Uint16Array.from(h, v => Math.round(Math.min(65535, Math.max(0, (v + 100) * 40)))).buffer), out = (n, b) => writeFileSync(new URL('../data/canyon-' + n, import.meta.url), b); out('near.bin', u16(near.h)); out('flat.bin', u16(flat.h)); out('far.bin', u16(far.h));
let mx = 0; const lg = near.flow.map(v => Math.log1p(v)); for (const v of lg) mx = Math.max(mx, v); const aux = new Uint8Array(W * H * 2); for (let k = 0; k < W * H; k++) aux[k*2] = lg[k] / mx * 255; out('extra.bin', aux);
const st = a => { let lo = 1e9, hi = -1e9; for (const v of a) { lo = Math.min(lo, v); hi = Math.max(hi, v); } return lo.toFixed(0) + '~' + hi.toFixed(0) + 'm'; }; log('완료 ' + [near.h, flat.h, far.h].map(st).join(' '));
