import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { importJSON, runErrorMessage } from '../model';
import { captureBundle } from './content';
import { captureFromReport, formatMs } from './extract';
import type { Capture } from './types';

const pairingKey = 'gofunc:pairing';
const loopbackHosts = ['127.0.0.1', 'localhost', '[::1]'];
const procChoices = [1, 2, 4] as const;
const examples = [
  {
    id: 'work-stealing',
    label: 'CPU work',
    detail: 'Eight goroutines, CPU loops',
  },
  {
    id: 'worker-pool',
    label: 'Mostly waiting',
    detail: 'Eight jobs, three workers, 8 ms sleep',
  },
] as const;

const predictions = [
  {
    id: 'parallel',
    label: 'More goroutines can run at once, so the CPU work usually finishes sooner.',
    correct: true,
  },
  {
    id: 'same',
    label: 'Nothing changes, because GOMAXPROCS only limits memory.',
    correct: false,
  },
  {
    id: 'fewer',
    label: 'The program creates fewer goroutines.',
    correct: false,
  },
];

function readPairing() {
  try {
    const raw = sessionStorage.getItem(pairingKey);
    if (!raw) return undefined;
    const { url, token } = JSON.parse(raw) as Record<string, unknown>;
    if (typeof url !== 'string' || typeof token !== 'string' || token.length < 24) return undefined;
    const parsed = new URL(url);
    if (
      parsed.protocol !== 'http:' ||
      parsed.origin !== url ||
      !loopbackHosts.includes(parsed.hostname)
    )
      return undefined;
    return { url, token };
  } catch {
    return undefined;
  }
}

function goroutineColor(id: number) {
  return `hsl(${(id * 47) % 360} 55% 42%)`;
}

function idleGaps(capture: Capture, p: number) {
  const runs = capture.rows.find((row) => row.p === p)?.runs ?? [];
  const gaps: { start: number; end: number }[] = [];
  let cursor = 0;
  for (const run of runs) {
    if (run.start > cursor) gaps.push({ start: cursor, end: run.start });
    cursor = Math.max(cursor, run.end);
  }
  if (cursor < capture.durationNs) gaps.push({ start: cursor, end: capture.durationNs });
  return gaps.filter((gap) => gap.end - gap.start > capture.durationNs * 0.01);
}

function ProcessorRows({ capture, caption }: { capture: Capture; caption: string }) {
  const duration = Math.max(1, capture.durationNs);
  return (
    <figure className="m-0 min-w-0">
      <figcaption className="mb-2 text-[13px] text-neutral-600 dark:text-neutral-400">
        {caption}
      </figcaption>
      <div
        className="overflow-x-auto rounded-xl border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-950"
        role="img"
        aria-label={caption}
      >
        {capture.rows.map((row) => (
          <div key={row.p} className="mb-2 grid grid-cols-[52px_minmax(0,1fr)] items-center gap-2">
            <span className="font-mono text-[12px] text-neutral-700 dark:text-neutral-300">
              P{row.p}
            </span>
            <div className="relative h-7 rounded bg-neutral-100 dark:bg-neutral-900">
              {idleGaps(capture, row.p).map((gap) => (
                <span
                  key={`${gap.start}-${gap.end}`}
                  className="absolute inset-y-0 bg-[repeating-linear-gradient(135deg,transparent,transparent_3px,#d4d4d4_3px,#d4d4d4_4px)] dark:bg-[repeating-linear-gradient(135deg,transparent,transparent_3px,#404040_3px,#404040_4px)]"
                  style={{
                    left: `${(gap.start / duration) * 100}%`,
                    width: `${((gap.end - gap.start) / duration) * 100}%`,
                  }}
                  title={`P${row.p} idle from ${formatMs(gap.start)} to ${formatMs(gap.end)}`}
                />
              ))}
              {row.runs.map((run) => (
                <span
                  key={`${run.g}-${run.start}`}
                  className="absolute inset-y-1 overflow-hidden rounded-sm px-1 font-mono text-[10px] leading-5 text-white"
                  style={{
                    left: `${(run.start / duration) * 100}%`,
                    width: `${Math.max(0.8, ((run.end - run.start) / duration) * 100)}%`,
                    background: goroutineColor(run.g),
                  }}
                  title={`G${run.g} running on P${row.p}, thread ${run.m}`}
                >
                  G{run.g}
                </span>
              ))}
            </div>
          </div>
        ))}
        <div className="mt-3 grid grid-cols-[52px_minmax(0,1fr)] items-center gap-2">
          <span className="font-mono text-[12px] text-neutral-700 dark:text-neutral-300">
            Ready
          </span>
          <div className="relative h-5 rounded bg-neutral-100 dark:bg-neutral-900">
            {capture.runnable.map((item) => (
              <span
                key={`${item.g}-${item.start}`}
                className="absolute inset-y-1 rounded-sm bg-neutral-400 dark:bg-neutral-500"
                style={{
                  left: `${(item.start / duration) * 100}%`,
                  width: `${Math.max(0.6, ((item.end - item.start) / duration) * 100)}%`,
                }}
                title={`G${item.g} runnable`}
              />
            ))}
          </div>
        </div>
        <p className="mt-2 mb-0 text-[12px] text-neutral-500 dark:text-neutral-400">
          Solid bars are running intervals labeled with goroutine IDs. Hatched gaps are idle
          processor time. The Ready row shows runnable intervals. Seeing a goroutine on another
          processor does not by itself prove work stealing.
        </p>
      </div>
    </figure>
  );
}

