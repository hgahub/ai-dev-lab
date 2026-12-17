import assert from 'node:assert/strict'
import { readFileSync, readdirSync, lstatSync, mkdirSync, writeFileSync, realpathSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { arms, sha, schedule, packages } from './model.mjs'

export const text = (p) => readFileSync(p, 'utf8').replaceAll('\r\n', '\n')
export const json = (p) => JSON.parse(text(p))
export const hashes = (files) => Object.fromEntries(Object.entries(files).map(([k, v]) => [k, sha(v)]))
export function tree(dir, skip = []) {
  const result = {}
  function visit(path) {
    for (const name of readdirSync(join(dir, path)).sort()) {
      const rel = path ? path + '/' + name : name
      if (skip.includes(rel)) continue
      const full = join(dir, rel),
        info = lstatSync(full)
      if (info.isDirectory()) visit(rel)
      else {
        assert(info.isFile() && info.nlink === 1, 'unexpected file: ' + rel)
        result[rel] = text(full)
      }
    }
  }
  visit('')
  return result
}
function verify(dir, map) {
  for (const [path, hash] of Object.entries(map)) assert.equal(sha(text(join(dir, path))), hash, path)
}
export function materialize(dir, files) {
  for (const [name, value] of Object.entries(files)) {
    const path = join(dir, name)
    assert(path.startsWith(resolve(dir) + '/'))
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, value, { flag: 'wx' })
  }
}

export function assemble(root) {
  const P = join(root, 'maintenance-pilot'),
    F = join(P, 'follow-up')
  const fixture = JSON.parse(text(join(root, 'protocol.md')).split('```json')[1].split('```')[0])
  const plan = schedule(),
    projects = {}
  const cManifest = json(join(P, 'manifest.json'))
  verify(P, cManifest)
  verify(F, json(join(F, 'frozen.json')))
  for (const phase of ['D', 'E', 'fix']) {
    const m = json(join(F, phase, 'manifest.json'))
    assert.equal(m.chosen, 'pair1')
    assert.equal(m.frozen, sha(text(join(F, 'frozen.json'))))
    verify(F, m.hashes)
    assert.deepEqual(
      Object.keys(m.hashes).sort(),
      Object.keys(tree(join(F, phase, 'snapshots')))
        .map((k) => phase + '/snapshots/' + k)
        .sort(),
    )
  }
  for (const [arm, name] of Object.entries(arms)) {
    const get = (phase, n = 1) => projects[phase + n + arm]
    for (const [stage, folder, record] of [
      ['A', 'baseline', 'baseline'],
      ['B', 'demos', 'maintenance'],
    ]) {
      const doc = json(join(root, 'evidence', record + '.json'))
      verify(root, doc.hashes)
      const files = tree(join(root, folder, name))
      assert.deepEqual(hashes(files), doc.projects[name].sha256)
      projects[stage + 1 + arm] = files
    }
    assert.deepEqual(get('B'), tree(join(P, 'snapshots', name)))
    for (const phase of ['C', 'D', 'E']) {
      const dir = phase === 'C' ? P : join(F, phase)
      const snapshot = tree(join(dir, 'snapshots', name))
      const parent = { C: 'B', D: 'C', E: 'D' }[phase]
      assert.deepEqual(snapshot, get(parent))
      for (const n of [1, 2, 3]) {
        const pair = 'pair' + n
        const saved = json(join(dir, 'results', pair + '-' + name + '.json'))
        assert(saved.pass && saved.typecheck === 0 && saved.build === 0)
        assert.equal(saved.manifest, sha(text(join(dir, 'manifest.json'))))
        if (phase === 'C') assert(saved.regression.length === 14 && saved.checks.length === 7)
        const run = join(dir, 'runs', pair, name)
        assert.equal(json(join(run, 'result.json')).status, 'returned')
        const overlay = tree(join(run, 'files'))
        for (const k of Object.keys(overlay)) assert(/^(index\.html|src\/[\w-]+\.(ts|tsx|css))$/.test(k))
        if (phase !== 'C') {
          const prefix = phase + '/runs/' + pair + '/' + name + '/files/'
          assert.deepEqual(
            saved.overlay,
            Object.fromEntries(Object.entries(hashes(overlay)).map(([k, v]) => [prefix + k, v])),
          )
        }
        projects[phase + n + arm] = { ...snapshot, ...overlay }
      }
    }
    const broken = tree(join(F, 'fix/snapshots', name))
    const healthy = get('E')['src/io.ts']
    assert(healthy.includes("params.get('sort')"))
    assert.deepEqual(broken, {
      ...get('E'),
      'src/io.ts': healthy.replace("params.get('sort')", "params.get('order')"),
    })
    projects['X1' + arm] = broken
    for (const id of [...plan.controls, ...plan.main, ...plan.extra].filter((k) => k.endsWith(arm))) {
      const files = projects[id]
      assert.deepEqual(JSON.parse(files[id[0] === 'A' ? 'src/catalog.json' : 'public/catalog.json']), fixture)
      for (const key of ['package.json', 'package-lock.json', 'tsconfig.json'])
        assert.equal(files[key], get('B')[key], id + ' ' + key)
    }
  }
  return { projects, fixture }
}

export function dependencies(dir) {
  const pkg = json(join(dir, 'package.json'))
  const installed = json(join(dir, 'node_modules/.package-lock.json')).packages
  const lock = json(join(dir, 'package-lock.json')).packages
  const result = packages(pkg, installed)
  for (const list of Object.values(result.locations))
    for (const { path, version } of list) {
      const full = realpathSync(join(dir, path))
      assert(full.startsWith(dir + '/node_modules/'))
      assert.equal(json(join(full, 'package.json')).version, version)
      assert.equal(lock[path].version, version)
    }
  for (const name of Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }))
    assert(installed['node_modules/' + name])
  for (const bin of ['vite', 'tsc'])
    assert(realpathSync(join(dir, 'node_modules/.bin', bin)).startsWith(dir + '/node_modules/'))
  return result
}
