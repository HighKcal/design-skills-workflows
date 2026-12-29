# 두 번째 프레싱에 붙인 그림과 숫자

[재발주 메모](../../runs/0010/frozen/brief/memo.md)와 [판매 기록](../../runs/0010/frozen/brief/sales.csv)은 2027년 2월의 **가상 의뢰**다. 날짜, 음반과 음반사, 담당자와 거래는 실제 사실이 아니다. 메모가 다루는 건 재고와 제작 조건이다. 발주하지 않으면 모든 주문을 환불한다. 환불 처리 시한이나 담당자는 적혀 있지 않다. 확정된 마라 첸의 일은 순결제량을 확인하고 2월 9일 런던 정오까지 제작 수량을 확정하거나 예약을 반납하는 것이다.

## 무엇을 계산했나

[계산 원천](ledger.mjs)에서 매일 결제한 수량에서 취소분을 뺐다. 2월 1일부터 7일까지 104, 81, 53, 33, 26, 24, 21장이다. 합계 342장은 결제 367장에서 취소 25장을 뺀 수와 같다. 여기에 매장 주문은 들어 있지 않다. 잔액은 결제 한 장마다 판매와 배송 비용을 뺀 수취액 16달러에 장수를 곱하고, 공장에서 청구하는 금액 전체를 빼서 구했다. 향후 판매나 이익을 추정하지 않는다.

| 단일 제작량 | 공장 청구액 | 전량 공급 상한 | 결제 비율 70% 하한 | 600달러 남길 하한 | 결제 가능 범위 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 400장 | $4,080 | 400장 | 280장 | 293장 | 293~400장 |
| 600장 | $5,040 | 600장 | 420장 | 353장 | 420~600장 |

두 주문이 동시에 가능하면 작은 것을 고른다는 조건이 있지만 이번 범위는 겹치지 않는다. 0부터 601까지 모든 정수에 대해 실제 조건을 적용해 범위 문구와 대조했다. 그보다 많으면 어느 주문도 전부 공급할 수 없다. 판정에는 반올림 전 비율을 쓴다.

| 결제 장수 | 400장 제작 | 600장 제작 | 할 일 |
| --- | --- | --- | --- |
| 342 | 58장 남고 $1,392 | 57%만 결제, $432 | 400장 발주 |
| 400 | 모두 공급하고 $2,320 | 결제율 66.7%, $1,360 | 400장 발주 |
| 401 | 1장 부족 | 결제율 66.8%, $1,376 | 전액 환불 |
| 420 | 20장 부족 | 결제율 70%, $1,680 | 600장 발주 |
| 402 | 2장 부족 | 결제율 67%, $1,392 | 전액 환불 |
| 422 | 22장 부족 | 결제율 70.3%, $1,712 | 600장 발주 |

**가운데 두 열은 공장에 값을 치른다고 가정한 계산이다.** 401장과 402장에서는 실제 공장 지급액이 0달러다. 419장은 결제율 69.83%로 탈락한다. 420장이 되는 순간 600장의 70%를 채운다. 매장의 80장 문의는 주문이 아니다. 전체 402장과 422장은 다른 변동 없이 이 중 정확히 60장 또는 80장이 결제된다는 가정이다.

## 표지와 음반

기존 의뢰에 재킷이나 실제 녹음은 없었다. 이 제안에 맞게 ImageGen으로 만든 [표지](wake.png)와 [음반 시안](disc.png)을 그대로 넣었다. 외부 사진을 참조하지 않았다. 제목은 PowerPoint에서 별도로 입력했다. 그림 원본을 보존한다. 같은 문구로 이미지를 다시 만들면 달라질 수 있다.

### 물결

```text
Make one exceptional, perfectly flat, full-bleed square piece of contemporary art for the cover of an imaginary record, with NO words or symbols of any kind. This is the actual analog halftone cover artwork itself, no border, NO mockup, no turntable, no label, no sleeve, no circular cutout. It should be bold enough to identify in a tiny square at the record store.
A tiny passenger car ferry alone on ink-black water after midnight, seen at a very high, steep oblique angle from above and astern. The ferry drives AWAY from us toward the upper right, close to x=72%, y=23%, a crisply legible silhouette 15% of the image wide, two decks of glowing cabin windows, a short stack and a dark hull with a single intense safety vermilion-orange roof. The ship’s trailing wake runs to the lower left, opening into a magnificent fan of SUSPICIOUSLY EVEN, close, concentric curved silver-white wave crests. The arcs spread from directly behind the boat towards the lower left corner. The rhythm of a vinyl groove is embedded in the natural night sea. It should feel like one unretouched aerial ocean photograph until you realize what those mesmerizing bright silver streaks resemble. The stripes are a little broken, full of foam, spray, scintillating light and irregular dots, no synthetic graphic lines. The calm sea in the upper left quadrant and far right is rich ink black.
Printed only in silver-white and hot signal vermilion onto black uncoated paper. Printed photo grain, diagonal silkscreen dots visible in the bright areas like 1960s high-contrast Japanese printmaking. Restrained, severely cropped, elegant, cinematic, sophisticated. Only the ship has color. No type, no land, no sky, absolutely no words or labels.
```

### 음반

```text
Create just ONE isolated object for an editorial product photograph with transparent background. A single brand new, 12-inch, jet-black long-playing VINYL RECORD seen from precisely overhead, centered, a geometrically accurate perfect circle, perfectly flat face-on, no perspective. The complete silhouette of the rim is fully visible inside the square with a generous 6% transparent margin all around. Radial pearly silver highlights naturally glint off thousands of fine black concentric grooves at ten o'clock and four o'clock. Deep rich black bands between tracks, visible depth, extremely tactile with directional studio lighting. The perfectly flat circular paper label in the center has a SINGLE flat color of vibrant vermilion orange-red uncoated paper, with a tiny spindle hole through the true center. The label is completely blank. NO logos, no titles, no letters or symbols, no printed graphics. There is absolutely no sleeve, furniture, deck, tonearm or turntable, no hands, nothing but this collectible LP. Fine product realism. No environment or fake checkerboard. Keep it self-contained, with no cast shadow.
```
