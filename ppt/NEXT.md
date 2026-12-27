# PPT 연구 인수인계

작업 범위는 `ppt/`다. 재개 시 루트 AGENTS.md와 PPT_Design_Workflow.txt를 읽고 담당 변경·마지막 회차의 실제 파일·`python3 lab.py status`를 대조한다. 다른 담당자의 파일은 건드리지 않는다. 연구 절차와 제작용 스킬을 구분한다.

- 시작점은 `b2421c1`. 시작 시 기존 변경과 별도 자동화 기록 없음. `source tools/runtime.sh`로 전용 캐시와 임시 폴더를 사용한다. Ubuntu 26.04.1, 번들 Node 24.22.3, Artifact Tool 2.8.194, Python 3.12.14, LibreOfficeDev 26.8.0.0.alpha0, Poppler 26.05.0과 Noto CJK KR. 시스템 Python으로도 연구 보조 검사를 실행한다. 전역 설치·외부 문서 생성 없음.
- [조사에서 바뀐 판단](research/decisions.md)과 [실제 파일 실험](research/calibration.md)을 먼저 본다. [원본 강연 자료](research/originals.md)는 렌더와 원문을 대조했다. 원격 반영은 `d760f8f`, `29ebed3`, `11aa52a`, `f9f1b4f`. [진행 절차](research/protocol.md)에 재현 명령이 있다.
- 새로운 시안에 대한 실제 관객의 선호, 실물 인쇄·실제 발표, Microsoft PowerPoint와 설치된 스킬의 자동 선택은 확인하지 않았다. [설명문만 본 모의 분류](research/discovery/result.md)는 12개 중 기대 일치 11, 모호 1이었다.

## 0001 종료, hold · `b78e809`

[수선소 제안 판정](runs/0001/decision.md) · 두 독립 AI 검토자가 추천과 조건을 첫 본문에 모은 이점을 인정했다. 정확도는 같고 회의용 선호는 갈렸다. 원본의 표, 차트, XLSX를 확인했다. 재저장 시 내장 시트 손실과 Calc에서의 폭 문제를 별도로 재현했다. 해시 10건과 저장 소스의 재생성 화면 8장, 기존 비교 페이지가 일치했다.

## 0002 종료, adopt · `e983be6`

[미술관 강연 판정](runs/0002/decision.md) · 어느 흰 모양이 산인지 고른 뒤 배에 가린 곳을 확대해 확인하는 순서와 여러 정답을 허용하는 비교가 두 AI 관찰에서 유리했다. 서로 다른 전달 상황에서 제한적 이점이 확인돼 [첫 기준판](exports/0002/SKILL.md)을 내보냈다. 두 발표의 원본 전체와 18개 그림, 노트, 표지 편집을 검증했다. 실제 관객 반응과 새 작품 응용은 미확인이다.

커밋 `1c5f924`에 [시트](research/chart_sheets.md)·[한글](research/korean_type.md)·[검사기](research/inspector_limits.md) 연구가 있다. 현재 기준은 `runs/0002/frozen/draft`다. [기술 강연](research/stage_case.md)에서 판단을 뒤집는 순간과 두 장면을 함께 볼 때의 차이를 조사했다.

## 두 번째 후보

[그림 설명과 한 줄 수정](research/picture_roundtrip.md)을 재현했다. 같은 파일의 표지만 교체해도 18개 설명 모두가 사라졌다. 범위를 좁힌 편집은 다른 장·시트와 설명을 보존했다. [추가 모의 분류](research/discovery2/result.md)는 양쪽 모두 새 요청 16건과 일치했다. 자동 호출 개선은 주장할 수 없다. 후보와 검증 코드는 `ddafb0e`에 있다. [한글과 숫자 사이 간격](research/spacing.md)은 이 Impress에서 자동 간격 설정에 따라 달랐다.

## 0003 종료, hold · `a63ed16`

[운영진 자료 수정](runs/0003/decision.md) · 두 편집자는 4장 한 칸만 고치고 같은 파일을 만들었다. 2장 ‘활자실’, 차트 원본, 노트가 보존됐다. 전체 재저장만 하면 XLSX가 사라지고 내장 시트와 캐시가 달라도 화면에서는 후자가 보였다. 보존 원본과 새 제작, 두 버전 각 4장과 비교 페이지가 일치했다. 이 과제에서 후보의 우세는 없다. [후속 과제 해시](research/series2.md)와 v3 절차는 `2ea45d3`이다.

[가족 강연 배포 예제](examples/gallery.md) `91fa552`는 0002 판정 뒤 원본의 서로 다른 장점을 조합했다. 직접 묘사와 설명 8개를 갖춰 473음절과 관찰 시간 58초로 조정했다. 4분은 리허설 가정이다.

## 0004 종료, hold · `1b774e9`

[미드호 과학 강연](runs/0004/decision.md) · 화면과 대사 우선 검토자는 각각 두 번째로 본 자료를 택했다. B는 섬의 위치를 유지하고 미터 열을 나란히 뒀다. A는 물길을 직접 추리하고 확대해 확인하게 했다. 설명 9개가 실제로 저장됐지만 시험 사본 전체 재저장에서는 모두 사라졌다. 원본과 재제작본의 두 벌 각 4장, 비교 페이지, 회차 해시 11건이 일치했다. 0002가 기준판이다.

커밋 `96a6227`에 [내장 원본 대조](research/chart_consistency.md)와 [발화 분리](tools/audience_view.py), [독자 반응](research/readers.md)과 [표시 순서 실험](research/reveal_evidence.md)이 있다. 각 Python 환경에서 63건씩 통과했다.

## 세 번째 후보

[도식의 연결점과 화살촉을 검증한 실험](research/paths.md)과 [길찾기](research/wayfinding.md)는 `b2497c2`다. [기술 발표](research/local_stage.md), [새 상황 적용 연구](research/transfer.md)와 [공원 통계](research/park_visits.md)를 반영했다. [두 과제의 사전 해시](research/series3.md) `1a35da3`은 결과를 보기 전에 작성했다. 현재 기준 0002와 비교한다. 후보에는 다른 조건으로 다시 판단하는 절차, 연결선과 차트 원본 점검이 들어갔다. 양쪽 Python 단위 검사 69건, 시스템 Python에서 두 스킬 형식 검증 통과.

[설치용 0002 ZIP](releases/audience-pptx-0002.zip)과 [사용법](README.md) `ef92f05`는 채택본과 정확히 대조했다. 격리 실행과 양쪽 Python 단위 검사 74건 통과.

## 0005 종료, hold

[새 도감 수업](runs/0005/decision.md) · 게시판만 본 두 독자 모두 여섯 단계를 풀었다. 전체 검토 둘은 A의 몸통까지 보이는 홍학과 이어 하기 안내, B의 노란 눈과 질문 옆 작은 독수리를 좋아했다. B의 작은 원이 4장에서 다른 뜻으로 바뀌어 혼동이 생겼다. 보존된 그림 설명 31개는 전체 재저장 시험에서 사라졌다. 해시 11건, 원본과 재제작본 각 10장의 화면과 비교 페이지가 일치했다. 기준 0002 유지.

2026-12-27 10:49 UTC. 동결한 0006 입력은 `.work/confirm6`에 있다. 이전 입력과 사전 해시를 대조한 뒤 같은 후보로 0006 제작을 시작한다. 별도 수선소 예제는 내장 시트의 편집·재계산과 의결 시점 안내를 보완 중이다.
