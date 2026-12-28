# 창 안에서 본 색과 버튼을 누르는 화면

**결정을 바꾼 두 관찰.** 앱이 읽은 색과 호스트 캡처의 색이 달랐다. 또 하단에 밝은 바탕을 요청하자 Android가 요청과 같은 값을 돌려줬지만 실제 버튼은 계속 흰색이었다. 앱 자체의 색을 고치기 전에 어느 단계에서 달라졌는지 확인한다. 시스템이 덮는 부분의 가독성은 합성된 장면에서 다시 본다.

[Android 15 호스트 검사](README.md)는 많은 상태를 빠르게 대조하기 좋다. 여기서는 Linux x86_64에서 실제 APK를 일회용 **BlissOS 20.2 Vanilla 태블릿 이미지**에 설치했다. 앱은 공개 API 35로 빌드했다. 창이 보고한 OS는 Android 17·SDK 37, 밀도 160dpi, 360×640px, 하드웨어 가속 Canvas였다. 기기 이름이나 화면 폭만으로 휴대폰의 동작을 추정하지 않는다. 물리 기기·Google 공식 에뮬레이터·Android 15 기기에서의 동작은 미확인이다.

## 색을 바꾸기 전에

[색판](../../tests/fixtures/palette/MainActivity.java)에서 단색 세 개와 혼합색 하나를 그렸다. 직접 터치한 뒤 창 안은 [PixelCopy 요청](https://developer.android.com/reference/android/view/PixelCopy), 시스템이 캡처한 이미지는 [별도 판독기](../../tests/fixtures/glass/MainActivity.java), 호스트 저장은 [QMP](https://www.qemu.org/docs/master/interop/qmp-spec.html)를 썼다. 새로 부팅한 게스트 두 곳에서 같은 네 값을 관찰했다. 시험 버튼의 좌표 (175,358)는 앱에서 터치 소스와 손가락 도구 번호 1로 읽혔다.

|위치|그린 RGB|창에서 읽은 중심|게스트 PNG를 다시 읽은 값|호스트 PNG|
|---|---|---|---|---|
|60,202|FF0000|FF0000|FF0000|0000FF|
|60,262|00FF00|00FF00|00FF00|00FF00|
|60,322|0000FF|0000FF|0000FF|FF0000|
|60,382|28344A|28344A|28344A|4A3428|

- [시스템 파일 선택기](https://developer.android.com/training/data-storage/shared/documents)로 방금 만든 화면 한 장만 선택하고 [ImageDecoder](https://developer.android.com/reference/android/graphics/ImageDecoder)로 sRGB에서 읽었다. 각 칸의 중앙 5×5가 모두 기대한 값이었다. 창에 표시된 수치와 색 기준점을 대조했다. 게스트 화면을 다시 선택해도 같은 기록이 나왔다. 같은 PNG의 재열람은 별도 표본으로 세지 않았다.
- 독립 판독에서도 첫 호스트 PNG 네 칸 각각의 안쪽 77×37px이 같은 색이었다. 별도 부팅에서 QMP로 PNG와 PPM을 연달아 받아 상하단을 뺀 본문을 대조하니 같았다. 두 형식은 [QEMU 10.2.1 소스](https://github.com/qemu/qemu/blob/v10.2.1/ui/ui-qmp-cmds.c#L212-L365)에서 같은 화면과 행 변환을 공유한다. 두 파일에서 같은 색을 읽어도 이 공통 경로에서 생긴 문제는 배제할 수 없다.
- 첫 색판 실행에서 사용 중인 화면 버퍼와 연결한 3,270개 출력 설정은 모두 [형식 2](https://github.com/qemu/qemu/blob/v10.2.1/include/standard-headers/linux/virtio_gpu.h#L347-L358)였다. 같은 형식에서도 입력 바이트 순서가 달라지면 결과가 다를 수 있다. 게스트 캡처와 최종 출력 경로도 다를 수 있다. 출력 버퍼 원본·해석 순서·최초 불일치 지점은 확인하지 못했다. **앱 색과 원본 캡처는 보존한다.** 다른 환경과 색판 이외 화면에 채널 교환을 자동 적용하지 않는다.

## 응답 비트와 실제 표시줄

[두 표시줄](../../tests/fixtures/bars/MainActivity.java)은 상단과 하단에 각각 밝은 바탕을 요청할지, 창에 밝은색과 어두운색 중 어느 것을 칠할지, 하단 대비 보정을 사용할지를 조합한다. [Android의 외관 설정](https://developer.android.com/reference/android/view/WindowInsetsController#APPEARANCE_LIGHT_NAVIGATION_BARS)에서 밝은 바탕 요청은 그 바탕에 맞는 전경을 위한 것이다. [공식 실습](https://developer.android.com/codelabs/edge-to-edge)은 세 버튼이 있는 경우의 반투명 바탕과 직접 그릴 때의 보호 방법을 설명한다. 일반적인 동작과 이 가상 환경의 동작을 구분했다.

**방법.** 검정과 흰색 네 칸은 낮은 비트부터 하단·상단·어두운 창·대비 보정이다. 뒤 네 칸은 API에서 다시 읽은 값이다. 창색은 앱의 값이므로 응답 세 번째 칸은 비워 둔다. 16가지 모두를 두 바퀴씩, 새로 부팅한 두 환경에서 보았다. 한쪽은 장면 4에서 시작하고 다른 쪽은 0에서 시작했다. 매번 손을 뗀 뒤 1.1초 이후 캡처했다. 64장 모두 응답은 `장면 번호 & 11`과 같았다. **응답을 보고 실제 전경을 추정하면 틀린다.**

|앱이 깐 바탕|대비 보정|하단 배경 표본|세 아이콘 중심|중심과 바탕의 명암비|
|---|---|---|---|---|
|25|끔|25|255|17.58∶1|
|25|켬|205|255|1.59∶1|
|244|끔|244|255|1.10∶1|
|244|켬|249|255|1.05∶1|

색은 적·녹·청 채널이 같은 8비트 값이다. 비율은 이 값을 sRGB로 가정해 [상대 휘도](https://www.w3.org/TR/WCAG22/#dfn-relative-luminance)와 [명암비 산식](https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio)을 적용했다. 기기에서 측정한 광량이나 접근성 적합 판정으로 쓰지 않는다.

- 시계 영역의 배경과 가장 다른 회색은 요청에 따라 0과 255로 바뀌었다. 하단은 요청만 바꾼 모든 쌍에서 y=592~639 전 영역이 같았다. 같은 장면의 본문 y=28~591도 반복마다 같았다. 시계 숫자 자체는 달라진다. 상단 전체 지문은 고정하지 않는다.
- [판독기](display.py)는 360×640, 이 글꼴·여백·탐색 모드만 대상으로 삼는다. 한 버튼이 숨거나 위치가 바뀌면 표본이 배경을 가리킬 수 있다. 눈으로 버튼 모양, 실제 터치 위치, 숫자와 여덟 칸의 대응까지 대조한다. 합성 입력에서 서로 다른 요청·응답 256가지, 단색·잘못된 크기·훼손된 칸·회색 범위 밖의 표본을 넣어 검사했다.
- [0009](../../runs/0009/result.md) 종료 후 시험 APK 네 개에서 선택과 판독 장면 모두 하단 버튼 중심은 흰색이었다. 세 작품에서는 주변 바탕의 각 채널도 246~250이었다. 네 작품에서 각 8회 터치하고 손님을 바꿨을 때 본문은 첫 화면과 같았다. 편집 복귀 차이 두 건은 [마지막에 누른 버튼 대조](pressed.md)에서 따로 살폈다. 여기서 발견한 기기 차이를 이미 끝낸 비교에 섞지 않는다.

## 재현

선택 환경이다. 일반적인 Android 15 호스트 작업에는 필요 없다. Linux x86_64에서 KVM, QEMU 10.2.1, bsdtar 3.8.5, Python 3.14와 Pillow로 실행했다. 먼저 [호스트와 공개 API, APK 빌드 도구](package.md)를 준비한다. `app/` 안에서 실행한다. 시스템에 가상화 기능과 위 실행 파일이 준비된 경우의 절차다.

1. [해당 Vanilla 릴리스의 ISO와 체크섬](https://sourceforge.net/projects/blissos-dev/files/Official/BlissOS20/Vanilla/BlissOS-v20.2-x86_64_tablet-OFFICIAL-vanilla-20261128/)을 확인하고 `.local/bliss/tablet.iso`에 해당 ISO를 둔다. 별도 DesktopAlpha 후보는 내려받은 파일이 동봉 지문과 맞지 않아 실행하지 않았다. [검증값](guest.py)은 사용한 ISO와 그 안에서 꺼낸 두 파일 모두에 고정했다. 다른 버전을 쓰려면 배포 원문과 지문, 화면 구성을 다시 확인한다.
2. 아래는 빈 출력 경로에서 한 번만 실행한다. ISO·임시 APK·원시 캡처·추적 로그는 공개하지 않는다. 이 실험에서는 세션을 하나씩 열었다. 사용 중인 VM에 접속하거나 기존 디스크를 연결하지 않는다.

```bash
set -euo pipefail
set -C
printf '%s  %s\n' '31a0e40a72c008d932185c7d87aa8e2cd1e636ca8c2add8cc401b518d093930b' '.local/bliss/tablet.iso' | sha256sum -c -
bash research/env.sh bsdtar -xOf .local/bliss/tablet.iso kernel > .local/bliss/kernel
bash research/env.sh bsdtar -xOf .local/bliss/tablet.iso initrd.img > .local/bliss/initrd.img
for app in palette glass bars; do
  bash research/env.sh python3 -B -m research.android.package "tests/fixtures/$app" ".local/bliss/$app.apk"
done
bash research/env.sh python3 -B -m research.android.guest snow boot .local/bliss .local/bliss/{palette,glass,bars}.apk
```

실행기는 디스플레이 없이 [커널과 initrd를 직접 시작](https://www.qemu.org/docs/master/system/linuxboot.html)한다. [QEMU 옵션](https://www.qemu.org/docs/master/system/invocation.html)은 네트워크 장치 없이 ISO와 지정한 시험 APK 사본만 읽기 전용 드라이브로 붙인다. KVM에 메모리 4,608MiB와 가상 CPU 3개를 지정했다. `.local/guest/snow/`에 제어용 유닉스 소켓, 입력 지문과 로그가 남는다. 외부 포트·계정·ADB·지속 저장 디스크는 쓰지 않는다. 실행 터미널은 부팅부터 종료까지 열어 둔다.

다른 터미널도 같은 `app/`에서 실행한다. 각 화면을 먼저 확인한다. 같은 캡처 이름을 덮어쓸 수 없다.

```bash
guest=(bash research/env.sh python3 -B -m research.android.guest snow)
display=(bash research/env.sh python3 -B -m research.android.display)
"${guest[@]}" shot welcome
# 예시 동작. 처음 두 숫자는 누를 좌표, 길게 밀 때만 끝 좌표를 더한다.
"${guest[@]}" touch 255 527
"${guest[@]}" shot languages
"${guest[@]}" key end
```

게스트의 설치 마법사에서 한국어를 고르고 연결·백업·위치·사용 통계·화면 잠금은 건너뛰거나 끄고 밝은 테마와 3버튼 탐색을 골랐다. 홈에서 `"${guest[@]}" touch 180 519 180 75`처럼 밀어 앱 목록을 연다. **파일 → QEMU VVFAT**에서 방금 만든 APK만 선택해 이 세션에 설치한다. 창이 실제로 열렸는지 매번 확인한다. 배경화면과 서랍 순서, 대기시간은 달라질 수 있다.

- **창의 네 가지 색**을 연 뒤 아래 첫 묶음을 실행한다. `sysrq`는 게스트 자체 캡처에 쓴 키다. 이후 **색판 판독**을 열어 방금 저장한 이미지 한 장을 고른다. 화면을 고를 때는 사진이나 계정이 없는 이 일회용 환경만 사용한다. 잘못 골랐을 때와 취소·지우기, 첫 화면으로의 복귀도 확인한다.
- **두 표시줄**을 열어 00이 보일 때 아래 `record`를 한 번 실행한다. 첫 장은 그대로 찍고 이후 31회 탭한다. 출력은 순번·장면·응답·상단 배경·시계 표본·하단 배경·뒤로·홈·개요다. `bars`는 저장한 장면의 재판독이다. 완전한 32장과 개별 장면 몇 장의 대조를 구분한다. 시험이 끝나면 시작한 세션을 지정해 `stop`한다.

```bash
"${guest[@]}" touch 175 358
# 창에서 읽은 값이 나타나면
"${guest[@]}" shot rgb
"${guest[@]}" shot rgb --format ppm
"${guest[@]}" key sysrq
"${display[@]}" palette .local/guest/snow/rgb.{png,ppm}

# 별도로 두 표시줄 앱에서 00을 확인한 뒤
"${display[@]}" record snow
"${display[@]}" bars .local/guest/snow/bars-*.png
"${guest[@]}" stop

python3 -B -m unittest tests.test_guest tests.test_display
bash research/env.sh python3 -B -m unittest tests.android_glass_test
```

[게스트 제어](guest.py)와 [시험](../../tests/test_guest.py)은 읽기 전용 드라이브, 경로와 지문, 접촉 좌표 범위, 드래그 중단 뒤 놓기를 대조한다. [게스트 판독기 시험](../../tests/android_glass_test.py)은 별도 Android 15 호스트에서 실행한다. [JUnit 세 검사](../../tests/fixtures/glass/GlassTest.java)에서 합성 화면 여섯 가지와 실제 리소스, 단일 선택·취소·지우기·재생성, 잘못된 여덟 입력, 정확히 8MiB인 정상 PNG와 그보다 한 바이트 큰 PNG를 대조한다.

게스트에서는 선택 결과를 지운 뒤 60·200·350·550ms의 표본에서 지우기 버튼 자리만 처음과 달랐고 1,100ms 표본에서 본문 전체가 처음과 같았다. 시점은 호스트에서 접촉 종료를 보낸 뒤다. 고정 대기시간 하나로 애니메이션의 지속 시간이나 다른 앱의 안정 시점을 정하지 않는다. 시험의 원본 APK와 공개 재빌드 사이에는 일회용 서명 차이가 있고, 네 가지 색 앱은 같은 이름을 문자열 리소스로 옮겼다. 색판과 두 표시줄의 실행 코드가 이전과 같은지 대조하고 새 빌드로 다시 확인했다. 판독기는 원래와 같은 APK로 게스트에서 재시험하고 공개 소스로 새로 빌드해 호스트에서 검증했다.

## 눌렀는데 화면 키보드가 뜨지 않을 때

같은 [그림책](../../examples/moonbook/)의 APK를 두 번 설치했다. 첫 부팅에서는 연필을 누르면 커서가 보이고 입력란을 다시 눌러도 그림 아래로 여섯 선택지가 그대로 보였다. 시스템에 물리 키보드가 표시됐다. 다음에는 `qemu-system-x86_64 -machine q35,help`에서 확인한 `i8042=off`를 적용했다. PS/2 컨트롤러를 제외하고 [USB 키보드](https://www.qemu.org/docs/master/system/devices/usb.html)와 가상 터치를 유지했다. 이때 연필을 누르면 영문 Android 키보드가 y=330부터 보였고 고정 버튼은 위로 올라갔다. 두 번째 시험은 USB 키보드에 이름도 붙였다. 이후 아래 옵션만 쓴 별도 부팅에서도 화면 키보드와 USB 입력을 함께 쓸 수 있었다.

`app/`에서 위 미디어와 [APK 도구](package.md)를 준비한다. 기본 부팅 명령은 그대로다. 다른 펌웨어와 입력기에서 같은 설정만으로 키보드가 열린다고 가정하지 않는다.

```bash
bash research/env.sh python3 -B -m research.android.package examples/moonbook .local/bliss/story.apk
bash research/env.sh python3 -B -m research.android.guest moon boot .local/bliss .local/bliss/story.apk --no-ps2
```

1. 초기 설정에서 숫자 키패드가 열리면 뒤로 가기로 키패드부터 닫고 설정을 건너뛴다. 파일 앱에서 자신이 만든 APK만 설치한다.
2. 부엉이와 찻잔을 고른 뒤 연필을 누른다. 키보드가 열리자마자 첫 줄의 아래 테두리, 줄바꿈 뒤의 테두리, 더 입력했을 때 현재 줄을 각각 확인한다. 키보드가 차지한 부분과 시스템 버튼만 있는 영역을 따로 본다.
3. 끝에서 줄을 바꾸고 영문 `moon`을 적는 일을 두 번 했다. 전체 선택과 잘라내기, 붙여넣기 두 번, 다섯 줄이 된 글 전체를 다시 잘라내고 한 번에 붙여넣었다. 이 안에서 만든 글만 게스트 내부에서 썼다. 마지막 줄과 커서가 보였다. 키보드를 닫고 뒤로 가서 계속 쓰기를 누르면 직전 앱 본문이 픽셀까지 같았다. 함께 보기에서는 다섯 줄 모두 읽혔다. 한국어 조합과 선택 방향은 이 영문 입력기로 확인할 수 없다.
4. 완료 후 `bash research/env.sh python3 -B -m research.android.guest moon stop`으로 종료한다. `run.json`에는 실행 시 지정한 해상도, 밀도, PS/2 사용 여부와 APK 지문이 남는다.

[호스트 JUnit 실행기](junit.py)는 신뢰한 예제에 한해 시험용 APK를 만들고 매니페스트의 패키지와 리소스를 연결한다. Activity는 공개 API 35로 컴파일한다. 호스트 전용 검사는 별도 클래스 경로로 컴파일하고 해당 시험 클래스가 DEX에 섞이지 않았는지 확인한다. 앱이 그린 내용과 운영체제가 실제로 덮어 그린 내용은 위와 같이 따로 확인한다.

## 가로로 시작해 키보드를 올리기

별도의 640×360 창에서도 같은 순서를 실행할 수 있다. 위의 미디어와 APK를 준비해 새 세션 이름을 정한다. 전원은 처음부터 이 방향으로 켠다. 회전 전후 복원을 확인하려면 추가로 시험해야 한다.

```bash
bash research/env.sh python3 -B -m research.android.guest lake boot .local/bliss .local/bliss/story.apk --size side --no-ps2
# 게스트에서 한국어와 3버튼 탐색을 선택하고 시험 APK 설치
bash research/env.sh python3 -B -m research.android.guest lake shot first
# 화면에서 좌표를 직접 확인해 아래 비교를 마친 뒤
bash research/env.sh python3 -B -m research.android.guest lake stop
```

1. 이 창에서는 위 28px와 아래 48px를 빼면 본문이 y=28~311이다. 오른쪽에 48px를 뺀 호스트 환경과 다르다. [세로 표시줄 표본 판독](display.py)을 여기에 쓰지 않는다. [가로 좌표 경계 시험](../../tests/test_guest.py)은 마지막 픽셀 (639, 359)과 범위 밖을 구분한다.
2. 토끼와 베개가 선택된 채로 연필이 다 보일 때까지 스크롤한다. 첫 연필 위치를 기록한다. 연필을 누르고 영문 키보드에서 `no`를 입력한다. 이전 대사를 확인하고 돌아온 다음 **첫 연필과 같은 좌표**로 키보드를 다시 열 수 있는지 본다. 실제 연필을 눌러 `w`를 입력했을 때도 본다.
3. 키보드를 닫고 설정의 디스플레이 크기 및 텍스트에서 글꼴 크기만 맨 오른쪽으로 옮긴 뒤 최근 앱에서 그림책으로 돌아온다. 커서가 있는 줄, 화면에 남은 두 단추, 다음 입력이 고친 글자와 직전 장을 대조한다. 여기서는 키보드 제안 영역이 y=133부터였다. **글자가 실제로 들어갔어도 본문이 보이지 않을 수 있다.**
4. [이전 구현](https://github.com/HighKcal/design-skills-workflows/tree/e357607/app/examples/moonbook)을 별도 부팅에 설치했다. 처음에는 연필이 거의 가려져 위로 밀었다. 연필이 보였던 (600, 122)에서 복귀 후에는 고슴도치가 선택됐다. (600, 43)으로 이동한 연필을 누르면 이어 쓸 수 있었다. 최대 글꼴에서 키보드를 열면 앱 본문 높이는 105px이고 그 안에서 입력란은 y=28~47만 보였다. `s`까지 입력하고 확인창을 거쳐 키보드가 닫힌 상태에서야 `nows` 전체를 읽었다. 키보드와 단추 사이에 충분한 높이가 있었다고 추정하면 놓치게 되는 예다.
