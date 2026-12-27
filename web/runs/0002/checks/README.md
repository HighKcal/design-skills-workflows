# W2 재검사

web/에서 아래 블록을 Bash로 실행한다. [브라우저 환경](../../../research/README.md)은 공통이다. 원본 결과와 검토 자료를 변경하지 않는다. 두 제품에 남은 4개 파일만으로 동작해야 한다.

```bash
set -euo pipefail
out=$(mktemp -d .local/w2-checks-XXXXXXXX)
for pair in journal1 journal2 stock1 stock2; do
  task=${pair%[12]}
  for side in before after; do
    dir=runs/0002/$side/out/$pair
    if [[ "$task" == journal ]]; then
      cmp "$dir/collection.js" runs/0002/frozen/brief/journal/collection.js
      ./with-env node research/contracts/reading.mjs "$dir"
      ./with-env node research/contracts/reading-boundaries.mjs "$dir"
    else
      cmp "$dir/rolls.js" runs/0002/frozen/brief/stock/rolls.js
      ./with-env node research/contracts/stock.mjs "$dir"
    fi
  done
done

./with-env node runs/0002/checks/original.mjs >"$out/original.jsonl"
for task in journal stock; do
  ./with-env node runs/0002/checks/"$task".mjs --audit >"$out/$task.jsonl"
  ./with-env node runs/0002/checks/"$task"-keyboard.mjs >"$out/$task-keys.jsonl"
done
cat "$out"/*.jsonl | ./with-env node runs/0002/checks/report.mjs
./with-env node runs/0002/checks/journal-extra.mjs
./with-env node runs/0002/checks/swatches.mjs
```

- 앞부분은 고정 원본에서 확인한 동작을 모두 다시 사용한다. 이어서 `original`은 본문·표의 실제 내용과 화면 영역을 비교한다. 원본끼리 두 번 보는 대조는 단독으로 `original.mjs --self`를 실행한다. 일반 비교에서 위치나 소수점 배치, 렌더링 시간만으로 다른 픽셀이 나와도 자동 탈락시키지 않는다.
- 임시 디렉터리에 담는 다섯 파일만 [검사 조건 대조](../../../research/coverage.mjs)에 넣는다. 전체는 원본 대조 96건, 일반·터치 경로 120건, 키보드 288건이다. 좁혀서 확인할 때는 관련 스크립트와 report에 같은 식별자(예: `stock2`)를 전달한다. `--quick`은 일부 조건만 실행하므로 전체 보고에 넣지 않는다. 재실행 때는 비어 있는 새 폴더를 쓴다. 실행이 중단되면 해당 오류와 마지막 조건을 조사하고 건너뛴 부분은 미확인으로 남긴다.
- `report`가 알리는 내용은 판정 자료다. `zeroHit`는 복귀·다음 조작에서 포인터가 닿지 않는 신호이며 실제 글자 가시성을 보증하지 않는다. `reviewNext`에는 다음 글의 제목을 읽기 힘들거나 다음 Tab이 결과 행에 가지 않는 경우가 포함된다. 다음 조작이 관련 도구로 이동하는 경우도 직접 확인한다. `clippedTags`에는 좁은 목록의 표 머리글과 화면 낭독기용 상태 문구도 포함된다.
- 마지막 두 검사는 관찰을 설명하기 위한 별도 진단이다. 웹진에서 세 기록을 연달아 보고 본문을 읽은 뒤 뒤로 가기를 한다. 미리보기 안의 다음 버튼이 없으면 목록을 거친다. 색 대비 자동 검사에서 미결인 화살표의 계산 색도 기록한다. 재고는 24롤 각각의 견본이 어떤 색과 직조이고 크기가 같은지 대조한다. 스타일 값만으로 최종 화면에 보인다는 결론은 내리지 않는다.

## 독립 검토 후 발견한 사례

아래 세 검사는 관찰된 문제를 재현하고 원인을 구분하기 위한 것이다. 기존 판정 기준을 추가하거나 당시 원본을 수정하지 않는다. 아래 명령은 스크린샷이나 평가자의 임시 폴더를 요구하지 않는다.

```sh
./with-env node runs/0002/checks/journal-overlap.mjs
./with-env node runs/0002/checks/journal-target.mjs
./with-env node research/grid-repair.mjs
```

