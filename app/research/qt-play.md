# 검토자가 다음 조작을 고르는 Qt 두 창 시험

한 장에 보이는 인상을 묻는 [첫 관찰](firstlook.md)과는 별도로 **지금 맡은 일**을 제시한다. 진행용 창과 관객 창을 한 쌍으로 읽고 조작하기 전의 예상을 적는다. 각자 두 안을 마친 뒤에만 함께 평가한다. [모바일 웹에서 다음 탭을 고르는 절차](web-play.md)를 두 창에 맞췄다.

두 안을 써 본 순서와 끝에 다시 본 장의 순서를 나누어 조사할 때는 [재제시 절차](qt-revisit.md)를 배정 전에 정한다.

## 진행자

[두 창 환경](qt-windows.md)을 준비한다. 서로 다른 두 안은 같은 이름의 단일 `Main.qml`로 각각 `.local/duet/A/out/`, `.local/duet/B/out/`에 둔다. [교차 짝](repeat.md)이라면 `research.cross split`으로 준비한다. 외부 호출이 없고 출처가 화면에 드러나지 않는 검토한 작품만 쓴다. 각각 새 검토 폴더를 지정한다.

```bash
bash research/env.sh qt -m research.qt_play prepare .local/duet .local/iris .local/reed \
    --size 1120 720 --output 960 540 --delay 240 --goal '오늘의 이름을 무대에 띄워 보세요.'
```

이 예시의 크기와 질문은 맡길 일에 맞게 바꾼다. `준비 완료` 뒤 상속 없는 검토자에게 아래 명령과 본인 폴더 이름만 준다. 같은 질문과 중단 조건을 쓴다. 역할이 명확하더라도 어느 버튼을 누를지 미리 알려 주지 않는다. 폴더 이름은 1~32자 영문 소문자, 숫자, `_`와 `-`만 쓴다.

[진행 도구](qt_play.py)는 별도 Linux 로컬 소켓으로 각자의 명령을 받는다. 첫 순서를 추첨하고 다른 쪽에 반대로 배정한다. 각 안을 열 때마다 새 프로세스, 설정 폴더, 소프트웨어 offscreen 창을 쓴다. 검토자가 읽는 동안에도 해당 작품의 타이머가 움직인다. 작품마다 최대 60회, 20분간 입력이 없으면 그 검토를 중단한다. 다른 폴더에 접근하지 않는 협조적 검토를 전제한다. 응답이 끊기면 이력을 먼저 확인한다. 이미 실행한 입력을 다시 누르거나 미완료를 성공으로 세지 않는다.

## 검토자용 예시

아래는 도구 사용법이다. 좌표·답·조작은 예시일 뿐이다. `app/`에서 명령이 알려 준 **본인 폴더의 두 PNG**를 매번 직접 보고 다음 한 번을 고른다.

```bash
python3 -B -m research.qt_play start .local/iris
python3 -B -m research.qt_play click .local/iris 92 60 --why '진행표에서 이름을 고르면 다음 장이 준비될 것 같다'
python3 -B -m research.qt_play key .local/iris CTRL+A --why '입력 중인 한 줄을 선택할 것 같다'
python3 -B -m research.qt_play text .local/iris '가을' --why '선택한 글자를 바꾸되 무대는 유지될 것 같다'
python3 -B -m research.qt_play wait .local/iris 500 --why '잠깐 뜬 안내가 사라질 것 같다'
python3 -B -m research.qt_play finish .local/iris --why '어디서 어떤 결과를 확인했고 무엇을 끝내지 못했는지 적는다'
```

