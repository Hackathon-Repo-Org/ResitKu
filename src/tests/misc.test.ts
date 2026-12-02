// TASK-010 acceptance: normalisation of "  Kedai   ALI  "; saveGuard timeout → TIMEOUT.

import { describe, expect, it, vi } from 'vitest';
import { normalizeSupplier } from '../lib/supplier';
import { withSaveGuard } from '../lib/saveGuard';
import { newId } from '../lib/ids';

describe('normalizeSupplier (FUNC-028, TEST-050)', () => {
  it('trims, lowercases and collapses internal whitespace', () => {
    expect(normalizeSupplier('  Kedai   ALI  ')).toBe('kedai ali');
  });
  it('matches the Postgres supplier_norm rule on case-only differences', () => {
    expect(normalizeSupplier('KEDAI ALI')).toBe(normalizeSupplier('kedai ali'));
  });
  it('keeps a single space between words', () => {
    expect(normalizeSupplier('Pembekal   Demo Sdn Bhd')).toBe('pembekal demo sdn bhd');
  });
});

describe('newId', () => {
  it('returns distinct valid UUIDs', () => {
    const a = newId();
    const b = newId();
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[0-9a-f-]{36}$/);
  });
});

describe('withSaveGuard (FUNC-030, REQ-051)', () => {
  it('rejects with TimeoutError (TIMEOUT) when the action exceeds the limit', async () => {
    const hanging = () => new Promise<never>(() => {}); // ignores the signal entirely
    await expect(withSaveGuard(hanging, 30)).rejects.toThrow('Save timed out');
  });

  it('passes the value through when the action succeeds fast', async () => {
    const fast = async () => 'saved';
    await expect(withSaveGuard(fast, 1000)).resolves.toBe('saved');
  });

  it('aborts the signal at the timeout', async () => {
    let aborted = false;
    const hanging = (signal: AbortSignal) =>
      new Promise<never>((_, reject) => {
        signal.addEventListener('abort', () => {
          aborted = true;
          reject(new Error('TIMEOUT'));
        });
      });
    await expect(withSaveGuard(hanging, 30)).rejects.toThrow('TIMEOUT');
    expect(aborted).toBe(true);
  });
});
