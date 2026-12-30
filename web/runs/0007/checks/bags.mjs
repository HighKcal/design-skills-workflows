import assert from 'node:assert/strict'
import { settle } from '../../../research/browser.mjs'
const colors = {
  'DT-17': '짧은 손잡이가 달린 네모난 노란 가방 앞에 긴 부리의 물총새가 앉아 있어요.',
  'DT-21': '초록 가방의 둥근 덮개 끝에 뜸부기가 걸어가요.',
  'DT-36': '키 큰 주홍빛 복주머니 옆솔기를 따라 왜가리가 긴 목을 뻗고 있어요.',
  'DT-42': '낮고 넓은 푸른 가방의 윗면에 제비 한 쌍이 날아요.'
}
const price = (f) => f.price_krw.toLocaleString('ko-KR') + '원'
const triple = (f) => f.inside_cm.join('×')

export async function connectBags(p, task) {
  const el = (s) => p.locator(s)
  const text = (s) =>
    el(s)
      .innerText()
      .then((t) => t.trim())
  const values = task.values
  const code = (name) => Object.keys(values).find((k) => values[k].name === name) ?? null
  const radio = (key) => el('input[type=radio][value="' + key + '"]')
  const named = async () => {
    const chosen = el('input[type=radio]:checked')
    assert.equal(await chosen.count(), 1)
    return chosen.inputValue()
  }
  const dialog = (selector, open, close, subject) => ({
    detail: el(open),
    close: el(close).first(),
    opened: async () => {
      await el(selector).waitFor({ state: 'visible' })
      const words = await text(selector)
      assert.ok(
        words.includes(values[task.look].name) && words.includes(subject),
        'expected heron care instructions'
      )
    },
    closed: async () => {
      await el(selector).waitFor({ state: 'hidden' })
      await settle(p)
    }
  })
  if (await el('#saved-code').count()) {
    return {
      ...dialog('#details', '[data-open="DT-36"]', '[data-close]', '안감만 뒤집어 물수건'),
      radio,
      control: (_, to) => el('label.choice').filter({ has: radio(to) }),
      apply: el('#apply'),
      cancel: el('#cancel'),
      get: el('#save-file'),
      read: async () => {
        const choice = await named(),
          current = await text('#saved-code')
        const saved = await text('#saved'),
          draft = await text('#draft'),
          state = await text('#status')
        assert.equal(code(saved), current)
        assert.equal(code(draft), choice)
        assert.equal(state, current === choice ? '적용됨' : '미적용')
        assert.ok((await el('#save-file').getAttribute('aria-label')).includes(saved + ' ' + current))
        return { current, choice, saved, draft, state }
      },
      preview: (k, f) =>
        [
          '들참 · 내 가방 쪽지',
          '새 이름 ' + f.name,
          '품번 ' + k,
          '판매가 ' + price(f),
          '안쪽 치수 ' + triple(f) + ' cm (바닥 가로 × 세로 × 가방 높이)',
          '찾는 법 ' + colors[k],
          '손질법 ' + f.care
        ].join('\n')
    }
  }
  if (await el('#fixed-code').count()) {
    return {
      ...dialog('#sheet', '[data-detail="DT-36"]', '#close', '안감만 뒤집어 물수건'),
      radio,
      control: (_, to) => el('label.pick').filter({ has: radio(to) }),
      apply: el('#apply'),
      cancel: el('#cancel'),
      get: el('#save'),
      read: async () => {
        const choice = await named(),
          current = await text('#fixed-code')
        const saved = await text('#fixed-name'),
          pending = await el('#proposal').isVisible()
        assert.equal(code(saved), current)
        assert.equal(pending, choice !== current)
        assert.equal(await el('.card.selected input').inputValue(), choice)
        assert.ok((await el('#save').getAttribute('aria-label')).includes(saved + ' ' + current))
        if (pending) {
          assert.equal(code(await text('#next-name')), choice)
          assert.equal(await text('#next-code'), choice)
        }
        return { current, choice, saved, pending }
      },
      preview: (k, f) =>
        [
          '들참 · 내 가방 쪽지',
          '새 이름 ' + f.name,
          '품번 ' + k,
          '판매가 ' + price(f),
          '안쪽 치수 ' + f.inside_cm.join(' × ') + ' cm (바닥 가로 × 세로 × 가방 높이)',
          '손질법 ' + f.care
        ].join('\n')
    }
  }
  if (await el('#shelf .choose').count()) {
    const opt = (k) => el('[data-id="' + k + '"] .choose')
    return {
      ...dialog('#details', '[data-id="DT-36"] .more', '#close', '안감만 뒤집어 물수건'),
      control: (_, to) => opt(to),
      edit: async (d, from, to) => {
        await d.tabTo(opt(to), 'edit')
        await d.press('Enter', 'edit')
      },
      apply: el('#apply'),
      cancel: el('#cancel'),
      get: el('#save'),
      read: async () => {
        const current = await text('#current .who span:first-of-type')
        const saved = await text('#current .who b')
        assert.equal(code(saved), current)
        assert.ok((await el('#save').getAttribute('aria-label')).includes(saved + ' ' + current))
        const pick = '.bag:has(.choose[aria-pressed=true])'
        const choice = await el(pick).getAttribute('data-id')
        assert.equal(code(await text(pick + ' .choose')), choice)
        assert.equal(await text('[data-id="' + current + '"] .marker'), '현재 쪽지')
        assert.equal(await el('#apply').isEnabled(), current !== choice)
        if (current !== choice) {
          assert.equal(await text(pick + ' .marker'), '새로 선택')
          assert.equal(await text('#candidate .who span:first-of-type'), choice)
          assert.equal(code(await text('#candidate .who b')), choice)
        } else assert.ok(await el('#candidate .empty').isVisible())
        return { current, choice, saved }
      },
      preview: (k, f) =>
        [
          task.brand + ' · ' + task.page,
          task.collection,
          '새 이름 ' + f.name,
          '품번 ' + k,
          '판매가 ' + price(f),
          '안쪽 치수 ' + f.inside_cm.join(' × ') + ' cm (바닥 가로 × 세로 × 가방 높이)',
          '손질법 ' + f.care,
          f.illustration,
          f.use.replace(/^위를 /, '윗부분을 ')
        ].join('\n')
    }
  }
  if (await el('#note-code').count()) {
    return {
      ...dialog('#detail', '[data-detail="DT-36"]', '#close', '안감만 뒤집어 물수건'),
      radio,
      control: (_, to) => el('.product label').filter({ has: radio(to) }),
      apply: el('#apply'),
      cancel: el('#cancel'),
      get: el('#download'),
      read: async () => {
        const current = await text('#note-code'),
          choice = await named()
        const saved = await text('#note-name')
        assert.equal(code(saved), current)
        assert.equal(saved, await text('#settled'))
        assert.equal(code(await text('#draft')), choice)
        assert.equal(await text('#choice-label'), choice === current ? '선택' : '적용 전')
        assert.equal(await el('#apply').getAttribute('aria-disabled'), String(choice === current))
        assert.ok((await el('#download').getAttribute('aria-label')).includes(saved))
        assert.equal(await text('#note-care'), values[current].care)
        return { current, choice, saved }
      },
      preview: (k, f) =>
        [
          task.brand + ' · ' + task.page,
          '새 이름 ' + f.name,
          '품번 ' + k,
          '판매가 ' + price(f),
          '안쪽 치수 (바닥 가로×세로×가방 높이) ' + triple(f) + ' cm',
          '손질법 ' + f.care,
          '찾는 법 ' + f.illustration.replace('걸어갑니다', '걸어가요').replace('가방의 윗면', '가방 윗면')
        ].join('\n')
    }
  }
  throw Error('unknown bag controls')
}
