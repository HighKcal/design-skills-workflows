# 이쪽저쪽 그림 원본

이쪽저쪽은 발표 연출을 시험하기 위한 가상 브랜드다. 색연필 열두 자루에 서로 다른 스물네 색이 있다는 설정을 썼다. 그림 두 점을 2026-12-28에 내장 ImageGen으로 새로 만들었다. 실물 제품 사진이나 직접 그린 그림이라고 소개하지 않는다. 프롬프트의 치수는 요청한 값이다. 실제 자르는 위치는 생성된 원본에서 정했다.

| 원본 이미지 | 크기 | PowerPoint에서 고칠 수 있는 범위 |
| --- | --- | --- |
| [두 색으로 칠한 자루 열둘](pencils.png) | 2172 × 724, 투명 배경 | 한 자루 전체나 한쪽 촉이 보이도록 자른 그림마다 위치, 회전과 자르기를 바꿀 수 있다. 심과 나무가 한 사진 안에 들어 있다. |
| [바다에 뜬 해](sun.png) | 1672 × 941 | 종이 바탕, 해와 물결을 같은 원본의 서로 다른 부분에서 골랐다. 개별 연필 자국은 한 그림의 일부다. |

같은 입력을 다시 생성하면 그림이 달라질 수 있다. [제작 코드](../duo-art.mjs)는 저장한 PNG 두 파일을 그대로 읽으며 재생성을 필요로 하지 않는다. 하나의 그림을 고쳐도 다른 장에 자동 반영되지 않는다. 열두 자루가 있는 장에서는 각 개체에 별도의 자르기와 그림 설명이 있다. 사진을 바꿀 때는 설명·자루 수·두 색의 짝도 확인한다.

## 색연필 원문

`transparent_background=true`. SHA-256 `b2b0e38fba2a3fbdc410ca17d48bb83b3b42f1b56de735ed00e23a67f469773f`.

```text
Use case: product-mockup. Create a single, exquisitely lit large-format studio product cutout for a premium double-ended colored pencil launch. Wide landscape frame, true alpha transparent background. Only the set of pencils, no letters or captions.

STRICT OBJECT COUNT AND ARRANGEMENT. Precisely TWELVE double-ended colored pencils, one unbroken long horizontal pencil per row, aligned exactly above one another, with generous strips of completely empty transparent space between the rows. All twelve left tips and all twelve right tips clearly visible inside the frame, all tips aligned in two perfectly straight columns, same lengths, level horizontal shafts, all optically parallel. Perfect 90-degree overhead orthographic view. No foreshortening. Thin and elegant, each pencil about 22 times longer than its thickness. Fill 94% of the width. A neat symmetrical packshot isolated from any ground.

Each single pencil is double ended and sharpened to a precise exposed cedarwood point with visible pigmented core at BOTH ends. Each hexagonal wood pencil has TWO vivid solid satin lacquer colors which meet in a perfectly crisp butt joint precisely halfway along the shaft. The lead at either point exactly matches its half of the shaft. Top pencil left is deep cobalt blue, top pencil right is vibrant tangerine orange. The remaining 11 rows have distinct pairs of rich cool and warm hues, from sky, cyan, teal, jade, forest green, lime, lilac, violet, indigo, black, brown on the left to lemon, golden yellow, mango, peach, deep salmon, vermilion, crimson, raspberry, pink, magenta, burgundy on the right. All 24 hues distinct.

Photoreal tactile luxury art supply catalog, very high optical resolution, actual wood grain on carefully whittled tips, crisp faceted lacquer highlights and fine pigment cores, soft side lighting from top left. No writing at all, no marks, no patterns, no brand, no box, no erasers, no strokes, no color chips, no props, no external shadow, no watermark, no reflection, no ground plane. Leave a healthy transparent gap between each pencil.
```

## 풍경 원문

`transparent_background=false`. SHA-256 `985b9b726570306434dee84f9bb96398454c074383ac1fd5a2db186a9895e5d6`.

```text
Use case: illustration-story. An original contemporary Korean art-book cover illustration, artwork only, landscape 16:9. Make a breathtaking, stripped-back print on a sheet of milky warm white uncoated drawing paper. A still, massive tangerine sun at the boundary of a deep cobalt-blue ocean, drawn by hand ENTIRELY with two colored pencils. A saturated irregular orange disk is at x=71% of the width, center y=43% of the height, its diameter about 42% of the height. The low blue curving horizon meets and cuts off the bottom sliver of the sun at 61% of the height. From the horizon all the way to the lower edge, make the sea with confident broad lateral scribbled cobalt blue pencil, energetic and rough, groups of thick dry interlocking strokes varying from densely crosshatched ultramarine at the bottom to thin long contrasty wave crests, and narrow uncolored highlights. Leave some warm white paper tooth shining through even saturated strokes. A narrow broken vertical path of orange pencil hatching reflected in the water below the sun. Orange disk has beautiful visible side-to-side wax stroke direction, slight imperfect perimeter. A quiet, vast empty untouched sky area left of the sun and above the water for separately placed copy. Bold graphic poster composition at a distance, hand-drawn pigment at close range. Flat overhead high-resolution scan of real handmade original art, no border, light warm even illumination. Very restrained. Use ONLY cobalt blue, saturated tangerine orange, and paper. No typography, no letters, no pencil objects or tools, no people, no ships, no land, no clouds, no birds, no logos, no gradient, no watercolour, no vector-perfect geometry, no 3D effects, no contact sheet, no mockup.
```
