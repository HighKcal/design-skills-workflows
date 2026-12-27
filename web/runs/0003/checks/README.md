# W3 재검사

web/에서 [공통 환경](../../../research/README.md)을 준비하고 Bash로 실행한다. 이 절차는 과거 원본을 열어 검사하고 새 진단 파일만 만든다. 실행 기록과 화면은 커밋하지 않는다. 실제 사용자의 브라우저와 클립보드에 연결하지 않는다.

## 네 비교의 기본 경로

```bash
set -euo pipefail
base=runs/0003
checks="$base/checks"
out=$(mktemp -d .local/w3-checks-XXXXXXXX)
./with-env node --test "$checks"/*.test.mjs "$base"/frozen/bench/*.test.mjs
for pair in theatre1 theatre2 fair1 fair2; do
  task=${pair%[12]}
  for side in before after; do
    cmp "$base/$side/out/$pair/data.js" "$base/frozen/brief/$task/data.js"
  done
done
for task in theatre fair; do
  ./with-env node "$checks/$task.mjs" --audit >"$out/$task.jsonl"
done
cat "$out/theatre.jsonl" "$out/fair.jsonl" | ./with-env node "$checks/report.mjs"
./with-env node "$checks/verdict.mjs"
```

- [사전 계획](../frozen/bench/plan.md)의 질문과 [독립 계산](../frozen/bench/reference.mjs)을 사용한다. [264경로](conditions.mjs)의 식별자를 하나씩 대조하고 장면과 정해 둔 검사 기록이 빠지면 멈춘다. [총괄 집계](report.mjs)는 표와 선택, 배역과 설명, 키보드로 도달한 조작부, 비율과 어긋남의 크기를 확인한다. 실제 조작 중에 이름과 그림, 결과가 함께 읽히는지 다시 본다.
- [조작기](driver.mjs)는 Chromium·Firefox·WebKit에서 4폭의 마우스·키보드, 390폭의 일반 동작 설정 모의 터치와 오프라인 파일을 분리한다. 편성 도구에는 전체 조합과 복사 거부 경로가 추가된다. [화면과 대조](../../../research/scene.mjs)하는 기본 장면은 기사 5개와 편성 도구 6개다. axe 검사는 Chromium 1440과 390에서 이 장면을 볼 때만 함께 실행한다. 판정이 끝나지 않은 항목은 통과로 세지 않는다.
- [거리](distance.mjs)의 실제 조작이 라디오 그룹이면 키보드로 화살표를, 일반 단추들이면 Tab과 공백을 쓴다. 기사에서는 수치, 시작 키, 변화량, 배역과 왕관을 살핀다. [비교 도구](columns.mjs)에서는 직접 고른 시작 시각과 추천을 구별한다. 세션을 하나씩 바꾸며 표의 포함된 행에서 0도 대조한다. 막대는 총 길이만 맞고 구성 요소가 틀린 경우를 따로 확인한다. [복사문 검사](copy.mjs)는 제출된 문구 형식에서 시각 두 개와 분, 시연명과 알려진 세션명들을 읽는다. 낯선 형식과 추가 문구는 실제 한 줄을 직접 확인한다.
- 빠르게 볼 때 `./with-env node runs/0003/checks/fair.mjs fair1 --quick`처럼 제품 하나만 사용한다. 전체 집계에는 섞지 않는다. [결정 재계산](verdict.mjs)은 봉인된 [검토](../review.md)의 해시와 표시 표, 익명 기록, 첫 순서와 너비 배정을 대조한다. 배정이 공개된 뒤에만 실행한다. 첫 번째 판정과 별개로 미리 열거한 페이지 내 조건에 한정한 결과도 계산한다.

## 복귀 후 다른 답을 내보내는지 확인

기본 경로와 같은 셸의 변수와 임시 폴더를 사용한다. 두 초기 상태를 동등하게 인정한다. 직전 선택을 그대로 보여 주든 초기화하든 선택한 값과 결과가 맞아야 한다.

```bash
./with-env node "$checks/return.mjs" >"$out/web.jsonl"
./with-env node "$checks/return.mjs" --file >"$out/offline.jsonl"
./with-env node "$checks/return.mjs" --resync >"$out/study-web.jsonl"
./with-env node "$checks/return.mjs" --resync --file >"$out/study-offline.jsonl"
cat "$out"/{web,offline,study-web,study-offline}.jsonl | ./with-env node "$checks/return-report.mjs"
```

