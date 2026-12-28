# 달아, 아직 안 자?

토끼·부엉이·고슴도치 중 누가 달을 찾아갈까. 친구와 선물을 하나씩 가리키면 두 손 사이의 물건이 바뀐다. 진행자는 아이가 불러 준 말을 적고 **함께 보기**로 마지막 한 장을 펼친다.

![고슴도치와 달이 꽃 한 송이를 함께 든 장면](flower.png)

| 친구와 선물을 고르기 | 완성한 두 줄을 읽기 | 직전 장면 확인하기 |
|---|---|---|
| ![토끼와 베개가 선택된 편집 화면](edit.png) | ![부엉이가 달에게 찻잔을 건네는 장면](owl.png) | ![직전 그림을 보면서 수정을 버릴지 고르는 화면](return.png) |

[Java 원본](MainActivity.java)은 Android 15, Java 17, 표준 View로 그린 앱이다. 그림은 캔버스에 직접 그린다. 외부 이미지나 폰트, 네트워크가 필요 없다. [0005 익명 비교](../../runs/0005/result.md)의 두 안을 본 뒤 별도로 다듬었다. 비교 당시에 없던 보정 기회와 추가 검사가 들어갔다.

## 그림을 함께 읽는 동안

- 두 줄의 그림 중 하나씩 고른다. 본문의 손은 베개 모서리, 찻잔 받침, 꽃줄기의 위치에 맞췄다. 베개를 받는 달은 눈을 감고, 찻잔과 꽃을 받을 때는 눈을 뜬다. 작은 그림과 큰 그림의 모양과 색을 맞췄다.
- 말풍선이나 연필을 눌러 말을 고친다. 빈 대사와 공백뿐인 대사는 완성할 수 없다. **함께 보기**에서 그림을 손가락으로 짚어도 편집 화면으로 돌아가지 않는다. [긴 대사](more.png)가 남아 있으면 **더 읽기**가 나타난다. 스크롤하거나 누르면 이어 읽을 수 있다.
- **함께 보기**를 누를 때마다 그 장이 직전 완성본을 교체한다. **장면 고치기**는 여기에서 시작한다. 초안과 직전 완성본만 들고 있고 별도 파일에 저장하지 않는다.
- Tab과 Shift+Tab은 그림, 입력란, 현재 사용 가능한 동작을 차례로 지난다. Enter로 선택한다. 입력란 안의 Enter는 줄바꿈이다. 가로가 넓어지면 삽화·대사 옆에 선택지를 놓는다.

## 지난 말을 다시 읽어 달라고 하면

|그림을 바꾼 뒤|말만 고친 뒤|
|---|---|
|![편집 중인 고슴도치와 꽃 아래에 작은 부엉이와 찻잔이 보인다](../../research/android/leaf/owl.png)|![내일 또 만나 아래에 아까 한 말과 좋은 꿈을 꾸렴이 함께 보인다](words.png)|

- 처음으로 함께 읽기 전에는 **처음 장면** 또는 **처음 대사**로 돌아간다. 한번 읽었으면 **아까 본 장** 또는 **아까 한 말**을 누른다. 수정한 내용은 남아 있다.
- 단추에 자리가 나면 직전 장의 두 그림을 보여 준다. 말만 다르면 짧은 지난 대사를 인용한다. 한 줄 전체가 안 들어가거나 줄바꿈 등이 있으면 대사를 생략한다. 작은 그림에 따로 초점을 둘 필요가 없다. 한 단추에서 상태 설명도 제공한다.
- **계속 쓰기**나 Esc를 누르면 조합 중이던 글자와 선택 범위가 있는 초안으로 돌아온다. **수정만 버리기**를 누르면 초안을 버리고 직전 장을 함께 읽는다. 열었던 자리를 다시 누르면 계속 쓸 수 있도록 두 단추를 나란히 뒀다.
- 넓은 창에서는 지난 장과 지금 쓰던 말을 나란히 본다. 그림이 작아지고 초안도 옆 사람에게 보인다. 완성한 한 장만 보여 줄 때는 함께 읽기 화면을 쓴다. [두 가지 목적과 연속 입력을 대조한 결과](../../research/android/again.md)에 확인 범위와 한계가 있다.

