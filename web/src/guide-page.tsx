import { lazy, Suspense, useEffect } from 'react';
import { Link } from 'react-router';
import { readTraceGuide as g } from './guides/read-trace-content';
import { LandingHeader } from './landing';
import { applyMeta } from './route-meta';
import { CodeBlock } from './ui/code-block';
import { LandingFooter } from './ui/landing-footer';

const TraceWalkthrough = lazy(() =>
  import('./guides/trace-walkthrough').then((mod) => ({ default: mod.TraceWalkthrough })),
);

const toc = [
  ['sample', 'A sample trace to follow along with'],
  ['record', 'Record and open a short trace'],
  ['views', 'Which go tool trace view should you open first?'],
  ['proc', 'How to read the processor timeline'],
  ['analysis', 'How to read Goroutine analysis'],
  ['walk', 'Walk through the worker-pool trace'],
  ['sched', 'How to recognize scheduler waits and GC in a trace'],
  ['pprof', 'When to use pprof instead'],
  ['mistakes', 'Common misreadings'],
  ['faq', 'Frequently asked questions'],
] as [string, string][];

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="landing-page">
      <div className="landing-frame">
        <LandingHeader />
        <main className="mx-auto w-full max-w-[880px] px-5 py-10 sm:px-8 sm:py-16">{children}</main>
        <LandingFooter />
      </div>
    </div>
  );
}

