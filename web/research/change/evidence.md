# 바꾸는 동안 어떤 표로 탈 수 있을까

2026-12-30 · 0006 뒤의 설계 연구. 먼저 볼 문제는 **아직 쓸 수 있는 결과와 지금 살펴보는 대안이 언제 갈리고 언제 다시 만나는가**다. 제작 스킬의 성적과 구분한다.

## 두 제품을 겹쳐 보는 이유

[마우스를 고르던 이용자](https://www.reddit.com/r/MouseReview/comments/16l4qci/comment/k105s9l/)는 모양을 겹쳐 보는 것이 도움이 됐고 3D가 도입돼도 평면 겹침을 남겨 달라고 했다. [실물의 기울기에 놀란 이용자](https://www.reddit.com/r/MouseReview/comments/1bxexqb/comment/kyd9f46/)는 뒤에서 봤다면 다른 제품을 샀을 것이라고 했다. 각각 비교 방향이 달라지는 이유를 설명해 준다. 당사자가 소개한 경험이며 직업을 확인하지 않았다. [개발자가 쓴 개편 목표](https://www.reddit.com/r/MouseReview/comments/16l4qci/the_goals_and_future_of_eloshapes_20/)와 이 두 반응은 구분한다. 전문가 심사, 현행판 전체에 대한 평판, 몇 명이나 같은 문제를 겪는지는 미확인이다.

**브라우저에서 한 일** [EloShapes의 두 마우스](https://www.eloshapes.com/mouse/compare?p=zowie-ec1-dw-vs.-razer-deathadder-v4-pro)를 1240×840에서 열어 왼쪽 제품을 오른쪽으로 옮겼다. [바뀐 주소](https://www.eloshapes.com/mouse/compare?p=razer-deathadder-v4-pro-vs.-zowie-ec1-dw)를 390×812의 새 창에서도 열고 두 값이 보일 때까지 표를 가로로 옮겼다.

| Razer 왼쪽 · Zowie 오른쪽 | Razer 56g | Zowie 63g |
| --- | --- | --- |
| 순서를 바꿔 온 창 | −11% | 기준 |
| 주소로 바로 연 창 | 기준 | +13% |
| 새 창에서 Zowie 머리글 선택 | −11% | 기준 |

두 계산 모두 맞다. 같은 주소와 같은 순서에서 회색 열이 달랐다. 좁은 화면에서 제품명과 두 무게가 함께 보이지만 행에 단위가 보이지 않았다. 주소가 비교 대상을 가리킬 때, 임시로 정한 기준까지 전달한다고 추정하면 틀린다.

[자전거 두 대](https://bikeinsights.com/compare?geometries=6984994b31cee8001b7b9bd6,68d53b1543a48c001a1340a0)는 순서를 바꾸면 왼쪽 차체 기준으로 다시 계산됐다. Surly Midnight Special 58과 Straggler 58의 Stack이 600과 610.6mm다. Reorder Right로 옮기면 +10.6이 −10.6mm가 된다. 새 주소로 들어와도 같았다. 세로로 휠을 굴리면 항목명 아래로 두 값과 차가 한 줄에 들어왔다. 같은 행에 스크립트로 `scrollIntoView({inline:'end'})`를 적용했더니 왼쪽이 잘렸다. 실제 세로 이동에서 같은 문제가 있다고 판정할 수 없다.

차이를 읽어야 할 때는 각 값을 같은 자리에서 대조한다. 기준이 위치인지 물건인지 의뢰에 맞춰 정한다. 흥미로운 큰 그림 하나로 비교에 필요한 모든 면이 전달된다고 가정하지 않는다.

## 원본을 잠깐 보거나 변경을 취소할 때

- [iPhone 사진 편집 · 필터 3~5단계](https://support.apple.com/ko-kr/guide/iphone/iphb08064d57/26/ios/26)에는 사진을 탭해 원본과 비교하기, ‘원본’을 골라 촬영 필터 제거하기, 완료 또는 변경 폐기가 따로 있다. 한 장을 직접 대조할 때는 긴 요약이 없어도 차이를 볼 수 있다. 기종·스타일 설정에 따라 필터 제공 조건이 다르다.
- [시스템 사진 선택기 · WWDC21, 5분 13초 부근](https://developer.apple.com/videos/play/wwdc2021/10046/?time=313)에서 미리 선택해 둔 1·2번 중 2번을 빼고 3번을 넣으면 완료는 1·3번이고 취소는 1·2번이다. 기존 선택의 식별자를 돌려받아도 이미지 자체가 새로 오지 않을 수 있다. 두 경우 모두 두 장이다. 웹에서 수량이 같은 두 결과를 만들고 사진과 이름까지 확인하기로 했다. 이 규칙은 앱이 이전 선택을 전달한 예에 한한다.
- [Apple의 앱 전환 설계 · WWDC18, 10분 38초 부근](https://developer.apple.com/videos/play/wwdc2018/803/?time=638)에서는 손을 멈추고 낮은 속도가 계속되길 기다리면 늦어져 가속도의 큰 변화를 이용했다고 설명한다. **의도가 드러나는 시점과 실행 시점**에 주목했다. 웹 목록에서 누른 뒤 밖으로 옮긴 경우와 그 자리에서 놓은 경우를 구분한다. [제본표에서 눌렀다 놓는 실험](../continuity/press/README.md)도 참고한다. iPhone의 동작 감지 방식을 웹에 권할 근거는 없다.
- [Word 댓글 개편 기록 · What we have heard와 2021-10-14 갱신](https://techcommunity.microsoft.com/blog/microsoft_365blog/introducing-modern-comments-in-microsoft-word/2263182)에서 팀은 점선이 없어지자 연결 대상을 찾기 어렵다는 의견을 소개하고 본문 강조를 손봤다고 밝혔다. [공식 사용 설명 · Two ways to view comments와 Posting comments](https://support.microsoft.com/en-us/word/using-modern-comments-in-word)의 목록과 연결된 본문, 게시 전 초안을 대조했다. 멀리 있는 요약에서 항목을 다시 찾을 때는 해당 자료의 어느 부분이 바뀌는지 읽어 본다. 강조색 하나의 효과나 개선 폭을 추정할 자료는 없다.

여기까지의 Apple과 Microsoft 사례는 공개 문서·발표와 그 안의 예시다. 해당 앱을 직접 조작한 결과와 구분한다. 웹에 옮길 확인 절차는 연구자의 판단이다.

## 방향키, Enter, 화면이 안정된 뒤

[Google Cloud 계산기](https://cloud.google.com/products/calculator)에서 Cloud Storage를 추가했다. 공개 계산기의 기본 예시인 Iowa 5,000 GiB로 창을 줄였다. 390px에서 문서 폭은 1,080px이었다.

1. 목록을 열고 기다렸다가 ↓를 누르면 Nearline에 굵은 테두리가 오고 Standard는 옅은 바탕과 입력칸에 남았다. Esc를 누르면 Standard였다.
2. 다시 열고 ↓, Enter를 눌렀다. Nearline으로 바뀐 직후 문서에 남은 금액은 $99.90이었다. 잠시 후 $50.00이 됐다. 비용 패널은 오른쪽으로 옮겨 확인했다. 이름과 금액을 한눈에 봤다는 뜻은 아니다.
3. 클릭 직후 대기 없이 ↓를 보낸 별도 시도에서는 두 번 모두 첫 행에 머물렀다. 다음 Enter도 Standard였다. 같은 명령 목록이 같은 조작에 성공했다는 보장이 없다.

[영화관 시간표](https://princecharlescinema.com/next-7-days/)에는 2026년 12월 31일 같은 제목과 35mm 표시가 세 번 보였다. [작품 상세](https://princecharlescinema.com/film/114334/when-harry-met-sally/)는 공유하고 예약 시각이 달랐다. 별도 관찰자가 320과 390px에서 16시 15분 회차의 제목과 시각을 Tab으로 오갔다. 제목으로 상세를 거쳐 뒤로 가니 같은 행이 보였지만 다음 Tab은 본문 건너뛰기로 갔다. 문서 이동의 일반 동작일 수 있다. 회차를 바꾼 적 없는 상세 탐색을 예약 변경으로 세지 않는다.

이 관찰은 데스크톱 Playwright Chromium의 AI 조작이다. 마우스·자전거·계산기는 서로 다른 두 실행에서 핵심 변화를 대조했다. 영화관은 1회 독립 조사와 공개 시간표 대조다. 예시 가격과 편성은 달라질 수 있다. 서비스에 로그인하거나 예약·공유를 진행하지 않았다. 실기기와 실제 방문객 평가는 미확인이다.

## 바꿀 제작 지침과 시험

[0006 초안](../../runs/0006/frozen/draft/web-craft/SKILL.md)은 가리킨 것과 실제 쓸 것을 나누고, 복귀한 뒤 선택·설명·결과를 대조한다. [즉시 반영하는 수령증](../at-use/benchmark.md#L20-L22)에서는 사용자가 원한 변경이 빠져도 표시와 파일이 서로 맞았다. 적용을 따로 누른다면 새 선택과 기존 표가 잠시 달라야 자연스럽다.

- [Anthropic frontend-design의 첫 장면](https://github.com/anthropics/skills/blob/719bc4d770751e89b8937629f83a2f87bcdef070/skills/frontend-design/SKILL.md#L13-L17)에서 제품에 고유한 소재를 활용하는 접근을 참고했다. 배편을 고를 때 배 그림은 어떤 서비스인지 전한다. 같은 배가 여러 번 떠난다면 시각과 선착장까지 함께 설계해야 한다.
- [pascalorg의 낙관적 갱신 예시](https://github.com/pascalorg/skills/blob/7be87e9292e12fe412d1eb8582fd95fdbd151325/web-design/SKILL.md#L1503-L1527)와 [Impeccable의 동시 조작·중단 대응](https://github.com/pbakaus/impeccable/blob/98b3a9d307d5e2477bac5fba66b557c8728bf3ad/.agents/skills/impeccable/reference/harden.md#L218-L235)은 보낸 요청에 대한 빠른 표시와 복구를 다룬다. 아직 변경을 요청하기 전의 탑승권을 언제 바꿀지는 별도로 결정해야 한다.

**예비 제작**은 배편을 바꾸는 작은 웹 서비스다. 요금과 인원은 같고 출발지나 시각이 다르다. 화면에 들어올 때의 큰 인상과 바꿀 때의 정보 순서를 나눠 비교한다. 현재 표와 후보를 구별하고, 다른 설명을 보고 돌아온 뒤 변경을 버릴 때와 적용할 때 실제로 받은 표를 확인한다. 일부러 낡은 값이나 잘못된 시점을 넣어 평가 방법이 알아채는지 먼저 본다. 이 자료를 다음 정식 비교 과제로 다시 쓰지 않는다.
