# iPhone 화면과 Apple·Microsoft의 제작 과정에서 얻은 검토 질문

2026-12-27에 공개 자료를 확인했다. **관찰**은 제품 설명서의 예시 화면 또는 공개 코드를 직접 살핀 결과다. **설명**은 제작자·연구진의 주장이다. **적용**은 발표자료에서 시험할 가설이다. 실기기 조작, 코드 실행, PowerPoint 실측, 발표 청중의 선호 조사는 이 기록의 범위 밖이다.

## 1. 날씨와 건강 앱에서 무엇을 먼저 읽는가

- **관찰** [iPhone 날씨 설명서](https://support.apple.com/guide/iphone/check-the-weather-iph1ac0b35f/ios)의 [첫 화면](https://ipcdn-web.apple.com/assets/v2/web/369c432f-9663-45a9-bc12-e358412ca70e)에서 Cupertino의 현재 기온 63°가 가장 크다. 시간대별 예보 첫 칸에도 63°가 있고, 오늘의 범위 53°~78°가 일별 행에 반복된다. 현재와 이후를 같은 줄에서 비교할 수 있다.
- **설명** Apple은 [WWDC22의 별도 강수 예시 13:37–13:52](https://developer.apple.com/videos/play/wwdc2022/110340/?time=817)에서 차트 위 문장이 비가 시작될 때와 지속 시간을 알려 준다고 설명한다. [건강 앱의 추세 미리보기 10:33–10:51](https://developer.apple.com/videos/play/wwdc2022/110340/?time=633)는 눈금과 값을 상세 보기에 둔다. [같은 해 다른 발표 6:46–7:10](https://developer.apple.com/videos/play/wwdc2022/110342/?time=406)는 한 번 눌러 상세 정보를 볼 수 있다는 전제를 밝힌다.
- **적용** 비교 장면에서는 요약과 근거 양쪽에 기준값을 반복해도 좋다. 청중이 어떤 값에서 무엇이 달라졌고 언제까지 유효한지 짚을 수 있는지 본다. **반례** 추세만 예고하는 장면은 다음 장에서 눈금을 제시할 수 있다. 혼자 읽고 결정을 내려야 하는 장에서 단위·기간·판정을 바꾸는 조건이 발표 노트에만 있으면 그 판단을 재현할 수 없다.

## 2. 실시간 현황은 공간이 줄어도 무엇을 남기는가

- **관찰** [iPhone 사용 설명서의 Dynamic Island](https://support.apple.com/en-gb/guide/iphone/iph28f50d10d/26/ios/26) [예시 화면](https://help.apple.com/assets/69F8EBBDF3B89A4F6E0C704C/69F8EBC43862495245036393/en_US/8993f561d17643910a495767d81bddb5.png)에는 홈 화면 위로 음성 메모의 파형과 경과 시간 0:43이 함께 보인다. 설명서는 길게 눌러 상세 정보를 여는 방법을 안내한다.
- **설명과 구현** [WWDC23 1:58–2:10](https://developer.apple.com/videos/play/wwdc2023/10194/?time=118)의 잠금 화면 타이머는 이름·남은 시간과 일시 정지·취소를 제공한다. [11:23–12:08](https://developer.apple.com/videos/play/wwdc2023/10194/?time=683)에는 다른 일을 하면서도 상태를 보도록 좁은 화면에서 정밀도를 낮추는 선택까지 제안한다. [ActivityKit 예제](https://developer.apple.com/documentation/activitykit/displaying-live-data-with-live-activities.md)의 `Create the compact and minimal presentations`와 `Create the expanded presentation`에서 축소형은 캐릭터와 상태값을 짝짓고 확장형은 사건 설명을 더한다. 공개 예제와 기본 앱 내부 구현은 구분한다.
- **적용** 진행 보고를 축약할 때 대상과 상태를 함께 남긴다. 다른 장면에서 숫자만 본 독자도 그것이 경과 시간인지 남은 시간인지 알아낼 수 있어야 한다. **반례** 반올림하면 기준선 통과 여부가 바뀌는 수치라면 충분한 자릿수와 단위를 유지한다. 정적인 슬라이드에는 길게 눌러 복원할 정보가 없다.

## 3. Apple은 무엇을 바꾸며 시안을 검토했는가

- **공식 시연** [WWDC14 6:33–7:44](https://developer.apple.com/videos/play/wwdc2014/223/?time=393)에서 제작자는 대상 사용자에게 구체적인 일을 해 보게 하고 막힌 곳을 찾으라고 권한다. [23:38–24:33](https://developer.apple.com/videos/play/wwdc2014/223/?time=1418)에는 평점 찾기와 근처 매장 찾기의 차이로 목록과 지도를 남긴다. [54:23–54:37](https://developer.apple.com/videos/play/wwdc2014/223/?time=3263)에는 둘을 합친 뒤 두 영역이 같은 매장을 가리키는지 모호해진다. 교육용 가상 앱 사례이며 참여자 표본이나 선호율은 확인되지 않는다.
- **공식 시연** [WWDC22 4:52–5:49](https://developer.apple.com/videos/play/wwdc2022/110340/?time=292)에서 일별 판매량을 점으로 그리자 패턴이 흐렸다. 선은 추세를 드러냈지만 격일 휴업을 넣자 급경사에 시선이 쏠려 막대로 바꿨다. [8:56–10:03](https://developer.apple.com/videos/play/wwdc2022/110340/?time=536)에는 배터리 잔량의 고정 범위와 걸음 수의 가변 상한을 대비하고 판매량 막대는 0부터 그린다.
- **적용** 초안의 표와 그래프가 같은 대상·기간을 가리키는지 서로 대조한다. 값이 0인 날과 수집하지 못한 날을 각각 넣고 독자가 구분할 수 있는지 본다. **반례** 막대 길이로 양을 비교할 때는 0 기준을 지킨다. 미세한 변동을 읽는 선그래프에는 범위를 명시한 확대축이 유용할 수 있다. 차트 종류 자체를 채점하지 않는다.

## 4. Microsoft 연구에서 사용자 피드백이 바꾼 내용

- **연구 결과** Microsoft·워싱턴대의 [Chart Reader, CHI 2023 §3, 그림 1](https://www.microsoft.com/en-us/research/wp-content/uploads/2023/04/ChartReader-CHI2023.pdf#page=4)은 Microsoft 내부에서 모집한 시각장애인 화면 읽기 도구 사용자 10명과 5개월간 진행한 세 차례의 개별 공동 설계 과정을 기술한다. 회차 내에서는 같은 자료를 쓰고, 피드백을 반영한 다음 회차에서 이전 사례를 다시 본 뒤 새로운 유형을 도입했다.
- **수정과 한계** [§5, Reading vs. Announcements 및 Random access to data](https://www.microsoft.com/en-us/research/wp-content/uploads/2023/04/ChartReader-CHI2023.pdf#page=14)에서 긴 설명 중 일부를 다시 듣기 어렵다는 의견으로 문장 단위로 읽을 수 있는 모드를 추가했다. 일부는 모드 전환을 불편해했다. §6.1에는 요약에서 멈춘 사람과 원자료까지 탐색한 사람이 모두 나온다. 웹 차트 이용자에게서 나온 반응을 발표 청중 전체의 평가로 확대할 수 없다.
- **공개 코드 대조** §5는 필터로 관련 계열이 전부 사라지면 주석을 제외했다고 보고한다. 공개본 [`line-chart.ts` 1107–1130행](https://github.com/microsoft/chart-reader/blob/44f9729c3176ddc880012df927c4317f83f277e2/src/line-chart.ts#L1107-L1130)에서 데이터와 축은 다시 그리지만 주석 갱신은 할 일로 남아 있다. [1211–1223행](https://github.com/microsoft/chart-reader/blob/44f9729c3176ddc880012df927c4317f83f277e2/src/line-chart.ts#L1211-L1223)은 별도로 불러온 주석에서 요약을 가져온다. 논문과 공개본의 버전 일치나 실제 실행 결과는 확인하지 못했다.
- **적용** 배포본에서는 요약에서 원자료로 돌아갈 길을 제공한다. 복제한 파일에서 수치를 바꿔 순위를 뒤집고 차트 원본·레이블·제목·주석·대체 텍스트·발표 노트를 다시 대조한다. 직접 고칠 수 있는지와 관련 문구가 자동으로 갱신되는지는 따로 기록한다. 새 과제에서도 같은 문제가 생기는지 확인한다.

## 5. PowerPoint에서 사람이 다시 확인할 부분

- **제품 설명** [2015년 PowerPoint Designer 발표의 Introducing PowerPoint Designer](https://www.microsoft.com/en-us/copilot/blog/2015/11/13/the-evolution-of-powerpoint-introducing-designer-and-morph/)는 그래픽 디자이너와 만든 여러 배치안에서 풍경 사진과 차트 이미지를 구분해 구도를 제안한다고 설명한다. **적용** 사진은 주체가 살아남는지, 증거 그림은 축·단위·범례·예외가 잘리지 않는지 원본과 대조한다. 자동 제안이나 자료의 인기는 전달력의 증거로 쓰지 않는다.
- **실무 지침** [읽기 순서 수정 절](https://support.microsoft.com/en-us/powerpoint/accessibility/video-create-slides-with-an-accessible-reading-order)은 배치를 바꾼 뒤 읽기 순서 창을 위에서 아래로 확인하고 장식물을 제외하도록 한다. [글자색과 화면 읽기 도구 시험 절](https://support.microsoft.com/en-us/accessibility/powerpoint/make-your-powerpoint-presentations-accessible-to-people-with-disabilities)은 투명 텍스트 상자나 비문자 요소의 대비를 검사기가 놓칠 수 있다고 밝힌다.
- **적용** 렌더링에서 중요한 글자와 선의 대비를 보고, 원본에서 읽기 순서와 대체 설명을 별도로 본다. **반례** 그림이 똑같아도 읽기 순서가 바뀔 수 있다. XML 검사나 화면 미리보기만 수행했다면 실제 PowerPoint와 화면 읽기 도구 검증은 미확인으로 남긴다.
