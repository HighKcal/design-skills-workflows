# 밤숲 우체국과 Sole

2026-12-28. [사전 판단](closer.md)에서 본문을 시작할 단서를 고르는 방법을 정했다. [새 질문을 시험한 뒤](firstlook.md) [판정 절차](small_detail.md)를 고정했다. 아래 두 의뢰와 자료는 그 과정에서 쓴 일이 없다. 슬라이드를 미리 만들지 않았다. 이번 의뢰에서 사용하는 점등 규칙과 전시 기록은 가상이다. 양쪽 모두 처음에 어떤 조건을 알고 보는지 밝혀 두었다.

## 첫 두 쌍 · 밤숲 우체국

가족이 함께 보는 한국어 2분 무대다. 불빛을 실제로 깜박이지 않고 정지 화면에서 길고 짧은 틈을 알아볼 수 있을까? 두 동물이 보낸 것 같은데 왜 한 친구만 맞는지까지 필요하다. 두 검토자는 각각 의뢰를 풀고 추가 문제까지 본 뒤 첫 불빛이 관측기의 기준일 뿐이라고 지적했다. 의뢰에서 ‘두 기록’을 두 약속과 실제 네 시각으로 풀어 썼다. ‘다음이 6초’는 세 번째가 켜질 때 관측기 초시계에 6초가 찍힌 것이라고 밝혔다.

각자의 시계에서 켜질 수 있는 세 자리 중 하나씩을 첫 관측으로 삼았다. 다음 세 번까지의 실제 경과 시각은 첫 시각을 빼서 구했다. 두 원본은 1,536 × 1,024 투명 PNG다. 참고 이미지와 함께 생성한 토끼는 여우와 반대편을 향한다. 관측 기록에는 색과 동물이 찍히지 않는다.

| 친구 | 첫 순간의 동물 시계 | 관측기 네 시각 | 간격 |
| --- | ---: | --- | --- |
| 여우 | 0초 | 0, 2, 6, 12 | 2, 4, 6 |
| 여우 | 2초 | 0, 4, 10, 12 | 4, 6, 2 |
| 여우 | 6초 | 0, 6, 8, 12 | 6, 2, 4 |
| 토끼 | 0초 | 0, 2, 8, 12 | 2, 6, 4 |
| 토끼 | 2초 | 0, 6, 10, 12 | 6, 4, 2 |
| 토끼 | 8초 | 0, 4, 6, 12 | 4, 2, 6 |

## 다음 두 쌍 · Sole

[영문 의뢰](series9-next/brief/request.md)와 [검토 질문](series9-next/bench/plan.md). 한 벌뿐인 오페라 망토를 보며 전시를 골라야 한다. 조용한 패션 전시도록의 매력이 숫자에 닿을 때도 남는지 본다. 자수가 놓인 등을 찍은 [가상의 도판](series9-next/brief/cape.png)은 1,024 × 1,536 투명 PNG다.

