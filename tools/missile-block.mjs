// 유도미사일이 산과 벽을 뚫는지, 얼마나 맞는지 센다: node tools/look.mjs --noshot=1 --script=./missile-block.mjs a=map=1 b=map=2   (LAPS=바퀴 수, HUG=벽에 붙는 정도 0~1, STRAY=1이면 구역을 벗어나 본다)
import { PILOT } from './race-test.mjs';
export default async ({ ex, name }) => { await new Promise(k => setTimeout(k, 400)); console.log(name, await ex(`(async()=>{window.requestAnimationFrame=()=>0;window.__p=${PILOT}({hug:${+process.env.HUG || 0},boost:0});await new Promise(k=>setTimeout(k,300));document.querySelector('#go').click();
 const g=__game,p=g.jets[0],R={},was=new Map(),at=[];let n=0,cost=0,slow=0,crash=0,dead=0;const stray=${+process.env.STRAY || 0},T=k=>R[k]||={발사:0,뚫음:0,명중:0,벽에터짐:0,시간:0};
 const kind=m=>m.final?'마지막':m.sam?'지상':m.foe?'상대':'내것';
 for(;n<60*${+process.env.SEC || 170}*${+process.env.LAPS || 1}&&p.s<12288*${+process.env.LAPS || 1};n++){p.lives=3;g.C.missile=9;if(g.C.locked&&n%90===0)g.fire();const i=stray&&p.s>1500?{x:n%600<200?.5:0,y:p.pos.y<${+process.env.ALT || 700}?.6:0}:__p(p),t=performance.now();g.stepq(i);const ms=performance.now()-t;cost+=ms;slow=Math.max(slow,ms);
  if(p.dead>0&&!dead){dead=1;if(p.crash!=='missile')crash++;at.push(Math.round(p.s)+':'+p.crash);}if(p.dead<=0)dead=0;const now=new Set(g.shots);
  for(const m of g.shots){if(m.t<=0)continue;let w=was.get(m);if(!w){w={z:[m.p.x,m.p.y,m.p.z],in:0,k:kind(m)};T(w.k).발사++;was.set(m,w);}for(let k=1;k<4;k++)if(m.t>.15&&g.solid(w.z[0]+(m.p.x-w.z[0])*k/4,w.z[1]+(m.p.y-w.z[1])*k/4,-(w.z[2]+(m.p.z-w.z[2])*k/4)))w.in++;w.z=[m.p.x,m.p.y,m.p.z];w.t=m.t;}
  for(const [m,w] of was)if(!now.has(m)){was.delete(m);const q=T(w.k);if(m.wall)w.in-=6;if(w.in>1)q.뚫음++;if(m.wall)q.벽에터짐++;else if(m.foe?m.p.distanceTo(p.pos)<30&&!m.lured&&Math.abs(p.roll)<1.2:m.tg.out)q.명중++;q.시간+=w.t;}
  if(n%2000===0)await 0}
 for(const k in R)R[k].시간=+(R[k].시간/Math.max(1,R[k].발사)).toFixed(1);return JSON.stringify({초:Math.round(n/60),거리:Math.round(p.s),...R,격추:g.C.kills,시설:g.C.sites,'다른 추락':crash,'걸음당ms':+(cost/n).toFixed(3),'가장 긴':+slow.toFixed(1),자리:at.join(' ')})})()`)); };
