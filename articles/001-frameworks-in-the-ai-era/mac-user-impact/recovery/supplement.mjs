import { historicalCode, historicalHash, checkReport } from '../../archive-hashes.mjs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  readFileSync,
  readdirSync,
  realpathSync,
  writeFileSync,
  mkdirSync,
  appendFileSync,
  existsSync,
} from 'node:fs'
import { resolve, join, dirname, basename } from 'node:path'
import { homedir } from 'node:os'
import { setTimeout as wait } from 'node:timers/promises'
import { sha, zip, suites, groups } from '../../mac-a-e/model.mjs'
import { json, tree } from '../../mac-a-e/sources.mjs'
import { asset, pair, server } from '../browser.mjs'
import { controls, calibrate, cacheControls, checkCalibration } from '../controls.mjs'
import { report, render, chart } from '../report.mjs'
import { plan, profiles, conditions } from '../model.mjs'

process.umask(0o077)
const here = resolve(import.meta.dirname, '..'),
  repo = resolve(here, '../../..'),
  ae = resolve(here, '../mac-a-e')
const base = join(homedir(), 'ai-dev-lab-results/mac-a-e-002'),
  root = join(base, 'archive')
const cmd = (file, ...args) =>
  execFileSync(file, args, { cwd: repo, encoding: 'utf8', timeout: 120000 }).trim()
const code = () =>
  Object.fromEntries(
    readdirSync(here)
      .filter((n) => n.endsWith('.mjs') || n === 'protocol.md')
      .sort()
      .map((n) => [n, sha(readFileSync(join(here, n)))]),
  )
const ref = () => json(join(ae, 'evidence/mac-a-e-002/records.json'))

const schedule = plan()
const settings = Object.fromEntries(Object.keys(profiles).map((p) => [p, conditions(p)]))
function host() {
  const power = cmd('pmset', '-g', 'batt').split('\n')[0]
  assert(power.includes('AC Power'), 'AC power required')
  const energy = cmd('pmset', '-g')
    .split('\n')
    .filter((l) => /powermode/i.test(l))
    .map((l) => l.trim())
  assert(
    energy.some((x) => /^lowpowermode\s+0$/.test(x)),
    'disable low power mode',
  )
  return {
    power,
    energy,
    os: cmd('sw_vers'),
    cpu: cmd('sysctl', '-n', 'machdep.cpu.brand_string'),
    memory: cmd('sysctl', '-n', 'hw.memsize'),
    arch: process.arch,
    node: process.version,
    zlib: process.versions.zlib,
    playwright: json(join(root, 'lab/node_modules/playwright-core/package.json')).version,
    chrome: cmd(
      '/usr/libexec/PlistBuddy',
      '-c',
      'Print :CFBundleShortVersionString',
      '/Applications/Google Chrome.app/Contents/Info.plist',
    ),
  }
}
function health(reference) {
  assert.deepEqual(host(), reference)
  let thermal = null
  try {
    thermal = cmd('pmset', '-g', 'therm')
      .split('\n')
      .filter((l) => /CPU_|GPU_|thermal level/i.test(l))
  } catch {}
  return {
    power: reference.power,
    thermal: thermal?.length ? thermal : null,
    load: cmd('sysctl', '-n', 'vm.loadavg'),
  }
}
function loadInputs(preflight) {
  const pinned = 'bf494329d5f9a0ed203d3da5edd1416a5d0cbd73:articles/001-frameworks-in-the-ai-era/mac-a-e/'
  for (const name of [
    'evidence/mac-a-e-002/records.json',
    ...readdirSync(ae).filter((n) => n.endsWith('.mjs')),
  ]) {
    assert.equal(cmd('git', 'show', pinned + name), readFileSync(join(ae, name), 'utf8').trim())
  }
  cmd(process.execPath, join(ae, 'verify-evidence.mjs'))
  cmd(process.execPath, join(ae, 'runner.mjs'), 'verify', base)
  const {
    projects: reference,
    plan: { main },
    playwright,
  } = ref()
  assert.equal(host().playwright, playwright)
  const notes = JSON.parse(
    readFileSync(join(root, 'protocol.md'), 'utf8').split('\x60\x60\x60json')[1].split('\x60\x60\x60')[0],
  )
  assert.equal(notes.length, 9)
  assert.equal(notes[8].title, 'Moss atlas')
  const projects = {},
    checks = {}
  for (const id of main) {
    const dist = join(base, 'work', id, 'dist'),
      files = tree(dist)
    const row = reference[id]
    assert.deepEqual(Object.keys(files).sort(), Object.keys(row.dist).sort())
    projects[id] = {}
    for (const [name, info] of Object.entries(row.dist)) {
      const raw = readFileSync(join(dist, name))
      assert.deepEqual({ bytes: raw.length, gzip: zip(raw).length, sha256: sha(raw) }, info)
      const path = name === 'index.html' ? '/' : '/' + name
      const mime = row.loads[0].server.find((x) => x.path === path).type
      projects[id][path] = asset(raw, mime)
    }
    if (preflight) {
      checks[id] = {}
      for (const suite of suites(id[0])) {
        const r = JSON.parse(cmd(process.execPath, join(ae, 'browser.mjs'), root, dist, suite))
        assert(r.pass && r.checks.length === groups[suite] && r.chrome === host().chrome, id + suite)
        checks[id][suite] = r.checks.length
      }
    }
  }
  return { projects, notes, checks, reference }
}

