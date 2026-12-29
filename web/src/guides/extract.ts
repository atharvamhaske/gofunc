import type { Report, Trace } from '../model';
import type { Capture, CaptureRun, RunnableInterval } from './types';

const runtimeName = /^(runtime\.|runtime\/trace\.)/;

export function captureFromTrace(
  trace: Trace,
  lab: string,
  gomaxprocs: number,
  goVersion: string,
  elapsedNs: number,
): Capture {
  const user = trace.goroutines.filter((g) => !runtimeName.test(g.name));
  const rows = new Map<number, CaptureRun[]>();
  const runnable: RunnableInterval[] = [];
  for (const g of user) {
    for (const segment of g.segments) {
      if (segment.end <= segment.start) continue;
      if (segment.state === 'Running' && segment.p >= 0) {
        const runs = rows.get(segment.p) ?? [];
        runs.push({ g: g.id, start: segment.start, end: segment.end, m: segment.m });
        rows.set(segment.p, runs);
      } else if (segment.state === 'Runnable') {
        runnable.push({ g: g.id, start: segment.start, end: segment.end });
      }
    }
  }
  const processorsObserved = [...rows.keys()].sort((a, b) => a - b);
  return {
    lab,
    gomaxprocs,
    goVersion,
    durationNs: trace.duration,
    elapsedNs,
    processorsObserved,
    processorCount: processorsObserved.length,
    rows: processorsObserved.map((p) => ({
      p,
      runs: (rows.get(p) ?? []).sort((a, b) => a.start - b.start),
    })),
    runnable: runnable.sort((a, b) => a.start - b.start),
    goroutines: user.map((g) => ({ id: g.id, name: g.name })),
  };
}

export function captureFromReport(report: Report, lab: string, gomaxprocs: number): Capture {
  if (!report.trace) throw new Error('The runner did not return a trace.');
  const stats = report.stats ?? {};
  const observed =
    typeof stats.gomaxprocs === 'number' && stats.gomaxprocs > 0 ? stats.gomaxprocs : gomaxprocs;
  const goVersion = typeof stats.goVersion === 'string' ? stats.goVersion : 'unknown';
  const elapsedNs =
    typeof stats.elapsedNs === 'number' ? stats.elapsedNs : Math.round(report.durationMs * 1e6);
  return captureFromTrace(report.trace, lab, observed, goVersion, elapsedNs);
}

export function formatMs(ns: number) {
  const ms = ns / 1e6;
  return ms >= 10 ? `${ms.toFixed(1)} ms` : `${ms.toFixed(2)} ms`;
}
