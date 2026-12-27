# 수선소 방문지 제안과 데이터 수정

[회의용 PowerPoint 4장](이동-수선소.pptx) · [가상 집계와 운영 규칙](../runs/0001/frozen/brief/request.md) · [제작](repair.mjs) · [선정 규칙](repair_logic.mjs)

**4월 25일까지 실내 사용 승인을 받으면 달빛시장, 그렇지 않으면 솔밭공원이다.** 두 곳 모두 현장 접수한 물건 중 당일에 90% 이상을 수선했다. 4월에 달빛시장은 117건을 마쳐 솔밭공원보다 45건 많다. 느티광장의 161건은 접수 179건의 89.94%로 한 건이 모자란다. 이 예제의 이름·운영 규칙·실적은 모두 가상이다.

## 판정 이후 바꾼 부분

[첫 비교](../runs/0001/decision.md)에서 추천과 조건을 빨리 찾기 좋은 구성과 회의에 가져가고 싶은 디자인이 갈렸다. 배포본은 표지 다음에 두 곳과 승인 조건을 함께 배치하고 Noto Serif CJK KR로 수치와 근거를 대비했다. AI 독자 한 명이 화면만으로 선택, 기한과 세 곳의 집계를 바르게 복원했다. 두 가지를 더 짚었다.

1. **승인 기한에 실제로 알고 있던 수치인가.** 주어진 4월 집계에는 네 번의 날짜가 없다. 의결 전에 확인하라고 2장에 표시했다. 실제보다 앞선 날짜에 월간 통계를 이용할 수 있다고 가정하지 않았다.
2. **왜 같은 길이로 보이는 막대의 판단이 갈리나.** 3장의 가로 막대는 내장 시트의 첫 행부터 아래에서 위로 그려진다. 표를 화면에서 막대와 같은 순서로 놓고 기준 충족·미달을 글자로 붙였다. 아래 두 막대의 차이는 렌더에서 1픽셀도 되지 않는다. 4장에서는 179건의 90%가 161.1건이므로 162건이 필요함을 설명한다.

## 편집할 때

표와 차트는 같은 줄에 보이는 **서로 다른 PowerPoint 개체**다. 3장 차트의 데이터 편집으로 여는 시트에서 A열의 장소를 대조한다. C열은 신청, D열은 현장 접수, E열은 당일 완료 건수다. B열은 당일 완료 건수를 현장 접수로 나눈다. [초기 시트의 표시 문제](../research/chart_sheets.md)를 반영해 수식은 그대로 두고 표시 자릿수와 열 너비를 정했다. 직접 편집하면 표, 강조 행, 추천 문장과 노트는 따로 고쳐야 한다.

**재집계 예제**는 이 자료의 세 장소·신청·접수·운영 규칙을 유지하고 완료 건수만 바꿀 때 쓴다. 편집본은 보존하고 새 파일을 만든다. 지정 양식의 시트에서 A1:E4만 사용하며 E2:E4는 0부터 각 접수 건수까지의 정수다. 계산 결과를 덮어쓴 B열이나 변경한 문구·디자인은 가져오지 않는다. 재집계 표지는 원본과 구별된다.

| 느티광장 완료 | 시트와 막대 | 3장 표 | 2장 제안 | 4장의 설명 |
| --- | ---: | --- | --- | --- |
| 전달 원본 161건 | 89.94% | 161건 미달 | 달빛시장 | 한 건 부족 |
| 시트와 막대만 수정한 시험 사본 162건 | 90.50% | **161건 미달** | **달빛시장** | **한 건 부족** |
| 재집계 후 다시 제작한 162건 | 90.50% | 162건 충족 | 느티광장 | 최소 162건 도달 |

가운데 행은 [기존 차트 실험](../research/chart_consistency.md)을 수식까지 확장한 실패 사례다. 데이터 편집 창을 조작하는 PowerPoint를 대신해 실험 코드가 저장한 계산값으로 차트 캐시만 갱신했다. 추천을 자동으로 바꾼 결과는 마지막 행이다. 새 규칙·장소·집계 기간에는 해당 사례를 재설계해야 한다.

## 재현과 검증

