// 효과 스위치. ?on=1,2,3 은 비행 효과, ?gfx=1,2 는 그래픽 기법. 주소에 없으면 전부 켠다.
export const WORDS = ['수력 침식','지오메트리 클립맵','텍스처 스플래팅','레일리 산란','이미지 기반 조명','틈새 빛살','날개 끝 와류','충격파 다이아몬드','수증기 원뿔','파동 함수 붕괴','인테리어 매핑','쿼터니언 회전'];
export const GFX = ['절차적 노이즈','노멀 매핑','러프니스 맵','앰비언트 오클루전','부드러운 태양 그림자','서브서피스 스캐터링','평면 반사','물 코스틱','프레넬 림 라이트','볼류메트릭 포그','발광 블룸','ACES 필름 톤매핑'];
export const query = new URLSearchParams(location.search);
const parse = k => { const v = query.get(k), a = new Array(13).fill(v === null ? 1 : 0); if (v) for (const n of v.split(',')) if (+n >= 1 && +n <= 12) a[+n] = 1; return a; };
export const E = parse('on'), G = parse('gfx');
export const on = n => E[n] > 0, gfx = n => G[n] > 0;
