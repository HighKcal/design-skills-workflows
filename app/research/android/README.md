# Android 15 View를 Linux JVM에서 확인하기

이 도구는 `android.app.Activity` 하나에 표준 Android View로 만든 앱을 대상에 맞는 프레임워크에서 실행한다. 기본은 Java 한 파일이며 자체 리소스는 [직접 빌드한 시험 패키지](package.md)를 통해 제공할 수 있다. 문구, 보이는 결과, 합성 입력과 Activity 재생성의 차이를 확인하는 데 쓴다. 실제 APK를 일회용 Android 17 가상 기기에 설치해 [창 안의 색, 터치와 표시줄](guest.md)을 대조하는 절차는 별도다. 두 환경을 실제 단말과 구분한다.

## 재현

저장소의 `app/`에서 실행한다. Linux x86_64, /usr/bin/python3 3.14.4와 Pillow가 설치된 환경에서 확인했다. 내려받기와 압축 해제에는 Python 3.12 이상을 권한다. 처음에는 연결과 1 GB 안팎의 여유 공간이 필요하다. 실행 중 임시 공간을 더 쓴다.

```bash
bash research/env.sh android-setup
bash research/env.sh python3 -B -m unittest tests.android_test -v
bash research/env.sh android tests/fixtures/android/MainActivity.java .local/android-demo --actions tests/fixtures/android/actions.json
```

설치가 끝나면 테스트용 런타임에서 원격 의존성을 조회하지 않는다. 앱은 검토한 로컬 소스만 실행한다. 호스트에서 일반 코드 실행 권한을 가지므로 신뢰할 수 없는 소스나 실제 사용자 데이터를 입력하지 않는다.

