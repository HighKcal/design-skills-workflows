# 웹 실험 재현

모든 명령은 저장소의 `web/`에서 실행한다. Python 3.10 이상, Node 22 이상과 npm, Playwright 브라우저가 요구하는 Linux 시스템 라이브러리, 같은 한글 글꼴이 필요하다. 첫 실행 환경은 Python 3.14.4, Node 26.15.1, npm 11.21.3, Noto Sans CJK KR 131334, Noto Serif CJK KR 131268이었다. 글꼴 번호는 `fc-match 'Noto Sans CJK KR' -f '%{fontversion}\n'` 방식으로 확인한다.

```sh
python3 lab.py status
./with-env npm --prefix "$PWD" ci --ignore-scripts --no-audit --no-fund --workspaces=false
./with-env node node_modules/playwright/cli.js install chromium --only-shell
./with-env node node_modules/playwright/cli.js install firefox webkit
./with-env node --test tests/calibration.test.mjs tests/views.test.mjs
```

`with-env`는 브라우저·임시 프로필·패키지 캐시를 이 폴더의 `.local/`에 둔다. 시스템 설치나 사용자 브라우저에 연결할 필요가 없다. 같은 브라우저를 공유하지 않는다. Chromium 161.0.8219.4, Firefox 162.0.1, WebKit 27.2에서 한글 버튼의 역할·이름 선택과 클릭을 확인했다. Linux에서 폭을 줄인 결과를 실제 iPhone이나 보조기기 결과로 간주하지 않는다.

## 비교할 때

1. `python3 lab.py begin` 전 반례와 수용 조건을 확정한다. 제작자는 각각 새 대화, 별도 `work/` 하위 경로, 동일 요청, 독립 브라우저를 쓴다. 검사 코드와 예상 답을 전달하지 않는다.
2. 첫 화면은 `./with-env node research/capture.mjs 사이트폴더 새출력폴더`로 만든다. 입력은 자체 완결된 index.html이 있는 전용 디렉터리다. 기본 엔진은 Chromium이다. 새 임시 로컬 HTTP 포트와 독립 컨텍스트, 한국어·서울·밝은 테마·DPR 1·동작 줄이기, 1440×900·390×844·768×900·320×640 순서로 촬영한다. 같은 파일명에 덮어쓰지 않는다. `browser.mjs`의 `visit`은 화면 전환·새로고침 동안 같은 출처를 유지한다. 일반 HTTP 요청은 해당 로컬 출처로 제한한다.
3. `lab.py pair` 후 시각 검토자는 첫 화면과 실제 조작을 먼저 기록한다. 구현 검토자는 독립적으로 사용 흐름을 탐색하고, 반복 절차를 실행 가능한 검사로 작성한다. 선택자가 어긋난 경우 양쪽에서 같은 과제를 다시 실행한다. 판정 기준 자체를 바꿔야 하면 회차를 무효로 닫는다.
4. `review.md`를 확정한 뒤에만 매핑을 공개한다. 결정과 근거를 기록하고 채택본만 내보낸다. 작업 중 원본, 비교 화면과 메타데이터는 로컬에 보존한다. 공개 이력에는 원본 웹 코드와 입력, 검토·결정 기록을 싣는다. 렌더링과 복제된 pair는 제외하므로 다른 체크아웃에서는 닫힌 회차의 원본 코드로 새 작업 폴더에 재촬영한다. 새 이미지를 동결 당시의 증거로 간주하지 않는다.

## 반례 검사 해석

[Playwright 검사 절차](https://playwright.dev/docs/test-agents)의 탐색·계획·실행·수리 구분을 따른다. `tests/calibration.test.mjs`는 결함을 넣고 뺀 화면으로 탐지 가능성을 점검한다.

- 문서 너비가 맞아도 잘린 안내문이 있다. `layout`은 국소 잘림 의심 목록을 반환한다. 장식·의도한 말줄임도 포함될 수 있어 실제 내용을 확인한다.
- 탭으로 포커스가 가고 Playwright가 보인다고 판정해도 덮개가 클릭을 막는다. `focusSample`은 9개 지점의 히트 테스트다. 레이블 위임·pointer-events·투명도 때문에 오판할 수 있다. 실제 탭과 클릭, 표시를 함께 본다.
- 완료 문구가 같아도 저장된 값이 다르다. 독립적으로 정한 기대값과 재진입 결과를 대조한다.
- 이름 없는 버튼을 axe-core에서 탐지했다. 적용 규칙은 `signals.mjs`에 명시한다. [접근성 테스트 안내](https://playwright.dev/docs/accessibility-testing)처럼 각 상태에서 실행하고 미실행, 수동 확인 필요, 위반을 분리한다. 통과 규칙 개수로 품질·전체 적합성을 판단하지 않는다.

## 같은 장면을 비교하기 위한 사전 확인

범용 비교 페이지는 장수가 달라도 열리도록 설계돼 있다. Chromium에서 한쪽은 1440×900 한 장, 다른 쪽은 390×844 두 장을 공급하자 첫 쪽에 서로 다른 크기가 나란히 표시됐고 둘째 쪽에는 한쪽이 비었어도 선호 선택과 의견 복사가 활성화됐다. 같은 조건을 전제로 하는 실험에는 잘못된 짝이다.

`./with-env node research/check-views.mjs runs/0001`처럼 양쪽 촬영 후 해당 회차로 실행한다. 상대 이름과 개수, 브라우저 디코딩, 대응 이미지의 가로·세로 픽셀을 확인한다. 대응 파일의 이름은 버전 정보 없이 과제와 장면에 따라 고정한다. 짝이 다르면 원인을 찾고 같은 조건으로 양쪽을 다시 촬영한다. 입력과 제작물은 변경하지 않는다. 크기가 같은 잘못된 장면이나 서로 다른 폰트는 이 도구로 판별할 수 없다. 화면을 직접 대조한다.

## 저장소를 다시 열었을 때

`./with-env python3 -m research.history`는 닫힌 회차의 공개 가능한 부분만 검사한다. 입력, 이전에 채택한 기준, 양쪽 웹 원본, 공개 전 검토 원문과 채택한 내보내기를 `state.json`의 기록과 대조한다. 진행 중인 회차는 `python3 lab.py status`에서 확인한다. 무효 회차는 결정을 기록하되 입력·결과가 남지 않을 수 있어 내용 일치를 보장하지 않는다. 렌더링, 복제한 pair와 임시 로그는 이 검사에 포함하지 않는다.

`./with-env python3 -m unittest discover -s tests -p 'test_history.py' -v`로 별도 임시 회차에서 검증할 수 있다. 원본·검토·내보내기를 바꿔 검출 여부를 확인하며, 채택 뒤에 무효·보류·유지가 와도 같은 기준이 선택되는지 확인한다.
