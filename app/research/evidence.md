# 앱에서 사람이 하려던 일을 지키는 설계

2026-12-27~29에 공개 원문을 확인했다. 관찰한 **제품 판단**과 **제작 방식**, 팀이 시험할 **가설**을 구분했다. 공개 후기와 코드의 저자가 각자 보고한 내용을 이 프로젝트의 관찰 결과로 합산하지 않는다. 외부 원본은 저장하지 않는다.

## 1. 제품을 쓰는 사람이 말한 가치

| 원문의 위치와 발화자 | 확인한 내용과 한계 | 이번 연구에서 달라진 선택 |
|---|---|---|
| [지하철 종결자 한국 App Store, ‘이래서 이 어플을 떠날 수가 없습니다’, 2018-02-06](https://apps.apple.com/kr/app/%EC%A7%80%ED%95%98%EC%B2%A0-%EC%A2%85%EA%B2%B0%EC%9E%90-smarter-subway/id580488128?platform=iphone&see-all=reviews) | 재설치한 이용자가 다음 열차를 다시 보기 쉬워진 점과 부근 버스 정보까지 확인하는 점을 반겼다. 개편 당시 한 후기다. | 잘 다듬은 첫 화면 외에 첫 선택이 무산된 뒤 다음 가능한 행동을 확인한다. 교통 정보의 정확성이나 현 버전 만족도로 확대하지 않는다. |
| Libby 이용자 [gogiraffes의 댓글](https://www.reddit.com/r/LibbyApp/comments/1w5l6f2/comment/p7hcjmq/)과 [skorens의 반례](https://www.reddit.com/r/LibbyApp/comments/1vznwxh/comment/p68b5ko/) | 한 명은 하단 아이콘과 카드 색의 연동으로 도서관을 알아봤다. 다른 한 명은 카드가 많아지자 색으로 구별하기 어려웠다. 이 경험만으로 임계 개수를 정할 수 없다. | 같은 계열의 두 대상에서 강조색을 빼도 현재 대상과 상태를 따로 읽을 수 있는지 확인한다. 색을 일괄 금지하지 않는다. |
| Paprika 이용자 [malt_soda-의 댓글](https://www.reddit.com/r/MealPrepSunday/comments/rvbcwp/comment/hr4ejrs/)과 [Vanderhino의 사례](https://www.reddit.com/r/PaprikaApp/comments/1ij9yc3/comment/mdimk7g/) | 매장 순서대로 장보기 목록을 맞춘 배치를 기억하는 점은 편했다. 다른 사용자는 서로 다른 버섯이 한 품목으로 합쳐진다고 보고했다. 원인과 현 버전 재현은 확인하지 못했다. | 목록의 재배치와 개별 항목의 정체성을 분리한다. 총 개수가 맞아도 대상이 바뀌면 실패다. |
| [Apple Design Awards 2025, Interaction 부문 Mela와 iA Writer](https://developer.apple.com/design/awards/2025/) | Apple은 최종 후보 Mela에서 조리 단계별 강조, iA Writer에서 집중을 유지하는 동작을 설명한다. 심사 측 설명이며 사용자 진술과 구분한다. | 예쁜가와 별개로 어느 순간 무엇이 강조되어야 하는가를 검토한다. 모든 앱에서 주변 문구의 대비를 낮추는 근거로 사용하지 않는다. |

## 2. iPhone에서 같은 말이 다른 결과를 낼 때

아래는 iOS 26 사용 설명서, 지원 문서, 발표의 공식 설명이다. 시연 대본을 읽은 범위이며 실제 기기에서 위치·감각·동기화 시간을 재지 않았다.

| 출처와 확인한 위치 | 관찰 | 적용할 판단과 보류할 주장 |
|---|---|---|
| [파일 앱, ‘저장 공간 확보하기’ 및 ‘파일 삭제하기’](https://support.apple.com/ko-kr/104953), [사진, ‘복구된 항목 찾기’](https://support.apple.com/ko-kr/guide/iphone/iph995007f21/26/ios/26), [공유 사진 보관함 참여 시](https://support.apple.com/ko-kr/104967) | iCloud Drive 다운로드를 기기에서 지워도 원본은 남는다. 원본 삭제는 같은 계정 기기에 반영된다. 최근 삭제된 항목은 통상 30일 동안 복구할 수 있다. 사진의 ‘복구된 항목’ 모음에서 삭제하면 즉시 영구 삭제된다. 공유 보관함에서 복구 권한도 추가한 사람에 따라 다르다. | 명칭과 결과가 일치하는지 대상·범위·복구 가능성을 따로 본다. 비슷한 이름의 모음에 동일한 보호 장치를 전제하지 않는다. 타사 클라우드 보관 기한은 별도 계약을 따른다. |
| [Mail 전송 취소와 지연](https://support.apple.com/ko-kr/guide/iphone/iph0e7288015/26/ios/26), [메시지 전송 취소하기](https://support.apple.com/ko-kr/guide/iphone/iphe67195653/26/ios/26), [전송 실패 시 보낼 편지함](https://support.apple.com/ko-kr/102556) | Mail은 10초의 기회와 지연 설정을 설명한다. 버튼 위치는 대체 텍스트와 본문이 다르다. iMessage는 최대 2분, 구버전 수신자에게 원본이 남을 수 있다. 실패한 메일은 보낼 편지함에서 주소를 확인하고 다시 보낸다. | 대기·실패·완료와 재시도 가능성을 구분하는 근거다. 임의의 시간값이나 위치를 복사하지 않는다. 대기 중에 성공을 알리는 반례를 만든다. |
| [Mail 임시 저장](https://support.apple.com/ko-kr/guide/iphone/iph37c056e7/26/ios/26), [HIG Alerts, Best practices 및 iOS](https://developer.apple.com/design/human-interface-guidelines/alerts.md) | 작성 창을 잠시 내려놓고 제목을 눌러 돌아올 수 있고, 별도로 임시 저장할 수도 있다. HIG는 흔히 되돌릴 수 있는 동작과 드물고 비가역적인 동작을 구분한다. | 중단 후 직전 맥락과 지속되는 데이터의 수명을 분리한다. 확인창 개수는 평가 지표에서 뺀다. |
| [WWDC25 323, 12:29 및 13:03](https://developer.apple.com/videos/play/wwdc2025/323/?time=749) | Mail은 상황에 따라 축약된 검색 버튼에서 키보드 위 검색 필드로 바뀐다. 건강 앱을 예로 든 전용 검색 탭은 추천 탐색과 직접 입력을 구별한다. | 과제의 중심이 탐색인지 보조 도구인지에 맞춰 진입 구조를 달리한다. 축약형과 전용 탭의 우열을 미리 정하지 않는다. |
| [WWDC24 10074, 06:16과 09:19](https://developer.apple.com/videos/play/wwdc2024/10074/?time=376), [VoiceOver 제스처, 항목에서 동작 수행하기](https://support.apple.com/ko-kr/guide/iphone/iph3e2e2281/26/ios/26) | 글자가 커지면 연락처 포스터 옵션은 전폭 세로 배치로 바뀐다. 설정의 장식 아이콘은 함께 키우지 않는 예도 있다. VoiceOver의 선택과 활성화는 별도 동작이다. | 실제 글자 증가와 가로폭 감소를 나누어 본다. 중요한 동작을 제스처로만 제공하는지 검토한다. 웹의 키보드·접근성 트리는 VoiceOver 실기 근거가 될 수 없다. |

## 3. 공개된 제작 방식에서 가져온 절차

- **Apple**의 [WWDC26 227](https://developer.apple.com/videos/play/wwdc2026/227/)에서 02:56부터 독서 모임의 기능을 좁히고 여러 이름 붙인 시안을 재조합한다. 07:31부터 모임 미정, 긴 설명, 긴 순위 목록 같은 데이터를 넣어 접고 펼칠 범위를 바꾼다. 11:19부터 전환을 여러 단계로 분리해 조정한다. 그래서 탐색할 때는 정보 구조가 다른 두 경로를 실제로 만들고, 채택할 부분을 근거로 골라서 접점만 재조정한다. 이 실험의 두 경로 수는 비용을 맞춘 연구 선택이다. Xcode가 없는 환경에서는 같은 질문을 분리된 미니 화면으로 시험한다.
- **Microsoft**의 [인지적 배제 사례, Visual Studio IntelliCode와 집중 시간](https://inclusive.microsoft.design/articles/case-studies-creating-for-cognition)에서 팀은 개발 언어 대신 집중상의 어려움을 기준으로 참가자를 찾고, 자동 제안 시점과 잘 안 보이는 단서를 함께 검토했다. 일정 관리에서는 방해와 업무 복귀를 함께 조사했다. [워크시트](https://inclusive.microsoft.design/articles/inclusive-design-for-cognition-worksheet)의 목적과 부담을 연결하는 방식을 적용해, 알림이 사라진 뒤 다른 항목을 보고 돌아오는 절차를 넣는다. 시뮬레이션으로 당사자와의 공동 설계나 집중력 향상을 입증할 수 없다.
- [Expo 공개 스킬의 폼·목록 지침](https://github.com/expo/skills/blob/759923e0f388dbdab41d014a47fbf87a74bf6621/plugins/expo/skills/expo-native-ui/SKILL.md#L68-L104)은 키보드가 열린 상태의 첫 입력도 고려한다. [Stitch taste-design의 단일 열 권장](https://github.com/google-labs-code/stitch-skills/blob/5f0a59a4b58fd4e1eac60b95447bfb8005412902/plugins/stitch-utilities/skills/taste-design/SKILL.md#L76-L98)은 디자인 생성이라는 별도 맥락을 갖는다. [Pocket Casts의 GridHelper](https://github.com/Automattic/pocket-casts-ios/blob/41481bd18cf79c9fb6eac365913424ff358e736a/podcasts/Podcasts/Helpers/GridHelper.swift#L44-L82)는 같은 폭에서도 사용자 설정, 큰 글자 범주로 열 수를 바꾼다. 그래서 열 수, 카드 유무, 특정 모양을 채점하지 않는다. 이 코드는 우리가 빌드한 앱이 아니다.
- [Now in Android의 카드](https://github.com/android/nowinandroid/blob/2982e63cb691ad49cd009aab43dc206fee6699c2/core/ui/src/main/kotlin/com/google/samples/apps/nowinandroid/core/ui/NewsResourceCard.kt#L113-L173)는 열기·저장·주제 이동을 다른 동작으로 처리한다. [AntennaPod의 완료행 강조 예외](https://github.com/AntennaPod/AntennaPod/blob/e696b5cb6a2360c369443afd09e6449dc7d54725/app/src/main/java/de/danoeh/antennapod/ui/episodeslist/EpisodeItemListAdapter.java#L121-L131)와 [Bluesky의 실패 원인별 재시도 테스트](https://github.com/bluesky-social/social-app/blob/946700f30a6fcb239e477a9f5eaf3aeffff344b5/src/state/messages/__tests__/convo.test.ts#L331-L365)는 겹치는 상태와 오류 원인을 구분한다. 단일 성공 탭만 보던 검사를 상태 조합과 이웃 항목 불변 검사로 넓혔다. 소스만으로 사용자가 더 편해졌다고 주장하지 않는다.

## 4. 스킬 연구에서의 구분

[OpenAI의 평가 절차](https://developers.openai.com/blog/eval-skills)에서 호출 신호와 작업 중 회귀를 나누고, [Anthropic의 기준 비교](https://github.com/anthropics/skills/blob/main/skills/skill-creator/SKILL.md) 중 ‘Spawn all runs’에서 같은 요청과 이전 버전 보존을 참고했다. [Stitch의 다음 프롬프트 인수인계](https://github.com/google-labs-code/stitch-skills/blob/main/plugins/stitch-utilities/skills/stitch-loop/SKILL.md)는 이 저장소의 NEXT.md와 회차 상태 대조로 옮겼다. [피드백의 회귀 테스트화](https://developers.openai.com/cookbook/examples/agents_sdk/agent_improvement_loop)는 확인한 실패를 다음 신규 과제와 분리해 재검사하는 데만 쓴다. 외부 실행기나 자동 일정은 사용하지 않는다.

다음 질문은 같은 대상의 상태를 읽는 단서가 조작을 방해하지 않으면서도 오래 남는가다. 일반 이용자의 호평을 특정 스타일의 정답으로 쓰지 않는다. 새 과제는 공개 사례의 UI·콘텐츠를 복제하지 않으며 연구자 외에는 판정 기준을 제공하지 않는다.

## 5. 작업물을 판독하는 순간과 조작하는 순간

첫 두 실험의 독립 검토가 갈린 뒤 사용자가 도구를 **찾고**, 값을 **조절하고**, 작업을 **다시 판독하는** 순간을 구분했다. 다음 과제에서는 같은 작업물의 움직임과 수치가 각각 맞는지, 판독할 곳을 조작 표시가 가리는지 확인한다.

| 원문과 위치 | 무엇을 확인했나 | 무엇을 바꾸나 |
|---|---|---|
| [Snapseed 사용자의 원글](https://www.reddit.com/r/snapseed/comments/1ndr9x7/hey_snapseed_team_thank_you_for_undoing_the/), [제작진 계정의 설명](https://www.reddit.com/r/snapseed/comments/1ndr9x7/comment/nemgbca/), [사용자 d-a-v-e-의 재시험](https://www.reddit.com/r/snapseed/comments/1ndr9x7/comment/nes65nj/) | 사용자는 예시 사진의 색 때문에 작업에 집중하기 어렵다고 했다. 제작진은 Selective 조절 중에 표시점을 숨기도록 바꿨다고 설명했다. 사용자는 한쪽이 어두운 사진에서 흰 원이 사라지니 이전처럼 미리보기를 반복하지 않아도 균형을 보기 쉬웠다고 했다. | 선택해야 할 때와 미세하게 비교할 때 같은 표시가 유익한지 다시 본다. 이 한 사례로 모든 보조선을 없애지 않는다. |
| [Obsidian의 모바일 1.16 소개](https://obsidian.md/changelog/2026-12-22-mobile-v1.16.2/), [iiz의 요청](https://forum.obsidian.md/t/allow-multiple-rows-and-adjustable-button-density-in-the-native-mobile-editor-toolbar/123375), [외부 키보드 사용자의 반례](https://forum.obsidian.md/t/mobile-option-to-hide-mobile-toolbar-if-an-external-keyboard-is-attached/27114) | iiz는 명령 목록과 새 편집 도구를 반기면서도 본인의 이전 플러그인 구성에서 20개였던 즉시 보이는 명령이 7개로 줄었다고 했다. 다른 시기의 외부 키보드 사용자는 가용 공간을 되찾으려 툴바를 숨기고 싶어 했다. | 한 번 보이는 수를 높일수록 좋다는 규칙을 쓰지 않는다. 실제 연속 작업 중 도구를 다시 찾는 횟수와 작업물의 가용 면적을 같이 본다. 기기·버전이 달라 수치는 직접 비교할 수 없다. |
| [Figma UI3 사용자 게시물](https://forum.figma.com/share-your-feedback-26/ui3-feedback-3058/index6.html), [제작진의 Docked panels와 Blend modes 회고](https://www.figma.com/blog/our-approach-to-designing-ui3/) | 창 가장자리의 틈이 거슬린다는 사용자가 있었다. 제작진은 공개 베타 피드백 후 양옆 패널을 고정하고 일부 다른 맥락에서는 띄운 채로 뒀다. 혼합 모드를 아이콘만으로 바꾸면 현재 값을 보려고 툴팁을 기다려야 해 기본값과 달라질 때 메뉴를 노출했다. | 작은 폭에서도 바뀐 값을 확인하기 위해 다시 열어야 하는지 검사한다. 데스크톱 편집기에서의 패널 위치를 앱 공통 지침으로 고정하지 않는다. |
| [Flighty 호주 App Store, Mateuss.siedi의 후기](https://apps.apple.com/au/app/flighty-live-flight-tracker/id1358823008?platform=iphone&see-all=reviews) | 한눈에 파악하기 좋은 실시간 현황과 Dynamic Island 표현을 호평한 사람이 탑승구 정보가 나타나지 않았던 일도 적었다. 원인에 대한 본인 추정은 확인하지 못했다. | 눈에 잘 들어오는 표면과 필요한 값이 온전한지는 따로 본다. 아직 없는 값과 확인된 0을 구분한다. |
| [Brehmer 등, 그림 5와 8 및 4.4절](https://arxiv.org/pdf/1907.03919#page=6) | 휴대폰으로 추세를 비교한 96명의 실험에서 움직이는 그래프 쪽 자신감과 주관적 용이성이 높았다. 작은 정적 그래프를 나란히 본 쪽이 9개 중 7개 과제에서 빨랐다. 정확도가 더 높은 쪽은 과제별로 달랐다. 움직이는 쪽은 첫 12.5초 재생을 기다려야 했다. | 흥미, 자신감, 정확한 결과와 시간은 별개다. 출처의 참가자 수와 시간은 이번 AI 검토에 합산하지 않는다. |

## 6. 초점이 사라진 뒤의 플랫폼 차이

0001에서 필터로 행이 사라졌을 때, 0002에서 마지막 천이 소진됐을 때 초점이 어디에 갔는지 다시 봤다. 다음 표는 공식 설명과 소스 수준에서 확인한 **추가 시험의 근거**다. 이번 Linux 실행으로 검증한 플랫폼 범위는 [환경 기록](README.md)에 따로 적었다.

- AndroidX [삭제 후 복원 대조 코드](https://android.googlesource.com/platform/frameworks/support/+/bc97baf5bf9f9cddbfaeeba5758104f90fb7a8ba/compose/ui/ui/src/androidInstrumentedTest/kotlin/androidx/compose/ui/focus/FocusRestorerTest.kt#396)는 자식 3에 초점을 둔 뒤 해제하고 삭제한다. 부모에 다시 요청했을 때 정한 대체 자식 2가 초점을 받는다. [그룹의 복원 지침](https://developer.android.com/develop/ui/compose/touch-input/focus/focus-restoration)대로 재진입과 삭제 직후를 별개로 시험한다. [상태 복원 시험](https://developer.android.com/reference/kotlin/androidx/compose/ui/test/junit4/StateRestorationTester)은 로컬 상태에 한정돼 Activity 콜백의 근거로 쓸 수 없다.
- React Native [FlatList의 selectedId 예제](https://reactnative.dev/docs/flatlist)에서는 목록 항목과 선택 상태 변경이 함께 반영되도록 extraData를 넘긴다. [Modal의 onRequestClose](https://reactnative.dev/docs/modal#onrequestclose)가 열려 있을 때 Android BackHandler 이벤트가 발생하지 않는다는 설명을 근거로 창이 열린 상태와 닫힌 뒤를 나눠 검증한다.
- Flutter의 [접근성 초점](https://api.flutter.dev/flutter/semantics/SemanticsProperties/onDidGainAccessibilityFocus.html)은 입력 초점과 다른 노드에 있을 수 있다. [PopScope](https://api.flutter.dev/flutter/widgets/PopScope-class.html)로 팝을 막았을 때 Android와 Cupertino 경로의 iOS에서는 시도 콜백 여부마저 다르다. [restartAndRestore](https://api.flutter.dev/flutter/flutter_test/WidgetTester/restartAndRestore.html)는 직렬화한 자료로 위젯 트리를 다시 만든다. 선택, 입력, 접근성, 스크롤과 영속 상태를 각각 관찰한 만큼만 보고한다.

## 7. 작성 중인 내용과 다른 화면에 이미 보이는 내용

0003에서 ‘체크가 붙은 것’과 ‘두 판이 맞은 것’이 달랐다. 다음 편집 과제에서는 세 가지를 분리한다. 편집창에 되돌아온 값, 다른 사람이 보는 읽기 화면, 파일을 다시 열어 확인한 기록이다. 독립 조사와 아래 원문 재확인에 근거했다. Apple 예제와 실기기를 직접 실행한 결과는 없다.

| 원문의 확인 위치 | 조건별 차이 | 옮긴 판단 |
|---|---|---|
| [SwiftData의 추가·편집 예제](https://developer.apple.com/documentation/swiftdata/adding-and-editing-persistent-data-in-your-app.md)에서 Design the data editor, Save와 Discard the data changes | 편집기의 상태에 입력한다. 저장할 때 새 객체를 추가하거나 기존 객체의 값을 바꾼다. 모델 자동 저장이 켜져 있어도 취소 시 원래 항목에 변경이 남지 않는 이유다. | 한 항목을 수정하다 다른 항목을 확정해 본다. 원본과 아직 다시 싣지 않은 초안이 뒤섞이는지 본다. 즉시 실행한 체크까지 일괄 보류하라는 규칙으로 쓰지 않는다. |
| [WWDC21 10046](https://developer.apple.com/videos/play/wwdc2021/10046/) 사전 선택의 완료·취소와 [PHPickerConfiguration의 Discussion](https://developer.apple.com/documentation/photosui/phpickerconfiguration-swift.struct/preselectedassetidentifiers.md) | 취소하면 미리 선택했던 식별자가 반환된다. 이미 선택된 자료의 공급자가 새 결과에 모두 들어 있지는 않다. | 재편집의 기준과 식별자를 함께 추적한다. 결과가 빈 것처럼 보인다는 이유로 원본을 비우지 않는다. 이 API의 동작을 사진 앱 내부 구현으로 추론하지 않는다. |
| [캘린더에서 미리 알림 완료·가리기·삭제](https://support.apple.com/ko-kr/guide/iphone/iph14f1d32a5/ios) | 캘린더에서 표시를 끄면 미리 알림 앱에는 남는다. 원을 누르면 완료를 바꾼다. 삭제하면 최근 삭제된 항목으로 간다. | 다른 화면에서 사라질 때 원본 변경 여부를 따로 본다. 모든 앱에 완료 기능이나 휴지통이 있다고 가정하지 않는다. |
| [사진 편집 중 실행 취소·복귀와 저장 후 원본 복귀](https://support.apple.com/ko-kr/guide/iphone/iph2413db0ab/ios) | 편집 중 단계별 취소와 저장 후 원본 복귀는 도착할 시점이 다르다. | ‘취소’만 보고 목적지를 알 수 있는지 살핀다. 판 맞추기처럼 직전 확정값으로 돌아가는 경우에 원본 복귀를 강제하지 않는다. |

[MDN localStorage의 Description](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage#description)은 파일 URL에서의 저장 동작이 브라우저마다 달라질 수 있음을 밝힌다. 네트워크 없이 단일 파일을 쓰는 과제에서는 주소를 가로채는 모의 HTTPS 환경에 더해 실제 파일을 따로 연다. 저장 문제의 구현 원인과 환경 원인을 가르기 위해 두 엔진에서 각각 보관 가능한 대조군과 저장을 생략한 대조군을 실행한다. 재실행 범위 이상의 데이터 보존은 보장하지 않는다.

## 8. 작성자가 쓴 줄과 독자가 보는 줄

다음 비교를 고르기 전에 일반 이용자의 호평과 불편, 별개 프로젝트의 구현을 대조했다. 모바일 앱에서 잘 쓴 글을 다시 읽을 때도 그 표현과 맥락이 남는지 볼 근거다. 후기는 각자의 경험이다. 현재 버전의 결함이나 전체 사용자의 선호 빈도로 해석하지 않는다.

| 직접 확인한 위치 | 관찰 | 바뀐 시험과 해석의 한계 |
|---|---|---|
| [씀의 Google Play 한국어 후기](https://play.google.com/store/apps/details?hl=ko&id=com.projectm.ezbrother.ssm)에서 조다솜과 은지, 은지에게 보낸 개발자 답변 | 한 이용자는 생각을 자기 언어로 옮기기 좋다고 했다. 다른 이용자는 네 줄을 쓴 뒤 읽을 때 끝이 사라지거나 한 줄이 나뉜다고 했다. 제작사는 저장한 글과 보이는 결과가 다르다고 답했다. | 글자를 다시 열어 확인하고, 그와 별도로 읽기 화면의 마지막 줄과 의도한 빈 줄을 본다. [AOSP StaticLayout의 마지막 줄·아래 여백 처리](https://github.com/aosp-mirror/platform_frameworks_base/blob/1cdfff555f4a21f71ccc978290e2e212e2f8b168/core/java/android/text/StaticLayout.java#L1088-L1168)를 참고해 마지막 개행 유무도 나눈다. 씀이 어떤 구현을 썼는지는 확인하지 않았다. |
| [Moon+ Reader 눈금자 사용자의 본문과 답변](https://www.reddit.com/r/ereader/comments/1hn3ocv/trying_moonreader_no_infinite_scroll/)에서 Ahsiuqal, Black_Sarbath 및 kelticdog | 고정된 눈금자가 집중에 도움이 됐다. 장 안에서는 계속 스크롤할 수 있어도 장 끝에서 마지막 몇 줄을 눈금자까지 올리기 어려웠다. 화면 위쪽으로만 읽던 사람은 앞장으로 다시 돌아가기도 했다. | 마지막 줄을 어느 영역까지 올릴 수 있는지 따로 본다. [Readest의 여백 계산](https://github.com/readest/readest/blob/1af55e24daad045275600be50361682d65656077/apps/readest-app/src/app/reader/components/FoliateViewer.tsx#L520-L550)과 [패딩 적용](https://github.com/readest/readest/blob/1af55e24daad045275600be50361682d65656077/apps/readest-app/src/app/reader/components/FoliateViewer.tsx#L650-L660)처럼 본문과 하단 도구가 각각 사용한 공간을 확인한다. 두 앱의 장 넘김 원인이 같다고 가정하지 않는다. |
| [Obsidian 모바일의 맞춤 도구 모음 후기](https://news.ycombinator.com/item?id=39029595) 두 번째 항목과 [Android의 들여쓰기 질문](https://www.reddit.com/r/ObsidianMD/comments/121izxt/how_do_i_indent_on_android/) | 체크박스와 들여쓰기를 앞으로 옮겨 호평한 이용자가 있다. 다른 이용자는 들여쓰기를 어디에서 찾는지 물었다. 첫 글의 기종은 알 수 없다. | 자주 하는 일을 다시 찾는 경로와 첫 발견 경로를 나눈다. [Markor의 가로 스크롤 복원](https://github.com/gsantner/markor/blob/04e8b92ab51ef950df5dc6efb4e21d2f1d43280c/app/src/main/java/net/gsantner/opoc/frontend/GsHorizontalScrollView.java#L29-L41)은 픽셀 위치를 기억한다. 폭이나 순서가 달라지면 같은 명령을 가리키는지는 별도 문제다. |

## 9. 작업물의 개성과 실제로 읽히는 차이

0001에서는 일러스트가 같은 제목의 장소를 구분해 주기도 하고 화면 아래의 정보를 밀어내기도 했다. 0004에서는 두 시안의 명조 제목과 작은 집 그림이 비슷했다. 특정 미감의 공식을 추가하기 전에, 무엇을 서로 구분하고 무엇을 같은 것으로 읽게 할지 조사했다. 독립 조사 뒤 아래 원문을 다시 확인했다.

### 제작자가 밝힌 과정과 지침

| 원문에서 확인한 선택 | 적용할 행동과 한계 |
|---|---|
| [Apple WWDC25 359의 Content와 Visual Design](https://developer.apple.com/videos/play/wwdc2025/359/?time=808)에서 가상의 음반 앱을 흐릿하게 보면 첫 컬렉션의 색이 추천 항목과 화면 위치 단서를 압도했다. 발표자는 추천의 강조를 바꾸고, 긴 번역과 큰 글자에서도 문구가 자리를 갖게 했다. 단순화한 목록에 제각각인 그림을 보탰다가 공통 도형과 팔레트를 정했다. | 축소해 먼저 눈에 띄는 덩어리를 확인하고 원래 크기로 돌아와 사용자의 판단에 필요한 한 줄을 읽는다. 함께 속하는 그림은 형태나 소재를 공유하게 한다. 색 개수나 음반 앱 외형을 표준으로 삼지 않는다. 시선 추적 실험으로 해석하지 않는다. |
| [Microsoft Fluent 2의 Iconography에서 Size와 Product icons](https://fluent2.microsoft.design/iconography)는 작은 크기의 제품 아이콘에서 세부를 덜고, 작게 그린 정보 표시와 직접 누를 표적을 구분한다. [Shapes의 Stroke thickness](https://fluent2.microsoft.design/shapes/)에서는 원의 크기에 따라 둘레의 굵기도 바꾼다. | 앱의 상징을 손톱만 한 크기에서도 확인한다. 작은 원화의 외곽을 읽을 수 있는지, 누를 수 있는 전체 범위는 어디인지 따로 본다. 수치는 Microsoft 구성 요소에 한정한다. 실제 사용자 수행 결과는 제시되지 않았다. |
| [토스 박수현, 다양한 케이스를 패턴화 해요 및 글자 확대](https://toss.tech/article/toss-design-system)에서 예상과 달리 메뉴의 5자 이상 항목이 절반 이상이었다. 하나가 길어지면 짧은 항목과 오른쪽 체크가 멀어져 체크를 왼쪽에 놓는 가설을 세웠다. 크게 볼 때에는 단어 단위 개행도 바꿨다. | 최장 문구와 최단 문구를 같은 화면에 둔다. 선택 표식이 어떤 행과 연결되는지, 확대했을 때 낱말이나 기호의 일부를 놓치는지 본다. 왼쪽 고정이나 5자 제한을 강제하지 않는다. |
| [토스의 실시간 시세 예시](https://toss.im/tossfeed/article/beginning-of-tps)와 [산돌의 숫자 너비·형태 제작기](https://www.sandoll.co.kr/story/?bmode=view&idx=14147286)는 바뀌는 수치에는 고정폭이 도움이 되지만 1과 0 주변 공간이 다르게 느껴진다고 설명한다. | 같은 위치의 수가 자주 바뀌면 같은 자릿수에서 폭, 부호와 단위의 움직임을 살핀다. 단독 표제 숫자와 비교할 열을 같은 서체 설정으로 고정할 근거는 약하다. |
| [리디 발췌 이미지 제작기의 문제 정의와 작업 노트](https://ridicorp.com/story/more-fancy-image-share/)에서 대화문 줄바꿈이 사라지고 분량이 제한됐다. 개행 보존 선택과 세로 판형을 추가했다. 기기 높이를 그대로 쓰면 기기마다 담기는 분량이 달라 제외했다. | 사용자가 넣은 줄과 화면 폭에 따른 줄바꿈을 나눠 본다. [한집 한말](../examples/housewords/README.md)에서 빈 줄·따옴표·꺾쇠가 든 풀이를 발행하고 재로드해 실제로 읽었다. React Native 0.81 [텍스트 속성](https://github.com/facebook/react-native/blob/v0.81.0/packages/react-native/Libraries/Text/TextProps.js#L70-L75)의 한글 옵션이 [iOS 변환 코드](https://github.com/facebook/react-native/blob/v0.81.0/packages/react-native/React/Base/RCTConvert.mm#L351-L366)에서 단어 우선 전략에 연결된다. 이 구현을 토스나 리디가 사용했는지는 알 수 없다. |

### 실제 사용자의 상반된 반응

- Google Maps 색 개편에서 [NebulaSaur_의 본문](https://www.reddit.com/r/GoogleMaps/comments/1801g5p/it_is_just_me_who_likes_the_new_color_scheme/)은 회색 고속도로를 보기 좋다고 했고, [SapereAudeAdAbsurdum의 댓글](https://www.reddit.com/r/GoogleMaps/comments/1801g5p/comment/ka4u0hm/)은 즐겨찾기 표시가 도드라졌다고 했다. [Character-Carpet7988](https://www.reddit.com/r/GoogleMaps/comments/1801g5p/comment/ka4zttx/)은 도로 종류가 비슷해졌다고 했다. [Apple 지도 HIG의 강조 스타일](https://developer.apple.com/design/human-interface-guidelines/maps.md)은 풍부한 내용을 올릴 때 저채도 지도를, 지도 앱을 오갈 때에는 기본색과의 시각적 연속성을 설명한다. **표식 찾기와 배경의 종류 구분을 둘 다 해 본다.** 후기에 화면 배율과 기기 조건이 빠져 있고 두 제품의 구현을 직접 비교하지 않았다.
- Finch의 [Squidwina](https://www.reddit.com/r/finch/comments/1ldae1g/comment/my90a8b/)는 캐릭터가 움직이면 더 매력적이라고 했고, [AllyMarie93](https://www.reddit.com/r/finch/comments/1ldae1g/comment/my6siw0/)은 일괄 수령을 원했지만 모든 동작을 끄자 캐릭터까지 멈춰 아쉬웠다고 썼다. 나중에 [snatchyopurse](https://www.reddit.com/r/finch/comments/1wihnkk/am_i_the_only_one_who_doesnt_like_the_faster/)는 빨라진 움직임 자체가 불편하다고 했다. **표현을 살리는 반응과 사용자가 반복해서 기다리거나 눌러야 하는 절차를 분리한다.** 다른 시기의 개인 경험이다. 이 앱에서 움직임을 직접 측정하지 않았다.

### 조작을 바꿀 때 남는 근거

[iPhone 주식 앱의 차트 탐색](https://support.apple.com/ko-kr/guide/iphone/iph1ac0b1bc/27/ios/27)은 한 손가락으로 특정 시점 값, 두 손가락으로 기간 차이를 본다. 같은 그림에서도 사용자가 읽어야 하는 값이 달라진다. 두 손가락 입력을 쓸 수 없는 화면에서는 시작과 끝을 별도로 선택하는 대안을 검토한다. iPhone 실기는 미검증이다.

브라우저에서 [setSelectionRange의 방향 인자](https://developer.mozilla.org/en-US/docs/Web/API/HTMLTextAreaElement/setSelectionRange)는 두 끝점을 같게 복원해도 다음 키가 달라진 [0004의 진단](../runs/0004/result.md)과 연결됐다. Qt에서는 [판 맞추기에서 마우스로 확정한 뒤의 방향키](../examples/harbor/README.md)가 별개 문제였다. 두 경로에서 보존할 것은 사용자가 이어서 할 다음 조작이다. 모든 화면에 자동 초점이나 같은 복귀 위치를 강제하지 않는다.

## 10. 그림을 짚는 일과 다음 장면을 여는 일

[0005의 두 구현](../runs/0005/result.md)에서는 작은 그림을 여러 번 고를 수 있었고 완성은 따로 눌렀다. 이 구조가 공동 읽기 자체를 개선했는지는 알 수 없다. 비교 도중 별도 조사자가 수집한 아래 근거는 사후 예제와 다음 질문에만 쓴다.

- [Hoel 외의 영상 612appMU1](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2020.570652/full)에서 교사와 여섯 아이는 읽기 전에 책장 표지에서 특정 대상을 찾았다. 아이가 가리켰고 넘길 차례도 논의했다. 두 번째 분석은 읽기 전 시간이 가장 길었던 두 앱 사례를 골랐다. 선택 목록에서도 함께 살펴볼 대상이 사라지지 않는지 확인할 이유가 있다. 보통 얼마나 오래 기다려야 할지까지 정하지 못한다.
- [Strouse와 Ganea의 부모와 유아 연구](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2017.00677/full) 표 2와 논의에서는 아무 데나 눌러 넘길 수 있던 전자책에서 아이가 먼저 내용에 관해 말하고 페이지를 넘기는 일이 더 잦았다. 그 책의 소리와 자동 낭독 등도 달랐다. 탭 위치만 따로 시험한 연구가 아니다. 화면 전체를 눌러 넘길 수 있는 일이 항상 해롭다고 볼 수 없다.
- [Vooks 미국 앱스토어 후기](https://apps.apple.com/us/app/vooks-read-aloud-kids-books/id1435813450?platform=iphone&see-all=reviews)의 ‘Impossible to load’ 작성자는 종이책과 영상을 맞춰 보는 점을 좋아했지만 내려받은 책의 표지가 안 보일 때는 짐작해야 했다고 썼다. ‘High quality screen time!’ 작성자는 즐겨찾기를 여러 번 함께 본다고 하면서 Apple TV에서 그 목록 밖으로 자동 재생되는 점은 아쉬워했다. 두 자기보고로 전체 이용자의 선호나 현재 동작을 추정하지 않는다.
- iPhone [사진 보기의 팁](https://support.apple.com/ko-kr/guide/iphone/iph3d267610/26/ios/26)에서 사진을 탭하면 같은 대상을 둔 채 제어기가 사라지거나 돌아온다. [도서의 책 읽기 2단계와 북마크](https://support.apple.com/ko-kr/guide/iphone/iphc1af7c57/26/ios/26)에서는 한 쪽 넘기기, 앞서 읽던 위치로 돌아가기, 닫을 때 저장되는 위치와 관심 있는 쪽 표시가 서로 다르다. 안내서의 설명까지 확인했다. 공동 읽기 성과나 iPhone 실기 검증과는 구별한다.

후속 실험에서는 같은 그림을 두 번 짚고 옆 물건을 가리킨 뒤에도 함께 읽던 장면으로 돌아올 수 있는지 본다. 반대로 이미 고를 대상을 아는 경우에는 얼마나 더 눌러야 하는지 따진다. 그림을 크게 보여 주는 화면, 수정 중인 값, 함께 본 마지막 값이 같은 순간도 있다. [확인을 확정으로 잘못 센 대조](../tests/test_moon.py)를 넣은 이유다. 기계 입력으로 터치가 단순한 가리킴이었는지 판정할 수 없다.

## 11. 같은 측정의 전체와 일부를 동시에 읽을 때

[Apple의 차트 제작 과정](https://developer.apple.com/videos/play/wwdc2022/110342/)은 푸드 트럭 매출 예에서 전체·부분·개별 거래를 구분한다. 요약에서 상세 차트로 갈 때 이미 본 값과 모양을 유지한다. 두 사본의 비교 대상이 바뀌는 예에서는 설명만 바꿨을 때와 표시의 색·형태도 바꿨을 때를 차례로 보여 준다. [차트 지침의 Anatomy와 Marks](https://developer.apple.com/design/human-interface-guidelines/charts)는 축과 표시 위치로 수치를 읽는 방식의 근거다.

[Microsoft의 Power BI 작성 방법](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-accessibility-creating-reports) ‘Tab order’에서는 화면을 이해하는 순서에 맞춰 이동 순서를 조정한다. ‘Markers’에서는 선의 색과 표식의 모양으로 계열을 구분한다. 실제 Power BI 화면이나 이용자를 관찰한 증거와는 구별한다. [iPhone 주식의 두 가지 범위](https://support.apple.com/ko-kr/guide/iphone/iph1ac0b1bc/27/ios/27)처럼 같은 도표에서도 현재 값과 범위가 따로 쓰일 수 있다.

기존 앱에서 작은 기능을 추가할 때 이전 높낮이와 현재 짚은 한 점을 계속 읽을 수 있는지 본다. 두 값을 대조한 새 구간과 기존 기준선을 넘는 모든 점, 저장할 범위가 섞이는지 먼저 읽고, 한 점과 여러 점 사이에서 입력을 바꿔 본다. 필요한 구별에 맞춰 짧은 표나 이름이 붙은 범위도 대안으로 살핀다.

[정렬된 측정의 독립 대조](cases/series.py)와 [교정 자료](../tests/test_series.py)는 길이 8의 이진 배열 256개에서 경계와 바로 붙은 구간을 검사한다. 이전에 초과한 값이 더 커졌어도 새로 넘은 값과 구별한다. 예상 좌표 수가 같지만 이웃이 바뀌는 경우, 기존 한 점이 두 번 들어가는 경우를 거른다. 초가 같아도 장면이 다르면 다른 값이다. 표시가 실제로 그 초와 붙어 보이는지와 표시를 누른 뒤의 입력 대상은 별도로 판독한다.

## 12. 시각을 읽을 수 있어도 간격이 다르게 보일 때

[Google Calendar의 2020년 발표](https://workspaceupdates.googleblog.com/2020/07/better-visualize-shorter-meetings-in-calendar.html?m=1)는 25분 미만인 일정의 일별 보기와 인쇄 높이를 줄인 과정을 설명한다. 글자를 읽기 쉽게 하려고 한국어 등 네 언어 계정에는 기본으로 적용하지 않았다. [iPhone용 설정 설명](https://support.google.com/calendar/answer/6084644?co=GENIE.Platform%3DiOS&hl=ko)의 표에는 30분 미만 항목을 30분과 같은 크기로 표시하는 선택지가 있다. 발표의 수치와 설정의 이름은 적용 범위가 다르다. 현재 기종별 기본값은 확인하지 않았다.

[Google Calendar 사용자 질문](https://support.google.com/calendar/thread/292060805/how-to-use-10-min-events-in-google-calendar?hl=en) 본문에서 작성자는 13시 50분부터 14시까지인 일정이 14시 5분까지 이어져 보인다며 10분 일정을 만드는 것 자체가 제한되는지 물었다. 실제 저장된 시각과 설정은 미확인이다. 반대로 [iPhone의 일자별·전체 목록](https://support.apple.com/ko-kr/guide/iphone/iphfd1054569/ios)을 쓰면 높이로 시간을 표현하지 않아도 된다. [월과 선택한 날의 목록을 함께 보던 사용자](https://www.reddit.com/r/iOS27/comments/1whb5zy/ios_27_calendar_why_did_apple_remove_these_two/)는 다른 화면으로 옮겨 다니지 않아 좋아했다고 썼다. 같은 글의 후속 답변에서 목록을 다시 찾았다고 했다. 하루의 빈 시간 자체를 살펴야 할 때에도 이 목록이 맞는지는 별개다.

### 실제 라이브러리 대조

독립적으로 공개된 FullCalendar 6.1.15의 [기본 최소 높이](https://github.com/fullcalendar/fullcalendar/blob/v6.1.15/packages/core/src/options.ts#L310)는 15다. [시간 열](https://github.com/fullcalendar/fullcalendar/blob/v6.1.15/packages/timegrid/src/TimeCol.tsx#L151-L155)에서 넘긴 값을 [배치 단계](https://github.com/fullcalendar/fullcalendar/blob/v6.1.15/packages/timegrid/src/event-placement.ts#L19-L38)가 사용한다. 실제 종료 위치와 시작에 최소 높이를 더한 위치 중 큰 값을 골라 반올림한다. 이 코드가 Apple 또는 Google 앱에 쓰였다는 근거는 없다.

[실험 화면](cases/calendar.mjs)에서 도면 확인은 13시 50분에, 실측은 14시에 시작한다. **앞 일정의 끝만** 13시 59분, 14시, 14시 1분으로 바꿨다. 두 일정 배치 상자 사이의 세로 간격을 CSS px로 기록했다. 양수는 빈틈, 음수는 겹침이다. 실제로 누르는 안쪽 요소는 아래에 1px을 남긴다.

| 표시 조건 | 1분 비움 | 맞닿음 | 1분 겹침 | 같은 엔진에서 서로 다른 캡처 수 |
|---|---:|---:|---:|---:|
| 분당 1px, 최소 15px, 종료 시각 포함 | −5 | −5 | −5 | 3 |
| 위와 같고 종료 시각만 생략 | −5 | −5 | −5 | 1 |
| 종료 생략, 가로로 겹치지 않게 나눔 | −5 | −5 | −5 | 1 |
| 최소 높이 0, 종료 시각 포함 | +1 | 0 | −1 | 3 |
| 분당 2px, 최소 15px, 종료 시각 포함 | +2 | 0 | −2 | 3 |
| 위와 같고 첫 시작을 13시 55분으로 바꿈 | −5 | −5 | −5 | 3 |

`app/`에서 `bash research/env.sh setup` 뒤 `bash research/env.sh node --test tests/calendar.test.mjs`로 재현한다. [검사](../tests/calendar.test.mjs)는 Chromium과 WebKit에서 각 18개 장면을 열고 약속을 각각 한 번씩 눌렀다. 72번 모두 선택한 일정과 콜백의 종료 시각은 실제 입력과 맞았다. 종료를 감춘 두 조건에서는 입력이 달라도 **PNG 전체가 같았다**. 최소 높이를 없애니 앞 일정의 조작부는 높이 8~10px였고 제목이 잘렸다. 두 배로 늘리면 처음 자료는 구별됐지만 시작을 5분 늦추자 다시 겹쳤다.

숫자가 정확하고 탭이 성공해도 두 시간의 관계가 보장되지는 않는다. 간격이 결정을 바꾼다면 맞닿기 직전·직후를 바꿔 보고, 같은 시각축에서 달라진 경계와 글로 읽은 시간을 대조한다. 맞닿은 표식에 큰 터치 영역을 억지로 겹치지 않도록 별도 조작부도 시험한다. 다음 목적지 순서만 필요한 경우에는 목록부터 본다. 실제 사람의 인식과 스마트폰 손가락 정확도는 이 검사에서 알 수 없다.

## 13. 무엇을 같이 보고 무엇으로 다시 알아보는가

두 독립 조사에서 제시한 원문과 관련 이용자 반응을 대조했다. 제작자가 바꾼 부분과 이용자가 이해한 부분을 구별했다. 게시글마다 접한 기기·버전·언어가 달라 같은 구현을 썼다고 단정하기 어렵다.

### 묶어 움직일 것과 남겨 둘 것

- [Apple WWDC22, Design for Arabic 중 Weather와 배터리 사용량](https://developer.apple.com/videos/play/wwdc2022/10034/)에서 아랍어판은 최저 기온을 오른쪽에 두고 최고 기온, 색의 진행 방향, 표시점을 그에 맞춘다. 배경은 유지한다. 발표자는 다른 그래프에서는 지역에 맞는 방향부터 확인하라고 했다. [StillChillBuster](https://www.reddit.com/r/ios/comments/1av4yyc/comment/kr8kgm0/)는 양 끝의 뜻을 잘 몰라도 열흘 추세를 한눈에 본다고 호평했다. [e111077](https://www.reddit.com/r/ios/comments/1av4yyc/comment/kr8vuia/)은 오늘의 점 때문에 시간축과 일출·일몰로 읽었다고 했다. 아랍어판 사용 관찰은 아니다. 추세를 알아본 것과 한 점의 뜻을 안 것을 구분해 묻는다.
- [Pocket Casts Android 재생목록 변경](https://github.com/Automattic/pocket-casts-android/pull/4711) 당시 [PlaylistArtwork 47–66행](https://github.com/Automattic/pocket-casts-android/blob/18e7e5c316296463d066f3bbd2e4314d4c98cfc3/modules/services/compose/src/main/java/au/com/shiftyjelly/pocketcasts/compose/components/PlaylistArtwork.kt#L47-L66)은 받은 ID의 수에 따라 기본 그림, 1~3개면 첫 표지, 4개부터 네 표지를 그린다. [같은 대화의 jamesklueless와 theconk](https://www.reddit.com/r/pocketcasts/comments/1p7o7a9/image_cover_art_for_playlists_looks_messy_and/)는 각각 새 에피소드 미리보기의 장점과 재생 처리 시 그림이 바뀌는 점을 짚었다. 코드의 분기만으로 ID의 선정 순서나 실제 변경 원인을 알 수 없다. 새 내용이 보이는 표지와 목록을 다시 알아볼 단서가 함께 필요한지, 표지가 바뀌는 경계에서 확인한다.
- [Transit 6 제작진의 도착 시간 설계](https://blog.transitapp.com/six-o/)는 홈을 떠난 뒤 예상 도착 시각을 18pt에서 60pt로 키우고 혼잡·결행 정보를 편별로 묶었다. [토론토 이용자 대화](https://www.reddit.com/r/askTO/comments/1n1mmak/anyone_else_think_the_new_transit_app_ui_isnt_so/)에서 mi1ky_tea는 시력이 좋지 않아 커진 글자를 반겼다. hellomyneko는 예측 시각보다 차량 위치를 믿어 지도가 더 필요했고 뒤에 패널을 접을 수 있다고 덧붙였다. 이 수치를 표준으로 쓰지 않는다. 크기를 키울 때 함께 볼 다른 단서가 가려지는지, 볼 수 있어도 다시 펼쳐야 하는지 살핀다.

### 그림의 테두리와 독자가 생각하는 범위

- [iPhone 사용 설명서의 ‘프레임 영역 밖 보기’](https://support.apple.com/ko-kr/guide/iphone/iphb362b394e/ios)에서 지원 기종은 다른 렌즈로 촬영 가능한 영역까지 보여 준다. [iPhone 15 Plus 이용자](https://www.reddit.com/r/iphone/comments/1hf20z7/)는 일부가 잘린다고 했고 [답변자](https://www.reddit.com/r/iphone/comments/1hf20z7/comment/m28bdkx/)는 바깥 부분을 다른 렌즈의 범위로 설명했다. 반대로 [Twitter Engineering의 2021년 변경, What actions are we taking?](https://blog.x.com/en/engineering/sharing-learnings-about-our-image-cropping-algorithm)은 당시 iOS·Android에서 표준 비율 사진 전체를 피드에 보여 주고 작성 중 피드의 모습도 확인하게 했다. 구도를 바꿀 때 도움이 되는 주변 정보와 받는 사람이 보게 될 영역을 구분한다. 현재 모든 비율의 표시나 파일의 저장 범위는 미확인이다.
- [Duolingo 일러스트레이터의 Clear to understand](https://blog.duolingo.com/shape-language-duolingos-art-style/)는 작은 화면에서 물체를 읽기 위한 세부 묘사와 여백을 조절한다. [themiracy](https://www.reddit.com/r/duolingo/comments/1kudiaf/comment/mu0u4w1/)는 캐릭터가 문맥에 들어가는지 혼란스러웠고 [helel_8](https://www.reddit.com/r/duolingo/comments/1kudiaf/comment/mu19te4/)은 문장을 소개하는 인물과 그림 문제 속 인물을 구분했다. 그림이 무엇인지 맞혀도 역할은 다르게 해석할 수 있다. 그림이 동작을 전달한다면 손과 물건이 만나는 부분을 실제 표시 크기에서 본다. 장식의 세부가 항상 필요하지는 않다.

[소리섬의 구도 대조](lineup.md)에서는 같은 정답을 냈어도 읽은 선과 추정한 선이 달랐다. [틈](../examples/teum/README.md)은 단 1분의 변화로 제목이 길어져 다음 조작이 달라졌다. 새 화면을 만들 때 무엇을 함께 볼지 먼저 정하고, **결정이 달라지는 순간과 같은 대상을 다시 찾는 순간**을 확인한다. 이 연결은 이번 연구의 가설이다.

## 14. 점수를 읽는 사람과 마지막 공을 기록하는 사람

- [Apple Sports의 실시간 경기 안내](https://support.apple.com/guide/apple-sports-app/apdc0cb7ad64/web)는 여러 경기의 점수·시계, 탭해 들어가는 세부 통계, iPhone 잠금 화면에서 바로 확인하는 정보를 구분한다. [WWDC26 Live Activities essentials](https://developer.apple.com/videos/play/wwdc2026/223/)의 MLB 도입과 첫 잠금 화면 설계에서는 시시각각 필요한 정보를 우선 고르고 데이터 모델 계획으로 옮긴다. 경기 정보를 간간이 읽는 사람에게는 참고가 된다. 점수를 직접 입력하는 심판은 자신이 마지막에 바꾼 내용과 정정 방법도 찾아야 한다. **화면 한 장에서 바로 읽힌 것**과 **앱을 만져 정정한 결과**를 따로 보관한다.
- [Swipe Scoreboard의 App Store 후기](https://apps.apple.com/us/app/swipe-scoreboard/id570334395?platform=ipad&see-all=reviews)에서 ScottC--는 기기를 자신과 선수들에게 번갈아 돌려 보여 줄 때의 좌우 전환을, delittlenuggett은 자리 교대 뒤 색의 대응과 잘못된 기록의 정정을 호평했다. [Scoreboard Volleyball의 Google Play 후기](https://play.google.com/store/apps/details?id=com.o_taiji.digitimer11)에서 2018년 10월 20일 이용자는 좌우를 바꿀 때 과거 점수까지 옮겨져 보였다고 지적했다. 실제 기록의 손상 여부는 확인하지 못했다. 서로 다른 제품의 개인 경험이다. 누가 기기를 들고 있는지, 선수의 자리와 화면의 방향 중 무엇이 달라졌는지 나눠 시험한다. 이름·색·과거 점수·다음 서브의 소속이 각각 경기 약속에 맞는지 검산한다.
- [Microsoft Fluent 2의 Motion](https://fluent2.microsoft.design/motion)에서 Duration and easing과 접근성 부분은 변화를 알아차릴 시간과 초점 밖의 주의 분산을 다룬다. 화면을 다시 볼 때 이미 끝나 버린 전환은 내용 이해를 보장하지 못한다. 중간에 새로 누르는 경우와 이미 누른 손을 떼는 경우, 전환을 보지 못하고 다시 보는 경우를 나눈다. 정해진 길이나 애니메이션 유무 자체를 채점하지 않는다.
- [PongHub 원본의 실행 대조](ponghub/README.md)에서 기존 정정 동작은 승리 뒤에도 키보드로 작동했지만 그 버튼 중심의 터치는 다른 동작으로 이어지거나 막혔다. 반복 입력에서는 앞서 터치하던 곳을 확인하고, 정정은 마지막 공을 기록한 같은 입력 방식으로 직접 시도한다. 웹에서 발견한 반례는 다른 환경에서 다시 시험할 질문으로만 사용한다.

## 15. 지금 읽는 결과와 새로 해야 할 일

### 이전 결과는 남기고 사건은 한 번만 알릴 때

[WWDC23의 타이머 예시](https://developer.apple.com/videos/play/wwdc2023/10194/)는 실행 중에 이름과 남은 시간, 일시 정지와 취소를 함께 보여 준다. 1분 18초부터 시작하는 잠금 화면 부분에서 버튼이 차지하는 자리를 고려해 동작을 고른다. 반대로 [ActivityKit 예제](https://developer.apple.com/videos/play/wwdc2023/10184/)의 10분 03초에서는 모험이 끝나도 나중에 결말을 볼 사람이 있어 최종 내용을 잠금 화면에 남겨 둔다. 발표자가 제시한 선택이다. 모든 앱의 종료 안내를 즉시 없애는 규칙으로 만들 수 없다.

iPhone에서 [미리 알림 목록](https://support.apple.com/ko-kr/guide/iphone/iph3fb74d597/26/ios/26)은 완료된 항목을 가리며 다시 표시할 수 있다. [캘린더의 미리 알림](https://support.apple.com/ko-kr/guide/iphone/iph14f1d32a5/26/ios/26)은 완료된 항목이 어둡게 남는다. 반복 항목의 미래 회차도 흐리지만 현재 회차를 완료해야 다음 회차를 처리할 수 있다. **보이는 상태, 다시 열 수 있는 대상, 새로 시작할 회차**는 구별해야 한다. 같은 제목이나 옅은 색만 보고 처리 여부를 판정하지 않는다. 앱 동작은 해당 사용 설명서에서 확인했다. 이런 표현을 고른 내부 논의는 알 수 없다.

[WinUI InfoBar의 제보](https://github.com/microsoft/microsoft-ui-xaml/issues/10733)에는 메뉴 이동으로 열린 안내가 로그에 있어도 들리지 않은 재현이 있다. [공식 지침](https://learn.microsoft.com/en-us/windows/apps/develop/ui/controls/infobar#updating-the-infobar)은 열린 뒤 메시지만 바꾸면 새 알림 이벤트가 생기지 않는다고 설명한다. [구현 수정](https://github.com/microsoft/microsoft-ui-xaml/blob/bfb1ed6c4835fd76abc1bf667641f0ff4a18347d/controls/dev/InfoBar/InfoBarAutomationPeer.cpp#L34-L68)은 클릭에 따른 초점 변경 뒤로 알림을 한 차례 미루고, [순서 시험](https://github.com/microsoft/microsoft-ui-xaml/blob/bfb1ed6c4835fd76abc1bf667641f0ff4a18347d/controls/dev/InfoBar/InteractionTests/InfoBarTests.cs#L179-L251)은 알림과 초점의 상대적 순서를 확인했다. [수정자 기록](https://github.com/microsoft/microsoft-ui-xaml/pull/13634)의 네 조건은 수정 전 모두 실패하고 수정 뒤 각각 다섯 번 통과했다. Windows 11 내레이터도 별도로 확인했다. 정보 안내를 한 핸들러에서 오류로 교체할 때는 수정 전후 모두 오류를 먼저 읽었다. 이 기록은 작성자의 환경에 해당한다.

[이곳의 Linux 실험](flutter/desktop.md#이름이-바뀐-것과-공지가-도착한-것)에서도 상태명, 공지 수신, 발화는 각각 확인해야 했다. [금요 탁구](../examples/rallyday/README.md)에서는 점수와 서브는 되돌리되 과거의 교대 지시를 다시 내리지 않는다. 같은 점수에 두 경로로 도달하고 크기만 바꾼 경우도 포함한다. 원래 안내가 한 번은 나오는지 확인한다. 안내를 전부 지워서 중복 문제만 피하는 경우를 검출하기 위해서다.

### 실수의 정정과 다음 사용의 준비

- [Todoist를 쓰는 Android 이용자](https://www.reddit.com/r/todoist/comments/1bwiol2/comment/ky7hq53/)는 잠시 남는 실행 취소를 반겼다. [같은 대화의 다른 이용자](https://www.reddit.com/r/todoist/comments/1bwiol2/comment/ky7ju2s/)는 다음 작업을 가리는 팝업을 치우기 어려웠다고 했다. [iPad에서의 별도 경험](https://www.reddit.com/r/todoist/comments/131sxlb/comment/p6thmx7/)에서는 같은 곳을 다시 누르는 사이 다음 항목까지 완료되어 첫 항목을 기록에서 찾아야 했다. [도움말의 반복 날짜 항목](https://www.todoist.com/ko/help/todoist/features/introduction-to-tasks-080OAXric)은 취소할 수 있는 시간이 짧다고 명시한다. 그 iPad의 항목이 반복 작업인지는 불명이다. 완료 직후 같은 자리를 연달아 누를 때와 나중에 정정할 때를 따로 시험한다.
- [Tasks.org 15.15를 실행한 대조](checklist/README.md)에서 현재 체크와 완료 문구가 같아도 돌아갈 두 목록은 달랐다. 목록을 비우는 목적이라면 실수 직전으로 되돌리는 것이 도움이 되지 않는다. 복원해야 하는 상태는 화면이나 값 하나로 대신하지 않고 대상별로 확인한다.
- 예고 자체가 응답을 바꿀 수도 있다. [Anki의 답변 버튼 설정](https://docs.ankiweb.net/manual/preferences)에는 다음 복습 간격을 보여 주는 선택지가 있다. [한 사용자의 경험](https://www.reddit.com/r/Anki/comments/18gkvpm/comment/kd1ectn/)에서 긴 간격을 보고 더 낮은 기억 평가를 고르기도 했고, 예고를 숨기면 내일 다시 볼 카드를 가늠하기 어려웠다. **어떤 결과가 날지를 알고 선택하는 일**과 **자기 상태를 먼저 답하는 일**에서 예고의 효용이 다르다. 답을 유도할 때는 선택 뒤에 결과를 알려 주는 안도 대조한다. 개인 경험을 오답률이나 학습 성과로 환산하지 않는다.

## 16. 한 곳을 알아보는 그림과 그중 한 건을 고르는 글

[Apple의 독서 모임 시안 탐색](https://developer.apple.com/videos/play/wwdc2026/227/?time=615)에서 발표자는 실제 책을 넣고 긴 설명이 표지와 겹치는 상황을 확인했다. 표지와 중복되는 제목도 덜어 냈다. 다음 예에서는 순위표가 토론을 밀어내자 내 위치부터 보고 더 펼치도록 바꿨다. 시안을 내용에 맞춰 다듬는 과정이다. 다른 제품에서 그림으로 글을 대체해도 된다는 근거로 쓸 수는 없다.

- **제품 동작.** [Apple의 Mail 소개 중 발신자별 요약](https://www.apple.com/newsroom/2024/06/ios-18-makes-iphone-more-personal-capable-and-intelligent-than-ever/)은 한 업체의 메시지를 모아 볼 수 있다고 설명한다. [iPhone 설명서의 연락처 사진 설정](https://support.apple.com/ko-kr/guide/iphone/iph461684497/26/ios/26)은 받은 편지함에서 그림 표시를 켜고 끄는 방법을 설명한다. 담당 팀이 어떤 시안을 서로 비교했는지는 알 수 없다.
- **실제 화면.** [Ankur Thakur의 첫 번째 방법 아래 전후 화면](https://www.idownloadblog.com/2025/08/18/how-to-hide-contact-photos-from-mail-inbox/)을 원래 크기로 대조했다. 첫 두 행의 보라색 상점 그림은 같다. 넷째 행에서는 그림을 보일 때 제목 끝이 202까지, 가릴 때는 2025/2026까지 보인다. 읽지 않음을 뜻하는 파란 점은 둘 다 남는다. 한 화면에서 확인한 글자 차이다. 몇 통을 더 보거나 얼마나 빨리 찾는지 알 수 없다.
- **반응.** [iOS 18.2 이용자의 원글](https://www.reddit.com/r/ios/comments/1hf8zo7/)은 읽지 않은 표시를 찾기 불편해졌다고 했다. [같은 글에 답한 다른 이용자](https://www.reddit.com/r/ios/comments/1hf8zo7/comment/m2acqzy/)는 중요한 메일을 골라내기 쉬워졌다고 했다. 두 사람이 같은 종류의 메일을 받았는지 알 수 없다.

[인화용 파일명](names/README.md)에서는 가운데 생략과 두 줄 끝 생략이 각각 27쌍 중 9쌍의 행을 똑같이 만들었지만 사라진 단어가 달랐다. 그래서 [인화 봉투](../examples/printroom/README.md)는 어떤 사진인지 알아볼 그림을 남기고 한 쌍을 가르는 글자를 먼저 보여 준다. [중계표](airtime.md)에서는 장소 그림을 유지한 채 1분 차이가 판단을 바꾸는 행에 글을 보탰다. 만약 인화 규격이나 중계 장소를 고르는 일이라면 먼저 남겨야 할 글이 달라진다.

그림과 글이 겹쳐 보일 때는 **다른 행에도 같은 그림을 넣고** 한 건을 찾는다. 반대로 그림 자체가 달라야 하는 경우에는 작은 크기에서 한눈에 구분되는지 살핀다. [캠핑 그림과 글자](paint.md)의 겹침처럼 문제를 발견했을 때는 그림을 없애기 전 위치나 줄바꿈을 바꿔 본다. iPhone 메일 동작을 기기에서 재현한 결과는 아니다.

## 17. 무엇을 되돌렸으며 어디에 남았는가

[iPhone 사진의 편집 내용 실행 취소와 원본 복귀](https://support.apple.com/ko-kr/guide/iphone/iph2413db0ab/27/ios/27)는 편집 중 원본과 비교해 보기, 한 단계 실행 취소와 복귀, 저장 후 원본으로 복귀를 구별한다. 겉으로 원본이 보인다는 사실만으로 편집 결과가 사라졌는지 알 수 없다.

[메시지를 삭제하면](https://support.apple.com/ko-kr/guide/iphone/iph2c9c4bfcb/27/ios/27) 받는 쪽의 기록은 그대로다. [iMessage 전송 취소](https://support.apple.com/ko-kr/guide/iphone/iphe67195653/27/ios/27)는 호환 기기와 시간 조건이 있고 이전 운영체제에서는 원문이 남을 수 있다. [Ask Different의 한 질문](https://apple.stackexchange.com/questions/457535/does-deleting-messages-in-a-group-chat-delete-them-for-everyone-else)에서는 잘못 보낸 뒤 전송 취소를 찾지 못해 삭제했고, 상대가 여전히 볼 수 있을지 물었다. 이 제보로는 전송 방식이나 경과 시간을 알 수 없다. 실험에서 실제 메시지를 보내지 않았다.

[Microsoft의 Inclusive activity cards](https://inclusive.microsoft.design/articles/inclusive-activity-cards)의 Mismatch to Solution은 구체적인 불편을 한 가지 질문으로 바꾸고 여러 해법을 탐색한다. 같은 자료의 상황적 제약 검토에서는 수행 순서를 적고 조건을 바꿔 본다. 여기서는 다음 두 질문과 실제 비교로 응용했다.

- **같은 점수에 처음 도착했을 때와 한 점을 무르고 돌아왔을 때 심판이 다시 지시할 일은 같은가?** [자리 교대 대조](action-reading.md)에서 선수·점수의 복원, 한 차례 필요한 교대 안내, 다음 취소의 예고를 각각 봤다. 처음부터 안내를 지우면 정상 교대를 놓친다.
- **화면 아래에서 취소한 일이 다시 열어도 남는지 그 자리에서 알 수 있는가?** [여울라디오의 취소 저장 실패](../examples/yeoul/README.md)에서 원래 오류 안내는 화면 위로 밀렸다. 같은 자리에서 실패와 이전 기록을 함께 보고 필요하면 재시도하도록 했다. 임시 변경은 사용자가 선택한 경우에 분리한다.

복귀 대상이 값인지, 위치인지, 이미 실행된 일인지 정한다. 그 상태에 이르는 다른 경로를 만들어 끝난 사건의 안내만 반복되는지 확인한다. 다시 필요한 행동까지 숨기면 안 된다. 수신 측, 다른 창이나 재실행까지 결과가 이어지는 제품이면 각 위치에서 따로 대조한다.

## 18. 구조를 정한 뒤에도 표현을 고를 수 있는가

[Emil Kowalski의 prototype](https://github.com/emilkowalski/skills/blob/3ee2f065beba5b627beba0217d79d17b9c2a8423/skills/prototype/SKILL.md)은 무엇을 달리할지 정하고 제품 주변부와 실제 동작이 남아 있는 시안을 만든다. [dnesdan의 prototype-ui-with-imagegen](https://github.com/dnesdan/Skills/blob/e4766663872e1fc68b5a015af258f555df1ae1ad/prototype-ui-with-imagegen/SKILL.md)은 실제 앱의 상태와 창을 기록하고 선택안을 구현한 뒤 같은 조건으로 다시 살핀다. 두 문서 모두 공개 제작 제안이다. 별도 설치, 제작물 복제나 우월성의 인과 추정은 하지 않았다.

[0007](../runs/0007/result.md)과 [0008](../runs/0008/result.md)에서는 두 조건 모두 조작법이나 구도를 비교했다. 자주 보는 한 화면에서 표현만 다르게 놓았을 때 무엇이 더 매력적인지 판단한 흔적은 적었다. 그래서 대안을 만드는 목적을 나눴다.

- 움직이는 대상이나 작업 순서가 갈리는 경우에는 각 방법으로 다음 동작까지 해 본다.
- 표현을 정할 때는 동작과 내용을 고정하고 실제 크기에서 한 곳을 바꿔 본다. [중계표](airtime.md)에서 여백의 분배만 바꾸자 대기할 시간을 찾는 일과 화면이 고르게 보이는 일의 평가가 달라졌다. [캠핑 그림](paint.md)은 위쪽 그림만 잘라 보면 하단 버튼의 손실을 놓칠 수 있었다.
- 작은 고침에서 시안 수를 강제하거나 한 앱의 그림체를 다른 제품의 목표로 삼지 않는다. 표현을 고른 뒤에는 다른 값과 폭에서 다시 열어 본다.

## 19. 작은 그림을 보고 고르는 것과 큰 그림에서 확인하는 것

**사용자에게 같은 모양의 단추가 무엇을 바꾸는지 묻는다.** 결과를 고르는 일, 도구를 고르는 일, 도구를 쓰는 동안 다른 기능까지 켜 두는 일의 답이 다르다. 이 절과 다음 절은 0009의 계획을 고정한 뒤 확인한 후속 연구다.

| 실제로 본 자료 | 바뀌는 것과 남는 것 | 옮길 때의 한계 |
|---|---|---|
| [iPhone 사진 편집 안내](https://support.apple.com/en-sg/guide/iphone/iphb08064d57/27/ios/27)의 조정과 필터, [노출 화면](https://ipcdn-web.apple.com/assets/v2/web/20f13846-57fb-4287-a987-a160fa30c50e)과 [필터 화면](https://ipcdn-web.apple.com/assets/v2/web/37e82c20-b788-4eff-9778-fef9f2da9258) | 조정 화면은 노출 19와 둘레선·눈금, 필터 화면은 같은 사진의 여러 색과 선택한 견본의 테두리를 보여 준다. 큰 사진 아랫부분에 각기 설정명과 필터명이 있다. 그 아래의 작업 종류 선택은 둘 다 남는다. | 사진이 서로 달라 효과의 크기를 두 캡처로 비교할 수 없다. 작은 견본에서 색은 비교해도 가는 획의 유무나 이름은 큰 그림에서 다시 봐야 할 수 있다. |
| [WWDC24의 PencilKit 도장 시연](https://developer.apple.com/videos/play/wwdc2024/10214/), 도구 선택기와 사용자 정의 도구 부분 | 속성을 바꾸면 선택기에 표시되는 도장도 바뀐다. 선택기를 접으면 사라지는 보조 동작은 다른 곳에도 두라고 설명한다. | iPad와 Pencil 예다. 손가락으로 그릴 때 펜을 띄워 미리 보는 동작을 기대하기 어렵다. 도장 아이콘은 다음에 찍을 도장을 예고한다. 앞서 찍은 그림의 변경 여부는 따로 확인해야 한다. |
| [Microsoft의 UWP 잉크 도구 모음](https://learn.microsoft.com/en-us/windows/uwp/ui-input/inking-controls)에서 도구와 함께 쓰는 기능, [WinUI 예제](https://learn.microsoft.com/en-gb/windows/apps/develop/ui/controls/inking-controls)에서 손가락 쓰기 설정 | UWP 예의 펜과 지우개는 하나씩 고르고 자는 펜과 함께 쓴다. 활성 도구를 다시 누르면 속성을 고른다. WinUI의 별도 설정은 손가락으로 그릴 수 있는지만 바꾼다. | 도구별 동작의 사례다. 이미 고른 버튼을 다시 누르면 항상 해제되거나 속성이 열릴 것이라는 일반화는 성립하지 않는다. |

사진을 누르면 원본과 **비교**할 수 있다. 편집 중엔 위쪽에서 여러 단계를 취소하거나 다시 실행하고 저장한 후에는 더보기에서 원본으로 돌린다. [iPhone 사진 변경 취소 안내](https://support.apple.com/en-sg/guide/iphone/iph2413db0ab/27/ios/27). 반면 [카메라의 사진 스타일](https://support.apple.com/en-au/guide/iphone/iph629d2cd37/27/ios/27)은 지원 기종에서 다음 촬영에도 적용된다. 해당 도구에서 ‘지금 다른 모습만 보는가, 이 한 장에 남는가, 다음 장에도 이어지는가’를 각각 확인한다. 사진을 돌려 보여 주기 직전에 눌러 본 경우까지 포함한다.

## 20. 견본이 다음 모습을 예고하지 못할 때

[Snapseed 3의 휴대폰 사용 기록](https://lifehacker.ru/obzor-snapseed-3/)과 [즐겨찾기 화면](https://cdn.lifehacker.ru/wp-content/uploads/2025/07/IMG_7467_1751633865-472x1024.png)에서 사진 아래에 이름 붙인 다섯 도구가 있다. 2025년 7월 [사진 포럼의 열 번째 글](https://openphotographyforums.com/forums/threads/snapseed-is-not-dead.26600/post-216804) 작성자는 자주 쓰는 네 항목을 고정해 찾는 수고가 줄었다고 했다. 같은 토론의 [다섯 번째 글](https://openphotographyforums.com/forums/threads/snapseed-is-not-dead.26600/post-216799)에서는 새 분류에서 아이콘 위치를 다시 익혀야 했고 작은 사진들이 무엇을 하는지 물었다. 즐겨찾기가 편리하다는 반응을 낯선 기능의 첫 사용으로 확대하지 않는다.

[Waterlogue의 2014년 시연](https://fushime.com/blog/photo-app/1778/)에서 아래의 건물 견본과 실제로 작업하는 병 사진이 다르다. ‘Bold’를 누른 화면에는 병의 작은 결과가 겹쳐 있다. 기사에 그린 화살표와 강조 테두리는 앱의 선택 표식으로 세지 않았다. [미국 App Store 후기](https://apps.apple.com/us/app/waterlogue-photo-to-painting/id764925064?platform=iphone&see-all=reviews) 중 2024-02-04 ‘I am a great artist!’는 새 효과의 작은 결과로 비교하는 일을 반겼다. 개발사의 [2.0 변경 기록](https://documentation.tinrocket.com/waterlogue/version-current/)은 이 미리보기를 제거했다고 밝힌다. 과거에 호평이 있었다는 사실만으로 복원할 기능을 정하지 않는다.

같은 후기 목록의 2014-09-05 ‘Nice Improvements’는 크기 이름을 저장 해상도로 오해했다. [당시 조정 화면](https://www.kitamura.jp/smahoto/photolife/app/images/124/img_f_l.jpg)에 Small과 Medium이 숫자 눈금과 함께 있다. 개발사 [Detail Control의 Export flexibility](https://documentation.tinrocket.com/waterlogue/how-to-waterlogue/size/)는 가상의 종이 크기로 바뀌는 묘사 정도와 출력 크기를 분리해 설명한다. **고르기 쉬운 견본이어도 무엇을 바꾼 것인지는 틀리게 읽을 수 있다.**

[White Border의 2019-12-10 ‘Add a back button’](https://apps.apple.com/us/app/white-border/id1232787087?platform=iphone&see-all=reviews)은 비슷한 사진에 여백을 넣어 비교하려다가 목록 위치를 잃은 경험이다. 처음 결과를 기억하며 다시 폴더와 위치를 찾아야 했고, 작성자가 이후 수정됐다고 덧붙였다. 되돌아가기 아이콘의 유무와 원래 비교하던 두 후보를 다시 찾을 수 있는지를 따로 본다.

### 다음에 분리해 시험할 것

같은 원본과 화면 크기에서 선택지의 **고정 표본**과 **지금 그림에 적용한 표본**을 바꿔 본다. 처음 보는 사람이 이름을 말하기 전 예상한 결과, 가는 선을 확인하려고 바꿨다가 돌아간 수고, 다음 작업에 무엇이 이어질 거라 생각했는지를 각각 남긴다. 같은 사진을 쓴 표본이 정작 작은 차이를 지워 버리거나 다른 설정까지 이미 적용된 것처럼 보이는 경우도 대조한다. 의뢰의 필수조건이나 진행 중인 후보 스킬은 그대로 유지한다.

## 21. 오리는 동안 보이는 선과 펼쳤을 때 알아보는 손길

2026-12-28 확인. 처음 오리는 사람에게는 어디를 자르고 있는지 아는 일과 펼치기 전까지 결과가 궁금한 일이 함께 성립한다. 중간에 펼치는 횟수로 재미를 추정하지 않는다.

### 남기고 싶었던 것

| 직접 확인한 원문 위치 | 관찰한 경험 | 다음 대조에 반영한 것 |
|---|---|---|
| 고운 저녁의 [마음 가는 대로](https://brunch.co.kr/@moyora/83), 2025-08-19 글 끝 제작 후기 | 아이와 시작한 눈꽃 오리기에 저자 자신이 빠져들었다. 마음에 들어 모은 것들을 책으로 엮었고 가는 선 때문에 붙이기 어려웠던 과정도 회고했다. | 펼친 종이와 글을 한 화면에 두고 그 장면을 갖고 싶은지 본다. 만드는 데 공이 많이 들수록 좋다고 일반화하지 않는다. |
| Kerlin Richter의 [Snowflakes-](https://kerlin.substack.com/p/snowflakes), 2024-12-09 종이 눈꽃 만들기와 창가 이야기 | 잘린 모습을 짐작하게 돼도 펼쳤을 때 여전히 즐거웠고 완성작들을 창에 붙였다. | 다음 한 번을 예상할 수 있는지와 펼쳐 보는 즐거움을 분리한다. 펼친 모습을 계속 보여 주거나 숨기는 한 방식을 미리 정답으로 삼지 않는다. |
| [iSnowflake Lite 미국 후기](https://apps.apple.com/us/app/isnowflake-lite/id342125438?platform=iphone&see-all=reviews), 2010-12-24 SPANCAKIN©와 12-29 Too hard | 한 사람은 접고 펼친 화면을 모두 캡처해 실제로 만들어 봤다. 다른 사람은 가는 붉은 선을 놓기가 어렵고 원하는 자국이 안 난다고 했다. 후자는 충돌도 겪었다. | 같은 그림의 접힌 흔적과 펼친 결과가 이어지는지 본다. 예전 앱 두 사용자의 경험이다. 적절한 획 두께나 현재 iPhone의 성능을 알려 주지는 않는다. |
| [剪纸生花 중국 후기](https://apps.apple.com/cn/app/%E5%89%AA%E7%BA%B8%E7%94%9F%E8%8A%B1/id6742748813?platform=iphone&see-all=reviews), 2025-03-16 很有质感的剪纸模拟应用, 09-02 很棒的软件！希望可以增加普通画笔 | 앞의 사용자는 도중에 펼치고 취소할 수 있어서 마음껏 시도했다고 적었다. 뒤의 사용자는 iPad에서 손이 떨리면 잔톱니가 생긴다며 멈춰도 자취를 유지하는 방식과 회전을 원했다. | 한 번 오리고 펼친 뒤 다시 접는다. 두 번째 자국만 되돌리고 첫 결과와 맞는지 본다. 한 획 중의 정지, 취소, 손을 뗀 뒤 새로 그리기를 구별한다. |
| [折り紙ちょきちょき 일본 후기](https://apps.apple.com/jp/app/%E6%8A%98%E3%82%8A%E7%B4%99%E3%81%A1%E3%82%87%E3%81%8D%E3%81%A1%E3%82%87%E3%81%8D/id1019114415), 2018-12-14 楽しい | 현실에선 어려운 끊어진 모양을 만들 수 있다는 자유를 높이 평가했다. | 떨어진 조각의 처리에는 취향과 목적이 개입한다. 별도 요구가 없다면 붙어 있는 종이를 대상으로 주된 검증을 하고, 떨어진 조각의 처리와 복구는 따로 기록한다. |

위 기록은 개별 경험이다. 낭독회 손님을 표본으로 뽑은 조사가 아니다. 교육자 Rina Vinetz의 [2012년 수업](https://www.k6art.com/2012/12/22/cut-paper-snowflakes-designed-on-an-ipad/)에서는 원형 필터를 반, 셋, 반으로 접는 장면과 My Flake에서 가상의 가위질을 시험하는 장면이 이어진다. ‘Folding the Paper’의 사진 설명과 ‘Designing the Snowflake on the iPad’에서 중간 펼치기, 한 번씩 되돌리기, 고른 모양을 종이로 옮기는 과정을 확인했다. 화면을 가로지르는 모든 선을 잘라야 한다는 규칙이나 교육적 효과의 대조 실험은 아니다.

### 손가락이 닿은 뒤 확정할 일

- [iPhone 마크업의 그리기·눈금자·지우개](https://support.apple.com/guide/iphone/draw-and-handwrite-with-markup-iph893c6f8bf/27/ios/27)에서는 같은 손가락도 종이에 대면 그리고, 눈금자에 대면 옮기고, 지우개 종류에 따라 문지른 곳이나 선택한 획 묶음을 지운다. [메모의 올가미](https://support.apple.com/en-gb/108919) 설명은 그려 둘렀을 때와 길게 눌렀을 때 표식이 어떻게 다른지 짚는다. 누르기 전에 어디가 종이인지, 그리는 중에 어떤 부분이 바뀌는지, 한 번 취소하면 무엇까지 복구되는지 각각 확인한다. 오리기에 별도 도구 모음을 추가해야 한다는 근거는 없다.
- [WWDC18 Designing Fluid Interfaces](https://developer.apple.com/videos/play/wwdc2018/803/)의 연락처 목록 시연에서 처음에는 미리 보려다가 스크롤로 바꾼다. 동작을 다 알 때까지 피드백을 늦추지 말고 의도가 드러나면 나머지 반응을 중단하는 설명이다. 과거의 3D Touch 사례다. 지금은 손을 대고 멈춘 채 보이는 선, 손을 뗀 뒤 실제 잘린 부분, 취소됐을 때 남는 자국을 나눠 본다.
- [Windows Ink의 진행 중 획과 확정 뒤 렌더링](https://learn.microsoft.com/en-us/windows/apps/design/input/pen-and-stylus-interactions)은 ‘Custom ink rendering’에서 그린 선을 모양으로 바꾸거나 다른 물체와 섞을 때 다루는 시점을 구분한다. [Microsoft Edge 팀의 PDF 필기 개선 설명](https://techcommunity.microsoft.com/discussions/edgeinsiderannouncements/inking-experience-improvements-in-edge/2098598)에서는 흔들리는 필기와 터치로 스크롤하려다 그려지는 문제를 나눠 고쳤다. 펜 사용 중에는 손가락으로 이동할 수 있게 했다. 손가락 하나가 그리기 도구인 이번 앱에서는 페이지가 움직여 선이 끊기는 일이 없는지 [연속 입력](touch.md)으로 본다. 두 플랫폼에서 구현이 같다는 뜻은 아니다.
- [OneNote의 필기 정렬 소개](https://techcommunity.microsoft.com/blog/microsoft365insiderblog/enhance-your-inking-with-handwriting-straightening-in-onenote-on-windows/4225103)는 필체를 살린다는 제품 목표와 함께 먼저 줄이나 올가미로 고르고 정렬을 누르는 절차, 수식 등 지원하지 않는 범위를 명시한다. 오리기의 곡선은 그 사람이 만든 내용이다. 작은 떨림을 다듬더라도 양 끝이 같은 V와 둥근 U를 구별할 수 있어야 한다. 자국 수만 맞는지에 더해 손이 지나간 중간을 직접 바꿔 본다.

### 펼침과 버리기를 명령으로 본 경우

[Michael Sokolov의 Cutfold](https://github.com/msokolov/cutfold/blob/89c48b94598f3464e23453e27192bae1fdf66e84/js/panel.js#L34-L90)에서는 마우스로 점을 찍어 자르고 나서 버릴 조각을 다시 고른다. [실행 기록](cutfold/README.md)에서 두 가지 착각이 드러났다.

1. 손을 움직이고 모드를 바꿔도 실제로 잘린 것은 없을 수 있다. 눈앞의 조각을 버리라는 안내가 같아도 절단선 끝의 1px 차이로 조각 하나 또는 종이 전체를 잃었다. 같은 앱에 연속 터치가 도착해도 선은 그려지지 않았다. 개별 탭은 작동했다.
2. 방금 한 일이 펼쳐 보기라면 취소는 펼치기를 되돌렸다. 여기서는 펼쳐 보는 게 작업 명령이 될 수 있다. 반면 낭독회 의뢰는 같은 종이를 꺼내 보고 계속 손보려는 용도다. 중간에 펼쳐 보고 다시 접었을 때 무엇이 남는지와 그 뒤 손질 한 번을 되돌릴 수 있는지를 직접 시험한다. 무효한 선을 그은 뒤에도 복구가 되는지는 따로 기록한다.

[합성 원판 대조](folds.md)는 경계에 닿지 않은 절단과 다른 접힌 선을 중심으로 놓인 절단을 구별한다. 이 관찰은 다음 비교의 질문과 진단에 쓴다. 고정한 제작 스킬이나 의뢰에는 넣지 않는다.

## 22. 잠시 비교할 때와 돌아갈 때

2026-12-28 원문과 구현을 대조했다. [그림책 실험](android/return.md)의 진행자는 새 말을 그대로 두고 지난 대사를 읽어 주려 했다. 다른 날에는 이번 수정을 모두 버리고 싶을 수도 있다. 첫 질문을 “돌아가나요?”로 줄이면 서로 반대되는 두 일을 구별할 수 없다.

### 다시 볼 때 보존할 것

- [iPhone 사진의 실행 취소와 복귀](https://support.apple.com/ko-kr/guide/iphone/iph2413db0ab/27/ios/27)에서 편집 중 여러 단계의 취소·복귀, 사진을 탭해 원본과 비교하는 팁, 저장 뒤 원본으로 복귀하는 설명은 각각 다르다. [필터 적용 3~5단계](https://support.apple.com/ko-kr/guide/iphone/iphb08064d57/27/ios/27)에서도 필터 목록의 원본 선택은 촬영 때의 필터를 제거하고 사진 자체를 탭하면 비교한다. 폐기에는 취소 뒤 선택이 더 있다. 누른 채로 있어야 하는지는 이 안내에서 정하지 않는다.
- [iOS 26 글쓰기 도구](https://support.apple.com/ko-kr/guide/iphone/iph6f08da1d2/26/ios/26)의 교정과 재작성 각 3단계에 따르면 원문 전환과 원문 사용은 결과가 다르다. 재작성에서도 한 단계 이전으로 움직이는 일과 미편집본으로 돌아가는 일을 나눈다. 따라서 **원문·직전 작업·현재 편집이 다르게 보이는 내용**을 넣는다. 그림책에서는 앞서 함께 읽은 장과 바로 앞서 고른 물건을 따로 남겼다.
- [자른 영상에서 원본을 보니 맨 앞으로 갔다는 글](https://www.reddit.com/r/iOS27/comments/1x7lwpt/ios27_comparing_original_video_jumps_to_beginning/)의 작성자는 1분 근처에서 색을 조절하며 비교하려다 위치를 잃었다고 한다. 한 사람의 보고로, 편집값이 사라졌다는 뜻은 아니다. 그래서 그림책에서도 대사가 같아도 커서와 고른 범위가 달라지면 다른 결과로 보며, 복귀 뒤 한 번 더 써 본다. iPhone은 직접 실행하지 않았다.
- Android Image Toolbox에서 [원본 단추](https://github.com/T8RIN/ImageToolbox/blob/a78603310988108dc205bfa6f707db18a42fe546/core/ui/src/main/kotlin/com/t8rin/imagetoolbox/core/ui/widget/buttons/ShowOriginalButton.kt#L46-L92)의 `onPress`는 표시 가능할 때 값을 켜고 `tryAwaitRelease`의 결과에 관계없이 다음 문장에서 끈다. [편집기](https://github.com/T8RIN/ImageToolbox/blob/a78603310988108dc205bfa6f707db18a42fe546/feature/single-edit/src/main/java/com/t8rin/imagetoolbox/feature/single_edit/presentation/SingleEditContent.kt#L219-L265)는 그 값을 전달하고 [그림 영역](https://github.com/T8RIN/ImageToolbox/blob/a78603310988108dc205bfa6f707db18a42fe546/core/ui/src/main/kotlin/com/t8rin/imagetoolbox/core/ui/widget/image/ImageContainer.kt#L53-L97)은 원본과 미리보기 중 보여 줄 그림을 바꾼다. 길게 비교하는 [분할 화면의 확대 불편](https://github.com/T8RIN/ImageToolbox/issues/3245)도 보고됐다. [경계를 움직이는 구현](https://github.com/T8RIN/ImageToolbox/blob/a78603310988108dc205bfa6f707db18a42fe546/feature/compare/src/main/java/com/t8rin/imagetoolbox/feature/compare/presentation/components/beforeafter/BeforeAfterLayoutImpl.kt#L108-L181)은 확대율에 따라 접촉 범위를 바꾸고 확대 중에는 손잡이 근처인지를 검사한다. 소스에서 읽은 분기다. 책을 가리키는 모든 접촉을 전환으로 쓰지 않기로 했다.

### ‘보기’라는 말과 실제 변경

[Obsidian iOS 1.12.7 사용자의 재현](https://forum.obsidian.md/t/properties-panel-numeric-field-does-not-save-when-switching-to-reading-view-on-ios/112783)에서는 숫자를 고친 직후 읽기로 넘어가면 새 수치가 보여도 파일에는 이전 값이 있었다. 먼저 제목 쪽을 탭하면 기록됐다는 대조가 있다. 반대로 [WordPress 6.6.1의 한 사용자](https://wordpress.org/support/topic/issue-with-preview-feature-in-wordpress-6-6-1-and-block-editor/)는 미리 볼 때 초안이 바뀌어 당황했다. 별도로 확인한 [Gutenberg v18.5.0의 버튼](https://github.com/WordPress/gutenberg/blob/v18.5.0/packages/editor/src/components/post-preview-button/index.js#L136-L177)은 [미리보기 동작](https://github.com/WordPress/gutenberg/blob/v18.5.0/packages/editor/src/store/actions.js#L317-L334)을 부른다. 저장 가능 조건과 잠금 검사를 통과하면 글 상태에 따라 초안 저장 또는 자동 저장을 요청한다. 이 태그가 제보자의 배포판이었다고 단정하지 않는다.

[삼성 노트 편집 방법의 두 번째 항목](https://www.samsungsvc.co.kr/solution/38425)도 자동 저장 중 뒤로 나가서 저장한 경우와, 그전에 실행 취소로 문자를 복구하는 경우를 나눈다. 파일이 없는 그림책에서는 한 장 펼친 직후 다음 편집에서 꺼낼 수 있는 내용이 바뀐다. 그래서 **보여 준 장, 남은 편집, 다음에 꺼낼 수 있는 장**을 각각 확인한다. 보관이 필요한 앱에서는 파일이나 저장소를 다시 읽는다.

### 사용하는 모습을 묻는 질문도 단서가 된다

[ContextQ의 공동 읽기 연구 §3.2.1과 §5](https://arxiv.org/html/2405.03889v1)에서는 가족이 페이지를 가리키며 대화할 수 있게 넘기기를 별도 동작으로 옮겼다. 72번 표시한 질문 중 그대로 읽은 경우와 넘어간 경우가 각각 23번이었다. 넘어간 경우 중 다섯 번은 다른 질문을 했다. 읽기 모임과 같다고 보기는 어렵지만 진행자가 대화를 따라가는 중에 편집까지 한다는 조건을 택했다. 글을 놓치지 않고 잠시 확인할 수 있는지 본 이유다.

[NN/g의 검색어 관찰과 질문 예시](https://www.nngroup.com/articles/priming/)는 익숙하지 않은 검색어도 지시문에서 주면 그대로 쓰고, 특정 단추를 짚는 질문 자체가 조작 가능하다는 힌트가 된다고 지적한다. [과제 작성 2·3절](https://www.nngroup.com/articles/task-scenarios-usability-testing/)은 실제 의사 이름과 예약 시각처럼 필요한 조건은 유지한다. [UXbeam의 트리 테스트 그림 2와 방법](https://www.uxbeam.com/blog/leading-terms-in-tree-testing)에서 47개 버전의 최상위 용어가 겹친 과제는 평균 첫 정답률이 11.0%p 높았다. 다른 과제끼리 비교한 관찰값이라 차이 전체를 용어 탓으로 볼 수 없다. 앱의 예상 효과 크기로 옮기지 않는다.

따라서 단추를 지정한 예상 질문은 의미 해석에만 사용한다. 어디를 눌러야 할지 스스로 찾는 과제는 처음 보는 별도 검토에 맡기고, 실물 이름과 필요한 값은 보존하되 한쪽 표현만 따라 한 부분을 먼저 확인한다. 앞선 검토에서 지시문의 말과 ‘아까 본 장’이 겹쳤으므로 두 순서의 성공만으로 우월하다고 결론 내리지 않았다.

## 23. 다시 누른 자리와 다음에 하려던 일

[캠핑 준비에서 두 날의 체크가 풀린 경우](return-taps.md)와 [접은 뒤의 되돌리기](../runs/0010/review.md#별도로-확인한-경계와-위험)를 별도로 진단했다. 두 경우 모두 화면이 바뀔 때 같은 자리에 다른 일이 온다. **같은 곳을 반복하는 것과 다음에 보이는 동작을 곧바로 쓰는 것**을 함께 시험하게 된 근거다.

### 전화와 카메라에서 한 곳을 다시 누를 때

- [iPhone 사용자 댓글의 네 단계](https://www.reddit.com/r/iphone/comments/1cmd1jk/comment/o6ssz70/)에서는 통화 종료가 안 된 것 같아 같은 곳을 또 눌렀더니 즐겨찾기로 발신했다고 한다. [다른 글의 첫 문단](https://www.reddit.com/r/iphone/comments/11lsugc/)에서는 상대방이 먼저 끊어 종료 자리에 나타난 번호로 발신했다. 두 번째 상황은 이쪽에서 보낸 첫 탭일 수 있다. 실제 접촉 시각과 기기의 배치는 알 수 없다. [Apple의 통합 보기](https://support.apple.com/ko-kr/126076)에서 즐겨찾기는 탭으로 연락하지만 최근 통화의 이름은 정보를 열 수 있다. [iOS 26 사용 설명서](https://support.apple.com/ko-kr/guide/iphone/iph3c993cbc/26/ios/26)의 ‘다시 걸기 또는 최근 통화로 돌아가기’에는 탭으로 바로 발신하는 설정도 있다. 키패드에서는 직전 번호를 불러온 뒤 같은 통화 버튼으로 발신한다. 문서에 적힌 동작과 설정만 확인했다. 이 제보로 설계를 바꿨다고 해석할 근거는 없다.
- [셔터를 빠르게 여러 번 누른 사람의 비교](https://www.reddit.com/r/iPhone16Pro/comments/1fy011r/)는 기기별 체감이다. [더 빠른 촬영 우선 처리](https://support.apple.com/ko-kr/guide/iphone/iphb362b394e/27/ios/27)는 연속 촬영을 의도한 용례다. [WWDC23의 버튼 상태 시연](https://developer.apple.com/videos/play/wwdc2023/10105/)에서 발표자는 처리 대기가 길어질 때 입력을 받지 않고 준비 상태에 맞춰 표시를 바꾼다. [WWDC26 농구 장면](https://developer.apple.com/videos/play/wwdc2026/304/)의 9분 41초 이후 한 장과 다섯 장은 세 기능을 묶어 바꾼 제작자 시연이다. 빠른 탭을 일괄 차단하면 필요한 결과도 사라진다. 새로 누를 수 있어 보인 시점에 실제로 접수했는지 별도로 확인한다.

### 같은 카드와 다른 카드

- [AnkiDroid #2458](https://github.com/ankidroid/Anki-Android/issues/2458)의 제보자는 손떨림 때문에 답을 보려다 그 자리에 생긴 채점까지 했다. [한 영역에 한 동작만 남긴 경우](https://github.com/ankidroid/Anki-Android/issues/2458#issuecomment-125522584), [버튼을 원하는 사람](https://github.com/ankidroid/Anki-Android/issues/2458#issuecomment-125522594), [오른쪽 아래를 빨리 두 번 눌러 넘기던 사람](https://github.com/ankidroid/Anki-Android/issues/2458#issuecomment-291266509)의 요구는 서로 다르다. 한 사람의 떨림을 모든 사람의 입력 시간으로 환산하지 않는다.
- [기존 화면의 채점 처리](https://github.com/ankidroid/Anki-Android/blob/9eaf0f7a30feba5c993cfe0e05e418324e9e58b1/AnkiDroid/src/main/java/com/ichi2/anki/AbstractFlashcardViewer.kt#L380-L430)는 손을 댈 때와 누를 때의 카드, 접촉 유무, 직전 실행 시각을 나눠 본다. [새 학습 화면에서의 재시도](https://github.com/ankidroid/Anki-Android/issues/21873)에는 무시한 탭으로 대기 시간이 계속 늘어나는 재현 절차가 있다. [수정과 단위 시험](https://github.com/ankidroid/Anki-Android/pull/21892/files)에서 더블탭 명령을 쓰지 않을 때의 시각 갱신을 바꿨다. 다른 구현이다. 독립된 두 탭, 접촉 중 교체, 외부 변경 후 첫 접촉, 무시된 다음 재시도를 따로 본다.

### 확인창의 양쪽

[Apple 경고의 단추 위치와 취소](https://developer.apple.com/design/human-interface-guidelines/alerts.md)에서는 가로로 놓을 때 취소가 흔히 앞쪽에 온다. [Microsoft Windows 대화 상자의 버튼 지침](https://learn.microsoft.com/en-us/windows/apps/design/controls/dialogs-and-flyouts/dialogs)은 안전한 쪽을 오른쪽에 둔다. [W3C 예의 초점 설명](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)은 긴 글의 시작과 쉽게 되돌릴 수 없는 선택을 각각 고려한다. 웹 예제에서는 두 버튼의 좌우 순서를 유지하고 이전에 누른 물건에서 양쪽을 떼어 놓았다. 긴 글을 다 못 보면 설명 첫 부분에, 다 보이면 취소에 초점을 둔다. 접촉 위치에서 무엇을 눌렀는지와 창이 닫힌 뒤 다음 물건까지 이어지는지를 검증한다. 실제 전화·촬영이나 네이티브 시스템 경고는 실행하지 않았다.

## 24. 되돌릴 한 곳과 계속 쓰는 종이

[책방 낭독회의 눈꽃](../examples/snowcut/README.md)은 직전에 오린 곳을 한 번 메울 수 있어야 한다. 같은 종이에서 세모난 홈 두 개를 낸 순서만 서로 바꾸면 마지막 복원 대상이 달라진다. **처음 맡은 사람이 손대기 전에 짚고 싶은 것과, 방금 오린 사람이 다음 획을 그을 때 필요한 것이 같을까?** 이 질문은 0010이 끝난 뒤 따로 다뤘다.

### 되돌리기가 반가울 때와 방해될 때

- [Drwer 미국 App Store](https://apps.apple.com/us/app/drwer-simple-design-drawing/id577993037?platform=ipad&see-all=reviews)에서 inkmuser(2014년 1월 25일)는 가벼운 구성을 유지하면서 취소나 지우개를 원했다. W Ferox(1월 27일)는 두 번 눌러 지우는 방식 탓에 빠르게 스케치하다 그림이 사라진다고 썼다. [Paper 영국 App Store](https://apps.apple.com/gb/app/paper-sketch-draw-create/id506003812?platform=iphone&see-all=reviews)에서 Tudor Anthem(2015년 10월 18일)은 사진 위에 그리기와 되감기 단추를 유용한 변화로 꼽았다. [Procreate를 처음 쓴 사람](https://www.reddit.com/r/ProCreate/comments/1j3bqci/hide_the_do_undo_information_bar/)은 한 획씩 취소할 때마다 뜨는 상단 알림이 거슬린다고 했다. 서로 다른 시기의 개인 경험이다. 같은 기능에 대한 선호 분포나 현재 제품의 동작은 알 수 없다.
- [Apple의 실행 취소 지침](https://developer.apple.com/design/human-interface-guidelines/undo-and-redo)은 결과를 예상하게 돕는 일과 바뀐 곳을 나중에 알아보게 하는 일을 구별한다. [iPhone 음성 메모의 다듬기 3~4단계](https://support.apple.com/ko-kr/guide/iphone/iphc9bdaee83/26/ios/26)는 같은 노란 선택 범위가 있어도 다듬기로 안쪽을 남기거나 삭제로 안쪽을 버릴 수 있다. 표시만으로 남을 쪽을 결론 내릴 수 없다. [iPhone용 Pages의 실행 복귀](https://support.apple.com/ko-kr/guide/pages-iphone/tana7e101d4c/ios)는 실행 취소를 길게 누른 다음 선택한다. 웹 예제에서는 길게 눌러야 발견하는 명령을 피하고 같은 위치에서 놓을 때 일어날 일을 먼저 보여 줬다.
- [WWDC18의 계산기 단추](https://developer.apple.com/videos/play/wwdc2018/803/?time=3014)는 닿을 때 강조하고 놓을 때 확정한다. 밖에서 놓거나 안으로 돌아올 수 있고 실수로 벗어나는 경우를 고려해 여유도 둔다. [토스터 시안에서 멈추기](https://developer.apple.com/videos/play/wwdc2018/804/?time=883)는 동작 뒤 비슷한 모양으로 역할을 바꾸는 안을 의심하고 별도 단추를 실제 기기에서 재확인하려 한다. 이 예제는 다음 명령을 분리했다. 두 개의 이력 단추가 붙어 있어 영역을 부풀리지는 않았다. 경계에서 조금 벗어나도 취소되는 비용이 남는다.

### 짧은 이름으로 몇 번째 삭제인지 알 수 있을까

- [Audacity 3.7.3의 삭제](https://github.com/audacity/audacity/blob/Audacity-3.7.3/src/menus/EditMenus.cpp#L348-L369)는 지운 길이와 시작 시각을 담은 설명과 짧은 이름을 함께 기록한다. [메뉴 갱신](https://github.com/audacity/audacity/blob/Audacity-3.7.3/libraries/lib-menus/CommandManager.cpp#L1438-L1460)에서는 현재 칸과 다음 칸의 짧은 이름을 사용한다. 같은 삭제가 이어지면 메뉴의 동사만으로 위치를 구별하기 어렵다. 또 [GIMP 3.0의 표시](https://github.com/GNOME/gimp/blob/GIMP_3_0_0/app/actions/edit-actions.c#L307-L346)와 [실행](https://github.com/GNOME/gimp/blob/GIMP_3_0_0/app/actions/edit-commands.c#L89-L102)은 현재 도구의 취소를 이미지 전체의 취소보다 앞에 둔다. 코드를 읽은 사례다. 사용자가 두 제품을 어려워했다는 근거는 없다.
- Microsoft Research에 공개된 [Chen 등의 이미지 버전 연구 §7.1](https://www.microsoft.com/en-us/research/wp-content/uploads/2011/08/c96-f96_299-a47-paperfinal-v3.pdf#page=7)에서 초기 시안의 세밀한 이력 그래프에 대한 개발자와 협업 작가의 판단이 갈렸다. 연구팀은 내부 그래프를 숨기고 이미지에 연결한 그래프와 편집 창에서 조작하게 했다. [Aquamarine 연구 7쪽](https://www.cs.cmu.edu/~NatProg/papers/p4227-Myers-Aquamarine.pdf#page=7)의 여덟 명 사용성 평가에서 다수는 작은 이력 그림에서 해당 작업의 결과만 보고, 별도의 미리보기에서 그때까지의 전체 그림을 확인하는 것을 선호했다. 선택적으로 여러 과거 작업을 끄는 도구의 결과를 작은 전화 화면의 선형 기록에 그대로 일반화할 수 없다.
- [iPad 사진 편집의 양옆 도구](https://developer.apple.com/videos/play/wwdc2020/10206/?time=531)는 손으로 잡은 채 사진을 가리지 않는 데 목적이 있다. [보관함의 사이드바](https://developer.apple.com/videos/play/wwdc2020/10206/?time=1039)는 잠깐 꺼내 쓰거나 숨겨 사진을 크게 볼 수 있다. 이번에는 종이를 누르고 있을 때 무늬가 움직이지 않는 쪽을 우선했다. 가로 창에서 도구를 숨겨도 종이의 크기는 유지하고 글과 낙관만 다시 놓았다.

[실제 대조](undo.md)에서는 별도의 이력 그림, 실제 오린 홈에 놓는 금색 빗금, 누르는 동안만 보이는 완성된 결과를 구별했다. 두 홈의 순서를 바꾼 뒤 꼭 필요한 표시와 그 표시가 계속 작업하는 사람에게 주는 비용을 함께 봤다. 다른 앱에서도 **같은 결과에 이르는 두 과거를 만들고, 한 번 되돌렸을 때 달라질 곳을 먼저 짚게 한다.**

## 25. 다른 곳의 상황을 보고 나중에 한 건을 찾기

[밀빛](../examples/milbit/README.md)에서 직원은 서림역점의 예약을 보다가 서림숲점으로 가기도 하고, 계속 자리에 남기도 한다. 나중에는 두 점포에서 안내한 12번 중 한 건만 바로잡아야 한다.

### 옮겨야 할지 먼저 보기

- [Thunderbird Android 팀의 2025년 1~2월 보고](https://blog.thunderbird.net/2025/03/thunderbird-for-android-january-february-2025-progress-report/) 중 Account Drawer Improvements는 이름이 비슷하거나 도메인이 같은 계정을 두 글자로 구별하기 어려웠다고 적었다. [옆에 계정 열을 표시한 구현](https://github.com/thunderbird/thunderbird-android/blob/a8079a9871e68dbd156c897a0a360f6a975af2fa/feature/navigation/drawer/dropdown/src/main/kotlin/net/thunderbird/feature/navigation/drawer/siderail/ui/SideRailDrawerContent.kt#L52-L77)에서는 [아바타와 안 읽은 수](https://github.com/thunderbird/thunderbird-android/blob/a8079a9871e68dbd156c897a0a360f6a975af2fa/feature/navigation/drawer/dropdown/src/main/kotlin/net/thunderbird/feature/navigation/drawer/dropdown/ui/account/AccountAvatar.kt#L36-L55)가 폴더 옆에 함께 있다. [드롭다운 구현](https://github.com/thunderbird/thunderbird-android/blob/d3207a515e0715b81a7be21014977c01a29bf7f0/feature/navigation/drawer/dropdown/src/main/kotlin/net/thunderbird/feature/navigation/drawer/dropdown/ui/DrawerContent.kt#L57-L111)에서는 계정 목록을 열면 폴더 대신 [이름·주소와 배지](https://github.com/thunderbird/thunderbird-android/blob/d3207a515e0715b81a7be21014977c01a29bf7f0/feature/navigation/drawer/dropdown/src/main/kotlin/net/thunderbird/feature/navigation/drawer/dropdown/ui/account/AccountListItem.kt#L39-L99)를 볼 수 있다. 두 커밋의 표시 조건을 읽은 결과다.
- [한 사용자의 보고](https://github.com/thunderbird/thunderbird-android/issues/9568#issuecomment-3589252424)는 다른 계정의 새 메일을 보기 위한 수고를 지적한다. [개발자의 답변](https://github.com/thunderbird/thunderbird-android/issues/9568#issuecomment-3633083517)에서는 여러 채널의 전체 반응은 조금 더 나았다고 한다. 표본별 수행 시간과 선호도는 모른다. 그래서 이름이 헷갈리는 두 점포에 서로 다른 간판을 그리면서도 **다른 점포를 열 필요가 없는 상황**을 별도 시험으로 남겼다. 세 곳만 비교할 때의 선택이다. 수십 곳을 한 줄에 늘어놓을 이유는 없다.
- [WWDC20 작은 위젯의 연결 위치](https://developer.apple.com/videos/play/wwdc2020/10103/?time=563)에서 Apple은 일정을 누르면 하루 보기로 이동해 주변 일정도 보이게 했고, News에서는 미리 본 기사로 바로 들어가게 했다. 여기서는 이미 아는 한 건을 정정할 때와 여러 점포를 대조할 때의 도착점을 나눴다. 점포마다 마지막에 보던 탭을 기억하는 동작은 밀빛의 가설이다. 이 발표가 그 동작을 제안한 것은 아니다.

### 실수를 알아차린 시점

- [Pocket Casts에서 제스처를 논의하던 사용자](https://www.reddit.com/r/pocketcasts/comments/15omgnh/comment/jvuniu6/)는 보관 아이콘을 미리 볼 수 있다고 설명했다. [같은 계정의 나중 글](https://www.reddit.com/r/pocketcasts/comments/1buf4hk/comment/kxwner7/)은 가끔 방향을 잘못 밀었을 때 무슨 방송의 몇 화였는지 기억하기 힘들어 보관 이력을 원했다고 한다. 이 두 경험은 양립한다. [지원 문서의 개별 보관과 보관한 회차 찾기](https://support.pocketcasts.com/knowledge-base/archiving-episodes/)는 재생목록의 한 행에서 빼는 일과 회차 자체를 보관하는 일을 구분한다. [동작 배정](https://github.com/Automattic/pocket-casts-android/blob/583d4151ed33b4a5d43a3b0d4e5a7c28a5538f0d/modules/services/views/src/main/java/au/com/shiftyjelly/pocketcasts/views/swipe/SwipeRowActions.kt#L49-L76)과 [처리 대상](https://github.com/Automattic/pocket-casts-android/blob/583d4151ed33b4a5d43a3b0d4e5a7c28a5538f0d/modules/services/views/src/main/java/au/com/shiftyjelly/pocketcasts/views/swipe/SwipeActionViewModel.kt#L85-L123)을 대조했다. 같은 회차라도 목록에서만 뺄 때는 목록 식별자가 더 필요하다. 지금 공개된 코드가 과거 사용자 환경과 같았는지는 알 수 없다.
- [iPhone Mail의 삭제 복구 설명](https://support.apple.com/en-ca/guide/iphone/iphb02be90ba/27/ios/27)에서는 계정별로 찾거나 여러 계정의 휴지통을 모아 볼 수 있다. [미리 알림에서 완료한 항목 표시](https://support.apple.com/en-gb/guide/iphone/iph3fb74d597/27/ios/27)와 [스마트 목록의 완료 항목](https://support.apple.com/en-gb/guide/iphone/iphe882772ed/27/ios/27)도 범위가 다르다. 설정이나 계정 종류에 따라 쓸 수 있는 기능이 달라진다. 이를 시간순으로 모든 입력을 보관하는 기능으로 간주할 수는 없다.
- [미리 알림 위젯 사용자](https://www.reddit.com/r/AppleReminders/comments/1xfg3d9/is_anyone_else_super_frustrated_with_how_easy_it/)는 앱에 대한 애정과 함께 훑다가 뜻하지 않게 완료해도 당시에는 모를 때가 많다고 답했다. 늘 완료 항목을 보이게 뒀을 때의 복잡함도 적었다. 반면 [장보기 목록을 재사용한다는 댓글](https://www.reddit.com/r/ios/comments/tbchmp/i_love_the_reminders_app_but_i_dont_get_why_it/)에서는 같은 목록에서 필요한 것만 다시 꺼내는 일이 편하다. 통합 화면 자체의 대중적 호평이나 오조작 비율은 미확인이다. 밀빛에서는 **위치를 알아야 쓸 수 있는 지점별 복구**와 **위치를 찾을 수 있는 기록**을 구분해 두었다. 수령이 끝난 주문은 두 방법 모두 바꾸지 않는다.

### 긍정적인 반응과 달랐던 사용 경로

[Microsoft의 Outlook iOS 제작 회고](https://blogs.microsoft.com/bayarea/2019/03/05/user-driven-data-informed-an-outlook-mobile-story/)에서 대화 화면에 대한 매체 반응이 좋고 도움 요청이 늘지 않았는데도 답장 수는 감소하고 보조 동작으로 답하는 사람이 많았다. 기획자·디자이너·엔지니어가 문구와 음영을 조정하고 아바타 자리에 답장 방식 선택을 넣었다. 고친 뒤의 효과 크기는 제시하지 않았다. [밀빛의 비교](milbit.md)에서는 외관을 보고 다시 열고 싶은 선택, 실제로 지원 여부를 정할 때의 선택, 어떤 메뉴를 열어 어디로 돌아왔는지에 각각 다른 근거를 요구했다. AI의 선택을 제품 이용 통계로 바꾸어 읽지 않는다.

## 26. 남아야 할 신호와 남아서는 안 될 선택

### 멀리 놓은 시계에 새 소식이 오면

- Apple의 [WWDC23 실시간 현황 1분 18초 이후](https://developer.apple.com/videos/play/wwdc2023/10194/?time=78)에서 잠금 화면 타이머는 이름·남은 시간에 일시 정지와 취소를 곁들인다. 조작부 하나마다 정보를 놓을 공간이 준다고 설명한다. 같은 발표에서 경기 휴식에는 바로 전 경기 진행 내용을 접어 둔다. [6분부터](https://developer.apple.com/videos/play/wwdc2023/10194/?time=360)는 주방이나 침대 옆의 스탠바이와 저조도 색조를, [7분 37초부터](https://developer.apple.com/videos/play/wwdc2023/10194/?time=457)는 다른 일을 하면서 보는 Dynamic Island를 다룬다. 가장 작은 표시에서도 로고만 두면 진행 정보를 잃을 수 있다. 공개 자막에서 설계 의도를 확인했다.
- [FoxRedYellaJack](https://www.reddit.com/r/iphone/comments/176yypm/comment/k4pv9hq/)은 침대 곁에서 화면을 채운 시간을 읽기 쉽고 다시 알림을 누르기 좋다고 했다. [0000GKP](https://www.reddit.com/r/iphone/comments/176yypm/comment/k4pghlh/)는 밤중에 깼을 때 시간을 알고 싶지 않아 껐다. [AML1987](https://www.reddit.com/r/ios/comments/1hncrts/standby_mode_notification_question/)은 문자가 시계를 가리다가 설정을 바꾸자 이번에는 안 읽은 문자가 있다는 사실까지 사라졌다고 했다. 개인 글 세 편이다. 환경 설정의 실제 원인, 선호 분포와 지금의 동작은 확인하지 않았다.
- **제작에 반영.** 다시 보고 싶게 만드는 것을 모든 화면의 목표로 두면, 하던 일을 계속하며 곁눈질할 곳까지 주목을 끌게 된다. 인상을 만드는 부분을 어느 거리에서 언제까지 읽을지 정한다. 알림 본문과 미확인 표시가 물러날 때를 달리할 수 있다. 노출을 끈 사람에게 남길 근거는 없다. [밀빛의 지점별 한 줄과 두 줄](milbit.md)에서 평소와 지원 판단 때의 선택이 갈린 결과도 함께 고려했다. 전화기를 쓴 사람들의 선호와 이 연구의 AI 검토는 구분한다.

### 전환을 알아보기와 바로 다음 일을 하기

[Microsoft Research에 공개한 Baudisch 외 Phosphor 174~175쪽, 그림 14~15](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/uist2006-phosphor.pdf#page=6)에서 대학생 12명은 바뀐 설정 여섯 개를 관찰하고 잔상이 사라진 뒤 직접 되돌렸다. 모두 잔상을 선호했고 복구 시간 중앙값은 7.17초와 9.35초였으나 오류율에는 유의차가 없었다. [두 번째 연구 175~178쪽, 그림 16~17](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/uist2006-phosphor.pdf#page=8)은 파일이 목적지로 갔는지 판단하는 일이었다. 한 아이콘을 보는 조건과 방해물이 있는 조건에서 각각 선호 응답 11명 중 7명이 빠른 애니메이션을 골랐다. 잔상이 산만하다는 지적도 있었다.

**검토에 반영.** 어디서 왔는지 짚는 장면과 그 자리를 바로 쓰는 장면을 둘 다 실행한다. 첫 조작의 예상, 실제 도착, 다음 일을 해낸 결과와 선호를 따로 보관한다. [밤여백의 마지막 오림](undo.md)은 이전 자리를 직접 드러내는 방식과 종이에 다음 선을 긋는 일을 대조한 사례다. 원 연구에서 모바일 터치나 한 단계 취소 예측을 시험했다고 보지 않는다.

### 공개 스킬의 달력을 닫을 때

- Android의 [Compose 날짜 선택 예시](https://developer.android.com/develop/ui/compose/components/datepickers)와 [고정한 소스의 즉시 선택 234~288행](https://github.com/android/snippets/blob/ae38cf5602d6e06614a057f9dbf0cefec989d283/compose/snippets/src/main/java/com/example/compose/snippets/components/DatePickers.kt#L234-L288)에서는 바깥 필드와 달력이 같은 상태를 읽는다. 취소 단추가 없고 닫아도 선택이 남는다. [모달 174~200행](https://github.com/android/snippets/blob/ae38cf5602d6e06614a057f9dbf0cefec989d283/compose/snippets/src/main/java/com/example/compose/snippets/components/DatePickers.kt#L174-L200)과 [사용처 290~325행](https://github.com/android/snippets/blob/ae38cf5602d6e06614a057f9dbf0cefec989d283/compose/snippets/src/main/java/com/example/compose/snippets/components/DatePickers.kt#L290-L325)에서는 확인할 때만 바깥값을 바꾼다. 이 사용처에서 기존 선택을 다시 넘기지는 않는다. [AndroidX의 초기값 390~405행](https://github.com/androidx/androidx/blob/c45f20f366029441a162f9a9c5d053c85795ab3e/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/DatePicker.kt#L390-L405)은 `null`이다. 필수 날짜를 고치는 데 그대로 쓰면 다시 열어 그대로 확인할 때 빈값이 들어갈 수 있다.
- [공개 Android 디자인 스킬 83~92행](https://github.com/wshobson/agents/blob/6bd882757248cbe78282d8625b61fec169bf3045/plugins/ui-design/skills/mobile-android-design/SKILL.md#L83-L92)은 재사용과 시험을 위해 상태를 위로 올리라고 한다. 같은 스킬의 [참고 구현 454~504행](https://github.com/wshobson/agents/blob/6bd882757248cbe78282d8625b61fec169bf3045/plugins/ui-design/skills/mobile-android-design/references/compose-components.md#L454-L504)은 바깥에 둔 상태를 양쪽이 읽고 확인·취소·외부 닫기는 모두 창만 닫는다. [날짜 선택 처리 236~245행](https://github.com/androidx/androidx/blob/c45f20f366029441a162f9a9c5d053c85795ab3e/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/DatePicker.kt#L236-L245)에서는 선택 즉시 그 상태를 바꾼다. 같은 화면에서 취소해도 후보 날짜가 남을 수 있다. 이 두 위험은 구현을 읽고 추론했다. Compose나 실제 기기로 실행한 결과는 아니다.
- **제작에 반영.** [확인법](../draft/design-app-flows/references/interaction-checks.md)에 기존값에서 시작해 다른 값을 고르다 취소하고 다시 열어 그대로 확인하는 경로를 추가했다. 이전값·빈값·후보값을 구별한다. 이어서 바꿔 확인하는 경로가 있어야 모든 입력을 무시하는 구현도 걸린다. 바로 반영하기로 한 화면에서는 닫은 뒤 새 값이 남는 쪽을 확인한다.

## 27. 이번에 다 뜬 단과 다음에 잡을 실

### 종이와 휴대폰

- [Ysolda의 Working in the round와 Knitting Chart Repeats](https://ysolda.com/blogs/journal/learn-to-knit-using-a-knitting-chart)와 [Knitting for Olive의 첫 세 문답](https://knittingforolive.dk/pages/how-to-read-charts)에서는 원통뜨기 도안을 아래에서 위로, 매 단 오른쪽에서 왼쪽으로 읽는다. 왕복뜨기 예시에서는 안쪽을 보며 뜨는 줄의 방향이 바뀐다. Olive 마지막 문답처럼 늘린 코가 있으면 도안 위아래가 어긋나 보이기도 한다. 모든 무늬에 같은 방향과 열의 대응을 쓰지 않는다.
- [종이 도안 사용 경험](https://www.reddit.com/r/knitting/comments/14clfeh)에는 작업 중인 단 위에 종이를 얹고 아래에 남은 무늬와 대조하는 방법이 나온다. [다른 답변](https://www.reddit.com/r/knitting/comments/14clfeh/comment/jom0q2s/)은 한 단 안에서 놓치기 쉬운 반복에 종이와 바늘의 표시 색을 맞췄다. 현재 단에 선을 하나 긋는 것만으로 한 단 안에서의 위치까지 알 수는 없다.
- [한 질문 아래 서로 다른 기록법](https://www.reddit.com/r/knittingadvice/comments/1n28zql/)이 모였다. 질문자는 새 단을 시작할 때 적는다. WillingnessNo8909는 단을 마칠 때 누르고, knitCompanion에서 가로와 세로 표시를 함께 쓸 수 있어 위치를 찾기 좋다고 했다. dixie_girl_w_secrets는 My Row Counter의 전체 단수와 반복 안의 단수가 연동되다가 반복만 처음으로 돌아가는 점을 좋아했지만 매 단 입력을 기억해야 한다고 했다. furlintdust는 숫자가 시작할 단인지 끝낸 단인지 헷갈려 목록에서 완료한 단을 지운다고 했다. 이들의 방법을 한 가지 선호로 합치지 않는다.

**의뢰에 반영.** ‘귤등’은 새로 그린 도안을 쓴다. 코 수를 바꾸지 않고 원통뜨기 방향과 기록할 때를 정했다. 무늬의 가로 반복과 세로 반복, 전체에서의 자리가 갈리는 지점을 실제로 가 본다. 반대편은 두 색이 바뀐다. 도안을 위아래로 잘 읽는지와 다음에 어느 실을 잡을지 모두 확인한다. 단마다 입력하는 방법은 이 공방의 가정이다. 코를 자동 인식하거나 실제 편물의 완성을 감지한다고 보지 않는다.

### 기기에서 셀 수 있는 범위

- [iPhone 시계의 스톱워치 그림과 3~6단계](https://support.apple.com/en-ca/guide/iphone/iph96b1e460/27/ios/27)에는 전체 경과 시간과 구간 목록이 함께 나오고 구간 기록, 종료와 초기화가 나뉜다. [피트니스의 맞춤 운동](https://support.apple.com/guide/iphone/customize-a-workout-iphbcd56be45/27/ios/27)은 휴식과 운동 구간을 더하고 반복과 순서를 설정한다. 설정해 둔 반복과 실제로 한 번 더 경계를 지난 기록은 서로 다른 정보다. 이는 두 설명서를 읽고 옮긴 해석이다. iPhone을 실험하지 않았다.
- [iOS RowCounter 설명](https://github.com/cerichter/RowCounter/blob/549125bc02ac4c489d3193e84b97bf2aa0ceeae6/README.md#L1-L5)은 바로 직전에 눌렀는지 짐작하기 위한 경과 시간 막대를 설명한다. [ProjectModel 49~70행](https://github.com/cerichter/RowCounter/blob/549125bc02ac4c489d3193e84b97bf2aa0ceeae6/Row%20Counter/Row%20Counter/ProjectModel.swift#L49-L70)을 보면 증가, 감소, 초기화 모두 기준 시각을 바꾼다. 가장 최근 입력과 실제로 뜬 단은 다르다.
- [Android BeeCount의 연결 기능](https://github.com/knirirr/BeeCount/blob/5b693161db987da01f3431ab4a76effb47150439/metadata/en-US/full_description.txt#L3-L8)과 [증감 처리 631~720행](https://github.com/knirirr/BeeCount/blob/5b693161db987da01f3431ab4a76effb47150439/beecount/src/main/java/com/knirirr/beecount/CountingActivity.java#L631-L720)을 대조했다. 일정 단수마다 다른 수를 올리는 연결에서 경계를 아래로 건너면 674행은 상대 수를 내리고, 675행은 올렸음을 알리는 함수를 호출한다. 잠깐 표시하는 안내가 켜졌을 때 [영어 문구 74~76행](https://github.com/knirirr/BeeCount/blob/5b693161db987da01f3431ab4a76effb47150439/beecount/src/main/res/values/strings.xml#L74-L76)와 동작의 방향이 다를 수 있다. 두 앱은 고정한 공개 소스의 정적 관찰이다. 이 상황의 실제 화면과 사용자 반응은 확인하지 않았다.
- [Microsoft Research가 공개한 Bragdon 외 CHI 2011 연구](https://www.microsoft.com/en-us/research/publication/experimental-analysis-touch-screen-gesture-designs-mobile-environments/)에서는 주의를 분산시키는 환경에서 동작 유형별 속도와 주의 부담의 차이를 관찰했다. [장비·과제 5쪽](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/11/Mobile-Touch-Gestures-CHI-2011.pdf#page=5)에서 오른손잡이 15명, 오른손에 든 Motorola DROID, 외부 과제와 시선 분석을 확인했다. 이미 동작을 외운 상태를 모사하려고 다음 동작을 그림으로 알려 줬다. [결론 10쪽](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/11/Mobile-Touch-Gestures-CHI-2011.pdf#page=10)을 처음 보는 화면에서의 발견이나 탁자에 놓은 전화기의 조작 우위에 적용할 수 없다.

**검토에 반영.** 기록할 곳을 처음 찾는 일과 이미 아는 곳을 거듭 짚는 일을 따로 본다. 움직인 자리, 실제로 도착한 명령, 새 무늬와 남은 안내를 대조한다. 자동화에서 잰 이동 거리나 입력 수를 시선과 피로로 바꾸지 않는다.

## 28. 지금 보이는 이름을 고치는 동안

### 무엇이 편했다고 했나

- 교회 직원 [Robert N.의 EasyWorship 후기](https://www.capterra.com/p/101489/EasyWorship/reviews/?page=4)는 준비한 내용이 맞는지 먼저 볼 수 있다는 점을 좋게 평가했다. 2023년 7월 31일 장점란 끝, 보상 없음으로 표시된 개인 후기다. 배경과 주제에 대한 주변 반응은 그가 전한 말이다. [제품 안내의 Preview Area와 Live Area](https://support.easyworship.com/support/solutions/articles/24000020385-quick-start-guide)에는 앞뒤로 넘길 수 있는 두 영역이 있다. 미리보기라도 두 번 누르면 관객에게 간다. 어느 영역에서 다음 장을 짚는지와 그 직후 관객에게 일어난 일을 기록할 이유다.
- 기술 지원 담당자 [Cory M.의 OBS 후기](https://www.capterra.com/p/164144/OBS/reviews/?page=15)는 2021년 4월 13일 장점란에서 현재 송출을 보며 다음 장면을 잡는 일을 꼽았다. 자원봉사자의 학습 부담도 적었다. 제품 전반에 관한 단점이며 상품권을 받은 후기다. [OBS의 Studio Mode 안내](https://obsproject.com/kb/obs-studio-overview)는 전환한 뒤 직전 장면이 편집 쪽으로 온다고 설명한다. 직전에 보이던 글자가 그때 그대로 남았다는 증거는 없다.
- [ATEM Mini의 두 조작법](https://www.blackmagicdesign.com/products/atemmini/)은 다른 선택도 보여 준다. 출고 때에는 입력을 고르면 바로 바뀐다. 다른 방식에서는 미리 고르고 전환을 따로 한다. 실수가 적다는 말은 제조사 설명이다. 준비할 때마다 확인창을 열거나 미리보기를 좌우로 놓아야 한다는 결론은 내리지 않는다.

### 화면을 나누어도 고치는 값이 같을 때

[OBS 29.0.2 사용자의 질문과 본인 후속 글](https://obsproject.com/forum/threads/studio-mode-text-source-updates-on-both-preview-and-output.164693/)에 따르면 제목과 날짜가 든 글 요소를 고치는 동안 한 자씩 송출됐다. 사용자는 전환 설정에서 원본들을 복제하는 옵션을 찾아 해결했다고 했다. 이 글을 계기로 [당시 릴리스](https://github.com/obsproject/obs-studio/releases/tag/29.0.2)의 공개 코드를 읽었다.

1. [설정 안내문 284~287행](https://github.com/obsproject/obs-studio/blob/0fb8bb4b1e18ee1c870c48d35ab5b598af3b59e9/UI/data/locale/en-US.ini#L284-L287)은 같은 장면에서 위치와 표시 여부를 고치는 일, 요소의 속성까지 고치는 일을 구별한다. [메뉴 852~858행](https://github.com/obsproject/obs-studio/blob/0fb8bb4b1e18ee1c870c48d35ab5b598af3b59e9/UI/window-basic-main-transitions.cpp#L852-L858)에서 후자는 장면 복제 옵션에 달려 있다.
2. [전환 312~334행](https://github.com/obsproject/obs-studio/blob/0fb8bb4b1e18ee1c870c48d35ab5b598af3b59e9/UI/window-basic-main-transitions.cpp#L312-L334)은 그 설정에 따라 [참조와 복제](https://github.com/obsproject/obs-studio/blob/0fb8bb4b1e18ee1c870c48d35ab5b598af3b59e9/libobs/obs.h#L1675-L1680)를 선택한다. [장면 처리 1741~1753행](https://github.com/obsproject/obs-studio/blob/0fb8bb4b1e18ee1c870c48d35ab5b598af3b59e9/libobs/obs-scene.c#L1741-L1753)에는 자식을 복제하거나 원본을 다시 참조하는 갈래와 그룹 예외가 있다. [원본 처리 563~572행](https://github.com/obsproject/obs-studio/blob/0fb8bb4b1e18ee1c870c48d35ab5b598af3b59e9/libobs/obs-source.c#L563-L572)에서는 복제를 허용하지 않는 종류가 기존 참조를 돌려준다.

버전과 설정에 따른 구현상의 차이를 확인한 것이다. 해당 사용자의 실행을 재현하거나 모든 글 요소의 동작을 확인하지 않았다. **이미 내보낸 사람의 이름과 소속을 고칠 때** 마지막 장이 어떻게 되는지 시험한다. 다른 사람을 고르는 일만으로는 공유한 값이 있는지 알 수 없다.

### 어디까지 함께 움직여야 하나

- [Apple의 WWDC19 AirPlay 2 시연 29분 15초 이후](https://developer.apple.com/videos/play/wwdc2019/501/?time=1755)에서는 iOS 13의 TV에 긴 영상을 계속 두고 iPhone에서 짧은 영상을 따로 보는 상황을 설명한다. 탐색에서 재생으로 넘어갈 때에야 출력할 곳을 준비하고 결과에 따라 처리한다. [iPhone용 Keynote의 발표 중 이동과 나란히 보기](https://support.apple.com/en-il/guide/keynote-iphone/tana4da2681/ios)에서 탐색기는 폰에만 나타나고 슬라이드를 짚으면 그 장으로 이동한다. 전환 중에는 다음 장이 아직 안 보일 수 있다. 기기에서 실제로 실험하지 않았다. [iPhone FaceTime에서 함께 듣는 경우](https://support.apple.com/guide/iphone/shareplay-watch-listen-play-iphb657eb791/26/ios/26)에는 참가자가 다음 곡 목록에 보태는 일 자체를 공유한다. 대기 중인 정보를 언제나 비공개로 둘 이유는 없다.
- [Microsoft Research의 Office Social 2쪽](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/05/Office-Social-CHI-2016.pdf#page=2)에는 발표자가 제어를 허용해도 참석자가 직접 전환하기 전에는 휴대폰에서만 자료를 넘기는 방식이 있다. 제어를 넘겨도 발표자 메모는 공개되지 않는다. [3쪽의 Study와 Findings, 그림 2](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/05/Office-Social-CHI-2016.pdf#page=3)에서 한 연구 집단의 휴대폰 9대에 배포해 4주간 회의 4회를 관찰하고 4명을 면담했다. 다음 발표자가 리허설을 하고, 다른 참석자가 자기가 짚을 장을 미리 찾아 두었다가 발언할 때 바꾸는 일도 있었다. 한 명이 행사를 진행할 때의 성능을 잰 연구는 아니다. [Teams 타운홀의 현재 안내](https://support.microsoft.com/en-us/teams/meetings/manage-what-attendees-see-in-microsoft-teams)도 바로 반영하는 경우와 일단 준비했다가 적용하는 경우를 모두 설명한다. 연구에서 제품으로 이어진 과정은 확인하지 않았다.

**의뢰에 반영.** 작은 건축 포럼의 이름 자막은 준비한 것을 마이크가 넘어갈 때 한 번에 보이는 일과 현장 정정, 영상을 끝낸 뒤 같은 장을 되살리는 일이 함께 있다. 가리기 전에 관객이 본 장과 그 뒤에 고쳐 둔 장을 다르게 만든다. 가림을 풀 때와 실제로 교대할 때를 각각 본다. 관객이 맞이하는 한 장의 인상, 스태프가 찾는 정보와 송출 행동도 나눠 본다. [두 창 관찰](qt-windows.md)로 진행용 그림과 실제 관객 창, 가림, 입력 중 상태를 구분한다.

### 한 장에서 읽은 정보와 행사에 어울리는 인상

- [Waller의 공항 표지 연구 8~10쪽](https://flatisbad.com/resources/Waller-InformDesJ07.pdf#page=8)은 영국과 독일의 약 400명에게 서체 인상을 묻고, 뒤에 공항 용도를 밝히고 선택하게 했다. Frutiger Bold에 효율적이고 따분하다는 인상이 함께 있었는데도 공항 표지로는 가장 많이 골랐다. [12~13쪽](https://flatisbad.com/resources/Waller-InformDesJ07.pdf#page=12)에는 브랜드의 개성이 부족할 수 있다는 전문가 의견도 있다. 과제에 맞는 선택과 오래 갖고 싶은 인상을 구분한다. 그 글꼴이나 공항의 배색을 옮기지 않는다.
- [Seung Kweon Hong의 한글 순간판독 연구 3~4절과 표 4](https://www.jesk.or.kr/archive/detail/119?is_paper=y)에서는 71~88세 15명이 50cm 거리에서 300ms 동안 나타난 한글 세 글자를 읽었다. 기존 서체보다 개선한 일반 서체의 평균 오판율이 낮아도 양쪽에 나온 21개 글자 중 ‘해’의 오판은 9건 줄고 ‘포’는 6건 늘었다. 개별 글자의 관측값이다. 이번에는 명단을 알려 주기 전에 비슷한 두 이름을 가르는 끝 음절과 긴 소속까지 읽은 그대로 기록한다. AI의 스크린 판독에서 객석 거리나 이 실험의 오판율을 추정하지 않는다.

## 29. 같은 문구와 다른 사람의 편집 기록

한 칸에서 마지막으로 고친 사람과 지금 고르려는 사람이 다를 수 있다. **한 단계 되돌릴 일, 확정한 버전을 다시 불러올 일, 지금 바뀔 대상**을 따로 정한다.

- [Lightroom Mobile 이용자 ThurBrum](https://www.reddit.com/r/Lightroom/comments/egy5oq/comment/ijzwl7d/)은 이전 편집본에 이름을 붙이고 원본에서 다시 시작해 세 버전을 모두 볼 수 있는 점을 반겼다. [Excel 사용자 small_trunks](https://www.reddit.com/r/excel/comments/jm3t07/comment/gatkf8u/)는 여러 통합 문서를 넘나든 순서대로 되짚고 싶어 했다. 반면 [tess-etc](https://www.reddit.com/r/excel/comments/jm3t07/comment/ncaz7pr/)는 어떤 문서에서 무엇을 취소했는지 놓쳐 문서 세 개의 버전 기록을 찾아 재작업했다고 한다. 각자 보고한 경험이다. 순서를 가로질러 취소하는 방식도 목적에 맞을 수 있다. 다만 이전 문서의 값을 현재 문서의 값으로 잘못 적는 동작은 어느 기대도 충족하지 못한다.
- [iPhone 사진 설명서의 편집 중 취소와 저장 후 복귀](https://support.apple.com/ko-kr/guide/iphone/iph2413db0ab/ios)에는 원본과 비교하기, 한 단계씩 오가기, 저장 뒤 원본 복귀가 각각 있다. [Apple HIG의 첫 두 권고](https://developer.apple.com/design/human-interface-guidelines/undo-and-redo)는 되돌릴 동작을 미리 설명하고 화면 밖에서 복구된 문단도 보이게 하는 예를 든다. [SharePoint 공동 작성 안내의 Reverting changes](https://support.microsoft.com/en-us/sharepoint/sites-pages/collaborate-on-sharepoint-pages-and-news-with-coauthoring)에서도 현재 사용자·브라우저 세션에서의 취소와 이전 버전 복원을 나눈다. 다른 항목을 본 뒤 한 단계 이력이 살아 있어야 한다는 결론은 여기서 나오지 않는다.
- Microsoft Fluid의 [코드 검토](https://github.com/microsoft/FluidFramework/pull/27125#discussion_r3150428563)에서는 같은 편집기를 여러 개 여는 경우를, [추가 의견](https://github.com/microsoft/FluidFramework/pull/27125#discussion_r3150452444)에서는 한 노드를 여러 편집기로 다루는 경우를 따졌다. [작성자가 고정 표식을 제거했고](https://github.com/microsoft/FluidFramework/pull/27125#discussion_r3164006998) 이후 [예제의 두 보기](https://github.com/microsoft/FluidFramework/blob/fbe5d79e952269f5644a7954f83e455afe6f6af5/examples/data-objects/text-editor/src/app.tsx#L229-L248)는 같은 일반 텍스트를 쓴다. [기본 입력창](https://github.com/microsoft/FluidFramework/blob/fbe5d79e952269f5644a7954f83e455afe6f6af5/packages/framework/react/src/text/plain/plainTextView.tsx#L62-L91)과 [Quill 보기](https://github.com/microsoft/FluidFramework/blob/fbe5d79e952269f5644a7954f83e455afe6f6af5/packages/framework/quill-react/src/plain/quillView.tsx#L76-L82)는 별도 표식이 없으면 대상 노드를 쓴다. 공개 예제와 소스의 관찰까지다. [공식 SharedTree의 이동 사례](https://fluidframework.com/docs/data-structures/tree/undo-redo)는 내 변경을 골라 되돌려도 다른 사람의 후속 이동까지 덮을 수 있음을 보여 준다. 취소 가능 표시만 보고 다른 변경이 유지됐다고 판단하기 어렵다.

**바꾼 실험.** [독립적인 접수대와 포럼의 두 창](forum-history.md)에서 같은 대상 재선택, 대상이 바뀌어도 문구가 같은 때, 전혀 다른 문구, 다른 사람을 거쳐 돌아온 때를 구분했다. 먼저 바뀐 입력과 관객이 받은 장, 재호출한 장을 확인한다. 현재 사람의 수정 두 개 중 한 번만 취소하는 일과 그 사람의 마지막 송출본으로 돌아오는 일은 후속 시제품의 별도 동작이다. 일괄 편집, 협업이나 이력 전체를 시간순으로 탐색하는 경우에는 복귀 범위를 별도로 정한다.

## 30. 같은 행사임을 알리는 곳과 사람이 달라지는 곳

[동네 건축 포럼의 후속 예시](han-kan.md)를 위해 서로 다른 조사자가 공연과 전시의 연작, 방송 진행 도구를 나누어 살폈다. 두 시각 사례는 같은 스튜디오의 작품이다. 아래 도판의 관찰과 제작자의 설명은 관객의 호평이나 객석 판독 시험을 대신할 수 없다.

- [서울도시건축전시관의 전시 안내](https://sca.seoul.go.kr/seoulhour/site/urbanArch/exhibition/exhibitPast/581)와 [일상의실천의 《다음 세대를 위한 집》 두 번째 문단](https://everyday-practice.com/home-for-next-generation/)을 대조했다. 제작자는 여러 원룸의 구조와 시계로 세대에 따른 변화를 표현했다. [포스터 네 장](https://everyday-practice.com/wp-content/uploads/2023/03/next-web.jpg)을 보면 방 모양과 시계 방향이 달라져도 제목과 하단 날짜의 관계는 남는다. 노랑 장에서는 초록 바늘이 ‘세’에 걸친다. 포럼에서는 이야기할 장소를 장마다 다르게 그리되 이름과 소속이 있는 자리는 비웠다.
- [평택아트센터 작업 설명](https://everyday-practice.com/pyeongtaek-arts-center-integrated-identity-system-design/)에서 PAC를 여러 공연에 쓸 틀로 삼은 부분을 읽었다. [조수미 공연](https://everyday-practice.com/wp-content/uploads/2026/03/26%ED%8F%89%ED%83%9D_%EC%97%85%EB%A1%9C%EB%93%9C_instagram_1080_1440px7-768x1024.jpg)과 [국립합창단 공연](https://everyday-practice.com/wp-content/uploads/2026/03/26%ED%8F%89%ED%83%9D_%EC%97%85%EB%A1%9C%EB%93%9C_instagram_1080_1440px10-768x1024.jpg)에서 아래쪽 제목 자리는 비슷하지만 사람과 단체, 작품명이 차지하는 비율은 달랐다. 여기서는 한 명씩 같은 자격으로 소개한다. 이름의 강조를 일관되게 유지하고 서도윤과 서도연처럼 마지막 글자만 다른 경우를 바로 이어서 읽게 했다.
- [OBS 사용자 토론](https://obsproject.com/forum/threads/2-person-obs-switch-program-without-touching-preview-so-one-can-edit-scenes-while-the-program-goes-on.132513/)의 1·2·3·5번 글을 대조했다. 준비하던 중 급하게 다른 장을 내보내면 미리보기에서 하던 일을 다시 찾아야 한다는 상황이 나온다. 두 사람이 함께 조작하는 맥락과 여러 장면을 동시에 확인하는 상황도 섞여 있다. 편집한 문구가 없어졌다는 증거로 쓰지 않았다. 이 예시에는 사회자가 잠시 끼어들면 그전에 준비한 사람을 다시 불러오는 동작으로 옮겼다.
- [vMix 29의 자막 편집](https://www.vmix.com/help29/WebControllerTitleEditor.html)은 갱신과 마지막 갱신본 복귀를 구분하고, [라이브 모드](https://www.vmix.com/help29/Title.html)는 타이핑을 바로 반영할 수 있다. 이 의뢰에서는 보낼 때 이름과 소속이 함께 바뀌어야 한다. 이름만 살리고 소속 수정만 취소하는 일과 둘 다 송출본으로 돌리는 일을 분리했다. 점수처럼 입력할 때마다 최신 숫자가 필요한 앱에서는 이 추가 단계의 비용을 다시 따져야 한다.

## 31. 유리 장식의 빛과 편집할 부위

2026-12-29~30. 여러 독립 조사에서 고른 원문을 대조해 [햇조각](haetjogak.md)에서 쓸 근거를 추렸다. 아래 사용기는 개인의 경험이다. 제품을 직접 실행한 범위는 우리 예시에 한정한다.

### 손에 들고 싶은 모습과 손으로 고칠 단서

- 미국 App Store의 [Cross Stitch Maker 사용자 llbinct06](https://apps.apple.com/us/app/cross-stitch-maker-draw-realistic-embroidery/id530801166?see-all=reviews&platform=iphone#review-1530832555-title)은 2017년 1월 26일 완성한 작품이 실제 십자수처럼 보이는 점과 간단한 사용법을 좋아했다. [Stitchly의 2024년 1월 1일 사용기](https://apps.apple.com/us/app/stitchly-cross-stitch/id1467867656?see-all=reviews#review-10772359089-title)에서는 기호와 실 질감을 볼 수 있다는 설명에 이어 기호와 색을 한꺼번에 확인하며 진행을 추적하는 점을 높게 평가했다. [제작사 안내의 마지막 단계](https://stitchly.com/guides/how-to-draw-cross-stitch-patterns/)에는 도안을 내보내는 일과 진행을 기록하는 일이 모두 있다. 실물 같은 그림이 좋다는 평가가 편집 표시를 없애도 된다는 근거까지 되지는 않는다.
- [V&A의 스테인드글라스 제작 영상 설명](https://www.vam.ac.uk/articles/how-was-it-made-stained-glass)에서 색유리를 다루고 띠로 조각을 연결하는 과정을 확인했다. 장식을 크게 볼 때 빛이 지나갈 면과 끊기지 않을 경계를 따로 그렸다. 조각이 작아지면 반사광이 물방울 색을 덮을 수 있어 광택과 테두리를 따로 시험했다. 예시의 금속색과 동물 형태는 이 프로젝트에서 그렸다. 원자료는 포함하지 않는다.

### 고른 작업과 적용할 대상

- [iPhone 사진 앱의 여러 장에 편집 사항 붙여넣기](https://support.apple.com/en-nz/guide/iphone/iphb08064d57/27/ios/27) 4~7단계에서 복사할 보정을 먼저 추리고 적용할 사진을 고른다. [시계의 기상 알람 변경](https://support.apple.com/en-au/guide/iphone/iphf2a780f81/27/ios/27)은 수면 일정이 있을 때 다음 한 번과 반복 일정 변경을 구분한다. 한 점의 물방울을 고른 뒤 적용할 자리를 더하는 흐름과, 결정 뒤에는 다시 한 점에서 시작하는 흐름을 시험했다. 재사용할 보정이 정해지지 않았을 때는 사진과 똑같이 순서를 강제하기 어렵다. 처음부터 네 점을 고르는 길도 남겼다.
- Lightroom Classic을 쓰는 [촬영자의 일괄 보정 경험](https://www.reddit.com/r/Lightroom/comments/1c1eav1/comment/kzldllh/)은 연사 사진을 빨리 다듬을 수 있다는 호평이다. [다른 사용자의 실수](https://www.reddit.com/r/Lightroom/comments/epo7wn/is_there_a_way_to_warn_me_when_accidentally/)는 한 장을 고친다고 생각한 사이 폴더에서 고른 수천 장이 함께 바뀌어 되돌리기 어려웠다는 사례다. [Adobe의 2020년 발표](https://blog.adobe.com/en/publish/2020/02/11/february-photography-releases) 중 Auto-Sync 개선 항목은 활성 상태가 더 잘 보이게 하고 일괄 적용 알림을 추가한 의도를 밝힌다. 발표만으로 예방 효과는 알 수 없다. 반복 작업이 많은 촬영자에게 매번 선택을 초기화하면 손이 더 간다. 온실 주문에서는 확정 직후 다른 한 점을 고치는 일이 있어 다음 점으로 선택이 따라가는지를 우선했다.

### 마지막에 뺀 한 곳

Microsoft의 [VS Code 1.3 출시 설명](https://code.visualstudio.com/updates/june_2016)에서 검색 결과에서 일부를 제외하고 나머지를 바꾸는 동작을 확인했다. [시험 계획 #8184](https://github.com/microsoft/vscode/issues/8184)는 비교 화면의 갱신과 전체 치환 시 이미 바꾸거나 뺀 항목 건너뛰기를 구별한다. [#8335](https://github.com/microsoft/vscode/issues/8335)는 개별 항목을 제외한 뒤 전후 비교가 따라가지 않은 사례다. [수정 내역](https://github.com/microsoft/vscode/commit/afc8f3903f44cb931fbe2940d741b04d488fda7c)에서 파일의 일치 결과가 바뀌었을 때 비교 내용을 갱신하는 처리를 확인했다. 출시 당시 기록에 한정한다.

햇조각에서는 남쪽을 마지막에 제외한 순간 체크, 큰 그림, 남은 자리의 변경 안내가 함께 맞는지 보았다. 그 뒤로도 원주문과 시안을 왕복하고, 실제 확정된 네 점과 다음에 고칠 한 점을 확인했다. 검색 결과처럼 제외한 대상을 화면에서 없애면 온실 네 방향을 잃는다. 그래서 남쪽도 보이는 자리에 남겼다.

## 32. 장볼 날을 바꾸면 누가 맡는가

2026-12-30 · 장보기 과제 설계에 쓴 공개 자료를 별도 조사자와 대조했다. 앱을 설치하거나 실제 장보기 일행에게 시험을 부탁한 기록은 없다.

### 자주 누를 수 있게 두면 무엇이 어려워질까

- [Brian Andrews의 AnyList 사용기](https://www.briangandrews.com/articles/anylist)에서 매장별 분류를 설명한 다음, 곁에 있는 줄을 잘못 누르면 너무 빨리 사라져 남은 물건을 알기 어려웠고 두 번 누르기로 바꾸니 해결됐다고 썼다. [공식 도움말](https://help.anylist.com/articles/show-hide-completed-items/)은 기본 상태에서는 완료한 줄도 보인다고 한다. 버전이나 개인 설정은 확인할 수 없다. [복구 안내](https://help.anylist.com/articles/restore-crossed-off-item/)도 최근 작업 취소와 지난 항목 다시 담기를 나눈다. 장날에서는 실수한 한 줄을 되돌린 다음 다른 줄을 바로 담는다. 무조건 두 번 누르게 하더라도 이번에는 빠른 다음 구매에 불편을 줄 수 있다.
- [미국 App Store의 Microsoft To Do 후기](https://apps.apple.com/us/app/microsoft-to-do/id1212616790?platform=iphone&see-all=reviews)에서 Niques4040은 끝낸 일을 확인하는 재미와 남편에게 일을 맡길 수 있는 점을 꼽았다. 개인의 호평이다. [iOS 목록 이동](https://support.microsoft.com/en-us/todo/move-tasks-between-or-within-lists)과 [공유 목록 배정](https://support.microsoft.com/en-us/todo/assign-tasks-in-shared-lists)에 따르면 여러 일을 다른 목록으로 옮길 수 있고, 이 경우 기존 배정이 풀린다. 장날에는 그날에도 함께 가는 사람이 있다. 이 사람의 배정은 유지하는 가상의 의뢰로 만들었다.

### 수는 같아도 이름을 알 수 있는가

[AnyList 일괄 완료 안내](https://help.anylist.com/articles/cross-off-all-items/)의 iOS 3단계 그림을 비교했다. 세 줄 모두 파란 체크가 있고 다진 소고기 한 줄에만 빨간 취소선이 있다. 메뉴를 열면 선택 수가 남아도 소고기의 취소선은 가려지고 사과는 첫 글자만 남는다. 두 장을 이어 보면 사과와 올리브유가 새로 완료될 것으로 예상할 수 있다. 이 화면만 보고 이어받은 경우는 다르다. 메뉴 명령을 실제로 실행한 결과는 자료에 없다.

장날에서 두 사람이 맡던 물건과 미정인 물건을 함께 옮긴다. 이동 수와 배정이 풀린 수가 같아도 비슷한 두부 두 종류를 바꾸면 결과가 틀린다. 처음부터 고르는 사람, 마지막 한 장만 보고 이어받는 사람, 도착한 목록에서 다시 담당을 붙이는 일을 나눴다. [Microsoft의 확인 메시지 지침](https://learn.microsoft.com/en-us/windows/win32/uxguide/mess-confirm) 중 일상적인 확인을 줄이는 대안을 참고해 쉬운 한 건에 든 수고도 기록한다.

### 절차를 고를 때

[Apple의 UI 시안 탐색 시연](https://developer.apple.com/videos/play/wwdc2026/227/)에서 이름이 다른 시안을 따로 놓고 마음에 든 부분을 골라 다시 조합한다. 같은 조건에서 구조가 다른 두 경로를 실행한 뒤 선택 근거를 남기도록 했다. [Expo 디자인 시스템 스킬](https://github.com/expo/skills/blob/759923e0f388dbdab41d014a47fbf87a74bf6621/plugins/expo/skills/expo-design-system/SKILL.md)의 책임 구분과 결과 검토 부분은 공통 조작 요소와 화면별 구성을 나누고, 반복되는 결함은 공통 요소부터 고쳐 실제 화면으로 다시 확인하게 한다. [Bluesky의 대화 시작 화면](https://github.com/bluesky-social/social-app/blob/f48f479098a5b3d0c9d038343a30c838c7feedcd/src/components/dms/InitiateChatFlow.tsx)에서 `buttonLabel`과 `handleButtonPress`를 따라가면 같은 자리에서 멤버 선택 다음 단계로 이동할 때와 입력한 이름으로 대화를 만들 때의 동작과 금지 조건이 바뀐다. Expo 지침으로 이 앱을 만들었다는 근거는 없다. 장날에서도 자리가 같다는 이유로 조작 결과까지 같다고 보지 않고 같은 자리를 다시 눌러 본다.

[Expo와 Georgian AI Lab의 평가 글](https://expo.dev/blog/your-skills-need-an-evaluation-mechanism)은 스킬을 직접 부른 경우와 스스로 발견하는 경우를 나눴다. 여기서는 후보 파일을 명시적으로 준 뒤 제작 행동과 최종 앱을 확인한다. 설명문을 분류한 과거 기록만으로 실제 환경에서 자동으로 선택될 가능성까지 추정하지 않는다.

## 33. 일정의 이름을 읽고 실제로 바뀐 날짜 찾기

2026-12-30 · 반복 일정을 새 의뢰로 보기 전에 서로 다른 종류의 근거를 대조했다. 한국어 사용자 후기, 공식 사용법, 코드에서 추론한 동작은 적용 범위가 다르다.

### 한눈에 읽는다는 말의 차이

- [심플 캘린더의 한국 App Store 후기](https://apps.apple.com/kr/app/심플-캘린더-매일-일정과-스케줄-플래너-달력/id1422994973)에서 mongmongtoto(2019-09-26)는 화면 가장자리의 도구가 줄어 일정을 넓게 보는 점을 반겼다. 함냐냐냐(2020-02-28)는 일정별 색 선택과 깔끔한 테마를 함께 좋아했다. [왓어데이의 후기](https://apps.apple.com/kr/app/왓어데이-심플-캘린더-위젯-디데이-pc-일정/id6790067694?platform=ipad)에서 앙앙아ㅏㅇ은 시간을 따로 정하지 않고 하루짜리 일정을 남길 수 있어 만족하면서도 하루에 보이는 일정 수와 제목이 잘리는 점을 짚었다. 작성 당시 각자의 설명이다. 현재 앱이나 다른 화면 크기에서도 같은 동작이라고 보지 않는다.
- [DayGrid의 평가와 개발자 답변](https://apps.apple.com/kr/app/daygrid-데일리스케줄-시간표-플래너-일정관리/id6762279908?platform=ipad)은 하루를 훑기 좋은 위젯을 주간으로도 보고 싶다는 의견과 작은 화면의 제약 때문에 계획이 없다는 답을 함께 남겼다. 하루 한 번 확인할 때 필요한 이름과 앞뒤 날짜를 함께 볼 때 구별해야 할 정보를 나눠 본다. 넓이가 다른 데스크톱에 같은 배치를 요구하거나 일정 개수를 늘리는 것만으로 유리하게 평가하지 않는다.

### 누구에게 무엇을 적용할 수 있는가

- [iPhone에서 Exchange 모임 초대 관리하기](https://support.apple.com/ko-kr/102040)에서 반복 모임에 다른 사람을 더할 때 한 회와 이후를 나눈다. 같은 문서의 다른 절에서 시각 제안은 주최자가 받아들일 때까지 모임 시각을 바꾸지 않는다. Exchange 조건이 있다. 개인의 [수면 일정에서 기상 알람 수정](https://support.apple.com/en-au/guide/iphone/iphf2a780f81/27/ios/27)은 결정의 영향이 달라 다음 기상과 반복 설정을 구별한다.
- Microsoft의 [새 Outlook 일정 변경](https://support.microsoft.com/en-us/outlook/calendar/change-an-appointment-meeting-or-event-in-outlook)은 한 번, 전체, 이 날짜부터 이후의 선택과 참여자만 바꿀 때 알림을 받을 사람을 구분한다. [클래식 Outlook의 알려진 문제](https://support.microsoft.com/en-us/support/known-issues/known-issues-with-classic-outlook-desktop-shared-calendar-improvements)에는 공유 일정 개선 기능을 켠 2601(19628.20150)에서 Microsoft 365 그룹 일정 한 건의 수정이 전 회차에 퍼질 수 있던 보고가 있다. 다른 제품판에 대한 일반화는 피한다. 앞·해당·뒤 날짜 중 바뀌면 안 되는 것도 함께 살필 이유다.

### 구현과 시험의 증거 범위

Nextcloud Calendar 6.7.2의 [편집 조건](https://github.com/nextcloud/calendar/blob/v6.7.2/src/mixins/EditorMixin.js) `canUpdate`와 [조합별 검증문](https://github.com/nextcloud/calendar/blob/v6.7.2/tests/javascript/unit/mixins/EditorMixin.test.js)을 대조했다. 반복 규칙 변경 없이 편집 가능한 주최자는 첫 회차, 이미 따로 바꾼 회차, 일반 중간 회차에서 고를 수 있는 범위가 다르다. [저장 처리](https://github.com/nextcloud/calendar/blob/v6.7.2/src/store/calendarObjectInstance.js)에서는 일반 중간 회차에서 전체를 고르고 날짜나 시각도 바꿨다면 경고를 내고 다시 원래 시각을 넣는다. 이때 다른 속성까지 모두 버리는 동작으로 읽기 어렵다.

[저장 시험](https://github.com/nextcloud/calendar/blob/v6.7.2/tests/javascript/unit/store/calendarObjectInstance.test.ts)은 첫 회차와 중간 회차를 달리 처리하는 경고 및 복귀 검증과, 실제 달력 파서로 다섯 회 중간에서 전체 제목을 바꿔도 반복 횟수가 그대로인 경우를 따로 담았다. 제목과 시각을 동시에 수정한 사례를 직접 실행한 결과는 없다. 이 조사에서는 코드를 읽었다. 앱 실행과 서버 반영, 상대 기기의 일정은 미확인이다. 따라서 뒤에서 시험할 때도 **같은 횟수, 다른 날짜**와 **같은 날짜, 다른 속성**을 구별하고 실제로 읽은 위치를 명시한다.

## 34. 다음 약속 찾기와 그 사이에 새 일을 잡기

2026-12-30 · 같은 일정표를 두고도 다음 약속을 찾을 때, 두 일을 붙여 잡을 때, 미래 예약 중 몇 회만 바꿀 때는 서로 다른 오해가 생긴다. 실제 이용자가 쓴 의견, 제작사의 안내, 제품 코드 속 검증을 따로 읽었다.

### 날짜가 주인공일 때와 두 시각이 주인공일 때

- Mac의 Fantastical을 쓰던 [한 이용자의 설명](https://www.reddit.com/r/macapps/comments/1fm0eh0/comment/loc8v7n/)은 메뉴 창의 큰 연·월, 밝은 달력과 어두운 목록, 고르게 느껴지는 간격을 좋아한 구체적 이유다. [다른 사용자의 첫 글과 덧붙임](https://www.reddit.com/r/macapps/comments/1fvbe76/fantastical_replacement/)에서는 앞으로의 약속을 찾을 때 격자를 스크롤하는 것보다 다음 약속 목록이 편했고 달력과 같이 보는 조합을 아꼈다. 첫 장의 매력과 검색하는 데 든 수고를 같은 응답으로 세지 않는다.
- [MPU Talk의 2019년 17~19번 답글](https://talk.macpowerusers.com/t/fantastical-2-5/5229)에서 Topre는 메뉴 창 목록에서 겹침을 보려면 시작과 끝을 일일이 확인해야 했다고 했다. ehler는 간헐적으로 있는 병원 예약 등을 찾는 데 월간표와 목록 조합이 맞았다. [제작사의 2023년 회고 중 6월](https://flexibits.com/blog/2023/12/the-flexibits-2023-year-in-review/)과 [Mac 안내 중 Mini Window](https://flexibits.com/fantastical/help/calendar-views)에서는 작은 창에 일간·주간 등 여러 보기가 생겼다. 이전 사용자 경험을 현재 제약으로 일반화하지 않는다.
- 그래서 ‘다음에 할 일’을 바로 읽는 장면과 ‘실제로 비는 때’에 일 하나를 넣는 장면을 구분한다. [책상에 펼쳐 둔 다이어리 사용기](https://www.reddit.com/r/PlannerAddicts/comments/rh8kuz/comment/hor5mi8/)에서 아침에 열어 두는 습관도 확인했다. 특정 보기가 더 빠르거나 종이색이 더 좋은지는 이런 글만으로는 알 수 없다. 움직여 가며 판독하기 전에 일상에 두고 싶은 첫 장을 검토한다.

### 시간을 옮긴 두 가지 뜻

[Thunderbird 115의 사용자 제보](https://bugzilla.mozilla.org/show_bug.cgi?id=1890975)는 매일 정오인 일정 한 회를 13시로 고친 뒤 전체를 14시로 바꾸니 그 회가 15시가 됐다고 했다. 제보자는 13시 유지나 14시 통일 중 하나를 기대했다. 어느 것이 당연한지 추측하는 대신 새 의뢰에서 당사자가 따로 약속한 하루가 있는지 확인한다.

- [반복 시험의 직접 수정과 붙여넣기·끌기 구분](https://github.com/thunderbird/thunderbird-desktop/blob/c0ddea3d67cf0f00c8e2be262330482f698b328d/calendar/test/unit/test_recur.js#L1481-L1551)을 같은 커밋에서 읽었다. 기준 11시 45분 중 예외 한 건은 12시 45분이다. 세 시간 늦추고 나면 두 경우 모두 새 식별 시각 14시 45분으로 예외를 찾지만, 직접 수정의 실제 시작은 12시 45분이고 묶음 이동의 시작은 15시 45분이다. 두 결과를 구분한 것은 시작값 비교다. 종료, 장소, 화면 반영은 미확인이다. [범위 선택 창](https://github.com/thunderbird/thunderbird-desktop/blob/c0ddea3d67cf0f00c8e2be262330482f698b328d/calendar/base/content/dialogs/calendar-occurrence-prompt.xhtml#L37-L59)의 이번부터 이후 전체 단추는 숨겨져 있다. 과거 제보를 현행 동작으로 보거나 이 시험을 ‘앞으로의 일부’ 변경 지원으로 읽지 않는다.
- [여럿이 함께 비는 때를 찾기 어렵다는 제보](https://bugzilla.mozilla.org/show_bug.cgi?id=1761951)와 [참석자 창의 확인 처리](https://github.com/thunderbird/thunderbird-desktop/blob/c0ddea3d67cf0f00c8e2be262330482f698b328d/calendar/base/content/dialogs/calendar-event-dialog-attendees.js#L709-L752)도 대조했다. 편집기에 참석자와 시각을 넘긴 사실만으로 최종 일정표 반영이나 상대방 수락을 확인할 수 없다. 여기서는 공개 소스를 읽었고 실제 제품과 서버는 실행하지 않았다.

시각 제안을 고른 것과, 원래 녹음을 유지하면서 새 통화가 한 번만 생겨 순서대로 읽히는 것을 나눈다. 겹치지 않는지를 볼 때 **끝나는 순간과 시작하는 순간이 같은 두 일**을 반드시 포함한다. 실시간 초대, 시차나 이동 여유를 고려하는 앱은 개인의 로컬 일정표와 별도로 검토해야 한다.

## 35. 같은 곳을 다시 눌러야 할 때와 거기에 반대 명령이 생길 때

2026-12-30 · [막간 원본의 추가와 삭제](interval.md)를 재현한 뒤 후속 예제에 쓸 근거를 대조했다. 외부 사례는 공개 원문과 시험 코드로 확인했다. 해당 제품과 운영체제를 직접 실행해 재현한 결과는 아니다.

### 같은 자리에서 할 일

- [Firefox의 연속 닫기 논의 중 댓글 34](https://bugzilla.mozilla.org/show_bug.cgi?id=649216#c34)는 다음 탭의 닫기 단추가 이미 마우스 아래에 있는데 입력이 무시되는 상황을 설명한다. 별도 [탭이 넘칠 때의 이동 문제](https://bugzilla.mozilla.org/show_bug.cgi?id=2101515)와 [수정본의 시험](https://github.com/mozilla-firefox/firefox/commit/59b87ac9ad96)도 읽었다. `browser_tabCloseOverflowPosition.js`의 `closeTabsAtSamePoint`는 첫 위치를 한 번만 구한다. 같은 좌표에서 매번 해당 탭과 닫기 단추가 있는지 검사하고 클릭한 탭이 실제로 없어졌는지 확인한다. 다음 탭으로 같은 명령을 이어 쓰려는 목적이다.
- 반대로 [Firefox에서 중단을 누르기 직전 로딩이 끝난 경우](https://bugzilla.mozilla.org/show_bug.cgi?id=1442238)는 이용자가 같은 곳에서 새로고침을 눌렀다고 보고했다. 다른 환경에서는 누를 수 없는 구간이 보였다는 답도 있다. 이때는 두 번 클릭하지 않아도 문제가 될 수 있다. 현행 버전 전체의 동작으로 일반화하지 않는다.
- 다른 제품인 [Chromium 뷰의 ReloadButton::ChangeMode](https://chromium.googlesource.com/chromium/src/%2B/main/chrome/browser/ui/views/toolbar/reload_button.cc)에서 포인터가 중단 단추 위에 있을 때 새로고침이 바로 가능해지지 않는 분기와 반대 방향 타이머를 구분했다. [DoubleClickTimer, DisableOnHover, ResetOnTimer 시험](https://chromium.googlesource.com/chromium/src/%2B/main/chrome/browser/ui/views/toolbar/reload_button_unittest.cc)은 다시 누르기, 포인터 이탈과 시간이 지난 경우를 나눴다. 설정된 시간을 데스크톱 앱의 공통 지연으로 옮기지 않았다. 열람한 두 파일의 blob 앞자리는 `ce3fdbb8`, `ec409569`다.

### 복구가 가능한지 확인할 때

[Thunderbird 제보 1847676](https://bugzilla.mozilla.org/show_bug.cgi?id=1847676)에서 한 메일을 삭제하고 다른 메일을 보관한 뒤 실행 취소하자 첫 삭제가 돌아왔다고 한다. [관련 수정 기록](https://bugzilla.mozilla.org/show_bug.cgi?id=1829340)과 [115.1.1 배포 기록](https://www.thunderbird.net/en-US/thunderbird/115.1.1/releasenotes/)에 보관 취소 문제가 명시돼 있다. 전역 되돌리기라면 두 동작을 이어서 하고 한 번만 취소했을 때 무엇이 아직 남는지 확인한다. 항목별 편집 이력에 그대로 대입하지 않는다.

[Apple의 WWDC26 강연](https://developer.apple.com/videos/play/wwdc2026/250/)은 실수를 되돌리는 방법, 심각한 실수일 때의 개입과 일관된 위치를 구분한다. [Microsoft의 Windows 7 확인 지침](https://learn.microsoft.com/en-us/windows/win32/uxguide/mess-confirm)은 삭제 같은 명령을 물리적으로 분리하고 되돌리기와 눈에 보이는 피드백을 함께 검토한다. [같은 시기의 명령 단추 지침](https://learn.microsoft.com/en-us/windows/win32/uxguide/ctrl-command-buttons)은 반응이 늦어 첫 입력을 다시 시도할 수 있는 경우를 짚는다. 발표와 과거 제품 지침으로부터 입력 오류의 빈도를 추정할 수 없다.

막간에서는 명령이 놓인 자리와 시간순을 분리해 본다. 30분 조정처럼 같은 동작을 곧바로 반복하는 경우와 통화 추가 직후 지우거나 다른 날을 여는 경우도 함께 확인한다. 낭독과 통화가 들어간 순서를 바꾼 뒤에는 되돌리기로 두 일 중 마지막 한 건만 바뀌는지 본다.

## 36. 멸균우유 한 팩과 같은 크기의 다른 우유

2026-12-30 · 개인 사용기와 제품 설명을 대조해 여섯 가지 유제품을 챙기는 ‘새벽 우유’를 만들었다. 여기에 나온 제품은 직접 실행하지 않았다. 사용자가 평가한 제품과 이번에 만든 예시를 구별한다.

- [Bring! 영국 후기에서 rbgos의 2017년 11월 글](https://apps.apple.com/gb/app/bring-shopping-list-recipes/id580669177?platform=iphone&see-all=reviews)은 그림의 매력과 남은 물건을 떠올리는 단서를 꼽으면서도 글이 들어갈 자리가 줄어 읽기 어렵다고 했다. [제작진의 Tiled or listed](https://www.getbring.com/en/features/personalized)도 목록 보기에서 수량과 자세한 정보를 위한 자리가 늘어난다고 설명한다. 포장 그림을 크게 놓은 두 열과 이름과 수량을 맞춘 한 줄을 만들었다. 두 안에 같은 양의 정보를 넣고 실제 배치에서 각 그림과 글의 역할을 확인한다. 그림을 좋아한다는 말로 바쁜 아침 어떤 쪽을 먼저 고를지 예측할 수는 없다.
- [뉴질랜드에서 Pinkyukku가 2019년 1월에 쓴 후기](https://apps.apple.com/nz/app/bring-shopping-list-recipes/id580669177?platform=iphone&see-all=reviews)는 두 사람이 애용하지만 우유를 추가한 뒤 보관 기간이 긴 우유를 넣자 앞서 넣은 우유가 사라졌다고 했다. 지금 [제작사 도움말에서 같은 물건을 두 번 추가하는 방법](https://getbring.com/help-center-main-categories/items-lists)은 서로 다른 설명으로 사과 두 종류를 더하는 예를 든다. 당시 문제의 원인과 현재 발생 여부는 모른다. 여기서는 두 우유의 이름과 용량은 비슷하게 하고, 수량과 그림은 다르게 했다. 합계는 같아도 한 종류는 모자라고 다른 하나는 남는 상태도 만든다.
- [OurGroceries의 미국 후기에서 The Teaman의 2020년 글과 답변](https://apps.apple.com/us/app/our-groceries-shopping-list/id325851015?see-all=reviews)은 빠른 동기화와 외형에 대한 호평, 상세 정보를 열려다 항목을 지운 경험을 함께 전한다. 제작진은 밀기 설정을 예로 들었다. [사용 설명서의 Crossing items off, Editing item information과 입력 설정](https://www.ourgroceries.com/user-guide)에서 한 번 누르면 완료 목록으로 옮기는 방식, 수량 편집과 실수했을 때 다시 찾는 방법을 대조했다. 한 줄 전체를 눌러 담는 안과 물건을 눌러 수량을 고치고 전용 단추에서 담는 안을 조작해 봤다. 단순 완료와 수량 수정의 차이를 사용자가 언제 알게 되는지 살폈다.

안 담은 물건과 이미 담았는데 수량이 틀린 물건은 다음 일이 다르다. 실제로 담은 수를 유지한 채 계획을 고쳐 보고, 가방을 넘겨받은 사람에게 원래의 계획과 담은 수량을 구분할 수 있는지 묻는다. 소매점에 등록되거나 실제 결제가 되는 수량은 이 모형에서 알 수 없다.

## 37. 연달아 눌렀을 때 바뀌어야 하는 것

2026-12-30 · 제품 설명, 사용자 본인의 경험과 공개 구현·시험을 구분했다. 아래 앱의 특정 버전을 직접 실행한 결과는 없다. 어느 정도의 연속 입력이 실제 사용자에게 흔한지, 어떤 간격이 안전한지는 알 수 없다.

### 같은 대상에서 여러 번 움직일 때

- [Apple WWDC22 재생기 강연](https://developer.apple.com/videos/play/wwdc2022/10147/)의 새 시스템 재생기 설명에서 영상 건너뛰기를 15초에서 10초로 줄인 이유로 연속해서 이동한 시간을 세기 쉽다는 점을 들었다. [iOS 26 iPhone 설명서](https://support.apple.com/en-nz/guide/iphone/iph3a22707a5/26/ios/26)의 팟캐스트 재생은 뒤로 15초, 앞으로 30초다. 두 제품에 같은 수치를 적용하지 않았다. [팟캐스트 앱이 좋다는 글의 첫째와 둘째 이유](https://www.reddit.com/r/ios/comments/1vn9h97/podcasts_is_one_of_the_best_apple_apps/)는 재생 막대 위로 건너뛴 길이를 알려 주는 작은 표시와 실제 시각으로 바꿔 보는 기능이었다. 이 글만으로 여러 번 누른 값의 누계 표시 여부는 알 수 없다.
- [Overcast 사용자가 고른 방식](https://www.reddit.com/r/OvercastApp/comments/1nxnw1y/comment/nhp2wik/)은 앞으로 60초를 설정하고 두 번 빠르게 누르는 것이다. 반면 [저장하지 않은 회차에 관한 제보](https://www.reddit.com/r/overcast/comments/1ooixvr/comment/nn6duib/)에서는 앞으로 30초를 누르다 다른 회차로 갔다고 한다. 해당 부분을 기다리더라도 원래 회차에서 듣고 싶었다. [Pocket Casts의 마지막 1분에 관한 글](https://www.reddit.com/r/pocketcasts/comments/1ki3n3o/skipping_forward_at_the_end_restarts_podcast/)은 앞으로 1분을 누르면 다음 회차로 가기를 기대했다. 아직 받지 못한 구간과 실제 끝에서 사용자의 목적이 달랐다. 설정과 빌드가 다른 개인 진술을 합쳐 제품을 평가하지 않았다.
- [Pocket Casts iOS 제보 #1950](https://github.com/Automattic/pocket-casts-ios/issues/1950)은 무음 제거를 쓰던 7.68에서 뒤로 가기를 여러 번 누르자 앞으로 갔다는 사례다. 이슈를 옮긴 이는 재현하지 못했다. [변경안 #2041의 To test](https://github.com/Automattic/pocket-casts-ios/pull/2041)는 내려받은 회차, 무음 제거와 실제 재생을 준비해 뒤로 연속, 앞으로, 앞으로 갔다 뒤로를 구별했다. 방향이 반대로 되는 것을 막으려는 변경이다. 몇 번 누른 수가 모두 맞아졌다는 증거는 없다.

### 같은 위치에서 다음 건까지 처리할 때

- [VS Code 편집기 탭 요청 #65139](https://github.com/microsoft/vscode/issues/65139)에는 마우스를 그대로 두고 연속된 일부 탭을 닫고 싶다는 설명이 있다. [multiEditorTabsControl.ts의 beforeCloseEditor](https://github.com/microsoft/vscode/blob/main/src/vs/workbench/browser/parts/editor/multiEditorTabsControl.ts#L687-L696)는 fixed 모드로 탭 위에 마우스를 둔 상태에서 맨 끝 이외의 탭을 닫기 직전 너비를 고정한다. 닫기를 같은 곳에서 이어 갈 수 있게 한다는 주석이다. 사용자가 제안한 배치가 그대로 채택됐다고 보지는 않았다.
- 같은 제품의 [이슈 #258281 재현 순서](https://github.com/microsoft/vscode/issues/258281)에서는 새 파일을 열려고 Ctrl+N을 다시 누를 때마다 편집안이 거부됐다고 한다. [변경 3b48ce4](https://github.com/microsoft/vscode/commit/3b48ce40609207200c76d73cb860efc666037041)는 개별 수정 영역의 단축키가 동작할 조건에 커서 위치를 반영했다. 파일 전체의 작업까지 복구한다는 근거는 없다.
- [다른 창에 다녀온 뒤의 탭 닫기 #331979](https://github.com/microsoft/vscode/issues/331979)는 창 전환 중 Alt를 놓고 돌아와 닫기를 누르니 나머지 탭들이 닫혔다는 제보다. [변경 17c5935](https://github.com/microsoft/vscode/commit/17c5935aa72fa5bfb3ea2c6f07c49280cc276a3c)와 [포인터를 그대로 둔 시험](https://github.com/microsoft/vscode/blob/main/src/vs/workbench/test/browser/parts/editor/multiEditorTabsControl.test.ts#L5277-L5289)은 누르는 시점에 보조키를 다시 읽어 해당 탭의 연결 동작이 바뀌는지 확인한다. 실제로 닫힌 문서 수와 내용은 이 시험의 관찰값에 없다.

### 새 제작 비교에 옮긴 판단

처음에 **어느 대상이 그대로여야 하는지**를 정한다. 개수를 더할 때와 다음 탭을 닫을 때의 정답은 서로 다르다. 같은 동작으로도 순서나 남은 명령 수가 달라질 때가 있어 그 경계 앞뒤에서 각각 첫 동작만, 같은 지점에서 다시, 의도한 다른 입력을 구분한다. 현재 합계가 맞더라도 대상별 값과 바로 전의 증감을 보고, 한계에서 다른 대상이 변하지 않아도 한계 전 정상적인 두 번이 되지 않으면 손해로 기록한다. 진행 도중 다른 화면을 확인하고 돌아온 결과는 별도로 본다.

## 38. 이름을 고르는가, 한 표를 더하는가

2026-12-30 · 집계 앱을 실제로 쓴 사람들이 적은 후기와 제품 설명에서 서로 다른 비용을 찾았다. 한 앱에 여러 버전의 후기가 함께 있어 특정 배치가 문제를 일으켰다거나 지금도 같다고 볼 수는 없다. 앱은 직접 실행하지 않았다.

- [캐나다 Tally Counters의 sethlanis, 2021년 6월](https://apps.apple.com/ca/app/tally-counters/id635621421?platform=iphone&see-all=reviews)은 다른 앱을 써 보고도 돌아오는 이유로 깔끔한 외형, 신뢰성과 엄지로 누를 큰 영역을 들었다. [Simple Counter의 BrightonPete와 philipnb](https://apps.apple.com/ca/app/simple-counter-tally-counters-and-scorekeeper-done-right/id993429927?platform=iphone&see-all=reviews)는 각각 이름과 색으로 여러 항목을 쉽게 구별한다는 호평과, 첫 화면의 칸이 상세 화면으로 가서 한 번 세는 데 두 번 눌러야 한다는 불만을 남겼다.
- [미국 Tally Quick Counter의 Jayl155와 Victor1194](https://apps.apple.com/us/app/tally-quick-counter/id957912407?platform=iphone&see-all=reviews)가 언급한 것은 여러 묶음을 오가며 셀 때 묶음 순서가 움직이는 일, 복귀할 때 집계 대상이나 값이 달라지는 일과 작아져 구별하기 어려운 항목명이었다. 득표순 정렬에 관한 진술로 확대할 수는 없지만 이름·위치·복귀 시점의 가치를 따로 확인하게 됐다.
- [Score Keeper HD Lite의 Mrjombi](https://apps.apple.com/us/app/score-keeper-hd-lite/id394773729?platform=iphone&see-all=reviews)는 선명한 대비와 큰 숫자를 좋아했지만, 증감 버튼 사이의 광고를 잘못 눌러 사용을 그만뒀다고 썼다. [Scoreboard의 Matt nearents](https://apps.apple.com/us/app/scoreboard-on-the-go/id1388012712)는 득점한 쪽을 눌러 더하는 경우 실수하기 쉽고 고치려면 편집 모드를 따로 열어야 해서 각 팀에 증감 명령이 있기를 원했다. 입력 영역의 크기만으로 고르지 않고 잘못 센 다음 어떻게 알아채고 고치는지 본다.
- [Count Objects 설명의 숫자키](https://countobjects.com/tools/online-tally-counter/)는 해당 항목을 바로 센다. [FreeToolCabin의 Keyboard shortcuts](https://freetoolcabin.com/tally-counter/)에서는 숫자로 항목을 선택하고 Space로 더한다. 똑같이 번호가 붙은 집계 앱에서도 처음 한 번의 의미가 다르다. 이번에는 손으로 누르는 화면에서 확인하고 키 지원을 전제하지 않는다.

가상의 그림 투표를 구성할 때 비슷한 제목, 색과 실제 작품에 대응하는 단서를 어떻게 읽을지 본다. 여러 장을 빠르게 셀 때 동일한 그림이 이어지거나 다른 그림으로 바뀌기도 한다. 처음 잘못 센 한 표를 옮겨도 총합은 그대로다. 중단 직후 무엇을 고칠지 알아본 시점과 고친 뒤 어떤 그림에 다음 표가 들어가는지 구분한다.

## 39. 눈앞의 편집 도구가 그림을 가릴 때

2026-12-30 · 보던 대상 가까이에 두는 것과 선택에 따라 도구가 스스로 이동하는 것에는 다른 대가가 있었다.

- [DavidMac이 여러 달에 걸쳐 적은 사용기](https://howtocheatinphotoshop.com/cgi-bin/simpleforum_pro.cgi?fid=01&reply=1701094039&topic_id=1686414949)에서 Photoshop 막대는 키보드를 자주 쓰지 않는 펜 사용자에게 반가웠다. 작업을 가리는 자리로 이동하고 이미지를 바꾸면 위치가 풀려 껐다고 했다. 나중에 직접 왼쪽 위에 고정한 채 필요한 명령을 바로 쓸 수 있어 다시 애용했다. 그사이에 명령 종류도 늘었다. [말풍선 글자를 가운데 맞추는 사례](https://community.adobe.com/questions-712/allow-the-contextual-task-bar-to-be-anchored-1619235)에선 글자 주위 공간이 가려져 매번 도구를 옮겼다. 기능이 있어도 그 위치를 몰랐던 경우다.
- [Lightroom의 보정 아이콘 논의 중 Claire의 2023년 3월 글](https://community.adobe.com/feature-requests-564/p-allow-hiding-of-the-heal-tool-type-icons-in-healed-area-but-optionally-retain-stroke-outline-666636)은 원 안의 아이콘 때문에 천의 무늬가 맞는지 보기 어려우나 윤곽은 남기고 싶다는 내용이다. 전부 숨기는 일과 판단에 필요한 비교선을 남기는 일을 구별한다.
- [Apple 팝오버 지침](https://developer.apple.com/design/human-interface-guidelines/popovers.md)은 팝오버를 연 요소와 작업에 필요한 내용을 가리지 않도록 권한다. [Microsoft Win32 리본 MiniToolbar의 Remarks](https://learn.microsoft.com/en-us/windows/win32/windowsribbon/windowsribbon-element-minitoolbar)에는 항목을 눌러도 열려 있고 단독 표시 중 포인터가 멀어지면 흐려지며 키보드를 위한 명령 경로가 따로 필요하다는 설명이 있다. [CLIP STUDIO PAINT의 Moving the Selection Launcher](https://help.clip-studio.com/en-us/manual_en/330_selection/Selection_Launcher.htm)는 사용자가 옮긴 조작부가 같은 선택의 크기·위치 변경 중 자리를 지키고 새로 선택할 때는 기본 위치로 돌아온다고 설명한다. 앱마다 적용 대상이 달라 세 동작을 한꺼번에 요구할 이유는 없다.
- [Fitzmaurice 등의 Tracking Menus, UIST 2003, Usability Tests](https://www.research.autodesk.com/app/uploads/2023/03/tracking-menus.pdf_recneisFEkhnKU1oG.pdf#page=6)에서 미술대 학생 여섯 명 중 3분의 2는 펜으로 화면을 옮기고 확대하는 도구를 합친 쪽을 선호했다. 도구를 익힐 시간이 필요했고 더 빨리 끝냈어도 통합을 선호하지 않은 사례가 있었다. 실험 참가자의 관찰과 상업 제품 사용 후기를 분리했다. 작업 전환을 줄인 결과를 마우스 반복 클릭이나 작품의 완성도에 그대로 적용하지 않았다.

그림 한 부분의 위치를 고치는 의뢰에는 목표 지점만 도달했는지와 작업물의 여백을 보며 다음 결정을 내릴 수 있는지 둘 다 본다. 조작 중 확인할 수 있었던 것과 완성본에서 보인 것을 나누고, 처음 편집하던 그림에 돌아오면 다음 조작이 어느 대상에 반영됐는지 대조한다.
