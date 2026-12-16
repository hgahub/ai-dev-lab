import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright-core'

const root = join(import.meta.dirname, '..')
const win = process.platform === 'win32'
const command = 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const evidence = { command, chrome: browser.version(), runs: [] }
try {
  for (const phase of ['baseline', 'demos']) {
    for (const name of ['vanilla-typescript', 'react-typescript']) {
      const cwd = join(root, phase, name)
      const server = spawn(command, { cwd, shell: true, detached: !win, windowsHide: true })
      const page = await browser.newPage()
      try {
        await new Promise((resolve, reject) => {
          const timeout = setTimeout(() => reject(new Error('Preview timeout')), 15000)
          server.stdout.on('data', chunk => {
            if (chunk.toString().includes('Local:')) {
              clearTimeout(timeout)
              resolve()
            }
          })
          server.stderr.pipe(process.stderr)
          server.once('exit', code => {
            clearTimeout(timeout)
            reject(new Error('Preview exited with ' + code))
          })
        })
        const path = phase === 'baseline' ? '/' : '/?q=night&topic=Water'
        const response = await page.goto('http://127.0.0.1:4173' + path)
        assert.equal(response.status(), 200)
        const rows = page.getByRole('listitem')
        await rows.first().waitFor({ timeout: 5000 })
        const count = await rows.count()
        assert.equal(count, phase === 'baseline' ? 9 : 1)
        if (count === 1) assert.equal(await rows.first().textContent(), 'Night tidesWater')
        await page.getByRole('button', { name: 'Reset' }).click()
        assert.equal(await rows.count(), 9)
        evidence.runs.push({ phase, name, path, status: response.status(), count, afterReset: 9 })
        console.log(phase, name, 'OK')
      } finally {
        await page.close()
        if (server.exitCode === null) {
          if (win) spawnSync('taskkill', ['/pid', String(server.pid), '/t', '/f'], { windowsHide: true })
          else process.kill(-server.pid, 'SIGTERM')
        }
      }
    }
  }
} finally {
  await browser.close()
}
mkdirSync(join(root, '.replay'), { recursive: true })
writeFileSync(join(root, '.replay/preview.json'), JSON.stringify(evidence, null, 2) + '\n')
