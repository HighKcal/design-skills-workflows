# Kotlin Compose 데스크톱 화면을 직접 조작하기

Linux x86_64의 별도 JVM에서 Kotlin 파일의 `@Composable fun App()`을 실행한다. 창 크기와 글자 크기를 바꾸면서 같은 편집 상태를 따라간다. 입력과 렌더링은 Compose 데스크톱과 CPU Skia에서 일어난다. 오프스크린 실행과 별도의 Linux 창 대조를 구분한다. Android 앱, 실제 자판, 접근성 서비스는 확인하지 않는다.

## 실행

`app/`에서 Python 3.12 이상, 테스트용 Pillow와 시스템 글꼴 Noto Sans CJK KR을 사용한다. 인터넷이 필요한 설치는 한 번이다. 자체 작성한 실행용 자료만 사용한다. 앱이 임의로 접근하는 파일, 네트워크를 차단하는 도구는 아니다.

```bash
bash research/env.sh python3 -B -m research.compose.setup
bash research/env.sh python3 -B -m unittest tests.compose_test -v
bash research/env.sh python3 -B -m research.compose.run tests/fixtures/compose/App.kt \
  .local/album-demo --size 360 480 --actions tests/fixtures/compose/actions.json --repeat
```

패키지 선언 없이 `App.kt`로 작성한다. Foundation, Layout, Animation, Runtime, UI를 쓸 수 있다. Material, 리소스 플러그인은 포함하지 않는다. 기본 캡처는 360×720, `initial.png`와 같은 이름의 JSON이다. `--actions` 사용 시 [배열 예시](../../tests/fixtures/compose/actions.json)처럼 캡처를 지정한다. 출력은 실험별로 새 `.local/` 하위 경로를 선택한다. 같은 이름은 대체되며 이전의 다른 파일은 남는다. `--repeat`는 한 번 빌드해 별도 작업공간의 JVM 두 개에서 PNG와 JSON의 바이트 일치까지 확인한다. 시각, 애니메이션, 지연된 작업, 노드 생성 순서에 따라 결과가 달라질 수 있다.

| 한 단계의 예 | 실제로 보내는 입력 |
| --- | --- |
| `{"tap":[180,44]}`, `{"click":[180,44]}` | 터치와 기본 마우스 버튼 누름·해제. 마우스는 해당 위치로 먼저 이동 |
| `{"drag":[280,345,280,242]}`, `{"mouseDrag":[20,60,260,60]}` | 각각 터치 드래그와 마우스 기본 버튼 드래그. 12구간으로 이동하고 마지막 위치에서 놓음 |
| `{"mouseDragBeforeFrame":[25,104,112,104]}` | 마우스를 누른 뒤 다음 화면을 그리기 전에 첫 이동을 전달한다. 뒤의 11회 이동과 해제는 일반 드래그와 같다. |
| `{"move":[22,30]}` | 누르지 않고 마우스만 이동 |
| `{"scroll":[280,270,0,-12]}` | 마우스 위치 x, y와 가로·세로 휠 델타. 픽셀 이동량은 앱에 따라 달라짐 |
| `{"key":"SHIFT+TAB"}`, `{"key":"CTRL+A"}` | 키 누름·해제. A~Z와 0~9 단축키, Enter, Space, 방향키, Backspace, Delete, Home, End, PageUp, PageDown, Escape도 대문자로 사용 |
| `{"text":"겨울"}` | 초점이 있는 곳에 인쇄 가능한 기본 다국어 평면 문자를 완성형으로 순차 입력. 줄바꿈은 Enter로 별도 전송 |
| `{"resize":[600,400]}`, `{"fontScale":1.5}` | 같은 컴포지션의 레이아웃 크기·창 정보, 글자 배율 갱신. 기본 밀도는 1 |
| `{"wait":600}`, `{"shot":"wide"}` | 렌더 시각을 16ms 단위로 진행하거나 한 프레임과 그 시점의 트리를 보관. OS 시계나 코루틴 지연은 별도 |

## 어디까지 확인할 수 있나

`layers`에는 창 안 각 계층의 `merged`와 `unmerged`가 있다. 버튼 안의 문구처럼 묶음으로 읽는 값과 개별 노드를 구분한다. `bounds`는 창 안에서 잘린 뒤의 왼쪽·위·오른쪽·아래 좌표다. 아래 계층의 노드가 다른 계층에 가려져도 남을 수 있다. 선택 영역·초점·역할·문구·설명·줄 정보는 제공될 때만 기록한다. 입력이 소비됐다는 로그와 화면 속 변화, 최종 값은 각각 검토한다. 사용자 지정 드로잉, 접근성 읽기 순서와 실제 초점 표시는 직접 확인한다.

같은 13단계를 두 JVM에서 실행했다. 빈 곳을 누르면 그림이 같았다. 버튼을 터치하고 Tab으로 입력칸에 갔다가 Shift+Tab으로 돌아와 Enter, 이어 마우스 클릭을 하면 0·1·2·3장으로 바뀌었다. 한글 입력, 한 글자 삭제, 전체 교체 후 `겨울`과 커서가 창 크기·배율 변경 뒤에도 남았다. 손가락으로 위로 민 다음 휠로 목록의 첫 줄이 다시 보였다.

