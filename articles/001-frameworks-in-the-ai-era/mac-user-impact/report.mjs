import assert from 'node:assert/strict'
import { plan, cells, stats, quantile as med, inspect } from './model.mjs'

// PCG XSL RR 128/64, fixed stream 1, rejection sampling for six clusters.
export function generator(seed = 20261217n) {
  let state = 0n
  function next() {
    state = BigInt.asUintN(128, state * 47026247687942121848144207491837523525n + 3n)
    const rotation = state >> 122n,
      x = BigInt.asUintN(64, state ^ (state >> 64n))
    return BigInt.asUintN(64, (x >> rotation) | (x << (64n - rotation)))
  }
  next()
  state += seed
  next()
  return () => {
    let x
    do {
      x = next()
    } while (x < 4n)
    return Number(x % 6n)
  }
}
export function interval(rows) {
  if (rows.length !== 24) return null
  const groups = Array.from({ length: 6 }, (_, i) => rows.filter((r) => r.session === i).map((r) => r.delta))
  assert(groups.every((g) => g.length === 4))
  const pick = generator(),
    samples = Array.from({ length: 10000 }, () => med(Array.from({ length: 6 }, () => groups[pick()]).flat()))
  return [med(samples, 0.025), med(samples, 0.975)]
}
function describe(rows, primary = false) {
  const select = (fn) => stats(rows.filter(fn).map((r) => r.delta))
  const summary = select(() => true),
    ci = primary ? interval(rows) : null
  const order = ['VR', 'RV'].map((o) => select((r) => r.order === o))
  const sessions = Array.from({ length: 6 }, (_, i) => select((r) => r.session === i))
  const omit = sessions.map((_, i) => select((r) => r.session !== i))
  const consistent =
    !!ci && [...ci, ...[...omit, ...order].map((x) => x.median)].every((x) => x * summary.median > 0)
  return {
    summary,
    ci,
    consistent,
    order,
    sessions,
    omit,
    cycles: [select((r) => r.block < 12), select((r) => r.block >= 12)],
    cache: select((r) => r.clean),
    points: rows,
  }
}
const measures = {
  total: (r) => r.metrics.result,
  list: (r) => r.metrics.list,
  driver: (r) => r.metrics.pointer - r.metrics.list,
  focus: (r) => r.metrics.key - r.metrics.pointer,
  response: (r) => r.metrics.result - r.metrics.key,
  fcp: (r) => r.metrics.fcp,
  lcp: (r) => r.metrics.lcp?.time,
  ttfb: (r) => r.metrics.ttfb,
  bytes: (r) => r.audit.bytes,
  transfer: (r) => r.audit.transfer,
  frame: (r) => med(r.metrics.frames),
}
function contrast(rows, fn, primary = false) {
  return describe(
    rows.flatMap((r) => {
      const delta = fn(r)
      return Number.isFinite(delta)
        ? [{ block: r.block, session: r.session, order: r.order, clean: r.clean, delta }]
        : []
    }),
    primary,
  )
}
export function report(data, reference) {
  assert.deepEqual(
    data.map(({ V, R, ...meta }) => meta),
    plan().flat(),
  )
  const output = { cells: {}, profiles: {} }
  for (const cell of cells) {
    const group = data.filter((r) => r.cell === cell),
      out = (output.cells[cell] = {})
    const primary = cell === 'EK4'
    const pairs = group.map((row) => {
      const r = { ...row, clean: true }
      for (const arm of 'VR') {
        const paths = reference[cell[0] + '1' + arm].loads[0].server.map((x) => x.path)
        for (const visit of 'HT') {
          const x = r[arm][visit]
          assert(x && Object.hasOwn(x, 'error'))
          assert.equal(x.identity, row.block + '-' + row.pos + '-' + arm)
          assert.equal(x.id, cell[0] + '1' + arm)
          assert.equal(x.profile, cell.slice(1))
          assert.equal(x.visit, visit)
          const known = reference[x.id].loads[0].server
          for (const hit of x.server) {
            const asset = known.find((k) => k.path === hit.path)
            assert(asset && [200, 304].includes(hit.status))
            assert.equal(hit.bytes, hit.status === 200 ? asset.gzip : 0)
          }
          assert(
            x.timing.every((t) => paths.includes(t.path)) && x.network.every((t) => paths.includes(t.path)),
          )
          if (visit === 'T') assert(x.metrics.origin > r[arm].H.metrics.origin)

          assert.deepEqual(inspect(x, paths, visit), x.audit)
          assert(visit === 'H' ? x.gap === null : x.gap >= 5000 - 2)
          if (x.audit.mismatch.length) r.clean = false
        }
      }
      return r
    })
    for (const v of 'HT') {
      const ok = pairs.filter((r) => !r.V[v].error && !r.R[v].error)
      const counts = { both: ok.length, onlyV: 0, onlyR: 0, neither: 0 }
      for (const { V, R } of pairs)
        if (V[v].error || R[v].error) counts[V[v].error ? (R[v].error ? 'neither' : 'onlyR') : 'onlyV']++
      const times = contrast(ok, (r) => r.R[v].metrics.result - r.V[v].metrics.result, primary)
      const penalty = (arm) => (arm.error ? 20000 : arm.metrics.result)
      const metrics = {}
      for (const [key, f] of Object.entries(measures)) {
        const values = (arm) => stats(ok.map((r) => f(r[arm][v])).filter(Number.isFinite))
        metrics[key] = {
          V: values('V'),
          R: values('R'),
          delta: stats(
            ok
              .map((r) => {
                const a = f(r.R[v]),
                  b = f(r.V[v])
                return Number.isFinite(a) && Number.isFinite(b) ? a - b : NaN
              })
              .filter(Number.isFinite),
          ),
        }
      }
      out[v] = {
        counts,
        times,
        metrics,
        penalty: contrast(pairs, (r) => penalty(r.R[v]) - penalty(r.V[v])),
        errors: Object.fromEntries(
          [...'VR'].map((a) => [a, pairs.map((r) => r[a][v].error).filter(Boolean)]),
        ),
      }
    }
    const complete = pairs.filter((r) => [r.V, r.R].every((a) => !a.H.error && !a.T.error))
    const diff = (r, v) => r.R[v].metrics.result - r.V[v].metrics.result
    out.D = contrast(complete, (r) => diff(r, 'T') - diff(r, 'H'), primary)
    out.absoluteChange = contrast(complete, (r) => Math.abs(diff(r, 'T')) - Math.abs(diff(r, 'H')))
    for (const arm of 'VR')
      out[arm] = contrast(complete, (r) => r[arm].T.metrics.result - r[arm].H.metrics.result)
  }
  for (const v of 'HT') {
    const map = (p) => new Map(output.cells['E' + p][v].times.points.map((r) => [r.block, r.delta]))
    const [g, k, h, l] = ['G1', 'K4', 'G4', 'K1'].map(map)
    output.profiles[v] = Object.fromEntries(
      Object.entries({
        network4: (b) => k.get(b) - h.get(b),
        network1: (b) => l.get(b) - g.get(b),
        cpuK: (b) => k.get(b) - l.get(b),
        cpuG: (b) => h.get(b) - g.get(b),
        interaction: (b) => k.get(b) - h.get(b) - l.get(b) + g.get(b),
      }).map(([name, f]) => [
        name,
        stats(Array.from({ length: 24 }, (_, i) => f(i)).filter(Number.isFinite)),
      ]),
    )
  }
  return output
}
export function render(result) {
  const lines = [
    '# Field notes · First-time and returning visitors',
    '',
    'Time to the first correct search result. Medians include pairs where both tasks succeeded. H = first visit, T = return visit. Differences are R − V (React minus vanilla TypeScript).',
    '',
    '| Cell | Visit | Both / V only / R only / neither | V ms | R ms | Paired Δ ms | V bytes | R bytes |',
    '|---|---|---|---|---|---|---|---|',
  ]
  const n = (x) => (x == null ? '–' : x.toFixed(2))
  for (const cell of ['EK4', 'EG1', ...cells.filter((c) => !['EK4', 'EG1'].includes(c))])
    for (const v of 'HT') {
      const { counts, metrics: m } = result.cells[cell][v]
      lines.push(
        '| ' +
          [
            cell,
            v,
            Object.values(counts).join(' / '),
            ...[m.total.V, m.total.R, m.total.delta, m.bytes.V, m.bytes.R].map((a) => n(a.median)),
          ].join(' | ') +
          ' |',
      )
    }
  lines.push('', '## E K4 · Descriptive intervals from resampling sessions', '')
  for (const v of ['H', 'T', 'D']) {
    const x = result.cells.EK4[v].times ?? result.cells.EK4[v]
    lines.push(
      '- ' +
        v +
        ' ' +
        n(x.summary.median) +
        ' ms, ' +
        (x.ci ? x.ci.map(n).join(' … ') + ' ms' : 'incomplete pairs') +
        (x.consistent ? ' (consistent direction)' : ''),
    )
  }
  return [
    ...lines,
    '',
    '![Paired times for E](comparison.svg)',
    '',
    'D is the return-visit gap minus the first-visit gap within each block. Six sessions on one app cannot establish what people perceive. See [detailed results](summary.json) for observations, omissions and sensitivity checks.',
    '',
  ].join('\n')
}

