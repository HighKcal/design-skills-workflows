# 바람제와 Low Season

2026-12-28. [반론과 판정](turning.md)을 고정한 뒤 새 의뢰를 각각 두 쌍씩 독립 제작한다. 시안은 만들지 않았다. 두 작업 모두 이 연구를 위해 새로 만든 가상의 의뢰와 AI 그림이다. 원본은 아래에 기록한 프롬프트로 내장 ImageGen을 사용했다. 생성 결과를 재사용할 때는 새로 생성하지 않고 보존한 완성 원본을 쓴다. 실제 스포츠 규정이나 기록, 인물과 영화의 사례로 인용하지 않는다.

## 0019와 0020 · 관중석에서 다시 달리는 100초

경기장 시계에서 각자의 기록으로 바꾸는 순간을 관중석에서 볼 수 있을까? 해설자의 대사보다 먼저 화면만으로 무엇을 알았는지 확인한다. 출발·통과·도착 시각을 적은 가상 계측 기록은 독립적으로 계산한 값과 대조했다. 윤슬과 다온의 전체 기록은 각각 130초와 126초다. 결승 통과의 차이와 승리 기록 차이는 다르다. 실제 코스에서 추월이 일어났는지는 정할 수 없다. “어디서 추월했는가”라는 전제를 없앴다.

한 화면에 선수를 두 명 생성했더니 한 선수의 바퀴가 잘렸다. 그 이미지에서 주황 선수를 따로 만들고 그 자세를 바탕으로 다른 선수를 만들었다. 파랑의 한쪽 양말이 도중에 사라져 다시 생성했다. 납품한 원본은 투명 배경의 PNG로 각각 1536 × 1024다. 서로 다른 신발 색과 고글, 머리 모양을 확인했다. 인물과 자세는 삽화이며 바퀴살과 크랭크 등은 실제 장비 구조나 착용법의 근거로 쓰지 않는다.

| 파일 | SHA-256 |
| --- | --- |
| orange.png | `1e4237aa29c908867afc3a6b241bf8ef35e960a0550c855c57e5f0bb1433a4a9` |
| blue.png | `793b56e29e965dfad14d478f38c65b77e2c2f3743f1a3ee84a6c42554bc8e9ba` |

## 0021과 0022 · 소리 없는 예고편

[감독의 편집 의뢰](series8-next/brief/request.md)에서 표정을 정하지 않고 순서를 정한다. 붉은 의자와 베라, 두 원본만으로 세 장면을 만들 수 있다. 의자의 네 다리와 등받이, 바닥 타일만 남고 사다리와 벽은 보이지 않는 범위가 있는지 원본에서 확인했다. 수영모를 보고 수영장을 짐작하는 것을 허용한다. 의자가 놓인 정확한 자리가 보이는 것과 다르다. 독립 풀이에서 장소를 미리 아는 경우에도 베라의 감정을 한 가지로 정할 수 없음을 확인했다. 영상을 납품하는 과제가 아니다.

광경을 먼저 생성하고 해당 원본을 참고해 반대편에서 본 인물을 만들었다. 두 PNG는 1672 × 941이고 불투명하다.

| 파일 | SHA-256 |
| --- | --- |
| [basin.png](series8-next/brief/basin.png) | `303b9be3c8a388cd64f523a13315a818bb9d04065191016809aa53b42b5eed32` |
| [vera.png](series8-next/brief/vera.png) | `e2f49e3f33c5d266bca635cc105181053cd09d94465b3870fb42f8d92370341f` |

## 동결 직전 검산

[본문 추천 판정](turning.md)의 SHA-256은 `67247a0225944ddde4c0ddae22f887ef31121d19dd558a7672808539289e6876`다. 아래는 `lab.signature`로 확인한 서명이다. 공통 제작 지침과 저작기를 양쪽에서 함께 쓴다. 기준은 [0002](../exports/0002/SKILL.md)이고 명시적으로 제공한 효과만 검토한다.

| 대상 | 서명 |
| --- | --- |
| 0019·0020 brief | `06ce1cfd2bf87c25adbf75b9a908b9ad4c6a21788eeaf9af0f036d11ee864abd` |
| 0019·0020 bench | `50de5f21a027ba3b58d2127e47b532760949c2a4e1b910fba58fad0a8d6cfee4` |
| 0021·0022 brief | `e80907776950d59837dbda85087936dd8a74b71f44c48517732e37e320c290c4` |
| 0021·0022 bench | `3c15c989804755f5c7af68ad04cda1e6760d97eefd32a0d7eb7ccc0c665f7977` |
| 기준 | `c18e69a4345160298eb22de93efe75ae1d34b42ca7c949df01778410d1e0dcc3` |
| 후보 | `2eeaa471870f0babb2d91d9917ede0e0896c581fe47c56537d05066872014f00` |

## 이미지 원문

사이클의 네 요청은 모두 투명 배경, 앞 단계에서 얻은 이미지를 다음 단계의 참조로 썼다. 첫 번째와 세 번째 출력은 제작에 넣지 않았다. 다음 두 요청은 불투명 배경이고 다섯 번째 결과가 여섯 번째의 참조다.

