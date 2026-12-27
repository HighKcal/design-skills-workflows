import fs from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';

const out = path.resolve(process.argv[2]);
const source = path.resolve(process.argv[3]);
const helpers = path.resolve(process.argv[4], 'scripts');
const {box,createDeck,finish,quiet}=await import(path.resolve('tools/engine.mjs'));
const font = 'Noto Sans CJK KR';
const deck = createDeck(font);
const {presentation, layout, style, text, notes} = deck;

const navy = '#102F3E', paper = '#FBF8F0', ink = '#112E3C', sea = '#006559';
const cream = '#FFF9E9', mint = '#98E7CC';
const regular = (pt, color=ink, alignment='left') =>
  style(pt, color, {alignment, wrap:'none'});
const strong = (pt, color=ink, alignment='left') =>
  ({...regular(pt,color,alignment), bold:true});
const title = (value) => {
  assert(!value.endsWith('.'));
  return value;
};

const plates = {
  jay: {name:'파랑어치', work:'Blue Jay, 1831', id:'32243-blue-jay', height:981,
    view:[57,93,675], detail:'꽃이 핀 나뭇가지에 푸른 새 세 마리가 보여요.'},
  flamingo: {name:'홍학', work:'American Flamingo, 1838', id:'32572-american-flamingo', height:1175,
    view:[7,183,786], detail:'분홍빛 새가 긴 목을 굽혀 물가에 부리를 내렸어요.'},
  owl: {name:'올빼미', work:'Snowy Owl, 1831', id:'32262-snowy-owl', height:1247,
    view:[46,45,718], detail:'어두운 하늘 아래 나뭇가지 위아래로 둥근 눈 두 쌍이 보여요.'},
  eagle: {name:'독수리', work:'White-Headed Eagle, 1832', id:'32267-white-headed-eagle', height:1183,
    view:[175,73,583], detail:'갈색 날개를 접은 새가 고개를 들어 부리를 벌렸어요.'}
};
for (const p of Object.values(plates)) {
  p.bytes=await fs.readFile(path.join(source, p.id+'.jpg'));
}
const descriptions = [];
function place(s, key, frame, context, view=plates[key].view) {
  const p=plates[key], [x,y,w]=view;
  const h=w*frame.height/frame.width;
  const crop={left:x/800, top:y/p.height, right:1-(x+w)/800, bottom:1-(y+h)/p.height};
  assert(Object.values(crop).every(n=>n>=0 && n<1));
  const alt=context+' '+p.name+' 그림의 일부예요. '+(key==='jay' && context==='오른쪽에 펼친' ? '위에는 고개를 숙인 새가 있고, 아래에는 알을 문 새와 날개를 편 새가 보여요.' : p.detail);
  const photo=s.images.add({blob:p.bytes, contentType:'image/jpeg',position:frame,
    geometry:'rect', crop, alt});
  photo.name = p.name+' 그림';
  descriptions.push({slide:presentation.slides.items.indexOf(s)+1, alt});
}
function narration(s, cues, keys) {
  const credits=keys.map(k=>plates[k]).map(p=>p.name+'  '+p.work+'  https://www.nga.gov/artworks/'+p.id);
  notes(s,cues,[
    '미국 국립미술관(National Gallery of Art, Washington) 소장 판화 일부. John James Audubon 원화, Robert Havell, Jr. 판화. 퍼블릭 도메인.',
    ...credits,
    '그림 이름과 최근에 연 그림을 정렬하는 규칙은 수업용 새 도감의 설정입니다.'
  ]);
}

const cover = layout('새 도감', {
  Title:[box(65,226,574,320),strong(51,cream)]
});
const rowLayout = layout('최근에 연 그림 세 점', {
  Title:[box(72,32,1142,69),strong(35.5)],
  Subtitle:[box(73,104,1140,52),regular(22)],
  '한 차례의 규칙':[box(73,626,1140,64),strong(23.5,sea),'body']
});
const exercise = layout('혼자 해 보는 새 도감', {
  Title:[box(72,26,1142,74),strong(34.5,cream)],
  Subtitle:[box(73,100,1140,52),regular(21.5,cream)]
});

