// Historical records retain the hashes from the measurement revision.
// Only the exact reviewed English files can represent those originals during replay.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const pairs = JSON.parse(readFileSync(new URL('./archive-hashes.json', import.meta.url))).files
const digest = value => createHash('sha256').update(value).digest('hex')

export function historicalHash(path, current) {
  const pair = pairs[path]
  if (!pair) return current
  assert.equal(current, pair.english, path + ' changed since translation')
  return pair.original
}

export function historicalCode(folder, current) {
  return Object.fromEntries(Object.entries(current).map(([name, hash]) =>
    [name, historicalHash(folder + '/' + name, hash)]))
}

export function checkReport(path, actual, generated) {
  if (actual === generated) return
  const pair = pairs[path]
  assert.equal(digest(actual), pair.original, path)
  assert.equal(digest(generated), pair.english, path)
}
