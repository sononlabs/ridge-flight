// 편대 요격의 규칙. 화면과 소리를 모르고, 일어난 일은 S.ev에 쌓는다. 그래서 브라우저 없이도 시험할 수 있다.
// 놀이판 좌표: u 오른쪽(m), w 화면 위쪽(m), 가운데가 0. 판은 배경 위를 SCROLL 속도로 나아간다.
import { WAVES, PATHS, END } from './waves.js';
export const LEN = 95, SCROLL = 80, S0 = 9750, INTRO = 1.8;
export const RULE = { r: 2.5, speed: 96, grip: 15, gun: .1, bullet: 300, armor: 3, lives: 3, roll: .6, rest: 3, hurt: 1.3, back: 2.4, maxMine: 90, maxFoe: 120 };
export const FOES = { scout: { hp: 2, r: 7, score: 100, v: 82 }, fighter: { hp: 5, r: 8.8, score: 300, v: 0, stay: 3.1, shots: [.75, 1.15, 1.55], shot: 64 } };
export const S = { on: false, half: 75, t: 0, s: S0, me: null, mine: [], foe: [], foes: [], ev: [] };
let next = 0, routes = {};
const say = (...e) => S.ev.push(e);
// 길을 같은 간격의 점으로 바꿔 둔다. 그래야 굽은 곳에서도 빠르기가 고르다.
function route(p, flip) { const P = p.map(([u, w]) => [u * S.half * (flip ? -1 : 1), w * LEN]), out = [], raw = [], n = P.length, at = i => P[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 40; k++) { const t = k / 40, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; raw.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); } raw.push(P[n - 1]);
  let left = 0; out.push(raw[0]); for (let i = 1; i < raw.length; i++) { let [x, y] = raw[i - 1]; const [X, Y] = raw[i]; let l = Math.hypot(X - x, Y - y); while (left + l >= 2) { const f = (2 - left) / l; x += (X - x) * f; y += (Y - y) * f; out.push([x, y]); l = Math.hypot(X - x, Y - y); left = 0; } left += l; } return out; }
function along(f, d, o) { const R = f.route, i = Math.max(0, d / 2), k = Math.min(R.length - 2, i | 0), t = Math.min(1, i - k); o.u = R[k][0] + (R[k + 1][0] - R[k][0]) * t + f.du; o.w = R[k][1] + (R[k + 1][1] - R[k][1]) * t + f.dw; return d / 2 > R.length - 1; }
function spawn(W) { const K = FOES[W.foe], g = { n: 0, left: 0, down: 0 }, put = o => { const f = { kind: W.foe, hp: K.hp, age: 0, g, u: 0, w: 999, pu: 0, pw: 999, yaw: Math.PI, bank: 0, flash: 0, du: 0, dw: 0, wait: 0, shot: 0, warn: 0, ...o }; g.n++; g.left++; S.foes.push(f); };
  const get = fl => routes[W.path + (fl ? '-' : '')] ||= route(PATHS[W.path], fl), gap = 15 / K.v; // 앞뒤 간격 15m
  if (W.form === 'slots') W.at.forEach(([u, w], i) => put({ slot: [u * S.half, w * LEN], side: u < 0 || !u && i % 2 ? -1 : 1, wait: i * .12 }));
  else for (let i = 0; i < W.n; i++) { if (W.form === 'v') { const row = Math.ceil(i / 2), sd = i % 2 ? -1 : 1; put({ route: get(0), du: sd * row * S.half * .17, wait: row * .16 }); } else if (W.form === 'wall') put({ route: get(0), du: (i - (W.n - 1) / 2) * S.half * 1.6 / (W.n - 1), wait: i % 2 * .1 }); else if (W.form === 'pincer') put({ route: get(i % 2), wait: (i >> 1) * gap }); else put({ route: get(W.flip), wait: i * gap }); } S.total += g.n; }
