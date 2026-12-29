export const readTraceGuide = {
  slug: 'how-to-read-go-tool-trace',
  path: '/guides/how-to-read-go-tool-trace',
  title: 'How to Read go tool trace: Interactive Walkthrough | gofunc',
  description:
    'Learn what each go tool trace view shows: processors, goroutine analysis, sync blocking and GC. Explore a sample trace in your browser.',
  h1: 'How to Read go tool trace',
  name: 'How to read go tool trace',
  directAnswer:
    'Start a Go execution trace with a question, such as why one operation took so long. Use the processor view to see when work ran, and Goroutine analysis to see whether goroutines were running, waiting for a processor, or blocked. Then open the longest relevant interval and read its stack.',
  author: 'Atharva Mhaske',
  datePublished: '2026-12-29',
  dateModified: '2026-12-29',
  goVersion: 'go1.27.5',
  image: '/guides/annotated-worker-pool.png',
  imageAlt:
    'Annotated goroutine timeline of the worker-pool sample: three workers sleeping about 8 ms, main waiting on a channel receive, and a short select wait after a worker finishes sleep',
  ogImage: '/guides/og.png',
  captures: {
    workers3: {
      duration: '24.64 ms',
      gomaxprocs: 4,
      sleep: '8.14 ms',
      sleepStart: '148.1 µs',
      sleepEnd: '8.29 ms',
      sendWait: '18.6 µs',
      sendGoroutine: 'G20',
      sleepGoroutine: 'G22',
    },
    workers1: {
      duration: '65.28 ms',
      gomaxprocs: 4,
    },
    workers3p1: {
      duration: '24.49 ms',
      gomaxprocs: 1,
    },
    cpu1: {
      duration: '2.44 ms',
      gomaxprocs: 1,
      runnable: '1.91 ms',
      runnableGoroutine: 'G16',
    },
  },
  viewTable: [
    ['Where did time go?', 'View trace by proc', 'Scheduler view'],
    ['Which goroutines waited, and why?', 'Goroutine analysis', 'Goroutine timeline'],
    [
      'What blocked goroutines across the run?',
      'Synchronization blocking profile, network blocking profile, syscall profile, and scheduler latency profile',
      'Wait-reason totals',
    ],
    [
      'Did garbage collection interrupt work?',
      'GC events on the processor view, and Minimum mutator utilization',
      'Memory and GC view',
    ],
  ] as [string, string, string][],
  analysisTable: [
    [
      'Sync blocking',
      'Block time (chan send), Block time (chan receive), Block time (select), Block time (sync), and other wait reasons',
      'Channels, mutexes, WaitGroup, and select',
    ],
    ['Scheduler wait', 'Sched wait time', 'Runnable, ready to run, waiting for a processor'],
    ['Network wait', 'Block time (network)', 'Waiting on network I/O'],
    [
      'Syscall',
      'Syscall execution time and Block time (syscall)',
      'In a system call, or blocked in one without a processor',
    ],
    [
      'GC',
      'Special ranges such as GC mark assist, plus the GC row on the processor view',
      'Time spent helping or waiting on garbage collection',
    ],
  ] as [string, string, string][],
  walkthrough: [
    {
      title: 'Predict whether adding workers or adding processors will shorten the run',
      body: 'Each job sleeps for 8 ms. Sleep does not need a processor for the whole wait, so extra processors should help less than extra workers. The sample captures agree: 3 workers with GOMAXPROCS 4 finished in 24.64 ms, 3 workers with GOMAXPROCS 1 finished in 24.49 ms, and 1 worker with GOMAXPROCS 4 took 65.28 ms.',
    },
    {
      title: 'Find the sleep intervals',
      body: 'On the 3-worker capture, worker G22 waits in sleep for 8.14 ms, from 148.1 µs to 8.29 ms. The stack is time.Sleep at main.run.func1 line 37. The other two workers show the same 8 ms sleep bars.',
    },
    {
      title: 'Find workers waiting to send results on the unbuffered results channel',
      body: 'After a worker finishes sleep, G20 waits in select for 18.6 µs at main.run.func1 line 38, where the worker sends on results. The wait is short because main was already blocked on chan receive. The recorded reason is select, not chan send, because the send sits inside a select with ctx.Done().',
    },
    {
      title: 'Compare a one-worker capture with the three-worker capture',
      body: 'The one-worker capture lasts 65.28 ms. The single worker, G36, sleeps eight times in a row. Main waits on chan receive for about 8 ms after each job. Three workers overlap those sleeps, so the run is about 24.64 ms.',
    },
    {
      title: 'State the conclusion using only what the capture shows',
      body: 'In these captures, elapsed time follows the worker count, not GOMAXPROCS. The long waits are sleep and channel receive. The send waits after sleep are short. Nothing in the capture shows channel values.',
    },
  ],
  faq: [
    [
      'What does go tool trace show?',
      'go tool trace displays a Go execution trace: when goroutines were created, ran, blocked and woke up, which processors ran them, and when garbage collection happened.',
    ],
    [
      'How do I generate a Go execution trace?',
      'Run go test -trace=trace.out followed by a package path, or call trace.Start and trace.Stop from runtime/trace in your program. Open the file with go tool trace trace.out.',
    ],
    [
      'What is the difference between runnable and blocked in Go?',
      'A runnable goroutine is ready to execute and waiting for a processor. A blocked goroutine cannot continue until something happens, such as a channel operation, a lock becoming available, or I/O completing.',
    ],
    [
      'Should I use go tool trace or pprof?',
      'Use go tool trace to understand latency, scheduling and waiting over time. Use pprof to find the functions that consume the most CPU or allocate the most memory.',
    ],
    [
      'Why is the total waiting time larger than the trace duration?',
      'Total waiting time adds up waiting across goroutines. If several goroutines wait at the same time, their combined wait can be longer than the elapsed time of the program.',
    ],
    [
      'Can I open a Go trace without go tool trace?',
      'Yes. Gotraceui opens Go traces on the desktop, and the gofunc browser viewer opens them on your device without uploading the file.',
    ],
  ] as [string, string][],
  sources: [
    ['go.dev command trace', 'https://go.dev/cmd/trace/'],
    ['runtime/trace', 'https://pkg.go.dev/runtime/trace'],
    ['More powerful Go execution traces', 'https://go.dev/blog/execution-traces-2024'],
  ] as [string, string][],
  related: [
    ['/lab', 'open your Go trace file in the browser'],
    ['/labs/worker-pool', 'run the worker pool lab'],
    ['/lab/profiles', 'read a pprof flame graph'],
    ['/lab/memory', 'inspect Go garbage collection'],
    ['/blog/goroutine-leaks', 'tell a blocked goroutine from a leak'],
  ] as [string, string][],
  sourceCode: `package main

import (
	"context"
	"fmt"
	"runtime/trace"
	"sync"
	"time"
)

const jobs = 8
const workers = 3
const buffer = 2
const delayMS = 8

func main() {
	ctx := context.Background()
	run(ctx)
}

func run(ctx context.Context) {
	queue := make(chan int, buffer)
	results := make(chan int)
	var wg sync.WaitGroup
	for w := 0; w < workers; w++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for {
				select {
				case <-ctx.Done():
					return
				case n, ok := <-queue:
					if !ok {
						return
					}
					time.Sleep(time.Duration(delayMS) * time.Millisecond)
					select {
					case results <- n * n:
						trace.Logf(ctx, "worker-pool.completed", "Job %d", n)
					case <-ctx.Done():
						return
					}
				}
			}
		}()
	}
	go func() {
		defer close(queue)
		for n := 0; n < jobs; n++ {
			select {
			case queue <- n:
			case <-ctx.Done():
				return
			}
		}
	}()
	go func() { wg.Wait(); close(results) }()
	for value := range results {
		fmt.Println(value)
	}
}
`,
};
