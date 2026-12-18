import { historicalHash } from '../archive-hashes.mjs'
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
import { sha, zip, suites, groups } from '../mac-a-e/model.mjs'
import { json, tree } from '../mac-a-e/sources.mjs'
import { asset, pair, server } from './browser.mjs'
import { controls, calibrate, cacheControls, checkCalibration } from './controls.mjs'
import { report, render, chart } from './report.mjs'
import { plan, profiles, conditions } from './model.mjs'

process.umask(0o077)
const here = import.meta.dirname,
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
const [action, target, flag, ...extra] = process.argv.slice(2)
const permissions = { preflight: '--allow-preflight', run: '--allow-measurement' }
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
    const pinnedHash = sha(execFileSync('git', ['show', pinned + name], { cwd: repo }))
    assert.equal(pinnedHash, historicalHash('mac-a-e/' + name, sha(readFileSync(join(ae, name)))))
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
function verify(data, reference, dir) {
  const file = (name) => join(dir, name)
  const { sessions, ...locked } = data
  assert.deepEqual(locked, json(file('lock.json')))
  assert.equal(json(file('ready.json')).hash, sha(readFileSync(file('preflight.json'))))
  const visits = readFileSync(file('events.jsonl'), 'utf8')
    .trim()
    .split('\n')
    .map((l) => JSON.parse(l))
    .filter((e) => e.row?.identity)
  let cursor = 0
  assert.equal(data.evidence, sha(readFileSync(join(ae, 'evidence/mac-a-e-002/records.json'))))
  assert.deepEqual(data.plan, schedule)
  assert.deepEqual(data.settings, settings)
  assert.deepEqual(data.code, code())
  assert.equal(data.sessions.length, 6)
  const rows = []
  for (const [i, s] of data.sessions.entries()) {
    assert.equal(s.index, i)
    assert.equal(s.blocks.length, 4)
    checkCalibration(s.before)
    checkCalibration(s.after)
    for (const [k, b] of s.blocks.entries()) {
      assert.equal(b.index, 4 * i + k)
      assert(b.start.power.includes('AC Power') && b.end.power.includes('AC Power'))
      assert.equal(b.rows.length, 12)
      for (const row of b.rows)
        for (const arm of row.order)
          for (const visit of 'HT') {
            const r = row[arm][visit]
            assert.deepEqual(visits[cursor++], { id: r.id, p: r.profile, visit, row: r })
          }
      rows.push(...b.rows)
    }
  }
  assert.equal(cursor, visits.length)
  return report(rows, reference)
}
let failureLog
async function main() {
  assert(!extra.length)
  if (action === 'plan' && !target) {
    console.log(JSON.stringify({ schedule, settings }, null, 2))
    return
  }
  assert(
    target && ['preflight', 'run', 'verify'].includes(action) && flag === permissions[action],
    'plan | verify DIR | preflight DIR --allow-preflight | run DIR --allow-measurement',
  )
  assert(resolve(target) !== '/')
  const dir = join(realpathSync(dirname(resolve(target))), basename(resolve(target)))
  assert(!dir.startsWith(repo + '/') && dir !== repo && !dir.startsWith(base + '/') && dir !== base)
  const path = (n) => join(dir, n)
  const read = (n) => json(path(n))
  const save = (n, x) =>
    writeFileSync(path(n), typeof x === 'string' ? x : JSON.stringify(x, null, 2) + '\n', { flag: 'wx' })
  if (action !== 'preflight') assert.equal(realpathSync(dir), dir)
  if (action === 'verify') {
    const data = read('records.json')
    const result = verify(data, ref().projects, dir)
    assert.deepEqual(result, read('summary.json'))
    assert.equal(render(result), readFileSync(path('SUMMARY.md'), 'utf8'))
    assert.equal(chart(result), readFileSync(path('comparison.svg'), 'utf8'))
    console.log('Verified schedule, recorded observations and derived results.')
    return
  }
  const prep = action === 'preflight'
  const machine = host()
  const lock = {
    code: code(),
    host: machine,
    plan: schedule,
    settings,
    evidence: sha(readFileSync(join(ae, 'evidence/mac-a-e-002/records.json'))),
  }
  if (prep) mkdirSync(dir)
  else {
    assert.deepEqual(read('lock.json'), lock)
    assert.equal(read('ready.json').hash, sha(readFileSync(path('preflight.json'))))
    assert(!existsSync(path('started')))
  }
  save(prep ? 'preparing' : 'started', new Date().toISOString())
  const record = (x) =>
    appendFileSync(path(prep ? 'preflight.jsonl' : 'events.jsonl'), JSON.stringify(x) + '\n')
  failureLog = record
  const inputs = loadInputs(prep)
  const { chromium } = await import(join(root, 'lab/node_modules/playwright-core/index.mjs'))
  const http = await server()
  const env = { ...inputs, dir, http, chromium, version: machine.chrome, record }
  try {
    if (prep) {
      const results = await controls(env)
      health(machine)
      assert.deepEqual(code(), lock.code)
      save('preflight.json', { checks: inputs.checks, results })
      save('lock.json', lock)
      save('ready.json', { hash: sha(readFileSync(path('preflight.json'))) })
      console.log('Preflight complete. No measurement started.')
      return
    }
    const data = { ...lock, sessions: [] }
    for (let i = 0; i < 6; i++) {
      if (i) await wait(600000)
      health(machine)
      const session = { index: i, blocks: [] }
      data.sessions.push(session)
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
    save('records.json', data)
    const result = verify(data, inputs.reference, dir)
    save('summary.json', result)
    save('SUMMARY.md', render(result))
    save('comparison.svg', chart(result))
    console.log('Completed all six sessions.')
  } finally {
    http.close()
  }
}
try {
  await main()
} catch (e) {
  failureLog?.({ aborted: true, reason: e.message, stack: e.stack })
  throw e
}
