import captures from './captures.json' with { type: 'json' };
import { formatMs } from './extract';
import { readTraceGuide } from './read-trace-content';
import type { CaptureBundle, Guide } from './types';

export const captureBundle = captures as CaptureBundle;

const cpu = captureBundle.captures['work-stealing'];
const pool = captureBundle.captures['worker-pool'];

const cpu1 = formatMs(cpu['1'].durationNs);
const cpu2 = formatMs(cpu['2'].durationNs);
const cpu4 = formatMs(cpu['4'].durationNs);
const pool1 = formatMs(pool['1'].durationNs);
const pool4 = formatMs(pool['4'].durationNs);

export const checkProgram = `package main

import (
	"fmt"
	"runtime"
)

func main() {
	fmt.Println("GOMAXPROCS", runtime.GOMAXPROCS(0))
	fmt.Println("NumCPU", runtime.NumCPU())
}
`;

export const cpuProgram = `package main

import (
	"fmt"
	"sync"
)

func main() {
	var wg sync.WaitGroup
	for i := 0; i < 8; i++ {
		wg.Add(1)
		go func(i int) {
			defer wg.Done()
			sum := uint64(0)
			for n := 0; n < (i+1)*100000; n++ {
				sum += uint64(n)
			}
			fmt.Println(i, sum)
		}(i)
	}
	wg.Wait()
}
`;

