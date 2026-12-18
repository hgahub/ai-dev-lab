import { historicalCode, checkReport } from '../archive-hashes.mjs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync, spawn } from 'node:child_process'
import { cpus, totalmem, arch, platform, homedir } from 'node:os'
import { cpSync, statfsSync, mkdirSync, readFileSync, realpathSync, renameSync, writeFileSync } from 'node:fs'
import { resolve, dirname, join } from 'node:path'
import { checkHost, revision, schedule, sha, zip, suites, inventory, arms } from './model.mjs'
import { json, tree, hashes, assemble, materialize, dependencies, text } from './sources.mjs'
import { verify, chart, checkPage, render, validateControl } from './report.mjs'

const here = import.meta.dirname,
  repo = resolve(here, '../../..')
const [action, target, permission] = process.argv.slice(2)
const plan = schedule()
const command = (cmd, ...args) => execFileSync(cmd, args, { encoding: 'utf8' }).trim()
const reference = revision + ':articles/001-frameworks-in-the-ai-era'
function verifyArchive(root) {
  // Check extracted files against Git, including the C overlays without a historical hash.
  const paths = execFileSync('git', ['ls-tree', '-r', '--full-tree', '-z', reference], {
    cwd: repo,
    encoding: 'utf8',
  })
  const files = tree(root, ['lab/node_modules'])
  const entries = paths.split('\0').filter(Boolean)
  assert.equal(Object.keys(files).length, entries.length)
  for (const entry of entries) {
    const [meta, path] = entry.split('\t')
    const [mode, type, hash] = meta.split(' ')
    assert(type === 'blob' && /^100(644|755)$/.test(mode) && Object.hasOwn(files, path))
    const contents = readFileSync(join(root, path))
    assert.equal(
      createHash('sha1')
        .update('blob ' + contents.length + '\0')
        .update(contents)
        .digest('hex'),
      hash,
      path,
    )
  }
}
const save = (path, value) => {
  writeFileSync(path + '.new', JSON.stringify(value, null, 2) + '\n', { flag: 'wx' })
  renameSync(path + '.new', path)
}
const scripts = [
  'protocol.md',
  'model.mjs',
  'runner.mjs',
  'sources.mjs',
  'browser.mjs',
  'timed.mjs',
  'report.mjs',
  'test.mjs',
]
const code = () => Object.fromEntries(scripts.map((f) => [f, sha(text(join(here, f)))]))

async function child(args, cwd, limit, env, log) {
  const proc = spawn(args[0], args.slice(1), { cwd, detached: true, env, stdio: ['ignore', 'pipe', 'pipe'] })
  let stdout = '',
    stderr = '',
    expired = false
  proc.stdout.on('data', (data) => {
    stdout += data
  })
  proc.stderr.on('data', (data) => {
    stderr += data
  })
  const kill = (signal) => {
    if (!proc.pid) return
    try {
      process.kill(-proc.pid, signal)
    } catch (e) {
      if (e.code !== 'ESRCH') throw e
    }
  }
  let force
  const stop = () => {
    expired = true
    kill('SIGTERM')
    force = setTimeout(() => kill('SIGKILL'), 1500)
  }
  const timer = setTimeout(stop, limit)
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
  try {
    const exit = await new Promise((ok, fail) => {
      proc.once('error', fail)
      proc.once('close', ok)
    })
    if (stderr || exit !== 0) writeFileSync(log, stderr + (exit !== 0 ? stdout : ''), { flag: 'a' })
    assert(!expired, 'process deadline')
    assert.equal(exit, 0, 'worker exit, see private log')
    return stdout.trim()
  } finally {
    clearTimeout(timer)
    clearTimeout(force)
    process.off('SIGINT', stop)
    process.off('SIGTERM', stop)
    kill('SIGKILL')
  }
}

