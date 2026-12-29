# 그림이 바뀔 때 도구가 따라갈 곳

2026-12-29 UTC. [실제 웹 도구](field.md)에서 본 두 선택지, 즉 편집할 대상 근처에 도구를 둘지 매번 같은 곳에 둘지에 대해 제품의 사용법과 제작 과정에서 단서를 찾았다. 아래에서 **원본을 잠깐 보는 일**, **수정할 대상을 바꾸는 일**, **수정을 받아들이는 일**을 나눈다.

## iPhone의 사진 편집

[iOS 26 사용 설명서](https://support.apple.com/guide/iphone/edit-photos-and-videos-iphb08064d57/26/ios/26)의 정지 화면 세 장을 각각 열었다. 맨 위에는 Cancel과 Done, 그 아랫줄에는 작업 이름이 있다. 사진 아래의 도구는 두 층이다. 큰 사진 안쪽 맨 아래에는 지금 고른 효과가 적혀 있다.

- [빛과 색](https://help.apple.com/assets/69F8EBBDF3B89A4F6E0C704C/69F8EBC43862495245036393/en_US/9bf2e9c387e20abd1b3a28e32109e982.png)은 체스 사진과 BRILLIANCE, 가운데 원의 64와 주황 테두리 일부가 한눈에 들어온다. 4~6단계에서는 눈금으로 조절하고 단추 테두리로 변경량을 보며 **단추**를 눌러 원본과 비교한다.
- [스타일](https://help.apple.com/assets/69F8EBBDF3B89A4F6E0C704C/69F8EBC43862495245036393/en_US/4b11bc5a851230dbcbe7ce233641c778.png)은 붉은 옷의 인물 위에 DRAMATIC이 있다. 아래 썸네일 사이에 조절할 색 격자가 펼쳐져 있다. 스타일 3단계는 색·톤을 바꾸다가 사진을 눌러 조절을 마치는 경우를 다룬다.
- [필터](https://help.apple.com/assets/69F8EBBDF3B89A4F6E0C704C/69F8EBC43862495245036393/en_US/7522d72fcb8fff6551ce1815e76eff52.png)는 두 사람 아래 DRAMATIC WARM, 그 밑에 흰 테두리로 고른 작은 사진과 강도 눈금이 있다. 필터 3~5단계에서 비교할 때는 **사진**을 누른다. 촬영할 때 쓴 필터까지 제거하는 Original 선택과 Done으로 저장하는 동작은 따로 있다.

세 장은 피사체가 다르다. 같은 작업을 이어서 촬영한 자료가 아니다. 실제 기기를 조작하지 않았으므로 탭 유지 시간과 전환 중 배치를 추정하지 않았다. 기종과 촬영 설정에도 제약이 있다. 웹에서 사진을 누르는 동작을 가져오기에 앞서 그 자리에 이미 확대·자르기 등의 동작이 있는지 확인한다. 방금 바꾼 이름이나 값이 그림을 보고 판단할 부분을 덮지 않는지도 본다.

## Apple의 설계 비평과 움직이는 시연물

[WWDC16의 두 iWork 디자이너](https://developer.apple.com/videos/play/wwdc2016/805/?time=34)가 Keynote에서 가상의 구내식당 주문 앱을 만들었다. 발표의 두 대목에서 시안을 제외한 이유를 추적했다.

| 대목 | 제외하거나 다시 본 시안 | 판단에 쓴 차이 |
| --- | --- | --- |
| [메뉴를 고르는 장면](https://developer.apple.com/videos/play/wwdc2016/805/?time=1773) | 이름이 잘린 F, 음식이 덜 보인 I, 큰 사진을 한 장씩 넘기는 L | 음식이 무엇인지, 먹고 싶은 모습인지, 열두 개 이상을 어떻게 볼지. 뒤이어 작은 그림과 큰 그림을 섞은 H에서는 특정 메뉴만 권하는 듯한 위계도 문제로 봤다. |
| [주문하는 장면](https://developer.apple.com/videos/play/wwdc2016/805/?time=2168) | 배송 시각·장소를 손볼 틈 없이 결제하는 안과 [별도 장바구니](https://developer.apple.com/videos/play/wwdc2016/805/?time=2260)를 거치는 안 | 메뉴를 남기고 아래에 주문을 붙인 뒤 세부 변경은 펼칠 수 있게 했다. 단계 수가 같아도 발제자에게 짧게 느껴졌다. 실제 판매·소요 시간 자료는 없다. |

[WWDC18의 FaceTime 예시](https://developer.apple.com/videos/play/wwdc2018/803/?time=2515)에서는 가장 가까운 모서리를 택하는 동작이 짧은 튕기기에서 제자리로 돌아갔다. [속도와 감속률로 예상 위치를 구한 시연](https://developer.apple.com/videos/play/wwdc2018/803/?time=2715)에서는 손을 놓기 전에 어느 쪽으로 움직였는지까지 결과를 좌우했다. 직접 옮기는 영상 창을 다룬 사례다. 자동으로 움직이는 편집 도구의 위치를 이 공식으로 정할 근거는 없다. 웹 검증에는 같은 끝점이라도 도달한 과정을 나눠 보는 방법을 썼다.

## Microsoft의 고정 도구와 처음 쓸 때의 기본값

- [Power BI의 편집 방식에 대한 fsim과 RosieL의 대화](https://community.fabric.microsoft.com/discussions/power-bi-designer/share-your-thoughts-on-the-new-on-object-interaction-feature-preview/3129213/replies/3150864)에서 한 사용자는 차트마다 단추를 새로 찾아야 한다고 썼고 팀은 다시 패널에 붙이는 선택지를 검토한다고 답했다. 검색에 수록된 두 답변을 확인했다. 해당 사용자의 경험으로 빈도를 짐작할 수 없다.
- [Power BI 2023년 12월 변경 내역의 On-object interaction updates](https://community.fabric.microsoft.com/blog/fbc_pbiupdatesblog/power-bi-december-2023-feature-summary/5174590)는 미리보기를 쓰던 사용자가 새 구성을 택하면 오른쪽에 만들기와 데이터가 펼쳐지고, 기존 구성을 유지할 수도 있다고 설명한다. 한 사람이 남긴 댓글을 기능 변경의 원인으로 특정하지 않았다.
- [Microsoft Design의 Azure 홈 개편기](https://microsoft.design/articles/a-cloud-for-everyone/)에서 첫 화면을 단순화한 절과 그다음 두 절을 봤다. 개인화 요청에 비해 직접 설정하는 사람이 적어 최근 쓰는 서비스에 따라 목록을 조정했다. 첫 방문 때 25% 넘게 줄인 것은 **클릭할 수 있는 대상 수**다. 탐색 경로를 정할 때 이용 기록·집단 면담·제품 지식·사용성 연구를 함께 사용했다. Power BI에서도 같은 검증을 거쳤는지는 모른다.

## 문서의 처음과 화면의 처음

[WordPress 편집기의 Block toolbar](https://wordpress.org/documentation/article/work-with-blocks/)는 선택한 블록에 따라 도구가 달라진다. [Gutenberg 변경 33981의 설명](https://github.com/WordPress/gutenberg/pull/33981)은 위로 스크롤한 중간 블록과 문서 첫 블록을 구분한다. 첫 블록은 스크롤을 아무리 해도 그 위에 도구를 둘 공간이 없을 수 있다. 이때만 아래로 옮기는 안을 제안했다. [재발 보고 41575](https://github.com/WordPress/gutenberg/issues/41575)와 [수정 42887의 시험](https://github.com/WordPress/gutenberg/pull/42887)은 스크롤할 수 있을 만큼 긴 문서에서 **첫 블록**을 선택한다. 당시 재현법이다. 이 연구에서 현행 편집기를 실행하지는 않았다.

## 엽서 편집에서 바꾼 일

[일요인쇄소](../continuity/studio.md)는 그림과 받는 이름을 이어서 바꾼다. 한 장 안에서는 큰 그림과 옆의 도장 중 어느 쪽을 누르든 같은 종이만 뒤집힌다. 다른 그림 선택, 사람 교체, 선택표 확인은 별개다. 확인할 때 원래 크기와 통일감을 지키는 한 장 안, 두 사람 것을 함께 대조할 수 있는 두 장 안을 따로 만들었다.

[252개 경로](../continuity/turn.md)에서 처음 Tab 두 번으로 도착했을 때와 그림을 바꾼 뒤 Tab 한 번으로 도착했을 때를 나눴다. 확인을 닫았을 때 앞면이 온전히 보이는 경우는 한 장 84/84, 두 장 54/84였다. 두 장을 함께 읽을 수 있었던 것은 후자뿐이다. 그 비용을 같은 시점의 같은 수치 하나로 합치지 않았다. 한편 폭이 바뀌어도 다음 키가 바꿀 대상과 이름까지 보이는지, 사용자가 손으로 화면을 옮긴 경우에 도구 쪽으로 되돌아가지 않는지도 [별도 시험](../../tests/turn.test.mjs)한다. 공개 자료에서 관찰한 방법을 이 문제에 옮긴 것이며 제품 사이 우열이나 스킬 효과의 근거로 쓰지 않는다.
