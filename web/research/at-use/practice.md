# 다시 보는 화면은 무엇을 보존해야 하나

2026-12-28 UTC · [조리 중 분량을 찾는 독자](field.md)에게는 단계에 따라 쓸 값이 중요했다. 하나의 값으로 서로 다른 구성을 만들거나, 아직 적용되지 않은 조건을 편집하거나, 결과를 스스로 맞히는 화면에서는 필요한 단서가 달라진다.

## 사용자가 설명한 이점과 반례

- [CycleChat 2026년 3월 13일 토론, freiston과 Dogtrousers](https://www.cyclechat.net/threads/what-is-your-lowest-gear-and-how-low-is-too-low-are-new-bikes-geared-too-high.310027/page-11). 자전거 부품을 바꿀 때 차이와 겹치는 구간을 보고, 선택한 구성을 남에게 보낼 수 있어 좋다고 했다. **전달**이 목적이라면 다른 사람이 받은 상태에서 두 구성을 구별하는지도 확인한다.
- [퀼팅 이용자 whatisthisohno111의 답글](https://www.reddit.com/r/quilting/comments/1mm1wnx/comment/n7xo2mf/)은 좋아하는 색을 잠근 채 다른 색을 계속 바꿀 수 있는 점을 짚었다. **다음 시도**가 목적이라면 현재 색이 같아도 다음번에 남을 색을 예측할 수 있어야 한다. 두 사례는 개별 이용자의 진술이며 전문가 심사나 전체 이용 통계와 구분한다.
- [Chronophoto의 소개](https://www.chronophoto.app/about.html)와 12월 27일 [Daily](https://www.chronophoto.app/)를 열어 본 별도 조사에서는 연도를 짐작하는 과정 자체가 과제였다. 이전 조사는 로드 후 오프라인으로 판정 전후를 살폈다. 소개 페이지를 재확인했으며 날짜가 바뀐 문제에 같은 결과가 날지는 미확인이다. **추론**이 목적일 때는 결정 전의 단서, 결정 후의 실제 값과 자기 추측을 구분한다. 근거 전부를 앞에 펼치는 규칙은 버린다.

## iPhone에서 읽은 판단

공개 가이드와 Apple 시연을 대조했다. 다음 적용은 웹 제작을 위한 해석이다. 실기기에서 직접 수행한 시험은 없다.

| 확인한 위치 | 설명 또는 시연 | 웹에서 확인할 것 |
| --- | --- | --- |
| [계산기 변환 3·4단계](https://support.apple.com/ko-kr/guide/iphone/iph69d274dde/ios), [수학 메모의 값 변경](https://support.apple.com/ko-kr/guide/iphone/iph46efa613a/ios) | 양쪽 중 어느 필드에도 값을 넣어 변환할 수 있다. 변수와 연결된 식과 그래프는 값에 맞춰 갱신된다. | 편집 방향이 둘이면 양방향으로 움직인다. 각각 무엇이 연동되고 어떤 원본을 유지하는지 본다. 반올림이나 손실을 허용하는 변환에는 무조건 원상 복원을 요구하지 않는다. |
| [iOS 26 이전 계산 보기 3단계](https://support.apple.com/ko-kr/guide/iphone/iph14c31d991/26/ios/26) | 표현식을 복사하는 일과 답을 복사하는 일이 나뉜다. | 같은 24도 3×8과 4×6에서 올 수 있다. 답을 다음 칸에 넣을 때와 계산 과정을 넘길 때에 맞춰 실제로 받은 내용을 연다. 둘을 다 제공하라는 요구로 확대하지 않는다. |
| [WWDC23 Live Activities 2:03](https://developer.apple.com/videos/play/wwdc2023/10194/?time=123) | 타이머 이름·남은 시간과 일시정지·취소를 보여 준다. 작은 공간에서 버튼이 차지하는 비용을 설명한다. | 잠깐 다시 볼 때 필요한 이름과 값, 그 자리에서 끝낼 행동을 고른다. 고정 영역이 글을 덮는다면 문서 안에 둔다. |
| [WWDC26 Search 5:48 이후](https://developer.apple.com/videos/play/wwdc2026/292/?time=348) | Apple TV는 탐색할 분류, 전화는 연락처를 바로 찾을 키보드를 먼저 보여 준다. | 탐색하다 고르는 사람과 목표가 정해진 채 돌아오는 사람의 첫 장면을 따로 그린다. 웹에서 자동 초점과 키보드 표시를 그대로 옮기면 내용이 밀릴 수 있다. |

## 제작 과정이 바꾼 실험

**Apple.** [WWDC17 60초 프로토타입, 5:14 이후](https://developer.apple.com/videos/play/wwdc2017/818/?time=314)에서 시범 참가자는 제한 시간 안에 큐브를 풀고도 기록 경신을 알 수 없었다. 준비 동작과 정밀 시간이라는 요구가 드러났다. 발표 중 사례로, 실제 출시 결과나 모집단 실험은 아니다. 그래서 우선 작동하는 작은 사이트를 쓰고, 도착에 성공한 뒤에도 다음 행동에 필요한 답이 보이는지를 따로 묻는다.

[WWDC24 제어 센터용 타이머, 13:29–16:16](https://developer.apple.com/videos/play/wwdc2024/10157/?time=809)에서는 업무용·개인용 각각의 이름과 상태, 동작할 대상을 묶었다. 상태 이름을 이용해 자동 합성된 안내를 시작·중단 동사로 고쳤다. 이것은 개발자가 만드는 예제다. 웹에서 대상 이름, **이미 된 일**과 **누르면 될 일**을 실제로 대조한다. 동작을 그대로 나타내는 단일 단추에는 별도 상태 문구를 강제하지 않는다.

**Microsoft.** [Power BI 2022년 4월 업데이트의 책갈피 절](https://community.fabric.microsoft.com/blog/fbc_pbiupdatesblog/power-bi-april-2022-feature-summary/5175156)은 한 그룹을 누르면 여전히 적용 중인 다른 그룹의 표시가 사라지던 문제와 피드백을 설명한다. 국가와 연대 예시에서 각 그룹의 마지막 선택을 유지하도록 바꿨다. [현재 문서의 제한 사항](https://learn.microsoft.com/en-us/power-bi/create-reports/button-navigators#considerations-and-limitations)에 따르면 두 그룹이 같은 설정을 건드리면 그 표시와 실제 효과가 달라질 수 있다. [일괄 적용 설명](https://learn.microsoft.com/en-us/power-bi/create-reports/buttons-apply-all-clear-all-slicers)은 적용 대기 표시를 숨길 수도 있다고 적는다. 별도 그룹 각각의 선택과 **지금 보고 있는 결과의 조건**을 맞춰 보고, 적용이 늦다면 그 사이의 출력과 복귀까지 관찰한다. 제품을 직접 실행한 증거는 없다.

[Microsoft Research 공동 연구 FxD, III-B·IV·V-A/B](https://www.microsoft.com/en-us/research/wp-content/uploads/2023/07/VLHCC_formula_debugger.pdf)는 수식 계산을 한 단계씩 공개할지, 한 번에 보일지 검토했다. 골라서 확인하기 쉽게 전체를 보여 주되 작은 연산들을 묶고 하위 수식을 접었다. 실제 비교는 FxD와 Excel이었다. 참가자 12명이 두 조건에서 오류를 찾아 설명한 횟수는 각각 36건 중 21건이었다. 완료된 과제 시간에 유의한 차이를 찾지 못했지만, 제공된 정보량에 대한 평정은 달랐다. 선택하지 않은 시안과 비교한 결과로 인용할 수 없다. 우리도 실제로 푼 과제, 정보의 읽힘, 미감 선호를 따로 기록하며 차이가 검출되지 않았다는 이유로 두 결과가 같다고 결론 내리지 않는다.

## 공개 제작 지침을 빌린 범위

2026-12-28에 각 main의 원문을 읽었다. 외부 스킬을 설치·실행해 성능을 비교한 결과는 없다.

- [Anthropic frontend-design, Design principles](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md#design-principles)에서 주제 자체의 물성과 정보 구조를 연결하는 발상을 취한다. 실제로 순서가 있는 활동이라면 번호와 간격으로 작업을 돕는다. 다른 브랜드에도 똑같이 남을 장식은 근거가 약하다.
- [Impeccable new-work의 구성 비교](https://github.com/pbakaus/impeccable/blob/main/skill/reference/new-work.md)와 [critique의 두 검토 절차](https://github.com/pbakaus/impeccable/blob/main/skill/reference/critique.md)에서 같은 시각 체계로 자료의 순서를 바꾸는 비교와 검출 결과에 앞선 화면 판단을 가져왔다. 첫 화면과 일이 진행된 화면에서 각각 어떤 배열이 효과적인지 본다.
- [Vercel Web Interface Guidelines, Accessibility·Navigation & State](https://github.com/vercel-labs/web-interface-guidelines/blob/main/command.md)는 비동기 안내와 주소를 통한 상태 복원을 점검한다. 전달하기로 약속한 공개 상태는 새 방문으로 확인한다. 개인 기록까지 주소에 싣지 않는다. 상태를 알려도 잘못된 대상의 결과가 도착할 수 있어 실제 출력 자체도 확인한다.

따라서 이번 가설은 화면에 정보를 몇 번 반복해야 하는가보다 **누가 어느 시점에 무엇을 다시 구별해야 하는가**에 초점을 둔다. 먼저 별도의 제작 실험에서 가설과 측정법을 공격해 보고 최종 비교에 쓸 새 입력을 정한다.
