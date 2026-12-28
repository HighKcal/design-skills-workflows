# 글은 남았는데 아까 누른 꽃은 어디에 있나

아이에게 지난 장의 말을 읽어 주고 하던 일을 이어 간다. [앞선 검증](again.md)에서는 지난 장을 여는 단추와 다음 화면의 버리기를 구분했다. 이번에는 돌아온 뒤 **바로 전의 꽃을 다시 가리키고 한 낱말을 덧붙였다.**

|꽃을 고른 직후|이전 앱에서 돌아온 뒤|수정 시안에서 돌아온 뒤|
|---|---|---|
|![마지막 줄이 위에 있고 꽃이 완전히 보인다](moon/choosing.png)|![입력란이 내려오면서 고슴도치가 원래 꽃이 있던 자리로 이동했다](moon/shifted.png)|![마지막 줄과 꽃이 함께 원위치에 있다](moon/resumed.png)|

[이전 버전](https://github.com/HighKcal/design-skills-workflows/tree/e357607/app/examples/moonbook)을 Android 15 호스트의 한국어 320×568 창에 열었다. 글자 설정은 2배, 위 28px와 아래 48px는 표시줄이다. 아홉 줄을 쓰고 270px 키보드 여백을 적용했다가 없앴다. 두 번 쓸어 올리고 꽃을 눌렀다. 왼쪽과 가운데 그림에서 **입력 끝은 모두 31**이다.

- 마지막 줄이 이미 y=36~80에 보였다. 복귀할 때 입력란 전체를 보이게 하자 꽃이 140px 아래로 밀렸다. 원래 꽃의 중심 (253, 365)을 누르면 고슴도치가 선택됐다. 360×640에서는 131px 높이의 꽃이 67px만 남았다.
- [수정본](../../examples/moonbook/MainActivity.java)은 선택 끝이 있는 줄의 위아래가 보이는지 확인한다. 복귀한 그 줄이 다 보이면 그 자리를 유지한다. 보이지 않거나 키보드가 올라오면 쓰는 곳을 드러낸다. 위 오른쪽은 이 보정을 먼저 적용한 시안이다. 왼쪽과 다른 RGB 범위는 커서 자리 2×45px였다. 최종 검사에서는 같은 좌표를 다시 누른 뒤 토끼와 꽃을 유지하고 ‘마지막’ 뒤에 ‘ 꽃’이 이어지는지 확인한다.

[Apple의 스크롤 지침](https://developer.apple.com/design/human-interface-guidelines/scroll-views#Best-practices)은 새로 선택한 대상을 드러내는 경우와 다른 곳을 읽다가 다시 입력하는 경우를 구별한다. 문맥 유지를 위해 필요한 거리만 움직이라고 권한다. [iOS 17 메시지 사용자 사례](https://www.reddit.com/r/applehelp/comments/16u1kvu/comment/k7o17xd/)에서도 초안의 윗줄을 짚어도 아래쪽이 보이다가 글자를 쳐야 위로 돌아온다고 했다. 현행 iPhone의 동작이나 이 앱의 원인을 확인한 근거로 쓰지 않았다. **복귀 직후와 첫 입력 뒤를 따로 본 이유**다.

## 가로에서 두 줄을 어떻게 남겼나

![640×320, 위 28과 아래 48을 비우고 왼쪽의 달과 대사 옆에 여섯 선택지를 둔 모습](../../examples/moonbook/landscape.png)

- 640×320, 위 24, 오른쪽 48, 글자 2배에서 기존 한 열은 키보드 여백 192일 때 45px인 입력 줄 가운데 19px만 보였다. 220에서는 입력란과 초점이 사라졌다. 680에서는 입력 줄을 볼 수 있었지만 ‘처음 대사’의 두 줄 80px 중 50px만 남았다. 크기를 정한 뒤 [실제로 배치된 줄](https://developer.android.com/reference/android/widget/TextView#getLineBounds(int,%20android.graphics.Rect))과 [잘리지 않은 영역](https://developer.android.com/reference/android/view/View#getLocalVisibleRect(android.graphics.Rect))을 대조했다. [글꼴 확대](https://developer.android.com/about/versions/14/features#non-linear-font-scaling)는 모든 글자가 같은 비율로 커진다고 가정할 수 없다.
- 한 열에서 동작을 잠시 접는 시안은 대사를 길게 보여 줬지만 지난 말을 보려면 키보드를 닫아야 했다. 두 칸으로만 나누면 ‘함께 보기’의 마지막 글자가 잘렸다. 높이 480dp 이하에서 폭 560dp부터 두 칸을 쓰고, 큰 글자에서 오른쪽 몫을 늘렸다. 한 열이 남는 폭은 실제 동작 행을 재서 쓰는 줄의 여유가 부족할 때만 키보드를 닫을 때까지 단추를 접는다.
- 처음 시안의 독립 검토에서 559와 540의 입력란이 사라졌다. 640에서는 높이 89px인 선택지가 1px만 보일 때 Tab으로 선택지에 가서 Enter로 부엉이를 고를 수 있었다. 두 칸에서 키보드가 질문과 첫 줄까지 가리면 선택지를 잠시 숨기고, 온전히 드러낼 수 없는 타일은 Tab 순서에서 뺀다. 키보드를 접으면 다시 고를 수 있다.
- 짧은 한 열에서 지난 장을 확인하면 대사를 그림보다 먼저 읽는다. 두 칸일 때는 지난 말과 쓰던 말의 스크롤을 나눴다. 스크롤할 내용이 있는 쪽을 Tab으로 선택해 Page Down과 Page Up으로 읽는다. 두 쪽에 여덟 줄씩 썼다. 처음에는 화면을 재생성하면 오른쪽이 처음으로 돌아가고 다음 Page Up이 왼쪽을 움직였다. 이제 편집 중 위치와 비교할 때의 위치·초점을 구별한다. 표시줄이 늦게 적용돼 처음에 복원 범위가 부족할 때는 위치가 그대로인 경우에만 한 번 더 맞춘다. 서로 다른 배치로 바뀔 때 같은 픽셀을 보장하지 않는다.

### 가상 기기에서 확인한 범위

[가로 기기 절차](guest.md#가로로-시작해-키보드를-올리기)로 640×360, Android 17을 보고하는 가상 기기 두 대에 이전 APK와 두 칸 시안을 따로 설치했다. 키보드는 영어, 위 28과 아래 48은 시스템 영역이었다. 키보드를 열면 본문은 높이 105px로 줄었다.

- 이전 앱에서 연필을 눌렀던 자리에 다른 친구가 나타났다. 두 칸 시안에서는 (282, 278)을 눌러 `no`를 쓰고, 지난 대사를 본 뒤 돌아와 같은 곳에서 다시 열어 `w`를 입력했다. 친구와 선물은 토끼와 베개 그대로였다.
- 시스템 글꼴 크기만 최대로 바꾸고 돌아왔다. 두 칸 시안에서는 `nows`가 된 줄과 두 동작이 보였다. 지난 대사와 비교하고 돌아와 줄바꿈과 `y`를 덧붙인 뒤 꽃을 골랐다. 비교 전, 복귀 직후, 같은 꽃을 다시 누른 뒤 세 장에서 y=28 이상 312 미만의 RGB가 일치했다.
- [EditorInfo의 두 요청](https://developer.android.com/reference/android/view/inputmethod/EditorInfo#IME_FLAG_NO_EXTRACT_UI) 중 `IME_FLAG_NO_FULLSCREEN`만 남겼다. 이를 무시하는 키보드가 있다. [AOSP LatinIME 1266~1282행](https://android.googlesource.com/platform/packages/inputmethods/LatinIME/+/127336e9f29d69607eab55982324b210279ae8c5/java/src/com/android/inputmethod/latin/LatinIME.java#1266)은 추가 키 패널이 있을 때 보이는 경계보다 위쪽으로 터치 영역을 넓힌다. 화면에 보인다는 이유만으로 탭도 된다고 판단하지 않았다.
- 이 기기에서 확인한 것은 **두 칸 중간 시안**이다. 이후 추가한 좁은 창, 숨겨진 선택지, 재생성 뒤 두 칸의 위치와 공백 검사는 API 35 호스트에서 검증했다. 실제 단말과 한국어 화면 키보드, 사람의 선호는 미확인이다.

## 다시 확인하기

[공개 API와 APK 준비](package.md) 후 `app/`에서 아래 명령을 실행한다.

```bash
bash research/env.sh python3 -B -m unittest tests.android_moon_test
```

[JUnit 검사](../../tests/fixtures/moon/MoonTest.java) 15개 가운데 추가한 여섯 개는 꽃의 위치, 가로 편집과 문장 중간 조합, 직전 대사 첫 줄, 두 칸의 재생성, 작은 창에서 초점과 단추, 공백뿐인 대사를 다룬다. 가로의 위·오른쪽과 위·아래 표시줄, 176·192·220dp 키보드 높이는 앱에 전달한 시험값이다. 영문 가상 기기 키보드가 실제로 입력한 글자와 구분한다.

독립 검토에서 줄바꿈 없는 공백 한 글자로 빈 장을 펼치고 지난 말을 교체할 수 있었다. Android의 [공백 판단](https://developer.android.com/reference/java/lang/Character#isWhitespace(int))에서 빠지는 [유니코드 구분자](https://developer.android.com/reference/java/lang/Character#isSpaceChar(int))와 형식·제어 문자만 있는 경우도 막았다. `U+00A0`·`U+2007`·`U+202F`와 폭 없는 문자 조합을 확인했다. 실제 글과 이모지 사이의 공백과 결합 문자는 편집 원문에 남긴다. 어떤 글꼴에서나 빈 잉크를 판별하는 검사는 아니다.