[캐나다 보존연구소의 직물 관련 노트](https://www.canada.ca/en/conservation-institute/services/conservation-preservation-publications/canadian-conservation-institute-notes/textiles-environment.html)에서 조도에 시간을 곱해 총 노출을 셀 수 있다는 설명을 확인했다. 계산 단위만 참고했다. 이 직물의 성질, 기간, 조명, 한도와 관람 예상은 전부 가정이다. 실제 허용치나 보존 방법으로 쓰면 안 된다.

독립 검산 두 건과 정수 예약값의 선택 결과를 대조했다. 5,000에서 시험 600과 촬영 300을 빼고 남은 4,100에 비해 Prima가 16 초과한다. Matinee와 Encore가 모두 가능하지만 방문 예상은 Matinee가 330명 더 많다. 촬영 총량을 바꾸면 284까지 Prima, 285~350은 Matinee, 351~560은 Encore, 그 위는 전시 보류다. 촬영 총량이 4,400을 넘어가면 보류하더라도 시험과 촬영만으로 한도를 넘는다. 의뢰는 전시 여부까지만 묻고, 뒤 질문에 적을 숫자를 정정한 촬영 예약 총량으로 구체화했다.

## 제작 전 대조값

앞 여섯 개는 폴더에 `lab.signature`를 적용한 결과다. 해당 과제가 시작될 때의 입력과 이후 두 번째 의뢰를 옮긴 결과를 대조한다. 나머지는 사전 절차 원문과 그림 파일의 SHA-256이다.

| 대상 | 확인값 |
| --- | --- |
| 밤숲 `brief` | `5900d07141a2425b7d9ce8f0ec23e709d1dc8da0eb9e99cdad73754003c29e42` |
| 밤숲 `bench` | `ec55eb3c414f5c54fee339f3ced58addae9e3de57851a173c14016bbe5e7effa` |
| `research/series9-next/brief` | `00f9a96f5e7ba912b5485c453825a0041af9db48baef764a0f5107256e9dfbdc` |
| `research/series9-next/bench` | `a847b59c802d4ca02fa3dd1d1494f46f5ab1ca35fb39dd9f5709ea7cdc0d272b` |
| `draft` | `2404537b03585821caeaa6ce26f18ae0b4a6f0e5e60a3511fe63a34b94af3daa` |
| `runs/0002/frozen/draft` | `c18e69a4345160298eb22de93efe75ae1d34b42ca7c949df01778410d1e0dcc3` |
| `research/small_detail.md` | `f5dc21e5ef0f39e157fc96d3fdd62d2f92ae20384434784361031b886eebf4c5` |
| `research/firstlook.md` | `1d71ce52c6906d72799daa459f43750663dc9fc32404dc7b4c1c6d6a407df3d2` |
| `research/turning.md` | `67247a0225944ddde4c0ddae22f887ef31121d19dd558a7672808539289e6876` |
| `research/hardest.md` | `218648cbbb5cbe182363c44f7f63cf07fa6e9fd7fc9b44be3ed0f435a500491e` |
| `research/protocol.md` | `505aad2979bd6dfdaa7d4eabeffac88389f5a326c427d8021bf9289c113887b2` |
| fox.png | `8b1b8cd2d730598279ee437f254bb8a887130077a45bb7386418cc5ba51c34d3` |
| hare.png | `98f97b50cd4f69f0c31957577925d438236413a4950cc340c4296909667c935a` |
| cape.png | `13c753ba4db052aea3166def1a5673ed0ff42c12f27cb75c13df19eb8e3b8966` |

## 그림 제작

이 연구의 가상 작품을 위해 OpenAI 이미지 생성 도구로 만든 원본이다. 세 장 모두 투명 배경 옵션을 지정했다. 재제작에는 동결한 PNG를 쓴다.

### 여우

```text
One original hand-built ILLUMINATED PAPER LANTERN sculpture in the shape of a joyful vermilion fox, floating alone on transparent. Landscape 3:2 framing. Photograph the REAL OBJECT, elegant, luminous, full body horizontal leaping pose in perfect side profile facing to the LEFT. A fox with pointed pricked ears, slightly raised narrow face, two thin legs reaching ahead and two aimed backwards, nose tip just tilted upward, one enormous extravagant sweeping brush tail ending at the RIGHT in an ivory curl like a comet. Traditional East Asian midwinter night festival craft, refined and artist-designed for a contemporary museum. Beautiful silhouette, vigorous and graceful. The whole sculpture made of rippled translucent persimmon red-orange and warm marigold mulberry paper stretched over an extraordinary dark russet fine split-bamboo armature. Each slim curved bamboo rib should be visible as a distinct arc under the handmade, visibly crinkled tissue with an incredibly natural tactile contrast. The geometry of every rhombus and strip follows the anatomy around its back and tail in exquisite careful detail. Some sections of deep blood orange, ivory belly, ivory tip of the big brush tail and eye marking. Just a small black ink almond eye and nose, short dark paw tips. A single delicate painterly gesture suggests a knowing expression. On the side of its main body is an irregular sweeping spray of rare, tiny gold leaf flecks, like fireflies flying off a brush. No decorative symbols. Glowing warmly FROM THE INSIDE, the paper is orange, amber and apricot light in velvet darkness. It is not fur, it is real translucent lampshade material. An art object of wood, paper, light inside. No fire or actual flame. Very clean and sharp all the way around. No external halo, safety supports, hanging thread, cast shadow, visible bulb, markings, lettering, landscape, floor, background, other figures, no frame. Nothing outside the object. Carefully centered with at least 7% transparent clearance on all four sides. Show it all, no cut-off, on a fully transparent alpha channel background, a gorgeous product cutout for print.
```

### 토끼 · 위 여우를 참조

```text
Create the companion work by the same artisan as this glowing red fox. An isolated hand-crafted illuminated East Asian festival paper lantern sculpture. A very elegant and unmistakable LEAPING MOON HARE. Make ONLY the rabbit, no fox. Leaping to the RIGHT in side view, not to the left. Wide horizontal 3:2 transparent background product photograph for print, same level of exquisite craft, lighting, natural photographic realism, and intricate detail as the reference. The smiling hare's gaze points slightly upward and to the right with one gentle ink eye. Its long ears both sweep back into the wind toward the upper left as it leaps to the right. One graceful slender foreleg reaches forward, a second curled mid leap beneath it, long powerful hind legs and soft hare feet push off toward the lower LEFT and a characteristic single small round bob of a tail. Luminous, incredibly beautiful silhouette. Do not give it a long tail.
The lampshade is made of glowing cool ICY BLUE, TURQUOISE and snowy white Korean hanji paper with bright ivory highlights on the chest and belly and touches of deep indigo blue at the feet, back and tips of its ears. Sculptural and three-dimensional. From its shoulder to rump a tiny, elegant dusting of a few irregular silver-leaf stars, like a falling star's trail. Fine curved dark bamboo ribs follow its form across translucent mulberry tissue in arcs with rhombus cross sections like the craftsmanship of the fox. A very slight geometric exaggeration of ears is welcome. The lamp shines FROM WITHIN, lit by cool lights that reveal the exquisite tactile fibrous paper. Not fur. No letters, no holder, other objects, ground, strings, wires hanging down, marks, clutter, backplate, background or external light or halo. Place the hare in the very center of the transparent canvas, filling the frame as much as possible while holding all of it including both ears and four feet comfortably inside the image frame. Include 5% clear space at both sides and a fully transparent alpha channel beyond the silhouette.
```

### Sole

```text
A museum conservation photograph of a single spectacular fictional 1962 Italian opera cape as a freestanding cutout on a perfectly transparent background, a very fine museum object. Full height VERTICAL 2:3 composition showing the BACK of the entire cape. No visible person, no head, limbs, mannequin, hanger or support. Unseen form underneath. From the short upright round black collar and dignified slope of the shoulders the densely gathered silk flares gracefully out to a VERY BROAD bell that takes up 86% width, almost floor-length with a sweeping subtly asymmetric hem and just a hint of saturated dark lacquer-red silk lining on the upturned edge. A couture swing cape, sculptural, elegant, crisp 1960s shape. It stands upright, straight-on, mid air with a gentle breeze moving the hem to the right. No sleeves. The rich matte BLACK silk faille cloth creates deep and subtle radial folds casting luminous slate-tinted highlights, crisp detail, sumptuous.
An artist has hand-embroidered across the deep black back one breathtaking ABSTRACT RISING SUN. A vast slightly off-center round disk consisting of a thousand densely stitched tiny tangerine ORANGE and vermilion silk and gold bullion threads, crossing the folds from one side to the other, with just a few INTENSE GOLD THREAD RAYS in very fine imperfect parallel long lines dancing out of its edges, reaching to the hem and up toward the collar. Think separately stitched orange combs and the shimmer of a hand-dyed warm vermilion sun across enormous swells of dark ground. As the fabric folds, different facets of the disk are framed by black silk. A few threads continue past the hem like fringe. It is a forceful modernist and restrained graphic, keeping a lot of solid pure BLACK above and below. Very sharp tactile craft detail. Stylish, fashion editorial but with the object more important than lighting effects. Just the one cape. Show the tactile material in full focus, bright studio illumination on every part. NO printing, no text, symbols, illustration or logos. NO straps or dangling ornaments. Not a costume drawing. Absolute realism, archival optics, impeccable detail. Full object from the tiny collar to the very last stitched corner of the long pleated broad hem, no cropping. A little transparent margin on TOP and BOTTOM, both sides. Cut out absolutely cleanly onto transparency. No floor, ground or visible background, no cast shadows.
```
