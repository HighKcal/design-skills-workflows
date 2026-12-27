(() => {
  'use strict'

  const { scenes } = window.story
  const viewer = document.querySelector('#viewer')
  const stage = viewer.querySelector('.stage')
  const title = viewer.querySelector('#view-title')
  const previous = viewer.querySelector('.previous')
  const next = viewer.querySelector('.next')
  const zoom = viewer.querySelector('.zoom')
  const note = viewer.querySelector('#pan-note')
  const source = viewer.querySelector('.source')
  const choices = document.querySelector('.choices')
  const postcard = document.querySelector('#postcard')
  const number = n => String(n).padStart(2, '0')
  const symbol = id => `<svg class="symbol" aria-hidden="true"><use href="#${id}"/></svg>`

  // 각 원본에서 손끝이 닿는 곳의 중심과 그 주변을 함께 볼 너비, 높이.
  // 두 수면은 같은 배율에서 위아래로 겹친 두 얼굴을 살핀다.
  const details = {
    sand:   { x: 440,  y: 370, w: 490, h: 368 },
    gravel: { x: 472,  y: 448, w: 562, h: 420 },
    snow:   { x: 748,  y: 531, w: 568, h: 363 },
    mink:   { x: 1054, y: 466, w: 338, h: 300 },
    loon:   { x: 746,  y: 535, w: 338, h: 300 }
  }
  let current = -1
  let closeUp = true
  let openedFrom = null

  function placePhoto() {
    const image = stage.querySelector('img')
    if (!viewer.open || !image) return
    const scene = scenes[current]
    const target = details[scene.id]
    const { clientWidth: width, clientHeight: height } = stage
    const scale = closeUp
      ? Math.min(width / target.w, height / target.h)
      : Math.min(width / scene.width, height / scene.height)
    image.style.width = Math.floor(scene.width * scale) + 'px'
    image.style.height = Math.floor(scene.height * scale) + 'px'
    stage.scrollLeft = closeUp ? target.x * scale - stage.clientWidth / 2 : 0
    stage.scrollTop = closeUp ? target.y * scale - stage.clientHeight / 2 : 0
    stage.dataset.drag = String(closeUp)
    note.textContent = image.complete ? (closeUp ? '사진을 밀어 둘러보세요' : '') : '사진을 불러오는 중'
    zoom.innerHTML = closeUp ? symbol('wide') + '전체 보기' : symbol('lens') + '가까이 보기'
  }

  function showPhoto(index, detail) {
    const scene = scenes[index]
    closeUp = detail
    if (!viewer.open) {
      document.documentElement.classList.add('viewing')
      viewer.showModal()
    }
    if (index !== current) {
      current = index
      title.innerHTML = `<span>${number(index + 1)} / ${number(scenes.length)}</span>${scene.title}`
      previous.setAttribute('aria-disabled', String(current === 0))
      next.setAttribute('aria-disabled', String(current === scenes.length - 1))
      source.href = scene.source
      source.querySelector('span').textContent = scene.credit
      source.setAttribute('aria-label', `${scene.title} 사진 원문, ${scene.credit} (새 창)`)
      const image = new Image()
      image.alt = scene.alt
      image.draggable = false
      image.addEventListener('load', () => {
        if (!stage.contains(image)) return
        stage.removeAttribute('aria-busy')
        placePhoto()
      })
      image.addEventListener('error', () => {
        if (!stage.contains(image)) return
        const unavailable = document.createElement('p')
        unavailable.textContent = '사진을 불러오지 못했습니다. ' + scene.alt
        stage.replaceChildren(unavailable)
        stage.removeAttribute('aria-busy')
        stage.scrollTo(0, 0)
        zoom.disabled = true
        zoom.textContent = '사진 없음'
        note.textContent = ''
        stage.dataset.drag = 'false'
      })
      // 이전 장면을 남기지 않도록 이미지를 바꾼 다음 파일을 요청한다.
      stage.setAttribute('aria-busy', 'true')
      stage.replaceChildren(image)
      image.src = scene.src
      zoom.disabled = false
    }
    placePhoto()
  }

  function visit(index, detail) {
    if (!scenes[index]) return
    const method = viewer.open ? 'replaceState' : 'pushState'
    history[method]({ photo: index, detail }, '', '#view-' + scenes[index].id)
    showPhoto(index, detail)
  }

  function syncViewer() {
    const index = scenes.findIndex(s => location.hash === '#view-' + s.id)
    if (index !== -1) {
      showPhoto(index, history.state?.detail ?? true)
    } else if (viewer.open) {
      viewer.close()
      document.documentElement.classList.remove('viewing')
      current = -1
      stage.replaceChildren()
      stage.removeAttribute('aria-busy')
      const origin = openedFrom
      openedFrom = null
      // 이력 이동 중 브라우저가 본문 앵커로 초점을 옮긴 뒤, 누른 곳으로 돌아온다.
      requestAnimationFrame(() => {
        if (viewer.open || !origin?.isConnected) return
        origin.focus({ preventScroll: true })
        const rect = origin.getBoundingClientRect()
        if (rect.top >= innerHeight || rect.bottom <= 0) {
          origin.scrollIntoView({ block: 'nearest', behavior: 'instant' })
        }
      })
    }
  }

  function dismiss() {
    if (history.state?.photo === current) {
      history.back()
    } else {
      history.replaceState(null, '', '#' + scenes[current].id)
      syncViewer()
      document.querySelector(location.hash).scrollIntoView({ block: 'start' })
    }
  }

  document.addEventListener('click', event => {
    const target = event.target.closest('[data-view]')
    if (!target || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    openedFrom = target
    visit(Number(target.dataset.view), true)
  })
  viewer.querySelector('.dismiss').addEventListener('click', dismiss)
  viewer.addEventListener('cancel', event => {
    event.preventDefault()
    dismiss()
  })
  previous.addEventListener('click', () => visit(current - 1, closeUp))
  next.addEventListener('click', () => visit(current + 1, closeUp))
  zoom.addEventListener('click', () => visit(current, !closeUp))
  viewer.addEventListener('keydown', event => {
    if (event.ctrlKey || event.altKey || event.metaKey) return
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      if (event.target === stage && closeUp) return
      event.preventDefault()
      visit(current + (event.key === 'ArrowRight' ? 1 : -1), closeUp)
    }
  })

  // 터치와 키보드는 브라우저 스크롤을 그대로 쓰고 마우스로도 끌 수 있게 한다.
  let grab = null
  stage.addEventListener('pointerdown', event => {
    if (!closeUp || event.pointerType !== 'mouse' || event.button !== 0 || event.target === stage) return
    // 마우스로 끌 때만 사진 영역이 기존 단추의 키보드 초점을 가져가지 않게 한다.
    event.preventDefault()
    stage.setPointerCapture(event.pointerId)
    stage.classList.add('dragging')
    grab = { x: event.clientX + stage.scrollLeft, y: event.clientY + stage.scrollTop }
  })
  stage.addEventListener('pointermove', event => {
    if (!grab || !stage.hasPointerCapture(event.pointerId)) return
    stage.scrollLeft = grab.x - event.clientX
    stage.scrollTop = grab.y - event.clientY
  })
  stage.addEventListener('lostpointercapture', () => {
    grab = null
    stage.classList.remove('dragging')
  })
  if ('ResizeObserver' in window) new ResizeObserver(placePhoto).observe(stage)
  else window.addEventListener('resize', placePhoto)
  window.addEventListener('popstate', syncViewer)
  syncViewer()

  function displayOffer(scroll = false) {
    const chosen = choices.querySelector('input:checked')?.value
    const index = scenes.findIndex(s => s.id === chosen)
    if (index === -1) {
      postcard.replaceChildren()
      return
    }
    const scene = scenes[index]
    if (postcard.firstElementChild?.dataset.scene === scene.id) return
    const card = document.createElement('div')
    card.className = 'note'
    card.dataset.scene = scene.id
    card.innerHTML = `
      <figure>
        <button type="button" class="photo" data-view="${index}" aria-label="${scene.title} 가까이 보기" aria-haspopup="dialog">
          <img src="${scene.src}" width="${scene.width}" height="${scene.height}" alt="${scene.alt}">
        </button>
        <figcaption>
          <span>${number(index + 1)} · ${scene.title}</span>
          <button type="button" class="inspect" data-view="${index}" aria-haspopup="dialog">${symbol('lens')}가까이 보기</button>
        </figcaption>
      </figure>
      <div class="suggestion">
        <h3>첫마디</h3>
        <blockquote>“${scene.firstWords}”</blockquote>
        <h3>둘이 해 볼 일</h3>
        <p>${scene.walk}</p>
      </div>`
    postcard.replaceChildren(card)
    if (scroll) {
      const room = innerHeight - choices.getBoundingClientRect().height - 44
      const result = postcard.getBoundingClientRect()
      if (result.bottom > innerHeight - 18) {
        if (room > result.height) postcard.scrollIntoView({ block: 'nearest' })
        else if (choices.getBoundingClientRect().top > 16) choices.scrollIntoView({ block: 'start' })
      }
    }
  }

  choices.addEventListener('change', () => displayOffer(true))
  window.addEventListener('pageshow', () => displayOffer())
})()
