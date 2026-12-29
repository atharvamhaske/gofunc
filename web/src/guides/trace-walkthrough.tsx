import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import type { Event, Trace } from '../model';
import {
  appGoroutines,
  type CaptureFile,
  type CaptureId,
  captureFiles,
  eventsById,
  findRunnableWorker,
  findSleepingWorker,
  findWorkerBlockedSending,
  formatNs,
  type IntervalHit,
  parseCapture,
  processorRows,
  shortName,
  visibleSegments,
  waitReasonTotals,
} from './walkthrough';

const stateColor = (state: string, reason?: string) => {
  if (state === 'Running') return '#2563eb';
  if (state === 'Runnable') return '#b45309';
  if (state === 'Syscall') return '#7c3aed';
  if (reason === 'sleep') return '#64748b';
  if (reason === 'chan receive') return '#0f766e';
  if (reason === 'chan send') return '#059669';
  if (reason === 'select') return '#4f46e5';
  if (reason === 'sync') return '#db2777';
  return '#0f766e';
};

const button =
  'inline-flex min-h-9 items-center justify-center rounded-lg border border-neutral-200 bg-white px-3 text-[13px] font-medium text-neutral-800 outline-none hover:bg-neutral-50 focus-visible:ring-2 focus-visible:ring-blue-500/50 disabled:opacity-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800';
const primary =
  'inline-flex min-h-9 items-center justify-center rounded-lg border border-blue-700 bg-blue-600 px-3 text-[13px] font-medium text-white outline-none hover:bg-blue-700 focus-visible:ring-2 focus-visible:ring-blue-500/50';

type ViewMode = 'goroutine' | 'processor';
type StepId = 1 | 2 | 3 | 4;

async function loadCapture(id: CaptureId) {
  const response = await fetch(captureFiles[id].json);
  if (!response.ok) throw new Error('Could not load the recorded capture');
  return parseCapture(await response.json());
}

function intervalLabel(hit: IntervalHit) {
  const reason = hit.event.reason ? ` · ${hit.event.reason}` : '';
  return `G${hit.goroutine.id} · ${hit.segment.state}${reason} · ${formatNs(hit.segment.end - hit.segment.start)}`;
}

