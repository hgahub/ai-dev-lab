// Synthetic data only. Do not import any executable worker or launch any process.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  checkHost,
  schedule,
  groups,
  suites,
  stats,
  contrast,
  inventory,
  packages,
  reconcile,
  sha,
  zip,
} from './model.mjs'
import { verify, chart, render, expectedSequence, validateControl } from './report.mjs'

const plan = schedule()
const fixture = Array.from({ length: 9 }, (_, i) => ({ title: 'Item ' + i, topic: 'Test' }))
function sample(stage) {
  const paths = ['/', '/a.js', '/a.js', '/b.css']
  if (stage !== 'A') paths.push('/catalog.json')
  const dist = {}
  const server = paths.map((path) => {
    const data = Buffer.from('fixture ' + path)
    const file = path === '/' ? 'index.html' : path.slice(1)
    const info = (dist[file] = { bytes: data.length, gzip: zip(data).length, sha256: sha(data) })
    return { path, status: 200, raw: info.bytes, gzip: info.gzip, sha256: info.sha256 }
  })
  const timing = server.map(({ path, gzip, raw }, i) => ({
    path,
    navigation: i === 0,
    sameOrigin: true,
    encodedBodySize: gzip,
    decodedBodySize: raw,
    transferSize: gzip + 300,
  }))
  const page = {
    server,
    timing,
    chrome: 'test',
    faults: [],
    titles: fixture.map((x) => x.title + x.topic),
    label: '9 notes',
  }
  return { page, dist }
}
function fakeSeries() {
  const controls = {},
    projects = {}
  const ok = { exit: 0 }
  for (const id of plan.controls)
    controls[id] = {
      build: ok,
      typecheck: ok,
      suites: {
        fix: { pass: false, reason: 'lost descending after reload' },
      },
    }
  for (const id of [...plan.main, ...plan.extra]) {
    const { page, dist } = sample(id[0])
    projects[id] = {
      dist,
      source: inventory({ 'index.html': '<p>', 'src/a.ts': 'a', 'package.json': '{}' }),
      dependencies: packages({}, {}),
      build: ok,
      typecheck: ok,
      loads: [page, page, page],
      suites: Object.fromEntries(
        suites(id[0]).map((s) => [s, { pass: true, chrome: 'test', checks: Array(groups[s]).fill('ok') }]),
      ),
    }
  }
  return {
    plan,
    finished: true,
    ready: true,
    controls,
    projects,
    env: { chrome: 'test' },
    sequence: expectedSequence(plan),
    blocks: plan.blocks.map((order) => ({
      order,
      samples: order.map((id) => ({
        id,
        exit: 0,
        ms: id.endsWith('R') ? 12 : 10,
        dist: structuredClone(projects[id].dist),
      })),
    })),
  }
}

