// 칼날 협곡의 땅. 코스에 가장 가까운 곳까지의 거리로 벽을 세운다.
import { L, cx, cy, wrap, smooth, table } from './course.js'; import { noise } from './hills.js'; import { WIDE, DAMS, PILLARS } from './canyon.js';
const N = L / 8, PX = new Float64Array(N); for (let i = 0; i < N; i++) PX[i] = cx(i * 8);
export function near2(x, s) { // [거리, 그 지점의 s]
  const j = Math.round(s / 8), w = Math.min(60, Math.ceil(Math.abs(x - cx(s)) / 8) + 1); let b = 1e18, at = 0; for (let k = -w; k <= w; k++) { const p = PX[((j + k) % N + N) % N] - x, q = (j + k) * 8 - s, d = p * p + q * q; if (d < b) { b = d; at = j + k; } }
  let o = 1e18, S = 0; for (const e of [-1, 0]) { const a = at + e, x0 = PX[(a % N + N) % N], x1 = PX[((a + 1) % N + N) % N], dx = x1 - x0, t = Math.min(1, Math.max(0, ((x - x0) * dx + (s - a * 8) * 8) / (dx * dx + 64))), d = Math.hypot(x0 + dx * t - x, (a + t) * 8 - s); if (d < o) { o = d; S = (a + t) * 8; } } return [o, S]; }
const ridged = (x, s, n, oct, k) => { let a = 1, t = 0, w = 1, m = 0; for (let o = 0; o < oct; o++) { let r = Math.max(0, 1 - Math.abs(noise(x, s, n << o, k + o)) * 1.6); r *= r; t += r * a * w; m += a; w = Math.min(1, r * 1.6); a *= .48; } return t / m; };
const gap = (a, b) => { const d = Math.abs(wrap(a) - b); return Math.min(d, L - d); };
// 협곡 바닥: 물길, 자갈 둔치, 가로막는 암벽
function bed(d, w, S, x, s) { let h = -6 + 6 * smooth(w * .22, w * .4, d) + 9 * smooth(w * .36, w * .95, d) + noise(x, s, 150, 91) * 2.5; for (const [a, H, T] of DAMS) { const g = gap(S, a) + noise(x, s, 90, 93) * 22; if (g < T) h = Math.max(h, H * Math.pow(1 - smooth(T * .28, T, g), .8) + noise(x, s, 70, 92) * 16 - 8); } return h; }
export function hill(x, s, detail) { const [d, S] = near2(x, s), w = table(WIDE, S)[0], q = noise(x, s, 34, 81) * .5 + noise(x, s, 90, 82) * .3, e = d - w - Math.max(0, q) * 46 * smooth(0, 60, w), r = detail ? ridged(x, s, 11, 6, 83) : .45, far = 1 - .35 * smooth(3000, 7000, Math.abs(x));
  if (e < 0) return bed(d, w, S, x, s);
  const rim = 400 + noise(x, s, 16, 84) * 130 + noise(x, s, 48, 85) * 60, a = .5 + noise(x, s, 28, 86) * .25, l = 26 + 30 * Math.max(0, noise(x, s, 40, 87)); // 두 층으로 선 절벽과 그 사이 턱
  const wall = rim * (a * smooth(0, 20, e) + .06 * smooth(20, l + 14, e) + (.94 - a) * smooth(l + 10, l + 34, e));
  return bed(d, w, S, x, s) * (1 - smooth(0, 20, e)) + wall + (smooth(60, 760, e) * 620 * (.2 + 1.35 * r) + smooth(40, 220, e) * 90 * r) * far; }
// 침식 뒤에 다시 다듬는다: 길은 비우고, 벽은 고도 한계보다 높게, 기둥은 곧게 세운다
export function keepOpen(x, s, h, detail) { if (Math.abs(x) > 1500) return h; const [d, S] = near2(x, s), w = table(WIDE, S)[0];
  if (d < w) h = Math.min(h, bed(d, w, S, x, s) + 3); else if (d < w + 40) h = Math.min(h, bed(w, w, S, x, s) + (d - w) * (10 + 9 * Math.max(0, noise(x, s, 60, 88)))); else if (d > w + 88) h = Math.max(h, 372 + noise(x, s, 60, 89) * 40);
  if (d < 34) h = Math.min(h, cy(S) - 46);
  for (const [a, o, R, H] of PILLARS) { if (gap(s, a) > 60) continue; const X = x - cx(a) - o, Z = wrap(s) - a, p = Math.hypot(X, Z), v = detail ? noise(x, s, 260, 95) * 7 + noise(X * .6, Math.atan2(X, Z) * 200, 60, 96) * 4 : 0; if (p < R + 26) h = Math.max(h, (H + (detail ? noise(x, s, 300, 97) * 60 : 0) - p * .9) * smooth(R + 7 + v, R - 3 + v, p), (R + 26 - p) * .9); }
  return h; }
