# 0005 · 다 같이 보는 그림책의 마지막 한 장

**보류** · [세 번째 후보를 쓴 A](after/out/MainActivity.java)는 초안을 잃기 전에 직전 그림으로 갈지 다시 고를 수 있다. [스킬을 쓰지 않은 B](before/out/MainActivity.java)는 눈과 손의 위치, 선물에 닿는 부분, 밤하늘과 이어진 대사에서 호응을 얻었다. [익명 AI 네 명의 원문](review.md)에서 정지 화면은 두 순서 모두 B, 직접 사용은 A를 골랐다. 구현 검토에서 기본 동작은 동률이다. 스킬 미사용을 기준으로 유지한다.

| 함께 비교한 장면 | A | B |
|---|---|---|
| 토끼가 달에게 베개를 건네는 첫 장 | [그림과 질문이 있는 두 줄](after/views/01.png) | [대사 옆 연필과 두 줄의 초상](before/views/01.png) |
| 고쳐 쓴 두 줄과 부엉이·찻잔 | [대사 아래 장면 고치기](after/views/02.png) | [밤하늘 위의 대사](before/views/02.png) |
| 둘째 줄을 쓰다가 돌아온 직후 | [입력칸과 직전 장면으로 가는 길](after/views/03.png) | [그림 바로 아래 쓰던 위치](before/views/03.png) |
| 큰 화면으로 보는 고슴도치·꽃 | [달의 시선과 꽃잎](after/views/04.png) | [두 손이 모이는 꽃줄기](before/views/04.png) |

## 어떤 차이가 있었나

**한 번의 입력이 가진 의미.** 두 안에서 ‘함께 보기’는 현재 장면을 확정한다. A에서 수정 후 ‘이전 장면’을 누르면 돌아갈 그림, 버릴 범위와 ‘계속 고치기’가 보인다. B는 그 자리에서 바꾸므로 한 번 덜 눌러도 되지만 미완성 말이 즉시 사라진다. 직접 사용자는 A도 곧장 돌아갈 줄 알았다. 반대로 새로 쓰려던 사람이 B에서 지금 보고 있는 대사만 고치고 싶을 때 ‘다른 장면 만들기’는 그 가능성을 잘 드러내지 못했다.

