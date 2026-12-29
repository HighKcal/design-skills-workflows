# 세 번째 장을 만드는 두 의뢰

2026-12-29. [가설](turn_cue.md)·[예비 독해](turn_reading.md)·[새 비교 절차](turn_pairs.md). 인상적인 전환을 한 곳 고칠 때를 따로 시험한다. 두 의뢰는 이전 조사나 평가법 연습에 사용하지 않은 가상 사례다. 총괄은 1·2·4장, 3장의 대사와 내용, 그림을 제작했다. 첫 제작 전에 3장에 임시 글자 Test만 넣어 양쪽 과제에서 공통 장면이 그대로 렌더링되는지 확인했다. 3장의 정답 예시는 만들지 않았다.

## 폴짝!

1분 동안 가족과 진행한다. 장난감 세 마리가 보이던 무대에 한 마리의 세 순간이 나타난다. 화면에 쓸 말은 셔터 세 번과 점프 한 번의 소리다. 두 검토자는 마지막에 ‘뛸 때마다’만으로는 공중과 착지 때 모두 손뼉을 칠 수 있다고 지적했다. 첫 확인 문제는 공중에 처음 보일 때마다 한 번이라고 명시했다. 추가 문제는 중간에 공중 동작이 두 사진에 걸쳐 나온다. 이를 알려 주는 지문은 기존 답을 먼저 받고 제시한다.

색과 자세가 다른 장난감 네 모습을 한 이미지에 담았다. 빨강에도 노란 별이 있다. 색, 표시와 순간을 함께 확인한다. 발화 117음절, 기다리는 시간 13초다. 한 장에 진행 1초를 더 가정하고 초당 3.5음절로 읽으면 가장 짧은 첫 장에 1.57초가 남는다. 관객이 언제 답할지는 확인하지 않았다.

## Coppia

[영어 의뢰](series10-next/brief/request.md) · [판정 계획](series10-next/bench/plan.md). 앞에서는 48명이 동시에 쓸 세트가 필요했다. 다음에 창고에서 센 48은 낱개 수다. 28개의 잔과 20개의 받침을 합쳐 20세트를 차리면 잔이 8개 남는다. 따로 더 살 양은 잔 20개와 받침 28개다. 완성 세트로 산다면 몇 개냐는 질문에 두 검토자가 모두 28인분과 낱개 48개라는 다른 해석을 발견했다. 아직 차리지 못한 손님마다 한 세트를 배송한다고 명시했다. 받침 다섯 개를 더 찾아내는 조건은 뒤에만 보여 준다.

표지에서는 컵과 받침을 따로 기울였다. 주문을 말할 때는 컵을 받침의 오목한 곳에 포개어 보이게 했다. 두 사진을 얹은 첫 시도에서는 컵이 받침 가장자리에 올라가 보여 같은 제품의 조립 장면을 따로 만들었다. 이미지가 가상의 제안이므로 부품 간 실측 치수 일치는 요구하지 않는다. 4장의 주문량에서 3장의 재고를 거꾸로 계산할 수 있다는 반론 때문에 3장 직후의 단독 독해에서 수량의 뜻을 확인한다.

## 재현 준비

`ppt/`의 작업 폴더에서 Bash로 실행한다. 전용 폴더가 이미 있으면 새 경로를 사용한다. 두 글꼴은 각각 [Bagel Fat One](../examples/post/BagelFatOne.zip)과 [Barlow Condensed](../examples/combloux/Barlow-Condensed.zip)이다. 재현 때도 이 환경에서 [공통 명령](protocol.md)을 쓴다. 제작 모듈의 사용법은 두 의뢰에 같이 들어 있다. 기본 공통 모듈의 보존과 재렌더 검사는 발표 스킬의 효과로 세지 않는다.

