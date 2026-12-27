// 코스: 한 바퀴 L미터. 진행 거리 s, 월드 z = -s, 오른쪽이 +x.
export const L = 12288;
export const SLOT = 3400, TUN0 = 5700, TUN1 = 6200, TUN_Y = 112, TUN_R = 42;
export const CITY0 = 6430, CITY1 = 8640, CITY_Y = 28, TOWER_S = 8480, TOWER_R = 44, GAP = 13.5;
const K = [ // s, x, y
  [0,-20,170],[700,40,160],[1500,-90,145],[2200,-50,140],[2800,0,150],[3400,0,165],[3750,30,235],[4150,260,270],
  [4600,170,95],[5000,20,42],[5400,0,95],[5700,0,TUN_Y],[6200,0,TUN_Y],[6600,0,112],[7300,0,112],[8000,0,116],
  [8480,0,122],[8900,0,95],[9500,110,34],[10200,200,55],[10900,60,150],[11500,-130,190]];
// 지상 요격 발사대 자리: [거리, 코스에서 좌우로 떨어진 거리]. 평평하고 앞이 1,500m 트인 곳을 재서 골랐다.
export const SITES = [[750, 50], [1700, -60], [2550, 50], [10500, -60], [11550, -50]];
export const wrap = s => ((s % L) + L) % L;
function curve(s, c) {
  s = wrap(s); let i = K.length - 1; while (i > 0 && K[i][0] > s) i--;
  const n = K.length, p = j => K[(j + n * 2) % n], ps = j => p(j)[0] + Math.floor((j + n * 2) / n - 2) * L;
  const s0 = ps(i), s1 = ps(i + 1), h = s1 - s0, t = (s - s0) / h;
  const m = j => { const a = p(j - 1), b = p(j), d = p(j + 1), da = ps(j) - ps(j - 1), db = ps(j + 1) - ps(j);
    const u = (b[c] - a[c]) / da, v = (d[c] - b[c]) / db; return u * v <= 0 ? 0 : 2 * u * v / (u + v); };
  const a = p(i)[c], b = p(i + 1)[c], t2 = t * t, t3 = t2 * t;
  return (2*t3-3*t2+1)*a + (t3-2*t2+t)*h*m(i) + (-2*t3+3*t2)*b + (t3-t2)*h*m(i+1);
}
export const cx = s => curve(s, 1), cy = s => curve(s, 2);

const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// 주기 보간표: [s, ...값]
export function table(T, s) {
  s = wrap(s); let i = T.length - 1; while (i > 0 && T[i][0] > s) i--;
  const a = T[i], last = i === T.length - 1, b = last ? T[0] : T[i + 1], e = b[0] + (last ? L : 0);
  const t = smooth(0, 1, (s - a[0]) / (e - a[0])); return a.slice(1).map((v, k) => lerp(v, b[k + 1], t));
}
// 해: 진행 방향 기준 방위(도, +는 오른쪽), 고도(도), 노출, 노을, 안개
const SUN = [[0,28,22,1,0,.55],[1700,24,19,1,0,1.1],[2500,6,15.5,1.08,0,1.55],[3500,3,15,1.08,0,1.5],[4100,-6,26,1,0,.6],[5100,-4,30,1,0,.45],
  [5650,-2,18,1.15,.4,.35],[6300,1.5,4.2,1.9,1,.3],[8500,1.5,4.2,1.9,1,.3],[8950,-3,8,1.25,.45,.5],[10100,2,13,1.05,.1,.8],[11200,16,17,1,0,.9]];
export function env(s) { const [az, el, ex, dusk, mist] = table(SUN, s); const a = az * Math.PI / 180, e = el * Math.PI / 180;
  return { dir: [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)], exposure: ex, dusk, mist }; }
export const MOMENTS = { valley: 150, ridge: 2350, slot: 3150, turn: 3830, lake: 4640, tunnel: 5420, city: 6750, towers: 7650, sea: 9150, home: 10700 };
