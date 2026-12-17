import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'

export const revision = '5427a121340aac5f342798561ac55dff1b3a8ad6'
export const stages = [...'ABCDE']
export const arms = { V: 'vanilla-typescript', R: 'react-typescript' }
export const groups = { A: 8, B: 14, C: 7, D: 4, E: 5, fix: 3 }
export const suites = (s) =>
  ({ A: ['A'], B: ['B'], C: ['B', 'C'], D: ['B', 'C', 'D'], E: ['B', 'C', 'D', 'E', 'fix'], X: ['fix'] })[s]
export const sha = (data) => createHash('sha256').update(data).digest('hex')
export const zip = (data) => gzipSync(data, { level: 6 })

export function schedule() {
  const first = ['ABECD', 'BCADE', 'CDBEA', 'DECAB', 'EADBC']
  const order = [...first, ...first.map((s) => [...s].reverse().join(''))]
  const pair = (stage, n, reverse) => [...(reverse ? 'RV' : 'VR')].map((arm) => stage + n + arm)
  const blocks = order.map((s, i) => [...s].flatMap((stage) => pair(stage, 1, i % 2 === 1)))
  const extra = [...'CDE'].flatMap((s) => [...pair(s, 2, true), ...pair(s, 3, false)])
  return { controls: ['X1V', 'X1R'], main: blocks[0], blocks, extra }
}

export function inventory(files) {
  const lines = {},
    bytes = {}
  for (const [name, text] of Object.entries(files)) {
    if (['package-lock.json', 'README.md', 'src/catalog.json', 'public/catalog.json'].includes(name)) continue
    const category = ['package.json', 'tsconfig.json'].includes(name)
      ? 'config'
      : name === 'index.html'
        ? 'html'
        : /^src\/[\w-]+\.tsx?$/.test(name)
          ? 'ts'
          : /^src\/[\w-]+\.css$/.test(name)
            ? 'css'
            : null
    assert(category, 'unclassified source: ' + name)
    lines[name] = { category, count: text.split('\n').filter((l) => l.trim()).length }
    bytes[name] = Buffer.byteLength(text)
  }
  function totals(value) {
    const t = { html: 0, ts: 0, css: 0, config: 0 }
    for (const [name, item] of Object.entries(lines)) t[item.category] += value(name, item)
    t.app = t.html + t.ts + t.css
    t.total = t.app + t.config
    return t
  }
  return {
    lines,
    bytes,
    lineCounts: totals((_, item) => item.count),
    byteCounts: totals((name) => bytes[name]),
  }
}

export function packages(pkg, installed) {
  const locations = { runtimeDirect: [], runtimeTransitive: [], devDirect: [], devTransitive: [] }
  const unique = new Set()
  for (const path of Object.keys(installed).sort()) {
    if (!path) continue
    const { dev, version } = installed[path]
    const name = path.split('node_modules/').at(-1)
    const direct =
      path === 'node_modules/' + name &&
      Object.hasOwn((dev ? pkg.devDependencies : pkg.dependencies) ?? {}, name)
    locations[(dev ? 'dev' : 'runtime') + (direct ? 'Direct' : 'Transitive')].push({ path, name, version })
    unique.add(name + '@' + version)
  }
  return {
    locations,
    unique: unique.size,
    counts: Object.fromEntries(Object.entries(locations).map(([k, v]) => [k, v.length])),
  }
}

// Match occurrences, including duplicate URLs. Navigation is absent from resource entries.
export function reconcile(stage, server, timing, dist) {
  assert.equal(server.length, timing.length, 'request count')
  assert.equal(timing.filter((t) => t.navigation).length, 1)
  assert.equal(timing[0].navigation, true)
  assert.equal(timing[0].path, '/')
  const pending = [...server]
  const summary = {
    html: 0,
    js: 0,
    css: 0,
    json: 0,
    other: 0,
    encoded: 0,
    decoded: 0,
    requests: server.length,
  }
  let transfer = 0
  for (const t of timing) {
    const index = pending.findIndex((x) => x.path === t.path)
    assert(index >= 0, 'unmatched resource')
    const [s] = pending.splice(index, 1)
    const name = s.path === '/' ? 'index.html' : s.path.slice(1)
    assert.equal(s.status, 200)
    assert.equal(s.sha256, dist[name].sha256)
    assert.equal(s.raw, dist[name].bytes)
    assert.equal(s.gzip, dist[name].gzip)
    assert.equal(s.gzip, t.encodedBodySize)
    assert.equal(s.raw, t.decodedBodySize)
    assert(t.transferSize > 0, 'cache or missing transfer size')
    const ext = name.split('.').at(-1)
    summary[['html', 'js', 'css', 'json'].includes(ext) ? ext : 'other'] += s.gzip
    summary.encoded += s.gzip
    summary.decoded += s.raw
    transfer += t.transferSize
  }
  assert(summary.js > 0 && summary.html > 0)
  assert.equal(
    server.some((s) => s.path === '/catalog.json'),
    stage !== 'A',
  )
  return { summary, transfer, paths: server.map((s) => s.path).sort() }
}

export function median(values) {
  assert(values.length && values.every(Number.isFinite))
  const v = values.toSorted((a, b) => a - b)
  return (v[Math.floor((v.length - 1) / 2)] + v[Math.floor(v.length / 2)]) / 2
}
export function stats(values) {
  if (!values.length) return { n: 0, values }
  const m = median(values)
  return {
    n: values.length,
    values,
    median: m,
    min: Math.min(...values),
    max: Math.max(...values),
    mad: median(values.map((v) => Math.abs(v - m))),
  }
}
export function contrast(v, r) {
  return { V: v, R: r, gap: r - v, percent: v > 0 ? (100 * (r - v)) / v : null }
}

// A functional control may run on battery. Freeze the AC profile for timed blocks.
export function checkHost(reference, current, action, started) {
  if (action === 'run') assert(current.power.includes('AC Power'), 'connect AC power')
  if (started) assert.deepEqual(current, reference)
  else assert.deepEqual(current, { ...reference, power: current.power, energy: current.energy })
}