function environment(work) {
  assert(platform() === 'darwin' && arch() === 'arm64', 'Apple Silicon Mac required')
  const power = command('pmset', '-g', 'batt').split('\n')[0]
  return {
    os: command('sw_vers'),
    arch: arch(),
    cpu: cpus()[0].model,
    cores: cpus().length,
    memory: totalmem(),
    filesystemType: statfsSync(work).type,
    power,
    energy: command('pmset', '-g')
      .split('\n')
      .filter((l) => /powermode/i.test(l))
      .map((l) => l.trim()),
    node: process.version,
    v8: process.versions.v8,
    zlib: process.versions.zlib,
    npm: command('npm', '--version'),
    chrome: command(
      '/usr/libexec/PlistBuddy',
      '-c',
      'Print :CFBundleShortVersionString',
      '/Applications/Google Chrome.app/Contents/Info.plist',
    ),
    browser: {
      channel: 'chrome',
      headless: true,
      locale: 'en-US',
      timezone: 'UTC',
      viewport: [1280, 800],
      dpr: 1,
    },
    locale: Intl.DateTimeFormat().resolvedOptions().locale,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  }
}

function sandbox(dir, npm, script) {
  const worker = join(here, 'timed.mjs')
  const roots = [
    dir,
    dirname(dirname(process.execPath)),
    dirname(dirname(npm)),
    '/bin',
    '/usr',
    '/System',
    '/Library/Apple',
    '/private/etc',
    '/dev',
  ]
  assert(!roots.some((r) => r === '/' || r === homedir()))
  const q = JSON.stringify
  const reads = roots.map((r) => '(subpath ' + q(r) + ')').join(' ')
  const policy =
    '(version 1)(allow default)(deny network*)(deny file-read-data)(deny file-write*)' +
    '(allow file-read-data (literal "/") (literal ' +
    q(worker) +
    ') ' +
    reads +
    ')' +
    '(allow file-write* (subpath ' +
    q(dir) +
    ') (literal "/dev/null"))'
  return ['/usr/bin/sandbox-exec', '-p', policy, process.execPath, worker, npm, script]
}

function distribution(dir) {
  const dist = join(dir, 'dist')
  return Object.fromEntries(
    Object.keys(tree(dist)).map((path) => {
      const data = readFileSync(join(dist, path))
      return [path, { bytes: data.length, gzip: zip(data).length, sha256: sha(data) }]
    }),
  )
}

