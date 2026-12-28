// 스마트폰 웹과 PC의 화질 설정을 한곳에서 나눈다. 주소에 ?q=pc 나 ?q=phone 을 붙이면 억지로 고를 수 있다.
const q = new URLSearchParams(location.search).get('q'); export const PHONE = q === 'phone' || q !== 'pc' && matchMedia('(pointer:coarse)').matches;
export const Q = PHONE
  ? { scale: .75, low: .4, dpr: 2, samples: 2, shadow: 1024, farShadow: 3, tree: 2600, lod: 330, fog: 4, fogN: 24, refl: 2, bloom: 5, blur: 7, cloud: .4, steps: 44, light: 3, grow: 1.7, sky: 5, shade: 4 }
  : { scale: 1, low: .5, dpr: 2, samples: 4, shadow: 2048, farShadow: 2, tree: 4200, lod: 620, fog: 3, fogN: 44, refl: 1, bloom: 6, blur: 12, cloud: 1, steps: 120, light: 6, grow: 1, sky: 3, shade: 2 };
// scale 그리는 해상도, low 자동으로 낮출 때의 한계, samples 가장자리 처리, shadow 그림자 지도 한 변, farShadow 먼 그림자를 몇 장마다 새로 그릴지, tree 나무를 그리는 거리,
// fog 안개 해상도(1/n)와 걸음 수, refl 물 반사를 몇 번 반으로 줄일지, bloom 빛 번짐 단계, blur 속도 흐림 표본, cloud 구름 해상도, steps·light 구름을 걷는 걸음과 빛을 재는 걸음, sky·shade 하늘과 산 그늘을 몇 장마다 새로 그릴지
