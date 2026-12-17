import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cache, cells, conditions, inspect, plan, profiles, stats } from './model.mjs'
import { chart, interval, report, render } from './report.mjs'
import { checkCalibration } from './controls.mjs'

test('24 balanced blocks, 1152 visits, each transition twice', () => {
  const schedule = plan()
  assert.equal(schedule.flat().length * 4, 1152)
  for (const cell of cells) {
    const rows = schedule.flat().filter((x) => x.cell === cell)
    assert.equal(rows.filter((x) => x.order === 'VR').length, 12)
    for (let i = 0; i < 12; i++) assert.equal(rows.filter((x) => x.pos === i).length, 2)
    for (const other of cells)
      if (other !== cell)
        assert.equal(
          schedule.filter((b) => b.some((x, i) => x.cell === cell && b[i + 1]?.cell === other)).length,
          2,
        )
  }
})
test('decimal rates and CPU', () => {
  assert.deepEqual(conditions('K4'), {
    rate: 4,
    network: { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 93750 },
  })
})
test('calibration refuses missing throttling', () => {
  const all = {}
  for (const [p, [down, up, latency, rate]] of Object.entries({ ...profiles, base: [0, 0, 0, 1] }))
    all[p] = Array.from({ length: 5 }, () => ({ down, up, latency, parallel: down, cpu: { x: 1, ms: rate } }))
  checkCalibration(all)
  for (const r of all.K4) r.up = 100
  assert.throws(() => checkCalibration(all))
})
const paths = ['/', '/assets/x.js']
const cold = paths.map((path) => ({ path, bytes: 15, conditional: false, status: 200 }))
const reference = {}
function sample() {
  return plan()
    .flat()
    .map((meta) => {
      const pair = { ...meta }
      for (const a of 'VR') {
        const id = meta.cell[0] + '1' + a
        reference[id] = { loads: [{ server: paths.map((path) => ({ path, gzip: 15 })) }] }
        pair[a] = {}
        for (const visit of 'HT') {
          const h = visit === 'H',
            r = (pair[a][visit] = {
              id,
              profile: meta.cell.slice(1),
              visit,
              identity: meta.block + '-' + meta.pos + '-' + a,
              gap: h ? null : 5000,
              error: null,
              server: h ? cold : [{ path: '/', conditional: true, status: 304, bytes: 0 }],
              network: paths.map((path) => ({ path, cached: !h && path !== '/', done: true })),
              timing: paths.map((path) => ({ path, decoded: 20, transfer: h ? 315 : 0 })),
              metrics: {
                origin: h ? 1 : 20000,
                nav: 'navigate',
                persisted: false,
                urlOK: true,
                frames: [16],
                listFirst: 10,
                list: 30,
                pointer: 31,
                pointerHandled: 31,
                keyHandled: 33,
                inputHandled: 34,
                key: 33,
                input: 34,
                resultFirst: 50,
                result: 70 + (a === 'R' ? (h ? 8 : 2) : 0),
                focus: true,
                trusted: true,
                stable: true,
              },
            })
          r.audit = inspect(r, paths, visit)
        }
      }
      return pair
    })
}
test('304 and local require independent evidence', () => {
  const t = sample()[0].R.T
  assert.deepEqual(t.audit.kinds, { '/': '304', '/assets/x.js': 'local' })
  t.network[1].cached = false
  assert.equal(cache(paths, t)[paths[1]], 'unknown')
  t.server[0].conditional = false
  assert.equal(cache(paths, t)['/'], 'unknown')
})
test('warm misses retained', () => {
  const t = sample()[0].V.T
  t.server = cold
  assert.deepEqual(inspect(t, paths, 'T').mismatch, paths)
})
test('synthetic full archive yields paired changes, chart and intervals', () => {
  const result = report(sample(), reference)
  assert.equal(result.cells.EK4.D.summary.median, -6)
  assert.deepEqual(result.cells.EK4.D.ci, [-6, -6])
  assert.equal(result.cells.EK4.H.times.consistent, true)
  assert.equal(result.profiles.T.interaction.median, 0)
  assert.match(render(result), /EK4/)
  assert.doesNotMatch(chart(result), /NaN|undefined/)
})
test('failure is counted and never imputed in primary times', () => {
  const rows = sample(),
    r = rows.find((x) => x.cell === 'EK4')
  r.R.T.error = 'unstable'
  const out = report(rows, reference).cells.EK4
  assert.equal(out.T.counts.onlyV, 1)
  assert.equal(out.T.penalty.summary.n, 24)
  assert.equal(out.D.summary.n, 23)
  assert.equal(out.D.ci, null)
})
test('reject omitted, swapped, duplicated, changed, impossible records', () => {
  const rows = sample()
  assert.throws(() => report(rows.slice(1), reference))
  for (const change of [
    (r) => (r.V.T = r.V.H),
    (r) => (r.V = r.R),
    (r) => (r.R.T.metrics.key = 2),
    (r) => (r.V.H.audit.bytes = 0),
    (r) => (r.V.H.identity = 'other'),
  ]) {
    const first = structuredClone(rows[0])
    change(first)
    assert.throws(() => report([first, ...rows.slice(1)], reference))
  }
})
test('quantile interpolation and reproducible resampling', () => {
  assert.equal(stats([1, 4, 2, 3]).q1, 1.75)
  const rows = Array.from({ length: 24 }, (_, block) => ({ session: Math.floor(block / 4), delta: block }))
  assert.deepEqual(interval(rows), interval(rows))
})
test('no mode or missing permission fails before host checks', () => {
  for (const args of [[], ['run', 'unused'], ['preflight', 'unused', '--allow-measurement']]) {
    const result = spawnSync(process.execPath, ['runner.mjs', ...args], {
      cwd: import.meta.dirname,
      encoding: 'utf8',
    })
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, /plan \| verify DIR/)
  }
})

