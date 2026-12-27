# PPTX 목록에서 놓치기 쉬운 세 가지 구분

`inspect_deck.py`의 수정 전 동작을 확인했다. 저장 문자열을 찾았어도 단위가 화면에 보이는지, 빈 칸에 내용을 넣어야 하는지, 축 레이블과 값이 어떻게 짝을 이루는지는 따로 확인해야 한다.

## 관찰과 검토 기준

1. **도형에 적힌 단위** · 표시 슬라이드에 “단위는 만 원”을 넣었다. 일반 도형, 숨긴 도형, 숨긴 그룹 안의 도형은 세 경우 모두 `hidden=false`, `text=["단위는 만 원"]`이었고 슬라이드 결과 전체가 같았다. `_slide`가 확인한 숨김 속성은 슬라이드의 `show`뿐이었다. 저장 문구는 유지하되 도형과 상위 그룹 중 어디에 숨김 표시가 있는지 구별하면 검토자가 발표 화면과 대조할 대상을 좁힐 수 있다. [Microsoft의 p:cNvPr 설명](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.presentation.nonvisualdrawingproperties?view=openxml-3.0.1)은 도형과 그룹에 이 요소를 둘 수 있으며 `hidden`이 표시 여부를 지정한다고 설명한다.

2. **병합한 표 머리글** · “상반기” 옆을 비운 표와 두 칸을 가로로 병합한 표가 똑같이 `[[["상반기", ""]]]`로 나왔다. `_slide`는 각 칸의 문자열만 수집했다. 빈 문자열을 누락으로 세기 전에 첫 칸의 `gridSpan`과 다음 칸의 `hMerge`를 함께 확인한다. 표의 행과 열 좌표에 병합 정보를 붙이면 검토자가 병합된 머리글에 중복 입력하는 일을 피할 수 있다. [Microsoft의 표 셀 구현 설명](https://learn.microsoft.com/en-us/openspecs/office_standards/ms-oe376/de4562ba-7901-48df-9803-414ded131f2b)은 가로 병합의 첫 열과 나머지 열에서 `hMerge`가 어떻게 달라지는지 명시한다.

3. **다단계 차트 축** · 값은 4와 5 두 개다. 분기와 연도를 별도 단계로 저장해도 `_chart`는 모든 하위 `c:pt`를 모아 `cat=[["0","1분기"],["1","2분기"],["0","2026"]]`으로 반환했다. 인덱스를 키로 합치면 “1분기”가 “2026”에 덮일 수 있다. [Microsoft의 다단계 문자열 캐시 설명](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.drawing.charts.multilevelstringcache?view=openxml-2.20.0)에 따라 각 `c:lvl`의 경계와 원래 인덱스를 보존하면 두 단계의 0을 구별할 수 있다. 저장되지 않은 연도 레이블을 임의로 채우지 않고 원본 축과 대조한다.

## 재현

검사기 SHA-256 앞 12자리 `e9e3243d7426`에서 기존 단위 검사 6건이 통과했다. 아래 세 사례는 수정 전 결과를 비교하기 위한 관찰용 코드다. 검사기가 추가 정보를 보고하면 해당 필드도 비교한다. `ppt/`에서 실행하며 테스트의 메모리 ZIP 헬퍼와 축약한 XML 조각만 쓴다.

```bash
source tools/runtime.sh
python3 -B - <<'PY'
from runpy import run_path
h = run_path('tests/test_inspect_deck.py')
original = run_path('runs/0001/frozen/draft/scripts/inspect_deck.py')

def read(body, chart=''):
    parts = h['fixture']()
    parts['ppt/slides/slide2.xml'] = h['slide'](body)
    if chart:
        parts['ppt/slides/_rels/slide2.xml.rels'] = h['rels'](('ch', 'chart', '../charts/c.xml'))
        parts['ppt/charts/c.xml'] = chart
    return original['inspect_deck'](h['archive'](parts))['slides'][0]

def group(g, s):
    return read(
        f'<p:grpSp><p:nvGrpSpPr><p:cNvPr id="2" name="G" hidden="{g}"/></p:nvGrpSpPr>'
        f'<p:sp><p:nvSpPr><p:cNvPr id="3" name="S" hidden="{s}"/></p:nvSpPr>'
        '<p:txBody><a:p><a:r><a:t>단위는 만 원</a:t></a:r></a:p></p:txBody></p:sp></p:grpSp>')

def frame(data):
    return ('<p:graphicFrame><a:graphic><a:graphicData>' + data +
            '</a:graphicData></a:graphic></p:graphicFrame>')

def table(span, merge):
    return read(frame(
        f'<a:tbl><a:tr><a:tc gridSpan="{span}"><a:txBody><a:p><a:r><a:t>상반기</a:t>'
        f'</a:r></a:p></a:txBody></a:tc><a:tc hMerge="{merge}"/></a:tr></a:tbl>'))

def pt(i, v):
    return f'<c:pt idx="{i}"><c:v>{v}</c:v></c:pt>'

chart = (
    f'<c:chartSpace {h["NS"]}><c:chart><c:plotArea><c:barChart><c:ser><c:cat>'
    '<c:multiLvlStrRef><c:f>Sheet1!$A$2:$B$3</c:f><c:multiLvlStrCache><c:ptCount val="2"/>'
    f'<c:lvl>{pt(0, "1분기")}{pt(1, "2분기")}</c:lvl><c:lvl>{pt(0, "2026")}</c:lvl>'
    '</c:multiLvlStrCache></c:multiLvlStrRef></c:cat>'
    f'<c:val><c:numLit><c:ptCount val="2"/>{pt(0, 4)}{pt(1, 5)}</c:numLit></c:val>'
    '</c:ser></c:barChart></c:plotArea></c:chart></c:chartSpace>')

a = group('0', '0')
print(a == group('0', '1') == group('true', '0'), a['hidden'], a['text'])
b = table(1, 0)
print(b == table(2, 1), b['tables'])
print(read(frame('<c:chart r:id="ch"/>'), chart)['charts'][0]['series'][0])
PY
```

확인 범위는 XML 추출 결과다. 실제 파일의 규격 적합성, PowerPoint 렌더링과 재생, 편집 후 저장, 세로 병합 및 원본 통합 문서와의 일치는 검증하지 않았다.
