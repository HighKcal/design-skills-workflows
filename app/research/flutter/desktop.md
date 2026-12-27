# 한 파일로 여는 Flutter Linux 창

[위젯 테스트](README.md)는 `buildApp()`을 호출한다. [이 실행기](desktop.py)는 같은 파일의 `main()`을 실행해 GTK 3 창에 그린다. Linux x86_64의 로컬 디버그 미리 보기다. 설치형 모바일 앱이나 배포용 빌드는 별도다.

## 실행

저장소의 `app/`에서 한 번 준비한다. 기존 SDK가 있으면 첫 줄은 생략할 수 있다.

```bash
bash research/env.sh python3 -B -m research.flutter.setup
bash research/env.sh python3 -B -m research.flutter.desktop --setup
```

- Flutter 3.50.4, Dart 3.14.4를 고정했다. 추가 다운로드는 엔진의 [GTK 디버그 묶음](https://storage.googleapis.com/flutter_infra_release/flutter/9cd60c2018612c4602571f959abc20236181c996/linux-x64-debug/linux-x64-flutter-gtk.zip) 17,599,672바이트다. 별도 조사자가 같은 공식 경로에서 측정한 SHA-256과 직접 내려받은 파일을 대조했다. `.local/flutter-gtk/`에만 설치한다.
- Ubuntu Linux x86_64의 GCC 15, GTK 3.24, GLib, EGL, Mesa, AT-SPI를 썼다. [창 연결부](preview.c)는 개발 헤더가 없는 이 호스트에서 필요한 공개 함수만 선언하고 공유 라이브러리에 링크한다. 구조체 안을 직접 읽지 않는다. 다른 아키텍처·GTK 버전과 헤더를 설치한 환경의 분기는 미검증이다.
- 다음은 그래픽 세션에서 **직접 조작**할 때의 명령이다. 두 번째 명령은 창을 열지 않고 새 경로에 따로 실행할 파일을 만든다. `preview`와 나머지 디렉터리를 함께 둔다. 예제의 첫 `표시하기` 클릭은 의도적으로 무시된다.

```bash
bash research/env.sh python3 -B -m research.flutter.desktop tests/fixtures/flutter/main.dart --title 장소
bash research/env.sh python3 -B -m research.flutter.desktop tests/fixtures/flutter/main.dart --build .local/places-window
.local/places-window/preview 360 720 장소
```

`main.dart` 외의 로컬 소스, 추가 이미지·플러그인·에셋 색인에 의존하지 않는 신뢰한 단일 파일에 쓴다. 사용자 코드가 실행되며, 직접 여는 창은 호스트 세션을 이용한다. 개발용 생성물은 컴파일 경로와 코드, 원본 글꼴과 제3자 라이브러리를 포함한다. 고지를 함께 복사하되 공개하거나 재배포하지 않는다. 전역 SDK를 수정하지 않는다.

## 자동 입력을 분리한 창

```bash
bash research/env.sh python3 -B -m research.flutter.desktop tests/fixtures/flutter/main.dart --exercise .local/places-capture --atspi
bash research/env.sh python3 -B -m unittest tests.flutter_window_test tests.compose_window_test -v
```

`--exercise`는 비어 있는 새 경로에 캡처를 남긴다. `--size 360 720`, `--actions 파일.json`, `--press-ms 60`을 받을 수 있다. [공통 입력](../compose/README.md#직접-조작하는-linux-창)의 `click`, `move`, `mouseDrag`, `key`, `wait`, `resize`, `shot`을 쓴다. 입력 파일을 생략하면 `initial.png`가 나온다. 마우스를 옮기면 호버가 남는다. 렌더링과 키 입력은 실제 시간에 일어난다.

[전용 화면](../xdisplay.py)은 매 실행마다 프로세스·네트워크·IPC와 소켓 디렉터리를 분리한다. Xvfb, bubblewrap, xauth, xdotool, Pillow XCB와 [dbus-run-session](https://manpages.debian.org/trixie/dbus-daemon/dbus-run-session.1.en.html), Mesa, AT-SPI가 필요하다. Xvfb의 GLX를 켜고 CPU의 Mesa와 Impeller를 사용한다. 다른 세션의 서비스는 연결하지 않는다. 새 세션 버스에서 접근성 버스만 시작할 수 있게 했고, 소켓 경로가 긴 경우 발생한 경고를 전용 짧은 경로로 해결했다.

옵션 `--atspi`는 PyGObject와 Atspi 2.0으로 [이 창의 PID·제목](../window_worker.py)을 확인하고 PNG 직후에 [접근성 트리](https://gnome.pages.gitlab.gnome.org/at-spi2-core/libatspi/class.Accessible.html)를 읽어 같은 이름의 JSON에 보관한다. 배열 안 `parent`는 부모의 인덱스다. 창 제목은 실행마다 다르므로 비운다. 이름·텍스트·동작·상태가 그대로 남는다. 합성 자료만 쓴다. 캡처와 트리는 순서대로 읽으므로 동작 중인 순간의 원자적 기록으로 해석하지 않는다.

## 대조한 결과

[회귀 검사](../../tests/flutter_window_test.py)에서 Linux 실행 파일을 먼저 만들고 그 파일을 전용 창에서 열었다. 첫 입력 전후 360×720 화면과 AT-SPI 35개 요소가 같았다. 입력란에 X와 K를 눌렀고 두 소문자가 표시됐다. 선택과 기록을 확인한 뒤 680×500과 원래 크기를 오가며 결과를 검사했다.

| 확인 지점 | Linux 창에서 관찰한 것 | 해석의 한계 |
|---|---|---|
| 표시하기 | 처음부터 `Tap`이 있다. 두 번째 클릭에서 제목의 0이 1이 됐다. | 동작 이름으로 입력 전달을 단정할 수 없다. |
| 항목 2 / 3 | 둘 다 `Tap`과 `showing`이 있고, 일부 보이는 2에만 `visible`이 있다. | [화면 영역](https://gnome.pages.gitlab.gnome.org/at-spi2-core/libatspi/iface.Component.html) 조회는 창·화면·부모 기준 모두 이 호스트의 Flutter 내용에서 시간이 초과됐다. 좌표를 추정하지 않는다. |
| 항목 1 선택 | 버튼의 부모에 `selected`가 생겼다. ‘선택 1’도 읽혔다. | 버튼 노드 하나만 검사하면 선택을 놓친다. |
| 글과 기록 | 입력 중 `text=xk`와 초점, 저장 뒤 ‘표시한 곳 2’와 ‘기록 xk’가 남았다. 크기를 바꿔도 제목·입력·기록 부분이 같았다. | 실제 한글 입력기·스크린리더의 음성·터치·실기기 화면은 확인하지 않았다. |

이 환경의 GI에서는 [동작](https://gnome.pages.gitlab.gnome.org/at-spi2-core/libatspi/iface.Action.html)의 지역화 이름이 빈 문자열이었다. 일반 이름을 얻는 이전 API로 비교했다. GTK의 상태 명칭을 실제 사용자에게 읽은 문장으로 간주하지 않는다.

## 구성 근거

- [Linux 디버그 커널](https://github.com/flutter/flutter/blob/fd84ba6db81a704a5cc59ea539c3ecc244c930b3/packages/flutter_tools/lib/src/build_system/targets/common.dart#L228-L253)에는 플랫폼을 포함한다. 테스트 런처와 달리 `--no-link-platform`을 빼고 `data/flutter_assets/kernel_blob.bin`에 쓴다. [FlApplication](https://github.com/flutter/flutter/blob/fd84ba6db81a704a5cc59ea539c3ecc244c930b3/engine/src/flutter/shell/platform/linux/fl_application.cc#L79-L114)의 새 창에서 첫 프레임을 기다린다. [엔진 인수](https://github.com/flutter/flutter/blob/fd84ba6db81a704a5cc59ea539c3ecc244c930b3/engine/src/flutter/shell/platform/common/engine_switches.cc#L15-L43)로 VM 서비스와 공개를 끈다.
- [셰이더 빌드 대상](https://github.com/flutter/flutter/blob/fd84ba6db81a704a5cc59ea539c3ecc244c930b3/packages/flutter_tools/lib/src/build_system/tools/shader_compiler.dart#L164-L181)과 [프레임워크 파일](https://github.com/flutter/flutter/blob/fd84ba6db81a704a5cc59ea539c3ecc244c930b3/packages/flutter_tools/lib/src/asset.dart#L803-L848)을 확인했다. 물결과 늘어남 효과 세 파일을 Linux용으로 컴파일하고 결과 지문을 검사한다. Noto Sans KR과 MaterialIcons는 글꼴 목록에 등록한다.

## 이름이 바뀐 것과 공지가 도착한 것

[Flutter의 liveRegion](https://api.flutter.dev/flutter/semantics/SemanticsProperties/liveRegion.html)은 플랫폼이 변경을 알릴 수 있는 표시다. [Linux의 3.44.8 보고](https://github.com/flutter/flutter/issues/194045)에서 상태 텍스트가 바뀌어도 AT-SPI 공지가 없었다. [고정 엔진의 명시적 공지 경로](https://raw.githubusercontent.com/flutter/flutter/fd84ba6db81a704a5cc59ea539c3ecc244c930b3/engine/src/flutter/shell/platform/linux/fl_view_accessible.cc#L195)와 직접 대조했다.

```bash
bash research/env.sh python3 -B -m research.flutter.desktop tests/fixtures/flutter/notice/main.dart --exercise .local/bag --actions tests/fixtures/flutter/notice/actions.json --events
bash research/env.sh python3 -B -m unittest tests.notice_test -v
```

`--events`는 `--atspi`를 포함한다. 독립 세션에서 새 창의 제목과 PID를 확인하고 [해당 앱에만 등록](https://gnome.pages.gitlab.gnome.org/at-spi2-core/libatspi/method.EventListener.register_with_app.html)한다. `이름.events.json`에는 등록 이후 첫 조회까지, 이어서는 직전 조회에서 이번 조회를 마칠 때까지 처리한 [이벤트](https://gnome.pages.gitlab.gnome.org/at-spi2-core/libatspi/struct.Event.html)가 담긴다. `object:announcement`, `object:state-changed:focused`, `object:property-change:accessible-name` 세 종류만 받는다. `detail`, `extra`는 두 정수 필드다. `text`에는 문자열인 페이로드만 기록한다. 민감한 자료를 쓰지 않는다.

[가방 시험](../../tests/fixtures/flutter/notice/main.dart)에서 두 버튼은 같은 내용을 바꾼다. 두 번째만 수신기를 확인하기 위해 명시적으로 공지도 보낸다. Flutter 3.50.4, Ubuntu X11, ATK 2.60.4에서 다음 결과를 확인했다.

| 바꾼 방법 | 화면과 트리의 새 이름 | 전용 버스에서 받은 공지 |
|---|---|---|
| 화면 갱신 | 짐 한 개 → 빈 가방 | 없음 |
| 화면 갱신과 직접 공지 | 짐 한 개 → 빈 가방 | 해당 문장 한 번씩 |
| 다시 화면 갱신 | 짐 한 개 | 없음 |
| Tab | 짐 한 개 | 공지 없이 초점 진입 신호 |

- 두 쌍의 순서를 바꿔 창을 다시 열어도 같았다. 동일 상태의 PNG와 트리 JSON은 같은 실행 안에서 바이트까지 일치했다. 별도 위젯 테스트 두 번의 일곱 상태 모두 `liveRegion`이 참인 노드가 하나씩 있었고 텍스트와 이름이 맞았다. [회귀 검사](../../tests/notice_test.py)가 두 결과를 분리해 검사한다.
- Linux 창의 [supportsAnnounceOf](https://api.flutter.dev/flutter/widgets/MediaQuery/supportsAnnounceOf.html)는 참이었다. [엔진의 비트 검사](https://raw.githubusercontent.com/flutter/flutter/fd84ba6db81a704a5cc59ea539c3ecc244c930b3/engine/src/flutter/lib/ui/window.dart)는 공지가 금지된 플랫폼을 가려낸다. 이 값만으로 자동 전송이나 사용자에게 도달했는지 판단할 수 없다.
- 신호는 비동기다. 장면마다 충분히 기다려 조회했고 각 공지 앞뒤에 같은 경로의 대조군이 있다. 창에 늦게 도착한 이벤트나 수신기 자체가 실패한 상황에서 빈 배열만 보고 결론을 내리지 않는다. 실제 스크린리더의 발화·순서·방해 정도는 확인하지 않았다.
- [명시적 공지 API](https://api.flutter.dev/flutter/semantics/SemanticsService/sendAnnouncement.html)는 다른 방법으로 알리지 못한 내용에 한정한다. Android에서는 이미 읽던 내용을 끊을 수 있어 이 시험의 직접 호출을 옮기지 않는다. [기본 플랫폼](https://api.flutter.dev/flutter/foundation/defaultTargetPlatform.html)이 테스트 셸과 실행 앱에서 다를 수 있다.
