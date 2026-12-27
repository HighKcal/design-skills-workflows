# 인화 봉투

같은 사진의 다른 인화본을 구별해 최대 세 장을 고른다. 사진을 누르면 크게 보고 **＋**로 담는다. 체크 표시를 누르면 뺀다. 세 장을 채운 뒤 다른 장을 고르면 바꿀 사진을 묻는다. 확정한 뒤에도 수정할 수 있다. 주문을 전송하지 않는다.

| 처음과 끝만 보인 시안 | 다른 부분을 보인 최종안 | 교체 뒤 확정 |
|---|---|---|
| ![골목 사진 두 장의 설명이 같다](ends.png) | ![청리역 첫차와 막차, 골목 북쪽과 남쪽, 노을 07과 08](roll.png) | ![첫차와 막차, 08의 전체 이름](sealed.png) |

## 사진을 열기 전에 보이는 차이

[여섯 파일명](../../research/names/prints.json)의 세 장면을 Canvas로 그렸다. 한 쌍은 같은 그림을 쓴다. 사진 순서, 조작부와 상세 화면을 고정하고 사진 밑 두 줄만 바꿨다.

- 첫 시안은 밑줄로 구분한 처음과 마지막 부분을 썼다. 첫차와 막차, 07과 08은 보이지만 골목 두 장의 이름은 모두 `202612_…`와 `…_16x20.tif`로 보였다.
- [최종안](MainActivity.java)의 `Caption`은 토막 수가 같고 확장자를 제외한 절반 이상의 위치가 같은 이름끼리 비교한다. 짧은 공통 제목 아래에 다른 부분을 굵게 표시한다. 요약이 겹치거나 구성하기 어려우면 원문으로 돌아간다. [세 장을 고른 상태](three.png)에서도 여섯 단서가 남는다.
- 촬영월이나 규격을 비교하려면 위쪽 **파일명**으로 바꾼다. 구분자나 자료가 바뀌면 새 분류가 생기거나 제목이 길어질 수 있다. 이 규칙은 예제의 구조화된 이름에 맞췄다. [Qt에서 같은 이름을 줄인 대조](../../research/names/README.md)도 참고한다.

## Android 15 시험용 APK와 조작 검증

`app/`에서 [로컬 패키지 환경](../../research/android/package.md)을 처음 준비할 때만 앞의 두 명령을 실행한다. 빌드에는 새 출력 경로가 필요하다. 시험용 서명 키는 매번 바뀐다.

```bash
bash research/env.sh android-setup
bash research/env.sh python3 -B -m research.android.package --setup
bash research/env.sh python3 -B -m research.android.package examples/printroom .local/printroom.apk
bash research/env.sh android examples/printroom/MainActivity.java .local/printroom-views --size 360 760 --resources .local/printroom.apk --actions examples/printroom/actions.json
python3 -B -m research.cases.printroom .local/printroom-views
```

- 두 시안에서 각 5장을 대조했다. [최종 경로](actions.json)는 빈 봉투, 선택과 해제, 원문, 교체 취소·실행, Activity 재생성, 확정과 편집을 거친다. [검사기](../../research/cases/printroom.py)는 각 단계에서 선택과 파일명을 대조한다.
- 360×760과 680×500, mdpi에서 여섯 단서가 모두 보였다. 글자 1.7배에서는 한 열이며 스크롤해야 한다. API 35용 APK의 DEX와 v3 서명을 검사했다. Robolectric에서 직접 컴파일한 Java를 실행했다. 패키지 리소스를 적용한 19장과 처음의 19장이 일치했다.
- 실제 기기 설치와 터치, TalkBack, 사용자의 판독 속도, 강제 종료 뒤 영구 보관은 미검증이다. 개인 사진이나 네트워크를 사용하지 않는다.
