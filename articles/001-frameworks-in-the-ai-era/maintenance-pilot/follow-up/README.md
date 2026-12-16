# Maintenance and repair measurements

[Findings](SUMMARY.md) · [Frozen protocol](protocol.md) · [Recorded rows and medians](table.json)

The tasks are [D](D.md), [E](E.md) and [fix](fix.md). Each phase directory has two
snapshots, a manifest with the parent pair number and source hashes, runs with the
unmodified response files and CLI metadata, and external results for each control
and candidate. Apply a run's files over its own snapshot to get the complete source.
The two project names are vanilla-typescript and react-typescript.

## Verify the archived inputs and results

Use the C pilot environment (Windows, Node 26, npm 11, local Chrome stable, Python 3.15
for generation only). From the article directory run npm ci --ignore-scripts --no-audit
--no-fund in lab and both demos if the matching node_modules are absent. Return to this
follow-up directory. Only the original external tests and warm dependencies are reused.
The CLI and browser measurements run separately.

```powershell
node ../evaluate.mjs verify
node evaluate.mjs D verify
node evaluate.mjs E verify
node evaluate.mjs fix verify
node table.mjs
```

The first command verifies the inherited C pilot. The next three verify the frozen
inputs. The last checks candidate hashes against evaluation records and rebuilds
table.json from the original observations. Frozen protocol and test manifest SHA-256
after LF normalization is bfb2961bb424b221dfa0c57b2248cd0503f8b90077ef5e7749f11241fccfa115.

## Replay archived candidates without model calls

Start in this folder. Use a fresh sibling under maintenance-pilot so relative imports
and the original project directories stay intact. The scripts reject existing output
directories. Check adequate disk space for separate warm dependency copies.

```powershell
$original = (Get-Location).Path
$copy = New-Item -ItemType Directory -Path (Join-Path .. ([guid]::NewGuid().ToString()))
Copy-Item -Path *.mjs,*.md,pilot.py -Destination $copy.FullName
Push-Location $copy.FullName
foreach ($phase in 'D','E','fix') {
  node evaluate.mjs $phase freeze
  if ($LASTEXITCODE) { throw 'Input freeze failed' }
  if ((Get-FileHash "$phase/manifest.json").Hash -ne (Get-FileHash "$original/$phase/manifest.json").Hash) {
    throw 'Different inputs or parent selection'
  }
  node evaluate.mjs $phase before
  Copy-Item -LiteralPath "$original/$phase/runs" -Destination $phase -Recurse
  foreach ($pair in 'pair1','pair2','pair3') {
    node evaluate.mjs $phase $pair
    if ($LASTEXITCODE) { throw 'Evaluation failed' }
  }
}
node table.mjs
Pop-Location
```

The original timing, diff and usage are reused during replay. Compare functional
outcomes with the archive. Tests stop on the first failure within each suite.
A failed assertion is recorded in JSON even when the evaluator exits normally.
To inspect one built candidate interactively, enter its .replay/phase/pair/project
directory and run npm run preview -- --host 127.0.0.1 in a fresh browser context.

## Independent generation

This consumes ChatGPT subscription capacity. In a separate fresh sibling use the same
freeze and control commands. Skip copying runs and comparing new downstream snapshot
hashes to the originals. After checking each control, run
`py -3 -B pilot.py D pair1` then `node evaluate.mjs D pair1`, substituting the phase
and pair each time. Inspect returned changes before execution. Use all three pairs
before advancing. Each subsequent freeze needs a passing matched pair. If an independent
implementation changes the structure of the URL reader, the seeded mutation can fail
its precondition. Do not silently substitute another defect.

The browser checks for B and C import the original suites. The new suites use a fresh
Chrome context and intercept local requests to serve the production output, including
the real catalog fixture. No external service participates in application tests.
The E phase also runs the targeted history test on healthy code before fault injection.
The fix controls are expected to fail that test and the overlapping C history check.
Commands and input construction are in pilot.py and evaluate.mjs. Only parsed metrics
and returned code are retained, with no raw event streams.
