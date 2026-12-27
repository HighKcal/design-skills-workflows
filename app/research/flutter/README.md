# Flutter 위젯을 터치하고 같은 장면 다시 그리기

Linux x86_64의 Flutter 테스트 셸에서 실제 위젯을 컴파일하고 [WidgetTester](https://api.flutter.dev/flutter/flutter_test/WidgetTester-class.html)로 조작한다. 한 실행 안에서 창 크기·글꼴·입력 상태를 바꾼다. 한국어 화면, 터치가 닿은 위치와 결과, 애니메이션 중간 장면, 키보드 초점과 접근성용 의미 정보를 나눠 본다.

기존 앱의 `main()`을 일반 창에서 직접 조작하려면 [Flutter Linux 창](desktop.md)을 사용한다. 같은 실행 파일을 독립 가상 화면에서 열어 마우스·키·창 크기와 AT-SPI 정보도 검사할 수 있다.

## 시작하기

모든 명령은 저장소의 `app/`에서 실행한다. 이 환경은 Ubuntu x86_64, Python 3.14.4, Pillow, curl이다. 첫 준비 때 359,638,935바이트를 내려받는다. 실행용 파일과 임시 결과까지 1 GB 이상 여유 공간을 권한다.

```bash
bash research/env.sh python3 -B -m research.flutter.setup
bash research/env.sh python3 -B -m unittest tests.flutter_test tests.crossing_test tests.batch_test -v
bash research/env.sh python3 -B -m research.flutter.run tests/fixtures/flutter/main.dart .local/places --dpr 1.5 --actions tests/fixtures/flutter/actions.json --repeat
```

[예제](../../tests/fixtures/flutter/main.dart)는 **처음 터치를 의도적으로 막는다**. [입력 파일](../../tests/fixtures/flutter/actions.json)의 첫 장은 `.local/places/start.png`다. 캡처마다 같은 이름의 JSON을 읽고 실제 입력 순서는 `trace.json`과 대조한다. `--repeat`는 한 번 컴파일한 앱을 두 테스트 셸에서 따로 실행해 모든 PNG와 JSON 바이트를 비교한다. 컴파일·실행·대조 실패 시 이번 결과를 복사하지 않는다. 서로 다른 실험에는 출력 경로를 나눈다. 기존 폴더의 다른 이름으로 남은 파일은 삭제하지 않는다.

## 앱을 바꾸기

- 파일 하나를 `main.dart`로 준비하고 최상위 `Widget buildApp()`으로 루트 위젯을 반환한다. 보통 `void main() => runApp(buildApp());`도 제공하면 Flutter 프로젝트로 옮기기 쉽다. 검사기는 `buildApp`을 직접 호출한다. 한 뷰와 앱 내부 상태를 다룬다. 플러그인, 별도 에셋과 OS 서비스에 의존하지 않는 코드를 쓴다.
- Flutter 3.50.4에서 [material_ui 1.5.0](https://pub.dev/packages/material_ui/versions/1.5.0)을 사용할 수 있다. `package:material_ui/material_ui.dart`를 가져오고 한국어를 주로 쓰면 `ThemeData(fontFamily: 'NotoSansKR')`를 설정한다. 예제에 로캘과 Material 번역 설정이 있다. [FontLoader](https://api.flutter.dev/flutter/services/FontLoader-class.html)로 Noto Sans KR 가변 글꼴과 MaterialIcons를 불러온다. 다른 폰트, 이모지, 한자 지원은 실제 표시를 확인한다.
- 호스트에서 로컬 소스 코드를 실행한다. 신뢰할 수 있는 파일과 합성 자료만 넣는다. 입력·노드·픽셀에 텍스트가 그대로 남을 수 있다. 출력이 저장된 `.local/`은 Git에 포함하지 않는다.

## 입력

`--size 폭 높이` 기본값은 360×720 논리 픽셀이다. `--dpr`은 1부터 4 사이, 기본 1이다. [실제 이미지 크기](https://api.flutter.dev/flutter/rendering/RenderRepaintBoundary/toImage.html)는 각 축에 이 값을 곱한 정수다. JSON 배열의 원소 하나에 동작 하나를 넣는다. 파일을 생략하면 첫 화면 `initial` 한 장을 기록한다.

| 동작 | 값과 관찰 범위 |
|---|---|
| `tap`, `longPress` | `[x,y]` 논리 좌표. 의미 노드의 콜백을 직접 부르지 않는다. |
| `down`, `move`, `up`, `cancel` | 앞 둘은 좌표, 뒤 둘은 `true`. 한 손가락의 누름·이동·취소·뗌을 나눠 본다. |
| `drag` | `[시작x,시작y,끝x,끝y,밀리초]`. 20~10000ms. 이동한 픽셀 수는 다시 읽는다. |
| `key` | `TAB`, `ENTER`, `SPACE`, `ESCAPE`, `LEFT`, `RIGHT`, `UP`, `DOWN`, `HOME`, `END`, `PAGEUP`, `PAGEDOWN`, `BACKSPACE`, `DELETE`, `A`. `SHIFT+TAB`처럼 조합 가능. |
| `edit` | 초점을 준 뒤 `{"text":"밤 공원","selection":[4,2]}`처럼 [편집값 전체](https://api.flutter.dev/flutter/flutter_test/TestTextInput/updateEditingValue.html)를 보낸다. 선택과 `composing`은 UTF-16 범위다. 생략하면 끝 커서와 조합 없음이다. 반대로 선택할 수 있다. 잘못된 길이와 한 쌍의 서로게이트를 가르는 범위를 거절한다. |
| `imeAction` | `done`, `go`, `search`, `send`, `next`, `previous`, `newline`. 활성 입력 연결이 있어야 한다. |
| `resize`, `fontScale` | `[폭,높이]`, 글자 배율 0.5~3. |
| `safe`, `keyboard` | `[왼쪽,위,오른쪽,아래]`와 [가려지는 아래 높이](https://api.flutter.dev/flutter/flutter_test/TestFlutterView/viewInsets.html). 입력기를 그리지 않는다. |
| `brightness`, `reducedMotion` | `light` 또는 `dark`, 동작 줄이기와 애니메이션 비활성 요청은 불리언 하나로 함께 보낸다. 앱이 반영했는지 직접 확인한다. |
| `pump`, `settle` | 전자는 지정 시간 뒤 한 프레임, 후자는 16ms씩 진행하며 [추가 프레임 요청이 멈추는지](https://api.flutter.dev/flutter/flutter_test/WidgetTester/pumpAndSettle.html) 본다. 1~10000ms. 무한 애니메이션에서는 시점을 정한다. 다른 입력은 끝에 한 번 그린다. |
| `shot` | 중복 없는 영문·숫자·밑줄·붙임표 1~64자. `trace` 제외. 캡처는 가상 시간을 전진시키지 않는다. |

## 같은 화면에서 다른 동작을 찾은 방법

[재현 검사](../../tests/flutter_test.py)의 17개 장면을 DPR 1.5로 두 번 실행했다. 360×720과 800×600의 이미지는 각각 540×1080과 1200×900이다.

1. 첫 버튼 위의 투명한 Listener는 첫 입력을 받아 사라진다. 처음과 누른 뒤의 PNG, 의미 노드 31개가 모두 같다. 두 장 모두 버튼에 `tap`과 `enabled=true`가 있다. 같은 좌표를 다시 누르면 숫자가 0에서 1로 바뀐다. 중간의 누름 취소만으로는 증가하지 않는다.
2. 세 번째 행은 높이 50 중 25만 보인다. 전체 중앙 y=347에서 실패하고 보이는 부분의 중앙 y=334.5에서 선택된다. 다음 행의 [hidden](https://api.flutter.dev/flutter/dart-ui/SemanticsFlags/isHidden.html)은 참이어도 모의 탐색 순번과 `tap`이 있다. 300을 끌었을 때 스크롤은 280이었다. 새 좌표에서 항목 7을 선택했다.
3. ‘밤 공워’의 조합 [3,4], ‘밤 공원’의 역선택 [4,2], ‘밤 산책’의 화살표 이동 [3,3]과 [4,4]를 확인했다. 함께 저장한 문구와 선택을 창 전환·안전 영역·글자 1.4배·밝기와 모션 변경 뒤에도 확인했다. 원래 조건 복귀 후 PNG가 일치했다.
4. `semantics`의 `logicalRect`은 [변환 행렬](https://api.flutter.dev/flutter/semantics/SemanticsNode/transform.html)을 반영한 [왼쪽, 위, 폭, 높이]다. [simulatedRank](https://api.flutter.dev/flutter/flutter_test/SemanticsController/simulatedAccessibilityTraversal.html)는 모의 탐색 순번이다. 병합된 자식과 부모를 따로 세지 않는다. `boxes`는 렌더 트리로 잘린 부분까지 들어간다. `editors`는 편집기의 내용과 범위다. 회전한 도형, 가려진 버튼, 실제 TalkBack·VoiceOver 순서는 별도로 확인한다.

## 접힌 화면과 선택 상태를 구별하기

[두 번째 시험 앱](../../tests/fixtures/flutter/state/main.dart)은 알림 스위치, 세 상태 체크박스와 본문 입력을 접고 펴는 버튼만 둔다. [8개 장면](../../tests/fixtures/flutter/state/actions.json)을 두 번 비교한다.

- 첫 구현에서는 스위치를 켜거나 체크박스가 해제·선택·부분 선택이 되어도 PNG만 바뀌고 두 트리가 모두 일치했다. [스위치 상태](https://api.flutter.dev/flutter/dart-ui/SemanticsFlags/isToggled.html)를 `toggled`에 보존하고, [체크박스 상태](https://api.flutter.dev/flutter/dart-ui/CheckedState.html)를 `checked`의 `none`, `isFalse`, `isTrue`, `mixed`로 나눈다. 체크박스 자체가 없는 상태와 체크를 해제한 경우도 구별한다.
- 초점이 있는 입력란에 ‘달’을 넣고 접은 뒤 ‘별’로 교체했다. 두 상태 모두 선택 [1,1]이고 화면이 같다. 이전 검사에서는 `hasClient=true`인데 입력란이 0개라 두 JSON까지 같았다. [Offstage](https://api.flutter.dev/flutter/widgets/Offstage-class.html)에서도 글자를 받을 수 있다. [기본 찾기](https://api.flutter.dev/flutter/flutter_test/CommonFinders/byType.html)가 건너뛰는 위젯까지 찾도록 고쳤다. `editors[].onstage`는 기본 찾기에 포함됐는지 표시한다. 거짓이면 좌표를 제공하지 않는다. 참이어도 화면에 칠해졌거나 터치가 닿는다는 의미는 없다.

## 준비와 실패 판별

[설치기](setup.py)는 [Flutter 3.50.4의 엔진](https://raw.githubusercontent.com/flutter/flutter/3.50.4/bin/internal/engine.version), Dart 3.14.4, [프레임워크의 패키지 잠금](https://github.com/flutter/flutter/blob/3.50.4/pubspec.lock), [Material 글꼴 묶음](https://raw.githubusercontent.com/flutter/flutter/3.50.4/bin/internal/material_fonts.version)과 [한국어 글꼴](https://github.com/google/fonts/tree/b38c5c93af322c45f633e17ac440ec1e6c94d489/ofl/notosanskr)을 쓴다. pub.dev의 25개 자료는 프레임워크의 해시와 대조한다. [나머지 자료와 추출 결과](artifacts.json)의 해시는 직접 받은 파일에서 측정했다. 별도 Git 저장소나 전역 Flutter CLI를 만들지 않는다.

[테스터용 컴파일 조건](https://github.com/flutter/flutter/blob/3.50.4/packages/flutter_tools/lib/src/build_system/tools/shader_compiler.dart)에 맞춰 기본 Material 터치 효과도 함께 준비한다. 독립 대조에서 파일 누락과 원본 GLSL 복사 모두 버튼 콜백은 실행되고 종료 코드도 0이었지만 시험은 실패했다. 정상 컴파일한 경우 효과를 끈 안과 120ms에 6,542, 200ms에 7,368픽셀이 달랐고 700ms에 같아졌다. 300×160의 별도 버튼 사례다. [실행기](run.py)는 종료 코드, 성공·실패 기록, 입력 순서, 노드와 화면의 존재, 크기와 설정을 함께 확인한다.

이 검증은 Linux Flutter 테스트 셸의 소프트웨어 렌더링과 합성 입력에 한한다. 실제 IME·기기·멀티터치·네이티브 뷰·GPU 성능이나 운영체제의 접근성 서비스를 확인하지 않았다.

## 물체가 움직이는 중에 터치할 때

[시험 위젯](../../tests/fixtures/flutter/crossing/main.dart)은 가로 100dp인 A와 B를 800ms 동안 반대 방향으로 200dp씩 옮긴다. 두 위젯을 유지하고 B를 나중에 그린다. 내부에 누름·뗌·취소와 수락한 탭을 쌓고 별도 버튼으로 기록을 보여 준다. [입력](../../tests/fixtures/flutter/crossing/actions.json)과 [검사](../../tests/crossing_test.py)를 함께 실행한다.

```bash
bash research/env.sh python3 -B -m unittest tests.crossing_test -v
```

360×760dp, DPR 1에서 172개 동작, 63장과 19개 입력 기록을 두 테스트 셸에서 확인했다. 손가락은 같은 위치에 둔다. 기준 좌표는 (140, 270)이다.

| 진행 시점과 동작 | 손가락 아래 그려진 물체 | 수락된 탭 |
|---|---|---|
| 300ms에 탭 | A | A |
| 500ms에 탭 | B | B |
| 300ms에 누르고 500ms에 뗌 | A에서 B로 | A |
| 300ms에 누르고 500ms에 취소 | A에서 B로 | 없음 |

마지막 세 경우에서 **500ms의 PNG와 JSON은 모두 같았다**. 352ms에 누르고 368ms에 떼는 16ms 차이로도 갈렸다. x=110에서 300ms에 누른 채 400ms에 빈 배경을 지나고 500ms에 떼면 A가 수락했다. 같은 위치에 400ms에 새로 누르면 아무 일도 없었다. x=180에서 400ms에 새로 누르면 A와 B의 의미 노드가 같은 사각형에 `tap`, `hidden=false`를 가져도 B가 수락했다.

[Flutter의 포인터 전달](https://api.flutter.dev/flutter/gestures/GestureBinding/handlePointerEvent.html)은 누름에서 새로 대상을 찾고, 이동과 뗌에는 앞서 찾은 결과를 사용한다. 이후 [제스처 간 경쟁](https://docs.flutter.dev/ui/interactivity/gestures#gesture-disambiguation)에 따라 최종 동작이 달라질 수 있다. 새 터치와 이미 시작한 터치를 나누고 실제 실행된 변화를 확인한다. 위젯의 교체, 손가락을 움직이는 드래그, 실기 지연은 이 대조에서 다루지 않았다.

## 같은 파일로 서로 영향을 주지 않는 여러 조작을 시험하기

[batch](batch.py)는 `main.dart`를 한 번 컴파일한 뒤 조작 목록마다 새 테스트 셸을 연다. 런타임·준비된 앱은 같아도 홈·임시 디렉터리와 프로세스는 별도다. 기본값으로 각 목록을 한 번 더 재생하고 프레임과 입력 기록을 모두 대조한다. 각 장면의 위젯 트리와 PNG가 완성돼야 결과 디렉터리를 만든다. 이 방법으로 [점수판](../../runs/0008/result.md)에서 여러 경기를 새로 시작했다.

```bash
bash research/env.sh python3 -B - <<'PY'
from research.flutter.batch import batch
press = {"tap": [90, 175]}
batch("tests/fixtures/flutter/main.dart", ".local/independent", 360, 720, {
    "twice": [press, press, {"shot": "end"}],
    "once": [press, {"shot": "end"}],
    "start": [{"shot": "end"}],
})
PY
```

[회귀 검사](../../tests/batch_test.py)는 두 번 눌러 1, 다음 프로세스에서 한 번 눌러 0, 새로 시작해 0을 확인한다. 마지막 두 경우 화면은 같고 입력 기록은 다르다. 두 번째 목록에서 연결되지 않은 입력기로 편집을 시도하면 첫 목록까지 결과를 내보내지 않는다. 같은 세션을 이어 가야 하는 화면 크기 변경은 한 목록에 함께 넣는다.
