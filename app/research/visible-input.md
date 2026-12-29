# 보이는 편집창과 글자가 들어가는 곳

두 입력칸을 포갠 뒤 앞 창을 완전히 투명하게 했다. 320×480에서 뒤의 바다만 보인다. 그대로 `x`를 입력하고 보이는 칸 (110,48)을 탭한 뒤 `y`도 입력했다. **두 글자가 모두 숲길에 들어갔다.** 투명해진 창을 숨기고 바다에 초점을 넘기면 같은 두 경로에서 바다가 바뀐다. Chromium과 WebKit에서 같았다. [시험](../tests/inspect-web.test.mjs)에는 화면과 별도로 입력값을 대조하는 코드가 있다.

[MDN의 opacity 설명](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/opacity)에도 투명한 요소에 포인터 입력과 키보드 초점이 갈 수 있다고 적혀 있다. 의도적으로 투명한 파일 입력을 두는 경우도 있다. 그래서 [제작용 함수](../draft/design-app-flows/scripts/inspect-web.mjs)는 기하와 초점 결과를 유지하며 `opacityZero`만 따로 알린다. 본문과 입력값은 내보내지 않는다.

## 오른쪽 이름이 안 보이는 네 장면

290×48 버튼의 왼쪽에는 번호를, 오른쪽에는 이름을 두었다. 같은 화면에서 정상 버튼, 상위 요소가 투명한 버튼, 박스 없는 부모와 가시성 예외를 더해 여덟 줄을 비교했다. 글을 누르는 점은 오른쪽 끝에서 안으로 22 CSS px, 검사 표본은 6 CSS px다. 두 브라우저에서 여덟 줄 모두 [이전 함수](../runs/0010/frozen/draft/design-app-flows/scripts/inspect-web.mjs)의 위·가운데·아래 결과가 `hit`였고 조작부의 사각형은 화면 안이었다. 버튼 자체의 가로 잘림 신호도 없었다.

| 오른쪽 이름이 가려진 이유 | 새 오른쪽 표본 | 이름 자리 탭 | 더 확인할 부분 |
|---|---|---|---|
| 상위 상자에서 오른쪽을 잘라 냄 | covered | 동작 없음 | 바깥 상자의 너비 |
| 위에 다른 상자가 포개짐 | covered | 동작 없음 | 앞에 놓인 요소 |
| 이름만 투명함 | hit | 버튼 동작 | 이름을 직접 검사하면 `opacityZero` |
| 앞의 불투명한 상자가 클릭을 통과시킴 | hit | 버튼 동작 | 실제 화면에서 가려진 글 |

