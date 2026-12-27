// 파동 함수 붕괴로 거리 → 건물 모양 → 층의 쓰임을 정한다.  node tools/city.mjs
import { writeFileSync } from 'node:fs';
let seed = 20261227; const rnd = () => { seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 1013904223 | 0; return ((seed ^ seed >>> 13) >>> 0) / 4294967296; };
// cells: 칸 수, T: 부품 수, nb(i) → [[이웃, 규칙표]], 규칙표[t] = 옆에 올 수 있는 부품들, w: 무게, init(i,t): 처음부터 가능한지
export function wfc(n, T, nb, w, init) {
  const dom = new Uint8Array(n * T), cnt = new Int16Array(n), log = [], stack = []; let backs = 0;
  const ban = (i, t) => { if (!dom[i*T+t]) return true; dom[i*T+t] = 0; cnt[i]--; log.push(i*T+t); return cnt[i] > 0; };
  const prop = q => { while (q.length) { const i = q.pop(); for (const [k, R] of nb(i)) { let ch = false; for (let t = 0; t < T; t++) if (dom[k*T+t]) { let ok = false; for (let u = 0; u < T && !ok; u++) ok = dom[i*T+u] && R[u*T+t]; if (!ok) { if (!ban(k, t)) return false; ch = true; } } if (ch) q.push(k); } } return true; };
  for (let i = 0; i < n; i++) for (let t = 0; t < T; t++) if (init(i, t)) { dom[i*T+t] = 1; cnt[i]++; }
  if (!prop([...Array(n).keys()])) throw Error('처음부터 모순');
  const open = new Set([...Array(n).keys()].filter(i => cnt[i] > 1));
  for (;;) { let best = -1, be = 1e9; for (const i of open) { if (cnt[i] <= 1) { continue; } const e = cnt[i] + rnd() * .5; if (e < be) { be = e; best = i; if (e < 2.5) break; } } if (best < 0) break; // 가장 선택지가 적은 칸
    let tot = 0; for (let t = 0; t < T; t++) if (dom[best*T+t]) tot += w(best, t); let r = rnd() * tot, pick = -1; for (let t = 0; t < T; t++) if (dom[best*T+t]) { pick = t; if ((r -= w(best, t)) <= 0) break; }
    stack.push([log.length, best, pick]); let ok = true; for (let t = 0; t < T; t++) if (t !== pick) ok = ban(best, t) && ok; ok = ok && prop([best]);
    while (!ok) { if (++backs > 20000) throw Error('너무 자주 되돌림'); const [len, i, t] = stack.pop(); while (log.length > len) { const c = log.pop(); dom[c] = 1; cnt[(c / T) | 0]++; } ok = ban(i, t) && prop([i]); } } // 막히면 한 걸음 뒤로
  const out = new Uint8Array(n); for (let i = 0; i < n; i++) for (let t = 0; t < T; t++) if (dom[i*T+t]) { out[i] = t; break; } return { out, backs }; }
const t0 = Date.now(), Z = 116, C = 10; const rule = (T, f) => { const R = new Uint8Array(T*T); for (let a = 0; a < T; a++) for (let b = 0; b < T; b++) R[a*T+b] = f(a, b) ? 1 : 0; return R; }; const flip = (R, T) => rule(T, (a, b) => R[b*T+a]);
// 1. 거리: 0 옆길, 1..7 = 옆길에서 몇 번째 구획인지. 다섯~일곱 칸마다 옆길.
const A = rule(8, (a, b) => a === 0 ? b === 1 : a < 5 ? b === a + 1 : a < 7 ? b === a + 1 || b === 0 : b === 0), Ai = flip(A, 8), eq = rule(8, (a, b) => a === b);
const s1 = wfc(Z * 2, 8, i => { const o = [], z = i >> 1; if (z < Z - 1) o.push([i + 2, A]); if (z) o.push([i - 2, Ai]); o.push([i ^ 1, eq]); return o; }, (i, t) => t === 0 ? 1.2 : 1, (i, t) => (i >> 1) ? 1 : t === 3); const row = z => s1.out[z * 2];
// 2. 모양: 재료 4 × 구획 위치 3(시작·중간·끝) × 높이 7
const H = [5, 7, 9, 11, 13, 16, 18], T2 = 84 + 1, F = t => (t / 21) | 0, PZ = t => ((t / 7) | 0) % 3, HH = t => t % 7, NONE = 84;
const zR = rule(T2, (a, b) => a === NONE || b === NONE ? (a === NONE ? b === NONE || PZ(b) === 0 : PZ(a) === 2) : PZ(a) === 2 ? PZ(b) === 0 && F(a) !== F(b) : F(a) === F(b) && PZ(b) !== 0 && Math.abs(HH(a) - HH(b)) <= 1), zI = flip(zR, T2);
const xSame = rule(T2, (a, b) => a === NONE || b === NONE ? a === b : F(a) === F(b) && PZ(a) === PZ(b) && HH(b) >= HH(a) && HH(b) - HH(a) <= 1), xSameI = flip(xSame, T2), xNew = rule(T2, (a, b) => a === NONE || b === NONE ? a === b : F(a) !== F(b) && HH(b) >= HH(a) - 1), xNewI = flip(xNew, T2);
const id = (q, z, c) => (q * Z + z) * C + c, s2 = wfc(2 * Z * C, T2, i => { const c = i % C, z = ((i / C) | 0) % Z, o = []; if (z < Z-1) o.push([i + C, zR]); if (z) o.push([i - C, zI]); if (c < C-1) o.push([i + 1, c === 2 || c === 5 ? xNew : xSame]); if (c) o.push([i - 1, c === 3 || c === 6 ? xNewI : xSameI]); return o; },
  (i, t) => t === NONE ? 1 : [1, .8, .9, 1][F(t)] * [1, 1.5, 1][PZ(t)] * (i % C < 3 ? [.4, .8, 1.3, 2.4, 0, 0, 0] : [.2, .4, .8, 1.2, 1.4, 1, .8])[HH(t)], (i, t) => { const c = i % C, z = ((i / C) | 0) % Z; if (row(z) === 0) return t === NONE; if (t === NONE) return false; return c < 3 ? HH(t) <= 3 : true; });
