// 플레어가 차례로 나오는지 0.25초 간격으로 찍는다: node tools/look.mjs --noshot=1 --script=./flare-shots.mjs f=
import { writeFileSync } from 'node:fs';
export default async ({ send, S, ex, name }) => { await ex(`(()=>{window.requestAnimationFrame=()=>0;const g=__game;document.querySelector('#go').click();g.jets.forEach((q,i)=>{if(i){q.out=true;q.re=1e9}});g.step({x:0,y:0},60);g.flare();g.step({x:0,y:0},6)})()`);
  for (let i = 0; i < 6; i++) { await new Promise(k => setTimeout(k, 260)); const s = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 }, S); writeFileSync(`shots/${name}${i}.jpg`, Buffer.from(s.data, 'base64')); await ex('__game.step({x:0,y:0},15)'); } };
