# 한 칸의 도시에서 이름이 바뀌는 순간

[의뢰](../runs/0012/frozen/brief/request.md) · [익명 검토](../runs/0012/review.md) · [판정](../runs/0012/result.md)

**영상이 끝났다. 마이크는 아직 넘어가지 않았다.** 진행자는 서도연을 준비했지만 관객에게 먼저 돌아와야 할 이름은 서도윤이다. 가리기 전 내용, 입력 중인 문구와 다음에 내보낼 순서를 구분한다. 진행 화면에서 이름 끝 글자와 소속 한 줄을 확인하고 실제 관객 창도 대조한다.

## 같은 조건에서 다시 보기

저장소의 `app/`에서 [Qt Quick 6.12.1](README.md#linux-qt-quick-앱-조작)과 [전용 X 서버](qt-windows.md#실행)를 준비한다. Noto Sans CJK KR, DPR 1, 소프트웨어 렌더링과 Basic 스타일이다. 운영체제·글꼴·Qt 버전이 바뀌면 같은 글자도 다른 그림이 될 수 있다. 차이가 난 곳은 직접 확인하고 기준 지문을 보존한다. 네 개의 검토된 단일 QML만 사용한다. 원본 경로는 `runs/0012/{before,after}/out/{01,02}/Main.qml`이다. 아래는 Bash 예시다.

```bash
set -eu
ulimit -c 0
python3 -B -m unittest tests.test_forum
python3 -B -m research.cases.forum
d=$(mktemp -d .local/forum-XXXXXXXX)
src=runs/0012/before/out/01/Main.qml
bash research/env.sh qt -m research.cases.forum_play "$src" "$d/small" --route 2pb4rk
bash research/env.sh qt -m research.cases.forum_play "$src" "$d/large" --route 4xnyopb2rk4k --wide --x11
```

작은 실행의 `05-editor.png`와 `05-output.png`에서 현재·준비를 대조한다. `06-output.png`에서 실제로 바뀐 것을 본다. 큰 실행에서는 고쳐서 내보낸 서도영과 골목문화연구소 기획실이 가림을 풀 때, 다른 사람을 거쳐 돌아올 때에도 남아 있어야 한다.

## 무엇이 새어 나오는가

[출력 모형](cases/forum.py)은 진행표에서 관객이 보아야 할 이름과 소속을 계산한다. 번호를 지정하기 전 자동 준비 대상을 가정해 채점하지 않는다. 다음 규약은 재생기를 위한 약속이다. 실제 제품의 단축키와 좌표는 [제출 파일별로](cases/forum_play.py) 확인했다.

| 기호 | 동작 |
|---|---|
| 1~5 | 순서표에서 해당 사람을 클릭한다. |
| x, y | 준비된 이름 또는 소속을 클릭해 전체 선택하고 지운다. |
| n, o | 1번은 이현우와 모퉁이 독립책방, 4번은 서도영과 골목문화연구소 기획실로 바꾼다. |
| b, r | 검게 가리고 직전의 장을 되살린다. |
| p, k | 마우스나 키로 실제 교대한다. |

정상과 한 번에 한 종류씩 잘못 동작하도록 만든 모형 18개를 같은 14경로에서 대조했다. 13경로까지는 **다른 사람을 정정할 때만 새는 경우**와 **직전의 정정본을 복원할 때만 첫 명단을 쓰는 경우**를 못 찾았다. `4xnyopb2rk4k`로 다른 사람을 고치고, 고친 사람을 가렸다가 다른 준비가 있는 상태에서 복원한다. 경로마다 틀린 단계의 위치를 적으면 19개 서명이 갈린다. 마지막 화면끼리만 대조하면 12종을 놓친다. 복합 오류나 지금껏 모른 오류까지 찾는다는 보장은 없다.

## 실제 창과 대조하기

```bash
python3 -B -m research.cases.forum_series "$src" "$d/set" --workers 2
python3 -B -m research.cases.forum_audit "$src" "$d/set"
bash research/env.sh qt -m research.cases.forum_views "$src" "$d/set" "$d/views"
```

[전체 실행](cases/forum_series.py)은 한 번에 한 작품이다. 열네 경로에 이름만 고치거나 소속만 고치는 두 동작열을 더한다. 진행 창 두 크기와 두 입력 방식, 교체 관찰을 켜고 끈 대조까지 총 128번 새로 연다. 숫자 하나가 클릭 하나여도 `x` 하나에는 클릭·전체 선택·삭제 세 동작이 든다. [입력별 대조](cases/forum_frames.py)에서 실제 동작과 크기, 시점별 두 장의 내용과 관객 창의 중간 교체를 다시 읽는다.

- [관객 자료](cases/forum_cards.json)는 납품 파일의 SHA-256별로 구분한다. 각자 다섯 사람과 정정한 장 네 종류를 실제로 읽은 다음에만 같은 지문을 그 이름으로 대조했다. `1n`과 `1o`는 각각 이름, 소속만 바꾼 장이다. `1+`와 `4+`는 둘 다 바꾼 장이다. 검정은 불투명한 960×540 검정 픽셀로 따로 계산한다.
- [검산](cases/forum_audit.py)에서 관찰 누락, 전환 중 다른 장, 새 장에서 예전 장으로 다시 바뀐 경우와 전환을 설명할 마지막 교체가 없었던 경우를 구별한다. 시점 사이에 관찰할 수 없던 현상까지 없었다고 보장할 수 없다. 관찰을 끈 실행은 조작 직후에 찍은 화면만 대조한다. 진행 창의 편집 커서처럼 시계에 따라 바뀌는 부분을 따로 본다.

- [대표 장면 추출](cases/forum_views.py)은 작은 창의 `2pb4rk`에서 01~07, 큰 창의 `4k4xnyok2p4p`에서 08과 09를 고른다. 10과 11은 04와 07의 가로세로를 반으로 줄인다. [글자 검사](qt-windows.md#한-글자가-보이는가)는 별도 실행에서 한다. 이름의 마지막 모음이 달라질 때 실제 그림까지 달라지는지 본다.

```bash
bash research/env.sh qt -m research.qt_letters "$src" "$d/small" 2 output 서도윤 --substitute 서도연
```

## 실제로 글자가 비어 보이는가

정규 입력에서 현재 발표자의 두 칸을 따로 지우고 전환해도 빈 장이 보이지 않았다. 구현 검토자 둘은 별개로 **눈에 보이는 글자 없이 기호 하나만 확정한 경우**를 찾아냈다. [Unicode 17.0 §23.4](https://www.unicode.org/versions/Unicode17.0.0/core-spec/chapter-23/)에서 변형 선택자는 앞 글자의 모양을 지정한다. [문자 속성표](https://www.unicode.org/Public/17.0.0/ucd/PropList.txt)의 U+180B, U+FE0F, U+E0100은 모두 이런 기호다. [기본 표시 속성](https://www.unicode.org/Public/17.0.0/ucd/DerivedCoreProperties.txt)에는 세 기호가 모두 `Default_Ignorable_Code_Point`로 분류된다. 이 자료만으로 특정 앱의 실제 글자 표시를 확정할 수 없다.

```bash
bash research/env.sh qt -m research.cases.forum_blank "$src" "$d/lone" name 180b
bash research/env.sh qt -m research.qt_letters "$src" "$d/lone" 5 output $'\u180b'
bash research/env.sh qt -m research.cases.forum_blank "$src" "$d/good" name visible
bash research/env.sh qt -m research.qt_letters "$src" "$d/good" 5 output 이현우
bash research/env.sh qt -m research.cases.forum_blank "$src" "$d/org" organization e0100 --wide --x11 --mouse
```

[한 칸씩 바꾸는 시험](cases/forum_blank.py)은 1번을 고른 뒤 해당 칸 전체를 선택하고 Backspace 또는 합성 확정 한 번, F5 또는 송출 클릭 한 번을 보낸다. 04번 출력과 05번 출력을 보고, 05번에서 바꾼 글자 한 개만 가려 본 별도 창의 픽셀 차이를 대조한다. `--wide`·`--x11`·`--mouse`는 각각 독립 선택이다. `qt_letters`는 offscreen 결과를 기준으로만 쓴다.

| 두 칸을 따로 시험한 값 | 4작품 × 2칸 × 2크기 × 2환경 × 2송출 | 관객 장 |
|---|---|---|
| `empty`·`spaces`·`filler` | 192 | 삭제, 스페이스 세 개, U+3164에서 원문 유지 |
| `visible` | 64 | 전부 정정한 이름 또는 소속 |
| `180b`·`e0100` | 128 | 전부 해당 문구가 비어 보임 |
| `fe0f` | 64 | 한 작품에서 16회 해당 문구가 사라지고 세 작품은 원문 유지 |

총 448회다. 같은 작품·칸·값에서 나머지 세 조건을 어떻게 조합해도 관객 장의 지문이 같았다. 작은 창의 offscreen 키 입력에서 원문과 다른 모든 경우를 골라 26번 독립 실행하고, 동일한 관객 창임을 확인한 뒤 해당 문구의 불투명도만 0으로 바꿨다. 18번은 차이 0픽셀이고, 한글이 있는 8번은 이름 26,939~32,033픽셀, 소속 4,232~6,455픽셀이 바뀌었다. 모두 글자 영역의 위치와 크기가 유지됐다. 첫 집계 시 한글 정정본의 짧은 식별자를 지문과 직접 비교해 검사가 멈췄다. 등록해 둔 식별자를 원래 지문으로 찾아 대조하고 448개를 모두 다시 검산했다.

일반 공백과 변형 선택자의 작동은 달랐다. 기호만 있는 문구를 막기 위해 올바른 사람 이름 안의 기호를 일괄 삭제하면 글자 자체가 달라질 수 있다. 입력 원문과 실제 표시 결과를 함께 확인한다. 이 결과로 현장 발생률, 실제 한글 입력기, 다른 글꼴의 처리까지 알 수 없다.

## 조합 중인 글자와 연속 입력

[추가 진단](cases/forum_probes.py)은 납품 파일에 맞는 입력만 출력한다. 단계별로 이미지를 찍을 때는 `qt_stage`, 두 클릭 사이에 촬영을 빼고 간격을 줄일 때는 `qt_cadence`로 나눴다. 두 갈래의 시험에 사용한 200개 입력 목록과 공개 코드가 생성한 목록을 대조했다.

```bash
python3 -B -m research.cases.forum_probes "$src" compose > "$d/im.json"
bash research/env.sh qt -m research.qt_stage "$src" "$d/im" --actions "$d/im.json" --delay 240
python3 -B -m research.cases.forum_probes "$src" chosen > "$d/take.json"
bash research/env.sh qt -m research.qt_cadence "$src" "$d/fast" "$d/take.json" --gap 70 --x11 --watch --events
bash research/env.sh qt -m research.qt_cadence "$src" "$d/quiet" "$d/take.json" --gap 70 --x11
```

- `compose`, `tab`, `focus`는 ‘우’를 확정하기 전 먼저 내보내거나 초점을 바꾼 뒤 보낸다. `blank`는 공백 시도 후 다시 정정한다. `long`, `wideorg`는 긴 이름과 소속을 따로 넣는다. `stretch`는 가림과 복귀 전후에 두 크기를 오간다. 이 7가지는 작은 창과 `--wide`, 두 입력 환경에서 작품별로 총 28번 실행했다. `qt_stage`에서 큰 창을 시작하려면 `--size 1360 820`을 지정한다.
- 아래 연속 입력은 작은 창 전용이다. QTest 기본 시계와 전용 X11에서 각각 중간 교체와 입력 이벤트 기록을 모두 켜고 끈다. 관찰을 끈 대조에서도 시작과 마지막에는 창을 읽는다. [누른 시간과 Qt가 받은 시간](qt-windows.md#두-종류의-시간)은 따로 확인한다.
- `take`·`mask`·`shortcut`은 송출 두 번, 가리기 두 번, 송출 키 두 번이다. 입력 사이 대기를 50·250·585ms로 요청했다. 클릭 두 종류는 offscreen에서 `--stamp-gap`도 같은 값으로 맞춘 경우를 추가했다.
- `inside`·`outside`·`after`는 안에서 놓기, 밖에서 놓기, 밖에서 놓고 다시 보내기다. `changed`·`keyduring`·`masked`는 누른 채 4번으로 바꾸거나 키로 내보내거나 가렸다가 다시 연다. 각 동작 사이 대기는 70ms다.
- `chosen`은 2번 송출 클릭, Ctrl+4, 같은 자리 클릭이다. `offset`은 마지막 클릭을 왼쪽 35px로 옮긴다. `chosenkey`와 `reselect`는 각각 마지막 또는 처음 송출만 F5다. 70·115·165·247·360ms를 요청했다. `chosen` 70ms는 앞의 누른 채 재선택을 검사할 때도 한 번 더 대조했다. 총 624실행에서 기록을 켜고 끈 312쌍의 최종 관객 장은 서로 같았다.

## 검토자가 직접 고른 길

[익명 입력 요약](../runs/0012/visits.json)은 같은 과제에서 반대 순서로 사용한 두 사람의 입력과 실제로 본 관객 장을 보존한다. 모두 AI 검토다. `12FAB`라면 A1과 B2의 비교, 평소 교대 F, A를 먼저 본 순서, 그중 B2에서의 동작이다. 처음 두 자리 숫자 중 A에는 첫째 숫자, B에는 둘째 숫자를 쓴다. O는 특정 장에서 한 번의 전환을 예측한 경우라 마지막 입력 하나만 결정했다. [재생기](cases/forum_visits.py)가 같은 질문 장면을 다시 만든 다음 그 입력을 보낸다. F와 R은 각각 교대와 정정의 실제 입력을 처음부터 전부 보낸다.

```bash
python3 -B -m research.archive 0012 --rebuild
bash research/env.sh qt -m research.cases.forum_visits runs/0012/pair/B/out/02/Main.qml "$d/pair" 12FAB --x11
```

배정과 선택은 [정지 화면](firstlook.md)과 [두 창 검토](qt-play.md)의 각 원본으로 대조했다. 두 번째 환경을 실행할 때 첫 환경에서 검토자가 읽거나 명령을 쓰느라 생기는 대기 시간은 복제하지 않았다. 한글 확정은 두 환경 모두 합성이다. 48경로씩 별도 실행한 두 환경 각각 359시점·180교체에서 관객 장이 일치했고, O의 질문 장면도 실제로 공개했던 진행 창과 일치했다. 같은 경로의 재생을 독립적인 제품 선호로 더하지 않는다.