// Independent supplement after a Chrome patch. Never represent both versions as a single locked run.
const parent = join(homedir(), 'ai-dev-lab-results/mac-user-impact-003-continued')
const dir = parent + '-s6'
const read = (d, n) => json(join(d, n))
const hash = (d, n) => sha(readFileSync(join(d, n)))
const write = (n, x) =>
  writeFileSync(join(dir, n), typeof x === 'string' ? x : JSON.stringify(x, null, 2) + '\n', { flag: 'wx' })
const record = (x) => appendFileSync(join(dir, 'events.jsonl'), JSON.stringify(x) + '\n')
function checkedSessions(d, start, count) {
  const lock = read(d, 'lock.json')
  assert.deepEqual(lock.code, historicalCode('mac-user-impact', code()))
  assert.deepEqual(lock.plan, schedule)
  assert.deepEqual(lock.settings, settings)
  assert.equal(lock.evidence, hash(ae, 'evidence/mac-a-e-002/records.json'))
  assert.equal(hash(d, 'preflight.json'), read(d, 'ready.json').hash)
  const events = readFileSync(join(d, 'events.jsonl'), 'utf8')
    .trim()
    .split('\n')
    .map((l) => JSON.parse(l))
  const visits = events.filter((e) => e.row?.identity)
  const calibrations = events.filter((e) => e.calibration)
  assert.equal(visits.length, count * 192)
  assert.equal(calibrations.length, count * 2)
  let cursor = 0
  const sessions = []
  for (let i = start; i < start + count; i++) {
    const s = read(d, 'session-' + i + '.json')
    assert.equal(s.index, i)
    assert.equal(s.blocks.length, 4)
    for (const [j, c] of [s.before, s.after].entries()) {
      checkCalibration(c)
      assert.deepEqual(c, calibrations[2 * (i - start) + j].calibration)
    }
    for (const [k, b] of s.blocks.entries()) {
      assert.equal(b.index, 4 * i + k)
      assert.deepEqual(b, read(d, 'block-' + b.index + '.json'))
      assert(b.start.power.includes('AC Power') && b.end.power.includes('AC Power'))
      assert.deepEqual(
        b.rows.map(({ V, R, ...meta }) => meta),
        schedule[b.index],
      )
      for (const r of b.rows)
        for (const arm of r.order)
          for (const visit of 'HT') {
            const row = r[arm][visit]
            assert.equal(row.identity, b.index + '-' + r.pos + '-' + arm)
            assert.deepEqual(visits[cursor++], { id: r.cell[0] + '1' + arm, p: r.cell.slice(1), visit, row })
          }
    }
    sessions.push({ ...s, chrome: lock.host.chrome })
  }
  return sessions
}
function original() {
  assert.equal(
    hash(parent, 'events.jsonl'),
    '1865e484733b6ae599fed67a3e99653f4e387a6ac1fb80a296fa47640eabc64d',
  )
  assert.equal(hash(parent, 'lock.json'), '6c6137276367b8db476cd6e36e739f220cfd0f3c512d0808eebbdebaee97a703')
  const runnerHash = hash(import.meta.dirname, 'continue.mjs')
  assert.equal(historicalHash('mac-user-impact/recovery/continue.mjs', runnerHash), read(parent, 'recovery.json').script)
  return checkedSessions(parent, 0, 5)
}
function locks() {
  const first = read(parent, 'lock.json'),
    second = read(dir, 'lock.json')
  assert.deepEqual(second, { ...first, host: { ...first.host, chrome: '159.0.8154.108' } })
  assert.equal(hash(dir, 'preflight.json'), read(dir, 'ready.json').hash)
  return [first, second]
}
function outputs() {
  const sessions = [...original(), ...checkedSessions(dir, 5, 1)]
  const data = {
    locks: locks(),
    sessions,
    recovery: read(parent, 'recovery.json'),
    script: historicalHash('mac-user-impact/recovery/supplement.mjs', sha(readFileSync(import.meta.filename))),
  }
  const result = report(
    sessions.flatMap((s) => s.blocks.flatMap((b) => b.rows)),
    ref().projects,
  )
  const notice =
    '**Supplementary analysis.** Sessions 1–5 used Chrome 159.0.8154.59 and session 6 used 159.0.8154.108. We restarted session 5. The combined series departs from the single-version requirement in v0.1.\n\n'
  return {
    'combined.json': data,
    'summary.json': result,
    'SUMMARY.md': notice + render(result),
    'comparison.svg': chart(result),
  }
}
async function main() {
  assert.equal(process.argv.length, 3)
  if (process.argv[2] === 'check') {
    original()
    console.log('Verified 960 observations and 10 calibrations')
    return
  }
  if (process.argv[2] === 'verify') {
    for (const [name, value] of Object.entries(outputs()))
      if (typeof value === 'string')
        checkReport('mac-user-impact/evidence/mac-user-impact-003/' + name, readFileSync(join(dir, name), 'utf8'), value)
      else assert.deepEqual(read(dir, name), value)
    console.log('Verified both version strata, 1152 observations and all combined reports')
    return
  }
  assert.equal(process.argv[2], '--supplement-003')
  assert.deepEqual(read(parent, 'lock.json').code, code(), 'Live recovery requires the original measurement revision')
  original()
  const machine = host()
  assert.deepEqual(machine, locks()[1].host)
  assert.match(cmd('ioreg', '-r', '-k', 'AppleClamshellState', '-d', '1'), /"AppleClamshellState" = No/)
  const inputs = loadInputs(false)
  const { chromium } = await import(join(root, 'lab/node_modules/playwright-core/index.mjs'))
  write('started', new Date().toISOString())
  const script = sha(readFileSync(import.meta.filename))
  record({ script, chrome: machine.chrome, sessionIndex: 5 })
  const http = await server()
  const env = { ...inputs, dir, http, chromium, version: machine.chrome, record }
  const save = write
  try {
    for (let i = 5; i < 6; i++) {
      health(machine)
      const session = { index: i, blocks: [] }

      record({ session: i })
      for (const a of i % 2 ? 'RV' : 'VR') {
        const warm = await pair(env, 'E1' + a, 'G1')
        assert(!warm.H.error && !warm.T.error, 'warmup failed')
      }
      session.before = await calibrate(env)
      for (let b = 4 * i; b < 4 * i + 4; b++) {
        const block = { index: b, start: health(machine), rows: [] }
        record({ block: b, start: block.start })
        let misses = 0
        for (const meta of schedule[b]) {
          const row = { ...meta }
          record({ meta })
          for (const a of meta.order) {
            env.identity = meta.block + '-' + meta.pos + '-' + a
            const id = meta.cell[0] + '1' + a
            row[a] = await pair(env, id, meta.cell.slice(1))
            env.identity = null
            if (row[a].T.audit.mismatch.some((p) => p.startsWith('/assets/'))) misses++
          }
          block.rows.push(row)
        }
        block.end = health(machine)
        if (misses >= 2) block.recheck = await cacheControls(env)
        session.blocks.push(block)
        save('block-' + b + '.json', block)
        console.log('Completed block ' + (b + 1) + '/24')
      }
      session.after = await calibrate(env)
      save('session-' + i + '.json', session)
    }
    health(machine)
    loadInputs(false)

    assert.equal(script, sha(readFileSync(import.meta.filename)))
    for (const [name, value] of Object.entries(outputs())) write(name, value)
    console.log('Completed sixth session and combined analysis')
  } catch (e) {
    record({ aborted: true, reason: e.message })
    throw e
  } finally {
    http.close()
  }
}
await main()
