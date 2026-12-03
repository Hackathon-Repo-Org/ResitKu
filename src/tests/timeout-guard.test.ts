// FQ-051 / TEST-063 · one 20 s timeout for every network action, mapped to
// TIMEOUT (REQ-051). guard() races each api function against the hard budget,
// and the two save paths with their own try/catch (saveReceipt, saveItemSale)
// wrap their whole body in one withSaveGuard — so a never-resolving request
// returns { ok:false, error:'TIMEOUT' } instead of leaving a busy button or a
// blank screen forever. Fake timers drive the clock past the 20 s budget.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } } })),
    },
    from: vi.fn(),
    storage: {
      from: vi.fn(() => ({ upload: vi.fn(() => hang()), remove: vi.fn(async () => ({ data: [], error: null })) })),
    },
  },
  sessionUserId: vi.fn(async () => 'u1'),
}));

import { supabase } from '../lib/supabase';
import { listDesserts } from '../api/desserts';
import { getSale, deleteSale, saveDailyTotal, saveItemSale } from '../api/sales';
import { saveReceipt } from '../api/receipts';
import { getTodayCounts } from '../api/records';
import { getConsentStatus } from '../api/consent';
import { mapError } from '../api/errors';
import { TimeoutError } from '../lib/saveGuard';

const from = supabase.from as unknown as ReturnType<typeof vi.fn>;

// A promise that never settles, like a request to a black-holed network.
function hang(): Promise<never> {
  return new Promise(() => {});
}

beforeEach(() => {
  vi.useFakeTimers();
  from.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

async function runPastBudget(p: Promise<unknown>) {
  await vi.advanceTimersByTimeAsync(20_001);
  return p;
}

describe('FQ-051 / TEST-063: a hung request resolves as TIMEOUT', () => {
  it('saveReceipt: a hung upload → TIMEOUT (own try/catch path, one budget)', async () => {
    const p = saveReceipt({
      id: 'r1',
      receiptDate: '2026-12-03',
      supplier: 'Kedai Ujian',
      category: null,
      totalSen: 1000,
      taxSen: null,
      photo: { full: new Blob(['x']), thumb: new Blob(['y']) },
    });
    const r = (await runPastBudget(p)) as Awaited<ReturnType<typeof saveReceipt>>;
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('TIMEOUT');
  });

  it('saveReceipt: a hung upsert (no photo) → TIMEOUT', async () => {
    from.mockImplementation(() => ({ upsert: vi.fn(() => hang()) }));
    const p = saveReceipt({
      id: 'r2',
      receiptDate: '2026-12-03',
      supplier: null,
      category: null,
      totalSen: 1000,
      taxSen: null,
    });
    const r = (await runPastBudget(p)) as Awaited<ReturnType<typeof saveReceipt>>;
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('TIMEOUT');
  });

  it('saveItemSale: a hung upsert → TIMEOUT (own try/catch path)', async () => {
    from.mockImplementation(() => ({ upsert: vi.fn(() => hang()) }));
    const p = saveItemSale({
      id: 's1',
      saleDate: '2026-12-03',
      dessertId: null,
      itemName: 'Kek',
      unitPriceSen: 500,
      quantity: 1,
      discountSen: null,
    });
    const r = (await runPastBudget(p)) as Awaited<ReturnType<typeof saveItemSale>>;
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('TIMEOUT');
  });

  it('saveDailyTotal: a hung upsert → TIMEOUT', async () => {
    from.mockImplementation(() => ({ upsert: vi.fn(() => hang()) }));
    const p = saveDailyTotal({ id: 'd1', saleDate: '2026-12-03', totalSen: 1500 });
    const r = (await runPastBudget(p)) as Awaited<ReturnType<typeof saveDailyTotal>>;
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('TIMEOUT');
  });

  it('listDesserts (read) → TIMEOUT', async () => {
    from.mockImplementation(() => ({
      select: vi.fn(() => ({ order: vi.fn(() => hang()) })),
    }));
    const p = listDesserts();
    const r = (await runPastBudget(p)) as Awaited<ReturnType<typeof listDesserts>>;
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('TIMEOUT');
  });

  it('getSale (read) → TIMEOUT', async () => {
    from.mockImplementation(() => ({
      select: vi.fn(() => ({ eq: vi.fn(() => ({ single: vi.fn(() => hang()) })) })),
    }));
    const p = getSale('s1');
    const r = (await runPastBudget(p)) as Awaited<ReturnType<typeof getSale>>;
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('TIMEOUT');
  });

  it('deleteSale (write, with confirm select) → TIMEOUT', async () => {
    from.mockImplementation(() => ({
      delete: vi.fn(() => ({ eq: vi.fn(() => hang()) })),
    }));
    const p = deleteSale('s1');
    const r = (await runPastBudget(p)) as Awaited<ReturnType<typeof deleteSale>>;
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('TIMEOUT');
  });

  it('getTodayCounts (two parallel reads) → TIMEOUT', async () => {
    from.mockImplementation(() => ({
      select: vi.fn(() => ({ gte: vi.fn(() => ({ lte: vi.fn(() => hang()) })) })),
    }));
    const p = getTodayCounts();
    const r = (await runPastBudget(p)) as Awaited<ReturnType<typeof getTodayCounts>>;
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('TIMEOUT');
  });

  it('getConsentStatus (consent check) → TIMEOUT', async () => {
    from.mockImplementation(() => ({
      select: vi.fn(() => ({ eq: vi.fn(() => ({ maybeSingle: vi.fn(() => hang()) })) })),
    }));
    const p = getConsentStatus();
    const r = (await runPastBudget(p)) as Awaited<ReturnType<typeof getConsentStatus>>;
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('TIMEOUT');
  });
});

describe('FQ-051: TimeoutError maps to TIMEOUT (the receipts.ts catch branch now runs)', () => {
  it('mapError(TimeoutError) → TIMEOUT', () => {
    expect(mapError(new TimeoutError('Save timed out'))).toBe('TIMEOUT');
  });
});
