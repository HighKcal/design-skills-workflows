# Teapot

[**영어 무성 상영본 · 7장 · 60초**](Teapot.pptx)　[제작 코드](../dresser.mjs)

검은 손잡이를 따라 읽던 눈앞에 은빛 주둥이가 나타난다. 두 단어를 같은 방향으로 기울여 놓으면 시선은 거의 그 자리에 머문다. 21초에 사진이 넓어지면 두 부분이 얼마나 멀리 떨어져 있었는지 보인다.

산업 디자인 축제의 개막을 위해 만들었다. 소리 없이 수동으로 넘긴다. 각 장의 시작 시각은 아래와 발표자 노트에 있다. 마지막 장을 11초간 보여 주고 60초에 끝낸다. 4장의 손잡이와 발이 화면 가장자리에 가까우므로 16:9 화면을 자르지 않고 상영한다.

| 01　아치 안에서 · 0초 | 02　흑단 · 7초 |
| --- | --- |
| [![손잡이의 둥근 지지대 안에 놓인 표제](tea-1.jpg)](tea-1.jpg) | [![검은 나뭇결을 따라 내려가는 Ebony](tea-2.jpg)](tea-2.jpg) |

| 03　은도금 · 14초 | 04　잡는 쪽과 따르는 쪽 · 21초 |
| --- | --- |
| [![곧은 주둥이 위로 기운 Silverplate](tea-3.jpg)](tea-3.jpg) | [![양 끝에서 같은 방향으로 기울어진 Pour와 Grip](tea-4.jpg)](tea-4.jpg) |

| 05　받침 사이의 무게 · 31초 | 06　두 이름 · 39초 |
| --- | --- |
| [![작은 두 발 사이 그림자에 들어간 500 g](tea-5.jpg)](tea-5.jpg) | [![드레서와 딕슨의 이름이 각각의 각인과 나란히 있다](tea-6.jpg)](tea-6.jpg) |

| 07　셰필드에서 · 49초 |
| --- |
| [![처음 본 아치 건너편에 나타난 주둥이와 1879년경이라는 연대](tea-7.jpg)](tea-7.jpg) |

## 사진에서 글자의 자리를 고른 과정

초기 안에서 크게 찍은 2277이 물건보다 먼저 눈에 들어왔다. 숫자를 사진에 남기고 각인 양옆에 사람과 회사의 이름을 놓았다. 두 줄의 높이를 달리한 것은 각인에서 이름을 찾을 수 있게 하기 위해서다. 무게도 몸통에 크게 쓰면 받침이 멀어졌다. 두 발 사이 그늘에 들어갈 만큼 크기를 줄였다. 2~4장의 42.5°는 이 사진에서 정한 글자의 기울기다.

## 1879년과 1880년

[메트로폴리탄 미술관 소장품 2021.153.2](https://www.metmuseum.org/art/collection/search/823191)의 기록에서 디자인은 크리스토퍼 드레서, 제작은 영국 셰필드의 제임스 딕슨 앤드 선스, 재료는 흑단과 은도금, 무게는 500g으로 확인했다. 마지막 장은 미술관이 추정한 **1879년경**을 따른다.

- [바닥 사진](DP-18258-046.jpg)의 **2277**은 회사의 디자인 번호다. [V&A가 소개한 같은 디자인의 다른 소장품](https://www.vam.ac.uk/articles/an-az-of-metalwork) 설명에 따르면 1879년 딕슨의 원가 장부에 이 번호와 ‘English Japanese’라는 이름이 실려 있다.
- 위쪽 마름모의 위 25, 오른쪽 J, 아래 K를 [1868~1883년 표식 배열](https://stampbox.org.uk/wp-content/uploads/2015/09/Registered-Designs.pdf#page=1)과 [영국 국립기록원의 안내 7절 및 부록](https://www.nationalarchives.gov.uk/help-with-your-research/research-guides/registered-designs-1839-1991/)에 맞춰 두 조사자가 읽은 디자인 등록일은 **1880년 11월 25일**이다. 이 날짜만으로 이 한 점의 제작일을 알 수 없다. 원등록 도면에서 등록 범위까지 확인하지는 못했다.

사진은 The Metropolitan Museum of Art의 [공개 자료](https://www.metmuseum.org/hubs/open-access)다. 원본 [옆모습](https://images.metmuseum.org/CRDImages/es/original/DP-18258-025.jpg), [반대편](https://images.metmuseum.org/CRDImages/es/original/DP-18258-026.jpg), [각인](https://images.metmuseum.org/CRDImages/es/original/DP-18258-046.jpg) 세 점을 그대로 담아 PowerPoint에서 자르기와 글자를 따로 조정할 수 있다.

## 다시 만들기

[로컬 실행 환경](../../README.md)을 갖춘 뒤 `ppt/`의 Bash에서 새 결과 경로를 지정한다.

```bash
source tools/runtime.sh
"$RUNTIME_NODE" examples/dresser.mjs .work/teapot-copy
```

Ubuntu의 LibreOfficeDev 26.8과 Poppler에서 URW Gothic으로 7장을 열어 제작 중 미리보기와 대조했다. 보존한 코드로 다시 만든 7장도 같은 환경에서 원본과 화면이 일치했다. 사본의 표지를 Teapots로 바꾸고 다시 열었을 때 첫 장만 달라졌다. 다른 서체로 대체되면 글자 폭이 달라질 수 있다. 실제 관객과 영사기, Microsoft PowerPoint에서는 확인하지 않았다.