1. 기사에서는 50cm, 편성 도구에서는 40분·Stitch 제외·12시를 고른다. 같은 웹서버의 index.html을 열거나 빈 페이지를 거쳐 뒤로 간다. 새로고침은 별도 경로다. 직접 연 로컬 파일에서는 빈 페이지와 새로고침만 사용한다. 돌아오면 현재 보이는 선택으로 답을 다시 구해 그림과 수치, 새로 눌러 받은 복사문까지 대조한다. 같은 거리를 누르거나 같은 길이를 다시 택한 뒤도 본다. 마지막으로 다른 상태를 거쳐 복귀한다.
2. [다시 그리는 진단](resync.mjs)은 work/0003/diagnostics/ 아래에 새 폴더를 만든다. 다섯 구현의 사본에서 pageshow 때 현재 선택으로 원래 표시 함수를 다시 호출한다. 세 구현은 그대로 둔다. 다른 시점에 선택이 복원되거나 캐시·라우터가 다른 환경까지 이 방식 하나로 해결된다고 보지 않는다. 채점에는 원본만 쓴다.
3. [복귀 집계](return-report.mjs)는 원본과 진단 사본을 총 480조건에서 입력 순서와 무관하게 짝지어 초기와 조작 뒤 상태를 대조한다. returned는 복귀 후, repeated는 같은 선택 재시도, recovered는 이웃한 조건을 거친 뒤의 불일치 건수다. restored와 reset은 선택값 자체가 각각 유지·초기화된 경우다.

## 시각·조작 보조 진단

```bash
for engine in chromium firefox webkit; do
  for pair in theatre1 theatre2; do
    ./with-env node "$checks/silhouettes.mjs" "$engine" "$pair" >"$out/ink-$engine-$pair.jsonl"
  done
done
cat "$out"/ink-*.jsonl | ./with-env node "$checks/ink-report.mjs"
for pair in theatre1 theatre2 fair1 fair2; do
  ./with-env node "$checks/enlarge.mjs" "$pair" --render >"$out/size-$pair.jsonl"
done
for task in hover travel denied; do
  ./with-env node "$checks/$task.mjs" --render >"$out/$task.jsonl"
done
```

[글자의 교차](enlarge.mjs)는 루트 글자 크기를 100·125·150·200%로 바꾸는 모의다. 글꼴 크기에 픽셀 또는 화면 비율도 쓴다. 전체 브라우저 확대나 실제 기기의 글자 크기 설정과 차이가 있다. [W3C의 설명](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html)처럼 어느 한 폭에서의 모의만으로 확대 가능 여부를 확정할 수 없다. [hover](hover.mjs)는 편성 도구 둘째 쌍의 특정 행에서 배경과 글자색을 확인한다. 별도 이미지를 저장하지 않는다.

[선택 직후 보이는 곳](travel.mjs)은 Chromium에서 실제 키보드 전진과 첫 항목에서 왼쪽, 모의 터치로 50cm를 고른다. 버튼 방식에서는 왼쪽 대신 전진과 탭만 확인한다. 페이지로 이동한 직후 자동으로 내려가는 양, 사용자의 실제 스크롤과 자동 조작기의 스크롤은 구별한다. [복사 제한](denied.mjs)은 40분·11시·모두 포함에서 브라우저 복사 API가 없을 때와 거부될 때, 대체 복사마저 막혔을 때의 선택 범위, 안내 위치와 다음 조작을 추가 확인한다. `--render`를 지원하는 검사는 work/0003/diagnostics/ 아래에 진단용 새 폴더를 만든다.

## 첫 기사에서 생긴 검사 오류

- 라디오 그룹의 끝에서 오른쪽을 계속 눌러 반대로 가려던 검사가 WebKit 양쪽의 네 폭에서 실패했다. 별도 창에서 키를 한 번씩 눌러 보니 50에서 오른쪽은 50에 멈추고 왼쪽은 60·80·100으로 이동했다. 같은 환경의 Firefox에서 오른쪽은 100으로 갔다. 그룹 안의 목표 방향으로 좌우 키를 골라 두 구현의 전체 경로를 다시 실행했다.
- Firefox에서 SVG use의 경계를 그대로 읽으면 후보의 1440px·50cm에서 세 인형의 발이 최대 159.27px 어긋났다. 실제 화면에서는 같은 금색 선에 있었다. [별도 조작](silhouettes.mjs)으로 인형 한 개씩만 감춘 뒤 [전후 픽셀](../../../research/paint.mjs)을 비교했다. 실제 높이는 토끼·고양이·병아리 순서로 153·191·286px, 발끝은 모두 같았다. 네 폭과 네 거리 양쪽의 총 32장면에서 키의 순서와 동률이 모두 자료와 일치했다. 발끝 차이는 최대 1px, 한 장면의 세 높이 합으로 공통 축척을 추정한 뒤 원자료에 비례한 예상 높이와의 차이는 기준 최대 1.19px 이내, 후보 0.55px 이내였다. 사각형 측정 오류를 그림 결함으로 세지 않았다.

