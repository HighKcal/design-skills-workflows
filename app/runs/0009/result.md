# 0009 · 두 번 찍는 밤

**채택 보류.** [야시장 의뢰](frozen/brief/request.md)에서 손님 역할의 검토자들은 선택 전에 다리 모양을 짐작할 수 있는지에 주목했다. 인쇄자는 겹친 그림을 보고도 판 두 장을 따로 확인해야 했다. [독립 검토](review.md)에서 이 두 일에 같은 제품이 늘 선택되지는 않았다. 이 문서에서 손님과 인쇄자의 반응은 역할을 맡은 AI의 관찰이다. 실제 참여자와 실물 인쇄는 미확인이다.

|편집과 인계|첫 번째 독립 제작|두 번째 독립 제작|
|---|---|---|
|[다섯 번째 후보](frozen/draft/design-app-flows/SKILL.md) A|[A1](after/out/01/MainActivity.java) · [선택](after/views/01/01.png) · [두 판을 떼어 보여 주기](after/views/01/02.png)|[A2](after/out/02/MainActivity.java) · [아치와 봉투](after/views/02/01.png) · [판 순서와 방향](after/views/02/02.png)|
|제작 스킬 미사용 B|[B1](before/out/01/MainActivity.java) · [밝은 세 칸](before/views/01/01.png) · [절취선 있는 주문표](before/views/01/02.png)|[B2](before/out/02/MainActivity.java) · [겹쳐 찍은 기와](before/views/02/01.png) · [꿈과 방향 한 줄](before/views/02/02.png)|

[![B1의 밝은 세 칸과 작은 판 그림](before/views/01/01.png)](before/views/01/01.png) [![A1의 두 판과 진행 방향](after/views/01/02.png)](after/views/01/02.png)

왼쪽은 B1에서 고르는 첫 장면, 오른쪽은 A1에서 왼쪽으로 가는 달을 인계한 장면이다. 두 작품의 장점을 골라 보였다. 같은 입력에 대한 각 작품의 여섯 화면은 `views/01`과 `views/02`에서 같은 순번끼리 비교한다.

## 배정 공개 후 해석

