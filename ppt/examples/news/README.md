# 두 선 사이의 일식

[**시간별 추이 PPTX**](두-선-사이의-일식.pptx) · [**두 발전원의 증감 PPTX**](두-발전원의-증감.pptx) · [IBM Plex Sans KR](../dispatch/IBM-Plex-Sans-KR.zip) · [제작 코드](../news.mjs) · [구도를 바꾼 과정](studio.md)

[식물원에서 출발한 과학관 강연](../total/README.md)의 같은 날을 뉴스 편집자의 책상으로 가져왔다. 발표자가 옆에 없어도 한 장에서 방송 문장과 그 근거를 확인할 수 있다. 두 파일은 각각 한 장이다.

[![노란 바탕에서 위로 솟은 천연가스 선과 아래로 꺾인 태양광 선 사이에 검은 해가 떠 있다](curves-1.jpg)](curves-1.jpg)

기사에 시간대별 추세까지 싣는다면 **두 선 사이의 일식**이 좋다. 가운데에서 멀어졌던 두 선은 다음 한 시간에 다시 가까워진다. 검은 해는 [NASA 키건 바버가 댈러스에서 촬영한 개기일식](https://images.nasa.gov/details/NHQ202404080101)이다. 사진을 세로축의 출력값으로 읽거나 촬영 시각을 사진의 위치에서 추정할 수 없다.

[![가운데에서 왼쪽으로 뻗은 태양광 감소량 8,892MW와 오른쪽으로 뻗은 천연가스 증가량 6,255MW](letter-1.jpg)](letter-1.jpg)

한 문장의 숫자와 방향을 검산하는 데는 **두 발전원의 증감**을 쓴다. 가운데 두 막대의 안쪽 모서리가 변화량 0이다. 음수인 태양광은 왼쪽으로, 양수인 천연가스는 오른쪽으로 그만큼 뻗는다.

> 2024년 4월 8일 일식이 있던 미국 텍사스 ERCOT 전력망에서 현지 오후 1시부터 2시까지 평균 출력은 직전 한 시간보다 태양광이 8,892MW 줄고 천연가스가 6,255MW 늘었습니다.

## 문장 검산

[미국 에너지정보청(EIA)의 2024년 상반기 자료](https://www.eia.gov/electricity/gridmonitor/sixMonthFiles/EIA930_BALANCE_2024_Jan_Jun.csv)에서 [24개 시간대](../total/april.csv)를 뽑았다. ERCO의 4월 8일 기록 중 `Net Generation (MW) from Solar`와 `Net Generation (MW) from Natural Gas` 열이다. 한 시간에 걸쳐 계량한 평균 순출력이다. [시간 표기와 집계 설비 범위](https://www.eia.gov/electricity/930-content/about.html) · [발췌 재현](../total/sources.md#13개-막대의-원자료).

| 미국 중부 일광절약시간 | Hour Number | 태양광 (MW) | 천연가스 (MW) |
| --- | ---: | ---: | ---: |
| 12~13시 | 13 | 12,289 | 20,191 |
| 13~14시 | 14 | 3,397 | 26,446 |
| 두 번째 구간에서 첫 구간을 뺀 값 | | −8,892 | +6,255 |
| 14~15시 | 15 | 10,876 | 20,551 |

세 가지 문장은 피한다.

- **일식 전 한 시간과 비교했다.** [ERCOT 월보 3쪽](https://www.ercot.com/files/docs/2024/04/30/ERCOT-Monthly-April-2024.pdf#page=3)에 따르면 일식의 영향은 이미 12시 10분경부터 나타났다. ‘직전 한 시간’으로 쓴다.
- **오후 2시에 3,397MW까지 떨어졌다.** 오후 2시는 집계가 끝난 시각이다. 한 시간 안의 순간 최저는 위 월보에 별도 기록이 있다.
- **8,892MW 중 6,255MW를 천연가스가 메웠다.** 두 변화량 사이의 비는 계산할 수 있다. 발전원별 증감만으로 실제 대체분을 확정할 수는 없다. [EIA의 4월 12일 기사](https://www.eia.gov/TodayinEnergy/detail.php?id=61824)는 당시 천연가스가 약 80%를 메웠다고 설명하면서 석탄 등 다른 발전원도 함께 다룬다. 이 비율의 정확한 산식은 본문에서 확인하지 못했다. 이 두 장은 위 시간별 파일의 값으로 직접 계산했다.

## 편집과 재현

IBM Plex Sans KR 두 굵기를 먼저 설치한다. 각 차트에 내장 시트가 하나씩 있다. 시간별 추이의 시트에는 10~17시의 두 계열이, 막대의 시트에는 변화량 두 개가 들어 있다. **막대 시트 첫 행의 천연가스는 화면 아래**, 다음 행의 태양광은 위다.

발전원 이름, 큰 숫자와 전후 값, 선 그래프 아래 시간 구간은 편집 가능한 텍스트다. 셀을 바꾸면 이 글자와 노트, 그림 설명을 함께 확인한다. 다른 날 자료를 넣으면 사진이 선을 가리거나 글자가 짧아진 막대 밖으로 나올 수 있다. 새 값에 맞게 옮기거나 사진을 뺀다.

[준비한 환경](../../research/calibration.md#재현)의 `ppt/`에서 Bash로 실행한다. 이미 있는 작업 경로 대신 새 경로를 쓴다.

```bash
(
  set -euo pipefail
  source tools/runtime.sh
  D="$PWD/.work/news-press"
  mkdir "$D"
  unzip -q examples/dispatch/IBM-Plex-Sans-KR.zip -d "$D/font"
  printf '<fontconfig><dir>%s/font</dir><cachedir>%s/cache</cachedir><include>/etc/fonts/fonts.conf</include></fontconfig>\n' "$D" "$D" > "$D/fonts.conf"
  export FONTCONFIG_FILE="$D/fonts.conf"
  fc-match 'IBM Plex Sans KR'
  for style in curves letter; do
    "$RUNTIME_NODE" examples/news.mjs "$D/$style" "$style"
    python3 tools/check_chart_data.py "$D/$style/out/deck.pptx" > "$D/$style/data.json"
  done
  "$RUNTIME_PYTHON" tools/trial_edit.py "$D/curves/out/deck.pptx" "$D/copy-1" 1 '13~14시, 직전 한 시간 대비' '13~14시, 12~13시와 비교'
  "$RUNTIME_PYTHON" tools/trial_edit.py "$D/letter/out/deck.pptx" "$D/copy-2" 1 '한낮의 일식, 태양광은 줄고 가스 발전은 늘었다' '한낮의 일식, 태양광은 줄고 천연가스 발전은 늘었다'
)
```

Ubuntu의 LibreOfficeDev 26.8과 Poppler로 두 원본과 글을 바꾼 사본을 렌더링했다. 저장 전 미리보기와 원본을 대조하고 시각과 막대, 선과 사진 가장자리를 살폈다. 내장 시트와 차트가 직접 참조하는 셀은 선 28개, 막대 4개가 일치했다. 텍스트만 고친 사본은 두 시트와 노트, 사진 설명을 보존했다. 별도 저작기 전체 재수출 시험에서는 두 시트와 연결, 사진 설명이 빠졌다. 실제 PowerPoint 편집과 뉴스룸 사용은 확인하지 않았다.
