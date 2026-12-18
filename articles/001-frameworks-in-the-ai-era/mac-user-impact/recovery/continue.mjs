import { historicalCode } from '../../archive-hashes.mjs'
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

// One-off recovery of the four sealed sessions. Never update the original series.
const source = join(homedir(), 'ai-dev-lab-results/mac-user-impact-003')
const dir = source + '-continued'
const orig = (n) => join(source, n)
const file = (n) => join(dir, n)
const read = (n) => json(orig(n))
const write = (n, x) =>
  writeFileSync(file(n), typeof x === 'string' ? x : JSON.stringify(x, null, 2) + '\n', { flag: 'wx' })
const record = (x) => appendFileSync(file('events.jsonl'), JSON.stringify(x) + '\n')
const hash = (n) => sha(readFileSync(orig(n)))
function prefix() {
  const lock = read('lock.json')
  assert.equal(hash('lock.json'), '6c6137276367b8db476cd6e36e739f220cfd0f3c512d0808eebbdebaee97a703')
  assert.equal(hash('events.jsonl'), '57eccf8640ef638ecb3b60e45781004d0a40a939efb826f2282cb735540b7983')
  assert.deepEqual(lock.code, process.argv[2] === 'check' ? historicalCode('mac-user-impact', code()) : code())
  assert.deepEqual(lock.plan, schedule)
  assert.deepEqual(lock.settings, settings)
  assert.equal(lock.evidence, sha(readFileSync(join(ae, 'evidence/mac-a-e-002/records.json'))))
  assert.equal(read('ready.json').hash, hash('preflight.json'))
  const lines = readFileSync(orig('events.jsonl'), 'utf8').trimEnd().split('\n')
  const cut = lines.indexOf('{"session":4}')
  assert(cut > 0 && !existsSync(orig('session-4.json')))
  const retained = lines.slice(0, cut).map((l) => JSON.parse(l))
  const tail = lines
    .slice(cut)
    .map((l) => JSON.parse(l))
    .filter((e) => e.row?.identity)
  assert.equal(tail.length, 13)
  assert(tail.every((e) => e.row.identity.startsWith('16-')))
  const sessions = Array.from({ length: 4 }, (_, i) => read('session-' + i + '.json'))
  const visits = retained.filter((x) => x.row?.identity)
  const calibrations = retained.filter((x) => x.calibration)
  assert.equal(calibrations.length, 8)
  assert.equal(visits.length, 768)
  let cursor = 0
  for (const [i, s] of sessions.entries()) {
    assert.equal(s.index, i)
    assert.equal(s.blocks.length, 4)
    for (const [j, c] of [s.before, s.after].entries()) {
      checkCalibration(c)
      assert.deepEqual(c, calibrations[2 * i + j].calibration)
    }
    for (const [k, b] of s.blocks.entries()) {
      assert.equal(b.index, 4 * i + k)
      assert.deepEqual(b, read('block-' + b.index + '.json'))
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
  }
  assert.equal(cursor, 768)
  return { lock, sessions, events: lines.slice(0, cut).join('\n') + '\n' }
}
async function resume() {
  const { lock, sessions, events } = prefix()
  if (process.argv.length === 3 && process.argv[2] === 'check') {
    console.log('Verified 4 sessions, 16 blocks, 768 visits; excluded 13.')
    return
  }
  assert(process.argv.length === 3 && process.argv[2] === '--resume-003')
  const machine = host()
  assert.deepEqual(machine, lock.host)
  assert.match(cmd('ioreg', '-r', '-k', 'AppleClamshellState', '-d', '1'), /"AppleClamshellState" = No/)
  const inputs = loadInputs(false)
  const { chromium } = await import(join(root, 'lab/node_modules/playwright-core/index.mjs'))
  const script = readFileSync(import.meta.filename)
  mkdirSync(dir)
  for (const n of ['lock.json', 'ready.json', 'preflight.json'])
    writeFileSync(file(n), readFileSync(orig(n)), { flag: 'wx' })
  write('started', new Date().toISOString())
  write('recovery.json', {
    parent: basename(source),
    parentLog: hash('events.jsonl'),
    script: sha(script),
    retained: 768,
    excluded: 13,
    restartBlock: 16,
    reason: 'Interrupted fifth session, restart at session boundary with fresh profiles. Extended break.',
  })
  write('events.jsonl', events)
  record({ resume: true, sessionIndex: 4, excluded: 13 })
  for (const s of sessions) {
    write('session-' + s.index + '.json', s)
    for (const b of s.blocks) write('block-' + b.index + '.json', b)
  }
  const http = await server()
  const env = { ...inputs, dir, http, chromium, version: machine.chrome, record }
  const save = write
  try {
    const data = { ...lock, sessions }
    for (let i = 4; i < 6; i++) {
      if (i > 4) await wait(600000)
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
    assert.equal(sha(script), sha(readFileSync(import.meta.filename)))
    prefix()
    save('records.json', data)
    const result = verify(data, inputs.reference, dir)
    save('summary.json', result)
    save('SUMMARY.md', render(result))
    save('comparison.svg', chart(result))
    console.log('Finished sessions 5 and 6.')
  } catch (e) {
    record({ aborted: true, reason: e.message })
    throw e
  } finally {
    http.close()
  }
}
await resume()
