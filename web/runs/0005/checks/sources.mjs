import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { sides } from './facts.mjs'

// A paired rerun reads only the paired copies, even when the maker directories
// still exist. The renderer of the official views has no paired write mode.
export function sources(input) {
  const paired = input.includes('--paired')
  const args = input.filter(v=>v!=='--paired')
  assert.equal(input.length-args.length,paired?1:0)
  return {
    root:fileURLToPath(new URL(paired ? '../pair/' : '../', import.meta.url)),
    labels:paired ? ['A','B'] : sides,
    args
  }
}
