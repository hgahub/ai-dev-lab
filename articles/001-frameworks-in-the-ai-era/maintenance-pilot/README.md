# Saved views pilot

Start with [the observations](SUMMARY.md), [protocol](protocol.md), [task](prompt.md)
and [machine-readable table](table.json). All paths below are relative to this directory.

## Check the archive

Run `node evaluate.mjs verify`. It verifies both source trees against the earlier B
measurement and checks the evaluator, old suite, new suite, protocol, prompt and CLI
driver against [manifest.json](manifest.json). Its normalized SHA-256 must be
`fba873db61297ef9249f2eb3c35abedebd8a41f803985b6db5bc0a150b39e381`.
The original setup used `node evaluate.mjs freeze` once. Never regenerate the manifest
to accept a mismatch. The files under runs are changed files only, overlaid on snapshots.
The result.json beside each overlay contains CLI usage and per-file line counts.
The results directory holds the independent build and browser observations.

## Reproduce the evaluations without any model calls

Use Windows, PowerShell, Node 26.13.1, npm 11.20.0 and local Chrome stable
(158.0.8127.89 for the recorded run). Start in maintenance-pilot. The following
creates a disposable copy under ignored .replay, preserving the recorded outputs.
Use a fresh destination each time. The three npm installs populate only the copy.
If the original three projects already have matching installations you may copy
their node_modules directories instead. No external servers are needed after setup.

```powershell
$dest = Join-Path '.replay' ([guid]::NewGuid().ToString())
$pilot = Join-Path $dest 'maintenance-pilot'
New-Item -ItemType Directory -Path $pilot -Force | Out-Null
Copy-Item -Path *.mjs,*.py,manifest.json,protocol.md,prompt.md,snapshots,runs -Destination $pilot -Recurse
foreach ($part in 'lab','demos/vanilla-typescript','demos/react-typescript','evidence') {
  $folder = Join-Path $dest $part
  New-Item -ItemType Directory -Path $folder -Force | Out-Null
  if ($part -eq 'evidence') {
    Copy-Item ../evidence/maintenance.json $folder
    continue
  }
  if ($part -eq 'lab') {
    Copy-Item ../lab/browser.mjs,../lab/package*.json $folder
  } else {
    Copy-Item -Path "../$part/*" -Exclude node_modules,dist -Destination $folder -Recurse
  }
  Push-Location $folder
  npm.cmd ci --ignore-scripts --no-audit --no-fund
  Pop-Location
}
Push-Location $pilot
node evaluate.mjs verify
node evaluate.mjs before
node evaluate.mjs pair1
node evaluate.mjs pair2
node evaluate.mjs pair3
node table.mjs
Pop-Location
```

Check table.json in the fresh copy. A non-passing test is recorded as data.
A suite stops at its first failed assertion. The evaluator refuses to reuse
build directories or overwrite results. To inspect an original built candidate
locally, enter `.replay/pair1/vanilla-typescript` or the corresponding pair and
stack and run `npm run preview -- --host 127.0.0.1`. Use a fresh browser context
per candidate to isolate localStorage.

## Generating independent candidates

The actual generation command was `py -3 -B pilot.py pair1`, then pair2 and pair3
with the same driver (Python 3.15.2 and Codex CLI 0.175.0). This consumes subscription
capacity. Only use in a fresh copy as above **omitting runs from the copy**.
Check the controls first and generate each pair before its evaluation. The driver
requires ChatGPT login and rejects OPENAI_API_KEY. It never writes raw CLI logs.
It passes the same schema and task followed by sorted JSON for the arm's package.json,
tsconfig.json, HTML, source and fixture. No README or lockfile is sent. The CLI
settings are per invocation. Inspect returned code before running it.

All retained source changes are untouched model output. Each files directory can
also be copied over its snapshot in an empty directory for independent use.
