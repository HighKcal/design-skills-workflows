import fs from 'node:fs/promises';
import path from 'node:path';
const [dest,brief] = process.argv.slice(2);
const {photographicDeck,box} = await import(path.resolve('examples/photographs.mjs'));
const family='Noto Serif CJK KR';
const D=await photographicDeck(family,dest);
const {layout,text,style,photo,notes,save}=D;
const still=async id=>({blob:await fs.readFile(path.join(brief,id+'.png')),w:1672,h:941,contentType:'image/png'});
const [K,M,R]=await Promise.all(['K','M','R'].map(still));
const coal='#0B0B0A', milk='#FFF3D7', gold='#FFCA6F', garnet='#440F0B';
const format=(size,ink=milk,bold=true,alignment='left')=>style(size,ink,{bold,alignment,verticalAlignment:'middle',wrap:'none'});
const write=(s,name,txt,frame,...opts)=>text(s,name,txt,box(...frame),format(...opts));
const entire=[0,0.25,1672];

const source='편집 조건은 의뢰서 「새벽 택시」의 ‘편집실에서 온 부탁’과 ‘강연에서’를 따랐습니다.';
const cite=(files,part)=>['의뢰인이 제공한 영화 수업용 AI 스틸 '+files+'을 사용했습니다. '+part,source];

const opening=layout('새벽',{Title:[box(20,41,1240,262),format(128,garnet,true,'center')]});
{
  const s=opening(coal,{Title:'새벽 택시'});
  photo(s,K,'창문에 뜬 해','염전 장면 K의 확대 화면. 빨간 택시의 뒷좌석 창문에 아침 해가 걸리고 운전자의 옆얼굴이 보인다.',box(0,0,1280,720),[318,161,678]);
  notes(s,[
    '0–8초 · 8초. 불이 꺼지면 첫 2초는 아무 말 없이 창문에 뜬 해를 보여 줍니다. 화면은 짚지 않습니다.',
    '“해가 뜹니다. 빨간 택시 한 대가 염전을 지납니다.”',
    '8초에 ‘지납니다’가 끝나면 택시의 앞부분으로 넘깁니다.'
  ],cite('K.png','수업을 위해 창문 부근만 확대했습니다.'));
}

const study=layout('촬영분 대조',{Title:[box(26,553,1228,78),format(35,milk,true,'center')],Body:[box(18,630,1244,61),format(21,milk,false,'center')]});
const label=(s,name,id,ink=gold,side='left')=>write(s,name,id,[side==='left'?33:1140,8,107,115],58,ink,true,side);
{
  const s=study(coal,{Title:'첫 컷 K는 그대로 둡니다',Body:'화면에서 달리는 방향은 같아야 하고, TAXI는 똑바로 읽혀야 합니다.'});
  label(s,'염전 촬영분','K',garnet);
  photo(s,K,'염전 K의 앞문과 전조등','K를 확대하면 TAXI가 똑바로 적힌 앞문 오른쪽으로 차의 앞쪽과 둥근 전조등이 보인다.',box(0,0,1280,534),[527,268,1046]);
  notes(s,[
    '8–26초 · 18초. K를 짚은 뒤 전조등과 앞문을 차례로 가리킵니다. 아직 어느 쪽으로 달리는지는 말하지 않습니다.',
    '“염전 장면 K는 그대로 둡니다. 택시는 한 번도 방향을 바꾸지 않고 터널까지 달려요. 이 영화에선 다음 화면에서도 같은 쪽으로 달려야 합니다. 앞문의 네 글자, 티, 에이, 엑스, 아이도 똑바로 읽혀야 해요.”',
    '26초에 손을 내리고 두 터널 장면으로 넘깁니다.'
  ],cite('K.png','앞문과 전조등을 확대한 화면입니다. K는 편집할 수 없습니다.'));
}
{
  const s=study(coal,{Title:'K 다음에 어느 장면을 이을까요?',Body:'그대로 쓸지, 좌우로 뒤집을지도 골라 보세요.'});
  label(s,'첫 번째 터널','M');
  label(s,'두 번째 터널','R',gold,'right');
  photo(s,M,'터널 M의 앞문과 전조등','터널 M의 앞부분. 앞문에 TAXI가 보이고 두 전조등은 왼쪽을 비춘다.',box(0,0,637,534),[523,232,709]);
  photo(s,R,'터널 R의 앞문과 전조등','터널 R의 앞부분. 앞문에 TAXI가 보이고 전조등은 오른쪽을 비춘다.',box(643,0,637,534),[811,65,846]);
  notes(s,[
    '26–49초 · 23초. 왼쪽의 M, 오른쪽의 R만 짚고 객석을 봅니다.',
    '“터널 장면 M과 R입니다. 지금은 앞부분만 키웠어요. 영화엔 장면 전체를 그대로 쓰거나 통째로 좌우로 뒤집어 넣을 수 있어요. 어느 컷을 어떻게 이을까요?”',
    '40–49초에는 9초 동안 말없이 기다립니다. 관객이 장면과 반전 여부를 모두 고를 때까지 단서를 짚거나 답을 암시하지 않습니다. 49초에 넘깁니다.'
  ],cite('M.png와 R.png','비교를 위해 두 화면을 확대했습니다. 실제 편집에서는 터널 장면 전체만 사용합니다.'));
}

