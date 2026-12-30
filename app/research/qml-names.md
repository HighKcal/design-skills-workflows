# 날짜를 바꿨는데 그대로 보인다면

[막간의 여섯 제작물](../runs/0014/result.md) 중 최초 제출 두 편은 열리지 않았고 두 편은 날짜 행이 겹쳤다. 후속 예제에서도 편집 중인 날짜는 바뀌지만 다른 날의 그림이 남는 일과 일부 시간대가 사라지는 일이 있었다. 각각 이름 하나를 바꿔 동작이 달라지는지 확인했다. 완료한 회차의 판정과 원본은 그대로 두었다.

**다음 Qt 제작에서는 두 안에 같은 시간과 도구를 주고, 보정 기회 안에 실제로 세 줄이 갈리는지와 첫 날짜에서 다른 날로 갔다가 돌아오는지를 본다.** 이름에 관한 경고는 원인을 좁히는 데 쓴다. 날짜 화면이 아니면 반복 항목의 처음·가운데·끝과, 전환 전후 비교할 값 하나를 정한다. 보정 전 상태까지 필요할 때는 실행 전에 최초 구현을 보관한다.

```bash
bash research/env.sh qt -m research.cases.qml_names
bash research/env.sh .local/qt/PySide6/qmllint --ignore-settings --bare -I .local/qt/PySide6/Qt/qml examples/makgan/Main.qml
```

## 2026-12-30 재현

Linux Qt Quick 6.12.1, offscreen, 소프트웨어 렌더러. [대조 코드](cases/qml_names.py)는 작은 QML 17개를 만들고 매번 새 엔진에서 연다. 명시한 경우에만 `pragma ComponentBehavior: Bound`를 넣었다. 행 위치는 화면 기준 텍스트 항목의 y 좌표다. 세 줄이면 위에서부터 30, 88, 146을 의도했다. 그림의 가림이나 글자 획은 별도 확인이 필요하다.

| 선언 또는 참조 | 기본값 | Bound | 이름을 바꾼 결과 |
| --- | --- | --- | --- |
| `Item`에 `property int left` | 열리지 않음 | 열리지 않음 | `rowY`는 두 조건 모두 세 줄 |
| `function top(i)` | 세 줄 모두 0 | 세 줄 모두 0 | `rowY(i)`는 두 조건 모두 세 줄 |
| 바깥 `id: left`, 반복 항목에서 `left.rowY` | 세 줄 모두 0 | 세 줄 분리 | `agenda.rowY`는 두 조건 모두 세 줄 |
| 옆의 `id: reading`, 시각 계산에 같은 이름의 값 `reading`을 씀 | 한 줄이 0 | 한 줄이 0 | `timeline.reading`으로 지정하면 두 조건 모두 60 |

[Item의 앵커](https://doc.qt.io/qt-6/qtquick-positioning-anchors.html)와 [QML의 이름 해석](https://doc.qt.io/qt-6/qtqml-documents-scope.html)을 대조했다. `left`와 `top`은 이미 앵커로 쓰인다. 세 번째 예의 반복 항목에서는 [ComponentBehavior](https://doc.qt.io/qt-6/qtqml-documents-structure.html#componentbehavior)의 설정에 따라 바깥 식별자와 안의 속성 중 먼저 찾는 쪽이 달라진다. 두 번째와 네 번째 예에서도 이 설정만 바꿔 봤지만 문제가 남았다.

날짜 단추는 한 창에 `monday: 1`과 `onMonday: page === monday`를 둔다. 단추 가운데를 두 번 눌렀다. 원안과 대조 두 개 모두 `page`는 0 → 1 → 0으로 바뀌었다. **원안의 단추 글에는 세 번 모두 false가 표시됐다.** `onMonday`만 `isMonday`로 바꾸거나 `monday`만 `dayIndex`로 바꾸면 가운데만 true다. 세 경우 모두 Qt 실행 메시지는 없었다. [신호 처리 문법](https://doc.qt.io/qt-6/qtqml-syntax-signals.html#receiving-signals-with-signal-handlers)과 [6.12.1 컴파일러의 처리](https://github.com/qt/qtdeclarative/blob/v6.12.1/src/qml/qml/qqmltypecompiler.cpp#L319-L420)에서 처리기 이름에 대응하는 후보에 같은 객체가 선언한 속성 이름도 포함되는 것을 확인했다.

## 경고를 다루는 방법

- [qmllint](https://doc.qt.io/qt-6/qtqml-tooling-qmllint.html)의 기본 종료 값은 17개 모두 0이었다. JSON의 `success`와 경고 이름도 읽는다. 선언에는 `property-override`, 마지막 시각 계산에는 `id-shadows-member`, 파생 날짜 값에는 `signal-handler-name-clash`가 나왔다.
- 반대로 `id: left`에 Bound를 더하면 세 줄이 분리돼도 `id-shadows-member`가 나온다. 올바른 `agenda.rowY`도 기본값에서 `unqualified`가 나왔다. `--max-warnings 0`으로 모든 경고를 실패로 돌리면 이 경우도 탈락한다.
- 최초 제출 여섯 편에는 `property-override`가 세 편에 있었다. 나머지 행 겹침의 경우 작은 예의 `missing-property`가 작품 전체에서는 보이지 않았다. `unqualified`만 11건이었다. 첫날을 눌러 보고 다른 날짜에 같은 행이 남는지, 세 줄을 실제로 따로 읽을 수 있는지까지 확인해야 하는 이유다. 다른 Qt 버전과 사전 컴파일 결과는 확인하지 않았다.
