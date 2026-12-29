// A link identifies the shop, book, edition and destination. Only saved copies persist.
;(() => {
  'use strict'
  const shops={
    binding:{name:'여백책방',color:'#faf7ef'},
    jong:{name:'종종책방',color:'#fff4bb'},
    midnight:{name:'자정서점',color:'#101d29'}
  }
  const library={
    pool:{title:'종점의 수영장',author:'정소윤',publisher:'구월선',editions:{
      paper:['pool','248쪽',16800],ebook:['pool','EPUB',11200]}},
    leaves:{title:'밤이 된 온실',author:'한예원',publisher:'사면책방',editions:{
      paper:['leaves','304쪽',18000],ebook:['leaves','EPUB',12600]}},
    coast:{title:'해안선의 우편함',author:'도연우',publisher:'유리섬',editions:{
      paper:['coast','224쪽',18600],audio:['dusk','4시간 17분',18600]}}
  }
  const labels={paper:'종이책',ebook:'전자책',audio:'오디오북'}
  const clubs={aug:'8월 독서 모임',sep:'9월 독서 모임'}
  const pages={home:'이달의 책',all:'전체 도서',shelf:'내 서가',book:'책 소개',read:'첫 장 읽기'}
  const $=selector=>document.querySelector(selector)
  const $$=selector=>Array.from(document.querySelectorAll(selector))
  const param=(name,group,fallback)=>{
    const value=new URLSearchParams(location.search).get(name)
    return Object.hasOwn(group,value)?value:fallback
  }
  const shop=param('shop',shops,'binding')
  const brand=shops[shop].name
  const view=param('view',pages,'home')
  const key=param('book',library,null)
  const keys=Object.keys(library)
  const book=library[key]
  const price=n=>n.toLocaleString('ko-KR')+'원'
  const editionInURL=()=>param('edition',book.editions,'paper')
  const clubInURL=()=>param('club',clubs,'aug')
  let club=clubInURL()
  let edition=book && editionInURL()
  const query=(path,id,format='paper',to=club)=>{
    const params=new URLSearchParams({shop,view:path})
    if (id) {
      params.set('book',id)
      params.set('edition',format)
    }
    if (to!=='aug') params.set('club',to)
    return '?'+params.toString()
  }
  function stamp(id,format,destination) {
    return `smallshops.1.${shop}.${destination}.${id}.${format}`
  }
  // One operation modifies one entry. A second tab may be editing another copy.
  function saved(destination) {
    const result=[]
    try {
      for (const id of keys) for (const format of Object.keys(library[id].editions)) {
        if (localStorage.getItem(stamp(id,format,destination))==='1') result.push({id,format})
      }
    } catch {return null}
    return result
  }
  function write(id,format,destination,keep) {
    const name=stamp(id,format,destination)
    try {
      if (keep) localStorage.setItem(name,'1')
      else localStorage.removeItem(name)
      return localStorage.getItem(name)===(keep?'1':null)
    } catch {return false}
  }
  const warning='이 브라우저에서 서가를 열 수 없습니다. 사이트 데이터 저장 설정을 확인해 주세요.'
  const glyphs={
    shelf:'M4 4h5v16H4zM9 5h4v15H9M5 8h3m-3 9h3M14 6l4-1 3 14-4 1z',
    down:'M12 3v17M5 13l7 7 7-7',
    right:'M3 12h17m-7-7 7 7-7 7',
    left:'M21 12H4m7-7-7 7 7 7',
    returnBook:'M9 4 3 10l6 6M3 10h10a7 7 0 0 1 7 7v2',
    tick:'M4 12l5 5L20 6',
    add:'M6 3h12v18l-6-4-6 4zM9 9h6m-3-3v6',
    book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14',
    audio:'M4 14v-3a8 8 0 0 1 16 0v3M4 13h3v7H5q-2 0-2-2v-3q0-2 1-2Zm16 0h-3v7h2q2 0 2-2v-3q0-2-1-2Z'
  }
  function icon(name) {
    return `<svg aria-hidden="true" class="icon ${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="${glyphs[name]}"/></svg>`
  }
  function cover(art,alt='') {
    const square=art==='dusk'
    return `<span class="cover${square?' square':''}"><img width="${square?1200:800}" height="1200" alt="${alt}" src="art/${art}.svg"></span>`
  }
  function credits(id) {
    const b=library[id]
    return `<p class="credits"><span>${b.author} 지음</span><span>${b.publisher}</span></p>`
  }
  const active=page=>page===view?'aria-current="page"':''
  function frame() {
    document.body.className=shop+' '+view
    $('meta[name=theme-color]').content=shops[shop].color
    document.title=(book && ['book','read'].includes(view)?book.title+' · ':'')+pages[view]+' | '+brand
    $('header').innerHTML=`<div class="shell mast">
      <a href="${query('home')}" class="logo"><img src="art/${shop}.svg" alt="${brand} 홈"></a>
      <nav aria-label="서점">
        <a href="${query('home')}" ${active('home')}>이달의 책</a>
        <a href="${query('all')}" ${active('all')}>전체 도서</a>
      </nav>
      <a class="mine" href="${query('shelf')}" ${active('shelf')}>${icon('shelf')}내 서가<span class="count"></span></a>
    </div>`
    $('footer').innerHTML=`<div class="shell foot">
      <a class="wordmark" href="${query('home')}">${brand}${icon('right')}</a>
      <p>가상의 서점과 도서로 만든 독서 공간입니다.<br>서가는 이 브라우저에만 저장됩니다.</p>
    </div>`
  }
  function updateCount() {
    const collections=Object.keys(clubs).map(saved)
    $('.count').textContent=collections.includes(null)?'':collections.flat().length+'권'
  }

  function sprig() {
    if (shop==='binding') return '<i class="stitches" aria-hidden="true"></i>'
    if (shop==='jong') return `<svg class="sprig" aria-hidden="true" viewBox="0 0 70 56" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"><path d="M20 45 5 29M35 33l-7-26m21 24L61 9"/></svg>`
    return `<svg class="sprig" aria-hidden="true" viewBox="0 0 76 40" fill="currentColor"><path d="M38 1Q40 18 52 20Q40 22 38 39Q36 22 24 20Q36 18 38 1Z"/><circle cx="6" cy="20" r="2"/><circle cx="70" cy="20" r="2"/></svg>`
  }
  function tag(text) {
    return `<p class="tag">${sprig()}${text}</p>`
  }
  function hint() {
    return `<p class="local">이 브라우저에만 저장돼요.</p>`
  }
  function scene() {
    return `<div class="backdrop" aria-hidden="true"><i></i><i></i></div>`
  }
  function featured(id) {
    const b=library[id]
    return `<a class="featured ${id}" href="${query('book',id)}">
      ${cover(id,b.title+' · '+b.author+' · '+b.publisher+' 종이책')}
    </a>`
  }
  function blurb(id,n) {
    const b=library[id]
    return `<article class="blurb">
      <div class="entry">
        <span class="number" aria-hidden="true">0${n+1}</span>
        <div>
          <h3><a class="name" href="${query('book',id)}">${b.title}${icon('right')}</a></h3>
          ${credits(id)}
        </div>
      </div>
      <div class="intro"><h4>${stories[id].tagline}</h4><p>${stories[id].intro}</p>
      <a class="link" href="${query('read',id)}">${icon('book')}<span class="sr">${b.title} </span>첫 장 읽기</a></div>
    </article>`
  }
  function home() {
    return `<section class="spread" aria-labelledby="theme">
      <div class="shell feature">
        <div class="lead">
          ${tag('8월의 소설')}
          <h1 id="theme"><span>여름의 끝에서</span> <span>펼친 <em>두 권</em></span></h1>
          <p class="deck">물이 빠진 수영장과 밤에만 꽃피는 온실.<br> 여름의 마지막 빛을 따라 두 이야기를 골랐어요.</p>
          <a class="primary" href="#picks">두 권 살펴보기 ${icon('down')}</a>
        </div>
        <div class="pair">
          ${scene()}${featured('pool')}${featured('leaves')}
        </div>
      </div>
    </section>
    <section id="picks" class="shell picks" aria-labelledby="chosen">
      <div class="section-title">
        <h2 id="chosen">이달의 책</h2>
        <a class="link" href="${query('all')}">전체 도서 ${icon('right')}</a>
      </div>
      <div class="blurbs">${keys.slice(0,2).map(blurb).join('')}</div>
    </section>`
  }
  function row(id,format,shelf=false,withdrawn=false) {
    const b=library[id]
    const [art,detail,cost]=b.editions[format]
    const label=labels[format]
    const month=clubs[club].split(' ')[0]
    const remove=`${month} 모임에서 ${label} 빼기`
    const title=withdrawn?b.title:
      `<a class="name" href="${query('book',id,format)}">${b.title}<span class="sr"> ${label}</span></a>`
    const stub=`<span class="cover stub${art==='dusk'?' square':''}">
      <b>${sprig()}뺀 책</b></span>`
    const undo=`<button class="undo" type="button">${icon('returnBook')}
      <span class="sr">${clubs[club]} · ${b.title} ${label} </span>되돌리기</button>`
    const status=`<div class="remove link note"><span aria-hidden="true">${remove}</span>
      <span>${month} 모임에서 뺐습니다.</span></div>`
    const button=`<button class="remove link" type="button">
      <span class="sr">${b.title} </span><span>${remove}</span></button>`
    return `<li class="item${withdrawn?' withdrawn':''}" data-copy="${id}-${format}" data-id="${id}" data-format="${format}">
      <div class="tile">${withdrawn?stub:cover(art)}</div>
      <div class="info">
        ${withdrawn?`<div class="ticket"><span>${label}</span><p>${b.title}</p>${undo}</div>`:''}
        <div class="record"${withdrawn?' aria-hidden="true"':''}>
          <p class="spec">${label} <span>${detail}</span></p>
          <h2>${title}</h2>
          ${credits(id)}
          <p class="amount">${price(cost)}</p>
        </div>
      </div>
      ${shelf?(withdrawn?status:button):icon('right')}
    </li>`
  }
  function bookList() {
    const filter=param('type',labels,'any')
    const formats={any:'모두',...labels}
    const items=keys.flatMap(id=>Object.keys(library[id].editions)
      .filter(type=>filter==='any'||type===filter)
      .map(type=>row(id,type)))
    return `<section class="shell collection">
      ${tag('한국 소설')}
      <h1>전체 도서 <span class="total">${items.length}권</span></h1>
      <nav class="filters" aria-label="도서 형식">
        ${Object.entries(formats).map(([k,name])=>`<a ${k===filter?'aria-current="page"':''} href="${query('all')+(k==='any'?'':'&type='+k)}">${name}</a>`).join('')}
      </nav>
      <ul class="catalog">${items.join('')}</ul>
    </section>`
  }
  function details() {
    const {title,editions}=book
    return `<div class="trail"><div class="shell breadcrumb"><a class="link" href="${query('all')}">${icon('left')}전체 도서</a></div></div>
    <section class="product" aria-labelledby="title">
      <div class="shell product-inner">
        <div class="portrait">
          ${scene()}
          ${[...new Set(Object.values(editions).map(item=>item[0]))].map(art=>
            `<div class="plate" data-art="${art}" ${art===editions[edition][0]?'':'hidden'}>${cover(art)}</div>`).join('')}
        </div>
        <div class="details">
          <div class="heading">
            ${tag('한국 소설')}
            <h1 id="title">${title}</h1>
            ${credits(key)}
          </div>
          <p class="pitch">${stories[key].tagline}</p>
          <a class="sample link" href="${query('read',key,edition)}">${icon('book')}첫 장 읽기 ${icon('right')}</a>
          <fieldset>
            <legend>도서 형식</legend>
            <div class="editions">${Object.entries(editions).map(([type,[,size,cost]])=>
              `<label><input type="radio" name="edition" value="${type}" autocomplete="off" ${type===edition?'checked':''}>
                <span class="option"><strong>${labels[type]}</strong> <span>${size}</span> <b>${price(cost)}</b></span>
              </label>`).join('')}</div>
          </fieldset>
          <fieldset class="destination">
            <legend>담을 서가 <span>${brand}</span></legend>
            <div class="editions">
              ${Object.entries(clubs).map(([k,name])=>`<label>
                <input type="radio" name="club" value="${k}" autocomplete="off" ${k===club?'checked':''}>
                <span class="option">${name}</span>
              </label>`).join('')}
            </div>
          </fieldset>
          <div class="actions">
            <button type="button" class="primary" id="save" aria-describedby="title">${icon('add')}서가에 담기</button>
            <a class="visit link" href="${query('shelf')}">내 서가 보기 ${icon('right')}</a>
          </div>
          <p id="result" role="status" aria-atomic="true"></p>
          <p id="address" role="status" aria-atomic="true" hidden>
            주소에 이전 선택이 남아 있어요. <a class="link"></a>
          </p>
          ${hint()}
        </div>
      </div>
    </section>
    <section class="shell about" aria-labelledby="about-title">
      <h2 id="about-title">책 소개</h2>
      <div><p>${stories[key].intro}</p>
      <blockquote>${stories[key].pitch}<cite>서점지기의 한마디</cite></blockquote>
      <a class="sample link" href="${query('read',key,edition)}">${icon('book')}첫 장 읽기 ${icon('right')}</a></div>
    </section>`
  }

  function chapter() {
    const back=query('book',key,edition)
    const story=stories[key]
    return `<article class="shell chapter">
      <a class="link" href="${back}">${icon('left')}${book.title} · ${labels[edition]}</a>
      <div class="prose">
        ${tag('첫 장 읽기')}
        <h1>${story.chapter}</h1>
        ${credits(key)}
        <div class="type-size"><span>글자 크기</span>
          <button type="button" data-size="normal" aria-pressed="true">보통</button>
          <button type="button" data-size="large" aria-pressed="false">크게</button>
        </div>
        <div class="extract">${story.preview.map(p=>`<p>${p}</p>`).join('')}</div>
        <p class="end">첫 장 미리보기 끝</p>
        <a class="primary" href="${back}">책으로 돌아가기 ${icon('right')}</a>
      </div>
    </article>`
  }
  function shelf() {
    return `<section class="shell collection">
      ${tag(brand)}
      <h1>내 서가</h1>
      ${hint()}
      <nav class="filters" aria-label="독서 모임">
        ${Object.entries(clubs).map(([k,name])=>`<a ${k===club?'aria-current="page"':''} href="${query('shelf',null,null,k)}">${name} <span data-total="${k}"></span></a>`).join('')}
      </nav>
      <p role="status" id="result" class="sr" aria-atomic="true"></p>
      <p class="empty" hidden></p>
      <ul class="catalog" id="copies"></ul>
      <a href="${query('all')}" class="primary browse">전체 도서 보기 ${icon('right')}</a>
    </section>`
  }

  // Existing slots stay put while this visit is open. A second click in the
  // same place cannot reach another book. Undo sits above the old removal slot.
  function renderShelf(localAction='',pointer=false) {
    for (const target of $$('[data-total]')) {
      const count=saved(target.dataset.total)?.length
      target.textContent=count===undefined?'':count+'권'
    }
    const entries=saved(club)
    const list=$('#copies')
    const empty=$('.empty')
    if (!entries) {
      list.hidden=true
      empty.textContent=warning
      empty.hidden=false
      return
    }
    const active=new Set(entries.map(({id,format})=>id+'-'+format))
    for (const slot of $$('#copies .item')) {
      const {copy,id,format}=slot.dataset
      const keep=active.delete(copy)
      const wasSaved=!slot.classList.contains('withdrawn')
      if (keep===wasSaved) continue
      const focused=slot.contains(document.activeElement)
      const bounds=focused && document.activeElement.getBoundingClientRect()
      const visible=bounds && bounds.bottom>0 && bounds.top<innerHeight
      slot.outerHTML=row(id,format,true,!keep)
      const next=$(`[data-copy="${copy}"]`)
      if (localAction===copy || focused) {
        const target=next.querySelector(keep?'a':'.undo')
        const rect=target.getBoundingClientRect()
        // Revealing a distant control would move another button under the pointer.
        // Focus the stable row instead. Its first Tab stop is the replacement action.
        const first=next.querySelector(keep?'.spec':'.ticket>span').getBoundingClientRect()
        if (pointer && (first.top<0 || rect.top<0 || rect.bottom>innerHeight)) {
          next.tabIndex=-1
          next.focus({preventScroll:true})
        } else target.focus({preventScroll:pointer || (!visible && !localAction)})
      }
    }
    for (const {id,format} of entries) {
      if (active.has(id+'-'+format)) list.insertAdjacentHTML('beforeend',row(id,format,true))
    }
    list.setAttribute('aria-label',`${clubs[club]} ${entries.length}권`+
      (list.querySelector('.withdrawn')?' 및 되돌릴 수 있는 책':''))
    list.hidden=!list.children.length
    empty.hidden=!!list.children.length
    empty.textContent=`${clubs[club]}에 담은 책이 없습니다.`
    if (!localAction) $('#result').textContent=''
  }
  function manageShelf() {
    $('#copies').addEventListener('click',event=>{
      const button=event.target.closest('button')
      if (!button) return
      const {id,format,copy}=button.closest('.item').dataset
      const restore=button.classList.contains('undo')
      const note=$('#result')
      if (!write(id,format,club,restore)) {
        note.classList.remove('sr')
        note.textContent=restore?'책을 되돌리지 못했습니다.':'책을 빼지 못했습니다.'
        return
      }
      note.classList.add('sr')
      note.textContent=`${clubs[club]}${restore?'에':'에서'} 《${library[id].title}》 ${labels[format]}을 ${restore?'다시 담았습니다.':'뺐습니다.'}`
      updateCount()
      renderShelf(copy,event.detail>0)
    })
    renderShelf()
  }

  function showEdition(added=false) {
    const art=book.editions[edition][0]
    for (const slot of $$('.plate')) slot.hidden=slot.dataset.art!==art
    for (const radio of $$('[name=edition]')) radio.checked=radio.value===edition
    for (const radio of $$('[name=club]')) radio.checked=radio.value===club
    for (const link of $$('a[href^="?"]')) {
      const dest=new URL(link.href)
      if (club==='aug') dest.searchParams.delete('club')
      else dest.searchParams.set('club',club)
      link.setAttribute('href',dest.search+dest.hash)
    }
    for (const link of $$('.sample')) link.href=query('read',key,edition)
    const entries=saved(club)
    const stored=entries?.some(x=>x.id===key && x.format===edition)
    const button=$('#save')
    const result=$('#result')
    button.setAttribute('aria-disabled',String(!!stored || !entries))
    button.innerHTML=stored?icon('tick')+'담은 책':icon('add')+labels[edition]+' 담기'
    const object=`《${book.title}》 ${labels[edition]}`
    if (!entries) result.textContent=warning
    else if (stored) result.textContent=added?
      `${brand} · ${clubs[club]}에 ${object}을 담았습니다.`:
      `${brand} · ${clubs[club]}에 ${object}이 있습니다.`
    else result.textContent=''
  }
  function handleDetails() {
    // A browser can decline the address change during a burst of inputs.
    // Keep any unreflected choice with this visit only, never with the shared shelf.
    function pending() {
      const state=window.navigation?.currentEntry?.getState()?.bookChoice
      if (state?.shop===shop && state.id===key && Object.hasOwn(book.editions,state.edition)
          && Object.hasOwn(clubs,state.club)) return state
    }
    function remember() {
      const target=query('book',key,edition)
      const matches=()=>clubInURL()===club && editionInURL()===edition
      if (!matches()) {
        try {history.replaceState(null,'',target+location.hash)}
        catch { /* Check the actual URL below, including silent failures. */ }
      }
      const stale=!matches()
      if (stale || pending()) {
        const state=stale?{bookChoice:{shop,id:key,club,edition}}:null
        try {window.navigation?.updateCurrentEntry({state})}
        catch { /* The explicit link still carries both choices. */ }
      }
      const note=$('#address')
      note.hidden=!stale
      if (stale) {
        const link=note.querySelector('a')
        link.href=target
        link.textContent=clubs[club]+' · '+labels[edition]+' 주소로 열기'
      }
    }
    function resume() {
      const choice=pending()
      edition=choice?.edition??editionInURL()
      club=choice?.club??clubInURL()
      remember()
      showEdition()
    }
    function choose() {
      edition=$('[name=edition]:checked').value
      club=$('[name=club]:checked').value
      remember()
      showEdition()
    }
    for (const field of $$('[name=edition],[name=club]')) field.addEventListener('input',choose)
    $('#save').addEventListener('click',()=>{
      if ($('#save').getAttribute('aria-disabled')==='true') return
      choose()
      if (write(key,edition,club,true)) {
        showEdition(true)
        updateCount()
      } else $('#result').textContent='이 브라우저에 책을 담지 못했습니다. 사이트 데이터 저장 설정을 확인해 주세요.'
    })
    addEventListener('popstate',resume)
    resume()
  }
  function render() {
    frame()
    const missing=!book && (view==='read'||view==='book')
    const pagesHTML={home,book:details,read:chapter,all:bookList,shelf}
    $('main').innerHTML=missing?
      `<div class="shell collection"><h1>책을 찾지 못했습니다.</h1><a class="primary" href="${query('all')}">전체 도서 보기</a></div>`:
      pagesHTML[view]()
    updateCount()
    if (missing) return
    if (view==='book') handleDetails()
    if (view==='read') for (const button of $$('[data-size]')) {
      button.addEventListener('click',()=>{
        for (const other of $$('[data-size]')) other.setAttribute('aria-pressed',String(button===other))
        $('.extract').classList.toggle('large',button.dataset.size==='large')
      })
    }
    if (view==='shelf') manageShelf()
    function refresh() {
      updateCount()
      if (view==='shelf') renderShelf()
      if (view==='book') showEdition()
    }
    addEventListener('storage',event=>{
      if (event.key===null || event.key.startsWith('smallshops.1.'+shop+'.')) refresh()
    })
    addEventListener('pageshow',event=>{
      if (event.persisted) refresh()
    })
  }
  render()
})()
