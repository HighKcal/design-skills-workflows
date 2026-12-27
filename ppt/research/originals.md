# 강연 원본을 열어 확인한 두 가지 반례

2026-12-27 확인. 원본과 비교용 이미지, 변환 PDF는 로컬 연구용이다. 저장소에는 검증 방법과 관찰만 남긴다. 이 글에서 번호는 파일 내 순서로 센다.

## 반복 장면의 역할

[Randy Pausch의 공개 페이지](https://www.cs.cmu.edu/~pausch/)에 있는 [The Last Lecture 저해상도 PPT](https://www.cs.cmu.edu/~pausch/Randy/Randy/pauschlastlecturelowresolution.ppt)를 LibreOfficeDev 26.8.0.0.alpha0에서 열었다. 4:3 PDF 140쪽을 얻었다. 원본 SHA-256은 `a1a0448571db87cd5bf131ba4ce32c0c6029807f7a0c88101661fa62037ada2c`이다.

- 독립 조사자는 OLE 원본에서 그림 참조와 반복 문구를 확인했다. 총괄은 17, 31, 34, 38, 40, 45, 51, 129쪽을 Poppler 26.05.0으로 680×510에 렌더링해 대조했다. 17·45·51쪽의 PNG 해시가 같았다. 검은 바탕 왼쪽 위에 노란 글씨로 장애물을 만난다는 뜻의 문장이 나오고 아래에 벽돌 사진이 놓인다. 129쪽에서는 사진과 위치를 유지하고 문장을 두 줄로 줄인다.
- 31쪽은 인형을 소개하고 34·38쪽은 사진만 보여 준다. 40쪽은 의심할 사람을 예상하는 문구로 바뀐다. [강연 녹취록 7쪽](https://www.cs.cmu.edu/~pausch/Randy/pauschlastlecturetranscript.pdf#page=7)은 사진을 보여 줄 때의 웃음과 실제 인형을 무대에 가져왔을 때의 웃음·박수를 구별한다. 녹취와 화면은 장면 전개가 부합한다. 녹취만으로 말의 속도, 투사 가독성, 웃음의 원인이나 각 클릭 시점을 검증할 수 없다.
- **결정**  새 사례를 지나 같은 문장으로 돌아왔을 때 해석이 달라졌는지 묻는다. 반복 이미지, 무제 장, 희소한 사진 페이지에 자동 벌점을 주지 않는다. 진행자가 없는 신청 안내에서 사진만으로 마감 조건을 설명하려 하면 같은 선택을 받아들이기 어렵다. 목적이 다른 두 사례를 한 기준으로 합치지 않는다.

## 실제로 보인 장과 열어서 편집할 수 있는 장

[NASA Night Sky Network의 수업 자료 목록](https://nightsky.jpl.nasa.gov/news/208/)에 있는 [Where are the Sun-Like Stars? PPTX](https://nightsky.jpl.nasa.gov/documents/656/SunlikeStars.pptx)의 SHA-256은 `c56cd4666b38afe12ac149b001e448b7f3ffd5e7cc8467e0f28f0653d5b50af7`이다. 이 사례의 용도는 검증 절차 개발이다. 청중의 호평이나 천문 수치의 현재 정확성을 주장하지 않는다.

| 원본·렌더의 관찰 | 절차 변경 |
| --- | --- |
| 발표 목록에 17장, 숨김 8·10·12·14·16장. 기본 Impress PDF는 12쪽이고 숨김 포함은 17쪽이다. | 파일명 순서 대신 발표 목록과 관계를 따른다. 두 모드를 분리하고 PDF 8쪽과 원본 9장처럼 번호가 달라지는 경우를 기록한다. |
| 7장에는 오리온자리 질문과 클릭 지시가 있다. 8장의 노트는 이 장을 숨긴 이유를 설명한다. 7장은 검은 바탕, 8장은 흰 바탕에 개별 별의 명칭이 더 많다. | 강의용과 참고용을 섞어 밀도를 판정하지 않는다. 11장에 타이밍 요소가 있다. 정지 화면에서는 재생 검사를 미확인으로 둔다. |
| 3·5·6장 렌더에서 가운데 영문 단어가 중간에 잘려 다음 단어와 붙어 보인다. 원본에 등장하는 Trebuchet MS·Lucida Grande·Times는 이 환경에서 다른 글꼴로 해석되며 PDF에는 Noto Sans와 Nimbus Roman이 보인다. | 원본에 지정한 글꼴과 실제 출력에 쓴 글꼴을 각각 조사한다. 원본 저자의 잘못이나 대체 하나가 유일한 원인이라고 단정하지 않는다. |
| 5장과 6장의 별 분포 배치는 유사하나 6장에서는 두 개의 선이 특정 범주를 가리킨다. 노트는 눈에 잘 보이는 별과 수가 많은 별을 차례로 묻는다. | 화면의 질문과 지시선의 실제 끝점을 비교한다. 노트에서 두 비교를 연결하는 진행자의 행동도 분리해서 본다. |

전체 17장의 구조와 두 변환의 장수를 확인했고 3·5·6·7·8·17장의 이미지를 표본으로 확인했다. 실제 강연과 PowerPoint 애플리케이션에서는 확인하지 않았다.

## 재현

`ppt/`에서 실행한다. 원본은 위의 두 링크에서 각각 `.work/sources/pausch.ppt`, `.work/sources/SunlikeStars.pptx`로 로컬에만 준비한다. 이미 결과가 있으면 새 작업 경로를 쓴다.

```bash
source tools/runtime.sh
sha256sum .work/sources/pausch.ppt .work/sources/SunlikeStars.pptx
python3 tools/render.py .work/sources/SunlikeStars.pptx .work/stars --width 960
python3 tools/render.py .work/sources/SunlikeStars.pptx .work/stars-all --width 960 --include-hidden
mkdir -p .work/pausch
soffice --headless --convert-to pdf --outdir .work/pausch .work/sources/pausch.ppt
for n in 17 31 34 38 40 45 51 129; do
  pdftoppm -f "$n" -l "$n" -scale-to 680 -png -singlefile .work/pausch/pausch.pdf ".work/pausch/s$n"
done
sha256sum .work/pausch/s{17,45,51,129}.png
```

PNG 바이트는 렌더러와 글꼴에 따라 달라진다. 같은 환경에서 세 장의 일치와 마지막의 변화가 재현되는지 비교한다.