function open(row, key) {
  return [key, ...row.filter(k=>k!==key)].slice(0,3);
}
const first = ['jay','flamingo','owl'];
const second = open(first, 'owl');
const third = open(second, 'eagle');
assert.deepEqual(second,['owl','jay','flamingo']);
assert.deepEqual(third,['eagle','owl','jay']);
assert.deepEqual(open(third,'jay'),['jay','eagle','owl']);
assert.deepEqual(open(third,'flamingo'),['flamingo','eagle','owl']);
function showRow(head, sub, bottom, keys, cues) {
  const s=rowLayout(paper,{Title:title(head),Subtitle:title(sub),'한 차례의 규칙':bottom});
  const locations=['맨 왼쪽에 놓인','가운데 놓인','맨 오른쪽에 놓인'];
  const ages=['가장 최근','그 직전','가장 오래전'];
  keys.forEach((k,i)=>{
    const x=72+i*388;
    place(s,k,box(x,166,360,366),locations[i]);
    text(s,'그림 이름 '+(i+1),plates[k].name,box(x,537,360,42),strong(24.5,ink,'center'));
    text(s,'연 순서 '+(i+1),ages[i],box(x,580,360,36),regular(17.5,'#40585E','center'));
  });
  narration(s,cues,keys);
}
{
  const s=cover(navy,{Title:title('새 도감 앱은\n방금 본 그림을\n어떻게 기억할까?')});
  place(s,'jay',box(644,0,636,720),'오른쪽에 펼친', [56,80,686]);
  narration(s,[
    '0분 00초~0분 20초. 오른쪽 나뭇가지를 짚으며 “파랑어치가 몇 마리 보이나요?”',
    '3초 기다린다. 답이 없으면 위쪽 한 마리와 아래쪽 두 마리를 짚는다.',
    '“이 한 장을 열면 몇 칸을 쓸까요?” 2초 기다린다.',
    '“한 칸이죠. 도감에서 찾아볼까요?” 20초에 넘긴다.'
  ],['jay']);
}
showRow(
  '올빼미를 다시 열면 순서가 어떻게 바뀔까?',
  '최근에 연 서로 다른 그림 세 점만 남아요. 맨 왼쪽이 가장 최근이에요',
  '줄에 있는 그림은 맨 앞으로 옮겨요. 나머지 그림의 순서는 그대로예요.',
  first,[
    '0분 20초~1분 05초. 왼쪽부터 “지금은 파랑어치, 홍학, 올빼미 순이에요. 방금 연 그림은 어느 쪽에 있죠?”',
    '3초 기다린 뒤 왼쪽 파랑어치를 가리킨다. “왼쪽이 맨 앞이에요. 세 자리뿐이라 같은 그림은 한 칸만 써요.”',
    '오른쪽 올빼미를 가볍게 두드린다. “올빼미를 다시 열었어요. 이제 왼쪽부터 어떤 순서가 될까요?”',
    '7초 동안 답을 말하지 않는다. 망설이면 “올빼미를 손으로 가리면 남은 두 그림은 어떤 순서죠?”',
    '한 명의 예상 순서를 듣는다. 정답은 다음 화면에서 보여 준다. 1분 05초에 넘긴다.'
  ]
);
showRow(
  '독수리를 열면 다음 줄은 어떻게 될까?',
  '올빼미가 맨 앞으로 왔어요. 파랑어치와 홍학의 순서는 그대로예요',
  '줄에 없는 그림은 맨 앞에 넣어요. 네 점이 될 때만 맨 뒤를 빼요.',
  second,[
    '1분 05초~2분 00초. “왼쪽부터 올빼미, 파랑어치, 홍학이네요. 올빼미가 두 장이 됐나요?” 3초 기다린다.',
    '왼쪽 올빼미 하나를 짚고 나머지 두 장을 훑는다. “한 장을 옮겼으니 여전히 세 점이에요. 빠진 그림도 없어요.”',
    '“다음은 독수리예요. 지금 이 줄에 있나요?” 3초 기다린다. “맨 앞에 독수리를 넣고 네 번째를 빼면 누가 빠질까요? 이유도 생각해 보세요.”',
    '10초간 이 화면을 유지한다. 답이 없으면 맨 왼쪽 바깥에 손을 펴고 “여기에 독수리를 넣고 하나씩 세어 볼까요?”',
    '두 사람의 예상을 짧게 듣는다. 맞고 틀림은 아직 말하지 않는다. 2분에 넘긴다.'
  ]
);
showRow(
  '맨 뒤에 있던 홍학이 줄에서 빠졌어요',
  '독수리를 맨 앞에 넣자 홍학이 네 번째가 됐어요. 자리는 세 개뿐이에요',
  '홍학은 도감에 그대로 있어요. 다시 열면 줄은 어떻게 바뀔까요?',
  third,[
    '2분 00초~2분 40초. “예상과 같은가요?” 왼쪽부터 독수리, 올빼미, 파랑어치를 짚고 오른쪽 빈 곳에서 손을 멈춘다.',
    '“홍학이 왜 빠졌죠?” 5초 기다린다. 막히면 “독수리를 넣기 직전 맨 뒤에 있던 그림은요?”',
    '“올빼미를 다시 열고 나니 홍학을 안 본 지 가장 오래됐죠. 독수리가 들어오자 홍학이 네 번째가 됐어요.”',
    '“그럼 도감에서 홍학을 다시 찾을 수 있을까요?” 3초 기다린다. “원본은 남아요. 이제 여러분 차례예요.” 2분 40초에 넘긴다.'
  ]
);
{
  const s=exercise(navy,{
    Title:title('새 도감에서 그림 하나를 열고 다음 줄을 적어 봐요'),
    Subtitle:title('줄에는 최근에 연 서로 다른 그림 세 점만 남아요. 맨 왼쪽이 가장 최근이에요')
  });
  const slots=[72,334,596,968];
  const choices=[...third,'flamingo'];
  text(s,'현재 줄의 범위','지금 줄에 있는 세 그림',box(72,150,764,42),strong(19.5,mint,'center'));
  text(s,'줄 밖의 범위','줄 밖의 그림',box(968,150,240,42),strong(19.5,mint,'center'));
  const contexts=['지금 줄의 맨 왼쪽에 놓인','지금 줄 가운데 놓인',
    '지금 줄의 맨 오른쪽에 놓인','줄 밖에서 고를 수 있는'];
  choices.forEach((k,i)=>{
    const x=slots[i];
    place(s,k,box(x,194,240,244),contexts[i]);
    text(s,'그림 이름 '+(i+1),plates[k].name,box(x,445,240,48),strong(20.5,cream,'center'));
  });
  const line=(name,condition,action,y)=>{
    text(s,name+' 조건',condition,box(72,y,205,52),strong(21.5,mint));
    text(s,name+' 방법',action,box(286,y,940,action.includes('\n')?79:49),regular(21.5,cream));
  };
  line('옮기기','줄에 있으면','그 그림만 맨 왼쪽으로 옮겨요. 나머지는 원래 순서대로 남아요.',505);
  line('넣기','줄에 없으면','맨 왼쪽에 넣고 나머지는 한 칸씩 오른쪽으로 밀어요.\n네 점이 될 때만 맨 오른쪽 그림을 빼요.',555);
  text(s,'다음 차례','줄에서 빠져도 원본은 도감에 남아요. 다음 차례는 방금 적은 줄로 시작해요.',
    box(72,641,1158,55),regular(19,cream));
  narration(s,[
    '2분 40초~3분 30초. 왼쪽 세 그림과 오른쪽 홍학을 따로 짚는다. “지금 줄부터 시작해요. 네 그림 중 열고 싶은 한 점을 고르세요.”',
    '“다음 줄을 왼쪽부터 적고, 빠진 그림이 있다면 이유까지 짝에게 말해 주세요.” 12초 기다린다.',
    '막히면 선택한 그림을 가리키게 하고 “그 그림이 지금 줄에 있나요? 아래 두 방법 중 어느 쪽을 따라가면 되죠?”',
    '한 명의 답을 듣는다. 확인할 때만 쓴다. 홍학을 고르면 홍학, 독수리, 올빼미가 남고 파랑어치가 빠진다. 파랑어치를 고르면 파랑어치, 독수리, 올빼미로 바뀌며 빠지는 그림은 없다.',
    '올빼미를 고르면 올빼미, 독수리, 파랑어치다. 독수리는 이미 맨 앞이라 그대로다. “방금 만든 줄에서 짝이 이어서 다른 그림을 열어 보세요.” 3분 30초에 마친다.'
  ],choices);
}

