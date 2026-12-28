# 같은 자리에 같은 얼굴

[본편](Low-Season.pptx)과 [편집용 한 장](Six-seconds.pptx)은 [0022 의뢰](../../runs/0022/frozen/brief/request.md)와 함께 제공된 AI 스틸을 재구성한 별도 예제다. 가상의 영화와 인물이다. [생성 문구와 원본 서명](../../research/series8.md)에 두 PNG의 출처를 남겼다. [저작 코드](../lido.mjs)에서 아래의 원본만 읽는다.

## 사진을 다시 자를 때

- [전경](../../runs/0022/frozen/brief/basin.png)의 크기는 1,672 × 941이다. 의자가 놓인 곳을 늦게 보여 주려고 **왼쪽 1,005, 위 433**에서 시작하는 640 × 360을 잘라 썼다. 경계선·사다리·표식은 화면 밖이고 네 다리와 그림자가 남는다. 전경과 같은 PNG라서 PowerPoint의 자르기를 풀면 장소가 미리 드러난다.
- [인물](../../runs/0022/frozen/brief/vera.png)과 전경은 같은 크기다. 16대 9에 맞춰 맨 위와 아래를 0.25픽셀씩 덜었다. [사진 도구](../photographs.mjs)가 선택 창의 개별 그림과 자르기 정보, 그림 설명을 함께 보존한다. 애초에 사진과 따로 놓은 글자와 5장의 표도 직접 고칠 수 있다.
- 2장과 4장, 1장과 5장은 각각 같은 구도다. 편집할 때 둘 중 한 장만 바꾸면 같은 표정과 같은 장소를 다시 보는 효과가 달라진다. 세 컷의 시간을 바꾸면 표, 각 장의 시간과 한 장짜리 비교에 모두 반영한다. 한쪽 수정을 다른 파일이 자동으로 이어받지 않는다.

## 다시 만들기

Rodrigo Fuenzalida와 Jordan Egstad의 [Instrument Serif](https://github.com/google/fonts/blob/main/ofl/instrumentserif/METADATA.pb)를 썼다. [묶음](Instrument-Serif.zip)에 레귤러와 이탤릭 원본, [SIL OFL](https://github.com/google/fonts/blob/main/ofl/instrumentserif/OFL.txt)을 넣었다. Copyright 2022 The Instrument Serif Project Authors. PPTX에 글꼴은 내장하지 않았다.

[전용 환경](../../research/calibration.md#재현)을 갖추고 `ppt/`에서 실행한다. 기존 작업 폴더가 있으면 D를 바꾼다. 시안 비교판도 필요하면 `main sheet` 뒤에 `proof`를 추가한다. 시스템 글꼴 설정은 바뀌지 않는다.

```bash
(
  set -eu
  source tools/runtime.sh
  D="$PWD/.work/lido-repro"
  mkdir "$D"
  unzip -q examples/lido/Instrument-Serif.zip -d "$D/font"
  printf '<fontconfig><dir>%s/font</dir><cachedir>%s/cache</cachedir><include>/etc/fonts/fonts.conf</include></fontconfig>\n' "$D" "$D" > "$D/fonts.conf"
  export FONTCONFIG_FILE="$D/fonts.conf"
  fc-match 'Instrument Serif'
  for kind in main sheet; do
    "$RUNTIME_NODE" examples/lido.mjs "$D/$kind" "$kind"
  done
)
```

## 확인한 범위

- 두 PPTX를 Ubuntu의 LibreOfficeDev 26.8.0.0.alpha0에서 열어 Poppler로 렌더링했다. 제작기 미리보기와 본편 5장과 편집용 1장을 대조했다. PDF에 두 글꼴이 남아 있었다. 위 명령으로 만든 두 번째 출력의 그림 정보·노트·표와 미리보기·실제 렌더 PNG가 첫 출력과 일치했다.
- 파일마다 두 원본을 그대로 담았다. 사진 5개와 3개에 각각 그림 설명이 있다. [편집 도구](../../runs/0016/frozen/draft/scripts/change_text.py)로 사본의 5장 표 안에서 My cut을 First choice로, 한 장에서는 Six seconds를 Six seconds of summer로 늘렸다. 두 사본을 다시 열어 대상 슬라이드 부품과 렌더만 달라지고 문구가 온전히 남는지 확인했다.
- 원본 영화 상영, 실제 편집자 시연, Microsoft PowerPoint의 재생·편집은 확인하지 않았다. [디자인 검토](studio.md)의 반응은 별도의 AI 독해다.
