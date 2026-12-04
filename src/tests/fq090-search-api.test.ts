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

describe('FQ-090: searchReceipts sort (nulls last)', () => {
  it('totalHigh sorts by total desc with nulls last, then newest', async () => {
    nextRows = [
      receipt({ id: 'a', total_sen: 100, receipt_date: '2026-12-01' }),
      receipt({ id: 'b', total_sen: null, receipt_date: '2026-12-04' }),
      receipt({ id: 'c', total_sen: 500, receipt_date: '2026-12-02' }),
    ];
    const r = await searchReceipts({ sort: 'totalHigh' });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.map((x) => x.id)).toEqual(['c', 'a', 'b']);
  });

  it('totalLow sorts by total asc with nulls last', async () => {
    nextRows = [
      receipt({ id: 'b', total_sen: null, receipt_date: '2026-12-04' }),
      receipt({ id: 'a', total_sen: 100, receipt_date: '2026-12-01' }),
      receipt({ id: 'c', total_sen: 500, receipt_date: '2026-12-02' }),
    ];
    const r = await searchReceipts({ sort: 'totalLow' });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.map((x) => x.id)).toEqual(['a', 'c', 'b']);
  });

  it('newest (default) applies no client-side re-sort (the DB orders by date)', async () => {
    nextRows = [
      receipt({ id: 'a', receipt_date: '2026-12-01' }),
      receipt({ id: 'b', receipt_date: '2026-12-04' }),
    ];
    const r = await searchReceipts({});
    expect(r.ok).toBe(true);
    // no sort param → rows pass through in the DB's order (mock returns as-is)
    if (r.ok) expect(r.data.map((x) => x.id)).toEqual(['a', 'b']);
  });
});
