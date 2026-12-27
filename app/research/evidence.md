# 앱에서 사람이 하려던 일을 지키는 설계

2026-12-27에 공개 원문을 확인했다. 관찰한 **제품 판단**과 **제작 방식**, 팀이 시험할 **가설**을 구분했다. 공개 후기와 코드의 저자가 각자 보고한 내용을 이 프로젝트의 관찰 결과로 합산하지 않는다. 외부 원본은 저장하지 않는다.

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
