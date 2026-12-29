# 무엇을 남기고 무엇을 새로 보일까

2026-12-29 UTC. 별도 조사자가 공공 서비스, 브랜드 작업, 플랫폼별 제작 과정과 공개 스킬을 조사했다. 아래 링크의 해당 설명들을 다시 대조했다. 제작사 발표는 의도와 선택 과정의 근거이며 직접 조작한 [브라우저 관찰](field.md)과 구분한다.

## 같은 그림이 다음 행동의 손잡이가 될 때

[iPhone 음악의 재생 화면](https://support.apple.com/guide/iphone/use-the-music-player-controls-iph676daac9b/26/ios/26)과 [다음 곡 목록](https://support.apple.com/guide/iphone/queue-up-your-music-ipha4521ef7d/26/ios/26)의 iOS 26 공식 예시를 별도 조사자가 봤다. 큰 표지의 곡과 작은 표지 옆의 곡명이 같았다. 목록에 자리를 내주면서도 재생 조작은 아래쪽에 남았다. 연속 캡처나 실제 iPhone 사용 기록은 없다. [WWDC25의 작은 플레이어](https://developer.apple.com/videos/play/wwdc2025/284/?time=169)에서는 탭 막대 안으로 들어갈 때 이용할 수 있는 공간을 확인하고 조작 일부를 뺐다.

[Moxey 개발자의 전환 구현](https://tympanus.net/codrops/2024/11/15/developing-moxey-a-behind-the-scenes-look-at-the-process/)도 홈에서 고른 작품의 화면을 상세의 영상 미리보기 자리에 맞춘 뒤 움직이던 복제본을 치운다. 한 작품을 다시 볼 때 무엇을 선택했는지 눈으로 따라갈 수 있도록 설계했다. 제작기만으로 관객이 정확히 따라갔는지는 모른다.

**적용**　큰 표지와 조작 중의 작은 표지에 같은 작품을 쓴다. 핵심 부분이 작은 크기에서 사라지거나 같은 작품을 두 사람에게 줄 수 있으면 이름과 받는 사람을 함께 짚게 한다. 그림의 세부를 직접 살펴야 하는 순간에 축소본으로 대신하지 않는다.

## 오히려 달라져야 할 때

[Aer Lingus의 좌석 선택을 맡은 Simon Alcock](https://simonalcock.ie/portfolio/aer-lingus-seat-selection/)의 2~4절에 따르면 한 페이지에서 가는 편과 오는 편이 언제 바뀌는지 알아보기 어려웠다. 기종별로 좌석도를 만들고 두 편을 다른 화면으로 나눴다. 일행의 자리를 바꿀 때는 먼저 좌석을 고른 뒤 사람을 지정할 수 있도록 순서를 바꿨다. 실제로 예매하거나 바뀐 뒤 오류율을 확인한 자료는 없다.

**적용**　같은 물건과 총액을 보고도 누가 무엇을 받을지 다르게 읽을 수 있다. 배정만 바꾼 두 경우에 전체 합계가 맞아도 화면과 출력에 각 사람과 항목의 연결이 남았는지 확인한다. 둘 사이 순서나 배정 자체가 없는 요청에서는 이 절차를 뺀다.

## 색을 줄인 이유와 되살린 이유

- [Apple 디자인팀의 문답 1시간 30분 부근](https://developer.apple.com/videos/play/meet-with-apple/208/?time=5403)에서 iOS의 색 있는 조작을 Mac에 넣어 보니 창과 조작이 많을 때 색이 도드라졌다고 했다. 오히려 Mac의 단색 위주 처리를 iOS에 시도했다.
- [Microsoft의 Visual Studio 11 베타 검토](https://devblogs.microsoft.com/visualstudio/visual-studio-11-user-interface-updates-coming-in-rc/) 중 Addressing Icon Usability Concerns에서는 비슷한 항목을 빠르게 구별하기 어렵다는 의견에 따라 자주 쓰는 명령과 탐색기 등에 색을 되살렸다. 탐색기를 오래 쓴다는 근거에 사용 기록과 관찰이 있다. 오래 쓰는 이유나 변경 뒤의 속도 차이는 이 자료로 확인할 수 없다.
- [Microsoft의 Copilot 제작기](https://microsoft.design/articles/more-than-a-mark/) 중 Making room for color에서는 단독으로 아름답던 색 연구 일부를 다른 요소 옆에서 보고 제외했다.

**적용**　작품이 여럿인 장면에서는 공통 도구를 조용하게 두고, 같은 도구가 나란히 놓이는 작업에서는 다음에 바꿀 값이 무엇인지 두 이웃을 실제 이름으로 채워 본다. 색이 무엇을 가리키는지, 포인터를 떼거나 키로 옮기면 어디에 남는지 확인한다. 단독 시안에만 색을 적용한 뒤 끝내지 않는다.

## 충돌하는 지침은 어떤 장면을 그리는가

2026-12-29에 읽은 공개 제작 지침이다. 각 저장소의 기본 브랜치는 바뀔 수 있다.

- [Anthropic frontend-design](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md)의 첫 장면과 자체 검토에서는 주제의 특징을 살리고 스스로 움직이는 부분은 신중하게 고른다. [Taste Skill 고전판](https://github.com/Leonxlnx/taste-skill-classics/blob/main/skills/taste-skill-v1/SKILL.md)은 기본 동작 강도 6과 4절에서 지속 동작과 순차 등장을 권한다. [Choreograph](https://github.com/emilkowalski/skills/blob/main/skills/choreograph/SKILL.md)의 Hard Rules 2에서는 키보드로 자주 여는 항목은 함께 등장시킨다. 다음에는 처음 여는 전시와 이미 고른 것을 다시 바꾸는 일을 나눠 다룬다. 조작이 끝났을 때 마지막 항목까지 골라 쓸 수 있는지 본다.
- [GOV.UK 주제 탐색 A/B](https://insidegovuk.blog.gov.uk/2025/01/31/rolling-out-simpler-ways-to-navigate-gov-uks-topic-pages/)에서 목록은 격자보다 그 페이지에 머문 시간이 짧고 클릭률이 약간 높았다. [Spring & Mulberry의 구매 흐름 설계](https://www.laurasaladin.com/springmulberry) 중 Reorienting the PLP에서는 휴대전화 한 열에서 찾아야 하는 물건이 너무 멀다는 피드백에 두 열을 택했다. 전자는 글을 찾은 실험, 후자는 상품 탐색에서 세운 개선안이다. 어느 형식을 택하든 아래 후보를 먼저 찾을 때와 방금 바꾼 항목으로 돌아갈 때의 경로를 따로 본다.

## 첫인상과 사용 중인 모습

[van Schaik와 Ling의 실험 2 표 4](https://research.tees.ac.uk/ws/portalfiles/portal/6708847/93750.pdf#page=33)에는 학부생 115명이 참여했다. 목적을 안내받은 집단에서 500ms 동안 본 매력과 사용 후 고전미의 상관은 .18로 유의하지 않았고, 시간 제한 없이 본 뒤의 고전미와 사용 후 고전미의 상관은 .76이었다. 척도까지 바뀌었으므로 시간의 효과만 추정할 수 없다.

[Tuch·Roth 등의 실험 4.2절과 표 7](https://bpb-us-e1.wpmucdn.com/wp.wwu.edu/dist/8/2868/files/2018/04/Tuch-et-al-2012-Is-Beautiful-Usable-2don1em.pdf#page=10)은 80명을 상점 디자인과 탐색 사용성을 조합한 네 조건으로 나눴다. 사용성에 따라 사용 후 고전미가 4.2와 3.4로 갈렸다. 표현미의 차이는 유의하지 않았다. 이 실험과 다음 제작 과제는 제품도 평가자도 다르다.

**비교에 옮길 점**　큰 그림이 어느 상황에 쓰이는지, 그 뒤 실제 조작에서 초점이 필요한 곳과 잘 맞는지, 결과를 전달할 때도 읽히는지 분리한다. 과제의 정답을 보여 주기 전에 첫 장면을 본다. [이전 절차에서의 순서 쏠림](../position/results.md)을 고려해 한 안만 본 기록과 순서를 뒤집은 비교를 나눈다. AI 답변으로 사람의 취향이나 짧게 본 뒤의 기억을 측정하지 않는다.
