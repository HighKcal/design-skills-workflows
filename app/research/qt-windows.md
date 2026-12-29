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
- 조작은 `click`, `move`(진행 창 안의 좌표), `key`, `preedit`, `text`, `resize`(진행 창 크기), `wait`(ms) 중 하나씩, 최대 100개다. `wait` 외에는 입력 후 기본 200ms 동안 이벤트 루프를 돌린다. PNG를 쓰는 동안에는 다음 입력이 대기한다. 입력 사이의 시간이 일정하거나 사람이 이 속도로 읽는다는 뜻은 아니다.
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
