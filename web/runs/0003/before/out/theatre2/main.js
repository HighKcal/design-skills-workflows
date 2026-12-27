(() => {
  'use strict';

  const data = window.ARTICLE_DATA;
  const { puppets, rehearsal, openingDistanceCm } = data;
  const opening = rehearsal.find(row => row.lampToScreenCm === openingDistanceCm);
  const el = id => document.getElementById(id);
  const svg = (tag, attributes, parent) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    parent.append(node);
    return node;
  };
  const use = (id, transform, parent) => svg('use', {href: '#' + id, transform}, parent);
  const cm = number => number + 'cm';
  for (const id of ['magazine', 'series', 'byline', 'intro', 'castingRule', 'setup', 'note']) {
    el(id).textContent = data[id];
  }
  el('closing').textContent = data.closing.replace(el('closingTitle').textContent, '').trim();

  // Painted scenery stays in the same coordinate system as the stage floor.
  for (let i = 0; i < 20; i++) {
    svg('path', {
      d: 'M0 0 L-34 -308 H34Z',
      transform: 'translate(430 321) rotate(' + i * 18 + ')'
    }, el('rays'));
  }
  const sky = [
    [159,225,1], [198,168,.54], [295,194,1.06], [335,122,.55],
    [357,252,.64], [422,154,.77], [485,210,1.1], [503,123,.42],
    [555,171,.64], [576,272,.42], [620,212,.9], [675,165,.69],
    [711,242,1.25], [285,331,.44], [530,307,.66], [245,248,.38]
  ];
  sky.forEach(([x,y,size],i) => {
    const star = use('spark', 'translate(' + x + ' ' + y + ') scale(' + size + ')', el('stars'));
    star.setAttribute('fill', i % 3 === 0 ? '#fffce2' : '#e69837');
    svg('circle', {cx:x-17,cy:y+12,r:2.7,fill:'#fffced'}, el('stars'));
  });
  for (const [x,y,s] of [[31,36,.68],[102,68,.55],[182,76,.69],[254,66,.52],[327,44,.6]]) {
    use('spark', 'translate(' + x + ' ' + y + ') scale(' + s + ')', el('swagStars'));
  }
  for (const [x,h] of [[117,1.5],[158,1.1],[193,.8],[276,.61],[312,.86],[359,.5],
    [482,.6],[523,.85],[573,.7],[695,.9],[735,1.5],[773,1.23]]) {
    use('pine', 'translate(' + x + ' 455) scale(' + h + ')', el('woods'));
  }
  for (let i = 0; i < 25; i++) {
    svg('circle', {cx:22+34*i,cy:472,r:4.4}, el('footlights'));
  }

  const floor = 450; // Top edge of the 4-unit stroke centered at y = 452.
  const unitsPerCm = 9.12;
  // Height of each original path from its feet (y = 0) to the Bézier extremum.
  const artworkHeight = {rabbit:595.221714, cat:478.727273, chick:273.069767};
  const positions = [223, 430, 637];
  const mapX = distance => 48 + distance * 4.58;
  const cast = puppets.map(({id, name, distanceFromScreenCm, heightCm}, i) => {
    const first = opening.shadowHeightCm[id];
    const group = svg('g', {transform:'translate(' + positions[i] + ' ' + floor + ')'}, el('players'));
    const reference = svg('g', {transform:'translate(0 ' + (-first*unitsPerCm) + ')'}, group);
    svg('path', {d:'M-89 0H89', class:'backing'}, reference);
    svg('path', {d:'M-89 0H89', class:'marker'}, reference);
    const scaleBack = svg('path', {class:'backing'}, reference);
    const scaleRule = svg('path', {class:'bracket'}, reference);
    const silhouette = svg('use', {href:'#' + id, class:'silhouette'}, group);
    const crown = use('crown', '', group);

    const label = document.createElement('div');
    label.className = 'measurement';
    const strong = document.createElement('strong');
    const value = document.createElement('span');
    strong.append(name, ' ', value);
    const comparison = document.createElement('span');
    comparison.className = 'comparison';
    const growth = document.createElement('b');
    comparison.append('처음 ' + cm(first), ' ', growth);
    label.append(strong, comparison);
    el('measurements').append(label);

    const spot = svg('g', {
      transform:'translate(' + mapX(distanceFromScreenCm) + ' ' + (31+i*51) + ')'
    }, el('positions'));
    svg('path', {d:'M0 0H' + (48 - mapX(distanceFromScreenCm)),
      stroke:'#8b6552', 'stroke-width':2, 'stroke-dasharray':'6 4'}, spot);
    svg('circle', {cx:0,cy:0,r:6,fill:'#752633'}, spot);
    const icon = use(id, 'translate(32 20) scale(' + (43/artworkHeight[id]) + ')', spot);
    icon.setAttribute('fill', 'currentColor');
    svg('text', {x:62,y:8,'text-anchor':'start'}, spot).textContent =
      name + ' ' + cm(distanceFromScreenCm) + ' · 키 ' + cm(heightCm);

    return {id,name,first,distanceFromScreenCm,heightCm,reference,scaleBack,scaleRule,silhouette,crown,value,growth,label};
  });

  const options = rehearsal.map(row => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', cm(row.lampToScreenCm));
    const unit = document.createElement('span');
    unit.textContent = 'cm';
    button.append(String(row.lampToScreenCm), unit);
    button.addEventListener('click', () => play(row));
    el('choices').append(button);
    return {row,button};
  });

  function play(scene) {
    const distance = scene.lampToScreenCm;
    const heights = scene.shadowHeightCm;
    const tallest = Math.max(...cast.map(player => heights[player.id]));
    const winners = [];
    const details = [];
    for (const {row,button} of options) {
      button.setAttribute('aria-pressed', String(scene === row));
    }
    for (const p of cast) {
      const size = heights[p.id];
      const delta = size - p.first;
      const bracket = delta > 0 ? 'M74 0H89V' + (-delta*unitsPerCm) + 'H74' : '';
      p.scaleBack.setAttribute('d', bracket);
      p.scaleRule.setAttribute('d', bracket);
      // Bring the mark in front when the body would hide the entire starting line.
      p.crown.parentNode.insertBefore(p.reference, size > 2 * p.first ? p.crown : p.silhouette);
      const isGiant = size === tallest;
      const scale = unitsPerCm * size / artworkHeight[p.id];
      p.silhouette.setAttribute('transform', 'scale(' + scale + ')');
      p.crown.setAttribute('transform', 'translate(0 ' + (-size*unitsPerCm - 13) + ') scale(.84)');
      p.crown.setAttribute('visibility', isGiant ? 'visible' : 'hidden');
      p.label.classList.toggle('winner', isGiant);
      p.value.textContent = cm(size);
      p.growth.textContent = '+' + cm(delta);
      if (isGiant) winners.push(p.name);
      details.push(p.name + ' ' + cm(size) + ', 처음보다 ' + cm(delta) + ' 증가');
    }
    const pair = winners.length > 1;
    const names = winners.join('와 ');
    const sentence = pair ? names + '가 나란히 거인이에요!' : names + '가 오늘 밤 거인이에요!';
    el('announcement').textContent = sentence;
    el('summary').textContent = '조명 거리 ' + cm(distance) + '. ' + details.join('. ') + '.';
    el('sceneDescription').textContent = sentence + ' ' + el('summary').textContent;
    const x = mapX(distance);
    el('cone').setAttribute('d', 'M48 164L' + (x-23) + ' 177V205L48 218Z');
    el('lampMarker').setAttribute('transform', 'translate(' + x + ' 0)');
    el('distanceLabel').textContent = '조명 ' + cm(distance);
    el('mapTitle').textContent = '막에서 조명까지 ' + cm(distance) + '. ' +
      cast.map(p => p.name + '는 막에서 ' + cm(p.distanceFromScreenCm) +
        ', 실제 키 ' + cm(p.heightCm)).join('. ') + '.';
  }
  play(opening);
})();
