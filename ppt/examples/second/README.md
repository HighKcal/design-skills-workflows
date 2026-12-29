# Second Line

[다섯 장짜리 PowerPoint](Second-Line.pptx) · [제작 코드](../second.mjs) · [원래 의뢰](../../runs/0013/frozen/brief/request.md)

**왜 하필 두 번째 줄일까?** 영화제 프로그램처럼 만든 영어 제안서다. 먼저 1장과 2장을 번갈아 본다. 첫 장에서 오른쪽으로 밀려 있던 자막 앞에 딱 한 단어가 들어간다. 마지막 장에서 위원들이 승인할 문장도 그 자막처럼 끊어 읽는다.

| 1　Flow의 첫 줄 끝 | 2　Cue의 둘째 줄 첫머리 |
| --- | --- |
| [![We can leave when 다음에 들여쓴 the bridge opens.](s-1.jpg)](s-1.jpg) | [![나머지 단어를 그대로 두고 when이 한 줄 내려왔다](s-2.jpg)](s-2.jpg) |

| 3　시청자 구성이 다른 두 집단 | 4　똑같이 휴대폰 75%로 맞추면 |
| --- | --- |
| [![휴대폰 비중 20%와 80%, Cue는 전체 정답률에서 5.2%p 뒤진다](s-3.jpg)](s-3.jpg) | [![두 막대의 끝이 일치한다. Cue가 4%p 앞선다](s-4.jpg)](s-4.jpg) |

[![5　휴대폰 시청자가 절반 이상일 때 Cue를 두 기기에 적용하라는 문장이 다시 when 앞에서 끊긴다](s-5.jpg)](s-5.jpg)

## 위원과 출시 담당자가 확인할 것

가상의 스트리밍 서비스가 **다음 시험에 한해** 휴대폰과 TV에 함께 쓸 영어 자막을 고른다. [기획 메모](../../runs/0013/frozen/brief/release.md)의 두 예문은 줄바꿈을 보여 주는 예시다. 글자색과 배경색은 이 제안서에서 준 강조다. 시험에 쓴 실제 장면은 제공되지 않았다.

[가상 시험 기록](../../runs/0013/frozen/brief/pilot.csv)에서 한 사람이 한 장면을 보고 문제 하나에 답했다. Cue의 정답률은 휴대폰에서 86%, TV에서 94%로 모두 하한 80%를 넘는다. Flow에 비해 휴대폰에서 6%p 앞서고 TV에서 2%p 뒤진다. 편의표본이라 선호와 인과관계는 알 수 없다.

휴대폰 시청자의 비중을 0부터 1 사이의 수 p로 두고 기기별 정답률이 유지된다고 가정한다. Cue가 앞서는 폭은 6p − 2(1 − p) = (8p − 2)%p다. 동점은 25%에서 생긴다. 시험 요건인 **2%p 우세에 도달하는 지점은 50%**다. 예상 비중 75%에서는 Cue를 권한다. 3월 12일에 Rin이 반올림 전 전망을 보고 50%보다 낮으면 Flow를 유지한다.

## 도입에서 버린 두 가지

| 단어 하나를 오른쪽에 | 이번에는 왼쪽에 |
| --- | --- |
| [![when이 첫 줄에 있다고 따로 설명한다](word-1.jpg)](word-1.jpg) | [![큰 글자의 높이는 여전히 같다](word-2.jpg)](word-2.jpg) |

| 말을 끊기 직전에 | 이어지는 말을 붙여서 |
| --- | --- |
| [![leave when이 화면을 가득 채운다](words-1.jpg)](words-1.jpg) | [![when the와 작은 자막을 함께 읽는다](words-2.jpg)](words-2.jpg) |

