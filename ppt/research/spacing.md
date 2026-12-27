# 한글 옆 숫자와 물음표가 떨어져 보일 때

**먼저 PPTX의 실제 문자열과 발표할 앱의 화면을 대조한다.** 두 사례에서 `45건`, `4월`, `요?`를 벌린 원인은 Impress의 아시아 문자 자동 간격이었다. 원본의 세 경계에는 공백이 없었다. PowerPoint에서 같은 현상이 나타나는지는 확인하지 않았다.

## 어느 단계에서 벌어졌나

`runs/0001/after/out/deck.pptx` 4장의 제목과 부제, `runs/0002/after/out/deck.pptx` 2장의 제목을 각각 한 장만 보이게 한 실험용 사본으로 비교했다. 세 문구 모두 해당 문단이 `a:r` 하나였고, 연결된 `slideLayout8.xml`에서 라틴 문자와 동아시아 문자에 같은 글꼴을 지정했다. 첫 사례는 Noto Sans CJK KR 34pt 굵게와 18pt 보통, 둘째는 Noto Serif CJK KR 33pt 굵게였다. PDF에서도 같은 글꼴을 확인했다.

| 두 글자 사이에 비어 있는 열 수 | PPTX 원본 | ODP 변환 직후 | 해당 문단만 자동 간격 해제 | ODP 재저장 후 | PPTX 재저장 후 |
| --- | ---: | ---: | ---: | ---: | ---: |
| `45건`의 `5`와 `건` | 17 | 17 | 5 | 5 | 17 |
| 부제 첫 `4`와 `월` | 10 | 10 | 4 | 4 | 10 |
| `요`와 `?` | 15 | 15 | 5 | 5 | 15 |

각 파일을 같은 Impress에서 열어 PDF로 출력하고 1280px 너비로 렌더했다. 기준 사본의 PNG는 보관된 원본 화면과 SHA-256이 각각 일치했다. ODP로 변환만 해도 화면은 그대로였다. 첫 사례에서 제목만 바꾼 대조군은 `5건`이 5열로 줄고 부제의 `4월`은 10열로 유지됐다. 두 문서에서 선택한 문단이 있는 영역 밖의 픽셀은 그대로였다.

PDF에서 앞 글자의 오른쪽 좌표와 다음 글자의 왼쪽 좌표 차이도 각각 8.15→0.01pt, 4.30→−0.01pt, 8.09→0.18pt로 줄었다. Poppler로 이미지를 만들기 전부터 벌어져 있었다. `pdftotext -layout`이 추출한 `45 건`, `4 월`, `까요 ?`만 보고 원문에 띄어쓰기가 있다고 판정하면 안 된다.

## 편집 가능한 상태로 발표하려면

- **PowerPoint용 PPTX**는 원문과 텍스트 상자를 유지한다. 실제 대상 앱에서 숫자·단위, 문장부호, 줄 끝을 확인한다. 이 실험에서 PPTX만으로 세 곳을 모두 좁히고 원문까지 보존한 설정은 찾지 못했다.
- **Impress로 발표할 때**는 ODP 사본에서 해당 문단의 [아시아 문자 조판 옵션](https://help.libreoffice.org/latest/en-US/text/shared/01/05020700.html) 중 아시아 문자와 그 외 문자 사이의 자동 간격을 끄는 방법을 검토한다. 실험은 아래의 문단 속성을 직접 바꿨다. ODP 사본에서 숫자를 `46건`과 `3월`로, 질문을 `어느 곳이 산꼭대기일까요?`로 고쳐도 세 폭은 4·4·5열이었다. PPTX로 돌아가면 같은 Impress에서 다시 벌어졌다.
- **고정 화면으로 배포할 때**는 확인한 ODP에서 PDF를 직접 출력할 수 있다. 편집용 원본을 별도로 둔다. 다른 장과 표, 발표자 메모, 애니메이션, 실제 영사 환경은 따로 점검해야 한다.

## 재현 방법

1. `ppt/`의 Bash에서 `source tools/runtime.sh`를 실행하고 `.work/` 아래 새 실험 폴더를 만든다. 사본의 `ppt/presentation.xml`에서 `p:sldIdLst`에 대상 항목만 남긴다. `python3 tools/render.py <사본.pptx> <새 출력 폴더>`로 기준 화면을 얻는다. 여기서는 LibreOfficeDev 26.8.0.0.alpha0 빌드 `2c87e51`과 Poppler 26.05.0을 사용했다.
2. 실험 폴더의 절대 경로를 `work`에 지정한다. 프로필은 `profile=$(python3 -c 'from pathlib import Path; import sys; print(Path(sys.argv[1]).as_uri())' "$work/profile")`로 정하고 `soffice "-env:UserInstallation=$profile" --headless --convert-to odp --outdir "$work" <사본.pptx>`로 변환한다. 이후 변환에도 같은 프로필과 각기 다른 출력 폴더를 쓴다. ODP의 `styles.xml`에 있는 기본 도형 스타일의 문단 속성은 `style:text-autospace="ideograph-alpha"`였다. [ODF 1.3 §20.365](https://docs.oasis-open.org/office/OpenDocument/v1.3/os/part3-schema/OpenDocument-v1.3-os-part3-schema.html)에서 두 값의 의미를 확인할 수 있다.
3. ODP의 `content.xml`에서 대상 `draw:frame` 안의 `text:p`가 참조하는 문단 스타일을 새 이름으로 복제한다. 복제본의 `style:paragraph-properties`에 `style:text-autospace="none"`을 지정하고 대상 문단의 `text:style-name`만 교체한다. 첫 사본에서 제목 스타일 `P1`은 15개 문단이 공유했다. 기본 스타일이나 공유 스타일을 직접 바꾸면 다른 문단까지 영향을 받는다.
4. 변경 전후 ODP를 각각 `soffice "-env:UserInstallation=$profile" --headless --convert-to pdf:impress_pdf_Export --outdir "$work/새출력폴더"`로 내보내고 `pdftoppm -scale-to-x 1280 -scale-to-y -1 -png`로 비교한다. 변경본을 ODP와 PPTX로 각각 다시 저장한 뒤 같은 절차로 검사한다. 번들 Python의 `pdfplumber`가 읽은 PDF 글자 좌표로 `다음 글자의 x0 − 앞 글자의 x1`을 계산했다.
5. 이미지의 각 글자 쌍 내부에서 양쪽 글자 사이의 연속된 빈 세로 열을 센다. 위에서부터 0 기준으로 `5건`은 y=44–99, `4월`은 128–159에서 R<125인 픽셀을 글자로 봤다. 어두운 배경의 `요?`는 15–69에서 R>125를 썼다. 이 값은 두 화면을 비교하기 위한 측정 조건이다. 다른 크기와 글꼴에 적용할 합격선으로 쓰지 않는다.

### 효과가 없거나 원문을 바꾼 시도

PPTX 사본에서 한국어 언어 지정, 동일 글꼴 재지정, Sans와 Serif 교체, 경계에서 런 분리, `spc="0" kern="0"`, [문단의 줄바꿈과 문장부호 속성](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.drawing.textparagraphpropertiestype?view=openxml-3.0.1)을 각각 시험했다. 세 경계의 PDF 간격은 각각 약 8·4·8pt로 남았다. 한 글자에만 음수 자간을 적용하거나 U+2060을 넣어도 해소되지 않았다. 전각 치환은 문자가 바뀌고 빈 열이 13·7·1로 달라졌다. 반대로 실제 공백 한 칸을 넣으면 27·15·26열로 더 벌어졌다.
