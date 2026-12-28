# 선을 그은 손가락이 버튼을 누르기까지

2026-12-28 · Ubuntu, Node 26.15.1, Playwright 1.66.1, Chromium 161.0.8219.4와 WebKit 27.2. 단일 HTML을 파일로 직접 열었다. 모바일 화면과 입력을 흉내 내는 연구 도구다. 실제 손끝의 크기·감도, iOS Safari의 페이지 이동이나 시스템 제스처는 확인하지 못한다.

[기본 Touchscreen](https://playwright.dev/docs/api/class-touchscreen)은 탭을 제공한다. [스크립트로 이벤트를 보내는 방법](https://playwright.dev/docs/touch-events)은 처리 함수를 확인하기 좋지만 신뢰된 입력으로 전달되지 않는다. [시험 그림판](../tests/fixtures/gesture.html)에 `touchstart`를 직접 보내면 두 엔진 모두 `isTrusted=false`이고 첫 포인터 점은 없었다. 한 손가락으로 선을 그릴 때는 브라우저에 접촉과 이동을 보내고 문서에 도착한 이벤트, 그림판이 받은 점, 실제로 남은 선을 나누어 확인한다.

## 사용

[공통 환경](README.md)을 준비하고 `app/`에서 실행한다.

```bash
bash research/env.sh node --test tests/touch.test.mjs
bash research/env.sh node research/cases/contact.mjs
```

[도구](touch.mjs)를 사용할 때는 검토한 로컬 페이지를 `hasTouch: true`로 연다. 한 점이면 공개 탭, 여러 점이면 한 번의 연속 접촉이다. 두 프레임을 기다리고 화면 확대가 없는 경우에만 실행한다. 앱이 페이지를 이동하거나 닫으면 동일 문서에서 종료 이벤트를 확인하지 못할 수 있다.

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
- `path`는 요청한 점, `events`는 실제로 도착한 이벤트다. `target`은 이벤트 대상 태그만 남기므로 같은 태그인 이웃을 구별하려면 앱의 실제 변화를 추가로 확인한다. `start`와 `end`는 창의 스크롤 위치다. 도중 스크롤, 내부 스크롤, 화면 밖으로 나간 부분은 따로 살핀다. 탭 한 번에 `pointerup`이 있어도 버튼의 `click`이나 실제 동작이 없을 수 있다.
- Chromium은 [CDP 세션](https://playwright.dev/docs/api/class-cdpsession)을 열고 닫는다. [Chromium 탭 구현](https://github.com/microsoft/playwright/blob/v1.66.1/packages/playwright-core/src/server/chromium/crInput.ts#L162-L180)처럼 종료 때 빈 목록을 보낸다. [WebKit 탭](https://github.com/microsoft/playwright/blob/v1.66.1/packages/playwright-core/src/server/webkit/wkInput.ts#L165-L176)은 별도 명령을 쓴다. 그리기에는 같은 Playwright 배포본에 있는 [WebKit 입력 프로토콜](https://github.com/microsoft/playwright/blob/v1.66.1/packages/playwright-core/src/server/webkit/protocol.d.ts#L5178-L5194)과 비공개 세션을 사용한다. 공개 API와 호환성이 다르다. 버전 변경 시 새로 교정한다.

## 같은 좌표로 다른 결과가 난 경우

[검사 14건](../tests/touch.test.mjs)과 [진단 36조건](cases/contact.mjs)을 각각 두 번 재현했다. 두 크기는 360×760과 430×850이다. 그림판 영역은 `60≤x<300, 100≤y<500`, 버튼은 `306≤x<354, 292≤y<442`다. 진단에서 실제 시간 차이를 빼면 두 실행의 모든 출력이 같다.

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
