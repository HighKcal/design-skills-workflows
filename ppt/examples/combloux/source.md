# 22초 뒤에 도착한 선수가 98초 차로 이겼다

[프랑스어 본편](22-secondes-plus-tard.pptx)과 [한 장 요약](Passy-Combloux.pptx)은 2023년 7월 18일 투르 드 프랑스 개인 기록전을 다룬다. 총괄과 독립 검토자가 출발과 결과를 각각 대조했다. 다른 무대의 가상 기록과 섞지 않는다.

## 같은 분에 도착한 두 사람

| 선수 | 현지 출발 | 구간 소요 시간 | 계산한 현지 도착 |
| --- | ---: | ---: | ---: |
| 타데이 포가차르 | 16시 58분 00초 | 34분 14초 | 17시 32분 14초 |
| 요나스 빙에고르 | 17시 00분 00초 | 32분 36초 | 17시 32분 36초 |

- [대회 공식 16구간 기사](https://www.letour.fr/fr/actus/2023/etape-16/vingegaard-la-force-jaune/1314883) 첫 부분에 파시에서 콩블루까지 22.4km, 마지막 승부 대목에 1분 38초 차이가 나온다. 당시 종합 1·2위 격차 1분 48초와 구별했다.
- [유로스포츠의 출발표](https://www.eurosport.fr/cyclisme/tour-de-france/2023/tour-de-france-2023-16e-etape-jonas-vingegaard-s-elancera-a-17h-deux-minutes-apres-tadej-pogacar_sto9706620/story.shtml) 마지막 156·157번째에 나온 시각을 썼다. [Cyclingnews의 결과 기사](https://www.cyclingnews.com/races/tour-de-france-2023/stage-16/results/) 첫 단락에 빙에고르가 32분 36초, 포가차르가 1분 38초 더 걸렸다고 나온다. 1,956초에 98초를 더하면 2,054초다.
- 예정 출발 시각에 공개된 초 단위 기록을 더해 결승선 통과 시각을 재구성했다. 2·3장의 시각 아래와 표에 이를 표시했다. [BikeTips의 16구간 회고](https://biketips.com/tour-de-france-2023-recap-stage-by-stage/)도 두 사람 사이의 실제 도로상 간격을 22초라고 전했다. 계측 원본의 소수점까지 확인한 값은 아니다.
- 두 선수는 마지막으로 출발했다. 두 사람만의 통과 순서를 구간 전체의 도착 순서처럼 쓰지 않았다. 첫 계측점 7.1km에서 빙에고르가 16초 더 빨랐다는 보도도 있으나 어느 코너에서 몇 초를 벌었는지 단정할 수는 없다.

## 같은 길이의 막대를 옮겼다

기준 시각은 16시 58분이다. 대기 구간을 배경과 같은 색으로 만들어 출발 차이만큼 띠를 밀었다. [4장](tour-4.jpg)에서 포가차르는 0부터 2,054까지, 빙에고르는 120부터 2,076까지다. [5장](tour-5.jpg)은 두 출발을 0에 맞췄다. 빙에고르의 노란색 끝이 1,956에 온다. 축은 두 장 모두 처음부터 2,100초까지다. 오른쪽 간격은 실제로 작아 두 선수의 시각도 크게 적었다.

차트는 PowerPoint의 누적 가로 막대이고 내장 시트는 아래에서 위로 빙에고르·포가차르 순이다. 두 차트의 각 8칸을 대조했다. 달린 시간은 1,956과 2,054초, 대기는 120과 0초에서 0과 0초로 바뀐다. 표시한 시간·식과 이름은 별도의 텍스트다. 다른 경기를 넣을 때는 차트·시트와 문구, 활자의 위치, 그림 설명과 노트를 함께 바꾼다.

## 글꼴과 다시 만드는 방법

Jeremy Tribby의 [Barlow Condensed](https://github.com/google/fonts/blob/main/ofl/barlowcondensed/METADATA.pb)를 썼다. [ZIP](Barlow-Condensed.zip)에 레귤러·볼드와 두 이탤릭 원본 TTF, [OFL.txt](https://github.com/google/fonts/blob/main/ofl/barlowcondensed/OFL.txt)를 동봉했다. Copyright 2017 The Barlow Project Authors. 글꼴은 프레젠테이션에 들어 있지 않다.

[환경](../../NEXT.md)을 갖춘 뒤 `ppt/`에서 Bash로 실행한다. 폴더가 있으면 D에 새 경로를 쓴다. 아래 처리는 시스템 글꼴을 바꾸지 않는다.

```bash
(
  set -eu
  source tools/runtime.sh
  D="$PWD/.work/combloux-rebuild"
  mkdir "$D"
  unzip -q examples/combloux/Barlow-Condensed.zip -d "$D/font"
  printf '<fontconfig><dir>%s/font</dir><cachedir>%s/cache</cachedir><include>/etc/fonts/fonts.conf</include></fontconfig>\n' "$D" "$D" > "$D/fonts.conf"
  export FONTCONFIG_FILE="$D/fonts.conf"
  fc-match 'Barlow Condensed'
  for kind in main sheet; do
    "$RUNTIME_NODE" examples/combloux.mjs "$D/$kind" "$kind"
  done
  python3 tools/check_chart_data.py "$D/main/out/deck.pptx"
)
```

- 두 파일 모두 [원화](prints.md)를 보존한다. 본편은 그림 개체 4개와 차트 2개, 요약은 그림 1개와 표 1개다. 그림 다섯 개에 대체 설명이 있다.
- Ubuntu의 LibreOfficeDev 26.8과 Poppler로 7장을 열고 저작 미리보기와 대조했다. BarlowCondensed-Regular, Bold, BoldItalic을 확인했다. 전부 다시 만들어 각 방식의 첫 렌더와 재제작 렌더가 같은지 확인했다.
- 사본에서는 본편 5장 제목, 요약 표의 코스 거리 머리글을 각각 고쳤다. 해당 장의 XML과 그 장의 렌더만 변했고 노트와 그림은 같았다. Microsoft PowerPoint 실기와 실제 휴대전화·인쇄물에서의 읽기는 미확인이다.
