# 능선 비행

브라우저에서 바로 하는 저공 비행 게임입니다.

- 소개: https://sononlabs.github.io/ridge-flight/
- 바로 비행: https://sononlabs.github.io/ridge-flight/play/

![능선 틈을 향해 나는 전투기](media/hero.webp)

## 조작

| 키 | 하는 일 |
|---|---|
| 방향키 | 좌우와 고도 |
| 스페이스 | 애프터버너 |
| R | 기체 세우기 |
| F | 미사일 네 발 |
| B | 속도 흐림 끄고 켜기 |

휴대폰에서는 좌우로 기울이면 선회하고, 몸 쪽으로 세우면 올라갑니다. 이륙할 때 들고 있던 각도가 가운데입니다. 화면을 끌어도 조종되고, 가속·회전·미사일은 화면 버튼으로 합니다.

## 내 컴퓨터에서 켜기

Node.js만 있으면 됩니다. 설치할 패키지는 없습니다.

```
node tools/serve.mjs
```

그다음 http://127.0.0.1:7872/ 을 엽니다.

## 출처

- 구성은 [Ridgeline](https://zerowing.in/jet/)에서 영감을 받았습니다. 코드, 지형, 기체, 도시, 그림, 글은 새로 만들었습니다.
- 3D 표시에 [Three.js](https://threejs.org/) r185를 씁니다(MIT, `vendor/LICENSE-three.txt`).

구조와 결정 기록은 [00_요약.md](00_요약.md)에 있습니다.
