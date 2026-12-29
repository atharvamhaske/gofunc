// Shared copy for /lab. The React page, prerendered HTML, Markdown and JSON-LD all read this file.

export const traceViewerTitle = 'Go Trace File Viewer Online: Open .trace Free | gofunc';
export const traceViewerDescription =
  'Drop in a Go .trace or trace.out file and see why each goroutine waited. Free, no signup, and the file stays in your browser. Try a sample trace.';
export const traceViewerH1 = 'Go Trace File Viewer Online';
export const traceViewerLede =
  'Open a Go execution trace in your browser to see which goroutines ran, which waited, and why. Your file is parsed on your device and is not uploaded.';
export const traceViewerUpdated = '2026-12-29';
export const traceViewerGoVersion = 'Go 1.26';
export const sampleTracePath = '/samples/worker-pool.trace';
export const sampleTraceName = 'worker-pool.trace';

export const sampleSummary = {
  file: sampleTraceName,
  duration: '25.16 ms',
  goroutines: 13,
  events: 209,
  waits: [
    ['chan receive', '74.39 ms'],
    ['sleep', '65.47 ms'],
    ['system goroutine wait', '24.90 ms'],
    ['sync', '24.82 ms'],
    ['select', '8.58 ms'],
  ] as [string, string][],
  observation:
    'This capture is the Worker Pool lab with 8 jobs, 3 workers, a buffer of 2 and an 8 ms delay. Main spends most of its wait on chan receive while it collects results. The three workers wait on select when the queue is empty, sleep for the delay, then wait on chan send because the results channel is unbuffered. Cumulative wait is a sum across goroutines, so it can overlap and exceed the 25.16 ms elapsed time.',
};

export const openSteps = [
  'Choose a trace file, or drop it onto the viewer.',
  'Wait while gofunc parses the file in your browser.',
  'Select a goroutine interval to see its duration, wait reason and stack.',
];

export const recordFromTest = 'go test -trace=trace.out ./pkg';
export const recordFromTestAlt = 'go test -trace trace.out pkg';
export const recordFromCLI = 'gofunc trace -dir /path/to/repo -- go test .';
export const recordFromProgram = `package main

import (
	"log"
	"os"
	"runtime/trace"
)

func main() {
	f, err := os.Create("trace.out")
	if err != nil {
		log.Fatal(err)
	}
	defer f.Close()
	if err := trace.Start(f); err != nil {
		log.Fatal(err)
	}
	defer trace.Stop()

	// Run the work you want to inspect.
}`;

export const formatsTable: [string, string, string][] = [
  [
    '.trace or .out',
    'runtime/trace, go test -trace, or /debug/pprof/trace',
    'Goroutine timeline, wait reasons, processors, memory and GC',
  ],
  [
    'gofunc JSON',
    'gofunc lab, gofunc trace, or gofunc attach',
    'The same trace views, plus any profiles stored in the report',
  ],
  [
    '.pprof or .prof',
    'go test -cpuprofile, runtime/pprof, or net/http/pprof',
    'Opens in the pprof profile viewer',
  ],
];

export const limits = [
  'The browser viewer accepts files up to 64 MiB and traces up to 200,000 events.',
  'A longer trace keeps its first 200,000 events and is marked incomplete.',
  'There is no user-defined tasks and regions view.',
  'Ordinary traces do not record channel values or cross-goroutine causality.',
];

export const troubleshooting = [
  [
    'Truncated trace',
    'The program must stop tracing or exit normally so the runtime can flush the file. A cut-off capture is marked incomplete. The parser may report: Incomplete trace: broken trace: failed to advance.',
  ],
  [
    'Wrong file type',
    'A pprof file opens in the profile viewer. A flight recorder snapshot is still a Go trace. If the bytes are not a Go trace, the parser reports: open trace: bad file format: not a Go execution trace?',
  ],
  [
    'Too large',
    'Record a shorter window. Files over 64 MiB are rejected with: Artifact exceeds 64 MiB. Capture a shorter interval.',
  ],
];

export const comparisonCopy =
  'go tool trace is the complete reference viewer and ships with Go. Gotraceui is a native desktop viewer and a better choice for very large traces. gofunc is for opening a file immediately and learning why goroutines waited.';