**문구 잘림을 표시 한 개로 판정할 수 없다.** 이 버전의 360폭에서 다음 두 오류를 [회귀 검사](../../tests/compose_test.py)에 고정했다.

- `폭 360`은 끝까지 그려졌지만 `widthOverflow`는 참이었다. 문단 너비 328과 배치 너비 48이 달랐다.
- 긴 앨범 이름의 끝 숫자는 바뀌어도 폭 96의 표시 영역이 픽셀까지 같았다. 실제 화면에는 `말줄임 확…`으로 보였다. `reportsEllipsis`는 거짓이고 `exceededLines`는 참이었다. `end`는 5로 전체 길이보다 짧았다. 원문, 실제 끝 위치, 부호와 두 화면의 변화를 함께 본다.

## 같은 곳을 끌 때 마우스와 터치가 달랐다

- [검사용 앱](../../tests/fixtures/compose-pointer/App.kt)은 입력 종류와 기본 버튼이 지금 눌렸는지, 방금 어떤 버튼이 바뀌었는지를 따로 읽는다. 원래 마우스 클릭은 누르는 동안 기본 버튼이 눌린 것으로 보이지만 변경된 버튼은 비어 있었다. [입력 처리 소스 78–91행](https://github.com/JetBrains/compose-multiplatform-core/blob/v1.8.2/compose/ui/ui/src/skikoMain/kotlin/androidx/compose/ui/scene/ComposeSceneInputHandler.skiko.kt#L78-L91)은 상태와 이벤트의 변경 버튼을 따로 전달한다. [175–180행](https://github.com/JetBrains/compose-multiplatform-core/blob/v1.8.2/compose/ui/ui/src/skikoMain/kotlin/androidx/compose/ui/scene/ComposeSceneInputHandler.skiko.kt#L175-L180)에서 상태 갱신에 쓰는 생략값은 기본 버튼이다.
- 마우스의 누름·놓기에서만 `PointerButton.Primary`를 전달했다. 이동 12회 동안 누름이 유지되며 변경 버튼은 비어 있다. 놓은 뒤 단순 이동에서는 누르지 않은 상태다. 기존 `drag`는 터치로 유지한다. 키는 키 조합만 전달한다. 글자를 입력할 때는 `text`를 사용한다.
- 360×480의 앨범 이름에 `abcdefghijklm`을 넣고 (25,104)에서 (112,104)까지 끌었다. 터치는 [11,11]로 이동해 Z를 입력하면 `abcdefghijkZlm`이 됐다. 마우스는 [0,11]을 선택해 `Zlm`이 됐다. [회귀 검사](../../tests/compose_test.py)는 터치·마우스·첫 이동 전 그리지 않는 마우스 순서와 역순으로 먼저 내용을 복원한 뒤 매번 전후를 확인한다. 터치로 확인한 결과를 마우스 사용의 근거로 쓰지 않는다. 운영체제가 전달하는 끌어 놓기, 접근성, 실제 키 배열은 미검증이다.

## 환경의 근거와 한계

- Corretto 21.0.13.1.2는 [Android 호스트 설치기](../android/setup.py)에서 JDK 부분만 재사용한다. [의존성 목록](artifacts.txt)은 Maven Central과 Google Maven의 32개 JAR을 고정한다. [Kotlin과 컴파일러 플러그인 버전](https://kotlinlang.org/docs/compose-compiler-migration-guide.html)을 2.1.21로 맞췄다. Compose Multiplatform 1.8.2와 Skiko 0.9.4.2, JVM 17 타깃으로 검증했다.
- 독립 탐색에서는 [ImageComposeScene](https://github.com/JetBrains/compose-multiplatform-core/blob/v1.8.2/compose/ui/ui/src/skikoMain/kotlin/androidx/compose/ui/ImageComposeScene.skiko.kt#L127-L172)으로 터치·글자 입력을 재현했다. 이 클래스는 처음의 표면 크기로 창 정보를 만든다. 재사용 도구는 같은 [CanvasLayersComposeScene](https://github.com/JetBrains/compose-multiplatform-core/blob/v1.8.2/compose/ui/ui/src/skikoMain/kotlin/androidx/compose/ui/scene/CanvasLayersComposeScene.skiko.kt#L83-L100)에서 창 크기와 래스터 표면도 함께 바꾼다.
- [PlatformContext의 관찰자](https://github.com/JetBrains/compose-multiplatform-core/blob/v1.8.2/compose/ui/ui/src/skikoMain/kotlin/androidx/compose/ui/platform/PlatformContext.skiko.kt#L145-L176)와 [KeyEvent 생성자](https://github.com/JetBrains/compose-multiplatform-core/blob/v1.8.2/compose/ui/ui/src/skikoMain/kotlin/androidx/compose/ui/input/key/KeyEvent.skiko.kt#L68-L89)는 버전에 종속된다. [배포 소스](https://repo.maven.apache.org/maven2/org/jetbrains/compose/ui/ui-desktop/1.8.2/ui-desktop-1.8.2-sources.jar)를 대조했다. 버전 교체 시 입력과 측정 오류 두 경우를 다시 확인한다.

## 직접 조작하는 Linux 창

일반 그래픽 세션에서 아래 명령은 [Compose Window](https://www.jetbrains.com/help/kotlin-multiplatform-dev/compose-desktop-top-level-windows-management.html) 한 개를 연다. 사용자가 창을 닫으면 실행도 끝난다. 사용자 화면에는 자동 입력을 보내지 않는다. 검토한 자신의 코드만 연다.

```bash
bash research/env.sh python3 -B -m research.compose.window tests/fixtures/compose/App.kt --size 360 480 --title 앨범
```

### 테스트 전용 창

[창 실행기](window.py)의 `--exercise`는 [공통 실행기](../xdisplay.py)를 통해 별도의 [Xvfb](https://manpages.debian.org/trixie/xvfb/xvfb-run.1.en.html)를 [bubblewrap](https://manpages.debian.org/trixie/bubblewrap/bwrap.1.en.html) 안에서 시작한다. 이 환경의 `/usr/bin`에 bwrap, Xvfb, xvfb-run, xauth, xdotool이 있고 Python Pillow가 XCB를 지원한다. 네트워크·프로세스·IPC와 X 소켓·인증 파일을 분리한다. 테스트용 창 서버는 GLX를 끄고, Compose는 CPU 소프트웨어 렌더러를 쓴다. [입력 담당 코드](../window_worker.py)는 전용 실행 경로와 새 창의 PID·제목·경계를 확인하고 [xdotool](https://manpages.debian.org/trixie/xdotool/xdotool.1.en.html)로 해당 세션에서만 입력한다. 준비에 실패하면 검사를 중단한다. 기존 사용자 디스플레이로 전환하지 않는다.

```bash
bash research/env.sh python3 -B -m research.compose.window tests/fixtures/compose/App.kt \
  --size 360 480 --exercise .local/album-window
bash research/env.sh python3 -B -m unittest tests.compose_test tests.compose_window_test -v
```

새 출력 디렉터리가 필요하다. `--actions`가 없으면 첫 PNG 한 장만 남긴다. 창에서 지원하는 입력은 `click`, `move`, `mouseDrag`, `key`, `wait`, `resize`, `shot`이다. 키는 가상 자판으로 보내므로 이 조건의 A는 소문자 a를 입력한다. 오프스크린의 `key`는 단축키 이벤트로, 실제 글자는 `text`로 따로 보낸다. `--press-ms`는 마우스를 누르고 첫 이동을 보내기까지 추가로 기다리는 시간이다. 0~2000ms, 기본 60ms다. 창 관리자가 없는 단일 창의 경계를 캡처하며, 이 실행에서는 의미 트리를 만들지 않는다.

### 마우스를 누른 뒤 첫 이동

[검사](../../tests/compose_window_test.py)는 360×480에서 클릭과 Tab·Shift+Tab·Enter로 수를 늘린 뒤 600×400으로 바꾼다. 오프스크린과 가상 창의 네 장은 픽셀이 일치했다. 360×480으로 돌아와 합성 문자열 `abcdefghijklm`의 끝에서 마우스를 (25,104)에서 (112,104)까지 끌었다.

| 첫 이동 | 선택 범위 | z 한 글자로 교체한 결과 |
|---|---|---|
| 누른 뒤 한 프레임을 그림 | 0부터 11 | `zlm` |
| 누른 뒤 그리기 전에 이동 | 13부터 11, 역방향 | `abcdefghijkz` |

- 오프스크린에서는 두 조건의 순서를 바꿔 [같은 컴포지션](../../tests/compose_test.py)에서 확인했다. 터치 드래그는 두 경우와 또 달리 커서만 11에 놓였다. 가상 시간은 이벤트마다 16ms씩 증가한다. 프레임을 건너뛰는 조건도 실제 소요 시간을 지정하는 기능은 아니다.
- 가상 창에서 한 관찰의 첫 이동 간격은 각각 약 64ms와 2ms였다. 추가 대기 60ms일 때 첫 결과, 0ms일 때 두 번째 결과를 재현했다. 대기가 없어도 프레임이 먼저 그려질 수 있으므로 0ms는 두 선택 중 무엇과 일치했는지 기록한다. 선택 강조와 다음 글자를 넣고 초점을 옮긴 결과를 함께 비교한다. 초점이 있을 때는 이 글꼴에서 확인한 깜박이는 커서 한 열만 차이를 허용한다.
- 이 환경의 JVM, 글꼴, 정해진 좌표에서 관찰했다. 창 관리자, 한글 입력기, GPU, 실제 사용자가 드래그하는 시간은 따로 확인해야 한다.
