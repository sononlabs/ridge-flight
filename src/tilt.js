// 기울기 조종: 켜는 순간 들고 있던 각도를 가운데로 삼는다. 좌우로 기울이면 선회, 몸 쪽으로 세우면 상승.
const DEG = Math.PI / 180, DEAD = 2, ROLL = 24, PITCH = 18; // 도
export const tilt = { x: 0, y: 0, on: false, seen: false };
let zero = null, lastA = 0, aim = [0, 0], last = 0;
const curve = (a, full) => { const m = Math.max(0, Math.abs(a) - DEAD) / (full - DEAD); return Math.sign(a) * Math.min(1, m); };
function read(e) { if (e.beta === null || e.gamma === null) return;
  const b = e.beta * DEG, g = e.gamma * DEG, A = screen.orientation?.angle ?? window.orientation ?? 0, a = A * DEG;
  // 하늘 방향을 화면 기준(오른쪽, 위, 앞)으로 옮긴다. 가로로 들거나 세워 들어도 값이 튀지 않는다.
  const ux = -Math.cos(b) * Math.sin(g), uy = Math.sin(b), uz = Math.cos(b) * Math.cos(g), sx = ux * Math.cos(a) - uy * Math.sin(a), sy = ux * Math.sin(a) + uy * Math.cos(a);
  const r = Math.asin(Math.max(-1, Math.min(1, -sx))) / DEG, p = Math.atan2(sy, uz) / DEG; tilt.seen = true;
  if (!zero || A !== lastA) { zero = [r, p]; lastA = A; } const dp = ((p - zero[1] + 540) % 360) - 180;
  aim = [curve(r - zero[0], ROLL), curve(dp, PITCH)]; }
// 기기는 움직임이 작으면 신호를 멈춘다. 그래서 신호가 아니라 시간에 맞춰 목표를 따라간다.
export function follow() { const now = performance.now(), k = 1 - Math.exp(-(now - last) / 60); last = now; tilt.x += (aim[0] - tilt.x) * k; tilt.y += (aim[1] - tilt.y) * k; return tilt; }
export function center() { zero = null; aim = [0, 0]; tilt.x = tilt.y = 0; }
export function stop() { removeEventListener('deviceorientation', read); tilt.on = false; center(); }
// 아이폰은 손가락으로 누른 순간에만 센서 허락을 물을 수 있다. 센서 값이 오지 않으면 false.
export async function start() { const D = window.DeviceOrientationEvent; if (!D) return false;
  try { if (D.requestPermission && await D.requestPermission() !== 'granted') return false; } catch { return false; }
  center(); tilt.seen = false; addEventListener('deviceorientation', read); tilt.on = true;
  for (let i = 0; i < 12 && !tilt.seen; i++) await new Promise(k => setTimeout(k, 100));
  if (!tilt.seen) stop(); return tilt.on; }
// 화면을 만지지 않고 조종하므로 비행 중에는 화면이 꺼지지 않게 한다.
let lock = null; export async function awake() { try { lock = await navigator.wakeLock?.request('screen'); } catch { lock = null; } }
export function rest() { lock?.release().catch(() => {}); lock = null; }
