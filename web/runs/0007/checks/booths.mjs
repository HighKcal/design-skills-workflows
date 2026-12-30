import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'
import { settle } from '../../../research/browser.mjs'

const letters = ['A', 'B']
const compact = (s) => s.trim().replace(/\s+/gu, ' ')
const text = async (root, selector) => compact(await root.locator(selector).innerText())

export function boothKey(task, pair, sound = true) {
  assert.equal(pair.length, 2, 'expected two booths')
  const records = Object.entries(task.values).filter(([, facts]) =>
    letters.every((id, i) => {
      const { opening_sound, ...rest } = facts[id]
      return isDeepStrictEqual(pair[i], sound ? facts[id] : rest)
    })
  )
  assert.equal(records.length, 1, 'two booths must match the same unique assignment ' + JSON.stringify(pair))
  return records[0][0]
}

function controls(p, entry, player, last, clickable) {
  const button = entry && p.locator(entry)
  const fields = [player, last]
  return {
    begin: async (finger) => {
      if (button && (await button.isVisible())) await finger.click(button)
    },
    control: (from, to) => {
      const i = from[0] === to[0] ? 1 : 0
      return clickable(fields[i](to[i]))
    },
    edit: async (d, from, to, fromRadio) => {
      if (button && (await button.isVisible())) {
        await d.tabTo(button, 'edit')
        await d.press('Enter', 'edit')
      }
      for (const [i, field] of fields.entries()) {
        if (from[i] !== to[i]) await fromRadio(d, field(from[i]), field(to[i]), 'edit')
      }
    }
  }
}

function guide(p, task, selector, open, close) {
  const box = p.locator(selector)
  return {
    detail: p.locator(open),
    close: p.locator(close),
    opened: async () => {
      await box.waitFor({ state: 'visible' })
      const words = compact(await box.innerText()).toLowerCase()
      for (const b of Object.values(task.values.S2))
        for (const field of [b.player, b.opening_sound]) assert.ok(words.includes(field.toLowerCase()), field)
      assert.ok(words.includes(task.reminder.toLowerCase()))
    },
    closed: async () => {
      await box.waitFor({ state: 'hidden' })
      await settle(p)
    }
  }
}

async function table(p, task, number, numbersOnly = false) {
  const rows = p.locator('tbody tr')
  assert.equal(await rows.count(), 2)
  const pair = []
  for (const [i, id] of letters.entries()) {
    const tr = rows.nth(i)
    assert.equal(await text(tr, 'th'), id)
    const td = tr.locator('td').nth(number)
    const count = await text(td, numbersOnly ? '.number' : '.amount')
    assert.match(count, numbersOnly ? /^\d+$/ : /^\d+ headsets$/)
    pair.push({
      player: await text(td, 'strong'),
      trays: (await text(td, '.ids')).split(' '),
      headsets: parseInt(count, 10)
    })
  }
  return boothKey(task, pair, false)
}

async function tickets(p, task, atRest) {
  const items = p.locator('.ticket')
  assert.equal(await items.count(), 2)
  const pair = []
  const art = atRest ? ['#salt-art', '#glass-art'] : ['#ferry', '#yard']
  for (const [i, id] of letters.entries()) {
    const card = items.nth(i)
    assert.equal((await text(card, atRest ? 'h3' : 'h2')).toUpperCase(), 'BOOTH ' + id)
    const player = await text(card, atRest ? '.name' : '.walk')
    assert.equal(await card.locator('.scene use').getAttribute('href'), art[player === 'Salt Steps' ? 0 : 1])
    const count = await text(card, atRest ? '.count' : '.total span')
    assert.match(count, atRest ? /^\d+$/ : /^\d+ headsets$/)
    pair.push({
      player,
      opening_sound: await text(card, atRest ? '.sound' : '.cue'),
      trays: await card.locator(atRest ? '.trays span' : '.trays b').allInnerTexts(),
      headsets: parseInt(count, 10)
    })
  }
  return boothKey(task, pair)
}

async function proposal(p, task) {
  const rows = p.locator('#preview tr')
  assert.equal(await rows.count(), 2)
  const pair = []
  for (const [i, id] of letters.entries()) {
    const row = rows.nth(i)
    assert.equal(await text(row, 'th b'), id)
    const [player, trays, count] = (await row.locator('td').allInnerTexts()).map(compact)
    assert.match(count, /^\d+( headsets)?$/)
    pair.push({ player, trays: trays.split(', '), headsets: parseInt(count, 10) })
  }
  return boothKey(task, pair, false)
}

