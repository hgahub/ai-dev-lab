import assert from 'node:assert/strict'
import { join } from 'node:path'
import { profiles, quantile as med, cache, plan } from './model.mjs'
import { launch, profile, asset, pair, fcp, deadline } from './browser.mjs'

const five = async (fn) => {
  const a = []
  for (let i = 0; i < 5; i++) a.push(await fn(i))
  return a
}
function calibrationPage() {
  async function request(n, post = false) {
    const t = performance.now()
    const r = await fetch('/' + n, post ? { method: 'POST', body: new Uint8Array(n) } : {})
    const body = await r.arrayBuffer()
    if (!r.ok || body.byteLength !== (post ? 0 : n)) throw Error('calibration payload')
    return performance.now() - t
  }
  function work() {
    let x = 1
    const t = performance.now()
    for (let i = 0; i < 50000000; i++) x = Math.imul(x ^ i, 16777619)
    return { x, ms: performance.now() - t }
  }
  return (async () => {
    // Keep CPU work contiguous so long network waits do not cool the CPU between samples.
    work()
    work()
    work()
    const samples = Array.from({ length: 5 }, work)
    await request(0)
    const rows = []
    for (let i = 0; i < 5; i++) {
      const wallLatency = await request(0)
      const entry = performance.getEntriesByName(location.origin + '/0', 'resource').at(-1)
      if (!entry || entry.requestStart <= 0 || entry.responseStart < entry.requestStart)
        throw Error('missing HTTP timing')
      const latency = entry.responseStart - entry.requestStart
      const cpu = samples[i]
      const down = await request(65536),
        large = await request(524288)
      const up = await request(65536, true),
        sent = await request(524288, true)
      await Promise.all([request(524288), request(524288)])
      const entries = performance.getEntriesByType('resource').slice(-2)
      rows.push({
        latency,
        wallLatency,
        cpu,
        down: (458752 / (large - down)) * 0.008,
        up: (458752 / (sent - up)) * 0.008,
        parallel:
          (1048576 * 0.008) /
          (Math.max(...entries.map((e) => e.responseEnd)) - Math.min(...entries.map((e) => e.responseStart))),
      })
    }
    return rows
  })()
}
export function checkCalibration(all) {
  const metric = (p, key) => med(all[p].map((x) => x[key]))
  const cpu = (p) => med(all[p].map((x) => x.cpu.ms))
  for (const [p, [down, up, latency]] of Object.entries(profiles)) {
    assert.equal(all[p].length, 5)
    assert(all[p].every((r) => r.cpu.x === all.base[0].cpu.x))
    assert(
      Math.abs(metric(p, 'latency') - metric('base', 'latency') - latency) <= Math.max(5, latency * 0.2),
      p + ' RTT',
    )
    for (const [k, v] of Object.entries({ up, down, parallel: down }))
      assert(Math.abs(metric(p, k) / v - 1) <= 0.2, p + ' ' + k)
    const ratio = cpu(p[0] + '4') / cpu(p[0] + '1')
    assert(ratio >= 3 && ratio <= 5, p + ' CPU')
  }
}
export async function calibrate(env) {
  const all = {}
  Object.assign(env.http, {
    calibration: true,
    noStore: true,
    files: { '/': asset('<!doctype html><link rel="icon" href="data:,"><title>Calibration</title>', 'text/html') },
    log: [],
  })
  for (const p of [null, ...Object.keys(profiles)]) {
    all[p ?? 'base'] = await profile(env, (dir) =>
      launch(env, dir, p, async (page) => {
        await page.goto(env.http.origin)
        return deadline(() => page.evaluate(calibrationPage), 180000)
      }),
    )
  }
  env.record({ calibration: all })
  checkCalibration(all)
  return all
}
function synthetic(notes, mode) {
  const html =
    '<!doctype html><link rel="icon" href="data:,"><link rel="stylesheet" href="/assets/test.css"><input type="search"><select><option value="">All</option></select><p role="status"></p><ul aria-label="Notes"></ul><script defer src="/assets/test.js"></script>'
  const js =
    'const mode=' +
    JSON.stringify(mode) +
    ';(' +
    function () {
      const field = document.querySelector('input'),
        ul = document.querySelector('ul'),
        status = document.querySelector('p')
      fetch('/catalog.json')
        .then((r) => r.json())
        .then((notes) => {
          function draw(items) {
            ul.replaceChildren(
              ...items.map((n) => {
                const el = document.createElement('li')
                el.textContent = n.title + n.topic
                return el
              }),
            )
            status.textContent = items.length === 1 ? '1 note' : '9 notes'
          }
          field.oninput = () => {
            if (mode === 'dead') return
            const show = () => draw([notes[mode === 'wrong' ? 0 : 8]])
            if (mode === 'lateResult') setTimeout(show, 500)
            else show()
            if (mode === 'unstable') setTimeout(() => draw(notes), 500)
          }
          if (mode === 'lateList') setTimeout(() => draw(notes), 500)
          else draw(notes)
        })
    }.toString() +
    ')()'
  return {
    '/': asset(html, 'text/html'),
    '/assets/test.css': asset('li{display:block}', 'text/css'),
    '/assets/test.js': asset(js, 'text/javascript'),
    '/catalog.json': asset(JSON.stringify(notes), 'application/json'),
  }
}
export async function cacheControls(env, full = false) {
  const times = {}
  for (const p of full ? Object.keys(profiles) : ['K4']) {
    times[p] = []
    for (let i = 0; i < (full ? 5 : 1); i++) {
      const { H, T } = await pair(env, 'A-test', p, { files: synthetic(env.notes, 'ok') })
      assert(!H.error && !T.error && !H.audit.mismatch.length && !T.audit.mismatch.length)
      const t = T.timing.find((e) => e.path.endsWith('.js'))
      times[p].push(t.end - t.start)
      assert.equal(cache([t.path], { ...T, network: [] })[t.path], 'unknown')
    }
  }
  if (full)
    for (const cpu of ['1', '4']) assert(Math.abs(med(times['G' + cpu]) - med(times['K' + cpu])) <= 20)
  const negative = await pair(env, 'A-test', 'K4', { files: synthetic(env.notes, 'ok'), noStore: true })
  for (const r of Object.values(negative))
    assert(!r.error && Object.values(r.audit.kinds).every((k) => k === '200'))
  assert.equal(negative.T.audit.mismatch.length, 4)
  return times
}
export async function controls(env) {
  const result = {
    calibration: await calibrate(env),
    cache: await cacheControls(env, true),
    timing: [],
    observer: {},
    trial: [],
  }
  const run = async (mode) =>
    (await pair(env, 'A-test', 'G1', { files: synthetic(env.notes, mode), single: true })).H
  for (const mode of ['dead', 'wrong', 'unstable']) {
    const r = await run(mode)
    assert(r.metrics.list > 0 && r.error === (mode === 'unstable' ? 'unstable' : 'result-timeout'), mode)
  }
  result.timing = await five(async () => {
    const [a, b, c] = await (async () => [await run('ok'), await run('lateList'), await run('lateResult')])()
    assert(!a.error && !b.error && !c.error)
    return [
      b.metrics.list - a.metrics.list,
      c.metrics.result - c.metrics.key - (a.metrics.result - a.metrics.key),
    ]
  })
  for (const i of [0, 1]) assert(Math.abs(med(result.timing.map((r) => r[i])) - 500) <= 50)
  for (const p of ['G1', 'K4'])
    for (const id of ['E1V', 'E1R']) {
      const values = await five(async (i) => {
        const a = await fcp(env, id, p, !!(i % 2)),
          b = await fcp(env, id, p, !(i % 2))
        return i % 2 ? b - a : a - b
      })
      env.record({ observer: id + p, values })
      result.observer[id + p] = values
      assert(Math.abs(med(values)) <= 20, id + p + ' FCP')
    }
  for (const { cell, order } of plan()[0])
    for (const arm of order) {
      const id = cell[0] + '1' + arm
      const { H, T } = await pair(env, id, cell.slice(1), { prefix: join(env.dir, id + cell) })
      assert(!H.error && !T.error && !H.audit.mismatch.length && !T.audit.mismatch.length)
      assert.equal(
        H.audit.bytes,
        env.reference[id].loads[0].server.reduce((a, x) => a + x.gzip, 0),
      )
      result.trial.push(id + cell)
    }
  return result
}
