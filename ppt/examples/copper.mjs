// A public-domain artwork seen at three scales. The released deck contains the original JPEGs.
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import path from 'node:path';
import { box, photographicDeck } from './photographs.mjs';

const [directory, originals, variant] = process.argv.slice(2);
assert(!variant || ['--counter','--study'].includes(variant));
const alternate = variant === '--counter';
const selected = !variant;
const both = selected || alternate;
const { style, layout, text, notes, photo, save } =
  await photographicDeck('Noto Serif CJK KR', directory);

const art = {
  left: ['DT230',3811,1853,'f34be184b959783825dcf6fac2729a2c46d67400f4ad00e19943af9879f3fe6e'],
  pair: ['as53.7.1,2.R',4000,1000,'6467d86c9ce40b681dba24c9bfae6a640fef3a232c5faa918c22d02a6fdccc34'],
  panel: ['DP153047',1501,2000,'e4fdedf136c3a20f7c1d1a880f0df400c5e4ec76c8c29e9a1446a2e9897db1a7'],
  ore: ['azum',4288,2848,'60188ecbbe357977d51858d7b4c931cd13a54e6ef449d95be6e0c4d4d0fd98f6'],
};
const collection = '오가타 고린, Irises at Yatsuhashi (Eight Bridges), 1709년 이후. 종이에 금박, 먹과 채색. The Metropolitan Museum of Art, Purchase, Louisa Eldridge McBurney Gift, 1953. 53.7.1, .2. Public Domain. https://www.metmuseum.org/art/collection/search/39664';
const study = 'The Metropolitan Museum of Art, Designing Nature: The Rinpa Aesthetic in Japanese Art, 2012, 주 30. https://resources.metmuseum.org/resources/metpublications/pdf/Designing_Nature_The_Rinpa_Aesthetic_in_Japanese_Art.pdf#page=41';
const mineral = '광물 표본 사진. Géry Parent, Azurite sur malachite, 2009. Public domain. https://commons.wikimedia.org/wiki/File:Azurite_sur_malachite_(R%C3%A9publique_D%C3%A9mocratique_du_Congo)_ex_Za%C3%AFre.jpg';
const blue = 'Handbook of Mineralogy, Azurite. https://handbookofmineralogy.org/pdfs/azurite.pdf';
const green = 'Handbook of Mineralogy, Malachite. https://handbookofmineralogy.org/pdfs/malachite.pdf';
const plates = {};
for (const [key,[file,w,h,hash]] of Object.entries(art)) {
  let blob;
  if (!originals || originals === '-') {
    // Read the four unmodified photographs from a pristine copy. No text or slide raster is reused.
    blob = execFileSync('python3',['-B','-c',String.raw`from sys import argv,stdout
from hashlib import sha256
from zipfile import ZipFile
with ZipFile(argv[1]) as z:
 for n in z.namelist():
  if n.startswith("ppt/media/") and sha256(z.read(n)).hexdigest()==argv[2]:
   stdout.buffer.write(z.read(n))
   break
 else:
  raise ValueError("Use the distributed PPTX or provide an original image directory")
`, 'examples/금-위에-핀-꽃.pptx', hash],{maxBuffer:16*1024*1024});
  } else {
    const input = path.resolve(originals);
    assert(input.startsWith(path.resolve('.work')+path.sep) && await fs.realpath(input) === input);
    blob = await fs.readFile(path.join(input,file+'.jpg'));
  }
  assert.equal(createHash('sha256').update(blob).digest('hex'),hash);
  plates[key] = {blob,w,h};
}
const ink='#141E23', paper='#FCF7EC', night='#09172B', copper='#FFB284';
function lettering(pt, color=ink, additional={}) {
  return style(pt,color,{wrap:'none',verticalAlignment:'middle',...additional});
}
function write(s, name, value, bounds, ...args) {
  return text(s,name,value,box(...bounds),lettering(...args));
}
const artwork = (s, key, name, alt, position, region) =>
  photo(s,plates[key],name,alt,box(...position),region);
