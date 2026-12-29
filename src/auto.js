// 화질을 기기에 맞춘다. 처음 켤 때 몇 장을 그려 보고 단계를 정하고, 그 뒤로는 프레임을 지켜본다.
// 비행 중에는 내리기만 하고, 올리는 것은 로비에서 시험해 본 뒤에 한다. 찾은 단계는 브라우저에 남겨 다음에는 거기서 시작한다.
import { Q, TIERS, NAMES, PHONE } from './profile.js'; import { query } from './switches.js'; import { icon } from './icons.js';
const KEY = 'ridge-quality' + (PHONE ? '-phone' : ''), TOP = TIERS.length - 1, fixed = query.has('tier') ? Math.max(0, Math.min(TOP, +query.get('tier') || 0)) : null;
const OFF = query.has('res') || query.has('at') || fixed !== null; // 주소로 정해 준 화질과 사진 찍기에는 손대지 않는다
export const A = { mode: 'auto', tier: PHONE ? 2 : TOP, cap: TOP, capAt: 0, known: false, fps: 0, lock: 0 };
try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); if (o.mode === 'auto' || TIERS[o.mode]) A.mode = o.mode; if (TIERS[o.tier]) { A.tier = o.tier; A.known = true; } if (TIERS[o.cap] && Date.now() - o.capAt < 2 * 864e5) { A.cap = o.cap; A.capAt = o.capAt; } } catch {} // 뜨거워져서 내려간 기록은 이틀이 지나면 다시 시험한다
if (OFF) { A.mode = fixed ?? 'auto'; A.tier = fixed ?? (PHONE ? 2 : TOP); } else if (A.mode !== 'auto') A.tier = A.mode;
Object.assign(Q, TIERS[A.tier]); const save = () => { if (OFF) return; try { localStorage.setItem(KEY, JSON.stringify({ mode: A.mode, tier: A.tier, cap: A.cap, capAt: A.capAt })); } catch {} };
let ctx = null; const g = { t: 0, n: 0, slow: 0, wait: 2, bad: 0, good: 0, was: null, trial: null, cut: 0 };
const clear = w => { g.t = g.n = g.slow = 0; g.wait = w; };
function use(n, cut = 0) { A.tier = n; g.cut = cut; Object.assign(Q, TIERS[n]); if (ctx) { ctx.q.scale = Q.scale - cut; ctx.q.samples = Q.samples; ctx.size(); } clear(.8); show(); }
// 처음 켰을 때: 그래픽 카드가 끝낼 때까지 기다리며 한 장에 걸리는 시간을 잰다. 한 장이 12.5ms를 넘으면 내리고, 넉넉하면 올려 본다.
export async function tune(c, draw, step = () => {}) { ctx = c; ctx.governor = watch; if (OFF || A.mode !== 'auto' || A.known) return;
  const gl = c.r.getContext(), px = new Uint8Array(4), end = () => { c.r.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }, cost = async () => { for (let i = 0; i < 3; i++) draw(); end(); await new Promise(k => setTimeout(k, 0)); const a = []; for (let k = 0; k < 3; k++) { const t = performance.now(); for (let i = 0; i < 4; i++) draw(); end(); a.push((performance.now() - t) / 4); step(); await new Promise(k => setTimeout(k, 0)); } return A.ms = a.sort((x, y) => x - y)[1]; };
  let ms = await cost(), n = A.tier; const start = n; while (ms > 12.5 && n > 0) { n = ms > 34 ? 0 : ms > 24 ? Math.max(0, n - 2) : n - 1; use(n); ms = await cost(); } if (n === start && ms < 6 && n < TOP) { use(n + 1); if (await cost() > 10) use(n); }
  A.known = true; save(); }
// 매 장마다 부른다. d는 앞 장과의 사이(초), playing은 비행 중인지.
export function watch(d, playing) { if (document.hidden) return clear(1); if (g.wait > 0) { g.wait -= d; return; } g.t += d; g.n++; if (d > .026) g.slow++; if (g.t < 1.4) return; const fps = g.n / g.t, slow = g.slow / g.n; clear(0); A.fps = Math.round(fps); show(); if (OFF || A.mode !== 'auto') return;
  // 내렸는데도 그대로이고 간격이 고르면 화면 자체가 느린 것이다(절전 모드의 30장 고정). 되돌리고 그 속도에 맞춘다.
  if (g.was) { const w = g.was; g.was = null; if (fps < 50 && fps < w.fps * 1.07 && Math.abs(fps - 30) < 2.5) { A.lock = Math.round(fps); return use(w.tier, w.cut); } if (playing) { A.cap = A.tier; A.capAt = Date.now(); } save(); }
  if (A.lock && fps > A.lock * 1.25) A.lock = 0; const want = A.lock ? A.lock * .85 : 50, bad = fps < want || !A.lock && slow > .14;
  if (g.trial !== null) { const back = g.trial; g.trial = null; if (fps < 57 || slow > .04) { A.cap = back; A.capAt = Date.now(); use(back); } save(); return; } // 로비에서 올려 본 결과
  if (bad) { g.good = 0; if (++g.bad < 2 && fps > 32) return; g.bad = 0; const low = Math.max(0, TIERS[0].scale - .12); if (A.tier === 0 && Q.scale - g.cut <= low + .01) return; g.was = { tier: A.tier, cut: g.cut, fps }; return A.tier ? use(Math.max(0, A.tier - (fps < 28 && !A.lock ? 2 : 1))) : use(0, g.cut + .06); }
  g.bad = 0; if (playing || A.lock) { g.good = 0; return; } if (fps > 57 && slow < .03 && ++g.good >= 3 && A.tier < Math.min(TOP, A.cap)) { g.good = 0; g.trial = A.tier; use(A.tier + 1); } }
