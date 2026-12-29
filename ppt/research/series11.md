# 새벽 택시와 Riva

2026-12-29. [첫 구도 뒤에 여는 네 장](borrow_actions.md) · [제작·관람·채택 조건](tracing.md)

## 강연과 제안

1. **새벽 택시** 두 차례. 영화 편집 수업을 여는 한국어 90초다. 낮의 염전과 밤의 터널을 잇는다. [Videomaker의 Screen Direction, 기본 원리와 좌우 반전 단락](https://www.videomaker.com/article/c3/7400-edit-suite-the-mysteries-of-screen-direction/)에서 화면 방향과 실제 지리의 차이, 반전할 때 간판 글씨 문제가 생기는 예를 확인했다. [StudioBinder의 의도적인 혼란 단락](https://www.studiobinder.com/blog/what-is-screen-direction-in-film/)을 참고해 이 영화의 두 조건으로 범위를 좁혔다. 제작진이 요청한 촬영분 선택을 맞혀도 세 컷의 영화감이 전부 원본에서 왔다면 시각적 발상을 별도로 확인할 수 없다.
2. **[Riva](series11-next/brief/request.md)** 두 차례. [매장별 판매 판단](series11-next/bench/plan.md)을 다시 할 수 있는 영어 5장이다. 수량은 가상 자료다. 매장마다 피스타치오 구매율이 10%p씩 높지만 전체 구매율은 블러드오렌지가 30%p 높게 설정했다. 맛별로 120명이지만 구성비가 달랐다. 서로 다른 제안 인원과 실제 구매 수를 혼동하지 않는지 검토한다.

[영화 제안서 Low Season](../examples/lido/README.md)의 같은 얼굴을 다시 보는 순서와 [Coppia](../examples/coppia/README.md)의 인원별 세트 문제를 되풀이하지 않았다. 두 새 의뢰의 스틸·제품·수치·정답은 스킬 사례나 예비 시안에 쓰지 않았다. 같은 유형에 두 번씩 독립 제작한다. 두 번째 의뢰는 처음 두 짝이 끝나면 위 폴더에서 `brief/`와 `bench/`로 옮겨 쓴다. 이전 회차의 자료는 각각 동결본에 보존한다.

## 먼저 읽히고 수정한 부분

서로 관련 없는 두 AI가 원자료와 의뢰를 다른 순서로 읽었다. 택시는 전진한다는 전제를 사진에서 새로 알아낸 단서와 구분했다. M은 전조등이 왼쪽이라 뒤집으면 방향만 맞고 TAXI가 거꾸로 된다. K 뒤엔 R이 가능하다. 다음 회차에 물리적으로 귀로에 오른다고 화면의 반대편을 향하는 것은 아니므로 그 의도를 질문에 명시했다.

두 AI 모두 “왜 지난번 합계만으로 결정하지 않느냐”는 첫 질문이 차이를 미리 알려 준다고 했다. **지난 주말과 이 주말을 동료에게 설명해 달라**고 바꿨다. 20명과 80명으로 매장 인원만 바꾸는 두 번째 질문은 여전히 양쪽에서 같은 맛이 앞섰다. 실제 표의 한 칸을 고치는 질문으로 변경했다. 새 독립 독자 두 명이 18명에서 12명으로 정정되면 예상 60개가 45개로 바뀌어 50개가 앞선다고 읽었다. 네 사람 모두 택시 조건을 만족하는 조합을 하나씩 찾았다. 새 회차에서 방향만 바뀌는 조건은 둘 중 하나를 찍어 답할 수 있어 반전 검토까지 요구한다.

## 재현 준비

`ppt/`에서 Bash로 실행한다. 로컬 작업 폴더를 새로 만든다. [한국어](../examples/dispatch/IBM-Plex-Sans-KR.zip)와 [영문 산세리프](../examples/combloux/Barlow-Condensed.zip), [영문 세리프](../examples/lido/Instrument-Serif.zip)를 설치하지 않고 읽는 방법이다. 제공된 시안과 완성본 모두 같은 [저작 도구](../examples/photographs.mjs)를 쓴다. 완료한 회차는 [공통 재현 안내](protocol.md#원격-저장소에서-다시-볼-때)대로 새 하위 폴더에서 확인한다.

```bash
source tools/runtime.sh
D=$(mktemp -d "$PWD/.work/eleven.XXXXXXXX")
mkdir "$D/font"
unzip -qn examples/dispatch/IBM-Plex-Sans-KR.zip -d "$D/font/plex"
unzip -qn examples/combloux/Barlow-Condensed.zip -d "$D/font/barlow"
unzip -qn examples/lido/Instrument-Serif.zip -d "$D/font/serif"
printf '<fontconfig><dir>%s/font</dir><cachedir>%s/cache</cachedir><include>/etc/fonts/fonts.conf</include></fontconfig>\n' "$D" "$D" > "$D/fonts.conf"
export FONTCONFIG_FILE="$D/fonts.conf"
for f in 'IBM Plex Sans KR' 'Noto Serif CJK KR' 'Noto Sans CJK KR' 'Barlow Condensed' 'Instrument Serif' 'Liberation Sans'; do fc-match "$f"; done
```

## 첫 쌍을 만들기 전에 기록한 대조값

```text
2ac8dd68858fd9dbcb9d08764faa791d8446b8e83e89a31ff249a3505f4cfdc1 brief
970077590e939705737372c25e563cf33a113cfe714e153d41233b7c935f39e9 bench
e3f12d4e51625351d23ee21aa2ae57dde7d5262c2892e64908c6a63da6151f0f research/series11-next/brief
1abd5c1be7006441292b037706ecb8c49a97cd7067b274c3aefe77f2bf687d00 research/series11-next/bench
868aecf325e38655089fcde7aea05b6da28cd25fb57cda8e4f4d4a607c9c770c draft
c18e69a4345160298eb22de93efe75ae1d34b42ca7c949df01778410d1e0dcc3 runs/0002/frozen/draft
```

```bash
python3 - <<'PY'
from pathlib import Path
import lab
for base in ('brief','bench','research/series11-next/brief','research/series11-next/bench','draft','runs/0002/frozen/draft'):
 print(lab.signature(Path(base)),base)
PY
```

## 가상 원본을 만든 조건

이미지 생성은 실제 촬영이나 물리적인 소품 연결을 보장하지 않는다. 세 장면의 기사와 세부 반사, 촬영 각도는 다를 수 있다. 차 앞쪽과 문 글자를 가르칠 수 있는지 그림을 확인했다. 제품 두 개는 같은 투명 시트에서 각기 자를 수 있다. 같은 문장으로 재생성할 필요 없이 회차별 저장 원본을 사용한다.

### K · 염전

Create one original cinematic fictional feature-film still in a widescreen 16:9 horizontal frame, a real location photograph on gorgeous slightly grainy color negative film. No borders, no writing except the single word on the cab. A scarlet red compact four-door vintage 1970s sedan TAXI is driving to the RIGHT on a straight road along brilliant white pastel-pink salt flats, against a muted turquoise sky, an immense hazy blue mountain far in the background. Dawn light. Rigidly side-on, shot from a passing car, camera low, close to ground, tracking, fast horizontal streak of rough dark road in bottom foreground, crisp car silhouette, some wheel motion, reflections in the side windows, an unrecognizable driver silhouetted. A traveling postcard of cinematic magical realism, highly sophisticated art direction, sun glint off a fine chrome bumper. Strong contrast of vermilion paint, pale pink-white landscape and a huge blue sky. Frame like a real instant from an arthouse road movie.
COMPOSITION: entire taxi fills about 49% of picture WIDTH, slightly to LEFT of center with open space on right. Wheels about two thirds down frame. Entire car and some road clearly seen. Car's FRONT bonnet and ROUND headlights on RIGHT, short back trunk, tail on LEFT, tiny golden yellow unlettered light on roof. On the red FRONT DOOR is a VERY legible large word TAXI in straight bold uncomplicated cream white block sans-serif capitals in one horizontal line. Exactly normal spelling TAXI from left to right. The letters clearly stand out by themselves. No other words, numbers, no watermark, no diagrams, no other buildings, people or cars. No taxi checker pattern, no other markings. No snow, no sea, no clouds.

### M · K를 참고한 터널 첫 촬영분

Create the following SECOND original landscape 16:9 photograph, a new movie still of the same vintage scarlet-red sedan with the same chrome, same tiny yellow roof beacon, same male driver, film grain and bold cream TAXI on the front door. Preserve the identity of this exact car, but CHANGE the direction it is driving. It is now going towards the LEFT of the image, nose and headlamps ON THE LEFT and trunk with taillights on the RIGHT. Driver's profile facing LEFT. The word on the LEFT SIDE FRONT DOOR still reads normally, very legibly TAXI in cream, T before A before X before I, only one occurrence, no other type. No mirrored letters. We are filming from the opposite bank!
NEW SCENE: It is night. Deep cobalt blue shadows, bright golden highlights streak across the side windows. The taxi zooms through an empty dark concrete highway tunnel. A rhythmic rush of amber sodium lights blurs across the tunnel ceiling. A horizontal luminous line of light at waist height. Luxurious contrast in moving reflections across glossy red paint, tungsten headlamps shining to the LEFT. Atmospheric, photoreal and haunting arthouse road movie, vibrant kinetic tracking shot. Look across the road down at the whole car from JUST SLIGHTLY ABOVE, subtle three-quarter front side angle. Keep it driving on a level road, further away, entire car and road in frame, its body length occupies half the width of the picture, room for movement on the LEFT. No signs or subtitles. One single photographic image from edge to edge.

### R · M, K 순서로 두 그림을 참고한 터널 두 번째 촬영분

Generate another possible camera angle from this same fictional road movie. Use the FIRST provided photo as a reference for the setting (the dark tunnel and amber ceiling lights) and the SECOND photo as a reference for the CAR and DIRECTION of travel, especially where the headlights are and where the driver looks. A third original landscape 16:9 movie still. No margins. No new writing.
In this new shot the exact same red 1970s taxi drives towards the RIGHT in the dark amber-lit tunnel (unlike the tunnel photo, it is moving to the RIGHT). Bright circular headlights and grille at RIGHT of car. Nose RIGHT. Rear trunk at LEFT. MAN LOOKS RIGHT. Correctly spelled and highly visible large cream word TAXI left-to-right on the front SIDE DOOR. TAXI is the only text, no letters reversed, no other words anywhere.
The camera is NOW PANNING FROM THE OPPOSITE SIDE OF THE ROAD, VERY LOW TO THE GROUND AND CLOSE to the spinning chrome wheels of the speeding taxi. Premium dynamic tracking shot, rear three-quarter side view, deep dark shadows, car is fully in the frame, fills about 80% of picture width. Brilliant golden-orange light streaks sweep in perspective into the distance at far RIGHT. Glints of reflected ceiling lights on polished red paint. Nostalgic 35mm colour negative, fine film grain. Precious luminous, magical cinematic atmosphere. Strong car silhouette. One photo in a film, not a composite, no captions, branding or other vehicles.

### Riva · 제품 두 가지

Wide 3:2 single studio product photograph. Two absolutely exquisite isolated, straight-on full-size artisan ice pops on a fully clear TRANSPARENT alpha background. They float at the same height. Parallel VERTICAL classic silhouettes perfectly upright, rounded top, long almost straight sides ending in a flat bottom, little light blond wooden popsicle stick out the bottom of each. Same height and same width, very slight depth, seen head on. SEPARATED cleanly with ample empty space around each. Absolutely NO OTHER OBJECTS, no lettering, packaging, no surface or floor, no drop shadows. Each of these TWO frozen treats would be a gorgeous, deeply tactile hero of a sophisticated midcentury Italian riviera summer advertising campaign. Playful still life. Strong hard sunshine from top left, crisp details of minute ice crystals, tiny specular highlights and beads of condensation. Incredible saturated real colour.
Left centre 25% from left: a deep scarlet-orange semitranslucent BLOOD ORANGE sorbet pop with a single thin slice of blood orange set vertically INTO its face, luminous and translucent with visible red citrus segments and glowing golden-orange rind.
Right centre 75% from left: a rich, opaque pale green PISTACHIO gelato pop with a lavish ridge of finely chopped, fresh, brilliant chartreuse pistachio nuts embedded in its upper third, dense at the top, cascading to a few specks below. A few narrow white veins of softer cream in pale green. Gorgeous ice texture. No bite marks, no drips, no crumbs on either side. The appeal of two perfectly different tastes, an authentic food stylist shot on a Phase One camera. Large vertical objects fill 90 percent of frame HEIGHT, centered in their respective halves. No shadows outside silhouettes. Keep the background transparent.
