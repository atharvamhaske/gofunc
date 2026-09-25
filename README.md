# Go X-Ray

An interactive Go runtime laboratory, currently at its first implementation module.

Implemented: trusted local command execution in a disposable repository copy,
bounded output, timeouts, process-group cleanup, and bounded artifact collection.
The integration test runs a real Go channel program and verifies its execution
trace with `go tool trace`.

Requires Go 1.26 on macOS or Linux. There are no external Go dependencies.

```sh
make check
```

The CLI, browser UI, trace interpretation, instrumentation, hosted runner, and
labs are not implemented yet. See [the specification](SPEC.md) for the full
agreed scope and [research](RESEARCH.md) for the initial reference findings.

## Local Execution Boundary

The runner is not a sandbox. Execute only code you trust: child commands retain
your user permissions and can access files, network, and explicitly provided
environment variables. Copying a repository prevents ordinary relative writes
from changing the original; it does not restrict arbitrary code.

The current snapshot rejects symlinks and special files, omits `.git`, and does
not resolve external workspace modules. Commands must produce requested
artifacts at fresh relative paths. Output truncation is explicit. Timed-out runs
return partial console output but do not collect artifacts. Cancellation kills
the process group; deliberately detached processes are outside this guarantee.
CPU, memory, and generated-file disk usage are not isolated or limited yet.
