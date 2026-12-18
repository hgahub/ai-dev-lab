# Recovering series 003 at a session boundary

This one-time procedure followed the original v0.1 runner’s interruption. The last event was at 15:54 and the Mac slept at 16:00. We cannot establish the exact cause. Session 5 lacked a closing calibration. We fixed inclusion rules before analyzing performance.

- Leave mac-user-impact-003 intact. Exclude series 002 entirely.
- Verify locks, opening and closing calibrations, order, blocks and raw events for four complete sessions. Retain 768 visits. Exclude all 13 observations from the interrupted session regardless of outcome.
- Use a new mac-user-impact-003-continued directory. Record the boundary, source log digest and recovery script digest. recovery.json uses zero-based block indices.
- Repeat blocks 17–24 in the planned order with fresh profiles after checking the original host, code, inputs and settings. Warm up and calibrate before and after each session. Allow a ten-minute break between sessions.
- Disclose the extra break and separate launch. Compare sessions 1–4 with 5–6 and inspect starting order. Order balance may differ across subsets. Time and block position cannot be fully separated.

From mac-user-impact with Node 22.21.0, `node recovery/continue.mjs check` checks the prefix offline. The historical command `caffeinate -i node recovery/continue.mjs --resume-003` starts real trials only for the original locked series. A complete unchanged run would also require runner.mjs verify on the new directory.

## Separate sixth session

After session 5 closed, Chrome updated from 159.0.8154.59 to 159.0.8154.108. The environment check stopped the continuation before session 6. The continued directory therefore contains five complete sessions and the refused launch event.

The new Chrome version passed a separate full preflight in mac-user-impact-003-continued-s6. The supplement accepts only this specific version difference between locks. Session 6 followed the original order of blocks 21–24 with its own opening and closing calibrations. Combined records identify Chrome per session. This descriptive comparison departs from the single-version design.

From mac-user-impact with Node 22.21.0, `node recovery/supplement.mjs check` checks sessions 1–5. The original `node recovery/supplement.mjs verify` checks all observations and generated reports using both private folders. Use the original measurement revision for historical recovery commands. The [public verifier](../README.md#verify-the-published-extract) works with the translated reports. The article notes are written separately.
