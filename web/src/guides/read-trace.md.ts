import { readTraceGuide as g } from './read-trace-content.ts';

const table = (headers: string[], rows: string[][]) =>
  [
    `| ${headers.join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
    ...rows.map((row) => `| ${row.join(' | ')} |`),
  ].join('\n');

export function readTraceMarkdown() {
  return `# ${g.h1}

Canonical: https://gofunc.xyz${g.path}

${g.directAnswer}

Author: ${g.author}. Updated: ${g.dateModified}. Go version checked: ${g.goVersion}.

## A sample trace to follow along with

The default sample is a recorded worker-pool trace: 8 jobs, 3 workers, buffer 2, each job sleeps 8 ms. Trace duration ${g.captures.workers3.duration}, GOMAXPROCS ${g.captures.workers3.gomaxprocs}, recorded with ${g.goVersion}. A second capture uses 1 worker and lasts ${g.captures.workers1.duration}.

Download the [3-worker trace](https://gofunc.xyz/guides/worker-pool-3-workers.trace) and the [1-worker trace](https://gofunc.xyz/guides/worker-pool-1-worker.trace). Open your own file in the [browser lab](https://gofunc.xyz/lab).

Guided intervals in the 3-worker capture:

- Sleep: ${g.captures.workers3.sleepGoroutine} waits in sleep for ${g.captures.workers3.sleep}, from ${g.captures.workers3.sleepStart} to ${g.captures.workers3.sleepEnd}. The stack is time.Sleep at main.run.func1 line 37.
- Send: after a worker finishes sleep, ${g.captures.workers3.sendGoroutine} waits in select for ${g.captures.workers3.sendWait} at line 38, where the worker sends on the unbuffered results channel. The wait is short because main was already blocked on chan receive.
- Processor rows: each row is a logical processor. Gaps mean that processor was idle.
- One worker: the capture lasts ${g.captures.workers1.duration}. The single worker sleeps eight times in a row.

The interactive walkthrough focuses those intervals. This capture has no GC cycle.

\`\`\`go
${g.sourceCode.trim()}
\`\`\`

## Record and open a short trace

\`\`\`sh
go test -trace=trace.out ./pkg
go tool trace trace.out
\`\`\`

The official viewer page is only actively tested on Chrome and Chromium. Other recording methods are listed on the [lab](https://gofunc.xyz/lab).

## Which go tool trace view should you open first?

${table(['Question', 'go tool trace view', 'Matching gofunc view'], g.viewTable)}

View names above match Go ${g.goVersion}. The first Goroutine analysis page lists start locations. Open a start location to see the per-goroutine table.

## How to read the processor timeline

Each row is a logical processor (P). The horizontal axis is elapsed time. A colored bar is a goroutine running on that processor.

An idle processor can mean goroutines are blocked or there is no work. A gap is not automatically a problem.

In the official trace view, W and S zoom and A and D pan.

## How to read Goroutine analysis

A running goroutine is executing. A runnable goroutine is ready to run and waiting for a processor. A blocked goroutine cannot continue until a channel, lock, timer, or I/O event happens.

${table(['Kind of wait', 'Column labels in Goroutine analysis', 'What it means'], g.analysisTable)}

Cumulative wait can exceed elapsed time because several goroutines can wait during the same interval.

## Walk through the worker-pool trace

${g.walkthrough.map((step, index) => `${index + 1}. ${step.title}. ${step.body}`).join('\n\n')}

## How to recognize scheduler waits and GC in a trace

The CPU-bound sample from the Scheduler Distribution lab at GOMAXPROCS 1 lasts ${g.captures.cpu1.duration}. ${g.captures.cpu1.runnableGoroutine} stays runnable for ${g.captures.cpu1.runnable} while another goroutine holds the only processor.

The worker-pool captures have no GC cycle. Use [Memory and GC](https://gofunc.xyz/lab/memory) to inspect garbage collection on a capture that has one.

## When to use pprof instead

A trace answers when and why goroutines ran or waited. CPU and heap profiles show where sampled CPU time or allocations occurred. See [pprof flame graphs](https://gofunc.xyz/lab/profiles).

## Common misreadings

- A flame graph's horizontal axis is sample weight, not elapsed time.
- A blocked goroutine is not automatically leaked. Waiting is a normal state.
- Movement between processors does not prove work stealing. The trace shows placement, not every scheduler decision.
- Ordinary traces do not show channel values.

## Frequently asked questions

${g.faq.map(([q, a]) => `### ${q}\n\n${a}`).join('\n\n')}

## Sources and related pages

${g.sources.map(([name, url]) => `- [${name}](${url})`).join('\n')}
${g.related.map(([path, label]) => `- [${label}](https://gofunc.xyz${path})`).join('\n')}
`;
}
