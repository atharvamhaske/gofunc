# Go X-Ray

A Go runtime laboratory with a white React/Tailwind browser interface, an
OpenTUI TypeScript terminal interface, and a stock-Go collection engine.

## Run Locally

See the [operations runbook](docs/RUNBOOK.md) for both deployment modes, memory
settings, port checks, smoke tests, troubleshooting, and rollback.

Requires Go 1.26.5, Bun 1.3+, and macOS or Linux.

```sh
bun install --frozen-lockfile
make dev
# Open http://127.0.0.1:7070
```

For lower peak memory during Go compilation, use `make LOW_MEMORY=1 dev`
(or `make LOW_MEMORY=1 build` / `make LOW_MEMORY=1 web`). This builds one package
at a time with two Go scheduler processors. Cold builds take longer. The setting
only affects building Go X-Ray and its WASM parser, not experiment execution.
After building, `./bin/go-xray serve` starts the UI without rebuilding assets.

For the terminal interface, run `make tui`. Press `r` to run, `m` to change tool,
`v` to change variant, Tab to change focus, `e` to edit source, `s` to save a
report, Escape to cancel, and `q` to quit.

```sh
make build
./bin/go-xray labs
./bin/go-xray lab worker-pool > worker-pool.xray.json
./bin/go-xray trace -dir /absolute/path/to/repo -- go test .
./bin/go-xray trace -dir /absolute/path/to/repo -entry ./cmd/service -- go run ./cmd/service
./bin/go-xray race -dir /absolute/path/to/repo -- go test ./...
./bin/go-xray inspect capture.trace > normalized.json
bun run tui --dir /absolute/path/to/repo --command '["go","test","."]'
```

Repository commands run in disposable copies. Supply your own workload and
dependencies. Main-package instrumentation requires a package command such as
`go run .`, rather than an individual-file command such as `go run main.go`.

## Included

- Forty-six concurrency, resilience, and design-pattern labs, each with minimal, realistic, and broken variants,
  predictions, explanations, exercises, interview questions, and references.
- Real execution traces, goroutine intervals, event stacks, source selection,
  playback, creation relationships, and observed G-M-P event context.
- CPU, heap, allocation, block, mutex, thread-creation, and goroutine profile tables and stacks;
  memory statistics; GC and scheduler diagnostics.
- Race detector, escape analysis, assembly, and downloadable compiler SSA.
- Run comparison, local repository commands, browser-only trace/pprof parsing
  through Go WebAssembly, JSON export/import, and explicit request-ID correlation
  across imported process captures.
- Invitation-token hosted lab API with a Docker isolation boundary. The website
  sends only curated lab IDs, variants, and validated parameters to this API.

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
./bin/go-xray metrics -dir /path/to/repo -entry ./cmd/service
./bin/go-xray bench -dir /path/to/repo -entry ./pkg
./bin/go-xray coverage -dir /path/to/repo -entry ./pkg
./bin/go-xray fuzz -dir /path/to/repo -entry ./pkg -function FuzzDecode
./bin/go-xray toolexec -dir /path/to/repo -timeout 120000
./bin/go-xray tools
./bin/go-xray tool -dir /path/to/profiles -- pprof -top cpu.pprof
./bin/go-xray tool -dir /path/to/repo -- cover -func coverage.out
bun run tui --mode metrics
```

`tool` forwards explicit arguments to an installed Go tool, including native
pprof, trace, objdump, nm, addr2line, cover, and compiler tools when available.
This Mac's current Go installation lacks native `go tool pprof`; collection and
Go X-Ray's profile tables/flamegraphs work independently. Missing tools fail with
the actual Go error. Nothing silently installs or substitutes another tool.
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
that static build; the build environment needs Go 1.26.5 and Bun. Deployment has
not been performed or verified on Vercel. The website can inspect imported
artifacts without an execution server. Imported files are not uploaded.

For hosted execution, build `make sandbox`, then run the engine on a separate
Docker host with `XRAY_INVITE_TOKEN` (at least 24 characters) and `XRAY_ALLOWED_ORIGIN`
(the exact website origin) in its environment:

```sh
./bin/go-xray serve -hosted -addr 127.0.0.1:7070 -image go-xray-sandbox:local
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
deadlock explanations, service/dependency orchestration. The UI uses CodeMirror and custom components;
ReUI integration and the unnamed “rmx” library are not implemented. Windows and
GitHub URL execution are outside this release.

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
./bin/go-xray serve -allow-origin https://YOUR-PROJECT.vercel.app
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
stop the paired runner, run `./bin/go-xray serve`, and open
`http://127.0.0.1:7070`. Browser permissions cannot be bypassed by CORS headers.
