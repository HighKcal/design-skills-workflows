'use strict'
const cases=[
  {
    key:'cinema', name:'파랑극장', scope:'기획전 상영표', run:'0001',
    purpose:'작품을 둘러보거나 빈 시간에 맞는 회차를 찾아 내 일정을 만듭니다.',
    versions:['네 편의 포스터를 함께 보고 고르기','작품을 한 편씩 넘기며 상영 시각 찾기'],
    outcome:'기존 방식 유지',
    comparison:'후보는 휴대폰 첫 화면에서 작품과 회차를 이어 보게 합니다. 기준은 네 편의 이미지를 나란히 비교할 수 있고, 종료 시각이 보여 하루 일정을 계획하기 좋습니다.',
    evidence:'정상 환경에서는 양쪽 모두 일정을 보관했습니다. 저장 공간 부족을 모사했을 때 후보는 저장되지 않은 일정에 저장된다는 안내를 남겼습니다.'
  },
  {
    key:'print', name:'두겹인쇄소', scope:'명함 견적', run:'0001',
    purpose:'종이와 잉크를 고르고, 두 견적을 비교한 뒤 보관한 조건을 다시 불러옵니다.',
    versions:['보관과 불러오기를 가격 옆에 배치','종이와 잉크 견본에서 산출 내역까지'],
    outcome:'기존 방식 유지',
    comparison:'후보의 맞춤표와 종이 단면은 인쇄소의 성격을 잘 보여 줍니다. 기준은 휴대폰에서 보관과 불러오기, 차액이 같은 곳에 남아 가격을 반복해서 비교하기 쉽습니다.',
    evidence:'종이 두 종류, 잉크 세 종류, 인쇄면 두 종류와 수량 46개를 조합했습니다. 두 구현 모두 세 브라우저 엔진에서 552개 가격이 맞았습니다.'
  },
  {
    key:'journal',name:'사잇길',scope:'건축 기록 미리보기',run:'0002',
    purpose:'목록에서 다른 건물의 도면과 소개를 살펴보고, 원래 읽던 글로 돌아옵니다.',
    original:'목록의 제목을 누르면 곧바로 본문으로 이동',
    outcome:'기존 방식 유지',
    rounds:[
      {
        versions:['한 편씩 도면을 보고 목록에서 다시 고르기','미리보기에서 이전·다음 기록으로 이동'],
        comparison:'후보에서는 창을 닫지 않고 이웃한 두 건물의 차이를 살필 수 있습니다. 기준은 좁은 화면에서 긴 제목이 덜 꺾이고, 소개와 건물 정보가 분리돼 읽힙니다.',
        evidence:'320 × 640에서 큰 글자를 켜고 037번을 미리 보면 후보의 소개가 동네·용도·준공 연도와 겹칩니다. 기본 글자와 나머지 다섯 기록에서는 재현되지 않았습니다.'
      },
      {
        versions:['그림을 먼저 보고 건물 정보를 나란히 비교','본문과 같은 순서로 제목과 소개를 먼저 읽기'],
        comparison:'두 구현 모두 미리보기에서 다른 글로 넘어갈 수 있습니다. 후보는 본문의 제목과 그림 배치를 이어갑니다. 그림을 먼저 크게 보는 방식은 기준이 더 좋다는 의견도 있었습니다.',
        evidence:'390px 큰 글자에서 기준의 이전·다음 버튼은 글 길이에 따라 움직였습니다. 두 엔진에서 같은 자리를 다시 누르면 창이 닫혔습니다. 이 비교에서 나아진 점만으로 두 차례의 제작을 통과하지는 못했습니다.'
      }
    ]
  },
  {
    key:'stock',name:'Boltroom',scope:'의상실 원단 목록',run:'0002',
    purpose:'검색한 원단 중 쓸 수 있는 롤을 담고, 선반을 찾아다니며 한 롤씩 뺍니다.',
    original:'수량과 선반을 확인하고 잔량으로 정렬',
    outcome:'기존 방식 유지',
    rounds:[
      {
        versions:['선반 제목 아래 원단 모으기','남은 추가 수량과 각 롤의 위치 확인'],
        comparison:'후보는 여러 번 검색해도 현재 결과에서 몇 롤을 더 담을 수 있는지 알려 줍니다. 기준은 원래 표 색을 활용한 선반 제목이 잘 보이고 좁은 화면에 더 많은 행이 들어옵니다.',
        evidence:'두 구현 모두 서로 다른 2롤을 담아 합계가 44.1m로 같은 경우에도 번호와 위치를 정확히 표시했습니다. 기준에서는 하단 도구가 일부 롤 번호를 가리기도 했습니다.'
      },
      {
        versions:['작은 화면에서도 글자로 추가와 삭제 표시','현재 검색 범위를 알리고 선반 위치를 잔량과 정렬'],
        comparison:'후보는 일괄 추가할 범위와 수량을 함께 보여 주고 행 높이를 유지합니다. 기준은 같은 선반을 묶어 보여 줘서 여러 색의 원단을 한곳에서 고르기 좋았습니다.',
        evidence:'전체 17롤을 담은 뒤 후보는 이미 담긴 버튼 17개가 키보드 순서에 남습니다. 기준은 비우고 돌아와도 접근성 안내에 이전 합계가 남았습니다. 화면 낭독기의 실제 발화는 확인하지 않았습니다.'
      }
    ]
  },
  {
    key:'theatre',name:'토요일의 서랍',scope:'그림자극 기사',run:'0003',
    purpose:'조명을 옮겨 거인 역을 뽑고, 처음보다 가장 많이 자란 인형을 찾아봅니다.',
    outcome:'기존 방식 유지',
    rounds:[
      {
        versions:['왕관과 움직이는 옆모습으로 거인 찾기','처음 키와 자란 길이를 점선과 빗금으로 비교'],
        comparison:'80cm에서 거인 역은 두 인형이 나눠 맡고, 가장 많이 자란 인형은 따로 있습니다. 후보의 빗금은 성장량을 나란히 읽기 좋습니다. 기준에서는 조명과 인형의 자리도 선택에 맞춰 움직입니다.',
        evidence:'시각 완성도는 검토자 네 명이 모두 후보를 골랐고, 개인적으로는 네 명 모두 기준을 선호했습니다. 가장 큰 인형과 많이 자란 인형을 구별하기 쉬운 쪽은 두 표씩으로 갈렸습니다.'
      },
      {
        versions:['불빛을 움직이고 무대 아래에서 키 확인','그림자 옆 괄호로 처음과 지금 비교'],
        comparison:'기준의 조명 버튼은 휴대폰 첫 화면에 모두 보입니다. 후보는 각 인형 옆에 지금의 키와 성장량을 함께 적어 숫자를 찾기 좋습니다.',
        evidence:'Chromium에서 후보의 50cm를 선택하고 다른 페이지에서 뒤로 돌아오면 선택은 남아도 거인은 처음의 토끼로 바뀌었습니다. 다른 거리를 거쳐 50cm를 고르면 병아리로 돌아옵니다.'
      }
    ]
  },
  {
    key:'fair',name:'Little Fold',scope:'행사 시각 편성',run:'0003',
    purpose:'시연 시간과 함께 볼 행사를 바꾸고, 덜 겹치는 시각과 직접 고른 시각을 비교합니다.',
    outcome:'기존 방식 유지',
    rounds:[
      {
        versions:['네 시각의 겹침을 표의 마지막 줄에서 비교','추천을 함께 보고 파란 열로 내 선택 추적'],
        comparison:'30분을 고르면 두 시각의 합계가 같습니다. 후보는 표 위에 두 추천 시각을 함께 적고 막대에도 표시합니다. 기준은 접힌 종이 모양의 숫자와 복사 후 단추의 색 변화가 돋보입니다.',
        evidence:'네 명 모두 명료성에서 후보를 골랐습니다. 두 안 모두 Chromium에서 다른 페이지로 갔다가 뒤로 돌아오면 선택한 조건과 복사 내용이 어긋날 수 있습니다.'
      },
      {
        versions:['선택한 시각에서 합계까지 파란 선으로 잇기','무늬가 다른 막대로 행사별 시간 읽기'],
        comparison:'후보의 줄과 점무늬는 어떤 행사가 빠졌는지 보여 줍니다. 내 선택을 따라가려면 시각과 합계를 한 테두리로 감싼 기준이 더 쉬웠습니다. 두 판단에서 네 명이 각각 같은 쪽을 골랐습니다.',
        evidence:'40분과 11시를 고르면 두 행사에 25분과 20분씩 겹칩니다. 두 안 모두 Chromium에서 뒤로 돌아온 다음에는 복사 전에 다른 조건을 한 번 거쳐 다시 선택해야 할 수 있습니다.'
      }
    ]
  },
  {
    key:'story',name:'손가락으로 걷는 저녁',scope:'산책 소식지',run:'0004',brief:'story/brief.md',
    purpose:'마지막 두 장의 물에 비친 얼굴을 보고, 단짝에게 건넬 산책 제안을 골라 봅니다.',
    outcome:'기존 방식 유지',
    rounds:[
      {
        versions:['마지막 두 장을 한 창에 펼쳐 보기','고른 사진을 초대장에 담아 확인'],
        comparison:'기준은 마지막 두 장을 나란히 확대하고 선택지에서 장면 이름을 먼저 읽을 수 있습니다. 후보는 초대장에 사진을 한 번 더 실어 무엇을 골랐는지 확인하기 좋았습니다.',
        evidence:'휴대폰 크기에서 시작한 두 검토자 모두 기준을 더 명료하게 봤습니다. 사진을 바꾸기 전과 바꾼 뒤 각각 어디에서 02의 제목을 찾을 수 있는지 확인해 보세요.'
      },
      {
        versions:['사진 속 한 곳을 눌러 크게 보기','수면 높이를 맞춘 두 사진과 글 함께 읽기'],
        comparison:'후보는 확대할 때도 사진 곁에 글이 남습니다. 네 검토자 모두 명료성과 시각 완성도에서 후보를 골랐습니다. 그중 세 명은 반사된 눈을 직접 크게 키워 보는 기준을 다시 읽고 싶어 했습니다.',
        evidence:'후보의 창을 320px로 줄이고 글자 크기를 두 배로 키우면 전체 보기와 사진 설명이 겹쳤습니다. 본문의 끝과 출처 영역에서도 겹침이 있었습니다.'
      }
    ]
  },
  {
    key:'objects',name:'Saturday paper cuts',scope:'종이 오리기 수업지',run:'0004',brief:'objects/brief.md',
    purpose:'칼코등이의 무늬를 살피고, 두 사진의 번호와 따라 그릴 부분을 메모해 수업지로 받습니다.',
    outcome:'기존 방식 유지',
    rounds:[
      {
        versions:['큰 사진 옆에서 두 과제의 메모 대조','무늬를 두 배로 보고 교체할 사진 확인'],
        comparison:'후보에서 Detail을 누르면 잎 주변의 구멍 다섯 개가 한눈에 들어옵니다. 기준은 넓은 화면에서 사진을 원하는 곳까지 끌어 놓고 곁에서 글을 쓰기 좋았습니다.',
        evidence:'사진 하나를 바꾸면 두 안 모두 그 사진의 메모만 비웁니다. 드문 줄바꿈 문자 하나만 붙여넣어 다시 받으려 하자 후보는 막았고 기준은 파일을 만들었습니다.'
      },
      {
        versions:['축소판과 큰 사진에서 수업지 번호까지 대조','무늬의 세부로 이동하고 교체 전 이름 확인'],
        comparison:'기준은 큰 사진과 수업지의 번호를 함께 보고 메모를 고칠 수 있습니다. 후보는 바꿀 사진 두 장을 확인하고 나서 새 메모를 적기 쉬웠습니다.',
        evidence:'후보에서 46.122.14의 추천 확대를 열면 구멍 하나가 거의 잘렸습니다. 4배에서 한 단계씩 줄이면서 다섯 윤곽이 모두 보이는 시점을 찾아보세요.'
      }
    ]
  },
  {
    key:'x',name:'헤엄집',scope:'우산천 물고기 발',run:'0005',brief:'x/request.txt',
    purpose:'창에 달 물고기의 색과 머리 방향을 보고 무늬와 길이를 고른 뒤 조립할 친구에게 순서를 전합니다.',
    outcome:'채택 보류',
    rounds:[
      {
        versions:['네 마리의 비늘과 바느질을 크게 보기','반복되는 두 자리를 보고 준비물 확인'],
        comparison:'390px의 첫인상은 기준에 네 표, 조건을 바꿔 본 구성은 후보에 네 표였습니다. 첫 화면은 기준이 네 마리, 후보가 여섯 마리입니다. 두 안을 70cm로 맞춰서도 살펴보세요.',
        evidence:'Chromium에서 여울 70cm를 고른 뒤 다른 페이지를 거쳐 뒤로 돌아오면 두 안 모두 물수제비 그림과 파일을 남겼습니다. 여울을 다시 눌러도 그대로였습니다.'
      },
      {
        versions:['견본 네 개와 창가의 물고기 모양 비교','자리마다 화살표와 끈 길이를 짚어 확인'],
        comparison:'후보의 그림과 여섯 칸을 대조해 물고기의 색·방향·높이를 읽을 수 있습니다. 두 폭 모두 사용 장면의 완성도에서 후보에 네 표가 모였습니다. 첫인상은 두 폭 모두 나중에 본 쪽을 골랐습니다.',
        evidence:'70cm에서 물수제비와 물장구는 수량이 맞아도 모든 물고기의 방향이 다릅니다. 두 안 모두 Chromium에서 뒤로 돌아오자 고른 대로 파일을 받았지만 그림의 방향이 달랐습니다.'
      }
    ]
  },
  {
    key:'y',name:'Hushwell Cases',scope:'무늬목 뚜껑 맞추기',run:'0005',brief:'y/request.txt',
    purpose:'무늬목 두 장을 맞대어 보고, 이음선 양옆의 옹이와 결 사이 거리를 확인해 작업표를 받습니다.',
    outcome:'채택 보류',
    rounds:[
      {
        versions:['뚜껑의 치수선과 아래의 수치표 대조','단판을 크게 보고 앞면과 반사면 확인'],
        comparison:'같은 52mm 표시가 재는 곳을 알려 준다는 의견과 나뭇결을 가린다는 의견이 갈렸습니다. 선을 켰다 끄며 양 끝이 닿는 곳을 확인해 보세요.',
        evidence:'Chromium에서 F27 왼쪽 변을 고르고 뒤로 돌아왔을 때 두 안 모두 처음의 F17을 그렸습니다. 파일은 기준에서 F17, 후보에서 F27이었습니다.'
      },
      {
        versions:['경첩과 잠금쇠를 보고 옹이 위치 짚기','강조된 번호와 네 견본으로 고른 판 확인'],
        comparison:'390px에서 첫인상은 경첩과 잠금쇠를 그린 기준에 세 표였습니다. 사용 장면에서는 두 폭에서 여덟 표 모두 나중에 본 안을 따랐습니다.',
        evidence:'후보는 브라우저가 복원한 선택으로 다시 그려 화면과 파일이 맞았습니다. 다만 두 안 모두 WebKit에서 방향키로 옮긴 뒤에는 다음 키가 단판과 이음 변 중 어느 쪽을 바꿀지 화면으로 구별하기 어려웠습니다.'
      }
    ]
  },
  {
    key:'festival',source:'x',name:'빨랫줄 바다',scope:'그림자 축제',run:'0006',brief:'x/request.txt',
    purpose:'일행과 만날 종이등을 찾고, 첫 공연과 마지막 공연을 바꿔 두 일정을 비교합니다.',
    outcome:'채택 보류',
    rounds:[
      {
        versions:['큰 고래를 보고 이동 시간까지 읽기','세 친구를 만나고 번호로 관람 순서 잇기'],
        comparison:'첫 화면은 두 폭 모두 천 주름과 그림자가 부드럽게 어울린 후보에 네 표씩 모였습니다. 넓은 창에서 고른 뒤에는 보라색 등과 세로로 이은 세 번호가 약속과 차례를 확인할 단서가 됐습니다.',
        evidence:'기준에서 20:20 꽃게길을 고르고 다른 페이지를 거쳐 뒤로 가 보세요. Chromium에서 고른 값과 TXT는 남았지만 화면은 처음의 19:00 고래길이었습니다.'
      },
      {
        versions:['관객과 무대를 보고 만날 곳을 따로 확인','세 공연의 재료를 확대하고 동선을 따라가기'],
        comparison:'두 폭 모두 첫 장면과 일정을 고른 장면에서 기준에 네 표씩 모였습니다. 후보의 세 친구를 나란히 보고 꽃게길을 골라 보세요. 위쪽 그림과 실제 관람 순서가 서로 반대가 됩니다.',
        evidence:'두 안 모두 20:20 꽃게길과 고래길을 연이어 맞추고 받은 두 파일의 첫 공연과 마지막 공연이 정확했습니다. 받기에 초점을 둔 채 1440에서 320으로 줄이면 단추가 화면 아래로 밀릴 수 있습니다.'
      }
    ]
  },
  {
    key:'fenloop',source:'y',name:'Fenloop',scope:'제본 실습실 배정',run:'0006',brief:'y/request.txt',
    purpose:'서랍에서 꺼낼 종이를 세고, 수업 시각에 따라 작업대마다 누가 몇 장을 받을지 살핍니다.',
    outcome:'채택 보류',
    rounds:[
      {
        versions:['세 견본 아래에서 작업대별 몫 대조','수량을 한 열로 모으고 작업대로 이동'],
        comparison:'넓은 창의 첫인상은 큰 숫자를 세로로 맞춘 후보에 네 표가 모였습니다. 작은 창에서 Atlas case와 11:40을 고른 뒤에는 A31의 18장과 첫 작업대의 6장을 함께 보여 준 기준에 네 표가 모였습니다.',
        evidence:'14:10으로 옮겨도 총 54장입니다. French curl 14장을 받는 Rémy가 Skylight에서 Long Oak로 이동합니다. 넓은 창에서 두 안을 비교한 네 답은 모두 오른쪽을 골라 지지가 둘씩 갈렸습니다.'
      },
      {
        versions:['무늬 아래의 이름과 세 작업대 나란히 읽기','견본에 붙인 꼬리표와 작업대 목록 대조'],
        comparison:'390px의 첫인상은 수량과 무늬를 묶은 후보에 네 표였습니다. 받을 수 있는 위치에서는 기준의 첫 작업대와 강사까지 보였습니다. 후보에서는 아래로 내려 작업대를 읽습니다.',
        evidence:'조건을 바꾸고 뒤로 돌아왔을 때 기준에서 화면과 받은 파일이 다를 수 있습니다. 후보는 좁은 창에서 받기에 초점을 두고 End를 누른 뒤 창을 넓히면 단추가 화면 위로 사라진 채로 작동할 수 있습니다.'
      }
    ]
  },
  {
    key:'bags',source:'x',name:'들참',scope:'도시락 가방 비교',run:'0007',brief:'x/request.txt',
    purpose:'네 가방의 새 무늬와 쓰임을 살펴보고 장터에서 찾아볼 한 점을 쪽지로 받습니다.',
    outcome:'기존 방식 유지',
    rounds:[
      {
        versions:['선택한 상품과 내 쪽지를 두 줄로 구분','두 가방의 작은 그림과 손잡이 대조'],
        comparison:'왜가리를 적용한 뒤 제비를 고르면 후보 쪽지에 긴 주머니와 낮은 가방이 위아래로 보입니다. 두 폭에서 네 AI 대화가 모두 그림과 특징을 다시 짚을 수 있는 후보를 골랐습니다.',
        evidence:'제비를 골라 두고 왜가리의 손질법을 읽은 뒤 닫아 보세요. 선택은 제비로 남고 쪽지는 적용 전까지 왜가리입니다. 두 안 모두 WebKit에서 방향키로 선택을 옮기면 초점선이 사라졌습니다.'
      },
      {
        versions:['네 무늬 아래에 치수와 손잡이를 놓기','지금 쪽지와 새 선택을 가방에도 표시'],
        comparison:'좁은 창의 첫인상은 네 이름이 보이는 기준을 네 대화 모두 골랐습니다. 적용 직전에는 두 가방에 서로 다른 표지가 붙은 후보를 세 대화가 골랐습니다.',
        evidence:'후보에서 적용이나 취소에 Enter를 누른 채로 자동 반복이 일어나면 쪽지까지 받아질 수 있습니다. 세 엔진에서 반복을 한 번 보냈을 때 나타났고 그냥 떼면 없었습니다.'
      }
    ]
  },
  {
    key:'booths',source:'y',name:'Heel Tap',scope:'반납 부스 배정',run:'0007',brief:'y/request.txt',
    purpose:'산책의 첫 소리로 재생기를 식별하고 두 반납 부스에 헤드셋 24대를 나눕니다.',
    outcome:'기존 방식 유지',
    rounds:[
      {
        versions:['부스의 그림 아래 편집과 미리보기','승선권 두 장을 비교표로 전환'],
        comparison:'후보에서 편집을 열면 두 열에 현행과 변경 후의 결과가 보입니다. 작은 창에서 기준은 현재 배정과 편집란을 오가며 확인했습니다. AI 인계 과제는 양쪽 모두 마쳤습니다.',
        evidence:'부스 A에 Glass Yard와 H3를 고릅니다. 후보에서 마지막으로 바꾼 항목이 재생기인지 트레이인지 WebKit 화면만 보고는 알 수 없었습니다.'
      },
      {
        versions:['입력 아래에 다른 부스의 몫도 표시','두 열에서 바뀌는 부분에만 밑줄'],
        comparison:'Glass Yard와 H3를 적용한 뒤 Salt Steps로 바꿔 보세요. 후보의 노란 열에는 재생기 이름에만 밑줄이 생깁니다. 18대가 그대로여도 첫 소리는 달라집니다.',
        evidence:'좁은 창의 기준은 배정을 고르다 상단 안내를 보고 닫으면 보던 위치가 그대로입니다. 두 안 모두 적용에 초점을 둔 채 768에서 320으로 줄이면 초점이 화면 아래에 남았습니다.'
      }
    ]
  }
]
const $=id=>document.getElementById(id)
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>'
const narrow=matchMedia('(max-width:760px)')
let selection
let device=narrow.matches?'mobile':'desktop'
let edition=1
const names=['기준','후보','원제품']
let round=1
let start=''
const repeated=item=>Boolean(item.rounds)
function updateCase(item){
  selection=item
  const position=cases.indexOf(item)+1
  const count=position+' / '+cases.length
  $('case-count').textContent=count
  $('case-position').textContent=count
  $('case-notice').textContent=item.name+' · '+item.scope+' · '+count
  for(const [id,d] of [['case-prev',-1],['case-next',1]]){
    const next=cases[(position-1+d+cases.length)%cases.length]
    const hint=(d<0?'이전':'다음')+' 실험 · '+next.name
    $(id).setAttribute('aria-label',hint)
    $(id).title=hint
  }
  if(!item.original&&edition===2)edition=1
  $('options').hidden=!repeated(item)
  $('start').hidden=item.key!=='journal'
  $('editions').querySelector('[value="2"]').hidden=!item.original
  $('release').replaceChildren()
  const label=document.createElement('strong')
  label.textContent='제작 스킬'
  const status=document.createElement('p')
  status.textContent='이번 비교에서 채택하지 않은 연구용 지침입니다.'
  $('release').append(label,status,makeLink('실험 지침 읽기','../runs/'+item.run+'/frozen/draft/web-craft/SKILL.md'))
  show()
}
function makeLink(text,path){
  const a=document.createElement('a')
  a.textContent=text
  a.insertAdjacentHTML('beforeend',icon('arrow'))
  a.href=path
  a.target='_blank'
  a.rel='noopener'
  return a
}
function sizeFrame(){
  const board=$('stage')
  if(!board.clientWidth || !selection) return
  const [w,h]=device==='mobile'?[390,844]:[1440,900]
  const scale=device==='mobile'?Math.min(board.clientWidth/w,narrow.matches?1:680/h):board.clientWidth/w
  const box=$('viewport')
  box.style.width=w*scale+'px'
  box.style.height=h*scale+'px'
  const frame=box.querySelector('iframe')
  if(!frame)return
  frame.width=w
  frame.height=h
  frame.style.transform='scale('+scale+')'
  $('size').textContent=w+' × '+h
  $('device-note').textContent=narrow.matches?w+' × '+h:'원본을 이 창의 크기에 맞춰 표시합니다.'
}
// A fragment can focus an inert file iframe and move the parent on load.
// Keep the latest gallery control, including a Tab made while the preview was loading.
let previewEvents
function preserveControls(frame){
  const events=new AbortController()
  previewEvents=events
  let control=document.activeElement
  let top=scrollY
  let keepTop=true
  const remember=event=>{
    if(event.target===frame)return
    if(event.type==='focusin'){
      control=event.target
      top=scrollY
    }else keepTop=false
  }
  for(const type of ['focusin','pointerdown','keydown','wheel','touchmove']){
    document.addEventListener(type,remember,{capture:true,passive:true,signal:events.signal})
  }
  frame.style.visibility='hidden'
  frame.addEventListener('load',()=>requestAnimationFrame(()=>{
    if(events.signal.aborted||!frame.isConnected)return
    events.abort()
    if(document.activeElement===frame||document.activeElement===document.body){
      if(control!==document.body&&control.isConnected)control.focus({preventScroll:true})
      if(keepTop)window.scrollTo(0,top)
    }
    frame.style.visibility='visible'
  }),{once:true})
}
function show(){
  const item=selection
  const folder='../runs/'+item.run+'/'
  const trial=repeated(item)?item.rounds[round-1]:item
  const key=(item.source??item.key)+(repeated(item)?round:'')
  const path=edition===2?'frozen/brief/'+item.key:(edition?'after':'before')+'/out/'+key
  const file=folder+path+'/index.html'+(item.key==='journal'?start:'')
  const subject=item.name+(repeated(item)&&edition!==2?' '+round+'차':'')+' '+names[edition]
  document.title=item.name+' · 웹 디자인 연구실'
  $('series').innerHTML='<span>'+item.run+'</span>'+item.scope
  $('name').textContent=item.name
  $('purpose').textContent=item.purpose
  $('open').href=file
  $('open').setAttribute('aria-label','직접 사용하기 · '+subject+' · 새 창')
  $('stage').dataset.mode=device
  for(const b of $('cases').children) b.setAttribute('aria-pressed',b.dataset.id===item.key)
  for(const b of $('editions').children) b.setAttribute('aria-pressed',Number(b.value)===edition)
  for(const b of $('devices').children) b.setAttribute('aria-pressed',b.id===device)
  const box=$('viewport')
  const anchor=file.includes('#')
  if(box.firstChild?.getAttribute('src')!==file || (anchor && box.firstChild.dataset.device!==device)) {
    previewEvents?.abort()
    const frame=document.createElement('iframe')
    frame.tabIndex=-1
    // WebKit can restore the previous unnamed document despite a new iframe.src.
    frame.name=['preview',item.run,key,edition,item.key==='journal'&&start?'list':'main',device].join('-')
    frame.title=subject+' 미리보기'
    frame.setAttribute('scrolling','no')
    frame.dataset.device=device
    if(anchor)preserveControls(frame)
    frame.src=file
    box.replaceChildren(frame)
  }
  sizeFrame()
  $('caption').textContent=names[edition]+' · '+(edition===2?item.original:trial.versions[edition])
  $('decision').textContent=item.outcome
  $('trial-context').textContent=item.name+(repeated(item)?' · '+$('round').options[round-1].textContent:'')
  $('comparison').textContent=trial.comparison
  $('evidence').textContent=trial.evidence
  $('sources').replaceChildren(
    makeLink('원래 요청',folder+'frozen/brief/'+(item.brief||item.key+'.md')),
    makeLink('검토 원문',folder+'review.md'),
    makeLink('판정 근거',folder+'results.md')
  )
}
for (const [i,item] of cases.entries()){
  const b=document.createElement('button')
  b.dataset.id=item.key
  b.innerHTML='<span class="number" aria-hidden="true">'+String(i+1).padStart(2,'0')+'</span>'+
    '<span class="text"><strong>'+item.name+'</strong><small>'+item.scope+'</small></span>'+icon('forward')
  b.onclick=event=>{
    foldList()
    updateCase(item)
    if(!narrow.matches)revealIntro(b,event.detail===0)
  }
  $('cases').append(b)
}
function revealIntro(row,keyboard){
  function reveal(){
    if(!narrow.matches&&$('intro').getBoundingClientRect().top<0)
      $('intro').scrollIntoView({block:'start'})
  }
  reveal()
  if(!keyboard||document.activeElement!==row)return
  // Enter can arrive before a previous End scroll has finished. Recheck on
  // scroll end, but yield immediately to the next input or navigation.
  const guard=new AbortController()
  const stop=()=>guard.abort()
  for(const name of ['keydown','wheel','pointerdown','resize','pagehide','popstate'])
    window.addEventListener(name,stop,{capture:true,passive:true,signal:guard.signal})
  row.addEventListener('blur',stop,{signal:guard.signal})
  document.addEventListener('scrollend',reveal,{signal:guard.signal})
}
function listVisible(open){
  $('case-menu').setAttribute('aria-expanded',String(open))
  $('cases').hidden=!open
}
function showCurrentRow(){
  if(narrow.matches)return
  const list=$('cases')
  const row=list.querySelector('[aria-pressed="true"]')
  if(!row||list.contains(document.activeElement)&&row!==document.activeElement)return
  revealRow(list,row)
}
function revealRow(list,row){
  // Restore only the list's own scroll position. Moving the window would
  // interfere with #findings and a browser's restored position.
  const rect=row.getBoundingClientRect()
  const top=list.getBoundingClientRect().top+list.clientTop
  const bottom=top+list.clientHeight
  if(rect.top<top)list.scrollTop-=Math.ceil(top-rect.top)
  else if(rect.bottom>bottom)list.scrollTop+=Math.ceil(rect.bottom-bottom)
}
function alignCatalogue(){
  const active=document.activeElement
  const inList=$('cases').contains(active)
  listVisible(!narrow.matches||inList)
  showCurrentRow()
  if(!narrow.matches&&$('case-bar').contains(active)){
    $('cases').querySelector('[aria-pressed="true"]')?.focus()
  }
}
function foldList(){
  if(!narrow.matches)return
  listVisible(false)
  $('case-menu').focus()
}
function stepCase(delta){
  const index=cases.indexOf(selection)
  const item=cases[(index+cases.length+delta)%cases.length]
  if(!$('cases').hidden)listVisible(false)
  updateCase(item)
  rememberEntry()
}
$('return-cases').onclick=()=>{
  const selected=$('cases').querySelector('[aria-pressed="true"]')
  listVisible(true)
  selected.focus({preventScroll:true})
  showCurrentRow()
  document.querySelector('.case-picker').scrollIntoView({block:'start'})
  selected.scrollIntoView({block:'nearest'})
}
$('case-menu').onclick=()=>listVisible($('cases').hidden)
$('case-prev').onclick=()=>stepCase(-1)
$('case-next').onclick=()=>stepCase(1)
document.querySelector('.case-picker').addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!$('cases').hidden&&narrow.matches){
    event.preventDefault()
    foldList()
  }
})
narrow.addEventListener('change',alignCatalogue)
for(const [i,name] of names.entries()){
  const b=document.createElement('button')
  b.value=i
  b.textContent=i===2?name:name+' 구현'
  b.onclick=()=>{edition=i;show()}
  if(i===2)$('editions').prepend(b)
  else $('editions').append(b)
}
for(const b of $('devices').children) b.onclick=()=>{device=b.id;show()}
$('round').onchange=e=>{round=Number(e.target.value);show()}
$('start').onchange=e=>{start=e.target.value;show()}
const method=document.querySelector('dialog')
$('about').onclick=()=>{method.showModal();method.scrollTop=0;$('method-title').focus({preventScroll:true})}
$('dismiss').onclick=()=>method.close()
// Only known cases and options affect the preview, including links opened from disk.
function restoreEntry(){
  const params=new URLSearchParams(location.search)
  const saved=pending.get(location.href)??history.state?.gallery
  const item=cases.find(c=>c.key===(saved?.key??params.get('case')))??cases[0]
  const initialRound=repeated(item)&&params.get('round')==='2'?2:1
  round=(saved?.round??initialRound)===2?2:1
  const version=saved?.edition??['before','after','original'].indexOf(params.get('edition'))
  edition=(version===0||(item.original&&version===2))?version:1
  start=saved?.start==='#index-037'?saved.start:''
  if(['mobile','desktop'].includes(saved?.device))device=saved.device
  alignOptions()
  updateCase(item)
  showCurrentRow()
}
function alignOptions(){
  $('round').value=String(round)
  $('start').value=start
}
// Preserve ordinary changes immediately. Fast switches can hit the browser's
// history limit. Keep the latest choice for each of this page's two positions.
const pending=new Map()
let writes=[]
let saveLater
function saveChoice(immediate=false){
  clearTimeout(saveLater)
  const address=location.href
  const gallery=pending.get(address)
  if(!gallery)return
  const now=performance.now()
  writes=writes.filter(t=>now-t<1000)
  const previous=history.state?.gallery
  if(previous&&Object.keys(gallery).every(key=>gallery[key]===previous[key])){
    pending.delete(address)
    return
  }
  if(!immediate&&writes.length>=6){
    saveLater=setTimeout(()=>saveChoice(),Math.ceil(1000-now+writes[0]))
    return
  }
  pending.delete(address)
  try{
    history.replaceState({gallery},'')
    writes.push(now)
  }catch(error){if(error.name!=='SecurityError')throw error}
}
function rememberEntry(){
  pending.set(location.href,{key:selection.key,round,edition,start,device})
  saveChoice()
}
document.querySelector('a[href="#findings"]').addEventListener('click',()=>saveChoice(true))
window.addEventListener('pagehide',()=>saveChoice(true))
for(const id of ['cases','editions','devices'])$(id).addEventListener('click',event=>{
  if(event.target.closest('button'))rememberEntry()
})
$('options').addEventListener('change',rememberEntry)
restoreEntry()
alignCatalogue()
// Track the row that was in view before a wide layout changed size. If
// someone scrolled away to read other rows, leave the list where they put it.
function trackRows(list){
  const target=()=>list.contains(document.activeElement)
    ? document.activeElement.closest('button') : list.querySelector('[aria-pressed=true]')
  let keep, width, height
  function remember(){
    width=innerWidth
    height=innerHeight
    const row=target()
    keep=null
    if(narrow.matches||!row)return
    const r=row.getBoundingClientRect(), b=list.getBoundingClientRect()
    if(r.top>=Math.max(0,b.top)-1&&r.bottom<=Math.min(innerHeight,b.bottom)+1)keep=row
  }
  function onScroll(){
    if(innerWidth===width&&innerHeight===height)remember()
  }
  for(const el of [list,window])el.addEventListener('scroll',onScroll,{passive:true})
  // Firefox can leave the top half of a newly tabbed row behind the edge.
  // Only adjust for visible keyboard focus. Keep a pointer target still.
  list.addEventListener('focusin',event=>{
    if(!narrow.matches&&event.target.matches('button:focus-visible'))revealRow(list,event.target)
  })
  for(const name of ['focusin','focusout','click','pageshow'])window.addEventListener(name,remember)
  window.addEventListener('resize',()=>{
    if(!narrow.matches&&keep&&keep===target())revealRow(list,keep)
    remember()
  })
  remember()
}
trackRows($('cases'))
// Browsers can restore a select separately after the page's scripts have run.
window.addEventListener('pageshow',()=>requestAnimationFrame(()=>{alignOptions();showCurrentRow()}))
// A new #findings entry has no state yet. Back and Forward can also revisit
// an entry with a different comparison without reloading the outer document.
window.addEventListener('hashchange',()=>{
  if(pending.has(location.href)||history.state?.gallery){
    restoreEntry()
    saveChoice()
  }else rememberEntry()
  requestAnimationFrame(alignOptions)
})
// The frame sets the stage height. Never resize it from inside the same delivery.
narrow.addEventListener('change',sizeFrame)
let measuredWidth=$('stage').clientWidth
let pendingFrame
new ResizeObserver(()=>{
  const width=$('stage').clientWidth
  if(measuredWidth===width)return
  measuredWidth=width
  cancelAnimationFrame(pendingFrame)
  pendingFrame=requestAnimationFrame(sizeFrame)
}).observe($('stage'))
