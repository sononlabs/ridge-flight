// 조작 설정 창. 여는 동안 게임은 멈춘다.
import { ACTS, set, codes, nameOf, keyName, bind, flip, reset, onKeys, allowed, release } from './keys.js';
const $ = q => document.querySelector(q); export const settingsOpen = () => $('#keys').open;
export function keyPanel() { const dlg = $('#keys'), body = $('#keys tbody'), note = $('#keys .note'); let wait = null;
  body.innerHTML = ACTS.map(([a, n]) => `<tr><th scope="row">${n}</th>${[0, 1].map(i => `<td><button class="cap" data-a="${a}" data-i="${i}"></button></td>`).join('')}</tr>`).join('');
  const paint = () => { for (const b of body.querySelectorAll('.cap')) { const c = codes(b.dataset.a)[+b.dataset.i], on = wait === b; b.textContent = on ? '키를 누르세요' : nameOf(c) || '비어 있음'; b.classList.toggle('wait', on); b.classList.toggle('none', !c && !on); b.setAttribute('aria-label', `${ACTS.find(k => k[0] === b.dataset.a)[1]} ${+b.dataset.i + 1}번 키, ${b.textContent}`); }
    for (const b of dlg.querySelectorAll('[data-flip]')) b.setAttribute('aria-checked', set[b.dataset.flip]);
    for (const e of document.querySelectorAll('[data-key]')) e.textContent = keyName(e.dataset.key); };
  onKeys(paint); const stop = () => { wait = null; paint(); };
  $('#cfg').onclick = () => { release(); note.textContent = ''; stop(); dlg.showModal(); };
  dlg.addEventListener('click', e => { const c = e.target.closest('.cap'), f = e.target.closest('[data-flip]'); if (c) { wait = wait === c ? null : c; note.textContent = wait ? '바꿀 키를 누르세요. Esc를 누르면 그만둡니다.' : ''; return paint(); } if (wait) stop(); if (f) { flip(f.dataset.flip); note.textContent = ''; } if (e.target.closest('.reset')) { reset(); note.textContent = '처음 설정으로 되돌렸습니다.'; } if (e.target.closest('.done') || e.target === dlg) dlg.close(); });
  addEventListener('keydown', e => { if (!wait) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (e.code === 'Escape') { note.textContent = ''; return stop(); }
    if (!allowed(e.code)) { note.textContent = '그 키는 브라우저가 쓰는 키라 정할 수 없습니다.'; return; } const { a, i } = wait.dataset, lost = bind(a, +i, e.code); note.textContent = lost ? `${nameOf(e.code)} 키를 ${ACTS.find(k => k[0] === lost)[1]}에서 옮겨 왔습니다.${codes(lost).some(Boolean) ? '' : ' 그 동작에는 이제 키가 없습니다.'}` : ''; stop(); }, true);
  dlg.addEventListener('cancel', e => { if (wait) { e.preventDefault(); stop(); } }); dlg.addEventListener('close', () => { stop(); release(); $('#cfg').blur(); }); }
