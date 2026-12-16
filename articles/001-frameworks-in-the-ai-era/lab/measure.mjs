import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { arch, cpus, platform, release, totalmem } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright-core'
import { inspect } from './browser.mjs'

const phase = process.argv[2]
assert(['baseline', 'maintenance'].includes(phase), 'Use npm run measure -- baseline|maintenance')
const root = resolve(import.meta.dirname, '..')
const target = join(root, phase === 'baseline' ? 'baseline' : 'demos')
const out = join(root, '.replay')
const names = ['vanilla-typescript', 'react-typescript']
const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n')
const json = file => JSON.parse(read(file))
const hash = file => createHash('sha256').update(read(file)).digest('hex')
const protocol = read(join(root, 'protocol.md'))
const fixture = JSON.parse(protocol.split('```json')[1].split('```')[0])
const env = {
  os: [platform(), release(), arch()], cpu: cpus()[0].model, logicalCpus: cpus().length,
  memoryGiB: +(totalmem() / 2 ** 30).toFixed(1), node: process.version,
  npm: process.env.npm_config_user_agent.split(' ')[0], zlib: process.versions.zlib,
  playwrightCore: json(join(import.meta.dirname, 'node_modules/playwright-core/package.json')).version
}

function inventory(dir) {
  const pkg = json(join(dir, 'package.json'))
  const installed = json(join(dir, 'node_modules/.package-lock.json')).packages
  const dependencies = { runtimeDirect: [], runtimeTransitive: [], devDirect: [], devTransitive: [] }
  for (const [path, entry] of Object.entries(installed)) {
    const direct = Object.keys((entry.dev ? pkg.devDependencies : pkg.dependencies) ?? {})
      .some(name => path === 'node_modules/' + name)
    const group = (entry.dev ? 'dev' : 'runtime') + (direct ? 'Direct' : 'Transitive')
    dependencies[group].push(path.slice(13) + '@' + entry.version)
  }
  const lines = { application: {}, configuration: {} }
  const files = ['index.html', 'package.json', 'package-lock.json', 'tsconfig.json', 'README.md',
    ...readdirSync(join(dir, 'src')).map(file => 'src/' + file)]
  const data = phase === 'baseline' ? 'src/catalog.json' : 'public/catalog.json'
  if (phase === 'maintenance') files.push(data)
  assert.deepEqual(json(join(dir, data)), fixture)
  const sha256 = {}
  for (const file of files) {
    const path = join(dir, file)
    sha256[file] = hash(path)
    if (['package-lock.json', 'README.md', data].includes(file)) continue
    const category = file.endsWith('.json') ? 'configuration' : 'application'
    lines[category][file] = read(path).split('\n').filter(line => line.trim()).length
  }
  const totals = (obj, count) => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, count(v)]))
  return {
    sha256, dependencies, counts: totals(dependencies, v => v.length),
    lines, lineCounts: totals(lines, v => Object.values(v).reduce((a, b) => a + b, 0))
  }
}

function run(name, script) {
  const start = performance.now()
  const result = spawnSync(process.execPath, [process.env.npm_execpath, 'run', script], {
    cwd: join(target, name), encoding: 'utf8', windowsHide: true
  })
  const ms = +(performance.now() - start).toFixed(1)
  console.log(name, script, result.status, ms)
  if (result.status !== 0) throw result.error ?? new Error(result.stdout + result.stderr)
  return { exit: result.status, ms }
}

const report = {
  phase, started: new Date().toISOString(), env,
  hashes: Object.fromEntries(['protocol.md', 'lab/measure.mjs', 'lab/browser.mjs',
    'lab/package.json', 'lab/package-lock.json'].map(file => [file, hash(join(root, file))])),
  commands: ['npm ci --ignore-scripts --no-audit --no-fund', 'npm run typecheck', 'npm run build',
    'npm run measure -- ' + phase],
  agentCost: null, projects: {}, order: []
}
for (const name of names) {
  report.projects[name] = { ...inventory(join(target, name)), typecheck: run(name, 'typecheck'), builds: [] }
}
for (const name of names) report.projects[name].warmup = run(name, 'build')
for (let i = 0; i < 6; i++) {
  for (const name of i % 2 ? names.toReversed() : names) {
    report.order.push(name)
    report.projects[name].builds.push(run(name, 'build'))
  }
}

const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  env.chrome = browser.version()
  for (const name of names) {
    const project = report.projects[name]
    const ms = project.builds.map(b => b.ms).sort((a, b) => a - b)
    project.medianMs = +((ms[2] + ms[3]) / 2).toFixed(2)
    project.browser = await inspect(browser, join(target, name, 'dist'), phase === 'maintenance')
    console.log(name, project.medianMs, project.lineCounts, project.counts,
      project.browser.gzipBytes, project.browser.checks.length)
  }
} finally {
  await browser.close()
}
report.finished = new Date().toISOString()
mkdirSync(out, { recursive: true })
writeFileSync(join(out, phase + '.json'), JSON.stringify(report, null, 2) + '\n')
