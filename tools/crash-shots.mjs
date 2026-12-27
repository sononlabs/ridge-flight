// 충돌 장면 확인: node tools/look.mjs --noshot=1 --script=./crash-shots.mjs c=   (--phone=1 가능)
import { writeFileSync } from 'node:fs';
export default async ({ send, S, ex, name }) => { const z = t => new Promise(k => setTimeout(k, t)), shot = async n => { const s = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 }, S); writeFileSync('shots/' + name + n + '.jpg', Buffer.from(s.data, 'base64')); };
  // 화면 루프를 멈추고 걸음을 직접 센다
  await ex(`(()=>{window.requestAnimationFrame=()=>0;window.__fly=(s0,x,y,roll,want,after)=>{const g=__game;document.querySelector('#go').click();for(const q of g.jets)q.s+=s0-150;const j=g.jets[0];let n=0;const f=()=>({x,y,roll});while(!want(j)&&n++<2400)g.stepq(f());g.step(f(),after);g.hud();return [Math.round(j.s),j.lives,document.querySelector('#cue').textContent,document.querySelector('#cue').dataset.k]}})()`);
  const go = async (n, s, x, y, r, w, a) => { console.log(name, n, JSON.stringify(await ex(`__fly(${s},${x},${y},${r},j=>${w},${a})`))); await z(650); await shot(n); };
  await go('산', 2500, -1, 0, false, 'j.lives<3', 20); await go('산뒤', 2500, -1, 0, false, 'j.lives<3', 60); await go('물', 9050, 0, -1, false, 'j.lives<3', 28); await go('건물', 6500, 1, 0, false, 'j.lives<3', 40);
  await go('타워앞', 7600, 0, 0, false, 'j.s>7900', 1); await go('타워틈', 7600, 0, 0, true, 'j.s>8440', 1); await go('굽은길', 3560, 0, .6, false, 'j.s>3800', 1); await go('선회', 3560, 1, .6, false, 'j.s>3740', 1); await go('호수', 4300, 0, -1, false, 'j.s>4500', 1); await go('이탈', 9900, -1, .3, false, 'j.x<-340||j.lives<3', 1); await go('경고', 9050, 0, -1, false, `document.querySelector('#cue').dataset.k==='up'||(__game.hud(),0)`, 1);
  await go('끝', 6500, 1, 0, false, `document.body.className.indexOf('play')<0`, 1); };
