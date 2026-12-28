// 구름바다의 땅: 구름 밑의 낮은 고원과, 구름을 뚫고 솟는 봉우리
import { L, cx, cy, wrap, smooth } from './course.js'; import { noise } from './hills.js'; import { PEAKS } from './clouds3.js';
const ridged = (x, s, n, oct, k) => { let a = 1, t = 0, w = 1, m = 0; for (let o = 0; o < oct; o++) { let r = Math.max(0, 1 - Math.abs(noise(x, s, n << o, k + o)) * 1.6); r *= r; t += r * a * w; m += a; w = Math.min(1, r * 1.6); a *= .5; } return t / m; };
const gap = (a, b) => { let d = wrap(a - b); return d > L / 2 ? d - L : d; };
// 먼 곳의 봉우리들: 칸마다 하나씩, 코스에서 1,300m 넘게 떨어진 곳에만
const CELL = 1536, FAR = []; for (let j = 0; j < 8; j++) for (let i = -5; i <= 4; i++) { const r = k => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); }, x = (i + .2 + r(1) * .6) * CELL, s = (j + .2 + r(2) * .6) * CELL; if (Math.abs(x - cx(s)) > 1700 && r(3) > .22) FAR.push([s, x, 1080 + r(4) * 440, 1250 + r(5) * 500]); }
const ALL = PEAKS.map(([s, o, h, r]) => [s, cx(s) + o, h, r]).concat(FAR);
export function hill(x, s, detail) { const wx = detail ? noise(x, s, 30, 61) * 70 + noise(x, s, 80, 62) * 24 : 0, ws = detail ? noise(x, s, 30, 63) * 70 + noise(x, s, 80, 64) * 24 : 0, r = detail ? ridged(x, s, 14, 6, 65) : .5; let h = 90 + noise(x, s, 8, 66) * 70 + 150 * r;
  for (const [a, X, H, R] of ALL) { const ds = gap(s, a) + ws, dx = x - X + wx; if (Math.abs(ds) > R || Math.abs(dx) > R) continue; const d = Math.hypot(dx, ds); if (d > R) continue; const an = Math.atan2(dx, ds), rib = detail ? .5 + .5 * Math.cos(an * 5 + a + noise(x, s, 40, 67) * 1.6) : .5, k = 1 - d / R; h = Math.max(h, H * Math.pow(k, 1.12) * (1 - .3 * (1 - r) * smooth(0, .35, 1 - k)) - rib * 130 * smooth(0, .12, 1 - k) * k * 1.6); } return Math.min(h, 1525); }
// 침식 뒤에 길을 비운다
export function keepOpen(x, s, h) { const d = Math.abs(x - cx(s)); return d < 150 ? Math.min(h, cy(s) - 130 + Math.max(0, d - 70) * 2.4) : h; }
