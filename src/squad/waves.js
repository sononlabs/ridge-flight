// 편대 요격의 적 시간표. 이 파일의 숫자만 고치면 배치가 바뀐다.
// 자리는 놀이판 비율로 적는다: 가로 -1~1(왼쪽 끝~오른쪽 끝), 세로 -1~1(아래~위). 1.25보다 위나 ±2.4 바깥은 화면 밖이다.
export const END = 60; // 이 시간이 지나고 적이 없으면 끝난다(초)
export const PATHS = {
  sweep: [[-2.4, .95], [-1, .8], [.15, .42], [.72, -.02], [.4, -.42], [-.5, -.38], [-2.4, .05]],
  hook: [[-.62, 1.3], [-.62, .5], [-.42, -.12], [.08, -.34], [.55, -.08], [.68, .5], [.68, 1.4]],
  dive: [[0, 1.3], [0, .2], [0, -1.4]],
  cross: [[-2.4, .72], [-.8, .62], [0, .42], [.8, .2], [2.4, .05]],
  ring: [[0, 1.3], [.1, .85], [.55, .5], [.35, .02], [-.35, .02], [-.55, .5], [-.1, .85], [.4, .6], [.45, .15], [0, -.1], [-.7, -.2], [-2.4, 0]],
};
// form: snake 뱀 모양(한 줄로 따라감) · v V자 · wall 가로 벽 · pincer 양옆 협공 · ring 원 돌기 · slots 정한 자리에 멈춤
export const WAVES = [
  { t: 1.2, foe: 'scout', form: 'snake', path: 'sweep', n: 5 },
  { t: 5.2, foe: 'scout', form: 'snake', path: 'sweep', n: 5, flip: 1 },
  { t: 9, foe: 'scout', form: 'v', path: 'dive', n: 5 },
  { t: 12, foe: 'fighter', form: 'slots', at: [[-.55, .46], [0, .64], [.55, .46]] },
  { t: 16.5, foe: 'scout', form: 'pincer', path: 'hook', n: 8 },
  { t: 20.5, foe: 'fighter', form: 'slots', at: [[-.66, .34], [-.24, .6], [.24, .6], [.66, .34]] },
  { t: 25, foe: 'scout', form: 'ring', path: 'ring', n: 7 },
  { t: 30.5, foe: 'scout', form: 'pincer', path: 'cross', n: 10 },
  { t: 32, foe: 'fighter', form: 'slots', at: [[-.42, .62], [0, .5], [.42, .62]] },
  { t: 36.5, foe: 'scout', form: 'wall', path: 'dive', n: 6 },
  { t: 39.5, foe: 'fighter', form: 'slots', at: [[-.78, .28], [-.4, .5], [0, .66], [.4, .5], [.78, .28]] },
  { t: 44, foe: 'scout', form: 'snake', path: 'hook', n: 7 },
  { t: 46, foe: 'scout', form: 'snake', path: 'hook', n: 7, flip: 1 },
  { t: 49.5, foe: 'fighter', form: 'slots', at: [[-.7, .62], [-.35, .4], [0, .6], [.35, .4], [.7, .62]] },
  { t: 52, foe: 'scout', form: 'v', path: 'dive', n: 7 },
  { t: 54.5, foe: 'scout', form: 'pincer', path: 'sweep', n: 10 },
];