export const gomaxprocsGuide: Guide = {
  slug: 'gomaxprocs',
  path: '/guides/gomaxprocs',
  primaryQuery: 'GOMAXPROCS',
  title: 'GOMAXPROCS in Go: Default Value and Live Demo | gofunc',
  description:
    'GOMAXPROCS limits how many goroutines run Go code at once. Compare the same program at 1 and 4 processors and see the Go 1.25+ container default.',
  h1: 'What Is GOMAXPROCS in Go?',
  answer:
    "GOMAXPROCS sets the number of processors (P) available to run Go code, which limits how many goroutines execute Go code in parallel. Since Go 1.25, the default on Linux also takes a container's CPU limit into account. Leave the default unless measurements give you a reason to change it.",
  author: 'Atharva Mhaske',
  datePublished: '2026-12-29',
  dateModified: '2026-12-29',
  goVersionChecked: 'Go 1.26.0',
  sections: [
    {
      id: 'see-gomaxprocs-in-action',
      title: 'See GOMAXPROCS in action',
      blocks: [
        {
          type: 'p',
          text: 'The lab below uses recorded traces of two programs. Scheduler Distribution starts eight goroutines, each running a CPU loop of `(i+1)*100000` iterations, joined by a WaitGroup. Worker Pool runs eight jobs on three workers that sleep 8 ms per job. Recorded captures appear immediately. A live rerun needs a connected runner.',
        },
        {
          type: 'p',
          text: `These captures were recorded with ${captureBundle.goVersion} on a ${captureBundle.machine}. Trace elapsed time for the CPU program was ${cpu1} at GOMAXPROCS 1, ${cpu2} at 2, and ${cpu4} at 4. The worker pool stayed near ${pool1} at 1 processor and ${pool4} at 4, because most of that run is sleep. Results vary by machine.`,
        },
        {
          type: 'code',
          lang: 'go',
          filename: 'Scheduler Distribution, minimal variant',
          code: cpuProgram,
        },
      ],
    },
    {
      id: 'what-does-gomaxprocs-control',
      title: 'What does GOMAXPROCS control?',
      blocks: [
        {
          type: 'p',
          text: 'GOMAXPROCS is the number of processors the runtime may use to run Go code at the same time. If eight goroutines are ready and GOMAXPROCS is 1, only one of them runs Go code at a time. The others wait in a runnable state until a processor is free.',
        },
        {
          type: 'h3',
          id: 'goroutines-threads-and-processors',
          text: 'Goroutines, threads and processors',
        },
        {
          type: 'p',
          text: 'Go uses a G-M-P scheduler. G is a goroutine. M is an operating system thread. P is a processor, the resource a thread must hold before it can run Go code. GOMAXPROCS is the count of those P values. Runnable goroutines sit in queues, and an idle processor can take work from another queue. Seeing a goroutine later appear on a different processor does not by itself prove that a steal happened. For the model in more detail, read [how the Go G-M-P scheduler works](/lab/scheduler).',
        },
        {
          type: 'h3',
          id: 'what-it-does-not-limit',
          text: 'What it does not limit',
        },
        {
          type: 'p',
          text: 'GOMAXPROCS does not cap how many goroutines you can create. A service can keep thousands of goroutines while only GOMAXPROCS of them run Go code at once. It also does not cap OS threads. A thread blocked in a system call can exist beyond this number. Use a worker pool or [limit concurrency with a semaphore](/labs/semaphore) to bound application work.',
        },
      ],
    },
    {
      id: 'what-is-the-default-value-of-gomaxprocs',
      title: 'What is the default value of GOMAXPROCS?',
      blocks: [
        {
          type: 'p',
          text: 'From Go 1.5 through Go 1.24, the default was the number of logical CPUs available at startup, the same count `runtime.NumCPU()` reports. Go 1.25 changed the Linux default and added updates while the program runs.',
        },
        {
          type: 'p',
          text: 'On Go 1.25 and later, Linux also reads the cgroup CPU bandwidth limit. If that limit is lower than the available logical CPUs, the default follows the lower value. On every OS, the runtime periodically updates GOMAXPROCS when the available CPUs, the CPU affinity mask, or the cgroup limit change. Updates happen up to once per second, or less often if the program is idle.',
        },
        {
          type: 'h3',
          id: 'gomaxprocs-in-docker-and-kubernetes',
          text: 'GOMAXPROCS in Docker and Kubernetes',
        },
        {
          type: 'p',
          text: 'In Docker and Kubernetes, a CPU limit usually becomes a cgroup CPU bandwidth limit. That is the value Go 1.25 and later can use. Kubernetes CPU requests do not set this default. If the CPU limit is fractional, Go rounds up. For example, 500m becomes 1 before the floor rule below is applied.',
        },
        {
          type: 'p',
          text: 'The container-aware default never goes below 2 unless fewer than 2 logical CPUs are available, or the CPU affinity mask allows fewer than 2 CPUs. A 500m limit on a machine with 8 CPUs therefore becomes GOMAXPROCS 2, not 1. The lab on this page changes GOMAXPROCS directly. It does not simulate cgroup CPU throttling. The table is explanatory only.',
        },
        {
          type: 'h3',
          id: 'worked-example-table',
          text: 'Worked example table',
        },
        {
          type: 'p',
          text: 'These rows are illustrative calculations from the documented rules, not measurements from a cluster.',
        },
        {
          type: 'table',
          table: {
            caption: 'Illustrative GOMAXPROCS defaults, not measured cluster results',
            headers: ['Available CPUs', 'Container limit or setting', 'GOMAXPROCS'],
            rows: [
              ['8', 'No container limit', '8'],
              ['8', 'Container CPU limit 2, Go 1.25+', '2'],
              ['8', 'Container CPU limit 500m, Go 1.25+', '2, because of the floor of 2'],
              ['Any', 'Manual GOMAXPROCS=4', '4, and automatic updates are disabled'],
            ],
          },
        },
        {
          type: 'p',
          text: 'The new defaults also depend on the language version of the module that built the binary. Go documentation says `GODEBUG=containermaxprocs=0` and `GODEBUG=updatemaxprocs=0` are the default for language version 1.24 and below. Check the Go version that built the binary and the `go` line in go.mod. A Go 1.26 toolchain can still produce the old default if go.mod says `go 1.24` or earlier.',
        },
      ],
    },
    {
      id: 'how-to-check-and-change-gomaxprocs',
      title: 'How to check and change GOMAXPROCS',
      blocks: [
        {
          type: 'p',
          text: 'Print the current value without changing it by calling `runtime.GOMAXPROCS(0)`. Passing a number less than 1 returns the current setting. Print `runtime.NumCPU()` beside it when you want to compare the limit with the logical CPU count. The program below is the sample used for this page.',
        },
        {
          type: 'code',
          lang: 'go',
          filename: 'examples/gomaxprocs/main.go',
          code: checkProgram,
        },
        {
          type: 'p',
          text: 'To set the value for one run, use the environment variable: `GOMAXPROCS=2 go run main.go`. To set it in code, call `runtime.GOMAXPROCS(n)` with n of 1 or more. Either manual setting turns off the automatic default and the periodic updates.',
        },
        {
          type: 'code',
          lang: 'bash',
          filename: 'Terminal',
          code: 'go run ./examples/gomaxprocs\nGOMAXPROCS=2 go run ./examples/gomaxprocs\nruntime.GOMAXPROCS(4) // in Go code, disables automatic updates\nruntime.SetDefaultGOMAXPROCS() // Go 1.25+, restore the runtime default',
        },
        {
          type: 'p',
          text: 'On Go 1.25 and later, `runtime.SetDefaultGOMAXPROCS()` restores the runtime default and automatic updates, even if the environment variable or an earlier call had overridden them. To keep the old behavior without a manual value, set `GODEBUG=containermaxprocs=0` to ignore the cgroup CPU limit, or `GODEBUG=updatemaxprocs=0` to stop periodic updates.',
        },
        {
          type: 'p',
          text: 'With the gofunc CLI, capture a lab at a chosen processor count using `gofunc lab work-stealing -mode trace -gomaxprocs 4`. In the browser lab, the P control in the toolbar sets GOMAXPROCS for the next run when a runner is connected. You can then [open your own Go trace](/lab) or compare two captures.',
        },
      ],
    },
    {
      id: 'should-you-change-gomaxprocs',
      title: 'Should you change GOMAXPROCS?',
      blocks: [
        {
          type: 'p',
          text: 'Leave the default for most services. Change it only after a measurement shows that the default is the wrong limit for that program.',
        },
        {
          type: 'ul',
          items: [
            'CPU-bound work can get faster as GOMAXPROCS rises, up to the parallelism the machine or container can actually give you.',
            'Sleeping, channel waits, and lock waits do not become faster just because you add processors. The worker pool capture on this page is that case.',
            'GOMAXPROCS is a poor tool for bounding request concurrency. Use a worker pool or a semaphore for that.',
            'A manual setting freezes the value. If the container CPU limit later changes, the runtime will not follow it until you restore the default.',
          ],
        },
        {
          type: 'h3',
          id: 'do-you-still-need-automaxprocs',
          text: 'Do you still need automaxprocs?',
        },
        {
          type: 'p',
          text: 'For a program built with Go 1.25 or later that uses the new defaults, the runtime covers the common container case that `go.uber.org/automaxprocs` handled. Review leftover manual overrides. An explicit GOMAXPROCS setting disables automatic updates. Also check the go.mod language version, because 1.24 and below keep the old GODEBUG defaults.',
        },
      ],
    },
    {
      id: 'how-to-tell-if-gomaxprocs-is-limiting-your-program',
      title: 'How to tell if GOMAXPROCS is limiting your program',
      blocks: [
        {
          type: 'p',
          text: 'Read a trace, not only a wall clock. If many goroutines spend time runnable while every processor is busy, CPU parallelism is a likely limit. Raising GOMAXPROCS, or giving the container more CPU, is then worth testing. If goroutines spend that time waiting on channels, mutexes, or sleep, adding processors will not remove those waits.',
        },
        {
          type: 'p',
          text: 'In the CPU capture at GOMAXPROCS 1, workers stay runnable while P0 is busy. At GOMAXPROCS 4, more processors run and the same program finishes sooner on this machine. In the worker pool capture, processors sit idle while workers sleep. That idle time is waiting, not a missing processor. Rerun either program in the [Scheduler Distribution lab](/labs/work-stealing) or the [Worker Pool lab](/labs/worker-pool).',
        },
      ],
    },
    {
      id: 'common-mistakes',
      title: 'Common mistakes',
      blocks: [
        {
          type: 'ul',
          items: [
            'Treating GOMAXPROCS as a goroutine limit. The program can still create more goroutines than the processor count. Bound work with a pool or semaphore.',
            'Setting GOMAXPROCS to 1 to avoid data races. Goroutines still interleave at 1 processor. Use `go test -race` and proper synchronization.',
            'Expecting a Kubernetes CPU request to lower the default. Only a CPU limit, on Linux cgroups, feeds the Go 1.25+ container rule.',
            'Leaving `GOMAXPROCS=1` in a deployment after moving to Go 1.25. The manual value disables the container-aware default and automatic updates.',
          ],
        },
      ],
    },
  ],
  faq: [
    {
      question: 'What is the default value of GOMAXPROCS?',
      answer:
        "GOMAXPROCS defaults to the number of logical CPUs available to the process. Since Go 1.25, Linux also considers a container's CPU limit, and the runtime can update the default while the program runs.",
    },
    {
      question: 'What is the difference between GOMAXPROCS and NumCPU?',
      answer:
        '`runtime.NumCPU()` returns the number of logical CPUs. `runtime.GOMAXPROCS(0)` returns the current limit on parallel execution of Go code. The two can differ in a container with a CPU limit or after a manual setting.',
    },
    {
      question: 'Does GOMAXPROCS limit the number of goroutines?',
      answer:
        'No. A program can create many more goroutines than GOMAXPROCS. GOMAXPROCS limits how many of them execute Go code in parallel.',
    },
    {
      question: 'How do I check GOMAXPROCS without changing it?',
      answer:
        'Call `runtime.GOMAXPROCS(0)`. Passing a value less than 1 returns the current setting without changing it.',
    },
    {
      question: 'Do I still need automaxprocs with Go 1.25?',
      answer:
        'Usually not for a newly built program that uses Go 1.25 or later defaults, because the runtime reads Linux container CPU limits itself. Review any manual GOMAXPROCS setting, which turns off the automatic behavior.',
    },
    {
      question: 'Does setting GOMAXPROCS to 1 prevent data races?',
      answer:
        'No. Goroutines can still be interleaved at GOMAXPROCS 1, and unsynchronized access to shared data is still a data race. Use `go test -race` and proper synchronization.',
    },
  ],
  sources: [
    {
      href: 'https://go.dev/doc/go1.25#container-aware-gomaxprocs',
      label: 'Go 1.25 release notes',
    },
    {
      href: 'https://go.dev/blog/container-aware-gomaxprocs',
      label: 'Container-aware GOMAXPROCS',
    },
    { href: 'https://pkg.go.dev/runtime#GOMAXPROCS', label: 'runtime.GOMAXPROCS' },
    { href: 'https://pkg.go.dev/runtime#NumCPU', label: 'runtime.NumCPU' },
    {
      href: 'https://pkg.go.dev/runtime#SetDefaultGOMAXPROCS',
      label: 'runtime.SetDefaultGOMAXPROCS',
    },
  ],
  related: [
    { href: '/lab/scheduler', label: 'how the Go G-M-P scheduler works' },
    { href: '/labs/work-stealing', label: 'open the full Scheduler Distribution lab' },
    { href: '/labs/worker-pool', label: 'Worker Pool lab' },
    { href: '/labs/semaphore', label: 'limit concurrency with a semaphore' },
    { href: '/lab', label: 'open your own Go trace' },
    { href: '/lab/memory', label: 'GOGC and memory' },
  ],
};

