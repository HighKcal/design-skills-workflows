// The Earth interrupts the title. Two lunar horizons meet at the seam on slide 4.
import { box, exhibition } from './frames.mjs';
const { layout, style, photo, save, photos, cue, study } = await exhibition('Noto Serif CJK KR');
const white = '#FFFDF9', blue = '#A4D5FF', night = '#000000';
const lettering = (size, alignment = 'left', bold = false, color = white) =>
  style(size, color, { verticalAlignment:'middle', alignment, bold });
const shoot = (slide, index, name, alt, region, position = box(0,0,1280,720)) =>
  photo(slide, photos[index], name, alt, position, region);

{
 const s=layout('달 위의 제목', {
  Title:[box(35,120,427,173),lettering(92,'right')],
  Right:[box(808,120,443,173),lettering(92),'body'],
  Subtitle:[box(120,337,1040,47),lettering(16.5,'center',false,blue)],
 })(night,{Title:'지구가',Right:'뜨는 쪽',Subtitle:'아폴로 8호      1968년 12월 24일'});
 shoot(s,2,'지구돋이','파란 지구가 제목 가운데, 회갈색 달의 지평선 위에 떠 있다.',[300,905,2100]);
 cue(s,[
   '0~12초. 불을 낮추고 관객이 제목 한가운데의 지구를 찾을 때까지 잠시 기다린다.',
   '“오늘은 달에서 지구가 뜨는 쪽을 함께 바라보겠습니다.”',
 ],2);
}
{
 const s=layout('첫 노출', {
  Title:[box(76,118,511,250),lettering(64)],
  Subtitle:[box(78,67,480,44),lettering(15,'left',false,'#D9D9D9')],
 })(night,{Title:'첫 장은\n흑백이었다',Subtitle:'AS08-13-2329'});
 shoot(s,0,'달에 걸린 지구','회색 달의 능선 너머로 구름에 뒤덮인 지구가 일부만 보인다.',[756,868,1060]);
 cue(s,[
   '12~30초. “천구백육십팔 년 크리스마스이브, 아폴로 팔 호가 달을 돌고 있었습니다. 윌리엄 앤더스가 창밖을 보고 얼른 한 장을 찍었어요.”',
   '“지구 아랫부분은 아직 달에 가려져 있죠.” 여기서 잠깐 멈춘다.',
 ],0);
}
{
 const s=layout('옆으로 눕힌 지평선', {
  Title:[box(76,223,485,236),lettering(53)],
  Subtitle:[box(78,67,480,44),lettering(15,'left',false,'#CCEAEC')],
 })(night,{Title:'어느 쪽이\n위일까?',Subtitle:study ? 'AS08-14-2383' : 'AS08-14-2383       첫 컬러 사진'});
 shoot(s,1,'첫 컬러 사진','푸른 지구에서 오른쪽을 보면 달이 세로로 뻗어 있다.',[73,910,3992]);
 cue(s,[
   '30~50초. “일 분쯤 뒤, 이번에는 컬러 필름에 담았습니다. 저 오른쪽, 벽처럼 선 게 달입니다.”',
   '“고개를 어느 쪽으로 기울이면 달이 발밑으로 올까요?” 반응을 3초 기다린다.',
   '“지구 왼쪽 아래, 돌돌 말린 구름을 기억해 두세요.”',
 ],1);
}
{
 const s=layout('사진 번호', {
  Left:[box(78,67,472,44),lettering(15,'left',false,'#CCEAEC'),'body'],
  Right:[box(718,67,480,44),lettering(15,'left',false,blue),'body'],
  Title:[box(675,434,570,104),lettering(30,'center')],
 })(night,{Left:'AS08-14-2383',Right:'AS08-14-2383',Title:'셔터를 누른 건 한 번'});
 shoot(s,1,'오른쪽에 달','지구의 오른쪽 가장자리에 그림자가 있다.',[1327,1096,2180],box(0,0,640,720));
 shoot(s,2,'아래에 달','지구 아래 가장자리에 그림자가 있다.',[805,774,1110],box(640,0,640,720));
 cue(s,[
   '50~73초. “오른쪽 사진에서 그 구름은 어디에 있나요?” 찾을 때까지 3초 멈춘다.',
   '“왼쪽 아래에 있던 구름이 왼쪽 위로 갔어요. 사진을 시계 방향으로 구십 도 돌리면 달도 아래로 옵니다.”',
   '“색은 다르지만 사진 번호가 같죠. 이 두 모습은 한 번 누른 셔터에서 나왔습니다.”',
 ],1,2);
}
{
 const s=layout('다시 본 집', {
  Title:[box(105,349,1070,110),lettering(34,'center')],
  ...(!study ? {Subtitle:[box(78,67,480,44),lettering(15,'left',false,blue)]} : {}),
 })(night,{Title:study ? '저 안에 우리 집이 있다' : '30초쯤 뒤, 한 번 더',
    Subtitle:study ? undefined : 'AS08-14-2384'});
 shoot(s,3,'지구와 달 사이','지구와 달 사이로 검은 하늘이 넓게 보인다.',[150,918,2307]);
 cue(s,[
   '73~90초. “삼십 초쯤 지나 한 번 더 찍었습니다. 지구와 달 사이에 하늘이 더 넓어졌네요.”',
   '관객의 시선을 기다렸다가 낮은 목소리로 마무리한다. “오늘 밤 우리가 돌아갈 집도 저 안에 있습니다.”',
   '마지막 5초는 아무 말 없이 보여 준다.',
 ],3);
}

await save(5);