function bookend(last) {
  const word = last ? '구리' : '꽃';
  const s = layout(last?'다시 본 병풍':'첫 만남',{})(night,{});
  artwork(s,'left',last?'다시 본 꽃 무리':'첫눈에 본 꽃 무리',
    '왼쪽 병풍의 일부. 금박 위에 짙푸른 꽃과 긴 초록 잎이 모여 있다. 세로로 긴 금빛 틈이 꽃 무리를 가른다.',
    [0,0,1280,720],[165,119,1766]);
  // Set the words in the unpainted field between the two banks of irises.
  write(s,'Title','금\n위\n에\n핀\n'+word.split('').join('\n'),
    selected?[830,55,112,650]:alternate?[842,last?12:60,112,585]:[855,25,112,666],both?56:62,ink,
    {alignment:'center',lineSpacing:1.08,verticalAlignment:selected?'top':'middle'});
  if(last) notes(s,[
    '[2:05~2:25] [처음과 같은 부분을 보여 줍니다. 화면 문구는 강연에서 지은 표현입니다.]',
    '“처음엔 금 위에 핀 꽃이었죠. 꽃과 잎을 한 번 더 바라보면, 금 위에 핀 구리가 보입니다.”',
    '[마지막 4초는 말없이 기다립니다.]',
  ],[collection,study,blue,green]);
  else notes(s,[
    '[0:00~0:16] [처음 3초는 색을 보게 합니다.]',
    '“꽃 뒤로 보이는 금빛 바탕은 진짜 금박이에요. 금속을 하나 더 찾아볼까요?”',
  ],[collection,study]);
  return s;
}
bookend(false);
{
  const s=layout('열두 폭',{
    Title:[box(52,15,1160,119),lettering(39,paper)],
  })('#000000',{Title:'야쓰하시의 붓꽃'});
  artwork(s,'pair','여섯 폭씩 한 쌍',
    '여섯 폭 병풍 두 틀을 펼친 모습. 푸른 꽃과 초록 잎 사이로 검은 다리가 불규칙하게 꺾이며 이어진다.',
    [0,168,1280,320],[0,0,4000]);
  write(s,'화가','오가타 고린',[53,547,487,53],23,paper);
  write(s,'제작 시기','1709년 이후',[53,598,487,54],18,paper);
  write(s,'재료','종이에 금박, 먹과 채색',[625,547,600,53],19,paper,{alignment:'right'});
  write(s,'소장처','메트로폴리탄미술관 소장',[625,598,600,54],18,paper,{alignment:'right'});
  notes(s,[
    '[0:16~0:40] [작품 이름은 뜻을 풀어 옮겼습니다.]',
    '“오가타 고린이 여섯 폭씩 두 틀에 그린 붓꽃입니다. 다리를 천천히 건너 보세요. 꽃과 잎에서 어떤 두 색이 보이나요?”',
    '[그림 양쪽에 시선을 줄 시간을 5초 둡니다.]',
  ],[collection,'작품 영문명은 Irises at Yatsuhashi (Eight Bridges). 한국어 제목은 이 강연에서 옮겼습니다.']);
}
for (const leaf of [false,true]) {
  const title=leaf?'공작석':'남동석';
  const pigment = leaf?'Malachite':'Azurite';
  const fill=leaf?'#0A422F':'#172C61';
  const s=layout(leaf?'초록 잎':'푸른 꽃',{
    Title:[box(501,152,278,344),lettering(63,fill,{alignment:'center',lineSpacing:1.12})],
  })(paper,{Title:title.split('').join('\n')});
  write(s,'광물',pigment,[488,510,304,72],23,fill,{alignment:'center',italic:true});
  const petalFrame = leaf && alternate ? 800:0;
  const rockFrame = 800-petalFrame;
  artwork(s,'panel',leaf?'잎의 일부':'꽃의 일부',
    leaf?'금빛 바탕 앞으로 겹쳐 올라온 녹색 잎.':'금빛 바탕에 파란 꽃잎과 가는 붓 자국이 보인다.',
    [petalFrame,0,480,720],leaf?(selected?[265,1070,612]:alternate?[324,705,704]:[215,967,640]):[247,309,580]);
  artwork(s,'ore',leaf?'공작석 표본의 일부':'남동석 표본의 일부',
    leaf?'비교 표본. 광물 표면의 초록 알갱이가 층층이 모여 있다.':'비교 표본. 파랗게 빛나는 결정 사이로 짙은 틈이 보인다.',
    [rockFrame,0,480,720],leaf?(selected?[718,74,877]:alternate?[1085,1464,845]:[158,253,742]):[1536,929,740]);
  notes(s,leaf?[
    '[1:05~1:30]',
    '“잎의 초록은 공작석으로 낼 수 있어요. 미술관은 이 병풍에서 두 안료를 모두 확인했어요.”',
    '“파란 돌과 초록 돌에 함께 든 금속은 뭘까요?”',
    '[4초 기다립니다.]',
  ]:[
    '[0:40~1:05] [왼쪽의 꽃 다음 오른쪽의 결정에 눈길을 보냅니다.]',
    '“오른쪽은 색을 비교하려고 따로 고른 광물 표본이에요. 꽃잎에서 본 파랑이 보이죠?”',
    '[3초 동안 살펴봅니다.]',
    '“이 짙푸른 돌이 남동석입니다. 파란 안료의 재료죠.”',
    '[미술관은 푸른 부분에서 다른 안료 성분도 소량 확인했습니다. 특정 꽃잎 전체가 한 가지 광물이라는 주장은 피합니다.]',
  ],[collection,study,mineral,leaf?green:blue]);
}
{
  let s;
  if(both) {
    s=layout('한 표본',{
      Title:[box(655,20,587,117),lettering(28,paper,{alignment:'center'})],
    })(night,{Title:'두 색에 깃든 구리'});
    artwork(s,'ore','한 표본의 두 광물',
      '색을 대조하기 위해 따로 고른 표본이다. 앞서 확대한 파란 남동석과 초록 공작석이 한 표본에 맞닿아 있다.',
      [0,0,615,720],selected?[640,56,2370]:[927,54,2320]);
    write(s,'원소 기호','Cu',[652,105,592,313],179,copper,{alignment:'center'});
    write(s,'푸른 안료','남동석',[692,468,151,62],22,paper);
    write(s,'남동석 화학식','Cu₃(CO₃)₂(OH)₂',[852,460,392,78],31,paper);
    write(s,'초록 안료','공작석',[692,561,151,62],22,paper);
    write(s,'공작석 화학식','Cu₂CO₃(OH)₂',[852,553,392,78],31,paper);
  } else {
  s=layout('원소와 두 광물',{
    Title:[box(55,47,913,93),lettering(37,paper)],
  })(night,{Title:'두 광물에 모두 구리가 있습니다'});
  write(s,'원소 기호','Cu',[32,178,540,450],231,copper);
  write(s,'푸른 안료','남동석',[649,193,601,58],19,paper);
  write(s,'남동석 화학식','Cu₃(CO₃)₂(OH)₂',[640,247,615,113],48,paper);
  write(s,'초록 안료','공작석',[649,415,601,58],19,paper);
  write(s,'공작석 화학식','Cu₂CO₃(OH)₂',[640,469,615,113],48,paper);
  }
  notes(s,[
    '[1:30~2:05] [구리 기호를 소리 내어 읽습니다.]',
    '“구리입니다. 구리를 나타내는 기호는 시 유예요. 두 줄의 맨 앞에서 찾아보실래요?”',
    '[4초 기다린 뒤, 두 화학식의 시작을 차례로 짚습니다.]',
    '“두 광물의 성분은 서로 다르죠. 그래도 둘 다 구리를 품고 있어요.”',
    ...(selected?['“왼쪽에 비교 표본이 보이죠. 조금 전의 파랑과 초록이 한 돌에서 만납니다.”']:[]),
  ],both?[study,blue,green,mineral]:[study,blue,green]);
}
bookend(true);
await save(6);
