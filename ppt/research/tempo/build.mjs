import {photographicDeck,box} from '../../examples/photographs.mjs';
const [dest,styleName]=process.argv.slice(2);
if(!['two','end','shout','same'].includes(styleName)) throw Error('Choose two, end, shout or same');
const D=await photographicDeck('Black Han Sans',dest);
const {style,text,layout,notes}=D;
const slide=layout('낭독',{})('#041541',{});
const indexes={two:[54,288,736,970],end:[54,288,522,970],shout:[54,288,522,851],same:[100,378,656,934]};
for (let i=0;i<4;i++) {
  const big=i===3&&styleName==='shout';
  const size=big?279:174;
  text(slide,'낱말 '+(i+1),'톡',box(indexes[styleName][i],big?115:233,big?385:249,big?410:256),
    style(size, big?'#F28C61':'#87DFFA',{verticalAlignment:'middle',alignment:'center',wrap:'none'}));
}
notes(slide,[],['같은 네 글자.']);
await D.save(1,{coverRole:'none'});
