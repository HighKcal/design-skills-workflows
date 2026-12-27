# 미국 국립공원 세 곳의 2023년·2024년 월별 휴양 목적 방문 횟수

2026년 12월 27일 UTC에 미국 국립공원관리청(National Park Service, NPS) IRMA의 공개 통계를 조회했다. [visits.csv](../runs/0006/frozen/brief/visits.csv)는 UTF-8이며 공원 3곳 × 역년 2개 × 12개월의 72개 값을 담는다. 공원·연도별 12개월 합계가 NPS 통계연보와 여섯 경우 모두 일치했다.

## 무엇을 셌는가

[NPS 방문 통계 FAQ](https://www.nps.gov/subjects/socialscience/statistics-faq.htm)에 따르면 Recreation Visits는 공원 본래 목적에 맞게 이용하려고 입장한 횟수의 추정치다. 학교 단체 견학도 포함될 수 있다. 해당 공원에서 한 사람당 하루 최대 한 번 입장으로 세며, 나갔다가 다른 날 다시 들어오면 새 방문으로 셀 수 있다. 당일 방문과 숙박을 동반한 방문을 모두 포함한다. 한 번 들어가 여러 날 머문 경우 방문은 한 번이며 숙박은 1인 1박마다 별도로 집계한다. 따라서 고유 방문자 수, 당일치기 인원, 숙박 연인원, 입장권 판매량, 통근·통과 등까지 포함한 총방문 수와 구분해야 한다.

공원마다 계수 방식이 다르며 차량 대수에 탑승 인원 계수를 적용하는 등 추정이 들어간다. [NPS 자료 이용 안내](https://www.nps.gov/subjects/socialscience/visitor-use-statistics-dashboard.htm)는 측정 절차 변경, 장비 고장과 결측 추정, 확정 이후에도 남을 수 있는 오류를 언급한다. 두 안내문 모두 2026년 11월 4일 갱신됐다. 당해 월보는 잠정치로 다음 해 1분기 중 확정된다. 이 파일은 확정 연도 자료를 사용했다. 월별 일수가 다르고, 2024년은 윤년이다.

## 월별 수치의 출처와 열

[NPS IRMA Stats 공개 API 설명](https://irmaservices.nps.gov/v3/rest/Stats/help/operations/FetchVisitation)에 나온 `visitation`을 이용해 [2023년 1월부터 2024년 12월까지 세 공원의 XML](https://irmaservices.nps.gov/v3/rest/stats/visitation?unitCodes=GRCA,ZION,ACAD&startMonth=1&startYear=2023&endMonth=12&endYear=2024)을 받았다. 각 `VisitationData`의 `UnitCode`, `UnitName`, `Year`, `Month`, `RecreationVisitors`를 차례로 `park_code`, `park_name`, `year`, `month`, `recreation_visits`로 옮겼다. `NonRecreationVisitors`는 더하지 않았다. API의 필드명에 Visitors가 들어가도 연보와 공원별 월표의 지표명은 Recreation Visits다. 원 응답에는 개별 값의 수정일이 없다.

[IRMA Park Reports](https://irma.nps.gov/Stats/Reports/Park)에서 공원별 Recreation Visits by Month를 선택하면 연도별 1~12월 열과 합계를 확인할 수 있다. [Zion NP의 월표](https://irma.nps.gov/Stats/MvcReportViewer.aspx?Park=ZION&_m=Remote&_r=%2FIRMA+Prod%2FSTATS%2FPark+Specific+Reports%2FRecreation+Visitors+By+Month+%281979+-+Last+Calendar+Year%29)에서 두 해의 24개 월별 값도 대조했다. 나머지 두 공원은 공개 API 원본과 아래 연보를 사용했다.

## 공원별 연간 검산

두 연보의 표 4에서 공원명 뒤 첫 수치 열인 Recreation Visits를 읽었다. 열 이름이 비슷한 Recreation Visitor Days는 제외했다. 각 연보는 같은 NPS 통계를 다른 형식으로 발표한 자료다. 검산은 추출·집계의 일치 여부를 확인하며 원계측의 정확성을 입증하지 않는다.

| 공원 | 2023년 월합 | 2023년 연보 | 2024년 월합 | 2024년 연보 |
| --- | ---: | ---: | ---: | ---: |
| Grand Canyon NP (GRCA) | 4,733,705 | 4,733,705 | 4,919,163 | 4,919,163 |
| Zion NP (ZION) | 4,623,238 | 4,623,238 | 4,946,592 | 4,946,592 |
| Acadia NP (ACAD) | 3,879,890 | 3,879,890 | 3,961,661 | 3,961,661 |

- Ziesler와 Spalding, [Statistical abstract 2023](https://doi.org/10.36967/2304344), NPS/SR—2024/139, 2024년 6월 발행. [원문 PDF](https://irma.nps.gov/DataStore/FileSource/Get/2304344?filename=Statistical+abstract+2023.pdf) 표 4는 인쇄 쪽수 11쪽에서 시작한다. 자이언의 각주 4는 숙박 집계 방식 변경에 관한 설명이다.
- Ziesler와 Horn, [Statistical abstract 2024](https://doi.org/10.36967/2310175), NPS/SR—2025/271, 2025년 4월 발행. [원문 PDF](https://irma.nps.gov/DataStore/FileSource/Get/2310175?filename=Statistical+abstract+2024.pdf) 표 4는 인쇄 쪽수 10쪽에서 시작한다. 각주 5에 따르면 그랜드캐니언은 7~9월에 수도 공사와 급수 문제로 일부 숙박·야영 시설이 문을 닫았고 자이언은 일부 야영장 운영이 중단됐다. 이 기록만으로 월별 증감의 원인을 특정할 수 없다.

## 출처와 재이용

미국 NPS의 [공개 자료 이용 안내 중 Ownership](https://www.nps.gov/disclaimer.htm/index.htm)은 별도 표시가 없는 NPS 제작·소유 정보를 퍼블릭 도메인으로 설명한다. 같은 프로그램의 1979~2024년 통계 패키지인 Pamela Ziesler의 [NPS Visitor Use Statistics Data Package, 2024](https://irma.nps.gov/DataStore/Reference/Profile/2316688)에는 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.en)이 명시돼 있다. [DOI 10.57830/2316688](https://doi.org/10.57830/2316688)의 발행일과 메타데이터 수정일은 2026년 1월 15일이다. 이 날짜는 패키지에 관한 기록이다. 월별 수치는 IRMA API에서 직접 추출했다. CSV에는 NPS의 통계 수치, 공원명과 코드만 사용했고 상표·로고·사진·제3자 저작물은 포함하지 않았다.

## 재현

[park_visits.py](../tests/fixtures/park_visits.py)는 표준 라이브러리만 사용한다. 표준 입력으로 XML을 읽고 공원 코드와 이름, 월의 범위와 중복·누락, 방문 횟수의 정수 여부와 부호, 연보의 여섯 합계를 확인한다. 검증을 통과하면 CSV를 표준 출력으로 쓴다. `ppt/`에서 공개 API 원문을 .work/parks/api.xml로 따로 저장한 경우 응답을 오프라인으로 재검증하는 명령은 다음과 같다.

```bash
source tools/runtime.sh; set -o pipefail
"$RUNTIME_PYTHON" tests/fixtures/park_visits.py < .work/parks/api.xml | cmp - runs/0006/frozen/brief/visits.csv
```

원본을 새로 대조하려면 위 링크의 공개 API를 한 번 조회해 표준 입력으로 전송한다.

```bash
source tools/runtime.sh; set -o pipefail
curl -fsSL --max-time 30 'https://irmaservices.nps.gov/v3/rest/stats/visitation?unitCodes=GRCA,ZION,ACAD&startMonth=1&startYear=2023&endMonth=12&endYear=2024' |
  "$RUNTIME_PYTHON" tests/fixtures/park_visits.py |
  cmp - runs/0006/frozen/brief/visits.csv
```

CSV SHA-256은 `8481baf140ce1a08fb6c4324de2b769108fa044b03354b30169c752d033f5597`이다.
