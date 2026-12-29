import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  displayFileName,
  emptyMessage,
  oversizeMessage,
  sniffArtifact,
  truncatedMessage,
  unsupportedMessage,
} from './trace-import';

test('sniffs Go traces, pprof gzip and JSON without using the file name', () => {
  const trace = new TextEncoder().encode('go 1.26 trace\0\0\0rest');
  const json = new TextEncoder().encode('  {"schema":1}');
  const gzip = new Uint8Array([0x1f, 0x8b, 0x08, 0x00]);
  expect(sniffArtifact(trace)).toBe('trace');
  expect(sniffArtifact(json)).toBe('json');
  expect(sniffArtifact(gzip)).toBe('profile');
  expect(sniffArtifact(new TextEncoder().encode('not a trace'))).toBe('unknown');
});

test('display names drop control characters and path separators', () => {
  expect(displayFileName('ok.trace')).toBe('ok.trace');
  expect(displayFileName('a/b\\c\n.trace')).toBe('a_b_c.trace');
  expect(displayFileName('\u0000')).toBe('capture');
});

test('bundled sample is a Go execution trace', () => {
  const bytes = new Uint8Array(readFileSync('web/public/samples/worker-pool.trace'));
  expect(bytes.byteLength).toBeGreaterThan(100);
  expect(sniffArtifact(bytes)).toBe('trace');
});

test('plain language errors stay specific', () => {
  expect(oversizeMessage()).toContain('64 MiB');
  expect(emptyMessage()).toContain('empty');
  expect(unsupportedMessage()).toContain('not a Go execution trace');
  expect(truncatedMessage()).toContain('truncated');
  expect(truncatedMessage()).not.toContain('frontier');
  expect(unsupportedMessage()).not.toContain('bad file format');
});
