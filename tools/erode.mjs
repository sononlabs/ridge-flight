// 물방울로 산을 깎는다(수력 침식). 두 맵의 지형 굽기가 함께 쓴다.
import { smooth } from '../src/course.js';
const t0 = Date.now(); export const log = m => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', m);
let seed = 7; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export function make(hill, W, H, cell, drops, detail) {
  const h = new Float32Array(W * H), X = i => (i + .5 - W / 2) * cell, S = j => (j + .5) * cell;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) h[j * W + i] = hill(X(i), S(j), detail);
  const flow = new Float32Array(W * H); if (!drops) return { h, flow, X, S };
  const base = h.slice(), g = [0, 0, 0];
  const at = (x, y) => { const i = x | 0, j = y | 0, u = x - i, v = y - j, a = h[j*W+i], b = h[j*W+i+1], k = ((j + 1) % H) * W + i, c = h[k], d = h[k+1];
    g[0] = (b-a)*(1-v)+(d-c)*v; g[1] = (c-a)*(1-u)+(d-b)*u; g[2] = (a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v; };
  for (let n = 0; n < drops; n++) {
    let x = 1 + rnd() * (W - 3), y = rnd() * H, dx = 0, dy = 0, v = 1, w = 1, sed = 0;
    for (let k = 0; k < 90; k++) {
      if (y >= H) y -= H; if (y < 0) y += H; if (y >= H) y = 0;
      const i = x | 0, j = y | 0, u = x - i, f = y - j; at(x, y); const h0 = g[2]; if (h0 < -8) break;
      dx = dx * .08 - g[0] * .92; dy = dy * .08 - g[1] * .92; const l = Math.hypot(dx, dy); if (l < 1e-5) break; dx /= l; dy /= l;
      const nx = x + dx; let ny = y + dy; if (nx < 1 || nx > W - 3) break; if (ny >= H) ny -= H; if (ny < 0) ny += H; if (ny >= H) ny = 0;
      at(nx, ny); const dh = g[2] - h0, cap = Math.max(-dh / cell, .012) * v * w * cell * 1.5;
      const jj = (j + 1) % H, a = j*W+i, c = jj*W+i; flow[a] += w;
      if (sed > cap || dh > 0) { const q = dh > 0 ? Math.min(dh, sed) : (sed - cap) * .3; sed -= q; h[a] += q*(1-u)*(1-f); h[a+1] += q*u*(1-f); h[c] += q*(1-u)*f; h[c+1] += q*u*f; }
      else { const q = Math.min((cap - sed) * .3, -dh) * .8; sed += q; h[a] -= q*(1-u)*(1-f); h[a+1] -= q*u*(1-f); h[c] -= q*(1-u)*f; h[c+1] -= q*u*f; }
      v = Math.min(6, Math.sqrt(Math.max(0, v * v - dh * .8))); w *= .985; x = nx; y = ny;
    }
  }
  log('빗방울 ' + drops);
  // 열 침식: 바늘처럼 솟은 점만 정리
  for (let p = 0; p < 2; p++) for (let j = 0; j < H; j++) for (let i = 1; i < W - 1; i++) { const k = j*W+i, m = (h[k-1] + h[k+1] + h[((j+1)%H)*W+i] + h[((j+H-1)%H)*W+i]) / 4; if (Math.abs(h[k] - m) > cell * .5) h[k] += (m - h[k]) * .5; }
  // 넓은 모양은 되돌리고, 가파른 면은 층층이 부순다
  const R = Math.round(140 / cell), blur = src => { let a = src; for (const ax of [0, 1]) { const o = new Float32Array(W * H); if (ax) for (let i = 0; i < W; i++) { let t = 0; for (let k = -R; k <= R; k++) t += a[((k + H) % H) * W + i]; for (let j = 0; j < H; j++) { o[j*W+i] = t / (2*R+1); t += a[((j+R+1)%H)*W+i] - a[((j-R+H)%H)*W+i]; } }
    else for (let j = 0; j < H; j++) { const c = q => a[j*W + Math.min(W-1, Math.max(0, q))]; let t = 0; for (let k = -R; k <= R; k++) t += c(k); for (let i = 0; i < W; i++) { o[j*W+i] = t / (2*R+1); t += c(i+R+1) - c(i-R); } } a = o; } return a; };
  const diff = blur(base.map((v, k) => v - h[k]));
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j*W+i; h[k] += diff[k] * .9; }
  const src = h.slice();
  for (let j = 0; j < H; j++) for (let i = 1; i < W - 1; i++) { const k = j*W+i, sl = Math.hypot(src[k+1]-src[k-1], src[((j+1)%H)*W+i]-src[((j+H-1)%H)*W+i]) / (2*cell), st = 34, y = src[k] + Math.sin(X(i)*.013)*9 + Math.sin(S(j)*.011)*9, f = y/st - Math.floor(y/st), q = smooth(.25, .8, f) - f; h[k] += q * st * .62 * smooth(.75, 1.5, sl); }
  return { h, flow, X, S };
}
