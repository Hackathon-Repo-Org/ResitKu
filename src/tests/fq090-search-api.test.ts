// FQ-090 / FEAT-028 · API tests (mocked query builder) for the searchReceipts
// filters and sort: category eq / is null, gte / lte on total_sen, and the
// sort orders with nulls last.

import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: { getSession: vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } } })) },
    from: vi.fn(),
    storage: {
      from: vi.fn(() => ({ createSignedUrls: vi.fn(async () => ({ data: [], error: null })) })),
    },
  },
  sessionUserId: vi.fn(async () => 'u1'),
}));

import { supabase } from '../lib/supabase';
import { searchReceipts } from '../api/receipts';
import type { ReceiptRow } from '../api/receipts';

// a capture-all query builder: every chained call is recorded
const calls: Array<{ fn: string; args: unknown[] }> = [];
const builder: Record<string, (...args: unknown[]) => unknown> = {};
for (const m of ['select', 'order', 'limit', 'ilike', 'eq', 'is', 'gte', 'lte', 'or']) {
  builder[m] = vi.fn((...args: unknown[]) => {
    calls.push({ fn: m, args });
    return builder;
  });
}
const from = supabase.from as unknown as ReturnType<typeof vi.fn>;

let nextRows: ReceiptRow[] = [];
function receipt(over: Partial<ReceiptRow>): ReceiptRow {
  return {
    id: Math.random().toString(), user_id: 'u1', receipt_date: '2026-12-04',
    supplier_name: null, supplier_norm: '', category: null, total_sen: null,
    tax_sen: null, photo_path: null, thumb_path: null, version: 1,
    created_at: '2026-12-04T00:00:00Z', thumbUrl: null, ...over,
  } as ReceiptRow;
}

beforeEach(() => {
  calls.length = 0;
  from.mockReset();
  from.mockImplementation(() => builder);
  // make the terminal `await query` resolve: the builder must be thenable
  (builder as unknown as { then: unknown }).then = (resolve: (v: unknown) => void) => {
    resolve({ data: nextRows, error: null });
    return undefined;
  };
});

function hadCall(fn: string, argsCheck: (args: unknown[]) => boolean): boolean {
  return calls.some((c) => c.fn === fn && argsCheck(c.args));
}

describe('FQ-090: searchReceipts filters (query builder)', () => {
  it('a specific category uses eq', async () => {
    nextRows = [];
    await searchReceipts({ category: 'bahan_mentah' });
    expect(hadCall('eq', ([col, val]) => col === 'category' && val === 'bahan_mentah')).toBe(true);
    expect(hadCall('is', ([col]) => col === 'category')).toBe(false);
  });

  it('category null uses is(category, null)', async () => {
    nextRows = [];
    await searchReceipts({ category: null });
    expect(hadCall('is', ([col, val]) => col === 'category' && val === null)).toBe(true);
    expect(hadCall('eq', ([col]) => col === 'category')).toBe(false);
  });

  it('an amount range uses gte and lte on total_sen', async () => {
    nextRows = [];
    await searchReceipts({ minSen: 100, maxSen: 5000 });
    expect(hadCall('gte', ([col, val]) => col === 'total_sen' && val === 100)).toBe(true);
    expect(hadCall('lte', ([col, val]) => col === 'total_sen' && val === 5000)).toBe(true);
  });

  it('a total filter alone still applies gte/lte (leaves out no-total receipts)', async () => {
    nextRows = [];
    await searchReceipts({ minSen: 1 });
    expect(hadCall('gte', ([col]) => col === 'total_sen')).toBe(true);
  });
});

describe('FQ-090 rework: the sort happens in the query', () => {
  it('totalHigh orders total_sen desc with nullsFirst false, then date/created_at desc', async () => {
    nextRows = [];
    await searchReceipts({ sort: 'totalHigh' });
    // the .order calls are made BEFORE .limit
    const orders = calls.filter((c) => c.fn === 'order').map((c) => c.args[0]);
    expect(orders).toEqual(['total_sen', 'receipt_date', 'created_at']);
    expect(hadCall('order', (a) => a[0] === 'total_sen' && (a[1] as { ascending: boolean }).ascending === false && (a[1] as { nullsFirst: boolean }).nullsFirst === false)).toBe(true);
    expect(hadCall('order', (a) => a[0] === 'receipt_date' && (a[1] as { ascending: boolean }).ascending === false)).toBe(true);
    // .limit comes after the .order calls
    const orderIdx = calls.findIndex((c) => c.fn === 'order');
    const limitIdx = calls.findIndex((c) => c.fn === 'limit');
    expect(limitIdx).toBeGreaterThan(orderIdx);
  });

  it('totalLow orders total_sen asc with nullsFirst false', async () => {
    nextRows = [];
    await searchReceipts({ sort: 'totalLow' });
    expect(hadCall('order', (a) => a[0] === 'total_sen' && (a[1] as { ascending: boolean }).ascending === true && (a[1] as { nullsFirst: boolean }).nullsFirst === false)).toBe(true);
  });

  it('newest (default) keeps the plain date order without a total_sen order', async () => {
    nextRows = [];
    await searchReceipts({});
    const orders = calls.filter((c) => c.fn === 'order').map((c) => c.args[0]);
    expect(orders).toEqual(['receipt_date', 'created_at']);
    expect(orders).not.toContain('total_sen');
  });

  it('the sort orders come before .limit (the DB sorts, then trims)', async () => {
    // FQ-090 rework evidence: the .order('total_sen') call must precede .limit,
    // otherwise the newest 50 are trimmed first and older big receipts are missed.
    nextRows = [];
    await searchReceipts({ sort: 'totalHigh', minSen: 1 });
    const fnOrder = calls.map((c) => c.fn);
    const firstOrder = fnOrder.indexOf('order');
    const limitIdx = fnOrder.indexOf('limit');
    expect(firstOrder).toBeGreaterThanOrEqual(0);
    expect(limitIdx).toBeGreaterThan(firstOrder);
  });
});