```bash
source tools/runtime.sh
D=$(mktemp -d "$PWD/.work/ten.XXXXXXXX")
mkdir -p "$D/font"
unzip -qn examples/post/BagelFatOne.zip -d "$D/font/toys"
unzip -qn examples/combloux/Barlow-Condensed.zip -d "$D/font/sets"
printf '<fontconfig><dir>%s/font</dir><cachedir>%s/cache</cachedir><include>/etc/fonts/fonts.conf</include></fontconfig>\n' "$D" "$D" > "$D/fonts.conf"
export FONTCONFIG_FILE="$D/fonts.conf"
fc-match 'Bagel Fat One'
fc-match 'Barlow Condensed'
```

## 첫 제작 전 대조값

앞 여섯 개는 `lab.signature`, 나머지는 각 파일의 SHA-256이다. 0027·0028에 들어갈 자료는 첫 `brief`와 `bench`이고, 영어 의뢰에 들어갈 것은 `series10-next` 아래 복사본이다. 먼저 본 실험 결과에 맞춰 이후 의뢰를 고치지 않는다.

| 대상 | 확인값 |
| --- | --- |
| `brief` | `8bd1077913f8179b81046ee995af592595a9058ddd3b8b3e4f25397ff1c0afb0` |
| `bench` | `68e4ff25f6808cac1fff1c21b74c32e76e4794f30efd9e6d1ed74fd961c2d791` |
| `research/series10-next/brief` | `e17310e10d1395ba286b528665d9e602bd15ec309e4ad4e7942185aba01c5c9c` |
| `research/series10-next/bench` | `f09eb41578576b0ba671e1fe399265ed27671ab19f1a71f44aac4950144dffc1` |
| `draft` | `102fca32f67487ae5f4c3a746e33a3723b3a2919cd34452439ee27ff798169eb` |
| `runs/0002/frozen/draft` | `c18e69a4345160298eb22de93efe75ae1d34b42ca7c949df01778410d1e0dcc3` |
| `research/turn_cue.md` | `d12d18c699002aa249dc8147ff2ab32835a654c6946826435a234fc4f7e59b15` |
| `research/turn_reading.md` | `e67a7dde0327cf8c07464a597e64e807d821e3093449b1b21e3d07d86a4712ff` |
| `research/turn_pairs.md` | `733a0e3744a087ec2dacc1939c87d2b204cc8a8c506a1967535ac2d63933ed2a` |
| `research/protocol.md` | `17d81fc341c91241373cc4fa4db99b9982c27765b2f00fc028976240ae4eb362` |
| `research/hardest.md` | `218648cbbb5cbe182363c44f7f63cf07fa6e9fd7fc9b44be3ed0f435a500491e` |
| `tools/prepare_reading.py` | `c3bfb631a6c3181ea7e443fea48f07e29f85f2276d30b33dac300786a2e447db` |
| `examples/photographs.mjs` | `3e29cb2f0393a22c01d3b75c948f1bdeee10f612b894c4cf5deb517ace95674f` |
| `tools/engine.mjs` | `362b29caf0258bda5527b6cf61e8d0efa45a68291c6b48e52b3d1f63625303fd` |
| `examples/post/BagelFatOne.zip` | `f10149c6139b494505b333d256c4b37d0634d56682634ec8968a40104f4df587` |
| `examples/combloux/Barlow-Condensed.zip` | `1692f2b91294b04a2c32c7c9824ec4cfc2b672fb1146db699eb522e1dec05085` |

## 원본 그림

OpenAI ImageGen에서 투명 배경 옵션으로 제작했다. 재현에는 생성한 PNG의 원본 바이트와 편집 가능한 사진 자르기를 쓴다. 아래는 최초 생성 요청이며 같은 그림이 다시 나올 것을 전제하지 않는다.

### 개구리 네 자세와 색

