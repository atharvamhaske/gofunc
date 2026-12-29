import { importJSON, type Profile, type Report } from './model';

export const MAX_ARTIFACT_BYTES = 64 * 1024 * 1024;
export const PARSE_TIMEOUT_MS = 30000;

export type ArtifactKind = 'json' | 'trace' | 'profile' | 'unknown';

export class ImportError extends Error {
  kind: 'unsupported' | 'empty' | 'truncated' | 'oversize' | 'timeout' | 'parse' | 'profile';
  constructor(kind: ImportError['kind'], message: string) {
    super(message);
    this.kind = kind;
  }
}

export function displayFileName(name: string) {
  const cleaned = [...name]
    .filter((char) => {
      const code = char.charCodeAt(0);
      return code >= 32 && code !== 127;
    })
    .join('')
    .replace(/[\\/]/g, '_')
    .trim();
  return cleaned.slice(0, 180) || 'capture';
}

export function sniffArtifact(bytes: Uint8Array): ArtifactKind {
  if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) return 'profile';
  const head = new TextDecoder('latin1').decode(bytes.subarray(0, 32));
  if (/^go 1\.\d+ trace\0\0\0/.test(head)) return 'trace';
  let i = 0;
  while (
    i < bytes.length &&
    (bytes[i] === 0x20 || bytes[i] === 0x09 || bytes[i] === 0x0a || bytes[i] === 0x0d)
  )
    i += 1;
  if (bytes[i] === 0x7b) return 'json';
  return 'unknown';
}

export function oversizeMessage() {
  return 'Artifact exceeds 64 MiB. Capture a shorter interval.';
}

export function emptyMessage() {
  return 'This file is empty. Stop tracing or let the program exit so the runtime can write the trace.';
}

export function unsupportedMessage() {
  return 'This file is not a Go execution trace, pprof profile, or gofunc JSON report.';
}

export function truncatedMessage() {
  return 'This trace looks truncated. Stop tracing or let the program exit normally so the runtime can flush the file.';
}

export function parseFailedMessage() {
  return 'This file could not be parsed. Check that tracing stopped cleanly, then try again.';
}

export function timeoutMessage() {
  return 'Parser exceeded 30 seconds; use a smaller artifact';
}

function requireUsableTrace(report: Report): Report {
  const trace = report.trace;
  if (!trace) throw new ImportError('unsupported', unsupportedMessage());
  if (trace.incomplete && trace.goroutines.length === 0)
    throw new ImportError('truncated', truncatedMessage());
  if (trace.events.length === 0 || trace.goroutines.length === 0)
    throw new ImportError('empty', emptyMessage());
  return report;
}

function asTraceReport(parsed: unknown): Report {
  return requireUsableTrace(importJSON(parsed));
}

async function parseBinary(kind: 'trace' | 'profile', data: ArrayBuffer) {
  const worker = new Worker(new URL('./parser.worker.ts', import.meta.url), { type: 'module' });
  try {
    return await new Promise<unknown>((resolve, reject) => {
      const timer = setTimeout(() => {
        worker.terminate();
        reject(new ImportError('timeout', timeoutMessage()));
      }, PARSE_TIMEOUT_MS);
      worker.onmessage = (event) => {
        clearTimeout(timer);
        worker.terminate();
        event.data.error
          ? reject(new ImportError('parse', String(event.data.error)))
          : resolve(event.data.result);
      };
      worker.onerror = (event) => {
        clearTimeout(timer);
        worker.terminate();
        reject(new ImportError('parse', event.message || unsupportedMessage()));
      };
      worker.postMessage({ kind, data }, [data]);
    });
  } catch (error) {
    worker.terminate();
    throw error;
  }
}

export async function importArtifact(file: File): Promise<Report> {
  if (file.size > MAX_ARTIFACT_BYTES) throw new ImportError('oversize', oversizeMessage());
  if (file.size === 0) throw new ImportError('empty', emptyMessage());
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const kind = sniffArtifact(bytes);
  if (kind === 'unknown') throw new ImportError('unsupported', unsupportedMessage());
  if (kind === 'json') {
    let parsed: unknown;
    try {
      parsed = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    } catch {
      throw new ImportError('parse', 'This JSON file could not be read as a gofunc report.');
    }
    try {
      const report = importJSON(parsed);
      if (report.trace) return requireUsableTrace(report);
      if (!report.profiles || Object.keys(report.profiles).length === 0)
        throw new ImportError('unsupported', unsupportedMessage());
      return report;
    } catch (error) {
      if (error instanceof ImportError) throw error;
      throw new ImportError('unsupported', unsupportedMessage());
    }
  }
  if (kind === 'profile') {
    try {
      const parsed = (await parseBinary('profile', buffer)) as Profile;
      return {
        schema: 1,
        mode: 'profile',
        command: [],
        output: 'Profile parsed in this browser.',
        exitCode: 0,
        durationMs: 0,
        warnings: [],
        profiles: { [displayFileName(file.name)]: parsed },
      };
    } catch (error) {
      if (error instanceof ImportError && error.kind === 'timeout') throw error;
      throw new ImportError('parse', 'This pprof profile could not be parsed.');
    }
  }
  try {
    return asTraceReport(await parseBinary('trace', buffer));
  } catch (error) {
    if (
      error instanceof ImportError &&
      (error.kind === 'timeout' ||
        error.kind === 'truncated' ||
        error.kind === 'empty' ||
        error.kind === 'unsupported')
    )
      throw error;
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('bad file format') || message.includes('not a Go execution trace'))
      throw new ImportError('unsupported', unsupportedMessage());
    if (
      message.includes('Incomplete') ||
      message.includes('broken trace') ||
      message.includes('failed to advance')
    )
      throw new ImportError('truncated', truncatedMessage());
    throw new ImportError('parse', parseFailedMessage());
  }
}

export function waitReasonTotals(report: Report) {
  const totals = new Map<string, number>();
  for (const goroutine of report.trace?.goroutines ?? []) {
    for (const segment of goroutine.segments) {
      if (segment.state !== 'Waiting') continue;
      const event = report.trace?.events[segment.event];
      const reason = event?.reason?.trim() || 'waiting';
      totals.set(reason, (totals.get(reason) ?? 0) + (segment.end - segment.start));
    }
  }
  return [...totals.entries()].sort((a, b) => b[1] - a[1]);
}
