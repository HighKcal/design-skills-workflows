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
