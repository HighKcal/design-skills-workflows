# 같은 자료로 다른 질문에 답하기

2026-12-29 UTC. [6회차 제작 지침](../../runs/0006/frozen/draft/web-craft/SKILL.md)은 시선의 순서가 다른 두 배치를 그리고 조작으로 이어지는 쪽을 고르게 했다. 좌우를 맞바꾼 두 안에서도, 제품 구경이 목적인데 조작판부터 커지는 안에서도 이 지시를 따를 수 있다.

다음 실험에서는 **앞에 꺼내 놓은 것 덕에 먼저 답할 수 있는 질문이 무엇이며, 대신 무엇이 밀려나는가**를 본다. 완성도와 사용 결과는 남겨 두고 시안끼리 얼마나 달라 보이는지를 채택 조건으로 삼지 않는다.

## 같은 일도 목적에 따라 먼저 볼 곳이 다르다

| 제작팀이 공개한 예시 | 직접 확인한 구성 | 달리 시험할 일 |
| --- | --- | --- |
| Impeccable의 [기존 제품에서 구조 고르기](https://impeccable.style/docs/new-work/#when-the-visual-system-is-already-established) | [Relay 설계도](https://impeccable.style/images/docs/new-work/02-structures.png)의 왼쪽은 분류와 연속된 행, 가운데는 검색과 연결 상태판, 오른쪽은 처리 순서와 단계별 상세다. | 이름으로 한 개 찾기, 빈 곳 훑기, 한 단계에서 무엇이 연결되는지 찾기는 각기 어느 배치가 잘 드러내는가? |
| 같은 팀의 [식당 첫 화면 의뢰](https://impeccable.style/gallery/#03-italian-restaurant) | 1440×1080의 세 예시가 [영업표와 예약 전화 사이의 삽화](https://impeccable.style/gallery/assets/95e472135260c675.webp), [오늘 저녁과 주간 시간표](https://impeccable.style/gallery/assets/3dcede2c5849b9ec.webp), [항구 지도와 식당 위치](https://impeccable.style/gallery/assets/eeee378ff2395aa8.webp)를 각각 앞세웠다. | 위치를 기억하게 할 수 있어도 세 번째 화면에는 주간표가 안 보인다. 의뢰에 적힌 것은 휴대폰에서 메뉴와 시간을 찾는 일이다. 좁은 창에서 직접 조작해야 확인할 수 있다. |
| OpenAI의 [소개와 업무 화면에 다른 지시를 주는 예](https://developers.openai.com/blog/designing-delightful-frontends-with-gpt-5-4#bringing-it-all-together-with-the-frontend-skill) | Landing Pages는 시각 소재를 가로로 가득 쓰는 안을 기본으로 제시한다. [이발소](https://developers.openai.com/images/blog/designing-delightful-frontends-with-gpt-5-4/landing-barber-poster.webp)와 [정원](https://developers.openai.com/images/blog/designing-delightful-frontends-with-gpt-5-4/landing-garden-poster.webp)은 왼쪽 큰 제목과 그 밑의 단추가 공통이다. [운영 화면](https://developers.openai.com/images/blog/designing-delightful-frontends-with-gpt-5-4/dash1-poster.webp)은 지표와 일정을 보인다. | 넓은 사진과 글자가 잘 어울리는 경우도 있다. 소재를 바꿨을 때 글자와 겹치면 안 될 곳도 달라지는가? 같은 구조를 다시 써야 할 이유도 설명할 수 있는가? |
| Anthropic의 [관리 화면 예시 3](https://claude.com/resources/articles/improving-frontend-design-through-skills#prompting-for-better-frontend-output) | [기본 그림](https://assets.claude.com/94101c4bbc2457c4a1bdcb2423243e568e8fc2c5.png)은 1600×858, [다른 그림](https://assets.claude.com/6161fc3a14335a4aa90d96d62ee4682637837ff1.png)은 1600×912다. 뒤쪽에는 집계 네 칸이 있고 같은 위쪽 858px 안에서 본문 행은 8개에서 5개로 줄었다. | 전체 현황과 여러 계정의 대조를 나눠 본다. 표 데이터와 필터까지 달라져 한 요소의 인과 효과나 사용 시간은 알 수 없다. |

독립 조사자가 먼저 읽었고 총괄도 공식 페이지와 그림 아홉 장을 대조했다. 제작팀이 고른 정지 화면이다. 여기서는 게시된 지시와 결과를 비교했다. 같은 모델로 다시 생성하거나 예시 사이트의 동작을 검증하지는 않았다.

## 여러 안을 만드는 것만으로는 부족했다

- Impeccable의 2026년 7월 [탐색 기록 1](https://impeccable.style/research/#finding-1)에서 35개 구상 중 30개는 요청 한 건을 시간축에 펼쳤다. [선택 방식을 비교한 대목](https://impeccable.style/research/#finding-3)에서는 30묶음 중 27번 첫 후보가 골라졌다. [6·7번](https://impeccable.style/research/#finding-6)은 텔레텍스트를 연상시키는 디테일 밑에 평범한 홍보용 격자가 남은 사례, 제작자가 직접 평을 쓰는 단계를 없앤 과정과 완성 후 검토를 설명한다. 사람 평가는 해당 프로젝트 디자인 책임자가 맡았고 별도 자동 비교는 사진 순서를 바꿔 진행했다. 의사결정에 직접 도움이 되는 작은 시안을 먼저 만들고 제작자의 서면 자가평가를 늘리지 않는 근거로 쓴다.
- [Design Creativity Bench 표 3](https://arxiv.org/html/2610.11539v2#S3.T3)은 한 모델에 화면 유형과 목표를 유지하고 업종과 내용을 달리한 요청을 줬다. 모델마다 80쌍을 비교했다. 서로 다른 모델에 같은 요청을 주는 [표 2](https://arxiv.org/html/2610.11539v2#S3.T2)와 다른 질문이다. [한계](https://arxiv.org/html/2610.11539v2#S4)에서 밝혔듯 여러 디자이너의 참조 재구성을 한 디자이너가 서로 다른 의뢰에 대응한 결과로 볼 수 없다. 우리도 같은 제품에서 먼저 할 일만 달라진 경우와, 다른 제품에서 같은 일을 하는 경우를 분리한다.
- [GOV.UK의 표현 강도](https://brand.design-system.service.gov.uk/introduction/#a-brand-that-can-inform-and-inspire)는 웹에서 정보 찾기와 과제 완수에 무게를 둔다. 별개인 [2025년 주제 페이지 연구](https://insidegovuk.blog.gov.uk/2025/01/31/rolling-out-simpler-ways-to-navigate-gov-uks-topic-pages/)는 격자와 목록을 비교했다. 제작팀은 목록에서 체류가 더 짧고 클릭률이 조금 높았다고 보고했다. 별도 사용성 관찰에서는 사람들이 과제에 해당하는 단어부터 찾기도 했다. 익숙한 목록을 유지할 이유다. 브랜드 개정에 따른 효과나 모든 목록의 우위로 해석하지 않는다.

## 색유리 작업대에서 대조할 판단

- **보고 싶은 물건**이 앞에 올 때는 창에 걸린 형태에서 어디가 이어지고 빛이 어떻게 달라지는지, 작은 창에서도 큰 윤곽과 유리 접점이 보이는지를 먼저 본다. 뒤에 밀린 색·위치 대조와 다음 조작이 어디 있는지도 확인한다.
- **바꾸려는 조각**이 앞에 올 때는 어떤 조각을 고른 상태이고 어느 색이 어디에 들어가는지, 확인하고 돌아오면 다음으로 바꿀 곳이 보이는지 먼저 확인한다. 같은 배율과 색을 유지하는 안이 유리할 수 있다. 전체가 인상에 남을 기회를 잃는지도 따로 살핀다.
- 두 장에서 색과 글꼴만 바뀌었다면 각 안에서 한 번에 할 수 있는 판단이 어떻게 다른지 확인한다. 차이가 없다면 다른 구도를 시도하거나 기존 구조가 적합한 이유를 찾는다. 같은 팔레트를 써도 마지막 조각이 달라지는 두 작업을 만든다. 실제 편집, 복귀와 [취소 후 다시 실행](canvas.md), 내보낸 결과까지 확인한다.

새 제작 지침의 채택 여부는 이 작업에 쓰지 않은 과제에서 판단한다.