export function TraceWalkthrough() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [captures, setCaptures] = useState<Partial<Record<CaptureId, CaptureFile>>>({});
  const [captureId, setCaptureId] = useState<CaptureId>('workers3');
  const [view, setView] = useState<ViewMode>('goroutine');
  const [selected, setSelected] = useState<IntervalHit | null>(null);
  const [focus, setFocus] = useState<{ start: number; end: number } | null>(null);
  const [step, setStep] = useState<StepId | 0>(0);
  const [prediction, setPrediction] = useState<'workers' | 'procs' | ''>('');
  const [showCpu, setShowCpu] = useState(false);

  useEffect(() => {
    if (!ready) return;
    const abort = new AbortController();
    void Promise.all([loadCapture('workers3'), loadCapture('workers1'), loadCapture('cpu1')])
      .then(([workers3, workers1, cpu1]) => {
        if (abort.signal.aborted) return;
        setCaptures({ workers3, workers1, cpu1 });
      })
      .catch((cause: unknown) => {
        if (!abort.signal.aborted) setError(cause instanceof Error ? cause.message : String(cause));
      });
    return () => abort.abort();
  }, [ready]);

  const capture = captures[captureId];
  const trace = capture?.trace;
  const events = useMemo(() => (trace ? eventsById(trace) : new Map<number, Event>()), [trace]);
  const rows = useMemo(() => (trace ? appGoroutines(trace) : []), [trace]);
  const procs = useMemo(() => (trace ? processorRows(trace) : []), [trace]);
  const waits = useMemo(() => (trace ? waitReasonTotals(trace) : []), [trace]);
  const windowStart = focus?.start ?? 0;
  const windowEnd = focus?.end ?? trace?.duration ?? 1;
  const span = Math.max(1, windowEnd - windowStart);

  const selectedSegments = selected ? visibleSegments(selected.goroutine, events) : [];
  const selectedIndex = selected
    ? selectedSegments.findIndex((segment) => segment.event === selected.segment.event)
    : -1;

  const selectHit = (hit: IntervalHit, zoom = false) => {
    setSelected(hit);
    if (zoom) {
      const pad = Math.max(40_000, (hit.segment.end - hit.segment.start) * 4);
      setFocus({
        start: Math.max(0, hit.segment.start - pad),
        end: hit.segment.end + pad,
      });
    } else setFocus(null);
  };

  const runStep = (next: StepId) => {
    setStep(next);
    setShowCpu(false);
    if (next === 1) {
      const file = captures.workers3;
      if (!file) return;
      setCaptureId('workers3');
      setView('goroutine');
      const hit = findSleepingWorker(file.trace);
      if (hit) selectHit(hit);
    }
    if (next === 2) {
      const file = captures.workers3;
      if (!file) return;
      setCaptureId('workers3');
      setView('goroutine');
      const hit = findWorkerBlockedSending(file.trace);
      if (hit) selectHit(hit, true);
    }
    if (next === 3) {
      setCaptureId('workers3');
      setView('processor');
      setFocus(null);
      setSelected(null);
    }
    if (next === 4) {
      if (!prediction) return;
      const file = captures.workers1;
      if (!file) return;
      setCaptureId('workers1');
      setView('goroutine');
      const hit = findSleepingWorker(file.trace);
      if (hit) selectHit(hit);
    }
  };

  const stepInterval = (delta: number) => {
    if (!selected || selectedIndex < 0) return;
    const segment = selectedSegments[selectedIndex + delta];
    if (!segment) return;
    const event = events.get(segment.event);
    if (!event) return;
    selectHit({ goroutine: selected.goroutine, segment, event });
  };

  if (!ready) {
    return (
      <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
        <p className="m-0 text-[13px] font-medium tracking-wide text-blue-700 uppercase dark:text-blue-400">
          Recorded capture
        </p>
        <p className="mt-2 mb-4 text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-400">
          Worker pool, 8 jobs, 3 workers, buffer 2, 8 ms sleep. Trace duration 24.64 ms on
          GOMAXPROCS 4, recorded with go1.27.5. The long bars are sleep and channel receive. This
          capture has no GC cycle.
        </p>
        <p className="mt-3 mb-2 text-[13px] text-neutral-500">
          On a small screen, scroll the image sideways to read the labels.
        </p>
        <div className="overflow-x-auto rounded-xl border border-neutral-200 dark:border-neutral-800">
          <img
            src="/guides/annotated-worker-pool.png"
            alt="Annotated goroutine timeline of the three-worker sample, with sleep, channel receive, and a short select wait labeled"
            width={1200}
            height={430}
            className="h-auto w-full min-w-[720px]"
          />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className={primary} onClick={() => setReady(true)}>
            Explore this trace
          </button>
          <Link className={`${button} no-underline`} to="/lab">
            Open your own trace
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 text-[13px] font-medium tracking-wide text-blue-700 uppercase dark:text-blue-400">
          Recorded capture · {captureFiles[captureId].label}
        </p>
        <p className="m-0 text-[13px] text-neutral-500">
          {capture
            ? `${formatNs(capture.trace.duration)} · GOMAXPROCS ${capture.gomaxprocs} · ${capture.goVersion}`
            : 'Loading'}
        </p>
      </div>

      <fieldset className="mt-3 flex flex-wrap gap-2 border-0 p-0">
        <legend className="sr-only">Guided steps</legend>
        {(
          [
            [1, '1. Find a sleeping worker'],
            [2, '2. Find a worker blocked sending'],
            [3, '3. Switch to processor rows'],
            [4, '4. Compare with one worker'],
          ] as [StepId, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={step === id ? primary : button}
            aria-pressed={step === id}
            disabled={id === 4 && !prediction}
            onClick={() => runStep(id)}
          >
            {label}
          </button>
        ))}
      </fieldset>

      <fieldset className="mt-4 rounded-xl border border-neutral-200 p-3 dark:border-neutral-800">
        <legend className="px-1 text-[14px] font-medium">
          Each job mostly sleeps. Will raising GOMAXPROCS from 1 to 4 help as much as raising the
          worker count?
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            className={prediction === 'workers' ? primary : button}
            aria-pressed={prediction === 'workers'}
            onClick={() => setPrediction('workers')}
          >
            Raising the worker count will help more
          </button>
          <button
            type="button"
            className={prediction === 'procs' ? primary : button}
            aria-pressed={prediction === 'procs'}
            onClick={() => setPrediction('procs')}
          >
            Raising GOMAXPROCS will help as much
          </button>
        </div>
        {prediction && (
          <p className="mt-3 mb-0 text-[14px] leading-relaxed text-neutral-700 dark:text-neutral-300">
            {prediction === 'workers'
              ? 'That matches these captures. Three workers finished in 24.64 ms. One worker took 65.28 ms. A separate 3-worker run at GOMAXPROCS 1 took 24.49 ms, so extra processors did not shorten this sleeping workload.'
              : 'These captures do not support that. Three workers at GOMAXPROCS 4 took 24.64 ms, and the same program at GOMAXPROCS 1 took 24.49 ms. One worker took 65.28 ms. Sleep does not need a processor for the whole wait.'}{' '}
            Step 4 then loads the one-worker capture.
          </p>
        )}
      </fieldset>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          className={view === 'goroutine' ? primary : button}
          aria-pressed={view === 'goroutine'}
          onClick={() => setView('goroutine')}
        >
          Goroutine rows
        </button>
        <button
          type="button"
          className={view === 'processor' ? primary : button}
          aria-pressed={view === 'processor'}
          onClick={() => setView('processor')}
        >
          Processor rows
        </button>
        <button
          type="button"
          className={captureId === 'workers3' ? primary : button}
          aria-pressed={captureId === 'workers3'}
          onClick={() => {
            setCaptureId('workers3');
            setFocus(null);
          }}
        >
          3 workers
        </button>
        <button
          type="button"
          className={captureId === 'workers1' ? primary : button}
          aria-pressed={captureId === 'workers1'}
          onClick={() => {
            setCaptureId('workers1');
            setFocus(null);
          }}
        >
          1 worker
        </button>
        <button type="button" className={button} onClick={() => setFocus(null)}>
          Show full trace
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-[14px] text-red-700">
          {error}
        </p>
      )}

      {trace && view === 'goroutine' && (
        <Timeline
          duration={trace.duration}
          windowStart={windowStart}
          span={span}
          rows={rows.map((goroutine) => ({
            key: String(goroutine.id),
            label: `G${goroutine.id} ${shortName(goroutine.name)}`,
            bars: visibleSegments(goroutine, events).map((segment) => {
              const event = events.get(segment.event)!;
              return {
                key: `${goroutine.id}-${segment.event}`,
                start: segment.start,
                end: segment.end,
                color: stateColor(segment.state, event.reason),
                label:
                  segment.state === 'Waiting'
                    ? event.reason || 'waiting'
                    : segment.state === 'Runnable'
                      ? 'runnable'
                      : '',
                selected: selected?.segment.event === segment.event,
                onSelect: () => selectHit({ goroutine, segment, event }),
                title: `G${goroutine.id} ${segment.state}${event.reason ? ` ${event.reason}` : ''} ${formatNs(segment.end - segment.start)}`,
              };
            }),
          }))}
        />
      )}

      {trace && view === 'processor' && (
        <p className="mt-3 mb-0 text-[13px] text-neutral-600 dark:text-neutral-400">
          Each row is a processor. The blue marks are short running slices. Most of this capture is
          sleep, so the processors sit idle between those slices.
        </p>
      )}
      {trace && view === 'processor' && (
        <Timeline
          duration={trace.duration}
          windowStart={windowStart}
          span={span}
          rows={procs.map((row) => ({
            key: `p${row.p}`,
            label: `P${row.p}`,
            bars: row.runs.map(({ g, name, segment }) => ({
              key: `${row.p}-${g}-${segment.event}`,
              start: segment.start,
              end: segment.end,
              color: '#2563eb',
              label: '',
              selected: selected?.segment.event === segment.event,
              onSelect: () => {
                const goroutine = trace.goroutines.find((item) => item.id === g);
                const event = events.get(segment.event);
                if (goroutine && event) selectHit({ goroutine, segment, event });
              },
              title: `P${row.p} ran G${g} ${shortName(name)} for ${formatNs(segment.end - segment.start)}`,
            })),
          }))}
        />
      )}

      {trace && view === 'processor' && (
        <div className="mt-3 max-h-48 overflow-auto rounded-xl border border-neutral-200 p-2 dark:border-neutral-800">
          <p className="mt-0 mb-2 text-[13px] font-medium">Running slices</p>
          <ul className="m-0 grid list-none gap-1 p-0">
            {procs.flatMap((row) =>
              row.runs
                .filter(({ segment }) => segment.end - segment.start >= 5_000)
                .map(({ g, name, segment }) => (
                  <li key={`${row.p}-${g}-${segment.event}`}>
                    <button
                      type="button"
                      className="w-full rounded px-2 py-1 text-left text-[12px] hover:bg-neutral-100 dark:hover:bg-neutral-800"
                      onClick={() => {
                        const goroutine = trace.goroutines.find((item) => item.id === g);
                        const event = events.get(segment.event);
                        if (goroutine && event) selectHit({ goroutine, segment, event });
                      }}
                    >
                      P{row.p} ran G{g} {shortName(name)} for{' '}
                      {formatNs(segment.end - segment.start)} at {formatNs(segment.start)}
                    </button>
                  </li>
                )),
            )}
          </ul>
        </div>
      )}

      <p className="mt-2 mb-0 text-[12px] text-neutral-500">
        Color is a second cue. Waiting and runnable bars also show the state or wait reason as text.
        Processor bars are short, so use the running-slice list to open one.
      </p>

      {selected && (
        <div className="mt-4 rounded-xl bg-neutral-50 p-3 dark:bg-neutral-900">
          <p className="m-0 text-[15px] font-medium">{intervalLabel(selected)}</p>
          <p className="mt-1 mb-2 text-[13px] text-neutral-600 dark:text-neutral-400">
            {formatNs(selected.segment.start)} to {formatNs(selected.segment.end)}
            {selected.event.reason ? ` · wait reason ${selected.event.reason}` : ''}
          </p>
          {selected.event.stack.length > 0 ? (
            <ol className="m-0 list-decimal pl-5 font-mono text-[12px] leading-relaxed">
              {selected.event.stack.slice(0, 6).map((frame) => (
                <li key={`${frame.function}-${frame.line}`}>
                  {frame.function} · {frame.file.split('/').at(-1)}:{frame.line}
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-0 mb-0 text-[13px] text-neutral-600 dark:text-neutral-400">
              This interval has no recorded stack. In this capture, stacks are attached to the wait
              or runnable interval, not to the running slice.
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className={button}
              disabled={selectedIndex <= 0}
              onClick={() => stepInterval(-1)}
            >
              Previous interval
            </button>
            <button
              type="button"
              className={button}
              disabled={selectedIndex < 0 || selectedIndex >= selectedSegments.length - 1}
              onClick={() => stepInterval(1)}
            >
              Next interval
            </button>
          </div>
        </div>
      )}

      {waits.length > 0 && (
        <p className="mt-3 mb-0 text-[13px] text-neutral-600 dark:text-neutral-400">
          Wait-reason totals for application goroutines:{' '}
          {waits.map(([reason, total]) => `${reason} ${formatNs(total)}`).join(', ')}. These sums
          can exceed the trace duration because waits overlap.
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <a className={`${button} no-underline`} href={captureFiles.workers3.trace} download>
          Download 3-worker trace
        </a>
        <a className={`${button} no-underline`} href={captureFiles.workers1.trace} download>
          Download 1-worker trace
        </a>
        <Link className={`${button} no-underline`} to="/lab">
          Open your own trace
        </Link>
        <Link className={`${button} no-underline`} to="/labs/worker-pool">
          Run the worker pool lab
        </Link>
      </div>
      <p className="mt-2 mb-0 text-[13px] text-neutral-500">
        Running the lab needs a runner. This walkthrough uses the recorded captures and does not
        need one. gofunc does not show user-defined tasks and regions; use go tool trace for those.
      </p>

      <div className="mt-5 border-t border-neutral-200 pt-4 dark:border-neutral-800">
        <button
          type="button"
          className={button}
          aria-expanded={showCpu}
          onClick={() => {
            setShowCpu((value) => !value);
            const file = captures.cpu1;
            if (!file) return;
            setCaptureId('cpu1');
            setView('goroutine');
            const hit = findRunnableWorker(file.trace);
            if (hit) selectHit(hit);
          }}
        >
          {showCpu ? 'Hide CPU-bound sample' : 'Show runnable goroutines at GOMAXPROCS 1'}
        </button>
        {showCpu && captures.cpu1 && (
          <p className="mt-2 mb-0 text-[14px] leading-relaxed text-neutral-700 dark:text-neutral-300">
            The Scheduler Distribution lab at GOMAXPROCS 1 lasts{' '}
            {formatNs(captures.cpu1.trace.duration)}. Worker G16 stays runnable for 1.91 ms while
            another goroutine holds the only processor. Runnable means ready to run, not blocked.
          </p>
        )}
      </div>
    </div>
  );
}

function Timeline({
  duration,
  windowStart,
  span,
  rows,
}: {
  duration: number;
  windowStart: number;
  span: number;
  rows: {
    key: string;
    label: string;
    bars: {
      key: string;
      start: number;
      end: number;
      color: string;
      label: string;
      selected: boolean;
      onSelect: () => void;
      title: string;
    }[];
  }[];
}) {
  return (
    <div className="mt-4 overflow-x-auto">
      <div className="min-w-[640px]">
        <div className="mb-1 flex justify-between pl-[148px] text-[11px] text-neutral-500">
          <span>{formatNs(windowStart)}</span>
          <span>{formatNs(Math.min(duration, windowStart + span))}</span>
        </div>
        {rows.map((row) => (
          <div key={row.key} className="mb-1 grid grid-cols-[148px_1fr] items-center gap-2">
            <div className="truncate font-mono text-[11px] text-neutral-600 dark:text-neutral-400">
              {row.label}
            </div>
            <div className="relative h-7 rounded bg-neutral-100 dark:bg-neutral-900">
              {row.bars.map((bar) => {
                const left = ((bar.start - windowStart) / span) * 100;
                const width = Math.max(0.25, ((bar.end - bar.start) / span) * 100);
                if (bar.end < windowStart || bar.start > windowStart + span) return null;
                return (
                  <button
                    key={bar.key}
                    type="button"
                    title={bar.title}
                    aria-label={bar.title}
                    aria-pressed={bar.selected}
                    onClick={bar.onSelect}
                    className="absolute top-1 h-5 overflow-hidden rounded-sm px-1 text-left text-[10px] leading-5 text-white outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    style={{
                      left: `${Math.max(0, left)}%`,
                      width: `${Math.min(100 - Math.max(0, left), width)}%`,
                      background: bar.color,
                      boxShadow: bar.selected ? '0 0 0 2px #111' : undefined,
                    }}
                  >
                    {bar.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TraceSummary({ trace }: { trace: Trace }) {
  return <p>{formatNs(trace.duration)}</p>;
}