export const guides: Guide[] = [gomaxprocsGuide];

export const guideLinks = [
  ...guides.map((guide) => ({ path: guide.path, h1: guide.h1, summary: guide.answer })),
  { path: readTraceGuide.path, h1: readTraceGuide.h1, summary: readTraceGuide.description },
];

export const guidesIndex = {
  path: '/guides',
  title: 'Go Runtime Guides: Traces, GOMAXPROCS and Scheduler | gofunc',
  description:
    'Read gofunc guides for Go runtime questions: how to read go tool trace, GOMAXPROCS and container defaults, with sample traces you can open in the browser.',
  h1: 'Go runtime guides',
};

export function guideBySlug(slug: string) {
  return guides.find((guide) => guide.slug === slug);
}

function visibleText(guide: Guide) {
  const parts = [guide.h1, guide.answer];
  for (const section of guide.sections) {
    parts.push(section.title);
    for (const block of section.blocks) {
      if (block.type === 'p' || block.type === 'note' || block.type === 'h3')
        parts.push(block.text);
      if (block.type === 'ul' || block.type === 'ol') parts.push(...block.items);
      if (block.type === 'table') {
        parts.push(block.table.caption, ...block.table.headers, ...block.table.rows.flat());
      }
    }
  }
  for (const item of guide.faq) parts.push(item.question, item.answer);
  return parts.join(' ');
}

export function guideWordCount(guide: Guide) {
  return visibleText(guide)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`[^`]+`/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
}

export function guidePlainText(guide: Guide) {
  return visibleText(guide);
}
