// Only for the lab's own small exports in a single, isolated browser context.
// The browser owns its temporary file. Do not trust or use suggested filenames as paths.
import { setTimeout as wait } from 'node:timers/promises'

export async function readDownload(item, maxBytes = 1024 * 1024) {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) throw RangeError('Invalid byte limit')
  const stream = await item.createReadStream()
  if (!stream) throw Error('Browser did not provide download data')
  const chunks = []
  let size = 0
  for await (const chunk of stream) {
    size += chunk.length
    if (size > maxBytes) throw RangeError('Download exceeds inspection limit')
    chunks.push(chunk)
  }
  const failure = await item.failure()
  if (failure) throw Error('Browser download failed: ' + failure)
  return { name: item.suggestedFilename(), bytes: Buffer.concat(chunks) }
}

export function watchDownloads(page, { maxBytes = 1024 * 1024 } = {}) {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) throw RangeError('Invalid byte limit')
  let active = null
  let unexpected = 0
  let closed = false
  const record = item => {
    if (!active) {
      ++unexpected
      return
    }
    // Install rejection handling now, even if the triggering action has not returned.
    active.arrived.resolve()
    active.files.push(readDownload(item, maxBytes).then(value => ({ value }), error => ({ error })))
  }
  page.on('download', record)
  const idle = () => {
    if (active) throw Error('Already observing another download action')
    if (closed) throw Error('Download observer is closed')
    if (unexpected) throw Error('Out-of-step downloads: ' + unexpected)
  }
  return {
    // "quiet" is a bounded observation window, not proof that an export can never occur.
    async during(action, { timeout = 4000, quiet = 200 } = {}) {
      idle()
      if (![timeout, quiet].every(n => Number.isSafeInteger(n) && n >= 0 && n <= 60000))
        throw RangeError('Invalid download observation window')
      active = { files: [], arrived: Promise.withResolvers() }
      try {
        await action()
        if (!active.files.length && timeout) {
          const alarm = setTimeout(active.arrived.resolve, timeout)
          try { await active.arrived.promise } finally { clearTimeout(alarm) }
        }
        await wait(quiet)
        const received = []
        for (const result of active.files) {
          const packet = await result
          if (packet.error) throw packet.error
          received.push(packet.value)
        }
        return received
      } finally {
        active = null
      }
    },
    close() {
      if (active) throw Error('Download observation has not finished')
      if (closed) return
      closed = true
      page.off('download', record)
      if (unexpected) throw Error('Out-of-step downloads: ' + unexpected)
    }
  }
}
