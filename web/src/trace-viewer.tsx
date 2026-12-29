import { Upload } from 'lucide-react';
import { type DragEvent, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { LandingHeader } from './landing';
import type { Report } from './model';
import { ns } from './model';
import { displayFileName, waitReasonTotals } from './trace-import';
import {
  comparisonCopy,
  extraCopy,
  formatsTable,
  limits,
  noJsNote,
  openSteps,
  recordFromCLI,
  recordFromProgram,
  recordFromTest,
  recordFromTestAlt,
  relatedLinks,
  sampleSummary,
  sampleTraceName,
  sampleTracePath,
  traceViewerFaq,
  traceViewerGoVersion,
  traceViewerH1,
  traceViewerLede,
  traceViewerUpdated,
  troubleshooting,
} from './trace-viewer-content';
import { CodeBlock } from './ui/code-block';
import { LandingFooter } from './ui/landing-footer';

const embedded = typeof window !== 'undefined' && window.self !== window.top;

export function TraceViewerPage({
  busy,
  error,
  profileOffer,
  onFile,
  onSample,
  onOpenProfile,
  onDismissProfile,
  onStart,
}: {
  busy: boolean;
  error: string;
  profileOffer: string;
  onFile: (file: File) => void;
  onSample: () => void;
  onOpenProfile: () => void;
  onDismissProfile: () => void;
  onStart: () => void;
}) {
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const takeFile = (file: File | undefined) => {
    if (file) onFile(file);
  };
  const onDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setDragOver(false);
    takeFile(event.dataTransfer.files[0]);
  };

  return (
    <div className={embedded ? 'bg-white dark:bg-neutral-900' : 'landing-page'}>
      <div className={embedded ? '' : 'landing-frame'}>
        {!embedded && <LandingHeader />}
        <main className="mx-auto w-full max-w-[860px] px-5 py-8 sm:px-8 sm:py-12">
          {!embedded && (
            <nav
              aria-label="Breadcrumb"
              className="mb-6 text-[13px] text-neutral-500 dark:text-neutral-400"
            >
              <Link
                to="/"
                className="text-neutral-600 no-underline hover:text-neutral-950 dark:text-neutral-300"
              >
                Home
              </Link>
              <span aria-hidden="true"> / </span>
              <span>Go trace file viewer</span>
            </nav>
          )}
          <h1 className="m-0 max-w-3xl text-[clamp(32px,5vw,48px)] leading-[1.15] font-medium tracking-[-0.035em] text-neutral-950 dark:text-neutral-50">
            {traceViewerH1}
          </h1>
          <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-neutral-600 dark:text-neutral-400">
            {traceViewerLede}
          </p>
          {!embedded && (
            <p className="mt-3 text-[13px] text-neutral-500 dark:text-neutral-400">
              Atharva Mhaske · Updated {traceViewerUpdated} · Checked with {traceViewerGoVersion}
            </p>
          )}

          <section
            aria-labelledby="trace-drop-title"
            className={`mt-8 rounded-2xl border border-dashed p-5 sm:p-7 ${
              dragOver
                ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/10'
                : 'border-neutral-300 bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900'
            }`}
            onDragEnter={(event) => {
              event.preventDefault();
              setDragOver(true);
            }}
            onDragOver={(event) => {
              event.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
          >
            <h2
              id="trace-drop-title"
              className="m-0 text-[18px] font-medium text-neutral-950 dark:text-neutral-50"
            >
              Drop a Go trace file
            </h2>
            <p className="mt-2 mb-5 text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-400">
              Parsing stays in this browser. The file is not uploaded.
            </p>
            <div className="flex flex-wrap gap-3">
              <input
                ref={input}
                id={inputId}
                className="sr-only"
                type="file"
                accept=".json,.trace,.out,.pprof,.prof,application/json"
                onChange={(event) => {
                  takeFile(event.target.files?.[0]);
                  event.target.value = '';
                }}
              />
              <button
                type="button"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#0045cf] bg-[#0055ff] px-5 py-3 text-[15px] font-medium text-white hover:bg-[#004be0]"
                onClick={() => input.current?.click()}
              >
                <Upload size={16} aria-hidden="true" />
                Choose a trace file
              </button>
              <button
                type="button"
                className="inline-flex min-h-11 items-center rounded-xl border border-neutral-200 bg-white px-5 py-3 text-[15px] font-medium text-neutral-800 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
                onClick={onSample}
                disabled={busy}
              >
                Open sample trace
              </button>
              <a
                className="inline-flex min-h-11 items-center rounded-xl px-3 text-[15px] text-blue-700 no-underline hover:underline dark:text-blue-300"
                href={sampleTracePath}
                download={sampleTraceName}
              >
                Download sample
              </a>
            </div>
            <p className="mt-4 mb-0 text-[13px] leading-relaxed text-neutral-500 dark:text-neutral-400">
              Accepts .trace, .out, gofunc JSON and pprof files up to 64 MiB. Free, no signup,
              parsed locally.
            </p>
            {busy && (
              <p
                role="status"
                className="mt-4 mb-0 text-[15px] text-neutral-700 dark:text-neutral-200"
              >
                Parsing the file in this browser…
              </p>
            )}
            {error && (
              <p role="alert" className="mt-4 mb-0 text-[15px] text-red-700 dark:text-red-400">
                {error}
              </p>
            )}
            {profileOffer && (
              <div className="mt-4 rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-700 dark:bg-neutral-950">
                <p className="m-0 text-[15px] text-neutral-700 dark:text-neutral-200">
                  {displayFileName(profileOffer)} looks like a pprof profile. Open it in the profile
                  viewer? The file stays on your device.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="inline-flex min-h-10 items-center rounded-lg bg-[#0055ff] px-4 text-[14px] font-medium text-white"
                    onClick={onOpenProfile}
                  >
                    Open in profile viewer
                  </button>
                  <Link
                    to="/lab/profiles"
                    className="inline-flex min-h-10 items-center rounded-lg px-3 text-[14px] text-blue-700 no-underline dark:text-blue-300"
                  >
                    Go to the pprof viewer
                  </Link>
                  <button
                    type="button"
                    className="inline-flex min-h-10 items-center rounded-lg px-3 text-[14px] text-neutral-600 dark:text-neutral-300"
                    onClick={onDismissProfile}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </section>

          <section className="mt-8 rounded-2xl border border-neutral-200 p-5 dark:border-neutral-800">
            <h2 className="m-0 text-[18px] font-medium">Sample: Worker Pool trace</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-400">
              Recorded from the Worker Pool lab with 8 jobs, 3 workers, buffer size 2 and delay 8
              ms. The interactive timeline loads when you choose Open sample trace.
            </p>
            <img
              src="/screens/trace-viewer-sample.png"
              alt="Worker Pool goroutine timeline with a labelled sleep interval and call stack"
              width={1200}
              height={750}
              className="mt-4 h-auto w-full rounded-xl border border-neutral-200 dark:border-neutral-800"
            />
            <dl className="mt-4 grid gap-3 sm:grid-cols-3">
              <div>
                <dt className="text-[12px] text-neutral-500">File</dt>
                <dd className="m-0 text-[15px]">{sampleSummary.file}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-neutral-500">Capture duration</dt>
                <dd className="m-0 text-[15px]">{sampleSummary.duration}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-neutral-500">Goroutines</dt>
                <dd className="m-0 text-[15px]">{sampleSummary.goroutines}</dd>
              </div>
            </dl>
            <p className="mt-4 mb-1 text-[13px] text-neutral-500">
              Largest cumulative wait reasons. These sums can overlap and exceed elapsed time.
            </p>
            <ul className="mt-0 mb-0 pl-5 text-[15px] text-neutral-700 dark:text-neutral-300">
              {sampleSummary.waits.map(([reason, time]) => (
                <li key={reason}>
                  {reason}: {time}
                </li>
              ))}
            </ul>
            <p className="mt-4 mb-0 text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-400">
              {sampleSummary.observation}
            </p>
          </section>

          {!embedded && (
            <>
              <p className="mt-8 text-[14px] text-neutral-500 dark:text-neutral-400">{noJsNote}</p>
              <section className="mt-10">
                <h2>How to open a Go trace file</h2>
                <ol className="pl-5 text-[15px] leading-relaxed text-neutral-700 dark:text-neutral-300">
                  {openSteps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
                <p className="text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-400">
                  Accepted formats are .trace, .out and gofunc JSON. pprof files can also be opened.
                  For profiles, use the <Link to="/lab/profiles">pprof viewer</Link>.
                </p>
              </section>

              <section className="mt-10">
                <h2>How to record a Go execution trace</h2>
                <h3>From a test</h3>
                <p>
                  Run <code>{recordFromTest}</code> and replace <code>./pkg</code> with your package
                  path. Official docs also show <code>{recordFromTestAlt}</code>.
                </p>
                <h3>From a program</h3>
                <p>Write the trace to a local file, then stop tracing so the runtime flushes it.</p>
                <CodeBlock code={recordFromProgram} language="go" filename="trace.out example" />
                <h3>From a running service</h3>
                <p>
                  If the process imports <code>net/http/pprof</code>, it can expose{' '}
                  <code>/debug/pprof/trace</code>. gofunc can attach to a running service. See{' '}
                  <Link to="/local">local setup</Link>. Do not expose pprof endpoints publicly.
                </p>
                <h3>With the gofunc CLI</h3>
                <p>
                  <code>{recordFromCLI}</code>
                </p>
              </section>

              <section className="mt-10">
                {extraCopy.map((paragraph) => (
                  <p
                    key={paragraph}
                    className="text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-400"
                  >
                    {paragraph}
                  </p>
                ))}
              </section>

              <section className="mt-10">
                <h2>What the viewer shows</h2>
                <h3>Goroutine timeline</h3>
                <p>
                  One row per goroutine. Each interval is running, runnable, in a syscall, or
                  waiting. Select an interval to read its duration, wait reason and stack, then step
                  between intervals or zoom.
                </p>
                <h3>Wait reasons</h3>
                <p>
                  Waiting intervals are labelled with reasons such as chan receive, select, sleep
                  and sync.
                </p>
                <h3>Processors, memory and GC</h3>
                <p>
                  After a trace opens, switch to the scheduler view for processor rows, or the
                  memory view for heap and GC samples from the same capture. Runtime goroutines can
                  be hidden or included.
                </p>
              </section>

              <section className="mt-10">
                <h2>Supported files and limits</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[14px]">
                    <thead>
                      <tr>
                        <th className="py-2 pr-3">Input</th>
                        <th className="py-2 pr-3">Where it comes from</th>
                        <th className="py-2">Result</th>
                      </tr>
                    </thead>
                    <tbody>
                      {formatsTable.map(([input, from, result]) => (
                        <tr key={input}>
                          <td className="py-2 pr-3 align-top">{input}</td>
                          <td className="py-2 pr-3 align-top">{from}</td>
                          <td className="py-2 align-top">{result}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <ul className="pl-5 text-[15px] leading-relaxed text-neutral-700 dark:text-neutral-300">
                  {limits.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>

              <section className="mt-10">
                <h2>If your trace does not open</h2>
                {troubleshooting.map(([title, copy]) => (
                  <div key={title}>
                    <h3>{title}</h3>
                    <p>{copy}</p>
                  </div>
                ))}
              </section>

              <section className="mt-10">
                <h2>gofunc, go tool trace or Gotraceui?</h2>
                <p>{comparisonCopy}</p>
                <p>
                  Read <Link to="/vs/go-tool-trace">gofunc vs go tool trace</Link> and{' '}
                  <Link to="/vs/gotraceui">gofunc vs Gotraceui</Link>.
                </p>
              </section>

              <section className="mt-10">
                <h2>Frequently asked questions</h2>
                {traceViewerFaq.map(([question, answer]) => (
                  <div key={question} className="mt-5">
                    <h3 className="m-0 text-[17px]">{question}</h3>
                    <p className="mt-1 mb-0">{answer}</p>
                  </div>
                ))}
              </section>

              <section className="mt-10">
                <h2>Related tools and guides</h2>
                <ul className="pl-5">
                  {relatedLinks.map(([path, label]) => (
                    <li key={path}>
                      <Link to={path}>{label}</Link>
                    </li>
                  ))}
                </ul>
                <p className="mt-6">
                  You can also{' '}
                  <button
                    type="button"
                    className="text-blue-700 underline dark:text-blue-300"
                    onClick={onStart}
                  >
                    start a lab experiment
                  </button>
                  .
                </p>
              </section>
            </>
          )}
        </main>
        {!embedded && <LandingFooter />}
      </div>
    </div>
  );
}

export function TraceSummaryStrip({
  name,
  report,
  onReset,
}: {
  name: string;
  report: Report;
  onReset: () => void;
}) {
  const waits = waitReasonTotals(report).slice(0, 4);
  return (
    <section className="mb-4 rounded-xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-950">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="m-0 text-[16px] font-medium">Opened {displayFileName(name)}</h2>
          <p className="mt-1 mb-0 text-[14px] text-neutral-600 dark:text-neutral-400">
            {report.trace
              ? `Duration ${ns(report.trace.duration)}. ${report.trace.goroutines.length} goroutines.`
              : `Profile with ${Object.keys(report.profiles ?? {}).length} sample set${
                  Object.keys(report.profiles ?? {}).length === 1 ? '' : 's'
                }.`}
          </p>
        </div>
        <button
          type="button"
          className="inline-flex min-h-10 items-center rounded-lg border border-neutral-200 bg-white px-3 text-[14px] dark:border-neutral-700 dark:bg-neutral-900"
          onClick={onReset}
        >
          Open another file
        </button>
      </div>
      {waits.length > 0 && (
        <p className="mt-3 mb-0 text-[14px] text-neutral-600 dark:text-neutral-400">
          Largest cumulative wait reasons, summed across goroutines:{' '}
          {waits.map(([reason, time]) => `${reason} ${ns(time)}`).join(', ')}. These sums can
          overlap and exceed elapsed time.
        </p>
      )}
      {report.trace?.incomplete && (
        <p className="mt-2 mb-0 text-[14px] text-amber-800 dark:text-amber-300">
          This capture is incomplete. Some events may be missing.
        </p>
      )}
      {report.trace && (
        <p className="mt-3 mb-0 text-[14px]">
          <Link to="/lab/scheduler">Processors</Link>
          {' · '}
          <Link to="/lab/memory">Memory and GC</Link>
          {' · '}
          <Link to="/lab/timeline">Full timeline</Link>
        </p>
      )}
    </section>
  );
}
