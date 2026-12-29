import fs from 'node:fs/promises';
import path from 'node:path';
const [dest,brief] = process.argv.slice(2);
const {photographicDeck,box} = await import(path.resolve('examples/photographs.mjs'));
const D=await photographicDeck('Noto Serif CJK KR',dest);
const {layout,photo,text,style,notes,save}=D;
const image=async name=>({blob:await fs.readFile(path.join(brief,name+'.png')),w:1672,h:941,contentType:'image/png'});
const [K,M,R]=await Promise.all(['K','M','R'].map(image));
const dark='#100F0E', salt='#FFF0D6', gold='#FFB45E';
const say=(s,n,t,pos,pt,c=salt,bold=false,alignment='left')=>text(s,n,t,box(...pos),style(pt,c,{bold,alignment}));

// 같은 위치에 놓인 K와 자막을 기준으로 관객이 다음 장면을 바꿔 본다.
const centered=(pt,c=salt,bold=false)=>style(pt,c,{alignment:'center',bold});
const titleBar=[box(14,629,1252,75),centered(30),'title'];
const fixK=layout('고정한 염전 장면과 터널 장면',{
  Title:titleBar,
  K:[box(42,22,120,105),style(54,dark,{bold:true}),'body']
});
const anchor=(label,caption)=>{
  const s=fixK(dark,{K:'K',Title:caption});
  photo(s,K,'염전의 전조등 '+label,'K 확대. 오른쪽을 향한 전조등과 운전자, 앞문에서 왼쪽부터 읽히는 TAXI.',box(0,0,640,600),[550,150,748]);
  return s;
};
const cite=(stills)=>[
  '스틸 출처 — 영화제 수업 의뢰에 첨부된 '+stills+'. 가상 영화 수업용 AI 제작 이미지.',
  '편집 조건 출처 — 의뢰문 「새벽 택시」의 ‘편집실에서 온 부탁’. K는 고정하고 터널은 원본 전체 또는 전체 좌우 반전만 쓴다. 화면 속 진행 방향과 앞문의 TAXI를 모두 지킨다.'
];
const wide=box(0,0,1280,720);
const opening=layout('염전 위의 제목',{Title:[box(35,38,1210,164),centered(75,'#172325',true)]});
{
  const s=opening(dark,{Title:'새벽 택시'});
  photo(s,K,'새벽의 염전','K 원본. 분홍빛 염전을 지나는 빨간 택시의 뒷창에 해가 걸려 있다. 차 앞은 화면 오른쪽이고 앞문에 TAXI가 보인다.',wide,[0,0,1672]);
  notes(s,[
    '00:00–00:08 · 8초',
    '00:00–00:03  불을 끄고 3초간 화면만 둔다. 손으로 가리지 않는다.',
    '00:03–00:08  뒷창에 걸린 해를 잠깐 짚는다. “해가 뜹니다. 빨간 택시 한 대가 염전을 가로지릅니다.” 염전을 지나듯 바로 넘긴다.'
  ],cite('K.png'));
}
{
  const s=layout('염전에서의 약속',{})(dark,{});
  photo(s,K,'기사와 앞문','K 확대. 뒷유리에 비친 해와 운전자의 옆얼굴, TAXI가 쓰인 앞문, 오른쪽 맨 끝의 전조등.',box(0,0,1280,492),[338,329,960]);
  say(s,'촬영분','K', [57,519,145,156],87,gold,true);
  say(s,'제목','염전에서 터널까지 한 방향으로', [221,521,1032,92],38,salt,true);
  say(s,'편집 조건','화면에서 달리는 쪽은 같게, 앞문의 TAXI는 똑바로', [223,618,1018,78],26,salt);
  notes(s,[
    '00:08–00:23 · 15초',
    '00:08–00:15  K를 짚고, 기사의 시선을 따라 손끝을 오른쪽 전조등으로 옮긴다. “염전 장면 K입니다. 터널까지 쭉 갑니다. 지금 어느 쪽으로 달리죠?”',
    '00:15–00:16  1초 멈춰 눈으로 따라가게 한다.',
    '00:16–00:23  앞문의 T에서 I까지 짚는다. “오른쪽이죠. 다음 장면도 오른쪽이어야 해요. 앞문의 네 글자도 똑바로 읽혀야 하고요.” 바로 넘긴다.'
  ],cite('K.png'));
}
{
  const s=anchor('선택','K 다음은 M일까요, R일까요? 그대로 쓸까요, 뒤집을까요?');
  photo(s,M,'선택지 M','터널 M 확대. 왼쪽에 켜진 전조등이 있고 앞문에 TAXI가 읽힌다.',box(640,0,640,299),[482,308,1080]);
  photo(s,R,'선택지 R','터널 R. 왼쪽에 붉은 후미등, 오른쪽에 전조등이 있고 앞문에 TAXI가 읽힌다.',box(640,301,640,299),[0,80,1672]);
  say(s,'위 터널','M',[661,18,130,92],42,salt,true);
  say(s,'아래 터널','R',[661,313,130,92],42,salt,true);
  notes(s,[
    '00:23–00:47 · 24초',
    '00:23–00:31  왼쪽 K, 오른쪽 위 M, 아래 R의 이름만 같은 속도로 짚는다. “K는 고정입니다. 터널은 위가 M, 아래가 R. 같은 차가 모두 앞으로 달립니다.”',
    '00:31–00:37  손을 내린다. “한 장면을 통째로 쓰세요. 그대로 둘까요, 좌우로 뒤집을까요?”',
    '00:37–00:47  대답하거나 특정 쪽을 가리키지 않고 10초간 기다린다. 관객이 장면과 반전 여부까지 정한 뒤 00:47에 넘긴다.',
    '비교를 위해 일부를 확대한 화면이다. 실제 편집은 장면 전체를 쓰고 다른 보정이나 중간 장면 삽입은 하지 않는다.'
  ],cite('K.png, M.png, R.png'));
}
{
  const s=anchor('대조','M을 그대로 이으면 택시가 돌아선 듯합니다');
  photo(s,M,'터널의 앞부분','M 확대. 전조등이 화면 왼쪽을 향해 빛을 비춘다. 맞은편 K와 전조등이 마주 본다.',box(640,0,640,600),[608,213,620]);
  say(s,'다음 장면','M', [1118,22,120,105],54,salt,true,'right');
  notes(s,[
    '00:47–00:59 · 12초',
    '00:47–00:54  양쪽 전조등을 중앙으로 따라 짚는다. “두 전조등이 마주 보죠. K는 오른쪽, M은 왼쪽으로 달립니다.”',
    '00:54–00:59  중앙에서 손을 멈춘다. “M을 그대로 이으면 같은 차가 돌아선 듯 보이죠.” 오른쪽 M의 앞문을 짚으며 넘긴다.'
  ],cite('K.png, M.png'));
}
{
  const s=layout('앞문의 글자',{Title:titleBar})(dark,{Title:'M을 좌우로 뒤집으면 방향은 맞아도 글자까지 뒤집힙니다'});
  photo(s,M,'앞문에 적힌 네 글자','반전 전 M의 앞문을 확대한 화면. 손잡이 아래로 T, A, X, I가 왼쪽부터 읽힌다.',box(0,0,1280,600),[858,464,492]);
  notes(s,[
    '00:59–01:13 · 14초',
    '00:59–01:05  화면은 아직 반전 전이다. “그럼 M을 좌우로 뒤집을까요? 전조등은 오른쪽을 향하겠죠.”',
    '01:05–01:13  T와 I를 차례로 짚고 양끝의 자리가 바뀌는 손짓을 한다. “앞문도 뒤집힙니다. I가 맨 앞, T가 맨 뒤로 가요. 거울에 비친 글자처럼요.” 넘긴다.'
  ],cite('M.png'));
}
{
  const s=layout('터널 속의 결정',{})(dark,{});
  photo(s,R,'터널로 들어선 택시','R 원본. 왼쪽에 빨간 후미등, 오른쪽에 흰 전조등이 있다. 진행 방향은 K와 같고 앞문의 TAXI도 똑바로 보인다.',wide,[0,0,1672]);
  say(s,'앞 장면','K 다음엔', [47,47,410,68],27,salt);
  say(s,'제목','R 그대로', [42,106,405,113],46,salt,true);
  notes(s,[
    '01:13–01:30 · 17초',
    '01:13–01:20  왼쪽 빨간 후미등에서 오른쪽 전조등으로, 다시 앞문으로 짚는다. “R입니다. 불빛이 오른쪽으로 뻗고, 앞문도 티, 에이, 엑스, 아이. 잘 읽힙니다.”',
    '01:20–01:25  “R을 뒤집으면 왼쪽으로 가고 글자도 뒤집히겠죠.”',
    '01:25–01:30  손을 내린다. “그래서 이 영화에선 K 다음에 R을 그대로 잇습니다.” 01:30에 상영을 마친다.'
  ],cite('R.png'));
}

await save(6,{shareMedia:true});
