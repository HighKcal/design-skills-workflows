# 앱 연구 환경

이 문서의 모든 명령은 저장소의 `app/`에서 실행한다. 다른 프로젝트와 패키지 설치 경로나 브라우저를 공유하지 않는다. Python 3.10+와 Node 22+가 필요하다. Ubuntu 26.04의 Node 26.15.1, Python 3.14.4, Noto Sans CJK KR에서 시험했다.

```bash
python3 -B lab.py status
bash research/env.sh setup
bash research/env.sh node --test tests/mobile.test.mjs
```

`setup`은 잠금 파일에 고정된 npm 패키지를 `node_modules/`에 새로 설치한다. 전용 브라우저 2종과 캐시는 `.local/`에 둔다. Linux 시스템 라이브러리가 부족하면 해당 엔진을 미검증으로 남기고 사용 가능한 환경을 명시한다. 실행 로그, 임시 캡처와 제작 중 탐색은 `.local/`에 두고 비교에 사용한 최소한의 최종 화면만 각 회차의 views에 보존한다.

## 무엇을 재현하는가

- `research/mobile.mjs`는 HTML 한 파일을 새 브라우저 컨텍스트의 가상 주소로 제공한다. 각 시안에 따로 생성한다. 외부 리소스 요청과 실행 오류를 기록한다. 같은 탭의 새로고침과 새 세션의 데이터 분리를 실제로 검사한다.
- `inspectLayout`은 가로 넘침, overflow로 잘릴 가능성이 있는 텍스트, 보이는 조작부의 중심 가림과 축이 24 CSS px보다 작은 후보를 찾는다. 겹친 모달 뒤의 배경, 아이콘의 대체 히트 영역, 의도한 말줄임 등은 직접 확인한다. 스크롤 밖 항목, 글자 사이 겹침과 키보드 초점은 별도 조작으로 살핀다.
- `stressText`는 그 시점의 HTML 글자 크기를 계산해 2배로 덮어쓰는 변형 시험이다. 가로 320 CSS px 재배치와 분리한다. 재렌더링 뒤에는 새 화면에서 다시 적용한다. `inspectAxe`의 incomplete는 미확인으로 기록한다. 검사 결과를 접근성 인증으로 해석하지 않는다.
- [Playwright 에뮬레이션 문서의 Introduction과 Devices](https://playwright.dev/docs/emulation)는 뷰포트, 터치 등 흉내 낼 수 있는 속성을 설명한다. headless Chromium과 Linux WebKit에서 탭 이벤트가 동작해도 모바일 웹 프로토타입 근거에 한정한다. iOS Safari, 기기 키보드, VoiceOver, 실제 손가락의 오조작을 확인하려면 별도 환경과 사용자가 필요하다.

실험 변수는 W3C의 [1.4.10 재배치](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html), [1.4.4 텍스트 확대](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html), [2.4.11 초점 가림](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html), [2.5.8 표적 크기와 예외](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)에서 가져왔다. 24 CSS px 아래에도 간격 등 예외가 있고 중심이 가려졌다는 사실만으로 완전히 가려진 키보드 초점이라고 할 수 없다. 이 기준을 pt나 dp로 그대로 옮기지 않는다.

## 교정과 근거

[출처와 의사결정](evidence.md)을 읽고 새 과제에 어떤 가설을 옮길지 기록한다. 비교를 동결하기 전에 아래 검사를 실행한다.

```bash
bash research/env.sh node --test tests/*.test.mjs
```

`tests/calibration.test.mjs`에서는 표시 개수가 같아도 대상이 다른 경우, DOM에는 남아 있으나 화면에서는 이름이 잘린 경우, 첫 탭이 먹히지 않거나 거짓 성공을 보여주는 경우와 새로 열었을 때 상태를 잃는 경우를 대조한다. `research/records.mjs`에 넘기는 행은 관찰한 값과 별도로 정한 기대값을 각각 쓴다. 표시 순서는 무시하므로 순서 자체가 요구사항이면 따로 비교한다.

## 종료된 실험 다시 보기

```bash
python3 -B -m unittest discover -s tests -v
python3 -B -m research.archive 0001
python3 -B -m research.archive 0001 --rebuild
```

저장소에는 원본과 판정에 사용한 대표 화면, 익명 순서를 담은 상태 기록, 공개 전 검토문과 공개 결과를 보관한다. `pair/`와 `compare.html`을 중복 저장하지 않는다. 번호를 바꾸면 다른 종료 회차도 확인할 수 있다. 기본 동작은 과거 동결본과 출력·검토의 지문을 대조하고 임시 위치에서 당시 순서대로 재구성한다. `--rebuild`는 일치하는 사본이 없을 때만 해당 회차에 복원한다. 기존 사본이 다르면 덮어쓰지 않는다. 검토 페이지 생성기가 바뀌어 원래 바이트를 재현할 수 없는 경우에도 중단한다. 확인 대상은 변경 감지와 순서 보존이며 서명자의 신원은 검증하지 않는다.

`bench/`와 각 회차의 `frozen/bench/`에는 제작자에게 주지 않는 검토 계획을 보관한다. 공개 사본에 해당 폴더가 없으면 도구가 미검증으로 표시한다. 신규 실험을 할 때는 새 과제·계획·후보를 준비한 뒤 실행 지시문의 순서를 따른다. **작업 중인 회차에는 복원 도구를 쓰지 않는다.** 이미 무효 처리한 회차는 깨진 상태도 포함해 그대로 둔다.
