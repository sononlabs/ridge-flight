// 훈장: 두 바퀴 완주 시간으로 금, 은, 동을 준다. 기준을 정한 근거는 docs/재미요소_기획.md. 다른 맵을 잠그는 데는 쓰지 않는다.
import { clock } from './stunt.js';
export const AIM = { 1: [90, 100, 115], 2: [98, 108, 125], 3: [102, 113, 130] }, NAME = ['', '동', '은', '금']; // 금, 은, 동 (초)
export const medal = (map, t) => { const i = AIM[map].findIndex(a => t <= a); return i < 0 ? 0 : 3 - i; };
export const disc = m => `<svg class="md" data-m="${m}" viewBox="0 0 24 24" role="img" aria-label="${NAME[m]} 훈장"><path class="r" d="M6 1.500h5l2.500 7h-5zM18 1.500h-5L10.500 8.500h5z"/><circle cx="12" cy="15" r="7.500"/><path class="s" d="M12 10.600l1.300 2.800 3.100.4-2.300 2.100.6 3-2.700-1.500-2.700 1.500.6-3-2.300-2.100 3.100-.4z"/></svg>`;
// 완주한 뒤: 받은 훈장과 다음 훈장까지 남은 시간
export function verdict(map, t) { const m = medal(map, t); return { m, name: m ? `${NAME[m]} 훈장, ` : '', next: m < 3 ? `${NAME[m + 1]} 훈장까지 ${(t - AIM[map][2 - m]).toFixed(1)}초. ` : '' }; }
// 로비의 맵 칸에 받은 훈장과 최고 기록을 단다
export function pinMedals() { document.querySelectorAll('.map').forEach(a => { let t = 0; try { t = JSON.parse(localStorage.getItem('ridge-rec-' + a.dataset.map) || 'null')?.t || 0; } catch {} let e = a.querySelector('.best'); if (!(t > 0)) return e?.remove(); if (!e) a.querySelector('span').append(e = Object.assign(document.createElement('span'), { className: 'best' })); const m = medal(+a.dataset.map, t); e.innerHTML = (m ? disc(m) : '') + `<em>${clock(t)}</em>`; }); }
