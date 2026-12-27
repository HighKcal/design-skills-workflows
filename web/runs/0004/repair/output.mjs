import assert from 'node:assert/strict'
import { outputFolder } from '../../../research/browser.mjs'

const directory = process.argv[2]
assert.match(directory ?? '', /^work\/0004\/repair-[A-Za-z0-9]+$/, 'Use a fresh work/0004/repair-… directory')
export const results = await outputFolder(directory) + '/'
