# Android 15에서 읽는 시험용 패키지

[그림책](../../examples/moonbook/README.md) 한 편으로 시험한 경로다. 하나의 `studio.app.MainActivity`, 자체 `AndroidManifest.xml`과 `res/`를 사용한다. API 35를 최소·대상·참조 버전으로 잡았다. 로컬 시험용 빌드다. 여기서는 호스트가 리소스만 읽는다. [별도 가상 기기 시험](guest.md)에서 검토한 APK만 일회용 게스트에 설치한다. 빌드한 파일을 게시하지 않는다.

## 패키지 만들기

```bash
bash research/env.sh android-setup
bash research/env.sh python3 -B -m research.android.package --setup
bash research/env.sh python3 -B -m research.android.package examples/moonbook .local/book.apk
bash research/env.sh android tests/fixtures/icon/MainActivity.java .local/icon --size 576 232 --resources .local/book.apk
bash research/env.sh python3 -B -m unittest tests.android_package_test tests.public_api_test -v
```

- [빌드 도구](package.py)는 [공개 Android 15 라이브러리](README.md#공개-api와-호스트-전용-참조)에 더해 Google Maven의 [R8 9.6.3](https://dl.google.com/dl/android/maven2/com/android/tools/r8/9.6.3/r8-9.6.3.pom), [AAPT2 8.7.3](https://dl.google.com/dl/android/maven2/com/android/tools/build/aapt2/8.7.3-12006047/aapt2-8.7.3-12006047.pom), [apksig 8.7.3](https://dl.google.com/dl/android/maven2/com/android/tools/build/apksig/8.7.3/apksig-8.7.3.pom)을 `.local/`에 받는다. 크기와 SHA-256을 확인한다.
- [시험 서명](SignTrial.java)은 매 빌드에서 일회용 키를 새로 만든다. [apksig의 서명과 검증](https://android.googlesource.com/platform/tools/apksig/+/refs/heads/main/README.md)으로 API 35의 v3 서명과 생성한 인증서를 대조한다. 임시 저장소와 키는 작업이 끝나면 제거한다. 다시 빌드할 때는 새 `.local/` 경로가 필요하다. 서명도 바뀌므로 기존 설치 위에 업데이트할 용도로 쓸 수 없다. 개인 키·실제 서명 키·배포 계정을 사용하지 않는다.
- APK가 있어도 호스트는 검토한 Java를 별도 컴파일해 JVM에서 실행한다. `--resources` 옵션은 직접 만든 패키지의 리소스와 매니페스트를 읽는다. DEX를 기기에서 실행한 증거와 구별한다.

## 성공처럼 보인 실패를 나누기

| 대조 | 관찰과 적용 |
|---|---|
| [D8](https://developer.android.com/tools/d8)의 입력 파일 | 독립 시험에서 중첩 클래스를 빼면 실패했다. 다른 최상위 클래스 하나를 빼면 참조만 남고 성공했다. javac 출력 전체를 넘기고 모든 [클래스 정의](https://source.android.com/docs/core/runtime/dex-format#class-def-item)를 확인한다. |
| D8의 종료와 파일 | 최소 24에서 일부 호출에 경고가 있어도 성공했고, 경고를 오류로 처리한 경우에도 새 DEX가 남았다. 전용 임시 폴더에서 경고를 오류로 올린다. 실패한 경로의 출력은 채택하지 않는다. DEX 변환 성공으로 하위 API를 보장하지 않는다. |
| [AAPT2](https://developer.android.com/tools/aapt2#link)의 앱 실행 정보 | `exported=false`도 실행 항목은 보였다. 패키지와 Java 이름이 다를 때 상대 클래스명을 쓰면 결과도 달라졌다. 빌드한 매니페스트 본문, 실제 런처 클래스, API와 명시적 외부 실행을 대조한다. |
| ZIP 다시 쓰기 | 압축 방식은 같아도 로컬 헤더의 길이가 달라져 리소스 표가 4바이트 경계에서 벗어났다. AAPT2 결과에 DEX를 추가하고 서명 전후 [리소스 표의 비압축과 정렬](https://developer.android.com/about/versions/11/behavior-changes-11#compressed-resource-file)을 모두 확인한다. |

[아이콘 점검용 Activity](../../tests/fixtures/icon/MainActivity.java)는 매니페스트의 아이콘 이름을 먼저 확인한다. 리소스 직접 읽기와 [패키지 관리자를 통한 읽기](https://developer.android.com/reference/android/content/pm/PackageItemInfo#loadIcon(android.content.pm.PackageManager))가 같은 그림을 내는지 비교한다. [AdaptiveIconDrawable의 단색 레이어](https://developer.android.com/reference/android/graphics/drawable/AdaptiveIconDrawable#getMonochrome())를 두 가지 색으로 칠해 144·46픽셀로 그렸다. 색은 시험 예시다. 실제 홈 화면의 모양과 테마는 [런처](https://developer.android.com/develop/ui/views/launch/icon_design_adaptive)가 정한다.

![그림책 아이콘. 기본색과 두 가지 단색 변형](../../examples/moonbook/launcher.png)

## 같은 테마 선언에서 제목이 56픽셀 움직인 이유

[Robolectric에서 읽는 파일](https://github.com/robolectric/robolectric/blob/robolectric-4.18.1/robolectric/src/main/java/org/robolectric/internal/DefaultManifestFactory.java#L19-L31)은 매니페스트와 리소스로 나뉜다. [패키지 처리](https://github.com/robolectric/robolectric/blob/robolectric-4.18.1/robolectric/src/main/java/org/robolectric/android/internal/AndroidTestEnvironment.java#L461-L480)에서 APK가 없으면 기본 패키지를 생성한다. targetSdk는 별도 입력을 반영한다. 같은 360×720 창과 앱에서 다음을 관찰했다.

| 읽은 자료 | 호스트의 테마 ID | 최소 API | ActionBar | 내용의 위쪽 여백 |
|---|---:|---:|---|---:|
| TestManifest.xml 텍스트만 | 0 | 0 | 있음 | 56 |
| 같은 XML을 컴파일 | 16974401 | 24 | 없음 | 0 |
| 최소 API만 35로 바꾸어 컴파일 | 16974401 | 35 | 없음 | 0 |
| 테마만 Material.Light로 바꾸어 컴파일 | 16974391 | 24 | 있음 | 56 |
| 자체 그림책 APK 리소스 | 16974401 | 35 | 없음 | 0 |

모두 targetSdk 35였다. [루트의 인셋](https://developer.android.com/reference/android/view/View#getRootWindowInsets())이 0이어도 앱에 전달된 값과 실제 여백은 달랐다. `host`의 설정과 뷰별 `padding`, 화면 속 제목의 위치를 같이 기록한다. 특정 기기의 상태 표시줄 높이로 간주하지 않는다. 닫힌 비교는 기존 명령으로 재현할 수 있게 유지했다. 새 Android 비교에서 이 테마를 의도한다면 동일하게 컴파일한 공통 리소스를 양쪽에 명시한다.

```bash
bash research/env.sh python3 -B -m research.android.package --test-resources .local/layout.apk
bash research/env.sh python3 -B -m research.cases.moon runs/0005/before/out/MainActivity.java .local/no-bar-left bubble --resources .local/layout.apk
bash research/env.sh python3 -B -m research.cases.moon runs/0005/after/out/MainActivity.java .local/no-bar-right lines --resources .local/layout.apk
```

`layout.apk`는 설치할 수 없는 호스트용 리소스다. [0005](../../runs/0005/result.md)를 닫은 뒤 두 원본에서 각각 54·56개 상태가 원래와 다른 픽셀을 보였다. 두 크기에서 각 아홉 조합·교정·두 번의 복귀 검사는 그대로 통과했다. 별도 예제 56개도 자체 APK의 리소스로 다시 시험했다. 위 166장은 같은 조건으로 각각 한 번 더 생성했을 때 모두 일치했다. 기존 AI의 시각 선호는 처음 제시한 그림에만 해당한다.
