// Decision rules specific to the fictional brief. Only the three completion counts vary.
import assert from 'node:assert/strict';

const plaza='느티광장', market='달빛시장', park='솔밭공원';
const briefRows=[[plaza,216,179],[market,154,130],[park,108,75]];
export const pct = d => (100*d.rate).toFixed(2)+'%';

export function evaluate(figures) {
  assert.deepEqual(figures.map(d=>[d.place,d.requests,d.received]),briefRows,
    '이 재집계는 원래 장소와 신청·접수 건수를 유지합니다.');
  const cases=figures.map(d=>{
    assert(Number.isSafeInteger(d.done) && d.done>=0 && d.done<=d.received, '당일 완료 건수를 확인하세요.');
    const minimum=Math.ceil(9*d.received/10);
    return {...d, minimum, gap:minimum-d.done, rate:d.done/d.received,
      qualifies:d.done>=minimum, pending:d.place===market};
  });
  const ranked=cases.filter(d=>d.qualifies).sort((a,b)=>b.done-a.done);
  // The three attainable qualifying intervals are disjoint for these fixed denominators.
  assert.equal(new Set(ranked.map(d=>d.done)).size,ranked.length);
  const [first,second]=ranked;
  const indoor=ranked.filter(d=>!d.pending);
  const rejected=cases.filter(d=>!d.qualifies).sort((a,b)=>a.gap-b.gap||b.done-a.done);
  const featured=[...ranked,...rejected].slice(0,2);
  const labels=ranked.map(d=>d.place);
  const comparison=['세 곳 모두 90% 기준에 못 미칩니다',
    labels[0]+'만 90% 기준을 충족합니다',
    labels[1]+'과 '+labels[0]+'이 90% 기준을 충족합니다',
    '세 곳 모두 90% 기준을 충족합니다'][ranked.length];
  const title=first ? '5월 방문지로 '+first.place+'을 제안합니다':'5월 방문지 결정을 보류합니다';
  const lead=second ? '4월 현장 완료율이 90% 이상인 곳 중에서 당일 수선을 가장 많이 마친 곳을 골랐습니다'
    : first ? '4월 현장 완료율이 90% 이상인 곳은 한 곳뿐입니다. 다른 두 곳은 대안으로 삼을 수 없습니다'
    : '4월 현장 완료율이 90% 이상인 곳이 없습니다. 기준까지 남은 건수가 가장 적은 두 곳입니다';
  const delta=second && first.done-second.done;
  const columns=featured.map(d=>{
    const gap=d.gap===1?'한 건':String(d.gap)+'건';
    if(!d.qualifies) return {d, detail:'현장 완료율이 '+pct(d)+'입니다',
      condition:'기준에 '+gap+'이 모자라\n5월 후보에서 제외합니다'};
    if(d===first) return {d, detail:second?second.place+'보다 '+delta+'건 더 마쳤습니다':'유일하게 기준을 충족했습니다',
      condition:d.pending ? '운영팀이 4월 25일까지 실내 사용 승인을\n받으면 시장에서 네 번 엽니다'
        : '실내 공간을 확보했습니다.\n이곳에서 5월에 네 번 엽니다'};
    return {d, detail:d.pending?'실내 사용 승인이 필요합니다':'이미 실내 공간을 확보했습니다',
      condition:d.pending ? '광장을 쓸 수 없다면 운영팀이 4월 25일까지\n시장 실내 사용 승인을 받아야 합니다'
        : first.pending?'기한까지 시장 승인을 받지 못하면\n공원에서 네 번 엽니다'
        : '광장을 쓸 수 없으면\n공원에서 네 번 엽니다'};
  });
  let action='세 곳 모두 기준에 못 미쳐 현재 규칙으로는 5월 방문지를 정할 수 없습니다.';
  if(first?.pending)
    action=second ? '4월 25일까지 달빛시장 승인이 나지 않으면 실내 공간을 확보한 솔밭공원으로 정합니다.'
      : '4월 25일까지 달빛시장 실내 사용 승인을 받지 못하면 가능한 방문지가 없습니다.';
  else if(first && !second)
    action=first.place+'을 쓸 수 없으면 현재 기준을 충족하는 다른 방문지가 없습니다.';
  else if(second?.pending)
    action='광장을 못 쓰고 4월 25일까지 시장 승인도 없으면 '+(indoor.length===2?
      '실내 공간을 확보한 솔밭공원에서 엽니다.':'남은 후보가 없습니다.');
  else if(second)
    action='느티광장을 쓸 수 없으면 실내 공간을 확보한 솔밭공원에서 5월에 네 번 엽니다.';
  return {cases,ranked,first,second,indoor,comparison,title,lead,columns,delta,action};
}

export function boundary(d) {
  const gap=d.gap===1?'한 건':d.gap+'건';
  const minimum=9*d.received/10;
  const title=d.place+'은 '+(d.qualifies?'90% 기준을 채웠습니다':gap+'이 모자랐습니다');
  const subtitle=d.qualifies ? '접수한 물건 중 당일 수선을 마친 비율을 반올림하기 전 값으로 판단합니다'
    : d.pending?'실내 사용 승인을 받더라도 당일 완료율이 90%에 못 미치면 5월 후보에서 빠집니다'
    : '실내 공간을 확보했어도 당일 완료율이 90%에 못 미치면 5월 후보에서 빠집니다';
  const heading=!d.qualifies && Math.round(100*d.rate)===90 ? '정수로 반올림하면 90%입니다'
    : '최소 '+d.minimum+'건을 마쳐야 합니다';
  const detail='접수 '+d.received+'건의 90%는 '+minimum+'건입니다.\n'+
    (d.qualifies ? '당일에 '+d.done+'건을 마쳐\n5월 후보에 올랐습니다.'
      : '최소 '+d.minimum+'건을 마쳐야 하지만\n실제로는 '+d.done+'건을 마쳤습니다.');
  return {title,subtitle,heading,detail};
}
