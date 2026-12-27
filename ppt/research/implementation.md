# 화면에서 답을 찾고, 원본에서 고칠 수 있는가

2026-12-27 · 발표자료 제작 스킬에 대한 독립 반론 조사

**권고**  독자가 내릴 결정과 그 근거를 먼저 묻는다. 그다음 내보낸 파일에서 같은 근거가 보이는지, 지정한 부분만 바꿔도 의미와 화면이 유지되는지 확인한다. 세 결과를 따로 기록한다. 요일 하나가 틀려도 상자 배치만 따지면 더 높은 점수가 나오는 사례를 아래에서 재현했다.

공개 스킬 두 개와 평가법 세 개의 원문을 읽고 GitHub의 해당 커밋에서 함수와 줄 번호를 다시 확인했다. 아래의 관찰은 공개 코드·절차의 범위에 한정된다. 직접 실행한 부분은 합성 입력에 대한 Python 표준 라이브러리 검사다. 외부 프로젝트 전체 실행, 실제 PPTX 편집·렌더링, PowerPoint 실기, 청중 반응은 이 조사에서 측정하지 않았다.

## 공개 구현이 보장하는 범위

### PPTAgent가 검토한 파일과 전달한 파일을 연결하는 방식

- **관찰**  [제작·수정 절차](https://github.com/icip-cas/PPTAgent/blob/beadb5eca51531f6c6e6a4074fef8aaf4805d092/skills/pptagent/SKILL.md#L29-L53)는 청중과 메시지 결정, 장별 HTML 검토, 내보낸 자료 검토를 구분한다. [입력 기록](https://github.com/icip-cas/PPTAgent/blob/beadb5eca51531f6c6e6a4074fef8aaf4805d092/skills/pptagent/scripts/pptagent_runtime/core.py#L93-L107)에는 작업 조건과 장별 원본 외에 공용 자원이 포함된다. [최종 판정](https://github.com/icip-cas/PPTAgent/blob/beadb5eca51531f6c6e6a4074fef8aaf4805d092/skills/pptagent/scripts/pptagent_runtime/core.py#L459-L500)은 산출물과 입력이 검토 당시와 일치하는지 확인한다. 미완성 초안의 전달 허용과 전체 검증 완료는 서로 다른 값이다. [검토 판정 함수](https://github.com/icip-cas/PPTAgent/blob/beadb5eca51531f6c6e6a4074fef8aaf4805d092/skills/pptagent/scripts/pptagent_runtime/visual.py#L15-L42)는 판정 양식과 심각도 간 모순을 검사한다.
- **한계**  [파일 구조 검사](https://github.com/icip-cas/PPTAgent/blob/beadb5eca51531f6c6e6a4074fef8aaf4805d092/skills/pptagent/scripts/pptagent_runtime/core.py#L258-L280)는 ZIP 무결성, 슬라이드 파일명에 맞는 부품 수, 화면 비율을 살핀다. 순서를 뒤집어도 이 세 값은 유지된다. [모음 이미지 생성](https://github.com/icip-cas/PPTAgent/blob/beadb5eca51531f6c6e6a4074fef8aaf4805d092/skills/pptagent/scripts/pptagent_runtime/core.py#L345-L363)은 네 장씩 묶어 장마다 최대 620×330에 맞추고 왼쪽 위에 번호를 얹는다. [최종 렌더 기록](https://github.com/icip-cas/PPTAgent/blob/beadb5eca51531f6c6e6a4074fef8aaf4805d092/skills/pptagent/scripts/pptagent_runtime/core.py#L412-L430)에는 모음 이미지의 해시가 남는다. [텍스트 모드의 최종 검토](https://github.com/icip-cas/PPTAgent/blob/beadb5eca51531f6c6e6a4074fef8aaf4805d092/skills/pptagent/scripts/pptagent.py#L164-L188)가 외부 시각 모델에 넘기는 것도 이 모음이다. 지시문은 조밀한 페이지의 확대 확인을 별도로 권한다. 개별 페이지 확인 여부나 사실의 정확성을 해시로 입증할 수는 없다.
- **적용**  마지막으로 빌드한 파일, 렌더러·서체 환경, 실제로 본 장을 함께 기록한다. 기본 순서는 [python-pptx의 Slides 반복자](https://python-pptx.readthedocs.io/en/latest/_modules/pptx/slide.html#Slides)처럼 `p:sldIdLst`에서 각 관계의 대상을 따라간다. 숨김 장이나 사용자 지정 쇼가 있으면 의도한 상영 목록과 따로 대조한다. 모음으로 흐름을 본 뒤 최종 파일의 모든 장을 개별 크기로 열어 수치·단위·각주·잘림을 확인한다. 공용 테마·서체·원본 자원이 바뀌면 영향받는 장 전체를 다시 확인한다. 영향 범위가 불명확하면 전 장을 확인한다. HTML 경유나 외부 전송은 이 원리를 적용하는 데 필요하지 않다.

### Anthropic pptx가 내용·구조·화면을 나누는 방식

- **관찰**  [발표 맥락](https://github.com/anthropics/skills/blob/719bc4d770751e89b8937629f83a2f87bcdef070/skills/pptx/SKILL.md#L97-L104)은 발표자 설명이 있는 자료와 독자 스스로 읽는 자료의 정보량을 구별한다. [내용·파일 검사](https://github.com/anthropics/skills/blob/719bc4d770751e89b8937629f83a2f87bcdef070/skills/pptx/SKILL.md#L195-L227)와 [화면 확인과 재변환](https://github.com/anthropics/skills/blob/719bc4d770751e89b8937629f83a2f87bcdef070/skills/pptx/SKILL.md#L235-L267)이 따로 있다. [도형 추출](https://github.com/anthropics/skills/blob/719bc4d770751e89b8937629f83a2f87bcdef070/skills/pptx/scripts/slide_text.py#L52-L67)은 그림 설명과 표·차트까지 다루며 [장별 출력](https://github.com/anthropics/skills/blob/719bc4d770751e89b8937629f83a2f87bcdef070/skills/pptx/scripts/slide_text.py#L84-L104)은 오류 표시와 발표자 노트도 남긴다. [구조 검증](https://github.com/anthropics/skills/blob/719bc4d770751e89b8937629f83a2f87bcdef070/skills/pptx/scripts/office/validators/pptx.py#L28-L75)은 XML, ID, 관계, 콘텐츠 유형, 스키마와 차트를 점검한다. [장별 검사](https://github.com/anthropics/skills/blob/719bc4d770751e89b8937629f83a2f87bcdef070/skills/pptx/scripts/office/validators/pptx.py#L238-L281)는 원본에서 발견한 일부 오류를 걸러 내고 삭제된 애니메이션 대상도 확인한다.
- **한계**  추출문에서 마감일이 검색돼도 그 위치가 노트나 그림 설명일 수 있다. [차트 추출](https://github.com/anthropics/skills/blob/719bc4d770751e89b8937629f83a2f87bcdef070/skills/pptx/scripts/slide_text.py#L34-L49)은 첫 플롯의 범주를 기준으로 행을 조립하므로 범주형 표로 표현하기 어려운 산점도는 좌표 원본과 따로 대조해야 한다. [서체 주의사항](https://github.com/anthropics/skills/blob/719bc4d770751e89b8937629f83a2f87bcdef070/skills/pptx/SKILL.md#L155-L160)도 대체 서체가 줄바꿈에 영향을 준다고 안내한다.
- **적용**  화면, 발표자 노트, 접근성용 설명에서 확인된 정보를 구별한다. 독자에게 필요한 근거가 화면에서 읽히는지 렌더링과 대조한다. 발표용이라면 노트가 맡을 설명을 미리 정하고 실제로 전달됐는지는 별도 관찰로 남긴다. 템플릿에 이미 있던 오류와 새로 만든 오류를 구분하고 전달에 영향을 주는 미해결 문제를 함께 보고한다. 영문 서체 목록을 한글 환경에 그대로 쓰거나 [텍스트 전용 장을 피하라는 조언](https://github.com/anthropics/skills/blob/719bc4d770751e89b8937629f83a2f87bcdef070/skills/pptx/SKILL.md#L184-L189)을 일괄 채점하는 일은 보류한다. 짧은 질문 하나가 목적인 장에서 장식의 유무로 전달 성과를 판단할 근거가 부족하다.

### AutoPresent의 참조 자료 일치도

- **관찰**  [요소 추출](https://github.com/para-lost/AutoPresent/blob/98e0c012e89469863d9c3c8bc87eac967d82b2e6/evaluate/page_eval.py#L56-L77)은 최상위 텍스트 프레임 또는 그림을 대상으로 한다. python-pptx에서 기본 [텍스트 프레임 속성](https://python-pptx.readthedocs.io/en/latest/_modules/pptx/shapes/base.html#BaseShape)은 거짓이며, [표·차트 컨테이너](https://python-pptx.readthedocs.io/en/latest/_modules/pptx/shapes/graphfrm.html#GraphicFrame)는 별도 유형이다. 따라서 제목을 남기고 네이티브 표만 지워도 이 추출 결과는 같을 수 있다. [요소 대응](https://github.com/para-lost/AutoPresent/blob/98e0c012e89469863d9c3c8bc87eac967d82b2e6/evaluate/match.py#L47-L52) 후 [면적 일치도](https://github.com/para-lost/AutoPresent/blob/98e0c012e89469863d9c3c8bc87eac967d82b2e6/evaluate/page_eval.py#L80-L96)는 대응한 양쪽 요소의 면적 합을 전체 요소 면적 합으로 나눈다. [단일 페이지 결과 변환](https://github.com/para-lost/AutoPresent/blob/98e0c012e89469863d9c3c8bc87eac967d82b2e6/evaluate/page_eval.py#L11-L29)에서 유효한 값이 하나도 없는 목록은 콘솔에 N/A로 표시되면서 반환값은 100이 된다. 이 동작은 [기본 출력 경로를 쓰는 단일 페이지 실행](https://github.com/para-lost/AutoPresent/blob/98e0c012e89469863d9c3c8bc87eac967d82b2e6/evaluate/page_eval.py#L136-L139)에 해당한다.
- **적용**  기준 자료의 배치를 유지해야 할 때 위치 변화의 단서로만 사용한다. 자유롭게 다시 구성하는 과제에서는 참조 일치도로 우열을 정하지 않는다. 표·차트의 실제 값과 각 값이 가리키는 대상을 별도로 읽고, 검사 누락은 미검증으로 남긴다.

### SynthGL PPTBench의 편집 후 보존 검사

- **관찰**  [지정 편집 검사](https://github.com/SynthGL/PPTBench/blob/8b16dc5bf91af4ecbc3a7ea9015da8d282bb95e2/src/pptbench/scoring.py#L120-L175)는 합성 자료의 특정 표 셀과 문단을 바꾼 기대본을 만든다. 결과에서 대상 값과 문서 전체의 의미상 변경 범위를 함께 비교한다. [차트 수정 검사](https://github.com/SynthGL/PPTBench/blob/8b16dc5bf91af4ecbc3a7ea9015da8d282bb95e2/src/pptbench/scoring.py#L198-L230)는 계열·데이터 점과 수식을 해석하고 [통합 문서 비교](https://github.com/SynthGL/PPTBench/blob/8b16dc5bf91af4ecbc3a7ea9015da8d282bb95e2/src/pptbench/scoring.py#L319-L347)에서 내장 시트의 셀 값을 대조한다. [원본에 없는 기능](https://github.com/SynthGL/PPTBench/blob/8b16dc5bf91af4ecbc3a7ea9015da8d282bb95e2/src/pptbench/scoring.py#L110-L117)과 [바이트 차이](https://github.com/SynthGL/PPTBench/blob/8b16dc5bf91af4ecbc3a7ea9015da8d282bb95e2/src/pptbench/scoring.py#L446-L462)는 점수에서 제외한다.
- **적용**  편집 요청은 대상, 수정값, 함께 갱신할 항목, 그대로 둘 항목으로 나눈다. 사본을 수정하고 저장한 뒤 다시 열어 대상과 이웃 장·노트·관계·서식을 확인한다. 데이터 기반 차트 수정이 요구되면 원본 셀, 차트에 저장된 값, 실제로 보이는 값이 맞는지 비교한다. [Anthropic의 복제 안내](https://github.com/anthropics/skills/blob/719bc4d770751e89b8937629f83a2f87bcdef070/skills/pptx/SKILL.md#L83-L85)처럼 서로 다른 장이 같은 차트를 참조할 수 있다. 사본의 한 장만 고치는 시험이 필요한 이유다.
- **보류**  이 구현은 [지정된 합성 입력](https://github.com/SynthGL/PPTBench/blob/8b16dc5bf91af4ecbc3a7ea9015da8d282bb95e2/src/pptbench/scoring.py#L35-L53)에 맞춰져 있다. 자유로운 재설계까지 원본의 모든 구조와 같아야 한다고 요구하면 의도한 개선도 실패한다. 저장 과정에서 생기는 메타데이터 차이만으로 실패를 선언하지 않는다. 같은 파일을 검토했다는 증빙에는 해시가 유용하고, 편집 후 변경이 적절했는지는 별개로 조사한다.

### SlidesGen-Bench의 원문 질문과 편집 단계

- **관찰**  [QuizBank 절차](https://github.com/YunqiaoYang/SlidesGen-Bench/blob/b202e60c39e19c5f9da57029fe53ff189e6642b0/README.md#L87-L108)는 문서에서 개념·데이터 문제를 만들고 슬라이드에서 추출한 자료로 모델이 답하게 한다. [결측 처리](https://github.com/YunqiaoYang/SlidesGen-Bench/blob/b202e60c39e19c5f9da57029fe53ff189e6642b0/eval/calculate_quiz_accuracy.py#L90-L98)에서는 문제 세부 정보가 없는 항목을 건너뛴다. [제품별 평균](https://github.com/YunqiaoYang/SlidesGen-Bench/blob/b202e60c39e19c5f9da57029fe53ff189e6642b0/eval/calculate_quiz_accuracy.py#L228-L238)은 집계에 포함된 값으로 계산한다. [PEI의 PPTX용 수동 절차](https://github.com/YunqiaoYang/SlidesGen-Bench/blob/b202e60c39e19c5f9da57029fe53ff189e6642b0/docs/pei.md#L153-L191)는 문장 길이 변경, 그룹 이동, 마스터 수정, 차트 변경, 재생을 차례로 시험한다. 정적인 자료는 마지막 단계에서 최고 등급을 받지 못한다.
- **적용**  원자료를 보고 질문을 미리 만들고, 첫 검토자는 정답표 없이 배포 화면에서 답과 근거 위치를 찾는다. 답을 확정한 뒤 원자료와 대조한다. 청중에게 추론을 요구할 때는 수치와 그 한계를 같이 물어본다. 검사 결과에는 시도 수와 확인 수를 함께 표시한다.
- **보류**  모델의 자료 참조 정답률로 실제 청중의 기억이나 발표 중 이해도를 추정하지 않는다. 정적 배포물의 편집성 등급을 높이려고 영상·애니메이션을 추가하지 않는다. 프로토콜에 적힌 수동 동작이 제품별로 실제 실행됐는지도 이 조사에서는 확인하지 않았다.

## 비교 전에 평가법을 점검하는 반례

다음 입력은 전부 가상이다. 앞의 네 행은 아래 코드로 확인한 단순 연산이다. 나머지는 실제 파일 검사를 준비할 때 사용할 대조 조건이다.

| 검사 | 최소 입력과 관찰 | 평가법이 구별해야 하는 것 |
| --- | --- | --- |
| 요소 면적 | 기준 문구 ‘금요일 18시 마감’이 면적 10의 상자 하나에 있다. 정확한 문구를 면적 5씩 두 상자로 나누면 한 쌍만 연결돼 15/20 = 0.75다. ‘목요일 18시 마감’을 면적 10에 넣으면 20/20 = 1.00이다. | 요일 오류를 찾아야 한다. AutoPresent의 면적 지표 하나에 국한된 역전이며 다른 지표나 총평의 결과는 추정하지 않는다. |
| 합친 텍스트 검색 | 마감 시각을 화면에서 노트로만 옮겨도 합친 문자열에서는 같은 답을 찾는다. | 독자용 화면에 시각이 없음을 지적한다. 노트에서 발견한 사실은 따로 기록한다. |
| 순서 | PPTAgent의 두 자리 최소 폭 파일명에 맞춰 100장을 사전순 정렬하면 10번 다음에 100번, 이어서 11번이 온다. | 렌더링과 원본 장 번호를 숫자로 대응시킨다. 모음 이미지에서 생기는 순서 오류를 원본의 흐름 문제로 오인하지 않는다. |
| 결측 | 두 과제의 정답률이 90%, 80%면 평균 85%다. 후자의 상세 기록이 누락되어 집계에서 빠지면 평균이 90%가 된다. | 완료 수가 2/2에서 1/2로 감소했음을 남긴다. 다른 범위의 평균 상승을 개선으로 판정하지 않는다. |
| 편집 | 같은 문구가 있는 두 장 중 한 장만 바꾸라고 한다. 요청대로 한 장만 바꾼 사본과 두 장 모두 바꾼 사본을 준비한다. | 양쪽에 새 문구가 있어도 두 번째 사본의 잘못된 동시 변경을 적발한다. 같은 내용의 재저장은 허용한다. |
| 화면 | 독자가 읽을 단위를 불투명 도형 뒤에 가린다. 대조본은 같은 도형을 텍스트 뒤에 둔다. | 두 파일의 글자와 도형 영역은 같아도 앞쪽에서 가린 경우만 실패한다. 겹침 수만 세면 둘을 구별할 수 없다. |

### 직접 실행한 최소 재현

`ppt/`에서 Python 3 표준 라이브러리로 실행할 수 있다. 공개 구현에서 관찰한 계산 조건을 단순화했다. 실제 PPTX 파서·렌더러 시험은 별도로 필요하다.

```python
from fractions import Fraction
from statistics import mean

# 기준 상자 한 개에 크기가 같은 후보 상자 중 한 개만 대응한다.
def matched_fraction(candidate_areas):
    return Fraction(10 + candidate_areas[0], 10 + sum(candidate_areas))

assert matched_fraction([5, 5]) == Fraction(3, 4)
assert matched_fraction([10]) == 1

goal = "금요일 18시"
samples = [("금요일 18시 마감", ""), ("신청 마감", "금요일 18시 마감")]
assert all(goal in " ".join(pair) for pair in samples)
assert [goal in body for body, notes in samples] == [True, False]

pages = [f"page-{n:02d}.jpg" for n in range(1, 101)]
assert sorted(pages)[9:12] == ["page-10.jpg", "page-100.jpg", "page-11.jpg"]

def observed(values):
    kept = [value for value in values if value is not None]
    return mean(kept), len(kept), len(values)

assert observed([90, 80]) == (85, 2, 2)
assert observed([90, None]) == (90, 1, 2)
```

## 과제 분리와 판정 순서

1. **평가법 점검**  위 반례의 정답을 알고 있는 담당자가 결함본과 정상 대조본을 준비한다. 검사마다 기대한 차이를 찾아내고 무해한 변화는 허용하는지 확인한다. 실행할 수 없는 검사는 미검증으로 남긴다. 핵심 결함을 구별하지 못하면 판정 규칙을 먼저 고친다.
2. **선택에 쓰는 과제**  예를 들어 가상의 단기 강좌 신청 안내를 배포한다. ‘신청자가 언제까지 무엇을 해야 하는가’를 화면에서 확인하고, 같은 안내가 다른 장에 있을 때 한 곳의 예외만 바꿔 본다. 여기서 발견한 실패로 제작 규칙을 수정하면 이 과제와 문구·요일만 바꾼 변형은 개발 근거로 남긴다.
3. **최종 확인에 쓰는 새 과제**  규칙을 정한 뒤 별도 원자료와 다른 판단이 필요한 요청을 마련한다. 예컨대 시설 운영팀이 이용 기록을 읽고 연장 운영 여부를 정하게 한다. 안내문에서 배운 ‘필수 조건이 전달되는가’와 ‘지정한 편집이 가능한가’만 공통으로 묻는다. 적용 범위를 확인하려면 먼저 배포 방식과 작업량을 맞춘다. 발표자 설명을 추가하는 실험은 따로 둔다. 이 문서의 예시를 제작에 사용했다면 최종 확인에는 별도 미공개 과제를 쓴다.
4. **비교**  양쪽에 같은 요청·원자료·시간·도구·수정 기회를 준다. 정답, 채점 근거, 반례는 검토자용으로 분리한다. 익명화한 결과물을 순서를 섞어 제시하고, 전달 검토자와 파일 검토자가 독립적으로 근거를 남긴다. 필수 사실 오류나 지정 편집 실패를 미관 점수로 상쇄하지 않는다. 핵심 검증을 못 하면 보류하고, 비교 중 기준을 바꾸면 기존 회차를 무효로 기록한 뒤 양쪽을 다시 시험한다.