test('22 candidates, balanced positions, transitions and pair orders', () => {
  assert.equal(new Set([...plan.main, ...plan.extra]).size, 22)
  const transitions = []
  for (const [i, b] of plan.blocks.entries()) {
    assert.equal(new Set(b).size, 10)
    const order = b.filter((_, k) => k % 2 === 0).map((id) => id[0])
    for (let k = 0; k < 5; k++) {
      assert.equal(b[k * 2][2], i % 2 ? 'R' : 'V')
      assert.equal(b[k * 2 + 1][0], order[k])
      if (k) transitions.push(order[k - 1] + order[k])
    }
  }
  assert.equal(new Set(transitions).size, 20)
  for (const p of transitions) assert.equal(transitions.filter((v) => v === p).length, 2)
  for (let i = 0; i < 10; i += 2)
    for (const stage of 'ABCDE') assert.equal(plan.blocks.filter((b) => b[i][0] === stage).length, 2)
  const steps = expectedSequence(plan)
  assert.equal(steps.filter(([s]) => s === 'load').length, 66)
  assert.equal(steps.filter(([s]) => s.startsWith('timed')).length, 100)
})
test('count HTML once, repeated script twice, data separately only after A', () => {
  for (const stage of ['A', 'E']) {
    const {
      page: { server, timing },
      dist,
    } = sample(stage)
    const { summary } = reconcile(stage, server, timing, dist)
    assert.equal(summary.html, dist['index.html'].gzip)
    assert.equal(summary.js, 2 * dist['a.js'].gzip)
    assert.equal(summary.json, stage === 'A' ? 0 : dist['catalog.json'].gzip)
    assert.equal(
      summary.encoded,
      server.reduce((s, x) => s + x.gzip, 0),
    )
  }
})
test('reject size mismatch, cache, missing document and wrong data delivery', () => {
  for (const change of [
    (p) => p.timing[0].encodedBodySize++,
    (p) => (p.timing[1].transferSize = 0),
    (p) => p.timing.shift(),
    (p) => (p.timing[0].navigation = false),
    (p) => (p.server[0].status = 404),
  ]) {
    const { page, dist } = sample('B')
    change(page)
    assert.throws(() => reconcile('B', page.server, page.timing, dist))
  }
  const { page, dist } = sample('A')
  assert.throws(() => reconcile('B', page.server, page.timing, dist))
})
test('line and byte counts exclude data and blank lines', () => {
  const counts = inventory({ 'src/app.tsx': 'á\n  \n// x', 'src/catalog.json': '[]', 'tsconfig.json': '{}' })
  assert.equal(counts.lineCounts.app, 2)
  assert.equal(counts.lineCounts.total, 3)
  assert.equal(counts.byteCounts.app, 10)
  assert.throws(() => inventory({ 'unexpected.bin': 'x' }))
})
test('nested copies are separate, unique packages deduplicate', () => {
  const result = packages(
    { dependencies: { lib: '1' } },
    {
      'node_modules/lib': { version: '1' },
      'node_modules/dev/node_modules/lib': { version: '1', dev: true },
    },
  )
  assert.equal(result.unique, 1)
  assert.equal(result.counts.runtimeDirect, 1)
  assert.equal(result.counts.devTransitive, 1)
})
test('even median, MAD and zero denominator', () => {
  assert.equal(stats([2, 4, 1, 7]).median, 3)
  assert.equal(stats([2, 4, 1, 7]).mad, 1.5)
  assert.equal(contrast(0, 5).percent, null)
})
test('full synthetic report with paired timings and alternatives', () => {
  const result = verify(fakeSeries(), fixture)
  assert.equal(result.builds.A.paired.median, 2)
  assert.equal(result.builds.A.firstV.n, 5)
  assert.equal(result.sensitivity.C.encoded.n, 3)
  assert.equal(result.increments.AB.encoded.gap, 0)
  assert.match(render(result), /E3R/)
  assert.equal(chart(result).match(/<circle /g).length, 50)
  assert.doesNotMatch(chart(result), /NaN|undefined/)
})
test('retain timeout and exclude failed functional pair', () => {
  const r = fakeSeries()
  r.blocks[0].samples[0] = { id: 'A1V', exit: null, timeout: true }
  r.projects.E1R.suites.E.pass = false
  const result = verify(r, fixture)
  assert.equal(result.builds.A.paired.n, 9)
  assert.equal(result.builds.A.gaps[0], null)
  assert.equal(result.pairs.E1, null)
  assert.equal(result.increments.DE, null)
  assert.equal(result.sensitivity.E.js.sameSign, null)
})
test('detect altered order, timing evidence, control or build', () => {
  for (const corrupt of [
    (r) => r.sequence.pop(),
    (r) => r.blocks[0].samples.reverse(),
    (r) => (r.blocks[1].samples[0].dist = {}),
    (r) => r.projects.C2V.loads[0].faults.push('error'),
    (r) => (r.controls.X1R.suites.fix.pass = true),
  ]) {
    const r = fakeSeries()
    corrupt(r)
    assert.throws(() => verify(r, fixture))
  }
  assert.throws(() =>
    validateControl({
      typecheck: { exit: 0 },
      build: { exit: 0 },
      suites: { fix: { pass: false, reason: 'unrelated' } },
    }),
  )
})