### 1 · 두 명의 초안

```text
Use case: editorial sports photography. Produce ONE square transparent image asset for a premium new-generation cycling magazine, an immaculate cutout sheet of TWO distinct riders. Full color real human athletes, not illustrations, not renderings. True transparent background. Stack them in two completely separate horizontal rows of equal height, with fully transparent space between. Each row shows a clean and independent FULL bike and its single rider at speed facing RIGHT. Same scale, true side-on, perfectly parallel to the picture plane, at axle height, as if shot from a support motorbike in two different races. Isolate both cutouts with nothing else in frame. Do NOT crop any wheel, foot, helmet, arm or handlebar. Each rear wheel reaches very close to left edge, each front wheel almost reaches right. HERO quality sharp faces, high contrast, slightly grainy reportage, directional flash catching skin and chrome. No cast shadows. No lettering, numbers, branding, sponsor badges or watermarks anywhere.
UPPER row: A Korean female adult racing cyclist in her late twenties wearing a blazing FLUORESCENT VERMILION ORANGE one-piece skin suit with black socks and orange and black aero road helmet and narrow, very dark sports sunglasses, a small black ponytail streaming back, gripping the drops, elbows flexed, head low, focused eyes pointing ahead. The race-bike's open triangle black frame has a vivid vermilion orange stripe. Smooth solid black rear disc, clean deep-section rim with radial blur inside the front wheel. Front wheel right. A glint of silver in the chain and cranks.
LOWER row: Another Korean adult woman racer, powerful, full sprint in a DEEP ULTRAMARINE BLUE one-piece skinsuit, white socks and ULTRAMARINE road helmet, light silver wraparound glasses, wearing fingerless black gloves and white cycling shoes. She is up slightly off the saddle, arms holding the drops. A different leg position. Cobalt blue racing bike with matte black deep carbon rims and a dark rear disc.
Bikes are present-day track racing bicycles no gears, fine tires, straight forks. Believable race-cyclist anatomy, cleats touch pedals, both hands on bars, bodies in aerodynamic sprinting position. Precisely TWO riders and TWO bikes in the entire image, one per row. Maximize the size of both. Make sure entire horizontal strip at the very middle is transparent. No lines, scenery, print, layout frames or photo backgrounds.
```

### 2 · 윤슬

```text
Use case: editorial sports photography, product cutout. Take only the UPPER ORANGE RIDER from the reference, create ONE WIDE LANDSCAPE PHOTO, 3:2 ratio, canvas transparent, high resolution. ONE complete isolated adult Korean woman track cyclist and her sleek bicycle facing to the RIGHT as seen from the side. Give her and both wheels generous transparent margins on ALL sides. Show full wheels and the whole rider and her orange helmet with clear horizontal gaps of transparent air at the top and at the bottom of the image. Isolate just her, without any other athlete or object, no background or shadow, no writing or logos. This image should be physically credible to an Olympic athlete, head of the cyclist is extremely low and focused, crouched, serious, both hands gripping bars, expressive ponytail streaming behind, knees explosively pumping power through the cranks. Sharp intense individual profile. Exceptional color sports photojournalism. The skin suit is blazing vermilion, black shoes, bronze skin. The rear wheel is a carbon disc. On the front wheel keep the gaps between spokes clear and transparent. Precision in bicycle mechanics particularly important: make sure shoes are physically attached to the pedals, individual visible right shoe at the bottom of the vertical silver crank, left shoe at the upper end mainly obscured by chainring and frame. Front wheel black thin tire and deep dark rim, spokes as if very fast. No other person. An extraordinarily realistic and beautiful stock cutout for a Japanese cycling art magazine.
```

### 3 · 다온의 초안

```text
Use case: editorial sports photography, product cutout. Create a new photograph in this series, at the exact same scale and camera angle, of ANOTHER athlete in ULTRAMARINE BLUE. Keep the canvas TRANSPARENT, 3:2 wide. A different Korean adult female athlete, age thirty, powerful, tanned and fit, with short black hair, white shoes and tall white racing socks, white wraparound mirror sports sunglasses with a SILVERY visor, wearing a super vivid COBALT BLUE aerodynamic track cycling helmet and vivid COBALT BLUE short sleeve aerodynamic one-piece skinsuit, down to black fingerless gloves. She is slightly raised over the saddle, springing forward to attack, taking a powerful pedal stroke and gripping the drops of the racing handlebars. Hips just above the saddle, upper body hunched forward, racers' focused expression, facing and looking RIGHT. Her gradient electric ULTRAMARINE to midnight blue modern track racing bike has a gloss black rear disc, lightweight thin tires, sapphire frame, black deep front wheel rim, thin spokes blurred with speed with transparent gaps, silver cranks and silver chain. Individual visible right shoe at the forward, 2 o'clock end of a crank, left foot obscured a little by chainring and frame. Both hands grip the bars. Meticulously detailed bike and anatomy. Same view from the direct SIDE, lens parallel to the athlete, same bike SIZE as the reference. Bright oblique sun glistening on textured skin and chrome, same technical style as the orange photo. Gorgeous hyper realistic sports journalism calendar photo, her expression clearly different, teeth clenched, hair tucked in. No logos, numbers, insignia, or any lettering anywhere. ONE isolated high quality sharp subject on transparent alpha, no other people or bikes in image, no cast shadow, no glow or halos. Ensure the entire cyclist from helmet to bottom of each complete tire fits inside the image with margins all around.
```

