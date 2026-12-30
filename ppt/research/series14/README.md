# 첫 공과 한 켤레

2026-12-30 · [사전 결정과 해석 범위](../aloud.md) · [무대의 작은 실험](../tempo/README.md) · [선행 조사](../voice.md)

| 같은 말이 두 번 나오는 6장 | 의뢰한 장면 | 사진 원본 일부 | 이 낭독을 기다리는 이유 |
| --- | --- | --- | --- |
| [첫 공](rally/brief/request.md) | 동네 탁구 개막 공연 · 한국어 45초 가로 | [탁구대 위](rally/brief/eyes.png)와 [탁구대 밑](rally/brief/seek.png) | 선수들이 진지하게 공을 찾는 사이 관객이 랠리를 맡는다. |
| [한 켤레](train/brief/request.md) | 문예지 겨울호 · 한국어 무성 세로 | [기차 창](train/brief/glass.png)과 [주머니](train/brief/home.png) | 한 말을 처음엔 작별로, 다음엔 환영으로 읽는다. |

두 편의 원고와 의뢰는 이번에 썼다. 사진 여덟 장은 이 작업을 위해 OpenAI ImageGen으로 만든 가상 장면이다. 실제 경기·선수·열차에 관한 설명이 아니다. 공통 저작 도구에서 직접 자를 수 있는 PNG로 준다. 인물 사진 속 손이나 장갑이 어느 쪽인지, 장면 사이에 무엇이 일어났는지 그림보다 자세히 정하지 않았다.

## 독해로 고친 곳

독립 AI 두 명에게 초안과 원본만 서로 반대 작품 순서로 보여 줬다. 둘 다 여섯 타 사이 다섯 간격과 네 인사 사이 세 간격을 구별했다. 첫 공에서는 여섯 음절이 한 차례이고 진행자의 ‘자!’는 포함되지 않는다. 한 켤레에서는 ‘안녕’ 한 단어마다 새 인사가 시작된다. [반론과 사전 실험](../tempo/README.md)에서 지적된 줄거리의 영향은 앞뒤 사진 없는 화면과 연속 관람을 나눠 본다.

- 첫 공 초안 2장의 ‘손을 내리면 다 같이 끝까지요’는 무엇에 참여하는지 빠진다는 지적이 둘 모두에게서 나왔다. ‘손을 내리면 다 같이 읽어요’로 고쳤다. 손을 내리는 신호는 각 랠리의 시작에만 준다. 진행자가 속도나 세기를 알려 주지 않는다. [가정한 속도](../../tools/rehearse.py) 중 초당 3.5음절에서도 대사와 합독 각 5초를 빼고 장별 1.71초 이상 남는다. 실제 진행 시 퇴장·웃음·응답 시간은 미확인이다.
- 한 켤레의 고른 박자가 4장을 넘길 때도 여전해야 하는지 의견이 달랐다. 3장과 5장 **각 장 안에서**만 요구한다. 두 손이 맞닿는 사진이 없다는 지적에 ‘두 손으로 전해지는 온기’를 ‘한 주머니 속에서 되살아나는 온기’로 바꿨다. 양쪽 의뢰에서 모두 단어 간격을 직접 거론하지 않았다.
- 설계, 의뢰 검토, 반례 확인에 참여한 에이전트는 본 제작·검토에 배정하지 않는다. 최종 판단은 [공연](rally/bench/plan.md)과 [시](train/bench/plan.md)의 장면 뜻, [같은 사전 결정](../aloud.md)을 함께 읽는다.

## 고정한 입력

폴더는 `lab.signature`, 개별 파일은 SHA-256이다. 아래 `draft`는 이 사전 등록 시점의 후보이며 첫 비교에서부터 동결한다.

```text
049d6516981ce8f8170dd211faff7424c5c6fc891cab56041f39b36f43e031ad research/series14/rally/brief
b6744555faa6aeba9aa13bcd66e84123a92c58ed7f876c35730c19bef837fc16 research/series14/rally/bench
b9f5df76433a60769f6638483efdd279a66aa875a283a878da9ef27b9953edac research/series14/train/brief
01f4b05173782c5d86025a84de31ee9561debf96831b2b5118aa701effb2281f research/series14/train/bench
7b3c6e24c89af243f926a9309481b384be7422d5bf63f8af804ca94f1894cd97 draft
c18e69a4345160298eb22de93efe75ae1d34b42ca7c949df01778410d1e0dcc3 runs/0002/frozen/draft
2a2bbe8884a67e90fdeb85313ba4ae964a9581fcfbade6fa2161e71781e57f84 research/aloud.md
1a5373eedeb7615f6fff960d952bea09f7aff1a9c56adb69d6808ed9355ea956 tools/prepare_aloud.py
3dd7ead7d81162235f13f8957029baede0959898df0e3df524fbb8a269c3dbdc tools/prepare_reading.py
9a8a956fc70efef5b6ee5f71a3429e03ca814e95cc398630ff38d8a8fb00d827 examples/photographs.mjs
1ddedb15f9975cd79d790f4a96ef3ecde9ed3b1ed6730e1965d7442d9c8c79ee tools/engine.mjs
```

## 재현

[연구 도구](../protocol.md)의 환경을 갖춘 뒤 `ppt/`에서 Bash로 실행한다. 저작 시 Noto CJK와 Liberation 계열도 시스템에 있었다. [공통 모듈](../../examples/photographs.mjs)에서 원본 그림과 잘라내기를 별도로 다룬다.

```bash
source tools/runtime.sh
D=$(mktemp -d "$PWD/.work/reading.XXXXXXXX")
mkdir "$D/face" "$D/cache"
for f in examples/{post/YeonSung,road/Do-Hyeon,indigo/Black-Han-Sans,dispatch/IBM-Plex-Sans-KR,post/BagelFatOne,rain/Diphylleia,moonstage/Gugi,cyano/GowunBatang}.zip; do
  unzip -qn "$f" -d "$D/face/$(basename "$f" .zip)"
done
printf '<fontconfig><dir>%s/face</dir><cachedir>%s/cache</cachedir><include>/etc/fonts/fonts.conf</include></fontconfig>\n' "$D" "$D" > "$D/fonts.conf"
export FONTCONFIG_FILE="$D/fonts.conf"
```

각 회차의 원본은 따로 열 수 있다. 코드까지 다시 만들 때는 해당 회차가 닫혔는지 확인하고 위에서 만든 환경과 새 출력 경로로 `python3 tools/replay_run.py 회차번호 "$D/새경로" --rebuild`를 실행한다. 운영 중인 비교에 이 문서를 보여 주지 않는다.
