# 좋은 시연은 무엇을 해 보게 하나

2026-12-29. [공연 제작회의](../examples/cue/README.md)는 [업무 한 건을 따라가 보자](ledger.md)는 제안에서 시작했다. 서로 다른 세 AI가 시청자 반응, 공개 발표 원본, 인쇄물의 실제 사례를 나눠 조사했다. 아래는 원문·구현과 대조하고 이번 제작에서 바꾼 선택이다.

## 다시 보고 싶은 곳과 따라 할 수 있는 곳

[Config 2024에서 다시 보고 싶은 발표를 적은 Vishwanath](https://throughputdesign.substack.com/p/14-config-talks-i-will-rewatch)는 2024년 7월 7일 글에서 Figma Slides의 영상을 소개하며 커서의 움직임과 음악의 호흡을 콕 집었다. 특정 장면의 시청 시간을 재거나 여러 시청자의 호평을 집계한 자료는 없다. 정지 화면으로 바꿔도 같은 반응을 얻을 근거는 약하다.

[영상](https://www.youtube.com/watch?v=p-B--SGq_ZQ&t=29s)의 제목·연결을 확인하고 [공개 장면 기록](https://launchscene.app/v/figma-slides-presenting-figma-slides)의 13~15번을 [Figma 조절 방법의 4단계](https://help.figma.com/hc/en-us/articles/24244814883735-Adjust-tone-using-Figma-AI)와 대조했다. 29~36초에 조절판과 본문이 양옆으로 놓인다. 주황점을 옮기면 글이 짧아지고, 그 글이 있던 편집 화면이 돌아온다. 시점과 세부 구도는 장면 기록을 따랐다. 원영상을 직접 재생해 소리와 화면을 맞춰 보지는 못했다.

우리에게 남은 질문은 **보는 사람이 조작 결과를 찾아내는 순간도 보여 줄 만한 장면일까**다. 그래서 새 기능의 장점을 선언하기 전에 포스터 한 줄만 바꿨다. 발화자의 설명을 듣기 전 스스로 다음 행동을 정할 수 있도록 6장을 따로 멈췄다. 도구가 고치지 못한 차이를 직접 발견하는 것이 이 제안에서 필요한 경험이다.

## 바뀐 결과를 원래 자리에서 확인하기

[Anthony Fu의 Vite DevTools 발표 원본 498~527행](https://github.com/antfu/talks/blob/c4d2d4892cac4f93ed5f9e3e9eae4adfc2bb5871/2025-10-09/src/slides.md#L498-L527)에는 그림 폭을 정한 두 값과 발표 메모가 있다. [세로 목록](https://github.com/antfu/talks/blob/c4d2d4892cac4f93ed5f9e3e9eae4adfc2bb5871/2025-10-09/src/public/vd/plugins.png)의 4번 행에 보이는 `unocss:global:build:scan`이 [가로 상세 화면](https://github.com/antfu/talks/blob/c4d2d4892cac4f93ed5f9e3e9eae4adfc2bb5871/2025-10-09/src/public/vd/plugins-details.png) 왼쪽 위에 그대로 있다. 실제 두 PNG를 열었다. 이름 앞부분의 초록빛은 유지하고 목록 뒤는 흐려지며, 코드에서 그림에 준 폭은 `w-120`에서 `w-300`으로 바뀐다. 발표자는 기록을 보고 어느 플러그인이 어느 파일에서 오래 걸리는지 좁힐 수 있는 뜻을 설명한다. 청중 반응이나 도입 효과 자료는 아니다.

[iPhone 사진의 라이브 텍스트 사용 순서](https://support.apple.com/en-gb/guide/iphone/iph37fdd714b/ios)에는 사진 열기, 글자 길게 누르기, 필요한 부분 선택, 복사하기가 이어진다. [WWDC22 Live Text 시연](https://developer.apple.com/videos/play/wwdc2022/10026/)에서 Adam Bradford가 확대 중 위치가 어긋날 때 이미지가 놓인 뷰와 상호작용을 맞추는 사례를 짚는다. 시연의 발화와 공개 사용법을 읽었다. 기기를 직접 조작하지 않았다.

공연 포스터의 **제목 행 자체를 확대**했다. 그 제목을 다시 치면 글꼴이 달라 보인 첫 출력의 흔적이 없어질 수 있다. 2장에서 전체 포스터를 열고 3장은 실제 같은 출력 이미지를 PowerPoint에서 자른다. 5·6장에서는 글자 한 개만 달라져야 한다. 제작자가 자료를 새로 쓰는 곳과 실제 출력에서 관객이 확인할 곳을 나눠야 했다.

## 실제 글씨에서 사라진 것

- [Type Ơi가 Donny Trương에게 흔한 실수를 물은 대목](https://visualgui.com/2021/10/29/type-oi-talks-with-donny-truong-about-vietnamese-typography/)에서 현업 디자이너는 에덴센터의 필기체 인쇄물에 베트남어 부호가 있는 글자만 산세리프로 바뀐 사례를 회고한다. 검색된 원문 대목을 대조했으며 당시 배너 사진은 확인하지 못했다. 저자가 만든 [별도의 충돌 비교 표본](https://vietnamesetypography.com/design-challenges/)은 글자가 지원되더라도 부호와 옆 글자의 간격을 봐야 할 이유를 설명한다.
- [Tuổi Trẻ에 실린 Quang Định의 지적](https://tuoitre.vn/bang-ten-duong-viet-sai-501106.htm) 중 두 번째 교차로 사례에서는 Nguyễn Đình Chiểu의 Đình을 Đinh으로 적었다. 필자가 중요하게 본 것은 역사 인물의 이름을 정확하게 쓰는 일이었다. 실린 사진은 첫 번째 사례다. 이 기사의 오자를 글꼴 부족 탓으로 돌리지 않았다.
- [Microsoft의 대체 글꼴 설명](https://learn.microsoft.com/en-us/globalization/fonts-layout/fonts#font-fallback)은 Tahoma로 여러 언어를 썼을 때를 예로 든다. 운영체제나 응용 프로그램에 따라 대체 글꼴이 다를 수 있다. 이번에 Noto Sans가 나타난다는 증거는 우리가 열어 본 PDF다. 다른 환경에서의 결과를 예측할 수 없다.

그래서 **글자를 정확히 입력했어도 서체가 바뀌는 경우**, **서체는 고르게 보이지만 글자를 잘못 입력한 경우**를 둘 다 직접 만들었다. 사람 앞에서는 첫 사례에서 바꾼 원고가 없는지, 두 번째에서는 달라진 서체가 없는지 확인한다. [실제 출력 세 건과 독립 독해](../examples/cue/studio.md)에서 크기와 입력 문자열을 대조했다. 이 세 건으로 모든 문자와 언어의 조판을 검증할 수 없다.

## 다음 실험에서 바꿔 볼 부분

청중이 업무를 이어받는 발표라면, 결과를 소개하기 전과 결과를 써 본 뒤에 서로 다른 질문을 할 수 있다. 먼저 **화면을 넘길 때 달라진 대목을 직접 발견했는가**를 확인한다. 다음에는 **다른 자료 한 건을 주고 그대로 일해 보면 무엇이 막히는가**를 기록한다. 이번에는 ‘수정한 뒤 일치’의 기록 방식을 고쳤다. 두 단계에서 같은 편집이 돋보였을 때만 발표 자체와 이어 쓸 자료를 함께 추천할 근거가 생긴다. 무대용 시나 작품 소개처럼 이어 받을 일이 없는 의뢰에는 이 절차를 얹지 않는다.
