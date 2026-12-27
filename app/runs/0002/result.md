# 0002 · 두 쪽달 중 어느 조각을 다시 집을까

**보류** · [후보를 쓴 A](after/out/main.py)는 위치 대조, 오선택 안내와 키보드 복귀에 강했다. [스킬을 쓰지 않은 B](before/out/main.py)는 빈칸 표시, 완성 견본과 작업 재개에 강했다. [세 검토자의 독립 원문](review.md)에서 정지 화면·구현과 직접 사용의 판단이 갈렸다. 두 과제에서 일관된 우세를 확인하지 못해 기준은 계속 스킬 미사용이다.

| GTK 창과 장면 | A | B |
|---|---|---|
| 780×560, 5칸 | [좌표와 번호를 한 칸에](after/views/01.png) | [빈칸 +, 놓은 칸 ✓](before/views/01.png) |
| B4에 17번 시도 | [틀린 천과 다시 고를 천에 테두리](after/views/02.png) | [어느 쪽이 다른지 두 줄에 대조](before/views/02.png) |
| 1320×850, B4와 B3 추가 | [B3 완료 안내 옆에 되돌리기](after/views/03.png) | [넓은 작업판과 상단 되돌리기](before/views/03.png) |
| 780×560, 12칸 | [마지막 C3와 17번을 명시](after/views/04.png) | [틈 없는 천의 전체 무늬](before/views/04.png) |

## 무엇을 비교했나

[독립 설계한 요청](frozen/brief/request.md)은 0001 판정 전에 작성했다. [같은 후보](frozen/draft/design-app-flows/SKILL.md)를 새 제작자 한쪽에 명시적으로 제공했다. [사전 조사](../../research/evidence.md)에서 색만으로 구분하기 어려운 유사한 대상, 같은 수량에서도 달라질 수 있는 항목, 중단 후 이어갈 위치를 골랐다. 숫자와 실제 도형을 각각 확인한다. 수량·자리·방향 오류, 잘못된 천의 확정, 필수 작업 손실은 채택을 막는다. 익명 사용 관찰과 구현에서 구체적인 이득이 일관되고 독립 과제에서도 이어질 때만 채택한다.

다른 대화 이력과 실행 환경을 쓴 두 제작자에게 같은 모델 설정, 도구, 과제, 흐름 분리와 최초 구현 후 한 번의 점검·보정 기회를 줬다. 각 제출 시 사본과 지문을 보관하고 최종 사본만 비교했다. 실제 소요 시간과 생성량은 다르다.

- A는 [자리 먼저](exploration/after/place.py)와 [천 먼저](exploration/after/piece.py)에서 A2에 71번을 잘못 놓은 뒤 17번을 넣었다. 첫 흐름은 세 번, 둘째는 네 번 눌렀다. 자리 먼저를 택했다. 최초 구현에서 이 장비의 Cairo 변환기 부재로 무늬가 나타나지 않았고 창도 충분히 줄어들지 않았다. 보정본은 메모리 텍스처와 가변 치수를 쓴다.
- B는 [자리 먼저](exploration/before/place.py)와 [천 먼저](exploration/before/fabric.py)에서 같은 방향 착오를 C3으로 비교했다. 세 번 대 네 번으로 자리 먼저를 기본 안내로 남기고 천 먼저도 허용했다. 보정할 때 완성 조각의 어두워짐과 창을 다시 줄일 때의 최소 높이 문제를 고쳤다.

| 사본 SHA-256 | 최초 | 마지막 |
|---|---|---|
| A | `ddecba1658041b52fc04248b5e374503985a8dcdeeb98c27d79dfc22aabff817` | `496985363b093ac0eb58d21f9a3fd56bb53eb5c75e598441797c2c7d2a9f39d0` |
| B | `da785793b08c615f88eadedab4b549a60a1b65dc39f4396b7e2b9f66b032443d` | `10567c64b29e954fab8f880304893eaf45270fb0e31108152c59de532b04671f` |

## 재현 및 결과

저장소의 `app/`에서 [환경 구성](../../research/README.md) 후 실행한다. 두 앱이 같은 데이터 경로에 다른 형식으로 기록하므로 **반드시 데이터 폴더를 나눈다**. 아래 검사는 매번 새 데이터로 시작한다.

```bash
bash research/env.sh node research/cases/quilt.mjs runs/0002/after/out/main.py .local/replay2-a
bash research/env.sh node research/cases/quilt.mjs runs/0002/before/out/main.py .local/replay2-b
bash research/env.sh node research/cases/quilt-keys.mjs runs/0002/after/out/main.py runs/0002/before/out/main.py
bash research/env.sh node research/cases/quilt-save.mjs runs/0002/after/out/main.py runs/0002/before/out/main.py
python3 -B -m research.archive 0002 --rebuild
```

PyGObject·GTK 4·Cairo를 갖춘 Linux 데스크톱에서는 각각 다음처럼 연다. 여기서는 직접 디스플레이 대신 GTK 4.22.4 Broadway에서 조작했다.

```bash
XDG_DATA_HOME="$PWD/.local/workbench-a" python3 -B runs/0002/after/out/main.py
XDG_DATA_HOME="$PWD/.local/workbench-b" python3 -B runs/0002/before/out/main.py
```

- **기본 경로** 양쪽 모두 14개 시점의 실제 버튼과 수량, 표시한 진행, 저장 순서를 확인했다. B4에 17번을 잘못 골라도 재고는 그대로였다. 71번으로 고치고 B3에 31번을 놓아 7칸을 만들었다. 넓힌 창에서 B3만 빼고 종료한 뒤 B4가 남은 6칸에서 재개했다. B3·C2·A2·B1·A3·C3을 채워 작은 창에서 전 품목 0장을 확인했다. 17번의 곧은 변이 왼쪽, 71번이 오른쪽임을 캡처와 Cairo 코드에서 따로 확인했다.
- **창** GTK 할당은 780×560과 1320×850, 바깥 장식과 그림자까지 담긴 캡처는 808×589와 1348×879였다. 지정한 단계에서 잘린 라벨 후보와 GTK 경고는 없었다. 마우스 조작으로 B3를 놓은 직후 양쪽 모두 초점이 없었다.
- **키보드** 새로 실행해 Tab·Enter로 B3에 마지막 31번을 놓았다. A는 자리까지 Tab 3회, 천까지 2회 후 A2에 초점이 갔다. B는 7회, 6회 후 초점이 사라지고 다음 Tab은 견본 보기로 갔다. 독립 검토에서도 Space로 같은 차이를 확인했다. 이 순서는 특정 시작 위치에서 잰 값이며 작업 시간이나 선호를 가리키지 않는다.
- **추가 실패 진단** 검토에서 발견한 문제를 새 임시 폴더에서 재현했다. 완성 직후 저장할 수 없게 하고 한 장을 빼면 A는 11칸을 보이며 저장 실패와 재시도를 표시했다. 재시도하면 기록과 일치했지만 재시도 없이 종료하면 다시 12칸이었다. B는 화면과 기록 모두 12칸을 지켰지만 완성 안내가 오류를 가렸다. 이는 판정 이후 고치는 후속 과제다. 두 원본은 그대로 뒀다.

자동 호출, 실기, 실제 공방의 판단 속도와 사용자 선호는 미확인이다. 다음 버전에서는 정확히 대조할 대상과 전체 상태의 가시성을 함께 살피고, 비활성화 직후의 다음 조작과 저장 실패 뒤 다시 연 기록을 따로 검사한다.
