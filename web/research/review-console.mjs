// Hands-on comparison for two trusted static submissions in isolated local contexts.
// No scripted search for a target. Only check for a native popup before pointer input.
import assert from 'node:assert/strict'
import { createInterface } from 'node:readline'
import { appendFile, mkdtemp, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import { setTimeout as wait } from 'node:timers/promises'
import { withBrowser, visit, settle, outputFolder } from './browser.mjs'
import { readDownload } from './downloads.mjs'
import { plainPng } from './review-screens.mjs'

const sizes = { 390: { width: 390, height: 844 }, 1440: { width: 1440, height: 900 } }
const help = 'c X Y | m X Y | drag X Y X Y | w DY [DX] | key Tab | text words | resize | reload | show | next | quit'

export const popupNotice = '기본 선택 목록이 열려 있어 좌표 입력과 이어진 동작을 보류했습니다. 방향키와 Enter로 선택한 뒤 화면을 확인하세요.'

// Chromium can picture a native option at a point where Playwright's mouse
// hits a button underneath. Do not read option names, values or coordinates.
export async function holdPointer(page, command) {
  if (!/^(c|drag)(?:\s|$)/.test(command.trim())) return false
  return page.evaluate(() => CSS.supports('selector(select:open)') && !!document.querySelector('select:open'))
}

// Raw actions allow diagnosis on inert test pages. Both review CLIs check holdPointer first.
export async function act(page, command) {
  const [verb, ...args] = command.trim().split(/\s+/)
  const numbers = n => {
    assert.ok(args.length === n && args.every(s => Number.isFinite(Number(s))), 'Bad coordinates')
    return args.map(Number)
  }
  const point = (x, y) => {
    const { width, height } = page.viewportSize()
    assert.ok(x >= 0 && y >= 0 && x < width && y < height, 'Point outside the window')
    return [x, y]
  }
  switch (verb) {
    case 'c': await page.mouse.click(...point(...numbers(2))); break
    case 'm': await page.mouse.move(...point(...numbers(2))); break
    case 'drag': {
      const [x, y, a, b] = numbers(4)
      point(a, b)
      await page.mouse.move(...point(x, y))
      await page.mouse.down()
      try { await page.mouse.move(a, b, { steps: 16 }) }
      finally { await page.mouse.up() }
      break
    }
    case 'w': {
      const [dy, dx = 0] = numbers(args.length === 1 ? 1 : 2)
      await page.mouse.wheel(dx, dy)
      break
    }
    case 'key':
      assert.equal(args.length, 1, 'One key combination at a time')
      if (/(?:Control|Meta|Insert)/i.test(args[0]) && !/^Control\+a$/i.test(args[0])) throw Error('Use text instead of clipboard')
      await page.keyboard.press(args[0])
      break
    case 'text': await page.keyboard.insertText(command.trim().slice(5)); break
    case 'resize': await page.setViewportSize(sizes[page.viewportSize().width === 390 ? 1440 : 390]); break
    case 'reload': await page.reload(); break
    case 'show': case '': break
    default: throw Error('Unknown action')
  }
}

export async function compareInBrowser(folder, start, commands, print = console.log) {
  assert.ok([390, 1440].includes(start), 'Choose 390 or 1440')
  assert.match(folder, /^work\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/)
  const base = await outputFolder(folder)
  const snapshots = await mkdtemp(join(base, 'visit-'))
  const lines = commands[Symbol.asyncIterator]()
  let number = 0
  const report = async info => {
    await appendFile(join(snapshots, 'events.jsonl'), JSON.stringify(info) + '\n')
  }
  await withBrowser('chromium', async browser => {
    print(help)
    for (const side of ['first', 'second']) {
      const proceed = await visit(browser, join(base, side), sizes[start], async page => {
        const queue = []
        const receive = item => {
          // A file may appear while the reader is still examining the last screen.
          queue.push(readDownload(item).then(async ({ name, bytes }) => {
            print('Downloaded ' + JSON.stringify({ name, text: new TextDecoder().decode(bytes) }))
            await report({ side, download: name, bytes: bytes.length })
          }).catch(() => print('Could not read download')))
        }
        page.on('download', receive)
        page.on('dialog', async dialog => {
          print('Dialog ' + JSON.stringify(dialog.message()))
          await dialog.accept()
        })
        const show = async actions => {
          await settle(page)
          const png = await page.screenshot({ caret: 'hide' })
          plainPng(png)
          const name = String(++number).padStart(3, '0') + '.png'
          const file = join(snapshots, name)
          const { width, height } = page.viewportSize()
          await writeFile(file, png, { flag: 'wx' })
          await report({ side, width, height, name, actions })
          print(side + ' ' + width + 'x' + height + ' ' + relative(process.cwd(), file))
        }
        try {
          await wait(300)
          await show(['open'])
          while (true) {
            const { value, done } = await lines.next()
            if (done || value.trim() === 'quit') return false
            if (value.trim() === 'next') return true
            const steps = value.split(/\s+\|\s+/)
            const actions = []
            for (const action of steps) {
              const verb = action.trim().split(/\s+/)[0]
              if (await holdPointer(page, action)) {
                await report({ side, withheld: verb, reason: 'select-open' })
                print(popupNotice)
                break
              }
              try {
                await act(page, action)
                actions.push(verb)
              } catch {
                actions.push('failed')
                print('Action failed. ' + help)
                break
              }
              await wait(100)
            }
            await wait(260)
            await show(actions)
          }
        } finally {
          page.off('download', receive)
          await Promise.all(queue)
        }
      }, { acceptDownloads: true })
      if (!proceed) break
    }
  })
  return snapshots
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const input = createInterface({ input: process.stdin, terminal: false })
  try { await compareInBrowser(process.argv[2], Number(process.argv[3]), input) }
  finally { input.close() }
}