export const extraCopy = [
  'A Go execution trace is a binary log from the runtime. It records goroutine state changes, processor activity, syscalls, garbage collection and optional application annotations. It is not a text log and it is not a pprof profile. The usual file names are trace.out from go test -trace and a .trace file written by runtime/trace.Start.',
  'People open these files when a request is slow, a worker never finishes, or a service looks idle while CPU is busy. The useful question is usually which goroutine waited, for how long, and what the runtime said it was waiting for. A timeline answers that faster than reading the program output.',
  'This page is the place to open a file you already have. The homepage is the overview of the whole Go runtime lab. The timeline page is the dedicated goroutine view after a capture is loaded. The profiles page is the pprof flame graph viewer.',
  'After parsing, the summary strip shows the file name, capture duration, goroutine count and the largest cumulative wait reasons. Cumulative wait adds waiting intervals across goroutines. Those waits overlap in wall clock time, so the sum can be larger than the capture duration. Use it to see which reasons dominate, not as a substitute for elapsed time.',
  'Select a bar on the timeline to inspect one interval. The inspector shows the goroutine, the state, the duration, the wait reason when the runtime recorded one, and the stack frames captured at that event. Step backward or forward to move through recorded events. Zoom in when a short wait is hard to see. Hide runtime goroutines when you want to focus on application code, or include them when you are looking at the tracer, GC workers or other runtime work.',
  'The same capture can switch to processor rows and memory charts. Processor rows show which goroutine ran on which P. Memory charts plot heap samples and GC activity recorded in the trace. Those views help when waiting is not the whole story, for example when work is stuck behind GOMAXPROCS or when allocation is driving pauses.',
  'Recording a useful trace is usually a short window around the slow path. Start tracing, run the work, then stop tracing. If the process is killed before Stop or a normal exit, the file can be truncated and the viewer will mark it incomplete. For a long running service, capture a few seconds rather than the whole lifetime of the process.',
  'The sample on this page is small on purpose. Eight jobs, three workers, a buffer of two and an eight millisecond delay produce a capture you can read without scrolling through thousands of rows. Main waits to receive results. Workers wait on select, sleep, then send. That pattern is the same one you see in larger pools, just with fewer rows.',
  'gofunc JSON reports wrap a parsed trace, and sometimes profiles, in a version 1 document. They are useful when you captured with the CLI and want to reopen the same report later. The viewer still parses them on your device. A raw .trace or .out file is enough if that is what you already have.',
  'If you only have a CPU or heap profile, drop it here or open the pprof viewer directly. The trace viewer will offer to open a profile without uploading it. Use a trace for waiting and scheduling. Use pprof for expensive functions.',
  'Keep pprof endpoints off the public internet. /debug/pprof/trace can expose runtime details and can be expensive to collect. Capture from a trusted network, or attach with the gofunc CLI on a machine you control.',
  'The viewer is free and needs no account. It does not send the file, the file name or the file contents to analytics. Opening the sample and opening a local file can be counted as events, without those details.',
];

export const traceViewerFaq: [string, string][] = [
  [
    'How do I open a Go trace.out file?',
    'Drop it into the gofunc trace viewer, or run go tool trace trace.out with Go installed. Both read the execution traces produced by Go.',
  ],
  [
    'Does this online trace viewer upload my file?',
    'No. gofunc parses imported traces in your browser with WebAssembly. The file stays on your device.',
  ],
  [
    'Can I view a Go trace without installing Go?',
    'Yes. Opening an existing trace needs only a modern browser. Recording a new trace needs the Go toolchain or the gofunc CLI.',
  ],
  [
    'Which trace files does gofunc support?',
    'It opens runtime/trace files saved as .trace or .out, including files from go test -trace, and gofunc JSON reports. It also opens pprof profiles.',
  ],
  [
    'What is the maximum trace size?',
    'The browser viewer accepts files up to 64 MiB and traces up to 200,000 events. For larger traces, use go tool trace or Gotraceui, or record a shorter interval.',
  ],
  [
    'What is the difference between a Go trace and a pprof profile?',
    'An execution trace records when goroutines ran, waited and woke up. A pprof profile samples where CPU time or memory was spent. Use a trace to investigate waiting and pprof to find expensive code.',
  ],
];

export const relatedLinks: [string, string][] = [
  ['/lab/profiles', 'Open a pprof profile'],
  ['/lab/compare', 'Compare two Go traces'],
  ['/blog/goroutine-leaks', 'Find goroutine leaks in a trace'],
  ['/vs/go-tool-trace', 'Compare gofunc and go tool trace'],
  ['/vs/gotraceui', 'Compare gofunc and Gotraceui'],
  ['/data-policy', 'Read the data policy'],
];

