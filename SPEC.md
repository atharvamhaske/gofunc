# Go X-Ray Specification

Status: implementation authorized after the design interview. This is the full
product scope, not a claim that the first module implements it.

## Purpose And Goals

Help developers learn Go deeply and investigate unfamiliar applications through
real execution: write, predict, run, observe, explain, modify, compare.
Serve both experienced engineers and learners through concise evidence with
expandable explanations.

- Execute local repositories using explicit commands and user-supplied workloads.
- Support CLI programs, tests, benchmarks, long-running services, external
  dependencies, and distributed systems. Correlate cross-process requests through
  explicit instrumentation, retaining each process's runtime evidence.
- Use stock Go. Apply necessary instrumentation in disposable copies, disclose
  changes and timing effects, and preserve original source locations.
- Expose real traces, goroutine lifecycle, blocking, G-M-P relationships,
  scheduler behavior, memory, GC, pprof, compiler diagnostics, escape analysis,
  SSA, assembly, and race-detector evidence where supported.
- Provide deterministic evidence-backed explanations. Mark observations,
  reconstructions, and conceptual examples distinctly. Unknown causes stay unknown.
- Include interview training, controlled experiments, comparisons, and the
  complete concurrency-pattern package described below.
- Ship local CLI/browser operation on macOS and Linux, plus a Vercel website.

## Execution And Privacy

Local: free-form code editing and explicit repository commands; user supplies
dependency configuration and workload commands. Collection changes happen in a
disposable copy. The application must disclose the local execution boundary.

Website: imported repository source and artifacts remain in the browser with no
server upload or persistence. Hosted execution is separate: invited users run
curated lab variants with validated parameter changes and predefined break-it
mutations. Only the selected example and its parameters go to the runner.
Full source editing and execution require local installation.

Hosted execution requires actual isolation, resource limits, restricted network
and filesystem access, output limits, cleanup, and access control. Vercel hosts
the website; the execution service architecture remains to be verified.

## Interface

Clean white, source-centered developer UI using ReUI as the requested component
direction. A 2D timeline, source inspector, evidence-supported communication
graph, playback, stepping, and source highlighting are in scope. The additional
code-highlighting library the user called “rmx” remains unidentified.

## Pattern Catalog

Initial required inventory from the brief, subject to research corrections:

| Group | Entries |
| --- | --- |
| Foundations | Goroutines, WaitGroup, Mutex, RWMutex, atomics |
| Channels | Unbuffered, buffered, ownership, closing, nil channels, select |
| Core | Worker pool, fan-out, fan-in, pipeline, generator, cancellation, done channel, timeout, semaphore, rate limiter |
| Synchronization | Singleflight, Once, Cond, Pool |
| Advanced | Structured concurrency, bounded concurrency, backpressure, producer/consumer, scheduler work stealing, pipeline cancellation, goroutine leaks, deadlocks, races |
| Advanced channels | Or-done, tee, bridge, multiplexing, demultiplexing, priority select |

Every entry needs executable minimal, realistic, and broken variants;
explanations; an appropriately labeled diagram; predictions; editable local
experiments; supported trace/profile/race views; common mistakes; exercises;
interview questions; and break-it challenges. Explain why a tool does not apply
instead of fabricating evidence. Separate language guarantees, runtime and
library behavior, conventions, and heuristics. Work stealing belongs to the
scheduler, not the application-pattern category.

## Non-Goals

- Fake runtime execution, fabricated causality, or guaranteed reconstruction of
  details absent from collected evidence.
- A replacement compiler, profiler, or scheduler; patched Go runtimes.
- Automatic discovery of meaningful workloads or external dependency setup.
- Arbitrary remote repository execution or full source editing in hosted labs.
- Server storage of imported private artifacts, cloud history, and accounts for
  artifact storage. Hosted-run access control remains required.
- 3D visualization and Windows support in this release.
- LLM-generated runtime facts. Any optional explanatory layer cannot replace evidence.
- GitHub URL execution in this release; explicitly deferred.

## Acceptance Criteria

1. Open locally, edit executable Go, predict behavior, capture a real trace,
   inspect a goroutine event and its evidence, change code, and compare runs.
2. Select each catalog entry and exercise its three variants and learning tasks.
3. Execute representative commands, tests, benchmarks, services with dependencies,
   and an instrumented distributed example. Explain correlation gaps explicitly.
4. Verify trace interpretation against Go tooling, compiler output against the
   real compiler, and race findings against actual detector reports.
5. Test malformed input, failures, cancellation, resource limits, incomplete
   artifacts, unsupported versions, and fixture-based event reconstruction.
6. Demonstrate browser-only artifact analysis and separately authenticated,
   isolated hosted execution of curated labs.
7. Keep original repository files unchanged; disclose instrumentation and any
   missing evidence or reduced detail. Never silently discard trace events.

## Delivery And Open Decisions

The user requested the whole feature scope in one implementation effort with
build-test-fix validation, subsequently authorizing the browser UI, CLI, OpenTUI interface, and remaining
modules together.

Unresolved: hosted monthly budget (the answer did not supply a number), execution
provider, exact supported Go versions, trace-size/performance limits, and the
unnamed highlighting library. Measure performance on the user's Mac first.
Do not incur hosted costs or claim unrestricted input support from these gaps.

Current implementation and explicit remaining gaps are recorded in README.md.
The full acceptance criteria above remain the target; this build does not yet
satisfy service orchestration or all analytical
views. Vercel deployment remains unverified.
