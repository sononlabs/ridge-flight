import { MAP, LIM, arc, L, cx, cy, wrap, table, smooth, TOWER_S, TOWER_R, GAP, MOMENTS } from './course.js';
import { floorY as landY } from './terrain.js'; import { on } from './switches.js';
import * as THREE from 'three'; import { HIGH } from './clouds3.js'; import { touching } from './hit.js'; import { ME } from './planes.js';
export const LIVES = 3, DEAD = 2;
// 직접 조종: 좌우는 기수를 돌리는 빠르기, 위아래는 오르내리는 각도. 손을 떼면 그 방향으로 곧장 수평 비행한다.
const TOP = MAP === 3 ? HIGH : 1100; // 가장 높은 산이 약 900m라 어디든 넘어갈 수 있다
export const heading = s => Math.atan((cx(s + 20) - cx(s - 20)) / 40);
function fly(j, inp, dt) { const s0 = j.s, soft = v => Math.sign(v) * Math.min(1, Math.abs(v)) ** 1.3, X = cx(s0) + j.x, Yw = cy(s0) + j.y;
  j.turn += (soft(inp.x) * ME.turn - j.turn) * Math.min(1, dt * 9); j.hd = Math.max(-1.15, Math.min(1.15, j.hd + j.turn * dt));
  const c0 = j.cl, want = Math.min(soft(inp.y) * ME.climb, (TOP - Yw) * .012); j.cl += (want - j.cl) * Math.min(1, dt * 3.2); j.rise = (j.cl - c0) / dt;
  const f = j.v * Math.cos(j.cl); j.s += f * Math.cos(j.hd) * dt; j.x = X + f * Math.sin(j.hd) * dt - cx(j.s); j.y = Yw + j.v * Math.sin(j.cl) * dt - cy(j.s); }
// 전투기 조종: 기체 축을 기준으로 구르고(좌우), 기수를 들고(위아래), 옆으로 민다(요). 손을 떼면 그 자세 그대로 날아간다. 어느 쪽으로든 끝까지 돌 수 있다.
const qr = new THREE.Quaternion(), ex = new THREE.Vector3(1, 0, 0), ey = new THREE.Vector3(0, 1, 0), ez = new THREE.Vector3(0, 0, 1), fw = new THREE.Vector3(), up = new THREE.Vector3(), curve = v => Math.sign(v) * Math.min(1, Math.abs(v)) ** 1.15;
function flyJet(j, inp, dt) { const s0 = j.s, X = cx(s0) + j.x, Yw = cy(s0) + j.y; if (!j.att) { j.att = new THREE.Quaternion().setFromEuler(new THREE.Euler(j.cl, -j.hd, -j.roll, 'YXZ')); j.pr = j.rr = j.yr = 0; }
  const slow = Math.max(.72, Math.min(1.3, 1.62 - j.v / 360)); // 느릴수록 작게 돈다
  const ease = (a, b, k) => a + (b - a) * (1 - Math.exp(-dt * k)); j.pr = ease(j.pr, curve(inp.y) * ME.turn * 1.25 * slow * (inp.y < 0 ? .72 : 1), 11); j.rr = ease(j.rr, curve(inp.x) * ME.turn * 3.7, 13); j.yr = ease(j.yr, (inp.yaw || 0) * .34, 6);
  j.att.multiply(qr.setFromAxisAngle(ex, j.pr * dt)).multiply(qr.setFromAxisAngle(ey, -j.yr * dt)).multiply(qr.setFromAxisAngle(ez, -j.rr * dt)).normalize(); fw.set(0, 0, -1).applyQuaternion(j.att); up.set(0, 1, 0).applyQuaternion(j.att);
  const hd = Math.atan2(fw.x, -fw.z), flat = Math.hypot(fw.x, fw.z), vy = j.v * fw.y * (fw.y > 0 ? Math.max(0, Math.min(1, (TOP - Yw) / 60)) : 1); j.turn = Math.atan2(Math.sin(hd - j.hd), Math.cos(hd - j.hd)) / dt; if (Math.abs(j.turn) > 3) j.turn = 0; j.hd = hd; j.cl = Math.asin(Math.max(-1, Math.min(1, fw.y))); j.rise = 0;
  j.lean = Math.atan2(up.x * Math.cos(hd) + up.z * Math.sin(hd), up.y); j.s -= j.v * fw.z * dt; j.x = X + j.v * fw.x * dt - cx(j.s); j.y = Yw + vy * dt - cy(j.s); }