export function start(half = 75) { next = 0; routes = {}; Object.assign(S, { on: true, over: '', half, t: -INTRO, s: S0, mine: [], foe: [], foes: [], ev: [], total: 0, kills: 0, hits: 0, wipes: 0, score: 0, chain: 0, best: 0, chainT: 0, end: 0,
  me: { u: 0, w: -52, pu: 0, pw: -52, vu: 0, vw: 0, bank: 0, armor: RULE.armor, lives: RULE.lives, safe: 0, roll: 0, rest: 0, spin: 0, dir: 1, gun: 0, dead: 0 } }); }
export const mult = () => Math.min(8, 1 + Math.floor(S.chain / 5));
function hurt(k) { const m = S.me; if (m.safe > 0 || m.roll > 0 || m.dead > 0) return false; S.hits++; S.chain = 0; m.armor--; if (m.armor > 0) { m.safe = RULE.hurt; say('hurt', m.u, m.w, k); return true; } m.lives--; m.dead = 1.5; S.foe.length = 0; say('dead', m.u, m.w); return true; }
export function hit(f, d) { f.hp -= d; f.flash = 1; if (f.hp > 0) return; f.gone = true; S.kills++; S.chain++; S.best = Math.max(S.best, S.chain); S.chainT = 3; S.score += FOES[f.kind].score * mult(); say('kill', f.u, f.w, f); f.g.down++; if (f.g.down === f.g.n) { S.wipes++; S.score += 1000; say('wipe'); } }
// inp: x, y 방향(-1~1) · du, dw 손가락으로 끈 거리(m) · roll 구르기를 눌렀나
export function step(dt, inp) { const m = S.me, H = S.half - 3; S.t += dt; S.s += SCROLL * dt; m.pu = m.u; m.pw = m.w;
  // 내 기체
  if (m.dead > 0) { m.dead -= dt; if (m.dead <= 0) { if (m.lives <= 0) return finish('lost'); Object.assign(m, { u: 0, w: -60, pu: 0, pw: -60, vu: 0, vw: 0, armor: RULE.armor, safe: RULE.back, roll: 0, rest: 0, dead: 0 }); say('back'); } }
  else { let x = inp.x || 0, y = inp.y || 0; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } if (m.safe > 0) m.safe -= dt; if (m.rest > 0) m.rest -= dt;
    if (inp.roll && m.rest <= 0) { m.roll = RULE.roll; m.rest = RULE.rest; m.dir = (x || m.vu) < 0 ? -1 : 1; say('roll'); }
    if (m.roll > 0) { m.roll = Math.max(0, m.roll - dt); const q = 1 - m.roll / RULE.roll; m.spin = q * q * (3 - 2 * q) * Math.PI * 2 * m.dir; } else m.spin = 0;
    const top = RULE.speed * (m.roll > 0 ? 1.35 : 1), k = 1 - Math.exp(-dt * RULE.grip); m.vu += (x * top - m.vu) * k; m.vw += (y * top - m.vw) * k; const cap = 280 * dt, dr = Math.hypot(inp.du || 0, inp.dw || 0), c = dr > cap ? cap / dr : 1, du = (inp.du || 0) * c, dw = (inp.dw || 0) * c;
    m.u = Math.max(-H, Math.min(H, m.u + m.vu * dt + du)); m.w = Math.max(-82, Math.min(66, m.w + m.vw * dt + dw)); m.bank += (Math.max(-.85, Math.min(.85, (m.u - m.pu) / dt * .0088)) - m.bank) * (1 - Math.exp(-dt * 13));
    if (S.t > -.4 && (m.gun -= dt) <= 0) { m.gun += RULE.gun; if (m.gun < 0) m.gun = 0; for (const q of [-1, 1]) if (S.mine.length < RULE.maxMine) S.mine.push({ u: m.u + q * 2.3, w: m.w + 9, pu: m.u + q * 2.3, pw: m.w + 9 }); say('shot'); } }
  // 적
  while (next < WAVES.length && WAVES[next].t <= S.t) spawn(WAVES[next++]);
  if (S.chainT > 0 && (S.chainT -= dt) <= 0) S.chain = 0;
  for (const f of S.foes) { const K = FOES[f.kind]; f.pu = f.u; f.pw = f.w; f.flash = Math.max(0, f.flash - dt * 9); if (f.wait > 0) { f.wait -= dt; continue; } const first = !f.age; f.age += dt; let aim;
    if (f.route) { if (along(f, f.age * K.v, f)) { f.gone = true; f.left = true; } aim = Math.atan2(-(f.u - f.pu), f.w - f.pw); }
    else { const a = f.age, [U, W] = f.slot, e = Math.min(1, a / 1.05), q = 1 - (1 - e) ** 3, out = Math.max(0, a - K.stay), sway = Math.min(1, a) * Math.sin(a * 2.1 + U); f.u = U + sway * 3 + f.side * out * out * 46; f.w = 1.3 * LEN + (W - 1.3 * LEN) * q + out * 8 + out * out * 40; f.warn = 0; const nx = K.shots[f.shot];
      if (nx !== undefined) { f.warn = Math.max(0, 1 - (nx - a) / .4); if (f.warn < .02) f.warn = 0; if (a >= nx) { f.shot++; f.warn = 0; const dx = m.u - f.u, dy = m.w - f.w + 8, l = Math.hypot(dx, dy) || 1; if (m.dead <= 0 && S.foe.length < RULE.maxFoe) { S.foe.push({ u: f.u, w: f.w - 8, pu: f.u, pw: f.w - 8, vu: dx / l * K.shot, vw: dy / l * K.shot }); say('fire', f.u, f.w); } } }
      aim = out > 0 ? Math.atan2(-f.side * out * 92, 40 + out * 80 - 130 * Math.max(0, .5 - out)) : Math.PI + Math.max(-.5, Math.min(.5, Math.atan2(m.u - f.u, f.w - m.w))); if (f.u < -S.half * 2.6 || f.u > S.half * 2.6 || f.w > LEN * 1.5) { f.gone = true; f.left = true; } }
    if (first) { f.pu = f.u; f.pw = f.w; if (f.route) aim = Math.atan2(-(f.route[1][0] - f.route[0][0]), f.route[1][1] - f.route[0][1]); f.yaw = aim; }
    const d = Math.atan2(Math.sin(aim - f.yaw), Math.cos(aim - f.yaw)); f.yaw += d * Math.min(1, dt * 12); f.bank += (Math.max(-1, Math.min(1, d * 5)) - f.bank) * Math.min(1, dt * 7);
    if (!f.gone && m.dead <= 0 && Math.hypot(f.u - m.u, f.w - m.w) < K.r * .72 + RULE.r && hurt('ram')) hit(f, 10); }
  // 탄
  for (const b of S.mine) { b.pu = b.u; b.pw = b.w; b.w += RULE.bullet * dt; if (b.w > LEN * 1.3) b.gone = true; else for (const f of S.foes) if (!f.gone && f.age > 0 && f.w < LEN * 1.12 && Math.abs(f.u - b.u) < FOES[f.kind].r && Math.abs(f.w - b.w) < FOES[f.kind].r) { b.gone = true; say('hit', b.u, b.w); hit(f, 1); break; } }
  for (const b of S.foe) { b.pu = b.u; b.pw = b.w; b.u += b.vu * dt; b.w += b.vw * dt; if (Math.abs(b.u) > S.half * 2 || b.w < -LEN * 1.25 || b.w > LEN * 1.3) b.gone = true; else if (m.dead <= 0 && Math.hypot(b.u - m.u, b.w - m.w) < RULE.r + .9 && hurt('shot')) b.gone = true; }
  const keep = o => !o.gone; S.mine = S.mine.filter(keep); S.foe = S.foe.filter(keep); S.foes = S.foes.filter(keep);
  if (S.t > END && !S.foes.length && !S.foe.length && next >= WAVES.length && m.dead <= 0 && (S.end += dt) > 1) finish('clear'); }
// 등급: 격추율과 맞은 횟수로 정한다
export function grade() { const r = S.total ? S.kills / S.total : 0; return S.over === 'lost' ? 'C' : r >= .95 && !S.hits ? 'S' : r >= .85 && S.hits <= 2 ? 'A' : r >= .65 && S.hits <= 5 ? 'B' : 'C'; }
function finish(k) { S.on = false; S.over = k; say('over', k); }
