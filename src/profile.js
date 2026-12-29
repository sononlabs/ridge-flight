// 화질 단계를 한곳에 모은다. 어느 단계를 쓸지는 auto.js가 프레임을 재서 정한다. 주소에 ?q=pc 나 ?q=phone 을 붙이면 기기 종류를, ?tier=0~3 을 붙이면 단계를 억지로 고를 수 있다.
const url = new URLSearchParams(location.search), q = url.get('q'); export const PHONE = q === 'phone' || q !== 'pc' && matchMedia('(pointer:coarse)').matches;
export const NAMES = ['낮음', '보통', '높음', '최고'];
// scale 그리는 해상도, dpr 화면 배율의 한계, samples 가장자리 처리, far 먼 그림자를 몇 장마다 새로 그릴지(하늘과 산 그늘은 그 사이 장에 번갈아 그린다), tree 나무를 그리는 거리, lod 자세한 나무의 거리,
// fog 안개 해상도(1/n), fogN 안개 걸음 수, refl 물 반사를 몇 번 반으로 줄일지(0이면 하늘빛만), bloom 빛 번짐 단계, ao 틈새 그늘, bush 덤불을 자세히 그리는 거리, cloud 구름 해상도
export const TIERS = PHONE ? [
  { scale: .5, dpr: 2, samples: 0, far: 6, tree: 1500, lod: 110, fog: 5, fogN: 12, refl: 0, bloom: 4, ao: 0, bush: 0, cloud: .28 },
  { scale: .62, dpr: 2, samples: 2, far: 4, tree: 2000, lod: 180, fog: 5, fogN: 16, refl: 3, bloom: 4, ao: 0, bush: 120, cloud: .34 },
  { scale: .75, dpr: 2, samples: 2, far: 3, tree: 2600, lod: 260, fog: 4, fogN: 22, refl: 2, bloom: 5, ao: 1, bush: 220, cloud: .4 },
  { scale: 1, dpr: 2, samples: 4, far: 3, tree: 3400, lod: 400, fog: 4, fogN: 32, refl: 2, bloom: 5, ao: 1, bush: 320, cloud: .5 }] : [
  { scale: .5, dpr: 1.5, samples: 2, far: 4, tree: 2400, lod: 260, fog: 4, fogN: 22, refl: 2, bloom: 5, ao: 1, bush: 200, cloud: .5 },
  { scale: .7, dpr: 1.5, samples: 2, far: 3, tree: 3200, lod: 400, fog: 4, fogN: 30, refl: 1, bloom: 5, ao: 1, bush: 300, cloud: .6 },
  { scale: .85, dpr: 2, samples: 4, far: 3, tree: 3800, lod: 520, fog: 3, fogN: 36, refl: 1, bloom: 6, ao: 1, bush: 400, cloud: .8 },
  { scale: 1, dpr: 2, samples: 4, far: 2, tree: 4200, lod: 620, fog: 3, fogN: 44, refl: 1, bloom: 6, ao: 1, bush: 500, cloud: 1 }];
// 시작할 때 한 번 정하고 바꾸지 않는 값: shadow 그림자 지도 한 변, grid·rings 땅 격자의 칸 수와 겹, blur 속도 흐림 표본, steps·light 구름을 걷는 걸음과 빛을 재는 걸음, grow 구름 걸음이 늘어나는 정도, trail 비행운을 몇 걸음마다 잇는지
const FIX = PHONE ? { shadow: 1024, grid: 96, rings: 8, blur: 7, steps: 44, light: 3, grow: 1.7, trail: 2 } : { shadow: 2048, grid: 192, rings: 7, blur: 12, steps: 120, light: 6, grow: 1, trail: 1 };
export const Q = { ...FIX, ...TIERS[PHONE ? 2 : 3] };