## 키보드 표시와 다른 경고

- 두 첫 구현 쌍에서 WebKit은 네이티브 라디오 그룹에 처음 Tab으로 진입하면 테두리가 보이고, 화살표로 변경한 뒤에는 선택 표시가 새 위치로 가면서 별도 초점 테두리는 사라졌다. 새로 Tab을 누르면 다음 대상으로 넘어갔다. 확인한 390px에서 Chromium과 Firefox는 화살표 뒤에도 초점 테두리가 남았다. 동작 차이를 키보드로 선택하지 못하는 결함으로 세지 않았다.
- fair1 후보는 길이 조작의 실제 input을 작게 숨기고 연결된 글자에 초점 테두리를 그린다. 12개 키보드 경로에서 길이 세 번씩 총 36번 input 안의 9개 표본점으로는 직접 닿지 않았다. 390에서 보이는 길이 표면과 Tab, 방향키, 표면 클릭과 복사를 재현했다. 화면의 30분 글자에 직접 누르는 방법도 작동했다. 반대로 기준에서는 글자 위에 그린 input에 포인터가 닿았다. 두 방식 모두 실제 표시된 조작부를 누르게 했다.

## 질감의 영향을 받은 도형 측정

Chromium의 종이 질감 위에서 한 번 감춘 뒤 원상 복구한 화면이 처음과 다르기도 했다. [화면 진단](silhouettes.mjs)은 시도 횟수를 남기고 최대 세 번 중 복구가 확인되는 경우만 읽는다. 복구가 되더라도 두 상태에서 떨어진 장식 픽셀이 미세하게 달라질 수 있었다. 대상을 감춘 전후의 채널 차이가 1 이상이면 모두 모은 첫 결과와 16·32·64·128 이상에서 남는 영역을 함께 [집계](ink-report.mjs)한다. 본래 영역과 도형의 선, 다른 엔진을 모두 대조한다. 숫자를 바꿔 마음에 드는 결과만 쓰지 않는다. 옅은 선은 값이 커지면 사라질 수 있다.

## 브라우저가 되돌리는 값

[HTML의 방문 기록 항목](https://html.spec.whatwg.org/multipage/browsing-the-web.html#session-history-entries)에서 사용자가 입력한 값의 보존 여부는 구현에 따라 다를 수 있다. [MDN의 pageshow 설명](https://developer.mozilla.org/en-US/docs/Web/API/Window/pageshow_event)은 처음 열기 외에도 뒤로 가기와 앞으로 가기를 예로 든다. [popstate의 사건 순서](https://developer.mozilla.org/en-US/docs/Web/API/Window/popstate_event#when_popstate_is_sent)에는 사용자 상태 일부가 나중에 복원될 수도 있다고 나온다. 이벤트 하나로 모든 브라우저에서 완전한 복구를 단정할 수 없다. 실제 조작 후 다시 화면과 출력물을 확인한다.

- [사본 실험](resync.mjs)에서 프로그램은 처음과 같은 렌더링 함수를 다시 쓰고, 기사에서는 현재 체크된 거리의 자료를 찾아 다시 표시했다. 첫 실행과 일반 선택에는 원래 동작을 그대로 두었다. 원본 240건 중 30건, 사본 240건 중 0건이 복귀 후 어긋났다. 실제로 유지된 선택 36건과 초기화된 선택 204건은 원본과 사본이 건별로 같았다. 30건 중 같은 선택을 다시 시도한 30건 모두 원본에서 여전히 틀렸고, 옆 상태를 거치자 모두 정상화됐다. Chromium에서는 2폭 × (HTTP 2경로 + 파일 1경로) × 5개 안에서 관찰했다. 웹서버의 캐시 설정, 로컬 파일과 새 Playwright 컨텍스트에서 얻은 결과다.
- 두 번째 도구의 한 구현은 선택하지 않은 무늬까지 막대에 남았다. 포함된 세션에만 색을 대조하는 검사는 이때 멈췄다. 추가 복귀 검사에서는 표에서 읽은 조건과 복사문을 먼저 기록하고 화면에서 남은 무늬를 확인했다. 기본 경로의 색 대조는 유지했다.
- 집계 검사 초기판은 하위 관찰값에서 상위 제품 식별자를 찾았고 로그를 읽은 순서대로 두 버전이 번갈아 오리라고 가정했다. 상위 조건을 포함한 명시적인 조합으로 대조하고 전부 역순으로 넣어도 같은 출력을 얻었다.