```text
Create a SQUARE high-resolution transparent PNG product contact sheet, absolutely NO backdrop. Four large individual isolated vintage tin frog toy cutouts placed precisely one per quadrant with clear, wide transparent gutters at the center horizontal AND vertical axes. This is a set of FOUR source assets for manual PowerPoint crop, one object within each quadrant, separated by transparent air. No panel marks, no lines, no text, no shadows on a ground.
Art direction: irresistible joyful hand-painted postwar Japanese pressed-tin jumping frogs, shot in a luxury toy collector's studio. Characterful genuine metal seams, tiny brass hinge pins, fine wear in glossy enamel, cream round pop-up eyes with glossy black pupils, goofy red painted smile, one very conspicuous yellow five-pointed star on the shoulder. White specular reflections. All pictured from the same near-side profile at eye level, nose pointing RIGHT, show the entire toy at all times. Crisp gentle softbox lighting, tactile photoreal handcrafted toys, slightly chubby. These are actual spring toys, NO key sticking out. No writing or logos.
Upper left quadrant: a squat scarlet vermilion red tin frog, with a little ivory heart painted on the side. Resting with legs folded.
Upper right: the star of the show is bright emerald green, yellow star painted on his shoulder, resting in his squat position with both legs folded.
Lower left: glossy vivid cobalt blue tin frog, a round yellow spot on its side, resting legs folded.
Lower right: the SAME emerald green toy from upper right with its identical smile and yellow star but fully leaping, little front feet reaching forward to the right and long hinged back legs stretched out straight trailing to the left as if springing across a gap. A single clean non-blurred jump, no motion strokes, nose up, no ground. It is essential this pose clearly differs from the three squat friends.
All FOUR are individual studio objects, entire silhouette of each inside its assigned quadrant with generous transparent space around every foot. No shadow puddles, no connecting elements, no letters, no numbers.
```

### 잔과 받침

```text
A striking tall 2:3 editorial catalogue sheet consisting of TWO utterly separate studio OBJECT CUTOUTS for a luxury porcelain studio. Transparent background, no table, no base shadows. Put ONE object centred in the TOP HALF, and the other centred in the BOTTOM HALF. Leave wide transparent space in the middle between the items so they can be independently cropped.
The TOP CUTOUT is a sculptural espresso cup in the deepest electric ultramarine lapis cobalt blue glossy handglazed porcelain. Thick cylindrical body slightly flared out at lip, tiny foot, a remarkable oversized solid circular handle with round central finger hole on the RIGHT. The hue is RICH vivid luminous Yves-blue cobalt with a fine speckled handmade glaze and crisp long cream softbox reflections. Open empty cup seen slightly from above with a blue interior and pale thin rim reflection. No saucer near the cup.
The BOTTOM CUTOUT is a single separate glossy persimmon orange-red glazed porcelain SAUCER. No cup on it. A very shallow beautiful circular plate with gently upturned edge and small indented ring for the cup's foot in its center. A rich fiery vermilion color contrasting gorgeously with the blue. Viewed slightly from above so the well for a cup is unmistakable.
Beautiful high-end art direction reminiscent of a bold Italian design catalogue, impeccable ceramic craft, geometric Bauhaus object, luminous and hyper-real, soft window lighting. Closed silhouettes framed with comfortable margins. No letters, no graphics, no scratches, no food/drink or other props, no visible environment. Both are isolated in air, no cast shadows. Cup and plate separated by transparent space — NOT a cup sitting on a saucer.
```

### 한 세트 · 바로 위 원본을 참조

```text
Make a companion photograph USING THE EXACT TWO PORCELAIN OBJECTS IN THE REFERENCE IMAGE. This time they are physically assembled: the exact cobalt glossy porcelain demitasse SITS STILL ON ITS orange-red vermilion porcelain saucer. The cup's small base is firmly centered in the saucer's circular indentation in physical contact, realistic occlusion beneath its foot, a faint cobalt reflection on the saucer, gorgeous natural highlights. Preserve their exact silhouette, color, surface, round handle on right, gently flared rim. The cup and saucer must look like the same objects as in the input. Match the mouth of the cup and the plate with the same perspective. Photograph from about 23 degrees above the horizontal, just enough to see the ellipse around the rim of the empty cup and some of the surface of its plate. Entire SINGLE SET, all edges of both objects within frame. No drink, no logo, no text, no prop. Square composition, centered and fully visible, large, tight but comfortable breathing room. Premium contemporary Italian art catalogue product photography. Isolate the single assembled product SET with a clean, realistic alpha edge on TRANSPARENT background, cut out the hole in the handle wherever no porcelain is behind it. No ground plane, no outside shadow or halo.
```
