<div align="center">

<h1>gofunc</h1>

<p>See what your Go code does while it runs.<br>
Follow goroutines, inspect memory use, and find expensive functions in real traces and profiles.</p>

<p>
<a href="#run-locally">Run locally</a> ·
<a href="#a-tour-of-the-lab">Take a tour</a> ·
<a href="docs/RUNBOOK.md">Setup guide</a> ·
<a href="docs/E2E-RUNBOOK.md">Testing guide</a>
</p>

<sub>Browser workspace · terminal UI · Go CLI</sub>

</div>

<p align="center">
<img src="docs/readme/workspace.png" alt="gofunc running the Scheduler Distribution example, with editable Go source beside its captured goroutine timeline" width="100%">
<br><sub>A real Scheduler Distribution capture. Change the code, run it, and inspect what changed.</sub>
</p>

## What It Does

gofunc is a Go runtime laboratory for learning concurrency and investigating your own code. Start with a built-in example or run a workload from a local repository. Inspect the resulting trace, profile, and compiler output in one workspace.

Code runs through your local Go toolchain. You can also import existing trace and pprof files into the browser without connecting a runner.

| You Want To | Use |
| --- | --- |
| See when goroutines run, wait, or become runnable | A coloured timeline with event stepping, stacks, and source context |
| Inspect scheduler activity | A filterable G-M-P table and the processor/thread context recorded for an event |
| Find expensive functions | Profile tables and multicolour flamegraphs with self and cumulative sample weights |
| Investigate allocations | Heap samples, recorded GC targets, memory profiles, and escape analysis |
| Learn a concurrency pattern | 46 labs with minimal, realistic, and broken variants, exercises, and explanations |
| Work with your own repository | Local CLI commands, the terminal UI, or the browser runner |

## Contents

