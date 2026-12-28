# 경기장 시계와 개인 기록

## 기록의 출처

[바람제 계측실](../../runs/0020/frozen/brief/request.md)의 가상 기록지를 썼다. 모든 시각은 윤슬이 출발할 때 0으로 맞춘 한 시계의 초다. 계측값은 초 단위로 정확하다고 설정했다.

| 선수 | 출발 | 중간 | 도착 | 전반 | 후반 | 전체 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 윤슬 | 0 | 62 | 130 | 62 | 68 | 130 |
| 다온 | 10 | 75 | 136 | 65 | 61 | 126 |

중간까지는 윤슬이 13초 먼저 지났다. 출발이 10초 늦은 다온에게는 3초 열세다. 후반 61초는 윤슬의 68초보다 7초 짧다. 도착은 6초 늦지만 완주 기록은 4초 앞선다. 지점 사이에 두 선수가 실제로 만났는지는 측정하지 않았다.

[해설 4장](run-4.jpg)의 편집 가능한 누적 가로 막대 차트에서 첫 계열은 출발 전 대기, 둘째는 달린 시간이다. 대기와 배경의 색을 같게 했다. [5장](run-5.jpg)에서는 대기 시간만 0초로 바꿨다. 두 축 모두 0~140초다. PowerPoint 가로 막대의 첫 행이 아래쪽이므로 내장 시트는 다온·윤슬 순이다. 차트 둘의 각 8개 참조 칸과 내장 XLSX를 대조했다. 두 시트 모두 기록 126과 130, 대기는 각각 10·0과 0·0이었다. 큰 숫자와 식은 얹어 둔 별도 글자로 데이터 변경 시 표, 설명, 노트와 함께 맞춘다.

[가상 판정](140초.pptx)은 별도 문제다. 윤슬의 기록 130초에 다온의 출발 10초를 더하면 동률이 되는 결승선 시각은 140초다. 다온만 139초나 141초에 도착했다면 129초와 131초가 된다. 실제 의뢰의 시각은 그대로다.

## 그림과 글꼴

[윤슬](../../runs/0020/frozen/brief/orange.png)과 [다온](../../runs/0020/frozen/brief/blue.png)은 이 가상 과제를 위해 새로 만든 1536 × 1024 투명 PNG 두 장이다. [제작 당시의 프롬프트와 해시](../../research/series8.md)가 남아 있다. 자전거 부품과 주법은 삽화의 표현이다. 원본을 수정하지 않고 PowerPoint의 그림과 자르기, 다른 개체에 있는 활자로 출발 시각을 만들었다.

[도현체 배포 정보](https://github.com/google/fonts/blob/main/ofl/dohyeon/METADATA.pb)와 [라이선스](https://github.com/google/fonts/blob/main/ofl/dohyeon/OFL.txt)를 확인했다. [글꼴 ZIP](Do-Hyeon.zip)에 배포된 원본 TTF와 OFL.txt를 동봉했다. Copyright 2018 The Do Hyeon Project Authors.

## 재제작

[환경](../../NEXT.md)을 갖춘 Ubuntu에서 `ppt/`를 작업 디렉터리로 둔 Bash 명령이다. 서체는 이 작업에만 적용한다. 실행할 때마다 새 결과 경로를 쓴다. [제작 코드](../road.mjs)는 그림 원본을 그대로 공유하고 각 그림에 설명을 넣는다.

```bash
(
  set -eu
  source tools/runtime.sh
  D="$PWD/.work/road-rebuild"
  mkdir "$D"
  unzip -q examples/road/Do-Hyeon.zip -d "$D/font"
  printf '<fontconfig><dir>%s/font</dir><cachedir>%s/cache</cachedir><include>/etc/fonts/fonts.conf</include></fontconfig>\n' "$D" "$D" > "$D/fonts.conf"
  export FONTCONFIG_FILE="$D/fonts.conf"
  fc-match 'Do Hyeon'
  for kind in race finish starts; do
    "$RUNTIME_NODE" examples/road.mjs "$D/$kind" "$kind"
  done
  python3 tools/check_chart_data.py "$D/race/out/deck.pptx"
  python3 tools/rehearse.py "$D/race/out/deck.pptx" --rates 3.5 4 --extra 0.7 0.7 0.7 0.7 0.7 0.7
)
```

| 제작 인수 | PPTX | 장 | 표 | 차트 | 그림 | 편집한 사본 |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| race | [오늘의 레이스](오늘의-레이스.pptx) | 6 | 2 | 2 | 4 | 맨 끝 제목의 조사 교체 |
| finish | [140초](140초.pptx) | 1 | 1 | 0 | 1 | 표의 한 칸에서 승차 생략 |
| starts | [세 가지 출발](세-가지-출발.pptx) | 6 | 0 | 0 | 6 | 3장의 ‘출발’을 ‘출전’으로 교체 |

- 세 파일의 13장을 다시 만들었다. 저작기 미리보기와 Ubuntu LibreOfficeDev 26.8·Poppler 화면을 각각 대조했다. 같은 방식끼리 재제작 화면이 모두 일치했다. 두 방식 사이에는 숫자 옆 한글과 문장 부호 간격에 차이가 있다. 실제 렌더는 DoHyeon-Regular를 썼다.
- 열한 그림에 각각 설명이 있다. 문구·표 사본을 다시 열고 확인했을 때 바뀐 곳은 편집한 장의 XML과 그 장의 렌더뿐이었다. 다른 부품, 그림 설명과 노트는 같았다.
- 발표자 노트의 100초에 대사 229음절, 관중의 응답 6초를 포함한 대기 17초가 있다. 초당 3.5음절로 가정하고 장별 0.7초를 더 떼어 두면 가장 짧은 여유는 끝 장의 1.44초다. 동작 시간 일부는 진행자에게 달렸다. 실제 현장에서 말하거나 응답 시간을 재지는 않았다. Microsoft PowerPoint에서의 편집이나 시트 갱신, 현장 스크린과 인쇄도 미확인이다.
