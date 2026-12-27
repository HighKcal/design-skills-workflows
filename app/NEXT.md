# 앱 디자인 연구 인수인계

2026-12-27 11:00 UTC · `app/` · 0005 making · 기준은 제작 스킬 미사용

- 첫 후보는 [0001 모바일 웹](runs/0001/result.md)과 [0002 GTK](runs/0002/result.md), 두 번째 후보는 [0003 Qt](runs/0003/result.md)와 [0004 모바일 사전](runs/0004/result.md)에서 평가가 갈렸다. 미채택 후보끼리 새 기준을 만들지 않는다. 별도 예제 [겹길](examples/gyeopgil/README.md) `d6cd5b6`, [달꽃 퀼트](examples/dalkkot/README.md) `a0b17d2`, [항구의 모양](examples/harbor/README.md) `473cb75`는 원격에 반영했다. 승패에 합산하지 않는다.
- 0004 양쪽의 기본 경로는 두 엔진과 두 주소에서 각각 10단계가 동작했다. A는 손님용 사전과 단추의 의미, B는 복귀 단서와 선택 방향 보존이 좋았다. 320폭 WebKit의 Tab 복귀를 별도 캡처했다. Chromium 파일의 간헐적 재로드 누락은 [최소 예제](research/README.md)에서도 관찰해 `b73cce1`로 반영했다. 근본 원인은 미확인이다.
- [Android 환경](research/android/README.md) `e4e1481`, 가려진 마지막 줄을 위한 검사와 자료 `48f7356`도 반영했다. [호출 설명 분류](research/routing/README.md)는 두 후보가 같았다. 실제 자동 호출·기기·사람 선호는 미검증이다.
- 0004 비교 원본과 검토는 `a266ee0`으로 반영했다. 종료 뒤 새 AI 두 명이 [반대 순서로 검토](research/order.md)해 각각 A를 택했다. 별개 Android 교정의 잘린 줄과 동일 장면도 모두 구별했다. 다음 비교부터 두 제시 순서 관찰을 따로 기록한다.
- 절차 v2.3과 교정은 `35aae15`로 반영했다. [한집 한말](examples/housewords/README.md)은 한 건은 직접 복귀하고 여러 초안은 자료를 열기 전에 집을 고른다. 별도 검토에서 발견한 확대 시 초점 이탈, 저장 안내 중복, 발행 직후 항목 위치도 수정했다. 42개 Node, 12개 Python, 10개 Qt, 3개 Android 검사가 통과했다. 네 비교의 원본과 기록을 대조했다. 실기 키보드와 동시 쓰기 원자성은 미검증이다.
- 한집 한말은 `3c4979d`로 반영했다. [세 번째 후보](research/iterations.md) 지문 `f862667f2d32774efcc61d3c6ca8faeb0aae852d9deaf502b48c9098d373445d`를 고정했다. 형식 검증과 브라우저 도구 6건 통과. `.local/compose-host/`에서 Compose 데스크톱의 한글·터치·키보드 첫 실행을 확인해 재현성을 점검 중이다.
- 세 번째 후보는 `5873ac0`으로 반영했고 독립 Android 과제 지문을 확인한 뒤 0005를 시작했다. `runs/0005/frozen/` 동결본을 변경하지 않는다. `.local/quince5`와 `.local/tamarind5`에서 독립 제작 중이다. 제출 보관본과 두 흐름을 확인한 뒤 공통 경로를 실행하고 익명화한다. 공개 저장소에 비공개 계획과 임시 자료를 넣지 않는다.
- 다음 Qt 기존 앱 자료는 아직 열지 않았다. `.local/loess6/request.md` `8a78f8907f50ebaeac4b5119c145b74dd2d9f6577ac7dfd3083acb15aab86279`, 기존 Main.qml `61f512fbcf970ba8d8532809128fdedc9127a7a22e054a6dcd7620338e6882e5`.
- 재개 시 공통 규칙과 앱 지시문, 앱 Git 변경, `python3 -B lab.py status`와 최근 회차 실제 파일을 대조한다. 진행 중인 입력은 바꾸지 않는다.
- 11:10 UTC. Android 판독 도구는 `f97e665`로 반영했다. 두 제작자가 두 작동 흐름과 최초 제출을 보존했다. 별도 [Compose JVM](research/compose/README.md)은 독립 설치와 4개 검사, 두 JVM 각 13장 일치. 너비 초과와 말줄임 표시의 오판 두 가지도 보존했다. 0005는 아직 making이며 둘의 delivery를 대조한 뒤 전용 실행과 익명 검토를 진행한다.
