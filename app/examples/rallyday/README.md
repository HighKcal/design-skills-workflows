# 금요 탁구

공을 주워 담을 사람을 정하는 마지막 한 판. 접힌 화면에서는 선수들이 서로를 바라보고, 펼친 화면에서는 이름과 선수가 나란히 선다. 바뀌는 건 심판 눈앞의 좌우다. 유자와 밤톨의 색과 얼굴은 점수, 서브, 정정 기록에 그대로 따라간다.

| 첫 5점에 도달 | 한 점을 잘못 줘서 취소 | 승부가 난 뒤 |
|---|---|---|
| ![유자 5점으로 자리 교대 요청](change.png) | ![5 대 5에서 밤톨의 점수만 4점으로 복원](undo.png) | ![11 대 9 유자 승리. 마지막 점을 취소하면 유자 서브로 경기 재개](win.png) |
| 지금 자리를 바꿔 주세요 | 한 번 더 취소하면 원래 자리로 | 공을 주울 선수와 정정 후 첫 서브 |

## 직접 한 판 해 보기

1. 두 코트의 아무 곳이나 누른다. 왼쪽과 오른쪽을 번갈아 네 번씩 누르면 동점이 된다. 키보드에서는 `Tab`으로 자리를 고르고 `Enter`나 `Space`로 점수를 준다.
2. 왼쪽을 한 번 누르면 유자가 5점이 된다. 이제 왼쪽은 밤톨이다. 같은 자리를 다시 누르면 밤톨이 5점을 딴다.
3. 맨 아래에서 한 점을 취소한다. 첫 사진과 점수는 같다. 가운데 사진처럼 방금 정정한 공과 다음에 취소할 공이 다르다. 한 번 더 취소하면 4 대 4가 되고 유자가 왼쪽으로 돌아온다.
4. 10 대 10 이후에는 한 점마다 서브가 바뀐다. 두 점 차로 승부가 나면 득점은 닫히고 마지막 공을 정정할 수 있다. 창을 닫으면 이 한 판의 기록도 사라진다.

## 실행

Ubuntu Linux x86_64의 `app/`에서 준비한다. [Flutter 실행 환경](../../research/flutter/README.md)과 [Linux 창](../../research/flutter/desktop.md)에 의존성과 사용 범위를 적었다. 처음 두 줄은 최초 준비에만 쓴다.

```bash
bash research/env.sh python3 -B -m research.flutter.setup
bash research/env.sh python3 -B -m research.flutter.desktop --setup
bash research/env.sh python3 -B -m research.flutter.desktop examples/rallyday/main.dart --size 360 760 --title '금요 탁구'
```

창 크기를 864×640으로 넓혀 진행 중인 판을 이어 간다. 여러 번 직접 실행하려면 새 디렉터리에 로컬 디버그 빌드를 만든다. `preview`, `lib/`, `data/`, `licenses/`를 함께 보관한다.

```bash
bash research/env.sh python3 -B -m research.flutter.desktop examples/rallyday/main.dart --build .local/rally-linux
.local/rally-linux/preview 360 760 '금요 탁구'
```

[한 파일](main.dart)에 `main()`과 위젯 검사용 `buildApp()`이 있다. Flutter 3.50.4, Dart 3.14.4, material_ui 1.5.0과 Noto Sans KR을 사용한다. 인물·라켓·공·트로피는 코드로 그렸다. [원래 의뢰](../../runs/0008/frozen/brief/request.md)를 바탕으로 [두 후속 디자인과 예고 문구](../../research/action-reading.md)를 비교한 뒤 별도로 다듬은 예제다.

## 검증

```bash
bash research/env.sh python3 -B -m unittest tests.rallyday_test -v
```

[회귀 검사](../../tests/rallyday_test.py)에서 19개 시나리오 173개 상태를 독립 셸로 두 번씩 확인했다. 코트나 취소 버튼을 누른 채 키보드로 먼저 득점한 뒤 손을 떼는 조건도 넣었다. 100 대 100부터 102 대 100으로 승리한 뒤 정정해 상대의 103 대 101 승리로 끝냈다. Linux GTK 창 두 경로의 18개와 34개 상태에서 위젯과 AT-SPI의 이름·순서와 탭 가능 여부를 대조했다.

### 점수와 서브 공지

Linux에서 [자동 갱신과 직접 보낸 공지](../../research/flutter/desktop.md#이름이-바뀐-것과-공지가-도착한-것)가 다르게 전달됐다. 웹을 제외한 Linux에서만 플랫폼의 공지 지원과 [접근성 정보 활성화](https://api.flutter.dev/flutter/semantics/SemanticsBinding/semanticsEnabled.html)를 확인하고 득점·정정 직후 한 문장으로 묶어서 알린다. 모바일에서 쓰는 자동 갱신과 동시에 요청하지 않는다.

- 첫 교대에는 자리 교대 요청이, 같은 점수로 되돌리는 정정에는 취소 내용이 들어간다. 양쪽 점수와 서브 또는 승자를 함께 보낸다. 마지막 공을 되돌리면 경기 재개라고 알린다.
- 보완 전후 같은 두 경로의 52개 상태에 Tab으로 초점을 옮긴 두 상태를 더해 비교했다. PNG와 접근성 트리 54쌍은 각각 같았다. 점수가 변한 45개 상태에서 수신한 공지 수는 0건에서 각 한 건으로 바뀌었다. 시작·화면 크기 변경·경기 뒤 막힌 입력·초점 전환은 추가 공지 없이 지나갔다. 두 실행 파일을 별도로 빌드해 보완 뒤 162개 파일을 대조했다.
- 자동 검사는 52개 상태의 실제 수신 문장과 무응답을 확인한다. 읽어 주는 도중 다음 공이 들어왔을 때의 발화 여부와 순서는 미확인이다.

### 글자 크기와 남은 범위

360×760과 864×640에서 안전 여백과 글자 배율 3을 함께 적용했다. 숫자와 안내문이 커지는지, 화면 안에 남는지 확인했다. 남는 폭·높이에 맞춰 줄이는 부분이 있어 모든 글자가 세 배로 커지지는 않는다. 운영체제의 음성 낭독, 실제 기기 전환, 현장에서 선수들이 지시를 따랐는지는 미확인이다.
