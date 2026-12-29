// 로비 격납고: 기체 칸과 성능 막대. 고르면 뒤에서 나는 기체가 바로 바뀐다.
import { jetsReady } from './kit.js'; import { PLANES, SPEC, ME, model, choose, onPick } from './planes.js';
const $ = q => document.querySelector(q), S = 128;
// 실제 모델을 위에서 내려다본 그림자를 그린다
function shape(c, m) { const x = c.getContext('2d'); c.width = c.height = S; x.translate(S / 2, S / 2 - 2); x.scale(S / 22, S / 22); x.lineWidth = .08;
  const put = (g, ox, oz, glass) => { const p = g.attributes.position.array, k = g.attributes.aMat.data.array, q = g.index.array; x.beginPath(); for (let i = 0; i < q.length; i += 3) if (!glass || k[q[i] * 4] === 2) { for (let c = 0; c < 3; c++) x[c ? 'lineTo' : 'moveTo'](p[q[i + c] * 3] + ox, p[q[i + c] * 3 + 2] + oz); x.closePath(); } x.fillStyle = x.strokeStyle = glass ? '#0b1118' : '#fff'; x.fill(); x.stroke(); };
  m.wings?.forEach((w, i) => put(w, (i ? -1 : 1) * m.pivot[0], m.pivot[2])); put(m.body, 0, 0); put(m.body, 0, 0, true); }
// 편대 요격은 say와 spec을 넘겨 제 성능판을 보인다
export function hangar({ say = p => `<b>${p.name}</b><em>${p.kind}</em>${p.say}`, spec = SPEC } = {}) { const el = $('#hangar'); el.querySelector('.slots').innerHTML = PLANES.map((p, i) => `<button class="pl cut" data-i="${i}"><span class="cut"><canvas aria-hidden="true"></canvas><b>${p.name}</b></span></button>`).join('');
  const bs = [...el.querySelectorAll('.pl')]; jetsReady.then(() => bs.forEach((b, i) => shape(b.querySelector('canvas'), model(i)))); bs.forEach((b, i) => { b.onclick = e => { choose(i); if (e.detail && !$('#go').disabled) $('#go').focus({ focusVisible: false }); }; });
  const show = () => { bs.forEach((b, i) => b.setAttribute('aria-pressed', i === ME.i)); $('#role').innerHTML = say(ME); $('#bars').innerHTML = spec.map(([n, f, u, a, z]) => `<div><dt>${n}</dt><dd><span>${f(ME)}${u}</span><i style="--v:${Math.max(.08, Math.min(1, (f(ME) - a) / (z - a))).toFixed(2)}"></i></dd></div>`).join(''); }; show(); onPick(show);
  addEventListener('keydown', e => { if (document.body.classList.contains('play') || $('#keys').open || document.body.classList.contains('open')) return; const d = e.code === 'ArrowRight' ? 1 : e.code === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); choose((ME.i + d + PLANES.length) % PLANES.length); } }); }