[한 점에서 요소 찾기](https://developer.mozilla.org/en-US/docs/Web/API/Document/elementFromPoint)가 `pointer-events:none`인 덮개를 건너뛰므로 두 번째와 네 번째가 달라진다. [자동 시험](../tests/inspect-web.test.mjs)은 좌우 방향과 가림을 바꿔 반복한다. 표본 다섯 개로 굽은 윤곽, 누를 수 있는 전체 면적, 식별할 글이 보이는지까지 판정할 수 없다.

### 부모의 불투명도만으로도 잘못 읽는다

두 버튼의 부모에 각각 `opacity:0`을 줬다. 한쪽 부모에는 `display:contents`를 함께 줬다. 두 엔진에서 전자는 화면에서 사라지고 후자는 그대로 보였다. 두 쪽 모두 중심과 가장자리 탭이 작동했다. [가시성 검사](https://developer.mozilla.org/en-US/docs/Web/API/Element/checkVisibility)에서 불투명도 확인을 켜면 둘 다 `false`였다. [CSSOM View의 세 번째 단계](https://drafts.csswg.org/cssom-view/#dom-element-checkvisibility)는 평탄화된 트리의 조상까지 계산한 불투명도를 본다. [보통 요소의 contents](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/display)에서는 부모 자신의 박스가 없다. 이 조합의 단순 HTML 시험을 근거로 `opacityZero`는 DOM 부모를 따라가며 `display:contents`를 건너뛴다. [상위 visibility를 자식이 덮어쓴 경우](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/visibility)도 확인했다.

이 표시는 불투명도 계산값이 정확히 0인 곳을 찾는 단서다. 겹친 여러 층에서 옅어지는 글, 필터와 마스크, 최상위 레이어나 특수 요소의 최종 합성, Shadow DOM, 프레임과 실제 보조기기에서의 가시성은 개별 확인이 필요하다.

## 선택 상태와 눌림이 갈라진 순간

[밀빛 필터](milbit.md)에서 선택된 필터는 유지되지만 [CSS의 `:active`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:active)는 풀린다. 아래 명령의 `--inspect`를 붙여 탭 직후, 첫 캡처 요청 전, 대기 후에 새 검사로도 읽었다. 별도로 옵션 없이 기존 경로를 실행했다. 추가 조회 자체가 시간을 쓸 수 있으므로 따로 보관했다.

- 각 실행에서 Chromium은 12회 중 탭 직후 12회, 캡처 요청 전 10회, 대기 후 0회 눌려 있었다. 첫 캡처와 나중 캡처가 다른 10회는 요청 전 눌림이 있던 경우였다. WebKit은 모두 눌림이 없었고 두 캡처가 같았다.
- 추가 표본 72개는 각각 바로 뒤에 조회한 선택 버튼의 `matches(':active')`와 같았다. 두 조회가 동시에 이뤄지지는 않는다. 프레임 수나 220ms를 제품 규칙으로 쓰지 않는다. `cssActive`로 눌림이 남았는지 살핀 뒤 실제 선택값과 화면을 다시 본다.

## 재현

[앱 전용 환경](README.md)을 준비한 뒤 `app/`에서 실행한다. 두 엔진 합계 14개 가운데 기존 8개를 보존했다. 나머지 6개는 이전 함수에 새 항목이 없어 실패하고 후보에서는 통과했다. 여덟 줄의 탐색에서 나온 경계를 검증하기 위해 시험에서는 짧은 예제 셋으로 나누고 버튼의 방향과 크기도 바꿨다.

```bash
bash research/env.sh node --test tests/inspect-web.test.mjs
for engine in chromium webkit; do
  bash research/env.sh node research/cases/milbit-time.mjs "$engine"
  bash research/env.sh node research/cases/milbit-time.mjs "$engine" --inspect
done
```

## 칸의 상자와 글자의 모양

[사전 검산](cases/editions.mjs)은 두 집이 같은 낱말을 썼을 때 첫 집에서 가려진 부분을 둘째 집의 온전한 제목으로 통과시키지 않아야 한다. 이전에는 필드 상자와 부모들의 계산 속성을 확인했다. 두 브라우저에서 아래 두 경우가 모두 잘못됐다.

| 첫 집의 `동그라미` | 전에는 | 실제 화면 |
|---|---|---|
| 바깥에 `display:contents; opacity:0` | 탈락 | 정상과 같은 화면 |
| 일반 인라인 안팎에 `content-visibility:hidden` | 탈락 | 정상과 같은 화면 |
| 마지막 한 글자만 `opacity:0` 또는 글자 크기 0 | 통과 | `동그라`까지만 표시 |

[CSS Containment의 크기 격리 조건](https://www.w3.org/TR/css-contain-2/#content-visibility)과 [MDN 적용 대상](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/content-visibility)을 대조했다. 일반 텍스트를 감싼 인라인과 박스가 없는 부모는 블록처럼 걸러서는 안 된다. 똑같이 `content-visibility:hidden`을 준 블록에서는 바탕이 남아도 글은 사라졌다. 텍스트의 영역을 읽은 결과까지 양수인 경우도 있었다.

이제 비어 있지 않은 각 텍스트 부분의 위치와 크기, 글자 크기, 가시성, 박스가 있는 조상과 해당 글자를 포함한 요소의 불투명도를 본다. 일반 인라인을 분리하고 `innerText`도 대조한다. [두 줄 시험](../tests/editions.test.mjs)은 오프라인 가상 주소에서 각 조건을 같은 엔진의 정상 화면과 먼저 비교한다. 두 엔진 각각 23개 변형으로 정상·누락 판정을 확인했다. CSS 합성 전반이나 낱글자의 읽기 쉬움을 보장하지 않는다. `displayed`는 여전히 초안 문자열 노출을 넓게 찾는 경보다.

```bash
bash research/env.sh node --test tests/editions.test.mjs tests/housewords.test.mjs
```

[사전 예제의 세 실행](../examples/housewords/README.md#재현)도 확인했다. 두 엔진에서 파일과 가상 주소 네 경로 각각 10단계, 선택 방향을 유지한 채 두 글자에서 세 글자로 연장, 저장 실패 후 재시도하고 새로고침한 결과를 대조했다. 기존 [Chromium 파일 첫 재로드의 간헐 누락](README.md#파일을-다시-열-때-저장값이-사라질-경우)은 별도 현상이다. 저장 구현과 그 검사 조건은 유지한다.