export function GomaxprocsLab() {
  const [example, setExample] = useState<(typeof examples)[number]['id']>('work-stealing');
  const [procs, setProcs] = useState<(typeof procChoices)[number]>(1);
  const [compare, setCompare] = useState(true);
  const [prediction, setPrediction] = useState<string>();
  const [live, setLive] = useState<Capture>();
  const [liveNote, setLiveNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [runner, setRunner] = useState<'none' | 'local' | 'paired'>('none');

  const recorded = captureBundle.captures[example][String(procs)];
  const recordedOne = captureBundle.captures[example]['1'];
  const recordedFour = captureBundle.captures[example]['4'];
  const shown = live ?? recorded;

  useEffect(() => {
    const pairing = readPairing();
    if (pairing) {
      setRunner('paired');
      return;
    }
    if (!['127.0.0.1', 'localhost'].includes(window.location.hostname)) return;
    const abort = new AbortController();
    void fetch('/api/health', { signal: abort.signal })
      .then((response) => response.json())
      .then((health: { ok?: boolean; hosted?: boolean }) => {
        if (health.ok && health.hosted === false) setRunner('local');
      })
      .catch(() => undefined);
    return () => abort.abort();
  }, []);

  const summary = useMemo(() => {
    if (compare && !live) {
      return `Recorded captures: GOMAXPROCS 1 took ${formatMs(recordedOne.durationNs)} with ${recordedOne.processorCount} processor observed; GOMAXPROCS 4 took ${formatMs(recordedFour.durationNs)} with ${recordedFour.processorCount} processors observed.`;
    }
    const source = live ? 'Live run' : 'Recorded capture';
    return `${source}: GOMAXPROCS ${shown.gomaxprocs}, ${shown.processorCount} processor${
      shown.processorCount === 1 ? '' : 's'
    } observed, trace elapsed ${formatMs(shown.durationNs)}.`;
  }, [compare, live, recordedFour, recordedOne, shown]);

  async function rerun() {
    if (busy) return;
    setBusy(true);
    setLiveNote('');
    try {
      const pairing = readPairing();
      const local = runner === 'local';
      if (!pairing && !local) {
        setLiveNote('No runner is connected. The page is still showing recorded captures.');
        return;
      }
      const response = await fetch(`${pairing?.url ?? ''}/api/run`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(local || pairing
            ? {
                'X-Gofunc-Local': '1',
                ...(pairing ? { Authorization: `Bearer ${pairing.token}` } : {}),
              }
            : {}),
        },
        body: JSON.stringify({
          lab: example,
          variant: 'minimal',
          mode: 'trace',
          gomaxprocs: procs,
          timeoutMs: 120000,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
      const capture = captureFromReport(importJSON(data), example, procs);
      setLive(capture);
      setCompare(false);
      setLiveNote(
        `Live run with ${capture.goVersion}. GOMAXPROCS ${capture.gomaxprocs}, ${capture.processorCount} processors observed.`,
      );
    } catch (error) {
      setLiveNote(runErrorMessage(error, true));
    } finally {
      setBusy(false);
    }
  }

  const revealed = predictions.find((item) => item.id === prediction);

  return (
    <section
      aria-labelledby="see-gomaxprocs-in-action"
      className="my-8 min-h-[640px] rounded-2xl border border-neutral-200 p-4 sm:p-6 dark:border-neutral-800"
    >
      <h2 id="see-gomaxprocs-in-action" className="mt-0">
        See GOMAXPROCS in action
      </h2>
      <p>Eight goroutines do CPU work. What changes when GOMAXPROCS goes from 1 to 4?</p>
      <fieldset className="mb-4 border-0 p-0">
        <legend className="mb-2 text-[14px] font-medium">Pick an answer</legend>
        <div className="flex flex-col gap-2">
          {predictions.map((item) => (
            <label key={item.id} className="flex items-start gap-2 text-[14px]">
              <input
                type="radio"
                name="gomaxprocs-prediction"
                value={item.id}
                checked={prediction === item.id}
                onChange={() => setPrediction(item.id)}
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {revealed && (
        <p role="status" className="rounded-lg bg-neutral-50 p-3 text-[14px] dark:bg-neutral-900">
          {revealed.correct
            ? example === 'work-stealing'
              ? 'Yes. GOMAXPROCS is the limit on parallel Go execution. The recorded CPU captures below show more processors in use at 4 than at 1.'
              : 'Yes. GOMAXPROCS is the limit on parallel Go execution. This worker pool spends most of its time sleeping, so extra processors help much less than they do for the CPU program.'
            : 'GOMAXPROCS does not limit memory or the number of goroutines. It limits how many goroutines run Go code at the same time. The recorded captures below show the difference.'}
        </p>
      )}

      <fieldset className="mb-4 flex flex-wrap gap-2 border-0 p-0">
        <legend className="sr-only">Example program</legend>
        {examples.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`min-h-10 rounded-full px-3 py-1.5 text-[13px] ring-1 ring-inset ${
              example === item.id
                ? 'bg-neutral-900 text-white ring-neutral-900 dark:bg-neutral-100 dark:text-neutral-900'
                : 'text-neutral-700 ring-neutral-200 dark:text-neutral-300 dark:ring-neutral-700'
            }`}
            aria-pressed={example === item.id}
            onClick={() => {
              setExample(item.id);
              setLive(undefined);
              setLiveNote('');
            }}
          >
            {item.label}
          </button>
        ))}
      </fieldset>
      <p className="text-[13px] text-neutral-500">
        {examples.find((item) => item.id === example)?.detail}. Recorded with{' '}
        {captureBundle.goVersion} on a {captureBundle.machine}. Results vary by machine.
      </p>

      <fieldset className="mb-4 flex flex-wrap items-center gap-2 border-0 p-0">
        <legend className="sr-only">GOMAXPROCS</legend>
        {procChoices.map((value) => (
          <button
            key={value}
            type="button"
            className={`min-h-10 min-w-10 rounded-md px-3 py-1.5 font-mono text-[13px] ring-1 ring-inset ${
              !compare && procs === value
                ? 'bg-blue-600 text-white ring-blue-600'
                : 'ring-neutral-200 dark:ring-neutral-700'
            }`}
            aria-pressed={!compare && procs === value}
            onClick={() => {
              setProcs(value);
              setLive(undefined);
              setCompare(false);
              setLiveNote('');
            }}
          >
            P {value}
          </button>
        ))}
        <button
          type="button"
          className={`min-h-10 rounded-md px-3 py-1.5 text-[13px] ring-1 ring-inset ${
            compare
              ? 'bg-blue-600 text-white ring-blue-600'
              : 'ring-neutral-200 dark:ring-neutral-700'
          }`}
          aria-pressed={compare}
          onClick={() => {
            setCompare(true);
            setLive(undefined);
          }}
        >
          Compare 1 and 4
        </button>
      </fieldset>

      <p className="text-[14px]">{summary}</p>
      {live ? (
        <p className="text-[13px] font-medium text-blue-700 dark:text-blue-400">Live run</p>
      ) : (
        <p className="text-[13px] font-medium text-neutral-600 dark:text-neutral-400">
          Recorded capture, not a live run
        </p>
      )}

      {compare && !live ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <ProcessorRows
            capture={recordedOne}
            caption={`Recorded at GOMAXPROCS 1: ${recordedOne.processorCount} processor observed, ${formatMs(recordedOne.durationNs)}.`}
          />
          <ProcessorRows
            capture={recordedFour}
            caption={`Recorded at GOMAXPROCS 4: ${recordedFour.processorCount} processors observed, ${formatMs(recordedFour.durationNs)}.`}
          />
        </div>
      ) : (
        <ProcessorRows
          capture={shown}
          caption={`${live ? 'Live run' : 'Recorded capture'} at GOMAXPROCS ${shown.gomaxprocs}: ${shown.processorCount} processor${shown.processorCount === 1 ? '' : 's'} observed, ${formatMs(shown.durationNs)}.`}
        />
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="rounded-md bg-blue-600 px-3 py-2 text-[13px] font-medium text-white disabled:opacity-60"
          onClick={() => void rerun()}
          disabled={busy || runner === 'none'}
        >
          {busy ? 'Running…' : 'Rerun with a connected runner'}
        </button>
        <p className="m-0 text-[13px] text-neutral-500">
          {runner === 'none'
            ? 'No runner is connected. Recorded captures stay on screen. Install the CLI and pair it from the lab, or read the local setup guide.'
            : 'A runner is connected. A rerun executes the selected lab with the chosen GOMAXPROCS.'}{' '}
          <Link to="/local">Local setup</Link>
          {' · '}
          <Link to="/labs/work-stealing">Open the full Scheduler Distribution lab</Link>
        </p>
      </div>
      {liveNote && (
        <p role="status" className="text-[13px]">
          {liveNote}
        </p>
      )}
      <p className="text-[13px] text-neutral-500">
        This lab changes GOMAXPROCS directly. It does not simulate cgroup CPU throttling.
      </p>
    </section>
  );
}
