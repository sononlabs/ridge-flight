// 충돌: 화면에 보이는 산, 물, 터널, 건물, 다리, 타워와 같은 모양으로 판정한다.
import * as THREE from 'three'; import { MAP, offZone, wrap, cx, TUN0, TUN1, TUN_Y, TUN_R, CITY0, CITY_Y, TOWER_S, TOWER_R, GAP } from './course.js';
import { landY } from './terrain.js'; import { on } from './switches.js'; import { ME } from './planes.js'; import { inArch } from './arches.js';
const X0 = 51, B = 17, FH = 19; let city = null; // 구역 폭(ZONE)은 course.js
export const setCity = d => city = d;
export function solid(x, y, s) { const w = wrap(s);
  if (w > TUN0 - 120 && w < TUN1 + 60) { const r = Math.hypot(x, y - TUN_Y); if (r < TUN_R) return ''; if (w > TUN0 - 20 && w < TUN1 + 20 && r < TUN_R + 25) return 'wall'; }
  if (y < 1.5) return 'water'; if (y < landY(x, s) || MAP === 2 && inArch(x, y, s)) return 'land';
  const z = w - CITY0 - 8, a = Math.abs(x);
  if (city && z >= 0 && z < city.Z * B) { const zi = Math.floor(z / B);
    if (a > X0 && a < X0 + city.C * B) { const c = city.col[((x > 0 ? 1 : 0) * city.Z + zi) * city.C + Math.floor((a - X0) / B)], h = on(10) ? (c ? c[1].length - 1 : 0) * FH : 90; if (y < CITY_Y + h) return 'wall'; }
    if (on(10) && a < X0 + 1 && y > 201.5 && y < 213.4) for (const b of city.bridges) { const q = z - b * B - 3; if (q > -1 && q < 12) return 'wall'; } }
  if (y < CITY_Y + 17 * FH && Math.hypot(a - TOWER_R - GAP / 2, w - TOWER_S) < TOWER_R - 3) return 'wall';
  return ''; }
// 기수, 꼬리, 양 날개 끝(실제보다 조금 안쪽)이 닿았는지 본다
const v = new THREE.Vector3(), PTS = [[0, 0, -8], [0, 0, 6], [1, 0, 2], [-1, 0, 2]];
export function touching(j) { for (const [x, y, z] of PTS) { v.set(x * ME.hit * (1 - j.fold * .35), y, z).applyQuaternion(j.q); const k = solid(j.pos.x + v.x, j.pos.y + v.y, j.s - v.z); if (k) return k; } return ''; }
// 앞을 미리 보고 알려 준다: 'roll' 타워 앞, 'hold' 세운 채 유지, 'up' 곧 부딪힘
export function warn(j) { if (j.dead > 0) return ''; const d = TOWER_S - wrap(j.s);
  if (on(12) && Math.abs(j.x) < 170 && j.pos.y < CITY_Y + 18 * FH && d > -TOWER_R - 20 && d < 800) return Math.abs(j.roll) > 1.2 && d < 420 ? 'hold' : 'roll';
  for (const t of MAP === 2 ? [.3, .6] : [.4, .8]) { const f = j.v * t * Math.cos(j.cl), h = j.hd + (MAP === 2 ? j.turn * t * .5 : 0); if (solid(j.pos.x + f * Math.sin(h), j.pos.y + j.v * t * Math.sin(j.cl) - 3, j.s + f * Math.cos(h))) return 'up'; }
  if (MAP === 3 && offZone(0, j.pos.y, 1)) return 'low';
  return offZone(j.x, j.pos.y, 1) ? 'off' : ''; }