**같은 문장을 두 크기로 보여 주면 어떨까.** [Caption with Intention 지침서 26~29쪽](https://download.captionwithintention.org/Caption-With-Intention_Design-System_V1.0.pdf#page=26)을 직접 렌더링해 보았다. 26쪽은 말할 차례가 오지 않은 단어까지 문장에 남겨 둔다. 28쪽은 온전한 대사를 아래에 두고 위쪽에선 강조한 단어가 솟아오르는 부분을 확대한다. 29쪽은 한 음절까지 좁힌다. 이 방식을 구절에 적용하니 단어가 어디에 붙는지는 잘 보였다. 대신 두 개의 커다란 구절을 이어 읽으면 ‘when’이 겹쳤다.

[공식 설명](https://www.captionwithintention.org/)의 목적에는 화자와 말투, 말하는 시점을 알리는 일도 있다. [칸 라이언즈 영상의 시연 직후 발언과 Laneen W.의 댓글](https://www.linkedin.com/posts/cannes-lions-international-advertising-festival_anew-chapterand-a-story-we-can-all-follow-activity-7439280697376133120-zKFc)에선 말의 속도를 따라가기 쉽다는 반응과 색 의존·급격한 글자 변화에 관한 우려가 함께 나온다. 앞은 캠페인에 선별된 체험담이고 뒤는 예상하는 위험이다. [공식 심사평 중 Design과 Digital Craft 부문](https://www.canneslions.com/news/cannes-lions-announces-2025-winners-across-entertainment-and-craft-tracks)은 감정과 맥락을 전하는 자막 시스템에 관한 평가다. 설명서 자체나 이 자료에 대한 일반 독자의 평은 확인하지 못했다.

## 표를 읽을 때에도 무언가 달라져야 했다

[지침서 34쪽](https://download.captionwithintention.org/Caption-With-Intention_Design-System_V1.0.pdf#page=34)에서는 위쪽 음성 파형의 봉우리와 아래쪽에서 커진 단어가 같은 곳에 있다. 여기서는 막대와 표에서 한 행씩 짝을 맞췄다. 3장에서 4장으로 넘기면 왼쪽 두 막대 끝이 나란해지고, 오른쪽 정답자 수가 있던 칸에 같은 정답률을 쓴 계산식이 생긴다. **막대 길이는 휴대폰 비중**이다. 정답률과 무슨 관계인지는 바로 옆 표에서 따라간다.

세 AI가 각각 한 안의 다섯 장을 먼저 읽고 첫인상과 해석을 남겼다. 그 뒤에 나머지 두 안의 첫 두 장을 봤다. 순서는 단어 → 문장 → 구절, 문장 → 구절 → 단어, 구절 → 단어 → 문장이다. 모두 구절을 확대한 안이 가장 독창적이라고 했다. 모두 **보내고 싶은 쪽은 문장 전체에서 한 단어만 옮긴 안**이었다. 안마다 작은 설명문도 달라 크기만의 효과는 모른다.

- 세 첫 기록 모두 3~4장에서 막대가 맞춰지며 우열이 바뀌는 장면을 짚었다. 셋 다 3장 설명이 TV 비중, 막대가 휴대폰 비중을 써서 같은 숫자가 뒤집혀 보인다고 했다. 그래서 양쪽 모두 휴대폰을 기준으로 바꿨다.
- 새 AI는 바뀐 판을 먼저 보고 1~2장과 마지막 장을 다시 보여 줄 대목으로 골랐다. 수정 전 3장을 뒤에 보여 주니 수정본을 택했다. 다만 2장에서 50%를 잠시 동점으로 읽었다. 최종본에는 두 기기에 같은 설정을 써야 한다는 제약과 2%p 개선 요건을 첫 두 장에 넣었다. 이 최종 문구는 새 독자에게 다시 시험하지 않았다.

[0013](../../runs/0013/decision.md)과 [0014](../../runs/0014/decision.md)의 결과를 본 뒤 직접 만든 별도 작품이다. 이 예제에 대한 AI 평가는 이전 스킬 비교나 실제 사람의 평으로 집계하지 않는다.

## 고치거나 다시 만들 때

모든 문구, 표 두 개, 내장 시트가 있는 가로 막대 차트 두 개를 편집할 수 있다. 예문은 각각 한 글상자 안의 두 문단이다. 글꼴을 바꾸면 1장의 둘째 줄 들여쓰기를 새 ‘when ’의 폭에 맞춘다. 입력 숫자를 바꾸면 함께 적은 결론, 문장과 계산식도 검토한다. 차트와 문구는 자동 연동되지 않는다.

`ppt/`에서 기존 실험 환경과 Nimbus Sans Narrow를 준비하고 Bash에서 실행한다. 출력은 새 경로에 만든다.

```bash
source tools/runtime.sh
mkdir -p .work
"$RUNTIME_NODE" examples/second.mjs .work/second
python3 tools/inspection/check_chart_data.py .work/second/out/deck.pptx
```

Ubuntu에서 Artifact Tool로 다시 열고 LibreOfficeDev 26.8과 Poppler로 렌더링했다. 미리보기와 다섯 장을 대조했다. 막대의 시작 위치와 축 글자 간격에 작은 차이가 있다. 실제 렌더에서 Nimbus Sans Narrow의 굵은 글씨와 보통 글씨를 확인했다. 1~2장에서 ‘bridge’의 위치 차이는 가로 0.003pt 이내다. 사본에서 3장 표의 Overall을 All viewers로 바꾸고 다시 열었을 때 해당 장만 바뀌었고 차트 두 개의 연결 셀도 모두 일치했다. Microsoft PowerPoint 실기와 실제 위원회 열람은 확인하지 않았다.
