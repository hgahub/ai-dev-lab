import { historicalHash } from '../archive-hashes.mjs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { arms, inventory, revision, sha } from './model.mjs'
import { assemble, hashes, json, text } from './sources.mjs'
import { chart, render, verify } from './report.mjs'

const here = import.meta.dirname
const dir = join(here, 'evidence/mac-a-e-002')
const records = json(join(dir, 'records.json'))
assert.equal(records.revision, revision)
const files = [
  'protocol.md', 'model.mjs', 'runner.mjs', 'sources.mjs',
  'browser.mjs', 'timed.mjs', 'report.mjs', 'test.mjs',
]
assert.deepEqual(records.code, Object.fromEntries(files.map((f) => [f, historicalHash('mac-a-e/' + f, sha(text(join(here, f))))])))

const root = mkdtempSync(join(tmpdir(), 'mac-a-e-'))
try {
  const ref = revision + ':articles/001-frameworks-in-the-ai-era'
  const input = execFileSync('git', ['archive', '--format=tar', ref], { cwd: join(here, '../../..'), maxBuffer: 64 * 1024 ** 2 })
  execFileSync('tar', ['-xf', '-', '-C', root], { input })
  const { projects, fixture } = assemble(root)
  assert.deepEqual(records.inputs, Object.fromEntries(Object.entries(projects).map(([id, src]) => [id, hashes(src)])))
  for (const [id, src] of Object.entries(projects)) {
    const row = records.projects[id] ?? records.controls[id]
    assert.deepEqual(row.source, inventory(src), id)
  }
  for (const [stage, name] of [['A', 'baseline'], ['B', 'maintenance']]) {
    const original = json(join(root, 'evidence', name + '.json')).projects
    for (const [arm, project] of Object.entries(arms))
      assert.equal(records.windows[stage][arm], original[project].browser.gzipBytes)
  }
  const result = verify(records, fixture)
  assert.deepEqual(result, json(join(dir, 'summary.json')))
  assert.equal(render(result), text(join(dir, 'SUMMARY.md')))
  assert.equal(chart(result), text(join(dir, 'comparison.svg')))
  console.log('Verified mac-a-e-002 inputs, runner, recorded observations and generated reports.')
} finally {
  rmSync(root, { recursive: true, force: true })
}