function DataTable({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return (
    <div className="my-4 overflow-x-auto">
      <table className="w-full border-collapse text-left text-[14px]">
        <thead>
          <tr>
            {headers.map((header) => (
              <th
                key={header}
                className="border-b border-neutral-200 px-3 py-2 font-medium dark:border-neutral-800"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.join('|')}>
              {row.map((cell) => (
                <td
                  key={cell}
                  className="border-b border-neutral-100 px-3 py-2 align-top text-neutral-700 dark:border-neutral-900 dark:text-neutral-300"
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function GuideArticle() {
  useEffect(() => {
    applyMeta({
      title: g.title,
      description: g.description,
      url: `https://gofunc.xyz${g.path}`,
      name: g.name,
    });
  }, []);
  return (
    <Shell>
      <nav aria-label="Breadcrumb" className="mb-6 text-[13px] text-neutral-500">
        <Link to="/" className="no-underline hover:text-neutral-900">
          Home
        </Link>
        {' > '}
        <Link to="/guides" className="no-underline hover:text-neutral-900">
          Guides
        </Link>
        {' > '}
        <span>How to read go tool trace</span>
      </nav>
      <article>
        <h1 className="m-0 text-[clamp(30px,4.6vw,46px)] leading-[1.15] font-medium tracking-tight">
          {g.h1}
        </h1>
        <p className="mt-4 text-[17px] leading-[1.65] text-neutral-700 dark:text-neutral-300">
          {g.directAnswer}
        </p>
        <p className="mt-3 text-[13px] text-neutral-500">
          By {g.author}. Updated {g.dateModified}. Checked against {g.goVersion}.
        </p>

        <section className="mt-8" aria-labelledby="sample">
          <h2 id="sample" className="text-[26px] font-medium tracking-tight">
            A sample trace to follow along with
          </h2>
          <p className="text-[16px] leading-relaxed text-neutral-700 dark:text-neutral-300">
            Follow one recorded worker-pool run: 8 jobs, 3 workers, a buffer of 2, and an 8 ms sleep
            in each job. The capture lasts {g.captures.workers3.duration} with GOMAXPROCS{' '}
            {g.captures.workers3.gomaxprocs}. A second capture of the same program with 1 worker
            lasts {g.captures.workers1.duration}. Both files were recorded with {g.goVersion}.
          </p>
          <Suspense
            fallback={
              <div className="min-h-[420px] rounded-2xl border border-neutral-200 p-4 dark:border-neutral-800">
                <p>Loading the recorded sample.</p>
              </div>
            }
          >
            <TraceWalkthrough />
          </Suspense>
          <details className="mt-4 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
            <summary className="cursor-pointer font-medium">Source code for the sample</summary>
            <div className="mt-3">
              <CodeBlock code={g.sourceCode} language="go" filename="worker-pool.go" />
            </div>
          </details>
          <p className="text-[16px] leading-relaxed text-neutral-700 dark:text-neutral-300">
            You can also <Link to="/labs/worker-pool">run the worker pool lab</Link> or{' '}
            <a href="/guides/worker-pool-3-workers.trace" download>
              download the 3-worker trace
            </a>
            .
          </p>
        </section>

        <nav
          aria-label="Table of contents"
          className="my-8 rounded-2xl bg-neutral-50 p-4 dark:bg-neutral-900"
        >
          <p className="mt-0 mb-2 text-[13px] font-medium tracking-wide text-neutral-500 uppercase">
            On this page
          </p>
          <ol className="m-0 grid gap-1 pl-5 text-[14px]">
            {toc.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`}>{label}</a>
              </li>
            ))}
          </ol>
        </nav>

        <section aria-labelledby="record">
          <h2 id="record" className="text-[26px] font-medium tracking-tight">
            Record and open a short trace
          </h2>
          <p className="text-[16px] leading-relaxed text-neutral-700 dark:text-neutral-300">
            Record a short slice of a test, then open the file with the tool that ships with Go.
          </p>
          <CodeBlock
            code={'go test -trace=trace.out ./pkg\ngo tool trace trace.out'}
            language="bash"
            filename="Terminal"
            showLineNumbers={false}
          />
          <p className="text-[16px] leading-relaxed text-neutral-700 dark:text-neutral-300">
            You can also call <code>trace.Start</code> and <code>trace.Stop</code> from{' '}
            <code>runtime/trace</code>, or download a trace from a service that imports{' '}
            <code>net/http/pprof</code>. Other recording methods are on the{' '}
            <Link to="/lab">lab page, where you can open your Go trace file in the browser</Link>.
            The official viewer page is only actively tested on Chrome and Chromium. The blocking
            profiles still open in other browsers.
          </p>
        </section>

        <section aria-labelledby="views">
          <h2 id="views" className="text-[26px] font-medium tracking-tight">
            Which go tool trace view should you open first?
          </h2>
          <p className="text-[16px] leading-relaxed text-neutral-700 dark:text-neutral-300">
            Open the view that matches the question. The names below are the labels on the{' '}
            {g.goVersion} start page.
          </p>
          <DataTable
            headers={['Question', 'go tool trace view', 'Matching gofunc view']}
            rows={g.viewTable}
          />
          <p className="text-[16px] leading-relaxed text-neutral-700 dark:text-neutral-300">
            Goroutine analysis first lists start locations. Click a start location to open the
            per-goroutine table for that group. gofunc does not show user-defined tasks and regions.
            Use go tool trace when you need those.
          </p>
        </section>

        <section aria-labelledby="proc">
          <h2 id="proc" className="text-[26px] font-medium tracking-tight">
            How to read the processor timeline
          </h2>
          <p className="text-[16px] leading-relaxed text-neutral-700 dark:text-neutral-300">
            View trace by proc draws one row per logical processor. Read it when you want to know
            when work actually ran.
          </p>
          <h3 className="text-[20px] font-medium">Rows and bars</h3>
          <p className="text-[16px] leading-relaxed text-neutral-700 dark:text-neutral-300">
            Each row is a logical processor (P). The horizontal axis is elapsed time. A colored bar
            is one goroutine running on that processor. GOMAXPROCS sets how many of those rows you
            get. In the 3-worker sample, four processor rows appear because the capture ran with
            GOMAXPROCS 4.
          </p>
          <h3 className="text-[20px] font-medium">Gaps</h3>
          <p className="text-[16px] leading-relaxed text-neutral-700 dark:text-neutral-300">
            An idle processor can mean goroutines are blocked, or that there is no work left. In
            this sample the processors are often idle while workers sleep. That idle time is the
            sleep, not a stuck scheduler.
          </p>
          <h3 className="text-[20px] font-medium">Viewer controls</h3>
          <p className="text-[16px] leading-relaxed text-neutral-700 dark:text-neutral-300">
            In the official trace view, W and S zoom and A and D pan. Click a span to see its
            duration and the stack at the moment the goroutine yielded the processor.
          </p>
        </section>

        <section aria-labelledby="analysis">
          <h2 id="analysis" className="text-[26px] font-medium tracking-tight">
            How to read Goroutine analysis
          </h2>
          <p className="text-[16px] leading-relaxed text-neutral-700 dark:text-neutral-300">
            Goroutine analysis tells you whether time went to running, waiting for a processor, or
            blocking.
          </p>
          <p className="text-[16px] leading-relaxed text-neutral-700 dark:text-neutral-300">
            Running means the goroutine held a processor and executed. Runnable means it was ready
            and waiting for a processor. That wait is Sched wait time. Blocked means it could not
            continue until something else happened, such as a channel operation, a lock, a timer, or
            I/O.
          </p>
          <DataTable
            headers={['Kind of wait', 'Column labels in Goroutine analysis', 'What it means']}
            rows={g.analysisTable}
          />
          <p className="text-[16px] leading-relaxed text-neutral-700 dark:text-neutral-300">
            Block reasons come from the runtime. In this sample you will see sleep, chan receive,
            select, and sync. A send inside <code>select</code> is recorded as select, even though
            the code is waiting to send.
          </p>
          <h3 className="text-[20px] font-medium">Why cumulative wait can exceed elapsed time</h3>
          <p className="text-[16px] leading-relaxed text-neutral-700 dark:text-neutral-300">
            Several goroutines can wait during the same interval. Adding those waits together counts
            overlapping time more than once. In the 3-worker capture, application sleep totals about
            65 ms while the trace lasts 24.64 ms, because three workers slept at the same time.
          </p>
        </section>

        <section aria-labelledby="walk">
          <h2 id="walk" className="text-[26px] font-medium tracking-tight">
            Walk through the worker-pool trace
          </h2>
          <p className="text-[16px] leading-relaxed text-neutral-700 dark:text-neutral-300">
            Use the sample above. Answer the prediction, then use the four step buttons. Each step
            selects an interval that exists in the recorded capture.
          </p>
          <ol className="grid gap-4 pl-5">
            {g.walkthrough.map((step) => (
              <li
                key={step.title}
                className="text-[16px] leading-relaxed text-neutral-700 dark:text-neutral-300"
              >
                <strong className="text-neutral-900 dark:text-neutral-100">{step.title}.</strong>{' '}
                {step.body}
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="sched">
          <h2 id="sched" className="text-[26px] font-medium tracking-tight">
            How to recognize scheduler waits and GC in a trace
          </h2>
          <p className="text-[16px] leading-relaxed text-neutral-700 dark:text-neutral-300">
            Scheduler wait shows up as runnable time. GC shows up as collector work on the processor
            view, and as Minimum mutator utilization.
          </p>
          <p className="text-[16px] leading-relaxed text-neutral-700 dark:text-neutral-300">
            The worker-pool jobs spend most of their time asleep, so runnable intervals there are
            short. The CPU-bound sample from{' '}
            <Link to="/labs/work-stealing">Scheduler Distribution</Link> at GOMAXPROCS 1 is a
            clearer picture. That capture lasts {g.captures.cpu1.duration}.{' '}
            {g.captures.cpu1.runnableGoroutine} stays runnable for {g.captures.cpu1.runnable} while
            another goroutine holds the only processor. Use the button in the sample panel to open
            that capture.
          </p>
          <p className="text-[16px] leading-relaxed text-neutral-700 dark:text-neutral-300">
            These worker-pool captures recorded 0 GC cycles. They are too short and allocate too
            little to force a collection. To inspect garbage collection,{' '}
            <Link to="/lab/memory">inspect Go garbage collection</Link> on a capture that has a
            cycle. On the official processor view, the GC row shows when the collector ran.
          </p>
        </section>

        <section aria-labelledby="pprof">
          <h2 id="pprof" className="text-[26px] font-medium tracking-tight">
            When to use pprof instead
          </h2>
          <p className="text-[16px] leading-relaxed text-neutral-700 dark:text-neutral-300">
            Use a trace when the question is about latency: when goroutines ran, waited, or sat
            runnable. Use pprof when the question is about sampled CPU time or allocations. A
            sleeping worker barely shows up in a CPU profile, because sleep is not CPU work. You can{' '}
            <Link to="/lab/profiles">read a pprof flame graph</Link> in the lab.
          </p>
        </section>

        <section aria-labelledby="mistakes">
          <h2 id="mistakes" className="text-[26px] font-medium tracking-tight">
            Common misreadings
          </h2>
          <ul className="grid gap-3 pl-5 text-[16px] leading-relaxed text-neutral-700 dark:text-neutral-300">
            <li>
              Treating a flame graph's horizontal axis as time. Width is sample weight. A trace
              interval is elapsed time.
            </li>
            <li>
              Assuming every blocked goroutine is leaked. Workers in this sample block on purpose.
              To <Link to="/blog/goroutine-leaks">tell a blocked goroutine from a leak</Link>, ask
              whether anything later can release it.
            </li>
            <li>
              Assuming movement between processors proves work stealing. The trace shows where a
              goroutine ran. It does not record every steal.
            </li>
            <li>
              Expecting ordinary traces to show channel values. The sample logs job numbers with{' '}
              <code>trace.Logf</code>, but the channel payload itself is not in the trace.
            </li>
          </ul>
        </section>

        <section aria-labelledby="faq">
          <h2 id="faq" className="text-[26px] font-medium tracking-tight">
            Frequently asked questions
          </h2>
          <div className="grid gap-5">
            {g.faq.map(([question, answer]) => (
              <div key={question}>
                <h3 className="m-0 text-[17px] font-semibold tracking-tight">{question}</h3>
                <p className="mt-1 mb-0 text-[16px] leading-relaxed text-neutral-700 dark:text-neutral-300">
                  {answer}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-[26px] font-medium tracking-tight">Sources and related pages</h2>
          <ul className="pl-5 text-[16px] leading-relaxed">
            {g.sources.map(([name, url]) => (
              <li key={url}>
                <a href={url}>{name}</a>
              </li>
            ))}
            {g.related.map(([path, label]) => (
              <li key={path}>
                <Link to={path}>{label}</Link>
              </li>
            ))}
          </ul>
        </section>
      </article>
    </Shell>
  );
}