export function chart(result) {
  const rows = ['EK4', 'EG1'].flatMap((c) =>
    ['H', 'T'].map((v) => ({ label: c + ' ' + v, ...result.cells[c][v] })),
  )
  const max = Math.ceil(Math.max(1, ...rows.flatMap((r) => r.times.points.map((p) => Math.abs(p.delta)))))
  const x = (d) => 390 + (275 * d) / max
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="1040" height="370" viewBox="0 0 1040 370">',
    '<rect width="100%" height="100%" fill="white"/>',
    '<g font-family="system-ui" font-size="15" fill="#163a37">',
    '<text x="20" y="32">E · Time to first correct result (React − vanilla, ms)</text>',
    '<text x="700" y="62">Success V / R</text><text x="840" y="62">Body bytes V / R</text>',
    '<path d="M390 70V330" stroke="#688"/>',
  ]
  rows.forEach(({ label, times, counts, metrics }, i) => {
    const y = 100 + i * 65
    svg.push('<text x="20" y="' + y + '">' + label + '</text><path d="M115 ' + y + 'h550" stroke="#ccc"/>')
    for (const p of times.points)
      svg.push(
        '<circle cx="' +
          x(p.delta) +
          '" cy="' +
          (y + ((p.block % 7) - 3) * 4) +
          '" r="3" fill="#00726d" opacity=".65"/>',
      )
    if (times.summary.n)
      svg.push(
        '<path d="M' + x(times.summary.median) + ' ' + (y - 18) + 'v36" stroke="#be4717" stroke-width="4"/>',
      )
    svg.push(
      '<text x="700" y="' +
        y +
        '">' +
        (counts.both + counts.onlyV) +
        ' / ' +
        (counts.both + counts.onlyR) +
        '</text><text x="840" y="' +
        y +
        '">' +
        (metrics.bytes.V.median ?? '–') +
        ' / ' +
        (metrics.bytes.R.median ?? '–') +
        '</text>',
    )
  })
  for (const d of [-max, 0, max])
    svg.push('<text text-anchor="middle" x="' + x(d) + '" y="350">' + d + '</text>')
  return [...svg, '<text x="700" y="350">Orange line = paired median</text>', '</g></svg>', ''].join('\n')
}
