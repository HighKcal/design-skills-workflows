# 표지만 고쳤는데 다른 그림의 설명도 사라졌다

[미술관 강연 두 편](../runs/0002/decision.md)의 10장에는 그림 18개가 있다. 겉으로는 같은 그림이어도 원본 전체와 일부를 크게 보여 준 장에서는 묘사할 대상이 달랐다. 발표 질문과 관련해 화면에 **언제 무엇이 보이는지**와 파일에 실제로 남는 설명을 따로 검사했다.

## 이름과 대체 텍스트

[Microsoft의 cNvPr 속성 표](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.presentation.nonvisualdrawingproperties?view=openxml-3.0.1)는 개체 이름 `name`과 설명 `descr`을 구별한다. [Microsoft의 대체 텍스트 지침](https://support.microsoft.com/en-us/accessibility/office-accessibility/everything-you-need-to-know-to-write-effective-alt-text)은 중요한 내용과 맥락을 짧게 적고 장식용 요소를 구분하라고 안내한다. [W3C의 정보성 이미지 사례](https://www.w3.org/WAI/tutorials/images/informative/)도 그림이 주는 정보를 용도에 따라 바꿔 적는다. 웹 지침은 이 파일에서의 낭독 결과를 보증하지 않는다.

- **저작에서 저장까지** 두 제작자가 그림 추가 때 설명을 설정했다. 최종 PPTX 18개 그림에서 `p:cNvPr/@descr`은 모두 비었다. 한 편의 8개에는 개체 이름이 설명 문장이었다. [별도 시험](../tests/picture_probe.mjs)에서 각각의 첫 그림에만 설명을 다시 지정했다. 메모리에서 읽힌 새 값도 해당 버전의 전체 재저장 뒤에는 설명에 남지 않았다.
- **질문에 참여할 기회** 개선안 3장은 어느 세모가 배 뒤에 있는지를 묻는다. 첫 설명과 기존 개체 이름에 ‘봉우리’, ‘가려진다’가 있어 답이 먼저 나왔다. 별도 AI 검토자가 원본의 10장, 그림 순서와 노트를 대조한 뒤 [수정안](../tests/fixtures/gallery_words.json)에는 왼쪽 배의 윗선이 보이는 끝과 오른쪽 윗선이 이어지는 곳을 적었다. 표지에서는 처음부터 무엇을 닮았다고 단정하지 않았다.
- **수정 범위** 이 실험의 설명 도구는 이름을 바꾸지 않는다. 이름이 미리 답을 밝히는 문제는 남는다. 새로 만들 때는 선택 창의 이름도 중립적으로 정하고, 전달용 사본은 이를 따로 확인한다. 입으로 단서를 말하는 목적은 [구두 안내 연구](art_access.md)를 참고한다.

## 저장된 원본과 화면을 보존할 수 있는가

[동일 그림 정리](../tools/compact_media.py)는 JPEG 파일 내용이 완전히 같을 때 그림 개체와 각 잘라내기 영역을 유지한 채 같은 원본을 가리키게 한다. 원본 세 개의 그림 바이트와 관계별 대상을 검증한 뒤 [설명 도구](../tools/inspection/picture_text.py)로 검토 문구를 넣었다. 최종화·재개봉·독립 렌더를 거쳤다.

| 측정값 | 기존안 | 개선안 |
| --- | ---: | ---: |
| 원본 크기, 바이트 | 26,142,804 | 20,744,736 |
| 제거한 중복 저장분 | 7 | 5 |
| 정리 후 크기, 바이트 | 8,066,291 | 8,068,531 |
| 검토 문구 포함 사본, 바이트 | 8,067,224 | 8,069,196 |
| 재개봉 후 문구 일치 | 10/10 | 8/8 |
| 1,280px 화면 해시 일치 | 5/5 | 5/5 |

이 사본에서 원본을 공유한 **표지 그림만** 교체하고 Artifact Tool 2.8.194로 다시 내보낸 결과가 중요하다. 두 파일 모두 바뀐 화면은 1장뿐이었는데 전체 18개 설명이 다시 사라졌다. 교체하지 않은 16개도 포함된다. 프로그램의 동작이 달라지면 아래 검사는 기록을 남긴 후 차이를 보고한다. 다른 버전이나 실제 PowerPoint의 동작으로 일반화하지 않는다.

## 범위를 좁힌 편집

[단일 문구 도구](../tools/inspection/change_text.py)로 0001 개선안 4장의 표 머리 ‘장소’를 ‘장소명’으로 고쳤다. 차트와 내장 XLSX를 포함해 압축 해제한 53개 부품 중 52개가 같았다. 다른 시험에서는 위 설명을 넣은 0002 개선안 2장의 제목을 ‘산꼭대기는 어디일까요?’로 바꿨다. 63개 중 62개가 같았고 그림 8개의 설명이 그대로였다. 지정한 장의 텍스트 한 곳만 바뀌었고 두 사본의 전체 9장 중 해당 2장만 화면이 달라졌다. 수정한 표와 제목은 줄이 잘리지 않았다. 이는 연동 수치나 노트의 수정, 복수 서식 편집을 검증한 결과가 아니다.

## 재현

기존 실행과 겹치지 않는 새 폴더를 사용한다. [실험 스크립트](../tests/picture_roundtrip.py)는 저장 원본을 바꾸지 않으며, 사본을 새로 만들고 출력 폴더에 `trial.json`을 남긴다.

```bash
source tools/runtime.sh
python3 tests/picture_roundtrip.py .work/prints-replay
python3 tools/inspection/change_text.py runs/0001/after/out/deck.pptx .work/prints-replay/cell.pptx --slide 4 --old 장소 --new 장소명
python3 tools/inspection/change_text.py .work/prints-replay/after/out/deck.pptx .work/prints-replay/title.pptx --slide 2 --old '어디가 산꼭대기일까요?' --new '산꼭대기는 어디일까요?'
python3 tools/render.py .work/prints-replay/cell.pptx .work/prints-replay/cell
python3 tools/render.py .work/prints-replay/title.pptx .work/prints-replay/title
```

미확인 범위는 화면 읽기 프로그램의 순서·발음, 직접 상영, 실제 청중의 추론, PowerPoint와 다른 편집기에서의 재저장이다. 이 실험은 0002의 판정과 채택본을 바꾸지 않는다.
