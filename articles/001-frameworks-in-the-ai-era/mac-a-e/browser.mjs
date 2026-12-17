import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'
import { groups, sha, zip } from './model.mjs'

const options = {
  viewport: { width: 1280, height: 800 },
  deviceScaleFactor: 1,
  locale: 'en-US',
  timezoneId: 'UTC',
  serviceWorkers: 'block',
}
const mime = { html: 'text/html', css: 'text/css', json: 'application/json', js: 'text/javascript' }
const root = process.argv[2],
  dist = process.argv[3],
  suite = process.argv[4]
assert(root && dist && (suite === 'initial' || Object.hasOwn(groups, suite)), 'internal browser worker')
const load = (name) => import(pathToFileURL(join(root, name)))
const { chromium } = await load('lab/node_modules/playwright-core/index.mjs')
const chrome = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'],
})
process.on('SIGTERM', () => chrome.close().finally(() => process.exit(124)))

async function functional() {
  const { inspect, views } = await load('maintenance-pilot/mac-d/keyboard.mjs')
  const { exercise } = await load('maintenance-pilot/follow-up/checks.mjs')
  async function newContext(extra = {}) {
    const context = await chrome.newContext({ ...options, ...extra })
    await context.route('**/*', (route) => {
      const url = new URL(route.request().url())
      return url.protocol === 'http:' && url.hostname === '127.0.0.1' ? route.continue() : route.abort()
    })
    await context.routeWebSocket('**/*', (socket) => socket.close())
    return context
  }
  const browser = { newContext, newPage: async () => (await newContext()).newPage() }
  let checks = []
  try {
    if (suite === 'A' || suite === 'B') checks = (await inspect(browser, dist, suite === 'B')).checks
    else if (suite === 'C') await views(browser, dist, checks)
    else await exercise(browser, dist, suite, checks)
    assert.equal(checks.length, groups[suite])
    return { checks, pass: true }
  } catch (error) {
    return {
      checks,
      pass: false,
      reason: error.message.split('\n')[0].replaceAll(dist, '<dist>').slice(0, 200),
    }
  }
}

async function navigation() {
  const server = [],
    faults = []
  const http = createServer((req, res) => {
    const path = req.url,
      file = path === '/' ? 'index.html' : path.slice(1)
    if (req.method !== 'GET' || !/^(index\.html|catalog\.json|assets\/[\w.-]+)$/.test(file)) {
      faults.push('unexpected path')
      res.writeHead(404).end()
      return
    }
    try {
      const raw = readFileSync(join(dist, file)),
        body = zip(raw)
      const type = mime[file.split('.').at(-1)] ?? 'application/octet-stream'
      server.push({ path, status: 200, type, raw: raw.length, gzip: body.length, sha256: sha(raw) })
      res
        .writeHead(200, {
          'Content-Type': type,
          'Content-Encoding': 'gzip',
          'Content-Length': body.length,
          'Cache-Control': 'no-store',
          'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; connect-src 'self'",
        })
        .end(body)
    } catch {
      faults.push('missing file')
      res.writeHead(404).end()
    }
  })
  http.listen(0, '127.0.0.1')
  await once(http, 'listening')
  const origin = 'http://127.0.0.1:' + http.address().port
  const context = await chrome.newContext(options)
  try {
    const page = await context.newPage()
    page.setDefaultTimeout(30000)
    const active = new Set()
    let last = performance.now()
    page.on('request', (req) => {
      if (new URL(req.url()).origin !== origin || req.redirectedFrom())
        faults.push('external or redirected request')
      active.add(req)
    })
    page.on('requestfinished', (req) => {
      active.delete(req)
      last = performance.now()
    })
    page.on('requestfailed', (req) => {
      active.delete(req)
      faults.push('failed request')
    })
    page.on('pageerror', () => faults.push('page error'))
    page.on('response', (response) => {
      if (response.status() !== 200) faults.push('HTTP error')
    })
    const start = performance.now()
    await page.goto(origin + '/', { waitUntil: 'load' })
    const rows = page.getByRole('list', { name: 'Notes' }).getByRole('listitem')
    await rows.nth(8).waitFor()
    while (active.size || performance.now() - last < 1000) {
      assert(performance.now() - start < 30000, 'network timeout')
      await delay(25)
    }
    const titles = await rows.allTextContents()
    const label = await page.getByRole('status').textContent()
    const timing = await page.evaluate(() =>
      ['navigation', 'resource'].flatMap((kind) =>
        performance.getEntriesByType(kind).map((e) => {
          const url = new URL(e.name)
          return {
            navigation: kind === 'navigation',
            path: url.pathname + url.search,
            sameOrigin: url.origin === location.origin,
            encodedBodySize: e.encodedBodySize,
            decodedBodySize: e.decodedBodySize,
            transferSize: e.transferSize,
          }
        }),
      ),
    )
    if (page.url() !== origin + '/' || active.size || performance.now() - last < 1000)
      faults.push('unstable navigation')
    if (performance.now() - start > 30000) faults.push('load timeout')
    return { titles, label, server, timing, faults }
  } finally {
    http.close()
    http.closeAllConnections()
    await context.close()
  }
}

try {
  const result = suite === 'initial' ? await navigation() : await functional()
  console.log(JSON.stringify({ ...result, chrome: chrome.version() }))
} finally {
  await chrome.close()
}
