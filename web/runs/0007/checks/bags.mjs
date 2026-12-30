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
  throw Error('unknown bag controls')
}
