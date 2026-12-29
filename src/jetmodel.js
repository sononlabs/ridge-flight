// 기체 모양 모음. 그물은 tools/models/planes.py가 블렌더로 만들고, 여기에는 게임에 필요한 자리만 둔다.
// tips 날개 끝(비행운), noz 분사구[x, y, z, 반지름], pivot 가변익 회전축, col 도장·보조·표식 색, dull 무광 정도
import { part } from './kit.js';
export const player = () => ({ body: part('p0'), wings: [part('p0R'), part('p0L')], pivot: [2.7, .3, .9], tips: [[9.7,.18,2.6],[-9.7,.18,2.6]], noz: [[1.56,-.02,8.5,.72],[-1.56,-.02,8.5,.72]], col: ['#8f979f','#b9bfc4','#d8482c'] });
export const forward = () => ({ body: part('p1'), tips: [[6.3,.12,-1.2],[-6.3,.12,-1.2]], noz: [[0,.03,7.3,.66]], col: ['#e6eaec','#1f7f8c','#ff7a2e'] });
export const needle = () => ({ body: part('p2'), tips: [[5.3,-.12,6.5],[-5.3,-.12,6.5]], noz: [[.68,-.04,8.1,.6],[-.68,-.04,8.1,.6]], col: ['#23467a','#c8ced4','#f0b429'] });
export const flying = () => ({ body: part('p3'), tips: [[8.6,-.05,5],[-8.6,-.05,5]], noz: [[1.05,.12,4.6,.42],[-1.05,.12,4.6,.42]], col: ['#3d4440','#262b28','#7f9a6a'], dull: 1 });
export const heavy = () => ({ body: part('p4'), tips: [[8.4,.24,1.4],[-8.4,.24,1.4]], noz: [[1.62,1.42,6.4,.58],[-1.62,1.42,6.4,.58]], col: ['#6f7352','#a7a78c','#c2382a'], dull: .7 });
export const boom = () => ({ body: part('p5'), tips: [[9,.42,2.6],[-9,.42,2.6]], noz: [[0,.08,5.8,.66]], col: ['#d9dde0','#2b2f36','#c8322b'] });
const delta = (k, w, col) => ({ body: part(k), tips: [[w,-.2,5.4],[-w,-.2,5.4]], noz: [[0,.02,7.7,.68]], col }), twin = (k, w, z, col) => ({ body: part(k), tips: [[w,0,z],[-w,0,z]], noz: [[1.1,0,7.4,.6],[-1.1,0,7.4,.6]], col });
export const models = me => [me, delta('e1', 5.2, ['#c2241d','#e9e4da','#f0ece4']), twin('e2', 6.7, 3.7, ['#f0b01c','#3a3d42','#26282c']), { body: part('e3'), tips: [[6.9,-.02,4],[-6.9,-.02,4]], noz: [[.68,0,7.1,.4],[-.68,0,7.1,.4]], col: ['#24272c','#17191d','#24272c'], dull: 1 },
  delta('e4', 4.9, ['#3f7d4a','#cfd6cf','#e8e34a']), twin('e5', 6.9, -.7, ['#e7eaee','#2d62b8','#2d62b8'])];
