import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..')
const read = file => readFileSync(join(root, file), 'utf8').replaceAll('\r\n', '\n')
const load = file => JSON.parse(read(file))
const verify = (dir, hashes) => {
  for (const [file, expected] of Object.entries(hashes)) {
    const text = read(join(dir, file))
    assert.equal(createHash('sha256').update(text).digest('hex'), expected, file)
  }
}

for (const phase of ['baseline', 'maintenance']) {
  const report = load('evidence/' + phase + '.json')
  const dir = phase === 'baseline' ? 'baseline' : 'demos'
  assert.equal(report.phase, phase)
  assert.equal(report.order.length, 12)
  verify('', report.hashes)
  for (const [name, data] of Object.entries(report.projects)) {
    verify(join(dir, name), data.sha256)
    assert.equal(data.typecheck.exit, 0)
    assert.equal(data.warmup.exit, 0)
    assert.equal(data.builds.length, 6)
    assert(data.builds.every(b => b.exit === 0 && b.ms > 0))
    const times = data.builds.map(b => b.ms).sort((a, b) => a - b)
    assert.equal(data.medianMs, +((times[2] + times[3]) / 2).toFixed(2))
    assert.equal(data.browser.checks.length, phase === 'baseline' ? 8 : 14)
    // Resource Timing covers the initial page. The server sees all later test navigations too.
    const initial = data.browser.scripts.map(s => ({
      path: s.path, gzip: s.encodedBodySize, raw: s.decodedBodySize
    }))
    assert.equal(data.browser.gzipBytes, initial.reduce((n, file) => n + file.gzip, 0))
    assert.deepEqual(data.browser.sent, Array(phase === 'baseline' ? 1 : 6).fill(initial).flat())
    if (process.argv.includes('--replay')) {
      const current = load('.replay/' + phase + '.json').projects[name]
      for (const key of ['sha256', 'lines', 'browser', 'dependencies']) {
        assert.deepEqual(current[key], data[key], name + ' ' + phase + ' ' + key)
      }
    }
    console.log(phase, name, 'OK')
  }
}
const preview = load('evidence/preview.json')
assert.equal(preview.runs.length, 4)
assert(preview.runs.every(r => r.status === 200 && r.afterReset === 9))
if (process.argv.includes('--replay')) assert.deepEqual(load('.replay/preview.json').runs, preview.runs)
console.log('Preview OK')
