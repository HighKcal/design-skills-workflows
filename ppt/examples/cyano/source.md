# 도판과 편집

[강연](세-줄기.pptx) · [진행](README.md) · [시안 비교](studio.md) · [제작 코드](../cyano.mjs)

애나 앳킨스(Anna Atkins, 1799~1871)의 책에서 네 면을 사용했다. 각 그림은 원본 JPEG를 그대로 품고 있다. 화면만큼 잘라 보이는 범위는 PowerPoint의 그림 자르기로 바꿀 수 있다. 한글 문구와 발표 노트는 편집 가능한 텍스트다. 도판의 영문과 손글씨는 역사적 원본의 일부다.

## 소장처와 이용 표시

| 원본 | 소장처와 위치 | 강연에서 쓴 곳 |
| --- | --- | --- |
| [British Algae, Vol. III](291609.jpg) | [The Met, 1853년경](https://www.metmuseum.org/art/collection/search/291609) | 1·10장 권수, 7장 B, 8장 제목, 9장 오른쪽 |
| [Photographs of British Algae: Cyanotype Impressions](286656.jpg) | [The Met, 1843~1853년](https://www.metmuseum.org/art/collection/search/286656) | 6장 B, 9장 왼쪽 |
| [Cystoseira ericoides](Cystoseira_ericoides.jpg) | [NYPL 419694](https://digitalcollections.nypl.org/items/510d47d9-4b3e-a3d9-e040-e00a18064a99) · [스캔과 공개 표시](https://commons.wikimedia.org/wiki/File:Cystoseira_ericoides_%28NYPL_b11861683-419694%29.jpg) | 2장 한 면, 3장 가지, 4장 이름표 |
| [Introduction](Introduction.jpg) | [NYPL 419691](https://digitalcollections.nypl.org/items/510d47d9-4b3b-a3d9-e040-e00a18064a99) · [스캔과 공개 표시](https://commons.wikimedia.org/wiki/File:Introduction_%28NYPL_b11861683-419691%29.jpg) | 5장 서문 끝의 A. A. |

뉴욕 메트로폴리탄 미술관 두 이미지는 작품별 Public Domain 표시와 [Open Access 안내](https://www.metmuseum.org/hubs/open-access)를 확인했다. The Metropolitan Museum of Art, Gilman Collection, Purchase, The Horace W. Goldsmith Foundation Gift, through Joyce and Robert Menschel, 2005. 두 번째 소장처는 Spencer Collection, The New York Public Library다. 위키미디어 공용의 퍼블릭 도메인 스캔과 연결된 NYPL 항목 번호를 확인했다.

## 글자의 재료를 열어 둔 이유

- [런던 자연사박물관의 기법 설명](https://www.nhm.ac.uk/discover/anna-atkins-cyanotypes-the-first-book-of-photographs.html)에서 손글씨를 복제한 본문과 마지막의 청사진 원리를 확인했다. [피터 발터의 설명](https://www.theartnewspaper.com/2023/05/02/anna-atkins-and-the-algae-how-the-first-photobook-was-made-in-the-mid-1800s) 중 이름표를 표본과 함께 놓는 대목을 4장에 썼다.
- [메건 리버티가 인용한 래리 샤프의 설명](https://www.nybooks.com/online/2018/11/24/anna-atkins-photographys-blue-beginnings/)에서는 표제에 해조를 놓았을 가능성, 손으로 그렸을 가능성, 둘을 합쳤을 가능성을 모두 남긴다. [영국도서관의 소장 기록](https://searcharchives.bl.uk/catalog/040-003237984)에는 해조 표본을 포함한 글자라고 명시되어 있다. 이 기록은 그 도서관의 **제1권**에 관한 것이다. 7장의 B를 가져온 메트로폴리탄 미술관의 제3권 한 면에 그대로 적용하지 않았다.

## 새로 만들 때

[고운바탕](GowunBatang.zip)은 [Yanghee Ryu의 서체](https://github.com/yangheeryu/Gowun-Batang)다. [Google Fonts 배포 경로](https://github.com/google/fonts/tree/main/ofl/gowunbatang)의 보통체 원본과 SIL Open Font License 1.1을 함께 넣었다. 발표할 기기에 같은 서체를 설치한다. PPTX에 서체를 내장하지 않았다.

[공통 실행 환경](../../research/calibration.md#재현)을 갖춘 뒤 `ppt/`에서 Bash로 실행한다. 다른 이름의 새 경로를 쓰면 반복할 수 있다. 아래 명령은 그 실행에만 글꼴을 추가한다.

```bash
(
  set -euo pipefail
  source tools/runtime.sh
  D="$PWD/.work/atkins-check"
  mkdir "$D"
  unzip -q examples/cyano/GowunBatang.zip -d "$D/font"
  printf '<fontconfig><dir>%s/font</dir><cachedir>%s/cache</cachedir><include>/etc/fonts/fonts.conf</include></fontconfig>\n' "$D" "$D" > "$D/fonts.conf"
  export FONTCONFIG_FILE="$D/fonts.conf"
  fc-match 'Gowun Batang'
  "$RUNTIME_NODE" examples/cyano.mjs "$D/lecture"
)
```

`lecture/out/deck.pptx`가 결과물이다. 같은 네 그림을 되풀이해서 쓴다. 1·10장과 3·4장의 확대 배율을 각각 맞췄다. 6·7장은 서로 다른 원본에서 B의 왼쪽과 높이를 가깝게 맞췄다. PowerPoint에서 일부 자르기를 수정하면 짝이 되는 장도 함께 본다.

## 파일에서 확인한 것

- 열 장을 Ubuntu의 LibreOfficeDev 26.8과 Poppler로 렌더해 저작기 미리보기와 대조했다. 글꼴은 Gowun Batang Regular였다. 압축 파일의 글꼴만 별도 경로에서 불러온 재제작본도 열 장의 렌더가 같았다. 원본에 그림 개체 11개, 각기 다른 설명과 장별 발표자 노트를 확인했다. 별도 검토자도 실제 도판과 대사를 대조했다.
- [사본 실험](../../tools/trial_edit.py)으로 9장의 질문을 ‘오른쪽 B의 끝에는 무엇이 보이나요?’로 바꿨다. 다시 열어 9장만 바뀌었음을 확인했다. 해당 문구만 저장한 사본은 9장 XML 외에 다른 부품이 모두 같았다. 저작기로 전체를 재출력한 별도 시험 사본은 화면에서 9장만 달라졌어도 **그림 설명 11개가 사라졌다.** 원본 네 점과 순서, 노트는 유지됐다. 배포본에는 설명이 모두 들어 있다.
- [진행 시간 확인](../../tools/rehearse.py)에서 발화문 479음절, 표시한 대기 12초, 총 163초다. 초당 네 음절에 장마다 전환 등 1초를 더 가정하면 8장이 0.5초 남아 가장 빠듯하다. 현장에서는 8장에서 관람객이 숫자를 발견할 때까지 기다려도 된다. 실제 관람객과의 상영, 낭독 속도, Microsoft PowerPoint와 다른 기기의 글꼴 대체는 확인하지 못했다.
