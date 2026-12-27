// 침식 전의 땅. 노이즈는 s 방향으로 한 바퀴마다 이어진다.
import { L, cx, cy, SLOT, TUN0, TUN1, TUN_Y, TUN_R, CITY0, CITY1, CITY_Y, wrap, smooth, table } from './course.js';
export const hash = (i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2147483647 ^ 91138233); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, s, n, k) { // 한 칸 = L/n
  const c = L / n, u = x / c + 1000, v = wrap(s) / c, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
  const f = a*a*a*(a*(a*6-15)+10), g = b*b*b*(b*(b*6-15)+10);
  const G = (p, q) => { const w = hash(i + p, (j + q) % n, k) * 6.28318; return Math.cos(w) * (a - p) + Math.sin(w) * (b - q); };
  const A = G(0,0), B = G(1,0), C = G(0,1), D = G(1,1); return ((A + (B-A)*f) + ((C + (D-C)*f) - (A + (B-A)*f)) * g) * 1.5;
}
const ridged = (x, s, n, oct, k) => { let a = 1, t = 0, w = 1, norm = 0; for (let o = 0; o < oct; o++) { let r = 1 - Math.abs(noise(x, s, n << o, k + o)) * 1.6; r = Math.max(0, r); r *= r; t += r * a * w; norm += a; w = Math.min(1, r * 1.6); a *= .48; } return t / norm; };
//        s     골짜기 반폭, 바닥 높이, 산 높이
const W = [[0,330,34,640],[1500,380,26,700],[2700,420,14,620],[3300,360,4,560],[3750,170,-26,640],[4700,230,-34,720],[5450,190,-20,520],
  [5700,240,20,420],[6300,430,26,480],[8600,470,24,430],[8950,640,-38,520],[9900,720,-40,640],[10450,520,4,600],[11200,360,36,660]];
export function hill(x, s, detail) {
  const [w, floor, amp] = table(W, s), c = cx(s), d = x - c, n1 = noise(x, s, 10, 3), n2 = noise(x, s, 24, 4);
  const e = Math.abs(d) + n1 * 170 + n2 * 70, up = Math.max(0, e - w);
  let m;
  if (detail) {
    const r = ridged(x, s, 9, 6, 20), far = 1 - .45 * smooth(2600, 7000, Math.abs(d));
    m = (smooth(0, 1050, up) * .62 + smooth(0, 330, up) * .16) * amp * (.35 + 1.5 * r) * far + smooth(20, 260, up) * 60 * r;
    m += noise(x, s, 96, 9) * 14 * smooth(-100, 100, e - w) + noise(x, s, 200, 10) * 5;
  } else { // 매끈한 원뿔 언덕
    const cell = 512; let best = 0; const j0 = Math.floor(s / cell), i0 = Math.floor(x / cell);
    for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { const jj = (j + 24) % 24, X = (i + .2 + hash(i, jj, 5) * .6) * cell, S = (j + .2 + hash(i, jj, 6) * .6) * cell, r = 250 + hash(i, jj, 7) * 170; best = Math.max(best, 1 - Math.hypot(x - X, s - S) / r); }
    m = smooth(0, 1000, up) * amp * .5 + smooth(0, 300, up) * best * amp * .62;
  }
  let h = floor + m + smooth(w * .15, w, Math.abs(d)) * 22;
  // 능선 벽: 톱니 같은 봉우리
  const rs = SLOT + noise(x, 0, 12, 40) * 60 * smooth(60, 400, Math.abs(x)), q = Math.abs(s - rs) / 175;
  if (q < 1.6) { const k = x / 150 + 40, i = Math.floor(k), f = k - i, a = hash(i, 1, 50), b = hash(i + 1, 1, 50), tooth = 1 - Math.abs(f * 2 - 1);
    const top = 380 + 95 * (a * (1 - f) + b * f) + (60 + 130 * a) * Math.pow(tooth, detail ? .8 : 1) + (detail ? noise(x, 77, 90, 51) * 40 : 0) + smooth(300, 1200, Math.abs(x)) * 150;
    const p = Math.pow(Math.max(0, 1 - q / (detail ? 1.05 + noise(x, s, 64, 52) * .25 : 1.05)), .42); h = Math.max(h, floor + top * p); }
  // 터널 언덕
  const t = smooth(TUN0 - 26, TUN0 + 14, s) * (1 - smooth(TUN1 - 14, TUN1 + 26, s));
  if (t > 0) h = Math.max(h, h + (250 + n2 * 90 + (detail ? ridged(x, s, 40, 4, 60) * 110 : 40) - Math.min(h, 200)) * t * (1 - smooth(350, 900, Math.abs(x)) * .6));
  return h;
}
export function keepOpen(x, s, h) {
  const d = Math.abs(x - cx(s)), y = cy(s);
  if (s > TUN0 - 26 && s < TUN1 + 26) { if (s > TUN0 + 8 && s < TUN1 - 8 && d < TUN_R + 40) return Math.max(h, TUN_Y + TUN_R + 45); }
  else if (Math.abs(s - SLOT) > 340) { const cap = y - 62 + Math.max(0, d - 105) * 1.1; h = Math.min(h, cap); }
  if (Math.abs(s - SLOT) < 341) { const w = 33 + Math.max(0, h - 60) * .012; if (d < w) h = Math.min(h, 20); }
  if (s > TUN0 - 230 && s < TUN0 - 14 && d < 78) h = Math.min(h, TUN_Y - TUN_R - 14);
  if (s > TUN1 + 14 && s < CITY0 && d < 90) h = Math.min(h, CITY_Y + 4);
  const k = smooth(CITY0 - 70, CITY0, s) * (1 - smooth(CITY1, CITY1 + 14, s)) * (1 - smooth(345, 480, Math.abs(x)));
  return h + (CITY_Y - 2 - h) * k;
}
