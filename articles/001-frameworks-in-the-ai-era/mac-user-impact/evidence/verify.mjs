import { historicalHash } from '../../archive-hashes.mjs'
import assert from 'node:assert/strict'
import { join, resolve } from 'node:path'
import { sha } from '../../mac-a-e/model.mjs'
import { json, text } from '../../mac-a-e/sources.mjs'
import { checkCalibration } from '../controls.mjs'
import { conditions, plan, profiles } from '../model.mjs'
import { chart, render, report } from '../report.mjs'

const root = resolve(import.meta.dirname, '..')
const file = (name) => join(import.meta.dirname, 'mac-user-impact-003', name)
const data = json(file('combined.json'))
const baseline = join(root, '../mac-a-e/evidence/mac-a-e-002/records.json')
const hash = (name) => historicalHash('mac-user-impact/' + name, sha(text(join(root, name))))
const files = ['protocol.md', 'runner.mjs', 'browser.mjs', 'observer.mjs', 'model.mjs', 'controls.mjs', 'report.mjs', 'test.mjs']
const [first, last] = data.locks
assert.equal(data.locks.length, 2)
assert.equal(first.host.chrome, '159.0.8154.59')
assert.deepEqual(last, { ...first, host: { ...first.host, chrome: '159.0.8154.108' } })
assert.equal(first.evidence, sha(text(baseline)))
assert.deepEqual(first.code, Object.fromEntries(files.map((name) => [name, hash(name)])))
assert.deepEqual(first.plan, plan())
assert.deepEqual(first.settings, Object.fromEntries(Object.keys(profiles).map((p) => [p, conditions(p)])))
assert.equal(data.script, hash('recovery/supplement.mjs'))
assert.equal(data.recovery.script, hash('recovery/continue.mjs'))
assert.equal(data.recovery.retained, 768)
assert.equal(data.recovery.excluded, 13)
assert.equal(data.recovery.restartBlock, 16)

const rows = []
assert.equal(data.sessions.length, 6)
for (const [i, session] of data.sessions.entries()) {
  assert.equal(session.index, i)
  assert.equal(session.chrome, (i === 5 ? last : first).host.chrome)
  checkCalibration(session.before)
  checkCalibration(session.after)
  assert.equal(session.blocks.length, 4)
  let previous = null
  for (const [k, block] of session.blocks.entries()) {
    assert.equal(block.index, 4 * i + k)
    assert.equal(block.start.power, first.host.power)
    assert.equal(block.end.power, first.host.power)
    assert.equal(block.rows.length, 12)
    for (const row of block.rows) {
      for (const arm of row.order) {
        for (const visit of 'HT') {
          const t = row[arm][visit].metrics.origin
          assert(previous === null ? t === 0 : t > previous && t < 86400000)
          previous = t
        }
      }
      rows.push(row)
    }
  }
}
const result = report(rows, json(baseline).projects)
const notice =
  '**Supplementary analysis.** Sessions 1–5 used Chrome 159.0.8154.59 and session 6 used 159.0.8154.108. We restarted session 5. The combined series departs from the single-version requirement in v0.1.\n\n'
assert.deepEqual(result, json(file('summary.json')))
assert.equal(notice + render(result), text(file('SUMMARY.md')))
assert.equal(chart(result), text(file('comparison.svg')))
console.log('Verified 12 calibrations, 1,152 visits, both Chrome versions and generated reports.')
