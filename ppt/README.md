# 청중에게 맞는 PowerPoint 만들기

[**제작 스킬 받기 · 0002**](releases/audience-pptx-0002.zip)　[바로 써 보기](#바로-써-보기)　[편집할 파일 찾기](gallery/README.md)　[연구 진행](NEXT.md)

사람들과 함께 볼 강연이라면 관객이 손끝으로 답을 찾는 시간을 둡니다. 혼자 읽을 제안서라면 첫 장부터 추천과 그 조건을 함께 보여 줍니다. [audience-pptx](exports/0002/SKILL.md)는 청중이 할 일에서 시작해 화면을 구성하고, 저장한 파일을 다시 열어 편집과 전달에 쓸 수 있는지 점검하는 제작 스킬입니다.

## 목적에 맞는 작품 고르기

대표 화면을 누르면 같은 용도의 작품과 제작 과정이, 작품 이름을 누르면 해당 PPTX가 열립니다.

| [브랜드와 상품 제안](gallery/campaign.md) | [실적과 스포츠 해설](gallery/charts.md) | [강연과 실습](gallery/lessons.md) |
| :---: | :---: | :---: |
| [![진짜 토마토들 사이에 하나뿐인 지퍼](examples/market/market-1.jpg)](gallery/campaign.md) | [![태양광과 천연가스의 차이를 벌린 일식](examples/news/curves-1.jpg)](gallery/charts.md) | [![분홍빛 아침에 옆에서 본 택시](examples/taxi/fold-1.jpg)](gallery/lessons.md) |
| [**토마토트**](examples/market/토마토트.pptx) | [**두 선 사이의 일식**](examples/news/두-선-사이의-일식.pptx) | [**새벽 택시**](examples/taxi/새벽-택시.pptx) |
| 신제품 시연 8장 | 보도 그래픽 1장 | 영화 편집 수업 6장 |

| [발주와 운영회의](gallery/decisions.md) | [가족과 관객 참여](gallery/participation.md) | [전시와 무성 상영](gallery/exhibits.md) |
| :---: | :---: | :---: |
| [![햇살이 드는 빈 목욕탕에 빨간 의자가 하나 있다](examples/bath/show-1.jpg)](gallery/decisions.md) | [![빨간 핀을 꽂은 누나가 크림 수염을 단 동생을 가리킨다](examples/bite/show-4.jpg)](gallery/participation.md) | [![달 표면 너머의 지구](examples/earthrise/gallery/cinema-1.jpg)](gallery/exhibits.md) |
| [**잔향탕**](examples/bath/잔향탕.pptx) | [**한 입만**](examples/bite/한-입만.pptx) | [**지구가 뜨는 쪽**](examples/earthrise/지구가-뜨는-쪽.pptx) |
| 청음극 대관 제안 11장 | 가족 그림극 9장 | 사진전 개막 5장 |

[**전체 129개 파일**](gallery/README.md)에서 장수와 표·차트 유무를 확인하세요. [휴대폰용 발주표](examples/cutoff/Press-or-Refund.pptx)나 [공연 포스터](examples/cue/Ha-Noi.pptx)처럼 세로로 보는 한 장도 있습니다. [한 올 먼저](examples/mitten/README.md)는 기차보다 빨리 도착한 장갑 실 한 올로 만든 겨울 편지입니다. [Interval](examples/interval/README.md)에서는 오페라가 끝난 뒤 손님이 보관소에서 표를 쓰는 법을 세로 화면으로 보여 줍니다.

[일식은 NASA의 키건 바버](examples/news/README.md), [지구돋이는 아폴로 8호의 윌리엄 앤더스](examples/earthrise/README.md)가 촬영했습니다. Image courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center.

## 바로 써 보기

[설치 ZIP](releases/audience-pptx-0002.zip)을 풀면 `audience-pptx/SKILL.md`와 `scripts/inspect_deck.py`가 나온다. 스킬을 지원하는 작업 환경에 **폴더 전체**를 제공한다. 스킬을 직접 지정하고 원자료를 첨부한 뒤 다음처럼 요청할 수 있다.

> $audience-pptx 를 사용해 첨부한 기록으로 운영회의 전에 혼자 읽을 수 있는 PPTX를 만들어 주세요. 독자는 다음 달 운영 장소를 결정할 세 사람입니다. 첫 본문에서 추천하는 곳과 승인 조건을 함께 확인하고 싶습니다. 다음 회의에서 숫자를 바꿀 수 있도록 표와 차트를 편집 가능하게 두세요.

슬라이드 제작과 렌더에는 별도 편집 도구가 필요하다. 압축본에 PowerPoint나 저작 라이브러리는 들어 있지 않다. 자동 선택은 시험하지 않았다. 검사기는 Python 3.10 이상의 표준 라이브러리만으로 저장된 구조를 읽는다. 저장소에서는 `ppt/`에서 다음과 같이 연습할 수 있다.

```bash
python3 exports/0002/scripts/inspect_deck.py examples/후지산을-찾아서.pptx
python3 exports/0002/scripts/inspect_deck.py runs/0003/after/out/deck.pptx --json
```

첫 파일에서 그림 8개의 설명과 5장의 발표자 노트를, 둘째 파일에서 3장 차트의 내장 시트 경로와 4장 집결표를 찾을 수 있다. 구조에 문구가 있어도 가려질 수 있다. 실제 표시와 다시 편집한 사본, 내장 시트의 데이터는 각각 확인한다.

## 수정과 비교를 연습할 자료

| 상황 | 파일과 검토 결과 |
| --- | --- |
| 아이스바 시식 행사 | [Riva](examples/riva/Riva.pptx) · [판매 수 정정](examples/riva/Riva-Updated.pptx) · [제작 기록](examples/riva/studio.md). 판매량은 블러드오렌지가 앞서도 두 매장 각각의 구매율은 피스타치오가 높다. 숫자 한 곳을 고치면 제안의 주인공이 바뀐다. |
| 가족과 나누는 미술 이야기 | [후지산을 찾아서](examples/후지산을-찾아서.pptx) · [진행 안내](examples/gallery.md) · 5장. 물거품과 산의 앞뒤 관계를 배를 따라가며 찾는다. 청중 참여 시간과 그림 설명을 보완한 배포용 예제다. |
| 행사 운영진 수정 의뢰 | [한밤의 인쇄소](runs/0003/after/out/deck.pptx) · [수정 검증](runs/0003/decision.md) · 4장. 체험 담당의 집결 장소만 바꿨다. 손님이 글자를 고르는 곳과 입장 기록·내장 시트는 그대로 남겼다. |
| 위성사진을 이용한 과학 강연 | [섬의 위치를 유지하는 안](runs/0004/before/out/deck.pptx) · [빈틈을 확대하는 안](runs/0004/after/out/deck.pptx) · [비교 결과](runs/0004/decision.md) · 각각 4장. 사진에 남은 물길과 관측 기록에서 구한 수면 높이 차를 구별한다. |
| 혼자 읽는 운영 제안 | [이동 수선소](examples/이동-수선소.pptx) · [데이터 수정 안내](examples/repair.md) · 4장. 표와 차트를 나란히 읽고 승인 조건을 확인한다. 한 건을 더 완료하면 추천 장소가 바뀌는 재집계 실험을 포함한다. |
| 새 그림으로 배우는 순서 | [다음 그림을 짚는 수업](runs/0005/before/out/deck.pptx) · [그림 아래에 순서를 적은 수업](runs/0005/after/out/deck.pptx) · [게시판 한 장으로 푼 결과](runs/0005/decision.md) · 두 벌 각 5장. 방금 본 그림과 가장 오래전에 본 그림을 구별한다. |
| 영화제 프로그램을 닮은 영문 제안서 | [한 단어만 움직일 때](runs/0013/after/out/deck.pptx) · [50%가 화면을 채울 때](runs/0014/before/out/deck.pptx) · [같은 의뢰를 두 번씩 만든 결과](runs/0014/decision.md). 어떤 대목을 보여 주고 싶었는지와 어느 파일을 실제로 보낼지 구분했다. |
| 영어 이사회 자료 | [연간·계절 순위 비교](runs/0006/before/out/deck.pptx) · [일정 변경 예시](runs/0006/after/out/deck.pptx) · [검토와 집계](runs/0006/decision.md) · 두 벌 각 5장. 공원 방문 기록 2년치를 차트에서 편집하고 마지막 장으로만 다른 공원과 날짜를 고를 수 있다. |

한글 예제는 Noto Sans CJK KR, Noto Serif CJK KR, 구기, IBM Plex Sans KR 등을 썼다. 각 예제에 안내한 서체를 설치하면 제작 당시 줄바꿈을 재현하는 데 도움이 된다. Ubuntu에서 저작 미리보기, 재개봉, LibreOffice Impress·Poppler의 실제 저장본 렌더 및 수정 사본을 확인했다. **실제 현장과 Microsoft PowerPoint에서의 실행, 화면 낭독기, 새 자료에 대한 사람의 선호는 확인하지 않았다.** 위 비교의 독립 검토자는 AI다. [실제 공연과 시청자 반응 조사](research/audience.md)는 별도 기록이다.

## 연구를 이어 갈 때

- [채택 근거](runs/0002/decision.md)와 [최근 상태](NEXT.md)부터 읽는다. `exports/`는 해당 회차에서 승인한 복사본이다. 진행 중인 `draft/`는 채택 전이다. `runs/`에는 동결한 의뢰·자료·평가 조건, 두 원본·재현 소스, 검토와 판정이 있다.
- [연구 절차](PPT_Design_Workflow.txt) · [실행과 재현](research/protocol.md) · [실행 환경과 오류 재현](research/calibration.md) · [어떤 관찰이 결정을 바꿨나](research/decisions.md)
- [공개 발표에서 다시 보여 줄 장면을 찾는 법](research/working_scene.md) · [단계별 공개](research/reveal_evidence.md) · [설명형 작품과 일반 독자](research/readers.md) · [조건이 달라진 문제](research/transfer.md) · [화살표 방향](research/paths.md) · [그림 설명 유실](research/picture_roundtrip.md) · [차트와 원본 수치](research/chart_consistency.md)

```bash
python3 lab.py status
python3 tools/package_skill.py 0002 --check
python3 tools/audit_run.py 0002
```

연구 환경에서 전체 검사는 Bash로 `source tools/runtime.sh`를 실행한 뒤 `python3 -m unittest discover -s tests`로 수행한다. 동결한 제작 코드까지 검토한 경우에만 [재생성 절차](research/protocol.md#원격-저장소에서-다시-볼-때)를 쓴다. 원본을 지키기 위해 매번 새 출력 경로를 지정한다.
