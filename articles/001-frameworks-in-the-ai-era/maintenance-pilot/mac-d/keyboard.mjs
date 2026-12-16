// mac-d v0.2. Only the native select keystrokes differ from Windows.
// Import the hash-verified suites in memory, without editing the archive.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

async function suite(path, changes) {
  let source = readFileSync(new URL(path, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
  for (const [windows, mac] of changes) {
    assert.equal(source.split(windows).length, 2, 'Unexpected keyboard sequence in ' + path)
    source = source.replace(windows, mac)
  }
  return import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'))
}

// Type into the currently focused select. No DOM assignment or synthetic change event.
export const {inspect} = await suite('../../lab/browser.mjs', [
  ["await key('ArrowDown')\n    await key('ArrowDown')", "await key('w')"]
])
export const {views} = await suite('../views.mjs', [
  ["await key('ArrowDown')\n    await land()\n    await tab(name)",
   "await key('t')\n    await land()\n    await tab(name)"],
  ["await key('Home')\n    await key('ArrowDown')", "await key('h')"]
])