export async function connectBooths(p, task) {
  const el = (s) => p.locator(s)
  const radio = (name, value) => el('input[name="' + name + '"][value="' + value + '"]')
  const checked = (name) => el('input[name="' + name + '"]:checked').inputValue()
  const label = (input) => el('label').filter({ has: input })
  const separate = Boolean(await el('#board .ticket').count())
  assert.ok(separate || (await el('#assignments .ticket').count()))
  const player = { S: 'salt', G: 'glass' }
  return {
    ...controls(
      p,
      separate ? '#edit' : null,
      (k) => radio('player', player[k]),
      (n) => radio('last', n),
      label
    ),
    ...(separate
      ? guide(p, task, 'dialog', '#instructions', '#close')
      : guide(p, task, '#guide', '#open-guide', '#close-guide')),
    apply: el('#apply'),
    cancel: el('#cancel'),
    get: el('#sheet'),
    read: async () => {
      if (separate) {
        const editing = await el('#editor').isVisible()
        assert.equal(await el('#board').isVisible(), !editing)
        assert.equal(await el('#current').isVisible(), editing)
        if (!editing) {
          const current = await tickets(p, task, true)
          return { current, choice: current, editing }
        }
      }
      const current = separate ? await table(p, task, 0) : await tickets(p, task, false)
      const preview = separate ? await table(p, task, 1) : await proposal(p, task)
      const name = await checked('player')
      assert.ok(Object.values(player).includes(name))
      const choice = (name === 'salt' ? 'S' : 'G') + (await checked('last'))
      assert.equal(choice, preview)
      if (!separate) {
        assert.equal(await text(p, '#state'), choice === current ? 'Matches current sheet' : 'Not applied')
        assert.equal(await el('#apply').isEnabled(), choice !== current)
      }
      return { current, choice, preview }
    },
    preview: (_, f) =>
      [
        separate ? task.brand + ' — Headset return' : task.brand,
        separate ? task.date + ' · ' + task.time : task.date + ', ' + task.time + ' return',
        'Total: ' + task.total + ' headsets',
        ...letters.flatMap((id) => [
          'Booth ' + id,
          'Player: ' + f[id].player,
          'Opening sound: ' + f[id].opening_sound,
          'Trays: ' + f[id].trays.join(', '),
          f[id].headsets + ' headsets'
        ]),
        task.reminder
      ].join('\n')
  }
}

async function prints(p, task, grid) {
  const items = p.locator('.ticket')
  assert.equal(await items.count(), 2)
  const rows = []
  for (const [i, id] of letters.entries()) {
    const item = items.nth(i)
    assert.equal((await text(item, 'h2')).toUpperCase(), 'BOOTH ' + id)
    const player = await text(item, grid ? '.player' : '.player strong')
    assert.equal(
      await item.locator(grid ? '.print use' : '.landscape use').getAttribute('href'),
      player === 'Salt Steps' ? '#salt-print' : grid ? '#yard-print' : '#glass-print'
    )
    const count = await text(item, '.count')
    assert.match(count, /^\d+ headsets$/)
    rows.push({
      player,
      trays: await item.locator(grid ? '.trays span' : '.tags span').allInnerTexts(),
      opening_sound: await text(item, grid ? '.opening' : '.cue'),
      headsets: parseInt(count, 10)
    })
  }
  return boothKey(task, rows)
}

async function splitKey(p, task) {
  const views = []
  for (const letter of ['a', 'b']) {
    views.push([await text(p, '#split-' + letter), await text(p, '#qty-' + letter)])
  }
  const other = await text(p, '#other-player')
  const matches = Object.entries(task.values).filter(([, facts]) => {
    if (facts.B.player !== other) return false
    return letters.every((letter, i) => {
      const { trays, headsets } = facts[letter]
      const expected = trays.length === 1 ? trays[0] : [trays[0], trays.at(-1)].join('–')
      return views[i][0] === expected && views[i][1] === String(headsets)
    })
  })
  assert.equal(matches.length, 1, 'player B, both ranges and counts')
  return matches[0][0]
}

export async function connectReturn(p, task) {
  const el = (s) => p.locator(s)
  const radio = (name, v) => el('input[name="' + name + '"][value="' + v + '"]')
  const checked = (name) => el('input[name="' + name + '"]:checked').inputValue()
  const label = (input) => el('label').filter({ has: input })
  const grid = Boolean(await el('#booth-a .print').count())
  assert.ok(grid || (await el('#tickets .ticket').count()))
  const player = { S: 'salt', G: grid ? 'yard' : 'glass' }
  return {
    ...controls(
      p,
      null,
      (k) => radio('player', player[k]),
      (n) => radio('last', n),
      label
    ),
    ...guide(p, task, '#instructions', grid ? '#guide' : '#open-guide', grid ? '#dismiss' : '#close-guide'),
    apply: el('#apply'),
    cancel: el('#cancel'),
    get: el('#sheet'),
    read: async () => {
      const current = await prints(p, task, grid)
      let preview
      if (grid) {
        assert.deepEqual(
          (await el('thead th').allInnerTexts()).map((x) => compact(x).toLowerCase()),
          ['booth', 'in use', 'if applied']
        )
        assert.equal(await table(p, task, 0, true), current)
        preview = await table(p, task, 1, true)
      } else preview = await splitKey(p, task)
      const name = await checked('player')
      assert.ok(Object.values(player).includes(name))
      const choice = (name === player.S ? 'S' : 'G') + (await checked('last'))
      assert.equal(preview, choice)
      for (const s of ['#apply', '#cancel']) assert.equal(await el(s).isEnabled(), choice !== current)
      const notice = grid ? 'Unapplied changes' : 'Changes pending. Downloads still use the assignments above.'
      assert.equal((await text(p, '#message')) === notice, choice !== current)
      return { current, choice, preview }
    },
    preview: (_, f) =>
      [
        task.brand,
        task.date + (grid ? ' / ' : ' · ') + task.time + ' return',
        grid ? 'Total headsets ' + task.total : task.total + ' headsets total',
        ...letters.flatMap((id) => [
          'Booth ' + id,
          'Player ' + f[id].player,
          'Opening sound ' + f[id].opening_sound,
          'Trays ' + f[id].trays.join(', '),
          grid ? 'Headsets ' + f[id].headsets : f[id].headsets + ' headsets'
        ]),
        task.reminder
      ].join('\n')
  }
}
