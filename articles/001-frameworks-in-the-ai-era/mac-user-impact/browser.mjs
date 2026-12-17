import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { setTimeout as wait } from 'node:timers/promises'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { sha, zip } from '../mac-a-e/model.mjs'
import { conditions, inspect } from './model.mjs'
import { observe } from './observer.mjs'

export function asset(raw, type) {
  const body = zip(raw)
  return { body, type, etag: '"' + sha(body) + '"' }
}
export async function server() {
  const state = {}
  const http = createServer(async (req, res) => {
    const path = req.url
    if (state.calibration && ['/0', '/65536', '/524288'].includes(path)) {
      for await (const chunk of req) void chunk
      res
        .writeHead(200, { 'Cache-Control': 'no-store' })
        .end(Buffer.alloc(req.method === 'POST' ? 0 : Number(path.slice(1))))
      return
    }
    const file = state.files?.[path]
    if (
      !file ||
      req.method !== 'GET' ||
      req.headers.host !== http.address().address + ':' + http.address().port
    ) {
      state.fault = true
      res.writeHead(404).end()
      return
    }
    const conditional = req.headers['if-none-match'] === file.etag
    const status = !state.noStore && conditional ? 304 : 200
    const policy = state.noStore
      ? 'no-store'
      : path.startsWith('/assets/')
        ? 'public, max-age=31536000, immutable'
        : 'no-cache'
    state.log.push({ path, status, conditional, bytes: status === 200 ? file.body.length : 0 })
    res.writeHead(status, {
      'Content-Type': file.type,
      'Cache-Control': policy,
      'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; connect-src 'self'",
      'Content-Encoding': 'gzip',
      ETag: file.etag,
      ...(status === 200 ? { 'Content-Length': file.body.length } : {}),
    })
    res.end(status === 200 ? file.body : undefined)
  })
  http.listen(0, '127.0.0.1')
  await once(http, 'listening')
  return Object.assign(state, {
    origin: 'http://127.0.0.1:' + http.address().port,
    close() {
      http.close()
      http.closeAllConnections()
    },
  })
}
export async function profile(env, fn) {
  const dir = mkdtempSync(join(env.dir, 'chrome-'))
  try {
    return await fn(dir)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
export async function launch(env, dir, p, fn) {
  const context = await env.chromium.launchPersistentContext(dir, {
    channel: 'chrome',
    headless: true,
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
    locale: 'en-US',
    timezoneId: 'UTC',
    serviceWorkers: 'block',
    args: [
      '--disable-background-networking',
      '--no-first-run',
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
      '--proxy-server=http://127.0.0.1:1',
      '--proxy-bypass-list=127.0.0.1',
    ],
  })
  try {
    const [blank] = context.pages()
    assert(context.pages().length === 1 && blank.url() === 'about:blank')
    const page = await context.newPage()
    await page.bringToFront()
    const cdp = await context.newCDPSession(page)
    assert.equal((await cdp.send('Browser.getVersion')).product.split('/').pop(), env.version)
    await cdp.send('Network.enable')
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: false })
    if (p) {
      const { rate, network } = conditions(p)
      await cdp.send('Emulation.setCPUThrottlingRate', { rate })
      await cdp.send('Network.emulateNetworkConditions', network)
    }
    await wait(1000)
    const result = await fn(page, cdp)
    await page.close()
    return result
  } finally {
    await context.close()
  }
}
export async function deadline(fn, ms = 30000) {
  let timer
  try {
    return await Promise.race([
      fn(),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(Error('watchdog')), ms)
      }),
    ])
  } finally {
    clearTimeout(timer)
  }
}
async function navigate(env, page, cdp, id, opt) {
  const s = env.http,
    network = new Map(),
    errors = []
  s.log = []
  s.fault = false
  cdp.on('Network.requestWillBeSent', (e) => {
    const u = new URL(e.request.url)
    if (u.protocol === 'data:') return
    if (u.origin !== s.origin || !Object.hasOwn(s.files, u.pathname) || u.search || e.redirectResponse)
      s.fault = true
    network.set(e.requestId, { path: u.pathname, cached: false, done: false })
  })
  cdp.on('Network.requestServedFromCache', (e) => {
    const r = network.get(e.requestId)
    if (r) r.cached = true
  })
  cdp.on('Network.responseReceived', (e) => {
    const r = network.get(e.requestId)
    if (r) {
      r.cached ||= !!e.response.fromDiskCache
      r.status = e.response.status
    }
  })
  cdp.on('Network.loadingFinished', (e) => {
    const r = network.get(e.requestId)
    if (r) r.done = true
  })
  page.on('pageerror', () => errors.push('application'))
  page.on('requestfailed', () => errors.push('request'))
  const done = Promise.withResolvers()
  await page.exposeBinding('__ready', async (_, point) => {
    if (opt.noInput) return
    try {
      await page.mouse.click(point.x, point.y)
      await page.keyboard.press('m')
    } catch {
      done.resolve('input-error')
    }
  })
  await page.exposeBinding('__done', () => done.resolve(null))
  await page.exposeBinding('__timeout', (_, code) => done.resolve(code))
  await page.addInitScript(observe, { notes: env.notes, stage: id[0], minimal: opt.minimal })
  const start = Date.now()
  await page.goto(s.origin + '/', { waitUntil: 'commit', timeout: 25000 })
  if (opt.noInput) {
    await page.waitForFunction(() => window.__impact?.fcp != null, null, { timeout: 15000 })
    return await page.evaluate(() => window.__impact.fcp)
  }
  let error
  try {
    error = await deadline(() => done.promise, Math.max(1, 26000 - (Date.now() - start)))
  } catch (e) {
    if (e.message !== 'watchdog' || s.fault) throw e
    // Keep unresponsive tasks. A broken browser close still stops the series.
    return {
      error: 'unresponsive',
      metrics: { origin: start },
      server: s.log,
      network: [...network.values()],
      timing: [],
    }
  }
  await wait(2000)
  const { metrics, timing } = await page.evaluate(() => ({
    metrics: window.__snapshot(),
    timing: ['navigation', 'resource'].flatMap((type) =>
      performance
        .getEntriesByType(type)
        .filter((e) => e.name.startsWith(location.origin + '/'))
        .map((e) => ({
          path: new URL(e.name).pathname,
          transfer: e.transferSize,
          encoded: e.encodedBodySize,
          decoded: e.decodedBodySize,
          start: e.startTime,
          end: e.responseEnd,
        })),
    ),
  }))
  assert(!s.fault && metrics.nav === 'navigate' && metrics.persisted === false, 'unexpected navigation')
  if (opt.capture) await page.screenshot({ path: opt.capture })
  error ||=
    errors[0] ??
    (!metrics.focus || !metrics.trusted
      ? 'input'
      : !metrics.urlOK
        ? 'url'
        : !metrics.stable
          ? 'unstable'
          : null)
  return { error, metrics, server: s.log, network: [...network.values()], timing }
}
export async function pair(env, id, p, opt = {}) {
  const files = opt.files ?? env.projects[id]
  Object.assign(env.http, { files, noStore: !!opt.noStore, calibration: false })
  return profile(env, async (dir) => {
    const out = {}
    let closed
    for (const visit of ['H', 'T']) {
      if (visit === 'T') await wait(5000)
      const gap = closed == null ? null : performance.now() - closed
      const row = await launch(env, dir, p, (page, cdp) =>
        deadline(() =>
          navigate(env, page, cdp, id, { ...opt, capture: opt.prefix && opt.prefix + '-' + visit + '.png' }),
        ),
      )
      closed = performance.now()
      row.gap = gap
      row.precedingError = out.H?.error ?? null
      row.id = id
      row.profile = p
      row.visit = visit
      row.identity = env.identity ?? null
      row.audit = inspect(row, Object.keys(files), visit)
      if (!row.error && visit === 'H' && !opt.files) {
        assert(!row.audit.mismatch.length, 'unexpected cold responses')
        assert.equal(
          row.audit.bytes,
          env.reference[id].loads[0].server.reduce((s, x) => s + x.gzip, 0),
        )
      }
      out[visit] = row
      env.record?.({ id, p, visit, row })
      if (opt.single) break
    }
    return out
  })
}
export async function fcp(env, id, p, minimal) {
  Object.assign(env.http, { files: env.projects[id], noStore: false, calibration: false })
  return profile(env, (dir) =>
    launch(env, dir, p, (page, cdp) =>
      deadline(() => navigate(env, page, cdp, id, { minimal, noInput: true })),
    ),
  )
}
