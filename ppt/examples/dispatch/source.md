# 마지막 차의 가정과 재현

[작품과 진행법](README.md) · [배치를 바꾼 근거](studio.md) · [제작 코드와 산술 확인](../dispatch.mjs)

## 준비한 문제

가상의 물류센터다. 아래 수는 한 시간 동안 들어온 상자와 상차 인력의 처리 한도를 나타내며 단위는 개다. 이전 대기는 없다. 트럭 한 대에는 480개까지 실을 수 있다. 10분마다 한꺼번에 도착하며 그 직전까지 기다리는 물량과 함께 처리한다. 상자는 나누지 않는다. 도착량, 기초 인력, 지원 가능한 시간과 효과를 고정한 모의훈련이다. 실제 권장 인력이나 작업 속도와 무관하다.

| 구간 시작 | 22:40 | 22:50 | 23:00 | 23:10 | 23:20 | 23:30 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 새로 도착 | 40 | 80 | 80 | 80 | 100 | 100 |
| 기본 한도 | 40 | 80 | 80 | 80 | 80 | 80 |
| 22:40부터 10분 지원 시 구간 끝 잔량 | 0 | 0 | 0 | 0 | 20 | 40 |
| 23:20부터 10분 지원 시 구간 끝 잔량 | 0 | 0 | 0 | 0 | 0 | 20 |
| 23:30부터 10분 지원 시 구간 끝 잔량 | 0 | 0 | 0 | 0 | 20 | 0 |

지원하는 한 구간만 한도에 40을 더한다. 각 구간의 실제 상차량은 **현재 대기량과 새 도착량의 합**과 **구간 한도** 중 작은 값이다. 합에서 상차량을 뺀 것이 다음 시각에 이월되는 상자 수다. 대기량은 다음 도착분을 더하기 직전에 센다. 지원 시각이 달라도 매번 도착량과 한도의 합은 각각 480개다. 23시 40분에 남은 물량은 비어 있던 작업 시간에 실을 수 있었던 수와 같다.

화면만 고쳐도 다른 표의 값이 따라 바뀌지는 않는다. [소스](../dispatch.mjs)의 `schedule`에서 대안별로 모든 수를 다시 계산한다. 마지막 두 구간을 120·80과 90·110으로 바꾼 경우도 검산한다. 새 문제로 바꾸려면 입력과 기대값을 함께 검토하고 결론, 발표자 노트와 그림 설명도 다시 읽는다.

## 같은 화면을 만들려면