- [Run locally](#run-locally)
- [A tour of the lab](#a-tour-of-the-lab)
- [CLI and terminal UI](#cli-and-terminal-ui)
- [Engineering tools](#engineering-tools)
- [Website and hosted labs](#website-and-hosted-labs)
- [Evidence and current limits](#evidence-and-current-limits)
- [Validation](#validation)
- [Vercel website with local execution](#vercel-website-with-local-execution)

## Run Locally

Requires Go 1.26.5, Bun 1.3+, and macOS or Linux. From your checkout:

```sh
bun install --frozen-lockfile
make dev
```

Open [localhost:7070](http://localhost:7070), choose a pattern, and select Run experiment.

On a memory-constrained machine, use `make LOW_MEMORY=1 dev`. This limits build concurrency, so cold builds take longer. It does not change experiment execution. After building, `./bin/gofunc serve` starts the UI without rebuilding.

See the [operations runbook](docs/RUNBOOK.md) for runner settings, ports, pairing, and troubleshooting.

## A Tour Of The Lab

Screenshots below are from local runs and imported profiles, not mock data. Open an image to view it at full resolution.

### Follow Goroutine Activity

Read each goroutine's state along the time axis. Select an interval to inspect the recorded event, or step through events with the playback controls. Running, runnable, waiting, and syscall states have distinct colours.

<img src="docs/readme/timeline.png" alt="Scheduler Distribution goroutine waterfall showing recorded running and waiting intervals along a shared time axis" width="100%">

### Inspect The Scheduler

Filter goroutines, compare their running and waiting time, and open the event inspector. G, P, and M identify the goroutine, processor, and OS thread observed at that event; they are not permanent assignments.

<img src="docs/readme/scheduler.png" alt="G-M-P table with a selected goroutine and its recorded processor, OS thread, and event details" width="100%">

### Read Memory And Profile Evidence

Heap charts show recorded samples alongside the GC target. Flamegraph width represents sample weight, not elapsed time. Select a frame to read its full name, share of the total, and self weight.

<img src="docs/readme/memory.png" alt="Blue heap memory samples with a violet dashed GC target" width="100%">

Heap in use and the last recorded GC target from a local run.

<img src="docs/readme/flamegraph.png" alt="Multicolour heap profile flamegraph with function labels and selected-frame sample weights" width="100%">

Function stacks from an imported heap profile, with self and cumulative weights.


Open either image for a closer look. Hover or focus a flamegraph frame for a tooltip; click or tap to keep its details visible.

## CLI And Terminal UI

Both use the same Go collection engine. Choose the interface that fits the task:

| Interface | Use It For |
| --- | --- |
| CLI | One-shot commands, shell scripts, and saving captures for later inspection |
| TUI | Choosing labs, editing source, and inspecting events interactively without leaving the terminal |

<img src="docs/readme/tui.png" alt="gofunc terminal UI showing Worker Pool source, 14 goroutines, captured events, and program output" width="100%">

<sub>OpenTUI render of a real local Worker Pool report, captured at 2× resolution.</sub>

Capture evidence from your own workload or run a bundled lab:

```sh
make build
./bin/gofunc labs
./bin/gofunc lab worker-pool > worker-pool.gofunc.json
./bin/gofunc trace -dir /absolute/path/to/repo -- go test .
./bin/gofunc trace -dir /absolute/path/to/repo -entry ./cmd/service -- go run ./cmd/service
./bin/gofunc race -dir /absolute/path/to/repo -- go test ./...
./bin/gofunc inspect capture.trace > normalized.json
```

Repository commands run in disposable copies with your user permissions. Supply your workload and dependencies. Main-package instrumentation needs a package command such as `go run .`, rather than `go run main.go`.

For the terminal UI:

```sh
make tui
# Or open a repository workload:
bun run tui --dir /absolute/path/to/repo --command '["go","test","."]'
```

| Key | Action |
| --- | --- |
| `r` | Run |
| `m` / `v` | Change tool / variant |
| `Tab` / `e` | Change focus / edit source |
| `s` | Save a report |
| `Escape` / `q` | Cancel / quit |

## Engineering Tools

Open the browser's Tools tab, cycle modes with `m` in OpenTUI, or select a CLI
mode. Tests and benchmarks require existing test functions in the selected
repository package. Runtime metrics are completion snapshots, not a live feed.

| Modes | Evidence |
| --- | --- |
| `trace`, `profile` / `pprof`, `metrics` | Runtime trace, seven pprof profile types, all available runtime metrics |
| `test`, `bench`, `coverage`, `fuzz` | Test JSON, three benchmark samples, atomic coverage, bounded fuzzing |
| `vet`, `packages`, `build`, `pgo` | Static diagnostics, dependencies, build commands, automatic PGO profile selection |
| `toolexec` | Built-in forwarding wrapper; JSONL tool arguments, package, duration, and exit status |
| `race`, `checkptr`, `asan`, `msan` | Detector output; sanitizer availability depends on the platform and C toolchain |
| `tools`, `tool` | Installed tool inventory and explicit native `go tool` execution |

```sh
./bin/gofunc metrics -dir /path/to/repo -entry ./cmd/service
./bin/gofunc bench -dir /path/to/repo -entry ./pkg
./bin/gofunc coverage -dir /path/to/repo -entry ./pkg
./bin/gofunc fuzz -dir /path/to/repo -entry ./pkg -function FuzzDecode
./bin/gofunc toolexec -dir /path/to/repo -timeout 120000
./bin/gofunc tools
./bin/gofunc tool -dir /path/to/profiles -- pprof -top cpu.pprof
./bin/gofunc tool -dir /path/to/repo -- cover -func coverage.out
bun run tui --mode metrics
```

`tool` forwards explicit arguments to an installed Go tool, including native
pprof, trace, objdump, nm, addr2line, cover, and compiler tools when available.
Collection and gofunc's profile tables and flamegraphs work independently of
native `go tool pprof`. Missing tools fail with the actual Go error. Nothing silently installs or substitutes another tool.
For a custom `-toolexec` executable, use the existing local `run` command with an
explicit `go build -toolexec=...` argument; automatic auditing uses the built-in
wrapper. Arbitrary commands remain local-only.

Fuzzing is limited to two seconds plus bounded minimization. Failing corpus
files are currently removed with the disposable copy; reproduce using `go test`
in your own checkout to retain them. Native tool writes are also discarded
unless explicitly collected by a preset. PGO uses an existing `default.pgo`;
a build without that file does not demonstrate an optimization. Benchmarks are
exploratory samples, not automated statistical comparisons.

References: [Go command](https://pkg.go.dev/cmd/go),
[runtime metrics](https://pkg.go.dev/runtime/metrics), and
[Go diagnostics](https://go.dev/doc/diagnostics).

## Website And Hosted Labs

`make web` produces `dist`, including the browser parser. `vercel.json` configures
that static build; the build environment needs Go 1.26.5 and Bun. The website can inspect imported
artifacts without an execution server. Imported files are not uploaded.

For hosted execution, build `make sandbox`, then run the engine on a separate
Docker host with `GOFUNC_INVITE_TOKEN` (at least 24 characters) and `GOFUNC_ALLOWED_ORIGIN`
(the exact website origin) in its environment:

```sh
./bin/gofunc serve -hosted -addr 127.0.0.1:7070 -image gofunc-sandbox:local
```

Put the hosted API behind HTTPS and enter its URL and invitation token in the
website's runner settings. Tokens remain in page memory. The container has no
network, a read-only root, a bounded temporary filesystem, CPU/memory/PID limits,
no capabilities, and a non-root user. Runs are serialized and containers removed
after execution. Operating-system/container patching and deployment remain the
host operator's responsibility. No paid infrastructure is provisioned.

## Distributed Example

Run `go run ./examples/distributed` to start a loopback HTTP server and a separate
client process. Import the generated `client.trace` and `server.trace` files
using “Add process capture” in the Distributed view. Both carry the same
application-provided request ID. Their timestamps remain process-relative.

## Evidence And Current Limits

Local execution is trusted execution, not a sandbox: child commands retain your
user permissions. Copies reject symlinks/special files and omit `.git`; external
workspace modules are not resolved automatically. Commands receive the local
execution environment. Do not run untrusted repositories locally.

Traces are bounded to 64 MiB and 200,000 events. Truncation and incomplete
captures are disclosed. Intervals are reconstructed between observed transitions;
channel identity, individual message flow, and cross-process clock alignment are
not inferred. Profile samples are measurements, not exact execution counts.

Timeouts and abrupt process exits can prevent artifact finalization. Services
must finish their workload and return normally to flush main instrumentation;
automatic service orchestration and graceful capture of arbitrary processes are
not implemented. Detached processes are outside local process-group cleanup.

The broader [specification](SPEC.md) remains the product target. Remaining work
includes AST views, automated benchmark statistics, richer race and
deadlock explanations, service/dependency orchestration. The browser UI uses CodeMirror, Base UI, and custom trace and profile views.
Windows and GitHub URL execution are outside this release.

## Validation

```sh
make check
# All 138 variants compile; all 92 working variants execute:
go test -tags=integration -v ./internal/labs
# Requires the sandbox image and Docker:
go test -tags=hosted ./internal/server
```

Race-enabled Go tests, vet, lint, compiler/trace integration tests, all catalog
variants, TypeScript builds, OpenTUI rendering, and isolated hosted execution have
passed locally. See [research](RESEARCH.md) for source references.

## Vercel Website With Local Execution

Build static assets locally, including the WASM parser, then deploy the prebuilt
output. Go and Docker are not required on Vercel for this setup.

```sh
bunx vercel login
bunx vercel link
make LOW_MEMORY=1 vercel
bunx vercel deploy --prebuilt --prod
```

Use the final production origin, without a trailing slash, to start your runner:

```sh
./bin/gofunc serve -allow-origin https://YOUR-PROJECT.vercel.app
```

Open that website, choose Runner settings → My computer, use
`http://127.0.0.1:7070`, and paste the session token printed in your terminal.
Click Connect local runner. Editor code, repository commands, and reports travel
directly between the page and localhost. No execution backend runs on Vercel.
Stop any existing runner on port 7070 before starting the paired runner, or
choose another port with `-addr 127.0.0.1:7071` and enter that URL in settings.

Pair only an origin you control and trust: its JavaScript receives permission to
run code with your user permissions. The token stays in page memory; restarting
the runner generates a new token. Disconnect clears the page connection but does
not revoke copies of a token; stop the runner to revoke it. Only the exact paired
origin is accepted; preview URLs require their own pairing. Do not expose the
runner through a public tunnel or put its token in Vercel environment variables.

Your browser may ask for local network access. Allow it for your trusted site.
If browser policy blocks HTTPS-to-loopback requests, use the local UI instead:
stop the paired runner, run `./bin/gofunc serve`, and open
`http://127.0.0.1:7070`. Browser permissions cannot be bypassed by CORS headers.
