import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {photographicDeck,box} from '../photographs.mjs';
const [dest,mode='thread',...extra]=process.argv.slice(2);
assert(dest&&['steps','ink','thread','both'].includes(mode)&&!extra.length);
const short=['steps','ink'].includes(mode);
const D=await photographicDeck('Diphylleia',dest,{portrait:true});
const {layout,photo,text,style,notes}=D;
const dark='#060607', paper='#FFF4CE', pink='#FF7C6A';
const pen=(n,c=paper,alignment='left')=>style(n,c,{wrap:'none',verticalAlignment:'middle',alignment});
const say=(s,name,line,frame,...font)=>text(s,name,line,box(...frame),pen(...font));
const jets={w:14570,h:8452,blob:await fs.readFile(path.join(path.dirname(dest),'jets.jpg'))};
assert.equal(createHash('sha256').update(jets.blob).digest('hex'),'4fd1d8978931666dd8d2e6045a9f9b6bc3e1b5a4f5e1c47a4e2becbc9d585539');
const credit='NASA, ESA, CSA, and STScI, J. DePasquale (STScI)';
const support=[
  'Carina Nebula Jets (NIRCam Narrowband Filters). '+credit+'. https://esawebb.org/images/carinanebula3/',
  'CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ · 화면 일부를 확대하고 구간별로 다르게 잘랐다.',
  'Reiter 외 (2022), MNRAS 517, 그림 9 및 MHO 1643·1644의 개별 설명. https://doi.org/10.1093/mnras/stac2820'];
const sign=(s,sentence)=>{
  say(s,'사진 저작자',credit,[32,1226,656,43],15,paper,'center');
  notes(s,[sentence],support);
};
const match=(s,id,alt,[x,y,w,h])=>photo(s,jets,id,alt,box(x,y,w,h),
  [8635+x*.75,3768+y*.75,w*.75]);
const frame=[0,0,720,840];
const caption=layout('사진 한 장',{Title:[box(27,846,666,175),pen(88,pink,'center')],
  Subtitle:[box(28,1023,664,172),pen(26,paper,'center')]});
{
  const s=caption(dark,{Title:'한 줄 더',Subtitle:'두 활 왼쪽에 숨어 있는\n붉은 매듭 세 개를 찾아보세요'});
  match(s,'숨은 줄기','위쪽의 밝은 별 무리 아래로 오른쪽에 두 활이 휘어 있다. 왼쪽의 붉은빛에도 무늬가 보인다.',frame);
  sign(s,'혼자 읽는 자료. 제임스 웹 우주망원경이 본 우주 절벽에서 강연에 나온 곳을 확대한 사진이다. 두 활을 먼저 찾은 뒤 왼쪽으로 시선을 옮긴다.');
}
const twine=layout('매듭',{Title:[box(30,866,660,128),pen(64,pink,'center')],
  Subtitle:[box(30,1013,660,185),pen(26,paper,'center')]});
const rows=[['하나','별 무리 바로 아래의 붉은 매듭'],['둘','조금 더 왼쪽 아래 두 번째 붉은 매듭'],['셋','더 멀리 왼쪽 아래로 이어진 매듭']];
// Every cut keeps the same three source regions under the reader's fingertip.
for(const steps of (short?[mode==='steps']:[false,true])){
 const s=twine(dark,short?{Title:'세 매듭',Subtitle:'왼쪽 아래로 휘는 가스 한 줄기가\n세 곳에서 유난히 밝게 빛나요'}:
   steps?{Title:'한 줄기',Subtitle:'매듭 사이에도 빛이 이어져요\n왼쪽 아래로 휘는 가스 한 줄기예요'}:
   {Title:'세 매듭',Subtitle:'세 곳을 차례로 짚고\n같은 자리를 보면서 넘겨 보세요'});
 const width=mode==='thread'?400:720;
 const faces=steps?[[302,0,width-302,335],[251,335,width-251,84],[142,419,width-142,421]]:
   [[302,244,92,89],[251,339,99,75],[142,452,114,104]];
 faces.forEach((b,i)=>match(s,(steps?'연결 ':'점 ')+(i+1),rows[i][1],b));
 const labels=[[125,246,157,89],[105,334,126,83],[11,465,111,100]];
 labels.forEach((pos,i)=>say(s,'매듭 이름 '+(i+1),rows[i][0],pos,36,paper,'right'));
 sign(s,'세 매듭은 수소 분자가 밝게 빛나는 지점이다. 희미한 빛이 호를 그리며 이들을 잇는다.');
}
{
 const s=twine(dark,{Title:'가스 두 줄기',Subtitle:short?'왼쪽으로 세 매듭이 이어지고\n오른쪽으로는 활 두 개가 휘어요':'이 두 흐름은 한 별 무리에서 나와\n서로 다른 방향으로 뻗어요'});
 match(s,'왼쪽 세 매듭','엷게 휜 줄을 따라 세 매듭이 있다.',[0,0,402,682]);
 match(s,'오른쪽 두 활','같은 쪽으로 휘는 두 활이 보인다.',[413,0,307,765]);
 say(s,'왼쪽 이름',short?'MHO 1644':'세 매듭',[13,684,376,95],short?27:33,paper,'center');
 say(s,'오른쪽 이름',short?'MHO 1643':'두 활',[418,761,297,90],short?27:33,paper,'center');
 sign(s,'왼쪽은 MHO 1644, 오른쪽은 MHO 1643이다. 두 흐름은 별 무리 쪽에서 가까이 시작해 서로 다른 축을 따라 이어진다. 두 쪽은 본래 하나의 합성 사진에 있다.');
}
{
 const s=twine(dark,{Title:'어느 별에서?',Subtitle:'연구진은 세 매듭을 만든 별까지는\n가려내지 못했어요'});
 photo(s,jets,'별 무리와 두 갈래','우주 절벽의 밝은 별들 아래에 두 활과 세 매듭이 다시 작게 보인다.',box(0,0,720,840),[8410,3145,1210]);
 sign(s,'논문은 MHO 1643의 후보 천체를 제시하지만 MHO 1644의 구동원과 두 구동원의 거리를 확정하지 않았다.');
}
await D.save(short?4:5,{shareMedia:true});