![왼쪽에는 부엉이와 찻잔이 있는 직전 장, 오른쪽에는 고슴도치와 꽃과 지금 쓰던 대사](compare.png)

## 짧은 화면에서 선물 고르기

![글자를 읽어 줄 질문과 선물 이름이 함께 보이는 360×564 본문](compact.png)

360×640 창에서 위아래 표시줄을 제외한 높이가 564px인 경우다. 선물을 스크롤 없이 가리킬 수 있도록 그림과 여백을 조정하고 이야기의 두 질문과 동작 버튼은 남겼다. 글자가 커지면 한 단어로 된 동물 이름에 옆 칸의 여유를 나눠 준다. 긴 글은 스크롤할 수 있다. [네 가지 시안과 키보드·표시줄 검증](../../research/android/moon.md)에서 실제 높이와 적용 범위를 확인할 수 있다.

## 가로 창에서 대사 이어 쓰기

![태블릿보다 작은 가로 창에서 대사를 보며 친구와 선물을 함께 고르는 모습](landscape.png)

높이 480dp 이하에서는 폭 560dp부터 왼쪽에 대사, 오른쪽에 그림 선택과 단추를 둔다. 위 그림은 640×320 창에 상하 표시줄 여백을 준 호스트 실행이다. 글자가 크면 선택지를 위로 밀어 읽는다. 키보드가 선택지를 가리면 잠시 숨긴다. 좁은 한 열에서 입력 한 줄까지 가릴 때는 키보드를 닫아 단추를 다시 볼 수 있다.

두 대사가 다 길면 비교 화면에서 Tab으로 읽을 쪽을 고르고 Page Down과 Page Up으로 움직인다. 같은 배치에서 화면이 다시 만들어졌을 때 어느 쪽을 읽던 중이었는지도 복원한다. [같은 꽃을 다시 누르고 한 낱말을 이어 쓰는 검사](../../research/android/place.md)에 창 크기와 확인 범위를 남겼다.

## Android 15 시험용 APK

[공개 API와 패키지 빌드](../../research/android/package.md)에 필요한 런타임을 준비한 후 아래 명령을 쓴다. APK는 로컬에만 생성하고, 실행할 때마다 다른 시험 서명을 사용한다. 생성한 파일은 기존 설치의 업데이트에 쓸 수 없다. 위 화면은 이 APK의 테마와 리소스를 불러와 호스트에서 실행한 결과다. 아래 아이콘은 APK에서 불러와 144·46픽셀로 그린 기본색과 두 단색 예시다.

![잠든 달과 모자](launcher.png)

```bash
bash research/env.sh android-setup
bash research/env.sh python3 -B -m research.android.package --setup examples/moonbook .local/book.apk
bash research/env.sh python3 -B -m research.cases.moon examples/moonbook/MainActivity.java .local/with-res book --resources .local/book.apk
bash research/env.sh python3 -B -m research.cases.moonbook .local/with-res --resources .local/book.apk
bash research/env.sh python3 -B -m research.cases.moon_repeat examples/moonbook/MainActivity.java .local/book.apk .local/again
```

## 기존 호스트 조건 재현하기

저장소의 `app/`에서 [Android 실행 환경](../../research/android/README.md)을 먼저 준비한다. 호스트에서 신뢰한 로컬 코드만 실행한다.

```bash
bash research/env.sh android-setup
bash research/env.sh python3 -B -m research.android.public_api --setup examples/moonbook/MainActivity.java
bash research/env.sh android examples/moonbook/MainActivity.java .local/book-start
bash research/env.sh python3 -B -m research.cases.moon examples/moonbook/MainActivity.java .local/book book
bash research/env.sh python3 -B -m research.cases.moonbook .local/book
```

