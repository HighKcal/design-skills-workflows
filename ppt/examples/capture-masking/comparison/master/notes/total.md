# Slide 1

회의 자료를 보내려는데 담당자 이름과 전화번호가 화면에 함께 찍혔다고 생각해 보세요. 오픈소스기초설계 12팀의 가림캡처는 캡처한 화면이나 문서 이미지에서 개인정보 후보를 찾아, 공유 전에 가릴 수 있도록 돕는 데스크톱 앱입니다. 실제로 어느 부분이 바뀌는지 공개 예제로 살펴보겠습니다.

https://github.com/HighKcal/capture-masking/blob/d15dadb54ff672a2e99e7588fc2bc58a68da0109/README.md

---

# Slide 2

왼쪽 원본과 오른쪽 Windows 미리보기에서 회의 자료를 준비했다는 문장을 비교해 보세요. 이름란의 홍길동뿐 아니라 문장 안의 김하늘도 가려졌습니다. 전화번호와 이메일, 계정 ID까지 모두 다섯 곳이 바뀌었고 나머지 내용은 읽을 수 있습니다. 공개 합성 이미지 한 장에서 확인한 결과입니다.

https://github.com/HighKcal/capture-masking/blob/d15dadb54ff672a2e99e7588fc2bc58a68da0109/assets/linux/examples/synthetic.png
https://github.com/HighKcal/capture-masking/blob/d15dadb54ff672a2e99e7588fc2bc58a68da0109/docs/images/source-reproduction-windows.png

---

# Slide 3

원하는 영역을 직접 캡처하거나 PNG 파일을 불러오면 기본값인 완전 자동 모드가 찾은 후보를 모두 가립니다. 남겨 둘 정보가 있으면 개별 승인을 선택하세요. 처음에는 모든 항목에 체크가 되어 있으므로 남길 항목의 체크만 해제합니다. 오른쪽 Linux 실행 화면에서 미리보기를 확인한 다음 아래쪽 복사 버튼을 누르면 됩니다. Ubuntu에서는 옆에 있는 PNG 저장 버튼으로 파일을 만들 수도 있습니다.

https://github.com/HighKcal/capture-masking/blob/d15dadb54ff672a2e99e7588fc2bc58a68da0109/README.md
https://github.com/HighKcal/capture-masking/blob/d15dadb54ff672a2e99e7588fc2bc58a68da0109/docs/images/source-reproduction-linux.png

---

# Slide 4

가림캡처가 어디에서 이미지를 분석하는지 살펴보겠습니다. 사용자 PC에서 RapidOCR이 글자와 위치를 읽습니다. 한국어 이름은 인식 모델이 찾고, 전화번호와 이메일, 계정 ID는 정해진 규칙에 따라 후보로 고릅니다. 선택한 영역의 픽셀을 바꾸는 과정까지 PC 안에서 처리하며, 원본과 인식한 글자를 외부 분석 서비스에 보내지 않습니다. 다만 설치나 첫 실행에 필요한 구성 요소를 받을 때는 인터넷 연결이 필요할 수 있습니다.

https://github.com/HighKcal/capture-masking/blob/d15dadb54ff672a2e99e7588fc2bc58a68da0109/docs/architecture.md
https://github.com/HighKcal/capture-masking/blob/d15dadb54ff672a2e99e7588fc2bc58a68da0109/README.md

---

# Slide 5

막대 길이는 개인정보 항목 수를 나타냅니다. 2026년 11월 14일, 이전 버전 GUI07로 이미지 60장 속 149개 항목을 평가했습니다. 117개는 완전히 가렸고, 가리지 못한 19개와 일부가 남은 4개를 합한 23개에서 글자가 보였습니다. 출력이 차단된 9개는 별도 판정입니다. 0.1.2로 같은 평가를 반복하지 않았으므로 이 수치를 현재 버전에 그대로 적용할 수 없습니다. 공유 전에 이미지 전체를 직접 확인해 주세요.

https://github.com/HighKcal/capture-masking/blob/d15dadb54ff672a2e99e7588fc2bc58a68da0109/docs/evaluation.md

---

# Slide 6

사용하는 운영체제에 맞는 링크를 여세요. Windows 10 이상 x64라면 실행판 ZIP을 새 폴더에 모두 풀고 가림캡처.exe를 실행합니다. Ubuntu amd64에서는 DEB 파일을 APT로 설치하고 garim-capture를 실행합니다. 마지막 링크의 공개 예제 PNG를 내려받아 가림캡처 0.1.2의 기본 설정으로 열어 보세요. 이름 두 곳과 전화번호, 이메일, 계정 ID까지 다섯 곳이 가려지는지 확인하면 됩니다.

https://github.com/HighKcal/capture-masking/releases/tag/windows-v0.1.2
https://github.com/HighKcal/capture-masking/releases/tag/ubuntu-v0.1.2
https://github.com/HighKcal/capture-masking/blob/main/assets/linux/examples/synthetic.png
https://github.com/HighKcal/capture-masking/blob/d15dadb54ff672a2e99e7588fc2bc58a68da0109/docs/installation.md
https://github.com/HighKcal/capture-masking/blob/d15dadb54ff672a2e99e7588fc2bc58a68da0109/docs/qa/runtime-layout.json
