import assert from 'node:assert/strict'
import { stages, groups, suites, schedule, reconcile, stats, contrast } from './model.mjs'

export function validateControl(row) {
  assert.equal(row.typecheck.exit, 0)
  assert.equal(row.build.exit, 0)
  const result = row.suites.fix
  assert.equal(result.pass, false)
  assert.equal(result.reason, 'lost descending after reload')
}

export function checkPage(id, page, dist, fixture) {
  assert.deepEqual(page.faults, [])
  assert.deepEqual(
    page.titles,
    fixture.map((n) => n.title + n.topic),
  )
  assert.equal(page.label, '9 notes')
  assert(page.timing.every((t) => t.sameOrigin))
  return reconcile(id[0], page.server, page.timing, dist)
}

export function expectedSequence(plan) {
  const steps = []
  const add = (name, ids) => ids.forEach((id) => steps.push([name, id]))
  const full = (id) => ['prepare', 'build', 'test'].forEach((s) => add(s, [id]))
  plan.controls.forEach(full)
  for (const s of ['prepare', 'build', 'test']) add(s, plan.main)
  plan.blocks.forEach((ids, i) => add('timed-' + (i + 1), ids))
  plan.blocks.slice(0, 3).forEach((ids) => add('load', ids))
  plan.extra.forEach(full)
  for (let i = 0; i < 3; i++) add('load', plan.extra)
  return steps
}

export function timings(stage, blocks) {
  const V = [],
    R = [],
    gaps = [],
    vFirst = [],
    rFirst = []
  for (const block of blocks) {
    const pair = block.samples.filter((s) => s.id[0] === stage)
    assert.equal(pair.length, 2)
    const [v, r] = ['V', 'R'].map((arm) => pair.find((s) => s.id === stage + 1 + arm))
    for (const [sample, list] of [
      [v, V],
      [r, R],
    ]) {
      if (sample.exit === 0) {
        assert(!sample.timeout && Number.isFinite(sample.ms) && sample.ms > 0)
        list.push(sample.ms)
      }
    }
    if (v.exit === 0 && r.exit === 0) {
      const gap = r.ms - v.ms
      gaps.push(gap)
      ;(pair[0] === v ? vFirst : rFirst).push(gap)
    } else gaps.push(null)
  }
  const valid = gaps.filter((v) => v !== null)
  const firstV = stats(vFirst),
    firstR = stats(rFirst)
  return {
    V: stats(V),
    R: stats(R),
    gaps,
    paired: stats(valid),
    firstV,
    firstR,
    orderReversal: firstV.median * firstR.median < 0,
    negative: valid.filter((v) => v < 0).length,
    zero: valid.filter((v) => v === 0).length,
    positive: valid.filter((v) => v > 0).length,
  }
}

function project(id, row, fixture, env) {
  assert.equal(row.typecheck.exit, 0)
  assert.equal(row.build.exit, 0)
  assert.deepEqual(Object.keys(row.suites), suites(id[0]))
  const failures = []
  for (const [suite, status] of Object.entries(row.suites)) {
    assert.equal(status.chrome, env.chrome)
    if (!status.pass || status.checks.length !== groups[suite]) failures.push(suite)
  }
  assert.equal(row.loads.length, 3)
  const pages = row.loads.map((page) => {
    assert.equal(page.chrome, env.chrome)
    return checkPage(id, page, row.dist, fixture)
  })
  for (const p of pages) {
    assert.deepEqual(p.summary, pages[0].summary, 'inconsistent bytes ' + id)
    assert.deepEqual(p.paths, pages[0].paths, 'inconsistent requests ' + id)
  }
  const { lineCounts, byteCounts } = row.source
  const files = Object.keys(row.dist)
  const unrequested = files.filter((f) => !pages[0].paths.includes(f === 'index.html' ? '/' : '/' + f))
  return {
    failures,
    unrequested,
    transfer: pages.map((p) => p.transfer),
    metrics: {
      ...pages[0].summary,
      distBytes: files.reduce((n, f) => n + row.dist[f].bytes, 0),
      appLines: lineCounts.app,
      configLines: lineCounts.config,
      totalLines: lineCounts.total,
      appBytes: byteCounts.app,
      configBytes: byteCounts.config,
      totalBytes: byteCounts.total,
      ...row.dependencies.counts,
      unique: row.dependencies.unique,
    },
  }
}

