import assert from 'node:assert/strict'
export const profiles = {
  G1: [40, 10, 20, 1],
  K4: [1.6, 0.75, 150, 4],
  G4: [40, 10, 20, 4],
  K1: [1.6, 0.75, 150, 1],
}
export const cells = [...['G1', 'K4'].flatMap((p) => [...'ABCDE'].map((s) => s + p)), 'EG4', 'EK1']
export const plan = () =>
  Array.from({ length: 24 }, (_, block) =>
    [0, 1, 11, 2, 10, 3, 9, 4, 8, 5, 7, 6].map((x, pos) => {
      const c = (x + block) % 12,
        cell = cells[c]
      return {
        session: Math.floor(block / 4),
        block,
        pos,
        cell,
        order: ((block % 12) + c + Math.floor(block / 12)) % 2 ? 'RV' : 'VR',
      }
    }),
  )
export function conditions(p) {
  const [down, up, latency, rate] = profiles[p]
  return {
    rate,
    network: { offline: false, latency, downloadThroughput: down * 125000, uploadThroughput: up * 125000 },
  }
}
export function cache(paths, log) {
  return Object.fromEntries(
    paths.map((path) => {
      const hits = log.server.filter((r) => r.path === path),
        wire = log.network.filter((r) => r.path === path),
        entries = log.timing.filter((r) => r.path === path)
      let kind = 'unknown'
      if (entries.length === 1 && wire.length === 1 && wire[0].done) {
        if (hits.length === 1 && hits[0].status === 200) kind = '200'
        if (hits.length === 1 && hits[0].status === 304 && hits[0].conditional && hits[0].bytes === 0)
          kind = '304'
        if (!hits.length && wire[0].cached && entries[0].decoded > 0) kind = 'local'
      }
      return [path, kind]
    }),
  )
}
export const expected = (path, visit) =>
  visit === 'H' ? '200' : path.startsWith('/assets/') ? 'local' : '304'
export function inspect(row, paths, visit) {
  const kinds = cache(paths, row)
  const mismatch = paths.filter((path) => kinds[path] !== expected(path, visit))
  const bytes = row.server.reduce((n, r) => n + r.bytes, 0)
  const transfer = row.timing.reduce((n, r) => n + r.transfer, 0)
  const m = row.metrics
  assert(
    row.error === null ||
      [
        'input-error',
        'input',
        'application',
        'request',
        'unstable',
        'url',
        'unresponsive',
        'list-timeout',
        'result-timeout',
      ].includes(row.error),
  )
  if (!row.error) {
    assert(m.nav === 'navigate' && m.persisted === false && m.urlOK)
    for (const k of ['pointer', 'key', 'input']) assert(m[k + 'Handled'] >= m[k], 'invalid timestamp base')
    assert(m && m.list <= 15000 && m.result <= 20000 && m.focus && m.trusted && m.stable)
    const times = [0, m.listFirst, m.list, m.pointer, m.key, m.input, m.resultFirst, m.result]
    assert(
      times.every((t, i) => Number.isFinite(t) && (!i || t >= times[i - 1])),
      'invalid event sequence',
    )
  }
  return { kinds, mismatch, bytes, transfer }
}
export function quantile(values, p = 0.5) {
  if (!values.length) return null
  const a = [...values].sort((a, b) => a - b),
    i = (a.length - 1) * p,
    j = Math.floor(i)
  return a[j] + (a[Math.ceil(i)] - a[j]) * (i - j)
}
export const stats = (a) => ({
  n: a.length,
  min: quantile(a, 0),
  q1: quantile(a, 0.25),
  median: quantile(a),
  q3: quantile(a, 0.75),
  max: quantile(a, 1),
  positive: a.filter((x) => x > 0).length,
  zero: a.filter((x) => x === 0).length,
  negative: a.filter((x) => x < 0).length,
})