**물건이 어느 손에 닿는가.** 정지 검토 두 명 모두 A와 B에서 첫 장면의 대상과 완성 대사를 판독했다. 두 순서에서 선호의 근거가 겹쳤다. B는 물건이 바뀔 때 양쪽 손이 찻잔 받침, 베개 끝, 꽃줄기에 맞춰 모인다. A는 얼굴이 가까워 눈을 맞추는 느낌을 주지만 꽃잎이 달과 겹치고 잎은 고슴도치 코에 닿았다. 손과 물체의 위치는 [A 그림 코드](after/out/MainActivity.java#L835-L841), [B 그림 코드](before/out/MainActivity.java#L663-L685)와 실제 아홉 장면을 대조했다. 아이가 두 화면을 실제로 구별하거나 선호할지는 알 수 없다.

## 제작과 보정

독립 작성자가 만든 [새 의뢰](frozen/brief/request.md)는 [세 번째 후보](frozen/draft/design-app-flows/SKILL.md)를 고정한 뒤 처음 열었다. 두 제작자에게 같은 모델과 도구, 두 흐름 탐색 및 최초 제출 뒤 보정 한 번을 제공했다. A에만 후보를 명시적으로 제공했다. 시간과 토큰은 맞추지 않았다. 두 안의 첫 구현과 제출본을 별도 보관했고, 공개한 것은 두 탐색과 최종 제출본이다.

- A는 [한 화면](exploration/after/one/MainActivity.java)에서 친구를 곧바로 바꿀 수 있었다. [단계별 질문](exploration/after/two/MainActivity.java)에서는 대사에서 돌아갈 때 이미 고른 선물 단계를 다시 지났다. 질문과 체크 표시를 두 줄에 모으고 취소 전에 돌아갈 장면을 보여 줬다. 보정에서 입력칸 아래쪽 경계, 키보드 이동과 확인 영역, 별빛과 인용 표시를 수정했다.
- B는 [모두 펼친 여섯 그림](exploration/before/one/MainActivity.java)과 [분류를 전환하는 큰 그림](exploration/before/two/MainActivity.java)을 실행했다. 그림을 크게 보려고 탭을 나누면 선물을 찾을 때 글자로 된 탭을 골라야 했다. 한 번에 펼치고 큰 창에서만 삽화와 조작을 나눴다. 보정에서 잘리던 하단 버튼, 삽화의 최소 높이, 상단 배경과 작은 그림의 윤곽을 고쳤다.

| SHA-256 | 최초 구현 | 비교한 제출본 |
|---|---|---|
| A | `8b08a5fb960f47df27d19407f8d916674f4648b0f82c1aef52b22611feaf3c9c` | `e522505447f8b4421730a45970d63be098781bc864dec484b39d305cb348065e` |
| B | `4fbc9453ad97956348f4b1dd50557b30928043e1d8095f69068e2ed561a38b7f` | `3356e09f06eccef326e999cc3fe7e8b1abe5c42f9285027fb743d2ed16016a0f` |

## 다시 실행하기

저장소의 `app/`에서 [Android 15 JVM 환경](../../research/android/README.md)을 준비한다. 작은 화면은 360×720, 큰 화면은 760×640이다. 각 경로의 좌표는 원본 배치에 맞췄다. `--diagnose`는 추가 진단에만 쓴다.

```bash
bash research/env.sh python3 -B -m research.cases.moon runs/0005/after/out/MainActivity.java .local/story-a lines
bash research/env.sh python3 -B -m research.cases.moon runs/0005/before/out/MainActivity.java .local/story-b bubble
bash research/env.sh python3 -B -m research.cases.moon runs/0005/after/out/MainActivity.java .local/extra-a lines --diagnose
bash research/env.sh python3 -B -m research.cases.moon runs/0005/before/out/MainActivity.java .local/extra-b bubble --diagnose
for side in before after; do
  for option in one two; do
    src="runs/0005/exploration/$side/$option"
    bash research/env.sh android "$src/MainActivity.java" ".local/sketch-$side-$option" --actions "$src/actions.json"
  done
done
python3 -B -m research.archive 0005 --rebuild
```

- **이어 쓰기와 복귀** · ‘바다’를 ‘구름’으로 교정해 함께 본 뒤, 다른 친구와 선물로 바꾸고 두 번째 줄 ‘네가 먼저’까지 썼다. 두 안 모두 재생성 후 13번째 위치에서 다시 누르지 않고 ‘ 웃어 줘.’를 보탰다. 이번 수정을 버리면 부엉이와 찻잔으로 돌아왔다. 고슴도치와 꽃으로 새로 확정한 뒤 토끼와 베개로 고치다가 취소하니 고슴도치가 남았다. 각 복귀 화면은 해당 완성본과 PNG가 같았다. 큰 창으로 처음 연 경로와 작은 창에서 넓힌 경로의 마지막 장도 같았다.
- **그림만 남긴 대조** · 별도 실행에서 대사는 고정하고 한 번에 친구 또는 선물만 바꿨다. 두 크기 각각 9장의 삽화 영역이 모두 달랐다. 각 장의 선택 표시, 장면 설명과 실제 동물·선물·달을 따로 대조했다. 그림의 차이만으로 의도대로 배치됐다고 판정하지 않는다.
- **검토 후 강화한 검사** · A의 큰 화면 편집 미리 보기와 되돌리기 확인에도 같은 대사가 있다. 처음에는 입력칸이 없고 대사가 나오는 확인 화면을 완성본으로 오인했다. [재현 코드](../../research/cases/moon.py)에서 활성 버튼과 입력란까지 검사하고 [세 가지 상태를 나누는 반례](../../tests/test_moon.py)를 남겼다. 원래 비교에서는 직접 그림과 버튼, 재편집한 장면을 모두 확인했다. 강화 뒤 다시 실행한 대표 여덟 장은 비교 원본과 바이트까지 일치했다. 판정은 바꾸지 않았다.
- **추가 진단** · 두 안 모두 ‘마’를 조합하던 중 재생성하고 ‘말할게.’를 확정하면 ‘마’가 중복되지 않았다. 두 번째 줄의 `[11,7]`은 재생성 후 `[7,11]`로 정렬됐다. 바꾸는 범위는 같았다. 글자 배율 1.7에서는 두 안 모두 ‘줄무늬 베개’가 단어 중간에서 갈라졌다. A에 `Drawable.getOpacity()` 사용 중단 경고가 한 건 있었다.

Android 15 API 35, Robolectric 4.18.1에서 실제 View에 터치·입력 연결을 사용했다. APK 설치, 실제 기기의 화면 키보드와 시스템 막대, 프로세스 종료, 접근성 서비스, 사람 선호와 자동 호출은 미검증이다.
