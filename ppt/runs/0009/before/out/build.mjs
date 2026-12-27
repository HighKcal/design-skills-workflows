import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const { box, createDeck, finish } = await import(path.resolve('tools/engine.mjs'));
const [, , destination, input] = process.argv;
const { join } = path;
const font = 'Noto Serif CJK KR';
const deck = createDeck(font);
const { presentation, layout, style, text, notes } = deck;
const scarlet = '#BD2C0A', red = '#A4240D', ink = '#251B13', paper = '#FFF9EF';
const W = 1280, H = 720;
const fmt = (pt, color, bold = false, alignment = 'left', extra = {}) =>
    style(pt, color, { bold, alignment, wrap:'none', ...extra });
const title = (...args) => [box(...args.slice(0,4)), fmt(...args.slice(4)), 'title'];
const set = (slide, name, words, x,y,w,h, ...args) =>
    text(slide, name, words, box(x,y,w,h), fmt(...args));
const sizes = { base:[2850,2207], truss:[2850,2207], march:[2850,2207],
    may:[2850,2207], august:[2671,3450], sand:[3250,2496], jack:[2850,2177] };
const figures = {};
const names = {may:'첫 층 위로 솟은 기둥',base:'보가 놓이기 전의 기둥',march:'첫 층 가로보와 목재 받침대',
    truss:'첫 층에서 내려다본 골조',sand:'모래통 단면',jack:'유압 잭 단면',august:'아치 너머로 보이는 건물'};
async function plate(slide, stem, alt, bounds, x, y, width) {
    const [sw,sh]=sizes[stem], [left,top,w,h]=bounds;
    const crop={ left:x/sw, top:y/sh, right:1-(x+width)/sw, bottom:1-(y+width*h/w)/sh };
    if (Math.min(...Object.values(crop))<0) throw Error('Crop exceeds the original plate');
    const image=slide.images.add({ blob:await fs.readFile(join(input, stem+'.jpg')),
      contentType:'image/jpeg', alt, position:box(left,top,w,h), crop, fit:'cover' });
    const number=presentation.slides.items.indexOf(slide)+1;
    (figures[number]??=[]).push({left, alt, name:names[stem]});
    image.sendToBack();
    return image;
}
const book = 'Gustave Eiffel, La tour de trois cents mètres, Planches, Paris, 1900. ETH-Bibliothek Zürich, Rar 9704. https://doi.org/10.3931/e-rara-28271';
const ref = (caption, sourceId) => caption + '  https://www.e-rara.ch/i3f/v20/'+sourceId+'/full/'+
    (sourceId===8976429?'3450,/270':sourceId===8976394?'3250,/0':'2850,/0')+'/default.jpg';
const essay='에펠탑 운영처, Bertrand Lemoine의 해설. https://www.toureiffel.paris/en/news/130-years/eiffel-tower-mounted-cylinders';
const assembly='에펠탑 운영처, 공사 기록 중 모래통과 유압 잭. https://www.toureiffel.paris/fr/actualites/130-ans/la-construction-de-la-tour-eiffel-un-chantier-exemplaire';
const history='에펠탑 운영처, 공식 연혁과 조립 과정. https://www.toureiffel.paris/en/the-monument/history';
const noteSources = (slide,...items) => notes(slide, [], [book,...items]);
const readerQuestion = '에펠탑은 지금도 유압 잭 위에 서 있을까?';

{
  const cover = layout('창간호', {
    Title: title(231,12,818,169,111,scarlet,true,'center')
  });
  const s=cover(paper,{Title:'도시의 속'});
  await plate(s,'may','1888년 5월 15일. 첫 층을 넘어선 에펠탑의 골조와 가운데 가로보 위에 선 사람.',[0,0,W,H],569,183,1672);
  set(s,'발행호','건축 잡지 창간 특집',50,87,232,38,15,ink,true);
  set(s,'사진 날짜','1888년 5월 15일 촬영',966,87,264,38,15,ink,true,'right');
  const [left, right] = readerQuestion.split(' 유압 ');
  set(s,'독자 편지 앞부분',left.replace(' ', '\n'),22,228,323,156,41,ink,true,'right');
  set(s,'독자 편지 뒷부분','유압 '+right.replace(' 서 ', '\n서 '),927,228,340,156,41,ink,true);
  noteSources(s,ref('사진 7. 1888년 5월 15일, 첫 층 위로 기둥을 올리는 모습. 상부 확대.',8976428),
    '《도시의 속》 창간호에 온 독자 편지. 잡지와 편지는 가상이다.');
}

