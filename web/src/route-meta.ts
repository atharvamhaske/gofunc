const pages: Record<string, [string, string]> = {
  '/': ['Go runtime laboratory', 'Run Go examples locally and inspect goroutines, execution traces, and profiles.'],
  '/inside': ['Inside the laboratory', 'Explore the interactive Go lab and its runtime tools.'],
  '/local': ['Local setup', 'Set up the local Go runner and capture your first experiment.'],
  '/footer': ['Explore gofunc', 'Find the lab, setup guide, and project resources.'],
  '/terms': ['Terms of use', 'Read the terms for using gofunc.'],
  '/data-policy': ['Data policy', 'Learn how gofunc handles code, captures, and local execution.'],
  '/lab': ['Laboratory', 'Start an experiment, explore a Go pattern, or import a capture.'],
  '/lab/timeline': ['Timeline', 'Follow goroutine state changes in an execution trace.'],
  '/lab/scheduler': ['G-M-P', 'Inspect goroutines, processors, and OS threads.'],
  '/lab/memory': ['Memory & GC', 'Inspect heap usage and garbage collection.'],
  '/lab/profiles': ['Profiles', 'Explore sampled functions and flamegraphs.'],
  '/lab/compiler': ['Compiler', 'Inspect escape analysis, inlining, and compiler output.'],
  '/lab/learn': ['Learn', 'Explore Go runtime concepts in the laboratory.'],
  '/lab/compare': ['Compare', 'Compare captured runs and inspect their differences.'],
  '/lab/interview': ['Interview', 'Practice answering Go runtime questions.'],
  '/lab/repository': ['Repository', 'Inspect a Go project with the local toolchain.'],
  '/lab/distributed': ['Distributed', 'Inspect captures from multiple processes.'],
  '/lab/challenges': ['Challenges', 'Practice Go with programming challenges.'],
  '/lab/tools': ['Runtime tools', 'Explore the Go runtime tools available in the lab.'],
};

export const pagePaths = Object.keys(pages);

export function pageMeta(pathname: string) {
  const path = (pathname.endsWith('/') ? pathname.slice(0, -1) : pathname) || '/';
  const [name, description] = pages[path] ?? ['Page not found', 'Explore the Go runtime laboratory.'];
  return { title: name + ' · gofunc.xyz', description, url: 'https://gofunc.xyz' + path };
}
