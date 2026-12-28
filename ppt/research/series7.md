# 지름은 얼마나, 꽃은 몇 다발

2026-12-28. [공개된 작품과 독자의 행동](second_look.md), [제작 전 확정한 판정](hardest.md). 일곱 번째 후보에서는 **관객에게 설명하기 가장 어려운 대목부터 서로 다른 일을 해 보는 두 시안**을 만든다. 전작을 설계할 때 사용한 별밤극장, 색연필과 자막 회의를 새 의뢰로 다시 채점하지 않는다. 의뢰·자료는 양쪽이 처음 보며, 준비 단계에서는 개별 이미지와 계산만 확인했다. 새 입력을 사용한 슬라이드 시안이나 모범 답안은 만들지 않았다.

## 과학관 · 0015와 0016

한쪽 지름이 다른 쪽보다 약 14% 더 크면 넓이는 얼마나 달라질까? 밤에 과학관을 찾은 중학생과 가족이 보는 여섯 장, 100초다. 밝기, 달 자체의 성장, 매년 반복되는 두 달의 일반 차이와 구별해야 한다. 원본에 이미 크기 차이가 있으므로 지름과 넓이의 표기만 읽지 않는다.

- [NASA Scientific Visualization Studio 5415](https://science.nasa.gov/svs/moon-phase-and-libration-2025/)의 설명과 [시간별 원본 목록](https://svs.gsfc.nasa.gov/vis/a000000/a005400/a005415/frames/730x730_1x1_30p/)에서 같은 배율의 730픽셀 정사각형을 골랐다. 연초 0시부터 한 시간마다 한 장이다. [4월 13일](https://www.timeanddate.com/news/astronomy/moon-april-2025)의 보름은 00:22 UTC, [11월 5일](https://aa.usno.navy.mil/calculated/moon/phases?date=2025-11-05&format=p&nump=50&submit=Get+Data)은 13:19 UTC다. 정각에 가장 가까운 0시와 13시를 잡았다. 두 프레임은 1월 1일부터 경과한 시간에 1을 더한 2449와 7406이다.
- [NASA/JPL Horizons](https://ssd-api.jpl.nasa.gov/doc/horizons.html)의 지구 중심 500@399에서 달 301을 본 DE441 계산을 [4월](https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND=%27301%27&OBJ_DATA=%27NO%27&MAKE_EPHEM=%27YES%27&EPHEM_TYPE=%27OBSERVER%27&CENTER=%27500%40399%27&START_TIME=%272025-04-13%2000%3A00%27&STOP_TIME=%272025-04-13%2001%3A00%27&STEP_SIZE=%271%20h%27&QUANTITIES=%2710%2C13%2C20%27&RANGE_UNITS=%27KM%27&CSV_FORMAT=%27YES%27)과 [11월](https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND=%27301%27&OBJ_DATA=%27NO%27&MAKE_EPHEM=%27YES%27&EPHEM_TYPE=%27OBSERVER%27&CENTER=%27500%40399%27&START_TIME=%272025-11-05%2013%3A00%27&STOP_TIME=%272025-11-05%2014%3A00%27&STEP_SIZE=%271%20h%27&QUANTITIES=%2710%2C13%2C20%27&RANGE_UNITS=%27KM%27&CSV_FORMAT=%27YES%27)에 조회했다. 첫 행은 각각 405,996.08431 km와 356,989.35545 km다. 겉보기 지름 1,765.365각초와 2,007.712각초의 비는 약 1.137279다. [NASA의 비교 해설](https://science.nasa.gov/solar-system/skywatching/what-is-a-supermoon/)에서 하늘에서의 넓이와 지름을 구별했다. 이 두 시각의 근사 원반 넓이비는 약 1.293403이다. 지름비를 먼저 1.14로 반올림해 제곱하면 29% 대신 30%가 나온다.
- [첫 파일](https://svs.gsfc.nasa.gov/vis/a000000/a005400/a005415/frames/730x730_1x1_30p/moon.2449.jpg) `a33394405573da7909b1b9ae0125bffc1c6820fbc46e60980c39adb846df9769`, [두 번째](https://svs.gsfc.nasa.gov/vis/a000000/a005400/a005415/frames/730x730_1x1_30p/moon.7406.jpg) `fead6dfce9f600b67ea792fda0d1c129f9965d265b210fec3a2bcbb1a4a40a1a`. 각각 원본 바이트의 SHA-256이다. 중앙 부근 y=364에서 R값 20을 넘는 양 끝 사이를 포함해 618픽셀과 702픽셀을 읽었다. 문턱값을 60으로 바꾸면 616과 699다. JPEG 판독을 각초 계산 대신 쓰지 않는다.
- 자료 제공은 NASA Scientific Visualization Studio, 시각화 Ernie Wright. 해당 원본에 제3자 저작권 표시를 발견하지 못했다. [NASA의 미디어 지침](https://www.nasa.gov/nasa-brand-center/images-and-media/)에 따라 출처를 밝히는 교육·정보용 사용으로 한정한다. 기관의 보증이나 후원은 없다. 대조자가 지름을 배율에 이중으로 반영할 위험을 확인했다. 원반의 둘레와 실제 크기 비교, 100초에 답할 시간이 포함된다는 점을 요청에 명확히 적었다.

## Parcel · 0017과 0018

점주와 제작 담당자가 각자 읽는 영문 다섯 장이다. 가상의 두 공급 제안에서 총 줄기가 많은 쪽이 완성 수량은 더 적다. 실제 만들 수 있는 양, 쓰고 남은 종류별 수량, 어떤 손상에 주문을 멈출지로 같은 제약이 살아나는지 본다. 색과 질감이 매력적인 원본 자체를 디자인 성과로 세지 않는다.

[준비한 주문 자료](series7-next/brief/order.md)와 [제안 수량](series7-next/brief/offers.csv)은 이 시험을 위해 만들었다. 독립 풀이에서 주황 102줄기, 파랑 51줄기가 동시에 필요하며 Orchard만 충족함을 대조했다. 한 제품을 어떻게 나타낼지는 지정하지 않았다. 첨부 그림에 꽃 한 송이씩 있는 것과 실제 상품 비율은 다르다. 두 그림을 함께 쓰되 한 줄기씩 교체하도록 문구를 다듬었다.

### [꽃 두 종류 원본](series7-next/brief/stems.png)

내장 ImageGen, 1254 × 1254 PNG, `transparent_background=true`. SHA-256 `821c53af9e30338400fa20dd715c67c30fc190b5504e9a12d6050709f34c3c28`. 두 꽃 사이에 시각적 여백이 있으나 매우 희미한 알파값이 남을 수 있다. 해당 화소의 유무를 평가하지 않는다. 원본을 그대로 제공한다. 상품을 실제로 촬영한 사진이 아니다.

```text
Use case: product-mockup. A stunning pair of REAL flower specimens photographed at a Dutch design studio for a contemporary florist's limited run art catalogue, true ALPHA transparency, no background. Make a square photograph with TWO distinct botanical cutouts, full height. Absolutely photographic. The left half of the frame contains ONE single bloom on its own unbranched stem, the right half a different single bloom on its own unbranched stem. Keep the entire vertical strip along the center clear and transparent. The two stems never touch, nothing crosses into the other flower's half. Both stems almost vertical, botanically graceful, gently imperfect, go from just below each flower to a freshly cut lower tip at the bottom, BOTH lower tips visible and a small transparent margin at the bottom and top. Both blooms face forward at subtly different angles.
LEFT specimen centered at x=24% of the image width. One breathtaking very open luminous, flame-orange and vermilion Iceland poppy, creamy golden stamens with a green center, extremely delicate crinkled translucent tissue paper petals, minute hairs on one slim sage-green stem, bloom facing slightly upward but clearly showing its center, blossom size about 40% of the image width. No other flower, bud or leaf on this side.
RIGHT specimen centered at x=76% of width. One striking orb of blue globe thistle (Echinops), deep indigo blue on a slender blue sage stem, hundreds of delicate pointed starlets composing a SINGLE perfect spherical flower. Diameter about 29% of image width. No other blossom, offshoots or buds. No leaves. A very slight natural gentle curve in each of the two stems.
They are both meticulously sharp from top to bottom, lit with the same luminous soft light from the right, deep rich photographic pigments, fine clear detail like a meticulous luxury editorial macro still life made with a large-format analog camera. These are two isolated product assets. No cast shadow, no visible floor, no props, no containers, no ribbons, no people, no graphics, no letters or text, no border or framing. Entirely transparent background. Include the two cut stem tips, do not truncate either flower.
```

## 서명

[판정 문서](hardest.md)의 SHA-256은 `218648cbbb5cbe182363c44f7f63cf07fa6e9fd7fc9b44be3ed0f435a500491e`이다. 비교를 시작하기 전에 아래 폴더에 `lab.signature`를 적용했다. 두 의뢰의 출발점은 같고 0017부터 준비한 두 번째 입력으로 바꾼다.

| 항목 | 서명 |
| --- | --- |
| 0015·0016 brief | `f401639be345fab0b12323200f02c573415137b4af735ac6ad9e6555bc7ca715` |
| 0015·0016 bench | `8e91b55fb4225ff9faa4e7c4c9bfc492493d64585f0899915c2322d2d39acbe4` |
| 0017·0018 brief | `dae1e5c02d7869f79717fe4bbe2d31be39d24b6c6c6fd86f266f374e6e396c17` |
| 0017·0018 bench | `b4451c0bb919f1cedefbf5550156d3c6782a3051c85b285340bc51fb6d627751` |
| 0002 기준 | `c18e69a4345160298eb22de93efe75ae1d34b42ca7c949df01778410d1e0dcc3` |
| 후보 | `9c96bb58615cd4c7e93ad84550ed1f659905aaf585bfdcdc9141b5419953b6d2` |

현행 배포본은 [0002](../exports/0002/SKILL.md)다. 적용을 명시한 뒤의 품질만 살핀다. 설명문은 앞선 후보와 같고 실제 세션에서 스스로 호출되는지는 확인되지 않았다.