export const noJsNote =
  'The interactive viewer needs JavaScript. The steps, commands, limits and FAQ on this page stay readable without it.';

export function traceViewerMarkdown() {
  const faq = traceViewerFaq.map(([q, a]) => `### ${q}\n\n${a}`).join('\n\n');
  const table = [
    '| Input | Where it comes from | Result |',
    '| --- | --- | --- |',
    ...formatsTable.map(([input, from, result]) => `| ${input} | ${from} | ${result} |`),
  ].join('\n');
  return `# ${traceViewerH1}

Canonical: https://gofunc.xyz/lab

${traceViewerLede}

Author: Atharva Mhaske. Updated: ${traceViewerUpdated}. Checked with ${traceViewerGoVersion}.

## Open a trace

Drop a .trace, .out or gofunc JSON file onto the viewer, or choose a file. Parsing runs in the browser. The file is not uploaded. You can also open the bundled sample at https://gofunc.xyz${sampleTracePath}.

${noJsNote}

## Sample trace

The sample is a recorded Worker Pool trace: 8 jobs, 3 workers, buffer size 2 and delay 8 ms.

- File: ${sampleSummary.file}
- Capture duration: ${sampleSummary.duration}
- Goroutines: ${sampleSummary.goroutines}
- Events: ${sampleSummary.events}
- Largest cumulative wait reasons: ${sampleSummary.waits.map(([reason, time]) => `${reason} ${time}`).join(', ')}

${sampleSummary.observation}

## How to open a Go trace file

1. ${openSteps[0]}
2. ${openSteps[1]}
3. ${openSteps[2]}

Accepted formats are .trace, .out and gofunc JSON. pprof files can also be opened. Use the [pprof viewer](https://gofunc.xyz/lab/profiles) for profiles.

## How to record a Go execution trace

### From a test

\`${recordFromTest}\`

Use your package path. Official docs also show \`${recordFromTestAlt}\`.

### From a program

\`\`\`go
${recordFromProgram}
\`\`\`

### From a running service

If the process imports net/http/pprof, it can expose /debug/pprof/trace. gofunc can attach to a running service from the [local setup page](https://gofunc.xyz/local). Do not expose pprof endpoints publicly.

### With the gofunc CLI

\`${recordFromCLI}\`

${extraCopy.join('\n\n')}

## What the viewer shows

### Goroutine timeline

One row per goroutine. Intervals are running, runnable, syscall or waiting.

### Wait reasons

Waiting intervals are labelled with reasons such as chan receive, select, sleep and sync.

### Processors, memory and GC

The same capture can switch to scheduler and memory views.

## Supported files and limits

${table}

${limits.map((item) => `- ${item}`).join('\n')}

## If your trace does not open

${troubleshooting.map(([title, copy]) => `### ${title}\n\n${copy}`).join('\n\n')}

## gofunc, go tool trace or Gotraceui?

${comparisonCopy}

See [gofunc vs go tool trace](https://gofunc.xyz/vs/go-tool-trace) and [gofunc vs Gotraceui](https://gofunc.xyz/vs/gotraceui).

## Frequently asked questions

${faq}

## Related tools and guides

${relatedLinks.map(([path, label]) => `- [${label}](https://gofunc.xyz${path})`).join('\n')}
`;
}

export function explanatoryWordCount() {
  const text = [
    traceViewerLede,
    sampleSummary.observation,
    ...openSteps,
    'From a test, record a trace with your package path. Official docs also show the same flag without an equals sign.',
    'From a program, create a file, start runtime/trace, run the work, then stop tracing so the file is flushed.',
    'From a running service, net/http/pprof can expose a trace endpoint. Do not expose pprof endpoints publicly. gofunc can attach to a running service.',
    'The gofunc CLI can record a trace of a test run in a repository.',
    'The goroutine timeline draws one row per goroutine. Intervals show running, runnable, syscall and waiting.',
    'Wait reasons include chan receive, select, sleep and sync.',
    'The same capture can switch to processor and memory views.',
    ...limits,
    ...troubleshooting.flat(),
    comparisonCopy,
    ...extraCopy,
    ...traceViewerFaq.flat(),
    noJsNote,
  ].join(' ');
  return text.split(/\s+/).filter(Boolean).length;
}