async function main() {
  if (action === 'plan' && !target) {
    console.log(JSON.stringify(plan, null, 2))
    return
  }
  assert(
    ['preflight', 'run', 'verify'].includes(action) && target,
    'Usage: node runner.mjs plan | verify DIR | preflight DIR --allow-preflight | run DIR --allow-measurement',
  )
  process.umask(0o077)
  const requested = resolve(target)
  assert(requested !== '/')
  const dir = join(realpathSync(dirname(requested)), requested.split('/').at(-1))
  assert(dir !== repo && !dir.startsWith(repo + '/'), 'series must be outside repository')
  const prep = action === 'preflight'
  if (action !== 'verify') assert.equal(permission, prep ? '--allow-preflight' : '--allow-measurement')
  if (prep) mkdirSync(dir)
  assert.equal(realpathSync(dir), dir)
  const root = join(dir, 'archive'),
    work = join(dir, 'work'),
    log = join(dir, 'private.log')
  const file = join(dir, 'records.json')
  if (prep) {
    mkdirSync(root)
    mkdirSync(work)
    // Only tracked article files from the pinned commit, never local builds or dependencies.
    const archive = join(dir, 'reference.tar')
    execFileSync('git', ['archive', '--format=tar', '-o', archive, reference], { cwd: repo })
    execFileSync('/usr/bin/tar', ['-xf', archive, '-C', root])
  }
  verifyArchive(root)
  const { projects, fixture } = assemble(root)
  const inputs = Object.fromEntries(Object.entries(projects).map(([id, files]) => [id, hashes(files)]))
  const records = prep
    ? {
        revision,
        plan,
        code: code(),
        inputs,
        env: environment(dir),
        controls: {},
        projects: {},
        blocks: plan.blocks.map((order) => ({ order, samples: [] })),
        sequence: [],
        windows: {},
      }
    : json(file)
  assert.equal(records.revision, revision)
  assert.deepEqual(records.inputs, inputs)
  assert.deepEqual(records.plan, plan)
  const checkEnvironment = () => {
    assert.deepEqual(code(), records.code)
    if (records.playwright)
      assert.equal(
        json(join(root, 'lab/node_modules/playwright-core/package.json')).version,
        records.playwright,
      )
    const current = environment(dir)
    checkHost(records.env, current, action, records.started)
    return current
  }
  const project = (id) => join(work, id)
  const source = (id) => tree(project(id), ['node_modules', 'dist', '.home'])
  const saveRecords = () => save(file, records)
  const validateSources = (ids) => {
    for (const id of ids) {
      const row = records.projects[id] ?? records.controls[id]
      assert.deepEqual(hashes(source(id)), inputs[id], id + ' source')
      assert.deepEqual(inventory(source(id)), row.source)
      assert.deepEqual(dependencies(project(id)), row.dependencies)
      assert.deepEqual(distribution(project(id)), row.dist)
    }
  }
  if (!prep) {
    for (const [stage, name] of [
      ['A', 'baseline'],
      ['B', 'maintenance'],
    ]) {
      const original = json(join(root, 'evidence', name + '.json')).projects
      for (const [arm, projectName] of Object.entries(arms))
        assert.equal(records.windows[stage][arm], original[projectName].browser.gzipBytes)
    }
  }
  if (action === 'verify') {
    validateSources(Object.keys(projects))
    if (records.code['protocol.md'] === code()['protocol.md']) assert.deepEqual(code(), records.code)
    else assert.deepEqual(historicalCode('mac-a-e', code()), records.code)
    const result = verify(records, fixture)
    assert.deepEqual(result, json(join(dir, 'summary.json')))
    checkReport('mac-a-e/evidence/mac-a-e-002/comparison.svg', text(join(dir, 'comparison.svg')), chart(result))
    checkReport('mac-a-e/evidence/mac-a-e-002/SUMMARY.md', text(join(dir, 'SUMMARY.md')), render(result))
    console.log('Verified source, builds, browser records and reports.')
    return
  }
  const initialHost = checkEnvironment()
  const npm = realpathSync(command('which', 'npm'))
  const envFor = (path) => ({
    PATH: process.env.PATH,
    HOME: join(path, '.home'),
    TMPDIR: join(path, '.home'),
    LANG: 'en_US.UTF-8',
    TZ: 'UTC',
    npm_config_offline: 'true',
    npm_config_audit: 'false',
  })
  const install = async (path) => {
    await child(
      [process.execPath, npm, 'ci', '--ignore-scripts', '--no-audit', '--no-fund'],
      path,
      300000,
      process.env,
      log,
    )
  }
  const rowFor = (id) => records.projects[id] ?? records.controls[id]
  const invoke = async (id, script) => {
    const path = project(id)
    const raw = await child(sandbox(path, npm, script), path, 65000, envFor(path), log)
    return JSON.parse(raw.split('\n').at(-1))
  }
  const browser = async (id, suite) => {
    const path = project(id)
    const result = JSON.parse(
      (
        await child(
          [process.execPath, join(here, 'browser.mjs'), root, join(path, 'dist'), suite],
          path,
          suite === 'initial' ? 45000 : 180000,
          envFor(path),
          log,
        )
      )
        .split('\n')
        .at(-1),
    )
    assert.equal(result.chrome, records.env.chrome)
    return result
  }
  const mark = (step, id) => {
    records.sequence.push([step, id])
    saveRecords()
  }
  async function prepare(id) {
    const path = project(id)
    const collection = id[0] === 'X' ? records.controls : records.projects
    const row = (collection[id] = {
      source: inventory(projects[id]),
      suites: {},
      loads: [],
      parent: { A: null, B: 'A1', C: 'B1', D: 'C1', E: 'D1', X: 'E1' }[id[0]],
    })
    mark('prepare', id)
    materialize(path, projects[id])
    mkdirSync(join(path, '.home'))
    await install(path)
    assert.deepEqual(hashes(source(id)), inputs[id])
    row.dependencies = dependencies(path)
    row.typecheck = await invoke(id, 'typecheck')
    saveRecords()
    assert.equal(row.typecheck.exit, 0, id + ' typecheck')
  }
  async function build(id) {
    const row = rowFor(id)
    mark('build', id)
    row.build = await invoke(id, 'build')
    saveRecords()
    assert.equal(row.build.exit, 0, id + ' build')
    row.dist = distribution(project(id))
    saveRecords()
  }
  async function test(id) {
    const row = rowFor(id)
    mark('test', id)
    for (const suite of suites(id[0])) {
      row.suites[suite] = await browser(id, suite)
      saveRecords()
    }
    if (id[0] === 'X') validateControl(row)
  }
  async function navigate(id) {
    const row = rowFor(id)
    mark('load', id)
    const page = await browser(id, 'initial')
    row.loads.push(page)
    saveRecords()
    checkPage(id, page, row.dist, fixture)
  }
  try {
    if (prep) {
      saveRecords()
      await child([process.execPath, '--test', join(here, 'test.mjs')], here, 60000, process.env, log)
      await install(join(root, 'lab'))
      records.playwright = json(join(root, 'lab/node_modules/playwright-core/package.json')).version
      for (const [stage, name] of [
        ['A', 'baseline'],
        ['B', 'maintenance'],
      ]) {
        const original = json(join(root, 'evidence', name + '.json')).projects
        records.windows[stage] = Object.fromEntries(
          Object.entries(arms).map(([arm, name]) => [arm, original[name].browser.gzipBytes]),
        )
      }
      for (const id of plan.controls) {
        await prepare(id)
        await build(id)
        await test(id)
      }
      validateSources(plan.controls)
      checkEnvironment()
      records.ready = true
      saveRecords()
      save(join(dir, 'ready.json'), { hash: sha(readFileSync(file)) })
      console.log('Preflight passed. No measured builds started.')
      return
    }
    assert(records.ready && !records.started)
    assert.equal(json(join(dir, 'ready.json')).hash, sha(readFileSync(file)))
    validateSources(plan.controls)
    for (const id of plan.controls) validateControl(rowFor(id))
    writeFileSync(join(dir, 'started'), new Date().toISOString(), { flag: 'wx' })
    records.preflightEnv = records.env
    records.env = initialHost
    records.started = true
    for (const id of plan.main) await prepare(id)
    for (const id of plan.main) await build(id)
    for (const id of plan.main) await test(id)
    for (const [index, block] of records.blocks.entries()) {
      checkEnvironment()
      block.thermal = null
      try {
        const readings = command('pmset', '-g', 'therm')
          .split('\n')
          .filter((l) => /CPU_|GPU_|thermal level/i.test(l))
        if (readings.length) block.thermal = readings
      } catch {
        /* Optional, unavailable on some Apple Silicon hosts. */
      }
      block.power = command('pmset', '-g', 'batt').split('\n')[0]
      block.load = command('sysctl', '-n', 'vm.loadavg')
      for (const id of block.order) {
        mark('timed-' + (index + 1), id)
        const sample = { id, ...(await invoke(id, 'build')) }
        block.samples.push(sample)
        if (sample.exit === 0) {
          sample.dist = distribution(project(id))
          if (JSON.stringify(sample.dist) !== JSON.stringify(rowFor(id).dist)) {
            cpSync(join(project(id), 'dist'), join(dir, 'variants', index + '-' + id), { recursive: true })
          }
        }
        saveRecords()
      }
      console.log('Completed block', index + 1)
    }
    for (const order of plan.blocks.slice(0, 3)) for (const id of order) await navigate(id)
    for (const id of plan.extra) {
      await prepare(id)
      await build(id)
      await test(id)
    }
    for (let i = 0; i < 3; i++) for (const id of plan.extra) await navigate(id)
    checkEnvironment()
    validateSources(Object.keys(projects))
    verifyArchive(root)
    records.finished = true
    saveRecords()
    const result = verify(records, fixture)
    save(join(dir, 'summary.json'), result)
    writeFileSync(join(dir, 'comparison.svg'), chart(result), { flag: 'wx' })
    writeFileSync(join(dir, 'SUMMARY.md'), render(result), { flag: 'wx' })
    console.log('Completed. Check SUMMARY.md and records.json.')
  } catch (error) {
    save(join(dir, 'failure-' + Date.now() + '.json'), {
      step: records.sequence.at(-1),
      reason: error.message.slice(0, 500),
    })
    throw error
  }
}
main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
