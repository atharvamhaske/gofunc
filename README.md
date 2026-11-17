<div align="center">
<img src="waitlist/gopher-icon.svg" alt="gofunc logo" width="64" height="64">
<h1>gofunc</h1>
<p>Free and open source under the <a href="LICENSE">MIT license</a>.</p>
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

Start with the CLI. Requires Go 1.26.5 and macOS or Linux. From your checkout:

```sh
make build
./bin/gofunc --help
./bin/gofunc lab worker-pool > capture.gofunc.json
./bin/gofunc trace -dir /path/to/repo -- go test .
```

Commands emit JSON reports. No Bun or browser is needed for CLI use.

For the browser dashboard, install Bun 1.3+, then run:

```sh
bun install --frozen-lockfile
make dev
```

Open [localhost:7070](http://localhost:7070). Use `make LOW_MEMORY=1 dev` on
memory-constrained machines. For the interactive terminal UI, run `make tui`.

<details>
<summary>See the CLI and terminal UI</summary>

<img src="docs/readme/cli-charm.png" alt="Actual gofunc CLI help showing runtime, test, build, and inspection commands" width="100%">

Current CLI help, rendered from terminal output with Charm Lip Gloss colours.

<img src="docs/readme/tui.png" alt="OpenTUI rendering a real Worker Pool report with source, events, and output" width="100%">

OpenTUI render of a real local capture. Open either image for full resolution.

</details>

## Before You Run

Local execution uses your user permissions. Only run code you trust.
Imported trace and profile files are parsed in the browser without uploading them.
Profiles are sampled evidence; traces do not infer message flow or missing causality.

[Setup and pairing](docs/RUNBOOK.md) · [Tools, deployment, and limits](docs/REFERENCE.md) · [End-to-end checks](docs/E2E-RUNBOOK.md)

## License

[MIT](LICENSE). Free to use, modify, and distribute. Third-party code, fonts,
and artwork retain their respective license notices.