const requirements={explicitTotalSlideCount:5,requiredNativeTableOwnerSlides:[],
  requiredNativeChartOwnerSlides:[],layoutArgs:['--cover-role','cover']};
await finish(deck,out,requirements);

const run=(file,...args)=>execFileSync('python3',[path.join(helpers,file),...args],{encoding:'utf8'});
const auditFile=path.join(out,'out','deck.pptx');
const list=()=>JSON.parse(run('picture_text.py',auditFile));
const inventory=list();
assert.equal(inventory.pictures.length,descriptions.length);
for(const [i,picture] of inventory.pictures.entries()){
  assert.equal(picture.slide,descriptions[i].slide);
}
{
  const originalDir=path.join(out,'original');
  await fs.mkdir(originalDir);
  for(const dir of ['preview','out','private']){
    await fs.rename(path.join(out,dir),path.join(originalDir,dir));
  }
  const original=path.join(originalDir,'out','deck.pptx');
  let prepared=original;
  if(inventory.pictures.some((pic,i)=>pic.description!==descriptions[i].alt)){
    const updated=path.join(originalDir,'private','pictures.json');
    inventory.pictures.forEach((pic,i)=>{pic.description=descriptions[i].alt;});
    await fs.writeFile(updated,JSON.stringify(inventory,null,2));
    prepared=path.join(originalDir,'private','described.pptx');
    run('picture_text.py',original,'--descriptions',updated,'--save-as',prepared);
  }
  execFileSync('python3',['-c',String.raw`
from zipfile import ZipFile
from copy import copy
import sys,xml.etree.ElementTree as ET
with ZipFile(sys.argv[1]) as source, ZipFile(sys.argv[2],'x') as target:
    for item in source.infolist():
        info = copy(item)
        info.date_time = (1980,1,1,0,0,0)
        data = source.read(item)
        if info.filename in ('docProps/core.xml', 'docProps/app.xml'):
            root=ET.fromstring(data)
            keep={'title':'새 도감 앱은 방금 본 그림을 어떻게 기억할까?', 'Slides':'5', 'Notes':'5', 'HiddenSlides':'0'}
            for node in list(root):
                name=node.tag.split('}')[-1]
                if name in keep:node.text=keep[name]
                else:root.remove(node)
            data=ET.tostring(root, encoding='UTF-8', xml_declaration=True)
        target.writestr(info,data)
`,prepared,path.join(out,'candidate.pptx')]);
  execFileSync(process.execPath,[path.resolve('tools/refinalize.mjs'),out,original,font,'12192000,6858000','5','-','-','--review'],{stdio:'inherit'});
}
assert.deepEqual(list().pictures,inventory.pictures);
await fs.writeFile(path.join(out,'private','inspection.json'),run('inspect_deck.py',auditFile,'--json'));
