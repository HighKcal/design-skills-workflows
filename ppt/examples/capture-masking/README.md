# 가림캡처 소개

[PDF로 읽기](../../output/pdf/가림캡처-소개.pdf) · [편집용 PowerPoint](가림캡처-소개.pptx) · [가림캡처 프로젝트](https://github.com/HighKcal/capture-masking)

[발표 스킬](../../exports/0002/SKILL.md)을 적용한 한국어 소개 자료다. 처음 사용하는 사람이 사진에서 가릴 곳을 고르고 결과를 확인한 뒤 다른 앱에 붙여넣는 과정을 여섯 장으로 설명한다.

2장의 가림 전후 화면은 [합성 예제](https://github.com/HighKcal/capture-masking/blob/d15dadb54ff672a2e99e7588fc2bc58a68da0109/assets/linux/examples/synthetic.png)와 [Windows 실행 화면](https://github.com/HighKcal/capture-masking/blob/d15dadb54ff672a2e99e7588fc2bc58a68da0109/docs/images/source-reproduction-windows.png)에서 같은 다섯 줄을 골랐다. 두 장을 넘겨 보는 방식도 검토했다. PDF 한 쪽에서 이름과 그 뒤에 남은 문장을 동시에 확인할 수 있도록 같은 높이에 나란히 놓았다. 3장에는 [Linux 실행 화면](https://github.com/HighKcal/capture-masking/blob/d15dadb54ff672a2e99e7588fc2bc58a68da0109/docs/images/source-reproduction-linux.png) 전체를 담았다.

5장의 [이전 버전 평가](https://github.com/HighKcal/capture-masking/blob/d15dadb54ff672a2e99e7588fc2bc58a68da0109/docs/evaluation.md)는 60장에 있는 개인정보 149개를 센다. 전부 보인 19개와 일부가 남은 4개를 더하면 23개다. 출력 차단 9개도 분모에 들어간다. 6장은 [0.1.2의 합성 예제 실행 기록](https://github.com/HighKcal/capture-masking/blob/d15dadb54ff672a2e99e7588fc2bc58a68da0109/docs/qa/runtime-layout.json)을 따른다. 이번 제작에는 공개된 자료만 사용했다.

## 다시 만들 때

PPTX에 본문, 발표 노트와 출처, 그림 원본 6개, 차트 및 데이터 시트를 넣었다. 그림은 PowerPoint에서 자르기를 조정할 수 있다. 5장 수치를 바꾸면 차트 옆 설명과 합계도 함께 고쳐야 한다. Noto Sans CJK KR을 쓰며 PDF에는 사용한 글꼴이 들어 있다.

저장소의 `ppt/`에서 Bash로 실행한다. 코드가 배포된 PPTX의 이미지 바이트를 확인해 다시 사용한다. 실행마다 새 폴더를 만든다.

```bash
source tools/runtime.sh
work=$(mktemp -d "$PWD/.work/garim-XXXXXXXX")
"$RUNTIME_NODE" examples/capture-masking/build.mjs "$work/build"
"$RUNTIME_PYTHON" -B examples/capture-masking/export.py "$work/build"
python3 -B exports/0002/scripts/inspect_deck.py "$work/build/publish/out/deck.pptx"
python3 -B tools/check_chart_data.py "$work/build/publish/out/deck.pptx"
```

`publish/out/`에 편집본과 PDF가 생긴다. Ubuntu의 LibreOfficeDev 26.8과 Poppler로 여섯 장을 확인했다. PDF 출력용 사본에서 [한글과 영문 사이에 생기는 자동 간격](../../research/spacing.md)을 껐다. Noto Sans CJK KR의 보통과 굵은 글꼴 외에 대체 글꼴은 보이지 않았다. Microsoft PowerPoint와 실제 상영 환경은 확인하지 않았다.

제목 편집 시험에서 사본의 3장 제목을 ‘가릴 항목 직접 고르기’로 바꾸고 다시 열었다. 해당 텍스트만 수정한 사본은 3장 화면만 바뀌고 노트와 내장 시트가 유지됐다. 같은 시험에서 Artifact Tool로 전체 파일을 가져와 다시 내보내면 차트의 내장 시트와 연결이 사라졌다. 배포한 원본과 위 제작 절차의 결과물은 시트를 포함하며 차트가 참조하는 여덟 셀을 대조했다.

<details>
<summary>내장 ImageGen으로 만든 삽화와 입력 문구</summary>

세 삽화는 편집본에 그림으로 들어 있다. 제품 화면은 프로젝트가 공개한 PNG를 그대로 사용했다.

### 1장

```text
Use case: stylized-concept. Create one ultra-wide 16:9 editorial key visual for a Korean desktop screenshot privacy app. A physical sculpture of a screenshot being redacted. Seamless luminous very pale periwinkle studio background stretching to all edges. All artwork is on the RIGHT side. Leave the ENTIRE LEFT 47% plain quiet pale lavender for type to be added later. Think art-directed Korean tech launch poster and very refined designer toy, playful and stripped down.
On the right, centered at x=72% and y=49%, a single floating thick white porcelain contact document tile, gently turned in 3/4, slight dynamic tilt with its upper right corner higher. A small violet circular profile silhouette in the upper left of that tile. A few low-relief thin pale grey typographic line impressions. Two prominent jet BLACK, utterly opaque, matte, raised redaction bars of different lengths across the document hiding the name and contact details. The tip of a big, beautiful translucent saturated royal indigo glass computer arrow cursor touches the right edge of one black bar, arrow pointing northwest, cursor projects well beyond the bottom-right of the document. Four discrete, beautifully crafted cobalt-violet L-shaped crop corners float just outside the document, evocative of a screen capture. Airy separation. Make this one coherent, instantly legible, clean art object taking up around 74% of the image HEIGHT, with a generous margin along the outer edge. All important details fit completely inside the frame.
Expensive studio product render, high key, tactile textures, soft light from upper left, controlled specular highlights, dimensional ambient occlusion, subtle natural violet caustics and shadow below, pristine finish, strong black and violet silhouette at thumbnail. No actual letters, numbers, symbols, readable text, words, logos, badges, watermarks, padlocks, stray decorative objects, outlines, additional panels, people, hands or furniture.
```

### 4장

```text
Use case: stylized-concept. One cinematic 16:9 ultra-wide dark editorial illustration, matching a high end Korean desktop app campaign about Korean text recognition done locally on your PC. Completely empty smooth flat inky deep navy near black negative space over the entire LEFT 53% of the canvas for later typesetting. All artwork on the RIGHT, centered at x=76%, y=50%.
Stage a single elegant, floating cobalt-indigo microprocessor, in a dimensional 3/4 elevated studio view, hovering above an extremely subtle, almost invisible near-black motherboard. The chip's square face rotates slightly counterclockwise and faces the viewer. On its royal violet top surface sits ONE very large luminous white 3D Korean syllable "가" in a heavy clean sans serif. This exact glyph is the only typography anywhere. The chip has a thick tiered edge of jewel-like polished translucent optical violet glass, short neatly machined silver contacts, satin black undercarriage. Four separate small floating translucent ultraviolet L-shaped screenshot scan corners align with the chip around the glyph. Fine, subtle violet reflections below on the dark surface. One cohesive captivating object, about 72 percent of composition height, fully framed. Keep focus on the glyph. Dramatic soft controlled edge-light, expensive technically impeccable macro product render, deep purple light spilling through crystal. Rich blacks, clean simple silhouette, minimalism. No other letters, no words, no numbers, no icons, no text except "가", no logos, no watermark, no charts, no panels, no abstract network, no people. Any motherboard traces must fade completely away halfway across.
```

### 6장

```text
Use case: stylized-concept. A single art-directed 3D object for the download page of a desktop screenshot redaction app. Ultra-wide horizontal 16:9 shot. ENTIRE RIGHT 54% is completely empty, smooth very pale lavender/periwinkle background for later typesetting. All detail on the LEFT side, center x=24%, y=51%.
A tactile, striking translucent polished royal violet glass downward download arrow floats above a matte white porcelain open download tray, with one single white document peeking out of the tray that has two prominent opaque solid black redaction bars as its only marks. Angle this miniature sculpture slightly in a front three-quarter view from above. The arrow points directly at the paper in the tray. A clean single recognizable silhouette. An expensive, modern Korean app release campaign. High key studio product render, thick crystal with a brilliant royal violet edge and soft caustics, soft bounced light, dimensional ambient shadows, floating just off the ground with a delicate diffused purple cast shadow. Fill about 68% of the picture height, visibly separated from all edges. Large simple forms. No letters, text, words, numbers, watermarks, people or logos. No confetti or extra decorations. No dividing line, continuous seamless pale periwinkle backdrop.
```

</details>

<details>
<summary>가림캡처 합성 예제와 실행 화면의 원본 라이선스</summary>

[프로젝트의 라이선스](https://github.com/HighKcal/capture-masking/blob/d15dadb54ff672a2e99e7588fc2bc58a68da0109/LICENSE)와 [외부 구성 요소 안내](https://github.com/HighKcal/capture-masking/blob/d15dadb54ff672a2e99e7588fc2bc58a68da0109/NOTICE.md)를 참고한다.

```text
MIT License

Copyright (c) 2026 capture-masking contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

</details>
