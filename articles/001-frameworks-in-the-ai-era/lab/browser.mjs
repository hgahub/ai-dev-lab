import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

const all = [
  'Cloud atlasSky', 'Tidal poolsWater', 'Pine trailsLand', 'Night cloudsSky',
  'River stonesWater', 'Dune trailsLand', 'Night tidesWater', 'Lunar phasesSky', 'Moss atlasLand'
]

function serve(dist, sent) {
  const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json' }
  return createServer((req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname
    const file = path === '/' ? 'index.html' : path.slice(1)
    if (!/^(index\.html|catalog\.json|assets\/[\w.-]+\.(js|css))$/.test(file)) {
      res.writeHead(404).end()
      return
    }
    const raw = readFileSync(join(dist, file))
    const body = gzipSync(raw, { level: 6 })
    if (file.endsWith('.js')) sent.push({ path, gzip: body.length, raw: raw.length })
    res.writeHead(200, {
      'Content-Type': types[file.split('.').at(-1)],
      'Content-Encoding': 'gzip', 'Content-Length': body.length, 'Cache-Control': 'no-store'
    })
    res.end(body)
  })
}

export async function inspect(browser, dist, changed) {
  const sent = []
  const server = serve(dist, sent)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const url = 'http://127.0.0.1:' + server.address().port + '/'
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  try {
    const page = await context.newPage()
    page.setDefaultTimeout(5000)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const checks = []
    const role = (type, name) => page.getByRole(type, { name, exact: true })
    const search = role('searchbox', 'Search')
    const topic = role('combobox', 'Topic')
    const status = page.getByRole('status')
    const reset = role('button', 'Reset')
    const rows = role('list', 'Notes').getByRole('listitem')
    const key = name => page.keyboard.press(name)
    const focused = async item => assert(await item.evaluate(el => document.activeElement === el))
    async function results(expected) {
      const n = expected.length
      const label = n ? n + (n === 1 ? ' note' : ' notes') : '0 notes · No matches'
      await status.filter({ hasText: label }).waitFor()
      assert.equal(await status.textContent(), label)
      assert.deepEqual(await rows.allTextContents(), expected)
    }

    await page.goto(url, { waitUntil: 'networkidle' })
    await role('heading', 'Field notes').waitFor()
    await results(all)
    assert.equal(await status.getAttribute('aria-live'), 'polite')
    assert.deepEqual(await topic.locator('option').allTextContents(), ['All topics', 'Sky', 'Water', 'Land'])
    checks.push('heading, labels, options, polite count, nine ordered records')

    const scripts = await page.evaluate(() => performance.getEntriesByType('resource')
      .filter(entry => new URL(entry.name).pathname.endsWith('.js'))
      .map(({ name, encodedBodySize, decodedBodySize, transferSize }) => ({
        path: new URL(name).pathname, encodedBodySize, decodedBodySize, transferSize
      })))
    assert(scripts.length > 0)
    assert.deepEqual(scripts.map(s => ({ path: s.path, gzip: s.encodedBodySize, raw: s.decodedBodySize })), sent)
    const gzipBytes = scripts.reduce((sum, s) => sum + s.encodedBodySize, 0)
    await search.fill('  NiGHt ')
    await results([all[3], all[6]])
    checks.push('trimmed case-insensitive search')
    await key('Tab')
    await focused(topic)
    await key('ArrowDown')
    await key('ArrowDown')
    await results([all[6]])
    checks.push('keyboard selection and AND')
    await key('Tab')
    await focused(reset)
    await key('Enter')
    await focused(search)
    assert.equal(await search.inputValue(), '')
    assert.equal(await topic.inputValue(), '')
    await results(all)
    checks.push('keyboard reset and focus')
    await topic.selectOption('Land')
    await results([all[2], all[5], all[8]])
    checks.push('topic alone')
    await search.fill('xyz')
    await results([])
    checks.push('empty state')
    await reset.click()
    await page.setViewportSize({ width: 360, height: 740 })
    await results(all)
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    checks.push('360px width')

    if (changed) {
      await page.goto(url + '?keep=1&q=night&topic=Water#top')
      await results([all[6]])
      assert.equal(await search.inputValue(), 'night')
      assert.equal(await topic.inputValue(), 'Water')
      checks.push('direct URL')
      const depth = await page.evaluate(() => history.length)
      await search.fill('a & b+#')
      await results([])
      await page.reload()
      await results([])
      assert.equal(await search.inputValue(), 'a & b+#')
      assert.equal(await topic.inputValue(), 'Water')
      await search.fill('atlas')
      await topic.selectOption('Land')
      await results([all[8]])
      await page.reload()
      await results([all[8]])
      assert.equal(await page.evaluate(() => history.length), depth)
      checks.push('reserved characters, reload, no new history entries')
      await reset.click()
      await results(all)
      assert.equal(page.url(), url + '?keep=1#top')
      checks.push('reset preserves unrelated URL state')
      await page.goto(url + '?topic=Unknown')
      await results(all)
      assert.equal(await topic.inputValue(), '')
      checks.push('unknown topic')
      let requests = 0
      const gate = Promise.withResolvers()
      await page.route('**/catalog.json', async route => {
        if (++requests > 1) return route.continue()
        await gate.promise
        await route.fulfill({ status: 503, body: 'Unavailable' })
      })
      await page.goto(url + '?q=night&topic=Water', { waitUntil: 'domcontentloaded' })
      await status.filter({ hasText: 'Loading…' }).waitFor()
      gate.resolve()
      await page.getByRole('alert').filter({ hasText: 'Could not load notes.' }).waitFor()
      assert.equal(await rows.count(), 0)
      checks.push('held request, loading, HTTP 503 alert')
      await reset.focus()
      await key('Tab')
      await focused(role('button', 'Retry'))
      await key('Enter')
      await results([all[6]])
      await focused(search)
      assert.equal(requests, 2)
      checks.push('keyboard retry, real response, preserved filters and focus')
    }
    assert.deepEqual(errors, [])
    checks.push('no page exceptions')
    return { checks, scripts, sent, gzipBytes }
  } finally {
    await context.close()
    server.close()
  }
}
