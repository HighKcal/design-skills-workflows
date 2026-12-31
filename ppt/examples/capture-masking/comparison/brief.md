# 가림캡처 소개

GitHub HighKcal/capture-masking 프로젝트의 앱을 처음 접하는 한국어 사용자를 위한 6장짜리 제품 소개를 만든다. 짧은 발표에 쓰고 PDF로도 혼자 읽을 수 있게 한다. 편집 가능한 16:9 가로형 PPTX를 먼저 만들고 같은 내용을 PDF로 내보낸다. 표지 포함 정확히 6장이다.

아래는 장별 주제와 근거다. 글의 표현, 디자인, 구성은 각 제작자가 정한다. 들어가는 사실과 수치는 유지한다. 각 장에 한글 발표자 노트와 관련 근거 URL을 남긴다. 공개 예제나 앱 이미지는 반드시 제공된 실제 화면을 사용한다. 문서에 비교 실험이나 제작 스킬 이름은 표시하지 않는다.

1. 가림캡처. 화면을 공유하기 전 이미지 속 개인정보를 찾아 가려 주는 데스크톱 앱. 오픈소스기초설계 12팀.
2. 합성 예제의 같은 부분을 가리기 전후로 보여 준다. 홍길동과 본문 속 김하늘, 전화번호와 이메일, 계정 ID까지 다섯 곳을 가려도 나머지 문장은 읽을 수 있다.
3. 대상 영역을 캡처하거나 PNG를 연다. 기본값인 완전 자동과 개별 승인(처음에는 모두 선택되어 있고 남길 항목은 체크 해제), 미리보기 확인 및 복사, Ubuntu에서 PNG 저장. Linux 실행 화면을 제시한다.
4. 사용자 PC에서 RapidOCR로 글자와 위치를 읽고 한국어 이름 인식 모델과 전화번호·이메일·계정 ID 규칙으로 후보를 찾는다. 선택 영역의 이미지 픽셀을 바꾼다. 원본과 인식한 글자를 외부 분석 서비스에 전송하지 않는다.
5. 공유 전 직접 확인할 이유. 이전 버전(GUI07) 2026년 11월 14일의 최종 이미지 평가. 이미지 60장, 개인정보 항목 149개 중 완전 가림 117개, 미가림 19개, 일부 잔존 4개, 출력 차단 9개. 글자가 보인 23개는 19개와 4개의 합. 편집 가능한 정량 비교를 포함한다. 0.1.2에서 재측정한 수치로 표현하지 않는다.
6. Windows 10 이상 x64에서 ZIP 압축을 풀고 가림캡처.exe 실행, Ubuntu amd64에서 DEB를 APT로 설치한 뒤 garim-capture 실행. 공개 PNG로 0.1.2 기본 설정에서 5곳을 가리는지 확인한다. 아래 링크 세 개를 각각 알아보기 쉽게 연결한다.

## 입력 원본
- https://github.com/HighKcal/capture-masking/tree/d15dadb54ff672a2e99e7588fc2bc58a68da0109 의 README.md, docs/architecture.md, docs/evaluation.md, docs/installation.md, docs/qa/runtime-layout.json 파일이 이 문서와 같은 폴더에 있다. 노트에는 https://github.com/HighKcal/capture-masking/blob/d15dadb54ff672a2e99e7588fc2bc58a68da0109/ 에 해당 경로를 붙여 쓸 수 있다.
- assets/synthetic.png 는 프로젝트의 assets/linux/examples/synthetic.png, assets/source-reproduction-windows.png 와 assets/source-reproduction-linux.png 는 프로젝트 docs/images/의 동명 이미지다. 원본이 1280×720, Windows 앱 화면에서 해당 미리보기는 대략 (37,262)부터 630×358이다. 공개 합성 데이터다. Copyright (c) 2026 capture-masking contributors, MIT License.
- 세 공통 삽화 assets/cover.png, assets/chip.png, assets/download.png 는 이번 프로젝트 소개를 위해 만들어 둔 ImageGen 그림이다. 실제 제품이나 화면 사진으로 소개하지 않는다. 주제에 맞게 사용한다. 외부 그림이나 새 AI 이미지를 추가하지 않는다. 전체 여섯 장의 원본 이미지 모두를 재료로 사용하되 어느 부분을 어떻게 놓을지는 자유다.
- Windows https://github.com/HighKcal/capture-masking/releases/tag/windows-v0.1.2
- Ubuntu https://github.com/HighKcal/capture-masking/releases/tag/ubuntu-v0.1.2
- 예제 https://github.com/HighKcal/capture-masking/blob/main/assets/linux/examples/synthetic.png

## 제작 조건
서체는 이 PC에서 사용 가능한 Noto Sans CJK KR 계열을 기본으로 한다. 문구와 데이터는 가능한 한 PowerPoint에서 편집할 수 있게 둔다. 가독성과 시각적 완성도를 확인하면서 첫 제작과 한 차례의 디자인 보정을 한다. 변환 오류, 정보 누락, 잘림 등은 해소될 때까지 기술적으로 수정한다. 내부 도구가 본문 밖의 노트나 클릭 링크를 저장하지 못한다면 제작 환경의 제약을 기록하고 원본 파일은 그대로 둔다. 이 경우에도 필요한 노트와 주소를 별도로 작성한다.