export const jets = [], HIST = 170, player = () => jets[0];
const names = ['나','붉은매','노란벌','검은밤','초록뱀','흰여우'];
export function reset(s0 = 150) { jets.length = 0; for (let i = 0; i < 6; i++) { const s = s0 + [0, 120, 215, 330, 470, 640][i];
  jets.push({ i, name: names[i], s, x: [0,-70,60,-20,48,8][i], y: [0,14,8,30,-8,20][i], vx: 0, vy: 0, v: 222, roll: 0, vr: 0, pitch: 0, yaw: 0, sweep: 0, burn: .25, g: 1, mach: .65, fuel: 1, hit: 0, out: false, lives: LIVES, dead: 0, safe: 0, crash: '', back: false, fold: 0, hd: heading(s), cl: 0, turn: 0, rise: 0, ph: i * 2.1, q: new THREE.Quaternion(), pos: new THREE.Vector3(), hist: [], lat: 0 }); }
  for (const j of jets) place(j); }
// 폭발한 뒤 코스 가운데에서 다시 출발한다. 타워 앞은 다시 세울 틈이 있게 뒤로 물린다.
function revive(j) { const w = wrap(j.s); if (w > TOWER_S - 1150 && w < TOWER_S + 60) j.s -= w - (TOWER_S - 1150); Object.assign(j, { x: 0, y: 0, vx: 0, vy: 0, v: 222, roll: 0, vr: 0, g: 1, sweep: 0, fuel: 1, dead: 0, held: false, safe: 2.5, hd: heading(j.s), cl: 0, turn: 0, rise: 0, was: null, back: true, att: null }); j.hist.length = 0; place(j); }
function place(j) { j.pos.set(cx(j.s) + j.x, cy(j.s) + j.y, -j.s); }
const X = new THREE.Vector3(1,0,0), Y = new THREE.Vector3(0,1,0), Z = new THREE.Vector3(0,0,1), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
export function step(dt, t, inp) { const p = jets[0];
  for (const j of jets) { if (j.out) continue; const me = !j.i, auto = !me || !inp, hand = !auto; if (me && j.dead > 0) { j.dead -= dt; if (j.dead <= 0) revive(j); continue; } if (j.safe > 0) j.safe -= dt;
    const sw = wrap(j.s), [lx, ly] = table(LIM, j.s),
      dist = TOWER_S - TOWER_R - sw, near = dist > -2 * TOWER_R - 60 && dist < 330;
    let tx, ty, want = 222;
    if (auto) { tx = Math.sin(t * .23 + j.ph) * lx * (me ? .28 : .62) + (me ? 0 : Math.sin(j.ph * 3) * lx * .3); ty = Math.sin(t * .31 + j.ph * 1.7) * ly * .5; j.ax = (tx - j.x) * .9 - j.vx * 1.7; j.ay = (ty - j.y) * .9 - j.vy * 1.7; }
    else { j.ax = j.ay = j.vx = j.vy = 0; }
    const ar = arc(j.s), burn = MAP !== 1 ? me && !auto && inp.burn && j.fuel > .02 : me ? (auto ? (sw > 4350 && sw < 5150 || sw > 8900 && sw < 9700) : inp.burn && j.fuel > .02) : (sw > 4400 && sw < 5100 || sw > 8950 && sw < 9700); // 물 위에서 최고 속도
    if (me) j.fuel = Math.min(1, Math.max(0, j.fuel + (burn ? -dt / ME.fuel : dt / 11)));
    want = me ? (burn ? ME.burn : ME.v) : burn ? 335 : 222; if (!me) want += Math.max(-26, Math.min(20, (p.s + 60 + j.i * 95 - j.s) * .09)) + (j.i === 5 ? 3 : 0);
    if (hand && inp.jet && !burn) want = inp.thr > 0 ? ME.v + 32 : inp.thr < 0 ? 138 : ME.v;
    if (j.hit > 0) { want = 150; j.hit -= dt; }
    const canRoll = on(12) || j.i === 3; let roll90 = (near && canRoll && !hand) || (me && inp && inp.roll && on(12)); if (near && !canRoll) { want = Math.min(want, 130); }
    j.fold = near && !canRoll ? 1 : 0;
    j.v += (want - j.v) * dt * (want < j.v ? 1.3 : .8); j.burn += ((burn ? 1 : .24) - j.burn) * dt * 5;
    j.vx += j.ax * dt; j.vy += j.ay * dt; j.x += j.vx * dt; j.y += j.vy * dt;
    if (!hand) { if (Math.abs(j.x) > lx) { const e = Math.sign(j.x) * lx; j.x += (e - j.x) * Math.min(1, dt * 5); if (j.vx * j.x > 0) j.vx *= 1 - dt * 6; } if (Math.abs(j.y) > ly) { j.y += (Math.sign(j.y) * ly - j.y) * Math.min(1, dt * 5); if (j.vy * j.y > 0) j.vy *= 1 - dt * 6; }
    if (near) j.x *= 1 - dt * 7; j.s += j.v / ar * dt; } else if (inp.jet) flyJet(j, inp, dt); else { if (j.att) { j.att = null; j.hd = Math.max(-1.15, Math.min(1.15, j.hd)); } fly(j, inp, dt); }
    const s = j.s, e = 14, gnd = Math.max(0, landY(cx(s) + j.x, s), landY(cx(s + 90) + j.x, s + 90)) + 16, yy = cy(s) + j.y; if (!hand && yy < gnd) { j.y += gnd - yy; j.vy = Math.max(j.vy, 0); }
    const dx = (cx(s+e)-cx(s-e))/(2*e), dy = (cy(s+e)-cy(s-e))/(2*e), c2 = (cx(s+e*4)+cx(s-e*4)-2*cx(s))/(e*e*16), d2 = (cy(s+e*4)+cy(s-e*4)-2*cy(s))/(e*e*16);
    const va = j.v / ar, alat = hand ? j.turn * j.v * .4 : c2 * va * va / ar + j.ax * .8, aup = (hand ? j.rise * j.v * .4 : d2 * va * va + j.ay * .5) + 9.8; j.lat = alat; const G = Math.hypot(alat, aup) / 9.8; j.g += (Math.min(G, 9) - j.g) * Math.min(1, dt * 7);
    const yaw = hand ? -j.hd : -Math.atan2(dx * j.v + j.vx, j.v), pitch = hand ? j.cl : Math.atan2(dy * j.v + j.vy, j.v); j.yaw += (yaw - j.yaw) * Math.min(1, dt * 9); j.pitch += (pitch - j.pitch) * Math.min(1, dt * 9);
    const cap = canRoll ? 1.25 : .61; let rt = Math.max(-cap, Math.min(cap, Math.atan2(alat * .75, Math.max(aup, 7)))); if (roll90) rt = Math.PI / 2 * (j.rs ||= (j.roll < -.1 ? -1 : 1)); else j.rs = 0;
    const w = roll90 || Math.abs(j.roll) > 1.3 ? 13 : 7; j.vr += ((rt - j.roll) * w * w - j.vr * 2 * .62 * w) * dt; j.roll += j.vr * dt;
    j.mach = j.v / 340; j.sweep += (Math.max(j.fold, smooth(.8, .95, j.mach) * .62) - j.sweep) * Math.min(1, dt * 3.4);
    // 기수를 먼저 진행 방향에 맞추고 그 축으로 구른다
    j.q.setFromAxisAngle(Y, j.yaw).multiply(qa.setFromAxisAngle(X, j.pitch + (j.g - 1) * .012)).multiply(qb.setFromAxisAngle(Z, -j.roll)); if (hand && j.att) { j.roll = j.lean; j.vr = 0; j.g += (Math.min(9, 1 + Math.abs(j.pr) * j.v * .034) - j.g) * Math.min(1, dt * 7); j.q.copy(j.att); } place(j);
    if (hand && j.safe <= 0) { let k = touching(j); if (!k) for (const o of jets) if (o.i && !o.out && o.s >= j.s && o.pos.distanceTo(j.pos) < 10) { k = 'jet'; o.hit = 2.4; } if (k) down(j, k); }
  } }
export function down(j, k) { Object.assign(j, { crash: k, dead: DEAD, lives: j.lives - 1, v: 0, vx: 0, vy: 0, mach: 0, g: 1, burn: 0 }); }
export const rank = () => 1 + jets.filter(j => j.i && !j.out && j.s > jets[0].s).length;
export { MOMENTS };
