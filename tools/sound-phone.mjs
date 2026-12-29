// 휴대폰에서 소리가 끊기는 경우를 흉내 낸다: node tools/look.mjs --noshot=1 --phone=1 --size=390x844 --script=./sound-phone.mjs v=
export default async ({ send, S, ex, name, W, H }) => { const nap = t => new Promise(k => setTimeout(k, t));
  await ex(`(()=>{const A=window.AudioContext;window.__ctx=[];window.AudioContext=class extends A{constructor(...a){super(...a);__ctx.push(this)}}})()`);
  const st = async n => console.log(name, n, JSON.stringify(await ex(`({n:__ctx.length,state:__ctx.map(c=>c.state),btn:document.querySelector('#snd').getAttribute('aria-label')})`)));
  const at = q => ex(`(()=>{const b=document.querySelector('${q}').getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()`);
  const tap = async (x, y, ms = 60) => { await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }, S); await nap(ms); await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, S); };
  const drag = async () => { await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 150, y: 300 }] }, S); for (let i = 1; i < 6; i++) { await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 150 + i * 8, y: 300 }] }, S); await nap(30); } await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, S); };
  await st('처음'); await tap(...await at('#go')); await nap(700); await st('이륙');
  await ex('__ctx[0]&&__ctx[0].suspend()'); await nap(200); await st('끊김'); await drag(); await nap(300); await st('끌기 뒤');
  await ex('__ctx[0]&&__ctx[0].suspend()'); await nap(200); await tap(...await at('#burn'), 200); await nap(300); await st('가속 뒤');
  await ex('__ctx[0]&&__ctx[0].suspend()'); await nap(200); await send('Emulation.setDeviceMetricsOverride', { width: H, height: W, deviceScaleFactor: 1, mobile: true }, S); await nap(1200); await st('화면 돌린 뒤(누르지 않음)');
  await ex('__ctx[0]&&__ctx[0].suspend()'); await nap(200); await ex(`(()=>{Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange'))})()`); await nap(1200); await st('다른 앱 다녀온 뒤(누르지 않음)'); };