[연구 환경](../research/calibration.md#재현)의 Bash로 `ppt/`에서 실행한다. 로컬 Presentations 및 Spreadsheets 스킬과 번들 런타임이 필요하다. 설치 위치가 다르면 먼저 `SPREADSHEETS_SKILL_DIR`와 `PRESENTATIONS_SKILL_DIR`을 지정한다. 각 명령에는 새 출력 폴더를 사용한다.

```bash
source tools/runtime.sh
d=.work/repair
"$RUNTIME_NODE" examples/repair.mjs "$d"
python3 tools/render.py "$d/out/deck.pptx" "$d/actual"
python3 tests/repair_probe.py "$d" .work/repair-test
"$RUNTIME_PYTHON" tools/trial_edit.py "$d/out/deck.pptx" .work/repair-edit 3 '현장 접수(건)' '실제 접수(건)'
"$RUNTIME_NODE" examples/repair.mjs .work/recount --recount "$d/driver.xlsx"
python3 tools/render.py .work/recount/out/deck.pptx .work/recount/actual
```

실험용 `driver.xlsx`에서 E2만 162건이다. 다른 완료 건수를 시험하려면 제작한 `edited.xlsx`의 복사본에서 E2:E4를 고쳐 `--recount`에 전달한다. `out/deck.pptx`, `preview/`, `actual/views/`와 `chart-data.png`를 대조한다. 시험 전용 사본은 회의 자료로 쓰지 않는다.

- 제작 미리보기와 재개봉한 원본을 대조했다. Impress와 Poppler에 Noto Serif CJK KR 보통·굵은 글꼴이 쓰였다. 표 머리글을 바꾼 뒤 전체를 다시 내보내면 내장 시트와 차트 관계가 사라졌다. 문구만 바꾸면 3장 XML 하나와 해당 장의 화면만 달라졌다.
- Calc에서 원본과 수정 시트 모두 머리글과 세 행이 한 면에 표시됐다. 접수 0 또는 입력 누락은 `n.a.`, 정상 접수와 완료 0은 숫자 0이다. [직접 참조 검사기](../tools/check_chart_data.py)는 의도대로 B2:B4의 수식을 미확인으로 남겼다. [별도 검증](../tests/repair_probe.py)에서 수식, 원본 정수, 두 도구의 표시, 재계산 값과 차트 캐시를 대조했다.
- 제출용 원본의 모든 장, 재집계의 바뀐 추천과 위험한 표·차트 배치를 직접 확인했다. 아래 여덟 조합의 32장도 다시 열고 렌더했다. 100%와 0%를 한꺼번에 넣으면 미리보기에서 한 줄이던 100.00%가 Impress에서 두 줄로 갈라졌다. 짧은 막대가 있으면 바깥에 숫자를 붙이고 한 줄에 들어갈 공간을 넓혔다. 세 곳 모두 탈락하는 조합에서는 추천을 보류했다.
- 새 집계로 수정한 파일을 실제 PowerPoint·Excel에서 갱신하거나 실물로 인쇄하지는 않았다. AI 독자의 반응을 실제 운영진의 선호로 볼 수 없다. 이 예제는 이전 회차의 판정과 채택된 스킬을 바꾸지 않는다.

```bash
m=.work/eight-cases
"$RUNTIME_NODE" tests/repair_cases.mjs "$d/edited.xlsx" "$m"
for n in 0 1 2 3 4 5 6 7; do
  "$RUNTIME_NODE" examples/repair.mjs "$m/render$n" --recount "$m/rows$n.xlsx"
  python3 tools/render.py "$m/render$n/out/deck.pptx" "$m/render$n/actual"
done
python3 tests/repair_probe.py --matrix "$m"
```

[조건 검사](../tests/repair_cases.mjs)는 장소 하나의 완료 건수를 가능한 정수 전체로 바꾸고, 나머지 두 곳을 원본·0·전부 완료로 각각 고정해 1,161건을 탐색한다. 세 숫자의 모든 조합을 검사했다는 뜻은 아니다. [오류 검증](../tests/test_repair_example.py)에서는 잘못된 분모, 갱신하지 않은 값과 재계산 오류를 따로 시험한다.
