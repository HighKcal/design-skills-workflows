# 손을 뗐는데 마지막 선택만 짙다

[야시장 엽서 0009](../../runs/0009/result.md) 종료 후 새로 확인했다. **목욕탕·붕어·오른쪽**에서 출발해 **다리·달·왼쪽**으로 바꾼다. 세 항목을 어느 순서로 눌러도 같은 그림과 같은 선택이 남아야 한다. 직원에게 보일 판을 열었다가 돌아와도 마찬가지다. 그런데 [A1](../../runs/0009/after/out/01/MainActivity.java#L437-L510)과 [B1](../../runs/0009/before/out/01/MainActivity.java#L288-L323)에서는 마지막에 손을 댄 칸에만 차이가 남았다.

## 시간을 더 주면 사라질까

[가상 기기](guest.md)에서 Android 17, 360×640px, 160dpi, 한국어, 3버튼으로 실행했다. 상단 28px, 하단 48px을 뺀 본문만 RGB로 비교했다. 화면의 색 이름을 추정하지 않고 픽셀 차이가 있는 영역을 찾았다.

1. 네 원본을 실행해 각 8회 탭했다. 모두 손님이 바뀌면 첫 화면으로 돌아왔다. 편집 복귀와 마지막 선택 직후의 화면을 비교할 때 두 작품에서 차이가 보였다.
2. 새로 부팅해 해당 두 원본을 다시 실행했다. 왼쪽 → 달 → 다리 순서에서 마지막 탭 뒤 약 100·300·500·660·1,100·1,600·2,400ms에 캡처했다. 인계 화면에서 다시 고르기를 누른 뒤에도 같은 시점에 캡처했다. 각 구간 안에서는 처음부터 끝까지 같았고 구간 사이에서는 다리 버튼만 달랐다. 세 순서를 번갈아 시험하니 차이가 마지막 버튼을 따라갔다.
3. 공개 원본을 수정하지 않고 별도 사본을 만들었다. 선택지를 직접 그리는 클래스에 아래 동작만 추가했다. 새로 서명해 기존 APK와 함께 설치하기 위해 사본의 패키지명도 분리했다. 다시 만든 원본의 매니페스트·리소스·실행 코드는 앞서 설치한 원본과 바이트까지 일치했다.

```java
@Override protected void drawableStateChanged() {
    super.drawableStateChanged();
    invalidate();
}
```

[Android의 화면 갱신 설명](https://developer.android.com/develop/ui/views/graphics/hardware-accel#drawing-model)은 하드웨어 가속 시 이전에 기록된 그리기 명령을 재사용할 수 있다고 설명한다. [BlissOS 공개 View의 setPressed](https://github.com/BlissOS/android_frameworks_base/blob/xylobium-x86/core/java/android/view/View.java#L13858-L13870)는 눌림이 변하면 그릴 상태를 갱신한다. [drawableStateChanged](https://github.com/BlissOS/android_frameworks_base/blob/xylobium-x86/core/java/android/view/View.java#L24915-L24960)는 바탕 등 구성 요소의 상태 변화에 따라 갱신한다. 두 작품의 버튼은 기본 바탕을 지우고 `onDraw`에서 직접 눌림을 읽어 덧칠한다. 공개 브랜치와 시험 이미지의 정확한 소스 일치, 런타임의 내부 플래그나 명령 재사용 여부까지 관찰하지는 않았다.

## 누를 때와 놓을 때를 따로 확인했다

세 번째 부팅에서 A1 수정 → A1 원본 → B1 원본 → B1 수정 순으로 설치했다. 앱마다 **동일한 조합에 도착 → 기다림 → 이미 고른 다른 칸 한 번 → 인계 → 편집으로 복귀 → 인계 → 다음 손님**을 세 순서로 반복했다. 마지막 칸을 누르고 약 740ms 뒤와 거기에서 1.6초를 더 기다린 뒤, 첫 번째로 바꿨던 칸을 다시 누르고 850ms 뒤를 편집 복귀와 대조했다. 이 시간은 호스트가 요청한 대기이며 실제 프레임 지속 시간은 아니다.

|선택 순서|두 원본에서 직후와 대기 뒤 모두 다른 곳|같은 값 재탭 뒤 A1|같은 값 재탭 뒤 B1|
|---|---|---|---|
|왼쪽 → 달 → 다리|다리|다리|왼쪽|
|달 → 다리 → 왼쪽|왼쪽|왼쪽|달|
|다리 → 왼쪽 → 달|달|달|다리|

- 차이 영역은 A1에서 160×48, B1에서 156×42 이내였다. [A1의 실행 분기](../../runs/0009/after/out/01/MainActivity.java#L76-L87)는 같은 값을 누르면 바로 돌아간다. [B1의 선택 갱신](../../runs/0009/before/out/01/MainActivity.java#L189-L201)은 다시 누른 값도 각 칸에 반영한다. 지난 선택에 의미가 더해진 것처럼 보일 수 있으나 그림과 판독 정보는 같았다.
- **두 수정 사본의 6경로 × 3시점에서 편집 복귀와 다른 곳이 없었다.** 각 작품별로 시작 1장, 세 순서의 인계·복귀·다음 손님 9장씩 총 20쌍은 수정 전후 본문도 같았다. 원래 조합과 수정된 조합, 인계 화면이 각각 다른지도 먼저 검사했다.
- **눌림 자체를 없애도 위 대조는 통과할 수 있다.** 같은 네 APK를 각자 다시 열어 초기 화면에서 다리 칸을 누르고 약 220ms 뒤 손을 대고 있는 동안 캡처했다. 버튼 밖 그림으로 밀어 놓고 1.1초 뒤 다시 봤다. 두 원본은 누르는 중에도 첫 화면과 같았다. 두 수정 사본은 누르는 동안 해당 칸만 달랐다. 네 앱 모두 밖에서 놓으면 첫 화면으로 돌아왔다. 매 프레임을 관찰하지 않았으므로 전체 접촉 동안의 연속성은 미확인이다.

## 왜 호스트 캡처만으로는 놓쳤을까

[Android 15 호스트](README.md)에 공개 API로 컴파일한 네 Activity와 각 APK의 리소스를 제공했다. 같은 세 선택 순서와 대기를 사용하되 이 환경에는 시스템 여백이 없어서 내용 좌표로 눌렀다. 최초 접촉 유지도 호스트 32ms, 게스트 약 60ms로 다르다. 각 19장, 두 작품의 38쌍 모두 수정 전후 같았다. 두 원본에서도 복귀 차이가 보이지 않았다.

[호스트의 캡처](Probe.java#L208-L230)는 새 캔버스에 직접 그린다. OS 버전·렌더링 경로·입력 시점·시스템 여백이 함께 바뀌므로 어떤 차이가 단독 원인인지는 남겨 둔다. 같은 그림을 다시 그릴 수 있는지와 실제로 그 순간 다시 그렸는지는 별개다. **직접 그린 버튼은 접촉 중, 해제 직후, 아무것도 바꾸지 않고 돌아왔을 때**를 대조한다. 재탭해도 선택이 바뀌지 않는 경우와 끌어 벗어난 경우를 섞는다. 이 두 사본의 수정 효과를 다른 과제나 제작 스킬의 우세로 환산하지 않는다.

## 재현

[빌드와 실행 환경](guest.md#재현)을 준비한다. 최초 0009 회차의 `pair`와 비공개 자료는 쓰지 않는다. [시험 도구](../cases/pressed.py)는 공개 소스에서 일회용 APK 네 개를 만든다.

```bash
probe=(bash research/env.sh python3 -B -m research.cases.pressed)
"${probe[@]}" build .local/press
"${probe[@]}" host .local/press .local/host-press
python3 -B -m unittest tests.test_pressed
bash research/env.sh python3 -B -m research.android.guest ink boot .local/bliss .local/press/*.apk
```

새 터미널의 `app/`에서 `probe` 배열을 다시 설정한다. 한 번에 한 APK씩 **파일 → QEMU VVFAT**에서 파일명으로 확인해 설치하고 연다. 아래는 `a-refresh.apk`의 예다. `record`는 초기 화면에서 진행하고 다음 손님까지 완료한 뒤 처음 화면과 같은지 대조한다. 같은 APK의 첫 상태로 돌아와 `drag`도 수행한다. 앱 이름은 같으므로 어떤 파일을 열었는지는 진행자가 확인한다.

```bash
probe=(bash research/env.sh python3 -B -m research.cases.pressed)
"${probe[@]}" record ink a refresh
"${probe[@]}" drag ink a refresh
# 다른 APK를 열 때마다 파일명과 같은 두 인자 a original, b original, b refresh로 실행
"${probe[@]}" compare ink a
"${probe[@]}" compare ink b
bash research/env.sh python3 -B -m research.android.guest ink stop
```

`compare`는 같은 조합일 때만 해석할 수 있도록 인계·복귀·초기화 일치, 취소 후 복귀, 두 버전의 공통 화면 일치를 먼저 확인한다. 한 행은 순서, 도착 직후·대기 후·재탭 후 세 차이 영역이다. `down`은 누르는 동안의 차이다. `None`은 해당 두 캡처가 일치함을 뜻한다. 차이 영역은 본문 기준 왼쪽·위·오른쪽 끝 제외·아래 끝 제외다. 실제 선택이 요구한 조합인지, 표시가 해당 버튼 안에 있는지는 이미지를 열어 확인한다.
