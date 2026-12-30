(() => {
  const byId = id => document.getElementById(id)
  const {panels,palette} = pattern
  const {initial,update,valid,paint,original} = recipe(pattern)
  const frame = document.querySelector('main .mount')
  const display=room.mount(frame)
  const detailed=room.mount(byId('large').querySelector('.mount'))
  const paints = document.querySelector('.paints')
  const roomName = ['window','bench']
  const number = i => String(i+1).padStart(2,'0')
  const svgPart = (root,path) => {
    const piece = document.createElementNS('http://www.w3.org/2000/svg','path')
    piece.setAttribute('d',path)
    root.append(piece)
    return piece
  }
  function text(tag,content) {
    const el = document.createElement(tag)
    el.textContent = content
    return el
  }
  function choose(parent,i) {
    const el = document.createElement('button')
    el.append(text('small',number(i)), text('strong',panels[i].name), text('span',''))
    el.addEventListener('click',() => {
      act('choose',i)
      if (parent === 'names') byId('list').close()
    })
    byId(parent).append(el)
    return el
  }
  const parts = panels.map(({path,x,y},i) => {
    const hit = svgPart(byId('pieces'),path)
    const map = svgPart(byId('small'),path)
    const dot = text('span',i+1)
    dot.className = 'dot'
    dot.setAttribute('aria-hidden','true')
    dot.style.left=x/4 + '%'
    dot.style.top=y/4.6 + '%'
    frame.append(dot)
    for (const target of [dot,hit]) target.addEventListener('click',()=>act('choose',i))
    return {map,dot,buttons:['all','names'].map(id=>choose(id,i))}
  })
  const radios = palette.map(([dye],i) => {
    const el = document.createElement('label')
    const radio = document.createElement('input')
    Object.assign(radio,{type:'radio', name:'paint', value:i, autocomplete:'off'})
    el.title=dye
    const label = text('span',dye)
    const sample = glass.sample(i)
    sample.setAttribute('aria-hidden','true')
    el.append(radio, sample, label)
    radio.addEventListener('change',()=>act('apply',i))
    paints.append(el)
    return radio
  })

  let state
  const describe = (colors,i) => `${i+1}번 ${panels[i].name} · ${palette[colors[i]][0]}`
  function render(previous) {
    const {part,bench,steps,at} = state
    const colors=paint(state), current=colors[part]
    document.body.classList.toggle('desk',bench)
    roomName.forEach((id,i) => byId(id).setAttribute('aria-pressed',i === Number(bench)))
    byId('all').hidden=!bench
    if (!previous || previous.bench !== bench || paint(previous) !== colors) {
      display(colors,bench)
      byId('summary').textContent=panels.map((_,i)=>describe(colors,i)).join(', ')
    }
    parts.forEach(({map,dot,buttons},i)=>{
      const [dye,hex] = palette[colors[i]]
      const active = i === part
      dot.classList.toggle('selected',active)
      map.setAttribute('fill',active ? hex : '#f8f4e9')
      map.classList.toggle('selected',active)
      for (const btn of buttons) {
        btn.setAttribute('aria-pressed',active)
        btn.lastChild.textContent=dye
        btn.lastChild.style.setProperty('--ink',hex)
      }
    })
    byId('number').textContent=number(part) + ' / 12'
    byId('part').textContent=panels[part].name
    byId('color').textContent=describe(colors,part)
    radios[current].checked=true
    byId('undo').setAttribute('aria-disabled',at===0)
    byId('redo').setAttribute('aria-disabled',at===steps.length-1)
    byId('reset').setAttribute('aria-disabled',colors.every((c,i)=>c===original[i]))
  }
  function act(action,value) {
    const previous = state
    state=update(state,action,value)
    if (previous===state) return
    render(previous)
    visit.write(state)
    const prefix={undo:'실행 취소',redo:'다시 실행',reset:'처음 색으로 복원'}[action]
    byId('news').textContent=(prefix?prefix+'. ':'')+describe(paint(state),state.part)
  }
  for (const id of ['prev','next','undo','redo','reset'])
    byId(id).addEventListener('click',()=>act(id))
  roomName.forEach((id,i) => byId(id).addEventListener('click',()=>act('bench',!!i)))
  function dialog(source,id) {
    // Include touch and engines where tapping a button doesn't focus it.
    const button=byId(source), modal=byId(id)
    button.focus({preventScroll:true})
    modal.showModal()
    modal.scrollTop=0
  }
  byId('help').addEventListener('click',()=>dialog('help','notes'))
  byId('pick').addEventListener('click',()=>dialog('pick','list'))
  byId('zoom').addEventListener('click',()=>{
    const wall=byId('large').querySelector('.pan')
    wall.setAttribute('aria-description',byId('summary').textContent)
    dialog('zoom','large')
    detailed(paint(state))
    wall.scrollLeft=(wall.scrollWidth-wall.clientWidth)/2
    wall.scrollTop=0
  })
  function asText(active) {
    byId('record').hidden=!active
    byId('picture').hidden=active
    byId('words').textContent=active?'그림 보기':'목록 보기'
    byId('paper').scrollTop=0
  }
  byId('words').addEventListener('click',()=>asText(byId('record').hidden))
  byId('view').addEventListener('click',()=>{
    const png = makeSheet(paint(state))
    byId('picture').src=png
    byId('picture').alt='노을 진 바다, 가로 20 세로 23 cm. '+byId('summary').textContent
    byId('save').href=png
    byId('dyes').replaceChildren(...paint(state).map((dye,i)=>{
      const row=document.createElement('li')
      row.append(text('small',number(i)),text('strong',panels[i].name),text('span',palette[dye][0]))
      return row
    }))
    asText(false)
    dialog('view','proof')
  })

  const note = byId('retention')
  const visit = visitColors(valid, failed => {
    if (Boolean(note.textContent) === failed) return
    byId('view').classList.toggle('warning', failed)
    note.textContent = failed ? '이 페이지를 떠나면 색을 잃을 수 있어요. 지금 조합표에서 PNG로 저장하세요.' : ''
  })
  function restore() {
    const previous=state
    const stored=visit.read()
    state=valid(stored) ? stored : initial(location.hash==='#desk')
    render(previous)
  }
  document.body.style.setProperty('--grain','url('+room.paper()+')')
  restore()
  addEventListener('popstate',restore)
  addEventListener('pageshow',()=>{
    // A browser can restore native controls after the script has set checked.
    setTimeout(()=>{radios[paint(state)[state.part]].checked=true},0)
  })
})()