export function verify(records, fixture) {
  const plan = schedule()
  assert(records.finished && records.ready)
  assert.deepEqual(records.plan, plan)
  assert.deepEqual(records.sequence, expectedSequence(plan))
  assert.deepEqual(Object.keys(records.projects).sort(), [...plan.main, ...plan.extra].sort())
  for (const id of plan.controls) validateControl(records.controls[id])
  assert.equal(records.blocks.length, 10)
  const projects = {}
  for (const [id, row] of Object.entries(records.projects))
    projects[id] = project(id, row, fixture, records.env)
  for (const [i, b] of records.blocks.entries()) {
    assert.deepEqual(b.order, plan.blocks[i])
    assert.deepEqual(
      b.samples.map((s) => s.id),
      b.order,
    )
    for (const sample of b.samples) {
      if (sample.exit === 0)
        assert.deepEqual(sample.dist, records.projects[sample.id].dist, 'non-deterministic dist ' + sample.id)
    }
  }
  const pairs = {},
    builds = {},
    sensitivity = {},
    increments = {}
  const metrics = Object.keys(projects.A1V.metrics)
  for (const stage of stages) {
    for (const n of 'CDE'.includes(stage) ? [1, 2, 3] : [1]) {
      const key = stage + n,
        v = projects[key + 'V'],
        r = projects[key + 'R']
      pairs[key] =
        v.failures.length || r.failures.length
          ? null
          : Object.fromEntries(metrics.map((m) => [m, contrast(v.metrics[m], r.metrics[m])]))
    }
    if (pairs[stage + 1]) builds[stage] = timings(stage, records.blocks)
    if ('CDE'.includes(stage)) {
      sensitivity[stage] = {}
      for (const m of metrics) {
        const gaps = [1, 2, 3].map((n) => pairs[stage + n]?.[m].gap ?? null)
        const valid = gaps.filter((v) => v !== null)
        sensitivity[stage][m] = {
          gaps,
          ...stats(valid),
          sameSign: valid.length === 3 ? new Set(valid.map(Math.sign)).size === 1 : null,
        }
      }
    }
  }
  for (const edge of ['AB', 'BC', 'CD', 'DE', 'AE', 'BE']) {
    const [a, b] = [...edge].map((s) => pairs[s + 1])
    increments[edge] =
      a && b
        ? Object.fromEntries(
            metrics.map((m) => [
              m,
              {
                V: b[m].V - a[m].V,
                R: b[m].R - a[m].R,
                gap: b[m].gap - a[m].gap,
              },
            ]),
          )
        : null
  }
  return { projects, pairs, builds, sensitivity, increments, windows: records.windows }
}

export function render(report) {
  const lines = [
    '# A–E · Mac technikai mérés',
    '',
    'V = natív TypeScript, R = React + TypeScript. Az eltérések R − V szerint értendők.',
    'Az első betöltés bájtadatai a tömörített HTTP-választörzseket mérik. A hálózati fejlécek és a késleltetés kívül esnek ezen a mutatón.',
    '',
    '## Első betöltés és forrás',
    '',
    '| Projekt | Hibás csomag | Összes B | HTML | JS | CSS | JSON | Egyéb | Kérés | Nyers B | Kódsor | Konfig | Együtt |',
    '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|',
  ]
  const add = (...values) => lines.push('| ' + values.map((v) => v ?? '–').join(' | ') + ' |')
  for (const id of Object.keys(report.projects).sort()) {
    const { metrics: m, failures } = report.projects[id]
    add(
      id,
      failures.join(', ') || '–',
      m.encoded,
      m.html,
      m.js,
      m.css,
      m.json,
      m.other,
      m.requests,
      m.decoded,
      m.appLines,
      m.configLines,
      m.totalLines,
    )
  }
  lines.push(
    '',
    '## Páros eltérések',
    '',
    '| Pár | Összes B | % | JS B | Kódsor | Konfig | Együtt |',
    '|---|---:|---:|---:|---:|---:|---:|',
  )
  for (const [id, p] of Object.entries(report.pairs)) {
    if (!p) add(id, 'kizárva', null, null, null, null, null)
    else
      add(
        id,
        p.encoded.gap,
        p.encoded.percent?.toFixed(2),
        p.js.gap,
        p.appLines.gap,
        p.configLines.gap,
        p.totalLines.gap,
      )
  }
  lines.push(
    '',
    '## Állapotváltások',
    '',
    '| Átmenet | V tömörített B | R tömörített B | Rés változása B | V összes sor | R összes sor |',
    '|---|---:|---:|---:|---:|---:|',
  )
  for (const [edge, d] of Object.entries(report.increments))
    add(edge, d?.encoded.V, d?.encoded.R, d?.encoded.gap, d?.totalLines.V, d?.totalLines.R)
  lines.push(
    '',
    '## Telepített csomaghelyek és forrás',
    '',
    '| Projekt | Runtime közvetlen | Runtime tranzitív | Dev közvetlen | Dev tranzitív | Egyedi név és verzió | Kód B | Konfig B |',
    '|---|---:|---:|---:|---:|---:|---:|---:|',
  )
  for (const [id, { metrics: m }] of Object.entries(report.projects))
    add(
      id,
      m.runtimeDirect,
      m.runtimeTransitive,
      m.devDirect,
      m.devTransitive,
      m.unique,
      m.appBytes,
      m.configBytes,
    )
  lines.push(
    '',
    '## Érzékenység a kiválasztott megoldásra',
    '',
    '| Állapot | Mutató | 1. pár | 2. pár | 3. pár | Minimum | Maximum | Azonos irány |',
    '|---|---|---:|---:|---:|---:|---:|---|',
  )
  for (const [stage, metrics] of Object.entries(report.sensitivity)) {
    for (const k of ['encoded', 'js', 'totalLines']) {
      const d = metrics[k]
      add(stage, k, ...d.gaps, d.min, d.max, d.sameSign === null ? 'hiányos' : d.sameSign ? 'igen' : 'nem')
    }
  }
  lines.push(
    '',
    '## Történeti kontroll, kizárólag gzip JS',
    '',
    '| Állapot | V Windows B | V Mac B | R Windows B | R Mac B |',
    '|---|---:|---:|---:|---:|',
  )
  for (const [stage, old] of Object.entries(report.windows ?? {}))
    add(stage, old.V, report.pairs[stage + 1]?.js.V, old.R, report.pairs[stage + 1]?.js.R)
  lines.push(
    '',
    '## Meleg build, ms',
    '',
    '| Állapot | V medián | R medián | Pár | Páros medián | V kezd | R kezd | Irányváltás |',
    '|---|---:|---:|---:|---:|---:|---:|---|',
  )
  for (const [id, b] of Object.entries(report.builds))
    add(
      id,
      b.V.median?.toFixed(2),
      b.R.median?.toFixed(2),
      b.paired.n + '/10',
      b.paired.median?.toFixed(2),
      b.firstV.median?.toFixed(2),
      b.firstR.median?.toFixed(2),
      b.orderReversal ? 'igen' : '–',
    )
  lines.push('', '![Kezdeti tömörített méret és buildidő-különbségek](comparison.svg)')
  lines.push(
    '',
    'A hiányos párok és sikertelen csomagok alapján nem állapítható meg teljes trend.',
    'Az alternatívák közös szülőből indulnak. A sorok száma nem a szerkesztési munka mértéke.',
    'A [részletek](summary.json) tartalmazzák a függőségeket, a növekményeket, a páros mintákat és az érzékenységi vizsgálatot.',
    '',
  )
  return lines.join('\n')
}

