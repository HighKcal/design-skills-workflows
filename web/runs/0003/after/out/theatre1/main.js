(() => {
  'use strict'
  const article = window.ARTICLE_DATA
  const { rehearsal, puppets, openingDistanceCm } = article
  const first = rehearsal.find(row => row.lampToScreenCm === openingDistanceCm)
  const max = Math.max(...rehearsal.flatMap(row => Object.values(row.shadowHeightCm)))
  const scale = value => (value / max * 100) + '%'
  const byId = id => document.getElementById(id)

  for (const key of ['intro', 'closing', 'byline', 'note']) byId(key).textContent = article[key]
  byId('rule').textContent = article.castingRule

  byId('choices').innerHTML = rehearsal.map(({lampToScreenCm: distance}) => `
    <label class="ticket">
      <input type="radio" name="distance" value="${distance}"
        aria-label="${distance}cm" ${distance === openingDistanceCm ? 'checked' : ''}>
      <span class="paper"><b>${distance}</b><small>cm</small></span>
    </label>`).join('')

  const silhouette = (id, name) => `
    <div class="lane">
      <div class="projection">
        <svg class="animal" aria-hidden="true"><use href="#${id}"/></svg>
        <div class="meter" aria-hidden="true">
          <div class="extra"></div>
          <div class="first"></div>
        </div>
        <div class="height">
          <span class="sr">${name} 그림자 키 </span><b></b><span>cm</span>
        </div>
      </div>
    </div>`
  byId('shadows').innerHTML = puppets.map(p => silhouette(p.id, p.name)).join('')
  byId('details').innerHTML = puppets.map(({id,name}) => `
    <div class="record">
      <strong class="name">
        <svg aria-hidden="true"><use href="#crown"/></svg>${name}
      </strong>
      <div class="facts">
        <span><i class="first"></i><span class="sr">처음 </span><b class="opening">${first.shadowHeightCm[id]}cm</b></span>
        <span><i class="extra"></i><span class="sr">자란 길이 </span><b class="diff"></b></span>
      </div>
    </div>`).join('')

  function show(distance) {
    const row = rehearsal.find(item => item.lampToScreenCm === distance)
    const heights = row.shadowHeightCm
    const tallest = Math.max(...Object.values(heights))
    const measurements = []
    const cast = []
    puppets.forEach(({id,name}, index) => {
      const height = heights[id]
      const opening = first.shadowHeightCm[id]
      const growth = height - opening
      const wins = height === tallest
      const lane = byId('shadows').children[index]
      const record = byId('details').children[index]
      lane.querySelector('.projection').style.height = scale(height)
      lane.querySelector('.height b').textContent = height
      lane.querySelector('.first').style.height = (opening / height * 100) + '%'
      record.querySelector('.diff').textContent = '+' + growth + 'cm'
      record.classList.toggle('winner', wins)
      if (wins) cast.push(name)
      measurements.push(`${name} ${height}cm, ${growth ? "처음보다 " + growth + "cm 자랐어요" : "처음과 같아요"}.`)
    })
    const line = cast.length === 1
      ? `${cast[0]}가 오늘 밤 거인이에요!`
      : `${cast.join('와 ')}가 함께 거인이에요!`
    byId('verdict').textContent = line
    byId('summary').textContent = `조명 거리 ${distance}cm. ${line} ${measurements.join(' ')}`
  }

  const selected = () => Number(byId('choices').querySelector('input:checked').value)
  byId('choices').addEventListener('change', () => show(selected()))
  window.addEventListener('pageshow', () => show(selected()))
  show(selected())

  const chick = puppets.find(p => p.id === 'chick')
  function sideView({lampToScreenCm, shadowHeightCm}) {
    const lamp = lampToScreenCm
    const screen = shadowHeightCm.chick
    const x = chick.distanceFromScreenCm
    const h = chick.heightCm
    return `<figure class="diagram">
      <figcaption>조명 <b>${lamp}cm</b> · 그림자 <b>${screen}cm</b></figcaption>
      <svg aria-hidden="true" viewBox="-5 -35 120 43">
        <path d="M0 -34V0H111" fill="none" stroke="#927355" stroke-width=".7"/>
        <path fill="#efbb5a" d="M${lamp} 0H0V-${screen}Z"/>
        <path stroke="#9d3926" stroke-width=".7" fill="none" d="M0 -${screen}L${lamp} 0"/>
        <path stroke="#142e37" stroke-width="2.7" d="M0 -${screen}V0"/>
        <g fill="#142e37" transform="translate(${lamp})">
          <path d="M0 -3V3L6 2H11V-2H6ZM6 3H8L9 6H5Z"/>
          <circle r="1.4" fill="#c1472c"/>
        </g>
        <use href="#chick" x="${x - .27*h}" y="-${h}" height="${h}" width="${.55*h}" color="#142e37"/>
        <path stroke="#907457" stroke-width=".5" fill="none" d="M0 2V6M${x} 2V6M0 4H${x}"/>
      </svg>
    </figure>`
  }
  byId('rays').innerHTML = [first, rehearsal[rehearsal.length - 1]].map(sideView).join('')
})()
