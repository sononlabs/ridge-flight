// 스침 비행: 산, 건물, 물에 바짝 붙어 날면 가속 연료가 빨리 찬다. 아주 가까우면 가속하면서도 줄지 않는다.
// 기록: 맵마다 가장 빠른 완주와 구간 통과 시간을 이 브라우저에만 남긴다.
import { solid } from './hit.js'; import { MAP, L } from './course.js'; import { CLOUD } from './clouds3.js';
export const N = { k: 0, run: 0, off: 0, total: 0, best: 0, gate: 0, sp: [], rec: null }; let n = 0; const KEY = 'ridge-rec-' + MAP, FAR = 52, NEAR = 30, D8 = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);
try { N.rec = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!(N.rec?.t > 0) || !Array.isArray(N.rec.sp)) N.rec = null; } catch {}
export function resetStunt() { Object.assign(N, { k: 0, run: 0, off: 0, total: 0, best: 0, gate: 0, sp: [] }); }
// 얼마나 가까운가: 0 멀다, 1 가깝다, 2 아주 가깝다. 아래쪽은 아주 낮게 날 때만 친다.
function close(j) { const c = Math.cos(j.hd), s = Math.sin(j.hd), at = ([a, b], R) => solid(j.pos.x + c * a * R, j.pos.y + b * R, j.s - s * a * R); let k = MAP === 3 && j.pos.y > CLOUD - 5 && j.pos.y < CLOUD + 110 ? 1 : 0; for (const d of D8) { const low = d[1] < -.5; if (at(d, NEAR)) { if (!low) return 2; k = 1; } else if (!low && !k && at(d, FAR)) k = 1; } return k; }
export function stepStunt(dt, j, t, say) { if (j.dead > 0 || j.safe > 0) { N.k = N.run = 0; return; } if (n++ % 2 === 0) N.k = close(j);
  if (N.k) { N.run += dt; N.off = 0; N.total += dt; j.fuel = Math.min(1, j.fuel + dt * (N.k > 1 ? .3 : .15)); } else if (N.run && (N.off += dt) > .45) { N.best = Math.max(N.best, N.run); if (N.run > 1.2) say.push(['stunt', N.run]); N.run = 0; }
  const g = Math.floor((j.s - 150) / (L / 4)); if (g > N.gate && g <= 8) { N.gate = g; N.sp[g] = t; if (N.rec?.sp[g] && g < 8) say.push(['split', t - N.rec.sp[g]]); } }
export function finishRun(t) { const old = N.rec?.t || 0, fresh = !old || t < old; if (fresh) { N.rec = { t, sp: N.sp.slice() }; try { localStorage.setItem(KEY, JSON.stringify(N.rec)); } catch {} } return { t, old, fresh }; }
export const clock = t => { const m = Math.floor(t / 60), s = (t % 60).toFixed(1); return m ? `${m}분 ${s}초` : `${s}초`; };