- `editor`가 진행용, `output`이 관객용이다. 입력은 진행 창에만 준다. `move x y`는 마우스 이동이다. `key`는 대문자 한 글자, 숫자, F1~F12, ENTER, ESC, SPACE, TAB, LEFT, RIGHT, UP, DOWN, HOME, END, PAGEUP, PAGEDOWN, BACKSPACE, DELETE와 Ctrl·Shift 조합을 받는다. 예를 들어 `CTRL+SHIFT+LEFT`다. 한글은 입력 중인 칸에 `text '확정할 글'`을 쓴다. `preedit '조합 중인 글'`과 `preedit ''`는 합성 조합과 해제다.
- `직전 변화`는 의도를 적은 다음, 입력을 실제로 보내기 직전에 그림이 바뀌어 있던 경우다. 이 그림은 입력 뒤에야 보인다. `관찰`은 해당 입력 뒤의 결과다. 편집창과 무대의 변화를 구별한다.
- `finish` 다음에는 `start`로 다른 안을 열어 같은 일을 한다. 두 번의 `finish` 뒤에만 `python3 -B -m research.qt_play prefer .local/iris first --why '선택한 근거와 비용'`처럼 선택한다. `first`, `second`, `tie`, `unknown` 중 하나다. 한쪽에서 실질적인 입력을 전혀 보내지 못했으면 그 이유를 적고 `unknown`을 쓴다.

## 진행자 대조

```bash
python3 -B -m research.qt_play compare .local/duet .local/iris .local/reed
bash research/env.sh qt -m unittest -v tests.qt_play_test
```

[검사](qt_record.py)는 배정 문구·버전·크기·원본, 직전 두 창과 사전 기록, 공개 화면 목록, 중간 장과 최종 관찰, 선택 당시에 있던 이력의 지문을 대조한다. 마감한 뒤 각 순서의 원래 선택과 작품으로 환산한 결과를 함께 본다. 양쪽 모두 첫 안을 골랐다면 서로 다른 작품이다. 같은 작품만 두 번 썼거나 한 사람이라도 두 안에서 같은 경로로 같은 그림들만 본 경우에는 공동 우세를 보류한다.

- `delay`는 양쪽 배정 기록에서 대조한 입력 후 대기 설정이다. 단위는 ms다. 검토자가 따로 요청한 `wait`에는 그 요청값만 쓰고, 입력 대상이 없어 전달하지 못했을 때는 추가로 기다리지 않는다. 비교 결과에서 대기 설정이 빠져 재생 조건을 읽지 못했던 경우를 기본값과 다른 260ms로 검증했다.
- `attempts`에는 대기와 포인터 이동도 들어간다. `controls`는 클릭과 키, 전달한 입력기 명령이다. 실행 결과를 뜻하지 않는다. `noInputTarget`은 글자를 보낼 대상이 없었다는 뜻이다. 시험용 두 창에서 ESC는 같은 명령이라도 초점에 따라 출력이 그대로이거나 첫 장으로 돌아갔다.
- `changedBefore`는 사전 기록과 입력 직전 그림 사이의 차이다. 어느 창이 바뀌었는지 따로 집계한다. 시험에서 편집 창의 2×36 영역만 변한 예도 있었다. 같은 상태를 보고 행동한 것인지 중요한 차이인지 원본을 대조한다. 판정에 영향을 주면 그 예측은 미확인으로 둔다.
- `intermediate`는 두 끝 장과 다른 관객 창 교체다. 실제로 검토자에게 보여 준 것은 조작 전후의 정지 화면이다. 잠깐 달라진 640×360 그림에서 229,869픽셀이 바뀌었어도 그 장을 보았다고 할 수 없다. `missed`가 있으면 그 구간의 온전한 관찰을 주장하지 않는다. 진행 창의 모든 중간 장을 기록하지 않는다.
- `.local/.qt-play/이름/`의 순번별 `jsonl`, 중간 PNG와 실행 메시지를 확인한다. 대기 시간, AI가 명령과 메모를 쓰는 시간, 저장 비용과 재시도는 사람의 반응 시간이 아니다. 미완료·전달 실패와 최종 선호를 분리하고, 예측이 맞았는지는 실제 두 그림과 고른 자리에서 확인한다. 이 조건에서 같은 질문을 했다는 기록만으로 독립성이나 실제 사용자의 선호를 보장할 수 없다.
