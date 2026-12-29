# 텍사스 전력망의 두 자료를 읽는 법

[강연과 상영 안내](README.md) · [24시간 발췌](april.csv) · [자료 선택 코드](extract.py) · [제작 코드](../total.mjs)

## 관측지, 범위와 시간

| 어디에서 무엇을 보나 | 2024년 4월 8일 현지 시각 | 관측 또는 집계 |
| --- | --- | --- |
| 댈러스의 하늘 | 13시 40분 | 해가 완전히 가려지기 시작 |
| ERCOT 전력망 | 13시 36분 | 일식 중 태양광 출력의 순간 최저 약 0.7GW |
| 같은 전력망의 EIA 시간별 기록 | 13시부터 14시까지 | 태양광 평균 출력 3.397GW |

- **한 관측지**　[NASA의 도시별 표 Dallas 행](https://science.nasa.gov/eclipses/future-eclipses/eclipse-2024/where-when/)에서 개기식 시작, 최대, 종료 시각은 각각 13시 40분, 42분, 44분이다. 부분식은 12시 23분에 시작했다. [미국 기상청의 첫 경로도 바로 위 설명](https://www.weather.gov/fwd/eclipse2024)은 이미 13시 34분에 램패서스 카운티 남서부에서 개기식이 시작됐다고 기록했다. 모든 시각은 현지 중부 일광절약시간(CDT)이다.
- **여러 발전소**　[ERCOT 월보 3쪽의 Total Solar Eclipse Recap](https://www.ercot.com/files/docs/2024/04/30/ERCOT-Monthly-April-2024.pdf#page=3)은 일식 초반 약 13.8GW에서 13시 36분에 0.7GW까지 낮아지고 15시 10분 무렵 약 13.8GW로 돌아온 일을 한낮의 일몰과 일출에 비겼다. [미 에너지부 워크숍 자료 53쪽](https://www.energy.gov/sites/default/files/2024-07/SETO%20-%20Solar%20Forecasting%20Workshop%20-%20Day%202.pdf#page=53)에서도 같은 ERCOT 기록을 대조했다. 같은 자료를 다시 발표한 것이다.
- **두 기록을 비교할 때**　약 4분은 위 두 기관이 분 단위로 제시한 시각의 차이다. 한 지점의 하늘과 여러 지역의 출력 합은 관측 대상이 다르다. 두 값만으로 발전소마다 어느 시각에 얼마나 감소했는지, 4분 중 얼마가 어떤 원인 때문인지는 알 수 없다. [EIA의 당시 해설 마지막 항목](https://www.eia.gov/TodayinEnergy/detail.php?id=61824)에는 구름의 영향도 나온다. 전날과의 하루 차이를 모두 일식에 돌리거나 일식 중 최저를 하루 최저로 확대하지 않는다.

## 13개 막대의 원자료

[미국 에너지정보청의 상반기 Balance 파일](https://www.eia.gov/electricity/gridmonitor/sixMonthFiles/EIA930_BALANCE_2024_Jan_Jun.csv)에서 `ERCO`와 `04/08/2024`를 선택했다. [EIA의 시간별 집계 설명](https://www.eia.gov/electricity/930-content/about.html)에서 보고 구간의 끝 시각으로 표시하는 시간 가중 평균임을 확인했다. 전력망에서 계량한 태양광 설비의 순출력이다. 텍사스의 모든 가정용 발전 설비까지 합한 수치로 해석하지 않는다. [EIA 자료 재사용 안내](https://www.eia.gov/about/copyrights_reuse.php).

`Net Generation (MW) from Solar` 열을 1,000으로 나눠 GW로 표시했다. 5장의 열세 막대는 현지 7시부터 20시까지, 6장의 세 막대는 12시부터 15시까지다. 가로로 확대해도 세로 범위는 0~14GW로 같다. 한 시간 안의 최저점은 별도 보고서의 기록이며 이 평균값에서 복원할 수 없다.

| Hour Number | 현지 구간 | 출처의 MW | 차트의 GW |
| --- | --- | ---: | ---: |
| 13 | 12시부터 13시까지 | 12,289 | 12.289 |
| 14 | 13시부터 14시까지 | 3,397 | 3.397 |
| 15 | 14시부터 15시까지 | 10,876 | 10.876 |

발췌에는 같은 파일의 천연가스 열도 남겼다. 발표 화면에서는 태양광만 쓴다. 원본의 SHA-256은 `26768c495c3ba987e29d79df2e40d4e741f9dbcff086f53c12ff774465756a10`이다. 재다운로드 시점에 자료가 개정됐으면 아래 비교로 확인하고 발췌와 설명을 함께 검토한다.

```bash
source tools/runtime.sh
D=$(mktemp -d "$PWD/.work/eia.XXXXXXXX")
curl --fail --silent --show-error --location 'https://www.eia.gov/electricity/gridmonitor/sixMonthFiles/EIA930_BALANCE_2024_Jan_Jun.csv' -o "$D/grid.csv"
sha256sum "$D/grid.csv"
python3 examples/total/extract.py "$D/grid.csv" | cmp - examples/total/april.csv
```

## 댈러스 식물원의 다섯 사진

모두 **NASA/Keegan Barber**, 2024년 4월 8일 댈러스 식물원 촬영이다. [NASA의 이미지 및 미디어 지침](https://www.nasa.gov/nasa-brand-center/images-and-media/)에 따라 독립 교육용 해설에 사용했다. 아래 배포본은 각 파일의 자르기 설정으로 배치했다. 해당 사진을 찍은 분이나 합성한 사진 사이의 간격을 원본 설명에서 확인하지 못했다. 특히 4장의 13시 36분은 전력망의 저점을 가리킨다.

| 장 | 보이는 곳 | NASA 기록 | 이 폴더의 배포본 |
| --- | --- | --- | --- |
| 1 | 제목을 담는 검은 원과 오른쪽의 홍염 | [NHQ202404080102](https://images.nasa.gov/details/NHQ202404080102) | [0102-large.jpg](0102-large.jpg) |
| 2 | 식물원 나무와 하늘 | [NHQ202404080104](https://images.nasa.gov/details/NHQ202404080104) | [0104-large.jpg](0104-large.jpg) |
| 3 | 달 가장자리와 코로나 | [NHQ202404080101](https://images.nasa.gov/details/NHQ202404080101) | [0101-large.jpg](0101-large.jpg) |
| 4 | 가까이 본 홍염 | [NHQ202404080107](https://images.nasa.gov/details/NHQ202404080107) | [0107-orig.jpg](0107-orig.jpg) |
| 7 | 여러 시각의 일식을 한 하늘에 모은 합성 사진 | [NHQ202404080114](https://images.nasa.gov/details/NHQ202404080114) | [0114-large.jpg](0114-large.jpg) |

## 재현과 편집

[준비한 환경](../../research/calibration.md#재현)에서 `ppt/`를 열고 Bash로 실행한다. 새로 만들 때마다 `D`를 다른 경로로 둔다. 원자료를 다시 받을 필요는 없다.

```bash
(
  set -euo pipefail
  source tools/runtime.sh
  D="$PWD/.work/texas-stage"
  mkdir "$D"
  unzip -q examples/dispatch/IBM-Plex-Sans-KR.zip -d "$D/font"
  printf '<fontconfig><dir>%s/font</dir><cachedir>%s/cache</cachedir><include>/etc/fonts/fonts.conf</include></fontconfig>\n' "$D" "$D" > "$D/fonts.conf"
  export FONTCONFIG_FILE="$D/fonts.conf"
  fc-match 'IBM Plex Sans KR'
  "$RUNTIME_NODE" examples/total.mjs "$D/talk"
  python3 tools/check_chart_data.py "$D/talk/out/deck.pptx" > "$D/cells.json"
  python3 tools/rehearse.py "$D/talk/out/deck.pptx" --rates 3.5 4 --extra 1 1 1 1 1 1 1 > "$D/timing.json"
  "$RUNTIME_PYTHON" tools/trial_edit.py "$D/talk/out/deck.pptx" "$D/edit" 2 '댈러스 식물원' '텍사스주 댈러스 식물원'
)
```

- Ubuntu의 LibreOfficeDev 26.8과 Poppler로 일곱 장을 확인했다. 두께가 다른 IBM Plex Sans KR 두 파일을 썼다. 미리보기와 비교해 글자 사이 간격, 4장 아래 두 줄, 분홍 막대의 위치와 높이, 사진 자르기를 살폈다. 실제 Microsoft PowerPoint, 뒤쪽 객석과 현장 소요 시간은 미확인이다.
- [차트 점검](../../tools/check_chart_data.py)에서 두 내장 시트의 시간대와 값 총 32셀이 차트 저장값과 일치했다. 직접 참조하는 구간을 대조했다. 원본을 자동으로 갱신하지 않는다. [편집 시험](../../tools/trial_edit.py)에서 두 번째 장의 지명만 늘리고 사본을 다시 열었다. 이 장에서만 화면이 바뀌었고 그림 설명 다섯 개, 사진과 노트, 두 차트의 시트와 연결이 보존됐다. 별도 저작기 전체 재수출 사본에서는 똑같이 보여도 두 시트와 연결, 사진 설명이 빠졌다. 공개한 PPTX에는 모두 들어 있다.
- [발화 시간 계산](../../tools/rehearse.py)은 대사 453음절, 명시한 멈춤 19초, 전 장 180초다. 매 장에 1초를 더 할당하고 초당 3.5음절을 가정했을 때 여유가 가장 적은 마지막 장에 약 1.9초가 남는다. 현장에서는 하늘을 따라갈 시간을 따로 재어 본다.
