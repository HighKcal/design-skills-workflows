# 별밤극장 · 가상 교육 자료

한국어로 만드는 가상 영화관 안내다. 실제로 예매를 받는 곳은 아니다. 3월 8일 19시 상영 한 회의 좌석을 18시 30분에 확인했다. 앞의 스크린 쪽부터 A~H열이고 각 열의 좌석 번호는 왼쪽부터 1~12까지다. 모든 열에서 6번과 7번 사이에 관객이 지나는 통로가 있다.

[목록](available.csv)에 적힌 번호만 비어 있다. 나머지는 이미 예매했다. 한 줄에 바로 붙어 있는 자리끼리 나란히 앉는다. 통로 건너편은 번호가 이어져도 떨어져 앉는다. 같은 열의 끝에서 다음 열 처음으로 이어 앉을 수도 없다. 자리를 옮기거나 예매한 사람에게 비워 달라고 부탁하지 않는다.

손님 세 명이 나란히 앉고 싶어 한다. 직원은 세 자리가 어디인지 찾고, 손님이 다른 수의 일행과 어느 자리를 말해도 비었는지 확인해야 한다. 이 숫자와 영화관은 새로 만든 예시다.

[앞에서 바라본 세 자리](seats.png)는 AI로 만든 가상 그림이다. 실제 자리의 배치와 번호는 목록과 이 글을 따른다.

## 1분 뒤

두 화면을 바꿔 끼우는 실습에서는 18시 31분에 F4가 팔리고 D8 예약이 취소됐다고 가정한다. 나머지 자리는 그대로다. 이 변형은 [매표소 화면 제작 코드](../boxoffice.mjs)의 `1831` 인자로 선택한다. 예매 시스템과 연동하지 않는다.

## 원화

2026-12-28 내장 ImageGen으로 만든 [빨간 세 자리](seats.png). 1672 × 941 PNG 원본을 PowerPoint에서 자른다. 3장의 통로는 그림 두 개 사이에 남긴 슬라이드 바탕이다. 사람의 실루엣과 의자의 천은 원화에 그려져 있다. 자리 번호와 ‘통로’는 슬라이드 위에서 따로 고친다. 원본을 바꾸면 등받이와 글자 중심을 다시 맞춘다.

`transparent_background=false`. SHA-256 `53b9fb2e1449d8ffd9fe5134dcf02ba4e3e7d58216e538c89f9c934ba0ac133d`. 같은 문구를 다시 보내도 같은 그림이 생기리라는 보장은 없다.

```text
Use case: stylized-concept. A striking original art-house film festival key image about the last three seats together. Horizontal landscape 16:9, full-bleed single image, NO text. Seen from the screen looking straight out into a dark, steeply raked vintage movie theatre with a mesmerising regular field of burgundy, black and dark plum seat backs and indistinct people in very dark silhouette. In ONE row very near the center are exactly THREE adjoining EMPTY, fully legible, brilliant vermilion red folded-up velvet cinema seats side by side sharing armrests. They are the only bright objects in the room. All three are identical and occupy about 55 percent of the width as a group. Make the seated silhouettes around them palpable; other seats are occupied. The tops of the three unoccupied backrests are roughly 41 percent down the frame and they extend almost to the bottom third. The three seats should glow with deep orange light, with visible upholstered ribs in the red ink. A cropped closely spaced row of black silhouettes occupies the foreground below. The background rows disappear into dark ink and the top 24% of the frame is very quiet almost-black dark aubergine negative space, no objects close to us at the top.

Art direction: a stunning collectible vintage limited-edition hand screenprinted art poster for a Korean repertory cinema, graphic geometry punctuated by a few irregular human profiles, meticulous drypoint hatch, hand-cut sharp silhouettes, tactile flecks and slight print misregistration, dense near-black ink, dried-blood burgundy, brilliant persimmon and a few hot peach highlights. Exquisite bold graphic impact even as a thumbnail, elegantly spare; the projection light comes from us. Not photographic, no shading gradients, no digital vector gloss. The three seats are the story. No extra empty seats, no fourth bright seat, no heads IN the three red seats, no aisle splitting them up. No wall art, screen, signs, exit lights, signs on seat backs, typography, letters, numbers, marks, logos, borders or graphic captions.
```