import vm from 'node:vm'
import { observe } from './observer.mjs'

// A deterministic fake DOM and explicit frame clock. No server, browser, or actual timers.
function scenario(mode) {
  const notes = Array.from({ length: 9 }, (_, i) => ({ title: 'Title' + i, topic: 'Land' }))
  const events = {},
    queue = []
  let t = 0,
    ready = 0,
    done = 0,
    changed
  const element = (x, textContent) => ({
    textContent,
    checkVisibility: () => true,
    getBoundingClientRect: () => ({ x, y: 1, width: 2, height: 2 }),
    contains: (other) => other === x,
  })
  const field = { ...element(1), value: '' },
    status = element(2, '9 notes')
  let rows = notes.map((n) => element(3, n.title + n.topic))
  const document = {
    activeElement: field,
    visibilityState: 'visible',
    hasFocus: () => true,
    styleSheets: [{}],
    elementFromPoint: (x) => x - 1,
    querySelector: (k) => (k === 'select' ? { value: '' } : k.includes('search') ? field : status),
    querySelectorAll: (k) => (k.includes('alert') ? [{ checkVisibility: () => false }] : rows),
  }
  const context = {
    window: { __ready: () => ready++, __done: () => done++ },
    notes,
    document,
    innerWidth: 100,
    innerHeight: 100,
    performance: { now: () => t, getEntriesByType: () => [{ type: 'navigate' }] },
    PerformanceObserver: class {
      observe() {}
    },
    MutationObserver: class {
      constructor(cb) {
        changed = cb
      }
      observe() {}
    },
    setTimeout: () => {},
    addEventListener: (k, fn) => (events[k] ??= []).push(fn),
    requestAnimationFrame: (cb) => queue.push(cb),
  }
  vm.runInNewContext('(' + observe.toString() + ')({notes,stage:"A"})', context)
  const frame = () => {
    t += 16
    queue.shift()()
  }
  frame()
  assert.equal(ready, 0)
  frame()
  assert.equal(ready, 1)
  for (const name of ['pointerdown', 'keydown', 'input'])
    for (const fn of events[name]) fn({ timeStamp: t, isTrusted: true, target: field, key: 'm' })
  field.value = 'm'
  status.textContent = '1 note'
  rows = [rows[mode === 'wrong' ? 0 : 8]]
  changed()
  frame()
  assert.equal(done, 0)
  frame()
  if (mode === 'unstable') {
    rows = []
    changed()
    frame()
  }
  return { done, metrics: context.window.__snapshot() }
}
test('observer requires two matching frames and ignores invisible alerts', () => {
  const r = scenario('ok')
  assert.equal(r.done, 1)
  assert.equal(r.metrics.list, 32)
  assert.equal(r.metrics.result, 64)
  assert(r.metrics.stable && r.metrics.focus && r.metrics.trusted)
})
test('right count with wrong title fails, transient result is unstable', () => {
  assert.equal(scenario('wrong').done, 0)
  assert.equal(scenario('unstable').metrics.stable, false)
})
