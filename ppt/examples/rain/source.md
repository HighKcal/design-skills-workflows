# 비 오면 만나 · 이미지와 제작

[발표와 메일](README.md) · [디자인 비교](studio.md) · [제작 소스](../rain.mjs)

## 편집할 때

- [Diphylleia](Diphylleia.zip)의 TTF를 열 기기에 설치한다. [제작자](https://github.com/JAMO-TYPEFACE/Diphylleia)의 글꼴을 [Google Fonts](https://github.com/google/fonts/tree/main/ofl/diphylleia)에서 받아 TTF와 OFL.txt 원본을 함께 압축했다. Copyright 2022 The Diphylleia Project Authors. SIL Open Font License 1.1. TTF SHA256은 `a0f505e19758bbe69da3e1cdd89fac74e69e851aa82195a61c861bcee7a53293`이다.
- 글과 노트, 우산 그림의 위치와 확대 범위를 따로 편집할 수 있다. 우산 한 개는 투명한 PNG 한 장이다. 개별 물고기와 배경 이미지를 이루는 요소는 그림 안에 있다. 세 우산은 같은 방향으로 그린 서로 다른 이미지라 인쇄용 도안을 겹친 듯이 정확히 일치하지 않는다. 2~3장을 겹쳐 서서히 바꾸면 이 차이가 보일 수 있다. 전환 효과 없이 직접 넘긴다.
- [연구 환경](../../research/calibration.md#재현)을 갖춘 뒤 `ppt/`에서 실행한다. 다음번에는 D에 다른 새 경로를 지정한다. 글꼴은 이 명령에만 따로 지정한다. 세 폴더 아래의 `out/deck.pptx`를 연다.

```bash
(
  set -eu
  source tools/runtime.sh
  D="$PWD/.work/rain-confirm"
  mkdir "$D"
  unzip -q examples/rain/Diphylleia.zip -d "$D/font"
  printf '<fontconfig><dir>%s/font</dir><cachedir>%s/cache</cachedir><include>/etc/fonts/fonts.conf</include></fontconfig>\n' "$D" "$D" > "$D/fonts.conf"
  export FONTCONFIG_FILE="$D/fonts.conf"
  fc-match 'Diphylleia'
  for kind in room letter three; do
    "$RUNTIME_NODE" examples/rain.mjs "$D/$kind" "$kind"
  done
)
```

Ubuntu에서 각 PPTX를 LibreOfficeDev 26.8.0.0.alpha0로 열어 Poppler로 여덟 화면을 렌더링하고 제작 미리보기와 대조했다. 새 경로에서 재제작한 각 파일의 그림 정보·발표 노트·숨김 상태와 미리보기·렌더 PNG를 처음 결과와 대조했다. 그림 12개에 설명이 있다.

[문구 교체](../../runs/0016/frozen/draft/scripts/change_text.py)로 복사본을 만들었다. 발표 5장의 ‘첫 견본 제작 제안’을 ‘원단 견본 제작 제안’으로, 두 쪽지의 제안과 제목에서 각각 ‘제안합니다’를 ‘요청합니다’로, ‘비 오면 만나’를 ‘비 오는 아침’으로 바꿨다. 다시 열어 편집한 장만 달라진 것을 화면 및 압축 부품별로 확인했다. 실제 PowerPoint 재저장과 상영은 미확인이다.

## 여섯 장의 원본과 생성 지시

OpenAI 이미지 생성 도구로 이 기획을 위해 제작했다. 앞의 세 장은 투명 배경이다. 명령을 다시 실행할 때는 이 폴더의 원본 5개를 그대로 사용한다. 시험을 연출한 초기 시안 sample.png는 스케치의 참고 자료로 남겼다. 화면 속 물방울, 천과 거리는 모두 가상이다. 다른 제품 사진이나 리뷰 사진은 사용하지 않았다. 아래 지시에는 실제 그림에서 완전히 반영되지 않은 조건도 있다.

### [우산 전체](wet.png)

```text
Art direct a breathtaking original luxury Japanese design-shop product catalog photograph of ONE REAL open rain umbrella, exterior top, isolated as a single transparent PNG cutout on TRANSPARENT. Square composition from exactly perpendicular straight down, lens perfectly centered over the umbrella's tiny dark marine-blue capped ferrule. Absolutely no tilt. The entire eight-panel octagonal canopy with the eight little navy ball tips and eight curved seams is visible with about 6 percent free margin around all sides. A beautiful lightweight premium parasol made of matte warm ivory off-white woven fabric with a very narrow dark navy piping around the edge. No handle visible from above. One translucent moving veil of sparkling rainwater beads across the cloth. Tangible wet fabric, tiny corrugations at the stitched seams. Exquisite tactile REAL photographic lighting like a museum design object; strong detail. Transparent outside the umbrella.

The original textile screen print is the star: an energetic irregular shoal of a great many bold deep-ultramarine-blue sardines ranging from small to large swimming together in a curving whirlpool around the central spike in several concentric sweeping streams like a racing school of fish in the Mediterranean. The streams gather and disperse naturally with large channels of pale cloth in between, a luminous dramatic pinwheel against the warm ivory. A playful delight! An art director with a vintage cut-paper eye has drawn each fish independently in flat dark cobalt-blue ink, long streamlined bent fish silhouettes with triangular tails, a single natural unprinted ivory eye and tiny ivory notch of gill. Play with the negative spaces, intentionally varied densities, rich uneven inky edges, all flat pigment ON the fabric, not 3D fish. Exactly ONE exception, a very clearly isolated larger vivid VERMILION RED-orange fish with ivory eye swimming with them near the outer rim of the canopy at the 4:30 (lower-right) position. This red fish is the only red thing and its clean complete silhouette on ivory must catch the eye. Avoid symmetry of a logo. No seascape, no plant, no typography, text, numbers, logos, stickers, visible human, no additional umbrella, no water outside the product and no background or cast shadow outside the object. Beautiful contemporary Mediterranean independent-brand textile, an unforgettable real object photographed from above.
```

### [마른 우산](dry.png) · 참고 그림 [wet.png](wet.png)

```text
A minimal precise retouch of the referenced isolated product photograph on the same transparent square canvas. Keep the exact umbrella silhouette, size and position in frame, original lighting, shading, seams, tiny blue tips, navy piping, central blue dome, perspective and orientation. The task is to show the SAME product completely DRY, before the rain activates its pattern.

Erase ALL BLUE FISH from this ivory umbrella. Remove all rain beads from the fabric. Reconstruct the plain woven warm pale cream fabric perfectly where a blue fish used to be, keeping the way the cloth is pulled tight between eight raised seams. Keep exactly ONE fish, namely the existing VERMILION-red sardine on the lower right angled panel very close to its outer hem, facing down and to the left. Do not move, redraw or resize that vermilion fish with one small white eye, curved white gill and forked tail. Its center is at 80 percent of the image width and 78 percent of the image height, length about 20 percent of width. It is essential that the location, size, and angle of that little fish be the same as in the reference. No pattern anywhere else: a vast expanse of natural plain ivory woven cloth. Preserve the exact full square framing, not clipped. Transparent outside the umbrella, no background or other object.
```

### [몇 방울](spray.png) · 참고 그림 [wet.png](wet.png)

```text
High resolution luxury rainwear catalog photograph. Edit the attached umbrella in place. Preserve the transparent silhouette and the scale, lighting, exact centered top-down composition and angle. Keep the navy edge, the 8 seams, the tiny dark central ferrule. A product concept where the royal blue fish are invisible when dry and gradually show through the fabric under rain. The single vermilion fish is ALWAYS visible, printed on top — preserve its full color, exact shape, position and angle exactly as is.

We are photographing the first stage of a small splash of water falling on the cream umbrella near the single vermilion red fish. The fabric is PLAIN IVORY AND EMPTY for 80% of the canopy area: erase absolutely all blue fish outside the lower right octant and most inside. Leave ONLY a handful of the existing blue sardines immediately to the left of the original vermilion fish, over its head, in the lower right quadrant. Intermittent little patches of partial blue fish should be peeping through behind clear wet areas of irregular splashes of rain, distinctly lighter, softly faded denim blue fish fragments. The print disappears at the edges of each smaller wet patch. A couple of the little fish by the vermilion fish fully visible in the middle of the patch. A few individual realistic, glistening, silver raindrops beading and streaking across the finest woven ivory fibers around this wet spot. No splattered or dribbling ink. No new motifs, no other forms. The umbrella stays very well made, tactile, premium and beautifully lit. Outside the white umbrella completely transparent PNG, same as original.
```

### [거리](street.png) · 참고 그림 [wet.png](wet.png)

```text
A single magnificent unposed editorial street photograph for an independent Korean umbrella collection, horizontal WIDE 16:9 photograph with a strong cinematic frame, shot directly down from a pedestrian bridge during a steady summer shower. Capture an arresting moment of graphic beauty on dark rain-soaked charcoal slate pavement near a fish market in a port city. No writing visible. The signature subject in the photograph is the EXACT fully open eight-panel umbrella in the attached image, its luminous warm ivory fabric covered in the same flowing cobalt shoals of blue fish with one vermilion fish near the edge. Match its circular shoal direction, tip, little navy piping, bead-like dark-blue tips and shape precisely. Entire hero umbrella visible at (68% from left, 52% from top), occupying roughly 57% of frame height, wet with a few specular beads. Do not put a seam across the red fish. View from directly above. It is being carried by a real walking person in a dark coat and a glimpse of one vermilion ankle boot stepping out from under the edge. Their head and most of the body are naturally hidden by their own umbrella.

A few other pedestrians around it under PLAIN soot black or very dark charcoal umbrellas of similar size, partially cut off on top edge, far right edge, bottom edge. No more than four black umbrellas. Preserve clean negative space of dark wet pavement across most of the LEFT third with a subtle rain ripple or two, nothing bright, no text. Do not obstruct or overlap the fish umbrella. Let it truly pop. The dark empty space is beautiful real wet asphalt, highly textured. One or two silvery broken glints of sky on the pavement. Big soft daylight with luminous water reflections and a little muted red reflection by its tip; timeless 35mm reportage optics, very slight grain. No digital graphics, staged stock-photo look, montage, illustration, text, badges, brandmarks, symbols, graphic frames, borders, or watermarks. No background elements other than wet ground, puddles, umbrellas and their mostly-hidden walkers. Full bleed landscape 16:9.
```

### [탈락한 견본 사진 시안](sample.png) · 참고 그림 [spray.png](spray.png)

```text
Create a photorealistic studio photograph of one beautiful textile design concept for a premium independent brand, not a technical diagram. Refer to the attached image for the cream rainwear fabric, the vermilion and cobalt fish motifs and the thin navy piping only. It is a photographic concept of a test to be done, NO full umbrella present. Landscape 3:2 shot. View straight down on an art director's worktable painted a rich and very dark matte ultramarine blue. On the right two thirds, one large rectangular cut sample of this ivory cloth with a pinked finely zigzagged edge, a tiny pale shadow, hand-screenprinted with the same single vermilion sardine looking down and to the left, and one faint little cobalt fish nearby. A realistic adult person's right hand enters partially cropped from the top-right holding a clear slim glass pipette, small drop of pure water hanging over the textile, focus on the clear drop and the weave. One or two rounded beads of water on the fabric. The red fish is about one fourth the length of the sample. Another couple little sharp blue fish are emerging in a tiny moistened zone RIGHT next to the drop and the red fish. Around the rest of the cloth just pure dry white canvas. It is a single large, refined, real product concept photograph, with the crisp warmth of directional morning light through an open studio window. A slight palpable wrinkle in the fabric, just enough to see it is cloth. No other props and no text or logos anywhere. Make the sample and the striking pipette with the droplet LARGE; the image will be cropped to the right two thirds. No extra hands, no detached fingers, no extra pipettes, no labels or containers.
```

### [견본 계획 스케치](draw.png) · 참고 그림 [sample.png](sample.png)

```text
Reimagine this studio visualization as a gorgeous loose, pre-production designer's concept sketch on warm ivory artist paper, landscape wide aspect 16:9; a vivid counterpoint to the studio photograph. PEN AND INK ONLY. A delightful observational drawing, drafted with a real ultramarine fine fountain pen and a few bold dry cobalt and vermilion gouache brushstrokes. Two-colour risograph quality; imperfect overlaps, strokes of varying line weight, a few searching contour lines and faint construction marks, no digital rendering. Very clearly a proposed idea still on the drawing board. The background and ground are the actual same warm paper, full bleed. Leave the ENTIRE LEFT 42% of the page as unmarked paper, in which I will typeset text separately. No dark background. No text, numbers, letterforms, frame, icons, logo or drawings on the left side.

On the RIGHT side ONLY: draw at a generous scale the elegant hand from the upper-right holding a glass pipette, a perfect single drop of clear water about to fall from the tip, a beautifully simple clothes designer's swatch of fabric with a recognizable sawtooth edge in an oblique perspective sitting beneath the pipette. Exactly ONE small bright vermilion orange fish screen-printed across the bottom of the little ivory sample, two faint outlines of little fish beside it suggested in a few delicate pen strokes. A few tiny pen marks emulating reflections at the water surface and crosshatching at the edge of the fabric to ground it, rich palpable paper atmosphere. Let the hand have the assured economical lively line of a couturier's sketchbook, croquis with exquisite real anatomy. Keep one hand realistically pinching the pipette at the very top edge of the composition. The tip and falling drop at 71% of image width. The fish must still be the very vivid well-defined red-orange fish from the original. A charming self-contained editorial illustration that makes the planned experiment clear. No words or arrows, no grey photographic tones, no photography, blank paper only on left.
```
