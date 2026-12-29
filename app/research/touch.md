# 선을 그은 손가락이 버튼을 누르기까지

2026-12-28 · Ubuntu, Node 26.15.1, Playwright 1.66.1, Chromium 161.0.8219.4와 WebKit 27.2. 단일 HTML을 파일로 직접 열었다. 모바일 화면과 입력을 흉내 내는 연구 도구다. 실제 손끝의 크기·감도, iOS Safari의 페이지 이동이나 시스템 제스처는 확인하지 못한다.

[기본 Touchscreen](https://playwright.dev/docs/api/class-touchscreen)은 탭을 제공한다. [스크립트로 이벤트를 보내는 방법](https://playwright.dev/docs/touch-events)은 처리 함수를 확인하기 좋지만 신뢰된 입력으로 전달되지 않는다. [시험 그림판](../tests/fixtures/gesture.html)에 `touchstart`를 직접 보내면 두 엔진 모두 `isTrusted=false`이고 첫 포인터 점은 없었다. 한 손가락으로 선을 그릴 때는 브라우저에 접촉과 이동을 보내고 문서에 도착한 이벤트, 그림판이 받은 점, 실제로 남은 선을 나누어 확인한다.

## 사용

[공통 환경](README.md)을 준비하고 `app/`에서 실행한다.

```bash
bash research/env.sh node --test tests/touch.test.mjs
bash research/env.sh node research/cases/contact.mjs
```

[도구](touch.mjs)를 사용할 때는 검토한 로컬 페이지를 `hasTouch: true`로 연다. 한 점이면 기본적으로 공개 탭, 여러 점이면 한 번의 연속 접촉이다. 한 점에서 `stationary:true`를 지정하면 이동 없이 브라우저에 누름과 종료를 따로 보낸다. 두 프레임을 기다리고 화면 확대가 없는 경우에만 실행한다. 앱이 페이지를 이동하거나 닫으면 동일 문서에서 종료 이벤트를 확인하지 못할 수 있다.

```bash
bash research/env.sh node --input-type=module <<'JS'
import {webkit} from 'playwright';
import {fileApp} from './research/file-app.mjs';
import {touch} from './research/touch.mjs';

const browser = await webkit.launch();
try {
  const {page, issues} = await fileApp(browser,'tests/fixtures/gesture.html',{width:360,height:760});
  const line = await touch(page,[[110,410],[149,361],[224,358],[325,349],[319,302],[182,235]]);
  const tap = await touch(page,[[324,380]],{settleMs:400});
  console.log(line.events, tap.events, await page.evaluate(() => window.seen()), issues);
} finally {
  await browser.close();
}
JS
```

- 좌표는 현재 보이는 창 왼쪽 위 기준 정수 CSS px다. 입력 전에 한 번만 반올림한다. WebKit에서 소수점 아래가 없어졌고 Chromium은 소수 좌표를 받았다. 스크롤한 문서의 전체 좌표, DPR에 따라 달라진 캡처 좌표를 그대로 넣지 않는다.
- 기본 `stepMs=25`는 다음 이동 전 대기, `holdMs=110`은 마지막 이동과 손 떼기 사이, `settleMs=90`은 종료 후 관찰 시간이다. 프로세스 지연이 더해진다. `onPoint(index)`로 손을 떼기 전에 중간 그림을 확인하거나 멈출 수 있다. 콜백과 캡처가 늘린 시간까지 같은 속도로 해석하지 않는다. `cancel:true`는 그리다 중단한 상황이다. 중단 뒤부터 새 접촉을 쓴다.
- `stationary:true`에서는 `holdMs` 뒤 `onPoint(0)`를 호출하고 끝낸다. 같은 점을 두 번 보내면 이동도 요청하게 된다. 공개 탭은 `holdMs`를 쓰지 않는다. 누른 도중의 확인과 취소는 정지 접촉이나 획에서만 지원한다.
- `recordEvents:false`로 도구의 기록용 수신기만 빼고 시험할 수 있다. 이때 `events:null`은 미관찰이다. 명령이 수신되었는지는 화면과 앱의 결과에서 따로 읽는다. 두 프레임 대기, 창 크기와 전후 스크롤 확인은 유지한다.
- `path`는 요청한 점, `events`는 실제로 도착한 이벤트다. `target`은 이벤트 대상 태그만 남기므로 같은 태그인 이웃을 구별하려면 앱의 실제 변화를 추가로 확인한다. `start`와 `end`는 창의 스크롤 위치다. 도중 스크롤, 내부 스크롤, 화면 밖으로 나간 부분은 따로 살핀다. 탭 한 번에 `pointerup`이 있어도 버튼의 `click`이나 실제 동작이 없을 수 있다.
- Chromium은 [CDP 세션](https://playwright.dev/docs/api/class-cdpsession)을 열고 닫는다. [Chromium 탭 구현](https://github.com/microsoft/playwright/blob/v1.66.1/packages/playwright-core/src/server/chromium/crInput.ts#L162-L180)처럼 종료 때 빈 목록을 보낸다. [WebKit 탭](https://github.com/microsoft/playwright/blob/v1.66.1/packages/playwright-core/src/server/webkit/wkInput.ts#L165-L176)은 별도 명령을 쓴다. 그리기에는 같은 Playwright 배포본에 있는 [WebKit 입력 프로토콜](https://github.com/microsoft/playwright/blob/v1.66.1/packages/playwright-core/src/server/webkit/protocol.d.ts#L5178-L5194)과 비공개 세션을 사용한다. 공개 API와 호환성이 다르다. 버전 변경 시 새로 교정한다.

## 같은 좌표로 다른 결과가 난 경우

당시 [검사 14건](../tests/touch.test.mjs)과 [진단 36조건](cases/contact.mjs)을 각각 두 번 재현했다. 두 크기는 360×760과 430×850이다. 그림판 영역은 `60≤x<300, 100≤y<500`, 버튼은 `306≤x<354, 292≤y<442`다. 진단에서 실제 시간 차이를 빼면 두 실행의 모든 출력이 같다.

| 입력 | Chromium | WebKit |
|---|---|---|
| 여섯 점 중 두 점이 버튼 위를 지나는 선 | 여섯 점 모두 그림판으로 전달, 다음 버튼 탭 성공 | 같음 |
| (299,397) 한 번 | 처음부터 버튼을 눌렀고 (307,397)에서 클릭 | 그림판에 한 점이 생겼지만 (308,388)에서 버튼도 클릭 |
| (60,380) → (28,353) → (65,339) | 그림판에 세 점 | 첫 이동 포인터가 body로 가서 그림판에 두 점만 남음. 같은 이동의 터치 대상은 그림판 |
| (100,400) → (102,399) → (106,396) | 포인터 이동 2회, 터치 이동 0회 | 둘 다 2회 |
| 문서를 40px 내리고 (109,464)에서 위로 | 그림판보다 4px 아래에서 시작, 그림 없음 | 그림 없음 |
| 세로 드래그, 스크롤 가능, `touch-action:auto` | 창이 움직이며 `pointercancel`, 터치는 `touchend` | 창 고정, 포인터와 터치 모두 완료 |

**한 번 오리고 나서 펼치기.** 큰 마지막 이동 (327,306) → (100,290) 뒤 25·55·110ms를 요청했다. 손을 뗀 뒤 관찰 90ms에 추가로 500ms 기다려 같은 버튼을 눌렀다. Chromium에서 두 크기 모두 앞의 두 대기는 누르고 떼도 클릭이 없었다. 110ms에서는 클릭이 왔다. 짧은 마지막 이동 (105,422) → (94,427)과 WebKit의 두 경로에서는 세 대기 모두 클릭이 왔다. Chromium에는 [관성 이동 중단 직후의 탭을 거르는 코드](https://github.com/chromium/chromium/blob/161.0.8219.4/components/input/touchscreen_tap_suppression_controller.h#L12-L25)가 있다. 이번 경우에 실제로 그 코드가 호출됐는지는 확인하지 않았다. 110ms를 보편적인 안전 경계로 여기지 않는다.

### 조작 환경을 바꾸며 발견한 한계

- 별도 교정에서 WebKit에 빈 종료 목록을 보내면 성공 응답에도 `pointerup`과 `touchend`가 없었다. 같은 문제가 취소에도 있었다. 마지막 점과 ID를 다시 보내야 했다. 취소한 ID를 재사용하면 다음 선의 첫 이동만 전 대상에 전달되기도 했다. 다음 접촉은 새 ID로 분리한다. 취소 대응을 검증할 때는 정상 종료와 취소를 각기 새 문서에서 시작하고, 취소 직후 같은 문서에서 이어 그릴 때도 확인한다.
- Chromium 파일을 열자마자 (299,397)을 짚은 별도 6회에서 첫 실제 좌표가 모두 달랐다. 360 화면의 한 예는 약 (110,146)이었다. 두 프레임 뒤 6회는 일치했다. 같은 순서의 WebKit은 모두 일치했다. WebKit의 `navigator.maxTouchPoints`는 0으로 보고되면서도 위 접촉들을 받았다. 환경 속성 하나로 전달 성공을 대신하지 않는다.
- 양쪽 엔진에서 입력 중에 선이 나타나는지, 손을 거둔 뒤 무엇이 바뀌는지, 새로 누른 자리가 맞는지 확인한다. WebKit의 기본 스크롤이 이 경로에서는 재현되지 않았다. 한 엔진에서 스크롤 충돌이 안 보였다는 이유로 다른 환경까지 판정하지 않는다. 경계에서만 생기는 실패와 특정 구현에서 항상 생기는 실패도 구분한다.

## 같은 접힌 변에 남기는 다른 선

접힌 모습에서 고른 직선이 수평과 이루는 각과 종이 크기를 읽는다. [경로 도구](cases/strokes.mjs)는 종이를 직접 움직이거나 펼쳐진 모양을 보지 않는다. 같은 두 끝과 깊이의 V와 U, 꼭짓점 쪽으로 옮긴 V, 한쪽 직선과 다른 쪽에 각각 가까운 호의 파임을 손가락으로 보낼 정수 좌표로 만든다. 펼친 모양은 별도로 [구멍과 파임](folds.md)에서 확인한다.

```js
import {stroke, unproject} from './research/cases/strokes.mjs';
const frame = {tip:[180.2,463.4], radius:148, angle:-105, turn:1};
const path = stroke(frame, 'V', {pad:0});
const alongAndAcross = path.map(point => unproject(frame,point));
```

각도는 화면 오른쪽에서 시계 방향이 양수다. 나머지 직선이 고른 변에서 시계 방향으로 30° 떨어져 있으면 `turn:1`, 반대면 `-1`이다. `unproject`는 고른 직선을 따라간 거리와 그 직선에서 안으로 들어간 거리를 접힌 종이 반지름의 비율로 돌려준다. 처음부터 놓인 방향, 잘린 뒤의 회전과 크기 변화는 매번 따로 등록한다.

- `pad`는 경계 바깥으로 연장할 양 끝의 길이(CSS px)다. 기본 5, 경계는 0, 아주 조금 안쪽은 −2다. 음수일 때는 양 끝보다 경계에 더 가까운 중간 점도 생략한다. 경계에 접근하는 방법을 바꾸면 앱이 판단할 경로도 바뀐다. 첫 시도의 결과를 보존한다.
- 기본 20등분으로 선을 만든 뒤 화면 좌표에서 한 번 반올림하고 연속으로 같은 위치가 되면 하나만 쓴다. 처음엔 각 위치가 달라야 한다고 검사했는데 반지름 97px의 짧은 호에서 21개가 19개로 줄었다. [검사](../tests/strokes.test.mjs)는 350가지 방향·크기·경로의 원래 점들이 픽셀 반올림 한계 안에서 차례로 대응하는지 확인한다.

```bash
bash research/env.sh node --test tests/strokes.test.mjs
bash research/env.sh node tests/check_strokes.mjs
```

[그림판에서 선 80개를 세 번 재생](../tests/check_strokes.mjs)한 전체 출력이 같았다. 두 크기·엔진, 다섯 선과 경계 접근 네 가지다. 요청한 점마다 브라우저에 도착한 꺾은선의 가장 가까운 선분까지 거리를 구해 최댓값을 기록했다. 중복 위치를 한 번으로 셌다. 시간이나 최종 앱이 실제로 그린 모양을 재는 값은 아니다.

| 선의 양 끝 | 반지름 148에서 Chromium 터치 | 반지름 324에서 Chromium 터치 |
|---|---|---|
| 경계 | 21개 중 14~15개, 최대 1.80px | 21개 중 18~19개, 최대 0.98px |
| 5px 바깥 | 23개 중 17~18개, 최대 3.20px | 23개 중 20~21개, 최대 3.17px |
| 2px 안 | 보낸 19~21개 중 12~14개, 최대 1.71px | 21개 중 18~19개, 최대 1.41px |
| 17px 바깥 | 23개, 0px | 23개, 0px |

포인터의 시작과 이동에서 읽은 선은 두 엔진에서 모두 요청과 일치했다. WebKit의 터치에서도 시작·이동·끝으로 만든 선이 일치했다. Chromium에서 처음 이동이 빠지면 출발점과 그 다음 도착점을 이은 선이 입력 의도와 달라질 수 있다. 17px 바깥에서 시작하면 이 그림판에서는 첫 이동부터 왔다. 같은 방법이 실제 앱의 작업 영역 밖이나 다른 버튼에서 시작할 수 있다. 제품의 안내·허용 범위와 앱에서 사용한 이벤트를 함께 확인한다.

### 취소한 뒤 그릴 수 있어도 클릭이 오지 않을 때

[중단 대조](cases/cancel.mjs)는 같은 그림판에서 버튼 가운데를 짚고 네 점으로 그리다 손을 떼거나 취소한다. 별도의 네 점을 끝까지 그린 다음 같은 버튼을 두 번 짚는다. 각 탭은 400ms 동안 관찰한다. 그림판 포인터 처리기가 붙은 원본과 처리기가 없는 같은 크기의 빈 캔버스로 나눈다. 표의 횟수는 조합 한 개 기준이다.

```bash
bash research/env.sh node research/cases/cancel.mjs
```

| 엔진과 첫 선의 끝 | 첫 탭 | 다음 선의 이동점 | 다음 두 탭의 버튼 pointerup / click | 추가 마우스 클릭 | 재로드 뒤 터치 |
|---|---:|---:|---:|---:|---:|
| Chromium 정상·취소 | 1 | 3 | 2 / 2 | 1 | 1 |
| WebKit 정상 | 1 | 3 | 2 / 2 | 1 | 1 |
| WebKit 취소 | 1 | 3 | 2 / 0 | 0 | 1 |

16개 조합을 두 번 실행했고 모든 출력이 같았다. 두 크기, 처리기 유무에서 같은 관찰이다. WebKit 취소 후에도 버튼에 신뢰된 `touchend`와 `mouseup`이 도착한다. 버튼에 표시된 횟수는 그대로다. 추가 마우스 입력은 진단으로만 썼다. 새로고침하면 그림판 내용도 초기화되어 복구 여부를 판단할 수 없다.

정상적인 선과 탭은 취소 전에 독립된 페이지에서 검증한다. 명시적 취소 뒤에는 즉시 남은 선, 다음 선, 이어지는 버튼 동작을 구분해 기록한다. 이 WebKit 경로에서 중단 뒤 클릭이 없을 경우에는 처리기가 없는 대조에서도 같은 일이 일어난다는 한계를 함께 남긴다. 성공으로 대체하거나 기기·앱 결함으로 단정하지 않는다.

## 선을 그은 직후 다른 단추를 눌렀을 때

2026-12-29 UTC · [눈꽃을 오린 뒤](../runs/0010/after/out/02/index.html) 바로 펼치려다가 Chromium에서 첫 클릭이 생기지 않았다. 위의 명시적 취소 경로와 달리 오림이 정상적으로 끝난 상태였다. 다시 누르면 성공할 수 있다. 그러나 첫 탭이 통했을 때 같은 자리의 두 번째 탭은 단추를 숨긴다. 첫 상태를 읽기 전에 임의로 한 번 더 누르지 않는다.

[별도 대조](cases/after-line.mjs)는 눈꽃과 무관한 [그림판](../tests/fixtures/gesture.html)을 매번 새 파일 컨텍스트에서 연다. 360×760에서 V자 마지막 여섯 점이나 두 점만 보낸다. 손을 뗀 뒤 추가 대기가 지정된 한 조건을 제외하면 곧장 (325, 398)을 탭한다. 그림판의 기본 CSS는 `touch-action:none`이다. 첫 탭의 대상으로 전달된 이벤트와 실제 버튼 숫자를 640ms 뒤 본다. 어느 쪽의 누락도 다른 탭으로 대신하지 않는다.

```bash
bash research/env.sh node research/cases/after-line.mjs > .local/after-line.jsonl
```

그림판에만 추가하는 수신기를 달리했다. ‘듣기’는 기본 동작을 막지 않고 `touchmove`를 듣는다. 시작·이동·종료는 각각 해당 이벤트의 `cancelable`이 참일 때만 `preventDefault()`를 요청했다. 조건 순서를 바꾼 첫 96건에 이어, 수신기 등록 자체가 차이를 만들 가능성을 점검하려고 ‘듣기’를 포함시켜 **다섯 조건을 정순·역순으로** 다시 실행했다. 아래는 두 번째 실행 120건 중 Chromium에서 단추의 클릭이 실제로 일어난 횟수다. 각 칸의 분모는 2다.

| 획과 바로 다음 요청 | 실제 끝점 유지 ms | 추가 없음 | 듣기 | 시작 | 이동 | 종료 |
|---|---:|---:|---:|---:|---:|---:|
| V 끝, 바로 탭 | 77.0~77.9 | 0 | 0 | 2 | 2 | 0 |
| V 끝, 더 오래 누른 뒤 탭 | 126.9~127.8 | 2 | 2 | 2 | 2 | 2 |
| V 끝, 손 뗀 뒤 640ms 더 대기 | 76.8~78.0 | 2 | 2 | 2 | 2 | 2 |
| 5px 이동 | 76.2~76.9 | 2 | 2 | 2 | 2 | 2 |
| 25px 이동 | 76.0~77.0 | 0 | 0 | 2 | 2 | 0 |
| 25px 이동, 더 오래 누름 | 93.1~94.0 | 2 | 2 | 2 | 2 | 2 |

- 두 엔진에서 모든 선의 점과 그림판 기록이 맞았다. 클릭이 빠진 12건도 단추에 신뢰된 `pointerdown → touchstart → pointerup → touchend`가 왔다. 나머지 108건에서는 `mousedown → mouseup → click`까지 왔고 숫자가 한 번 올랐다. WebKit 60건은 모두 후자였다. 실제 유지 시간은 마지막 포인터 이동과 손 떼기의 이벤트 시각 차다. V 끝 즉시 탭은 손을 떼고 다음 단추에 닿기까지 Chromium 2.9~10.4ms, WebKit 2~4ms였다. 같은 요청을 보낸 결과이며 사람이 이 속도로 움직인다는 근거는 없다.
- ‘종료’ 조건에서도 Chromium의 V 끝과 25px 두 종류는 `defaultPrevented`가 참이 된 횟수가 0이었다. 5px의 ‘이동’도 마찬가지다. 요청한 조치와 실제로 일어난 처리를 구분한다. 이 실행에서 관찰한 시간을 범용 제한 시간으로 삼지 않는다.
- [Touch Events의 touchmove 설명](https://www.w3.org/TR/touch-events/#the-touchmove-event)과 [MDN의 첫 이동과 마우스 이벤트](https://developer.mozilla.org/en-US/docs/Web/API/Touch_events#handling_clicks)는 그 접촉에 대한 설명이다. 다음 접촉에서 클릭까지 사라지는 구현상의 원인을 단정할 수 없다. [브라우저가 허용하는 제스처](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action#values)도 따로 보아야 한다. 오리는 한 손가락의 이동만 다루는 시안을 검증한다. 페이지 전체에서 이동을 막거나 단추의 손 떼기를 별도 클릭으로 바꾸면 스크롤과 확대, 실제 클릭이 오는 경우를 다시 검증해야 한다.

이 명령은 누락을 찾아 집계하는 진단이다. 실행 성공이 모든 단추가 응답했다는 뜻은 아니다. `clicks`와 이벤트 순서를 먼저 확인한다. 실제 사용자, 네이티브 앱, iPhone에서의 재현은 미확인이다.

## 정지 접촉과 실제로 실행된 명령

2026-12-29 UTC · 오림을 되돌리기 위해 같은 단추에 손을 댄 채 미리 보고 놓았다. WebKit에서 단추 안에 놓아도 실행되지 않았다. 같은 좌표 두 개를 보내면 이동까지 요청한다. 앱에서 생긴 문제인지 분리하기 위해 [숫자 단추](../tests/fixtures/press.html) 하나로 [다시 시험했다](cases/hold.mjs). 클릭마다 숫자만 하나 오른다.

```bash
bash research/env.sh node --test tests/touch.test.mjs
bash research/env.sh node research/cases/hold.mjs > .local/hold.jsonl
bash research/env.sh node research/cases/cancel.mjs record
bash research/env.sh node research/cases/cancel.mjs minimal
bash research/env.sh node research/cases/cancel.mjs minimal clear
bash research/env.sh node research/cases/cancel.mjs record clear
bash research/env.sh node research/cases/cancel.mjs locator clear
```

정지 접촉을 포함한 입력 시험 16건은 모두 통과했다. 별도 진단 104건은 각 엔진에서 12가지 접촉과 14가지 다음 탭 대조를 각각 정순·역순으로 보냈다. 시간 외의 결과는 순서를 바꿔도 같았다. 첫 12가지의 `pointerup`은 전부 버튼에 왔다. 아래는 순서마다 한 번씩 본 **숫자가 오른 횟수**다. 좌표 단위는 CSS px다. 단추 영역은 120≤x<216, 324≤y<396이다.

| 360×760에서 보낸 동작 | Chromium | WebKit |
|---|---:|---:|
| (168,360) 공개 탭 | 2/2 | 2/2 |
| 같은 점에서 정지 0·110·750·1600ms 요청 | 8/8 | 0/8 |
| 안에서 오른쪽 1·15px | 4/4 | 0/4 |
| 안에서 오른쪽 16·24px | 0/4 | 0/4 |
| (215,360)에서 정지 | 2/2 | 0/2 |
| 같은 점에서 오른쪽 1px 나가 놓기 | 2/2 | 0/2 |
| 나갔다가 돌아와 그 자리에서 놓기 | 2/2 | 0/2 |

- Chromium에서 x=216에서 놓을 때 그 좌표의 요소는 단추 밖이다. 클릭은 출발한 x=215로 왔다. 반대로 가운데에서 16px 옮기고 떼면 끝까지 단추 안에 있어도 클릭이 없다. 15px까지와 달리 16px에서는 `touchmove`도 왔다. 여기서 관찰한 이동량은 새 앱에서 사용할 허용 오차가 아니다.
- 정지 접촉은 이동 없이 종료했다. 실제 접촉 길이는 Chromium 16.4~1617.8ms, WebKit 0~1603ms다. WebKit에서 공개 탭과 저수준 입력은 대기 요청이 0이어도 다른 결과였다. 오래 누른 탓이라고 결론지을 수 없다. [두 엔진의 입력 경로](#사용)와 실제 iPhone 사용을 구별한다.

### 기록 자체가 다음 탭을 바꿨다

첫 접촉은 무이동 110ms 뒤 정상 종료 또는 취소, 두 번째는 같은 자리에 공개 탭이다. 직접 넣은 수신기는 첫 접촉이 끝나고 300ms 뒤 제거했다. 별도로 첫 접촉 전에 `locator`로 버튼 숫자를 한 번만 읽어 봤다. 둘째 탭은 도구의 기록을 끄고 500ms 뒤 `page.evaluate`로 숫자 증가량만 읽었다. 아래 표의 빈 수신기는 창의 캡처 단계에 `passive:true`로 등록한 빈 함수다.

| 첫 접촉 전 추가한 것 | Chromium 정상 후 / 취소 후 | WebKit 정상 후 / 취소 후 |
|---|---|---|
| 없음, 빈 `click` 각각 | 2/2 · 2/2 | 2/2 · 2/2 |
| 빈 `pointerdown`, 빈 `touchstart`, 도구의 기록 각각 | 2/2 · 2/2 | 2/2 · 0/2 |
| `locator.evaluate`, `locator.innerText` 각각 | 2/2 · 2/2 | 2/2 · 0/2 |

[Playwright 1.66.1의 innerText 구현](https://github.com/microsoft/playwright/blob/v1.66.1/packages/playwright-core/src/server/frames.ts#L1342-L1348)은 [선택한 요소에서 스크립트를 실행](https://github.com/microsoft/playwright/blob/v1.66.1/packages/playwright-core/src/server/frames.ts#L1760-L1772)한다. 주입 코드에는 [포인터와 터치 이벤트 목록](https://github.com/microsoft/playwright/blob/v1.66.1/packages/injected/src/injectedScript.ts#L209-L212)과 [창에 수신기를 설치하는 부분](https://github.com/microsoft/playwright/blob/v1.66.1/packages/injected/src/injectedScript.ts#L1502-L1509)이 있다. 측정 방법을 구별할 이유다. 어떤 내부 경로가 클릭을 막았는지는 미확인이다.

[그림판 대조](#취소한-뒤-그릴-수-있어도-클릭이-오지-않을-때)를 다섯 가지로 다시 실행했다. 각 16조건이다. 기존 방식에서 입력 기록을 빼도 버튼의 증가량은 같았다. 빈 캔버스로 교체해도 원래 스크립트는 앞의 그림판을 계속 참조한다. `clear`는 교체 직전에 그 그림판의 네 포인터 처리기를 해제한다. `minimal`은 입력 도구와 창의 기록용 수신기를 빼고 `page.evaluate`로 숫자를 읽는다. `locator`는 이때 읽는 방법만 바꾼다. `mice:null`은 마우스 이벤트 횟수를 보지 않았다는 뜻이다.

| 첫 획을 취소한 WebKit에서 다음 두 탭으로 증가한 숫자 | 기존 그림판 | 빈 캔버스로 교체 |
|---|---:|---:|
| `record`, `minimal`, `record clear`, `locator clear` 각각 | 0 | 0 |
| `minimal clear` | 0 | 2 |

두 폭에서 같은 결과였다. Chromium과 첫 획을 정상 종료한 WebKit에서는 모두 2였다. 빈 캔버스에서도 누락이 재현되므로 선을 그리는 앱 코드만으로 이 차이를 설명할 수 없다. 도구의 수신기를 끄고 앱의 실제 입력 처리기를 남긴 경우도 따로 보아야 한다.

미리보기의 완료 조건을 정할 때는 눌러 본 모양, 아직 바뀌지 않은 원본, 끝났을 때 바뀐 횟수와 다음 선택을 함께 살핀다. 진단에서 클릭이 없었다는 이유만으로 앱 전체에 클릭을 덧붙이면, 정상적으로 전달되는 경우에 두 번 실행될 수 있다.

## 단추 사이를 누르면 어느 쪽이 실행될까

2026-12-29 UTC · 매번 다른 페이지를 열어 같은 단추를 누른다. 화면은 너비 360, 높이 760, 배율 1이다. [시험 앱](../tests/fixtures/step-pair.html)에는 숫자 8과 왼쪽에 −1, 오른쪽에 +1이 있다. 두 단추는 96×56이며 중앙 y는 373이다.

**한가운데를 누르면 한 단이 늘 수도, 줄 수도 있다.** 10px 간격의 가운데 (180,373)는 `elementFromPoint`로 보면 두 단추를 담은 줄이다. 마우스로 그 점을 클릭하면 둘 다 그대로 8이다.

|공개 탭 한 번과 창의 기록 수신기|처음 닿은 대상|단추의 클릭 좌표|변화|
|---|---|---|---|
|Chromium 161.0.8219.4|오른쪽 단추|(187,373)|8 → 9|
|WebKit 27.2|바깥 줄|(171,364)|8 → 7|

- 단추의 위치만 뒤집었을 때도 두 엔진은 각각 오른쪽과 왼쪽을 눌렀다. 실제 명령은 반대로 바뀌었다. 단추마다 `pointerup`과 `click`에 같은 증가·감소 동작을 모두 걸면 양쪽 단추 한가운데를 짚었을 때 6 또는 10이 남았다. 여백 세 점에서는 Chromium이 두 번, WebKit이 한 번씩 실행했다. `pointerup`만 처리하면 WebKit은 세 점 모두 그대로 8이었다.
- [Chromium의 포인터 처리](https://github.com/chromium/chromium/blob/161.0.8219.4/third_party/blink/renderer/core/input/pointer_event_manager.cc#L554-L584)는 터치에 응할 요소를 찾는다. [거리와 겹치는 면적](https://github.com/chromium/chromium/blob/161.0.8219.4/third_party/blink/renderer/core/page/touch_adjustment.cc#L397-L457)을 고려하고 [제스처 위치를 조정한 뒤 다시 대상을 찾는 경로](https://github.com/chromium/chromium/blob/161.0.8219.4/third_party/blink/renderer/core/input/event_handler.cc#L2151-L2195)가 있다.
- Playwright 1.66.1의 [WebKit 탭](https://github.com/microsoft/playwright/blob/v1.66.1/packages/playwright-core/src/server/webkit/wkInput.ts#L175-L189)은 [전용 입력 경로](https://github.com/microsoft/playwright/blob/v1.66.1/browser_patches/webkit/patches/bootstrap.diff#L13465-L13470)를 쓴다. [접촉이 처리되지 않았을 때](https://github.com/microsoft/playwright/blob/v1.66.1/browser_patches/webkit/patches/bootstrap.diff#L18308-L18399) 클릭할 요소를 찾아 조정한 좌표에 마우스 동작을 보낸다. [기준 소스](https://github.com/microsoft/playwright/blob/v1.66.1/browser_patches/webkit/UPSTREAM_CONFIG.sh)의 [주변 후보 탐색](https://github.com/WebKit/WebKit/blob/89ba57fa07876230a8da067603e79e30281af544/Source/WebCore/page/LocalFrame.cpp#L1933-L2097)에는 대각선도 있다. 공개 탭과 저수준 접촉을 구분하고 iPhone에서 같은 좌표로 갈지는 미확인으로 둔다.

### 측정 도중 결과를 바꾼 경우

두 단추 사이를 40px로 벌렸다. y=373에서 x=160…199의 정수 40점을 매번 새 창에서 한 번씩 눌렀다. 모두 CSS 기준으로 단추 밖이다. 원래 앱은 단추의 `click`만 처리했다.

|앱의 클릭에 더한 것|Chromium에서 수가 바뀐 점|WebKit에서 수가 바뀐 점|
|---|---:|---:|
|없음|25|30|
|[접촉 기록](touch.mjs) 사용|19|30|

Chromium에서 기록을 켜면 x=170…172에서 7로 내려가지 않았고 188…190에서 9로 올라가지 않았다. 두 조건에서 명령이 실행된 19점도 클릭 좌표가 달랐다. WebKit은 같은 실험에서 차이가 없었다. 이는 수평 단추 두 개의 한 높이에서 관찰한 값이다. 이를 최소 간격이나 사람의 실수율로 쓰지 않는다.

x=170과 188을 고정하고 하나씩 바꿔 보았다. Chromium에서 `page.evaluate`로 경계를 읽거나 글꼴과 두 프레임을 기다리거나 한 장 촬영한 경우, 창에 빈 클릭 수신기만 둔 경우에는 7과 9였다. `waitForFunction`, `locator().boundingBox()`, 빈 `pointerdown` 또는 `touchstart` 수신기 한 개, 접촉 기록을 각각 적용하면 두 곳에서 모두 8이었다. WebKit은 모두 7과 9였다. 10px 예제의 가운데에서도 Chromium은 수신기 종류에 따라 클릭 x가 189에서 187로 옮겨 갔지만 9로 올라가는 동작은 같았다.

[조건 대기 코드](https://github.com/microsoft/playwright/blob/v1.66.1/packages/playwright-core/src/server/frames.ts#L1609-L1620)는 화면 안에서 실행할 도구를 불러온다. [그 도구의 이벤트 목록](https://github.com/microsoft/playwright/blob/v1.66.1/packages/injected/src/injectedScript.ts#L209-L212)에 포인터와 터치가 들어 있고 [수신기를 창에 등록](https://github.com/microsoft/playwright/blob/v1.66.1/packages/injected/src/injectedScript.ts#L1502-L1509)한다. 빈 수신기만으로도 재현됐으나 내부적으로 같은 경로를 거쳤는지까지 추적하지 않았다.

**다른 앱을 볼 때** 위치는 먼저 별도 창에서 확인한다. 새 창에서는 필요한 위치를 `page.evaluate`로만 대조하고 원래 좌표에 공개 탭을 보낸다. 대기 중에는 앱 자체의 상태나 그림을 본다. 기록을 켰을 때만 문제가 생기거나 사라지는지 확인한다. 레이아웃이 그대로여도 사용자가 보게 되는 결과를 따로 남긴다.

### 재현

[실행 환경](README.md)을 먼저 준비한다. [검산](cases/gap.mjs)은 매번 새 파일 컨텍스트에서 실행한다. 각 조건에서 450ms 대기 후 버튼이 한 일과 화면의 수를 읽는다. 아래 명령은 조건을 앞에서부터 한 번, 뒤에서부터 한 번 실행하고 순서에 따라 결과가 다르면 중단한다.

```bash
set -eu
area=$(mktemp -d .local/gap-XXXXXXXX)
for engine in chromium webkit; do
  for part in basic listeners reach tools; do
    bash research/env.sh node research/cases/gap.mjs "$engine" "$part" >"$area/$engine-$part.jsonl"
  done
done
bash research/env.sh node --test tests/touch.test.mjs
```

- `basic`은 단추·간격·처리기와 마우스, `listeners`는 수신기 종류, `reach`는 40점, `tools`는 선택한 두 점에서 도구를 달리한다. 전체 620회에서 같은 조건의 두 관찰이 일치했다. 앞의 두 묶음은 독립 시험에서 얻은 220회와도 일치했다.
- `hit`은 전송하려는 위치의 요소, `events`는 창의 수신 기록, `captured`는 `touch` 도구의 수신 기록이다. 관찰을 끄면 `null`이다. `actions`에는 단추에 걸린 처리기에서 읽은 이벤트, 대상, 좌표, 신뢰 여부와 적용 직후 숫자가 든다. `final`은 실제 화면에서 읽은 마지막 숫자다. [짧은 회귀 시험](../tests/touch.test.mjs)은 두 엔진의 위치 보정이 달라지면 이전 관찰의 적용 범위를 다시 확인하기 위해 둔다.

## 취소하기 전에 한 번 읽은 위치

[단추의 위치](#측정-도중-결과를-바꾼-경우)를 읽으면 Chromium에서 틈을 누른 결과가 바뀌었다. 그렇다면 **단추 한가운데**를 누를 때에도 같은가? 2026-12-29 같은 환경에서 WebKit의 취소 뒤 첫 탭과 두 번째 탭을 따로 봤다. [귤등 단수 단추](../runs/0011/before/out/02/index.html)와, 같은 자리에 클릭 처리기 하나만 둔 [단순 단추](../tests/fixtures/next.html)를 사용했다.

각 엔진과 문서에서 위치를 재는 창을 따로 열었다. 창은 360×760, 단추 왼쪽 위는 (164.875, 680.21875), 크기는 174.25×63.453125였다. 새 문서에서 반올림한 중심 (252,712)에 정지 접촉을 보내 110ms 뒤 취소했다. 90ms를 기다려 8이 그대로인지 읽고 같은 좌표에 공개 탭을 보냈다. 그 뒤 90ms와 440ms에 수를 읽고 같은 점에 다시 탭했다. 마지막 수는 추가로 440ms를 기다려 읽었다. 두 번 모두 기록을 끈 것이 기본이다. 시간은 대기 요청값이다.

|실행한 조건|Chromium 첫째 → 둘째|WebKit 첫째 → 둘째|
|---|---|---|
|취소 없이 탭 두 번. 앞서 위치를 조회해도 같음|9 → 10|9 → 10|
|취소 전 추가 검사 없음, `locator` 객체만 만듦, `page.evaluate`로 위치를 읽음, 화면 촬영 각각|9 → 10|9 → 10|
|취소 전 `boundingBox()`, `count()`, 없는 요소의 `count()`, `waitForFunction(()=>true)` 각각|9 → 10|8 → 8|
|취소할 때만 접촉 기록|9 → 10|8 → 8|
|취소 뒤에 처음 `boundingBox()`를 쓰거나 첫 탭만 기록|9 → 10|9 → 10|

조건 13개 × 문서 2개 × 엔진 2개를 정순·역순으로 실행한 104개 문서다. 두 종류의 결과와 앞뒤 실행이 일치했다. 첫 탭 90ms와 440ms의 수가 달랐던 경우도 없었다. WebKit 52건 중 20건이 두 탭 모두 8에 머물렀다. 별도 조사에서는 WebKit 문서 108개로 취소 시점과 탭 시점의 기록 여부를 나눠 봤다. 양쪽 조사에 공통으로 들어간 조건에서 첫 탭 결과가 같았다. 위의 104개에서는 두 번째 탭까지 확인했다. 이 수를 사용 중 실수할 확률로 해석하지 않는다.

첫 검산은 모든 시점에 위치가 정확히 같아야 한다고 가정해 중단됐다. 앱은 [누를 때의 동작](../runs/0011/before/out/02/index.html#L120-L122)으로 90ms에 걸쳐 아래로 2px 움직인다. 시간을 나눠 검사하자 Chromium에서 이동 도중 높이가 63.453125에서 63.45318603515625가 되어 다시 한 번 중단됐다. 새 검사는 취소와 첫 탭 직후의 앱에서만 수직 이동 `dy` 0~2px와 관찰된 높이 차이 `dh` ±1/16384px까지를 허용하고 함께 출력한다. 누른 좌표는 그대로다. 조회 때마다 같은 단추가 그 점을 포함하고 늦게 읽을 때에는 처음 좌표로 돌아오는지 확인한다.

**해석 범위.** 조회가 없는 조건에서 앱의 값은 읽었어도 취소 이벤트 도착 자체는 관찰하지 않았다. [Playwright 1.66.1의 개수 조회](https://github.com/microsoft/playwright/blob/v1.66.1/packages/playwright-core/src/server/frameSelectors.ts#L79-L82)와 [선택자 처리](https://github.com/microsoft/playwright/blob/v1.66.1/packages/playwright-core/src/server/frameSelectors.ts#L233-L251), [조건 대기](https://github.com/microsoft/playwright/blob/v1.66.1/packages/playwright-core/src/server/frames.ts#L1609-L1620)는 문서에서 실행하는 도구를 부른다. [앞서 확인한 수신기](#기록-자체가-다음-탭을-바꿨다)도 참고한다. 빈 조회만으로도 결과가 달라져 대상의 크기를 읽은 것만으로 설명할 수 없다. 내부 원인과 iPhone에서의 동작은 미확인이다.

[실행 코드](cases/lookup.mjs)는 두 번째 실행에서 같은 조건의 버튼 값이 달라지면 오류로 종료한다. `before`는 첫 탭 직전, `once`·`later`는 첫 탭 후 두 수, `twice`는 둘째 탭 후다. `down`과 `first`는 각각 취소 접촉과 첫 탭의 이벤트이며 `null`은 미관찰이다.

```bash
bash research/env.sh node research/cases/lookup.mjs webkit
bash research/env.sh node research/cases/lookup.mjs chromium
bash research/env.sh node --test tests/touch.test.mjs
```