{
  const diptych=layout('두 시점', {
    Title:title(36,505,1208,75,37,paper,true,'center')
  });
  const s=diptych('#2A211C',{Title:'기둥 사이에 무엇이 생겼을까?'});
  await plate(s,'base','1887년 12월 7일. 비스듬한 기둥 사이로 하늘이 보인다.',[0,0,637,467],616,365,1642);
  await plate(s,'march','1888년 3월 26일. 기둥 사이에 큰 보가 놓이고 한가운데에 목재 받침대가 서 있다.',[643,0,637,467],610,433,1642);
  set(s,'왼쪽 사진 날짜','1887. 12. 7',40,15,557,68,33,red,true,'center');
  set(s,'오른쪽 사진 날짜','1888. 3. 26',683,15,557,68,33,red,true,'center');
  set(s,'두 사진의 중앙','12월엔 기둥 사이로 하늘이 보인다. 3월엔 그 틈을 첫 층의 커다란 보가 가로지른다.\n보 한가운데를 떠받친 나무 탑은 조립하는 동안에만 쓰는 임시 받침대다.',28,585,1224,112,19,paper,false,'center',{lineSpacing:1.2});
  noteSources(s,ref('사진 4. 1887년 12월 7일, 하부 조립.',8976425),
    ref('사진 6. 1888년 3월 26일, 수평보 조립.',8976427),
    '날짜는 촬영일이다. 두 사진은 촬영 위치와 배율이 달라 중앙부의 구조만 비교했다.',essay);
}

{
  const focus=layout('철골 안쪽', {
    Title:title(752,34,492,206,125,scarlet,true),
    Subtitle:[box(762,230,470,64),fmt(22.5,ink,true),'subtitle']
  });
  const s=focus(paper,{Title:'1mm',Subtitle:'첫 층의 큰 보를 맞출 수 있던 정밀도'});
  await plate(s,'truss','1888년 1월 14일. 첫 층에서 에펠탑 안쪽을 내려다본 모습.',[0,0,713,720],867,347,1280);
  set(s,'기둥과 보','에펠탑의 네 기둥은 서로 떨어진 곳에서\n안쪽으로 비스듬히 올라왔다. 첫 층에서\n이 기둥들을 큰 보로 이어야 했다.',763,319,498,132,18.5,ink,false,'left',{lineSpacing:1.15});
  set(s,'리벳 구멍','기둥과 보에는 미리 구멍을 뚫어 두었다.\n그 구멍들이 정확히 겹쳐야 철재를 묶는\n금속 고정구인 리벳을 끼울 수 있었다.',763,464,497,131,18.5,ink,false,'left',{lineSpacing:1.15});
  set(s,'사진 날짜','1888년 1월 14일, 첫 층에서 내려다본 골조',763,644,497,52,14,red,true);
  noteSources(s, ref('사진 5. 1888년 1월 14일, 첫 층에서 내려다본 골조.',8976426), essay,history,
    '공식 연혁이 밝힌 1mm는 보를 정렬할 수 있었던 정밀도다. 잭의 조절 범위는 몇 cm였다.');
}

{
  const machinery = layout('장치의 단면', {
    Title: title(56,35,1168,88,37,ink,true,'center')
  });
  const s=machinery('#EFDCC4',{Title:'철골을 내린 모래통, 기둥을 움직인 유압 잭'});
  await plate(s,'sand','모래통의 단면. 안쪽 윗부분은 나무, 그 아래 얇은 점무늬 층은 모래다.',[136,139,376,296],2765,1706,246);
  await plate(s,'jack','유압 잭의 단면. 도판 VI의 그림 17.',[690,139,558,296],1225,977,705);
  set(s,'모래통 단면','도판 XXV, 그림 11',36,464,576,58,22,red,true,'center');
  set(s,'유압 잭 단면','도판 VI, 그림 17',668,464,576,58,22,red,true,'center');
  set(s,'모래통의 쓰임','나무 받침과 철골 사이에 모래통을 끼웠다.\n단면에서 나무 아래의 얇은 점무늬가 모래다.\n모래를 조금씩 빼면 철골이 천천히 내려왔다.',36,539,576,145,18,ink,false,'center',{lineSpacing:1.2});
  set(s,'유압 잭의 쓰임','기둥 밑에 유압 잭을 댔다. 손으로 펌프를\n움직이면 기둥의 위치를 몇 cm 범위에서\n조절해 리벳 구멍을 맞출 수 있었다.',668,539,576,145,18,ink,false,'center',{lineSpacing:1.2});
  noteSources(s,ref('왼쪽은 설계 도판 XXV, 그림 11의 모래통 단면.',8976394),
    ref('오른쪽은 설계 도판 VI, 그림 17의 유압 잭 단면. 펌프는 원도에 별도로 그려져 있다.',8976367), essay,assembly);
}

