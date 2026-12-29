# 안 보인 글자와 사라진 점

2026-12-29. [작품과 상영 순서](README.md) · [조사 근거](../../research/letterproof.md). 기관의 실제 의뢰나 매출 자료 없이 만든 제안 사례다. 글꼴 파일과 교정 출력은 직접 검사했다. 관람 결과는 독립 AI들의 진술이다.

## 포스터에서 먼저 발견할 수 있을까

표지에서는 옆모습을 크게 보여 주고 첫 질문에서는 작은 포스터 안에 몸 전체가 들어오게 했다. 두 상영안의 질문 시점과 발화는 같다.

| 교정본 5장 | 6장에서 한 줄을 바꾸면 |
| --- | --- |
| ![고운바탕으로 출력한 승인 제목](act-5.jpg) | ![5장의 크기와 위치에서 점만 사라진 글자](act-6.jpg) |

| 비교에 쓴 또 다른 6장 | 두 글자를 비교하던 첫 7장 |
| --- | --- |
| ![두 제목을 가로로 대조한다](beside-6.jpg) | ![글자만 보여 준다](study-7.jpg) |

노트 없이 각각 한 편만 먼저 본 두 AI가 2장과 6장 직후 답을 따로 남겼다. 두 AI 모두 첫 포스터의 Ộ가 굵다고 봤고, **6장에서 설명을 듣기 전 점이 빠졌다며 인쇄를 멈췄다.** 둘 다 분홍 바탕의 검은 글자를 떠올렸다. 한 줄을 먼저 본 AI는 점이 꺼지는 5→6장을, 두 줄을 먼저 본 AI는 분홍 바탕의 4장을 다른 디자이너에게 보여 주고 싶다고 했다.

전체를 보고 대사까지 읽고 나서야 다른 판의 6장을 보여 줬다. 더 인상적인 쪽은 둘 다 한 줄을 골랐다. 실제 상영은 처음 본 쪽으로 갈렸다. 두 제목을 같이 보면 인쇄를 보류한 근거를 즉시 확인할 수 있기 때문이다. 앞에서 익힌 내용을 빼고 한 번의 상영 효과로 해석하기 어렵다. 그래서 한 줄로 **직접 발견하는 시간**을 주고 7장에서야 두 글자를 각각 온전한 제목과 함께 볼 수 있게 했다. 한 줄을 먼저 본 AI가 시험 문제 같다고 한 5장 말미의 예고도 덜었다.

## 제작회의에서 남겨야 할 말

| 문자 번호가 먼저 보인다 | 파일과 검사 결과를 읽는다 |
| --- | --- |
| ![U+1ED8이 눈에 띄던 4장](study-4.jpg) | ![제목과 글꼴의 문자 목록을 대조했다](act-4.jpg) |

| 처음의 역할 분담 | 교정 PDF까지 확인한다 |
| --- | --- |
| ![누가 마지막 글꼴을 확인하는지 불명확했다](study-8.jpg) | ![조판 담당과 편집자가 각각 할 일을 분명히 했다](act-8.jpg) |

세 번째 AI는 대사와 화면을 함께 봤다. 5→6장의 느낌을 긍정적으로 봤지만 4장에서 생소한 번호가 실제 결과보다 기억에 남았다고 했다. 2장과 8장의 단체명과 일정까지 달라졌다며 **제목만 바꾸는지** 물었다. 이 시안은 포스터 전체의 글꼴을 바꿨음을 화면에 밝혔다. 실제 작업이면 바뀐 지면을 다시 승인받고 출력의 글꼴과 표기를 각각 누가 확인할지도 대사와 마지막 장에 나눠 넣었다.

네 번째 AI는 위의 수정과 7장의 대조를 반영한 판을 봤다. 2장에서는 옷자락을 먼저 봐서 글꼴을 바로 찾지 못했고 3장에서 알아봤다. 다시 권한 곳은 같은 자리의 점이 꺼진 대목이었다. 이어 [한 장의 표](record-1.jpg)를 주고 전혀 다른 가상 공연을 맡겼다. 조판 전 Ī, 교정 PDF에서 처음 발견한 A, 원고 대조에서 한 번 수정, 두 사람이 더 쓴 4분과 3분을 합쳐 7분을 기록했다. 아직 보지 않은 공연은 비워 뒀다. 다만 고치고 나면 일치한 것인지 망설였다. 수정문을 반영한 뒤에는 **처음부터 맞았을 때만 일치**로 정했다. 이 마지막 문구는 재렌더링하고 편집했으며 다른 관람자는 없었다.

