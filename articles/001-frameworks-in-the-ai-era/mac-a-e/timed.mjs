// The parent starts this worker inside sandbox-exec. Only the npm process is timed.
import { spawnSync } from 'node:child_process'
const [npm, script] = process.argv.slice(2)
if (!npm || !['typecheck', 'build'].includes(script)) throw new Error('internal npm worker')
const start = process.hrtime.bigint()
const result = spawnSync(process.execPath, [npm, 'run', script], {
  encoding: 'utf8',
  timeout: 60000,
  killSignal: 'SIGKILL',
})
const ms = Number(process.hrtime.bigint() - start) / 1e6
if (result.status !== 0) process.stderr.write(result.stderr || result.stdout || 'command failed')
console.log(JSON.stringify({ ms, exit: result.status, timeout: result.error?.code === 'ETIMEDOUT' }))