- [공통 경로](../../research/cases/moon.py)에서 360×720과 760×640 각각 아홉 조합의 실제 선택·설명·삽화를 대조했다. 찻잔과 꽃을 차례로 확정한 뒤 매번 다음 수정을 버렸다. 두 번 모두 직전 완성본과 복귀한 PNG가 같았다. 큰 화면을 직접 열거나 좁은 창에서 넓힌 결과도 일치했다.
- [추가 검사](../../research/cases/moonbook.py)는 `--case correction`, `keyboard`, `enlarged`, `edge`, `longer`, `wrapping`으로 나눠 실행할 수 있다. 순서대로 확인 중 화면 재생성과 조합 복귀, 키보드로 고른 뒤 그림 짚기, 역방향 선택과 글자 1.7배, 마지막 줄의 경계, 320×568과 마지막 줄 복귀, 한국어 어절과 직접 넣은 개행을 확인한다. 두 명령을 모두 실행하면 기본 네 번과 추가 일곱 번의 독립 실행에서 164개 상태를 기록한다.
- **마지막 문장**. 패키지의 테마를 적용한 360×720 화면에서 아홉 줄을 다 읽고도 ‘더 읽기’가 보였다. 아래 여백 15px도 스크롤할 수 있었기 때문이다. 마지막 글자가 속한 줄의 아래쪽과 보이는 영역을 비교하도록 고쳤다. 높이 713px에서는 기준선이 보이지만 줄 아래가 잘려 단추가 남는다. 714px부터는 숨겨진다. 끝에 빈 줄과 공백을 붙여도 읽기 동작은 같고 편집 원문은 그대로다. 열한 줄로 늘리면 ‘더 읽기’에서 끝까지 갔다가 ‘맨 위로’로 돌아온다. 기존 호스트에서는 [앱 바 차이](../../research/android/package.md)로 같은 경계가 769px와 770px다. 이 숫자는 이번 글과 글꼴에서 얻은 결과다.
- **한국어 인쇄**. 360×720에서 독립 검토자가 쓴 문장 열 개 중 자동으로 두 줄이 된 일곱 개가 ‘내 / 가’, ‘잠 / 깐’처럼 끊겼다. [TextView의 어절 우선 줄바꿈](https://developer.android.com/reference/android/widget/TextView#setLineBreakWordStyle(int))과 [한국어 설정의 동작](https://developer.android.com/reference/android/graphics/text/LineBreakConfig#LINE_BREAK_WORD_STYLE_AUTO)을 확인했다. 같은 한국어 로캘과 글꼴에서 완성·확인 화면에 PHRASE만 적용한 경우 일곱 문장과 추가 두 문장 모두 공백에서 나뉘었다. 이모지, 빈 줄이 든 대사와 다시 연 편집 원문도 보존했다. 다른 언어와 폰트, 한 어절이 화면보다 긴 경우는 별도 확인한다.
- **복원과 초점**. 재생성과 크기 변경 뒤 [11, 7] 선택이 [7, 11]로 바뀌던 현상은 [별도 입력란 실험](../../research/android/README.md#선택-방향과-다음-교정)을 거쳐 복원 중 두 끝이 바뀐 시점에만 처리했다. 화면 전체가 키 입력 뒤 미세하게 어두워지는 현상은 [기본 초점 강조](https://developer.android.com/reference/android/view/View#setDefaultFocusHighlightEnabled(boolean))를 조작할 수 없는 바깥 프레임에서만 꺼서 고쳤다. 활성 버튼은 초점 테두리를 유지한다.

## 확인 범위

[공개 API 검사](../../research/android/README.md#공개-api와-호스트-전용-참조)에서 API 35로 Java 17 클래스 20개를 컴파일했다. Linux 호스트에서 Android 15와 소프트웨어 그래픽을 썼다. 360×640의 [Android 17 가상 기기](../../research/android/guest.md)에서는 설치·선택·시스템 뒤로 가기·영문 키보드로 줄바꿈과 붙여넣기를 확인했다. 같은 계열의 720×1280 기기에서 연속 입력을 확인했다. 640×360 기기에서 영문 키보드와 글꼴 최대 설정으로 두 칸 시안을 확인했다. 이후의 좁은 창과 초점 보정은 최종 APK를 빌드하고 호스트에서 확인했다. 그림을 읽은 검토는 AI의 관찰이다. 실제 단말과 손가락, 아이나 진행자의 선호, 화면 낭독, 한국어 소프트 키보드와 프로세스 종료 뒤 복원은 확인하지 않았다.
