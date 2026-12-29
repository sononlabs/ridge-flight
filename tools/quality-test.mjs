// 자동 화질이 제대로 고르는지 가짜 프레임으로 확인: node tools/look.mjs --noshot=1 [--phone=1 --size=390x844] --script=./quality-test.mjs f=map=1 s=mode=squad
import { writeFileSync } from 'node:fs';
export default async ({ send, S, ex, name }) => { let bad = 0; const ok = (n, got, want) => { const y = JSON.stringify(got) === JSON.stringify(want); if (!y) bad++; console.log(name, y ? '통과' : '실패', n, JSON.stringify(got) + (y ? '' : ' 기대 ' + JSON.stringify(want))); }, nap = t => new Promise(k => setTimeout(k, t));
  const shot = async n => { const s = await send('Page.captureScreenshot', { format: 'jpeg', quality: 90 }, S); writeFileSync('shots/' + name + n + '.jpg', Buffer.from(s.data, 'base64')); };
  console.log(name, '켤 때 잰 값', await ex(`(()=>{const q=__quality;return JSON.stringify({ms:+(q.A.ms||0).toFixed(2),단계:q.A.tier,저장:Object.entries(localStorage).filter(e=>e[0].startsWith('ridge-quality'))})})()`));
  // 진짜 프레임은 막고 가짜 시간만 먹인다. rate(단계)가 그 단계의 초당 장수다
  await ex(`(()=>{const q=__quality,c=(window.__squad||__game).ctx;c.governor=()=>{};window.__feed=(sec,rate,playing)=>{let t=0,n=0;while(t<sec){const f=typeof rate==='function'?rate(q.A.tier,q.Q.scale-q.g.cut):rate,j=1+.02*Math.sin(n*7);t+=j/f;n++;q.watch(j/f,playing)}return q.A.tier};window.__set=(tier,cap=3)=>{q.choose('auto');q.A.tier=tier;q.A.cap=cap;q.A.lock=0;Object.assign(q.Q,q.TIERS[tier]);q.g.cut=0;q.g.was=q.g.trial=null}})()`);
  ok('60장이면 비행 중에는 그대로', await ex('__set(2),__feed(20,60,true)'), 2);
  ok('느린 기기는 견디는 단계까지 내린다', await ex('__set(3),__feed(30,t=>[60,58,44,30][t],true)'), 1);
  ok('내려간 뒤 다시 오르내리지 않는다', await ex(`(()=>{const a=[];for(let i=0;i<20;i++){a.push(__feed(3,t=>[60,58,44,30][t],true))}return Math.max(...a)-Math.min(...a)})()`), 0);
  ok('로비에서도 한계를 기억한다', await ex('__feed(30,60,false)'), 1);
  ok('아주 느리면 두 단계씩 내린다', await ex('__set(2),__feed(6,t=>[52,30,20,12][t],true)'), 0);
  ok('맨 아래에서도 느리면 해상도를 더 낮춘다', await ex('(__set(0),__feed(20,40,true),+__quality.g.cut.toFixed(2))'), .12);
  ok('넉넉하면 로비에서 한 단계 올린다', await ex('__set(1,2),__feed(20,60,false)'), 2);
  ok('올려 봤다가 느리면 되돌린다', await ex('[(__set(1),__feed(20,t=>[60,60,51,30][t],false)),__quality.A.cap]'), [1, 1]);
  ok('절전 모드(30장 고정)에서는 화질을 깎지 않는다', await ex('[(__set(2),__feed(20,30,true)),__quality.A.lock]'), [2, 30]);
  ok('절전 모드가 풀리면 다시 60장 기준', await ex('[__feed(6,60,true),__quality.A.lock]'), [2, 0]);
  ok('한두 장 튀는 것에는 내리지 않는다', await ex(`(()=>{__set(2);const q=__quality;for(let i=0;i<900;i++)q.watch(i%60?1/60:.05,true);return q.A.tier})()`), 2);
  ok('직접 고르면 느려도 그대로', await ex('(__quality.choose(3),__feed(20,20,true))'), 3);
  ok('고른 값을 남긴다', await ex(`JSON.parse(Object.entries(localStorage).find(e=>e[0].startsWith('ridge-quality'))[1]).mode`), 3);
  await ex(`__quality.choose('auto');document.querySelector('#gq').click()`); await nap(300); ok('화질 창 열림', await ex(`[document.querySelector('#gq-box').open,document.querySelector('#gq-box [data-tier=auto]').getAttribute('aria-pressed')]`), [true, 'true']); await shot('창');
  await ex(`document.querySelector('#gq-box [data-tier="1"]').click()`); ok('단추로 고르기', await ex(`[__quality.A.mode,__quality.A.tier,document.querySelector('#gq-box [data-tier="1"]').getAttribute('aria-pressed'),document.querySelectorAll('#gq-box .lv .on').length]`), [1, 1, 'true', 2]);
  for (const t of [0, 1, 2, 3]) { await ex(`__quality.choose(${t})`); await nap(250); } ok('네 단계 모두 그려짐', await ex('window.__err||""'), ''); await ex(`__quality.choose('auto');document.querySelector('#gq-box .done').click()`); ok('창 닫힘', await ex(`document.querySelector('#gq-box').open`), false);
  await ex(`document.querySelector('#go').click()`); await nap(400); ok('비행 중에는 단추를 숨긴다', await ex(`getComputedStyle(document.querySelector('#gq')).display`), 'none'); await ex(`document.querySelector('#sq-stop,#cfg').offsetParent?document.querySelector('#sq-stop,#cfg').click():document.querySelector('#sq-stop').click()`); await nap(300); ok('멈춤 창에서도 고를 수 있다', await ex(`!!document.querySelector('dialog[open] .gq [data-tier]')?.offsetParent`), true); await shot('멈춤');
  console.log(name, bad ? `실패 ${bad}건` : '모두 통과'); };
