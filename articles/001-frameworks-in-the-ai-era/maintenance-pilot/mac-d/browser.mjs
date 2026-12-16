import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {chromium} from '../../lab/node_modules/playwright-core/index.mjs'

async function smoke(browser, dist) {
  const page = await browser.newPage({serviceWorkers: 'block'})
  page.setDefaultTimeout(3500)
  const origin = 'http://127.0.0.1:4173'
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    const file = url.pathname.slice(1) || 'index.html'
    if (url.origin !== origin || !/^(index\.html|catalog\.json|assets\/[\w.-]+)$/.test(file))
      return route.abort()
    const contentType = {html:'text/html', js:'text/javascript', css:'text/css',
      json:'application/json'}[file.split('.').at(-1)]
    try { return route.fulfill({contentType, body:readFileSync(join(dist,file))}) }
    catch { return route.abort() }
  })
  const control = (role,name) => page.getByRole(role,{name,exact:true})
  const count = n => page.getByText(n+' selected',{exact:true}).waitFor()
  await page.goto(origin)
  await control('list','Notes').getByRole('listitem').first().waitFor()
  assert.equal(await control('checkbox','Select Pine trails').count(),1,'missing selection')
  await control('checkbox','Select Pine trails').check()
  await count(1)
  await control('button','Star selected').click()
  await control('checkbox','Starred only').check()
  assert.deepEqual(await control('list','Notes').getByRole('listitem').allTextContents(),['Pine trailsLand'])
  await control('button','Clear selection').click()
  await count(0)
}

const [, , mode, dist] = process.argv
const chrome = await chromium.launch({channel:'chrome'})
// All inherited suites use loopback. Keep the tests unchanged and block other origins.
async function newContext(options = {}) {
  const context = await chrome.newContext({...options, serviceWorkers:'block'})
  await context.route('**/*', route => {
    const url = new URL(route.request().url())
    return url.protocol === 'http:' && url.hostname === '127.0.0.1' ? route.continue() : route.abort()
  })
  await context.routeWebSocket('**/*', socket => socket.close())
  return context
}
const browser = {
  newContext,
  newPage: async options => (await newContext(options)).newPage(),
  version: () => chrome.version(),
  close: () => chrome.close()
}
const result = {chrome:browser.version(), protocol:'mac-d/0.2'}
try {
  const suites = {}
  if (mode === 'dev') suites.smoke = async () => smoke(browser,dist)
  else {
    assert.equal(mode,'final')
    const {inspect, views} = await import('./keyboard.mjs')
    const {exercise} = await import('../follow-up/checks.mjs')
    suites.B = async entry => { entry.checks = (await inspect(browser,dist,true)).checks }
    suites.C = entry => views(browser,dist,entry.checks)
    suites.D = entry => exercise(browser,dist,'D',entry.checks)
  }
  for (const [name,run] of Object.entries(suites)) {
    const entry = result[name] = {checks:[],pass:false}
    try {
      await run(entry)
      entry.pass = true
    } catch (error) {
      entry.reason = error.message.split('\n')[0].replaceAll(dist,'<dist>').slice(0,2000)
    }
  }
  console.log(JSON.stringify(result))
} finally { await browser.close() }