- 처음 본 인계에서는 네 쌍 모두 A가 읽기 좋았다. A1은 겹친 그림을 두 판으로 분리해 이름 바로 옆에 놓았다. A2는 판 순서와 ‘다홍 판의 방향’을 분명히 썼다. 양쪽 모두 실제 수정 요청에서 짚은 첫 좌표가 맞았다. 인계 선호를 잘못 집은 판의 수나 빨리 읽은 시간으로 바꿔 말할 수 없다.
- 첫 제품은 B1이 두 후보를 모두 앞섰고 B2도 A1을 앞섰다. A2와 B2만 놓고 보면 A2를 쓰고 싶었고 엽서는 B2를 갖고 싶었다. B1과 A2를 직접 쓸 때에는 **아직 고르지 않은 판을 읽는 일**과 **이미 고른 세 칸을 훑는 일**에 서로 다른 장점이 있었다.
- 같은 줄의 크게 보이는 그림을 누르면 어떤 판이 나올지, 그 그림이 실제 조합과 달라지는 경우를 따로 시험할 가치가 있다. [작은 그림과 실제 결과에 대한 외부 근거](../../research/evidence.md#19-작은-그림을-보고-고르는-것과-큰-그림에서-확인하는-것)와 연결된다. 스킬의 표식·비교·중복 실행 지시 중 어느 문장이 어느 결과를 냈는지는 이 대조로 분리할 수 없다.
- B의 두 작품 모두 인계 직후 같은 곳의 연타로 선택을 잃었다. A의 두 작품에는 재탭을 걸러내는 코드가 있었다. A2에서도 24px 차이면 초기화됐다. 별도 진단에서 드러난 현상으로 필수조건을 바꾸지 않았다. 빠른 수정·교대 의도까지 막지 않으면서 선택 손실을 막는지 다음에 본다.
- [사전 결정](../../research/iterations.md#다섯-번째-후보)에 따라 후보를 그대로 보존한다. 이번 의뢰에서 첫 판독을 넘어서는 반복 우세는 입증되지 않았다. 제작 때 보지 않은 두 번째 의뢰에도 같은 후보를 제공한다. 설치된 스킬의 자동 활성화나 브라우저 검사 도구는 시험하지 않았다.

## 제작 과정과 대조의 한계

같은 기본 모델을 별도 대화와 작업 경로에 배정했다. 시작 순서를 한 번 추첨해 B1 → A1, 이어 A2 → B2로 바꿨다. 각자 같은 Java 17 / API 35 도구로 모형을 탐색하고 최초 소스를 보존했다. 그 뒤 한 차례씩 원인을 모아 보정하고 제출을 잠갔다. 제작자 스스로 추가로 본 예와 공통 검사를 분리했다.

|작품|최초 → 최종 SHA-256 앞 8자|시간 약|검토한 대안과 변경|
|---|---|---|---|
|B1|`48c1b9eb` → `f4c476da`|19분|두 판을 넘겨 고르는 모형에서 한 화면 세 줄로 바꿨다. 붕어를 줄이고 버들과 봉투 위치를 고쳤다. 방향을 바꾸면 작은 그림도 바뀐다.|
|A1|`698089ef` → `d5f6ec5c`|19분|탭으로 한 줄씩 펼치는 모형보다 세 줄을 함께 쓸 때 이동이 두 번 줄었다. 선택한 칸을 가득 채운 색이 엽서만큼 눈에 띈다고 보고 테두리와 체크를 골랐다. 다른 검토에서는 색이 옅은 선택 칸을 다시 살펴야 했다.|
|A2|`0b6d298a` → `09f114a5`|19분|단계별 선택과 세 쌍을 한 번에 보여 주는 모형을 대조했다. 같은 문구로 바탕을 바꿔 어두운 쪽에 종이를 놓았다. 연타 손실을 발견하고 인계 후 근거리 재입력을 막았다.|
|B2|`c7a91fef` → `2edfd20c`|21분|단계별 선택보다 고치기 쉬운 세 줄을 골랐다. 작은 폰에서 그림을 빼고 선택색과 이름에 공간을 줬다. 부모 영역에서 배경을 그리도록 고쳤다.|

B2 최초 실행은 `Typeface.create` 세 인자 호출의 첫 인자를 두 곳에서 `"sans-serif"`에서 `Typeface.SANS_SERIF`로 바꿔야 했다. 이 최소 컴파일 정정 후 공통 보정 기회를 적용했다. 둘째 짝은 두 최초 제출 뒤 도구 사용법 문의가 있어 양쪽에 똑같이 `{"fontScale":1.3}`을 안내했다. 첫 짝에는 이 추가 안내가 없었다. 공통 기본 글자 크기와 보정 횟수는 같다. A1·A2·B2에서 첫 버튼이 제대로 안 보이는 문제가 있었고 각각 직접 고쳤다. [최소 재현](../../research/android/README.md#눌리는데-글자가-보이지-않는-버튼)을 전달하지 않았다.

## 재현

[환경 준비](../../research/android/README.md)와 [일회용 패키지 도구](../../research/android/package.md)를 사용한다. 다음은 `app/`에서 Bash로 실행한다. 최초 준비 뒤에는 외부 자료가 필요 없다. APK는 전용 시험용이며 일회 서명으로 매번 다르다. 화면 대조용 공통 호스트와 앱별 APK는 분리했다.

```bash
bash research/env.sh android-setup
bash research/env.sh python3 -B -m research.android.package --setup
python3 -B -m unittest tests.test_overprint tests.test_separations
python3 -B -m research.archive 0009
```

```bash
set -euo pipefail
r=runs/0009
d=$(mktemp -d .local/postcard-XXXXXXXX)
echo "$d"
bash research/env.sh python3 -B -m research.android.package --test-resources "$d/host.apk"
for code in after01 after02 before01 before02; do
    side=${code%??}
    index=${code: -2}
    src="$r/$side/out/$index/MainActivity.java"
    cfg="$r/controls/$code.json"
    dir="$d/$code"
    mkdir -p "$dir/trial/res"
    case $code in
        after01) id=cinderpath ;;
        after02) id=ropedock ;;
        before01) id=jettysun ;;
        before02) id=waxberry ;;
    esac
    cp "$src" "$dir/trial/"
    sed "s/postcardcinderpath/postcard$id/" "$r/controls/AndroidManifest.xml" > "$dir/trial/AndroidManifest.xml"
    bash research/env.sh python3 -B -m research.android.package "$dir/trial" "$dir/local.apk"
    bash research/env.sh python3 -B -m research.cases.overprint "$src" "$cfg" "$dir/all" --resources "$d/host.apk" --cards "$dir/paper"
    bash research/env.sh python3 -B -m research.cases.separations "$src" "$cfg" "$dir/all" "$dir/samples" --resources "$d/host.apk"
done
```

재검산은 같은 원본·경로·호스트를 지정한 마지막 두 명령에 `--verify-only`를 더하고 `--cards`와 그 인자를 빼면 된다. [종이·화면 차이 목록](../../research/cases/overprint.py)과 [교점 색상](../../research/cases/separations.py)은 직접 확인한다. 경로 대조가 끝났다는 이유로 그림이나 선호를 통과 처리하지 않는다.

- 새 폴더에 다시 빌드해 네 작품의 `trial`, `all`, `samples`, `paper`에서 최초 실행과 경로·내용 지문이 일치했다. 원본 실행 496장, 판을 껐다 켜는 경로 960장과 부속 기록을 포함한다. 같은 입력을 반복한 진단 장면을 별개의 그림으로 세지 않는다.
- `all/360/cycle`에서 `e0, p5, e5, p6`, `all/412/cycle`에서 `e3, p4`가 공개 화면 01…06이다. `e`는 편집, `p`는 인계다. 그림 검토용 `paper/`는 360 편집의 0, 3, 5, 6번이다. [실행 중 한 번씩 조작](../../research/android/README.md#화면만-보고-한-번씩-조작하기)과 [익명 자료 복원](../../research/archive.py)을 참고한다.
- 다음은 [검토](review.md)의 독립 판단을 공통 우선순위로 검산한다. 사례를 여러 표로 가중하지 않는다.

```bash
python3 -B -m research.repeat <<'DATA'
{
  "required": {
    "환경·오프라인": ["pass", "pass", "pass", "pass"],
    "그림·교차색·진행": ["pass", "pass", "pass", "pass"],
    "첫 견본·선택 유지": ["pass", "pass", "pass", "pass"],
    "두 판·방향 인계": ["pass", "pass", "pass", "pass"],
    "수정·다시 열기·교대": ["pass", "pass", "pass", "pass"]
  },
  "differences": {
    "제품": "BBBA",
    "그림": "??BB",
    "선택·수정": "BB?A",
    "인쇄·교대": "AAA?"
  }
}
DATA
```
