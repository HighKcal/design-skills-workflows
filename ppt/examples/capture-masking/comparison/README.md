# 가림캡처 소개 자료 네 가지를 같은 장끼리 보기

[비교 PDF 열기](../../../output/pdf/가림캡처-4종-비교.pdf) · [공통 제작 요청](brief.md) · [제품 자료와 그림 출처, MIT 라이선스](../README.md)

3장에서는 같은 Linux 화면에 설명을 어떻게 붙였는지, 5장에서는 글자가 남은 23개 항목과 막대 네 개를 어떻게 연결했는지 볼 수 있다. 6장에는 각 버전의 Windows, Ubuntu, 예제 PNG 링크가 살아 있다.

| 비교 PDF에서 위치 | 제작 스킬과 사용한 버전 | 편집본 | 읽기용 |
| --- | --- | --- | --- |
| 왼쪽 위 | [audience-pptx 0002](../../../exports/0002/SKILL.md) | [PPTX](../가림캡처-소개.pptx) | [PDF](../../../output/pdf/가림캡처-소개.pdf) |
| 오른쪽 위 | [Anthropic PPTX 719bc4d](https://github.com/anthropics/skills/blob/719bc4d770751e89b8937629f83a2f87bcdef070/skills/pptx/SKILL.md) | [PPTX](가림캡처-Anthropic-PPTX.pptx) | [PDF](../../../output/pdf/가림캡처-Anthropic-PPTX.pdf) |
| 왼쪽 아래 | [PPTAgent beadb5e](https://github.com/icip-cas/PPTAgent/blob/beadb5eca51531f6c6e6a4074fef8aaf4805d092/skills/pptagent/SKILL.md) | [PPTX](가림캡처-PPTAgent.pptx) | [PDF](../../../output/pdf/가림캡처-PPTAgent.pdf) |
| 오른쪽 아래 | [PPT Master v8.3.0](https://github.com/hugohe3/ppt-master/blob/v8.3.0/skills/ppt-master/SKILL.md) | [PPTX](가림캡처-PPT-Master.pptx) | [PDF](../../../output/pdf/가림캡처-PPT-Master.pdf) |

## 비교 조건

기존 자료의 주제와 순서를 바탕으로 [가림캡처 문서](https://github.com/HighKcal/capture-masking/tree/d15dadb54ff672a2e99e7588fc2bc58a68da0109), 합성 예제, Windows와 Linux 실행 화면, 삽화 세 개를 함께 제공했다. 각 제작자는 같은 모델을 사용했고, 다른 판본을 보지 않고 지정된 외부 스킬 하나씩을 적용했다. 한국어 16:9 여섯 장, 초안 제작과 한 차례의 디자인 보정, 기술 오류 수정 기회를 공통으로 두었다. 문구, 배치, 자르는 범위는 자유롭게 정했다.

왼쪽 위에는 먼저 제작한 자료를 그대로 실었다. 네 가지 모두 같은 이미지와 순서를 쓰기 때문에 특히 1·4·6장의 구도가 비슷하다. 이번 비교에서 관찰할 수 있는 범위는 이 한 의뢰의 결과물과 편집 방식이다. 제작 시간과 연산량은 통제하지 않았다.

## 제작과 편집

- **Anthropic PPTX**는 [PptxGenJS 제작 코드](anthropic/garim.cjs)에서 스킬의 테마 적용 도구를 사용했다. 공식 문서 검사에 통과했다. 5장 차트가 참조하는 범주와 수치를 내장 엑셀 시트와 대조했다. 도구가 다단계 범주를 자동으로 읽지 못해 범주 네 개는 차트 XML과 셀 A2부터 A5까지 직접 대조했다.
- **PPTAgent**는 [HTML 여섯 장](agent/slides)으로 제작했다. 5장의 막대와 숫자는 각각 편집하는 도형과 텍스트다. 수치를 바꾸면 막대 길이도 조정해야 한다. 원본은 공식 최종 검사에서 `complete`와 `delivery_ready`가 모두 참이었다. 원본 SHA-256은 `5e9592744d210cfd0d08ca371e10a1120c53794d8153c350c839250caf3f3432`다. 변환 과정에서 빠진 [노트](agent/notes.json)와 링크, 임시 경로로 대체된 그림 설명 세 개 및 문서 제목을 [전달용 사본](supplement.py)에 복원했다. 원본과 사본을 따로 렌더링해 여섯 장의 픽셀이 같음을 확인했다.
- **PPT Master**는 [SVG 여섯 장](master/svg_output)과 [노트](master/notes/total.md), [전환 설정](master/animations.json)을 Quick Mode로 검증하고 내보냈다. 5장 차트와 내장 시트가 일치한다. 원본 SVG에서 지정한 Noto Sans CJK KR와 달리 내보낸 PPTX의 한글 테마 글꼴은 맑은 고딕이다. 공식 검사에서 글꼴 이식성 경고가 있었다. 이 PC에서는 Noto Sans CJK KR로 대체됐다.

모두 GUI07 평가 결과를 사용했다. 117개를 완전히 가렸고, 19개는 전부, 4개는 일부가 보였으며 9개는 출력을 차단했다. 합계는 149개다. 0.1.2에서 같은 자료로 다시 측정하지 않았다. 차트 데이터를 고칠 때는 별도 텍스트로 적은 합계와 설명도 함께 고쳐야 한다.

## PDF 다시 만들기

`ppt/`에서 Bash로 실행한다. 개별 PDF는 발표자 노트를 제외한 화면을 담는다. 출처와 발표 원고는 PPTX에 있다. LibreOfficeDev 26.8과 Poppler에서 18장을 확인했다. PDF 사본에서 [한글과 영문 사이 자동 간격](../../../research/spacing.md)을 껐고 본문에 Noto Sans CJK KR를 사용했다. Microsoft PowerPoint에서의 표시와 애니메이션 재생은 확인하지 않았다.

```bash
source tools/runtime.sh
dir=examples/capture-masking/comparison
dest=$(mktemp -d "$PWD/.work/garim-compare-XXXXXXXX")
for name in Anthropic-PPTX PPTAgent PPT-Master; do
  "$RUNTIME_PYTHON" -B "$dir/proof.py" "$dir/가림캡처-$name.pptx" "$dest/$name"
done
# 비교본은 output/pdf에 보관된 네 판본을 읽는다.
"$RUNTIME_PYTHON" -B "$dir/compare.py" "$dest/compare.pdf"
```

## 제작 원본을 열 때

각 스킬의 코드는 위 표에 연결한 버전을 별도로 사용한다. [기존 편집본](../가림캡처-소개.pptx)의 `ppt/media/`에서 `image.png`, `image2.png`부터 `image6.png`까지 여섯 개를 꺼낸다. 순서대로 `cover.png`, `synthetic.png`, `source-reproduction-windows.png`, `source-reproduction-linux.png`, `chip.png`, `download.png`로 이름을 붙인다. [이미지 해시](../build.mjs)로 파일을 대조할 수 있다.

작업 사본을 `.work/` 아래에 만들고 그 안에서 원본 PNG를 `COMMON/assets/`에 둔다. Anthropic 제작 코드는 환경 변수 `COMMON`, `SKILL_ROOT`, `BASE`, `WORK`로 각각 입력 폴더, 외부 스킬, 노트 출력 폴더, PPTX 출력 폴더를 받는다. PPTAgent는 `agent/assets/`에 공통 PNG를 복사하고 [자르기 코드](agent/crops.cjs)를 실행하면 HTML에서 참조하는 그림이 갖춰진다. 최종 검사 후 `supplement.py`에 작업 폴더, 노트 JSON, 새 PPTX 경로를 순서대로 전달한다. PPT Master는 프로젝트의 `images/`에 PNG를 넣으면 SVG의 상대 경로가 연결된다.