[연구 환경](../../research/protocol.md)을 갖춘 뒤 `ppt/`의 Bash에서 실행한다. 쓰지 않은 작업 폴더명을 사용한다. [IBM Plex Sans KR](https://raw.githubusercontent.com/google/fonts/main/ofl/ibmplexsanskr/METADATA.pb) Regular·Bold 두 파일을 바꾸지 않고 [SIL Open Font License 1.1](https://raw.githubusercontent.com/google/fonts/main/ofl/ibmplexsanskr/OFL.txt)과 함께 [묶었다](IBM-Plex-Sans-KR.zip). 서체 설정은 이 셸에서만 쓴다.

```bash
(
  set -eu
  source tools/runtime.sh
  D="$PWD/.work/dispatch"
  mkdir "$D"
  unzip -q examples/dispatch/IBM-Plex-Sans-KR.zip -d "$D/plex"
  printf '<fontconfig><dir>%s/plex</dir><cachedir>%s/cache</cachedir><include>/etc/fonts/fonts.conf</include></fontconfig>\n' "$D" "$D" > "$D/fonts.conf"
  export FONTCONFIG_FILE="$D/fonts.conf"
  fc-match 'IBM Plex Sans KR'
  for kind in live memo compare paper; do
    "$RUNTIME_NODE" examples/dispatch.mjs "$D/$kind" "$kind"
  done
  python3 tools/rehearse.py "$D/live/out/deck.pptx" --rates 3.5 4
)
```

| 실행 인수 | PowerPoint 파일 | 장 | 표 | 그림 |
| --- | --- | ---: | ---: | ---: |
| live | [마지막 차](마지막-차.pptx) | 9 | 3 | 10 |
| memo | [마지막 200개](마지막-200개.pptx) | 1 | 1 | 2 |
| compare | [두 상자](두-상자.pptx) | 1 | 2 | 2 |
| paper | [출고표](출고표.pptx) | 1 | 1 | 0 |

### 확인 결과

- 우분투의 LibreOfficeDev 26.8.0.0.alpha0와 Poppler로 저장본 전 장을 재개봉·렌더링했다. 제작 중 미리보기와 대조했다. 렌더 PDF에 IBMPlexSansKR-Bold와 Regular가 남았다. 숫자와 한글 사이, 일부 문장부호 앞이 미리보기보다 넓다. 시계에서 떼어 낸 숫자의 오른쪽 끝은 독립 렌더 PDF의 1장과 2장, 8장과 9장에서 각각 같은 자리에 있었다.
- 표 7개는 PowerPoint 표다. 사본에서 발표 4장의 ‘차에 실음’, 회의용의 ‘도착한 순서’, 두 상자 파일의 **그림 위**에 있는 ‘120개 뒤 80개’, 출고표의 ‘지원 시작’을 바꾸고 저장했다. 파일마다 바꾼 슬라이드 하나의 XML과 화면만 달라졌다. 그림의 원본 바이트와 설명 14개, 노트와 편집 범위를 확인했다. 별도로 같은 입력에서 다시 만들어 미리보기와 독립 렌더 화면, 노트·표·그림을 각각 재확인했다.
- 180초 대본은 한글 발화 348음절과 명시된 동작·대기 34초다. 초당 3.5음절로 계산할 때 장마다 2.57초 이상 남는다. 실제 반응과 상영 시간을 측정하지 않았다. Microsoft PowerPoint와 현장 장비에서의 동작도 확인하지 않았다.

## 이미지 제작 기록

네 장 모두 이 예제를 위해 내장 ImageGen으로 만들었다. 실제 창고, 업체나 트럭을 기록한 사진은 없다. 빈 상차장과 송장 부착본은 기준 이미지를 넣어 편집한 결과다. 위치를 맞춘 별도 그림이라 소실점·광량과 표면의 미세한 모습까지 완전히 같지는 않다. 표의 테이프 위치는 사진을 유지한 채 PowerPoint의 자르기와 좌우 반전으로 바꾼다.

### [parked.png](parked.png)

새 이미지. `transparent_background=false`. SHA-256 `819810d579813417466c24baea203e766d0f2720d1138f9e1014b32e9518c3c7`

```text
Use case: premium editorial photograph for an original industrial logistics case study. Create a single hyperreal, cinematic, WIDE landscape 16:9 photograph, no typesetting, no graphics or compositing. An audacious photograph looking VERTICALLY DOWN, exact nadir, onto a small late-night sorting depot in Korea at 11:40 PM, illuminated by cobalt blue ambient night light and ONE strip of fierce burnt orange light spilling out of a loading bay. Ultra-refined graphic composition through real architecture. A single white, long medium box delivery truck, cab towards the left, backed up to one opening occupies the MIDDLE RIGHT of the wide frame. Take great care with its construction, wheels, roof, mirrors and believable size. The truck is a broadside horizontal white dash projected into the blue. Thin worn yellow-orange painted guide lines on the ground hug the lit door either side of the truck. At the very right edge, a thin strip of almost black industrial warehouse roof. Every surface is physically real, a little weathered. Fine detail of rain-dark wet asphalt, tiny puddles and reflection of the orange light. No people, no signage, no readable text, no arrows, no logos, no letters, no watermark.
The left 56% of the photograph is uninterrupted blue-black asphalt with very subtle variations in texture and restrained cobalt signal in the upper left, almost pitch black. No vehicles or lines at all on this side. Exquisite chiaroscuro and stillness, rich shadows, strong graphic visual rhythm, expensive industrial annual report art direction, deep navy photo with shock of persimmon orange. Art-house photographic print, crisp microcontrast. NOT an illustration, no poster, no typography.
```

### [gone.png](gone.png)

원본 [parked.png](parked.png). `transparent_background=false`. SHA-256 `fcf8272d360a528702afdf7c5d0435aa81ca94e6d00b207e0d10dfe60b13720c`

```text
Precisely retouch only ONE object in this supplied aerial night photo. Keep the camera absolutely locked and every bit of the location unmoved. The white delivery truck has just completely left the shot. Remove the truck and its shadow only, restoring the surrounding textured dark blue wet asphalt below it, complete with a restrained warm amber streak of reflected light extending out from the existing open orange door over the asphalt where the truck was. The loading bay now stands entirely EMPTY without a vehicle, and without anyone or anything in it. Keep the two long parallel horizontal ochre narrow painted lines with exactly the same positioning, and keep exactly the SAME warehouse, the same loading bay geometry, the same yellow-orange highlights above and below the bay as well as the same very dark blue wet asphalt throughout the rest of the composition. Do not zoom, tilt, crop, recolor, or change lighting elsewhere. Widescreen 16:9 single realistic photograph. No new details, no trucks, no people, no objects, no text or lettering, no signs or markings added.
```

### [carton.png](carton.png)

새 이미지. `transparent_background=true`. SHA-256 `8f29e447fe12288d2c7beda8512cc0f35ef8a61d9ae22267368b4cb151a4ae89`

```text
Use case: cinematic editorial product photograph for a premium industrial annual report, a single asset isolated against true TRANSPARENT alpha. Close-up at warehouse scale of a solitary smallish but long closed cuboid shipping parcel made of worn kraft corrugated cardboard, medium brown, utilitarian and real. Landscape almost square frame, parcel takes most of frame with ample transparent space around all edges. View the parcel from just slightly above, looking at its long face straight on with the shorter right end barely visible, long axis nearly horizontal, some top visible. One clean vivid safety orange tape strip with no markings is wrapped over the short dimension of the box, from back to front, running across the top and down the front, a little right of centre. No other tape on this side. Narrow seam along the top neatly meets. One tiny corner ding, meticulous corrugation texture, kraft fibres, creases and fold, soft sheen on tape. NO markings, no words, no labels, no black areas.
Raking warm sodium light from high LEFT beautifully grazes the front of the carton, rich photographic depth in the brown, thin icy electric cobalt-blue rim light wraps the upper right edge as if this were in a loading dock at night. Lifelike, almost tactile, compelling physical detail. Industrial design still life. No neon glow, no shadow on any surface, no props, no person, no ribbon, no open lids, NO captions or watermark, no illustration or 3D art. Only one parcel floating on a blank transparent background with room to crop on all sides.
```

### [label.png](label.png)

원본 [carton.png](carton.png). `transparent_background=true`. SHA-256 `424174c059d2ce2a90507c57638c70719e734cb44bc5b4f9a3c165b35ce317ff`

```text
Careful localized retouch of our supplied transparent carton. Maintain the same composition, exactly the same wide long single box, same aspect ratio, same angle and whole box visible, camera locked. Keep everything including the distinctive orange tape strip at the right, grain of the cardboard, blue rim and warm light. Add just one LARGE freshly adhered BLANK OFF-WHITE paper shipping label in the landscape format on the vertical front face to the LEFT of that one orange strip. It is a single pristine matte ivory horizontal rectangle of paper, very slightly influenced by the kraft paper texture below, sharp corners, no peeling, no pen, no barcode, no shadow, no print. Center the shipping label in the left half of the front face, at x=30%, y=56% of the entire frame, taking about 48% of the total width and 25% of total frame height. It must be completely blank as actual type will be heat printed onto it later. Do not cover the orange tape. Keep original transparent background. No other changes or added objects, no extra labels or marks, no number or letters, one carton alone.
```
