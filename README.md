<div align="center">
<h1>gofunc</h1>
<p>See what your Go code does while it runs.<br>Trace goroutines, inspect memory, and explore profiles.</p>
<p><a href="#quick-start">Quick start</a> · <a href="docs/RUNBOOK.md">Setup</a> · <a href="docs/REFERENCE.md">Reference</a> · <a href="docs/E2E-RUNBOOK.md">Testing</a></p>
</div>

<img src="docs/readme/workspace.png" alt="Scheduler Distribution running locally with Go source and a multicolour goroutine timeline" width="100%">

## What You Can Inspect

- Goroutine states, event stacks, and observed G-M-P context.
- Heap samples, GC targets, and multicolour profile flamegraphs.
- Race detector and compiler output, including escape analysis and assembly.
- 46 example labs, your own local workloads, or imported trace and pprof files.

## Quick Start

Requires Go 1.26.5, Bun 1.3+, and macOS or Linux. From your checkout:

```sh
bun install --frozen-lockfile
make dev
```

Open [localhost:7070](http://localhost:7070), choose a pattern, and run an experiment.
Use `make LOW_MEMORY=1 dev` to reduce build concurrency.

## CLI Or Terminal UI

The CLI runs commands and exports reports. The TUI adds interactive lab selection,
source editing, and event inspection. Both use the same Go engine.

```sh
./bin/gofunc lab worker-pool > capture.gofunc.json
./bin/gofunc trace -dir /path/to/repo -- go test .
make tui
```

<details>
<summary>See the CLI and terminal UI</summary>

<img src="docs/readme/cli.png" alt="Actual gofunc CLI help showing runtime, test, build, and inspection commands" width="100%">

CLI help from the local binary.

<img src="docs/readme/tui.png" alt="OpenTUI rendering a real Worker Pool report with source, events, and output" width="100%">

OpenTUI render of a real local capture. Open either image for full resolution.

</details>

## Before You Run

Local execution uses your user permissions. Only run code you trust.
Imported trace and profile files are parsed in the browser without uploading them.
Profiles are sampled evidence; traces do not infer message flow or missing causality.

[Setup and pairing](docs/RUNBOOK.md) · [Tools, deployment, and limits](docs/REFERENCE.md) · [End-to-end checks](docs/E2E-RUNBOOK.md)