- Java 17 소스로 작성한 `package studio.app`의 `public class MainActivity extends Activity`를 `MainActivity.java`에 둔다. [시험용 매니페스트](TestManifest.xml)에서는 minSdk 24, targetSdk 35, 시스템의 밝은 NoActionBar 테마를 선언한다. 텍스트만 주면 실제 테마와 minSdk가 기본값이 된다. [같은 XML의 컴파일 대조와 입력 방법](package.md#같은-테마-선언에서-제목이-56픽셀-움직인-이유)을 참고한다. 루트는 한 개의 창 안에 둔다.
- `bash research/env.sh android 파일명 .local/전용폴더 --size 760 640`에서 처음 폭과 높이를 바꿀 수 있다. 기본은 360×720, 한글 로캘, mdpi다. 명령에 같은 출력 이름을 재사용하면 해당 파일이 갱신된다. 이전 경로와 혼동하지 않도록 전용 폴더를 나눈다.
- 조작 파일은 [예시](../../tests/fixtures/android/actions.json)처럼 한 항목에 한 조작씩 순서대로 쓴 JSON 배열이다. `--actions` 없이 실행하면 최초 화면을 기록한다. 각 PNG는 창을 그려 내용 뷰 범위만 기록한다. JSON은 내용 뷰 아래의 글·위치·활성·선택·입력 초점과 호스트 설정이다. 저장은 실행이 성공한 뒤에 한다. 코드 컴파일·실행 오류가 나면 실패한 명령과 로그를 확인한다.

| 예 | 읽는 법 |
|---|---|
| `{"tap":[110,360]}` · `{"swipe":[180,570,180,140]}` | 내용 뷰 안 좌표를 창에 맞춰 Activity로 DOWN, 필요한 MOVE, UP을 보낸다. 좌표를 건드린 뒤 앱의 실제 변화까지 본다. |
| `{"compose":"바"}` · `{"commit":"밤"}` · `{"select":[0,1]}` | 실제 눌러서 초점을 얻은 EditText에만 [InputConnection](https://developer.android.com/reference/android/view/inputmethod/InputConnection#setComposingText(java.lang.CharSequence,int))을 사용한다. 조합 중인 글자와 확정한 글을 나눠 읽는다. 운영체제 키보드의 후보창, 가림, 자동 교정은 포함되지 않는다. |
| `{"key":"TAB"}` · `{"wait":420}` | 키 이벤트를 전달하거나 메인 루퍼의 시간을 진행한다. 일반 동작 직후 기본 대기는 200 ms다. 긴 지연·전환이 있으면 결과를 별도로 확인한다. |
| `{"recreate":true}` · `{"resize":[760,640]}` | [ActivityController.recreate](https://github.com/robolectric/robolectric/blob/robolectric-4.18.1/shadows/framework/src/main/java/org/robolectric/android/controller/ActivityController.java#L527-L592)를 사용한다. 크기 변경은 먼저 화면 설정을 바꾸고 재생성한다. 기존 객체와 다른지 확인하고 generation을 올린다. 살아 있는 프로세스 안의 재생성이다. |
| `{"shot":"after"}` | 유일한 이름으로 기록한다. 실제 크기와 요청 크기가 다르면 멈춘다. 노드가 화면 영역과 교차해도 다른 요소가 그 위를 가릴 수 있다. |

## 화면만 보고 한 번씩 조작하기

[play.py](play.py)는 검토자에게 이미 본 PNG와 직접 쓴 관찰만 남긴다. 미리 정한 정답 좌표나 구현 코드 없이 지금 화면을 보고 다음 터치를 고른다. 첫 앱을 마쳐야 다음 앱이 열린다. 두 사람이 보는 순서는 반대다.

진행자가 검토를 마친 단일 Java 파일 두 개를 `.local/packet/A/out/MainActivity.java`와 `.local/packet/B/out/MainActivity.java`에 둔다. [공통 시험 리소스](package.md)와 빈 검토 경로 두 개를 지정한다.

```bash
bash research/env.sh python3 -B -m research.android.play prepare .local/packet .local/iris .local/linden .local/layout.apk --size 360 640
```

검토자는 배정받은 폴더 하나에서만 다음과 같이 사용한다. 위치와 이유는 화면을 보고 매번 직접 정한다. `--why` 대신 표준입력도 쓸 수 있다. `finish`는 그 앱의 관찰을 마치는 명령이다. 두 번째 앱도 `start`로 시작한다. 두 관찰을 모두 기록한 뒤 별도로 비교하고 순서를 대조한다.

```bash
bash research/env.sh python3 -B -m research.android.play start .local/iris
bash research/env.sh python3 -B -m research.android.play tap .local/iris 330 80 --why '둘째 칸을 누르면 가운데 색만 바뀔 것 같다'
bash research/env.sh python3 -B -m research.android.play finish .local/iris --why '가운데 색이 바뀌고 배경은 유지됐다'
```

- `tap x y`, `swipe x y x2 y2`, `wait ms`를 지원한다. 앞에서 선택한 입력을 포함한 전체 경로를 매번 별도 JVM에서 처음부터 재생한다. 실제 기기에서 연속 조작한 시간, 손가락을 가리는 면적, 지연감은 알 수 없다.
- 앞의 모든 PNG가 보관한 파일과 바이트 단위로 같을 때만 새 장을 내준다. 무작위 배치·시계·외부 자료나 독립 실행 사이에 남는 기록이 있으면 이 도구에 맞지 않을 수 있다. 픽셀이 같아도 숨은 상태까지 같다고 단정하지 않는다.
- `.local/android-queue/검토자폴더/record.json`은 진행자 전용이다. 순서, 동작과 당시 예측, 화면 지문을 기록한다. 파일 분리는 검토 절차를 위한 것이다. 같은 사용자의 파일 접근 권한을 격리하지 않는다. 공개 저장소에 내부 기록을 올리지 않는다.
- [회귀 검사](../../tests/test_android_play.py)는 이미 본 화면이 달라지거나 예측이 비었을 때 다음 장 노출을 막는지 확인한다. 별도의 Android 대조 앱 두 개를 쓰고 서로 반대 순서로 탭했을 때 앞뒤 네 장면 모두 양쪽이 일치했다.

### 같은 화면, 다른 이전 장면에서 시작하기

[그림책](../../examples/moonbook/)에서 토끼가 베개를 건넨 장을 함께 봐도, 부엉이가 찻잔을 건넨 장을 함께 봐도 다음 편집을 똑같은 고슴도치·꽃과 같은 대사로 시작할 수 있다. 이전 장면이 달라도 [이 버전](https://github.com/HighKcal/design-skills-workflows/tree/64c21c1/app/examples/moonbook)에서 편집 PNG가 같았다. **첫 화면 한 장만 확인하면 어떤 그림으로 돌아가는지 구별할 수 없다.**

- 중간부터 시작하려면 각 안의 `out/` 옆에 `opening/`을 둔다. `steps.json`에 출발점까지 가는 `prefix`와 다른 과거를 구별할 수 있는 다음 조작 `check`를 각각 배열로 넣는다. 캡처와 창 크기 변경은 제외한다. 앱이 실제로 받는 입력을 쓰고 필요한 타이밍은 `wait`에 명시한다.
- 진행자가 따로 검토한 정지 PNG 두 장을 이 디렉터리에 보관한다. `start.png`는 첫 배열 직후, `check.png`는 두 배열을 연이어 실행한 결과다. 출발점 지문만 같은 다른 경로를 의도적으로 넣어도 두 번째 그림에서 구분돼야 한다. 과제상 구별이 불가능하면 그 한계를 따로 기록한다.
- 준비 명령은 두 출발점과 확인 결과를 각각 새 JVM에서 재생해 원본과 대조한 뒤에 배정한다. `--public-api`는 준비와 실제 검토에서 모두 [공개 API](#공개-api와-호스트-전용-참조)로 앱을 컴파일한다. 두 옵션은 독립적으로 쓸 수 있다.
- 검토자는 위와 동일하게 `start`로 열고 다음 행동을 선택한다. 진행자의 확인 조작과 답은 검토자 앞에서 실행되지 않는다. 매번 처음 경로와 지금까지 본 화면을 모두 대조한다. 확인한 다음 행동 한 가지의 결과가 같아도 파일·외부 상태와 다른 행동까지 일치한다는 보장은 없다.

[그림책 경로 생성](../cases/moon_history.py)은 아래처럼 쓴다. 처음 준비한 앱에서 네 장을 직접 열어 시작·확인·계속 쓰기·버린 뒤의 대사와 그림을 대조하고 나서 배정한다. 같은 과거를 두 구현에서 비교하려면 `--stories words words --second-source 두번째폴더/MainActivity.java`를 지정한다. 예제 기본값은 한 구현과 두 과거를 대조하는 것이다. [첫 실험 당시](https://github.com/HighKcal/design-skills-workflows/tree/a515305/app)와 달리 [지금 구현](again.md)은 공간이 있으면 첫 장의 왼쪽 단추에도 지난 그림을 싣는다.

```bash
bash research/env.sh python3 -B -m research.android.package examples/moonbook .local/story.apk
bash research/env.sh python3 -B -m research.cases.moon_history examples/moonbook/MainActivity.java .local/story.apk .local/stories
# .local/stories/{A,B}/opening/의 각 네 장을 검토한 뒤
bash research/env.sh python3 -B -m research.android.play prepare .local/stories .local/fern .local/laurel .local/story.apk --size 360 564 --mid-task --public-api
```

[단위 검사](../../tests/test_android_play.py)는 출발점만 같은 다른 이력, 배정 뒤 화면 변경, 준비용 동작과 검토자의 동작 분리, 숨은 경로에 캡처가 들어간 경우를 포함한다. 첫 실험의 Android 15 호스트에서도 위 두 장의 이력을 바꿔 주자 출발 그림이 같아도 확인 그림에서 배정 전에 멈췄다. 올바른 이력의 두 순서는 각각 출발과 확인 화면 네 장 모두가 먼저 검토한 파일과 같았다. 이 자동 재생은 독립 사용자의 선택에 포함하지 않는다.

## Activity가 가로채는 터치와 화면에서 보이는 범위

[두 칸을 막는 대조 앱](../../tests/fixtures/window/MainActivity.java)에서 x=45, 135, 225를 차례로 눌렀다. 45는 Activity에서 처리하고 135는 차단한다. 내용 뷰에 직접 입력을 줄 때는 세 번 다 자식에 도착했다. 자식은 손가락으로 판별한 입력이 없었고, 창 배경을 바꿔도 여섯 장의 가운데 픽셀이 모두 투명했다.

- 지금은 [Activity.dispatchTouchEvent](https://developer.android.com/reference/android/app/Activity#dispatchTouchEvent(android.view.MotionEvent))를 거친다. [터치스크린 출처](https://developer.android.com/reference/android/view/InputDevice#SOURCE_TOUCHSCREEN)와 [손가락](https://developer.android.com/reference/android/view/MotionEvent#TOOL_TYPE_FINGER)을 지정한다. 225 탭과 오른쪽 쓸기만 자식이 받았다. 두 입력 모두 손가락으로 읽혔다.
- [창의 최상위 뷰](https://developer.android.com/reference/android/view/Window#getDecorView())를 그리니 첫 두 탭까지 자주색, 세 번째부터 파란색, 재생성 후 다시 자주색이었다. JSON의 `host.contentOffset`은 내용 원점의 창 좌표다. 뷰와 입력의 기준은 계속 내용 원점이다. [기존 글과 가림 대조](../../tests/fixtures/android/MainActivity.java)는 미컴파일 테마에서 제목 막대가 위 56px를 덮어 숫자가 사라졌다. 아홉 장에서 y=20은 막대, y=64는 앱 배경이었다. 앱 이름을 숨겨야 하는 검토라면 컴파일된 공통 테마에서 다시 확인한다.
- [다시 그리기 대조](../../tests/fixtures/redraw/MainActivity.java)에서 두 탭 모두 화면 색을 바꿨지만 왼쪽은 [invalidate](https://developer.android.com/reference/android/view/View#invalidate())를 생략했다. 이때도 캡처는 강제로 새 색을 그린다. `host.preDraws`는 각 Activity의 설정 또는 복원 뒤 관찰을 시작한 [그리기 직전 콜백](https://developer.android.com/reference/android/view/ViewTreeObserver.OnPreDrawListener#onPreDraw()) 수다. 왼쪽은 500ms 뒤에도 변화가 없고 오른쪽에서만 증가했다. 같은 generation 안에서 비교한다. 콜백은 어느 내용이 실제 기기에 표시됐는지 확정하지 않는다. 애니메이션·가림·갱신 요청을 따로 본다.
- 같은 대조 앱의 이전 Activity가 상태를 저장할 때 360×640→412×892 전환에서는 뷰가 360×640, 리소스가 이미 412×892였다. 반대 방향도 두 값이 달랐다. 같은 크기에서의 재생성, 크기마다 새로 연 앱, 전환 진단을 분리한다.

## 눌리는데 글자가 보이지 않는 버튼

[한 줄 버튼 다섯 개](../../tests/fixtures/origin/MainActivity.java)에 같은 한글 문구와 가운데 정렬, 같은 클릭 영역을 주었다. 폭 360에서 가운데를 차례로 누르자 위쪽 숫자가 1~5로 바뀌었다. 호스트가 읽은 버튼 노드 다섯 개에는 모두 글자가 있고 말줄임이 없었으며 마지막 줄이 영역 안이었다. 그런데 둘째 버튼의 글자 픽셀만 없었다. 재생성과 폭 412로의 전환 뒤에도 같았다.

| 그린 방법 | 폭 360에서 텍스트 레이아웃 폭 | 가로 스크롤 위치 | 글자 |
|---|---:|---:|---|
| 기본 Button, 한 줄 | 1,048,576 | 524,108 | 보임 |
| 내용 원점에서 직접 그리기, 한 줄 | 1,048,576 | 524,108 | 안 보임 |
| 한 줄 지정 후 가로 스크롤 해제 | 360 | 0 | 보임 |
| 최대 줄 수만 1로 지정 | 360 | 0 | 보임 |
| 직접 그리기 전 원점을 스크롤 양만큼 이동 | 1,048,576 | 524,108 | 보임 |

Android 15의 [한 줄 설정](https://github.com/aosp-mirror/platform_frameworks_base/blob/android-15.0.0_r1/core/java/android/widget/TextView.java#L12279-L12310)은 가로 스크롤도 켠다. [레이아웃 폭 선택](https://github.com/aosp-mirror/platform_frameworks_base/blob/android-15.0.0_r1/core/java/android/widget/TextView.java#L11343-L11349)과 [가운데 정렬 계산](https://github.com/aosp-mirror/platform_frameworks_base/blob/android-15.0.0_r1/core/java/android/widget/TextView.java#L11705-L11749)을 거치면 이 대조에서는 실제 너비와 텍스트 배치 너비 차이의 절반만큼 원점이 움직인다. [그리기 원점](https://github.com/aosp-mirror/platform_frameworks_base/blob/android-15.0.0_r1/core/java/android/view/View.java#L24593-L24608)과 [표시 영역](https://github.com/aosp-mirror/platform_frameworks_base/blob/android-15.0.0_r1/core/java/android/view/View.java#L24685-L24695)을 함께 봐야 한다.

[회귀 검사](../../tests/android_origin_test.py)는 `bash research/env.sh python3 -B -m unittest tests.android_origin_test`로 실행한다. 일반 버튼은 같은 스크롤 값으로도 글자를 그렸다. 큰 수 하나를 실패 조건으로 쓰지 않는다. 직접 그린 요소에서는 노드의 이름, 실제 보이는 표시, 입력 결과를 각각 대조한다. 편집이 필요한 긴 글에서 가로 스크롤을 일괄 해제하는 처방으로 확대하지 않는다.

## 빠른 선택이 사라지는 조건

[그림책 입력란](../../runs/0005/before/out/MainActivity.java)을 탭하고 200ms 뒤 `[0, 13]`을 선택했다. 새로 띄운 JVM의 원래 시계에서는 선택 직후에 범위가 맞아도 다음 200ms 안에 `[0, 0]`이 되었다. ‘고친 글’ 뒤에 예전 문장이 남았다. 타이밍, 출처, Activity 경유를 따로 바꿨다. 터치스크린 출처를 유지하고 선택 전에 400ms를 더 기다리거나 Activity를 열기 전에만 가상 시간을 15초 진행하면 예전 문장을 전부 교체했다.

호스트에서 편집기 호출을 추적했다. 이전 복사 시각이 0일 때도 부팅 후 14,999ms의 탭은 [최근 15초](https://github.com/aosp-mirror/platform_frameworks_base/blob/android-15.0.0_r1/core/java/android/widget/Editor.java#L181-L186) 조건에 들었다. 15,000ms에서는 벗어났다. Android 15의 [삽입 메뉴 지연](https://github.com/aosp-mirror/platform_frameworks_base/blob/android-15.0.0_r1/core/java/android/widget/Editor.java#L6700-L6734)은 이 환경에서 301ms다. 손잡이가 나타나며 [선택 시작점 한 곳을 지정](https://github.com/aosp-mirror/platform_frameworks_base/blob/android-15.0.0_r1/core/java/android/widget/Editor.java#L6030-L6038)했다.

기본 동작은 앱을 열기 **전** 가상 시간을 15초 진행한다. `host.startUptimeMs`에 당시 값을 남긴다. `--fresh-boot`는 이전 시계에서 시작한다. 실제로 방금 복사했다면 같은 현상이 다시 생길 수 있다. 탭과 선택 간격은 임의로 늘리지 않는다. [회귀 검사](../../tests/android_test.py)는 양쪽 시계와 명시적인 기다림을 따로 확인한다.

[그림책 비교](../cases/moon.py)와 [그 후속 재생](../cases/moonbook.py)만 기존 입력과 내용 뷰 그리기를 유지한다. 이때 `host.archiveContent`가 참이다. 0005의 두 원본에서 각각 54장과 56장이 이전 파일과 바이트까지 같았다. 닫힌 실험의 판단은 당시 화면에만 해당한다.

## 초기 교정에서 확인한 차이

[작은 대조 앱](../../tests/fixtures/android/MainActivity.java)을 새로 열었다. 같은 버튼의 오른쪽을 다른 뷰로 덮었다. 기본 버튼이 위에 렌더링되던 첫 시도에서는 두 번 다 숫자가 올랐다. 덮개를 실제로 위에 두고 픽셀을 대조한 다음부터는 오른쪽을 누르면 0장, 노출된 왼쪽을 누르면 1장이었다. 활성 속성은 두 경우 모두 참이었다.

[ShadowActivity.getCurrentFocus](https://github.com/robolectric/robolectric/blob/robolectric-4.18.1/shadows/framework/src/main/java/org/robolectric/shadows/ShadowActivity.java#L560-L567)는 저장한 별도 값을 반환한다. 실제 EditText가 입력 초점을 갖고 있어도 그 값이 비어 있었다. 내용 뷰에서 [findFocus](https://developer.android.com/reference/android/view/View#findFocus())로 찾도록 바꾸고 한글을 조합했다. ‘ㅂ’, ‘바’를 거쳐 ‘밤’을 확정하고 ‘의 산책’을 이어 썼다. 재생성 1회, 760×640, 360×720 순으로 전환한 뒤에도 1장, ‘밤의 산책’, 커서 위치 5를 확인했다.

### 선택 성공과 실제 범위

‘한 글’을 쓴 뒤 [1, 2]를 선택했다. 같은 입력란에 [0, 20]과 [-1, 0]을 차례로 보냈을 때 이 환경의 `InputConnection.setSelection`은 두 번 다 참을 반환했으나, 두 화면의 실제 선택은 [1, 2] 그대로였다. `select`는 현재 입력란의 UTF-16 길이를 기준으로 두 끝이 각각 0 이상이고 길이 이하인 정수인지 먼저 확인한다. 범위가 잘못되면 그 실행의 캡처를 내보내지 않는다. [회귀 검사](../../tests/android_test.py)에서 두 경우를 따로 실행한다.

[3, 1]처럼 첫 값이 큰 선택은 유효하다. 운영체제나 앱이 나중에 이를 [1, 3]으로 바꿀 수 있다. 명령의 성공, 선택이 바로 보인 상태, 다음 문자의 삽입 위치, 재생성 직후 상태를 분리해 검토한다. UTF-16 위치가 유효해도 결합문자나 이모지 중간일 수 있다.

## 재현 범위와 의존성

- [Amazon Corretto 21 Linux x64](https://docs.aws.amazon.com/corretto/latest/corretto-21-ug/downloads-list.html)의 지정 아카이브와 Maven Central·Google Maven의 36개 의존성은 `.local/android`에만 받는다. [setup.py](setup.py)와 [artifacts.txt](artifacts.txt)에 SHA-256을 고정했다. [pom.xml](pom.xml)은 최초에 Maven 3.10.3과 maven-dependency-plugin 3.9.0으로 해석한 의존성의 출발점이다. 재현 시 Maven을 실행하지 않는다. 두 AndroidX 시험 AAR에서 [classes.jar](https://developer.android.com/studio/projects/android-library#aar-contents)만 꺼낸다. 앱 리소스 병합은 수행하지 않는다.
- [Robolectric 시작 환경](https://robolectric.org/getting-started/), [오프라인 설정](https://robolectric.org/configuring/), [4.18.1의 SDK 매핑](https://github.com/robolectric/robolectric/blob/robolectric-4.18.1/robolectric/src/main/java/org/robolectric/plugins/DefaultSdkProvider.java#L45-L75)을 따랐다. [테스트 설정 파일](https://github.com/robolectric/robolectric/blob/robolectric-4.18.1/robolectric/src/main/java/org/robolectric/RobolectricTestRunner.java#L371-L391)의 [매니페스트 경로](https://github.com/robolectric/robolectric/blob/robolectric-4.18.1/robolectric/src/main/java/org/robolectric/internal/DefaultManifestFactory.java#L18-L32)를 지정한다. 생략 시 실행 SDK는 35여도 target이 24로 나왔다. 두 값을 실행마다 단언한다.
- [Google의 로컬 테스트 설명](https://developer.android.com/training/testing/local-tests/robolectric)과 [Robolectric 구조](https://robolectric.org/architecture/)를 함께 본다. NATIVE 그래픽과 Android 프레임워크의 로컬 실행을 사용한다. 시스템 표시줄·IME·분리된 대화상자·화면 읽기·물리 터치·GPU·기종별 동작에 대한 증거는 없다. 호스트에서는 프레임워크 내부 API도 컴파일될 수 있다. 아래 공개 API 검사를 함께 실행한다.

## 마지막 줄이 보이는가

[이용자 후기와 근거](../evidence.md#8-작성자가-쓴-줄과-독자가-보는-줄)에서 글을 제대로 저장했어도 독자가 마지막 줄을 못 읽는 사례를 택했다. 대조 앱에 빈 행을 넣은 같은 네 줄을 두 번 그렸다. 두 뷰 모두 화면 안에 일부가 있고, 텍스트와 줄 수, 마지막 문자 위치, 말줄임 수가 같았다. 한쪽만 높이를 42 px로 제한했다. 두 곳의 [마지막 행과 기준선](https://developer.android.com/reference/android/widget/TextView#getLineBounds(int,android.graphics.Rect))이 로컬 표시 영역에 들어오는지, 실제 이미지의 해당 높이에 글자 픽셀이 있는지 따로 대조했다. 높이가 작은 쪽은 끝 줄이 보이지 않았다.

`{"fontScale":1.7}`은 [프레임워크의 글꼴 배율 설정](https://github.com/robolectric/robolectric/blob/robolectric-4.18.1/shadows/framework/src/main/java/org/robolectric/RuntimeEnvironment.java#L223-L254) 뒤 Activity를 다시 만든다. 아홉 번째 캡처에서 15 sp 본문이 15 px에서 약 24.3 px로 바뀌었다. 단순히 배율을 곱한 결과를 기대하지 않는다. `lastLineInView`는 줄의 위·아래, `lastBaselineInView`는 기준선을 본다. 스크롤로 볼 수 있거나 글꼴 여백만 잘릴 수도 있다. 다른 요소가 덮은 문자와 가로 잘림은 별도 검토한다. 일반 앱에서 이 값 하나만 보고 통과나 실패를 정하지 않는다.

## 같은 제목 안에서 그림도 달라지는가

`python3 -B -m unittest tests.test_panels -v`로 [그림과 문자 대조](../cases/panels.py)를 확인한다. 두 대상을 독립적으로 고를 수 있을 때 같은 크기와 문장을 두고 한 번에 하나씩 바꾼다. 각 장면의 키와 실제 입력 순서는 따로 남긴다.

- `artwork`는 모든 조합이 한 번씩 준비된 뒤 공통 좌표에서 완전히 동일한 RGB 영역을 찾는다. (왼쪽, 위, 오른쪽, 아래) 픽셀 좌표에서 오른쪽과 아래는 포함하지 않는다. 텍스트나 선택 표시가 달라지는 부분은 그림과 독립적으로 확인한다.
- 첫 교정에서는 대상 두 종류에 세 가지 선택지를 주었다. 두 번째 대상이 움직이지 않아도 화면의 글자 자리가 바뀌면 아홉 장이 모두 다르다. 해당 부분을 빼자 그림만 같은 쌍 아홉 개가 나왔다. 반대로 두 물체의 매핑이 틀려도 모든 그림이 다르면 중복은 없다. 해당 그림의 정체와 관계는 원자료·화면으로 확인한다. 픽셀 차이를 미감 점수로 쓰지 않는다.
- `find_phrase`는 줄바꿈까지 같은 입력과 읽기 노드를 구분한다. `lines_in_view`는 수집한 마지막 글자·기준선·줄 경계·말줄임을 대조하며 정보가 없으면 미확인이다. 직접 그린 텍스트, 입력란을 잠가서 보여 주는 구현, 노드를 여러 개로 나눈 구현에서는 실제 화면과 조작을 별도로 확인한다.

## 선택 방향과 다음 교정

`bash research/env.sh python3 -B -m unittest tests.android_test.AndroidTest.test_restore_then_change_selection_before_timer`로 [세 입력란](../../tests/fixtures/selection/MainActivity.java)을 비교한다. 같은 글 ‘가나다라마바↵사아자차카타’의 둘째 줄 앞 네 글자를 뒤에서 앞으로 선택한 뒤 Activity를 다시 만든다. 한 번은 커서를 옮기고 한 번은 ‘별’로 교체한다. 각각 재생성 전, 직후, 다음 입력 직후, 1초 뒤를 기록해 24개 화면의 본문·초점·선택 범위를 확인한다.

| 세 입력란의 처리 | 재생성 직후 | 커서 이동 직후 → 1초 뒤 | 교체 직후 → 1초 뒤 |
|---|---|---|---|
| EditText의 기본 복원 | [7, 11] | [2, 2] → [2, 2] | [8, 8] → [8, 8] |
| 500ms 뒤에 원래 범위를 다시 적용하는 실패 대조 | [7, 11] | [2, 2] → [11, 7] | [8, 8] → [10, 7] |
| 복원할 때 정확한 두 끝의 교환만 즉시 되돌리기 | [11, 7] | [2, 2] → [2, 2] | [8, 8] → [8, 8] |

Android 15에서 [TextView가 첫 그리기 직전 선택을 처리하는 부분](https://github.com/aosp-mirror/platform_frameworks_base/blob/android-15.0.0_r1/core/java/android/widget/TextView.java#L8768-L8774)과 [Editor가 역순인 두 끝을 교환하는 부분](https://github.com/aosp-mirror/platform_frameworks_base/blob/android-15.0.0_r1/core/java/android/widget/Editor.java#L7158-L7181)을 대조했다. 별도 실행의 콜백 추적에서는 `onResume`이 끝날 때도 원래 두 끝이 남아 있었다. 자동 저장 또는 직접 복원에 따라 첫 그리기나 창 초점 처리 중 바뀌었다. 세 번째 입력란에서는 해당 상위 메서드 실행 전후를 비교한다.

이 보정은 호스트에서 복원 중 방향이 바뀌는 경우로 한정한다. 단일 커서를 복원한 뒤 새로 지시한 첫 역선택이 정방향이 되는 경우도 보였다. 이 입력은 복원 시점과 다르다. 실제 기기의 IME와 핸들 조작에서 같은 동작을 가정하지 않는다. 지연 보정은 다음 입력을 덮어써서 예제에 사용하지 않는다.

## 입력이 끝나기 전과 줄이 끝나는 위치

- `composing`은 [BaseInputConnection의 조합 시작과 끝](https://developer.android.com/reference/android/view/inputmethod/BaseInputConnection#getComposingSpanStart(android.text.Spannable))이다. 조합 중 ‘바’에서 [0, 1], ‘밤’을 확정한 뒤 [-1, -1]을 확인했다. 글과 커서가 같아도 다음에 확정한 글자가 교체될지 덧붙을지 따로 본다.
- `locale`과 [Layout.getLineEnd](https://developer.android.com/reference/android/text/Layout#getLineEnd(int))로 얻은 `lineEnds`를 함께 기록한다. `line_parts`는 [UTF-16 단위 경계](../cases/panels.py)를 보존해 줄별 문자열을 복원한다. 줄 끝의 공백·직접 쓴 개행을 유지한다. 빈 줄, 보조 평면 문자, 말줄임과 끝이 잘린 자료는 [판독 검사](../../tests/test_panels.py)에서 구별한다. 그림 위 겹침이나 읽기 순서는 이 배열만으로 확인할 수 없다.

## 공개 API와 호스트 전용 참조

```bash
bash research/env.sh android-setup
bash research/env.sh python3 -B -m research.android.public_api --setup
bash research/env.sh python3 -B -m research.android.public_api examples/moonbook/MainActivity.java
bash research/env.sh python3 -B -m unittest tests.public_api_test -v
```

[Android 15 설정](https://developer.android.com/about/versions/15/setup-sdk)에서 참조 SDK는 35다. [JDK의 라이브러리 중 Android가 제공하는 부분](https://developer.android.com/build/jdks#compileSdk)은 Java 언어 버전과 별개의 선택이다. [검사 도구](public_api.py)는 AOSP의 [35/public](https://android.googlesource.com/platform/prebuilts/sdk/+/refs/tags/android-15.0.0_r1/35/public/)에서 두 파일만 `.local/android-api/`로 받아 저장한다. 처음 직접 계산한 크기와 SHA-256을 고정했다. [릴리스 브랜치의 같은 트리](https://android.googlesource.com/platform/prebuilts/sdk/+/refs/heads/android15-release/35/public/)도 대조했다. 준비 후에는 네트워크 없이 실행한다. 앱 소스만 따로 컴파일하며 결과 파일은 실행하지 않는다.

- 공개 `android.jar`만 클래스 경로에 남긴다. `--system none`으로 호스트 모듈을 빼고 `core-for-system-modules.jar`에 포함된 85개 패키지로 `java.base`를 구성한다. 문자열 덧셈에 호스트의 StringConcatFactory를 요구하지 않도록 javac 내부 옵션 `-XDstringConcat=inline`을 쓴다. Corretto 21.0.13.1에서 시험했다. JDK 변경 시 재확인이 필요하다.
- [대조 검사](../../tests/public_api_test.py)는 각 참조 한 개만 담은 소스를 따로 컴파일한다. 성공한 경로에서는 클래스 생성, 거절한 경로에서는 지정한 진단 하나와 출력 클래스 부재를 확인한다. [Android 15의 View.java](https://github.com/aosp-mirror/platform_frameworks_base/blob/android-15.0.0_r1/core/java/android/view/View.java#L16875-L16882)에서 `isAggregatedVisible`은 구현에 있는 숨김 메서드다. 아래 대조는 선언의 가용성만 본다.

| 참조 | Robolectric·JDK 17 API | 공개 android.jar·JDK 17 API | 공개 android.jar·Android의 Java 패키지 |
|---|---|---|---|
| View.isShown | 성공 | 성공 | 성공 |
| View.isAggregatedVisible | 성공 | 거절 | 거절 |
| java.awt.Point | 성공 | 성공 | 거절 |
| org.junit.Test | 성공 | 거절 | 거절 |

[그림책 예제](../../examples/moonbook/README.md) 초기 15개([짧은 화면 대응](moon.md) 뒤 16개), [0005 비교 원본](../../runs/0005/result.md) 10·12개, 선택·기본 시험 앱 2·1개의 Java 17 클래스가 생성됐다. 0005의 `after` 588행에서 `Drawable.getOpacity()`의 사용 중단 경고가 있었다. 비교를 닫은 뒤 확인한 결과다.

직접 참조 가능성을 확인하는 검사다. 리플렉션·하위 버전·리소스·매니페스트·DEX 변환·기기 실행은 별도다. 시험용 매니페스트가 minSdk 24여도 라이브러리 호출별 사용 가능 시점은 확인해 주지 않는다. 예컨대 그림책에서 뒤로 가기를 등록하는 [getOnBackInvokedDispatcher](https://developer.android.com/reference/android/app/Activity#getOnBackInvokedDispatcher())는 API 33부터다. 이 예제의 검증 대상은 API 35에 한정한다.

### 공개 API에서 유효한 앱이 호스트에서 거절될 때

[두 표시줄 시험](../../tests/fixtures/bars/MainActivity.java)은 Activity 안의 View에서 창의 상태를 읽는다. 수신자를 생략한 `getWindow()`는 공개 API 35에서 바깥쪽 Activity의 창으로 연결됐다. 호스트의 프레임워크 전체를 참조하면 [View가 감춘 메서드](https://github.com/aosp-mirror/platform_frameworks_base/blob/android-15.0.0_r1/core/java/android/view/View.java#L21438-L21445)가 보인다. [Java 17의 메서드 탐색 순서](https://docs.oracle.com/javase/specs/jls/se17/html/jls-15.html#jls-15.12.1) 때문에 View 쪽이 먼저 선택돼 반환형 `IWindow`에 `getInsetsController`와 `isNavigationBarContrastEnforced`가 없다는 두 오류가 났다.

공개 API 준비가 끝나면 다음처럼 앱만 공개 SDK로 컴파일해 호스트에서 실행할 수 있다. 이 옵션은 보관된 회차의 기본 컴파일 경로를 유지한다. 입력용 Probe는 여전히 호스트에 의존한다. 앱 실행도 Linux의 Robolectric 환경이다.

```bash
bash research/env.sh android tests/fixtures/bars/MainActivity.java .local/bars-host --size 360 640 --public-api
bash research/env.sh python3 -B -m unittest tests.public_api_test -v
```

- [회귀 검사](../../tests/public_api_test.py)는 원래 수신자를 생략한 경우를 다시 만들고 두 컴파일 경로를 대조한다. `--public-api`에서 그 소스를 그대로 실행한 첫 장과 한 번 누른 장의 PNG·JSON이 `MainActivity.this.getWindow()`라고 쓴 앱의 기본 실행과 같았다. 두 장 사이는 달라야 한다. 호스트 전용 JUnit을 앱에서 직접 참조하면 앱 컴파일에서 거부한다.
- [시험 APK](package.md)도 두 소스로 각각 빌드했다. `classes.dex`의 SHA-256은 둘 다 `4a5c9c06c1c6da0162801285274fb071f827f129b39b3c8969169f8d7c4ec699`, `resources.arsc`는 둘 다 `fbf21cbd6c4967c23bd3322f2524b831aca6e53c15fc6cd042adf9096b46182d`였다. 같은 APK 리소스를 `--resources`로 지정하면 첫 장의 PNG·JSON도 일치했다. 서명이나 APK 전체의 일치는 요구하지 않는다.
- 리소스를 한쪽에만 제공한 첫 대조는 일치하지 않았다. 패키지명·테마·최소 SDK·액션 바 설정과 화면이 달랐다. 같은 리소스 조건에서만 컴파일 효과를 비교한다. 상태줄·내비게이션 영역의 실제 표시를 확인하려면 시스템이 있는 환경에서 별도로 실행한다.
