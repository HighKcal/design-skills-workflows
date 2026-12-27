# 0012 · 주말 가족 판화실 제작 기록

두 편의 제작과 저장을 마치고 사용자 요청으로 **무작위 배정 직전**에 멈췄다. [기존 의뢰](frozen/brief/request.md)와 [사진 다섯 점](frozen/brief/collection.md)을 그대로 사용했다. 화면을 본 독립 독자나 파일 검토자의 판정은 없다. 아래는 제작자와 총괄의 기록이다.

## 2분 동안 손으로 넘기는 두 편

| 자료 | [네 번째 색을 찾아라!](before/out/deck.pptx) | [분홍은 어디에?](after/out/deck.pptx) |
| --- | --- | --- |
| 지정한 스킬 | [0002 기준](frozen/baseline/SKILL.md) | [여섯 번째 후보](frozen/draft/SKILL.md) |
| 제작 코드 | [before](before/out/build.mjs) | [after](after/out/build.mjs) |
| 장별 초 | 12 · 26 · 18 · 24 · 20 · 20 | 13 · 20 · 29 · 23 · 19 · 16 |
| 편집 개체 | 글 18개, 그림 10개 | 글 11개, 그림 9개 |
| 사본에서 수정 | 2장 질문을 ‘어느 부분이 달라졌나요?’로 | 6장 지시를 ‘고른 색을 가족에게 말해 보세요’로 |

두 제작자 모두 앞선 대화를 받지 않고 같은 환경에서 시안 네 장, 전체 초고와 한 차례의 디자인 수정을 거쳤다. 두 번째 수정 기회는 둘 다 쓰지 않았다. JS Artifact Tool과 공통 제작 도구, 각자 지정받은 스킬을 사용했다. 스킬 자동 선택은 시험하지 않았다.

- **네 번째 색을 찾아라!** 첫 질문에서 답이 보이지 않도록 세 종이를 함께 보여 주는 안을 뒤로 미뤘다. 2장 오른쪽의 꽃이 3장 카민 종이로 넘어갈 때 거의 같은 자리에 있도록 사진 위치를 조정했다. 4장에서는 처음 본 아이의 소매를 세 종이에서 찾고 5장에서는 개의 얼굴을 두 번 본다.
- **분홍은 어디에?** 한 번에 한 얼굴을 보여 주면 먼저 본 얼굴을 기억해야 해서 두 얼굴을 함께 놓았다. 3장에서 손가락으로 짚은 오른쪽 얼굴은 4장에도 남는다. 파란 리본이 끝까지 드러나게 확대 범위를 바꿨다. 그림 설명 9개는 내보내기에서 빠져 별도로 복구했고 수선 전후 여섯 화면은 같았다.

## 저장 확인

두 파일을 다시 열고 Ubuntu에서 LibreOfficeDev 26.8과 Poppler로 렌더링한 12장을 미리보기와 대조했다. Noto Serif CJK KR 두 굵기를 확인했다. 물음표 간격이 조금 다르지만 줄이 늘거나 잘린 곳은 없었다. 각 파일의 내장 사진은 제공된 다섯 JPEG와 일치하고, 모든 장의 노트에 대사와 시간, 사진의 출처 및 소장번호가 있다. 사본을 다시 열어 보니 바꾼 장만 화면이 달라졌고 양쪽 모두 노트가 유지됐다.

기준판 소스의 그림 설명은 저장된 PPTX의 그림 10개에서 대체 텍스트로 남지 않았다. 후보판은 9개 모두 남았다. 비교를 위해 원본은 그대로 보관한다. 실제 아이들의 반응, 수업 소요 시간, 뒷자리에서의 식별과 Microsoft PowerPoint 상영은 확인하지 않았다.

## 재개 방법

다음 실행자가 기존 0012를 이어서 진행할 때 쓴다. 먼저 루트 AGENTS.md의 Git 상태 확인과 [실행 절차](../../PPT_Design_Workflow.txt)를 따른다. 아래는 `ppt/` 디렉터리의 Bash 기준이다. 현재 컴퓨터에 저장된 화면은 그대로 쓴다. Git으로만 이어받아 화면 폴더가 없으면 저장된 PPTX를 다시 렌더링한다. 아래 확인은 원본이 바뀌었거나 화면이 다르면 중단된다. 환경이 바뀌었다면 이전 기록은 보존하고 렌더러와 글꼴, 실제 화면 차이를 확인한다.

```bash
source tools/runtime.sh
python3 lab.py status
python3 - <<'PY'
from pathlib import Path
from shutil import copytree
import lab
from tools.render import render
r = Path('runs/0012')
assert lab.paths()[-1] == r.resolve()
state = lab.read(r)
assert state['stage'] == 'making' and not (r / 'pair').exists()
lab.unchanged(r.resolve(), state)
expected = {
    'before': ('1990a8fb646358a192a32f7f65c8c838b1e556647949eb6f7e09af7136abdb9b', '8e5e2e17051619060c0401a361ac0438cca9534a70555137ad50ea61cdd05d20'),
    'after':  ('2a6fb80c019730049192491a00b5bc1080ff09546a5f9f00d715be4e764d8c81', 'dc517d9f1781aea5dfa188cd0a2aefa0529b85d4b80d5368198ed8ae189bd8fc'),
}
for side, (out_hash, view_hash) in expected.items():
    out, views = r / side / 'out', r / side / 'views'
    assert lab.signature(out) == out_hash
    if not views.exists():
        dest = Path('.work') / ('restore-0012-' + side)
        render(out / 'deck.pptx', dest)
        assert lab.signature(dest / 'views') == view_hash
        copytree(dest / 'views', views)
    assert lab.signature(views) == view_hash
    print(side, '확인 완료')
PY
```

양쪽에서 ‘확인 완료’가 나온 뒤 **재개 시 한 번만** `python3 lab.py pair`를 실행한다. 이미 reviewing이면 같은 순서로 계속한다. `begin`이나 원본 재제작은 필요 없다.

[사전 검토 계획](frozen/bench/plan.md)의 순서를 지킨다. 검토자에게 이 기록, 저장소 이력, 다른 회차, 채택본과 후보의 정보는 보여 주지 않는다.

1. 무작위 배정 이후에만 `pair/A/out/deck.pptx`와 `pair/B/out/deck.pptx`에서 노트의 Notes와 Sources 사이 대사·진행 지시만 분리한다. 로컬의 `.work/0012/reviews/`에 A.txt와 B.txt로 둔다. 그 폴더에 단독·비교 지시문과 추가 질문 초안이 있다. 새 환경에서는 동결 계획의 같은 문맥과 순서대로 준비한다.
2. 새 단독 독자 두 명과 비교 독자 두 명을 독립적으로 배정한다. 화면을 순서대로 표시하고 첫 관람 기록을 저장한 뒤 대사를 준다. 단독 독자는 이후에만 추가 질문, 비교 독자는 두 선택을 저장한 뒤에만 전체 의뢰를 본다.
3. 별도 검토자는 의뢰·자료와 A/B의 PPTX·렌더만 가지고 출처와 내용, 편집을 검토한다. 모두 마친 뒤에만 [절차](../../research/protocol.md)에 따라 review.md를 보존하고 순서를 공개한다. [사전 조건](../../research/replication.md)에 따라 이 회차의 결과와 스킬 채택을 구분한다.