- `journal-overlap`은 네 구현 × 세 엔진 × 네 화면 × 두 읽기 설정 × 여섯 기록의 576개 상태에서 제목, 안내문, 정보 이름·값 등 8개 블록을 찾고 글자 사이의 사각형 교차를 기록한다. 실제 겹침은 별도 화면에서도 확인한다.
- `journal-target`은 390·320px에서 큰 글자와 기본 글자를 각각 확인한다. 034의 이전·다음 버튼 중앙을 탭하고 600ms 후 같은 곳을 탭한다. 버튼이 없으면 해당 없음이다. 이동한 버튼으로 손을 다시 옮기면 가능한지와 같은 자리를 연달아 탭하기 쉬운지는 서로 다른 문제다.
- `grid-repair`는 결과를 보존한 채 새 컨텍스트 안에서만 CSS를 하나씩 바꿨다가 제거한다. 320×640의 037 큰 글자에서는 대조군 포함 5개 입력을 적용한다. 전체 324개 상태에는 대조군과 세 엔진에서 통했던 한 가지 변경을 적용한다. [CSS Grid 2의 크기 지정 규칙](https://www.w3.org/TR/css-grid-2/#implicit-grids)에 따르면 `grid-template-areas`로 만들고 높이를 지정하지 않은 행에도 `grid-auto-rows`가 적용된다. 다른 레이아웃에서 같은 선언을 쓰라고 일반화할 수 없다.

## 판정 검산

`./with-env node --test runs/0002/frozen/bench/calibrate.test.mjs runs/0002/checks/resolve.test.mjs`는 가상 입력만 읽는다. 실제 검산은 공개 후 `./with-env node runs/0002/checks/resolve.mjs`로 한다. 고정된 검토 문서의 해시를 확인하고, 원문과 함께 고정한 세 축의 표를 실제 배정 순으로 옮긴다. 기술 판단은 `technical.json`에 확인·실패·미확인을 true·false·null로 담는다. AI 검토 원문을 읽고 옮긴 선택과 기술 판단은 총괄 기록이다. 기준보다 나쁜 점을 다른 축의 우세나 개인 취향으로 상쇄하지 않는다.

`./with-env node --test runs/0002/checks/stock-data.test.mjs`는 짧은 색 이름과 위치가 다른 항목에 포함되는 경우와 한 롤의 길이를 목록 합계로 잘못 읽는 경우를 검증한다. 모든 구현에 공통으로 있는 원단명·색·식별값·길이와 각 행 또는 그 선반 제목의 위치를 각각 가져오고, 합계는 목록 머리에서만 읽는다. 제품별 구조를 확인하고 맞춘 어댑터다.

`./with-env node runs/0002/checks/stock-focus.mjs`는 1440×900에서 슬래시로 검색창에 들어가 Cotton을 입력하고, 렌더링된 검색창 왼쪽에서 230px 지점의 위·아래 테두리 색을 비교한다. 곡선과 문자에 닿지 않는 지점을 직접 골랐다. 이 수치는 테두리 전반의 가시성이나 접근성 판정 기준이 아니다.

## 같은 대상에 다른 순서로 접근

- `./with-env node runs/0002/checks/journal-switch.mjs`에서 320×640 큰 글자 037을 바로 열어 Tab → End, 036에서 이전으로 옮겨 Shift+Tab → End를 비교한다. `bottomGap`은 스크롤 창의 아래 끝에서 소개 마지막 줄 상자의 바닥을 뺀 값이다. 음수면 일부가 아래에 있다. 034 직접 진입과 다음 033 전환 후 각각 새로고침하고 Tab·Esc도 점검한다. 인접 이동이 없는 설계는 해당 전환만 제외한다.
- `./with-env node runs/0002/checks/stock-context.mjs`에서 BR-1121의 추가 버튼을 키보드로 찾는다. 전체 추가 후 목록에서 닫기부터 삭제 버튼 열일곱 개를 순서대로 거치고 첫 버튼까지 돌아온다. Firefox에서 스크롤 영역이 중간에 초점을 받을 수 있어 별도로 적는다. 한 행의 ID·이름·색·길이와 행에 있는 위치의 문자 영역을 세 높이에서 검사한다. 그룹 바깥의 선반 제목은 이 검사에 포함하지 않는다. 가림 신호는 대표 화면에서 다시 확인했다.
- 이어서 Esc 뒤 Tab으로 지나가는 비활성 행 버튼 수를 세고 전체 목록을 비워 결과로 복귀한다. 사용 가능한 원재고의 합계는 계속 224.2m여야 한다. 목록 추가를 알리는 상태 요소만 따로 찾아 이전 합계가 접근성 트리에 남는지 기록한다. 화면 낭독기의 실제 발화는 알 수 없다.
