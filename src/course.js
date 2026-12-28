// 코스: 한 바퀴 L미터. 진행 거리 s, 월드 z = -s, 오른쪽이 +x.
import { K2, SITES2, SUN2, MOMENTS2, LIM2, CEIL } from './canyon.js'; import { K3, SUN3, MOMENTS3, LIM3, CLOUD } from './clouds3.js';
export const L = 12288;
// 맵은 주소의 ?map=2, ?map=3 으로 고른다(도구에서는 환경 변수 MAP). 바꾸면 화면을 다시 연다.
const PICK = +(globalThis.location ? new URLSearchParams(location.search).get('map') : globalThis.process?.env.MAP); export const SQUAD = !!globalThis.location && new URLSearchParams(location.search).get('mode') === 'squad'; // 편대 요격 모드는 늘 첫 맵 위에서 한다
export const MAP = !SQUAD && (PICK === 2 || PICK === 3) ? PICK : 1;
const NO = MAP !== 1 ? 1e6 : 0; // 두 번째와 세 번째 맵에는 능선 틈, 터널, 도시, 타워가 없다: 닿을 수 없는 거리로 밀어 둔다
export const SLOT = 3400 + NO, TUN0 = 5700 + NO, TUN1 = 6200 + NO, TUN_Y = 112, TUN_R = 42;
export const CITY0 = 6430 + NO, CITY1 = 8640 + NO, CITY_Y = 28, TOWER_S = 8480 + NO, TOWER_R = 44, GAP = 13.5;
const K = MAP === 3 ? K3 : MAP === 2 ? K2 : [ // s, x, y
  [0,-20,170],[700,40,160],[1500,-90,145],[2200,-50,140],[2800,0,150],[3400,0,165],[3750,30,235],[4150,260,270],
  [4600,170,95],[5000,20,42],[5400,0,95],[5700,0,TUN_Y],[6200,0,TUN_Y],[6600,0,112],[7300,0,112],[8000,0,116],
  [8480,0,122],[8900,0,95],[9500,110,34],[10200,200,55],[10900,60,150],[11500,-130,190]];
// 지상 요격 발사대 자리: [거리, 코스에서 좌우로 떨어진 거리]. 평평하고 앞이 1,500m 트인 곳을 재서 골랐다.
export const SITES = MAP === 3 || SQUAD ? [] : MAP === 2 ? SITES2 : [[750, 50], [1700, -60], [2550, 50], [10500, -60], [11550, -50]];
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
// 협곡은 굽이가 이어지므로 휘는 정도까지 매끄러운 곡선을 쓴다(주기 3차 스플라인)
const n2 = K.length, H2 = K.map((k, i) => (i + 1 < n2 ? K[i + 1][0] : L) - k[0]), M2 = new Float64Array(n2);
if (MAP !== 1) for (let p = 0; p < 300; p++) for (let i = 0; i < n2; i++) { const a = (i + n2 - 1) % n2, b = (i + 1) % n2; M2[i] = (6 * ((K[b][1] - K[i][1]) / H2[i] - (K[i][1] - K[a][1]) / H2[a]) - H2[a] * M2[a] - H2[i] * M2[b]) / (2 * (H2[a] + H2[i])); }
function spline(s) { s = wrap(s); let i = n2 - 1; while (i > 0 && K[i][0] > s) i--; const h = H2[i], b = (i + 1) % n2, u = s - K[i][0], v = h - u; return (M2[i] * v * v * v + M2[b] * u * u * u) / (6 * h) + (K[i][1] / h - M2[i] * h / 6) * v + (K[b][1] / h - M2[b] * h / 6) * u; }
export const cx = MAP !== 1 ? spline : s => curve(s, 1), cy = s => curve(s, 2);
// 코스 1m를 갈 때 실제로 나는 거리
export const arc = s => MAP !== 1 ? Math.hypot(1, (cx(s + 8) - cx(s - 8)) / 16) : 1;

const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// 주기 보간표: [s, ...값]
export function table(T, s) {
  s = wrap(s); let i = T.length - 1; while (i > 0 && T[i][0] > s) i--;
  const a = T[i], last = i === T.length - 1, b = last ? T[0] : T[i + 1], e = b[0] + (last ? L : 0);
  const t = smooth(0, 1, (s - a[0]) / (e - a[0])); return a.slice(1).map((v, k) => lerp(v, b[k + 1], t));
}
// 해: 진행 방향 기준 방위(도, +는 오른쪽), 고도(도), 노출, 노을, 안개
const SUN = MAP === 3 ? SUN3 : MAP === 2 ? SUN2 : [[0,28,22,1,0,.55],[1700,24,19,1,0,1.1],[2500,6,15.5,1.08,0,1.55],[3500,3,15,1.08,0,1.5],[4100,-6,26,1,0,.6],[5100,-4,30,1,0,.45],
  [5650,-2,18,1.15,.4,.35],[6300,1.5,4.2,1.9,1,.3],[8500,1.5,4.2,1.9,1,.3],[8950,-3,8,1.25,.45,.5],[10100,2,13,1.05,.1,.8],[11200,16,17,1,0,.9]];
export function env(s) { const [az, el, ex, dusk, mist] = table(SUN, s); const a = az * Math.PI / 180, e = el * Math.PI / 180;
  return { dir: [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)], exposure: ex, dusk, mist }; }
export const MOMENTS = MAP === 3 ? MOMENTS3 : MAP === 2 ? MOMENTS2 : { valley: 150, ridge: 2350, slot: 3150, turn: 3830, lake: 4640, tunnel: 5420, city: 6750, towers: 7650, sea: 9150, home: 10700 };
//            상대 기체가 흩어지는 폭: [거리, 좌우, 위아래]
export const LIM = MAP === 3 ? LIM3 : MAP === 2 ? LIM2 : [[0,190,70],[2500,150,60],[3000,30,40],[3150,11,50],[3680,11,50],[4100,130,60],[5150,110,30],[5500,14,14],[5690,11,11],[6210,11,11],[6500,24,34],[8250,22,34],[8400,0,24],[8560,0,24],[8900,170,50],[10500,170,60],[11200,190,70]];
// 구역을 벗어났는지: 첫 맵은 좌우, 협곡은 너무 높을 때, 구름바다는 구름 밑으로 내려갔을 때도 본다
export const ZONE = MAP === 3 ? 900 : MAP === 2 ? 520 : 1200;
export const offZone = (x, y, m = 0) => Math.abs(x) > ZONE - m * 250 || MAP === 2 && y > CEIL - m * 45 || MAP === 3 && y < CLOUD - 20 + m * 50;
