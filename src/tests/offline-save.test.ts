// FQ-042 · offline save must return NETWORK (not AUTH_EXPIRED) so the screen
// shows "Belum disimpan. Cuba lagi" and keeps the form (TEST-012/TEST-028).
// Mocked Supabase client: two scenarios per save path —
//   A) offline: a network failure on the upsert → NETWORK;
//   B) expired: no session at all → AUTH_EXPIRED (correct, not NETWORK).

import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(async () => ({ data: { session: { user: { id: 'u1' } } } })),
    },
    from: vi.fn(),
  },
  sessionUserId: vi.fn(async () => 'u1'),
}));

import { supabase } from '../lib/supabase';
import { saveItemSale } from '../api/sales';
import { saveReceipt } from '../api/receipts';

const from = supabase.from as unknown as ReturnType<typeof vi.fn>;

function upsertChain(result: { data: unknown; error?: unknown }) {
  return {
    upsert: vi.fn().mockReturnThis(),
    onConflict: vi.fn().mockReturnThis(),
    ignoreDuplicates: vi.fn().mockReturnThis(),
    select: vi.fn(async () => result),
    single: vi.fn(async () => result),
  };
}

beforeEach(() => {
  from.mockReset();
});

describe('FQ-042: offline save maps to NETWORK, form is kept', () => {
  it('saveItemSale: a network failure on the upsert → NETWORK (msg.notSaved)', async () => {
    // step 1 (confirming select) succeeds; the failing call is the network upsert
    from.mockImplementationOnce(() => ({
      upsert: vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      }),
    }));
    const r = await saveItemSale({
      id: 's1',
      saleDate: '2026-12-03',
      dessertId: null,
      itemName: 'Kek',
      unitPriceSen: 500,
      quantity: 1,
      discountSen: null,
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('NETWORK');
  });

  it('saveItemSale: no session at all → AUTH_EXPIRED (correct, not NETWORK)', async () => {
    const { sessionUserId } = await import('../lib/supabase');
    (sessionUserId as ReturnType<typeof vi.fn>).mockResolvedValueOnce(null);
    const r = await saveItemSale({
      id: 's2',
      saleDate: '2026-12-03',
      dessertId: null,
      itemName: 'Kek',
      unitPriceSen: 500,
      quantity: 1,
      discountSen: null,
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('AUTH_EXPIRED');
  });

  it('saveReceipt: a network failure during storage upload → NETWORK', async () => {
    // saveReceipt uploads photos first; make the upload throw a fetch error.
    const storageUpload = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    (supabase as unknown as { storage: unknown }).storage = {
      from: vi.fn(() => ({ upload: storageUpload })),
    };
    const r = await saveReceipt({
      id: 'r1',
      receiptDate: '2026-12-03',
      supplier: 'Kedai Ujian',
      category: null,
      totalSen: 1000,
      taxSen: null,
      photo: { full: new Blob(['x']), thumb: new Blob(['y']) },
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('NETWORK');
  });

  it('saveReceipt: no session → AUTH_EXPIRED', async () => {
    const { sessionUserId } = await import('../lib/supabase');
    (sessionUserId as ReturnType<typeof vi.fn>).mockResolvedValueOnce(null);
    const r = await saveReceipt({
      id: 'r2',
      receiptDate: '2026-12-03',
      supplier: null,
      category: null,
      totalSen: 1000,
      taxSen: null,
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe('AUTH_EXPIRED');
  });
});

describe('FQ-042: mapError ordering (network before auth)', () => {
  it('a fetch failure never maps to AUTH_EXPIRED', async () => {
    const { mapError } = await import('../api/errors');
    expect(mapError(new TypeError('Failed to fetch'))).toBe('NETWORK');
    expect(mapError(new Error('TypeError: NetworkError when attempting to fetch resource.'))).toBe('NETWORK');
    expect(mapError(new Error('Auth session missing!'))).not.toBe('NETWORK');
  });
});
