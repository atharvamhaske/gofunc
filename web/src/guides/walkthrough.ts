import type { Event, Frame, Goroutine, Segment, Trace } from '../model';

export type CaptureId = 'workers3' | 'workers1' | 'cpu1';

export type CaptureFile = {
  schema: number;
  goVersion: string;
  gomaxprocs: number;
  durationMs: number;
  gcCycles: number;
  trace: Trace;
};

export type IntervalHit = {
  goroutine: Goroutine;
  segment: Segment;
  event: Event;
};

export const captureFiles: Record<
  CaptureId,
  { json: string; trace: string; label: string; workers?: number }
> = {
  workers3: {
    json: '/guides/worker-pool-3-workers.json',
    trace: '/guides/worker-pool-3-workers.trace',
    label: '3 workers',
    workers: 3,
  },
  workers1: {
    json: '/guides/worker-pool-1-worker.json',
    trace: '/guides/worker-pool-1-worker.trace',
    label: '1 worker',
    workers: 1,
  },
  cpu1: {
    json: '/guides/work-stealing-gomaxprocs-1.json',
    trace: '/guides/work-stealing-gomaxprocs-1.trace',
    label: 'CPU-bound, GOMAXPROCS 1',
  },
};

export const isRuntimeGoroutine = (name: string) =>
  name.startsWith('runtime.') ||
  name.startsWith('internal/runtime/') ||
  name.startsWith('runtime/');

export function appGoroutines(trace: Trace) {
  return trace.goroutines.filter((g) => !isRuntimeGoroutine(g.name));
}

export function eventsById(trace: Trace) {
  return new Map(trace.events.map((event) => [event.id, event]));
}

export function visibleSegments(goroutine: Goroutine, events: Map<number, Event>) {
  return goroutine.segments.filter(
    (segment) =>
      segment.end > segment.start && segment.state !== 'NotExist' && events.has(segment.event),
  );
}

function stackHasLine(stack: Frame[] | undefined, line: number) {
  return Boolean(
    stack?.some((frame) => frame.line === line && frame.function.includes('main.run')),
  );
}

function hits(
  trace: Trace,
  match: (goroutine: Goroutine, segment: Segment, event: Event) => boolean,
): IntervalHit[] {
  const events = eventsById(trace);
  const found: IntervalHit[] = [];
  for (const goroutine of appGoroutines(trace)) {
    for (const segment of goroutine.segments) {
      const event = events.get(segment.event);
      if (!event || segment.end <= segment.start) continue;
      if (match(goroutine, segment, event)) found.push({ goroutine, segment, event });
    }
  }
  return found;
}

export function findSleepingWorker(trace: Trace): IntervalHit | undefined {
  return hits(
    trace,
    (goroutine, segment, event) =>
      goroutine.name === 'main.run.func1' &&
      segment.state === 'Waiting' &&
      event.reason === 'sleep' &&
      segment.end - segment.start >= 7_000_000,
  ).sort((a, b) => a.segment.start - b.segment.start)[0];
}

export function findWorkerBlockedSending(trace: Trace): IntervalHit | undefined {
  return hits(
    trace,
    (goroutine, segment, event) =>
      goroutine.name === 'main.run.func1' &&
      segment.state === 'Waiting' &&
      event.reason === 'select' &&
      stackHasLine(event.stack, 38),
  ).sort((a, b) => a.segment.start - b.segment.start)[0];
}

export function findRunnableWorker(trace: Trace): IntervalHit | undefined {
  return hits(
    trace,
    (goroutine, segment) =>
      goroutine.name === 'main.run.func1' &&
      segment.state === 'Runnable' &&
      segment.end - segment.start >= 500_000,
  ).sort((a, b) => b.segment.end - b.segment.start - (a.segment.end - a.segment.start))[0];
}

export function processorRows(trace: Trace) {
  const rows = new Map<number, { g: number; name: string; segment: Segment }[]>();
  for (const goroutine of trace.goroutines)
    for (const segment of goroutine.segments)
      if (segment.state === 'Running' && segment.p >= 0 && segment.end > segment.start)
        rows.set(segment.p, [
          ...(rows.get(segment.p) ?? []),
          { g: goroutine.id, name: goroutine.name, segment },
        ]);
  return [...rows].sort(([a], [b]) => a - b).map(([p, runs]) => ({ p, runs }));
}

export function waitReasonTotals(trace: Trace) {
  const events = eventsById(trace);
  const totals = new Map<string, number>();
  for (const goroutine of appGoroutines(trace))
    for (const segment of goroutine.segments) {
      if (segment.state !== 'Waiting') continue;
      const reason = events.get(segment.event)?.reason || 'waiting';
      totals.set(reason, (totals.get(reason) ?? 0) + (segment.end - segment.start));
    }
  return [...totals].sort((a, b) => b[1] - a[1]);
}

export function shortName(name: string) {
  const base = name.split('/').at(-1) ?? name;
  return base.startsWith('main.') ? base.slice(5) : base;
}

export function formatNs(n: number) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)} s`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)} ms`;
  return `${(n / 1e3).toFixed(1)} µs`;
}

export function parseCapture(value: unknown): CaptureFile {
  if (!value || typeof value !== 'object') throw new Error('Expected a recorded capture');
  const obj = value as Record<string, unknown>;
  const trace = obj.trace as Trace | undefined;
  if (
    !trace ||
    !Array.isArray(trace.events) ||
    !Array.isArray(trace.goroutines) ||
    !Number.isFinite(trace.duration) ||
    trace.duration < 0
  )
    throw new Error('Recorded capture is missing a trace');
  return obj as CaptureFile;
}
