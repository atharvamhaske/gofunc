const pages: Record<string, [string, string]> = {
  '/': ['Golang runtime visualizer and trace viewer', 'Learn Go concurrency by seeing it: visualize goroutines, execution traces, pprof flamegraphs, and the G-M-P scheduler in a free Golang lab.'],
  '/inside': ['Inside the Go runtime laboratory', 'Tour the interactive Go lab: goroutine timelines, scheduler views, memory and GC charts, CPU profiles, and compiler output.'],
  '/local': ['Install the gofunc CLI', 'Install gofunc with Homebrew, capture a Go execution trace or pprof profile, and open it in the terminal or the browser lab.'],
  '/footer': ['Explore gofunc', 'Find the Go runtime lab, the setup guide, and gofunc project resources.'],
  '/terms': ['Terms of use', 'Read the terms for using gofunc.'],
  '/data-policy': ['Data policy', 'Learn how gofunc handles code, captures, and local execution.'],
  '/lab': ['Go runtime laboratory', 'Run a Go concurrency experiment, explore a goroutine pattern, or import a trace or pprof capture to inspect in the browser.'],
  '/lab/timeline': ['Goroutine timeline', 'Follow goroutine state changes, blocking, and wait reasons in a Go execution trace from runtime/trace.'],
  '/lab/scheduler': ['Go scheduler G-M-P', 'See how the Go scheduler places goroutines on processors and OS threads with the G-M-P model.'],
  '/lab/memory': ['Go memory and GC', 'Inspect Go heap growth, allocations, and garbage collector cycles from a captured workload.'],
  '/lab/profiles': ['pprof flamegraph viewer', 'Explore Go CPU and memory pprof profiles with flat and cumulative weights, stack samples, and flamegraphs.'],
  '/lab/compiler': ['Go escape analysis and inlining', 'Inspect Go escape analysis, inlining decisions, and compiler output for your code.'],
  '/lab/learn': ['Learn Go concurrency', 'Learn Golang concurrency, goroutines, channels, the scheduler, and garbage collection through interactive Go runtime lessons.'],
  '/lab/compare': ['Compare Go traces', 'Compare two Go execution traces side by side and see how elapsed time and wait reasons changed.'],
  '/lab/interview': ['Golang interview practice', 'Practice Golang concurrency and runtime interview questions on goroutines, channels, the scheduler, and garbage collection.'],
  '/lab/repository': ['Analyze a Go repository', 'Trace, benchmark, and profile a local Go project with the Go toolchain.'],
  '/lab/distributed': ['Distributed Go traces', 'Inspect Go runtime captures from multiple processes on a shared timeline.'],
  '/lab/challenges': ['Go concurrency challenges', 'Practice Golang with concurrency exercises on goroutines, channels, context cancellation, worker pools, and rate limiting.'],
  '/lab/tools': ['Go runtime tools', 'Explore Go runtime tools in the lab: execution trace, pprof, benchmarks, coverage, and escape analysis.'],
};

export const pagePaths = Object.keys(pages);

export function pageMeta(pathname: string) {
  const path = (pathname.endsWith('/') ? pathname.slice(0, -1) : pathname) || '/';
  const [name, description] = pages[path] ?? ['Page not found', 'Explore the Go runtime laboratory.'];
  return { name, title: name + ' · gofunc.xyz', description, url: 'https://gofunc.xyz' + path };
}