export function choose(m) { A.mode = m; g.was = g.trial = null; g.bad = g.good = 0; if (m === 'auto') { A.cap = TOP; A.lock = 0; clear(.8); } else use(m); save(); show(); }
/* ───────── 고르는 자리: 로비의 단추, 조작 설정 창, 편대 요격의 멈춤 창 ───────── */
const PICK = `<div class="gq"><h3>화질</h3><div class="seg five" role="group" aria-label="화질">${['자동', ...NAMES].map((n, i) => `<button data-tier="${i ? i - 1 : 'auto'}">${n}</button>`).join('')}</div><p class="lv"><i></i><i></i><i></i><i></i><span></span></p></div>`;
function show() { const say = A.mode === 'auto' ? `지금 ${NAMES[A.tier]}${A.fps ? `, 초당 ${A.fps}장` : ''}${A.lock ? '. 기기가 화면 속도를 묶어 두었습니다' : ''}` : A.fps ? `초당 ${A.fps}장` : NAMES[A.tier];
  for (const e of document.querySelectorAll('.gq')) { e.querySelectorAll('[data-tier]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tier === String(A.mode))); e.querySelectorAll('.lv i').forEach((b, i) => b.classList.toggle('on', i <= A.tier)); const s = e.querySelector('.lv span'); if (s.textContent !== say) s.textContent = say; } }
export function qualityUI() { const $ = q => document.querySelector(q); document.head.append(Object.assign(document.createElement('style'), { textContent: `.gq .five{grid-template-columns:repeat(5,1fr)}.gq .five button{padding:9px 2px}.gq .lv{display:flex;align-items:center;gap:4px;margin:10px 0 6px;font-size:15px;font-weight:500;color:#cfd7e0;min-height:22px}.gq .lv i{width:16px;height:7px;transform:skewX(-20deg);background:#ffffff2e}.gq .lv i.on{background:#ff9d3c}.gq .lv span{margin-left:8px;font-variant-numeric:tabular-nums}
#gq-box{margin:auto;width:min(420px,calc(100vw - 24px));padding:22px 24px 20px;border:1px solid #ffffff2e;border-radius:14px;background:#0b1017f5;color:#fff}#gq-box::backdrop{background:#05080c99}#gq-box h2{font-size:26px;line-height:1.2;font-weight:750;margin:0 0 14px}#gq-box .done{display:block;margin:12px 0 0 auto;padding:11px 34px;border-radius:9px;background:#fff;color:#10151d}.play #gq{display:none!important}#sq-pause .gq,#keys .gq{margin:0 0 14px;text-align:left}#sq-pause .gq .five button{background:none;margin:0;color:#fff}#sq-pause .gq .five [aria-pressed=true]{background:#ff9130;color:#10151d}.gq h3{margin:0 0 8px;font-size:17px;font-weight:600}#gq-box h3{display:none}` }));
  $('#top').insertAdjacentHTML('afterbegin', '<button id="gq"></button>'); icon($('#gq'), 'gauge', '화질'); document.body.insertAdjacentHTML('beforeend', `<dialog id="gq-box" aria-labelledby="gq-h"><h2 id="gq-h">화질</h2>${PICK}<button class="done">완료</button></dialog>`); const box = $('#gq-box');
  $('#gq').onclick = () => { show(); box.showModal(); }; box.onclick = e => { if (e.target === box || e.target.closest('.done')) box.close(); }; box.onclose = () => $('#gq').blur(); $('#keys-h')?.insertAdjacentHTML('afterend', PICK); $('#sq-ph')?.insertAdjacentHTML('afterend', PICK);
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-tier]'); if (b) choose(b.dataset.tier === 'auto' ? 'auto' : +b.dataset.tier); }); show(); }
window.__quality = { A, g, Q, watch, choose, TIERS };
