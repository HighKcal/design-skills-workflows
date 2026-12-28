# 라디오를 바꾼 뒤 다른 문서에서 돌아올 때

별도로 만든 [정적 페이지](fixture.html)에서 체크값, 보이는 선택 요약, 실제 내려받은 파일을 각각 확인했다. Chromium은 기본값 A로 스크립트와 `load`를 마친 뒤 `pageshow`에서 체크값 B를 보였다. 이때 `change`가 발생하지 않았다. **초기 실행과 변경 처리에 쓰는 같은 함수를 모든 `pageshow`에서 호출**하면 이번 실험의 21가지 기본 환경에서 세 값이 전부 맞았다. 이 중 19곳에서 선택 B가 유지됐고 Firefox의 HTTP `no-store` 두 조건에서는 A로 돌아왔다.

## 명세에서 보장하는 범위

[HTML 표준의 기록 복원 절차](https://html.spec.whatwg.org/multipage/browsing-the-web.html#restore-persisted-state)는 폼 값 등 어떤 상태를 보관하고 되살릴지를 브라우저에 맡긴다. 그 절차로 폼 값이 복원될 때 `input`과 `change`는 발생하지 않는다. 따라서 표시와 파일을 `change`에서만 갱신하면 빠질 수 있는 경로가 있다. 복원 직후의 결과를 별도 확인하는 이유다.

[MDN의 이동 단계 설명](https://developer.mozilla.org/en-US/docs/Web/API/Window/popstate_event#when_popstate_is_sent)에는 `pageshow`나 `popstate` 이후 저장된 상태를 되살리는 경로도 있다. 아래에서 관찰한 세 엔진의 체크값 변화 시점을 모든 문서 이동에 적용하지 않는다. 같은 문서의 URL 이동, 편집 도중인 입력과 서버에서 새로 도착한 값은 각각의 규칙으로 확인할 대상이다.

## 관찰 방법

Playwright에서 Chromium 161.0.8219.4, Firefox 162.0.1, WebKit 27.2를 헤드리스로 실행했다. 매회 새 브라우저 컨텍스트를 만들고 HTTP에는 새 루프백 포트를 썼다. 기본 실험은 3개 엔진 × 7개 실행 환경 × 11가지 구현으로 231회였다. 추가 대조 135회와 캐시 설정 실험 8회를 합쳐 **374회 복귀와 실제 파일 1,423개**를 검증했다. 계측 오류는 없었다.

1. A가 체크된 상태에서 실제 B 라디오를 클릭했다. 모든 최초 선택에서 `pageshow → click → input → change` 순서를 관찰했다. B 요약과 내려받은 B.txt의 바이트를 읽었다.
2. 같은 탭의 링크로 다른 문서에 들어가 제목을 확인하고 브라우저의 뒤로 가기를 실행했다. 복귀 시점마다 이벤트 순서, 체크값, 요약, 링크의 파일명을 기록했다. 프레임이 지난 뒤 화면과 다운로드 파일을 다시 대조했다.
3. 복귀한 상태에서 이미 체크된 라디오를 직접 다시 클릭했다. 모두 `click`만 일어나고 `input`과 `change`는 없었다. A로 초기화된 경우에는 이어서 B도 선택했다. 마지막으로 B에서 A로 바꾸고 출력이 A로 맞는지 확인했다.
4. 파일은 다운로드 이벤트에서 받은 스트림의 UTF-8 본문이 A 또는 B 한 글자와 줄바꿈인지 읽고, 브라우저가 제시한 파일명까지 대조했다. 세 값 표기는 **체크 / 화면 / 실제 파일 내용** 순서다.

## 기본 구현의 복귀 결과

기본 구현은 문서에서 처음 실행될 때와 라디오의 `change`에서만 체크값을 읽어 요약과 Blob 링크를 만든다.

| 실행 환경 | Chromium | Firefox | WebKit |
| --- | --- | --- | --- |
| HTTP, 별도 캐시 헤더 없음 | B/A/A | B/B/B | B/B/B |
| HTTP, 위와 동일하고 요청 가로채기 사용 | B/A/A | B/B/B | B/B/B |
| HTTP, public 및 max-age=3600 | B/A/A | B/B/B | B/B/B |
| HTTP, no-store | B/A/A | A/A/A | B/B/B |
| HTTP, no-store와 요청 가로채기 사용 | B/A/A | A/A/A | B/B/B |
| file:// 직접 열기 | B/A/A | B/B/B | B/B/B |
| file:// 오프라인 및 요청 가로채기 사용 | B/A/A | B/B/B | B/B/B |

기본 구현에서 `script → DOMContentLoaded → load → pageshow`의 체크값은 Chromium A→A→A→B, Firefox의 두 `no-store` 조건 A→A→A→A, 그 밖의 Firefox 및 WebKit B→B→B→B였다. 복귀 과정에서 374회 모두 `input`, `change`, `popstate`가 없었다. 일반 HTTP에서는 주 문서를 요청한 횟수가 Chromium과 Firefox는 1회, WebKit은 2회였다. `max-age` 조건에서는 세 엔진 모두 1회였다. 요청 1회인 경우에도 Chromium의 상태 불일치가 나타났다.

## 추가 처리의 효과

모든 행에서 최초 실행과 `change`는 유지했다. 아래는 Chromium 7개 환경에서 공통으로 관찰한 결과다.

| 추가 동작 | 복귀 후 | B 재클릭 후 |
| --- | --- | --- |
| 없음 | B/A/A | B/A/A |
| DOMContentLoaded, load, popstate 각각 별도 실험 | B/A/A | B/A/A |
| pageshow에서 persisted가 참일 때만 갱신 | B/A/A | B/A/A |
| 라디오 click에서 갱신 | B/A/A | B/B/B |
| 다운로드 클릭 시 파일만 다시 생성 | B/A/B | B/A/B |
| 매 pageshow에서 즉시 갱신 | B/B/B | B/B/B |
| pageshow 뒤 첫 프레임 또는 0ms 타이머에서 갱신, 각각 별도 실험 | B/B/B | B/B/B |
| 변경 시 history.state에 저장하고 초기 실행과 pageshow에서 복원·갱신 | B/B/B | B/B/B |

프레임이나 타이머를 기다린 두 경우에는 `pageshow` 직후 마이크로태스크에서 아직 B/A였다. 직접 처리한 경우는 같은 이벤트 안에서 B/B로 맞았다. 이 기록만으로 사용자가 실제로 화면 깜박임을 보았다고 판단할 수는 없다.

Firefox에서 `no-store`가 있으면 요청 가로채기 유무와 관계없이 A로 초기화됐다. 이전 선택을 유지하는 것이 명시적 요구라면, 별도 실험에서처럼 각 방문 기록 항목에 선택을 저장하고 유효한 선택지만 복원하는 방법을 검토할 수 있다. `history` 조건은 21개 환경 모두 B/B/B였다. 실제 앱에서는 기존 방문 기록 상태도 보존해야 한다.

## 대조와 범위

- 이동 전 파일을 내려받지 않은 별도 135회에서는 3개 엔진, 일반 HTTP·가로채기가 있는 no-store HTTP·오프라인 file, 기본·pageshow·history 구현과 5개 마크업을 조합했다. 일반 폼, 폼 밖 라디오, 외부 defer 스크립트의 양상은 같았다. 폼 전체 또는 개별 라디오에 `autocomplete="off"`를 주면 세 엔진의 기본·pageshow 조건에서 모두 A/A/A가 됐다. 명시적으로 방문 기록에 저장한 조건은 B/B/B였다.
- `navigation.type`은 374회 모두 `back_forward`, `pageshow.persisted`는 전부 거짓이었다. 추가 8회에서 Chromium의 BFCache 비활성화 인자를 제외하거나 Firefox의 `browser.sessionhistory.max_total_viewers`를 8로 지정해도 결과는 같았다. Chromium 진단에 `BackForwardCacheDisabledForDelegate`가 포함됐다. 실제 BFCache에서 살아 있는 문서를 재사용하는 경우와 다른 엔진 버전은 이 결과로 보장할 수 없다.

## 한 작업에 선택이 두 개라면

[재단 모양과 종이](groups/README.md)에서는 돌아왔을 때 체크와 요약, 실제 수령물이 전부 같은데도 한 번도 고른 적 없는 조합이 나타났다. 두 조건을 모두 바꾸고 순서를 반대로도 해 보면 어느 한쪽만 복원되는 경우를 구별할 수 있다.

## 화면을 설계하거나 고칠 때

비교할 선택지를 바꾼 뒤 결과 하나를 받는다. 같은 탭에서 다른 문서를 열고 뒤로 온 직후에는 선택 표시와 결과물의 대상을 각각 적는다. 아직 다른 항목을 누르지 않는다. 선택한 항목을 다시 누른 뒤, 다른 항목을 눌렀다가 돌아온 뒤에도 대조한다. 어느 단계에서 처음 어긋나고 어느 단계에서 다시 맞는지 구별한다.

브라우저가 선택한 라디오 값을 바탕으로 나머지 결과를 그리는 페이지라면, 최초 표시와 변경에 쓰는 갱신 함수를 `pageshow` 때도 실행하는 방법을 먼저 검토한다. 입력 보존이 요구되면 방문 기록과 서버 상태 중 무엇을 복원할지 따로 정한다. 이 실험은 의도한 상태가 즉시 적용되는 정적 도구에 해당한다. 편집과 확정이 나뉘는 앱에서 저장이나 주문을 다시 실행하는 근거로 쓰지 않는다.

## 같은 문서 안에 선택을 기록하는 경우

[별도 페이지](same/index.html)에 선택 A로 들어간 뒤 B를 눌렀다. 주소의 쿼리, 같은 주소의 `history.state`, 해시 세 가지로 각각 방문 기록을 만들었다. 뒤로 갔다가 앞으로 갔다. 각 단계에서 **해당 방문 기록이 뜻하는 선택**을 URL 또는 상태에서 확인하고, 실제 라디오·보이는 요약·받은 파일을 읽었다.

| 처리 방법 | 뒤로 간 목표 | 체크 | 요약 | 파일 |
| --- | --- | --- | --- | --- |
| 첫 표시와 선택 변경, pageshow에서만 갱신 | A | B | B | B |
| 이동할 때 라디오도 복원 | A | A | B | B |
| 라디오와 요약까지 복원 | A | A | A | B |
| 세 가지를 함께 복원 | A | A | A | A |

세 엔진과 세 기록 방식에서 같은 결과였다. B를 누른 직후와 앞으로 간 뒤에는 모두 B가 맞았다. 첫 세 줄은 놓치는 경우를 보려고 일부러 불완전하게 만들었다.

- 이 실험에서 `pageshow`는 최초 한 번만 관찰했다. 쿼리와 상태를 `pushState`로 기록할 때는 세 이벤트가 없었고 뒤로 가기와 앞으로 가기에는 `popstate`가 왔다. 두 경우 모두 이 이벤트에서 갱신했다.
- 해시를 바꿀 때와 앞뒤로 이동할 때는 `popstate` 다음에 `hashchange`가 왔다. 이 경우에는 두 번째 이벤트에서 갱신했다. 이벤트 사이의 관찰과 두 프레임 뒤 누른 저장 결과를 구분했다.
- URL이 같아도 상태가 다를 수 있다. 첫 줄처럼 화면과 수령물이 모두 일치해도 목표를 놓칠 수 있고, 셋째 줄처럼 보이는 부분만 맞는 경우도 있다. 방문 기록에 선택을 저장하기로 한 제품에서 이력의 목표를 따로 확인한다.

390×844에서 3개 엔진 × 3개 경로 × 4개 구현으로 한 번에 36경로와 144개 파일을 대조했다. [실행기](same-document.mjs)를 두 번 돌려 단계별 값과 이벤트 기록이 일치했다. 명령은 `./with-env node research/focus/restore/same-document.mjs`다. 다른 문서에서 돌아온 위의 374회와 별도다.

## 재현

`web/`에서 아래 명령을 실행한다. [실행기](run.mjs)는 매번 work/radio-return/ 아래 새 결과 폴더를 만들고 첫 줄에 이름을 알린다. `fixture.html`은 실행기가 조건별로 조립하는 입력이다. 아래 세 실행의 결과는 서로 다른 폴더에 보관된다.

```bash
set -euo pipefail
d=research/focus/restore
mkdir -p work
logs=$(mktemp -d work/restore-XXXXXX)
./with-env node "$d/run.mjs" > "$logs/comparison.log"
PRE_DOWNLOAD=0 METHODS=base,show,history MODES=lab,file,plain LAYOUTS=form,bare,defer,off,radioOff ./with-env node "$d/run.mjs" > "$logs/control.log"
ENGINES=chromiumCache,firefoxCache MODES=plain,cached METHODS=base,show ./with-env node "$d/run.mjs" > "$logs/extra.log"
./with-env node "$d/verify.mjs" \
  "main=$(awk 'NR==1 {print $2}' "$logs/comparison.log")" \
  "control=$(awk 'NR==1 {print $2}' "$logs/control.log")" \
  "extra=$(awk 'NR==1 {print $2}' "$logs/extra.log")"
```

[검증기](verify.mjs)는 원본 JSON의 조합 수, 이벤트 순서, 체크값 변화, 파일명과 본문, 재클릭 결과를 이 버전들의 관찰치와 비교한다. 엔진이 달라져 단언이 실패하면 새 기록과 해당 조건을 확인한다. 이번 비교의 기본·대조·추가 결과는 각각 231회와 944개, 135회와 447개, 8회와 32개였다.
