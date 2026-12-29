import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  findRunnableWorker,
  findSleepingWorker,
  findWorkerBlockedSending,
  parseCapture,
} from './walkthrough';

const load = (name: string) =>
  parseCapture(JSON.parse(readFileSync(`web/public/guides/${name}.json`, 'utf8')));

test('guided steps land on recorded wait reasons', () => {
  const workers3 = load('worker-pool-3-workers');
  const sleep = findSleepingWorker(workers3.trace);
  const send = findWorkerBlockedSending(workers3.trace);
  expect(sleep?.event.reason).toBe('sleep');
  expect(sleep?.goroutine.name).toBe('main.run.func1');
  expect(sleep?.goroutine.id).toBe(22);
  expect(sleep?.segment.start).toBe(148_096);
  expect((sleep?.segment.end ?? 0) - (sleep?.segment.start ?? 0)).toBeGreaterThan(7_000_000);
  expect(send?.event.reason).toBe('select');
  expect(send?.event.stack.some((frame) => frame.line === 38)).toBe(true);

  const workers1 = load('worker-pool-1-worker');
  expect(findSleepingWorker(workers1.trace)?.event.reason).toBe('sleep');
  expect(workers1.trace.duration).toBeGreaterThan(workers3.trace.duration);

  const cpu = load('work-stealing-gomaxprocs-1');
  expect(findRunnableWorker(cpu.trace)?.segment.state).toBe('Runnable');
  expect(workers3.gcCycles).toBe(0);
});
