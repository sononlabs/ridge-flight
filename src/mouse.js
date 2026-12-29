// 마우스 조종. 마우스를 움직이는 빠르기만큼 조종간이 기울고, 멈추면 가운데로 돌아온다. 커서는 게임이 잡고, Esc로 놓는다.
import { set } from './keys.js';
export const TOUCH = matchMedia('(pointer:coarse)').matches;
export const mouse = { on: false, zoom: false, dx: 0, dy: 0 }, BACK = .16; let ax = 0, ay = 0, cv = null, lost = () => {}, fire = () => {}, quiet = 0, ready = () => true;
const cap = v => Math.max(-1, Math.min(1, v));
// 크롬은 커서를 놓은 뒤 약 1초 동안 다시 잡기를 거절하므로 조금 있다가 두 번 더 해 본다
export function grab(left = 2) { if (TOUCH || !cv || mouse.on || !ready()) return; const go = o => { try { return Promise.resolve(cv.requestPointerLock(o)); } catch (e) { return Promise.reject(e); } }; go({ unadjustedMovement: true }).catch(() => go()).catch(e => { window.__grab = String(e); if (left) setTimeout(() => grab(left - 1), 800); }); }
export function drop() { quiet = 1; mouse.zoom = false; ax = ay = 0; if (document.pointerLockElement) document.exitPointerLock(); }
// 지난 시간 d초 동안의 조종간 위치. 위로 밀면 y가 +
export function stick(d) { const o = { x: cap(ax), y: cap(ay) }, k = Math.exp(-d / BACK); ax *= k; ay *= k; return o; }
export function mouseInit(canvas, o) { cv = canvas; lost = o.lost; fire = o.fire; ready = o.ready; if (TOUCH) return;
  document.addEventListener('pointerlockchange', () => { const was = mouse.on; mouse.on = document.pointerLockElement === cv; document.body.classList.toggle('held', mouse.on); if (mouse.on) { quiet = 0; ax = ay = 0; } else { mouse.zoom = false; if (was && !quiet) lost(); quiet = 0; } });
  document.addEventListener('mousemove', e => { if (!mouse.on) return; mouse.dx += e.movementX * set.sens; mouse.dy += e.movementY * set.sens; const k = .0125 * set.sens; ax = Math.max(-1.5, Math.min(1.5, ax + e.movementX * k)); ay = Math.max(-1.5, Math.min(1.5, ay - e.movementY * k)); });
  cv.addEventListener('mousedown', e => { if (!o.playing()) return; if (!mouse.on) return grab(); if (e.button === 0) fire(); if (e.button === 1) { e.preventDefault(); o.mid?.(); } if (e.button === 2) { mouse.zoom = true; o.alt?.(); } }); addEventListener('mouseup', e => { if (e.button === 2) mouse.zoom = false; }); addEventListener('blur', () => { mouse.zoom = false; }); }
