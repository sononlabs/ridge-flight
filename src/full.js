// 전체화면 단추와 확대 막기. 화면을 빨리 두 번 누르거나 두 손가락으로 벌려도 확대되지 않게 한다.
import { icon } from './icons.js';
const D = document, root = D.documentElement, $ = q => D.querySelector(q), KEY = 'ridge-full', mm = q => matchMedia(q).matches;
/* ───────── 확대 막기 ───────── */
// 아이폰은 판에 따라 CSS만으로는 막히지 않는다. 짧은 사이에 같은 자리를 두 번 누르면 기본 동작을 끊고, 단추였다면 눌림만 대신 넣어 준다.
let at = 0, x = 0, y = 0;
D.addEventListener('touchend', e => { const p = e.changedTouches[0], near = e.timeStamp - at < 400 && Math.hypot(p.clientX - x, p.clientY - y) < 48; at = e.timeStamp; x = p.clientX; y = p.clientY;
  if (!near || !e.cancelable || e.target.closest?.('input')) return; e.preventDefault(); e.target.closest?.('button,a,label')?.click(); }, { passive: false });
for (const n of ['gesturestart', 'gesturechange', 'dblclick']) D.addEventListener(n, e => e.preventDefault(), { passive: false });
/* ───────── 전체화면 ───────── */
const now = () => D.fullscreenElement || D.webkitFullscreenElement, ask = root.requestFullscreen || root.webkitRequestFullscreen, can = !!ask && !!(D.fullscreenEnabled || D.webkitFullscreenEnabled);
// 홈 화면 아이콘으로 연 것이면 이미 주소창이 없다
const app = navigator.standalone || mm('(display-mode:standalone)') || mm('(pointer:coarse)') && mm('(display-mode:fullscreen)');
const keep = v => { try { v ? sessionStorage.setItem(KEY, 'on') : sessionStorage.removeItem(KEY); } catch {} }, kept = () => { try { return sessionStorage.getItem(KEY) === 'on'; } catch { return false; } };
async function enter() { await ask.call(root, { navigationUI: 'hide' }); }
if (!app) { const b = D.createElement('button'); b.id = 'full'; $('#top').append(b); if (!can) b.className = 'no';
  const paint = () => icon(b, now() ? 'unfull' : 'full', now() ? '전체화면 끄기' : '전체화면'); paint();
  b.onclick = async () => { b.blur(); if (!can) return guide(); if (now()) { keep(false); return (D.exitFullscreen || D.webkitExitFullscreen).call(D); } try { await enter(); } catch { if (!D.body.classList.contains('play')) guide(); } };
  // 맵이나 모드를 바꾸면 쪽이 새로 열려 전체화면이 풀린다. 켜 둔 것을 기억했다가 게임을 시작할 때 다시 켠다.
  let gone = false; addEventListener('pagehide', () => { gone = true; }); addEventListener('pageshow', () => { gone = false; });
  const turn = () => { paint(); if (now()) keep(true); else setTimeout(() => { if (!gone && !D.hidden) keep(false); }, 400); }; D.addEventListener('fullscreenchange', turn); D.addEventListener('webkitfullscreenchange', turn);
  D.addEventListener('click', e => { if (can && !now() && kept() && e.target.closest?.('#go')) enter().catch(() => {}); }); }
// 전체화면을 허락하지 않는 브라우저(아이폰, 일부 앱 안의 브라우저)에서는 방법을 알려 준다
function guide() { let d = $('#full-box'); if (!d) { const phone = /iPhone|iPod/.test(navigator.userAgent); D.head.append(Object.assign(D.createElement('style'), { textContent: '#full-box{margin:auto;width:min(400px,calc(100vw - 24px));padding:22px 24px 20px;border:1px solid #ffffff2e;border-radius:14px;background:#0b1017f5;color:#fff;font-size:17px;font-weight:500;line-height:1.5}#full-box::backdrop{background:#05080c99}#full-box h2{font-size:26px;line-height:1.2;font-weight:750;margin:0 0 10px}#full-box ol{margin:12px 0 0;padding:0 0 0 24px;display:grid;gap:6px}#full-box li::marker{color:#ffb56b;font-weight:750}#full-box .done{display:block;margin:16px 0 0 auto;padding:11px 34px;border-radius:9px;background:#fff;color:#10151d;font-weight:650}' }));
    D.body.insertAdjacentHTML('beforeend', `<dialog id="full-box" aria-labelledby="full-h"><h2 id="full-h">전체화면</h2>${phone ? '<p>아이폰은 홈 화면에 추가하면 주소창 없이 열립니다.</p><ol><li>사파리의 공유 단추를 누릅니다.</li><li>홈 화면에 추가를 고릅니다.</li><li>홈 화면에 생긴 아이콘으로 엽니다.</li></ol>' : '<p>이 브라우저에서는 전체화면을 쓸 수 없습니다. 크롬이나 삼성 인터넷으로 열어 주세요.</p>'}<button class="done">확인</button></dialog>`); d = $('#full-box'); d.onclick = e => { if (e.target === d || e.target.closest('.done')) d.close(); }; } d.showModal(); }
