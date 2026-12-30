# 앱 연구 환경

이 문서의 모든 명령은 저장소의 `app/`에서 실행한다. 다른 프로젝트와 패키지 설치 경로나 브라우저를 공유하지 않는다. Python 3.10+와 Node 22+가 필요하다. Ubuntu 26.04의 Node 26.15.1, Python 3.14.4, Noto Sans CJK KR에서 시험했다.

```bash
python3 -B lab.py status
bash research/env.sh setup
bash research/env.sh node --test tests/mobile.test.mjs
```

`setup`은 잠금 파일에 고정된 npm 패키지를 `node_modules/`에 새로 설치한다. 전용 브라우저 2종과 캐시는 `.local/`에 둔다. Linux 시스템 라이브러리가 부족하면 해당 엔진을 미검증으로 남기고 사용 가능한 환경을 명시한다. 실행 로그, 임시 캡처와 제작 중 탐색은 `.local/`에 두고 비교에 사용한 최소한의 최종 화면만 각 회차의 views에 보존한다.

## 무엇을 재현하는가

[배정 전에 무엇을 아는지 확인하기](context.md)에서 공통 시작 확인, 제작자에게 이미 보인 정보와 맡긴 의뢰를 구분한다.

- `research/mobile.mjs`는 HTML 한 파일을 새 브라우저 컨텍스트의 가상 주소로 제공한다. 각 시안에 따로 생성한다. 외부 리소스 요청과 실행 오류를 기록한다. 같은 탭의 새로고침과 새 세션의 데이터 분리를 실제로 검사한다.
- [새벽 우유](dawn-milk/README.md)는 두 우유의 수량을 맞춘 뒤 같은 종류 또는 다른 종류의 이력을 되돌린다. 누른 채 단축키를 쓸 때와 가방을 보며 화면을 돌렸을 때를 [한 파일 예제](../examples/dawn-milk/README.md)에서 확인한다.
- [막간 후속 앱](makgan.md)은 시간표가 다시 정렬돼도 누르던 명령이 다른 통화나 일괄 확정으로 이어지지 않는지 확인한다. [실행과 조작](../examples/makgan/README.md).
- [막간](interval.md)은 [두 주의 녹음 일정 여섯 편](../runs/0014/result.md)에서 한 번에 바꿀 날짜와 통화를 잡을 수 있는 시각을 확인한다. 통화가 맨 아래에 올 때 추가 단추의 자리가 삭제로 바뀌는 경우도 재현한다.
- [장날](market.md)은 [장보기 앱 여섯 편](../runs/0013/result.md)에서 잘못 누른 두부를 복구하고, 고른 세 품목과 새 담당을 실제 두 목록에서 확인한다. 인계받은 사람의 첫 좌표와 직접 고른 순서, 다른 날로 넘어간 자리를 다시 누른 결과를 재현한다.
- [햇조각](haetjogak.md)은 [온실 장식 주문](../examples/haetjogak/README.md)의 고른 점과 실제 바뀐 부위를 구별한다. `bash research/env.sh node --test tests/haetjogak.test.mjs`로 적용·취소와 다음 한 점까지 확인한다.
- [작은 견본의 금속선](canvas-lines.md)은 큰 그림을 한 번에 줄일 때와 볼 크기로 다시 그릴 때, 얼룩과 틈과 위치를 따로 측정한다. `bash research/env.sh node research/cases/canvas-lines.mjs`로 두 엔진의 결과를 본다.
- [한 손가락 연속 입력](touch.md)은 오프라인 파일에서 정지 접촉과 이동, 실제로 손을 뗀 곳, 중단과 다음 클릭을 대조한다. [수신기 대조](cases/hold.mjs)와 [취소 전 조회](touch.md#취소하기-전에-한-번-읽은-위치)로 기록과 위치 조회 자체가 영향을 주는지 살핀다. `bash research/env.sh node --test tests/touch.test.mjs`로 두 엔진을 확인한다.
- [같은 자리를 누른 경우와 다른 명령을 곧바로 쓴 경우](return-taps.md)는 확인창을 여는 위치, 실제 접수된 명령과 다시 불러온 기록을 비교한다. 글자 크기와 화면 확대를 나눠 본다.
- [한 칸의 도시의 두 창](forum.md)은 영상 뒤에 복원할 장과 고치는 중인 문구를 구분한다. [진행 데스크](../runs/0012/result.md)의 네 작품에서 순서를 건너뛰고 사회자로 복귀하는 경로, 같은 자리를 연속으로 누른 결과와 글자가 비어 보이는 경우를 대조했다. [문구가 같은 두 사람](forum-history.md)의 편집 이력과 실제 송출은 이 회차를 마친 후에 따로 검증했다.
- [손목토시의 다음 실](cuffs.md)은 겉면 도안과 뜨는 순서, 마지막 단과 다음 단을 검산한다. [귤등](../runs/0011/result.md)의 네 작품에서 한쪽을 다 뜬 자리를 다시 누르거나 누른 도중 다른 손을 선택해 본다.
- [같은 번호를 두 번 안내했다](milbit.md)는 다른 지점으로 갈지 판단하는 일과 늦게 기록을 고치는 일을 나눠 본다. [밀빛](../examples/milbit/README.md)에서 지점·주문과 안내 순서를 바꾸며 접수표, 복귀 위치와 눌림 표시를 대조한다.
- [마지막 오림을 메울 때](undo.md)는 같은 두 홈을 낸 순서와 다시 접는 자리를 바꿔 본다. [밤여백 예제](../examples/snowcut/README.md)는 한 파일로 열 수 있다. 조작·낙관의 복원과 캡처가 글자 대비 측정에 미친 영향을 따로 확인했다.
- [접힌 종이와 펼친 윤곽](folds.md)은 구멍, 바깥까지 열린 파임, 같은 양 끝 사이 손으로 그린 선의 차이를 따로 살핀다. [Cutfold](cutfold/README.md)에서는 화면에 남은 선과 실제 조각, 버리기 직전 1px 차이와 취소 기록을 대조했다.
- [보이는 칸과 입력을 받은 곳](visible-input.md)에서 제작용 함수가 보여 주는 좌우 표본과 투명도, 누르는 동안의 상태를 대조했다. 입력값은 검토용 합성 자료에서 별도로 확인한다.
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

[검토자가 직접 고르는 웹 동작](web-play.md)에서는 두 작품을 반대 순서로 열고 손을 대기 전의 예측과 변화, 마감, 선호를 따로 남긴다. [순차 화면 검토](firstlook.md)는 정지 자료에서의 첫 독해, 조작 예측과 실제 첫 동작을 대조한다. 검토자에게는 이미 관찰한 장면과 지금 볼 한 장만 제공한다. 제시 순서가 다른 두 기록은 마지막에 진행자가 짝짓는다.

[일의 우선순위](priorities.md)와 [같은 의뢰에서 두 작품씩 만드는 경우](repeat.md)를 대조한다. 개별 관찰과 선호가 어떤 조건에서 비교 전체의 결론을 바꾸는지 검산한다. `python3 -B -m tests.check_repeat`는 두 항목을 전수 대조한다. [같은 환경에서 얻은 네 작품의 결과](repeat.md#같은-환경에서-얻은-네-작품의-결과)는 각 창에서 어떤 차이가 함께 나왔는지를 보존한다.

## 종료된 실험 다시 보기

```bash
python3 -B -m unittest discover -s tests -v
python3 -B -m research.archive 0001
python3 -B -m research.archive 0001 --rebuild
```

저장소에는 원본과 판정에 사용한 대표 화면, 익명 순서를 담은 상태 기록, 공개 전 검토문과 공개 결과를 보관한다. `pair/`와 `compare.html`을 중복 저장하지 않는다. 번호를 바꾸면 다른 종료 회차도 확인할 수 있다. 기본 동작은 과거 동결본과 출력·검토의 지문을 대조하고 임시 위치에서 당시 순서대로 재구성한다. `--rebuild`는 일치하는 사본이 없을 때만 해당 회차에 복원한다. 기존 사본이 다르면 덮어쓰지 않는다. 검토 페이지 생성기가 바뀌어 원래 바이트를 재현할 수 없는 경우에도 중단한다. 확인 대상은 변경 감지와 순서 보존이며 서명자의 신원은 검증하지 않는다.

`bench/`와 각 회차의 `frozen/bench/`에는 제작자에게 주지 않는 검토 계획을 보관한다. 공개 사본에 해당 폴더가 없으면 도구가 미검증으로 표시한다. 신규 실험을 할 때는 새 과제·계획·후보를 준비한 뒤 실행 지시문의 순서를 따른다. **작업 중인 회차에는 복원 도구를 쓰지 않는다.** 이미 무효 처리한 회차는 깨진 상태도 포함해 그대로 둔다.

## Linux GTK 4 앱 조작

```bash
bash research/env.sh node --test tests/gtk.test.mjs
```

이 환경의 `/usr/bin/python3`에 PyGObject와 Gtk 4.22.4가 있으며 `/usr/bin/gtk4-broadwayd`를 쓸 수 있다. [GTK의 Broadway 설명](https://docs.gtk.org/gtk4/broadway.html)처럼 GTK 프로그램이 만든 창을 웹 소켓으로 브라우저에 보내는 실험용 백엔드다. 이 스택의 근거는 **Linux GTK 위젯 + Broadway 표시 + Chromium 마우스 입력**이다. Wayland, X11, 운영체제의 접근성 트리, 실제 터치나 입력기는 여기서 확인할 수 없다.

- `withGtk`는 각 실행에 전용 임시 폴더, 루프백 포트, GTK 디스플레이, 브라우저와 Python 프로세스를 만든다. 연구자가 작성하고 검토한 가상 데이터 기반 앱에만 사용한다. 앱의 파일 접근을 강제로 격리하는 도구가 아니므로 낯선 코드를 실행하지 않는다.
- `gtk_observe.py`가 매핑된 실제 위젯의 좌표와 라벨, 토글, 초점을 읽는다. 마우스는 해당 창의 좌표를 보정해 입력한다. 레이아웃 정보만으로 시야에 들어오거나 누를 수 있다고 단정하지 않는다. 조작 후 실제 값과 화면을 함께 확인한다.
- `tree()`와 `click()`은 단일 창 기준이다. 다중 창이면 `read()`로 구분하고 별도로 좌표를 검증한다. 이 버전에서는 브라우저의 HTML 버튼 수가 0개여서 웹 DOM 검사기로 위젯을 채점하지 않는다.
- 정상 대조는 버튼 위 호버 효과가 결과에 섞이지 않게 라벨 영역만 다시 캡처한다. 오류 대조에서는 앱이 열린 상태에서 의도적으로 중단한 후 전용 폴더 정리를 확인한다.

[GNOME Adaptive Layouts의 작은 화면 처리](https://developer.gnome.org/hig/guidelines/adaptive.html)와 [Android 목록·상세 패턴](https://developer.android.com/develop/ui/compose/layouts/adaptive/list-detail)의 공통 질문은 가용 공간이 변할 때 읽던 대상과 행동을 어떻게 유지하는가다. [GNOME Boxed Lists의 행과 초점 지침](https://developer.gnome.org/hig/patterns/containers/boxed-lists.html)은 행 안의 포커스 중복을 찾는 데 사용한다. Android 구현과 GNOME의 치수·동작 규칙은 별도로 다룬다.

### 변형 시험

모바일의 `screens`는 각 폭과 글자·색 조건을 새 컨텍스트에서 열어 앞선 변형이 다음 결과에 남지 않게 한다. `tabOrder`의 중심 가림은 직접 점검할 후보이며 그 자체로 접근성 판정은 아니다.

GTK에서 `resize(width, height)`는 [Gtk.Window.set_default_size](https://docs.gtk.org/gtk4/method.Window.set_default_size.html)로 크기를 요청하고 실제 할당된 폭과 높이를 반환한다. 최소 폭이 커서 요청이 무시되는 경우를 별도로 기록한다. `withGtk`의 `dataDir`에 미리 만든 `.local/` 하위 독립 폴더를 지정하면 두 번의 프로세스 실행으로 저장 여부를 확인할 수 있다. 실행 호출자가 그 폴더를 정리한다.

## 제작 기회 맞추기

0001에서는 한쪽이 한 번 더 CSS를 고쳤다. 앞서 기록한 SHA-256과 세 폭의 제작자 캡처가 모두 동일한 첫 보정본을 복원해 비교할 수 있었다. 다음부터는 이 수작업을 피하고자 단일 파일 실험의 두 제출 시점을 분리한다.

```bash
python3 -B -m research.submit .local/maker/main.py first
# 미리 정한 동일한 검토·보정 기회를 사용한 뒤
python3 -B -m research.submit .local/maker/main.py delivery
```

각 제작자는 자기 작업 폴더와 입력 파일명을 쓴다. `first`는 초기 구현을, `delivery`는 보정한 결과 또는 변경이 필요 없었던 같은 파일을 복사한다. 도구가 출력한 두 지문을 보관하고 실제 비교 전 `submissions/delivery/` 사본을 다시 대조한다. 저장 단계는 덮어쓰지 않으며, 원본 파일을 계속 편집해도 제출본에는 반영되지 않는다. 이는 우발적 오염을 줄이는 절차다. 실제 수정 횟수를 추론하거나 사용자 개입을 차단하지는 않는다.

## Linux Qt Quick 앱 조작

```bash
bash research/env.sh qt-setup
bash research/env.sh qt -m unittest tests.quick_test -v
bash research/env.sh qt -m research.quick tests/fixtures/Counter.qml --size 360 720 --click 180 360 --save .local/counter.png
```

- Ubuntu x86_64에 설치된 uv 0.14.0과 /usr/bin/python3로 검증했다. [PySide6-Essentials](https://pypi.org/project/PySide6-Essentials/)와 shiboken6의 Linux x86_64 휠만 지문을 고정해 `.local/qt`에 복사한다. glibc 2.34+, CPython 3.10~3.15 범위의 해당 휠을 쓸 수 있는 환경용이다. 영구 프로젝트나 가상환경을 상위에서 찾지 않는다.
- `bash research/env.sh qt` 뒤에 Python 인자를 준다. 단일 최상위 Qt Quick 창, Qt 플랫폼 offscreen, Basic 컨트롤 스타일, [소프트웨어 렌더러](https://doc.qt.io/qt-6/qtquick-visualcanvas-adaptations-software.html)를 쓴다. Qt 6.12.1에서 실제로 해당 렌더러인지 확인한다. 셰이더 효과와 하드웨어 가속 글자 변환은 이 환경에서 판단할 수 없다. 설정 경로는 프로세스마다 분리한다. 프로젝트에서 검토한 로컬 자료만 실행한다. 코드를 격리하는 보안 도구는 아니다.
- `with session(source, width, height) as q`에서 [QTest의 QWindow 입력](https://doc.qt.io/qt-6/qtest.html#mouseClick-1)으로 클릭과 키 입력을 보낸다. `q.resize`의 실제 할당, `q.grab()`의 창 이미지, `q.tree()`의 텍스트·위치, [activeFocusItem](https://doc.qt.io/qt-6/qquickwindow.html#activeFocusItem-prop)을 함께 본다. 기본 대기는 100ms라 더 긴 전환에는 완료 조건을 별도로 기다린다. 클릭을 가로채는 층이 있어도 버튼의 enabled는 참일 수 있다. 버튼을 덮은 교정 시험에서 마우스와 Space의 결과가 갈리는지 확인한다.
- 0003에서 팝업이 열린 채로 Python의 `childItems()`를 순회하면 검사기가 비정상 종료되는 경우가 있었다. [Overlay](https://doc.qt.io/qt-6/qml-qtquick-controls-overlay.html#details)가 있는 창 전체를 기준으로 Qt 엔진 안에서 읽고, [장면 좌표로 변환한 사각형](https://doc.qt.io/qt-6/qml-qtquick-item.html#mapToItem-method)과 표시 정보만 가져온다. 창 안에 열리는 팝업을 확인한 방법이다. 별도 창, 캔버스에 그린 글자, 클리핑과 가림은 포함하지 않는다. `tests/fixtures/Overlay.qml`은 세 크기 전환에서 팝업 항목·초점·닫힘을 점검한다.
- [세 줄의 좌표와 날짜 왕복](qml-names.md)에서 QML 이름이 서로 가려 열리지 않거나, 날짜를 눌러도 값이 그대로인 경우와 정상 대조를 재현한다. `bash research/env.sh qt -m research.cases.qml_names`로 실행한다.
- Qt [ListView의 delegate 생명주기와 forceLayout](https://doc.qt.io/qt-6/qml-qtquick-listview.html#avoid-storing-state-in-delegates)을 참고한다. 스크롤 뒤 사라질 수 있는 자식 표시는 재진입할 때 다시 읽는다. 모델 변경과 화면 갱신 사이에 프레임 차이가 날 수 있다.
- Qt 전용 시험은 기본 Python 탐색 시험과 분리한다. 실제 Linux 그래픽 세션이 있다면 `bash research/env.sh qt-window 경로/Main.qml`로 실행할 수 있다. 여기서 검증한 범위는 offscreen 창의 합성 입력과 소프트웨어 픽셀이다. 실제 터치·모바일 OS·입력기·보조기기·화면 밀도와 물리적 길이는 별도 검증이 필요하다.
- [두 창에서 무엇을 보았는가](qt-windows.md)는 별도 관객 창을 둔 경우다. 창이 잠깐 가려지거나 중간 장을 놓친 경우, 합성 한글 조합, 전용 Xvfb 키 입력과 offscreen을 대조한다. [Qt 익명 검토](qt-play.md)에서는 한 창 또는 두 창을 읽고 직접 다음 조작을 정한다. 처음 연 상태와 앞선 일을 끝낸 뒤 인계받은 상태에서 출발할 수 있다.
- [한 칸의 도시](han-kan.md)는 두 창에서 정정 전후와 검정 화면 복귀를 대조한 [단일 파일 예시](../examples/han-kan/README.md)다. 관객 창만 잃었을 때의 복구까지 `bash research/env.sh qt -m unittest tests.qt_hankan_test tests.qt_hankan_output_test`로 시험한다.

## 익명 비교 페이지 실사용 검사

선호를 묻는 정지 검토에는 [제시 순서와 개별 기록](order.md)을 함께 쓴다.

```bash
python3 -B -m research.archive 0001 --rebuild
bash research/env.sh node research/preview.mjs 0001
```

회차 번호 여러 개도 받을 수 있다. `pair` 직후에는 이미 만들어진 페이지를 검사하고, 종료된 회차의 페이지가 없는 경우에만 앞의 복원 명령을 실행한다. 실행 중인 실험에서 검토 전에 결과가 부족함을 발견하면 원본과 절차를 보존하고 재비교 필요 여부를 판단한다.

페이지 생성기는 한쪽의 이미지가 적어도 페이지를 만들 수 있다. 두 시안을 같은 상태로 대조하는 연구에서는 어느 쪽이든 짝이 없는 경우를 별도로 검출한다. 이 검사는 두 브라우저의 320×568 가상 창에서 각 시안의 원본 픽셀 크기, 확대·맞춤·닫기, 앞뒤 탐색, 한쪽만 보기, 가로 넘침과 메모 입력을 확인한다. 클립보드가 없는 상황을 만들어 직접 복사할 수 있게 표시되는지만 확인한다. 시험 의견을 전송하지 않고 새로 열 때 사라지는지 확인한다. 페이지 수와 크기가 일치해도 두 장면의 의미와 실험 조건, 노출된 단서는 검토자가 직접 대조해야 한다.

## 오프라인 단일 파일과 공개된 결과

`bash research/env.sh node --test tests/editions.test.mjs`는 Chromium과 WebKit에서 새 컨텍스트로 로컬 HTML을 직접 열어 재로드하고 입력을 재검사한다. `research/file-app.mjs`의 `fileApp`은 검토한 프로젝트 내부의 자체 완결 파일용이다. 브라우저 컨텍스트의 오프라인 설정과 요청 검사를 쓰며 외부 코드 실행을 막는 격리 도구는 아니다.

`research/cases/editions.mjs`에서 읽기 화면의 행은 식별자와 낱말·집·뜻풀이를 한 묶음으로 비교한다. 같은 낱말의 뜻만 바꾸거나 건수만 맞추는 오류도 검출한다. 본문에 나오지 않는 입력값이 화면에는 남아 있을 수 있어 별도로 확인한다. 해당 검사는 창작된 시험 자료에만 쓴다. 화면 밖·투명·다른 층 아래의 글자가 검출될 수도 있고, 가상 스크롤·캔버스에서 빠진 내용은 별도로 펼쳐 검토해야 한다. 로그인·권한 격리나 사람의 시지각을 증명하지 않는다.

**같은 표제어가 두 번 나올 때** 본문 전체에 단어가 있고 숨겨진 제목의 `innerText`도 그 단어인 경우가 있다. 0004 두 납품본과 사전 예제에서 첫 번째 ‘막콩’만 지워 보았다. Chromium·WebKit 모두 이전 검사로는 `display:none`과 `opacity:0`을 놓쳤다. 이제 `book`은 개별 행에서 식별자와 집 이름을 묶은 칸, 낱말, 풀이를 찾아 각 칸의 크기·가시성과 상위 요소의 투명도를 확인한다. 숨긴 집 이름이 다른 집 이름의 앞부분인 사례도 별도 합성 대조에 넣었다. `tests/housewords.test.mjs`에서 세 판 모두 제목을 가리는 세 경우를 검출했고 원상복구 뒤 통과했다. 자식 요소 일부나 다른 층에 가린 내용까지 보장하지 않는다.

### 파일을 다시 열 때 저장값이 사라질 경우

[사전 검산](../tests/editions.test.mjs)은 실제 파일의 localStorage와 같은 파일의 방문 기록 및 오프라인 가상 HTTPS 대조를 나누어 한 번씩 새로고침한다. 다른 저장소로 복구하지 않는다. 초안 노출은 원래 판을 정확히 읽은 뒤 입력값 노출로만 거부한다. 저장 생략도 원래 판에 그대로 남았는지 확인한다. 잘못된 화면을 읽은 실패로 반례가 통과하지 않는다.

화면·주소(`screen`), 저장 조회(`storage`), 실행 오류(`page`) 가운데 먼저 실패한 단계와 그때까지의 오류를 `first reload` 옆에 기록한다. 화면 대조에서 실패해도 그 뒤 같은 탭의 API 값을 한 번만 읽는다. `absent`는 빈 값(null), `original`·`revised`는 각 판의 직렬화와 일치, `different`는 기타 값, `unreadable`은 조회 실패다. 조회·진단을 다시 시도하지 않으며 원래 실패를 반환한다. 이 값만으로는 저장 직후와 문서가 열리던 순간의 값을 알 수 없다.

[첫 재로드 진단](../tests/check_editions.mjs)은 같은 합성 HTML을 반복해서 연다. 표시된 필드의 유무가 목적이면 위의 검산을 쓴다. 여기서는 이전 검사와 같이 한 번에 모든 행을 읽어 시점 변화를 줄인다. `baseline`은 첫 재로드 전에 저장값을 추가로 읽지 않는다. `tagged`는 저장 직후 한 번 더 읽고 재로드 시 첫 조회를 기록한다. `file`은 오프라인 실제 파일, `offline`은 오프라인 가상 HTTPS, `virtual`은 가상 HTTPS 기본 설정이다. 모두 외부 사이트에 요청하지 않는 전용 컨텍스트다.

```bash
bash research/env.sh node tests/check_editions.mjs chromium 128 baseline file none,leak,lost
bash research/env.sh node tests/check_editions.mjs chromium 96 tagged file,offline none
```

- 독립 조사에서 저장이 있어야 하는 `none`과 `leak`의 파일 첫 재로드는 각각 1/128건이 원래 풀이로 돌아갔다. 저장을 생략한 `lost`는 모두 원래 풀이였다. 별도 `tagged` 파일·가상 HTTPS 각 192회에서 새 풀이가 첫 조회에 빠진 경우는 4건·0건이었다.
- 2026-12-28 Chromium 161.0.8219.4에서 두 번째 명령을 실행했다. 파일 88번째는 저장 직후 새 풀이가 있었지만 첫 조회가 `null`이었다. 실패 후에만 연 새 탭에 새 풀이가 있었고 기존 탭은 여전히 `null`이었다. 파일 1/96건, 오프라인 가상 HTTPS 0/96건이 실패했다. 영구 삭제를 뜻하지 않는다. 한 건이라도 첫 실패가 있으면 끝까지 집계하고 종료 코드 1을 돌려준다. 다음 실행에서 재현되지 않아도 앞의 실패를 지우지 않는다.
- 2026-12-29 같은 버전의 파일 `none` 검사에서 화면에 이전 풀이가 보이는 실패를 다시 확인했다. 진단 추가 뒤 단독 시험에서도 `stage=screen`, `value=absent`, 실행 오류 없음으로 실패했다. **별도** `tagged` 96회 중 파일 1·23·25·64번째는 저장 직후 새 풀이가 있었지만 첫 조회와 같은 탭의 후속 조회가 비었다. 25·64번째만 다른 탭에 새 풀이가 있었다. 가상 오프라인 HTTPS는 96회 모두 일치했다. 추가 조회와 화면 판독 방식이 다르므로 두 검사에서 같은 일이 일어났다고 확정할 수 없다.

0004 사전 비교에서 발견한 간헐 현상을 앱과 분리한다. [파일 URL의 저장 동작](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage#description)은 환경에 따라 다를 수 있다.

```bash
bash research/env.sh node research/storage-probe.mjs 96 --local-only chromium
bash research/env.sh node research/storage-probe.mjs 16 --local-only webkit
bash research/env.sh node research/storage-probe.mjs 8
```

매번 빈 Playwright 컨텍스트에서 합성 문자열을 저장하고 즉시 대조한다. 120ms 뒤 390×844에서 320×568로 바꿔 다시 읽는다. 한 주소에서 다음 실험으로 정보를 옮기지 않는다. 첫 두 명령은 localStorage만 쓰고 화면에 읽은 문자열과 API 반환값을 각각 비교한다. 세 번째는 sessionStorage도 함께 쓰고 첫 읽기의 결과를 화면에서 대조한다. 두 실험은 문서와 접근 순서가 달라 별개로 해석한다.

- `missing.write`는 쓰기 직후 대조 실패, `arrival`은 쓰기 확인 뒤 재로드 직후 누락이다. `allMissing`은 그중 모든 저장소가 누락된 횟수다. 처음 누락된 경우에만 520ms 뒤 API로 다시 읽고(`later`) 한 번 더 재로드한 표시를 읽는다(`second`). `perKey`는 저장 방식별 분해다.
- 2026-12-27 Ubuntu의 Chromium 161.0.8219.4에서 첫 명령의 실제 파일은 96회 중 4회 읽지 못했고, 520ms 뒤에도 네 번, 다시 새로고침한 뒤에는 두 번 남았다. 가상 HTTPS에서는 96회 중 누락이 없었다. WebKit 27.2의 두 경로 각각 16회, 두 저장소를 함께 쓴 검사에서는 각 엔진·경로별 8회 중 누락이 없었다.
- 재현을 시도하는 진단 도구다. 실패 횟수가 달라질 수 있고 숫자를 앱 신뢰도나 보조 저장소의 효과로 환산할 수 없다. 첫 읽기 실패 뒤 초기 자료를 자동으로 덮어쓰는지 별도로 시험한다. 실제 브라우저의 일반 프로필이나 사용자의 기존 파일은 읽지 않는다.

## 그림 안에서 겹치는 색

[배경 위 글자](paint.md)는 글자를 감추거나 채워서 원래 자리의 대비를 확인한다. [두 판을 포갠 그림](pigments.md)은 각 판을 따로 끌 수 있을 때 교차점의 실제 네 색을 대조한다.

## Android View 로컬 실행

[Android 전용 안내서](android/README.md)에서 설치와 입력 명령, 화면·초점·크기 전환 검사, 적용 범위를 확인한다. Linux JVM에서 `bash research/env.sh android-setup`으로 준비한 뒤 `bash research/env.sh python3 -B -m unittest tests.android_test -v`를 실행한다. 실제 기기, Android 에뮬레이터와 APK 설치는 검증 대상에 포함되지 않는다.

## Kotlin Compose 데스크톱

[Compose 실행과 측정 한계](compose/README.md)에서 CPU 렌더링과 터치·키보드·글자·가변 창 검사를 재현한다. 같은 JVM에서 여러 창 크기를 오가고 두 번째 독립 JVM으로 픽셀과 접근성용 의미 정보의 일치까지 점검할 수 있다. 실제 한글 입력기나 Android 기기와 구분한다.

## Flutter 위젯과 Linux 창

[Flutter 3.50.4의 테스트 셸](flutter/README.md)에서 실제 위젯을 띄우고 논리 좌표의 터치·키·편집·크기 전환을 재생한다. `bash research/env.sh python3 -B -m research.flutter.setup`으로 설치한 뒤 `bash research/env.sh python3 -B -m unittest tests.flutter_test tests.crossing_test -v`로 검증한다. 스위치와 부분 선택, 접힌 입력란, 투명한 터치 가림, 화면 일부만 보이는 목록을 대조한다. [일반 GTK 3 창](flutter/desktop.md)으로 실행하고 전용 X 서버와 AT-SPI 버스로 보이는 결과와 접근성 정보를 대조한다. Android·iOS 실제 기기 실행은 별도다.

## 경기 점수판의 입력 검증

[실제 웹 앱의 마지막 공](ponghub/README.md)에서 터치와 키보드의 차이를, [독립 계산 두 가지](rally.md)로 마지막 점과 자리 교대를 확인했다. [Flutter](flutter/README.md#물체가-움직이는-중에-터치할-때)에서는 이동하는 도중에 누르고 떼는 순간을 구별했다.

## 체크와 취소가 다른 목록

[Tasks.org의 고정 버전과 별도 시험](checklist/README.md)에서 부모를 직접 해제하는 경로, 직전 일괄 완료의 실행 취소, 편집 중 임시 체크를 대조한다. 공개 Kotlin 소스와 직접 준비한 대역을 나눴다. [근거와 반례](evidence.md#15-지금-읽는-결과와-새로-해야-할-일)에는 iPhone의 완료 회차, Windows의 알림·초점 순서, 실제 사용자의 재탭 경험을 기록했다.
