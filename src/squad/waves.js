// 편대 요격의 시간표. 이 파일의 숫자만 고치면 배치가 바뀐다.
// 자리는 놀이판 비율로 적는다: 가로 -1~1(왼쪽 끝~오른쪽 끝), 세로 -1~1(아래~위). 1.25보다 위나 ±2.4 바깥은 화면 밖이다.
export const S0 = 9750, BOSS = 163; // 시작 자리(배경 거리 m), 보스가 나오는 시간(초)
// 구간: t초부터 배경이 초당 v미터로 흐른다. boss는 구간을 여는 보스, rear는 뒤 시점 돌파, hop은 구름을 뚫고 다른 자리로 넘어감, s는 이어서 할 때 시작하는 배경 거리
export const PARTS = [{ t: -9, v: 80, s: S0, name: '골짜기' }, { t: 47, v: 130, rear: 1, s: 13655, name: '협곡' }, { t: 71.5, v: 16, s: 16780, name: '호수' }, { t: 111, v: 80, hop: 21300, s: 21300, name: '바다' }, { t: BOSS, v: 28, boss: 'fortress', s: 25427, name: '공중 요새' }];
export const PATHS = {
  sweep: [[-2.4, .95], [-1, .8], [.15, .42], [.72, -.02], [.4, -.42], [-.5, -.38], [-2.4, .05]],
  hook: [[-.62, 1.3], [-.62, .5], [-.42, .06], [.05, -.1], [.52, .06], [.68, .5], [.68, 1.4]],
  dive: [[0, 1.3], [0, .2], [0, -1.4]],
  arc: [[-1.7, 1.3], [-.8, .56], [0, .3], [.8, .56], [1.7, 1.3]],
  cross: [[-2.4, .72], [-.8, .62], [0, .42], [.8, .2], [2.4, .05]],
  ring: [[0, 1.3], [.1, .85], [.55, .5], [.35, .02], [-.35, .02], [-.55, .5], [-.1, .85], [.4, .6], [.45, .15], [0, -.1], [-.7, -.2], [-2.4, 0]],
};
// form: snake 뱀 모양(한 줄로 따라감) · v V자 · wall 가로 벽 · pincer 양옆 협공 · ring 원 돌기 · slots 정한 자리 · ground 땅과 물 위(가로 자리만)
// gift: 전멸시키면 나오는 것. power 화력 · fix 수리 · charge 특수 게이지
export const WAVES = [
  // 바다에서 골짜기로
  { t: 1.2, foe: 'scout', form: 'snake', path: 'sweep', n: 5, gift: 'power' },
  { t: 3.9, foe: 'scout', form: 'snake', path: 'sweep', n: 5, flip: 1 },
  { t: 6.4, foe: 'scout', form: 'snake', path: 'arc', n: 6 },
  { t: 8.8, foe: 'scout', form: 'v', path: 'dive', n: 5 },
  { t: 11.5, foe: 'fighter', form: 'slots', at: [[-.55, .46], [0, .64], [.55, .46]], gift: 'charge' },
  { t: 16, foe: 'scout', form: 'pincer', path: 'hook', n: 8 },
  { t: 19.5, foe: 'fighter', form: 'slots', at: [[-.66, .34], [-.24, .6], [.24, .6], [.66, .34]], gift: 'power' },
  { t: 24, foe: 'lancer', form: 'slots', at: [[-.5, .7], [0, .78], [.5, .7]] },
  { t: 28.5, foe: 'scout', form: 'ring', path: 'ring', n: 7 },
  { t: 30, foe: 'turret', form: 'ground', at: [-.45, .45], gift: 'fix' },
  { t: 34, foe: 'turret', form: 'ground', at: [0] },
  { t: 35.5, foe: 'scout', form: 'pincer', path: 'cross', n: 8 },
  { t: 38, foe: 'turret', form: 'ground', at: [-.6, 0, .6], gift: 'charge' },
  { t: 40, foe: 'lancer', form: 'slots', at: [[-.62, .72], [.62, .72]] },
  { t: 43.6, boss: 'raider' }, // 첫 보스. 싸우는 동안 시계가 멈춘다
  // 협곡(뒤 시점): 앞질러 나온 요격기가 뒤로 미사일을 쏜다. plan: 기체마다 [나타난 뒤 초, 묶음 이름]
  { t: 48.6, foe: 'hunter', form: 'chase', at: [[-.62, .3], [.62, -.1]], plan: [[[2, 'one'], [3.7, 'pair'], [5.6, 'one']], [[2.4, 'one'], [4.4, 'col'], [5.8, 'one']]], gift: 'power' },
  { t: 52.6, foe: 'hunter', form: 'chase', at: [[0, .45]], plan: [[[2, 'row'], [3.6, 'stream']]], gift: 'charge' },
  // salvo: 앞쪽 땅에서 쏘아 올리는 미사일. 요격기를 빨리 잡아도 피할 것이 남는다
  { t: 49.4, salvo: 'one', at: [-.5] }, { t: 51.2, salvo: 'pair', at: [.4] }, { t: 53, salvo: 'col', at: [-.4] }, { t: 54.8, salvo: 'row', at: [.5] },
  { t: 57, boss: 'leader' },
  // 호수
  { t: 72.6, foe: 'scout', form: 'pincer', path: 'arc', n: 8 },
  { t: 74, foe: 'ship', form: 'ground', at: [-.38], gift: 'fix' },
  { t: 78, foe: 'lancer', form: 'slots', at: [[.2, .78], [.5, .7], [.8, .62]] },
  { t: 82, foe: 'fighter', form: 'slots', at: [[-.6, .5], [0, .66], [.6, .5]] },
  { t: 86.5, foe: 'ship', form: 'ground', at: [-.55, .55], gift: 'power' },
  { t: 90, foe: 'scout', form: 'pincer', path: 'hook', n: 8 },
  { t: 94, foe: 'lancer', form: 'slots', at: [[-.75, .6], [-.38, .74], [.38, .74], [.75, .6]] },
  { t: 96.5, foe: 'ship', form: 'ground', at: [0], gift: 'fix' },
  { t: 100, foe: 'fighter', form: 'slots', at: [[-.7, .4], [-.3, .62], [.3, .62], [.7, .4]], gift: 'charge' },
  { t: 105, foe: 'scout', form: 'wall', path: 'dive', n: 6 },
  { t: 107.6, boss: 'cruiser' },
  // 구름을 뚫고 나온 바다, 정예 편대와 폭격기
  { t: 113, foe: 'scout', form: 'pincer', path: 'sweep', n: 10 },
  { t: 116, foe: 'bomber', form: 'slots', at: [[0, .56]], gift: 'power' },
  { t: 122.5, foe: 'lancer', form: 'slots', at: [[-.75, .6], [-.3, .78], [.3, .78], [.75, .6]] },
  { t: 126.5, foe: 'fighter', form: 'slots', at: [[-.78, .28], [-.4, .5], [0, .66], [.4, .5], [.78, .28]], gift: 'fix' },
  { t: 131, foe: 'scout', form: 'snake', path: 'hook', n: 7 },
  { t: 132.5, foe: 'scout', form: 'snake', path: 'hook', n: 7, flip: 1 },
  { t: 134, foe: 'turret', form: 'ground', at: [-.5, .5] },
  { t: 137.5, foe: 'bomber', form: 'slots', at: [[-.42, .6]], gift: 'power' },
  { t: 139, foe: 'turret', form: 'ground', at: [.2, .7], gift: 'charge' },
  { t: 144, foe: 'fighter', form: 'slots', at: [[-.7, .62], [-.35, .4], [0, .6], [.35, .4], [.7, .62]], gift: 'fix' },
  { t: 147, foe: 'bomber', form: 'slots', at: [[.4, .6]], gift: 'charge' },
  { t: 150, foe: 'lancer', form: 'slots', at: [[-.8, .5], [-.55, .74], [0, .8], [-.2, .62]] },
  { t: 153.5, foe: 'scout', form: 'v', path: 'dive', n: 7 },
];
// 화면을 빨리 비우면 다음 편대를 기다리지 않고 끼어드는 황금 편대. 별을 많이 떨어뜨린다.
export const ACES = [{ form: 'snake', path: 'arc', n: 4 }, { form: 'snake', path: 'cross', n: 4, flip: 1 }, { form: 'pincer', path: 'arc', n: 4 }, { form: 'snake', path: 'arc', n: 5, flip: 1 }, { form: 'snake', path: 'cross', n: 5 }].map(o => ({ foe: 'ace', ...o }));
// 뒤 시점 구간의 별 길: [배경 거리, 종류, 가로 -1~1, 세로 -1~1]. 15,440~16,050은 바위틈이다.
const trail = (a, b, n, f) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return [a + (b - a) * t, 'star', ...f(t)]; }), wave = (A, B, p = 1, h = 0) => t => [A * Math.sin(t * Math.PI * 2 * p + h), B * Math.sin(t * Math.PI * 2 * p * 1.5 + h)];
export const REAR = [
  ...trail(14110, 14250, 6, t => [-.75 + t * .3, -.2]), ...trail(14290, 14530, 8, t => [-.3 - .3 * Math.sin(t * 3), -.4 + t * .6]), ...trail(14700, 14810, 5, () => [.75, -.3]), ...trail(14850, 14950, 5, t => [-.42, -.3 + t * .3]), ...trail(15110, 15400, 12, t => [Math.sin(t * 6.3) * .6 * (1 - t), -.5 + t * .5]),
  ...trail(15470, 16040, 26, wave(.75, .6, 1.5)), ...trail(16200, 16310, 5, () => [0, .4]), ...trail(16340, 16640, 14, wave(.4, .5, 1)),
].sort((a, b) => a[0] - b[0]);
