# 오린 선을 따라가며 원본 네 장을 검산하기

[밤여백 의뢰](../runs/0010/frozen/brief/request.md)에서 손님은 직접 오린 뒤 무늬를 보고 나서 같은 종이를 다시 손보려고 한다. **손을 뗐을 때 생긴 홈, 펼친 다음 빈자리, 한 번만 되돌릴 때 남는 모양**이 서로 맞아야 한다.

[환경](README.md)에서 Playwright 1.66.1과 Python·Pillow를 갖춘 뒤 `app/`에서 실행한다. [원본 파일 실행](file-app.mjs)에는 서버가 필요 없다. 각 과정에서 이미 쓴 출력 폴더를 다시 쓰지 않는다. 두 번째 셸을 쓰면 같은 작업 경로를 직접 지정한다.

```bash
set -eu
area=$(mktemp -d .local/snow-XXXXXXXX)
echo "$area"
bash research/env.sh node research/cases/solstice.mjs "$area/core" core
python3 -B -m research.cases.solstice "$area/core"
python3 -B -m research.cases.solstice "$area/core" --vary --margin 4
python3 -B -m research.cases.solstice "$area/core" --vary --margin 8
python3 -B -m research.cases.creases "$area/core"
```

[동작 순서](cases/solstice.mjs)와 [기록](cases/paper-contact.mjs)은 제출한 네 파일을 별도 컨텍스트에서 연다. 한 작품만 볼 때는 Node 명령의 마지막에 `before01`, `before02`, `after01`, `after02` 중 하나를 주고 Python 첫 도구에 `--piece before01`처럼 붙인다. `creases`는 네 작품이 모두 필요하다.

|장면|입력이나 관찰|
|---|---|
|entry, cut|처음 열고 접힌 직선 한 곳에 V를 오린다|
|first, fold|한 번 펼쳐 보고 다시 접는다|
|rim, two, undoing|바깥 호에 치우친 둥근 홈을 내고 펼쳤다가 다시 접는다|
|undone, one, again|방금 낸 홈만 되돌리고 펼쳐 본 뒤 다시 접는다|
|far, latest, keepsake|다른 쪽 호를 오리고 펼친 다음 눈꽃과 시를 한 장으로 남긴다|
|near, U|각각 새 종이에서 꼭짓점에 가까운 V와 최초 V의 양 끝을 공유하는 U를 오려 펼친다|

## 출발점은 입력과 장면이다

- `core/작품-main/엔진폭/record.json`에 원본 파일 SHA-256, 버전, 요청한 좌표와 실제 포인터, 클릭, 문서 이동을 남긴다. 같은 경로의 PNG와 JSON을 확인한다. `-before`, `-mid`, `-held`, `-released`는 각각 직전·도중·끝에서 떼기 전·뗀 직후다. [터치 재생](touch.md)에서 탭은 뗀 뒤 약 90ms 기다리며, 선은 뗀 뒤 별도 대기 없이 찍는다. 촬영과 통신에도 시간이 든다. 끝에서 멈춘 모습을 보고 접촉 종료로 판단하지 않는다.
- 네 작품 모두 [같은 상대 좌표](cases/strokes.mjs)를 썼다. 보이는 왼쪽 접힌 변을 따라 그린다. 세 작품은 가위와 화살표 방향을 따르고 종이 밖에서 돌아오라는 지시대로 양끝을 5px 연장했다. 기울어진 종이는 양끝을 보이는 경계에 잡았다. [장면별 측정](cases/solstice.py)의 `disc`는 펼친 그림 중심과 크기를 별도로 계산한다. 그림과 버튼을 다시 배치하는 기념 화면도 따로 잰다.
- `input`은 원본에 들어간 입력을 확인하라는 표시다. `inspect`는 개수나 단면을 설명하기 어려운 장면을 가리킨다. `counts`는 닫힌 성분 수, 안쪽 0.96R 원에서 빈 구간 수, 그중 바깥과 연결된 구간 수의 조합별 장면 수다. `undo RGB`는 첫 펼침과 되돌려 펼친 장면 사이에 다른 픽셀 수와 채널당 최대 차이다. 출력만으로 사용 성공이나 품질 순위를 정하지 않는다.

## 원판과 반사 두 방법으로 검산한다

[첫 방법](folds.md)은 종이와 배경의 기준색에 투영한 밝기로 빈자리를 찾는다. `--vary`는 경곗값 0.5와 4방향 연결, 0.35·0.65, 8방향, 중심을 대각선으로 각 축 ±0.5px 옮긴 경우까지 여섯 조건을 비교한다. `--margin`은 진단용 원판 밖 여백이다. 원본에서 바깥 점이 잡히면 먼저 좌표와 넓이를 남기고 오리지 않은 종이에서도 같은 지점을 잡는지 확인한다. 원본만으로 생기는 오차를 감추지 않는다.