test('synthetic source archive preserves pair lineage and isolates the seeded fault', async () => {
  const { mkdtempSync, rmSync, writeFileSync } = await import('node:fs')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const { assemble, materialize, hashes } = await import('./sources.mjs')
  const dir = mkdtempSync(join(tmpdir(), 'ae-unit-'))
  try {
    const put = (name, object) => materialize(dir, { [name]: JSON.stringify(object) })
    const pilot = 'maintenance-pilot',
      follow = pilot + '/follow-up'
    const records = { baseline: {}, maintenance: {} }
    const manifests = { D: {}, E: {}, fix: {} }
    const c = {}
    materialize(dir, { 'protocol.md': '```json\n' + JSON.stringify(fixture) + '\n```' })
    put(follow + '/frozen.json', {})
    for (const name of ['vanilla-typescript', 'react-typescript']) {
      const common = {
        'index.html': 'fixture',
        'tsconfig.json': '{}',
        'package.json': '{}',
        'package-lock.json': '{}',
      }
      const a = { ...common, 'src/catalog.json': JSON.stringify(fixture) }
      let state = { ...common, 'public/catalog.json': JSON.stringify(fixture) }
      materialize(dir + '/baseline/' + name, a)
      materialize(dir + '/demos/' + name, state)
      records.baseline[name] = { sha256: hashes(a) }
      records.maintenance[name] = { sha256: hashes(state) }
      for (const phase of ['C', 'D', 'E', 'fix']) {
        const folder = phase === 'C' ? pilot : follow + '/' + phase
        if (phase === 'fix') state['src/io.ts'] = "params.get('order')"
        materialize(dir + '/' + folder + '/snapshots/' + name, state)
        const manifest = phase === 'C' ? c : manifests[phase]
        for (const [path, hash] of Object.entries(hashes(state))) {
          manifest[(phase === 'C' ? '' : phase + '/') + 'snapshots/' + name + '/' + path] = hash
        }
        if (phase === 'fix') break
        const update = { 'src/io.ts': "params.get('sort')", 'src/main.ts': phase }
        for (const n of [1, 2, 3]) {
          const path = folder + '/runs/pair' + n + '/' + name
          put(path + '/result.json', { status: 'returned' })
          materialize(dir + '/' + path + '/files', { ...update, 'src/main.ts': phase + n })
        }
        state = { ...state, ...update, 'src/main.ts': phase + 1 }
      }
    }
    for (const [k, projects] of Object.entries(records))
      put('evidence/' + k + '.json', { projects, hashes: {} })
    for (const phase of ['C', 'D', 'E', 'fix']) {
      const folder = phase === 'C' ? pilot : follow + '/' + phase
      const manifest = phase === 'C' ? c : { chosen: 'pair1', frozen: sha('{}'), hashes: manifests[phase] }
      put(folder + '/manifest.json', manifest)
      if (phase === 'fix') continue
      for (const name of Object.keys(records.baseline))
        for (const n of [1, 2, 3]) {
          const prefix = phase + '/runs/pair' + n + '/' + name + '/files/'
          put(folder + '/results/pair' + n + '-' + name + '.json', {
            pass: true,
            typecheck: 0,
            build: 0,
            manifest: sha(JSON.stringify(manifest)),
            regression: Array(14),
            checks: Array(7),
            overlay: {
              [prefix + 'src/io.ts']: sha("params.get('sort')"),
              [prefix + 'src/main.ts']: sha(phase + n),
            },
          })
        }
    }
    const { projects } = assemble(dir)
    assert.equal(Object.keys(projects).length, 24)
    assert.equal(projects.E3R['src/main.ts'], 'E3')
    assert.equal(projects.E1V['src/io.ts'], "params.get('sort')")
    assert.equal(projects.X1V['src/io.ts'], "params.get('order')")
    writeFileSync(dir + '/' + follow + '/D/runs/pair2/react-typescript/files/src/main.ts', 'wrong')
    assert.throws(() => assemble(dir))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('battery is allowed for controls only, measured environment remains frozen', () => {
  const battery = { power: 'Battery Power', energy: ['low'], node: '22' }
  const ac = { power: 'AC Power', energy: ['normal'], node: '22' }
  checkHost(battery, battery, 'preflight', false)
  checkHost(battery, ac, 'run', false)
  assert.throws(() => checkHost(battery, battery, 'run', false))
  assert.throws(() => checkHost(battery, { ...ac, node: '23' }, 'run', false))
  assert.throws(() => checkHost(ac, { ...ac, energy: ['low'] }, 'run', true))
})
