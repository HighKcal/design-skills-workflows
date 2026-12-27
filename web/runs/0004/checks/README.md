# W4 재현과 오류 구분

web/에서 [환경 준비](../../../research/README.md)를 마친 뒤 실행한다. 최초 검토는 [익명 기록](../review.md), 동결 입력과 제출 원본의 동일성은 [이력 검사](../../../research/history.py)로 확인한다. 파일이 열려도 화면에 실제로 어떤 사진과 글이 보이는지는 별도로 확인한다.

## 공개 자료만으로 확인하기

```bash
./with-env python3 -m research.history
C=runs/0004/checks
B=runs/0004/frozen/bench
./with-env node --test "$C"/*.test.mjs "$B"/decision.test.mjs "$B"/reference.test.mjs "$B"/download/test.mjs
./with-env node "$C/verdict.mjs"
./with-env node "$C/sensitivity.mjs"
./with-env python3 "$C/reading_order.py"
./with-env python3 -m research.replay 0004
```

이 회차의 검사 28건은 질문과 배정, 입력 사진의 픽셀, 파일 판독, 누락·중복과 판정의 경계를 포함한다. [verdict](verdict.mjs)는 서명이 맞는 검토 본문의 표와 JSON, [배정](schedule.mjs), 안의 대응을 대조하고 집계한다. [sensitivity](sensitivity.mjs)는 메모리에 있는 사본에서만 네 사이트의 파일 항목을 모두 통과로 가정한다. 네 쌍 각각의 판정과 최종 keep은 같다.

[순서와 답 묶음 검산](reading_order.py)은 사후 진단이다. 같은 첫 폭과 같은 제작쌍에서 제시 순서가 다른 두 대화를 묶고, 묶음별 확인이 같아도 동시에 확인한 수가 다른 반례를 비교한다. 배정 순번을 고르게 바꾼 가상 대조표도 확인한다. 기존 검토와 결정은 바꾸지 않는다.

또한 기술 항목과 과제를 모두 통과시키고 명료성의 동률 다섯 곳을 고정한 채 나머지 표가 두 안에 같은 확률로 나온다고 가정했다. 대화는 독립이고 각 대화의 두 판단도 독립이면 채택 조건을 채운 조합은 428,740/134,217,728이었다. 동률을 제외한 두 판단이 항상 같다면 954/65,536이었다. 두 판단의 관계를 어떻게 가정하느냐에 따라 규칙을 통과하는 조합의 비율도 달라진다. 실제 오판률과 유의확률은 알 수 없다.

재생은 [26개 장면](../../../research/check-views.mjs)마다 두 장씩, 기사 한 안에 7장·수업지 한 안에 6장씩 만든다. [촬영](capture.mjs) 직전과 직후에 사진 파일과 선택 상태를 대조한다. 비교용 네 페이지와 [첫 판독용 가림](../../../research/framing/exposures.mjs)은 별도 폴더에 둔다. 새 렌더링은 과거의 검토 화면과 다를 수 있다. 과거 pair와 views, 기기별 글꼴, 읽은 순서와 그때의 독립 응답을 새로 만드는 명령은 아니다.

## 직접 조작하고 내려받은 파일 대조

아래는 한 Bash에서 차례로 실행한다. 세 엔진을 합쳐 여러 분 걸린다. 경로별 표준 출력은 JSON Lines이며 진단은 표준 오류다. 느린 기기에서 중단된 구간은 별도 디렉터리에 다시 실행한다. 불완전한 경로와 결과 파일을 통과로 세지 않는다.

```bash
set -euo pipefail
mkdir -p work/0004
D=$(mktemp -d work/0004/repeat-XXXXXXXX)
C=runs/0004/checks
./with-env node "$C/audit.mjs" >"$D/main.jsonl"
./with-env node "$C/audit.mjs" --orders >"$D/orders.jsonl"
./with-env node "$C/report.mjs" "$D/main.jsonl" "$D/orders.jsonl" >"$D/summary.json"
cat "$D/summary.json"
```

- [matrix](matrix.mjs) 고정 경로에서 Chromium·Firefox·WebKit 각 128건, 총 384건이다. 1440·390·768·320의 일반 경로에 1440·390의 파일 열기, 키보드, 뒤로 가기와 390 모의 터치를 더했다. [기사](article-paths.mjs)의 확대·재선택과 [수업지](lesson-paths.mjs)의 역순 배정·메모·교체·재다운로드가 포함된다. `--orders`는 Chromium 390에서 서로 다른 사진 6×5를 네 도구에서 새 방문으로 한 번씩 연다. 전체는 **504경로**다.
- [report](report.mjs)가 경로 누락·중복을 검사하고 [수신한 파일](../../../research/downloads.mjs)을 [검토용 판독기](../frozen/bench/download/README.md)로 확인한다. 처음 검사에서 실행 오류 0건, 미완성 때 잠금 또는 관찰 중 미수신 756건, 중복 배정 차단 108건, 정상 파일 444건 일치였다. 444건은 네 원본에서 각각 27회씩 처음·교체·수정의 세 상태와 추가 순서 120개다. 제한 시간 안에 파일이 없었던 경우와 단추가 잠긴 경우를 구분해 살핀다. 예상 이외의 문구를 모두 이해하는 범용 판독기는 아니다.
- 기사에서 실제 브라우저로 돌아온 72건 중 30건은 선택 유지, 42건은 초기화였다. 당시 표시와 현재 값이 어긋난 경우는 없었다. 수업지 24건은 모두 초기화됐다. 저장을 의뢰하지 않은 흐름에서 초기화만으로 감점하지 않았다.
- WebKit의 후보 기사 두 개에서 방향키로 선택을 바꾼 4경로에 초점 경고가 남았다. 선택선과 체크는 움직였지만 초점 가상 클래스가 꺼졌다. Firefox 수업지 8경로의 키보드 이동 중 각 네 번, WebKit 기사 2 기준의 확대 2경로 중 각 한 번은 [방향을 바꾸어](navigation.mjs) 다시 찾았다. [별도 재현](../../../research/focus/README.md)과 같이 한 방향의 반복만으로 도달 실패를 결론짓지 않는다.

