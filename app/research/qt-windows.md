# 두 창에서 무엇을 보았는가

진행자가 한 창에서 순서를 바꾸고 다른 창은 관객이 본다고 하자. 진행용 미리보기, 관객 창에 연결된 값, 실제로 그린 글자와 배경, 가림까지 반영한 창의 모양은 각각 확인할 일이 다르다. [시험용 두 창](../tests/fixtures/TwoWindows.qml)과 [검사](../tests/qt_pair_test.py)는 같은 색으로 끝나는 세 동작을 구별한다.

| 조작 | 마지막 관객 창 | 그 사이 읽은 교체 화면 |
| --- | --- | --- |
| 한 호출 안에서 노랑으로 바꿨다가 바로 복구 | 청록 | 청록 |
| 120ms 타이머로 복구 | 청록 | 노랑, 청록 |
| 노랑과 청록을 연달아 강제로 다시 그리기 | 청록 | 앞 장 미확인, 청록 |

## 실행

[Qt Quick 환경](README.md#linux-qt-quick-앱-조작)과 Ubuntu의 Pillow가 필요하다. 가상 데스크톱은 `bwrap`, `Xvfb`, `xvfb-run`, `xauth`, `xmodmap`, `xdotool`을 쓴다. 직접 검토한 단일 QML에서만 실행한다. `app/`에서 아래 명령을 실행한다. 매번 새 폴더에 저장한다.

```bash
bash research/env.sh qt -m unittest -v tests.quick_test tests.qt_pair_test
d=$(mktemp -d .local/qt-pair-XXXXXXXX)
cat > "$d/steps.json" <<'END'
[
  {"key":"F8"}, {"key":"ESC"}, {"key":"CTRL+ENTER"},
  {"click":[85,50]}, {"click":[245,50]}, {"click":[410,50]},
  {"key":"F8"}, {"click":[585,55]}, {"key":"CTRL+A"}, {"text":"한"},
  {"preedit":"글"}, {"text":"글"}, {"key":"ENTER"},
  {"key":"SHIFT+LEFT"}, {"key":"BACKSPACE"}, {"resize":[1200,840]}
]
END
for mode in offscreen x11 offscreen-quiet x11-quiet; do
  flags=()
  case "$mode" in x11*) flags+=(--x11) ;; esac
  case "$mode" in *-quiet) flags+=(--no-watch) ;; esac
  bash research/env.sh qt -m research.qt_stage tests/fixtures/TwoWindows.qml "$d/$mode" \
    --size 1000 700 --actions "$d/steps.json" --delay 260 "${flags[@]}"
done
```

[qt_stage.py](qt_stage.py)는 0번에서 두 창의 배치와 초점을 잡은 뒤 시작한다. 시작 전 잠깐 뜬 화면은 검증하지 않는다. `steps.jsonl`에서 같은 번호의 `editor`와 `output` PNG를 찾는다. `frames`는 직전 관찰부터 관객 창의 교체 신호마다 순서대로 읽은 지문이다. `frame-지문.png`를 연다. 지문은 `너비x높이 RGB32`와 줄바꿈, Qt RGB32 픽셀 바이트의 SHA-256이다. 다른 환경에서 같은 색을 가리키는지 확인할 때는 크기와 디코드한 색도 대조한다.

- 빈 배열은 교체 신호가 없었다는 뜻이다. 배열 안의 `null`은 해당 순번 누락, 배열 자체가 `null`이면 연속 관찰을 끈 대조다. 누락은 마지막 장으로 메우지 않는다. 한 구간에 서로 다른 96장을 넘으면 새 그림은 미확인으로 둔다.
- 조작은 `click`, `move`(진행 창 안의 좌표), `key`, `preedit`, `text`, `compose`, `resize`(진행 창 크기), `wait`(ms) 중 하나씩, 최대 100개다. `wait` 외에는 입력 후 기본 200ms 동안 이벤트 루프를 돌린다. PNG를 쓰는 동안에는 다음 입력이 대기한다. 입력 사이의 시간이 일정하거나 사람이 이 속도로 읽는다는 뜻은 아니다.
- 두 창은 서로 겹치지 않게 배치한다. [QML Window](https://doc.qt.io/qt-6/qml-qtquick-window.html#transientParent-prop)를 중첩 선언할 때 관계를 끊으려면 자식에 `transientParent: null`을 줄 수 있다. 관객 창은 고정 크기다. 처리 도중 별도 창이 나타나면 그 단계에서 멈춘다. 창 안에 직접 그린 패널과 별도 운영체제 창을 구별한다. 실패한 실행의 앞부분만으로 통과시키지 않는다.

위 16동작과 시작을 합친 17시점에서 진행 창과 관객 창의 전체 픽셀을 각각 비교했다. 네 실행 모두 일치했고 연속 관찰 두 실행에서 관객 창 교체 9장씩의 순서와 픽셀이 같았다. 커서가 깜박이는 입력칸에서는 시점 차이가 생길 수 있으므로 자동 시험은 진행 창의 모든 픽셀 일치를 요구하지 않는다.

## 화면을 읽는 동작도 대조한다

[frameSwapped](https://doc.qt.io/qt-6/qquickwindow.html#frameSwapped)는 표시할 프레임을 대기열에 넣었을 때 렌더 스레드에서 알린다. [qt_pair.py](qt_pair.py)는 그 자리에서 순번만 센다. GUI 큐에서 읽을 때 뒤 순번이 이미 왔으면 앞의 픽셀을 복원할 수 없다. [QScreen.grabWindow](https://doc.qt.io/qt-6/qscreen.html#grabWindow)는 위에 겹친 창과 화면 좌표계에 주의해야 한다. offscreen은 창 ID로, 별도 X 서버는 단일 화면의 실제 영역으로 읽었다. 두 창을 동시에 읽는 원자적 캡처는 아니다.

- Qt 6.12.1 소프트웨어 창에서 노랑↔청록 전환 사이에 `QQuickWindow.grabWindow()`를 호출하면 호출하지 않았을 때 보이지 않은 노랑을 만들 수 있었다. 유휴 창을 `QScreen`으로 연속 20회 읽자 동기화·렌더·교체가 추가되지 않았다. 작은 창에서 같은 색으로 복귀하는 17조건을 10회씩, 이벤트 처리 두 방식과 관찰 세 방식으로 바꿔 본 독립 대조도 있었다. QML 타이머 1·4ms에서는 `QTest.qWait(50)`일 때만 중간색이 있었다. 시간 임계값으로 쓰지 않는다. 이 도구는 `QEventLoop.exec()`를 쓴다.
- 다른 창이 관객 창을 200ms 덮은 별도 반례에서 창 ID로 읽은 바탕은 청록이고 화면 전체의 같은 곳은 빨강이었다. 360ms 뒤 관객 창 지문·초점·교체 기록이 무동작과 같았다. 이에 두 창을 배치한 뒤 추가 창이 잠깐이라도 보였는지 보존한다. 시험의 `잠시 가리기`는 100ms 만에 사라져도 거부돼야 한다. 관찰을 끈 대조에서도 이 범위 검사는 유지한다.

## 초점과 입력을 대조한다

Qt offscreen에서 `isActive()`가 두 창에서 동시에 참인 경우와 닫은 창도 직접 지정한 키를 받은 경우가 있었다. 키 입력 전 창의 노출과 `focusWindow()`를 확인한다. X11에서는 별도 네트워크·IPC·PID 공간과 전용 X 소켓을 만들고 X 초점까지 대조한다. 사용 중인 데스크톱에 키를 보내지 않는다.

Xvfb에서 이름으로 F8을 보내니 Alt도 눌렸다. 숫자로 키 번호 9를 보내니 Escape 대신 숫자 9가 왔다. 조합키를 한꺼번에 떼면 보조키가 먼저 풀리기도 했다. 가상 화면의 기본 키 번호를 조회하고 한 자리 Escape만 이름으로 보내며 누른 역순으로 뗀다. 영문 26개, 숫자 10개, F1~F12, 일반 키 14개, 조합 4개의 Qt 창 이벤트를 대조했다. 초기 보정에서 5개가 달랐고 최종 66개는 단축키 가로채기·눌림·해제와 표본 앱의 증가값이 일치했다.

두 방식 모두 한글은 [QInputMethodEvent](https://doc.qt.io/qt-6/qinputmethodevent.html#details)로 합성한다. `preedit`는 조합 중, 빈 `preedit`는 조합 해제, `text`는 확정할 문자열이다. [조합 여부](https://doc.qt.io/qt-6/qml-qtquick-textinput.html#inputMethodComposing-prop)를 보지 않고 Enter를 받는 시험 입력칸은 ‘한글’이 보일 때 ‘한’만 제출했다. ‘글’을 확정한 뒤에는 ‘한글’이 제출됐다. 끝 글자를 선택해 ‘강’을 조합하다 해제했을 때 선택이 복원되지 않고 ‘한’만 남았다. 실제 한국어 입력기가 어느 키를 먼저 처리하는지, 운영체제 창 관리자, 별도 물리 모니터·프로젝터와 사람이 읽을 수 있는 시간은 확인하지 않았다.

## 한 음절을 넣으면서 다음 글자를 시작할 때

[Qt 입력 이벤트](https://doc.qt.io/qt-6/qinputmethodevent.html#details)는 한 번에 앞부분을 확정하고 다음 조합 문자열을 지정할 수 있다. [Qt 6.12.1 TextInput 구현](https://github.com/qt/qtdeclarative/blob/v6.12.1/src/quick/items/qquicktextinput.cpp#L3345-L3423)은 선택을 지우고 확정 글자를 넣은 뒤 조합 글자를 갱신한다. [조합 여부 알림](https://github.com/qt/qtdeclarative/blob/v6.12.1/src/quick/items/qquicktextinput.cpp#L1398-L1407)은 이 처리 전후의 상태를 비교한다. 한글을 합성할 때 `text`와 `preedit`를 차례로 보내면 앱이 그 사이의 조합 종료에 반응할 수 있다. `compose`의 두 값은 모두 비어 있지 않은 한 줄로 합계 512자 이내다. 조합만 끝내는 경우에는 `{"preedit":""}`를 쓴다.

[작은 두 창](../tests/fixtures/CommitPreview.qml)은 고의로 잘못된 예시다. 입력칸에서 조합 종료를 받을 때 상위의 조합 여부를 다시 확인하고, 송출할 때 입력을 다시 읽는다. Qt 6.12.1 Basic 소프트웨어에서 입력칸의 조합이 끝나고 상위 값이 아직 바뀌기 전인 순간이 있었다. ‘이현’을 모두 선택하고 고치면 마지막 입력칸은 아래 네 경우 모두 ‘한빛’이었다.

| 입력한 순서 | 보내기 직전의 미리보기와 단추 이름 | 클릭 직후 관객 창 | 이어 F5 직후 |
| --- | --- | --- | --- |
| 한빛 확정 | 한빛 | 한빛 | 한빛 |
| 한 확정 → ㅂ 조합 → 빛 확정 | 한 | 한빛 | 한빛 |
| 한 확정과 ㅂ 조합 동시 → 빛 확정 | 이현, 비활성 | 이현 | 한빛 |
| ㅎ 조합 → 한 확정과 ㅂ 조합 동시 → 빛 확정 | 이현, 비활성 | 이현 | 한빛 |

단축키 뒤의 그림만 보면 네 경우를 가릴 수 없다. 아래는 마지막 경로다. 5번에서 입력과 준비, 6번에서 클릭, 7번에서 단축키 결과를 대조한다. [시험](../tests/qt_pair_test.py)은 앞 세 경로와 조합이 계속되는 동안 불필요한 종료 신호가 끼었는지도 확인한다.

```bash
d=$(mktemp -d .local/qt-mixed-XXXXXXXX)
cat > "$d/steps.json" <<'END'
[
  {"click":[110,50]}, {"key":"CTRL+A"}, {"preedit":"ㅎ"},
  {"compose":{"commit":"한","preedit":"ㅂ"}}, {"text":"빛"},
  {"click":[480,50]}, {"key":"F5"}
]
END
for mode in offscreen x11; do
  flags=()
  if [[ $mode == x11 ]]; then flags+=(--x11); fi
  bash research/env.sh qt -m research.qt_stage tests/fixtures/CommitPreview.qml "$d/$mode" \
    --size 640 240 --actions "$d/steps.json" "${flags[@]}"
done
```

글자 하나를 선택해 일부를 고칠 때는 최초 선택만 사라진 상태와 이미 새 글자를 확정한 상태를 분리한다. 조합을 취소한 다음 앞서 확정한 부분이 남는지 본다. 다른 칸까지 고친 뒤에는 한 번 취소와 재실행도 확인한다. 이 시험의 합성 이벤트에는 주변 글자 교체 범위나 스타일 속성이 없고, 특정 운영체제 입력기가 실제로 내보내는 사건 순서를 재현했다고 가정하지 않는다.

## 한 글자가 보이는가

[Qt Text의 truncated](https://doc.qt.io/qt-6/qml-qtquick-text.html#truncated-prop)는 줄 수 제한이나 말줄임으로 잘린 경우를 가리킨다. [Item의 clip](https://doc.qt.io/qt-6/qml-qtquick-item.html#clip-prop)은 본인과 자식의 그림을 경계에서 자른다. 폭과 문자열이 정상이어도 위에 놓인 사각형이 가릴 수 있다.

[한글 대조 창](../tests/fixtures/KoreanLabel.qml)에서 ‘한가람’과 ‘한가’가 다른 부분은 391픽셀이었다. 흰 바탕, Noto Sans CJK KR 32px, 220×72 소프트웨어 창에서의 결과다. 아래의 수는 이 끝 글자 영역에서만 센다.

| 조건 | 온전한 ‘람’과 일치 | 아래 글자를 투명하게 하면 변화 |
| --- | ---: | ---: |
| 정상 | 391 | 391 |
| 폭만 59로 축소 | 391 | 391 |
| 폭 59에서 자름 | 0 | 0 |
| 부모가 자름 또는 흰 칸으로 덮음 | 0 | 0 |
| 일부 덮음 | 247 | 247 |
| 위에 같은 글자를 다시 그림 | 391 | 0 |

부모가 자를 때와 흰 칸이 덮을 때는 마지막 글자를 소스에서 지운 것과 창 전체의 픽셀이 같았다. 폭 59는 글자가 차지하는 88.3125보다 작지만 자를 때와 그대로 그릴 때 `truncated`는 모두 거짓이었다. 위에서 같은 글자를 다시 그렸을 때에는 아래 글자를 가려도 끝 글자가 보였다. 그 글자에 연결된 **문자열**을 ‘한가온’으로 바꾸자 위쪽 그림까지 바뀌었다. 글자가 그 자리에 보이는지, 어느 항목이 그렸는지, 어떤 값으로 갱신되는지를 구분한다. 픽셀 수를 가독성 점수로 환산하지 않는다.

[검사 도구](qt_letters.py)는 위 실행 예시의 offscreen 결과에서 13번째 입력까지 새로 재생한다. 매 단계 관객 창과 마지막 대상 창의 원래 지문이 맞아야 진행한다. `--substitute`를 생략하면 그 글자 항목의 불투명도를 0으로 바꾼다. 기준 글자가 둘 이상이면 `query(win)`으로 확인한 `--path 0 1 0` 같은 자식 순번이 필요하다.

```bash
bash research/env.sh qt -m unittest -v tests.qt_letters_test
bash research/env.sh qt -m research.qt_letters tests/fixtures/TwoWindows.qml \
  "$d/offscreen" 13 output '5 한글' --substitute '5 한가'
```

이 예시의 `pixels`는 창 전체에서 1,668, 바뀐 범위는 좌상단 (349, 152)부터 우하단 (407, 215) 미만이다. `sameGeometry`는 수집한 Text 항목들의 사각형 일치만 가리킨다. 같은 값이 다른 그림에도 연결되거나 배치가 바뀌면 한 글자만의 차이로 해석할 수 없다. 애니메이션·입력 커서가 움직이거나 Canvas로 직접 그린 글자는 이 검사만으로 확인할 수 없다.

**검사한 창에서는 행동 시험을 이어가지 않는다.** [QML 속성에 정적 값을 쓰면 기존 연결이 끊길 수 있다](https://doc.qt.io/qt-6/qtqml-syntax-propertybinding.html#creating-property-bindings-from-javascript). `test_equal_pixels_after_probe_do_not_restore_the_binding`에서 검사 후 원래 글자와 픽셀을 복구한 창은 다음 이름으로 바뀌지 않았고, 처음부터 손대지 않은 창에서는 바뀌었다. CLI는 검사에 쓴 창을 닫고 납품 파일과 원래 PNG는 유지한다.

## 같은 이름인데 오자보다 많은 픽셀이 달라졌다

‘이현 → 서도윤 → 이현’을 거쳐 첫 장과 비교했다. [짧은 두 창 예시](../tests/fixtures/ReturnLabel.qml)에서 행사명과 소속은 고정했다. 다시 검게 가렸다가 연 뒤 이번에는 소속만 ‘모퉁이책방 → 모퉁이책상’으로 바꿨다. `Text.text`와 화면을 별도로 비교했다.

| 바꾼 것 | 다른 픽셀 수 | 차이가 난 직사각형 | R·G·B의 채널별 최대 차이 |
|---|---:|---|---|
| 원래 이름으로 복귀 | 1,474 | (51,180)부터 (298,321) 미만 | 19·17·16 |
| 소속 끝 글자의 첫 자음 | 536 | (220,369)부터 (256,414) 미만 | 232·149·133 |

**전체에서 1,474픽셀 차이를 허용하면 소속을 틀린 경우도 통과한다.** 차이가 작은 경우에도 원문과 위치를 읽고 글자를 구분하는 획을 확인한다. 이 표의 밝기 차이를 다른 장면의 허용치로 쓰지도 않는다.

- 같은 프로그램 안에서 창만 닫고 새로 열면 둘째 창의 첫 장이 앞서 돌아온 ‘이현’과 이미 같았다. 둘째 창 안에서는 왕복 차이가 0이었다. 첫 실행에서 생기는 차이를 보려면 프로그램도 새로 연다. 반대로 같은 세션에서 사용자에게 남는 차이를 물을 때는 세션을 유지한다.
- 원래 모형에서 제목, 소속, 그림, 행사 표식, 진행 창 축소판을 넣고 뺀 32개 조합을 시험했다. 제목을 넣은 16개에서만 위와 같은 차이가 났다. 제목과 이름만 둔 대조에서 ‘한 칸의 도시’를 ‘한칸의도시’로 바꿔도 차이가 사라졌다. 앞 장의 구성과 그리는 순서까지 재현해야 한다. 어떤 내부 상태 때문인지는 확정하지 않았다.
- [Qt의 텍스트 설정](https://doc.qt.io/qt-6/qml-qtquick-text.html#font.hintingPreference-prop)은 힌팅을 플랫폼별 지원이 다른 요청으로 설명한다. `NativeRendering`과 `PreferFullHinting`을 이 예시에서 함께 지정했다. [별도 레이어](https://doc.qt.io/qt-6/qml-qtquick-item.html#layer-enabled-prop)는 한 항목을 따로 그린다. 출력이 같아도 교체 알림이 늘 수 있다.

| 첫 창 조건 | 복귀 차이 | 관객 창 교체 수 |
|---|---:|---:|
| normal · 기본 | 1,474 | 8 |
| alone · 제목 숨김 | 0 | 8 |
| later · 제목을 이름보다 나중에 그림 | 0 | 8 |
| name · 이름만 힌팅 지정 | 1,456 | 8 |
| both · 이름과 제목에 지정 | 0 | 8 |
| layer · 이름에 별도 레이어 | 0 | 12 |

Qt 6.12.1 소프트웨어, Noto Sans CJK KR, 배율 1, offscreen과 전용 Xvfb의 xcb에서 각각 새 프로세스로 시험했다. 조건별 아홉 시점이 양쪽에서 같았고 offscreen에서 중간 장 감시를 끄고 실행해도 같았다. 여섯 조건 모두 소속 오자는 536픽셀 차이였다. 레이어를 켠 경우 이름이 바뀐 네 번에 같은 장을 두 번씩 보고했다. 동작 수나 사람이 본 횟수를 교체 수에서 추론하지 않는다. 사람 눈에 어떤 쪽이 나은지는 미확인이다.

[실행 시험](../tests/qt_return_test.py)은 이 환경에서 위의 두 반례가 드러나는지 확인한다. 다른 버전이나 글꼴에서 통과하지 않으면 각각의 결과를 다시 읽는다. 마지막 명령으로 만든 폴더에서 `00-output.png`와 `02-output.png`, `04-output.png`와 `05-output.png`를 대조한다.

```bash
set -eu
bash research/env.sh qt -m unittest -v tests.qt_return_test
bash research/env.sh qt -m tests.qt_return_test normal normal
d=$(mktemp -d .local/letters-XXXXXXXX)
printf '%s\n' '[{"key":"B"},{"key":"A"},{"key":"K"},{"key":"K"},{"key":"C"},{"key":"D"},{"key":"B"},{"key":"A"}]' > "$d/keys.json"
for mode in normal alone later name both layer; do
    sed "s/mode: \"normal\"/mode: \"$mode\"/" tests/fixtures/ReturnLabel.qml > "$d/$mode.qml"
    bash research/env.sh qt -m research.qt_stage "$d/$mode.qml" "$d/$mode" --actions "$d/keys.json" --delay 90 --x11
done
printf '%s\n' "$d"
```

## 같은 자리를 연달아 누르기

빠른 두 클릭으로 다음 일을 할 수도 있고 같은 일을 실수로 두 번 할 수도 있다. 먼저 누른 위치를 고정한다. 첫 클릭 뒤 다른 대상을 명시적으로 고른 경우에는 두 번째 클릭이 그 대상으로 가야 하는지도 따로 본다. 키보드만 쓸 때, 두 번째만 단축키로 바꿀 때, 같은 버튼 안에서 포인터를 옮길 때를 대조한다. 버튼을 누른 채 단축키로 선택을 바꾸거나 버튼 밖에서 놓을 때는 손을 뗀 뒤 실제로 남은 그림을 확인한다.

[입력 재생](qt_cadence.py)은 두 클릭 사이에 정지 PNG를 저장하지 않는다. `--gap`은 조작을 보낸 뒤 이벤트 루프에서 기다릴 시간이다. `dispatch`는 실행 함수가 조작을 시작하기 직전의 경과 시간이다. `--events`에서 `ms`는 진행 창에서 관찰한 시각, `stamp`는 그 이벤트가 가진 시간표시다. 각각 첫 항목과의 차이를 본다. 키는 창까지 전달된 단축키 검사·눌림·해제만 보인다. `--watch`에서는 관객 창의 중간 교체도 읽는다. 기본 실행은 둘 다 끈다. 두 종류 관찰을 켠 상태에서 결과가 달라지는지 새 창과 비교한다. `--stamp-gap`은 offscreen 클릭 두 개에서만 첫 눌림과 다음 눌림의 시간표시 차이를 지정한다.

[세 칸짜리 창](../tests/fixtures/ClickCounter.qml)의 가운데를 두 번 눌러 보자. 좌표는 진행 창의 좌상단 기준이다. 반복할 때마다 새 폴더를 쓴다.

```bash
d=$(mktemp -d .local/input-XXXXXXXX)
printf '%s\n' '[{"click":[450,310]},{"click":[450,310]}]' > "$d/two.json"
run_click_pair() {
  local trial=$1
  shift
  bash research/env.sh qt -m research.qt_cadence tests/fixtures/ClickCounter.qml \
    "$d/$trial" "$d/two.json" --size 900 620 "$@"
}
run_click_pair quiet
run_click_pair default --events --watch
run_click_pair timed --events --watch --stamp-gap 50
run_click_pair x11 --events --watch --x11
run_click_pair slower --events --watch --x11 --gap 585
bash research/env.sh qt -m unittest tests.qt_cadence_test
```

### 두 종류의 시간

아래 값은 Qt 6.12.1, 1배율 소프트웨어, 같은 클릭 처리기를 둔 초기 시험 창에서 각 한 번 관찰했다. [더블클릭 한계](https://doc.qt.io/qt-6/qstylehints.html#mouseDoubleClickInterval-prop)는 두 환경 모두 400ms였다. 두 번째로 누른 순간까지의 간격을 반올림했다.

| 입력 | 요청 대기 | 관찰 간격 | 이벤트 간격 | 창에서 더블클릭 | 일반 클릭 처리 수 |
| --- | ---: | ---: | ---: | --- | ---: |
| QTest 기본 | 50 | 53 | 502 | 없음 | 2 |
| 전용 X11 | 50 | 53 | 54 | 있음 | 1 |
| QTest 시간표시 50 | 50 | 53 | 50 | 있음 | 1 |
| QTest 시간표시 585 | 50 | 49 | 585 | 없음 | 2 |
| QTest 시간표시 50 | 585 | 597 | 50 | 있음 | 1 |

[QTest의 QWindow 구현](https://github.com/qt/qtbase/blob/v6.12.1/src/testlib/qtestmouse.h#L44-L63)은 합성 시계를 쓴다. 기본 입력은 [버튼 해제 뒤 500ms를 더한다](https://github.com/qt/qtbase/blob/v6.12.1/src/testlib/qtestmouse.h#L103-L119). 실제로 잠깐 기다렸다가 두 번째를 누르는 것만으로 더블클릭 조건을 재현하기 어렵다. [각각의 누름과 해제에서 시간을 지정](https://doc.qt.io/qt-6/qtest.html#mouseRelease-1)하고 같은 좌표와 창에서 전용 X11 결과도 확인한다. 앱의 타이머와 이벤트 시간표시는 별개로 움직일 수 있다.

### 두 번째 클릭이 빠지는 경우

입력 파일의 두 X좌표를 150, 450, 750으로 함께 바꾸어 [시험](../tests/qt_cadence_test.py)했다. 각 칸에서 같은 자리를 두 번 누른다. 시간표시 50ms인 QTest와 전용 X11에서 모두 창에는 더블클릭이 한 번 왔다. 그림에 표시한 값은 일반 클릭 처리 수와 더블클릭 처리 수다.

| MouseArea 연결 | 일반 클릭 | 더블클릭 |
| --- | ---: | ---: |
| 왼쪽, 일반 클릭만 | 2 | 0 |
| 가운데, 더블클릭 수락 | 1 | 1 |
| 오른쪽, 더블클릭 거부 | 1 | 1 |

[MouseArea 설명](https://doc.qt.io/qt-6/qml-qtquick-mousearea.html#doubleClicked-signal)을 읽으면 오른쪽에서 두 번째 일반 클릭이 올 것으로 기대할 수 있다. 이 버전의 [더블클릭 처리](https://github.com/qt/qtdeclarative/blob/v6.12.1/src/quick/items/qquickmousearea.cpp#L795-L815)는 버튼이 눌린 상태에서 연결된 처리기 유무도 본다. [놓을 때 일반 클릭 신호를 내는 조건](https://github.com/qt/qtdeclarative/blob/v6.12.1/src/quick/items/qquickmousearea.cpp#L1284-L1297)에서 그 결과를 쓴다. `accepted = false`만으로 새 요청을 받았다고 판단하지 않는다. 이 예는 같은 자리에서의 MouseArea 한 개에 한정한다. 다른 컨트롤이나 앱의 시간 제한, 실제 기기의 입력은 다시 검증한다.

조작 파일은 `click`, `move`, `key`, `wait`에 더해 짝지은 `press`와 `release`를 받는다. 예를 들어 `[{"press":[90,54]},{"key":"F8"},{"release":[90,54]}]`는 [두 창 시험](../tests/fixtures/TwoWindows.qml)에서 눌러 둔 상태와 단축키의 교차를 본다. `wait`는 지정한 시간만 기다린다. 마지막 조작 뒤에는 정지 장을 더 기다린다. 시간이 더 걸리는 앱이라면 마지막에 별도 대기를 넣는다. 조작 사이의 수고나 사람이 의도한 반복인지 여부는 이 도구로 확인할 수 없다.

### 같은 좌표에서 달라진 수신자

두 번째 눌림이 같은 대상에 도착했는지와 창에 더블클릭 이벤트가 왔는지는 다르다. 위 세 칸의 y를 310으로 고정하고 이 환경의 `distance` 5, `interval` 400을 기록했다. QTest 시간표시 50ms에서 x 299→300과 300→299 모두 창에는 더블클릭이 왔다. 299에서 300으로 넘어가면 일반 1회·더블 1회였고, 역순은 일반 2회였다. 297→302의 5px에서는 창 더블클릭이 있었고 296→302의 6px에서는 없었다. 같은 점 399ms에는 있었고 400ms에는 없었다. 다른 환경의 경계는 그 환경에서 다시 잰다.

[겹친 두 대상](../tests/fixtures/ClickSwap.qml)은 첫 클릭 직후 같은 자리에 다른 버튼을 놓는다. F4를 먼저 누를 때만 이 동작을 켠다. 마지막 F6에서 누가 어떤 신호를 받았는지 공개한다. A와 B는 각 버튼, 1은 일반 클릭, 2는 더블클릭이다. 두 번 누르는 사이에 앱 내부 상태나 버튼을 조회하지 않았다.

| 첫 클릭 후 | 두 번째까지 관객이 본 변화 | F6 결과 |
| --- | --- | --- |
| A 유지 | 1 → 12 | A1A2 |
| B로 교체 | 1 → 12 | A1B2 |

독립 모형은 offscreen에서 같은 두 좌표, 상대 시간표시와 창 이벤트 순서, 두 창의 전후와 교체 도중 PNG 6장이 모두 같았다. [재현 검사](../tests/qt_cadence_test.py)는 이를 QTest와 전용 X11에서 다시 대조한다. X11에서는 창에 들어온 두 번의 누름과 더블클릭을 확인하고, 원래와 교체한 경우의 두 관객 장이 각각 일치한 뒤 마지막 한 장만 달라지는지 확인했다. 실제 제품에서는 수신자별 결과를 구별하는 후속 동작을 고르거나 별도 실행에서 해당 동작을 기록한다. 어떤 명령을 받은 것인지 끝까지 구분하지 못하면 미확인으로 남긴다.

## 문구가 같을 때 실행 취소는 누구의 것일까

[작은 접수대](../tests/fixtures/DeskHistory.qml)에서 직원이 좌석을 바꾸면 안내 창에 손님의 이름과 배정이 즉시 반영된다. Mina는 Desk 2, Owen은 Desk 24, Nora는 Desk 2, Leon은 Desk 18이다. Ella는 아직 자리가 없다.

Mina에게 숫자 4를 입력하고 Owen을 누른다. 직원 창도 안내 창도 아래 네 가지 구현이 같은 그림을 보인다. **Owen의 칸에서 Ctrl+Z**를 누른다. 칸을 재사용한 첫 구현만 Mina의 원래 자리인 Desk 2를 Owen에게 적어 버린다. 새 자리 숫자 8까지 입력한 뒤 한 번 취소해도 두 자리 48이 함께 사라졌다. 다시 실행하면 모두 248이어서 마지막 그림만 비교하면 놓친다.

| 손님을 바꿀 때 | Owen에서 취소 | Mina의 값을 지우고 빈 Ella에서 취소 | Mina에 4를 붙이고 Leon을 거쳐 Mina에서 취소 |
|---|---|---|---|
| 같은 칸에 새 값 대입 | 2 | 2 | 24 |
| 빈 값 대입 후 새 값 대입 | 24 | 2 | 24 |
| 손님이 달라지면 입력칸 재생성 | 24 | 미배정 | 24 |
| 사람별로 칸 유지 | 24 | 미배정 | 2 |

표의 숫자는 Desk 뒤의 값이다. 새 칸을 만들면 돌아왔을 때 그 사람의 이전 취소 기록도 사라진다. 사람별로 보관한 안은 다섯 칸을 따로 유지했다. 고정 명단이므로 자리 번호로 손님을 구별할 수 있었다. 정렬되는 목록이나 수천 개의 항목에서 수명과 비용은 별도 설계가 필요하다.

[Qt TextInput의 canUndo와 canRedo](https://doc.qt.io/qt-6/qml-qtquick-textinput.html#canUndo-prop)는 가능한 동작을 알려 준다. [Qt 6.12.1의 setText](https://github.com/qt/qtdeclarative/blob/v6.12.1/src/quick/items/qquicktextinput.cpp#L120-L129)는 같은 문자열이면 바로 반환하고, 다른 값에서 호출하는 [internalSetText](https://github.com/qt/qtdeclarative/blob/v6.12.1/src/quick/items/qquicktextinput.cpp#L3601-L3612)는 이력을 지운다. 이 동작을 다른 버전이나 컨트롤에서 보장한다고 가정하지 않는다. 값을 대입한 순간과 사용자의 편집도 [textEdited 신호](https://doc.qt.io/qt-6/qml-qtquick-textinput.html#textEdited-signal)에서 구별한다.

```bash
bash research/env.sh qt -m unittest -v tests.qt_history_test
```

[시험](../tests/qt_history_test.py)은 Linux offscreen·Basic에서 QTest 클릭과 키를 보낸다. Mina에게 4를 붙이고 취소한 다음 같은 자리의 Nora에게서 다시 실행하는 순서도 포함한다. 재사용한 첫 구현에서만 Nora가 24로 바뀌었다. 같은 손님의 재선택과 다른 값의 Leon이 유지되는지, 원래 사람과 안내 창이 어떻게 남았는지 대조한다. 248의 첫 취소를 끝점으로 삼은 재실행은 도중에 창을 읽지 않고 관객 창 교체도 관찰하지 않는다. 앞의 실패를 그대로 재현해야 시험을 통과한다. 실제 입력기나 물리 키보드 시험은 아니다.
