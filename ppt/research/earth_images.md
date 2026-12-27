# 미드호 북쪽에서 물이 물러난 자리

2000년 7월 6일에는 호수 북쪽 끝의 물길이 Y자 모양으로 넓게 갈라졌다. 2022년 7월 3일에는 같은 자리에 가는 물길과 드러난 땅이 보인다. 두 날짜의 후버댐 수면 표고를 비교하면 2022년이 **약 49 m 낮다**. 호숫가의 변화는 위성영상에서, 높이 차이는 [미국 개척국의 일별 관측 자료](https://data.usbr.gov/catalog/4370/item/6123)에서 확인했다.

## 두 영상에서 확인할 곳

[NASA Earth Observatory의 원문과 비교 화면](https://science.nasa.gov/earth/earth-observatory/lake-mead-keeps-dropping-150111/)은 2022년 7월 22일에 공개됐다. 아래 두 파일은 이 글의 Downloads에서 촬영일별로 제공하는 자연색 JPEG다. [NASA의 지명 표시 그림](https://assets.science.nasa.gov/content/dam/science/esd/earth-observer/2022/EO%20Sep-Oct%202022-Color%20508.pdf#page=20)에서 호수 북쪽으로 뻗은 수역인 오버턴 암(Overton Arm)과 버진강의 위치를 확인할 수 있다.

두 장을 같은 크기로 놓고 왼쪽 위를 기준으로 가로와 세로의 비율을 읽는다. 아래 좌표는 두 이미지에서 같은 자리를 찾기 위한 눈대중 위치다.

| 위치 | 2000년 7월 6일 | 2022년 7월 3일 |
| --- | --- | --- |
| 위쪽, 가로 55~64% · 세로 5~23% | 북쪽 두 갈래가 넓고 어두운 수면으로 이어진다. | 갈라지던 자리에 구불구불한 가는 물길과 갈색·녹색의 땅이 보인다. |
| 그 아래, 가로 53~60% · 세로 30~39% | 왼쪽의 작은 곶과 섬들 주위까지 물이 차 있다. | 수면 폭이 줄고 왼쪽 물가에 밝은 색의 띠가 보인다. |
| 아래쪽 중앙, 가로 49% · 세로 71% 부근 | 짙은 수면이 넓게 이어진다. | 전에 물이 있던 자리에 밝은 섬이 보인다. |

NASA는 호숫가의 밝은 띠를 한때 물에 잠겨 있던 곳에 광물질이 남은 흔적으로 설명한다. 이 설명은 물가를 따라 보이는 띠에 해당한다. 두 장만으로 침식이나 퇴적에 따른 지형의 높이 변화, 물의 깊이, 저수량 감소율, 수질을 판정할 수 없다. NASA는 장기 가뭄과 기후 변화를 배경으로 다룬다. [NASA의 장기 시계열 해설](https://science.nasa.gov/svs/lake-mead-recedes/)은 물 수요 증가도 함께 언급한다. 두 장면만으로 각 원인의 기여도나 중간 시기의 증감을 알 수 없다.

## 촬영일에 맞춘 후버댐 수위

미국 개척국(U.S. Bureau of Reclamation)의 [RISE 항목 6123](https://data.usbr.gov/catalog/4370/item/6123)은 후버댐 지점의 미드호 수면 표고를 피트로 기록한다. [개척국의 수위 도표](https://www.usbr.gov/lc/region/g4000/lakemead_line.pdf#page=1)는 평균 해수면 기준 높이로 표시한다. 일별 관측값의 날짜를 위성 촬영일과 맞췄다. 위성이 통과한 바로 그 순간에 잰 값인지는 확인되지 않는다.

| 촬영일 | NASA 원본 JPEG | 개척국 일별 관측값 | 미터 환산 |
| --- | --- | ---: | ---: |
| 2000-07-06 | [2000년 영상](https://assets.science.nasa.gov/content/dam/science/esd/eo/images/imagerecords/150000/150111/lakemead_etm_2000188_lrg.jpg) | [1,203.54 ft](https://data.usbr.gov/rise/api/result?locationId=3514&dateTime%5Bbefore%5D=2000-07-07&dateTime%5Bafter%5D=2000-07-06) | 366.84 m |
| 2022-07-03 | [2022년 영상](https://assets.science.nasa.gov/content/dam/science/esd/eo/images/imagerecords/150000/150111/lakemead_oli2_2022184_lrg.jpg) | [1,042.76 ft](https://data.usbr.gov/rise/api/result?locationId=3514&dateTime%5Bbefore%5D=2022-07-04&dateTime%5Bafter%5D=2022-07-03) | 317.83 m |

- [RISE 조회 안내](https://data.usbr.gov/visualizations/reservoir-conditions/)에 따라 후버댐 지점(`locationId=3514`)의 각 날짜부터 다음 날까지 조회했다. 응답에서 `itemId=6123`, `parameterId=2`, `resultType=observed`, `timeStep=day`인 행의 `result`를 사용했다. 관측 ID는 각각 `7492373`, `34085694`이고 두 자료의 시각 표기는 모두 07:00 UTC다. 하루 단위 조회가 끊기면 [2000년 7월 5~7일](https://data.usbr.gov/rise/api/result?locationId=3514&dateTime%5Bbefore%5D=2000-07-08&dateTime%5Bafter%5D=2000-07-05)과 [2022년 7월 2~4일](https://data.usbr.gov/rise/api/result?locationId=3514&dateTime%5Bbefore%5D=2022-07-05&dateTime%5Bafter%5D=2022-07-02) 범위에서 같은 ID를 찾을 수 있다. 두 방식의 관측값이 일치했다. 개척국은 자료가 추후 수정될 수 있다고 안내한다.
- [미국 국립표준기술연구소의 국제 피트 환산 기준](https://www.nist.gov/pml/us-surveyfoot/revised-unit-conversion-factors)을 적용했다. `(1,203.54 − 1,042.76) × 0.3048 = 49.005744 m`이므로 높이 차이는 약 49 m다. 이 값으로 물가가 수평으로 물러난 거리를 표시할 수 없다.
- 같은 방식으로 조회한 [2000년 7월 말](https://data.usbr.gov/rise/api/result?locationId=3514&dateTime%5Bbefore%5D=2000-08-01&dateTime%5Bafter%5D=2000-07-31)의 1,199.97 ft와 [2022년 7월 말](https://data.usbr.gov/rise/api/result?locationId=3514&dateTime%5Bbefore%5D=2022-08-01&dateTime%5Bafter%5D=2022-07-31)의 1,040.92 ft가 [개척국 월말 표의 JUL 열](https://www.usbr.gov/lc/region/g4000/hourly/mead-elv.html)과 각각 일치한다. 월말끼리 비교하면 차이는 약 48.5 m다.
- NASA 기사에 실린 2000년 7월 말 1,199.97 ft는 환산하면 약 365.75 m다. 기사가 병기한 341 m와 맞지 않는다. 기사에 나온 2022년 1,041.30 ft와 저수율 27%는 7월 18일 기준으로 소개된 별도 수치다. 27%는 저수 용량 대비 당시 저장된 물의 비율이다.

## 파일 식별과 재게시

2026-12-27에 원본 두 장을 수신해 육안으로 대조했다. 두 파일 모두 5,505 × 4,588 px의 RGB JPEG이며 아래 SHA-256은 내려받은 파일 전체의 해시다. 원본의 픽셀과 파일 내용은 변경하지 않았다.

| 파일 | 바이트 | SHA-256 |
| --- | ---: | --- |
| `lakemead_etm_2000188_lrg.jpg` | 4,518,685 | `936dabdeacf02bff8527f3de6abc417257098e17ff6172e2a06f8d03e75de311` |
| `lakemead_oli2_2022184_lrg.jpg` | 5,017,088 | `b514c48037ca73bfb54266ed6e9711abea2470552f255ebaea9635e785b53c52` |

[원문](https://science.nasa.gov/earth/earth-observatory/lake-mead-keeps-dropping-150111/)과 [NASA의 후속 설명](https://science.nasa.gov/missions/landsat/mapping-reservoirs-for-better-water-management/)은 촬영 위성을 각각 Landsat 7과 8로 쓴다. 다만 2022년 파일명에는 `oli2`가 들어가고 [USGS가 설명하는 OLI-2 탑재 위성](https://www.usgs.gov/news/technical-announcement/usgs-opens-door-landsat-9-data)은 Landsat 9이다. 파일명만으로 촬영 위성을 확정하기 어려워 발표에는 촬영일과 Landsat 계열명만 권한다.

### 자료 표기 예시

영상 제작 NASA Earth Observatory / Lauren Dauphin · Landsat 관측 자료 U.S. Geological Survey · 수면 표고 U.S. Bureau of Reclamation, RISE 6123 · 원문 해설 Michael Carlowicz

- [NASA Goddard의 Earth Observatory 안내](https://earthsciences.gsfc.nasa.gov/sci/projects/297/)는 별도 저작권 표시가 있는 예외를 제외하고 재게시와 재사용을 허용한다. 해당 기사에서 이 두 영상에 대한 제3자 저작권 표시는 확인되지 않았다.
- [NASA 미디어 사용 지침](https://www.nasa.gov/nasa-brand-center/images-and-media/)에 따라 출처를 밝히고 교육·정보 목적으로 공개 저장소에 원본이나 이를 담은 발표 자료를 게시할 수 있다. NASA의 승인·후원을 암시하지 않고 로고나 기관 표장은 별도로 사용하지 않는다. 다른 페이지의 제3자 저작물까지 허용된 것으로 해석하지 않는다.
- [USGS의 Landsat 공개 범위](https://www.usgs.gov/faqs/are-landsat-data-cloud-still-considered-be-within-public-domain?items_per_page=6&page=1)와 [EROS 인용 안내](https://www.usgs.gov/centers/eros/data-citation)는 Landsat 관측 자료를 미국의 퍼블릭 도메인으로 안내하며 출처 표기를 요청한다. NASA 제작 JPEG는 위 Earth Observatory의 재게시 근거를 적용한다. 두 파일에 별도의 CC0 표시는 없으므로 CC0로 재표기하지 않는다.
