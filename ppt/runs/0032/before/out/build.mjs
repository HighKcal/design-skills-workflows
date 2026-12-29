import fs from 'node:fs/promises';
import path from 'node:path';
const [dest,brief] = process.argv.slice(2);
const {photographicDeck,box} = await import(path.resolve('examples/photographs.mjs'));
const D = await photographicDeck('Noto Serif CJK KR',dest);
const {layout,photo,text,style,notes,save}=D;
const image=async name=>({blob:await fs.readFile(path.join(brief,name+'.png')),w:1672,h:941,contentType:'image/png'});
const [K,M,R] = await Promise.all(['K','M','R'].map(image));
const ink='#0D0D0C', cream='#FFECC9', amber='#FFB741';
const put=(s,name,copy,x,y,w,h,pt,color=cream,alignment='left',bold=false)=>text(s,name,copy,box(x,y,w,h),style(pt,color,{bold,alignment,verticalAlignment:'middle',wrap:'none'}));
const full=[0,0.25,1672];
const briefSource='편집 조건은 의뢰문 「새벽 택시」 중 ‘편집실에서 온 부탁’과 ‘강연에서’에 따랐다.';
const credit=(s,script,stills)=>notes(s,script,['스틸은 의뢰인이 이 가상 영화 수업에 제공한 AI 제작 이미지다. '+stills,briefSource]);
const edit=layout('편집대',{
   Title:[box(43,137,305,183),style(39,cream,{bold:true,verticalAlignment:'middle',wrap:'none'})],
   Body:[box(44,352,301,124),style(18.5,cream,{verticalAlignment:'middle',wrap:'none'})],
   Footer:[box(44,32,304,66),style(16,amber,{verticalAlignment:'middle',wrap:'none'}),'body']
});
{
  const s=layout('영화 제목',{Title:[box(65,20,1150,185),style(91,cream,{bold:true,alignment:'center',verticalAlignment:'middle',wrap:'none'})]})(ink,{Title:'새벽 택시'});
  photo(s,K,'염전의 새벽','염전 촬영분 K. 해가 뒷좌석 창에 비치고 빨간 택시가 화면 오른쪽을 향해 달린다.',box(0,0,1280,720),full);
  credit(s,[
    '00:00–00:11 · 11초',
    '처음 3초는 말없이 차가 달리는 모습을 보여 준다. 뒷좌석 유리창에 비친 해를 가볍게 짚는다.',
    '“해가 막 떠오릅니다. 빨간 택시 한 대가 염전을 가로지릅니다.”',
    '시선을 운전석으로 옮긴다. 11초에 앞문이 커지도록 다음 장으로 넘긴다.'
  ],'K.png를 화면 가득 사용했다.');
}
{
  const s=edit(ink,{Title:'염전을 지나\n터널까지',Body:'화면에선 늘 같은 쪽으로.\n앞문의 TAXI는 똑바로.',Footer:'염전 장면 확대'});
  photo(s,K,'염전 K의 운전석','K 부분 확대. 운전자는 오른쪽을 바라보고 전조등은 오른쪽에 있다. 앞문에 TAXI가 읽힌다.',box(360,0,920,720),[496,282,835]);
  put(s,'염전 촬영분','K',380,6,80,80,36,ink,'center',true);
  credit(s,[
    '00:11–00:28 · 17초',
    '사진 위쪽 K를 짚은 뒤 택시를 가리킨다. 운전자의 얼굴에서 차 앞쪽으로 천천히 손을 옮긴다.',
    '“앞 장면은 염전에서 찍은 K예요. 택시는 터널까지 쭉 전진합니다. 다음 화면에서도 같은 쪽으로 달려야 해요.”',
    '앞문을 짚는다. “여기, 영어로 쓴 택시 네 글자도 똑바로 읽혀야 합니다.”',
    '28초에 손을 내리고 두 후보를 함께 보여 준다.'
  ],'K.png의 운전석과 앞문을 수업용으로 확대했다. 염전 장면 K는 고정이다.');
}
{
  const s=edit(ink,{Title:'K 다음은\n어느 컷?',Body:'화면 전체를 그대로 쓰거나\n좌우로 뒤집으세요.',Footer:'터널 두 장면 확대'});
  photo(s,K,'앞 장면 K','앞에 놓을 염전 촬영분 K 전체. 택시가 오른쪽을 향한다.',box(0,517.5,360,202.5),full);
  put(s,'고정한 앞 장면','K',11,520,50,48,20,ink,'center',true);
  photo(s,M,'터널 M','터널 촬영분 M 확대. 전조등은 왼쪽에 있고 앞문에는 TAXI가 보인다.',box(360,0,920,357),[484,354,1090]);
  photo(s,R,'터널 R','터널 촬영분 R 확대. 전조등은 오른쪽에 있고 앞문에는 TAXI가 보인다.',box(360,363,920,357),[0,84,1672]);
  put(s,'첫 번째 후보','M',383,14,87,84,37,amber,'center',true);
  put(s,'두 번째 후보','R',383,377,87,84,37,amber,'center',true);
  credit(s,[
    '00:28–00:49 · 21초',
    '28초부터 위의 M과 아래의 R을 차례로 짚는다. 두 후보에 같은 시간을 쓴다.',
    '“K 뒤에 M이나 R을 바로 붙여 보세요. 같은 택시예요. 터널은 화면 전체를 그대로 쓰거나 좌우로만 뒤집을 수 있어요. 어떤 컷을 어떻게 쓰시겠어요?”',
    '42초부터 49초까지 7초 동안 말없이 기다린다. 손을 거두고 관객이 스스로 고르게 한다. 49초에 넘긴다.'
  ],'왼쪽 아래는 K.png 전체, 오른쪽 위와 아래는 각각 M.png와 R.png의 일부다. K는 고정이고 두 터널 촬영분 모두 전진한다. 다른 보정이나 중간 장면 삽입은 할 수 없다.');
}
{
  const s=layout('두 컷의 연결',{})(ink,{});
  photo(s,K,'염전의 진행 방향','염전 K의 앞부분. 오른쪽을 보는 운전자와 오른쪽 전조등, 똑바로 선 TAXI가 함께 보인다.',box(0,0,637,540),[517,174,800]);
  photo(s,R,'터널의 진행 방향','터널 R의 앞부분. 운전자와 전조등이 K와 같은 쪽을 향하고 앞문에는 TAXI가 읽힌다.',box(643,0,637,540),[733,56,828]);
  put(s,'염전 촬영분','K',18,1,80,76,36,ink,'center',true);
  put(s,'터널 촬영분','R',661,1,80,76,36,amber,'center',true);
  put(s,'선택','K 다음에 R을 그대로 붙입니다.',38,554,1204,77,33,cream,'center',true);
  put(s,'두 컷의 공통점','두 컷 모두 택시가 오른쪽을 향하고 앞문의 TAXI도 똑바로 읽힙니다.',38,628,1204,63,19,cream,'center');
  credit(s,[
    '00:49–01:03 · 14초',
    '“저는 K 다음에 R을 그대로 붙이겠습니다.”',
    '왼쪽과 오른쪽의 운전자를 차례로 짚는다. “두 화면에서 운전자가 오른쪽을 보죠. 전조등도 오른쪽에 있습니다.”',
    '두 앞문을 읽듯 왼쪽에서 오른쪽으로 가리킨다. “앞문의 택시도 둘 다 똑바로 읽혀요.” 63초에 넘긴다.'
  ],'왼쪽은 K.png, 오른쪽은 R.png다. 두 촬영분의 앞부분을 반전 없이 수업용으로 확대했다.');
}
{
  const s=layout('반전 검토',{})(ink,{});
  photo(s,M,'터널 M의 전조등과 앞문','M을 뒤집기 전의 확대 화면. 왼쪽을 비추는 두 전조등과 똑바로 쓰인 TAXI가 한 화면에 보인다.',box(0,0,1280,466),[567,373,782]);
  put(s,'질문','왼쪽을 향한 M을 좌우로 뒤집으면?',42,489,1196,85,34,cream,'center',true);
  put(s,'방향 변화','전조등은 오른쪽을 비추고',37,592,565,74,23,amber,'center');
  put(s,'글자 변화','앞문의 TAXI는 거꾸로 읽힙니다.',648,592,595,74,23,amber,'center');
  credit(s,[
    '01:03–01:20 · 17초',
    '왼쪽의 불빛을 짚는다. “이건 M을 확대한 거예요. 글씨는 잘 읽히는데, 전조등이 왼쪽을 비추죠. 좌우를 뒤집어 볼까요?”',
    '손을 오른쪽으로 옮기다가 앞문에서 멈춘다. “차는 오른쪽을 향합니다. 그런데 이 앞문까지 뒤집히니까 글씨가 거울에 비친 것처럼 보이겠죠.”',
    '80초에 전체 터널 장면으로 넘긴다.'
  ],'M.png의 앞부분을 확대했다. 사진은 반전 전이다. 좌우 반전은 화면 전체에 적용되므로 앞문 글자만 따로 고칠 수 없다.');
}
{
  const s=layout('터널 진입',{})(ink,{});
  photo(s,R,'터널을 달리는 택시','R 전체 장면. 염전 K와 같은 오른쪽으로 달리는 빨간 택시의 앞문에 TAXI가 똑바로 보인다.',box(0,0,1280,720),full);
  put(s,'최종 편집','염전 K에서 터널 R로, 그대로',40,625,804,83,26,cream,'left',true);
  credit(s,[
    '01:20–01:30 · 10초',
    '오른쪽 전조등과 앞문을 짧게 짚는다. “R을 뒤집으면 방향도 글씨도 어긋나죠. 이 영화에선 K에서 R로, 두 컷을 그대로 잇습니다.”',
    '마지막 1초는 사진에 시선을 두고 침묵한다. 90초에 강연을 마친다.'
  ],'R.png를 화면 가득 사용했다. 두 조건은 이 영화의 해당 구간에만 적용된다. 납품 영상은 K와 R을 모두 원래 화면 전체로 쓴다.');
}
await save(6,{shareMedia:true});