예상 발화량은 PDF를 네 음절로 읽을 때 524음절이다. 초당 3.5음절에 멈춤 13초와 일곱 번의 넘김 각 1초를 더하면 약 170초다. 대답이 길어지면 3분을 넘길 수 있다. 실제 발화·객석 후방 가독성·공연장 상영은 검증하지 않았다.

## 첫 교정이 다르게 나온 이유

[제목 검사기](audition.py)는 [fc-query](https://manpages.ubuntu.com/manpages/noble/man1/fc-query.1.html)의 첫 서체 문자 목록에서 입력한 코드 포인트가 각각 있는지 확인한다. 제목 한 줄을 그대로 받는다. 정규화, 맞춤법, 조합 부호 위치, 대체 서체 선택과 줄바꿈은 판정하지 않는다. [파일 대조](evidence.py)는 이 세 포스터 한정으로 PowerPoint의 제목과 지정 글꼴, PDF에 남은 제목의 글꼴을 글자 순서로 대조한다. 이 시안은 제목만 132 pt이고 왼쪽에서 오른쪽으로 쓴다.

| 시안 | 입력 제목 | 사용한 파일 | 파일에서 못 찾은 글자 | 이 환경의 교정 PDF |
| --- | --- | --- | --- | --- |
| 첫 출력 | HÀ NỘI | Instrument Serif Regular | Ộ (U+1ED8) | Ộ만 Noto Sans Regular, 다른 네 글자는 지정 서체 |
| 승인 원고로 교정 | HÀ NỘI | Gowun Batang Regular | 없음 | 다섯 글자 모두 고운바탕 |
| 오탈자 확인용 | HÀ NÔI | Gowun Batang Regular | 없음 | 아래 점이 없어도 모두 고운바탕 |

배포하는 [세로 포스터](Ha-Noi.pptx)는 교정한 두 번째 안이다. 1·3번은 재현할 때 별도로 만든다. 비교 장면의 제목 행은 원래 조판 상태를 확인할 수 있도록 원본 포스터 화면에서 PowerPoint의 자르기 기능으로 보여 준다. 세로 원본의 글자는 각각 편집할 수 있다.

## 같은 파일 만들기

[공통 환경](../../research/protocol.md)과 Fontconfig의 fc-query, 번들 Python의 pdfplumber를 썼다. Bash에서 `ppt/`를 작업 위치로 지정한다. 설치된 글꼴과 출력 환경에 따라 첫 PDF의 대체 글꼴이 달라지면 `evidence.py`가 멈춘다. 이 경우 그 교정본의 실제 서체를 직접 보고 [발표의 문장과 대사](meeting.mjs)를 맞춰야 한다.

```bash
set -euo pipefail
source tools/runtime.sh
D=$(mktemp -d "$PWD/.work/letter.XXXXXXXX")
mkdir "$D/font"
unzip -qn examples/sole/InstrumentSerif.zip -d "$D/font/sole"
unzip -qn examples/cyano/GowunBatang.zip -d "$D/font/cyano"
printf '<fontconfig><dir>%s/font</dir><cachedir>%s/cache</cachedir><include>/etc/fonts/fonts.conf</include></fontconfig>\n' "$D" "$D" > "$D/fonts.conf"
export FONTCONFIG_FILE="$D/fonts.conf"

python3 examples/cue/audition.py "$D/font/sole/InstrumentSerif-Regular.ttf" 'HÀ NỘI'
for name in first ready typo; do
  "$RUNTIME_NODE" examples/cue/bill.mjs "$D/$name" "$name"
done
"$RUNTIME_PYTHON" examples/cue/evidence.py "$D" > "$D/measure.json"
"$RUNTIME_NODE" examples/cue/meeting.mjs "$D/turn" turn
"$RUNTIME_NODE" examples/cue/meeting.mjs "$D/near" near
"$RUNTIME_NODE" examples/cue/record.mjs "$D/log"
```

`turn`, `ready`, `log` 안의 `out/deck.pptx`가 각각 상영본, 포스터, 기록지다. `near`는 나란히 대조하는 6장만 다른 안이다. 앞선 두 독해 때보다 4·5·7·8장 문구와 대사가 바뀌었다.

Ubuntu·LibreOfficeDev 26.8·Poppler로 렌더링해 미리보기와 확인했다. 고운바탕만 쓰도록 의도한 세 파일의 출력은 해당 서체를 사용했다. 별도의 AI가 10장의 노트, 글꼴 주장, 세 교정 PDF와 표의 연결을 검산했다. PowerPoint 앱은 직접 열지 않았다.

```bash
"$RUNTIME_PYTHON" tools/trial_edit.py "$D/turn/out/deck.pptx" "$D/turn-edit" 8 '세 편에 먼저 써 봅시다' '세 편에서 시작합시다'
"$RUNTIME_PYTHON" tools/trial_edit.py "$D/ready/out/deck.pptx" "$D/ready-edit" 1 '16–18 May 2027    River Hall' '16–18 May 2027    North Hall'
"$RUNTIME_PYTHON" tools/trial_edit.py "$D/log/out/deck.pptx" "$D/log-edit" 1 '공연 1' 'HÀ NỘI'
```

사본에서 해당 부분만 고쳐 저장하고 열었을 때 지정한 장만 달라졌다. 제안서의 텍스트 도형 32개와 그림 6개, 포스터의 텍스트 3개와 그림 1개, 기록지의 텍스트 5개와 그림 1개, 4행 5열 표와 열 장 전체의 그림 설명·노트를 확인했다. 제작 도구로 전체를 재출력한 별도 사본은 그림 설명이 사라져 전달하지 않았다.

## 이미지 원본

두 그림 모두 가상 공연을 위한 OpenAI ImageGen 제작물이다. 표지에서 공연 홍보물로 넘어갈 때 같은 인물을 다른 거리에서 보려 했다. 재현에는 두 PNG를 쓴다.

[옆모습](lift.png)

```text
Create an original high-fashion performing arts campaign photograph in a wide horizontal 16:9 composition, for a contemporary dance theatre in Hanoi. ONLY the photograph, edge to edge. Extreme art-direction, almost black inky midnight plum cyclorama and a single sculptural, electric translucent carnation pink organza costume. Film stock tactile halation, studio strobes mixed with one controlled curtain of directional slow shutter movement, astonishing rich velvet blacks. No title, no tags, no caption, no letters, no graphic overlays, no frame.
Strict placement: the entire LEFT 51 percent is uninterrupted very dark rich plum-black studio EMPTY NEGATIVE SPACE with no lights or props in it. The one visual event fills the right half only. An arresting profile of an adult Vietnamese woman contemporary stage dancer late 20s, framed from her mid torso upward, eyes closed, facing up and slightly left toward the space. Beautiful light along her cheek, jaw, eyelid and pronounced long neck. Sleek black hair swept tight into a small bun low at the nape of her neck. Her head is near x 72%, y 43%. She wears an opaque, fully covering berry pleated high-neck dress under sculptural sheer hot pink chiffon. Her hands and elbows are entirely out of frame. A single burst of exquisite gigantic circular pleated fabric, like the ruffled collar of a haute couture dress, extends from the lower right edge up behind her head. Its upper edge fans out in a giant sweeping curve above her head, flaring upward pink to pale blush, casting glowing streaks, leaving her profile tack sharp and free. Individual radiating rolled silk pleats fill most of the right edge, intense vivid flamingo pink. No flower petals. The fabric's curve elegantly implies a circumflex over and behind her brow but it's 100% photographed material. An asymmetrical contemporary stage portrait for a museum billboard. Art book realism, radically minimal. No visible stage or floor. Avoid any person or object in left half.
```

[전신](dance.png) · 옆모습을 참고해 제작했다.

```text
Create the matching second photograph from this haute couture contemporary dance publicity campaign. Use the same adult Vietnamese woman, same sleek black bun, same beautiful translucent hot-pink pleated tulle dress over full dark berry opaque sleeves and full lining as this reference. Make a genuinely different photo. Portrait orientation, TALL 9:16 ratio, contemporary dance art poster photograph. No lettering. No graphic elements.
A single gorgeous full-body figure in a deep sweeping arabesque turn in a dark studio viewed from a little below and from the side, facing right, chin tilted towards the ceiling, eyes shut, long neck, sharp composed profile. The sharply lit face is around 48% from top, centered horizontally. Both arms are swept wide under the fabric. Her dress flares in a single gigantic, asymmetrical luminous shocking-pink silk arc from LEFT to RIGHT, a diagonal wave of pink slow-exposure glinting fabric, catching the full width in the bottom two-thirds, sweeping like a brushstroke. One long, slim lower leg with elegantly extended barefoot toes down towards shiny midnight black reflective studio floor is visible below the dress. Her other foot is under the fabric. A soft ghost reflection at the bottom edge. A poised breathtaking photograph captured at the decisive instant of explosive movement, rich real textures and strobe highlights. It is a photograph, not an illustration.
The entire upper 33% of the picture is totally clear NEW NEGATIVE SPACE, uninterrupted dark aubergine-black studio air, no lighting effects, no fabric, no props. All of the gesture and dancer are in the lower two-thirds of the portrait. Perfectly balanced composition. No text, no letters, no numbers, no symbols, no logos, no watermarks, no borders.
```