[두 번째 방법](cases/creases.py)은 실제 전달된 선을 접힌 종이의 좌표로 돌려놓고 열두 면으로 투영한다. 이 네 작품에서 첫 번째 접힌 축은 펼쳐진 원판의 12시 방향과 60° 간격의 다섯 방향이다. 이미 잘린 곳을 보고 축을 정하지 않는다.

- 예상 마스크는 4배 크기의 다각형을 그린 뒤 각 픽셀의 절반 이상을 차지할 때 채운다. 원본 적색 채널이 172 미만이면 빈자리로 보고 안쪽 0.79R 이내, 바깥은 그 밖에서 R−2px까지 비교한다. `interior`와 `rim`은 예상과 관찰의 교집합 넓이를 합집합 넓이로 나눈 값이다. `swapVU`는 V와 U를 바꿔 끼우고 `swapPosition`은 다른 쪽 끝의 경로를 쓴다. `reverse`는 같은 자리에서 깊은 쪽만 뒤집고 `rotate`는 반사 없이 회전만 한다.
- 어느 한 면이라도 틀리는지 보려고 12개 면을 따로 잰다. `U-V`는 0.495R·0.605R에서 접힌 축에 수직으로 잰 구멍 너비의 평균 차다. `outer`는 오린 각도 범위의 80% 지점과 20% 지점에서 깊이 차다. 너비와 깊이 모두 R 단위다. 140·172·205 세 가지 밝기에서 부호와 범위를 비교한다. 각 작품의 종이와 배경이 달라지면 먼저 분리 가능성을 확인한다.

## 별도 진단

```bash
bash research/env.sh node research/cases/solstice.mjs "$area/extra" extra
python3 -B -m research.cases.solstice "$area/extra" --extra
python3 -B -m research.cases.solstice "$area/extra" --extra --margin 4
bash research/env.sh node research/cases/paper-order.mjs "$area/core" "$area/reversed"
python3 -B -m research.cases.paper_order "$area/reversed" --reverse-of "$area/core"
bash research/env.sh node research/cases/paper-return.mjs "$area/core" "$area/taps"
python3 -B -m research.cases.paper_order "$area/taps"
```

- `invalid`는 첫 오림 뒤 안쪽에서 끝난 선과 한 번의 취소, `cancel`은 바깥 호를 오리다 중단하고 다시 그은 뒤 펼치는 일이다. `edge`와 `arc`는 각각 직선과 바깥 호에서 양 끝점을 경계, 5px 바깥, 2px 안, 17px 바깥 중 주 경로와 다른 세 지점으로 옮긴다. `blank`는 배경 점의 영향을 받은 네 번째 작품의 새 원판이다.
- [오린 순서](cases/paper-order.mjs)를 바꿔도 마지막 오림만 되돌릴 수 있는가. 같은 입력 중 두 선의 순서만 바꾸고 다시 접은 모습과 한 번 되돌려 펼친 결과가 각각 얼마나 다른지 본다.
- [연속 탭](cases/paper-return.mjs)은 한 번 오려 펼쳐 놓은 뒤 다시 접는 곳과 그다음 누를 곳을 기록한다. 같은 위치, 되돌리기 위치, 둘이 일치할 때를 각각 `same`, `undo`, `both`로 나눈다. 대기를 120·300·780ms로 달리하고 실제 클릭 간격을 측정한다. 열리는 자리에 있는 버튼과 취소할 것이 남아 있는지 원본 화면과 대조한다. `taps.json`의 `undoAt`은 접혔을 때의 고정 좌표에 있는 버튼이다. 자동으로 다시 펼쳐지면 그 위치가 다른 기능일 수도 있다. 출력의 세 값은 마지막 버튼 ID, 펼침 좌표에서 보이는 버튼 ID와 취소 좌표 버튼의 비활성 상태다. 두 번 누른 사람의 의도는 이 실험에서 알 수 없다.

[실제 선택 위치](../runs/0010/review.md)를 재생할 때에는 작품별로 비어 있는 새 폴더와 짝수 개의 정수 좌표를 준다. 같은 실행에 들어온 중복 좌표는 한 번만 재생한다. 아래 예는 첫 작품의 두 좌표다.

```bash
bash research/env.sh node research/cases/solstice.mjs "$area/points" predict before01 83 707 90 705
python3 -B -m research.cases.solstice "$area/points" --compare "$area/core"
```

직전 장면은 `undoing`, 탭 뒤 장면은 `undone`과 대조한다. 같은 좌표로 정답 동작을 시켜도 시각적 결과나 사용자가 예상한 변화와 다르면 그 차이를 남긴다. 원시 로그와 전체 촬영본은 공개 대상에서 제외한다.
