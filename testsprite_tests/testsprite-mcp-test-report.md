# gofunc Test Report

## 1️⃣ Document Metadata

Date: 2026-11-17. Application revision: 8be8203c0fdc8138c449876f927fe2b3ad4f3662.
TestSprite 0.0.48 tested a production UI build on port 7177. A separate local runner on port 7178 executed trusted programs through Brave/Playwright. TestSprite generated Chromium scripts; its cloud browser was not verified as Brave.

Screenshots and raw test artifacts are saved locally in `/Users/atharvamhaske/Documents/gofunc-test-evidence/2026-11-17`.

## 2️⃣ Requirement Validation Summary

| Requirement | TestSprite case | Cloud outcome | Independent local evidence |
| --- | --- | --- | --- |
| Lab navigation | TC001 | Pass | Local trace, scheduler, memory and profiles opened successfully |
| Valid report import | TC004 | Blocked: fixture was displayed as JSON but not downloaded/uploaded | Real worker-pool report imported; 26 visible segments |
| Disconnected runner feedback | TC007 | Pass | Live runner separately tested through actual execution |
| Challenge keyboard search | TC012 | Pass | No independent local assertion for search |
| Example variants | TC013 | Pass at standard viewport | 360/390px: source changes and controls fit without overlap |
| Large editor scrolling | TC017 | Blocked: viewport and metric controls unavailable | 360/390/768/1440px: wheel scroll reaches vertical and horizontal ends without page widening |
| FAQ interaction | TC023 | Pass | Does not establish frame-by-frame animation quality |
| Malformed import recovery | TC024 | Blocked: fixture upload unavailable | Error shown, previous capture retained, valid reimport succeeds |

Local execution also passed:

- Scratch code printed `42`; the final run captured 73 events and rendered 12 visible timeline segments. Counts vary between executions.
- A selected visible interval highlighted correctly; scheduler table rendered 10 goroutines.
- Memory view rendered runtime statistics and 17 heap-related sample bars.
- Allocation/CPU workload produced seven pprof artifacts, a populated function table, and a flamegraph.
- CPU and heap profile imports rendered populated tables and flamegraphs.
- Compile error and one-second timeout returned failed execution reports; a following valid run printed `recovered`.
- No uncaught page errors in the local execution flow.

## 3️⃣ Coverage & Matching Metrics

TestSprite: 5/8 reported Pass, 3/8 Blocked, 0 reported application failures. This is test-case completion, not code coverage or a launch-readiness score. Generated cloud scripts often end with only a URL assertion and rely on the service's visual judgment. TC013's script did not resize its viewport despite the plan requesting mobile checks; use the independent local checks for that claim.

The three cloud coverage gaps were covered locally for JSON report import/recovery and editor scrolling. Raw trace/WASM import, hosted pairing/token revocation, clean checkout setup, physical touch devices, and other browser engines remain unverified in this pass.

## 4️⃣ Key Gaps / Risks

1. Timeline final tick wraps vertically at the results-pane right edge at a 1440px desktop viewport. Reproduce with the scratch trace and default split. Evidence: `timeline.png`.
2. Very short timeline intervals can be covered by adjacent intervals at default zoom, causing pointer selection to fail. A large interval remains selectable. Verify a zoom or nearest-event selection approach before calling this resolved.
3. Memory bars mix heap goal and heap object samples in one chronological series. Separate these categories into labeled series before using the graph to explain memory behavior.
4. The flamegraph renders real data but its scaled SVG text is difficult to read in a narrow pane. Add usable zoom/search and responsive labels before treating rendering success as good usability.

No application code was changed during this test pass. Generated scripts and raw cloud results are preserved in the local evidence folder for review, not promoted into a trusted CI suite.
