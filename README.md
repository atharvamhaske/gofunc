<div align="center">
<img src="waitlist/gopher-icon.svg" alt="gofunc logo" width="64" height="64">
<h1>gofunc</h1>
<p>A local Go runtime laboratory. Capture a workload from the command line, then follow its goroutines, heap growth, and sampled call stacks in a browser.</p>
<p><a href="https://gofunc.xyz/lab">Open the lab</a> · <a href="docs/RUNBOOK.md">Setup guide</a> · <a href="docs/REFERENCE.md">Technical reference</a> · <a href="LICENSE">MIT license</a></p>
</div>

## Capture your first trace

On macOS or Linux, install Go 1.26.5 and Make. The CLI builds independently of the web interface.

```sh
git clone https://github.com/atharvamhaske/gofunc.git
cd gofunc
make build
./bin/gofunc labs
./bin/gofunc lab worker-pool -mode trace > worker-pool.gofunc.json
```

Open the browser lab, choose Import a capture, and select the JSON report. In Timeline, select a colored interval to see which goroutine was running or waiting, for how long, and which stack frames the trace recorded. To compare behavior, repeat the capture with `-variant production` or `-variant broken`. [Open the lab](https://gofunc.xyz/lab)

<img src="docs/readme/workspace.png" alt="Go source beside a captured goroutine timeline in the Scheduler Distribution experiment" width="100%">

## Use the CLI with your project

Pass a local checkout with `-dir` and a package relative to that checkout with `-entry`. For an existing capture, pass the file directly to `inspect`.

```sh
./bin/gofunc trace -dir /path/to/repo -- go test .
./bin/gofunc bench -dir /path/to/repo -entry ./pkg
./bin/gofunc coverage -dir /path/to/repo -entry ./pkg
./bin/gofunc inspect cpu.pprof > profile.gofunc.json
```

| Question | Tool | What to inspect |
| --- | --- | --- |
| Which goroutine waited? | `trace` | State transitions, elapsed intervals, recorded processor and OS thread |
| Where were CPU time or allocations sampled? | `profile` or `pprof` | Flat and cumulative function weights, stack samples, flamegraph |
| How much memory did the runtime report? | `metrics`, `gc` | Runtime metric snapshots and GC diagnostics |
| What did the compiler do? | `escape`, `asm`, `ssa` | Escape and inlining decisions, assembly, SSA for a selected function |
| What happened under test? | `test`, `race`, `bench`, `coverage` | Test output, reported races, benchmark samples, coverage |

Local workloads run with your user permissions. Choose a workload that finishes normally so the runtime can flush its capture. A flamegraph frame’s width represents sample weight. A trace interval represents elapsed time. [Command examples and capture limits](docs/REFERENCE.md)

<details>
<summary>CLI help and terminal UI screenshots</summary>

<img src="docs/readme/cli-charm.png" alt="gofunc CLI help grouped by runtime, test, and build commands" width="100%">
<img src="docs/readme/tui.png" alt="Terminal UI displaying the Worker Pool source and captured events" width="100%">
</details>

## Run the interfaces locally

For the browser or the terminal UI, install Bun 1.3+ and run these commands from the repository root.

```sh
bun install --frozen-lockfile
make dev
```

Open [localhost:7070](http://localhost:7070). Choose Worker Pool, then Run experiment to compile the example on your machine and inspect the resulting trace. On a memory-constrained machine, use `make LOW_MEMORY=1 dev`. For a keyboard-driven terminal session, use `make tui`.

To run code from the hosted lab, start the CLI with the site's exact HTTPS origin and paste the printed session token into Connect runner → My computer. Stopping the runner revokes the token.

```sh
./bin/gofunc serve -allow-origin https://gofunc.xyz
```

## How browser imports work

The static lab can open a capture without pairing a runner. JSON reports are validated directly. For a raw Go trace or a pprof file, the page transfers the file bytes to a Web Worker. The worker loads the Go WebAssembly parser, decodes the artifact, and returns the data used by the timeline or profile views. The file stays in the browser.

Use `.trace` or `.out` for execution traces and `.pprof` or `.prof` for profiles. The import limit is 64 MiB per file. Binary parsing has a 30-second timeout. Compiling and executing Go source requires a runner.

`make wasm` builds `cmd/tracewasm` for `GOOS=js GOARCH=wasm` and copies the matching Go runtime loader, `wasm_exec.js`, alongside `trace.wasm`. Use `make web` to build the complete static site into `dist/`.

## CLI releases and Homebrew

Build from source with `make build` for the current CLI. There is no published GitHub release or project-provided Homebrew formula yet.

A first Homebrew release can use a source formula in a project tap. The formula would pin a tagged source archive and its SHA-256 checksum, declare Go as a dependency, build `./cmd/gofunc`, and install the executable. A package smoke test should run `gofunc labs` outside the checkout and capture a Worker Pool trace. The browser dashboard also needs the built `dist/` assets if it is to ship with the package. [Homebrew tap guide](https://docs.brew.sh/How-to-Create-and-Maintain-a-Tap)

## Development and documentation

- `make check` runs Go race and integration tests, vet, TUI type checks, TUI and web model tests, and the frontend build.
- For runner pairing, memory settings, ports, health checks, and troubleshooting, read the [operations runbook](docs/RUNBOOK.md).
- For supported tools, hosted execution, distributed captures, and evidence limits, read the [technical reference](docs/REFERENCE.md).
- For a browser-to-runner smoke test and the release checklist, follow the [end-to-end test runbook](docs/E2E-RUNBOOK.md).

## License

gofunc is free and open source under the [MIT license](LICENSE). Third-party code, fonts, and artwork retain their respective notices.