{
  const letter=layout('독자에게', {
    Title:title(47,119,542,169,97,paper,true)
  });
  const s=letter('#AB280F',{Title:'아니요'});
  await plate(s,'august','1888년 8월 21일. 공사 중인 에펠탑의 첫 층 아래로 아치와 그 너머 건물이 보인다.',[624,0,656,H],547,928,1598);
  set(s,'독자 편지',readerQuestion,56,59,544,48,18.5,paper,true);
  set(s,'독자에게 보낸 답장','공사 기록에 따르면 첫 층을 조립한 뒤\n기술자들은 기둥 밑의 유압 잭을 빼고\n그 자리에 고정 쐐기를 끼웠습니다.',56,312,561,144,19.5,paper,false,'left',{lineSpacing:1.23});
  set(s,'사진 날짜','1888년 8월 21일',56,509,513,58,23,paper,true);
  set(s,'하부에 생긴 변화','3월에 보를 받치던 나무 탑도 사라졌습니다.\n아치 너머로 건물 한 채가 모습을 드러냅니다.',56,569,562,122,18,paper,false,'left',{lineSpacing:1.23});
  noteSources(s,ref('사진 8. 1888년 8월 21일, 두 번째 층 조립.',8976429),ref('비교한 사진 6. 1888년 3월 26일, 수평보 조립.',8976427),
    essay,assembly,'공사 때 썼던 잭을 고정 쐐기로 교체한 사실은 공사 해설이 전한다. 사진에서는 가설대가 보이는지 확인할 수 있다.');
}

// Preserve each photograph's crop and original bytes. Give the selection pane
// the same subject labels as the descriptions read by assistive technology.
await fs.mkdir(destination);
const authored = join(destination,'author');
await finish(deck,authored,{explicitTotalSlideCount:5,layoutArgs:['--cover-role','cover']});
const first=join(authored,'out','deck.pptx');
execFileSync('python3',['-c',String.raw`
import json,re,sys
from zipfile import ZipFile
from xml.sax.saxutils import quoteattr
from xml.etree import ElementTree as ET
metadata=json.load(sys.stdin)
with ZipFile(sys.argv[1]) as src, ZipFile(sys.argv[2],'x') as out:
    for entry in src.infolist():
        buf=src.read(entry)
        match=re.fullmatch(r'ppt/slides/slide(\d+)\.xml',entry.filename)
        if match:
            labels=metadata[match[1]]
            tree=ET.fromstring(buf)
            pictures=tree.findall('.//{*}pic')
            assert len(labels)==len(pictures)
            for pic in pictures:
                index=pic.find('{*}nvPicPr/{*}cNvPr').get('id')
                x=round(int(pic.find('{*}spPr/{*}xfrm/{*}off').get('x'))/9525)
                item,=[v for v in labels if v['left']==x]
                old=('<p:cNvPr id="'+index+'" name=""').encode()
                new=('<p:cNvPr id="'+index+'" name='+quoteattr(item['name'])+' descr='+quoteattr(item['alt'])).encode()
                assert buf.count(old)==1
                buf=buf.replace(old,new,1)
        out.writestr(entry,buf)
`,first,join(destination,'candidate.pptx')],{input:JSON.stringify(figures)});
execFileSync(process.execPath,['tools/refinalize.mjs',destination,first,font,'12192000,6858000','5','','','--review'],{stdio:'inherit'});
execFileSync('python3',['tools/render.py',join(destination,'out','deck.pptx'),join(destination,'actual')],{stdio:'inherit'});