// A shared zero-based payload scale and one R−V point per successful block.
export function chart(report) {
  const keys = ['html', 'js', 'css', 'json', 'other']
  const colors = ['#006d77', '#4361bb', '#af5c26', '#9d3c73', '#657587']
  const maximum = Math.max(
    1,
    ...stages.flatMap((s) => ['V', 'R'].map((a) => report.projects[s + 1 + a].metrics.encoded)),
  )
  const extent = Math.max(1, ...Object.values(report.builds).flatMap((b) => b.paired.values.map(Math.abs)))
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="1040" height="570" viewBox="0 0 1040 570">',
    '<title>Kezdeti válaszméret és páros buildidő-eltérés</title>',
    '<rect width="100%" height="100%" fill="white"/><g font-family="sans-serif" font-size="15" fill="#192d44">',
  ]
  const label = (x, y, t) => svg.push(`<text x="${x}" y="${y}">${t}</text>`)
  label(25, 31, 'Kezdeti tömörített válaszok (B)')
  label(610, 31, 'Buildidő (R − V, ms) · egy pont blokkonként')
  keys.forEach((k, i) => {
    const x = 25 + i * 96
    svg.push(`<rect x="${x}" y="48" width="13" height="13" fill="${colors[i]}"/>`)
    label(x + 20, 60, ['HTML', 'JS', 'CSS', 'JSON', 'egyéb'][i])
  })
  label(612, 60, (-extent).toFixed(1))
  label(806, 60, '0')
  label(955, 60, '+' + extent.toFixed(1))
  svg.push('<path d="M75 76V530 M810 76V530" stroke="#90a5bb"/>')
  stages.forEach((s, i) => {
    const y = 95 + i * 90
    if (!report.pairs[s + 1]) {
      label(25, y, s + ' · kizárt pár')
      return
    }
    for (const [j, a] of ['V', 'R'].entries()) {
      const m = report.projects[s + 1 + a].metrics
      const top = y + 30 * j
      label(25, top + 14, s + ' ' + a)
      let x = 75
      for (const [n, k] of keys.entries()) {
        const w = (400 * m[k]) / maximum
        svg.push(`<rect x="${x}" y="${top}" width="${w}" height="18" fill="${colors[n]}"/>`)
        x += w
      }
      label(x + 6, top + 14, m.encoded)
    }
    const b = report.builds[s]
    b.gaps.forEach((v, j) => {
      if (v !== null)
        svg.push(
          `<circle cx="${810 + (v / extent) * 180}" cy="${y + 5 * j}" r="3" fill="#4361bb"><title>${j + 1}. blokk · ${v.toFixed(2)} ms</title></circle>`,
        )
    })
    if (b.paired.n)
      svg.push(
        `<path d="M${810 + (b.paired.median / extent) * 180} ${y - 5}v56" stroke="#af5c26" stroke-width="3"/>`,
      )
  })
  label(25, 552, 'V = natív TypeScript     R = React + TypeScript')
  label(610, 552, 'Narancs vonal = páros medián')
  return svg.join('\n') + '\n</g></svg>\n'
}