### 4 · 다온

```text
Use case: editorial sports cutout, full-color photographic asset clean-up. In this exact image of a woman in BLUE on a track bicycle isolate her and the bike on true transparency and CORRECT a missing part. The far leg in the triangle of the bike is CUT OFF below her knee in this image, a mistake. Please give her two complete legs, TWO white calf-length socks, TWO WHITE CYCLING SHOES each attached to a pedal in an anatomically credible position. Restore the complete far leg and rear shoe on the far pedal, toes pointing right. In particular the far white sock must extend down and left smoothly from below the left knee behind the black diagonal seat tube, and one sees the toe of the white shoe BEHIND the chainring. Keep the rest exactly as in original, hands, upper body, colors, bike, dramatic true side profile, the complete frame and tires, both wheels fully inside with a small margin top bottom left right. 3:2 horizontal transparent photograph, no cast shadow, no glow, no text or logos. Transparent triangle gaps between actual bicycle frame and rider.
```

### 5 · 수영장

```text
Use case: cinematic 35 mm still photography, original arthouse film. A single startling film still. WIDE LANDSCAPE ASPECT RATIO 16:9. Look down across an empty, drained, old outdoor public swimming pool in a quiet Italian Adriatic town. At the BOTTOM of the drained pool there is a solitary vivid RED plastic molded cafe CHAIR, seen in three-quarter view facing left on all four legs on the pale turquoise tiled floor of the deep end, casting a perfect long sharp shadow diagonally to the right. The chair is the unmistakable lead actor of the film. It sits at about TWO THIRDS of the frame width and 63 percent from the top. Its height should be about ONE-FIFTH of the whole frame height. It must be clear, brilliantly red, recognisable and in perfect focus, full four legs, just ONE chair. Surround it with a sizeable expanse of undisturbed PALE MINT SMALL SQUARE TILE FLOOR. There is nothing else around it on that floor. A closer crop should NOT in itself tell us these floor tiles are in a swimming pool.
Camera is standing AT THE SIDE OF THE POOL, above, looking diagonally down, so the top one-third of the frame contains the OTHER WALL of the basin. Make it absolutely obvious in the wide view that the chair is well below the lip of the DEEP EMPTY SWIMMING POOL. We see all the way up the turquoise tiled wall at the back including a cobalt lane-end cross inlaid in the wall and a curved chrome POOL LADDER mounted into the wall from the deck at far left. A thin line of white concrete coping along the top and a sliver of a shaded green hedge behind. No sky. No water in this pool, no reflections, all dry. Cracks, patina, faint chalky mineral stains near edges, fine life like details. No people at all. No other furniture. Quiet raw afternoon sunlight. Strong simple planes, hard angled shadows, gentle geometry, lonely and exquisitely peculiar. An actual photograph with beautiful optical edge falloff and fine 35mm film grain, real scale. Pale cyan, chalk white, pine green, one raspberry-red chair. No signage, labels, letters, numbers, text, frames or watermark.
```

### 6 · 베라

```text
Use case: still from a fictional 35mm European arthouse film. A new frame, reverse angle. Landscape 16:9 close-up film photograph of ONE striking original adult female character in her late sixties (invented person, not based on a famous person). The same sunny afternoon at a vintage seaside Italian lido as in the reference photograph, but now the CAMERA is at the woman's eye height and we see NEITHER pool NOR chair. A head-and-collar close-up, an exquisite portrait. Her face fills much of the LEFT third, top of head very close to the top edge, eyes wide open and crystal clear as she stands still and looks towards the empty LOWER RIGHT side of the frame, slightly down, clearly intently studying something, emotionally ambiguous and composed. Three quarter profile facing RIGHT, eyes intent, lips resting closed. Beautifully distinct Roman nose, expressive fine wrinkles and textured golden brown skin with freckles and a few age spots, delicate silver stud earring. An exquisite vintage ivory bathing cap covered in small molded butter-yellow petal details snugly encases her hair. Her shoulders are fully covered by a crisply tailored, pale mint green and white striped cotton buttoned shirt, nothing visible below her clavicles. Oblique strong summer sunlight from upper left, a little reflected mint light in her eyes. A fringe of dappled shadow.
Cinematic analog photograph in the exact color grade of the reference, antique Italian summer pale mint, muted golden glow, deep bottle green shadows. Beautiful out-of-focus pine trees in the distance along the lower horizon and a broad unbroken chalky pale sky on the RIGHT HALF. Simple lonely background, no water, no pool tiles, no poolside objects, no red at all, no other people. Optically precise focus on her eyes, quiet intrigue, unsentimental. Luxurious film stock, fine silver grain. One still with no subtitles, no text or symbols, no margin or border.
```