const lev = (q, z, c) => z < 0 || z >= Z || c < 0 || c >= C || s2.out[id(q, z, c)] === NONE ? 0 : H[HH(s2.out[id(q, z, c)])];
// 3. 쓰임: 0 상점 1 사무실 2 로프트 3 발코니 | 옥상 4 정원 5 기계실 6 첨탑 7 평지붕
const cells = [], map = new Map(); for (let q = 0; q < 2; q++) for (let z = 0; z < Z; z++) for (let c = 0; c < C; c++) for (let y = 0, h = lev(q, z, c); y <= h && h; y++) { map.set(q + ',' + z + ',' + c + ',' + y, cells.length); cells.push([q, z, c, y, h]); }
const T3 = 8, up = rule(T3, (a, b) => a < 4 && (b >= 4 || (a === 0 ? true : a === 1 ? b > 0 : a === 2 ? b > 1 : b === 3))), dn = flip(up, T3), side = rule(T3, (a, b) => a >= 4 && b >= 4 ? !(a === 6 && b === 6) && !(a === 5 && b === 5) : a < 4 && b < 4 ? a === b : true), other = rule(T3, (a, b) => !(a === 6 && b === 6));
const s3 = wfc(cells.length, T3, i => { const [q, z, c, y] = cells[i], o = [], g = (z2, c2, y2) => map.get(q + ',' + z2 + ',' + c2 + ',' + y2); let k = g(z, c, y + 1); if (k !== undefined) o.push([k, up]); k = y ? g(z, c, y - 1) : undefined; if (k !== undefined) o.push([k, dn]);
  const f = F(s2.out[id(q, z, c)]); for (const [a, b] of [[1,0],[-1,0],[0,1],[0,-1]]) { k = g(z + a, c + b, y); if (k !== undefined) o.push([k, F(s2.out[id(q, z + a, c + b)]) === f ? side : other]); } return o; }, (i, t) => { const [, , , , h] = cells[i]; return [1, 4, 1.2, .8, 5, 2, h > 12 ? 1.6 : .1, 2][t]; }, (i, t) => { const [, , , y, h] = cells[i]; return y === h ? t >= 4 : y === 0 ? t === 0 : t > 0 && t < 4; });
const col = []; for (let q = 0; q < 2; q++) for (let z = 0; z < Z; z++) for (let c = 0; c < C; c++) { const t = s2.out[id(q, z, c)]; if (t === NONE) { col.push(0); continue; } let k = ''; for (let y = 0; y <= lev(q, z, c); y++) k += s3.out[map.get(q + ',' + z + ',' + c + ',' + y)]; col.push([F(t), k]); }
// 큰길 위 유리다리: 양쪽 앞 건물이 받칠 만큼 높은 곳에만
const bridges = []; let last = -20; for (let z = 4; z < Z - 6; z++) if (z - last > 17 && lev(0, z, 0) > 9 && lev(1, z, 0) > 9) { bridges.push(z); last = z; }
writeFileSync(new URL('../data/city.json', import.meta.url), JSON.stringify({ Z, C, row: [...Array(Z).keys()].map(row), col, bridges }));
console.log(`도시 ${((Date.now() - t0) / 1000).toFixed(1)}s, 옆길 ${[...Array(Z).keys()].filter(z => !row(z)).length}, 칸 ${cells.length}, 되돌림 ${s1.backs}/${s2.backs}/${s3.backs}, 다리 ${bridges}`);
