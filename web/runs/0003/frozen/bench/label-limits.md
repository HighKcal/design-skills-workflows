# 그림의 글자가 함께 읽히는지 확인하는 도구

[라벨 함수](../draft/web-craft/scripts/inspect-labels.mjs)는 제작자가 고른 글자 묶음의 사각형을 대조한다. 별도 검증자 두 명의 새 반례로 개정했으며 실제 두 과제의 자료나 정답은 개발에 쓰지 않았다. 제작자가 참고로 쓸 수 있다. 비교의 성공 여부를 판정하는 도구로 사용하지 않는다.

## 처음 확인한 문제

1. 기준점이 그림인 절대 위치 수치가 있었다. 그 부모인 폭 80px 막대에 `overflow:hidden`을 주면, 부모가 정적일 때 막대 오른쪽 x=100의 숫자는 가려지지 않는다. 두 번째 숫자가 x=136이면 글자의 검은 픽셀이 Chromium 117개, Firefox·WebKit 각 98개 겹쳤다. x=210이면 공통 픽셀이 없다. 부모의 위치를 relative로 바꾸면 첫 번째 숫자는 화면에서 사라진다. 초기 도구는 셋 다 잘림으로 간주해 겹침도 놓쳤다.
2. 100px 폭, 오른쪽 테두리 6px 상자에서 숫자의 끝이 테두리 안쪽에 잘렸다. HTML과 SVG 양쪽에서 폭을 106px로 늘리니 기존 테두리 위치에 Chromium 34픽셀과 Firefox·WebKit 각 29픽셀이 더 나타났다. 도구는 양쪽 폭 모두 온전하다고 읽었다.

[CSS 2의 잘림 설명과 예시](https://www.w3.org/TR/CSS22/visufx.html#overflow)와 [CSS Overflow 3의 스크롤 표시 영역](https://www.w3.org/TR/css-overflow-3/#scrolling)을 함께 확인했다. HTML 절대 위치의 기준을 offsetParent로 추정해 그 사이 정적 요소의 잘림을 건너뛰고, 표시 범위에서 테두리를 뺐다. 투명도와 숨김 확인은 건너뛰지 않는다. [7개 배치](label-bounds.mjs)와 세 엔진을 대조했다. 최초 오판 12건, 수정 뒤 같은 21건 중 오판 0건이었다.

## 첫 수리 뒤 독립 반례

`138,989`를 담은 3ch 너비의 상자에 `content-visibility:auto`를 쓰면 세 브라우저 모두 실제로 `138`을 그린 참조 화면과 다른 픽셀이 없었다. 온전한 값과 다른 픽셀은 Chromium 496개, Firefox·WebKit 각 464개다. 도구는 `overflow`의 값만 검사해 이를 감지하지 못했다. [CSS Containment 2의 paint](https://www.w3.org/TR/css-contain-2/#containment-paint)와 [자동 표시](https://www.w3.org/TR/css-contain-2/#content-visibility)를 확인했다.

일반 블록에서 영역 밖 그림을 자르는 paint 격리를 고려했다. `paint`, `layout paint`, `content`, `strict`와 `content-visibility:auto`까지 세 엔진에서 15건을 더 찾아냈다. [대조한 14개 배치](label-paint.mjs)에는 잘리지 않는 기본, layout, 넓은 auto, 기존 overflow, HTML과 SVG도 포함한다. 두 묶음 63개에서 미리 둔 판정과 일치했다.

## 재실행과 한계

web/에서 아래를 실행한다. 합성 화면은 인라인 스타일을 사용한다. 저장용 이미지와 의존성은 실험 폴더에 추가하지 않았다.

```sh
./with-env node runs/0003/frozen/bench/label-bounds.mjs
./with-env node runs/0003/frozen/bench/label-paint.mjs
./with-env node --test runs/0003/frozen/bench/labels.test.mjs
```

[경계 검사](labels.test.mjs)에는 잘못된 선택, 측정되지 않은 요소, 창 밖의 글자, 다른 레이어가 가렸지만 경고가 없는 사례가 있다. 글자 사각형은 실제 획보다 넓고, 고정 위치 기준이나 0이 아닌 overflow-clip-margin 등 복잡한 조건은 다루지 않는다. 선택하는 요소도 페이지에 따라 다르다. 이 결과로 제품의 전체 가독성을 보장할 수 없다.