## 공백 파일 반례

```bash
./with-env node "$C/note-paths.mjs" >"$D/notes.jsonl"
./with-env node "$C/note-report.mjs" "$D/notes.jsonl"
./with-env node "$C/note-paths.mjs" --paste >"$D/paste.jsonl"
./with-env node "$C/note-report.mjs" --paste "$D/paste.jsonl"
```

[입력](note-paths.mjs)은 정상 작업지에서 상대 메모를 채운 채 한쪽만 지우고 다시 입력한다. 양 역할·두 폭·세 엔진·네 구현, 방법당 24방문에서 입력란 48곳을 본다. 두 번째 방법은 격리된 브라우저의 보조 문서에서 Ctrl+C, 본래 입력란에서 Ctrl+V를 눌러 붙여넣는다. 개인 클립보드가 연결된 환경에서는 별도 격리 환경을 사용한다. 실제 붙여넣기와 편집 사건, 입력값, 단추, 받은 파일을 대조한다. [집계](note-report.mjs)가 관측 조합과 절차를 확인한다. 명령이 성공해도 결함이 관찰될 수 있다.

두 방법 모두 U+0085 입력 48곳 중 36곳에서 이 글자 하나만 메모로 수신했다. 수업지 1 후보의 12곳은 모두 막았다. 공백과 양성 대조인 기호·숫자·한글 메모, 원래 글로 되돌린 결과는 네 사이트에서 같았다. 편집 중 쓰일 수 있는 서식 문자는 별도 진단이다. [근거와 한계](../review.md#수업지)는 원문에 있다.

## 추가 진단

아래도 같은 셸의 C와 D를 쓴다. 화면 파일이 필요하면 states에 `--render`, detail-paths에 `--pictures`를 더한다. 새 경로가 표준 오류에 나온다. `--paired`는 과거 익명 사본을 썼던 옵션이므로 공개 원본에서 재실행할 때는 생략한다.

```bash
./with-env node "$C/states.mjs" >"$D/states.jsonl"
./with-env node "$C/states.mjs" --large --credits >"$D/large.jsonl"
./with-env node "$C/detail-paths.mjs" >"$D/windows.jsonl"
./with-env node "$C/gesture.mjs" 4 >"$D/strokes.jsonl"
```

- [상태 검사](states.mjs)는 시작·확대·결과의 288상태를 본다. 일반 조건에서 페이지 가로 넘침은 없었다. Chromium의 96상태 중 58곳에서 표시 글자와 이름 관련 경고 302건이 발생했다. 반복 노출을 포함한다. 공백을 없애면 일치하는 제목, 번호만 남아 우연히 다른 숫자와 겹치는 경우, 순서가 바뀌거나 역할 표시가 빠진 경우를 [이름 검사](../../../research/focus/labels.md)로 구분한다. 자동 검사의 미판정도 남아 있다.
- 문서 루트의 글자 크기를 200%로 지정한 경우에는 기사 출처를 추가해 336상태를 봤다. 이 방식과 브라우저의 전체 확대는 다르다. 320에서 수업지 1 기준의 결과는 세 엔진 모두 31px 넘쳤다. 기사 2 후보는 전체 보기와 사진 정보, 맨 아래 출처와 처음으로 가는 링크가 겹쳤다. 수업지 2 후보에서는 스크롤 위치에 따라 머리글이 메모 표제를 가렸다. 문서 가로 폭만 검사하면 놓칠 수 있다. [같은 경로의 수정 전후](../repair/README.md)를 별도로 대조했다.
- [확대창](detail-paths.mjs)에서 24780과 25675를 각각 열었다. 96방문 672상태다. 수업지 2 후보에서 24780의 추천 4배로는 낮은 구멍이 거의 잘렸고 3배에서도 윤곽이 잘렸다. 2배는 모두 보였다. [독립적인 확대 실험](../../../research/framing/detail.md)에서는 배율과 중심을 따로 바꾸었다. 띄운 창의 위치와 사람이 정한 영역을 계산한 결과는 독자가 무늬를 읽었다는 증거와 다르다.
- [터치](gesture.mjs)에서 Chromium 390 모의 조건으로 네 기사를 네 번씩 열었다. 끌지 않고 누르면 0/16, 끌기 뒤 추가 지연이 0·120·450ms일 때 각각 12/16, 8/16, 0/16에서 클릭이 전달되지 않았다. 두 번째 탭은 20건 모두 전달됐다. 실제 사건 간격은 기기와 실행 부하에 따라 다르다. 실기기에서의 실패율을 뜻하지 않는다.

일반 흐름을 확인한 뒤 드러난 별도 조건은 다음 비교를 설계하는 자료로 쓴다. 이들 진단의 개수를 사후 점수로 바꾸지 않았다.