const opposite=layout('터널의 불빛',{Title:[box(52,140,1166,85),format(38,gold)]});
{
  const s=opposite(coal,{Title:'K는 오른쪽, M은 왼쪽으로'});
  photo(s,M,'터널 M 전체','M 전체 화면. 택시의 전조등은 왼쪽을 향한다. 택시의 앞문에는 TAXI가 바로 적혀 있다.',box(0,0,1280,720),entire);
  write(s,'좌우 반전의 결과','M이든 R이든 좌우로 뒤집으면 TAXI가 거꾸로 보입니다.',[55,223,1160,61],22,milk,false);
  notes(s,[
    '49–68초 · 19초. M의 두 전조등에서 왼쪽으로 퍼지는 빛을 짚습니다. 이어 앞문의 T부터 I까지 손을 움직입니다.',
    '“M은 왼쪽을 비추죠. K에서 오른쪽으로 가던 차가 돌아선 것 같아요. M을 뒤집으면 방향은 맞지만, 앞문의 글자까지 거울처럼 뒤집힙니다. R을 뒤집어도 글자가 뒤집히고 차도 왼쪽으로 가요.”',
    '68초에 손을 거두고 실제로 이을 두 장면 중 첫 컷으로 넘깁니다.'
  ],cite('M.png','M 전체를 원래 방향으로 보여 줍니다. 앞서 본 K.png와 R.png를 기준으로 진행 방향과 좌우 반전의 결과를 대조합니다.'));
}

const project=layout('두 컷 상영',{Title:[box(39,628,1198,75),format(26,milk)]});
{
  const s=project(coal,{Title:'전조등을 따라 오른쪽으로'});
  label(s,'염전 촬영분','K',garnet);
  photo(s,K,'염전 K 전체','염전의 빨간 택시가 화면 오른쪽으로 달린다. 전조등은 화면 오른쪽, 앞문에는 TAXI가 보인다.',box(0,0,1280,720),entire);
  notes(s,[
    '68–76초 · 8초. K의 앞문에서 차체 오른쪽 끝의 전조등으로 손을 옮깁니다.',
    '“붙여 볼까요? 앞문에 택시, 잘 읽히죠. 이제 전조등을 따라 오른쪽으로 가 볼게요.”',
    '74초에 손을 내립니다. 2초 동안 화면을 보여 주고 76초에 곧바로 다음 컷으로 넘깁니다.'
  ],cite('K.png','앞 장면으로 확정된 K를 원래 방향 그대로 보여 줍니다.'));
}
{
  const s=project(coal,{Title:'K 다음엔 R을 그대로 잇습니다'});
  label(s,'터널 촬영분','R');
  photo(s,R,'터널 R 전체','터널의 빨간 택시가 화면 오른쪽을 향해 전조등을 비춘다. 화면 오른쪽의 앞바퀴 옆에 TAXI가 똑바로 보인다.',box(0,0,1280,720),entire);
  notes(s,[
    '76–90초 · 14초. 전환 직후 1초는 기다립니다. 오른쪽으로 뻗는 불빛과 그 왼쪽 앞문의 네 글자를 짚습니다.',
    '“R에서도 택시는 오른쪽으로 달려요. 앞문도 티, 에이, 엑스, 아이. 그대로 읽히죠. 그래서 이 영화에선 K 다음에 R을 뒤집지 않고 잇습니다.”',
    '89초에 말을 마칩니다. R을 1초 더 남기고 90초에 상영을 끝냅니다.'
  ],cite('R.png','바로 앞 K.png에 이어 R의 전체 화면을 좌우 반전 없이 보여 줍니다.'));
}

await save(6,{shareMedia:true});

